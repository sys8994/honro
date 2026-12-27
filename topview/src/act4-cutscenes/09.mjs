import {act,actor,anchor,archer,knight,mage,occultist,shot} from '../act2-cutscenes/kit.mjs';

const start=anchor('start'),look=anchor('look'),ship=anchor('ship'),side=anchor('side'),cradle=anchor('cradle'),safe=anchor('safe'),exit=anchor('exit'),brow=anchor('trace-brow'),bar=anchor('trace-bar'),hold=anchor('trace-hold'),shoal=anchor('trace-shoal'),east=anchor('trace-east'),spill=anchor('trace-spill'),house=anchor('trace-house');
const boss=actor('net-ghost'),dosik=actor('npc-dosik');
// The tower stands over the ship in every wide picture: one light, and what hangs under it.
const storm={anchor:look,eye:[-9,8,4.6],look:[42,-22,6],fov:60,to:{eye:[-6,6,4],look:[42,-26,8],fov:48},over:34};
const lifted={anchor:ship,eye:[5,37,3.4],look:[-1,-20,12],fov:56,to:{eye:[3,31,3],look:[-1,-24,13],fov:46},over:30};
const rises={anchor:cradle,eye:[-11,13,2],look:[3,-6,5],fov:56,to:{eye:[-9,10,1.6],look:[3,-6,5.6],fov:48},over:20};
const tilt={anchor:ship,eye:[-16,24,6],look:[2,-2,8],fov:52,to:{eye:[-15,22,5.6],look:[2,-2,7.4],fov:44},over:14};
const hand={anchor:side,eye:[-4.6,4.2,1.9],look:[1.4,-2.2,1.6],fov:46,to:{eye:[-2.8,3,1.8],look:[1.4,-2,1.5],fov:34},over:22};
const free={anchor:cradle,eye:[-8,14,3],look:[4,-10,2],fov:56,to:{eye:[-7,16,5],look:[4,-30,14],fov:54},over:34};
const dawn={anchor:safe,eye:[8,12,4],look:[-46,-30,6],fov:58,to:{eye:[7,10,4.6],look:[-50,-44,14],fov:50},over:40};
const all={anchor:brow,eye:[-3,5.4,3],look:[40,-6,-1],fov:62,to:{eye:[-2,4,2.8],look:[38,-34,8],fov:52},over:30};
const small=(at,x=3.4,y=4.4)=>({anchor:at,eye:[x,y,2.4],look:[-1,-2,.6],fov:48,to:{eye:[x*.65,y*.75,2],look:[-1,-2.2,.6],fov:38},over:16});
const one=(n,key,at,view,gate=3)=>({id:'39-'+n,source:'39.'+(key.startsWith('trace-')?key:'events.'+key),beats:[{at:0,shot:shot([at],1,{cut:true,view}),gate}]});
export default [
  {id:'39-1',source:'39.story',beats:[{at:-1,shot:shot([look],1,{cut:true,view:storm}),gate:7},{at:0,shot:shot([archer],1.22,{near:7,cut:true}),acts:[act(archer,ship,'pointFar')]},{at:1,shot:shot([knight],1.18,{near:8,cut:true})},{at:2,shot:shot([occultist],1.22,{near:7,cut:true})},{at:3,shot:shot([mage],1.2,{near:7,cut:true})}]},
  {id:'39-2',source:'39.beats.look',beats:[{at:0,shot:shot([ship],1,{cut:true,view:lifted}),gate:6},{at:2,shot:shot([archer],1.28,{near:7,cut:true}),acts:[act(archer,ship,'beckon')]},{at:3,shot:shot([boss],1,{cut:true,view:rises}),gate:5}]},
  {id:'39-3',source:'39.events.first',beats:[{at:0,shot:shot([ship],1,{cut:true,view:tilt}),gate:4}]},
  {id:'39-4',source:'39.beats.hand',beats:[{at:0,shot:shot([side],1,{cut:true,view:hand}),gate:3.4},{at:1,shot:shot([archer,dosik],1.24,{near:6,cut:true}),acts:[act(archer,dosik,'reach')],gate:2.4},{at:2,shot:shot([dosik],1.34,{near:6,cut:true}),gate:2.4},{at:3,shot:shot([archer],1.34,{near:6,cut:true}),gate:2},{at:4,shot:shot([knight],1.18,{near:8,cut:true}),acts:[act(knight,safe,'pointFar')]}]},
  {id:'39-5',source:'39.beats.boss',beats:[{at:0,shot:shot([cradle],1,{cut:true,view:free}),gate:7},{at:1,shot:shot([occultist],1.24,{near:7,cut:true})},{at:2,shot:shot([safe],1,{cut:true,view:dawn}),gate:8}]},
  one(6,'trace-brow',brow,all,6),one(7,'trace-hold',hold,small(hold)),one(8,'trace-bar',bar,small(bar,3.6,4.8)),one(9,'trace-shoal',shoal,small(shoal,4,4.6)),one(10,'trace-east',east,small(east,-3.4,4.6)),one(11,'trace-spill',spill,small(spill)),one(12,'trace-house',house,small(house,-3,5)),
  {id:'39-13',source:'39.outro',beats:[{at:0,shot:shot([archer],1.22,{near:7,cut:true})},{at:1,shot:shot([dosik],1.24,{near:7,cut:true})},{at:2,shot:shot([archer,dosik],1.2,{near:7,cut:true}),acts:[act(archer,dosik,'reach')]},{at:3,shot:shot([exit],1,{cut:true,view:{...dawn,anchor:exit}}),gate:4},{at:4,shot:shot([safe],1,{cut:true,view:dawn}),gate:6}]},
];
