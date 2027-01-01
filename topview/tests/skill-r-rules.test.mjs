// SKILL-R: 기예마다의 고유 규칙을 정식 전투 엔진에서 확인한다. 수치는 skillRules.ts가 정한 값을 읽어 비교한다.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {C,copy,fixture,tick} from './descendant-contact-fixture.mjs';

const scale=C.COMBAT_UNITS_PER_METER;
const near=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<=e,`${a} vs ${b}`);
function make(id,options={},rank=8){
  const f=fixture(id,options);
  // 정식 전투처럼 옛 평면 중력을 끈다.
  if(!options.saved)f.b.physics=C.makePhysics({gravity:{x:0,y:0}});
  f.owner.loadout=[id];f.owner.ranks={[id]:rank,...options.ranks};f.hits=[];
  const hurt=f.e.hurt.bind(f.e);
  f.e.hurt=(u,...rest)=>{const before=u.hp,out=hurt(u,...rest);if(before!==u.hp)f.hits.push([u.id,before-u.hp]);return out;};
  return f;
}
const resume=(f,id)=>{const out=fixture(id,{saved:copy(f.b)});out.owner=out.e.unit('caster');out.target=out.e.unit('target');return out;};
let serial=0;
function add(f,at,more={}){
  const d=globalThis.HonroWorld.archetypes.human;
  const u=C.makeUnit(more.cls??'knight',more.side??1,at.x*scale,at.y*scale,{id:'extra'+(++serial),honroVariant:more.side===0?undefined:'human',
    h:d.h,r:d.r,hp:10000,maxHp:10000,armor:0,awake:true,...more});
  u.y+=u.h*.5;f.b.units.push(u);f.e.worldBodies.place(u,{z:0,...at},true);return u;
}
function run(f,seconds,each){
  for(let i=0;i<seconds*30;i++){
    for(const u of f.b.units)if(u.meleeAction)C.tickWarrior(f.e,1/30);
    C.stepEffects(f.e,1/30);tick(f);each?.(i);
  }
}
const dealt=(f,id)=>f.hits.filter(h=>h[0]===id).reduce((n,h)=>n+h[1],0);
/** 예고가 표적을 맞힌다고 답하는 세기와 고도각을 찾는다. */
function aim(f,target=f.target){
  const s=C.SKILLS[f.id],range=f.e.aimElevation(f.owner,s);let best;
  for(const power of [.2,.35,.5,.65,.8,1])for(let pitch=range?.min??0;pitch<=(range?.max??0);pitch+=3){
    const pred=f.e.predict(f.owner,s,0,power,target,true,false,pitch);
    const miss=(pred.highlighted??pred.affected)?.includes(target.id)?0:pred.closest??1e9;
    if(!best||miss<best.miss)best={miss,power,pitch};
    if(!miss)return best;
  }
  return best;
}
function shoot(f,seconds,target){const a=aim(f,target);assert.ok(f.e.fire(f.id,0,a.power,false,a.pitch));run(f,seconds);return a;}
const height=u=>u.hpx.position.z;

test('감아쏘기는 미리 감은 쪽으로 휘고 같은 조준의 예고도 함께 휜다',()=>{
  const f=make('A09',{targetAt:{x:80,y:80,z:0}}),ends=[1,-1].map(side=>{
    f.owner.airSpin=side;return f.e.predict(f.owner,C.SKILLS.A09,0,.6,null,true,true,8).xyz.y-10;
  });
  assert.ok(ends[0]*ends[1]<0&&Math.abs(ends[0])>1,'좌우가 뒤집힌 곡선');
  near(ends[0],-ends[1],.4); // 활을 쥔 손의 자리만큼만 다르다
});

test('독은 라운드마다 최대 체력에 비례하고 정한 횟수에서 끝난다',()=>{
  const f=make('A07',{targetAt:{x:17,y:10,z:0}}),rule=C.poisonRule(8);shoot(f,2);
  assert.equal(f.target.poison.left,rule.ticks);
  const g=resume(f,'A07');let ticks=0;
  for(let i=0;i<rule.ticks+2;i++){const before=g.target.hp;g.e.newRound();if(g.target.hp<before){ticks++;near(before-g.target.hp,g.target.maxHp*rule.fraction,1);}}
  assert.equal(ticks,rule.ticks);assert.equal(g.target.poison,undefined);
});

test('살흔은 직접 맞은 살만 세고 행동마다 한 번, 쌓인 만큼 되살아난다',()=>{
  const f=make('A01',{targetAt:{x:17,y:10,z:0},ranks:{AP05:8}}),echoes=[];
  for(let i=0;i<4;i++){
    Object.assign(f.owner,{acted:false});Object.assign(f.b,{phase:'aim',active:'caster',side:0});f.hits.length=0;
    shoot(f,1);echoes.push(f.hits.length);
    assert.equal(f.target.wounds.caster.count,i+1);
  }
  assert.deepEqual(echoes,[1,2,2,2]);
});

