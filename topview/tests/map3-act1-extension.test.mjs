import fs from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {terrainSpace} from '../src/terrain.mjs';
import {spatialEngine} from '../src/engine.mjs';
import {createWorldCombat} from '../src/world3d-combat.mjs';
import {THREE} from '../characters/world-api.mjs';

const read=path=>JSON.parse(fs.readFileSync(new URL(path,import.meta.url)));
const chapters=[
  {id:'act1-04',size:[56,44],elevation:4,initial:14,wave:12,roads:16},
  {id:'act1-05',size:[64,56],elevation:11,initial:16,wave:8,roads:20},
  {id:'act1-06',size:[76,44],elevation:5,initial:21,wave:9,roads:18},
  {id:'act1-07',size:[52,72],elevation:7,initial:22,wave:8,roads:24},
  {id:'act1-08',size:[80,60],elevation:5,initial:37,wave:12,roads:26},
  {id:'act1-09',size:[48,56],elevation:6,initial:24,wave:8,roads:20},
  {id:'act1-10',size:[72,64],elevation:6,initial:17,wave:23,roads:31},
];

for(const chapter of chapters)test(`${chapter.id} MAP-3 authored routes and XYZ supports`,()=>{
  const {id}=chapter;
  const source=read('../editable/terrain/'+id+'.tmj');
  const map=read('../data/'+id+'-map3.json');
  const packet=read('../data/'+id+'-world3d-map3.json');
  const space=terrainSpace(map),world=createWorldCombat(map,packet);
  const atlas=([x,y])=>({x:x*map.cell/map.tileWidth,y:y*map.cell/map.tileHeight});
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  assert.deepEqual([map.width,map.height],chapter.size);
  assert.equal(Math.max(...Object.keys(map.relief.levels).map(Number)),chapter.elevation);
  assert.equal(packet.elevationRevision,map.meta.elevationRevision);
  assert.ok(world.elevated);
  assert.equal(Object.values(map.actorSites).filter(site=>site.role.startsWith('E')||site.kind==='boss').length,chapter.initial);
  assert.equal(Object.values(map.spawnSites).filter(s=>s.kind!=='site').length,chapter.wave);

  const trails=source.layers.find(layer=>layer.name==='Trail').objects;
  assert.equal(trails.length,chapter.roads);
  for(const road of trails){
    const points=road.polyline.map(p=>atlas([p.x+road.x,p.y+road.y]));
    for(let i=1;i<points.length;i++){
      const start=points[i-1],end=points[i],route=space.route(start,end,34);
      assert.ok(route.length,`${road.name} segment ${i}`);
      const length=route.reduce((sum,point,j)=>sum+distance(point,j?route[j-1]:start),0);
      assert.ok(length<=distance(start,end)*1.45,`${road.name} segment ${i} detours ${length/distance(start,end)}`);
    }
  }
  for(const link of [...packet.connectors,...packet.bridges]){
    const [a,b]=link.sides.map(([p,q])=>atlas([(p[0]+q[0])/2,(p[1]+q[1])/2]));
    for(let i=0;i<=40;i++){
      const t=i/40,x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t;
      const xyz=world.toWorld(x,y);
      const support=world.support(xyz.x,xyz.y,xyz.z+.05,s=>s.landable);
      assert.ok(support,`${link.id} support at ${i}/40`);
    }
    if(link.kind==='pier'){
      const x=a.x+(b.x-a.x)*.78,y=a.y+(b.y-a.y)*.78;
      assert.ok(space.route(a,{x,y},34).length);
      assert.equal(space.legal(b,34),false);
    }else assert.ok(space.route(a,b,34).length,link.id);
  }
  for(let i=1;i<map.convoy.length;i++){
    assert.equal(space.nearest(map.convoy[i-1],map.convoy[i],62),null,`convoy leg ${i}`);
  }
  for(const [id,site] of Object.entries({...map.actorSites,...map.spawnSites})){
    if(site.level===undefined)continue;
    const xyz=world.toWorld(site.x*map.cell,site.y*map.cell);
    const support=world.support(xyz.x,xyz.y,xyz.z+.035,s=>s.landable);
    assert.ok(support?.landable,id);
    assert.ok(Math.abs(support.z-site.level*1.5)<=.25,id);
  }
});


