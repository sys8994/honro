"""Reject a stale image, collision file, or bake recipe before packaging."""
import hashlib
import json
from collections import Counter
from fractions import Fraction
from pathlib import PurePosixPath
from shapely.geometry import Polygon
from terrain import TV, SOURCE
from compile import compile_source, destinations, encode, encode_world3d, navigation_revision, use_released_hashes

def fingerprint(paths):
    hash=hashlib.sha256()
    names = {PurePosixPath(file.relative_to(TV).as_posix()): file for file in paths}
    for name, file in sorted(names.items()):
        hash.update(name.as_posix().encode()+b'\0')
        hash.update(hashlib.sha256(file.read_bytes()).digest())
    return hash.hexdigest()

def recipe(data):
    files=[TV/'src'/f'{n}.mjs' for n in ('terraces','relief','ground','space','headwater','alluvial-banks')]
    files += [TV/'tools/bake-campaign.py',TV/'assets/source/isometric-pass-surfaces.png',TV/'assets/source/act1/granite-ridge.webp',TV/'assets/source/act1/valley-depth.webp']
    files += [TV/'assets/terrain'/n for n in ('dirt_texture.png','rock_texture.png')]
    files.append(TV/'assets/terrain/yeonmok/current.webp')
    files += [TV/'assets/props'/(o['asset']+'.png') for o in data['objects']]
    if data['decks']:files.extend([TV/'assets/terrain/deck-grain.webp',TV/'assets/props/broken_sill.png'])
    return fingerprint(files)

def tile_files(folder,manifest):
    tile=manifest['tile']
    return [folder/'preview.webp',folder/'editor.webp']+[folder/f'bank-{x//tile}-{y//tile}.webp' for x in range(0,manifest['width'],tile) for y in range(0,manifest['height'],tile)]

# Each field is stored in the same triangle/vertex order as the render positions.
VERTEX_STREAMS = {'surfaceFields': 4, 'surfaceNormals': 3, 'surfaceUVs': 2, 'surfaceEffects': 1}

def triangles(points, streams=(), drop_coincident=False):
    count = len(points)//3
    if len(points)%9 or any(len(values) != count*width for values, width in streams):
        raise ValueError('Incomplete triangle stream')
    ordered = Counter()
    for i in range(0, count, 3):
        xyz = [tuple(points[j*3:j*3+3]) for j in range(i, i+3)]
        if drop_coincident and len(set(xyz)) < 3:
            continue  # Coincident render vertices cover no pixels; collision still compares exactly.
        vertices = tuple(point + tuple(v for values, width in streams for v in values[j*width:j*width+width])
                         for j, point in enumerate(xyz, i))
        ordered[min(vertices, vertices[1:]+vertices[:1], vertices[2:]+vertices[:2])] += 1
    return ordered

def planar_edges(patches):
    # Compare oriented boundaries per exact plane. Interior diagonals cancel.
    edges = Counter()
    for triangle, count in patches.items():
        a, b, c = (tuple(Fraction(str(n)) for n in point) for point in triangle)
        u, v = (tuple(q-p for p, q in zip(a, point)) for point in (b, c))
        normal = tuple(u[i-2]*v[i-1] - u[i-1]*v[i-2] for i in range(3))
        scale = next((abs(n) for n in normal if n), None)
        if scale is None:
            return None
        normal = tuple(n/scale for n in normal)
        plane = (*normal, sum(p*n for p, n in zip(a, normal)))
        for start, end in zip(triangle, triangle[1:]+triangle[:1]):
            low, high = sorted((start, end))
            edges[plane, low, high] += count if start == low else -count
    return {edge: count for edge, count in edges.items() if count}


def same_collision(points, other):
    if points == other:
        return True
    if len(points) != len(other):
        return False
    left, right = triangles(points), triangles(other)
    if left == right:
        return True
    edges = planar_edges(left-right)
    return edges is not None and edges == planar_edges(right-left)


def same_render_surface(points, other, streams, other_streams):
    if points == other and streams == other_streams:
        return True
    if len(points) != len(other):
        return False
    left, right = triangles(points, streams, True), triangles(other, other_streams, True)
    if left == right:
        return True
    left, right = left-right, right-left
    # Alternate diagonals must retain both planar coverage and each vertex attribute.
    if {v for triangle in left for v in triangle} != {v for triangle in right for v in triangle}:
        return False
    planes = []
    for patch in (left, right):
        geometry = Counter()
        for triangle, count in patch.items():
            geometry[tuple(v[:3] for v in triangle)] += count
        planes.append(planar_edges(geometry))
    return planes[0] is not None and planes[0] == planes[1]


