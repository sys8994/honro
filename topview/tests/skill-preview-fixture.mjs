import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import {buildCore} from '../../game/engine/build.mjs';
import {terrainSpace} from '../src/terrain.mjs';
import {spatialEngine} from '../src/engine.mjs';
import {createWorldCombat} from '../src/world3d-combat.mjs';
import {installSpatialPreviews} from '../src/world3d-skill-preview.mjs';

// The renderer/DOM are inert; the production setup, native engine, trajectories,
// passive triggers and applied/unlearned controls run against the real preview field.
vm.runInThisContext(await buildCore({topview:true}));
const C=globalThis.HONRO_CORE;
globalThis.HonroTopview={world3d:true};
vm.runInThisContext(await readFile(new URL('../../shared/runtime/world.js',import.meta.url),'utf8'));
globalThis.MutationObserver=class{observe(){}disconnect(){}};
globalThis.document={createElement:()=>({dataset:{},setAttribute(){},remove(){},append(){}})};
vm.runInThisContext(await readFile(new URL('../../shared/runtime/skill-preview.js',import.meta.url),'utf8'));
const read=async path=>JSON.parse(await readFile(new URL(path,import.meta.url),'utf8'));
const map=await read('../data/yeonmok.json'),packet=await read('../data/yeonmok-world3d-hybrid.json');
const world=createWorldCombat(map,packet),space=terrainSpace(map,world);
const field={spatial:world,space,Engine:spatialEngine(C,space,null,world),Scene:{createSkillPreview:()=>({
  reset(){},event(){},dispose(){},draw(){return{};},effectsPlaying(){return false;}
})}};
const api=globalThis.HonroSkillPreview;
installSpatialPreviews(globalThis,async()=>field);
const canvas={isConnected:true,after(){},closest(){return null;}};
export {C,api,canvas};
