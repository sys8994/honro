import {act,actor,anchor,archer,knight,mage,occultist,shot} from './kit.mjs';

const start=anchor('start'),sluice=anchor('sluice'),mouth=anchor('cave-mouth'),summit=anchor('summit'),wheel=anchor('wheel');
const ungaek=actor('npc-ungaek');
// Water comes down across the hall, and by the wheel it goes up.
const falls={anchor:start,eye:[-1,4,3.6],look:[38,-19,3.6],fov:62,to:{eye:[-.2,3,3.4],look:[38,-19,3.6],fov:56},over:10};
const gate={anchor:sluice,eye:[.6,3.4,3],look:[10.6,14.6,0],fov:58,to:{eye:[1.2,4.2,2.7],look:[10.4,14,0],fov:54},over:8};
const crack={anchor:anchor('narrow-foot'),eye:[-2.4,6.6,1.9],look:[2,-10,4.4],fov:50,to:{eye:[-1.6,4.2,1.9],look:[2,-10,4.6],fov:44},over:9};
// Out of the rock at last. The lens stays in the mouth of the cave and lets the
// others walk into the light.
const open={anchor:mouth,eye:[-.6,1.5,2.2],look:[-27,-10.6,2.2],fov:64,to:{eye:[-3.2,.7,2.6],look:[-27,-10.6,2],fov:54},over:15};
const under={anchor:anchor('trace-pond'),eye:[9,9,3.6],look:[-10,-16,-1.2],fov:58,to:{eye:[7.4,8.4,3.2],look:[-10,-16,-.6],fov:54},over:12};
const board={anchor:anchor('ungaek'),eye:[5.4,4.2,1.9],look:[.2,-1.7,.8],fov:42,to:{eye:[4.6,3.6,1.7],look:[.2,-1.7,.7],fov:38},over:9};
const back={anchor:wheel,eye:[-3.6,-2.4,2.6],look:[19,11,.4],fov:56,to:{eye:[-3,-2,2.4],look:[19,11,.6],fov:50},over:12};
// Only the way in, and what is heard behind.
const inward={anchor:mouth,eye:[-3.4,-.8,1.8],look:[9,6.6,1.5],fov:46,to:{eye:[-2.2,-.2,1.75],look:[9,6.6,1.5],fov:42},over:8};
const wall={anchor:anchor('scratches'),eye:[-5,-3.4,2.6],look:[6.4,1.6,.9],fov:46,to:{eye:[-3.8,-2.8,2.3],look:[6.4,1.6,1],fov:42},over:8};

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
  {id:'15-3',source:'15.events.summit',beats:[
    {at:0,shot:shot([summit],1,{cut:true,view:open}),gate:4.5},
    {at:1,shot:shot([knight,archer],1.02,{near:9,cut:true})},
    {at:3,shot:shot([summit],1,{cut:true,view:under}),gate:2.4},
  ]},
  {id:'15-4',source:'15.events.ungaek',beats:[
    {at:0,shot:shot([ungaek],1,{cut:true,view:board}),gate:2.6},
    {at:1,shot:shot([occultist,ungaek],1.1,{near:7,cut:true}),acts:[act(occultist,ungaek,'inspect')]},
    {at:2,shot:shot([ungaek],1,{cut:true,view:board}),gate:1.4},
  ]},
  {id:'15-5',source:'15.beats.wheel',beats:[
    {at:0,shot:shot([wheel],1,{cut:true,view:back}),gate:4},
    {at:1,shot:shot([knight],1.12,{near:8,cut:true})},
    {at:2,shot:shot([occultist,archer],1.12,{near:7,cut:true})},
  ]},
  {id:'15-6',source:'15.events.stone',beats:[{at:0,shot:shot([mouth],1,{cut:true,view:inward}),gate:2.6}]},
  {id:'15-7',source:'15.events.scratches',beats:[
    {at:0,shot:shot([anchor('scratches')],1,{cut:true,view:wall}),gate:1.6},
    {at:1,shot:shot([occultist],1.2,{near:6,cut:true}),acts:[act(occultist,anchor('scratches'),'inspect')]},
  ]},
  {id:'15-8',source:'15.outro',beats:[
    {at:0,shot:shot([occultist,mage],1.08,{near:9,cut:true}),acts:[act(occultist,sluice,'inspect')]},
    {at:1,shot:shot([archer,occultist],1.12,{near:8}),gate:1},
  ]},
];
