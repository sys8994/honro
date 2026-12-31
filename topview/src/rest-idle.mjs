import {applyShadowPolicy} from './world3d-shadow.mjs';
import {THREE} from '../characters/world-api.mjs';
import {stretchSeconds} from './gesture-hands.mjs';
import {spiritFlame} from './sodan-tool-vfx.mjs';
import {stakeColors,stakeStrokes} from './world3d-stake-marks.mjs';

const {smoothstep:ease,lerp}=THREE.MathUtils;
const beat=(t,a,b,c,d)=>ease(t,a,b)*(1-ease(t,c,d));
const angle=a=>Math.atan2(Math.sin(a),Math.cos(a));
// Seated weights in party order, followed by the interval between opportunities.
const moods={
  calm:[[80,95,40,65],5,10],journey:[[55,85,20,45],6,12],
  reflective:[[70,55,20,60],8,15],grief:[[80,60,25,80],12,22],guard:[[0,0,0,0],4,9]
};
const chapters=['','reflective','journey','reflective','journey','journey','calm','journey','reflective','grief','guard',
  'reflective','journey','guard','reflective','journey','reflective','calm','journey','grief','calm'];
const roles=['archer','mage','knight','occultist'];
const duration={stretch:stretchSeconds,road:5.5,mark:5.8,flame:6.2,watch:10.4,stroll:10.4,tree:11.6,leaves:5.8,nap:6,fire:5,eat:12};
// The rice ball the innkeeper packed: what is left of it after each bite.
const bites=[4.1,6.9,9.2],left=[1,.80,.56,0];

// A visit owns its draws. Never advance battle RNG or reroll on a rebind.
export function restIdle(seed=performance.now()%1000/1000,stage=7,preparing=false){
  let state=Math.floor(seed*1000003);
  const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  const mood=preparing?'guard':chapters[stage]??'journey';
  return {stage,mood,random,time:0,next:mood==='grief'?7+seed*4:1+seed*2.5,
    weight:1,turn:0,recent:new Map()};
}

function draw(list,random){
  let n=random()*list.reduce((sum,row)=>sum+row.weight,0);
  return list.find(row=>(n-=row.weight)<0);
}

export function restSeats(scene,logs){
  const {stage,mood,random}=scene,chosen=new Set();
  if(mood==='guard'||stage===1)return chosen;
  const pool=[];
  for(const [cls,log] of logs){
    if(!log.stand){chosen.add(cls);continue;}
    let weight=moods[mood][0][roles.indexOf(cls)];
    if(stage===3||stage===5||stage===7)weight*=cls==='mage'?3:.7;
    if(stage===4||stage===8||stage===9)weight*=cls==='mage'?.21:2;
    pool.push({cls,weight});
  }
  const count=logs.size;
  let seats=count<2?Number(random()<(stage===2?.2:.6)):1+Math.floor(random()*(count-1));
  if(mood==='calm'&&random()<.45){
    // Only the two travellers sharing the fire may both sit down.
    if(!chosen.size&&logs.has('archer')&&logs.has('mage'))return new Set(['archer','mage']);
    seats=Math.max(1,count-1);
  }
  if((mood==='grief'||stage===7)&&count>2&&random()<.7)seats=count-1;
  while(chosen.size<seats&&pool.length){
    const row=draw(pool,random);
    chosen.add(row.cls);pool.splice(pool.indexOf(row),1);
  }
  return chosen;
}

// Once, when the game chooses this gesture. The palm will rise during
// the pose, so reserve a short corridor rather than following each frame.
function clearForFlame(layout,actor,mark){
  if(!layout)return true;
  const hand=actor.palm.getWorldPosition(new THREE.Vector3());
  const from={x:hand.x,y:hand.z,z:actor.site.height+(actor.seated?.90:1.28)};
  const to={x:mark.x,y:mark.z,z:mark.y+.12};
  const dx=to.x-from.x,dy=to.y-from.y;
  for(const prop of [layout.campfire,layout.supplies,layout.practice,layout.departure,layout.journal]){
    if(!prop)continue;
    const t=THREE.MathUtils.clamp(((prop.x-from.x)*dx+(prop.y-from.y)*dy)/(dx*dx+dy*dy||1),0,1);
    if(Math.hypot(prop.x-from.x-t*dx,prop.y-from.y-t*dy)<(prop===layout.campfire?.54:.34))return false;
  }
  return !layout.sweep?.(from,to,.09)&&!layout.visual?.first(from,to);
}

