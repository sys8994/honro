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
            phases = checks.get(case,())
            if data.get('earlyArrowRelease'):
                phases = ('Draw','Release','Recover')
            for phase in phases:
                if not result['clipCounts'].get(phase):
                    errors.append((result['file'],f'expected phase {phase} absent'))
            if case=='skid' and not (any(f.get('slidingFit') for f in data['frames']) and
                                     not any(f.get('feetLocked') and f.get('clip')=='Brace' for f in data['frames'])):
                errors.append((result['file'],'moving-sole fit absent or Brace world-pinned'))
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
                    rendered=event.get('lastRenderedArrow') or {}
                    tip=rendered.get('bones',{}).get('SeoloArrowTip')
                    render_state=rendered.get('renderedLaunch') or {}
                    guide=event.get('guide') or {}
                    metric=lambda point,origin: dist(tuple(point[k] for k in 'xyz'),tuple(origin[k] for k in 'xyz')) if point and origin else None
                    result['arrowOrigin']={
                        'pitch':state['pitch'],'draw':state['draw'],'renderedDraw':render_state.get('draw'),
                        'msSinceLastVisibleArrow':event['at']['t']-rendered['t'] if rendered else None,
                        'renderedTipToItsOwnStateM':metric(tip,render_state.get('xyz')),
                        'renderedTipToReleaseM':metric(tip,state['xyz']),
                        'guideToReleaseM':metric(guide.get('xyz'),state['xyz']),
                        'projectileToReleaseM':metric(projectile,state['xyz']),
                    }
                    m=result['arrowOrigin']
                    if abs(state['pitch']-data.get('elevationTarget',80))>.35 or any(
                        m[key] is None or m[key]>1e-4 for key in (
                            'renderedTipToItsOwnStateM','guideToReleaseM','projectileToReleaseM'
                        )):
                        errors.append((result['file'],'matching-sample arrow, guide or simulator origin was not verified'))
                    if not data.get('earlyArrowRelease') and (m['renderedTipToReleaseM'] is None or
                                                              m['renderedTipToReleaseM']>1e-4):
                        errors.append((result['file'],'steady held tip did not agree with release origin'))
        source=folder/'motion.mp4'
        if source.exists():
            subprocess.run(['ffmpeg','-hide_banner','-v','error','-i',str(source),'-f','null','-'],check=True)
            name=escape(folder.name if case=='archery' else case or folder.name)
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
