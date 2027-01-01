import './no-pictures.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import {THREE} from '../characters/world-api.mjs';
import {ActorMotion} from '../src/character-motion.mjs';
import {MotionPose} from '../src/motion-pose.mjs';
import {openStep,poseGaitReach} from '../src/gait-reach.mjs';
import {hitFlash,loadWorldActors} from '../src/world3d-actors.mjs';
import {manifest,loadActor} from '../../tools/motion-audit/clips.mjs';

const projection={forward:(x,y)=>({x,y})},still={x:0,y:0,z:0};
const floor={surfaceId:'ground',normal:{x:0,y:0,z:1}};
const stand=(time,more)=>({time,ground:floor,airborne:false,flying:false,locomoting:false,forced:false,velocity:still,gait:0,...more});
const foe=(motion,u,hpx)=>motion.creature(u,'hound',projection,hpx.time,null,null,{hpx,time:hpx.time,yaw:0});
const hero=(motion,u,hpx)=>motion.player(u,'seolo',projection,hpx.time,false,'p',null,1,{hpx,time:hpx.time,yaw:0});

test('harm without a push still shows on whoever takes it',()=>{
  const motion=new ActorMotion(manifest),u={id:'h',side:1,hurt:0,x:0,y:0};
  assert.equal(foe(motion,u,stand(1)).clip,'Idle');
  u.hurt=.5;
  assert.equal(foe(motion,u,stand(1.03)).clip,'Hurt');
  u.hurt=.4;
  const later=foe(motion,u,stand(1.13));
  assert.equal(later.clip,'Hurt');assert.ok(later.phase>.2);
  u.hurt=.1;assert.equal(foe(motion,u,stand(1.6)).clip,'Idle','once, for one wound');
  u.beastAction={elapsed:.1};u.hurt=.5;
  assert.notEqual(foe(motion,u,stand(1.63)).clip,'Hurt','its own strike is not broken off');
});
test('a save taken mid-wound does not replay it',()=>{
  assert.equal(foe(new ActorMotion(manifest),{id:'h',side:1,hurt:.4,x:0,y:0},stand(5)).clip,'Idle');
});
test('a bite that hardly moves the body bends it all the same',()=>{
  const bent=hurt=>{const motion=new ActorMotion(manifest),u={id:'p',side:0,anim:0,hurt:0,x:0,y:0};
    hero(motion,u,stand(1));u.hurt=hurt;
    let most=0;
    for(let time=1.04;time<1.5;time+=1/30){
      const pose=hero(motion,u,stand(time,{impulse:{at:1.03,sequence:4,before:still,after:{x:0,y:.05,z:0}}}));
      most=Math.max(most,Math.abs(pose.balance?.torso[0]??0));
    }
    return most;};
  assert.ok(bent(0)<.02&&bent(.5)>.2,`${bent(0)} ${bent(.5)}`);
});
test('the fall over the top of a jump begins at its beginning',()=>{
  const motion=new ActorMotion(manifest),u={id:'p',side:0,anim:0,x:0,y:0,jumping:true};
  const up=(time,z)=>stand(time,{ground:null,airborne:true,jump:{at:1,sequence:3},airAt:1,velocity:{x:0,y:0,z}});
  hero(motion,u,up(1.4,.4));
  const over=hero(motion,u,up(1.43,-.1));
  assert.equal(over.clip,'Fall');assert.ok(over.phase<.05,`${over.phase}`);
});
test('stopping after running on from a landing does not land again',()=>{
  const motion=new ActorMotion(manifest),u={id:'p',side:0,anim:0,x:0,y:0},land={at:1,sequence:5,energy:9};
  assert.equal(hero(motion,u,stand(1.03,{land})).clip,'LandSoft');
  hero(motion,u,stand(1.07,{land,locomoting:true,gait:.1}));
  assert.doesNotMatch(hero(motion,u,stand(1.1,{land,gait:.1})).clip,/^Land/);
});

