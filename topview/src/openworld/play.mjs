// The open world of act 1, played in real time (openworld.html). Everything the
// player fights with belongs to the campaign; this file says when and where.
import {applyRows} from './words.mjs';
import {WORLD_STAGE,openWorld} from './world.mjs';
import {anchors,people,plan,settle,wordsFor} from './story.mjs';
import {Field} from './field.mjs';
import {choose,hero,setOut} from './hero.mjs';
import {pickHero} from './picker.mjs';
import {Songs,keepTime} from './day.mjs';
import {clearSave,readSave,restore,writeSave} from './save.mjs';
import {bestiary} from './packs.mjs';
import {openRoad} from './road.mjs';

const G=globalThis,product=G.HonroTopview;
G.HONRO_ACT2_JOURNEY[WORLD_STAGE]=plan;
const speakAs=cls=>applyRows(G,WORLD_STAGE,plan,wordsFor(cls));
speakAs(hero());
const stands=fetch(new URL('../../data/openworld/stands.json',import.meta.url)).then(r=>r.json());
keepTime(WORLD_STAGE);

const {stageParty}=G.HonroStageRules;
G.HonroStageRules.stageParty=id=>id===WORLD_STAGE?[hero()]:stageParty(id);

/** The map as the campaign asks for a chapter of its own. */
export async function worldPacket(product){
  const progress=(done,total)=>G.HonroApp?.sceneEntry?.progress?.('source',done/total);
  const [packet,{journeyQuestPlan}]=await Promise.all([openWorld(progress),import('../cte/quest-progress.mjs'),stands.then(settle)]);
  const placements=Object.fromEntries(['archer','mage','knight','occultist'].map(cls=>['p-'+cls,'start']));
  const manifest={schemaVersion:1,stage:WORLD_STAGE,mapId:packet.cte.mapId,anchors,placements,actorSites:people,spawnSites:bestiary};
  packet.campaign={...packet.campaign,stage:WORLD_STAGE,manifest,bindingRevision:'openworld-1',questPlan:journeyQuestPlan(plan.steps,id=>!!(anchors[id]??people[id]),'openworld')};
  product.campaignRevisions[WORLD_STAGE]={mapId:packet.cte.mapId,elevationRevision:packet.elevationRevision,bindingRevision:'openworld-1'};
  return packet;
}

function dropCharge(app){
  app.audio?.skills?.stopCharge();
  if(app.charging){app.charging=false;app.updateChargeDisplay();}
  app.spatialCharge=null;app.uiAge=1;
}
// A change of art or guard ends the charge, never the run or the look.
function handsOn(app,run){
  app.handsOn=true;
  try{return run();}finally{app.handsOn=false;}
}

