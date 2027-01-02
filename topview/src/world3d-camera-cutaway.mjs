import {THREE} from '../characters/world-api.mjs';
import {isLeaf} from './rebirth/needles.mjs';

const coverage=.20;
const edge=.32;
const fadeTime=.16;
const {lerp,smoothstep}=THREE.MathUtils;

// Ground, cliffs and closed terrain bodies. The mask round an actor never opens
// them in the tactical view. The sight window (TERRAIN-PLAY 2026-12-26) opens
// rock bodies, earth where the played ground lies open behind it, and props that
// hang or stand overhead. Rear aim and chase keep their local mask. Physics knows none of it.
const STRUCTURAL=new Set(['terrainBody','ground','valley','cliff','bank','ramp','stairs','riser','riverbed']);
// A wall or a gate one may walk on is still a built thing to the lens.
export const structuralTerrain=face=>STRUCTURAL.has(face.kind)&&!(face.kind==='terrainBody'&&face.surfaceId?.includes('/solid/'));
const bodyRock=face=>face.kind==='terrainBody'&&structuralTerrain(face);
export const earthen=face=>structuralTerrain(face)&&!bodyRock(face);
const roleOf=face=>bodyRock(face)?'rock':structuralTerrain(face)?'earth':'prop';
// Half size of the sight window in shares of the half screen: what lies outside
// stays rock, so a cave keeps its walls and its ceiling round the view.
const sightTime=.2,frame=[1.02,1.04],lens=[4,8],hanging=2.4,tall=2.5,head=1.9,chest=1.5;
// The rim is a broken edge that belongs to the rock, never a round hole in the
// picture: it runs near the border of the screen and in and out with the stone.
// Rock right before the lens is only a black frame, and goes altogether.
const rim=(x,y,z)=>.1*Math.sin(x*1.9+1.7*Math.sin(y*1.3+z*.7))+.07*Math.sin(z*2.7+1.4*Math.sin(x*2.1-y*1.1))+.045*Math.sin(y*5.3+x*3.1-z*4.3)+.03*Math.sin(x*13.1+2*Math.sin(z*9.7+y*7.9));
const reachOf=(x,y,z,sx,sy,depth)=>(Math.sqrt(Math.hypot((sx/frame[0])**2,(sy/frame[1])**2))+Math.abs(rim(x,y,z)))*lerp(.6,1,smoothstep(depth,...lens));
const rimCode=`float cutReach(vec3 p,vec2 s,float depth){
    float rim=.1*sin(p.x*1.9+1.7*sin(p.y*1.3+p.z*.7))+.07*sin(p.z*2.7+1.4*sin(p.x*2.1-p.y*1.1))+.045*sin(p.y*5.3+p.x*3.1-p.z*4.3)+.03*sin(p.x*13.1+2.0*sin(p.z*9.7+p.y*7.9));
    s/=vec2(${frame.map(v=>v.toFixed(2))});return (sqrt(length(s*s))+abs(rim))*mix(.6,1.0,smoothstep(${lens.map(v=>v.toFixed(1))},depth));
  }`;
// Heights over the played floor at which a line of sight may come out of the
// earth, and how near to the eye the earth, and what grows on it, dissolves.
const levels=[.25,.9,1.5,2.1],near=[1,2.5],nearProp=[2,4.5];
// Over the shoulder only what stands against the lens itself dissolves, by its distance and in no shape.
const nearLens=[.7,1.5];
const blank=new THREE.DataTexture(new Uint16Array([THREE.DataUtils.toHalfFloat(9999)]),1,1,THREE.RedFormat,THREE.HalfFloatType);
blank.needsUpdate=true;
// How freely the line from the eye through `at` comes out over the played floor.
const landCode=`uniform sampler2D cutLand;uniform vec4 cutFrame;uniform vec3 cutFrom;
  float cutTop(vec2 at){return texture2D(cutLand,(at+cutFrame.xy)*cutFrame.zw).r;}
  float cutFree(vec3 at){
    vec3 ray=at-cutFrom;float free=0.0;
    if(ray.y>-1e-3)return 0.0;
    for(int i=0;i<4;i++){
      float y=cutSight.x+(i==0?${levels.map((v,i)=>v.toFixed(2)+(i<2?`:i==${i+1}?`:i<3?':':'')).join('')});
      if(y>at.y-.1)break;
      free=max(free,smoothstep(0.0,.25,y-cutTop(cutFrom.xz+ray.xz*(y-cutFrom.y)/ray.y)));
    }
    return free;
  }`;

