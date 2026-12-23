import {center} from './terrain.mjs';
import {ActorMotion,kindOf,playable,yaw} from './character-motion.mjs';

const directions=[7,1.5,5,6.5,2,3.5,4,.5];
const wrap=value=>((value%1)+1)%1;
const inView=(at,view)=>at.x>=view.x-64&&at.x<=view.right+64&&at.y>=view.y-32&&at.y<=view.bottom+96;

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

class CharacterRuntime extends ActorMotion {
  constructor(manifest,atlas,path,benchmark){
    super(manifest);
    this.atlas=atlas;
    this.path=path;
    this.cacheCells=['paced','optimized','balanced','cpu-test','adaptive'].includes(path);
    this.benchmark=benchmark;
    this.plan=null;
    this.present=new Map();
    this.live=new Set();
    this.subjects=[];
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
      const motion=this.signalledMotion(signals,u,this.manifest[kind].clips,seconds,this.atlas.entries.get(u.id));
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
