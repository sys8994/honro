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
    // Fire sits on what is burning: `up` is how high that lies in its middle.
    const ring=(x,y,z,on,n=5,r=1.7,up=.7)=>{for(let i=0;i<n;i++){const a=i/n*6.28+x,q=i?r*(.55+.45*ctx.rng(i,x|0)):0;row.push({at:[x+Math.cos(a)*q,y+Math.sin(a)*q*.8,z+up*Math.max(0,1-q/r)],size:i?.62+.4*ctx.rng(i,y|0):1.25,on,embers:i<2,...(!i&&{smoke:[4,8,.5]})});}};
    ring(64.6,68,5.44,till('water'));ring(65,83.3,5.4,till('water'));ring(49.7,51.9,7,till('screen'));ring(82.4,51.9,7,till('screen'));ring(64.8,44.8,7,till('water'),4,1.4);
    ring(42.3,77.2,5.4,till('screen','late'));ring(90.2,80,5.4,till('screen','late'),4,1.5,.4);
    // Roofs, and what is left of the rooms and the gate that had one.
    for(const [x,y,z,f,s=1.35] of [[53,71.6,5.6,'screen',1.5],[85.2,75,11.9,'water'],[41.8,39.6,7.7,'screen',1.1],[41.6,46.8,7.5,'screen',.9],[78.2,44.9,7.6,'water',.8],[91.4,43.6,7.2,'water',1.4],[21.4,54.6,10.9,'screen'],[62.4,59.7,7.2,'water',.9]])row.push({at:[x,y,z],size:s,smoke:[4,9,.6],on:till(f)});
    // The burning side of the ginkgo. The paper store goes on burning, and the hole before it smoulders.
    row.push({at:[36.1,67.5,8.3],size:.8,smoke:[2.4,8,.5],on:till('screen')},{at:[35.4,67.7,11.6],size:.5,on:till('screen')},{at:[31.6,18.6,14.4],size:1.7,smoke:[5,11,.7]},{at:[37.4,19,14.6],size:1.1},{at:[37.8,29,5.8],size:.42,smoke:[2,5,.5]},{at:[34.6,30.6,5.8],size:.3});
    // The ground under each is burnt black, and stays so.
    const black=[];for(const [x,y,z,r=2.6] of [[65,83.3,5.4,2.9],[64.6,68,5.4,2.4],[49.8,52,7,3],[82.3,52,7],[64.9,44.8,7,2.4],[41.8,39.4,7.34,2.6],[41.6,46.8,7.34,2.4],[78.4,44.8,7,2.5],[53,71.6,5.4,3.2]])black.push([x,y,z,r,1.25,x],[x+.5,y-.3,z+.01,r*.72,1.3,x+1],[x-.3,y+.2,z+.02,r*.46,1.2,x+2]);
    const soot=createPuddles(ctx,black);soot.name='soot';soot.renderOrder=2;Object.assign(soot.material,{roughness:1,metalness:0,envMapIntensity:0,opacity:.62});soot.material.color.set(0x080605);
    fires=createFires(ctx,row);
    ash=createFalling(ctx,{count:1100,color:0x9a8f88,fall:.55,drift:[.25,.55],size:.034});
    wet=createPuddles(ctx,[[108.6,58.8,6.88,.5,1.4,-.6],[106.2,61,6.1,.45,1.4,-1],[104.9,64.6,5.32,.55,1.5,1.4],[105.4,67.4,5.02,.8,1.6,1.5],[104.4,70.4,4.93,1.1,1.8,1.4],[100,73.8,4.87,1.2,2.4,-.6],[95,77.6,4.86,1.2,2.6,-.6],[88,80.6,4.85,1.3,2.8,-.3],[80,82.4,4.85,1.4,3,-.3],[74.4,84.6,4.83,1.5,2.2,-.4],[72.2,90,4.81,1.2,2.4,1.55],[66,83,5.4,2.4],[66,72,5.4,1.7,1.4,1.5],[66,68,5.4,1.7],[66,56,7,1.8],[66,49,7,2],[66,45,7,1.6]]);
    wet.material.opacity=0;
  },
  update(ctx){ash?.update();fires?.update();if(wet){const w=ctx.follow('flood',ctx.flag('water'),4);wet.visible=w>.01;wet.material.opacity=w;}},
  dispose(){ash=fires=wet=null;},
};
