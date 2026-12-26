// 1막 4장 · 문 밖에 남은 사람들. The village's north gate stands between two towers
// of rock. A creek bed the gate cannot see into winds up on one side; on the
// other a shelf of the mountain runs level with the top of the gate's roof.
import {createLand,curve,fbm,nearest} from '../land.mjs';
import {band} from '../crag.mjs';
import {bankFacing} from '../fields.mjs';

const grid={cellMeters:.8,cell:.8,width:138,height:142,origin:[0,0]};
// Stones, a trickle, three pools left at the bends.
const CREEK=[[9,-5,11.4,1.9,3],[12,8,10.0,2.0,3],[14.6,18,8.5,2.1,3],[18,26,7.0,2.3,3],[23,33,5.6,2.5,3],[29,39.4,4.9,2.6,3],[33.2,45.4,4.45,2.8,3],[34.4,51.6,4.1,2.8,3],[31.6,58.4,3.7,2.8,3],[30.8,65.2,3.2,2.9,3.2],[34.6,72.2,2.75,3.1,3.4],[36.6,79,2.4,3,3.4],[34.4,87,2.0,3,3.4],[29.6,96,1.6,3.2,3.6],[26,106,1.2,3.4,4],[24,119,.8,3.6,4]];
const ANCHORS={start:[49.0,51.6],'p-archer':[49.8,50.4],'p-mage':[48.0,52.0],gate:[52,30],objective:'gate',exit:[53.6,15],yard:[51.4,41],
  'npc-hwigyeom':[54.2,37.4],'npc-chunrye':[54.0,32.9],guardPost:[50.8,37.4],
  // Where they wait inside, the way out, and the fire they are brought to.
  'refuge-1':[52,27],'refuge-2':[51.7,37.6],'refuge-3':[50.0,47.6],'refuge-4':[47.2,55.4],'refuge-5':[46.8,62.6],'refuge-6':[51.4,67.6],'refuge-fire':[56.8,69.4],
  watch:[71.0,33.6],westVantage:[18.6,50.6],leftLane:[33.2,49.0],rightLane:[69.6,50.4],cartChoke:[45.2,57.8],creekMouth:[42.0,39.4],
  'siege-0':[21.8,31.6],'siege-1':[92,33],'siege-mid':[53.4,17],
  'trace-posts':[55.6,28.4],'trace-shoes':[41.0,64.8],'supply-fire':[56.8,69.4],'supply-jars':[64.2,41.6]};
const at=name=>{let v=ANCHORS[name];while(typeof v==='string')v=ANCHORS[v];return v;};
const foe=(kind,role,x,y,look,more)=>({site:[x,y],kind,role,level:4,...(look&&{look}),...more});
const FOES={
  // Up the creek bed, below the edge of the yard.
  'eco-west-gate-foreguard':foe('hound','E1',26.0,36.8,[42,39]),'foe-0':foe('mourner','E1',22.6,32.0,[42,39]),'foe-0-cluster':foe('mourner','E1',20.2,29.6,[42,39]),'foe-1':foe('shade','E1',17.0,24.6,[42,39],{level:5,elite:true}),
  // The lower bend, coming out by the road.
  'eco-west-flank-guard':foe('human','E3',32.4,60.6,[45,60]),'foe-3-cluster':foe('human','E3',30.6,63.6,[45,60]),'foe-4':foe('mourner','E3',31.4,66.8,[45,60]),'foe-4-cluster':foe('hound','E3',34.0,57.4,[45,60]),
  // Still far down the creek.
  'eco-gate-south-approach':foe('hound','E2',35.8,75.6,[33,66]),'foe-2-cluster':foe('hound','E2',37.2,78.6,[33,66]),'foe-3':foe('hound','E2',35.4,81.0,[33,66]),'foe-1-cluster':foe('boar','E2',34.2,84.6,[33,66]),'foe-2':foe('boar','E2',36.4,86.0,[33,66]),
  // On the shelf, and in the trees above it.
  'eco-gate-east-lookout':foe('human','E4',84.8,50.4,[72,50]),'foe-5':foe('human','E4',87.0,46.4,[72,50]),'foe-5-cluster':foe('mourner','E4',86.4,54.4,[72,50]),
  // On the lip of the shelf, over the yard and the way out: they throw from up there, and stand with their toes in the air.
  'lip-a':foe('ghost','E6',74.0,36.2,[55,46]),'lip-b':foe('ghost','E6',77.0,39.4,[52,50]),'lip-c':foe('mourner','E6',79.6,42.8,[54,50]),
  // Below the fire, in the dip beside the road.
  'dip-a':foe('hound','E7',62.4,82.4,[56,72]),'dip-b':foe('hound','E7',64.6,81.0,[57,71]),'dip-c':foe('boar','E7',65.6,83.4,[57,72]),
  'foe-6':foe('crow','E5',90.4,38.0,[60,40]),'foe-6-cluster':foe('crow','E5',92.6,41.6,[60,40]),
};
const WAVES={'siege-0/0':foe('hound','R1',21.8,31.6),'siege-0/1':foe('hound','R1',19.2,28.8),'siege-0/2':foe('boar','R1',16.4,23.6),'siege-0/3':foe('boar','R1',15.0,19.6),
  // Neighbours. They come down the lane behind the others.
  'siege-mid/0':foe('human','R2',55.4,11.2,[52,30]),'siege-mid/1':foe('human','R2',53.8,9.4,[52,30]),'siege-mid/2':foe('mourner','R2',56.8,9.0,[52,30]),'siege-mid/3':foe('human','R2',55.4,7.2,[52,30]),
  'siege-1/0':foe('crow','R3',94.0,31.4,[60,40]),'siege-1/1':foe('crow','R3',96.0,34.6,[60,40]),'siege-1/2':foe('crow','R3',92.0,28.6,[60,40]),'siege-1/3':foe('bat','R3',95.0,37.6,[60,40])};
