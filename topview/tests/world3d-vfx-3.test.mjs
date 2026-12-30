import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {THREE} from '../characters/world-api.mjs';
import {displayScale,gourdMouth,stakePivot} from '../src/world3d-vfx-scale.mjs';
import {createArtQSkillGlow} from '../src/world3d-artq-effects.mjs';
import {boltInSpace} from '../src/world3d-vfx-lightning.mjs';
import {LodgedProjectiles} from '../src/world3d-vfx-lodged.mjs';

test('the art manifest and runtime share scale and socket values',async()=>{
  const model=JSON.parse(await readFile(new URL('../assets/projectiles/vfx1/models.json',import.meta.url),'utf8'));
  assert.deepEqual(model.displayScale,displayScale);
  assert.deepEqual(model.pivots.arrowTip,[0,0,0]);
  assert.deepEqual(model.pivots.gourdEmission,gourdMouth);
  assert.deepEqual(model.pivots.stakeFlight,stakePivot);
});

test('radial fire uses open tapered opacity and never writes depth',()=>{
  const effect=createArtQSkillGlow('fire',{x:1,y:2,z:3},null,{radius:1,seed:4,refined:true});
  const mesh=effect.group.getObjectByName('Fire tongues');
  effect.update(0,false);
  assert.ok(!mesh.visible&&effect.group.children.some(m=>m.visible));
  effect.update(.15,false);
  assert.ok(mesh.visible);
  assert.equal(mesh.geometry.index.count,672*3);
  assert.ok(mesh.geometry.attributes.position.count<mesh.geometry.index.count);
  const alpha=mesh.geometry.getAttribute('alpha').array;
  assert.equal(mesh.material.depthWrite,false);
  assert.ok(mesh.material.depthTest&&mesh.material.transparent);
  assert.ok(alpha.includes(0)&&alpha.some(v=>v>.7));
  assert.ok(mesh.material.uniforms.uOpacity.value<=.66);
  effect.dispose();
});

test('shared haze cards retain every puff and the original triangle order',()=>{
  const origin={x:1,y:2,z:3};
  const receipt={radius:2,seed:4,refined:true};
  const a=createArtQSkillGlow('fire',origin,null,receipt);
  const b=createArtQSkillGlow('fire',origin,null,receipt);
  const [smoke,flash]=a.group.children;
  assert.equal(smoke.geometry,b.group.children[0].geometry);
  for(const [mesh,puffs] of [[smoke,8],[flash,1]]){
    const {index,attributes}=mesh.geometry;
    const corners=[-1,-1,1,-1,1,1,-1,-1,1,1,-1,1];
    assert.equal(index.count,puffs*6);
    assert.equal(attributes.corner.count,puffs*4);
    for(let puff=0;puff<puffs;puff++){
      const expanded=[];
      for(let i=0;i<6;i++){
        const vertex=index.getX(puff*6+i);
        expanded.push(attributes.corner.getX(vertex),attributes.corner.getY(vertex));
      }
      assert.deepEqual(expanded,corners);
    }
  }
  a.update(0,false);
  assert.ok(flash.visible&&!smoke.visible);
  a.update(.40,false);
  assert.ok(smoke.visible&&!flash.visible);
  a.update(a.life,false);
  assert.equal(a.group.visible,false);
  a.dispose();
  b.dispose();
});

