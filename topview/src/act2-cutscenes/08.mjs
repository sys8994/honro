import {act,actor,anchor,archer,knight,mage,occultist,shot,spot,walk} from './kit.mjs';

const start=anchor('start'),gap=anchor('bell-gap'),ledge=anchor('safe-ledge'),line=anchor('signal');
const keeper=actor('npc-yuheon'),a=actor('npc-trapped-a'),b=actor('npc-trapped-b'),c=actor('npc-trapped-c'),bell=spot(60,58,1.2);
// The bell is never shown as large as it is until somebody stands beside it.
const hall={anchor:start,eye:[13.4,-2,-1.6],look:[39,-11,-5.4],fov:64,to:{eye:[20.8,-4.6,-4.9],look:[39.6,-11,-4.6],fov:56},over:14};
const man={anchor:keeper,eye:[-8.6,8.6,1.3],look:[4.4,-10,5.6],fov:58,to:{eye:[-7,7,1.4],look:[3.8,-10,5],fov:52},over:12};
const lip={anchor:gap,eye:[1.8,6.6,1.7],look:[-.4,-4,1.1],fov:46,to:{eye:[1.2,4.4,1.5],look:[-.4,-4,.8],fov:42},over:9};
const lifted={anchor:bell,eye:[-15,19,4.4],look:[1,-2,5.4],fov:56,to:{eye:[-12.6,16.8,2.6],look:[1,-2,4.6],fov:52},over:9};
const cords={anchor:bell,eye:[14,17,2.4],look:[-5,-4,7.6],fov:58,to:{eye:[12.6,15.6,2.6],look:[-5,-4,8.4],fov:54},over:7};
const light={anchor:ledge,eye:[-4,5,1.8],look:[8,-7,1.6],fov:52,to:{eye:[-3.4,4.2,1.7],look:[8,-7,1.2],fov:46},over:9};
const skin={anchor:bell,eye:[-6.4,11,2.4],look:[.8,1,4.6],fov:44,to:{eye:[-5.4,10,2.6],look:[1.2,1,5.4],fov:40},over:9};
// The last one stays outside and does not follow him in.
const door={anchor:gap,eye:[-.2,9.6,1.5],look:[0,-6,2],fov:46,to:{eye:[-.2,8.8,1.5],look:[0,-6,1.8],fov:44},over:16};
const after={anchor:gap,eye:[-9,15,3.4],look:[2.6,-8,5.4],fov:56,to:{eye:[-10,17,4],look:[2.6,-8,5.4],fov:56},over:16};

const raised=[
    {at:-1,shot:shot([bell],1,{cut:true,view:lifted})},
    {at:0,shot:shot([bell],1,{cut:true,view:lifted}),gate:4.4},
    {at:1,shot:shot([a,b,c],1.14,{near:7,cut:true}),gate:1},
    {at:2,shot:shot([ledge],1,{cut:true,view:light}),acts:[act(knight,ledge,'point')]},
];

export default [
  {id:'18-1',source:'18.story',beats:[
    {at:-1,shot:shot([start],1,{cut:true,view:hall}),gate:6},
    {at:0,shot:shot([keeper],1,{cut:true,view:man}),gate:2.4},
    {at:1,shot:shot([keeper],1.2,{near:7,cut:true})},
    {at:2,shot:shot([knight,archer],1.08,{near:8,cut:true}),acts:[act(knight,gap,'point')]},
    {at:3,shot:shot([gap],1,{cut:true,view:lip}),gate:1.4},
    {at:4,shot:shot([keeper],1,{cut:true,view:man})},
    {at:5,shot:shot([occultist],1.24,{near:6,cut:true}),acts:[act(occultist,keeper,'guard')]},
    {at:6,shot:shot([keeper],1.3,{near:6,cut:true}),gate:1.6},
  ]},
  {id:'18-2',source:'18.events.cord',beats:[
    {at:0,shot:shot([bell],1,{cut:true,view:cords}),gate:2.4},
    {at:1,shot:shot([keeper],1.24,{near:6,cut:true})},
  ]},
  {id:'18-3',source:'18.beats.signal',beats:[
    {at:0,shot:shot([line],1.1,{near:8,cut:true}),gate:2.4},
    {at:1,shot:shot([bell],1,{cut:true,view:cords})},
  ]},
  {id:'18-4',source:'18.beats.lift',beats:raised},{id:'18-4b',source:'18.beats.lift:or',beats:raised},
  {id:'18-5',source:'18.events.ringing',beats:[
    {at:0,shot:shot([bell],1,{cut:true,view:skin}),gate:2.6},
    {at:1,shot:shot([mage],1.2,{near:7,cut:true}),acts:[act(mage,bell,'staffSet')]},
  ]},
  {id:'18-6',source:'18.events.vanished',beats:[
    {at:0,shot:shot([bell],1,{cut:true,view:skin}),gate:2.6},
    {at:1,shot:shot([archer],1.24,{near:6,cut:true}),acts:[act(archer,bell,'lower-bow')],gate:1.2},
  ]},
  {id:'18-7',source:'18.beats.keeper',beats:[
    {at:0,shot:shot([keeper],1.3,{near:6,cut:true}),gate:2},
    {at:2,shot:shot([archer,keeper],1.14,{near:7,cut:true}),acts:[act(archer,keeper,'lower-bow')]},
  ]},
  {id:'18-8',source:'18.beats.chock',beats:[
    {at:0,shot:shot([gap],1,{cut:true,view:lip}),acts:[act(mage,gap,'inspect')]},
    {at:1,shot:shot([knight,mage],1.1,{near:8,cut:true})},
    {at:2,shot:shot([archer,occultist,knight],1.02,{near:9,cut:true}),gate:2.6},
    {at:3,shot:shot([keeper],1.22,{near:7,cut:true}),walk:[walk(keeper,anchor('stands'),{speed:.7})],gate:2.6},
    {at:4,shot:shot([archer,keeper],1.14,{near:7,cut:true})},
    {at:5,shot:shot([gap],1,{cut:true,view:door}),walk:[walk(keeper,gap)],gate:4.4},
    {at:6,shot:shot([bell],1,{cut:true,view:after}),gate:5},
    {at:7,shot:shot([bell],1,{cut:true,view:after}),gate:3.4},
  ]},
  {id:'18-9',source:'18.outro',beats:[
    {at:0,shot:shot([occultist],1.24,{near:6,cut:true}),acts:[act(occultist,bell,'reach')],gate:1.4},
    {at:2,shot:shot([a,b,c],1.14,{near:7,cut:true})},
    {at:3,shot:shot([bell],1,{cut:true,view:after}),gate:3},
  ]},
];
