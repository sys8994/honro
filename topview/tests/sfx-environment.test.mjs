import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {buildWorldCollision} from '../src/world3d-collision.mjs';
import {fallEmitter,waterMix,createWaterAmbience,footRecipe,createAmbientBed} from '../src/ui2-rest-audio.mjs';

test('HPX contact gate requires a walking foot and reads ground and tangent',()=>{
  const base={ground:{material:'grass'},tangent:{x:1,y:0,z:0},tick:2};
  for(const patch of [{ground:null},{flying:true},{slip:true},{airborne:true},{forced:true},
    {tangent:{x:0,y:0,z:0}},{placement:{teleport:true,tick:2}}])assert(!footRecipe({...base,...patch}));
  assert(footRecipe({...base,ground:{material:'stone'}}).rate>footRecipe({...base,ground:{material:'wetWood'}}).rate);
  assert(footRecipe({...base,tangent:{x:0,y:2,z:0}}).gain>footRecipe(base).gain);
});

test('05 CTE impact strips share one voice, cave attenuation, no late start or title replay',async t=>{
  const packet=JSON.parse(gunzipSync(await readFile('topview/data/cte-act1-05-world3d.json.gz')));
  const source=fallEmitter(packet),camera={matrixWorld:{elements:[1,0,0]}};
  assert.equal(source.id,packet.campaign.grotto.fallId);
  assert(!fallEmitter({...packet,falls:packet.falls.filter(f=>f.id!==source.id)}));
  const aim={x:source.x-1,y:source.z,z:source.y};
  const near=waterMix(source,aim,camera);
  assert(near.pan>0&&near.gain>0);
  assert(waterMix(source,{...aim,x:source.x+1},camera).pan<0);
  assert.equal(waterMix(source,{...aim,y:80},camera).gain,0);
  const cave={x:57,y:7,z:36};
  assert(waterMix(source,cave,camera).gain<waterMix({...source,zones:[]},cave,camera).gain);
  let release,fetches=0,starts=0,stops=0;
  const pending=new Promise(r=>release=r);
  t.mock.method(globalThis,'fetch',async()=>{fetches++;await pending;return {ok:true,arrayBuffer:async()=>new ArrayBuffer(1)};});
  globalThis.document={hidden:false};
  const param={cancelAndHoldAtTime(){},linearRampToValueAtTime(){},setTargetAtTime(){}};
  const node={connect(){},disconnect(){}};
  const context={state:'running',currentTime:0,decodeAudioData:async()=>({}),
    createGain:()=>({...node,gain:param}),createStereoPanner:()=>({...node,pan:param}),
    createBufferSource:()=>({...node,context,playbackRate:{},start(){starts++;},stop(){stops++;this.onended();}})};
  const audio={enabled:true,volume:1,context,master:node};
  const water=createWaterAmbience(source),title=createAmbientBed(audio,{river:.19});
  title.update(true);water.update(audio,aim,camera,0);water.stop();title.stop();
  release();await new Promise(resolve=>setImmediate(resolve));
  assert.equal(starts,0);assert.equal(fetches,1);
  for(let i=0;i<100;i++)water.update(audio,aim,camera,i*16);
  assert.equal(starts,1);
  document.hidden=true;water.update(audio,aim,camera,1601);assert.equal(stops,1);
  document.hidden=false;water.update(audio,aim,camera,1700);audio.volume=0;
  water.update(audio,aim,camera,1701);assert.equal(stops,2);
  delete globalThis.document;
});