test('a blow is one flash, not half a second of red',()=>{
  const entry={},u={hurt:0};
  assert.equal(hitFlash(entry,u,1),false);
  u.hurt=.5;assert.equal(hitFlash(entry,u,1.03),true);
  u.hurt=.4;assert.equal(hitFlash(entry,u,1.13),true);
  u.hurt=.3;assert.equal(hitFlash(entry,u,1.2),false);
  u.hurt=.5;assert.equal(hitFlash(entry,u,1.25),true,'the next blow flashes again');
});
test('a body turns to a new heading instead of facing it at once',async()=>{
  const fetch=globalThis.fetch;globalThis.fetch=async()=>Response.json({});
  let turn;
  try{turn=Object.getPrototypeOf((await loadWorldActors(new URL('https://fixture.invalid/'),null,[])).create({add(){}},{},{})).turnBody;}finally{globalThis.fetch=fetch;}
  const entry={turned:{yaw:0,at:1}};
  const first=turn.call({},entry,Math.PI*.9,1+1/30,undefined,9);
  assert.ok(first>0&&first<=9/30+1e-9);
  assert.equal(turn.call({},{},2,1,undefined,9),2,'newly shown: as it stands');
  assert.equal(turn.call({},{turned:{yaw:0,at:1}},2,1.03,{teleport:true},9),2,'set down elsewhere');
});

test('hurrying opens the step; what rolls keeps its own',()=>{
  const hound=manifest.hound,man=manifest.possessed;
  assert.equal(openStep(hound,hound.strideM),1,'a stroll is as authored');
  assert.ok(openStep(hound,2.6)>1.8);assert.ok(openStep(man,3.5)>1.7);
  assert.ok(3.5/(manifest.ghost.strideM*openStep(manifest.ghost,3.5))<1.5);
  assert.equal(openStep(manifest.minecart,4),1);
  assert.equal(openStep(manifest.seolo,4),1,'the heroes have a run of their own');
});
for(const [kind,reach] of [['hound',2],['stag',2],['possessed',2],['npc_soldier',1.8]])test(`${kind}: the opened step holds the ground it covers`,async()=>{
  const model=await loadActor(kind),root=new THREE.Group();root.add(model.scene);
  const entry={root,model,motionPose:new MotionPose(model.scene,true)},clip=model.clips.get('Walk'),row=manifest[kind];
  const feet=entry.motionPose.nodes.filter(n=>/^(?:boot[LR]|(?:front|rear)[LR]paw)$/.test(n.name)),steps=60,track=feet.map(()=>[]);
  const at=new THREE.Vector3();
  for(let i=-steps;i<=steps;i++){
    const phase=((i/steps)%1+1)%1;
    entry.motionPose.seek(clip,phase*clip.duration);
    poseGaitReach(entry,row,reach,phase,1/20);
    root.updateMatrixWorld(true);
    if(i>=0)feet.forEach((foot,k)=>track[k].push(at.setFromMatrixPosition(foot.matrixWorld).clone()));
  }
  const stride=row.strideM*reach/steps;
  for(const [k,path] of track.entries()){
    const ground=Math.min(...path.map(p=>p.y)),name=feet[k].name;
    // Middle of the hold: on the ground and moving back with it.
    const held=path.map((p,i)=>i).filter(i=>i>0&&path[i].y<ground+.03&&path[i].z<path[i-1].z);
    assert.ok(held.length>=steps*.2,`${name} holds ${held.length}`);
    const rates=held.map(i=>(path[i-1].z-path[i].z)/stride).sort((a,b)=>a-b);
    assert.ok(Math.abs(rates[rates.length>>1]-1)<.2,`${name} slides ${rates[rates.length>>1]}`);
    for(let i=1;i<path.length;i++)assert.ok(path[i].distanceTo(path[i-1])<stride*4.5,`${name} jumps at ${i}`);
  }
});