export function advanceRest(scene,active,dt,blocked,quiet,path){
  if(quiet)return;
  scene.weight=THREE.MathUtils.clamp(scene.weight+(blocked?-3:2)*dt,0,1);
  if(blocked){
    // Spoken to, he puts it away.
    if(scene.action==='eat')scene.end=scene.time;
    return;
  }
  scene.time+=dt;
  const {time:now,stage,mood,random}=scene;
  if(scene.actor){
    if(now<scene.end)return;
    scene.previous=scene.actor;scene.last=scene.action;
    scene.actor=scene.path=scene.action=scene.partner=null;
    scene.next=Math.max(scene.next,now+2);
  }
  if(now<scene.next)return;
  const [,low,high]=moods[mood];
  scene.next=now+lerp(low,high,random());
  const choices=[],calm=mood==='calm',play=calm||stage>=7&&mood==='journey';
  for(const [cls,actor] of active){
    const sitting=!!actor.seated;
    const add=(action,weight=1,route)=>{
      if(route&&(!actor.locomotion||scene.walkAgain>now))return;
      const elapsed=now-(scene.recent.get(cls+action)??-100);
      if(elapsed<12)return;
      choices.push({actor,action,route,cls,weight:weight*(elapsed>30?1.3:1)});
    };
    if(mood==='guard'){add('scan');add('listen');continue;}
    if(mood==='grief'){add('bow',2);if(active.size>1)add('company');continue;}
    if(stage===1){
      add('host',2);add('shift');
      continue;
    }
    if(active.size>1)add('company',stage===8?2:.6);
    if(cls==='archer'){
      add('road',stage===2||stage===5?4:1);
      add('bow',stage===8?4:1);
      add('shift');
      if(calm||stage===2||stage===5||stage===7)add('stretch',calm?3:1);
      if(sitting&&play)add('stone');
      if(!sitting&&scene.stroll&&[2,5,6,7].includes(stage))add('stroll',2,scene.stroll);
    }else if(cls==='mage'){
      add('inspect',stage===8?4:1);
      if(stage!==8)add('mark',stage===3||stage===4?3:1);
      if(sitting&&calm){add('nap',3);add('leaves',4);}
      if(!sitting&&stage!==8)add('warm');
    }else if(cls==='knight'){
      add('scan');add('warm');
      if(path&&stage!==8&&actor.locomotion)add('watch',stage===7?6:2,path);
      if(sitting&&play)add('nap',2);
    }else if(cls==='occultist'){
      add('listen');add('bell');
      if(play){
        add('flame',2);
        if(!sitting&&scene.tree)add('tree',5,scene.tree);
      }
    }
    if(calm&&cls==='archer'&&active.size>1)add('fire');
  }
  if(!choices.length)return;
  let pool=choices.filter(c=>c.action!==scene.last);
  if(!pool.length)pool=choices;
  const others=pool.filter(c=>c.actor!==scene.previous);
  // On his first evening here that comes before anything else.
  const eater=scene.meal&&active.get('archer');scene.meal=false;
  const pick=eater?.seated?{actor:eater,action:'eat',cls:'archer'}:draw(others.length?others:pool,random);
  const {actor,action,cls,route}=pick;
  scene.actor=actor;scene.action=action;scene.path=route??null;
  scene.partner=null;
  if(action==='company'){
    const peers=Array.from(active.values()).filter(a=>a!==actor);
    scene.partner=peers[Math.floor(random()*peers.length)];
  }else if(action==='flame'){
    // Only a mark within their little corner of the fire can tempt it away.
    const mage=active.get('mage'),mark=mage?.effect?.position;
    if(actor.palm&&mark){
      const dx=mark.x-actor.site.x,dz=mark.z-actor.site.z;
      const range=Math.hypot(dx,dz);
      if(range>.85&&range<2.25&&Math.abs(mark.y-actor.site.height-1)<.65&&
         Math.abs(angle(Math.atan2(dx,dz)-actor.face))<1.2&&clearForFlame(scene.layout,actor,mark))scene.partner=mage;
    }
  }
  scene.start=now;scene.end=now+(duration[action]??4.4);
  scene.recent.set(cls+action,now);
  if(route)scene.walkAgain=now+24;
  scene.turn++;
}

