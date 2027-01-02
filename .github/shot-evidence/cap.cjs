// node cap.cjs <root> <out> <cases,comma> [view=chase|tactical] [size=960x540] [fps=30]
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const [,,root,out,list,view='chase',size='960x540',fps='30',shots='auto']=process.argv;const [W,H]=size.split('x').map(Number);
const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.css':'text/css','.wasm':'application/wasm','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.glb':'model/gltf-binary'};
const server=http.createServer((q,r)=>{let p=path.join(root,decodeURIComponent(q.url.split('?')[0]));try{if(fs.statSync(p).isDirectory())p=path.join(p,'index.html');r.writeHead(200,{'content-type':types[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}catch{r.writeHead(404);r.end();}});
// id, rank, power, elevation(optional), foes [forward m, side m, hp, opts], extra
const CASES={
 A01:{id:'A01',power:.55,foes:[[9,0]]},A01miss:{id:'A01',power:.72,foes:[[9,0]]},
 A04:{id:'A04',rank:8,power:.55,foes:[[9,0],[9,1.6],[10,-1.7]]},A04V:{id:'A04',rank:4,power:.55,ap01:3,foes:[[9,0],[9,1.6],[10,-1.7]]},A05:{id:'A05',rank:8,power:.55,foes:[[15.6,0]]},
 M11:{id:'M11',ang:0,rank:6,power:.8,foes:[[4,0],[6,1]]},M14:{id:'M14',rank:5,power:1,foes:[[3,0],[-2,3],[5,-3]]},M14s:{id:'M14',rank:5,power:.15,foes:[[1.6,0]]},
 S07:{id:'S07',rank:5,power:.7,foes:[[1.5,0]]},S07three:{id:'S07',rank:5,power:.7,foes:[[1.4,0],[1.5,1],[1.5,-1]]},S07guard:{id:'S07',rank:5,power:.7,foes:[[1.5,0,500,{shield:900}]]},S07miss:{id:'S07',rank:5,power:.7,foes:[[7,0]]},
 S10:{id:'S10',rank:5,power:.6,foes:[[8.3,0]]},S13:{id:'S13',rank:5,power:.6,foes:[[4.5,0],[5.5,1.2]]},
 O16:{id:'O16',rank:8,power:.6,foes:[[12,.3],[12.6,-1.2]]},O16E:{id:'O16',rank:4,power:.6,echo:true,foes:[[12,.3],[12.6,-1.2]]},O05:{id:'O05',rank:5,power:.6,foes:[[8,0]],walk:true},O05n:{id:'O05',rank:5,power:.6,foes:[[8,0]]}
};
Object.assign(CASES,{
 O13T:{id:'O01',rank:5,power:.5,foes:[[4,0],[6,.3],[7,2.4]],auto:true,rows:[[1,0],[.7,-.5],[.85,1.3]],sew:[[1.35,-.4],[1.25,1.9]],tail:3.2}, 
 S07F:{id:'S07',rank:5,power:1,foes:[[2.05,0,900]],edge:true},S02F:{id:'S02',rank:5,power:1,foes:[[1.9,0,900,{honroType:'hound'}]],edge:true},
 M12I:{id:'M12',rank:5,power:.6,auto:true,foes:[[9,0],[9,1],[9,-1]],rows:[[1,0],[.35,.1],[.6,.9]]},M12L:{id:'M12',rank:5,power:.6,auto:true,foes:[[9,0],[9,1],[9,-1]],rows:[[1,0],[.35,-.3],[.6,-1.2]]},
 O16A:{id:'O16',rank:1,power:1,el:15,foes:[[18,0]]},O16AE:{id:'O16',rank:1,power:1,el:15,echo:true,foes:[[18,0]]},
 S07H:{id:'S07',rank:5,power:.7,foes:[[1.5,0,900,{honroType:'human'}]]},
 M08E:{id:'M08',rank:5,power:.4,foes:[[9,0],[9,1.5]],auto:true,plus:[[3.6,.2],[4.4,1.6]],real:true,tail:6},
 M99E:{id:'M99',rank:5,power:.4,foes:[[9,0],[9,1.5]],auto:true,plus:[[5,.2],[5.6,1.6]],real:true,tail:6},
 M07E:{id:'M07',rank:5,power:.4,foes:[[9,0],[9,1.5]],auto:true,plus:[[3.2,.2],[4,1.6]],real:true,tail:6},
});
const spec0=n=>{if(CASES[n])return CASES[n];const id=n.slice(0,3),melee=['S00','S03','S05','S07','S08','S02'].includes(id);
 return {id,rank:5,power:n.length>3?+('.'+n.slice(4)):.6,auto:!melee,foes:melee?[[1.5,0],[1.6,1.1]]:[[9,0],[9.6,1.4],[10.8,-.7]]};};
(async()=>{
 await new Promise(r=>server.listen(0,r));fs.mkdirSync(out,{recursive:true});
 const b=await chromium.launch({args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const page=await b.newPage({viewport:{width:W,height:H},deviceScaleFactor:1,hasTouch:H>W,isMobile:H>W,reducedMotion:process.env.RM?'reduce':'no-preference'});
 await page.addInitScript(()=>{window.draw=false;const P=WebGL2RenderingContext.prototype;for(const k of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced','drawRangeElements','clear','blitFramebuffer','multiDrawElementsWEBGL']){const f=P[k];if(f)P[k]=function(...a){if(window.draw)return f.apply(this,a);};}});
 await page.addInitScript(seed=>{let F;Object.defineProperty(window,'HonroTrainingField',{configurable:true,get:()=>F,set:v=>{F=v;if(v)v.freshSeed=()=>seed;}});},+(process.env.SKY||7));
 if(process.env.REC)await page.addInitScript(()=>{
  const SR=44100,SEC=150;let ctx=null;const live=new Set();window.audioNow=()=>0;window.audioStep=()=>{const t=audioNow();for(const s of [...live])if(s.endAt<=t){live.delete(s);try{s.fin?.(new Event('ended'));}catch{}}};
  class Fake{constructor(){if(ctx)return ctx;const real=new OfflineAudioContext(2,SR*SEC,SR);ctx=real;window.offline=real;
   Object.defineProperty(real,'currentTime',{get:()=>audioNow()});Object.defineProperty(real,'state',{get:()=>'running'});real.resume=real.suspend=real.close=()=>Promise.resolve();
   const make=real.createBufferSource.bind(real);real.createBufferSource=()=>{const n=make(),start=n.start.bind(n),stop=n.stop.bind(n);n.endAt=Infinity;Object.defineProperty(n,'onended',{set:f=>{n.fin=f;},get:()=>n.fin});
    n.start=(at=0,off=0,len)=>{const t=Math.max(at,audioNow());const left=(n.buffer?.duration??0)-off;n.endAt=n.loop?Infinity:t+(len!==undefined?Math.min(len,left):left)/(n.playbackRate.value||1);live.add(n);len===undefined?start(t,off):start(t,off,len);};
    n.stop=(at=0)=>{const t=Math.max(at,audioNow());n.endAt=Math.min(n.endAt,t);try{stop(t);}catch{}};return n;};
   return real;}}
  const P=AudioNode.prototype;P.disconnect=function(){};
  window.AudioContext=window.webkitAudioContext=Fake;
 });
 const errors=[];page.on('console',m=>m.text().startsWith('{"at')&&console.log(m.text()));page.on('pageerror',e=>errors.push(String(e).slice(0,300)));
 await page.goto(`http://localhost:${server.address().port}/`,{waitUntil:'domcontentloaded'});
 await page.waitForFunction("window.HonroApp?.screen==='title'",null,{timeout:80000,polling:300});
 await page.evaluate(()=>{HonroApp.setDebugMode(true);HonroApp.startTraining('archer','A01');});
 await page.waitForFunction("HonroApp.screen==='battle'&&HonroApp.training&&HonroApp.scene?.worldStats?.frame>1&&HonroApp.canInput()",null,{timeout:95000,polling:300});
 console.log('boot',process.uptime().toFixed(1));await page.evaluate(({view,fps})=>{
  const app=HonroApp;app.profile.settings.aim3dFlightCamera=view;
  const q=new Map();let id=1,clock=performance.now();
  window.requestAnimationFrame=f=>{q.set(id,f);return id++;};window.cancelAnimationFrame=i=>q.delete(i);
  performance.now=()=>clock;
  window.epoch=clock;window.audioNow=()=>Math.max(0,(clock-window.epoch)/1000);window.pump=()=>{clock+=1000/fps;window.audioStep?.();const fs=[...q.values()];q.clear();for(const f of fs)f(clock);};
  window.stock=structuredClone(app.engine.b);window.home=structuredClone(app.engine.b.units.find(u=>u.side===0));
 },{view,fps:+fps});
 const sleep=ms=>new Promise(r=>setTimeout(r,ms));await sleep(300);if(process.env.REC){await page.evaluate(()=>HonroApp.audio?.wake?.(true));await sleep(2500);}const cuts=[];
 console.log('kinds',await page.evaluate(()=>stock.units.map(v=>v.honroType+(v.honroTrainingAir?'^':'')).join()));
 for(const name of list.split(',')){
  const spec=spec0(name);
  const info=await page.evaluate(({spec,view,ANG})=>{
   const app=HonroApp,e=app.engine,C=HONRO_CORE,w=e.combat3d,s=C.SKILLS[spec.id],scene=app.scene;
   const b=Object.assign(e.b,structuredClone(stock)),me=structuredClone(home);const ow=w.toWorld?w.toWorld(me.x,me.y+0,0,me.surfaceId,Infinity):null;
   let at0=e.actorWorld(e.active)??ow;
   if(spec.edge){let best;const o=window.camp??=at0;for(let r=2;r<34&&!best;r+=1)for(let k=0;k<48&&!best;k++){const t=k*7.5*Math.PI/180,p={x:o.x+Math.cos(t)*r,y:o.y+Math.sin(t)*r},a=w.support(p.x,p.y,o.z+6);if(!a?.landable)continue;
     for(let j=0;j<16;j++){const q=j*22.5*Math.PI/180,c=Math.cos(q),n=Math.sin(q),g=d=>w.support(p.x+c*d,p.y+n*d,a.z+1);const i1=g(1),i2=g(2.2),o1=g(3.6),o2=g(5);if(i1?.landable&&i2?.landable&&Math.abs(i1.z-a.z)<.4&&Math.abs(i2.z-a.z)<.5&&(!o1||o1.z<a.z-2.5)&&(!o2||o2.z<a.z-2.5)&&!e.sweepTerrain({x:p.x,y:p.y,z:a.z+1.2},{x:p.x+c*5,y:p.y+n*5,z:a.z+1.2},.25)){best={at:{...p,z:a.z},ang:-q*180/Math.PI};break;}}}
    console.log('{"at'+JSON.stringify(best)+[0,1,2,3,4,5,6,7].map(k=>k+':'+[4,8,12,14,16,18,20,22,24,28].map(r=>{const t=k*Math.PI/4,f=w.support(o.x+Math.cos(t)*r,o.y+Math.sin(t)*r,o.z+4);return f?f.z.toFixed(1)+(f.landable?'':'x'):'-'}).join(' ')).join('|'));if(best){at0=best.at;const q=w.toLegacy(at0,true);me.x=q.x;me.y=q.y;me.surfaceId=undefined;me.tvCteSupport=undefined;me.angle=best.ang;window.edgeAng=best.ang;}}
   let ang=(spec.edge?window.edgeAng:undefined)??spec.ang??ANG??window.castAngle;if(ang===undefined){for(let k=0;k<24;k++){const t=(k%2?-1:1)*Math.ceil(k/2)*15,c=Math.cos(t*Math.PI/180),n=-Math.sin(t*Math.PI/180);const A={x:at0.x,y:at0.y,z:at0.z+1.2},ok=![-1.5,0,1.5].some(l=>e.sweepTerrain({x:A.x-n*l,y:A.y+c*l,z:A.z},{x:A.x+c*11-n*l,y:A.y+n*11+c*l,z:A.z},.25))&&[3,6,9].every(d=>{const f=w.support(A.x+c*d,A.y+n*d,A.z+1);return f?.landable&&Math.abs(f.z-at0.z)<.7;});if(ok){ang=window.castAngle=t;break;}}}ang??=0;const f={x:Math.cos(ang*Math.PI/180),y:-Math.sin(ang*Math.PI/180)};
   const base=e.active.cls===s.cls?me:null;
   const u=C.makeUnit(s.cls,0,me.x,me.y,(()=>{const m=structuredClone(me);for(const k of ['name','partyKind','look','tvActorModel','honroType','visualKey','sprite'])delete m[k];return {...m,cls:s.cls,name:{archer:'설오',mage:'담허',knight:'휘겸',occultist:'소단'}[s.cls],id:{archer:'p0',mage:'p1',knight:'p2',occultist:'p3'}[s.cls]};})());
   Object.assign(u,{cls:s.cls,loadout:[spec.id],ranks:{[spec.id]:spec.rank??1,...(spec.ap01?{AP01:spec.ap01}:{}),...(spec.echo?{O15:4}:{})},angle:ang,tune:spec.power,lastPower:spec.power,acted:false,hp:400,maxHp:400,focus:400,maxFocus:400,critChance:0,cooldowns:{},equipmentIds:[],attack:1});
   if(spec.ap01)u.loadout.push('AP01');delete u.equipmentState;delete u.moveTarget;
   const rows=spec.foes.map(([d,l,hp=500,o={}],i)=>{const p={x:at0.x+f.x*d-f.y*l,y:at0.y+f.y*d+f.x*l};const fl=w.support(p.x,p.y,at0.z+2);const q=w.toLegacy({...p,z:fl?.z??at0.z},true);
    return C.makeUnit('knight',1,q.x,q.y+50,{id:'foe'+i,name:'표적',h:100,r:24,honroType:['boar','hound','boar'][i%3],hp,maxHp:hp,shield:0,armor:0,critChance:0,honroActive:true,awake:true,loadout:[],...o});});
   if(spec.real){const wild=structuredClone(stock).units.filter(v=>v.side===1&&!v.fixed&&!v.honroTrainingAir&&!['crow','bat','lantern','seaLamp'].includes(v.honroType));window.kinds=structuredClone(stock).units.map(v=>v.honroType+':'+v.side);rows.forEach((v,i)=>{const src=wild[i%wild.length];if(src)rows[i]={...structuredClone(src),id:'foe'+i,x:v.x,y:v.y,spawnX:v.x,spawnY:v.y,hp:500,maxHp:500,awake:true,honroActive:true,tvCteSupport:undefined};});}
   if(spec.echo)for(const [i,l] of [[0,-1.5],[1,1.5]]){const q=w.toLegacy({x:at0.x-f.y*l,y:at0.y+f.x*l,z:at0.z},true);rows.push(C.makeUnit('occultist',0,q.x,q.y,{id:'echo'+i,name:'반향령',summoned:true,summonKind:'echo',summonOwner:u.id,summonRank:4,summonExpires:9,echoSlot:i,hp:30,maxHp:30,h:60,r:14,loadout:[],awake:true}));}
   Object.assign(b,{practiceCombat:true,active:u.id,round:2,side:0,phase:'aim',units:[u,...rows],projectiles:[],zones:[],stakes:[],volley:undefined,wind:0,shot:0,rng:3171151,nextId:1001});
   app.pause=()=>{};window.spec=spec;
   if(e.worldBodies)for(const v of b.units)try{e.worldBodies.place?.(v,w.toWorld(v.x,v.y,0),true);}catch(x){}
   if(spec.walk){const t=rows[0],a=e.actorWorld(t);t.footpath={round:2,points:[0,1,2,3,4,5,6].map(i=>({x:a.x+Math.sin(i*.5)*1.2,y:a.y+i*.9,z:a.z}))};}
   app.selected=spec.id;app.power=spec.power;scene.projectiles3d?.clearEffects();
   return {ang,at0,map:[w.field?.width,w.field?.height],cls:u.cls};
  },{spec,view,ANG:process.env.ANG===undefined?null:+process.env.ANG});
  await page.evaluate(()=>{draw=false;for(let i=0;i<10;i++)pump();if(!HonroApp.scene.aimMode())(globalThis.HonroTopview?.toggleAim??document.getElementById('tv-lock')?.onclick)?.();for(let i=0;i<24;i++)pump();});
  if(spec.auto)await page.evaluate(()=>{const e=HonroApp.engine,w=e.combat3d,sc=HonroApp.scene,pts=sc.pred?.points?.map(p=>p.xyz??p).filter(p=>Number.isFinite(p.x+p.y));const me=e.actorWorld(e.active);if(!pts?.length)return;
   const id=window.spec.id,rush=['S01','S04','S06','S13','S15'].includes(id),last=pts.at(-1);const d=Math.hypot(last.x-me.x,last.y-me.y)||1,f={x:(last.x-me.x)/d,y:(last.y-me.y)/d};window.endAt=d;
   const rows=window.spec.plus?window.spec.plus.map(([a,l])=>[d+a,l]):window.spec.rows?window.spec.rows.map(([a,l])=>[d*a,l]):rush?[[Math.max(2.5,d*.45),0],[Math.max(3.5,d*.6),.7],[d*.8,-.4]]:[[Math.max(1.5,d),0],[d+.7,1.4],[d+1.9,-.8]];
   e.b.units.filter(u=>u.id.startsWith('foe')).forEach((u,i)=>{const [a,l]=rows[i]??[d+4,3];const p={x:me.x+f.x*a-f.y*l,y:me.y+f.y*a+f.x*l},fl=w.support(p.x,p.y,(last.z??me.z)+2)??w.support(p.x,p.y,Infinity);const q=w.toLegacy({...p,z:fl?.z??me.z},true);u.x=q.x;u.y=q.y;try{e.worldBodies.place?.(u,{...p,z:fl?.z??me.z},true);}catch(x){console.log(x)}});
   for(const [k,l] of window.spec.sew??[]){const a=d*k,p={x:me.x+f.x*a-f.y*l,y:me.y+f.y*a+f.x*l},fl=w.support(p.x,p.y,(last.z??me.z)+2);const xyz={...p,z:(fl?.z??me.z)+.5},q=w.toLegacy(xyz,true);const v=e.spawnSummon(e.active,'sew',q.x,q.y,5,'O13',{xyz});if(v)v.threadAnchor={terrain:undefined};}
   for(let i=0;i<8;i++)pump();});
  if(process.env.NOTEXT)await page.evaluate(()=>{const e=HonroApp.engine;if(!e.mute){const on=e.emit;e.emit=function(t,x={}){return t==='fx'&&x.name==='text'?undefined:on.call(this,t,x);};e.mute=true;}HonroApp.scene.arcFx&&0;});
  const grab=`(W,H)=>{const g=window.gcan??=document.createElement('canvas');g.width=W;g.height=H;const x=g.getContext('2d');for(const c of document.querySelectorAll('.battle canvas')){const r=c.getBoundingClientRect();if(r.width>W*.6&&r.height)x.drawImage(c,r.left,r.top,r.width,r.height);}return g.toDataURL('image/jpeg',.9);}`;
  if(process.env.REC){const pre=await page.evaluate(({grab,W,H,fps})=>{const g=eval(grab),pics=[];HonroApp.audio?.skills?.prepareSkill?.(window.spec.id);window.cutAt=audioNow();for(let i=0;i<fps*.5;i++){window.draw=true;pump();pics.push(g(W,H));}window.draw=false;return pics;},{grab,W,H,fps:+fps});
   fs.mkdirSync(`${out}/${name}`,{recursive:true});pre.forEach((d,i)=>fs.writeFileSync(`${out}/${name}/${String(i).padStart(4,'0')}.jpg`,Buffer.from(d.split(',')[1],'base64')));cuts.push({name,at:await page.evaluate(()=>cutAt),pre:pre.length});await sleep(600);}
  const ok=await page.evaluate(({spec,name})=>{
   const app=HonroApp,e=app.engine,scene=app.scene,C=HONRO_CORE;window.log=[];window.sig=[];window.t0=performance.now();
   if(!e.tapped){const on=e.emit;e.emit=function(t,x={}){const r=on.call(this,t,x);if(t==='fx'&&['worldDamage','worldGuard','hpxImpulse','swordCut'].includes(x.name))sig.push([+(performance.now()-t0).toFixed(0),x.name,x.hit?.targetId??'',x.hit?.actual??(+x.impulse||0).toFixed(0),x.hit?.direction?'dir':'-',x.hit?.blow?.stroke?.index??'']);return r;};e.tapped=true;}
   const el=e.aimElevation?.(e.active,C.SKILLS[spec.id]);if(spec.el!==undefined)e.setAimElevation(e.active,C.SKILLS[spec.id],spec.el);
   const dbg=[scene.artilleryView,scene.artilleryBlocked,e.canAct(),!!scene.priorityCamera,scene.uiBlocked?.(),e.b.phase,e.b.tvMoveLocked,scene.aimMode?.()];if(!e.ctap){e.ctap=true;const o=e.reportWorldContact;e.reportWorldContact=function(p,h){sig.push([+(performance.now()-t0).toFixed(0),'contact',p.skill,h.unit?.id??h.worldSurface?.id??'?',[h.xyz?.x,h.xyz?.y,h.xyz?.z].map(v=>+v?.toFixed(1)).join()]);return o.call(this,p,h);};}window.aimAt=e.aimElevation?.(e.active,C.SKILLS[spec.id]);const fired=e.fire(spec.id,e.active.angle,spec.power);
   return {fired,phase:e.b.phase,can:e.canAct(),reason:app.lastError,el:[el?.angle,window.aimAt?.angle,el?.min,el?.max],att:scene.artilleryAttack&&{o:scene.artilleryAttack.option,f:scene.artilleryAttack.followActor},vis:scene.artilleryVisible,dbg};
  },{spec,name});
  let cdp;if(process.env.PROF){cdp=await page.context().newCDPSession(page);await cdp.send('Profiler.enable');await cdp.send('Profiler.start');}
  const rows=await page.evaluate(({shots,fps,W,H,skip})=>{
   const rows=[];let end=0;const want=shots==='auto'?null:shots==='none'?[]:shots.split(',').map(Number);
   const t1=Date.now();window.pics=[];window.cost=[];window.rowsSkip=[];const real=Date.now;
   for(let i=0;i<fps*(spec.tail?12:8)&&Date.now()-t1<(window.offline?900000:80000);i++){
    const t=performance.now()-t0+1000/fps,pic=window.offline?true:want?want.some(x=>Math.abs(t-x)<=500/fps):i%Math.round(fps/5)===0;
    window.draw=pic;if(skip&&HonroApp.scene.artilleryAttack?.phase==='after'&&HonroApp.scene.skipAftermath?.())rowsSkip.push(Math.round(t));const c0=performance.timeOrigin?real():0;pump();cost.push(real()-c0);(window.calls??=[]).push(globalThis.HonroApp?.scene?.renderer?.info?.render?.calls??document.querySelector('.battle')?.calls);
    const s=HonroApp.scene,a=s.artilleryAttack,e=HonroApp.engine,l=s.artilleryDisplay;
    const seen=e.b.units.map(u=>{const q=e.actorWorld(u),p=s.screenXYZ({...q,z:q.z+.8});return [u.id.slice(0,5),Math.round(p.x/s.viewport.w*100),Math.round(p.y/s.viewport.h*100)];});
    rows.push({t:performance.now()-t0,ph:e.b.phase,at:a?.phase,stage:a?.view?.stage,rig:a?.rig?.stand?.stage,arm:a?.rig?.stand?.arm,hid:a?.rig?.stand?.hidden,kind:s.artilleryPose?.kind,cut:s.artilleryPose?.cutaway,pace:a?.pace,stop:s.hitStop?.left,imp:s.worldStats?.cameraImpact,cam:l&&[l.position.x,l.position.z,l.position.y].map(v=>+v.toFixed(2)),sp:(()=>{const q=e.b.projectiles.filter(p=>p.mode==='convergeSpirit'&&p.xyz&&p.age>=(p.curve?.delay??0)),i=q.filter(p=>{const c=s.screenXYZ(p.xyz);return c.depth>0&&c.x>=0&&c.x<=s.viewport.w&&c.y>=0&&c.y<=s.viewport.h;});return q.length?[i.length,q.length]:0;})(),left:(()=>{const p=e.b.projectiles.find(p=>p.mode==='spiritConverge'&&!p.echoSource);return p?.planar?+(p.planar.seconds-p.flightAge).toFixed(2):null;})(),vtx:e.b.projectiles[0]?.worldSkill?.vertices?.length,wp:e.b.projectiles.find(p=>p.worldPulse)?.worldPulse?.shape?.kind,own:s.fieldCameraOwner,side:e.b.side,act:e.b.active,stk:(()=>{const z=e.b.stakes?.[0]?.xyz;if(!z)return null;const c=s.screenXYZ(z);return [Math.round(c.x/s.viewport.w*100),Math.round(c.y/s.viewport.h*100)];})(),n:e.b.projectiles.length,seen,blind:a?.view?.centre&&l&&s.artilleryPose?.kind==='stand'?[!!e.sweepTerrain({...a.view.centre,z:a.view.centre.z+.3},{x:l.position.x,y:l.position.z,z:l.position.y},.05),(()=>{const p=s.screenXYZ(a.view.centre);return !(p.depth>0&&p.x>=0&&p.x<=s.viewport.w&&p.y>=0&&p.y<=s.viewport.h);})()]:undefined});
    if(pic){const g=document.createElement('canvas');g.width=W;g.height=H;const x=g.getContext('2d');for(const c of document.querySelectorAll('.battle canvas')){const r=c.getBoundingClientRect();if(r.width>W*.6&&r.height)x.drawImage(c,r.left,r.top,r.width,r.height);}pics.push([Math.round(rows.at(-1).t),g.toDataURL('image/jpeg',.85)]);}
    if(e.b.phase!=='flight'&&e.b.phase!=='review'&&++end>fps*(spec.tail??.5))break;
   }window.draw=false;const q=[...cost].sort((a,b)=>a-b);console.log('x');rows[0].cost=[cost.reduce((a,b)=>a+b,0)/cost.length,q[Math.floor(q.length*.95)],q.at(-1)];rows[0].skip=rowsSkip;rows.forEach((r,i)=>{r.c=cost[i];r.calls=window.calls[i];});return rows;},{shots,fps:+fps,W,H,skip:!!process.env.SKIP});
  if(cdp){const {profile:P}=await cdp.send('Profiler.stop');const self={},by=new Map(P.nodes.map(n=>[n.id,n])),par={};for(const n of P.nodes)for(const c of n.children??[])par[c]=n.id;const tot={};P.samples.forEach((id,i)=>{const dt=P.timeDeltas[i]/1000;const seen=new Set();let k=id;while(k){const n=by.get(k),nm=n.callFrame.functionName+' '+n.callFrame.url.split('/').pop()+':'+n.callFrame.lineNumber;if(!seen.has(nm)){tot[nm]=(tot[nm]??0)+dt;seen.add(nm);}k=par[k];}});const sc=rows.length;console.log('PROF',name,Object.entries(tot).sort((a,b)=>b[1]-a[1]).slice(0,45).map(([k,v])=>k+' '+(v/sc).toFixed(2)).join('\nPROF '));}
  for(const r of rows)r.key=`${r.at}/${r.stage}/${r.rig}/${r.kind}`;
  if(process.env.REC){const all=await page.evaluate(()=>pics.map(p=>p[1])),c=cuts.at(-1);all.forEach((d,i)=>fs.writeFileSync(`${out}/${name}/${String(i+c.pre).padStart(4,'0')}.jpg`,Buffer.from(d.split(',')[1],'base64')));c.len=(c.pre+all.length)/fps;}
  else for(const [t,d] of await page.evaluate(()=>pics))fs.writeFileSync(`${out}/${name}-${String(t).padStart(4,'0')}.jpg`,Buffer.from(d.split(',')[1],'base64'));
  const result=await page.evaluate(()=>({sig,units:HonroApp.engine.b.units.map(u=>[u.id,u.hp,u.shield,+u.x.toFixed(1),+u.y.toFixed(1)])}));
  fs.writeFileSync(`${out}/${name}.json`,JSON.stringify({info,ok,rows,...result}));
  let last='';console.log('==',name,JSON.stringify(ok),JSON.stringify(info));
  for(const r of rows){if(r.key!==last){console.log(Math.round(r.t),r.ph,r.key,'arm',r.arm?.toFixed?.(1),'hid',r.hid,'cam',r.cam?.join(','),JSON.stringify(r.seen),'n',r.n);last=r.key;}}
  console.log('cost',JSON.stringify((await page.evaluate(()=>cost)).sort((a,b)=>a-b).filter((_,i,a)=>[a.length>>1,a.length-1].includes(i))));console.log('end',Math.round(rows.at(-1).t),'sig',JSON.stringify(result.sig).slice(0,900));
 }
 if(process.env.REC){const wav=await page.evaluate(async()=>{const b=await offline.startRendering(),n=Math.min(b.length,Math.ceil((audioNow()+1)*44100)),L=b.getChannelData(0),R=b.getChannelData(1),o=new Int16Array(n*2);for(let i=0;i<n;i++){o[i*2]=Math.max(-1,Math.min(1,L[i]))*32767;o[i*2+1]=Math.max(-1,Math.min(1,R[i]))*32767;}const u=new Uint8Array(o.buffer);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s);});
  fs.writeFileSync(`${out}/a-${list.split(',')[0]}.pcm`,Buffer.from(wav,'base64'));for(const c of cuts)fs.writeFileSync(`${out}/${c.name}.cut`,JSON.stringify({...c,pcm:`a-${list.split(',')[0]}.pcm`,fps:+fps}));}
 console.log('errors',errors.slice(0,5));await b.close();server.close();
})().catch(e=>{console.error(e);process.exit(1);});
