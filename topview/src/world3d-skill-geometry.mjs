import {integrateWorld} from './inverse-ballistics.mjs';

const EPS=1e-6;
export const xyz=({x,y,z})=>({x,y,z});
export const add=(a,b,k=1)=>({x:a.x+k*b.x,y:a.y+k*b.y,z:a.z+k*b.z});
export const sub=(a,b)=>add(a,b,-1);
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
const cross=(a,b)=>({x:a.y*b.z-a.z*b.y,y:a.z*b.x-a.x*b.z,z:a.x*b.y-a.y*b.x});
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const length=a=>Math.hypot(a.x,a.y,a.z);
const mix=(a,b,t)=>add(a,sub(b,a),t);

// Compatibility only: old cores and explicitly versioned in-flight v2 casts.
export const legacyRicochet={speed:15,min:2,max:18,reflectionCount:1};
/** 갈라진 세 갈래가 진행 축에서 벌어지는 속도(m/s)와 앞으로 남는 속도의 몫. */
export const tetra={spread:3.4,keep:.85};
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

export function curveContact(segments,part,width,clear){
  const low={x:part.x,y:part.y,z:part.low},high={...low,z:part.high};
  return segments.some(([a,b])=>{
    const contact=segmentPair(a,b,low,high);
    return contact.distance<=part.radius+width*.5&&clear(contact,a,b);
  });
}

