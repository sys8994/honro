import {act,actor,anchor,archer,knight,mage,occultist,shot} from '../act2-cutscenes/kit.mjs';

const start=anchor('start'),isle=anchor('isle'),bank=anchor('bank'),landing=anchor('landing'),stage=anchor('stage'),tower=anchor('trace-tower'),salt=anchor('trace-salt'),keel=anchor('trace-boat'),exit=anchor('exit');
const yeonsil=actor('npc-yeonsil');
const mouth={anchor:start,eye:[6,4,5.2],look:[-22,-9,-1],fov:58,to:{eye:[1,-1,3.2],look:[-26,-13,-2],fov:48},over:22};
const cape={anchor:tower,eye:[5.4,5.2,2.0],look:[-16,-30,4.5],fov:52,to:{eye:[3.2,3.0,1.9],look:[-16,-30,5.2],fov:30},over:18};
const coming={anchor:stage,eye:[-6,9.6,3.4],look:[10,-14,-.5],fov:56,to:{eye:[-4.6,8.6,3.0],look:[4,-6,-.6],fov:46},over:16};
const pan={anchor:salt,eye:[2.6,4.6,2.6],look:[-2.4,-2,-.4],fov:46,to:{eye:[1.9,3.8,2.2],look:[-2.2,-2,-.3],fov:40},over:12};
const bird={anchor:keel,eye:[-1.6,3.0,2.3],look:[2.4,-3,-.2],fov:44,to:{eye:[-.7,1.8,1.7],look:[2.2,-2.6,0],fov:34},over:12};
const beacon={anchor:exit,eye:[-3,9,4],look:[20,-90,13],fov:46,to:{eye:[-2,7,4.6],look:[20,-92,14],fov:30},over:30};
const off={anchor:exit,eye:[-2.4,8.4,3.2],look:[3.6,-9,-.8],fov:50,to:{eye:[-1.4,6.4,4.4],look:[6,-24,1.2],fov:46},over:18};
export default [
  {id:'31-1',source:'31.story',beats:[{at:-1,shot:shot([start],1,{cut:true,view:mouth}),gate:4.4},{at:0,shot:shot([yeonsil],1.2,{near:8,cut:true}),acts:[act(yeonsil,isle,'pointFar')],gate:1},{at:1,shot:shot([archer,yeonsil],1.14,{near:8,cut:true})},{at:2,shot:shot([yeonsil],1.2,{near:7,cut:true}),acts:[act(yeonsil,landing,'point')]},{at:3,shot:shot([occultist],1.18,{near:8,cut:true})}]},
  {id:'31-2',source:'31.events.second-bank',beats:[{at:0,shot:shot([bank],1.1,{near:12,cut:true}),acts:[act(archer,bank,'point')]},{at:1,shot:shot([mage],1.16,{near:8,cut:true}),acts:[act(mage,bank,'point')]}]},
  {id:'31-3',source:'31.beats.bank',beats:[{at:0,shot:shot([stage],1,{cut:true,view:coming}),gate:5},{at:2,shot:shot([knight],1.18,{near:8,cut:true}),acts:[act(knight,landing,'resolve')]}]},
  {id:'31-4',source:'31.beats.landing',beats:[{at:0,shot:shot([yeonsil],1.16,{near:8,cut:true}),acts:[act(yeonsil,exit,'beckon')]},{at:1,shot:shot([archer],1.18,{near:8,cut:true})}]},
  {id:'31-5',source:'31.events.tower',beats:[{at:0,shot:shot([tower],1,{cut:true,view:cape}),gate:5},{at:1,shot:shot([occultist],1.2,{near:7,cut:true}),acts:[act(occultist,anchor('offing'),'pointFar')]},{at:2,shot:shot([mage],1.2,{near:7,cut:true})}]},
  {id:'31-6',source:'31.events.salt',beats:[{at:0,shot:shot([salt],1,{cut:true,view:pan}),gate:3}]},
  {id:'31-7',source:'31.events.keel',beats:[{at:0,shot:shot([keel],1,{cut:true,view:bird}),gate:3.4},{at:1,shot:shot([archer],1.24,{near:7,cut:true}),acts:[act(archer,keel,'bowHead')],gate:1.6}]},
  {id:'31-8',source:'31.outro',beats:[{at:0,shot:shot([yeonsil],1.14,{near:8,cut:true})},{at:1,shot:shot([exit],1,{cut:true,view:beacon}),gate:4.5},{at:2,shot:shot([exit],1,{cut:true,view:off}),gate:5}]},
];
