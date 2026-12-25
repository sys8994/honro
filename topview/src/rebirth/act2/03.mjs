import {createSkylight} from './skylight.mjs';
import {shaftlit} from './palettes.mjs';

const c=(...v)=>v;

// 13장. 함몰지. Forty metres down, one column of day on wet limestone. The hole
// is wide enough for a house, so its light has to be thin to be seen through.
export default {
  profile:'act2-03',
  palette:[{...shaftlit,shaft:c(.52,.53,.47),fill:1.15,environment:1.5,sky:c(.27,.44,.55),fogGlow:c(.10,.11,.10),exposure:1.7}],
  traits:{underground:true,rock:'limestone',damp:[2,6],sun:true},
  // Anchor `skylight` of campaign.json: a point under the hole in the roof.
  dress(ctx){createSkylight(ctx,{bounce:1.5});},
};
