import {setShore} from './shore.mjs';
import {setFrost} from './frost.mjs';
import {THREE} from '../../characters/world-api.mjs';
import {createPipeline} from './pipeline.mjs';
import {createRebirthSky,createSkyEnvironment,loadSky} from './sky.mjs';
import {createLook} from './look.mjs';
import {hours} from './act1/hours.mjs';
import {openLand,runRiver} from './act1/lands.mjs';
import {holdScene,openScene} from './act1/scenes.mjs';
import {loadKit,openKit} from './act1/kit.mjs';
import {createFacing} from './act1/facing.mjs';
import {createFields} from './act1/crops.mjs';
import {createGround,loadGroundArt,sculptRock,updateGroundFilter} from './ground.mjs';
import {coverSteps,far,loadModels,releasePictures} from './cover.mjs';
import {fieldBreeze,lamplit} from './foliage.mjs';
import {createArtSet} from './props.mjs';
import {createAir} from './air.mjs';
import {caveWater,mirror,waterMaterial} from './water.mjs';
import {createGlints} from './glints.mjs';
import {createOutskirts} from './outskirts.mjs';
import {timberMaterial} from './timber.mjs';
import {createForest,farKinds,farShapes} from './forest.mjs';
import {createTavern,innPlacements} from './tavern.mjs';
import {createCamp} from './camp.mjs';
import {outline,rebirthCast} from './people.mjs';
import {humanClock} from './human.mjs';
import {createPassArt} from './m1/pass-art.mjs';
import {option} from './options.mjs';
import {createHour} from './m1/hour.mjs';
import {createPlaceSound,writeLoops} from './m1/place-sound.mjs';
import {beyondPainted,createVista} from './m1/vista.mjs';
import {createFalls} from './m1/falls.mjs';
import {createFalls as createLateFalls} from './act1/falls.mjs';
import {createHero,loadHero,openHero,otherDecks,ownedBridges} from './m1/hero.mjs';
import {createSpans} from './act1/spans.mjs';
import {withHero} from './m1/hero-layout.mjs';
import {PASS} from './m1/pass.mjs';
import {actChapter,actStage} from './act2/index.mjs';
import {createChapter,loadChapter} from './act2/runtime.mjs';
import {createStone} from './act2/cave.mjs';
import {createPlaces} from './act2/places.mjs';
import {beam} from './act2/beam.mjs';

// The exact CTE release is the opt-in boundary, including the separate
// practice packet. Do not infer an opening from the presence of a rest route.
export const fields=new Map([
  ['act1-01-cte2','inn'],['act1-02-cte2','act1-02'],['act1-03-seonangnaru-v4','act1-03'],
  ...[4,5,6,7,8,9,10].map(n=>'act1-'+String(n).padStart(2,'0')).map(id=>[id+'-cte3',id]),['practice-act1','practice'],
]);
const enabled=()=>option('rebirth')!=='0';
// Acts 2 and 3 keep each chapter's light in a file of its own (rebirth/act2/NN.mjs, act3/NN.mjs).
// A map tool may lend any of them to another map: fields.set(mapId,'act2-03').
const chapterOf=mapId=>{const lent=fields.get(mapId);return actChapter(lent??mapId);};
export const rebirthMap=packet=>enabled()&&(fields.has(packet?.cte?.mapId)||!!actChapter(packet?.cte?.mapId));
const castFor=inn=>new Set(Object.keys(rebirthCast).filter(id=>inn||id!=='jumo'));
export const rebirthStageCast=stage=>enabled()&&(actStage(+stage)||[...fields.keys()].some(id=>id.startsWith('act1-'+String(stage).padStart(2,'0')+'-')))?castFor(+stage===1):null;

