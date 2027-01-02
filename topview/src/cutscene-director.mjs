import {act1Cutscenes} from './act1-cutscenes.mjs';
import {act2Cutscenes} from './act2-cutscenes.mjs';
import {THREE} from '../characters/world-api.mjs';
import {fieldZoom} from './perspective.mjs';
import {center} from './terrain.mjs';

const G=globalThis;
const clamp=value=>Math.max(0,Math.min(1,value));
const ease=value=>{const t=clamp(value);return t*t*(3-2*t);};
const living=unit=>unit&&!unit.dead&&unit.hp>0;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const byStage=new Map();
export function addCard(card){
  if(!byStage.has(card.stage))byStage.set(card.stage,[]);
  byStage.get(card.stage).push(card);
}
for(const [id,card] of Object.entries({...act1Cutscenes,...act2Cutscenes}))addCard({...card,id});
// The state of the act-2 journey: a bare flag is on, `is` names one state.
const flagged=(b,{flag,is})=>{const value=b.honroJourney?.flags?.[flag]??false;return is===undefined?!!value:value===is;};
const holds=(when,b,options,meta)=>!when||(typeof when==='function'?when(b,options,meta):flagged(b,when));
const specific=(meta,source)=>source&&meta.rowId?.startsWith(source+':');
const owns=(card,meta={})=>specific(meta,card.source)||card.extra?.includes(meta.rowId)||
  Object.keys(card.related||{}).some(source=>specific(meta,source))||card.story?.includes(meta.storyId);

function cardFor(b,stage,line,options){
  const candidate=byStage.get(stage)||[],meta=line?.[2]||{};
  const canonical=candidate.find(card=>card.staging&&card.staging===options.staging?.id);
  if(canonical&&(!canonical.source||!meta.rowId||owns(canonical,meta)))return canonical;
  return candidate.find(card=>{
    const nativeSource=options.after==='entry'?`${stage}.story`:options.after==='outcome'?`${stage}.outro`:null;
    return (owns(card,meta)||card.source&&card.source===nativeSource)&&holds(card.when,b,options,meta);
  });
}

function target(engine,ref,context,shot=false){
  if(!ref)return null;
  if(Array.isArray(ref.at))return {world:{x:ref.at[0],y:ref.at[1],z:ref.at[2]}};
  const b=engine.b,id=ref.actor?.startsWith('$')?context[ref.actor.slice(1)]:ref.actor;
  if(id){
    // A card names a companion 'p-archer'; some chapters call the same one 'archer'.
    const u=engine.unit(id)||b.honroConvoyActors?.find(unit=>unit.id===id)||
      b.units.find(unit=>unit.side===0&&!unit.summoned&&'p-'+unit.cls===id)||
      (shot?b.honroStaging?.hidden?.[id]:null);
    if(u&&(living(u)||shot&&ref.remains))return {u,...center(u),world:engine.actorWorld(u)};
  }else{
    const markerId=ref.marker==='$trigger'?context.marker:ref.marker;
    const space=G.HonroTopview.space;
    if(ref.site){
      const p=G.HonroTopview.storySite(ref.site);
      return {...p,world:engine.combat3d.toWorld(p.x,p.y,0,undefined,Infinity)};
    }
    const at=ref.anchor;
    if(at==='$window'){
      const p=engine.combat3d.waterfall?.target;
      return p&&{world:{...p,z:p.z+1.1}};
    }
    let p=markerId?b.honroMarkers?.find(m=>m.id===markerId):
      at==='$gate'?G.HonroSodanWithdrawal.gate(b):
      space?.map.anchors[at]&&space.point(at);
    // The floor the card names, where another lies over or under the anchor.
    if(p&&(ref.surfaceId||Number.isFinite(ref.z)))
      p=space.surface({x:p.x,y:p.y,...(ref.surfaceId&&{surfaceId:ref.surfaceId}),...(Number.isFinite(ref.z)&&{z:ref.z+.5})})??p;
    if(p&&Number.isFinite(p.x)&&Number.isFinite(p.y)){
      const world=engine.combat3d.toWorld(p.x,p.y,0,p.surfaceId??p.support,Number.isFinite(p.z)?p.z+.003:Infinity);
      return {...p,world:ref.lift?{...world,z:world.z+ref.lift}:world};
    }
  }
  return null;
}

