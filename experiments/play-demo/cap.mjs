// 실제 게임을 열고 한 프레임씩 진행하며 녹화한다.
import {createRequire} from 'node:module';import fs from 'node:fs';import path from 'node:path';import {spawn} from 'node:child_process';import http from 'node:http';
const {chromium}=createRequire(import.meta.url)('playwright');
const ROOT=path.resolve(import.meta.dirname,'../..');
const TYPE={html:'text/html',mjs:'text/javascript',js:'text/javascript',css:'text/css',json:'application/json',svg:'image/svg+xml',wasm:'application/wasm',webp:'image/webp',png:'image/png',jpg:'image/jpeg',mp3:'audio/mpeg',woff2:'font/woff2'};
function serve(){return new Promise(ok=>{const s=http.createServer((q,r)=>{let p=decodeURIComponent(new URL(q.url,'http://x').pathname);if(p.endsWith('/'))p+='index.html';const f=path.join(ROOT,p);if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':TYPE[f.split('.').pop()]??'application/octet-stream','cache-control':'max-age=3600'});fs.createReadStream(f).pipe(r);}).listen(0,'127.0.0.1',()=>ok(s));});}
export async function open({w=960,h=540,scale=1,style='direct',seconds=60,quality='high',log=true}={}){
  const srv=await serve(),b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling','--disable-renderer-backgrounding']});
  const page=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:scale});
  const errors=[];page.on('pageerror',e=>{errors.push(e.message);if(log)console.log('!',e.message.slice(0,300));});page.on('console',m=>{if(m.type()==='error'&&log)console.log('?',m.text().slice(0,300));});
  await page.addInitScript(`globalThis.__capSeconds=${seconds};try{localStorage.setItem('honro-control-style','${style}');localStorage.setItem('honro-graphics-v1',JSON.stringify({quality:'${quality}',fps:0,idle:false}));}catch{}`);
  if(!process.env.NOCLOCK)await page.addInitScript({path:path.join(import.meta.dirname,'clock.js')});
  if(process.env.BLIND!=='0')await page.addInitScript('globalThis.__cap&&(__cap.blind=true);');
  await page.goto(`http://127.0.0.1:${srv.address().port}/`,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>globalThis.HonroApp?.screen==='title'&&globalThis.HonroTopview?.world3d,null,{timeout:180000});
  return {page,errors,close:async()=>{await b.close();srv.close();}};
}
export async function stage(page,n,{level,skills={},rank=5}={}){ // 게임의 디버그 여정으로 장을 연다. 지도와 규칙은 일반 여정과 같다.
  await page.evaluate(async([n,level,skills,rank])=>{
    const app=HonroApp,C=HONRO_CORE;app.setDebugMode(true);const p=app.profile,L=level??C.recommendedLevel(n);
    for(const [c,h] of Object.entries(p.heroes)){h.xp=C.xpAtLevel(L);h.honroDebugSkills=true;
      const base=C.baseSkill(c),list=[base,...(skills[c]??[])];h.ranks[base]=Math.max(1,Math.min(rank,3));for(const s of Object.values(C.SKILLS))if(s.cls===c&&!s.passive&&s.id!==base)h.ranks[s.id]=rank;
      p.loadouts[c]=list.slice(0,4);C.sanitizeLoadout(p,c);}
    await HonroCampaignLoader.ensureStage(n);globalThis.__cap?.hold?.();app.launch(n);
  },[n,level,skills,rank]);
  await page.waitForFunction(()=>HonroApp.screen==='battle'&&HonroApp.engine?.b?.honroTopview,null,{timeout:60000});
}
export class Reel{ // 프레임을 바로 영상으로 쓴다
  constructor(page,out,{fps=30,sub=2}={}){this.page=page;this.out=out;this.fps=fps;this.sub=sub;this.n=0;this.rec=!!out;
    if(out){fs.mkdirSync(path.dirname(out),{recursive:true});this.ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate',''+fps,'-c:v','mjpeg','-i','-','-c:v','libx264','-preset','veryfast','-crf','12','-pix_fmt','yuv420p',out],{stdio:['pipe','inherit','inherit']});}}
  async start(){await this.page.evaluate(()=>__cap.start());this.cdp=await this.page.context().newCDPSession(this.page);}
  async frame(save=true){await this.page.evaluate(async([d,k])=>{for(let i=0;i<k;i++)await __cap.step(d);},[1000/this.fps/this.sub,this.sub]);
    if(this.rec&&save){const r=await this.cdp.send('Page.captureScreenshot',{format:'jpeg',quality:94,optimizeForSpeed:true});if(!this.ff.stdin.write(Buffer.from(r.data,'base64')))await new Promise(k=>this.ff.stdin.once('drain',k));}this.n++;}
  async run(sec,each){const k=Math.round(sec*this.fps);for(let i=0;i<k;i++){if(each)await each(i/this.fps,i);await this.frame();}}
  async end(){if(this.ff){this.ff.stdin.end();await new Promise(r=>this.ff.on('close',r));const a=await this.page.evaluate(()=>__cap.sound());if(a){const raw=this.out.replace('.mp4','.f32');fs.writeFileSync(raw,Buffer.from(a,'base64'));await new Promise(r=>spawn('ffmpeg',['-v','error','-y','-f','f32le','-ar','48000','-ac','2','-i',raw,'-c:a','pcm_f32le',this.out.replace('.mp4','.wav')],{stdio:'inherit'}).on('close',r));fs.unlinkSync(raw);}}}
}
