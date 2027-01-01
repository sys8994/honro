// A stone laid on another hangs in the air when the lower one has had to give
// way to a path or to water. Whatever has nothing beneath it comes down until
// it lies on the stones below it, or in the ground as its neighbours do. One that
// hung by itself far up has nobody it belongs to, and would lie in somebody's way: it goes.
//   node tools/rebirth/map-c/rest.mjs act1-05 act2-02 [--check]
import fs from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {meshTerrainBody} from '../../../topview/src/cte/terrain-sculpt.mjs';

const SINK=.12;                                                          // of its own height
const boxOf=q=>[0,1,2].map(k=>[Math.min(...q.map(p=>p[k])),Math.max(...q.map(p=>p[k]))]);
const meet=(a,b,room)=>a.every(([lo,hi],k)=>lo<b[k][1]+room&&hi>b[k][0]-room);
export function settleStones(map){
  const {origin:[ox,oy],cellMeters:cell,width:w,height:h}=map.grid,z=map.terrain.heights,nx=w+1,low=[];
  const ground=(x,y)=>{
    const u=Math.min(w-1e-6,Math.max(0,(x-ox)/cell)),v=Math.min(h-1e-6,Math.max(0,(y-oy)/cell)),i=u|0,j=v|0,f=u-i,g=v-j;
    return (z[j*nx+i]*(1-f)+z[j*nx+i+1]*f)*(1-g)+(z[(j+1)*nx+i]*(1-f)+z[(j+1)*nx+i+1]*f)*g;
  };
  const bodies=(map.terrainBodies??[]).filter(b=>!b.scenic),skins=bodies.filter(b=>b.base?.shape==='skin');
  const rows=skins.flatMap(body=>body.base.parts.map((part,index)=>{
    const points=[];for(let i=0;i<part.points.length;i+=3)points.push([part.points[i]/100,part.points[i+1]/100,part.points[i+2]/100]);
    return {body,part,index,points,box:boxOf(points)};
  }));
  let faces;
  const rests=row=>{
    if(row.points.some(([x,y,h])=>h<ground(x,y)+.03))return true;
    if(rows.some(r=>r!==row&&!r.loose&&meet(r.box,row.box,.03)&&r.box[2][0]<row.box[2][0]+.2))return true;
    // Or it stands on, or in, one of the great rocks.
    faces??=bodies.filter(b=>b.base?.shape!=='skin').flatMap(b=>meshTerrainBody(b)).map(f=>({f,box:boxOf(f)}));
    return faces.some(({box})=>meet(box,row.box,.03));
  };
  for(const row of rows.sort((a,b)=>b.box[2][0]-a.box[2][0]))if(!rests(row)){
    row.loose=true;
    const tall=row.box[2][1]-row.box[2][0],on=rows.filter(r=>r!==row&&!r.loose&&!r.gone&&meet([r.box[0],r.box[1]],row.box,-.3)&&r.box[2][1]<row.box[2][0]+.1).map(r=>row.box[2][0]-r.box[2][1]),
      fall=Math.min(...row.points.map(([x,y,h])=>h-ground(x,y)),...on)+tall*SINK+.05;
    if(!on.length&&fall>.8){row.gone=true;low.push({id:row.body.id,index:row.index,at:row.box.map(([a,b])=>+((a+b)/2).toFixed(1)),fall:'away'});continue;}
    low.push({id:row.body.id,index:row.index,at:row.box.map(([a,b])=>+((a+b)/2).toFixed(1)),fall:+fall.toFixed(2)});
    const cm=Math.round(fall*100);
    row.part.points=row.part.points.map((v,i)=>i%3===2?v-cm:v);row.points=row.points.map(([x,y,h])=>[x,y,h-cm/100]);row.box=boxOf(row.points);row.loose=false;
    const {domain}=row.body;if(domain)domain[0][2]=Math.min(domain[0][2],+(row.box[2][0]-1).toFixed(3));
  }
  for(const body of skins)body.base.parts=body.base.parts.filter(part=>!rows.some(r=>r.gone&&r.part===part));
  return low;
}

