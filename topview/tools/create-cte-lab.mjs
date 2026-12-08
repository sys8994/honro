import {writeFile} from 'node:fs/promises';
import {serializeCteMap} from '../src/cte/map.mjs';
import {labSource} from './cte-map-cli.mjs';

const width=32,height=25,cellMeters=1.6;
const xy=(x,y)=>[x*cellMeters,y*cellMeters];
const grade=d=>Math.tan(d*Math.PI/180);
const round=z=>Math.round(z*1e6)/1e6;
const clamp=(a,lo,hi)=>Math.min(hi,Math.max(lo,a));
const lowerBed=x=>x>=24&&x<=27?-1.6:0;
const upperDrop=x=>x<=7?1.05:x<=13?1.05+(x-7)*4.95/6:x<=17?6+(x-13)*.75:x<=21?9+(x-17)*.75:x<=24?12-(x-21)*2:6;
const upper=(x,y)=>upperDrop(x)+lowerBed(x)+(x>=9&&x<=22?.15*Math.max(0,5-y)*Math.sin((x-9)/13*Math.PI):0);
const stairBed=(x,y)=>y>7&&y<10&&x>=3&&x<=6;
const stairCore=(x,y)=>x===4&&y>=7&&y<10;
function south(x,y) {
  const hillFade=clamp((y-11)/3,0,1);
  const ridge=grade(20)*cellMeters*clamp(Math.min(x-3,(22-x)*11/8),0,11);
  const bend=(y>=14&&y<=24&&x>5&&x<20)? .28*Math.sin((x-5)/15*Math.PI)*Math.sin((y-16)/3):0;
  const shelfTest=.6*clamp((y-7)/2,0,1)*clamp((10-y)/2,0,1)*clamp(x-15,0,1)*clamp(18-x,0,1);
  const strips= y<=12 && y>=10 ? grade(45)*cellMeters*clamp(Math.min(x-9,13-x),0,2)
    : y>=22 ? Math.max(0, grade(35)*cellMeters*clamp(Math.min(x-4,10-x),0,3)-ridge)*clamp((y-21)/2,0,1) : 0;
  const gradeStrip=y>=23&&x<=4 ? grade(10)/grade(20) : 1;
  return lowerBed(x)+hillFade*ridge*gradeStrip+bend+shelfTest+strips;
}
const heights=[],materials=[],voidMask=[],cliffEdges=[],splitVertices=[];
for(let y=0;y<=height;y++)for(let x=0;x<=width;x++){
  let z=y<7?upper(x,y):south(x,y);
  if(y===7&&(x===4||x===5))z=upper(x,y);
  if(stairBed(x,y))z-=.16;
  heights.push(round(z));
}
for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const centralPath=y>=14&&y<=20&&Math.abs(y-17-Math.sin((x-4)/4)*1.8)<1.3;
  materials.push(centralPath?'path':x>=23&&x<28?'rock':y<7&&x>9&&x<24?'rock':y>=10&&y<=11&&x>=9&&x<13?'rock':'grass');
  voidMask.push(stairCore(x,y));
  if(y===7&&!stairCore(x,y))cliffEdges.push({x,y,axis:'x'});
}
for(let x=0;x<=width;x++){
  if(x===4||x===5)continue;
  splitVertices.push({x,y:7,cellX:Math.min(width-1,x),cellY:6,z:round(upper(x,7))});
}
for(const [x,cellX] of [[4,3],[5,5]])
  splitVertices.push({x,y:7,cellX,cellY:7,z:south(x,7)});

const cells=(rows,cols)=>rows.flatMap(y=>cols.map(x=>[x,y]));
const sequence=(from,to)=>Array.from({length:to-from},(_,i)=>from+i);
const ground='lab-ground';
const stations={
  precision:[[8,27],[10,29]], elevation:[[24,27],[26,29],[23,24]],
  shelter:[[11,22],[14,23]], water:[[34,24],[33,27],[47,27]],
  mixed:[[30,33],[27,34],[31,36],[33,35]], air:[[9,32],[14,34],[29,27]],
  elite:[[47,33]], spirit:[[9.8,24.5],[13.4,27.2]]
};
const unit=(id,x,y,extra)=>({id,kind:'unit',x,y,surfaceId:ground,radius:.38,...extra});
const source={
  schemaVersion:1,mapId:'cte-lab',grid:{width,height,cellMeters,origin:[0,0]},
  terrain:{surfaceId:ground,heights,materials,voidMask,cliffEdges,splitVertices},
  water:[
    {id:'upper-pool',level:5.15,flow:[0,.7],cells:cells(sequence(0,7),sequence(23,28))},
    {id:'east-run',level:-.45,flow:[0,1.15],cells:cells(sequence(7,height),sequence(23,28))}
  ],
  structures:[
    {id:'west-stairs',kind:'stairs',start:xy(4.5,10),end:xy(4.5,7),width:2.6,sideFill:true},
    {id:'east-bridge',kind:'bridge',start:xy(23,19),end:xy(28,19),width:3.1},
    {id:'east-fall',kind:'waterfall',start:xy(24.5,7),end:xy(26.5,7),from:'upper-pool',to:'east-run'}
  ],
  entities:[
    unit('p-archer',4.8,26.8),
    ...Object.entries(stations).flatMap(([station,points])=>points.map(([x,y],slot)=>unit(station+'-'+(slot+1),x,y,
      {practiceStation:station,slot,...(station==='air'?{airborne:true,z:[3,4.5,7][slot]}:{})}))),
    ...[['watch-pine','pine_a',3.5,21.0,1],['river-stone','rock_small',34.7,32,.95],
      ['bank-pine','pine_b',46.3,23,.9],['ledge-stone','rock_large',13.5,15,.8]].map(([id,asset,x,y,scale])=>
      ({id,kind:'doodad',asset,x,y,scale,surfaceId:ground}))
  ],
  locations:[
    {id:'loc-ascent',name:'남쪽 연속 사면',rect:{x:4.8,y:23,width:18,height:7},
      note:'SCMDraft 식 Location 예시. 남쪽 산길을 따라 자연 경사를 시험한다.\n이 텍스트는 저작 원본에 보존한다.'},
    {id:'loc-water',name:'동쪽 수역과 연결',rect:{x:36.8,y:9.6,width:8,height:23},note:'상류 낙수와 하류 교량을 확인한다.'}
  ],
  environment:{title:'연속 지형 시험장',climate:'pass'},campaign:{stage:1,mode:'practice'}
};
await writeFile(labSource,serializeCteMap(source));
