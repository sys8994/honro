import './no-pictures.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {GLTFLoader,THREE} from '../characters/world-api.mjs';
import {fleshOf,heights,low} from '../../tools/character-pipeline/settle-death.mjs';
import {deathGroundOffset} from '../src/actor-geometry.mjs';
import {applyShadowPolicy,dynamicShadowLayer} from '../src/world3d-shadow.mjs';
import {battleModels,loadWorldActors,savedModels,modelKind} from '../src/world3d-actors.mjs';
import {beastSpecies} from '../src/rebirth/m1/bestiary.mjs';
import {folk,folkManifest} from '../src/rebirth/act1/folk.mjs';
import {lentManifest} from '../src/rebirth/act1/lent.mjs';

const json=async file=>JSON.parse(await readFile(new URL(file,import.meta.url)));
test('battle preload resolves authored guests, waves and training separately',async()=>{
  const catalog=await json('../assets/characters3d/manifest.json');
  folkManifest(catalog);lentManifest(catalog);
  for(let stage=1;stage<=10;stage++){
    const manifest=await json('../editable/cte/act1-'+String(stage).padStart(2,'0')+'/campaign.json');
    const list=battleModels({campaign:{manifest,stage}});
    for(const kind of list)assert.ok(catalog[beastSpecies(kind)],kind);
    if(stage===1){
      const first=battleModels({campaign:{manifest,stage}},['archer']);
      assert.ok(first.includes('woodcutter')&&first.includes('stag')&&first.includes('seolo'));
      assert.ok(!first.includes('sodan')&&!first.includes('summon_echo'));
    }
    if(stage===2){
      const cold=battleModels({campaign:{manifest,stage}},['archer']);
      for(const kind of ['bokman','yeonsil','baeksan','damheo'])assert.ok(cold.includes(kind),kind);
    }
    // What a rite is tied to: a whole trunk behind the fall and in the yard, small posts on the bier's road.
    if([5,8,10].includes(stage))assert.ok(list.includes(stage===8?'binding_post':'binding_wood'));
    if(stage===3)assert.ok(list.includes('ferry_warden')&&list.includes('crow'));
    if(stage===5)assert.ok(list.includes('shade'));
  }
  for(let stage=11;stage<=20;stage++){
    const path='../editable/cte/act2-'+String(stage-10).padStart(2,'0')+'/campaign.json';
    const manifest=await json(path).catch(error=>{if(error.code==='ENOENT')return null;throw error;});
    if(!manifest)continue;
    const list=battleModels({campaign:{manifest,stage}});
    for(const kind of list)assert.ok(catalog[beastSpecies(kind)],`${stage}: ${kind}`);
    for(const [id,{role,stance}] of Object.entries(manifest.actorSites))if(/^(?:npc|cave-resident)-/.test(id)){
      const model=modelKind({id,role},{honroStage:stage});
      if(stance)assert.ok(catalog[model].clips[stance],`${stage}: ${id} has no ${stance}`);
      assert.ok(list.includes(model)&&catalog[model].npc,`${stage}: ${id} is drawn as ${model}`);
    }
  }
  const practice=battleModels({campaign:{mode:'practice',stage:1}});
  for(const kind of ['summon_echo','shade','warden','lantern','sodan'])assert.ok(practice.includes(kind));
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
    honroStaging:{hidden:{guest:{id:'ally-bokman'},spawn:{summonKind:'echo'}}}});
  assert.equal(new Set(saved).size,saved.length);
  assert.ok(saved.includes('bokman'));
  const editor=battleModels({editorActors:[{actor:{model:'sodan'}}]});
  for(const list of [saved,editor])for(const kind of ['sodan','summon_echo','summon_eater'])assert.ok(list.includes(kind));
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

