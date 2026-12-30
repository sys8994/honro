// What is drawn against what stops a body, chapter by chapter.
//   node tools/drawn-collision.mjs audit [from] [to]   props drawn solid beyond their collider, and the inn's departure
//   node tools/drawn-collision.mjs rims                 rewrites src/cte/drawn-rims.mjs from every chapter, then run
//   node tools/drawn-collision.mjs spots <dir> [from] [to]  walks every floor of the chapters and writes to <dir> what a walker
//                                                       still stands in, and where a lane is kept for a road; then
//   node tools/drawn-collision.mjs exits <dir> [from] [to]  ways out of ground the picture shuts in; `exits <dir> write` gathers them
//   node tools/drawn-collision.mjs spots <dir> write     gathers them into src/cte/drawn-spots.mjs and drawn-rims.mjs
// Movement asks the rims (src/cte/movement.mjs); shots and falling bodies keep the packet's own hulls.
import {writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {awayFrom,drawnScene,drawnSolids,readPacket,slice,solidPart} from './drawn-scene.mjs';
import {authoredPoints,createRims} from '../src/cte/rims.mjs';
import {createWorldCombat} from '../src/world3d-combat.mjs';
import {cteCampaignMap} from '../src/cte/campaign-placement.mjs';
import * as known from '../src/cte/drawn-rims.mjs';
import {drawnSpots} from '../src/cte/drawn-spots.mjs';
import {campaign} from '../src/cte/campaign-pilot.mjs';

// Side of a cell, and the height over the prop's foot in which a chest or a thigh meets it.
const CELL=.08,LOW=.3,HIGH=1.5,ODD=2048,WIDE=4096;
const cellOf=(x,y)=>(Math.floor(x/CELL)+ODD)*WIDE+Math.floor(y/CELL)+ODD;
const at=k=>[(Math.floor(k/WIDE)-ODD+.5)*CELL,(k%WIDE-ODD+.5)*CELL];
const round4=[[1,0],[-1,0],[0,1],[0,-1]];

// The cells a set of slices covers, closed outlines filled: key -> top of what is there.
function shadow(){
  const on=new Map(),put=(x,y,z)=>{const k=cellOf(x,y);if(!(on.get(k)>=z))on.set(k,z);};
  return {on,add(part){
    const top=Math.max(...part.map(p=>p[2]));
    for(let i=0;i<part.length;i++){
      const a=part[i],b=part[(i+1)%part.length],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/(CELL*.6)));
      for(let k=0;k<=n;k++)put(a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n,top);
    }
    const xs=part.map(p=>p[0]),ys=part.map(p=>p[1]);
    if(Math.max(...xs)-Math.min(...xs)>CELL*2&&Math.max(...ys)-Math.min(...ys)>CELL*2)
      for(let x=Math.min(...xs);x<=Math.max(...xs);x+=CELL)for(let y=Math.min(...ys);y<=Math.max(...ys);y+=CELL)if(!awayFrom(x,y,part))put(x,y,top);
  },fill(top=HIGH){
    if(!on.size)return on;
    let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
    for(const k of on.keys()){const x=Math.floor(k/WIDE),y=k%WIDE;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}
    x0--;x1++;y0--;y1++;
    const open=new Set([x0*WIDE+y0]),stack=[[x0,y0]];
    while(stack.length){
      const [x,y]=stack.pop();
      for(const [u,v] of round4){
        const i=x+u,j=y+v,k=i*WIDE+j;
        if(i<x0||i>x1||j<y0||j>y1||open.has(k)||on.has(k))continue;
        open.add(k);stack.push([i,j]);
      }
    }
    for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++){const k=x*WIDE+y;if(!open.has(k)&&!on.has(k))on.set(k,top);}
    return on;
  }};
}
function within(cells,k,reach){
  const n=Math.ceil(reach/CELL),limit=(reach/CELL)**2;
  for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++)if(i*i+j*j<=limit&&cells.has(k+i*WIDE+j))return true;
  return false;
}
const local=(p,scale=1)=>{
  const c=Math.cos(p.rotation??0),s=Math.sin(p.rotation??0);
  return ([x,y,z])=>{const u=x-p.x,v=y-p.y;return [(u*c-v*s)/scale,(u*s+v*c)/scale,z-p.z];};
};
function triangles(row){
  const {at:p,index}=row,n=index?index.count:p.length/3,list=[];
  for(let i=0;i<n;i+=3)list.push([0,1,2].map(k=>{const v=(index?index.getX(i+k):i+k)*3;return [p[v],p[v+1],p[v+2]];}));
  return list;
}

