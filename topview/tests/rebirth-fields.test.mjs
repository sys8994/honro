import test from 'node:test';
import assert from 'node:assert/strict';
import {through} from '../src/steps.mjs';
import {THREE} from '../characters/world-api.mjs';
import {rebirthMap,rebirthStageCast} from '../src/rebirth/index.mjs';
import {waterMaterial} from '../src/rebirth/water.mjs';
import {PASS} from '../src/rebirth/m1/pass.mjs';
import {createLook} from '../src/rebirth/look.mjs';
import {hours} from '../src/rebirth/act1/hours.mjs';
import {createArtSet} from '../src/rebirth/props.mjs';
import {createGround} from '../src/rebirth/ground.mjs';
import {convoyLanterns} from '../src/convoy-lanterns.mjs';
import {cavePracticalLights} from '../src/world3d-cave-lights.mjs';

test('Every map of the first act and its practice field wear the new environment. The innkeeper stays at the inn.',()=>{
  const act=['act1-01-cte2','act1-02-cte2','act1-03-seonangnaru-v4',...[4,5,6,7,8,9].map(n=>`act1-0${n}-cte3`),'act1-10-cte3'];
  for(const mapId of [...act,'practice-act1'])assert.equal(rebirthMap({cte:{mapId}}),true,mapId);
  for(const mapId of ['act1-05-cte2','practice-act2','act2-01-cte3',undefined])assert.equal(rebirthMap({cte:{mapId}}),false);
  assert.equal(rebirthStageCast(1).has('jumo'),true);
  for(let stage=2;stage<=10;stage++){
    const cast=rebirthStageCast(stage);
    assert(cast.has('seolo')&&cast.has('hound')&&!cast.has('jumo'),'chapter '+stage);
  }
  // The second, third and fourth acts wear it too; the fifth has not been reached.
  assert(rebirthStageCast(11).has('seolo'));
  assert(rebirthStageCast(21).has('seolo'));
  assert(rebirthStageCast(31).has('seolo'));
  assert.equal(rebirthStageCast(41),null);
});

test('Light follows the story clock of a chapter, past midnight too, and stands still where it has one hour',()=>{
  const vigil=createLook('act1-10',hours['act1-10']);
  assert.equal(vigil.phase(1,1380),0);
  assert.ok(vigil.phase(1,1450)<1);
  const t=vigil.phase(0,300);
  assert.ok(t>1&&t<2);
  assert.equal(vigil.phase(0,345),2);
  assert.equal(createLook('inn').phase(.4,345),.4);
  for(const look of [createLook('act1-09',hours['act1-09'])]){
    assert.equal(look.count,1);
    for(const minutes of [0,700,1400])assert.equal(look.phase(1,minutes),0);
  }
  for(const [id,{clock}] of Object.entries(hours))assert.ok(clock.every(([at],i)=>!i||at>clock[i-1][0]),id);
});

test('Weather closes the sky of the practice ridge at every hour and opens it again',()=>{
  const look=createLook('practice',hours.practice),lit=c=>c.r*.2126+c.g*.7152+c.b*.0722;
  assert.equal(look.count,6);
  for(const [at] of hours.practice.clock){
    const t=look.phase(1,at);
    look.overcast({id:'clear',strength:1});look.apply(t);
    const open=look.sky.cloudShape.value.x,stars=look.sky.starlight.value,sun=lit(look.sky.sunDisk.value);
    for(const id of ['broken-cloud','fog','rain']){
      look.overcast({id,strength:1});look.apply(t);
      assert.ok(look.sky.cloudShape.value.x>open,id+at);assert.ok(look.sky.starlight.value<=stars&&lit(look.sky.sunDisk.value)<=sun,id+at);
    }
    look.overcast({id:'clear',strength:1});look.apply(t);assert.equal(look.sky.cloudShape.value.x,open);
  }
});

test('The camp beyond the pass lies under the moon of the pass; the funeral below sets out under it and meets the first light',()=>{
  const pass=createLook('inn'),field=createLook('act1-02',hours['act1-02']),near=(a,b)=>a.forEach((v,i)=>assert.ok(Math.abs(v-b[i])<1e-9));
  assert.equal(field.phase(1,1200,true),0);
  assert.equal(field.phase(1,230),1);
  near(field.direction('direction',0).toArray(),pass.direction('direction',3).toArray());
  for(const key of ['zenith','middle','rim','fogColor','sun'])near(field.light(key,0),pass.light(key,3));
  const [moon,day]=[field.light('sun',1),field.light('sun',field.count-1)];
  assert.ok(moon[2]/moon[0]>day[2]/day[0],'the light warms as the battle goes on');
});

test('A new field keeps the exact footing, face order, normals and water edge',()=>{
  const grid={origin:[-4,-4],width:8,height:8,cellMeters:1};
  const water=[-2,0,-2, 2,0,-2, 2,0,2, -2,0,-2, 2,0,2, -2,0,2];
  const ground=createGround({cte:{grid},surfaces:{water}}, {},false);
  const field={positions:[-4,0,-4,4,0,-4,4,0,4,-4,0,4],indices:[0,1,2,0,2,3],normals:[],paint:new Uint8Array(256)};
  assert.equal(through(ground.shape(field)),field);
  through(ground.paint(field));
  assert.equal(ground.yard,null);
  assert.equal(ground.lift(2,1),0);
  assert.ok(ground.damp(0,0)>.8);
  assert.ok(ground.damp(3.9,3.9)<.1);
  assert.ok(ground.normalAt(0,0).y>.99);
  // Worn lanes and ruts are paint: whoever walks there stands where the map says.
  const worn=createGround({cte:{grid},surfaces:{water}},{},false,{ways:[[[-4,1],[4,1]]],carts:[0],rivers:[]});
  const lane={positions:[...field.positions],indices:[...field.indices],normals:[0,1,0,0,1,0,0,1,0,0,1,0],paint:new Uint8Array(256)},shaped=through(worn.shape(lane));
  assert.deepEqual([...shaped.positions],field.positions);assert.deepEqual([...shaped.indices],field.indices);
  assert.equal(worn.lift(2,1),0);
});

