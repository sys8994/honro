import {act,actor,anchor,archer,knight,mage,occultist,shot} from './kit.mjs';

const man=actor('npc-resident-11'),top=anchor('falls-top'),shore=anchor('resident'),start=anchor('start');
// Up the whole valley: the water below, the white fall at the far end.
const valley={anchor:start,eye:[1.6,8.2,3.1],look:[-1.2,-60,7.5],fov:47,to:{eye:[.9,5.4,2.7],look:[-1.4,-60,8.6],fov:42},over:9};
// From behind him, over the pool he is walking into.
const drawn={anchor:shore,eye:[-1.4,8.6,2.2],look:[-4.8,-10,3.6],fov:44,to:{eye:[-1.3,7,1.9],look:[-4.8,-10,3.4],fov:42},over:8};
// Prints in the wet ground, and all of them point one way.
const prints={anchor:top,eye:[1.5,2.9,1.55],look:[-.5,-1.2,-.1],fov:46,to:{eye:[.9,1.2,1.7],look:[-2.2,-5.4,.1],fov:46},over:8};
const mountain={anchor:top,eye:[-1.6,3.6,1.7],look:[-7.4,-40,9.5],fov:46,to:{eye:[-1.9,2.4,2],look:[-7.6,-40,12],fov:42},over:10};

export default [
  {id:'11-1',source:'11.story',beats:[
    {at:-1,shot:shot([start],1,{cut:true,view:valley})},
    {at:0,shot:shot([start],1,{cut:true,view:valley}),acts:[act(archer,shore,'point')],after:2.1,next:shot([man],1,{cut:true,view:drawn}),gate:3},
    {at:1,shot:shot([man],1,{cut:true,view:drawn})},
    {at:2,shot:shot([occultist,archer],1.14,{near:7,cut:true}),acts:[act(occultist,anchor('knot-ford'),'point')],gate:.8},
    {at:3,shot:shot([archer,occultist],1.14,{near:7}),acts:[act(archer,anchor('knot-west'),'guard')]},
    {at:4,shot:shot([knight,archer],1.05,{near:9}),acts:[act(knight,anchor('knot-ford'),'guard',.5)],gate:.9},
  ]},
  {id:'11-2',source:'11.beats.resident',beats:[
    {at:0,shot:shot([man],1.24,{near:6,cut:true}),acts:[act(man,archer,'recover')],gate:1.1},
    {at:2,shot:shot([man,occultist],1.12,{near:8}),acts:[act(occultist,man,'reach')]},
    {at:3,shot:shot([man],1.24,{near:6}),acts:[act(man,anchor('falls-top'),'inspect')]},
  ]},
  {id:'11-3',source:'11.beats.falls-top',beats:[
    {at:-1,shot:shot([top],1,{cut:true,view:prints})},
    {at:0,shot:shot([top],1,{cut:true,view:prints}),acts:[act(archer,top,'inspect')],gate:1.2},
    {at:1,shot:shot([top],1,{cut:true,view:mountain}),bell:.82,gate:2.6},
    {at:2,shot:shot([mage,occultist],1.1,{near:8,cut:true}),acts:[act(mage,top,'staffSet')]},
    {at:3,shot:shot([occultist,mage],1.16,{near:7}),acts:[act(occultist,mage,'guard')]},
  ]},
  {id:'11-4',source:'11.outro',beats:[
    {at:0,shot:shot([knight,archer],1.08,{near:8,cut:true}),acts:[act(knight,anchor('start'),'point')]},
    {at:2,shot:shot([archer,mage,occultist],1,{near:10,cut:true}),acts:[act(archer,top,'resolve')],gate:.9},
  ]},
];
