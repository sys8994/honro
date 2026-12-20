// The entry loader owns the request. The destination takes over only after
// mounting, and releases input on the paint following a valid submission.
export function beginScene(app,owns,{continuous=false,back}={}){
  app.sceneEntry?.cancel();
  const node=document.createElement('aside');
  node.className='scene-loading';
  node.setAttribute('role','status');
  node.setAttribute('aria-label','여정 준비');
  const flame=document.createElement('i'),message=document.createElement('div');
  flame.setAttribute('aria-hidden','true');
  node.append(flame,message);
  if(!continuous)document.body.append(node);
  const inputs=[app.root,app.modal].map(el=>[el,el.inert]);
  for(const [el] of inputs)el.inert=true;
  app.keys.clear();
  app.cancelInput();
  const keys=event=>{
    if(!node.contains(event.target)&&!event.target.closest?.('.scene-recovery')){
      event.stopImmediatePropagation();event.preventDefault();
    }
  };
  for(const type of ['keydown','keyup'])window.addEventListener(type,keys,true);
  const current=()=>app.sceneEntry===entry&&owns();
  function action(label,run){
    const button=document.createElement('button');
    button.textContent=label;
    button.onclick=()=>{if(current())run();};
    return button;
  }
  const leave=()=>{entry.cancel();if(back)back();else app.showTitle();};
  const backButton=()=>action(back?'돌아가기':'타이틀로',leave);
  const slow=setTimeout(()=>{
    if(!current())return;
    if(!node.isConnected)document.body.append(node);
    message.replaceChildren('여정을 준비하고 있습니다. ',backButton());
  },12000);
  const entry=app.sceneEntry={
    current,inputs,
    progress(step){if(current())node.dataset.step=step;},
    cancel(){
      if(app.sceneEntry!==entry)return;
      delete app.sceneEntry;
      clearTimeout(slow);node.remove();
      for(const type of ['keydown','keyup'])window.removeEventListener(type,keys,true);
      for(const [el,inert] of inputs)el.inert=inert;
      app.prev=performance.now();app.stagingLastTime=null;app.reportClock=null;
      if(app.scene){app.scene.effectFrameAt=undefined;app.scene._pausedBattleFrame=null;}
    },
    fail(error,retry){
      if(!current())return;
      console.error('Scene entry',error);
      clearTimeout(slow);
      entry.failed=true;
      document.body.append(node);
      message.replaceChildren('길을 열지 못했습니다. ');
      if(retry)message.append(action('다시 시도',()=>{entry.cancel();retry();}));
      message.append(backButton());
    },
    presented(valid,reveal){
      if(!current()||entry.submitted||entry.failed)return;
      entry.submitted=true;
      entry.progress('frame');
      requestAnimationFrame(()=>{
        if(!current()||entry.failed)return;
        entry.submitted=false;
        if(document.hidden||!valid())return;
        entry.cancel();
        entry.arrive?.();
        reveal?.();
      });
    }
  };
  return entry;
}

export function holdScene(app){
  const entry=app.sceneEntry;
  if(!entry)return false;
  if(!entry.current()){entry.cancel();return false;}
  if(!entry.failed&&!entry.submitted&&!document.hidden)entry.paint?.();
  requestAnimationFrame(now=>{app.prev=now;app.frame(now);});
  return true;
}

export function readyBattle(app,continuous){
  const {scene,engine}=app;
  const entry=beginScene(app,()=>app.scene===scene&&app.engine===engine&&scene.canvas.isConnected,{continuous});
  scene.presentedGeneration=null;
  entry.progress('world');
  entry.paint=()=>{
    try{
      app.renderBattleFrame(engine,0,0,true);
      if(scene.presented())entry.presented(()=>scene.presented(),()=>{
        app.updateHUD(true);
        globalThis.HonroTopview.startBattleHudEntry?.(app);
        entry.onReady?.();
      });
    }catch(error){
      entry.fail(error,()=>{
        const retry=readyBattle(app,false);
        retry.onReady=entry.onReady;retry.arrive=entry.arrive;
      });
    }
  };
  // Keep the tavern canvas in place, after applyEntryLens and before paint.
  if(continuous)queueMicrotask(()=>{if(entry.current()&&!document.hidden)entry.paint();});
  return entry;
}
