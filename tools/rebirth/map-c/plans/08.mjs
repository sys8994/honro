// 1막 8장 · 돌아오는 빈 상여. One long bare ridge under the moon with buckwheat in
// flower on its south side. An empty bier goes to and fro along the top, tied to a
// post at either end; at the foot of the hill stands the store it wants to go home to.
import {createLand,clamp,fbm,lerp,nearest,smooth,within} from '../land.mjs';
import {bankFacing} from '../fields.mjs';
import {band} from '../crag.mjs';
import {pineKind} from '../wood.mjs';

const grid={cellMeters:.8,cell:.8,width:188,height:138,origin:[-10,-16]};
const CREST=[[-10,21,10.4,1.0],[4,24.8,13.2,1.2],[14,28.2,15.2,1.3],[20.6,30.4,16.4,2.0],[29,29.2,13.9,1.4],[38,27.2,11.5,1.5],[47,25.2,13.2,1.3],[57,24.6,15.0,1.7],[66,25.4,13.6,1.3],[75,27.6,11.6,1.5],[84,30.2,14.3,1.3],[92.4,32.4,17.0,2.0],[100,33.6,14.6,1.2],[110,35.4,11.4,1.2],[121,39,9.0,1.0],[141,46,7.6,1.0]];
const PINE=[60.6,22.4];
const POND={at:[6.4,60.4],r:7.6,level:1.25};
const ANCHORS={start:[103.2,74.4],'p-archer':[102.2,73.2],'p-mage':[104.8,73.4],'p-knight':[103.6,75.9],
  // The bier starts from the east end and is on its way west.
  bier:[74.0,27.4],boss:'bier','bier-knot-0':[21.4,31.0],knotWest:'bier-knot-0','bier-knot-1':[91.4,32.6],knotEast:'bier-knot-1',
  courtyard:[31.0,65.0],store:[28.2,64.0],storeHollow:[41.0,59.0],exit:[57.6,5.6],spawn:[19.6,69.4],
  westSaddle:[38,27.2],hump:[57,24.6],eastSaddle:[75,27.6],hollow:[57.4,9.6],flowers:[102.4,56.4],westBay:[42.6,51.0],eastBay:[72.0,54.6],
  'trace-store':[28.4,64.2],'trace-rite':[57.4,12.6],
  'supply-lamp-east':[90.2,34.2],'supply-lamp-west':[19.4,31.8],'supply-lamp-yard':[34.8,60.2]};