function localStep(engine,unit,from,to,metres){
  if(!metres||!from||!to||unit.airborne||unit.jumping)return null;
  const combat=engine.combat3d,len=distance(from,to);
  if(len<1.0||len>7||Math.abs(to.z-from.z)>.5)return null;
  const start=combat.support(from.x,from.y,from.z+.04,s=>s.landable);
  if(!start||Math.abs(start.z-from.z)>.1)return null;
  const travel=Math.min(metres,len-.75),radius=Math.max(.23,Math.min(.5,unit.r/combat.scale));
  if(travel<.28)return null;
  const dx=(to.x-from.x)*travel/len,dy=(to.y-from.y)*travel/len;
  const at=t=>({x:from.x+dx*t,y:from.y+dy*t});
  for(let i=1;i<=8;i++){
    const p=at(i/8),floor=combat.support(p.x,p.y,from.z+.12,s=>s.landable);
    if(!floor||floor.id!==start.id||Math.abs(floor.z-start.z)>.055)return null;
    if(engine.b.units.some(other=>{
      if(other===unit||!living(other))return false;
      const q=engine.actorWorld(other);
      return q&&Math.abs(q.z-from.z)<1.5&&distance(p,q)<radius+Math.max(.25,Math.min(.6,other.r/combat.scale));
    }))return null;
  }
  for(const z of [.35,1.12]){
    if(combat.collision.sweep({...from,z:from.z+z},{...at(1),z:from.z+z},radius))return null;
  }
  return {dx,dy,travel};
}

function block(engine,action,context){
  const actor=target(engine,action.actor,context),aim=target(engine,action.towards,context,true);
  if(!actor||actor.u.honroScenePose?.kind==='move'||!actor.world)return null;
  const {u,world}=actor,to=aim?.world;
  const angle=to&&distance(to,world)>.04?Math.atan2(to.x-world.x,to.y-world.y):null;
  const step=localStep(engine,u,world,to,action.step);
  const {pose,clip,rest,seated,hold,still,loop}=action;
  return {id:u.id,angle,step,pose,clip,rest,seated,hold,still,loop};
}

function direction(a,b){return Math.atan2(Math.sin(b-a),Math.cos(b-a));}

export function sampleCutsceneActor(block,time,baseAngle){
  const {angle,step,pose}=block;
  baseAngle=block.before??baseAngle;
  let heading=angle??baseAngle;
  const turning=ease(time/.48);
  let progress=0,walk=0;
  if(step){
    if(time>=1.24){heading+=Math.PI*ease((time-1.24)/.34)*(1-ease((time-2.15)/.32));progress=1-ease((time-1.56)/.62);walk=1-progress;}
    else {progress=ease((time-.40)/.58);walk=progress;}
  }
  const weight=ease((time-(step ? .82 : .19))/.42)*(block.still?1:1-ease((time-(step ? 1.32 : 1.10))/.4));
  return {yaw:baseAngle+direction(baseAngle,heading)*turning,pose,weight,
    offset:step&&{x:step.dx*progress,y:step.dy*progress},
    stride:step&&progress>0&&progress<1?walk*step.travel:null};
}

export class Director {
  constructor(app,card){
    this.app=app;this.card=card;this.scene=app.scene;this.dialogue=app.dialogue;
    this.elapsed=0;this.motionTime=0;this.clock=0;this.actors=new Map();this.headings=new Map();
    this.kept=new Map();
  }

