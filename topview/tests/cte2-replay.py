"""Accelerated replay of two production CTE2 battles using the native 30 Hz engine."""
import argparse
import faulthandler
from hashlib import sha256
import json
import os
from pathlib import Path
import signal
import time

from playwright.sync_api import TimeoutError as BrowserTimeout, sync_playwright

from native_entry import enter_chapter

FLAGS=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']
TRACE='''()=>{
    const t=window.cte2Replay;
    return t&&{actions:t.actions,visits:t.visits,contacts:t.contacts,perf:window.cte2ReplayPerf};
}'''
THROTTLE='''()=>{
    const a=HonroApp,render=a.renderBattleFrame;
    let last=0;
    a.renderBattleFrame=function(...args){
        const now=performance.now();
        if(now-last<750&&!window.cte2ReplayCapture)return;
        last=now;
        return render.apply(this,args);
    };
}'''
DIAGNOSE='''()=>{
    const app=HonroApp,engine=app.engine,product=HonroTopview;
    const perf=window.cte2ReplayPerf??={calls:{},slow:[]};
    function timed(owner,name,route=false){
        const fn=owner[name];
        owner[name]=function(...args){
            const start=performance.now(),b=engine.b,q=b.honroState?.allyQueue;
            const actor=engine.active?.id,phase=b.phase,queue=q?.phase,round=b.round;
            const out=fn.apply(this,args),ms=performance.now()-start;
            const key=[name,actor,phase,queue].join('/');
            const calls=perf.calls[key]??={count:0,totalMs:0,maxMs:0};
            calls.count++;calls.totalMs+=ms;calls.maxMs=Math.max(calls.maxMs,ms);
            if(ms>35&&perf.slow.length<80){
                const row={name,actor,phase,queue,round,ms};
                if(route)Object.assign(row,{from:args[0],to:args[1],radius:args[2],points:out.length});
                perf.slow.push(row);
                console.debug('cte2 replay: slow native call',JSON.stringify(row));
            }
            return out;
        };
    }
    timed(product.space,'route',true);
    timed(product,'carriageTurn');
    timed(product,'allyWalk');
    timed(engine,'tick');
}'''


def pass_story(page):
    limit=time.monotonic()+55
    while True:
        status=page.evaluate('''()=>{
          const app=HonroApp,d=app.dialogue;
          if(!d)return null;
          console.debug('cte2 replay: skip motion',d.title,d.index);
          HonroStoryStaging?.skipMotion?.(app);
          console.debug('cte2 replay: finish dialogue',d.title,d.index);
          if(app.dialogue)HonroStory.finish(app,false);
          console.debug('cte2 replay: dialogue handler returned',!!app.dialogue);
          return {title:d.title,after:d.after,index:d.index};
        }''')
        if not status:
            return
        if time.monotonic()>limit:
            raise RuntimeError('Native dialogue did not return control: '+str(status))


def enter_next(page,stage):
    page.locator('[data-action=result-continue]:visible').first.dispatch_event('click',timeout=45000)
    page.wait_for_function("n=>HonroApp.screen==='rest'||HonroApp.engine?.b?.honroStage===n",arg=stage,timeout=50000)
    if page.evaluate("HonroApp.screen==='rest'"):
        pass_story(page)
        page.wait_for_function('performance.now()>=(HonroApp.journeyInputAfter||0)')
        page.locator('[data-action=journey-enter]:visible').first.dispatch_event('click')
    page.wait_for_function('n=>HonroApp.engine?.b?.honroStage===n&&!!HonroApp.scene?.worldStats',arg=stage,timeout=90000)


def save_checkpoint(page,stage,path):
    key,raw=page.evaluate('''()=>{
        HonroApp.flushBattleSave();
        return [HonroTopview.profileKey,localStorage.getItem(HonroTopview.profileKey)];
    }''')
    if not raw:
        return None
    battle=json.loads(raw).get('honroBattle') or {}
    if battle.get('honroStage')!=stage:
        return None
    path.write_text(json.dumps([key,raw],ensure_ascii=False))
    return {'sha256':sha256(raw.encode()).hexdigest(),'round':battle['round'],
        'convoy':next((u.get('tvConvoyStep') for u in battle['units'] if u['id']=='objective'),None)}


