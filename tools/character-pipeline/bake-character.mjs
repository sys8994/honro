#!/usr/bin/env node
import {spawnSync} from 'node:child_process';
import {existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, statSync, writeFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {characterEditor, changeVertex, prepareShape} from '../../topview/face-editor/character-shape.mjs';
import {THREE} from '../../topview/characters/world-api.mjs';
import {BUNDLE_FORMAT, migrateV7Bundle, migrateV7Session, MAX_FILE_BYTES} from '../../topview/face-editor/state.mjs';
import {heroes} from '../../topview/face-editor/catalog.mjs';
import {bakeCharacterGlb} from './hce-glb.mjs';
import {loadGeometry, localBasis, localCandidate, read, root} from './hce-assets.mjs';
import {sha256} from './face-lite-glb.mjs';
import {bakeV7Glb,bakeV7DirectGlb,bakeV7WideGlb} from '../../topview/face-editor/sodan-v7.mjs';
import {neutralSodanGlb,F03_ID,F03_R6_ID,F03_R2_ID,bakeF03Glb} from '../../topview/face-editor/sodan-f03.mjs';
import {materializeR3} from '../../topview/face-editor/sodan-surface-r3.mjs';
import {softenSodanSkin,SOFT_TONE_HASH} from '../../topview/face-editor/sodan-skin-tone.mjs';
import {bakeHwigyeom,PREVIOUS_HWIGYEOM_ID} from '../../topview/face-editor/hwigyeom-runtime.mjs';
import {bakeSeoloRuntimeGlb,SEOLO_RUNTIME_ID} from '../../topview/face-editor/seolo-runtime.mjs';
import {bakeDamheoRuntimeGlb,DAMHEO_RUNTIME_ID} from '../../topview/face-editor/damheo-runtime.mjs';

function blender(input,args){
  const command=spawnSync(process.env.BLENDER||'blender',[
    '-b','-t','2',input,'--python-exit-code','1',
    '-P',join(root,'tools/character-pipeline/hce_source.py'),'--',...args
  ],{stdio:'inherit'});
  if(command.status!==0)throw command.error??new Error('The Blender source could not be processed.');
}

function sourceEdits(basis, parameters, source, result, editor, model){
  const {active,legacy,order}=prepareShape(basis,parameters);
  const legacyParts=new Map();
  let offset=0;
  for(const {name,count} of basis.seoloFace?.parts??[]){
    legacyParts.set(name,offset);
    offset+=count*3;
  }
  const at=new Map(basis.parts.map((p,i)=>[p.name,i]));
  const bones={};
  for(const [i,d] of (result.offsets?.world??[]).entries())
    if(basis.nodes[i].name&&d.some(v=>Math.abs(v)>1e-10))bones[basis.nodes[i].name]=d;
  const objects={};
  for(const {name,object,rows} of source){
    const i=at.get(name);
    if(i===undefined)throw Error(`Unmapped Blender part ${name}`);
    const part=basis.parts[i];
    const update=objects[object]??={vertices:[],hide:false};
    update.hide||=parameters.hideOrnament===1&&part.role==='ornament';
    for(const [vertex,xyz,base,weights] of rows){
      const rgb=[...base], delta=changeVertex(basis,active,parameters,xyz,i,rgb,[0,0,0]);
      const old=legacyParts.get(name);
      if(legacy&&old!==undefined)
        for(let axis=0;axis<3;axis++)delta[axis]+=legacy[old+vertex*3+axis];
      if(order)order.edit(xyz,part,delta,rgb);
      if(result.anatomy){
        // Use Blender glTF's four strongest deforming weights and normalize.
        const influences=weights.filter(([name])=>basis.nodeByName[name])
          .sort((a,b)=>b[1]-a[1]).slice(0,4);
        const total=influences.reduce((sum,[,weight])=>sum+weight,0);
        for(const [name,weight] of influences){
          const shift=result.anatomy.world[basis.nodeByName[name].index];
          for(let axis=0;axis<3;axis++)delta[axis]+=shift[axis]*weight/total;
        }
      }
      const color=rgb.map((value,axis)=>value-base[axis]);
      if(delta.some(Boolean)||color.some(Boolean))update.vertices.push([vertex,delta,color]);
    }
  }
  const contacts={};
  if(result.retarget){
    const matrices=basis.nodes.map(n=>n.matrix?new THREE.Matrix4().fromArray(n.matrix):null);
    const shift=new THREE.Vector3();
    for(const clip of model.animations){
      const {times,rows,rotations}=editor.contacts.curves(clip,result);
      const edits={};
      for(const [i,row] of rows){
        if(!row.some(v=>Math.abs(v)>1e-8))continue;
        const parent=basis.nodes.findIndex(node=>node.children?.includes(i));
        const local=matrices[i].clone().invert();
        if(matrices[parent])local.multiply(matrices[parent]);
        const transform=new THREE.Matrix3().setFromMatrix4(local);
        edits[basis.nodes[i].name]=Array.from(times,(_,index)=>shift.fromArray(row,index*3).applyMatrix3(transform).toArray());
      }
      const turns=Object.fromEntries([...rotations].map(([i,row])=>[basis.nodes[i].name,Array.from(row)]));
      if(Object.keys(edits).length||rotations.size)contacts[clip.name]={times:Array.from(times),edits,turns};
    }
  }
  return {actor:basis.characterId,bones,objects,contacts};
}

async function bake(session,basis,directory){
  const id=session.characterId;
  const {parameters}=session;
  const candidate=await localCandidate(id,{hwigyeomPrior:!!basis.archivedHwigyeom,hwigyeomLegacy:id==='hwigyeom'&&!basis.runtimeHwigyeom,seoloLegacy:id==='seolo'&&!basis.runtimeSeolo,seoloPrior:!!basis.archivedRuntime,damheoLegacy:id==='damheo'&&!basis.runtimeDamheo,mode:basis.legacyF03?'r6':basis.f03?'f03':basis.v7?'v7':'legacy'});
  if(basis.runtimeSeolo||basis.runtimeHwigyeom||basis.runtimeDamheo){
    const asset=await read(candidate.source);
    if(sha256(asset)!==basis.baseAssetHash)throw Error(id+' shipping identity mismatch.');
    const glb=(basis.runtimeHwigyeom?bakeHwigyeom:basis.runtimeDamheo?bakeDamheoRuntimeGlb:bakeSeoloRuntimeGlb)(asset,parameters);mkdirSync(directory,{recursive:true});writeFileSync(join(directory,id+'.glb'),glb);
    const meta={characterId:id,candidateId:candidate.id,evaluatorVersion:candidate.evaluatorVersion,baseAssetHash:basis.baseAssetHash,basisHash:basis.basisHash,glbSha256:sha256(glb),sourceSha256:basis.sourceHash,sourceKind:'glb',rigChanged:false};
    writeFileSync(join(directory,'candidate.json'),JSON.stringify(meta,null,2)+'\n');return meta;
  }
  if(basis.f03||basis.v7){
    const asset=await read('topview/face-editor/'+candidate.asset);
    const source=await read(candidate.source);
    if(sha256(asset)!==basis.baseAssetHash||sha256(source)!==basis.sourceHash)throw Error('Sodan candidate source identity mismatch.');
    let refined=basis.derivedHash?materializeR3(asset):asset;
    if(basis.derivedHash){
      if(sha256(refined)!==basis.derivedHash)throw Error('Sodan R3 derived GLB identity mismatch.');
      refined=softenSodanSkin(refined);
      if(candidate.softToneSha256!==SOFT_TONE_HASH||sha256(refined)!==SOFT_TONE_HASH)throw Error('Sodan skin tone identity mismatch.');
      if(candidate.finishAsset){refined=await read('topview/face-editor/'+candidate.finishAsset);if(sha256(refined)!==candidate.finishSha256)throw Error('Sodan finish GLB identity mismatch.');}
      if(candidate.embeddedNeutral){
        refined=neutralSodanGlb(refined);
        if(sha256(refined)!==candidate.neutralSha256)throw Error('Sodan neutral face identity mismatch.');
      }
    }
    const glb=(basis.f03?bakeF03Glb:basis.wide?bakeV7WideGlb:basis.direct?bakeV7DirectGlb:bakeV7Glb)(refined,parameters);
    mkdirSync(directory,{recursive:true});
    writeFileSync(join(directory,id+'.glb'),glb);
    const meta={characterId:id,candidateId:candidate.id,evaluatorVersion:candidate.evaluatorVersion,
      baseAssetHash:basis.baseAssetHash,basisHash:basis.basisHash,glbSha256:sha256(glb),sourceSha256:basis.sourceHash,
      sourceKind:'glb',rigChanged:false,contactClips:[],changedSockets:{},reviewBeforeRelease:['Blender source/HPX','visual acceptance']};
    writeFileSync(join(directory,'candidate.json'),JSON.stringify(meta,null,2)+'\n');
    return meta;
  }
  const sourcePath=join(root,candidate.source);
  const [asset,source]=await Promise.all([read('topview/face-editor/'+candidate.asset),read(sourcePath)]);
  if(sha256(asset)!==basis.baseAssetHash||sha256(source)!==basis.sourceHash)throw Error('The HCE candidate GLB or Blender source changed. Regenerate the HCE basis.');
  mkdirSync(directory,{recursive:true});
  const model=await loadGeometry(asset);
  const editor=characterEditor(model,basis);
  const result=editor.evaluate(editor.createBuffer(),parameters);
  const glb=bakeCharacterGlb(asset,editor,result,model);
  const blend=join(directory,id+'.blend');
  if(Object.values(parameters).every(v=>v===0))writeFileSync(blend,source);
  else{
    const sourceData=join(directory,'source.json'),changes=join(directory,'changes.json');
    blender(sourcePath,['read',id,sourceData]);
    writeFileSync(changes,JSON.stringify(sourceEdits(basis,parameters,JSON.parse(readFileSync(sourceData)),result,editor,model)));
    blender(sourcePath,['write',changes,blend]);
    rmSync(sourceData);
    rmSync(changes);
  }
  writeFileSync(join(directory,id+'.glb'),glb);
  const metadata={characterId:id,candidateId:candidate.id,evaluatorVersion:candidate.evaluatorVersion,baseAssetHash:basis.baseAssetHash,basisHash:basis.basisHash,
    glbSha256:sha256(glb),sourceSha256:sha256(readFileSync(blend)),rigChanged:!!result.anatomy,
    contactClips:result.retarget?model.animations.flatMap(clip=>{
      const {rows,rotations}=editor.contacts.curves(clip,result);
      return rows.size||rotations.size?[clip.name]:[];
    }):[],
    changedSockets:Object.fromEntries(basis.nodes.flatMap((node,i)=>{
      const d=result.offsets?.world[i];
      return d?.some(v=>Math.abs(v)>1e-8)&&node.name&&/^[A-Z]/.test(node.name)&&node.point?
        [[node.name,{restDeltaM:d,restPositionM:node.point.map((v,axis)=>v+d[axis])}]]:[];
    }))};
  if(result.anatomy){
    const head=basis.nodeByName.head.index;
    metadata.candidateStatureM=basis.height+result.offsets.world[head][2];
    metadata.reviewBeforeRelease=['actor-geometry', 'clip contact samples', 'locomotion stride and sole contacts', 'HPX body configuration'];
  }
  writeFileSync(join(directory,'candidate.json'),JSON.stringify(metadata,null,2)+'\n');
  return metadata;
}

async function main(){
  const [preset,option,output,selection,hero,...extra]=process.argv.slice(2);
  if(!preset||option!=='--output'||!output||extra.length||
     (selection && (selection!=='--hero'||!Object.hasOwn(heroes,hero))))
    throw Error('Usage: node tools/character-pipeline/bake-character.mjs preset.json --output new-directory [--hero id]');
  const directory=resolve(output);
  if(existsSync(directory))throw Error('Use a new output directory.');
  const file=statSync(preset);
  if(!file.isFile()||file.size>MAX_FILE_BYTES)throw Error('Expected an HCE JSON file of at most 32 MiB.');
  let document=JSON.parse(readFileSync(preset));
  const isBundle=document?.format===BUNDLE_FORMAT;
  const ids=isBundle?Object.keys(heroes):[document?.characterId];
  const bases=new Map(await Promise.all(ids.map(async id=>{
    const session=isBundle?document.sessions[id]:document;
    const mode=[F03_ID,F03_R6_ID,F03_R2_ID].includes(session?.candidateId)?'f03':session?.candidateId==='sodan-surface-continuity-r3'?'legacy':'v7';
    return [id,await localBasis(id,{mode,hwigyeomPrior:session?.candidateId===PREVIOUS_HWIGYEOM_ID,hwigyeomLegacy:session?.candidateId==='hwigyeom-surface-continuity-r3',damheoLegacy:id==='damheo'&&session?.candidateId!==DAMHEO_RUNTIME_ID,seoloLegacy:id==='seolo'&&session?.candidateId!==SEOLO_RUNTIME_ID,seoloPrior:id==='seolo'&&session?.candidateId===SEOLO_RUNTIME_ID&&session?.baseAssetHash==='88750075f6cb65a33104bd54b6ab85c6e7edda8143fa85ae3bdc3afe490ae964'})];
  })));
  if(isBundle)document=migrateV7Bundle(document,bases);
  else{
    if(selection)throw Error('--hero selects a character from a four-character HCE JSON.');
    document=migrateV7Session(document,bases.get(ids[0]));
  }

  mkdirSync(dirname(directory),{recursive:true});
  const staging=mkdtempSync(join(dirname(directory),'.hce-'));
  try {
    const entries=[];
    for(const id of hero?[hero]:ids){
      const actorFolder=isBundle?join(staging,id):staging;
      const meta=await bake(isBundle?document.sessions[id]:document,bases.get(id),actorFolder);
      entries.push([id,meta.glbSha256]);
    }
    if(existsSync(directory))throw Error('The destination appeared during baking.');
    renameSync(staging,directory);
    for(const [id,hash] of entries)
      console.log(`${isBundle?join(directory,id):directory}/${id}.glb SHA-256 ${hash}`);
  }finally{
    rmSync(staging,{recursive:true,force:true});
  }
}
main().catch(error=>{console.error(error.stack??error);process.exitCode=1;});
