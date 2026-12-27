import {act,anchor,archer,knight,mage,occultist,shot} from '../act2-cutscenes/kit.mjs';

const start=anchor('start'),low=anchor('low'),mid=anchor('mid'),wall=anchor('wall'),gate=anchor('false'),back=anchor('back'),gap=anchor('gap'),end=anchor('end'),exit=anchor('exit');
const pool=anchor('trace-pool'),spring=anchor('trace-spring'),hide=anchor('trace-hide'),sight=anchor('trace-sight'),graves=anchor('trace-graves'),ruin=anchor('trace-ruin');
const into={anchor:start,eye:[5,7,3],look:[-12,-10,5],fov:54,to:{eye:[2,3.4,2.4],look:[-14,-11,5],fov:46},over:26};
const over={anchor:low,eye:[8,15,8],look:[-10,-4,1],fov:52,to:{eye:[4,12,6.8],look:[-14,-6,1],fov:46},over:20};
const wide={anchor:wall,eye:[6,6,3.2],look:[-16,3,1.4],fov:52,to:{eye:[3,4.6,2.6],look:[-20,3.6,1.6],fov:40},over:22};
const same={anchor:back,eye:[-4,9,4.4],look:[6,1,.6],fov:52,to:{eye:[-1,8,3.8],look:[8,1,.6],fov:44},over:16};
const thread={anchor:gap,eye:[3.6,5.2,2.4],look:[-1.4,-3.4,1.2],fov:48,to:{eye:[2.4,3.6,2],look:[-1.6,-5,1.8],fov:40},over:16};
const roofs={anchor:end,eye:[7,3,2.8],look:[-9,-1,1.6],fov:50,to:{eye:[4,2.4,2.4],look:[-11,-1,1.4],fov:42},over:22};
const mirror={anchor:pool,eye:[4,-4.4,2.4],look:[-1,5,-.6],fov:52,to:{eye:[2.4,-3.4,1.9],look:[-1,5,-.7],fov:42},over:20};
const cup={anchor:spring,eye:[2.2,4.8,2],look:[-.4,-2.6,.6],fov:46,to:{eye:[1.2,3.4,1.6],look:[-.4,-2.6,.6],fov:36},over:14};
const small={anchor:hide,eye:[3.4,4.2,2.2],look:[-1.4,-1.4,.5],fov:46,to:{eye:[2.2,3,1.8],look:[-1,-1.2,.5],fov:36},over:14};
const sea={anchor:sight,eye:[1.4,-3.4,2.2],look:[-2,12,1.2],fov:54,to:{eye:[.6,-2.2,2],look:[-2,14,1.4],fov:44},over:18};
const rows={anchor:graves,eye:[6,4.6,2.6],look:[0,-2.4,.4],fov:48,to:{eye:[3.6,3.6,2.1],look:[1,-2.6,.4],fov:40},over:16};
const house={anchor:ruin,eye:[4.4,6,3.2],look:[-2,-3.4,1.4],fov:50,to:{eye:[2.4,4.6,2.6],look:[-2,-3.6,1.8],fov:42},over:16};
export default [
  {id:'35-1',source:'35.story',beats:[{at:-1,shot:shot([start],1,{cut:true,view:into}),gate:5},{at:0,shot:shot([mage],1.2,{near:7,cut:true}),acts:[act(mage,low,'pointFar')]},{at:1,shot:shot([knight],1.18,{near:8,cut:true})},{at:2,shot:shot([occultist],1.2,{near:7,cut:true})},{at:3,shot:shot([low],1,{cut:true,view:over}),gate:3}]},
  {id:'35-2',source:'35.beats.wall',beats:[{at:0,shot:shot([gate],1,{cut:true,view:wide}),gate:3.4},{at:1,shot:shot([knight],1.18,{near:8,cut:true})}]},
  {id:'35-3',source:'35.events.fold',beats:[{at:0,shot:shot([back],1,{cut:true,view:same}),gate:3.4},{at:1,shot:shot([knight],1.18,{near:7,cut:true})},{at:2,shot:shot([occultist],1.2,{near:7,cut:true}),acts:[act(occultist,wall,'point')]}]},
  {id:'35-4',source:'35.beats.hush',beats:[{at:0,shot:shot([gap],1,{cut:true,view:thread}),gate:3}]},
  {id:'35-5',source:'35.events.edge',beats:[{at:0,shot:shot([end],1,{cut:true,view:roofs}),gate:3.6},{at:2,shot:shot([knight],1.18,{near:7,cut:true})}]},
  {id:'35-6',source:'35.events.pool',beats:[{at:0,shot:shot([pool],1,{cut:true,view:mirror}),gate:4.2}]},
  {id:'35-7',source:'35.events.spring',beats:[{at:0,shot:shot([spring],1,{cut:true,view:cup}),gate:3.2}]},
  {id:'35-8',source:'35.events.hide',beats:[{at:0,shot:shot([hide],1,{cut:true,view:small}),gate:3},{at:1,shot:shot([archer],1.24,{near:7,cut:true}),acts:[act(archer,hide,'bowHead')]}]},
  {id:'35-9',source:'35.events.sight',beats:[{at:0,shot:shot([sight],1,{cut:true,view:sea}),gate:4}]},
  {id:'35-10',source:'35.events.graves',beats:[{at:0,shot:shot([graves],1,{cut:true,view:rows}),gate:3.4}]},
  {id:'35-11',source:'35.events.ruin',beats:[{at:0,shot:shot([ruin],1,{cut:true,view:house}),gate:3.2}]},
  {id:'35-12',source:'35.outro',beats:[{at:0,shot:shot([exit],1,{cut:true,view:{...roofs,anchor:exit}}),gate:3.4},{at:1,shot:shot([knight],1.2,{near:7,cut:true})}]},
];
