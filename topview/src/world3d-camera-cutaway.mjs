import {THREE} from '../characters/world-api.mjs';

const coverage=.20;
const edge=.32;
const fadeTime=.16;
const {lerp,smoothstep}=THREE.MathUtils;

export function createCameraCutaway(){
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

  function faded(x,y,z){
    if(!shape.w||y<=shape.z)return false;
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

  function install(material){
    const compile=material.onBeforeCompile;
    const key=material.customProgramCacheKey();
    material.customProgramCacheKey=()=>`${key}|camera-cutaway`;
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
      shader.fragmentShader=`varying vec3 vCutWorld;
        uniform vec3 cutEye,cutAxis;
        uniform vec4 cutShape,cutRear;
        ${shader.fragmentShader}`.replace('#include <alphatest_fragment>',`
        #include <alphatest_fragment>
        if(cutShape.w>0.0 && vCutWorld.y>cutShape.z){
          vec3 fromEye=vCutWorld-cutEye;
          float along=dot(fromEye,cutAxis);
          float behind=dot(vCutWorld.xz,cutRear.xy)-cutRear.z;
          if(along>0.0 && along<cutShape.x && (cutRear.w>0.0 || behind>0.0)){
            float radius=mix(cutShape.y,cutRear.w>0.0?cutRear.w:1.26,along/cutShape.x);
            float distanceToAxis=length(fromEye-cutAxis*along);
            float mask=(1.0-smoothstep(radius-${edge},radius,distanceToAxis))*
              (cutRear.w>0.0?1.0:smoothstep(0.0,.26,behind))*smoothstep(cutShape.z,cutShape.z+.25,vCutWorld.y);
            // Fixed screen coverage, shared by all layers so opacity doesn't stack.
            float threshold=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
            if(threshold>1.0-${1-coverage}*cutShape.w*mask)discard;
          }
        }`);
    };
  }

  return {update,faded,install,get tactical(){return rear.w>0&&shape.w>0;},get active(){return shape.w>0;}};
}

// Gate the shared mask by actual physical eye-to-body intersection. Only the
// visual mask/picking consult it; the collision packet is never modified.
export function tacticalCutawayTarget(collision,position,foot,height,radius){
  if(!collision||!foot||!Number.isFinite(height)||height<=0)return null;
  const eye={x:position.x,y:position.z,z:position.y};
  const center={...foot,z:foot.z+height*.6};
  if(!collision.occluded(eye,center,0,f=>f.kind!=='water'))return null;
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
