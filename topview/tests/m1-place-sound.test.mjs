import assert from 'node:assert/strict';
import {test} from 'node:test';
import {PASS} from '../src/rebirth/m1/pass.mjs';
import {createPlaceSound,placeMix,writeLoop} from '../src/rebirth/m1/place-sound.mjs';

test('the falls grow on the way to the gorge and the wind takes over on the crest',()=>{
  const at=PASS.route.map(([x,y],i)=>placeMix(x,y,1.8+23.4*i/(PASS.route.length-1)));
  const start=at[0],loudest=Math.max(...at.map(m=>m.falls.gain)),near=at.findIndex(m=>m.falls.gain===loudest),crest=at.at(-1);
  assert.ok(start.falls.gain<.002&&loudest>.12&&loudest<=.34&&crest.falls.gain<loudest*.5);
  assert.ok(near>5&&near<at.length-5);
  assert.ok(crest.wind.gain>4*start.wind.gain&&crest.wind.gain<=.2);
  assert.ok(start.insects.gain>.05&&crest.insects.gain===0);
});
test('written loops are quiet of clicks at the seam',()=>{
  for(const [name,rate] of [['wind',12000],['insects',22050]]){
    const pcm=writeLoop(name,rate);let most=0,peak=0;
    for(let i=1;i<pcm.length;i++){most=Math.max(most,Math.abs(pcm[i]-pcm[i-1]));peak=Math.max(peak,Math.abs(pcm[i]));}
    assert.ok(Math.abs(peak-.8)<1e-3&&pcm.every(Number.isFinite),name);
    assert.ok(Math.abs(pcm[0]-pcm.at(-1))<=most,name);
  }
});
test('it stops with the volume and with the page, and starts again after',()=>{
  const live=new Set(),param=()=>({value:0,setTargetAtTime(){},cancelScheduledValues(){}});
  const node=extra=>({connect(){},disconnect(){},...extra}),context={state:'running',currentTime:1,sampleRate:48000,
    createBuffer:(c,n)=>({duration:n/12000,getChannelData:()=>new Float32Array(n)}),
    createBufferSource:()=>{const s=node({playbackRate:param(),start(){live.add(s);},stop(){live.delete(s);}});return s;},
    createGain:()=>node({gain:param()}),createBiquadFilter:()=>node({frequency:param()}),createStereoPanner:()=>node({pan:param()})};
  const audio={enabled:true,volume:.5,context,master:{}},camera={matrixWorld:{elements:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]}};
  const before=globalThis.document;globalThis.document={hidden:false};
  try{
    const sound=createPlaceSound(null),crest={x:PASS.route.at(-1)[0],y:25,z:PASS.route.at(-1)[1]};
    let now=0;const beat=()=>sound.update(audio,crest,camera,{now:now+=200});
    beat();beat();assert.equal(live.size,1);
    audio.volume=0;beat();assert.equal(live.size,0);
    audio.volume=.5;beat();assert.equal(live.size,1);
    globalThis.document.hidden=true;beat();assert.equal(live.size,0);
    globalThis.document.hidden=false;beat();sound.stop();assert.equal(live.size,0);
  }finally{if(before===undefined)delete globalThis.document;else globalThis.document=before;}
});
