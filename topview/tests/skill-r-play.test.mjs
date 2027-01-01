// SKILL-R 플레이 검수 반영: 시전 방식, 시차, 여러 매혼령, 질주와 도약의 예고, 이름과 소리의 정본.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {C,fixture,tick} from './descendant-contact-fixture.mjs';

const scale=C.COMBAT_UNITS_PER_METER;
const near=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<=e,`${a} vs ${b}`);
const source=path=>readFile(new URL('../../'+path,import.meta.url),'utf8');
function make(id,rank=8,options={}){
  const f=fixture(id,options);f.b.physics=C.makePhysics({gravity:{x:0,y:0}});
  f.owner.loadout=[id];f.owner.ranks={[id]:rank};return f;
}
const again=f=>{Object.assign(f.owner,{acted:false,cooldowns:{},focus:10000});Object.assign(f.b,{phase:'aim',active:'caster',side:0});};
const run=(f,seconds)=>{for(let i=0;i<seconds*30;i++){C.stepEffects(f.e,1/30);tick(f);}};

test('정심과 반향령만 조준과 충전 없이 시전한다',()=>{
  const instant=Object.values(C.SKILLS).filter(s=>/^[AMSO]\d\d$/.test(s.id)&&C.instantCast(s)).map(s=>s.id).sort();
  assert.deepEqual(instant,['A10','O15']);
});

test('반향령은 소단이 쏜 0.3초 뒤부터 0.2초씩 늦게 따라 쏜다',()=>{
  const f=make('O15',8,{targetAt:{x:60,y:10,z:0}}),count=C.echoRule(8).count;
  for(let i=0;i<count;i++){again(f);assert.ok(f.e.fire('O15',0,.2,false,0));run(f,1);f.e.finishAction(true);}
  again(f);f.owner.ranks.O04=8;f.owner.loadout=['O15','O04'];
  assert.ok(f.e.fire('O04',0,.6,false,10));
  const shots=f.b.projectiles.filter(p=>p.echoSource),released=new Map();
  assert.equal(shots.length,count);assert.ok(count>1);
  const at=new Map(shots.map(p=>[p.id,{...p.xyz}]));
  for(let i=1;i<=40;i++){
    tick(f);
    for(const p of shots)if(!released.has(p.id)){
      if(p.echoDelay)assert.deepEqual([p.xyz.x,p.xyz.y,p.xyz.z],Object.values(at.get(p.id)).slice(0,3),'기다리는 혼은 움직이지 않는다');
      else released.set(p.id,i/30);
    }
  }
  [...released.values()].sort((a,b)=>a-b).forEach((t,i)=>near(t,C.ECHO_LAG+i*C.ECHO_STAGGER,1/30+1e-6));
  // 비행 카메라가 전투를 두 배로 흘리면 전투 시계로는 두 배를 기다려 화면의 시차가 같다.
  const held={echoDelay:C.ECHO_LAG,echoSource:'',skill:'O04',owner:'caster'};f.e.presentationRate=()=>2;
  let ticks=0;while(held.echoDelay){f.e.holdEcho(held,1/30);ticks++;}
  near(ticks/30,C.ECHO_LAG*2,1/30+1e-6);
});

test('역천령은 1경지에도 세 턴, 8경지에 여섯 턴을 띄운다',()=>{
  const turns=Array.from({length:8},(_,i)=>C.hoistRule(i+1).rounds);
  assert.equal(turns[0],3);assert.equal(turns[7],6);
  for(let i=1;i<8;i++)assert.ok(turns[i]>=turns[i-1]);
});