/** One row for every prop on the field that is drawn solid at body height: its cells beyond the collider, in the prop's own metres. */
export async function compareProps(packet,scene,{solids,rims}={}){
  solids??=await drawnSolids(scene);
  const hulls=new Map(),drawn=new Map(),rows=[],[left,top,right,bottom]=packet.cte.playBounds;
  for(const {kind,surfaceId,id,points} of packet.collision.surfaces)if(kind==='prop'||surfaceId?.includes('/solid/')){
    const key=surfaceId?.split('/solid/')[0]??id;
    if(!hulls.has(key))hulls.set(key,{list:[],floor:false});
    const hull=hulls.get(key);hull.list.push(points);hull.floor||=kind!=='prop';
  }
  for(const row of solids.rows)if(row.placed)drawn.has(row.id)?drawn.get(row.id).push(row):drawn.set(row.id,[row]);
  for(const p of packet.placements){
    const parts=drawn.get(p.id);
    if(p.kind!=='doodad'||!parts||p.x<left||p.x>right||p.y<top||p.y>bottom)continue;
    const own=local(p),art=shadow(),stops=shadow(),low=p.z+LOW,high=p.z+HIGH,hull=hulls.get(p.id);
    const add=(to,triangle)=>{const part=slice(triangle,low,high);if(part)to.add(part.map(own));};
    for(const row of parts)for(const triangle of triangles(row))add(art,triangle);
    if(!art.on.size)continue;
    for(const points of hull?.list??[])for(let i=0;i<points.length;i+=9)add(stops,[0,3,6].map(k=>[points[i+k],points[i+k+1],points[i+k+2]]));
    art.fill();stops.fill();
    const covered=k=>{
      if(!rims)return false;
      const [u,v]=at(k),c=Math.cos(p.rotation??0),s=Math.sin(p.rotation??0),x=p.x+u*c+v*s,y=p.y+v*c-u*s;
      return rims.near(x,y,.16).some(rim=>rim.id===p.id);
    };
    const open=[...art.on].filter(([k])=>!within(stops.on,k,.18)&&!covered(k));
    rows.push({id:p.id,asset:p.asset,scale:p.scale??1,solid:!!p.blocksMovement,collider:!!hull,floor:!!hull?.floor,area:art.on.size*CELL*CELL,open,openArea:open.length*CELL*CELL});
  }
  return rows;
}

