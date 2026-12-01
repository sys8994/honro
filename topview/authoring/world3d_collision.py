"""Bake compact static projectile collision in the simulation's metre XYZ axes."""
from math import cos, floor, hypot, sin, tau

from shapely import constrained_delaunay_triangles
from shapely.geometry import Point, Polygon

from terrain import parts


class CollisionBake:
    def __init__(self, scale_x, scale_y, rise, level_height):
        self.scale_x = scale_x
        self.scale_y = scale_y
        self.rise = rise
        self.level_height = level_height
        self.ground_height = None
        self.groups = {}
        self.non_colliding = []

    def packet(self):
        return dict(version=1, surfaces=list(self.groups.values()), nonColliding=self.non_colliding)

    def triangle(self, kind, vertices, id=None, landable=False, upward=False, level=None):
        a, b, c = (tuple(round(value, 5) for value in p) for p in vertices)
        ux, uy, uz = (b[i] - a[i] for i in range(3))
        vx, vy, vz = (c[i] - a[i] for i in range(3))
        nz = ux * vy - uy * vx
        if hypot(uy * vz - uz * vy, uz * vx - ux * vz, nz) < 1.e-9:
            return
        if upward and nz < 0:
            b, c = c, b
        id = id or f'terrain:{kind}'
        group = self.groups.setdefault((kind, id, landable), dict(id=id, kind=kind, landable=landable, points=[]))
        if level is not None:
            group['level'] = level
        group['points'].extend(value for point in (a, b, c) for value in point)

    def quad(self, kind, corners, id=None, landable=False, upward=False):
        a, b, c, d = corners
        self.triangle(kind, (a, b, c), id, landable, upward)
        self.triangle(kind, (a, c, d), id, landable, upward)

    def atlas_quad(self, kind, corners, id=None, landable=False, upward=False):
        points = [(x / self.scale_x, y / self.scale_y, z) for x, z, y in corners]
        self.quad(kind, points, id, landable, upward)

    def flat(self, kind, shape, height, landable=False):
        if not shape.is_valid:
            shape = shape.buffer(0)
        for poly in parts(shape, 'Polygon'):
            if poly.area < 1.e-5:
                continue
            for tri in constrained_delaunay_triangles(poly).geoms:
                points = [(x / self.scale_x, y / self.scale_y,
                           height(x, y) if callable(height) else height) for x, y in list(tri.exterior.coords)[:3]]
                self.triangle(kind, points, landable=landable, upward=True)

    def loft(self, kind, id, rings, landable=False):
        for low,high in zip(rings,rings[1:]):
            for i in range(len(low)):
                j = (i + 1) % len(low)
                self.quad(kind, (low[i], low[j], high[j], high[i]), id)
        low,high = rings[0],rings[-1]
        for i in range(1, len(low)-1):
            # Only an upper cap is a possible support. Keep bottom normals down.
            a, b, c = low[0], low[i], low[i+1]
            if (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]) > 0:
                b, c = c, b
            self.triangle(kind, (a, b, c), id)
            self.triangle(kind, (high[0], high[i], high[i+1]), id, landable, upward=True)

    def prism(self, kind, id, low, high, landable=False):
        self.loft(kind,id,[low,high],landable)

    def box(self, kind, id, place, center, dimensions, landable=False):
        x, y, z = center
        hx, hy, hz = (value / 2 for value in dimensions)
        corners = [(x-hx,y-hy), (x+hx,y-hy), (x+hx,y+hy), (x-hx,y+hy)]
        low, high = ([place(a, b, z+dz) for a,b in corners] for dz in (-hz,hz))
        self.prism(kind, id, low, high, landable)

    def support_at(self, x, y, levels, links):
        for link in links:
            lo, hi = link['levels']
            [a, b], [d, c] = [[(px, py-self.rise*level) for px,py in side]
                              for side,level in zip(link['sides'],link['levels'])]
            if not Polygon((a,b,c,d)).covers(Point(x,y)):
                continue
            sx, sy = b[0]-a[0],b[1]-a[1]
            dx, dy = d[0]-a[0],d[1]-a[1]
            t = min(1,max(0,((x-a[0])*sy-(y-a[1])*sx)/(dx*sy-dy*sx)))
            step = min(link['steps']-1,floor(t*link['steps']))/(link['steps']-1) if link['steps']>1 else t
            return lo+(hi-lo)*t, (lo+(hi-lo)*step)*self.level_height
        level = next((n for n, poly in sorted(levels.items(), reverse=True) if poly.covers(Point(x,y))), 0)
        height = self.ground_height(level,x,y+self.rise*level) if self.ground_height else level*self.level_height
        return level, height

    def point_on_map(self, x, y, levels, links):
        level, z = self.support_at(x,y,levels,links)
        return x/self.scale_x, (y+self.rise*level)/self.scale_y, z

    def bridge(self, record, skin):
        id = record['id']
        if skin=='broken_pier':
            [a,b],[c,d] = [[(x/self.scale_x,y/self.scale_y) for x,y in side] for side in record['sides']]
            datum = record['levels'][0]*self.level_height+.025
            corners = [a,b,d,c]
            self.prism('deck',id,[(x,y,datum-.11) for x,y in corners],
                       [(x,y,datum) for x,y in corners],landable=True)
            for t,w,z in ((.26,.34,.63),(.55,.34,.58),(.76,.38,.50)):
                center_x,center_y=(a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t)
                edge_x,edge_y = b[0]-a[0],b[1]-a[1]
                # Weathered rail starts at the bank and terminates at the break.
                self.box('rail',id,lambda x,y,h:(x+center_x+edge_x*.02,y+center_y+edge_y*.02,h+datum),
                         (0,0,z/2),(.18,w,z))
            return
        timber = skin == 'bridge_ne'
        length = 10.544 if timber else 10.852
        [a,b],[c,d] = [[(x/self.scale_x,y/self.scale_y) for x,y in side] for side in record['sides']]
        start = tuple((a[i]+b[i])/2 for i in range(2))
        end = tuple((c[i]+d[i])/2 for i in range(2))
        dx,dy = (end[i]-start[i] for i in range(2))
        sx,sy = ((b[i]-a[i])/2 for i in range(2))
        if dx*sy-dy*sx < 0:
            sx,sy = -sx,-sy
        middle = tuple((start[i]+end[i])/2 for i in range(2))
        datum = record['levels'][0]*self.level_height+.025

        def place(s,t,z):
            return (middle[0]+s*dx/length+t*sx/1.05, middle[1]+s*dy/length+t*sy/1.05, z+datum)

        thickness = .11 if timber else .285
        self.box('deck',id,place,(0,0,-thickness/2),(length,2.11 if timber else 2.16,thickness),True)
        for s in (-length/2,0,length/2):
            for t in (-.70,0,.70):
                self.box('pier',id,place,(s,t,-.46),(.72,.71,.6))
        for side in (-1,1):
            t = side*1.12
            if timber:
                self.box('girder',id,place,(0,side*.79,-.21),(length,.21,.29))
                self.box('rail',id,place,(0,t,.625),(length,.108,.108))
                for i in range(6):
                    self.box('rail',id,place,((i/5-.5)*length,t,.27),(.20,.20,1.0))
            else:
                self.box('rail',id,place,(0,t,.08),(length,.17,.23))
                for i in range(5):
                    self.box('rail',id,place,((i/4-.5)*length,t,.30),(.24,.27,.60))
                    if i<4 and not (side==1 and i==2):
                        self.box('rail',id,place,((i/4-.375)*length,t,.35),(length/4-.14,.145,.13))

    def scenery(self, map_data, levels, links):
        # Low-detail envelopes from the editable assets. No GLB vertices or
        # material data enter the simulation package.
        rock_sizes = {'rock_small': (1,.92,.84),'rock_large': (1,1,1),'schist': (1,.67,.65),
                      'bedrock': (1,.92,.55),'washstones': (1,.72,.59),'erratic': (1.07,.93,.80)}
        for obj in map_data['objects']:
            id, asset = obj['id'],obj['asset']
            if asset.startswith('bridge_') or obj.get('deck'):
                continue
            if asset=='shrub':
                self.non_colliding.append(dict(id=id,part='all'))
                continue
            x,y = obj['x']*map_data['tileWidth'],obj['y']*map_data['tileHeight']
            ox,oy,oz = self.point_on_map(x,y,levels,links)
            phase = (obj['x']*11.388+obj['y']*7.347)%tau

            if asset=='ruin_gate':
                a,b = [self.point_on_map(*(sum(axis)/len(ring) for axis in zip(*ring)),levels,links)
                       for ring in obj['foundations']]
                dx,dy = b[0]-a[0],b[1]-a[1]
                length = hypot(dx,dy)
                scale = obj['width']/176
                def gate(s,t,z):
                    return ((a[0]+b[0])/2+s*dx/1.55-t*dy/length*scale,
                            (a[1]+b[1])/2+s*dy/1.55+t*dx/length*scale,(a[2]+b[2])/2+z*scale)
                for side in (-1,1):
                    self.box('pillar',id,gate,(side*.775,0,1.13),(.22,.26,2.26))
                    for offset,height in ((1.20,1.28),(1.66,.96),(2.12,.64)):
                        self.box('wall',id,gate,(side*offset,0,height/2),(.46,.44,height))
                self.box('lintel',id,gate,(0,0,2.24),(2.48,.34,.26))
                continue

            def transform(angle, scale):
                c,s = cos(angle),sin(angle)
                sx,sy,sz = scale
                def place(x,y,z):
                    return (ox+c*x*sx-s*y*sy, oy-s*x*sx-c*y*sy, oz+z*sz)
                return place

            if obj.get('act1Model'):
                model=obj['act1Model']
                if not obj['blocksProjectile']:
                    self.non_colliding.append(dict(id=id,part='all'))
                else:
                    w,d,h = [value*model['scale'] for value in model['solid']]
                    place=transform(phase,(1,)*3)
                    self.box('doodad',id,place,(0,0,h/2),(w,d,h))
                continue

            if map_data['meta'].get('map3') and map_data['meta']['stage'] >= 4:
                # Approximate the solid parts of the shared ART-A1 models.
                structures = {
                    'hut': (188, ((0,0,.14,4.43,3.37,.28),(0,0,1.21,3.70,2.82,1.86))),
                    'shed': (214, ((0,0,.125,5.22,3.69,.25),(0,-1.60,1.28,4.89,.22,2.06),
                                   (-2.34,0,1.28,.22,2.99,2.06),(2.34,0,1.28,.22,2.99,2.06))),
                    'cargo': (85, ((0,0,.35,1.41,.94,.70),)),
                    'palisade': (140, ((0,0,1.00,3.38,.38,2.0),)),
                    'lookout': (138, ((0,0,2.94,2.36,2.09,.22),)),
                    'well': (85, ((0,0,.34,2.02,1.94,.68),)),
                    'terrace_wall': (126, ((0,0,.24,3.06,.65,.48),)),
                }
                if asset in structures:
                    reference, envelopes = structures[asset]
                    size = obj['width']/reference
                    angle = 0 if asset=='palisade' else phase
                    if asset=='terrace_wall':
                        from math import atan2
                        angle = -atan2(29.76/88,46.55/128)
                    place = transform(obj.get('yaw', angle), (size,)*3)
                    for x,y,z,w,d,h in envelopes:
                        self.box('wall',id,place,(x,y,z),(w,d,h))
                    if asset=='lookout':
                        for x in (-.96,.96):
                            for y in (-.85,.85):
                                self.box('pillar',id,place,(x,y,1.45),(.24,.24,2.90))
                    continue
                if asset in ('funeral_flags','bell_rack'):
                    self.non_colliding.append(dict(id=id,part='all'))
                    continue

            if asset in ('pine_a','pine_b','guardtree','stump'):
                is_pine = asset!='stump'
                size = (obj['width']/187*1.18 if asset=='guardtree' else obj['height']/197.86) if is_pine else obj['width']/52*1.06
                place = transform(-tau/16 if id=='wood-1-3' else phase,(size,)*3)
                rows = [(0,0,0,.28),(-.25,.16,1.38,.172),(-.07,.24,2.86,.12),(.39,-.10,4.60,.044)] if is_pine else [(0,0,0,.24),(-.07,.06,.67,.133)]
                rings = [[place(x+radius*cos(i*tau/6),y+radius*sin(i*tau/6),z) for i in range(6)]
                         for x,y,z,radius in rows]
                self.loft('trunk',id,rings)
                if is_pine:
                    self.non_colliding.append(dict(id=id,part='canopy'))
            elif asset in rock_sizes:
                size = obj['width']/95.04
                place = transform(phase,tuple(axis*size for axis in rock_sizes[asset]))
                shape = [(-1.10,.12),(-.66,-.72),(.37,-.77),(.97,-.37),(.70,.58),(-.42,.85)]
                low = [place(x,y,-.025) for x,y in shape]
                shoulder = [place(x,y,.46) for x,y in shape]
                top = [place(x*.68+.12,y*.68-.17,z) for (x,y),z in zip(shape,(.81,1.17,1.62,1.44,1.24,.81))]
                self.loft('rock',id,[low,shoulder,top])
            elif asset in ('shrine','hut','shed','lookout'):
                if asset=='shrine':
                    place = transform(0,(obj['width']/184,)*3)
                else:
                    reference, width, depth, height = {'hut':(188,1.32,1.1,.78),
                        'shed':(214,1.57,1.18,.85),'lookout':(138,.71,.72,1.05)}[asset]
                    size=obj['width']/reference
                    place=transform(phase,tuple(size*d for d in (width,depth,height)))
                self.box('foundation',id,place,(0,0,.10),(2.0,1.84,.2))
                self.box('wall',id,place,(0,0,1.28),(1.72,1.56,2.18))
                for side in (-1,1):
                    ring = [(-1.31,0,3.29),(1.31,0,3.29),(1.31,side*1.14,2.50),(-1.31,side*1.14,2.50)]
                    self.prism('roof',id,[place(x,y,z-.15) for x,y,z in ring],[place(*point) for point in ring])
            elif asset in ('grain_cart','cargo'):
                size=obj['width']/136
                place=transform(phase if asset=='cargo' else 0,(size,)*3)
                self.box('cart',id,place,(0,0,.49),(1.32,1.84,.12))
                for side in (-1,1):
                    self.box('cart',id,place,(side*.65,0,.76),(.10,1.84,.52))
                self.box('cart',id,place,(0,.91,.74),(1.27,.10,.49))
                self.box('cart',id,place,(0,.20,.75),(.91,1.18,.46))
            elif asset=='stone_lantern':
                place = transform(0,(obj['width']/43*1.26,)*3)
                self.box('lantern',id,place,(0,0,.12),(.66,.61,.24))
                self.box('lantern',id,place,(0,0,.59),(.27,.27,.70))
                self.box('lantern',id,place,(0,0,1.03),(.45,.45,.53))
            else:
                raise ValueError(f'unregistered 3D collision policy for {id} ({asset})')
