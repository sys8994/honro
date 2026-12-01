"""Capture the shipped WebGL scene at controlled campaign event boundaries."""
import argparse
import json
import os
import subprocess
import tempfile
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

parser=argparse.ArgumentParser()
parser.add_argument('cards',nargs='+')
parser.add_argument('--out',type=Path,required=True)
parser.add_argument('--portrait',action='store_true')
parser.add_argument('--pace',type=float,default=.65,help='Fraction of the planning reading-time estimate')
parser.add_argument('--base',default='http://127.0.0.1:3000/')
parser.add_argument('--still',action='store_true',help='Also save a full-resolution frame on each reader page')
parser.add_argument('--keyboard',action='store_true',help='Send actual Enter key events instead of clicking the installed reader control')
parser.add_argument('--no-shadow-map',action='store_true',help='Disable GPU shadow maps for software-rendered visual captures')
args=parser.parse_args()
args.out.mkdir(parents=True,exist_ok=True)
size={'width': 390 if args.portrait else 860,'height': 696 if args.portrait else 484}
entries={'02-1','03-1','04-1','05-1','06-1','08-1','10-1'}
fixture='''([id,variant])=>{
  const a=HonroApp,e=a.engine,b=e.b,hs=b.honroState,space=HonroTopview.space,hero=e.unit('p-archer');
  const point=id=>space.point(id), world=u=>e.actorWorld(u);
  const mark=id=>b.honroMarkers.find(m=>m.id===id);
  const pose=u=>({x:u.x,y:u.y-u.h/2});
  const finish=()=>{for(let i=0;i<12&&a.dialogue;i++)HonroStory.finish(a);};
  const put=(u,p)=>{
    const site=space.free(p,u.r);if(!site)throw Error('No supported fixture point for '+u.id);
    Object.assign(u,{x:site.x,y:site.y+u.h/2,vx:0,vy:0,airborne:false,jumping:false,moving:0});
    delete u.tvSupport;delete u.tvWorldFoot;delete u.tvPath;
  };
  const turn=u=>{
    a.turnNotice=null;Object.assign(b,{active:u.id,phase:'aim',side:0,transition:0,turnAge:1});
    Object.assign(u,{acted:false,stun:0,stunnedRound:-1,moveLeft:u.maxMove});
  };
  const use=(m,who)=>{
    const u=e.unit(who);turn(u);
    const person=m.target&&e.unit(m.target),site=person?pose(person):m;
    const step=person?156:30;
    put(u,{x:site.x+step,y:site.y-u.h*.25});
    const ok=HonroInteractions.eligibility(a,m);
    if(!ok.ok)throw Error(m.id+': '+ok.reason+' at '+JSON.stringify(world(u)));
    if(!HonroInteractions.use(a,m))throw Error('Interaction rejected '+m.id);
  };
  const boundary=fn=>{a.actorBoundary=b.active;try{return fn();}finally{a.actorBoundary=null;}};
  const event=id=>{
    if(hs.flags['event:'+id]===true)return;
    hs.pendingEvents=[id];boundary(()=>HonroEncounters.flush(a));
    if(hs.flags['event:'+id]!==true)throw Error('Owner did not commit '+id);
  };
  const outro=()=>{
    if(!a.checkMission(e)||b.phase!=='won')throw Error('Native victory not reached: '+HonroObjectives.state(b,a.stage).summary);
    a.outcome();
  };
  const hit=id=>{
    const q=HonroQuestTargets.records(b).find(t=>t.id===id);
    e.damageTerrain(q,q.maxHp+1,0,hero.id,{skill:'A01',owner:hero.id,attackSide:0});
    if(!q.broken)throw Error('Original target remains intact '+id);
  };
  const kill=u=>Object.assign(u,{dead:true,hp:0});
  if(id==='01-1'){const cart=point('cart');put(hero,{x:cart.x+160,y:cart.y+95});event('cart');}
  if(id==='01-2'){
    const p=point('witness');put(hero,{x:p.x+(variant==='portrait'?-95:170),y:p.y+150});event('witness');
  }
  if(id==='02-2'){
    const car=e.unit('objective'),out=point('exit');
    for(let n=0;n<2200&&Math.hypot(car.x-out.x,car.y-car.h/2-out.y)>20;n++)if(!HonroTopview.escortAdvance(e,car,18))break;
    put(e.unit('npc-yeonsil'),{x:out.x-110,y:out.y-54});
    put(e.unit('npc-damheo'),{x:out.x-230,y:out.y-70});
    if(variant==='near')put(hero,{x:out.x-210,y:out.y+140});
    outro();
  }
  if(id==='03-2'&&variant!=='transfer')use(mark('ledger'),'p-archer');
  if(id==='03-2'&&variant==='transfer'){
    put(hero,point('ledger'));hs.ledger=true;event('transfer');
  }
  if(id==='04-2'){b.round=a.stage.holdRounds;outro();}
  if(id==='05-2')use(mark('receiver-5'),'p-mage');
  if(id==='05-3'){
    const m=mark('receiver-5'),holder=e.unit('p-mage');put(holder,m);
    hs.ritual={active:true,holderId:holder.id};hs.waterfallSight=true;
    put(hero,point('shoreShot'));hit('cliff-cleat');event('bell');
  }
  if(id==='06-2'){
    const out=point('exit');kill(e.unit('midboss-stage6'));hs.rescued=true;
    put(e.unit('objective'),out);put(e.unit('p-knight'),{x:out.x-140,y:out.y+30});outro();
  }
  if(['07-1','07-2','07-3'].includes(id)){
    const m=b.honroMarkers.find(m=>m.target==='resident-'+id.at(-1));
    if(variant==='later')hs.flags['story:sodan-known']=true;
    for(const guard of HonroObjectives.rescueGuards(b,m))guard.stunnedRound=b.round;
    use(m,variant==='later'?'p-knight':id==='07-2'?'p-mage':'p-archer');
  }
  if(id==='08-M'||id==='08-2'){
    hit('bier-knot-0');hit('bier-knot-1');
    if(id==='08-2'){kill(e.unit('boss'));outro();}
    else {
      const owner=HonroStage8Bier;
      for(let i=0;i<40;i++){
        const route=HonroTopview.bierRoute(a);if(!route.blocked?.length)break;
        const blocker=e.unit(route.blocked[0].id);if(!blocker)break;
        const bay=space.free({x:160+i%8*125,y:230+Math.floor(i/8)*240},blocker.r,false,b.units.filter(u=>u!==blocker));
        if(!bay)break;put(blocker,bay);
      }
      owner.transition(a);
      const m=owner.memory(b);if(m.status!=='announced')throw Error('Missing original warning '+m.status);
      hs.actorTurnSerial++;m.playerOpportunity={id:hero.id,round:b.round,serial:hs.actorTurnSerial};
      boundary(()=>owner.transition(a));
      if(m.status!=='moving')throw Error('Native route did not start: '+JSON.stringify(m.blockers?.slice(0,4)));
    }
  }
  if(id==='09-1'||id==='09-2'){
    const sites=variant==='east'?['receiver-east','receiver-west']:['receiver-west','receiver-east'];
    function install(key){const m=mark(key);for(const u of e.actors(1))if(Math.hypot(u.x-m.x,u.y-m.y)<270)u.stunnedRound=b.round;use(m,'p-mage');}
    install(sites[0]);
    if(id==='09-2'){
      for(let i=0;i<900&&!a.dialogue;i++){
        e.tick(1/120);
        if(!a.dialogue)HonroStory.drain(a);
      }
      if(a.dialogue?.staging?.id!=='act1-sodan-first-receiver-v1')throw Error('First receiver story missed its action boundary');
      finish();
      if(!e.unit('npc-sodan'))throw Error('First receiver did not reveal the original actor');
      install(sites[1]);
      // The ordinary outcome follows the actual second installation.
      if(b.phase==='won'&&!a.dialogue)a.outcome();
    }
  }
  if(['10-2a','10-2b','10-3a','10-3b'].includes(id)){
    hit('sodan-binding');turn(hero);boundary(()=>HonroMission.finale(a));
    while(a.dialogue&&hs.sodanBinding.phase==='offering'&&id!=='10-2a')finish();
    if(id!=='10-2a')boundary(()=>HonroMission.finale(a));
    if(id==='10-3a'||id==='10-3b'){
      finish();turn(hero);
      for(let i=0;i<6;i++){b.teamEnds[1]++;b.round++;boundary(()=>HonroMission.finale(a));finish();}
      HonroSodanWithdrawal.tick(a);
      if(id==='10-3b'){
        finish();turn(hero);const out=point('exit');
        for(const [i,u] of e.heroesAlive().entries())put(u,{x:out.x+55*Math.cos(i*2.1),y:out.y+55*Math.sin(i*2.1)});
        for(let i=0;i<3600&&hs.sodanWithdrawal.phase==='escape';i++)HonroSodanWithdrawal.tick(a,1/60);
        if(hs.sodanWithdrawal.phase!=='withdrawing')throw Error('Native gate did not reach 4/4: '+JSON.stringify(hs.sodanWithdrawal));
      }
    }
  }
  return {stage:b.honroStage,phase:b.phase,device:a.scene.worldStats?.device,units:b.units.filter(u=>u.side!==1||u.id==='boss'||u.honroObjectiveTarget).map(u=>[u.id,world(u)]),index:a.dialogue?.index,rows:a.dialogue?.lines?.map(l=>l[2]?.rowId||l[2]?.storyId),flags:hs.flags,variant};
}'''

