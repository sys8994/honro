import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import vm from 'node:vm';
import {buildCore} from '../../game/engine/build.mjs';
import {readGlb} from '../../tools/character-pipeline/face-lite-glb.mjs';
import {propLods} from '../src/world3d-prop-lods.mjs';
import {cteCampaignPacketPath,matchesCteCampaignPacket,CTE_CAMPAIGN} from '../src/cte/campaign-pilot.mjs';
import {cteCampaignMap} from '../src/cte/campaign-placement.mjs';
import {createWorldCombat} from '../src/world3d-combat.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';
import {spatialEngine} from '../src/engine.mjs';
import {terrainSpace} from '../src/terrain.mjs';
import {tacticalCutawayTarget} from '../src/world3d-camera-cutaway.mjs';
import {installChapterMotion} from '../src/chapter-motion.mjs';
import {updateTavernAudio} from '../src/ui2-rest-audio.mjs';

const load=file=>readFile(new URL('../'+file,import.meta.url));
const asset='sacred-zelkova';
test('both GLBs contain the actual CTE sides and landable caps, with separate masked crown',async()=>{
  const {collisionRings}=JSON.parse(await load('editable/terrain/doodads.json'))[asset];
  const key=(...points)=>points.map(p=>p.map(v=>Math.round(v*10000)).join(',')).sort().join('|');
  for(const file of propLods[asset]){
    const {document:g,bin}=readGlb(await load('assets/world3d/props/'+file));
    const triangles=new Set();
    for(const mesh of g.meshes){
      const p=mesh.primitives[0];
      if(g.materials[p.material].name!=='bark')continue;
      const a=g.accessors[p.attributes.POSITION],v=g.bufferViews[a.bufferView];
      const at=i=>[0,1,2].map(k=>bin.readFloatLE(v.byteOffset+12*i+4*k));
      for(let i=0;i<a.count;i+=3)triangles.add(key(at(i),at(i+1),at(i+2)));
    }
    assert(g.materials.some(m=>m.name==='leaves'&&m.alphaMode==='MASK'));
    assert(triangles.size&&collisionRings.length);
    for(const hull of collisionRings){
      const top=hull.at(-1);
      for(let i=1;i<top.length-1;i++)assert(triangles.has(key(top[0],top[i],top[i+1])),file+' cap');
      for(let i=1;i<hull.length;i++){
        const lo=hull[i-1],hi=hull[i];
        for(let j=0;j<hi.length;j++){
          const k=(j+1)%hi.length;
          assert(triangles.has(key(lo[j],lo[k],hi[k]))&&triangles.has(key(lo[j],hi[k],hi[j])),file+' side '+i+'/'+j);
        }
      }
    }
  }
});

