import {act,actor,anchor,archer,knight,mage,occultist,shot} from '../act2-cutscenes/kit.mjs';

const start=anchor('start'),cape=anchor('cape'),deck=anchor('deck'),lamp=anchor('lamp'),fourth=anchor('fourth'),scaffold=anchor('scaffold'),rail=anchor('rail'),cove=anchor('cove'),mouth=anchor('mouth'),far=anchor('far-rock'),base=anchor('base');
const camp=anchor('trace-camp'),keepers=anchor('trace-keepers'),look=anchor('trace-look'),salt=anchor('trace-salt'),pool=anchor('trace-pool'),lee=anchor('trace-lee'),nook=anchor('trace-nook'),names=anchor('trace-names'),shrine=anchor('trace-shrine'),north=anchor('trace-north');
const keeper=actor('deck-keeper');
const road={anchor:start,eye:[7,4,4],look:[-60,4,9],fov:52,to:{eye:[3,3,3.4],look:[-62,5,9],fov:40},over:30};
const across={anchor:cape,eye:[5,5.4,3.6],look:[-26,8,2.4],fov:54,to:{eye:[2.4,6,3.2],look:[-28,8.6,2.6],fov:44},over:22};
const kneel={anchor:lamp,eye:[4.2,5,2.6],look:[-3,-2,.9],fov:48,to:{eye:[2.8,4,2.2],look:[-3.4,-2.4,.9],fov:40},over:18};
const fire={anchor:lamp,eye:[4.6,5.2,2],look:[0,-3.6,2.2],fov:48,to:{eye:[6.4,8.4,3.4],look:[-4,-6,2.4],fov:58},over:26};
const upward={anchor:scaffold,eye:[-9,26,-6],look:[9,-16,16],fov:62,to:{eye:[-7,24,-5],look:[9,-16,26],fov:58},over:34};
const tags={anchor:fourth,eye:[3.4,3.4,2],look:[-4.6,-3.6,2.6],fov:46,to:{eye:[1.6,2.6,1.9],look:[-5,-3.8,2.8],fov:36},over:26};
const whole={anchor:lamp,eye:[26,62,-16],look:[-12,-12,-8],fov:58,to:{eye:[22,70,-20],look:[-12,-12,-6],fov:60},over:40};
const sea={anchor:rail,eye:[-3.4,-4.6,3],look:[10,40,-10],fov:50,to:{eye:[-3,-4,2.8],look:[12,42,-11],fov:42},over:30};
const reply={anchor:rail,eye:[4,-2.4,3.2],look:[-42,37,-38],fov:44,to:{eye:[3.6,-1.8,3],look:[-42.4,36.8,-39],fov:26},over:34};
const wade={anchor:cove,eye:[-6,-3,3.6],look:[7,8,.2],fov:54,to:{eye:[-4.4,-2.4,3],look:[7,8,.4],fov:46},over:16};
const cave={anchor:mouth,eye:[4.4,9,3],look:[-.6,-3,2],fov:50,to:{eye:[2,6,2.4],look:[-.4,-3.4,1.8],fov:42},over:20};
const names1={anchor:names,eye:[2,4.4,2],look:[-1.4,-1.4,1.2],fov:46,to:{eye:[.8,3,1.8],look:[-1.4,-1.4,1.1],fov:36},over:18};
const moon={anchor:pool,eye:[-3,-4.6,3.4],look:[2,8,-1.4],fov:54,to:{eye:[-2,-3.4,2.8],look:[2,9,-1.4],fov:46},over:22};
const small=(at,x=3.4,y=4.4)=>({anchor:at,eye:[x,y,2.4],look:[-1,-2,.6],fov:48,to:{eye:[x*.65,y*.75,2],look:[-1,-2.2,.6],fov:38},over:16});
const inland={anchor:look,eye:[2,5,3],look:[6,-20,-1],fov:52,to:{eye:[1.4,4,2.6],look:[8,-24,-1],fov:42},over:22};
export default [
  {id:'37-1',source:'37.story',beats:[{at:-1,shot:shot([start],1,{cut:true,view:road}),gate:6},{at:0,shot:shot([archer],1.2,{near:7,cut:true}),acts:[act(archer,cape,'pointFar')]},{at:1,shot:shot([knight],1.18,{near:8,cut:true})},{at:2,shot:shot([mage],1.2,{near:7,cut:true})},{at:3,shot:shot([occultist],1.2,{near:7,cut:true})}]},
  {id:'37-2',source:'37.beats.cape',beats:[{at:0,shot:shot([cape],1,{cut:true,view:across}),gate:4.6},{at:1,shot:shot([occultist],1.2,{near:7,cut:true})}]},
  {id:'37-3',source:'37.beats.deck',beats:[{at:0,shot:shot([deck],1,{cut:true,view:upward}),gate:6},{at:1,shot:shot([archer],1.22,{near:7,cut:true})},{at:2,shot:shot([knight],1.18,{near:8,cut:true})},{at:3,shot:shot([archer],1.22,{near:7,cut:true}),acts:[act(archer,scaffold,'pointFar')]}]},
  {id:'37-18',source:'37.beats.fourth',beats:[{at:0,shot:shot([fourth],1,{cut:true,view:tags}),gate:5},{at:1,shot:shot([knight],1.18,{near:8,cut:true})},{at:2,shot:shot([mage],1.2,{near:7,cut:true})},{at:3,shot:shot([archer],1.2,{near:7,cut:true})},{at:4,shot:shot([occultist],1.3,{near:7,cut:true}),gate:3},{at:5,shot:shot([knight],1.18,{near:8,cut:true})},{at:6,shot:shot([fourth],1,{cut:true,view:tags}),gate:3}]},
  {id:'37-19',source:'37.beats.keeper',beats:[{at:0,shot:shot([keeper],1,{cut:true,view:kneel}),gate:3.6},{at:1,shot:shot([occultist],1.22,{near:7,cut:true})},{at:2,shot:shot([archer],1.22,{near:7,cut:true})}]},
  {id:'37-4',source:'37.beats.lamp',beats:[{at:0,shot:shot([lamp],1,{cut:true,view:whole}),gate:8},{at:1,shot:shot([occultist],1,{cut:true,view:sea}),gate:5},{at:2,shot:shot([archer],1.22,{near:7,cut:true})},{at:3,shot:shot([far],1,{cut:true,view:reply}),gate:7},{at:4,shot:shot([knight],1.18,{near:8,cut:true})},{at:5,shot:shot([archer],1.3,{near:7,cut:true}),gate:3},{at:6,shot:shot([mage],1.2,{near:7,cut:true})}]},
  {id:'37-5',source:'37.events.wave',beats:[{at:0,shot:shot([far],1,{cut:true,view:reply}),gate:6},{at:1,shot:shot([archer],1.3,{near:7,cut:true}),acts:[act(archer,far,'beckon')]}]},
  {id:'37-6',source:'37.beats.down',beats:[{at:0,shot:shot([cove],1,{cut:true,view:wade}),gate:3}]},
  {id:'37-7',source:'37.events.names',beats:[{at:0,shot:shot([names],1,{cut:true,view:names1}),gate:4}]},
  {id:'37-8',source:'37.events.pool',beats:[{at:0,shot:shot([pool],1,{cut:true,view:moon}),gate:4}]},
  {id:'37-9',source:'37.events.camp',beats:[{at:0,shot:shot([camp],1,{cut:true,view:small(camp)}),gate:3}]},
  {id:'37-10',source:'37.events.keepers',beats:[{at:0,shot:shot([keepers],1,{cut:true,view:small(keepers,-3.4,4.6)}),gate:3.4}]},
  {id:'37-11',source:'37.events.look',beats:[{at:0,shot:shot([look],1,{cut:true,view:inland}),gate:4}]},
  {id:'37-12',source:'37.events.salt',beats:[{at:0,shot:shot([salt],1,{cut:true,view:small(salt,3,5)}),gate:3}]},
  {id:'37-13',source:'37.events.lee',beats:[{at:0,shot:shot([lee],1,{cut:true,view:small(lee,3.6,3.6)}),gate:3}]},
  {id:'37-14',source:'37.events.nook',beats:[{at:0,shot:shot([nook],1,{cut:true,view:small(nook,2.4,3.4)}),gate:3}]},
  {id:'37-15',source:'37.events.north',beats:[{at:0,shot:shot([north],1,{cut:true,view:small(north,3,4)}),gate:3}]},
  {id:'37-16',source:'37.events.shrine',beats:[{at:0,shot:shot([shrine],1,{cut:true,view:small(shrine,3.4,3.6)}),gate:3}]},
  {id:'37-17',source:'37.outro',beats:[{at:0,shot:shot([mouth],1,{cut:true,view:cave}),gate:4},{at:1,shot:shot([archer],1.2,{near:7,cut:true}),acts:[act(archer,base,'pointFar')]}]},
];
