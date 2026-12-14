// CTE-X6 representative performance probe (WORLDCRAFT Phase 1). Not a gate.
// Usage: node [--expose-gc] topview/tests/cte-x6-bench.mjs [x6|cave|05|06|08 ...] [--json FILE]
// --compare N alternates compilers. --hot N repeats indexed queries.
// --campaign N reads actual gzip pairs (RPO), repeats on the last warm pair.
// Measures the same real compiler, collision index and movement the game uses.
// Node/V8 numbers show CPU trends only; they are not native GPU or mobile results.
import {PerformanceObserver} from 'node:perf_hooks';
import {setImmediate as nextTurn} from 'node:timers/promises';
import {readFile,writeFile} from 'node:fs/promises';
import {gzipSync,gunzipSync} from 'node:zlib';
import {buildCtePacket} from '../src/cte/map.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';
import {createCteMovement} from '../src/cte/movement.mjs';
import {createMap} from '../editor/terrain-edit.mjs';
import {createCteX3CaveLab} from '../editor/terrain-x3-labs.mjs';
import {createCteX6Lab,x6Axis} from './fixtures/cte-x6-lab.mjs';

// Add --a4 to use the archived engines and all three packet generations.
import {compareA4,directory,versions,rotate,engine} from './cte-a4-versions.mjs';
const root=new URL('../',import.meta.url);
const read=async path=>JSON.parse(await readFile(new URL(path,root),'utf8'));
const now=()=>performance.now(),r1=v=>Math.round(v*10)/10,r3=v=>Math.round(v*1000)/1000;
const heap=()=>{globalThis.gc?.();return process.memoryUsage().heapUsed;};
// Deterministic sample points; no Math.random.
function* lattice(n,[x0,y0,x1,y1],salt=1){
  let s=(0x9e3779b9*salt)>>>0;
  const next=()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/0x100000000;};
  for(let i=0;i<n;i++)yield [x0+(x1-x0)*next(),y0+(y1-y0)*next()];
}
const terrain=f=>f.kind==='terrainBody'||f.kind==='ground';

const cases={
  async '06'(){
    const source=await read('editable/cte/act1-06/final.hmap.json'),catalog=await read('editable/terrain/doodads.json');
    return {source,catalog,box:source.playBounds,routes:m=>[
      ['start→rescue',m.surfaceAt(13,58),m.surfaceAt(46,62)],
      ['rescue→exit (bridge)',m.surfaceAt(46,62),m.surfaceAt(119,56)]]};
  },
  async '05'(){
    const source=await read('editable/cte/act1-05/final.hmap.json'),catalog=await read('editable/terrain/doodads.json');
    return {source,catalog,box:source.playBounds,routes:m=>[
      ['start→receiver',m.surfaceAt(16,71),m.surfaceAt(40,66)],
      ['receiver→upper shot',m.surfaceAt(40,66),m.surfaceAt(36,49)]]};
  },
  async '08'(){
    const source=await read('editable/cte/act1-08/final.hmap.json'),catalog=await read('editable/terrain/doodads.json');
    return {source,catalog,box:source.playBounds,routes:()=>[]};
  },
  async cave(){
    return {source:createCteX3CaveLab(),box:[3,3,25,13],routes:m=>[
      ['chamber→roof',m.surfaceAt(8,8,1,'ground'),m.surfaceAt(21.5,5.8,7,'ground')]]};
  },
  async x6(){
    const ax=x6Axis;
    return {source:createCteX6Lab(),box:[4,4,84,68],routes:m=>[
      ['rim→arch top',m.surfaceAt(26,18),m.surfaceAt(ax(18),18,Infinity,'x6-arch')],
      ['west rim→east rim',m.surfaceAt(26,18),m.surfaceAt(72,18)],
      ['floor→cave chamber',m.surfaceAt(ax(34)-5.5,34,6),m.surfaceAt(30,34,6)],
      ['west rim→cave chamber',m.surfaceAt(26,30),m.surfaceAt(30,34,6)],
      ['arch top→gorge floor',m.surfaceAt(ax(18),18,Infinity,'x6-arch'),m.surfaceAt(ax(34)-5.5,34,6)],
      ['cave chamber→wood bridge',m.surfaceAt(30,34,6),m.surfaceAt(50,24,Infinity,'x6-wood-bridge')]]};
  }
};

