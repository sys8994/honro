import {roseMist} from './palettes.mjs';

// 23장. The quay at sundown, fog coming up off the water, and on the bar something asleep.
let birds=[],perched=[];
const telling=app=>app?.dialogue?.lines?.[app.dialogue.index]?.[2]?.rowId?.startsWith?.('23.events.cranes');
const roost=[[86,90.6,.2],[88.2,89.2,1.1],[83.4,89.2,2.0]];
export default {
  profile:'act3-03',
  land:()=>import('./lands/03.mjs').then(m=>({...m.default,bare:1,
    // What the quay looks out on is a river with a far side, not a basin.
    broad:{level:0,line:[[-132,132,30,.1],[-70,112,34,.1],[-26,100,34,.1],[8,103,36.5,.1],[48,112,31,.1],[92,116,33,.1],[136,105,34.5,.1],[176,98,31,.1],[226,112,27,.1],[272,134,25,.1]],
      // The far landing: a few roofs under straw, nets, and lamps that lie long on the water.
      steads:[[22,149,8,1.0],[35,151,9,1.1],[49,152,8,1.3],[41,164,9,3.2],[27,162,7,2.8]],
      hamlet:{rows:[['two-straw',20,149,2.9],['low-straw',27.4,147.4,3.3],['two-porter',36.5,151.4,3.14],['low-hut-b',43.6,149,2.8],['low-row',50.4,152.6,3.5],['two-round',41.4,164,3.1],['low-straw',33.6,163.4,3.0],['low-hut',26,162.4,3.4],['two-straw',48.2,163.6,2.7],
        ['zelkova',14.4,150.6,1],['net-rack',30.6,146.2,3.2],['willow-old',55.6,148.6,2],['ferry',33,140.4,.5,{float:0}],['marsh-boat',24.4,139.6,1.9,{float:0}],['marsh-boat',46,139.4,1.2,{float:0}]],
        lamps:[[20.6,146.2,2.3],[28.2,145.2,2.1],[33.4,148.6,2.6],[39.6,148.8,5.4],[44.2,147.2,2.2],[51.2,150.2,2.3],[41.2,161,5.6],[34,141.8,1.9],[26.4,160,2.2]]}}})),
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
