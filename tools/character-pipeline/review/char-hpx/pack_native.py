"""Trim capture scratch frames from the evidence artifact and record browser hashes."""
import argparse
from hashlib import sha256
from html import escape
import json
from math import dist
from pathlib import Path
import shutil
import subprocess
from summarize import stats

checks = {
    'jump': ('JumpStart','AirLoop','Fall','LandSoft'),
    'jump-hud': ('JumpStart','AirLoop','Fall','LandSoft'),
    'skid': ('Brace',),
    'ground-impulse': ('Stagger',),
    'air-impulse': ('Hurt','Fall','LandSoft'),
    'drop': ('Fall','LandHard'),
    'cliff': ('Fall','LandHard'),
    'ledge': ('JumpStart','Fall','LandSoft'),
    'corpse': ('Death',),
    'archery': ('Hold','Release','Recover'),
}

def package(root:Path, take:str):
    gallery=[]
    summaries=[]
    errors=[]
    for receipt in sorted(root.rglob('receipt.json')):
        folder=receipt.parent
        data=json.loads(receipt.read_text())
        if 'batch' in data: continue
        result=stats(receipt)
        result['file']=receipt.relative_to(root).as_posix()
        summaries.append(result)
        if data.get('error') or data.get('errors'):
            errors.append((result['file'],data.get('error') or data['errors']))
        case=data.get('case')
        glb=data.get('hashes',{}).get('topview/assets/characters3d/seolo.glb')
        if glb!=data.get('expectedGLB') or not glb: errors.append((result['file'],'GLB was not browser-verified'))
        for module,digest in data.get('hashes',{}).items():
            local=Path(module or 'index.html')
            if not local.is_file() or sha256(local.read_bytes()).hexdigest()!=digest:
                errors.append((result['file'],f'executable hash mismatch: {module}'))
        if data.get('frames'):
            for phase in checks.get(case,()):
                if not result['clipCounts'].get(phase):
                    errors.append((result['file'],f'expected phase {phase} absent'))
            if case=='corpse' and not (any(f.get('air') and f.get('dead') and f.get('frame',0)>42 for f in data['frames'])
                                      and not result['corpseFootLocks'] and result['rootError'] is not None
                                      and result['rootError']<1e-5):
                errors.append((result['file'],'corpse reimpulse/root contract not observed'))
            if case=='ledge' and not any(f.get('grounded') and f.get('xyz',{}).get('y',99)<11.2
                                         and f['xyz']['z']>1 for f in data['frames']):
                errors.append((result['file'],'actor did not cross onto upper support of authored ledge'))
            if case=='archery':
                launches=[event for event in data.get('events',[]) if event['type']=='topviewActorLaunch']
                if len(launches)!=1:
                    errors.append((result['file'],'expected one ordinary launch'))
                else:
                    event=launches[0]
                    projectile=event['event']['projectile']
                    state=projectile['launchState']
                    tip=event.get('lastRenderedArrow',{}).get('bones',{}).get('SeoloArrowTip')
                    guide=event.get('guide')
                    if state['pitch']!=80 or not guide or not tip or any(
                        dist(tuple(p[key] for key in 'xyz'),tuple(state['xyz'][key] for key in 'xyz'))>1e-4
                        for p in (tip,guide['xyz'],projectile)):
                        errors.append((result['file'],'80-degree visual, guide and simulator origin did not agree'))
        source=folder/'motion.mp4'
        if source.exists():
            subprocess.run(['ffmpeg','-hide_banner','-v','error','-i',str(source),'-f','null','-'],check=True)
            name=escape(case if case else folder.name)
            asset=escape(source.relative_to(root).as_posix(),quote=True)
            log=escape(receipt.relative_to(root).as_posix(),quote=True)
            gallery.append(f'<h2>{name}</h2><video controls preload="metadata" src="{asset}"></video><p><a href="{log}">시점별 HPX·자세 기록</a></p>')
        else:
            errors.append((result['file'],'video absent'))
        frames=folder/'frames'
        if frames.is_dir():
            track=data.get('frames',[])
            phases=checks.get(case,('Hold','Release','Recover'))
            for phase in phases:
                match=[row for row in track if row.get('clip')==phase and (row.get('bounds') or {}).get('full')]
                if match:
                    source=frames/f"{match[len(match)//2]['frame']:03d}.jpg"
                    target=folder/f'{phase}.png'
                    subprocess.run(['ffmpeg','-y','-hide_banner','-v','error','-i',str(source),'-frames:v','1',str(target)],check=True)
            shutil.rmtree(frames)
    raw=root/'original-recording'
    if raw.is_dir(): shutil.rmtree(raw)
    summary=root/'summary.json'
    summary.write_text(json.dumps({'take':take,'cases':summaries,'captureErrors':errors},ensure_ascii=False,indent=2)+'\n')
    (root/'index.html').write_text('<!doctype html><meta charset="utf-8"><title>설오 HPX 검수</title>'
        '<style>body{background:#18201f;color:#f3eee1;font:16px system-ui;max-width:990px;margin:3em auto}a{color:#acd6d7}video{display:block;max-width:100%}</style>'
        f'<h1>설오 HPX 검수 · {escape(take)}</h1>'
        '<p>일반 실행 영상은 브라우저에서 실제로 표시된 시간입니다. 고정 프레임 촬영은 게임 엔진과 렌더러를 재생 시각에 맞춰 진행했습니다. 준비된 물리 조건은 각 기록에 명시했습니다.</p>'
        '<p><a href="summary.json">요약과 미확인 항목</a> · <a href="revision.txt">검수 판본</a></p>' + ''.join(gallery),
        encoding='utf-8')
    sums=[]
    for file in sorted(root.rglob('*')):
        if file.is_file() and file.name!='SHA256SUMS':
            sums.append(f'{sha256(file.read_bytes()).hexdigest()}  {file.relative_to(root).as_posix()}')
    (root/'SHA256SUMS').write_text('\n'.join(sums)+'\n')
    if errors or not summaries:
        raise SystemExit(json.dumps({'errors':errors,'recorded':len(summaries)},ensure_ascii=False))

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('root',type=Path)
    parser.add_argument('take')
    args=parser.parse_args()
    package(args.root,args.take)
