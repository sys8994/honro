"""Small, reproducible height fields on the individual authored Major surfaces."""
from math import ceil, floor, hypot, sqrt

from shapely import affinity
from shapely.geometry import Point, Polygon, box, shape as geometry
from shapely.ops import unary_union

from terrain import check, props, shape
from world3d_profiles import clamp, ease, meters

CELL = 1.6
UNIT = .05
STEP = 3  # <= 7.56° on either triangle of a 1.6 m square.
LAYER = 'MinorElevation'


def read_elevation(layers, levels, rise):
    if not layers:
        return None
    check(len(layers) == 1 and layers[0]['type'] == 'objectgroup', LAYER, 'expected one object layer')
    layer = layers[0]
    seed = props(layer).get('seed')
    check(type(seed) is int and 0 <= seed <= 2**31-1, LAYER, 'set integer seed (0–2147483647)')
    rows, names = [], set()
    for obj in layer['objects']:
        name = obj['name']
        check(name and name not in names, name or LAYER, 'missing or duplicate name')
        names.add(name)
        options = props(obj)
        level, mode = options.get('level'), options.get('mode')
        ticks = options.get('height', 0)
        strength = options.get('strength', 1)
        check(type(level) is int and level >= 0 and str(level) in levels, name, 'select an existing Major level')
        check(mode in ('point', 'offset', 'flat', 'smooth', 'generate'), name, 'invalid Minor mode')
        check(type(ticks) is int and -5 <= ticks <= 5, name, 'height must be an integer from −5 to 5')
        check(type(strength) in (int,float) and 0 <= strength <= 1.5, name, 'strength must be 0–1.5')
        geom = shape(obj)
        check(geom.geom_type == ('Point' if mode == 'point' else 'Polygon'), name, 'mode requires a matching point or area')
        tier = unary_union([Polygon(outer, holes).buffer(0) for outer, *holes in levels[str(level)]])
        check(tier.buffer(.001).covers(geom), name, 'Minor geometry crosses its selected Major level')
        geom = affinity.translate(geom, yoff=rise*level)
        rows.append(dict(name=name,level=level,mode=mode,height=ticks,strength=strength,geometry=geom.__geo_interface__))
    return dict(version=1,seed=seed,edits=sorted(rows,key=lambda row:row['name']))


def noise(seed,x,y):
    ix,iy = floor(x),floor(y)
    a,b = ease(x-ix),ease(y-iy)
    def value(i,j):
        k = (i * 374761393 + j * 668265263 + seed * 69069) & 0xffffffff
        k = ((k ^ (k >> 13)) * 1274126177) & 0xffffffff
        return ((k ^ (k >> 16)) / 2147483648) - 1
    return ((1-a)*value(ix,iy)+a*value(ix+1,iy))*(1-b) + ((1-a)*value(ix,iy+1)+a*value(ix+1,iy+1))*b


def limits(values, fixed):
    # A two-dimensional Manhattan distance transform enforces the same
    # neighbour limit in every direction and preserves the immutable samples.
    def smooth(values, direction):
        points = sorted(values,reverse=direction<0)
        for i,j in points:
            values[i,j] = min(values[i,j], values.get((i-direction,j),99)+STEP,
                              values.get((i,j-direction),99)+STEP)
        return values
    def envelope(sign):
        field = {key:sign*fixed[key][0] if key in fixed else 99 for key in values}
        return smooth(smooth(field,1),-1)
    high, low = envelope(1), envelope(-1)
    for key,(height,name) in fixed.items():
        check(-low[key]<=height<=high[key],name,'fixed samples conflict with another edit or protected landing/water/foundation')
    field = {key:max(-low[key],min(high[key],value)) for key,value in values.items()}
    return smooth(smooth(field,1),-1)


