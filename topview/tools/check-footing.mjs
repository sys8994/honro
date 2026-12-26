// Where would a player on foot be held fast? The real packet, engine and one
// hero of a stage, without a browser.
//   node topview/tools/check-footing.mjs [stage ...] [--runs=40] [--walks=60] [--seed=1] [--box=x0,y0,x1,y1]
// runs : walk and jump at random, let go, and then every way must still be open.
// walks: what the planner calls a free straight walk, walked by the real body.
import fs from 'node:fs';
import vm from 'node:vm';
import zlib from 'node:zlib';
import {fileURLToPath} from 'node:url';

const root=new URL('../../',import.meta.url),read=path=>fs.readFileSync(new URL(path,root));
const size={bodyHeight:1.76,bodyRadius:.24},round=v=>+v.toFixed(2);

export async function openStage(stage){
  const {C}=await import('../tests/monster-ai-fixture.mjs');
  const [{cteCampaignMap},{spatialEngine},{terrainSpace},{createWorldCombat}]=await Promise.all(
    ['cte/campaign-placement','engine','terrain','world3d-combat'].map(name=>import(`../src/${name}.mjs`)));
  vm.runInThisContext(read('shared/runtime/monster-rework-roster.js').toString());
  const act=Math.ceil(stage/10),id=`act${act}-${String((stage-1)%10+1).padStart(2,'0')}`;
  const packet=JSON.parse(zlib.gunzipSync(read(`topview/data/cte-${id}-world3d.json.gz`)));
  const map=cteCampaignMap(packet,JSON.parse(read(`topview/editable/cte/${id}/campaign.json`)));
  const world=createWorldCombat(map,packet),space=terrainSpace(map,world),b=C.createBattle(1,C.defaults(),'practice');
  Object.assign(b,{honroTopview:1,honroStage:stage,practiceCombat:false,side:0,wind:0,projectiles:[],fields:[],drafts:[],zones:[],stakes:[],units:[],
    phase:'aim',mode:'campaign',tvCteCampaign:'cte-act'+act,round:1,honroCounters:{},honroState:{},honroMarkers:[]});
  const start=map.anchors.start,at=world.toWorldXY(start.x*map.cell,start.y*map.cell);
  const u=C.makeUnit('archer',0,start.x*map.cell,start.y*map.cell,{id:'p-archer',level:12});
  u.y+=u.h*.5;b.units.push(u);b.active=u.id;
  const floor=world.support(at.x,at.y,Number.isFinite(start.z)?start.z+.5:Infinity)??world.support(at.x,at.y,Infinity);
  u.tvCteSupport={x:u.x,y:u.y-u.h*.5,z:floor.z,surfaceId:floor.surfaceId};
  const Engine=spatialEngine(C,space,{},world),e=new Engine(b,()=>{});
  C.migrateMovementBudget?.(u);e.worldBodies.get(u);
  const fresh=()=>{u.hpx.velocity={x:0,y:0,z:0};u.jumping=u.dead=false;u.hp=u.maxHp;delete u.hpx.removed;delete u.hpx.step;u.hpx.blocked=0;u.moveLeft=e.movementCapacity(u);};
  return {world,movement:world.movement,b,u,e,pos:()=>u.hpx.position,
    anchors:Object.values(map.anchors).filter(a=>Number.isFinite(a?.x)).map(a=>({...world.toWorldXY(a.x*map.cell,a.y*map.cell),z:a.z})),
    put(x,y,z=Infinity){const f=world.support(x,y,z);fresh();e.placeWorldActor(u,{xyz:{x:f.x,y:f.y,z:f.z}},true);return f;},
    // In the air or anywhere else, the last footing kept.
    place(x,y,z){const safe=u.hpx.safe;fresh();u.hpx.position={x,y,z};u.hpx.ground=null;u.hpx.quiet=0;u.hpx.passive=false;u.hpx.safe=safe;},
    // The tick of the game: input, then physics.
    step(dx,dy,dt=1/30){u.moveLeft=Math.max(u.moveLeft,900);if(dx||dy)e.walkVector(u,dx,dy,dt);e.stepWorldBodies(dt);}};
}

