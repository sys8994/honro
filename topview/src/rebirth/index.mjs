import {THREE} from '../../characters/world-api.mjs';
import {createPipeline} from './pipeline.mjs';
import {createRebirthSky,createSkyEnvironment,loadSky} from './sky.mjs';
import {createLook} from './look.mjs';
import {createGround,loadGroundArt,sculptRock} from './ground.mjs';
import {createCover,loadModels} from './cover.mjs';
import {wind} from './foliage.mjs';
import {createArtSet} from './props.mjs';
import {createAir} from './air.mjs';
import {waterMaterial} from './water.mjs';
import {timberMaterial} from './timber.mjs';
import {createForest} from './forest.mjs';
import {createTavern,innPlacements} from './tavern.mjs';
import {outline,rebirthCast} from './people.mjs';
import {humanClock} from './human.mjs';
import {option} from './options.mjs';

// The exact CTE release is the opt-in boundary, including the separate
// practice packet. Do not infer an opening from the presence of a rest route.
export const fields=new Map([
  ['act1-01-cte2','inn'],['act1-02-cte2','evening'],['act1-05-cte3','morning'],
  ['act1-10-cte3','vigil'],['practice-act1','day'],
]);
const enabled=()=>option('rebirth')!=='0';
export const rebirthMap=packet=>enabled()&&fields.has(packet?.cte?.mapId);
const castFor=inn=>new Set(inn?Object.keys(rebirthCast):['seolo']);
export const rebirthStageCast=stage=>enabled()&&[...fields.keys()].some(id=>id.startsWith('act1-'+String(stage).padStart(2,'0')+'-'))?castFor(+stage===1):null;

const smooth=(x,a,b)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
const loadAssets=()=>Promise.all([loadSky(),loadGroundArt(),loadModels('ground/cover.glb'),
  ...['flora/pine.glb','flora/shrubs.glb','ground/rocks.glb','props/props.glb'].map(loadModels)]);
// Only shared assets are requested speculatively. Each map owns its dressed
// materials and instance buffers. Never attach the inn to an unrelated map.
let warmed=null;
export function warmRebirth(){
  if(!enabled()||warmed)return;
  warmed=loadAssets();warmed.catch(()=>{warmed=null;});
}

