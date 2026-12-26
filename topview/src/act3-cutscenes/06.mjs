import {act,anchor,knight,occultist,shot,actor} from '../act2-cutscenes/kit.mjs';

const shop=anchor('shop'),beam=anchor('beam'),chest=anchor('chest'),ward=anchor('ward'),look=anchor('lookout'),rear=anchor('rear'),hide=anchor('hide'),man=actor('townsman-1'),girl=actor('towngirl-1');
// Down the burnt street under the snow to the one hearth that still glows.
const street={anchor:shop,eye:[-31,18,8.4],look:[2,-8,2.4],fov:50,to:{eye:[-22,17,6.6],look:[4,-10,3],fov:46},over:15};
const eaves={anchor:beam,eye:[-1.4,7.4,1.5],look:[-.8,-4,3.4],fov:50,to:{eye:[-1,6.6,1.4],look:[-.6,-4,3],fov:46},over:9};
const letter={anchor:chest,eye:[-1.6,2.6,1.9],look:[1,-2,.6],fov:40,to:{eye:[-.8,1.6,1.6],look:[1,-2,.6],fov:34},over:13};
const stones={anchor:ward,eye:[-7,8,1.8],look:[3,-6,1.6],fov:50,to:{eye:[-5,6.8,1.6],look:[3,-6,1.8],fov:46},over:12};
const town={anchor:look,eye:[-1.2,6.6,3.6],look:[2,-34,-4.6],fov:54,to:{eye:[-1.2,-2,4.8],look:[4,-40,-7],fov:46},over:18};
const smoke={anchor:look,eye:[-1.4,3,4.6],look:[38,-36,2.6],fov:46,to:{eye:[-1.2,1,5],look:[39,-37,4.4],fov:36},over:13};
const road={anchor:rear,eye:[-3,9,2.6],look:[6,-8,2.6],fov:50,to:{eye:[-1.6,7,2.4],look:[7,-9,3],fov:46},over:11};

export default [
  {id:'26-1',source:'26.story',beats:[
    {at:-1,shot:shot([shop],1,{cut:true,view:street}),gate:2.6},
    {at:0,shot:shot([knight],1.16,{near:8,cut:true}),acts:[act(knight,shop,'point')],gate:1},
    {at:1,shot:shot([occultist],1.18,{near:7,cut:true}),acts:[act(occultist,shop,'inspect')]},
    {at:2,shot:shot([knight,occultist],1.08,{near:9,cut:true})},
  ]},
  {id:'26-2',source:'26.events.danger',beats:[{at:0,shot:shot([beam],1,{cut:true,view:eaves}),gate:1.2},{at:1,shot:shot([knight],1.18,{near:7,cut:true}),acts:[act(knight,man,'point')]}]},
  {id:'26-3',source:'26.beats.shop',beats:[{at:0,shot:shot([man],1.24,{near:7,cut:true}),gate:1.2},{at:1,shot:shot([occultist,man],1.1,{near:8,cut:true})},{at:2,shot:shot([knight],1.16,{near:8,cut:true})}]},
  {id:'26-4',source:'26.beats.chest',beats:[{at:0,shot:shot([knight],1.2,{near:7,cut:true}),acts:[act(knight,chest,'inspect')],gate:1.2},{at:1,shot:shot([chest],1,{cut:true,view:letter}),gate:2.8},{at:2,shot:shot([knight],1.26,{near:6,cut:true}),gate:1.4},{at:3,shot:shot([occultist,knight],1.1,{near:8,cut:true})}]},
  {id:'26-5',source:'26.events.stones',beats:[{at:0,shot:shot([ward],1,{cut:true,view:stones}),gate:1.8},{at:1,shot:shot([knight],1.14,{near:8,cut:true})}]},
  {id:'26-6',source:'26.events.town',beats:[{at:0,shot:shot([look],1,{cut:true,view:town}),gate:4.4},{at:2,shot:shot([knight,occultist],1.06,{near:9,cut:true})}]},
  {id:'26-7',source:'26.events.girl',beats:[{at:0,shot:shot([girl],1.2,{near:7,cut:true}),acts:[act(occultist,hide,'inspect')],gate:1.2}]},
  {id:'26-10',source:'26.beats.ward',beats:[{at:0,shot:shot([man],1.2,{near:7,cut:true}),acts:[act(man,ward,'inspect')],gate:1.4},{at:1,shot:shot([occultist,man],1.1,{near:8,cut:true})}]},
  {id:'26-8',source:'26.events.smoke',beats:[{at:0,shot:shot([look],1,{cut:true,view:smoke}),gate:2.6},{at:1,shot:shot([knight],1.16,{near:8,cut:true}),acts:[act(knight,rear,'point')]}]},
  {id:'26-9',source:'26.beats.rear',beats:[{at:0,shot:shot([rear],1,{cut:true,view:road}),gate:1.6},{at:1,shot:shot([occultist],1.16,{near:8,cut:true})}]},
  {id:'26-11',source:'26.outro',beats:[{at:0,shot:shot([look],1,{cut:true,view:smoke}),gate:4},{at:1,shot:shot([knight,occultist],1.12,{near:8,cut:true}),acts:[act(knight,rear,'point')]}]},
];
