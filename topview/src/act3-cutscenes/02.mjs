import {act,anchor,archer,knight,mage,occultist,shot} from '../act2-cutscenes/kit.mjs';

const start=anchor('start'),yard=anchor('yard'),desk=anchor('desk'),garden=anchor('garden'),foot=anchor('store-foot'),door=anchor('door'),exit=anchor('exit');
// Rows of open books in blue air, and the lit house above them.
const rows={anchor:yard,eye:[-23,8,1.5],look:[8,-20,4.6],fov:46,to:{eye:[-20.6,6.4,2.6],look:[8,-20,4.4],fov:42},over:12};
const pages={anchor:yard,eye:[-13,2.4,1.1],look:[-6,-6,.4],fov:48,to:{eye:[-11,.6,1.4],look:[-6,-6,.5],fov:44},over:8};
const lamp={anchor:desk,eye:[5.4,3.6,1.9],look:[-1,-3,1],fov:46,to:{eye:[3.6,2.6,1.6],look:[-1,-3,.9],fov:38},over:14};
const paper={anchor:desk,eye:[1.2,.6,1.5],look:[-.6,-2.2,.45],fov:34,to:{eye:[.7,.2,1.35],look:[-.6,-2.2,.45],fov:30},over:14};
const red={anchor:garden,eye:[-8.4,3.6,2],look:[4,-5,3.4],fov:54,to:{eye:[-5.4,2.8,1.7],look:[4,-5,3.6],fov:48},over:13};
const aisle={anchor:foot,eye:[-1,9.6,2.3],look:[-26,10,1.6],fov:56,to:{eye:[-4.6,9.8,2.1],look:[-28,10,1.6],fov:50},over:10};

export default [
  {id:'22-1',source:'22.story',beats:[
    {at:-1,shot:shot([yard],1,{cut:true,view:rows}),gate:1.8},
    {at:0,shot:shot([archer],1.14,{near:8,cut:true}),acts:[act(archer,anchor('archive-front'),'point')]},
    {at:1,shot:shot([yard],1,{cut:true,view:pages}),acts:[act(occultist,yard,'inspect')],gate:1.4},
    {at:2,shot:shot([mage],1.14,{near:8,cut:true}),acts:[act(mage,yard,'point')]},
    {at:3,shot:shot([knight],1.14,{near:8}),acts:[act(knight,door,'point')]},
  ]},
  {id:'22-2',source:'22.beats.stairhead',beats:[{at:0,shot:shot([door],1.04,{cut:true}),gate:1}]},
  {id:'22-3',source:'22.events.below',beats:[{at:0,shot:shot([foot],1,{cut:true,view:aisle}),gate:1.8}]},
  {id:'22-4',source:'22.beats.records',beats:[
    {at:0,shot:shot([desk],1,{cut:true,view:lamp}),acts:[act(knight,desk,'inspect')],gate:1.4},
    {at:1,shot:shot([occultist],1.18,{near:7,cut:true}),acts:[act(occultist,desk,'inspect')]},
    {at:2,shot:shot([desk],1,{cut:true,view:paper}),gate:1.4},
    {at:3,shot:shot([archer],1.18,{near:7,cut:true})},
    {at:4,shot:shot([mage],1.16,{near:8,cut:true})},
    {at:5,shot:shot([archer],1.1,{near:9,cut:true}),acts:[act(archer,exit,'point')]},
    {at:6,shot:shot([knight],1.18,{near:7,cut:true})},
  ]},
  {id:'22-5',source:'22.events.garden',beats:[{at:0,shot:shot([garden],1,{cut:true,view:red}),gate:3.4}]},
  {id:'22-6',source:'22.outro',beats:[{at:0,shot:shot([occultist],1.12,{near:9,cut:true}),acts:[act(occultist,exit,'point')]},{at:2,shot:shot([knight],1.16,{near:8,cut:true}),gate:1.2}]},
];
