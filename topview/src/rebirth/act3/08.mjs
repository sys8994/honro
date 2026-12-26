import {bigFire} from './palettes.mjs';
import {createFalling,createFires} from './burning.mjs';
import {createPuddles} from './puddles.mjs';

// 28장. Every fire here is one the chapter's rules know: where it burns, it burns
// feet too, and it goes out when the water or the shut doors have reached it.
let ash,fires,wet;
const till=(name,extra)=>c=>c.follow(name+(extra??''),!c.flag(name)&&(!extra||c.flag(extra)),3);
export default {
  profile:'act3-08',land:()=>import('./lands/08.mjs').then(m=>m.default),palette:[{...bigFire}],
  traits:{rock:{from:'granite',moss:.1},ring:true,woods:false,cover:true,leaves:false,sun:false,lamp:{power:2.6,reach:2},water:{open:.4}},
  dress(ctx){
    const H=10.6,row=[];
    // The hall and its roof: this one nobody puts out.
    for(const [x,y,z,s] of [[58,22,H+6.6,2.4],[66,21,H+8.4,3.0],[74,22.6,H+6.4,2.3],[61,27.6,H+2.6,1.3],[71.4,27.6,H+2.4,1.4]])row.push({at:[x,y,z],size:s,...(s>2&&{smoke:[7,15,.8]})});
    const ring=(x,y,z,on,n=5,r=2.1)=>{for(let i=0;i<n;i++){const a=i/n*6.28+x,q=i?r*(.55+.45*ctx.rng(i,x|0)):0;row.push({at:[x+Math.cos(a)*q,y+Math.sin(a)*q*.8,z],size:i?.62+.4*ctx.rng(i,y|0):1.25,on,embers:i<2,...(!i&&{smoke:[4,8,.5]})});}};
    ring(66,67.6,6,till('water'));ring(66,83,5.4,till('water'));ring(50,53,7,till('screen'));ring(82,53,7,till('screen'));ring(66,45,7,till('water'),4,1.8);
    ring(42.6,78.4,5.4,till('screen','late'));ring(90,79,5.4,till('screen','late'));
    // Roofs of the galleries.
    for(const [x,y,z,f] of [[52,65,11.4,'screen'],[80,65,11.4,'water'],[39.6,43,11.6,'screen'],[92.6,41,11.6,'water'],[23,56,10.6,'screen']])row.push({at:[x,y,z],size:1.35,smoke:[4,9,.6],on:till(f)});
    fires=createFires(ctx,row);
    ash=createFalling(ctx,{count:1100,color:0x9a8f88,fall:.55,drift:[.25,.55],size:.034});
    wet=createPuddles(ctx,[[106,58,8,1.6],[104,66,5.2,1.5],[98,76,5.3,1.6,2,.2],[90,80,5.4,1.8],[82,79,5.4,1.7,1.9],[74,82,5.4,2],[66,83,5.4,2.4],[66,72,5.5,1.7,1.4,1.5],[66,67.6,6,1.8],[66,58,7,1.8],[66,49,7,2],[66,45,7,1.6]]);
    wet.material.opacity=0;
  },
  update(ctx){ash?.update();fires?.update();if(wet){const w=ctx.follow('flood',ctx.flag('water'),4);wet.visible=w>.01;wet.material.opacity=w;}},
  dispose(){ash=fires=wet=null;},
};
