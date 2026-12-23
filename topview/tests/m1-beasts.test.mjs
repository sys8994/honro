import assert from 'node:assert/strict';
import {readFile,stat} from 'node:fs/promises';
import test from 'node:test';
import {actorPhysicalProfile} from '../src/hpx-parameters.mjs';
import {actorGeometry,actorVisualScale} from '../src/actor-geometry.mjs';
import {createMap} from '../editor/terrain-edit.mjs';
import {map3SpawnActions,siteBody} from '../src/campaign-field.mjs';
import {cteCampaignMap} from '../src/cte/campaign-placement.mjs';
import {buildCtePacket} from '../src/cte/map.mjs';
import {beastFiles,beastManifest,beastModel,beastSpecies,isLord} from '../src/rebirth/m1/bestiary.mjs';
import {MeshoptDecoder} from '../characters/world-api.mjs';
import {battleModels,modelKind} from '../src/world3d-actors.mjs';

const root=new URL('../',import.meta.url);
async function glb(file){
  const bytes=await readFile(new URL(file,root)),end=20+bytes.readUInt32LE(12);
  const json=JSON.parse(bytes.subarray(20,end));
  return {...json,json,bin:bytes.subarray(end+8)};
}
function times({json,bin},index){
  const {bufferView,byteOffset=0,count}=json.accessors[index],view=json.bufferViews[bufferView],packed=view.extensions?.EXT_meshopt_compression;
  let bytes;
  if(packed){
    bytes=new Uint8Array(packed.count*packed.byteStride);
    MeshoptDecoder.decodeGltfBuffer(bytes,packed.count,packed.byteStride,bin.subarray(packed.byteOffset??0,(packed.byteOffset??0)+packed.byteLength),packed.mode,packed.filter);
  }else bytes=bin.slice(view.byteOffset??0,(view.byteOffset??0)+view.byteLength);
  const stride=packed?.byteStride??view.byteStride??4,data=new DataView(bytes.buffer,bytes.byteOffset);
  return Array.from({length:count},(_,i)=>data.getFloat32(byteOffset+i*stride,true));
}
const triangles=(g,names)=>g.meshes.filter(m=>names.includes(m.name)).flatMap(m=>m.primitives)
  .reduce((n,p)=>n+g.accessors[p.indices].count/3,0);

test('the rebuilt beasts keep the shipped skeletons and clips, and stay inside the mobile budget',async()=>{
  const catalog=JSON.parse(await readFile(new URL('assets/characters3d/manifest.json',root)));
  let bytes=0;await MeshoptDecoder.ready;
  for(const [kind,file] of Object.entries(beastFiles)){
    const next=await glb('assets/rebirth/characters/'+file),old=await glb(`assets/characters3d/${beastSpecies(kind)}.glb`);
    const bones=g=>g.skins[0].joints.map(j=>g.nodes[j]).map(({name,translation=[0,0,0],rotation=[0,0,0,1],scale=[1,1,1]})=>({name,translation,rotation,scale}));
    const named=rows=>rows.map(r=>r.name);
    assert.deepEqual(named(bones(next)),named(bones(old)),kind);
    for(const [i,bone] of bones(next).entries())for(const part of ['translation','rotation','scale'])
      bones(old)[i][part].forEach((value,k)=>assert.ok(Math.abs(bone[part][k]-value)<1e-5,`${kind}/${bone.name}`));
    assert.deepEqual(named(next.animations).sort(),named(old.animations).sort(),kind);
    for(const clip of next.animations){
      const length=Math.max(...clip.samplers.map(s=>times(next,s.input).at(-1)));
      assert.ok(Math.abs(length-catalog[beastSpecies(kind)].clips[clip.name])<1e-4,`${kind}/${clip.name}`);
    }
    assert.ok(triangles(next,['coat_lod0','fur_lod0','eyes','hang'])<=25000,kind+' near');
    assert.ok(triangles(next,['coat_lod1','fur_lod1','eyes','hang'])<=5000,kind+' far');
    bytes+=(await stat(new URL('assets/rebirth/characters/'+file,root))).size;
  }
  assert.ok(bytes<9e6,'download '+bytes);
});

test('only the first stage has a lord, and it is a stag to everything but the eye',()=>{
  const lord={id:'foe-lord',honroType:'stag'};
  for(const unit of [lord,{id:'eco-foe-lord'},{id:'event-41',honroContributionId:'wave:crest/foe-lord:0'}])assert.ok(isLord(unit));
  for(const unit of [{id:'foe-lordly'},{id:'foe-1'},{id:'event-41',honroContributionId:'wave:crest/foe-2:0'},{}])assert.ok(!isLord(unit));
  assert.equal(modelKind(lord,{honroStage:1}),'stag_lord');
  assert.equal(modelKind(lord,{honroStage:2}),'stag');
  assert.equal(beastModel(lord,'boar',1),'boar');
  assert.equal(actorGeometry(lord,1),actorGeometry({id:'foe-1',honroType:'stag'},1));
  // Without its own file or manifest row it is drawn by the shipped stag.
  const manifest={stag:{clips:{Idle:1}}};beastManifest(manifest);
  assert.deepEqual(manifest.stag_lord,manifest.stag);
});

test('an authored name and size reach the placed beast, its body and its mass',async()=>{
  const manifest=JSON.parse(await readFile(new URL('editable/cte/act1-01/campaign.json',root)));
  const stag=manifest.actorSites['foe-1'];
  manifest.actorSites['foe-lord']={...stag,kind:'stag',elite:true,name:'산군 사슴',scale:1.35};
  manifest.spawnSites['cart-wave/foe-lord']={...stag,role:'cart-wave',kind:'stag',level:3,name:'산군 사슴',scale:1.35};
  assert.ok(battleModels({campaign:{manifest,stage:1}},['archer']).includes('stag_lord'));
  const source=createMap({id:manifest.mapId,width:100,height:110,cellMeters:1}),[ox,oy]=[-45,-55];
  source.grid.origin=[ox,oy];source.playBounds=[ox,oy,ox+100,oy+110];
  source.campaign={stage:1};
  const map=cteCampaignMap(buildCtePacket(source),manifest);
  const {name,scale,elite}=map.actorSites['foe-lord'];
  assert.deepEqual({name,scale,elite},{name:'산군 사슴',scale:1.35,elite:true});
  assert.ok(!('scale' in map.actorSites['foe-1']));
  const [spawn]=map3SpawnActions({map,cell:40},'cart-wave').filter(a=>a.contributionSource==='cart-wave/foe-lord');
  assert.deepEqual(spawn.actor,{name:'산군 사슴',tvCteActorScale:1.35});
  assert.ok(map3SpawnActions({map,cell:40},'cart-wave').some(a=>!('actor' in a)));
  const plain={id:'foe-1',honroType:'stag',h:48,r:24},big={...plain,id:'foe-lord',...siteBody({scale:1.35})};
  assert.equal(actorVisualScale(big,1),1.35);
  const ratio=actorPhysicalProfile(big,{stage:1}).mass/actorPhysicalProfile(plain,{stage:1}).mass;
  assert.ok(Math.abs(ratio-1.35**2.2)<1e-9);
  manifest.actorSites['foe-lord'].scale=3;
  assert.throws(()=>cteCampaignMap(buildCtePacket(source),manifest),/배율/);
});
