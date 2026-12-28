import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {gunzipSync} from 'node:zlib';
import {MeshoptDecoder,THREE} from '../characters/world-api.mjs';
import {sceneryHulls} from '../src/cte/solid-scenery.mjs';
import {pineModelScale} from '../src/cte/vegetation.mjs';
import {createArtSet} from '../src/rebirth/props.mjs';
import {tacticalCutawayTarget} from '../src/world3d-camera-cutaway.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';

const root=new URL('../',import.meta.url),talls=['pine_tall_v1','pine_tall_v2','pine_tall_v3','pine_tall_v4','pine_tall_v5'];
const bark=new THREE.MeshStandardMaterial({name:'RB_bark_pine'}),geometry=new THREE.BufferGeometry();
const levels=()=>Array.from({length:4},()=>[{geometry,material:bark}]);
const library=names=>new Map(names.map(name=>[name,levels()]));
const short=['pine_v1','pine_v2','pine_v3','pine_v4','pine_v5'];
const grown=(placements,names=[...short,...talls])=>{
  const art=createArtSet([library(names)],{lift:()=>0},placements);
  return p=>{
    const size=pineModelScale(p.visual.height),transform={at:new THREE.Vector3(p.x,p.z,p.y),yaw:0,scale:[size,size,size]};
    return art.resolve({id:p.id,asset:p.asset,cteAnchor:p},transform)[0][0].model.name.split(' ')[0];
  };
};
const pine=(id,x,y,trunkExtension=0,asset='pine_a')=>({id,asset,x,y,z:0,trunkExtension,visual:{height:197.86}});
const field=async stage=>JSON.parse(gunzipSync(await readFile(new URL(`data/cte-act1-${stage}-world3d.json.gz`,root))));
async function opened(file){
  await MeshoptDecoder.ready;
  const bytes=await readFile(new URL('assets/rebirth/flora/'+file,root)),end=20+bytes.readUInt32LE(12),json=JSON.parse(bytes.subarray(20,end)),bin=bytes.subarray(end+8);
  const read=(index,row)=>{
    const {bufferView,byteOffset=0,count,componentType}=json.accessors[index],{EXT_meshopt_compression:p}=json.bufferViews[bufferView].extensions;
    const data=new Uint8Array(p.count*p.byteStride);
    MeshoptDecoder.decodeGltfBuffer(data,p.count,p.byteStride,bin.subarray(p.byteOffset??0,(p.byteOffset??0)+p.byteLength),p.mode,p.filter);
    const view=new DataView(data.buffer);
    return Array.from({length:count},(_,i)=>row(view,byteOffset+i*p.byteStride,componentType));
  };
  const point=(view,at,type)=>{assert.equal(type,5126);return new THREE.Vector3(...[0,4,8].map(k=>view.getFloat32(at+k,true)));};
  const number=(view,at,type)=>type===5125?view.getUint32(at,true):view.getUint16(at,true);
  return {json,named:name=>json.nodes.find(n=>n.name===name),
    faces:(node,material)=>json.meshes[node.mesh].primitives.filter(p=>material.test(json.materials[p.material].name)).map(p=>({at:read(p.attributes.POSITION,point),index:read(p.indices,number)}))};
}

test('a raised pine is a tall sculpt, a short one stays what it was, and the edge of a stand keeps its low boughs',()=>{
  const stand=Array.from({length:30},(_,i)=>pine('in'+i,(i%6)*2.4,Math.floor(i/6)*2.4,2.6)),alone=Array.from({length:30},(_,i)=>pine('out'+i,100+i*9,0,1.4));
  const low=Array.from({length:10},(_,i)=>pine('low'+i,0,100+i*9,.5)),rows=[...stand,...alone,...low],which=grown(rows);
  const seen=list=>[...new Set(list.map(which))].sort();
  assert.deepEqual(seen(stand.filter(p=>p.x>2&&p.x<10&&p.y>2&&p.y<8)),['pine_tall_v1','pine_tall_v3','pine_tall_v4']);
  assert.deepEqual(seen(alone),['pine_tall_v2','pine_tall_v3','pine_tall_v4','pine_tall_v5']);
  assert.ok(low.every(p=>short.includes(which(p))));
  assert.deepEqual(rows.map(which),rows.map(grown(rows)),'the same tree every time');
  // Without the tall file the wood still stands.
  assert.ok(rows.map(grown(rows,short)).every(name=>short.includes(name)));
});

test('no authored pine of the new fields is stretched out of its shape',async()=>{
  for(const stage of ['01','02','05','10']){
    const {placements}=await field(stage);
    const pines=placements.filter(p=>/^pine|^naru-pine/.test(p.asset)),which=grown(placements);
    assert.ok(pines.length>100,stage);
    for(const p of pines)if((p.trunkExtension??0)/pineModelScale(p.visual.height)>.8)assert.ok(talls.includes(which(p)),`${stage} ${p.id}`);
      else assert.ok(short.includes(which(p)),`${stage} ${p.id}`);
  }
});

