(function(G){'use strict';
// Scene-only intent. Never serialize controls into battle/save/attack math.
const states=new WeakMap(),attached=new WeakSet(),session=G.crypto?.randomUUID?.()||Date.now().toString(36);let nextScene=0;
const playerTurn=b=>b.side===0&&b.phase==='aim'?`${b.round}:${b.active}`:null;
function prime(scene,b){states.set(scene,{battle:b,token:session+':'+(++nextScene),intent:0,manual:false,gesture:false,attacks:0,playerTurn:playerTurn(b)});}
function snapshot(scene){if(!scene)return null;const s=states.get(scene);return{x:scene.x,y:scene.y,scale:scene.scale,manual:scene.manual,cameraToken:s?.token,cameraIntent:s?.intent||0};}
function canRestore(scene,camera){const s=states.get(scene);return !s||s.intent===0||camera?.cameraToken===s.token&&camera?.cameraIntent===s.intent;}
function blocksFocus(scene){const s=states.get(scene);return !!s&&(s.manual||s.gesture);}
function manual(scene,gesture=false){const s=states.get(scene);if(!s)return;s.intent++;s.manual=true;s.gesture=s.gesture||gesture;scene.manual=true;scene.focusUntil=scene.speakerUntil=0;scene.storyTween=null;if(!scene.storyFrozen)scene.goalFocus=null;}
function endGesture(scene){const s=states.get(scene);if(s)s.gesture=false;}
// Moving/selecting is an explicit request to follow too. A damage tick or
// attack continuation never calls this boundary; a held camera pointer wins.
function resume(scene){const s=states.get(scene);if(!s){if(scene)scene.manual=false;return true;}if(s.gesture)return false;
 if(s.manual||scene.manual||scene.focusUntil||scene.speakerUntil||scene.storyTween||scene.goalFocus||G.HonroReinforcementCamera?.active(scene)){
  s.intent++;s.manual=false;scene.manual=false;scene.focusId=null;scene.focusUntil=scene.speakerUntil=0;
  if(!scene.storyFrozen&&!scene.storyFrame){scene.storyTween=null;scene.goalFocus=null;}
  G.HonroReinforcementCamera?.interrupt(scene);
 }return true;
}
function update(scene,e,automatedActor){const s=states.get(scene);if(!s)return;const b=e.b,key=playerTurn(b);
 if(e.usesWorldCombat){
  const next=automatedActor&&`${b.round}:${b.side}:${automatedActor}`;
  if(next&&next!==s.automatedTurn){
   // Only an action boundary releases a previous inspection angle. A drag
   // still in progress owns the camera until the pointer is released.
   if(!resume(scene))return;
  }
  s.automatedTurn=next;
 }
 // Do not treat retreat or S13's granted follow-up as a new player turn.
 if(key&&!e.active?.retreat&&e.active?.meleeFollow!=='ready'){if(key!==s.playerTurn&&resume(scene))s.playerTurn=key;}
 else if(b.side!==0||b.phase==='ally'||b.phase==='summon')s.playerTurn=null;
}
function returnedFromStory(scene,e,manual){const s=states.get(scene);if(s){s.playerTurn=playerTurn(e.b);s.manual=!!manual;s.gesture=false;}}
function begin(scene,actorId){const s=states.get(scene);if(!s)return;s.intent++;s.attacks++;s.actorId=actorId;s.manual=s.gesture;scene.manual=s.manual;scene.focusId=null;scene.focusUntil=scene.speakerUntil=0;
 // A new accepted action supersedes old insert/release ownership. Keep an
 // active required dialogue frame; ordinary input cannot cast through it.
 if(!scene.storyFrozen&&!scene.storyFrame){scene.storyTween=null;scene.goalFocus=null;}
 G.HonroReinforcementCamera?.interrupt(scene);
}
function attach(app,e){if(attached.has(e))return;attached.add(e);const previous=e.onAttackStart;
 const start=actorId=>{if(app.engine===e&&app.scene)begin(app.scene,actorId);};
 if(e.fireFor){
  const fire=e.fireFor.bind(e);
  e.fireFor=function(actor,...args){const continuation=actor?.meleeFollow==='ready',accepted=fire(actor,...args);if(accepted&&!continuation&&!e.groupAction(actor))start(actor.id);return accepted;};
 }else{
  const fire=e.fire.bind(e);
  e.fire=function(...args){const actor=e.active,continuation=actor?.meleeFollow==='ready',accepted=fire(...args);if(accepted&&!continuation)start(actor?.id);return accepted;};
 }
 e.onAttackStart=actorId=>{previous?.(actorId);start(actorId);};
}
G.HonroAttackCamera={prime,snapshot,canRestore,blocksFocus,manual,endGesture,resume,update,returnedFromStory,begin,attach,status:scene=>{const s=states.get(scene);return s?{intent:s.intent,attacks:s.attacks,manual:s.manual,gesture:s.gesture,actorId:s.actorId}:null;}};
})(globalThis);
