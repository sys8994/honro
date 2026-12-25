import {cavern,polar} from './palettes.mjs';
import {createVigil} from './vigil.mjs';
import {engrave} from './carving.mjs';
const c=(...v)=>v;

// Where the candles stand: loosely round the bell, close by what was brought, and
// one after another along the way down the wall, set there by whoever came past.
const bell=[60,58];
function places(ctx){
  const rows=[],near=(x,y,n,r,k)=>{for(let i=0;i<n;i++){const a=ctx.rng(i,k)*Math.PI*2,q=r*Math.sqrt(.12+.88*ctx.rng(i,k+1));rows.push([x+Math.cos(a)*q,y+Math.sin(a)*q*.8]);}};
  for(let i=0;i<46;i++){const a=i/46*Math.PI*2+ctx.rng(i,1)*.09,r=9.4+ctx.rng(i,2)*1.7+(i%3===1?1.6:0);
    const x=bell[0]+Math.cos(a)*r,y=bell[1]+Math.sin(a)*r;if(!(y>65&&Math.abs(x-60)<3.2))rows.push([x,y]);}
  near(60,72.2,12,2.2,11);near(48.2,68,9,2.1,13);near(72.4,69.6,9,2,15);near(45.8,61,5,1.4,17);
  for(const [x,y] of [[20.6,60],[21.4,52.6],[25.8,43.4],[31.4,36.6],[39.4,31.2],[48.4,28],[57.4,26.4],[66,27],[74.6,29.4],[82.4,34.4],[88.6,41],[90.4,49.6],[90,57.6],[88.6,63.2]])rows.push([x,y],[x+.7,y+.5]);
  return rows;
}
let play;

// 19장. 장례. The same hall. The water that the bell pressed out of the floor lies
// still, and a hundred small flames stand in it upside down.
export default {
  profile:'act2-09',
  palette:[{...cavern,
    sun:c(.62,.74,1),strength:1.5,direction:polar(-90,66),skySun:polar(-90,66),
    sky:c(.24,.30,.42),ground:c(.24,.16,.11),fill:1.15,environment:1.35,
    middle:c(.007,.010,.016),rim:c(.012,.016,.023),glow:c(.018,.022,.030),ember:c(.10,.050,.022),earth:c(.026,.022,.020),
    fogColor:c(.011,.014,.021),fogGlow:c(.075,.046,.028),fogShape:[.0075,.07,0,.0026],hollow:[-6,9,.04,2],halo:1.5,exposure:1.72,
    lightsTint:c(.015,.004,-.009)}],
  traits:{underground:true,rock:'verdigris',damp:[0,4],lamp:{power:2.2,reach:1.8},moving:['seat']},
  dress(ctx){
    // What the bell has been standing on all this time.
    engrave(ctx,ctx.moving('seat'),{at:[67.4,1.58,58.75],into:[-1,0,0],width:2.35,file:'seat.webp',reach:5});
    ctx.light({at:[67.2,1.2,60.6],color:0xffa050,intensity:16,reach:6,flicker:.5,halo:0});
    // A draught from the way out: every flame lies over to the west.
    play=createVigil(ctx,places(ctx),{lean:[-.46,.08],size:.27,water:{x:bell[0],y:bell[1],r:18,level:ctx.at(60,70,0).y+.085}});
    for(const [x,y,v] of [[60,70,46],[49.6,66.8,30],[71,68,30],[50.6,55,20],[69.6,53,20],[60,47.6,20]])ctx.light({at:[x,y,1.3],color:0xffa050,intensity:v,reach:14,flicker:.5,halo:0});
  },
  update(ctx,b,dt){play?.(dt);},
  dispose(){play=null;},
};
