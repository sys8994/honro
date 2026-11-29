"""Drive the native stage controls at normal population and with an isolated test roster."""
import argparse
import base64
import json
from pathlib import Path
import shutil

from playwright.sync_api import sync_playwright

from benchmark import BASE_FLAGS, SW_FLAGS, HISTORIC_FLAGS, MEASURE, recover_context, server, summary_group

ROSTER = '''async count=>{
 const app=HonroApp,e=app.engine,b=e.b,s=app.scene,u=e.unit('p-archer'),p=HonroTopview.projection;
 const rect=s.canvas.getBoundingClientRect(),view={x:s.cx-rect.width/(2*s.zoomLevel),y:s.cy-rect.height/(2*s.zoomLevel),
   right:s.cx+rect.width/(2*s.zoomLevel),bottom:s.cy+rect.height/(2*s.zoomLevel)};
 const t=await import(new URL('topview/src/terrain.mjs',document.baseURI));
 const map=await(await fetch(new URL('topview/data/yeonmok.json',document.baseURI))).json();
 const space=t.terrainSpace(map),at=p.forward(u.x,u.y-u.h/2),foe=e.unit('watch-1-pass-1-1'),goal=p.forward(foe.x,foe.y-foe.h/2);
 const distance=(x,y)=>Math.hypot(x-at.x,y-at.y),dx=goal.x-at.x,dy=goal.y-at.y;
 const occupied=b.units.map(v=>p.forward(v.x,v.y-v.h/2));
 const classes=[['mage','M01','담허'],['knight','S00','휘겸'],['occultist','O01','소단'],['archer','A01','설오']];
 const chosen=[];
 for(let y=view.y+64;y<view.bottom-30&&chosen.length<count-1;y+=34){
   for(let x=view.x+42;x<view.right-25&&chosen.length<count-1;x+=43){
     if(distance(x,y)<96||occupied.some(a=>Math.hypot(x-a.x,y-a.y)<25))continue;
     const side=Math.abs(dx*(y-at.y)-dy*(x-at.x))/Math.hypot(dx,dy);
     if(side<46)continue;
     const q=p.inverse(x,y);
     if(!space.legal(q,u.r))continue;
     const i=chosen.length,[cls,base,name]=classes[i%4],id=`qa-roster-${i+1}`;
     const clone={...structuredClone(u),id,cls,name,hp:u.maxHp,loadout:[base],x:q.x,y:q.y+u.h/2,
       vx:0,vy:0,tvHeading:{x:1,y:0},tvStride:0,moving:0,acted:false};
     delete clone.tvPath;
     b.units.push(clone);chosen.push(id);occupied.push({x,y});
   }
 }
 if(chosen.length!==count-1)throw Error(`Only ${chosen.length} test actors fit`);
 return {ids:chosen,stage:b.honroStage,count:b.units.length,enemy:b.units.filter(v=>v.side===1).length,
   classes:[...new Set(b.units.filter(v=>v.side===0).map(v=>v.cls))]};
}'''

TRACE = '''()=>{
 const app=HonroApp,e=app.engine,s=app.scene,bench=HonroTopview.characterBench;
 const prior=s.render,tick=e.tick,fire=e.fire,impact=e.impact,rows=[],events=[],start=performance.now();
 s.render=function(...args){
   const value=prior.apply(this,args),u=e.unit('p-archer');
   const fixture=window.qaReactionActor;
   rows.push({t:performance.now()-start,x:u.x,y:u.y,move:u.moveLeft,walkSpeed:u.walkSpeed,body:u.hp,
     shot:e.b.shot??0,flying:e.b.projectiles.length,charge:!!app.charging,phase:e.b.phase,
     visual:bench.clip(u.id),requested:bench.present.get(u.id)?.clip,
     actors:bench.subjects.length,units:e.b.units.length,running:e.b.units.filter(v=>v.side===0&&v.moving>0).length,
     effects:s.arcFx?.effects?.length??s.effects.length,zoom:s.zoomLevel,
     fixture:fixture?bench.clip(fixture):null});
   return value;
 };
 e.tick=function(dt){
   if(performance.now()<(window.qaAssistUntil??0)){
     for(const id of window.qaWalking??[]){const u=e.unit(id);if(u&&!u.dead)e.walkVector(u,.85,.25,dt);}
   }
   return tick.call(this,dt);
 };
 e.fire=function(...args){const value=fire.apply(this,args);events.push({type:'fire',t:performance.now()-start,skill:args[0],ok:value,shot:e.b.shot});return value;};
 e.impact=function(shot,hit,...rest){
   if(shot.owner==='p-archer')events.push({type:'impact',t:performance.now()-start,hit:hit?.unit?.id??hit?.terrain?.id??null});
   return impact.call(this,shot,hit,...rest);
 };
 const rec=new MediaRecorder(s.canvas.captureStream(24),{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:2300000});
 const chunks=[];rec.ondataavailable=ev=>{if(ev.data.size)chunks.push(ev.data);};rec.start();
 window.qaReaction=(id,clip)=>{
   window.qaReactionActor=id;
   const u=e.unit(id);
   events.push({type:clip,t:performance.now()-start});
   if(clip==='Hurt')u.hurt=1;
   else{u.hp=0;u.dead=true;}
 };
 window.finishQaTrace=()=>new Promise(resolve=>{
   s.render=prior;e.tick=tick;e.fire=fire;e.impact=impact;
   rec.onstop=()=>{
     rec.stream.getTracks().forEach(t=>t.stop());
     const reader=new FileReader();reader.onload=()=>resolve({rows,events,video:reader.result.split(',')[1]});
     reader.readAsDataURL(new Blob(chunks,{type:'video/webm'}));
   };rec.stop();
 });
}'''


