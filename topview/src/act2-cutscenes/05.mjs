import {act,anchor,archer,knight,mage,occultist,shot} from './kit.mjs';

const start=anchor('start'),sluice=anchor('sluice');
// Water comes down across the hall, and by the wheel it goes up.
const falls={anchor:start,eye:[-1,3,2.6],look:[38,-19,2.6],fov:60,to:{eye:[1.2,1.8,2.4],look:[38,-19,3.6],fov:56},over:10};
const gate={anchor:sluice,eye:[.6,3.4,3],look:[10.6,14.6,0],fov:58,to:{eye:[1.2,4.2,2.7],look:[10.4,14,0],fov:54},over:8};
const crack={anchor:anchor('narrow-foot'),eye:[-2.4,6.6,1.9],look:[2,-10,4.4],fov:50,to:{eye:[-1.6,4.2,1.9],look:[2,-10,4.6],fov:44},over:9};
export default [
  {id:'15-1',source:'15.story',beats:[
    {at:-1,shot:shot([start],1,{cut:true,view:falls})},
    {at:0,shot:shot([mage,knight],1.1,{near:8,cut:true}),acts:[act(mage,anchor('trace-old-hoist'),'inspect')]},
    {at:1,shot:shot([archer],1.2,{near:7}),acts:[act(archer,sluice,'point')]},
    {at:2,shot:shot([knight,archer],1.14,{near:7,cut:true})},
    {at:3,shot:shot([archer],1.24,{near:6}),acts:[act(archer,sluice,'lower-bow')],gate:1},
  ]},
  {id:'15-2',source:'15.beats.sluice',beats:[
    {at:-1,shot:shot([sluice],1,{cut:true,view:gate})},
    {at:0,shot:shot([knight,sluice],1.12,{near:7,cut:true}),acts:[act(knight,sluice,'inspect')]},
    {at:1,shot:shot([mage,knight],1.1,{near:8})},
    {at:3,shot:shot([occultist],1,{cut:true,view:crack}),acts:[act(occultist,anchor('narrow-foot'),'point')],gate:2.2},
    {at:4,shot:shot([archer,occultist],1.1,{near:8,cut:true})},
  ]},
];
