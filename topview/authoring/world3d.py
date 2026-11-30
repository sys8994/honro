"""Bake the Yeonmok review meshes from the same semantic data used for walking."""
from collections import defaultdict
from math import hypot

from shapely import affinity, constrained_delaunay_triangles
from shapely.geometry import GeometryCollection, LineString, Point, Polygon, box
from shapely.ops import unary_union

from terrain import parts


METERS_PER_CELL = 1.6
METERS_PER_LEVEL = 1.5
WATER_DROP = .34
RIVERBED_DROP = .73
EXTERIOR_METERS = 30


def area(rings):
    return unary_union([Polygon(outer, holes) for outer, *holes in rings])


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
    return dict(id=link['id'], kind='bridge' if bridge else link['kind'], axis=ends,
                levels=levels, sides=shifted, steps=step_count), polygon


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


def compile_world3d(m):
    scale_x, scale_z = (m[key] / METERS_PER_CELL for key in ('tileWidth', 'tileHeight'))
    rise = m['relief']['rise']
    width, height = m['width'] * m['tileWidth'], m['height'] * m['tileHeight']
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
    path_blend = []

    def vertex(x, y, z):
        return [round(x / scale_x, 5), round(y, 5), round(z / scale_z, 5)]

    def triangle(material, a, b, c):
        packet_surfaces[material].extend(value for point in (a, b, c) for value in vertex(*point))

    def quad(material, a, b, c, d):
        triangle(material, a, b, c)
        triangle(material, a, c, d)

    def flat(material, shape, y, blend=None):
        for poly in parts(shape, 'Polygon'):
            for tri in constrained_delaunay_triangles(poly).geoms:
                a, b, c = list(tri.exterior.coords)[:3]
                if (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]) > 0:
                    b, c = c, b  # The Three-space normal at a flat surface points up.
                triangle(material, *((x,y(x,z) if callable(y) else y,z) for x,z in (a,b,c)))
                if blend:
                    path_blend.extend(round(blend(x,z),4) for x,z in (a,b,c))

    tops = {level: affinity.translate(poly, yoff=level * rise) for level, poly in levels.items() if level >= 0}
    joins = [connector_record(link,rise) for link in m['relief']['connectors']]
    cut = unary_union([poly for _, poly in joins])
    bridge_records = []
    for deck in m['decks']:
        deck = {**deck, 'levels': [next(level for level, poly in reversed(sorted(levels.items()))
                                        if poly.covers(Point(deck['start'])))] * 2}
        rec, poly = connector_record(deck,rise,True)
        bridge_records.append(rec)
        flat('bridgeSupport', poly, rec['levels'][0]*METERS_PER_LEVEL)

    higher = GeometryCollection()
    water_regions = []
    dry_levels = {}
    for level, footprint in reversed(sorted(tops.items())):
        supported = footprint.difference(higher)
        higher = higher.union(footprint)
        wet = supported.intersection(affinity.translate(source_water,yoff=level*rise))
        if not wet.is_empty:
            water_regions.append((level, wet))
        dry = supported.difference(cut.union(wet))
        dry_levels[level] = dry
        for material in ('rock', 'path', 'dirt', 'grass'):
            source = material_areas.get(material,GeometryCollection())
            paint = dry if material == 'grass' else dry.intersection(affinity.translate(source,yoff=level*rise))
            y = level * METERS_PER_LEVEL
            if material == 'path':
                margin = scale_x * .22
                solid = paint.buffer(-margin,quad_segs=2)
                if not solid.is_empty:
                    flat(material,solid,y)
                    def weight(x,z):
                        return max(0,1-solid.distance(Point(x,z))/margin)
                    flat('pathEdge',paint.difference(solid),y,weight)
                else:
                    flat(material,paint,y)
            else:
                flat(material,paint,y)
            dry = dry.difference(paint)

    extent = box(-xpad, -zpad, width+xpad, height+zpad)
    water0 = next((wet for level, wet in water_regions if level == 0), GeometryCollection())
    valley_water = exterior_water(water0,height,scale_z) if not water0.is_empty else water0
    exterior = extent.difference(higher.union(valley_water)).difference(cut)
    # Continue the known ridges into the exterior at map edges. The apron slopes
    # back into the valley and has no impact on navigation within the original map.
    blend = 5.5
    for level, footprint in reversed(sorted(tops.items())):
        if level <= 0:
            continue
        meters = affinity.scale(footprint,xfact=1/scale_x,yfact=1/scale_z,origin=(0,0))
        apron = exterior.intersection(affinity.scale(meters.buffer(blend,quad_segs=2),
                                                     xfact=scale_x,yfact=scale_z,origin=(0,0)))
        def shoulder(x,z):
            edge = Point(x/scale_x,z/scale_z)
            return level*METERS_PER_LEVEL*max(0,1-meters.distance(edge)/blend)
        flat('valley',apron,shoulder)
        for neighbor, dry in dry_levels.items():
            y0 = neighbor*METERS_PER_LEVEL
            for edge in parts(apron.boundary.intersection(dry.boundary),'LineString'):
                for a,b in zip(edge.coords,list(edge.coords)[1:]):
                    ya,yb = shoulder(*a),shoulder(*b)
                    if abs(ya-y0)+abs(yb-y0)>.0001:
                        quad('cliff',(a[0],ya,a[1]),(b[0],yb,b[1]),
                             (b[0],y0,b[1]),(a[0],y0,a[1]))
        exterior = exterior.difference(apron)
    flat('valley',exterior,0)
    for level, water in water_regions:
        if level == 0:
            water = valley_water
        y = level * METERS_PER_LEVEL
        flat('riverbed', water, y-RIVERBED_DROP)
        flat('water', water, y-WATER_DROP)
        # The authored shoreline remains the movement limit. Its visible wet
        # rock shelf falls gently into the eye-level water farther in.
        bank_width = scale_x*.18
        channel = water.buffer(-bank_width,quad_segs=2)
        lip = water.boundary
        wet_rock = y-.48
        flat('bank',water.difference(channel),
             lambda x,z: y-(y-wet_rock)*min(1,lip.distance(Point(x,z))/bank_width))
        for poly in parts(channel, 'Polygon'):
            for ring in [poly.exterior, *poly.interiors]:
                for a,b in zip(ring.coords,list(ring.coords)[1:]):
                    quad('bank', (a[0],wet_rock,a[1]), (b[0],wet_rock,b[1]),
                         (b[0],y-RIVERBED_DROP,b[1]), (a[0],y-RIVERBED_DROP,a[1]))

    for face in m['relief']['faces']:
        high, low = face['high'], face['low']
        edge = affinity.translate(LineString(face['line']),yoff=high*rise)
        for line in parts(edge.difference(cut), 'LineString'):
            for a,b in zip(line.coords,list(line.coords)[1:]):
                quad('cliff', (a[0],high*METERS_PER_LEVEL,a[1]), (b[0],high*METERS_PER_LEVEL,b[1]),
                     (b[0],low*METERS_PER_LEVEL,b[1]), (a[0],low*METERS_PER_LEVEL,a[1]))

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
            quad(rec['kind'], aa, dd, cc, bb) if signed > 0 else quad(rec['kind'], aa, bb, cc, dd)
            if i+1 < steps:
                next_y = bottom+(top-bottom)*(i+1)/(steps-1)
                quad('riser', cc, dd, (dd[0],next_y,dd[2]), (cc[0],next_y,cc[2]))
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

    return dict(version=1, visualHash=m['meta']['visualHash'], metersPerCell=METERS_PER_CELL,
                metersPerLevel=METERS_PER_LEVEL,
                bounds=[0,0,round(width/scale_x,5),round(max(p.bounds[3] for p in tops.values())/scale_z,5)],
                connectors=[rec for rec,_ in joins], bridges=bridge_records,
                surfaces=dict(packet_surfaces),pathBlend=path_blend)
