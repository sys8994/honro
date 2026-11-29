import {poseOf} from './actors.mjs';
import {center} from './terrain.mjs';
import {actorKind} from './body.mjs';

const kinds={archer:'seolo',mage:'damheo',knight:'hwigyeom',occultist:'sodan'};
const speed={seolo:2.71,damheo:2.45,hwigyeom:2.70,sodan:2.68};
const directions=[7,1.5,5,6.5,2,3.5,4,.5];
const patternClips={release:'Attack',merge:'Attack',link:'Attack',recover:'Recover'};
const wrap=value=>((value%1)+1)%1;
const yaw=bearing=>{
  const theta=bearing*Math.PI/4,x=Math.sin(theta),y=2*Math.cos(theta);
  return Math.atan2(y-x,y+x);
};
const playable=new Set(Object.values(kinds));
function kindOf(u){
  if(u.partyKind)return u.partyKind;
  if(u.summonKind)return 'summon_'+u.summonKind;
  const kind=actorKind(u);
  return u.side===1||u.side===0&&!u.summoned&&playable.has(kind)?kind:null;
}
const inView=(at,view)=>at.x>=view.x-64&&at.x<=view.right+64&&at.y>=view.y-32&&at.y<=view.bottom+96;
function visualHeading(u,warning,motion,fallback){
  if(warning?.impact&&warning.origin)return {x:warning.impact.x-warning.origin.x,y:warning.impact.y-warning.origin.y};
  return motion?.heading??u.tvHeading??{x:fallback,y:0};
}

export async function loadCharacters(base,params) {
  const perf=params.get('characterPerf');
  const available=typeof Worker==='function'&&typeof OffscreenCanvas==='function'&&typeof createImageBitmap==='function';
  const specified=['copy','direct','bitmap','worker','compact','paced','skinned','optimized','balanced','cpu-test','adaptive'].includes(perf);
  let selected=specified?perf:available?'adaptive':'direct';
  const cardURL=new URL('assets/characters3d/manifest.json',base);
  const response=await fetch(cardURL);
  if(!response.ok)throw Error('Character model manifest '+response.status);
  const manifest=await response.json();
  const assets=new URL('.',cardURL);
  const createAtlas=async path=>{
    const paced=['paced','optimized','balanced','cpu-test','adaptive'].includes(path);
    const compact=path==='compact'||paced;
    const options={profile:!!perf,tight:compact,shareSkin:compact,pace:paced,
      budget:['balanced','cpu-test','adaptive'].includes(path),cpu:path==='adaptive'?'auto':path==='cpu-test',
      specialize:['skinned','optimized','balanced','cpu-test','adaptive'].includes(path)};
    if(['copy','direct','bitmap'].includes(path)){
      return (await import('../characters/renderer.mjs')).loadAtlas(assets,manifest,{...options,path});
    }
    return (await import('../characters/mailbox.mjs')).loadWorkerAtlas(assets,manifest,{...options,path:paced?'retained':'bitmap'});
  };
  let atlas;
  try{
    atlas=await createAtlas(selected);
  }catch(error){
    if(specified||selected!=='adaptive')throw error;
    console.warn('Character worker initialization failed. Retrying on the main thread.',error);
    selected='direct';
    atlas=await createAtlas(selected);
  }
  return new CharacterRuntime(manifest,atlas,selected,!!perf);
}

class CharacterRuntime {
  constructor(manifest,atlas,path,benchmark){
    this.manifest=manifest;
    this.atlas=atlas;
    this.path=path;
    this.cacheCells=['paced','optimized','balanced','cpu-test','adaptive'].includes(path);
    this.benchmark=benchmark;
    this.plan=null;
    this.playerState=new Map();
    this.present=new Map();
    this.live=new Set();
    this.subjects=[];
    this.launches=new Map();
    this.motions=new WeakMap();
  }

  set(plan){
    if(!this.benchmark)throw Error('Character benchmark is not enabled');
    this.plan=plan;
    this.planAt=performance.now()/1000;
    this.atlas.setMaterial(plan?.material);
  }

