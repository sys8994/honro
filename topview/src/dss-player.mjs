import {createDssView} from './dss-view.mjs';
import {createAmbientBed} from './ui2-rest-audio.mjs';

export function playDss({app,title,card,load}){
  const host=title.querySelector('.title-bg');
  const retry=title.querySelector('.title-scenery-error');
  const canvas=document.createElement('canvas');
  canvas.dataset.dss=card.id;
  const abort=new AbortController(),{signal}=abort;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const ambient=createAmbientBed(app.audio,card.ambience);
  let view,raf=0,seconds=0,previous,frameAt=0,frameCount=0,dirty=true,lost=false,width=0,height=0;
  let audioContext,gesture=false;
  let quality=1,slowFrames=0;
  const mounted=()=>title.parentNode===app.root&&app.screen==='title'||
    app.endingGallery?.debug?.nodes?.includes(title);
  const visible=()=>!document.hidden&&!lost&&title.isConnected&&app.screen==='title';
  const playing=()=>visible()&&!app.modal.classList.contains('open');
  const observer=new MutationObserver(sync);
  const size=new ResizeObserver(()=>{dirty=true;sync();});
  const listen=(node,event,handler)=>node.addEventListener(event,handler,{signal});
  function stopFrame(){cancelAnimationFrame(raf);raf=0;previous=undefined;}
  function dispose(){
    if(signal.aborted)return;
    abort.abort();stopFrame();observer.disconnect();size.disconnect();
    ambient.stop();view?.dispose();view=null;canvas.remove();
  }
  function fail(error){
    if(signal.aborted)return;
    console.warn('DSS',error);
    title.dataset.dssState='failed';retry.hidden=false;
    dispose();
  }
  function sync(){
    if(!mounted())return dispose();
    ambient.update(gesture&&playing()&&!!view);
    if(!visible()||(!playing()&&!dirty)){stopFrame();return;}
    if(view&&!raf&&(dirty||!reduced.matches))raf=requestAnimationFrame(frame);
  }
  function frame(now){
    raf=0;
    if(!visible())return sync();
    if(dirty||now-frameAt>=31){
      const w=host.clientWidth,h=host.clientHeight;
      if(!w||!h)return sync();
      try{
        const elapsed=previous===undefined?0:now-previous;
        if(playing()&&!reduced.matches){
          seconds+=Math.min(.22,elapsed/1000);
          slowFrames=elapsed>85?slowFrames+1:0;
          if(slowFrames===7&&quality>.69){quality=Math.max(.69,quality*.83);dirty=true;slowFrames=0;}
        }
        if(dirty||w!==width||h!==height){view.resize(w,h,quality);width=w;height=h;}
        previous=now;frameAt=now;
        view.draw(seconds);
        dirty=false;frameCount++;
        if(frameCount===1){
          host.append(canvas);
          title.dataset.dssState='ready';
          performance.mark('honro-title-3d');
        }
      }catch(error){return fail(error);}
    }
    if(playing()&&!reduced.matches)raf=requestAnimationFrame(frame);
  }
  retry.hidden=true;
  title.dataset.dssState='loading';
  observer.observe(app.root,{childList:true});
  observer.observe(app.modal,{attributes:true,attributeFilter:['class']});
  size.observe(host);
  listen(document,'visibilitychange',sync);
  listen(reduced,'change',()=>{previous=undefined;dirty=true;sync();});
  listen(window,'pagehide',event=>{if(!event.persisted)dispose();else{stopFrame();ambient.stop();}});
  listen(window,'pageshow',sync);
  function audioGesture(event){
    if(!event.isTrusted)return;
    gesture=true;
    const context=app.audio?.context;
    if(context&&context!==audioContext){audioContext=context;listen(context,'statechange',sync);}
    sync();
  }
  listen(document,'pointerup',audioGesture);
  listen(document,'click',audioGesture);
  listen(document,'keyup',audioGesture);
  listen(canvas,'webglcontextlost',event=>{event.preventDefault();lost=true;title.dataset.dssState='lost';retry.hidden=false;sync();});
  listen(canvas,'webglcontextrestored',()=>{view?.refreshShadow();lost=false;dirty=true;title.dataset.dssState='ready';retry.hidden=true;sync();});
  load(card).then(packet=>createDssView(card,packet,canvas,signal)).then(result=>{
    if(signal.aborted){result.dispose();return;}
    view=result;sync();
  }).catch(fail);
  return {dispose,stats:()=>({frames:frameCount,seconds,quality,scheduled:!!raf,render:view?.stats()})};
}
