import {THREE} from '../../../characters/world-api.mjs';
import {caveWater} from '../water.mjs';
import {createVeils} from './veil.mjs';
import {createPetals} from './petals.mjs';
import {createRunnels,createBeads,createTidelines} from './upflow.mjs';
import {cavern,polar} from './palettes.mjs';
const c=(...v)=>v;

let veils,held,fallen,rising=[];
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
    shadowsTint:c(-.007,.006,.009),outline:c(1.2,2.0,2.0)}],
  traits:{underground:true,laid:true,rock:{from:'wet',pale:[.440,.415,.345],deep:[.050,.066,.068],silt:[.165,.158,.122],bed:[1.7,0,0,.20],joint:[.035,5.6],streak:.28,mass:.42,sheen:.62},damp:[2.9,1]},
  dress(ctx){
    // Some of them find the hole over the shell tube.
    fallen=createPetals(ctx,{from:[54.4,81.6,21],reach:[1,1,1.6],drift:[1.6,2.4],floor:10.3,count:22,amount:()=>1});
    // The water is held until the party is outside.
    held=ctx.mesh(stillWater(22,27,1.5),ctx.own(caveWater()),{role:'none'});
    held.name='held water';held.castShadow=false;held.position.set(94,1.66,103);
    veils=createVeils(ctx,{amount:()=>1});
    const amount=()=>1;
    rising=[createRunnels(ctx,{lines:runnels,amount}),createBeads(ctx,{amount,spots:[[46,112.6,8,-.15,9,90],[35,107,3,-.1,9,40],[46.4,132.6,3.4,-.2,3.6,30],[54.6,81.6,1.5,10.3,12,70],[92,107,5,1.7,6,36],[25.4,117.2,1.2,1.15,3.4,26],[68.6,112,1.8,-.15,6,26],[68,83,1.3,8.93,3,20]]})];
    ctx.light({at:[54.6,81.4,14.4],color:0xcfe6f2,intensity:46,reach:11,flicker:0,halo:0});
    createTidelines(ctx,{box:[9,74,103,135],levels});},
  update(){veils?.update();fallen?.update();for(const r of rising)r.update();},
  dispose(){rising=[];veils=held=fallen=null;},
};
