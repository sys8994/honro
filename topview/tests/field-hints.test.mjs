import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readdirSync} from 'node:fs';
import {buildCore} from '../../game/engine/build.mjs';
import {lacking,openChoices} from '../src/first-skills.mjs';
import {LINES,lineFor,remark} from '../src/gimmicks/voice.mjs';
import placed from '../editable/cte/gimmicks.json' with {type:'json'};
const C=vm.runInThisContext((await buildCore({topview:true}))+'\nHONRO_CORE;');

test('an empty place on the belt is pointed out while something could fill it',()=>{
  const profile=C.defaults(),cls='archer',hero=profile.heroes[cls];
  assert.deepEqual(lacking(C,profile,[cls]),[cls]);
  const first=openChoices(C,hero,cls).find(id=>!C.SKILLS[id].passive);
  assert.ok(first);
  profile.loadouts[cls]=[profile.loadouts[cls][0],...C.TALENTS.filter(t=>t.cls===cls&&!C.SKILLS[t.id].passive).slice(0,3).map(t=>t.id)];
  assert.deepEqual(lacking(C,profile,[cls]),[]);
});

const site=(asset,x,y,extra={})=>({id:asset,asset,x,y,z:0,reach:4,...extra});
const scene=(sites,foes=[],learnt=[])=>({world:{gimmicks:{sites:new Map(sites.map(s=>[s.id,s]))},support:()=>({z:0})},
  b:{},eye:{x:0,y:0,z:1.5},foes,learnt:id=>learnt.includes(id),sees:()=>true});
test('each law is explained when it is first seen, and never again',()=>{
  const near=site('trap-load',8,0),far=site('trap-bell',60,0);
  assert.equal(remark(scene([near,far])).lesson,'trap-load');
  assert.equal(remark(scene([near,far],[],['trap-load'])),null);
  assert.equal(remark({...scene([near]),sees:()=>false}),null);
});
test('foes gathered under a load are pointed out once a battle, a broken one never',()=>{
  const known=['trap-load','edge'],foes=[{x:8,y:1,z:0},{x:9,y:0,z:0}],now=scene([site('trap-load',8,0)],foes,known);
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
  // The two chapters without foes.
  assert.deepEqual([...new Set(maps)].filter(id=>!placed[id]?.length).sort(),['act2-06','act2-09']);
});
test('a habit of the fight is spoken when it would have helped, and once',()=>{
  const foes=[{x:4,y:0,z:0},{x:5,y:2,z:0},{x:3,y:-3,z:0}];
  assert.equal(remark(scene([],foes,['edge'])).kind,'crowd');
  assert.equal(remark({...scene([],foes.slice(0,1),['edge']),hurt:true}).kind,'worn');
  assert.equal(remark({...scene([],foes.slice(0,1),['edge']),bare:true}).kind,'bare');
  assert.equal(remark({...scene([],[{x:12,y:0,z:0}],['edge']),sees:()=>false}).kind,'over');
  assert.equal(remark(scene([],foes,['edge','crowd'])),null);
  assert.equal(remark(scene([],foes.map(f=>({...f,awake:false})),['edge'])),null);
  assert.ok(lineFor({kind:'bare'},['설오','담허','휘겸']));
  for(const kind of ['crowd','worn','bare','over'])assert.ok(lineFor({kind},['설오'])?.[1]);
});
