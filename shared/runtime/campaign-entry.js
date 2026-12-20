(function(G){'use strict';
// Preserve synchronous entry APIs. Deferred calls return without changing combat
// or saves, then resume once, only while their original UI/profile still owns them.
const pending=new WeakMap();
function cancel(app){const task=pending.get(app);if(!task)return;pending.delete(app);clearTimeout(task.reveal);task.entry?.cancel();task.node.remove();}
function defer(app,id,run,battle=null,mode='campaign'){
 const loader=G.HonroCampaignLoader;
 if(!loader||G.HONRO_EMBEDDED||app.customMap)return false;
 if(loader.has(id,mode)&&(!battle||!loader.hasBattleArt||loader.hasBattleArt(battle))){cancel(app);return false;}
 const previous=pending.get(app);if(previous?.id===id&&previous.profile===app.profile&&previous.battle===battle&&previous.mode===mode&&previous.running){previous.run=run;return true;}
 cancel(app);
 const node=document.createElement('aside');node.className='campaign-loading';node.setAttribute('role','status');
 const task={id,run,node,battle,mode,profile:app.profile,screen:app.screen,owner:app.root.firstElementChild,running:false};pending.set(app,task);
 const owns=()=>pending.get(app)===task&&app.profile===task.profile&&(!task.battle||app.profile.honroBattle===task.battle)&&app.screen===task.screen&&app.root.firstElementChild===task.owner;
 const back=()=>{const button=document.createElement('button');button.textContent='취소';button.onclick=()=>{if(pending.get(app)===task)cancel(app);};return button;};
 const start=()=>{
  if(pending.get(app)!==task||task.running)return;
  if(!owns()){cancel(app);return;}
  task.running=true;node.remove();
  task.entry=G.HonroTopview?.beginScene?.(app,owns,{id,kind:mode,back:()=>cancel(app)});
  if(!task.entry)task.reveal=setTimeout(()=>{if(owns()){node.replaceChildren(document.createTextNode('지도 응답이 늦어지고 있습니다. '),back());document.body.append(node);}},6500);
  loader.ensureStage(id,mode).then(()=>battle&&loader.ensureBattleArt?loader.ensureBattleArt(battle):undefined).then(()=>{
   if(!owns()){if(pending.get(app)===task)cancel(app);return;}
   const mount=()=>{cancel(app);task.run();};
   if(task.entry?.transfer)task.entry.transfer(mount);else mount();
   if(mode!=='practice')loader.prewarmNext(id);
  },error=>{
   if(!owns()){if(pending.get(app)===task)cancel(app);return;}
   clearTimeout(task.reveal);task.running=false;
   if(task.entry)return task.entry.fail(error,start);
   const retry=document.createElement('button');retry.textContent='다시 시도';retry.onclick=start;
   node.replaceChildren(document.createTextNode('길을 불러오지 못했습니다. '),retry,back());document.body.append(node);
  });
 };start();return true;
}
function next(app){return G.HonroJourneyContent?.next(app.profile)?.stageId||G.HonroCampaignLoader?.destination(app.profile)||1;}
G.HonroCampaignEntry={defer,cancel,next,isPending:app=>pending.has(app)};
})(globalThis);