  read(index,context,subtitles){
    const {app,card}=this;
    if(this.index===index&&this.subtitles===subtitles)return;
    const row=this.dialogue?.lines[this.dialogue.index]?.[2];
    const engine=app.engine,b=engine.b;
    const reinforcements=b.honroState.sodanBreach?.units||[];
    this.context={...this.dialogue?.staging?.context,...row?.cutsceneContext,
      reinforcement:row?.reinforcementIds?.find(id=>living(engine.unit(id))),
      breachEast:reinforcements.find(id=>living(engine.unit(id))&&engine.unit(id).honroSpawnSource==='east')??reinforcements.at(-1),
      breachWest:reinforcements[0],...context};
    const beat=card.beats.find(b=>b.at===index);
    let latest=card.beats.findLast(b=>b.at<=index&&b.shot)?.shot??card.beats.find(b=>b.shot)?.shot;
    const setup=card.distantDialogue;
    if(setup&&index<=setup.through&&subtitles){
      const pair=setup.pair.map(ref=>target(engine,ref,this.context)).filter(Boolean);
      if(pair.length===2){
        const separated=distance(pair[0].world,pair[1].world)>=6;
        const speaker=pair.findIndex(p=>p.u.id===this.speakerId);
        const kind=!separated?'two-shot':index<=0||speaker<0?'establish':'medium';
        const key=`${kind}:${kind==='medium'?speaker:''}`;
        if(this.distant?.key!==key){
          this.distant={key,kind,speaker,at:setup.pair,anchor:setup.anchor,view:kind==='establish'?setup.establish:null,zoom:kind==='two-shot'?1.05:.77,cut:index>0};
        }
        latest=this.distant;
      }
    }
    const revisited=this.index!==undefined&&index<=this.frontier;
    this.frontier=Math.max(this.frontier??-1,index);
    this.index=index;this.motionTime=0;this.lastTick=null;this.subtitles=subtitles;
    this.pending=null;
    this.actors.clear();
    // Whoever has left by this line is not in its picture.
    this.gone=new Set(card.beats.filter(b=>b.at<=index).flatMap(b=>(b.gone??[]).map(ref=>ref.actor)));
    if(!revisited&&!app.storyHistoryOpen&&(beat?.sound||beat?.foley||beat?.placeCue||beat?.bell!=null)&&this.dialogue?.cutsceneSound!==index){
      this.dialogue.cutsceneSound=index;
      if(beat.sound)app.audio?.play(beat.sound);
      if(beat.placeCue)G.HonroTopview?.journeyCue?.(app,beat.placeCue);
      if(beat.bell!=null)globalThis.HonroMukjongAudio?.toll(app,beat.bell);
      if(beat.foley)app.audio?.skills?.ui?.(beat.foley);
    }
    // Whoever this line sets down somewhere stands there before anyone turns.
    if(!revisited)G.HonroStoryStaging?.lineStart?.(app);
    if(!revisited)for(const action of beat?.acts||[]){
      const resolved=block(app.engine,action,this.context);
      if(resolved){
        const {id,pose,clip,rest,seated,hold,loop}=resolved,kept=this.kept.get(id);
        resolved.before=this.headings.get(id);
        this.actors.set(id,resolved);
        if(resolved.angle!=null)this.headings.set(id,resolved.angle);
        if(hold)this.kept.set(id,{pose,clip,rest,seated,loop,from:this.clock,past:kept&&{...kept,until:this.clock,past:null}});
        else if(kept&&(pose||clip))kept.until??=this.clock;
      }
    }
    this.gate=revisited?0:beat?.gate??0;this.until=revisited?null:beat?.until;
    // A wordless row holds its picture that long and goes on by itself.
    this.silent=row?.silent??0;
    this.cueShot=!revisited&&beat?.next?{at:beat.after,shot:beat.next}:null;
    if(!revisited&&[...this.actors.values()].some(a=>a.step))this.gate=Math.max(this.gate,2.47);
    if(this.shot!==latest||this.tracking!==latest?.track){
      this.setShot(latest);
    }
  }

  setShot(shot){
    const {scene}=this;
    this.fromCamera={x:scene.cx,y:scene.cy,zoom:scene.zoomLevel,z:scene.lens?.elevation};this.elapsed=0;
    this.shot=shot;this.tracking=shot?.track;this.framed=null;this.mediumPose=null;this.travelled=undefined;
    scene.goalFocus=null;scene.cinematic=null;scene.storyTween=null;scene.storyFrame=null;
  }

  ownerMoving(){
    const staging=this.dialogue?.staging;
    if(!staging)return false;
    if(staging.bierMotion&&!staging.bierMotion.complete)return true;
    if(!staging.complete)return true;
    const {cue}=staging;
    return cue?.index===this.dialogue.index&&staging.cues?.[cue.index]?.some((step,i)=>step.type==='move'&&!cue.done[i]);
  }

