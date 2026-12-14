// The game's own motion path, frame by frame: engine and HPX at 30 Hz,
// WorldActors and the display at 60 Hz, exactly as shared/runtime/main.js
// drives them. Scenarios move, turn, aim and cast with each hero; every
// display frame records the pose the player sees.
import vm from 'node:vm';
import {buildCore} from '../../game/engine/build.mjs';
import {spatialEngine} from '../../topview/src/engine.mjs';
import {withWorldCombat} from '../../topview/src/world3d-combat.mjs';
import {buildWorldCollision} from '../../topview/src/world3d-collision.mjs';
import {loadWorldActors,savedModels} from '../../topview/src/world3d-actors.mjs';
import {THREE} from '../../topview/characters/world-api.mjs';
import {loadActor,manifest} from './clips.mjs';
import {limbProbe} from './anatomy.mjs';
import {displayRate,popsIn,reach,regionOf} from './detect.mjs';

export const C=vm.runInThisContext((await buildCore({topview:true}))+'\nHONRO_CORE;');
globalThis.HonroTopview??={world3d:true};
globalThis.HonroWorld??={archetypes:{}};

export const heroes=Object.freeze({
  seolo:{cls:'archer',skills:['A01','A04','A09']},
  hwigyeom:{cls:'knight',skills:['S01','S05','S09']},
  damheo:{cls:'mage',skills:['M01','M02','M07']},
  sodan:{cls:'occultist',skills:['O01','O03','O06','O11','O13']}
});
// Arts whose first-person hold is audited: a sword art, sword qi and a rush
// (the level-cut arts S00/S02/S03/S07 already pop in their Slash clip itself).
export const firstPersonSkills=Object.freeze({hwigyeom:['S05','S09','S01'],sodan:['O01','O03','O06','O11','O13'],damheo:['M01','M06','M04','M02','M07','M10']});
const tracked=['pelvis','spine_03','head','upperarm_l','lowerarm_l','hand_l','upperarm_r','lowerarm_r','hand_r',
  'thigh_l','calf_l','foot_l','thigh_r','calf_r','foot_r','SwordTip','Bow','Gourd','BellLip','StaffFork'];
const xyz=(x,y,z)=>({x,y,z});
// 20° in a 60 Hz frame is a 1,200°/s whip: faster than any turn a body makes.
export const turnStep=20*Math.PI/180;

