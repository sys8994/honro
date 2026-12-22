import assert from 'node:assert/strict';
import test from 'node:test';
import {THREE} from '../characters/world-api.mjs';
import {compileView,pendingLinks,prepareDraws,reflectMaterial,worldResources} from '../src/world3d-renderer.mjs';

test('entry reflects a completed batch once without blocking on a pending link or touching retired handles',()=>{
  let ready=false;
  const seen=[];
  const program=id=>({program:{},isReady:()=>ready,getUniforms:()=>seen.push(id)});
  const old=program(0),front=program(1),back=program(2);
  const programs=[old,front,back];
  const renderer={info:{programs},extensions:{has:name=>name==='KHR_parallel_shader_compile'}};
  const poll=pendingLinks(renderer,1);
  assert.equal(poll(),true);
  assert.deepEqual(seen,[]);
  programs.push(program(3));
  ready=true;
  while(poll())assert.ok(seen.length>0);
  assert.deepEqual(seen.sort(),[1,2]);
  assert.equal(poll(),false);
  const retiring=pendingLinks(renderer,3);
  programs[3].program=undefined;
  assert.equal(retiring(),false);
  assert.deepEqual(seen,[1,2]);
  assert.equal(pendingLinks({}),undefined);
});

test('restoration replaces the r179 cache, invalidating pending textures and programs',()=>{
  const stale=()=>assert.fail('retired work reached the restored GL context');
  const renderer={info:{programs:[{program:{},isReady:stale}]},extensions:{has:()=>true},initTexture:stale};
  const poll=pendingLinks(renderer,0,new Set([{}]));
  renderer.info={programs:[]};
  assert.equal(poll(),false);
});

test('rest uploads a visible map once, excluding hidden and adjacent LOD textures',()=>{
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(),uploads=[],compiled=[];
  const surface=()=>new THREE.Mesh(new THREE.BoxGeometry(),
    new THREE.MeshStandardMaterial({map:new THREE.Texture({width:1024,height:1024})}));
  const shown=surface(),hidden=surface(),adjacent=surface();
  shown.material.normalMap=new THREE.Texture({width:512,height:512});
  shown.position.z=hidden.position.z=-4;
  hidden.visible=false;
  scene.add(shown,shown.clone(),hidden);
  const renderer={extensions:{has:()=>true},info:{programs:[]},initTexture:map=>uploads.push(map),
    compile(group){group.traverse(node=>compiled.push(node.id));}};
  const poll=compileView(renderer,scene,camera,{prepareLods:group=>group.add(adjacent)});
  while(poll())assert.equal(uploads.length,1);
  assert.equal(compiled.length,3);
  assert.ok(compiled.includes(adjacent.id));
  assert.deepEqual(uploads,[shown.material.map]);
});

test('entry compiles only visible colour meshes, preserving hierarchy and the original light rig',()=>{
  const world=new THREE.Scene(),camera=new THREE.PerspectiveCamera(55,1,.1,50);
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial());
  mesh.position.z=-4;
  const hidden=mesh.clone(),behind=mesh.clone(),depth=mesh.clone();
  hidden.visible=false;
  behind.position.z=4;
  depth.layers.set(7);
  mesh.add(hidden);
  world.add(mesh,behind,depth,new THREE.PointLight());
  const seen=[];
  const renderer={info:{programs:[]},extensions:{has:()=>false},compile(group,lens,scene){
    assert.equal(lens,camera);
    assert.equal(scene,world);
    group.traverse(node=>seen.push(node.id));
  }};
  assert.equal(compileView(renderer,world,camera),undefined);
  assert.deepEqual(seen,[]);
  renderer.extensions.has=()=>true;
  assert.equal(compileView(renderer,world,camera)(),false);
  assert.deepEqual(seen,[mesh.id]);
  assert.equal(mesh.parent,world);
  assert.equal(hidden.parent,mesh);
});

test('one release per shared upload, retaining CPU sources for re-entry',()=>{
  const group=new THREE.Group(),geometry=new THREE.BoxGeometry();
  const image={width:64,height:32},texture=new THREE.Texture(image);
  const first=new THREE.MeshBasicMaterial({map:texture});
  const second=new THREE.ShaderMaterial({uniforms:{atlas:{value:texture}}});
  const instance=new THREE.InstancedMesh(geometry,first,2);
  group.add(new THREE.Mesh(geometry,[first,second]),instance);
  const disposed=[];
  for(const resource of [geometry,texture,first,second,instance]){
    resource.addEventListener('dispose',()=>disposed.push(resource));
  }
  const stats=worldResources(group);
  assert.equal(stats.rgbaBytes,Math.round(64*32*4*4/3));
  assert.equal(stats.attributeBytes,24*(3+3+2)*4+36*2);
  assert.equal(disposed.length,0);
  worldResources(group,true);
  assert.equal(disposed.length,5);
  assert.equal(new Set(disposed).size,5);
  assert.equal(texture.image,image);
  assert.deepEqual(worldResources(group),stats);
});

