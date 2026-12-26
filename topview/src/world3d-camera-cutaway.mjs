import {THREE} from '../characters/world-api.mjs';

const coverage=.20;
const edge=.32;
const fadeTime=.16;
const {lerp,smoothstep}=THREE.MathUtils;

// Ground, cliffs and closed terrain bodies. The tactical arm stops at them
// and the tactical mask never opens them, on screen or for picking
// (CAMERA_BOUNDS 2026-12-14). Rear aim and chase keep their local mask.
const STRUCTURAL=new Set(['terrainBody','ground','valley','cliff','bank','ramp','stairs','riser','riverbed']);
// A wall or a gate one may walk on is still a built thing to the lens.
export const structuralTerrain=face=>STRUCTURAL.has(face.kind)&&!(face.kind==='terrainBody'&&face.surfaceId?.includes('/solid/'));

// `clean` opens the shoulder corridor completely with a narrow rim, for a frame
// sharp enough to show the remaining dots as noise.
export function createCameraCutaway({clean=false}={}){
  const eye=new THREE.Vector3(),axis=new THREE.Vector3();
  const shape=new THREE.Vector4(); // corridor length, near width, protected floor, fade strength
  const rear=new THREE.Vector4(); // XZ rear direction, plane through actor, tactical end width (0 = aim)
  const uniforms={cutEye:{value:eye},cutAxis:{value:axis},cutShape:{value:shape},cutRear:{value:rear}};
  let strength=0,nearWidth=.72;

  function update(position,target,progress,inside,dt,reducedMotion){
    if(!target){
      strength=0;
      nearWidth=.72;
      shape.w=0;rear.w=0;
      return;
    }
    eye.copy(position);
    const focus=target.point;
    const tactical=target.tactical===true;
    rear.set(tactical?0:Math.sin(target.yaw),tactical?0:Math.cos(target.yaw),0,tactical?target.width:0);
    rear.z=rear.x*focus.x+rear.y*focus.z;
    axis.subVectors(focus,eye);
    const length=axis.length();
    axis.divideScalar(length||1);
    // A distant tactical eye is not part of the local corridor during a blend.
    const wanted=progress*(tactical?1:1-smoothstep(length,8.5,10.5));
    const step=reducedMotion?1:dt/fadeTime;
    strength+=THREE.MathUtils.clamp(wanted-strength,-step,step);
    const width=lerp(.72,1.95,inside),widthStep=step*(1.95-.72);
    nearWidth+=THREE.MathUtils.clamp(width-nearWidth,-widthStep,widthStep);
    shape.set(length,tactical?.48:nearWidth,target.floor,strength);
  }

  // `structural` is a collision face or a flag for a structural surface.
  function faded(x,y,z,structural=false){
    if(!shape.w||y<=shape.z)return false;
    if(rear.w&&(typeof structural==='object'?STRUCTURAL.has(structural?.kind):structural))return false;
    const dx=x-eye.x,dy=y-eye.y,dz=z-eye.z;
    const along=dx*axis.x+dy*axis.y+dz*axis.z;
    const behind=x*rear.x+z*rear.y-rear.z;
    if(along<=0||along>=shape.x||(!rear.w&&behind<=0))return false;
    const radius=lerp(shape.y,rear.w||1.26,along/shape.x);
    const distance=Math.hypot(dx-axis.x*along,dy-axis.y*along,dz-axis.z*along);
    const mask=(1-smoothstep(distance,radius-edge,radius))*(rear.w?1:smoothstep(behind,0,.26))*smoothstep(y,shape.z,shape.z+.25);
    // A whole sample region is selectable. The color dither never decides individual clicks.
    return (1-coverage)*shape.w*mask>.40;
  }

  function install(material,structural=false){
    const compile=material.onBeforeCompile;
    const key=material.customProgramCacheKey();
    material.customProgramCacheKey=()=>`${key}|camera-cutaway${structural?'|structural':''}${clean?'|clean':''}`;
    material.onBeforeCompile=function(shader,renderer){
      compile.call(this,shader,renderer);
      Object.assign(shader.uniforms,uniforms);
      shader.vertexShader=`varying vec3 vCutWorld; uniform vec4 cutShape;\n${shader.vertexShader}`.replace('#include <project_vertex>',`
        vCutWorld=vec3(0.0);
        if(cutShape.w>0.0){
          vec4 cutWorld=vec4(transformed,1.0);
          #ifdef USE_BATCHING
            cutWorld=batchingMatrix*cutWorld;
          #endif
          #ifdef USE_INSTANCING
            cutWorld=instanceMatrix*cutWorld;
          #endif
          vCutWorld=(modelMatrix*cutWorld).xyz;
        }
        #include <project_vertex>`);
      shader.fragmentShader=`${structural?'#define CUT_STRUCTURAL\n':''}varying vec3 vCutWorld;
        uniform vec3 cutEye,cutAxis;
        uniform vec4 cutShape,cutRear;
        ${shader.fragmentShader}`.replace('#include <alphatest_fragment>',`
        #include <alphatest_fragment>
        bool cutOpen=cutShape.w>0.0 && vCutWorld.y>cutShape.z;
        #ifdef CUT_STRUCTURAL
          // The tactical mask (cutRear.w>0) never opens structural terrain.
          cutOpen=cutOpen && cutRear.w<=0.0;
        #endif
        if(cutOpen){
          vec3 fromEye=vCutWorld-cutEye;
          float along=dot(fromEye,cutAxis);
          float behind=dot(vCutWorld.xz,cutRear.xy)-cutRear.z;
          if(along>0.0 && along<cutShape.x && (cutRear.w>0.0 || behind>0.0)){
            float radius=mix(cutShape.y,cutRear.w>0.0?cutRear.w:1.26,along/cutShape.x);
            float distanceToAxis=length(fromEye-cutAxis*along);
            float mask=(1.0-smoothstep(radius-${clean?'(cutRear.w>0.0?'+edge+':.15)':edge},radius,distanceToAxis))*
              (cutRear.w>0.0?1.0:smoothstep(0.0,.26,behind))*smoothstep(cutShape.z,cutShape.z+.25,vCutWorld.y);
            // Fixed screen coverage, shared by all layers so opacity doesn't stack.
            float threshold=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
            if(threshold>1.0-${clean?`(cutRear.w>0.0?${1-coverage}:1.0)`:1-coverage}*cutShape.w*mask)discard;
          }
        }`);
    };
  }

  return {update,faded,install,get tactical(){return rear.w>0&&shape.w>0;},get active(){return shape.w>0;}};
}


