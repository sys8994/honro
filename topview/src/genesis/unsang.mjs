import {touchControls} from '../control-style.mjs';
import {partyIdentity} from '../actor-geometry.mjs';

const G=globalThis;
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const foot=u=>u.hpx.position;
const alive=u=>u&&!u.dead&&u.hp>0;
const party=u=>alive(u)&&u.side===0&&!u.summoned&&!u.enthrall&&!u.carriedBy&&!u.eaterCapturedBy&&partyIdentity(u);
const pathOf=u=>({x:foot(u).x,y:foot(u).y,z:foot(u).z});
const still=u=>!u.jumping&&!u.airborne&&!u.equipmentState?.motion&&!u.hpx?.step&&!u.hpx?.pull&&!u.hpx?.shift&&!(u.hpx?.recoil>0);
const quiet=u=>{
  const v=u.hpx?.velocity;
  return still(u)&&u.hpx?.ground&&Math.hypot(v.x,v.y,v.z)<.045;
};
const dry=p=>p&&Number.isFinite(p.z)&&!(p.waterDepth>.5);
// Distances are in HPX metres. The map, including manual CTE edits, owns
// the feet and the subjects of the three pauses, not a prescribed route.
const interests={knight:['pine-rest','cloudsea'],mage:['board-rest','ungaek-seat'],occultist:['wheel-rest','cloudsea']};
function places(e){
  const at=id=>{
    const a=e.b.honroMapAnchors[id];
    return e.combat3d.toWorld(a.x,a.y,0,a.surfaceId,a.z+.01);
  };
  const spots={};
  for(const [cls,[site,look]] of Object.entries(interests)){
    const p=at(site),q=at(look);
    spots[cls]={...p,lookX:q.x,lookY:q.y};
  }
  const hub=e.combat3d.placements.find(p=>p.id==='outer-wheel');
  const mouth=at('cave-mouth'),passage=at('passage');
  const dx=passage.x-mouth.x,dy=passage.y-mouth.y;
  // The axis points into the passage. From the lower bank or the far
  // ridge the walk is always outside, regardless of which way we look.
  const length=Math.hypot(dx,dy);
  const depth=p=>Math.abs((p.x-mouth.x)*dy-(p.y-mouth.y)*dx)>length*10?
    -Infinity:((p.x-mouth.x)*dx+(p.y-mouth.y)*dy)/length;
  return {spots,hub,depth,exit:at('exit'),summit:at('summit'),wheel:at('wheel')};
}
// A broken spoke is missing on the old gate. The sound peg starts at
// .66 radians and travels two ratchet teeth. Use its *placed* basis for
// the feet, hand contact and the visible rim (local +Z is its front).
export const wheelSweep=Math.PI*2/5;
function onWheel(hub,across,front,up=0){
  const scale=hub.scale??1,s=Math.sin(hub.rotation),c=Math.cos(hub.rotation);
  return {x:hub.x+scale*(across*c+front*s),y:hub.y+scale*(front*c-across*s),z:hub.z+scale*up};
}
const ease=t=>t*t*(3-2*t);
const order=['occultist','mage','knight','archer'];

export function bindPassage(app,signal){
  const e=app.engine,b=e.b;
  if(b.honroStage!==16||!b.tvCteCampaign||!b.honroJourney||b.honroCustom||app.training)return;
  const saved=b.honroFlow;
  delete b.honroFlow;
  e.flow=new Unsang(app,controls(app,signal));
  e.flow.enter(saved);
}

