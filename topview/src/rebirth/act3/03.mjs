import {roseMist} from './palettes.mjs';

// 23장. The quay at sundown, fog coming up off the water, and on the bar something asleep.
let birds=[],perched=[];
const telling=app=>app?.dialogue?.lines?.[app.dialogue.index]?.[2]?.rowId?.startsWith?.('23.events.cranes');
const roost=[[86,90.6,.2],[88.2,89.2,1.1],[83.4,89.2,2.0]];
export default {
  profile:'act3-03',
  land:()=>import('./lands/03.mjs').then(m=>({...m.default,bare:1,
    // What the quay looks out on is a river with a far side, not a basin.
    broad:{level:0,line:[[-132,132,30,.1],[-70,112,34,.1],[-26,100,34,.1],[8,103,36.5,.1],[48,112,31,.1],[92,116,33,.1],[136,105,34.5,.1],[176,98,31,.1],[226,112,27,.1],[272,134,25,.1]]}})),
  palette:[{...roseMist}],
  traits:{moving:['bar-crane-a','bar-crane-b','bar-crane-c'],rock:{from:'granite',moss:.35},ring:true,woods:true,cover:true,leaves:true,sun:false,lamp:{power:2.2,reach:1.8},water:{shallow:[.040,.044,.044],deep:[.010,.016,.020],open:.42}},
  async dress(ctx){
    birds=[];perched=['bar-crane-a','bar-crane-b','bar-crane-c'].map(id=>ctx.moving(id));
    for(const [x,y,late] of roost){const p=await ctx.loadProp('places/crane-fly.glb').catch(()=>null);if(!p)return;const o=p.clone?.()??p;ctx.group.add(o);o.visible=false;birds.push({o,x,y,late,wings:['wingL','wingR'].map(n=>o.getObjectByName(n))});}
  },
  update(ctx){
    // They sleep through the first words, and go on the last. A field entered later finds the bar empty.
    const flown=ctx.flag('flown'),told=telling(ctx.app),asleep=!flown||told&&ctx.app.dialogue.index<2&&birds[0]?.start===undefined;
    for(const o of perched)if(o)o.visible=asleep;
    birds.forEach((b,i)=>{
      if(!flown){b.start=undefined;b.heard=false;b.o.visible=false;return;}
      b.heard||=told;if(asleep||!b.heard){b.o.visible=false;return;}
      b.start??=ctx.time+b.late;const t=ctx.time-b.start;b.o.visible=t<18;if(t>=18)return;
      const u=Math.max(0,t),run=u*1.1+u*u*.24,turn=-.55-.02*i;
      b.o.position.set(b.x+Math.cos(turn+Math.PI)*run,1.85+Math.min(26,u*u*.24),b.y+Math.sin(turn+Math.PI)*-run*.55+run*.18);
      b.o.rotation.y=-Math.PI/2;const beat=Math.sin(u*5.2+i)*(.75-.3*Math.min(1,u/8));if(b.wings[0])b.wings[0].rotation.z=beat;if(b.wings[1])b.wings[1].rotation.z=-beat;
    });
  },
  dispose(){birds=[];perched=[];},
};
