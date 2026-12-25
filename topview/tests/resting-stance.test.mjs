import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {ActorMotion} from '../src/character-motion.mjs';
import {stanceClip} from '../src/resting-stance.mjs';
import {actorIdentity} from '../src/actor-geometry.mjs';
import {actorPhysicalProfile} from '../src/hpx-parameters.mjs';
import {modelKind} from '../src/world3d-actors.mjs';

const manifest=JSON.parse(await readFile(new URL('../assets/characters3d/manifest.json',import.meta.url)));
const projection={forward:(x,y)=>({x,y})};
const people=['resident-11','seokgong','gilchan','okbun','mansu','child','nosung','jeja','yuheon','ungaek'];

test('a stance holds until its owner walks, and the story may set another',()=>{
  const actor=new ActorMotion(manifest),u={id:'npc-seokgong',tvStance:'Hammer',hp:9,maxHp:9};
  const read=(time,extra={})=>actor.creature(Object.assign(u,extra),'npc_seokgong',projection,time,'other',null,null);
  assert.equal(read(1).clip,'Hammer');
  const {phase}=read(1.4);assert.ok(phase>=0&&phase<1);
  assert.equal(read(2,{hurt:1}).clip,'Hammer','a seated body has no standing flinch');
  assert.equal(read(3,{hurt:0,moving:true,walkPhase:1}).clip,'Walk');
  assert.equal(read(4,{moving:false}).clip,'Idle');
  assert.equal(read(5,{tvStance:'Kneel'}).clip,'Kneel');
  assert.equal(read(6,{dead:true,hp:0}).clip,'Death');
});

test('a model without the clip stands; a seated speaker stays seated',()=>{
  assert.equal(stanceClip({tvStance:'Sit'},manifest.village_woman.clips),null);
  assert.equal(stanceClip({tvStance:'Dance'},{Dance:1}),null);
  const {clips}=manifest.npc_seokgong;
  assert.equal(stanceClip({tvStance:'Sit'},clips,true),'SitTalk');
  assert.equal(stanceClip({tvStance:'Hammer'},clips,true),null);
});

test('the people of act 2 are drawn as themselves and carry the stances of their trade',()=>{
  const all=people.map(id=>'npc-'+id).concat('cave-resident-1','cave-resident-2','cave-resident-3');
  const kinds=all.map(id=>actorIdentity({id},14).model);
  assert.equal(new Set(kinds).size,all.length);
  for(const [i,kind] of kinds.entries()){
    const {clips,npc}=manifest[kind];
    assert.ok(npc,kind);
    for(const name of ['Idle','Walk','Talk','Hurt','Death','Sit','Kneel'])assert.ok(clips[name]>0,`${kind}/${name}`);
    assert.ok(actorPhysicalProfile({id:all[i],h:96,r:20}).mass>0);
  }
  for(const [clip,owners] of [['Hammer',['seokgong','gilchan']],['Weep',['okbun','mansu']],['Bow',['nosung','jeja']]])
    for(const id of owners)assert.ok(manifest['npc_'+id].clips[clip]>0,`${id}/${clip}`);
  for(const name of ['Prepare','Attack','Recover'])assert.ok(manifest.npc_yuheon.clips[name]>0);
  assert.equal(actorIdentity({id:'act2-keeper',honroType:'keeper'},18).model,'npc_yuheon');
  assert.equal(modelKind({id:'npc-child'},{honroStage:14}),'npc_child');
  assert.equal(modelKind({id:'npc-child'},{honroStage:20}),'npc_child_shod');
});