class MinorField:
    def __init__(self,m,dry,path,rock,wet,protected,scale_x,scale_y):
        self.sx,self.sy = scale_x,scale_y
        self.nodes = {}
        config = m['minorElevation']
        seed = config['seed']
        for level,dry_atlas in sorted(dry.items()):
            if dry_atlas.is_empty:
                continue
            dry_shape,path_shape,rock_shape,water,fix = [meters(s,scale_x,scale_y) for s in
                                                       (dry_atlas,path[level],rock[level],wet[level],protected[level])]
            x0,y0,x1,y1 = dry_shape.bounds
            keys = [(i,j) for i in range(floor(x0/CELL)-1,ceil(x1/CELL)+2)
                          for j in range(floor(y0/CELL)-1,ceil(y1/CELL)+2)]
            # Every cell touching a protected feature has all four corners at
            # its original elevation, including diagonally clipped cells.
            fixed_area = fix.buffer(CELL*sqrt(2)+.001)
            edits = [(row,meters(geometry(row['geometry']),scale_x,scale_y))
                     for row in config['edits'] if row['level']==level]
            points = {}
            for row,geom in edits:
                check(dry_shape.intersects(geom),row['name'],'Minor edit does not reach dry land')
                if row['mode']=='point':
                    check(dry_shape.covers(geom),row['name'],'point is not on dry land')
                    key = (round(geom.x/CELL),round(geom.y/CELL))
                    snapped=Point(key[0]*CELL,key[1]*CELL)
                    check(dry_shape.buffer(.0001).covers(snapped),
                          row['name'],'nearest grid sample is outside dry land on this Major level')
                    check(key not in points,row['name'],'more than one point selects the same lattice sample')
                    points[key] = row
            fixed, values = {}, {}
            touched = {row['name'] for row in points.values()}
            for i,j in keys:
                x,y = i*CELL,j*CELL
                point = Point(x,y)
                pad_distance = fixed_area.distance(point)
                weight = ease(clamp(pad_distance/2.4))
                path_weight = 1-ease(clamp(path_shape.distance(point)/1.4)) if not path_shape.is_empty else 0
                wet_weight = 1-ease(clamp(water.distance(point)/6.4)) if not water.is_empty else 0
                rocky = rock_shape.covers(point)
                macro = .20*noise(seed+level*8191,x/(8.6 if rocky else 7.4),y/(6.4 if rocky else 8.8))
                fine = .07*noise(seed+level*8191+7919,x/2.8,y/3.5)
                offset = -.065*path_weight-.09*wet_weight
                strength = (1-.64*path_weight)*(1-.24*wet_weight)
                key = i,j
                pins = []
                fixed_feature = fixed_area.covers(point)
                if fixed_feature:
                    pins.append((0,'protected landing/water/foundation'))
                for row,geom in edits:
                    if row['mode']=='point' or not geom.covers(point) or not dry_shape.covers(point):
                        continue
                    touched.add(row['name'])
                    mode = row['mode']
                    if mode=='flat':
                        pins.append((row['height'],row['name']))
                    elif mode=='offset':
                        check(not fixed_feature or row['height']==0,row['name'],'offset overlaps a protected surface')
                        offset += UNIT*row['height']
                    elif mode=='smooth':
                        fine *= .15
                    else:
                        strength *= row['strength']
                if key in points:
                    row = points[key]
                    pins.append((row['height'],row['name']))
                if pins:
                    for height,name in pins[1:]:
                        check(height==pins[0][0],name,'conflicts with '+pins[0][1])
                    fixed[key] = pins[-1]
                values[key] = max(-5,min(5,round(weight*(offset+strength*(macro+fine))/UNIT)))
            for row,_ in edits:
                check(row['name'] in touched,row['name'],'edit selects no 1.6 m sample')
            self.nodes[level] = limits(values,fixed)

    def offset(self,level,x,y):
        x,y = x/CELL,y/CELL
        i,j = floor(x),floor(y)
        u,v = x-i,y-j
        values = self.nodes.get(level,{})
        a,b,c,d = (values.get(key,0) for key in ((i,j),(i+1,j),(i+1,j+1),(i,j+1)))
        ticks = a*(1-u)+b*(u-v)+c*v if u>=v else a*(1-v)+d*(v-u)+c*u
        return ticks*UNIT

    def pieces(self,shape):
        # Clip against the same planar cells used by offset(). A material
        # junction may split a triangle, but cannot invent a new interpolant.
        if shape.is_empty:
            return
        x0,y0,x1,y1 = shape.bounds
        dx,dy = CELL*self.sx,CELL*self.sy
        for i in range(floor(x0/dx),ceil(x1/dx)):
            for j in range(floor(y0/dy),ceil(y1/dy)):
                a,b,c,d = ((i*dx,j*dy),((i+1)*dx,j*dy),((i+1)*dx,(j+1)*dy),(i*dx,(j+1)*dy))
                if not shape.intersects(box(*a,*c)):
                    continue
                for triangle in ((a,b,c),(a,c,d)):
                    yield shape.intersection(Polygon(triangle))

    def normal(self,level,x,y):
        radius = .35
        dx = (self.offset(level,x+radius,y)-self.offset(level,x-radius,y))/(2*radius)
        dy = (self.offset(level,x,y+radius)-self.offset(level,x,y-radius))/(2*radius)
        mag = hypot(dx,1,dy)
        return -dx/mag,1/mag,-dy/mag


def grid_breaks(path):
    """Distances of all grid faces/diagonals crossed by a metric polyline."""
    distance = 0
    coords = list(path.coords)
    for (ax,ay),(bx,by) in zip(coords,coords[1:]):
        length = hypot(bx-ax,by-ay)
        for a,b in ((ax,bx),(ay,by),(ax-ay,bx-by)):
            for i in range(floor(min(a,b)/CELL)+1,ceil(max(a,b)/CELL)):
                yield distance+length*(i*CELL-a)/(b-a)
        distance += length
