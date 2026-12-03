import {THREE} from '../characters/world-api.mjs';

const coverage=.20;
const edge=.32;
const fadeTime=.16;
const {lerp,smoothstep}=THREE.MathUtils;

export function createCameraCutaway(){
  const eye=new THREE.Vector3(),axis=new THREE.Vector3();
  const shape=new THREE.Vector4(); // corridor length, near width, protected floor, fade strength
  const rear=new THREE.Vector3(); // XZ rear direction and the plane through the actor
  const uniforms={cutEye:{value:eye},cutAxis:{value:axis},cutShape:{value:shape},cutRear:{value:rear}};
  let strength=0,nearWidth=.72;

  function update(position,target,progress,inside,dt,reducedMotion){
    if(!target){
      strength=0;
      nearWidth=.72;
      shape.w=0;
      return;
    }
    eye.copy(position);
    const focus=target.point;
    rear.set(Math.sin(target.yaw),Math.cos(target.yaw),0);
    rear.z=rear.x*focus.x+rear.y*focus.z;
    axis.subVectors(focus,eye);
    const length=axis.length();
    axis.divideScalar(length||1);
    // A distant tactical eye is not part of the local corridor during a blend.
    const wanted=progress*(1-smoothstep(length,8.5,10.5));
    const step=reducedMotion?1:dt/fadeTime;
    strength+=THREE.MathUtils.clamp(wanted-strength,-step,step);
    const width=lerp(.72,1.95,inside),widthStep=step*(1.95-.72);
    nearWidth+=THREE.MathUtils.clamp(width-nearWidth,-widthStep,widthStep);
    shape.set(length,nearWidth,target.floor,strength);
  }

  function faded(x,y,z){
    if(!shape.w||y<=shape.z)return false;
    const dx=x-eye.x,dy=y-eye.y,dz=z-eye.z;
    const along=dx*axis.x+dy*axis.y+dz*axis.z;
    const behind=x*rear.x+z*rear.y-rear.z;
    if(along<=0||along>=shape.x||behind<=0)return false;
    const radius=lerp(shape.y,1.26,along/shape.x);
    const distance=Math.hypot(dx-axis.x*along,dy-axis.y*along,dz-axis.z*along);
    const mask=(1-smoothstep(distance,radius-edge,radius))*smoothstep(behind,0,.26)*smoothstep(y,shape.z,shape.z+.25);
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
        uniform vec3 cutEye,cutAxis,cutRear;
        uniform vec4 cutShape;
        ${shader.fragmentShader}`.replace('#include <alphatest_fragment>',`
        #include <alphatest_fragment>
        if(cutShape.w>0.0 && vCutWorld.y>cutShape.z){
          vec3 fromEye=vCutWorld-cutEye;
          float along=dot(fromEye,cutAxis);
          float behind=dot(vCutWorld.xz,cutRear.xy)-cutRear.z;
          if(along>0.0 && along<cutShape.x && behind>0.0){
            float radius=mix(cutShape.y,1.26,along/cutShape.x);
            float distanceToAxis=length(fromEye-cutAxis*along);
            float mask=(1.0-smoothstep(radius-${edge},radius,distanceToAxis))*
              smoothstep(0.0,.26,behind)*smoothstep(cutShape.z,cutShape.z+.25,vCutWorld.y);
            // Fixed screen coverage, shared by all layers so opacity doesn't stack.
            float threshold=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
            if(threshold>1.0-${1-coverage}*cutShape.w*mask)discard;
          }
        }`);
    };
  }

  return {update,faded,install,get active(){return shape.w>0;}};
}
