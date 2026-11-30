import {THREE} from '../characters/world-api.mjs';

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

const afternoon={
  sun:0xfff0da, strength:2.18, direction:[-.79,1.02,.10],
  sky:0xdce7f0, ground:0x94a2a1, fill:1.64, exposure:.99,
  fog:0x687679, near:23, far:86,
};

export function worldLight(world, renderer, landscape, props) {
  const query=new URLSearchParams(location.search);
  const pass=query.get('artPass')??'E';
  const original=pass==='A';
  const casting=!original&&pass!=='B';
  const contact=pass==='D'||pass==='E';
  const air=pass==='E';
  const initial=query.get('artGrade')==='initial';
  const casters=query.get('artCasters');
  const liveCasters=casting&&(casters==='all'||initial&&casters!=='props');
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
    const extent=sphere.radius+1;
    sun.target.position.copy(sphere.center);
    sun.position.normalize().multiplyScalar(extent*2).add(sphere.center);
    world.add(sun.target);
    Object.assign(shadow.camera,{left:-extent,right:extent,top:extent,bottom:-extent,
      near:extent,far:extent*3});
    shadow.camera.updateProjectionMatrix();
    // Relief occludes sunlight over the ramp and the lower bank. Water stays out of the pass.
    for(const mesh of landscape.children){
      mesh.castShadow=['cliff','bank','riser'].includes(mesh.userData.terrain);
    }
    shadow.autoUpdate=liveCasters;
    shadow.needsUpdate=true;
  }

  const marked=new WeakSet();
  let shadowCalls=0,shadowTriangles=0,shadowBakes=0;
  const drawShadow=renderer.shadowMap.render.bind(renderer.shadowMap);
  if(casting){
    renderer.info.autoReset=false;
    renderer.shadowMap.render=(...args)=>{
      drawShadow(...args);
      shadowCalls=renderer.info.render.calls;
      shadowTriangles=renderer.info.render.triangles;
      if(shadowCalls)shadowBakes++;
    };
  }
  return {
    render(camera, actors, marks){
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
      if(marks.shadows.material.opacity!==opacity)marks.shadows.material.opacity=opacity;
      if(casting)renderer.info.reset();
      renderer.render(world,camera);
    },
    stats(){
      const {calls,triangles}=renderer.info.render;
      return {calls:calls-shadowCalls,triangles:triangles-shadowTriangles,
        totalCalls:calls,totalTriangles:triangles,shadowCalls,shadowTriangles,
        shadowSize:casting?depthSize:0,shadowBakes,artPass:pass};
    },
  };
}
