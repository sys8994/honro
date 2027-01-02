// 1막 10장 · 소단 — 놓지 못한 밤. The same water some hours later, seen from the hill in
// the west. What stood about in it has drawn close round the tree. She sits at its foot
// with every cord in the village round her fingers; the post that keeps them taut stands
// on the far bank, and what comes for her does not come out of her net at all.
// Round the yard lies what the tree has made in all its years: roots that have come up out of the hill far from its foot,
// hollows people have worn under them with what they brought, water that goes under the bank and comes out again below it,
// the fields and the upper houses that live from that water, and a back of bare rock from which one sees where the road goes.
import * as eco from '../ecology.mjs';
import {at,dryFall,everywhere,foe as someone,wait,wet,yard} from './yard.mjs';
import {clamp,curve,fbm,hash,lerp,nearest,smooth,within} from '../land.mjs';
import {blockwork} from '../../../../topview/editable/cte/landform/landform.mjs';
import {pineKind} from '../wood.mjs';
import {corestones,dome,erode,shelter} from '../../../../topview/editable/cte/landform/relief.mjs';
import {bankFacing} from '../fields.mjs';
import {ACTORS as EARLIER,ANCHORS as THERE,SPOTS} from './09.mjs';

const foe=(kind,role,x,y,look,more)=>someone(12,kind,role,x,y,look,more),lead={level:13,elite:true};
const HER=[56.6,43.4];
export const ANCHORS={start:[17.0,40.8],'p-archer':[17.4,40.2],'p-mage':[15.4,41.6],'p-knight':[17.8,42.0],
  boss:HER,ritual:'boss','receiver-west':[27.0,33.8],receiverWest:'receiver-west','receiver-east':[79.8,33.0],receiverEast:'receiver-east',
  'sodan-binding':[81.4,46.4],altar:'sodan-binding',westHall:[31.8,51.6],eastHall:[90.6,46.6],outerEast:[106.4,54.6],
  withdrawal:[95.8,48.8],'withdrawal-block':[88.4,46.4],exit:[114.4,57.6],shore:[52.8,60.2],north:[58,21.2],hollow:[57.3,33.1],view:[102.6,34.8],
  'marker-0':[36.8,57.8],'marker-1':'westHall','marker-2':'shore','marker-3':[77.4,54.2],'marker-4':'eastHall','marker-5':'outerEast','marker-6':'exit',
  'trace-hollow':[56.3,33.4],'trace-view':[103.4,34.4],
  'supply-lamp-west':[29.7,35.0],'supply-lamp-east':[78.2,35.2],'supply-well-yard':[37.9,73.6]};
export const FOES={
  // On the way down from the hill, between it and the water.
  'foe-0':foe('mourner','E1',30.2,47.8,[24,40]),'foe-0-cluster':foe('mourner','E1',33.6,53.6,[26,42]),'eco-west-hall-approach':foe('mourner','E1',36.0,58.6,[28,46]),'foe-1':foe('ghost','E1',27.4,44.4,[20,40]),
  'eco-west-steps-hound-a':foe('hound','E1',31.0,42.0,[24,38]),'eco-west-steps-hound-b':foe('hound','E1',28.6,49.6,[23,40]),
  'foe-1-cluster':foe('ghost','E1',60.8,44.8,HER),
  // Round the post on the far bank.
  'foe-2':foe('human','E2',79.4,49.0,HER,lead),'foe-2-cluster':foe('lantern','E2',82.8,47.9,HER),'foe-3':foe('lantern','E2',82.2,42.6,HER),'eco-altar-flank':foe('lantern','E2',78.8,42.4,HER),'foe-3-cluster':foe('crow','E2',80.0,37.4,HER,{altitudeAt:'receiver-east',airOffset:6.4}),
  'eco-post-warden':foe('warden','E2',84.8,44.4,HER),'eco-post-crow':foe('crow','E2',84.6,38.6,HER,{altitudeAt:'receiver-east',airOffset:7.4}),
  // In the pass and beyond it, already on their way in.
  'foe-4':foe('mourner','E3',92.4,46.8,[84,46]),'foe-4-cluster':foe('mourner','E3',96.6,48.0,[86,46],lead),'foe-5':foe('human','E3',98.8,50.8,[90,47]),'foe-5-cluster':foe('human','E3',94.4,51.0,[88,47]),'eco-outer-east-threshold':foe('human','E3',104.2,54.2,[95,48]),
  'eco-pass-boar':foe('boar','E3',101.4,52.6,[92,47]),
  // On the south bank.
  'foe-6':foe('hound','E4',70.2,60.0,HER),'foe-6-cluster':foe('hound','E4',74.6,58.0,HER),'eco-withdrawal-rear-hound':foe('hound','E4',66.4,61.6,HER),'foe-7':foe('lantern','E4',61.6,61.2,HER),'foe-7-cluster':foe('ghost','E4',58.0,60.6,HER),'eco-south-rim-mourner':foe('mourner','E4',49.8,64.0,HER),
  // Those from the first night. They have come up to the root.
  ...Object.fromEntries([[48.4,42.6],[50.2,48.2],[54.0,51.0],[59.6,51.0],[63.6,48.0],[65.2,42.6],[63.6,34.8],[48.8,35.0]].map(([x,y],i)=>['eco-ring-still-'+i,foe('ghost','E5',x,y,HER)])),
};
export const WAVES={
  ...Object.fromEntries([[29.2,37.6],[31.0,39.8],[28.2,41.6],[32.2,43.6]].map(([x,y],i)=>['finale-west/'+i,foe('hound','R1',x,y,HER)])),
  ...Object.fromEntries([[79.0,25.0],[82.0,26.6],[76.2,24.0],[84.4,28.4],[78.0,28.2],[81.4,23.6]].map(([x,y],i)=>['finale-east/'+i,foe(i>3?'bat':'crow','R4',x,y,HER,{altitudeAt:'receiver-east',airOffset:6+i%3*.8})])),
  ...Object.fromEntries([[58.6,61.4],[61.8,61.8],[55.4,61.6],[65.0,61.6],[68.6,60.6],[52.0,62.4]].map(([x,y],i)=>['finale-lower/'+i,foe(i>2?'boar':'hound','R3',x,y,HER)])),
  ...Object.fromEntries([[52.0,14.0],[56.0,12.8],[60.2,13.2],[64.2,14.6]].map(([x,y],i)=>['finale-high/'+i,foe('crow','R2',x,y,HER,{altitudeAt:'north',airOffset:7+i%2*.9})])),
  'finale-tail/0':foe('hound','R5',89.6,45.4,[80,46]),'finale-tail/1':foe('hound','R5',90.4,48.0,[80,46]),'finale-tail/2':foe('boar','R5',92.6,46.6,[80,46]),
  'sodan-hounds':{kind:'site',role:'legacy-display',site:[58,21.2]},
};
export const ACTORS=[FOES,WAVES];
const each=(ids,row)=>Object.fromEntries(ids.map(id=>[id,row]));
const BEHAVIORS={
  ...each(['foe-0','foe-0-cluster','eco-west-hall-approach','foe-1','eco-west-steps-hound-a','eco-west-steps-hound-b'],wait('westHall',15.5)),
  ...each(['foe-2','foe-2-cluster','foe-3','eco-altar-flank','foe-3-cluster','eco-post-warden','eco-post-crow'],wait('sodan-binding',13)),
  ...each(['foe-4','foe-4-cluster','foe-5','foe-5-cluster','eco-outer-east-threshold','eco-pass-boar'],wait('withdrawal',11)),
  ...each(['foe-6','foe-6-cluster','eco-withdrawal-rear-hound','foe-7','foe-7-cluster','eco-south-rim-mourner'],wait('shore',14)),
};
for(const id of Object.keys(FOES).filter(k=>k.startsWith('eco-ring-still-'))){ANCHORS[id]=FOES[id].site;BEHAVIORS[id]=wait(id,3.2,id);}