// One goes up, over or through these on foot, or they give way to a body.
const trodden=/flight|steps|stair|wharf|pier|deck|floor|pontoon|bridge|walk$|field-|root-(run|back|arch|fall)|sluice|scaffold|ice-|sea-cave|tide-weir|pg-|quarter|rift|buddha|niche|loop-rock|dolmen/;
const yielding=/bamboo|grass|shrub|fern|azalea|reed|^wash_line|rope|offerings|fungi|bed-|soban|armour|straw$|net-heap|flags/;
// Posts that were never given a hull.
const posts=/gateway|^act3-crane|work-lamp/;
const minded=({solid,asset})=>(solid||posts.test(asset))&&!trodden.test(asset)&&!yielding.test(asset);
const cross=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
function hullOf(points){
  const list=[...points].sort((a,b)=>a[0]-b[0]||a[1]-b[1]),half=side=>{const out=[];for(const p of side){while(out.length>1&&cross(out.at(-2),out.at(-1),p)<=1e-9)out.pop();out.push(p);}out.pop();return out;};
  return [...half(list),...half(list.reverse())];
}
const areaOf=ring=>Math.abs(ring.reduce((sum,a,i)=>{const b=ring[(i+1)%ring.length];return sum+a[0]*b[1]-b[0]*a[1];},0))/2;
// Few corners: the one that adds least goes first.
function plain(ring,most=7){
  ring=[...ring];
  while(ring.length>most){
    let best=0,least=Infinity;
    ring.forEach((p,i)=>{const lost=Math.abs(cross(ring.at(i-1),p,ring[(i+1)%ring.length]));if(lost<least){least=lost;best=i;}});
    ring.splice(best,1);
  }
  return ring;
}
function pieces(cells,size,most=Infinity){
  const corners=cells.flatMap(([x,y])=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[x+u*size*.5,y+v*size*.5])),ring=hullOf(corners);
  const long=Math.max(...[0,1].map(k=>Math.max(...cells.map(c=>c[k]))-Math.min(...cells.map(c=>c[k]))));
  if(cells.length<6||long<=most&&areaOf(ring)<cells.length*size*size*1.45)return [{ring:plain(ring),n:cells.length}];
  const mx=cells.reduce((s,c)=>s+c[0],0)/cells.length,my=cells.reduce((s,c)=>s+c[1],0)/cells.length;
  let xx=0,xy=0,yy=0;for(const [x,y] of cells){xx+=(x-mx)**2;xy+=(x-mx)*(y-my);yy+=(y-my)**2;}
  const a=.5*Math.atan2(2*xy,xx-yy),side=([x,y])=>(x-mx)*Math.cos(a)+(y-my)*Math.sin(a)>=0;
  return [cells.filter(side),cells.filter(c=>!side(c))].filter(list=>list.length).flatMap(list=>pieces(list,size,most));
}

/** asset -> [[top, x,y, x,y, ...]] in the prop's metres at scale 1, from what most of its copies leave open. */
export function rimsOf(rows){
  const kinds=new Map(),table={};
  for(const row of rows){
    if(!minded(row))continue;
    const kind=kinds.get(row.asset)??{n:0,cells:new Map()};kinds.set(row.asset,kind);kind.n++;
    const mine=new Map();
    for(const [k,top] of row.open){const [x,y]=at(k),key=cellOf(x/row.scale,y/row.scale);mine.set(key,Math.max(mine.get(key)??0,top/row.scale));}
    for(const [k,top] of mine){const c=kind.cells.get(k)??{n:0,top:0};c.n++;c.top+=top;kind.cells.set(k,c);}
  }
  for(const [asset,{n,cells}] of [...kinds].sort(([a],[b])=>a<b?-1:1)){
    const left=new Map([...cells].filter(([,c])=>c.n>=n*.5).map(([k,c])=>[k,c.top/c.n])),rims=[];
    while(left.size){
      const [first]=left.keys(),group=[],stack=[first];let top=0;const tops=[];
      tops.push(left.get(first));left.delete(first);
      while(stack.length){
        const k=stack.pop();group.push(at(k));
        for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const q=k+i*WIDE+j;if(left.has(q)){tops.push(left.get(q));left.delete(q);stack.push(q);}}
      }
      top=tops.sort((a,b)=>a-b)[Math.floor(tops.length*.8)];
      // A splinter, or something a foot goes over.
      if(group.length*CELL*CELL<.03||top<.48)continue;
      for(const {ring,n:count} of pieces(group,CELL))if(count>2)rims.push([+top.toFixed(2),...ring.flatMap(p=>p.map(v=>+v.toFixed(2)))]);
    }
    if(rims.length)table[asset]=rims;
  }
  return table;
}