  update(now){
    const dt=this.lastTick==null?0:Math.min(.18,Math.max(0,(now-this.lastTick)/1000));
    this.lastTick=now;
    if(document.hidden||this.app.storyHistoryOpen||this.app.modal?.classList.contains('open'))return;
    this.motionTime+=dt;this.elapsed+=dt;this.clock+=dt;
    // Battle time stands still under a card; wind, water and far lights do not.
    this.scene.airTime=(this.scene.airTime??0)+dt;
    // Nor do the people in it: on the battle's clock whoever takes a step here
    // never comes to rest, and is left in mid-stride for the rest of the talk.
    if(this.dialogue)this.scene.motionTime=(this.scene.motionTime??0)+dt;
    if(this.cueShot&&this.motionTime>=this.cueShot.at){this.setShot(this.cueShot.shot);this.cueShot=null;}
    if(this.pending&&this.settled()){const next=this.pending;this.pending=null;next();}
    else if(this.silent&&this.motionTime>=this.silent&&!this.ownerMoving()){this.silent=0;G.HonroStory.next(this.app);}
  }

  // The words wait for the picture, never for good.
  settled(){
    return this.motionTime>=this.gate&&!this.ownerMoving()&&
      (!this.until||this.motionTime>=(this.until.max??5)||flagged(this.app.engine.b,this.until));
  }

  ready(next){
    if(this.settled())return true;
    this.pending=next;return false;
  }

  camera(scene,engine,w,h){
    const shot=this.shot;
    if(!shot)return false;
    if(!this.framed||w!==this.frameW||h!==this.frameH||shot.track&&this.elapsed>=(this.nextTrackingFit??0)){
      let points=shot.at.map(ref=>target(engine,ref,this.context,true)).filter(Boolean);
      const primary=points[0];
      if(shot.kind==='medium'&&points.length===2){
        const sides=this.dialogueFlank?[this.dialogueFlank]:[1,-1];
        for(const side of sides){
          const pose=scene.frameDialogueMedium(engine,points,shot.speaker,side);
          if(!pose||!this.dialogueFlank&&!scene.frameDialogueMedium(engine,points,1-shot.speaker,side))continue;
          this.dialogueFlank=side;this.mediumPose=pose;break;
        }
      }
      if(shot.kind==='establish'&&shot.anchor){
        const landmark=target(engine,shot.anchor,this.context,true);
        if(landmark)points.push(landmark);
      }
      if(primary&&shot.near)points=points.filter(p=>!p.world||!primary.world||distance(p.world,primary.world)<=shot.near);
      if(!points.length)return false;
      const zoom=fieldZoom(w,h).normal*shot.zoom;
      this.framed=this.mediumPose?.frame??scene.frameCutscene(points,zoom,shot.focusHeight||!!shot.kind,
        shot.kind?{minZoom:fieldZoom(w,h).normal*(shot.kind==='establish'?.36:.64)}:undefined);
      if(shot.view&&this.framed){
        const {anchor,pair,eye,look,fov}=shot.view;
        const base=pair?null:anchor?target(engine,anchor,this.context,true)?.world:{x:0,y:0,z:0};
        this.viewAt=pair?this.between(engine,shot.view):base&&(([x,y,z])=>new THREE.Vector3(base.x+x,base.z+z,base.y+y));
        if(this.viewAt){
          this.travelled=undefined;
          this.viewFov=value=>Math.min(84,value*Math.max(1,h/w));
          this.mediumPose=this.lifted({frame:this.framed,position:this.viewAt(eye),look:this.viewAt(look),
            fov:this.viewFov(fov),elevation:this.viewAt([0,0,0]).y},w,h);
        }
      }
      this.nextTrackingFit=this.elapsed+.13;
      this.frameW=w;this.frameH=h;
    }
    if(!this.framed)return false;
    this.travel(shot.view,scene);
    const t=shot.cut||scene.reducedMotion.matches?1:ease(this.elapsed/(shot.track ? .80 : .52));
    const camera=key=>{
      const start=this.fromCamera?.[key],goal=this.framed[key];
      return Number.isFinite(start)&&Number.isFinite(goal)?start+(goal-start)*t:goal;
    };
    this.focusZ=camera('z');
    scene.placeCamera(camera('x'),camera('y'),camera('zoom'));
    return true;
  }

