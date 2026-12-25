import {act,actor,anchor,archer,knight,mage,occultist,shot,spot} from './kit.mjs';

const start=anchor('start'),seat=anchor('repair'),pit=anchor('axle'),out=anchor('out');
const mason=actor('npc-seokgong'),son=actor('npc-gilchan'),drum=spot(54,42.4,2.4);
// The frame first, whole, with nothing under it; then how small a man stands by it.
const works={anchor:start,eye:[19,-9.4,1.5],look:[28,-46,4.6],fov:62,to:{eye:[21.6,-12.4,1.3],look:[27.6,-46,6],fov:54},over:12};
const down={anchor:pit,eye:[3.4,9.2,10.4],look:[.8,-1.4,-.4],fov:52,to:{eye:[3,7.8,8.6],look:[1,-1.4,-.4],fov:46},over:9};
const hung={anchor:anchor('rock-b'),eye:[-9.4,12.6,2.6],look:[1,-3,6.4],fov:56,to:{eye:[-8,11,2.4],look:[.8,-3,7.2],fov:50},over:8};
const cloth={anchor:pit,eye:[4.2,3.6,1.5],look:[.6,-1.4,.3],fov:42,to:{eye:[3.2,2.6,1.2],look:[.8,-1.4,.3],fov:38},over:8};
const wheel={anchor:drum,eye:[2.6,12.4,1.4],look:[-.2,-.8,8.6],fov:66,to:{eye:[1.6,9.8,1.8],look:[-.1,-.6,11.2],fov:62},over:11};
const wedge={anchor:seat,eye:[4.8,5.2,1.8],look:[-.4,-1.6,1],fov:44,to:{eye:[4,4.4,1.7],look:[-.4,-1.6,1],fov:40},over:8};
// The wall that somebody is behind.
const wall={anchor:seat,eye:[1.6,7.6,2.2],look:[-6.4,-18,6.6],fov:46,to:{eye:[.6,3.4,2.4],look:[-7,-18,8],fov:42},over:9};
const door={anchor:out,eye:[-8.6,6.4,2.4],look:[3,-5,1.4],fov:46,to:{eye:[-7.4,5.4,2.2],look:[3,-5,1.3],fov:42},over:8};

export default [
  {id:'17-1',source:'17.story',beats:[
    {at:-1,shot:shot([start],1,{cut:true,view:works}),gate:4.5},
    {at:0,shot:shot([mason,son],1.14,{near:7,cut:true}),acts:[act(mason,seat,'point')]},
    {at:1,shot:shot([son,mason],1.2,{near:6})},
    {at:3,shot:shot([pit],1,{cut:true,view:down}),acts:[act(knight,pit,'point')],gate:1.6},
    {at:4,shot:shot([mage],1,{cut:true,view:hung}),acts:[act(mage,anchor('rock-b'),'point')],gate:1.6},
  ]},
  {id:'17-2',source:'17.beats.axle',beats:[
    {at:0,shot:shot([pit],1,{cut:true,view:cloth}),gate:1.8},
    {at:1,shot:shot([knight],1.2,{near:6,cut:true}),acts:[act(knight,pit,'inspect')]},
    {at:2,shot:shot([mason],1.3,{near:5,cut:true}),gate:1.4},
  ]},
  {id:'17-3',source:'17.beats.repair:start',beats:[
    {at:0,shot:shot([seat],1,{cut:true,view:wedge}),acts:[act(mason,son,'point')]},
    {at:1,shot:shot([knight,archer],1.08,{near:8,cut:true}),acts:[act(knight,anchor('rock-c'),'guard')]},
  ]},
  {id:'17-4',source:'17.beats.repair:1',beats:[
    {at:0,shot:shot([seat],1,{cut:true,view:wedge}),gate:1},
    {at:1,shot:shot([mason,son],1.24,{near:6,cut:true})},
  ]},
  {id:'17-5',source:'17.beats.repair:2',beats:[
    {at:0,shot:shot([seat],1,{cut:true,view:wall}),gate:3.4},
    {at:1,shot:shot([son,mason],1.24,{near:6,cut:true})},
    {at:2,shot:shot([occultist],1.3,{near:6,cut:true})},
  ]},
  {id:'17-6',source:'17.beats.repair',beats:[
    {at:-1,shot:shot([drum],1,{cut:true,view:wheel})},
    {at:0,shot:shot([drum],1,{cut:true,view:wheel}),gate:4.2},
    {at:1,shot:shot([mason],1.26,{near:6,cut:true})},
    {at:2,shot:shot([mason],1.36,{near:5}),gate:1.6},
    {at:3,shot:shot([son,mason],1.24,{near:6,cut:true}),acts:[act(son,mason,'reach')],gate:2},
  ]},
  {id:'17-7',source:'17.events.stopped',beats:[
    {at:0,shot:shot([mason,son],1.16,{near:7,cut:true})},
    {at:1,shot:shot([son,mason],1.24,{near:6}),acts:[act(son,mason,'guard')]},
  ]},
  {id:'17-8',source:'17.outro',beats:[
    {at:0,shot:shot([out],1,{cut:true,view:door}),acts:[act(knight,out,'point')]},
    {at:1,shot:shot([mason,son],1.14,{near:7,cut:true}),gate:1},
  ]},
];
