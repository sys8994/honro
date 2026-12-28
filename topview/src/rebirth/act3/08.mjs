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
    for(const [x,y,z,s] of [[58.6,25,H+6.2,2.3],[66.4,25.4,H+6.4,2.9],[74,25,H+6.1,2.2],[57,22,H+6.8,1.5],[76.6,21.4,H+6.6,1.4]])row.push({at:[x,y,z],size:s,...(s>2&&{smoke:[6,14,.6]})});
    const ring=(x,y,z,on,n=5,r=2.1)=>{for(let i=0;i<n;i++){const a=i/n*6.28+x,q=i?r*(.55+.45*ctx.rng(i,x|0)):0;row.push({at:[x+Math.cos(a)*q,y+Math.sin(a)*q*.8,z],size:i?.62+.4*ctx.rng(i,y|0):1.25,on,embers:i<2,...(!i&&{smoke:[4,8,.5]})});}};
    ring(66,67.8,5.44,till('water'));ring(66,83,5.4,till('water'));ring(50,53,7,till('screen'));ring(82,53,7,till('screen'));ring(66,45,7,till('water'),4,1.8);
    ring(42.6,78.4,5.4,till('screen','late'));ring(90,79,5.4,till('screen','late'));
    // Roofs, and what is left of the rooms and the gate that had one.
    for(const [x,y,z,f,s=1.35] of [[53,71.6,5.6,'screen',1.5],[78,71,11.2,'water'],[39.8,45,11.4,'screen'],[91.4,43.6,7.2,'water',1.4],[23,56,10.9,'screen'],[62.4,59.7,7.2,'water',.9]])row.push({at:[x,y,z],size:s,smoke:[4,9,.6],on:till(f)});
    // The burning side of the ginkgo. The paper store goes on burning, and the hole before it smoulders.
    row.push({at:[36.1,67.5,8.3],size:.8,smoke:[2.4,8,.5],on:till('screen')},{at:[35.4,67.7,11.6],size:.5,on:till('screen')},{at:[31.6,18.6,14.4],size:1.7,smoke:[5,11,.7]},{at:[37.4,19,14.6],size:1.1},{at:[37.8,29,5.8],size:.42,smoke:[2,5,.5]},{at:[34.6,30.6,5.8],size:.3});
    fires=createFires(ctx,row);
    ash=createFalling(ctx,{count:1100,color:0x9a8f88,fall:.55,drift:[.25,.55],size:.034});
    wet=createPuddles(ctx,[[108.6,58.8,6.88,.5,1.4,-.6],[106.2,61,6.1,.45,1.4,-1],[104.9,64.6,5.32,.55,1.5,1.4],[105.4,67.4,5.02,.8,1.6,1.5],[104.4,70.4,4.93,1.1,1.8,1.4],[100,73.8,4.87,1.2,2.4,-.6],[95,77.6,4.86,1.2,2.6,-.6],[88,80.6,4.85,1.3,2.8,-.3],[80,82.4,4.85,1.4,3,-.3],[74.4,84.6,4.83,1.5,2.2,-.4],[72.2,90,4.81,1.2,2.4,1.55],[66,83,5.4,2.4],[66,72,5.4,1.7,1.4,1.5],[66,68,5.4,1.7],[66,56,7,1.8],[66,49,7,2],[66,45,7,1.6]]);
    wet.material.opacity=0;
  },
  update(ctx){ash?.update();fires?.update();if(wet){const w=ctx.follow('flood',ctx.flag('water'),4);wet.visible=w>.01;wet.material.opacity=w;}},
  dispose(){ash=fires=wet=null;},
};
