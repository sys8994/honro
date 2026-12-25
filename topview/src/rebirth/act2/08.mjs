import {cavern,polar} from './palettes.mjs';
const c=(...v)=>v;

// 18장. 묵종. Green bronze in a half-spiral of dark; when the bell has risen the
// hall stops holding its breath.
const hung={...cavern,
  sun:c(.50,.92,.78),strength:1.6,direction:polar(-90,70),skySun:polar(-90,70),
  sky:c(.20,.40,.36),ground:c(.10,.12,.10),fill:.95,environment:1.25,
  middle:c(.009,.021,.019),rim:c(.018,.044,.038),glow:c(.11,.26,.21),ember:c(.040,.036,.018),earth:c(.018,.026,.022),
  fogColor:c(.011,.030,.027),fogGlow:c(.045,.080,.060),hollow:[-6,9,.04,2],
  shadowsTint:c(-.006,.006,.004),outline:c(1.4,2.0,1.7)};
export default {
  profile:'act2-08',
  palette:[hung,{...hung,
    sun:c(.94,.92,.80),strength:3.6,sky:c(.36,.44,.42),ground:c(.25,.21,.15),fill:1.35,environment:1.7,
    glow:c(.34,.36,.28),rim:c(.050,.062,.052),ember:c(.13,.080,.036),fogColor:c(.032,.043,.039),fogGlow:c(.13,.11,.075),
    shaft:c(.16,.16,.12),exposure:1.66,shadowsTint:c(-.003,.004,.004),lightsTint:c(.012,.004,-.008)}],
  blend:b=>b?.honroJourney?.flags?.['bell-risen']?1:0,
  traits:{underground:true,rock:'verdigris',damp:[0,5]},
};
