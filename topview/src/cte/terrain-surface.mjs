import {MAX_WALK_SLOPE} from './movement.mjs';

const EPS = 1e-7;
const minimumCurveDeviation=.008;
const walkNormal=Math.cos(MAX_WALK_SLOPE);
const lerp = (a,b,t) => a+(b-a)*t;
const clamp = (v,lo,hi) => Math.max(lo,Math.min(hi,v));
const steps = [[0,-1],[1,0],[0,1],[-1,0]];
const edgeKeys = (x,y) => [`cliff:x:${x}:${y}`,`cliff:y:${x+1}:${y}`,`cliff:x:${x}:${y+1}`,`cliff:y:${x}:${y}`];

function tangent(before,center,after) {
  const a=center-before,b=after-center;
  return a*b>0?2*a*b/(a+b):0;
}

function curve(a,b,c,d,t) {
  const u=1-t;
  return u*u*u*a+3*t*u*(u*b+t*c)+t*t*t*d;
}

function linearHeight([a,b,c,d],x,y) {
  return x>=y?a*(1-x)+b*(x-y)+c*y:a*(1-y)+c*x+d*(y-x);
}

/** Bicubic control heights on the authored grid. Protected and hard edges
 * retain the exact linear profile. Everywhere else, both cells derive the
 * same edge tangents from the shared grid vertex and its connected slopes. */
function patch(geometry,i,locked) {
  const {grid:{width},cells,cell,edges,groups,vertex}=geometry;
  const x=i%width,y=Math.floor(i/width);
  const [[a,b,c],[,,d]]=cells[i];
  const corners=[a[2],b[2],c[2],d[2]];
  const [za,zb,zc,zd]=corners;
  if(locked[i]||Math.max(...corners)-Math.min(...corners)<EPS)
    return (u,v)=>linearHeight(corners,u,v);
  const adjacent=steps.map(([dx,dy])=>cell(x+dx,y+dy));
  const keys=edgeKeys(x,y);
  const straight=adjacent.map((index,edge)=>index<0||locked[index]||edges.has(keys[edge]));
  function slopes(vx,vy,z) {
    // Normal derivatives vanish at an independent cliff fan or a void corner.
    if(groups.has(vertex(vx,vy)))return [0,0];
    const nw=cell(vx-1,vy-1),ne=cell(vx,vy-1),sw=cell(vx-1,vy),se=cell(vx,vy);
    if(Math.min(nw,ne,sw,se)<0)return [0,0];
    return [tangent(cells[sw][0][0][2],z,cells[se][0][1][2]),
      tangent(cells[ne][0][0][2],z,cells[se][1][2][2])];
  }
  const [[ax,ay],[bx,by],[cx,cy],[dx,dy]]=[slopes(x,y,za),slopes(x+1,y,zb),slopes(x+1,y+1,zc),slopes(x,y+1,zd)];
  function edge(a,b,dA,dB,straight) {
    if(straight)return [lerp(a,b,1/3),lerp(a,b,2/3)];
    const lo=Math.min(a,b),hi=Math.max(a,b);
    return [clamp(a+dA/3,lo,hi),clamp(b-dB/3,lo,hi)];
  }
  const [ab,ba]=edge(za,zb,ax,bx,straight[0]),[bc,cb]=edge(zb,zc,by,cy,straight[1]);
  const [dc,cd]=edge(zd,zc,dx,cx,straight[2]),[ad,da]=edge(za,zd,ay,dy,straight[3]);
  const lo=Math.min(...corners),hi=Math.max(...corners);
  const aa=clamp(ab+ad-za,lo,hi),bb=clamp(ba+bc-zb,lo,hi);
  const cc=clamp(cd+cb-zc,lo,hi),dd=clamp(dc+da-zd,lo,hi);
  return (u,v)=>curve(curve(za,ab,ba,zb,u),curve(ad,aa,bb,bc,u),
    curve(da,dd,cc,cb,u),curve(zd,dc,cd,zc,u),v);
}

