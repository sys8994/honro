const EPS=1e-6;
export const xyz=({x,y,z})=>({x,y,z});
export const add=(a,b,k=1)=>({x:a.x+k*b.x,y:a.y+k*b.y,z:a.z+k*b.z});
export const sub=(a,b)=>add(a,b,-1);
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
const cross=(a,b)=>({x:a.y*b.z-a.z*b.y,y:a.z*b.x-a.x*b.z,z:a.x*b.y-a.y*b.x});
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const length=a=>Math.hypot(a.x,a.y,a.z);
const mix=(a,b,t)=>add(a,sub(b,a),t);

export const ricochet={speed:15,min:2,max:18,height:.9,band:1.5};
export const tetra={pitch:45,minSpeed:7.5,maxSpeed:15,delay:.16,spread:3.25,down:-3.8};
export const tetraEdges=[[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]];
export const tetraFaces=[[0,1,2],[0,2,3],[0,3,1],[1,3,2]];

export function closestOnSegment(p,a,b){
  const d=sub(b,a),den=dot(d,d);
  return den>EPS*EPS?add(a,d,clamp(dot(sub(p,a),d)/den)):a;
}

function pair(onShape,onActor){
  return {onShape,onActor,distance:length(sub(onShape,onActor))};
}

function segmentPair(a,b,c,d){
  const u=sub(b,a),v=sub(d,c),w=sub(a,c);
  const uu=dot(u,u),vv=dot(v,v),uv=dot(u,v),uw=dot(u,w),vw=dot(v,w);
  const den=uu*vv-uv*uv;
  let s=den>EPS*EPS?clamp((uv*vw-vv*uw)/den):0;
  const t=vv>EPS*EPS?clamp((uv*s+vw)/vv):0;
  if(uu>EPS*EPS)s=clamp((uv*t-uw)/uu);
  return pair(mix(a,b,s),mix(c,d,t));
}

function triangleProjection(p,a,b,c){
  const ab=sub(b,a),ac=sub(c,a),n=cross(ab,ac),den=dot(n,n);
  if(den<EPS*EPS)return null;
  const at=add(p,n,-dot(sub(p,a),n)/den);
  const q=sub(at,a),u=dot(cross(q,ac),n)/den,v=dot(cross(ab,q),n)/den;
  return u>=-EPS&&v>=-EPS&&u+v<=1+EPS?at:null;
}

function trianglePair(a,b,c,lo,hi){
  const normal=cross(sub(b,a),sub(c,a)),d=sub(hi,lo),den=dot(d,normal);
  if(Math.abs(den)>EPS){
    const t=dot(sub(a,lo),normal)/den;
    if(t>=0&&t<=1){
      const at=add(lo,d,t);
      if(triangleProjection(at,a,b,c))return pair(at,at);
    }
  }
  return [segmentPair(a,b,lo,hi),segmentPair(b,c,lo,hi),segmentPair(c,a,lo,hi),
    ...[lo,hi].flatMap(p=>{const at=triangleProjection(p,a,b,c);return at?[pair(at,p)]:[];})]
    .reduce((a,b)=>a.distance<=b.distance?a:b);
}

export function validTetra(vertices){
  const [a,b,c,d]=vertices;
  return tetraEdges.every(([i,j])=>length(sub(vertices[i],vertices[j]))>=.25)&&
    Math.abs(dot(sub(b,a),cross(sub(c,a),sub(d,a))))>=.6;
}

// The actor axis and radius are the same attack envelope used to receive a shot.
export function tetraContact(shape,part,clear){
  const lo={x:part.x,y:part.y,z:part.low},hi={...lo,z:part.high};
  const {vertices,edgeWidth,faceWidth}=shape;
  for(const [geometry,width,factor] of [[tetraEdges,edgeWidth,1],[tetraFaces,faceWidth,.45]]){
    for(const indices of geometry){
      const [a,b,c]=indices.map(i=>vertices[i]);
      const hit=c?trianglePair(a,b,c,lo,hi):segmentPair(a,b,lo,hi);
      if(hit.distance<=part.radius+width/2&&(!part.grounded||hit.onShape.z>=part.low-width/2)&&clear(hit))return factor;
    }
  }
  return 0;
}

