"""Write verified GLB digests, animation lengths and atlas bounds into the runtime manifest."""
import argparse
import hashlib
import json
from pathlib import Path
import struct
import subprocess

ROOT = Path(__file__).resolve().parents[3]
ASSETS = ROOT / 'topview/assets/characters3d'
STRIDES = {'hound': .45, 'boar': .51, 'stag': .74, 'crow': 1.08, 'bat': .91,
           'possessed': .62, 'mourner': .62, 'medium': .62, 'village_woman': .62, 'village_healer': .62}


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
                strideM=STRIDES.get(kind, .7), clips=clips)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('kind', nargs='+')
    args = parser.parse_args()
    current = ASSETS/'manifest.json'
    original = current.read_bytes()
    proposed = json.loads(original)
    for k in args.kind:
        proposed[k] = card(ASSETS/(k+'.glb'), k)
    try:
        current.write_text(json.dumps(proposed, indent=2)+'\n')
        data = subprocess.check_output(['node',str(ROOT/'topview/characters/measure-bounds.mjs'), *args.kind])
        for k, v in json.loads(data).items():
            if any(n > m for n,m in zip(v['maximum'], (63,95,31))):
                raise ValueError(f"{k} exceeds atlas bounds {v['maximum']}")
            proposed[k]['bounds'] = v['maximum']
            print(k, v['maximum'], proposed[k]['glbSha256'])
        current.write_text(json.dumps(proposed, indent=2)+'\n')
    except BaseException:
        current.write_bytes(original)
        raise


if __name__=='__main__':
    main()