export async function checkFooting(stage,{runs=40,walks=60,seed=1,box}={}){
  const w=await openStage(stage),{u,e,movement}=w;
  let s=seed*7919;const random=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};
  const spot=spread=>{
    const a=w.anchors[Math.floor(random()*w.anchors.length)];
    const x=box?box[0]+(box[2]-box[0])*random():a.x+(random()-.5)*spread,y=box?box[1]+(box[3]-box[1])*random():a.y+(random()-.5)*spread;
    // On the ground of the chapter, not on the roof of its cave.
    const f=movement.surfaceAt(x,y,(a.z??1e3)+8);
    return f&&f.normal.z>=.82&&movement.canStand(f,.24,undefined,true,undefined,false,size)?f:null;
  };
  const held=[],failed=[],result={stage,runs:0,held,walks:0,failed,airborne:0};
  let ticks=0,air=0;
  for(let k=0;k<runs*20&&result.runs<runs;k++){
    const f=spot(24);if(!f)continue;
    result.runs++;w.put(f.x,f.y,f.z+.01);u.hp=u.maxHp=1e6;
    let a=random()*6.283;
    for(let i=0;i<150;i++){if(random()<.02)a=random()*6.283;if(random()<.05)e.worldBodies.jump(u);w.step(Math.cos(a),Math.sin(a));}
    let rest=false;for(let i=0;i<900&&!rest;i++){w.step(0,0);rest=!!u.hpx.ground&&u.hpx.quiet>=.25;}
    if(u.dead)continue;
    const p={...w.pos()};let open=false;
    for(let d=0;d<8&&!open;d++){const q={...w.pos()};for(let i=0;i<24;i++)w.step(Math.cos(d*.785),Math.sin(d*.785));open=Math.hypot(w.pos().x-q.x,w.pos().y-q.y)>.15;}
    if(!rest||u.jumping||!open)held.push({from:[f.x,f.y,f.z].map(round),at:[p.x,p.y,p.z].map(round),ground:rest,open});
  }
  for(let k=0;k<walks*60&&result.walks<walks;k++){
    const f=spot(36);if(!f)continue;
    const a=random()*6.283,d=3+random()*5,to={x:f.x+Math.cos(a)*d,y:f.y+Math.sin(a)*d};
    if(!movement.walk(f,to,.24,size).complete)continue;
    result.walks++;w.put(f.x,f.y,f.z+.01);u.hp=u.maxHp=1e6;
    let left=d;
    for(let i=0;i<d*33&&left>=.25;i++){const p=w.pos();w.step((to.x-p.x)/left,(to.y-p.y)/left);ticks++;if(!u.hpx.ground)air++;left=Math.hypot(to.x-w.pos().x,to.y-w.pos().y);}
    if(left>=.25)failed.push({from:[f.x,f.y,f.z].map(round),to:[to.x,to.y].map(round),at:Object.values(w.pos()).map(round)});
  }
  result.airborne=round(100*air/Math.max(1,ticks));
  return result;
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
  const options=Object.fromEntries(process.argv.slice(2).filter(a=>a.startsWith('--')).map(a=>{const [k,v]=a.slice(2).split('=');return [k,k==='box'?v.split(',').map(Number):+v];}));
  const stages=process.argv.slice(2).filter(a=>!a.startsWith('--')).map(Number);
  for(const stage of stages.length?stages:Array.from({length:20},(_,i)=>i+1)){
    const {held,failed,...r}=await checkFooting(stage,options);
    console.log(`${stage}장  달리기·도약 ${r.runs}회 갇힘 ${held.length}  곧은 걷기 ${r.walks}회 실패 ${failed.length}  걷는 중 공중 ${r.airborne}%`);
    for(const row of [...held,...failed].slice(0,8))console.log('  '+JSON.stringify(row));
    if(held.length||failed.length)process.exitCode=1;
  }
  process.exit();
}