test('Act 1 support cast resolves at placement, reveal and reload, with only role clips',async()=>{
  const {supportArtById}=await import('../src/support-art.mjs');
  const {loadActor,manifest}=await import('../../tools/motion-audit/clips.mjs');
  const {actorIdentity}=await import('../src/actor-geometry.mjs');
  const cast=[
    [1,'npc-woodcutter','woodcutter','Walk Talk Attack Guard'],
    [2,'ally-bokman','bokman','Walk Escort Clear','woodcutter'],
    [2,'ally-baeksan','baeksan','Walk Attack Guard'],
    [2,'npc-yeonsil','yeonsil','Walk Talk Aid Clear'],
    [4,'npc-chunrye','village_healer','Walk Talk Aid'],
    [6,'ally-ropeguard','nowi','Walk Attack Guard','hwigyeom'],
    [7,'resident-1','deoksu','Walk Talk Aid','woodcutter'],
    [7,'resident-2','village_woman','Walk Talk Aid'],
    [7,'resident-3','chilbok','Walk Talk Aid','woodcutter'],
    [1,'rest-innkeeper','jumo','']
  ];
  assert.deepEqual(new Set(cast.slice(0,-1).map(row=>row[1])),new Set(Object.keys(supportArtById)));
  for(const [stage,id,kind,extra,proxy=kind] of cast){
    const packet=await json('../editable/cte/act1-0'+stage+'/campaign.json');
    // A neighbour may wear the same body in clothes of their own (rebirth/act1/folk.mjs).
    const own=packet.actorSites[id]?.body,unit={id,...(own&&{folk:own})},battle={honroStage:stage,units:[],honroStaging:{hidden:{[id]:unit}}};
    if(own)assert.equal(folk[own].from,kind);
    if(id!=='rest-innkeeper'){
      assert.equal(actorIdentity(unit,stage).model,proxy);
      assert.equal(modelKind(unit,battle),own??kind);
      assert.deepEqual(savedModels(battle),[own??kind]);
      assert.ok(battleModels({campaign:{manifest:packet,stage}},['archer']).includes(own??kind),id);
      assert.deepEqual(manifest[kind].geometry.downed.parts,manifest[proxy].geometry.downed.parts);
    }else assert.ok(packet.rest.hostLocation);
    const m=await loadActor(kind),info=manifest[kind];
    const expected=extra?['Idle','Hurt','Death',...extra.split(' ')]:['Idle'];
    assert.deepEqual([...m.clips.keys()].sort(),expected.sort(),id);
    assert.deepEqual(Object.keys(info.clips).sort(),expected,id);
    let count=0;m.scene.traverse(o=>{if(o.isSkinnedMesh&&(info.tailored||!count))count+=o.geometry.index.count;});
    assert.equal(count,info.triangles*3);
    for(const [name,clip] of m.clips)assert.ok(Math.abs(clip.duration-info.clips[name])<1e-5,name);
    const mixer=new THREE.AnimationMixer(m.scene);
    const at=name=>m.scene.getObjectByName(name).getWorldPosition(new THREE.Vector3());
    const death=m.clips.get('Death');
    if(death){
      mixer.clipAction(death).play();
      mixer.setTime(death.duration*.999);
      const v=at('head').sub(at('core')).setY(0).normalize();
      const [x,z]=info.geometry.downAxis;
      assert.ok(v.x*x+v.z*z>.999,kind+' down axis');
      // The body lies on the ground, not on what it carried.
      m.scene.position.y=deathGroundOffset({tvCteActorModel:kind},.999,stage);
      m.scene.updateMatrixWorld(true);
      const flesh=fleshOf(m.scene),floor=(part,share)=>low(heights([...flesh].filter(([name])=>part.test(name)).flatMap(([,list])=>list)),share);
      assert.ok(floor(/^(?!hem|cord)/,.02)>-.05,kind+' lies above ground');
      assert.ok(floor(/^(hips|core|chest)$/,.1)<.16,kind+' lies on the ground');
      m.scene.position.y=0;
      mixer.stopAllAction();
    }
    const walk=m.clips.get('Walk');
    if(walk){
      mixer.clipAction(walk).play();
      for(const [side,from] of [['L',0],['R',.5]]){
        mixer.setTime(from*walk.duration);
        const ankle=at('boot'+side);
        for(let i=1;i<=8;i++){
          mixer.setTime((from+i/16)*walk.duration);
          const target=at('boot'+side);
          target.z+=info.strideM*i/16;
          assert.ok(ankle.distanceTo(target)<.004,kind+' planted '+side);
        }
      }
    }
  }
  assert.equal(modelKind({id:'resident-1'},{honroStage:16}),'woodcutter');
  assert.equal(modelKind({id:'ally-ropeguard',tvCteActorModel:'stag'},{honroStage:6}),'stag');
});