// Physical tactical arm (CAMERA_BOUNDS 2026-12-14): the fraction of the arm
// from the focus (start) to the requested eye (end) that a small sphere can
// travel through free space before structural terrain. Simulation XYZ.
// A focus inside rock has no arm: null, and the caller decides.
export function tacticalArmReach(collision,start,end,radius=.2){
  if(!collision?.sweep)return 1;
  if(collision.solidAt(start,structuralTerrain))return null;
  // Beside a steep slope or a wall the sphere grazes the face it slides
  // along; a real obstacle across the arm stops a thinner sphere (still wider
  // than the near plane) almost as early. Only a grazing contact lets the
  // thin sphere go clearly further, and then it measures the arm (CAM-P0).
  let hit=collision.sweep(start,end,radius,structuralTerrain);
  if(hit&&radius>.1){
    const length=Math.hypot(end.x-start.x,end.y-start.y,end.z-start.z);
    const thin=collision.sweep(start,end,.1,structuralTerrain);
    if(!thin||(thin.t-hit.t)*length>1)hit=thin;
  }
  return hit?Math.max(0,hit.t-.01):1;
}

// CAM-P0 (2026-12-15): the least pitch from `requested` up to `max` whose
// whole arm is free (`reachAt(pitch)===1`): coarse 6 degree steps, then
// halving. null when no tilt clears it (a roof, a leaning wall).
export function tacticalClearTilt(reachAt,requested,max=80*Math.PI/180){
  if(reachAt(requested)===1)return requested;
  let low=requested,clear=null;
  for(let p=requested;p<max&&clear===null;){
    p=Math.min(max,p+6*Math.PI/180);
    if(reachAt(p)===1)clear=p;else low=p;
  }
  if(clear!==null)for(let i=0;i<4;i++){const mid=(low+clear)/2;if(reachAt(mid)===1)clear=mid;else low=mid;}
  return clear;
}