def wait_count(page,count):
    page.wait_for_function('''n=>{const b=HonroTopview.characterBench;return b.subjects.length===n&&b.subjects.every(v=>v.entry);}''',arg=count)


def play(page,count,output):
    bench=page.evaluate(ROSTER,count)
    wait_count(page,count)
    page.mouse.move(84,174)
    page.screenshot(path=str(output/'entry.png'))
    measure=page.evaluate(MEASURE,[1700,1100,18])
    raw=dict(path=page.evaluate('HonroTopview.characterBench.path'),case='engine-roster',count=count,rep=1,**measure)
    page.evaluate(TRACE)
    page.evaluate('ids=>{window.qaWalking=ids.slice(0,3);window.qaAssistUntil=performance.now()+850;}',bench['ids'])
    page.keyboard.down('ArrowRight')
    page.wait_for_function("HonroTopview.characterBench.present.get('p-archer')?.clip==='Walk'")
    page.wait_for_timeout(320)
    page.keyboard.up('ArrowRight')
    page.wait_for_function("HonroTopview.characterBench.clip('p-archer')?.name==='Idle'")
    point=page.evaluate('''()=>{const a=HonroApp,e=a.engine,u=e.unit('watch-1-pass-1-1');
      const p=e.damageAim(u),q=a.scene.screenPoint(p.x,p.y);return [q.x,q.y-26*a.scene.zoomLevel];}''')
    page.keyboard.down('Shift');page.mouse.click(*point);page.keyboard.up('Shift')
    fire=page.locator('#fire');fire.hover();page.mouse.down()
    page.wait_for_function('HonroApp.charging')
    page.wait_for_timeout(820);page.mouse.up()
    page.wait_for_function('HonroApp.engine.b.shot>0')
    page.wait_for_function("HonroTopview.characterBench.clip('p-archer')?.name==='Idle'&&HonroApp.engine.b.projectiles.length===0")
    page.wait_for_timeout(135)
    page.screenshot(path=str(output/'after-shot.png'))
    # This sets only the isolated test actor's visual state. Actual A01 above uses native input.
    if count>1:
        sample=bench['ids'][0]
        page.evaluate('(id)=>qaReaction(id,"Hurt")',sample)
        page.wait_for_function("id=>HonroTopview.characterBench.clip(id)?.name==='Hurt'",arg=sample)
        page.screenshot(path=str(output/'hurt.png'))
        page.evaluate('(id)=>qaReaction(id,"Death")',sample)
        page.wait_for_function("id=>HonroTopview.characterBench.clip(id)?.name==='Death'",arg=sample)
        page.wait_for_timeout(550)
        page.screenshot(path=str(output/'fall.png'))
    data=page.evaluate('finishQaTrace()')
    (output/'input.webm').write_bytes(base64.b64decode(data.pop('video')))
    assert any(r['charge'] for r in data['rows']) and max(r['shot'] for r in data['rows'])>=1
    assert all(r['walkSpeed']==305 for r in data['rows'])
    assert min(r['move'] for r in data['rows'])<data['rows'][0]['move']
    page.mouse.move(550,390);page.mouse.wheel(0,2400)
    page.wait_for_function('Math.abs(HonroApp.scene.zoomLevel-1.19)<.001')
    page.screenshot(path=str(output/'far.png'))
    data['panBefore']=page.evaluate('()=>[HonroApp.scene.cx,HonroApp.scene.cy]')
    mini=page.locator('#minimap').bounding_box()
    page.mouse.click(mini['x']+mini['width']*.59,mini['y']+mini['height']*.58)
    page.wait_for_function('([x,y])=>Math.hypot(x-HonroApp.scene.cx,y-HonroApp.scene.cy)>50',arg=data['panBefore'])
    data['panAfter']=page.evaluate('()=>[HonroApp.scene.cx,HonroApp.scene.cy]')
    data.update(roster=bench,performance=summary_group([raw]))
    # Remove the fixture entities and wait for their rigs and bone textures to go away.
    if bench['ids']:
        page.evaluate('ids=>{const b=HonroApp.engine.b;const drop=new Set(ids);b.units=b.units.filter(u=>!drop.has(u.id));}',bench['ids'])
        page.wait_for_function('HonroTopview.characterBench.atlas.lastStats.retained<=1')
    data['afterRemoval']=page.evaluate('HonroTopview.characterBench.stats()')
    (output/'run.json').write_text(json.dumps(data,indent=2,ensure_ascii=False)+'\n')
    print(count,data['performance']['fps'],data['performance']['poseAtlasFps'],bench,flush=True)


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('output',type=Path)
    parser.add_argument('--counts',nargs='+',type=int,default=[1,4,24,48])
    parser.add_argument('--path',default='balanced')
    parser.add_argument('--reps',type=int,default=1)
    args=parser.parse_args()
    http=server()
    try:
        with sync_playwright() as p:
            browser=p.chromium.launch(executable_path=shutil.which('chromium'),args=BASE_FLAGS+SW_FLAGS+HISTORIC_FLAGS)
            for count in args.counts:
                for rep in range(args.reps):
                    context,page,errors=recover_context(browser,f'http://127.0.0.1:{http.server_port}/?characterPerf={args.path}')
                    page.wait_for_function("!document.querySelector('#turn-banner:not([hidden])')")
                    out=args.output/str(count)
                    if args.reps>1:out/=str(rep+1)
                    out.mkdir(parents=True,exist_ok=True)
                    play(page,count,out)
                    assert not errors,errors
                    assert not page.evaluate('HonroApp.lastError??null'),page.evaluate('HonroApp.lastError')
                    context.close()
            browser.close()
    finally:
        http.shutdown()


if __name__=='__main__':
    main()
