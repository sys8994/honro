// The page's side of FLOW: words over the walk, the save, the hands and ears.
// What happens and when is decided in flow.mjs.

const flowOf=app=>app?.engine?.flow?.on?app.engine.flow:null;

export function installFlowField(product,P){
  const G=globalThis,{sayLines,playbackSpeed,pause,nextHero,selectHero}=P;
  // One walks, and the others are their own masters meanwhile.
  P.nextHero=function(...args){return flowOf(this)?undefined:nextHero.apply(this,args);};
  P.selectHero=function(...args){return flowOf(this)?false:selectHero.apply(this,args);};
  // A walk is a walk at any setting of the battle's speed.
  P.playbackSpeed=function(){return flowOf(this)?1:playbackSpeed.call(this);};
  P.sayLines=function(lines=[]){return flowOf(this)?.say(lines)||sayLines.call(this,lines);};
  P.pause=function(...args){product.keepFlow(this);return pause.apply(this,args);};

  /** The same record as at the start of a turn, taken on firm ground while nothing is pending. */
  product.keepFlow=(app,force=false)=>{
    const e=app?.engine,b=e?.b,flow=flowOf(app);
    if(!b||!force&&!flow||!app.checkpoint||app.training||app.done||app.dialogue||b.honroStory||b.side!==0||b.phase!=='aim'||b.projectiles.length)return false;
    if(b.units.some(u=>u.side===0&&!u.dead&&u.hpx&&(u.jumping||u.airborne)))return false;
    const at=performance.now();
    app.captureTurnView?.();
    app.profile.honroBattle=structuredClone({...b,turnSchema:1});
    app.profile.party=[...app.profile.recruited];
    app.checkpoint=structuredClone(app.profile);
    app.openRound=b.round;
    app.writeProfile(app.checkpoint);
    product.flowSaved={at,ms:performance.now()-at};
    return true;
  };
  const show=app=>{
    const flow=flowOf(app),list=app.ui1?.battle?.classList;
    list?.toggle('flow-walk',!!flow);list?.toggle('flow-busy',!!flow?.work);
  };
  product.flowChanged=(app,turn)=>{
    const {scene}=app;
    show(app);
    if(turn==='leave'){app.cancelInput();scene.resetArtilleryTurn?.(true);}
    scene.flowTurned?.(turn);
    app.dirty=true;app.uiAge=1;
    app.flowKeep=performance.now()+(turn==='enter'?900:300);
  };
  // What has been seen and done is worth keeping; nothing else interrupts a walk.
  const settled=(app,now)=>{
    const flow=flowOf(app),j=app.engine.b.honroJourney,mark=j&&[!!flow,Object.keys(j.fired).length,Object.keys(j.flags).length,app.engine.b.honroMarkers?.filter(m=>m.collected).length].join();
    if(!j)return;
    if(app.flowMark!==mark){if(app.flowMark!==undefined&&flow)app.flowKeep??=now+1500;app.flowMark=mark;}
    if(app.flowKeep&&now>=app.flowKeep&&product.keepFlow(app,true))app.flowKeep=null;
  };

  const barks=()=>G.HonroStoryBarks;
  /** One line on the battlefield subtitle. Undefined when nobody is walking. */
  product.flowVoice=(app,now,node)=>{
    if(app.engine?.flow){show(app);settled(app,now);}
    const flow=flowOf(app);
    if(!flow)return undefined;
    if(!node||app.dialogue||app.modal?.classList.contains('open')||document.hidden)return false;
    flow.prepare();
    const line=flow.voice(row=>barks().duration(row)/1000);
    if(line?.lines){G.HonroStory.remember(app,line.lines,app.stage.name);line.lines=null;}
    // What only the ear is told is written down for whoever has the sound off.
    const row=line?.heard?(silent(app)?line.spoken:null):line?.row;
    if(!row)return false;
    barks().present(node,app,row,'flow-'+(line.id??line.heard),()=>{line.until=0;});
    return true;
  };
  const silent=app=>app.profile.settings.sound===false||!(app.profile.settings.volume>0)||app.audio?.context?.state!=='running';

  document.addEventListener('visibilitychange',()=>{if(document.hidden)product.keepFlow(G.HonroApp);});
  window.addEventListener('pagehide',()=>product.keepFlow(G.HonroApp));
}