// A place built anew as one picture has no placements of its own: its rims are in map metres, [low, top, x,y, ...].
const sets={'rest-01-platform':/^REBIRTH (jars|clutter|walls|yard|house|annex|fence|wood|pyeongsang_b)/};
export function setRims(packet,scene,carrier){
  const p=packet.placements.find(row=>row.id===carrier);
  if(!p)return null;
  const art=shadow(),floor=new Map(),v=new scene.THREE.Vector3(),{support}=scene.spatial;
  const land=(x,y)=>support(x,y,Infinity,f=>f.landable&&f.kind!=='prop'&&!f.surfaceId?.includes('/solid/'))?.z;
  const [left,top,right,bottom]=packet.campaign.rest.rect;
  for(const part of scene.parts){
    if(part.layer!=='land'||!sets[carrier].test(part.name)||!solidPart(part)||part.mesh.visible===false)continue;
    const {position}=part.geometry.attributes,index=part.geometry.index,n=index?index.count:position.count;
    const point=i=>{v.fromBufferAttribute(position,index?index.getX(i):i).applyMatrix4(part.matrix);return [v.x,v.z,v.y];};
    for(let i=0;i<n;i+=3){
      const t=[point(i),point(i+1),point(i+2)],[x,y]=[0,1].map(k=>(t[0][k]+t[1][k]+t[2][k])/3);
      if(x<left||x>right||y<top||y>bottom)continue;
      const z=land(x,y),cut=z!==undefined&&slice(t,z+LOW,z+HIGH);
      if(!cut)continue;
      const own=cut.map(([a,b,c])=>[a-p.x,b-p.y,c]);
      art.add(own);
      for(const [a,b] of own){const k=cellOf(a,b);floor.set(k,Math.min(floor.get(k)??Infinity,z+LOW));}
    }
  }
  const rims=[],cells=art.fill(-Infinity);
  while(cells.size){
    const [first]=cells.keys(),group=[],stack=[first];let low=Infinity,high=-Infinity;
    const take=k=>{low=Math.min(low,floor.get(k)??Infinity);high=Math.max(high,cells.get(k));cells.delete(k);stack.push(k);};
    stack.pop();take(first);
    while(stack.length){const k=stack.pop();group.push(at(k));for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)if(cells.has(k+i*WIDE+j))take(k+i*WIDE+j);}
    if(group.length<4||!Number.isFinite(low+high))continue;
    for(const {ring} of pieces(group,CELL))rims.push([low,high,...ring.flatMap(([x,y])=>[x+p.x,y+p.y])].map(n=>+n.toFixed(2)));
  }
  return rims;
}