// `clean` opens the shoulder corridor completely with a narrow rim, for a frame
// sharp enough to show the remaining dots as noise.
// `land` is the height picture of the earth (world3d-land.mjs).
export function createCameraCutaway({clean=false,land=null}={}){
  const eye=new THREE.Vector3(),axis=new THREE.Vector3();
  const shape=new THREE.Vector4(0,0,0,0); // corridor length, near width, protected floor, fade strength
  const rear=new THREE.Vector4(0,0,0,0); // XZ rear direction, plane through actor, tactical end width (0 = aim)
  const from=new THREE.Vector3(),sight=new THREE.Vector4(0,0,0,0),clip=new THREE.Matrix4(),seen=new THREE.Vector4(); // floor, depth of the look point, strength, tactical lens
  // How far the shoulder corridor may open earth: not at all where the eye looks over it, but for what stands right before the lens.
  const earth={value:1};
  // Whether the sight window opens the ground and what stands on it too, or a hung rock alone.
  const stand={value:1};
  // How much a crown over the actor thins out. Whole tufts go, most round the middle of the view and none at its
  // border, so a grove stays a grove and has no hole in it.
  const leaf={value:0};
  const close={value:0};
  const uniforms={cutLeaf:leaf,cutClose:close,cutEye:{value:eye},cutEarth:earth,cutStand:stand,cutAxis:{value:axis},cutShape:{value:shape},cutRear:{value:rear},cutSight:{value:sight},cutClip:{value:clip},
    cutLand:{value:land?.texture??blank},cutFrame:{value:land?.frame??new THREE.Vector4()},cutFrom:{value:from}};
  let strength=0,nearWidth=.72;

  function update(position,target,progress,inside,dt,reducedMotion){
    if(!target){
      strength=0;
      nearWidth=.72;
      earth.value=1;leaf.value=0;
      shape.w=0;rear.w=0;
      return;
    }
    const fresh=!shape.w;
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
    leaf.value+=THREE.MathUtils.clamp((tactical?1:0)-leaf.value,-step,step);
    const width=lerp(.72,1.95,inside),widthStep=step*(1.95-.72);
    nearWidth+=THREE.MathUtils.clamp(width-nearWidth,-widthStep,widthStep);
    shape.set(length,tactical?.48:nearWidth,target.floor,strength);
    // Ground is a skin over nothing. Where the line to the actor runs clear above
    // it, opening the rise behind him would only show the void beneath.
    const buried=!land||[0,.15,.3,.45,.6,.75,.9].some(t=>eye.y+axis.y*length*t-land.height(eye.x+axis.x*length*t,eye.z+axis.z*length*t)<.12);
    earth.value=fresh?+buried:earth.value+THREE.MathUtils.clamp(buried-earth.value,-step,step);
  }

  // `window`: {floor,depth,hidden} of the look point, or null for another lens.
  function look(camera,window,dt,reducedMotion,shoulder=false){
    close.value=shoulder?1:0;
    const step=reducedMotion?1:dt/sightTime;
    if(window?.hidden){const all=window.hidden==='rock'?0:1;stand.value=sight.z>0?stand.value+THREE.MathUtils.clamp(all-stand.value,-step,step):all;}
    sight.z+=THREE.MathUtils.clamp((window?.hidden?1:0)-sight.z,-step,step);
    if(window){sight.x=window.floor;sight.y=window.depth;}
    sight.w=window&&land?1:0;
    from.copy(camera.position);
    clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  }
  function free(x,y,z){
    const dx=x-from.x,dy=y-from.y,dz=z-from.z;
    if(!land||dy>-1e-3)return false;
    return levels.some(v=>{
      const h=sight.x+v,t=(h-from.y)/dy;
      return h<=y-.1&&h-land.height(from.x+dx*t,from.z+dz*t)>.125;
    });
  }
  function sighted(x,y,z,role,back){
    const [close,clear]=role==='prop'?nearProp:near;
    if(sight.w&&role!=='rock'&&(role==='earth'&&back||Math.hypot(x-from.x,y-from.y,z-from.z)<(close+clear)/2))return true;
    if(!(sight.z>.5)||y<=sight.x+(role==='prop'?0:.26))return false;
    seen.set(x,y,z,1).applyMatrix4(clip);
    if(!(seen.w>0&&seen.w<sight.y-.35&&reachOf(x,y,z,seen.x/seen.w,seen.y/seen.w,seen.w)<sight.z*.98))return false;
    if(role==='rock')return true;
    if(stand.value<.5)return false;
    if(role==='earth')return free(x,y,z);
    // What stands on earth that opens goes with it. A lamp, a jar or a tuft is asked once, where it stands, and stays or
    // goes whole; what is broader, under each of its points. What is taller than a lamp is asked at a man's height as well, all of it,
    // and the cover of reeds and grass, which has no height of its own to tell, at his chest.
    return land&&land.height(x,z)>sight.x+.6?(free(x,land.height(x,z),z)||y>land.height(x,z)+tall&&free(x,land.height(x,z)+head,z)):y>sight.x+hanging;
  }

  // `role` is a collision face or 'rock', 'earth', 'prop'; `back` a surface seen from behind.
  function faded(x,y,z,role='prop',back=false){
    if(typeof role==='object')role=roleOf(role);
    if(close.value&&Math.hypot(x-from.x,y-from.y,z-from.z)<(nearLens[0]+nearLens[1])/2)return true;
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
    return (1-coverage)*shape.w*mask*(role==='earth'?Math.max(earth.value,1-smoothstep(along,.8,1.3)):1)>.40;
  }

  function install(material,role='prop'){
    const structural=role!=='prop',leafy=!structural&&isLeaf(material.name);
    // What is painted over this surface opens with it.
    material.userData.cutAs=other=>install(other,role);
    const compile=material.onBeforeCompile;
    const key=material.customProgramCacheKey();
    material.customProgramCacheKey=()=>`${key}|camera-cutaway|${role}${clean?'|clean':''}${leafy?'|leafy':''}`;
    material.onBeforeCompile=function(shader,renderer){
      compile.call(this,shader,renderer);
      Object.assign(shader.uniforms,uniforms);
      shader.vertexShader=`varying vec3 vCutWorld;${role==='prop'?'attribute float cutTall;varying vec3 vCutFoot;':''} uniform vec4 cutShape,cutSight;uniform float cutClose;\n${shader.vertexShader}`.replace('#include <project_vertex>',`
        vCutWorld=vec3(0.0);${role==='prop'?'vCutFoot=vec3(0.0);':''}
        if(cutShape.w>0.0||cutSight.z>0.0||cutSight.w>0.0||cutClose>0.0){
          vec4 cutWorld=vec4(transformed,1.0),cutRoot=vec4(0.0,0.0,0.0,1.0);
          #ifdef USE_BATCHING
            cutWorld=batchingMatrix*cutWorld;cutRoot=batchingMatrix*cutRoot;
          #endif
          #ifdef USE_INSTANCING
            cutWorld=instanceMatrix*cutWorld;cutRoot=instanceMatrix*cutRoot;
          #endif
          vCutWorld=(modelMatrix*cutWorld).xyz;
          ${role==='prop'?`
          #if defined(USE_INSTANCING) || defined(USE_BATCHING)
            vCutFoot=vec3((modelMatrix*cutRoot).xz,cutTall);
          #else
            vCutFoot.z=-1.0;
          #endif
          `:''}
        }
        #include <project_vertex>`);
      shader.fragmentShader=`${structural?'#define CUT_STRUCTURAL\n':''}varying vec3 vCutWorld;${role==='prop'?'varying vec3 vCutFoot;':''}
        uniform vec3 cutEye,cutAxis;uniform float cutEarth;
        uniform vec4 cutShape,cutRear,cutSight;uniform float cutStand,cutLeaf,cutClose;
        uniform mat4 cutClip;
        ${role==='rock'?'uniform vec3 cutFrom;':landCode}${rimCode}
        ${shader.fragmentShader}`.replace('#include <alphatest_fragment>',`
        #include <alphatest_fragment>
        float cutGrain=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
        if(cutClose>0.0&&1.0-smoothstep(${nearLens.map(v=>v.toFixed(1))},distance(vCutWorld,cutFrom))>cutGrain+.001)discard;
        ${role==='rock'?'':`if(cutSight.w>0.0){
          // Seen from inside, earth is no wall; near the eye it dissolves.
          if(${role==='earth'?'!gl_FrontFacing || ':''}1.0-smoothstep(${(role==='earth'?near:nearProp).map(v=>v.toFixed(1))},distance(vCutWorld,cutFrom))>cutGrain+.001)discard;
        }`}
        if(cutSight.z>0.0 && vCutWorld.y>cutSight.x+${role==='prop'?'0.0':'.12'}){
          vec4 seen=cutClip*vec4(vCutWorld,1.0);
          float open=(1.0-smoothstep(cutSight.z*.965,cutSight.z,cutReach(vCutWorld,seen.xy/seen.w,seen.w)))*
            (1.0-smoothstep(cutSight.y-.6,cutSight.y-.1,seen.w));
          ${role==='prop'?`if(open>0.0){
            vec2 stands=vCutFoot.z>0.0?vCutFoot.xy:vCutWorld.xz;float ground=cutTop(stands);
            float up=vCutFoot.z==0.0?${chest.toFixed(1)}:(vCutFoot.z>0.0?vCutFoot.z:vCutWorld.y-ground)>${tall.toFixed(1)}?${head.toFixed(1)}:0.0;
            open*=ground>cutSight.x+.6?max(cutFree(vec3(stands.x,ground,stands.y)),up>0.0?cutFree(vec3(stands.x,ground+up,stands.y)):0.0):step(cutSight.x+${hanging.toFixed(2)},vCutWorld.y);}`:
            `open*=smoothstep(cutSight.x+.12,cutSight.x+.4,vCutWorld.y);`}
          ${role==='earth'?'if(open>0.0)open*=cutFree(vCutWorld);':''}${role==='rock'?'':'open*=cutStand;'}
          if(open*1.01>cutGrain+.001)discard;
        }
        ${leafy?`if(cutLeaf>0.0 && vCutWorld.y>cutSight.x+2.0){
          vec4 seen=cutClip*vec4(vCutWorld,1.0);
          vec3 tuft=floor(vCutWorld*2.4);
          float lot=fract(sin(dot(tuft,vec3(12.9898,78.233,37.719)))*43758.5453);
          if(seen.w<cutSight.y && lot<cutLeaf*.92*(1.0-smoothstep(.3,1.1,length(seen.xy/seen.w))))discard;
        }`:''}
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
              (cutRear.w>0.0?1.0:smoothstep(0.0,.26,behind))*smoothstep(cutShape.z,cutShape.z+.25,vCutWorld.y)${role==='earth'?'*max(cutEarth,1.0-smoothstep(.8,1.3,along))':''};
            // Fixed screen coverage, shared by all layers so opacity doesn't stack.
            if(cutGrain>1.0-${clean?`(cutRear.w>0.0?${1-coverage}:1.0)`:1-coverage}*cutShape.w*mask)discard;
          }
        }`);
    };
  }

  return {update,look,faded,install,solid:createSolid(uniforms,sight,land),get tactical(){return rear.w>0&&shape.w>0||sight.z>0||sight.w>0;},get active(){return shape.w>0||sight.z>0||sight.w>0||close.value>0;},get window(){return sight.z;}};
}