test('빙호에 언 적은 제힘으로 걷지 못하고 다음 자기 차례 뒤에 풀린다',()=>{
  const f=make('M02',{targetAt:{x:15,y:10,z:0}});shoot(f,5);
  assert.ok(f.target.frozen&&C.rooted(f.e,f.target));assert.equal(f.target.moveLeft,0);
  const g=resume(f,'M02');assert.ok(C.rooted(g.e,g.target));
  C.finishActorEffects(g.e,g.target);assert.equal(C.rooted(g.e,g.target),false);
});

test('선풍호의 바람은 저장을 건너 이어지고 정한 피해 횟수를 넘지 않는다',()=>{
  const f=make('M13',{targetAt:{x:17,y:10,z:0}});f.e.fire('M13',0,.5,false,10);
  for(let i=0;i<240&&!f.b.whirls?.length;i++)run(f,1/30);
  assert.equal(f.b.whirls.length,1);run(f,2);
  assert.ok(height(f.target)>1,'바람이 몸을 띄운다');
  const g=resume(f,'M13');g.hits=[];
  const hurt=g.e.hurt.bind(g.e);let later=0;g.e.hurt=(u,...rest)=>{const hp=u.hp,out=hurt(u,...rest);if(rest[6]==='M13'||u.hp<hp)later++;return out;};
  run(g,6);
  assert.ok(!g.b.whirls?.length&&!g.b.hpxWinds?.length,'끝난 바람은 흔적을 남기지 않는다');
  const windHits=f.hits.filter(h=>h[0]==='target').length;
  assert.ok(windHits+later<=C.whirlRule(8).ticks+3,`${windHits}+${later}`);
});

test('경신부는 유효 질량을 낮추고 넘어온 충격량을 시전별 누계로 한 번만 정산한다',()=>{
  const f=make('O06',{targetAt:{x:16,y:10,z:0}}),before=f.e.worldBodies.profile(f.target).mass;shoot(f,2);
  const rule=C.lightnessRule(8);near(f.e.worldBodies.profile(f.target).mass/before,rule.mass,1e-6);
  f.hits.length=0;
  // 같은 1,000 N·s를 한 번에 받든 백 번에 나눠 받든 총 피해가 같다.
  const settle=parts=>{
    const g=resume(f,'O06');let paid=0;const hurt=g.e.hurt.bind(g.e);
    g.e.hurt=(u,d,...rest)=>{paid+=d;return hurt(u,d,...rest);};
    for(let i=0;i<parts;i++){C.lightnessImpulse(g.e,g.target,{owner:'caster',skill:'M13',shot:91},1000/parts);C.stepEffects(g.e,1/30);}
    for(let i=0;i<90;i++)C.stepEffects(g.e,1/30);
    return paid;
  };
  assert.equal(settle(1),Math.floor(10*rule.damage));assert.equal(settle(100),settle(1));
});

test('역천령은 들어 올린 채 이어지고 내려놓을 때의 실제 낙하가 피해를 준다',()=>{
  const f=make('O03',{targetAt:{x:16,y:10,z:0}});shoot(f,4);
  assert.ok(f.target.hoist);const top=height(f.target);assert.ok(top>4,'목표 높이까지 오른다 '+top);
  const g=resume(f,'O03');let fall=0;const hurt=g.e.hurt.bind(g.e);
  g.e.hurt=(u,...rest)=>{const hp=u.hp,out=hurt(u,...rest);if(u.id==='target')fall+=hp-u.hp;return out;};
  run(g,.5);near(height(g.target),top,.6);
  for(let i=0;i<C.hoistRule(8).rounds;i++)g.e.newRound();
  assert.equal(g.target.hoist,undefined);run(g,4);
  assert.ok(height(g.target)<.3&&fall>0,'떨어져 다친다');
});

test('검막은 막을 수 있는 수만큼만 적탄을 베고 라운드가 다하면 걷힌다',()=>{
  const f=make('S14',{targetAt:{x:80,y:80,z:0}});assert.ok(f.e.fire('S14',0,0,false,0));run(f,1);
  const rule=C.bladeScreenRule(8,0);assert.equal(f.b.screens[0].left,rule.blocks);
  const g=resume(f,'S14');g.e.finishAction(true);
  const archer=add(g,{x:22,y:10},{id:'bow',cls:'archer',loadout:['LA01'],focus:1000,maxFocus:1000});
  Object.assign(g.b,{active:'bow',side:1,phase:'enemy'});
  const hp=g.owner.hp;let cut=0;g.e.onEvent=ev=>{if(ev.type==='fx'&&ev.name==='screenCut')cut++;};
  assert.ok(g.e.fireFor(archer,'LA01',180,.7,true));run(g,2);
  assert.equal(cut,1);assert.equal(g.b.screens[0].left,rule.blocks-1);assert.equal(g.owner.hp,hp);
  for(let i=0;i<rule.rounds;i++)g.e.newRound();
  assert.equal(g.b.screens,undefined);
});

