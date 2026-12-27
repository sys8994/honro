// Forms between a hill and a stone: what a slope of several metres does when
// it is rock. Pure functions of place, usable from every map script. Nothing
// here changes a map that does not ask for it. See README.ko.md.
//
// Each form takes `height(x,y)`, the ground as it was, and gives back
// (x,y,z) -> z. `where(x,y)` is 0..1, how much of the form shows there.
import {clamp,lerp,round,smooth,hash,fbm,curve,nearest} from '../act2-kit/form.mjs';
import {shellVertex as vertexOf} from '../../../src/cte/terrain-sculpt.mjs';

const always=()=>1,taps=[[0,0],[.27,.12],[-.12,.27],[-.27,-.12],[.12,-.27]];

/** Two sets of joints cut rock into blocks. (x,y) -> {id,center,edge,u,v,master}.
 * yaw: the way the long joints run, degrees clockwise from east. size: [along, across] metres.
 * skew: how far the second set leans from square. merge: how many blocks are two grown together. */
export function joints({yaw=0,size:[long,deep]=[4.6,3.2],seed=1,vary=.5,bend=1.1,skew=14,merge=.28,master=.22}={}){
  const a=yaw*Math.PI/180,c=Math.cos(a),s=Math.sin(a),k=Math.tan(skew*Math.PI/180);
  const row=j=>(j+(hash(j,3,seed+5)-.5)*vary)*deep,shift=j=>hash(j,9,seed+7)*long;
  const col=(i,j)=>(i+(hash(i,j,seed)-.5)*vary)*long+shift(j),gone=(i,j)=>hash(i,j,seed+13)<merge&&hash(i-1,j,seed+13)>=merge;
  const uv=(x,y)=>{const p=x+(fbm(x*.07,y*.07,2,seed+21)-.5)*2*bend,q=y+(fbm(x*.07+9,y*.07,2,seed+23)-.5)*2*bend,v=-p*s+q*c;return [p*c+q*s+v*k,v];};
  return Object.assign((x,y)=>{
    const [u,v]=uv(x,y);
    let j=Math.floor(v/deep);if(v<row(j))j--;else if(v>=row(j+1))j++;
    let i=Math.floor((u-shift(j))/long);if(u<col(i,j))i--;else if(u>=col(i+1,j))i++;
    // A joint that never opened: the block runs on to the next.
    let i1=i+1;if(gone(i,j))i--;else if(gone(i1,j))i1++;
    const u0=col(i,j),u1=col(i1,j),v0=row(j),v1=row(j+1),mu=(u0+u1)/2-u,mv=(v0+v1)/2-v,du=mu-mv*k;
    const side=Math.min(u-u0,u1-u),cut=u-u0<u1-u?i:i1;
    return {id:hash(i,j,seed+31),pick:n=>hash(i+n*17,j,seed+37+n),center:[x+du*c-mv*s,y+du*s+mv*c],edge:Math.min(side,v-v0,v1-v),side,back:v-v0,front:v1-v,u:-mu,v:-mv,half:[(u1-u0)/2,(v1-v0)/2],across:[-s,c],master:hash(cut,Math.floor(j/3),seed+41)<master,box:[u0,u1,v0,v1]};
  },{uv});
}

/** Rock that has come away along its joints. Every block has one top; between
 * tops there is a sheer step, so a slope turns into faces, ledges and clefts.
 * rise: thickness of a bed. dip: how the beds lean, metres per metre along x and y.
 * settle: how unevenly the blocks have sunk, in beds. cleft: depth of the master joints. */
