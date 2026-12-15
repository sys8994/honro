"""Write verified GLB digests, animation lengths and visible death offsets into the runtime manifest."""
import argparse
import hashlib
import json
from pathlib import Path
import struct
import subprocess

ROOT = Path(__file__).resolve().parents[3]
ASSETS = ROOT / 'topview/assets/characters3d'
FAMILY = {
    'quadruped': ('hound','boar','stag'),
    'wing': ('bat','crow'),
    'spirit': ('ghost','shade'),
    'lamp': ('lantern','summon_lantern'),
    'frame': ('warden','pier_warden','ferry_warden','empty_bier','summon_earthbound','summon_eater'),
    'apparition': ('summon_'+name for name in ('charger','warden','host','echo','stalker')),
}
CREATURES = {k: group for group, kinds in FAMILY.items() for k in kinds}


def card(path, kind):
    contents = path.read_bytes()
    if contents[:4] != b'glTF':
        raise ValueError(f'Invalid mesh {path}')
    size = struct.unpack_from('<I', contents, 12)[0]
    gltf = json.loads(contents[20:20+size])
    if not gltf.get('skins') or not gltf.get('meshes'):
        raise ValueError(f'Missing skin {path}')
    clips = {a['name']: max(gltf['accessors'][s['input']]['max'][0] for s in a['samplers']) for a in gltf['animations']}
    if set(clips) != {'Idle','Walk','Prepare','Attack','Recover','Hurt','Death'}:
        raise ValueError(f'Missing registered Action {kind}: {list(clips)}')
    return dict(source=f'experiments/act1-monsters/model/{kind}.blend', glbSha256=hashlib.sha256(contents).hexdigest(),
                creatureFamily=CREATURES[kind], clips=clips,
                triangles=sum(gltf['accessors'][p['indices']]['count']//3
                              for mesh in gltf['meshes'] for p in mesh['primitives']))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('kind', nargs='+')
    args = parser.parse_args()
    current = ASSETS/'manifest.json'
    original = current.read_bytes()
    proposed = json.loads(original)
    for k in args.kind:
        if k not in CREATURES or k not in proposed:
            raise ValueError(f'Expected an existing nonhuman creature, got {k}')
        proposed[k].update(card(ASSETS/(k+'.glb'), k))
        proposed[k].pop('bounds', None)  # retired sprite atlas
    try:
        current.write_text(json.dumps(proposed, indent=2, ensure_ascii=False)+'\n')
        subprocess.run(['node', str(ROOT/'topview/tools/sample-actor-geometry.mjs'),
                        '--creatures', *args.kind], check=True, cwd=ROOT)
    except BaseException:
        current.write_bytes(original)
        raise


if __name__=='__main__':
    main()
