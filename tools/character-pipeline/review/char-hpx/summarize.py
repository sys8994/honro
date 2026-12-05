import argparse
from collections import Counter
import json
import math
from pathlib import Path

def stats(path):
    d=json.loads(path.read_text())
    frames=d.get('frames',d.get('nativeTrace',[]))
    prior=None
    transitions=[]
    for n,f in enumerate(frames):
        track=(f.get('clip'),f.get('grounded'),f.get('dead'))
        if track==prior:continue
        prior=track
        transitions.append({'frame':f.get('frame',n),'at':f.get('relativeSeconds'),'time':f.get('time'),
                            'clip':track[0],'grounded':track[1],'dead':track[2],'phase':f.get('phase'),'xyz':f.get('xyz')})
    good=[f for f in frames if f.get('xyz') and f.get('root')]
    feet=[f for f in frames if f.get('feetLocked')]
    root_error=max((math.dist(tuple(r['xyz'][k] for k in 'xyz'),tuple(r['root'][k] for k in 'xyz')) for r in good),default=None)
    flattened=[(f.get('land') or {}).get('at') for f in frames]
    contacts={f['land']['at']:f['land'] for f in frames if f.get('land') and f.get('time')-f['land']['at']<.10}
    jumps=[{key:e['after'][key] for key in ('jump','moveLeft','hp','xyz','velocity','speed') if key in e['after']}|
           {'cost':e['before']['moveLeft']-e['after']['moveLeft']} for e in d.get('events',[]) if e.get('type')=='jump' and e.get('accepted')]
    return {'file':str(path),'case':d.get('case'),'errors':d.get('errors'),'error':d.get('error'),'glb':d.get('expectedGLB'),
            'mode':d.get('mode'),'frames':len(frames),'clipCounts':Counter(f.get('clip') for f in frames),
            'full':sum(bool((f.get('bounds') or {}).get('full')) for f in frames),
            'rootError':root_error,'airFootLocks':sum(bool(f.get('air')) for f in feet),
            'corpseFootLocks':sum(bool(f.get('dead')) for f in feet),
            'slidingFitFrames':sum(bool(f.get('slidingFit')) for f in frames),
            'statedPlaybackSpeeds':sorted(set(f['speed'] for f in frames if isinstance(f.get('speed'),(int,float)))),
            'fixture':d.get('fixture'),'contacts':list(contacts.values()),'jumps':jumps,
            'height':[min((f['xyz']['z'] for f in good),default=None),max((f['xyz']['z'] for f in good),default=None)],
            'phaseChanges':transitions,'renderClipNames':[f.get('clip') for f in frames]}

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('paths',nargs='+',type=Path)
    parser.add_argument('--summary-only',action='store_true')
    args=parser.parse_args()
    value=[]
    for path in args.paths:
        result=stats(path)
        if args.summary_only:
            del result['renderClipNames']
            del result['phaseChanges']
        value.append(result)
    print(json.dumps(value,indent=2,ensure_ascii=False))
