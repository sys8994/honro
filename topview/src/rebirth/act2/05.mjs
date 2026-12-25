import {cavern,polar} from './palettes.mjs';
const c=(...v)=>v;

// 15장. 물빛 수문, 그리고 운상정. Two lights in one map: the drowned gallery, and
// noon above a sea of cloud.
export default {
  profile:'act2-05',
  palette:[{...cavern,
    sun:c(.46,.84,.92),strength:1.7,direction:polar(-48,62),skySun:polar(-48,62),
    sky:c(.22,.46,.50),ground:c(.08,.13,.13),fill:1.05,environment:1.35,
    middle:c(.010,.024,.027),rim:c(.022,.062,.066),glow:c(.12,.30,.31),ember:c(.026,.030,.022),earth:c(.012,.034,.035),
    fogColor:c(.012,.040,.043),fogGlow:c(.040,.085,.080),hollow:[-1,4,.02,2],
    shadowsTint:c(-.007,.006,.009),outline:c(1.2,2.0,2.0)}],
  traits:{underground:true,rock:'wet',water:{}},
};
