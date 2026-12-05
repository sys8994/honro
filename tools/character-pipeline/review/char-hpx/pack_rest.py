"""Validate the seated fixed-phase trace and include a self-contained evidence gallery."""
import argparse
from hashlib import sha256
from html import escape
import json
from math import acos, degrees, sqrt
from pathlib import Path
import subprocess


def angle(first, second):
    a,b=first[:4],second[:4]
    dot=abs(sum(x*y for x,y in zip(a,b)))
    norms=sqrt(sum(x*x for x in a)*sum(y*y for y in b))
    return degrees(2*acos(min(1,dot/norms)))

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('out',type=Path)
    parser.add_argument('take',choices=['rest-before','rest-after','rest-after-r4','rest-after-r5','rest-after-r6'])
    args=parser.parse_args()
    trace=json.loads((args.out/'trace.json').read_text())
    frames=[r for r in trace['data']['frames'] if r.get('sample') is not None and
            r.get('base',{}).get('head') is not None]
    phases={r['sample'] for r in frames}
    if len(phases)!=1:
        raise SystemExit(f'Unexpected seated sample phases {phases}')
    first=frames[0]['base']['head']
    base=max(angle(first,r['base']['head']) for r in frames)
    displayed=max(angle(first,r['after']['head']) for r in frames)
    expected=base>15 if args.take=='rest-before' else base<.005 and displayed>.25
    scope={'take':args.take,'samples':len(frames),'fixedPhase':next(iter(phases)),
           'baseHeadDriftDegrees':base,'maximumDisplayedChangeDegrees':displayed,
           'browserErrors':trace['errors'],'instrumentation':'read-only pose sampling added to served ui2-rest'}
    (args.out/'summary.json').write_text(json.dumps(scope,indent=2,ensure_ascii=False)+'\n')
    recording=args.out/'inn.webm'
    if recording.is_file():
        recording_digest=sha256(recording.read_bytes()).digest()
        for scratch in args.out.glob('*.webm'):
            same_size=scratch.stat().st_size==recording.stat().st_size
            if scratch!=recording and same_size and sha256(scratch.read_bytes()).digest()==recording_digest:
                scratch.unlink()
    if recording.is_file() and recording.stat().st_size>20_000_000:
        subprocess.run(['ffmpeg','-hide_banner','-v','error','-i',str(recording),'-map','0:v:0',
                        '-threads','2','-c:v','libx264','-preset','veryfast','-crf','23','-pix_fmt','yuv420p',
                        '-movflags','+faststart',str(args.out/'inn-wall-clock.mp4')],check=True)
        recording.unlink()
    videos=[]
    for file in sorted(args.out.glob('*.mp4'))+list(args.out.glob('inn.webm')):
        subprocess.run(['ffmpeg','-hide_banner','-v','error','-i',str(file),'-f','null','-'],check=True)
        asset=escape(file.name,quote=True)
        videos.append(f'<h2>{escape(file.stem)}</h2><video controls preload="metadata" src="{asset}"></video>')
    for file in args.out.glob('page@*.webm'):
        file.unlink()
    (args.out/'index.html').write_text('<!doctype html><meta charset="utf-8"><title>01 주막 대화 검수</title>'
      '<style>body{background:#18201f;color:#f3eee1;font:16px system-ui;max-width:990px;margin:3em auto}a{color:#acd6d7}video{display:block;max-width:100%}</style>'
      '<h1>01 주막 대화 검수</h1><p><a href="summary.json">고정 위상 요약</a> · <a href="trace.json">본 기록</a> · '
      '<a href="revision.txt">검수 판본</a></p>' + ''.join(videos),encoding='utf-8')
    sums=[f'{sha256(p.read_bytes()).hexdigest()}  {p.name}' for p in sorted(args.out.iterdir())
          if p.is_file() and p.name!='SHA256SUMS']
    (args.out/'SHA256SUMS').write_text('\n'.join(sums)+'\n')
    if not expected or trace['errors'] or not videos:
        raise SystemExit(json.dumps(scope,ensure_ascii=False))

if __name__=='__main__': main()
