import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';

// Exercise the shipped App methods and its actual keyboard listeners. This
// isolates dispatch ownership from the browser and does not simulate physics.
const source=readFileSync(new URL('../../shared/runtime/main.js',import.meta.url),'utf8');
const appClass=source.slice(source.indexOf('    class App {'),source.indexOf('    G.HonroTopview?.configure(App);'));
function fixture(initial='move'){
  const listeners=new Map(),windowListeners=new Map(),counts={jump:0,fire:0,followup:0};
  const document={hidden:false,addEventListener:(type,handler)=>{
    if(!listeners.has(type))listeners.set(type,[]);
    listeners.get(type).push(handler);
  }};
  const window={addEventListener:(type,handler)=>{
    if(!windowListeners.has(type))windowListeners.set(type,[]);
    windowListeners.get(type).push(handler);
  }};
  let mode=initial,blocked=false;
  const G={HonroEquipmentUI:{key:()=>false},HonroStory:{turnPaused:()=>false}};
  const skill={id:'A01',cls:'archer'};
  const App=new Function('C','S','G','$','document','window','matchMedia','requestAnimationFrame',appClass+'\nreturn App;')(
    {STEP:1/30},{A01:skill,A02:{...skill,id:'A02'}},G,()=>null,document,window,()=>({matches:true}),()=>{});
  const app=Object.create(App.prototype),owner={id:'p-archer',angle:0,facing:1};
  const engine={usesWorldCombat:true,usesHybridAim:true,active:owner,b:{round:1,side:0,shot:0,phase:'aim',active:owner.id,units:[owner]},
    canFireSkill:()=>true,noncombatWalk:()=>false,grounded:()=>true,skillAllowed:()=>true,canAfford:()=>true,cooldownLeft:()=>0,
    canAct:()=>!blocked,detonateIceGourd:()=>false,manualDive:()=>false,turnArrow:()=>false,
    jump:()=>{counts.jump++;return true;},fire:()=>{counts.fire++;engine.b.shot++;return true;},
    aimElevation:()=>({angle:6})};
  Object.assign(app,{engine,scene:{inputMode:()=>mode},root:{querySelector:()=>null},
    modal:{classList:{contains:()=>blocked},querySelector:()=>null},screen:'battle',keys:new Set(),contacts:new Map(),
    profile:{settings:{}},selected:'A01',charging:false,dialogue:null,done:false,firePointer:null,
    releaseStick:()=>{},updateHUD:()=>{},updateChargeDisplay:()=>{},
    renderBattleFrame:()=>{if(app.spatialCharge)app.spatialCharge.rendered=true;}});
  app.bind();
  const key=(type,{code='Space',repeat=false,ctrlKey=false,shiftKey=false,altKey=false,metaKey=false}={})=>{
    const event={code,repeat,ctrlKey,shiftKey,altKey,metaKey,preventDefault(){},getModifierState:()=>false,
      target:{tagName:'BODY',isContentEditable:false}};
    for(const callback of listeners.get(type)??[])callback(event);
  };
  return {app,engine,counts,key,G,mode:value=>{mode=value;},block:value=>{blocked=value;},blur:()=>{
    for(const callback of windowListeners.get('blur')??[])callback();
  }};
}

test('MOVE Space has one jump per press and never starts a charge or fires on release',()=>{
  const f=fixture();
  f.key('keydown');f.key('keydown',{repeat:true});f.key('keyup');
  assert.equal(f.counts.jump,1);assert.equal(f.counts.fire,0);assert.equal(f.app.charging,false);
  f.key('keydown');f.key('keyup');
  assert.equal(f.counts.jump,2);
});

test('AIM Space charges once and releases only its owned shot',()=>{
  const f=fixture('aim');
  f.key('keydown');f.key('keydown',{repeat:true});
  assert.equal(f.app.charging,true);assert.equal(f.counts.jump,0);assert.equal(f.counts.fire,0);
  f.key('keyup');f.key('keyup');
  assert.equal(f.counts.fire,1);assert.equal(f.app.charging,false);
});