test('09 and 10 use the same ordered objects and physical shrine sockets',()=>{
  const a=read('../data/act1-09-map3.json'),b=read('../data/act1-10-map3.json');
  const aw=createWorldCombat(a,read('../data/act1-09-world3d-map3.json'));
  const bw=createWorldCombat(b,read('../data/act1-10-world3d-map3.json'));
  assert.deepEqual(b.objects.slice(0,a.objects.length),a.objects);
  assert.equal(a.minorElevation.seed,b.minorElevation.seed);
  const sharedEdits=new Map(b.minorElevation.edits.map(edit=>[edit.name,edit]));
  for(const edit of a.minorElevation.edits)assert.deepEqual(sharedEdits.get(edit.name),edit);
  for(const [one,two] of [['receiverWest','receiverWest'],['receiverEast','receiverEast'],['sodan','ritual'],['well','start']]){
    assert.deepEqual(a.anchors[one],b.anchors[two]);
    const {x,y}=a.anchors[one];
    const toWorld=w=>w.toWorld(a.cell*x,a.cell*y);
    const p=toWorld(aw),q=toWorld(bw);
    assert.ok(Math.abs(p.z-q.z)<.01,`${one} differs in height`);
  }
});

test('05 both overlooks have water in the closed shot and open rock clearance',()=>{
  const map=read('../data/act1-05-map3.json'),packet=read('../data/act1-05-world3d-map3.json');
  const world=createWorldCombat(map,packet),socket=world.waterfall.target;
  const end={...socket,z:socket.z+1.11};
  for(const key of ['upperShot','shoreShot']){
    const {x,y}=map.anchors[key];
    const start=world.toWorld(x*map.cell,y*map.cell,1.11);
    assert.equal(world.collision.sweep(start,end,.038)?.id,'waterfall-window',key);
    assert.equal(world.collision.sweep(start,end,.038,triangle=>triangle.id!=='waterfall-window'),undefined,key);
  }
});

test('07 captives cannot wake distant household encounters',()=>{
  const map=read('../data/act1-07-map3.json'),space=terrainSpace(map);
  const at=(key,extra)=>{
    const position=space.point(key);
    return {...position,y:position.y+35,h:70,hp:600,...extra};
  };
  const hero=at('start',{side:0});
  const resident=at('resident2',{side:2,honroCivilian:true,honroAlly:true});
  const foe=at('resident2',{side:1,aggroUntil:0});
  foe.x-=140;
  class Base {
    constructor(){this.b={honroTopview:1,tvMap3:1,honroStage:7,units:[hero,resident,foe],projectiles:[],round:1};}
    actors(side){return this.b.units.filter(unit=>unit.side===side);}
    combatEnemies(){return this.actors(1).filter(unit=>unit.awake);}
  }
  const Engine=spatialEngine({Engine:Base},space);
  const engine=new Engine();
  engine.refreshActivation();
  assert.equal(foe.awake,false);
  assert.deepEqual(engine.combatEnemies(),[]);
  hero.x=resident.x;hero.y=resident.y;
  engine.refreshActivation();
  assert.equal(foe.awake,true);
  assert.deepEqual(engine.combatEnemies(),[foe]);
});

test('06 seven surveyed cliff seams block view and projectiles below the rim',()=>{
  const map=read('../data/act1-06-map3.json'),packet=read('../data/act1-06-world3d-map3.json');
  const world=createWorldCombat(map,packet);
  const aim=world.toWorld(19.8*360,8.08*360);
  const w=1240,h=657,zoom=.43,fov=38,pitch=38*Math.PI/180,yaw=.1;
  const arm=h/(2*Math.tan(fov*Math.PI/360)*zoom*40),run=Math.cos(pitch)*arm;
  const camera=new THREE.PerspectiveCamera(fov,w/h,.08,200);
  camera.position.set(aim.x+Math.sin(yaw)*run,aim.z+Math.sin(pitch)*arm,aim.y+Math.cos(yaw)*run);
  camera.lookAt(aim.x,aim.z,aim.y);
  camera.updateMatrixWorld();
  const ray=new THREE.Raycaster();
  for(const [x,y] of [[480,260],[478,248],[493,256],[495,252],[507,266],[524,275],[719,288]]){
    ray.setFromCamera(new THREE.Vector2(x/w*2-1,1-y/h*2),camera);
    const {origin:o,direction:d}=ray.ray;
    const hit=world.collision.sweep({x:o.x,y:o.z,z:o.y},{x:o.x+200*d.x,y:o.z+200*d.z,z:o.y+200*d.y});
    assert.equal(hit?.kind,'cliff',`at ${x}, ${y}`);
  }
});