const smooth=(x,a,b)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
// The tall pines bring their shapes only: bark and needles are those of the others.
const loadPines=async()=>{
  const [pines,tall]=await Promise.all(['flora/pine.glb','flora/pine_tall.glb'].map(loadModels)),worn=new Map();
  pines.scene.traverse(o=>{if(o.isMesh)worn.set(o.material.name,o.material);});
  for(const [name,levels] of tall)pines.set(name,levels.map(parts=>parts.map(p=>({...p,material:worn.get(p.material.name)??p.material}))));
  return pines;
};
// A chapter under the ground leaves the trees and shrubs where they are.
const loadAssets=(green=true)=>Promise.all([loadSky(),loadGroundArt(),green&&loadModels('ground/cover.glb'),green&&loadPines(),
  green&&loadModels('flora/shrubs.glb'),...['ground/rocks.glb','props/props.glb'].map(loadModels)]);
// Only shared assets are requested speculatively. Each map owns its dressed
// materials and instance buffers. Never attach the inn to an unrelated map.
let warmed=null;
export function warmRebirth(){
  if(!enabled()||warmed)return;
  warmed=loadAssets();warmed.catch(()=>{warmed=null;});
}

export async function openRebirth(packet){
  if(!rebirthMap(packet))return null;
  const chapter=chapterOf(packet.cte.mapId),profile=chapter?.profile??fields.get(packet.cte.mapId),opening=profile==='inn';
  const traits=chapter?{ring:true,woods:true,cover:true,leaves:true,clouds:true,...(chapter.traits.underground&&{ring:false,woods:false,cover:false,leaves:false,clouds:false}),...chapter.traits}:null;
  const ready=warmed??loadAssets(!traits||traits.woods||traits.cover||traits.flora);warmed=null;
  const [[art,groundArt,coverModels,...sets],land,scene,made,inn,lantern,heroAssets,chapterAssets]=await Promise.all([ready,chapter?chapter.land?.():openLand(profile),openScene(profile),!opening&&(!chapter||traits?.village)&&loadKit(packet),
    opening&&loadModels('tavern/tavern_set.glb'),opening&&loadModels('tavern/lantern.glb'),opening&&loadHero(),chapter&&loadChapter(chapter,packet)]);
  if(lantern)sets.push(lantern);
  const pieces=opening?openHero(heroAssets,inn,sets):null,kit=made?openKit(made,sets):null;
  const dressed=pieces?withHero(packet,PASS):packet;
  const own=hours[profile],look=createLook(profile,own,chapter?.palette),ground=createGround(dressed,groundArt,opening,land);
  const cast=castFor(opening);
  // Its own rock, floor to roof, wherever a chapter of act 2 names one.
  const stone=traits?.rock?createStone(ground,packet,traits):null;
  const props=createArtSet([...sets,pieces?.kit??kit?.models],ground,packet.placements,{drape:kit?.drape,sculpts:land?.sculpts});
  // One shelf of act 2 shapes for the map: the props and the far woods take the same trees from it.
  const beyondEdge=(!traits||traits.woods)?farKinds(packet):[];
  if(beyondEdge.length)props.shelf=createPlaces(props.models);
  const farTrees=beyondEdge.length?await farShapes(props.shelf,beyondEdge):null;
  // Lamps, windows and fires by the water lie on it after dark.
  const shine=chapter&&packet.surfaces?.water?.length?await createGlints(packet,()=>props.shelf??=createPlaces(props.models)):null;
  const outskirts=land?.broad?.hamlet?await createOutskirts(land.broad.hamlet,props.shelf??=createPlaces(props.models),land.broad.level):null;
  const tavern=createTavern(inn,props,look);
  if(tavern)for(const id of innPlacements)if(!/lantern/.test(id)||props.tiers('eave_lantern'))props.hidden.add(id);
  // Where the river leaves the map it goes on; no curtain of water hangs there.
  const open=!opening&&!traits?.underground;
  const gone=new Set(open?packet.hydrology?.outlets?.filter(o=>!o.to).map(o=>o.id):[]);
  const falls=open?createLateFalls(packet.falls?.filter(f=>!gone.has(f.id)),look):null;
  // What lives in this place: path lamps and log chutes, or a chapter's own scene.
  const pass=opening?createPassArt(packet,props,look,ground):
    chapter?createChapter({...chapter,traits},{packet,look,ground,props,stone,assets:chapterAssets}):
    holdScene(scene,{packet,props,look,ground,land,falls,kit,wind:own?.wind??1});
  // What one shot lets go: on the first pass its own scene draws it.
  const tricks=opening?pass:createPassArt(packet,props,look,ground,false);
  if(opening)writeLoops();
  const spans=kit&&!chapter?createSpans(packet,ground,kit.binder):null; // chapters draw their own bridges
  const air=createAir(look,{leaves:traits?.leaves??true});
  const hollow=!!chapter?.palette.some(mood=>mood.closed);
  let wood=null,rock=null;
  (inn||sets[3]).scene.traverse(o=>{if(!wood&&o.isMesh&&o.material.name==='RB_wood_old'&&o.material.normalMap)wood=o.material;if(!rock&&o.isMesh&&o.material.name==='RB_rock_field'&&o.material.normalMap)rock=o.material;});
  let cover,forest,hero,vista,facing,sowing;
  const [px0,py0,px1,py1]=ground.play,beyond=(x,y)=>x<px0-2||x>px1+2||y<py0-2||y>py1+2;
  const lampPoint=new THREE.Vector3();
  const rebirth={
    breeze:own?.wind??1,sight:chapter?.sight,look,packet,ground,props,tavern,camp:createCamp(props,look,{lettered:opening||profile==='act1-02'}),pass,tricks,cast,kit,lamps:tavern?.lamps.map(p=>[p.x,p.z,p.y]),
    // Terrain seams: visual ground, stone and everything that grows on it.
    terrain:{
      // Fill depth with the original, undeformed terrain triangles. The same
      // camera corridor and sidedness must be used before and after the cut.
      // The heavy layered surfaces can then run after opaque props and grass.
      prepass(landscape,cutaway,roles){
        const passes=new Map(),solids=[];
        pass?.openWith?.(cutaway.install);
        landscape.traverse(o=>{
          if(o.isMesh&&!o.isInstancedMesh&&o.material.userData.rbSolid)solids.push(o);
        });
        for(const mesh of solids){
          const m=mesh.material;
          let depth=passes.get(m);
          if(!depth){
            depth=new THREE.MeshBasicMaterial({side:m.side,colorWrite:false,fog:false,toneMapped:false});
            cutaway.install(depth,roles.get(m));
            passes.set(m,depth);m.userData.cutAs=depth.userData.cutAs;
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
      *finish(finish){const shaped=yield* ground.shape(finish.ground);yield* ground.paint(finish);return {...finish,ground:shaped};},
      material:key=>stone&&key==='bodyRock'?stone.body:stone&&(key==='cliff'||traits.underground&&key==='cteSteep'||traits.underground&&traits.floor!=='ground'&&key==='cteGround')?stone.shared:
        traits?.underground&&key==='water'?caveWater(traits.water||undefined):key==='cteGround'?ground.material('ground'):key==='bodyRock'||key==='cliff'||(!opening&&key==='cteSteep')?ground.material('rock'):key==='water'?waterMaterial(opening?PASS.falls:null,land?.plunges??traits?.water?.plunges,{...(land?.water??traits?.water),glass:pass?.glass}):null,
      current:geometry=>runRiver(geometry,land?.rivers),
      falls:list=>list?.filter(f=>!gone.has(f.id)&&!falls?.owns(f)),
      rock:opening&&(positions=>sculptRock(positions,(x,z)=>beyond(x,z)?.5:.06,(x,z)=>beyond(x,z)?1.6:.42)),
      *dress(group,spatial,meshes){
        const t0=performance.now();
        const on=part=>!traits||traits[part];
        const ring=on('ring')?new THREE.Mesh(yield* ground.ring(opening?beyondPainted:undefined),ground.material('ground')):null;
        if(ring){ring.name='REBIRTH outer hills';ring.renderOrder=80;ring.receiveShadow=true;ring.raycast=()=>{};ring.matrixAutoUpdate=false;}
        const river=meshes.find(m=>m.name==='water'),stream=ring&&ground.outflow.mesh(ground,river?.material);
        if(stream){ground.outflow.join(river);group.add(stream);meshes.push(stream);}
        ground.still=land?.mere;
        if(on('cover')){
          for(const [k,v] of sets[2]??[])if(/^(pebbles|stepstone)/.test(k))coverModels.set(k,v);
          // Young ferns are the sculpted fern, grown to a third.
          const ferns=[1,2,3].map(i=>sets[1]?.get('fern_v'+i)).filter(f=>f?.[2]);
          if(ferns.length){
            for(const k of [...coverModels.keys()])if(k.startsWith('fernlet'))coverModels.delete(k);
            ferns.forEach((f,i)=>coverModels.set('fernlet_v'+(i+1),[f[1],f[2]].map(parts=>parts.map(({geometry,material})=>({geometry:geometry.clone().scale(.42,.42,.42),material})))));
          }
          cover=yield* coverSteps(coverModels,ground,dressed,spatial,{spring:traits?.spring});
        }
        yield;
        if(on('woods'))forest=createForest(sets[0],sets[2],ground,dressed,farTrees);
        outskirts?.place(ground);
        for(const part of [ring,outskirts?.group,air.group,cover?.group,forest?.group,kit?.group])if(part)group.add(part);
        yield;
        if(chapter)pass.dress(group,spatial);
        if(land?.walls)group.add((facing=createFacing(land.walls,props,ground,land.stone,(x,y)=>spatial?.movement?.surfaceAt(x,y)?.z??null)).group);
        if(land?.crops)group.add((sowing=createFields(land.crops,ground,far)).group);
        yield;
        if(opening)group.add((vista=createVista(ground,look,art.crowns,tavern?.lamps)).group,createFalls(PASS.falls,ground,look).group);
        yield;
        if(falls)group.add(falls.group);
        if(spans)group.add(spans.group);
        if(tavern)group.add(tavern.group);
        yield;
        if(pieces){hero=createHero(pieces,{ground,look,pass:PASS,packet,props});group.add(hero.group);rebirth.hero=hero;}
        rebirth.buildMs=performance.now()-t0;if(ring)meshes.push(ring);
      },
      bridges:pieces?ownedBridges(packet):spans?.owned,otherDecks:chapter?null:geometry=>otherDecks(packet,geometry,spans?.owned), // drawn by m1/hero-span.mjs and act1/spans.mjs
      timber:wood&&(material=>timberMaterial(material,wood,rock??wood)),
      textures:stone?[...ground.textures,...stone.textures]:ground.textures,
    },
    sky:world=>createRebirthSky(world,art,look,hollow),
    prepareScenery(visible){
      // The tactical camera can hide whole batches until the first aim.
      // Lend one mesh per dormant material for linking, without reparenting.
      const seen=new Set(visible.children.map(o=>o.material));
      // Only the hillside reveals a second set of materials on foot.
      const terrace=profile==='act2-06'?pass:null;
      for(const part of [cover,forest,kit,terrace])part?.group?.traverse(o=>{
        if(!o.isMesh||seen.has(o.material))return;
        seen.add(o.material);
        visible.children.push(o);
      });
    },
    dispose(){
      if(tricks!==pass)tricks?.dispose();
      pass?.dispose();shine?.dispose();outskirts?.dispose();hero?.dispose();vista?.dispose();stone?.dispose();
      cover?.dispose();air.dispose();facing?.dispose();sowing?.dispose();falls?.dispose();spans?.dispose();props.dispose();props.shelf?.dispose();kit?.dispose();tavern?.dispose?.();
      releasePictures([coverModels,...sets,inn,made?.skins]);
      for(const image of [art.mountains,art.clouds,art.crowns])image.close?.();
      if(globalThis.__rb?.rebirth===rebirth)delete globalThis.__rb;
    },
    sound:opening?createPlaceSound:null,
    // One attachment per live renderer.
    attach(renderer,world,propBatches){
      const breeze=fieldBreeze(traits?.underground);
      const pipeline=createPipeline(renderer,look.fog,pass?.veil);
      pipeline.compose.waterline.value=land?.broad?.level??-1e4;
      pass?.mount(world,renderer);
      if(tricks!==pass)tricks?.mount(world,renderer);
      if(vista)world.add(vista.far);
      const filter=()=>createSkyEnvironment(renderer,look,Array.from({length:look.count},(_,t)=>({apply:()=>look.apply(t),
        earth:new THREE.Color(...look.mix('earth',t)),woods:new THREE.Color(...look.mix('woods',t))})),hollow);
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
        pipeline,climb:opening?createHour():chapter?()=>Math.round(Math.min(1,pass.mood)*96)/96:()=>0,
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
          // The evening at the inn runs on into the night of the pass.
          arrival=chapter?attached.climb():look.phase(arrival,minutes,parts.resting);
          const {sun,hemisphere,fog,shadow}=parts;attached.parts=parts;
          night=arrival;
          if(own?.weathered)look.overcast(weather);
          look.apply(arrival);
          sun.color.setRGB(...look.light('sun',arrival));sun.intensity=look.strength(arrival);
          hemisphere.color.setRGB(...look.light('sky',arrival));hemisphere.groundColor.setRGB(...look.light('ground',arrival));
          hemisphere.intensity=look.mix('fill',arrival);
          world.environmentIntensity=look.mix('environment',arrival);lamplit.rbLamp.value=1-look.mix('daylit',arrival);mirror.rbMirror.value=.92/Math.max(.1,world.environmentIntensity);
          fog.color.copy(look.fog.fogColor.value);
          const rim=outline.rbRim.value.setRGB(...look.light('outline',arrival));
          const scatter=weather?.id==='fog'?Math.min(.16,.8*weather.mist):0;
          outline.rbMistLight.value.copy(rim).multiplyScalar(scatter/Math.max(.5,rim.r,rim.g,rim.b));
          shadow.intensity=look.mix('shadow',arrival);
          // Turned round, the radius says that no day exists past the edge of this shadow map.
          if(chapter)beam.light=sun;
          if(chapter)shadow.radius=(look.mix('soft',arrival)||1.05)*(look.closed(arrival)>.5?-1:1);
          pipeline.beyond=shadow.radius<0?2:1;
          const {grade,compose}=pipeline;
          grade.exposure.value=look.mix('exposure',arrival);grade.saturation.value=look.mix('saturation',arrival);
          grade.contrast.value=look.mix('contrast',arrival);grade.vignette.value=look.mix('vignette',arrival);
          grade.bloomGain.value=look.mix('bloom',arrival);
          grade.shadowsTint.value.fromArray(look.mix('shadowsTint',arrival));grade.lightsTint.value.fromArray(look.mix('lightsTint',arrival));
          compose.shaftColor.value.setRGB(...look.mix('shaft',arrival));compose.aoTint.value.setRGB(...look.mix('aoTint',arrival));
          if(own?.weathered&&look.veil){look.sheet(sun.color,look.veil*.55,1);look.sheet(hemisphere.color,look.veil*.5,1);grade.saturation.value*=1-.16*look.veil;grade.contrast.value*=1-.05*look.veil;hemisphere.intensity*=1-.4*look.veil**2;world.environmentIntensity*=1-.4*look.veil**2;}
          if(!opening&&(!own||own.weathered)&&weather&&!(traits?.underground&&look.closed(arrival)>.5)){
            sun.intensity*=weather.key;hemisphere.intensity*=weather.fill;
            shadow.intensity*=.36+.64*weather.key;
          }
          return look.key(arrival).toArray();
        },
        render(draw,camera,{sun,time=0,clock=time,windSpeed,spirit=false,above=null,lamps:burning=[]}){
          updateGroundFilter(renderer,ground.uniforms);
          setFrost(traits?.frost);setShore(pass?.ctx?.shore);
          humanClock.hmTime.value=time;
          breeze(time,windSpeed,rebirth.breeze*(pass?.stir?.()??1));
          tavern?.update(time,camera.position);
          cover?.update(camera);shine?.update(camera,[...pass?.ctx?.flames??[],...outskirts?.flames??[]]);outskirts?.update(time,camera);forest?.update?.(camera);facing?.update(camera);air.update(camera);hero?.update(clock,camera,above);pass?.view?.(clock,camera,above);vista?.update(clock,camera,pass?.air());
          environment.blend(Math.max(0,night));
          pipeline.shadowLight=sun;if(sun)falls?.light(sun.color,sun.intensity,lampPoint.copy(sun.position).sub(sun.target.position));
          // From above, the air between lens and ground is not scenery: clear it
          // and let the light gather where the player is looking.
          camera.getWorldDirection(lampPoint);
          const height=above?smooth(-lampPoint.y,.18,.42):0,reach=above?camera.position.distanceTo(above):0;
          const [dense,fall,level,base]=look.mix('fogShape',night);
          // In a hall that air is the depth itself, and more of it stays.
          const [thin,even]=look.mix('clearAbove',night)||[.72,.55];
          const damp=look.damp;
          look.fog.fogShape.value.set((dense+damp*.019)*(1-thin*height),fall*(1-.35*damp),level,(base+damp*.0062)*(1-even*height));
          // Seen from above there is no sky to carry the picture: deepen it.
          pipeline.grade.contrast.value=look.mix('contrast',night)+(opening?.11:0)*height;
          look.fog.fogPhase.value.z=look.mix('fogPhase',night)[2]+Math.max(0,reach-6)*height;
          // The eye opens under the trees past the yard, and closes again in the clearing.
          const past=!tavern?0:Math.hypot(camera.position.x-ground.yard.x,camera.position.z-ground.yard.y);
          pipeline.grade.exposure.value=look.mix('exposure',night)*(1+.42*smooth(past,8,11)*(1-smooth(past,17,26))*Math.max(0,1-Math.max(0,night)));
          pipeline.compose.poolGain.value=(opening?.78:look.mix('pool',night)||.62)*height;
          if(chapter){const [range,falloff,from]=look.mix('shaftShape',night)||[34,.09,-3];pipeline.half.shaft.value.set(range,falloff,from,pipeline.half.shaft.value.w);}
          if(above)pipeline.compose.poolAt.value.copy(above);
          pipeline.grade.spirit.value=spirit?1:0;
          // The strongest visible lamps leave a glow in the evening air.
          const lamps=[],charges=[];
          const collect=o=>{
            if(o.name==='aim3d-charge')charges.push(o);
            if(!o.isPointLight||o.intensity<=0)return;
            o.getWorldPosition(lampPoint);
            lamps.push({at:lampPoint.clone(),light:o,rank:o.intensity/(4+lampPoint.distanceToSquared(camera.position))});
          };
          // The instanced prop tree holds colour and shadow meshes. Its
          // practical lights are supplied separately by world3d-light.
          for(const child of world.children)if(child!==propBatches)child.traverseVisible(collect);
          for(const {at,light} of [...pass?.air()??[],...tricks!==pass&&tricks?.air()||[]])lamps.push({at,light,rank:light.intensity/(4+at.distanceToSquared(camera.position))});
          // Below ground every lamp stands in damp air.
          const halo=chapter?look.mix('halo',night):0;
          if(halo)for(const l of burning)lamps.push({at:l.position,light:l,gain:halo,rank:halo*l.intensity/(4+l.position.distanceToSquared(camera.position))});
          lamps.sort((a,b)=>b.rank-a.rank);
          const u=pipeline.compose;
          u.lampTotal.value=Math.min(6,lamps.length);
          for(let i=0;i<u.lampTotal.value;i++){
            const {at,light,gain=1}=lamps[i];
            u.lamps.value[i].set(at.x,at.y,at.z,1.1);
            // Lit air is seen from across the yard; beside the fire it would veil the faces.
            const veil=.22+.78*smooth(at.distanceTo(camera.position),2.5,9);
            u.lampColors.value[i].copy(light.color).multiplyScalar(light.intensity*.0018*veil*gain);
          }
          // Guides, marks and effects are information and light, not scenery:
          // the evening air must not wash them out.
          marked.length=front.children.length=0;
          for(const child of world.children){
            if(!child.visible)continue;
            if(child.isMesh||child.isLine||child.userData.overAir)mark(child);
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
        stats:()=>({...pipeline.stats(),profile,swapped:props.count,forest:forest?.count??0,cover:cover?.stats().total??0}),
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
