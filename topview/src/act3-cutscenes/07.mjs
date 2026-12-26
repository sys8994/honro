import {act,anchor,archer,mage,shot} from '../act2-cutscenes/kit.mjs';

const south=anchor('south'),pillar=anchor('pillar'),north=anchor('north'),dark=anchor('dark'),mid=anchor('mid'),tree=anchor('tree'),top=anchor('top'),dock=anchor('dock'),exit=anchor('exit');
const gulf={anchor:south,eye:[-26,9,8.6],look:[6,-26,1.6],fov:58,to:{eye:[-20,7,9.6],look:[10,-28,2.4],fov:52},over:17};
const hung={anchor:south,eye:[-6,3.6,1.6],look:[1.4,-12,3.6],fov:52,to:{eye:[-5,2.4,1.5],look:[1.2,-12,2.8],fov:48},over:12};
const wall={anchor:mid,eye:[2,6,3.4],look:[-15,21,-1.6],fov:50,to:{eye:[.6,6.6,3],look:[-15,22,-1.6],fov:42},over:12};
const seam={anchor:tree,eye:[4.8,6.4,1.6],look:[-1,-3.4,3],fov:50,to:{eye:[3.4,4.8,1.4],look:[-.6,-3,2],fov:44},over:16};
const rows={anchor:dock,eye:[-10,8,3],look:[7,-6,.6],fov:52,to:{eye:[-7,7,2.6],look:[8,-6,.6],fov:48},over:12};
const away={anchor:exit,eye:[-5,9,2.6],look:[1.4,-6,2.4],fov:50,to:{eye:[-3.4,7,2.2],look:[1.4,-6,2.8],fov:46},over:12};
// The black place. Act 6 plays these three pictures again from where the other arrow left.
const alone={anchor:archer,eye:[1.1,3.3,1.5],look:[-.3,-2,1.25],fov:42,to:{eye:[.8,2.7,1.5],look:[-.3,-2,1.3],fov:36},over:12};
const incoming={anchor:archer,eye:[-2.6,1.7,1.35],look:[1.2,-.5,1.45],fov:44,to:{eye:[-2.4,1.5,1.4],look:[1.1,-.4,1.45],fov:41},over:6};
const loosed={anchor:archer,eye:[1.9,1.9,1.2],look:[-.5,-.6,1.45],fov:42,to:{eye:[3.4,4.6,1.7],look:[-.4,-.6,1.3],fov:40},over:11};

export default [
  {id:'27-1',source:'27.story',beats:[
    {at:-1,shot:shot([south],1,{cut:true,view:gulf}),gate:2.8},
    {at:0,shot:shot([archer],1.12,{near:8,cut:true}),acts:[act(archer,north,'point')],gate:1},
    {at:1,shot:shot([mage],1.16,{near:8,cut:true}),acts:[act(mage,south,'inspect')]},
    {at:2,shot:shot([south],1,{cut:true,view:hung}),gate:1.8}]},
  {id:'27-2',source:'27.events.lowered',beats:[{at:0,shot:shot([south],1,{cut:true,view:hung}),gate:2}]},
  {id:'27-9',source:'27.beats.across',beats:[{at:0,shot:shot([archer,mage],1.1,{near:8,cut:true})},{at:1,shot:shot([mage],1.16,{near:8,cut:true}),acts:[act(mage,dark,'point')]}]},
  {id:'27-3',source:'27.events.tracks',beats:[{at:0,shot:shot([dock],1,{cut:true,view:rows}),gate:1.8},{at:1,shot:shot([mage],1.16,{near:8,cut:true}),acts:[act(mage,dock,'inspect')]}]},
  {id:'27-4',source:'27.events.ledge',beats:[{at:0,shot:shot([mid],1,{cut:true,view:wall}),gate:1.6},{at:1,shot:shot([mage,archer],1.1,{near:8,cut:true})}]},
  {id:'27-void',source:'27.beats.dark',beats:[
    {at:0,shot:shot([archer],1,{cut:true,view:alone}),gate:3.4},
    {at:1,shot:shot([archer],1,{cut:true,view:incoming}),gate:2.6},
    {at:2,shot:shot([archer],1,{cut:true,view:loosed}),acts:[act(archer,anchor('over'),'brace')],gate:4}]},
  {id:'27-5',source:'27.events.back',beats:[{at:0,shot:shot([archer],1.2,{near:7,cut:true}),gate:1.4},{at:1,shot:shot([archer],1.3,{near:6}),gate:1.2},{at:2,shot:shot([mage],1.18,{near:7,cut:true}),gate:1.2},{at:3,shot:shot([archer],1.3,{near:6,cut:true}),acts:[act(archer,dark,'inspect')],gate:1.6}]},
  {id:'27-6',source:'27.events.tree',beats:[{at:0,shot:shot([tree],1,{cut:true,view:seam}),gate:4}]},
  {id:'27-7',source:'27.beats.top',beats:[{at:0,shot:shot([tree],1,{cut:true,view:seam}),gate:2},{at:1,shot:shot([exit],1,{cut:true,view:away}),gate:1.4}]},
  {id:'27-8',source:'27.outro',beats:[{at:0,shot:shot([exit],1,{cut:true,view:away}),gate:1.4},{at:1,shot:shot([mage,archer],1.12,{near:8,cut:true})}]},
];
