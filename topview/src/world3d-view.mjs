import {THREE} from '../characters/world-api.mjs';
import {buildWorldTerrain} from './world3d-terrain.mjs';
import {buildWorldProps} from './world3d-props.mjs';
import {loadWorldActors} from './world3d-actors.mjs';
import {fieldZoom} from './perspective.mjs';
import {activeTargets} from './field-signals.mjs';
import {actorBody} from './body.mjs';
import {drawWorldOverlay, WorldMarks, worldAimPreview} from './world3d-overlay.mjs';
import {WorldBattleDiagnostics} from './world3d-debug.mjs';
import {worldLight} from './world3d-light.mjs';
import {WorldProjectiles} from './world3d-projectiles.mjs';
import {artQLanternSocket,bridgeLantern} from './world3d-artq-light.mjs';
import {addAct1Connectors} from './world3d-connector-trim.mjs';
import {dressShrine} from './world3d-artq-shrine.mjs';
import {terrainArt} from './world3d-surface-art.mjs';
import {buildWorldEnvironment} from './world3d-environment.mjs';
import {objectArt} from './world3d-object-art.mjs';

const mapPixelsPerMeter=40;
const fov=38;
const rad=Math.PI/180;
const defaultPitch=44*rad;
const clamp=THREE.MathUtils.clamp;

export async function world3dScene(Base,{base,map,field,projection,packet,spatial}) {
  const world=new THREE.Scene();
  const landscape=new THREE.Group(),props=new THREE.Group();
  world.add(landscape,props);
  const art=terrainArt(location.search);
  const finish=objectArt(location.search);
  const terrain=buildWorldTerrain(map,packet,landscape,art,spatial);
  const [propsReport,actorLibrary]=await Promise.all([
    buildWorldProps(map,props,terrain,finish),loadWorldActors(base,finish),terrain.ready,
  ]);
  const trim=art?.materialFinish&&packet.collision?addAct1Connectors({THREE,scene:landscape,map,packet,terrain}):null;
  if(trim)await trim.ready;
  let environment;
  if(art?.scatter){
    const decoration=new THREE.Group();
    decoration.name='Terrain decoration';
    environment=buildWorldEnvironment(map,packet,propsReport,decoration,art.quality);
    world.add(decoration);
  }
  const query=new URLSearchParams(location.search);
  if(query.get('artq')!=='0'&&query.get('artqProps')!=='0'&&query.get('artqShrine')!=='0'){
    dressShrine(world,propsReport.placed);
  }
  const review=location.pathname.endsWith('/world3d.html');
  const showSamples=review&&query.has('art5')&&query.get('art5')!=='0';
  const showLantern=query.get('artq')!=='0'&&query.get('artqLamp')!=='0';
  const previewModule=showSamples?await import('./world3d-art5-preview.mjs'):null;
  const art5Preview=showSamples?await previewModule.prepareArt5Preview(query,{map,terrain,packet,propsReport}):null;
  const artLamp=showLantern?bridgeLantern(world,artQLanternSocket(review?query:new URLSearchParams(),{propsReport}),
    query.get('artqLamp'),!!art5Preview):null;
