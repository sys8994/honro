import test from 'node:test';
import assert from 'node:assert/strict';
import {cameraImpulse,CameraImpacts,SHAKE,impulsePeak,softClip} from '../src/world3d-camera-impact.mjs';
import {supportVisual} from '../src/world3d-vfx-support.mjs';

const xyz={x:3,y:9,z:0};
const ev=(name,skill,id=1,more={})=>({name,xyz,impact:{skill,id,...more}});
const project=p=>({x:p.x,y:p.y,depth:5});

test('only approved, confirmed impacts qualify for camera movement',()=>{
  assert.equal(cameraImpulse(ev('spark','M02')),null);
  assert.equal(cameraImpulse(ev('worldImpact','M05',1,{kind:'sky'})),null);
  assert.equal(cameraImpulse(ev('swordCut','S03')),null);
  assert.equal(cameraImpulse(ev('arrowLodged','A01')),null);
  assert.equal(cameraImpulse(ev('ring','M04')),null);
  assert.equal(cameraImpulse(ev('burst','M04')).peak,2.9*SHAKE.authoredGain);
  assert.equal(cameraImpulse(ev('frostBloom','M02')).peak,2.65*SHAKE.authoredGain);
  const low=cameraImpulse(ev('worldLanding','S04',2,{drop:.15}));
  const high=cameraImpulse(ev('worldLanding','S04',3,{drop:2.5}));
  assert.ok(high.vertical&&high.peak>low.peak);
});

test('a M05 cast starts one pulse, tiny bursts merge and viewport cap holds',()=>{
  const shake=new CameraImpacts(),battle={},lens={w:400,h:300};
  for(let i=0;i<10;i++)shake.record({...ev('lightningBolt','M05',4),xyz2:{x:11+i,y:15,z:0}},battle);
  shake.sample(1/60,lens,project,false);
  assert.equal(shake.starts,1);
  for(let i=0;i<12;i++)shake.record(ev('fireBloom','M13',i+10,{mode:'microWait'}),battle);
  let peak=0;
  for(let i=0;i<24;i++){
    const p=shake.sample(1/60,lens,project,false);
    peak=Math.max(peak,Math.hypot(p.x,p.y));
  }
  assert.equal(shake.starts,2);
  assert.ok(peak>=2.8&&peak<=Math.min(SHAKE.capMax,300*SHAKE.capRatio));
  assert.deepEqual(shake.sample(0,lens,project,false),{x:0,y:0});
});

test('offscreen, paused, input and battle replacement discard transient offsets',()=>{
  const shake=new CameraImpacts(),battle={},lens={w:600,h:620};
  shake.record(ev('fireBloom','M06'),battle);
  assert.deepEqual(shake.sample(1/60,lens,project,true),{x:0,y:0});
  assert.deepEqual(shake.sample(1/60,lens,project,false),{x:0,y:0});
  shake.record({...ev('burst','M04'),xyz:{x:-1,y:2,z:0}},battle);
  assert.deepEqual(shake.sample(1/60,lens,project,false),{x:0,y:0});
  shake.record(ev('fireBloom','M06'),battle);
  assert.ok(shake.sample(1/60,lens,project,false).x!==0);
  shake.bind({});
  assert.equal(shake.starts,0);
  assert.deepEqual(shake.sample(1/60,lens,project,false),{x:0,y:0});
});

test('identified restoration and guard receipts attach to the actual recipient',()=>{
  const caster={id:'caster',x:70,y:110,h:16},ally={id:'ally',x:150,y:160,h:20};
  const engine={usesWorldCombat:true,b:{units:[caster,ally]}};
  assert.deepEqual(supportVisual(engine,{name:'ring',color:'#b4d8d1',x:150,y:150}),
    {kind:'ward',color:'#b4d8d1',receiver:'ally'});
  assert.equal(supportVisual(engine,{name:'ring',color:'#b5c9cb',x:150,y:150}),null);
  assert.equal(supportVisual(engine,{name:'circulation',x:70,y:101}).receiver,'caster');
  assert.equal(supportVisual(engine,{name:'text',text:'회기',x:70,y:80}).kind,'restore');
  assert.equal(supportVisual({...engine,usesWorldCombat:false},{name:'circulation',x:70,y:101}),null);
});

test('SHAKE-HPX: kick grows with sqrt of the real HPX impulse and is soft-clipped',()=>{
  assert.equal(impulsePeak(SHAKE.floorJ),0);
  const a=impulsePeak(150),b=impulsePeak(600),c=impulsePeak(2400),d=impulsePeak(1e6);
  assert.ok(a>0&&b>a&&c>b&&d<=SHAKE.impulsePeak);
  assert.ok(b/a<=Math.sqrt((600-SHAKE.floorJ)/(150-SHAKE.floorJ))+1e-9,'sqrt or less above the floor');
  const clip=softClip(1000,0,20);assert.ok(clip.x<=20&&clip.x>19.9);
  const small=softClip(2,0,20);assert.ok(Math.abs(small.x-2)<.03);
  const peakOf=(js,lens={w:1600,h:1000})=>{
    const shake=new CameraImpacts(),battle={};
    for(const j of js)shake.recordImpulse({impulse:j,xyz,shot:7},battle);
    let peak=0;
    for(let i=0;i<40;i++){const p=shake.sample(1/60,lens,project,false);peak=Math.max(peak,Math.hypot(p.x,p.y));}
    return {peak,starts:shake.starts};
  };
  const one=peakOf([300]),crowd=peakOf([300,300,300,300]),light=peakOf([30]);
  assert.equal(light.starts,0);
  assert.equal(one.starts,1);assert.equal(crowd.starts,1,'one shot, one kick');
  assert.ok(crowd.peak>one.peak&&crowd.peak<one.peak*2);
  assert.ok(peakOf(Array(12).fill(5000)).peak<=Math.min(SHAKE.capMax,1000*SHAKE.capRatio)+1e-9);
  assert.ok(peakOf([300],{w:390,h:780}).peak<one.peak,'small screens kick less');
  // Hits of an authored blast merge into that blast's single pulse.
  const shake=new CameraImpacts(),battle={};
  shake.record(ev('fireBloom','M13',9),battle);
  shake.recordImpulse({impulse:500,xyz,shot:1},battle);
  shake.sample(1/60,{w:1600,h:1000},project,false);
  assert.equal(shake.starts,1);
  // Off-screen or blocked impulses never kick.
  shake.recordImpulse({impulse:500,xyz:{x:-50,y:0,z:0},shot:2},battle);
  shake.recordImpulse({impulse:500,xyz,shot:3},battle);
  shake.sample(1/60,{w:1600,h:1000},project,true);
  shake.sample(1/60,{w:1600,h:1000},project,false);
  assert.equal(shake.starts,1);
});
