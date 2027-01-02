import {open,stage,Reel} from './cap.mjs';
const S=process.env.S,n=+process.argv[2];const t=Date.now(),L=(...a)=>console.log(((Date.now()-t)/1000).toFixed(1),...a);
const g=await open({w:1280,h:720,seconds:20});L('title');
await stage(g.page,n);L('stage');
await g.page.screenshot({path:`${S}/demo/t${n}a.jpg`,quality:85,type:'jpeg'});
L(JSON.stringify(await g.page.evaluate(()=>{const a=HonroApp,e=a.engine,b=e.b;return {dlg:!!a.dialogue,after:a.dialogue?.after,phase:b.phase,active:b.active,units:b.units.filter(u=>u.side===0).map(u=>[u.id,u.name,u.level,u.hp,u.skills?.length]),foes:b.units.filter(u=>u.side===1).map(u=>u.honroType||u.id).join(),appKeys:Object.keys(a).join(),profile:Object.keys(a.profile).join()}})));
if(await g.page.evaluate(()=>HonroApp.dialogue?.after==='entry'))await g.page.evaluate(()=>HonroStory.finish(HonroApp));
const r=new Reel(g.page,`${S}/demo/t${n}.mp4`);await r.start();L('start');await r.run(2);L('60f');await r.end();
await g.page.screenshot({path:`${S}/demo/t${n}b.jpg`,quality:85,type:'jpeg'});L('end',g.errors.length);await g.close();
