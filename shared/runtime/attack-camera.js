(function(G){'use strict';
// Scene-only intent. Never serialize controls into battle/save/attack math.
const states=new WeakMap(),attached=new WeakSet(),session=G.crypto?.randomUUID?.()||Date.now().toString(36);let nextScene=0;
const MANUAL_GRACE_MS=750;
const automatic=b=>b.side===1||b.phase==='ally'||b.phase==='summon';
const playerTurn=b=>b.side===0&&b.phase==='aim'?`${b.round}:${b.active}`:null;
function prime(scene,b){states.set(scene,{battle:b,token:session+':'+(++nextScene),intent:0,manual:false,gesture:false,attacks:0,playerTurn:playerTurn(b)});}
function snapshot(scene){if(!scene)return null;const s=states.get(scene);return{x:scene.x,y:scene.y,scale:scene.scale,manual:scene.manual,cameraToken:s?.token,cameraIntent:s?.intent||0};}
function canRestore(scene,camera){const s=states.get(scene);return !s||s.intent===0||camera?.cameraToken===s.token&&camera?.cameraIntent===s.intent;}
function blocksFocus(scene){const s=states.get(scene);return !!s&&(s.manual||s.gesture);}
function manual(scene,gesture=false,now=performance.now()){
 const s=states.get(scene);if(!s)return;
 s.intent++;s.manual=true;s.gesture=s.gesture||gesture;
 s.reclaimAt=now+MANUAL_GRACE_MS;
 scene.manual=true;scene.focusUntil=scene.speakerUntil=0;
 if(!scene.storyFrozen&&!scene.storyFrame){scene.storyTween=null;scene.goalFocus=null;}
}
function endGesture(scene,now=performance.now()){
 const s=states.get(scene);
 if(s?.gesture){s.gesture=false;s.reclaimAt=now+MANUAL_GRACE_MS;}
}
// Moving/selecting is an explicit request to follow too. A damage tick or
// attack continuation never calls this boundary; a held camera pointer wins.
function resume(scene){const s=states.get(scene);if(!s){if(scene)scene.manual=false;return true;}if(s.gesture)return false;
 if(s.manual||scene.manual||scene.focusUntil||scene.speakerUntil||scene.storyTween||scene.goalFocus||G.HonroReinforcementCamera?.active(scene)){
  s.intent++;s.manual=false;delete s.reclaimAt;scene.manual=false;scene.focusId=null;scene.focusUntil=scene.speakerUntil=0;
  if(!scene.storyFrozen&&!scene.storyFrame){scene.storyTween=null;scene.goalFocus=null;}
  G.HonroReinforcementCamera?.interrupt(scene);
 }return true;
}
function update(scene,e,automatedActor,now=performance.now()){
 const s=states.get(scene);if(!s)return;const b=e.b,key=playerTurn(b);
 if(e.usesWorldCombat&&automatic(b)){
  if(s.gesture)return;
  if(s.manual||scene.manual){
   if(now<(s.reclaimAt??-Infinity))return;
   resume(scene);
  }else if(automatedActor&&automatedActor!==s.automatedTurn){
   resume(scene);
  }
  s.automatedTurn=automatedActor;
 }
 // Do not treat retreat or S13's granted follow-up as a new player turn.
 if(key&&!e.active?.retreat&&e.active?.meleeFollow!=='ready'){if(key!==s.playerTurn&&resume(scene))s.playerTurn=key;}
 else if(b.side!==0||b.phase==='ally'||b.phase==='summon')s.playerTurn=null;
}
function returnedFromStory(scene,e,manual){const s=states.get(scene);if(s){s.playerTurn=playerTurn(e.b);s.manual=!!manual;s.gesture=false;if(s.manual)s.reclaimAt=performance.now()+MANUAL_GRACE_MS;}}
function begin(scene,actorId){const s=states.get(scene);if(!s)return;s.intent++;s.attacks++;s.actorId=actorId;
 if(automatic(s.battle)&&(s.manual||s.gesture))return;
 s.manual=s.gesture;scene.manual=s.manual;scene.focusId=null;scene.focusUntil=scene.speakerUntil=0;
 // A new accepted action supersedes old insert/release ownership. Keep an
 // active required dialogue frame; ordinary input cannot cast through it.
 if(!scene.storyFrozen&&!scene.storyFrame){scene.storyTween=null;scene.goalFocus=null;}
 G.HonroReinforcementCamera?.interrupt(scene);
}
function attach(app,e){if(attached.has(e))return;attached.add(e);const previous=e.onAttackStart;
 const start=actorId=>{if(app.engine===e&&app.scene)begin(app.scene,actorId);};
 if(e.fireFor){
  const fire=e.fireFor.bind(e);
  e.fireFor=function(actor,...args){const continuation=actor?.meleeFollow==='ready',accepted=fire(actor,...args);if(accepted&&!continuation&&(!e.groupAction(actor)||e.automatedGroup?.solo))start(actor.id);return accepted;};
 }else{
  const fire=e.fire.bind(e);
  e.fire=function(...args){const actor=e.active,continuation=actor?.meleeFollow==='ready',accepted=fire(...args);if(accepted&&!continuation)start(actor?.id);return accepted;};
 }
 e.onAttackStart=actorId=>{previous?.(actorId);if(!e.automatedGroup||e.automatedGroup.solo)start(actorId);};
}
G.HonroAttackCamera={prime,snapshot,canRestore,blocksFocus,manual,endGesture,resume,update,returnedFromStory,begin,attach,status:scene=>{const s=states.get(scene);return s?{intent:s.intent,attacks:s.attacks,manual:s.manual,gesture:s.gesture,actorId:s.actorId}:null;}};
})(globalThis);
