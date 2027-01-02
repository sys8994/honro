import test from 'node:test';import assert from 'node:assert/strict';
import {followHappening,observeEncounter} from '../src/encounter-camera.mjs';

const at={owner:{x:0,y:0,z:0},caught:{x:6,y:1,z:0},other:{x:5,y:-2,z:0},away:{x:40,y:0,z:0}};
const units=Object.keys(at).map(id=>({id,side:id==='owner'?0:1,x:at[id].x,y:at[id].y}));
const engine=(b,active)=>({b:{session:1,round:2,units,...b},active,combat3d:{scale:100},
  unit:id=>units.find(u=>u.id===id),actorWorld:u=>at[u.id],
  threads:()=>[{caught:[{t:units[1]},{t:units[2]}]}]});
function stage(){
  const seen=[];
  return {seen,cx:0,cy:0,zoomLevel:1,reducedMotion:{matches:false},currentLens:()=>({elevation:0}),size:()=>({w:1280,h:720}),
    frameCutscene(points){seen.push(points.map(p=>p.world));return {x:1,y:1,zoom:1,z:0};}};
}
const projection={world:(x,y)=>({x,y})};
const follow=(scene,e)=>followHappening(scene,e,projection,1280,720);

test('the threads are looked along, with their owner and everyone caught, before they are drawn',()=>{
  const scene=stage(),sew={id:'sew',summonKind:'sew',summonOwner:'owner'};
  const e=engine({side:0,phase:'summon',summonTurn:{stage:'approach'}},sew);
  assert.ok(follow(scene,e));assert.equal(scene.fieldCameraOwner,'happening');
  assert.deepEqual(new Set(scene.seen[0]),new Set([at.owner,at.caught,at.other]));
  // Nobody on a thread: the view has no reason to move.
  const idle=stage(),empty={...e,threads:()=>[]};
  assert.equal(follow(idle,empty),false);assert.equal(idle.seen.length,0);
});
test('a stake that goes off on another turn is seen with whoever it threw, and on the own turn it is not',()=>{
  const burst={type:'fx',name:'stakeBurst',xyz:{x:5,y:0,z:0},size:200},hurt=(targetId,xyz,stake=targetId==='away'?undefined:burst.xyz)=>({type:'fx',name:'worldDamage',xyz,hit:{targetId,stake}});
  const scene=stage(),e=engine({side:1,phase:'enemy'},units[3]);
  observeEncounter(scene,e,burst);observeEncounter(scene,e,hurt('caught',at.caught));observeEncounter(scene,e,hurt('away',at.away));
  assert.ok(follow(scene,e));
  assert.ok(scene.seen[0].includes(at.caught)&&!scene.seen[0].includes(at.away));
  assert.ok(scene.seen[0].some(p=>p.x>6.3)&&scene.seen[0].some(p=>p.x<3.7));
  const own=stage(),mine=engine({side:0,phase:'flight'},units[0]);
  observeEncounter(own,mine,burst);assert.equal(follow(own,mine),false);
});
test('a stake that only bites is looked at when it bites out of sight, and never twice for what it keeps up',()=>{
  const bite={type:'fx',name:'worldDamage',xyz:at.caught,hit:{targetId:'caught',stake:{x:5,y:0,z:0}}};
  const watch=coverage=>({...stage(),fieldCoverage:()=>({coverage,occluded:false})}),e=engine({side:1,phase:'enemy'},units[3]);
  const seen=watch(1);observeEncounter(seen,e,bite);assert.equal(follow(seen,e),false);
  const away=watch(.5);observeEncounter(away,e,bite);observeEncounter(away,e,{...bite,hit:{...bite.hit,targetId:'other'}});
  assert.ok(follow(away,e));assert.ok([at.caught,at.other].every(p=>away.seen[0].includes(p)));
  // Mending, slowing and the rest of a standing stake carry no wound.
  const still=watch(.5);observeEncounter(still,e,{type:'fx',name:'ring',xyz:at.caught});assert.equal(follow(still,e),false);
});