  handles(u){return kindOf(u)!==null;}
  art(id){return this.present.get(id)?.entry;}
  clip(id){
    const state=this.present.get(id),entry=state?.entry;
    return entry?{name:entry.clip?.name??entry.clip,phase:entry.phase,yaw:entry.yaw}:null;
  }

  recordMotion(scene,event){
    const launch=event.type==='topviewActorLaunch';
    const name=launch||event.executed?'Attack':patternClips[event.phase];
    if(!name)return;
    let signals=this.motions.get(scene);
    if(!signals){signals=new Map();this.motions.set(scene,signals);}
    const actor=scene.lastEngine?.unit(event.id),foot=actor&&center(actor);
    const heading=foot&&Number.isFinite(event.x)&&Number.isFinite(event.y)?{x:event.x-foot.x,y:event.y-foot.y}:null;
    signals.set(event.id,{name,heading,launch,executed:event.executed,at:performance.now()/1000});
  }

  player(u,kind,projection,seconds,charging,active,motion){
    const pose=poseOf(u,charging,active===u.id),clips=this.manifest[kind].clips;
    const warning=u.side===1?u.honroMonsterWindup:null;
    const wanted=pose==='dead'||pose==='hurt'?pose:warning?'prepare':pose;
    const h=visualHeading(u,warning,motion,1);
    const heading=projection.forward(h.x,h.y),bearing=-Math.atan2(heading.x,heading.y)/(Math.PI/4);
    const stride=u.tvStride??0,last=this.playerState.get(u.id);
    const walk=(last?.walk??0)+Math.max(0,stride-(last?.stride??stride))*Math.hypot(heading.x,heading.y/.5)/40;
    const step=wrap(walk/(clips.Walk*speed[kind]));
    const state=last?.wanted===wanted?last:{wanted,at:seconds,stride,walk,stepAt:last?.step??step};
    state.stride=stride;state.walk=walk;
    this.playerState.set(u.id,state);
    let elapsed=seconds-state.at,clip='Idle',phase=wrap(seconds/clips.Idle);
    if(wanted==='prepare'){
      if(elapsed<(clips.Draw??0)){clip='Draw';phase=elapsed/clips.Draw;}
      else {clip=clips.Hold?'Hold':'Draw';phase=1;}
    }else if(wanted==='attack'||wanted==='recover'){
      if(last?.wanted==='attack'&&wanted==='recover'){state.at=last.at;elapsed=seconds-state.at;}
      const action=kind==='seolo'?'Release':'Skill';
      if(elapsed<clips[action]){clip=action;phase=elapsed/clips[action];}
      else if(kind==='seolo'&&clips.Recover){clip='Recover';phase=Math.min(1,(elapsed-clips[action])/clips.Recover);}
      else{clip=action;phase=1;}
    }else if(wanted==='hurt'||wanted==='dead'){
      clip=wanted==='hurt'?'Hurt':'Death';phase=Math.min(1,elapsed/(clips[clip]??1));
    }else if(wanted==='walk'){
      if(elapsed<(clips.Start??0)){clip='Start';phase=elapsed/clips.Start;}
      else{
        clip='Walk';state.joinDistance??=walk;
        const join=clips.Start?(kind==='seolo'?1/3:.25):state.stepAt;
        phase=wrap((walk-state.joinDistance)/(clips.Walk*speed[kind])+join);
        state.step=phase;
      }
    }else if(last?.wanted==='walk'||last?.stop){
      const stop=`Stop${String(Math.round(state.stepAt*12)%12).padStart(2,'0')}`;
      if(elapsed<(clips[stop]??0)){state.stop=true;clip=stop;phase=elapsed/clips[stop];}
    }
    if(motion&&!warning&&wanted!=='hurt'&&wanted!=='dead')({name:clip,phase}=motion);
    if(!Object.hasOwn(clips,clip)){clip='Idle';phase=0;}
    return {id:u.id,kind,clip,phase,yaw:yaw(bearing),active:u.id===active};
  }

