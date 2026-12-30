import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readdirSync} from 'node:fs';
import {buildCore} from '../../game/engine/build.mjs';
import {lacking,novice,openChoices,take} from '../src/first-skills.mjs';
import {LINES,lineFor,remark} from '../src/gimmicks/voice.mjs';
import placed from '../editable/cte/gimmicks.json' with {type:'json'};
const C=vm.runInThisContext((await buildCore({topview:true}))+'\nHONRO_CORE;');

test('a new hero is offered skills once, learns the picked ones and sets out with them ready',()=>{
  const profile=C.defaults(),cls='archer',hero=profile.heroes[cls];
  assert.ok(novice(C,profile,cls));
  assert.deepEqual(lacking(C,profile,[cls]),[cls]);
  const choices=openChoices(C,hero,cls),points=C.pointsLeft(hero,cls);
  assert.ok(choices.length>=points&&points>0);
  const picked=choices.filter(id=>!C.SKILLS[id].passive).slice(0,points);
  assert.deepEqual(take(C,profile,cls,picked),picked);
  assert.equal(C.pointsLeft(hero,cls),0);
  for(const id of picked)assert.ok(profile.loadouts[cls].includes(id));
  assert.ok(!novice(C,profile,cls));
  assert.equal(take(C,profile,cls,choices).length,0,'no points left to spend');
});

const site=(asset,x,y,extra={})=>({id:asset,asset,x,y,z:0,reach:4,...extra});
const scene=(sites,foes=[],learnt=[])=>({world:{gimmicks:{sites:new Map(sites.map(s=>[s.id,s]))},support:()=>({z:0})},
  b:{},eye:{x:0,y:0,z:1.5},foes,learnt:id=>learnt.includes(id),sees:()=>true});
test('each law is explained when it is first seen, and never again',()=>{
  const near=site('trap-load',8,0),far=site('trap-bell',60,0);
  assert.equal(remark(scene([near,far])).lesson,'trap-load');
  assert.equal(remark(scene([near,far],[],['trap-load'])).lesson,'cloth');
  assert.equal(remark(scene([near,far],[],['trap-load','cloth'])),null);
  assert.equal(remark({...scene([near]),sees:()=>false}),null);
});
test('foes gathered under a load are pointed out once a battle, a broken one never',()=>{
  const known=['trap-load','cloth','edge'],foes=[{x:8,y:1,z:0},{x:9,y:0,z:0}],now=scene([site('trap-load',8,0)],foes,known);
  assert.equal(remark(now).gathered,true);
  assert.equal(remark({...now,b:{honroState:{fieldVoice:{gathered:true}}}}),null);
  assert.equal(remark({...now,b:{sceneryDamage:[{id:'trap-load'}]}}),null);
});
test('a foe with nothing behind it is remarked on',()=>{
  const s=scene([],[{x:8,y:0,z:0}]);s.world.support=x=>x>8.5?null:{z:0};
  assert.equal(remark(s).lesson,'edge');
});
test('every kind placed on a map has its own words, alone and in company',()=>{
  const kinds=new Set(Object.values(placed).flat().map(t=>t.asset));
  for(const kind of kinds){
    assert.ok(LINES.alone[kind],kind);
    for(const gathered of [false,true])assert.ok(lineFor({kind,gathered},['설오','담허','휘겸','소단']),kind);
    assert.equal(lineFor({kind},['설오'])[0],'설오');
  }
});
test('every chapter with a fight has something one shot can let go',()=>{
  const maps=readdirSync(new URL('../editable/cte',import.meta.url)).flatMap(name=>/^(act\d-\d\d)/.exec(name)?.[1]??[]);
  assert.ok(new Set(maps).size>=39);
  // The one chapter without foes.
  assert.deepEqual([...new Set(maps)].filter(id=>!placed[id]?.length).sort(),['act2-09']);
});
