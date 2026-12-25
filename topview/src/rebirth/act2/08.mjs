import {cavern,polar} from './palettes.mjs';
const c=(...v)=>v;

// 18장. 묵종. Green bronze in a half-spiral of dark; when the bell has risen the
// hall stops holding its breath.
const hung={...cavern,
  sun:c(.56,.86,.80),strength:1.6,direction:polar(-90,70),skySun:polar(-90,70),
  sky:c(.20,.34,.35),ground:c(.11,.12,.115),fill:.68,environment:.92,
  middle:c(.010,.019,.019),rim:c(.020,.040,.039),glow:c(.13,.24,.22),ember:c(.040,.036,.018),earth:c(.018,.026,.022),
  fogColor:c(.013,.028,.028),fogGlow:c(.045,.080,.060),hollow:[-6,9,.04,2],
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