// Stepping, turning on the spot or standing: one clip carries the feet, and the
// foot lock follows that same clip.
function tread(actor,subject,layers,support,weight,clock,{walk,phase,pivot,turn}){
  if(walk)subject.blend={name:'Walk',phase,amount:walk};
  else if(pivot)subject.blend={name:turn<0?'TurnLeft':'TurnRight',phase:pivot,amount:beat(pivot,0,.17,.83,1)};
  const {blend}=subject;
  if(blend)blend.amount*=weight;
  const contact=actor.contact??={subject:{},locomotion:actor.locomotion,support};
  contact.subject.clip=blend?.name??'Idle';contact.subject.phase=blend?.phase??subject.phase;
  contact.subject.footContact=!!blend;contact.subject.soleFit=!blend||blend.amount<1;
  contact.time=clock;layers.contact=contact;
}

// The first visit. He stands where he can see the way he came; at 0 he has
// seen enough, turns, walks to the log and sits down.
export const homecoming={walk:[.70,2.68],sit:[3.24,4.52],bow:4.35,settled:5.75};
export function comeToFire(actor,path,t,layers,subject,support,clock,{watch=0,sigh=0}={}){
  const {locomotion,entry,site,face}=actor,{walk:[off,there],sit:[down,on]}=homecoming;
  const gone=ease(t,off,there),stand=1-ease(t,down,on),load=1-ease(t,down+.30,on+.16);
  const index=(1-gone)*(path.points.length-1),i=Math.min(path.points.length-2,Math.floor(index));
  const a=path.points[i],b=path.points[i+1];
  entry.root.position.set(lerp(site.x,lerp(a.x,b.x,index-i),load),
    lerp(site.height,lerp(a.z,b.z,index-i),load),lerp(site.z,lerp(a.y,b.y,index-i),load));
  const back=path.heading+Math.PI,about=angle(back-path.look),round=angle(face-back);
  const away=ease(t,0,.92),home=ease(t,there-.12,there+.60);
  entry.root.rotation.y=path.look+about*away+round*home;
  if(stand>0&&stand<1)subject.blend={name:'Idle',phase:(clock/entry.model.clips.get('Idle').duration)%1,amount:stand};
  if(stand===1){
    subject.clip='Idle';subject.phase=(clock/entry.model.clips.get('Idle').duration)%1;
    tread(actor,subject,layers,support,1,clock,{walk:beat(t,off-.02,off+.36,there-.36,there),
      phase:(gone*path.length/locomotion.strideM+.03)%1,pivot:away%1||home%1,turn:away%1?about:round});
  }
  actor.moving=t>-.1&&t<homecoming.settled+.2;
  const lean=beat(t,down-.30,down+.40,down+.62,on+.30);
  const gesture=layers.gestures[0],{torso,head}=gesture.additive;
  gesture.rest=1-stand;gesture.weight*=1-stand;
  torso[0]=torso[0]*(1-stand)+.36*lean+.055*sigh;torso[1]*=1-stand;
  // He follows the light on the road, then looks where he is going to sit.
  const mind=1-ease(t,-.35,.5),seat=beat(t,there-.5,there+.1,down+.2,on);
  head[0]=head[0]*(1-stand)-.17*lean+.10*mind+.11*sigh+.16*seat;
  head[1]=head[1]*(1-stand)+watch*mind+.18*Math.sign(about)*beat(t,-.25,.2,.45,1);
}

