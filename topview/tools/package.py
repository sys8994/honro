"""Create an independent static root using the pinned Honro runtime and Act I."""
import argparse,json,re,shutil,subprocess
from pathlib import Path
from urllib.parse import unquote,urlsplit

root=Path(__file__).resolve().parents[2]
parser=argparse.ArgumentParser()
parser.add_argument('out',type=Path)
args=parser.parse_args()
out=args.out.resolve()
if any(p in (root,root/'topview',root/'web') for p in [out]) or (out.exists() and any(out.iterdir())):
    raise SystemExit('Choose a new empty output directory')
out.mkdir(parents=True,exist_ok=True)
subprocess.run([__import__('sys').executable,str(root/'topview/authoring/bake_contract.py')],check=True)
manifest=json.loads((root/'web/manifest.json').read_text())
runtime=json.loads((root/'topview/generated/native.json').read_text())
project=runtime['project']
files={r['path'] for r in manifest['files']}
pending=set(runtime['modules']+runtime['styles']+[project,'index.html','HONRO.html','topview/index.html','topview/world3d.html','topview/motions.html','topview/style.css','topview/ui.css','topview/generated/native.json','topview/data/yeonmok.json'])
pending.update([
    'topview/editable/cte/cte-lab.hmap.json',
    'topview/editable/terrain/doodads.json',
    'topview/assets/projectiles/physical.png',
    'topview/assets/projectiles/vfx1/projectiles.glb',
    'topview/assets/ui/seal.svg',
    'game/docs/topview/WORLD_3D_CTE15_EDITOR_STATUS.ko.md',
    'game/docs/topview/WORLD_3D_CTE16_STATUS.ko.md',
    'game/docs/topview/WORLD_3D_CTE17_STATUS.ko.md',
])
pending.update('topview/characters/'+name for name in ('renderer.mjs','worker.mjs','world-api.mjs','THREE-LICENSE.txt','MESHOPT-LICENSE.txt'))
pending.update(str(p.relative_to(root)) for p in (root/'topview/assets/characters3d').iterdir() if p.suffix in ('.glb','.json'))
for folder in ['data','src','editor','assets/terrain','assets/world3d']:
    pending.update(str(p.relative_to(root)) for p in (root/'topview'/folder).rglob('*') if p.is_file() and p.name!='editor.webp')
for asset in json.loads((root/'topview/editable/terrain/doodads.json').read_text()):
    for name in [asset+'.webp',asset+'-base.webp']:
        icon=root/'topview/assets/props'/name
        if icon.is_file():pending.add(str(icon.relative_to(root)))
# Share the game's stage-to-texture mapping, including later waves and speakers.
textures=subprocess.check_output(['node',Path(__file__).with_name('list-field-textures.mjs')],text=True)
pending.update('topview/assets/'+path for path in textures.splitlines())
# Act I menus can show learned and locked techniques
# and equipment, including their native icon, portrait and SFX catalogues.
for file in files:
    if file.startswith(('web/fonts/','web/graphics/skill-icon-','web/graphics/honro_equipment_icons-','web/graphics/honro_skill_audio-','web/graphics/portrait-','web/graphics/npc-portrait-')):
        pending.add(file)
scores=json.loads((root/'shared/data/bgm-stages.json').read_text());musicIds={'01'}
for id in range(1,11):
    score=scores[str(id)];musicIds.update([score['start'],*score['loop']])
catalog=json.loads((root/'shared/data/bgm.json').read_text())
for row in catalog:
    if row['id'] in musicIds:pending.add('assets/bgm/'+row['file'])
registered=re.compile(r'web/(?:data|graphics|fonts|runtime|styles)/[^"\'<>\\\s?#]+')
relative=re.compile(r'(?:from\s*|import\s*(?:\(\s*)?)["\'](\.{1,2}/[^"\']+)["\']')
copied=set()
while pending:
    name=pending.pop()
    if name in copied:continue
    src=root/name;dst=out/name
    if not src.is_file() or not src.resolve().is_relative_to(root):raise ValueError(name)
    dst.parent.mkdir(parents=True,exist_ok=True)
    if name==project:
        data=json.loads(src.read_text());pending.update([data['base'],data['shared']])
        for i,chapter in enumerate(data['catalog']):
            if 1<=chapter['metadata']['stageId']<=10:pending.update([data['stages'][i],data['stageLibraries'][i]])
        shutil.copyfile(src,dst);copied.add(name);continue
    shutil.copyfile(src,dst);copied.add(name)
    if src.suffix not in {'.mjs','.js','.json','.css','.html'}:continue
    contents=src.read_text()
    for path in registered.findall(contents):
        if path in files:pending.add(path)
    for ref in relative.findall(contents):
        local=(src.parent/unquote(urlsplit(ref).path)).resolve()
        if local.is_file() and local.is_relative_to(root):pending.add(str(local.relative_to(root)))
print(f'{len(copied)} files, {sum(p.stat().st_size for p in out.rglob("*") if p.is_file() and p.name!='editor.webp')/1048576:.1f} MiB')
