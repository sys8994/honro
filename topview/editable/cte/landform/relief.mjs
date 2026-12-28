// What weather, water and time leave between a mountain and a stone. Nothing here
// changes a map that does not ask for it. See README.ko.md.
//
//  whole fields   erode                 (z, grid) -> z, a slope that water has worked on
//  forms          dome fan clefts       (x,y,z,c) -> z, for kit.form / kit.touch
//  bodies         columns corestones arch shelter   terrain bodies, for kit.body
import {clamp,lerp,round,smooth,hash,seedOf,noise,fbm,ridged,curve,nearest} from '../act2-kit/form.mjs';
import {shellVertex as vertexOf} from '../../../src/cte/terrain-sculpt.mjs';

const r2=v=>Math.round(v*100)/100,cm=v=>Math.round(v*100);

/**
 * Running water on a whole height field: gullies that join, spurs between them, and where
 * the rock is in beds, risers and benches that cross spur and gully alike.
 *  z,{nx,ny,cell,X,Y}: the field. keep(k,x,y): 0 where the ground may not move .. 1 where it may.
 *  deep: the most any place is lowered, metres. force: how fast water cuts. steps: how long it rains.
 *  spread: how far soil creeps (more = rounder spurs, wider gullies). least: metres of slope above a gully before it begins.
 *  beds: {thick, soft, hard, dip:[east,south], fold}: hard courses wear at `hard` (0..1) of the rate of soft ones.
 */
export function erode(z,{nx,ny,cell,X,Y},{keep=()=>1,deep=5,force=1,steps=36,spread=1.1,least=6,beds,seed=1}={}){
  const n=nx*ny,start=Float64Array.from(z),free=new Float64Array(n),rain=new Float64Array(n),order=new Uint32Array(n),down=new Int32Array(n),run=new Float64Array(n),fill=new Float64Array(n);
  for(let k=0;k<n;k++){const i=k%nx,j=(k/nx)|0,x=X(i),y=Y(j);free[k]=i&&j&&i<nx-1&&j<ny-1?clamp(keep(k,x,y)):0;rain[k]=.55+.9*fbm(x*.11,y*.11,2,seed+3);}
  const near=[[1,1],[-1,1],[nx,1],[-nx,1],[nx+1,1.414],[nx-1,1.414],[1-nx,1.414],[-nx-1,1.414]];
  const {thick=2.6,hard=.18,soft=1,dip=[.03,.02],fold=3}=beds??{};
  const wear=beds?(k,h)=>{const x=X(k%nx),y=Y((k/nx)|0),u=(h+x*dip[0]+y*dip[1]+(fbm(x*.02,y*.02,2,seed+7)-.5)*fold)/thick,i=Math.floor(u),t=u-i,lie=smooth(fbm(x*.045+i*3.1,y*.045,2,seed+9),.34,.56);
    return lerp(soft,lerp(soft,hard,lie),smooth(t,.42,.56)*(1-smooth(t,.92,1)));}:()=>1;
  // A binary heap floods every hollow to its rim, so that all water finds a way off the map.
  const heap=[];const up=v=>{let i=heap.push(v)-1;while(i){const p=(i-1)>>1;if(fill[heap[p]]<=fill[v])break;heap[i]=heap[p];i=p;}heap[i]=v;};
  const pop=()=>{const top=heap[0],v=heap.pop();if(heap.length){let i=0;for(;;){let c=i*2+1;if(c>=heap.length)break;if(c+1<heap.length&&fill[heap[c+1]]<fill[heap[c]])c++;if(fill[heap[c]]>=fill[v])break;heap[i]=heap[c];i=c;}heap[i]=v;}return top;};
  const done=new Uint8Array(n);
  for(let step=0;step<steps;step++){
    done.fill(0);heap.length=0;let count=0;
    for(let k=0;k<n;k++){const i=k%nx,j=(k/nx)|0;if(!i||!j||i===nx-1||j===ny-1){fill[k]=z[k];down[k]=-1;run[k]=cell;done[k]=1;up(k);}}
    while(heap.length){const k=pop();order[count++]=k;const i=k%nx,j=(k/nx)|0;
      for(const [d,l] of near){const q=k+d,a=q%nx,b=(q/nx)|0;if(q<0||q>=n||Math.abs(a-i)>1||Math.abs(b-j)>1||done[q])continue;done[q]=1;fill[q]=Math.max(z[q],fill[k]+1e-4);down[q]=k;run[q]=l*cell;up(q);}}
    // Prefer the steepest way down over the one the flood came by.
    for(let k=0;k<n;k++){if(down[k]<0)continue;let best=(fill[k]-fill[down[k]])/run[k];for(const [d,l] of near){const q=k+d;if(q<0||q>=n)continue;const s=(fill[k]-fill[q])/(l*cell);if(s>best+1e-9){best=s;down[k]=q;run[k]=l*cell;}}}
    const flow=Float64Array.from(rain);for(let c=count-1;c>0;c--){const k=order[c];if(down[k]>=0)flow[down[k]]+=flow[k];}
    for(let c=0;c<count;c++){const k=order[c],q=down[k];if(q<0||!free[k])continue;
      const area=flow[k]*cell*cell/Math.max(cell,4),s=(z[k]-z[q])/run[k];if(s<=0)continue;
      const cut=force*.055*Math.max(0,Math.sqrt(area)-Math.sqrt(least))*s*wear(k,z[k])*free[k];
      z[k]=Math.max(start[k]-deep*free[k],z[k]-Math.min(cut,(z[k]-z[q])*.8));}
    if(spread){const src=Float64Array.from(z);for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const k=j*nx+i;if(!free[k])continue;
      const m=(src[k-1]+src[k+1]+src[k-nx]+src[k+nx])/4,e=m-src[k],hardness=beds?wear(k,src[k]):1;z[k]+=e*Math.min(.9,spread*.2)*free[k]*(.12+.88*hardness);}}
  }
  return z;
}

