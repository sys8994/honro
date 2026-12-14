import test from 'node:test';
import assert from 'node:assert/strict';
import {sodanToolArt,sodanToolState} from '../src/sodan-tool-vfx.mjs';
import {firstPersonHold} from '../src/first-person-hold.mjs';

const skills=['O01','O02','O03','O04','O05','O06','O07','O08','O09','O10','O11','O12','O13','O14','O15','O16','O99'];

test('every Sodan art has a tool charge motion on the tool its cast clip holds',()=>{
  const tools={Spirit:['palm'],Summon:['palm'],Curse:['paper'],BellRite:['bell'],Ward:['ward']};
  const geometry={sockets:{casts:Object.fromEntries(['Spirit','Summon','Curse','BellRite','Ward'].map(clip=>[clip,{clip,socket:'x'}]))}};
  for(const id of skills){
    const art=sodanToolArt(id);
    assert.ok(art,id);
    const hold=firstPersonHold('sodan',geometry,id);
    assert.ok(tools[hold.family].includes(art.tool),`${id}: ${hold.family} holds ${art.tool}`);
  }
  assert.equal(sodanToolArt('LO06'),sodanToolArt('O06'));
  // each talisman carries its own script
  assert.equal(new Set(['O06','O07','O08','O09','O10'].map(id=>sodanToolArt(id).script)).size,5);
});

test('aim shows the ready tool, charge passes power, the cast clip plays the release',()=>{
  const ready=sodanToolState({skill:'O01',aiming:true,charging:false,power:null,clip:'SpiritDraw',phase:.5});
  assert.equal(ready.power,null);assert.equal(ready.release,null);
  const charge=sodanToolState({skill:'O01',aiming:true,charging:true,power:.6,clip:'SpiritDraw',phase:.5});
  assert.equal(charge.power,.6);
  const release=sodanToolState({skill:'O01',aiming:false,charging:false,power:null,clip:'Spirit',phase:.31});
  assert.equal(release.power,1);assert.ok(release.release>0&&release.release<1);
  assert.equal(sodanToolState({skill:'O01',aiming:false,charging:false,power:null,clip:'Idle',phase:0}),null);
  assert.equal(sodanToolState({skill:'A01',aiming:true,charging:true,power:1,clip:'Draw',phase:0}),null);
});
