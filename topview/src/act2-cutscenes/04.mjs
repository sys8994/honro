import {act,actor,anchor,archer,knight,mage,occultist,shot} from './kit.mjs';

const start=anchor('start'),home=anchor('lamp-house');
const gilchan=actor('npc-gilchan'),okbun=actor('npc-okbun'),mansu=actor('npc-mansu'),child=actor('npc-child');
// Lamps on three streets, one above another, in a mountain with nobody talking.
const streets={anchor:start,eye:[-1.6,.2,3.8],look:[-26,-44,7.4],fov:56,to:{eye:[-1.9,-.3,3.5],look:[-26.4,-44,7.4],fov:50},over:10};
const cold={anchor:anchor('door-a'),eye:[-3.6,6.6,2],look:[.5,-2.4,1.5],fov:44,to:{eye:[-3,5.6,1.9],look:[.4,-2.4,1.5],fov:40},over:8};
const upper={anchor:anchor('npc-gilchan'),eye:[5.6,8.6,2.4],look:[-1,-3,1.7],fov:46,to:{eye:[4.8,7.4,2.2],look:[-1,-3,1.6],fov:43},over:8};
const foot={anchor:anchor('npc-okbun'),eye:[2.6,2.6,1.3],look:[1,.1,.5],fov:38,to:{eye:[2.2,2.1,1.1],look:[1.1,.1,.4],fov:36},over:7};
const table={anchor:anchor('door-d'),eye:[2.6,5.4,1.8],look:[.4,-2.6,1.2],fov:44,over:1};
// The floor of the lamp house: hollows cut for something that is not here.
const floor={anchor:home,eye:[4.4,13.4,6.4],look:[-5.4,5.8,-.6],fov:50,to:{eye:[3.2,12.6,7.2],look:[-5.4,5.8,-.6],fov:48},over:9};
const gate={anchor:anchor('trace-steps'),eye:[-2.6,-4.4,4.6],look:[2.6,-32,10.4],fov:50,to:{eye:[-2.2,-5.4,4.9],look:[2.6,-32,10.8],fov:42},over:8};

export default [
  {id:'14-1',source:'14.story',beats:[
    {at:-1,shot:shot([start],1,{cut:true,view:streets})},
    {at:0,shot:shot([anchor('door-a')],1,{cut:true,view:cold}),acts:[act(occultist,anchor('door-a'),'point')],gate:2.2},
    {at:1,shot:shot([archer,occultist],1.14,{near:7,cut:true}),acts:[act(archer,anchor('door-a'),'inspect')]},
    {at:3,shot:shot([knight,archer],1.1,{near:8,cut:true}),acts:[act(knight,anchor('npc-gilchan'),'point')]},
    {at:4,shot:shot([start],1,{cut:true,view:streets}),acts:[act(mage,home,'staffSet')]},
  ]},
  {id:'14-2',source:'14.beats.gilchan',beats:[
    {at:-1,shot:shot([gilchan],1,{cut:true,view:upper})},
    {at:0,shot:shot([gilchan],1.22,{near:6,cut:true}),acts:[act(gilchan,archer,'recover')]},
    {at:2,shot:shot([archer,gilchan],1.16,{near:7}),acts:[act(archer,gilchan,'lower-bow')]},
    {at:4,shot:shot([gilchan],1,{cut:true,view:upper}),gate:1.6},
  ]},
  {id:'14-3',source:'14.beats.okbun',beats:[
    {at:-1,shot:shot([okbun,child],1.2,{near:6,cut:true})},
    {at:0,shot:shot([okbun,child],1.2,{near:6,cut:true})},
    {at:2,shot:shot([child],1,{cut:true,view:foot}),gate:1},
    {at:3,shot:shot([mage,child],1.2,{near:6,cut:true}),acts:[act(mage,child,'inspect')],gate:1.6},
    {at:4,shot:shot([child],1.3,{near:5})},
    {at:5,shot:shot([mage,child],1.2,{near:6})},
  ]},
  {id:'14-4',source:'14.beats.mansu',beats:[
    {at:-1,shot:shot([mansu],1.2,{near:6,cut:true})},
    {at:0,shot:shot([mansu],1.2,{near:6,cut:true})},
    {at:2,shot:shot([occultist,mansu],1.16,{near:7,cut:true}),acts:[act(occultist,mansu,'recover')]},
    {at:3,shot:shot([anchor('trace-steps')],1,{cut:true,view:gate}),gate:1.2},
  ]},
  {id:'14-5',source:'14.beats.gather',beats:[
    {at:-1,shot:shot([home],1.02,{near:12,cut:true})},
    {at:0,shot:shot([mansu,knight],1.08,{near:9,cut:true}),acts:[act(mansu,anchor('trace-steps'),'point')]},
    {at:1,shot:shot([home],1,{cut:true,view:floor}),acts:[act(knight,anchor('trace-well'),'inspect')],gate:2},
    {at:2,shot:shot([gilchan,mage],1.12,{near:8,cut:true})},
    {at:4,shot:shot([knight,occultist],1.2,{near:6,cut:true}),acts:[act(knight,occultist,'point'),act(occultist,knight,'recover')],gate:1.6},
    {at:5,shot:shot([occultist],1.3,{near:5})},
    {at:6,shot:shot([knight,occultist],1.12,{near:8})},
  ]},
  {id:'14-6',source:'14.outro',beats:[
    {at:0,shot:shot([child,archer],1.18,{near:6,cut:true})},
    {at:1,shot:shot([archer,child],1.18,{near:6}),acts:[act(archer,child,'lower-bow')]},
    {at:2,shot:shot([child],1.3,{near:5}),gate:.8},
  ]},
  {id:'14-7',source:'14.events.empty',beats:[{at:0,shot:shot([anchor('door-d')],1,{cut:true,view:table}),gate:1.4}]},
];
