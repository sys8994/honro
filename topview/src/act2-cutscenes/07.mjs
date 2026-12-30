import {act,actor,anchor,archer,knight,mage,occultist,shot} from './kit.mjs';

const start=anchor('start'),porch=anchor('hall-porch'),record=anchor('record');
const jeja=actor('npc-jeja'),nosung=actor('npc-nosung');
// The first look. The lens never says how far the floor is; it only finds, across
// the dark, that somebody is looking back.
const across={anchor:start,eye:[-2,7.4,3.2],look:[-5.4,-60,13.5],fov:50,to:{eye:[-3.4,1.6,2.6],look:[-5.4,-60,19],fov:36},over:15};
const knees={anchor:start,eye:[1.4,-1,3.4],look:[4,-56,4.2],fov:26,to:{eye:[1,-2,3.2],look:[4,-56,3.6],fov:22},over:10};
// Two people as they are up there: small, on a knee as wide as a yard.
const lap={anchor:actor('npc-jeja'),eye:[7.6,8.4,3.4],look:[-4.6,-3.4,2.4],fov:52,to:{eye:[6.6,7.6,3.1],look:[-4.2,-3.2,1.8],fov:46},over:12};
const looks={anchor:anchor('eye-west'),eye:[-6,13,2.2],look:[13,-8,22],fov:56,to:{eye:[-5,11.6,2.2],look:[13,-8,24.6],fov:46},over:10};
const hall={anchor:porch,eye:[-15,-5.6,3.4],look:[2.6,7,1.6],fov:48,to:{eye:[-13,-5.2,3],look:[2.4,6,1.4],fov:42},over:12};
const page={anchor:record,eye:[-3.2,-3.4,2.1],look:[.4,1.8,.8],fov:42,to:{eye:[-2.4,-2.8,1.9],look:[.4,1.6,.7],fov:38},over:9};