// Eight who can still walk, two by two. They stand in the lane where the party
// can see them and set out a turn apart (topview/src/cte/refuge.mjs).
const FOLK={
  'refugee-1':['분이 어머니','folk-mother',50.9,25.6,1,2.6,0],'refugee-2':['분이','folk-child',52.6,24.9,1,2.6,.35,.68],
  'refugee-3':['물레집 할머니','folk-grandmother',51.3,21.8,2,2.1,0],'refugee-4':['물레집 딸','folk-daughter',53.1,21.0,2,2.1,.2],
  'refugee-5':['옹기장이 아버지','folk-grandfather',52.6,17.9,3,2.3,0],'refugee-6':['옹기장이','folk-father',54.4,17.2,3,2.3,.45],
  'refugee-7':['문지기 판돌','folk-hurt',53.6,14.2,4,2.2,.3],'refugee-8':['감나무집 댁','folk-aunt',55.3,13.6,4,2.2,0],
};
const REFUGE={gate:'gate',route:['refuge-1','refuge-2','refuge-3','refuge-4','refuge-5','refuge-6'],fire:'refuge-fire',
  people:Object.fromEntries(Object.entries(FOLK).map(([id,[,body,,,leave,pace,delay,scale]])=>[id,{body,leave,pace,delay,...(scale&&{scale})}]))};
const BEHAVIORS={'npc-hwigyeom':{mission:'defend',anchor:'guardPost',radius:12},
  ...Object.fromEntries(['lip-a','lip-b','lip-c'].map(id=>[id,{mission:'wait',trigger:'approach',anchor:'refuge-3',radius:7,after:'hunt'}])),
  ...Object.fromEntries(['dip-a','dip-b','dip-c'].map(id=>[id,{mission:'wait',trigger:'approach',anchor:'refuge-6',radius:8,after:'hunt'}]))};
// The foot of the gate's platform, and what holds the road up above the creek.
const BANKS=[[[41.6,34.9],[45.4,35.3],[49.0,35.5]],[[55.0,35.5],[57.6,35.3],[60.2,35.0]],[[43.4,64.2],[43.6,68.4],[46.2,73.2]].reverse()];
const HOUSES=[[62.6,39.2,2.6],[66.6,57.6,2.7],[45.2,15.4,2.7],[63.2,17.0,2.7],[49.8,5.8,2.7],[62.0,6.8,2.7],[40.6,8.0,2.7],[69.8,10.4,2.7]];