export async function rig(kind,skillId){
  const floor={id:'ground',surfaceId:'ground',kind:'ground',material:'grass',level:0,landable:true,
    points:[-90,-90,0,90,-90,0,-90,90,0,-90,90,0,90,-90,0,90,90,0]};
  const collision=buildWorldCollision({bounds:[-90,-90,90,90],collision:{version:1,surfaces:[floor]}});
  const scale=112.5,world={collision,scale,step:1/30,support:collision.support,cte:true,
    toWorld:(x,y)=>xyz(x/scale,y/scale,0),toLegacy:p=>({x:p.x*scale,y:p.y*scale})};
  world.wrapEngine=(Base,core,terrain)=>withWorldCombat(Base,core,terrain,world);
  const Engine=spatialEngine(C,{legal:()=>true,nearest:()=>null},{},world);
  const skill=C.SKILLS[skillId],b=C.createBattle(1,C.defaults(),'practice');
  const hero=C.makeUnit(skill.cls,0,0,0,{id:'hero',partyKind:kind,loadout:[skillId],ranks:{[skillId]:1},
    focus:1000,maxFocus:1000,critChance:0});
  const target=C.makeUnit('mage',1,7*scale,0,{id:'target',hp:1e6,maxHp:1e6,armor:0,awake:true});
  hero.y=hero.h*.5;target.y=target.h*.5;
  Object.assign(b,{honroTopview:true,active:hero.id,side:0,phase:'aim',units:[hero,target],projectiles:[],
    zones:[],stakes:[],fields:[],drafts:[],wind:0,physics:C.makePhysics()});
  const events=[],e=new Engine(b,ev=>events.push(ev));
  e.random=()=>.99;
  const owner=e.unit('hero');
  const saved=globalThis.fetch;
  let library;
  try{
    // RPO caches the first manifest for the entire run. Inject every
    // decoded pack's clock, including derived clips of later party members.
    const catalog=Object.fromEntries(Object.entries(manifest).map(([id,actor])=>
      [id,actor.motion?{...actor,clips:actor.motion.clips}:actor]));
    globalThis.fetch=async()=>new Response(JSON.stringify(catalog));
    library=await loadWorldActors(new URL('https://audit.invalid/'),null,[]);
  }finally{globalThis.fetch=saved;}
  const actors=library.create(new THREE.Group(),{scale},{forward:(x,y)=>({x,y})});
  // Use the same identities as a resumed battle, including the opponent and
  // possible summons. No late network loads against the fixture origin.
  for(const id of savedModels(b))if(!actors.models.has(id))actors.models.set(id,await loadActor(id));
  // Joint strain of the composed pose (clip, blend, aim, IK), read each frame.
  const measure=limbProbe((await loadActor(kind)).scene);
  e.worldBodies.get(owner);
  // Entering aim faces the body along the aim, as adjustAim does in play.
  const face=()=>{const a=owner.angle*Math.PI/180;e.face(owner,Math.cos(a),-Math.sin(a));};
  const scene={motionAlpha:0,aim:false,motionTime:0,lastEngine:e,aimMode(){return this.aim;},uiBlocked:()=>false,
    reducedMotion:{matches:false},directView:()=>false,directPhase:()=>'move'};
  const step=e.simulationStep,dt=1/displayRate,clock={acc:0};
  const frames=[];
  // Engine events reach the actors the way topview/src/scene.mjs passes them.
  let delivered=0;
  const deliver=()=>{
    for(const ev of events.slice(delivered))
      if(ev.type==='topviewActorLaunch'||ev.type==='monsterPattern')actors.recordMotion(scene,ev,scene.motionTime);
    delivered=events.length;
  };
  const fire=(...args)=>{const ok=e.fire(...args);deliver();return ok;};
  // One display frame of shared/runtime/main.js.
  const frame=({input,turn,charging=false,power=0}={})=>{
    if(turn)turn(dt);
    clock.acc+=dt;
    for(let k=0;k<8&&clock.acc>=step-1e-9;k++){
      input?.(step);
      e.tick(step);clock.acc-=step;
    }
    deliver();
    scene.motionAlpha=Math.min(1,clock.acc/step);
    scene.motionTime+=dt;
    actors.update(e,dt,charging,scene.motionTime,scene,null,null,{skill:C.SKILLS[skillId],power});
    const entry=actors.entries.get(owner.id);
    entry.root.updateWorldMatrix(true,true);
    const local=entry.root.matrixWorld.clone().invert(),points={};
    for(const name of tracked){
      const node=entry.rig.getObjectByName(name);
      if(node)points[name]=node.getWorldPosition(new THREE.Vector3()).applyMatrix4(local);
    }
    // Hand turns in the actor's frame: a fist that flips on its wrist moves no tracked point.
    const facing=entry.root.getWorldQuaternion(new THREE.Quaternion()).invert(),hands={};
    for(const side of ['l','r']){
      const hand=entry.rig.getObjectByName('hand_'+side);
      if(hand)hands[side]=facing.clone().multiply(hand.getWorldQuaternion(new THREE.Quaternion()));
    }
    const tools={};
    for(const name of ['Bow','Sword','Held']){
      const node=entry.rig.getObjectByName(name);
      if(node)tools[name]=facing.clone().multiply(node.getWorldQuaternion(new THREE.Quaternion()));
    }
    if(entry.sample&&!Number.isFinite(entry.sample.phase))
      throw Error(`Invalid motion phase: ${kind}/${skillId}/${entry.sample.clip}`);
    frames.push({clip:entry.sample?.clip,phase:entry.sample?.phase,points,hands,tools,
      root:entry.root.position.clone(),yaw:entry.root.rotation.y,anatomy:measure(entry.rig,entry.root)});
  };
  return {e,b,owner,scene,face,frame,fire,actors,frames,step,dt,events,scale,skill};
}

const hold=(r,seconds,options)=>{for(let i=0;i<Math.round(seconds*displayRate);i++)r.frame(options);};
const walk=(r,dx,dy,seconds)=>hold(r,seconds,{input:s=>r.e.walkVector(r.owner,dx,dy,s)});

