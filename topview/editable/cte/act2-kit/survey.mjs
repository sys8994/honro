// A whole chapter on one sheet, as whoever plays it sees it: tactical frames spread over all the ground one can
// walk, two looks over the shoulder, and one from high up.
//   node topview/editable/cte/act2-kit/survey.mjs act3-04 --out DIR [--spots DIR/act3-04.spots.json] [--count 9] [--eyes 2] [--root other/checkout] [--size 960x600]
// The places are written beside the sheet. Give them back with --spots to take the same frames after a change.
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import sharp from 'sharp';

const args=process.argv.slice(2),opt={},names=[];
while(args.length){const a=args.shift();if(a.startsWith('--'))opt[a.slice(2)]=args.shift();else names.push(a);}
const kit=opt.root?pathToFileURL(path.resolve(opt.root,'topview/editable/cte/act2-kit')+'/').href:new URL('.',import.meta.url).href;
const {gapsOf}=await import(kit+'gaps.mjs'),{readPacket,readSource,photograph}=await import(kit+'view.mjs');
const out=path.resolve(opt.out??'survey'),[W,H]=opt.size?opt.size.split('x').map(Number):[640,400];fs.mkdirSync(out,{recursive:true});

for(const name of names){
  const map=readSource(opt.root?path.resolve(opt.root,'topview/editable/cte',name,'final.hmap.json'):name),{packet,campaign}=await readPacket(name);
  const [ox,oy]=map.grid.origin??[0,0],c=map.grid.cellMeters,file=path.join(out,name+'.spots.json');
  let rows;
  if(opt.spots)rows=JSON.parse(fs.readFileSync(opt.spots));
  else{
    const {flood,w,h}=gapsOf(name),cells=[];for(let q=0;q<w*h;q++)if(flood[q])cells.push([+(ox+(q%w+.5)*c).toFixed(1),+(oy+(((q/w)|0)+.5)*c).toFixed(1)]);
    const start=campaign.anchors.start?.xy??campaign.anchors.start?.at??campaign.anchors.start,picked=[Array.isArray(start)?start.slice(0,2):cells[0]];
    // Always the ground farthest from every frame so far.
    const far=cells.map(p=>Math.hypot(p[0]-picked[0][0],(p[1]-picked[0][1])*1.3));
    while(picked.length<+(opt.count??9)){let best=0;for(let i=1;i<far.length;i++)if(far[i]>far[best])best=i;const p=cells[best];picked.push(p);cells.forEach((q,i)=>far[i]=Math.min(far[i],Math.hypot(q[0]-p[0],(q[1]-p[1])*1.3)));}
    const [x0,y0,x1,y1]=map.playBounds,mid=[(x0+x1)/2,(y0+y1)/2],z=map.terrain.heights,low=z.reduce((a,b)=>a+b,0)/z.length;
    rows=picked.map(at=>({at}));
    for(const at of picked.slice(0,+(opt.eyes??2)*2).filter((_,i)=>i%2===0))rows.push({at,mode:'eye',yaw:Math.round(Math.atan2(at[0]-mid[0],at[1]-mid[1])*57.3)});
    const s=Math.max(x1-x0,(y1-y0)*1.25);rows.push({eye:[mid[0],y1+s*.42,low+s*.62],target:[mid[0],mid[1]+4,low],fov:52});
  }
  fs.writeFileSync(file,JSON.stringify(rows));
  const dir=path.join(out,name);fs.mkdirSync(dir,{recursive:true});
  const shots=rows.map((r,i)=>({w:W,h:H,...r,out:path.join(dir,i+'.png')})),notes=[];
  await photograph(packet,campaign,shots,{log:t=>notes.push(t)});
  for(const t of notes)if(/error|missing|console/.test(t)&&!/"error":0/.test(t))console.log(t);
  const cols=4,tw=640,th=400,tiles=await Promise.all(shots.map(async(s,i)=>({input:await sharp(s.out).resize(tw,th).composite([{input:Buffer.from(`<svg width="${tw}" height="26"><rect width="${tw}" height="26" fill="#000" opacity=".55"/><text x="8" y="19" font-size="17" fill="#fff" font-family="sans-serif">${i} · ${rows[i].at?rows[i].at.join(', ')+(rows[i].mode?' '+rows[i].mode:''):'all'}</text></svg>`),top:0,left:0}]).png().toBuffer(),left:(i%cols)*tw,top:((i/cols)|0)*th})));
  await sharp({create:{width:cols*tw,height:Math.ceil(shots.length/cols)*th,channels:3,background:'#111'}}).composite(tiles).jpeg({quality:82}).toFile(path.join(out,name+'.jpg'));
  console.log(name,packet.environment?.title??'',path.join(out,name+'.jpg'),notes.at(-1));
}
