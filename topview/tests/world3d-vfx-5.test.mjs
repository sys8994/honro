import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs/promises';
import {activeGrowth,passiveGrowth,vfxProfile,passiveVfxProfile} from '../src/world3d-vfx-profile.mjs';
import {flightProfile,FlightHistory} from '../src/world3d-vfx-flight.mjs';
import {cameraImpulse} from '../src/world3d-camera-impact.mjs';
import {hitAppearance,TargetReactions} from '../src/world3d-hit-vfx.mjs';
import {supportVisual} from '../src/world3d-vfx-support.mjs';
import {WorldInk} from '../src/world3d-vfx-ink.mjs';
import {THREE} from '../characters/world-api.mjs';

const root=new URL('../../',import.meta.url);
const manifest=JSON.parse(await fs.readFile(new URL('topview/generated/native.json',root)));
await import(new URL(manifest.modules.find(p=>p.startsWith('topview/generated/core.')),root));
const C=globalThis.HONRO_CORE;
const neutral=['width','size','impactSize','alpha','glow','kick'];

test('sixty real player talents grow monotonically, basics and passive policy are explicit',()=>{
  const records=C.TALENTS;
  assert.deepEqual(Object.keys(activeGrowth).sort(),records.filter(r=>!r.passive).map(r=>r.id).sort());
  assert.deepEqual(Object.keys(passiveGrowth).sort(),records.filter(r=>r.passive).map(r=>r.id).sort());
  for(const {id,maxRank} of records.filter(r=>!r.passive)){
    assert.equal(maxRank,8);
    const profiles=Array.from({length:maxRank},(_,i)=>vfxProfile(id,{rank:i+1}));
    const s=C.SKILLS[id];
    const flight=profiles.map((_,i)=>flightProfile({skill:id,skillRank:i+1,mode:s.mode}));
    assert.ok(neutral.some(key=>profiles[7][key]>profiles[0][key])||flight[7]?.tau>flight[0]?.tau,id);
    for(const key of neutral)for(let i=1;i<profiles.length;i++){
      assert.ok(profiles[i][key]>=profiles[i-1][key]&&profiles[i][key]<=1.45,id+' '+key);
    }
  }
  for(const id of ['A01','M01','S00','O01']){
    const p={skill:id,mode:C.SKILLS[id].mode,skillRank:1};
    assert.deepEqual(flightProfile(p),flightProfile({...p,skillRank:8}),id);
  }
  for(const id of Object.keys(passiveGrowth))assert.equal(passiveVfxProfile(id,0),null);
  assert.equal(flightProfile({skill:'O01',mode:'spirit',skillRank:8}).tau,2);
  assert.equal(flightProfile({skill:'O16',mode:'convergeSpirit',skillRank:8}).tau,2);
});

test('rank, place tint, equipment and mastery compose independently of physical values',()=>{
  const base=vfxProfile('O02',{rank:5});
  const site=vfxProfile('O02',{rank:5,environment:'gwirim'});
  assert.equal(site.width,base.width);
  assert.equal(site.alpha,base.alpha);
  assert.equal(site.palette.tint,0xa283c5);
  assert.equal(vfxProfile('M06',{rank:5,environment:'gwirim'}).palette,undefined);
  assert.equal(vfxProfile('O02',{rank:5,gear:{fired:false,accent:0x404040}}).accent,undefined);
  assert.equal(vfxProfile('O02',{rank:5,environment:'gwirim',gear:{fired:true,accent:0x404040}}).accent,0x404040);
  assert.equal(vfxProfile('O02',{rank:8,mastery:{fired:true,width:1.38}}).rank,8);
  const shape={kind:'slash',at:{x:0,y:0,z:0},radius:1.88,angle:0,span:1.55,skill:'S03'};
  const ink=new WorldInk(new THREE.Group()),before=JSON.stringify(shape);
  ink.begin();ink.shape(shape,.1,vfxProfile('S03',{rank:1}));
  const count=ink.count;
  const alpha=ink.paint.array.slice(0,count*4);
  ink.begin();ink.shape(shape,.1,vfxProfile('S03',{rank:8}));
  assert.equal(ink.count,count);
  assert.ok(ink.paint.array.some((n,i)=>i<count*4&&i%4===3&&n>alpha[i]));
  assert.equal(JSON.stringify(shape),before);
  ink.dispose();
  const at={x:1,y:2,z:3},bolt={name:'lightningBolt',xyz2:at,impact:{skill:'M05',id:1,rank:8}};
  assert.ok(cameraImpulse(bolt).peak>cameraImpulse(bolt,false).peak);
  assert.equal(cameraImpulse(bolt).point,at);
});

test('flight and receiver snapshots ignore later selections and ambiguous planar positions',()=>{
  const track=new FlightHistory(),point={x:0,y:0,z:1};
  const p={skill:'O16',mode:'convergeSpirit',id:1,skillRank:8};
  track.record(p,point,0);
  const row=track.rows.get(1);
  assert.equal(row.profile.tau,2);
  assert.equal(row.profile.rank,8);
  const a={id:'a',x:12,y:31,h:19},b={...a,id:'b'};
  const e={usesWorldCombat:true,b:{units:[a,b]},unit:id=>id==='b'?b:a};
  assert.equal(supportVisual(e,{name:'ring',color:'#b4d8d1',x:12,y:25}),null);
  assert.equal(supportVisual(e,{name:'ring',actorVisual:{targetId:'b',kind:'ward',skill:'MP04',rank:6}}).rank,6);
});

test('target reaction palettes follow the actual model and zero or repeated HP receipts are ignored',()=>{
  const units=new Map(['hound','boar','ghost','crow','bat','warden'].map((id)=>[id,{id,side:1,cls:'knight',honroVariant:id}]));
  const b={},e={b,unit:id=>units.get(id)};
  const art=[...units.values()].map(u=>hitAppearance(u,b));
  assert.deepEqual(art.map(x=>x.profile),['soft','soft','spirit','air','air','hard']);
  assert.equal(new Set(art.map(x=>x.rgb)).size,6);
  const hits=new TargetReactions(),xyz={x:1,y:2,z:4};
  const ev=(targetId,id,actual=5)=>({xyz,hit:{id,targetId,actual,extent:1.4}});
  hits.add(ev('boar',1,0),e);
  hits.add(ev('boar',1),e);
  hits.add(ev('boar',1),e);
  hits.add(ev('boar',2),e);
  hits.add(ev('crow',3),e);
  assert.equal(hits.shots.length,2);
  assert.deepEqual(hits.shots[1].at,xyz);
  const ink=new WorldInk(new THREE.Group());
  ink.begin();assert.ok(hits.update(ink,.085,false)>0);
  assert.equal(hits.shots[0].age,0,'a late first frame must draw the full hit');
  hits.update(ink,.085,false);
  hits.add(ev('boar',4),e);
  assert.equal(hits.shots.length,3);
  hits.clear();
  assert.equal(hits.update(ink,0,false),0);
  ink.dispose();
});
