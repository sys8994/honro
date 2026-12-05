// Actual finite CTE support, engine casts and body steps; no success stubs.
// This helper constructs isolated receiver inputs, not normal campaign play.
import {C} from './monster-momentum-fixture.mjs';
import {spatialEngine} from '../src/engine.mjs';
import {withWorldCombat} from '../src/world3d-combat.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';
import {createCteMovement} from '../src/cte/movement.mjs';
import {terrainSpace} from '../src/terrain.mjs';

export {C};
export const copy=value=>value===undefined?undefined:JSON.parse(JSON.stringify(value));
const scale=C.COMBAT_UNITS_PER_METER;
const floor={id:'ground',surfaceId:'ground',kind:'ground',material:'grass',level:0,landable:true,
 points:[-90,-90,0,90,-90,0,-90,90,0,-90,90,0,90,-90,0,90,90,0]};
export function fixture(id,{saved,targetAt={x:40,y:10,z:0},targetKind='human'}={}){
 const packet={bounds:[-90,-90,90,90],collision:{version:1,surfaces:[floor]},
  cte:{grid:{width:180,height:180,cellMeters:1,origin:[0,0]},playBounds:[0,0,90,90],
   terrainSurfaceId:'ground',links:[],cliffs:[],voidMask:Array(180*180).fill(false),waterDepthLimit:.5}};
 const collision=buildWorldCollision(packet),world={collision,scale,step:1/30,support:collision.support,cte:packet.cte,
  movement:createCteMovement(packet,collision),toWorld:(x,y)=>({x:x/scale,y:y/scale,z:0}),toLegacy:p=>({x:p.x*scale,y:p.y*scale})};
 world.wrapEngine=(Base,core,terrain)=>withWorldCombat(Base,core,terrain,world);
 const space=terrainSpace({cell:scale,width:180,height:180,blockedWater:[],objects:[],anchors:{}},world);
 const Engine=spatialEngine(C,space,{},world),b=saved??C.createBattle(1,C.defaults(),'practice');
 if(!saved){
  const s=C.SKILLS[id],enemy=id.startsWith('L');
  const owner=C.makeUnit(s.cls,enemy?1:0,10*scale,10*scale,{id:'caster',honroVariant:enemy?'human':undefined,
   loadout:enemy?[id]:['O15',id],ranks:{[id]:8,O15:8},hp:10000,maxHp:10000,focus:10000,maxFocus:10000,critChance:0});
  owner.y+=owner.h*.5;
  const d=HonroWorld.archetypes[targetKind];
  const target=C.makeUnit('knight',enemy?0:1,targetAt.x*scale,targetAt.y*scale,{id:'target',
   honroVariant:enemy?undefined:targetKind,...(!enemy&&d?{h:d.h,r:d.r}:null),hp:10000,maxHp:10000,armor:0,awake:true,existenceDefense:{form:.2,qi:.5,soul:1.3}});
  target.y+=target.h*.5;
  Object.assign(b,{honroTopview:1,active:owner.id,side:owner.side,phase:enemy?'enemy':'aim',
   units:[owner,target],projectiles:[],zones:[],stakes:[],fields:[],drafts:[],wind:0,physics:C.makePhysics()});
 }
 const e=new Engine(b),owner=e.unit('caster'),target=e.unit('target');
 if(!saved){e.worldBodies.place(owner,{x:10,y:10,z:0},true);e.worldBodies.place(target,targetAt,true);}
 return {id,e,b,owner,target};
}
export function tick(f){
 for(const p of [...f.b.projectiles])if(f.b.projectiles.includes(p))f.e.stepProjectile(p,1/30);
 f.e.stepWorldBodies(1/30);
}
export function finish(f,max=420){for(let n=0;n<max&&f.b.projectiles.length;n++)tick(f);}
export function prepareEcho(id,options){
 const f=fixture(id,options);
 if(!f.e.fire('O15',0,.6,false,undefined,-30))throw Error('Actual O15 seed cast rejected');
 finish(f);
 f.e.finishAction(true);
 if(!f.b.units.some(u=>u.summonKind==='echo'&&!u.dead))throw Error('Actual O15 seed produced no live echo');
 return f;
}
export function fire(f,pitch=0){return f.e.fire(f.id,0,.6,f.owner.side===1,undefined,pitch);}
export function observe(f){
 const out={hits:[],J:[],path:[],modes:[],spawn:[]},seen=new Set();
 const resolved=f.e.resolvedHit.bind(f.e);let event;
 f.e.resolvedHit=(u,owner,skill,direct,p,source,snapshot)=>{
  const prior=event;event={target:u.id,owner,skill,direct,id:p?.id,mode:p?.mode,child:p?.child,autonomous:p?.autonomous,
   echoSource:p?.echoSource,hpxChildCount:p?.hpxChildCount,xyz:copy(p?.xyz),curve:copy(p?.curve),snapshot:copy(snapshot),source:copy(source)};
  out.hits.push(copy(event));
  try{return resolved(u,owner,skill,direct,p,source,snapshot);}finally{event=prior;}
 };
 f.e.onAttackImpulse=receipt=>out.J.push({...copy(receipt),event:copy(event)});
 out.sample=()=>{
  for(const p of f.b.projectiles){
   if(!seen.has(p.id)){seen.add(p.id);out.spawn.push({id:p.id,mode:p.mode,child:p.child,echoSource:p.echoSource,hpxChildCount:p.hpxChildCount,xyz:copy(p.xyz)});}
   if(!out.modes.includes(p.mode))out.modes.push(p.mode);
   out.path.push({id:p.id,mode:p.mode,age:p.age,child:p.child,echoSource:p.echoSource,xyz:copy(p.xyz)});
  }
 };
 return out;
}
