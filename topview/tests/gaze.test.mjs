import test from 'node:test';
import assert from 'node:assert/strict';
import {Gaze} from '../src/gaze.mjs';

const still={low:0,muse:0,search:0,fixed:0};
function watch(feel,options={},seconds=600,seed=77){
  const g=new Gaze(()=>(seed=(seed*16807)%2147483647)/2147483647),looks=[];let off=0,n=0,last;
  for(let t=0;t<seconds;t+=.05){
    const away=g.update(t,{target:true,...options,feel:{...still,...feel}});
    n++;if(away)off++;
    if(away!==last){last=away;if(away)looks.push(away);}
  }
  return {off:off/n,looks,down:looks.filter(l=>l.pitch<-.12).length/looks.length,long:looks.reduce((a,l)=>a+l.hold,0)/looks.length};
}
test('a listener keeps to the speaker and still looks away now and then',()=>{
  const {off,looks}=watch({fixed:.2},{hears:true});
  assert.ok(off>.05&&off<.35,off);assert.ok(looks.length>40);
  assert.ok(looks.some(l=>l.yaw>0)&&looks.some(l=>l.yaw<0));
});
test('sorrow stays on the ground, fear searches, anger does not let go',()=>{
  const calm=watch({}),sad=watch({low:.6}),fear=watch({search:1}),anger=watch({fixed:.85});
  assert.ok(sad.down>.9&&sad.long>1.4&&sad.off>calm.off,JSON.stringify(sad.off));
  assert.ok(fear.long<.7&&fear.looks.length>2*calm.looks.length);
  assert.ok(anger.off<calm.off*.6,anger.off);
});
test('a speaker often looks for the words before they come',()=>{
  let seed=5,away=0;
  for(let k=0;k<200;k++){
    const g=new Gaze(()=>(seed=(seed*16807)%2147483647)/2147483647);
    g.update(10,{target:true,feel:still});if(g.update(10.05,{target:true,line:10,length:3,feel:still}))away++;
  }
  assert.ok(away>110&&away<185,away);
});

// Both keep a note on the actor's entry; one name for two notes stopped the first frame of a battle.
test('what an actor notices is kept apart from how the possessed hold their heads',async()=>{
  const {readFile}=await import('node:fs/promises');
  const source=await readFile(new URL('../src/world3d-actors.mjs',import.meta.url),'utf8');
  assert.doesNotMatch(source,/entry\.regard\b/);
});