export class Unsang {
  constructor(app,ui){
    this.app=app;this.e=app.engine;this.ui=ui;
    this.walkers=new Set();this.friends=new Map();this.safe=new Map();
    this.clock=this.nextCheck=this.rest=this.noticeUntil=this.turn=0;
    this.motion=true;this.saveNeeded=true;
  }
  enter(saved){
    const {app,e}=this,b=e.b;
    this.places=places(e);
    this.yaw=saved?.yaw??0;
    this.pitch=saved?.pitch??.20;
    this.zoom=saved?.zoom??1;
    this.request=saved?.request??'closed';
    this.after=saved?0:1;
    app.cancelInput();
    const members=b.units.filter(party),lead=members.find(u=>u.cls==='archer');
    b.active=lead.id;b.phase='flow';b.tvMoveLocked=false;
    for(const u of members){
      e.worldBodies.get(u);
      this.walkers.add(u);
      if(!saved)e.face(u,0,-1);
      const at=saved?.party.find(v=>v.id===u.id);
      this.safe.set(u,at?.safe??pathOf(u));
      if(u===lead)continue;
      const i=1+order.indexOf(u.cls);
      const f={i,path:at?.path??[pathOf(lead)],stay:at?.stay??false,home:at?.home??false,pace:0,start:saved?0:.48*i};
      this.friends.set(u,f);
      if(u.cls==='occultist')this.sodan=u;
    }
    this.groundOrder=[...this.walkers];this.sample=0;
    this.last=pathOf(lead);
    this.ui.open(this);
    if(!saved)this.note('이동 WASD　·　걷기 Shift　·　시선 드래그　·　도약 Space',4,true);
  }
  speed(u){
    if(u===this.e.active)return this.slow||this.grip?1.65:4.25;
    return this.friends.get(u)?.pace??0;
  }
  jump(){this.jumpUntil=this.clock+.16;this.rest=0;}
  checkpoint(){
    const {e,app}=this,b=e.b;
    if(!app.checkpoint||app.dialogue||b.phase!=='flow'||b.honroStory||b.honroState.storyQueue?.length)return;
    const party=[];
    for(const u of this.walkers)if(alive(u)){
      if(!still(u)||!u.hpx.ground)return;
      const f=this.friends.get(u);
      party.push({id:u.id,safe:this.safe.get(u),path:f?.path??[],stay:!!f?.stay,home:!!f?.home});
    }
    const honroFlow={version:2,party,yaw:this.yaw,pitch:this.pitch,zoom:this.zoom,request:this.request};
    const entry={...b,honroFlow,turnSchema:1};
    if(!G.HonroProfileStore.validTurn(entry))return;
    app.recordCheckpoint(entry);
    this.saveNeeded=false;this.saved=pathOf(e.active);
  }
  // HPX still charges for the impact. A fatal fall leaves one HP and
  // returns just this walker, without replaying a turn or rolling back quests.
  fall(u,amount,voided=false){
    if(!this.walkers.has(u)||!voided&&u.hp>amount)return amount;
    (this.fallen??=new Set()).add(u);
    return Math.min(amount,Math.max(0,u.hp-1));
  }
  recover(){
    for(const u of this.fallen){
      if(!alive(u))continue;
      const {worldBodies}=this.e;
      worldBodies.cancelMotion(u);
      worldBodies.place(u,this.safe.get(u),true);
      const f=this.friends.get(u);
      if(f){f.blocked=0;f.probe=null;}
      else{this.app.cancelInput();this.last=pathOf(u);this.rest=0;}
      this.saveNeeded=true;
    }
    this.fallen=null;
  }
  rememberGround(){
    // Sample the landing area, not the lip just crossed or a moving body.
    for(const u of this.walkers){
      if(!alive(u)||!quiet(u)||u.hpx.quiet<.25||u.hpx.ground.normal.z<.88)continue;
      if(distance(foot(u),this.safe.get(u))>=.85)this.safeGround(u);
    }
  }
  safeGround(u){
    const p=foot(u);
    if([[.52,0],[0,.52],[-.52,0],[0,-.52]].every(([dx,dy])=>{
      const q=this.e.combat3d.support(p.x+dx,p.y+dy,p.z+.26);
      return dry(q)&&Math.abs(q.z-p.z)<.25;
    }))this.safe.set(u,pathOf(u));
  }
  note(text,seconds=3,help=false){
    this.noticeUntil=this.clock+seconds;
    this.ui.caption(text,help);
  }
  audible(u){
    const e=this.e,a=e.active;
    return alive(u)&&u.hpx.ground&&a.hpx.ground&&distance(foot(u),foot(a))<7&&Math.abs(foot(u).z-foot(a).z)<2.3&&
      !e.sweepTerrain(e.awarenessPoint(a),e.awarenessPoint(u),.035,face=>face.kind!=='water');
  }
  speak([who,line],duration){this.note((who==='서술'?'':who+'　')+line,duration);}
  listen(key,rows){
    this.saveNeeded=true;
    if(key==='trace-pond'){
      // A passing remark, on the water the player stopped to look at.
      this.voices=null;this.speak(rows[0],3.7);
    }else if(key==='wheel'){
      const b=this.e.b,knight=[...this.friends.keys()].find(u=>u.cls==='knight');
      const outside=b.honroJourney.flags.way==='outside',near=this.audible(knight);
      const lines=outside?G.HonroNarrativeCatalogue.rows('16.events.outside'):rows;
      this.speak(lines[near?1:0],3.25);
      this.voices=null;this.request='waiting';this.after=this.clock+3.6;
    }else if(key==='events.ungaek-on')this.speak(rows[0],4);
    else if(key==='events.summit')this.voices={rows:rows.slice(-2),after:this.clock+1.15};
    else if(key==='events.stone'){
      this.voices=null;
      this.saveNeeded=true;
      if(!this.noticeUntil)this.note('톡',1.5);
    }else return false;
    return true;
  }
  conversation(){
    // Commit each utterance separately. On reload, restore the current
    // subtitle, never synthesize a reply from the drain flag alone.
    // The stone is the farewell. Passing the cleft a second time or
    // restoring an interrupted subtitle cannot start another conversation.
    if(this.request==='closed'||this.request==='done')return;
    if(this.e.b.honroJourney?.fired?.behind){
      this.request='done';this.saveNeeded=true;return;
    }
    if(this.clock<this.after||this.places?.depth(foot(this.e.active))>=-4)return;
    if(this.request==='reply'&&this.after){
      this.request='done';this.saveNeeded=true;
      this.sitAt=this.clock;this.faced=null;
      const v=this.sodan;
      if(alive(v)&&this.friends.get(v)?.settled){
        const place=this.places.spots.occultist;
        this.e.face(v,place.lookX-foot(v).x,place.lookY-foot(v).y);
      }
      return;
    }
    if(this.noticeUntil||!alive(this.sodan))return;
    // No turns, terrain changes or movement while everyone is at rest.
    // A long wait on either side of a rock needs only one visibility test.
    const tick=this.e.b.hpxClock.tick;
    if(this.waitAt===tick)return;
    if(distance(foot(this.e.active),foot(this.sodan))>4.2||!this.audible(this.sodan)){this.waitAt=tick;return;}
    this.waitAt=null;
    if(this.request==='waiting')this.request='question';
    else if(this.after)this.request='reply';
    const question=this.request==='question',duration=question?3.65:2.75;
    if(this.rest>.4&&quiet(this.sodan)){
      const a=foot(this.e.active),b=foot(this.sodan);
      this.e.face(this.sodan,a.x-b.x,a.y-b.y);
      this.e.face(this.e.active,b.x-a.x,b.y-a.y);
    }
    this.speak(G.HonroNarrativeCatalogue.rows('16.events.request')[question?0:1],duration);
    this.after=this.clock+duration+.18;this.saveNeeded=true;
  }
  wheel(drive,dt){
    const {e,grip,places:{hub}}=this,u=e.active,p=foot(u);
    if(drive||u.jumping||!u.hpx.ground||this.jumpUntil>=this.clock||!grip.start&&this.clock-grip.at>4){
      this.grip=null;this.turn=0;this.ui.refresh(this);return false;
    }
    // Approach the placed prop on the same soles as free movement. A blocked
    // approach never completes the quest, and any movement releases the rim.
    if(!grip.start){
      const feet=grip.feet??=onWheel(hub,.39,1.01);
      if(distance(p,feet)>.082){
        const sin=Math.sin(hub.rotation),cos=Math.cos(hub.rotation);
        const side=(p.x-hub.x)*cos-(p.y-hub.y)*sin,front=(p.y-hub.y)*cos+(p.x-hub.x)*sin;
        // Walk round the timber foot even if approached from the spring.
        const to=front<.86?onWheel(hub,side<0?-1.48:1.48,Math.abs(side)<1.27&&front<0?front:1.15):feet;
        e.worldBodies.orderMotion(u,to.x-p.x,to.y-p.y,dt,null,1);
        return true;
      }
      e.face(u,-Math.sin(hub.rotation),-Math.cos(hub.rotation));
      grip.start=this.clock;
    }
    const age=this.clock-grip.start,t=clamp((age-.38)/1.85,0,1);
    const old=this.turn,stroke=t<.5?t*2:t*2-1;
    this.turn=(t<.5?0:.5)+.5*ease(stroke);
    if(Math.floor(2*old)!==Math.floor(2*this.turn))G.HonroTopview.journeyCue(this.app,'ratchet');
    if(t===1){
      const {marker}=this.grip;this.grip=null;
      if(G.HonroInteractions.use(this.app,marker))this.released=this.clock;
      else this.turn=0;
      this.ui.refresh(this);
    }
  }
  contact(){
    const t=this.grip?.start?(this.clock-this.grip.start)/.38:
      this.released&&this.rest>0?1-(this.clock-this.released)/.24:0;
    if(t<=0)return;
    const a=.66-wheelSweep*this.turn;
    const at=onWheel(this.places.hub,.68*Math.cos(a),.50,1.18+.68*Math.sin(a));
    return {at,weight:ease(Math.min(t,1)),load:this.turn};
  }
  partner(u){
    if(this.noticeUntil&&['question','reply'].includes(this.request))
      return u===this.sodan?this.e.active:u===this.e.active?this.sodan:null;
  }
  step(dt){
    const {e,app}=this,u=e.active,c=G.HonroTopview.controls;
    this.clock+=dt;
    if(this.noticeUntil&&this.clock>this.noticeUntil){this.noticeUntil=0;this.ui.caption('');}
    const x=c.x,y=c.y,drive=x||y;
    const approaching=this.grip&&this.wheel(drive,dt);
    if(drive){
      this.faced=null;
      const sin=Math.sin(this.yaw),cos=Math.cos(this.yaw);
      this.slow=!!this.ui.slow||c.source==='stick'&&Math.hypot(x,y)<.6;
      e.worldBodies.orderMotion(u,cos*x+sin*y,-sin*x+cos*y,dt,null,1);
    }
    if(this.jumpUntil>=this.clock&&e.worldBodies.jump(u))this.jumpUntil=0;
    this.rest=drive||this.grip||u.jumping?0:this.rest+dt;
    const here=foot(u);
    if(u.hpx.ground&&distance(this.last,here)>.48){
      // Single file in the passage. A sideways offset can land on the
      // steep edge of an otherwise walkable slope. Share these immutable
      // footprints and spread out only when a place draws someone aside.
      this.last=pathOf(u);
      for(const [v,f] of this.friends)if(!f.stay&&alive(v)){
        // When the player doubles back past a stranded walker, follow the
        // fresh track instead of trying the same impassable jump forever.
        if((!f.safe||f.blocked>.65||f.stranded)&&distance(foot(v),here)<1.55&&Math.abs(foot(v).z-here.z)<.4){
          f.path.length=0;f.blocked=0;f.probe=null;f.stranded=false;
        }
        f.path.push(this.last);
        if(f.path.length>160){
          // The last footprint in reach matters more than a target on a
          // distant island. Wait here until the walker comes back in reach.
          f.path.pop();f.stranded=true;
        }
      }
      this.motion=true;
    }
    if(this.rest>.6&&!this.motion)return;
    let moving=!!drive||!!approaching||u.jumping;
    for(const [v,f] of this.friends)if(alive(v)&&this.follow(v,f,here,dt))moving=true;
    for(const v of this.walkers){
      if(v.moving>0)v.moving=Math.max(0,v.moving-dt);
      if(v.landing>0)v.landing=Math.max(0,v.landing-dt);
    }
    e.counter++;
    e.worldBodies.advance(dt);
    if(this.fallen)this.recover();
    // A continuous run need not end before a good broad stretch can be
    // remembered. Check only the traveller who covered new ground.
    if(this.clock>=(this.sampleAt??0)){
      // Spread the four support probes across different ticks per walker.
      this.sampleAt=this.clock+.21;
      const v=this.groundOrder[this.sample++%this.groundOrder.length];
      if(alive(v)&&still(v)&&v.hpx.ground?.normal.z>.94&&
          distance(foot(v),this.safe.get(v))>2.5&&v.hpx.velocity.z>=-.1)this.safeGround(v);
    }
    this.motion=moving;
    if(!moving)for(const v of this.walkers)if(alive(v)&&(!quiet(v)||v.moving>0||v.hpx.quiet<.25))this.motion=true;
  }
  follow(u,f,here,dt){
    const {e}=this,p=foot(u),spot=this.places.spots[u.cls],d=distance(p,here);
    if(!u.hpx.ground)return false;
    if(this.clock<f.start)return true;
    // On the way back each joins as the player passes their lookout.
    // Nobody has to be fetched and nobody changes place with the camera.
    const sodan=u===this.sodan,drained=e.b.honroJourney.flags.drained;
    if(f.stay&&drained&&d<6&&Math.abs(here.z-p.z)<2.1&&
       distance(here,this.places.exit)+(sodan?3.4:1.6)<distance(spot,this.places.exit)){
      f.home=true;f.stay=false;f.settled=null;f.path=[pathOf(e.active)];f.blocked=0;this.saveNeeded=true;
    }
    // They can spot the board or the pine before the leader has stopped.
    // Sodan leaves the track for the near side of the gate as the rim moves.
    if(!f.home&&!f.stay&&spot&&(!sodan||this.grip||drained)&&
       distance(p,spot)<(sodan?4.9:4.15)&&Math.abs(p.z-spot.z)<1.25){
      f.stay=true;f.path=[];this.saveNeeded=true;
    }
    if(f.stay&&spot){
      if(distance(p,spot)<.34||f.blocked>.65){
        if(!f.settled)f.settled=this.clock;
        if(!this.seated(u)){
          const look=d<(sodan?4:2.8)&&(u.cls==='knight'||sodan&&this.request!=='done');
          e.face(u,(look?here.x:spot.lookX)-p.x,(look?here.y:spot.lookY)-p.y);
        }
        return false;
      }
    }
    const path=f.path;
    while(path.length&&distance(path[0],p)<.48)path.shift();
    // The pine and the board are close enough to notice from the
    // approach. Even when Seolo stops short, finish walking the last
    // stretch of proven ground, then step past her to the lookout.
    const eager=!sodan&&!f.home&&!f.stay&&spot&&distance(here,spot)<3.4&&Math.abs(here.z-spot.z)<1.25;
    const interval=this.places.depth(here)>-8?5.35:
      distance(here,this.places.spots.mage)<11||distance(here,this.places.wheel)<10?2.25:
      distance(here,this.places.summit)<17?4.95:2.3;
    const gap=eager?.4:interval+1.55*(f.i-1);
    if(!f.stay&&(!path.length||d<gap&&path.length<gap*3)){
      if(d<4)e.face(u,here.x-p.x,here.y-p.y);
      return false;
    }
    const goal=f.stay?spot:path[0],dx=goal.x-p.x,dy=goal.y-p.y;
    // Never send a follower into a gap because the leader jumped over it.
    // Probe again only when the target changes or the body moves.
    if(f.probe!==goal||!f.at||distance(f.at,p)>.21){
      // The lower end of a steep rise can gain more than the cast
      // height in .42 m. Probe the next stride there, not past it.
      const ahead=goal.z>p.z+.2?.24:.42;
      const t=Math.min(1,ahead/Math.hypot(dx,dy));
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
        distance(foot(v),foot(u))>.82&&distance(foot(v),foot(u))<(v===this.sodan?3.15:2.45)&&Math.abs(foot(v).z-foot(u).z)<.3)return v;
  }
  seated(u){
    if(!u.hpx?.ground||u.moving>0||u.dead||u.jumping)return 0;
    const pair=u===this.sodan||u===this.e.active;
    if(pair&&(this.grip||this.request==='question'||this.request==='reply'||
        this.request==='waiting'&&this.clock<this.after))return 0;
    const f=this.friends.get(u);
    const age=f?.stay&&f.settled&&u.cls!=='knight'?this.clock-f.settled:
      u===this.e.active&&this.rest>2&&this.neighbour(u)?this.rest-1:0;
    const wait=pair&&this.sitAt?Math.min(age,this.clock-this.sitAt):age;
    return ease(clamp((wait-1)/.8,0,1));
  }
  events(dt){
    const {app,e}=this,b=e.b,u=e.active;
    if(b.phase!=='flow'||this.clock<this.nextCheck)return;
    if(!alive(u)){if(app.checkMission(e,true))this.ui.close(this);return;}
    this.nextCheck=this.clock+.1;
    const p=foot(u),moving=this.rest<.65;
    if(moving||this.saveNeeded||this.motion||this.wasMoving){
      if(u.hpx.ground&&still(u))G.HonroAct2.tick(app,dt);
      if(!app.dialogue&&this.rest>=.34&&u.hpx.ground&&G.HonroObservation.resolve(app,u))this.saveNeeded=true;
      if(!app.dialogue)G.HonroStory.drain(app);
      if(app.dialogue){this.voices=null;return;}
      if(b.honroState.act2.done.out&&app.checkMission(e,true)){this.ui.close(this);return;}
      this.ui.refresh(this);
    }
    if(!moving&&!this.motion&&this.wasMoving)this.rememberGround();
    this.wasMoving=moving||this.motion;
    const voice=this.voices;
    if(voice&&this.clock>=voice.after){
      const row=voice.rows[0],speaker=[...this.walkers].find(v=>v.name===row[0]);
      if(distance(p,this.places.summit)>9||this.clock>voice.after+4)this.voices=null;
      else if(!this.noticeUntil&&this.audible(speaker)){
        this.speak(row,3);voice.after=this.clock+3.35;
        if(voice.rows.shift()&&voice.rows.length===0)this.voices=null;
      }
    }
    this.conversation();
    if(this.rest>1.4&&!this.faced&&!moving&&!this.motion&&this.request!=='question'&&this.request!=='reply'){
      const v=this.neighbour(u);
      if(v){
        this.faced=v;
        const place=this.places.spots[v.cls];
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
  const touch=touchControls;
  let drag;
  function recall(){
    const f=e.flow;if(!f||f.noticeUntil&&['question','reply'].includes(f.request))return;
    const key=e.b.honroState.act2.done.wheel?'out':'wheel';
    const step=e.b.honroAct2Steps.find(s=>s.id===key);
    f.note(step.hint||step.title,4);
  }
  function use(){
    const u=e.active,f=e.flow;
    if(!f||!app.canInput()||!u.hpx.ground||u.jumping)return;
    const m=e.b.honroMarkers.find(m=>m.id==='wheel');
    if(!m||!G.HonroInteractions.eligibility(app,m).ok)return;
    app.cancelInput();
    if(f.grip)return;
    f.grip={at:f.clock,marker:m};f.voices=null;turn.hidden=true;
    f.rest=0;f.motion=true;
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
  signal.addEventListener('abort',()=>{el.remove();battle.removeAttribute('data-flow');},{once:true});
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
      const show=!e.flow.grip&&!!m&&!m.collected&&!!e.active.hpx.ground&&G.HonroInteractions.eligibility(app,m).ok;
      if(turn.hidden===show)turn.hidden=!show;
      if(show){
        const label=m.verb+(touch()?'':'　E');
        if(turn.textContent!==label)turn.textContent=label;
      }
    }
  };
  return ui;
}
