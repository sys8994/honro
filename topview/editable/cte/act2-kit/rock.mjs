// Everything the height field cannot say: roofs, columns, galleries, tunnels
// and the crags that break through the ground.
import {clamp,lerp,smooth,round,hash,seedOf,noise,fbm,ridged,smin,curve,nearest,footprint} from './form.mjs';
import {vaultOf} from './vault.mjs';
import {meshTerrainBody,shellVertex} from '../../../src/cte/terrain-sculpt.mjs';

const r2=v=>Math.round(v*100)/100;
/** One lattice of a shell. solid(x,y) -> [under,over], or null for open air. */
function lattice(box,cell,seed,solid){
  const width=Math.max(4,Math.ceil((box[2]-box[0])/cell)),height=Math.max(4,Math.ceil((box[3]-box[1])/cell));
  const part={seed,grid:{origin:[r2(box[0]),r2(box[1])],cell,width,height},under:[],over:[]};
  const rows=[];
  for(let j=0;j<=height;j++)for(let i=0;i<=width;i++)
    rows.push(i&&j&&i<width&&j<height?solid(...shellVertex(part,i,j)):null);
  // Open vertices carry the height of their solid neighbours, so a lip stays level.
  const w=width+1;
  rows.forEach((row,k)=>{
    if(row&&row[1]>row[0]+.01){part.under.push(r2(row[0]));part.over.push(r2(row[1]));return;}
    let z=0,c=0;for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]]){const x=k%w+a,y=((k/w)|0)+b,q=x<0||y<0||x>width||y>height?null:rows[y*w+x];if(q&&q[1]>q[0]+.01){z+=(row?row[0]*.5+q[1]*.5:q[0]*.35+q[1]*.65);c++;}}
    const v=c?z/c:0;part.under.push(r2(v+.12));part.over.push(r2(v-.12));
  });
  return part;
}
function shell(id,parts,extra={}){
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(const {grid:{origin:[x,y],cell,width,height},under,over} of parts){
    [x,y].forEach((v,i)=>lo[i]=Math.min(lo[i],v));hi[0]=Math.max(hi[0],x+width*cell);hi[1]=Math.max(hi[1],y+height*cell);
    for(const v of under)lo[2]=Math.min(lo[2],v);for(const v of over)hi[2]=Math.max(hi[2],v);
  }
  const center=lo.map((v,i)=>r2((v+hi[i])/2)),half=hi.map((v,i)=>r2((v-lo[i])/2)),one=parts.length===1;
  return {version:1,id,step:parts[0].grid.cell,embed:true,ops:[],domain:[lo.map(v=>r2(v-1)),hi.map(v=>r2(v+1))],
    base:{shape:'shell',center,half,...(one?parts[0]:{parts})},...extra};
}