async function measure(name,adaptive=false){
  const {source,catalog={},box,routes}=await cases[name]();
  const h0=heap();
  let t=now();const packet=buildCtePacket(source,catalog,{referenceGridForTests:!adaptive});const compileMs=now()-t;
  const compileHeapMB=r1((process.memoryUsage().heapUsed-h0)/1e6);
  const json=JSON.stringify(packet),raw=Buffer.byteLength(json);
  t=now();const gz=gzipSync(json).length,gzipMs=now()-t;
  t=now();JSON.parse(json);const parseMs=now()-t;
  const triangles=packet.collision.surfaces.reduce((n,s)=>n+s.points.length/9,0);
  const byKind={};for(const s of packet.collision.surfaces)byKind[s.kind]=(byKind[s.kind]??0)+s.points.length/9;
  const h1=heap();
  t=now();const collision=buildWorldCollision(packet);const indexMs=now()-t;
  const h2=heap();
  const movement=createCteMovement(packet,collision);
  const render=Object.fromEntries(Object.entries(packet.surfaces).map(([k,v])=>[k,v.length/9]));
  render.curtain=packet.falls.reduce((s,f)=>s+(f.curtain?.length??0)/9,0);
  const out={map:name,adaptive,compileHeapMB,render,grid:[packet.cte.grid.width,packet.cte.grid.height,packet.cte.grid.cellMeters],
    layered:!!packet.cte.terrainBodyIds?.length,embedded:packet.cte.embeddedBodyIds?.length??0,
    triangles,byKind,compileMs:r1(compileMs),packetRawMB:r3(raw/1e6),packetGzMB:r3(gz/1e6),gzipMs:r1(gzipMs),parseMs:r1(parseMs),
    indexMs:r1(indexMs),indexBuckets:collision.stats.cells,
    heapMB:globalThis.gc?{packet:r1((h1-h0)/1e6),index:r1((h2-h1)/1e6)}:'run with --expose-gc'};
  return queries(out,movement,collision,box,routes);
}
function queries(out,movement,collision,box,routes){
  let t;
  // Column queries.
  const points=[...lattice(20000,box)];
  t=now();let spans=0,multi=0;for(const [x,y] of points){const s=collision.supportSpans(x,y,terrain);spans+=s.length;if(s.length>1)multi++;}
  out.supportSpansUs=r3((now()-t)*1000/points.length);out.multiLayerShare=r3(multi/points.length);
  t=now();for(const [x,y] of points)collision.support(x,y);out.supportUs=r3((now()-t)*1000/points.length);
  // Actor-sized short sweeps (HPX contact scale) and long sight/ballistic segments.
  const feet=points.slice(0,4000).map(([x,y])=>collision.supportSpans(x,y,terrain).at(-1)).filter(Boolean);
  t=now();let hits=0;for(const [i,p] of feet.entries()){
    const a={x:p.x,y:p.y,z:p.z+.9},b={x:p.x+.35*Math.cos(i),y:p.y+.35*Math.sin(i),z:p.z+.9};
    if(collision.sweep(a,b,.24))hits++;}
  out.sweepShortUs=r3((now()-t)*1000/feet.length);
  t=now();let blocked=0;for(let i=0;i+1<feet.length;i+=2){
    const a=feet[i],b=feet[i+1];
    if(collision.occluded({x:a.x,y:a.y,z:a.z+1.4},{x:b.x,y:b.y,z:b.z+1.4}))blocked++;}
  out.sightUs=r3((now()-t)*1000/(feet.length>>1));out.sightBlockedShare=r3(blocked/(feet.length>>1));
  // A 60-segment ballistic arc between two stand points (preview-scale work).
  t=now();let arcs=0;for(let i=0;i+1<feet.length&&arcs<400;i+=2,arcs++){
    const a=feet[i],b=feet[i+1],d=Math.hypot(b.x-a.x,b.y-a.y),apex=Math.max(4,d*.35);
    let prev={x:a.x,y:a.y,z:a.z+1.4};
    for(let k=1;k<=60;k++){
      const u=k/60,q={x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u,z:a.z+1.4+(b.z-a.z)*u+4*apex*u*(1-u)};
      if(collision.sweep(prev,q,.05))break;prev=q;}
  }
  out.arcUs=r3((now()-t)*1000/Math.max(1,arcs));
  // Real walk-validated half-cell edges, as the route search issues them.
  const opt={bodyHeight:1.75,bodyRadius:.24};
  t=now();let edges=0,complete=0;for(const [i,p] of feet.entries()){
    if(i>=1500)break;
    const s=movement.surfaceAt(p.x,p.y,p.z+.02,p.surfaceId);if(!s)continue;
    const g=movement.supportNear(s,p.x+.5*Math.cos(i*1.7),p.y+.5*Math.sin(i*1.7),.28);if(!g)continue;
    edges++;if(movement.walk(s,g,.24,opt).complete)complete++;}
  out.walkEdgeUs=r3((now()-t)*1000/Math.max(1,edges));out.walkEdges=edges;out.walkComplete=complete;
  // Bounded searches at the AI's cross-layer budget.
  // Guided = the layered cross-floor pursuit the enemy planner issues; the
  // second run shows what the kept terrain facts and goal flood save.
  out.routes=[];
  for(const [label,a,b] of routes(movement)){
    if(!a||!b){out.routes.push({label,error:'no support'});continue;}
    for(const mode of out.layered?['plain','guided','guided again']:['plain']){
      const diagnostics={};t=now();
      const route=movement.route(a,b,.24,{...opt,maxVisited:1200,allowPartial:true,guide:mode!=='plain',diagnostics});
      const ms=now()-t,{guide,...counts}=diagnostics;
      out.routes.push({label,mode,ms:r1(ms),...(compareA4&&{start:t}),points:route.points.length,cost:Number.isFinite(route.cost)?r1(route.cost):null,
        partial:!!route.partial,limited:!!route.limited,...counts,...(guide&&{guideNodes:guide.settled})});
    }
  }
  return out;
}

