// LANDSCAPE-1 (game/docs/genesis/LANDSCAPE_1_REPORT.ko.md): the banks, steps and
// slabs built in 6장, 14장 and 21장 are ground to the real motor and to a real shot.
import test from 'node:test';
import assert from 'node:assert/strict';
import {C,gap,place,walk,arrives} from './ground-walk.mjs';

const village=await place('act2-04'),town=await place('act3-01'),gorge=await place('act1-06');
// The head of a bank is level with the ground it holds: no rail there, along it or over it.
test('the head of a bank can be walked along and stepped off',()=>{
  for(const [label,site,way] of [['14장 along',village,[[66.4,51.3,7],[71,51.3,7]]],['14장 off',village,[[70,50,7],[70,53.4,5]]],['21장 along',town,[[44,35],[37,36.8]]],['21장 off',town,[[38,35],[38,40]]]])arrives(walk(site,way),label);
});
test('14장: the steps let into the banks join the terraces of the village, both ways',()=>{
  for(const [label,way] of [['east',[[74,62.4,2],[74,50,7]]],['west',[[37,62,3],[37,49.6,7]]]]){arrives(walk(village,way),label+' up');arrives(walk(village,way.toReversed()),label+' down');}
});
test('21장: the field steps lead to the shrine tree, and a low bank can be jumped',()=>{
  arrives(walk(town,[[34,51],[34,43.2]]),'steps');
  arrives(walk(town,[[33,41.6],[26.4,41],[26,36.4]]),'shrine');
  arrives(walk(town,[[38,39.6],[38,35]],{hop:true}),'bank');
});
test('6장: the broad stone with the board is within reach of the water path',()=>{
  arrives(walk(gorge,[[57.4,90],[60.5,90],[63,88.5],[62.6,84.8]]),'board');
});
test('a shot from the new ground lands where the preview says',()=>{
  for(const [label,{at,stand},from,to,pitch] of [['14장',village,[74,54.6,5],[56,66,4],20],['21장',town,[34,43.2],[56,52],35],['6장',gorge,[62.4,84.6],[70,80],30]]){
    const {e,b,hero}=stand(at(from),at(to)),p=C.SKILLS.A01,prediction=e.predict(hero,p,0,.5,undefined,true,false,pitch);let hit;
    e.onWorldContact=(_,h)=>{if(!hit&&h.terrain)hit=h;};
    assert.equal(e.fire('A01',0,.5,false,undefined,pitch),true,label);
    for(let i=0;i<900&&b.projectiles.length;i++)for(const q of [...b.projectiles])e.stepProjectile(q,1/30);
    assert.ok(hit?.xyz&&prediction.firstContact?.xyz&&gap(hit.xyz,prediction.firstContact.xyz)<1e-4,label+' '+JSON.stringify([hit?.xyz,prediction.firstContact?.xyz]));
  }
});