/** (x,y) -> least height of anything overhead: clear over the held ground and `reach` beyond, then sloping away. */
export function guardOf(ways,held,land,reach=1.9,fall=2.6){
  const {w,h,ox,oy,cell,nx,z}=land,top=new Float32Array(w*h).fill(-Infinity),r=Math.ceil(reach/cell)+4,rows=[];
  for(let b=-r;b<=r;b++)for(let a=-r;a<=r;a++)rows.push([a,b,Math.max(0,Math.hypot(a,b)*cell-reach)*fall]);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){if(!ways[j*w+i])continue;const k=j*nx+i,m=Math.min(Math.max(z[k],z[k+1],z[k+nx],z[k+nx+1]),Math.min(z[k],z[k+1],z[k+nx],z[k+nx+1])+(held[j*w+i]?99:1.4))+2.5; // not up the face beside a way
    for(const [a,b,down] of rows){const u=i+a,v=j+b;if(u>=0&&v>=0&&u<w&&v<h&&m-down>top[v*w+u])top[v*w+u]=m-down;}}
  return (x,y)=>{const i=Math.floor((x-ox)/cell),j=Math.floor((y-oy)/cell);return i<0||j<0||i>=w||j>=h?-Infinity:top[j*w+i];};
}
/** The vault over one cave, with its skylights, teeth and columns. */
export function roofOf(cave,land,seed,plan,guard=()=>-Infinity){
  const o=cave.roof,{cell:gc,w,h,ox,oy}=land,bodies=[],s0=seed+seedOf(cave.id)%9973;
  const bound=[ox+gc*1.5,oy+gc*1.5,ox+(w-1.5)*gc,oy+(h-1.5)*gc];
  let box=[Infinity,Infinity,-Infinity,-Infinity];
  for(let j=0;j<=h;j+=2)for(let i=0;i<=w;i+=2){const x=ox+i*gc,y=oy+j*gc;if(cave.edge(x,y)<o.rim)box=[Math.min(box[0],x),Math.min(box[1],y),Math.max(box[2],x),Math.max(box[3],y)];}
  box=[Math.max(bound[0],box[0]-3),Math.max(bound[1],box[1]-3),Math.min(bound[2],box[2]+3),Math.min(bound[3],box[3]+3)];
  // Whole cells only: the last one may not hang over the edge of the map.
  for(const i of [0,1])if(box[i+2]>bound[i+2]-o.cell)box[i+2]=box[i]+Math.floor((bound[i+2]-box[i])/o.cell)*o.cell-1e-6;
  const opening=o.open&&footprint(o.open,3),mouth=opening?(x,y)=>opening(x,y)+(ridged(x*.16,y*.16,3,s0+41)-.45)*4.6:null;
  const lights=o.skylights.map((l,i)=>({...l,edge:(x,y)=>{const a=Math.atan2(y-l.at[1],x-l.at[0]);
    return Math.hypot((x-l.at[0])/(l.long??1),y-l.at[1])-l.r*(1+.34*(fbm(Math.cos(a)*1.7+i*7,Math.sin(a)*1.7+3,3,s0+3)-.5)*2);}}));
  const vault=vaultOf(cave,land,plan,box,s0),level=vault.ground.level;
  const under=(x,y)=>{let z=vault.under(x,y);for(const l of lights){const d=l.edge(x,y);if(d<6)z+=(1-smooth(d,0,6))*2.4;}return Math.max(z,guard(x,y));};
  let top=-Infinity;for(let y=box[1];y<=box[3];y+=o.cell)for(let x=box[0];x<=box[2];x+=o.cell)if(cave.edge(x,y)<0)top=Math.max(top,under(x,y));
  top+=o.thick;if(process.env.VAULT)console.log(cave.id,'천장 꼭대기',top.toFixed(1));
  cave.ceiling=(x,y)=>lights.some(l=>l.edge(x,y)<=0)||mouth&&mouth(x,y)<=0||cave.edge(x,y)>o.rim?Infinity:under(x,y);
  const flags={overhead:true,visualMaterial:o.material,environmentZone:'cave'};
  const solid=clip=>(x,y)=>{
    const e=-cave.edge(x,y);
    if(e<-o.rim||clip&&!clip(x,y))return null;
    let z=under(x,y),over=Math.max(z+1.2,top+(fbm(x*.09,y*.09,2,s0+29)-.5)*1.6);
    if(mouth){const d=mouth(x,y);if(d<=0)return null;over=Math.min(over,z+.8+d*1.5);}
    // Inside the wall the plate thins out from below: no face as tall as the hall at its rim.
    if(e<0)z=lerp(z,Math.max(z,over-2),smooth(-e,.9,o.rim*.92));
    for(const l of lights){const d=l.edge(x,y);if(d<=0)return null;z=lerp(over-.25,z,smooth(d,-.4,1.7));}
    return [z,over];
  };
  bodies.push(shell(cave.id+'-roof',[lattice(box,o.cell,s0,solid())],flags));
  // Teeth hang in families, thick with thin beside them, clear of the lens.
  const parts=[],placed=[];
  for(let i=0;i<o.teeth*14&&placed.length<o.teeth;i++){
    const x=lerp(box[0],box[2],hash(i,1,s0)),y=lerp(box[1],box[3],hash(i,2,s0)),e=-cave.edge(x,y);
    if(e<1.5||placed.some(([a,b])=>Math.hypot(a-x,b-y)<6)||lights.some(l=>l.edge(x,y)<2.5)||mouth&&mouth(x,y)<4||o.bare?.some(([a,b,r])=>Math.hypot(a-x,b-y)<r))continue;
    if(hash(i,3,s0)>.35+.65*(1-smooth(e,4,18)))continue;
    placed.push([x,y]);const family=1+Math.floor(hash(i,4,s0)*3.4);
    for(let q=0;q<=family;q++){
      const a=hash(i,q+10,s0)*6.283,off=q?1.1+hash(i,q+20,s0)*1.7:0,cx=x+Math.cos(a)*off,cy=y+Math.sin(a)*off,r=(q?.45+hash(i,q+30,s0)*.5:.9+hash(i,5,s0)*.9),zc=under(cx,cy)+.35;
      const trod=land.sample(land.way,cx,cy),room=zc-Math.max(land.at(cx,cy),trod<2?level(cx,cy):-99)-(trod<2?3.2:trod<4?2.4:1.1),len=Math.min(room,r*(q?3.1:3.6)*(1+hash(i,q+40,s0)*.7));
      if(len<1.2)continue;
      const lobe=(px,py)=>{const b=Math.atan2(py-cy,px-cx);return r*(.82+.36*noise(Math.cos(b)*1.6+9,Math.sin(b)*1.6+i,s0));};
      parts.push(lattice([cx-r*1.35,cy-r*1.35,cx+r*1.35,cy+r*1.35],Math.max(.3,r2(r/4.2)),s0+i*7+q,(px,py)=>{const d=Math.hypot(px-cx,py-cy)/lobe(px,py);return d>=1?null:[Math.max(guard(px,py),zc-len*(.12+.88*Math.pow(1-d,1.25))),zc+1.4];}));
    }
  }
  // Where a drop has fallen long enough the ceiling and the floor have met.
  const columns=[...o.columns];
  for(let i=0,made=0;i<o.pillars*40&&made<o.pillars;i++){
    const x=lerp(box[0],box[2],hash(i,51,s0)),y=lerp(box[1],box[3],hash(i,52,s0)),r=.55+.6*hash(i,53,s0),trod=land.sample(land.way,x,y);
    if(-cave.plan(x,y)<2.5||trod<r*2.5+1.3||land.sample(land.wet,x,y)<1.5||land.sample(land.deep,x,y)<3||columns.some(([a,b])=>Math.hypot(a-x,b-y)<9)||!(cave.ceiling(x,y)-land.at(x,y)<13)||plan.pads.some(p=>Math.hypot(p.at[0]-x,p.at[1]-y)<p.r+r*2.6)||o.keep(x,y,r*2.6))continue;
    columns.push([x,y,r]);made++;
  }
  for(const [cx,cy,r=1.5] of columns){
    const zc=cave.ceiling(cx,cy);if(!Number.isFinite(zc))throw Error(`석주 (${cx}, ${cy}) 위에 천장이 없습니다.`);
    // Two or three stems grown together, fluted by the water that built them.
    const ground=land.at(cx,cy)-1.5,wide=r*clamp(1.3+(zc-ground)/14,1.6,2.5),key=Math.round(cx*31+cy*7),turn=hash(key,1,s0)*6.283;
    const stems=[[0,0,r]];for(const [i,size,far] of [[1,.62,1.12],[2,.46,1.2]])stems.push([Math.cos(turn+i*2.3)*r*far,Math.sin(turn+i*2.3)*r*far,r*size*(.8+.4*hash(key,i+4,s0))]);
    const reach=(px,py)=>{let d=Infinity;
      for(const [i,[a,b,q]] of stems.entries()){const dx=px-cx-a,dy=py-cy-b,w=Math.atan2(dy,dx),flute=1+.30*(fbm(Math.cos(w)*1.3+cx+i*3,Math.sin(w)*1.3+cy,2,s0+5)-.5)*2+.15*(ridged(Math.cos(w)*3.1+i,Math.sin(w)*3.1+cy,2,s0+6)-.5)*2;d=smin(d,Math.hypot(dx,dy)-q*flute,r*.35);}
      return d;};
    parts.push(lattice([cx-wide*1.35,cy-wide*1.35,cx+wide*1.35,cy+wide*1.35],Math.max(.36,r2(r/4.6)),s0+key,(px,py)=>{
      const d=reach(px,py),up=clamp(d/(wide-r));
      if(d>=wide-r)return null;
      return [Math.max(guard(px,py),d<=0?ground:lerp(ground+3+2*noise(px*.8,py*.8,s0),zc,Math.pow(up,.36))),zc+1.6];}));
  }
  for(let i=0;i<parts.length;i+=60)bodies.push(shell(cave.id+'-teeth'+(i?i/60:''),parts.slice(i,i+60),flags));
  return bodies;
}
/** Rock one walks on and under. Its flat top is exactly z. `arch:{from,to,deep}`: a natural bridge, thin in the middle and rooted `deep` metres down at both ends. */
export function galleryOf(g,land,seed){
  const s0=seed+seedOf(g.id)%9973;
  let box=[Infinity,Infinity,-Infinity,-Infinity];
  for(let j=0;j<=land.h;j++)for(let i=0;i<=land.w;i++){const x=land.X(i),y=land.Y(j);if(g.edge(x,y)<.4)box=[Math.min(box[0],x),Math.min(box[1],y),Math.max(box[2],x),Math.max(box[3],y)];}
  const rough=(x,y)=>g.edge(x,y)+(fbm(x*.45,y*.45,2,s0)-.5)*.9;
  const part=lattice([box[0]-2,box[1]-2,box[2]+2,box[3]+2],g.cell,s0,(x,y)=>{
    const d=-rough(x,y);if(d<=0)return null;
    const below=land.at(x,y),edge=smooth(d,0,.7);
    // A broken face at the lip, a deeper root towards the rock that holds it.
    let low=g.z-.75-.75*fbm(x*.55,y*.55,2,s0+5)-g.thick*smooth(d,-.4,2.4)*(.65+.8*fbm(x*.2,y*.2,3,s0+3))-(ridged(x*.28,y*.28,2,s0+7)-.4)*.9;
    low-=1.5*smooth(below,g.z-6,g.z-1.2);
    if(g.arch){const [[ax,ay],[bx,by]]=[g.arch.from,g.arch.to],s=clamp(((x-ax)*(bx-ax)+(y-ay)*(by-ay))/((bx-ax)**2+(by-ay)**2)),t=Math.abs(s*2-1);
      low=Math.min(g.z-.8,g.z-.9-.5*fbm(x*.7,y*.7,2,s0+9)-(g.arch.deep??6)*(1-Math.sqrt(Math.max(0,1-t**2.4)))-(ridged(x*.5,y*.5,2,s0+7)-.5)*.6);}
    else if(below<g.z-3.2)low=Math.min(g.z-.7,Math.max(low,below+2.7));
    return [low,g.z-.16*(1-edge)];
  });
  return shell(g.id,[part],{...(g.material&&{visualMaterial:g.material}),...(g.zone&&{environmentZone:g.zone})});
}
/** A lid of rock over a way cut through a ridge. */
export function tunnelOf(t,land,seed,guard=()=>-Infinity){
  const s0=seed+seedOf(t.id)%9973,line=curve(t.points.map(([x,y,z])=>[x,y,z]),.8),reach=t.half+(t.skirt??3.4);
  const xs=line.map(p=>p[0]),ys=line.map(p=>p[1]),raw=(x,y)=>land.sample(land.raw,x,y);
  const part=lattice([Math.min(...xs)-reach-1,Math.min(...ys)-reach-1,Math.max(...xs)+reach+1,Math.max(...ys)+reach+1],t.cell,s0,(x,y)=>{
    const q=nearest(line,x,y),along=Math.min(q.m,q.total-q.m),d=q.d+(fbm(x*.4,y*.4,2,s0)-.5)*.7;
    const [a,b]=[line[q.i-1],line[q.i]],beyond=q.t<=0&&q.i===1||q.t>=1&&q.i===line.length-1?Math.abs((x-(q.t<=0?a:b)[0])*q.dir[0]+(y-(q.t<=0?a:b)[1])*q.dir[1])/Math.hypot(...q.dir):0;
    if(beyond>.6||d>reach)return null;
    const arch=d<t.half+.9?t.height*Math.sqrt(1-(d/(t.half+.9))**2):-1.5-(d-t.half-.9)*2,rough=(ridged(x*.35,y*.35,2,s0+5)-.5)*.8*smooth(arch,.8,2.5);
    const hill=raw(x,y),clear=guard(x,y),low=Math.max(q.row[2]+arch+rough,clear),crown=Math.max(hill+.35,q.row[2]+t.height+t.thick*(.6+.8*fbm(x*.16,y*.16,3,s0+9)));
    // The lintel stands over the way; its shoulders sink back into the hill.
    const high=lerp(crown,Math.min(crown,land.at(x,y)+.3),smooth(d+(fbm(x*.5,y*.5,2,s0+3)-.5)*.8,t.half+.9,t.half+2.5));
    // Ground, water or a prop that stands higher than the lid keeps its own sky.
    if(clear>q.row[2]+t.height+.4)return null;
    return [low,lerp(low+.6,Math.max(high,low+.6),smooth(along-beyond,-.6,1.2)*(1-smooth(d,reach-1.4,reach)))];
  });
  return shell(t.id,[part],{...(t.overhead&&{overhead:true}),...(t.material&&{visualMaterial:t.material}),...(t.zone&&{environmentZone:t.zone})});
}
/** A crag: one tilted, jointed mass that breaks out of the ground. */
export function cragOf({id,at:[x,y],half:[hx,hy,hz],kind='wall',lean=0,yaw=0,rise=-.1,step,z,material,zone,profile,overhead},land){
  const center=[x,y,round(z??land.at(x,y)+hz*rise,2)],half=[hx,hy,hz],pad=[hx*.42+1.1,hy*.42+1.1,hz*.24+1.1],seed=seedOf(id);
  const pitch=step??round(clamp(Math.cbrt(hx*hy*hz)*.17,.5,1.6),2);
  return {version:1,id,step:pitch,embed:true,ops:[],domain:[-1,1].map(s=>center.map((v,i)=>round(v+s*(half[i]+pad[i]+.017)))),
    base:{shape:'island',center,half,seed,variation:.85,outcrop:{kind,lean}},
    ...(profile?{surfaceProfile:{version:2,kind:profile,seed}}:{}),
    transform:{offset:[0,0,0],scale:1,yawDeg:yaw},...(overhead&&{overhead:true}),...(material&&{visualMaterial:material}),...(zone&&{environmentZone:zone})};
}
/** Crags the hill asks for: along its steepest faces, turned with the contour. */
export function outcropsOf({id='crag',count=12,where,size=[2.6,5],apart=9,kinds=['wall','wall','wall','spire'],material,zone,slope=48},land,seed){
  const rows=[],s0=seed+seedOf(id)%9973;
  for(let i=0;i<count*90&&rows.length<count;i++){
    const x=land.ox+8+hash(i,1,s0)*(land.w*land.cell-16),y=land.oy+8+hash(i,2,s0)*(land.h*land.cell-16),lean=land.slopeAt(x,y);
    if(lean<slope||land.sample(land.way,x,y)<2.4||land.sample(land.deep,x,y)<3||land.sample(land.wet,x,y)<1.5)continue;
    if(where&&!(hash(i,3,s0)<where(x,y)))continue;
    if(rows.some(r=>Math.hypot(r.at[0]-x,r.at[1]-y)<apart))continue;
    const gx=land.at(x+1,y)-land.at(x-1,y),gy=land.at(x,y+1)-land.at(x,y-1),kind=kinds[Math.floor(hash(i,4,s0)*kinds.length)],s=lerp(...size,hash(i,5,s0));
    const drop=Math.max(1,Math.max(...[0,1,2,3].map(q=>land.at(x+Math.cos(q*1.57)*s,y+Math.sin(q*1.57)*s)))-land.at(x,y));
    rows.push({id:`${id}-${rows.length+1}`,at:[round(x,2),round(y,2)],half:[round(s*(kind==='spire'?.62:1),2),round(s*.52,2),round(clamp(drop*.62,s*.55,s*1.5),2)],kind,
      lean:round((hash(i,6,s0)-.5)*.3,2),yaw:Math.round(Math.atan2(gx,-gy)*57.3+(hash(i,7,s0)-.5)*34),rise:kind==='spire'?.05:-.12,material,zone});
  }
  return rows;
}

