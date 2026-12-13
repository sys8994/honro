import {spatialEngine} from '../../topview/src/engine.mjs';
import {withWorldCombat} from '../../topview/src/world3d-combat.mjs';
import {buildWorldCollision} from '../../topview/src/world3d-collision.mjs';

// Deterministic close contact, hard cover, and a low, unobstructed shot.
// No App, saves or substitutions for the projectile / HPX simulation.
export function* probes(C){
  const scale=C.COMBAT_UNITS_PER_METER;
  const floor={id:'ground',surfaceId:'ground',kind:'ground',material:'grass',landable:true,
    points:[-90,-90,0,90,-90,0,-90,90,0,-90,90,0,90,-90,0,90,90,0]};
  const wall={id:'wall',surfaceId:'wall',kind:'rock',material:'rock',landable:false,
    points:[8,-20,0,8,20,0,8,-20,8,8,-20,8,8,20,0,8,20,8]};
  for(const [kind,d,pitch] of [['wall',18,0],['body',4,0],['ground',15,-26],['arc',7,36],['low',3,-7]]){
    const collision=buildWorldCollision({bounds:[-90,-90,90,90],
      collision:{version:1,surfaces:kind==='wall'?[floor,wall]:[floor]}});
    const world={collision,scale,step:1/30,support:collision.support,
      toWorld:(x,y)=>({x:x/scale,y:y/scale,z:0}),toLegacy:p=>({x:p.x*scale,y:p.y*scale})};
    world.wrapEngine=(Base,core,terrain)=>withWorldCombat(Base,core,terrain,world);
    const Engine=spatialEngine(C,{legal:()=>true,nearest:()=>null},{},world);
    for(const [id,p] of Object.entries(C.PLAYER_SKILL_AUDIO)){
      if(!p.events.flight&&id!=='M14')continue;
      const b=C.createBattle(1,C.defaults(),'practice'),cls=C.SKILLS[id].cls;
      const hero=C.makeUnit(cls,0,0,0,{id:'p-'+cls,loadout:[id],ranks:{[id]:6},focus:10000,maxFocus:10000,critChance:0});
      const units=[hero,...[0,1].map(i=>C.makeUnit('knight',1,(d+i*1.6)*scale,0,
        {id:'target'+i,honroVariant:'human',hp:2000,maxHp:2000,armor:0,awake:true}))];
      for(const u of units)u.y=u.h*.5;
      Object.assign(b,{honroTopview:true,active:hero.id,side:0,phase:'aim',units,
        projectiles:[],zones:[],stakes:[],fields:[],drafts:[],wind:0,physics:C.makePhysics()});
      let tick=0;
      const events=[],engine=new Engine(b,ev=>{if(ev.skillAudio)events.push([tick,ev.skillAudio]);});
      if(!engine.fire(id,0,.65,false,undefined,pitch))throw Error('cannot fire '+id);
      const first=b.projectiles[0];
      if(kind==='wall'&&id==='O12'){
        // The timed lantern normally opens in air. Feed an early wall impact.
        engine.impact(first,{x:first.x,y:first.y,xyz:first.xyz,t:0,n:{x:-1,y:0},terrain:{id:'wall',mat:'rock',indestructible:true}});
      }
      if(kind==='wall'&&id==='A99'){
        // Force only the random draw. Trigger the real critical/threshold calculation.
        const foe=units[1],from=engine.actorWorld(foe);
        foe.hp=250;engine.random=()=>0;
        engine.hurt(foe,22,hero.id,true,first,{x:foe.x,y:foe.y,xyz:from});
      }
      if(kind==='body'&&id==='O02'){
        const pos=engine.aimWorld(units[1]),pt=x=>({x:x*scale,y:pos.y*scale,xyz:{...pos,x}});
        engine.phaseSweepDamage(first,pt(pos.x-1),pt(pos.x+1));
      }
      for(;tick<400&&b.projectiles.length;tick++){
        if(id==='A09'&&tick===3)engine.turnArrow({x:1200,y:700});
        for(const shot of [...b.projectiles])engine.stepProjectile(shot,1/30);
      }
      if(kind==='ground'&&id==='A07')
        engine.damageTerrain({id:'crate',mat:'wood',hp:10,x:2,y:2,w:12,h:12},20,0,hero.id,{skill:id,shot:b.shot});
      for(const u of b.units)if(u.summoned){b.round=u.summonExpires+1;engine.expireSummon(u);}
      yield {id,kind,events};
    }
  }
}
