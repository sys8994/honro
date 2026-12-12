import {CAVE_MATERIALS} from './environment-catalog.mjs';
import {GROUND_MATERIALS} from './map.mjs';

export const CLIFF_SKIN_SLOPE=70;
const cliffNormal=Math.cos(CLIFF_SKIN_SLOPE*Math.PI/180)**2;
// Row-major offsets shared with ctePaintMix in the terrain shader.
const neighbors=[[-1,-1],[0,-1],[1,-1],[-1,0],[1,0],[-1,1],[0,1],[1,1]];

function paintNeighborhoods(paint,width,height) {
  const stride=width*4;
  const open=(from,to,wall)=>paint[to]>0&&!(paint[from+1]&wall);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const center=(y*width+x)*4,material=paint[center];
    if(!material)continue;
    let mask=0,uniform=true;
    for(let bit=0;bit<neighbors.length;bit++){
      const [dx,dy]=neighbors[bit];
      if(x+dx<0||x+dx>=width||y+dy<0||y+dy>=height)continue;
      const horizontal=center+dx*4, vertical=center+dy*stride;
      const target=horizontal+dy*stride;
      const xWall=dx<0?1:2,yWall=dy<0?4:8;
      // A diagonal can only contribute through two real unblocked edges.
      // Point contacts around a void or independent cliff fan are insufficient.
      const connected=dx&&dy?(open(center,horizontal,xWall)&&open(horizontal,target,yWall)||
        open(center,vertical,yWall)&&open(vertical,target,xWall)):
        open(center,target,dx?xWall:yWall);
      if(!connected)continue;
      mask|=1<<bit;
      if(paint[target]!==material)uniform=false;
    }
    paint[center+2]=mask;
    paint[center+3]=Number(uniform);
  }
}

// Partition the existing draw stream, never the HPX mesh. Only the
// upward-facing collar near the original bed participates in XY paint.
// A roof, ceiling or near-vertical facet retains its rock projection.
function splitApron({surfaces,surfaceFields,surfaceEffects}){
  if(!surfaceEffects?.bodyGround?.length)return;
  const indices=surfaceEffects.bodyGround,visual=surfaceEffects.bodyVisual;
  const make=()=>({positions:[],fields:[],codes:[]}),bed=make(),walls=make();
  const p=surfaces.bodyRock,f=surfaceFields.bodyRock;
  let cursor=0;
  for(let i=0,j=0;i<p.length;i+=9,j+=12){
    let target=walls;
    if(i/9===indices[cursor]){
      cursor++;
      const x=p[i+3]-p[i],y=p[i+4]-p[i+1],z=p[i+5]-p[i+2];
      const u=p[i+6]-p[i],v=p[i+7]-p[i+1],w=p[i+8]-p[i+2];
      const nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u;
      if(ny>0&&ny*ny>cliffNormal*(nx*nx+ny*ny+nz*nz))target=bed;
    }
    for(let k=0;k<9;k++)target.positions.push(p[i+k]);
    for(let k=0;k<12;k++)target.fields.push(f[j+k]);
    if(visual)target.codes.push(visual[i/3],visual[i/3+1],visual[i/3+2]);
  }
  return {bed,walls};
}

