// 답사: 장마다 시작 시야, 네 방향 전경, 벼랑 곁의 적을 적어 둔다.  node scout.mjs 2 3 4 …
import {open,stage,Reel} from './cap.mjs';import path from 'node:path';import fs from 'node:fs';
const OUT=process.env.S+'/demo/scout';fs.mkdirSync(OUT,{recursive:true});
for(const n of process.argv.slice(2).map(Number)){let g;try{
  if(fs.existsSync(`${OUT}/${n}.json`))continue;
  g=await open({w:960,h:540,seconds:30});const {page}=g;await stage(page,n);await page.addScriptTag({path:path.join(import.meta.dirname,'hands.js')});
  const r=new Reel(page,null,{fps:10,sub:1});await r.start();
  for(let i=0;i<40;i++){const s=await page.evaluate(()=>{__cap.blind=true;const a=HonroApp;if(a.dialogue){HonroStory.finish(a);return 'd';}if(a.scene?.cutscene||a.scene?.priorityCamera)return 'c';return a.canInput()||a.engine.flow?'ok':'w';});for(let k=0;k<4;k++)await r.frame();if(s==='ok'&&i>2)break;}
  await page.evaluate(()=>{__cap.blind=false;});
  const shot=async k=>{await r.frame();await r.frame();await page.screenshot({path:`${OUT}/${n}${k}.jpg`,type:'jpeg',quality:85});};
  await shot('a');
  const info=await page.evaluate(()=>{const d=(x,y,z)=>__h.ground(x,y,z+.5);const foes=__h.foes().map(f=>{let best=0,dir;for(let a=0;a<360;a+=30)for(const r of [2,3.5,5]){const g=d(f.x+Math.cos(a*Math.PI/180)*r,f.y+Math.sin(a*Math.PI/180)*r,f.z+1);const drop=g?f.z-g.z:30;if(drop>best+.3){best=drop;dir=[a,r];}}return {...f,drop:+best.toFixed(1),dir};});
    const b=HonroApp.engine.b;return {title:document.querySelector('[class*=title],[class*=stage]')?.textContent?.slice(0,60),team:__h.team(),foes,wind:b.wind,keys:Object.keys(b).join(' ')};});
  fs.writeFileSync(`${OUT}/${n}.json`,JSON.stringify(info));
  await page.evaluate(()=>__h.hud(false));
  const c=info.team.find(t=>t.side===0)??info.team[0],f=info.foes.length?info.foes:[c];
  const mx=f.reduce((s,v)=>s+v.x,c.x)/(f.length+1),my=f.reduce((s,v)=>s+v.y,c.y)/(f.length+1),mz=f.reduce((s,v)=>s+v.z,c.z)/(f.length+1);
  for(const [k,a] of [['b',45],['d',225]]){const R=38,x=mx+Math.cos(a*Math.PI/180)*R,y=my+Math.sin(a*Math.PI/180)*R;await page.evaluate(([x,y,X,Y,Z])=>{const g=__h.ground(x,y);__h.cam([x,y,Math.max(Z+13,(g?.z??0)+3)],[X,Y,Z],50);},[x,y,mx,my,mz]);await shot(k);}
  console.log(n,'ok',g.errors.length);}catch(e){console.log(n,'ERR',e.message.slice(0,200));}finally{await g?.close().catch(()=>{});}}
