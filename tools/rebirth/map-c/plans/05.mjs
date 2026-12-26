// 1막 5장 · 폭포 틈의 한 발. The mountain with its four falls stays as it was made.
// Below it the open meadow becomes the gorge the water cut for itself: a way up
// beside the stream, a neck between two rocks, and only then the pool and the fall.
import {curve,fbm,nearest,smooth,within} from '../land.mjs';
import {band} from '../crag.mjs';
import {base as saved,over} from '../base.mjs';

const old=saved(5);
// Everything inside this line is new ground.
const NEW=[[7,33],[22,34],[34,33],[43,37],[50,42.5],[55,42.5],[61,41.5],[67,42.5],[74,45],[80,49],[82.5,52],[85.6,49.6],[88.6,47.4],[93.6,47.2],[96.2,53],[98.5,60],[100,67],[97,75],[93,82],[84,85],[70,84.4],[58,86.4],[47,85.4],[41,87.6],[37.4,92],[37,101],[6,101]];
// From the foot of the fall through the pool, out at the neck and down past the camp.
const WATER=[[60.4,37.4,-2.1,3.4,2.4],[64.8,42.6,-2.7,5.6,2.4],[69.6,49.4,-2.5,9.2,2.6],[67.2,57.4,-1.6,6.4,2.4],[59.8,64.0,-.9,3.4,2.2],[52.6,67.8,-.55,2.1,1.9],[45.8,70.8,-.85,2.0,2.0],[39.4,73.2,-1.05,2.2,2.1],[33.6,77.4,-1.25,2.2,2.2],[31.0,83.6,-1.65,2.1,2.2],[31.8,91,-2.1,2.2,2.4],[31.2,101,-2.7,2.3,2.4]];
const ANCHORS={start:[16.6,71.4],'p-archer':[15.6,70.4],'p-mage':[17.4,72.6],exit:[91.6,49.4],
  // The seal in the rock by the water, and what it opens.
  receiver:[54.0,55.4],'receiver-5':'receiver',ritualWest:[52.0,55.4],ritualEast:[56.0,55.4],
  cleat:[57.45,36.1],'cliff-cleat':'cleat','marker-5':'cleat',shotGap:[58.025,37.689],waterfallFoot:[61.375,42.815],
  // Places that see into the gap: the near shore, the stone in the pool, the ledge, the bench beside the fall.
  shoreShot:[75.0,63.0],islet:[69.0,51.8],ledge:[88.6,49.6],bench:[76.6,35.6],
  gorge:[37.4,66.0],neck:[48.2,62.6],shelf:[37.4,49.6],upperShot:[46.4,50.0],upperEntry:[24.4,54.2],lowerApproach:[33,66.6],basin:[67,49],
  'marker-0':'lowerApproach','marker-1':'upperEntry','marker-2':'receiver','marker-3':'shoreShot','marker-4':'ledge',roost:[18,27],pineSentry:[30.6,52.0],
  'trace-line':[45.2,62.2],'trace-persimmon':[87.3,53.9],'supply-spring':[40.6,48.2],'supply-lamp':[87.8,49.6]};