  // Two people, wherever they came to stand: x runs from the first to the
  // second, y toward the lens, which stays across from `toward`.
  between(engine,{pair,toward,eye}){
    const [a,b,far]=[...pair,toward].map(ref=>target(engine,ref,this.context,true)?.world);
    const long=a&&b?distance(a,b):0;
    if(!far||long<.3||long>7)return null;
    const x={x:(b.x-a.x)/long,y:(b.y-a.y)/long},mid={x:(a.x+b.x)/2,y:(a.y+b.y)/2,z:(a.z+b.z)/2},room=1+Math.max(0,long-1.7)*.2;
    const away=(mid.x-far.x)*-x.y+(mid.y-far.y)*x.x<0?-1:1;
    for(const side of [away,-away]){
      const at=([along,back,up])=>({x:mid.x+x.x*along-x.y*back*side*room,y:mid.y+x.y*along+x.x*back*side*room,z:mid.z+up});
      const lens=at(eye),floor=engine.combat3d.support(lens.x,lens.y,lens.z+2,this.card.stage>10?face=>face.landable:undefined);
      if(floor&&floor.z+.5>lens.z||engine.sweepTerrain({...mid,z:mid.z+1.3},lens,.2))continue;
      return p=>{const q=at(p);return new THREE.Vector3(q.x,q.z,q.y);};
    }
    return null;
  }

  // A framed picture names its speaker by the composition alone.
  get composed(){return !!(this.viewAt&&this.mediumPose);}

  // A view may drift to a second pose and rest there; the reader sets the pace
  // of the words, so the last frame has to stand as a picture by itself.
  travel(view,scene){
    if(!view?.to||!this.mediumPose||!this.viewAt||scene.reducedMotion.matches)return;
    const {to,over}=view,t=ease(this.elapsed/over);
    if(this.travelled===t)return;
    this.travelled=t;
    this.mediumPose=this.lifted({...this.mediumPose,
      position:this.viewAt(view.eye).lerp(this.viewAt(to.eye),t),
      look:this.viewAt(view.look).lerp(this.viewAt(to.look),t),
      fov:this.viewFov(view.fov+((to.fov??view.fov)-view.fov)*t)},this.frameW,this.frameH);
  }

  // On a phone held sideways the words take half the picture, not two fifths:
  // tip the lens down so that what matters stays above them.
  lifted(pose,w,h){
    const share=.085*Math.max(0,Math.min(1,(560-h)/130)),put=this.shot?.view?.put;
    // The words and the speaker's portrait take the lower left. `put` names
    // where in the picture [across, down] the point looked at has to stand.
    if(put){
      const upright=h>w,[across,down]=upright?[.5,Math.min(put[1],.30)]:[put[0],put[1]-share*.6];
      const v=Math.tan(pose.fov*Math.PI/360),to=pose.look.clone().sub(pose.position),far=to.length();
      const yaw=Math.atan2(to.x,-to.z)-Math.atan((2*across-1)*v*w/h),pitch=Math.asin(to.y/far)-Math.atan((1-2*down)*v);
      pose.look.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(far).add(pose.position);
      return pose;
    }
    if(share)pose.look.y-=2*share*Math.tan(pose.fov*Math.PI/360)*pose.position.distanceTo(pose.look);
    return pose;
  }

  // Someone on their way walks with their own legs; the card takes them up
  // again where they come to stand.
  walking(id){
    const staging=this.dialogue?.staging,cue=staging?.cue;
    return !!staging?.complete&&cue?.index===this.dialogue.index&&
      !!staging.cues?.[cue.index]?.some((step,i)=>step.type==='move'&&step.actor===id&&!cue.done[i]);
  }

  // What a person carries from one line into the next: a bowed head, a hand
  // left on the coffin. It fades when they do something else.
  carried(id){
    const share=k=>ease((this.clock-k.from)/.6)*(k.until===undefined?1:1-ease((this.clock-k.until)/.45));
    const own=this.kept.get(id);
    return own?[own,own.past].filter(Boolean).map(k=>({...k,weight:share(k),time:this.clock-k.from})).filter(k=>k.weight>0||k.until===undefined):[];
  }

  actor(id){
    if(this.walking(id)){this.headings.delete(id);this.actors.delete(id);this.kept.delete(id);return false;}
    const state=this.actors.get(id),carried=this.carried(id);
    if(state)return {state:state.hold?{...state,pose:undefined}:state,time:this.motionTime,rest:0,carried};
    const angle=this.headings.get(id);
    return (angle!=null||carried.length>0)&&{state:{angle,before:angle},time:this.motionTime,rest:0,carried};
  }
}