const at=name=>{let v=ANCHORS[name];while(typeof v==='string')v=ANCHORS[v];return v;};
const foe=(kind,role,x,y,look,more)=>({site:[x,y],kind,role,level:8,...(look&&{look}),...more});
const lead={level:9,elite:true};
const straw=(role,x,y,look,body)=>foe('human',role,x,y,look,{name:'들린 허수아비',body:'straw-'+body});
const SKY=[74,27.4,13.2],NORTH=(x,y)=>[x+(57.8-x)*.25,y-12];
const FOES={
  // Who walks with the bier: a light in front, those who weep behind.
  's8-17':foe('lantern','E1',69.4,27.4,[60,24.8],lead),'eco-bier-descent-watch':foe('mourner','E1',77.4,27.4,[74,27.4]),'s8-31':foe('mourner','E1',78.4,29.4,[74,27.4]),'s8-2':foe('ghost','E1',80.6,29.2,[74,27.4]),
  // Up to the waist in the flowers over the road, with their faces to the sky line.
  's8-4':foe('mourner','E2',99.4,57.2,SKY),'s8-26':foe('mourner','E2',105.4,54.0,SKY),'s8-0':foe('hound','E2',101.6,60.4,SKY),'s8-6':foe('hound','E2',107.4,57.4,SKY),'eco-east-store-entry':foe('hound','E2',103.6,51.4,SKY),
  // The east post.
  's8-7':foe('warden','E3',95.6,31.4,[88,38],lead),'s8-20':foe('crow','E3',93.6,29.0,SKY,{...lead,altitudeAt:'bier-knot-1',airOffset:4.8}),'s8-23':foe('crow','E3',97.4,34.4,SKY,{altitudeAt:'bier-knot-1',airOffset:3.6}),'s8-9':foe('lantern','E3',88.4,34.8,[80,44]),
  // What roots in the fields, and what was put up against the birds.
  's8-1':foe('boar','E4',69.4,50.8,[66,52],lead),'s8-5':foe('boar','E4',74.8,57.8,[72,60],lead),'s8-12':straw('E4',64.4,43.6,[74,27.4],1),
  's8-11':foe('boar','E5',42.4,50.6,[40,52],lead),'s8-25':foe('boar','E5',47.2,57.8,[45,60],lead),'s8-21':straw('E5',43.6,40.8,[74,27.4],2),
  // They wait at the store for it to come home.
  's8-10':foe('hound','E6',33.4,61.2,[27,62.4]),'s8-24':foe('hound','E6',30.6,69.0,[27,62.6]),'eco-court-recess':foe('hound','E6',36.6,66.6,[28,63]),'s8-14':foe('lantern','E6',29.0,66.8,[34,60]),'s8-16':foe('ghost','E6',31.8,59.4,[27,62.4]),'s8-8':foe('ghost','E6',29.4,64.6,[26.4,62.0]),
  // The west post.
  's8-30':foe('warden','E7',17.2,30.2,[26,36],lead),'s8-28':foe('lantern','E7',25.4,31.6,[32,38]),'s8-35':foe('lantern','E7',20.6,35.4,[28,44]),'s8-19':foe('ghost','E7',23.2,28.6,[34,28]),'s8-13':foe('bat','E7',18.6,27.4,[30,30],{altitudeAt:'bier-knot-0',airOffset:4.4}),
  // Among the posts behind the hill some have roots that walk.
  's8-15':foe('warden','E8',51.4,8.0,NORTH(51.4,8)),'s8-18':foe('warden','E8',64.2,7.8,NORTH(64.2,7.8)),'s8-22':foe('warden','E8',68.0,10.4,NORTH(68,10.4)),'s8-27':foe('ghost','E8',55.8,12.0,[57.4,11.0]),'s8-32':foe('ghost','E8',59.2,12.2,[57.4,11.0]),
  // Over the hump.
  'eco-north-ridge-watch':foe('crow','E9',55.4,22.4,SKY,{altitudeAt:'hump',airOffset:5.2}),'s8-29':foe('crow','E9',59.6,22.0,SKY,{altitudeAt:'hump',airOffset:4.4}),'s8-3':foe('crow','E9',61.2,26.2,SKY,{altitudeAt:'hump',airOffset:4.0}),'s8-34':foe('crow','E9',53.0,25.6,SKY,{...lead,altitudeAt:'hump',airOffset:4.8}),'s8-33':foe('bat','E9',49.0,21.4,[52,14],{altitudeAt:'hump',airOffset:3.0}),
};
const WAVES={
  'stage8-first-seal/0':foe('hound','R1',19.6,67.4,[28,48]),'stage8-first-seal/1':foe('hound','R1',21.0,71.0,[28,48]),'stage8-first-seal/2':foe('mourner','R1',23.6,72.6,[28,48]),'stage8-first-seal/3':foe('mourner','R1',19.0,64.6,[28,48]),
  'stage8-settled-crows/0':foe('crow','R2',31.0,60.0,[31,65],{altitudeAt:'courtyard',airOffset:6.2}),'stage8-settled-crows/1':foe('crow','R2',35.4,61.0,[31,65],{altitudeAt:'courtyard',airOffset:7.0}),'stage8-settled-crows/2':foe('crow','R2',22.6,65.0,[31,65],{altitudeAt:'courtyard',airOffset:5.6}),'stage8-settled-crows/3':foe('bat','R2',24.6,71.4,[31,65],{altitudeAt:'courtyard',airOffset:4.6}),
  'stage8-low-health/0':foe('hound','R3',55.6,73.4,[40,67]),'stage8-low-health/1':foe('hound','R3',57.4,70.6,[40,67]),'stage8-low-health/2':foe('mourner','R3',59.2,73.6,[40,67]),'stage8-low-health/3':foe('mourner','R3',60.8,71.0,[40,67])};
// The road along the top, post to post.
const RIDGE=[[21.4,31.0],[29,29.2],[38,27.2],[47,25.2],[57,24.6],[66,25.4],[75,27.6],[84,30.2],[91.4,32.6]];
RIDGE.forEach((p,i)=>{ANCHORS['ridge-'+i]=p;});
const walking={mission:'wait',trigger:'flag',flag:'event:procession',alarm:'procession',after:'escort',target:'boss'};
const BEATS={boss:{line:RIDGE.map((_,i)=>'ridge-'+i),ties:{'bier-knot-0':0,'bier-knot-1':1},way:-1,slack:17,stride:7.5,pace:1.8,reach:11,
  home:['westSaddle','carry-1','carry-2','carry-3','carry-4','courtyard'],homeStride:17,homePace:2.4,
  // A light in front, and those who weep behind.
  company:{'s8-17':[4.2,.3],'eco-bier-descent-watch':[-3.2,-.45],'s8-31':[-4.6,.4],'s8-2':[-6.6,0]},call:'event:procession',after:'hunt'}};
