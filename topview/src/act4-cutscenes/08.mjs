import {act,actor,anchor,archer,knight,mage,occultist,shot} from '../act2-cutscenes/kit.mjs';

const start=anchor('start'),hall=anchor('hall'),gulf=anchor('gulf'),far=anchor('far'),isle=anchor('isle'),perch=anchor('perch'),peg1=anchor('at-peg-1'),peg2=anchor('at-peg-2'),peg3=anchor('at-peg-3'),exit=anchor('exit'),view=anchor('wreck-view'),tide=anchor('tide'),mouth=anchor('mouth');
const bone=anchor('trace-bone'),window_=anchor('trace-window'),altar=anchor('trace-altar'),net=anchor('trace-net'),hearth=anchor('trace-hearth');
const dosik=actor('npc-dosik');
const glow={anchor:start,eye:[-4,4,3.4],look:[16,-8,.6],fov:56,to:{eye:[-2,2.6,2.8],look:[18,-9,.8],fov:46},over:26};
const gates={anchor:hall,eye:[-4,8,6],look:[9,-12,2],fov:60,to:{eye:[-2,5.4,4.6],look:[12,-13,2],fov:50},over:24};
const across={anchor:gulf,eye:[-3,3.4,3],look:[20,-8,1.6],fov:46,to:{eye:[-2.4,2.8,2.8],look:[22,-8.6,1.8],fov:28},over:26};
const four={anchor:far,eye:[-8,4.4,2.6],look:[-3.6,-1.6,1],fov:46,to:{eye:[-7,3.6,2.3],look:[-3.6,-1.8,1.1],fov:38},over:18};
const high={anchor:perch,eye:[5,-2.4,3.6],look:[2,16,-7],fov:58,to:{eye:[4,-1.6,3.2],look:[4,17,-7],fov:48},over:22};
const round={anchor:isle,eye:[-5,5,3.6],look:[6,-3,.4],fov:56,to:{eye:[-3.4,5,3],look:[8,-1,.6],fov:46},over:20};
const ship={anchor:view,eye:[-3,5,2.6],look:[1,-24,5],fov:56,to:{eye:[-1.6,2.6,2.2],look:[0,-25,6],fov:40},over:40};
const tall={anchor:exit,eye:[-5,8,3],look:[2,-16,4.4],fov:56,to:{eye:[-3,5,2.6],look:[1,-22,5],fov:46},over:28};
const stake=at=>({anchor:at,eye:[2.6,3.4,2],look:[-.6,-1,.6],fov:46,to:{eye:[1.8,2.6,1.7],look:[-.6,-1,.6],fov:38},over:16});
const small=(at,x=3.2,y=4)=>({anchor:at,eye:[x,y,2.4],look:[-1,-2,.6],fov:48,to:{eye:[x*.65,y*.75,2],look:[-1,-2.2,.6],fov:38},over:16});
export default [
  {id:'38-1',source:'38.story',beats:[{at:-1,shot:shot([start],1,{cut:true,view:glow}),gate:5},{at:0,shot:shot([archer],1.2,{near:7,cut:true})},{at:1,shot:shot([knight],1.18,{near:8,cut:true})},{at:2,shot:shot([occultist],1.2,{near:7,cut:true}),acts:[act(occultist,hall,'pointFar')]}]},
  {id:'38-2',source:'38.beats.hall',beats:[{at:0,shot:shot([hall],1,{cut:true,view:gates}),gate:5},{at:2,shot:shot([archer],1.3,{near:7,cut:true})}]},
  {id:'38-3',source:'38.beats.gulf',beats:[{at:0,shot:shot([far],1,{cut:true,view:across}),gate:4},{at:1,shot:shot([archer],1.2,{near:7,cut:true}),acts:[act(archer,far,'beckon')]},{at:2,shot:shot([dosik],1,{cut:true,view:four}),gate:3},{at:3,shot:shot([archer],1.24,{near:7,cut:true})},{at:4,shot:shot([knight],1.18,{near:8,cut:true})}]},
  {id:'38-4',source:'38.beats.far',beats:[{at:0,shot:shot([dosik],1,{cut:true,view:four}),gate:3},{at:1,shot:shot([archer],1.24,{near:7,cut:true})},{at:2,shot:shot([mage],1.2,{near:7,cut:true}),acts:[act(mage,isle,'pointFar')]},{at:3,shot:shot([knight],1.18,{near:8,cut:true})}]},
  {id:'38-5',source:'38.beats.at-peg-1',beats:[{at:0,shot:shot([peg1],1,{cut:true,view:stake(peg1)}),gate:3},{at:1,shot:shot([perch],1,{cut:true,view:high}),gate:3}]},
  {id:'38-6',source:'38.beats.at-peg-2',beats:[{at:0,shot:shot([peg2],1,{cut:true,view:stake(peg2)}),gate:3},{at:1,shot:shot([isle],1,{cut:true,view:round}),gate:3}]},
  {id:'38-7',source:'38.beats.at-peg-3',beats:[{at:0,shot:shot([peg3],1,{cut:true,view:stake(peg3)}),gate:3},{at:1,shot:shot([archer],1.2,{near:7,cut:true})},{at:2,shot:shot([far],1,{cut:true,view:across}),gate:3},{at:3,shot:shot([archer],1.3,{near:7,cut:true})},{at:4,shot:shot([far],1,{cut:true,view:across}),gate:3}]},
  {id:'38-8',source:'38.beats.cross',beats:[{at:0,shot:shot([far],1,{cut:true,view:small(far,-4,5)}),gate:3.4},{at:1,shot:shot([mouth],1,{cut:true,view:small(mouth,-6,7)}),gate:3}]},
  {id:'38-9',source:'38.events.gate-1',beats:[{at:0,shot:shot([perch],1,{cut:true,view:high}),gate:4},{at:1,shot:shot([knight],1.18,{near:8,cut:true})},{at:2,shot:shot([mage],1.2,{near:7,cut:true})}]},
  {id:'38-10',source:'38.events.gate-2',beats:[{at:0,shot:shot([isle],1,{cut:true,view:round}),gate:4}]},
  {id:'38-11',source:'38.events.gate-3',beats:[{at:0,shot:shot([tide],1,{cut:true,view:small(tide,-5,7)}),gate:4},{at:1,shot:shot([archer],1.2,{near:7,cut:true})},{at:2,shot:shot([mage],1.2,{near:7,cut:true})}]},
  {id:'38-12',source:'38.events.wreck',beats:[{at:0,shot:shot([view],1,{cut:true,view:ship}),gate:7},{at:1,shot:shot([archer],1.24,{near:7,cut:true})},{at:2,shot:shot([view],1,{cut:true,view:ship}),gate:3}]},
  {id:'38-13',source:'38.events.bone',beats:[{at:0,shot:shot([bone],1,{cut:true,view:small(bone,2.6,5)}),gate:4}]},
  {id:'38-14',source:'38.events.window',beats:[{at:0,shot:shot([window_],1,{cut:true,view:{anchor:window_,eye:[-4,-1,3],look:[24,8,-4],fov:54,to:{eye:[-3,-.6,2.8],look:[25,9,-4],fov:42},over:20}}),gate:4}]},
  {id:'38-15',source:'38.events.altar',beats:[{at:0,shot:shot([altar],1,{cut:true,view:small(altar,2.6,4.6)}),gate:3.4}]},
  {id:'38-16',source:'38.events.net',beats:[{at:0,shot:shot([net],1,{cut:true,view:small(net,3,4)}),gate:3}]},
  {id:'38-17',source:'38.events.hearth',beats:[{at:0,shot:shot([hearth],1,{cut:true,view:small(hearth,3,3.6)}),gate:3}]},
  {id:'38-18',source:'38.outro',beats:[{at:0,shot:shot([exit],1,{cut:true,view:tall}),gate:5},{at:1,shot:shot([archer],1.24,{near:7,cut:true})},{at:2,shot:shot([exit],1,{cut:true,view:tall}),gate:2}]},
];