const at=name=>{let v=ANCHORS[name];while(typeof v==='string')v=ANCHORS[v];return v;};
const foe=(kind,role,x,y,look,more)=>({site:[x,y],kind,role,level:5,...(look&&{look}),...more});
const FALL=[59.5,35.4];
export const RILL=curve([[17.9,45.6],[18.0,48.6],[18.4,52.6],[18.7,57.0],[19.4,61.0],[21.0,65.0],[23.6,68.6],[26.8,71.8],[29.0,74.0],[30.8,75.8]],.75);
const FOES={
  // Drinking where the stream is shallow, their backs to the way up.
  'eco-ravine-approach-hound':foe('hound','E1',37.6,68.2,[38,74]),'s5-entry-ghost':foe('hound','E1',40.2,67.4,[41,73]),'watch-5-low-entry-1-1':foe('hound','E1',34.8,69.4,[36,76]),'watch-5-low-entry-1-2':foe('hound','E1',43.6,65.8,[52,60]),
  's5-entry-boar':foe('boar','E1',32.8,61.4,[36,58]),
  // By the seal, all turned to the falling water.
  'eco-waterfall-skirt':foe('mourner','E2',53.2,53.6,FALL),'s5-cave-ghost':foe('mourner','E2',54.8,58.6,FALL),'s5-cave-hound':foe('mourner','E2',56.4,50.4,FALL,{level:6,elite:true}),'s5-cave-shade':foe('shade','E2',56.6,54.0,FALL),
  // The one who points for them (점복무녀).
  's5-entry-hound':foe('hound','E2',52.8,58.8,FALL),
  // On the shelf over the way up.
  'eco-pine-shoulder-watch':foe('human','E3',31.8,52.2,[34,66]),'watch-5-pine-shot-5-1':foe('human','E3',36.4,51.4,[37,66]),'s5-pine-archer':foe('mourner','E3',41.4,50.6,[42,66]),'watch-5-pine-shot-3-1':foe('mourner','E3',28.2,52.6,[30,66]),
  // Along the far shore and up its ledge.
  'eco-upper-ledge-watch':foe('human','E4',80.6,64.2,FALL),'s5-upper-archer':foe('human','E4',84.6,63.8,FALL),'watch-5-upper-crossfire-2-1':foe('human','E4',90.0,49.0,FALL,{level:6,elite:true}),'s5-upper-crow':foe('crow','E4',88.0,47.8,FALL),
  // On the gravel over the lip, noses down: whoever crosses to the far shore comes out in front of them.
  'lip-a':foe('hound','E6',60.8,70.6,[56,71]),'lip-b':foe('hound','E6',63.0,69.4,[57,66]),'lip-c':foe('boar','E6',66.0,69.2,[60,70]),
  // Where the ledge is narrowest, one behind the other.
  'narrow-a':foe('boar','E7',91.4,57.2,[88,63]),'narrow-b':foe('hound','E7',91.2,55.2,[88,62]),
  // High beside the falling water, over the pool.
  'bench-a':foe('ghost','E5',74.6,35.6,[68,50]),'bench-b':foe('ghost','E5',77.2,36.0,[70,56]),
  'watch-5-cave-mouth-4-1':foe('crow','E5',77.4,35.5,[68,50]),'watch-5-upper-crossfire-2-2':foe('crow','E5',76.0,35.5,[68,50]),
};
const NECK=[52,60];
const WAVES={'lower-beasts/0':foe('hound','R1',36.4,66.2,NECK),'lower-beasts/1':foe('hound','R1',34.2,67.4,NECK),'lower-beasts/2':foe('ghost','R1',32.0,65.2,NECK),'lower-beasts/3':foe('hound','R1',38.2,64.8,NECK),
  // Over the edge of the fall, out of the wood above it.
  'pine-flight/0':foe('crow','R2',66.0,27.2,[74,60]),'pine-flight/1':foe('crow','R2',66.6,28.8,[74,60]),'pine-flight/2':foe('crow','R2',65.2,28.2,[74,60]),'pine-flight/3':foe('bat','R2',62.0,20.8,[74,60])};
const wait=(anchor,radius)=>({mission:'wait',trigger:'approach',anchor,radius});
const BEHAVIORS={};
for(const id of ['eco-ravine-approach-hound','s5-entry-ghost','watch-5-low-entry-1-1','watch-5-low-entry-1-2','s5-entry-boar'])BEHAVIORS[id]=wait('gorge',12);
for(const id of ['eco-waterfall-skirt','s5-cave-ghost','s5-cave-hound','s5-cave-shade','s5-entry-hound'])BEHAVIORS[id]=wait('receiver',11);
for(const id of ['eco-pine-shoulder-watch','watch-5-pine-shot-5-1','s5-pine-archer','watch-5-pine-shot-3-1'])BEHAVIORS[id]=wait('gorge',15);
for(const id of ['eco-upper-ledge-watch','s5-upper-archer','watch-5-upper-crossfire-2-1','s5-upper-crow'])BEHAVIORS[id]=wait('shoreShot',13);
for(const id of ['watch-5-cave-mouth-4-1','watch-5-upper-crossfire-2-2'])BEHAVIORS[id]=wait('islet',17);
for(const id of ['lip-a','lip-b','lip-c'])BEHAVIORS[id]=wait('lip-a',11);
for(const id of ['narrow-a','narrow-b'])BEHAVIORS[id]=wait('narrow-a',9);
for(const id of ['bench-a','bench-b'])BEHAVIORS[id]=wait('islet',20);

