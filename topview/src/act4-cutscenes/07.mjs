import {act,actor,anchor,archer,knight,mage,occultist,shot} from '../act2-cutscenes/kit.mjs';

const start=anchor('start'),court=anchor('court'),door=anchor('door'),inside=anchor('door-in'),nave=anchor('nave'),second=anchor('second-n'),heart=anchor('heart'),shun=anchor('shun'),fifth=anchor('keep'),lamp=anchor('lamp'),fire=anchor('lamp-fire'),rail=anchor('rail'),mouth=anchor('mouth'),far=anchor('far-rock');
const keeper=actor('deck-keeper');
const slow=(anchor_,eye,look,fov,eye2,look2,fov2,over)=>({anchor:anchor_,eye,look,fov,to:{eye:eye2,look:look2,fov:fov2},over});
// The cliff first, from out over the water; then up, and up again.
const rock=slow(start,[-6,58,-14],[-70,-30,48],62,[-14,52,-10],[-74,-32,66],58,40);
const leaf=slow(court,[2,2,2.6],[-7,-22,9],58,[0,-1,2.4],[-7,-26,14],54,24);
const hollow=slow(inside,[1.5,8,2.2],[-1,-16,12],76,[1,3,2],[-1,-15,44],78,46);
const embers=slow(nave,[7,9,3.4],[1,-8,3],50,[5,7,2.6],[1,-9,2],42,20);
const rooms=slow(second,[9,3.4,2.6],[-14,-1,1],52,[5,3,2.3],[-16,-1,1],46,26);
const below=slow(heart,[7,8,7],[-2,-6,-14],66,[6,6.4,6],[-3,-7,-20],66,26);
const tags=slow(shun,[3.4,3.6,2],[1,-3,2.4],46,[2.4,2.6,1.9],[1.2,-3.4,2.6],34,30);
const tablet=slow(shun,[.8,1.2,1.7],[1.6,-3.2,1.9],38,[1,.2,1.75],[1.6,-3.2,1.9],24,26);
const lone=slow(fifth,[6,6,2.8],[-4,1,.6],50,[4.4,4.6,2.3],[-4,1,.5],42,22);
const kneel=slow(lamp,[4.2,5,2.6],[-6,-9,.9],48,[2,2.4,2.2],[-6.4,-10,.9],40,18);
const light=slow(fire,[5,8.6,2.8],[0,-3,1.6],50,[8,11,5.4],[-2,-6,2],62,20);
const cascade=slow(nave,[1,14,2],[1,-13,40],78,[1,12,2],[1,-12,24],78,30);
const whole=slow(court,[34,60,6],[-9,-46,46],60,[42,70,2],[-9,-46,50],62,40);
const sea=slow(rail,[0,12.6,4],[20,80,-40],52,[0,13.4,3.8],[24,84,-46],44,30);
const reply=slow(rail,[1,14,3.4],[58,77,-70],40,[1,14.4,3.2],[58,77,-73],20,34);
const wet=slow(nave,[6,10,4],[-3,-6,.6],54,[4,8,3],[-3,-6,.6],46,16);
const cleft=slow(mouth,[3,5.4,6],[0,-1,0],54,[1.6,3.4,3.4],[0,-1.4,-.4],48,20);
const small=(id,x=3.4,y=4.4)=>{const at=anchor(id);return {id,at,view:slow(at,[x,y,2.4],[-1,-2,.6],48,[x*.65,y*.75,2],[-1,-2.2,.6],38,16)};};
const talk=(rows,from=0)=>rows.map(([who,near=7,size=1.2,extra={}],i)=>({at:from+i,shot:shot([who],size,{near,cut:true}),...extra}));
const trace=(n,name,at,x,y)=>{const s=small(at,x,y);return {id:'37-'+n,source:'37.events.'+name,beats:[{at:0,shot:shot([s.at],1,{cut:true,view:s.view}),gate:3}]};};
export default [
  {id:'37-1',source:'37.story',beats:[{at:-1,shot:shot([start],1,{cut:true,view:rock}),gate:8},{at:0,shot:shot([archer],1.2,{near:7,cut:true}),acts:[act(archer,court,'pointFar')]},...talk([[knight,8,1.18],[mage],[occultist]],1)]},
  {id:'37-2',source:'37.beats.court',beats:[{at:0,shot:shot([court],1,{cut:true,view:leaf}),gate:4.6},...talk([[knight,8,1.18]],1)]},
  {id:'37-3',source:'37.beats.door',beats:[{at:0,shot:shot([inside],1,{cut:true,view:hollow}),gate:9},...talk([[occultist],[archer]],1)]},
  {id:'37-4',source:'37.beats.nave',beats:[{at:0,shot:shot([nave],1,{cut:true,view:embers}),gate:4},...talk([[mage],[knight,8,1.18]],1)]},
  {id:'37-5',source:'37.beats.second',beats:[{at:0,shot:shot([second],1,{cut:true,view:rooms}),gate:6},...talk([[knight,8,1.18],[archer],[occultist]],1)]},
  {id:'37-6',source:'37.beats.third',beats:[{at:0,shot:shot([heart],1,{cut:true,view:below}),gate:5},...talk([[mage],[archer],[mage]],1)]},
  {id:'37-7',source:'37.beats.names',beats:[{at:0,shot:shot([shun],1,{cut:true,view:tags}),gate:5},...talk([[knight,8,1.18],[mage],[archer]],1),{at:4,shot:shot([occultist],1.3,{near:7,cut:true}),gate:3},...talk([[knight,8,1.18],[occultist]],5),{at:7,shot:shot([shun],1,{cut:true,view:tablet}),gate:6},...talk([[knight,8,1.18]],8),{at:9,shot:shot([archer],1.34,{near:6,cut:true}),gate:4},...talk([[mage]],10),{at:11,shot:shot([shun],1,{cut:true,view:tablet}),gate:4},{at:12,shot:shot([archer],1.3,{near:7,cut:true}),gate:3}]},
  {id:'37-8',source:'37.beats.fifth',beats:[{at:0,shot:shot([fifth],1,{cut:true,view:lone}),gate:4.6},...talk([[knight,8,1.18],[occultist]],1)]},
  {id:'37-9',source:'37.beats.keeper',beats:[{at:0,shot:shot([keeper],1,{cut:true,view:kneel}),gate:3.6},...talk([[occultist,7,1.22],[archer,7,1.22]],1)]},
  {id:'37-10',source:'37.beats.lamp',beats:[{at:-1,shot:shot([fire],1,{cut:true,view:light}),gate:4},{at:0,shot:shot([nave],1,{cut:true,view:cascade}),gate:8},{at:1,shot:shot([occultist],1,{cut:true,view:sea}),gate:5},{at:2,shot:shot([archer],1,{cut:true,view:whole}),gate:6},{at:3,shot:shot([far],1,{cut:true,view:reply}),gate:7},...talk([[knight,8,1.18]],4),{at:5,shot:shot([archer],1.3,{near:7,cut:true}),gate:3},{at:6,shot:shot([archer],1.34,{near:6,cut:true}),gate:3},...talk([[mage]],7)]},
  {id:'37-11',source:'37.events.wave',beats:[{at:0,shot:shot([far],1,{cut:true,view:reply}),gate:6},{at:1,shot:shot([archer],1.3,{near:7,cut:true}),acts:[act(archer,far,'beckon')]}]},
  {id:'37-12',source:'37.beats.down',beats:[{at:0,shot:shot([nave],1,{cut:true,view:wet}),gate:3}]},
  {id:'37-13',source:'37.outro',beats:[{at:0,shot:shot([mouth],1,{cut:true,view:cleft}),gate:4},{at:1,shot:shot([archer],1.2,{near:7,cut:true})}]},
  trace(20,'grove','trace-grove',-3.4,4.6),trace(21,'hall','trace-hall',3,5.4),trace(22,'point','trace-point',-3,3.4),trace(23,'landing','trace-landing',3,5),trace(24,'buddha','trace-buddha',2.6,3.8),trace(25,'desk','trace-desk',3.4,4),trace(26,'marks','trace-marks',-3,3.4),trace(27,'table','trace-table',3.4,3.8),trace(28,'ledger','trace-ledger',-3,3.8),trace(29,'bells','trace-bells',3.4,3.6),trace(30,'bed','trace-bed',3,3.6),trace(31,'wicks','trace-wicks',-3.2,3.6),
];