def clip(page, context, card, output):
    page.set_default_timeout(40000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    clock=time.monotonic()
    page.goto(args.base+('?' if '?' not in args.base else '&')+'artCasters=off' if args.no_shadow_map else args.base,wait_until='domcontentloaded')
    page.wait_for_function('!!window.HonroApp?.profile',timeout=90000)
    title,_,variant=card.partition('@')
    stage=int(title.split('-')[0])
    if args.portrait and not variant:variant='portrait'
    page.evaluate('''async id=>{const a=HonroApp;await HonroCampaignLoader.ensureStage(id);for(let i=1;i<id;i++)a.profile.cleared[i]={visits:1};a.launch(id);}''',stage)
    page.wait_for_function('HonroApp.scene?.worldStats?.frame>0 && HonroApp.engine.b.tvMap3',timeout=85000)
    print(card,'loaded',round(time.monotonic()-clock,2),errors,flush=True)
    if title not in entries:
        page.evaluate("""()=>{for(let i=0;i<10&&HonroApp.dialogue;i++)HonroStory.finish(HonroApp);HonroApp.turnNotice=null;}""")
        page.wait_for_function('HonroApp.canInput()')
        if args.still:page.screenshot(path=output/'before.jpg')
    start_video=time.monotonic()-clock-.35
    info=page.evaluate(fixture,[title,variant]);
    print(card,'boundary',info.get('phase'),flush=True)
    page.wait_for_function('id=>HonroApp.scene?.cutscene?.card.id===id',arg=title,timeout=16000)
    sections=[]
    if not args.keyboard and not args.still:
        pre_reader=time.monotonic()-clock-start_video
        sections=page.evaluate('''async ([id,pace])=>{
          const start=performance.now(),a=HonroApp,sections=[];
          const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
          for(let n=0;n<52;n++){
            const d=a.dialogue,c=a.scene?.cutscene;
            if(c?.card.id!==id)break;
            if(!d){await wait(200);continue;}
            const state={index:d.index,card:id,line:(document.querySelector('.ui1-cinematic p')||document.querySelector('#story-line'))?.textContent,
               row:d.lines[d.index]?.[2]?.rowId, shot:{x:a.scene.x,y:a.scene.y,k:a.scene.zoomLevel,p:a.scene.lens?.pitch},
               actors:[...c.actors.values()],window:a.engine.b.honroState.waterfallSight,frame:a.scene.worldStats?.frame,
               at:(performance.now()-start)/1000};
            sections.push(state);
            const ms=1000*Math.max(pace*((state.line||'').replaceAll(' ','').length/8+.45),c.gate+.22,.46);
            await wait(ms);
            const button=document.querySelector('.ui1-cinematic-actions button:last-child')||document.querySelector('#dialogue-root [data-action=dialogue-next]');
            if(button&&!button.disabled)button.click();else HonroStory.next(a);
            const end=performance.now()+180000;
            while(a.scene?.cutscene?.card.id===id&&a.dialogue?.index===state.index){
              if(performance.now()>end){
                const s=a.dialogue?.staging,cs=a.scene?.cutscene;
                throw Error('Reader stalled '+JSON.stringify({id,index:state.index,elapsed:cs?.motionTime,gate:cs?.gate,
                  cue:s?.cue,move:s?.cues?.[s?.cue?.index],frames:a.scene?.worldStats?.frame,error:a.lastError}));
              }
              await wait(75);
            }
          }
          return sections;
        }''',[title,args.pace])
        for section in sections:section['at']=round(section['at']+pre_reader,3)
    for n in range(52) if (args.keyboard or args.still) else []:
        state=page.evaluate('''()=>{const a=HonroApp,d=a.dialogue,c=a.scene?.cutscene;
          return {index:d?.index,card:c?.card.id,line:(document.querySelector('.ui1-cinematic p')||document.querySelector('#story-line'))?.textContent,
             row:d?.lines[d.index]?.[2]?.rowId, shot:a.scene&&{x:a.scene.x,y:a.scene.y,k:a.scene.zoomLevel,p:a.scene.lens?.pitch},actors:c&&[...c.actors.values()],window:a.engine.b.honroState.waterfallSight,frame:a.scene?.worldStats?.frame};}''')
        if state.get('card')!=title:break
        if state.get('index') is None:
            page.wait_for_function('!!HonroApp.dialogue||!HonroApp.scene?.cutscene',timeout=20000);continue
        state['at']=round(time.monotonic()-clock-start_video,3);sections.append(state)
        gate=page.evaluate('HonroApp.scene.cutscene.gate')
        text=state.get('line') or ''
        milliseconds=1000*max(args.pace*(len(text.replace(' ',''))/8+.45),gate+.22,.46)
        page.wait_for_timeout(milliseconds)
        if args.still:page.screenshot(path=output/f'{n:02}.jpg',quality=83)
        page.keyboard.press('Enter')
        try:
            page.wait_for_function('''([index,id])=>HonroApp.scene?.cutscene?.card.id!==id||HonroApp.dialogue?.index!==index''',arg=[state.get('index'),title],timeout=115000)
        except Exception:
            if page.evaluate('HonroApp.scene?.cutscene?.card.id')!=title:break
            print('stalled',state,page.evaluate('HonroApp.scene.cutscene.motionTime'),errors,flush=True);raise
    after=page.evaluate('''async ()=>{
      const a=HonroApp;
      const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
      const followUps=[];
      for(let i=0;i<4&&!a.scene?.cutscene&&a.dialogue&&!a.dialogue.after;i++){
        const [who,line,meta]=a.dialogue.lines[a.dialogue.index];
        followUps.push({who,line,row:meta?.rowId,source:meta?.eventSource});
        await wait(1200);HonroStory.next(a);
      }
      await wait(800);
      const b=a.engine?.b;
      return {phase:b?.phase,card:a.scene?.cutscene?.card.id,control:a.canInput(),outcome:a.done,
        turn:b?.round,active:b?.active,followUps};
    }''')
    if args.still:page.screenshot(path=output/'after.jpg',quality=84)
    end=time.monotonic()-clock
    if not sections or errors:raise RuntimeError(f'Playback did not complete cleanly: {errors}')
    return {'fixture':info,'cuts':sections,'errors':errors,'elapsed':end-start_video,'return':after,'viewport':size,'shadowMap':not args.no_shadow_map,'readingPace':args.pace},start_video,end

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--disable-background-timer-throttling'])
    failures=[]
    for card in args.cards:
        output=args.out/card;output.mkdir(exist_ok=True)
        with tempfile.TemporaryDirectory() as tmp:
            context=browser.new_context(viewport=size,record_video_dir=tmp,record_video_size=size,device_scale_factor=1,is_mobile=args.portrait,has_touch=args.portrait)
            page=context.new_page()
            try:
                receipt,start,end=clip(page,context,card,output)
                context.close()
                video=page.video.path()
                # The recording starts before goto. Preserve presentation at the real render cadence.
                subprocess.run(['ffmpeg','-y','-loglevel','error','-ss',str(max(0,start)),'-i',video,'-t',str(end-start),'-c:v','libx264','-threads','2','-crf','24','-pix_fmt','yuv420p',str(output/'scene.mp4')],check=True)
                (output/'review.json').write_text(json.dumps(receipt,ensure_ascii=False,indent=2)+'\n')
                print(card,'finished',len(receipt['cuts']),flush=True)
            except Exception as exc:
                failures.append(card)
                print(card,'capture error',repr(exc),flush=True)
                try:
                    page.screenshot(path=output/'failure.jpg',timeout=6000)
                    print(card,'failed',page.evaluate('''()=>({shot:HonroApp.scene?.cutscene?.card?.id,d:HonroApp.dialogue?.lines?.slice(0,2),error:HonroApp.lastError,stage:HonroApp.stage?.id,markers:HonroApp.engine?.b.honroMarkers?.map(m=>[m.id,m.action]),screen:HonroApp.screen})'''),str(exc),flush=True)
                except Exception: pass
                context.close()
    browser.close()
    if failures:raise SystemExit('Missing video: '+', '.join(failures))
