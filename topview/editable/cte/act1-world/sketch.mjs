// A plan of the ground alone, before anything is planted: shade, steepness, ways, pools.
import fs from 'node:fs';
import {createRequire} from 'node:module';
const {createCanvas}=createRequire(new URL('../../../../package.json',import.meta.url))('@napi-rs/canvas');
export function sketch(land,file,{scale=2,marks=[],water=null}={}){
  if(process.env.HEIGHTS)for(let y=10;y<land.h*land.cell;y+=20)console.log(String(y).padStart(4)+' '+Array.from({length:32},(_,i)=>land.at(12+i*20,y).toFixed(0).padStart(3)).join(' '));
  const {w,h,z,nx,cell}=land,c=createCanvas(w*scale,h*scale),g=c.getContext('2d'),img=g.createImageData(w*scale,h*scale);
  const stops=[[40,70,60],[90,125,75],[150,150,90],[175,125,85],[225,220,215]],tone=t=>{t=Math.max(0,Math.min(.999,t))*4;const i=t|0,f=t-i;return stops[i].map((v,q)=>v+(stops[i+1][q]-v)*f);};
  for(let j=0;j<h*scale;j++)for(let i=0;i<w*scale;i++){
    const a=(i/scale)|0,b=(j/scale)|0,k=b*nx+a,gx=(z[k+1]-z[k]+z[k+nx+1]-z[k+nx])/2/cell,gy=(z[k+nx]-z[k]+z[k+nx+1]-z[k+1])/2/cell,steep=Math.hypot(gx,gy);
    let q=tone((z[k]+4)/58).map(v=>v*(1-.55*Math.max(-.9,Math.min(1,(gx+gy)*.6))));
    if(steep>.95)q=q.map((v,e)=>v*.65+[90,60,60][e]*.35);
    if(land.way[k]<.2)q=q.map((v,e)=>v*.75+[235,205,140][e]*.25);
    for(const [id,cells] of Object.entries(land.pools))cells.set??=new Set(cells.map(([x,y])=>y*w+x));
    if(Object.values(land.pools).some(p=>p.set.has(b*w+a))||water?.has(b*w+a))q=[50,110,220];
    const o=(j*w*scale+i)*4;img.data.set([...q,255],o);
  }
  g.putImageData(img,0,0);g.font='13px sans-serif';
  g.strokeStyle='#ff5';g.lineWidth=1.4;
  for(const t of land.trails){g.beginPath();t.line.forEach((p,i)=>g[i?'lineTo':'moveTo'](p[0]/cell*scale,p[1]/cell*scale));g.stroke();}
  g.fillStyle='#000a';g.strokeStyle='#0004';
  for(let x=0;x<w*cell;x+=50){g.fillText(String(x),x/cell*scale+2,10);g.fillRect(x/cell*scale,0,1,h*scale);}
  for(let y=50;y<h*cell;y+=50){g.fillText(String(y),2,y/cell*scale-2);g.fillRect(0,y/cell*scale,w*scale,1);}
  g.fillStyle='#fff';for(const [x,y,t] of marks){g.fillRect(x/cell*scale-2,y/cell*scale-2,5,5);g.fillText(t,x/cell*scale+5,y/cell*scale+4);}
  fs.writeFileSync(file,c.toBuffer('image/png'));
  for(const n of land.notes)console.log('!',n);
}
