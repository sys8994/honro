import {THREE} from '../../../characters/world-api.mjs';
import {createCloudSea} from './cloudsea.mjs';
import {caveWater} from '../water.mjs';
import {createVeils} from './veil.mjs';
import {cavern,noon,polar} from './palettes.mjs';
const c=(...v)=>v;

// 15장. 물빛 수문, 그리고 운상정. Two lights in one map: the drowned gallery, and
// noon above a sea of cloud. Anchor `cloudsea` of campaign.json is the middle of
// the terrace; the light turns over the last steps of the passage that leads there.
// Where halls lie close behind the terrace, anchor `passage` marks where the turn may begin.
const terrace={at:'cloudsea',radius:12,soft:20};
let sea,veils,held;
// A level sheet carrying what the pool shader reads: depth, no current, no edge.
function stillWater(w,h,depth){
  const g=new THREE.PlaneGeometry(w,h).rotateX(-Math.PI/2),n=g.attributes.position.count,fill=(size,v)=>new THREE.Float32BufferAttribute(Array.from({length:n},()=>v).flat(),size);
  g.setAttribute('terrainField',fill(4,[0,0,0,depth]));g.setAttribute('waterCurrent',fill(2,[0,0]));g.setAttribute('waterVelocity',fill(2,[0,0]));
  g.setAttribute('waterShore',fill(1,[1]));g.setAttribute('waterImpact',fill(1,[0]));return g;
}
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
  dress(ctx){sea=createCloudSea(ctx,{at:terrace.at,facing:-90,amount:({mood})=>(mood-.02)/.2});
    // What the shut gate holds back, and what is left once it opens.
    held=ctx.mesh(stillWater(22,17,1.5),ctx.own(caveWater()),{role:'none'});
    held.name='held water';held.castShadow=false;held.position.set(94,1.66,108);
    veils=createVeils(ctx,{amount:c=>1-c.follow('falls',c.flag('drained'),4)});},
  update(ctx){globalThis.HonroAct2Open=ctx.mood;sea?.update();veils?.update();const low=ctx.follow('held',ctx.flag('drained'),6);held.position.set(94,1.66-1.9*low,108);held.visible=low<.995;},
  dispose(){globalThis.HonroAct2Open=0;sea=veils=held=null;},
};
