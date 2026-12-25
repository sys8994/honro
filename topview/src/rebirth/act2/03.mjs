import {createSkylight} from './skylight.mjs';
import {shaftlit} from './palettes.mjs';

// 13장. 함몰지. Forty metres down, one column of day on wet limestone.
export default {
  profile:'act2-03',
  palette:[{...shaftlit}],
  traits:{underground:true,rock:'limestone',damp:[2,6],sun:true},
  // Anchor `skylight` of campaign.json: a point under the hole in the roof.
  dress(ctx){createSkylight(ctx);},
};