// What stands for the earth while the eye is in it: a dim relief of the hill
// overhead, laid at the height of the played floor. It keeps the shape of the
// land readable and never looks like ground to stand on. Drawn only where no
// line of sight comes out.
function createSolid(uniforms,sight,used){
  if(!used)return null;
  const material=new THREE.MeshBasicMaterial({color:0xffffff,fog:false});
  material.customProgramCacheKey=()=>'camera-solid';
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader='varying vec3 vCutWorld;\n'+shader.vertexShader.replace('#include <project_vertex>','vCutWorld=(modelMatrix*vec4(transformed,1.0)).xyz;\n#include <project_vertex>');
    shader.fragmentShader='varying vec3 vCutWorld;uniform vec4 cutSight;'+landCode+shader.fragmentShader.replace('#include <color_fragment>',`
      // The height field clamps its edge texels. They have no continuation
      // across an open valley outside the surveyed ground.
      vec2 uvCut=(vCutWorld.xz+cutFrame.xy)*cutFrame.zw;
      if(any(lessThan(uvCut,vec2(0.)))||any(greaterThan(uvCut,vec2(1.))))discard;
      float cutDeep=cutTop(vCutWorld.xz)-vCutWorld.y;
      if(cutDeep<.02)discard;
      vec2 e=vec2(.6,0.0),at=vCutWorld.xz;
      vec3 slope=normalize(vec3(cutTop(at-e.xy)-cutTop(at+e.xy),1.6,cutTop(at-e.yx)-cutTop(at+e.yx)));
      float lit=max(0.0,dot(slope,normalize(vec3(-.55,.62,.35))));
      float line=abs(fract(cutDeep*.5+.5)-.5)*2.0,wide=max(fwidth(cutDeep),1e-4);
      diffuseColor.rgb=vec3(.0022,.0030,.0029)*(.5+1.6*lit)*(1.0+.5*(1.0-smoothstep(0.0,wide*1.6,line))*step(wide,.8))
        *(1.0+1.6*exp(-cutDeep*1.4));`);
  };
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),material);
  mesh.name='Inside of the earth';mesh.frustumCulled=false;mesh.visible=false;mesh.raycast=()=>{};mesh.renderOrder=890;
  mesh.userData.follow=(look,reach)=>{
    // Over the shoulder the eye may stand in the bank behind an actor. This lies under the land, so only an opening shows it.
    const {cutFrom:{value:from},cutShape:{value:shape},cutRear:{value:rear}}=uniforms,shoulder=sight.w<=0&&shape.w>0&&!rear.w;
    mesh.visible=shoulder||sight.w>0&&[[0,0],[2,0],[-2,0],[0,2],[0,-2]].some(([x,z])=>from.y-used.height(from.x+x,from.z+z)<near[1]);
    if(mesh.visible){mesh.position.set(look.x,(shoulder?shape.z:sight.x)-.02,look.z);mesh.scale.setScalar(reach);mesh.updateMatrixWorld();}
  };
  return mesh;
}