// Ground a walker reaches from the start without the rims, and with them no longer.
const PACE=.4,BODY=.3,POCKET=25;
export function closedWays(packet,{movement:m},tables){
  const rims=createRims(packet,undefined,tables),{manifest}=packet.campaign,size={bodyHeight:1.8,bodyRadius:BODY},known=new Map();
  const at=manifest.anchors?.start,from=at?.xy??at,stands=p=>m.canStand(p,BODY,undefined,false,undefined,false,size);
  let start=null;
  for(let i=0;i<200&&!start;i++){const p=m.surfaceAt(from[0]+Math.cos(i*2.4)*i*.03,from[1]+Math.sin(i*2.4)*i*.03);if(p&&stands(p)&&!rims.depth(p,BODY))start=p;}
  if(!start)throw Error('nowhere to begin at '+manifest.mapId);
  const key=(i,j,z)=>i+','+j+','+Math.round(z*2);
  function flood(edged){
    const seen=new Map([[key(0,0,start.z),start]]),stack=[[0,0,start]];
    while(stack.length){
      const [i,j,p]=stack.pop();
      for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
        const q=(u||v)&&m.supportNear(p,start.x+(i+u)*PACE,start.y+(j+v)*PACE,PACE*Math.hypot(u,v)+.05);
        if(!q||Math.abs(q.z-p.z)>.42)continue;
        const k=key(i+u,j+v,q.z);
        if(seen.has(k))continue;
        if(!known.has(k))known.set(k,stands(q));
        if(!known.get(k)||edged&&(rims.depth(q,BODY)||rims.depth({x:(p.x+q.x)/2,y:(p.y+q.y)/2,z:q.z},BODY)))continue;
        seen.set(k,q);stack.push([i+u,j+v,q]);
      }
    }
    return seen;
  }
  const all=flood(false),left=flood(true),groups=[];
  for(const [k,p] of all)if(!left.has(k)&&!rims.depth(p,BODY)){
    const mine=groups.filter(g=>g.some(q=>Math.abs(q.x-p.x)<.7&&Math.abs(q.y-p.y)<.7&&Math.abs(q.z-p.z)<1));
    for(const g of mine)groups.splice(groups.indexOf(g),1);
    groups.push([p,...mine.flat()]);
  }
  const named=authoredPoints(manifest);
  // The way in that goes the least way through what is drawn: from the open floor to the group.
  function crossing(group){
    const goal=new Set(group.map(p=>key(Math.round((p.x-start.x)/PACE),Math.round((p.y-start.y)/PACE),p.z))),best=new Map(),queue=[[]];
    const push=(cost,row)=>{(queue[cost]??=[]).push(row);};
    for(const [k,p] of left){best.set(k,0);push(0,[k,p,null]);}
    for(let cost=0;cost<queue.length;cost++)for(const row of queue[cost]??[]){
      const [k,p]=row;
      if(best.get(k)<cost)continue;
      if(goal.has(k)){const lane=[];for(let r=row;r;r=r[2])for(const q of r[3]??[])lane.push(q);return lane;}
      const [i,j]=k.split(',').map(Number);
      for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
        const q=(u||v)&&m.supportNear(p,start.x+(i+u)*PACE,start.y+(j+v)*PACE,PACE*Math.hypot(u,v)+.05);
        if(!q||Math.abs(q.z-p.z)>.42)continue;
        const n=key(i+u,j+v,q.z);
        if(!all.has(n))continue;
        const mid={x:(p.x+q.x)/2,y:(p.y+q.y)/2,z:q.z},into=[q,mid].map(at=>rims.depth(at,BODY));
        const c=cost+1+Math.round((into[0]+into[1])*90);
        if(best.has(n)&&best.get(n)<=c)continue;
        best.set(n,c);push(c,[n,q,row,into[0]||into[1]?[q,mid]:null]);
      }
    }
    return [];
  }
  return {cells:all.size,crossing,closed:groups.map(cells=>({cells,by:[...new Set(cells.flatMap(p=>rims.near(p.x,p.y,.75).map(rim=>rim.id)))],
    grave:cells.length>POCKET||named.some(([x,y])=>cells.some(p=>Math.hypot(p.x-x,p.y-y)<PACE))}))};
}
/** Where the rims leave room for one body, so that no road and no named place is lost: x,y,x,y ... */
export function yieldsOf(packet,world,tables){
  const {mapId}=packet.campaign.manifest,lane=[...tables.yields?.[mapId]??[]];
  for(let turn=0;turn<8;turn++){
    const {closed,crossing}=closedWays(packet,world,{...tables,yields:{[mapId]:lane}}),before=lane.length;
    for(const group of closed)if(group.grave)for(const {x,y} of crossing(group.cells))lane.push(+x.toFixed(2),+y.toFixed(2));
    if(lane.length===before)break;
  }
  return lane;
}

/** Ground the picture shuts in: [how many points of it, its points, the way out ...], x,y,x,y. */
export function exitsOf(packet,world){
  const {closed,crossing}=closedWays(packet,world);
  return closed.map(({cells})=>[cells.length,...[...cells,...crossing(cells)].flatMap(({x,y})=>[+x.toFixed(1),+y.toFixed(1)])]).filter(([n,...flat])=>flat.length>n*2);
}

