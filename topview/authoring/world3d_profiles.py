"""Stage-derived geometry profiles and vertex fields for the 3D terrain bake."""
from bisect import bisect_left
from math import ceil, hypot, sin

import numpy as np
from shapely import affinity, segmentize, set_precision, transform
from shapely.geometry import LineString, Point
from shapely.ops import linemerge

from terrain import parts


def clamp(value):
    return min(1, max(0, value))


def ease(value):
    value = clamp(value)
    return value*value*(3-2*value)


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


class ChannelProfile:
    """Variable erosion width for the unbranched north–south Yeonmok creek."""
    def __init__(self, banks, transverse=False):
        self.transverse = transverse
        banks = self.orient(banks)
        rows = stream_sections(banks)
        self.zs = [z for z,_,_ in rows]
        self.centers = [x for _,x,_ in rows]
        self.scales = [min(1.72,max(.55,(.52 + 1.34*ground_variation(x*.58,z*.58))
                                             * min(1.25,width/1.8))) for z,x,width in rows]
        self.warped = self.transform(segmentize(banks,.4),False)
        self.banks = banks

    def orient(self, geometry):
        if not self.transverse:
            return geometry
        return transform(geometry,lambda xy:xy[:,::-1])

    def transform(self, geometry, restore):
        def points(coordinates):
            x,z = coordinates.T
            center = np.interp(z,self.zs,self.centers)
            width = np.interp(z,self.zs,self.scales)
            return np.column_stack((center+(x-center)*(width if restore else 1/width),z))
        return transform(geometry,points)

    def contour(self, depth):
        profile = self.warped.buffer(-depth,quad_segs=3)
        restored = self.transform(segmentize(profile,.44),True).buffer(0)
        return self.orient(set_precision(restored,1.e-6).intersection(self.banks))

    def width(self,z):
        return float(np.interp(z,self.zs,self.scales))


class Stream:
    def __init__(self, channel, profile, obstacles):
        self.shore = channel.boundary
        self.rows = stream_sections(profile.orient(channel))
        self.zs = [row[0] for row in self.rows]
        self.profile = profile
        near_channel = channel.buffer(.48)
        self.obstacles = [(x,z,r) for x,z,r in obstacles if near_channel.covers(Point(x,z))]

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

    def current(self,x,z):
        if not self.profile.transverse:
            return self.at(z)
        across,along,width = self.at(x)
        return along,across,width

    def field(self,x,z):
        flow_x,flow_z,half_width = self.current(x,z)
        distance = self.shore.distance(Point(x,z))
        depth = .56*self.profile.width(x if self.profile.transverse else z)
        return (clamp(distance/half_width), flow_x, flow_z, clamp(distance/depth))

    def impact(self,x,z):
        flow_x,flow_z,_ = self.current(x,z)
        strongest = 0
        for ox,oz,radius in self.obstacles:
            dx,dz = x-ox,z-oz
            along = dx*flow_x+dz*flow_z
            across = dx*flow_z-dz*flow_x
            reach = radius*(2.5 if along>0 else 1.25)
            spread = radius + max(0,along)*.26
            strongest = max(strongest,ease(1-hypot(along/reach,across/spread)))
        return strongest


def cliff_paths(contours, slot, scale_x, scale_z):
    for line in parts(linemerge(contours), 'LineString'):
        for run in parts(line.difference(slot), 'LineString'):
            path = meters(run,scale_x,scale_z)
            if path.length>.005:
                yield path


def cliff_profile(path, upper, breaks=()):
    """Carve angular blocks and slanted open joints into the existing escarpment."""
    length = path.length
    dist = [0.0]
    points = list(path.coords)
    for a,b in zip(points,points[1:]):
        run = hypot(b[0]-a[0],b[1]-a[1])
        start = dist[-1]
        cells = max(1,ceil(run/.68))
        dist.extend(start+run*i/cells for i in range(1,cells+1))
    dist.extend(u for u in breaks if all(abs(u-d)>1.e-7 for d in dist))
    corners = [path.project(Point(*point)) for point in points[1:-1]]
    # Elongated, crossing fracture planes, with weathered bays between short
    # compact blocks and larger slabs. Localise the cuts instead of carrying a
    # layer line at one height across the length of the ridge.
    origin = points[0][0]*.57 + points[0][1]*.33
    joints = [0]
    while joints[-1]<length:
        i = len(joints)
        joints.append(joints[-1]+1.21+2.43*(.5+.5*sin(origin+i*2.37)))
    depth_shifts = [0,.22,.47,.64,.81,.94,1]
    for i,s in enumerate(joints[1:-1],1):
        shear = .5*sin(origin+i*1.91)
        for height in (.22,.64,.94):
            peak = s+shear*(height-.48)
            for u in (peak-.27,peak,peak+.28):
                if .06<u<length-.06 and all(abs(u-d)>.085 for d in dist):
                    dist.append(u)
    probe = path.interpolate(length*.45)
    prior,next_ = path.interpolate(max(0,length*.45-.025)),path.interpolate(min(length,length*.45+.025))
    vx,vz = next_.x-prior.x,next_.y-prior.y
    norm = hypot(vx,vz)
    flip = 1 if upper.covers(Point(probe.x+vz*.026/norm,probe.y-vx*.026/norm)) else -1
    result = []
    for d in sorted(dist):
        pt = path.interpolate(d)
        before,after = path.interpolate(max(0,d-.27)), path.interpolate(min(length,d+.27))
        vx,vz = after.x-before.x,after.y-before.y
        norm = hypot(vx,vz)
        dx,dz = flip*vz/norm,-flip*vx/norm
        fade = ease(min(d,length-d)/1.12)
        bay = .5+.5*sin(origin+d*1.09)
        pitch = sin(origin-d*1.33)
        corner_clearance = min((abs(d-c) for c in corners),default=2)
        room = .075+.80*corner_clearance
        nearest = min(range(1,len(joints)),key=lambda i:abs(d-joints[i]))

        def recessed(depth):
            depth = min(depth,room)
            while depth>.012:
                inset = pt.x+dx*depth,pt.y+dz*depth
                if upper.covers(Point(*inset)):
                    return inset
                depth *= .5
            return pt.x,pt.y

        levels = [(pt.x,pt.y,0)]
        for height in depth_shifts[1:-1]:
            offset = .5*sin(origin+nearest*1.91)*(height-.48)
            joint_distance = abs(d-joints[nearest]-offset)
            open_joint = ease(1-joint_distance/(.39+.22*bay))
            weather = .5+.5*sin(origin+d*.83-height*5.24)
            body = .07 + .67*(bay**2)*(.42+.58*weather)
            depth = fade*(body + open_joint*(.29+.35*weather))*sin(height*np.pi)**.79
            h = height+fade*sin(height*np.pi)*(.105*pitch+.053*open_joint)
            levels.append((*recessed(depth),h))
        # One shallow rock lip feathers into the level at the back of a block.
        # It is welded to the face and ends by the sharp surveyed junctions.
        cap = fade*ease((sin(origin+d*.76)-.09)/.73)
        end = recessed(.68*cap)
        lift = .028*cap if end!=(pt.x,pt.y) else 0
        levels.append((pt.x,pt.y,1+lift))
        result.append((d,levels,(*end,1)))
    return result