test('02 river cliff has collision faces along all three repaired tier edges',()=>{
  const map=read('../data/act1-02-map3.json');
  const world=createWorldCombat(map,read('../data/act1-02-world3d-map3.json'));
  for(const [x,y,z,nx,ny] of [
    [32.825,41.293,2.25,.837,-.547],
    [28.720,28.636,1.50,.995,-.100],
    [29.758,22.515,.75,.970,.245],
  ]){
    const at=t=>({x:x+t*nx,y:y+t*ny,z});
    const hit=world.collision.sweep(at(-.6),at(.6));
    assert.equal(hit?.kind,'cliff',`river edge at ${x}, ${y}`);
  }
});

test('XYZ enemy can wake at ranged distance and use a reachable alternative',()=>{
  const ally={id:'ally',h:100,r:24,x:1050,y:100,side:0,hp:100};
  const foe={id:'foe',h:100,r:24,x:0,y:100,side:1,hp:100,focus:100,moveLeft:0,loadout:['first','second']};
  const skills={first:{id:'first',name:'first',mode:'arrow'},second:{id:'second',name:'second',mode:'arrow'}};
  class Base {
    constructor(){this.combat3d={scale:112.5};this.b={honroTopview:1,honroStage:1,units:[ally,foe],projectiles:[],round:1,turnAge:.5};}
    get active(){return foe;}
    get usesWorldCombat(){return true;}
    heroesAlive(){return [ally];}
    actors(side){return this.b.units.filter(unit=>unit.side===side);}
    combatEnemies(){return this.actors(1).filter(unit=>unit.awake);}
    manaCost(){return 1;}
    skillAllowed(){return true;}
    canAfford(){return true;}
    cooldownLeft(){return 0;}
    actorWorld(u){return {x:u.x/112.5,y:u.y/112.5,z:0};}
    aimWorld(u){return this.actorWorld(u);}
    emit(){}
    finishAction(){this.finished=true;}
    planningKey(){return null;}
    planningStale(){return false;}
    continuePlanning(steps){
      let next=steps.next();
      while(!next.done)next=steps.next();
      return next;
    }
  }
  const Engine=spatialEngine({Engine:Base,SKILLS:skills,lureStakeFor:()=>null,preferredRange:()=>[0,900],targetOptions:(_e,_u,t)=>[t]},{nearest:()=>null});
  const engine=new Engine();
  engine.damageAim=u=>u;
  engine.refreshActivation();
  assert.deepEqual(engine.combatEnemies(),[foe]);
  ally.x=650;
  const attempts=[];
  engine.worldShotSteps=function*(_u,s){attempts.push(s.id);yield;return {angle:0,power:.6,reachable:s.id==='second'};};
  const drain=engine.continuePlanning;
  engine.continuePlanning=steps=>{steps.next();};
  engine.enemyAction();
  assert.deepEqual(attempts,['first']);
  assert.equal(foe.aiAim,undefined);
  engine.continuePlanning=drain;
  engine.enemyAction();
  assert.deepEqual(attempts,['first','second']);
  assert.equal(foe.aiAim?.skill,'second');

  delete foe.aiAim;
  engine.worldAttackPlan=null;
  let probes=0;
  engine.worldShotSteps=function*(_u,_s,_target,takeProbe){while(takeProbe()){probes++;yield;}return null;};
  engine.enemyAction();
  assert.equal(probes,5);
  assert.equal(engine.finished,true);

  engine.finished=false;
  engine.continuePlanning=steps=>{steps.next();};
  let generation=0;
  engine.planningKey=()=>generation;
  engine.planningStale=key=>key!==generation;
  probes=0;
  for(;generation<4;generation++)engine.enemyAction();
  assert.equal(probes,3);
  assert.equal(engine.finished,true);
});
