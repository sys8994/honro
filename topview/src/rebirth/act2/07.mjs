import {cavern,polar} from './palettes.mjs';
const c=(...v)=>v;

// 17장. 심연과 불티. Forge light from below on smoked stone.
export default {
  profile:'act2-07',
  palette:[{...cavern,
    sun:c(.55,.66,.92),strength:1.25,direction:polar(-118,60),skySun:polar(-118,60),
    sky:c(.24,.28,.38),ground:c(.42,.19,.09),fill:1.0,environment:1.25,
    middle:c(.012,.013,.018),rim:c(.040,.028,.026),ember:c(.34,.115,.032),earth:c(.050,.025,.016),
    fogColor:c(.026,.022,.026),fogGlow:c(.11,.052,.028),fogShape:[.011,.07,0,.0042],hollow:[-6,10,.045,3],
    halo:1.5,exposure:1.72,lightsTint:c(.018,.003,-.012),outline:c(1.7,1.5,1.4)}],
  traits:{underground:true,rock:'soot',lamp:{power:1.9,reach:1.7}},
};
