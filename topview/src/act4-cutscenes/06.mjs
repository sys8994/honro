import {act,anchor,archer,knight,mage,occultist,shot} from '../act2-cutscenes/kit.mjs';

const start=anchor('start'),gate=anchor('gate'),door=anchor('door'),tree=anchor('tree'),big=anchor('big'),numbers=anchor('numbers'),west=anchor('west'),view=anchor('view'),exit=anchor('exit');
const pit=anchor('trace-pit'),graves=anchor('trace-graves'),cellar=anchor('trace-cellar'),behind=anchor('trace-behind'),paddy=anchor('trace-paddy'),wash=anchor('trace-wash'),bier=anchor('trace-bier');
const whole={anchor:start,eye:[4,10,8],look:[-64,-52,6],fov:60,to:{eye:[-4,8,6.4],look:[-84,-96,30],fov:50},over:36};
const foot={anchor:exit,eye:[-3,14,2.6],look:[16,-60,24],fov:60,to:{eye:[-2,11,2.2],look:[18,-60,42],fov:58},over:30};
const knock={anchor:door,eye:[3.6,4.8,2.2],look:[-.2,-2,.9],fov:46,to:{eye:[2.4,3.9,1.9],look:[-.2,-2.4,.6],fov:40},over:14};
const crown={anchor:tree,eye:[5,9.4,2.2],look:[-.6,-4,5],fov:58,to:{eye:[3.4,8.6,2],look:[-.6,-4,3.4],fov:50},over:20};
const posts={anchor:numbers,eye:[2.8,4.6,2.1],look:[-.4,-3,1.5],fov:46,to:{eye:[1.6,3.2,1.8],look:[-.2,-3,1.5],fov:36},over:18};
const road={anchor:west,eye:[8,5,4.2],look:[-13,-6,2.4],fov:54,to:{eye:[5.4,4,3.4],look:[-13,-7,2.8],fov:42},over:18};
const back={anchor:view,eye:[-5.6,-3,5],look:[52,6,-9],fov:54,to:{eye:[-4.4,-2,4.4],look:[54,5,-10],fov:44},over:30};
const heap={anchor:pit,eye:[4.4,5,2.8],look:[-.6,-2.6,.7],fov:48,to:{eye:[2.8,3.8,2.2],look:[-.6,-2.8,.7],fov:38},over:16};
const mounds={anchor:graves,eye:[5.4,4.8,2.6],look:[-1.4,-1.8,.4],fov:48,to:{eye:[3.6,3.8,2.1],look:[-1.4,-1.8,.4],fov:40},over:16};
const under={anchor:cellar,eye:[3,3.6,1.8],look:[-1.2,-1.6,.3],fov:46,to:{eye:[1.8,2.6,1.4],look:[-1,-1.6,.2],fov:36},over:16};
const all={anchor:behind,eye:[-2.4,-3.2,3],look:[-10,30,-10],fov:58,to:{eye:[-1.6,-2.4,2.6],look:[-12,32,-11],fov:48},over:24};
const field={anchor:paddy,eye:[-4,4.6,2.6],look:[4,0,.8],fov:50,to:{eye:[-2.6,3.8,2.2],look:[4.6,-.4,.9],fov:42},over:18};
const line={anchor:wash,eye:[3,4.4,2.4],look:[-6,-1.4,.8],fov:50,to:{eye:[1.4,4,2.1],look:[-7,-1.8,.9],fov:42},over:18};
const bierView={anchor:bier,eye:[4,5,2.4],look:[0,-3.4,1.4],fov:48,to:{eye:[2.4,4,2],look:[.2,-3.6,1.3],fov:40},over:16};
const sea={anchor:exit,eye:[4.6,4.4,3],look:[-9,-9,1.8],fov:52,to:{eye:[3,3,2.4],look:[-10,-11,2],fov:42},over:20};
export default [
  {id:'36-1',source:'36.story',beats:[{at:-1,shot:shot([start],1,{cut:true,view:whole}),gate:7},{at:0,shot:shot([knight],1.18,{near:7,cut:true}),acts:[act(knight,gate,'pointFar')]},{at:1,shot:shot([archer],1.2,{near:7,cut:true})},{at:2,shot:shot([occultist],1.22,{near:7,cut:true})},{at:3,shot:shot([knight],1.18,{near:8,cut:true})}]},
  {id:'36-2',source:'36.beats.door',beats:[{at:0,shot:shot([door],1,{cut:true,view:knock}),gate:4.4},{at:1,shot:shot([knight],1.24,{near:7,cut:true})},{at:2,shot:shot([archer],1.2,{near:7,cut:true})},{at:3,shot:shot([knight],1.24,{near:7,cut:true}),acts:[act(knight,door,'bowHead')],gate:3},{at:4,shot:shot([door],1,{cut:true,view:knock}),gate:2.6},{at:5,shot:shot([occultist],1.22,{near:7,cut:true})}]},
  {id:'36-3',source:'36.beats.tree',beats:[{at:0,shot:shot([tree],1,{cut:true,view:crown}),gate:4},{at:1,shot:shot([archer],1.22,{near:7,cut:true})},{at:2,shot:shot([mage],1.2,{near:7,cut:true}),acts:[act(mage,big,'pointFar')]}]},
  {id:'36-4',source:'36.beats.numbers',beats:[{at:0,shot:shot([numbers],1,{cut:true,view:posts}),gate:4.4},{at:1,shot:shot([knight],1.26,{near:7,cut:true}),acts:[act(knight,numbers,'bowHead')]},{at:2,shot:shot([mage],1.2,{near:7,cut:true})},{at:3,shot:shot([knight],1.24,{near:7,cut:true})},{at:4,shot:shot([west],1,{cut:true,view:road}),gate:3.4}]},
  {id:'36-5',source:'36.events.view',beats:[{at:0,shot:shot([view],1,{cut:true,view:back}),gate:6}]},
  {id:'36-6',source:'36.events.view-dark',beats:[{at:0,shot:shot([view],1,{cut:true,view:back}),gate:5}]},
  {id:'36-7',source:'36.events.pit',beats:[{at:0,shot:shot([pit],1,{cut:true,view:heap}),gate:3.6}]},
  {id:'36-8',source:'36.events.graves',beats:[{at:0,shot:shot([graves],1,{cut:true,view:mounds}),gate:3.6},{at:1,shot:shot([archer],1.24,{near:7,cut:true}),acts:[act(archer,graves,'bowHead')]}]},
  {id:'36-9',source:'36.events.cellar',beats:[{at:0,shot:shot([cellar],1,{cut:true,view:under}),gate:3.6}]},
  {id:'36-10',source:'36.events.behind',beats:[{at:0,shot:shot([behind],1,{cut:true,view:all}),gate:5}]},
  {id:'36-11',source:'36.events.paddy',beats:[{at:0,shot:shot([paddy],1,{cut:true,view:field}),gate:3.4}]},
  {id:'36-12',source:'36.events.wash',beats:[{at:0,shot:shot([wash],1,{cut:true,view:line}),gate:3.4}]},
  {id:'36-13',source:'36.events.bier',beats:[{at:0,shot:shot([bier],1,{cut:true,view:bierView}),gate:3.4}]},
  {id:'36-14',source:'36.outro',beats:[{at:0,shot:shot([exit],1,{cut:true,view:sea}),gate:3.6},{at:1,shot:shot([exit],1,{cut:true,view:foot}),gate:4.6},{at:2,shot:shot([knight],1.2,{near:7,cut:true})}]},
];
