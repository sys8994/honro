// The true picture of a map: the game's own renderer, look and tactical lens.
//   node topview/editable/cte/act2-kit/view.mjs MAP [options] OUT.png
// MAP      chapter folder (act2-01), a .hmap.json, a packet .json or .json.gz
// --at     anchor id of campaign.json, or x,y[,z]     (default: start)
// --mode   tactical (default) | eye | far | free with --eye x,y,z --target x,y,z
// --yaw 0  --pitch 42  --zoom 1  --size 960x600   --late 0..n
// --look   act2-03 borrows that chapter's light; act1-05-cte3 a whole field; morning a profile
// --flags  gate-open,tide=full   the world after these flags
// --shots  FILE.json  [{"out":"a.png","at":"start",...}]  several stills from one load
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import zlib from 'node:zlib';
import {createRequire} from 'node:module';
import {fileURLToPath,pathToFileURL} from 'node:url';

const root=fileURLToPath(new URL('../../../../',import.meta.url));
const types={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json','.css':'text/css','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.glb':'model/gltf-binary','.wasm':'application/wasm'};

const fileOf=name=>{const file=path.join(root,'topview/editable/cte',name,'final.hmap.json');return fs.existsSync(file)?file:name;};
export const readSource=name=>JSON.parse(fs.readFileSync(fileOf(name)));
export async function readPacket(name){
  const file=fileOf(name);
  const text=file.endsWith('.gz')?zlib.gunzipSync(fs.readFileSync(file)):fs.readFileSync(file);
  const data=JSON.parse(text),side=path.join(path.dirname(file),path.basename(file).replace(/^final\.hmap\.json$|\.hmap\.json$/,m=>m.startsWith('final')?'campaign.json':'.campaign.json'));
  const campaign=fs.existsSync(side)&&side!==file?JSON.parse(fs.readFileSync(side)):data.campaign?.manifest;
  if(data.version===2)return {packet:data,campaign};
  const {buildCtePacket}=await import('../../../src/cte/map.mjs');
  const doodads=JSON.parse(fs.readFileSync(path.join(root,'topview/editable/terrain/doodads.json')));
  return {packet:buildCtePacket(data,doodads),campaign};
}

const place=(at,campaign)=>{
  if(Array.isArray(at))return {at:at.slice(0,2),z:at[2]};
  if(typeof at==='string'&&/^-?[\d.]+,/.test(at)){const p=at.split(',').map(Number);return {at:p.slice(0,2),z:p[2]};}
  let row=at??'start',seen=0;
  while(typeof row==='string'&&seen++<8)row=campaign?.anchors?.[row]??campaign?.actorSites?.[row]?.site??campaign?.spawnSites?.[row]?.site;
  if(!row)throw Error('표식이 없습니다: '+at);
  return Array.isArray(row)?{at:row.slice(0,2)}:{at:row.xy,surfaceId:row.surfaceId,z:row.heightRange?.reduce((a,b)=>a+b)/2};
};

/** shots: [{out,at,mode,yaw,pitch,zoom,eye,target,w,h,crowd,late}] */
export async function photograph(packet,campaign,shots,{look,flags={},log=console.log,tex=.5}={}){
  const t0=Date.now(),tick=()=>((Date.now()-t0)/1000).toFixed(1)+'s',{atTime}=await import('./check.mjs');
  const json=Buffer.from(JSON.stringify({...atTime(packet,flags),campaign:{...packet.campaign,manifest:campaign}}));
  const server=http.createServer((request,response)=>{
    const name=decodeURIComponent(new URL(request.url,'http://x').pathname);
    if(name==='/packet.json'){response.writeHead(200,{'content-type':types['.json']});response.end(json);return;}
    if(name==='/'){response.writeHead(200,{'content-type':types['.html']});
      response.end('<!doctype html><meta charset=utf-8><style>html,body{margin:0;background:#000}</style><body><script type=module src=/topview/editable/cte/act2-kit/view.page.mjs></script>');return;}
    const file=path.join(root,name);
    if(!file.startsWith(root)||!fs.existsSync(file)||!fs.statSync(file).isFile()){response.writeHead(404);response.end();return;}
    response.writeHead(200,{'content-type':types[path.extname(file)]??'application/octet-stream'});fs.createReadStream(file).pipe(response);
  });
  await new Promise(done=>server.listen(0,'127.0.0.1',done));
  const {chromium}=createRequire(import.meta.url)('playwright');
  const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio']});
  try{
    const page=await browser.newPage({viewport:{width:960,height:600}});page.setDefaultTimeout(240000);
    page.on('pageerror',e=>log('page error',String(e.stack??e).slice(0,700)));
    page.on('console',m=>{if(m.type()==='error')log('console',m.text().slice(0,400));});
    page.on('response',r=>{if(r.status()>=400&&!/favicon/.test(r.url()))log('missing',r.url());});
    await page.goto(`http://127.0.0.1:${server.address().port}/#tex=${tex}`);
    await page.waitForFunction('globalThis.kitView');
    log(tick(),'scene',JSON.stringify(await page.evaluate(([look,flags])=>kitView.open(look,flags),[look,flags])));
    for(const {out,at,...shot} of shots){
      const spot=shot.eye&&!at?{}:place(at,campaign);
      const note=await page.evaluate(shot=>kitView.shoot(shot),{...spot,...shot,...(shot.eye&&{mode:'free'})});
      const url=await page.evaluate(()=>document.querySelector('canvas').toDataURL('image/png'));
      fs.mkdirSync(path.dirname(path.resolve(out)),{recursive:true});
      fs.writeFileSync(out,Buffer.from(url.slice(url.indexOf(',')+1),'base64'));
      log(tick(),out,JSON.stringify(note));
    }
  }finally{await browser.close();server.close();}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const args=process.argv.slice(2),opt={},rest=[];
  while(args.length){const a=args.shift();if(a.startsWith('--'))opt[a.slice(2)]=args.shift();else rest.push(a);}
  const {packet,campaign}=await readPacket(rest[0]),numbers=s=>s?.split(',').map(Number);
  const [w,h]=(opt.size??'960x600').split('x').map(Number);
  const one={out:rest[1],at:opt.at,mode:opt.mode,yaw:+(opt.yaw??0),zoom:+(opt.zoom??1),w,h,eye:numbers(opt.eye),target:numbers(opt.target),
    ...(opt.pitch&&{pitch:+opt.pitch}),...(opt.late&&{late:+opt.late}),...(opt.fov&&{fov:+opt.fov})};
  await photograph(packet,campaign,opt.shots?JSON.parse(fs.readFileSync(opt.shots)):[one],{look:opt.look,flags:Object.fromEntries((opt.flags??'').split(',').filter(Boolean).map(f=>f.includes('=')?f.split('='):[f,true]))});
}
