import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import vm from 'node:vm';
import {buildCore} from '../../game/engine/build.mjs';
import {runtime,battlefield} from '../../game/tests/helpers.mjs';
import {THREE} from '../characters/world-api.mjs';
import {createWorldCombat} from '../src/world3d-combat.mjs';
import {cteCampaignMap} from '../src/cte/campaign-placement.mjs';
import {cteCampaignPacketPath,CTE_CAMPAIGN} from '../src/cte/campaign-pilot.mjs';
import {terrainSpace} from '../src/terrain.mjs';
import {groundProjection} from '../src/space.mjs';
import {spatialEngine} from '../src/engine.mjs';
import {prepareMap3,projectBattle} from '../src/campaign-field.mjs';

const g=await runtime({legacyMaps:false}),C=g.HONRO_CORE,catalogue=C.SKILLS;
const native=vm.runInThisContext((await buildCore({topview:true}))+'\nHONRO_CORE;');
Object.assign(native.SKILLS,catalogue);Object.assign(C,native);
for(const [key,value] of Object.entries(g))if(key.startsWith('Honro')||key.startsWith('HONRO_'))globalThis[key]=value;
globalThis.HonroTopview={world3d:true,cteCampaign:true};
const packet=JSON.parse(gunzipSync(await readFile(new URL('../'+cteCampaignPacketPath(8),import.meta.url))));
const map=cteCampaignMap(packet,packet.campaign.manifest),world=createWorldCombat(map,packet),space=terrainSpace(map,world);
const E=spatialEngine(C,space,groundProjection(space.cell,map.tileWidth,map.tileHeight),world);
const source=battlefield(g,8);prepareMap3(source.b,space,source.st);projectBattle(source.b,space);
source.b.tvCteCampaign=CTE_CAMPAIGN;source.b.tvCteMapId=packet.cte.mapId;
// The stress source's Map(kind -> template) retains the last authored member.
const template=source.b.units.filter(u=>(u.honroVariant??u.honroType)==='warden'&&u.side===1&&!u.dead&&
  !u.honroObjectiveTarget&&!u.boss&&!u.honroMidboss&&!u.honroFinalBoss).at(-1);
assert.ok(template,'Actual08 requires its authored warden');
const vector=p=>new THREE.Vector3(p.x,p.y,p.z);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const plain=value=>JSON.parse(JSON.stringify(value));

// Independent Three.js finite-feature oracle. A downed part is a sphere;
// upright lower/middle/upper samples also verify the source fixture's clearance.
function propClearance(shape){
  let minimum=Infinity;
  for(const part of shape.parts??[shape])for(const z of new Set([part.low,(part.low+part.high)/2,part.high])){
    const center={x:part.x,y:part.y,z},p=vector(center),nearest=new Map();
    for(const face of world.collision.faces(center.x-part.radius,center.y-part.radius,center.x+part.radius,center.y+part.radius)){
      if(face.kind!=='prop')continue;
      const target=new THREE.Vector3();
      new THREE.Triangle(...face.vertices.map(vector)).closestPointToPoint(p,target);
      const id=face.surfaceId??face.id,d=p.distanceTo(target);
      if(d<(nearest.get(id)??Infinity))nearest.set(id,d);
    }
    for(const [id,d] of nearest){
      const inside=world.collision.solidAt(center,face=>(face.surfaceId??face.id)===id);
      minimum=Math.min(minimum,(inside?-d:d)-part.radius);
    }
  }
  return minimum;
}

function fixture(direction=-1){
  const b=structuredClone(source.b),u=Object.assign(structuredClone(template),{id:'fixture-warden',hp:100,maxHp:100,dead:false});
  delete u.hpx;
  const owner=C.makeUnit('occultist',0,0,0,{id:'p-occultist'});owner.ranks={...owner.ranks,O04:1};
  b.units=[u,owner];
  Object.assign(b,{mode:'campaign',phase:'aim',side:0,active:owner.id,projectiles:[],session:'hpx-actual08-lethal-pose-contact'});
  const e=new E(b),floor=world.support(114,72,Infinity,face=>face.landable);
  e.worldBodies.place(u,floor,true);
  e.worldBodies.place(owner,world.support(114,72-.75*direction,Infinity,face=>face.landable),true);
  assert.ok(propClearance(e.actorShape(u))>0,'The actual living warden must start outside the trunk');
  assert.ok(propClearance(e.actorShape(owner))>0,'The actual attacker must start outside the trunk');
  const at=e.aimWorld(u),p={id:1123,owner:owner.id,skill:'O04',skillRank:1,shot:1,
    xyz:{...at,vx:0,vy:40*direction,vz:0},attackSide:0};
  e.hurt(u,100000,owner.id,true,p,{xyz:at,hpxDirection:{x:0,y:direction,z:0}});
  assert.equal(u.dead,true,'Real hurt/resolvedHit must produce the corpse');
  assert.equal(u.hpx.deathPose.source,'impulse');
  assert.equal(u.hpx.deathPose.fall.y,direction);
  assert.equal(e.worldBodies.motionState(u).impulse.owner,owner.id);
  assert.equal(e.worldBodies.motionState(u).impulse.skill,'O04');
  return {e,b,u,owner};
}