// Sit is a seated loop. Rise into the stowed Idle, then mix in Walk only
// while travelling. Distance drives both the loop and the existing foot lock.
function patrol(actor,path,t,layers,subject,support,weight,clock){
  const {locomotion,entry,site,face}=actor;
  const stand=!actor.seated?1:beat(t,.85,1.98,8.84,10.12);
  const out=ease(t,2.48,4.35),back=ease(t,6.34,8.21);
  const distance=out-back,cycle=(out+back)*path.length/locomotion.strideM;
  const index=distance*(path.points.length-1),i=Math.min(path.points.length-2,Math.floor(index));
  const a=path.points[i],b=path.points[i+1];
  const load=!actor.seated?1:beat(t,.62,1.66,9.18,10.22);
  entry.root.position.set(lerp(site.x,lerp(a.x,b.x,index-i),load),
    lerp(site.height,lerp(a.z,b.z,index-i),load),lerp(site.z,lerp(a.y,b.y,index-i),load));
  const turn=angle(path.heading-face);
  const away=ease(t,1.98,2.47),reverse=ease(t,5.43,6.23),home=ease(t,8.27,8.84);
  const side=Math.sign(turn)||1;
  entry.root.rotation.y=face+turn*away-Math.PI*side*reverse+side*(Math.PI-Math.abs(turn))*home;
  if(stand>0&&stand<1)subject.blend={name:'Idle',phase:site.phase,amount:stand};
  if(stand===1){
    subject.clip='Idle';
    if(actor.seated)subject.phase=site.phase;
    tread(actor,subject,layers,support,weight,clock,{walk:beat(t,2.47,2.84,4,4.36)+beat(t,6.32,6.68,7.86,8.23),
      phase:(cycle+.03)%1,pivot:away%1||reverse%1||home%1,turn:reverse%1?-side:side});
  }
  actor.moving=actor.watchTime!==t&&load>0&&(actor.seated||t>=1.98&&t<=8.84)&&(distance<1||reverse%1!==0);
  actor.watchTime=t;
  const lean=!actor.seated?0:beat(t,.35,1.04,1.28,2.14)+beat(t,8.6,9.29,9.52,10.4);
  const scan=turn*.54*beat(t,0,.58,1.86,2.55)-.68*beat(t,4,4.56,4.78,5.29)
    +.78*beat(t,4.92,5.51,5.87,6.6)-.56*beat(t,7.99,8.45,8.7,9.15);
  const gesture=layers.gestures[0];
  gesture.rest=1-stand;
  gesture.weight*=1-stand;
  const {torso,head}=gesture.additive;
  if(!actor.seated){
    torso[1]+=scan*.28*weight;
    head[1]=lerp(head[1],scan*.72*weight,beat(t,0,.58,8.9,10.4));
    return;
  }
  torso[0]=torso[0]*(1-stand)+.36*lean;
  torso[1]=scan*.28*weight;
  head[1]=lerp(head[1],scan*.72*weight,beat(t,0,.42,9.4,10.4));
  head[0]=head[0]*(1-stand)-.17*lean;
}

