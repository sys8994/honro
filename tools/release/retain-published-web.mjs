// Register attested successful publications, never intermediate build outputs.
// All source blobs/local files are checked before any restore or manifest write.
import {readFile,writeFile,mkdir,unlink} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {graphSha256,validateAsset,publicationTime,selectPublishedGenerations,intermediateGenerations,planWebAssetRetention,publishedRetention} from '../../shared/web-retention.mjs';
import {historicalAddress,validateHistoricalAddress,validateHistoricalPublication} from './native-address-incident.mjs';
const args=process.argv.slice(2),value=flag=>{const i=args.indexOf(flag);return i<0?undefined:args[i+1];};
const history=value('--history'),sourceSha=args[0];
let facts;
if(args.includes('--recorded'))facts=[];
else if(history)facts=JSON.parse(await readFile(history,'utf8'));
else{
  const day=value('--published-day'),instant=value('--published-at');
  if(!sourceSha||(!day&&!instant)||!value('--evidence'))throw Error('Use --history <chronological JSON> or <published SHA> --published-at <ISO timestamp> (or --published-day YYYY-MM-DD) --evidence <success reference>');
  facts=[{sourceSha,publishedAt:day||instant,publishedAtPrecision:day?'day':'instant',publicationOrder:Number(value('--publication-order')||0),evidence:value('--evidence')}];
}
if(!Array.isArray(facts)||(!facts.length&&!args.includes('--recorded')))throw Error('Publication history is empty');
if(args.includes('--native')){
  await retainNative(facts);
  process.exit(0);
}
const current=JSON.parse(await readFile('web/manifest.json','utf8')),sources=new Map();
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const incoming=facts.map(fact=>{
  if(!/^[a-f0-9]{7,40}$/.test(fact.sourceSha||''))throw Error('Published source Git SHA required');
  const sha=execFileSync('git',['rev-parse','--verify',fact.sourceSha+'^{commit}'],{encoding:'utf8'}).trim();
  const source=JSON.parse(execFileSync('git',['show',sha+':web/manifest.json'],{encoding:'utf8',maxBuffer:16*1024*1024}));
  const g={sourceSha:sha,publishedAt:fact.publishedAt,publishedAtPrecision:fact.publishedAtPrecision,publicationOrder:fact.publicationOrder||0,evidence:fact.evidence,graphSha256:graphSha256(source.files),files:source.files};
  publicationTime(g);sources.set(sha,source);return g;
});
const prior=(current.publishedGenerations||[]).filter(g=>{
  if(g.publishedAt)return true;
  // Legacy undated records may migrate only when explicitly covered by attestation.
  if(!incoming.some(n=>n.graphSha256===graphSha256(g.files)))throw Error('Legacy publication lacks timestamp/evidence: '+(g.sourceSha||g.commit));
  return false;
});
const now=Date.now(),keep=selectPublishedGenerations([...incoming.reverse(),...prior],{now});
// Recover the two distinct intermediate snapshots recorded by actual published
// manifests as well. Published graphs do not consume these separate build slots.
const candidates=[...(current.previousGenerations||[]),...[...sources.values()].reverse().flatMap(m=>m.previousGenerations||[])];
const intermediateCandidates=intermediateGenerations(candidates,current.files,[...incoming,...prior]);
const originals=new Map();
const unavailableIntermediate=new Set();
async function checkLocalIntermediate(file){
  validateAsset(file);
  const bytes=await readFile(file.path).catch(error=>{
    if(error.code!=='ENOENT')throw error;
  });
  if(!bytes){unavailableIntermediate.add(file.path);return;}
  if(digest(bytes)!==file.sha256||bytes.length!==file.bytes)throw Error('Intermediate immutable asset mismatch: '+file.path);
}
for(const file of current.files){validateAsset(file);const bytes=await readFile(file.path);if(bytes.length!==file.bytes||digest(bytes)!==file.sha256)throw Error('Active immutable asset mismatch: '+file.path);}
for(const g of keep)for(const file of g.files){const prior=originals.get(file.path);if(prior&&prior.file.sha256!==file.sha256)throw Error('Published immutable path collision: '+file.path);originals.set(file.path,{file,sourceSha:g.sourceSha});}
for(const files of intermediateCandidates)for(const file of files){
  if(originals.has(file.path))continue;
  const source=[...sources].reverse().find(([,m])=>[...m.files,...(m.previousFiles||[])].some(f=>f.path===file.path&&f.sha256===file.sha256));
  if(source)originals.set(file.path,{file,sourceSha:source[0],intermediate:true});
  else await checkLocalIntermediate(file);
}
const groups=new Map();for(const row of originals.values()){if(!groups.has(row.sourceSha))groups.set(row.sourceSha,[]);groups.get(row.sourceSha).push(row);}
const restores=[];
for(const [sha,rows] of groups){
  const batch=execFileSync('git',['cat-file','--batch'],{input:rows.map(({file})=>sha+':'+file.path).join('\n')+'\n',maxBuffer:256*1024*1024});let offset=0;
  for(const {file,intermediate} of rows){
    const end=batch.indexOf(10,offset),header=batch.subarray(offset,end).toString();
    if(intermediate&&header===sha+':'+file.path+' missing'){
      // Local copies of intermediate files still need the recorded hash.
      // Only an absent intermediate can be removed from the manifest.
      await checkLocalIntermediate(file);
      offset=end+1;
      continue;
    }
    if(!/^[a-f0-9]{40} blob \d+$/.test(header))throw Error('Published source blob unavailable: '+sha+':'+file.path);
    const length=Number(header.split(' ')[2]),bytes=batch.subarray(end+1,end+1+length);offset=end+1+length+1;
    if(bytes.length!==file.bytes||digest(bytes)!==file.sha256)throw Error('Published source hash mismatch: '+file.path);
    try{const local=await readFile(file.path);if(local.length!==file.bytes||digest(local)!==file.sha256)throw Error('Local immutable asset mismatch; refusing overwrite: '+file.path);}
    catch(error){if(error.code!=='ENOENT')throw error;restores.push({path:file.path,bytes:Buffer.from(bytes)});}
  }
}
const previousGenerations=intermediateGenerations(
  intermediateCandidates.map(files=>files.filter(file=>!unavailableIntermediate.has(file.path))),
  current.files,[...incoming,...prior]);
