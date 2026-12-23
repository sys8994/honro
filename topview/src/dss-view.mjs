import {applyShadowPolicy} from './world3d-shadow.mjs';
import {openRenderer,worldResources} from './world3d-renderer.mjs';
import {THREE} from '../characters/world-api.mjs';
import {cteRuntimeMap} from './cte/map.mjs';
import {worldCoordinates} from './world3d-coordinates.mjs';
import {buildWorldTerrain} from './world3d-terrain.mjs';
import {buildWorldProps} from './world3d-props.mjs';
import {createWorldSky,prepareForestCanopy} from './world3d-sky.mjs';
import {worldLight} from './world3d-light.mjs';
import {terrainArt} from './world3d-surface-art.mjs';
import {loadPropVariant,objectArt} from './world3d-object-art.mjs';

const library=name=>new URL(`../assets/world3d/${name??'act1'}/`,import.meta.url);

// Each scene owns materials and the renderer. The shared GLB cache owns the
// geometry and textures referenced by these meshes.
function dressScene(world,location,models){
  const groups=new Map(location.props.map(prop=>[prop.id,new THREE.Group()]));
  const materials=new Set(),motions=[];
  const time={value:0};
  for(const [index,prop] of location.props.entries()){
    const group=groups.get(prop.id);
    group.name=prop.id;
    group.position.fromArray(prop.socket??prop.at);
    group.rotation.y=prop.yaw??0;
    group.scale.fromArray(prop.scale);
    const parent=prop.parent?groups.get(prop.parent):world;
    if(!parent)throw Error(`DSS prop mount: ${prop.parent}`);
    parent.add(group);
    for(const source of models[index]){
      const material=source.material.clone();
      materials.add(material);
      const part=new THREE.Mesh(source.geometry,material);
      part.applyMatrix4(source.matrixWorld);
      applyShadowPolicy(part);
      if(prop.tint){
        material.color.set(prop.tint);
        material.emissive.set(prop.tint);material.emissiveIntensity=.065;
      }
      if(prop.motion==='pine'){
        const deform=shader=>{
          shader.uniforms.dssTime=time;
          shader.vertexShader='uniform float dssTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
            float lift=smoothstep(.8,4.8,position.y);
            float wind=sin(dssTime*1.2+position.x*.55)*.052+sin(dssTime*2.05+position.z*.64)*.024;
            transformed.x+=lift*wind;
            transformed.z+=lift*wind*.43;`);
        };
        material.onBeforeCompile=deform;
        if(part.castShadow){
          const depth=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});
          depth.onBeforeCompile=deform;
          part.customDepthMaterial=depth;
          materials.add(depth);
        }
      }
      if(prop.motion==='lantern'&&source.material.name==='Warm hanji paper'){
        material.emissive.setHex(0xffa255);
        motions.push(t=>{material.emissiveIntensity=.57*(1+.066*Math.sin(t*2.13)+.033*Math.sin(t*.83));});
      }
      group.add(part);
    }
    if(prop.motion==='cloth'){
      // Turn about the top of the knot, keeping the point tied to the branch.
      const phase=index*.91;
      const tip=new THREE.Vector3(...(prop.pivot??[0,.15,0])),offset=new THREE.Vector3();
      tip.multiply(group.scale);
      const pivot=group.position.clone().add(offset.copy(tip).applyEuler(group.rotation));
      motions.push((t,wind)=>{
        const gust=wind*(prop.wind??.35);
        const flutter=Math.sin(t*7.2+phase);
        group.rotation.z=.088*Math.sin(t*1.5+phase)+.041*Math.sin(t*2.7+phase)+gust*(.35+.22*flutter);
        group.rotation.x=.056*Math.sin(t*1.9+phase)+gust*.16*Math.sin(t*6.1+phase);
        group.position.copy(pivot).sub(offset.copy(tip).applyEuler(group.rotation));
      });
    }
    if(prop.motion==='lantern'){
      const glow=new THREE.PointLight(0xffaa56,2.95,3.2,2);
      glow.position.set(0,-.20,0);
      group.add(glow);
      motions.push(t=>{glow.intensity=2.95*(1+.066*Math.sin(t*2.13)+.033*Math.sin(t*.83));});
    }
  }
  const mist=location.mist.map(config=>makeRiverMist(world,config,time));
  return {
    update(seconds,departure){
      time.value=seconds;
      const wind=Math.sin(Math.PI*departure);
      for(const move of motions)move(seconds,wind);
    },
    dispose(){for(const veil of mist)veil.dispose();for(const material of materials)material.dispose();},
  };
}

function makeRiverMist(world,config,time){
  if(!config)return;
  const geometry=new THREE.PlaneGeometry(...config.size);
  const material=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,
    uniforms:{clock:time,tint:{value:new THREE.Color(config.color)},density:{value:config.opacity}},
    vertexShader:`varying vec2 st;
      void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float clock,density;uniform vec3 tint;varying vec2 st;
      void main(){
        float x=st.x-clock*.004;
        float haze=.53+.26*sin(x*21.+st.y*8.)+.13*sin(x*47.-st.y*19.);
        float edge=smoothstep(.0,.21,st.x)*(1.-smoothstep(.79,1.,st.x))
          *smoothstep(.0,.48,st.y)*(1.-smoothstep(.42,1.,st.y));
        gl_FragColor=vec4(tint,haze*edge*density);
        #include <colorspace_fragment>
      }`});
  // Low translucent mist in the actual channel, feathered on every edge.
  const mesh=new THREE.Mesh(geometry,material);
  mesh.rotation.set(-Math.PI/2,0,config.yaw);
  mesh.position.fromArray(config.center);
  world.add(mesh);
  return {dispose(){geometry.dispose();material.dispose();}};
}

function sceneryLod(cameras){
  const bounds=new THREE.Sphere();
  const views=Object.entries(cameras).map(([orientation,pose])=>{
    // Overscan the authored framing to cover resizing and the departure push.
    const lens=new THREE.PerspectiveCamera(pose.fov+12,orientation==='portrait'?1:2.35,.08,176);
    lens.position.fromArray(pose.eye);
    lens.lookAt(new THREE.Vector3().fromArray(pose.target));
    lens.updateMatrixWorld();
    const frustum=new THREE.Frustum().setFromProjectionMatrix(
      new THREE.Matrix4().multiplyMatrices(lens.projectionMatrix,lens.matrixWorldInverse));
    const pixelsPerMetre=540/Math.tan(THREE.MathUtils.degToRad(pose.fov/2));
    return {frustum,eye:lens.position,pixelsPerMetre};
  });
  return (asset,{at,scale})=>{
    const pine=asset.startsWith('pine_');
    const radius=(pine?1.45:.57)*Math.max(...scale);
    bounds.center.copy(at);
    bounds.center.y+=radius*.85;
    bounds.radius=radius;
    let pixels=0;
    for(const {frustum,eye,pixelsPerMetre} of views){
      if(frustum.intersectsSphere(bounds)){
        const distance=Math.max(1,eye.distanceTo(bounds.center)-radius*.5);
        pixels=Math.max(pixels,2*radius*pixelsPerMetre/distance);
      }
    }
    return pixels>=120?0:pixels>=45?1:pixels>=16?2:3;
  };
}

export async function createDssView(card,packet,canvas,signal,stop){
  if(packet.cte.mapId!==card.sourceMapId||packet.location?.id!==card.locationId)throw Error('DSS map and Location differ');
  card={...packet.scene,...card};
  const world=new THREE.Scene(),landscape=new THREE.Group(),props=new THREE.Group();
  world.add(landscape,props);
  const map=cteRuntimeMap(packet),art={...terrainArt(''),waterLook:card.water,
    textureUrl(file){
      const compact=packet.textures?.[file];
      return compact?new URL('../assets/world3d/dss/'+compact,import.meta.url):null;
    }};
  map.meta.stage=card.stage;
  const canopy=prepareForestCanopy();
  const dressingAssets=Promise.all(packet.location.props.map(prop=>loadPropVariant(prop.model,library(prop.library))));
  dressingAssets.catch(()=>{});
  const terrain=buildWorldTerrain(map,packet,landscape,art,worldCoordinates(map,packet));
  performance.mark('honro-dss-terrain');
  let batches,dressing,sky,renderer,lighting,slot,disposed=false;
  function dispose(){
    if(disposed)return;
    disposed=true;
    if(slot)worldResources(world,true,terrain);
    dressing?.dispose();batches?.dispose();sky?.dispose();terrain.dispose();lighting?.release();
    slot?.release();
    world.clear();
  }
  try{
    // Settle all owners before releasing their resources after an aborted load.
    const assets=await Promise.allSettled([
      buildWorldProps(map,props,terrain,objectArt(''),null,{
        shadows:true,fixedLod:sceneryLod(card.cameras),
      }).then(report=>{batches=report;}),
      terrain.ready,
      canopy,
      dressingAssets,
    ]);
    const failure=assets.find(result=>result.status==='rejected');
    if(failure)throw failure.reason;
    signal.throwIfAborted();
    performance.mark('honro-dss-assets');
    slot=openRenderer(canvas,'title',{dispose:stop??dispose,resources:()=>worldResources(world,false,terrain)});
    renderer=slot.renderer;
    const gl=slot.gl;
    canvas.dataset.renderer=gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL??gl.RENDERER);
    dressing=dressScene(world,packet.location,assets[3].value);
    sky=createWorldSky(world,map.meta.stage,packet,terrain.ground.find(mesh=>mesh.name==='cteGround'),art,assets[2].value,terrain.textures);
    lighting=worldLight(world,renderer,landscape,props,null,true,card);
  }catch(error){dispose();throw error;}

  const camera=new THREE.PerspectiveCamera(38,1,.08,176);
  const noActors=new Map(),eye=new THREE.Vector3(),target=new THREE.Vector3();
  const antialias=renderer.getContext().getContextAttributes().antialias;
  let lastDeparture=0;
  return {
    resize(width,height,quality){
      const scale=quality*Math.min(2,devicePixelRatio,Math.sqrt(3686400/(width*height)));
      renderer.setSize(Math.max(1,Math.round(width*scale)),Math.max(1,Math.round(height*scale)),false);
      const pose=card.cameras[width<height?'portrait':'landscape'];
      eye.fromArray(pose.eye);target.fromArray(pose.target);
      camera.position.copy(eye);
      camera.lookAt(target);
      lastDeparture=0;
      camera.aspect=width/height;
      camera.fov=pose.fov;
      camera.updateProjectionMatrix();
      batches.updateCamera(camera,height*quality);
    },
    draw(seconds,departure=0,warmWhile){
      if(departure!==lastDeparture){
        const eased=departure*departure*(3-2*departure);
        camera.position.copy(eye).lerp(target,eased*.09);
        camera.position.y+=.16*eased;
        camera.lookAt(target);
        lastDeparture=departure;
      }
      terrain.update(seconds,true);
      dressing.update(seconds+departure*.36,departure);
      const draw=lighting.render(camera,noActors,null,null,null,sky,seconds,warmWhile);
      if(draw)return draw.then(slot.present);
      slot.present();
    },
    releaseUploads(){lighting?.release();lighting=null;batches.releaseGpu?.();worldResources(world,true,terrain);},
    stats:()=>({...lighting?.stats(),width:canvas.width,height:canvas.height,antialias}),
    dispose,
  };
}