test('the real yard admits the ritual, blocks arrows at wood and lets Sodan withdraw after resume',async()=>{
  const C=vm.runInThisContext((await buildCore({topview:true}))+'\nHONRO_CORE;');
  globalThis.HonroTopview={world3d:true};
  globalThis.HonroWorld={archetypes:{}};
  for(const [stage,elevation,binding] of [[9,'cte1-2c6ec245a30ebf06','cte-act1-6475432dc1c3dd04'],
                                        [10,'cte1-67cdb0d28220a262','cte-act1-1fb34f07c5a666f5']]){
    const packet=JSON.parse(gunzipSync(await load(cteCampaignPacketPath(stage))));
    const index=buildWorldCollision(packet),map=cteCampaignMap(packet,packet.campaign.manifest,index);
    const world=createWorldCombat(map,packet,index),space=terrainSpace(map,world);
    const Engine=spatialEngine(C,space,{},world),tree=map.objects.find(o=>o.asset===asset);
    const where=space.point(stage===10?'ritual':'sodan'),floor=space.surface(where);
    assert(world.movement.canStand(floor,.25));
    assert(tacticalCutawayTarget(index,{x:51,y:22,z:13},floor,1.75,.24)?.tactical);
    assert.equal(index.support(53.6,23.29,18,f=>f.landable)?.id,tree.id);
    const hero=C.makeUnit('archer',0,where.x,where.y,{id:'p-archer',tvCteSupport:where,loadout:['A01'],
      ranks:{A01:1},focus:10000,maxFocus:10000});
    hero.y+=hero.h/2;
    const b=C.createBattle(1,C.defaults(),'practice');
    Object.assign(b,{mode:'campaign',honroTopview:1,honroStage:stage,tvCteMapId:packet.cte.mapId,
      tvCteCampaign:CTE_CAMPAIGN,tvElevationRevision:packet.elevationRevision,tvCteBindingRevision:packet.campaign.bindingRevision,
      width:space.width,height:space.height,active:hero.id,side:0,phase:'aim',units:[hero],wind:0,physics:C.makePhysics()});
    const resume=state=>C.validate({...C.defaults(),saved:JSON.parse(JSON.stringify(state))}).saved;
    const saved=resume(b);
    assert(matchesCteCampaignPacket(saved,packet));
    assert(!matchesCteCampaignPacket({...saved,tvElevationRevision:elevation,tvCteBindingRevision:binding},packet));
    const engine=new Engine(saved,()=>{}),actor=engine.unit(hero.id);
    assert.equal(engine.actorWorld(actor).z,floor.z);
    const prediction=engine.predict(actor,C.SKILLS.A01,76,.8,undefined,true,false,22);
    let hit;
    engine.onWorldContact=(_,contact)=>{if(contact.terrain)hit??=contact;};
    assert(engine.fire('A01',76,.8,false,undefined,22));
    for(let i=0;i<400&&saved.projectiles.length;i++)
      for(const p of [...saved.projectiles])engine.stepProjectile(p,1/30);
    assert.equal(hit?.terrain.id,tree.id);
    assert.equal(hit.terrain.mat,'wood');
    assert.deepEqual(hit.xyz,prediction.firstContact.xyz);
    if(stage!==10)continue;
    const dest=space.point('exit'),start=space.point('start');
    const channeler=C.makeUnit('mage',2,where.x,where.y+48,{id:'boss',r:22,h:96,tvCteSupport:where,fixed:true});
    const escort=new Engine(resume({...b,units:[{...hero,x:start.x,y:start.y+hero.h/2,tvCteSupport:start},channeler]}),()=>{});
    const product={space},u=escort.unit('boss');
    installChapterMotion(product);
    // The real owner supplies a fresh exit value on every mission tick.
    for(let i=0;i<4;i++){escort.planningBudget(1);product.prepareWithdrawal(escort,u,{...dest});}
    assert.equal(u.x,where.x);
    u.fixed=false;
    for(let i=0;i<3700&&Math.hypot(u.x-dest.x,u.y-u.h/2-dest.y)>30;i++){
      escort.planningBudget(4);product.sodanWalk(escort,u,{...dest},1/30);
    }
    assert(Math.hypot(u.x-dest.x,u.y-u.h/2-dest.y)<=30);
  }
});

test('the gate cannot consume a deferred victory as a defeat',async()=>{
  const source=await readFile(new URL('../../shared/runtime/sodan-withdrawal.js',import.meta.url),'utf8');
  const context=vm.createContext({document:{hidden:false,getElementById:()=>({remove(){}})}});
  vm.runInContext(source,context);
  for(const settled of [false,true]){
    const state={version:2,phase:'withdrawing',elapsed:1,arrived:4};
    const b={honroStage:10,phase:'aim',honroState:{sodanWithdrawal:state},units:[],width:1000};
    context.HonroWorld={top:()=>0};
    const outcomes=[];
    const app={engine:{b},profile:{},persist(){},
      checkMission(){if(settled)b.phase='won';return settled;},
      outcome(){outcomes.push(b.phase);}};
    assert(context.HonroSodanWithdrawal.frame(app,.2));
    assert.equal(app.profile.honroBattle.honroState.sodanWithdrawal.phase,'safe');
    assert.equal(app.profile.honroBattle.phase,settled?'won':'aim');
    assert.deepEqual(outcomes,settled?['won']:[]);
    assert(!context.HonroSodanWithdrawal.frame(app,.2));
  }
});

test('the still courtyard ducks under dialogue, clears voices on leave and never emits a random bell',async t=>{
  const heard=[],stopped=[];
  globalThis.document={hidden:false};
  t.after(()=>{delete globalThis.document;});
  t.mock.method(globalThis,'fetch',async url=>({ok:true,arrayBuffer:async()=>[url.pathname.split('/').at(-1)]}));
  const node={connect(){},disconnect(){}};
  const context={state:'running',currentTime:0,decodeAudioData:async data=>data[0],
    createGain:()=>({...node,gain:{cancelAndHoldAtTime(){},linearRampToValueAtTime(){}}}),
    createBufferSource:()=>({...node,context,playbackRate:{},start(){heard.push(this.buffer);},
      stop(){stopped.push(this.buffer);this.onended();}})};
  const app={audio:{enabled:true,context,volume:1,master:node}};
  const tick=(stage,now)=>updateTavernAudio(app,{stage,battle:true,now});
  tick(9,0);
  await new Promise(resolve=>setImmediate(resolve));
  tick(9,200);app.dialogue={};tick(9,18000);app.dialogue=null;
  assert.deepEqual(heard,['evening.mp3','canopy.mp3']);
  tick(10,19000);tick(10,37000);
  assert.deepEqual(heard.slice(2),['evening.mp3','canopy.mp3','branch.mp3']);
  tick(0,38000);
  assert.deepEqual(heard.toSorted(),stopped.toSorted());
});
