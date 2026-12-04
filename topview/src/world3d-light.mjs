import {THREE} from '../characters/world-api.mjs';
import {afternoon,readWorldLook} from './world3d-look.mjs';
import {propShadowLayer} from './world3d-prop-batches.mjs';

const reference={
  sun:0xf5ecd8, strength:2.12, direction:[-15,26,8],
  sky:0xe3e4d8, ground:0x57655a, fill:1.49, exposure:.88,
  fog:0x46544d, near:28, far:106,
};

const firstAfternoon={
  sun:0xffead0, strength:2.26, direction:[-.65,.93,-.54],
  sky:0xdbe4ec, ground:0x7f8e8b, fill:1.23, exposure:.92,
  fog:0x626f71, near:23, far:89,
};
const tavern={
  sun:0xffc991,strength:2.16,direction:[-.75,.7,.52],
  sky:0xb8c8e4,ground:0xa2a794,fill:1.52,exposure:1.055,
  fog:0x778381,near:19,far:76,shadow:.76,practical:.85,
  backdrop:{zenith:0x405265,horizon:0x858484,ridgeTint:0x526665,ridgeShade:0x37484b,
    ridgeMist:0x718385,accent:0xc89871,stars:0,warmth:.42,moon:false},
};
const nightTrail={
  sun:0xcbdcee,strength:1.77,direction:[-.57,.63,-.5],
  sky:0xa3bddb,ground:0x879395,fill:1.47,exposure:1.10,
  fog:0x4d6378,near:13,far:57,shadow:.68,practical:0,
  backdrop:{zenith:0x233448,horizon:0x536678,ridgeTint:0x485b63,ridgeShade:0x273544,
    ridgeMist:0x4a5c69,accent:0x8ca7c5,stars:.08,warmth:0,moon:false},
};

