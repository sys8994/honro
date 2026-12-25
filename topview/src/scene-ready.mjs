import {noteEntry} from './entry-assets.mjs';
import {reading} from './scene-readings.mjs';

const startMessage='길을 살피는 중…';
const steps=['start','source','world','frame'];
function cover(app,id,kind){
  const node=document.createElement('aside');
  node.className='scene-loading';
  node.setAttribute('role','status');
  node.setAttribute('aria-label','여정 준비');
  const image=document.createElement('img'),copy=document.createElement('section');
  const title=document.createElement('h2'),line=document.createElement('p');
  const flame=document.createElement('i'),message=document.createElement('div');
  image.alt='';image.hidden=true;image.decoding='async';image.fetchPriority='low';
  image.onload=()=>{image.hidden=false;};
  flame.setAttribute('aria-hidden','true');
  copy.append(title,line);
  node.append(image,copy,flame,message);
  const stage=globalThis.HONRO_CONTENT?.stages.find(v=>v.id===id);
  const act=stage?.act??1;
  const place=globalThis.HonroJourneyContent?.at(id)?.place;
  title.textContent=kind==='practice'?'허공터':kind==='rest'?(place?place+' 휴식터':'휴식터'):stage?.name??'';
  // Rest attaches its host synchronously just after creating this request.
  node.dataset.step='start';
  message.textContent=startMessage;
  const view={node,message,id,kind,started:performance.now(),step:0,
    show(){
      if(!node.isConnected){
        document.body.append(node);
        // Let the browser paint the cover before synchronous construction.
        // Network work runs concurrently. A warm handoff reuses this boundary.
        if(node.isConnected)view.covered=new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)));
        // Optional art never blocks the loader or requests another act.
        image.src=new URL('../assets/loading/act-'+act+'.webp',import.meta.url).href;
      }
    },
    read(){
      if(!node.dataset.reading){
        line.textContent=reading(act,app.profile,app.debugMode);
        node.dataset.reading='true';
      }
    }
  };
  return view;
}

