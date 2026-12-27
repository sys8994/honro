import {act,actor,anchor,archer,knight,mage,occultist,shot} from '../act2-cutscenes/kit.mjs';

const start=anchor('start'),shelf=anchor('shelf'),ledge=anchor('ledge'),arch=anchor('arch'),low=anchor('cave-low'),high=anchor('cave-high'),brow=anchor('brow'),exit=anchor('exit'),top=anchor('arch-top');
const beacon=anchor('trace-beacon'),pool=anchor('trace-pool'),wreck=anchor('trace-wreck'),knot=anchor('trace-knot');
const slipper=actor('slipper');
const gate={anchor:shelf,eye:[14,28,9],look:[-42,-1,6],fov:56,to:{eye:[2,24,8],look:[-44,0,6],fov:48},over:28};
const above={anchor:ledge,eye:[12,22,10],look:[0,0,0],fov:46,to:{eye:[8,18,8.6],look:[0,0,.4],fov:38},over:16};
const throughCave={anchor:low,eye:[4.6,8.4,3.2],look:[-1,-6,1.8],fov:46,to:{eye:[2.6,5.8,2.6],look:[-1,-7,1.8],fov:36},over:14};
const elsewhere={anchor:high,eye:[7,13,4.4],look:[-.4,-3,1.2],fov:48,to:{eye:[4,9.6,3.2],look:[-.4,-3,1.2],fov:36},over:14};
const under={anchor:top,eye:[7,-4,3.2],look:[-14,18,-8],fov:58,to:{eye:[5,-2.4,2.8],look:[-18,20,-8],fov:52},over:18};
const fire={anchor:beacon,eye:[-3.4,-4.6,2.6],look:[2,8,1.4],fov:52,to:{eye:[-2.2,-3.4,2.2],look:[-10,30,2.6],fov:44},over:20};
const small={anchor:pool,eye:[2.4,3.4,2.6],look:[-.4,-.4,0],fov:44,to:{eye:[1.4,2.6,2.0],look:[-.4,-.4,.1],fov:36},over:14};
const names={anchor:wreck,eye:[5,5.4,2.8],look:[-6,2.6,2],fov:50,to:{eye:[3.4,4.2,2.4],look:[-6,2.6,2.2],fov:42},over:16};
const red={anchor:knot,eye:[2.2,3.2,1.8],look:[1,1.2,.8],fov:46,to:{eye:[1.6,3.8,1.7],look:[-6,-4,3],fov:50},over:16};
const wood={anchor:exit,eye:[7,4.2,3],look:[-14,-2,1.6],fov:50,to:{eye:[4,3.2,2.4],look:[-16,-2,1.6],fov:42},over:18};
export default [
  {id:'34-1',source:'34.story',beats:[{at:-1,shot:shot([shelf],1,{cut:true,view:gate}),gate:6},{at:0,shot:shot([archer],1.2,{near:7,cut:true}),acts:[act(archer,arch,'pointFar')]},{at:1,shot:shot([knight],1.18,{near:8,cut:true})},{at:2,shot:shot([ledge],1,{cut:true,view:above}),gate:3},{at:3,shot:shot([mage],1.2,{near:7,cut:true})}]},
  {id:'34-2',source:'34.events.knot',beats:[{at:0,shot:shot([knot],1,{cut:true,view:red}),gate:3}]},
  {id:'34-3',source:'34.beats.arch',beats:[{at:0,shot:shot([slipper],1,{cut:true,view:throughCave}),gate:2.4},{at:1,shot:shot([knight],1.18,{near:8,cut:true})}]},
  {id:'34-4',source:'34.beats.cave',beats:[{at:0,shot:shot([low],1,{cut:true,view:throughCave}),gate:3},{at:1,shot:shot([brow],1,{cut:true,view:elsewhere}),gate:3},{at:2,shot:shot([knight],1.18,{near:7,cut:true})},{at:3,shot:shot([mage],1.22,{near:7,cut:true})},{at:4,shot:shot([occultist],1.2,{near:7,cut:true})}]},
  {id:'34-5',source:'34.events.under',beats:[{at:0,shot:shot([top],1,{cut:true,view:under}),gate:4}]},
  {id:'34-6',source:'34.events.beacon',beats:[{at:0,shot:shot([beacon],1,{cut:true,view:fire}),gate:4.4}]},
  {id:'34-7',source:'34.events.pool',beats:[{at:0,shot:shot([pool],1,{cut:true,view:small}),gate:3.6},{at:2,shot:shot([archer],1.24,{near:7,cut:true}),acts:[act(archer,pool,'bowHead')]}]},
  {id:'34-8',source:'34.events.wreck',beats:[{at:0,shot:shot([wreck],1,{cut:true,view:names}),gate:4}]},
  {id:'34-9',source:'34.outro',beats:[{at:0,shot:shot([exit],1,{cut:true,view:wood}),gate:3.4},{at:1,shot:shot([occultist],1.2,{near:7,cut:true})}]},
];