const next={...current,publishedRetention,publishedGenerations:keep,previousGenerations};
const plan=planWebAssetRetention(next,current.files,{now});// Leave cleanup candidates tracked until the next normal build prunes them.
// Native generations can still import an older web adapter or data pool. Follow
// their literal URLs and relative chunk imports before expiring the web graph.
const nativeDependencies=new Set();
const native=await readFile('topview/generated/native.json','utf8').then(JSON.parse).catch(error=>{if(error.code!=='ENOENT')throw error;});
if(native){
  const queue=[...native.modules,...(native.optional??[]),...(native.styles??[]),native.project,
    ...(native.publishedGenerations??[]).flatMap(g=>g.files.map(f=>f.path))].filter(Boolean),seen=new Set();
  for(const file of queue){
    if(seen.has(file))continue;seen.add(file);
    if(!/^(?:web\/(?:runtime|data|styles|graphics|fonts)\/[\w.-]+|topview\/(?:src|generated|data)\/[\w./-]+)$/.test(file)||file.split('/').includes('..'))throw Error('Invalid native dependency '+file);
    const bytes=await readFile(file);
    if(file.startsWith('web/'))nativeDependencies.add(file);
    if(!/\.(?:js|mjs|json|css)$/.test(file))continue;
    const text=bytes.toString('utf8');
    for(const [path]of text.matchAll(/web\/(?:runtime|data|styles|graphics|fonts)\/[\w.-]+/g))queue.push(path);
    const folder=file.slice(0,file.lastIndexOf('/')+1);
    for(const match of text.matchAll(/["']\.\/([\w.-]+\.(?:js|mjs|json))["']/g)){
      // buildCore owns these logical CJS IDs inside its module table. They are
      // not browser URLs; retain genuine relative resources in the same bundle.
      if(/^topview\/generated\/core\.[a-f0-9]{16}\.mjs$/.test(file)&&
        /\brequire\(\s*$/.test(text.slice(Math.max(0,match.index-32),match.index)))continue;
      queue.push(folder+match[1]);
    }
  }
  plan.previousFiles.push(...plan.obsoleteFiles.filter(f=>nativeDependencies.has(f.path)));
  plan.obsoleteFiles=plan.obsoleteFiles.filter(f=>!nativeDependencies.has(f.path));
}
const previousFiles=(current.previousFiles||[]).filter(file=>!unavailableIntermediate.has(file.path));
next.previousFiles=[...new Map([...previousFiles,...plan.previousFiles].map(f=>[f.path,f])).values()];
if(args.includes('--prune')){
  for(const file of plan.obsoleteFiles){
    validateAsset(file);
    const bytes=await readFile(file.path).catch(error=>{if(error.code!=='ENOENT')throw error;});
    if(bytes&&(bytes.length!==file.bytes||digest(bytes)!==file.sha256))throw Error('Expired web path changed: '+file.path);
  }
  next.previousFiles=plan.previousFiles;
}
for(const item of restores){await mkdir(item.path.slice(0,item.path.lastIndexOf('/')),{recursive:true});await writeFile(item.path,item.bytes);}
if(args.includes('--prune'))for(const file of plan.obsoleteFiles)await unlink(file.path).catch(error=>{if(error.code!=='ENOENT')throw error;});
await writeFile('web/manifest.json',JSON.stringify(next,null,2)+'\n');
console.log(JSON.stringify({publishedGraphs:keep.map(g=>({sourceSha:g.sourceSha,publishedAt:g.publishedAt,graphSha256:g.graphSha256})),restored:restores.map(r=>r.path),restoredBytes:restores.reduce((n,r)=>n+r.bytes.length,0),removedMissingIntermediate:[...unavailableIntermediate]}));

async function retainNative(facts){
  const manifestPath='topview/generated/native.json';
  const native=JSON.parse(await readFile(manifestPath,'utf8'));
  const safe=file=>/^(?:topview\/generated\/[\w-]+\.[a-f0-9]{16}\.(?:mjs|json)|topview\/data\/dss-[\w.-]+\.json\.gz)$/.test(file);
  const validate=file=>{
    if(!safe(file.path)||!Number.isSafeInteger(file.bytes)||file.bytes<0||!/^[a-f0-9]{64}$/.test(file.sha256))throw Error('Invalid native asset '+file.path);
    if(file.addressing)validateHistoricalAddress(file);
    else if(file.path.startsWith('topview/generated/')&&file.path.match(/\.([a-f0-9]{16})\./)?.[1]!==file.sha256.slice(0,16))throw Error('Native content-address metadata mismatch '+file.path);
  };
  const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
  const blob=(ref,file)=>execFileSync('git',['show',ref+':'+file],{maxBuffer:32*1024*1024});
  async function graph(meta,read,publication){
    const pending=[...meta.modules,...(meta.optional??[]),meta.project].filter(safe),files=new Map();
    for(const file of pending){
      if(files.has(file))continue;
      const bytes=await read(file);
      const prefix=file.match(/\.([a-f0-9]{16})\./)?.[1];
      let record={path:file,bytes:bytes.length,sha256:hash(bytes)};
      if(prefix&&record.sha256.slice(0,16)!==prefix){
        if(!publication)throw Error('Native content-address mismatch '+file);
        record=historicalAddress(record,publication);
      }
      files.set(file,record);
      if(!/\.(?:mjs|json)$/.test(file))continue;
      const text=bytes.toString('utf8');
      for(const [,name]of text.matchAll(/["']\.\/([\w-]+\.[a-f0-9]{16}\.(?:mjs|json))["']/g))pending.push('topview/generated/'+name);
      for(const [path]of text.matchAll(/topview\/(?:generated|data)\/[\w.-]+/g))if(safe(path))pending.push(path);
    }
    return [...files.values()];
  }
  const incoming=[],graphs=new Map();
  for(const fact of facts){
    if(!/^[a-f0-9]{7,40}$/.test(fact.sourceSha))throw Error('Published source Git SHA required');
    const sourceSha=execFileSync('git',['rev-parse','--verify',fact.sourceSha+'^{commit}'],{encoding:'utf8'}).trim();
    if(!execFileSync('git',['ls-tree',sourceSha,manifestPath],{encoding:'utf8'}).trim())continue;
    // A dependency may have been mutated without changing the manifest/index.
    const tree=sourceSha;
    const cached=graphs.get(tree);
    if(cached){incoming.push({...fact,sourceSha,files:cached,graphSha256:graphSha256(cached,validate)});continue;}
    const meta=JSON.parse(blob(sourceSha,manifestPath));
    const files=await graph(meta,file=>blob(sourceSha,file),{...fact,sourceSha});
    const html=blob(sourceSha,'index.html').toString();
    for(const [path]of html.matchAll(/topview\/data\/dss-[\w.-]+\.json\.gz/g))if(!files.some(f=>f.path===path)){
      const bytes=blob(sourceSha,path);files.push({path,bytes:bytes.length,sha256:hash(bytes)});
    }
    graphs.set(tree,files);
    incoming.push({...fact,sourceSha,files,graphSha256:graphSha256(files,validate)});
  }
  const prior=native.publishedGenerations??[];
  for(const publication of [...incoming,...prior])validateHistoricalPublication(publication);
  const keep=selectPublishedGenerations([...incoming.reverse(),...prior],{validate});
  const active=await graph(native,file=>readFile(file)),protectedFiles=new Map(active.map(f=>[f.path,f]));
  for(const [path]of (await readFile('index.html','utf8')).matchAll(/topview\/data\/dss-[\w.-]+\.json\.gz/g)){
    const bytes=await readFile(path),file={path,bytes:bytes.length,sha256:hash(bytes)};
    if(!protectedFiles.has(path))active.push(file);
    protectedFiles.set(path,file);
  }
  const restores=[];
  for(const publication of keep)for(const file of publication.files){
    const existing=protectedFiles.get(file.path);
    if(existing&&existing.sha256!==file.sha256)throw Error('Native publication path collision '+file.path);
    protectedFiles.set(file.path,file);
    const bytes=await readFile(file.path).catch(error=>{if(error.code!=='ENOENT')throw error;});
    if(bytes){if(bytes.length!==file.bytes||hash(bytes)!==file.sha256)throw Error('Native immutable asset mismatch '+file.path);}
    else{
      const original=blob(publication.sourceSha,file.path);
      if(hash(original)!==file.sha256)throw Error('Published native source mismatch '+file.path);
      restores.push({path:file.path,bytes:original});
    }
  }
  const expired=new Map([...(native.expiredFiles??[]),...(native.previousFiles??[]),...prior.flatMap(g=>g.files)].filter(f=>!protectedFiles.has(f.path)).map(f=>[f.path,f]));
  // Validate the complete removal set before the first filesystem mutation.
  for(const file of expired.values()){
    validate(file);
    const bytes=await readFile(file.path).catch(error=>{if(error.code!=='ENOENT')throw error;});
    if(bytes&&(bytes.length!==file.bytes||hash(bytes)!==file.sha256))throw Error('Expired native path changed '+file.path);
  }
  for(const item of restores){await mkdir(item.path.slice(0,item.path.lastIndexOf('/')),{recursive:true});await writeFile(item.path,item.bytes);}
  const {previousFiles,...metadata}=native;
  await writeFile(manifestPath,JSON.stringify({...metadata,files:active,publishedGenerations:keep,expiredFiles:[...expired.values()]},null,2)+'\n');
  if(args.includes('--prune')){
    for(const file of expired.values())await unlink(file.path).catch(error=>{if(error.code!=='ENOENT')throw error;});
    await writeFile(manifestPath,JSON.stringify({...metadata,files:active,publishedGenerations:keep,expiredFiles:[]},null,2)+'\n');
  }
  console.log(JSON.stringify({nativeGraphs:keep.length,protectedFiles:protectedFiles.size,restored:restores.length,expiredFiles:expired.size,pruned:args.includes('--prune')}));
}
