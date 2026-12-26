import {act,actor,anchor,archer,knight,mage,occultist,shot} from '../act2-cutscenes/kit.mjs';

const field=anchor('field'),gate=anchor('gate'),dam=anchor('dam-w'),foot=anchor('foot-w'),mark=anchor('mark'),rise=anchor('sunrise'),table=anchor('trace-table'),up=anchor('exit-up'),low=anchor('exit-low');
const taerok=actor('npc-taerok');
// Up the race to the five arches and the hall, the camp on both hands.
const river={anchor:gate,eye:[2,55,-2],look:[0,-12,1],fov:52,to:{eye:[1,46,-3],look:[0,-12,3],fov:44},over:18};
const deck={anchor:gate,eye:[-7.4,10.4,-1.4],look:[1.4,-5,2.2],fov:46,to:{eye:[-5.6,8.6,-1.2],look:[1,-5,2.4],fov:38},over:14};
// From the water below the arches: the one who gives the orders, and nothing above him but eaves.
const order={anchor:gate,eye:[-3.4,6.4,.5],look:[.3,-3,1.35],fov:40,to:{eye:[-2.7,5.4,.6],look:[.2,-3,1.45],fov:34},over:9};
const ranks={anchor:field,eye:[-31,10,4],look:[16,-13,-.4],fov:54,to:{eye:[-26,8,3.4],look:[18,-15,.4],fov:48},over:14};
const drop={anchor:foot,eye:[10,8,1],look:[-2,-8,3.6],fov:52,to:{eye:[8.4,7,.8],look:[-2,-8,2.8],fov:48},over:9};
const print={anchor:mark,eye:[1.6,1.3,1.75],look:[.7,-2.4,1.0],fov:34,to:{eye:[1.4,.4,1.6],look:[.8,-2.4,1.05],fov:28},over:14};
const dawn={anchor:rise,eye:[-3.8,4.6,2.2],look:[40,-13,-1],fov:56,to:{eye:[-1.6,3.4,2],look:[44,-14,-.4],fov:46},over:18};
const one={anchor:table,eye:[-1.6,3.2,1.5],look:[1,-2.4,.4],fov:42,to:{eye:[-1.1,2.4,1.2],look:[1,-2.4,.4],fov:36},over:12};

export default [
  {id:'29-1',source:'29.story',beats:[
    {at:-1,shot:shot([gate],1,{cut:true,view:river}),gate:3.4},
    {at:0,shot:shot([gate],1,{cut:true,view:deck}),gate:2},
    {at:1,shot:shot([knight],1.24,{near:6,cut:true}),acts:[act(knight,taerok,'resolve')],gate:1},
    {at:2,shot:shot([gate],1,{cut:true,view:deck}),gate:1.2},
    {at:3,shot:shot([knight],1.16,{near:8,cut:true})},
    {at:4,shot:shot([field],1,{cut:true,view:ranks}),gate:2.4},
    {at:5,shot:shot([archer],1.16,{near:8,cut:true}),acts:[act(archer,dam,'point')]}]},
  {id:'29-2',source:'29.events.fallen',beats:[{at:0,shot:shot([foot],1,{cut:true,view:drop}),gate:2.2},{at:1,shot:shot([archer],1.16,{near:8,cut:true}),acts:[act(archer,foot,'point')]}]},
  {id:'29-3',source:'29.events.advance',beats:[{at:0,shot:shot([gate],1,{cut:true,view:order}),acts:[act(taerok,field,'resolve')],gate:1.8},{at:1,shot:shot([knight],1.18,{near:7,cut:true}),acts:[act(knight,taerok,'guard')]}]},
  {id:'29-9',source:'29.events.order',beats:[{at:0,shot:shot([gate],1,{cut:true,view:order}),acts:[act(taerok,field,'point')],gate:1.8},{at:1,shot:shot([mage],1.16,{near:8,cut:true}),acts:[act(mage,taerok,'point')]}]},
  {id:'29-10',source:'29.events.rear',beats:[{at:0,shot:shot([gate],1,{cut:true,view:order}),acts:[act(taerok,field,'point')],gate:1.8},{at:1,shot:shot([occultist],1.16,{near:8,cut:true})}]},
  {id:'29-4',source:'29.beats.taerok',beats:[{at:0,shot:shot([gate],1,{cut:true,view:deck}),gate:2.6},{at:1,shot:shot([gate],1,{cut:true,view:river}),gate:3.4},{at:2,shot:shot([occultist],1.2,{near:7,cut:true}),acts:[act(occultist,gate,'bowHead')],gate:1.4},{at:3,shot:shot([knight],1.24,{near:7,cut:true}),gate:1.4}]},
  {id:'29-5',source:'29.beats.mark',beats:[{at:0,shot:shot([mage],1.2,{near:7,cut:true}),acts:[act(mage,mark,'inspect')],gate:1},{at:1,shot:shot([mark],1,{cut:true,view:print}),gate:4.6},{at:2,shot:shot([archer],1.2,{near:7,cut:true})},{at:3,shot:shot([mage],1.26,{near:6,cut:true}),gate:1.4}]},
  {id:'29-6',source:'29.events.sunrise',beats:[{at:0,shot:shot([rise],1,{cut:true,view:dawn}),gate:5.4}]},
  {id:'29-7',source:'29.events.trace-table',beats:[{at:0,shot:shot([table],1,{cut:true,view:one}),gate:3}]},
  {id:'29-8',source:'29.outro',beats:[{at:0,shot:shot([knight],1.14,{near:8,cut:true}),gate:1.2},{at:1,shot:shot([gate],1,{cut:true,view:river}),gate:3}]},
];
