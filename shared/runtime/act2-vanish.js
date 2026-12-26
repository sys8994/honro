(function(G){'use strict';
// 18장. The first plain arrow that comes near the bell does not land.
// It is a real arrow: drawn, paid for, flown. Then the shot is given back whole,
// and the journey remembers it once (`vanished`). Nothing here is left to chance,
// and an arrow that meets anything first is only an arrow.
const A=G.HonroAct2,J=G.HonroAct2Journey,B=G.HonroBellAnomaly,C=G.HONRO_CORE;
const place=b=>J.active(b)?G.HonroTopview?.space?.map?.vanish??null:null;
const open=b=>{const at=place(b);return at&&!J.flag(b,'vanished')?at:null;};
const inside=(at,p)=>{const q=p.xyz;return !!q&&Math.hypot(q.x-at.at[0],q.y-at.at[1])<=at.r&&q.z>=at.z[0]&&q.z<=at.z[1];};
// What the chapter asks to be shot is never taken from the player.
function wanted(b,plan){
 const t=plan?.terrain&&b.terrain?.find(t=>t.id===plan.terrain),u=plan?.unit&&b.units.find(u=>u.id===plan.unit);
 return !!(t&&(t.honroQuestTarget||t.hp)||u&&(u.boss||u.honroObjectiveTarget||u.honroProtected));
}
function ready(e,id,angle,power,ai,elevation,stance){
 const b=e.b,at=open(b),u=e.active;
 if(!at||ai||id!==at.skill||!u||u.side!==0||u.summoned||u.enthrall||stance||b.projectiles.length||b.volley)return null;
 return wanted(b,e.predict(u,C.SKILLS[id],angle,power,null,true,false,elevation))?null:at;
}
const give=b=>{const s=J.state(b),shot=s.flight;delete s.flight;return shot;};
function attach(app,e){
 if(!place(e.b)||e.honroVanish)return;e.honroVanish=true;
 // Closed while it flew: the archer still has the arrow.
 const left=give(e.b);if(left)B.restore(e.b,left.before);
 const fire=e.fire.bind(e),tick=e.tick.bind(e);
 e.fire=function(id,angle,power,ai,order,elevation,stance,shown){
  const at=ready(e,id,angle,power,ai,elevation,stance),before=at&&B.capture(e.b);
  const fired=fire(id,angle,power,ai,order,elevation,stance,shown);
  if(fired&&at){const b=e.b,p=b.projectiles.find(p=>p.skill===id&&p.owner===b.active&&!p.child&&!p.autonomous);if(p)J.state(b).flight={before,arrow:p.id};}
  return fired;
 };
 e.tick=function(dt){
  const b=e.b,s=J.active(b)&&J.state(b),shot=s&&s.flight,out=tick(dt);
  if(!shot||e.b!==b)return out;
  const p=b.projectiles.find(p=>p.id===shot.arrow),at=open(b);
  if(!p||!at){delete s.flight;return out;}
  if(inside(at,p)){give(b);B.restore(b,shot.before);J.state(b).flags.vanished=true;app.dirty=true;app.cancelInput?.();e.emit('change');e.emit('save');}
  return out;
 };
}
const before=A.attach;A.attach=function(app,e){const out=before(app,e);attach(app,e);return out;};
G.HonroAct2Vanish={attach,inside,wanted,open};
})(globalThis);
