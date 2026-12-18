(function(G){'use strict';
const S=G.HonroScene.prototype,event=S.event;
S.drawDamageNumbers=function(e){
 if(!this.damageNumbers?.size)return;
 for(const [key,f]of this.damageNumbers)if((this.time||0)-f.updated>1.5)this.damageNumbers.delete(key);
 if(!this.damageNumbers.size)return;
 const {w,h,d}=this.size(),c=this.ctx;
 c.save();c.setTransform(d,0,0,d,0,0);c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
 const top=document.querySelector?.('.battle-head')?.getBoundingClientRect?.().bottom||80;
 for(const f of this.damageNumbers?.values()||[]){const age=(this.time||0)-f.updated;if(age>1.5)continue;
  const u=e.unit(f.targetId);if(u?.eaterCapturedBy)continue;const at=this.damageNumberAnchor(u,f),x=at.x,y=at.y-9-Math.min(22,age*20);
  if(x<-60||x>w+60||y<top-30||y>h+50)continue;
  c.save();c.translate(x,y);const bump=1+(f.zone==='C'?.05:.14)*Math.max(0,1-age/.16);if(f.zone==='C')c.translate(0,-3*Math.max(0,1-age/.2));c.scale(bump,bump);c.globalAlpha=Math.min(1,(1.5-age)/.4);
  const fallback=(f.critical?'900 24':'800 20')+'px "Malgun Gothic",system-ui';
  c.font=G.HonroTopview?.canvasFont?.(f.critical?'section':'value',fallback,f.critical?600:500)??fallback;
  c.strokeStyle=f.zone==='B'&&age<.4?'#b3271f':f.zone==='C'?'#4f585b':'#102025';c.lineWidth=f.zone?4:3;c.strokeText(String(Math.round(f.total)),0,0);c.fillStyle=f.critical?'#f5cd76':f.color;c.fillText(String(Math.round(f.total)),0,0);
  if(f.critical){const label='700 9px "Malgun Gothic",system-ui';c.font=G.HonroTopview?.canvasFont?.('micro',label)??label;c.fillText('치명',0,-18);}
  // MONSTER-CORE zone cue: B short red rim, C dull rim with a small bounce; independent of critical.
  if(f.zone){const label='700 9px "Malgun Gothic",system-ui';c.font=G.HonroTopview?.canvasFont?.('micro',label)??label;c.fillStyle=f.zone==='B'?'#ff7a68':'#aab4b6';c.fillText(f.zone==='B'?'약점':'보호',0,17);}c.restore();
 }
 c.restore();return;
};
// One retained number per target and attack; projectile children retain shot IDs.
// This is presentation state, never battle state or a replayed save reward.
S.event=function(ev){
 if(ev.type==='level'&&ev.targetId&&ev.value>ev.previousLevel){
  this.levelUps??=new Map();const old=this.levelUps.get(ev.targetId);
  this.levelUps.set(ev.targetId,{before:old?Math.min(old.before,ev.previousLevel):ev.previousLevel,after:ev.value,age:0});
  return;
 }
 if(ev.type==='fx'&&ev.damage>0&&ev.targetId)this.settledHits?.delete(ev.targetId);
 if(ev.type==='fx'&&ev.damage>0&&ev.targetId&&ev.attackId){
  // One merged number keeps a zone cue only when every merged hit had that zone; mixed sums stay neutral.
  this.damageNumbers??=new Map();const key=ev.attackId+':'+ev.targetId,old=this.damageNumbers.get(key);
  this.damageNumbers.set(key,{...ev,total:(old?.total||0)+ev.damage,critical:!!(old?.critical||ev.critical),zone:old?(old.zone===ev.zone?ev.zone:undefined):ev.zone,updated:this.time||0});
  if(this.damageNumbers.size>64)this.damageNumbers.delete(this.damageNumbers.keys().next().value);return;
 }return event.call(this,ev);
};
// Finish already-emitted hit feedback at a pause boundary without touching the
// serialized simulation. Projectiles, zones, pending attacks and warning FX stay.
S.settleHitFeedback=function(e,paused){
 this.settledHits??=new Map();
 // Expired summons can leave b.units before their hurt timer finishes. The
 // presentation map must not keep their removed unit objects alive.
 if(this.settledHits.size)for(const[id,hit]of this.settledHits)if(!e.b.units.includes(hit.unit))this.settledHits.delete(id);
 for(const u of e.b.units||[]){
  const old=this.settledHits.get(u.id);
  if(!(u.hurt>0)||old&&(old.unit!==u||u.hurt>old.hurt||u.hp<old.hp))this.settledHits.delete(u.id);
  if(paused&&u.hurt>0)this.settledHits.set(u.id,{unit:u,hurt:u.hurt,hp:u.hp});
  else if(this.settledHits.has(u.id))this.settledHits.get(u.id).hurt=u.hurt;
 }
 if(!paused)return;
 this.damageNumbers?.clear();
 const finished=f=>['swordCut','slash','inkLine','inkImpact'].includes(f.kind||f.name)||
  (f.kind||f.name)==='text'&&/^(?:치명! )?−?\d+$/.test(f.text||'');
 if(this.arcFx)this.arcFx.fxs=this.arcFx.fxs.filter(f=>!finished(f));
};
S.hitFlashVisible=function(u){return u.hurt>0&&!this.settledHits?.has(u.id);};
// A brief ink seal and gilt/jade breath around the actual actor. Screen-space
// lettering stays legible at tactical zoom; this transient map is never saved.
S.drawWorldLevelUps=function(e,dt){
 if(!this.levelUps?.size)return;
 const {w,h,d}=this.size(),c=this.ctx,reduced=G.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const header=document.querySelector?.('.battle-head')?.getBoundingClientRect?.().bottom||68;
 c.save();c.setTransform(d,0,0,d,0,0);c.lineJoin='round';
 for(const[id,f]of this.levelUps){
  f.age+=Math.max(0,dt);const u=e.unit(id);
  if(!u||u.dead||u.hp<=0||f.age>=1.35){this.levelUps.delete(id);continue;}
  const foot=this.screenXYZ(e.actorWorld(u)),head=this.damageNumberAnchor(u,{});
  const actorHeight=Math.abs(foot.y-head.y),t=f.age/1.35,x=foot.x,y=(foot.y+head.y)/2;
  if(foot.depth<=.08||head.x===-1000)continue;
  if(x<-60||x>w+60||y<-80||y>h+80)continue;
  c.save();c.globalAlpha=Math.min(1,f.age/.09,(1.35-f.age)/.28);
  const r=Math.max(28,Math.min(52,actorHeight*.6))+(reduced?0:Math.min(1,t*3)*13);
  c.strokeStyle='#131d20';c.lineWidth=7;c.beginPath();c.ellipse(x,y,r*.72,r,0,0,Math.PI*2);c.stroke();
  c.strokeStyle='#dbc28c';c.lineWidth=2;c.stroke();
  c.strokeStyle='#a6c4b5';c.lineWidth=1.5;c.beginPath();c.ellipse(x,y+actorHeight*.45,r,Math.max(7,r*.2),0,0,Math.PI*2);c.stroke();
  // Four rising seal strokes echo a Korean talisman without filling the actor.
  for(const sign of[-1,1])for(const side of[-1,1]){const xx=x+sign*r*.55,yy=y+side*r*.58-(reduced?0:t*12);c.beginPath();c.moveTo(xx-sign*5,yy-7);c.lineTo(xx,yy-3);c.lineTo(xx-sign*4,yy+3);c.lineTo(xx+sign*3,yy+7);c.stroke();}
  const labelX=Math.max(96,Math.min(w-96,x)),labelY=Math.max(header+26,Math.min(h-90,y-r-16))-(reduced?0:Math.min(8,t*10));
  const count=f.after-f.before,label=`레벨업 · 경지 ${f.before} → ${f.after}${count>1?' (+'+count+')':''}`;
  const headingFont='800 17px "Noto Sans KR","Malgun Gothic",system-ui';
  c.font=G.HonroTopview?.canvasFont?.('section',headingFont)??headingFont;c.textAlign='center';c.textBaseline='middle';c.strokeStyle='#101a1e';c.lineWidth=5;c.strokeText(label,labelX,labelY);c.fillStyle='#f5dfaa';c.fillText(label,labelX,labelY);
  const labelFont='600 11px "Noto Sans KR","Malgun Gothic",system-ui';
  c.font=G.HonroTopview?.canvasFont?.('label',labelFont)??labelFont;c.strokeText('체력 · 기력 회복',labelX,labelY+20);c.fillStyle='#c4d8cb';c.fillText('체력 · 기력 회복',labelX,labelY+20);
  c.restore();
 }
 c.restore();
};
G.HonroCombatFeedback={attackKey:ev=>ev.attackId+':'+ev.targetId};
})(globalThis);