function enabled(app){
  const b=app.engine?.b;
  return app.scene?.world3d&&(b?.tvMap3||b?.tvCteCampaign)&&!app.training&&!b.honroCustom&&G.HonroTopview.presentation;
}
function bibleIndex(card,d){
  const meta=d.lines[d.index]?.[2],row=meta?.rowId;
  if(card.staging&&card.staging===d.staging?.id){
    if(!card.source)return d.index;
    if(!row){
      const first=d.lines.findIndex(line=>owns(card,line[2]));
      return d.index<first?d.index-first:20+d.lines.slice(first,d.index).filter(line=>!line[2]?.rowId).length;
    }
  }
  const related=Object.entries(card.related||{}).find(([source])=>specific(meta,source));
  const [key,offset]=related??[card.source,0];
  const catalogue=G.HonroNarrativeCatalogue?.data;
  const stageKey=key?.match(/^(\d+)\.(story|outro)$/);
  const source=stageKey?catalogue?.stages[stageKey[1]]?.[stageKey[2]]:catalogue?.scenes[key];
  const original=source?.findIndex(line=>line[2]?.rowId===row);
  if(d.after==='entry'&&/^arrival\./.test(row??''))return -1;
  if(d.after==='outcome'&&!owns(card,meta))return -1;
  return offset+(original>=0?original:d.lines.slice(0,d.index).filter(line=>owns(card,line[2])).length);
}

export function installCutsceneDirector(product){
  function close(app){
    if(!app.scene?.cutscene)return;
    delete app.scene.cutscene;
    product.presentation?.setCinematic(app,null);
  }

  product.cutscenes={
    authored(app,lines,options){
      if(!enabled(app))return false;
      const b=app.engine.b;
      return lines.some(line=>cardFor(b,b.honroStage,line,options));
    },
    // The steps an act-2 card gives its people on this line. They run as cues of
    // the story, so a skip or a saved battle finds them where they were going.
    steps(app,lines,index,options){
      if(!enabled(app))return [];
      const b=app.engine.b,card=cardFor(b,b.honroStage,lines[index],options);
      if(!card?.beats.some(beat=>beat.walk)||!owns(card,lines[index][2]))return [];
      const at=bibleIndex(card,{...options,lines,index});
      return card.beats.find(beat=>beat.at===at)?.walk??[];
    },
    display(app,row,controls,{stage=false}={}){
      if(!enabled(app))return false;
      const {dialogue:d,scene}=app,b=app.engine.b;
      const card=d&&(cardFor(b,b.honroStage,row,d)||
        (stage||!row?.[2]?.rowId)&&d.lines.map(line=>cardFor(b,b.honroStage,line,d)).find(Boolean));
      if(!card){close(app);return false;}
      if(scene.cutscene?.dialogue!==d||scene.cutscene.card!==card){close(app);scene.cutscene=new Director(app,card);}
      const director=scene.cutscene;
      const index=stage||!row?.[2]?.rowId&&!card.staging&&d.after!=='entry'?-1:bibleIndex(card,d);
      const native=row?.[2]?.kind==='guide'||row?.[2]?.kind==='document';
      const [speaker,line]=row||[];
      director.speakerId=null;
      if(!stage&&!native&&speaker&&speaker!=='서술'){
        const named=u=>living(u)&&u.name===speaker;
        director.speakerId=(G.HonroStoryDirection?.speaker(app,speaker)
          ??scene.visibleActors?.find(entry=>named(entry.u))?.u
          ??b.units.find(named)??b.honroConvoyActors?.find(named))?.id;
      }
      director.read(index,{},!native);
      if(native){product.presentation.setCinematic(app,null);return false;}
      if(!app.ui1?.battle?.isConnected)return false;
      product.presentation.setCinematic(app,{speaker:speaker==='서술'?'':speaker,line,silent:!!row?.[2]?.silent,...controls});
      return true;
    },
    close,
    withdrawal(app){
      if(!enabled(app)||!(app.engine.b.honroState.sodanWithdrawal?.version>=2))return;
      if(app.scene.cutscene?.card.id==='10-3b')return;
      const card=byStage.get(10).find(card=>card.id==='10-3b');
      app.scene.cutscene=new Director(app,card);
      app.scene.cutscene.read(-1,{},false);
    },
    tick(app,now){
      const director=app.scene?.cutscene;
      if(!director)return;
      if(director.dialogue!==app.dialogue)close(app);
      else director.update(now);
    },
    advance(app,action){return app.scene?.cutscene?.ready(action)??true;}
  };
}
