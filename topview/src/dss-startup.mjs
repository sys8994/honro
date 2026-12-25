import {assetError,noteEntry,readPacket} from './entry-assets.mjs';
import {fieldPreview} from './rebirth/options.mjs';
import {titleScene} from './dss-scenes.mjs';

const reduceMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const afterPaint=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));

export function startDss(product){
  const root=document.getElementById('app');
  const packetUrl=new URL(document.documentElement.dataset.dssPacket,document.baseURI);
  let title,app,player,packet,generation=0,earlyIntent,hasOpened=false,departure=null;
  let warmTitleRest=false;
  let releaseBoot;
  const firstFrame=new Promise(resolve=>{releaseBoot=resolve;});

  function sceneryPacket(){
    packet??=fetch(packetUrl,{credentials:'same-origin',signal:AbortSignal.timeout(15000)}).catch(error=>{
      throw assetError(error.name==='TimeoutError'?'timeout':'network',packetUrl,undefined,error);
    }).then(response=>{
      performance.mark('honro-dss-packet-response');
      return readPacket(response,packetUrl);
    }).then(data=>{performance.mark('honro-dss-packet');return data;})
      .catch(error=>{packet=null;throw error;});
    return packet;
  }
  function status(message=''){
    const node=title.querySelector('.title-status');
    node.textContent=message;node.hidden=!message;
  }
  function prefetchTavern(node){
    if(!app||warmTitleRest||!hasOpened||departure||node.dataset.dssPhase!=='idle')return;
    warmTitleRest=true;
    const idle=globalThis.requestIdleCallback??(callback=>setTimeout(callback,0));
    idle(()=>{
      if(node!==title||!node.isConnected||departure){warmTitleRest=false;return;}
      product.prefetchOpeningRest(app);
    });
  }
  function expose(node){
    if(node!==title||!node.isConnected||departure)return;
    const actions=node.querySelector('.title-actions');
    node.removeAttribute('aria-busy');actions.inert=false;actions.querySelectorAll('button').forEach(button=>{button.inert=false;});
    if(node.dataset.dssPhase==='reveal'||node.dataset.dssPhase==='return')node.dataset.dssPhase='idle';
    if(!performance.getEntriesByName('honro-title-menu').length)performance.mark('honro-title-menu');
    prefetchTavern(node);
  }
  function reveal(node){
    const alreadyVisible=node.dataset.dssPhase!=='waiting';
    const returning=hasOpened;
    hasOpened=true;
    clearTimeout(node.dssDelay);clearTimeout(node.dssTimeout);
    node.querySelector('.title-scenery-error').hidden=true;
    if(!earlyIntent)status();
    if(!alreadyVisible){
      node.dataset.dssPhase=returning?'return':'reveal';
      performance.mark('honro-dss-reveal');
      if(!returning&&!reduceMotion()){
        const actions=node.querySelector('.title-actions');
        actions.inert=false;
        actions.querySelectorAll('button').forEach((button,index)=>{
          button.inert=true;
          setTimeout(()=>{
            if(node!==title||departure||!node.isConnected)return;
            button.inert=false;
            if(index===0&&!performance.getEntriesByName('honro-title-menu').length)
              performance.mark('honro-title-menu');
          },1500+170*index);
        });
      }
      setTimeout(()=>expose(node),reduceMotion()?170:returning?500:2190);
    }else if(node.dataset.dssPhase==='available')node.dataset.dssPhase='idle';
    releaseBoot();
  }
  function available(node,message){
    if(departure||node!==title||!node.isConnected)return;
    if(node.dataset.dssPhase==='waiting')node.dataset.dssPhase='available';
    status(message);expose(node);releaseBoot();
  }
  function failed(node,error){
    if(node!==title||!node.isConnected)return;
    clearTimeout(node.dssDelay);clearTimeout(node.dssTimeout);
    noteEntry('title',error);
    if(node.dataset.dssState!=='lost')node.dataset.dssState='failed';
    node.querySelector('.title-scenery-error').hidden=false;
    available(node,error?.assetKind==='webgl2'?'WebGL 2를 사용할 수 없습니다.':'풍경을 불러오지 못했습니다.');
  }
  function launch(node){
    const current=++generation;
    player?.dispose();player=null;
    const belongs=()=>current===generation&&node.isConnected;
    node.dataset.dssState='loading';
    node.querySelector('.title-scenery-error').hidden=true;
    node.dssDelay=setTimeout(()=>{if(belongs())available(node,'나루의 안개가 걷히기를 기다리는 중입니다.');},5000);
    node.dssTimeout=setTimeout(()=>{
      if(!belongs())return;
      ++generation;player?.dispose();player=null;
      failed(node,assetError('timeout'));
    },16000);
    const pendingPacket=sceneryPacket();
    pendingPacket.catch(()=>{});
    import('./dss-player.mjs').catch(error=>{
      throw assetError('module',new URL('./dss-player.mjs',import.meta.url),undefined,error);
    }).then(({playDss})=>{
      performance.mark('honro-dss-module');
      if(!belongs())return;
      player=playDss({title:node,card:titleScene,packet:pendingPacket,
        ready:()=>{if(belongs())reveal(node);},
        failed:error=>{if(belongs())failed(node,error);},
        restored:()=>{if(belongs()&&!departure)launch(node);},
      });
      if(app){player.bind(app);app.titleScenery=player;}
    }).catch(error=>{if(belongs())failed(node,error);});
  }
  function attach(node){
    title=node;
    const actions=node.querySelector('.title-actions');
    actions.inert=true;
    if(!app){
      try{
        // Preview only. The store validates and moves each slot when it is opened.
        const hint=suffix=>JSON.parse(localStorage.getItem(product.profileKey+suffix) ??
          localStorage.getItem(product.previousProfileKey+suffix));
        const normal=hint('');
        const p=normal?.settings?.debugMode?hint('-debug-v1'):normal;
        const j=p?.honroJourney;
        if(p?.schema===6&&(p.honroBattle||p.honroActEnding||p.honroMapStory||p.honroCampPending||
          p.lastStage>1||j?.stageId>1||j?.restStageId||j?.story||
          Object.values(p.cleared||{}).some(Boolean)||p.seen?.['honro-opening-stills-v1'])){
          const resume=actions.querySelector('[data-action="title-early-resume"]');
          actions.querySelector('[data-action="title-early-new"]').classList.remove('primary');
          resume.classList.add('primary');
          resume.disabled=false;
        }
      }catch{} // The app validates both slots before enabling input.
    }
    launch(node);
  }
  root.addEventListener('click',event=>{
    const button=event.target.closest('[data-action]');
    if(!button||button.disabled||button.inert)return;
    const action=button.dataset.action;
    if(action==='title-scenery-retry'&&!departure){event.stopPropagation();launch(title);}
    if(!action.startsWith('title-early-')||button.closest('.title-actions').inert)return;
    event.stopPropagation();
    earlyIntent??=action;
    status('여정을 준비하고 있습니다.');
  });
  product.showTitleScenery=(owner)=>{
    app=owner;
    const next=root.querySelector('.title-dss');
    if(!next||departure)return;
    if(next!==title)attach(next);
    else{
      if(player){player.bind(owner);owner.titleScenery=player;}
      const actions=next.querySelector('.title-actions');
      if(next.dataset.dssPhase==='waiting')actions.inert=true;
      if(earlyIntent){
        const choice={'title-early-new':0,'title-early-resume':1,'title-early-settings':2}[earlyIntent];
        earlyIntent=null;
        const button=actions.querySelectorAll('button')[choice];
        if(button&&!button.disabled)queueMicrotask(()=>{if(button.isConnected&&!actions.inert&&!button.inert)button.click();});
        status();
      }
    }
    if(fieldPreview(document.documentElement.dataset.honroPreview)){
      import('./rebirth/entry.mjs').then(({addFieldPicker})=>{
        if(next===title&&next.isConnected&&!departure)addFieldPicker(next,owner);
      });
    }
    performance.mark('honro-title-app');
    prefetchTavern(next);
  };

  function owned(task){return departure===task&&title===task.title&&title.isConnected&&
    app.profile===task.profile&&app.screen==='title';}
  function unlock(task){
    if(departure!==task)return false;
    task.entry?.cancel();
    departure=null;
    task.title.querySelector('.title-actions').inert=false;
    return ownedView(task);
  }
  function ownedView(task){return title===task.title&&title.isConnected&&app.screen==='title';}
  function retryRoute(task,error){
    if(!unlock(task))return;
    title.dataset.dssPhase='available';
    status();
    product.showTitleScenery(app);
    if(!player)launch(title);
    if(!error)return;
    noteEntry('destination',error);
    app.open('<h2>길을 불러오지 못했습니다</h2><p>여정 기록은 유지되었습니다.</p><div class="actions"><button data-action="close">타이틀로</button><button class="primary" data-action="title-route-retry">다시 시도</button></div>','title-route-error');
    app.modal.querySelector('[data-action="title-route-retry"]').addEventListener('click',()=>{
      product.commitTitleRoute(app,task.kind,task.commit);
    },{once:true});
  }
  async function run(task){
    const alert=setTimeout(()=>{if(owned(task)&&!task.routeReady)status('여정을 준비하고 있습니다.');},1500);
    let timeout;
    try{
      const deadline=new Promise((_,reject)=>{timeout=setTimeout(()=>reject(assetError('timeout')),20000);});
      deadline.catch(()=>{});
      const route=await Promise.race([product.resolveTitleRoute(app,task.kind),deadline]);
      if(!owned(task))return unlock(task);
      app.close();
      task.title.querySelector('.title-scenery-error').hidden=true;
      performance.mark('honro-title-depart');
      const duration=reduceMotion()?180:2750;
      const end=performance.now()+duration;
      title.dataset.dssPhase='departing';
      player?.depart(end-duration,duration);
      // The destination can build its assets while the scene is still visible.
      const destination=afterPaint().then(()=>owned(task)&&route.prepare?.())
        .then(()=>{
          if(!owned(task))return;
          task.routeReady=true;
          performance.mark('honro-title-route-ready');
        });
      destination.catch(()=>{});
      await sleep(Math.max(0,end-performance.now()));
      if(!owned(task))return unlock(task);
      title.dataset.dssPhase='transfer';
      performance.mark('honro-title-black');
      player?.dispose();player=null;
      if(!task.routeReady||route.id)task.entry=product.beginScene(app,()=>owned(task),{id:route.id,kind:route.kind,back:()=>retryRoute(task)});
      await Promise.race([destination,deadline]);
      if(document.hidden)await new Promise(resolve=>{
        const resume=()=>{if(document.hidden)return;document.removeEventListener('visibilitychange',resume);resolve();};
        document.addEventListener('visibilitychange',resume);
      });
      if(!owned(task))return unlock(task);
      performance.mark('honro-title-handoff');
      status();
      try{if(task.entry)task.entry.transfer(()=>task.commit());else task.commit();}finally{
        unlock(task);
        if(app.screen==='title'&&root.querySelector('.title-dss')){
          const next=root.querySelector('.title-dss');
          if(next===title){title.dataset.dssPhase='available';launch(title);}
          else attach(next);
        }
      }
    }catch(error){retryRoute(task,error);}
    finally{clearTimeout(timeout);clearTimeout(alert);}
  }
  product.commitTitleRoute=(owner,kind,commit)=>{
    if(owner.screen!=='title'||!title?.isConnected)return false;
    if(departure)return true;

    performance.mark('honro-title-intent');
    const task=departure={title,profile:owner.profile,kind,commit};
    title.querySelector('.title-actions').inert=true;
    run(task);
    return true;
  };
  product.titleInputLocked=owner=>owner.screen==='title'&&!!departure;
  attach(root.querySelector('.title-dss'));
  if(!performance.getEntriesByName('honro-dss-shell').length)performance.mark('honro-dss-shell');
  return {firstFrame,failed(){
    releaseBoot();if(!title.isConnected)return;
    title.dataset.dssPhase='available';
    globalThis.HonroStartup.failed();
    expose(title);status('게임을 준비하지 못했습니다.');
  }};
}
