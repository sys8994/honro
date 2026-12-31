import './land.mjs';
import * as S from './stage.mjs';
const film=await import(new URLSearchParams(location.search).get('film')??'./film.mjs'),{shots}=film;
let stage=null,shot=null,t=0,state=null,fps=24;
globalThis.cine={
  async open(map){
    const cast=new Set();for(const s of Object.values(shots))if(!s.map||s.map===map)for(const k of s.cast??[])cast.add(k);
    stage=await S.openStage({cast:[...cast],crowd:Object.values(shots).some(s=>(!s.map||s.map===map)&&s.crowd)});globalThis.stage=stage;await film.setup?.(stage,map);return {map:stage.packet.cte.mapId};
  },
  // 컷을 처음으로 돌려 놓는다.
  begin(id,size,rate){
    shot=shots[id];fps=rate??24;t=-(shot.lead??.5);stage.resize(...size);
    for(const e of stage.actors.entries.values()){e.root.visible=false;if(e.beast)Object.assign(e.beast,{call:-1,posedAt:undefined,calm:undefined,exhale:0,mind:null});}
    Object.assign(stage,{shutter:.5,track:null,fade:1,flash:0,seen:null,time:shot.clock??100});stage.lamp.intensity=0;for(const s of stage.spots)s.intensity=0;
    Object.assign(stage.film,{mood:null,minutes:null,exposure:1,saturation:1,contrast:0,bloom:1,vignette:0,fog:1});stage.hideExtras?.();stage.cords(0);stage.spray=[];stage.eyeTrail=[];
    stage.effects.draws.length=0;stage.effects.shaft(null);stage.effects.fall(null);stage.dt=1/fps;stage.battle=null;stage.flags={};
    state=shot.set?.(stage)??{};shot.at(stage,t,state,1/fps);stage.advance(1/fps);
    while(t<-1e-6)cine.step();
    return {frames:Math.round(shot.length*fps)};
  },
  step(){t+=1/fps;stage.dt=1/fps;shot.at(stage,t,state,1/fps);stage.advance(1/fps);},
  // 시각 at초로 바로 간다(미리보기): 세계는 굵은 걸음으로 따라온다.
  skip(at,rate=12){const keep=fps;fps=rate;while(t<at-1e-6)cine.step();fps=keep;},
  paint(cut){return stage.paint({cut});},
};
globalThis.cineReady=true;