  creature(u,kind,projection,seconds,active,motion){
    const clips=this.manifest[kind].clips,warning=u.honroMonsterWindup||u.enemyEffectCast;
    const heading=visualHeading(u,warning,motion,-1);
    const h=projection.forward(heading.x,heading.y);
    const bearing=-Math.atan2(h.x,h.y)/(Math.PI/4);
    const pose=poseOf(u,false,active===u.id);
    const launch=this.launches.get(u.id);
    const recentlyFired=launch&&launch.age<(clips.Attack??0);
    const wanted=pose==='dead'||pose==='hurt'?pose:warning?'prepare':recentlyFired?'attack':pose;
    const struck=u.beastAction?.struck;
    const phaseAt=(clip,elapsed)=>Math.max(0,Math.min(1,elapsed/(clips[clip]??1)));
    const last=this.playerState.get(u.id),stride=u.tvStride??0;
    const distance=(last?.distance??0)+Math.max(0,stride-(last?.stride??stride))*Math.hypot(h.x,h.y/.5)/40;
    const state=last?.wanted===wanted?last:{wanted,at:seconds,distance,stride};
    state.stride=stride;state.distance=distance;
    this.playerState.set(u.id,state);
    const t=seconds-state.at;
    let clip='Idle',phase=wrap((seconds+(u.id.length%7)*.19)/clips.Idle);
    if(wanted==='walk'){
      clip='Walk';phase=wrap(distance/(this.manifest[kind].strideM??.7));
    }else if(wanted==='prepare'){
      clip='Prepare';phase=u.beastAction?Math.min(1,u.beastAction.elapsed/.42):phaseAt(clip,t);
    }else if(wanted==='attack'){
      clip='Attack';
      phase=u.beastAction?Math.max(struck ? .49 : 0,Math.min(1,(u.beastAction.elapsed-.42)/.22)):phaseAt(clip,recentlyFired?launch.age:t);
    }else if(wanted==='recover'){
      clip='Recover';phase=u.beastAction?Math.min(1,(u.beastAction.elapsed-.64)/.42):phaseAt(clip,t);
    }else if(wanted==='hurt'||wanted==='dead'){
      clip=wanted==='hurt'?'Hurt':'Death';phase=phaseAt(clip,t);
    }
    if(motion&&!warning&&wanted!=='hurt'&&wanted!=='dead')({name:clip,phase}=motion);
    return {id:u.id,kind,clip,phase,yaw:yaw(bearing),active:active===u.id};
  }

  signalledMotion(signals,u,clips,seconds){
    const event=signals?.get(u.id);
    if(!event)return null;
    let name=event.name;
    if(name==='Attack'&&!clips.Attack)name=event.launch?(clips.Release?'Release':'Skill'):'Cast';
    const elapsed=seconds-event.at,duration=clips[name];
    if((event.launch||event.executed)&&!event.acknowledged){
      const entry=this.atlas.entries.get(u.id);
      const rendered=(entry?.clip?.name??entry?.clip)===name&&entry.sampledAt>=event.at&&entry.phase>=.45;
      event.acknowledged=rendered;
      // A slow frame can outlast the flight. Submit its release pose once,
      // within the existing recovery window, before advancing to recovery.
      if(!rendered&&elapsed<duration+(clips.Recover??0)){
        return {name,phase:Math.min(.52,elapsed/duration),heading:event.heading};
      }
    }
    if(elapsed<duration)return {name,phase:elapsed/duration,heading:event.heading};
    if(event.name==='Attack'&&clips.Recover){
      const phase=(elapsed-duration)/clips.Recover;
      if(phase<1||u.anim>.13)return {name:'Recover',phase:Math.min(phase,1),heading:event.heading};
    }
    signals.delete(u.id);
    return null;
  }