// The entry loader owns the request. The destination takes over only after
// mounting, and releases input on the paint following a valid submission.
export function beginScene(app,owns,{continuous=false,back,id=app.stageId,kind='campaign'}={}){
  app.sceneEntry?.cancel();
  // Releasing the previous owner can call into gameplay. Do it before
  // publishing a cover or taking input locks that no entry could undo.
  app.keys.clear();
  app.cancelInput();
  const prior=app.sceneTransfer;
  const view=prior&&prior.id===id&&prior.kind===kind?prior:cover(app,id,kind);
  const {node,message}=view;
  if(!continuous)view.show();
  const inputs=[app.root,app.modal].map(el=>[el,el.inert]);
  for(const [el] of inputs)el.inert=true;
  const keys=event=>{
    // Preserve native Tab traversal and button activation without sending
    // Enter or Space through to a title action, dialogue or battle below.
    event.stopImmediatePropagation();
    if(event.key!=='Tab'&&!node.contains(event.target)&&!event.target.closest?.('.scene-recovery'))event.preventDefault();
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
  const elapsed=performance.now()-view.started;
  const reveal=!continuous&&setTimeout(()=>{if(current())view.read();},Math.max(0,1100-elapsed));
  const slow=setTimeout(()=>{
    if(!current())return;
    view.show();view.read();
    view.slow=true;
    message.replaceChildren('여정이 늦어지고 있습니다. ',backButton());
  },Math.max(0,12000-elapsed));
  function stopTimers(){clearTimeout(slow);clearTimeout(reveal);}
  const entry=app.sceneEntry={
    current,inputs,view,covered:view.covered,
    progress(step){
      if(!current()||entry.failed)return;
      view.step=Math.max(view.step,steps.indexOf(step));
      node.dataset.step=steps[view.step];
      if(!view.slow)message.textContent=[
        startMessage,kind==='practice'?'수련을 채비하는 중…':kind==='rest'?'쉼터를 마련하는 중…':'여정을 채비하는 중…',
        '혼불로 앞길을 밝히는 중…',''
      ][view.step];
    },
    // Keep only the presentation across a synchronous loader -> mount call.
    // The next owner independently validates its engine, canvas and frame.
    transfer(run){
      if(!current())return;
      app.sceneTransfer=view;
      entry.cancel();
      try{return run();}
      finally{
        delete app.sceneTransfer;
        if(app.sceneEntry?.view!==view)node.remove();
      }
    },
    cancel(){
      if(app.sceneEntry!==entry)return;
      delete app.sceneEntry;
      stopTimers();
      if(app.sceneTransfer!==view){
        // A destination dialog needs the first click immediately. Avoid
        // compositing a second full-screen layer over its own backdrop.
        const dialog=app.modal.classList?.contains('open');
        if(view.complete&&node.dataset.reading&&!view.slow&&!dialog&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
          node.className='scene-departed';node.inert=true;
          node.animate([{opacity:1},{opacity:0}],{duration:150,fill:'forwards'}).finished.then(()=>node.remove(),()=>node.remove());
        }else node.remove();
      }
      for(const type of ['keydown','keyup'])window.removeEventListener(type,keys,true);
      for(const [el,inert] of inputs)el.inert=inert;
      app.prev=performance.now();app.stagingLastTime=null;app.reportClock=null;
      if(app.scene){app.scene.effectFrameAt=undefined;app.scene._pausedBattleFrame=null;}
    },
    fail(error,retry){
      if(!current())return;
      noteEntry(kind+'-'+steps[view.step],error);
      stopTimers();
      entry.failed=true;
      view.show();view.read();
      node.dataset.step='failed';
      message.replaceChildren(error?.assetKind==='webgl2'?'WebGL 2를 사용할 수 없습니다. ':'길을 열지 못했습니다. ');
      if(retry)message.append(action('다시 시도',()=>{
        view.slow=false;view.step=0;view.started=performance.now();
        entry.transfer(retry);
      }));
      message.append(backButton());
    },
    presented(valid,reveal,gl){
      if(!current()||entry.submitted||entry.failed)return;
      entry.submitted=true;
      entry.progress('frame');
      // ANGLE can queue driver compilation and uploads behind the first
      // submitted world. Poll once per paint while the entry owns input.
      // Never synchronously wait for GL, or schedule a second world RAF.
      const sync=gl?.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
      const until=performance.now()+2000;
      if(sync)gl.flush();
      requestAnimationFrame(function check(){
        const active=current()&&!entry.failed;
        if(sync&&!gl.isContextLost()&&gl.isSync(sync)){
          if(active&&!document.hidden&&performance.now()<until&&
             gl.clientWaitSync(sync,0,0)===gl.TIMEOUT_EXPIRED){
            requestAnimationFrame(check);
            return;
          }
          gl.deleteSync(sync);
        }
        if(!active)return;
        entry.submitted=false;
        if(document.hidden||!valid())return;
        view.complete=true;
        entry.cancel();
        entry.arrive?.();
        reveal?.();
      });
    }
  };
  if(prior===view)entry.progress('start');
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
  const entry=beginScene(app,()=>app.scene===scene&&app.engine===engine&&scene.canvas.isConnected,{continuous,kind:app.training?'practice':'campaign'});
  scene.presentedGeneration=null;
  entry.progress('world');
  const paint=()=>{
    try{
      app.renderBattleFrame(engine,0,0,true);
      if(scene.presented())entry.presented(()=>scene.presented(),()=>{
        app.updateHUD(true);
        globalThis.HonroTopview.startBattleHudEntry?.(app);
        entry.onReady?.();
      },!continuous&&scene.entryContext?.());
    }catch(error){
      entry.fail(error,()=>{
        const retry=readyBattle(app,false);
        retry.onReady=entry.onReady;retry.arrive=entry.arrive;
      });
    }
  };
  if(entry.covered)entry.covered.then(()=>{if(entry.current())entry.paint=paint;});
  else entry.paint=paint;
  // Keep the tavern canvas in place, after applyEntryLens and before paint.
  if(continuous&&!entry.covered)queueMicrotask(()=>{if(entry.current()&&!document.hidden)entry.paint();});
  return entry;
}
