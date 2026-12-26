import {act,actor,anchor,archer,knight,mage,occultist,shot} from '../act2-cutscenes/kit.mjs';

const mid=anchor('mid'),court=anchor('court'),screen=anchor('screen'),sluice=anchor('sluice'),box=anchor('box'),isle=anchor('isle'),part=anchor('part'),exit=anchor('exit'),gate=anchor('fire-gate');
const gwakjin=actor('npc-gwakjin');
// Straight up the line of the gates to the hall that burns.
const axis={anchor:mid,eye:[0,31,17],look:[0,-40,3],fov:50,to:{eye:[0,24,14.5],look:[0,-44,5],fov:44},over:17};
const across={anchor:gate,eye:[-17,8,4.6],look:[20,-3,.6],fov:52,to:{eye:[-14,7,4],look:[22,-3,.8],fov:46},over:12};
const pool={anchor:sluice,eye:[7,9,5.4],look:[-22,14,-3],fov:54,to:{eye:[5,10,6],look:[-30,18,-4],fov:46},over:12};
const hall={anchor:court,eye:[-9,8,2.4],look:[4,-24,6.4],fov:54,to:{eye:[-7,5.6,2.1],look:[4,-26,7.4],fov:48},over:14};
const desk={anchor:box,eye:[1.4,2.4,1.9],look:[-.4,-2,.5],fov:40,to:{eye:[.8,1.5,1.6],look:[-.3,-2,.5],fov:33},over:15};
const ash={anchor:isle,eye:[-7.6,9,2.2],look:[3,-6,1.8],fov:46,to:{eye:[-6,7.6,1.9],look:[3,-6,2],fov:40},over:17};
const camp={anchor:exit,eye:[2,7,2.2],look:[-9,-20,5],fov:50,to:{eye:[1.6,5.4,2.4],look:[-9,-22,6.6],fov:44},over:13};

export default [
  {id:'28-1',source:'28.story',beats:[
    {at:-1,shot:shot([mid],1,{cut:true,view:axis}),gate:3.2},
    {at:0,shot:shot([knight],1.14,{near:8,cut:true}),acts:[act(knight,screen,'point')],gate:1},
    {at:1,shot:shot([occultist],1.18,{near:7,cut:true}),acts:[act(occultist,gate,'reach')]},
    {at:2,shot:shot([gate],1,{cut:true,view:across}),gate:1.8},
    {at:3,shot:shot([mage,archer],1.12,{near:8,cut:true}),acts:[act(mage,sluice,'inspect')]}]},
  {id:'28-2',source:'28.beats.screen',beats:[{at:0,shot:shot([screen],1.1,{near:9,cut:true}),gate:1.6},{at:1,shot:shot([occultist,knight],1.2,{near:7,cut:true}),acts:[act(occultist,knight,'inspect')]},{at:2,shot:shot([knight],1.26,{near:6,cut:true}),gate:1.2}]},
  {id:'28-3',source:'28.beats.water',beats:[{at:0,shot:shot([sluice],1,{cut:true,view:pool}),gate:3},{at:1,shot:shot([mage],1.16,{near:8,cut:true})}]},
  {id:'28-4',source:'28.events.open',beats:[{at:0,shot:shot([mid],1,{cut:true,view:axis}),gate:2.4},{at:1,shot:shot([knight],1.14,{near:8,cut:true}),acts:[act(knight,court,'beckon')]},{at:2,shot:shot([gwakjin],1.14,{near:8,cut:true}),acts:[act(gwakjin,screen,'point')]}]},
  {id:'28-5',source:'28.beats.gather',beats:[
    {at:0,shot:shot([knight,archer],1.08,{near:9,cut:true}),gate:1.2},
    {at:1,shot:shot([archer],1.18,{near:7,cut:true})},
    {at:2,shot:shot([occultist,archer],1.24,{near:6,cut:true}),acts:[act(occultist,archer,'inspect')]},
    {at:4,shot:shot([archer,occultist],1.34,{near:6}),acts:[act(occultist,archer,'reach')],gate:2.6},
    {at:5,shot:shot([court],1,{cut:true,view:hall}),gate:1.8}]},
  {id:'28-6',source:'28.beats.records',beats:[
    {at:0,shot:shot([box],1,{cut:true,view:desk}),gate:3.4},
    {at:1,shot:shot([mage],1.2,{near:7,cut:true}),acts:[act(mage,box,'inspect')]},
    {at:2,shot:shot([knight],1.2,{near:7,cut:true}),acts:[act(knight,box,'inspect')]},
    {at:3,shot:shot([archer],1.18,{near:7,cut:true}),acts:[act(archer,exit,'point')]},
    {at:4,shot:shot([knight],1.28,{near:6,cut:true}),gate:1.4},
    {at:5,shot:shot([occultist],1.22,{near:7,cut:true}),gate:1.2},
    {at:6,shot:shot([court],1,{cut:true,view:hall}),gate:2.6}]},
  {id:'28-7',source:'28.beats.part',beats:[{at:0,shot:shot([knight],1.14,{near:8,cut:true})},{at:1,shot:shot([gwakjin],1.18,{near:7,cut:true}),gate:1.2},{at:2,shot:shot([mage],1.16,{near:8,cut:true}),acts:[act(mage,exit,'point')]},{at:3,shot:shot([knight,gwakjin],1.12,{near:8,cut:true})},{at:4,shot:shot([gwakjin],1.24,{near:7,cut:true}),acts:[act(gwakjin,knight,'bowHead')],gate:1.4}]},
  {id:'28-8',source:'28.events.isle',beats:[{at:0,shot:shot([isle],1,{cut:true,view:ash}),gate:5}]},
  {id:'28-9',source:'28.outro',beats:[{at:0,shot:shot([exit],1,{cut:true,view:camp}),gate:2.4},{at:1,shot:shot([archer],1.16,{near:8,cut:true}),acts:[act(archer,part,'pointFar')]},{at:2,shot:shot([knight],1.2,{near:7,cut:true}),gate:1.4}]},
];