  probes(hero,projection,view,seconds){
    const {count,clip='Walk',model='mix',frozen=false,keepHero=false,placement='field',bearing,mixMotion=false}=this.plan;
    const size=count-(keepHero?1:0),cols=count<=4?count:count<=24?6:8,rows=Math.ceil(count/Math.max(1,cols));
    const width=view.right-view.x,height=view.bottom-view.y;
    const start=projection.forward(hero.x,hero.y-hero.h*.5);
    const all=Object.keys(this.manifest).filter(kind=>model==='field'||playable.has(kind));
    const units=[];
    for(let i=0;i<size;i++){
      const col=i%cols,row=Math.floor(i/cols),kind=model==='mix'||model==='field'?all[i%all.length]:model;
      let x=view.x+width*(.1+.8*(col+.5)/cols);
      let y=view.y+height*(.21+.72*(row+.5)/rows);
      if(count<=4){x=start.x+[-37.5,35.5,108.5,213.5][col];y=start.y+[14,1,2,-42][col];}
      if(placement==='offscreen'&&i%2===1)x+=width*1.5;
      const clips=this.manifest[kind].clips;
      const role=clips.Skill?'Skill':'Release';
      const action=clip==='RoleAction'?role:mixMotion&&i%6===0?'Walk':mixMotion&&i%8===3?role:clip;
      const c=projection.inverse(x,y),duration=clips[action]??1;
      const phase=this.plan.phase??(frozen ? .36 : wrap(seconds/duration+.137*i));
      units.push({...hero,id:`render-probe-${i}`,partyKind:kind,visualOnly:true,x:c.x,y:c.y+hero.h*.5,dead:false,hurt:0,
        preview:{id:`render-probe-${i}`,kind,clip:action,phase,yaw:yaw(bearing??directions[i%8]),active:false}});
    }
    return units;
  }

  prepare(b,hero,projection,view,k,charging,scene){
    const seconds=performance.now()/1000;
    if(this.battle!==b||this.owner!==scene.canvas){
      this.battle=b;this.atlas.clear();this.playerState.clear();this.origin=seconds;this.owner=scene.canvas;
      if(!this.ownerWatch){
        this.ownerWatch=new MutationObserver(()=>{
          if(this.owner&&!this.owner.isConnected){
            this.atlas.clear();this.playerState.clear();this.present.clear();this.battle=null;this.owner=null;
          }
        });
        this.ownerWatch.observe(document.getElementById('app'),{childList:true});
      }
    }
    let units=b.units;
    if(this.plan){
      const natives=this.plan.keepHero?units:units.filter(u=>!kindOf(u));
      units=natives.concat(this.probes(hero,projection,view,seconds-this.planAt));
    }
    this.present.clear();this.live.clear();this.subjects.length=0;
    const signals=this.motions.get(scene);
    this.launches.clear();
    for(const shot of b.projectiles){
      if(!this.launches.has(shot.owner)||shot.age<this.launches.get(shot.owner).age)this.launches.set(shot.owner,shot);
    }
    for(const u of units){
      const kind=kindOf(u);
      if(!kind)continue;
      if(!Object.hasOwn(this.manifest,kind))throw Error(`Missing Act I model for ${u.id} (${kind})`);
      if(u.dead&&scene.time-(scene.departures.get(u.id)??scene.time)>1.45)continue;
      this.live.add(u.id);
      if(u.honroMonsterState?.mergedInto)continue;
      const motion=this.signalledMotion(signals,u,this.manifest[kind].clips,seconds);
      const subject=u.preview??(playable.has(kind)?this.player(u,kind,projection,seconds-this.origin,charging,b.active,motion):
        this.creature(u,kind,projection,seconds-this.origin,b.active,motion));
      const p=center(u),at=projection.forward(p.x,p.y);
      if(!inView(at,view))continue;
      this.present.set(u.id,subject);this.subjects.push(subject);
    }
    for(const id of this.playerState.keys())if(!this.live.has(id))this.playerState.delete(id);
    this.atlas.draw(this.subjects,this.live,k,seconds);
    this.artMs=0;this.artWrites=0;
    return units;
  }

  paint(ctx,entry,x,y){this.atlas.paint(ctx,entry,x,y);}
  stats(){return {path:this.path,artMs:this.artMs,artWrites:this.artWrites,...this.atlas.stats()};}
}
