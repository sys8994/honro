// The last fork of the sluice is below this point. Both the high tunnel and
// the wet yard have already paid for their approach. No combat order from
// this side of the bend may change a position on the other side.
import {partyIdentity} from '../actor-geometry.mjs';

const G=globalThis;
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const foot=u=>u.hpx.position;
const alive=u=>u&&!u.dead&&u.hp>0;
const party=u=>alive(u)&&u.side===0&&!u.summoned&&!u.enthrall&&!u.carriedBy&&!u.eaterCapturedBy&&partyIdentity(u);
const pathOf=u=>({x:foot(u).x,y:foot(u).y,z:foot(u).z});
const entrance=p=>p.x>81&&p.x<91&&p.y<=66&&p.y>=54&&p.z>7&&p.z<13;
const still=u=>!u.jumping&&!u.airborne&&!u.equipmentState?.motion&&!u.hpx?.step&&!u.hpx?.pull&&!u.hpx?.shift&&!(u.hpx?.recoil>0);
const quiet=u=>{
  const v=u.hpx?.velocity;
  return still(u)&&u.hpx?.ground&&Math.hypot(v.x,v.y,v.z)<.045;
};
const spatial=['x','y','vx','vy','angle','facing','tvHeading','tvCteSupport','tvStride','moving','jumping','landing','hpx','tvPath'];
const location=u=>Object.fromEntries(spatial.map(k=>[k,u[k]]));
const dry=p=>p&&Number.isFinite(p.z)&&!(p.waterDepth>.5);
const stop=(x,y,lookX,lookY)=>({x,y,lookX,lookY});
// Places to look, never waypoints for the player.
const places={knight:stop(57.4,39.1,46,65),mage:stop(27.2,40.1,23.4,39.5),occultist:stop(23.8,26.5,17,50)};
// Leave the centre of the view to the walker. A ledge narrower than a
// shoulder brings the company back onto exactly the leader's footing.
function shoulder(e,p,i,dx,dy){
  // Beyond the last bend the slab and rain arch span open air.
  if(p.x<66)return p;
  const across=(i===2?1.08:-1.04)/Math.max(.001,Math.hypot(dx,dy));
  const x=p.x-dy*across,y=p.y+dx*across;
  const edge=e.combat3d.support(p.x-dy*across*1.62,p.y+dx*across*1.62,p.z+.26);
  if(!dry(edge)||edge.z<p.z-.22)return p;
  const floor=e.combat3d.support(x,y,p.z+.26);
  return dry(floor)&&floor.z>=p.z-.22?{x,y,z:floor.z}:p;
}
const order=['occultist','mage','knight','archer'];

export function bindPassage(app,signal){
  const e=app.engine,b=e.b;
  if(b.honroStage!==15||!b.tvCteCampaign||!b.honroJourney||b.honroCustom||app.training)return;
  const ui=controls(app,signal),previous=b.honroFlow;
  delete b.honroFlow;
  let inside=false;
  e.enterPassage=()=>{
    if(b.phase!=='aim'||b.side!==0||!e.active?.hpx||!party(e.active))return;
    const p=foot(e.active);
    if(inside){
      if(p.y>67||p.y<63)inside=false;
      return;
    }
    if(!entrance(p)||!app.canInput()||app.charging||app.scene.priorityCamera||b.projectiles.length||
       b.enemyTurn||b.allyTurn||b.summonTurn||b.honroStory||b.honroState.storyQueue?.length||
       !e.active.hpx.ground||!still(e.active)||b.volley||
       b.units.some(u=>alive(u)&&(u.side===1&&u.hpx&&distance(p,foot(u))<10||!still(u)||u.meleeAction||u.beastAction||u!==e.active&&e.worldBodies.bodyBusy(u))))return;
    // A reload on the near bank, facing home, must not cross a second time.
    if(e.active.hpx.velocity.y>=-.01)return;
    begin();
  };
  function begin(saved){
    const flow=new Unsang(app,ui,()=>{inside=true;});
    e.flow=flow;
    flow.enter(saved);
  }
  if(previous)begin(previous);
}

