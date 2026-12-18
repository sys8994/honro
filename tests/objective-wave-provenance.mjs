// Real mission event producers with explicit action-boundary/spawn stubs.
// Tests stable source metadata without changing or simulating combat results.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
const g=vm.createContext({console,structuredClone});
g.HONRO_CORE={};g.HonroWorld={top(){return 0;}};g.HonroObjectives={state(){return {complete:false};}};g.HonroEncounters={pending(){return false;},update(){}};
g.HonroQuestTargets={records:b=>b.honroQuestTargets??[]};
vm.runInContext(await readFile('shared/runtime/sodan-withdrawal.js','utf8'),g);
vm.runInContext(await readFile('shared/runtime/mission.js','utf8'),g);
function fixture(stage){const heroes=[{id:'hero',side:0,cls:'archer',x:0,y:0,hp:100}],b={honroStage:stage,honroState:{flags:{}},units:[...heroes],honroMarkers:[],terrain:[],projectiles:[],round:1,teamEnds:[0,0],side:0,phase:'transition',width:2000,height:1000},e={b,unit(id){return b.units.find(u=>u.id===id);},alive(){return[];},heroesAlive(){return heroes;},settleBusy(){return false;},fx(){}};return {b,e,app:{engine:e,stage:{id:stage,objective:stage===4?'defend':'sodan'},actorBoundary:true,event(){},checkMission(){return false;},sayLines(){}}};}
{
 // The stage-10 finale uses only the authored CTE waves (the non-CTE rush and its living-count cap are retired).
 const {b,app}=fixture(10),calls=[];b.units.push({id:'boss',hp:100,maxHp:100,x:0,y:0});Object.assign(b.honroState,{sodanCoop:true,coopHold:0,finaleLastEnemyEnd:0,finaleWave:0,finaleDefenseTurns:0,finaleAnchor:{x:0,y:0}});
 g.HonroTopview={map3SpawnActions:slot=>Array.from({length:6},(_,i)=>({type:'spawn',kind:'hound',level:11,n:1,x:i,y:0,contributionSource:'wave:'+slot+'/'+i}))};
 g.HonroAllies={execute(app,action){calls.push(structuredClone(action));return true;}};
 b.teamEnds[1]=1;g.HonroMission.finale(app);b.teamEnds[1]=2;g.HonroMission.finale(app);assert.equal(calls.length,2);
 assert.deepEqual(Array.from(calls[0].actions,a=>a.source),[...Array(4).fill('west'),...Array(4).fill('east')],'the first authored wave arrives whole');
 assert.deepEqual(Array.from(calls[1].actions,a=>a.contributionSource),Array.from({length:6},(_,i)=>'wave:finale-lower/'+i),'each spawn keeps its authored wave ID');
 assert(calls.flatMap(c=>c.actions).every(a=>a.level===11&&a.requireFlightClearance),'authored level, no hidden cap');
 console.log('PASS Finale waves keep their authored CTE wave IDs, levels and sources');
}
{
 const {b,app}=fixture(4),calls=[];b.honroMarkers=[{id:'grove',type:'hauntHabitat',kind:'hound',x:1000,y:0,label:'grove'}];g.HonroAllies={execute(app,action){calls.push(structuredClone(action));return calls.length!==1;}};
 app.engine.combatEnemies=()=>[];
 g.HonroMission.tick(app,0); // The current warning precedes the spawn by one actor action.
 b.honroState.actorTurnSerial=1;g.HonroMission.tick(app,0);
 b.round++;g.HonroMission.tick(app,0);
 b.honroState.actorTurnSerial=2;g.HonroMission.tick(app,0);
 assert.deepEqual(calls.map(a=>a.contributionSource),['habitat:defend:0','habitat:defend:0','habitat:defend:1']);assert(calls.every(a=>a.source==='grove'));assert.equal(b.honroState.habitatContributionWave,2);console.log('PASS Failed habitat placement keeps its wave ID; successful new waves advance one stable index');
}
