#!/usr/bin/env node
import {spawnSync} from 'node:child_process';
import {existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, statSync, writeFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {characterEditor, changedControls, changeVertex} from '../../topview/face-editor/character-shape.mjs';
import {THREE} from '../../topview/characters/world-api.mjs';
import {sourceDeltas} from '../../topview/face-editor/shape.mjs';
import {validateSession, MAX_FILE_BYTES} from '../../topview/face-editor/state.mjs';
import {bakeCharacterGlb} from './hce-glb.mjs';
import {loadGeometry, localBasis, read, root} from './hce-assets.mjs';
import {sha256} from './face-lite-glb.mjs';

function blender(input,args){
  const command=spawnSync(process.env.BLENDER||'blender',[
    '-b','-t','2',input,'--python-exit-code','1',
    '-P',join(root,'tools/character-pipeline/hce_source.py'),'--',...args
  ],{stdio:'inherit'});
  if(command.status!==0)throw command.error??new Error('The Blender source could not be processed.');
}

function sourceEdits(basis, parameters, source, result, editor, model){
  const active=changedControls(basis,parameters);
  const legacy=basis.seoloFace&&active.some(c=>c.legacy)?sourceDeltas(basis.seoloFace,parameters):null;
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
      const total=weights.reduce((n,[name,v])=>n+(basis.nodeByName[name]?v:0),0);
      if(result.retarget&&total)
        for(const [name,weight] of weights){
          const joint=basis.nodeByName[name];
          if(joint)
            for(let axis=0;axis<3;axis++)delta[axis]+=result.retarget.world[joint.index][axis]*weight/total;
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
      const {times,rows}=editor.contacts.curves(clip,result);
      const edits={};
      for(const [i,row] of rows){
        if(!row.some(v=>Math.abs(v)>1e-8))continue;
        const parent=basis.nodes.findIndex(node=>node.children?.includes(i));
        const local=matrices[i].clone().invert();
        if(matrices[parent])local.multiply(matrices[parent]);
        const transform=new THREE.Matrix3().setFromMatrix4(local);
        edits[basis.nodes[i].name]=Array.from(times,(_,index)=>shift.fromArray(row,index*3).applyMatrix3(transform).toArray());
      }
      if(Object.keys(edits).length)contacts[clip.name]={times:Array.from(times),edits};
    }
  }
  return {bones,objects,contacts};
}

async function main(){
  const [preset,option,output,...extra]=process.argv.slice(2);
  if(!preset||option!=='--output'||!output||extra.length)
    throw Error('Usage: node tools/character-pipeline/bake-character.mjs preset.json --output new-directory');
  const directory=resolve(output);
  if(existsSync(directory))throw Error('Use a new output directory.');
  const file=statSync(preset);
  if(!file.isFile()||file.size>MAX_FILE_BYTES)throw Error('Expected an HCE JSON file of at most 32 MiB.');
  const session=JSON.parse(readFileSync(preset));
  const id=session?.characterId;
  const basis=await localBasis(id);
  validateSession(session,basis);
  const {parameters}=session;
  const sourcePath=join(root,'art','characters3d',id,id+'.blend');
  const [asset,source]=await Promise.all([read(`topview/assets/characters3d/${id}.glb`),read(sourcePath)]);
  if(sha256(asset)!==basis.baseAssetHash||sha256(source)!==basis.sourceHash)throw Error('The shipping GLB or Blender source changed. Regenerate the HCE basis.');
  mkdirSync(dirname(directory),{recursive:true});
  const staging=mkdtempSync(join(dirname(directory),'.hce-'));
  try {
    const model=await loadGeometry(asset);
    const editor=characterEditor(model,basis);
    const result=editor.evaluate(editor.createBuffer(),parameters);
    const glb=bakeCharacterGlb(asset,editor,result,model);
    const blend=join(staging,id+'.blend');
    if(Object.values(parameters).every(v=>v===0))writeFileSync(blend,source);
    else{
      const sourceData=join(staging,'source.json'),changes=join(staging,'changes.json');
      blender(sourcePath,['read',id,sourceData]);
      writeFileSync(changes,JSON.stringify(sourceEdits(basis,parameters,JSON.parse(readFileSync(sourceData)),result,editor,model)));
      blender(sourcePath,['write',changes,blend]);
      rmSync(sourceData);
      rmSync(changes);
    }
    writeFileSync(join(staging,id+'.glb'),glb);
    const metadata={characterId:id,baseAssetHash:basis.baseAssetHash,basisHash:basis.basisHash,
      glbSha256:sha256(glb),sourceSha256:sha256(readFileSync(blend)),rigChanged:!!result.rig,
      changedSockets:Object.fromEntries(basis.nodes.flatMap((node,i)=>{
        const d=result.offsets?.world[i];
        return d?.some(v=>Math.abs(v)>1e-8)&&node.name&&/^[A-Z]/.test(node.name)&&node.point?
          [[node.name,{restDeltaM:d,restPositionM:node.point.map((v,axis)=>v+d[axis])}]]:[];
      }))};
    if(result.rig){
      const head=basis.nodeByName.head.index;
      metadata.candidateStatureM=basis.height+result.offsets.world[head][2];
      metadata.reviewBeforeRelease=['actor-geometry', 'clip contact samples', 'locomotion stride and sole contacts', 'HPX body configuration'];
    }
    writeFileSync(join(staging,'candidate.json'),JSON.stringify(metadata,null,2)+'\n');
    if(existsSync(directory))throw Error('The destination appeared during baking.');
    renameSync(staging,directory);
    console.log(`${directory}/${id}.glb SHA-256 ${metadata.glbSha256}`);
  }finally{
    rmSync(staging,{recursive:true,force:true});
  }
}
main().catch(error=>{console.error(error.stack??error);process.exitCode=1;});
