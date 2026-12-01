"""Bake the Yeonmok review meshes from the same semantic data used for walking."""
from collections import defaultdict
from math import ceil, floor, hypot

from shapely import affinity, constrained_delaunay_triangles
from shapely.geometry import GeometryCollection, LineString, Point, Polygon, box
from shapely.ops import unary_union

from terrain import parts
from world3d_collision import CollisionBake
from world3d_elevation import MinorField, grid_breaks
from world3d_waterfall import bake_falls
from world3d_profiles import (atlas, clamp, cliff_paths, cliff_profile, ground_variation,
                             meters, ChannelProfile, Stream)


METERS_PER_CELL = 1.6
METERS_PER_LEVEL = 1.5
WATER_DROP = .34
EXTERIOR_METERS = 30


def area(rings):
    polys = [Polygon(outer, holes) for outer, *holes in rings]
    return unary_union([p if p.is_valid else p.buffer(0) for p in polys])


def move(p, q, t):
    return tuple(a + (b - a) * t for a, b in zip(p, q))


def connector_record(link, rise, bridge=False):
    ends = [link['start'], link['end']] if bridge else link['axis']
    levels = link.get('levels', [0, 0])
    # The compiler's bridge footprint is the parallelogram defined by its side offset.
    # Use those actual authored corners even where the side isn't perpendicular in atlas pixels.
    if bridge:
        x, y = link['offset']
        corners = [[(a[0] - x, a[1] - y), (a[0] + x, a[1] + y)] for a in ends]
    else:
        points = list(area(link['footprint']).exterior.coords)[:-1]
        corners = [sorted(sorted(points, key=lambda p: Point(p).distance(Point(a)))[:2]) for a in ends]
    if levels[0] > levels[1]:
        ends, corners, levels = ends[::-1], corners[::-1], levels[::-1]
    shifted = [[(p[0], p[1] + rise * level) for p in side] for side, level in zip(corners, levels)]
    polygon = Polygon([*shifted[0], *reversed(shifted[1])])
    if not polygon.is_valid:
        shifted[1].reverse()
        polygon = Polygon([*shifted[0], *reversed(shifted[1])])
    step_count = round(abs(levels[1] - levels[0]) * METERS_PER_LEVEL / .17) + 1 if link.get('kind') == 'stairs' else 1
    record=dict(id=link['id'], kind='bridge' if bridge else link['kind'], axis=ends,
                levels=levels, sides=shifted, steps=step_count)
    if link.get('finish'):
        record['finish']=link['finish']
    return record,polygon


def exterior_water(water, h, px_per_meter):
    """Extend the two authored river mouths into the surrounding visible valley."""
    outer = EXTERIOR_METERS * px_per_meter
    additions = []
    for edge, direction in [(0, -1), (h, 1)]:
        border = LineString([(-1, edge), (water.bounds[2] + 1, edge)])
        for line in parts(water.intersection(border), 'LineString'):
            left, _, right, _ = line.bounds
            width = right - left
            center = (left + right) / 2
            rows = [(left, right, edge), (center-width*.46, center+width*.56, edge+direction*outer*.23),
                    (center-width*.65+direction*105, center+width*.43+direction*105, edge+direction*outer*.65),
                    (center-width*.64+direction*195, center+width*.50+direction*195, edge+direction*outer)]
            additions.append(Polygon([(a, y) for a, _, y in rows] + [(b, y) for _, b, y in reversed(rows)]))
    return unary_union([water, *additions])


def complete_tier_faces(tops, groups, field):
    """Recover coincident cliff runs separated by Tiled rounding."""
    surveyed=unary_union([edge for edges in groups.values() for edge in edges])
    covered=surveyed.buffer(.008).union(field.boundary.buffer(.008))
    for high,upper in reversed(sorted(tops.items())):
        if high<=0:
            continue
        for line in parts(upper.boundary.difference(covered),'LineString'):
            for a,b in zip(line.coords,list(line.coords)[1:]):
                dx,dy=b[0]-a[0],b[1]-a[1]
                length=hypot(dx,dy)
                if length<.06:
                    continue
                x,y=(a[0]+b[0])/2,(a[1]+b[1])/2
                nx,ny=dy/length,-dx/length
                if upper.covers(Point(x+nx*.012,y+ny*.012)):
                    nx,ny=-nx,-ny
                neighbor=Point(x+nx*.035,y+ny*.035)
                low=next((level for level,shape in tops.items() if shape.covers(neighbor)),None)
                if low is not None and low<high:
                    groups[(high,low)].append(LineString((a,b)))