test('A later chapter’s own houses and posts replace the old models at their natural size, elsewhere nothing changes',()=>{
  const piece=()=>[[{geometry:new THREE.BoxGeometry(),material:new THREE.MeshStandardMaterial()}]];
  const ground={lift:()=>0},at=()=>({at:new THREE.Vector3(1,2,3),yaw:.4,scale:[4,4,4]}),old=createArtSet([new Map()],ground);
  assert.equal(old.resolve({id:'a',asset:'hut'},at()),null);
  const made=new Map(['hut_v1','hut_v2','manjang_v1','manjang_v2'].map(name=>[name,piece()])),hung=[];
  const art=createArtSet([made],ground,[],{drape:(...row)=>hung.push(row),sculpts:{'by-the-ferry':'hut_v2'}});
  assert.equal(art.resolve({id:'by-the-ferry',asset:'hut'},at()),art.tiers('hut_v2'));
  const banner=at();
  assert.ok([art.tiers('manjang_v1'),art.tiers('manjang_v2')].includes(art.resolve({id:'b',asset:'funeral_flags'},banner)));
  assert.deepEqual(banner.scale,[1,1,1]);
  assert.equal(hung.at(-1)[1],'b');
  assert.equal(art.resolve({id:'c',asset:'nothing-new'},at()),null);
});

test('The two moving convoy lights follow their carrier without a native shader variant',()=>{
  const world=new THREE.Scene(),root=new THREE.Group(),camera=new THREE.PerspectiveCamera(60,1,.1,120);
  world.add(root);
  const attachedLights=[],dispose=convoyLanterns(root,attachedLights);
  assert.equal(attachedLights.length,2);
  assert.ok(attachedLights.every(lamp=>lamp.layers.mask===0&&lamp.intensity===5&&lamp.distance===4.8));
  const actors=new Map([[7,{root,attachedLights}]]),pool=cavePracticalLights(world,{capabilities:{maxTextureSize:1024}});
  const fixtures=[];
  root.position.z=-8;
  pool.update(fixtures,camera,{actors});
  assert.equal(pool.stats().lights,2);
  assert.ok(pool.stats().textureBytes>0);
  root.position.x=60;
  pool.update(fixtures,camera,{actors});
  assert.equal(pool.stats().lights,0);
  root.position.x=0;
  root.visible=false;
  pool.update(fixtures,camera,{actors});
  assert.equal(pool.stats().lights,0);
  dispose();pool.dispose();
  assert.deepEqual(root.children,[]);
});

test('every river shares one water, falls stir it where a map names them, the pass keeps its own',()=>{
  const compile=m=>{const shader={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'#include <map_fragment>'};m.onBeforeCompile(shader);return shader;};
  const [river,gorge,pass]=[waterMaterial(),waterMaterial(null,[[57,36,1,3]]),waterMaterial(PASS.falls)];
  assert.equal(river.customProgramCacheKey(),gorge.customProgramCacheKey());
  assert.notEqual(pass.customProgramCacheKey(),river.customProgramCacheKey());
  assert.deepEqual(compile(gorge).uniforms.rbPlunges.value[0].toArray(),[57,36,1,3]);
  assert.ok(compile(river).uniforms.rbPlunges.value.every(v=>v.z===0));
  assert.match(compile(river).fragmentShader,/rbPlunges/);
  assert.match(compile(pass).fragmentShader,/rbFall/);
  assert.doesNotMatch(compile(pass).fragmentShader,/rbPlunges/);
});

test('운상정 · 물줄기의 위치를 수음과 공유하고 겹마다 별도 셰이더를 만들지 않는다',async()=>{
  const {createVeils}=await import('../src/rebirth/act2/veil.mjs');
  const {waterEmitter}=await import('../src/ui2-rest-audio.mjs');
  const {readFile}=await import('node:fs/promises');
  const manifest=JSON.parse(await readFile(new URL('../editable/cte/act2-06/campaign.json',import.meta.url)));
  const packet={campaign:{manifest}},source=waterEmitter(packet);
  assert.equal(source.inside,0);
  assert.ok(source.level>0&&source.cells.length>0);
  const {group}=createVeils({packet,group:new THREE.Group(),rng:()=>.5,own:m=>m,
    mesh(g,m,{parent}){const o=new THREE.Mesh(g,m);parent.add(o);return o;}});
  const sheets=group.children.filter(o=>o.name==='falling water');
  assert.equal(sheets.length,3*manifest.veils.length);
  assert.equal(new Set(sheets.map(o=>o.material.fragmentShader)).size,1);
  for(const [i,{a,b,z}] of manifest.veils.entries()){
    const sheet=sheets[3*i],cell=source.cells[3*i+1];
    assert.equal(sheet.material.uniforms.sheet.value.y,+(z[1]-z[0]).toFixed(2));
    assert.ok(Math.hypot(cell.x-(a[0]+b[0])/2,cell.y-(a[1]+b[1])/2,cell.z-z[0])<1e-5);
    assert.ok(sheet.geometry.boundingSphere.radius>0);
  }
});