/** Bare granite come up through the hill (Bukhansan, Seoraksan): a back that is round from afar and, near, sheets of stone
 * peeled off one from another. {at, r:[along,across], yaw, rise, sheets: how many edges, lift: height of an edge, flat: 0..1 how broad the crown is} */
export function dome({at:[cx,cy],r:[a,b],yaw=0,rise,sheets=4,lift=1.6,flat=.35,cracks=.5,seed=1,keep=.6,lean=[0,0]}){
  const w=yaw*Math.PI/180,c=Math.cos(w),s=Math.sin(w),low=Math.min(a,b);
  const form=(x,y,z,o={})=>{
    const dx=x-cx,dy=y-cy,u=(dx*c+dy*s)/a,v=(-dx*s+dy*c)/b,ang=Math.atan2(v,u);if(Math.hypot(u,v)>1.4)return z;
    const d=Math.hypot(u,v)*(1+.55*(fbm(Math.cos(ang)*1.1+seed,Math.sin(ang)*1.1,2,seed+1)-.5)+.5*(fbm(x*.06,y*.06,2,seed+2)-.5));if(d>=1.02)return z;
    // Each sheet ends in an edge that wanders over the back: a step out, then bare stone running on smoothly to the next.
    const t=(1-d)*sheets+(fbm(x*.055,y*.055,2,seed+5)-.5)*1.9,i=Math.floor(t),here=smooth(fbm(x*.05+i*5,y*.05,2,seed+9),.26,.42),e=(smooth(t-i,0,.10)-(t-i))*here;
    const q=clamp(d-e*lift/low*1.5),back=Math.pow(clamp(1-q*q),.5+.5*(1-flat)),bare=smooth(o.way??9,keep,keep+3);
    // Master joints: long straight cracks that go right down through every sheet.
    const m=(u*a*.94+v*b*.34)/(low*.52)+seed*.37,k=Math.abs(m-Math.round(m))*low*.52,wide=.5+.9*hash(Math.round(m),3,seed),crack=hash(Math.round(m),7,seed)<cracks?(1-smooth(k,wide*.5,wide+.9))*Math.min(3.2,rise*.24)*smooth(back,.05,.4):0;
    return Math.max(z,lerp(z,z+rise*back+e*lift*.5*smooth(d,1,.8)+(dx*lean[0]+dy*lean[1])*back-crack,bare));
  };
  /** 0..1: how much of a place is bare rock of this dome, for kit.paint. */
  form.bare=(x,y)=>{const dx=x-cx,dy=y-cy;return 1-smooth(Math.hypot((dx*c+dy*s)/a,(-dx*s+dy*c)/b)+(fbm(x*.12,y*.12,3,seed+11)-.5)*.5,.72,.96);};
  return form;
}
/** What a gully has carried out and let fall at its mouth: a cone. `to`: bearing it opens to, degrees from east, clockwise. */
export function fan({at:[cx,cy],r,rise,to=90,open=150,seed=1,ribs=.35}){
  const a0=to*Math.PI/180,half=open*Math.PI/360;
  return (x,y,z,o={})=>{const dx=x-cx,dy=y-cy,d=Math.hypot(dx,dy);if(d>r)return z;
    let a=Math.atan2(dy,dx)-a0;a=Math.atan2(Math.sin(a),Math.cos(a));const side=1-smooth(Math.abs(a),half*.6,half),t=1-d/r;
    return z+rise*t**1.25*lerp(1-smooth(d,0,r*.25),1,side)*smooth(o.way??9,.2,2.4)*(1+ribs*(ridged(a*2.6+cx,d*.05,2,seed)-.5)*smooth(d,1,5));};
}
/** Stone that water has laid down over a slope (유석): swollen lobes one below another, each with a lip that hangs a little, a dry foot before it.
 * line: [x,y,half width] from the source down; rise: how much it adds at the top; lobe: height of one swelling. */