// Alternate already indexed packets. Keep compilation, index creation
// and their garbage out of short physics timings. Each search starts cold.
async function loadPair(name,pass,results){
  const inputs=[];
  for(const version of versions(pass+1)){
    const adaptive=version!=='grid';
    const {buildWorldCollision:index}=await engine(version,'world3d-collision',{buildWorldCollision});
    const {createCteMovement:move}=await engine(version,'cte/movement',{createCteMovement});
    const data=await readFile(new URL(directory(version)+'data/cte-act1-'+name+'-world3d.json.gz',root));
    const base=heap(),start=now(),raw=gunzipSync(data),inflate=now(),packet=JSON.parse(raw),parse=now();
    const size=heap(),before=now(),collision=index(packet),end=now();
    const retained=heap();
    const sample={map:name,adaptive,version,pass,raw:raw.length,gzip:data.length,
      decompressMs:r1(inflate-start),parseMs:r1(parse-inflate),indexMs:r1(end-before),
      packetMB:r1((size-base)/1e6),indexMB:r1((retained-size)/1e6),expanded:collision.stats.expanded};
    results.push(sample);console.log(JSON.stringify(sample));
    inputs.push({packet,collision,adaptive,move,version});
  }
  return inputs;
}
async function hot(name,count,campaign){
  const {source,catalog,box,routes}=await cases[name]();
  const results=[];
  if(campaign)for(let i=0;i<2;i++)await loadPair(name,i,results);
  const inputs=campaign?await loadPair(name,2,results):[false,true].map(adaptive=>{
    const packet=buildCtePacket(source,catalog,{referenceGridForTests:!adaptive});
    return {packet,adaptive,collision:buildWorldCollision(packet)};
  });
  for(let pass=0;pass<=count;pass++)for(const {packet,adaptive,collision,version,move=createCteMovement} of rotate(inputs,pass)){
    globalThis.gc?.();
    const collections=[];
    const observer=compareA4&&new PerformanceObserver(list=>collections.push(...list.getEntries()));
    if(observer)observer.observe({entryTypes:['gc']});
    const out=queries({map:name,adaptive,version,pass,layered:!!packet.cte.terrainBodyIds?.length},
      move(packet,collision),collision,box,routes);
    if(observer){
      // Dispatch observer records outside the timed interval. Attribute
      // only the overlapping part of a collection to a given route.
      await nextTurn();await nextTurn();
      observer.disconnect();
      out.gcMs=r1(collections.reduce((n,e)=>n+e.duration,0));
      for(const row of out.routes)if(row.start!==undefined){
        row.gcMs=r1(collections.reduce((n,e)=>n+Math.max(0,
          Math.min(row.start+row.ms,e.startTime+e.duration)-Math.max(row.start,e.startTime)),0));
        delete row.start;
      }
    }
    if(campaign)out.expanded=collision.stats.expanded;
    if(pass){results.push(out);console.log(JSON.stringify(out));}
  }
  return results;
}

