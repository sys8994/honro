"""python tools/rebirth/folk/install.py kind ...: packs the built models, puts them in the game and writes their rows of the manifest.  HONRO_GLTF_TOOLS: folder with node_modules (see ../pack-glb.mjs).
Afterwards: node --import ./topview/tests/no-pictures.mjs topview/tools/sample-actor-geometry.mjs --settled kind ... (it ends with build-actor-geometry.mjs)"""
import hashlib, json, os, subprocess, sys
from base import REPO, WORK
DIR = os.path.join(REPO, 'topview/assets/characters3d'); MAN = os.path.join(DIR, 'manifest.json')
m = json.load(open(MAN))
# What these hold is another length than it was: in the fall it is laid down anew.
LAID = {'npc_gilchan'}
for kind in sys.argv[1:]:
    out = os.path.join(DIR, kind + '.glb'); subprocess.check_call(['node', os.path.join(REPO, 'tools/rebirth/pack-glb.mjs'), os.environ['HONRO_GLTF_TOOLS'], os.path.join(WORK, kind + '.glb'), out], stdout=subprocess.DEVNULL)
    if kind in LAID: subprocess.check_call(['node', '--import', os.path.join(REPO, 'topview/tests/no-pictures.mjs'), os.path.join(REPO, 'tools/character-pipeline/settle-death.mjs'), out, out], stdout=subprocess.DEVNULL)
    b = open(out, 'rb').read(); j = json.loads(b[20:20 + int.from_bytes(b[12:16], 'little')]); n = sum(j['accessors'][p['indices']]['count'] // 3 for q in j['meshes'] if not q['name'].startswith('tier') for p in q['primitives'])
    r = m[kind]; r.update(source='tools/rebirth/folk/cast.py', glbSha256=hashlib.sha256(b).hexdigest(), triangles=n, tailored=True); print(kind, n, 'triangles', len(b) // 1024, 'kB')
subprocess.run(['node', '-e', 'const b=[];process.stdin.on("data",x=>b.push(x)).on("end",()=>require("fs").writeFileSync(process.argv[1],JSON.stringify(JSON.parse(Buffer.concat(b)),null,2)+"\\n"))', MAN], input=json.dumps(m, ensure_ascii=False).encode(), check=True)