export function flowstone({line,rise=2.4,lobe=1.1,spread=1.5,seed=1,keep=.2}){
  const l=curve(line,.8);
  return (x,y,z,o={})=>{const q=nearest(l,x,y),t=q.m/q.total,wide=q.row[2]*(1+spread*t*t);if(q.d>wide*1.3+1||q.m<=0&&q.d>wide)return z;
    const e=q.d/wide+(fbm(x*.22,y*.22,2,seed)-.5)*.5,body=1-smooth(e,.35,1),end=1-smooth(t+(fbm(x*.3,y*.3,2,seed+3)-.5)*.3,.72,1);if(body*end<=0)return z;
    const u=(q.m*.42+e*e*1.6+(fbm(x*.16,y*.16,2,seed+5)-.5)*2.4)/lobe,f=u-Math.floor(u),swell=Math.sqrt(Math.max(0,1-(1-f)**2))-.62;
    return z+smooth(o.way??9,keep,keep+1.6)*body*end*(rise*(1-t*.75)+swell*-lobe*.75+(ridged(e*4+t*2,t*3,2,seed+7)-.5)*.35);};
}
/** Clefts the sea or a stream has opened along the joints of a rock floor: long, sheer sided, some with water in them.
 * yaw: the way they run. gap: metres between them. half: half width. deep: depth. cross: share of a second set across them. where(x,y,z): 0..1. */
export function clefts({yaw=0,gap=9,half=.9,deep=2.6,cross=.4,seed=1,where=()=>1,floor=-Infinity,keep=.4}={}){
  const w=yaw*Math.PI/180,c=Math.cos(w),s=Math.sin(w);
  const cut=(u,v,g,q)=>{const j=Math.round(v/g);let best=0;for(const k of [j-1,j,j+1]){if(hash(k,1,seed+q)<.18)continue;const m=k*g+(hash(k,2,seed+q)-.5)*g*.7+(fbm(u*.05,k*3.3,2,seed+q)-.5)*5,wide=half*(.45+1.3*hash(k,3,seed+q))*(.35+1.1*smooth(noise(u*.07+k*9,k*1.7,seed+q),.28,.62));best=Math.max(best,(1-smooth(Math.abs(v-m),wide*.75,wide+.7))*smooth(wide,half*.25,half*.6)*(.5+.5*hash(k,4,seed+q)));}return best;};
  return (x,y,z,o={})=>{const q=where(x,y,z);if(q<=0)return z;const u=x*c+y*s,v=-x*s+y*c,k=Math.max(cut(u,v,gap,0),cross?cut(v,u,gap/cross**.5*1.3,50)*.8:0)*q*smooth(o.way??9,keep,keep+1.2);
    return Math.min(z,Math.max(floor,z-deep*k));};
}

