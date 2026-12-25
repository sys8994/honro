import {createCloudSea} from './cloudsea.mjs';
import {cavern,noon,polar} from './palettes.mjs';
const c=(...v)=>v;

// 15장. 물빛 수문, 그리고 운상정. Two lights in one map: the drowned gallery, and
// noon above a sea of cloud. Anchor `cloudsea` of campaign.json is the middle of
// the terrace; the light turns over the last steps of the passage that leads there.
// Where halls lie close behind the terrace, anchor `passage` marks where the turn may begin.
const terrace={at:'cloudsea',radius:12,soft:20};
let sea;
export default {
  profile:'act2-05',
  palette:[{...cavern,
    sun:c(.46,.84,.92),strength:1.7,direction:polar(-38,56),skySun:polar(-38,56),
    sky:c(.22,.46,.50),ground:c(.08,.13,.13),fill:.70,environment:.95,
    middle:c(.010,.024,.027),rim:c(.022,.062,.066),glow:c(.12,.30,.31),ember:c(.026,.030,.022),earth:c(.012,.034,.035),
    fogColor:c(.012,.040,.043),fogGlow:c(.040,.085,.080),hollow:[-1,4,.02,2],
    shadowsTint:c(-.007,.006,.009),outline:c(1.2,2.0,2.0)},
  {...noon}],
  blend(b,app,ctx){
    const at=ctx.anchor(terrace.at),eye=ctx.eye(b,app);if(!at)return 0;
    const near=ctx.near(eye,[at.x,at.y,terrace.radius,terrace.soft]);
    return ctx.anchor('passage')?Math.min(near,ctx.between(eye,'passage',terrace.at)*2):near;
  },
  traits:{underground:true,rock:'wet',water:{},day:{at:terrace.at,radius:19,soft:6,rock:'granite'},flora:true,cover:true},
  dress(ctx){sea=createCloudSea(ctx,{at:terrace.at,facing:-90,amount:({mood})=>(mood-.02)/.2});},
  update(){sea?.update();},
  dispose(){sea=null;},
};
