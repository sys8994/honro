import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import vm from 'node:vm';
import {buildCore} from '../../game/engine/build.mjs';
import {THREE} from '../characters/world-api.mjs';
import {createWorldCombat,withWorldCombat} from '../src/world3d-combat.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';
import {createCteMovement} from '../src/cte/movement.mjs';
import {cteCampaignMap} from '../src/cte/campaign-placement.mjs';
import {cteCampaignPacketPath,CTE_CAMPAIGN} from '../src/cte/campaign-pilot.mjs';
import {terrainSpace} from '../src/terrain.mjs';
import {groundProjection} from '../src/space.mjs';
import {downedActorShape} from '../src/actor-geometry.mjs';
import {spatialEngine} from '../src/engine.mjs';

const C=vm.runInThisContext((await buildCore({topview:true}))+'\nHONRO_CORE;');
globalThis.HONRO_CORE=C;
globalThis.HonroTopview={world3d:true,cteCampaign:true};
vm.runInThisContext(await readFile(new URL('../../shared/runtime/world.js',import.meta.url),'utf8'));
const packet=JSON.parse(gunzipSync(await readFile(new URL('../'+cteCampaignPacketPath(8),import.meta.url))));
const map=cteCampaignMap(packet,packet.campaign.manifest),world=createWorldCombat(map,packet),space=terrainSpace(map,world);
const E=spatialEngine(C,space,groundProjection(space.cell,map.tileWidth,map.tileHeight),world);
const source={b:C.createBattle(8,C.defaults(),'campaign')};
Object.assign(source.b,{honroStage:8,honroTopview:1,tvCteCampaign:CTE_CAMPAIGN,tvCteMapId:packet.cte.mapId});
// Frozen contact input from the last authored08 warden selected by the stress
// source (s8-7). Preserve its actual fitted species body, not a smaller default
// archetype. Only these two actors are used by the legal lethal-hit fixtures.
assert.equal(packet.campaign.manifest.actorSites['s8-7'].kind,'warden');
assert.equal(packet.campaign.manifest.actorSites['s8-7'].elite,true);
const template=C.makeUnit('knight',1,0,0,{id:'s8-7',name:'들린 장승',role:'guard',honroType:'warden',honroVariant:'warden',
  h:188,r:37,level:8,elite:true,armor:.12,attack:.9059541006359404,
  combatBaseHp:738.5225582272275,combatBaseAttack:.780994914341328,
  ranks:{HWD01:3,HWD02:3},loadout:['HWD01','HWD02'],
  honroMonsterScale:{v:1,why:'species',base:{h:146,r:32},rest:188,restR:37,step:.7,hp:1.175}});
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

