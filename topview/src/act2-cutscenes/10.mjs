import {act,actor,anchor,archer,knight,mage,occultist,shot,spot,walk} from './kit.mjs';

const start=anchor('start'),turn=anchor('way-3'),mouth=anchor('way-4'),tree=anchor('tree'),knot=anchor('arrow'),out=anchor('out');
const mason=actor('npc-seokgong'),son=actor('npc-gilchan'),okbun=actor('npc-okbun'),child=actor('npc-child'),mansu=actor('npc-mansu'),pupil=actor('npc-jeja');
// Six people and their bundles, at the lamp, before the last of the dark.
const leave={anchor:start,eye:[7.4,-1.6,1.7],look:[-3.4,2.6,1],fov:48,to:{eye:[6.2,-2.4,1.7],look:[-3.4,2.4,1],fov:44},over:10};
// The first light that is not a lamp.
const light={anchor:turn,eye:[-7,2.4,2],look:[20,.6,3.6],fov:52,to:{eye:[-3,1.6,2],look:[20,.4,3.8],fov:46},over:12};
const under={anchor:mouth,eye:[-7.4,2.2,1.5],look:[13.6,-2.6,5.6],fov:62,to:{eye:[-2.6,1.6,1.5],look:[13.6,-2.8,7],fov:58},over:12};
// They come out with a hand over their eyes; the dark is behind them.
const back={anchor:mouth,eye:[7.2,2.5,1.7],look:[-5,-.4,0],fov:48,to:{eye:[5.2,1.9,1.55],look:[-5,-.4,-.1],fov:44},over:9};
const dazzled=[mason,son,okbun,child,mansu,pupil].map(who=>act(who,out,'shade',0,{still:true}));
// Nothing of the house is left but what was stone.
const site={anchor:anchor('trace-hearth'),eye:[-5.6,-5.4,2.7],look:[1.4,2.6,.4],fov:48,to:{eye:[-4.4,-4.4,2.3],look:[1.2,2.6,.4],fov:44},over:10};
const trunk={anchor:tree,eye:[6.4,8.6,1.6],look:[-.6,-3,6.2],fov:62,to:{eye:[5.4,7.4,1.5],look:[-.6,-3,4.4],fov:54},over:11};
const arms={anchor:tree,eye:[4.4,4.6,1.8],look:[-.7,-2.8,.6],fov:46,to:{eye:[3.8,4,1.7],look:[-.7,-2.8,.5],fov:42},over:9};
const trunkCore=spot(96.8,42.2,2);
const nock={anchor:knot,eye:[1.1,2.3,1.6],look:[.7,-1.6,1.35],fov:36,to:{eye:[1,1.6,1.5],look:[.75,-1.6,1.4],fov:30},over:9};
const road={anchor:out,eye:[-9.6,4.6,2.6],look:[8,-3,2.4],fov:54,to:{eye:[-8,4,2.3],look:[9,-3,3],fov:48},over:13};

export default [
  {id:'20-1',source:'20.story',beats:[
    {at:-1,shot:shot([mason,son,okbun],1,{cut:true,view:leave})},
    {at:0,shot:shot([knight],1.2,{near:6,cut:true}),acts:[act(knight,anchor('way-1'),'guard')]},
    {at:1,shot:shot([occultist],1.24,{near:6,cut:true}),acts:[act(occultist,anchor('way-1'),'guard')]},
    {at:2,shot:shot([occultist,mage],1.04,{near:9,cut:true}),acts:[act(occultist,anchor('way-1'),'guard')],gate:1.6},
    {at:3,shot:shot([child,okbun],1.24,{near:6,cut:true})},
  ]},
  {id:'20-2',source:'20.beats.midway',beats:[
    {at:0,shot:shot([son,mason],1.18,{near:7,cut:true}),acts:[act(son,mason,'reach')]},
    {at:1,shot:shot([mason],1.26,{near:6,cut:true})},
    {at:2,shot:shot([son,mason],1.2,{near:6})},
  ]},
  {id:'20-3',source:'20.events.birds',beats:[
    {at:0,shot:shot([mansu],1.26,{near:6,cut:true})},
    {at:1,shot:shot([pupil],1.26,{near:6,cut:true})},
    {at:2,shot:shot([turn],1,{cut:true,view:light}),gate:3.4},
  ]},
  {id:'20-4',source:'20.beats.mouth',beats:[
    {at:0,shot:shot([mouth],1,{cut:true,view:back}),acts:dazzled,gate:3},
    {at:1,shot:shot([okbun],1,{cut:true,view:under}),gate:4},
  ]},
  {id:'20-5',source:'20.beats.tree',beats:[
    {at:0,shot:shot([mason],1,{cut:true,view:site}),gate:2.4},
    {at:1,shot:shot([son],1,{cut:true,view:trunk}),gate:3},
    {at:2,shot:shot([tree],1,{cut:true,view:arms}),acts:[act(mason,trunkCore,'embrace',0,{still:true}),act(son,trunkCore,'embrace',0,{still:true})],gate:4},
    {at:3,shot:shot([knight],1.24,{near:6,cut:true})},
    {at:4,shot:shot([mansu,pupil],1.18,{near:7,cut:true}),gate:2.4},
    {at:5,shot:shot([mansu],1,{cut:true,view:site}),walk:[walk(child,anchor('trace-hearth'))],gate:5},
    {at:6,shot:shot([child],1.32,{near:5,cut:true}),gate:1.6},
  ]},
  {id:'20-6',source:'20.events.arrow',beats:[
    {at:0,shot:shot([knot],1,{cut:true,view:nock}),gate:3.4},
    {at:1,shot:shot([archer],1.28,{near:5,cut:true}),acts:[act(archer,knot,'inspect')],gate:2},
    {at:2,shot:shot([mage,archer],1.16,{near:7,cut:true})},
    {at:3,shot:shot([knot],1,{cut:true,view:arms}),acts:[act(archer,knot,'lower-bow')],gate:3.4},
  ]},
  {id:'20-7',source:'20.outro',beats:[
    {at:0,shot:shot([mage,occultist],1.12,{near:8,cut:true})},
    {at:1,shot:shot([occultist],1.24,{near:6,cut:true}),acts:[act(occultist,mouth,'guard')]},
    {at:2,shot:shot([knight],1.2,{near:6,cut:true})},
    {at:3,shot:shot([mason,son],1.14,{near:7,cut:true})},
    {at:4,shot:shot([out],1,{cut:true,view:road}),gate:5},
  ]},
];