// Boughs are pushed aside; a trunk or a root comes out of the ground.
const bark=/bark|A2_wood$/i,tree=/pine|willow|maple|tree|persimmon|ginkgo|shrub|snag|azalea|grass/;
const brushed=part=>/^REBIRTH (field|glasswort|samphire)|glasswort|samphire|ink peaks|rigging/.test(part.name)||/samphire|REBIRTH field/.test(part.material?.name??'')||part.layer==='hung';
// Floors, flights and bridges are measured from the floor a walker is on; a tower's own storeys are not one floor.
const storeyed=/^act[34]-(pg-|paving)|steps|stair|flight|wharf|pier|deck|floor|pontoon|bridge|walk$|scaffold|street-drain|field-bank/;
/** What a walker who has the run of the chapter still stands in: [placement or 0, low, top, x,y, ...], in map metres. */
export async function spotsOf(packet,scene,tables){
  const solids=await drawnSolids(scene,{keep:part=>solidPart(part)&&!brushed(part)}),rims=createRims(packet,undefined,tables),m=scene.spatial.movement,{manifest}=packet.campaign;
  const size={bodyHeight:1.8,bodyRadius:BODY},from=manifest.anchors?.start?.xy??manifest.anchors?.start,step=.2,placed=new Map(packet.placements.map(p=>[p.id,p]));
  const stands=p=>m.canStand(p,BODY,undefined,false,undefined,false,size)&&!rims.depth(p,BODY);
  let start=null;const met={};
  for(let i=0;i<300&&!start;i++){const p=m.surfaceAt(from[0]+Math.cos(i*2.4)*i*.03,from[1]+Math.sin(i*2.4)*i*.03);if(p&&stands(p))start=p;}
  const seen=new Set(['0,0,'+Math.round(start.z*2)]),stack=[[0,0,start]],arts=new Map();let within=0;const inside=new Set();
  const passes=row=>{const p=placed.get(row.id),asset=p?.asset??'';return storeyed.test(asset)||yielding.test(asset);};
  while(stack.length){
    const [i,j,p]=stack.pop();
    for(const [row,triangle] of solids.around(p.x,p.y,.3)){
      if(passes(row))continue;
      const part=slice(triangle,p.z+LOW+.05,p.z+HIGH);
      if(!part)continue;
      const away=awayFrom(p.x,p.y,part);if(away>=.12)continue;
      met[row.id||row.name]??=[0,+p.x.toFixed(1),+p.y.toFixed(1)];{const e=met[row.id||row.name],c=i*65536+j;if(e.last!==c){e.last=c;e[0]++;}}
      const id=row.placed?row.id:0,art=arts.get(id)??arts.set(id,new Map()).get(id);
      const wood=bark.test(row.material??'')&&(tree.test(placed.get(row.id)?.asset??'')||/tree/.test(row.name));within++;inside.add(i+','+j);
      // The outline of the art itself about this step, so that a body is stopped at it and no sooner.
      for(let a=0;a<part.length;a++){
        const u=part[a],v=part[(a+1)%part.length],n=Math.max(1,Math.ceil(Math.hypot(v[0]-u[0],v[1]-u[1])/(CELL*.6)));
        for(let k=0;k<=n;k++){
          const x=u[0]+(v[0]-u[0])*k/n,y=u[1]+(v[1]-u[1])*k/n,z=u[2]+(v[2]-u[2])*k/n;
          if(Math.hypot(x-p.x,y-p.y)>.3)continue;
          const c=cellOf(x-start.x,y-start.y),e=art.get(c);
          if(e){e[0]=Math.min(e[0],p.z+LOW);e[1]=Math.max(e[1],z);e[2]=Math.min(e[2],z);}else art.set(c,[p.z+LOW,z,z,wood]);
        }
      }
    }
    for(const [u,v] of round4){
      const q=m.supportNear(p,start.x+(i+u)*step,start.y+(j+v)*step,step+.05);
      if(!q||Math.abs(q.z-p.z)>.25)continue;
      const k=(i+u)+','+(j+v)+','+Math.round(q.z*2);
      if(seen.has(k))continue;seen.add(k);
      if(stands(q))stack.push([i+u,j+v,q]);
    }
  }
  const spots=[];
  for(const [id,art] of arts){
    const left=new Map([...art].filter(([,[floor,,low,wood]])=>!wood||low-floor<.35));
    while(left.size){
      const [first]=left.keys(),group=[],stack=[first];let low=Infinity,high=-Infinity;
      const take=k=>{const e=left.get(k);low=Math.min(low,e[0]);high=Math.max(high,e[1]);left.delete(k);stack.push(k);};
      stack.pop();take(first);
      while(stack.length){
        const k=stack.pop();group.push(at(k));
        // On a slope one part reaches as far up as it is met from.
        for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const q=k+i*WIDE+j;if(left.has(q)&&Math.abs(left.get(q)[0]-low)<1.2)take(q);}
      }
      if(group.length<5)continue;
      for(const {ring} of pieces(group,CELL,1.6))spots.push([id,...[low,high,...ring.flatMap(([x,y])=>[x+start.x,y+start.y])].map(n=>+n.toFixed(2))]);
    }
  }
  return {spots,cells:seen.size,within:inside.size,met};
}