test('매혼령은 여럿이 함께 서고 걸린 적마다 벤 자리를 알린다',()=>{
  const f=make('O13',8,{targetAt:{x:16,y:10,z:0}}),events=[],sounds=[];
  const emit=f.e.emit.bind(f.e);f.e.emit=(type,e)=>{if(type==='fx')events.push(e.name);return emit(type,e);};
  const sound=f.e.skillSound.bind(f.e);f.e.skillSound=(phase,...rest)=>{sounds.push(phase);return sound(phase,...rest);};
  for(const [x,y] of [[23,10],[22,10.3]]){
    const u=f.e.spawnSummon(f.owner,'sew',x*scale,y*scale,8,'O13');f.e.worldBodies.place(u,{x,y,z:0},true);
  }
  assert.equal(f.b.units.filter(u=>u.summonKind==='sew'&&!u.dead).length,2);
  const hp=f.target.hp;f.e.pullThreads(f.owner);
  assert.ok(f.target.hp<hp);
  assert.equal(events.filter(n=>n==='soulThread').length,2);assert.equal(events.filter(n=>n==='threadCut').length,2);
  assert.equal(sounds.filter(p=>p==='pierce').length,2);assert.ok(sounds.includes('launch'));
  // 가장 낮은 경지의 소단도 기력 한 통으로 둘을 잇달아 세울 수 있어야 여럿이 선다.
  const g=make('O13',1,{targetAt:{x:60,y:10,z:0}}),before=g.owner.focus;assert.ok(g.e.fire('O13',0,.4,false,0));
  const paid=before-g.owner.focus||g.b.cast.cost;
  assert.ok(paid>0&&paid*2<=C.heroStats(C.defaults().heroes.occultist,'occultist').mp,`${paid}`);
});

test('질주의 예고는 고도각과 무관하고 나는 돌진은 수평을 겨눠도 높이 뜬다',()=>{
  const fly=(id,pitch)=>{const f=make(id,8,{targetAt:{x:10,y:40,z:0}}),p=f.e.predict(f.owner,C.SKILLS[id],0,1,undefined,true,true,pitch);
    const points=p.points.map(q=>q.xyz).filter(Boolean),from=f.e.actorWorld(f.owner);
    return {reach:Math.hypot(p.xyz.x-from.x,p.xyz.y-from.y),top:Math.max(...points.map(q=>q.z))-from.z};};
  for(const id of ['S01','S15','S09']){
    const [low,flat,high]=[-40,0,40].map(a=>fly(id,a));
    near(low.reach,flat.reach,1e-3);near(high.reach,flat.reach,1e-3);near(high.top,low.top,1e-3);
    assert.ok(flat.top<2.2,`${id} ${flat.top}`);
  }
  for(const id of ['S06','S04','S13']){const flight=fly(id,0);assert.ok(flight.reach>=9&&flight.top>=1.3,`${id} ${JSON.stringify(flight)}`);}
});

test('모든 영웅 기예의 소리는 유한한 값만 낸다',()=>{
  let heard=0;
  for(const id of Object.keys(C.PLAYER_SKILL_AUDIO))for(const phase of ['launch','charge','flight','hit','block','pierce','miss','field'])
    for(const autonomous of [false,true])for(const rank of [1,8])for(const sourceKind of [undefined,'sew','echo']){
      const cue=C.skillAudioCue({skill:id,phase,autonomous,rank,sourceKind,power:1,speed:10});if(!cue)continue;heard++;
      for(const [key,value] of Object.entries(cue))if(typeof value==='number')assert.ok(Number.isFinite(value),`${id} ${phase} ${key} ${value}`);
    }
  assert.ok(heard>200);
});

test('기예 이름은 SKILLS 한곳에서만 오고 옛 이름은 화면 문구에 남지 않는다',async()=>{
  assert.ok(!/skillNames\s*[:=]/.test(await source('shared/runtime/content.js')));
  const retired=['쇠망부','회신참','혼인부'];
  const files=['shared/runtime/content.js','shared/runtime/main.js','shared/runtime/action-prompts.js','shared/runtime/tooltips.js','shared/runtime/training.js',
    'shared/engine/src/equipmentData.ts','shared/engine/src/skillLore.ts','topview/src/armory-copy.mjs','topview/src/armory-views.mjs'];
  const names=new Set(Object.values(C.SKILLS).map(s=>s.name));
  for(const file of files){const text=await source(file);for(const name of retired)if(!names.has(name))assert.ok(!text.includes(name),`${file} ${name}`);}
});