export function blockwork(height,{where=always,rise=1.6,dip=[0,0],settle=.35,tilt=.05,cleft=0,open=.75,strength=1,soft=1,...of}={}){
  const cut=joints(of),memo=new Map();
  const top=(x,y)=>{
    const b=cut(x,y),[cx,cy]=b.center;let h=memo.get(b.id);
    if(h===undefined){const f=(height(cx,cy)+cx*dip[0]+cy*dip[1])/rise+(b.pick(1)-.5)*2*settle;memo.set(b.id,h=Math.round(f)*rise+(b.pick(2)-.5)*.22*rise);}
    let z=h-x*dip[0]-y*dip[1]+tilt*(b.u*(b.pick(3)-.5)+b.v*(b.pick(4)-.5))*2;
    if(cleft&&b.master)z-=cleft*(1-smooth(b.side,open*.35,open*1.25));
    return z;
  };
  return (x,y,z)=>{
    const w=clamp(where(x,y))*strength;if(w<=.004)return z;
    let sum=0;for(const [a,b] of taps)sum+=top(x+a*soft,y+b*soft);
    return lerp(z,sum/taps.length,w);
  };
}
/** Sheet joints: broad, almost level slabs that go down to water a knee's height at a time. */
export const slabs=(height,o={})=>blockwork(height,{rise:.46,size:[6.4,3.6],settle:.22,tilt:.025,merge:.4,vary:.6,...o});

/** Pans that water has built: rims following the slope, level floors behind them. */
export function rimstone(height,{where=always,rise=.55,wander=.8,reach=.075,lip=.10,face=.30,seed=1,strength=1}={}){
  return (x,y,z)=>{
    const w=clamp(where(x,y))*strength;if(w<=.004)return z;
    const n=(fbm(x*reach,y*reach,3,seed+3)-.5)*2*wander+(fbm(x*.31,y*.31,2,seed+5)-.5)*.35*rise,f=(height(x,y)+n)/rise,k=Math.floor(f),t=f-k;
    // Just above a drop the rim stands a hand higher than the floor it holds.
    const pan=(k+smooth(t,1-face,1))*rise+lip*(1-smooth(t,.03,.30))-n*.25;
    return lerp(z,pan,w);
  };
}

/** Ground held up by a wall: level (or falling along the line) behind it, sheer in front.
 * line: [x,y,top] rows; the side to the left of travel (y runs down) is the high one.
 * back: how far the made ground reaches. gaps: [[from,to]...] metres along where no wall stands. */
export function embank(line,{back=6,front=1.1,ease=3,gaps=[],foot}={}){
  const l=curve(line,.6);
  return (x,y,z)=>{
    const q=nearest(l,x,y);if(q.d>back+ease+1)return z;
    const [dx,dy]=q.dir,n=Math.hypot(dx,dy)||1,s=((x-q.row[0])*dy-(y-q.row[1])*dx)/n,over=Math.sqrt(Math.max(0,q.d*q.d-s*s));
    const end=1-smooth(over,.1,1.6),shut=gaps.reduce((k,[a,b])=>Math.min(k,Math.max(smooth(q.m,a+.5,a-.5),smooth(q.m,b-.5,b+.5))),1),w=end*shut;if(w<=0)return z;
    if(s>=0)return lerp(z,q.row[2],w*(1-smooth(s,back,back+ease)));
    const low=foot===undefined?z:typeof foot==='function'?foot(x,y,z):foot;
    return s>-front?lerp(z,Math.min(z,low),w):z;
  };
}

/** A strip of made ground and the fieldstone that holds it, for an act2-kit chapter. rows: [x,y] of each four-metre
 * length from west to east, front to the south; y on .8 n + .4 keeps the edge of the ground under the capstones.
 * tall: 1.2 or 2.4. steps: which lengths are a stair. where(x,y): 0..1, for ways that go through. miss: lengths left out, where the bank has gone. */
