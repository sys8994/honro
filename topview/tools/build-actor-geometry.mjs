import {readFile,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';

const manifestFile=new URL('../assets/characters3d/manifest.json',import.meta.url);
const outputFile=new URL('../src/actor-geometry-data.mjs',import.meta.url);

// The existing model manifest is the authoring source. Physics can read the
// generated ES module without fetching a GLB or creating a renderer.
export async function buildActorGeometry({check=false}={}){
  const manifest=JSON.parse(await readFile(manifestFile,'utf8'));
  const rows={};
  for(const [model,entry] of Object.entries(manifest)){
    const geometry=entry.geometry;
    if(!geometry)throw Error(`Missing authored geometry for ${model}`);
    const [bottom,top,radius]=geometry.envelope;
    if(!(Number.isFinite(bottom)&&Number.isFinite(top)&&top>bottom&&radius>0)){
      throw Error(`Invalid authored geometry for ${model}`);
    }
    if(!geometry.profile||!geometry.root||!geometry.sockets?.source){
      throw Error(`Incomplete authored geometry for ${model}`);
    }
    rows[model]={...geometry,model,asset:geometry.asset??`topview/assets/characters3d/${model}.glb`,
      source:entry.source??geometry.source};
  }
  const source='// Generated from topview/assets/characters3d/manifest.json.\n'+
    '// Regenerate with node topview/tools/build-actor-geometry.mjs.\n'+
    'export const actorGeometryMetadata='+JSON.stringify(rows,null,2)+';\n';
  if(check){
    if(await readFile(outputFile,'utf8')!==source)throw Error('Authored actor geometry is stale');
  }else await writeFile(outputFile,source);
  return rows;
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const rows=await buildActorGeometry({check:process.argv.includes('--check')});
  console.log(`Actor geometry ready, ${Object.keys(rows).length} authored models`);
}