// Author in the existing seat/gesture layer. No bone or clock writes here.
export function restGesture(actor,scene,subject,layers,attention,focus,response,quiet,support){
  const {entry,site,seated}=actor;
  const t=scene.time,p=site.phase,w=quiet?0:scene.weight;
  const age=t-scene.start,action=scene.actor===actor?scene.action:null;
  const solemn=scene.mood==='grief',guard=scene.mood==='guard';
  const life=solemn?.23:guard?.58:1;
  const shift=beat((t+17*p)%24,7,9,14,16)*w*life;
  const glance=beat((t+p*5)%7.6,2.1,2.85,3.9,4.74)*w*life;
  const small=beat((t+p*9)%12.6,4,4.86,6.1,6.94)*w*life;
  const gesture=actor.gesture??={seated:!!seated,seat:seated,additive:{torso:[0,0,0],head:[0,0,0],eyeHeight:.035}};
  gesture.rest=seated?1:0;gesture.weight=0;gesture.name=null;
  const {additive}=gesture,{torso,head}=additive;
  additive.lookAt=attention;additive.focus=focus;additive.toe=additive.palmTilt=additive.stretch=0;additive.reach=null;
  torso[0]=.026*Math.sin(t*1.84+p*6)*w;torso[1]=0;torso[2]=0;
  head[0]=.075*response;head[1]=head[2]=0;
  layers.gestures.push(gesture);
  actor.moving=false;actor.glow=actor.held=0;
  if(actor.effect)actor.effect.visible=false;
  if(actor.trick)actor.trick.visible=false;
  const pulse=!action?0:action==='stretch'?beat(age,0,1.6,3.3,stretchSeconds)*w:beat(age,0,.95,2.83,4.4)*w;
  if(!seated){
    torso[2]=(.045+.055*Math.sin(.53*t+p*6))*life*w;
    torso[1]=.12*glance;head[1]=.36*glance;head[0]+=.09*small;
    if(entry.kind==='seolo'&&!guard&&!solemn)head[1]+=actor.road*(scene.stage===2||scene.stage===3?.63:.36)*w;
    if(entry.kind==='damheo'){
      if(scene.stage===8)head[0]+=.22;
      if(!guard)torso[2]-=.10*shift;
    }
  }else if(entry.kind==='seolo'){
    torso[0]+=.12-.08*shift;torso[2]=-.03*shift;
    head[0]+=.08+.07*small-.06*shift;head[1]=.24*glance;
    gesture.weight=.46*shift;
  }else if(entry.kind==='damheo'){
    torso[0]+=.09+.12*shift;torso[2]=-.08*life;
    head[0]+=.06+.16*shift-.21*small;head[1]=-.38*glance;
    gesture.weight=.16;
  }else if(entry.kind==='sodan'){
    torso[0]+=-.12+.25*shift;torso[2]=.15;
    head[0]+=.16+.29*shift;head[1]=.46*glance;head[2]=-.19*small;
    gesture.weight=.11;additive.toe=small*.14*Math.sin(9*t);
  }else{
    torso[0]+=.32+.10*shift;
    head[0]+=.1+.15*shift;head[1]=-.43*glance;head[2]=.18*small;
    gesture.weight=.06+.58*small;
  }
  if(solemn||scene.stage===8&&entry.kind==='seolo'){
    head[0]+=.24;torso[0]+=.09;
  }
  if(action==='road'||action==='host'){
    const knot=action==='road'&&seated?beat(age,0,.7,1.16,2)*w:0;
    const road=action==='road'?beat(age,1.24,2.54,4.18,5.5)*w:pulse;
    const turn=(action==='host'?actor.host:actor.road)*road+actor.knot*knot;
    torso[0]-=.22*road*(seated?1:.25);torso[1]+=turn*.38;
    head[0]+=.19*knot-.24*road;head[1]=lerp(head[1],0,Math.max(knot,road))+turn*.62;
    gesture.weight=Math.max(gesture.weight,.56*road);
  }else if(action==='stretch'||action==='shift'){
    torso[0]-=(action==='stretch'?.37:.15)*pulse;torso[2]+=.16*pulse;head[0]-=.29*pulse;
    if(action==='stretch'){additive.stretch=pulse;additive.stretchAge=age;}
  }else if(action==='bell'){
    head[0]+=.39*pulse;head[2]-=.18*pulse;
    if(!seated)gesture.name='inspect';
    gesture.weight+=.46*pulse;
  }else if(action==='bow'){
    torso[0]+=.19*pulse;head[0]+=.31*pulse;
  }else if(action==='scan'||action==='listen'){
    const turn=(action==='listen'?-.48:.62)*pulse;
    torso[1]+=turn*.32;head[1]+=turn*.68;head[2]+=.15*pulse;
    if(guard&&pulse&&subject.clip==='Idle'){
      const name=turn>0?'TurnRight':'TurnLeft';
      if(entry.model.clips.has(name))subject.blend={name,phase:ease(age,0,4.4),amount:pulse*.53};
    }
  }else if(action==='nap'){
    const nod=beat(age,0,2.24,3.87,4.53)*w;
    torso[0]+=.32*nod;head[0]+=.54*nod;head[2]+=.13*nod;
    head[1]-=.45*beat(age,4,4.55,5.06,6)*w;
  }else if(action==='inspect'||action==='warm'){
    if(seated)gesture.weight+=.34*pulse;
    else{gesture.name=action==='inspect'?'inspect':'reach';gesture.weight=.64*pulse;}
    head[0]+=.23*pulse;
  }else if(action==='eat'){
    // From his side to the lap, a look at it, and up to the mouth three times.
    const {hip,forward,lateral}=seated,reach=additive.reach=actor.reach??={at:new THREE.Vector3(),weight:0};
    const lap=ease(age,1.55,2.55),lift=Math.max(...bites.map(at=>beat(age,at-.85,at-.12,at+.22,at+1.05)));
    const eaten=bites.filter(at=>age>at+.05).length,look=beat(age,2.1,2.7,3.3,3.8),chew=eaten&&age<11.4?1-lift:0;
    reach.weight=beat(age,.25,1.2,10.1,11.2)*w;
    reach.at.copy(hip).addScaledVector(lateral,lerp(-.21,-.05,lap)).addScaledVector(forward,lerp(-.03,.25,lap));
    reach.at.y+=lerp(.08,.25,lap);
    if(lift){
      const mouth=actor.head.getWorldPosition(actor.mouth??=new THREE.Vector3()).addScaledVector(forward,.15).addScaledVector(lateral,-.03);
      mouth.y-=.10;reach.at.lerp(mouth,lift);
    }
    const aside=beat(age,.2,1,1.4,2.2)*w,away=beat(age,5.2,6,6.2,6.8)*w+beat(age,7.9,8.4,8.6,9)*w*.6;
    gesture.weight*=1-reach.weight;
    torso[1]-=.13*aside;head[1]=lerp(head[1],-.34*aside+.62*away,Math.max(aside,away));
    head[0]+=(.16*aside+.20*look+.10*lift-.20*away+.018*Math.sin(age*13)*chew)*w;
    actor.held=age>1.35&&w>.5?left[eaten]:0;
  }else if(action==='stone'){
    const tap=beat(age,.37,1,1.22,1.88)*w;
    additive.toe-=.29*tap;head[0]+=.28*pulse;torso[0]+=.12*pulse;
    const stone=actor.trick,roll=ease(age,1,2.28);
    stone.visible=pulse>0;stone.position.copy(seated.feet[0]).addScaledVector(seated.forward,.14+.27*roll);
    stone.position.y-=.018;stone.rotation.x=roll*5;stone.scale.setScalar(pulse);
  }else if(action==='mark'||action==='leaves'){
    const first=beat(age,.45,1.16,1.79,2.62),again=beat(age,3,3.53,4.47,5.46);
    const curious=beat(age,1.7,2.52,3.34,5.7)*w;
    torso[0]+=.11*curious;head[0]+=.21*curious;head[2]=-.29*curious;
    if(!seated)gesture.name='reach';
    gesture.weight+=(.64*first+.77*again)*w;
    if(action==='mark')actor.glow=w*(beat(age,.87,1.48,1.8,2.61)+beat(age,3.28,3.88,4.57,5.48));
    else{
      const leaves=actor.trick;leaves.visible=w>0;
      for(let i=0;i<leaves.children.length;i++){
        const leaf=leaves.children[i],lift=beat(age-i*.19,.41,1.64,3.5,5.1)*w;
        leaf.scale.set(lift,.44*lift,lift);leaf.rotation.set(age*3+i,i+age,age*4);
        leaf.position.set(.21*Math.cos(age*2+i*2),lift*(.78+.15*Math.sin(age*4+i)),.21*Math.sin(age*2+i*2));
      }
    }
  }else if(action==='flame'){
    const lift=beat(age,.18,1.41,4.94,6.2)*w;
    const mark=actor.mark=scene.partner?.effect?.position;
    if(mark){
      // It stoops towards the mark, startles at the reply and darts home.
      // Her gaze stays there for a beat after her hand has caught it.
      const follow=beat(age,2.43,3.32,4.38,5.23)*w;
      const turn=angle(Math.atan2(mark.x-site.x,mark.z-site.z)-actor.face);
      const startle=beat(age,3.56,3.95,4.02,4.59)*w;
      actor.drift=.73*beat(age,1.99,3.37,3.57,4.48)*w;
      actor.float=beat(age,1.03,2.05,4.27,5.45)*w-.59*follow*(1-ease(age,4.27,4.86))+1.96*startle;
      torso[0]+=.22*follow-.10*lift-.28*startle;
      torso[1]=lerp(torso[1],turn*.32,follow);
      head[1]=lerp(head[1],turn*.68,follow);
      head[0]+=.21*follow-.22*lift-.38*startle;
      head[2]+=.30*beat(age,3.94,4.38,4.83,5.47)*w;
    }else{
      const follow=beat(age,2.84,3.47,4.09,5.33)*w;
      torso[0]-=.1*lift;torso[2]-=.23*follow;
      head[0]-=.26*lift;head[1]-=.53*follow;head[2]+=.27*follow;
      actor.drift=beat(age,2.43,3.19,3.91,5.06)*w;
      actor.float=beat(age,1.03,2.05,4.27,5.45)*w;
    }
    if(!seated)gesture.name='reach';
    gesture.weight+=.86*lift;
    additive.palmTilt=.41*beat(age,2.24,2.76,3.55,4.42)*w;
    actor.glow=beat(age,.74,1.47,4.86,5.62)*w;
  }
  if(action&&scene.path){
    const tree=scene.path.tree;
    const travel=tree?age-1.2*ease(age,4.5,6.3):age;
    patrol(actor,scene.path,travel,layers,subject,support,w,t);
    if(tree){
      const reach=beat(age,4,4.7,5.6,6.45)*w;
      gesture.name='reach';gesture.weight=reach;head[2]+=.35*reach;
      actor.tree=tree;actor.treeTime=age;
      actor.glow=(beat(age,0,.5,1.4,2)+beat(age,4,4.6,5.9,6.4))*w;
    }else if(action==='stroll')head[1]+=.57*beat(age,4.6,5,5.47,6.1)*w;
  }else actor.tree=null;

  // Responses share the initiating beat, including its pause and fade.
  const lead=scene.actor;
  if(!lead)return;
  let look=0,target=lead.site;
  if(action==='company'){look=pulse;target=scene.partner.site;}
  if(scene.action==='company'&&scene.partner===actor)look=beat(age,1,1.7,2.2,3.6)*w;
  if(scene.action==='fire'){
    const fire=beat(age,p,p+.9,3.45,5)*w;
    head[0]+=.24*fire;head[1]*=1-fire;torso[0]+=.12*fire;
  }
  if(entry.kind==='seolo'){
    if(scene.action==='watch')torso[0]-=.16*beat(age,1.6,3,6.4,8.1)*w;
    if(scene.action==='leaves')look=beat(age,1,1.9,3.62,5.4)*w;
  }
  if(entry.kind==='sodan'&&scene.action==='nap'&&lead.entry.kind==='hwigyeom'){
    look=beat(age,2,3.1,4,4.55)*w;torso[2]-=.32*look;
  }
  if(entry.kind==='damheo'){
    if(scene.action==='tree')look=beat(age,2,3,5.8,7)*w;
    if(scene.action==='flame'){
      actor.glow=beat(age,3.3,3.9,4.3,4.93)*w;
      const away=scene.partner===actor?-Math.sign(angle(Math.atan2(target.x-site.x,target.z-site.z)-actor.face)):1;
      head[1]+=away*.41*beat(age,4.1,4.7,5.35,6.2)*w;
    }
  }
  if(look){
    const yaw=angle(Math.atan2(target.x-site.x,target.z-site.z)-actor.face);
    const turn=THREE.MathUtils.clamp(yaw,-1.17,1.17)*look;
    torso[1]+=turn*.35;head[1]=head[1]*(1-look)+turn*.65;
  }
}