function skin(id,parts,more={}){
  const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];
  for(const {points} of parts)for(let i=0;i<points.length;i++){lo[i%3]=Math.min(lo[i%3],points[i]/100);hi[i%3]=Math.max(hi[i%3],points[i]/100);}
  return {version:1,id,step:.5,embed:true,ops:[],domain:[lo.map(v=>r2(v-1)),hi.map(v=>r2(v+1))],base:{shape:'skin',center:lo.map((v,i)=>r2((v+hi[i])/2)),half:hi.map((v,i)=>r2((v-lo[i])/2)),parts},...more};
}
const bundle=(id,parts,more)=>{const out=[];for(let i=0;i<parts.length;i+=400)out.push(skin(id+(i?'-'+i/400:''),parts.slice(i,i+400),more));return out;};

/** Basalt that cooled into posts (Hantangang, Jusangjeolli): prisms side by side, each broken off at its own height, in steps that follow
 * their neighbours. box, where(x,y): 0..1, top(x,y): height the flow once had there, size: width of a post, broken: how unevenly they have gone,
 * step: thickness of one drum, tilt:[east,south] metres per metre they lean, clear(x,y): false where no post may stand. */
export function columns(id,height,{box:[x0,y0,x1,y1],where=()=>1,top,size=1.5,broken=.55,step=.9,least=.5,tilt=[0,0],clear=()=>true,seed=seedOf(id)%9973,material,limit=420}){
  const parts=[],dy=size*.866;
  for(let j=0;y0+j*dy<=y1;j++)for(let i=0;x0+(i+(j&1)/2)*size<=x1;i++){
    const x=x0+(i+(j&1)/2)*size+(hash(i,j,seed)-.5)*size*.16,y=y0+j*dy+(hash(i,j,seed+1)-.5)*size*.16,w=where(x,y);
    if(!(w>.5)||!clear(x,y))continue;
    const g=[0,1,2,3,4,5].map(q=>height(x+Math.cos(q*1.0472)*size*.5,y+Math.sin(q*1.0472)*size*.5)),low=Math.min(...g),t=top(x,y),lost=broken*4.4*Math.max(0,fbm(x*.12,y*.12,3,seed+5)-.40+(1-smooth(w,.5,.9))*.34)+(hash(i,j,seed+2)-.5)*.7*broken;
    const h=(Math.round((t-lost*step*2.2)/step)+(hash(i,j,seed+3)-.5)*.22)*step;if(h-low<least)continue;
    const turn=hash(i,j,seed+4)*.18,r=size*.553,foot=low-.9,rows=[];
    for(let q=0;q<6;q++){const a=q*1.0472+.5236+turn,k=r*(.95+.10*hash(i*7+q,j,seed+6)),px=Math.cos(a)*k,py=Math.sin(a)*k,put=(m,z)=>rows.push(cm(x+px*m+tilt[0]*(z-low)),cm(y+py*m+tilt[1]*(z-low)),cm(z));
      put(1,foot);put(1,h-.12);put(.90,h);rows.push(cm(x+tilt[0]*(h-low)),cm(y+tilt[1]*(h-low)),cm(h+.01));rows.push(cm(x),cm(y),cm(foot));}
    parts.push({ring:5,count:6,wrap:true,points:rows,show:h-low});
  }
  parts.sort((a,b)=>b.show-a.show);
  return bundle(id,parts.slice(0,limit).map(({show,...p})=>p),material?{visualMaterial:material}:{});
}

