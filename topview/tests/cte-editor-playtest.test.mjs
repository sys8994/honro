import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {CTE_ACTORS} from '../src/cte/editor-actors.mjs';
import {loadCteEditorField} from '../src/cte/editor-playtest.mjs';
import {compileFile,labSource} from '../tools/cte-map-cli.mjs';

const source=JSON.parse(readFileSync(labSource,'utf8'));
const catalog=JSON.parse(readFileSync(new URL('../editable/terrain/doodads.json',import.meta.url),'utf8'));

const openAuthoredMap=map=>loadCteEditorField(catalog,JSON.stringify(map));

test('the editor playtest adopts the strict CTE packet and resolves legacy Lab actors',async ()=>{
  const packet=await openAuthoredMap(source);
  const built=await compileFile(labSource);
  assert.equal(packet.elevationRevision,built.elevationRevision);
  assert.deepEqual(packet.placements,built.placements);
  const player=packet.editorActors.find(row=>row.team==='player');
  assert.equal(player.anchor.id,'p-archer');
  assert.equal(player.actor,CTE_ACTORS.seolo);
  const crow=packet.editorActors.find(row=>row.anchor.id==='air-2');
  assert.equal(crow.actor,CTE_ACTORS.crow);
  assert.equal(crow.anchor.z,4.5);
});

test('authored terrain still requires a playable hero for a native test',async ()=>{
  const map=structuredClone(source);
  map.mapId='empty-test';
  map.entities=[];
  await assert.rejects(openAuthoredMap(map),/아군을 한 기 이상/);
});

test('an authored ground actor must stand on its specified support surface',async ()=>{
  const map=structuredClone(source);
  const row=map.entities.find(row=>row.id==='p-archer');
  row.asset='seolo';
  row.surfaceId='unknown-support';
  await assert.rejects(openAuthoredMap(map),/invalid support unknown-support/);
});

test('F5 checks the same Extension sockets as the campaign compiler',async()=>{
  const read=(name)=>JSON.parse(readFileSync(new URL('../editable/cte/act1-02/'+name,import.meta.url),'utf8'));
  const map=read('final.hmap.json'),manifest=read('campaign.json');
  const load=s=>loadCteEditorField(catalog,JSON.stringify(map),id=>{
    assert.equal(id,2);
    return Promise.resolve(s);
  });
  const packet=await load(manifest);
  assert.equal(packet.elevationRevision,'cte1-3bdfbc25b10b1903');
  const broken=structuredClone(manifest);
  broken.rest.departure.route.pop();
  await assert.rejects(load(broken),/Invalid rest departure route/);
});
