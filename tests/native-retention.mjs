import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {test} from 'node:test';
import {graphSha256,selectPublishedGenerations} from '../shared/web-retention.mjs';

const validate=file=>{
  assert.match(file.path,/^(topview\/generated\/[\w-]+\.[a-f0-9]{16}\.(mjs|json)|topview\/data\/dss-[\w.-]+\.json\.gz)$/);
  assert.match(file.sha256,/^[a-f0-9]{64}$/);
  assert.ok(Number.isSafeInteger(file.bytes)&&file.bytes>=0);
};
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const publication=(id,date)=>{
  const files=[{path:`topview/generated/core.${String(id).padStart(16,'0')}.mjs`,bytes:1,sha256:String(id).padStart(64,'0')}];
  return {sourceSha:String(id).padStart(40,'0'),publishedAt:date,publishedAtPrecision:'instant',evidence:'successful Pages '+id,files,graphSha256:graphSha256(files,validate)};
};

test('native generations share the seven-day window and newest-two floor',()=>{
  const a=publication(1,'2026-12-01T12:00:00Z'),b=publication(2,'2026-12-04T12:00:00Z'),c=publication(3,'2026-12-05T12:00:00Z');
  assert.deepEqual(selectPublishedGenerations([a,b,c],{validate,now:Date.parse('2026-12-06T00:00:00Z')}),[c,b,a]);
  assert.deepEqual(selectPublishedGenerations([a,b,c],{validate,now:Date.parse('2026-12-20T00:00:00Z')}),[c,b]);
  assert.throws(()=>selectPublishedGenerations([{...c,files:[{...c.files[0],path:'../core.mjs'}]}],{validate,now:Date.parse('2026-12-06T00:00:00Z')}));
  assert.throws(()=>selectPublishedGenerations([{...c,graphSha256:'0'.repeat(64)}],{validate,now:Date.parse('2026-12-06T00:00:00Z')}));
});

test('every registered native publication retains exact immutable chunks and DSS packets',async()=>{
  const manifest=JSON.parse(await readFile('topview/generated/native.json','utf8'));
  assert.ok(manifest.publishedGenerations?.length>=2);
  const entries=new Map();
  for(const graph of manifest.publishedGenerations){
    assert.equal(graph.graphSha256,graphSha256(graph.files,validate));
    for(const file of graph.files){
      const old=entries.get(file.path);
      if(old)assert.deepEqual(file,old);
      entries.set(file.path,file);
    }
  }
  for(const file of entries.values()){
    const bytes=await readFile(file.path);
    assert.equal(bytes.length,file.bytes,file.path);
    assert.equal(hash(bytes),file.sha256,file.path);
  }
  const html=await readFile('index.html','utf8');
  const dss=html.match(/topview\/data\/dss-[\w.-]+\.json\.gz/)[0];
  assert.ok(entries.has(dss),dss);
  assert.ok([...entries.keys()].filter(path=>path.includes('/dss-')).length>=2);
  const current=manifest.modules.filter(p=>p.startsWith('topview/generated/'));
  for(const path of current)await readFile(path);
});

test('native expiry validates the whole plan before pruning and preserves current, shared and newest-two assets',async()=>{
  const root=await mkdtemp(path.join(tmpdir(),'honro-native-retention-'));
  const cli=fileURLToPath(new URL('../tools/release/retain-published-web.mjs',import.meta.url));
  try{
    await mkdir(path.join(root,'topview/generated'),{recursive:true});
    const assets=[];
    for(let i=1;i<=5;i++){
      const bytes=Buffer.from('export const revision='+i+';');
      const file={path:`topview/generated/core.${hash(bytes).slice(0,16)}.mjs`,bytes:bytes.length,sha256:hash(bytes)};
      await writeFile(path.join(root,file.path),bytes);assets.push(file);
    }
    const generations=[1,2,3].map(i=>{
      const files=[assets[i-1],assets[4]];
      return {...publication(i,`2020-01-0${i}T00:00:00Z`),files,graphSha256:graphSha256(files,validate)};
    });
    const manifest=path.join(root,'topview/generated/native.json');
    await writeFile(manifest,JSON.stringify({modules:[assets[3].path],optional:[],publishedGenerations:generations}));
    await writeFile(path.join(root,'index.html'),'<!doctype html>');
    const before=await readFile(manifest);
    const expired=path.join(root,assets[0].path);
    await writeFile(expired,'changed user bytes');
    const run=()=>execFileSync(process.execPath,[cli,'--native','--recorded','--prune'],{cwd:root,stdio:'pipe'});
    assert.throws(run,/Expired native path changed/);
    assert.deepEqual(await readFile(manifest),before);
    for(const file of assets)await readFile(path.join(root,file.path));
    await writeFile(expired,'export const revision=1;');
    run();
    await assert.rejects(readFile(expired),{code:'ENOENT'});
    for(const file of assets.slice(1))await readFile(path.join(root,file.path));
    const first=await readFile(manifest);run();assert.deepEqual(await readFile(manifest),first);
    assert.equal(JSON.parse(first).publishedGenerations.length,2);
  }finally{await rm(root,{recursive:true,force:true});}
});
