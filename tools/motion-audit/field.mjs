import {spatialEngine} from '../../topview/src/engine.mjs';
import {withWorldCombat} from '../../topview/src/world3d-combat.mjs';
import {buildWorldCollision} from '../../topview/src/world3d-collision.mjs';

// Flat HPX field shared by the shipping-rig audit and the browser replay.
export function motionField(C,kind,skillId,{x=0,y=0,cover}={}){
  const floor={id:'ground',surfaceId:'ground',kind:'ground',material:'grass',level:0,landable:true,
    points:[-90,-90,0,90,-90,0,-90,90,0,-90,90,0,90,-90,0,90,90,0]};
  const collision=buildWorldCollision({bounds:[-90,-90,90,90],collision:{version:1,surfaces:cover?[floor,cover]:[floor]}});
  const scale=112.5,world={collision,scale,step:1/30,support:collision.support,cte:true,
    toWorld:(x,y)=>({x:x/scale,y:y/scale,z:0}),toLegacy:p=>({x:p.x*scale,y:p.y*scale})};
  world.wrapEngine=(Base,core,terrain)=>withWorldCombat(Base,core,terrain,world);
  // Ground summons now ask for a path during the cast replay. This
  // fixture is a flat field. HPX still tests the actual step for contacts.
  const Engine=spatialEngine(C,{legal:()=>true,nearest:()=>null,route:(_from,to)=>[to]},{},world);
  const skill=C.SKILLS[skillId],b=C.createBattle(1,C.defaults(),'practice');
  const hero=C.makeUnit(skill.cls,0,x*scale,y*scale,{id:'hero',partyKind:kind,loadout:[skillId],ranks:{[skillId]:1},
    focus:1000,maxFocus:1000,critChance:0});
  const target=C.makeUnit('mage',1,7*scale,0,{id:'target',hp:1e6,maxHp:1e6,armor:0,awake:true});
  hero.y+=hero.h*.5;target.y=target.h*.5;
  Object.assign(b,{honroTopview:true,active:hero.id,side:0,phase:'aim',units:[hero,target],projectiles:[],
    zones:[],stakes:[],fields:[],drafts:[],wind:0,physics:C.makePhysics()});
  const events=[],e=new Engine(b,ev=>events.push(ev));
  e.random=()=>.99;
  const owner=e.unit('hero');
  return {e,b,owner,events,scale,skill};
}
