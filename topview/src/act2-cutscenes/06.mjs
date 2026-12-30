import {act,actor,anchor,occultist,shot} from './kit.mjs';

const ungaek=actor('npc-ungaek');
const board={anchor:anchor('ungaek'),eye:[3.6,2.2,1.9],look:[-4.2,.6,1.4],fov:46,to:{eye:[2.2,1.2,1.8],look:[-4.2,.6,1.35],fov:42},over:9};

export default [
  {id:'16-1',source:'16.events.ungaek',beats:[
    {at:0,shot:shot([ungaek],1,{cut:true,view:board}),gate:2.6},
    {at:1,shot:shot([occultist,ungaek],1.1,{near:7,cut:true}),acts:[act(occultist,ungaek,'inspect')]},
    {at:2,shot:shot([ungaek],1,{cut:true,view:board}),gate:1.4},
  ]},
];
