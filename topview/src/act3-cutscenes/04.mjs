import {act,anchor,archer,knight,mage,occultist,shot} from '../act2-cutscenes/kit.mjs';

const well=anchor('well'),pond=anchor('pond'),crest=anchor('crest'),garden=anchor('garden'),stair=anchor('under-exit'),door=anchor('lane-gate');
// Over the wet tiles, wall behind wall, to the red shrine at the back.
const roofs={anchor:well,eye:[-26,38,15],look:[6,-22,3],fov:46,to:{eye:[-18,34,12],look:[8,-30,4],fov:42},over:14};
const water={anchor:pond,eye:[4.6,12.4,1.7],look:[-11,-4,1.6],fov:50,to:{eye:[2.6,11.8,1.5],look:[-11,-4,1.8],fov:46},over:11};
const shrine={anchor:crest,eye:[3.6,8.4,1.2],look:[-.4,-6,3.2],fov:48,to:{eye:[2.2,6,1.4],look:[-.2,-6,2.6],fov:42},over:13};
const box={anchor:crest,eye:[-1.4,1.6,1.8],look:[.9,-1.8,.45],fov:38,to:{eye:[-.6,.9,1.5],look:[.9,-1.8,.5],fov:32},over:12};
const under={anchor:stair,eye:[-3.4,9,2.6],look:[.4,-6,1.8],fov:50,to:{eye:[-2.2,6.6,2],look:[.2,-6,1.6],fov:44},over:11};
const shut={anchor:door,eye:[-8,5,2],look:[8,-.4,1.8],fov:46,to:{eye:[-6,4,1.8],look:[8,-.4,1.8],fov:42},over:10};
const blossom={anchor:garden,eye:[5.6,5.6,1.3],look:[-4,-7,4.2],fov:50,to:{eye:[3.4,4.4,1.5],look:[-4,-7,4.6],fov:44},over:16};

export default [
  {id:'24-1',source:'24.story',beats:[
    {at:-1,shot:shot([well],1,{cut:true,view:roofs}),gate:2.4},
    {at:0,shot:shot([archer],1.14,{near:8,cut:true}),acts:[act(archer,well,'point')],gate:1},
    {at:1,shot:shot([knight],1.2,{near:7,cut:true}),gate:1.2},
    {at:2,shot:shot([occultist],1.16,{near:8,cut:true}),acts:[act(occultist,door,'point')]},
    {at:3,shot:shot([mage,knight],1.06,{near:9,cut:true})},
  ]},
  {id:'24-2',source:'24.events.stair',beats:[{at:0,shot:shot([stair],1,{cut:true,view:under}),gate:1.6}]},
  {id:'24-3',source:'24.events.door',beats:[{at:0,shot:shot([door],1,{cut:true,view:shut}),gate:1.4},{at:1,shot:shot([knight],1.16,{near:8,cut:true})}]},
  {id:'24-4',source:'24.beats.crest',beats:[
    {at:0,shot:shot([crest],1,{cut:true,view:shrine}),gate:2},
    {at:1,shot:shot([mage],1.16,{near:8,cut:true})},
    {at:2,shot:shot([crest],1,{cut:true,view:box}),acts:[act(knight,crest,'inspect')],gate:1.6},
    {at:3,shot:shot([occultist],1.18,{near:7,cut:true})},
    {at:4,shot:shot([knight],1.24,{near:7,cut:true}),gate:1.4},
  ]},
  {id:'24-5',source:'24.events.split',beats:[
    {at:0,shot:shot([knight],1.14,{near:8,cut:true})},
    {at:1,shot:shot([occultist],1.18,{near:7,cut:true})},
    {at:2,shot:shot([stair],1,{cut:true,view:under}),gate:1},
    {at:3,shot:shot([mage],1.16,{near:8,cut:true})},
    {at:4,shot:shot([knight],1.18,{near:8,cut:true})},
  ]},
  {id:'24-6',source:'24.events.plum',beats:[{at:0,shot:shot([garden],1,{cut:true,view:blossom}),gate:3}]},
  {id:'24-7',source:'24.outro',beats:[
    {at:0,shot:shot([archer],1.14,{near:8,cut:true})},
    {at:1,shot:shot([occultist],1.16,{near:8,cut:true})},
    {at:2,shot:shot([pond],1,{cut:true,view:water}),gate:2.6},
  ]},
];