// Off the road. None of it is drawn as one: [x, y, z, half width].
const paths={
  // North over the shoulder: rock, a spring, and the crown at the height of one's eyes.
  shoulder:[[17.4,39.6,17.6,1.0],[18.0,34.6,17.9,.9],[18.4,29.4,18.9,.9],[17.2,25.8,20.2,.9],[13.8,22.8,21.6,.9],[12.9,19.0,22.8,1.0],[14.2,15.6,23.6,1.3],[18.6,12.6,23.3,1.0],[22.8,14.0,21.2,.9],[26.0,17.6,18.9,.9],[27.6,22.0,16.7,.9],[29.4,26.0,15.3,1.0]],
  // South along the same shoulder and down between the roots.
  roots:[[11.6,42.2,19.0,1.1],[7.4,46.6,19.5,1.0],[6.8,52.4,18.8,1.0],[9.2,58.0,17.2,1.0],[13.0,63.0,15.5,1.0],[16.6,68.2,13.8,1.1],[20.0,73.6,12.0,1.0],[22.6,79.4,9.9,1.0],[23.6,87.8,7.6,1.1]],
  hollows:[[9.2,58.0,17.2,.9],[6.6,63.6,14.9,1.2],[7.2,70.0,12.9,1.2],[11.8,75.6,11.3,1.2],[17.0,79.0,10.2,.9],[22.6,81.4,9.3,.9]],
  // Up from the water between two of them, to where the third stands open.
  between:[[37.4,58.8,12.6,1.0],[34.4,62.0,13.2,.9],[28.4,62.2,14.2,1.0],[22.0,64.2,14.4,1.0],[17.2,67.0,14.0,1.0]],
  // Through the upper houses, and the lane below them.
  lane:[[27.4,87.4,7.6,1.1],[32.4,91.4,7.1,1.1],[39.2,93.6,7.0,1.3],[46.4,92.0,7.5,1.1],[53.0,93.8,7.1,1.3],[60.0,91.8,7.5,1.2],[66.4,88.0,8.0,1.1],[73.0,89.6,7.0,1.0],[79.4,92.6,5.9,1.0],[88.0,95.4,4.9,1.1],[97.0,98.2,4.5,1.1]],
  low:[[32.4,91.4,7.1,1.0],[35.6,97.4,5.9,1.0],[42.0,102.4,5.2,1.1],[51.6,103.2,5.1,1.1],[61.0,101.6,5.1,1.1],[69.2,97.0,5.8,1.0],[73.0,89.6,7.0,1.0]],
  // Down through the one break in the bank, to the field nobody has cut.
  stile:[[53.0,103.2,5.1,1.0],[54.0,105.4,4.5,.9],[55.0,107.4,4.0,1.0]],
  gap:[[46.4,92.0,7.5,1.0],[46.0,86.4,8.6,.9],[42.6,80.6,9.9,1.0],[41.6,77.0,10.9,1.0]],
  // From the water's edge over the bank, along a root, and down.
  rib:[[65.6,61.2,12.45,1.0],[66.6,67.0,13.2,1.0],[67.2,73.2,11.9,.9],[66.8,80.4,9.8,.9],[66.4,88.0,8.0,1.1]],
  brook:[[72.8,59.0,12.6,1.0],[69.6,62.6,12.9,1.0],[68.2,66.8,13.0,1.0],[69.0,71.0,12.4,1.0],[72.4,73.0,11.6,1.0],[76.2,76.0,10.4,.9],[78.4,81.6,8.6,.9],[82.0,87.6,6.8,.9],[88.0,95.4,4.9,1.1]],
  // Round the fields.
  fields:[[106.4,54.8,10.6,1.2],[105.0,61.0,9.6,1.0],[105.2,66.6,8.5,1.0],[110.6,71.8,7.0,1.0],[114.6,78.4,5.6,1.0],[115.2,86.0,4.7,1.1],[112.4,92.6,4.4,1.1],[107.4,103.6,4.4,1.0],[99.0,103.6,4.4,1.0],[97.0,98.2,4.5,1.1]],
  dyke:[[105.2,66.6,8.5,.9],[99.0,66.8,9.2,.9],[92.6,71.2,9.3,1.0],[86.0,73.8,9.5,.9],[79.8,72.4,11.1,.9],[73.6,69.0,12.3,1.0]],
  // Behind the gate rock, over the bald back.
  back:[[102.6,34.6,19.4,1.2],[103.8,29.0,20.0,1.0],[104.2,23.0,21.2,1.1],[102.0,17.4,22.2,1.4],[96.8,14.6,21.3,1.1],[91.0,16.8,19.3,.9],[86.2,20.6,17.2,.9],[82.8,25.6,15.2,.9],[80.0,31.2,13.95,1.1]],
  // Below it, where the cold comes out.
  breath:[[114.4,57.0,9.4,1.2],[116.2,50.4,8.9,1.0],[115.2,43.6,10.0,1.0],[112.4,37.6,11.8,1.0],[113.0,31.6,12.6,1.4],[114.2,24.8,13.0,1.0],[112.4,18.2,15.2,.9],[108.4,13.6,18.4,.9],[102.0,17.4,22.2,1.0]],
  // Under the cliffs.
  brow:[[50.6,21.6,12.8,1.0],[50.4,17.4,13.7,.9],[54.4,14.6,14.1,1.2],[60.2,14.2,14.2,1.3],[65.6,15.6,14.0,1.0],[68.4,20.0,13.3,.9],[69.4,23.4,13.0,1.0]],
};
// Where a root runs under the turf, and how high it has lifted it: [x, y, height, half width].
const SWELLS=[
  [[46.4,63.0,.7,.9],[43.8,63.9,1.8,1.3],[39.8,64.5,1.7,1.4],[35.8,64.8,1.7,1.2],[31.0,65.8,1.8,1.2],[25.6,68.8,1.9,1.2],[20.8,68.8,1.5,1.1],[16.0,72.0,1.2,.9],[12.4,71.8,.6,.7]],
  [[34.6,60.0,.6,.8],[32.4,59.0,1.8,1.2],[29.6,58.1,2.0,1.4],[26.8,57.2,2.0,1.3],[23.8,57.8,1.8,1.1],[18.6,59.6,1.6,1.2],[13.2,58.2,1.9,1.2],[9.4,62.0,1.6,1.0],[3.4,62.4,1.0,.8],[-3,65,.4,.7]],
  [[56.0,65.8,.7,1.0],[54.6,71.4,1.6,1.2],[51.2,76.8,1.9,1.2],[50.4,82.6,1.4,1.0],[53.6,86.4,.6,.8]],
  [[62.6,64.4,.7,1.0],[63.4,70.6,1.7,1.2],[61.4,77.0,2.0,1.2],[62.4,81.6,1.2,1.0]],
  [[70.4,64.0,.7,.9],[69.6,69.0,1.5,1.1],[70.6,75.4,1.9,1.2],[73.4,81.2,1.8,1.1],[75.6,86.0,1.3,1.0],[80.6,90.2,1.1,.9],[86.0,91.8,.6,.8]],
  [[81.8,58.2,.7,1.0],[84.8,63.0,1.7,1.2],[84.0,68.6,1.9,1.2],[80.6,75.4,1.4,1.0],[83.0,80.2,.7,.8]],
  [[36.0,72.6,.6,.9],[30.0,77.6,1.4,1.1],[23.8,83.6,.8,.9],[19.4,91.6,1.3,1.1],[21.6,98.4,1.6,1.1],[16.0,103.6,1.0,.9]],
  [[40.6,64.8,1.7,1.1],[42.4,65.9,1.5,.7]],[[28.8,58.2,1.9,1.0],[30.9,60.3,1.6,.9]],
  [[81.0,90.4,1.0,.9],[80.8,94.8,1.0,.9],[79.2,98.6,1.1,.8],[80.0,101.4,.5,.6]],
  [[80.6,95.8,.9,.8],[77.0,97.4,1.2,1.1],[73.4,98.8,1.2,1.1],[70.0,99.4,.8,.8]],
  [[19.4,91.6,1.3,1.1],[12.0,93.4,1.4,1.0],[6.4,98.6,1.2,1.0],[1,99,.6,.8]],
  [[86.6,60.6,.6,.9],[93.0,60.8,1.5,1.1],[99.6,58.2,1.0,1.0]],
  [[110.4,60.8,.6,.8],[113.4,66.6,1.5,1.1],[117.6,72.4,1.7,1.1],[118.6,82.0,1.3,1.0],[122,90,.8,.9]],
  [[23.0,41.6,.5,.8],[19.8,46.6,1.3,1.1],[16.6,47.4,1.5,1.1],[11.6,46.2,1.0,.9],[8.8,49.6,.5,.8]],
];
// The water goes under the bank and comes out here; what the sills hold: [x, y, level, half width, reach of the banks].
const BROOK=[[75.4,68.6,11.45,1.5,1.8],[76.2,70.8,11.45,1.2,1.7],[76.8,72.0,11.45,.7,1.6],[77.8,73.8,9.95,.7,1.6],[79.4,76.2,9.95,.8,1.7],[80.6,77.2,9.95,.6,1.6],[82.2,78.4,8.55,.7,1.7],[84.6,79.6,8.55,.9,1.8],[86.2,80.8,8.55,.6,1.6],[87.05,82.6,7.05,.7,1.7],[88.8,85.0,7.05,.9,1.8],[89.8,86.4,7.05,.6,1.6],[91.6,87.8,5.55,.8,1.8],[94.2,89.4,5.55,1.0,1.8],[96.0,90.4,5.55,.6,1.6],[98.0,91.8,4.3,1.0,2.2],[101,93.6,4.1,1.2,2.4]];
const TARN={at:[104.4,97.4],r:[6.8,4.6],level:3.8};
// Fields that follow the hill, each with its own water in it.
const along=(t,s)=>[92.6+t*.77-s*.64,70.6+t*.64+s*.77],plot=(level,t0,t1,s0,s1,bow)=>({level,poly:[[t0,s0],[t0+bow*.7,s0*.5],[t0+bow,(s0+s1)/2],[t0+bow*.6,s1*.6],[t0,s1],[t1,s1-.8],[t1+bow*.7,s1*.5],[t1+bow*1.1,(s0+s1)/2],[t1+bow*.6,s0*.6],[t1-.4,s0+1]].map(([t,s])=>along(t,s))});
const FIELDS=[plot(8.3,1.4,5.6,-6.0,5.6,.9),plot(7.3,7.8,12.0,-7.6,4.8,1.3),plot(6.3,14.2,18.2,-8.4,5.6,1.1),plot(5.35,20.3,23.5,-4.6,5.0,.8)];
// The stones that hold one field over the next.
const STEPS=[[6.7,-6.6,5.6],[13.1,-8,5.6],[19.3,-7,5.6]].map(([t,s0,s1])=>[0,.25,.5,.75,1].map(k=>along(t+1.1*Math.sin(Math.PI*k),lerp(s0,s1,k))));
// Banks of the houses: behind the lower ones, and under the whole of them where the hill ends in one long field.
const BACK=[[42.4,96.0],[45.2,94.7],[48.6,94.5],[51.8,95.6]],EDGE=[[33.4,104.4],[37.6,105.2],[43.0,104.9],[49.0,105.4],[55.0,105.2],[60.6,104.2],[65.4,102.6],[70.2,100.9],[74.6,100.2]];
// Three who lie above the tarn: [x, y, half width, height]. The bank behind them keeps the wind off.
const GRAVES=[[80.0,102.6,2.4,1.0],[85.0,101.8,2.8,1.3],[89.4,103.9,1.9,.75]],ARM={at:[84.6,102.8],r:[8.0,5.0]};
// How the water went back to the tarn while the mill still turned, and what keeps the tarn from the low ground south of it.
const TAIL=[[83.9,87.2],[86.4,90.0],[89.6,92.2],[93.4,94.0],[97.2,95.6],[99.4,96.8]],DAM=[[96.6,105.2],[101,105.9],[106.6,105.7],[111.4,104.4],[114.2,101.4]];
const SEEP={at:[105,110.8],r:[7.0,2.0],level:2.9};
// Kitchen plots, dug right up to the walls.
const LAST=[[36,106.8],[52.4,106.9],[53.4,108.4],[56.4,108.4],[57.4,106.7],[62,106],[68,104.4],[73.4,102.6],[74.5,112.5],[34,112.5]];
const PLOTS=[[[34.6,93.6],[38.0,95.4],[40.8,96.0],[41.0,99.6],[38.0,99.8],[36.8,96.8]],[[54.6,92.6],[58.4,92.8],[58.0,94.0],[54.6,94.8]],[[62.8,90.6],[66.0,89.0],[68.0,91.0],[66.6,95.8],[63.0,97.2],[61.8,93.0]],[[48.6,81.6],[52.6,82.6],[52.4,85.2],[48.8,85.0]]];
const BOWLS=[[4.4,64.0,2.5,1.3],[4.8,70.6,2.7,1.4],[10.6,78.2,2.5,1.2]];
const YARDS=[[37.6,89.6,7.7,5.6,3.0],[52.6,89.0,7.9,4.6,2.8],[61.6,87.4,8.3,3.4,2.4],[47.6,99.2,5.7,4.6,2.6],[58.8,97.4,5.8,4.6,2.6]];
const DOME={at:[102.4,18.6],r:[12.6,9.4],yaw:74,rise:3.4,sheets:4,lift:1.5,lean:[.02,0],seed:1012,keep:.5},CAP={at:[9.4,15.6],r:[8.6,6.0],yaw:-24,rise:3.2,sheets:3,lift:1.4,seed:1015,keep:.5};
const SPRING={at:[18.6,9.0],r:[2.6,1.7],level:23.2},COLD=[108.4,31.4];