test('a brook is heard all along its bed, on the level and at the pace the scene gives it',async()=>{
  const {waterEmitter}=await import('../src/ui2-rest-audio.mjs');
  const {runRiver}=await import('../src/rebirth/act1/lands.mjs');
  const at=(a,n)=>({count:a.length/n,getX:i=>a[i*n],getZ:i=>a[i*n+2],setX:(i,x)=>{a[i*n]=x;},setXY(){}});
  for(const id of ['act1-02','act1-03','act1-06','act3-01','act3-03']){
    const packet=JSON.parse(gunzipSync(await readFile(`topview/data/cte-${id}-world3d.json.gz`)));
    const water=packet.surfaces.water,pace=Float32Array.from(packet.surfaceEffects.waterCurrent),[x0,y0,x1,y1]=packet.cte.playBounds;
    if(id.startsWith('act1')){
      const land=(await import(`../src/rebirth/act1/lands/${id.slice(-2)}.mjs`)).default;
      runRiver({attributes:{position:at(water,3),waterCurrent:at(pace,2),waterVelocity:at(new Float32Array(pace.length),2)}},land.rivers);
    }
    const sound=waterEmitter(packet,undefined,pace);
    let silent=0,moving=0;
    for(let i=0;i<water.length;i+=9){
      if(Math.min(...[0,1,2].map(k=>pace[(i/3+k)*2]))<.3)continue;
      const [x,z,y]=[0,1,2].map(k=>(water[i+k]+water[i+3+k]+water[i+6+k])/3);
      if(x<x0||x>x1||y<y0||y>y1)continue;
      moving++;if(waterMix(sound,{x,y:z,z:y},{matrixWorld:{elements:[1,0,0]}}).gain<sound.level*.1)silent++;
    }
    assert(moving>0,id);
    // A leak a finger wide makes no sound.
    assert(silent<moving*.01,`${id}: ${silent} of ${moving} moving triangles are silent`);
  }
});

test('regional profiles use the actual reach surfaces, not still water or the ritual window',async()=>{
  const {waterEmitter,ENVIRONMENT_SFX:env}=await import('../src/ui2-rest-audio.mjs');
  const audible=[];
  for(let stage=1;stage<=10;stage++){
    const packet=JSON.parse(gunzipSync(await readFile('topview/data/cte-act1-'+String(stage).padStart(2,'0')+'-world3d.json.gz')));
    if(stage>1){
      const r=env.regions[stage]??env.grove[stage];
      assert(r.canopy>0&&r.files.every(id=>env.recordings.includes(id)));
    }
    const collision=stage===5?buildWorldCollision(packet):undefined;
    const sound=waterEmitter(packet,collision);
    if(!sound)continue;
    audible.push(stage);
    if(stage===5){
      assert.equal(sound.asset,'cascade');
      assert.equal(sound.cells.length,4);
      const camera={matrixWorld:{elements:[1,0,0]}};
      for(const drop of sound.cells){
        assert(!drop.id.includes('window'));
        assert(waterMix(sound,{x:drop.x,z:drop.y,y:drop.z},camera).gain>0);
      }
      const dry=f=>f.kind!=='water'&&f.landable;
      let under=0;
      for(let x=78;x<=93;x++)for(let z=32;z<=46;z++){
        const top=collision.support(x,z,Infinity,dry),floor=top&&collision.support(x,z,top.z-2.2,dry);
        if(floor&&sound.roof(x,z)>floor.z+2.2&&!collision.solidAt({x,y:z,z:floor.z+1})){
          assert(waterMix(sound,{x,y:floor.z,z},camera).cave>0);
          assert.equal(waterMix(sound,{x,y:top.z,z},camera).cave,0);
          under++;
        }
      }
      assert(under>0);
      assert.equal(sound.id,packet.campaign.grotto.fallId);
      const mix=waterMix(sound,{x:57,y:7,z:36},{matrixWorld:{elements:[1,0,0]}});
      assert(mix.cave>.9);
    }else{
      assert.equal(sound.asset,'river');
      const {x,y,z}=sound.cells[0],camera={matrixWorld:{elements:[1,0,0]}};
      assert.equal(waterMix(sound,{x,y:z,z:y},camera).gain,sound.level);
      assert.equal(waterMix(sound,{x,y:100,z:y},camera).gain,0);
    }
  }
  assert.deepEqual(audible,[1,2,3,4,5,6,7,10]);
});