// Under the rock of a cave (`roofs.under`) no tilt upwards clears the arm. The
// eye goes the other way: it hangs low and looks along beneath the ceiling, at
// `rest` where the arm is free and lower where the rock comes down. With a wall
// close behind it climbs that wall as far as the ceiling lets it. Returns the
// pitch with the longest arm, preferring the one nearest to `rest`.
export const roofRest=30*Math.PI/180,roofLeast=15*Math.PI/180;
export function tacticalRoofTilt(reachAt,requested,rest=roofRest,least=roofLeast){
  const top=Math.min(requested,rest);let best=top,most=-1;
  for(let p=top;p>=least-1e-6;p-=(top-least)/5||1){
    const reach=reachAt(p);
    if(reach===null)return top;
    if(reach>most+.06){most=reach;best=p;}
    if(reach===1)return best;
  }
  if(most<.45)for(let p=top+.12;p<1.31;p+=.12){const reach=reachAt(p)??0;if(reach>most+.06){most=reach;best=p;}}
  return best;
}

// No structural roof within `height` above this point (a cave, a rock lip
// over a gap). A leaning spire or an arch high overhead is not a roof.
export const openSky=(collision,point,height=8)=>!structureBetween(collision,point,{...point,z:point.z+height});

// Terrain bodies marked `overhead` are the roof of a cave. The tactical eye of
// a focus below one stays below it, also through a skylight: `reach` is the
// share of an arm that does not rise past the roof's upper side, `under` tells
// whether that rock hangs over a point and `within` counts a skylight as cave. null on a map without a roof.
export function overheadRoofs(packet,collision,margin=.6){
  const ids=new Set(packet?.cte?.overheadBodyIds??[]);
  if(!ids.size||!collision)return null;
  const roofs=new Map();
  for(const {id,points} of packet.collision.surfaces){
    if(!ids.has(id))continue;
    if(!roofs.has(id))roofs.set(id,{box:[Infinity,Infinity,-Infinity,-Infinity],crown:[],top:Infinity});
    const {box,crown}=roofs.get(id);
    for(let i=0;i<points.length;i+=9){
      const [ax,ay,az,bx,by,bz,cx,cy,cz]=[0,1,2,3,4,5,6,7,8].map(k=>points[i+k]);
      box[0]=Math.min(box[0],ax,bx,cx);box[1]=Math.min(box[1],ay,by,cy);
      box[2]=Math.max(box[2],ax,bx,cx);box[3]=Math.max(box[3],ay,by,cy);
      const nx=(by-ay)*(cz-az)-(bz-az)*(cy-ay),ny=(bz-az)*(cx-ax)-(bx-ax)*(cz-az),nz=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
      if(nz>.7*Math.hypot(nx,ny,nz))crown.push([(az+bz+cz)/3,nz]);
    }
  }
  for(const roof of roofs.values()){
    // Slivers around a skylight do not lower the whole roof.
    roof.crown.sort((a,b)=>a[0]-b[0]);
    let left=.05*roof.crown.reduce((sum,[,area])=>sum+area,0);
    for(const [z,area] of roof.crown){roof.top=z;if((left-=area)<=0)break;}
  }
  // What hangs from a roof ends inside its rock: it goes up as far as the roof does.
  const rows=[...roofs.values()],tops=rows.map(({box:[a,b,c,d]})=>Math.max(...rows.filter(r=>r.top<Infinity&&r.box[0]<=c&&r.box[2]>=a&&r.box[1]<=d&&r.box[3]>=b).map(r=>r.top)));
  rows.forEach((r,i)=>{if(r.top<Infinity)r.top=tops[i];});
  const hangs=f=>f.kind==='terrainBody'&&ids.has(f.id);
  return {
    under:p=>collision.occluded(p,{...p,z:p.z+400},0,hangs),
    // Below a skylight one is still in the cave: rock most of the way round counts.
    within(p){
      const rock=(x,y)=>this.under({...p,x:p.x+x,y:p.y+y});
      if(rock(0,0))return true;
      if(!rows.some(({box:[a,b,c,d],top})=>p.x>a&&p.x<c&&p.y>b&&p.y<d&&p.z<top))return false;
      let n=0;for(let i=0;i<8;i++)n+=rock(Math.cos(i*Math.PI/4)*9,Math.sin(i*Math.PI/4)*9);
      return n>5;
    },
    reach(start,end){
      let reach=1;
      const dx=end.x-start.x,dy=end.y-start.y,dz=end.z-start.z;
      for(const {box,top} of roofs.values()){
        const level=top-margin;
        if(!Number.isFinite(level)||start.z>=level||end.z<=level)continue;
        let from=(level-start.z)/dz,to=1;
        for(const [a,d,lo,hi] of [[start.x,dx,box[0],box[2]],[start.y,dy,box[1],box[3]]]){
          if(Math.abs(d)<1e-9){if(a<lo||a>hi)to=-1;continue;}
          const s=(lo-a)/d,t=(hi-a)/d;
          from=Math.max(from,Math.min(s,t));to=Math.min(to,Math.max(s,t));
        }
        // From beneath the roof the eye may not leave past its rim above it either.
        const beneath=start.x>=box[0]&&start.x<=box[2]&&start.y>=box[1]&&start.y<=box[3];
        if(beneath)reach=Math.min(reach,(level-start.z)/dz);
        else if(from<to)reach=Math.min(reach,Math.max(0,from));
      }
      return reach;
    },
  };
}