function advance(e,u,ticks=60){
  for(let tick=0;tick<ticks;tick++){
    delete e.hpxDiagnostics;e.worldBodies.advance(1/30);
    assert.ok(!e.hpxDiagnostics?.residual,'A corpse must not consume the entire contact scheduler at t=0');
    assert.ok(!e.hpxDiagnostics?.poseOverlap,'The finite prop overlap must have an admissible correction');
    const at=u.hpx.position,floor=world.support(at.x,at.y,at.z+.004,face=>face.landable);
    assert.ok(!floor||at.z>=floor.z-1e-7,'A correction must retain the actual sole half-space');
  }
}

test('a legal Actual08 lethal hit resolves the expanded Death hull without blocking the turn',()=>{
  const {e,u}=fixture(),pose=structuredClone(u.hpx.deathPose),impulse=plain(e.worldBodies.motionState(u).impulse);
  const initialGap=propClearance(e.actorShape(u));
  assert.ok(initialGap< -1e-7,`The real pose expansion must overlap the finite trunk: ${initialGap}`);
  advance(e,u);
  assert.ok(propClearance(e.actorShape(u))>=-1e-7,'Every actual downed sphere must be outside the finite trunk hull');
  assert.deepEqual(u.hpx.deathPose,pose,'Contact cannot choose a more convenient fall direction');
  assert.deepEqual(e.worldBodies.motionState(u).impulse.vector,impulse.vector,'Projection cannot replace the fatal J');
  assert.equal(u.hpx.poseContact.remaining,0);
  assert.equal(e.worldBodies.busy(),false);
  const settled={...u.hpx.position},projection=structuredClone(u.hpx.poseContact);
  advance(e,u);
  assert.ok(distance(settled,u.hpx.position)<1e-7);
  assert.deepEqual(u.hpx.poseContact,projection,'A sleeping corpse must not be projected again');
});

test('pending Death contact and later external impulse resume with the same body and receipts',()=>{
  const first=fixture(),saved=JSON.parse(JSON.stringify(first.b)),restored=new E(saved),copy=restored.unit(first.u.id);
  advance(first.e,first.u);advance(restored,copy);
  assert.ok(distance(first.u.hpx.position,copy.hpx.position)<1e-7);
  assert.deepEqual(first.u.hpx.deathPose,copy.hpx.deathPose);
  assert.deepEqual(first.u.hpx.poseContact,copy.hpx.poseContact);
  assert.equal(saved.hpxClock.time,first.b.hpxClock.time);
  const j={x:-100,y:0,z:25},cause={owner:'p-knight',skill:'S00',shot:2};
  for(const [e,u] of [[first.e,first.u],[restored,copy]])e.worldBodies.impulse(u,j,cause);
  const receipt=plain(first.e.worldBodies.motionState(first.u).impulse);
  advance(first.e,first.u);advance(restored,copy);
  assert.ok(distance(first.u.hpx.position,copy.hpx.position)<1e-7);
  assert.ok(propClearance(first.e.actorShape(first.u))>=-1e-7);
  assert.equal(first.e.worldBodies.busy(),false);assert.equal(restored.worldBodies.busy(),false);
  const persisted=JSON.parse(JSON.stringify(first.b)),reloaded=new E(persisted);
  const resumed=reloaded.worldBodies.motionState(reloaded.unit(first.u.id)).impulse;
  for(const key of ['owner','skill','shot','tick','sequence','at'])assert.equal(resumed[key],receipt[key]);
  assert.deepEqual(resumed.vector,j);
});

test('an already clear actual Death hull retains its ordinary impulse and needs no projection',()=>{
  const {e,u}=fixture(1),pose=structuredClone(u.hpx.deathPose);
  assert.ok(propClearance(e.actorShape(u))>0);
  advance(e,u);
  assert.equal(u.hpx.poseContact,undefined);
  assert.deepEqual(u.hpx.deathPose,pose);
  assert.equal(e.worldBodies.busy(),false);
});

test('the bounded Death neighborhood preserves the existing full-column inside query',()=>{
  const {e,u}=fixture(),parts=e.actorShape(u).parts,margin=16*.05+.001;
  const left=Math.min(...parts.map(p=>p.x-p.radius))-margin,right=Math.max(...parts.map(p=>p.x+p.radius))+margin;
  const top=Math.min(...parts.map(p=>p.y-p.radius))-margin,bottom=Math.max(...parts.map(p=>p.y+p.radius))+margin;
  const groups=new Map();
  for(const face of world.collision.faces(left,top,right,bottom)){
    if(face.kind!=='prop')continue;
    const id=face.surfaceId??face.id;
    if(!groups.has(id))groups.set(id,[]);
    groups.get(id).push(face);
  }
  assert.ok(groups.size>0);
  for(const part of parts)for(const dx of [-.8,-.4,0,.4,.8])for(const dy of [-.8,-.4,0,.4,.8]){
    const q={x:part.x+dx,y:part.y+dy,z:part.low};
    for(const [id,faces] of groups)assert.equal(world.collision.solidAt(q,undefined,faces),
      world.collision.solidAt(q,face=>(face.surfaceId??face.id)===id),`${id} at ${JSON.stringify(q)}`);
  }
});
