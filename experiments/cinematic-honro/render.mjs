// node render.mjs MAP --shots a,b --size 1920x804 --out DIR [--from 0 --to 999] [--still .3,.8] [--fps 24]
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {readPacket} from '../../topview/editable/cte/act2-kit/view.mjs';
import {atTime} from '../../topview/editable/cte/act2-kit/check.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url)),args=process.argv.slice(2),map=args.shift(),opt={};
while(args.length)opt[args.shift().slice(2)]=args.shift();
const [w,h]=(opt.size??'960x402').split('x').map(Number),fps=+(opt.fps??24),out=path.resolve(opt.out??'/tmp/majung');
const types={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.glb':'model/gltf-binary','.wasm':'application/wasm'};
const {packet,campaign}=await readPacket(map);
const json=Buffer.from(JSON.stringify({...atTime(packet,{}),campaign:{...packet.campaign,manifest:campaign}}));
const server=http.createServer((q,r)=>{
  const name=decodeURIComponent(new URL(q.url,'http://x').pathname);
  if(name==='/packet.json'){r.writeHead(200,{'content-type':types['.json']});r.end(json);return;}
  if(name==='/'){r.writeHead(200,{'content-type':types['.html']});r.end('<!doctype html><meta charset=utf-8><body style="margin:0;background:#000"><script type=module src=/experiments/cinematic-honro/page.mjs></script>');return;}
  const file=path.join(root,name);
  if(!file.startsWith(root)||!fs.existsSync(file)||!fs.statSync(file).isFile()){r.writeHead(404);r.end();return;}
  // 거울못의 물결과 붉은 줄은 장면 안에 숨어 있다. 저장소의 파일은 그대로 두고, 이 서버가 내주는 사본에만 손잡이를 단다.
  if(name.endsWith('/rebirth/act1/upper-yard.mjs')){
    const text=fs.readFileSync(file,'utf8'),with_=text.replace('return {\n    group,mere','return globalThis.majungYard={\n    group,mere');
    if(with_===text)throw Error('upper-yard.mjs의 모양이 바뀌었습니다');
    r.writeHead(200,{'content-type':'text/javascript'});r.end(with_);return;
  }
  r.writeHead(200,{'content-type':types[path.extname(file)]??'application/octet-stream'});fs.createReadStream(file).pipe(r);
});
await new Promise(done=>server.listen(0,'127.0.0.1',done));
const {chromium}=createRequire(import.meta.url)('playwright');
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio']});
const t0=Date.now(),log=(...a)=>console.log(((Date.now()-t0)/1000).toFixed(1)+'s',...a);
try{
  const page=await browser.newPage({viewport:{width:960,height:600}});page.setDefaultTimeout(400000);
  page.on('pageerror',e=>log('page error',String(e.stack??e).slice(0,900)));
  page.on('console',m=>{if(m.type()==='error')log('console',m.text().slice(0,900));});
  page.on('response',r=>{if(r.status()>=400&&!/favicon/.test(r.url()))log('missing',r.url());});
  await page.goto(`http://127.0.0.1:${server.address().port}/?film=${opt.film??'./film.mjs'}#tex=${opt.tex??1}`);
  await page.waitForFunction('globalThis.cineReady');
  log('open',JSON.stringify(await page.evaluate(m=>cine.open(m),map)));
  const save=async file=>{
    const url=await page.evaluate(()=>document.querySelector('canvas').toDataURL('image/jpeg',.96));
    fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file+'.part',Buffer.from(url.slice(url.indexOf(',')+1),'base64'));fs.renameSync(file+'.part',file);
  };
  for(const id of opt.shots.split(',')){
    if(opt.still){
      const {frames}=await page.evaluate(([id,s,f])=>cine.begin(id,s,f),[id,[w,h],fps]);
      for(const k of opt.still.split(',').map(Number)){
        const note=await page.evaluate(([k])=>{cine.skip(k);return cine.paint(true);},[k*frames/fps]);
        await save(path.join(out,`${id}-${k.toFixed(2)}.jpg`));log(id,k,JSON.stringify(note));
      }
      continue;
    }
    const step=+(opt.step??1),{frames}=await page.evaluate(([id,s,f])=>cine.begin(id,s,f),[id,[w,h],fps/step]);
    let fresh=true;const from=+(opt.from??0),to=Math.min(frames,+(opt.to??1e9));
    for(let i=0;i<to;i++){
      const file=path.join(out,id,String(i).padStart(4,'0')+'.jpg');
      if(i<from||fs.existsSync(file)){await page.evaluate(()=>cine.step());fresh=true;continue;}
      const note=await page.evaluate(cut=>{const n=cine.paint(cut);return n;},fresh);fresh=false;
      await save(file);await page.evaluate(()=>cine.step());
      if(i%24===0||note.error)log(id,i+'/'+frames,JSON.stringify(note));
    }
    log(id,'done');
  }
}finally{await browser.close();server.close();}