def compile_world3d(m):
    scale_x, scale_z = (m[key] / METERS_PER_CELL for key in ('tileWidth', 'tileHeight'))
    rise = m['relief']['rise']
    collision = CollisionBake(scale_x,scale_z,rise,METERS_PER_LEVEL)
    width, height = m['width'] * m['tileWidth'], m['height'] * m['tileHeight']
    stitched=m['meta'].get('map3') and m['meta']['stage']>=4
    xpad, zpad = EXTERIOR_METERS * scale_x, EXTERIOR_METERS * scale_z
    levels = {int(level): area(polys) for level, polys in m['relief']['levels'].items()}
    material_areas = {name: area(polys) for name, polys in m['surfaceRegions'].items()}
    tracks = [LineString(row['points']).buffer(row['width']/2,quad_segs=3)
              for row in m['trails'] if len(row['points']) > 1]
    gates = [(obj['x']*m['tileWidth'],obj['y']*m['tileHeight'])
             for obj in m['objects'] if obj['asset']=='ruin_gate']
    for ramp in (link for link in m['relief']['connectors'] if link['kind']=='ramp'):
        low,high = ramp['axis'] if ramp['levels'][0]<=ramp['levels'][1] else ramp['axis'][::-1]
        dx,dy = high[0]-low[0],high[1]-low[1]
        length = hypot(dx,dy)
        def along(p, distance):
            return p[0]+dx/length*distance,p[1]+dy/length*distance
        # The diagram ends the trail at the ramp. Carry that same material over
        # the upper landing toward the adjacent gate.
        landing = [along(high,-8),along(high,17)]
        nearest = min(gates,key=lambda p:hypot(p[0]-high[0],p[1]-high[1]),default=None)
        if nearest and hypot(nearest[0]-high[0],nearest[1]-high[1])<scale_x*4:
            landing.append(nearest)
        tracks.append(LineString(landing).buffer(ramp['width']*.39,quad_segs=2))
    routes = unary_union(tracks)
    material_areas['path'] = material_areas.get('path', GeometryCollection()).union(routes)
    source_water = area(m['river'])
    packet_surfaces = defaultdict(list)
    packet_uvs = defaultdict(list)
    surface_normals = defaultdict(list)
    path_blend = []
    ramp_blend = []
    streams = {}

    def vertex(x, y, z):
        return [round(x / scale_x, 5), round(y, 5), round(z / scale_z, 5)]

    def triangle(material, a, b, c, uv=None):
        packet_surfaces[material].extend(value for point in (a, b, c) for value in vertex(*point))
        if material == 'cliff':
            uv = uv or [(x/scale_x+z/scale_z*.69,y) for x,y,z in (a,b,c)]
            packet_uvs[material].extend(round(value,5) for pair in uv for value in pair)

    def quad(material, a, b, c, d, uv=None):
        triangle(material, a, b, c, uv[:3] if uv else None)
        triangle(material, a, c, d, [uv[i] for i in (0,2,3)] if uv else None)

    def ramp_top(a, b, c, d):
        lateral = [(0,0),(.17,1),(.83,1),(1,0)]
        longitudinal = [(0,.76),(.18,1),(.82,1),(1,.76)]
        for (t0,w0),(t1,w1) in zip(longitudinal,longitudinal[1:]):
            left0,right0 = move(a,d,t0), move(b,c,t0)
            left1,right1 = move(a,d,t1), move(b,c,t1)
            for (s0,p0),(s1,p1) in zip(lateral,lateral[1:]):
                points = (move(left0,right0,s0), move(left0,right0,s1),
                          move(left1,right1,s1), move(left1,right1,s0))
                weights = p0*w0,p1*w0,p1*w1,p0*w1
                for indices in [(0,1,2),(0,2,3)]:
                    triangle('ramp',*(points[i] for i in indices))
                    ramp_blend.extend(weights[i] for i in indices)

    def tiled(shape, spacing):
        if not spacing or shape.is_empty:
            yield shape
            return
        x0,z0,x1,z1 = shape.bounds
        dx,dz = scale_x*spacing,scale_z*spacing
        for i in range(floor(x0/dx),ceil(x1/dx)):
            for j in range(floor(z0/dz),ceil(z1/dz)):
                yield shape.intersection(box(i*dx,j*dz,(i+1)*dx,(j+1)*dz))

    def flat(material, shape, y, blend=None, spacing=None, terrain_level=None):
        # Affine rescaling after subtraction can turn tangencies between holes
        # and the shell into self-intersections. Repair before clipping tiles.
        if not shape.is_valid:
            shape = shape.buffer(0)
        resample = terrain_level is not None and minor is not None
        pieces = minor.pieces(shape) if resample else tiled(shape,spacing)
        for poly in (p for piece in pieces for p in parts(piece,'Polygon')):
            if poly.area<1.e-5:
                continue
            for tri in constrained_delaunay_triangles(poly).geoms:
                a, b, c = list(tri.exterior.coords)[:3]
                if (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]) > 0:
                    b, c = c, b  # The Three-space normal at a flat surface points up.
                vertices = tuple((x,y(x,z) if callable(y) else y,z) for x,z in (a,b,c))
                triangle(material,*vertices)
                if resample:
                    collider = [(x/scale_x,z/scale_z,h) for x,h,z in vertices]
                    collision.triangle('ground',collider,f'terrain:ground:{terrain_level}',
                                       landable=True,upward=True,level=terrain_level)
                    surface_normals[material].extend(round(n,5) for x,z in (a,b,c)
                                                     for n in minor.normal(terrain_level,x/scale_x,z/scale_z))
                if blend:
                    path_blend.extend(round(blend(x,z),4) for x,z in (a,b,c))

    minor = None
    tops = {level: affinity.translate(poly, yoff=level * rise) for level, poly in levels.items() if level >= 0}
    joins = [connector_record(link,rise) for link in m['relief']['connectors']]
    cut = unary_union([poly for _, poly in joins])
    bridge_records = []
    for deck in m['decks']:
        deck = {**deck, 'levels': [next(level for level, poly in reversed(sorted(levels.items()))
                                        if poly.covers(Point(deck['start'])))] * 2}
        rec, poly = connector_record(deck,rise,True)
        if deck['broken']:
            rec['kind']='pier'
        bridge_records.append(rec)
        if rec['kind']=='pier' and not deck['skin']:
            datum=rec['levels'][0]*METERS_PER_LEVEL+.025
            collision.flat('deck',poly,datum,landable=True)
        else:
            collision.bridge(rec,deck['skin'])
        if rec['kind']=='pier' and not deck['skin']:
            flat('bridgeSupport',poly,datum)
        else:
            flat('bridgeSupport',poly,rec['levels'][0]*METERS_PER_LEVEL)

    if 'minorElevation' not in m:
        collision.scenery(m,levels,[rec for rec,_ in joins]+bridge_records)

    obstacles = []
    deck_areas = []
    landing_areas = []
    for rec in bridge_records:
        a,b = rec['sides']
        deck_polygon = Polygon([*a,*reversed(b)])
        landing_areas.append(deck_polygon)
        deck_areas.append(meters(deck_polygon,scale_x,scale_z))
        # Fit a shallow abutment under each end of the registered deck. The
        # sloping bank can expose the underside of the outer footing. Keep the
        # walk surface and central opening on their original bridge geometry.
        support_y = rec['levels'][0]*METERS_PER_LEVEL
        for end,opposite in ((a,b),(b,a)):
            length = hypot((opposite[0][0]-end[0][0])/scale_x,(opposite[0][1]-end[0][1])/scale_z)
            rows = [[move(start,finish,t) for start,finish in zip(end,opposite)]
                    for t in (-.025,min(.17,1.46/length))]
            corners = [*rows[0],*reversed(rows[1])]
            center = tuple(sum(axis)/len(corners) for axis in zip(*corners))
            top = [(x,support_y-.055,z) for x,z in (move(center,p,.88) for p in corners)]
            toe = [(x,support_y-.83,z) for x,z in corners]
            quad('cliff',*top)
            collision.prism('abutment',rec['id'],
                            [(x/scale_x,y/scale_z,z) for x,z,y in toe],
                            [(x/scale_x,y/scale_z,z) for x,z,y in top])
            for j in range(4):
                k = (j+1)%4
                quad('cliff',top[j],top[k],toe[k],toe[j])
        # Mortared foundation runs from the two banks and under the span center;
        # the source bridge mesh puts three footings across each group.
        for across in (1/6,.5,5/6):
            x,z = move(move(*a,across),move(*b,across),.5)
            obstacles.append((x/scale_x,z/scale_z,.57))
    for obj in m['objects']:
        if obj['asset'].startswith('rock_') or obj['asset']=='bedrock':
            x,z = obj['x']*m['tileWidth'],obj['y']*m['tileHeight']
            level = next((n for n,poly in reversed(sorted(levels.items())) if poly.covers(Point(x,z))),0)
            obstacles.append((x/scale_x,(z+rise*level)/scale_z,obj['radius']*METERS_PER_CELL))
    deck_clearance = unary_union(deck_areas).buffer(.45)

    higher = GeometryCollection()
    water_regions = []
    dry_levels, wet_levels = {}, {}
    for level, footprint in reversed(sorted(tops.items())):
        supported = footprint.difference(higher)
        higher = higher.union(footprint)
        wet = (GeometryCollection() if m['meta'].get('map3') and level!=0 and not m['relief']['falls'] else
               supported.intersection(affinity.translate(source_water,yoff=level*rise)))
        if not wet.is_empty:
            water_regions.append((level, wet))
        dry = supported.difference(cut.union(wet))
        dry_levels[level] = dry
        wet_levels[level] = wet
    if 'minorElevation' in m:
        footings = defaultdict(list)
        for obj in m['objects']:
            asset = obj['asset']
            if asset not in ('ruin_gate','shrine','stone_lantern','grain_cart','hut','shed','lookout','cargo'):
                continue
            x,z = obj['x']*m['tileWidth'],obj['y']*m['tileHeight']
            level = next((n for n,p in reversed(sorted(levels.items())) if p.covers(Point(x,z))),0)
            if obj.get('foundations'):
                footprint = unary_union([Polygon(ring) for ring in obj['foundations']]).convex_hull
            elif asset in ('hut','shed','lookout','cargo'):
                rx=obj['radius']*m['tileWidth']*1.24
                rz=rx*scale_z/scale_x
                footprint=box(x-rx,z-rz,x+rx,z+rz)
            else:
                rx = max(.3,obj['width']/scale_x*.34)*scale_x
                rz = rx*.83*scale_z/scale_x
                footprint = box(x-rx,z-rz,x+rx,z+rz)
            footings[level].append(affinity.translate(footprint,yoff=level*rise))
        paths = {level:affinity.translate(material_areas['path'],yoff=level*rise) for level in dry_levels}
        rocks = {level:affinity.translate(material_areas.get('rock',GeometryCollection()),yoff=level*rise)
                 for level in dry_levels}
        protected = {level:unary_union([cut,wet_levels[level],*landing_areas,*footings[level],
              box(0,level*rise,width,height+level*rise).boundary]) for level in dry_levels}
        minor = MinorField(m,dry_levels,paths,rocks,wet_levels,protected,scale_x,scale_z)
    def land_height(level,x,z):
        return level * METERS_PER_LEVEL + (minor.offset(level,x/scale_x,z/scale_z) if minor else 0)
    if minor:
        collision.ground_height = land_height
        collision.scenery(m,levels,[rec for rec,_ in joins]+bridge_records)

    for level,dry in dry_levels.items():
        if not minor:
            collision.flat('ground',dry,level*METERS_PER_LEVEL,landable=True)
        for material in ('rock', 'path', 'dirt', 'grass'):
            source = material_areas.get(material,GeometryCollection())
            paint = dry if material == 'grass' else dry.intersection(affinity.translate(source,yoff=level*rise))
            y = (lambda x,z:land_height(level,x,z)) if minor else level * METERS_PER_LEVEL
            if material in {'path','dirt'}:
                margin = scale_x * (.38 if material=='dirt' else .29)
                solid = paint.buffer(-margin,quad_segs=2)
                if not solid.is_empty:
                    if material=='dirt':
                        # Feather the outer corners of native cart/ground pads.
                        paint = paint.intersection(solid.buffer(margin*1.05,quad_segs=3))
                    flat(material,solid,y,terrain_level=level)
                    def weight(x,z):
                        influence = clamp(1-solid.distance(Point(x,z))/margin)
                        return influence**(.82+.42*ground_variation(x/scale_x,z/scale_z))
                    flat('pathEdge',paint.difference(solid),y,weight,spacing=1.9,terrain_level=level)
                else:
                    flat(material,paint,y,terrain_level=level)
            else:
                flat(material,paint,y,spacing=5.5 if material=='grass' else None,terrain_level=level)
            dry = dry.difference(paint)

    extent = box(-xpad, -zpad, width+xpad, height+zpad)
    water0 = next((wet for level, wet in water_regions if level == 0), GeometryCollection())
    transverse_water = bool(m['meta'].get('map3') and m['meta']['stage']==3)
    if transverse_water:
        transpose=[0,scale_x/scale_z,scale_z/scale_x,0,0,0]
        rotated=affinity.affine_transform(water0,transpose)
        valley_water=affinity.affine_transform(exterior_water(rotated,width/scale_x*scale_z,scale_z),transpose)
    else:
        valley_water=exterior_water(water0,height,scale_z) if not water0.is_empty else water0
    exterior = extent.difference(higher.union(valley_water)).difference(cut)
    aprons=[]
    def join_surfaces(upper,upper_height,lower,lower_height):
        if lower.geom_type=='GeometryCollection':
            lower=unary_union(parts(lower,'Polygon'))
        for edge in parts(upper.boundary.intersection(lower.boundary),'LineString'):
            for a,b in zip(edge.coords,list(edge.coords)[1:]):
                ya,yb=upper_height(*a),upper_height(*b)
                za,zb=lower_height(*a),lower_height(*b)
                if abs(ya-za)+abs(yb-zb)<=.0001:
                    continue
                face=((a[0],ya,a[1]),(b[0],yb,b[1]),(b[0],zb,b[1]),(a[0],za,a[1]))
                quad('cliff',*face)
                collision.atlas_quad('cliff',face)
    # Continue the known ridges into the exterior at map edges. The apron slopes
    # back into the valley and has no impact on navigation within the original map.
    blend = 5.5
    for level, footprint in reversed(sorted(tops.items())):
        if level <= 0:
            continue
        upper_metric = meters(footprint,scale_x,scale_z)
        apron = exterior.intersection(affinity.scale(upper_metric.buffer(blend,quad_segs=2),
                                                     xfact=scale_x,yfact=scale_z,origin=(0,0)))
        if m['meta'].get('map3'):
            apron = unary_union(parts(apron,'Polygon'))
            if apron.is_empty:
                continue
        def shoulder(x,z,level=level,upper_metric=upper_metric):
            edge = Point(x/scale_x,z/scale_z)
            return level*METERS_PER_LEVEL*max(0,1-upper_metric.distance(edge)/blend)
        flat('valley',apron,shoulder,spacing=4.5)
        collision.flat('valley',apron,shoulder,landable=True)
        for neighbor, dry in dry_levels.items():
            y0 = neighbor*METERS_PER_LEVEL
            for edge in parts(apron.boundary.intersection(dry.boundary),'LineString'):
                for a,b in zip(edge.coords,list(edge.coords)[1:]):
                    ya,yb = shoulder(*a),shoulder(*b)
                    if abs(ya-y0)+abs(yb-y0)>.0001:
                        face = ((a[0],ya,a[1]),(b[0],yb,b[1]),(b[0],y0,b[1]),(a[0],y0,a[1]))
                        quad('cliff',*face)
                        collision.atlas_quad('cliff',face)
        if stitched:
            for prior,altitude in aprons:
                join_surfaces(prior,altitude,apron,shoulder)
            aprons.append((apron,shoulder))
        exterior = exterior.difference(apron)
    flat('valley',exterior,0,spacing=8)
    collision.flat('valley',exterior,0,landable=True)
    if stitched:
        for apron,altitude in aprons:
            join_surfaces(apron,altitude,exterior,lambda *_:0)
    for level, water in water_regions:
        if level == 0:
            water = valley_water
        y = level * METERS_PER_LEVEL
        wet = meters(water,scale_x,scale_z)
        erosion = ChannelProfile(wet,transverse_water)
        shore_width = .52
        shore = erosion.contour(shore_width)
        if shore.is_empty:
            shore_width = .11
            shore = erosion.contour(shore_width)
        if shore.is_empty:
            raise ValueError('water is too narrow for a continuous bank profile')
        # Share contour positions between the wetted shelf and the horizontal
        # surface. The original authored water perimeter remains the walk limit.
        levels_at_shore = [(.071,erosion.contour(shore_width*.36)), (WATER_DROP,shore),
                           (.56,erosion.contour(shore_width+.24)), (.84,erosion.contour(shore_width+.52))]
        near = wet
        contours = []
        bottom_depth = 0
        for below,inner in levels_at_shore:
            above = bottom_depth
            far = inner.intersection(near)
            if far.geom_type=='GeometryCollection':
                far = unary_union(parts(far,'Polygon'))
            if far.is_empty:
                break
            near_edge,far_edge = near.boundary,far.boundary
            def bank_height(x,z):
                p = Point(x/scale_x,z/scale_z)
                # The polygonized buffers have chord corners. Use their exact
                # section heights so there is no shallow bank fan above the flat
                # water plane at intersections with a tessellation boundary.
                if near_edge.distance(p)<1.e-7:
                    return y-above
                if far_edge.distance(p)<1.e-7:
                    return y-below
                d1,d2 = near_edge.distance(p),far_edge.distance(p)
                t = d1/(d1+d2)
                return y-(above+(below-above)*t)
            flat('bank',atlas(near.difference(far),scale_x,scale_z),bank_height,spacing=2.5)
            near = far
            bottom_depth = below
            if below>=WATER_DROP:
                contours.append(far)
        shore = contours[0]
        # One shared bank/water boundary in the collision bake. Keep the
        # surveyed wet perimeter and simplify ripples in the interior edge
        # at five centimetres, the same tolerance for water and bank.
        collision_shore = shore.simplify(.05).intersection(wet)
        bank_top,bank_toe = wet.boundary,collision_shore.boundary
        def solid_bank(x,z):
            at = Point(x/scale_x,z/scale_z)
            a,b = bank_top.distance(at),bank_toe.distance(at)
            return y-WATER_DROP*a/(a+b) if a+b>1.e-9 else y
        collision.flat('bank',atlas(wet.difference(collision_shore),scale_x,scale_z),solid_bank)
        river_rocks = []
        if level==0:
            left,_,right,_ = shore.bounds
            for along,side,radius in [(.29,-1,.28),(.56,1,.32),(.81,-1,.22)]:
                z = height/scale_z*along
                section = shore.intersection(LineString([(left-1,z),(right+1,z)]))
                if section.is_empty:
                    continue
                x = section.bounds[0 if side<0 else 2]+side*radius*.22
                if (not wet.covers(Point(x,z).buffer(radius)) or
                        deck_clearance.intersects(Point(x,z).buffer(radius))):
                    continue
                river_rocks.append((x,z,radius))
                shape = [(-.89,-.41),(-.41,-.91),(.58,-.61),(.93,.26),(.26,.89),(-.71,.66)]
                base = [((x+dx*radius)*scale_x,y-WATER_DROP-.14,(z+dz*radius)*scale_z) for dx,dz in shape]
                shoulder = [((x+dx*radius*.78)*scale_x,y-WATER_DROP+.09+.16*radius*(dx-dz),
                             (z+(dz*.73+.12)*radius)*scale_z) for dx,dz in shape]
                crest = ((x+radius*.18)*scale_x,y-WATER_DROP+.14+radius*.31,z*scale_z)
                for j in range(len(base)):
                    k = (j+1)%len(base)
                    quad('cliff',base[j],base[k],shoulder[k],shoulder[j])
                    triangle('cliff',shoulder[j],shoulder[k],crest)
                world = lambda p: (p[0]/scale_x,p[2]/scale_z,p[1])
                collision.prism('rock',f'creek-rock:{along}',[world(p) for p in base],[world(p) for p in shoulder])
                for j in range(len(shoulder)):
                    collision.triangle('rock',tuple(map(world,(shoulder[j],shoulder[(j+1)%len(shoulder)],crest))),
                                       f'creek-rock:{along}',upward=True)
        stream = Stream(shore,erosion,[*obstacles,*river_rocks])
        streams[round(y-WATER_DROP,5)] = stream
        affected = unary_union([Point(x,z).buffer(1.7*r) for x,z,r in stream.obstacles])
        def rippled(shape):
            focus = shape.intersection(affected)
            flat('water',atlas(focus,scale_x,scale_z),y-WATER_DROP,spacing=.46)
            flat('water',atlas(shape.difference(focus),scale_x,scale_z),y-WATER_DROP,spacing=1.55)
        for a,b in zip(contours,contours[1:]):
            rippled(a.difference(b))
        rippled(contours[-1])
        collision.flat('water',atlas(collision_shore,scale_x,scale_z),y-WATER_DROP)
        floor_shape = atlas(near,scale_x,scale_z)
        flat('riverbed',floor_shape,y-bottom_depth,spacing=2.6)
        collision.flat('riverbed',atlas(collision_shore,scale_x,scale_z),y-bottom_depth)

    falls, grotto_edges = bake_falls(m,scale_x,scale_z,METERS_PER_LEVEL,WATER_DROP,collision,quad)
    face_groups = defaultdict(list)
    for face in m['relief']['faces']:
        high, low = face['high'], face['low']
        face_groups[(high,low)].append(affinity.translate(LineString(face['line']),yoff=high*rise))
    if stitched:
        complete_tier_faces(tops,face_groups,box(0,0,width,height))
    face_edges = meters(unary_union([edge for edges in face_groups.values() for edge in edges]),scale_x,scale_z)
    for (high,low),edges in face_groups.items():
        upper = meters(tops[high],scale_x,scale_z)
        for path in cliff_paths(edges,cut.union(unary_union(grotto_edges)) if grotto_edges else cut,scale_x,scale_z):
            profile = cliff_profile(path,upper,grid_breaks(path) if minor else ())
            if minor:
                rows = []
                for distance,section,_ in profile:
                    x,z,_ = section[0]
                    bottom,crest = (land_height(tier,x*scale_x,z*scale_z) for tier in (low,high))
                    vertices = [(x*scale_x,bottom+min(t,1)*(crest-bottom),z*scale_z) for x,z,t in section]
                    rows.append((distance,vertices))
                for (u,first),(v,second) in zip(rows,rows[1:]):
                    for j in range(len(first)-1):
                        a,b,c,d = first[j],second[j],second[j+1],first[j+1]
                        quad('cliff',a,b,c,d,[(u,a[1]),(v,b[1]),(v,c[1]),(u,d[1])])
                        collision.atlas_quad('cliff',(a,b,c,d))
                continue
            # Keep surveyed corners and the broad recession. Tiny caps and
            # sharper fractures are visual detail, not projectile blockers.
            corners = [path.project(Point(*p)) for p in path.coords]
            rows = [row[1] for i,row in enumerate(profile)
                    if i%2==0 or i==len(profile)-1 or any(abs(row[0]-corner)<1.e-6 for corner in corners)]
            def collision_level(record):
                x,y,t = record
                return x,y,(low+(high-low)*min(t,1))*METERS_PER_LEVEL
            for a,b in zip(rows,rows[1:]):
                for j,k in ((0,2),(2,4),(4,6)):
                    collision.quad('cliff',tuple(map(collision_level,(a[j],b[j],b[k],a[k]))))
            for (u,first,first_cap),(v,second,second_cap) in zip(profile,profile[1:]):
                def vertex_at(record):
                    x,z,t = record
                    return x*scale_x,(low+(high-low)*t)*METERS_PER_LEVEL,z*scale_z
                for band in range(len(first)-1):
                    a,b,c,d = map(vertex_at,(first[band],second[band],second[band+1],first[band+1]))
                    quad('cliff',a,b,c,d,[(u,a[1]),(v,b[1]),(v,c[1]),(u,d[1])])
                if first[-1][2]>1 or second[-1][2]>1:
                    a,b,c,d = map(vertex_at,(first[-1],second[-1],second_cap,first_cap))
                    ua,ub = hypot(a[0]-d[0],a[2]-d[2])/scale_x, hypot(b[0]-c[0],b[2]-c[2])/scale_x
                    quad('cliff',a,b,c,d,[(u,a[1]),(v,b[1]),(v,c[1]+ub),(u,d[1]+ua)])

    tier_boundaries = unary_union([p.boundary for p in tops.values()])
    for rec, _ in joins:
        left0, right0 = rec['sides'][0]
        left1, right1 = rec['sides'][1]
        bottom, top = (level * METERS_PER_LEVEL for level in rec['levels'])
        steps = rec['steps']
        for i in range(steps):
            begin, end = i / steps, (i+1) / steps
            near_left, near_right = move(left0,left1,begin), move(right0,right1,begin)
            far_left, far_right = move(left0,left1,end), move(right0,right1,end)
            y0 = bottom+(top-bottom)*i/max(1,steps-1)
            y1 = top if steps == 1 else y0
            # Left and right are arbitrary names assigned from the footprint. Ensure front-side normals.
            aa, bb, cc, dd = ((near_left[0], y0, near_left[1]), (near_right[0], y0, near_right[1]),
                              (far_right[0], y1, far_right[1]), (far_left[0], y1, far_left[1]))
            signed = (bb[0]-aa[0])*(cc[2]-aa[2])-(bb[2]-aa[2])*(cc[0]-aa[0])
            if signed > 0:
                aa,bb,cc,dd = bb,aa,dd,cc
            if rec['kind']=='ramp':
                ramp_top(aa,bb,cc,dd)
            else:
                quad(rec['kind'],aa,bb,cc,dd)
            collision.atlas_quad(rec['kind'],(aa,bb,cc,dd),rec['id'],landable=True,upward=True)
            if i+1 < steps:
                next_y = bottom+(top-bottom)*(i+1)/(steps-1)
                quad('riser', cc, dd, (dd[0],next_y,dd[2]), (cc[0],next_y,cc[2]))
                collision.atlas_quad('riser',(cc,dd,(dd[0],next_y,dd[2]),(cc[0],next_y,cc[2])),rec['id'])
            for start, finish in [(aa,dd),(bb,cc)]:
                edge = LineString([(start[0],start[2]),(finish[0],finish[2])])
                t = sorted({0, 1, *(edge.project(point,normalized=True)
                                    for point in parts(edge.intersection(tier_boundaries), 'Point'))})
                for a,b in zip(t,t[1:]):
                    v,w = move(start,finish,a),move(start,finish,b)
                    mid = edge.interpolate((a+b)/2,normalized=True)
                    level = next((n for n,p in reversed(sorted(tops.items())) if p.buffer(.00005).covers(mid)),0)
                    side_y = level*METERS_PER_LEVEL
                    if abs(v[1]-side_y)+abs(w[1]-side_y) > .0001:
                        quad('cliff',v,w,(w[0],side_y,w[2]),(v[0],side_y,v[2]))
                        collision.atlas_quad('cliff',(v,w,(w[0],side_y,w[2]),(v[0],side_y,v[2])),rec['id'])

    surface_fields = {}
    water_impacts = []
    wet_edges = unary_union([stream.shore for stream in streams.values()])
    for name, positions in packet_surfaces.items():
        fields = []
        blend_weights = {'pathEdge':path_blend,'ramp':ramp_blend}.get(name)
        for i in range(0,len(positions),3):
            x,y,z = positions[i:i+3]
            if name=='water':
                weights = streams[y].field(x,z)
                water_impacts.append(round(streams[y].impact(x,z),4))
            else:
                at = Point(x,z)
                wet = clamp(1-wet_edges.distance(at)/2.2) if streams else 0
                near_rock = clamp(1-face_edges.distance(at)/1.55) if not face_edges.is_empty else 0
                variation = ground_variation(x,z)
                growth = clamp(.12+.53*variation+.24*wet+.15*near_rock)
                if name in {'cliff','riser'}:
                    growth *= .30+.70*(1-abs((y%METERS_PER_LEVEL)/METERS_PER_LEVEL-.18))
                if name in {'bank','riverbed'}:
                    growth *= .56
                trail = blend_weights[i//3] if blend_weights is not None else float(name=='path')
                weights = growth,wet,variation,trail
            fields.extend(round(w,4) for w in weights)
        surface_fields[name] = fields
    packet = dict(version=1, visualHash=m['meta']['visualHash'], metersPerCell=METERS_PER_CELL,
                metersPerLevel=METERS_PER_LEVEL,
                bounds=[0,0,round(width/scale_x,5),round(max(p.bounds[3] for p in tops.values())/scale_z,5)],
                connectors=[rec for rec,_ in joins], bridges=bridge_records,
                surfaces=dict(packet_surfaces),pathBlend=path_blend,
                surfaceFields=surface_fields,surfaceUVs=dict(packet_uvs),
                surfaceEffects={'water':water_impacts},collision=collision.packet())
    if minor:
        packet.update(elevationRevision=m['meta']['elevationRevision'],surfaceNormals=dict(surface_normals))
    if falls:
        packet['falls'] = falls
    return packet
