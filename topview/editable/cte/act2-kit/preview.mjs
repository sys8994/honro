// The bare form of a compiled packet in a few seconds: a plan with its ways and
// names, two slanted views with the roofs off, one from the ground with them on.
//   node topview/editable/cte/act2-kit/preview.mjs act2-01 OUT.png
import path from 'node:path';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';

const tones={grass:[132,134,92],path:[158,150,136],dirt:[140,118,92],rock:[138,134,128],water:[74,118,136],wood:[128,92,64],stone:[150,148,142]};
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l);},dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];

/** All faces as flat rows, with a stand-in crown for every pine. */
export function meshOf(packet){
  const rows=[],roofs=new Set(packet.cte.overheadBodyIds??[]);
  for(const s of packet.collision.surfaces)rows.push({points:s.points,roof:roofs.has(s.id),kind:s.kind,color:s.kind==='water'?tones.water:s.kind==='deck'?tones.wood:tones[s.material]??tones.rock});
  for(const p of packet.placements){
    if(p.state?.is===true)continue;
    const cone=(z0,z1,r,color)=>{const points=[];for(let i=0;i<8;i++){const a=i*Math.PI/4,b=a+Math.PI/4;points.push(p.x+Math.cos(a)*r,p.y+Math.sin(a)*r,z0,p.x+Math.cos(b)*r,p.y+Math.sin(b)*r,z0,p.x,p.y,z1);}rows.push({points,kind:'crown',color});};
    const s=p.scale??1;
    if(/^pine_/.test(p.asset))cone(p.z+2.4*s,p.z+7.4*s,1.7*s,[66,82,62]);
    else if(/fern|shrub|grass|fungi/.test(p.asset))cone(p.z,p.z+.55*s,.45*s,[96,108,70]);
    else if(p.kind==='unit')cone(p.z,p.z+1.7,.3,[200,60,50]);
  }
  return rows;
}
export function draw(mesh,{w,h,eye,target,fov=0,span=40,roof=true,haze:mist=0,sun=[-.45,-.5,.74],sky=[196,200,204]}){
  const color=new Float32Array(w*h*3),depth=new Float32Array(w*h).fill(Infinity);
  const f=unit(sub(target,eye)),r=unit(Math.abs(f[2])>.999?[1,0,0]:cross(f,[0,0,1])),flip=cross(f,[0,0,1]),up=Math.abs(f[2])>.999?[0,-1,0]:unit(cross(r,f)).map(v=>v),right=Math.abs(f[2])>.999?[1,0,0]:unit(flip).map(v=>-v);
  const S=unit(sun),k=fov?h/2/Math.tan(fov*Math.PI/360):h/span;
  const put=p=>{const d=sub(p,eye),z=dot(d,f),q=fov?k/z:k;return [w/2+dot(d,right)*q,h/2-dot(d,up)*q,z];};
  for(const {points:P,color:tone,roof:isRoof,kind} of mesh){
    if(isRoof&&!roof)continue;
    for(let i=0;i<P.length;i+=9){
      const A=[P[i],P[i+1],P[i+2]],B=[P[i+3],P[i+4],P[i+5]],C=[P[i+6],P[i+7],P[i+8]],a=put(A),b=put(B),c=put(C);
      if(fov&&(a[2]<.3||b[2]<.3||c[2]<.3))continue;
      const x0=Math.max(0,Math.ceil(Math.min(a[0],b[0],c[0])-.5)),x1=Math.min(w-1,Math.floor(Math.max(a[0],b[0],c[0])-.5)),y0=Math.max(0,Math.ceil(Math.min(a[1],b[1],c[1])-.5)),y1=Math.min(h-1,Math.floor(Math.max(a[1],b[1],c[1])-.5));
      if(x1<x0||y1<y0)continue;
      const det=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(Math.abs(det)<1e-9)continue;
      let n=unit(cross(sub(B,A),sub(C,A)));if(dot(n,fov?sub(A,eye):f)>0)n=n.map(v=>-v);
      const light=.34+.20*(n[2]*.5+.5)+.62*Math.max(0,dot(n,S)),t=kind==='ground'&&n[2]<.6?tones.rock:tone,R=t[0]*light,G=t[1]*light,Bl=t[2]*light;
      for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
        const px=x+.5-a[0],py=y+.5-a[1],u=(px*(c[1]-a[1])-py*(c[0]-a[0]))/det,v=(py*(b[0]-a[0])-px*(b[1]-a[1]))/det;
        if(u<-1e-6||v<-1e-6||u+v>1+1e-6)continue;
        const z=fov?1/((1-u-v)/a[2]+u/b[2]+v/c[2]):a[2]+(b[2]-a[2])*u+(c[2]-a[2])*v,o=y*w+x;
        if(z>=depth[o])continue;
        depth[o]=z;color[o*3]=R;color[o*3+1]=G;color[o*3+2]=Bl;
      }
    }
  }
  // Contact shade: how much nearer the neighbours stand. It makes masses read.
  const out=Buffer.alloc(w*h*3),reach=fov?[3,7,15]:[3,8,18],near=fov?1:0;
  let far=0;for(const z of depth)if(z<Infinity)far=Math.max(far,z);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const o=y*w+x,z=depth[o];
    if(z===Infinity){for(let q=0;q<3;q++)out[o*3+q]=sky[q]*(fov?1:.32);continue;}
    let shade=0,n=0;
    for(const d of reach)for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1],[.7,.7],[-.7,.7],[.7,-.7],[-.7,-.7]]){
      const i=Math.round(x+a*d),j=Math.round(y+b*d);if(i<0||j<0||i>=w||j>=h)continue;n++;
      const gap=z-depth[j*w+i],metre=d/(near?k/z:k);if(gap>metre*.35&&gap<metre*8+2)shade+=Math.min(1,gap/metre/2.4);}
    const lit=1-.62*(shade/Math.max(1,n))*1.5,haze=mist?1-Math.exp(-z/mist):0;
    for(let q=0;q<3;q++)out[o*3+q]=Math.max(0,Math.min(255,color[o*3+q]*Math.max(.25,lit)*(1-haze)+sky[q]*haze));
  }
  return {data:out,put};
}
export async function preview(packet,campaign,file,{routes=[],title='',width=700,height=500,views}={}){
  const sharp=createRequire(import.meta.url)('sharp'),mesh=meshOf(packet),all=packet.bounds??packet.cte.playBounds,play=packet.cte.playBounds,[x0,y0,x1,y1]=play.map((v,i)=>i<2?Math.max(all[i],v-14):Math.min(all[i],v+14)),cx=(x0+x1)/2,cy=(y0+y1)/2,size=Math.max(x1-x0,(y1-y0)*1.0);
  const row=id=>{let r=id,n=0;while(typeof r==='string'&&n++<9)r=campaign?.anchors?.[r];return r?.xy??r;};
  const start=row('start')??[cx,y1-10],exit=row('exit')??[cx,y0+10],floor=at=>{let z=-Infinity;for(const s of packet.collision.surfaces)if(s.kind==='ground')for(let i=0;i<s.points.length;i+=9)if(Math.hypot(s.points[i]-at[0],s.points[i+1]-at[1])<1.4)z=Math.max(z,s.points[i+2]);return Number.isFinite(z)?z:0;};
  const sz=floor(start),dir=unit([exit[0]-start[0],exit[1]-start[1],0]),away=(a,p,d)=>{const y=a*Math.PI/180,q=p*Math.PI/180;return [cx+Math.sin(y)*Math.cos(q)*d,cy+Math.cos(y)*Math.cos(q)*d,sz+Math.sin(q)*d];};
  views??=[{plan:true,eye:[cx,cy,400],target:[cx,cy,0],span:Math.max((y1-y0)*1.02,(x1-x0)*1.02*height/width),roof:false},
    {eye:away(32,38,size*1.25),target:[cx,cy,sz],fov:38,roof:false},{eye:away(-52,34,size*1.25),target:[cx,cy,sz],fov:38,roof:false},
    {eye:[start[0]-dir[0]*5,start[1]-dir[1]*5,sz+4.2],target:[start[0]+dir[0]*20,start[1]+dir[1]*20,sz+3],fov:62,roof:true,haze:110}];
  const tiles=[];
  for(const [i,v] of views.entries()){
    const {data,put}=draw(mesh,{w:width,h:height,...v});let marks='';
    const dot2=p=>{const q=put(p);return q[0].toFixed(1)+','+q[1].toFixed(1);};
    if(v.plan){
      marks+=`<polygon points="${[[play[0],play[1]],[play[2],play[1]],[play[2],play[3]],[play[0],play[3]]].map(([x,y])=>dot2([x,y,0])).join(' ')}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-dasharray="5 4"/>`;
      for(const l of routes)marks+=`<polyline points="${l.points.map(dot2).join(' ')}" fill="none" stroke="#ffe08a" stroke-width="1.6"/>`;
      const tag=(id,xy,fill)=>{const q=put([...xy,0]);marks+=`<circle cx="${q[0]}" cy="${q[1]}" r="2.6" fill="${fill}" stroke="#000" stroke-width=".6"/><text x="${q[0]+4}" y="${q[1]+3.5}" font-size="9.5" font-family="WenQuanYi Zen Hei" fill="#fff" stroke="#000" stroke-width="2.2" paint-order="stroke">${id}</text>`;};
      for(const id of Object.keys(campaign?.anchors??{}))if(typeof campaign.anchors[id]!=='string')tag(id,row(id),'#9fd0ff');
      for(const [set,fill] of [['actorSites','#ffd38a'],['spawnSites','#ff8f7a']])for(const [id,s] of Object.entries(campaign?.[set]??{}))tag(id,typeof s.site==='string'?row(s.site):s.site.xy??s.site,fill);
      for(let g=Math.ceil(x0/10)*10;g<=x1;g+=10){const q=put([g,y0,0]);marks+=`<text x="${q[0]}" y="10" font-size="9" fill="#ddd" text-anchor="middle">${g}</text>`;}
      for(let g=Math.ceil(y0/10)*10;g<=y1;g+=10){const q=put([x0,g,0]);marks+=`<text x="3" y="${q[1]+3}" font-size="9" fill="#ddd">${g}</text>`;}
    }
    tiles.push({input:await sharp(data,{raw:{width,height,channels:3}}).composite([{input:Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${marks}</svg>`)}]).png().toBuffer(),left:(i%2)*width,top:(i>>1)*height});
  }
  await sharp({create:{width:width*Math.min(2,views.length),height:height*Math.ceil(views.length/2),channels:3,background:'#111'}}).composite(tiles).png().toFile(file);
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const {readPacket}=await import('./view.mjs'),{packet,campaign}=await readPacket(process.argv[2]);
  await preview(packet,campaign,path.resolve(process.argv[3]));
}
