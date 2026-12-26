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

export default [
  {id:'16-1',source:'16.story',beats:[
    {at:-1,shot:shot([start],1,{cut:true,view:across}),gate:6.5},
    {at:0,shot:shot([archer,mage],1.06,{near:8,cut:true})},
    {at:1,shot:shot([knight],1,{cut:true,view:knees}),acts:[act(knight,anchor('npc-jeja'),'point')]},
    {at:2,shot:shot([jeja,nosung],1,{cut:true,view:lap}),acts:[act(nosung,jeja,'inspect')],gate:2.4},
    {at:3,shot:shot([occultist],1.24,{near:6,cut:true}),acts:[act(occultist,anchor('npc-jeja'),'point')]},
  ]},
  {id:'16-2',source:'16.events.gaze',beats:[
    {at:0,shot:shot([anchor('eye-west')],1,{cut:true,view:looks}),gate:3.6},
    {at:1,shot:shot([mage],1.16,{near:7,cut:true})},
  ]},
  {id:'16-3',source:'16.beats.jeja',beats:[
    {at:-1,shot:shot([jeja,nosung],1,{cut:true,view:lap})},
    {at:0,shot:shot([jeja,nosung],1.24,{near:6,cut:true})},
    {at:3,shot:shot([nosung,jeja],1.34,{near:5}),acts:[act(nosung,jeja,'inspect')],gate:3},
  ]},
  {id:'16-4',source:'16.beats.testimony',beats:[
    {at:-1,shot:shot([porch],1,{cut:true,view:hall})},
    {at:0,shot:shot([jeja,nosung],1.2,{near:6,cut:true})},
    {at:2,shot:shot([archer,jeja],1.12,{near:7,cut:true})},
    {at:3,shot:shot([jeja],1.3,{near:5,cut:true})},
    {at:4,shot:shot([jeja],1.42,{near:5}),gate:2.6},
    {at:5,shot:shot([knight,nosung],1.12,{near:7,cut:true})},
    {at:6,shot:shot([nosung],1.2,{near:6}),acts:[act(nosung,anchor('out'),'point')]},
  ]},
  {id:'16-5',source:'16.beats.record',beats:[
    {at:0,shot:shot([record],1,{cut:true,view:page}),gate:2},
    {at:1,shot:shot([archer],1.24,{near:6,cut:true}),acts:[act(archer,record,'inspect')]},
    // Whoever reads it aloud may be standing under the eaves: seen from the yard.
    {at:2,shot:shot([record],1,{cut:true,view:hall})},
    {at:4,shot:shot([record],1,{cut:true,view:hall}),gate:3.2},
    {at:5,shot:shot([mage],1.34,{near:6,cut:true}),acts:[act(mage,record,'inspect')],gate:4},
  ]},
  {id:'16-6',source:'16.outro',beats:[
    {at:0,shot:shot([mage,archer],1.08,{near:9,cut:true})},
    {at:1,shot:shot([mage],1.2,{near:7}),acts:[act(mage,anchor('out'),'point')],gate:1},
  ]},
];