/** One rounded core of granite. at, r: half width, long: how much longer than wide, tall: height / width, sit: metres in the ground, lean. */
export function corestone([x,y,z],r,{long=1.25,tall=.8,yaw=0,sit=.25,seed=1,worn=1,ring=6,count=9,split=0,tip=0}={}){
  const c=Math.cos(yaw),s=Math.sin(yaw),points=[],H=r*tall*2,base=z-r*sit*2;
  for(let q=0;q<count;q++){const a=q/count*6.2832,ca=Math.cos(a),sa=Math.sin(a),p=2/lerp(2.9,2.15,worn);
    for(let k=0;k<ring;k++){
      const t=k/(ring-1),lat=(t-.5)*Math.PI*.97,out=Math.pow(Math.max(0,Math.cos(lat)),lerp(.46,.92,worn)),up=(Math.sin(lat)+1)/2;
      const n=.86+.30*noise(ca*1.7+seed*3.7,sa*1.7+up*2.6,seed)+(noise(ca*4+seed,sa*4+up*5,seed+3)-.5)*.10;
      let u=Math.sign(ca)*Math.abs(ca)**p*long*r*out*n,v=Math.sign(sa)*Math.abs(sa)**p*r*out*n;if(split&&u*split<.06*r)u=split*.06*r+(noise(v*2,up*4,seed)-.5)*.05*r;
      const zz=base+H*up*(.93+.14*noise(ca+seed,sa,seed+7))+tip*u;points.push(cm(x+u*c-v*s),cm(y+u*s+v*c),cm(zz));}
  }
  // Rings close through the middle of the foot and of the crown.
  const crown=[0,1,2].map(n=>{let v=0;for(let q=0;q<count;q++)v+=points[(q*ring+ring-2)*3+n];return Math.round(v/count);});
  const out=[];for(let q=0;q<count;q++){const o=q*ring*3;for(let k=1;k<ring-1;k++)out.push(points[o+k*3],points[o+k*3+1],points[o+k*3+2]);
    out.push(crown[0],crown[1],crown[2]+cm(H*.008),crown[0],crown[1],cm(base));}
  return {ring:ring,count,wrap:true,points:out};
}
/** Granite that rotted where it stood and let its cores stay: single stones, stones on stones, stones that have split.
 * rows: [x,y,r,{on: metres above the ground, long, tall, yaw (degrees), split:true, tip}] by hand, or {box,where,count,size:[a,b],pile} by the hundred. clear(x,y,r): may it lie here. */
export function corestones(id,height,{rows=[],box,where=()=>1,count=0,size=[.7,2.6],pile=.35,apart=.82,clear=()=>true,seed=seedOf(id)%9973,material}={}){
  const parts=[],lie=[];
  const add=(x,y,r,o={},i=parts.length)=>{const foot=o.on===undefined?Math.min(...[0,1.57,3.14,4.71].map(a=>height(x+Math.cos(a)*r*.6,y+Math.sin(a)*r*.6))):height(x,y)+o.on,shape={long:1.05+.55*hash(i,11,seed),tall:.62+.34*hash(i,12,seed),yaw:hash(i,13,seed)*6.283,tip:(hash(i,14,seed)-.5)*.16,seed:seed+i*7,sit:o.on===undefined?.26:.04,worn:.55+.45*hash(i,15,seed),...o,...(o.yaw!==undefined&&{yaw:o.yaw*Math.PI/180})},
      {split,on,...rest}=shape,fine=r>1.2?{ring:Math.min(15,Math.round(5+r*3.2)),count:Math.min(24,Math.round(8+r*5))}:r>.9?{ring:8,count:12}:{};
    if(split){const gap=(split===true?.28:split)*(1+r*.12),c=Math.cos(rest.yaw),s=Math.sin(rest.yaw);for(const q of [-1,1])parts.push(corestone([x+c*gap*q*.5,y+s*gap*q*.5,foot],r,{...fine,...rest,split:q,tip:rest.tip+q*.05}));}
    else parts.push(corestone([x,y,foot],r,{...fine,...rest}));
    lie.push([x,y,r,foot,rest.tall]);};
  rows.forEach(([x,y,r,o],i)=>{if(o?.on===undefined&&!clear(x,y,r*.7))return;add(x,y,r,o,i);});
  if(box)for(let i=0,made=0;i<count*30&&made<count;i++){
    const x=lerp(box[0],box[2],hash(i,1,seed)),y=lerp(box[1],box[3],hash(i,2,seed)),r=lerp(...size,hash(i,3,seed)**2.4);
    if(hash(i,4,seed)>where(x,y)||!clear(x,y,r))continue;
    const under=lie.filter(p=>Math.hypot(p[0]-x,p[1]-y)<(p[2]+r)*apart);
    if(under.length){const b=under[0];if(under.length>1||hash(i,5,seed)>pile||b[2]<r*1.15||Math.hypot(b[0]-x,b[1]-y)>b[2]*.35)continue;add(x,y,r*.8,{on:b[3]+b[2]*b[4]*1.42-height(x,y)},1000+i);}
    else add(x,y,r,{},1000+i);
    made++;
  }
  return bundle(id,parts,material?{visualMaterial:material}:{});
}