test('allied actions follow new log records, respect HPX and never replay on resume',async t=>{
  const manifest=await json('../assets/characters3d/manifest.json');
  t.mock.method(globalThis,'fetch',async()=>Response.json(manifest));
  const library=await loadWorldActors(new URL('https://fixture.invalid/npc/'),null,[]);
  const actors=library.create(new THREE.Group(),{},{forward:(x,y)=>({x,y})});
  const scene={},units=['ally-bokman','ally-baeksan','npc-yeonsil','npc-damheo'].map(id=>({id,honroAlly:true}));
  const log=[{actor:'npc-yeonsil',action:'heal'}];
  const b={units,honroStage:2,honroState:{combatLog:log},hpxClock:{time:4}};
  actors.lastAllyAction=log.at(-1);
  assert.equal(actors.allySignals(scene,b,2),undefined);
  log.push(...['escort','sword-wave','heal','daoist-shot'].map((action,i)=>({action,actor:units[i].id})));
  const saved=JSON.stringify(b);
  const signals=actors.allySignals(scene,b,3);
  assert.deepEqual([...signals.values()].map(s=>s.name),['Escort','Attack','Aid']);
  const u=units[2],clips=manifest.yeonsil.clips;
  const motion=actors.signalledMotion(signals,u,clips,3,null,4.1);
  assert.equal(motion.name,'Aid');
  const hpx={ground:{},time:4.1,impulse:{at:4.02,sequence:1,before:{x:0,y:0,z:0},after:{x:1,y:0,z:0}}};
  const pose=actors.creature(u,'yeonsil',actors.projection,3,null,motion,{hpx,time:4.1});
  assert.equal(pose.clip,'Hurt');
  assert.equal(actors.signalledMotion(signals,u,clips,5,null,6),null);
  assert.ok(!actors.allySignals(scene,b,5).has(u.id));
  assert.equal(JSON.stringify(b),saved);
  for(const [action,guard,healer] of [['guard','Guard',undefined],['escort','Guard','Aid'],['clear-road','Attack','Clear']]){
    signals.clear();
    for(const unit of units.slice(1,3))log.push({actor:unit.id,action});
    actors.allySignals(scene,b,6);
    assert.equal(signals.get(units[1].id)?.name,guard);
    assert.equal(signals.get(units[2].id)?.name,healer);
  }
  actors.dispose();
});