export class Unsang {
  constructor(app,ui,onLeave){
    this.app=app;this.e=app.engine;this.ui=ui;this.onLeave=onLeave;
    this.walkers=new Set();this.friends=new Map();
    this.clock=this.nextCheck=this.rest=this.noticeUntil=0;
    this.motion=true;this.saveNeeded=true;
  }
  enter(saved){
    const {app,e}=this,b=e.b;
    this.tactical={active:b.active,phase:b.phase,tvMoveLocked:b.tvMoveLocked};
    this.origin=new Map();
    const gate=pathOf(e.active),members=b.units.filter(party);
    const lead=members.find(u=>u.cls==='archer')??e.active;
    const row=[lead,...members.filter(u=>u!==lead).sort((a,b)=>order.indexOf(a.cls)-order.indexOf(b.cls))];
    this.gate=gate;
    this.yaw=saved?.yaw??(app.scene.artilleryView?app.scene.artilleryYaw:app.scene.viewYaw)??0;
    this.pitch=saved?.pitch??.20;
    this.zoom=saved?.zoom??1;
    this.departed=saved?.departed??false;
    app.captureTurnView?.();
    app.cancelInput();
    // The tactical motor just paid up to this foothold. Retaining its drive
    // velocity here would bill braking on the first frame after the walk.
    if(!saved)e.worldBodies.place(e.active,gate,true);
    for(const [i,u] of row.entries()){
      this.origin.set(u,structuredClone(location(u)));
      this.walkers.add(u);
      const at=saved?.party.find(v=>v.id===u.id);
      let p=at?.p??gate;
      if(!at&&i){
        const x=gate.x+(86-gate.x)*Math.min(1,i*.6),y=gate.y+i*1.65;
        const z=e.combat3d.support(x,y,gate.z+.35)?.z??gate.z;
        p=shoulder(e,{x,y,z},i,0,-1);
      }
      const ground=e.combat3d.support(p.x,p.y,p.z+1.2);
      if(!dry(ground)||Math.abs(ground.z-p.z)>1.6){
        this.walkers.delete(u);continue;
      }
      if(at||i||u!==e.active)e.worldBodies.place(u,{x:p.x,y:p.y,z:ground.z},true);
      e.worldBodies.cancelMotion(u);
      e.face(u,at?.dx??0,at?.dy??-1);
      if(i)this.friends.set(u,{i,path:at?.path??[],stay:at?.stay??false,home:at?.home??false,pace:0});
    }
    b.active=lead.id;b.phase='flow';b.tvMoveLocked=false;
    this.last=pathOf(lead);
    this.ui.open(this);
    if(!saved)this.note('이동 WASD　·　걷기 Shift　·　시선 드래그　·　도약 Space',4,true);
  }
  speed(u){return u===this.e.active?this.slow?1.65:4.25:this.friends.get(u)?.pace??0;}
  jump(){this.jumpUntil=this.clock+.16;this.rest=0;}
  // The turn saved here really is the interrupted turn. The walking positions
  // have their own schema and never become deployment sites or attack origins.
  checkpoint(){
    const {e,app}=this,b=e.b;
    if(!app.checkpoint||app.dialogue||b.honroStory||b.honroState.storyQueue?.length||
       ![...this.walkers].every(u=>!alive(u)||still(u)&&u.hpx.ground))return;
    const party=[];
    for(const u of this.walkers)if(alive(u)){
      const f=this.friends.get(u);
      party.push({id:u.id,p:pathOf(u),dx:u.tvHeading?.x??0,dy:u.tvHeading?.y??-1,
        path:f?.path??[],stay:!!f?.stay,home:!!f?.home});
    }
    const honroFlow={version:1,party,yaw:this.yaw,pitch:this.pitch,zoom:this.zoom,departed:this.departed};
    const units=b.units.map(u=>this.origin.has(u)&&alive(u)?{...u,...this.origin.get(u)}:u);
    const entry={...b,...this.tactical,units,honroFlow,turnSchema:1};
    if(!G.HonroProfileStore.validTurn(entry))return;
    app.recordCheckpoint(entry);
    this.saveNeeded=false;this.saved=pathOf(e.active);
  }
  leave(){
    const {app,e}=this,b=e.b;
    app.cancelInput();
    for(const [u,site] of this.origin)if(alive(u)){
      e.worldBodies.cancelMotion(u);
      e.worldBodies.place(u,site.hpx.position,true);
      Object.assign(u,site);
    }
    b.active=this.tactical.active;b.phase=this.tactical.phase;b.tvMoveLocked=this.tactical.tvMoveLocked;
    delete e.flow;
    this.onLeave();
    this.ui.close(this);
    app.dirty=true;app.uiAge=1;
    if(!alive(e.active)){
      if(!app.checkMission(e))e.finishAction(true);
    }else if(app.checkpoint&&!b.honroStory){
      app.captureTurnView?.();
      app.recordCheckpoint({...b,turnSchema:1});
    }
  }
  note(text,seconds=3,help=false){
    this.noticeUntil=this.clock+seconds;
    this.ui.caption(text,help);
  }
  wheelLines(rows){
    // Do not cut to the pine, or make Seolo answer an absent companion.
    const near=new Set();
    for(const u of this.walkers)if(alive(u)&&distance(foot(u),foot(this.e.active))<9)near.add(u.name);
    return rows.filter(([who])=>who==='서술'||near.has(who)&&(who!=='설오'||near.has('소단')));
  }
  // Take only the two voices heard on the open rock. Fast walkers will
  // already be across the arch and never have to clear a backlog of shots.
  listen(key,rows){
    if(key==='events.ungaek-on'){
      this.note(rows[0][0]+'　'+rows[0][1],4.5);
      this.saveNeeded=true;return true;
    }
    if(key==='sluice:or'){
      this.saveNeeded=true;return true;
    }
    if(key==='events.summit'){
      this.voices={rows:rows.slice(-2),after:this.clock+1.7};
      this.saveNeeded=true;return true;
    }
    if(key==='events.stone'){
      this.note('♪　톡',1.5);this.saveNeeded=true;return true;
    }
    this.saveNeeded=true;
    return false;
  }
  step(dt){
    const {e,app}=this,u=e.active,c=G.HonroTopview.controls;
    this.clock+=dt;
    if(this.noticeUntil&&this.clock>this.noticeUntil){this.noticeUntil=0;this.ui.caption('');}
    const x=c.x,y=c.y,drive=x||y;
    if(drive){
      this.faced=null;
      const sin=Math.sin(this.yaw),cos=Math.cos(this.yaw);
      this.slow=!!this.ui.slow||c.source==='stick'&&Math.hypot(x,y)<.6;
      e.worldBodies.orderMotion(u,cos*x+sin*y,-sin*x+cos*y,dt,null,1);
    }
    if(this.jumpUntil>=this.clock&&e.worldBodies.jump(u))this.jumpUntil=0;
    this.rest=drive||u.jumping?0:this.rest+dt;
    const here=foot(u);
    if(u.hpx.ground&&distance(this.last,here)>.48){
      const dx=here.x-this.last.x,dy=here.y-this.last.y;
      this.last=pathOf(u);
      for(const f of this.friends.values())if(!f.stay){
        f.path.push(shoulder(e,this.last,f.i,dx,dy));
        if(f.path.length>160)f.path.shift();
      }
      this.motion=true;
    }
    if(this.rest>.6&&!this.motion)return;
    let moving=!!drive||u.jumping;
    for(const [v,f] of this.friends)if(alive(v)&&this.follow(v,f,here,dt))moving=true;
    for(const v of this.walkers){
      if(v.moving>0)v.moving=Math.max(0,v.moving-dt);
      if(v.landing>0)v.landing=Math.max(0,v.landing-dt);
    }
    e.counter++;
    e.worldBodies.advance(dt);
    this.motion=moving;
    if(!moving)for(const v of this.walkers)if(alive(v)&&(!quiet(v)||v.moving>0||v.hpx.quiet<.25))this.motion=true;
  }
  follow(u,f,here,dt){
    const {e}=this,p=foot(u),spot=places[u.cls],d=distance(p,here);
    if(!u.hpx.ground)return false;
    // On the way back each joins as the player passes their lookout.
    // Nobody has to be fetched and nobody changes place with the camera.
    if(f.stay&&e.b.honroJourney.flags.drained&&d<6&&
       (u.cls==='occultist'?here.y>29:here.x>spot.x+2.5)){
      f.home=true;f.stay=false;f.path=[pathOf(e.active)];f.blocked=0;this.saveNeeded=true;
    }
    if(!f.home&&!f.stay&&spot&&distance(p,spot)<(u.cls==='occultist'?2.4:2.9)&&Math.abs(p.z-here.z)<2.2){
      f.stay=true;f.path=[];this.saveNeeded=true;
    }
    if(f.stay&&spot){
      if(distance(p,spot)<.34||f.blocked>.65){
        if(!f.settled)f.settled=this.clock;
        if(!this.seated(u)){
          const look=d<2.8&&u.cls==='knight';
          e.face(u,(look?here.x:spot.lookX)-p.x,(look?here.y:spot.lookY)-p.y);
        }
        return false;
      }
    }
    const path=f.path;
    while(path.length&&distance(path[0],p)<.48)path.shift();
    const gap=(here.x<30?1.5:here.x<66?4.95:2.05)+1.55*(f.i-1);
    if(!f.stay&&(!path.length||d<gap&&path.length<gap*3)){
      if(d<4)e.face(u,here.x-p.x,here.y-p.y);
      return false;
    }
    const goal=f.stay?spot:path[0],dx=goal.x-p.x,dy=goal.y-p.y;
    // Never send a follower into a gap because the leader jumped over it.
    // Probe again only when the target changes or the body moves.
    if(f.probe!==goal||!f.at||distance(f.at,p)>.22){
      const t=Math.min(1,.55/Math.hypot(dx,dy));
      const floor=e.combat3d.support(p.x+dx*t,p.y+dy*t,p.z+.42);
      f.probe=goal;f.at={...p};f.safe=dry(floor)&&floor.z>=p.z-.46;
    }
    if(!f.safe||f.blocked>.65){
      if(!f.stay&&d<2.5){path.length=0;f.blocked=0;}
      return false;
    }
    f.pace=f.stay?1.4:clamp(2.35+(d-gap)*.95,1.55,4.85);
    f.blocked=u.hpx.blocked>8?(f.blocked??0)+dt:0;
    e.worldBodies.orderMotion(u,dx,dy,dt,null,1);
    return true;
  }
  neighbour(u){
    for(const [v,f] of this.friends)if(f.stay&&f.settled&&v.cls!=='knight'&&alive(v)&&
        distance(foot(v),foot(u))>.82&&distance(foot(v),foot(u))<2.45&&Math.abs(foot(v).z-foot(u).z)<.3)return v;
  }
  seated(u){
    if(!u.hpx?.ground||u.moving>0||u.dead||u.jumping)return 0;
    const f=this.friends.get(u);
    const age=f?.stay&&f.settled&&u.cls!=='knight'?this.clock-f.settled:
      u===this.e.active&&this.rest>2&&this.neighbour(u)?this.rest-1:0;
    const t=clamp((age-1)/.8,0,1);
    return t*t*(3-2*t);
  }
  events(dt){
    const {app,e}=this,b=e.b,u=e.active;
    if(!alive(u)){this.leave();return;}
    if(this.clock<this.nextCheck)return;
    this.nextCheck=this.clock+.1;
    const p=foot(u);
    if(p.y<this.gate.y-1.4)this.departed=true;
    if(p.y>=this.gate.y+(this.departed?-.45:.45)&&p.x>80&&p.x<92&&u.hpx.ground&&still(u)){
      this.leave();return;
    }
    const moving=this.rest<.65;
    if(moving||this.saveNeeded||this.motion){
      G.HonroAct2.tick(app,dt);
      if(!app.dialogue&&this.rest>=.34&&u.hpx.ground&&G.HonroObservation.resolve(app,u))this.saveNeeded=true;
      if(!app.dialogue)G.HonroStory.drain(app);
      if(app.dialogue){this.voices=null;return;}
    }
    const voice=this.voices;
    if(voice&&this.clock>=voice.after){
      const [who,line]=voice.rows[0],speaker=[...this.walkers].find(v=>alive(v)&&v.name===who);
      if(p.x<48||p.x>63||this.clock>voice.after+4)this.voices=null;
      else if(speaker&&distance(p,foot(speaker))<8){
        this.note(who+'　'+line,3);voice.after=this.clock+3.35;
        if(voice.rows.shift()&&voice.rows.length===0)this.voices=null;
      }
    }
    if(moving||this.saveNeeded)this.ui.refresh(this);
    if(this.rest>1.4&&!this.faced&&!moving&&this.motion===false){
      const v=this.neighbour(u);
      if(v){
        this.faced=v;
        const place=places[v.cls];
        e.face(u,place.lookX-p.x,place.lookY-p.y);
      }
    }
    if((this.saveNeeded||!moving&&this.saved&&distance(p,this.saved)>2)&&this.clock>=(this.retryAt??0)){
      this.retryAt=this.clock+.4;
      this.checkpoint();
    }
  }
}

