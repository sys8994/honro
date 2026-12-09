import {readFileSync,writeFileSync} from 'node:fs';
import {buildCtePacket,loadCteMap,serializeCteMap,previewCteVolumeSculpt,setCteVolumeRegion} from '../src/cte/map.mjs';
import {createCteX3MixedLab,createCteX3CaveLab,createCteX3FloatingLab} from '../editor/terrain-x3-labs.mjs';
const [action,input,recipe,output]=process.argv.slice(2);
const labs={mixed:createCteX3MixedLab,cave:createCteX3CaveLab,floating:createCteX3FloatingLab};
const write=(path,map)=>{const packet=buildCtePacket(map);writeFileSync(path,serializeCteMap(map),{flag:'wx'});console.log(JSON.stringify({map:map.mapId,volume:packet.cte.volumeRegion,triangles:packet.collision.surfaces.reduce((s,g)=>s+g.points.length/9,0)}));};
if(action==='lab'&&labs[input]&&recipe&&!output)write(recipe,labs[input]());
else if(['region','volume'].includes(action)&&input&&recipe&&output){
  const map=loadCteMap(readFileSync(input,'utf8')),command=JSON.parse(readFileSync(recipe,'utf8'));
  if(action==='region')write(output,setCteVolumeRegion(map,command));
  else{
    const {regionId,...operation}=command;
    write(output,setCteVolumeRegion(map,previewCteVolumeSculpt(map,operation,{},undefined,regionId).candidate));
  }
}else{console.error('node topview/tools/cte-x3-labs.mjs lab cave|floating|mixed OUTPUT | region INPUT RECIPE OUTPUT | volume INPUT OP OUTPUT');process.exitCode=1;}