const wait=(anchor,radius,alarm=anchor)=>({mission:'wait',trigger:'approach',anchor,radius,alarm});
const BEHAVIORS={
  boss:{mission:'hold'},'s8-17':walking,'eco-bier-descent-watch':walking,'s8-31':walking,'s8-2':walking,
  // What looks up at the bier is roused together, by a step too near or by a blow.
  's8-4':wait('flowers',8),'s8-26':wait('flowers',8),'s8-0':wait('flowers',8),'s8-6':wait('flowers',8),'eco-east-store-entry':wait('flowers',8),
  's8-7':wait('bier-knot-1',9),'s8-20':wait('bier-knot-1',14),'s8-23':wait('bier-knot-1',14),'s8-9':wait('bier-knot-1',12),
  's8-1':wait('eastBay',8.5),'s8-5':wait('eastBay',8.5),'s8-11':wait('westBay',8.5),'s8-25':wait('westBay',8.5),
  's8-10':wait('courtyard',10),'s8-24':wait('courtyard',10),'eco-court-recess':wait('courtyard',10),'s8-14':{...wait('courtyard',10),after:'escort',target:'boss'},'s8-16':wait('courtyard',10),'s8-8':wait('courtyard',10),
  's8-30':wait('bier-knot-0',9),'s8-28':wait('bier-knot-0',12),'s8-35':wait('bier-knot-0',12),'s8-19':wait('bier-knot-0',12),'s8-13':wait('bier-knot-0',14),
  's8-27':wait('hollow',6.5,'rite'),'s8-32':wait('hollow',6.5,'rite'),
  'eco-north-ridge-watch':wait('hump',12),'s8-29':wait('hump',12),'s8-3':wait('hump',12),'s8-34':wait('hump',12),'s8-33':wait('hump',12),
};
for(const id of ['s8-15','s8-18','s8-22']){ANCHORS['post-'+id]=FOES[id].site;BEHAVIORS[id]=wait('post-'+id,5.6,'posts');}
for(const id of ['s8-12','s8-21']){ANCHORS['straw-'+id]=FOES[id].site;BEHAVIORS[id]=wait('straw-'+id,6.2,id);}

// White from the foot of the hill to the road on its back.
const FIELDS=[
  [[61.6,30],[66.4,28.0],[72,24.2],[78.4,25.4],[84,31.6],[87.4,37.6],[91.4,45],[94.6,53],[94.4,61],[88,66.6],[76,66.8],[64.8,66],[60.2,57],[59.8,46],[60.4,36]],
  [[31.4,31.2],[35.4,25.0],[42.0,24.4],[48.4,28.0],[51.8,33],[52.2,42],[50.2,52],[48.6,62.6],[42.4,63.6],[38.2,58],[36.0,50],[26,52.6],[21.8,46],[22.4,38.6],[26.4,34.8]],
  [[99.0,63.6],[101.6,55],[104.4,48],[109.6,44.6],[116,46.6],[118.6,54],[117.6,63],[112,67.4],[104.6,68.4]],
];
const YARD=[[20.6,59.4],[23.0,56.0],[29.0,55.2],[37.6,57.0],[39.8,64.6],[36.4,71.4],[27,72.6],[20.4,68.6]];
const HOLLOW=[[42.8,4.0],[48.6,-1.6],[66.8,-1.8],[73.6,3.4],[74.6,10.0],[70.8,15.0],[62.4,17.0],[51.6,16.8],[44.2,14.2],[41.4,9.4]];
const BANKS=[[[62.4,48.2],[67.4,47.2],[73.2,48.8]],[[80.4,45.6],[86,45.0],[91.4,47.6]],[[64.8,59.4],[70.8,58.4],[76.0,59.6]],[[82.2,58.6],[88,57.8],[93.8,59.4]],[[39.2,44.6],[45,43.8],[50.4,45.4]],[[39.6,55.4],[44.4,54.6],[49.4,55.8]],[[107,58.4],[112,57.2],[117.2,58.8]]];