test('crossing modes, actor, round or selected skill between press and release cannot dispatch a new action',()=>{
  for(const change of [f=>f.mode('move'),f=>f.engine.active={id:'p-mage'},
    f=>f.engine.b.round++,f=>f.engine.b.side=1,f=>f.engine.b.shot++,f=>f.app.selected='A02']){
    const f=fixture('aim');f.key('keydown');change(f);f.key('keyup');
    assert.equal(f.counts.fire,0);assert.equal(f.counts.jump,0);assert.equal(f.app.charging,false);
  }
  const f=fixture();f.key('keydown');f.mode('aim');f.key('keyup');
  assert.equal(f.counts.jump,1);assert.equal(f.counts.fire,0);assert.equal(f.app.charging,false);
});

test('Ctrl and modified Space do not jump or fire, while Shift AIM uses the same ownership',()=>{
  for(const initial of ['move','aim']){
    const f=fixture(initial);
    f.key('keydown',{code:'ControlLeft',ctrlKey:true});f.key('keyup',{code:'ControlLeft'});
    for(const modifier of ['ctrlKey','altKey','metaKey']){
      f.key('keydown',{[modifier]:true});f.key('keyup');
    }
    assert.equal(f.counts.fire,0);assert.equal(f.counts.jump,0);
  }
  const f=fixture('aim');f.key('keydown',{shiftKey:true});f.key('keyup',{shiftKey:true});
  assert.equal(f.counts.fire,1);
});

test('blur and blocked UI safely cancel a pending charge and cannot release a shot',()=>{
  const f=fixture('aim');f.key('keydown');f.blur();f.key('keyup');
  assert.equal(f.counts.fire,0);assert.equal(f.app.charging,false);
  const g=fixture('aim');g.key('keydown');g.block(true);g.key('keyup');
  assert.equal(g.counts.fire,0);assert.equal(g.app.charging,false);
});

test('pointer entry methods enforce mode guards and preserve in-flight technique followups',()=>{
  const f=fixture();
  assert.equal(f.app.beginCharge(),false);assert.equal(f.counts.fire,0);
  f.mode('aim');f.app.jump();assert.equal(f.counts.jump,0);
  f.mode('move');f.engine.detonateIceGourd=()=>{f.counts.followup++;return true;};
  assert.equal(f.app.beginCharge(),false);
  assert.equal(f.counts.followup,1);assert.equal(f.app.charging,false);
});

test('direct Space is a jump in both phases and cannot release a mouse-owned charge',()=>{
  const f=fixture('aim');
  f.app.scene.directView=()=>true;
  f.key('keydown');f.key('keyup');
  assert.equal(f.counts.jump,1);
  assert.equal(f.app.beginCharge(),true);
  f.key('keydown');f.key('keyup');
  assert.equal(f.counts.jump,1);
  assert.equal(f.counts.fire,0);
  assert.equal(f.app.charging,true);
});

test('one camera basis projects the horizontal plane, firing vectors and wind',async()=>{
  const {projectAim}=await import('../src/aim-instrument.mjs');
  // A camera looking down its level world-X direction. X is depth,
  // world Y is screen right, world Z is screen up.
  const matrix=[0,0,-1,0, 0,1,0,0, 1,0,0,0, 0,0,0,1];
  const level=projectAim(matrix,0,30,0,3);
  assert.equal(Math.hypot(...level.east),0);
  assert.deepEqual(level.south,[1,-0]);
  assert.equal(Math.hypot(...level.horizontal),0);
  assert.ok(Math.abs(level.raised[1]+17)<1e-9);
  assert.equal(level.arrow[0][0],29);
  assert.equal(level.arc.length,7);

  // Tilt the same camera down 30 degrees, then rotate the shot in XY.
  matrix[1]=.5;matrix[5]=Math.sqrt(.75);
  const tilted=projectAim(matrix,0,30,1,0);
  assert.equal(tilted.horizontal[1],-17);
  assert.equal(tilted.arrow[0][1],-14.5);
  assert.equal(tilted.east[1],-.5);
  const turned=projectAim(matrix,270,0,0,0);
  assert.ok(Math.abs(turned.horizontal[0]-34)<1e-9);
  assert.deepEqual(turned.raised,turned.horizontal);
  assert.equal(turned.arc.length,0);
  assert.equal(turned.arrow.length,0);
});