export function restLight(actor,world,own,scene){
  const {entry,seated}=actor;
  if(scene.mood==='guard'||scene.mood==='grief'||scene.stage===8)return;
  const {site}=actor;
  if(scene.meal&&seated&&entry.kind==='seolo'){
    actor.food=applyShadowPolicy(new THREE.Mesh(own(new THREE.SphereGeometry(.034,14,10)),own(new THREE.MeshStandardMaterial({color:0xe6dfcd,roughness:.82}))));
    actor.food.visible=false;world.add(actor.food);
  }
  const calm=scene.mood==='calm';
  if(seated&&entry.kind==='seolo'&&(calm||scene.stage===7)){
    actor.trick=applyShadowPolicy(new THREE.Mesh(own(new THREE.DodecahedronGeometry(.064)),own(new THREE.MeshStandardMaterial({color:0x967859}))));
  }else if(seated&&entry.kind==='damheo'&&calm){
    const leaves=actor.trick=new THREE.Group();
    const shape=own(new THREE.CircleGeometry(.097,5)),material=own(new THREE.MeshBasicMaterial({color:0xffaf46,side:THREE.DoubleSide}));
    for(let i=0;i<3;i++)leaves.add(new THREE.Mesh(shape,material));
    leaves.position.copy(seated.hip).addScaledVector(seated.forward,.69);
    leaves.position.y=site.height+.05;
  }
  if(actor.trick){actor.trick.visible=false;world.add(actor.trick);}
  if(!['damheo','sodan'].includes(entry.kind))return;
  let mesh;
  if(entry.kind==='damheo'){
    const strokes=stakeStrokes('M10',.15,.15),points=[];
    for(const line of [...strokes.boundary,...strokes.mark])for(let i=1;i<line.length;i++){
      points.push(...line[i-1],0,...line[i],0);
    }
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
    mesh=new THREE.LineSegments(geometry,new THREE.LineBasicMaterial({color:stakeColors.M10,
      transparent:true,depthWrite:false,toneMapped:false,blending:THREE.AdditiveBlending}));
    if(seated)mesh.position.copy(seated.hip).addScaledVector(seated.forward,.62).addScaledVector(seated.lateral,-.33);
    else mesh.position.set(site.x+.5*Math.sin(actor.face-.54),site.height+.72,site.z+.5*Math.cos(actor.face-.54));
    if(seated)mesh.position.y+=.26;
  }else{
    mesh=spiritFlame();
    mesh.material.side=THREE.FrontSide;
    const u=mesh.material.uniforms;
    u.uColor.value.set('#87cee1');u.uCore.value.set('#ecffff');u.uAsh.value.set('#475b72');
    actor.palm=entry.rig.getObjectByName('SpiritPalm')??entry.rig.getObjectByName('hand_r');
  }
  own(mesh.geometry);own(mesh.material);mesh.visible=false;
  world.add(mesh);actor.effect=mesh;
}