// Everything beyond the yard and the roads that lead to it. The yard itself is given back as it was.
function outskirts(land){
  const soften=(at,passes)=>{for(let n=0;n<passes;n++){const src=Float64Array.from(land.z);land.set((x,y,z)=>{const k=Math.max(...at.map(([a,b,r])=>1-smooth(Math.hypot(x-a,y-b),r*.6,r*1.3)))*smooth(land.at(x,y,land.trail),1,2);
    return k<=0?z:lerp(z,(land.at(x+.8,y,src)+land.at(x-.8,y,src)+land.at(x,y+.8,src)+land.at(x,y-.8,src)+z)/5,k);});}};
  const was=Float64Array.from(land.z),old=Float32Array.from(land.trail),roads=(x,y)=>smooth(land.at(x,y,old),2.4,5.2),yardHold=(x,y)=>smooth(wet(x,y),-6.4,-4.2);
  const free=(x,y)=>roads(x,y)*(1-yardHold(x,y)),rocks=[DOME,CAP].map(dome),bare=(x,y)=>Math.max(...rocks.map(f=>f.bare(x,y)));
  for(const [name,line] of Object.entries(paths))land.way(line,{name,quiet:true});
  const off=(x,y,a=1.1,b=2.6)=>smooth(land.at(x,y,land.trail),a,b);
  for(const f of rocks)land.set((x,y,z)=>lerp(z,f(x,y,z,{way:land.at(x,y,land.trail)}),roads(x,y)));
  // Between the bald back and the land beyond the gate the rock breaks off.
  land.set((x,y,z)=>{const e=109.6+(fbm(x*.2,y*.2,3,1021)-.5)*3-(y<20?(20-y)*.3:0),v=smooth(y,8,14)*(1-smooth(y,39,44))*free(x,y);return v<=0?z:lerp(z,x>e-2?Math.min(z,lerp(z,12.4+(y<22?(22-y)*.42:0),smooth(x,e-1.4,e+.8))):z+1.1*smooth(x,e-7,e-2),v);});
  const field=(x,y)=>Math.max(...FIELDS.map(f=>within(f.poly,x,y))),brook=curve(BROOK,.7),stream=(x,y)=>nearest(brook,x,y).d;
  erode(land.z,land,{seed:10,deep:2.9,force:1.05,spread:1.0,least:4,steps:30,keep:(k,x,y)=>smooth(land.trail[k],1,4.4)*free(x,y)*(1-smooth(bare(x,y),.1,.6))*smooth(-field(x,y),1,4)*smooth(Math.min(...YARDS.map(([a,b,,p,q])=>Math.hypot(Math.max(0,Math.abs(x-a)-p),Math.max(0,Math.abs(y-b)-q)))),.6,3)});
  {const src=Float64Array.from(land.z),h=(x,y)=>land.at(x,y,src),tilt=(x,y)=>Math.hypot(h(x+1.2,y)-h(x-1.2,y),h(x,y+1.2)-h(x,y-1.2))/2.4;
    land.set(blockwork(h,{size:[3.8,2.7],yaw:-14,rise:1.5,settle:.4,tilt:.05,cleft:1.1,seed:1023,where:(x,y)=>smooth(tilt(x,y),.72,1.1)*off(x,y,1.2,2.4)*free(x,y)*(y<44?1:.45)}));}
  // The swell a root makes: steep on both hands, its back worn through.
  land.set((x,y,z)=>{let up=0;for(const line of SWELLS){const q=nearest(line,x,y),n=(fbm(x*.5,y*.5,2,1025)-.5)*.7;if(q.d<5)up=Math.max(up,q.row[2]*(1-smooth(q.d+n,q.row[3]*.45,q.row[3]*1.15+1.1)));}return z+up*free(x,y)*off(x,y,.9,2.0);});
  // What the feet of those who came with something in their hands have worn out.
  for(const [a,b,r,deep] of BOWLS)land.set((x,y,z)=>{const d=Math.hypot(x-a,y-b)+(fbm(x*.5,y*.5,2,1027)-.5)*.9;return d>r+2.6?z:z+(.75*Math.exp(-(((d-r-.9)/.7)**2))-deep*(1-smooth(d,r*.55,r+.5)))*off(x,y,.7,1.7);});
  for(const [a,b,level,p,q] of YARDS)land.set((x,y,z)=>{const d=Math.hypot(Math.max(0,Math.abs(x-a)-p),Math.max(0,Math.abs(y-b)-q));return lerp(level,z,smooth(d,.1,1.7));});
  // Fields: level behind a low bank.
  // The bed goes under slowly, so that the water's edge is drawn by the ground; from one to the next it falls behind a crest.
  land.set((x,y,z)=>{
    const near=FIELDS.map(f=>[f.level+.22,-within(f.poly,x,y)]).filter(([,d])=>d<3.4).sort((a,b)=>a[1]-b[1]);if(!near.length)return z;
    const [[level,d],next]=near;if(d<=0)return level-.5*clamp(-d/1.4);
    const skirt=lerp(level,z,smooth(d,.5,2.4));if(!next)return skirt;
    const [up,low]=level>next[0]?[near[0],next]:[next,near[0]],t=up[1]/(up[1]+low[1]);
    return lerp(lerp(up[0]+.04,low[0],smooth(t,.42,.80)),skirt,smooth(next[1],2.6,3.4));});
  land.tread();
  land.set((x,y,z)=>{const d=1-Math.hypot((x-TARN.at[0])/TARN.r[0],(y-TARN.at[1])/TARN.r[1])+(fbm(x*.22,y*.22,3,1029)-.5)*.45;return d<=-.6?z:d<0?Math.max(z,lerp(TARN.level+.28,z,smooth(-d,.28,.6))):TARN.level+.2-.95*smooth(d,.0,.4);});
  // Graves are turf and nothing else.
  land.set((x,y,z)=>{let up=0;for(const [a,b,r,h] of GRAVES){const d=Math.hypot(x-a,y-b)/r;if(d<1)up=Math.max(up,h*Math.pow(1-d*d,.8));}
    const u=(x-ARM.at[0])/ARM.r[0],v=(y-ARM.at[1])/ARM.r[1],q=Math.abs(Math.hypot(u,v)-1)*5.4,open=smooth(v,-.05,.55);
    return z+Math.max(up,.95*(1-smooth(q,.35,1.7))*(1-open)*off(x,y,.8,1.9));});
  land.set((x,y,z)=>{const q=nearest(TAIL,x,y);return z-.8*(1-smooth(q.d+(fbm(x*.6,y*.6,2,1041)-.5)*.5,.35,1.6))*off(x,y,.9,2.0);});
  land.set((x,y,z)=>{const q=nearest(DAM,x,y),south=y-q.row[1];return z+1.0*(1-smooth(q.d,.5,2.2))*off(x,y,.8,1.8)-(south>0?1.1*smooth(south,1.2,3.4)*(1-smooth(q.d,9,14)):0);});
  land.set((x,y,z)=>{const d=1-Math.hypot((x-SEEP.at[0])/SEEP.r[0],(y-SEEP.at[1])/SEEP.r[1])+(fbm(x*.25,y*.25,2,1043)-.5)*.4;return d<=-.5?z:d<0?Math.max(z,lerp(SEEP.level+.2,z,smooth(-d,.1,.5))):SEEP.level+.15-.6*smooth(d,0,.5);});
  // A dry floor under the cliff, and the mouth in the foot of the back.
  land.set((x,y,z)=>lerp(14.1,z,smooth(Math.hypot(Math.max(0,Math.abs(x-59)-6),Math.max(0,11.2-y,y-15)),.2,1.5)));
  land.set((x,y,z)=>{const d=Math.hypot(Math.max(0,107.6-x,x-112.4),Math.max(0,Math.abs(y-31.4)-1.0))+(fbm(x*.6,y*.6,2,1033)-.5)*.5;return Math.min(z,lerp(12.5,z,smooth(d,.2,1.5)));});
  land.set((x,y,z)=>{const d=1-Math.hypot((x-SPRING.at[0])/SPRING.r[0],(y-SPRING.at[1])/SPRING.r[1]);return d<=-1.1?z:d<0?Math.max(z,lerp(SPRING.level+.25,z,smooth(-d,.45,1.1))):SPRING.level+.2-.6*smooth(d,.0,.45);});
  land.stream(BROOK.map(([x,y,level,half,reach])=>[x,y,level-.33,half,reach]),{rough:.5,bowl:.1});
  for(const [x,y,r] of SEATS)land.shelf(x,y,r);
  for(const [x0,y0,level,a,b,turn] of PADS){const c=Math.cos(turn),s=Math.sin(turn);land.set((x,y,z)=>{const u=Math.abs((x-x0)*c-(y-y0)*s),v=Math.abs((x-x0)*s+(y-y0)*c);return lerp(level,z,smooth(Math.hypot(Math.max(0,u-a),Math.max(0,v-b)),.9,3.0));});}
  land.wall(BACK,{lift:1.35,soft:.5,reach:3.4,ragged:.3,clear:1.9});
  // Under the houses the hill ends in a step, and below it lie ridges that were ploughed along it.
  land.set((x,y,z)=>{const q=nearest(EDGE,x,y),[dx,dy]=q.dir,n=Math.hypot(dx,dy)||1,s=((y-q.row[1])*dx-(x-q.row[0])*dy)/n;if(q.d>Math.abs(s)+.6||s<-3||s>12)return z;
    const side=smooth(x,33.2,36.4)*(1-smooth(x,66.4,70.6)),way=off(x,y,.7,1.9);if(s<=0)return lerp(z,Math.max(z,5.25),smooth(s,-3,-.7)*side*way);
    return lerp(z,4.05-s*.035+.15*Math.sin(s*2.62+.6*Math.sin(x*.21))*smooth(s,.9,1.8)*way,smooth(s,-.1,.85)*side*Math.max(way,smooth(s,2.2,3)));});
  // On the side where the hill falls away the water has built its own bank.
  land.set((x,y,z)=>{const q=nearest(brook,x,y),d=q.d-q.row[3];return d<.35||d>5?z:Math.max(z,q.row[2]+.3-Math.max(0,d-1.5)*.62);});
  soften([[86.8,62.6,3.0],[86.4,65.6,3.2],[86.2,68.6,3.0],[85.6,71.4,2.4]],7);
  land.ease();
  const dry=Float64Array.from(land.z);
  for(let i=0,n=1;i<BROOK.length-2;){let j=i;while(BROOK[j+1]?.[2]===BROOK[i][2])j++;if(j>i){const m=(i+j)/2,a=BROOK[Math.floor(m)],b=BROOK[Math.ceil(m)];land.pool({id:'under-'+n++,level:BROOK[i][2],at:[(a[0]+b[0])/2,(a[1]+b[1])/2],sill:BROOK[j].slice(0,2),on:0,span:14});}i=j+1;}
  land.set((x,y,z)=>{const q=nearest(brook,x,y);return lerp(z,land.at(x,y,dry),smooth(q.d-q.row[3],2.4,4.4));});
  land.pond({id:'south-seep',level:SEEP.level,at:SEEP.at,reach:9});land.pond({id:'low-tarn',level:TARN.level,at:TARN.at,reach:12});land.pond({id:'shoulder-spring',level:SPRING.level,at:SPRING.at,reach:4});
  FIELDS.forEach((f,i)=>{const c=f.poly.reduce(([a,b],p)=>[a+p[0]/f.poly.length,b+p[1]/f.poly.length],[0,0]);land.pond({id:'field-'+i,level:f.level,at:c,reach:16});});
  land.set((x,y,z)=>lerp(z,land.at(x,y,was),yardHold(x,y)));
  // The shelf under the cairn beside it may not lift one side of the round of stone.
  land.set((x,y,z)=>lerp(13.9,z,smooth(Math.hypot(x-79.8,y-33),1.6,2.3)));
  land.settle();
  return {bare,field,stream,off};
}
// [asset, x, y, turn, scale, more]. What has to stand level is given a small shelf of its own.
const THINGS={
  // Roots.
  'root-gate':['act1-root-arch',14.9,65.6,-.62,1],'root-spring':['act1-root-arch',74.6,66.6,.12,.9],'root-lane':['act1-root-arch',70.3,76.4,.05,.82],
  'root-a':['act1-root-back',26.9,68.4,.45,.9],'root-b':['act1-root-back',52.4,75.2,1.2,1],'root-c':['act1-root-back',83.9,66.0,-1.66,1],'root-d':['act1-root-back',14.9,58.0,.2,.88],'root-f':['act1-root-back',14.8,47.2,.02,.8],'root-i':['act1-root-back',75.0,98.2,.32,.62],'root-g':['act1-root-back',38.7,64.4,.05,.86],'root-h':['act1-root-back',26.7,57.4,-.3,.86],
  // Hollows with what was carried up to them.
  'bowl-a':['act2-offerings',3.9,63.2,.5,1],'bowl-a-light':['cave-candle',5.4,62.7,0,1],'bowl-b':['act2-small-buddhas-rough',4.4,69.2,.25,1],'bowl-b-light':['cave-candle',3.3,70.6,.5,1],'bowl-c':['stone-offering-altar',10.2,77.4,.15,.9],'bowl-c-light':['cave-candle',11.8,77.6,0,1],'bowl-tree':['act3-bowl-tree',7.6,66.8,.4,1],
  // The spring on the shoulder.
  'shoulder-pine':['act2-cloud-pine',9.2,13.4,.9,1],'shoulder-cairn':['spirit_cairn',11.0,16.9,.3,1.1],'shoulder-geese-a':['act3-sotdae-a',13.4,12.0,2.2,1],'shoulder-geese-b':['act3-sotdae-b',14.6,11.0,2.5,1],'shoulder-bowl':['act2-set-table',16.2,11.0,.4,1],
  // Under the cliff.
  'brow-altar':['stone-offering-altar',58.6,12.2,0,1.2],'brow-light-a':['cave-candle',57.0,12.3,0,1],'brow-light-b':['cave-candle',60.3,12.1,.4,1],'brow-row':['act2-small-buddhas',55.0,12.6,.1,1],'brow-gifts':['act2-offerings',61.9,12.8,-.2,1],
  // The upper houses. Nobody is in.
  'house-a':['act3-straw-house-old',37.4,88.8,.12,.92],'house-b':['act2-house-a-dark',52.9,88.2,-.16,1.1],'house-c':['hut',61.6,86.6,.3,1],'house-d':['act2-house-b-cold',47.2,98.6,.1,1.1],'house-e':['act3-straw-house-old',58.6,96.8,-.22,.86],
  'lean-a':['act3-lean-to',43.0,88.6,-.3,1],'jars-a':['jar_stand',31.5,88.6,.7,.9],'wash-a':['land-wash-line',57.4,90.6,.2,1],'mill-stone':['land-trough',49.6,91.0,.4,1],'wood-a':['land-wood-rick',56.6,86.6,1.5,.9],'jige-a':['jige',41.4,91.8,.8,1],'chop-a':['chop_block',54.2,91.9,.2,1],
  'kaki-a':['persimmon_tree',42.8,96.6,.3,1.15],'kaki-b':['persimmon_tree',63.8,94.4,1.6,1.05],'maple-lane':['act3-maple-red',30.6,95.0,.6,1.1],'plum-low':['land-winter-persimmon',53.6,99.8,2.0,1.1],
  'post-a':['jangseung-quiet',27.8,91.2,2.6,1],'jars-c':['jar_stand',66.0,96.2,-.3,.9],'pots':['cargo_basket',56.0,99.6,.4,1],'hay':['rice_stook',44.2,85.8,.4,1],'press':['wood_rick_v2',50.8,101.2,.1,1],
  // Its children: where a root has come near enough to the light it has sent up a tree of its own.
...Object.fromEntries([[15.6,95.6,1.15,.4],[21.8,101.2,.95,2.1],[9.4,96.4,.9,1.2],[24.6,95.0,.72,3.0],[13.0,101.8,.75,5.0],[18.4,98.8,.58,.9],[27.6,98.4,.55,2.6],[118.0,77.6,.9,1.7],[97.4,58.4,.6,.2],[80.5,102.0,1.05,3.6]].map(([x,y,s,t],i)=>['child-'+i,['act1-ginkgo-child',x,y,t,s]])),
  'child-root':['act2-root-run',11.4,91.8,.2,.9],'child-stone':['spirit_cairn',18.4,96.0,.4,1],
  // The mill has stood since the water went thin.
  'left-cart':['cart_wreck',72.4,94.0,.7,1],'left-sack':['cargo_sack',70.4,94.8,.4,1],'left-basket':['cargo_basket',74.6,93.4,1.4,1],
  'mill':['land-water-mill',83.0,84.6,-.7,.95],'low-rick':['rice_rick',65.6,104.4,.3,.9],'low-stook':['rice_stook',67.8,103.4,.3,1],'low-crow':['scarecrow',62.6,107.4,-.4,1.1],'grave-table':['stone-offering-altar',85.2,105.0,0,.75],
  'stool':['tavern-daybed',48.6,89.2,.1,1],
  // The water below the bank, and the fields.
  'spring-light':['cave-candle',78.2,69.6,0,1],'field-hut':['land-straw-hut',97.6,63.4,.5,1],'stook-a':['rice_stook',90.6,69.0,.2,1],'stook-b':['rice_stook',91.8,68.0,1.1,.95],'stook-c':['rice_rick',93.4,65.0,.4,.8],'crow-a':['scarecrow',100.6,75.4,-.6,1],
  'tarn-willow':['act2-willow-old',98.0,106.0-1.0,.4,1],'tarn-lamp':['act2-pond-stone-b',104.6,97.0,.3,1],'tarn-maple':['act3-maple-red',110.8,98.6,1.1,1.1],
  // Beyond the gate the wind has never quite gone: everything there hangs, points or leans.
  'pass-geese-a':['act3-sotdae-a',109.0,51.4,1.2,1.1],'pass-geese-b':['act3-sotdae-b',110.4,50.4,1.5,1],'pass-geese-c':['act3-sotdae-small',107.8,50.4,.9,1.1],'pass-flags-a':['funeral_flags',113.4,53.6,.2,1.2],'pass-flags-b':['funeral_flags',117.4,60.8,1.0,1.2],'pass-heap':['land-round-cairn',111.6,62.6,.4,.7],
  // On the bald back.
  'back-pine':['act2-cliff-pine-b',98.6,19.4,1.1,1.25],'back-pine-b':['act2-cliff-pine-a',106.6,15.8,.5,1.2],'back-cairn':['spirit_cairn',103.8,15.2,.2,1.1],
  // Where the cold comes out.
  'cold-light':['cave-candle',108.5,31.0,0,1],'cold-jars':['cave-jar',109.0,32.2,.4,1],'cold-basket':['cargo_basket',111.6,30.2,.6,1],
};
const SEATS=Object.values(THINGS).filter(([a])=>/altar|offerings|buddhas|table|jar|hut$|cairn|rick|stook|trough|daybed|lean-to|sotdae|chop|jige/.test(a)).map(([a,x,y,,s])=>[x,y,/straw-hut/.test(a)?2.7:/lean-to|land-straw|rick/.test(a)?1.9*s:/round-cairn/.test(a)?2.0*s:1.0*s]).concat([[44.0,67.2,1.3],[16.6,22.0,1.2],[82.6,31.0,1.3],[77.9,34.9,.9],[87.2,43.6,.9],[87.6,49.4,.9]]);
// Under each roof the ground was made level once: [x, y, level, half east, half south, turn].
const PADS=[['house-a',7.9,4.0,2.4],['house-b',8.3,3.1,2.3],['house-c',8.7,1.9,1.9],['house-d',5.9,3.1,2.3],['house-e',5.9,3.9,2.3],['lean-a',8.0,2.0,1.2],['mill',7.2,1.4,1.2]].map(([id,level,a,b])=>[THINGS[id][1],THINGS[id][2],level,a,b,THINGS[id][3]]);
// What clings, leans, runs over or stands along a slope lies as the ground does: metres it is let in.
const LAID={'act1-root-arch':.05,'act1-root-back':.08,'land-field-dyke':.12,'land-field-dyke-b':.12,'land-field-dyke-gap':.12,'act3-mud-wall-fallen':.15,'act2-cloud-pine':.3,'act2-cliff-pine-a':.15,'act2-cliff-pine-b':.15,'cave-candle':0,'act2-small-buddhas-rough':.05,'act2-small-buddhas':.05,'act2-offerings':.02,'land-winter-persimmon':.15,persimmon_tree:.15,'act3-maple-red':.15,'act3-plum-tree':.15,'act2-willow-old':.2,spirit_cairn:.06,'act2-pond-stone-b':.1,'act2-pond-stone-c':.1,'act3-bowl-tree':.1,'cave-jar':.03,cargo_basket:.02,'land-round-cairn':.1,jar_stand:.03,jige:.02,wood_rick_v2:.05,'jangseung-quiet':.1,rice_stook:.05,'tavern-daybed':.02,'land-trough':.04,'land-wood-rick':.05,chop_block:.03,cart_wreck:.05,cargo_sack:.03,'land-water-mill':.1,'act3-sotdae-a':.05,'act3-sotdae-b':.05,'act1-ginkgo-child':.05,'act2-root-run':.02,'rice_rick':.05,'act2-set-table':.02,'land-wash-line':.05,scarecrow:.08};
const SUNK={'root-c':.22,'root-f':.3,'root-g':.5,'root-h':.5,'root-i':.15};
// Cords are tied to these: they stay where they are in both nights.
const CORDED=new Set(['yard-pine-0','yard-pine-2','yard-pine-5']);
const gone=new Set(['yard-stone-0','yard-stone-4','yard-stone-15','shrine-jars','yard-stone-1','yard-stone-11','yard-stone-14']);

