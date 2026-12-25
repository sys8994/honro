import {act,actor,anchor,archer,knight,mage,occultist,shot,spot} from './kit.mjs';

const man=actor('npc-seokgong'),start=anchor('start'),gate=anchor('gate'),rope=spot(29,42.4,13);
// The mountain has gone down whole. One column of day, and at its edge the gate.
const pit={anchor:start,eye:[1.6,1.4,3.6],look:[36,-36,-11],fov:58,to:{eye:[3.4,-1.2,3.2],look:[38,-40,-12],fov:52},over:9};
// Up the rope: a man at the foot of it, and the frame it hangs from.
const slot={anchor:anchor('lift-bottom'),eye:[4.6,8.4,2.6],look:[-.4,-6.4,6.4],fov:54,to:{eye:[4,7.4,1.9],look:[-.3,-6,5.2],fov:50},over:8};
const hands={anchor:anchor('lift-bottom'),eye:[2.6,1.2,1.7],look:[.2,-2.5,1.1],fov:38,to:{eye:[2.2,.6,1.6],look:[.2,-2.5,1.1],fov:35},over:7};
// The stone in its niche, and the slab it holds up by weighing as much.
const balance={anchor:gate,eye:[-6.4,12.2,2.6],look:[1.6,-4,5.6],fov:56,to:{eye:[-5.2,10.6,2.8],look:[2.6,-4,6.2],fov:50},over:8};
const under={anchor:gate,eye:[-.6,6.6,1.3],look:[.6,-6.5,2.6],fov:52,to:{eye:[-.4,4.6,1.4],look:[.4,-6.5,2.4],fov:50},over:7};

const opened=[
    {at:-1,shot:shot([gate],1,{cut:true,view:balance})},
    {at:0,shot:shot([gate],1,{cut:true,view:balance}),until:{flag:'gate-open',max:4}},
    {at:1,shot:shot([gate],1,{cut:true,view:under}),acts:[act(knight,anchor('through'),'inspect')],gate:1},
    {at:2,shot:shot([mage,knight],1.12,{near:8,cut:true}),acts:[act(mage,anchor('through'),'staffSet')]},
];

export default [
  {id:'13-1',source:'13.story',beats:[
    {at:-1,shot:shot([start],1,{cut:true,view:pit})},
    {at:0,shot:shot([start],1,{cut:true,view:pit}),acts:[act(archer,anchor('lift-top'),'point')],gate:2},
    {at:1,shot:shot([rope],1,{cut:true,view:slot}),acts:[act(occultist,man,'point')],gate:1.4},
    {at:2,shot:shot([man],1,{cut:true,view:hands}),gate:.9},
    {at:3,shot:shot([knight,archer],1.12,{near:7,cut:true}),acts:[act(knight,man,'guard')]},
    {at:4,shot:shot([gate],1,{cut:true,view:balance}),acts:[act(mage,gate,'inspect')],gate:1.8},
    {at:5,shot:shot([archer,occultist],1.12,{near:8,cut:true}),acts:[act(archer,gate,'lower-bow')]},
  ]},
  {id:'13-2',source:'13.beats.mason',beats:[
    {at:-1,shot:shot([man],1.24,{near:6,cut:true})},
    {at:0,shot:shot([man],1.24,{near:6,cut:true}),gate:1.6},
    {at:1,shot:shot([man,archer],1.16,{near:7})},
    {at:3,shot:shot([gate],1,{cut:true,view:balance}),gate:1.2},
    {at:4,shot:shot([man,knight],1.14,{near:7,cut:true})},
    {at:6,shot:shot([knight,man],1.18,{near:7}),acts:[act(knight,man,'guard')],gate:.8},
    {at:7,shot:shot([man],1.2,{near:6}),acts:[act(man,knight,'lower-bow')],gate:.8},
  ]},
  {id:'13-3',source:'13.beats.gate',beats:opened},{id:'13-3b',source:'13.beats.gate:or',beats:opened},
  {id:'13-4',source:'13.outro',beats:[
    {at:0,shot:shot([gate],1,{cut:true,view:under}),gate:1},
    {at:2,shot:shot([mage,archer],1.1,{near:8,cut:true}),acts:[act(mage,gate,'inspect')]},
  ]},
];