// What his right hand holds sits inside the curl of its fingers.
export function showMeal(actor){
  const {food,held,entry}=actor;
  if(!food)return;
  food.visible=held>0;
  if(!held)return;
  const [hand,middle,index,pinky]=(actor.fingers??=['hand_r','middle_01_r','index_01_r','pinky_01_r'].map(name=>entry.rig.getObjectByName(name)))
    .map(bone=>bone.getWorldPosition(new THREE.Vector3()));
  const along=middle.sub(hand).normalize(),up=index.sub(pinky);
  up.addScaledVector(along,-up.dot(along)).normalize();
  food.position.copy(hand).addScaledVector(along,.076).addScaledVector(up,.004).addScaledVector(up.clone().cross(along),.041);
  food.scale.setScalar(held);
}

export function showRestLight(actor,camera,t){
  const {effect,glow}=actor;
  if(!effect||!glow)return;
  effect.visible=true;
  effect.quaternion.copy(camera.quaternion);
  if(actor.palm){
    actor.palm.getWorldPosition(effect.position);
    if(actor.tree){
      const {tree,treeTime:age}=actor;
      const around=age*6,hide=age<2?1:ease(age,5,6.03);
      const dx=tree.x-camera.position.x,dz=tree.y-camera.position.z;
      const behind=age<2?-.55:.45;
      effect.position.x=lerp(effect.position.x+.17*Math.cos(around),tree.x+behind*dx/Math.hypot(dx,dz),hide);
      effect.position.z=lerp(effect.position.z+.17*Math.sin(around),tree.y+behind*dz/Math.hypot(dx,dz),hide);
      effect.position.y=lerp(effect.position.y+.14+.11*Math.sin(around),tree.z+1.32,hide);
    }else{
      if(actor.mark)effect.position.lerp(actor.mark,actor.drift);
      else{
        effect.position.x-=.34*actor.drift*Math.cos(actor.face);
        effect.position.z+=.34*actor.drift*Math.sin(actor.face);
      }
      effect.position.y+=.05+.21*actor.float+.017*Math.sin(4*t);
    }
    const u=effect.material.uniforms;
    u.uAlpha.value=glow;u.uTime.value=t;u.uPower.value=.34;
    effect.scale.set(.32*glow,.41*glow,1);
  }else{
    effect.material.opacity=glow;
    effect.scale.setScalar(.79+.21*glow);
  }
}