test('rich thunder retains its two exact endpoints and staggers just visibility',()=>{
  const paths=(x,y,x2,len,phase)=>{
    const joint={x:0,y:len*.5}, fork=[joint,{x:7,y:len*.53},{x:14,y:len*.6}, {x:20,y:len*.7}];
    return {trunk:[{x:0,y:0},{x:(phase+1)*2,y:len*.22},joint,{x:0,y:len}],
      forks:[fork],twigs:[[fork[2],{x:19,y:len*.69}]]};
  };
  const expected=boltInSpace(paths(0,0,0,1125,0),500,10);
  assert.deepEqual(expected.trunk[0].toArray(),[0,0,0]);
  assert.deepEqual(expected.trunk.at(-1).toArray(),[0,10,0]);
  assert.ok(expected.twigs[0][0].equals(expected.forks[0][2]));
  assert.equal(expected.contact.length,9);
  globalThis.HONRO_CORE={cheonroeLightningPaths:paths};
  try{
    const at={x:4,y:7,z:15}, end={x:6,y:8,z:1}, seed=0x7fb292ce;
    const first=createArtQSkillGlow('thunder',at,end,{skill:'M05',refined:true,lightningSeed:seed,ordinal:0});
    const later=createArtQSkillGlow('thunder',at,end,{skill:'M05',refined:true,lightningSeed:seed,ordinal:1});
    assert.equal(first.onset,0);
    assert.ok(later.onset>0&&later.onset<.1);
    assert.ok(Math.abs(later.life-later.onset-.9)<1e-7);
    first.update(.012,false);later.update(.012,false);
    assert.equal(first.group.visible,true);
    assert.equal(later.group.visible,false);
    later.update(.11,false);
    const contact=later.group.children[1].position.clone().add(later.group.position);
    assert.ok(contact.distanceTo(new THREE.Vector3(end.x,end.z,end.y))<1e-9);
    assert.equal(later.group.visible,true);
    first.dispose();later.dispose();
  }finally{delete globalThis.HONRO_CORE;}
});

test('a lodged shaft settles around a fixed tip and only the live wet receipt can shed water',()=>{
  const arrow={id:1,owner:'hero',round:1,model:'precision',velocity:{x:22,y:0,z:-9}};
  const xyz={x:3,y:4,z:0},e={b:{round:1,units:[]},unit:()=>true};
  function frames(wet,reduced=false){
    const lodged=new LodgedProjectiles(),rows=[],drops=[];
    const ev={arrow,xyz,shaftSurface:{normal:{x:0,y:0,z:1},material:'path',wet}};
    lodged.add(ev);
    const models={precision:{add:m=>rows.push(m.clone())}};
    for(let i=0;i<14;i++){
      if(i===6)lodged.add(ev);
      const beads=[];
      lodged.update(e,new Map(),models,{bead:(...args)=>beads.push(args)},true,null,.05,reduced);
      drops.push(beads);
    }
    for(const m of rows)assert.deepEqual(m.elements.slice(12),rows[0].elements.slice(12));
    assert.deepEqual(rows.at(-1),rows[0]);
    return {rows,drops};
  }
  const wet=frames(true),dry=frames(false),quiet=frames(true,true);
  assert.deepEqual(wet.rows,dry.rows);
  assert.notDeepEqual(dry.rows[1],dry.rows[0]);
  assert.ok(quiet.rows.every(m=>m.equals(quiet.rows[0])));
  assert.ok(!dry.drops.flat().length&&!quiet.drops.flat().length);
  assert.ok(wet.drops[4][0][0]>xyz.x&&wet.drops[4][2][0]<xyz.x);
  assert.ok(wet.drops[4][2][2]>wet.drops[7][2][2]);
  assert.equal(wet.drops.at(-1).length,0);
  assert.ok(!('shaftSurface' in arrow));
});

test('body decorations are unique and fall within target and field caps',()=>{
  const lodge=new LodgedProjectiles();
  for(let i=0;i<7;i++)lodge.add({xyz:{x:i,y:2,z:3},arrow:{id:i,target:'tester'}});
  assert.deepEqual([...lodge.rows.keys()],[3,4,5,6]);
  lodge.add({xyz:{x:99,y:2,z:3},arrow:{id:6,target:'tester'}});
  assert.equal(lodge.rows.get(6).xyz.x,6);
  for(let i=7;i<100;i++)lodge.add({xyz:{x:i,y:2,z:3},arrow:{id:i}});
  assert.equal(lodge.rows.size,56);
  lodge.clear();
  assert.equal(lodge.rows.size,0);
});
