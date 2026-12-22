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
import {rebirthCast} from './people.mjs';
import {option} from './options.mjs';

// REBIRTH R1 covers the first act's opening map only. `rebirth=0` keeps the
// original presentation in the same build for side-by-side measurement.
export const rebirthMap=packet=>packet?.cte?.mapId==='act1-01-cte2'&&option('rebirth')!=='0';

const loadAssets=()=>Promise.all([loadSky(),loadGroundArt(),loadModels('ground/cover.glb'),
  ...['tavern/tavern_set.glb','flora/pine.glb','flora/shrubs.glb','ground/rocks.glb','props/props.glb','tavern/lantern.glb'].map(name=>loadModels(name).catch(error=>{console.warn('REBIRTH set missing',name,error?.message);return null;}))]);
// The title screen starts the downloads. One map takes the result; materials
// are dressed for that map, so a later visit reads its own copy from cache.
let warmed=null;
export function warmRebirth(){
  if(option('rebirth')==='0'||warmed)return;
  warmed=loadAssets();warmed.catch(()=>{warmed=null;});
}

export async function openRebirth(packet){
  if(!rebirthMap(packet))return null;
  const ready=warmed??loadAssets();warmed=null;
  const [art,groundArt,coverModels,inn,...sets]=await ready;
  const look=createLook(),ground=createGround(packet,groundArt);
  const cast=Object.keys(rebirthCast).length?new Set(Object.keys(rebirthCast)):null;
  const props=createArtSet(sets,ground);
  const tavern=createTavern(inn,props,look);
  if(tavern)for(const id of innPlacements)if(!/lantern/.test(id)||props.tiers('eave_lantern'))props.hidden.add(id);
  const air=createAir(look);
  let wood=null;
  inn?.scene.traverse(o=>{if(!wood&&o.isMesh&&o.material.name==='RB_wood_old'&&o.material.normalMap)wood=o.material;});
  let cover;
  const lampPoint=new THREE.Vector3();
  const rebirth={
    look,packet,ground,props,tavern,cast,lamps:tavern?.lamps.map(p=>[p.x,p.z,p.y]),
    // Terrain seams: visual ground, stone and everything that grows on it.
    terrain:{
      finish(finish){const shaped=ground.shape(finish.ground);ground.paint(finish);return {...finish,ground:shaped};},
      material:key=>key==='cteGround'?ground.material('ground'):key==='bodyRock'||key==='cliff'?ground.material('rock'):key==='water'?waterMaterial():null,
      rock:positions=>sculptRock(positions,(x,z)=>z<0?.9:.055,(x,z)=>z<0?2.2:.42),
      dress(group,spatial,meshes){
        const t0=performance.now();
        const ring=new THREE.Mesh(ground.ring(),ground.material('ground'));
        ring.name='REBIRTH outer hills';ring.receiveShadow=true;ring.raycast=()=>{};ring.matrixAutoUpdate=false;
        for(const [k,v] of sets[2]??[])if(/^(pebbles|stepstone)/.test(k))coverModels.set(k,v);
        cover=createCover(coverModels,ground,packet,spatial);
        group.add(ring,air.group,cover.group,createForest(sets[0],sets[2],ground,packet).group);
        if(tavern)group.add(tavern.group);
        rebirth.buildMs=performance.now()-t0;meshes.push(ring);
      },
      timber:wood&&(material=>timberMaterial(material,wood)),
      textures:ground.textures,
    },
    sky:world=>createRebirthSky(world,art,look),
    // One attachment per live renderer.
    attach(renderer,world){
      const pipeline=createPipeline(renderer,look.fog);
      const filter=()=>createSkyEnvironment(renderer,look,[0,1].map(t=>({apply:()=>look.apply(t),
        earth:new THREE.Color(...look.mix('earth',t)),woods:new THREE.Color(...look.mix('woods',t))})));
      let environment=filter();
      world.environment=environment.texture;
      world.environmentRotation.set(0,0,0);
      let night=-1;
      const attached={
        pipeline,
        // Replaces the display-authored light tables. `arrival`: 0 yard, 1 mountain.
        apply(arrival,parts){
          const {sun,hemisphere,fog,shadow}=parts;attached.parts=parts;
          night=arrival;
          look.apply(arrival);
          sun.color.setRGB(...look.light('sun',arrival));sun.intensity=look.mix('strength',arrival);
          hemisphere.color.setRGB(...look.light('sky',arrival));hemisphere.groundColor.setRGB(...look.light('ground',arrival));
          hemisphere.intensity=look.mix('fill',arrival);
          world.environmentIntensity=look.mix('environment',arrival);
          fog.color.copy(look.fog.fogColor.value);
          shadow.intensity=look.mix('shadow',arrival);
          const {grade,compose}=pipeline;
          grade.exposure.value=look.mix('exposure',arrival);grade.saturation.value=look.mix('saturation',arrival);
          grade.contrast.value=look.mix('contrast',arrival);grade.vignette.value=look.mix('vignette',arrival);
          grade.bloomGain.value=look.mix('bloom',arrival);
          grade.shadowsTint.value.fromArray(look.mix('shadowsTint',arrival));grade.lightsTint.value.fromArray(look.mix('lightsTint',arrival));
          compose.shaftColor.value.setRGB(...look.mix('shaft',arrival));compose.aoTint.value.setRGB(...look.mix('aoTint',arrival));
          return look.direction('direction',arrival).toArray();
        },
        render(draw,camera,{sun,time=0,spirit=false}){
          wind.rbWind.value.z=time;tavern?.update(time);
          cover?.update(camera);air.update(camera);
          environment.blend(Math.max(0,night));
          pipeline.shadowLight=sun;
          pipeline.grade.spirit.value=spirit?1:0;
          // The strongest visible lamps leave a glow in the evening air.
          const lamps=[];
          world.traverseVisible(o=>{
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
            u.lampColors.value[i].copy(light.color).multiplyScalar(light.intensity*.0022);
          }
          pipeline.render(draw,camera);
        },
        stats:()=>pipeline.stats(),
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
