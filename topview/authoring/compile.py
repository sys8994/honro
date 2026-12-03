"""Tiled and headless authoring share this entry point and error vocabulary."""
import argparse
from collections import defaultdict
import hashlib
import json
import os
import tempfile
from pathlib import Path
from terrain import TV, SOURCE, load_map, props, check
from world3d import compile_world3d, complete_tier_faces, area
from world3d_elevation import LAYER, read_elevation
from shapely import affinity
from shapely.geometry import LineString, box

def digest(data):
    return hashlib.sha256(data).hexdigest()

def encode(data):
    return (json.dumps(data, ensure_ascii=False, separators=(',',':'),allow_nan=False)+'\n').encode()

def canonical_geometry(value):
    # Tiled rewrites 2.0 as 2 and removes floating-point serialization noise.
    # One billionth of a map unit is well below the compiler's geometric tolerance.
    if isinstance(value, float):
        value = round(value, 9)
        return int(value) if value.is_integer() else value
    if isinstance(value, list):
        return [canonical_geometry(item) for item in value]
    if isinstance(value, dict):
        return {key: canonical_geometry(item) for key, item in value.items()}
    return value

def content_digest(value):
    return digest(json.dumps(value,sort_keys=True,ensure_ascii=False,
                             separators=(',',':'),allow_nan=False).encode())

def world3d_packet(m):
    # The early Full 3D atlas and practice share this repair. Add the closed
    # risers to the bake input without changing the walk map or save height ID.
    if m['meta'].get('map3') and m['meta']['stage']<=3:
        relief=m['relief']
        rise=relief['rise']
        tiers={int(level):affinity.translate(area(rings),yoff=int(level)*rise)
               for level,rings in relief['levels'].items() if int(level)>=0}
        faces=defaultdict(list)
        for face in relief['faces']:
            high,low=face['high'],face['low']
            faces[high,low].append(affinity.translate(LineString(face['line']),yoff=high*rise))
        counts={pair:len(lines) for pair,lines in faces.items()}
        complete_tier_faces(tiers,faces,box(0,0,m['width']*m['tileWidth'],m['height']*m['tileHeight']))
        added=[{'high':high,'low':low,'line':list(affinity.translate(line,yoff=-high*rise).coords)}
               for (high,low),lines in faces.items() for line in lines[counts.get((high,low),0):]]
        if added:
            m={**m,'relief':{**relief,'faces':[*relief['faces'],*added]}}
    return canonical_geometry(compile_world3d(m))

def encode_world3d(m):
    return encode(world3d_packet(m))

def atomic(path,data):
    if path.exists() and path.read_bytes()==data:return
    fd,tmp=tempfile.mkstemp(dir=path.parent)
    try:
        with os.fdopen(fd,'wb') as out:out.write(data)
        os.replace(tmp,path)
    finally:
        if os.path.exists(tmp):os.unlink(tmp)

def compile_source(file):
    registry=SOURCE/'doodads.json'
    doc=json.loads(file.read_bytes());key=props(doc)['mapId']
    ground_atlas=props(doc).get('world3dGroundAtlas',False)
    if file.suffix=='.tmj':check(file.stem in (key,key+'-pre-map3'),key,'source filename must match mapId')
    minor_layers=[layer for layer in doc['layers'] if layer['name']==LAYER]
    original={**doc,'layers':[layer for layer in doc['layers'] if layer['name']!=LAYER]}
    m=canonical_geometry(load_map(original,json.loads(registry.read_bytes())))
    if minor_layers:
        check(key=='yeonmok' or ground_atlas,key,'MinorElevation requires a Full 3D map')
        config=read_elevation(minor_layers,m['relief']['levels'],m['relief']['rise'])
        m['minorElevation']=canonical_geometry(json.loads(json.dumps(config)))
    contracts=json.loads((SOURCE/'campaign-contracts.json').read_bytes())
    if key in contracts:
        contract=contracts[key]
        check(m['meta']['stage']==contract['stage'],key,'campaign stage mismatch')
        for category,available in [('actors',set(m['actorSites'])|set(m['placements'])),('anchors',m['anchors']),('spawns',set(m['spawnSites'])|set(m['waveSites']))]:
            required=contract[category]
            if ground_atlas:
                required=[name for name in required if not name.startswith(('foe-','watch-1-'))]
                if key=='act1-05' and category=='actors':
                    required.remove('watch-5-cave-mouth-4-2')
            missing=set(required)-set(available)
            check(not missing,key,'missing native '+category+': '+', '.join(sorted(missing)))
        if key=='act1-05':check(any(f['target']=='cleat' and f['opening']=='waterfallSight' for f in m['relief']['falls']),key,'missing native water ritual')
        if m['meta']['stage']==2:check(len(m['convoy'])>=2,key,'missing native escort')

    signature=digest(file.read_bytes()+registry.read_bytes()+(TV/'authoring/terrain.py').read_bytes())
    # Hash the compiled visual inputs independently from save/navigation identity.
    visual = {key: m[key] for key in ('width','height','tileWidth','tileHeight','cell','grid',
              'trails','objects','river','decks','surfaceRegions','relief')}
    m['meta']['visualHash']=content_digest(visual)
    m['meta']['authorHash']=signature
    if ground_atlas:
        check('minorElevation' in m,key,'MAP-3 requires MinorElevation')
        m['meta']['map3']=True
    if 'minorElevation' in m:
        sources=[TV/'authoring'/f'{name}.py' for name in ('world3d','world3d_elevation','world3d_profiles','world3d_collision')]
        if m['relief']['falls'] and ground_atlas:
            sources.append(TV/'authoring/world3d_waterfall.py')
        geometry_hash=digest(b''.join(source.read_bytes() for source in sources))
        m['meta']['elevationRevision']=content_digest([m['meta']['visualHash'],m['minorElevation'],geometry_hash])[:16]
    m['meta']['revision']=navigation_revision(m)
    return m


