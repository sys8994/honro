import {THREE} from '../../../characters/world-api.mjs';
import {createCloudSea} from './cloudsea.mjs';
import {caveWater} from '../water.mjs';
import {createVeils} from './veil.mjs';
import {createPetals} from './petals.mjs';
import {createRunnels,createBeads,createTidelines} from './upflow.mjs';
import {spring} from '../foliage.mjs';
import {cavern,noon,polar} from './palettes.mjs';
const c=(...v)=>v;

// 15장. 물빛 수문, 그리고 운상정. Two lights in one map: the drowned gallery, and
// noon above a sea of cloud. Anchor `cloudsea` of campaign.json is the middle of
// the terrace; the light turns over the last steps of the passage that leads there.
// Where halls lie close behind the terrace, anchor `passage` marks where the turn may begin.
const terrace={at:'cloudsea',radius:37,soft:7};
// It is late in the year below. Up here grass is new and the cherry is in flower,
// and nobody says a word about it.
const garden={at:[42,30],radius:36};
let sea,veils,held,cascade,petals,fallen,wheel,rising=[];
// Where the water climbs: from the lake up beside the rock way, from the lake over the pipe, out of the sump along
// its own tube, up the shell tube to the hole in the roof, and out of the shut channel.
const runnels=[
  [[25.6,117.4,.6],[24.4,115.6,.55],[20.4,114.2,.65],[15.2,110.6,.8],[14.6,105.4,.75],[16.6,100.2,.7],[21.4,96.6,.6]],
  [[61.6,105,1.1],[60,100.4,.9],[56.6,96,.8],[55.4,92.6,.8],[53.4,88.4,.7],[53.6,84.8,.7]],
  [[51,131.6,1],[55.4,132.6,.9],[61.6,132.2,.8],[67.6,131.2,.7],[73.4,130,.6],[75.8,127.6,.5]],
  [[36.4,89.6,.6],[37.8,86,.7],[42,83.6,.8],[48.4,81.4,.9],[54,81.2,1.1]],
  [[66.8,112.8,.9],[67.8,115.8,.8],[69.6,118.2,.75],[72.2,121,.7],[74,123.6,.6],[75.2,125.6,.5],[76,127.2,.4]],
  [[65,102.4,.8],[65.6,100.4,.8],[66.4,96.6,.75],[67,92.6,.75],[67.2,88.6,.7],[67.8,84.8,.7],[67.8,83.3,.7]],
  [[93,98,1.1],[91.8,96.8,1],[89.8,94.4,.9],[88,92,.9],[87.2,88.6,.75],[87.2,84,.65],[87.2,79,.55],[86.6,72,.4],[86.4,66,.25]]];
const levels=[[1.9,.8],[3.3,.6],[4.9,.7],[7,1],[9.1,.6],[11.6,.8]];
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
    exposure:2.05,sun:c(.90,.90,.78),strength:5.6,direction:polar(152,37),skySun:polar(152,37),
    sky:c(.24,.46,.51),ground:c(.13,.17,.165),fill:.40,environment:.62,
    middle:c(.010,.024,.027),rim:c(.022,.062,.066),glow:c(.12,.30,.31),ember:c(.026,.030,.022),earth:c(.012,.034,.035),
    fogColor:c(.012,.040,.043),fogGlow:c(.040,.085,.080),hollow:[-1,4,.02,2],
    shadowsTint:c(-.007,.006,.009),outline:c(1.2,2.0,2.0)},
  {...noon}],
  blend(b,app,ctx){
    const at=ctx.anchor(terrace.at),eye=ctx.eye(b,app);if(!at)return 0;
    const near=ctx.near(eye,[at.x,at.y,terrace.radius,terrace.soft]);
    return ctx.anchor('passage')?Math.min(near,ctx.between(eye,'passage',terrace.at)*3.5):near;
  },
  traits:{underground:true,laid:true,moving:['outer-wheel'],rock:{from:'wet',pale:[.440,.415,.345],deep:[.050,.066,.068],silt:[.165,.158,.122],bed:[1.7,0,0,.20],joint:[.035,5.6],streak:.28,mass:.42,sheen:.62},damp:[2.9,1],water:{day:{at:garden.at,radius:27,soft:5}},day:{at:terrace.at,radius:39,soft:6,rock:'granite',pale:[.470,.440,.388],deep:[.215,.208,.196],silt:[.450,.392,.300],turf:[.050,.098,.022]},flora:true,cover:true,spring:garden},
  dress(ctx){sea=createCloudSea(ctx,{at:terrace.at,facing:180,drop:9.5,amount:({mood})=>(mood-.02)/.2});
    spring.rbSpring.value.set(...garden.at,garden.radius,1/3);
    // From the upper spring into the pond, and out of the pond into nothing.
    cascade=createVeils(ctx,{rows:falls,lit:0xffffff,shade:0xb8d6e4,glow:3.4,body:1.7});
    petals=createPetals(ctx,{from:[48.6,24.6,18.2],reach:[3.4,1.6,3],drift:[7,3.4],floor:12.36,count:46});
    // Some of them find the hole over the shell tube.
    fallen=createPetals(ctx,{from:[54.4,81.6,21],reach:[1,1,1.6],drift:[1.6,2.4],floor:10.3,count:22,amount:()=>1});
    // What the shut gate holds back, and what is left once it opens.
    held=ctx.mesh(stillWater(22,27,1.5),ctx.own(caveWater()),{role:'none'});
    held.name='held water';held.castShadow=false;held.position.set(94,1.66,103);
    veils=createVeils(ctx,{amount:c=>1-c.follow('falls',c.flag('drained'),4)});
    const amount=c=>1-c.follow('climb',c.flag('drained'),7);
    rising=[createRunnels(ctx,{lines:runnels,amount}),createBeads(ctx,{amount,spots:[[46,112.6,8,-.15,9,90],[35,107,3,-.1,9,40],[46.4,132.6,3.4,-.2,3.6,30],[54.6,81.6,1.5,10.3,12,70],[92,107,5,1.7,6,36],[25.4,117.2,1.2,1.15,3.4,26],[68.6,112,1.8,-.15,6,26],[68,83,1.3,8.93,3,20]]})];
    ctx.light({at:[54.6,81.4,14.4],color:0xcfe6f2,intensity:46,reach:11,flicker:0,halo:0});
    createTidelines(ctx,{box:[9,74,103,135],levels});
    // Its rim and hub are one part of the frame, set on the axle.
    wheel=ctx.moving('outer-wheel')?.children.filter(m=>m.position.y>1)??[];},
  update(ctx){globalThis.HonroAct2Open=ctx.mood;sea?.update();veils?.update();cascade&&(cascade.group.visible=ctx.mood>.02);petals?.update();fallen?.update();for(const r of rising)r.update();const low=ctx.follow('held',ctx.flag('drained'),6);held.position.set(94,1.66-1.9*low,103);held.visible=low<.995;
    // It turns under the hand, once and a little, and stays.
    const app=globalThis.HonroApp,hand=ctx.flag('drained')?1:app?.engine?.flow?.turned('wheel')??0;for(const m of wheel)m.rotation.z=-ctx.follow('wheel',hand,3)*8.2;},
  dispose(){globalThis.HonroAct2Open=0;spring.rbSpring.value.set(0,0,-1e4,1);rising=[];wheel=[];sea=veils=held=cascade=petals=fallen=null;},
};