test('summon edges are transient, removal drops picks and sleeping husks never replay',async t=>{
  const manifest=await json('../assets/characters3d/manifest.json');
  const {loadActor}=await import('../../tools/motion-audit/clips.mjs');
  t.mock.method(globalThis,'fetch',async()=>Response.json(manifest));
  const lib=await loadWorldActors(new URL('https://fixture.invalid/edges/'),null,[]);
  const group=new THREE.Group(),actors=lib.create(group,{},{forward:(x,y)=>({x,y})});
  for(const k of ['summon_lantern','ghost'])lib.models.set(k,await loadActor(k));
  const body={x:0,y:72,h:72,r:20,side:1,tvHeading:{x:0,y:1}};
  const summon={...body,id:'summon',summonKind:'lantern',summoned:true};
  const ghost={...body,id:'soul',honroType:'ghost',dead:true,hpx:{deathPose:{at:0,onGround:true}}};
  const b={units:[ghost],projectiles:[],honroStage:8,hpxClock:{time:2,tick:60}};
  const scene={},e={b,unit:id=>e.b.units.find(u=>u.id===id),actorWorld:()=>({x:0,y:0,z:0}),
    combat3d:{support:()=>({z:0})},worldBodies:{motionState:()=>({time:e.b.hpxClock.time,ground:{},sleep:true})}};
  const show=time=>{
    e.b.hpxClock={tick:Math.round(30*time),time};
    actors.update(e,1/30,false,time,scene);
  };
  show(2);
  const soul=actors.entries.get('soul');
  assert.equal(soul.feedback,'remnant');
  assert.ok(!soul.departure);
  assert.ok(soul.root.visible&&soul.meshes[0].part.material.opacity>.5);
  assert.equal(soul.meshes[0].material.opacity,1);
  // Real loaded rig: only the color layer changes, even with a remnant
  // material, a late physical attachment, and repeated offscreen updates.
  const camera=new THREE.PerspectiveCamera(45,1,.1,100);
  camera.position.set(0,3,6);camera.lookAt(20,3,6);camera.updateMatrixWorld(true);
  scene.shadowAffects=()=>true;
  const traverse=soul.root.traverse.bind(soul.root);let traversals=0;
  soul.root.traverse=fn=>{traversals++;return traverse(fn);};
  const off=()=>actors.update(e,1/30,false,2,scene,camera);
  off();assert.ok(soul.shadowOnly&&soul.root.visible);
  assert.ok(soul.meshes[0].part.castShadow);
  assert.equal(soul.meshes[0].part.layers.mask,1<<dynamicShadowLayer);
  const first=traversals;off();off();assert.equal(traversals,first);
  const late=applyShadowPolicy(new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial()));
  soul.root.add(late);soul.shadowPartsChanged=true;off();assert.equal(late.layers.mask,1<<dynamicShadowLayer);
  camera.lookAt(0,1,0);camera.updateMatrixWorld(true);off();
  assert.equal(soul.shadowOnly,false);assert.equal(late.layers.mask,1);
  assert.equal(soul.feedback,'remnant');assert.ok(soul.meshes[0].part.castShadow);
  late.removeFromParent();late.geometry.dispose();late.material.dispose();

  b.units.push(summon);
  show(2.1);
  assert.equal(actors.entries.get('summon').mode,'birth');
  const save=structuredClone(b);
  summon.summonDismissed=true;
  show(2.2);
  assert.ok(!actors.visible.has('summon')&&!actors.entries.has('summon'));
  assert.equal(actors.departures.size,1);
  show(2.4);
  assert.equal(actors.departures.size,1);
  show(3);
  assert.equal(actors.departures.size,0);
  e.b=save;show(2.1);
  assert.ok(!actors.entries.get('summon').departure);
  assert.equal(actors.departures.size,0);
  e.b.units[1].hpx={removed:true};
  show(2.2);
  assert.equal(actors.departures.size,0);
  assert.ok(!actors.entries.has('summon'));
  actors.dispose();
  assert.equal(group.children.length,0);
});

test('whoever falls the other way round has the body on the ground where it is drawn',async()=>{
  const {loadActor,manifest}=await import('../../tools/motion-audit/clips.mjs');
  const {mirrored}=await import('../../tools/character-pipeline/npc-gestures.mjs');
  for(const kind of mirrored){
    const m=await loadActor(kind),death=m.clips.get('Death'),mixer=new THREE.AnimationMixer(m.scene),{downAxis,downed}=manifest[kind].geometry;
    mixer.clipAction(death).play();mixer.setTime(death.duration*.999);m.scene.updateWorldMatrix(true,true);
    const at=name=>m.scene.getObjectByName(name).getWorldPosition(new THREE.Vector3()),head=at('head'),v=head.clone().sub(at('core')).setY(0).normalize();
    assert.ok(v.x*downAxis[0]+v.z*downAxis[1]>.99,kind+' axis');
    assert.ok(Math.min(...downed.parts.map(([x,z])=>Math.hypot(x-head.x,z-head.z)))<.35,kind+' head on its proxy');
  }
});
