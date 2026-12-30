import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {THREE,GLTFLoader,MeshoptDecoder} from '../characters/world-api.mjs';
import {delivery as list} from '../src/actor-delivery-data.mjs';
import {FigureTiers,coarsest,picture,readTiers,slack} from '../src/actor-lods.mjs';

const root=new URL('../../',import.meta.url),folder=new URL('topview/assets/characters3d/runtime/',root);
const sha=b=>createHash('sha256').update(b).digest('hex');
// Pictures need a browser; everything else of the file is read as the game reads it.
async function open(bytes){
  const size=bytes.readUInt32LE(12),json=JSON.parse(bytes.subarray(20,20+size)),rest=bytes.subarray(20+size);
  const names=json.materials.map(m=>m.name);
  json.materials=json.materials.map(({name})=>({name}));delete json.textures;delete json.images;delete json.samplers;delete json.animations;
  let head=Buffer.from(JSON.stringify(json));head=Buffer.concat([head,Buffer.alloc((4-head.length%4)%4,32)]);
  const top=Buffer.alloc(20);top.writeUInt32LE(0x46546c67,0);top.writeUInt32LE(2,4);top.writeUInt32LE(20+head.length+rest.length,8);top.writeUInt32LE(head.length,12);top.writeUInt32LE(0x4e4f534a,16);
  const all=Uint8Array.from(Buffer.concat([top,head,rest])).buffer;
  return {names,json,model:await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(all,'')};
}
// The packer may turn a triangle's three corners round, never move or reverse it.
const triangles=index=>{const rows=[];for(let i=0;i<index.count;i+=3){const t=[0,1,2].map(k=>index.getX(i+k)),k=t.indexOf(Math.min(...t));rows.push(t[k],t[(k+1)%3],t[(k+2)%3]);}return rows;};
// Two joints of all but equal weight may change places.
const held=(g,k)=>{const {skinIndex:j,skinWeight:w}=g.attributes,row=new Map();for(let c=0;c<4;c++)row.set(j.getComponent(k,c),(row.get(j.getComponent(k,c))??0)+w.getComponent(k,c));return row;};
const parts=scene=>{const rows=[];scene.traverse(o=>{if(o.isMesh)rows.push(o);});return rows;};

for(const [kind,row] of Object.entries(list))test(`${kind}: the delivery model is its canonical one`,async()=>{
  const source=await readFile(new URL(row.source,root)),made=await readFile(new URL(kind+'.glb',folder));
  assert.equal(sha(source),row.sourceSha256,`${row.source} changed: run tools/assets-lite/actors.mjs again`);
  assert.equal(sha(made),row.sha256);
  const [a,b]=await Promise.all([open(source),open(made)]);
  assert.deepEqual(b.names,a.names);
  const nodes=scene=>{const rows=[];scene.traverse(o=>rows.push([o.type,o.name]));return rows;};
  assert.deepEqual(nodes(b.model.scene),nodes(a.model.scene));
  const A=parts(a.model.scene),B=parts(b.model.scene);
  const tiers=await readTiers(b.model);
  for(const [i,part] of A.entries()){
    const g=part.geometry,h=B[i].geometry;
    assert.deepEqual(Object.keys(h.attributes).sort(),Object.keys(g.attributes).sort());
    assert.deepEqual(triangles(h.index),triangles(g.index),'vertex order');
    for(const [name,limit] of [['position',.0001],['uv',.0001],['normal',.002]]){
      const x=g.attributes[name],y=h.attributes[name];
      if(!x)continue;
      let worst=0;for(let k=0;k<x.count;k++)for(let c=0;c<x.itemSize;c++)worst=Math.max(worst,Math.abs(x.getComponent(k,c)-y.getComponent(k,c)));
      assert.ok(worst<=limit,`${part.name} ${name} ${worst}`);
    }
    if(!part.isSkinnedMesh)continue;
    for(let k=0;k<g.attributes.position.count;k++){
      const x=held(g,k),y=held(h,k);
      for(const [joint,weight] of x)assert.ok(Math.abs(weight-(y.get(joint)??0))<.01,`${part.name} weight ${k}`);
    }
  }
  tiers();
  const sums=slack.map((_,t)=>B.reduce((n,p)=>n+(p.geometry.userData.tiers?.[t][1]??p.geometry.index.count)/3,0));
  assert.deepEqual(sums,row.triangles);
  for(const p of B)assert.equal(p.geometry.drawRange.count,p.geometry.userData.tiers[0][1]);
});

