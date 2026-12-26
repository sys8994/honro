import {act,actor,anchor,archer,knight,mage,occultist,shot} from '../act2-cutscenes/kit.mjs';

const pier=anchor('pier'),dock=anchor('dock'),far=anchor('far'),bridge=anchor('bridge'),bar=anchor('bar'),small=anchor('small'),spoons=anchor('trace-spoons'),man=anchor('ferryman'),out=anchor('exit'),yard=anchor('yard');
const yeonsil=actor('npc-yeonsil'),gwakjin=actor('npc-gwakjin'),boatman=actor('npc-boatman');
// The whole river first; then always the boat, small on it.
const river={anchor:pier,eye:[20,24,13],look:[-3,-16,-1],fov:54,to:{eye:[13,18,8],look:[-1,-18,-1],fov:46},over:20};
const sail={anchor:dock,eye:[-6.4,5.4,4.6],look:[5.6,-6,-3.2],fov:50,to:{eye:[-5.8,4.6,4.4],look:[6,-19,-3.6],fov:40},over:15};
const water={anchor:dock,eye:[-13,2,3.4],look:[5,-10,-3],fov:50,to:{eye:[-11,1,3.2],look:[5,-5,-3],fov:44},over:14};
const poles={anchor:small,eye:[7.4,5.6,1.5],look:[-2.4,-3.2,2.5],fov:54,to:{eye:[5.2,4.6,1.1],look:[-1,-2.4,1.7],fov:46},over:16};
const west={anchor:small,eye:[8.4,-.8,3.4],look:[-24,-3,.4],fov:42,to:{eye:[7.4,-.8,3.6],look:[-24,-3,1],fov:36},over:16};
const boats={anchor:bridge,eye:[9,3.4,5],look:[-6,-18,-1],fov:52,to:{eye:[6.6,1,4.2],look:[-6,-20,-1],fov:46},over:16};
const tied={anchor:spoons,eye:[1.0,2.6,1.5],look:[-1.4,.9,.5],fov:36,to:{eye:[.6,2.2,1.3],look:[-1.4,1.0,.5],fov:30},over:12};
const away={anchor:out,eye:[7,1.6,2.4],look:[-9,1.5,1.2],fov:46,to:{eye:[9.6,.6,4.2],look:[-9,1.5,1.4],fov:42},over:20};

export default [
  {id:'30-1',source:'30.story',beats:[{at:-1,shot:shot([pier],1,{cut:true,view:river}),gate:4},{at:0,shot:shot([yeonsil],1.2,{near:8,cut:true}),acts:[act(yeonsil,yard,'beckon')],gate:1},{at:1,shot:shot([gwakjin],1.14,{near:9,cut:true}),acts:[act(gwakjin,pier,'point')]},{at:2,shot:shot([knight],1.2,{near:7,cut:true}),acts:[act(knight,gwakjin,'resolve')]}]},
  {id:'30-2',source:'30.beats.pier',beats:[{at:0,shot:shot([yeonsil],1.16,{near:9,cut:true}),acts:[act(yeonsil,yard,'beckon')]},{at:1,shot:shot([gwakjin],1.16,{near:9,cut:true}),acts:[act(gwakjin,dock,'reach')]}]},
  {id:'30-3',source:'30.beats.first',beats:[{at:0,shot:shot([dock],1,{cut:true,view:sail}),gate:4.4},{at:1,shot:shot([occultist],1.16,{near:9,cut:true}),acts:[act(occultist,pier,'point')]}]},
  {id:'30-4',source:'30.events.back',beats:[{at:0,shot:shot([dock],1,{cut:true,view:water}),gate:3.4}]},
  {id:'30-5',source:'30.events.last-danger',beats:[{at:0,shot:shot([gwakjin],1.14,{near:9,cut:true}),acts:[act(gwakjin,pier,'beckon')]},{at:1,shot:shot([archer],1.16,{near:8,cut:true}),acts:[act(archer,pier,'point')]}]},
  {id:'30-6',source:'30.beats.second',beats:[{at:0,shot:shot([dock],1,{cut:true,view:sail}),gate:3.6}]},
  {id:'30-7',source:'30.beats.last',beats:[{at:0,shot:shot([anchor('far-b')],1.12,{near:9,cut:true}),gate:2},{at:1,shot:shot([dock],1,{cut:true,view:water}),gate:2}]},
  {id:'30-8',source:'30.beats.boatman',beats:[{at:0,shot:shot([archer,man],1.14,{near:8,cut:true}),acts:[act(archer,boatman,'testify')]},{at:1,shot:shot([yeonsil],1.2,{near:8,cut:true})},{at:2,shot:shot([boatman],1.2,{near:7,cut:true}),acts:[act(boatman,out,'pointFar')]},{at:3,shot:shot([bar],1,{cut:true,view:west}),gate:3.4},{at:4,shot:shot([archer],1.3,{near:6,cut:true}),acts:[act(archer,boatman,'bowHead')],gate:1.8},{at:5,shot:shot([knight],1.16,{near:8,cut:true}),acts:[act(knight,out,'pointFar')]},{at:6,shot:shot([knight,gwakjin],1.12,{near:9,cut:true})},{at:7,shot:shot([gwakjin],1.16,{near:8,cut:true}),acts:[act(gwakjin,knight,'bowHead')]}]},
  {id:'30-9',source:'30.events.bridge',beats:[{at:0,shot:shot([bridge],1,{cut:true,view:boats}),gate:3.4}]},
  {id:'30-10',source:'30.events.bar',beats:[{at:0,shot:shot([small],1,{cut:true,view:poles}),gate:4},{at:1,shot:shot([small],1,{cut:true,view:west}),gate:3.6},{at:2,shot:shot([archer],1.24,{near:7,cut:true}),acts:[act(archer,small,'bowHead')],gate:2.4}]},
  {id:'30-11',source:'30.events.trace-spoons',beats:[{at:0,shot:shot([spoons],1,{cut:true,view:tied}),gate:2.8}]},
  {id:'30-12',source:'30.outro',beats:[{at:0,shot:shot([mage],1.14,{near:9,cut:true}),gate:1.2},{at:1,shot:shot([archer],1.24,{near:7,cut:true}),acts:[act(archer,out,'resolve')],gate:1.4},{at:2,shot:shot([out],1,{cut:true,view:away}),gate:5}]},
];