export default function(){
  const land=createLand({grid,seed:808});
  const mass=[
    ...CREST.map(r=>r.slice(0,3)),
    // Behind the hill, as if it had never been hollowed out.
    [-10,-16,17],[-10,4,14.4],[8,-16,20],[8,6,16.8],[20,14,16.4],[26,-14,19],[28,2,16.6],[31,12,14.4],[40,-16,16],[40,-6,13.8],[41,20,12.6],[52,19,14.0],[63,19,13.8],[74,20,11.8],[57,8,13],[58,-4,10.4],[59,-16,11.4],[74,-6,13.4],[76,-16,16],[84,2,15.6],[86,14,14.8],[88,-16,19],[98,4,17.4],[98,20,16.6],[110,-10,20],[112,10,16.8],[112,24,13.6],[126,-12,21],[128,10,17],[128,26,12.6],[141,-10,20],[141,14,15],[141,32,10.4],
    // The west spur and the bluff over the black water.
    [17.6,40,13.2],[16.6,48,10.4],[15.8,56,7.6],[16.6,63,5.0],[15.6,72,3.4],[4,38,9.6],[-2,46,6.4],[-10,40,9.4],[-10,58,4.0],[-6,70,2.6],[4,74,1.9],[-10,84,2.4],
    [6,52,3.4],[10,60,2.0],[3,62,.9],
    // The west bay.
    [30,38,9.4],[24,46,8.4],[34,46,6.9],[29,52,5.5],[42,38,9.6],[42,47,7.2],[41,55,4.9],[31,59,3.5],[38,63,3.0],[46,62,3.5],
    // The middle spur.
    [57.4,34,13.6],[56.2,44,11.2],[54.8,54,8.0],[53.6,62,5.2],[52.8,69,3.5],
    // The east bay.
    [66,35,11.4],[68,45,8.4],[70,55,5.8],[72,65,3.9],[78,39,9.8],[80,50,7.2],[82,60,5.0],[84,69,3.6],[62.4,50,8.2],[62.4,61,4.7],
    // The east spur and the bay where the road comes in.
    [94.8,42,13.0],[97.4,51,9.3],[99.0,60,6.1],[99.8,67,4.3],[106,44,9.8],[108,53,7.0],[109,61,5.4],[109,68,4.6],[108,75,4.1],[117,50,8.6],[118.6,62,6.4],[119,72,4.9],[128,52,8.8],[128,62,7.0],[128.6,72,6.0],[141,58,8.6],[141,70,7.6],[141,84,6.2],[128,86,4.6],[112,88,3.2],
    // The foot of the hill.
    [18,82,2.4],[30,80,2.4],[44,79,2.4],[56,80,2.4],[70,80,2.6],[84,81,2.9],[98,82,3.4],[12,94,1.4],[40,94,1.3],[70,94,1.6],[100,94,2.4],
  ];
  const ways={
    ridge:[[8,26.2,14.0,1.2],[14,28.2,15.2,1.2],[20.6,30.4,16.35,1.7],[29,29.2,13.9,1.1],[38,27.2,11.5,1.2],[47,25.2,13.2,1.1],[57,24.6,14.95,1.4],[66,25.4,13.6,1.1],[75,27.6,11.6,1.2],[84,30.2,14.3,1.1],[92.4,32.4,16.95,1.7],[100,33.6,14.6,1.1],[110,35.4,11.4,1.1],[121,39,9.1,1.1],[131,43,8.2,1.0]],
    foot:[[141,64.6,8.0,1.6],[134,67.2,6.9,1.6],[127,69.8,6.0,1.6],[117.6,72.6,4.9,1.5],[108,73.8,4.2,1.6],[98,75,3.7,1.4],[86,73.6,3.35,1.3],[73.4,70.8,3.4,1.3],[61,69.8,3.35,1.3],[50,70.4,3.1,1.3],[39.4,68.2,3.0,1.4],[31.4,65.2,3.0,1.7]],
    // The way the bier was carried down from the ridge last night, and wants to be again.
    carry:[[38,27.2,11.5,1.3],[37.2,33.6,10.0,1.25],[34.4,41.0,8.2,1.25],[34.8,48.6,6.3,1.25],[33.2,56.2,4.3,1.3],[31.2,63.6,3.1,1.7]],
    west:[[31.2,65.2,3.1,1.3],[23.4,68.6,3.15,1.2],[18.2,64.4,4.6,1.1],[16.0,57.4,7.0,1.1],[16.6,49.6,9.8,1.1],[17.8,41.0,12.8,1.1],[20.4,32.4,16.1,1.4]],
    east:[[108,73.8,4.2,1.4],[107.4,64.6,5.0,1.2],[104.4,56.2,6.9,1.2],[100.4,49.0,9.5,1.2],[96.6,41.6,13.0,1.2],[93.0,34.0,16.7,1.5]],
    middle:[[52.4,70.2,3.2,1.2],[54.0,61.4,5.6,1.1],[55.2,52.4,8.6,1.1],[56.4,43.4,11.4,1.1],[57.2,33.8,13.7,1.1],[57.2,25.6,14.9,1.4]],
    bay:[[80.4,72.4,3.35,1.2],[79.0,62.4,4.7,1.1],[77.0,52.4,6.9,1.1],[77.2,42.2,9.0,1.1],[75.8,33.4,10.9,1.1],[75.2,28.2,11.6,1.2]],
    // Round the back, saddle to saddle, under everything that walks above.
    behind:[[38,27.2,11.5,1.2],[34.0,22.6,10.0,1.1],[34.8,16.4,8.2,1.1],[40.0,11.6,6.3,1.2],[47.4,9.8,5.1,1.3],[57.4,9.6,4.7,1.8],[67.2,9.8,5.1,1.3],[74.8,11.8,6.3,1.2],[80.0,16.2,8.2,1.1],[80.4,22.6,10.0,1.1],[75.4,27.2,11.6,1.2]],
    north:[[57.4,9.6,4.7,1.6],[57.6,4.8,5.1,1.4],[58.4,-1.4,6.4,1.3],[60.2,-8,8.4,1.3],[60.4,-16,10.8,1.3]],
  };
  land.plate([...mass,...['foot','carry','west','east','middle','bay'].flatMap(k=>ways[k].filter((_,i)=>i%2===1).map(p=>p.slice(0,3)))]);
  land.ridge(CREST,{run:1.5,soft:2.4});
  // North of the crest the hill has fallen away. What is left stands round a bowl.
  land.set((x,y,z)=>{
    const d=within(HOLLOW,x,y)+(fbm(x*.3,y*.3,3,81)-.5)*1.8;
    return d<=-3.6?z:lerp(z,Math.min(z,4.8+(fbm(x*.13,y*.13,3,83)-.5)*1.1),smooth(Math.pow(clamp((d+3.6)/4.2),.8),0,1));
  });
  // The spur ends in the water on its west side.
  land.set((x,y,z)=>{const d=POND.r+(fbm(x*.24,y*.24,3,85)-.5)*3-Math.hypot(x-POND.at[0],(y-POND.at[1])*.86);return d<=-2.6?z:Math.min(z,lerp(z,-.35,smooth(clamp((d+2.6)/4.0),0,1)));});
  for(const [name,line] of Object.entries(ways))land.way(line,{name});
  for(const line of BANKS)land.wall(line,{lift:1.5,soft:.55,reach:4.2,ragged:.6,clear:2.2});
  const sown=(x,y)=>Math.max(...FIELDS.map(p=>within(p,x,y)));
  land.weather({swell:.8,rib:1.2,bed:1.1,hold:9,mask:(x,y)=>smooth(-Math.max(sown(x,y),within(YARD,x,y),within(HOLLOW,x,y)),-.5,4)*(x>10&&x<118&&y>20&&y<84?.55:1)});
  land.level(YARD,3.1,{soft:1.4,ragged:.4});
  land.clearing(103.4,74.4,3.95,3.4,{firm:.7}).clearing(92.2,32.6,16.95,2.9,{firm:.75}).clearing(20.8,30.6,16.35,2.9,{firm:.75}).clearing(57.2,24.7,14.95,2.2,{firm:.7}).clearing(31.0,65.0,3.05,4.6,{firm:.7}).clearing(57.4,10.2,4.7,4.2,{firm:.6}).clearing(127.4,70.0,6.0,5.8,{firm:.24});
  land.tread();
  land.shelf(PINE[0],PINE[1],1.7);
  land.ease();
  land.pond({id:'black-pond',level:POND.level,at:POND.at,flow:[0,0],reach:22});
  land.settle();
  const seat=(x,y,r=.5,most=18)=>{
    for(let d=0;d<4;d+=.2)for(let k=0;k<(d?12:1);k++){
      const a=k/12*Math.PI*2+d,u=x+Math.cos(a)*d,v=y+Math.sin(a)*d;let ok=true;
      for(let i=0;i<8&&ok;i++)ok=land.degrees(u+Math.cos(i*.785)*r,v+Math.sin(i*.785)*r)<most;
      if(ok&&land.degrees(u,v)<most)return [+u.toFixed(2),+v.toFixed(2)];
    }
    console.log('! no level seat near',x,y);return [x,y];
  };
  for(const f of Object.values({...FOES,...WAVES}))if(!f.altitudeAt&&[0,1,2,3,4,5,6,7].some(i=>land.degrees(f.site[0]+Math.cos(i*.785)*.5,f.site[1]+Math.sin(i*.785)*.5)>26))f.site.splice(0,2,...seat(...f.site,.4,24));

  const crags=()=>[
    // The face the hill shows to the north.
    ...band({id:'north-face',line:[[45.4,18.4],[51.6,19.8],[57.6,20.0],[63.6,19.8],[69.4,17.8]],every:6.2,half:[3.3,1.8,5.2],rise:-.25,step:.8}),
    {id:'hollow-west',form:'c04-te7',at:[38.6,2.2],half:[5.0,4.2,12.5],yaw:28,lean:.04,step:1.25},
    {id:'hollow-east',form:'c04-te4',at:[77.6,2.6],half:[5.4,4.4,15],yaw:-34,lean:-.03,step:1.35},
    {id:'west-head',form:'c04-te5',at:[14.6,23.6],half:[4.2,3.2,6.6],yaw:18,lean:.04,step:.95},
    {id:'east-head',form:'c04-te10',at:[97.0,27.0],half:[4.2,3.0,6.2],yaw:-14,lean:-.04,step:.95},
    {id:'bluff',form:'c04-te7',at:[12.2,51.6],half:[2.6,3.8,5.6],yaw:8,lean:-.03,step:.85},
    {id:'south-stone',form:'c04-te5',at:[66.6,79.2],half:[3.4,2.6,4.4],yaw:22,lean:.03,step:.85},
  ];
  const far=(id,x,y,z,hx,hy,hz,yaw,step,lean,seed)=>({version:1,id,step,ops:[],domain:[-1,1].map(s=>[x,y,z].map((v,i)=>+(v+s*([hx,hy,hz][i]*(i<2?1.42:1.24)+4)).toFixed(3))),
    base:{shape:'island',center:[x,y,z],half:[hx,hy,hz],seed,variation:.96,outcrop:{kind:'spire',lean}},surfaceProfile:{version:2,kind:'granite-fractured',seed},transform:{offset:[0,0,0],scale:1,yawDeg:yaw},scenic:true,fixed:true});
  const bodies=()=>[far('summit-a',22,-58,10,12,11,36,25,4,.24,380757283),far('summit-b',88,-62,12,13,11,40,-24,4,-.15,397534902),far('summit-c',128,-50,14,11.5,9.5,38,37,4,-.15,414312521)];
  // Dug up and planted again the other way round: every one of them looks up the path.
  const TURNED=[['quiet',53.8,6.4],['worn',50.2,5.0],['watch',47.4,3.4],['quiet',61.4,6.6],['watch',66.4,5.0],['worn',69.8,3.0],['watch',55.0,2.2],['quiet',60.8,2.0],['worn',72.0,7.4],['quiet',45.2,6.6]];
  const props=()=>[
    // The store with room for one bier, and the yard before it.
    {id:'bier-store',asset:'shed',x:25.8,y:61.2,rotation:.62,scale:1.35},{id:'store-poles',asset:'log-pile',x:30.2,y:58.8,rotation:.2,scale:.85},{id:'store-jars',asset:'jar_stand',x:22.4,y:66.6,rotation:1.2,scale:.8},{id:'store-load',asset:'jige_load',x:29.4,y:61.2,rotation:.9,scale:1,loose:true},
    {id:'yard-lantern',asset:'stone_lantern',x:34.0,y:59.4,rotation:0,scale:1.05},{id:'yard-cairn',asset:'seonang-cairn',x:39.0,y:71.2,rotation:.4,scale:1.2},{id:'yard-post-a',asset:'jangseung-worn',x:42.2,y:66.0,rotation:-1.9,scale:1.1},
    // Lamps along the back of the hill. Nobody has come up to light them.
    {id:'east-lantern',asset:'stone_lantern',x:89.6,y:34.6,rotation:0,scale:1.05},{id:'west-lantern',asset:'stone_lantern',x:18.6,y:31.9,rotation:0,scale:1.05},
    {id:'east-cairn',asset:'seonang-cairn',x:88.6,y:30.0,rotation:.2,scale:1.1},{id:'west-cairn',asset:'seonang-cairn',x:23.8,y:28.4,rotation:1.4,scale:1.2},{id:'hump-cairn',asset:'seonang-cairn',x:54.2,y:27.2,rotation:.8,scale:1.25},
    // The one tree left on the back of the hill.
    {id:'hump-pine',asset:'pine_b',x:PINE[0],y:PINE[1],rotation:2.3,scale:1.5,...pineKind(808,.62)},
    ...[['a',116.4,68.6,1.3],['b',50.6,76.4,1.35],['c',43.8,74.6,1.2],['d',69.0,77.0,1.25],['e',18.0,74.0,1.2]].map(([id,x,y,scale],i)=>({id:'road-pine-'+id,asset:i%2?'pine_a':'pine_b',x,y,rotation:i*2.1%6.28,scale,...pineKind(820+i*37),loose:true})),
    // The rite that was broken off.
    {id:'rite-table',asset:'stone-offering-altar',x:57.4,y:11.4,rotation:0,scale:1.15},{id:'rite-light-a',asset:'cave-candle',x:56.0,y:11.2,rotation:0,scale:1},{id:'rite-light-b',asset:'cave-candle',x:58.8,y:11.2,rotation:.4,scale:1},
    ...TURNED.map(([look,x,y],i)=>({id:'turned-'+i,asset:'jangseung-'+look,x,y,rotation:Math.PI+Math.atan2(x-57.8,14)*.5+((i*7)%5-2)*.03,scale:1.08+i%3*.07})),
    // The road where it comes in.
    {id:'road-cairn',asset:'seonang-cairn',x:112.4,y:76.6,rotation:.3,scale:1.1},{id:'road-stone',asset:'rock_large',x:103.6,y:71.6,rotation:.7,scale:1,loose:true},
    {id:'camp-log',asset:'cut-log',x:123.8,y:73.2,rotation:-.5,scale:1},
    ...[[68.0,38.4,2.4],[83.6,41.0,-.4],[86.0,63.0,.9],[45.8,34.4,.3],[28.6,43.4,1.6],[112.2,51.2,-.7]].map(([x,y,rotation],i)=>({id:'scarecrow-'+i,asset:'scarecrow',x,y,rotation,scale:1,loose:true})),
    ...[['rock_large',65.6,54.4,1.1],['erratic',84.2,52.6,1],['rock_large',89.4,55.0,.9],['bedrock',70.6,42.0,.9],['erratic',46.8,49.4,1],['rock_large',40.0,41.2,1],['bedrock',28.4,47.8,.8],['rock_large',114.0,62.0,1],['erratic',104.8,46.0,.9],['rock_large',80.4,66.4,.9],['erratic',58.8,63.4,1],['rock_small',36.6,53.6,1.2],['erratic',50.6,37.6,.9],['rock_large',97.4,68.6,1]]
      .map(([asset,x,y,scale],i)=>({id:'field-stone-'+i,asset,x,y,scale,rotation:i*1.9%6.28,loose:true})),
  ];
  const spots=()=>[
    ['start','등성이 아랫길','등마루가 한눈에 올려다보인다.',1.8],['knot-west','서쪽 말뚝','',1.8,'bier-knot-0'],['knot-east','동쪽 말뚝','',1.8,'bier-knot-1'],['bier','등마루 안부','',2.6,'eastSaddle'],['hump','등마루 허리','',2.0],['court','곳집 앞마당','상여를 두는 집.',3.1,'courtyard'],
    ['hollow','장승골','장승들이 모두 등을 보이고 서 있다.',3.0],['exit','윗마당 가는 길','',1.8],['east-bay','동쪽 메밀밭','',2.0,'eastBay'],['west-bay','서쪽 메밀밭','',2.0,'westBay'],
  ].map(([id,name,note,r,anchor])=>({id:'draft-anchor-'+id,name,note,r,at:at(anchor??id)}));
  return {
    land,play:[4,4,118,86],seed:808,crags,bodies,props,discharge:.4,
    environment:{cameraBounds:[1,1,121,84],title:'돌아오는 빈 상여',climate:'ridge',tileset:'yeonmok'},
    paint:(x,y,m,{slope})=>{
      if(m==='path'||m==='rock')return m;
      if(sown(x,y)>.2&&slope<34)return 'dirt';
      return m;
    },
    keepClear:[[103.4,74.4,4],[92.2,32.6,6],[20.8,30.6,6],[57.2,24.7,5],[31,65,7],[25.8,61.2,6],[57.4,9.6,12],[127.4,70,5.8],[130,73.4,2.6],[133,76.6,2.6],[136,79.4,2.6]],
    wood:{reach:16,veil:1,step:2.9,scree:.35,bank:.8,
      // The back of the hill is bare against the sky. Trees keep to what lies behind and below.
      trees:(x,y,{want,stand})=>{
        const grove=smooth(stand,.48,.62)*.8,c=nearest(CREST,x,y);
        if(sown(x,y)>-2.0||within(YARD,x,y)>-2)return 0;
        if(c.d<8&&x>8&&x<112)return 0;
        // From the road at its foot the whole line of it can be seen.
        if(x>20&&x<118&&y>30&&y<79)return 0;
        if(within(HOLLOW,x,y)>-1.5)return 0;
        if(y<22)return want*.8;
        if(x<20&&y<56)return grove*.9;
        if(x>118)return grove*(y>60&&y<78?.2:.8);
        return y>78?grove*.9:grove*.18;
      },
      tall:(x,y,level)=>level>14?1:.8,brush:(x,y)=>sown(x,y)>-.8?0:.8,herb:(x,y,u)=>sown(x,y)>-.6?null:u<.84?'mountain-grass':'fern'},
    fences:[],hydrology:{},
    scene:()=>({water:{shallow:[.026,.032,.032],deep:[.004,.009,.013],open:.75},crops:FIELDS.map(poly=>({kind:'buckwheat',poly})),
      walls:BANKS.flatMap(line=>bankFacing(land,line)),sculpts:{'bier-store':'shed_v3'}}),
    restSpot:l=>l.id==='rest-act1-08'?{...l,name:'창고 앞 길목',note:'등성이가 올려다보이는 길가.',rect:{x:119.6,y:62.6,width:18.4,height:18.6}}:l,
    story:()=>({spots:spots(),campaign:{schemaVersion:1,stage:8,mapId:'act1-08-cte3',anchors:ANCHORS,
      placements:Object.fromEntries(['p-archer','p-mage','p-knight'].map(k=>[k,k])),
      actorSites:{boss:{kind:'boss',role:'boss',site:at('bier'),look:[60,24.8],body:'village-bier'},'bier-knot-0':{kind:'target',role:'bier',site:at('bier-knot-0'),name:'서쪽 말뚝'},'bier-knot-1':{kind:'target',role:'bier',site:at('bier-knot-1'),name:'동쪽 말뚝'},...FOES},
      spawnSites:WAVES,behaviors:BEHAVIORS,beats:BEATS,triggerRadii:{},
      convoy:['bier','westSaddle','carry-1','carry-2','carry-3','carry-4','courtyard'],
      waveSites:{'stage8-first-seal':[0,1,2,3].map(i=>WAVES['stage8-first-seal/'+i].site),'stage8-settled-crows':[0,1,2,3].map(i=>WAVES['stage8-settled-crows/'+i].site),'stage8-low-health':[0,1,2,3].map(i=>WAVES['stage8-low-health/'+i].site)},
      voices:{'let-go':{broken:2},'posts-turn':{after:'woke-posts'}},
      rest:{type:'rest',locationId:'rest-act1-08',center:[127.8,69.4],heading:[-.69,-.724],
        sockets:{campfire:[127.8,69.4],practice:[124.0,71.0]},arrival:{stand:[128.8,72],toward:[92,32]},
        camera:{eye:[132.6,74.4,9.0],target:[127.0,68.6,6.7],fov:52,portrait:{eye:[135.8,78.0,11.2],target:[126.8,69.2,6.4],fov:60}},
        departure:{route:[[126.0,69.7],[122.6,71.2],[117.6,72.6],[112.6,73.4],[108,73.8],[103.2,74.4]]}}}}),
  };
}
for(const [i,p] of [[37.2,33.6],[34.4,41.0],[34.8,48.6],[33.2,56.2]].entries())ANCHORS['carry-'+(i+1)]=p;
