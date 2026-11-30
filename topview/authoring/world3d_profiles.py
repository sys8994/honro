"""Stage-derived geometry profiles and vertex fields for the 3D terrain bake."""
from bisect import bisect_left
from math import ceil, hypot, sin

from shapely import affinity
from shapely.geometry import LineString, Point
from shapely.ops import linemerge

from terrain import parts


def clamp(value):
    return min(1, max(0, value))


def ground_variation(x, z):
    return clamp(.5 + .23*sin(.64*x + .32*z) + .14*sin(-.27*x + .72*z) + .10*sin(1.1*z - .47*x))


def meters(geometry, scale_x, scale_z):
    return affinity.scale(geometry, xfact=1/scale_x, yfact=1/scale_z, origin=(0,0))


def atlas(geometry, scale_x, scale_z):
    return affinity.scale(geometry, xfact=scale_x, yfact=scale_z, origin=(0,0))


def stream_sections(water):
    """Estimate a smooth downstream heading from cross-sections of the channel."""
    left, top, right, bottom = water.bounds
    count = max(3, ceil((bottom-top)/.8))
    rows = []
    for i in range(count + 1):
        z = top + (bottom-top)*((i + .01)/(count + .02))
        cut = water.intersection(LineString([(left-1,z),(right+1,z)]))
        spans = parts(cut, 'LineString')
        span = max(spans,key=lambda line:line.length,default=None)
        if span:
            a,_,b,_ = span.bounds
            rows.append((z,(a+b)/2,max(.2,(b-a)/2)))
    return rows


class Stream:
    def __init__(self, channel):
        self.shore = channel.boundary
        self.rows = stream_sections(channel)
        self.zs = [row[0] for row in self.rows]

    def at(self, z):
        if len(self.rows) < 2:
            return (0,1,1)
        j = min(len(self.rows)-1,max(1,bisect_left(self.zs,z)))
        a,b = self.rows[j-1:j+1]
        f = clamp((z-a[0])/(b[0]-a[0]))
        previous,next_ = self.rows[max(0,j-2)], self.rows[min(len(self.rows)-1,j+1)]
        dx,dz = next_[1]-previous[1],next_[0]-previous[0]
        length = hypot(dx,dz)
        width = a[2]+(b[2]-a[2])*f
        return dx/length,dz/length,width

    def field(self,x,z):
        flow_x,flow_z,half_width = self.at(z)
        distance = self.shore.distance(Point(x,z))
        return (clamp(distance/half_width), flow_x, flow_z, clamp(distance/.52))


def cliff_paths(contours, slot, scale_x, scale_z):
    for line in parts(linemerge(contours), 'LineString'):
        for run in parts(line.difference(slot), 'LineString'):
            path = meters(run,scale_x,scale_z)
            if path.length>.005:
                yield path


def cliff_profile(path, upper):
    """Uneven granite slabs with sloping joints and a fixed head and toe."""
    length = path.length
    dist = [0]
    points = list(path.coords)
    for a,b in zip(points,points[1:]):
        run = hypot(b[0]-a[0],b[1]-a[1])
        start = dist[-1]
        cells = max(1,ceil(run/.78))
        dist.extend(start+run*i/cells for i in range(1,cells+1))
    probe = path.interpolate(length*.45)
    prior,next_ = path.interpolate(max(0,length*.45-.025)),path.interpolate(min(length,length*.45+.025))
    vx,vz = next_.x-prior.x,next_.y-prior.y
    norm = hypot(vx,vz)
    flip = 1 if upper.covers(Point(probe.x+vz*.026/norm,probe.y-vx*.026/norm)) else -1
    result = []
    for d in dist:
        pt = path.interpolate(d)
        before,after = path.interpolate(max(0,d-.27)), path.interpolate(min(length,d+.27))
        vx,vz = after.x-before.x,after.y-before.y
        norm = hypot(vx,vz)
        dx,dz = flip*vz/norm,-flip*vx/norm
        fade = clamp(min(d,length-d)/.9)
        form = ground_variation(pt.x,pt.y)
        # Two different directions give individual outcrops their own pitch and
        # extent. Some joints close up across a seam instead of cutting a band
        # through the entire ridge. Keep the outer footprint and trail cuts fixed.
        fracture = .5+.5*sin(pt.x*.64-pt.y*.43)
        cross_bed = .5+.5*sin(pt.y*.76+pt.x*.37)
        toe = .12+.14*fracture
        shelf = .37+.14*cross_bed-.09*fracture
        cap = .65+.16*fracture-.11*cross_bed
        beds = [(0,0), (toe,.016+.145*cross_bed**2),
                (shelf,.032+.27*fracture**2),
                (cap,.04+.21*(1-cross_bed)**2),
                (.88+.07*cross_bed,.013+.12*(1-fracture)**2), (1,0)]
        levels = []
        for height,inset in beds:
            depth = inset*(.64+.8*form)*fade
            levels.append((pt.x+dx*depth,pt.y+dz*depth,height))
        result.append((d,levels))
    return result