export async function openRebirth(packet){
  if(!rebirthMap(packet))return null;
  const profile=fields.get(packet.cte.mapId),opening=profile==='inn';
  const ready=warmed??loadAssets();warmed=null;
  const [[art,groundArt,coverModels,...sets],inn,lantern]=await Promise.all([ready,
    opening&&loadModels('tavern/tavern_set.glb'),opening&&loadModels('tavern/lantern.glb')]);
  if(lantern)sets.push(lantern);
  const look=createLook(profile),ground=createGround(packet,groundArt,opening);
  const cast=castFor(opening);
  const props=createArtSet(sets,ground);
  const tavern=createTavern(inn,props,look);
  if(tavern)for(const id of innPlacements)if(!/lantern/.test(id)||props.tiers('eave_lantern'))props.hidden.add(id);
  const air=createAir(look);
  let wood=null;
  (inn||sets[3]).scene.traverse(o=>{if(!wood&&o.isMesh&&o.material.name==='RB_wood_old'&&o.material.normalMap)wood=o.material;});
  let cover,forest;
  const lampPoint=new THREE.Vector3();
  const rebirth={
    look,packet,ground,props,tavern,cast,lamps:tavern?.lamps.map(p=>[p.x,p.z,p.y]),
    // Terrain seams: visual ground, stone and everything that grows on it.
    terrain:{
      // Fill depth with the original, undeformed terrain triangles. The same
      // camera corridor and sidedness must be used before and after the cut.
      // The heavy layered surfaces can then run after opaque props and grass.
      prepass(landscape,cutaway,structural){
        const passes=new Map(),solids=[];
        landscape.traverse(o=>{
          if(o.isMesh&&!o.isInstancedMesh&&o.material.userData.rbSolid)solids.push(o);
        });
        for(const mesh of solids){
          const m=mesh.material;
          let depth=passes.get(m);
          if(!depth){
            depth=new THREE.MeshBasicMaterial({side:m.side,colorWrite:false,fog:false,toneMapped:false});
            cutaway.install(depth,structural.has(m));
            passes.set(m,depth);
            m.depthFunc=THREE.EqualDepth;m.depthWrite=false;
          }
          const fill=new THREE.Mesh(mesh.geometry,depth);
          fill.name='REBIRTH depth';fill.raycast=()=>{};fill.matrixAutoUpdate=false;
          fill.frustumCulled=mesh.frustumCulled;fill.layers.mask=mesh.layers.mask;
          fill.renderOrder=-1000;mesh.renderOrder=900;
          mesh.add(fill);
        }
        return passes;
      },
      finish(finish){const shaped=ground.shape(finish.ground);ground.paint(finish);return {...finish,ground:shaped};},
      material:key=>key==='cteGround'?ground.material('ground'):key==='bodyRock'||key==='cliff'||(!opening&&key==='cteSteep')?ground.material('rock'):key==='water'?waterMaterial(!!packet.campaign?.grotto):null,
      rock:opening&&(positions=>sculptRock(positions,(x,z)=>z<0?.9:.055,(x,z)=>z<0?2.2:.42)),
      dress(group,spatial,meshes){
        const t0=performance.now();
        const ring=new THREE.Mesh(ground.ring(),ground.material('ground'));
        ring.name='REBIRTH outer hills';ring.receiveShadow=true;ring.raycast=()=>{};ring.matrixAutoUpdate=false;
        for(const [k,v] of sets[2]??[])if(/^(pebbles|stepstone)/.test(k))coverModels.set(k,v);
        // Young ferns are the sculpted fern, grown to a third.
        const ferns=[1,2,3].map(i=>sets[1]?.get('fern_v'+i)).filter(f=>f?.[2]);
        if(ferns.length){
          for(const k of [...coverModels.keys()])if(k.startsWith('fernlet'))coverModels.delete(k);
          ferns.forEach((f,i)=>coverModels.set('fernlet_v'+(i+1),[f[1],f[2]].map(parts=>parts.map(({geometry,material})=>({geometry:geometry.clone().scale(.42,.42,.42),material})))));
        }
        cover=createCover(coverModels,ground,packet,spatial);
        forest=createForest(sets[0],sets[2],ground,packet);
        group.add(ring,air.group,cover.group,forest.group);
        if(tavern)group.add(tavern.group);
        rebirth.buildMs=performance.now()-t0;meshes.push(ring);
      },
      timber:wood&&(material=>timberMaterial(material,wood)),
      textures:ground.textures,
    },
    sky:world=>createRebirthSky(world,art,look),
    dispose(){cover?.dispose();air.dispose();props.dispose();tavern?.dispose?.();},
    // One attachment per live renderer.
    attach(renderer,world){
      const pipeline=createPipeline(renderer,look.fog);
      const filter=()=>createSkyEnvironment(renderer,look,(look.fixed?[0]:[0,1]).map(t=>({apply:()=>look.apply(t),
        earth:new THREE.Color(...look.mix('earth',t)),woods:new THREE.Color(...look.mix('woods',t))})));
      let environment=filter();
      world.environment=environment.texture;
      world.environmentRotation.set(0,0,0);
      let night=-1;
      const overLayer=1<<30,marked=[],front=new THREE.Scene();
      front.matrixWorldAutoUpdate=false;
      function overlay(o){
        const m=Array.isArray(o.material)?o.material[0]:o.material;
        return m&&(m.transparent||m.isLineBasicMaterial)&&!m.lights&&
          (m.isMeshBasicMaterial||m.isLineBasicMaterial||m.isShaderMaterial||m.isPointsMaterial);
      }
      const mark=o=>{
        if(overlay(o)){
          // A mark below another mark is drawn with it.
          let p=o.parent;while(p&&!marked.includes(p))p=p.parent;
          marked.push(o);if(!p)front.children.push(o);
        }
      };
      const attached={
        pipeline,
        // Impact shaders run without the world's light/shadow defines.
        // Compile that exact program in the existing parallel-link window.
        compileOverlay(draws,camera){
          const group=new THREE.Group();
          for(const mesh of draws)if(overlay(mesh))group.children.push(mesh);
          front.fog=world.fog;
          if(group.children.length)renderer.compile(group,camera,front);
        },
        // Replaces the display-authored light tables. `arrival`: 0 yard, 1 mountain.
        apply(arrival,parts,minutes,weather){
          arrival=look.phase(arrival,minutes);
          const {sun,hemisphere,fog,shadow}=parts;attached.parts=parts;
          night=arrival;
          look.apply(arrival);
          sun.color.setRGB(...look.light('sun',arrival));sun.intensity=look.mix('strength',arrival);
          hemisphere.color.setRGB(...look.light('sky',arrival));hemisphere.groundColor.setRGB(...look.light('ground',arrival));
          hemisphere.intensity=look.mix('fill',arrival);
          world.environmentIntensity=look.mix('environment',arrival);
          fog.color.copy(look.fog.fogColor.value);
          outline.rbRim.value.setRGB(...look.light('outline',arrival));
          shadow.intensity=look.mix('shadow',arrival);
          const {grade,compose}=pipeline;
          grade.exposure.value=look.mix('exposure',arrival);grade.saturation.value=look.mix('saturation',arrival);
          grade.contrast.value=look.mix('contrast',arrival);grade.vignette.value=look.mix('vignette',arrival);
          grade.bloomGain.value=look.mix('bloom',arrival);
          grade.shadowsTint.value.fromArray(look.mix('shadowsTint',arrival));grade.lightsTint.value.fromArray(look.mix('lightsTint',arrival));
          compose.shaftColor.value.setRGB(...look.mix('shaft',arrival));compose.aoTint.value.setRGB(...look.mix('aoTint',arrival));
          if(!opening&&weather){
            sun.intensity*=weather.key;hemisphere.intensity*=weather.fill;
            shadow.intensity*=.36+.64*weather.key;
          }
          return look.direction('direction',arrival).toArray();
        },
        render(draw,camera,{sun,time=0,spirit=false,above=null}){
          wind.rbWind.value.z=humanClock.hmTime.value=time;tavern?.update(time,camera.position);
          cover?.update(camera);forest?.update?.(camera);air.update(camera);
          environment.blend(Math.max(0,night));
          pipeline.shadowLight=sun;
          // From above, the air between lens and ground is not scenery: clear it
          // and let the light gather where the player is looking.
          camera.getWorldDirection(lampPoint);
          const height=above?smooth(-lampPoint.y,.18,.42):0,reach=above?camera.position.distanceTo(above):0;
          const [dense,fall,level,base]=look.mix('fogShape',night);
          look.fog.fogShape.value.set(dense*(1-.55*height),fall,level,base*(1-.35*height));
          look.fog.fogPhase.value.z=look.mix('fogPhase',night)[2]+Math.max(0,reach-6)*height;
          // The eye opens under the trees past the yard, and closes again in the clearing.
          const past=!tavern?0:Math.hypot(camera.position.x-ground.yard.x,camera.position.z-ground.yard.y);
          pipeline.grade.exposure.value=look.mix('exposure',night)*(1+.42*smooth(past,8,11)*(1-smooth(past,17,26))*(1-Math.max(0,night)));
          pipeline.compose.poolGain.value=.62*height;
          if(above)pipeline.compose.poolAt.value.copy(above);
          pipeline.grade.spirit.value=spirit?1:0;
          // The strongest visible lamps leave a glow in the evening air.
          const lamps=[],charges=[];
          world.traverseVisible(o=>{
            if(o.name==='aim3d-charge')charges.push(o);
            if(!o.isPointLight||o.intensity<=0)return;
            o.getWorldPosition(lampPoint);
            lamps.push({at:lampPoint.clone(),light:o,rank:o.intensity/(4+lampPoint.distanceToSquared(camera.position))});
          });
          lamps.sort((a,b)=>b.rank-a.rank);
          const u=pipeline.compose;
          u.lampTotal.value=Math.min(6,lamps.length);
          for(let i=0;i<u.lampTotal.value;i++){
            const {at,light}=lamps[i];
            u.lamps.value[i].set(at.x,at.y,at.z,1.1);
            // Lit air is seen from across the yard; beside the fire it would veil the faces.
            const veil=.22+.78*smooth(at.distanceTo(camera.position),2.5,9);
            u.lampColors.value[i].copy(light.color).multiplyScalar(light.intensity*.0018*veil);
          }
          // Guides, marks and effects are information and light, not scenery:
          // the evening air must not wash them out.
          marked.length=front.children.length=0;
          for(const child of world.children){
            if(!child.visible)continue;
            if(child.isMesh||child.isLine)mark(child);
            else if(child.name==='world-projectiles')child.traverseVisible(mark);
          }
          for(const charge of charges)charge.traverseVisible(mark);
          if(!marked.length)return pipeline.render(draw,camera,null);
          const masks=marked.map(o=>o.layers.mask);
          for(const o of marked)o.layers.mask=overLayer;
          try{
            pipeline.render(draw,camera,()=>{
              const {mask}=camera.layers;
              front.fog=world.fog;camera.layers.mask=overLayer;
              try{renderer.render(front,camera);}
              finally{camera.layers.mask=mask;}
            });
          }finally{marked.forEach((o,i)=>{o.layers.mask=masks[i];});}
        },
        stats:()=>({...pipeline.stats(),profile,swapped:props.count,forest:forest.count,cover:cover.stats().total}),
        release(){
          pipeline.release();environment.dispose();
          if(world.environment===environment.texture)world.environment=null;
        },
      };
      if(globalThis.__REBIRTH_DEV!==undefined)globalThis.__rb={refilter(){environment.dispose();environment=filter();world.environment=environment.texture;},rebirth,attached,look,cover,ground,renderer,world,THREE};
      return attached;
    },
  };
  return rebirth;
}