export const scenarios={
  // Start, corner, reversal, stop and restart on flat ground.
  async locomotion(kind){
    const r=await rig(kind,heroes[kind].skills[0]);
    hold(r,.6);walk(r,1,0,1.4);walk(r,0,1,1);walk(r,0,-1,1);hold(r,1.2);walk(r,-1,-1,.8);hold(r,1);
    return r.frames;
  },
  // Aim mode, holding the turn key one way and then the other.
  async aim(kind){
    const r=await rig(kind,heroes[kind].skills[0]);
    r.scene.aim=true;r.face();hold(r,.6);
    for(const sign of [1,-1,1]){
      hold(r,1,{turn:dt=>{const a=(r.owner.angle-sign*58*dt)*Math.PI/180;r.e.face(r.owner,Math.cos(a),-Math.sin(a));}});
      hold(r,.2);
    }
    return r.frames;
  },
  // Charge the first skill, then let go without firing: the charge is
  // put away (Seolo returns the arrow to the quiver) and the body settles.
  async cancel(kind){
    const r=await rig(kind,heroes[kind].skills[0]);
    r.scene.aim=true;r.face();hold(r,.4);
    for(let i=0;i<42;i++)r.frame({charging:true,power:Math.min(1,i/36)});
    r.scene.aim=false;hold(r,2);
    return r.frames;
  },
  // Seen from the eyes: the hand presents the art's tool before the lens
  // (first-person-hold.mjs), moves with the charge and the aimed
  // elevation, on a wide and a portrait screen, then releases.
  async firstPerson(kind){
    const skills=firstPersonSkills[kind];
    if(!skills)return [];
    const all=[];
    for(const id of skills)for(const viewport of [{w:1280,h:720},{w:412,h:860}]){
      const r=await rig(kind,id);
      Object.assign(r.scene,{firstPersonView:()=>true,viewport,artilleryElevation:0});
      r.scene.aim=true;r.face();hold(r,.5);
      for(let i=0;i<48;i++)r.frame({charging:true,power:Math.min(1,i/36)});
      for(const elevation of [-30,0,40,10]){
        for(let i=0;i<30;i++){
          r.scene.artilleryElevation+=(elevation-r.scene.artilleryElevation)*.12;
          r.frame({charging:true,power:1});
        }
      }
      r.fire(id,r.owner.angle??0,.8);
      r.scene.aim=false;hold(r,2.2);
      all.push(...r.frames.map(f=>({...f,skill:id})));
      all.push(null);
    }
    return all;
  },
  // Charge each signature skill, release it and recover.
  async skills(kind){
    const all=[];
    for(const id of heroes[kind].skills){
      const r=await rig(kind,id);
      r.scene.aim=true;r.face();hold(r,.4);
      for(let i=0;i<42;i++)r.frame({charging:true,power:Math.min(1,i/36)});
      r.fire(id,r.owner.angle??0,.8);
      r.scene.aim=false;hold(r,2.4);
      all.push(...r.frames.map(f=>({...f,skill:id})));
      all.push(null);
    }
    return all;
  }
};

// Snaps and reversals in what the player sees, ranked by how far past a
// body's reach they go. Each is tagged with the clip it happened in.
export function runtimePops(frames,{clipEvents=[]}={}){
  const runs=[];let run=[];
  for(const f of frames){if(f)run.push(f);else{runs.push(run);run=[];}}
  if(run.length)runs.push(run);
  const out=[];
  for(const run of runs){
    const names=Object.keys(run[0].points);
    const report=(name,pop,region)=>{
      const f=run[pop.frame],prev=run[pop.frame-1];
      const authored=clipEvents.some(c=>c.clip===f.clip&&Math.abs(c.phase-f.phase)<.06);
      out.push({...pop,bone:name,clip:f.clip,phase:f.phase,from:prev?.clip,skill:f.skill,
        sev:pop.ms2/reach[region],authored});
    };
    for(const name of names){
      const points=run.map(f=>f.points[name]);
      if(points.some(p=>!p))continue;
      for(const pop of popsIn(points,{region:regionOf(name)}).pops)
        if(pop.shape==='snap'||pop.shape==='reversal')report(name,pop,regionOf(name));
    }
    for(const pop of popsIn(run.map(f=>f.root),{region:'core'}).pops)
      if(pop.shape==='snap'||pop.shape==='reversal')report('root',pop,'core');
    // Heading: a body turns at most `turnStep` in one display frame.
    for(let i=1;i<run.length;i++){
      const step=Math.abs(Math.atan2(Math.sin(run[i].yaw-run[i-1].yaw),Math.cos(run[i].yaw-run[i-1].yaw)));
      if(step>turnStep)out.push({frame:i,shape:'snap',bone:'yaw',clip:run[i].clip,phase:run[i].phase,from:run[i-1].clip,
        skill:run[i].skill,ms2:step*180/Math.PI,sev:step/turnStep,authored:false,degrees:step*180/Math.PI});
    }
  }
  return out.sort((a,b)=>b.sev-a.sev);
}
