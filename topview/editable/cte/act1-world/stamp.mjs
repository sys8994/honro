// The ground, rock, water and things of one act 1 chapter, moved into the world.
import fs from 'node:fs';
import {STAMPS,SIZE,CELL,outside} from '../../../src/openworld/atlas.mjs';
import {resolveCteHydrology} from '../../../src/cte/map.mjs';
import {smooth,lerp,clamp,round,fbm} from '../act2-kit/form.mjs';

const folder=stage=>new URL(`../act1-${String(stage).padStart(2,'0')}/final.hmap.json`,import.meta.url);
export const lift=(stamp,y)=>stamp.at[2]+(stamp.tilt?stamp.tilt[0]*(y-stamp.at[1]-stamp.tilt[1]):0);
export function open(stamp){
  const map=JSON.parse(fs.readFileSync(folder(stamp.stage))),{width:w,height:h,cellMeters:c,origin:[ox,oy]}=map.grid,z=map.terrain.heights,nx=w+1;
  for(const [i,v] of [[0,ox+stamp.at[0]],[1,oy+stamp.at[1]]])if(c===CELL&&Math.abs(v/CELL-Math.round(v/CELL))>1e-6)throw Error(`${stamp.id}: ${'xy'[i]} ${v} 는 칸에 맞지 않습니다.`);
  // At the lip of its falls chapter 5 gives one corner two heights, one to each cell.
  const split=new Map((map.terrain.splitVertices??[]).map(v=>[(v.cellY*w+v.cellX)*4+(v.y-v.cellY)*2+v.x-v.cellX,v.z]));
  const corner=(i,j,a,b)=>split.get((j*w+i)*4+b*2+a)??z[(j+b)*nx+i+a];
  const height=(x,y)=>{const u=clamp((x-stamp.at[0]-ox)/c,0,w-1e-6),v=clamp((y-stamp.at[1]-oy)/c,0,h-1e-6),i=u|0,j=v|0,f=u-i,g=v-j;
    return lerp(lerp(corner(i,j,0,0),corner(i,j,1,0),f),lerp(corner(i,j,0,1),corner(i,j,1,1),f),g)+lift(stamp,y);};
  const box=[ox+stamp.at[0],oy+stamp.at[1],ox+stamp.at[0]+w*c,oy+stamp.at[1]+h*c];
  const weight=(x,y)=>{
    if(x<box[0]||y<box[1]||x>box[2]||y>box[3])return 0;
    const d=outside(stamp,x,y);if(d<=0)return 1;
    // The seam wanders and never follows the frame of the old map.
    const edge=Math.min(x-box[0],box[2]-x,y-box[1],box[3]-y),t=1-smooth(d+(fbm(x*.11,y*.11,3,stamp.stage+60)-.5)*7*smooth(d,0,4),0,stamp.fade);
    return t*(y<1||x<1?1:smooth(edge,0,3));
  };
  const material=(x,y)=>map.terrain.materials[Math.min(h-1,((y-stamp.at[1]-oy)/c)|0)*w+Math.min(w-1,((x-stamp.at[0]-ox)/c)|0)];
  return {...stamp,map,height,weight,material,box};
}
const prefix=(s,id)=>s.id+'-'+id;
/** Everything that stands on it. `own(x,y)` says whether this chapter holds that ground. */
export function parts(s,{drop=()=>false,water=()=>false}={}){
  const [dx,dy]=s.at,{map}=s,{width:w,cellMeters:c,origin:[ox,oy]}=map.grid,out={bodies:[],entities:[],water:[],structures:[],fences:[]};
  const held=(x,y)=>s.weight(x+dx,y+dy),ids=new Set();
  const parentOf=e=>e.mount?.parent??e.mountTo;
  for(const e of [...map.entities].sort((a,b)=>!!parentOf(a)-!!parentOf(b))){
    if(e.kind==='unit'||e.terrainMount||held(e.x,e.y)<.62||drop(e)||parentOf(e)&&!ids.has(parentOf(e)))continue;
    ids.add(e.id);
    const row={...e,id:prefix(s,e.id),x:round(e.x+dx),y:round(e.y+dy)};
    if(Number.isFinite(e.z))row.z=round(e.z+lift(s,e.y+dy));
    if(Number.isFinite(e.ceiling))row.ceiling=round(e.ceiling+lift(s,e.y+dy));
    if(e.mountTo)row.mountTo=prefix(s,e.mountTo);
    if(e.mount)row.mount={...e.mount,parent:prefix(s,e.mount.parent)};
    out.entities.push(row);
  }
  for(const b of map.terrainBodies??[]){
    const [x,y]=b.base.center,k=held(x,y);
    if(b.scenic||k<.35||drop(b))continue;
    const dz=k>=1?lift(s,y+dy):0,move=p=>[round(p[0]+dx,4),round(p[1]+dy,4),round(p[2]+dz,4)];
    out.bodies.push({...b,id:prefix(s,b.id),domain:b.domain.map(move),base:{...b.base,center:move(b.base.center)},settle:k<1});
  }
  for(const r of resolveCteHydrology(map).water)if(!water(r)&&map.water.some(q=>q.id===r.id)){
    const cells=new Set();
    for(const [i,j] of r.cells){
      const x=ox+(i+.5)*c+dx,y=oy+(j+.5)*c+dy;if(s.weight(x,y)<.99)continue;
      for(let v=0;v<c-.01;v+=CELL/2)for(let u=0;u<c-.01;u+=CELL/2){
        const a=Math.floor((ox+i*c+u+dx+1e-6)/CELL),b=Math.floor((oy+j*c+v+dy+1e-6)/CELL);cells.add(a+','+b);}
    }
    if(!cells.size)continue;
    const y=r.seed?.y??0;
    const {halves,...plain}=r;
    out.water.push({...plain,bounded:true,id:prefix(s,r.id),level:round(r.level+lift(s,y+dy)),cells:[...cells].map(k=>k.split(',').map(Number)),seed:{x:round(r.seed.x+dx),y:round(y+dy)}});
  }
  for(const r of map.structures??[]){
    const mid=[(r.start[0]+r.end[0])/2,(r.start[1]+r.end[1])/2];if(held(...mid)<.99||drop(r))continue;
    out.structures.push({...r,id:prefix(s,r.id),start:[round(r.start[0]+dx),round(r.start[1]+dy)],end:[round(r.end[0]+dx),round(r.end[1]+dy)]});
  }
  for(const f of map.fences??[])if(f.points.every(p=>held(...p)>.99)&&!drop(f))out.fences.push({...f,id:prefix(s,f.id),points:f.points.map(([x,y])=>[round(x+dx),round(y+dy)])});
  return out;
}
export const openAll=()=>STAMPS.map(open);
/** Writes the chapters into the height field: whole inside, let go of slowly outside. */
export const layer=stamps=>({z,way,keep,X,Y,nx,ny})=>{
  for(const s of stamps){
    const i0=Math.max(0,Math.floor(s.box[0]/CELL)),i1=Math.min(nx-1,Math.ceil(s.box[2]/CELL)),j0=Math.max(0,Math.floor(s.box[1]/CELL)),j1=Math.min(ny-1,Math.ceil(s.box[3]/CELL));
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const x=X(i),y=Y(j),t=s.weight(x,y);if(t>0){const k=j*nx+i;z[k]=t>=1?s.height(x,y):lerp(z[k],s.height(x,y),t);if(t>=.99){way[k]=Math.min(way[k],0);keep[k]=1;}}}
  }
};
/** Heights round each chapter, for the land between them to meet. */
export function rim(stamps,step=9){
  const rows=[];
  for(const s of stamps)for(let y=s.box[1];y<=s.box[3];y+=1.6)for(let x=s.box[0];x<=s.box[2];x+=1.6){
    if(x<0||y<0||x>SIZE[0]||y>SIZE[1])continue;const d=outside(s,x,y);if(d<4||d>6)continue;
    // The frames of 5 and 6 fell away into painted depth; no valley starts there.
    if(s.height(x,y)<s.at[2]-9)continue;
    if(stamps.some(o=>o!==s&&outside(o,x,y)<8)||rows.some(r=>Math.hypot(r[0]-x,r[1]-y)<step))continue;
    rows.push([round(x,1),round(y,1),round(s.height(x,y),1)]);
  }
  return rows;
}
