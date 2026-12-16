// Drive the actual interaction, mission tick, escort and CTE sweep using
// authored anchors. Stub UI, roster and unrelated waves, not movement.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {terrainSpace,center} from '../../src/terrain.mjs';
import {installChapterMotion} from '../../src/chapter-motion.mjs';

export function pilotEvent(map,world){
  const stage=map.meta.stage,space=terrainSpace(map,world);
  const product={space,atGroundSite(b,u,m,r){
    const pos=center(u),a=space.surface(pos),g=space.surface(m);
    return a&&g&&Math.abs(a.z-g.z)<.42&&Math.hypot(pos.x-m.x,pos.y-m.y)<=r;
  }};
  installChapterMotion(product);
  const runtime={document:{addEventListener(){},getElementById(){}},HONRO_CONTENT:{hero:{}},
    HonroQuestTargets:{records:()=>[]},HonroTopview:product,HonroEncounters:{update(){}},
    HonroObjectives:{interactionTarget:(b,m)=>m}};
  for(const name of ['interactions','mission'])runInNewContext(readFileSync(
    new URL('../../../shared/runtime/'+name+'.js',import.meta.url),'utf8'),runtime);
  const start=space.point(stage===5?'receiver-5':'rescue');
  const mage={id:'p-mage',side:0,hp:50,x:start.x,y:start.y+24,h:48,r:20,cls:'mage'};
  const b={honroStage:stage,tvCteCampaign:'cte-act1',honroTopview:true,honroMarkers:[],terrain:[],projectiles:[],
    honroState:{flags:{'ritual-explained':true}},phase:'move'};
  const car=stage===6?{...mage,id:'objective',tvCteSupport:start}:null;
  // Stage 6: Nowi waits at the litter's front shafts and hauls it after the rescue.
  const road=stage===6&&map.convoy[1],gap=1.55*world.scale,len=road&&Math.hypot(road.x-start.x,road.y-start.y);
  const bearer=stage===6?{id:'ally-ropeguard',side:2,hp:50,h:48,r:20,honroAlly:true,allyRole:'guard',
    x:start.x+(road.x-start.x)/len*gap,y:start.y+(road.y-start.y)/len*gap+24}:null;
  const engine={b,active:mage,heroesAlive:()=>[mage],grounded:u=>!!space.surface(center(u)),fx(){},finishAction(){},
    unit:id=>id===mage.id?mage:id==='objective'?car:id==='ally-ropeguard'?bearer:null,walkOrigin:u=>u.tvCteSupport??center(u),face(){},
    combat3d:{scale:world.scale},continuePlanning(it){let q;do{q=it.next();}while(!q.done);return q;}};
  const app={engine,stage:{id:stage,objective:car?'rescue':'destroy'},canInput:()=>true,event(){},checkMission(){}};
  const tick=()=>runtime.HonroMission.tick(app,1/30);
  if(car){
    tick();assert.ok(b.honroState.rescued);
    assert.equal(bearer.allyRole,'porter');
    assert.equal(b.honroState.litterHauler,'ally-ropeguard');
    mage.x=road.x;mage.y=road.y+24;
    for(let i=0;i<15;i++)tick();
    assert.ok(bearer.tvStride>0&&car.tvStride>0&&space.surface(car.tvCteSupport));
    const pull=Math.hypot(bearer.x-car.x,bearer.y-bearer.h/2-(car.y-car.h/2));
    assert.ok(Math.abs(pull-gap)<.45*world.scale,'the litter trails at the bearer\'s hands');
    return;
  }
  const marker={...start,id:'receiver-5',action:'ritual',requiredClass:'mage'};
  b.honroMarkers.push(marker);
  const Engine=world.wrapEngine(class {},{},{});
  const live=Object.create(Engine.prototype);
  live.b=b;
  const {target}=world.waterfall;
  const {x,y}=space.surface(space.point('shoreShot'));
  const trace=()=>live.sweepTerrain({x,y,z:target.z+1},{...target,z:target.z+1},.032);
  const probe=()=>trace()?.id;
  assert.equal(probe(),'waterfall-window');
  engine.active={...mage,cls:'archer'};
  assert.equal(runtime.HonroInteractions.use(app,marker),false);
  engine.active=mage;
  assert.ok(runtime.HonroInteractions.use(app,marker));
  tick();
  assert.ok(b.honroState.waterfallSight);
  assert.equal(probe(),undefined);
  mage.x+=340;tick();
  assert.equal(b.honroState.waterfallSight,false);
  assert.equal(probe(),'waterfall-window');
}
