import {cavern,polar} from './palettes.mjs';
import {createVigil} from './vigil.mjs';
import {engrave} from './carving.mjs';
import {createSkylight} from './skylight.mjs';
import {createSinter} from './sinter.mjs';
const c=(...v)=>v;

// The lake (W: its level) and where the candles are: round the bell, by the table and the woman who brings most
// of them, and out on the water, going with it from the foot of the pans to where it leaves the hall.
const bell=[60,58],W=-.2;
function places(ctx){
  const rows=[],put=(x,y)=>{const z=ctx.land(x,y);rows.push(z<W+.02?[x,y,W-.01]:[x,y,z]);};
  const near=(x,y,n,r,k)=>{for(let i=0;i<n;i++){const a=ctx.rng(i,k)*Math.PI*2,q=r*Math.sqrt(.12+.88*ctx.rng(i,k+1));put(x+Math.cos(a)*q,y+Math.sin(a)*q*.8);}};
  for(let i=0;i<38;i++){const a=i/38*Math.PI*2+ctx.rng(i,1)*.1,r=9.2+ctx.rng(i,2)*1.5;
    const x=bell[0]+Math.cos(a)*r,y=bell[1]+Math.sin(a)*r;if(!(y>65&&Math.abs(x-60)<3.2))put(x,y);}
  near(60,72.2,11,2.2,11);near(47.4,70.4,4,1.8,13);near(75.4,70,9,2.2,15);near(64.6,80,5,1.5,17);near(62,42.6,7,5.4,19);
  const drift=[[79.6,61.4],[79,64.6],[79.8,69],[80.6,73],[79.6,77.4],[76,79.8],[72.4,81.6],[68,79],[66.6,82.2],[61.4,79.4],[58.6,79.6],[56,81.4],[83,80.6],[85.4,81.8],[73,46.6],[74.6,51],[76,55.4],[70.4,40.4],[66,37.4],[58.4,37],[52,37.8],[47,40.6]];
  drift.forEach(([x,y],i)=>{put(x+ctx.rng(i,23)*.8-.4,y+ctx.rng(i,24)*.6-.3);if(i%3===0)put(x+1.1*ctx.rng(i,25)+.5,y+.9*ctx.rng(i,26)-.2);});
  for(const [x,y] of [[20.6,60],[21.4,52.6],[25.8,43.4],[31.4,36.6],[39.4,31.2],[48.4,28],[57.4,26.4],[66,27],[74.6,29.4],[82.6,33.2],[89.6,35.6],[93.2,42.6],[95.6,49.4],[95.8,55.6],[92.6,63]])rows.push([x,y],[x+.7,y+.5]);
  return rows;
}
let play,sinter;

// 19장. 장례. The same hall, given back to its water. A hundred small flames stand in it upside down.
export default {
  profile:'act2-09',
  palette:[{...cavern,
    sun:c(.62,.74,1),strength:5.2,direction:polar(-90,80),skySun:polar(-90,80),
    sky:c(.24,.30,.42),ground:c(.24,.16,.11),fill:1.15,environment:1.35,
    middle:c(.007,.010,.016),rim:c(.012,.016,.023),glow:c(.018,.022,.030),ember:c(.10,.050,.022),earth:c(.026,.022,.020),
    fogColor:c(.011,.014,.021),fogGlow:c(.075,.046,.028),fogShape:[.0075,.07,0,.0026],hollow:[-6,9,.04,2],halo:1.5,exposure:1.72,
    lightsTint:c(.015,.004,-.009)}],
  traits:{underground:true,laid:true,rock:'verdigris',damp:[0,4],lamp:{power:2.2,reach:1.8},moving:['seat']},
  dress(ctx){
    // What the bell has been standing on all this time.
    engrave(ctx,ctx.moving('seat'),{at:[67.4,1.58,58.75],into:[-1,0,0],width:2.35,file:'seat.webp',reach:5});
    ctx.light({at:[67.2,1.2,60.6],color:0xffa050,intensity:16,reach:6,flicker:.5,halo:0});
    // A draught from the way out: every flame lies over to the west.
    play=createVigil(ctx,places(ctx),{lean:[-.46,.08],size:.27,water:{x:bell[0],y:bell[1],r:31,level:W+.012}});
    for(const [x,y,v,z=1.3] of [[60,70,42],[75.4,70,34],[50.6,55,18],[69.6,53,18],[62,42.6,22],[64.6,80,16]])ctx.light({at:[x,y,z],color:0xffa050,intensity:v,reach:14,flicker:.5,halo:0});
    // What the water has built: the pans, the brook over them, the wall under the west stair, and a line round every shore.
    sinter=createSinter(ctx,{level:W,keep:(x,y)=>Math.hypot(x-60,y-58)<10?0:1,
      runs:[[[88.6,42.4,2.6],[84.4,42.8,2.6],[81,46,2.2],[81.2,51,2.4],[83,56.6,2.6],[88,56,2.6],[90,52,2.4],[90.4,47,2.4],[86,47.6,2.6],[86,52,2.4]],[[84,60,1.2],[88.4,61,2.4]],[[104.8,24,3.4],[105,29,2.6],[102.6,33.6,1.8],[99.6,36.6,1.8],[95.6,39.8,2.8]],[[24.6,60.4,2.4],[28,59.2,3.6],[33,58.4,3.2]],[[34,74.4,1.8],[38.8,69.4,2.4]],[[43.4,23,1.4],[44.6,28,1.9],[46.4,34,2.6]],[[71,21.6,1.4],[72.2,27,1.9],[73.6,33.6,2.6]],[[88.8,82.6,1],[93.4,84.6,1.8],[98,87,1.2],[103,89.4,1.6]]]});
    ctx.light({at:[92,41,5.6],color:0x9fc4e6,intensity:26,reach:15,flicker:0,halo:0});ctx.light({at:[84.6,51,4.2],color:0x9fc4e6,intensity:13,reach:12,flicker:0,halo:0});
    // Day comes in twice: through the old hole over the ledge, and through the crack the water uses.
    createSkylight(ctx,{at:'skylight'});createSkylight(ctx,{at:'skylight-2',color:0xdfeaff,bounce:1.5,motes:70});
  },
  update(ctx,b,dt){play?.(dt);if(sinter?.())sinter=null;},
  dispose(){play=sinter=null;},
};
