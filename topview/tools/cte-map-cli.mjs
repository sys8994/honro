import {readFile, writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {writeGenerated} from '../../shared/write-generated.mjs';
import {applyCteHydrology, buildCtePacket, cteRevisionPayload, loadCteMap, previewCteFlood, resolveCteHydrology, serializeCteMap} from '../src/cte/map.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';
import {createCteMovement} from '../src/cte/movement.mjs';
import {worldCoordinates} from '../src/world3d-coordinates.mjs';

const catalogPath=new URL('../editable/terrain/doodads.json',import.meta.url);
export const labSource=new URL('../editable/cte/cte-lab.hmap.json',import.meta.url);
export const labPacket=new URL('../data/cte-lab-world3d.json.gz',import.meta.url);

export async function compileFile(file) {
  const [source,catalog]=await Promise.all([readFile(file,'utf8'),readFile(catalogPath,'utf8')]);
  const packet=buildCtePacket(loadCteMap(source),JSON.parse(catalog));
  packet.elevationRevision='cte1-'+createHash('sha256')
    .update(serializeCteMap(cteRevisionPayload(packet))).digest('hex').slice(0,16);
  return packet;
}

export async function writePacket(file,out) {
  const packet=await compileFile(file);
  const text=JSON.stringify(packet)+'\n';
  await writeGenerated(out instanceof URL?fileURLToPath(out):out,String(out).endsWith('.gz')?gzipSync(text,{level:6}):text);
  return packet.elevationRevision;
}

function legacyReference(map,packet) {
  if(packet.version!==1||packet.visualHash!==map.meta?.visualHash)
    throw new Error('Legacy map and XYZ packet do not match');
  const collision=buildWorldCollision(packet,map.meta.map3 ? .00002 : 0);
  const coords=worldCoordinates(map,packet,collision);
  const at=(x,y)=>{
    const p=coords.toWorld(x*map.cell,y*map.cell);
    const s=collision.support(p.x,p.y,p.z+.002,f=>f.landable);
    return {...p,surfaceId:s?.id??null,kind:s?.kind??null};
  };
  const items=rows=>Object.fromEntries(Object.entries(rows??{}).map(([id,row])=>[id,{...row,world:at(row.x,row.y)}]));
  const links=[...packet.connectors,...packet.bridges].map(({id,kind,sides,levels,steps,finish})=>({
    id,kind,steps,finish,ends:sides.map((side,i)=>side.map(([x,y])=>{
      return at(x/map.tileWidth,(y-levels[i]*map.relief.rise)/map.tileHeight);
    }))
  }));
  return {stage:map.meta.stage,source:map.meta.source,mapRevision:map.meta.revision,packetRevision:packet.elevationRevision,
    anchors:items(map.anchors),actors:items(map.actorSites),spawns:items(map.spawnSites),
    objects:map.objects.map(row=>({...row,world:at(row.x,row.y)})),links,falls:packet.falls??[],
    review:[
      'Trace explicit cliff edges and split fans from the retained XYZ cliff faces. A grid cannot encode every legacy contour exactly.',
      'Transfer water offsets, bridge and stair footprints, objective and event IDs from the retained map and packet.',
      'Null support references need a manual placement decision. Revalidate all footprints after terrain changes.'
    ]};
}

async function main([command,input,output,y,...rest]) {
  if(command==='build-lab'&&!input) {
    console.log(await writePacket(labSource,labPacket));
    return;
  }
  if(!input)throw new Error('Usage: cte-map-cli.mjs validate MAP | format MAP OUT | build MAP OUT[.gz] | at MAP X Y [CEILING] | flood MAP X Y LEVEL [EXCLUDE_ID] | hydrology MAP [OUT] | review-legacy MAP XYZ_PACKET | build-lab');
  if(command==='hydrology'){
    const source=loadCteMap(await readFile(input,'utf8'));
    if(source.hydrology?.mode!=='auto')throw new Error('Enable hydrology.mode=auto in a copy before resolving.');
    if(output){
      const next=applyCteHydrology(source),catalog=JSON.parse(await readFile(catalogPath,'utf8'));
      buildCtePacket(next,catalog);
      await writeFile(output,serializeCteMap(next));
    }else{
      const {outlets,reaches,generated,diagnostics}=resolveCteHydrology(source);
      process.stdout.write(serializeCteMap({outlets,reaches,generated,diagnostics}));
    }
    return;
  }
  if(command==='flood'&&[output,y,rest[0]].every(v=>v!==undefined&&Number.isFinite(Number(v)))) {
    const source=loadCteMap(await readFile(input,'utf8'));
    const seed={x:Number(output),y:Number(y)};
    process.stdout.write(serializeCteMap(previewCteFlood(source,seed,Number(rest[0]),{excludeId:rest[1]})));
    return;
  }
  if(command==='review-legacy'&&output){
    const [map,packet]=await Promise.all([input,output].map(p=>readFile(p,'utf8').then(JSON.parse)));
    process.stdout.write(serializeCteMap(legacyReference(map,packet)));
    return;
  }
  if(command==='format'&&output) {
    await compileFile(input);
    await writeFile(output,serializeCteMap(loadCteMap(await readFile(input,'utf8'))));
    return;
  }
  if(command==='build'&&output) {
    console.log(await writePacket(input,output));
    return;
  }
  const packet=await compileFile(input);
  if(command==='validate') {
    console.log(packet.cte.mapId,packet.elevationRevision);
    return;
  }
  if(command==='at'&&[output,y,...rest].every(v=>v!==undefined&&Number.isFinite(Number(v)))) {
    const collision=buildWorldCollision(packet);
    const movement=createCteMovement(packet,collision);
    const p=movement.surfaceAt(Number(output),Number(y),rest.length?Number(rest[0]):Infinity);
    console.log(JSON.stringify({surface:p??null,walkable:movement.canStand(p),
      ...(packet.cte.waterDepthLimit!==undefined?{waterDepth:movement.waterDepth(p)}:null)}));
    return;
  }
  throw new Error('Unknown command or invalid arguments: '+command);
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)
  main(process.argv.slice(2)).catch(error=>{console.error(error.message);process.exitCode=1;});