def run(args):
    args.out.mkdir(parents=True,exist_ok=True)
    path=args.out/'accelerated-replay.json'
    tactics=Path(__file__).with_name('cte2-replay-tactics.js').read_text()
    result={'mode':'accelerated 30 Hz production-engine replay','url':args.url,
        'start':'fresh isolated private Chromium profile through production title and prologue',
        'rules':'Engine tick 1/30, native walking, aim elevation, prediction, fire, defend, mission and results. Dialogue calls the production Skip and staging handlers.',
        'rendering':'Battle frames are throttled between captures in the isolated replay browser.',
        'sections':{},'errors':[],'complete':False}
    start_stage=1
    if args.checkpoint:
        key,raw=json.loads(args.checkpoint.read_text())
        saved=json.loads(raw)
        if saved.get('honroBattle',{}).get('honroStage')!=2 or '1' not in saved.get('cleared',{}):
            raise ValueError('The checkpoint must be from a native Chapter 02 battle earned through Chapter 01.')
        start_stage=2
        result['sourceCheckpointSha256']=sha256(raw.encode()).hexdigest()
        result['start']='previously earned Chapter 02 checkpoint through production title Continue'

    def persist():
        path.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')

    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=FLAGS)
        page=browser.new_page(viewport={'width':1000,'height':660},reduced_motion='reduce')
        page.set_default_timeout(80000)
        page.on('pageerror',lambda e:result['errors'].append(str(e)))
        page.on('response',lambda r:result['errors'].append(str(r.status)+' '+r.url) if r.status>=400 else None)
        page.on('console',lambda message:print(message.text,flush=True) if message.text.startswith('cte2 replay: ') else None)

        def capture(name):
            page.evaluate('window.cte2ReplayCapture=true')
            try:
                page.screenshot(path=args.out/(name+'.jpg'),type='jpeg',quality=85,timeout=45000)
            finally:
                page.evaluate('window.cte2ReplayCapture=false')

        try:
            if args.checkpoint:
                checkpoint=json.dumps([key,raw],ensure_ascii=False)
                page.add_init_script('''if(!sessionStorage.getItem('cte2-replay')){
                  const [key,raw]=%s;
                  localStorage.setItem(key,raw);sessionStorage.setItem('cte2-replay','1');
                }''' % checkpoint)
            page.goto(args.url,wait_until='domcontentloaded')
            page.wait_for_function('!!globalThis.HonroApp?.profile',timeout=90000)
            if start_stage==1:
                assert page.evaluate('!HonroApp.profile.honroBattle && !Object.keys(HonroApp.profile.cleared).length')
            try:
                enter_chapter(page,wait_for_battle=False)
            except BrowserTimeout:
                if not page.evaluate("n=>HonroApp.screen==='battle' && HonroApp.engine?.b.honroStage===n",start_stage):
                    raise
            page.wait_for_function('n=>HonroApp.engine?.b.honroStage===n && !!HonroApp.scene?.worldStats',
                arg=start_stage,polling=100,timeout=90000)
            page.evaluate(THROTTLE)
            result['profile']=page.evaluate('''()=>({key:HonroTopview.profileKey,difficulty:HonroApp.profile.settings.difficulty,
              hero:HonroApp.profile.heroes.archer,browser:navigator.userAgent})''')
            for stage in range(start_stage,3):
                section=result['sections'][str(stage)]={'rounds':[],'scenes':[]}
                if stage==2 and args.diagnose:
                    page.evaluate(DIAGNOSE)
                section['initialCheckpoint']=save_checkpoint(page,stage,args.out/f'{stage:02}-checkpoint.json')
                known=set()
                began=time.monotonic()
                snapshot_at=began
                while True:
                    row=page.evaluate(tactics)
                    section['latest']=row
                    assert row['stage']==stage and row['mode']=='campaign' and row['cte'] and not row['map3'] and not row['custom'],row
                    if not section['rounds'] or section['rounds'][-1]['round']!=row['round']:
                        section['rounds'].append(row)
                        print(stage,row['round'],row['phase'],row['shot'],
                              row.get('heroes'),row.get('car'),len(row['enemy']),row.get('pending'),flush=True)
                        if stage==2 and row['round']>1 and not row['dialogue'] and not row['done']:
                            section['latestCheckpoint']=save_checkpoint(page,stage,args.out/'02-latest-checkpoint.json')
                        result['inputs']=page.evaluate(TRACE)
                        persist()
                    if time.monotonic()-snapshot_at>=12:
                        snapshot_at=time.monotonic()
                        result['inputs']=page.evaluate(TRACE)
                        print('snapshot',stage,row['round'],row['phase'],row['ticks'],row['dialogue'],row['paused'],row['waypoint'],flush=True)
                        persist()
                    dialogue=row.get('dialogue')
                    if dialogue:
                        card=dialogue.get('card')
                        label=card or str(dialogue.get('after'))+':'+str(dialogue.get('title'))
                        if label not in known:
                            section['scenes'].append({'round':row['round'],**dialogue})
                            known.add(label)
                            print('skip',stage,row['round'],label,flush=True)
                            persist()
                        pass_story(page)
                    elif row['done'] and row['phase']=='won':
                        section['outcome']=row
                        section['elapsedWallSeconds']=round(time.monotonic()-began,3)
                        capture(f'{stage:02}-accelerated-result')
                        result['inputs']=page.evaluate(TRACE)
                        persist()
                        enter_next(page,stage+1)
                        break
                    elif row['done'] and row['phase']=='lost':
                        raise RuntimeError('Native campaign loss: '+str(row['outcome']))
                    if row['round']>args.max_rounds or time.monotonic()-began>args.max_seconds:
                        raise RuntimeError('Replay stopped at chapter '+str(stage)+', round '+str(row['round']))
                    if row['paused'] or row['done'] or dialogue:
                        page.wait_for_timeout(100)
                if stage==1:
                    assert {'event:cart','event:more','event:witness','event:ridge'}.issubset(section['outcome']['flags']),section['outcome']
                if stage==2:
                    assert row['car']['hp']>0 and row['car']['convoy']>=12,row
            result['entry03']=page.evaluate('''()=>{const a=HonroApp,e=a.engine,b=e.b;return {stage:b.honroStage,
                phase:b.phase,mode:b.mode,map3:!!b.tvMap3,cte:!!e.combat3d.cte,revision:b.tvElevationRevision,
                cleared:Object.keys(a.profile.cleared),profileKey:HonroTopview.profileKey,custom:!!b.honroCustom};}''')
            entry=result['entry03']
            assert entry['stage']==3 and entry['map3'] and not entry['cte'] and not entry['custom'] and set(entry['cleared'])>={'1','2'},entry
            capture('03-accelerated-entry')
            result['complete']=not result['errors']
        except Exception as e:
            result['failure']=str(e)
            print(type(e).__name__,e,flush=True)
            try:
                result['inputs']=page.evaluate(TRACE)
                page.screenshot(path=args.out/'last-screen.jpg',type='jpeg',quality=85,timeout=15000)
            except Exception:
                pass
        finally:
            persist()
            browser.close()
    return result['complete']


if __name__=='__main__':
    faulthandler.register(signal.SIGUSR1)
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:3802/?field=cte2-pilot')
    parser.add_argument('--out',required=True,type=Path)
    parser.add_argument('--checkpoint',type=Path,help='Resume an already earned Chapter 02 checkpoint')
    parser.add_argument('--diagnose',action='store_true',help='Report native chapter 02 path and turn durations')
    parser.add_argument('--max-rounds',default=48,type=int)
    parser.add_argument('--max-seconds',default=450,type=float)
    raise SystemExit(0 if run(parser.parse_args()) else 1)