export function terrace(k,id,rows,{top,tall=1.2,back=5,ease=3,front=1.8,steps=[],miss=[],where=always,part='bank'}={}){
  const low=tall<2,rowAt=x=>rows.reduce((a,b)=>Math.abs(b[0]-x)<Math.abs(a[0]-x)?b:a),x0=rows[0][0]-2,x1=rows.at(-1)[0]+2;
  k.touch((x,y,z,c)=>{
    const s=rowAt(x)[1]-.35-y,w=smooth(x,x0-1.6,x0-.2)*(1-smooth(x,x1+.2,x1+1.6))*where(x,y,c);if(w<=0||s>back+ease||s<-front-1.6)return z;
    if(s>=0)return lerp(z,top,w*(1-smooth(s,back,back+ease)));
    return lerp(z,Math.min(z,top-tall),w*(1-smooth(-s,front,front+1.6)));
  });
  rows.forEach(([x,y],i)=>{if(miss.includes(i))return;const stair=steps.includes(i);
    k.work(`${id}-${i}`,[x,y+(stair?low?.8:1.95:0)],round(top-tall),{stone:[stair?`land-field-steps${low?'-low':''}`:`land-field-bank${low?'-low':''}${i%2?'-b':''}`]},{face:[x,y+30],floor:true,part});});
  return k;
}

/** Yard walls and field dykes, four metres each: rows of [x,y,yaw,kind] ('', '-b' low, '-gap' fallen). They stand
 * on the ground as it lies (their feet go .7 down), so call this once every form is in. */
export function dykes(k,id,rows,{part='dyke'}={}){
  rows.forEach(([x,y,yaw,kind=''],i)=>k.prop(`${id}-${i}`,'land-field-dyke'+kind,[x,y],{yaw,pad:false,airborne:true,z:round(k.ground(x,y)+.06),part}));
  return k;
}

/** How rocky a place shows itself after blockwork: 0 turf .. 1 bare. Edges and faces are bare, the middle of a wide top keeps soil. */
export function bareness({sod=1.25,...of}={}){
  const cut=joints(of);
  return (x,y)=>{const b=cut(x,y);return clamp(1-smooth(b.edge,sod*.45,sod)*(.35+.9*b.pick(5)));};
}

/** One broad stone set by hand: {at:[x,y],half:[a,b],yaw,top}. Its top is level at `top`; the rim is worn round. */
export function slabStone(height,{at:[cx,cy],half:[a,b],yaw=0,top,seed=7,cell=.3,sink=.9}){
  const w=yaw*Math.PI/180,c=Math.cos(w),s=Math.sin(w),r=Math.hypot(a,b)+cell*2,n=Math.ceil(2*r/cell),part={seed,grid:{origin:[+(cx-r).toFixed(2),+(cy-r).toFixed(2)],cell,width:n,height:n},under:[],over:[]};
  for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
    const [x,y]=vertexOf(part,i,j),u=(x-cx)*c+(y-cy)*s,v=-(x-cx)*s+(y-cy)*c,q=(Math.abs(u/a)**2.7+Math.abs(v/b)**2.7)**(1/2.7)+(fbm(x*.35,y*.35,2,seed)-.5)*.14,foot=height(x,y)-sink,solid=q<1&&i&&j&&i<n&&j<n;
    part.under.push(+foot.toFixed(2));part.over.push(+(solid?Math.max(foot+.4,top-.5*smooth(q,.74,1)):foot-offcut(top-foot,(1-Math.max(q,1.02))*Math.min(a,b),cell)).toFixed(2));
  }
  return part;
}

/** The same joints as stone one can climb on: every block that stands clear of
 * the slope becomes a body with a level top and sheer sides, flush with the hill
 * behind it. The height field under it stays what it was. Returns terrain bodies.
 * from(x,y): does a block stand with its middle here. where(x,y): may stone lie here; a block ends where it may not,
 * so a path runs between cut faces.
 * bed: thickness the tops keep to. stand: [least, most] metres a block shows. gap: width of an open joint. proud: metres every top is raised.
 * miss: share of blocks that have already gone down. round: radius the corners have worn to. shelf: share of tall blocks with a step in front. extra: parts of slabStone that share the body. taper: how far a block leans in towards its top. */
