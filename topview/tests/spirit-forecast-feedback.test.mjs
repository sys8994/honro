import assert from 'node:assert/strict';
import {test} from 'node:test';
import {THREE} from '../characters/world-api.mjs';
import {actorFeedbackStyle,loadWorldActors} from '../src/world3d-actors.mjs';

test('visible spirits receive forecast feedback without revealing concealed targets',()=>{
  const ghost={id:'ghost',side:1,honroType:'ghost',spiritHidden:true};
  const normal={id:'normal',side:1,honroType:'boar'};
  const scene={spiritViewing:true};
  let visible=true;
  const engine={playerSpiritVisible:()=>visible};
  assert.equal(actorFeedbackStyle(ghost,engine,scene,[ghost.id]),'sightSpiritForecast');
  assert.equal(actorFeedbackStyle(ghost,engine,scene,[]),'sightSpirit');
  assert.equal(actorFeedbackStyle(ghost,engine,scene,[ghost.id]),'sightSpiritForecast');
  scene.spiritViewing=false;
  assert.equal(actorFeedbackStyle(ghost,engine,scene,[ghost.id]),'spiritForecast');
  assert.equal(actorFeedbackStyle(ghost,engine,scene,[]),'spirit');
  visible=false;
  assert.equal(actorFeedbackStyle(ghost,engine,scene,[ghost.id]),'concealed');
  assert.equal(actorFeedbackStyle(ghost,engine,{spiritViewing:true},[ghost.id]),'concealed');
  assert.equal(actorFeedbackStyle(normal,engine,scene,[normal.id]),'forecast');
  assert.equal(actorFeedbackStyle(normal,engine,{...scene,hitFlashVisible:()=>true},[normal.id]),'hurt');
  assert.equal(actorFeedbackStyle({...normal,dead:true},engine,scene,[normal.id]),null);
  assert.equal(actorFeedbackStyle({...ghost,spiritHidden:false},engine,{spiritViewing:true},[ghost.id]),'sightSpiritForecast');
});

test('spirit forecast materials are yellow, preserve transparency, and restore cached blue materials',async t=>{
  const originalFetch=globalThis.fetch;
  globalThis.fetch=async()=>new Response('{}');
  t.after(()=>{globalThis.fetch=originalFetch;});
  const library=await loadWorldActors(new URL('https://fixture.invalid/'),null,[]);
  const actors=library.create(new THREE.Group(),{scale:40},{forward:(x,y)=>({x,y})});
  t.after(()=>actors.dispose());
  const base=new THREE.MeshStandardMaterial({color:0x556677,opacity:.8});
  t.after(()=>base.dispose());
  const part={material:base};
  const entry={meshes:[{part,material:base}]};
  for(const [spirit,prediction] of [['sightSpirit','sightSpiritForecast'],['spirit','spiritForecast']]){
    actors.setFeedback(entry,spirit);
    const ordinary=part.material;
    actors.setFeedback(entry,prediction);
    const highlighted=part.material;
    assert.notEqual(highlighted,ordinary);
    assert.equal(highlighted.transparent,true);
    assert.equal(highlighted.depthWrite,false);
    assert.equal(highlighted.opacity,ordinary.opacity);
    assert.equal(highlighted.emissive.getHexString(),'a47720');
    assert.ok(highlighted.color.r>highlighted.color.b);
    actors.setFeedback(entry,spirit);
    assert.equal(part.material,ordinary);
    actors.setFeedback(entry,prediction);
    assert.equal(part.material,highlighted);
  }
  actors.setFeedback(entry,null);
  assert.equal(part.material,base);
  assert.equal(base.color.getHexString(),'556677');
});