/** One lattice with an upper and a lower face. solid(x,y) -> [under, over] or null. */
function lattice([x0,y0,x1,y1],cell,seed,solid){
  const width=Math.max(4,Math.ceil((x1-x0)/cell)),h=Math.max(4,Math.ceil((y1-y0)/cell)),part={seed,grid:{origin:[r2(x0),r2(y0)],cell,width,height:h},under:[],over:[]},rows=[];
  for(let j=0;j<=h;j++)for(let i=0;i<=width;i++)rows.push(i&&j&&i<width&&j<h?solid(...vertexOf(part,i,j)):null);
  rows.forEach((row,k)=>{if(row&&row[1]>row[0]+.01){part.under.push(r2(row[0]));part.over.push(r2(row[1]));return;}
    let z=0,c=0;for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]]){const x=k%(width+1)+a,y=((k/(width+1))|0)+b,q=x<0||y<0||x>width||y>h?null:rows[y*(width+1)+x];if(q&&q[1]>q[0]+.01){z+=q[0]*.45+q[1]*.55;c++;}}
    const v=c?z/c:0;part.under.push(r2(v+.12));part.over.push(r2(v-.12));});
  return part;
}
function shell(id,parts,more){
  const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];
  for(const {grid:{origin:[x,y],cell,width,height},under,over} of parts){lo[0]=Math.min(lo[0],x);lo[1]=Math.min(lo[1],y);hi[0]=Math.max(hi[0],x+width*cell);hi[1]=Math.max(hi[1],y+height*cell);for(const v of under)lo[2]=Math.min(lo[2],v);for(const v of over)hi[2]=Math.max(hi[2],v);}
  return {version:1,id,step:parts[0].grid.cell,embed:true,ops:[],domain:[lo.map(v=>r2(v-1)),hi.map(v=>r2(v+1))],base:{shape:'shell',center:lo.map((v,i)=>r2((v+hi[i])/2)),half:hi.map((v,i)=>r2((v-lo[i])/2)),parts},...more};
}
/** Rock left standing over a hole: a sea arch, a natural bridge, a slab that fell across a cleft.
 * line: [x,y,top,half width] from one root to the other; opening: height of the hole at its middle, measured from `floor`; from,to: 0..1 along the line
 * between which it is open; walk: true keeps its back level across, to walk on. */