export function stacks(id,height,{box,from=always,where=always,proud=0,share=.45,round=.9,shelf=.55,bed=1.1,dip=[0,0],settle=.3,stand=[.55,4.5],back=.7,gap=.16,miss=.12,cell=.5,taper=.07,tilt=.05,limit=120,material,zone,profile,extra=[],...of}={}){
  const cut=joints(of),seen=new Map(),pitch=Math.min(...(of.size??[4.6,3.2]))*.3;
  for(let y=box[1];y<box[3];y+=pitch)for(let x=box[0];x<box[2];x+=pitch){
    const b=cut(x,y),row=seen.get(b.id)??{b,at:[]};row.at.push([x,y]);seen.set(b.id,row);
  }
  const parts=[];
  for(const {b,at} of seen.values()){
    if(at.length<3||b.pick(6)<miss||!(from(...b.center)>=.5))continue;
    const open=at.filter(([x,y])=>where(x,y)>=.5);if(open.length<at.length*share){if(process.env.LANDFORM==='2')console.log('shut',id,...b.center.map(v=>v.toFixed(0)),open.length,at.length);continue;}
    const levels=open.map(([x,y])=>height(x,y)).sort((p,q)=>p-q),low=levels[0],high=levels[Math.min(levels.length-1,Math.floor(levels.length*back))],[cx,cy]=b.center;
    const plane=(Math.round((high+cx*dip[0]+cy*dip[1])/bed+(b.pick(1)-.5)*2*settle)+(b.pick(2)-.5)*.2)*bed-cx*dip[0]-cy*dip[1]+proud,top=Math.min(plane,low+stand[1]);
    if(top-low<stand[0]){if(process.env.LANDFORM==='2')console.log('low',id,cx.toFixed(0),cy.toFixed(0),(top-low).toFixed(2));continue;}
    const xs=at.map(p=>p[0]),ys=at.map(p=>p[1]),x0=Math.min(...xs)-pitch-cell*2,y0=Math.min(...ys)-pitch-cell*2,w=Math.ceil((Math.max(...xs)+pitch+cell*2-x0)/cell),h=Math.ceil((Math.max(...ys)+pitch+cell*2-y0)/cell);
    const seed=Math.floor(b.id*1e6),part={seed,grid:{origin:[+x0.toFixed(2),+y0.toFixed(2)],cell,width:w,height:h},under:[],over:[]};
    let solid=0;
    const fallen=top-low>bed*1.7&&b.pick(13)<shelf?[downhill(b,height),(b.pick(14)-.5)*.9,b.half[1]*(b.pick(15)*.7-.25),bed*(.6+b.pick(16)*(top-low>bed*3?1.5:.5))]:null;
    // One corner in three has broken away.
    const chip=b.pick(8)<.34?[b.pick(9)<.5?-1:1,b.pick(10)<.5?-1:1,.8+b.pick(11)*1.1]:null;
    for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
      const [x,y]=vertexOf(part,i,j),[pu,pv]=cut.uv(x,y),q={u:pu-(b.box[0]+b.box[1])/2,v:pv-(b.box[2]+b.box[3])/2},rim=!i||!j||i===w||j===h;
      // Weather takes the corners first.
      const s=b.half[0]-Math.abs(q.u),t=b.half[1]-Math.abs(q.v),R=Math.min(round*(.7+.6*b.pick(12)),b.half[0]*.8,b.half[1]*.8),near=s<R&&t<R?R-Math.hypot(R-s,R-t):Math.min(s,t);
      let e=near-gap+(fbm(x*.9,y*.9,2,seed%977)-.5)*.30;
      if(chip&&e>0)e=Math.min(e,cornerOf(q,b,chip));
      if(e>0&&where(x,y)<.5)e=-.3*cell;
      const ground=height(x,y),foot=Math.min(low,ground)-.9;
      if(rim||e<=0){part.under.push(+foot.toFixed(2));part.over.push(+(foot-offcut(top-foot,rim?-cell:e,cell)).toFixed(2));continue;}
      solid++;
      const worn=(1-smooth(e,0,1.35))**2*Math.min(.9,.26+taper*Math.max(0,top-low));
      // The outer part of a tall one has often gone down a bed.
      const shed=fallen&&smooth(fallen[0]*q.v+fallen[1]*q.u,fallen[2]-.18,fallen[2]+.18)*fallen[3],z=top-shed+tilt*2*(q.u*(b.pick(3)-.5)+q.v*(b.pick(4)-.5))-worn+(fbm(x*.55,y*.55,2,seed%991)-.5)*.16;
      part.under.push(+foot.toFixed(2));part.over.push(+Math.max(z,foot+.4).toFixed(2));
    }
    if(solid>5)parts.push({part,show:top-low});
  }
  parts.sort((p,q)=>q.show-p.show);if(process.env.LANDFORM)console.log(id,'blocks',parts.length,'of',seen.size,parts.slice(0,5).map(p=>p.show.toFixed(1)).join(' '));
  const kept=[...extra,...parts.slice(0,limit).map(p=>p.part)],bodies=[];
  for(let i=0,n=1;i<kept.length;i+=60,n++)bodies.push(bodyOf(`${id}-${n}`,kept.slice(i,i+60),{...(material&&{visualMaterial:material}),...(zone&&{environmentZone:zone}),...(profile&&{surfaceProfile:profile})}));
  return bodies;
}
/** A surface finer than the height field can hold (rimstone pans, a scoured bed), as one body lying on it:
 * surface(x,y) -> height, ground(x,y): what lies under it, where(x,y): 0..1, the body is there above .5 and thins out at its edge. */
