// Run with --expose-gc after exporting the reference packets (execution log).
// One JSONL row per compiler and stage, in alternating order. No build writes.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {buildCtePacket} from '../src/cte/map.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';
import {cteCampaignStages} from '../src/cte/campaign-pilot.mjs';
import {adaptivePolicy} from '../src/cte/adaptive-mesh.mjs';

import {compareA4,directory,versions,engine} from './cte-a4-versions.mjs';
const read=path=>readFileSync(new URL(path,import.meta.url));
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const heap=()=>{global.gc();return process.memoryUsage().heapUsed;};
const round=x=>Math.round(x*10)/10;
const catalog=JSON.parse(read('../editable/terrain/doodads.json'));
async function load(stage,version){
  const adaptive=version!=='grid';
  const {buildWorldCollision:indexPacket}=await engine(version,'world3d-collision',{buildWorldCollision});
  const data=read('../'+directory(version)+'data/cte-act1-'+stage+'-world3d.json.gz');
  const start=heap(),t=performance.now(),raw=gunzipSync(data),p=JSON.parse(raw),end=performance.now();
  const size=heap(),before=performance.now(),index=indexPacket(p),after=performance.now();
  const retained=heap();
  const byKind={},render={};
  const volumes=new Set((p.cte.volumeRegions??[p.cte.volumeRegion]).filter(Boolean).map(r=>r.id));
  for(const {kind,id,points} of p.collision.surfaces){
    const k=kind==='terrainBody'&&volumes.has(id)?'volume':kind;
    byKind[k]=(byKind[k]??0)+points.length/9;
  }
  for(const [id,points] of Object.entries(p.surfaces))render[id]=points.length/9;
  render.curtain=p.falls.reduce((n,f)=>n+f.curtain.length/9,0);
  const scenic=(render.bodyRock??0)-(byKind.terrainBody??0)-(byKind.volume??0);
  return {stage,adaptive,version,byKind,scenic,render,chart:p.cte.chart?.length??0,policy:p.cte.adaptiveVersion,
    revision:p.elevationRevision,binding:p.campaign.bindingRevision,packet:hash(data),raw:raw.length,gzip:data.length,
    load:round(end-t),index:round(after-before),expanded:index.stats.expanded,packetMB:round((size-start)/1e6),
    indexMB:round((retained-size)/1e6),water:p.hydrology?.outlets.length??0};
}
async function measure(stage,version){
  const adaptive=version!=='grid';
  const {buildCtePacket:compile}=await engine(version,'cte/map',{buildCtePacket});
  const folder='../editable/cte/act1-'+stage+'/',text=read(folder+'final.hmap.json'),map=JSON.parse(text);
  // Editor and sculpt caches can be reclaimed across compiles. Measure
  // retained loading heaps separately, before populating those caches.
  const out={stage,adaptive,version};
  const stats=[],options={referenceGridForTests:!compareA4&&!adaptive};
  const start=heap(),t=performance.now(),p=compile(map,catalog,{...options,adaptiveStats:stats});
  out.compile=round(performance.now()-t);
  out.compileHeapDeltaMB=round((process.memoryUsage().heapUsed-start)/1e6);
  out.hmap=hash(text);out.campaign=hash(read(folder+'campaign.json'));out.grid=p.cte.grid;
  out.policy=p.cte.adaptiveVersion;
  if(adaptive&&out.policy!==(version==='v3'?3:adaptivePolicy.version))throw Error('policy');
  out.regions={};
  for(const r of stats){
    const key=r.kind==='terrainBody'&&r.volume?'volume':r.kind;
    const row=out.regions[key]??={input:0,output:0,fixed:0,splits:0,error:0,degrees:0,ms:0};
    row.input+=r.before;row.output+=r.after??r.before;row.fixed+=r.fixed??r.before;
    row.splits+=r.splits??0;row.error=Math.max(row.error,r.distanceBound??0);
    row.degrees=Math.max(row.degrees,r.normalBound??0);row.ms+=r.ms??0;
  }
  const draft={...options,draft:true,cache:{}};
  compile(map,catalog,draft);
  const materials=map.terrain.materials;
  const cell=materials.findIndex((v,i)=>!map.terrain.voidMask[i]&&['grass','dirt','rock'].includes(v));
  if(cell<0)throw Error('no paint cell');
  materials[cell]=materials[cell]==='dirt'?'grass':'dirt';
  const edited=[];
  const size=heap(),begin=performance.now(),next=compile(map,catalog,{...draft,adaptiveStats:edited});
  out.edit=round(performance.now()-begin);out.cell=cell;
  out.editHeapDeltaMB=round((process.memoryUsage().heapUsed-size)/1e6);
  out.reused=edited.filter(r=>r.reused).length;out.regionsTested=edited.filter(r=>r.after).length;
  out.diagnostics=next.diagnostics.length;
  console.log(JSON.stringify(out));
}
const args=process.argv.slice(2).filter(a=>a!=='--a4'),loadOnly=args[0]==='--load';
if(!global.gc)throw Error('Pass --expose-gc to Node');
const chapters=args.slice(loadOnly?2:0).map(Number);
for(const chapter of chapters.length?chapters:cteCampaignStages)
  for(let i=0;i<(loadOnly?Number(args[1]):1);i++)for(const mode of versions(chapter+i+1)){
    const stage=String(chapter).padStart(2,'0');
    if(loadOnly)console.log(JSON.stringify(await load(stage,mode)));
    else await measure(stage,mode);
  }