export function bandContact(segments,part,ground,width,clear){
  const top=ground+ricochet.band;
  const dz=Math.max(0,part.low-top,ground-part.high);
  if(part.grounded&&(part.low>=top-EPS||part.high<=ground+EPS)||dz>part.radius)return false;
  const radius=part.grounded?part.radius:Math.sqrt(part.radius**2-dz**2);
  return segments.some(([a,b])=>{
    const at={...closestOnSegment({x:part.x,y:part.y,z:a.z},a,b)};
    if(Math.hypot(at.x-part.x,at.y-part.y)>radius+width/2)return false;
    at.z=clamp(a.z,Math.max(ground,part.low-part.radius),Math.min(top,part.high+part.radius));
    const actor={x:part.x,y:part.y,z:clamp(at.z,part.low+(part.grounded?.018:0),part.high)};
    return clear(pair(at,actor));
  });
}

// Consume the actual distance budget, including the leftover distance after contact.
export function advanceRicochet(state,at,dt,collision,onReflect){
  let q=xyz(at),v={x:at.vx/ricochet.speed,y:at.vy/ricochet.speed,z:0};
  let left=Math.min(state.distance-state.travelled,dt*ricochet.speed);
  // The cap detects a stuck numerical loop; it is never a damage trigger.
  for(let attempts=0;left>EPS&&attempts<32;attempts++){
    const ahead=add(q,v,left),h=collision.sweep(q,ahead,0);
    if(!h){
      if(ahead.x<collision.bounds[0]||ahead.y<collision.bounds[1]||
        ahead.x>collision.bounds[2]||ahead.y>collision.bounds[3])return {at:q,invalid:true};
      q=ahead;state.travelled+=left;left=0;break;
    }
    const dx=h.normal.x,dy=h.normal.y,n=Math.hypot(dx,dy),travel=left*h.t;
    if(n<EPS)return {at:q,invalid:true};
    const normal={x:dx/n,y:dy/n,z:0};
    const approach=dot(v,normal);
    if(approach>=-EPS)return {at:q,invalid:true};
    const vertex=xyz(h),previous=state.vertices.at(-1);
    const merged=state.vertices.length>1&&length(sub(vertex,previous))<.0004;
    if(!merged&&travel<EPS&&state.travelled<EPS)return {at:q,invalid:true};
    v=add(v,normal,-2*approach);
    state.travelled+=travel;left-=travel;
    if(!merged){state.vertices.push(vertex);onReflect(h);}
    // Move along the outgoing ray, so this offset consumes the same budget.
    const offset=Math.min(left,.00004);
    q=add(vertex,v,offset);state.travelled+=offset;left-=offset;
  }
  return {at:{...q,vx:v.x*ricochet.speed,vy:v.y*ricochet.speed,vz:0},
    invalid:left>EPS,done:state.distance-state.travelled<=EPS};
}


export function unitVector(v){
  const magnitude=length(v);
  return magnitude>EPS?{x:v.x/magnitude,y:v.y/magnitude,z:v.z/magnitude}:{x:1,y:0,z:0};
}

export function directionFrame(forward){
  const d=unitVector(forward);
  const right=unitVector(cross(Math.abs(d.z)>.96?{x:0,y:1,z:0}:{x:0,y:0,z:1},d));
  return {d,right,up:cross(d,right)};
}

export const crescentProfile=Array.from({length:5},(_,i)=>({
  forward:.16*Math.sin(Math.PI*i/4)-.025,height:.27*(i/2-1)
}));
export function crescentEdge(at,frame){
  return crescentProfile.map(({forward,height})=>add(add(at,frame.d,forward),frame.up,height));
}

export function shellPoint(shape,yaw,pitch){
  const {d,right,up}=shape.frame,r=shape.radius;
  const flat=r*Math.cos(pitch);
  return add(add(add(shape.at,d,flat*Math.cos(yaw)),right,flat*Math.sin(yaw)),up,r*Math.sin(pitch));
}