export default function(){
  const land=createLand({grid,seed:404});
  const mass=[
    // The mountain behind, split by the lane that goes in.
    [0,-4,21],[20,-4,16.5],[34,-2,20],[46,-2,18.4],[66,-2,18],[80,-2,23],[96,-2,26],[110,-2,27],[51,-2,17.0],[60.6,-2,16.4],
    [49.6,6,14.9],[62,7,15.0],[40.6,8,16.2],[69.8,10.4,16.4],[42,15,13.4],[66,16,13.4],[47,21,11.8],[58,21,12.0],[34.6,14,19.0],[36,24,14.8],[28,18,16.0],[27,8,16.8],[6,10,13.6],[22,24,10.8],
    [72,20,18.4],[84,16,18.6],[78,9,17.4],[98,16,23.5],[110,18,25],[72,8,19.6],[88,6,24],
    // The shelf.
    [68,30.4,16.4],[76,33,16.3],[84,34,17.0],[96,35,19.4],[110,38,21.6],[80,45,14.8],[90,47,16.6],[103,50,18.6],[80.4,57,12.7],[90,60,13.8],[105,64,15.4],[75.6,66.4,10.4],[87,73,11.4],[100,79,12.4],[110,86,12.8],
    // The platform, the yard and the hollow under the shelf.
    [44,33.6,9.5],[60,33.4,9.5],[46,38,8.7],[58,38,8.8],[51,43,8.55],[44.6,45,8.4],[58,45,8.5],[64,39.6,8.7],[66,47.6,8.4],[51,50,8.0],[60,54,7.5],[66,57.6,7.2],[53,59,6.9],[58,64,6.5],
    [44.4,51,7.9],[43.6,58,6.7],[43.4,66,5.7],[52,72,5.5],[60,73.4,6.5],[51,80,4.9],[59,82,5.7],[52,90,4.5],[61,92,5.2],[45,83,4.4],[44.6,92,3.9],[70,84,7.6],[81,91,8.8],[96,95,10],[110,104,10.8],
    // Across the creek.
    [6,28,13.4],[0,18,16.4],[10,40,11.6],[0,44,14.4],[20,47,9.4],[12,55,11.8],[0,60,13.4],[21.6,58,8.0],[11,68,10.2],[22.6,69,6.6],[0,76,11.6],[14,82,8.2],[25,84,4.8],[0,95,9.4],[16,98,6.6],[18,111,5.2],[0,114,8.8],
    // The way they came up.
    [46,100,4.0],[58,99,4.5],[52,107,3.8],[43,108,3.2],[66,104,5.4],[78,108,6.8],[52,114,3.5],[36,104,3.0],
  ];
  const ways={
    road:[[57,-3,13.8,1.5],[55.4,8,12.2,1.5],[53,17,10.9,1.6],[52,25,9.8,1.7],[52,30.6,9.5,1.9],[51.8,36.4,8.8,2.2],[51.2,42,8.55,2.3],[49.6,48.6,8.1,2.0],[47.3,54.6,7.35,1.8],[46.4,61,6.5,1.8],[47.6,67.6,5.8,1.8],[50.4,74.6,5.2,1.8],[52.2,82.6,4.8,1.8],[52.6,91,4.4,1.8],[52.2,99.6,4.15,1.9],[51.2,107,3.8,1.8],[50,116,3.5,1.8]],
    shelf:[[47.6,67.6,5.8,1.0],[53.0,70.8,6.0,1.0],[58.4,73.8,6.7,1.0],[64.0,74.6,7.7,1.0],[69.8,70.6,9.3,1.0],[72.6,68.4,10.0,1.0],[78.4,64.2,11.5,1.1],[80.6,57.0,12.6,1.2],[78.8,51.2,13.7,1.2],[81.2,45.2,14.8,1.2],[77.4,38.8,15.9,1.4],[71.2,33.8,16.3,1.7]],
    // Beyond the end of the shelf, between two stones, to where the poles stand.
    rite:[[72.6,32.4,16.35,1.1],[75.4,30.8,17.0,.9],[77.6,28.4,18.2,.9],[78.8,25.6,17.9,1.0],[79.4,22.4,17.6,1.4]],
    slip:[[79.8,51.4,13.7,1.2],[74.6,51.6,11.5,1.3],[68.6,49.8,8.9,1.4],[62,46.6,8.5,1.5],[56,43.4,8.55,1.6]],
    climb:[[27.6,38.4,5.2,1.3],[32.6,37.6,6.6,1.2],[37.6,37.8,8.0,1.2],[42.6,39.4,8.6,1.4],[48,41.4,8.55,1.6]],
    bend:[[32.6,58.2,4.0,1.3],[36.6,58.8,5.1,1.2],[41.2,59.2,6.1,1.3],[46.4,60.4,6.55,1.5]],
    ford:[[47.6,67.6,5.8,1.1],[42.4,70.8,4.5,1.1],[36.4,72.6,3.1,1.2],[30.2,73.0,4.2,1.1],[24.6,71.4,5.9,1.1]],
    west:[[24.6,71.4,5.9,1.1],[19.8,63.6,8.4,1.1],[18.2,54,9.8,1.2],[19.0,45.6,9.0,1.1],[22.8,39.6,7.0,1.1],[27.6,38.4,5.2,1.2]],
  };
  land.plate([...mass,...Object.values(ways).flatMap(l=>l.filter((_,i)=>i%2===0||l.length<6).map(p=>p.slice(0,3)))]);
  for(const [name,line] of Object.entries(ways))land.way(line,{name,cart:name==='road'});
  // Heading east the north side stands higher, heading south the east side.
  land.wall([[17,27.0],[24,28.2],[31,29.0],[38.4,30.2]],{lift:5.4,soft:1.1,reach:5});
  land.wall(BANKS[0],{lift:.9,soft:.45,reach:2.2,ragged:.4,clear:1.4});
  land.wall(BANKS[1],{lift:.9,soft:.45,reach:2.2,ragged:.4,clear:1.4});
  land.wall([[41.6,42.6],[41.0,47.2],[40.2,51.6],[39.8,55.2]],{lift:2.9,soft:.8,reach:3});
  land.wall([[43.4,64.2],[43.6,68.4],[46.2,73.2]],{lift:1.2,soft:.45,reach:2.2,ragged:.4,clear:1.4});
  land.wall([[64.6,32.0],[66.6,37.2],[70.6,42.2],[74.4,46.8]],{lift:6.0,soft:1.0,reach:5});
  land.wall([[74.6,55.6],[73.2,61.0],[68.6,65.6],[62.6,67.4]],{lift:4.4,soft:1.1,reach:4.5});
  land.wall([[14.4,42.0],[13.4,49],[14.0,57],[13.0,64]].reverse(),{lift:3.0,soft:1.2,reach:4});
  land.weather({swell:.7,rib:1.0,bed:.9,hold:12,mask:(x,y)=>x>41&&x<70&&y>31&&y<74?.22:1});
  land.clearing(51.6,41.0,8.6,6.8,{firm:.5}).clearing(52,31.4,9.5,3.2,{firm:.7}).clearing(71.0,33.6,16.3,2.8).clearing(79.6,21.6,17.55,4.2,{firm:.45}).clearing(56.8,69.2,6.35,4.0,{firm:.75}).clearing(49,51.4,7.75,2.8).clearing(52.4,99.6,4.2,5.6,{firm:.3}).clearing(18.4,51.4,9.7,2.8).clearing(53.4,17.4,10.9,2.6);
  land.tread();
  for(const [x,y,r] of HOUSES)land.shelf(x,y,r);
  land.stream(CREEK,{rough:1.3});
  land.ease();
  land.settle();

  const road=curve(ways.road,.75);
  const crags=()=>[
    // 문바위: the two towers the village took its gate from.
    {id:'tower-west',form:'c04-te7',at:[42.0,28.0],half:[5.4,4.5,16],yaw:-6,lean:.03,step:1.2},
    {id:'tower-west-b',form:'c04-te5',at:[35.6,26.4],half:[4.4,3.4,10.5],yaw:14,lean:-.04,step:1.0},
    {id:'tower-west-c',at:[45.2,31.8],half:[1.9,1.6,4.4],yaw:-30,lean:.10,step:.7},
    {id:'tower-east',form:'c04-te4',at:[62.2,27.4],half:[5.6,4.7,18.5],yaw:174,lean:.02,step:1.25},
    {id:'tower-east-b',form:'c04-te10',at:[69.0,26.6],half:[4.6,3.7,13],yaw:160,lean:.03,step:1.1},
    {id:'tower-east-c',at:[58.8,31.8],half:[1.8,1.5,3.8],yaw:36,lean:-.12,step:.7},
    ...band({id:'west-face',line:[[37.0,28.4],[30.6,27.2],[23.6,26.4]],every:5.8,half:[3.4,2.0,4.6],rise:-.12,step:.7}),
    ...band({id:'shelf-face',line:[[66.0,34.4],[68.8,39.6],[72.6,44.2]],every:4.6,half:[2.7,1.6,3.9],rise:-.12,step:.62}),
    ...band({id:'shelf-foot',line:[[75.2,57.0],[72.4,62.6],[67.0,66.4]],every:5.0,half:[2.6,1.5,3.0],rise:-.12,step:.6}),
    ...band({id:'creek-bank',line:[[40.4,44.6],[39.6,49.8],[39.2,54.0]],every:4.8,half:[2.0,1.2,2.0],rise:-.1,step:.5}),
    ...band({id:'west-hill',line:[[14.0,43.0],[13.0,51.0],[13.4,59.4]],every:7.4,half:[2.8,1.7,2.8],rise:-.12,step:.6}),
    {id:'rite-a',at:[74.9,26.9],half:[1.7,1.2,2.7],yaw:52,lean:.06,rise:-.05,step:.5},{id:'rite-b',at:[81.0,28.6],half:[1.8,1.2,2.9],yaw:38,lean:-.06,rise:-.05,step:.5},
    {id:'yard-stone',at:[58.6,48.8],half:[1.7,1.3,1.4],kind:'shelf',yaw:24,lean:.04,step:.4},
  ];
  const props=()=>[
    // Before the gate: what was dragged up in the night, and light to see faces by.
    {id:'torch-west',asset:'pine-torch',x:48.2,y:34.0,rotation:0,scale:1.15},{id:'torch-east',asset:'pine-torch',x:55.8,y:34.0,rotation:0,scale:1.15},
    {id:'pale-creek-a',asset:'palisade',x:42.6,y:41.6,rotation:-1.36,scale:1},{id:'pale-creek-b',asset:'palisade',x:43.0,y:45.4,rotation:-1.62,scale:1},{id:'pale-shelf',asset:'palisade',x:64.4,y:46.4,rotation:.5,scale:1},
    {id:'yard-cart',asset:'grain_cart',x:45.8,y:43.6,rotation:.5,scale:1},{id:'road-cart',asset:'grain_cart',x:43.8,y:61.8,rotation:1.3,scale:1},
    {id:'watchtower',asset:'lookout',x:44.6,y:48.6,rotation:.35,scale:1},
    {id:'yard-crate-a',asset:'cargo_crate',x:56.6,y:40.6,rotation:.3,scale:1},{id:'yard-crate-b',asset:'cargo_crate',x:57.4,y:41.4,rotation:1.0,scale:1},{id:'yard-sack-a',asset:'cargo_sack',x:47.4,y:38.2,rotation:.7,scale:1},{id:'yard-sack-b',asset:'cargo_sack',x:46.6,y:38.8,rotation:1.9,scale:1},
    // Houses by the gate, every eave hung with red thread.
    {id:'house-chunrye',asset:'hut',x:62.6,y:39.0,rotation:-.42,scale:1},{id:'house-hollow',asset:'hut',x:66.6,y:57.6,rotation:-.7,scale:.98},
    {id:'house-inner-a',asset:'hut',x:45.2,y:15.2,rotation:.42,scale:1},{id:'house-inner-b',asset:'hut',x:63.2,y:16.8,rotation:-.5,scale:1},
    {id:'house-inner-c',asset:'hut',x:49.8,y:5.8,rotation:.22,scale:1},{id:'house-inner-d',asset:'hut',x:62.0,y:6.8,rotation:-.34,scale:.98},{id:'house-inner-e',asset:'hut',x:40.6,y:8.0,rotation:.5,scale:1},{id:'house-inner-f',asset:'shed',x:69.8,y:10.4,rotation:-.6,scale:.92},
    {id:'wood-inner',asset:'firewood-stack',x:49.2,y:14.0,rotation:.2,scale:1},
    {id:'jars-chunrye',asset:'jar_stand',x:65.6,y:42.8,rotation:-.5,scale:1},{id:'wood-chunrye',asset:'firewood-stack',x:59.6,y:36.6,rotation:.1,scale:1.05},{id:'wash-hollow',asset:'wash_line',x:62.2,y:55.4,rotation:-.5,scale:1},
    // The fire down the road.
    {id:'refuge-deck',asset:'meal_deck',x:59.8,y:68.2,rotation:.2,scale:1},{id:'refuge-wood',asset:'firewood-stack',x:57.4,y:73.5,rotation:.35,scale:1},{id:'refuge-fire-stones',asset:'watch_fire',x:56.8,y:69.4,rotation:.3,scale:1.1},{id:'refuge-sack-a',asset:'cargo_sack',x:54.6,y:71.4,rotation:.4,scale:1},{id:'refuge-sack-b',asset:'cargo_basket',x:55.4,y:72.2,rotation:1.2,scale:1},{id:'refuge-jars',asset:'jar_stand',x:61.4,y:71.2,rotation:-.9,scale:.9},
    // The village's edge on the road.
    {id:'road-post-a',asset:'jangseung-watch',x:48.8,y:79.2,rotation:.1,scale:1.24},{id:'road-post-b',asset:'jangseung-worn',x:55.0,y:79.8,rotation:-.3,scale:1.2},{id:'road-cairn',asset:'seonang-cairn',x:57.0,y:83.4,rotation:.2,scale:1.3},{id:'road-rope',asset:'ritual_rope',x:47.0,y:81.0,rotation:.4,scale:1.15},
    {id:'road-lantern',asset:'stone_lantern',x:44.6,y:56.0,rotation:0,scale:1.1},
    ...[['rock_large',26.8,41.6,.9],['rock_small',31.8,43.2,1.1],['erratic',34.8,48.4,.8],['rock_small',31.0,54.4,1.2],['rock_large',28.6,62.0,.9],['rock_small',33.6,69.0,1.1],['erratic',37.4,75.0,.8],['rock_small',33.4,83.2,1.2],['rock_large',15.6,16.4,.9],['rock_small',20.2,33.0,1.0]]
      .map(([asset,x,y,scale],i)=>({id:'creek-stone-'+i,asset,x,y,scale,rotation:i*1.9%6.28,slopeAdapt:true,loose:true})),
    {id:'creek-log-a',asset:'deadfall',x:36.0,y:54.6,rotation:1.1,scale:.9,loose:true},{id:'creek-log-b',asset:'deadfall',x:29.4,y:68.6,rotation:.5,scale:.9,loose:true},
    {id:'camp-log',asset:'cut-log',x:47.6,y:101.4,rotation:.2,scale:1},
  ];
  const spots=()=>[
    ['start','문으로 오르는 길','',1.4],['gate','북문','문바위 두 봉우리 사이에 선 마을 어귀 문.',2.4],['yard','문 앞 마당','개울 쪽은 바닥이 깊어 여기서 보이지 않는다.',2.4,'yard'],
    ['watch','벼랑 선반 끝','문 지붕과 마당이 발아래 놓인다.',1.6,'watch'],['west','개울 건너 등성이','개울 바닥이 처음부터 끝까지 보인다.',1.6,'westVantage'],
    ['left-lane','마른 개울','',1.6,'leftLane'],['right-lane','무너진 벼랑길','선반에서 마당으로 내려오는 돌무더기.',1.6,'rightLane'],['refuge','화톳불','먼저 나온 사람들이 모인 자리.',2.2,'refuge-fire'],
  ].map(([id,name,note,r,anchor])=>({id:'draft-anchor-'+id,name,note,r,at:at(anchor??id)}));
  return {
    land,play:[6,6,104,91],seed:404,crags,props,
    environment:{cameraBounds:[3,4,104,86],title:'문 밖에 남은 사람들',climate:'pass',tileset:'yeonmok'},
    // Many feet went over the yard last night; hardly any ever go up to the shelf.
    paint:(x,y,m,{slope,wet})=>{
      const n=fbm(x*.42,y*.42,3,41)-.5,main=nearest(road,x,y).d,yard=Math.hypot((x-51.6)/9.4,(y-40.2)/7.4)+n*1.5,fire=Math.hypot(x-56.8,y-69.2)/4.6+n*1.2,lane=Math.hypot((x-53.6)/5.2,(y-19.5)/9.5)+n*1.4;
      if(m==='rock'||slope>31)return m;
      if(yard<.62||lane<.72)return 'path';
      if(yard<1.02||fire<.95||lane<1.05)return main<1.1?'path':'dirt';
      if((m==='path'||m==='dirt')&&main>2.4&&wet>1&&!(Math.hypot(x-52.4,y-99.6)<6)&&fbm(x*.21+7,y*.21,3,19)+n*.5>.42)return 'grass';
      return m;
    },
    keepClear:[[52,30,5.4],[52.2,40,5],[56.8,69.2,3.6],[71,33.6,2.6],[75.6,30.6,1.5],[78,27.6,1.5],[79.6,21.6,5.6],[52.4,99.6,5.6]],
    wood:{reach:17,veil:1,step:2.9,
      trees:(x,y,{slope,level,way,want})=>{
        if(Math.abs(x-52)<6.5&&y>40&&y<70)return 0;
        if(Math.hypot((x-81)/12,(y-17)/13)<1||x>80&&x<100&&y>19&&y<31)return 0; // sky behind the poles, and the first sun on them
        if(x>41&&x<72&&y>32&&y<76)return want*.04;
        if(Math.abs(x-52)<7.5&&y>=66)return 0; // the road, seen from the camp to the gate
        if(x>42&&x<66&&y>=76)return y>93?want*.10:want*.14;
        if(x>40&&x<66&&y<32)return want*(y<12?.5:.14);
        if(x>70&&x<84&&y>31&&y<66)return want*.16;
        if(x>22&&x<41&&y>30&&y<90)return want*.12;
        return want*.95;
      },
      tall:(x,y,level)=>level>12?1:.78,brush:()=>1,
      herb:(x,y,u)=>u<.88?'mountain-grass':'fern'},
    // Stakes close what is left between the rock and the posts of the gate.
    fences:[{id:'wing-west',style:'stockade',curve:false,gaps:[],points:[[47.7,30.5],[49.2,30.2]],surfaceId:'ground'},{id:'wing-east',style:'stockade',curve:false,gaps:[],points:[[54.8,30.2],[56.3,30.5]],surfaceId:'ground'}],
    scene:()=>({walls:BANKS.flatMap(line=>bankFacing(land,line,{steep:.5,low:.4}))}),
    restSpot:l=>l.id==='rest-act1-04'?{...l,name:'북문 바깥 길목',note:'문으로 오르는 길가. 동트기 전, 문바위 사이로 횃불이 보인다.',rect:{x:44.6,y:93.0,width:15.2,height:13.2}}:l,
    story:()=>({spots:spots(),campaign:{schemaVersion:1,stage:4,mapId:'act1-04-cte3',anchors:ANCHORS,
      placements:{'p-archer':'p-archer','p-mage':'p-mage'},
      actorSites:{...FOES,...Object.fromEntries(Object.entries(FOLK).map(([id,[name,,x,y]])=>[id,{kind:'npc',role:'refugee',name,site:[x,y],look:[52,40]}])),'npc-chunrye':{kind:'npc',role:'defense',site:at('npc-chunrye'),look:[52,40]},'npc-hwigyeom':{kind:'ally',role:'defense',site:at('npc-hwigyeom'),look:[49,52]},objective:{kind:'target',role:'defense',site:at('gate')}},
      spawnSites:WAVES,behaviors:BEHAVIORS,refuge:REFUGE,convoy:[],triggerRadii:{},
      rest:{type:'rest',locationId:'rest-act1-04',center:[52.2,99.6],heading:[0,-1],
        sockets:{campfire:[52.2,99.6],practice:[49.1,98.04],departure:[55.1,96.9]},arrival:{stand:[50.96,101.1],toward:[52,30]},
        camera:{eye:[52.2,104.3,6.4],target:[52.2,98.6,5.55],fov:48,portrait:{eye:[52.4,111.4,9.2],target:[52.2,98.6,5.2],fov:57}},
        departure:{route:[[50.59,98.95],[51.4,97.2],[52.3,95.2],[52.6,91],[52.2,82.6],[50.4,74.6],[47.8,68.2],[46.6,61.4],[47.6,55.2],[49.0,51.6]]}}}}),
  };
}