test('다중 평면 연참은 세 칼면이 각각 한 번씩 닿는다',()=>{
  const f=make('S07',{targetAt:{x:11.5,y:10,z:0}});assert.ok(f.e.fire('S07',0,.6,false,0));run(f,2);
  assert.equal(f.hits.filter(h=>h[0]==='target').length,C.COMBO_CUTS.length);
});

test('파진연격은 지나는 몸과 착지 자리를 따로 베고 휘겸은 그 자리에 남는다',()=>{
  const rule=C.crossfallRule(8),f=make('S13',{targetAt:{x:13,y:10.3,z:0}});
  const landing=add(f,{x:10+rule.distance+1.5,y:10});f.e.worldBodies.place(f.target,{x:11.6,y:10.4,z:0},true);
  assert.ok(f.e.fire('S13',0,1,false,45));run(f,4);
  assert.ok(dealt(f,'target')>0&&dealt(f,landing.id)>0,JSON.stringify(f.hits));
  assert.equal(f.owner.breach,undefined);assert.ok(f.owner.hpx.position.x>14);
});

test('결사일섬은 앞선 한 명만 꿰고 칼끝에서만 방어를 뚫는다',()=>{
  const reach=x=>{const f=make('S02',{targetAt:{x,y:10,z:0}});f.target.armor=.5;f.owner.hp=5000;
    const behind=add(f,{x:x+.9,y:10});f.e.fire('S02',0,1,false,0);run(f,2);assert.equal(dealt(f,behind.id),0);
    near(5000-f.owner.hp,Math.floor(5000*C.THRUST.life),1);return dealt(f,'target');};
  const close=reach(11.2);let tip=0;for(const x of [12.4,12.6,12.8,13])tip=Math.max(tip,reach(x));
  assert.ok(close>0&&tip>close*1.2,`${close} ${tip}`);
});

test('지박부에 묶인 적이 쓰러진 자리는 피해를 주는 땅이 되고 라운드가 지나면 사라진다',()=>{
  const f=make('O10',{targetAt:{x:16,y:10,z:0}});shoot(f,2);assert.ok(C.rooted(f.e,f.target));
  const other=add(f,{x:17.5,y:10});f.e.hurt(f.target,1e6,'caster',true);run(f,1);
  assert.equal(f.b.graves.length,1);
  const g=resume(f,'O10'),near2=g.e.unit(other.id),hp=near2.hp;g.e.newRound();assert.ok(near2.hp<hp);
  for(let i=0;i<C.earthbindRule(8).fieldRounds;i++)g.e.newRound();
  assert.equal(g.b.graves,undefined);
});

test('섭혼부는 약해진 적을 편으로 돌리고 정한 행동 수를 지닌다',()=>{
  const f=make('O09',{targetAt:{x:16,y:10,z:0}});shoot(f,2);
  assert.equal(f.target.enthrall.actions,C.enthrallRule(8).actions);assert.equal(f.e.allegiance(f.target),0);
  const g=resume(f,'O09');assert.equal(g.e.allegiance(g.target),0);
});

test('반향령은 정한 수까지만 서고 직접 쏜 혼행을 제 자리에서 되풀이한다',()=>{
  const f=make('O15',{targetAt:{x:16,y:10,z:0},ranks:{O04:8}});f.owner.loadout=['O15','O04'];
  const rule=C.echoRule(8);
  for(let i=0;i<rule.count+2;i++){
    Object.assign(f.owner,{acted:false,cooldowns:{},focus:10000});Object.assign(f.b,{phase:'aim',active:'caster',side:0});
    assert.ok(f.e.fire('O15',0,.2,false,0));run(f,2);f.e.finishAction(true);
  }
  const echoes=()=>f.b.units.filter(u=>u.summonKind==='echo'&&!u.dead);
  assert.equal(echoes().length,rule.count);
  const hp=echoes()[0].hp;f.e.hurt(echoes()[0],500,'target',true);assert.equal(echoes()[0].hp,hp,'반향령은 맞지 않는다');
  Object.assign(f.owner,{acted:false});Object.assign(f.b,{phase:'aim',active:'caster',side:0});
  const a=(f.id='O04',aim(f));assert.ok(f.e.fire('O04',0,a.power,false,a.pitch));
  assert.equal(f.b.projectiles.filter(p=>p.echoSource).length,rule.count);
});

