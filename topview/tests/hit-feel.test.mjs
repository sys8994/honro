import test from 'node:test';import assert from 'node:assert/strict';
import {HIT,HitStop,blowBeat,blowWeight,leanAt} from '../src/hit-feel.mjs';
import {CameraImpacts,SHAKE} from '../src/world3d-camera-impact.mjs';
import {TargetReactions} from '../src/world3d-hit-vfx.mjs';
import {spherePoints} from '../src/world3d-skill-geometry.mjs';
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
const view={w:1600,h:1000},flat=p=>({x:800+p.x*50,y:500-p.z*50,depth:9}),at={x:0,y:0,z:1};
// One 연참: each cut with the force its rule gives it, at the time it lands.
function flurry(hits,{fps=60,bodies=1,guarded=false,lens=view}={}){
  const shake=new CameraImpacts(),battle={},cuts=[[.16,.35],[.39,.35],[.73,1.5]],peaks=[0,0,0];let held=0;
  const starts=[];
  for(let i=0,k=0;i<fps*1.2;i++){
    const t=i/fps;
    for(;k<3&&cuts[k][0]<=t;k++)if(hits[k])for(let n=0;n<bodies;n++){
      const beat=blowBeat({blow:{direct:true,stroke:{index:k,count:3,force:cuts[k][1]}},weight:.4,guarded});
      held+=beat.holds?1:0;
      shake.recordBlow({point:at,direction:{x:k===1?-1:1,y:0,z:0},accent:beat.accent,cast:7,beat:beat.beat},battle);
      shake.recordImpulse({impulse:80*cuts[k][1]/.35,xyz:at,shot:7},battle);
    }
    const p=shake.sample(1/fps,lens,p=>({...flat(p),x:lens.w/2+p.x*50,y:lens.h/2}),false),size=Math.hypot(p.x,p.y);
    if(k&&size>0)peaks[k-1]=Math.max(peaks[k-1],size);
    starts.push(shake.starts);
  }
  return {peaks,held,starts:starts.at(-1),rest:shake.pulses.length};
}
test('연참은 닿은 칼마다 한 번, 1 · 1 · 1.8의 무게로 울리고 마지막 칼만 시간을 붙든다',()=>{
  for(const fps of [30,60]){
    const {peaks:[a,b,c],held,starts,rest}=flurry([1,1,1],{fps});
    assert.equal(starts,3);assert.equal(held,1);assert.equal(rest,0);
    assert.ok(Math.abs(a-b)<.6&&c/a>1.5&&c/a<2.1,`${fps}: ${a} ${b} ${c}`);
  }
  const small=flurry([1,1,1],{lens:{w:390,h:844}});
  assert.ok(small.peaks[2]/small.peaks[0]>1.6&&small.peaks[2]<=Math.min(SHAKE.capMax,390*SHAKE.capRatio));
});
test('빗나간 칼은 울리지 않고, 한 칼이 여럿을 베어도 한 번이며, 막힌 칼은 짧게 버틴다',()=>{
  assert.deepEqual([flurry([1,0,1]).starts,flurry([1,1,0]).starts,flurry([0,0,0]).starts],[2,2,0]);
  assert.equal(flurry([1,0,1]).peaks[1],0);assert.equal(flurry([1,1,0]).held,0);
  const one=flurry([1,1,1]),three=flurry([1,1,1],{bodies:3});
  assert.equal(three.starts,3);assert.deepEqual(three.peaks,one.peaks);
  const guard=flurry([1,1,1],{guarded:true});
  assert.ok(guard.held===0&&guard.peaks[0]<one.peaks[0]*.6&&guard.peaks[0]>0);
});
test('a volley knocks once until something plainly heavier lands, and keeps clear of other casts',()=>{
  const shake=new CameraImpacts(),battle={},kick=(accent,cast)=>{shake.recordBlow({point:at,direction:{x:1,y:0,z:0},accent,cast},battle);shake.sample(1/60,view,flat,false);return shake.starts;};
  assert.deepEqual([kick(1,1),kick(1,1),kick(1.1,1)],[1,1,1]);
  assert.equal(kick(1.45,1),2);assert.equal(kick(1,2),3);
});
test('a wave that reaches bodies knocks lightly and once, and never on top of an explosion',()=>{
  const wave=blowBeat({blow:{direct:false},weight:.2});assert.ok(!wave.holds&&wave.accent<.7);
  const shake=new CameraImpacts(),battle={},hit=()=>{shake.recordBlow({point:at,direction:{x:1,y:0,z:0},...wave,cast:4,wave:true},battle);shake.sample(1/60,view,flat,false);return shake.starts;};
  assert.deepEqual([hit(),hit(),hit()],[1,1,1]);
  const blast=new CameraImpacts();
  blast.recordBlow({point:at,direction:{x:1,y:0,z:0},...wave,cast:5,wave:true},battle);
  blast.recordImpulse({impulse:600,xyz:at,shot:5},battle);blast.sample(1/60,view,flat,false);
  assert.ok(blast.starts===1&&blast.pulses.every(p=>!p.along));
});
test('the front of 동심파 is drawn where the wave is now, over the ground it crosses',()=>{
  const shape={at:{x:5,y:5,z:1},radius:8},floor=({x})=>x>7?.4:0;
  for(const r of [2,4,8])for(const p of spherePoints(shape,r,{floor,lift:.07})){
    assert.ok(Math.abs(Math.hypot(p.x-5,p.y-5,p.z-1)-r)<.12&&p.open);
    assert.ok(Math.abs(p.z-.07-floor(p))<.02||Math.abs(p.x-7)<.5);
  }
  const walled=spherePoints(shape,6,{floor,wall:i=>i<12?3:Infinity});
  assert.ok(!walled[3].open&&walled[30].open);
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
  // A wave shoves the body it meets; nothing went into it.
  hits.add({xyz,hit:{id:3,targetId:'boar',actual:20,extent:1.2,direction:{x:1,y:0,z:0},blow:{direct:false}}},e);
  assert.ok(hits.shots.every(shot=>!shot.drops.length));
  ink.dispose();
});
test('돌격이 가르는 몸마다 제 박자로 울린다',()=>{
  const beats=[1,2,3].map(pass=>blowBeat({blow:{direct:true,pass},weight:.3}));
  assert.deepEqual(beats.map(b=>b.beat),[1,2,3]);assert.ok(beats.every(b=>b.holds));
  const shaken=new CameraImpacts();
  assert.ok(beats.every(b=>shaken.admit('dash',5,b.beat)));
  assert.equal(shaken.admit('dash',5,3),false);
});
test('the heavy last cut holds longest even on a body it barely wounds',()=>{
  const [light,,heavy]=[.35,.35,1.5].map((force,index)=>blowBeat({blow:{direct:true,stroke:{index,count:3,force}},weight:.05}));
  assert.equal(light.weight,.05);assert.equal(heavy.weight,1);
  const stop=new HitStop();stop.strike(heavy);assert.ok(Math.abs(stop.left-HIT.hold-HIT.heavy)<1e-9);
  assert.equal(blowBeat({blow:{direct:true,stroke:{index:2,count:3,force:1.5}},weight:0,guarded:true}).weight,0);
});
