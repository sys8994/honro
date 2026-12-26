import {THREE} from '../characters/world-api.mjs';

const coverage=.20;
const edge=.32;
const fadeTime=.16;
const {lerp,smoothstep}=THREE.MathUtils;

// Ground, cliffs and closed terrain bodies. The mask round an actor never opens
// them in the tactical view. The sight window (TERRAIN-PLAY 2026-12-26) opens
// rock bodies, the earth only where one looks out from inside it, and props that
// hang or stand overhead. Rear aim and chase keep their local mask. Physics knows none of it.
const STRUCTURAL=new Set(['terrainBody','ground','valley','cliff','bank','ramp','stairs','riser','riverbed']);
export const structuralTerrain=face=>STRUCTURAL.has(face.kind);
const bodyRock=face=>face.kind==='terrainBody';
const earthen=face=>structuralTerrain(face)&&!bodyRock(face);
const roleOf=face=>bodyRock(face)?'rock':structuralTerrain(face)?'earth':'prop';
// Half axes of the sight window in shares of the half screen: what lies outside
// stays rock, so a cave keeps its walls and its ceiling round the view.
const sightTime=.2,oval=[.90,.94],hanging=2.4;

// `clean` opens the shoulder corridor completely with a narrow rim, for a frame
// sharp enough to show the remaining dots as noise.
export function createCameraCutaway({clean=false}={}){
  const eye=new THREE.Vector3(),axis=new THREE.Vector3();
  const shape=new THREE.Vector4(0,0,0,0); // corridor length, near width, protected floor, fade strength
  const rear=new THREE.Vector4(0,0,0,0); // XZ rear direction, plane through actor, tactical end width (0 = aim)
  const sight=new THREE.Vector4(),clip=new THREE.Matrix4(),seen=new THREE.Vector4(); // floor, depth of the look point, strength
  const uniforms={cutEye:{value:eye},cutAxis:{value:axis},cutShape:{value:shape},cutRear:{value:rear},cutSight:{value:sight},cutClip:{value:clip}};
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

  // `window`: {floor,depth,hidden} of the look point, or null for another lens.
  function look(camera,window,dt,reducedMotion){
    const step=reducedMotion?1:dt/sightTime;
    sight.z+=THREE.MathUtils.clamp((window?.hidden?1:0)-sight.z,-step,step);
    if(window){sight.x=window.floor;sight.y=window.depth;}
    clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  }
  function sighted(x,y,z,role,back){
    if(!(sight.z>.5)||y<=sight.x+(role==='prop'?hanging:.26)||role==='earth'&&!back)return false;
    seen.set(x,y,z,1).applyMatrix4(clip);
    return seen.w>0&&seen.w<sight.y-.35&&Math.hypot(seen.x/seen.w/oval[0],seen.y/seen.w/oval[1])<sight.z*.96;
  }

  // `role` is a collision face or 'rock', 'earth', 'prop'; `back` a surface seen from behind.
  function faded(x,y,z,role='prop',back=false){
    if(typeof role==='object')role=roleOf(role);
    if(sighted(x,y,z,role,back))return true;
    if(!shape.w||y<=shape.z)return false;
    if(rear.w&&role!=='prop')return false;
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

  function install(material,role='prop'){
    const structural=role!=='prop';
    const compile=material.onBeforeCompile;
    const key=material.customProgramCacheKey();
    material.customProgramCacheKey=()=>`${key}|camera-cutaway|${role}${clean?'|clean':''}`;
    material.onBeforeCompile=function(shader,renderer){
      compile.call(this,shader,renderer);
      Object.assign(shader.uniforms,uniforms);
      shader.vertexShader=`varying vec3 vCutWorld; uniform vec4 cutShape,cutSight;\n${shader.vertexShader}`.replace('#include <project_vertex>',`
        vCutWorld=vec3(0.0);
        if(cutShape.w>0.0||cutSight.z>0.0){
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
        uniform vec4 cutShape,cutRear,cutSight;
        uniform mat4 cutClip;
        ${shader.fragmentShader}`.replace('#include <alphatest_fragment>',`
        #include <alphatest_fragment>
        float cutGrain=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
        if(cutSight.z>0.0 && vCutWorld.y>cutSight.x+${role==='prop'?hanging.toFixed(2):'.12'}${role==='earth'?' && !gl_FrontFacing':''}){
          vec4 seen=cutClip*vec4(vCutWorld,1.0);
          float open=(1.0-smoothstep(cutSight.z*.93,cutSight.z,length(seen.xy/seen.w/vec2(${oval}))))*
            (1.0-smoothstep(cutSight.y-.6,cutSight.y-.1,seen.w))${role==='prop'?'':'*smoothstep(cutSight.x+.12,cutSight.x+.4,vCutWorld.y)'};
          if(open>cutGrain+.001)discard;
        }
        bool cutOpen=cutShape.w>0.0 && vCutWorld.y>cutShape.z;
        #ifdef CUT_STRUCTURAL
          // The mask round an actor (cutRear.w>0) never opens structural terrain.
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
            if(cutGrain>1.0-${clean?`(cutRear.w>0.0?${1-coverage}:1.0)`:1-coverage}*cutShape.w*mask)discard;
          }
        }`);
    };
  }

  return {update,look,faded,install,get tactical(){return rear.w>0&&shape.w>0||sight.z>0;},get active(){return shape.w>0||sight.z>0;},get window(){return sight.z;}};
}


// The share of the arm from the look point (start) to the wanted eye (end) that
// a small sphere travels before the earth itself. Rock bodies do not hold the
// arm: the sight window opens them. Simulation XYZ.
export function tacticalArmReach(collision,start,end,radius=.2){
  if(!collision?.sweep)return 1;
  // Beside a steep slope the sphere grazes the face it slides along; only a
  // grazing contact lets a thinner sphere go clearly further.
  let hit=collision.sweep(start,end,radius,earthen);
  if(hit&&radius>.1){
    const length=Math.hypot(end.x-start.x,end.y-start.y,end.z-start.z);
    const thin=collision.sweep(start,end,.1,earthen);
    if(!thin||(thin.t-hit.t)*length>1)hit=thin;
  }
  return hit?Math.max(0,hit.t-.01):1;
}

// The least pitch from `requested` up to `max` whose whole arm is free: coarse
// 6 degree steps, then halving. null when no tilt up to there clears it.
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

// No structural roof within `height` above this point (a cave, a rock lip over a gap).
export const openSky=(collision,point,height=8)=>!structureBetween(collision,point,{...point,z:point.z+height});

// Does rock hide the played ground? The eye inside rock or earth, rock before
// the look point or the actor, or before two of the four sides round them.
export function sightHidden(collision,eye,points,reach=2.2){
  if(!collision?.occluded)return false;
  const hidden=p=>collision.occluded(eye,p,0,bodyRock)||collision.occluded(p,eye,0,structuralTerrain);
  if(collision.solidAt(eye,structuralTerrain)||points.some(hidden))return true;
  // Under a built roof that also hides the actor: a pavilion, a hut.
  const body=points[1],built=f=>f.kind==='prop';
  if(body&&collision.sweep(body,{...body,z:body.z+7},0,f=>built(f)&&f.n.z<0)&&collision.occluded(eye,body,0,built))return true;
  const [q]=points;let n=0;
  for(const [x,y] of [[reach,0],[-reach,0],[0,reach],[0,-reach]]){
    const p={x:q.x+x,y:q.y+y,z:q.z};
    if(!collision.solidAt(p,structuralTerrain)&&hidden(p)&&++n>1)return true;
  }
  return false;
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
// Earth between the eye and the actor is a real occlusion and rock is the sight
// window's: this mask opens only props, decks and foliage. Needles are in no
// collision packet; `veiled(eye,body)` answers for them where a map can tell.
export function tacticalCutawayTarget(collision,position,foot,height,radius,veiled){
  if(!collision||!foot||!Number.isFinite(height)||height<=0)return null;
  const eye={x:position.x,y:position.z,z:position.y};
  const center={...foot,z:foot.z+height*.6};
  if(!collision.occluded(eye,center,0,f=>f.kind!=='water')&&!veiled?.(eye,center))return null;
  if(collision.occluded(eye,center,0,earthen))return null;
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
