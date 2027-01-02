// 본촬영.  node roll.mjs OUT "이름 이름 …" [w h fps]   같은 장의 테이크는 한 번 연 게임에서 이어 찍는다.
import fs from 'node:fs';import {spawn} from 'node:child_process';import {open,stage,Reel} from './cap.mjs';import {kit,script} from './set.mjs';import {stages,takes} from './takes.mjs';
const [out,names='',w=1920,h=1080,fps=60]=process.argv.slice(2);const want=names.split(/[ ,]+/).filter(Boolean),list=takes.filter(t=>!want.length||want.includes(t.name));
const FULL=!!process.env.EVERY||!!process.env.TRIAL;const log=(...a)=>{const s=a.map(x=>typeof x==='string'?x:JSON.stringify(x)).join(' ');console.log(s);};
for(const n of [...new Set(list.map(t=>t.stage))]){
  const S=stages[n],g=await open({w:+w,h:+h,seconds:700,log:false});await stage(g.page,n,{level:S.level,skills:S.skills});await g.page.addScriptTag({path:script});
  const r=new Reel(g.page,null,{fps:+fps,sub:1});const woke=await g.page.evaluate(async()=>{const a=HonroApp.audio??HonroApp.sound;if(!a)return 'none';a.disposed||(a.paused=false);return await a.wake(true);});await r.start();if(woke!==true)log('audio',woke);const k=kit(g.page,r),{ev,run,h:hand,put}=k;await ev(()=>{__cap.blind=true;});
  let ff=null,file=null,frames=0,t0=0;const spans=[],now=()=>ev(()=>(__cap.t-__cap.t0)/1000),raw=r.frame.bind(r);
  // 안 보이는 준비 동안은 30fps로 빠르게, 녹화 중에는 본 프레임으로 진행한다.
  const EV=+(process.env.EVERY||1);let tick=0;
  let win=null;
  r.frame=async()=>{if(!ff)return raw(false);if(win){const i=tick++;if(i>=win[1])throw new Error('END');const on=i>=win[0];if(i>=win[0]-3&&i<win[0]||i===win[1]-1||on)await ev(()=>{__cap.blind=false;});else await ev(()=>{__cap.blind=true;});await raw(false);if(!on)return;}else if(EV>1){const on=tick++%EV===0;await ev(v=>{__cap.blind=!v;},on);await raw(false);if(!on)return;}else await raw(false);const j=await r.cdp.send('Page.captureScreenshot',{format:'jpeg',quality:95,optimizeForSpeed:true});if(!ff.stdin.write(Buffer.from(j.data,'base64')))await new Promise(k=>ff.stdin.once('drain',k));frames++;if(frames%60===0)log('  ',file.split('/').pop(),frames,((Date.now()-T00)/1000).toFixed(0)+'s');};const T00=Date.now();
  const TRIAL=process.env.TRIAL?process.env.TRIAL.split(',').map(Number):null;const roll=async name=>{if(ff||TRIAL)return;tick=0;await ev(v=>{__cap.blind=v;},!!win&&win[0]>3);r.fps=+fps;await raw(false);file=`${out}/${name}.mp4`;t0=await now();frames=0;ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate',''+fps/EV,'-c:v','mjpeg','-i','-','-c:v','libx264','-preset','veryfast','-crf','12','-pix_fmt','yuv420p',file],{stdio:['pipe','inherit','inherit']});};
  const cut=async()=>{if(!ff)return;const f=ff;ff=null;f.stdin.end();await new Promise(k=>f.on('close',k));const a=win?win[0]/fps:0;spans.push([file.replace('.mp4','.wav'),t0+a,await now()-t0-a]);r.fps=30;await ev(()=>{__cap.blind=true;});};
  const P=ids=>ev(ids=>ids.map(i=>{const u=HonroApp.engine.unit(i),p=u&&HonroApp.engine.actorWorld(u);return u?`${p.x.toFixed(1)},${p.y.toFixed(1)},${p.z.toFixed(1)}:${u.hp}${u.dead?'X':''}`:'-';}).join(' '),ids);
  r.fps=30;
  const jobs=list.filter(t=>t.stage===n).flatMap(t=>TRIAL?(t.shot?TRIAL.map(d=>({...t,shot:[t.shot[0],t.shot[1],t.shot[2]+d],aim:.3,lead:.1,dp:d})):[]):[t]);
  for(const t of jobs){const T=Date.now();try{
    win=FULL||!t.cut?null:[Math.round(t.cut[0]*fps),Math.round(t.cut[1]*fps)];await ev(n=>{__h.cam(null);__h.css('');HonroApp.launch(n);},n);await k.ready({settle:t.stage===2||t.stage===5?7:5,lock:false});
    const arrange=()=>ev(t=>{const H=__h,b=HonroApp.engine.b;let u=b.units.find(u=>u.side===0&&u.cls===(t.hero??''))??HonroApp.engine.active;H.pick(u.id);if(t.at)H.put(u.id,t.at[0],t.at[1],t.at[2]??Infinity,0);if(t.skill)H.skill(t.skill);for(const [k,v] of Object.entries(t.foes??{}))H.put(k,v[0],v[1],v[2]??Infinity);},t);
    await arrange();await run(.6);if(await ev(()=>!!HonroApp.dialogue||!!HonroApp.scene.cutscene)){await k.skip();await arrange();await run(.5);}
    for(let i=0;i<24&&await ev(()=>{const b=document.querySelector('.story-bark-card');return !!b&&b.getClientRects().length>0;});i++)await run(.5);
    await ev(([bare,view])=>__h.hudStyle(bare,view),[!!(t.bare||t.cam||t.orbit||t.walk),!!(t.cam||t.orbit||t.walk)]);
    const ids=t.watch??Object.keys(t.foes??{});let info='';
    if(t.cam||t.orbit){let A,B,f=50;if(t.cam)[A,B,f]=t.cam;else [A,B]=await ev(o=>{const q=[...__h.team().slice(0,1),...__h.foes()],mx=q.reduce((a,p)=>a+p.x,0)/q.length,my=q.reduce((a,p)=>a+p.y,0)/q.length,mz=q.reduce((a,p)=>a+p.z,0)/q.length;return o.map(d=>{const x=mx+Math.cos(d*Math.PI/180)*38,y=my+Math.sin(d*Math.PI/180)*38;return [[x,y,Math.max(mz+13,(__h.ground(x,y)?.z??0)+3)],[mx,my,mz]];});},t.orbit);
      const mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k),at=p=>ev(([p,l,f])=>__h.cam(p,l,f),[mix(A[0],B[0],p),mix(A[1],B[1],p),f]);await at(0);await run(.2);await roll(t.name);const N=t.sec*fps;for(let i=0;i<N;i++){await at(i/N);await r.frame();}
    }else if(t.guard){for(let i=0;i<8;i++){await ev(()=>HonroApp.defend());await run(.9);if(await ev(()=>HonroApp.engine.b.side!==0))break;}await roll(t.name);for(let i=0;i<t.sec*fps;i++){await r.frame();if(i>120&&i%10===0&&await ev(()=>HonroApp.engine.b.side===0))break;}
    }else{
      let [a,e,p]=t.shot??[];if(t.point){const m=(await ev(a=>__h.at(...a),[t.point[0],t.point[1],t.point[2],{skill:t.skill,...t.point[3]}]))[0];a=m.angle;e=m.elev;p=m.power;info=[a,e,p,m.d].join();}
      const face=t.shot||t.point?a+(t.from??12):t.walk?.face;if(face!=null)await ev(a=>{const u=HonroApp.engine.active;HonroApp.engine.face(u,Math.cos(a*Math.PI/180),-Math.sin(a*Math.PI/180));},face);
      await run(.3);await ev(()=>__h.lock());await run(1);
      if(t.roll==='aim'){await roll(t.name);await run(t.lead??.35);}
      if(t.walk)await hand.walk(t.walk.keys,t.walk.sec,{turn:t.walk.turn??0});
      else{await hand.aim(a,e,t.aim??.8);if(t.roll!=='aim'){await run(.2);}else await run(.25);
        await ev(()=>__h.down());for(let i=0;i<400;i++){const q=await ev(()=>HonroApp.spatialCharge?.power??-1);if(q>=p||i>5&&q<0)break;if(!ff&&q>p-.28)await roll(t.name);await r.frame();}
        const q=await hand.release();info+=' rel '+q.join();await run(.4);let s=0;
        for(;s<14*fps;s++){await r.frame();if(await ev(()=>!HonroApp.scene.artilleryAttack&&!['flight','review'].includes(HonroApp.engine.b.phase)||HonroApp.engine.b.side!==0))break;}await run(t.tail??.5);}
    }
    const sec=TRIAL?t.dp:frames*EV/fps;await cut();log(t.name,sec.toFixed(1)+'s',((Date.now()-T)/1000).toFixed(0)+'s',info,ids.length?await P(ids):'');
  }catch(e){if(e.message==='END'){await cut();log(t.name,'cut',t.cut,((Date.now()-T)/1000).toFixed(0)+'s');continue;}log('ERR',t.name,e.message.slice(0,300));try{await cut();}catch{}}}
  // 소리는 장 하나를 통째로 렌더한 뒤 테이크 길이대로 자른다.
  const a=await ev(()=>__cap.soundPart?__cap.soundPart():__cap.sound());if(a){const f=`${out}/_${n}-${process.pid}.f32`;fs.writeFileSync(f,Buffer.from(a,'base64'));for(const [o,s,d] of spans)await new Promise(k=>spawn('ffmpeg',['-v','error','-y','-ss',''+s,'-t',''+d,'-f','f32le','-ar','48000','-ac','2','-i',f,'-c:a','pcm_f32le',o],{stdio:'inherit'}).on('close',k));fs.unlinkSync(f);}else log('no sound',n);
  await g.close();
}
log('done');process.exit(0);
