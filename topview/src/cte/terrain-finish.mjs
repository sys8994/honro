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

/** Build a rendering-only material field from the authored faces. */
export function cteTerrainFinish(packet) {
  const {width,height,origin,cellMeters}=packet.cte.grid;
  const [ox,oy]=origin;
  const textureWidth=Math.min(256,width*height);
  const textureHeight=Math.ceil(width*height/textureWidth);
  const paint=new Uint8Array(textureWidth*textureHeight*4);
  const ground={positions:[],fields:[]},steep={positions:[],fields:[]};
  for(const [material,key] of GROUND_MATERIALS.entries()) {
    const positions=packet.surfaces[key]??[];
    const fields=packet.surfaceFields[key];
    for(let i=0,j=0;i<positions.length;i+=9,j+=12) {
      const ax=positions[i],ay=positions[i+1],az=positions[i+2];
      const bx=positions[i+3],by=positions[i+4],bz=positions[i+5];
      const cx=positions[i+6],cy=positions[i+7],cz=positions[i+8];
      const x=Math.floor(((ax+bx+cx)/3-ox)/cellMeters);
      const y=Math.floor(((az+bz+cz)/3-oy)/cellMeters);
      paint[(y*width+x)*4]=material+1;
      const ux=bx-ax,uy=by-ay,uz=bz-az,vx=cx-ax,vy=cy-ay,vz=cz-az;
      const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
      const target=ny*ny<=cliffNormal*(nx*nx+ny*ny+nz*nz)?steep:ground;
      for(let k=0;k<9;k++)target.positions.push(positions[i+k]);
      for(let k=0;k<12;k++)target.fields.push(fields[j+k]);
    }
  }
  // Blocking bits in the second channel mark the two independent faces of an
  // authored wall and keep textures from bleeding between the upper and lower banks.
  for(const {ends:[a,b]} of packet.cte.cliffs) {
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
  paintNeighborhoods(paint,width,height);
  return {ground,steep,paint,textureWidth,textureHeight};
}