// Whether structural terrain lies between two points, in either direction
// (closed bodies collide one-sided).
export function structureBetween(collision,a,b){
  return !!collision&&(collision.occluded(a,b,0,structuralTerrain)||collision.occluded(b,a,0,structuralTerrain));
}

// The free floor under a focus on the layer nearest the reference height,
// never simply the highest surface of a cave or a floating island.
export function observedLayer(spans,reference){
  if(!spans?.length)return undefined;
  if(!Number.isFinite(reference))return spans.at(-1).z;
  return spans.reduce((a,b)=>Math.abs(b.z-reference)<Math.abs(a.z-reference)?b:a).z;
}

// Gate the shared mask by actual physical eye-to-body intersection. Only the
// visual mask/picking consult it; the collision packet is never modified.
// Structural rock between the eye and the actor is a real occlusion: the
// tactical mask opens only props, decks and foliage. Needles are in no
// collision packet; `veiled(eye,body)` answers for them where a map can tell.
export function tacticalCutawayTarget(collision,position,foot,height,radius,veiled){
  if(!collision||!foot||!Number.isFinite(height)||height<=0)return null;
  const eye={x:position.x,y:position.z,z:position.y};
  const center={...foot,z:foot.z+height*.6};
  if(!collision.occluded(eye,center,0,f=>f.kind!=='water')&&!veiled?.(eye,center))return null;
  if(collision.occluded(eye,center,0,structuralTerrain))return null;
  return {point:new THREE.Vector3(center.x,center.z,center.y),floor:foot.z+.035,
    tactical:true,width:Math.max(.68,Math.min(1.25,Math.hypot(radius||.28,height*.52)+.2))};
}
export function layeredCameraFloor(collision,x,y,z){
  if(!collision)return null;
  const accept=f=>f.kind!=='water'&&f.n.z>0;
  // A free-space eye below a ceiling must not be moved to the roof.
  if(!collision.solidAt({x,y,z}))return collision.support(x,y,z,accept);
  // If the eye is inside a solid, find the actual upward exit, not a
  // different island above that exit.
  const hit=collision.sweep({x,y,z},{x,y,z:z+1000},0,accept);
  return hit?.point??collision.support(x,y,Infinity,accept);
}
