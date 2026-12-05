import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {buildCore} from '../../game/engine/build.mjs';
import {spatialEngine} from '../src/engine.mjs';
import {withWorldCombat} from '../src/world3d-combat.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';
import {createCteMovement} from '../src/cte/movement.mjs';
import {terrainSpace} from '../src/terrain.mjs';

export const C=vm.runInThisContext((await buildCore({topview:true}))+'\nHONRO_CORE;');
globalThis.HONRO_CORE=C;
globalThis.HonroTopview={world3d:true};
for(const source of ['world.js','act2.js'])
  vm.runInThisContext(await readFile(new URL('../../shared/runtime/'+source,import.meta.url),'utf8'));
export const copy=value=>JSON.parse(JSON.stringify(value));
export const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} vs ${b}`);
export const monsterCases=[
  {id:'HBR01',kind:'human',mass:8,consumer:'registered compatibility attack; non-beast saved/runtimeTemplate loadout; no current default archetype'},
  {id:'HCW01',kind:'crow',mass:5,consumer:'world.js crow archetype'},
  {id:'HWD01',kind:'warden',mass:12,consumer:'world.js warden archetype'},
  {id:'H2CART',kind:'minecart',mass:9,consumer:'act2.js minecart archetype; outside the current ACT1-only Full 3D entry'},
  {id:'H2PICK',kind:'picks',mass:6,consumer:'act2.js picks archetype and possessed echo; outside the current ACT1-only Full 3D entry'},
];
const scale=C.COMBAT_UNITS_PER_METER;
const floor={id:'ground',surfaceId:'ground',kind:'ground',material:'grass',level:0,landable:true,
  points:[-90,-90,0,90,-90,0,-90,90,0,-90,90,0,90,-90,0,90,90,0]};

/** Production caster/controller/CCD/blast on a real finite CTE support plane.
 * Static placement is an isolated fixture, not a normal campaign-play claim.
 * No movement legality, grounded, damage or projectile method is replaced. */
export function fixture(row,{wrap=withWorldCombat,saved,defense}={}){
  const packet={bounds:[-90,-90,90,90],collision:{version:1,surfaces:[floor]},
    cte:{grid:{width:180,height:180,cellMeters:1,origin:[-90,-90]},playBounds:[-90,-90,90,90],
      terrainSurfaceId:'ground',links:[],cliffs:[],voidMask:Array(180*180).fill(false),waterDepthLimit:.5}};
  const collision=buildWorldCollision(packet);
  const world={collision,scale,step:1/30,support:collision.support,cte:packet.cte,
    movement:createCteMovement(packet,collision),toWorld:(x,y)=>({x:x/scale,y:y/scale,z:0}),
    toLegacy:p=>({x:p.x*scale,y:p.y*scale})};
  world.wrapEngine=(Base,core,terrain)=>wrap(Base,core,terrain,world);
  const space=terrainSpace({cell:scale,width:180,height:180,blockedWater:[],objects:[],anchors:{}},world);
  const Engine=spatialEngine(C,space,{},world);
  const b=saved??C.createBattle(1,C.defaults(),'practice');
  if(!saved){
    const d=HonroWorld.archetypes[row.kind],s=C.SKILLS[row.id];
    const owner=C.makeUnit(s.cls,1,0,0,{id:'caster',honroVariant:row.kind,role:d.role,
      h:d.h,r:d.r,loadout:[row.id],ranks:{[row.id]:1},hp:10000,maxHp:10000,
      focus:10000,maxFocus:10000,critChance:0,awake:true});
    owner.y=owner.h*.5;
    const targets=['knight','mage'].map((cls,index)=>{
      const u=C.makeUnit(cls,0,35*scale,index*scale,{id:'p-'+cls,hp:10000,maxHp:10000,
        armor:0,awake:true,...(defense?{existenceDefense:{...defense}}:{})});
      u.y+=u.h*.5;return u;
    });
    Object.assign(b,{honroTopview:1,active:owner.id,side:1,phase:'enemy',turnAge:.5,queue:[owner.id],
      units:[owner,...targets],projectiles:[],zones:[],stakes:[],fields:[],drafts:[],wind:0,
      physics:C.makePhysics(),practiceCombat:true});
  }
  const e=new Engine(b),owner=e.unit('caster');
  if(!saved){
    const guide=e.predict(owner,C.SKILLS[row.id],0,.6,undefined,true,true);
    const samples=guide.points.filter(p=>p.xyz&&p.xyz.x>1&&p.xyz.z>=.2&&p.xyz.z<=1.25);
    assert.ok(samples.length,row.id+' requires a real low flight sample');
    const at=samples[Math.floor(samples.length*.55)].xyz;
    for(const [index,cls] of ['knight','mage'].entries())
      e.worldBodies.place(e.unit('p-'+cls),{x:at.x,y:at.y+index*(row.id==='H2PICK'?.1:.2),z:0},true);
    owner.aiAim={skill:row.id,angle:0,power:.6,age:C.ENEMY_AIM_TELEGRAPH+.1,target:'p-knight'};
  }
  return {e,b,owner,row};
}

export function trace(f){
  const result={hits:[],j:[],blast:[],path:[],phases:[],args:[]};
  const resolved=f.e.resolvedHit.bind(f.e),blast=f.e.blast.bind(f.e);
  let event;
  f.e.resolvedHit=(u,owner,skill,direct,p,source,existence)=>{
    const previous=event;
    event={target:u.id,owner,skill,direct,directId:p?.directId,id:p?.id,shot:p?.shot,
      source:copy(source),velocity:p?.xyz&&{x:p.xyz.vx,y:p.xyz.vy,z:p.xyz.vz},
      blast:f.e.worldBlastFx&&copy(f.e.worldBlastFx),snapshot:copy(existence)};
    result.hits.push(event);result.args.push([u,owner,skill,direct,p,source,existence]);
    try{return resolved(u,owner,skill,direct,p,source,existence);}finally{event=previous;}
  };
  f.e.blast=(...args)=>{result.blast.push(args);return blast(...args);};
  f.e.onAttackImpulse=receipt=>result.j.push({...copy(receipt),event:copy(event)});
  return result;
}
export function launch(f){
  const before=f.b.shot;
  C.Engine.prototype.enemyAction.call(f.e);
  assert.ok(f.b.shot>before,f.row.id+' did not release its actual prepared enemy action');
}
export function finish(f,record){
  for(let i=0;i<400&&f.b.projectiles.length;i++){
    if(record){record.path.push(copy(f.b.projectiles.map(p=>({id:p.id,mode:p.mode,xyz:p.xyz}))));record.phases.push(f.b.phase);}
    for(const p of [...f.b.projectiles])if(f.b.projectiles.includes(p))f.e.stepProjectile(p,1/30);
  }
  assert.equal(f.b.projectiles.length,0);
}
