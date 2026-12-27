import {act,actor,anchor,archer,knight,mage,occultist,shot} from '../act2-cutscenes/kit.mjs';

const start=anchor('start'),flats=anchor('flats'),weir=anchor('weir'),pool=anchor('trace-weir'),shrine=anchor('trace-shrine'),mark=anchor('mark'),high=anchor('high'),nook=anchor('trace-nook'),bar=anchor('trace-bar'),exit=anchor('exit');
const yeonsil=actor('npc-yeonsil');
const bare={anchor:start,eye:[10,12,8.6],look:[-50,8,-3],fov:54,to:{eye:[5,8.6,6.4],look:[-56,4,-3],fov:46},over:26};
const crabs={anchor:flats,eye:[4,5.6,3.2],look:[-18,4,.4],fov:48,to:{eye:[1.6,4.4,2.6],look:[-20,3,.4],fov:40},over:16};
const fish={anchor:pool,eye:[2.6,4.4,2.8],look:[-1.6,-2.4,-.2],fov:46,to:{eye:[1.4,3.6,2.4],look:[-1.6,-2.2,0],fov:40},over:16};
const shoes={anchor:shrine,eye:[-2.4,4,2.4],look:[1.4,-2.6,.4],fov:44,to:{eye:[-1.2,3.2,1.9],look:[1.6,-2.6,.4],fov:36},over:16};
const knot={anchor:mark,eye:[2.2,3.2,1.8],look:[-.4,-2,1.2],fov:44,to:{eye:[1.3,2.4,1.6],look:[-.3,-2,1.3],fov:32},over:14};
const rise={anchor:mark,eye:[-5,6.4,4.2],look:[14,4,-1.4],fov:52,to:{eye:[-7,7.4,5.4],look:[18,6,-1.6],fov:56},over:18};
const under={anchor:high,eye:[-6,-2.6,5.6],look:[26,30,-5],fov:56,to:{eye:[-4,-1.6,5.0],look:[32,30,-5],fov:50},over:24};
const ash={anchor:nook,eye:[3,3.8,2.4],look:[-1,-2,.4],fov:46,to:{eye:[2,3,2],look:[-1,-2,.5],fov:40},over:14};
const marks={anchor:bar,eye:[2.4,3.8,2.2],look:[-.6,-1.6,.7],fov:44,to:{eye:[1.6,2.8,1.7],look:[-.6,-1.5,.8],fov:36},over:16};
export default [
  {id:'33-1',source:'33.story',beats:[{at:-1,shot:shot([start],1,{cut:true,view:bare}),gate:5.6},{at:0,shot:shot([yeonsil],1.2,{near:8,cut:true}),acts:[act(yeonsil,weir,'pointFar')]},{at:1,shot:shot([flats],1,{cut:true,view:crabs}),gate:3},{at:2,shot:shot([occultist],1.18,{near:8,cut:true})},{at:3,shot:shot([archer],1.2,{near:7,cut:true}),acts:[act(archer,weir,'resolve')]}]},
  {id:'33-2',source:'33.events.weir-pool',beats:[{at:0,shot:shot([pool],1,{cut:true,view:fish}),gate:4}]},
  {id:'33-3',source:'33.events.shrine',beats:[{at:0,shot:shot([shrine],1,{cut:true,view:shoes}),gate:4},{at:1,shot:shot([archer],1.24,{near:7,cut:true}),acts:[act(archer,shrine,'bowHead')],gate:1.4}]},
  {id:'33-4',source:'33.beats.mark',beats:[{at:0,shot:shot([mark],1,{cut:true,view:knot}),gate:3},{at:1,shot:shot([mage,archer],1.16,{near:8,cut:true})},{at:2,shot:shot([archer],1.24,{near:7,cut:true}),gate:1.4},{at:3,shot:shot([mark],1,{cut:true,view:rise}),gate:5},{at:4,shot:shot([occultist],1.2,{near:7,cut:true})}]},
  {id:'33-5',source:'33.events.nook',beats:[{at:0,shot:shot([nook],1,{cut:true,view:ash}),gate:3.6}]},
  {id:'33-6',source:'33.events.bar',beats:[{at:0,shot:shot([bar],1,{cut:true,view:marks}),gate:4.6},{at:1,shot:shot([knight],1.18,{near:8,cut:true})}]},
  {id:'33-7',source:'33.outro',beats:[{at:0,shot:shot([high],1,{cut:true,view:under}),gate:6},{at:1,shot:shot([archer],1.22,{near:7,cut:true}),acts:[act(archer,exit,'pointFar')]}]},
];
