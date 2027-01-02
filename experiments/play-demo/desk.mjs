// 연습장.  node desk.mjs PORT STAGE [w h level skills] — 본문으로 받은 코드를 그 장에서 돌리고, 일정 간격으로 사진을 남긴다.
import {open,stage,Reel} from './cap.mjs';import {kit,script} from './set.mjs';import http from 'node:http';import fs from 'node:fs';
const [port,n,w=640,h=360,level=20,sk]=process.argv.slice(2);const OUT=process.env.S+'/demo';
const g=await open({w:+w,h:+h,seconds:400,style:process.env.STYLE||'direct',log:false});await stage(g.page,+n,{level:+level,skills:sk?JSON.parse(sk):undefined});await g.page.addScriptTag({path:script});
const r=new Reel(g.page,null,{fps:30,sub:1});await r.start();await g.page.evaluate(()=>{__cap.blind=true;});const k=kit(g.page,r),{ev}=k;
const shot=async name=>{await ev(()=>{__cap.blind=false;});await raw(true);await g.page.screenshot({path:`${OUT}/${name}.jpg`,type:'jpeg',quality:86});await ev(()=>{__cap.blind=true;});};
const raw=r.frame.bind(r);let pic=null;r.frame=async s=>{await raw(s);if(pic&&!r.mute&&pic.n++%pic.every===0&&pic.i<pic.max){await shot(`${pic.name}_${String(pic.i++).padStart(2,'0')}`);}};
const film=async(name,every=10,max=30)=>{for(const f of fs.readdirSync(OUT))if(f.startsWith(name+'_')&&f.endsWith('.jpg'))fs.unlinkSync(`${OUT}/${f}`);await ev(()=>{__cap.blind=true;});r.mute=false;pic={name,every,max,n:0,i:0};};
const cut=()=>{pic=null;};
const again=async()=>{cut();await ev(n=>{__cap.blind=true;__h.cam(null);HonroApp.launch(n);},+n);};
const AF=Object.getPrototypeOf(async function(){}).constructor;
http.createServer((q,s)=>{let b='';q.on('data',d=>b+=d);q.on('end',async()=>{const T0=Date.now();try{const f=new AF('k','shot','film','cut','again','const {page,r,ev,h,run,skip,ready,put,hero,solve,foes,shoot}=k;'+b);const v=await f(k,shot,film,cut,again);s.end(JSON.stringify(v??'ok')+' '+((Date.now()-T0)/1000).toFixed(0)+'s\n');}catch(e){s.end('ERR '+e.message.slice(0,900)+'\n');}cut();});}).listen(+port,()=>console.log('ready',n));
