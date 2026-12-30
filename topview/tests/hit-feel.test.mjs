import test from 'node:test';import assert from 'node:assert/strict';
import {HIT,HitStop,blowWeight,leanAt} from '../src/hit-feel.mjs';
import {CameraImpacts,SHAKE} from '../src/world3d-camera-impact.mjs';
import {TargetReactions} from '../src/world3d-hit-vfx.mjs';
import {WorldInk} from '../src/world3d-vfx-ink.mjs';
import {THREE} from '../characters/world-api.mjs';

test('time catches for a blink when a shot lands, once for a volley, longer for a kill',()=>{
  const stop=new HitStop(),held=()=>{let s=0;while(stop.pace<1){stop.step(1/120);s+=1/120;}return s;};
  assert.equal(stop.pace,1);
  assert.ok(stop.strike({weight:0}));assert.ok(!stop.strike({weight:1}));
  const light=held();
  stop.step(1);stop.strike({weight:1,kill:true});const heavy=held();
  assert.ok(light>.04&&light<.08&&heavy>light&&heavy<.18);
});
test('the struck body gives away from the blow and comes back to rest',()=>{
  assert.equal(leanAt(0),0);assert.equal(leanAt(HIT.leanLife),0);assert.equal(leanAt(NaN),0);
  let most=0,least=0;for(let t=0;t<HIT.leanLife;t+=.005){most=Math.max(most,leanAt(t));least=Math.min(least,leanAt(t));}
  assert.ok(most>.95&&least<0&&least>-.6);
  assert.equal(blowWeight(0,100),0);assert.equal(blowWeight(90,100),1);
});
test('a light arrow knocks the view along its own way, within the common limit',()=>{
  const shake=new CameraImpacts(),battle={},lens={w:1200,h:800},project=p=>({x:600+p.x*50,y:400-p.z*50,depth:9});
  const kick=direction=>{shake.recordBlow({point:{x:0,y:0,z:1},direction},battle);let first=null,most=0;
    for(let i=0;i<30;i++){const p=shake.sample(1/60,lens,project,false);if(i===1)first=p;most=Math.max(most,Math.hypot(p.x,p.y));}
    return {first,most};};
  const right=kick({x:20,y:0,z:0}),left=kick({x:-20,y:0,z:0}),into=kick({x:0,y:20,z:0});
  assert.ok(right.first.x>1&&left.first.x<-1&&Math.abs(right.first.y)<.1&&into.first.y>1);
  assert.ok(right.most>3&&right.most<=Math.min(SHAKE.capMax,800*SHAKE.capRatio));
  assert.deepEqual(shake.sample(1/60,lens,project,false),{x:0,y:0});
});
test('a shot that goes in throws drops both ways, which fall and end; a burn throws none',()=>{
  const units={boar:{id:'boar',x:0,y:0,h:20,name:'멧돼지'}},e={unit:id=>units[id],b:{units:Object.values(units)},actorWorld:()=>({x:0,y:0,z:0})};
  const hits=new TargetReactions(),xyz={x:0,y:0,z:1};
  hits.add({xyz,hit:{id:1,targetId:'boar',actual:20,extent:1.2,direction:{x:20,y:0,z:-2}}},e);
  const [shot]=hits.shots,on=shot.drops.filter(d=>d.v.x>0).length;
  assert.ok(on>shot.drops.length/2&&on<shot.drops.length);
  const ink=new WorldInk(new THREE.Group());
  for(let t=0;t<1.2;t+=.05){ink.begin();hits.update(ink,.05,false);}
  assert.equal(hits.shots.length,0);
  hits.add({xyz,hit:{id:2,targetId:'boar',actual:3,extent:1.2}},e);
  assert.equal(hits.shots[0].drops.length,0);
  ink.dispose();
});
