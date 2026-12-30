import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {THREE,GLTFLoader,MeshoptDecoder} from '../characters/world-api.mjs';

// The game's own copy of the innkeeper, pictures aside.
async function open(){
  const bytes=await readFile(new URL('../assets/characters3d/runtime/jumo.glb',import.meta.url)),size=bytes.readUInt32LE(12),json=JSON.parse(bytes.subarray(20,20+size)),rest=bytes.subarray(20+size);
  json.materials=json.materials.map(({name})=>({name}));for(const k of ['textures','images','samplers','animations'])delete json[k];
  let head=Buffer.from(JSON.stringify(json));head=Buffer.concat([head,Buffer.alloc((4-head.length%4)%4,32)]);
  const top=Buffer.alloc(20);top.writeUInt32LE(0x46546c67,0);top.writeUInt32LE(2,4);top.writeUInt32LE(20+head.length+rest.length,8);top.writeUInt32LE(head.length,12);top.writeUInt32LE(0x4e4f534a,16);
  return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(Uint8Array.from(Buffer.concat([top,head,rest])).buffer,'');
}
test("the innkeeper's jaw turns with her skull and her throat stays when she speaks",async()=>{
  const {scene}=await open();scene.updateMatrixWorld(true);
  const faces=[];scene.traverse(o=>{if(o.isSkinnedMesh&&o.morphTargetDictionary?.jaw!==undefined&&/face/i.test(o.material.name))faces.push(o);});
  assert.ok(faces.length,'a face that can speak');
  for(const face of faces){
    const g=face.geometry.attributes,bones=face.skeleton.bones.map(b=>b.name),slot=face.morphTargetDictionary.jaw,p=new THREE.Vector3(),rows=[];
    const at=open=>{face.morphTargetInfluences.fill(0);face.morphTargetInfluences[slot]=open;return Array.from({length:g.position.count},(_,i)=>face.getVertexPosition(i,p).clone().applyMatrix4(face.matrixWorld));};
    const shut=at(0),wide=at(1);
    for(let i=0;i<shut.length;i++){let head=0;for(let c=0;c<4;c++)if(bones[g.skinIndex.getComponent(i,c)]==='head')head+=g.skinWeight.getComponent(i,c);rows.push({head,drop:shut[i].distanceTo(wide[i])});}
    const most=Math.max(...rows.map(r=>r.drop));
    assert.ok(most>.004,`the mouth opens (${most})`);
    // What the jaw carries belongs to the skull. Half of it used to follow the neck, so the chin bent.
    for(const r of rows)if(r.drop>most*.6)assert.ok(r.head>.95,`chin held by the head at ${r.head}`);
    // What the neck holds is not pulled along by the mouth.
    for(const r of rows)if(r.head<.3)assert.ok(r.drop<.002,`throat moved ${r.drop}`);
  }
});
