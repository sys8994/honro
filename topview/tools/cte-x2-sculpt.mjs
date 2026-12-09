import {readFileSync,writeFileSync} from 'node:fs';
import {buildCtePacket,loadCteMap,serializeCteMap} from '../src/cte/map.mjs';
import {applyTerrainSculpt,makeTerrainBody} from '../src/cte/terrain-sculpt.mjs';
import {createCteX2Lab} from '../editor/terrain-sculpt-lab.mjs';

// CLI writes only an explicitly chosen output file, never overwrites input.
const [action,input,recipe,output]=process.argv.slice(2);
if(action==='lab'&&input&&!recipe){
  const map=createCteX2Lab();buildCtePacket(map);
  writeFileSync(input,serializeCteMap(map),{flag:'wx'});
}else if(['sculpt','body'].includes(action)&&input&&recipe&&output){
  const map=loadCteMap(readFileSync(input,'utf8')),command=JSON.parse(readFileSync(recipe,'utf8'));
  if(action==='sculpt'){
    const i=(map.terrainBodies??[]).findIndex(b=>b.id===command.targetBody);
    if(i<0)throw Error('Unknown terrain body');
    map.terrainBodies[i]=applyTerrainSculpt(map.terrainBodies[i],command.operation);
  }else{
    (map.terrainBodies??=[]).push(makeTerrainBody(command.id,command.center,command.half,command.options));
  }
  buildCtePacket(map);
  writeFileSync(output,serializeCteMap(map),{flag:'wx'});
}else{
  console.error('node topview/tools/cte-x2-sculpt.mjs lab OUTPUT | sculpt INPUT RECIPE OUTPUT | body INPUT RECIPE OUTPUT');
  process.exitCode=1;
}
