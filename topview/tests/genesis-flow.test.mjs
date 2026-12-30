// 15장의 굴과 운상정을 실제 지형·HPX·실제 이동 코드로 걸어 본다.
import assert from 'node:assert/strict';
import test from 'node:test';
import {C} from './monster-ai-fixture.mjs';
import {buildCtePacket,cteRuntimeMap} from '../src/cte/map.mjs';
import {engineOn,read,scale} from './enemy-field-fixture.mjs';
import {roadDepth} from '../src/genesis/flow.mjs';
import {flowSites} from '../src/genesis/flow-places.mjs';

const source=JSON.parse(read('topview/editable/cte/act2-05/final.hmap.json')),packet=buildCtePacket(source,JSON.parse(read('topview/editable/terrain/doodads.json'))),map=cteRuntimeMap(packet);
const site=flowSites[15],dt=1/30,flat=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const classes=['archer','mage','knight','occultist'];
function party(places,{foes=[]}={}){
  const b=C.createBattle(1,C.defaults(),'practice');
  Object.assign(b,{honroTopview:1,honroStage:15,tvCteCampaign:'act2-15',practiceCombat:false,units:[],side:0,round:4,wind:0,projectiles:[],fields:[],drafts:[],
    zones:[],stakes:[],phase:'aim',honroCounters:{},honroMarkers:[],honroJourney:{version:1,flags:{},counts:{},fired:{},at:{},spawned:{},hidden:{},walks:{}}});
  for(const [i,cls] of classes.entries()){
    const u=C.makeUnit(cls,0,places[i][0]*scale,places[i][1]*scale,{id:'p-'+cls,hp:900,maxHp:900,level:11});
    b.units.push(u);
  }
  b.active='p-archer';
  const e=engineOn(map,packet,b);
  for(const [i,u] of b.units.entries()){
    const [x,y,z=40]=places[i];
    e.placeWorldActor(u,{xyz:{x,y,z:e.combat3d.support(x,y,z).z}},true);
  }
  for(const u of b.units){C.migrateMovementBudget?.(u);u.moveLeft=e.movementCapacity(u);e.worldBodies.get(u);}
  return {e,b,at:cls=>e.actorWorld(b.units.find(u=>u.cls===cls)),unit:cls=>b.units.find(u=>u.cls===cls),flow:e.flow};
}
// The walker goes where the player would push him: straight at the next point.
function walk(q,points,{limit=90,each,arrive=.5}={}){
  let t=0;
  for(const [x,y] of points)for(;;){
    const u=q.e.active,p=q.e.actorWorld(u);
    if(Math.hypot(x-p.x,y-p.y)<arrive)break;
    q.flow.moving=true;
    q.e.walkVector(u,(x-p.x)*scale,(y-p.y)*scale,dt);
    q.e.tick(dt);t+=dt;each?.(t);
    if(t>limit)throw Error(`stuck at ${p.x.toFixed(1)},${p.y.toFixed(1)} on the way to ${x},${y}`);
  }
  return t;
}
const rest=(q,seconds,each)=>{for(let t=0;t<seconds;t+=dt){q.flow.moving=false;q.e.tick(dt);each?.(t);}};
const up=[[85.8,78],[87.2,73.4],[86.4,70],[85.4,66],[85,59],[82.6,53.6],[79,49.6],[75.4,46],[71.4,42]];
const down=[...up].reverse();
const foot=[[84.8,90.5,6],[83.6,93.6,6],[85.6,93.4,6],[84.6,92.4,6]];

const out=[...up,[60,38.2]],home=[[60.2,38.2],[70.4,41.4],...down];
const others=['occultist','knight','mage'];
const turn=q=>JSON.stringify([q.b.round,q.b.side,q.b.phase,q.b.honroCounters,q.b.projectiles.length,q.b.units.map(u=>[u.id,u.hp,u.focus,u.cooldowns])]);

