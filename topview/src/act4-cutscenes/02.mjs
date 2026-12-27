import {act,actor,anchor,archer,knight,mage,occultist,shot} from '../act2-cutscenes/kit.mjs';

const start=anchor('start'),yard=anchor('yard'),door=anchor('door'),quay=anchor('quay'),lamp=anchor('trace-lamp'),hull=anchor('trace-hull'),mound=anchor('trace-mound'),table=anchor('trace-table'),brow=anchor('brow'),offing=anchor('offing'),exit=anchor('exit');
const aunt=actor('npc-hometown'),yeonsil=actor('npc-yeonsil');
const port={anchor:start,eye:[7,7.4,4.6],look:[-50,-38,1],fov:54,to:{eye:[3,4.4,3.4],look:[-56,-46,3],fov:44},over:24};
const window_={anchor:yard,eye:[-5,9,4.2],look:[4,-9,1.4],fov:46,to:{eye:[-2.4,5.6,2.8],look:[4,-9,1.2],fov:34},over:16};
const wick={anchor:lamp,eye:[-1.6,3.4,2.3],look:[3.6,-1.2,1.2],fov:44,to:{eye:[-.6,2.8,2.0],look:[4.6,-2,1.2],fov:36},over:14};
const ribs={anchor:hull,eye:[-3.6,5.4,3.2],look:[4.6,-2.6,.4],fov:52,to:{eye:[-1.4,4.2,2.4],look:[4,-3,.5],fov:44},over:16};
const grave={anchor:mound,eye:[-3.4,3.6,2.6],look:[4,-3.6,.6],fov:48,to:{eye:[-2.0,2.8,1.9],look:[7,-3.4,1.0],fov:42},over:20};
const bowl={anchor:table,eye:[2.8,4.6,2.6],look:[0,-3,1],fov:46,to:{eye:[1.6,3.6,2.2],look:[0,-3,1],fov:40},over:14};
const west={anchor:exit,eye:[6,7,4.4],look:[-14,-3,-.5],fov:54,to:{eye:[3.6,5,3.6],look:[-16,-3,0],fov:48},over:18};
export default [
  {id:'32-1',source:'32.story',beats:[{at:-1,shot:shot([start],1,{cut:true,view:port}),gate:5.4},{at:0,shot:shot([yeonsil],1.2,{near:8,cut:true})},{at:1,shot:shot([archer],1.2,{near:7,cut:true}),acts:[act(archer,yard,'pointFar')]},{at:2,shot:shot([occultist],1.18,{near:8,cut:true})},{at:3,shot:shot([knight],1.18,{near:8,cut:true}),acts:[act(knight,quay,'resolve')]}]},
  {id:'32-2',source:'32.events.light',beats:[{at:0,shot:shot([yard],1,{cut:true,view:window_}),gate:4}]},
  {id:'32-3',source:'32.beats.door',beats:[{at:0,shot:shot([archer,door],1.16,{near:8,cut:true}),acts:[act(archer,door,'reach')]},{at:1,shot:shot([aunt],1.24,{near:7,cut:true})},{at:2,shot:shot([archer],1.24,{near:7,cut:true})},{at:3,shot:shot([aunt,archer],1.18,{near:7,cut:true}),acts:[act(aunt,archer,'beckon')]},{at:4,shot:shot([aunt,archer],1.32,{near:6}),acts:[act(archer,aunt,'reach')],gate:2.2},{at:6,shot:shot([occultist],1.18,{near:8,cut:true}),acts:[act(occultist,quay,'point')]},{at:7,shot:shot([knight],1.18,{near:8,cut:true}),acts:[act(knight,quay,'resolve')]}]},
  {id:'32-4',source:'32.beats.four',beats:[{at:0,shot:shot([archer,aunt],1.16,{near:8,cut:true})},{at:1,shot:shot([aunt],1.26,{near:7,cut:true}),acts:[act(aunt,archer,'bowHead')],gate:1.8},{at:2,shot:shot([archer],1.28,{near:6,cut:true}),gate:1.4},{at:3,shot:shot([aunt],1.26,{near:7,cut:true})},{at:6,shot:shot([archer,aunt],1.16,{near:8,cut:true})},{at:7,shot:shot([aunt],1.2,{near:8,cut:true}),acts:[act(aunt,exit,'pointFar')]},{at:8,shot:shot([knight],1.18,{near:8,cut:true})},{at:9,shot:shot([archer],1.2,{near:7,cut:true}),acts:[act(archer,aunt,'bowHead')],gate:1.4}]},
  {id:'32-5',source:'32.events.lamp',beats:[{at:0,shot:shot([lamp],1,{cut:true,view:wick}),gate:3.4}]},
  {id:'32-6',source:'32.events.hull',beats:[{at:0,shot:shot([hull],1,{cut:true,view:ribs}),gate:4.4},{at:1,shot:shot([archer],1.24,{near:7,cut:true}),acts:[act(archer,hull,'bowHead')],gate:1.6}]},
  {id:'32-7',source:'32.events.mound',beats:[{at:0,shot:shot([mound],1,{cut:true,view:grave}),gate:5}]},
  {id:'32-8',source:'32.events.mound-after',beats:[{at:0,shot:shot([mound],1,{cut:true,view:grave}),acts:[act(archer,mound,'bowHead')],gate:5}]},
  {id:'32-9',source:'32.events.table',beats:[{at:0,shot:shot([table],1,{cut:true,view:bowl}),gate:3}]},
  {id:'32-10',source:'32.outro',beats:[{at:0,shot:shot([exit],1,{cut:true,view:west}),gate:4}]},
];
