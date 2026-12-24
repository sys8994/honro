import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {gunzipSync} from 'node:zlib';
import {cteCampaignMap} from '../src/cte/campaign-placement.mjs';
import {parseModel} from '../../tools/character-pipeline/face-lite-glb.mjs';
import {THREE} from '../characters/world-api.mjs';
import {act1Cutscenes,villageThreadRoofs} from '../src/act1-cutscenes.mjs';
import {Director,sampleCutsceneActor} from '../src/cutscene-director.mjs';
import {restoreCutscenePose,setCutscenePose} from '../src/cutscene-poses.mjs';

const load=path=>readFile(new URL(path,import.meta.url));
const json=async path=>JSON.parse(await load(path));

test('all 29 cards resolve authored map focus sites and existing narrative rows',async()=>{
  const catalogue=await json('../../shared/data/narrative-current.json');
  const cards=Object.entries(act1Cutscenes),missing=[];
  assert.equal(cards.length,29);
  for(const [id,card] of cards){
    assert.equal(card.stage,Number(id.slice(0,2)));
    const packet=JSON.parse(gunzipSync(await load(`../data/cte-act1-${id.slice(0,2)}-world3d.json.gz`)));
    const map=cteCampaignMap(packet,packet.campaign.manifest);
    const nativeSource=card.source?.match(/^\d+\.(story|outro)$/);
    if(nativeSource)assert.ok(catalogue.stages[card.stage][nativeSource[1]].length,id);
    else if(card.source&&!card.story&&card.source!=='stage10-east-gate-retreat')assert.ok(catalogue.scenes[card.source]?.length,id);
    for(const [i,beat] of card.beats.entries()){
      if(i)assert.ok(beat.at>card.beats[i-1].at,id);
      const refs=[...(beat.shot?.at||[]),...(beat.next?.at||[]),...(beat.acts||[]).map(action=>action.towards)];
      for(const ref of refs.filter(ref=>ref.anchor&&!ref.anchor.startsWith('$'))){
        if(ref.anchor==='villageThread'){
          const roofs=villageThreadRoofs(map).map(key=>map.objects.find(o=>o.id===key));
          assert.deepEqual(roofs.map(o=>o?.asset),['hut','shed'],'04-2 requires both actual roofs');
          assert(roofs[0].x<map.anchors['npc-chunrye'].x&&roofs[1].x>map.anchors['npc-chunrye'].x);
        }else if(!map.anchors[ref.anchor])missing.push(`${id}/${ref.anchor}`);
      }
    }
  }
  assert.deepEqual(missing,[],'Every cutscene anchor must resolve in the actual published CTE map');
});

test('local blocking ends at the original foot after a continuous travel and return',()=>{
  const motion={angle:.3,pose:'inspect',step:{dx:.5,dy:.35,travel:Math.hypot(.5,.35)}};
  const start=sampleCutsceneActor(motion,0,0),middle=sampleCutsceneActor(motion,1.12,0),end=sampleCutsceneActor(motion,2.5,0);
  assert.deepEqual(start.offset,{x:0,y:0});
  assert.deepEqual(middle.offset,{x:.5,y:.35});
  assert.deepEqual(end.offset,start.offset);
  assert.equal(end.stride,null);
  assert.equal(end.weight,0);
});

test('a talk times the bodies in it while the battle clock is held, and only then',()=>{
  const page=globalThis.document;
  globalThis.document={hidden:false};
  try{
    const run=(dialogue,open=false)=>{
      const scene={motionTime:4},app={scene,dialogue,modal:{classList:{contains:()=>open}}};
      const talk=new Director(app,{beats:[]});
      for(const now of [1000,1050,1100])talk.update(now);
      return scene.motionTime;
    };
    // His last step and the pose he comes to rest in are blended on this clock.
    assert.ok(Math.abs(run({lines:[]})-4.1)<1e-9);
    assert.equal(run({lines:[]},true),4,'a window over the talk holds it');
    assert.equal(run(null),4,'without a card the battle frame already counts the time');
  }finally{globalThis.document=page;}
});

test('Sodan can lower her body with both ankles placed and her bell held',async()=>{
  const bytes=await load('../assets/characters3d/sodan.glb');
  const model=await parseModel(bytes);
  const rig=model.scene,root=new THREE.Group();root.add(rig);
  root.position.set(4,3,8);root.rotation.y=.87;
  const mixer=new THREE.AnimationMixer(rig),idle=model.animations.find(c=>c.name==='Idle');
  const action=mixer.clipAction(idle).play();action.time=.21;mixer.update(0);root.updateMatrixWorld(true);
  const ankle=['foot_l','foot_r'].map(name=>rig.getObjectByName(name));
  const position=bone=>bone.getWorldPosition(new THREE.Vector3());
  const before=ankle.map(position);
  const waist=rig.getObjectByName('pelvis'),beltY=position(waist).y;
  const hand=rig.getObjectByName('hand_l'),bell=rig.getObjectByName('Held');
  const grip=()=>hand.worldToLocal(position(bell));
  const offset=grip(),entry={kind:'sodan',root,rig};
  setCutscenePose(entry,'exhausted',1,1);
  ankle.forEach((bone,i)=>assert.ok(position(bone).distanceTo(before[i])<.002));
  assert.ok(position(waist).y<beltY-.28);
  assert.ok(grip().distanceTo(offset)<.002);
  restoreCutscenePose(entry);
  assert.ok(Math.abs(position(waist).y-beltY)<.002);
  assert.ok(grip().distanceTo(offset)<.002);
});