// The outermost row may not dam the water that leaves over it.
// `rivers`: the land's own streams, [east, south, half width]; what does not run out over the edge keeps its shore.
export function openMouths(map,rivers=[]){
  const {width:w,height:h}=map.grid,z=map.terrain.heights,nx=w+1,at=(i,j)=>j*nx+i,wet=[],out=[];
  for(const {cells=[],level} of map.water??[])for(const [i,j] of cells)if(i<6||j<6||i>=w-6||j>=h-6)wet.push([i,j,level]);
  const cut=(x,y,k)=>x<k?[1,0]:x>w-k?[-1,0]:y<k?[0,1]:[0,-1];
  for(const p of [...Array.from({length:w+1},(_,i)=>[[i,0],[i,h]]),...Array.from({length:h+1},(_,j)=>[[0,j],[w,j]])].flat()){
    const [i,j]=p,[di,dj]=cut(i,j,1),row=k=>at(i+di*k,j+dj*k),[edge,inner,next]=[row(0),row(1),row(2)];
    if(!wet.some(([a,b,level])=>z[inner]<level-.2&&Math.hypot(a-i,b-j)<7))continue;
    // Out it runs on the bed it came by, not over a sill that stands as high as the water.
    const bed=Math.min(z[inner],z[next]);
    if(z[edge]>z[inner]+.8||z[inner]>bed+.15){z[edge]=z[inner]=bed;out.push(p.join(','));}
  }
  const [ox,oy]=map.grid.origin,cell=map.grid.cell,W=w*cell,H=h*cell,beyond=([x,y])=>Math.max(ox-x,x-ox-W,oy-y,y-oy-H);
  const mouths=rivers.flatMap(line=>line.slice(1).flatMap((b,i)=>{const a=line[i],da=beyond(a),db=beyond(b);if(da<=0===db<=0)return [];const t=da/(da-db);return [a.map((v,k)=>v+(b[k]-v)*t)];}));
  const goesOut=(i,j,room=0)=>mouths.some(([x,y,half])=>Math.hypot(ox+i*cell-x,oy+j*cell-y)<half*.95+room);
  // Nor may a sill a few cells in: a bar no higher than the water, with deeper bed on the river's side of it.
  for(const p of [...Array.from({length:w+1},(_,i)=>[[i,0],[i,h]]),...Array.from({length:h+1},(_,j)=>[[0,j],[w,j]])].flat()){
    const [i,j]=p;if(!goesOut(i,j))continue;const [di,dj]=cut(i,j,1),row=k=>at(i+di*k,j+dj*k),pool=(map.water??[]).find(({cells=[],level})=>level>z[row(6)]+.2&&cells.some(([a,b])=>Math.hypot(a-i-di*6,b-j-dj*6)<2));
    if(pool)for(let k=5;k>=0;k--){const bed=z[row(k+1)];if(z[row(k)]>bed+.15&&z[row(k)]<pool.level+.5&&bed<pool.level-.2){z[row(k)]=bed;out.push('sill '+(i+di*k)+','+(j+dj*k));}}
  }
  // And the water itself goes to the edge: where its last cell stopped short, the river ended on dry gravel.
  const low=(i,j,level)=>[[i,j],[i+1,j],[i,j+1],[i+1,j+1]].filter(([a,b])=>z[at(a,b)]<level-.25).length>=3;
  for(const pool of map.water??[]){
    const have=new Set((pool.cells??[]).map(String)),queue=(pool.cells??[]).filter(([i,j])=>i<8||j<8||i>=w-8||j>=h-8);
    for(const [i,j] of queue)for(const [a,b] of [[i+1,j],[i-1,j],[i,j+1],[i,j-1]]){
      if(a<0||b<0||a>=w||b>=h||!(a<6||b<6||a>=w-6||b>=h-6)||have.has(a+','+b)||!goesOut(a,b,6*cell)||!low(a,b,pool.level))continue;
      have.add(a+','+b);pool.cells.push([a,b]);queue.push([a,b]);out.push('water '+a+','+b);
    }
  }
  return out;
}

if(import.meta.url===pathToFileURL(process.argv[1]??'').href)for(const id of process.argv.slice(2).filter(v=>!v.startsWith('-'))){
  const file=fileURLToPath(new URL(`../../../topview/editable/cte/${id}/final.hmap.json`,import.meta.url)),text=fs.readFileSync(file,'utf8'),map=JSON.parse(text),low=settleStones(map),land=await import(new URL(`../../../topview/src/rebirth/act1/lands/${id.slice(-2)}.mjs`,import.meta.url)).then(m=>m.default,()=>null),mouths=openMouths(map,id.startsWith('act1')?land?.rivers:[]);if(mouths.length)console.log(id,'mouths opened',mouths.join(' '));
  for(const r of low)console.log(id,r.id,r.index,'at',r.at.join(','),'down',r.fall);
  if((low.length||mouths.length)&&!process.argv.includes('--check'))fs.writeFileSync(file,JSON.stringify(map,null,text[1]==='\n'?2:0)+'\n');
}
