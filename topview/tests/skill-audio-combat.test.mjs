import assert from 'node:assert/strict';
import vm from 'node:vm';
import {test} from 'node:test';
import {buildCore} from '../../game/engine/build.mjs';
import {spatialEngine} from '../src/engine.mjs';
import {withWorldCombat} from '../src/world3d-combat.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';

// What the player hears is decided by the signals a real fight sends, so the
// signals here are never written by hand.
const C=vm.runInThisContext((await buildCore({topview:true}))+'\nHONRO_CORE;');
globalThis.HonroTopview={world3d:true};
globalThis.HonroWorld={archetypes:{}};
const scale=C.COMBAT_UNITS_PER_METER;
const floor={id:'ground',surfaceId:'ground',kind:'ground',material:'grass',level:0,landable:true,
  points:[-90,-90,0,90,-90,0,-90,90,0,-90,90,0,90,-90,0,90,90,0]};

function strokes(kind,shield=0){
  const collision=buildWorldCollision({bounds:[-90,-90,90,90],collision:{version:1,surfaces:[floor]}});
  const world={collision,scale,step:1/30,support:collision.support,
    toWorld:(x,y)=>({x:x/scale,y:y/scale,z:0}),toLegacy:p=>({x:p.x*scale,y:p.y*scale})};
  world.wrapEngine=(Base,core,terrain)=>withWorldCombat(Base,core,terrain,world);
  const Engine=spatialEngine(C,{legal:()=>true,nearest:()=>null,free:p=>({x:p.x,y:p.y})},{},world);
  const b=C.createBattle(1,C.defaults(),'practice');
  const me=C.makeUnit('knight',0,0,0,{id:'p-knight',loadout:['S07'],ranks:{S07:5},focus:10000,maxFocus:10000,critChance:0});
  const foe=C.makeUnit('knight',1,1.2*scale,0,{id:'foe',honroVariant:kind,hp:9000,maxHp:9000,armor:0,awake:true,shield});
  for(const u of [me,foe])u.y=u.h*.5;
  Object.assign(b,{honroTopview:true,active:me.id,side:0,phase:'aim',units:[me,foe],projectiles:[],zones:[],stakes:[],fields:[],drafts:[],wind:0,physics:C.makePhysics()});
  const heard=[],e=new Engine(b,ev=>{if(ev.skillAudio)heard.push(ev.skillAudio);});
  assert.ok(e.fire('S07',0,.7,false,0));
  for(let i=0;i<40;i++)C.tickWarrior(e,1/30);
  const gains=phase=>heard.filter(s=>s.phase===phase).map(s=>({...C.skillAudioCue(s),signal:s}));
  return {hits:gains('hit'),swings:gains('swing'),heard};
}
for(const [kind,shield] of [['human'],['human',9000],['boar'],['sealGuard'],['minecart']])test(`연참의 실제 세 칼은 1 · 1 · 1.8로 들린다: ${kind}${shield?' 보호막':''}`,()=>{
  const {hits,swings}=strokes(kind,shield);
  if(shield)assert.ok(hits.every(h=>h.signal.material==='guard'));
  assert.equal(hits.length,3);assert.equal(swings.length,3);
  const [a,b,c]=hits.map(h=>h.gain);
  assert.ok(Math.abs(b/a-1)<1e-9&&Math.abs(c/a-1.8)<1e-9,`${kind} ${a} ${b} ${c}`);
  // The last one is also the lowest and the longest, and never under its own wind.
  assert.ok(hits[2].rate<hits[0].rate&&hits[2].tail>hits[0].tail);
  hits.forEach((h,i)=>assert.ok(swings[i].gain<h.gain,`${kind} ${i} ${swings[i].gain} ${h.gain}`));
});
