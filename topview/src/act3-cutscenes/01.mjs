import {act,actor,anchor,archer,knight,mage,occultist,shot} from '../act2-cutscenes/kit.mjs';

const start=anchor('start'),gate=anchor('gate-front'),safe=anchor('safe'),armour=anchor('armour');
const gwakjin=actor('npc-gwakjin'),pinned=actor('townsman-1'),hidden=actor('townswoman-1'),elder=actor('townelder-1');
// The road, the wall and the sun behind the shoulder.
const road={anchor:start,eye:[-3,3.4,3],look:[50,-15,9],fov:52,to:{eye:[-.4,2.4,2.6],look:[50,-15,8.6],fov:44},over:11};
// From the field: the old one at the foot of the wall, and all that wall above.
const foot={anchor:anchor('wall-foot'),eye:[-4.4,3.2,1.5],look:[.5,-.5,.75],fov:46,to:{eye:[-3.6,2.7,1.4],look:[.5,-.5,.8],fov:42},over:9};
// Low on the threshold: a wheel, a man, the dark arch.
const under={anchor:gate,eye:[-12,5.4,1.5],look:[8,-2,5.4],fov:56,to:{eye:[-9.6,4.2,1.35],look:[8,-2,4.4],fov:50},over:8};
const closing={anchor:anchor('gate-inner'),eye:[13,-1.2,2.1],look:[-9,.4,2.7],fov:44,to:{eye:[16,-1.6,2.6],look:[-9,.4,3],fov:44},over:9};
const west={anchor:anchor('tower-look'),eye:[3.6,1.6,2.8],look:[-50,38,-6],fov:58,to:{eye:[1.6,1.2,2.5],look:[-50,36,-5],fov:50},over:14};
const along={anchor:anchor('wall-south'),eye:[.2,5.6,2.4],look:[-16,-14,-3],fov:58,to:{eye:[.2,3.6,2.2],look:[-20,-12,-3],fov:52},over:9};
const crest={anchor:armour,eye:[3.9,1.5,1.7],look:[1.3,-1.5,.35],fov:42,to:{eye:[3.3,.9,1.35],look:[1.3,-1.5,.35],fov:36},over:8};
const vault={anchor:anchor('trace-dragon'),eye:[-2.6,.4,1.2],look:[2.2,-.2,4.4],fov:62,to:{eye:[-1.2,.3,1.1],look:[2.6,-.2,4.4],fov:56},over:10};

export default [
  {id:'21-1',source:'21.story',beats:[
    {at:-1,shot:shot([start],1,{cut:true,view:road}),gate:1.6},
    {at:0,shot:shot([gate],1,{cut:true,view:under}),acts:[act(gwakjin,gate,'point')],gate:1},
    {at:1,shot:shot([knight],1.14,{near:8,cut:true}),acts:[act(knight,gate,'point')]},
    {at:2,shot:shot([gwakjin],1.14,{near:7,cut:true})},
    {at:3,shot:shot([archer,knight],1.14,{near:8,cut:true}),acts:[act(archer,gate,'point')]},
    {at:4,shot:shot([occultist],1.2,{near:7}),acts:[act(occultist,anchor('ditch-seat'),'inspect')]},
  ]},
  {id:'21-2',source:'21.beats.pinned',beats:[{at:0,shot:shot([pinned,gwakjin],1.06,{near:9,cut:true}),acts:[act(gwakjin,pinned,'point')],gate:1.2}]},
  {id:'21-3',source:'21.beats.ditch',beats:[{at:0,shot:shot([hidden],1.16,{near:7,cut:true}),gate:1}]},
  {id:'21-4',source:'21.beats.elder',beats:[{at:0,shot:shot([elder],1,{cut:true,view:foot}),gate:1.2}]},
  {id:'21-5',source:'21.beats.inside',beats:[{at:0,shot:shot([safe],1.02,{cut:true}),gate:1.2},{at:1,shot:shot([knight],1.14,{near:8})}]},
  {id:'21-6',source:'21.beats.armour',beats:[
    {at:0,shot:shot([armour],1,{cut:true,view:crest}),acts:[act(archer,armour,'inspect')],gate:1.4},
    {at:1,shot:shot([knight],1.18,{near:7,cut:true}),acts:[act(knight,armour,'inspect')]},
    {at:2,shot:shot([gwakjin],1.14,{near:8,cut:true})},
    {at:3,shot:shot([mage],1.14,{near:8,cut:true})},
    {at:4,shot:shot([gwakjin],1.14,{near:8,cut:true})},
    {at:5,shot:shot([knight],1.14,{near:8,cut:true})},
  ]},
  {id:'21-7',source:'21.events.tower',beats:[
    {at:0,shot:shot([anchor('tower-look')],1,{cut:true,view:west}),gate:4},
  ]},
  {id:'21-8',source:'21.events.wall-top',beats:[{at:0,shot:shot([anchor('wall-south')],1,{cut:true,view:along}),gate:1.6}]},
  {id:'21-9',source:'21.events.trace-dragon',beats:[{at:0,shot:shot([anchor('trace-dragon')],1,{cut:true,view:vault}),gate:2.6}]},
  {id:'21-10',source:'21.outro',beats:[
    {at:0,shot:shot([safe],1,{cut:true,view:closing}),gate:2.4},
    {at:1,shot:shot([archer,knight],1.12,{near:9,cut:true}),gate:1},
  ]},
];