test('패시브: 만파는 여분의 기력이 있을 때만, 여세는 남긴 걸음만큼, 잔혼은 셋이 찬 다음 혼행 하나를 거든다',()=>{
  const m=make('M14',{ranks:{MP03:8}}),cost=100;
  m.owner.focus=1000;const charge=C.waveCharge(m.owner,C.SKILLS.M14,cost);assert.equal(charge.cost,105);near(charge.damage,1+C.waveReserve(8).damage*10);
  m.owner.focus=104;assert.equal(C.waveCharge(m.owner,C.SKILLS.M14,cost),null);
  const k=make('S03',{ranks:{SP04:8}});k.owner.moveLeft=0;const flat=C.passivePower(k.e,k.owner,C.SKILLS.S03,10);
  k.owner.moveLeft=10*C.MOVE_PER_METRE;near(C.passivePower(k.e,k.owner,C.SKILLS.S03,10)/flat,1+10*C.momentumPerMetre(8));
  const o=make('O04',{ranks:{OP05:8}});o.owner.soulRemnants=2;assert.equal(C.freeSpirit(o.owner,C.SKILLS.O04),false);
  o.owner.soulRemnants=3;assert.ok(C.freeSpirit(o.owner,C.SKILLS.O04));assert.equal(C.freeSpirit(o.owner,C.SKILLS.O15),false);
  shoot(o,2);assert.ok((o.owner.soulRemnants??0)<3,'강화한 혼행이 잔혼을 쓴다');
});

test('패시브: 분혼은 소환령의 남은 체력만큼만 나누고 혼맥은 부적마다 정한 턴만 늘린다',()=>{
  const alone=make('O12',{ranks:{OP03:8}});alone.e.hurt(alone.owner,100,'target',true);const full=10000-alone.owner.hp;
  const f=make('O12',{ranks:{OP03:8}});
  const ghost=f.e.spawnSummon(f.owner,'lantern',11*scale,10*scale,8,'O12');Object.assign(ghost,{hp:7,maxHp:1000,armor:0,shield:0});
  const before=f.owner.hp;f.e.hurt(f.owner,100,'target',true);
  assert.ok(ghost.hp<=0||ghost.dead);near(before-f.owner.hp,full-7,1.01);
  const c=make('O06',{targetAt:{x:16,y:10,z:0},ranks:{OP02:8}});shoot(c,2);const until=c.target.lightness.until;
  C.extendCharms(c.e,c.target,'caster','a');C.extendCharms(c.e,c.target,'caster','a');assert.equal(c.target.lightness.until,until+1);
  for(const key of 'bcdefg')C.extendCharms(c.e,c.target,'caster',key);
  assert.equal(c.target.lightness.until,until+C.charmExtension(8));
});

test('쓰러진 몸에는 상태가 남지 않고 모든 패시브 경지는 표시 수치를 바꾼다',()=>{
  const f=make('A07',{targetAt:{x:17,y:10,z:0},ranks:{AP05:8}});shoot(f,2);assert.ok(f.target.poison);
  f.e.hurt(f.target,1e6,'caster',true);run(f,.5);f.e.newRound();
  for(const key of ['poison','weaken','frozen','lightness','hoist','wounds'])assert.equal(f.target[key],undefined,key);
  for(const t of C.TALENTS.filter(t=>t.passive))for(let r=1;r<=8;r++)
    assert.notEqual(JSON.stringify(C.skillEffectRows(t.id,r)),JSON.stringify(C.skillEffectRows(t.id,r-1)),t.id+' '+r);
});

test('식혼령은 둘레의 적을 삼켜 받은 피해를 갈라 주고 기한이 지나면 놓아준다',()=>{
  const f=make('O14',{targetAt:{x:16,y:10,z:0}}),other=add(f,{x:16.8,y:10.6}),free=add(f,{x:30,y:12});
  shoot(f,3);
  const prison=f.b.units.find(u=>u.summonKind==='eater');assert.ok(prison);
  assert.deepEqual([f.target,other,free].map(u=>u.eaterCapturedBy),[prison.id,prison.id,undefined]);
  const g=resume(f,'O14'),again=g.e.unit(prison.id),hp=g.target.hp,free2=g.e.unit(free.id);
  assert.equal(g.target.eaterCapturedBy,again.id);
  const before=again.hp;g.e.hurt(again,60,'caster',true);
  assert.equal(hp-g.target.hp,before-again.hp);assert.equal(free2.hp,free2.maxHp);
  for(let i=0;i<8&&g.target.eaterCapturedBy;i++)g.e.newRound();
  assert.equal(g.target.eaterCapturedBy,undefined);assert.equal(again.dead||again.hp<=0,true);
});