export function configureRealtime(P,{loadField,loader}){
  const assets=()=>Promise.all([loadField(WORLD_STAGE),loader.ensureStage(WORLD_STAGE)]).then(([chapter])=>chapter.Scene.prepareActors());
  let resumed=null;
  const setForth=app=>{clearSave();resumed=null;app.profile=setOut(app.profile.settings,WORLD_STAGE);app.launch(WORLD_STAGE);};
  const goOn=app=>{
    const row=readSave();
    if(!row)return app.showTitle();
    const {settings}=app.profile;
    choose(row.hero);resumed=row;app.profile={...G.HONRO_TOOLS.fresh(),...row.profile,settings};app.launch(WORLD_STAGE);
  };
  const {showTitle,cancelInput,pickSkill,defend,mount}=P,songs=new Songs();
  Object.assign(P,{
    persist(){return this.screen==='camp';},writeProfile:()=>false,openPlayerTurn(){},
    beginCampaign(){
      this.checkpoint=null;this.profile.honroBattle=null;delete this.profile.honroMapStory;
      // Growth is what was fought for: no chapter's ceiling, no share-out.
      this.profile.honroGrowth={version:G.HONRO_PROGRESSION.version,stages:{[WORLD_STAGE]:{combat:{},cleared:false,policy:3}}};
    },
    takeResumed(){const row=resumed;resumed=null;return row;},
    canInput(){
      return !this.sceneEntry&&!!this.engine?.realtime?.steady()&&!this.modal.classList.contains('open')&&!this.dialogue&&!this.done&&!this.roadPanel;
    },
    mount(b,options){
      // Whoever was not chosen is somewhere else on this road, as people are.
      const mine='p-'+hero();speakAs(hero());
      b.units=b.units.filter(u=>u.side!==0||u.id===mine);b.queue=(b.queue??[]).filter(id=>!id.startsWith('p-')||id===mine);b.active=mine;
      return mount.call(this,b,options);
    },
    cancelInput(...args){return this.handsOn?dropCharge(this):cancelInput.apply(this,args);},
    selectHero(){},
    pickSkill(id){handsOn(this,()=>pickSkill.call(this,id));},
    battleTitleMarkup:()=>'<span class="battle-stage-heading"><b id="road-place"></b></span>',
    canDefend(){return this.canInput()&&this.engine.realtime.ready();},
    defend(){
      if(!this.canDefend())return;
      const {realtime}=this.engine;
      handsOn(this,()=>defend.call(this));realtime.guarded();
    },
    playbackSpeed(){return this.engine?.realtime?.playback?.()??1.5;},
    updateAudio(){
      const field=this.screen==='battle'||this.screen==='camp'?this.realtime:null;
      if(this.audio)songs.play(this.audio,field?.song?.()??{state:'main'},document.hidden);
      this.updateMusicLabel();
    },
    showTitle(){
      const {settings}=this.profile;
      this.profile=G.HONRO_TOOLS?.fresh()??this.profile;this.profile.settings=settings;this.realtime=null;
      return showTitle.call(this);
    },
    showRest(){return this.realtime?.road?.closeArmory()??this.showTitle();},
    continue(){goOn(this);},
    retry(){this.realtime?.road?.riseAgain?.();},
  });
  // Nobody waits for a turn to end before speaking.
  Object.defineProperty(P,'storyAtOnce',{configurable:true,get:()=>true,set(){}});
  Object.assign(G.HONRO_CONTENT.stages.find(s=>s.id===WORLD_STAGE),{name:plan.name,act:1});
  G.HonroTitleMarkup.progress=()=>({recorded:!!readSave(),act:1,resume:'continue'});
  Object.assign(G.HonroRestJourney,{startEntry(app){if(!app.realtime?.resume)app.realtime.road.sign('연목고개');},
    requestRest:setForth,resultLabel:()=>'타이틀로',
    resultContinue(app){app.engine=null;app.showTitle();}});
  // Arrivals are marked by the HUD; the lens never leaves a hero who is still fighting.
  G.HonroReinforcementCamera.update=()=>false;
  product.resolveTitleRoute=async()=>({id:WORLD_STAGE,kind:'campaign',prepare:assets});
  product.prefetchOpeningRest=()=>{assets().catch(()=>{});};
  // A new road first asks whose it is.
  addEventListener('click',ev=>{
    const app=G.HonroApp,button=ev.target.closest?.('.honro-title [data-action]');
    if(!button||app?.screen!=='title'||!['rest','newgame','debug-opening'].includes(button.dataset.action)||product.titleInputLocked?.(app))return;
    ev.preventDefault();ev.stopImmediatePropagation();
    pickHero(app).then(cls=>{if(cls)app.commitTitleRoute('new',()=>setForth(app));});
  },true);
}

export function bindRealtime(app){
  const {engine:e}=app,b=e.b;
  Object.assign(b,{honroReach:{sight:36,pursuit:50}});
  // Everyone owes the same: what a pack is worth is written on the pack.
  if(b.honroGrowth)b.honroGrowth.limit={start:0,end:1e12,total:1e12,combat:1e12};
  const field=new Field(e,app,{onBoundary(id){G.HonroEncounters.actorEnd(app,id);return !!app.dialogue;}});
  app.realtime=field;
  field.road=openRoad(app,field);
  const row=app.takeResumed();
  field.resume=row?()=>restore(app,field,row):null;
  field.save=()=>writeSave(app,field);
  const {checkMission}=app;
  // A story goes on; nobody here wins or loses a chapter.
  app.checkMission=function(engine,...args){return engine===e&&(field.down||!field.active||field.active.dead)?false:checkMission.call(this,engine,...args);};
  queueMicrotask(()=>{
    if(app.engine!==e)return;
    field.road.begin();
    const {frameAim3d}=product;
    product.frameAim3d=Object.assign((host,dt)=>{frameAim3d(host,dt);if(host.engine===e){field.frame(dt,product.controls);}},{engine:e});
  });
}
