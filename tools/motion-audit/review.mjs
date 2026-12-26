// Looks at a hero in motion: plays a scene through the game's own actor
// runtime (HPX steps, transitions, aim IK, contacts) and lays consecutive
// frames side by side. With --against it plays the same frames from another
// checkout underneath, so a change is judged on equal terms.
//
//   node tools/motion-audit/review.mjs <out.png> <kind> <scene> [options]
//
// scene   idle | run | walk | turn | jump | hurt | cast:<skill> | cancel:<skill>[@charge] | repeat:<skill>
//         or a script using r.hold(s) r.walk(x,y,s) r.aim() r.charge(s,from,to) r.fire() r.cancel() r.elev(deg) r.yaw(deg,s)
// --from/--to seconds, --every frames (60 per second), --views=35,90 (0 front, 90 own left, 180 back, 270 own right; v@h raises the camera)
// --focus=bone --span=metres --cell=160x220 --columns=12 --bones --elev=deg
// --against=<checkout>  --video=<out.mp4> (needs ffmpeg; first two views)
// --speeds  prints how fast the bones turn against their parents and the hands travel (degrees and cm per 1/60 s)
import {readFile,writeFile,mkdir,rm} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import path from 'node:path';

const here=path.resolve(path.dirname(new URL(import.meta.url).pathname),'../..');
const {chromium}=createRequire(process.env.NODE_TOOLS??'/opt/node-tools/node_modules/')('playwright');
const types={'.mjs':'text/javascript','.js':'text/javascript','.json':'application/json','.glb':'model/gltf-binary',
  '.png':'image/png','.webp':'image/webp','.wasm':'application/wasm'};
const [out,kind,scene,...rest]=process.argv.slice(2);
if(!scene)throw Error('usage: review.mjs <out.png> <kind> <scene> [options]');
const option=(name,fallback)=>{const row=rest.find(a=>a===`--${name}`||a.startsWith(`--${name}=`));return row===undefined?fallback:row.includes('=')?row.slice(name.length+3):true;};
const [w,h]=option('cell','160x220').split('x').map(Number);
const video=option('video');
const spec={kind,scene,from:+option('from',0),to:+option('to',99),every:+option('every',video?2:4),
  views:option('views','35,90').split(',').map(v=>v.split('@').map(Number)),focus:option('focus','spine_01'),span:+option('span',2),
  cell:[w,h],columns:+option('columns',12),bones:!!option('bones',false),elev:option('elev')===undefined?null:+option('elev'),speeds:!!option('speeds',false)};

async function play(root){
  const {buildCore}=await import(path.resolve(root,'game/engine/build.mjs'));
  const core=await buildCore({topview:true});
  const browser=await chromium.launch({args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--ignore-gpu-blocklist']});
  try{
    const page=await browser.newPage();page.setDefaultTimeout(600000);
    await page.route('https://stage.invalid/**',async route=>{
      const url=new URL(route.request().url());
      if(url.pathname==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><body></body>'});
      const file=url.pathname==='/review-page.mjs'?path.join(here,'tools/motion-audit/review-page.mjs'):path.join(root,decodeURIComponent(url.pathname));
      try{return route.fulfill({contentType:types[path.extname(file)]??'application/octet-stream',body:await readFile(file)});}
      catch{return route.fulfill({status:404,body:''});}
    });
    page.on('pageerror',error=>console.error('page error:',error.message));
    page.on('console',message=>{if(message.type()==='error')console.error(message.text());});
    await page.goto('https://stage.invalid/');
    await page.addScriptTag({content:core+'\n;window.HONRO_CORE=HONRO_CORE;'});
    await page.evaluate(()=>import('/review-page.mjs'));
    return await page.evaluate(s=>window.review(s),spec);
  }finally{await browser.close();}
}
const against=option('against');
const versions=await Promise.all([...(against?[[path.resolve(against),'BEFORE']]:[]),[here,against?'AFTER':'']].map(async([root,name])=>({name,...await play(root)})));
await mkdir(path.dirname(path.resolve(out)),{recursive:true});
const {default:sharp}=await import('sharp');
const text=(label,width,color='#ffe9a8')=>Buffer.from(`<svg width="${width}" height="18"><rect width="100%" height="100%" fill="#0009"/><text x="4" y="13" font-family="sans-serif" font-size="12" fill="${color}">${label}</text></svg>`);
const decode=version=>version.frames.map(frame=>frame.images.map(url=>Buffer.from(url.split(',')[1],'base64')));
const count=Math.min(...versions.map(v=>v.frames.length)),pictures=versions.map(decode),rows=spec.views.length;
if(video){
  const folder=out+'.frames';await mkdir(folder,{recursive:true});
  for(let i=0;i<count;i++){
    const parts=versions.flatMap((v,k)=>pictures[k][i].slice(0,2).flatMap((input,j)=>[{input,left:(k*Math.min(rows,2)+j)*w,top:0},...(j?[]:[{input:text(`${v.name} ${v.frames[i].label}`,w),left:k*Math.min(rows,2)*w,top:0}])]));
    await sharp({create:{width:w*versions.length*Math.min(rows,2),height:h,channels:3,background:'#69707c'}}).composite(parts).png().toFile(path.join(folder,String(i).padStart(4,'0')+'.png'));
  }
  execFileSync('ffmpeg',['-y','-loglevel','error','-framerate',String(60/spec.every),'-i',path.join(folder,'%04d.png'),'-c:v','libx264','-pix_fmt','yuv420p','-crf','20',path.resolve(video)]);
  await rm(folder,{recursive:true});
}
{
  const columns=Math.min(spec.columns,count),bands=Math.ceil(count/columns),tall=rows*versions.length*h;
  const parts=[];
  for(let i=0;i<count;i++)versions.forEach((v,k)=>{
    const left=(i%columns)*w,top=Math.floor(i/columns)*tall+k*h*rows;
    pictures[k][i].forEach((input,row)=>parts.push({input,left,top:top+row*h}));
    parts.push({input:text(`${v.name.slice(0,1)} ${v.frames[i].label}`,w,k||!against?'#a9f0b0':'#ffb0a0'),left,top});
  });
  await sharp({create:{width:w*columns,height:tall*bands,channels:3,background:'#222'}}).composite(parts).png().toFile(path.resolve(out));
}
console.log(out,count,'frames');
if(spec.speeds)for(const v of versions){
  console.log(v.name||'speeds');
  for(const [name,list] of Object.entries(v.speeds)){
    const top=list.map((value,i)=>[value,i]).sort((a,b)=>b[0]-a[0]).slice(0,3);
    console.log(' ',name.padEnd(12),top.map(([value,i])=>`${value.toFixed(1)} @${v.marks[i]}`).join('   '));
  }
}
