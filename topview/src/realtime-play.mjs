// The playable side of the realtime experiment: chapter 11 of the campaign, its own
// opening, objectives, HUD and result, on a journey that is never saved.
import {Realtime} from './realtime.mjs';

const G=globalThis,product=G.HonroTopview;
export const realtimeStage=11;
const level=6,party=['archer','mage','knight','occultist'];
// The party that has walked here: arts trained in this order with the level's own points,
// the rest in the body. The first entry of `carries` is each one's plain attack.
const trained={
  archer:['A14','A02','A05','A04','A02','A05','A04','A01','A01'],
  mage:['M06','M02','M04','M06','M02','M04','M01','M01'],
  knight:['S01','S03','S05','S09','S10','S01','S05','S10','S00'],
  occultist:['O02','O03','O04','O02','O06','O04','O01','O01']
},carries={
  archer:['A01','A02','A05','A04'],
  mage:['M01','M06','M02','M04'],
  knight:['S00','S01','S05','S10'],
  occultist:['O01','O02','O04','O06']
};

function journey(settings){
  const {fresh,core:C}=G.HONRO_TOOLS,profile=fresh();
  profile.settings=settings;
  profile.recruited=[...party];profile.party=[...party];
  for(const cls of party){
    const hero=profile.heroes[cls];
    hero.xp=C.xpAtLevel(level);
    for(const id of trained[cls])C.train(hero,id);
    hero.statTraining=C.pointsLeft(hero,cls);
    profile.loadouts[cls]=[...carries[cls]];
  }
  for(let id=1;id<realtimeStage;id++)profile.cleared[id]={visits:1,rounds:1};
  profile.lastStage=realtimeStage;
  return profile;
}

function dropCharge(app){
  app.audio?.skills?.stopCharge();
  if(app.charging){app.charging=false;app.updateChargeDisplay();}
  app.spatialCharge=null;app.uiAge=1;
}
// A change of hero, art or guard ends the charge, never the run or the look.
function handsOn(app,run){
  app.handsOn=true;
  try{return run();}finally{app.handsOn=false;}
}

export function configureRealtime(P,{loadField,loader}){
  const assets=()=>Promise.all([loadField(realtimeStage),loader.ensureStage(realtimeStage)])
    .then(([chapter])=>chapter.Scene.prepareActors());
  const start=app=>{app.profile=journey(app.profile.settings);app.launch(realtimeStage);};
  const {showTitle,cancelInput,pickSkill,defend}=P;
  Object.assign(P,{
    persist:()=>false,writeProfile:()=>false,openPlayerTurn(){},
    beginCampaign(){this.checkpoint=null;this.profile.honroBattle=null;delete this.profile.honroMapStory;},
    canInput(){
      return !this.sceneEntry&&!!this.engine?.realtime?.steady()&&!this.modal.classList.contains('open')&&!this.dialogue&&!this.done;
    },
    cancelInput(...args){return this.handsOn?dropCharge(this):cancelInput.apply(this,args);},
    selectHero(id){handsOn(this,()=>{if(this.canInput()||this.engine.realtime?.stunned())this.engine.select(id);});},
    pickSkill(id){handsOn(this,()=>pickSkill.call(this,id));},
    canDefend(){return this.canInput()&&this.engine.realtime.ready();},
    defend(){
      if(!this.canDefend())return;
      const {realtime}=this.engine;
      handsOn(this,()=>defend.call(this));realtime.guarded();
    },
    playbackSpeed:()=>1.5,
    showTitle(){
      const {settings}=this.profile;
      this.profile=G.HONRO_TOOLS?.fresh()??this.profile;this.profile.settings=settings;
      return showTitle.call(this);
    },
    showRest(){return this.showTitle();},
    // Experience of the last walk stays, as after any lost battle.
    retry(){this.stopBattle();this.launch(realtimeStage);},
  });
  Object.assign(G.HonroRestJourney,{requestRest:start,resultLabel:()=>'타이틀로',
    resultContinue(app){app.engine=null;app.showTitle();}});
  // Arrivals are marked by the HUD; the lens never leaves a hero who is still fighting.
  G.HonroReinforcementCamera.update=()=>false;
  product.resolveTitleRoute=async()=>({id:realtimeStage,kind:'campaign',prepare:assets});
  product.prefetchOpeningRest=()=>{assets().catch(()=>{});};
}

export function bindRealtime(app){
  const {engine:e,scene}=app;
  const play=new Realtime(e,{
    onBoundary(id){G.HonroEncounters.actorEnd(app,id);return !!app.dialogue;},
    onExchange({from,to,fallen}){
      if(!fallen)scene.actors3d?.passState?.(from.id,to.id);
      const known=app.combatSkills(to),chosen=app.selectedByUnit[to.id];
      app.selected=app.selectedByUnit[to.id]=known.includes(chosen)?chosen:known[0];
      if(fallen){app.cancelInput();app.notify(from.name+' 쓰러짐');}
      app.updateHUD(true);
    }
  });
  app.realtime=play;
}
