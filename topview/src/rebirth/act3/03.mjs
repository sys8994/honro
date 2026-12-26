import {riverMist} from './palettes.mjs';

// 23장. The quay at night, fog on the water, and on the bar something asleep.
let birds=[];
const roost=[[86,90.6,.2],[88.2,89.2,1.1],[83.4,89.2,2.0]];
export default {
  profile:'act3-03',
  land:()=>import('./lands/03.mjs').then(m=>m.default),
  palette:[{...riverMist}],
  traits:{rock:{from:'granite',moss:.35},ring:true,woods:true,cover:true,leaves:true,sun:false,lamp:{power:2.6,reach:1.8},water:{shallow:[.020,.036,.040],deep:[.005,.012,.016],open:.42}},
  async dress(ctx){
    birds=[];
    for(const [x,y,late] of roost){const p=await ctx.loadProp('places/crane-fly.glb').catch(()=>null);if(!p)return;const o=p.clone?.()??p;ctx.group.add(o);o.visible=false;birds.push({o,x,y,late,wings:['wingL','wingR'].map(n=>o.getObjectByName(n))});}
  },
  update(ctx){
    const on=ctx.flag('flown');
    birds.forEach((b,i)=>{
      if(!on){b.start=undefined;b.o.visible=false;return;}
      b.start??=ctx.time+b.late;const t=ctx.time-b.start;b.o.visible=t<16;if(t>=16)return;
      const u=Math.max(0,t),run=u*u*.55+(u>3?(u-3)*2:0),turn=-.55-.02*i;
      b.o.position.set(b.x+Math.cos(turn+Math.PI)*run,.8+Math.min(26,u*u*.42),b.y+Math.sin(turn+Math.PI)*-run*.55+run*.18);
      b.o.rotation.y=-Math.PI/2;const beat=Math.sin(u*5.2+i)*(.75-.3*Math.min(1,u/8));if(b.wings[0])b.wings[0].rotation.z=beat;if(b.wings[1])b.wings[1].rotation.z=-beat;
    });
  },
};