function fixture(direction=-1,aligned=true){
  const b=structuredClone(source.b),u=Object.assign(structuredClone(template),{id:'fixture-warden',hp:100,maxHp:100,dead:false});
  delete u.hpx;
  // HPX now turns from the incoming heading over .34 s. Start aligned so
  // this fixture still exercises the original instantaneous hull expansion.
  if(aligned)u.tvHeading={x:0,y:direction};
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

test('turning from the original default heading creates no phantom HPX sound, including after Continue',()=>{
  // The trunk is clear at the start, but intersects the final orientation.
  const original=fixture(-1,false),resume=new E(plain(original.b));
  assert.ok(propClearance(original.e.actorShape(original.u))>0);
  assert.ok(propClearance(downedActorShape(original.u,original.u.hpx.position,8))< -1e-7);
  for(const e of [original.e,resume]){
    const impacts=[];
    e.onEvent=ev=>{if(ev.contactAudio)impacts.push(ev.contactAudio);};
    const u=e.unit(original.u.id);
    advance(e,u,180);
    assert.ok(propClearance(e.actorShape(u))>=-1e-7);
    assert.deepEqual(impacts,[]);
    assert.equal(e.worldBodies.busy(),false);
  }
  assert.deepEqual(plain(resume.unit(original.u.id).hpx),plain(original.u.hpx));
});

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

// Explicit finite slope plus the unchanged, untranslated authored08 tree hull.
// These cases isolate the support-height reference, not campaign placement.
function finiteSlopeFixture(sx,sy,aligned=true){
  const base=world.support(114,72,Infinity,face=>face.landable);
  const hull=packet.collision.surfaces.find(s=>(s.surfaceId??s.id)==='draft-veg-66-42/solid/0');
  assert.ok(base&&hull,'Actual08 tree/source support must exist');
  const z=(x,y)=>base.z+sx*(x-114)+sy*(y-72);
  const ground={id:'finite-slope-ground',surfaceId:'finite-slope-ground',kind:'ground',material:'grass',level:0,landable:true,
    points:[[100,60],[125,60],[100,85],[100,85],[125,60],[125,85]].flatMap(([x,y])=>[x,y,z(x,y)])};
  const isolated={bounds:[100,60,125,85],collision:{version:1,surfaces:[ground,structuredClone(hull)]},
    cte:{grid:{width:25,height:25,cellMeters:1,origin:[100,60]},playBounds:[100,60,125,85],
      terrainSurfaceId:ground.surfaceId,links:[],cliffs:[],voidMask:Array(25*25).fill(false),waterDepthLimit:.5}};
  const collision=buildWorldCollision(isolated),scale=C.COMBAT_UNITS_PER_METER;
  const slopeWorld={collision,scale,step:1/30,support:collision.support,cte:isolated.cte,
    movement:createCteMovement(isolated,collision),toWorld:(x,y)=>({x:x/scale+100,y:y/scale+60,z:0}),
    toLegacy:p=>({x:(p.x-100)*scale,y:(p.y-60)*scale})};
  slopeWorld.wrapEngine=(Base,core,terrain)=>withWorldCombat(Base,core,terrain,slopeWorld);
  const slopeSpace=terrainSpace({cell:scale,width:25,height:25,blockedWater:[],objects:[],anchors:{}},slopeWorld);
  const SlopeEngine=spatialEngine(C,slopeSpace,{},slopeWorld);
  const b=C.createBattle(8,C.defaults(),'practice'),u=Object.assign(structuredClone(template),{id:'fixture-warden',hp:100,maxHp:100,dead:false});
  delete u.hpx;
  if(aligned)u.tvHeading={x:0,y:-1}; // Same initially aligned O04 contact as fixture(-1).
  const owner=C.makeUnit('occultist',0,0,0,{id:'p-occultist'});owner.ranks={...owner.ranks,O04:1};
  b.units=[u,owner];Object.assign(b,{width:25*scale,height:25*scale,mode:'campaign',phase:'aim',side:0,active:owner.id,projectiles:[],
    session:'hpx-actual08-lethal-pose-contact'});
  const e=new SlopeEngine(b);
  e.worldBodies.place(u,slopeWorld.support(114,72,Infinity,face=>face.landable),true);
  e.worldBodies.place(owner,slopeWorld.support(114,72.75,Infinity,face=>face.landable),true);
  for(const actor of b.units){actor.spawnX=actor.x;actor.spawnY=actor.y;}
  // Full finite-feature oracle, including positive clearance when the living
  // capsule's local AABB has no prop faces. No manufactured overlap/pose.
  const faces=[...collision.faces(100,60,125,85)];
  const clearance=(shape,kind)=>{
    let minimum=Infinity;
    for(const part of shape.parts??[shape])for(const height of new Set([part.low,(part.low+part.high)/2,part.high])){
      const center={x:part.x,y:part.y,z:height},p=vector(center),nearest=new Map();
      for(const face of faces){
        if(face.kind!==kind)continue;
        const at=new THREE.Vector3();new THREE.Triangle(...face.vertices.map(vector)).closestPointToPoint(p,at);
        const id=face.surfaceId??face.id,d=p.distanceTo(at);
        if(d<(nearest.get(id)?.distance??Infinity))nearest.set(id,{distance:d,face,at});
      }
      for(const [id,{distance:d,face,at}] of nearest){
        const inside=kind==='prop'&&collision.solidAt(center,f=>(f.surfaceId??f.id)===id);
        const signed=kind==='ground'?(center.x-at.x)*face.n.x+(center.y-at.y)*face.n.y+(center.z-at.z)*face.n.z:inside?-d:d;
        minimum=Math.min(minimum,signed-part.radius);
      }
    }
    return minimum;
  };
  for(const actor of [u,owner]){
    assert.ok(e.grounded(actor),'The living actor must have actual support');
    assert.ok(clearance(e.actorShape(actor),'prop')>0,'The living actor must start outside the complete real prop hull');
    assert.ok(clearance(e.actorShape(actor),'ground')>0,'The living hull must start above the finite slope');
  }
  const receipts=[];e.onAttackImpulse=receipt=>receipts.push(structuredClone(receipt));
  const at=e.aimWorld(u),p={id:1123,owner:owner.id,skill:'O04',skillRank:1,shot:1,
    xyz:{...at,vx:0,vy:-40,vz:0},attackSide:0};
  e.hurt(u,100000,owner.id,true,p,{xyz:at,hpxDirection:{x:0,y:-1,z:0}});
  assert.equal(u.dead,true);assert.equal(u.hpx.deathPose.source,'impulse');
  assert.equal(receipts.length,1);assert.equal(receipts[0].origin.skill,'O04');
  assert.ok(clearance(aligned?e.actorShape(u):downedActorShape(u,u.hpx.position,8),'prop')< -1e-7,'Only the real Death expansion creates the overlap');
  return {e,b,u,owner,slopeWorld,clearance,receipts,SlopeEngine};
}

for(const [sx,sy] of [[.15,.30],[.30,.15]])for(const aligned of [true,false])test((aligned?'aligned':'turning')+' Death projection follows finite slope '+sx+'/'+sy+' without t=0 stalling',()=>{
  const {e,u,slopeWorld,clearance,receipts}=finiteSlopeFixture(sx,sy,aligned);
  const pose=structuredClone(u.hpx.deathPose),impulse=plain(e.worldBodies.motionState(u).impulse);
  for(let tick=0;tick<60;tick++){
    delete e.hpxDiagnostics;e.worldBodies.advance(1/30);
    assert.ok(!e.hpxDiagnostics?.residual,'The actual corpse cannot consume the contact scheduler at t=0');
    assert.ok(!e.hpxDiagnostics?.poseOverlap,'The finite slope needs a legal tangent support correction');
    const at=u.hpx.position,floor=slopeWorld.support(at.x,at.y,at.z+.004,face=>face.landable);
    assert.ok(!floor||at.z>=floor.z-1e-7,'Retain the actual sole half-space');
  }
  assert.ok(clearance(e.actorShape(u),'prop')>=-1e-7);
  assert.deepEqual(u.hpx.deathPose,pose,'Do not change pose/heading to clear the fixture');
  assert.deepEqual(e.worldBodies.motionState(u).impulse.vector,impulse.vector,'Do not rewrite the fatal J');
  assert.equal(u.hpx.poseContact.remaining,0);assert.equal(e.worldBodies.busy(),false);
  assert.equal(receipts.length,1,'Projection is not a second damage/attack impulse');
});

// Canonical regression inputs from revision1's twelve-tick failed bodies.
// Physical world positions and velocities are frozen; map-local legacy bounds
// are supplied by finiteSlopeFixture so the production save validator applies.
const failedSlopeBodies=[
  {sx:.15,sy:.30,position:{x:114,y:72,z:5.139493000000001},
    velocity:{x:-.007910711207562489,y:-.00629598842298899,z:.019381696062898354},
    poseContact:{iterations:0,travel:0,remaining:.3506806015246754}},
  {sx:.30,sy:.15,position:{x:114.09930439893014,y:71.87548880689535,z:5.1506076407133445},
    velocity:{x:-.044837945260528804,y:-.011527377323497567,z:.003910982963358107},
    poseContact:{iterations:4,travel:.15964941620127507,remaining:.2599033747964804}},
];
const accounting=b=>Object.fromEntries(['version','revision','kills','hits','rewardGranted','awardIds',
  'startXP','heroes','items','shot','shots','damageSequence','hpxAttackHits'].map(key=>[key,b[key]]));

for(const failed of failedSlopeBodies)for(const revision of [1,undefined]){
  test('validated failed slope save '+failed.sx+'/'+failed.sy+' resumes from revision '+revision,()=>{
    const {b,u,slopeWorld,clearance,SlopeEngine}=finiteSlopeFixture(failed.sx,failed.sy);
    Object.assign(u.hpx,plain({position:failed.position,velocity:failed.velocity,ground:null,quiet:0,
      stalled:.4,poseContact:failed.poseContact}));
    delete u.hpx.deathPosePending;delete u.hpx.poseContactPending;
    if(revision===undefined)delete u.hpx.poseContactRevision;else u.hpx.poseContactRevision=revision;
    const legacy=slopeWorld.toLegacy(u.hpx.position);u.x=legacy.x;u.y=legacy.y+u.h*.5;
    b.hpxClock={version:1,time:.4,tick:12,sequence:b.hpxClock.sequence};
    const snapshot=plain(b),validated=C.validate({...C.defaults(),saved:snapshot}).saved;
    assert.ok(validated,'The unchanged production validator must accept the saved fixture');
    const e=new SlopeEngine(validated),copy=e.unit(u.id),before=plain(copy.hpx),ledger=plain(accounting(snapshot));
    assert.deepEqual(before.position,failed.position);assert.deepEqual(before.velocity,failed.velocity);
    assert.deepEqual(before.deathPose,snapshot.units[0].hpx.deathPose);
    assert.deepEqual(before.motion.impulse,snapshot.units[0].hpx.motion.impulse);
    assert.deepEqual(validated.hpxClock,snapshot.hpxClock);
    const receipts=[];e.onAttackImpulse=receipt=>receipts.push(receipt);
    for(let tick=0;tick<60;tick++){
      delete e.hpxDiagnostics;e.worldBodies.advance(1/30);
      assert.ok(!e.hpxDiagnostics?.residual,'A validated old save must advance real contact time');
      assert.ok(!e.hpxDiagnostics?.poseOverlap);
    }
    assert.equal(copy.hpx.poseContactRevision,2);assert.equal(copy.hpx.poseContact.remaining,0);
    assert.equal(e.worldBodies.busy(),false);assert.ok(clearance(e.actorShape(copy),'prop')>=-1e-7);
    assert.deepEqual(copy.hpx.deathPose,before.deathPose);
    assert.deepEqual(copy.hpx.motion.impulse,before.motion.impulse);
    assert.deepEqual(plain(accounting(validated)),ledger,'Continue cannot repeat damage, rewards or an attack ledger entry');
    assert.equal(receipts.length,0);assert.equal(copy.hpx.version,before.version);
    assert.equal(validated.hpxClock.version,snapshot.hpxClock.version);
    assert.equal(validated.hpxClock.tick,72);
  });
}
