// One walk through the valley: who is near, where it is safe, what was found, where to
// rest, and what happens to a hero who falls. The fight itself is field.mjs.
import {regionAt,rests} from './lands.mjs';
import {Places,drawRound,openMap} from './map.mjs';
import {Wild} from './wild.mjs';
import {Story} from './story.mjs';
import {openDebug} from './debug.mjs';

const G=globalThis,product=G.HonroTopview;
const CALM=4.5;              // s without anyone after the hero before wounds begin to close
const MEND=.011,BREATH=.05;  // of the whole, each second of calm
const DOWN=2.6,VEIL=700;

export function openRoad(app,field){
  const e=app.engine,b=e.b,panels=[];
  field.wild=new Wild(app,field);
  field.places=new Places(app,field);
  field.story=new Story(app,field);
  let started=false,calm=0,nextSave=20,nextLook=0,place=null,armory=null,closePanel=null,falling=null;

  // ── What is said on the edge of the picture ─────────────────────────
  const sign=(text,small='')=>{
    const host=app.root.querySelector('.battle');if(!host)return;
    host.querySelector('.road-sign')?.remove();
    const n=document.createElement('div');n.className='road-sign';n.setAttribute('role','status');
    n.innerHTML='<b></b><small></small>';n.firstChild.textContent=text;n.lastChild.textContent=small;host.append(n);
    n.addEventListener('animationend',()=>n.remove());
  };
  const title=text=>{const n=document.getElementById('road-place');if(n&&n.textContent!==text)n.textContent=text;};
  field.onSight=s=>sign(s.name);
  field.onCleared=p=>field.story.onCleared(p);

  // ── Safety ─────────────────────────────────────────────────────────
  const safeNow=r=>!r.until||!!b.honroJourney?.flags?.[r.until];
  const shelter=()=>rests.find(r=>safeNow(r)&&Math.hypot(r.x-field.at.x,r.y-field.at.y)<r.r)??null;
  let safe=null;
  field.safe=()=>safe;
  field.song=()=>{
    const finale=field.story.song?.();
    if(finale)return finale;
    if(safe&&!field.hunted)return {state:'main'};
    return {state:'battle',stage:regionAt(field.at.x,field.at.y).song,near:field.hunted};
  };
  const {activationAllies}=e;
  // Nobody follows into the light of a kept fire, unless they were shot at from it.
  e.activationAllies=function(){return safe&&!field.hunted?activationAllies.call(this).filter(u=>u.side!==0):activationAllies.call(this);};

  // ── Falling and getting up ─────────────────────────────────────────
  const home=()=>{
    const {lit}=field.places;
    return rests.filter(r=>lit.has(r.id)&&safeNow(r)).sort((a,z)=>Math.hypot(a.x-field.at.x,a.y-field.at.y)-Math.hypot(z.x-field.at.x,z.y-field.at.y))[0]??rests[0];
  };
  const veil=async (go,text='')=>{
    const n=document.createElement('div');n.className='road-veil';n.textContent=text;app.root.append(n);
    n.getBoundingClientRect();n.dataset.on='';
    await new Promise(r=>setTimeout(r,VEIL));
    try{go();}finally{setTimeout(()=>{delete n.dataset.on;setTimeout(()=>n.remove(),VEIL);},320);}
  };
  const arrive=r=>{
    field.wild.packs.forEach(p=>p.out&&!p.told&&field.wild.release(p));
    field.putDown({x:r.x+(r.dx??1.6),y:r.y+(r.dy??1.8)});
    field.active.moving=0;app.scene.lookAhead?.();
  };
  const whole=()=>{const u=field.active;u.hp=u.maxHp;u.focus=u.maxFocus;u.stun=u.bound=0;u.cooldowns={};delete u.lastStandUsed;delete u.enemySoftBind;};
  field.onFall=()=>{
    app.cancelInput();app.audio?.play('lose');
    falling={until:performance.now()+DOWN*1000};
  };
  const rise=()=>{
    falling=null;const r=home();
    veil(()=>{arrive(r);whole();field.rise();calm=9;field.save();},r.name+'에서 눈을 떴다');
  };

  // ── Panels ─────────────────────────────────────────────────────────
  const pause=on=>{
    app.roadPanel=on;if(app.scene)app.scene.storyFrozen=on||undefined;
    if(on){app.cancelInput();document.exitPointerLock?.();}else{app.last=app.prev=performance.now();app.uiAge=1;}
  };
  const show=close=>{closePanel?.();closePanel=()=>{closePanel=null;close();pause(false);};pause(true);};
  const map=travel=>{
    if(closePanel)return closePanel();
    show(openMap(app,field,travel?{travel,onTravel:id=>{const r=rests.find(q=>q.id===id);closePanel?.();veil(()=>{arrive(r);field.save();},r.name);}}:{}));
  };
  const openArmory=(tab='status')=>{
    closePanel?.();
    const host=document.createElement('div');host.className='road-armory';/* the armory's own sheet is written for the page's root */host.id='app';app.root.parentNode.append(host);
    armory={root:app.root,stop:app.stopBattle,host};
    app.profile.heroes=b.heroes;app.maintenanceEntryTab=tab;
    app.root=host;app.stopBattle=()=>{};
    pause(true);document.exitPointerLock?.();
    G.HonroMaintenance.render(app,field.active.cls);
  };
  const closeArmory=()=>{
    if(!armory)return null;
    const {root,host}=armory,u=field.active,C=G.HONRO_CORE;
    delete app.stopBattle;app.root=root;app.screen='battle';host.remove();armory=null;
    b.heroes=app.profile.heroes;
    const part=u.hp/u.maxHp;
    u.loadout=app.profile.loadouts[u.cls].filter(Boolean);C.applyHero(u,b.heroes[u.cls]);
    u.hp=Math.max(1,Math.round(u.maxHp*part));u.focus=Math.min(u.focus,u.maxFocus);
    field.measure();
    if(!app.combatSkills(u).includes(app.selected))app.selected=app.selectedByUnit[u.id]=app.combatSkills(u)[0];
    pause(false);app.updateHUD(true);app.updateAudio();field.save();
    return true;
  };
  const rest=id=>{
    const r=rests.find(q=>q.id===id);if(!r||closePanel)return;
    const fresh=!field.places.lit.has(id);field.places.lit.add(id);
    whole();field.save();app.audio?.play('heal');
    const box=document.createElement('section');box.className='road-rest';
    box.innerHTML=`<h2></h2><p>${fresh?'불을 켜 두었다. 지도에서 이곳으로 걸어올 수 있다.':'몸과 숨이 돌아왔다. 길은 저장되었다.'}</p><div><button data-do="armory">기예와 장비를 살핀다</button><button data-do="travel">켜 둔 불을 따라 걷는다</button><button data-do="close" class="primary">길로 나선다</button></div>`;
    box.querySelector('h2').textContent=r.name;
    app.root.append(box);
    show(()=>{box.remove();const next=field.afterRest;field.afterRest=null;if(next)queueMicrotask(()=>!closePanel&&!armory&&next());});
    box.addEventListener('click',ev=>{const a=ev.target.closest('[data-do]')?.dataset.do;if(a==='armory')openArmory();else if(a==='travel'){closePanel();map(id);}else if(a==='close'){closePanel();app.scene.relock?.();}});
    box.querySelector('.primary').focus();
  };
  field.rest=rest;

  // ── Talking ────────────────────────────────────────────────────────
  // The lens stays at the hero's shoulder; the hero turns to whoever speaks.
  G.HonroStoryFraming={...G.HonroStoryFraming,focus(){
    const said=app.dialogue?.lines?.[app.dialogue.index]?.[0],u=field.active,a=field.at;
    const who=said&&b.units.filter(v=>v.name===said&&v!==u).map(v=>({v,p:e.actorWorld(v)})).filter(q=>Math.hypot(q.p.x-a.x,q.p.y-a.y)<16)[0];
    if(who&&who.v.id!==field.facing){field.facing=who.v.id;e.face(u,who.p.x-a.x,who.p.y-a.y);app.scene.lookAhead();}
    return true;
  }};

  // ── Keys ───────────────────────────────────────────────────────────
  const controller=new AbortController(),{signal}=controller;
  const alive=()=>app.engine===e&&G.HonroApp===app;
  addEventListener('keydown',ev=>{
    if(!alive()){controller.abort();return;}
    if(ev.target?.closest?.('input,textarea,select')||ev.ctrlKey||ev.metaKey||ev.altKey)return;
    if(ev.code==='ShiftLeft'||ev.code==='ShiftRight'){field.sprint=true;return;}
    if(armory){if(ev.code==='Escape'&&!app.modal.classList.contains('open')&&!app.maintenance?.confirm){ev.preventDefault();ev.stopImmediatePropagation();closeArmory();}return;}
    if(app.screen!=='battle')return;
    const eat=run=>{ev.preventDefault();ev.stopImmediatePropagation();if(!ev.repeat)run();};
    if(closePanel){if(['Escape','KeyM'].includes(ev.code))eat(closePanel);return;}
    if(app.dialogue||app.modal.classList.contains('open')||falling)return;
    if(ev.code==='KeyM')eat(()=>map());
    else if(ev.code==='KeyR')ev.stopImmediatePropagation();
    else if(ev.code==='KeyK')eat(()=>{if(field.hunted)app.notify('쫓기는 동안에는 짐을 풀 수 없습니다.');else openArmory();});
    else if(ev.code==='F2')eat(()=>show(openDebug(app,field,{openArmory,arrive,whole,close:()=>closePanel?.()})));
  },{capture:true,signal});
  addEventListener('keyup',ev=>{if(ev.code==='ShiftLeft'||ev.code==='ShiftRight')field.sprint=false;},{capture:true,signal});
  addEventListener('blur',()=>{field.sprint=false;},{signal});
  addEventListener('pagehide',()=>{if(alive()&&started)field.save();},{signal});

  const begin=()=>{
    started=true;
    const {scene}=app,{uiBlocked}=scene;
    scene.keepsLens=true;scene.setArtilleryView(true);
    scene.uiBlocked=()=>uiBlocked()||!!app.roadPanel||!!falling;
    field.resume?.();field.story.begin(!!field.resume);safe=shelter();app.updateAudio();
    product.minimap=drawRound;
  };
  return {
    rest,closeArmory,openMap:map,sign,
    riseAgain:rise,
    home(){const r=home();veil(()=>{arrive(r);field.save();},r.name);},
    dispose(){controller.abort();closePanel?.();},
    /** Simulation time. */
    tick(dt){
      if(!started)return;
      field.wild.tick(dt);
      const u=field.active;
      calm=field.hunted?0:calm+dt;
      if(calm>CALM&&u.hp>0&&!falling){
        const rate=safe?4:1;
        if(u.hp<u.maxHp*(safe?1:.7)){u.mend=(u.mend??0)+u.maxHp*MEND*rate*dt;const n=Math.floor(u.mend);if(n){u.hp=Math.min(u.maxHp,u.hp+n);u.mend-=n;}}
        u.focus=Math.min(u.maxFocus,u.focus+u.maxFocus*BREATH*dt);
      }
      nextLook-=dt;
      if(nextLook<0){
        nextLook=.35;
        field.places.tick();safe=shelter();field.story.tick();
        const region=regionAt(field.at.x,field.at.y),here=safe?.name??region.name;
        title(here);
        if(place!==here){const first=place===null;place=here;if(!first)sign(here,safe?'불이 켜진 곳':'');app.updateAudio();}
        b.honroReach=safe&&!field.hunted?{sight:9,pursuit:14}:{sight:Math.min(40,27+region.level*1.1),pursuit:52};
        field.press=Math.max(.5,1.15-region.level*.05);
      }
      nextSave-=dt;
      if(nextSave<0&&calm>2&&!app.dialogue){nextSave=30;field.save();}
    },
    /** Once a displayed frame. */
    begin,
    frame(){
      if(falling&&performance.now()>falling.until)rise();
    }
  };
}
