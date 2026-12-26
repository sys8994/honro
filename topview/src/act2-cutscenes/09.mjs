import {act,actor,anchor,archer,knight,mage,occultist,shot,spot} from './kit.mjs';

const start=anchor('start'),brother=anchor('brother'),sister=anchor('sister'),father=anchor('father'),old=anchor('old-soul'),mark=anchor('mark'),side=anchor('bell-side');
const mansu=actor('npc-mansu'),okbun=actor('npc-okbun'),gilchan=actor('npc-gilchan'),younger=actor('soul-brother'),elder=actor('soul-sister'),nobody=actor('soul-father'),bell=spot(60,58,1.2);
const past=n=>actor('cave-resident-old-'+n);
// Low over the water: the flames, and the flames again.
const water={anchor:start,eye:[-4,7.4,1.5],look:[-26,-9.6,3.4],fov:58,to:{eye:[-7.4,8.2,1.2],look:[-25,-9.6,3.6],fov:50},over:14};
const beside={anchor:brother,eye:[-5.4,4.4,1.7],look:[.2,-.4,.25],fov:40,to:{eye:[-4.6,3.8,1.5],look:[.2,-.4,.25],fov:38},over:14};
const across={anchor:sister,eye:[5.6,4.2,1.7],look:[-.1,-.4,.1],fov:38,to:{eye:[4.8,3.8,1.6],look:[-.1,-.4,.1],fov:36},over:14};
// He stands where the candles do not reach.
const apart={anchor:father,eye:[-7.2,3.4,2],look:[1,-.6,.5],fov:42,to:{eye:[-6,3.2,1.8],look:[1,-.6,.5],fov:38},over:12};
// The same frame when he has gone from it.
const empty={anchor:father,eye:[-6,3.2,1.8],look:[1,-.6,.5],fov:38,to:{eye:[-6.6,3.5,2],look:[1,-.6,.7],fov:46},over:12};
const crowd={anchor:old,eye:[-5.6,5.4,1.9],look:[.6,-2.6,.5],fov:46,to:{eye:[-4.4,5.2,1.8],look:[.6,-2.6,.5],fov:42},over:12};
const letters={anchor:mark,eye:[3,2.2,1.9],look:[-2.2,1.3,1.25],fov:42,to:{eye:[1.7,1.8,1.75],look:[-2.2,1.3,1.35],fov:36},over:10};
const last={anchor:brother,eye:[-7.6,8.4,2.2],look:[5,-5,3.6],fov:52,to:{eye:[-9.2,10,2.6],look:[5,-5,3.8],fov:52},over:16};

export default [
  {id:'19-1',source:'19.story',beats:[
    {at:-1,shot:shot([bell],1,{cut:true,view:water}),gate:6},
    {at:0,shot:shot([gilchan],1.16,{near:7,cut:true})},
    {at:1,shot:shot([occultist],1.2,{near:6,cut:true})},
    {at:2,shot:shot([mansu],1.2,{near:6,cut:true})},
    {at:3,shot:shot([occultist],1.24,{near:6,cut:true})},
  ]},
  {id:'19-2',source:'19.beats.brother',beats:[
    {at:0,shot:shot([mansu,younger],1,{cut:true,view:beside}),gate:1.2},
    {at:1,shot:shot([younger],1.24,{near:6,cut:true})},
    {at:2,shot:shot([mansu],1.26,{near:6,cut:true})},
    {at:3,shot:shot([younger],1.24,{near:6,cut:true})},
    {at:4,shot:shot([mansu,younger],1,{cut:true,view:beside}),gate:2.6},
    {at:6,shot:shot([mansu],1.2,{near:6,cut:true}),gone:[younger],gate:3},
  ]},
  {id:'19-3',source:'19.beats.sister',beats:[
    {at:0,shot:shot([okbun],1.24,{near:6,cut:true})},
    {at:1,shot:shot([okbun,elder],1,{cut:true,view:across})},
    {at:2,shot:shot([occultist,okbun],1.14,{near:7,cut:true}),gate:3},
    {at:3,shot:shot([elder],1.24,{near:6,cut:true}),gate:1.2},
    {at:4,shot:shot([okbun],1.28,{near:6,cut:true})},
    {at:5,shot:shot([okbun,elder],1,{cut:true,view:across})},
  ]},
  {id:'19-4',source:'19.beats.father',beats:[
    {at:0,shot:shot([nobody],1,{cut:true,view:apart})},
    {at:1,shot:shot([occultist,nobody],1.16,{near:7,cut:true}),acts:[act(occultist,nobody,'inspect')]},
    {at:2,shot:shot([nobody],1.24,{near:6,cut:true})},
    {at:3,shot:shot([archer],1.24,{near:6,cut:true}),acts:[act(archer,nobody,'lower-bow')]},
    {at:4,shot:shot([nobody],1,{cut:true,view:apart}),gate:3},
    {at:6,shot:shot([knight,nobody],1.14,{near:7,cut:true}),acts:[act(knight,nobody,'guard')]},
    {at:7,shot:shot([knight],1,{cut:true,view:empty}),gone:[nobody],gate:3.4},
  ]},
  {id:'19-5',source:'19.beats.old-soul',beats:[
    {at:0,shot:shot([old],1,{cut:true,view:crowd}),gate:2},
    {at:1,shot:shot([past(3)],1.2,{near:6,cut:true}),acts:[act(past(3),spot(30,40,8),'pointFar',0,{still:true})]},
    {at:2,shot:shot([old],1,{cut:true,view:crowd}),gate:2.4,
      acts:[act(past(1),spot(84,30,6),'pointFar',0,{still:true}),act(past(2),spot(40,80,2),'pointFar',0,{still:true}),act(past(3),spot(30,40,8),'pointFar',0,{still:true}),act(past(4),spot(60,12,20),'pointFar',0,{still:true}),act(past(5),spot(92,66,0),'pointFar',0,{still:true})]},
    {at:3,shot:shot([occultist],1.24,{near:6,cut:true})},
    {at:4,shot:shot([mage],1.2,{near:7,cut:true}),acts:[act(mage,old,'inspect')]},
  ]},
  {id:'19-6',source:'19.beats.mark',beats:[
    {at:0,shot:shot([mark],1,{cut:true,view:letters}),gate:1.6},
    {at:2,shot:shot([knight],1.2,{near:7,cut:true}),acts:[act(knight,mark,'inspect')]},
    {at:3,shot:shot([occultist,old],1.04,{near:9,cut:true}),acts:[act(occultist,old,'reach')]},
    {at:4,shot:shot([old],1,{cut:true,view:crowd}),gate:3.4,acts:[act(past(1),spot(84,30,6),'pointFar',0,{still:true}),act(past(4),spot(60,12,20),'pointFar',0,{still:true})]},
  ]},
  {id:'19-7',source:'19.outro',beats:[
    {at:0,shot:shot([mansu],1.2,{near:7,cut:true}),gate:1.4},
    {at:1,shot:shot([bell],1,{cut:true,view:last}),gate:4},
  ]},
];
