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
const valley=map==='act1-08';
if(valley)packet.placements=packet.placements.filter(p=>!(p.y>62&&p.x>12&&p.x<112&&/^(pine|shed|dang|land-|log|jar|jige|cut|seon|jang|spirit)/.test(p.asset)||p.asset==='scarecrow'||/^(act3-tomb|pine)/.test(p.asset)&&p.x>36&&p.x<80&&p.y>12&&p.y<60));
const json=Buffer.from(JSON.stringify({...atTime(packet,{}),campaign:{...packet.campaign,manifest:campaign}}));
const patches=[['/rebirth/act1/upper-yard.mjs',[['return {\n    group,mere','return globalThis.majungYard={\n    group,mere']]],
  ...valley?[['/rebirth/act1/hours.mjs',[["'act1-08':{clock:[[1180,blueHour],[1214,roadNight],[1260,roadMoon]],wind:.8}","'act1-08':{clock:cineClock,wind:.8}"],['const day=1440;',`const day=1440;
// 시네마틱의 하늘: 저녁(1100) → 종이 친 뒤(1160) → 달이 신수 뒤에 뜬 밤(1220) → 길이 이어진 밤(1280) → 새벽 기운(1340). 빛은 늘 신수 너머에서 온다.
const cineDusk={...blueHour,sun:c(1,.66,.44),strength:4.4,direction:polar(116,17),skySun:polar(96,1.2),fill:2.5,environment:2.2,sky:c(.26,.33,.52),
  zenith:c(.014,.032,.088),middle:c(.064,.082,.146),rim:c(.30,.185,.175),glow:c(.62,.27,.13),ember:c(1.25,.40,.10),cloudLit:c(.62,.31,.24),cloudShade:c(.048,.055,.095),starlight:.35,
  fogColor:c(.072,.082,.118),fogGlow:c(.44,.25,.17),fogShape:[.028,.15,-5,.0015],farWood:[60,260,.2,.1],ridgeHaze:[.0004,.7,.7,0],contrast:1.24,exposure:1.5,vignette:.42};
const cineChill={...roadNight,sun:c(.52,.68,1),strength:3.6,direction:polar(104,26),skySun:polar(96,-2),fill:2.0,environment:1.6,moonlight:.2,starlight:.7,
  rim:c(.075,.10,.15),glow:c(.12,.08,.08),ember:c(.16,.07,.05),fogColor:c(.022,.036,.060),fogGlow:c(.10,.13,.19),fogShape:[.030,.13,-4,.0020],farWood:[60,260,.3,.2],contrast:1.26,exposure:1.6,vignette:.46};
const cineNight={...roadNight,sun:c(.60,.77,1),strength:9.2,direction:polar(101,31),fill:1.25,environment:1.15,moonlight:1,starlight:.9,
  zenith:c(.006,.017,.050),middle:c(.020,.046,.086),rim:c(.055,.092,.145),glow:c(.05,.06,.09),ember:c(.05,.05,.06),cloudLit:c(.30,.38,.52),cloudShape:[.42,.82,.34],
  fogColor:c(.016,.030,.052),fogGlow:c(.17,.24,.35),fogShape:[.0105,.13,-5,.0011],fogPhase:[.66,.72,9],farWood:[60,260,.3,.2],contrast:1.30,exposure:1.55,vignette:.46,shadowsTint:c(-.004,.001,.008)};
const cineGold={...cineNight,strength:7.6,glow:c(.34,.19,.08),ember:c(.7,.33,.09),rim:c(.13,.125,.14),fogColor:c(.040,.040,.048),fogGlow:c(.34,.21,.10),fogShape:[.0062,.13,-5,.0009],exposure:1.5};
const cineClock=[[1100,cineDusk],[1160,cineChill],[1220,cineNight],[1280,cineGold]];`]]],['/rebirth/ground.mjs',[['return opening?farGround(x,y,land,rough-.5):land;','return globalThis.cineLand?.(x,y,inner(cx,cy),d,land)??land;'],['reach=132','reach=330']]],
    ['/rebirth/forest.mjs',[['if(n.y<.70)continue;','if(n.y<.62||globalThis.cineOpen?.(px,py))continue;'],['reach=92','reach=230']]]]:[]];
const server=http.createServer((q,r)=>{
  const name=decodeURIComponent(new URL(q.url,'http://x').pathname);
  if(name==='/packet.json'){r.writeHead(200,{'content-type':types['.json']});r.end(json);return;}
  if(name==='/'){r.writeHead(200,{'content-type':types['.html']});r.end('<!doctype html><meta charset=utf-8><body style="margin:0;background:#000"><script type=module src=/experiments/cinematic-honro/page.mjs></script>');return;}
  const file=path.join(root,name);
  if(!file.startsWith(root)||!fs.existsSync(file)||!fs.statSync(file).isFile()){r.writeHead(404);r.end();return;}
  // 저장소의 파일은 그대로 두고, 이 서버가 내주는 사본에만 촬영용 손잡이를 단다.
  const patch=patches.find(([end])=>name.endsWith(end));
  if(patch){
    let text=fs.readFileSync(file,'utf8');for(const [from,to] of patch[1]){if(!text.includes(from))throw Error(name+'의 모양이 바뀌었습니다: '+from);text=text.replace(from,to);}
    r.writeHead(200,{'content-type':'text/javascript'});r.end(text);return;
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