// No structural roof within `height` above this point (a cave, a rock lip over a gap).
export const openSky=(collision,point,height=8)=>!structureBetween(collision,point,{...point,z:point.z+height});

// Does rock or earth hide the played ground? The eye inside it, rock or earth before
// the look point or the actor, or before two of the four sides round them, or a rock
// before three of eight sides farther out ('rock': the ground and what stands on it stay).
export function sightHidden(collision,eye,points,reach=2.2){
  if(!collision?.occluded)return false;
  const hidden=p=>collision.occluded(eye,p,0,bodyRock)||collision.occluded(p,eye,0,structuralTerrain);
  if(collision.solidAt(eye,structuralTerrain)||points.some(hidden))return true;
  // The actor or the eye itself under a built roof, and built things between them: a pavilion, a hut, a tower one walks round.
  const body=points[1],built=f=>f.kind==='prop'||f.kind==='terrainBody'&&!structuralTerrain(f),roofed=(p,top)=>collision.sweep(p,{...p,z:top},0,f=>built(f)&&f.n.z<0);
  if(body&&(roofed(body,body.z+7)||roofed(eye,eye.z+10))&&collision.occluded(eye,body,0,built))return true;
  const [q]=points;let n=0;
  for(const [x,y] of [[reach,0],[-reach,0],[0,reach],[0,-reach]]){
    const p={x:q.x+x,y:q.y+y,z:q.z};
    if(!collision.solidAt(p,structuralTerrain)&&hidden(p)&&++n>1)return true;
  }
  // A rock hung before the lens may miss the actor and still fill the picture: three of eight sides farther out,
  // or two where it hangs in the near half of the way.
  n=0;
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4,p={x:q.x+Math.cos(a)*reach*2,y:q.y+Math.sin(a)*reach*2,z:q.z};
    if(collision.solidAt(p,structuralTerrain)&&(p.z+=2.6,collision.solidAt(p,structuralTerrain))||!collision.occluded(eye,p,0,bodyRock))continue; // over a bank or a stair
    n+=collision.occluded(eye,{x:(eye.x+p.x)/2,y:(eye.y+p.y)/2,z:(eye.z+p.z)/2},0,bodyRock)?2:1;
    if(n>2)return 'rock';
  }
  return false;
}