test('the trunk and the low boughs of a tall pine are drawn where a shot meets them, near and far',async()=>{
  const {json,named,faces}=await opened('pine_tall.glb');
  const triangles=node=>json.meshes[node.mesh].primitives.reduce((n,p)=>n+json.accessors[p.indices].count/3,0);
  // The solid wood in the frame of the model: a tree of size one at the origin.
  const solid=sceneryHulls({...pine('one',0,0),rotation:0},{physical:{shape:'pine'}},null).map(line=>line.map(ring=>{
    const at=[0,1,2].map(k=>ring.reduce((n,q)=>n+q[k],0)/ring.length);
    return {x:at[0],y:at[2],z:at[1],r:Math.max(...ring.map(q=>Math.hypot(q[0]-at[0],q[1]-at[1],q[2]-at[2])))};
  }));
  const heart=new THREE.Vector3(),on=new THREE.Vector3();
  for(const name of talls)for(const level of [0,1,2]){
    const node=named(`${name}__lod${level}`);
    assert.ok(node&&!node.scale&&!node.translation&&!node.rotation,name);
    assert.ok(triangles(node)<=[16200,5800,1700][level],`${name} ${level}: ${triangles(node)}`);
    const wood=faces(node,/^RB_bark/).flatMap(({at,index})=>
      Array.from({length:index.length/3},(_,i)=>new THREE.Triangle(at[index[i*3]],at[index[i*3+1]],at[index[i*3+2]])));
    // The trunk as far as the crown and the two boughs that reach out below it; needles cover the rest.
    for(const [n,line] of [solid[0].slice(0,-1),solid[1],solid[2]].entries())for(let i=1;i<line.length;i++)for(const t of [.25,.5,.75]){
      const a=line[i-1],b=line[i],[x,y,z,r]=['x','y','z','r'].map(k=>a[k]+(b[k]-a[k])*t);
      heart.set(x,y,z);let near=Infinity;for(const face of wood)near=Math.min(near,face.closestPointToPoint(heart,on).distanceTo(heart));
      assert.ok(near<r+(n?.25:.1),`${name} lod${level} bough ${n} at ${y.toFixed(2)}: ${(near-r).toFixed(2)} m off the solid wood`);
    }
  }
});

test('whoever stands under a crown is seen through its needles, and nobody else',async()=>{
  const models=new Map(),leaf=new THREE.MeshStandardMaterial({name:'RB_foliage_pine'});
  for(const [file,names] of [['pine.glb',short],['pine_tall.glb',talls]]){
    const {named,faces}=await opened(file);
    for(const name of names){
      const node=named(name+'__lod2'),lift=new THREE.Matrix4().compose(new THREE.Vector3(...node.translation??[0,0,0]),new THREE.Quaternion(...node.rotation??[0,0,0,1]),new THREE.Vector3(...node.scale??[1,1,1]));
      const parts=faces(node,/foliage/).map(({at,index})=>({geometry:new THREE.BufferGeometry().setFromPoints(at.map(v=>v.applyMatrix4(lift))).setIndex(index),material:leaf}));
      models.set(name,Array.from({length:4},()=>[{geometry,material:bark},...parts]));
    }
  }
  const packet=await field('01'),collision=buildWorldCollision(packet),art=createArtSet([models],{lift:()=>0},packet.placements);
  for(const p of packet.placements)if(/^pine/.test(p.asset)){
    const size=pineModelScale(p.visual.height),{normal:n={x:0,y:0,z:1},embed=0}=p.vegetationPose??{};
    art.resolve({id:p.id,asset:p.asset,cteAnchor:p},{at:new THREE.Vector3(p.x-n.x*embed,p.z-n.z*embed,p.y-n.y*embed),yaw:p.rotation??0,scale:[size,size,size]});
  }
  // The field's own view from the south: how far back and up the eye stands.
  const seen=(x,y,back=7.67,up=6.9)=>{
    const {z}=collision.support(x,y,Infinity),foot={x,y,z},eye=new THREE.Vector3(x,z+up,y+back);
    return [art.veiled({x,y:y+back,z:z+up},{x,y,z:z+1.02}),!!tacticalCutawayTarget(collision,eye,foot,1.7,.28,art.veiled)];
  };
  assert.deepEqual(seen(31,38.5),[false,false],'the first stand is open');
  for(const at of [[8.4,60.8],[9.4,60.6]]){
    assert.deepEqual(seen(...at),[true,true],'the road runs under a crown at '+at);
    assert.equal(seen(...at,3,.6)[0],false,'an eye under the crown sees him');
  }
  assert.deepEqual(seen(31,38.5),[false,false],'and it shuts again');
});

test('the crown of a broad-leaved tree or a cane veils who stands under it as needles do, and its bare stem does not',()=>{
  const crown=new THREE.BufferGeometry(),at=[];
  // Leaf cards of .4 by .4 m through a crown two metres across, four to six metres up.
  for(let i=0;i<400;i++){
    const a=i*2.4,r=Math.sqrt((i%40)/40),x=Math.cos(a)*r,z=Math.sin(a)*r,y=4+2*(i/400);
    at.push(x-.2,y,z-.2,x+.2,y,z-.2,x,y,z+.2);
  }
  crown.setAttribute('position',new THREE.Float32BufferAttribute(at,3));
  const over=name=>{
    const art=createArtSet([library(short)],{lift:()=>0},[]),part={model:new THREE.Mesh(crown),material:new THREE.MeshStandardMaterial({name})};
    art.crown({id:'tree'},[[part]],{at:new THREE.Vector3(10,0,10),yaw:.7,scale:[1,1,1]});
    return (x,back=4)=>art.veiled({x,y:9+back,z:14},{x,y:9,z:1});
  };
  for(const name of ['A4_bamboo','A3_leaf','A2_leaf_garden','A3_blossom']){
    assert.equal(over(name)(10),true,name);
    assert.equal(over(name)(16),false,name+' beside the tree');
    assert.equal(over(name)(10,11),false,name+' seen from under the crown');
  }
  assert.equal(over('A4_cane')(10),false);
});