test('the cave is walked in, the turn under it stands still and is given back as it was',()=>{
  const q=party(foot),before=turn(q);
  q.unit('knight').moveLeft=700;q.unit('mage').acted=true;
  walk(q,[[85.8,86],[85.8,83.6]]);
  assert.equal(q.flow.on,false,'the foot of the climb is still the battlefield');
  walk(q,[[85.8,78]]);
  assert.equal(q.flow.on,true);
  const f=q.b.honroJourney.flow,left=f.units['p-archer'].left;
  assert.equal(q.e.noncombatWalk(),true);
  assert.equal(f.units['p-knight'].left,700);
  assert.equal(q.unit('mage').acted,false,'whoever has acted walks along all the same');
  walk(q,out.slice(1));
  assert(roadDepth(site,q.at('archer'))<0);
  assert.equal(turn(q),before,'nothing of the turn has moved');
  rest(q,16);
  for(const c of others)assert(roadDepth(site,q.at(c))<0,c+' has come out as well');
  assert.equal(new Set(others.map(c=>q.flow.company.get(q.unit(c)).place)).size,1);
  for(const a of others)for(const b of [...others,'archer'])if(a!==b)assert(flat(q.at(a),q.at(b))>.6,a+' and '+b+' do not stand in each other');
  walk(q,[...home,[85.8,86],[85.8,89.5]]);
  assert.equal(q.flow.on,false);
  assert.equal(q.b.honroJourney.flow,undefined);
  assert.equal(q.b.active,'p-archer');
  assert.equal(q.unit('knight').moveLeft,700);
  assert.equal(q.unit('mage').acted,true);
  assert(q.unit('archer').moveLeft<=left+1e-6,'no stride is won by the walk');
  assert.equal(turn(q),before);
});

test('they come out one after another, and nobody jumps from place to place',()=>{
  const q=party(foot),came={},last={};let far=0;
  const watch=()=>{for(const c of [...others,'archer']){const p=q.at(c);if(last[c])far=Math.max(far,flat(p,last[c]));last[c]=p;if(!came[c]&&roadDepth(site,p)<0&&q.flow.on)came[c]=q.flow.time;}};
  walk(q,[[85.8,86],...out],{each:watch});rest(q,20,watch);
  assert(far<.3,'longest step in a tick '+far.toFixed(2));
  const order=['archer',...others].map(c=>came[c]);
  assert(order.every(Number.isFinite));
  for(let i=1;i<order.length;i++)assert(order[i]>order[i-1]+.8,'a breath between them '+order.map(t=>t.toFixed(1)));
  assert(order[1]-order[0]>2,'the first look is the walker\'s own');
});

test('every place can be reached and stood on, and staying has no end',()=>{
  const q=party(foot);
  walk(q,[[85.8,86],...out]);
  for(const [place,way] of [['pond',[[52,36.6],[46,35]]],['pavilion',[[40,36],[35.2,36.9],[30.4,37.4]]],['wheel',[[28.4,38],[27,35],[25,33],[24.3,31],[23.8,28.6]]]]){
    walk(q,way);rest(q,28);
    const spots=site.places[place].spots,there=others.filter(c=>spots[c]&&flat(q.at(c),{x:spots[c].at[0],y:spots[c].at[1]})<.6);
    assert.deepEqual(there,others.filter(c=>spots[c]),place);
  }
  q.b.honroJourney.flags.drained=true;
  const seen=new Set();
  rest(q,150,()=>{for(const c of others)seen.add(q.flow.company.get(q.unit(c)).place);});
  assert.equal(q.flow.on,true);assert.equal(q.b.round,4);
  assert(seen.size>=4,'they look for places of their own: '+[...seen]);
});

test('whoever set out first, Seolo leads the walk and the turn goes back to the other',()=>{
  const q=party([[82.6,93.6,6],[84.8,90.5,6],[85.6,93.4,6],[84.6,92.4,6]]);
  q.b.active='p-mage';
  walk(q,[[85.8,86],[85.8,79]]);
  assert.equal(q.flow.on,true);assert.equal(q.b.active,'p-archer');
  const f=q.b.honroJourney.flow;assert.equal(f.active,'p-mage');
  walk(q,[[85.8,86],[85.8,88.2]].slice(0,1));
  for(let i=0;i<60&&q.flow.on;i++){q.flow.moving=true;q.e.walkVector(q.e.active,0,scale,dt);q.e.tick(dt);}
  assert.equal(q.flow.on,false);assert.equal(q.b.active,'p-mage');
  rest(q,2);assert.equal(q.flow.on,false,'standing in the cave is no walk');
});

test('no walk begins or goes on while a foe is awake, and the fallen are left out',()=>{
  const q=party(foot),foe=C.makeUnit('knight',1,0,0,{id:'foe',hp:50,maxHp:50});
  q.b.units.push(foe);q.e.placeWorldActor(foe,{xyz:{x:80,y:98,z:q.e.combat3d.support(80,98,6).z}},true);
  q.e.combatEnemies=()=>q.b.units.filter(u=>u.side===1&&!u.dead&&u.hp>0);
  walk(q,[[85.8,86],[85.8,78]]);
  assert.equal(q.flow.on,false);
  foe.hp=0;foe.dead=true;q.unit('knight').hp=0;q.unit('knight').dead=true;
  walk(q,[[87.2,73.4]]);
  assert.equal(q.flow.on,true);
  assert.equal(q.b.honroJourney.flow.units['p-knight'],undefined);
  foe.hp=50;foe.dead=false;rest(q,1);
  assert.equal(q.flow.on,false);
});