def navigation_revision(m):
    # A topology edit invalidates saved navigation independently of the story revision.
    topology={k:m[k] for k in ('blockedWater','blockedShots','anchors','placements','convoy','actorSites','spawnSites')}
    topology['footprints']=[[o['id'],o['x'],o['y'],o['radius'],o.get('foundation'),o.get('foundations'),o['blocksMovement'],o['blocksProjectile']] for o in m['objects'] if o['blocksMovement'] or o['blocksProjectile']]
    return int(content_digest(topology)[:12],16)


def destinations(file, map_data):
    key=file.stem.removesuffix('-pre-map3')
    root=TV/'data'
    if map_data['meta'].get('map3'):
        return root/(key+'-map3.json'),root/(key+'-world3d-map3.json')
    return root/(key+'.json'),root/'yeonmok-world3d-hybrid.json' if key=='yeonmok' else None


def use_released_hashes(map_data, released):
    # The source and geometry signatures of older saves predate the ground
    # atlas. Preserve them when recompiling the same released input.
    current=map_data['meta']
    previous=released['meta']
    if (current['visualHash'],current['revision'],map_data.get('minorElevation')) == (
            previous['visualHash'],previous['revision'],released.get('minorElevation')):
        for key in ('authorHash','elevationRevision'):
            if key in previous:
                current[key]=previous[key]

def pilot_physics(packet):
    result={key:value for key,value in packet.items() if key not in ('visualHash','elevationRevision')}
    result['connectors']=[{key:value for key,value in link.items() if key!='finish'}
                          for link in packet['connectors']]
    return result

if __name__=='__main__':
    ap=argparse.ArgumentParser();ap.add_argument('files',nargs='*',type=Path);ap.add_argument('--validate',action='store_true');ap.add_argument('--check',action='store_true');args=ap.parse_args()
    files=args.files or sorted(SOURCE.glob('*.tmj'))
    pending=[]
    for file in files:
        try:
            m=compile_source(file);dest,world=destinations(file,m)
            is_pilot=m['meta'].get('map3') and m['meta']['stage']<=3
            previous=json.loads(dest.read_bytes()) if dest.exists() and (is_pilot or not m['meta'].get('map3')) else None
            if previous:use_released_hashes(m,previous)
            packet=world3d_packet(m) if world else None
            if (is_pilot and previous and world.exists() and m['meta']['revision']==previous['meta']['revision']
                    and m['meta']['elevationRevision']!=previous['meta']['elevationRevision']):
                # Display-only refreshes can keep the released save surface.
                if pilot_physics(json.loads(encode(packet)))==pilot_physics(json.loads(world.read_bytes())):
                    packet['elevationRevision']=m['meta']['elevationRevision']=previous['meta']['elevationRevision']
            data=encode(m)
            if args.check and (not dest.exists() or dest.read_bytes()!=data):raise ValueError('compiled data differs; recompile from Tiled')
            pending.append((dest,data));print(f"{file.name}: {len(m['relief']['faces'])} edge segments, {len(m['objects'])} doodads")
            if world:
                world_data=encode(packet)
                if args.check and (not world.exists() or world.read_bytes()!=world_data):
                    raise ValueError('compiled 3D geometry differs; recompile from Tiled')
                pending.append((world,world_data))
        except (KeyError,TypeError,ValueError) as err:ap.exit(1,f'{file.name}: {err}\n')
    if not args.validate and not args.check:
        for dest,data in pending:atomic(dest,data)