export function shellContact(shape,part,clear){
  const axis={x:part.x,y:part.y};
  const near=Math.hypot(axis.x-shape.at.x,axis.y-shape.at.y);
  const reach=shape.radius+shape.width/2+part.radius;
  if(near>reach||part.low-shape.at.z>reach||shape.at.z-part.high>reach)return false;
  const {d,right,up}=shape.frame;
  const roots=Math.sqrt(Math.max(0,shape.radius**2-near**2));
  const heights=[part.low,part.high,clamp(shape.at.z,part.low,part.high),
    clamp(shape.at.z-roots,part.low,part.high),clamp(shape.at.z+roots,part.low,part.high)];
  for(let i=1;i<9;i++)heights.push(part.low+(part.high-part.low)*i/9);
  for(const z of heights){
    const v={...axis,z},direction=sub(v,shape.at);
    const forward=dot(direction,d),side=dot(direction,right),above=dot(direction,up);
    const yaw=clamp(Math.atan2(side,forward),-shape.yaw,shape.yaw);
    const projected=forward*Math.cos(yaw)+side*Math.sin(yaw);
    const pitch=clamp(Math.atan2(above,projected),-shape.pitch,shape.pitch);
    const onShape=shellPoint(shape,yaw,pitch);
    if(part.grounded&&onShape.z<part.low-shape.width*.5)continue;
    if(length(sub(v,onShape))<=part.radius+shape.width*.5&&clear(pair(onShape,v)))return true;
  }
  return false;
}

export function cylinderContact(at,radius,height,part){
  const low=part.low,high=part.high;
  if(part.grounded&&high<=at.z+EPS)return null;
  if(high+part.radius<at.z||low-part.radius>at.z+height)return null;
  const dx=part.x-at.x,dy=part.y-at.y,horizontal=Math.hypot(dx,dy);
  const dz=Math.max(0,at.z-high,low-at.z-height);
  if(part.grounded&&dz>0||Math.max(0,horizontal-radius)**2+dz*dz>part.radius**2)return null;
  const z=clamp(clamp(at.z+height*.5,low,high),at.z,at.z+height);
  const fraction=horizontal>EPS?Math.min(1,radius/horizontal):0;
  return pair({x:at.x+dx*fraction,y:at.y+dy*fraction,z},{x:part.x,y:part.y,z:clamp(z,low,high)});
}

export function wallContact(a,b,width,height,part,clear){
  const at=closestOnSegment({x:part.x,y:part.y,z:a.z},a,b);
  const contact=cylinderContact(at,width/2,height,part);
  return !!contact&&clear(contact);
}

export function transportedFrame(forward,previous){
  const d=unitVector(forward);
  if(!previous)return directionFrame(d);
  const across=add(previous.right,d,-dot(previous.right,d));
  if(length(across)<.03)return directionFrame(d);
  const right=unitVector(across);
  return {d,right,up:cross(d,right)};
}

export function orbitWorldPoint(at,frame,blade,age,scale){
  const phase=blade.phase+age*blade.omega,r=blade.radius/scale*(1+blade.mod*Math.sin(age*2.7+blade.phase));
  return add(add(at,frame.right,r*Math.cos(phase)),frame.up,r*Math.sin(phase));
}

export function spreadDirection(frame,angle,theta){
  return add(add({x:0,y:0,z:0},frame.d,Math.cos(theta)),
    add(add({x:0,y:0,z:0},frame.right,Math.cos(angle)),frame.up,Math.sin(angle)),Math.sin(theta));
}

export function panelContact(vertices,width,part,clear){
  const lo={x:part.x,y:part.y,z:part.low},hi={...lo,z:part.high};
  return [[0,1,2],[0,2,3]].some(row=>{
    const hit=trianglePair(...row.map(i=>vertices[i]),lo,hi);
    return hit.distance<=part.radius+width/2&&clear(hit);
  });
}