test('a tier is shown only where it is half a pixel off, and does not flicker at its edge',()=>{
  for(const pixel of [.0005,.002,.005,.012,.04])assert.ok(slack[coarsest(pixel)]<=.5*pixel);
  const edge=slack[2]*2;
  assert.equal(coarsest(edge,2),2);assert.equal(coarsest(edge,1),1);
  assert.equal(coarsest(edge*.9,2),1);assert.equal(coarsest(edge*1.12,1),2);
});

test('a drawn part goes back to its sculpt after every pass',()=>{
  const root=new THREE.Group(),geometry=new THREE.BufferGeometry(),part=new THREE.Mesh(geometry),figure=new FigureTiers(root);
  geometry.userData.tiers=[[0,30],[30,12],[42,6],[48,3]];geometry.setDrawRange(0,30);figure.dress(part);
  const camera=new THREE.PerspectiveCamera(46,1,.1,500),renderer={getRenderTarget:()=>({width:2048,height:1080})};
  camera.position.set(0,1,2);camera.updateMatrixWorld();
  part.onBeforeRender(renderer,null,camera,geometry);assert.equal(geometry.drawRange.count,30);part.onAfterRender(renderer,null,camera,geometry);
  camera.position.set(0,30,40);camera.updateMatrixWorld();
  const sun=new THREE.OrthographicCamera(-27,27,27,-27,1,200);
  // The sun's map settles the tier, and the body is drawn in the one its shadow has.
  part.onBeforeRender(renderer,null,camera,geometry);assert.equal(geometry.drawRange.start,0);part.onAfterRender(renderer,null,camera,geometry);
  part.onBeforeShadow(renderer,part,camera,sun,geometry);assert.equal(geometry.drawRange.start,48);part.onAfterShadow(renderer,part,camera,sun,geometry);
  part.onBeforeRender(renderer,null,camera,geometry);assert.equal(geometry.drawRange.start,48);part.onAfterRender(renderer,null,camera,geometry);
  assert.deepEqual({...geometry.drawRange},{start:0,count:30});
});

test('after a cut to a face the first picture already has the sculpt',()=>{
  const root=new THREE.Group(),geometry=new THREE.BufferGeometry(),part=new THREE.Mesh(geometry),figure=new FigureTiers(root);
  geometry.userData.tiers=[[0,30],[30,12],[42,6],[48,3]];figure.dress(part);
  const camera=new THREE.PerspectiveCamera(46,1,.1,500),renderer={getRenderTarget:()=>({width:2048,height:1080})},sun=new THREE.OrthographicCamera(-27,27,27,-27,1,200);
  const frame=()=>{picture.camera=camera;part.onBeforeShadow(renderer,part,camera,sun,geometry);part.onBeforeRender(renderer,null,camera,geometry);return geometry.drawRange.start;};
  camera.position.set(0,30,40);camera.updateMatrixWorld();frame();assert.equal(frame(),48);
  camera.position.set(0,1.4,1.5);camera.updateMatrixWorld();assert.equal(frame(),0);
  picture.camera=null;
});

test('without a shadow to wait for, the tier still follows the lens',()=>{
  const root=new THREE.Group(),geometry=new THREE.BufferGeometry(),part=new THREE.Mesh(geometry),figure=new FigureTiers(root);
  geometry.userData.tiers=[[0,30],[30,12],[42,6],[48,3]];figure.dress(part);
  const camera=new THREE.PerspectiveCamera(46,1,.1,500),renderer={getRenderTarget:()=>({width:2048,height:1080})};
  camera.position.set(0,30,40);camera.updateMatrixWorld();
  for(let i=0;i<300;i++)part.onBeforeRender(renderer,null,camera,geometry);
  assert.equal(geometry.drawRange.start,48);
});