/** Emit subfaces of the original two halves. A linear neighbor receives
 * the same midpoint along any edge split by a curved cell. */
export function cteGroundSurface(geometry,locked) {
  const {grid:{width,cellMeters,origin},cells,cell}=geometry;
  const midpoints=[[.5,0],[1,.5],[.5,1],[0,.5],[.5,.5]];
  locked=locked.slice();
  function sample(faces,i) {
    if(!faces||locked[i])return null;
    const [[a,b,c],[,,d]]=faces,corners=[a[2],b[2],c[2],d[2]];
    const at=patch(geometry,i,locked);
    const curved=midpoints.map(([u,v])=>at(u,v));
    return curved.some((z,j)=>Math.abs(z-linearHeight(corners,...midpoints[j]))>minimumCurveDeviation)?curved:null;
  }
  const heights=cells.map(sample);
  function subfaces(i) {
    const faces=cells[i];
    if(!faces)return null;
    const x=i%width,y=Math.floor(i/width),curved=heights[i];
    const [[a,b,c],[,,d]]=faces,keys=edgeKeys(x,y);
    const corners=[a[2],b[2],c[2],d[2]];
    const mid=midpoints.map(([u,v],j)=>{
      const [dx,dy]=steps[j]??[0,0];
      const neighbor=heights[cell(x+dx,y+dy)];
      if(!curved&&!neighbor)return null;
      const baseline=linearHeight(corners,u,v);
      const fixed=locked[i]||geometry.edges.has(keys[j]);
      const z=curved?.[j]??(fixed?baseline:neighbor?.[(j+2)%4])??baseline;
      return [origin[0]+(x+u)*cellMeters,origin[1]+(y+v)*cellMeters,z];
    });
    return [split(faces[0],[mid[0],mid[1],mid[4]]),split(faces[1],[mid[4],mid[2],mid[3]])];
  }
  function walkable([a,b,c]) {
    const [x,y,z]=b.map((v,i)=>v-a[i]),[u,v,w]=c.map((n,i)=>n-a[i]);
    const vertical=x*v-y*u;
    return vertical>=Math.hypot(y*w-z*v,z*u-x*w,vertical)*(walkNormal-EPS);
  }
  function includingNeighbors(indices){
    const affected=new Set(indices);
    for(const i of indices){
      const x=i%width,y=Math.floor(i/width);
      for(const [dx,dy] of steps){
        const neighbor=cell(x+dx,y+dy);
        if(neighbor>=0)affected.add(neighbor);
      }
    }
    return affected;
  }
  const result=new Array(cells.length);
  let pending=cells.keys();
  // Surface detail must preserve the route lattice's authored steep edges.
  // Linearizing changes only shared edges and their stitched neighbors.
  for(;;){
    const linear=[];
    for(const i of pending){
      const halves=result[i]=subfaces(i);
      if(!halves||locked[i])continue;
      if(halves.some((pieces,half)=>{
        const wasWalkable=walkable(cells[i][half]);
        return pieces.some(piece=>walkable(piece)!==wasWalkable);
      }))linear.push(i);
    }
    if(!linear.length)return result;
    for(const i of linear)locked[i]=true;
    const affected=includingNeighbors(linear);
    for(const i of affected)heights[i]=sample(cells[i],i);
    pending=includingNeighbors(affected);
  }
}

function split(face,[ab,bc,ca]) {
  const [a,b,c]=face;
  if(ab&&bc&&ca)return [[a,ab,ca],[ab,b,bc],[ca,bc,c],[ab,bc,ca]];
  const mids=[ab,bc,ca],pieces=[face];
  for(let edge=0;edge<3;edge++){
    const mid=mids[edge];
    if(!mid)continue;
    const from=face[edge],to=face[(edge+1)%3];
    const index=pieces.findIndex(points=>points.includes(from)&&points.includes(to));
    const tri=pieces[index],k=tri.indexOf(from),other=tri[(k+2)%3];
    pieces.splice(index,1,[from,mid,other],[mid,to,other]);
  }
  return pieces;
}