test('terrain shader-only textures retire alongside regular maps without duplicate disposal',()=>{
  const tile=new THREE.Texture({width:8,height:8});
  const paint=new THREE.DataTexture(new Uint8Array(16),2,2);
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(),new THREE.MeshBasicMaterial({map:tile}));
  const terrain={uploadTextures:()=>[tile,paint]};
  const released=[];
  for(const t of [tile,paint])t.addEventListener('dispose',()=>released.push(t));
  assert.equal(worldResources(mesh,false,terrain).rgbaBytes,Math.round(8*8*4*4/3+16));
  worldResources(mesh,true,terrain);
  assert.deepEqual(released,[tile,paint]);
  assert.equal(paint.image.data.length,16);
});

test('released actor uploads include a removed rig and preserve format-aware mip costs',()=>{
  const scene=new THREE.Group(),rig=new THREE.Group();
  const texture=new THREE.Texture({width:4,height:2});
  texture.format=THREE.RGFormat;
  const geometry=new THREE.PlaneGeometry();
  rig.add(new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({roughnessMap:texture})));
  let count=0;
  texture.addEventListener('dispose',()=>count++);
  assert.equal(worldResources(rig).textureBytes,22);
  worldResources(scene,true,null,new Map([['gone',{scene:rig}]]));
  assert.equal(count,1);
  assert.equal(texture.image.width,4);
});

test('retiring the custom marks sampler releases its renderer listener and reuses the image source',async()=>{
  const {ToolVfx}=await import('../src/world3d-tool-vfx.mjs');
  let previous;
  for(let i=0;i<2;i++){
    const actor=new THREE.Group(),fx=new ToolVfx(actor);
    const bone=new THREE.Bone(),mesh=new THREE.SkinnedMesh();
    bone.name='Totem';mesh.name='Totem';
    mesh.add(bone);mesh.bind(new THREE.Skeleton([bone]));actor.add(mesh);
    const entry={rig:actor};
    fx.stakeGlyphs(entry,null,0,false);
    const texture=entry.stakeCarve.uniforms.uCarveMarks.value;
    if(previous)assert.equal(texture,previous);
    previous=texture;
    let retired=false;
    function release(){retired=true;texture.removeEventListener('dispose',release);}
    texture.addEventListener('dispose',release);
    fx.dispose();
    assert.equal(retired,true);
  }
});

test('r179 program reflection covers both faces and tolerates missing cache fields',()=>{
  assert.equal(THREE.REVISION,'179');
  let count=0;
  const currentProgram={getUniforms(){count++;}};
  const renderer=state=>({properties:{get:()=>state}});
  assert.equal(reflectMaterial({},{}),undefined);
  assert.equal(reflectMaterial(renderer({programs:{}}),{}),undefined);
  assert.equal(reflectMaterial(renderer({currentProgram}),{}),currentProgram);
  const programs=new Map([['front',currentProgram],['back',{...currentProgram}]]);
  assert.equal(reflectMaterial(renderer({programs,currentProgram}),{}),currentProgram);
  assert.equal(count,3);
});

test('overlapping explicit and visible warm-up draws submit each mesh once',()=>{
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera();
  const geometry=new THREE.PlaneGeometry(),material=new THREE.MeshBasicMaterial();
  const flame=new THREE.InstancedMesh(geometry,material,7);
  const anotherFlame=new THREE.InstancedMesh(geometry,material,3);
  scene.add(flame,anotherFlame);
  const submissions=[],viewport=new THREE.Vector4(2,3,640,400);
  const renderer={
    getViewport:target=>target.copy(viewport),
    setViewport:(x,y,z,w)=>z===undefined?viewport.copy(x):viewport.set(x,y,z,w),
    compile(){},
    render(pass){submissions.push(...pass.children);},
  };
  prepareDraws(renderer,scene,camera,[flame,anotherFlame,flame]);
  assert.deepEqual(submissions.map(mesh=>mesh.id),[flame.id,anotherFlame.id]);
  assert.equal(flame.count,7);
  assert.equal(anotherFlame.count,3);
  assert.equal(flame.parent,scene);
  assert.deepEqual(viewport.toArray(),[2,3,640,400]);
});
