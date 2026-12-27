import {act,actor,anchor,archer,knight,mage,occultist,shot} from '../act2-cutscenes/kit.mjs';

const start=anchor('start'),road=anchor('road'),terrace=anchor('terrace'),names=anchor('names'),landing=anchor('landing'),pier=anchor('pier'),strand=anchor('strand'),bench=anchor('trace-bench'),brow=anchor('trace-brow'),garden=anchor('trace-garden'),ridge=anchor('trace-ridge'),spit=anchor('trace-spit'),net=anchor('trace-net');
const dosik=actor('npc-dosik'),yeonsil=actor('npc-yeonsil'),aunt=actor('npc-aunt');
const morning={anchor:start,eye:[6,16,3.4],look:[-62,-44,34],fov:60,to:{eye:[2,13,3],look:[-64,-46,30],fov:50},over:36};
const under={anchor:road,eye:[8,8,2.6],look:[-42,-20,24],fov:58,to:{eye:[6,6,2.4],look:[-43,-20,32],fov:52},over:26};
const court={anchor:terrace,eye:[-10,14,3],look:[2,-10,4],fov:58,to:{eye:[-8,12,2.6],look:[2,-10,5],fov:50},over:20};
const hang={anchor:names,eye:[3.4,4,1.9],look:[-1.6,-3.4,2.6],fov:46,to:{eye:[1.8,3,1.9],look:[-1.8,-3.4,2.9],fov:36},over:30};
const high={anchor:names,eye:[-14,17,30],look:[8,60,-4],fov:58,to:{eye:[-17,20,42],look:[10,90,-6],fov:50},over:50};
const inbound={anchor:pier,eye:[-7,-9,4],look:[26,34,.4],fov:52,to:{eye:[-6,-8,3.6],look:[28,36,.4],fov:40},over:36};
const quay={anchor:landing,eye:[7,6.4,2.8],look:[-2,-2.4,1.3],fov:50,to:{eye:[5.4,5,2.4],look:[-2,-2.4,1.3],fov:42},over:26};
const last={anchor:landing,eye:[-10,24,5],look:[30,-44,26],fov:58,to:{eye:[-16,40,10],look:[30,-46,24],fov:52},over:60};
const fold={anchor:ridge,eye:[2,6,3],look:[4,-30,4],fov:54,to:{eye:[1.4,4.6,2.6],look:[5,-34,4],fov:42},over:26};
const small=(at,x=3.4,y=4.4)=>({anchor:at,eye:[x,y,2.4],look:[-1,-2,.6],fov:48,to:{eye:[x*.65,y*.75,2],look:[-1,-2.2,.6],fov:38},over:16});
const one=(n,key,at,view,gate=3)=>({id:'40-'+n,source:'40.events.'+key,beats:[{at:0,shot:shot([at],1,{cut:true,view}),gate}]});
const face=(who,at,near=7,more={})=>({at,shot:shot([who],1.24,{near,cut:true}),...more});
export default [
  {id:'40-1',source:'40.story',beats:[{at:-1,shot:shot([start],1,{cut:true,view:morning}),gate:7},{at:1,shot:shot([dosik],1.24,{near:7,cut:true})},{at:2,shot:shot([knight],1.18,{near:8,cut:true})},{at:3,shot:shot([archer],1.22,{near:7,cut:true}),acts:[act(archer,road,'pointFar')]},{at:4,shot:shot([mage],1.2,{near:7,cut:true})}]},
  {id:'40-2',source:'40.beats.road',beats:[{at:0,shot:shot([road],1,{cut:true,view:under}),gate:5},face(archer,1),{at:2,shot:shot([road],1,{cut:true,view:under}),gate:3}]},
  {id:'40-3',source:'40.beats.terrace',beats:[{at:0,shot:shot([knight],1.18,{near:8,cut:true})},{at:1,shot:shot([terrace],1,{cut:true,view:court}),gate:3.4},face(archer,2)]},
  {id:'40-4',source:'40.beats.names',beats:[{at:0,shot:shot([names],1,{cut:true,view:hang}),gate:6},{at:1,shot:shot([knight],1.3,{near:7,cut:true}),acts:[act(knight,names,'bowHead')],gate:4},face(occultist,2),{at:4,shot:shot([names],1,{cut:true,view:high}),gate:7},{at:5,shot:shot([pier],1,{cut:true,view:inbound}),gate:7}]},
  {id:'40-5',source:'40.events.spoon',beats:[{at:0,shot:shot([bench],1,{cut:true,view:small(bench,3,3.6)}),gate:4},face(archer,1),face(occultist,2)]},
  one(6,'brow',brow,small(brow,3.6,4.8),4),one(7,'garden',garden,small(garden,3,5)),one(8,'ridge',ridge,fold,5),one(9,'spit',spit,small(spit,4,4)),one(10,'net',net,small(net,3.6,4.8)),
  {id:'40-11',source:'40.outro',beats:[{at:0,shot:shot([landing],1,{cut:true,view:quay}),gate:3},face(dosik,1),face(aunt,2,7,{acts:[act(aunt,dosik,'bowHead')],gate:2.4}),{at:3,shot:shot([dosik,archer],1.2,{near:8,cut:true}),gate:5},face(yeonsil,4),{at:6,shot:shot([landing],1,{cut:true,view:quay}),gate:2.4},face(dosik,7,7,{gate:3}),face(archer,8),face(dosik,9),face(mage,10),face(yeonsil,11),face(archer,12),face(occultist,13),face(aunt,14),{at:15,shot:shot([landing],1,{cut:true,view:last}),gate:10}]},
];
