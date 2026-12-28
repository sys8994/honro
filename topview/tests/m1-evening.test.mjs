import {test} from 'node:test';
import assert from 'node:assert/strict';
import {atWork,createEvening,dusk,talk} from '../src/rebirth/m1/evening.mjs';
import {createLamplighter} from '../src/rebirth/m1/lamplighter.mjs';
import {PASS} from '../src/rebirth/m1/pass.mjs';

const frame=1/60;
function listen(tale,seconds,options){
  const heard=[];
  for(let t=0;t<seconds;t+=frame){for(const cue of tale.step(frame,options).cues)heard.push({...cue,t:t+frame});tale.heard();}
  return heard;
}

test('at dusk no lamp burns on the pass, and something pulls at the bell without a rhythm',()=>{
  const tale=createEvening();
  assert.equal(tale.now.hour,dusk);assert.equal(tale.now.lit.size,0);
  const at=listen(tale,60).map(cue=>{assert.deepEqual([cue.sound,cue.from],['tug','cart']);return cue.t;});
  assert(at.length>=6&&at[0]>2);
  const gaps=at.slice(1).map((t,i)=>t-at[i]);
  assert(gaps.every(gap=>gap>3)&&Math.max(...gaps)-Math.min(...gaps)>6,gaps.join());
});

test('the call is answered by a pull and a held breath, then by a harder one',()=>{
  const tale=createEvening();listen(tale,1);tale.call();
  const heard=listen(tale,8);
  assert.equal(heard[0].sound,'tug');assert(heard[0].t<.1);
  const next=heard.filter(cue=>cue.t>.1);
  assert(next[0].t>3.9&&next[0].t<4.4,String(next[0].t));assert.equal(next[1].sound,'shake');
  assert.deepEqual(listen(tale,30,{calm:true}),[],'nothing pulls at a harness that is let go');
});

test('a menu holds the evening still, and leaves no sound waiting',()=>{
  const tale=createEvening();tale.toll();
  assert.equal(tale.step(1,{asleep:true}).cues.length,0);
  for(let i=0;i<100;i++)tale.step(1,{asleep:true});
  assert(listen(tale,3).length===0);
});

test('once he is safe the lamps burn and nothing pulls at the bell',()=>{
  const home=createEvening({home:true});
  assert.equal(home.now.lit.size,PASS.lamps.length);home.toll();home.call();home.pull();
  assert.deepEqual(listen(home,60),[]);
  assert.deepEqual(listen(createEvening({left:true}),60),[]);
});

test('주모 is at her pot, and looks up in every line and between them',()=>{
  const at=(row,step=.05)=>Array.from({length:120},(_,i)=>row(i*step));
  for(const {shot,host} of talk){
    const acts=at(host);
    assert(acts.some(act=>act.look>.9),shot+' has her look at him');
    for(const key of ['look','pass','point','rest','bow']){
      const row=acts.map(act=>act[key]);
      assert(row.every(v=>v>=0&&v<=1.0001),key);
      assert(row.every((v,i)=>!i||Math.abs(v-row[i-1])<.3),shot+' '+key+' has no snap');
    }
  }
  assert(at(talk.find(row=>row.shot==='pass').host).some(act=>act.point>.9));
  const alone=at(t=>atWork(t,Infinity),.1);
  assert(alone.some(act=>act.look>.9)&&alone.filter(act=>act.look<.1).length>alone.length/2,'mostly she works');
});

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