def same_world_geometry(released, generated):
    """Compare exact oriented triangles with their attributes if GEOS changes emission order."""
    a, b = json.loads(released), json.loads(generated)
    geometry = {'surfaces', 'collision', 'pathBlend', *VERTEX_STREAMS}
    if {k:v for k,v in a.items() if k not in geometry} != {k:v for k,v in b.items() if k not in geometry}:
        return False
    for field in ('surfaces', *VERTEX_STREAMS):
        if (field in a) != (field in b) or a.get(field, {}).keys() != b.get(field, {}).keys():
            return False
    if ('pathBlend' in a) != ('pathBlend' in b):
        return False
    if 'pathEdge' not in a['surfaces'] and (a.get('pathBlend') or b.get('pathBlend')):
        return False
    try:
        for name, points in a['surfaces'].items():
            left = [(a[field][name], width) for field, width in VERTEX_STREAMS.items() if name in a.get(field, {})]
            right = [(b[field][name], width) for field, width in VERTEX_STREAMS.items() if name in b.get(field, {})]
            if name == 'pathEdge' and 'pathBlend' in a:
                left.append((a['pathBlend'], 1))
                right.append((b['pathBlend'], 1))
            if not same_render_surface(points, b['surfaces'][name], left, right):
                return False
        x, y = a['collision'], b['collision']
        if {k:v for k,v in x.items() if k!='surfaces'} != {k:v for k,v in y.items() if k!='surfaces'}:
            return False
        for left, right in zip(x['surfaces'], y['surfaces'], strict=True):
            if {k:v for k,v in left.items() if k!='points'} != {k:v for k,v in right.items() if k!='points'}:
                return False
            if not same_collision(left['points'], right['points']):
                return False
    except (KeyError, ValueError, TypeError):
        return False
    return True

def same_map_data(released, generated):
    # GEOS may rotate water rings or emit the same polygons in another order.
    # The old revision includes that order. Validate both IDs before normalizing.
    left, right = json.loads(released), json.loads(generated)
    for data in (left, right):
        if data['meta'].pop('revision') != navigation_revision(data):
            return False
        data['blockedWater'] = sorted(Polygon(group[0], group[1:]).normalize().wkb
                                      for group in data['blockedWater'])
    return left == right


def verify():
    archive=json.loads((SOURCE/'legacy.json').read_text())
    for file,expected in archive['sources'].items():
        if hashlib.sha256((TV/file).read_bytes()).hexdigest()!=expected:raise ValueError(f'{file}: frozen authoring source; migrate through Tiled')
    legacy=archive['maps']
    maps=[(p,compile_source(p)) for p in sorted(SOURCE.glob('*.tmj'))]
    expected={path.stem for p,m in maps for path in destinations(p,m) if path}
    runtime={p.stem for p in (TV/'data').glob('*.json')}
    if expected&set(legacy) or expected|set(legacy)|{'yeonmok-world3d'}!=runtime:raise ValueError('unregistered runtime map; migrate through Tiled')
    for key,old in legacy.items():
        file=TV/'data'/(key+'.json');folder=TV/'assets/terrain'/key
        if fingerprint([file,*folder.glob('*')])!=old:raise ValueError(f'{key}: frozen legacy release changed; migrate to Tiled')
    for file,m in maps:
        out,world=destinations(file,m)
        name=out.stem
        # A Doodad used only by CTE changes the shared catalogue's source hash
        # without changing a frozen Tiled map. Verify every map and world
        # field below, retaining the released identifiers on equivalent data.
        use_released_hashes(m,json.loads(out.read_bytes()))
        released, generated = out.read_bytes(), encode(m)
        if released != generated and not same_map_data(released, generated):
            raise ValueError(f'{name}: runtime data differs from Tiled')
        if world:
            released, generated = world.read_bytes(), encode_world3d(m)
            if released != generated and not same_world_geometry(released, generated):
                raise ValueError(f'{name}: 3D geometry differs from Tiled; recompile the map')
        if m['meta'].get('map3'):
            continue  # This input only has a native 3D packet, with no planar bake.
        folder=TV/'assets/terrain'/name;manifest=json.loads((folder/'field.json').read_text())
        if manifest.get('visualHash') != m['meta']['visualHash']:
            raise ValueError(f'{name}: stale visual bake; re-bake edited terrain')
        if (manifest['folder'],manifest['width'],manifest['height'],manifest['revision'],manifest['density'],manifest['tile'])!=(name,m['width']*m['tileWidth'],m['height']*m['tileHeight'],m['meta']['revision'],1.5,512) or manifest['recipe']!=recipe(m) or manifest['pixels']!=fingerprint(tile_files(folder,manifest)):raise ValueError(f'{name}: stale or modified terrain bake')
if __name__=='__main__':
    verify()
