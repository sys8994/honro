import {THREE} from '../../../characters/world-api.mjs';
import {createCloudSea} from './cloudsea.mjs';
import {caveWater} from '../water.mjs';
import {createVeils} from './veil.mjs';
import {createPetals} from './petals.mjs';
import {spring} from '../foliage.mjs';
import {cavern,noon,polar} from './palettes.mjs';
const c=(...v)=>v;

// 15장. 물빛 수문, 그리고 운상정. Two lights in one map: the drowned gallery, and
// noon above a sea of cloud. Anchor `cloudsea` of campaign.json is the middle of
// the terrace; the light turns over the last steps of the passage that leads there.
// Where halls lie close behind the terrace, anchor `passage` marks where the turn may begin.
const terrace={at:'cloudsea',radius:30,soft:12};
// It is late in the year below. Up here grass is new and the cherry is in flower,
// and nobody says a word about it.
const garden={at:[42,30],radius:36};
let sea,veils,held,cascade,petals;
const falls=[{a:[42.4,26.9],b:[45.2,26.8],z:[12.2,15.36]},{a:[42.8,21.6],b:[45.4,21.5],z:[15.1,19.04]},{a:[42.5,16.2],b:[45.9,16.2],z:[18.8,41]},{a:[56.2,17.6],b:[57.8,17.7],z:[-8,30]}];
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
    sky:c(.24,.46,.51),ground:c(.13,.17,.165),fill:.88,environment:1.05,
    middle:c(.010,.024,.027),rim:c(.022,.062,.066),glow:c(.12,.30,.31),ember:c(.026,.030,.022),earth:c(.012,.034,.035),
    fogColor:c(.012,.040,.043),fogGlow:c(.040,.085,.080),hollow:[-1,4,.02,2],
    shadowsTint:c(-.007,.006,.009),outline:c(1.2,2.0,2.0)},
  {...noon}],
  blend(b,app,ctx){
    const at=ctx.anchor(terrace.at),eye=ctx.eye(b,app);if(!at)return 0;
    const near=ctx.near(eye,[at.x,at.y,terrace.radius,terrace.soft]);
    return ctx.anchor('passage')?Math.min(near,ctx.between(eye,'passage',terrace.at)*2):near;
  },
  traits:{underground:true,rock:'wet',water:{day:{at:garden.at,radius:27,soft:5}},day:{at:terrace.at,radius:43,soft:7,rock:'granite',pale:[.470,.440,.388],deep:[.215,.208,.196],silt:[.450,.392,.300],turf:[.050,.098,.022]},flora:true,cover:true,spring:garden},
  dress(ctx){sea=createCloudSea(ctx,{at:terrace.at,facing:180,drop:9.5,amount:({mood})=>(mood-.02)/.2});
    spring.rbSpring.value.set(...garden.at,garden.radius,1/3);
    // From the upper spring into the pond, and out of the pond into nothing.
    cascade=createVeils(ctx,{rows:falls,lit:0xffffff,shade:0xb8d6e4,glow:3.4,body:1.7});
    petals=createPetals(ctx,{from:[48.6,24.6,18.2],reach:[3.4,1.6,3],drift:[7,3.4],floor:12.36,count:46});
    // What the shut gate holds back, and what is left once it opens.
    held=ctx.mesh(stillWater(22,17,1.5),ctx.own(caveWater()),{role:'none'});
    held.name='held water';held.castShadow=false;held.position.set(94,1.66,108);
    veils=createVeils(ctx,{amount:c=>1-c.follow('falls',c.flag('drained'),4)});},
  update(ctx){globalThis.HonroAct2Open=ctx.mood;sea?.update();veils?.update();cascade&&(cascade.group.visible=ctx.mood>.02);petals?.update();const low=ctx.follow('held',ctx.flag('drained'),6);held.position.set(94,1.66-1.9*low,108);held.visible=low<.995;},
  dispose(){globalThis.HonroAct2Open=0;spring.rbSpring.value.set(0,0,-1e4,1);sea=veils=held=cascade=petals=null;},
};
