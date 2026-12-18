// From the repository root, node --expose-gc topview/tests/monster-ai-benchmark.mjs 5 live 20 [baseline directory]
// fixed drains each decision without a render clock to isolate identical work. heap checks disposal across battles.
import {readFileSync as read} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {resolve} from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const [chapter='5',mode='live',reps='20',baseline,fps='15']=process.argv.slice(2);
assert(['live','fixed','heap'].includes(mode)&&[15,30].includes(+fps)&&Number.isInteger(+reps)&&+reps>0);
const load=path=>JSON.parse(gunzipSync(read(path)));
const base=load('topview/tests/fixtures/act1-0'+chapter+'-native-ai.json.gz');
const dogs=['foe-0','foe-0-cluster','eco-west-pine-hound'];
const cases={
  2:[[dogs,60,90],[dogs]],
  5:['watch-5-cave-mouth-4-1','watch-5-upper-crossfire-2-2','s5-upper-crow'].map(id=>[[id]]),
  8:[[[4,0,6,26,31].map(i=>'s8-'+i)]],
}[chapter];
globalThis.HonroTopview={world3d:true};
async function setup(root){
  const source=file=>import(resolve(root,file));
  const {buildCore}=await source('game/engine/build.mjs');
  const {spatialEngine}=await source('topview/src/engine.mjs');
  const {createWorldCombat}=await source('topview/src/world3d-combat.mjs');
  const {cteCampaignMap}=await source('topview/src/cte/campaign-placement.mjs');
  const {terrainSpace}=await source('topview/src/terrain.mjs');
  const C=vm.runInThisContext('(()=>{'+await buildCore({topview:true})+'\nreturn HONRO_CORE})()');
  const native={HONRO_CORE:C,HONRO_PROGRESSION:JSON.parse(read(resolve(root,'game/config/progression.json')))};
  for(const name of ['world','contribution-xp','progression'])
    vm.runInNewContext(read(resolve(root,'shared/runtime/'+name+'.js'),'utf8'),native);
  Object.assign(globalThis,native);
  const packet=load('topview/data/cte-act1-0'+chapter+'-world3d.json.gz');
  assert.equal(base.tvElevationRevision,packet.elevationRevision,'recapture actors on the current terrain');
  const map=cteCampaignMap(packet,packet.campaign.manifest),world=createWorldCombat(map,packet);
  const Engine=spatialEngine(C,terrainSpace(map,world),{},world);
  return {Engine,native,world,version:root==='.'?'now':'before'};
}

// Keep weak handles from every battle, including prior checkpoints.
const refs=[];
function replay({Engine,native,world,version},index,run){
  const [ids,x,y]=cases[index];
  Object.assign(globalThis,native);
  world.movement.sceneryChanged();
  const b=structuredClone(base),events=[],e=new Engine(b,v=>events.push(v));
  const group=ids.map(id=>e.unit(id)),hero=e.unit('p-archer'),start={...group[0].hpx.position};
  Object.assign(b,{active:ids[0],side:1,phase:'enemy',turnAge:.5,queue:[...ids],projectiles:[],
    enemyTurn:{version:1,groups:[{members:[...ids],solo:false}],cursor:0,actions:ids.map(owner=>({owner,state:'ready'})),
      next:0,completed:[],review:0,startShot:b.shot,delivered:[]}});
  if(chapter!=='2'||x){
    const p=world.movement.surfaceAt(x??start.x+(ids[0].includes('crossfire')?-3:3),y??start.y,x?5:start.z+2);
    e.worldBodies.place(hero,{x:p.x,y:p.y,z:p.z},true);
  }
  hero.hp=hero.maxHp=10000;
  for(const u of group)Object.assign(u,{awake:true,acted:false,moveLeft:u.maxMove});
  let ticks=0,probes=0,shots=0,idle=0,wait=0,plan=0,frame=0,single=0,solves=0,iterations=0;
  const predict=e.aiPredictSteps,work=e.continuePlanning;
  e.onWorldSolve=n=>{solves++;iterations+=n;};
  e.aiPredictSteps=function*(...args){probes++;return yield*predict.apply(this,args);};
  e.continuePlanning=function(it){
    const t=performance.now();
    const r=work.call(this,{next(){
      const t0=performance.now(),v=it.next();
      single=Math.max(single,performance.now()-t0);
      return v;
    }});
    plan+=performance.now()-t;
    return r;
  };
  let prior=0;
  const thread=process.threadCpuUsage(),t=performance.now();
  while(!group.every(u=>u.acted)){
    assert(ticks<1800,'unfinished group');
    if(ticks%(30/+fps)===0){
      prior=plan;
      e.planningBudget(mode==='fixed'?Infinity:4);
    }
    const prev=group.map(u=>({...u.hpx.position})),shot=b.shot;
    e.tick(1/30);ticks++;
    frame=Math.max(frame,plan-prior);
    shots+=b.shot-shot;
    if(b.shot!==shot||b.projectiles.length||group.some((u,j)=>{
      const p=u.hpx.position,q=prev[j];
      return u.aiAim||u.honroMonsterWindup||u.enemyEffectCast||Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z)>.003;
    }))wait=0;
    else idle=Math.max(idle,++wait);
  }
  const elapsed=performance.now()-t,c=process.threadCpuUsage(thread);
  assert(!events.some(v=>v.type==='enemyStall'));
  if(mode==='heap')refs.push(...[b,e,group[0],group[0].hpx,e.worldBodies].map(v=>new WeakRef(v)));
  else if(run>=0)console.log(JSON.stringify({chapter,index,version,run,mode,fps,ticks,idle,probes,shots,solves,iterations,
    plan,frame,single,cpu:(c.user+c.system)/1000,elapsed,damage:10000-hero.hp,rise:group[0].hpx.position.z-start.z}));
}

const versions=[]; // load both cores sequentially as they install runtime globals
if(baseline)versions.push(await setup(baseline));
versions.push(await setup('.'));
for(let run=-3;run<+reps;run++){
  if(mode==='heap'){
    if(run>=0&&run%25===0)await sample(run);
    replay(versions.at(-1),Math.abs(run)%cases.length,run);
  }else{
    versions.reverse();
    for(const index of cases.keys())for(const version of versions)replay(version,index,run);
  }
}
if(mode==='heap'){
  await sample(+reps);
  const stageRefs=releaseStage(versions.pop());
  await new Promise(resolve=>setImmediate(resolve));
  global.gc();global.gc();
  console.log(JSON.stringify({chapter,stageObjectsLive:stageRefs.filter(r=>r.deref()).length}));
}
function releaseStage({world,Engine}){
  return [world,world.movement,world.collision,Engine].map(v=>new WeakRef(v));
}
async function sample(run){
  await new Promise(resolve=>setImmediate(resolve));
  global.gc();global.gc();
  console.log(JSON.stringify({chapter,run,MiB:process.memoryUsage().heapUsed/2**20,live:refs.filter(r=>r.deref()).length}));
}
