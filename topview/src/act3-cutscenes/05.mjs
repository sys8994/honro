import {act,anchor,archer,mage,shot} from '../act2-cutscenes/kit.mjs';

const window_=anchor('window'),house=anchor('house'),gutter=anchor('gutter'),east=anchor('east'),hall=anchor('corridor'),landing=anchor('landing');
// Over the pier and the black water to the ribs of the gate, the level stream between.
const basin={anchor:window_,eye:[-1.6,17,8.4],look:[-1.6,-36,5.4],fov:58,to:{eye:[-1.6,12,9.4],look:[-2,-40,7.4],fov:50},over:15};
const run={anchor:gutter,eye:[5,14,2.4],look:[34,6,-1],fov:58,to:{eye:[7,13,1.6],look:[36,7,-1],fov:52},over:12};
const drowned={anchor:house,eye:[1.8,1.6,3.6],look:[2.6,-11,-1.4],fov:52,to:{eye:[1.8,-.4,2.6],look:[2.4,-11,-1.8],fov:42},over:15};
const goods={anchor:east,eye:[-5.4,3.4,1.9],look:[5.2,-4,.9],fov:46,to:{eye:[-3.8,2.2,1.7],look:[5.2,-3.6,.9],fov:40},over:11};
const gate={anchor:hall,eye:[2.6,12,2],look:[-.4,-6,2.6],fov:54,to:{eye:[1,8,1.7],look:[0,-6,2.2],fov:48},over:12};

export default [
  {id:'25-1',source:'25.story',beats:[
    {at:-1,shot:shot([window_],1,{cut:true,view:basin}),gate:2.6},
    {at:0,shot:shot([archer],1.12,{near:8,cut:true}),acts:[act(archer,window_,'point')],gate:1},
    {at:1,shot:shot([mage],1.14,{near:8,cut:true}),acts:[act(mage,landing,'inspect')]},
    {at:2,shot:shot([hall],1,{cut:true,view:gate}),gate:1.8},
    {at:3,shot:shot([mage,archer],1.08,{near:9,cut:true})},
  ]},
  {id:'25-2',source:'25.events.water',beats:[{at:0,shot:shot([gutter],1,{cut:true,view:run}),gate:2.2},{at:1,shot:shot([mage],1.14,{near:8,cut:true})}]},
  {id:'25-3',source:'25.events.households',beats:[{at:0,shot:shot([east],1,{cut:true,view:goods}),acts:[act(archer,east,'inspect')],gate:1.6},{at:2,shot:shot([archer],1.18,{near:7,cut:true})}]},
  {id:'25-4',source:'25.events.house',beats:[{at:0,shot:shot([house],1,{cut:true,view:drowned}),gate:4}]},
  {id:'25-5',source:'25.beats.wheel',beats:[{at:0,shot:shot([gutter],1,{cut:true,view:run}),gate:3},{at:1,shot:shot([mage],1.14,{near:8,cut:true})}]},
  {id:'25-6',source:'25.beats.corridor',beats:[{at:0,shot:shot([hall],1,{cut:true,view:gate}),gate:1.6},{at:1,shot:shot([mage,archer],1.12,{near:8,cut:true})}]},
  {id:'25-7',source:'25.outro',beats:[{at:0,shot:shot([hall],1,{cut:true,view:gate}),gate:1.4},{at:1,shot:shot([mage,archer],1.12,{near:8,cut:true}),acts:[act(mage,anchor('exit'),'point')]}]},
];