test('a jump works on the walk and costs nothing of the turn',()=>{
  const q=party(foot),u=q.unit('archer');
  walk(q,[[85.8,86],...out]);
  const cycle=q.b.honroJourney.flow.units['p-archer'].jumped;
  rest(q,.3);assert.equal(q.e.jump(u),true);let high=q.at('archer').z;
  rest(q,1.6,()=>{high=Math.max(high,q.at('archer').z);});
  assert(high>q.at('archer').z+.3);assert.equal(!!u.jumping,false);
  assert.equal(q.e.jump(u),true,'and again');rest(q,1.6);
  walk(q,[...home,[85.8,86],[85.8,89.5]]);
  assert.equal(u.equipmentState?.jumpCycle,cycle);
});

test('the wheel is turned by hand, letting go undoes it, and the turn is not spent',()=>{
  const q=party(foot);let done=0;
  walk(q,[[85.8,86],...out,[52,36.6],[46.4,36],[35.2,36.9],[28.4,38],[27,35],[25,33],[24.3,31],[23.8,28.6]]);
  assert.equal(q.flow.begins({id:'rock'},()=>done++),false);
  assert.equal(q.flow.begins({id:'wheel'},()=>done++),true);
  rest(q,1.5);assert.equal(done,0);
  q.flow.moving=true;q.e.tick(dt);assert.equal(q.flow.work,null);
  q.flow.begins({id:'wheel'},()=>done++);rest(q,7);
  assert.equal(done,1);assert(flat(q.at('archer'),{x:22.1,y:24.7})<.5,'he goes up to it');
  assert.equal(q.unit('archer').acted,false);
});

test('words wait for ears, never pile up and never hold anyone',()=>{
  const q=party(foot),row=(who,text)=>[who,text,{storyId:'act2-15-events.summit'}],said=[];
  const lines=[row('서술','보이는 것'),row('휘겸','하나'),row('설오','둘'),row('소단','셋')];
  walk(q,[[85.8,86],...out]);
  assert.equal(q.flow.say(lines),true);
  const hear=()=>{const r=q.flow.voice(()=>2)?.row;if(r&&said.at(-1)?.[1]!==r[1])said.push([q.flow.time,r[1]]);};
  hear();assert.equal(said.length,0,'nobody is out yet to say it');
  rest(q,30,hear);
  assert.deepEqual(said.map(r=>r[1]),['하나','둘','셋'],'what the eye sees is not told');
  const alone=party(foot);walk(alone,[[85.8,86],...out]);alone.flow.say(lines);
  for(const c of others){alone.unit(c).hp=0;alone.unit(c).dead=true;}
  const left=[];rest(alone,20,()=>{const r=alone.flow.voice(()=>2)?.row;if(r)left.push(r[0]);});
  assert(left.every(w=>w==='설오'),'the dead do not speak');
});

test('the last stone is only heard with the back already turned',()=>{
  const q=party(foot);walk(q,[[85.8,86],...out]);
  assert.equal(q.flow.holds('behind'),true);
  walk(q,[[70.4,41.4],[73.6,44.2]]);
  assert.equal(q.flow.holds('behind'),false);
  assert.equal(q.flow.holds('other'),false);
});

test('a walk that was saved goes on after loading',()=>{
  const q=party(foot);walk(q,[[85.8,86],...out]);rest(q,4);
  const kept=structuredClone(q.b),r=party(foot);
  Object.assign(r.b,kept);
  const e=engineOn(map,packet,r.b);
  assert.equal(e.flow.on,true);
  assert.equal(e.active.id,'p-archer');
  for(let i=0;i<90;i++)e.tick(dt);
  assert.equal(e.flow.on,true);
  assert.equal(e.flow.company.size,3);
});

test('a step off the edge comes back to the last firm steps, and the walk goes on',()=>{
  const q=party(foot);
  walk(q,[...out,[52,36.6],[46,35]],{limit:60});
  const u=q.unit('archer'),hp=u.hp;
  let edge=null,low=0,last=null;
  for(let t=0;t<20;t+=dt){
    const p=q.at('archer');
    // Lifted back in one tick: that is where the fall ended.
    if(last&&p.z-last.z>4){low=last.z;break;}
    if(u.hpx.ground&&p.z>10)edge={...p};last={...p};
    q.flow.moving=true;q.e.walkVector(u,-.2*scale*4,scale*8,dt);q.e.tick(dt);
  }
  assert(low&&low<edge.z-4,'he did fall out of the place');
  assert.equal(u.hp,hp,'and a walk asks no toll for it');
  assert.equal(q.flow.on,true);
  assert(flat(q.at('archer'),edge)<3,'back beside the edge, not where the walk began');
  rest(q,1);assert(u.hpx.ground);assert.equal(q.flow.on,true);
});