// A pine takes its sculpt, height and lean from its neighbours and its slope: its trunk is
// found where it stands, by the spots of the map.
const pine=/^(pine_|naru-pine)/;
async function spotsMode(dir,from='1',to=from){
  const {readFile,mkdir}=await import('node:fs/promises');await mkdir(dir,{recursive:true});
  if(from==='write'){
    const spots={},yields={};
    for(let stage=1;stage<=40;stage++){
      const row=JSON.parse(await readFile(`${dir}/${stage}.json`,'utf8'));
      if(row.spots.length)spots[row.mapId]=row.spots;
      if(row.yields.length)yields[row.mapId]=row.yields;
    }
    await writeFile(new URL('../src/cte/drawn-spots.mjs',import.meta.url),`// Written by tools/drawn-collision.mjs spots. By map, in map metres: what a walker would
// otherwise stand in, [placement or 0, low, top, x,y, x,y, ...].
export const drawnSpots={\n${Object.entries(spots).map(([k,v])=>`  ${JSON.stringify(k)}:${JSON.stringify(v)},`).join('\n')}\n};\n`);
    await write(known.drawnRims,known.drawnSets,yields);return;
  }
  if(from==='lanes'){
    // The spots stand; only the way through them is sought again.
    for(const stage of to.split(',')){
      const packet=await readPacket(campaign.entry(+stage).packet),{mapId}=packet.campaign.manifest,file=`${dir}/${stage}.json`,row=JSON.parse(await readFile(file,'utf8'));
      const {spatial}=await drawnScene(packet);
      row.yields=yieldsOf(packet,spatial,{props:known.drawnRims,sets:known.drawnSets,spots:{[mapId]:row.spots},yields:{}});
      await writeFile(file,JSON.stringify(row));console.log(stage,'lane points',row.yields.length/2);
    }
    return;
  }
  for(let stage=+from;stage<=+to;stage++){
    const packet=await readPacket(campaign.entry(stage).packet),{mapId}=packet.campaign.manifest,scene=await drawnScene(packet),{spatial}=scene;
    const base={props:known.drawnRims,sets:known.drawnSets};
    let yields=yieldsOf(packet,spatial,{...base,spots:{},yields:{}}),spots=[];
    // Walked again behind what the first round opened or shut.
    const first=await spotsOf(packet,scene,{...base,spots:{},yields:{[mapId]:yields}});
    spots=first.spots;
    yields=yieldsOf(packet,spatial,{...base,spots:{[mapId]:spots},yields:{[mapId]:yields}});
    const after=await spotsOf(packet,scene,{...base,spots:{[mapId]:spots},yields:{[mapId]:yields}});
    await writeFile(`${dir}/${stage}.json`,JSON.stringify({mapId,spots,yields,left:after.within,met:Object.entries(after.met).sort((a,b)=>b[1][0]-a[1][0]).slice(0,25)}));
    console.log(stage,mapId,'floor',first.cells,'stood in',first.within,'->',after.within,'parts',spots.length,'lane points',yields.length/2);
  }
}

