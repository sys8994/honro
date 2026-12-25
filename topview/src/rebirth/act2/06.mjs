import {polar,shaftlit} from './palettes.mjs';
const c=(...v)=>v;

// 16장. 심연에 면한 마애석불. A face that is never quite found in the dark.
export default {
  profile:'act2-06',
  palette:[{...shaftlit,
    sun:c(.86,.92,1),strength:5.6,direction:polar(-104,64),skySun:polar(-104,64),
    sky:c(.26,.36,.48),ground:c(.13,.12,.12),fill:.95,environment:1.15,
    middle:c(.012,.018,.026),rim:c(.024,.036,.048),glow:c(.26,.32,.38),
    fogColor:c(.015,.024,.033),fogGlow:c(.09,.10,.11),hollow:[-3,8,.05,2],
    shaft:c(.26,.29,.32),exposure:1.68}],
  traits:{underground:true,rock:'granite',sun:true},
};
