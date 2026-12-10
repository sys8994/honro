// Serve the repository root and call renderTerrainThumbnails in a browser.
// Save each returned data URL as its key plus .webp in cave-thumbnails.
import {THREE} from '../../../topview/characters/world-api.mjs';
import {createMap} from '../../../topview/editor/terrain-edit.mjs';
import {createEnvA2FinalLab} from '../../../topview/editor/terrain-x3-labs.mjs';
import {buildCtePacket,cteRuntimeMap} from '../../../topview/src/cte/map.mjs';
import {CAVE_MATERIALS,paintTerrainCell} from '../../../topview/src/cte/environment-catalog.mjs';
import {makeRockProfile} from '../../../topview/src/cte/rock-surface.mjs';
import {buildWorldTerrain} from '../../../topview/src/world3d-terrain.mjs';
import {terrainArt} from '../../../topview/src/world3d-surface-art.mjs';
import {localEnvironmentLighting} from '../../../topview/src/world3d-environment-zones.mjs';

export async function renderTerrainThumbnails(){
  const canvas=document.createElement('canvas');
  const render=new THREE.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});
  render.setSize(128,128);render.toneMapping=THREE.NeutralToneMapping;
  const camera=new THREE.PerspectiveCamera(38,1,.08,200),art=terrainArt('');
  const scene=new THREE.Scene();scene.background=new THREE.Color('#22292c');
  const group=new THREE.Group(),sun=new THREE.DirectionalLight(0xffdec4,2.20);
  const hemi=new THREE.HemisphereLight(0xc9d7ed,0x84817a,1.38);
  sun.position.set(-3,5,3);scene.add(sun,hemi,group);
  const result={};
  async function capture(id,packet,from,target){
    const terrain=buildWorldTerrain(cteRuntimeMap(packet),packet,group,art);
    await terrain.ready;
    const focus=new THREE.Vector3(...target);
    camera.position.fromArray(from);camera.lookAt(focus);
    localEnvironmentLighting(packet.environmentZones,focus,sun,hemi,()=>render.render(scene,camera));
    result[id]=canvas.toDataURL('image/webp',.91);
    terrain.dispose();
  }
  const options=[...Object.keys(CAVE_MATERIALS),'limestone-karst','flowstone-eroded'];
  for(const mode of options){
    const map=createMap({width:8,height:8,cellMeters:1,material:'rock',initialHeight:0});
    const paint=CAVE_MATERIALS[mode]?mode:'limestone-dry';
    for(let y=0;y<=8;y++)for(let x=0;x<=8;x++){
      map.terrain.heights[y*9+x]=.6*Math.cos(x*.66+y*.4)+.19*Math.sin(y*2.2+x*.91);
      if(x<8&&y<8)paintTerrainCell(map.terrain,y*8+x,paint);
    }
    if(!CAVE_MATERIALS[mode])map.terrain.surfaceProfile={...makeRockProfile(mode,31871),rect:[0,0,8,8]};
    await capture(mode,buildCtePacket(map),[7,5.4,9.6],[3.9,.05,4.2]);
  }
  const catalog=await fetch(new URL('../../../topview/editable/terrain/doodads.json',import.meta.url)).then(r=>r.json());
  const packet=buildCtePacket(createEnvA2FinalLab(),catalog);
  const abyss=packet.environmentZones.find(zone=>zone.preset==='abyss-red');
  for(const preset of ['abyss-red','abyss-blue','abyss-dark']){
    await capture(preset,{...packet,environmentZones:[{...abyss,preset}]},[33.6,4.3,18.1],[31.9,-3,15.45]);
  }
  await capture('cave',packet,[5.4,2.4,8.1],[10,1.3,7.4]);
  await capture('mountain',{...packet,environmentZones:[]},[44,8.5,14],[38,0,8.4]);
  render.dispose();
  return result;
}
