import {createSkylight} from './skylight.mjs';
import {shaftlit} from './palettes.mjs';

const c=(...v)=>v;

// 13장. 함몰지. Forty metres down, one column of day on wet limestone. The hole
// is wide enough for a house, so its light has to be thin to be seen through.
export default {
  profile:'act2-03',
  palette:[{...shaftlit,shaft:c(.26,.26,.22),strength:7.6,fill:.95,environment:1.05,sky:c(.21,.36,.47),fogColor:c(.018,.031,.037),fogGlow:c(.10,.11,.10),exposure:1.7,vignette:.42}],
  traits:{underground:true,laid:true,rock:'limestone',damp:[2,6],sun:true,flora:true,cover:true,day:{at:'skylight',radius:12.6,soft:6,rock:'limestone',turf:[.036,.046,.017]}},
  // Anchor `skylight` of campaign.json: a point under the hole in the roof.
  dress(ctx){createSkylight(ctx,{bounce:1.5});},
};
