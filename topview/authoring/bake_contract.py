"""Reject a stale image, collision file, or bake recipe before packaging."""
import hashlib
import json
from pathlib import Path
from terrain import TV, SOURCE
from compile import compile_source, destinations, encode, encode_world3d, use_released_hashes

def fingerprint(paths):
    hash=hashlib.sha256()
    for file in sorted(set(paths)):
        hash.update(str(file.relative_to(TV)).encode()+b'\0')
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
        if not m['meta'].get('map3') or m['meta']['stage']<=3:
            use_released_hashes(m,json.loads(out.read_bytes()))
        if out.read_bytes()!=encode(m):raise ValueError(f'{name}: runtime data differs from Tiled')
        if world and world.read_bytes()!=encode_world3d(m):
            raise ValueError(f'{name}: 3D geometry differs from Tiled; recompile the map')
        if m['meta'].get('map3'):
            continue  # This input only has a native 3D packet, with no planar bake.
        folder=TV/'assets/terrain'/name;manifest=json.loads((folder/'field.json').read_text())
        if manifest.get('visualHash') != m['meta']['visualHash']:
            raise ValueError(f'{name}: stale visual bake; re-bake edited terrain')
        if (manifest['folder'],manifest['width'],manifest['height'],manifest['revision'],manifest['density'],manifest['tile'])!=(name,m['width']*m['tileWidth'],m['height']*m['tileHeight'],m['meta']['revision'],1.5,512) or manifest['recipe']!=recipe(m) or manifest['pixels']!=fingerprint(tile_files(folder,manifest)):raise ValueError(f'{name}: stale or modified terrain bake')
if __name__=='__main__':
    verify()
