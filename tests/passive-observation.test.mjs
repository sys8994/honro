// Run with node --test tests/passive-observation.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

test('passive sites respect the final actor, floor, gates and action cost',()=>{
  const g={document:{addEventListener(){},getElementById(){return null}},
    HonroTopview:{atGroundSite:(_b,u,m)=>!m.blocked&&m.z===u.z},
    HonroStoryContent:{scene:id=>[[id]],interaction:()=>[]}};
  runInNewContext(readFileSync(new URL('../shared/runtime/interactions.js',import.meta.url),'utf8'),g);
  const u={side:0,cls:'archer',hp:10,x:0,y:50,h:100,z:0};
  const site={id:'a',action:'readSite',x:5,y:0,z:0};
  const ledger={...site,id:'b',x:120,action:'ledger'};
  const b={honroTopview:true,honroState:{flags:{}},honroMarkers:[site,ledger]};
  let spoken=0;
  const app={engine:{b,active:u,finishAction(){assert.fail('extra turn');}},
    event(){spoken++},sayLines(){spoken++}};
  const {matches,resolve}=g.HonroObservation;
  assert.equal(resolve(app,u),true);
  assert.ok(ledger.collected&&b.honroState.ledger&&!site.collected);
  assert.equal(resolve(app,u),true);
  assert.equal(resolve(app,u),false);
  assert.equal(spoken,2);
  for(const change of [{x:261},{z:1},{blocked:true},{requiredClass:'mage'}]){
    b.honroMarkers=[{...site,collected:false,...change}];
    assert.equal(resolve(app,u),false);
  }
  for(const action of ['receiver','ritual','rescue','skillGate','climbSite']){
    assert.equal(matches(b,{action}),false);
  }
  assert.equal(matches(b,{action:'authored',lines:[['a','b']],authoredAction:{type:'multi'}}),false);
});