export function worldLight(world, renderer, landscape, props, artLamp=null, canonical=false, still=null) {
  const query=new URLSearchParams(still?'':location.search);
  const pass=query.get('artPass')??'E';
  const artQ=query.get('artq')!=='0'&&query.get('artqLook')!=='0';
  const original=pass==='A';
  const casters=query.get('artCasters');
  const casting=!original&&pass!=='B'&&casters!=='off';
  const contact=pass==='D'||pass==='E';
  const air=pass==='E';
  const initial=query.get('artGrade')==='initial';
  const followsClock=!query.has('artPass')&&!initial;
  const preview=still?.look.preset??query.get('look');
  const liveCasters=casting&&(canonical||casters==='all'||initial&&casters!=='props');
  const style=original?reference:initial?firstAfternoon:afternoon;
  const fog=air?style:reference;
  world.fog=new THREE.Fog(fog.fog,fog.near,fog.far);
  const hemisphere=new THREE.HemisphereLight(style.sky,style.ground,style.fill);
  const sun=new THREE.DirectionalLight(style.sun,style.strength);
  sun.position.fromArray(style.direction);
  world.add(hemisphere,sun);
  renderer.toneMapping=query.get('artTone')==='agx'?THREE.AgXToneMapping:THREE.NeutralToneMapping;
  renderer.toneMappingExposure=style.exposure;

  const depthSize=query.get('artShadow')==='2048'?2048:1024;
  const shadow=sun.shadow;
  const direction=new THREE.Vector3().fromArray(style.direction).normalize();
  const viewDirection=new THREE.Vector3();
  const nearFocus=new THREE.Vector3();
  let centerHeight=0,shadowExtent=0,lastDepth=-Infinity,lastRestDepth=-Infinity;
  let lightDistance=1, minutes, profile, lastSky, lastBlend, entryLook;
  function projectDepth(extent){
    sun.position.copy(direction).multiplyScalar(lightDistance).add(sun.target.position);
    Object.assign(shadow.camera,{left:-extent,right:extent,top:extent,bottom:-extent,
      near:Math.max(.2,lightDistance-extent*2),far:lightDistance+extent*2});
    shadow.camera.updateProjectionMatrix();
    shadow.needsUpdate=true;
  }
  if(casting){
    sun.castShadow=true;
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=THREE.PCFShadowMap;
    shadow.mapSize.set(depthSize,depthSize);
    shadow.bias=-.00018;
    shadow.normalBias=.034;
    shadow.radius=initial?1.25:1.05;
    shadow.intensity=initial?.87:.81;
    // World-space extents keep the light and its texels fixed while the player pans.
    const bounds=new THREE.Box3().setFromObject(landscape).expandByObject(props);
    const sphere=bounds.getBoundingSphere(new THREE.Sphere());
    const extent=still?.shadow.extent??sphere.radius+1;
    centerHeight=(bounds.min.y+bounds.max.y)*.5;
    if(still)sun.target.position.fromArray(still.shadow.center);
    else sun.target.position.copy(sphere.center);
    lightDistance=extent*2;
    world.add(sun.target);
    projectDepth(extent);
    // Relief occludes sunlight over the ramp and the lower bank. Water stays out of the pass.
    for(const mesh of landscape.children){
      mesh.castShadow=['cliff','bank','riser','cteGround','cteSteep'].includes(mesh.userData.terrain);
    }
    shadow.autoUpdate=liveCasters&&!canonical;
    shadow.needsUpdate=true;
  }

  const marked=new WeakSet();
  let shadowCalls=0,shadowTriangles=0,shadowBakes=0;
  let lastShadowCalls=0,lastShadowTriangles=0,shadowSubmitMs=0;
  const drawShadow=renderer.shadowMap.render.bind(renderer.shadowMap);
  if(casting){
    renderer.info.autoReset=false;
    renderer.shadowMap.render=(lights,scene,camera)=>{
      // The depth pass uses the light frustum, but Three checks layer masks
      // against the main camera. Keep static prop casters exclusive to this pass.
      const mask=camera.layers.mask;
      const start=performance.now();
      camera.layers.enable(propShadowLayer);
      try{drawShadow(lights,scene,camera);}
      finally{camera.layers.mask=mask;}
      shadowCalls=renderer.info.render.calls;
      shadowTriangles=renderer.info.render.triangles;
      shadowSubmitMs=shadowCalls?performance.now()-start:0;
      if(shadowCalls){
        shadowBakes++;
        lastShadowCalls=shadowCalls;
        lastShadowTriangles=shadowTriangles;
      }
    };
  }
  const nextDirection=new THREE.Vector3(), targetDirection=new THREE.Vector3(), tint=new THREE.Color();
  function mixLook(left,right,mix){
    const number=key=>THREE.MathUtils.lerp(left[key],right[key],mix);
    const blendHex=(from,to)=>tint.setHex(from).lerp(new THREE.Color(to),mix).getHex();
    return {...left,...Object.fromEntries(['strength','fill','exposure','near','far','shadow','practical'].map(key=>[key,number(key)])),
      ...Object.fromEntries(['sun','sky','ground','fog'].map(key=>[key,blendHex(left[key],right[key])])),
      direction:left.direction.map((v,i)=>THREE.MathUtils.lerp(v,right.direction[i],mix)),
      backdrop:{...left.backdrop,...Object.fromEntries(['zenith','horizon','ridgeTint','ridgeShade','ridgeMist','accent'].map(key=>[
        key,blendHex(left.backdrop[key]??left.backdrop.ridgeTint,right.backdrop[key]??right.backdrop.ridgeTint)])),
        warmth:THREE.MathUtils.lerp(left.backdrop.warmth,right.backdrop.warmth,mix),
        stars:THREE.MathUtils.lerp(left.backdrop.stars,right.backdrop.stars,mix)}};
  }
  function useLook(scene,battle,sky){
    let {left,right,mix,minutes:at,profile:name,indoors}=readWorldLook(globalThis.HonroTimeOfDay,scene,battle,preview,artQ||!!artLamp);
    const blend=scene?.tavernBlend;
    if(at===minutes&&name===profile&&sky===lastSky&&blend===lastBlend)return;
    if(still){
      const {backdrop,...overrides}=still.look;
      left={...left,...overrides,backdrop:{...left.backdrop,...backdrop}};
      right=left;
    }
    minutes=at;
    profile=name;
    lastSky=sky;
    lastBlend=blend;
    if(scene?.tavernV3&&blend!==undefined){
      entryLook??=mixLook(left,right,mix);
      if(blend<1){left=tavern;right=nightTrail;mix=blend;}
      else{left=nightTrail;right=entryLook;mix=Math.min(1,blend-1);}
    }else if(blend!==undefined&&blend<1){
      entryLook??=mixLook(left,right,mix);
      left=tavern;right=entryLook;mix=blend;
    }
    const gain=THREE.MathUtils.lerp(left.practical??0,right.practical??0,mix);
    artLamp?.update(gain);
    if(!artQ&&artLamp){
      ({left,right}=readWorldLook(globalThis.HonroTimeOfDay,scene,battle,preview));
    }
    const number=key=>THREE.MathUtils.lerp(left[key],right[key],mix);
    const color=(target,key)=>target.setHex(left[key]).lerp(tint.setHex(right[key]),mix);
    color(sun.color,'sun');
    color(hemisphere.color,'sky');
    color(hemisphere.groundColor,'ground');
    color(world.fog.color,'fog');
    sun.intensity=number('strength');
    hemisphere.intensity=number('fill');
    renderer.toneMappingExposure=number('exposure');
    world.fog.near=number('near');
    world.fog.far=number('far');
    shadow.intensity=number('shadow');

    const shouldCast=casting&&shadow.intensity>0;
    if(shouldCast&&!sun.castShadow)shadow.needsUpdate=true;
    sun.castShadow=shouldCast;
    nextDirection.fromArray(left.direction).lerp(targetDirection.fromArray(right.direction),mix).normalize();
    // Retain the static depth map until the sun has moved half a degree.
    // Update illumination and shadow projection together on that frame.
    if(liveCasters&&!canonical||nextDirection.dot(direction)<.999962){
      direction.copy(nextDirection);
      sun.position.copy(direction).multiplyScalar(lightDistance).add(sun.target.position);
      shadow.needsUpdate=true;
    }
    sky.look(left,right,mix,name,direction,world.fog.color,sun.color,indoors);
  }
  return {
    render(camera, actors, marks, scene, battle, sky, time){
      if(followsClock)useLook(scene,battle,sky);
      else if(sky!==lastSky){
        const key={...style,backdrop:afternoon.backdrop};
        const indoors=globalThis.HonroTimeOfDay?.entry(battle)?.profile==='cave';
        sky.look(key,key,0,'default',direction,world.fog.color,sun.color,indoors);
        lastSky=sky;
      }
      sky.render(time);
      if(canonical&&!still&&sun.castShadow){
        camera.getWorldDirection(viewDirection);
        const depth=THREE.MathUtils.clamp((camera.position.y-centerHeight)/Math.max(.38,-viewDirection.y),5,56);
        const extent=depth>32?40:27;
        nearFocus.copy(camera.position).addScaledVector(viewDirection,depth);
        nearFocus.x=Math.round(nearFocus.x/4)*4;nearFocus.z=Math.round(nearFocus.z/4)*4;
        nearFocus.y=centerHeight;
        if(shadowExtent!==extent||!nearFocus.equals(sun.target.position)){
          shadowExtent=extent;
          sun.target.position.copy(nearFocus);
          projectDepth(extent);
        }
        if(scene?.tavernV3){
          // After a stall the pose advances by one bounded step. Refreshing
          // depth on real time here would rebake an almost identical scene.
          if(time<lastRestDepth||time-lastRestDepth>=.215){shadow.needsUpdate=true;lastRestDepth=time;}
        }else{
          const now=performance.now(),depthInterval=camera.aspect<.8&&scene?.tavernBlend!==undefined?116:83;
          if(now-lastDepth>=depthInterval){shadow.needsUpdate=true;lastDepth=now;}
        }
      }
      if(casting&&(liveCasters||!initial)){
        for(const {root} of actors.values()){
          if(marked.has(root))continue;
          marked.add(root);
          root.traverse(part=>{
            if(!part.isMesh)return;
            part.castShadow=liveCasters;
            part.receiveShadow=true;
          });
        }
      }
      const opacity=contact?(initial?.91:.84):.72;
      if(marks&&marks.shadows.material.opacity!==opacity)marks.shadows.material.opacity=opacity;
      if(casting)renderer.info.reset();
      renderer.render(world,camera);
    },
    refreshShadow(){shadow.needsUpdate=true;},
    release(){shadow.dispose();},
    stats(){
      const {calls,triangles}=renderer.info.render;
      return {calls:calls-shadowCalls,triangles:triangles-shadowTriangles,
        totalCalls:calls,totalTriangles:triangles,shadowCalls,shadowTriangles,
        shadowSize:sun.castShadow?depthSize:0,shadowBakes,lastShadowCalls,lastShadowTriangles,shadowSubmitMs,
        artPass:pass,lookMinutes:minutes,lookProfile:profile,...(artLamp&&{artLamp:artLamp.stats()})};
    },
  };
}