export function crust(id,surface,ground,{box:[x0,y0,x1,y1],where,cell=.4,sink=.8,seed=3,material}={}){
  const w=Math.ceil((x1-x0)/cell),h=Math.ceil((y1-y0)/cell),part={seed,grid:{origin:[r2(x0),r2(y0)],cell,width:w,height:h},under:[],over:[]};
  for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
    const [x,y]=vertexOf(part,i,j),k=where(x,y),rim=!i||!j||i===w||j===h,g=ground(x,y),z=surface(x,y),foot=Math.min(g,z)-sink;
    part.under.push(r2(foot));part.over.push(r2(rim||k<=.5?foot-Math.max(.12,(.5-k)*1.6):lerp(Math.min(g-.12,z),z,smooth(k,.5,.8))));
    if(part.over.at(-1)>foot-.1&&part.over.at(-1)<foot+.12)part.over[part.over.length-1]=r2(foot+.12);
  }
  return bodyOf(id,[part],material?{visualMaterial:material}:{});
}
const downhill=(b,height)=>{const [x,y]=b.center,[dx,dy]=b.across;return height(x+dx*1.5,y+dy*1.5)<height(x-dx*1.5,y-dy*1.5)?1:-1;};
const cornerOf=(q,{half},[a,b,size])=>(half[0]+a*-q.u+half[1]+b*-q.v)*.72-size;
// A shell ends where its thickness runs out between two corners of its lattice: how far below nothing
// the outer one lies decides where, so the outline follows the joint and not the lattice.
const offcut=(tall,e,cell)=>Math.max(.12,Math.min(tall*3,tall*-e*2/cell));
// The same corner as terrain-sculpt.mjs gives a shell's lattice.
const r2=v=>Math.round(v*100)/100;
function bodyOf(id,parts,more){
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(const {grid:{origin:[x,y],cell,width,height},under,over} of parts){
    lo[0]=Math.min(lo[0],x);lo[1]=Math.min(lo[1],y);hi[0]=Math.max(hi[0],x+width*cell);hi[1]=Math.max(hi[1],y+height*cell);
    for(const v of over)lo[2]=Math.min(lo[2],v),hi[2]=Math.max(hi[2],v);for(const v of under)lo[2]=Math.min(lo[2],v);
  }
  return {version:1,id,step:parts[0].grid.cell,embed:true,ops:[],domain:[lo.map(v=>r2(v-1)),hi.map(v=>r2(v+1))],
    base:{shape:'shell',center:lo.map((v,i)=>r2((v+hi[i])/2)),half:hi.map((v,i)=>r2((v-lo[i])/2)),parts},...more};
}
