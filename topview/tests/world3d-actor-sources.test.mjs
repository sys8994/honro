import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {GLTFLoader,THREE} from '../characters/world-api.mjs';
import {battleModels,loadWorldActors,savedModels} from '../src/world3d-actors.mjs';

const json=async file=>JSON.parse(await readFile(new URL(file,import.meta.url)));
test('battle preload resolves authored guests, waves and training separately',async()=>{
  const catalog=await json('../assets/characters3d/manifest.json');
  for(let stage=1;stage<=10;stage++){
    const manifest=await json('../editable/cte/act1-'+String(stage).padStart(2,'0')+'/campaign.json');
    const list=battleModels({campaign:{manifest,stage}});
    for(const kind of list)assert.ok(catalog[kind],kind);
    if(stage===1){
      const first=battleModels({campaign:{manifest,stage}},['archer']);
      assert.ok(first.includes('woodcutter')&&first.includes('stag')&&first.includes('seolo'));
      assert.ok(!first.includes('sodan')&&!first.includes('summon_host'));
    }
    if(stage===2){
      const cold=battleModels({campaign:{manifest,stage}},['archer']);
      for(const kind of ['woodcutter','yeonsil','baeksan','damheo'])assert.ok(cold.includes(kind),kind);
    }
    if([5,8,10].includes(stage))assert.ok(list.includes('binding'));
    if(stage===3)assert.ok(list.includes('ferry_warden')&&list.includes('bat'));
    if(stage===5)assert.ok(list.includes('binding_wood')&&list.includes('shade'));
  }
  const practice=battleModels({campaign:{mode:'practice',stage:1}});
  for(const kind of ['summon_host','shade','warden','lantern','sodan'])assert.ok(practice.includes(kind));
  assert.deepEqual(battleModels({editorActors:[{actor:{model:'crow'}}]}),['crow']);
});

test('one source per manifest and finish, independent actor state, retry after rejected decode',async t=>{
  const root=new URL('https://fixture.invalid/rpo/');
  let manifests=0,requests=0;
  t.mock.method(globalThis,'fetch',async()=>{
    manifests++;
    return Response.json({hound:{glbSha256:'0123456789abcdef',clips:{Idle:1}}});
  });
  t.mock.method(GLTFLoader.prototype,'loadAsync',async url=>{
    assert.ok(url.endsWith('hound.glb?v=0123456789ab'));
    if(!requests++)throw Error('retry');
    const scene=new THREE.Group(),texture=new THREE.Texture({width:8,height:8});
    const mesh=new THREE.SkinnedMesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial({normalMap:texture}));
    const bone=new THREE.Bone();
    mesh.add(bone);mesh.bind(new THREE.Skeleton([bone]));scene.add(mesh);
    return {scene,animations:[new THREE.AnimationClip('Idle',1,[])]};
  });
  const load=()=>loadWorldActors(root,null,['hound']);
  await assert.rejects(load(),/retry/);
  const [a,b]=await Promise.all([load(),load()]);
  assert.equal(manifests,1);assert.equal(requests,2);
  const first=a.create(new THREE.Group(),{},{}),second=b.create(new THREE.Group(),{},{});
  const x=first.createEntry({id:'x'},'hound'),y=second.createEntry({id:'y'},'hound');
  const p=x.meshes[0].part,q=y.meshes[0].part;
  assert.equal(x.model,y.model);assert.equal(p.geometry,q.geometry);
  assert.equal(p.material.normalMap.format,THREE.RGBFormat);
  assert.notEqual(p.skeleton,q.skeleton);
  p.skeleton.bones[0].position.x=4;assert.equal(q.skeleton.bones[0].position.x,0);
  first.setFeedback(x,'spirit');second.setFeedback(y,'spirit');
  assert.notEqual(p.material,q.material);
  first.dispose();assert.ok(y.root.parent);second.dispose();
  assert.notEqual(await loadWorldActors(root,{finish:true},[]),a);
});

test('saved and editor-only actors bring hidden cast and subsequent summons',()=>{
  const saved=savedModels({honroStage:2,units:[{id:'p-occultist'},{id:'p0',cls:'occultist'}],
    honroStaging:{hidden:{guest:{id:'ally-bokman'},spawn:{summonKind:'host'}}}});
  assert.equal(new Set(saved).size,saved.length);
  assert.ok(saved.includes('woodcutter'));
  const editor=battleModels({editorActors:[{actor:{model:'sodan'}}]});
  for(const list of [saved,editor])for(const kind of ['sodan','summon_host','summon_eater'])assert.ok(list.includes(kind));
});

test('a late load rejection backs off, retries once and ignores stale completion',async t=>{
  t.mock.method(globalThis,'fetch',async()=>Response.json({}));
  t.mock.method(console,'warn',()=>{});
  let now=0;
  t.mock.method(performance,'now',()=>now);
  const lib=await loadWorldActors(new URL('https://fixture.invalid/late/'),null,[]);
  const actors=lib.create(new THREE.Group(),{},{});
  const requests=[];
  actors.load=()=>new Promise((resolve,reject)=>requests.push({resolve,reject}));
  const request=()=>actors.requestMissing('hound');
  request();request();
  requests[0].reject(Error('decode'));await Promise.resolve();
  request();assert.equal(requests.length,1);
  now=3001;request();request();assert.equal(requests.length,2);
  actors.dispose();assert.equal(actors.pending.size,0);
  request();requests[1].resolve();await Promise.resolve();
  assert.ok(actors.pending.has('hound'));
  requests[2].resolve();await Promise.resolve();
  assert.equal(actors.pending.size,0);
  actors.dispose();
});
