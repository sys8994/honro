import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {test} from 'node:test';

const text=path=>readFile(new URL(path,import.meta.url),'utf8');

test('every chapter packet carries the revision the runtime expects',async()=>{
  const {campaignRevisions}=JSON.parse(await text('../generated/native.json'));
  assert.equal(Object.keys(campaignRevisions).length,10);
  for(const [stage,rev] of Object.entries(campaignRevisions)){
    const packet=JSON.parse(gunzipSync(await readFile(new URL(`../data/cte-act1-${stage.padStart(2,'0')}-world3d.json.gz`,import.meta.url))));
    assert.deepEqual({mapId:packet.cte.mapId,elevationRevision:packet.elevationRevision,bindingRevision:packet.campaign.bindingRevision},rev,`stage ${stage}`);
  }
});

// The method is read from the shipped source: what matters is which battle may take the lamp turn back.
test('a lamp turn is offered only to the battle that lit it',async()=>{
  const source=await text('../../shared/runtime/main.js'),body=source.match(/\n {8}lampTurn\(\)\{([\s\S]*?)\n {8}\}/)?.[1];
  assert.ok(body);
  const offer=new Function(body),lamp={rank:2,battle:{session:'a'}};
  const app={profile:{honroLamp:lamp},engine:{b:{session:'a'}},training:false,customMap:null};
  assert.equal(offer.call(app),lamp);
  for(const other of [{engine:null},{engine:{b:{session:'b'}}},{training:true},{customMap:{}},{profile:{}}])assert.equal(offer.call({...app,...other}),null);
});