// Whether the line from a body to the eye brushes along a slope, through the grass
// and shrubs that stand on it. `land` is the height picture. XYZ points.
export function sightGrazes(land,eye,body,margin=1){
  if(!land)return false;
  for(let i=3;i<14;i++){
    const t=i/14,x=body.x+(eye.x-body.x)*t,y=body.y+(eye.y-body.y)*t;
    if(body.z+(eye.z-body.z)*t-land.height(x,y)<margin)return true;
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

// Whether a body is really lost to the eye: nearly all of five points on it, never a
// post, a rail or a corner that only crosses it. `blocked(point)` tells of one point;
// what has been opened stays open until the body shows half.
export function bodyHidden(blocked,eye,foot,height,opened=false){
  const dx=foot.x-eye.x,dy=foot.y-eye.y,span=Math.hypot(dx,dy)||1,side=.12*height;
  let n=0;
  for(const [across,up] of [[0,.18],[0,.6],[0,.92],[-side,.6],[side,.6]])
    if(blocked({x:foot.x-dy/span*across,y:foot.y+dx/span*across,z:foot.z+height*up}))n++;
  return n>=(opened?3:4);
}

// Gate the shared mask by actual physical eye-to-body intersection. Only the
// visual mask/picking consult it; the collision packet is never modified.
// Earth between the eye and the actor is a real occlusion and rock is the sight
// window's: this mask opens only props, decks and foliage. Needles are in no
// collision packet; `veiled(eye,body)` answers for them where a map can tell.
export function tacticalCutawayTarget(collision,position,foot,height,radius,veiled,opened){
  if(!collision||!foot||!Number.isFinite(height)||height<=0)return null;
  const eye={x:position.x,y:position.z,z:position.y};
  const center={...foot,z:foot.z+height*.6};
  if(!bodyHidden(p=>collision.occluded(eye,p,0,f=>f.kind!=='water'),eye,foot,height,opened)&&!veiled?.(eye,center))return null;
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
