import {pearl} from './palettes.mjs';
import {createSea} from './sea.mjs';
import {afloat,farTower,gulls} from './coast.mjs';
import {createGlasswort} from './glasswort.mjs';
import {createHerons} from '../act1/herons.mjs';

// 31장. Where the river ends, and where the picture stops: reeds and empty hulls in
// ink, the far shore in bare silk, and the tower let down into it from above. The boat comes in with the water.
const BERTH=[34.9,44.4],OUT=[92,-6],SECONDS=16;
// They stand round the still water in the reeds, and leave together when somebody walks out on the plank.
const HERONS=[{at:[56.4,122.6,-.62],face:2.3,away:[.62,.78],size:1.12},{at:[59.4,120.2,-.5],face:-1.2,away:[.8,.6],late:.5,size:1.05},{at:[50.2,123.4,-.4],face:.5,away:[-.2,.98],late:.9,size:1.1},{at:[88.6,104.8],face:2.8,away:[.5,-.86],late:.2,size:1.1}];
// 칠면초: along the plot banks and the drains of the lost field, on the salt spit, in the lee of the dune.
const GLASSWORT=[[[121.4,109.4],[3.2,1.7],40],[[123.4,116.6],[4.6,1.5],-14],[[119.6,123.6],[3.4,2.6],20],[[127.6,121.6],[3.9,1.7],-26],[[131.4,109.6],[1.6,4.2],-6],[[135.2,113.2],[3.0,1.7],16],[[133.2,126],[2.6,3.4],12],[[125.4,128],[4.4,1.6],-8],[[137,121.4],[1.6,2.8],0,.7],
  [[129.6,115.4],[2.4,1.3],30],[[122.6,113],[1.5,2.8],10,.9],[[118.4,119.8],[2.6,1.2],-20,.8],[[129.4,106.6],[3.4,1.1],-22,.9],[[131,130],[3,1.2],10],[[105.6,113.4],[2.4,1],16,.7],
  [[99.4,37.4],[3.6,1.6],24],[[102.6,34],[2.2,1.4],-20,.8],[[129.6,34.2],[4.4,1.5],-16],[[134.6,31.6],[3,1.3],14,.8],[[138.4,37.8],[2.2,1.2],30,.6],[[84.6,37.4],[2.6,1.4],50,.7],[[121.6,41],[3,1.2],8,.8]].map(([at,r,yaw,thick])=>({at,r,yaw,thick}));
let glass,far,birds,boats,boat,herons,clock=0;
export default {
  profile:'act4-01',sight:300,land:()=>import('./lands/01.mjs').then(m=>({...m.default,bare:.9})),palette:[{...pearl}],
  traits:{ring:true,woods:true,cover:true,leaves:false,sun:true,moving:['berth','skiff']},
  dress(ctx){
    createSea(ctx,{deep:[.052,.088,.088],shallow:[.170,.190,.158],sun:[.42,.40,.34],swell:.07,chop:.045,clear:1.3,surf:.26,mud:.85,sand:[.222,.200,.162],dune:[2.4,.66,1.45],seconds:20,bank:{top:6.5,ragged:.8,dense:.058,reach:20,tone:[1.22,1.22,1.16],lift:.30}});
    far=farTower(ctx,{at:[38,-40],size:.30,height:12,long:70,wide:30,yaw:-2.5});
    birds=gulls(ctx,{count:14,centres:[[70,46,11,16],[30,38,9,13],[108,40,8,11]]});
    boats=afloat(ctx,[['berth',{draft:.20,held:()=>false}],['skiff',{draft:.12,floor:-.34,list:.10}]]);boat=boats.boats.find(b=>b.id==='berth');
    glass=createGlasswort(ctx,{beds:GLASSWORT,between:[.42,1.5],seed:31});
    herons=createHerons(HERONS,ctx.ground);ctx.group.add(herons.group);clock=ctx.time;
  },
  begin(){herons?.settle();},
  update(ctx){
    ctx.sea?.update();far?.update();birds?.update();
    const engine=ctx.app?.engine,dt=Math.min(.1,Math.max(0,ctx.time-clock));clock=ctx.time;
    herons?.update(dt,clock,ctx.battle&&engine?ctx.battle.units.filter(u=>u.side===0&&u.hp>0).map(u=>engine.actorWorld?.(u)).filter(Boolean):[]);
    if(boat){const p=ctx.follow('coming',!!ctx.flag('coming'),SECONDS),e=1-(1-p)**2.2;boat.root.visible=p>.002;boat.root.position.x=OUT[0]+(BERTH[0]-OUT[0])*e;boat.root.position.z=OUT[1]+(BERTH[1]-OUT[1])*e+Math.sin(e*Math.PI)*-7;boat.yaw=(boat.home??=boat.yaw)+(1-e)*1.35;}
    boats?.update();
  },
  dispose(){herons?.dispose();glass?.dispose();glass=far=birds=boats=boat=herons=null;},
};
