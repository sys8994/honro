import {act,anchor,archer,knight,mage,occultist,shot} from './kit.mjs';

const first=anchor('first-rock'),again=anchor('sign-b'),real=anchor('sign'),low=anchor('exit-low'),high=anchor('exit-high');
// The rock beside them, and over it, small in the white, the same three shapes.
const rock={anchor:first,eye:[6.4,6.6,1.5],look:[-2.4,-5.4,2.4],fov:46,to:{eye:[5.2,6,1.5],look:[-1.8,-5.4,2.6],fov:44},over:8};
const above={anchor:first,eye:[-3.2,7.4,2.2],look:[26,-24,9.5],fov:44,to:{eye:[-3,7,2.4],look:[25,-30,12.5],fov:36},over:8};
const shoe={anchor:real,eye:[1.5,1.5,1.05],look:[.4,-1.7,.12],fov:34,to:{eye:[1.2,1.0,.9],look:[.4,-1.7,.1],fov:32},over:7};
// The white goes down like water let out, and there is a hole in the mountain.
const sink={anchor:again,eye:[4,-5,8.5],look:[-8,40,-15],fov:52,to:{eye:[3,-3,9.5],look:[-8,40,-22],fov:48},over:9};
const stairs={anchor:low,eye:[5.4,8.9,4],look:[-.6,-2,1.4],fov:50,to:{eye:[4.6,7.8,3.6],look:[-.6,-2,1.2],fov:46},over:7};

export default [
  {id:'12-1',source:'12.story',beats:[
    {at:-1,shot:shot([first],1,{cut:true,view:rock})},
    {at:0,shot:shot([first],1,{cut:true,view:rock}),acts:[act(archer,first,'point')],gate:1.2},
    {at:1,shot:shot([mage,archer],1.12,{near:7,cut:true}),acts:[act(mage,archer,'staffSet')]},
    {at:2,shot:shot([first],1,{cut:true,view:above}),acts:[act(archer,again,'point')],gate:1.6},
    {at:3,shot:shot([mage,archer],1.14,{near:7,cut:true}),acts:[act(mage,first,'inspect')]},
    {at:4,shot:shot([occultist,archer],1.16,{near:7}),acts:[act(occultist,archer,'guard')]},
  ]},
  {id:'12-2',source:'12.beats.sign',beats:[
    {at:-1,shot:shot([real],1,{cut:true,view:shoe})},
    {at:0,shot:shot([real],1,{cut:true,view:shoe}),gate:1.4},
    {at:2,shot:shot([mage,archer],1.16,{near:7,cut:true}),acts:[act(mage,real,'inspect')]},
    {at:4,shot:shot([again],1,{cut:true,view:sink}),bell:.6,gate:3.4},
    {at:5,shot:shot([anchor('trace-cart'),occultist],1.02,{near:10,cut:true}),acts:[act(occultist,anchor('trace-cart'),'point')],gate:.8},
    {at:6,shot:shot([high,knight],.92,{near:22,cut:true}),acts:[act(knight,high,'guard')],gate:.8},
    {at:7,shot:shot([low],1,{cut:true,view:stairs}),acts:[act(archer,low,'point')],gate:1.4},
  ]},
  {id:'12-3',source:'12.outro',beats:[
    {at:0,shot:shot([archer,occultist],1.06,{near:8,cut:true}),acts:[act(archer,anchor('first-rock'),'lower-bow')]},
    {at:2,shot:shot([mage,occultist],1.14,{near:7,cut:true}),acts:[act(mage,occultist,'inspect')],gate:.8},
  ]},
];
