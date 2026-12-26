import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {test} from 'node:test';
import {supplyNames} from '../src/campaign-field.mjs';
import {checkBehaviors} from '../src/monster-behavior.mjs';

const read=async(file,unpack=x=>x)=>JSON.parse(unpack(await readFile(new URL(file,import.meta.url))));
const words=(await read('../../shared/data/narrative-current.json')).scenes;

test('what can be looked at on the way has words, and what can be drunk from has a name',async()=>{
  for(let stage=2;stage<=10;stage++){
    const {campaign}=await read(`../data/cte-act1-${String(stage).padStart(2,'0')}-world3d.json.gz`,gunzipSync);
    for(const id of Object.keys(campaign.manifest.anchors)){
      if(id.startsWith('trace-'))assert.ok(words[`${stage}.${id}`]?.rows?.length??words[`${stage}.${id}`]?.length,`${stage}장 ${id}`);
      if(id.startsWith('supply-'))assert.ok(supplyNames[id.split('-')[1]],`${stage}장 ${id}`);
    }
  }
});

test('a companion may be given a post, a passer-by may not',()=>{
  const manifest={anchors:{gate:[4,4]},actorSites:{'npc-hwigyeom':{kind:'npc',site:[2,2]}}},bad=[];
  const report=(id,why)=>bad.push([id,why]);
  checkBehaviors({...manifest,behaviors:{'npc-hwigyeom':{mission:'defend',anchor:'gate',radius:9}}},report);
  assert.deepEqual(bad,[]);
  checkBehaviors({...manifest,behaviors:{'npc-hwigyeom':{mission:'hunt'}}},report);
  assert.equal(bad[0]?.[0],'npc-hwigyeom');
});