const toWheel=[[52,36.6],[46.4,36],[35.2,36.9],[28.4,38],[27,35],[25,33],[24.3,31],[23.8,28.6]];
const wheelLines=[['서술','…'],['휘겸','열렸소.'],['소단','조금만'],['설오','조금만요']].map(([w,t])=>[w,t,{storyId:'act2-15-wheel:'+t}]);
const summitLines=[['서술','…'],['휘겸','하나'],['설오','둘'],['소단','셋'],['담허','넷']].map(([w,t])=>[w,t,{storyId:'act2-15-events.summit:'+t}]);
test('whoever never stops is asked all the same, and nothing late comes after',()=>{
  for(const [pause,after] of [[0,1],[4,1],[0,7]]){
    const q=party(foot),said=[];
    const hear=()=>{const r=q.flow.voice(()=>1.8);if(r?.row&&said.at(-1)!==r.row[1])said.push(r.row[1]);};
    walk(q,[[85.8,86],...out],{each:hear});q.flow.say(summitLines);
    rest(q,pause,hear);walk(q,toWheel,{each:hear});
    let turned=false;q.flow.begins({id:'wheel'},()=>{turned=true;q.b.honroJourney.flags.drained=true;q.flow.say(wheelLines);});
    for(let t=0;t<9&&!turned;t+=dt)rest(q,dt,hear);
    assert(turned);const before=said.length;rest(q,after,hear);
    walk(q,[...[...toWheel].reverse().slice(1),...home.slice(0,2)],{each:hear});
    const late=said.slice(before);
    assert(late.includes('조금만')&&late.includes('조금만요'),`paused ${pause}, stayed ${after}: `+said.join('/'));
    assert(late.filter(t=>'하나둘셋넷'.includes(t)).length<=1,'only what was being said: '+said.join('/'));
  }
});
test('the question outlives a reload',()=>{
  const q=party(foot);walk(q,[[85.8,86],...out,...toWheel],{limit:120});
  q.b.honroJourney.flags.drained=true;q.flow.say(wheelLines);
  const r=party(foot);Object.assign(r.b,structuredClone(q.b));
  const e=engineOn(map,packet,r.b),said=[];
  for(let t=0;t<25;t+=dt){e.flow.moving=false;e.tick(dt);const v=e.flow.voice(()=>1.8);if(v?.row&&said.at(-1)!==v.row[1])said.push(v.row[1]);}
  assert.deepEqual(said,['조금만','조금만요']);assert.equal(e.flow.record.kept,undefined);
});
test('a second walk begins as evenly as the first, and nobody is taken over from afar',()=>{
  const q=party(foot);walk(q,[[85.8,86],...out]);rest(q,14);walk(q,[...home,[85.8,86],[85.8,90]]);rest(q,1);
  assert.equal(q.flow.on,false);
  q.e.placeWorldActor(q.unit('archer'),{xyz:{x:72,y:104,z:q.e.combat3d.support(72,104,6).z}},true);
  q.b.active='p-mage';q.e.placeWorldActor(q.unit('mage'),{xyz:{x:85.8,y:88,z:q.e.combat3d.support(85.8,88,6).z}},true);
  for(const u of q.b.units)u.moveLeft=q.e.movementCapacity(u);
  let turns=0,was=false;
  walk(q,[[85.8,82],[86.6,75.6],[86.4,71]],{each(){if(q.flow.on!==was){turns++;was=q.flow.on;}}});
  assert.equal(turns,1);assert.equal(q.b.active,'p-mage');
  assert.equal(q.flow.reaches(),false,'nothing is worked at in the cave');
});
test('they come back together',()=>{
  const q=party(foot);walk(q,[[85.8,86],...out]);rest(q,16);q.b.honroJourney.flags.drained=true;
  walk(q,home,{limit:60});
  for(let i=0;i<300&&q.flow.on;i++){const p=q.at('archer');q.flow.moving=true;q.e.walkVector(q.e.active,(85.8-p.x)*scale,(92-p.y)*scale,dt);q.e.tick(dt);}
  assert.equal(q.flow.on,false);
  const far=others.map(c=>flat(q.at(c),q.at('archer')));
  assert(Math.max(...far)<8.5,far.map(v=>v.toFixed(1)).join());
});
test('without her there is nobody to answer',()=>{
  const q=party(foot),said=[];walk(q,[[85.8,86],...out]);
  q.unit('occultist').hp=0;q.unit('occultist').dead=true;q.b.honroJourney.flags.drained=true;q.flow.say(wheelLines);
  rest(q,20,()=>{const r=q.flow.voice(()=>1.8);if(r?.row)said.push(r.row[1]);});
  assert(!said.includes('조금만요'));assert.equal(q.flow.record.kept,undefined);
});