// The first night is laid over this same land (09.mjs) and adds the dry fall itself; `before` is there when this one is built.
export default function(before){
  const plan=night();if(!before)return plan;
  const whole=dryFall(plan);whole.land.pond({id:'mirror',level:12,at:[57,54],reach:30});return whole;
}
function night(){
  const {plan,settle}=yard(),{land}=plan,{bare,field,stream,off}=outskirts(land),h=(x,y)=>land.at(x,y);
  for(const rows of [...EARLIER,...ACTORS])settle(rows);
  const things=()=>[...plan.props().filter(e=>!gone.has(e.id)).map(e=>CORDED.has(e.id)?{...e,loose:false,slopeAdapt:true}:e),...Object.entries(THINGS).map(([id,[asset,x,y,rotation,scale,more]])=>({id,asset,x,y,rotation,scale,...(asset in LAID&&{airborne:true,floor:true,z:+(h(x,y)-(SUNK[id]??LAID[asset])*scale+.02).toFixed(2)}),...more})),
    {id:'shrine-jars',asset:'jar_stand',x:30.9,y:19.8,rotation:1.0,scale:.8,airborne:true,floor:true,z:+(h(30.9,19.8)-.02).toFixed(2)},
    // The wood stands thinner here than on other hills; what does stand has grown towards the light over the yard.
    ...[[30.0,74.6,1.35],[6.2,40.0,1.3],[108.0,45.6,1.2],[90.4,87.6+3,1.1],[71.6,82.8,1.25]].map(([x,y,scale],i)=>({id:'edge-pine-'+i,asset:i%2?'pine_a':'pine_b',x,y,rotation:i*2.3,scale,...pineKind(1040+i*31,.8),loose:true}))];
  const taken=()=>[...things(),...ACTORS.flatMap(r=>Object.values(r)).filter(f=>!f.altitudeAt).map(f=>({x:f.site[0],y:f.site[1]}))];let set;
  const clear=(x,y,r)=>land.at(x,y,land.trail)>r*1.2+.75&&wet(x,y)<-3-r&&(set??=taken()).every(e=>Math.hypot(e.x-x,e.y-y)>r*1.2+(/root/.test(e.asset)?.5:1.3))&&field(x,y)<-r&&stream(x,y)>r+.9;
  const stones=()=>[
    shelter('brow',h,{line:[[52.8,10.9],[57.0,10.5],[61.4,10.4],[65.0,11.2]],out:3.8,back:1.4,clear:3.3,rise:1.1,thick:1.9,floor:()=>14.1}),
    // The mouth in the foot of the back: two leaning walls and a lid.
...corestones('cold-mouth',h,{rows:[[110.6,28.5,1.5,{tall:1.3,yaw:80,tip:.06}],[110.8,34.4,1.6,{tall:1.15,yaw:96,tip:-.08}],[109.6,31.4,1.45,{on:15.0-h(109.6,31.4),tall:.8,long:2.5,yaw:88,tip:.05}],[107.6,31.5,1.5,{on:15.5-h(107.6,31.5),tall:.8,long:2.3,yaw:94,tip:-.04}]]}),
    ...corestones('cold-blocks',h,{box:[106,20,119,46],where:(x,y)=>smooth(land.degrees(x,y),9,20)*(x>107.4?1:0),count:110,size:[.4,1.5],pile:.5,apart:.66,clear,seed:1031}),
    ...corestones('off-stones',h,{clear,rows:[
      // Round the shoulder spring.
      [10.8,22.6,1.3,{tall:.9}],[22.6,19.6,1.4,{split:.35,yaw:40}],[21.9,18.6,.8],[15.8,30.6,1.2,{long:1.5}],[20.6,26.8,1.0],[22.6,8.6,1.1],[15.0,8.2,1.3,{tall:.9}],[8.0,21.0,1.5,{tall:1.0}],[6.2,9.6,1.8,{tall:.9,yaw:30}],
      // At the back of each hollow.
      [2.6,62.0,1.5,{tall:1.0,yaw:-30}],[4.6,60.9,1.0,{long:1.5}],[2.6,68.6,1.6,{tall:1.05,yaw:10}],[4.9,67.3,1.0,{tall:.7}],[8.4,76.0,1.4,{tall:.9,yaw:20}],[8.2,79.6,.8],
      [19.0,62.6,1.1],[24.4,60.6,.8],[27.0,77.4,1.3,{split:.3,yaw:70}],[16.2,84.2,1.1],[9.6,85.6,1.6,{tall:.9,long:1.4}],[11.6,96.6,1.8,{tall:.95,split:.4,yaw:30}],[21.6,95.8,1.0],
      // Between the houses, too big to move.
      [48.4,84.2,1.4,{tall:.85,long:1.4}],[34.2,97.2,1.0],[68.8,92.8,1.5,{tall:.9,yaw:-20}],[70.6,93.8,.8],[72.6,101.6,1.3,{tall:.9,split:.35,yaw:60}],[35.4,104.9,1.1],[50.6,105.6,1.25,{long:1.4}],[56.8,105.4,.9],[42.0,96.2,1.0,{long:1.4,yaw:20}],
      // Beside the water.
      [73.4,71.8,1.0,{long:1.5}],[79.4,71.0,.9],
      // East.
      [119.0,47.2,1.4],[109.8,56.0-8.6,1.0],[118.0,66.4,1.5,{tall:.9,long:1.4}],[108.4,66.0,.9],[116.6,71.6,1.0],[98.4,24.8,1.1],[95.0,20.2,1.5,{tall:.9}],[91.6,24.6,1.2],[99.0,30.0,1.0]]}),
  ].map(b=>({...b,fixed:true}));
  const rule=plan.wood;
  return {...plan,play:[5,5,119,107],aimed:ACTORS.flatMap(rows=>Object.keys(rows).filter(id=>rows[id].altitudeAt)),stands:everywhere(...EARLIER,...ACTORS,ANCHORS,THERE),
    bodies:()=>[...plan.bodies(),...stones()],props:things,discharge:.12,hydrology:{},
    paint:(x,y,m,o)=>{
      const near=land.at(x,y,land.trail);
      if(bare(x,y)+(fbm(x*.31,y*.31,2,41)-.5)*.5>.45&&wet(x,y)<-6)return 'rock';
      if(field(x,y)>.2)return 'dirt';
      if(GRAVES.some(([a,b,r])=>Math.hypot(x-a,y-b)<r+1.2))return 'grass';
      if(YARDS.some(([a,b,,p,q])=>Math.hypot(Math.max(0,Math.abs(x-a)-p),Math.max(0,Math.abs(y-b)-q-.8))<.4+fbm(x*.5,y*.5,2,43)))return 'dirt';
      // Where nobody has walked for a while the turf comes back in patches; roots keep it off.
      if(m==='path'&&land.trails.some(l=>l.quiet&&nearest(l,x,y).d<.8)&&land.trails.filter(l=>!l.quiet).every(l=>nearest(l,x,y).d>1.6))return fbm(x*.5,y*.5,2,45)>.44?'dirt':'grass';
      if(m==='grass'&&SWELLS.some(l=>{const q=nearest(l,x,y);return q.d<.5+q.row[2]*.35*fbm(x*.6,y*.6,2,47)*2;})&&near>1)return 'dirt';
      return plan.paint(x,y,m,o);
    },
    // The same wood as on the first night. What people have since cleared is the fields, the yards between the roofs and the
    // bed of the dry fall.
    wood:(()=>{
      const open=(x,y)=>field(x,y)>-.8||stream(x,y)<1.2||GRAVES.some(([a,b,r])=>Math.hypot(x-a,y-b)<r+.6),yardsNear=(x,y)=>Math.max(0,...YARDS.map(([a,b,,p,q])=>1-smooth(Math.hypot(Math.max(0,Math.abs(x-a)-p),Math.max(0,Math.abs(y-b)-q)),.6,4)));
      return {...rule,again:()=>2,trees:(x,y,o)=>open(x,y)?0:bare(x,y)>.5?.10:rule.trees(x,y,o)*(1-.94*yardsNear(x,y)),
        kind:(x,y,o,u,age)=>{const f=1-smooth(-field(x,y),2,10),near=Math.max(f,yardsNear(x,y));return hash(x*31|0,y*31|0,7)<near*.8?eco.pick({...eco.oaks(.8),'act1-zelkova':age==='old'?.6:.05,persimmon_tree:age==='old'?0:.35,...eco.pines(.4)},u):rule.kind(x,y,o,u,age);},
        reach:{...rule.reach,persimmon_tree:.6},stones:(x,y,o)=>open(x,y)?0:rule.stones(x,y,o),under:(x,y,o,u,v)=>open(x,y)?null:rule.under(x,y,o,u,v)};
    })(),
    scene:()=>{const s=plan.scene();return {...s,crops:[{kind:'reed',poly:[[96.6,92.6],[100.2,91.4],[106,92.2],[111.6,95.6],[111.4,100.4],[107.4,102.2],[103.4,102],[98.4,100.4]],patch:.34},...FIELDS.map((f,i)=>({kind:'stubble',poly:f.poly,patch:.25+.1*(i%2)})),{kind:'reed',poly:[[107,99],[112,97],[119,99],[119,107],[108,107]],patch:.38},{kind:'reed',poly:[[106,40],[119,40],[119,55],[112,52],[106.6,48.4]],patch:.42},{kind:'reed',poly:[[108,64],[119,60],[119,74],[112.6,69]],patch:.45},{kind:'reed',poly:[[98,107.6],[113,106.8],[115,113],[97,113]],patch:.4},{kind:'rice',poly:LAST,patch:.3},...PLOTS.map(poly=>({kind:'stubble',poly}))],walls:[...s.walls.filter(([x,y])=>!SWELLS[1].slice(0,4).some(p=>Math.hypot(p[0]-x,p[1]-y)<2.6)),...STEPS.flatMap(l=>bankFacing(land,l,{clear:.9})),...[BACK,EDGE.slice(0,7)].flatMap(l=>bankFacing(land,l,{clear:1.1}))]};},
    environment:{cameraBounds:[2,2,122,110],title:'소단 — 놓지 못한 밤',climate:'ritual',look:'sunset',tileset:'yeonmok'},
    story:()=>({spots:SPOTS.map(([id,name,note,r,p])=>({id:'draft-anchor-'+id,name,note,r,at:p})),campaign:{schemaVersion:1,stage:10,mapId:'act1-10-cte3',anchors:ANCHORS,
      placements:Object.fromEntries(['p-archer','p-mage','p-knight'].map(k=>[k,k])),
      actorSites:{boss:{kind:'boss',role:'ritual',site:HER,look:[48,60]},'sodan-binding':{kind:'target',role:'ritual',site:at(ANCHORS,'sodan-binding')},...FOES},
      spawnSites:WAVES,behaviors:BEHAVIORS,triggerRadii:{},
      convoy:[HER,[62.0,48.4],[70.0,49.6],[77.6,48.0],[81.0,47.6],[86,46.4],[90.6,46.6],[95.8,48.8],[101,51.8],[106.4,54.6],[111.6,56.6],[114.4,57.6]].map(xy=>({surfaceId:'ground',xy})),
      waveSites:Object.fromEntries(['finale-east','finale-high','finale-lower','finale-tail','finale-west'].map(k=>[k,Object.entries(WAVES).filter(([id])=>id.startsWith(k+'/')).map(([,r])=>r.site)])),
      rest:{type:'preparation',locationId:'rest-site-act1-10',center:[-4.4,41.2],heading:[.998,-.05],practice:false,
        departure:{route:[[-3.5,42.8],[0.2,41.9],[4.4,42.2],[11,42.2],[17,40.8]]}}}}),
  };
}
