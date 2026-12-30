import {wheelSweep} from '../../genesis/unsang.mjs';
import {createCloudSea,folding} from './cloudsea.mjs';
import {createVeils} from './veil.mjs';
import {createPetals} from './petals.mjs';
import {spring} from '../foliage.mjs';
import {cavern,noon,polar} from './palettes.mjs';
const c=(...v)=>v;

// A dip in the far ridge frames the roof. The south faces of the
// nearer, lower teeth can also be seen from the winding cloud bank.
const ridge=folding.map((p,i)=>i===0?{...p,h:24,r:9}:i===2?{...p,h:32}:i===4?{...p,h:17}:p);
const terrace={at:'cloudsea',radius:37,soft:7};
// It is late in the year below. Up here grass is new and the cherry is in flower,
// and nobody says a word about it.
const garden={at:[40,39],radius:39};
let sea,cascade,petals,wheel;
export default {
  profile:'act2-06',
  palette:[{...cavern,
    exposure:2.05,sun:c(.90,.90,.78),strength:5.6,direction:polar(152,37),skySun:polar(152,37),
    sky:c(.24,.46,.51),ground:c(.13,.17,.165),fill:.40,environment:.62,
    middle:c(.010,.024,.027),rim:c(.022,.062,.066),glow:c(.12,.30,.31),ember:c(.026,.030,.022),earth:c(.012,.034,.035),
    fogColor:c(.012,.040,.043),fogGlow:c(.040,.085,.080),hollow:[-1,4,.02,2],
    shadowsTint:c(-.007,.006,.009),outline:c(1.2,2.0,2.0)},
  {...noon,strength:8.6,fill:1.86,sky:c(.41,.66,.97),ground:c(.37,.40,.33),
    cloudLit:c(1.65,1.64,1.62),cloudShade:c(.17,.36,.64),
    middle:c(.072,.264,.56),rim:c(.29,.55,.87),fogColor:c(.39,.67,.89),
    fogShape:[0,.10,0,.000105],contrast:1.26,exposure:1.46,bloom:.063}],
  blend(b,app,ctx){
    const at=ctx.anchor(terrace.at),eye=app?.engine?.flow?app.engine.active.hpx.position:ctx.eye(b,app);if(!at)return 0;
    const near=ctx.near(eye,[at.x,at.y,terrace.radius,terrace.soft]);
    // Turning towards a companion must not turn dusk back on. Follow
    // the walker's crossing of the lip, including the full southern arc.
    if(!ctx.anchor('passage'))return near;
    const t=ctx.between(eye,'passage','cave-mouth');
    return Math.min(t*t*(3-2*t),Math.max(near,ctx.near(eye,[37,51,33,7])));
  },
  traits:{moving:['outer-wheel'],underground:true,laid:true,rock:{from:'wet',pale:[.440,.415,.345],deep:[.050,.066,.068],silt:[.165,.158,.122],bed:[1.7,0,0,.20],joint:[.035,5.6],streak:.28,mass:.42,sheen:.62},damp:[2.9,1],water:{day:{at:garden.at,radius:27,soft:5}},day:{at:terrace.at,radius:42,soft:6,rock:'granite',pale:[.470,.440,.388],deep:[.215,.208,.196],silt:[.450,.392,.300],turf:[.050,.098,.022]},flora:true,cover:true,spring:garden},
  dress(ctx){sea=createCloudSea(ctx,{at:terrace.at,peaks:ridge,ink:true,facing:176,drop:12,keep:11,swell:5.2,amount:({mood})=>(mood-.02)/.2});
    spring.rbSpring.value.set(...garden.at,garden.radius,1/3);
    // From the upper spring into the pond, and out of the pond into nothing.
    cascade=createVeils(ctx,{lit:0xffffff,shade:0xb8d6e4,glow:2.65,body:1.92});
    petals=createPetals(ctx,{from:[48.6,24.6,18.2],reach:[3.4,1.6,3],drift:[7,3.4],floor:12.36,count:46});
    wheel=ctx.moving('outer-wheel')?.children.filter(m=>m.position.y>1)??[];
  },
  update(ctx){
    globalThis.HonroAct2Open=ctx.mood;
    sea.update();cascade.group.visible=ctx.mood>.02;
    if(cascade.group.visible)petals.update();
    const hand=ctx.flag('drained')?1:globalThis.HonroApp?.engine?.flow?.turn??0;
    for(const m of wheel)m.rotation.z=-hand*wheelSweep;
  },
  dispose(){globalThis.HonroAct2Open=0;spring.rbSpring.value.set(0,0,-1e4,1);sea=cascade=petals=wheel=null;},
};