export function arch(id,height,{line,floor,opening=5,from=.24,to=.76,skew=0,walk=false,rough=.9,cell=.6,guard=()=>-Infinity,seed=seedOf(id)%9973,material}){
  const l=curve(line,.6),pad=2.4+Math.max(...l.map(p=>p[3])),xs=l.map(p=>p[0]),ys=l.map(p=>p[1]);
  return shell(id,[lattice([Math.min(...xs)-pad,Math.min(...ys)-pad,Math.max(...xs)+pad,Math.max(...ys)+pad],cell,seed,(x,y)=>{
    const q=nearest(l,x,y),t=q.m/q.total,end=Math.min(q.m,q.total-q.m),side=Math.sign(q.side)*q.d,wide=q.row[3]*(1+.5*(Math.abs(t*2-1)**2.2))+(fbm(x*.35,y*.35,3,seed)-.5)*rough*2.2,d=wide-q.d;if(d<=0)return null;
    const ground=height(x,y),e=smooth(d,0,1.1),bed=(noise(t*7,side*.3+4,seed+3)-.5)*rough,top=q.row[2]-(walk?.25*(1-e):(1-e)*1.1+rough*.9*(1-fbm(x*.28,y*.28,2,seed+5)))+(walk?0:bed*.6);
    const u=((t-from)/(to-from)*2-1)+skew*side*.12;let low=ground-1.2;
    if(Math.abs(u)<1){const hole=floor+opening*Math.sqrt(Math.max(0,1-Math.abs(u)**2.5))*(1+.10*bed)+(ridged(x*.4,y*.4,2,seed+7)-.5)*rough*.6+Math.max(0,.9-d)*.5;low=Math.max(low,hole,guard(x,y));}
    if(end<=0)return [ground-1.2,Math.max(ground+.2,top-1.5*(1-e))];
    return top-low>.35?[low,top]:null;
  })],{...(material&&{visualMaterial:material})});
}
/** A brow of rock let out over a ledge at the foot of a cliff: shade, a dry floor, somewhere people have slept.
 * line: [x,y] along the back wall, the cliff to the left of travel; out: how far it reaches; clear: height under the lip; rise: how much
 * lower the roof is at the back; thick. floor(x,y): the ledge. */
export function shelter(id,height,{line,out=4.2,back=2.4,clear=3.4,rise=1.3,thick=2.6,floor,cell=.55,rough=.8,guard=()=>-Infinity,seed=seedOf(id)%9973,material}){
  const l=curve(line,.6),pad=out+back+1.5,xs=l.map(p=>p[0]),ys=l.map(p=>p[1]);
  return shell(id,[lattice([Math.min(...xs)-pad,Math.min(...ys)-pad,Math.max(...xs)+pad,Math.max(...ys)+pad],cell,seed,(x,y)=>{
    const q=nearest(l,x,y),[dx,dy]=q.dir,n=Math.hypot(dx,dy)||1,s=-((x-q.row[0])*dy-(y-q.row[1])*dx)/n,end=Math.min(q.m,q.total-q.m),over=Math.sqrt(Math.max(0,q.d*q.d-s*s));
    const reach=out*(.55+.45*smooth(end,0,3.2))*(1+.45*(fbm(q.m*.16+seed,3.1,2,seed)-.5)*2)+(fbm(x*.6,y*.6,2,seed+3)-.5)*rough;if(s>reach||s<-back||over>.7)return null;
    const base=floor?floor(q.row[0]+dy/n*-1.4,q.row[1]+dx/n*1.4):height(q.row[0]-dy/n*1.4,q.row[1]+dx/n*1.4),t=clamp(s/Math.max(.1,reach)),edge=smooth(reach-s,0,.9)*smooth(end,-.2,1.6);
    const under=Math.max(guard(x,y),base+clear-rise*(1-t)**1.6-(ridged(x*.33,y*.33,2,seed+5)-.45)*rough*.7+(1-edge)*.5),top=base+clear+thick*(.55+.45*edge)-t*.7+(fbm(x*.3,y*.3,3,seed+7)-.5)*rough*1.4;
    return s<-.1?[Math.min(under,height(x,y)-.6),Math.max(top,height(x,y)-.3)]:[under,Math.max(top,under+.5)];
  })],{...(material&&{visualMaterial:material})});
}
