// Whoever leads a fight never throws a whole round away: not to a poke, not to
// a step aside, and not to a hold it has no way to use.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {at,enemyTurn,field} from './enemy-field-fixture.mjs';

for(const [kind,own] of [['keeper',{}],['taerok',{}],['lampKeeper',{}],['netGhost',{elite:true}],['stag',{elite:true}]])
  for(const way of ['stand','poke','step'])test(`${kind} · ${way}`,()=>{
    const q=field([[kind,10,12,18]],{heroes:[['archer',14,12]]}),{b,e,hero,foe}=q;
    Object.assign(foe,own);b.honroMonsterReworkRevision=1;b.tvCteCampaign=true;q.map.actorSites={};
    hero.hp=hero.maxHp=1e5;foe.hp=foe.maxHp=2500;
    let idle=0;
    for(let r=1;r<=7;r++){
      const lost=enemyTurn(q,r)[hero.id];
      idle=lost>0?0:idle+1;
      assert.ok(idle<2,`round ${r}: ${foe.intent}`);
      const z=at(q,foe),a=r*2.4;
      if(way==='poke')e.hurt(foe,90,hero.id,true);
      if(way==='step')e.worldBodies.place(hero,{x:Math.min(26,Math.max(3,z.x+4*Math.cos(a))),y:Math.min(22,Math.max(3,z.y+4*Math.sin(a))),z:0},true);
    }
  });