function controls(app,signal){
  const {scene,engine:e}=app,battle=scene.canvas.closest('.battle');
  const el=document.createElement('aside');
  el.className='unsang';
  el.innerHTML=`<nav><button data-action="pause" aria-label="잠시 멈춤">${G.HonroFA.icon('pause','',17)}</button>
    <button class="recall" aria-label="목표 확인">${G.HonroFA.icon('compass','',19)}</button></nav>
    <output hidden aria-live="polite"></output><button class="leap">도약</button><button class="turn" hidden></button>`;
  const text=el.querySelector('output'),turn=el.querySelector('.turn');
  const touch=()=>!app.ui1?.desktop;
  let drag;
  function recall(){
    const f=e.flow;if(!f)return;
    const key=e.b.honroState.act2.done.wheel?'out':'wheel';
    f.note(e.b.honroAct2Steps.find(s=>s.id===key).hint,4);
  }
  function use(){
    const u=e.active,f=e.flow;
    if(!f||!app.canInput()||!u.hpx.ground||u.jumping)return;
    const m=e.b.honroMarkers.find(m=>m.id==='wheel');
    if(!m||!G.HonroInteractions.eligibility(app,m).ok)return;
    app.cancelInput();
    if(G.HonroInteractions.use(app,m)){
      f.saveNeeded=true;f.voices=null;turn.hidden=true;
      G.HonroAct2.tick(app,0);
      G.HonroStory.drain(app);
    }
  }
  el.querySelector('.recall').onclick=recall;
  el.querySelector('.leap').onpointerdown=ev=>{ev.preventDefault();if(app.canInput())e.flow?.jump();};
  turn.onclick=use;
  const opts={signal,capture:true,passive:false};
  for(const type of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture','wheel']){
    battle.addEventListener(type,ev=>{
      const f=e.flow;
      if(!f||ev.target!==scene.canvas||scene.uiBlocked())return;
      ev.preventDefault();ev.stopImmediatePropagation();
      if(type==='wheel'){f.zoom=clamp(f.zoom*Math.exp(ev.deltaY*.001),.66,1.65);return;}
      if(type==='pointerdown'&&!drag){
        scene.canvas.setPointerCapture(ev.pointerId);
        drag={id:ev.pointerId,x:ev.clientX,y:ev.clientY};
      }
      if(drag?.id!==ev.pointerId)return;
      if(type==='pointermove'){
        const rate=(app.profile.settings.aimTurnScale??1)*.005;
        f.yaw-=(ev.clientX-drag.x)*rate;
        f.pitch=clamp(f.pitch+(ev.clientY-drag.y)*rate,-.63,1.06);
        drag.x=ev.clientX;drag.y=ev.clientY;
      }else if(type!=='pointerdown')drag=null;
    },opts);
  }
  const ui={
    open(){
      battle.append(el);battle.setAttribute('data-flow','');
      scene.setArtilleryView(true);
      scene.manual=false;
      G.HonroAttackCamera.resume(scene);
    },
    close(f){
      battle.removeAttribute('data-flow');el.remove();
      scene.viewYaw=f.yaw;scene.manual=false;
      scene.setArtilleryView(!!scene.directView());
      scene.endWalk?.(f.yaw);
      G.HonroAttackCamera.resume(scene);
    },
    cancel(){drag=null;ui.slow=false;if(e.flow)e.flow.jumpUntil=0;},
    key(ev){
      if(!e.flow||app.dialogue||app.modal.classList.contains('open')||ev.code==='Escape'||ev.ctrlKey||ev.metaKey||ev.altKey)return false;
      if(ev.code==='ShiftLeft'||ev.code==='ShiftRight')ui.slow=ev.type==='keydown';
      if(ev.type==='keydown'&&!ev.repeat&&app.canInput()){
        if(ev.code==='Space')e.flow.jump();
        if(ev.code==='KeyE')use();
        if(ev.code==='KeyM')recall();
      }
      return ev.code!=='Tab'&&ev.code!=='Enter';
    },
    caption(line,help){
      text.textContent=help&&touch()?'왼쪽 이동　·　화면 끌어 둘러보기':line;
      text.hidden=!line;
    },
    refresh(){
      const m=e.b.honroMarkers.find(m=>m.id==='wheel');
      const show=!!m&&!m.collected&&!!e.active.hpx.ground&&G.HonroInteractions.eligibility(app,m).ok;
      if(turn.hidden===show)turn.hidden=!show;
      if(show){
        const label=m.verb+(touch()?'':'　E');
        if(turn.textContent!==label)turn.textContent=label;
      }
    }
  };
  return ui;
}