test('the launch pose uses a single frame before contact without dropping a physics step',()=>{
  const {app,engine,G}=fixture('aim'),order=[];
  Object.assign(G,{HonroUnitInfo:{tick(){}},HonroClearReport:{time(){}},HonroEquipmentUI:{tick(){}},
    HonroStory:{tick(){},turnPaused:()=>false},HonroSodanWithdrawal:{frame:()=>false}});
  Object.assign(app,{updateAudio(){},openPlayerTurn(){},prev:0,acc:0,uiAge:0,missionTick(){},playbackSpeed:()=>1,
    renderBattleFrame(e,dt,fx){order.push(['draw',e.b.phase,dt,fx]);}});
  Object.assign(engine,{canAct:()=>false,planningBudget(){},tick(){order.push('tick');engine.b.phase='review';}});
  engine.b.phase='flight';
  app.scene.pendingLaunch=app.scene.artilleryAttack={shot:0,projectile:1};
  app.frame(40);
  assert.deepEqual(order,[['draw','flight',0,0],'tick']);
  app.frame(80);
  assert.deepEqual(order.slice(2),['tick',['draw','review',.04,1/30]]);
  assert.equal(app.lastError,undefined);
});

test('release between capped paints commits the last charge tick and its exact launch before firing',async()=>{
  const {FramePacer}=await import('../src/frame-pacing.mjs');
  for(const fps of [0,30,60]){
    const {app,engine,key}=fixture('aim'),pacer=new FramePacer({fps,idle:false}),order=[];
    delete app.renderBattleFrame;
    app.scene.render=(e,dt,id,power,charging,fx,paused,t)=>{
      const angle=e.active.angle,shown={skill:{id},angle,elevation:angle/2,power,charging,
        presentedLaunch:{xyz:{x:angle,y:power,z:2}}};
      const paint=()=>{order.push(['paint',power]);pacer.presented(t);return shown;};
      return pacer.due(t,false)?paint():{pendingPaint:paint};
    };
    engine.fire=(skill,angle,power,ai,target,elevation,stance,launch)=>{
      order.push(['fire',angle,power,elevation,launch.xyz]);
    };
    key('keydown');
    for(let i=0;i<=5;i++){
      app.power=i/10;engine.active.angle=i*2;
      app.renderBattleFrame(engine,1/120,1/120,false,i*1000/120);
    }
    assert.equal(order.length,fps===30?2:fps===60?3:6);
    engine.active.angle=99; // pointer change after the final tick
    key('keyup');
    assert.deepEqual(order.slice(-2),[['paint',.5],['fire',10,.5,5,{x:10,y:.5,z:2}]]);
    assert.equal(app.spatialCharge,null);
  }
});

test('a forced new charge display supersedes a skipped tick, only release replays one',()=>{
  const {app,engine,key}=fixture('aim');
  delete app.renderBattleFrame;
  app.scene.render=(e,dt,id,power,charging,fx,paused,at)=>{
    const shown={skill:{id},angle:0,elevation:6,power,charging};
    return at===undefined?shown:{pendingPaint:()=>shown};
  };
  key('keydown');
  app.power=.47;
  app.renderBattleFrame(engine,.01,.01,false,10);
  assert.ok(app.spatialCharge.pendingPaint);
  app.power=.55;
  app.renderBattleFrame(engine,0,0,false);
  assert.equal(app.spatialCharge.power,.55);
  assert.ok(!app.spatialCharge.pendingPaint);
  key('keyup');
  assert.equal(app.power,.55);
});
