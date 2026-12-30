import {FramePacer} from './frame-pacing.mjs';
import {createTitleView} from './title/view.mjs';
import {ambience} from './title/land.mjs';
import {createAmbientBed} from './ui2-rest-audio.mjs';

export function playDss({title,packet,ready,failed,restored}){
  const host=title.querySelector('.title-bg'),root=title.parentNode;
  const modal=document.getElementById('modal');
  const canvas=document.createElement('canvas');
  canvas.dataset.dss='title-naru';
  const abort=new AbortController(),{signal}=abort;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let app,ambient,view,raf=0,seconds=0,previous,frameCount=0,dirty=true,lost=false,width=0,height=0;
  let audioContext,gesture=false,departure,priming=false;
  let quality=1,strain=0,rest=0,held=false;
  const pacer=new FramePacer();
  const resetTiming=()=>{previous=undefined;strain=0;pacer.reset();};
  const mounted=()=>title.parentNode===root||app?.endingGallery?.debug?.nodes?.includes(title);
  const visible=()=>!document.hidden&&!lost&&title.isConnected&&(!app||app.screen==='title');
  const playing=()=>visible()&&!modal.classList.contains('open');
  const observer=new MutationObserver(sync);
  const size=new ResizeObserver(()=>{dirty=true;sync();});
  const listen=(node,event,handler)=>node.addEventListener(event,handler,{signal});
  function stopFrame(){cancelAnimationFrame(raf);clearTimeout(rest);raf=rest=0;resetTiming();}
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
    if(view&&!held&&!priming&&!raf&&!rest&&(dirty||!reduced.matches))raf=requestAnimationFrame(frame);
  }
  function firstFrame(){
    priming=true;
    performance.mark('honro-dss-draw-start');
    view.draw(0,0).then(()=>{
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
    if(pacer.due(now,!!app&&!departure&&title.dataset.dssPhase==='idle',30,dirty)){
      const w=host.clientWidth,h=host.clientHeight;
      if(!w||!h)return sync();
      try{
        const elapsed=previous===undefined?0:now-previous;
        const progress=departure?Math.min(1,(now-departure.at)/departure.duration):0;
        if(playing()&&!reduced.matches){
          seconds+=Math.min(.22,elapsed/1000)*(1+progress*.35);
        }
        if(dirty||w!==width||h!==height){view.resize(w,h,quality);width=w;height=h;}
        // A slow device gets fewer pixels, and until the game has arrived its download comes first.
        strain=elapsed>54?strain+1:Math.max(0,strain-2);
        if(strain>9&&quality>.5&&!departure){quality=Math.max(.5,quality*.78);strain=0;dirty=true;}
        previous=now;
        if(!frameCount)return firstFrame();
        view.draw(seconds,reduced.matches?0:Math.max(0,progress));
        pacer.presented(now);dirty=false;frameCount++;
        if(!app&&elapsed>54&&playing()&&!reduced.matches){
          // One that cannot keep up at all holds this picture still until then.
          if(elapsed>140){quality=.5;dirty=held=true;resetTiming();return;}
          rest=setTimeout(()=>{resetTiming();rest=0;sync();},Math.min(700,elapsed*4));
          return;
        }
      }catch(error){return fail(error);}
    }
    if(playing()&&!reduced.matches)raf=requestAnimationFrame(frame);
  }
  observer.observe(root,{childList:true});
  observer.observe(modal,{attributes:true,attributeFilter:['class']});
  size.observe(host);
  listen(document,'visibilitychange',sync);
  listen(reduced,'change',()=>{resetTiming();dirty=true;sync();});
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
    view?.releaseUploads();
    failed(Error('풍경 그래픽 연결을 잃었습니다.'));
  });
  listen(canvas,'webglcontextrestored',()=>queueMicrotask(()=>{if(!signal.aborted)restored();}));
  function bindAmbience(){
    ambient?.stop();
    ambient=app?createAmbientBed(app.audio,ambience):null;
  }
  packet.then(data=>{
    signal.throwIfAborted();
    return createTitleView(data,canvas,signal,dispose);
  }).then(result=>{
    if(signal.aborted){result.dispose();return;}
    view=result;sync();
  }).catch(fail);
  return {dispose,
    bind(owner){if(app===owner)return;app=owner;held=false;bindAmbience();sync();},
    depart(at,duration){departure={at,duration};sync();},
    stats:()=>({frames:frameCount,seconds,quality,scheduled:!!raf,render:view?.stats()}),
  };
}