// A 120 Hz local chord has less than .09 mm gravity sag at 9.81 m/s².
// Every chord uses the same finite-triangle CCD as the actual world flight.
export function advanceRicochet(state,at,dt,collision,onReflect=()=>{},forces={acceleration:{x:0,y:0,z:-9.81},drag:0}){
  let q={...at},left=dt,elapsed=0;
  const legacy=state.version!==3;
  state.reflectionCount??=legacyRicochet.reflectionCount;
  state.reflections??=[];state.samples??=[xyz(at)];state.vertices??=[xyz(at)];state.elapsed??=0;
  const {acceleration,drag}=forces;
  const move=time=>integrateWorld(q,{x:q.vx,y:q.vy,z:q.vz},acceleration,drag,time);
  const append=p=>{if(length(sub(p,state.samples.at(-1)))>EPS)state.samples.push(xyz(p));};
  const finish=(extra={})=>({at:q,elapsed,invalid:false,done:false,expired:false,...extra});
  for(let attempts=0;left>EPS&&attempts<64;attempts++){
    const budget=legacy?state.distance-state.travelled:Infinity;
    if(budget<=EPS)return finish({expired:true});
    let step=Math.min(left,1/120),next=move(step),travel=length(sub(next,q));
    if(travel>budget){
      let lo=0,hi=step;
      for(let i=0;i<18;i++){
        const mid=(lo+hi)*.5;
        if(length(sub(move(mid),q))>budget)hi=mid;else lo=mid;
      }
      step=lo;next=move(step);travel=length(sub(next,q));
    }
    const hit=collision.sweep(q,next,0,state.version===3?face=>face.kind!=='water':undefined);
    if(hit){
      const time=step*hit.t,arrival=move(time),normal=unitVector(hit.normal);
      const velocity={x:arrival.vx,y:arrival.vy,z:arrival.vz},approach=dot(velocity,normal);
      if(approach>=-EPS)return finish({invalid:true});
      const point=xyz(hit),previous=state.reflections.at(-1);
      if(previous&&length(sub(previous.point,point))<.00004&&time<EPS)return finish({invalid:true});
      state.travelled+=length(sub(point,q));elapsed+=time;left-=time;state.elapsed+=time;
      state.vertices.push(point);append(point);
      if(!legacy&&state.reflections.length>=state.reflectionCount){
        state.terminalContact={point,normal,time:state.elapsed,incoming:velocity,surface:hit.id};
        q={...point,vx:velocity.x,vy:velocity.y,vz:velocity.z};
        onReflect({...hit,velocity,time:state.elapsed,terminal:true});
        return finish({done:true});
      }
      const reflected=add(velocity,normal,-2*approach);
      state.reflections.push({point,normal,time:state.elapsed,incoming:velocity,outgoing:reflected,surface:hit.id});
      q={...point,vx:reflected.x,vy:reflected.y,vz:reflected.z};
      onReflect({...hit,velocity,reflected,time:state.elapsed});
      if(legacy&&state.reflections.length>=state.reflectionCount)return finish({done:true});
      // The outgoing skin prevents recounting this contact while preserving the arc.
      const skin=Math.min(.00004,legacy?state.distance-state.travelled:Infinity),direction=unitVector(reflected);
      q={...add(q,direction,skin),vx:q.vx,vy:q.vy,vz:q.vz};
      state.travelled+=skin;
      continue;
    }
    q=next;state.travelled+=travel;elapsed+=step;left-=step;state.elapsed+=step;append(q);
    if(q.x<collision.bounds[0]||q.y<collision.bounds[1]||q.x>collision.bounds[2]||q.y>collision.bounds[3]||q.z< -18||q.z>75||![q.x,q.y,q.z,q.vx,q.vy,q.vz].every(Number.isFinite))
      return finish({invalid:true});
  }
  return finish({invalid:left>EPS,expired:legacy&&state.distance-state.travelled<=EPS});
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


// Real wave fronts: metres of authored geometry, not a per-segment animation
// beat. The same plan/slices are consumed by combat and the ink renderer.
export const WAVE_FRONT_SPEED=50;
/** 동심파의 파면 속도(m/s)와 팔괘파의 여덟 획이 이어지는 시간(s). */
const RESONANCE_SPEED=18,BAGUA_SECONDS=.5;
export const isWaveShape=shape=>['ricochet','tetra','arcShell','ringShell','baguaWall'].includes(shape?.kind);
const wavePlans=new WeakMap();
export function wavePlan(shape){
  if(wavePlans.has(shape))return wavePlans.get(shape);
  const lines=[];
  const put=(a,b,start,group,width)=>{
    const end=start+length(sub(b,a))/WAVE_FRONT_SPEED;
    if(end>start+EPS)lines.push({a,b,start,end,group,width});
    return end;
  };
  let duration=0,faceAt=null,rise=0;
  if(shape.kind==='ricochet'){
    let prior;
    for(const group of ['outbound','returning'])for(const [a,b] of shape[group]){
      if(prior)duration+=length(sub(a,prior))/WAVE_FRONT_SPEED;
      duration=put(a,b,duration,group,shape.width);prior=b;
    }
  }else if(shape.kind==='tetra'){
    const v=shape.vertices;
    const first=Math.max(...[1,2,3].map(i=>put(v[0],v[i],0,'edge',shape.edgeWidth)));
    duration=Math.max(first,...[[1,2],[2,3],[3,1]].map(([i,j])=>put(v[i],v[j],first,'edge',shape.edgeWidth)));
    faceAt=duration;
  }else if(shape.kind==='arcShell'){
    duration=shape.radius*shape.yaw/WAVE_FRONT_SPEED;
  }else if(shape.kind==='ringShell'){
    duration=shape.radius/RESONANCE_SPEED;
  }else if(shape.kind==='baguaWall'){
    const {at,vertices,width,height}=shape;
    const beat=BAGUA_SECONDS/vertices.length;
    vertices.forEach((v,i)=>{
      const start=i*beat,turn=start+beat*.6,end=start+beat;
      lines.push({a:at,b:v,start,end:turn,group:'ray'+i,width},{a:v,b:vertices[(i+1)%vertices.length],start:turn,end,group:'rim',width});
    });
    duration=BAGUA_SECONDS;rise=height/duration;
  }
  const result={lines,duration:Math.max(EPS,duration),faceAt,rise};
  wavePlans.set(shape,result);return result;
}
// Where a spherical front of radius r meets the place: a band `lift` above the
// ground under it, held on the sphere itself. Beyond a wall, or over a drop the
// sphere does not reach down to, the front stays at its own centre height.
export function spherePoints(shape,r,{floor,wall,lift=0,steps=48}){
  const {at,radius,startAngle=0}=shape,points=[];
  for(let i=0;i<=steps;i++){
    const a=startAngle+i/steps*Math.PI*2,x=Math.cos(a),y=Math.sin(a);
    let flat=r,z=at.z;
    for(let pass=0;pass<2;pass++){
      const ground=floor?.({x:at.x+x*flat,y:at.y+y*flat,z:at.z+Math.min(r,1.2)},i%steps,flat);
      const dz=ground===undefined?0:ground+lift-at.z;
      if(Math.abs(dz)>=r*.97){z=at.z;flat=r;break;}
      z=at.z+dz;flat=Math.sqrt(r*r-dz*dz);
    }
    points.push({x:at.x+x*flat,y:at.y+y*flat,z,open:!wall||r<=wall(i%steps,steps,radius)});
  }
  return points;
}
// Only the newly revealed part is damaging; a lingering drawn line is inert.
// Clipping uses actual XYZ path lengths, including curved ricochet chords.
export function waveSlices(shape,from,to){
  if(!(to>from))return [];
  const result=[];
  for(const line of wavePlan(shape).lines){
    if(line.end<=from||line.start>=to)continue;
    const lo=clamp((from-line.start)/(line.end-line.start)),hi=clamp((to-line.start)/(line.end-line.start));
    if(hi>lo)result.push({...line,a:mix(line.a,line.b,lo),b:mix(line.a,line.b,hi)});
  }
  return result;
}
export function waveShellSlices(shape,from,to){
  const duration=wavePlan(shape).duration;
  const lo=shape.yaw*clamp(from/duration),hi=shape.yaw*clamp(to/duration);
  if(!(hi>lo))return [];
  return [-1,1].map(side=>{
    const angle=(shape.startAngle??0)+side*(lo+hi)/2,{d,right,up}=shape.frame;
    return {...shape,startAngle:0,yaw:(hi-lo)/2,frame:{d:add(add({x:0,y:0,z:0},d,Math.cos(angle)),right,Math.sin(angle)),right:add(add({x:0,y:0,z:0},right,Math.cos(angle)),d,-Math.sin(angle)),up}};
  });
}