const mason=actor('npc-seokgong'),son=actor('npc-gilchan'),seat=anchor('repair'),pit=anchor('axle');
const scratches={anchor:start,eye:[-1.7,1.1,2.45],look:[-3.5,3.5,1.26],fov:35,to:{eye:[-2,1.7,2.14],look:[-3.5,3.5,1.36],fov:32},over:7};
const cloth={anchor:pit,eye:[2.6,2,3.2],look:[-.3,-.9,.15],fov:42};
const gear={anchor:seat,eye:[-3,7,2.4],look:[.7,-3.8,4.2],fov:54};
const wedge={anchor:seat,eye:[4.8,5.2,1.8],look:[-.4,-1.6,1],fov:44,to:{eye:[4,4.4,1.7],look:[-.4,-1.6,1],fov:40},over:8};
// The wall that somebody is behind.
const wall={anchor:seat,eye:[1.6,7.6,2.2],look:[-6.4,-18,6.6],fov:46,to:{eye:[.6,3.4,2.4],look:[-7,-18,8],fov:42},over:9};
export default [
  {id:'17-1',source:'17.story',beats:[
    {at:0,shot:shot([start],1,{view:scratches,cut:true}),gate:3.1},
    {at:1,shot:shot([occultist],1.2,{near:6,cut:true})},
    {at:2,shot:shot([mage,archer],1.06,{near:8,cut:true}),gate:2.4},
    {at:5,shot:shot([mage],1.2,{near:6}),gate:1.8},
    {at:6,shot:shot([start],1,{cut:true,view:across}),gate:6.5},
    {at:7,shot:shot([archer,mage],1.06,{near:8,cut:true})},
    {at:8,shot:shot([knight],1,{cut:true,view:knees}),acts:[act(knight,anchor('npc-jeja'),'point')]},
    {at:9,shot:shot([jeja,nosung],1,{cut:true,view:lap}),acts:[act(nosung,jeja,'inspect')],gate:2.4},
    {at:10,shot:shot([occultist],1.24,{near:6,cut:true}),acts:[act(occultist,anchor('npc-jeja'),'point')]},
  ]},
  {id:'17-2',source:'17.events.gaze',beats:[
    {at:0,shot:shot([anchor('eye-west')],1,{cut:true,view:looks}),gate:3.6},
    {at:1,shot:shot([mage],1.16,{near:7,cut:true})},
  ]},
  {id:'17-3',source:'17.beats.jeja',beats:[
    {at:-1,shot:shot([jeja,nosung],1,{cut:true,view:lap})},
    {at:0,shot:shot([jeja,nosung],1.24,{near:6,cut:true})},
    {at:3,shot:shot([nosung,jeja],1.34,{near:5}),acts:[act(nosung,jeja,'inspect')],gate:3},
  ]},
  {id:'17-4',source:'17.beats.testimony',beats:[
    {at:-1,shot:shot([nosung,jeja],1,{near:8,cut:true})},
    {at:0,shot:shot([jeja,nosung],1.2,{near:6,cut:true})},
    {at:2,shot:shot([archer,jeja],1.12,{near:7,cut:true})},
    {at:3,shot:shot([jeja],1.3,{near:5,cut:true})},
    {at:4,shot:shot([jeja],1.42,{near:5}),gate:2.6},
    {at:5,shot:shot([knight,nosung],1.12,{near:7,cut:true})},
    {at:6,shot:shot([nosung],1.2,{near:6}),acts:[act(nosung,record,'point')]},
  ]},
  {id:'17-5',source:'17.beats.record',beats:[
    {at:0,shot:shot([record],1,{cut:true,view:page}),gate:2},
    {at:1,shot:shot([archer],1.24,{near:6,cut:true}),acts:[act(archer,record,'inspect')]},
    // Whoever reads it aloud may be standing under the eaves: seen from the yard.
    {at:2,shot:shot([record],1,{cut:true,view:hall})},
    {at:4,shot:shot([record],1,{cut:true,view:hall}),gate:3.2},
    {at:5,shot:shot([mage],1.34,{near:6,cut:true}),acts:[act(mage,record,'inspect')],gate:4},
    {at:6,shot:shot([archer,mage],1.15,{near:7,cut:true})},
    {at:10,shot:shot([mason,son],1.18,{near:6,cut:true})},
  ]},
  {id:'17-6',source:'17.beats.axle',beats:[
    {at:0,shot:shot([pit],1,{cut:true,view:cloth}),gate:2},
    {at:1,shot:shot([knight],1.2,{near:6,cut:true}),acts:[act(knight,pit,'inspect')]},
    {at:2,shot:shot([mason],1.3,{near:5,cut:true}),gate:1.4},
  ]},
  {id:'17-7',source:'17.beats.repair',beats:[
    {at:0,shot:shot([mason,son],1.14,{near:6,cut:true}),acts:[act(mason,son,'point')]},
    {at:1,shot:shot([seat],1,{cut:true,view:wedge}),gate:1},
    {at:3,shot:shot([seat],1,{cut:true,view:wall}),placeCue:'knocks',gate:3.4},
    {at:4,shot:shot([son,mason],1.24,{near:6,cut:true})},
    {at:5,shot:shot([occultist],1.3,{near:6,cut:true})},
    {at:6,shot:shot([seat],1,{cut:true,view:gear}),gate:3.2},
    {at:7,shot:shot([mason],1.26,{near:6,cut:true})},
    {at:8,shot:shot([mason],1.36,{near:5}),gate:1.6},
    {at:9,shot:shot([son,mason],1.24,{near:6,cut:true}),acts:[act(son,mason,'reach')],gate:2},
  ]},
  {id:'17-8',source:'17.outro',beats:[
    {at:0,shot:shot([knight],1.12,{near:6,cut:true})},
    {at:1,shot:shot([mason,son],1.14,{near:7,cut:true}),gate:1},
  ]},
];