/** Build a rendering-only material field from the authored faces. */
export function cteTerrainFinish(packet) {
  const {grid:{width,height,origin,cellMeters},voidMask,cliffs}=packet.cte;
  const [ox,oy]=origin;
  const textureWidth=Math.min(256,width*height);
  const textureHeight=Math.ceil(width*height/textureWidth);
  const paint=new Uint8Array(textureWidth*textureHeight*4);
  const batch=()=>({positions:[],fields:[],indices:[],normalRows:[],vertices:new Map(),caveCodes:[]});
  const ground=batch(),steep=batch();
  // Blocking bits mark the two independent faces of an authored wall.
  for(const {ends:[a,b]} of cliffs) {
    const x=Math.round((a[0]-ox)/cellMeters),y=Math.round((a[1]-oy)/cellMeters);
    const i=(y*width+x)*4+1;
    if(a[0]===b[0]){
      paint[i]|=1;
      paint[i-4]|=2;
    }else{
      paint[i]|=4;
      paint[i-width*4]|=8;
    }
  }
  const fans=new Map(),normalRows=new Map();
  const directions=[[-1,0,1],[1,0,2],[0,-1,4],[0,1,8]];
  function connectedFan(x,y,cellX,cellY) {
    const gx=2*(x-ox)/cellMeters,gy=2*(y-oy)/cellMeters;
    const ux=Math.round(gx),uy=Math.round(gy);
    const lattice=Math.abs(gx-ux)<1e-7&&Math.abs(gy-uy)<1e-7;
    const ix=Math.round(gx/2),iy=Math.round(gy/2);
    const onX=Math.abs(gx-2*ix)<1e-7,onY=Math.abs(gy-2*iy)<1e-7;
    const cell=cellY*width+cellX;
    const left=onX?ix-1:cellX,right=onX?ix:cellX;
    const top=onY?iy-1:cellY,bottom=onY?iy:cellY;
    const vertex=lattice?((2*width+1)*uy+ux)*4:null;
    const member=cellX-left+2*(cellY-top);
    if(!onX&&!onY)return lattice?vertex:cell;
    const boundary=lattice?vertex:`${left},${top}/${right},${bottom}/`;
    const address=boundary+member;
    const cached=fans.get(address);
    if(cached!==undefined)return cached;
    // Interior vertices in a full, connected neighborhood have one fan.
    if(left>=0&&top>=0&&right<width&&bottom<height&&
      !voidMask[top*width+left]&&!voidMask[top*width+right]&&!voidMask[bottom*width+left]&&!voidMask[bottom*width+right]&&
      !(paint[(top*width+left)*4+1]&((onX?2:0)|(onY?8:0)))&&
      !(onY&&paint[(top*width+right)*4+1]&8)&&!(onX&&paint[(bottom*width+left)*4+1]&2))
      return lattice?vertex:top*width+left;
    const pending=[[cellX,cellY]],seen=new Set([cell]);
    for(const [cx,cy] of pending)for(const [dx,dy,wall] of directions){
      const nx=cx+dx,ny=cy+dy,next=ny*width+nx;
      if(nx<Math.max(0,left)||nx>Math.min(width-1,right)||ny<Math.max(0,top)||ny>Math.min(height-1,bottom)||
        voidMask[next]||seen.has(next)||(paint[(cy*width+cx)*4+1]&wall))continue;
      seen.add(next);
      pending.push([nx,ny]);
    }
    const fan=Math.min(...seen);
    const value=lattice?vertex+fan%width-left+2*(Math.floor(fan/width)-top):fan;
    for(const cell of seen)fans.set(boundary+(cell%width-left+2*(Math.floor(cell/width)-top)),value);
    return value;
  }
  const apron=splitApron(packet);
  const layers=apron?[...GROUND_MATERIALS,'bed']:GROUND_MATERIALS;
  for(const [material,key] of layers.entries()) {
    const bed=key==='bed'?apron.bed:null;
    const positions=bed?.positions??packet.surfaces[key]??[];
    const fields=bed?.fields??packet.surfaceFields[key];
    const creases=key==='rock'?packet.surfaceEffects?.rockCreases:null;
    for(let i=0,j=0;i<positions.length;i+=9,j+=12) {
      const ax=positions[i],ay=positions[i+1],az=positions[i+2];
      const bx=positions[i+3],by=positions[i+4],bz=positions[i+5];
      const cx=positions[i+6],cy=positions[i+7],cz=positions[i+8];
      const x=Math.floor(((ax+bx+cx)/3-ox)/cellMeters);
      const y=Math.floor(((az+bz+cz)/3-oy)/cellMeters);
      const caveCode=bed?bed.codes[i/3]:CAVE_MATERIALS[packet.visualMaterials?.[y*width+x]]?.code??0;
      paint[(y*width+x)*4]=caveCode||(bed?4:material+1);
      const ux=bx-ax,uy=by-ay,uz=bz-az,vx=cx-ax,vy=cy-ay,vz=cz-az;
      const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
      const target=!packet.cte.embeddedBodyIds?.length&&ny*ny<=cliffNormal*(nx*nx+ny*ny+nz*nz)?steep:ground;
      for(let k=0;k<3;k++){
        const p=i+k*3,f=j+k*4;
        const px=positions[p],py=positions[p+1],pz=positions[p+2];
        const fan=connectedFan(px,pz,x,y);
        const halfX=2*(px-ox)/cellMeters,halfY=2*(pz-oy)/cellMeters;
        const regular=Math.abs(halfX-Math.round(halfX))<1e-7&&Math.abs(halfY-Math.round(halfY))<1e-7;
        // Two strata can have identical XY in a sculpted cell.
        const baseKey=regular&&!apron?fan:`${Math.round(px*1e7)},${Math.round(py*1e7)},${Math.round(pz*1e7)}/${fan}`;
        const crease=creases?.[i/3+k];
        const normalKey=crease?`${baseKey}/${crease}`:baseKey;
        // CTE's ground attributes are uniform. Preserve distinct vertices if
        // a future packet supplies different fields at the same position.
        const fieldKey=fields[f]||fields[f+1]||fields[f+2]||fields[f+3]
          ?`${normalKey}/${fields[f]},${fields[f+1]},${fields[f+2]},${fields[f+3]}`:normalKey;
        const vertexKey=target===steep&&packet.visualMaterials?fieldKey+'/'+caveCode:fieldKey;
        let normal=normalRows.get(normalKey);
        if(!normal)normalRows.set(normalKey,normal=[0,0,0]);
        normal[0]+=nx;
        normal[1]+=ny;
        normal[2]+=nz;
        let index=target.vertices.get(vertexKey);
        if(index===undefined){
          index=target.positions.length/3;
          target.vertices.set(vertexKey,index);
          target.positions.push(px,py,pz);
          target.fields.push(fields[f],fields[f+1],fields[f+2],fields[f+3]);
          target.normalRows.push(normal);
          if(target===steep&&packet.visualMaterials)target.caveCodes.push(caveCode);
        }
        target.indices.push(index);
      }
    }
  }
  const finish=({positions,fields,indices,normalRows,caveCodes})=>({positions,fields,indices,
    ...(caveCodes.some(Boolean)?{caveCodes}:{}),
    normals:normalRows.flatMap(([x,y,z])=>{
      const length=Math.hypot(x,y,z)||1;
      return [x/length,y/length,z/length];
    })});
  paintNeighborhoods(paint,width,height);
  return {...(apron?{bodyRock:apron.walls}:{}),ground:finish(ground),steep:finish(steep),paint,textureWidth,textureHeight};
}
