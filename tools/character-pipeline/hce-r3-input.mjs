// Run from the original R2 toolchain, with the registered R3 snapshots.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync, mkdirSync, writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';

const [repository,input,output]=process.argv.slice(2).map(value=>resolve(value));
if(!repository||!input||!output)throw Error('Usage: node hce-r3-input.mjs r2-checkout user-baselines.json output');
const source=JSON.parse(readFileSync(input));
const moduleAt=path=>import(pathToFileURL(join(repository,path)));
const {localBasis}=await moduleAt('tools/character-pipeline/hce-assets.mjs');
const {newSession,validateSession}=await moduleAt('topview/face-editor/state.mjs');
const hash=value=>createHash('sha256').update(value).digest('hex');
assert.equal(source.format,'HCE-R3-user-baseline-v1');
const git=(...args)=>{
  const result=spawnSync('git',['-C',repository,...args],{encoding:'utf8'});
  assert.equal(result.status,0,result.stderr);
  return result.stdout.trim();
};
assert.match(git('diff','--name-only',source.sourceCommit,'--','topview/face-editor','tools/character-pipeline'),/^$/);
mkdirSync(output,{recursive:true});
for(const [id,snapshot] of Object.entries(source.snapshots)){
  const basis=await localBasis(id);
  const initial=newSession(basis,0);
  assert.equal(initial.schemaVersion,source.schemaVersion);
  assert.equal(initial.evaluatorVersion,source.evaluatorVersion);
  for(const key of ['candidateId','baseAssetHash','basisHash'])assert.equal(initial[key],snapshot[key],id+' '+key);
  for(const key of Object.keys(snapshot.nonzeroParameters))assert.ok(Object.hasOwn(initial.parameters,key),key);
  const parameters={...initial.parameters,...snapshot.nonzeroParameters};
  assert.equal(Object.keys(parameters).length,snapshot.parameterCount);
  const canonical=JSON.stringify(Object.fromEntries(Object.keys(parameters).sort().map(key=>[key,parameters[key]])));
  assert.equal(hash(canonical),snapshot.finalParametersSha256,id+' final parameters');
  const state={...initial,parameters,history:[{parameters,lockedIds:[],action:'start'}]};
  validateSession(state,basis);
  const preset=join(output,id+'.json');
  writeFileSync(preset,JSON.stringify(state));
  const bake=spawnSync(process.execPath,[join(repository,'tools/character-pipeline/bake-character.mjs'),
    preset,'--output',join(output,id)],{cwd:repository,stdio:'inherit'});
  assert.equal(bake.status,0,id+' R2 bake');
  console.log(id,Object.values(parameters).filter(Boolean).length,'verified',hash(canonical));
}
