import {act,actor,anchor,archer,knight,mage,occultist,shot} from '../act2-cutscenes/kit.mjs';

const start=anchor('start'),road=anchor('road'),terrace=anchor('terrace'),names=anchor('names'),landing=anchor('landing'),pier=anchor('pier'),bench=anchor('bench'),brow=anchor('trace-point'),garden=anchor('trace-hall'),ridge=anchor('trace-grove'),row=anchor('trace-row'),top=anchor('trace-high'),net=anchor('trace-net');
const dosik=actor('npc-dosik'),yeonsil=actor('npc-yeonsil'),aunt=actor('npc-aunt');
const morning={anchor:start,eye:[2,62,0],look:[-74,-36,62],fov:64,to:{eye:[-6,56,4],look:[-76,-36,58],fov:58},over:36};
const under={anchor:road,eye:[10,-1,3],look:[-36,-50,30],fov:62,to:{eye:[7,-1,2.6],look:[-37,-52,42],fov:58},over:26};
const court={anchor:terrace,eye:[10,7,3],look:[-8,-12,7],fov:60,to:{eye:[8,5.6,2.6],look:[-8,-13,9],fov:52},over:20};
const hang={anchor:names,eye:[3.4,4,1.9],look:[-1.6,-3.4,2.6],fov:46,to:{eye:[1.8,3,1.9],look:[-1.8,-3.4,2.9],fov:36},over:30};
const high={anchor:names,eye:[2,9,2],look:[2,-15,14],fov:74,to:{eye:[2,5,2],look:[2,-15,46],fov:76},over:50};
const inbound={anchor:pier,eye:[4,-13,7],look:[12,30,.4],fov:54,to:{eye:[3.4,-12,6],look:[14,34,.4],fov:42},over:36};
const quay={anchor:landing,eye:[7,6.4,2.8],look:[-2,-2.4,1.3],fov:50,to:{eye:[5.4,5,2.4],look:[-2,-2.4,1.3],fov:42},over:26};
const last={anchor:landing,eye:[6,30,5],look:[44,-82,96],fov:66,to:{eye:[24,62,12],look:[44,-82,88],fov:62},over:60};
const fold={anchor:ridge,eye:[2,6,3],look:[4,-30,4],fov:54,to:{eye:[1.4,4.6,2.6],look:[5,-34,4],fov:42},over:26};
const small=(at,x=3.4,y=4.4)=>({anchor:at,eye:[x,y,2.4],look:[-1,-2,.6],fov:48,to:{eye:[x*.65,y*.75,2],look:[-1,-2.2,.6],fov:38},over:16});
const one=(n,key,at,view,gate=3)=>({id:'40-'+n,source:'40.'+(key.startsWith('trace-')?key:'events.'+key),beats:[{at:0,shot:shot([at],1,{cut:true,view}),gate}]});
const face=(who,at,near=7,more={})=>({at,shot:shot([who],1.24,{near,cut:true}),...more});
export default [
  {id:'40-1',source:'40.story',beats:[{at:-1,shot:shot([start],1,{cut:true,view:morning}),gate:7},{at:1,shot:shot([dosik],1.24,{near:7,cut:true})},{at:2,shot:shot([knight],1.18,{near:8,cut:true})},{at:3,shot:shot([archer],1.22,{near:7,cut:true}),acts:[act(archer,road,'pointFar')]},{at:4,shot:shot([mage],1.2,{near:7,cut:true})}]},
  {id:'40-2',source:'40.beats.road',beats:[{at:0,shot:shot([road],1,{cut:true,view:under}),gate:5},face(archer,1),{at:2,shot:shot([road],1,{cut:true,view:under}),gate:3}]},
  {id:'40-3',source:'40.beats.terrace',beats:[{at:0,shot:shot([knight],1.18,{near:8,cut:true})},{at:1,shot:shot([terrace],1,{cut:true,view:court}),gate:3.4},face(archer,2)]},
  {id:'40-4',source:'40.beats.names',beats:[{at:0,shot:shot([names],1,{cut:true,view:hang}),gate:6},{at:1,shot:shot([knight],1.3,{near:7,cut:true}),acts:[act(knight,names,'bowHead')],gate:4},face(occultist,2),face(archer,4),{at:5,shot:shot([dosik],1.3,{near:6,cut:true}),gate:4},face(dosik,6,6,{gate:3}),face(archer,7),face(dosik,8,6,{gate:3}),{at:9,shot:shot([names],1,{cut:true,view:high}),gate:8},{at:10,shot:shot([pier],1,{cut:true,view:inbound}),gate:8}]},
  {id:'40-5',source:'40.events.spoon',beats:[{at:0,shot:shot([bench],1,{cut:true,view:small(bench,3,3.6)}),gate:4},face(archer,1),face(occultist,2)]},
  one(6,'trace-point',brow,small(brow,3.6,4.8),4),one(7,'trace-hall',garden,small(garden,3,5)),one(8,'trace-grove',ridge,fold,5),one(9,'trace-row',row,small(row,3,3.6)),one(12,'trace-high',top,{anchor:top,eye:[0,12.6,4],look:[14,80,-40],fov:54,to:{eye:[0,13.4,3.8],look:[18,84,-44],fov:46},over:30},6),one(10,'trace-net',net,small(net,3.6,4.8)),
  {id:'40-11',source:'40.outro',beats:[{at:0,shot:shot([landing],1,{cut:true,view:quay}),gate:3},face(dosik,1),face(aunt,2,7,{acts:[act(aunt,dosik,'bowHead')],gate:2.4}),{at:3,shot:shot([dosik,archer],1.2,{near:8,cut:true}),gate:5},face(yeonsil,4),{at:6,shot:shot([landing],1,{cut:true,view:quay}),gate:2.4},face(dosik,7,7,{gate:3}),face(archer,8),face(dosik,9),face(mage,10),face(yeonsil,11),face(archer,12),face(occultist,13),face(aunt,14),{at:15,shot:shot([landing],1,{cut:true,view:last}),gate:10}]},
];