async function exitsMode(dir,from='1',to=from){
  const {readFile,mkdir}=await import('node:fs/promises');await mkdir(dir,{recursive:true});
  if(from!=='write')for(let stage=+from;stage<=+to;stage++){
    const packet=await readPacket(campaign.entry(stage).packet),exits=exitsOf(packet,(await drawnScene(packet)).spatial);
    await writeFile(`${dir}/${stage}.json`,JSON.stringify([packet.campaign.manifest.mapId,exits]));console.log(stage,'shut in',exits.length);
  }
  else{
    const all=[];
    for(let stage=1;stage<=40;stage++){const row=JSON.parse(await readFile(`${dir}/${stage}.json`,'utf8'));if(row[1].length)all.push(row);}
    await writeFile(new URL('../src/cte/drawn-exits.mjs',import.meta.url),`// Written by tools/drawn-collision.mjs exits. By map, in map metres: ground the picture
// shuts in, and the way out of it: [how many points of ground, x,y, ..., then the way, x,y, ...].
export const drawnExits={\n${all.map(([k,v])=>`  ${JSON.stringify(k)}:${JSON.stringify(v)},`).join('\n')}\n};\n`);
  }
}

async function write(props,drawnSets,yields){
  const rows=table=>Object.entries(table).map(([key,value])=>`  ${JSON.stringify(key)}:${JSON.stringify(value)},`).join('\n');
  await writeFile(new URL('../src/cte/drawn-rims.mjs',import.meta.url),`// Written by tools/drawn-collision.mjs. What the sculpts of an asset show at body height
// beyond its collider: [top, x,y, x,y, ...] in the prop's own metres at scale 1.
export const drawnRims={\n${rows(props)}\n};
// Places drawn as one picture, in map metres: [low, top, x,y, ...].
export const drawnSets={\n${rows(drawnSets)}\n};
// By map: x,y,x,y of the lanes kept open where the picture alone would close a road or a named place.
export const drawnYield={\n${rows(yields)}\n};
`);
}

if(import.meta.url===pathToFileURL(process.argv[1]??'').href){
  if(process.argv[2]==='spots'){await spotsMode(...process.argv.slice(3));process.exit(0);}
  if(process.argv[2]==='exits'){await exitsMode(...process.argv.slice(3));process.exit(0);}
  const [mode='audit',from='1',to=mode==='audit'?from:'40']=process.argv.slice(2),all=[],drawnSets={};
  let met=0;
  for(let stage=+from;stage<=+to;stage++){
    const packet=await readPacket(campaign.entry(stage).packet);
    const scene=await drawnScene(packet),rows=await compareProps(packet,scene,mode==='audit'?{rims:createRims(packet)}:{});
    if(mode==='rims'){
      all.push(...rows.filter(row=>minded(row)&&!pine.test(row.asset)));
      for(const carrier of Object.keys(sets)){const rims=setRims(packet,scene,carrier);if(rims)drawnSets[carrier]=rims;}
    }
    const open=rows.filter(r=>minded(r)&&r.openArea>.15);met+=open.length;
    console.log(stage,`${rows.length} solid props, ${open.length} walked into`);
    if(mode==='audit'&&from===to)for(const r of open.sort((a,b)=>b.openArea-a.openArea))console.log('  ',r.openArea.toFixed(2),r.asset,r.id,r.collider?'':'no collider');
  }
  if(mode==='rims')await write(rimsOf(all),drawnSets,known.drawnYield);
  console.log('walked into, all told:',met);
  process.exit(0);
}
