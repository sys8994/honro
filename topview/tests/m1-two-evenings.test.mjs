import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createEvenings,dusk,kindling,lamps,night} from '../src/rebirth/m1/two-evenings.mjs';
import {createLamplighter} from '../src/rebirth/m1/lamplighter.mjs';
import {PASS} from '../src/rebirth/m1/pass.mjs';

const frame=1/60,order=lamps.map(row=>row.id);
// Plays an evening and writes down every sound and every lamp that changes.
function play(tale,seconds,step=frame){
  const heard=[],turns=[];let before=new Set(tale.now.lit);
  for(let t=0;t<seconds-1e-6;t+=step){
    const now=tale.step(step);
    for(const cue of now.cues)heard.push({...cue,t:t+step});
    for(const id of order)if(now.lit.has(id)!==before.has(id))turns.push({id,on:now.lit.has(id),t:t+step});
    before=new Set(now.lit);
  }
  return {heard,turns};
}

test('the lamplighter stops at a dark lamp until it takes, and walks by one that burns',()=>{
  const burning=[false,true,false],took=[],cues=[];let t=0;
  const man=createLamplighter({stops:[2,6,10],burning:i=>burning[i],kindle:i=>{burning[i]=true;took.push([i,t]);},cue:c=>cues.push(c)});
  let stood=0;
  for(;man.s<12&&t<60;t+=frame){const s=man.s;man.step(frame);if(man.s===s)stood+=frame;assert(man.s>=s);}
  assert.deepEqual(took.map(([i])=>i),[0,2]);
  assert(Math.abs(stood-6.8)<.1,'he stands at the two dark ones only: '+stood);
  assert.equal(cues.filter(c=>c==='shake').length,2);
  assert(cues.includes('walk'));
});

test('on the first evening he lights the pass from the foot up, and the bell goes with him',()=>{
  assert.deepEqual(order,PASS.lamps.map(row=>row.id));
  const tale=createEvenings({cold:true});
  assert.equal(tale.step(frame).lit.size,0,'the game opens before the first lamp burns');
  const {heard,turns}=play(tale,150);
  assert.deepEqual(turns.map(row=>row.id),order.slice(0,turns.length));
  assert(turns.length>=3&&turns.every(row=>row.on));
  assert(Math.abs(turns[0].t-kindling.strike)<.1);
  assert(heard.length>10&&heard.every(cue=>cue.from==='man'||cue.from==='ahead'&&cue.t<kindling.seconds));
  assert.equal(tale.now.hour,0);
  assert.equal(tale.now.music,1);
});

test('the night takes every lamp from the crest down, and the next dusk lights none',()=>{
  const tale=createEvenings();play(tale,12);
  let done=0;
  assert(tale.pass(()=>done++));
  assert.equal(tale.pass(()=>done++),false,'one night at a time');
  const {heard,turns}=play(tale,night.end+.1),lit=turns.filter(row=>row.on),out=turns.filter(row=>!row.on);
  assert.equal(done,1);
  assert.deepEqual(new Set([...lit.map(row=>row.id),...out.map(row=>row.id)]),new Set(order));
  assert(Math.max(...lit.map(row=>row.t))<Math.min(...out.map(row=>row.t)),'they all burn before the wind comes');
  assert.deepEqual(out.map(row=>row.id),[...order].reverse());
  const at=sound=>heard.find(cue=>cue.sound===sound)?.t;
  assert(at('toll')<at('gust')&&at('gust')<out[0].t,'the far bell, then the wind, then the first lamp');
  // The same bell the next evening, and it does not come any nearer.
  assert.deepEqual(heard.filter(cue=>cue.t>night.morrow).map(cue=>[cue.sound,cue.from]),[['tug','cart']]);
  assert.equal(tale.evening,2);
  assert.deepEqual([tale.now.lit.size,tale.now.man,tale.now.music,tale.now.hour],[0,null,0,dusk]);
});

test('on the second evening something pulls at the bell, without a rhythm, and goes quiet at her call',()=>{
  const tale=createEvenings({evening:2}),{heard}=play(tale,70);
  assert(heard.length>=6&&heard.every(cue=>cue.from==='cart'&&cue.sound==='tug'));
  const gaps=heard.slice(1).map((cue,i)=>cue.t-heard[i].t);
  assert(Math.max(...gaps)>2*Math.min(...gaps),'no clock pulls it: '+gaps.map(g=>g.toFixed(1)));
  tale.call();
  const after=play(tale,12).heard;
  assert(after.length&&after[0].t>4,'nothing answers for a held breath');
  assert.deepEqual(after.slice(0,2).map(cue=>cue.sound),['tug','shake'],'then it is pulled harder');
  assert.equal(play(createEvenings({evening:2}),30,1/60).turns.length,0);
});

test('skipping, a menu and reduced motion leave the same evening behind',()=>{
  // A tap on the night jumps to the dark and then to the dusk, without a burst of sound.
  const hurried=createEvenings();play(hurried,3);
  let done=0;hurried.pass(()=>done++);play(hurried,1);
  hurried.hurry();const {heard}=play(hurried,.4);
  assert.equal(heard.length,0);
  play(hurried,night.end-night.dark[0]);
  assert.deepEqual([done,hurried.evening,hurried.now.lit.size],[1,2,0]);
  const quiet=createEvenings({cold:true,quiet:true});
  assert.equal(quiet.kindling,false);
  assert(quiet.step(frame).lit.has(order[0]));
  quiet.pass(()=>done++);play(quiet,night.end-night.dark[0]+.1);
  assert.deepEqual([done,quiet.evening,quiet.now.lit.size],[2,2,0]);
  // Behind a menu neither he nor the bell moves on.
  const paused=createEvenings({evening:2});
  for(let i=0;i<3000;i++)assert.equal(paused.step(frame,{asleep:true}).cues.length,0);
  assert.equal(paused.age,0);
});

test('once he is safe the lamps burn and nothing pulls at the bell',()=>{
  const home=createEvenings({evening:2,home:true}),{heard}=play(home,40);
  assert.equal(heard.length,0);
  assert.deepEqual([...home.now.lit],order);
  assert.deepEqual([home.now.hour,home.now.music],[0,1]);
  // A battle on the pass is waiting: it is still that evening, without the tale.
  const left=createEvenings({evening:2,left:true});
  assert.equal(play(left,40).heard.length,0);
  assert.deepEqual([left.now.lit.size,left.now.hour,left.now.music],[0,dusk,1]);
});