export default function(){
  const free=(x,y)=>smooth(within(NEW,x,y),0,3.4);
  const land=over(old,{seed:529071,free});
  const mass=[
    // The west wall and the shelf that hangs over the way up.
    [6,34,10],[14,35,9.6],[22,35.6,10.8],[30,35,12.6],[38,37,13.4],[43,40,11.8],
    [6,44,7.6],[14,45,6.6],[20,46,6.4],[30,46,8.2],[38,46,9.2],[43.4,46,9.4],[47,47.6,9.0],[47.6,53,8.7],[47.4,57,7.0],[44,54.6,8.2],[38,53.4,7.8],[31,54,6.8],[25,56,4.9],
    [6,54,5.6],[7,64,4.4],[10,60,4.0],[14,65,3.0],[18,60.6,4.0],
    // The way up beside the stream.
    [10,72,3.4],[8,80,4.0],[16,82,2.7],[9,90,4.0],[16,90,2.5],[23,84,2.9],[24,93,2.9],[14,98,3.0],[30,61.4,3.0],[37,60.8,3.1],[43,61.2,2.9],
    // Under the shelf by the pool.
    [52.0,46.6,2.0],[53,50.6,1.4],[56,48,1.1],[58.4,45.6,.7],[56.6,55,1.05],[57.0,59.4,.9],
    // The low side: a bank, then the rim that keeps the drop out of sight.
    [25,76.4,2.9],[38,78,3.6],[45,76,4.6],[53,75,4.0],[62,72.6,2.6],[72,70.4,2.3],[81,70,3.0],[90,69,4.6],[97,68,5.0],[96,61,5.6],
    [41,83,6.0],[49,80.6,8.4],[59,79.8,9.6],[70,78.4,8.8],[80,77.6,7.8],[89,76,6.8],[39,90,3.6],
    // The far shore and its ledge.
    [58,68,1.5],[80,60.4,1.6],[84,57.4,2.8],[86.4,53.4,4.4],[88,48,5.0],[92.4,49,5.0],[95,51.6,7.6],[95,55.6,6.4],
  ];
  const ways={
    road:[[16,101,2.7,1.6],[16,90,2.5,1.7],[16,80.4,2.55,1.5],[17,72.4,2.4,1.7],[25.6,68.6,2.45,1.5],[35,66.4,2.3,1.4],[43.4,64.4,2.0,1.3],[49.0,62.2,1.6,1.3],[52.8,58.8,1.25,1.4],[54.0,55.4,1.2,1.6]],
    shelf:[[23.4,69.6,2.5,1.1],[20.4,63.4,3.5,1.1],[22.4,57.0,4.8,1.1],[26.4,53.0,6.2,1.1],[31.6,50.8,7.2,1.2],[39,49.6,8.2,1.3],[46.4,50.0,8.8,1.5]],
    // Up along the rill, for anyone who wonders where the red leaves come from.
    rill:[[20.9,61.4,3.75,.8],[19.9,57.4,4.65,.8],[20.0,53.0,5.55,.8],[19.9,49.6,6.1,.8],[20.3,47.0,6.75,.9],[21.2,45.0,6.95,1.1]],
    shore:[[54.6,70.8,1.4,1.1],[61,69.4,1.35,1.2],[67.6,66.6,1.25,1.3],[75.0,63.0,1.25,1.5],[81,63.8,1.7,1.3],[87.4,63.0,2.6,1.2],[91.6,58.8,3.9,1.1],[91.2,53.8,4.9,1.2],[88.6,49.6,5.1,1.5]],
  };
  const shape=(()=>{const points=[...mass,...Object.values(ways).flatMap(l=>l.filter((_,i)=>i%2===0||l.length<8).map(p=>p.slice(0,3)))];const probe=over(old,{seed:529071,free});probe.plate(points);return probe;})();
  land.set((x,y,z)=>{const f=free(x,y);return f<=0?z:z+(shape.at(x,y)-z)*f;});
  for(const [name,line] of Object.entries(ways))land.way(line,{name,quiet:name==="rill"});
  // Down to where the pool spills over its lip, and up the other bank; nobody trod it flat.
  land.way([[48.2,63.4,1.6,1.1],[49.8,65.8,.4,1.0],[50.6,68.4,.02,1.0],[51.8,70.6,.35,1.0],[54.2,71.0,1.3,1.1]],{name:'ford',flat:false});
  land.wall([[24,57.4],[30,56.6],[36.4,56.2],[42,57.2],[47.2,59.4]],{lift:3.6,soft:.9,reach:4.6,clear:2.4});
  land.wall([[50.0,59.6],[49.2,55.2],[49.0,50.6],[49.6,45.6]],{lift:4.6,soft:.9,reach:3.6,ragged:1.4,clear:2.0});
  land.weather({swell:.7,rib:1,bed:.9,hold:9,mask:(x,y)=>free(x,y)*(y>84&&x<28?.3:1)});
  land.clearing(16.6,71.4,2.4,3.6).clearing(54.0,55.4,1.2,3.4,{firm:.85}).clearing(75.0,63.0,1.2,2.6).clearing(88.6,49.6,5.1,2.8).clearing(46.4,50.0,8.8,2.6).clearing(37.4,65.6,2.25,3.2).clearing(16,89.7,2.5,5.6,{firm:.17});
  land.tread();
  land.shelf(63.2,70.5,1.6);
  land.stream(WATER,{rough:1.2,bowl:.34});
  // The lip of the pool: gravel runs down from both banks to an ankle-deep riffle.
  land.bar([[49.0,63.9,1.50,1.5],[49.8,65.4,.80,1.5],[50.3,66.9,.16,1.5],[50.7,68.6,-.10,1.5],[51.5,70.0,.12,1.5],[52.8,71.0,.72,1.5],[54.4,71.0,1.32,1.4]],{soft:1.3});
  // A stone in the pool, and the shallows one can wade to it.
  land.bar([[74.8,62.6,.95,1.4],[73.6,61.8,.20,1.4],[72.2,60.6,-.26,1.3],[71.2,58.6,-.30,1.3],[70.6,56.6,-.32,1.2],[69.4,53.4,-.26,1.3],[68.8,51.4,.42,1.9]],{soft:1.5});
  land.ease();
  // Turf and roots under the camp; nobody levelled it.
  land.set((x,y,z)=>z+.06*Math.sin(x*1.7+.6)*Math.cos(y*1.5+1)*(1-smooth(Math.hypot(x-16,y-89.7),3.6,5.6)));
  land.settle();
  land.pool({id:'deep-receiver',level:0,at:[66,49],sill:[50.6,68.4]});
  land.pool({id:'gorge-run',level:-.36,at:[43,71.8],sill:[33.4,77.8]});
  land.pool({id:'camp-run',level:-.94,at:[31.2,83],sill:[31.6,95]});
  land.settle();
  // The tarn: a hollow under the west wall that nothing below gives away.
  const tarn=(x,y)=>{const a=Math.atan2(y-41.4,x-17.4),d=Math.hypot((x-17.4)/5.6,(y-41.4)/3.1);return d+.10*Math.sin(a*3+1)+.05*Math.sin(a*7);};
  land.set((x,y,z)=>{const d=tarn(x,y),q=1-smooth(d,.94,1.30);if(q<=0)return z;const bed=6.62-1.35*(1-smooth(d,.30,1.02));return z+(Math.min(z,bed)-z)*q;});
  land.pond({id:'tarn',level:6.5,at:[17.4,41.4],reach:9});
  // What runs over goes down a groove of its own to the stream.
  land.set((x,y,z)=>{const n=nearest(RILL,x,y);return z-.17*(1-smooth(n.d,.3,1.2))*smooth(y,45.4,47);});
  // The pool keeps the corner the fall has always dropped into.
  const pool=land.pools['deep-receiver'],row=old.map.water.find(w=>w.id==='deep-receiver'),have=new Set(pool.cells.map(String)),low=(i,j)=>Math.min(...[[0,0],[1,0],[0,1],[1,1]].map(([a,b])=>land.z[(j+b)*land.nx+i+a]))<-.02;
  for(const c of row.cells)if(!have.has(String(c))&&Math.hypot(land.X(c[0])+.5-60,land.Y(c[1])+.5-38)<9&&low(...c))pool.cells.push(c);

  const road=curve(ways.road,.75);
  const crags=()=>[
    // The neck.
    {id:'neck-north',form:'c04-te5',at:[47.4,57.4],half:[3.4,2.5,5.2],yaw:104,lean:-.04,step:.8},
    {id:'neck-south',form:'c04-te4',at:[45.4,75.8],half:[3.7,2.7,6.0],yaw:168,lean:.04,step:.85},
    {id:'neck-south-b',form:'c04-te7',at:[51.6,76.6],half:[3.0,2.2,4.4],yaw:20,lean:-.05,step:.75},
    // What the shelf breaks off in.
    ...band({id:'shelf-face',line:[[27,57.0],[33.6,56.4],[40.6,57.0]],every:6.2,half:[2.7,1.6,3.3],rise:-.1,step:.62}),
    {id:'rim-a',form:'c04-te5',at:[62.4,77.6],half:[4.0,2.3,4.6],yaw:6,lean:.05,step:.85},
    {id:'rim-b',form:'c04-te7',at:[76.6,75.8],half:[3.6,2.2,4.8],yaw:172,lean:-.04,step:.85},
    {id:'shore-stone',at:[79.4,58.2],half:[2.0,1.6,1.7],kind:'shelf',yaw:30,lean:.05,step:.45},
    {id:'bend-stone',form:'c04-te10',at:[96.4,62.4],half:[2.6,2.2,4.4],yaw:80,lean:.05,step:.7},
    {id:'tarn-a',at:[15.3,47.4],half:[1.8,1.1,2.1],yaw:12,lean:.06,rise:-.05,step:.46},{id:'tarn-b',at:[23.4,46.4],half:[1.7,1.1,2.4],yaw:-28,lean:-.06,rise:-.05,step:.46},
    {id:'islet-stone',at:[67.4,49.9],half:[1.1,.8,.8],kind:'shelf',yaw:-20,step:.32},
  ];
  // The peaks far down in the drop, seen only from the lens of a hawk, make room for the new
  // rocks; so does a boulder that hung on the bare cliff beside the high fall.
  const bodies=()=>old.map.terrainBodies.filter(b=>!/^abyss-[a-e]$|^west-knee$/.test(b.id)).map(b=>({...structuredClone(b),fixed:true}));
  const props=()=>[
    // What someone set round the seal, and at the edge of the water.
    {id:'seal-offering',asset:'stone-offering-altar',x:51.8,y:56.0,rotation:1.4,scale:.9},{id:'seal-lamp',asset:'cave-oil-lamp',x:55.4,y:53.2,rotation:0,scale:1},{id:'seal-post',asset:'jangseung-worn',x:55.6,y:60.2,rotation:2.6,scale:1.0},
    {id:'neck-post',asset:'jangseung-quiet',x:44.6,y:62.2,rotation:.3,scale:1.2},{id:'neck-rope',asset:'ritual_rope',x:41.6,y:62.0,rotation:.2,scale:1},
    {id:'foot-post',asset:'jangseung-worn',x:21.4,y:66.6,rotation:.5,scale:1.2},{id:'foot-cairn',asset:'seonang-cairn',x:13.0,y:68.0,rotation:.3,scale:1.25},{id:'foot-lantern',asset:'stone_lantern',x:20.2,y:74.4,rotation:0,scale:1.1},
    {id:'shore-cairn',asset:'seonang-cairn',x:77.4,y:65.6,rotation:.8,scale:1.1},{id:'ledge-post',asset:'jangseung-quiet',x:88.0,y:52.8,rotation:-.9,scale:1.15},{id:'ledge-lamp',asset:'cave-oil-lamp',x:89.6,y:47.4,rotation:0,scale:1.1},
    ...[['rock_large',41.6,72.4,.8],['erratic',47.4,71.4,.8],['rock_small',36.6,70.2,1.1],['rock_large',30.6,78.6,.9],['rock_small',34.6,80.4,1.2],['erratic',28.4,86.4,.8],['rock_small',33.6,93.0,1.1],['rock_large',58.8,60.4,.9],['rock_small',62.2,65.0,1.2],['erratic',71.6,63.6,.7],['rock_large',77.4,54.2,.9],['rock_small',57.0,49.6,1.1],['erratic',55.8,45.0,.8],['washstones',53.6,66.0,1],['washstones',49.0,69.6,1],['washstones',64.8,66.0,1]]
      .map(([asset,x,y,scale],i)=>({id:'stream-stone-'+i,asset,x,y,scale,rotation:i*1.9%6.28,slopeAdapt:true,loose:true})),
    {id:'stream-log',asset:'deadfall',x:40.2,y:73.6,rotation:.5,scale:.9,loose:true},{id:'shore-log',asset:'deadfall',x:69.4,y:68.6,rotation:1.2,scale:.95,loose:true},
    // Flat, dry and in the sun: somebody dried her socks here and forgot them.
    {id:'wash-stone',asset:'bedrock',x:63.2,y:70.7,rotation:.12,scale:.86,zOffset:-.24},
    {id:'camp-log',asset:'cut-log',x:19.3,y:92.6,rotation:1.9,scale:1},
  ];
  const spots=()=>[
    ['start','물소리 나는 골짜기','',1.4],['neck','바위 목','두 바위 사이로 물안개가 새어 나온다.',1.5,'neck'],['receiver','물길진 바위','',2.0,'receiver'],['shore-shot','건너편 물가','',1.6,'shoreShot'],
    ['islet','못 가운데 너럭바위','',1.2,'islet'],['ledge','오른쪽 바위턱','',1.8,'ledge'],['upper-shot','골짜기 위 선반','',1.6,'upperShot'],
  ].map(([id,name,note,r,anchor])=>({id:'draft-anchor-'+id,name,note,r,at:at(anchor??id)}));
  return {
    base:old.map,aimed:['cleat','shotGap','waterfallFoot','basin'],land,play:[5,-52,112,82],seed:529071,crags,bodies,props,
    water:old.map.water.filter(w=>w.id!=='deep-receiver'),
    oldThings:e=>(e.y<44||e.x>96)&&!(e.asset.startsWith('pine')&&Math.hypot(e.x-61,e.y-34)<5),
    environment:{title:'폭포 틈의 한 발'},
    paint:(x,y,m,{slope,wet,n})=>{
      const main=nearest(road,x,y).d,seal=Math.hypot(x-54.0,y-55.4)/3.4+n;
      if(m==='rock')return m;
      if(slope>33||wet<1.7+n*1.6)return 'rock';
      if(seal<.8)return 'path';
      // Nobody has worn a path up there: a line in the grass, here and there bare.
      if(x>12&&x<25&&y<61&&main>3)return nearest(RILL,x,y).d<.6||n>.17?'dirt':'grass';
      // Spray keeps the turf thin round the pool.
      if(wet<4+n*4&&x>49)return n>.06?'dirt':'rock';
      if((m==='path'||m==='dirt')&&main>2&&n>.08)return 'grass';
      return m;
    },
    keepClear:[[20.0,49.8,1.4],[20.6,46,2.0],[17.6,42,4.6],[54.0,55.4,3.4],[75,63,2.4],[88.6,49.6,2.6],[46.4,50,2.4],[16,89.7,5.4],[16.6,71.4,3]],
    wood:{reach:17,veil:1,step:2.9,
      trees:(x,y,{slope,level,wet,want})=>{
        if(!(within(NEW,x,y)>1.2)||wet<1.4)return 0;
        if(x>8&&x<30&&y>34&&y<50)return want*(Math.hypot((x-17.6)/7.2,(y-42)/5.4)<1?.15:1.1);
        if(x>49&&x<94&&y>43&&y<71)return want*.05;
        if(y>58&&y<72&&x>13&&x<52)return want*.10;
        if(y>44&&y<58&&x<50)return want*.34;
        if(x<27&&y>78)return want*.28;
        return want*.92;
      },
      tall:(x,y,level)=>level>6?1:.8,brush:()=>1,
      herb:(x,y,u,{wet})=>wet<4?'fern':u<.6?'mountain-grass':'fern'},
    scene:()=>({plunges:[[60.8,38.6,1.3,5.4]],water:{shallow:[.022,.036,.030],deep:[.005,.014,.013],open:.55}}),
    restSpot:l=>l.id==='rest-act1-05'?{...l,name:'폭포 아래 바위턱',rect:{x:10.4,y:83.6,width:13.4,height:13.0}}:l,
    story:()=>({spots:spots(),campaign:{schemaVersion:1,stage:5,mapId:'act1-05-cte3',anchors:ANCHORS,
      placements:{'cliff-cleat':'cleat','p-archer':'p-archer','p-mage':'p-mage'},
      actorSites:FOES,spawnSites:WAVES,waveSites:old.campaign.waveSites,approach:{event:'fall-seen',anchor:'neck',radius:6.5,also:['receiver-5','upperShot','shoreShot','ledge'],name:'붉은 실',note:'두 바위 사이로 들어갑니다.'},behaviors:BEHAVIORS,convoy:[],triggerRadii:{},
      rest:{type:'rest',locationId:'rest-act1-05',center:[16,89.7],heading:[.55,-.835],
        sockets:{campfire:[16,89.7],practice:[13.94,86.47],departure:[19.9,89.04],journal:[13.5,89.3]},arrival:{stand:[13.6,90.9],toward:[46,64]},
        camera:{eye:[13.3,93.75,4.75],target:[16.96,88.7,3.6],fov:49,portrait:{eye:[9.1,99.5,7.6],target:[16.3,88.7,3.2],fov:58}},
        departure:{route:[[15.01,88.27],[15.4,85.4],[16.0,80.4],[16.5,75.4],[16.6,71.4]]}}}}),
  };
}
