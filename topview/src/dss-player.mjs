import {createDssView} from './dss-view.mjs';
import {createAmbientBed} from './ui2-rest-audio.mjs';

export function playDss({title,card,packet,ready,failed,restored}){
  const host=title.querySelector('.title-bg'),root=title.parentNode;
  const modal=document.getElementById('modal');
  const canvas=document.createElement('canvas');
  canvas.dataset.dss=card.id;
  const abort=new AbortController(),{signal}=abort;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let app,ambient,ambience,view,raf=0,seconds=0,previous,frameAt=0,frameCount=0,dirty=true,lost=false,width=0,height=0;
  let audioContext,gesture=false,departure,priming=false;
  let quality=1,slowTime=0,stableTime=0;
  const resetTiming=()=>{previous=undefined;slowTime=stableTime=0;};
  const mounted=()=>title.parentNode===root||app?.endingGallery?.debug?.nodes?.includes(title);
  const visible=()=>!document.hidden&&!lost&&title.isConnected&&(!app||app.screen==='title');
  const playing=()=>visible()&&!modal.classList.contains('open');
  const observer=new MutationObserver(sync);
  const size=new ResizeObserver(()=>{dirty=true;sync();});
  const listen=(node,event,handler)=>node.addEventListener(event,handler,{signal});
  function stopFrame(){cancelAnimationFrame(raf);raf=0;resetTiming();}
  function dispose(){
    if(signal.aborted)return;
    abort.abort();stopFrame();observer.disconnect();size.disconnect();
    ambient?.stop();view?.dispose();view=null;canvas.remove();
  }
  function fail(error){
    if(signal.aborted)return;
    dispose();failed(error);
  }
  function sync(){
    if(!mounted())return dispose();
    ambient?.update(gesture&&playing()&&!!view&&!departure);
    if(!visible()||(!playing()&&!dirty)){stopFrame();return;}
    if(view&&!priming&&!raf&&(dirty||!reduced.matches))raf=requestAnimationFrame(frame);
  }
  function firstFrame(){
    priming=true;
    performance.mark('honro-dss-draw-start');
    view.draw(0,0,()=>!lost&&!signal.aborted).then(()=>{
      priming=false;
      if(lost||signal.aborted)return;
      frameCount++;
      resetTiming();
      dirty=host.clientWidth!==width||host.clientHeight!==height;
      host.append(canvas);
      title.dataset.dssState='ready';
      performance.mark('honro-title-3d');
      ready();
      sync();
    }).catch(fail);
  }
  function frame(now){
    raf=0;
    if(!visible())return sync();
    if(dirty||now-frameAt>=31){
      const w=host.clientWidth,h=host.clientHeight;
      if(!w||!h)return sync();
      try{
        const elapsed=previous===undefined?0:now-previous;
        const progress=departure?Math.min(1,(now-departure.at)/departure.duration):0;
        if(playing()&&!reduced.matches){
          seconds+=Math.min(.22,elapsed/1000)*(1+progress*.35);
          // A 30 Hz submission can occasionally wait an extra display tick.
          // Change resolution only for sustained load or sustained recovery.
          if(elapsed>0){
            const sample=Math.min(100,elapsed);
            slowTime=elapsed>50?slowTime+sample:Math.max(0,slowTime-sample);
            stableTime=elapsed<=44?stableTime+sample:Math.max(0,stableTime-sample*4);
            const next=slowTime>=500?Math.max(.70,quality-.15):
              stableTime>=1800?Math.min(1,quality+.15):quality;
            if(next!==quality){quality=next;slowTime=stableTime=0;dirty=true;}
          }
        }
        if(dirty||w!==width||h!==height){view.resize(w,h,quality);width=w;height=h;}
        previous=now;frameAt=now;
        if(!frameCount)return firstFrame();
        view.draw(seconds,reduced.matches?0:Math.max(0,progress));
        dirty=false;frameCount++;
      }catch(error){return fail(error);}
    }
    if(playing()&&!reduced.matches)raf=requestAnimationFrame(frame);
  }
  observer.observe(root,{childList:true});
  observer.observe(modal,{attributes:true,attributeFilter:['class']});
  size.observe(host);
  listen(document,'visibilitychange',sync);
  listen(reduced,'change',()=>{resetTiming();if(reduced.matches)quality=1;dirty=true;sync();});
  listen(window,'pagehide',event=>{if(!event.persisted)dispose();else{stopFrame();ambient?.stop();}});
  listen(window,'pageshow',sync);
  function audioGesture(event){
    if(!event.isTrusted)return;
    gesture=true;
    const context=app?.audio?.context;
    if(context&&context!==audioContext){audioContext=context;listen(context,'statechange',sync);}
    sync();
  }
  listen(document,'pointerup',audioGesture);
  listen(document,'click',audioGesture);
  listen(document,'keyup',audioGesture);
  listen(canvas,'webglcontextlost',event=>{
    event.preventDefault();lost=true;title.dataset.dssState='lost';sync();
    // All GPU objects belong to the lost context. Retain the decoded asset
    // promises and wait for restoration before creating a fresh renderer.
    view?.dispose();view=null;
    failed(Error('풍경 그래픽 연결을 잃었습니다.'));
  });
  listen(canvas,'webglcontextrestored',restored);
  function bindAmbience(){
    ambient?.stop();
    ambient=app&&ambience?createAmbientBed(app.audio,ambience):null;
  }
  packet.then(data=>{
    ambience=data.scene.ambience;
    bindAmbience();
    return createDssView(card,data,canvas,signal);
  }).then(result=>{
    if(signal.aborted){result.dispose();return;}
    view=result;sync();
  }).catch(fail);
  return {dispose,
    bind(owner){if(app===owner)return;app=owner;bindAmbience();sync();},
    depart(at,duration){departure={at,duration};sync();},
    stats:()=>({frames:frameCount,seconds,quality,scheduled:!!raf,render:view?.stats()}),
  };
}
