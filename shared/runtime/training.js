(function(G){'use strict';
// The practice field runs the ordinary battle and the ordinary camp window. It adds only
// a growth record that may be changed freely, and a way to put the field back.
const C=G.HONRO_CORE,H=G.HONRO_CONTENT,S=C.SKILLS,heroes=['archer','mage','knight','occultist'];
const clone=x=>JSON.parse(JSON.stringify(x));

/** A copy of the journey's record. Nothing chosen here returns to the journey. */
function profile(source){
 const p=clone(source),joined=source.recruited.filter(cls=>heroes.includes(cls));
 delete p.honroBattle;delete p.honroCampPending;
 p.recruited=heroes.slice();
 // Someone not met yet stands at the level of the one who has come furthest.
 const reached=Math.max(0,...joined.map(cls=>source.heroes[cls].xp));
 for(const cls of heroes){
  const h=p.heroes[cls];
  if(!joined.includes(cls))h.xp=Math.max(h.xp,reached);
  if(!h.honroDebugSkills)for(const t of C.TALENTS)if(t.cls===cls&&!t.passive)h.ranks[t.id]=Math.max(1,h.ranks[t.id]||0);
  h.honroDebugSkills=true;C.sanitizeLoadout(p,cls);
 }
 return G.HonroEquipment.debug(p);
}
/** Bring one skill along, as the camp window's "체험" asks. */
function carry(p,id){
 const s=S[id],h=p.heroes[s.cls],set=p.loadouts[s.cls];
 if(s.basic)return;
 h.ranks[id]=Math.max(1,h.ranks[id]||0);
 if(s.passive||set.includes(id))return;
 set[[1,2,3].find(i=>!set[i])??1]=id;
 C.sanitizeLoadout(p,s.cls);
}
const controls=()=>[['training-kit','records','기예·장비'],['training-reset','retry','다시 세우기']].map(([action,mark,name])=>
 `<button class="icon field-tool" data-action="${action}" aria-label="${name}">${G.HonroMenuUI.insignia(mark)}</button>`).join('');

function practiceHero(b){return b.units.find(v=>v.side===0&&!v.summoned&&!v.enthrall&&v.id.startsWith('p-'))||b.units.find(v=>v.side===0&&!v.summoned&&!v.enthrall);}
function busy(app){
 const b=app.engine?.b,old=b&&practiceHero(b);
 return !!(old&&(b.phase!=='aim'||b.side!==0||b.summonTurn||b.projectiles?.some(p=>p.owner===old.id)));
}
function open(app){
 app.maintenanceEntryTab='skills';
 G.HonroMaintenance.render(app,app.trainingClass);
}
/** The window has closed over the field: the hero takes up what was chosen there. */
function apply(app){
 const b=app.engine.b,old=practiceHero(b),cls=app.cls,p=app.profile;
 if(!old)return;
 const kit=cls=>JSON.stringify([cls,p.loadouts[cls],p.tuning[cls]??.5,p.heroes[cls]]);
 const worn=JSON.stringify([old.cls,old.loadout,old.tune,b.heroes[old.cls]]);
 if(kit(cls)===worn)return;
 // An enemy turn or a shot in flight keeps its actors. The choice waits for the hero's own turn.
 if(busy(app)){app.trainingQueued=true;return;}
 delete app.trainingQueued;
 const before=old.loadout,changed=old.cls!==cls;
 app.trainingClass=cls;
 for(const person of heroes)b.heroes[person]=clone(p.heroes[person]);
 let u=old;
 if(changed){
  // Keep the practice actor ID so deployed effects and summons retain their owner.
  u=C.makeUnit(cls,0,old.x,old.y,{id:old.id,name:H.hero[cls].name,loadout:[...p.loadouts[cls]],tune:p.tuning[cls]??.5});
  C.applyHero(u,b.heroes[cls],true);
  Object.assign(u,{spawnX:old.spawnX,spawnY:old.spawnY,vx:old.vx,vy:old.vy,angle:old.angle,lastPower:old.lastPower,facing:old.facing,acted:old.acted,cooldowns:{}});
  // Keep the foot in place when the old and new bodies have different heights.
  u.y+=(u.h-old.h)/2;u.spawnY+=(u.h-old.h)/2;
  u.tvHeading=old.tvHeading;u.tvStride=old.tvStride;
  if(old.tvCteSupport)u.tvCteSupport={...old.tvCteSupport};
  b.units[b.units.indexOf(old)]=u;
 }else{
  u.loadout=[...p.loadouts[cls]];u.tune=p.tuning[cls]??.5;
  C.applyHero(u,b.heroes[cls],false,'equipment');
 }
 b.sceneVersion++;
 const fresh=u.loadout.find(id=>id&&!before.includes(id));
 app.selected=app.selectedByUnit[u.id]=!changed&&fresh||(u.loadout.includes(app.selected)?app.selected:fresh||u.loadout[0]);
 app.charging=false;app.scene.previewKey='';
 app.audio?.skills?.prepareParty?.(b.units);
 app.scene.syncAim3d?.();
 app.updateHUD(true);
 if(changed)G.HonroTopview?.prepareTrainingActor?.(app);
}
setInterval(()=>{
 const app=G.HonroApp;if(!app?.trainingQueued)return;
 if(!app.training||app.engine?.b?.mode!=='practice'){delete app.trainingQueued;return;}
 if(app.screen!=='battle'||busy(app)||app.canInput?.()===false)return;
 apply(app);
},150);
G.HonroTraining={profile,carry,controls,open,apply};
})(globalThis);
