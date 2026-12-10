import {readFile, writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {writeGenerated} from '../../shared/write-generated.mjs';
import {applyCteHydrology, buildCtePacket, cteRevisionPayload, loadCteMap, previewCteFlood, resolveCteHydrology, serializeCteMap} from '../src/cte/map.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';
import {createCteMovement} from '../src/cte/movement.mjs';
import {worldCoordinates} from '../src/world3d-coordinates.mjs';

const catalogPath=new URL('../editable/terrain/doodads.json',import.meta.url);
export const labSource=new URL('../editable/cte/cte-lab.hmap.json',import.meta.url);
export const labPacket=new URL('../data/cte-lab-world3d.json.gz',import.meta.url);

export async function compileFile(file,catalogFile=catalogPath) {
  const [source,catalog]=await Promise.all([readFile(file,'utf8'),readFile(catalogFile,'utf8')]);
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

const jsonFile=path=>readFile(path,'utf8').then(JSON.parse);

async function draftCommand(command,args){
  const [{generateMapDraft,assessMapDraft,mapDraftPacketRevision},catalog]=await Promise.all([
    import('../editor/map-draft.mjs'),jsonFile(catalogPath)
  ]);
  let result,out,receiptFile,inputs;
  if(command==='draft'){
    const [plan,path,receipt]=args;
    if(!plan||!path)throw Error('draft PLAN OUT [RECEIPT]');
    inputs=[plan];out=path;receiptFile=receipt;
    result=generateMapDraft(await jsonFile(plan),catalog);
  }else if(command==='assess'){
    const [source,plan,receipt]=args;
    if(!source)throw Error('assess MAP [PLAN] [RECEIPT]');
    const map=await jsonFile(source);
    inputs=[source,plan].filter(Boolean);receiptFile=receipt;
    result=assessMapDraft(map,plan?await jsonFile(plan):map.authoring?.draft?.plan,catalog);
  }else if(command==='regenerate'){
    const [source,plan,path,x,y,w,h,layers,receipt]=args;
    if(![source,plan,path,x,y,w,h,layers].every(v=>v!==undefined))
      throw Error('regenerate MAP PLAN OUT X Y WIDTH HEIGHT LAYERS [RECEIPT]');
    const [base,recipe]=await Promise.all([jsonFile(source),jsonFile(plan)]);
    inputs=[source,plan];out=path;receiptFile=receipt;
    result=generateMapDraft(recipe,catalog,{base,selection:{x:+x,y:+y,width:+w,height:+h},layers:layers.split(',')});
  }else{
    const [source,recipe,path,receipt]=args;
    if(!source||!recipe||!path)throw Error('draft-edit MAP OPERATION OUT [RECEIPT]');
    const {applyMapDraftEdit}=await import('../editor/map-draft-edit.mjs');
    const [base,edit]=await Promise.all([jsonFile(source),jsonFile(recipe)]);
    inputs=[source,recipe];out=path;receiptFile=receipt;
    result=applyMapDraftEdit(base,edit,catalog);
  }
  const inputPaths=inputs.map(path=>resolve(path));
  if([out,receiptFile].filter(Boolean).some(path=>inputPaths.includes(resolve(path)))||
    out&&receiptFile&&resolve(out)===resolve(receiptFile))throw Error('Plan, HMAP 및 영수증은 서로 다른 경로를 사용하세요.');
  const {receipt,packet}=result;
  if(packet)receipt.packetRevision=await mapDraftPacketRevision(packet);
  if(receiptFile)await writeGenerated(receiptFile,serializeCteMap(receipt));
  if(!receipt.ok){
    if(!receiptFile)process.stdout.write(serializeCteMap(receipt));
    throw Error(receipt.diagnostics.filter(d=>d.hard&&d.status!=='pass')
      .map(d=>`${d.id} · ${d.message}`).join('\n')||'초안의 필수 조건이 충족되지 않았습니다.');
  }
  if(out)await writeGenerated(out,serializeCteMap(result.map));
  if(!out&&!receiptFile)process.stdout.write(serializeCteMap(receipt));
  else console.log(result.map.mapId,receipt.packetRevision??receipt.packetFingerprint??'valid');
}

async function main([command,input,output,y,...rest]) {
  if(command==='terrain-body-edit'){
    if(!input||!output||!y||[input,output].some(p=>resolve(p)===resolve(y)))throw Error('terrain-body-edit MAP COMMAND OUT (별도 출력 경로)');
    const {editTerrainBodies}=await import('../editor/terrain-body-edit.mjs');
    const next=editTerrainBodies(loadCteMap(await readFile(input,'utf8')),await jsonFile(output),await jsonFile(catalogPath));
    await writeGenerated(y,serializeCteMap(next));return;
  }
  if(command==='terrain-preset'||command==='draft'){
    if(!input||!output)throw Error(command+' PLAN OUT [RECEIPT]');
    const plan=await jsonFile(input);
    if(command==='terrain-preset'||plan.kind==='terrain-preset'){
      if(resolve(input)===resolve(output))throw Error('Plan과 HMAP 경로를 분리하세요.');
      return draftCommand('draft',[input,output,y]);
    }
  }
  if(['draft','assess','regenerate','draft-edit'].includes(command))return draftCommand(command,[input,output,y,...rest]);
  if(command==='build-lab'&&!input) {
    console.log(await writePacket(labSource,labPacket));
    return;
  }
  if(!input)throw new Error('Usage: cte-map-cli.mjs validate MAP | format MAP OUT | build MAP OUT[.gz] | at MAP X Y [CEILING] | flood MAP X Y LEVEL [EXCLUDE_ID] | hydrology MAP [OUT] | review-legacy MAP XYZ_PACKET | build-lab\n'+
    'Terrain-only MapPlan: terrain-preset PLAN OUT | Map Draft: draft PLAN OUT [RECEIPT] | assess MAP [PLAN] [RECEIPT] | regenerate MAP PLAN OUT X Y WIDTH HEIGHT LAYERS [RECEIPT] | draft-edit MAP OPERATION OUT [RECEIPT]');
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