/** Moves or shrinks each crag until it leaves held cells free. Shells only report. */
export function ease(bodies,held,land,log){
  const {w,h,ox,oy,cell,nx,z}=land,out=[];
  const roofAt=k=>{const i=k%w,j=(k/w)|0;return Math.min(z[j*nx+i],z[j*nx+i+1],z[j*nx+nx+i],z[j*nx+nx+i+1]);},floorAt=k=>{const i=k%w,j=(k/w)|0;return Math.max(z[j*nx+i],z[j*nx+i+1],z[j*nx+nx+i],z[j*nx+nx+i+1]);};
  const cover=body=>{const rows=new Map();
    for(const f of meshTerrainBody(body)){const xs=f.map(p=>p[0]),ys=f.map(p=>p[1]),lo=Math.min(f[0][2],f[1][2],f[2][2]),hi=Math.max(f[0][2],f[1][2],f[2][2]);
      for(let j=Math.floor((Math.min(...ys)-oy)/cell);j<=(Math.max(...ys)-oy)/cell;j++)for(let i=Math.floor((Math.min(...xs)-ox)/cell);i<=(Math.max(...xs)-ox)/cell;i++){
        if(i<0||j<0||i>=w||j>=h){rows.outside=true;continue;}
        const k=j*w+i,r=rows.get(k);if(r){r[0]=Math.min(r[0],lo);r[1]=Math.max(r[1],hi);}else rows.set(k,[lo,hi]);}}
    return rows;};
  const stone=new Float32Array(w*h).fill(Infinity),stoneTop=new Float32Array(w*h).fill(-Infinity);
  for(const body of bodies){
    const shellBody=['shell','skin'].includes(body.base.shape);let rows,kept=true;
    for(let tries=0;;tries++){
      rows=cover(body);let px=0,py=0,hit=0,first;
      for(const [k,[lo,hi]] of rows){if(!held[k]||hi<roofAt(k)-.05||lo>floorAt(k)+2.25)continue;first??=k;
        const dx=body.base.center[0]-ox-(k%w+.5)*cell,dy=body.base.center[1]-oy-(((k/w)|0)+.5)*cell,l=Math.hypot(dx,dy)||1;px+=dx/l;py+=dy/l;hit++;}
      if(rows.outside){px+=Math.sign(ox+w*cell/2-body.base.center[0]);py+=Math.sign(oy+h*cell/2-body.base.center[1]);}
      if(!hit&&!rows.outside)break;
      if(shellBody){log(`! ${body.id}: 지켜야 할 바닥을 2.2 m 안쪽으로 덮습니다 (${(ox+(first%w+.5)*cell).toFixed(1)}, ${(oy+(((first/w)|0)+.5)*cell).toFixed(1)}) ${hit}칸`);break;}
      if(tries>24){log(`바위 ${body.id} 뺐습니다 (${hit}칸)`);kept=false;break;}
      const l=Math.hypot(px,py)||1,move=[px/l*.45,py/l*.45,0];
      body.base.center=body.base.center.map((v,i)=>round(v+move[i]));
      body.base.half=body.base.half.map((v,i)=>round(v*(i<2&&tries>4?.97:1)));
      body.domain=body.domain.map(p=>p.map((v,i)=>round(v+move[i])));
    }
    if(!kept)continue;
    out.push(body);
    for(const [k,[lo,hi]] of rows)if(hi>roofAt(k)-.1){stone[k]=Math.min(stone[k],lo);stoneTop[k]=Math.max(stoneTop[k],hi);}
  }
  const onRock=(x,y,r,head=3)=>{for(let j=Math.floor((y-r-oy)/cell);j<=(y+r-oy)/cell;j++)for(let i=Math.floor((x-r-ox)/cell);i<=(x+r-ox)/cell;i++){
    if(i<0||j<0||i>=w||j>=h)return true;if(stone[j*w+i]<floorAt(j*w+i)+head)return true;}return false;};
  return {bodies:out,onRock,stone};
}