// One material brush commit on the same terrain, with editor cache reuse.
function edit(count){
  const inputs=[false,true].map(adaptive=>({map:createMap({width:32,height:24,cellMeters:1}),
    options:{referenceGridForTests:!adaptive,draft:true,cache:{}}}));
  for(let pass=0;pass<=count;pass++)for(const {map,options} of pass%2?inputs.toReversed():inputs){
    map.terrain.materials[12*32+16]=pass%2?'path':'grass';
    globalThis.gc?.();
    const start=now(),packet=buildCtePacket(map,{},options);
    if(pass)console.log(JSON.stringify({adaptive:!options.referenceGridForTests,ms:r1(now()-start),issues:packet.issues?.length??0}));
  }
}

// Isolate a normal guided search and reuse of its goal, without first
// exhausting an unguided search budget or scattering probes over the map.
async function pursuit(name,count){
  const {routes}=await cases[name]();
  const inputs=await loadPair(name,0,[]);
  for(let pass=0;pass<=count;pass++)for(const {packet,adaptive,collision,version,move} of rotate(inputs,pass+1)){
    globalThis.gc?.();
    const m=move(packet,collision),[label,a,b]=routes(m).at(-1);
    for(let i=0;i<4;i++){
      const diagnostics={},start=now();
      const r=m.route(a,b,.24,{bodyHeight:1.75,bodyRadius:.24,maxVisited:1200,allowPartial:true,guide:true,diagnostics});
      if(pass)console.log(JSON.stringify({map:name,adaptive,version,pass,label,i,ms:r1(now()-start),cost:r.cost,visited:diagnostics.visited}));
    }
  }
}

// Paired short sweeps. Repeat the same 4000 world coordinates on both
// packets, with a new lattice per batch. Alternate first runner and warm up.
async function sweeps(name,count,columns=false){
  const {box}=await cases[name](),inputs=await loadPair(name,0,[]);
  for(let i=0;i<count+6;i++){
    const xy=[...lattice(columns?20000:4000,box,i+1)];
    for(const {collision,adaptive,version} of rotate(inputs,i+1)){
      if(columns){
        const start=now();
        for(const [x,y] of xy)collision.supportSpans(x,y,terrain);
        const middle=now();
        for(const [x,y] of xy)collision.support(x,y);
        const end=now();
        if(i>=6)console.log(JSON.stringify({map:name,adaptive,version,i,n:xy.length,
          supportSpansUs:r3((middle-start)*1000/xy.length),supportUs:r3((end-middle)*1000/xy.length)}));
        continue;
      }
      const probes=[];
      for(const [j,[x,y]] of xy.entries()){
        const p=collision.supportSpans(x,y,terrain).at(-1);
        if(p)probes.push([{x,y,z:p.z+.9},{x:x+.35*Math.cos(j),y:y+.35*Math.sin(j),z:p.z+.9}]);
      }
      let hits=0;
      const start=now();
      for(const [a,b] of probes)if(collision.sweep(a,b,.24))hits++;
      const us=r3((now()-start)*1000/probes.length);
      if(i>=6)console.log(JSON.stringify({map:name,adaptive,version,i,hits,n:probes.length,us}));
    }
  }
}

if(import.meta.url===new URL(process.argv[1],'file://').href){
  const args=process.argv.slice(2).filter(a=>a!=='--a4'),at=args.indexOf('--json'),file=at>=0?args.splice(at,2)[1]:null;
  if(['--columns','--sweeps'].includes(args[0])){
    for(const name of args.slice(2))await sweeps(name,Number(args[1]),args[0]==='--columns');
  }
  else if(args[0]==='--edit')edit(Number(args[1]));
  else if(args[0]==='--pursuit')await pursuit(args[2],Number(args[1]));
  else await run(args,file);
}
async function run(args,file){
  const campaign=args.includes('--campaign'),warm=campaign||args.includes('--hot');
  const compare=args.indexOf(campaign?'--campaign':warm?'--hot':'--compare');
  const repeats=compare<0?1:Number(args.splice(compare,2)[1]);
  if(!Number.isInteger(repeats)||repeats<1)throw Error('--compare N');
  const names=args.length?args:['06','cave','x6'],results=[];
  if(warm){for(const name of names)results.push(...await hot(name,repeats,campaign));}
  else for(let i=0;i<repeats;i++)for(const name of i%2?names.toReversed():names)
    for(const adaptive of compare<0?[false]:i%2?[true,false]:[false,true]){
      const row=await measure(name,adaptive);
      results.push(row);console.log(JSON.stringify(row));
    }
  if(file)await writeFile(file,JSON.stringify({node:process.version,when:new Date().toISOString(),results},null,1));
}
export {measure};
