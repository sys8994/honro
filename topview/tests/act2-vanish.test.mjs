import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import vm from 'node:vm';

const read=name=>readFile(new URL('../../shared/runtime/'+name+'.js',import.meta.url),'utf8');
const [anomaly,vanish]=await Promise.all([read('bell-anomaly'),read('act2-vanish')]);
const plain=value=>JSON.parse(JSON.stringify(value));

// The shipped rule over a small stand-in for the engine: a bow that charges
// for its arrow, and an arrow that flies east three metres a tick.
function field({flags={}}={}){
  const g=vm.createContext({structuredClone,console,performance,setTimeout,clearTimeout});
  Object.assign(g,{
    HONRO_CORE:{SKILLS:{A01:{id:'A01'},A02:{id:'A02'}}},HonroNarrativeCatalogue:{rows:()=>[]},
    HonroAct2:{attach(){},memory:b=>b.honroState},
    HonroAct2Journey:{active:b=>!!b?.honroJourney,state:b=>b.honroJourney,flag:(b,id)=>!!b.honroJourney.flags[id]},
    HonroTopview:{space:{map:{vanish:{skill:'A01',at:[60,48],r:6.6,z:[.6,12.4]}}}}});
  vm.runInContext(anomaly,g);vm.runInContext(vanish,g);
  const b={phase:'aim',round:3,side:0,active:'p-archer',projectiles:[],terrain:[],honroState:{},honroJourney:{flags:{...flags}},rng:7,
    units:[{id:'p-archer',cls:'archer',side:0,hp:900,qi:200,move:260,ammo:{A01:4},turnUsed:false}]};
  const seen=[];
  const open=state=>{
    const e={b:state,get active(){return this.b.units[0];},predict:()=>({}),emit:type=>seen.push(type),
      fire(id){
        const u=this.active;u.qi-=16;u.ammo.A01-=1;u.turnUsed=true;this.b.phase='flight';
        this.b.projectiles.push({id:'shot-'+(this.shots=(this.shots??0)+1),skill:id,owner:u.id,xyz:{x:44,y:48,z:3}});
        return true;
      },
      tick(){for(const p of this.b.projectiles)p.xyz.x+=3;}};
    g.HonroAct2.attach({},e);
    return e;
  };
  return {e:open(b),open,seen};
}
const cost=e=>{const {qi,ammo,turnUsed}=e.b.units[0];return plain({qi,ammo,turnUsed,phase:e.b.phase});};
const whole={qi:200,ammo:{A01:4},turnUsed:false,phase:'aim'};

test('the first plain arrow by the bell is gone, and the shot is given back whole',()=>{
  const {e,seen}=field();
  assert.deepEqual(cost(e),whole);
  e.fire('A01',0,1);
  assert.notDeepEqual(cost(e),whole,'it is a real arrow, paid for');
  for(let i=0;i<8;i++)e.tick(.1);
  assert.deepEqual(cost(e),whole);
  assert.equal(e.b.projectiles.length,0);
  assert.equal(e.b.honroJourney.flags.vanished,true);
  assert.equal(e.b.honroJourney.flight,undefined);
  assert(seen.includes('save'));
});

test('it happens once: the next arrow flies on and costs what an arrow costs',()=>{
  const {e}=field({flags:{vanished:true}});
  e.fire('A01',0,1);
  for(let i=0;i<8;i++)e.tick(.1);
  assert.equal(e.b.projectiles.length,1);
  assert.equal(e.b.units[0].ammo.A01,3);
  assert.equal(e.b.honroJourney.flight,undefined);
});

test('another skill, an enemy and a shot the chapter asks for are never taken',()=>{
  const other=field().e;
  other.fire('A02',0,1);for(let i=0;i<8;i++)other.tick(.1);
  assert.equal(other.b.projectiles.length,1);
  const enemy=field().e;
  enemy.fire('A01',0,1,true);for(let i=0;i<8;i++)enemy.tick(.1);
  assert.equal(enemy.b.projectiles.length,1);
  const asked=field().e;
  asked.b.terrain.push({id:'cord',honroQuestTarget:true});asked.predict=()=>({terrain:'cord'});
  asked.fire('A01',0,1);for(let i=0;i<8;i++)asked.tick(.1);
  assert.equal(asked.b.projectiles.length,1);
  for(const e of [other,enemy,asked])assert.equal(e.b.honroJourney.flags.vanished,undefined);
});

test('closed while it flew: the archer has the arrow again, once, and it can still happen',()=>{
  const {e,open}=field();
  e.fire('A01',0,1);e.tick(.1);
  const back=open(plain(e.b));
  assert.deepEqual(cost(back),whole);
  assert.equal(back.b.projectiles.length,0);
  const again=open(plain(back.b));
  assert.deepEqual(cost(again),whole,'nothing is given back twice');
  again.fire('A01',0,1);for(let i=0;i<8;i++)again.tick(.1);
  assert.equal(again.b.honroJourney.flags.vanished,true);
  assert.deepEqual(cost(again),whole);
});
