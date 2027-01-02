import {homing,polar} from './palettes.mjs';
import {createSea} from './sea.mjs';
import {gulls,sails,spray} from './coast.mjs';
import {floors,lampStorey} from './pagoda-plan.mjs';
import {names,towerLight} from './lantern.mjs';

// 40장. The sun is up and the tower still has its fire in: one is not needed for the other. Out on the water
// the boats that could not find the way are coming in, one after another, all on the same line.
const c=(...v)=>v,TOWER=[90,50],BASE=44;
let birds,fleet,light,cords,white;
export default {
  profile:'act4-10',land:()=>import('./lands/10.mjs').then(m=>({...m.default,bare:.8})),palette:[{...homing},{...homing,
    // Indoors the morning comes through the paper of six floors, and is the colour of it.
    sun:c(1.0,.80,.56),strength:4.6,direction:polar(64,50),sky:c(.52,.46,.38),ground:c(.36,.25,.15),fill:2.7,environment:1.3,
    fogColor:c(.080,.062,.044),fogGlow:c(.34,.25,.15),exposure:1.50}],
  blend:(b,app,ctx)=>ctx.near(ctx.eye(b,app),[TOWER[0],TOWER[1],23,7]),
  traits:{village:true,ring:true,woods:true,cover:true,leaves:false,sun:true,lamp:{power:1.1,reach:1.2}},
  dress(ctx){
    createSea(ctx,{deep:[.026,.088,.105],shallow:[.10,.17,.15],foam:[1.0,.86,.74],sun:[1.8,1.1,.62],swell:.20,chop:.07,clear:1.7,surf:.45,film:.5,mud:0,sand:[.21,.185,.15],seconds:12,slate:{beds:[.5,1.5,.7],shelf:1.2,pools:.45,moss:.9,face:[.108,.098,.086]},bank:{top:11,ragged:.8,dense:.040,reach:34,tone:[1.05,1.02,1],lift:.45}});
    birds=gulls(ctx,{count:26,centres:[[96,112,30,20],[52,132,10,14],[130,120,24,18]]});
    white=spray(ctx,{tint:[.95,.84,.74],points:[[13,150,2.4],[44,149.4,2],[71,151,3],[90,150.4,2.6],[112,151,3],[152,147.6,3.2],[178,127.6,2.2],[4,122,2.6]]});
    // From far out to the landing: each a little nearer than the one behind it.
    fleet=sails(ctx,{rows:[[[-40,206],[14,150]],[[0,232],[34,158]],[[56,246],[60,160]],[[110,240],[74,156]],[[170,214],[96,152]],[[30,268],[48,186]],[[110,276],[80,190]]],seconds:150});
    light=towerLight(ctx,{at:TOWER,z:BASE,power:.8});
    const rows=[],[X,Y]=TOWER,top=BASE+floors[lampStorey-1]-3.4;
    for(let i=0;i<150;i++){const x=(ctx.rng(i,1,7)-.5)*25,y=(ctx.rng(i,2,7)-.5)*31;if(Math.hypot(x,y)<4||Math.abs(x)<9&&Math.abs(y)<9||Math.abs(y)<2.4)continue;rows.push([X+x,Y+y,top-ctx.rng(i,3,7)*26,9+ctx.rng(i,4,7)*24]);}
    cords=names(ctx,rows);
  },
  update(ctx){ctx.sea?.update();birds?.update();fleet?.update();white?.update();cords?.update();light?.update(1);},
  dispose(){light?.dispose();birds=fleet=light=cords=white=null;},
};
