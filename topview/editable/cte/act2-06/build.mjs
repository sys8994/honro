// 16장 · 벼랑의 부처. The stairs end at a drop. Across it a face stands in the
// dark; its knees, its hands and its shoulder are floors one can stand on.
// A monastery cut into the wall of a shaft. The way round the void never lies level: it looks up at him
// from a wet floor eleven metres down, across at him from the ledges of the pilgrims, and from the stair his
// carvers left behind his back one comes out beside his ear. He was not the first: the first one stands
// under the west end of the court, and the water has closed over him to the crown.
import {chapter,form} from '../act2-kit/kit.mjs';
import {floorLevel} from '../act2-kit/vault.mjs';
import {flowstone} from '../landform/relief.mjs';
import {rimstone,slabs} from '../landform/landform.mjs';
const {smooth,lerp,fbm}=form;

// Two stone lanterns hold the court from its ends. What hangs over the deep only
// lets go when somebody is out on a bridge.
const wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})}),keep=(anchor,radius)=>({mission:'defend',anchor,radius});
const k=chapter({stage:16,title:'벼랑의 부처',size:[112,116],play:[6,6,106,98],cave:true,campaign:{behaviors:{
  'deep-bat':wait(14,'hunt','deep'),'deep-bat-b':wait(14,'hunt','deep'),'deep-bat-c':wait(14,'hunt','deep'),
  'lantern-west':keep('eye-west',7),'lantern-east':keep('eye-east',12),'court-warden':keep('eye-east',9),
  'court-shade':wait(15,'hunt','west'),'court-shade-b':wait(15,'hunt','west'),'knee-ghost':keep('trace-hand',9)}}});

// Things that lie on the finished rock as it is, and dig no flat of their own.
k.set=(id,asset,[x,y],o={})=>k.lay(k=>k.prop(id,asset,[x,y],{pad:false,airborne:true,floor:true,z:k.ground(x,y)+.02,...o}));

k.cave('abyss',{floor:0,wall:46,shape:[{line:[[30,44,20],[56,46,26],[82,48,18]]},{line:[[26,74,15],[54,80,17],[76,72,14]]},{line:[[86,44,11],[93,56,8]]},{line:[[17.6,38,3],[14.6,33,2.6],[15.4,27.4,5.8]]},[102,54,4.6],{line:[[72,80,10],[85,78.6,8],[95,71.6,8.6],[98,60,4]]}],soft:5,
  // It hangs low over the stairs and the ledges. Out over the deep it lets go, and rises to his brow.
  roof:{neck:4.8,hall:9,domes:[[54,78,11,12.5],[53,61,17,20],[52,38,24,32],[82,47,11,12],[15.4,27.2,5,7]],press:[{line:[[99,64],[98,56]],half:2.4,clear:4.6}],skylights:[{at:[46,38],r:10.6}],bare:[[52,64,9],[52,75,7],[50,53,9],[49,43,8]],teeth:34,pillars:3}});
k.calm([68,31.4,8.5],[59,29,3],[50,29.3,3],[90,55,8]);

k.shelf('court',[53,41,0],{shape:[{line:[[24,41,6.2],[52,40.8,6.4],[79,41,6.2]]}],lip:1.6}).shelf('temple-foot',[94,58,-.25],{shape:[{line:[[93.8,56.6,3.4],[93.8,61,3.4]]}],lip:1.6});
k.shelf('knee-rock',[68,32,6.72],{shape:[{polygon:[[57.6,27.7],[62.8,27.7],[63.4,30.3],[75,29.6],[76,33],[70,33.4],[62.4,32.8],[60.2,31.8],[59.6,30.3],[57.6,30.3]]}],soft:.4,lip:1.2});
k.trail('to-knee',[[84,41,0],[88.4,37,1.5],[86,32.6,3.8],[80.4,31,5.6],[75,31.3,6.72]],{half:1.6,shoulder:1.6});
k.shelf('stair-end',[54,82,4],{r:6.2,lip:2.4});
k.trail('stairs',[[60,97,8],[57,90,5.6],[54,84,4]],{half:2.2,paved:true});
// A tongue of rock in front of the stairs, where they went down on their knees.
k.trail('bow',[[53.4,80,4.1],[51,75.6,4.3],[50.2,71,4.55],[50,67.6,4.7]],{half:1.25,shoulder:.9}).trail('bow-root',[[53.4,79.4,4.1],[50.6,75.2,4.3],[50.2,72.6,4.5]],{half:2,shoulder:1.6});
// West: up along the ledge of the niches, and down to the court.
k.trail('west-way',[[50,82,4],[42,83.4,4],[34.6,82.4,4.6],[27,79.8,5.4],[21.2,74.6,5.8],[18.6,68,5.6],[19.2,61,4.9],[18.4,54.4,2.6],[18.6,48.4,.6],[23.4,42.6,0]],{half:1.6,shoulder:1.2}).shelf('niche-court',[14.8,65.4,5.6],{shape:[{line:[[13.4,65.6,3.4],[17,65.2,3]]}],lip:1});
// Lower still, along the brink: a stair to the floor the water keeps.
k.trail('drip-way',[[45.6,80,3.9],[40.4,77.6,1.5],[35.6,74.4,-1.2],[32.4,70,-3.9],[31,65.4,-6.5]],{half:1.35,shoulder:1,paved:true});
k.shelf('drip',[28.6,60,-6.5],{shape:[{line:[[28,57.4,4.2],[29.6,63,4.6]]},[33.6,62.4,3.6]],lip:1.2});
k.trail('fall-way',[[33,45.4,0],[35,50,-2.2],[34.4,54.6,-4.5],[31.6,58.8,-6.5]],{half:1.5,shoulder:1.2});
k.trail('to-bridge',[[58,82,4],[66,79.6,3.8],[70.2,77,3.6]],{half:1.9,shoulder:1.8});
k.shelf('hall-ledge',[88.4,47.4,3.58],{half:[2.4,2.9],lip:1.1});
k.trail('to-hall',[[95,38,0],[97,42,1.2],[95,46,2.7],[90.6,47.4,3.58]],{half:1.5,shoulder:1.3,paved:true});
// South east: where the monks lived. A yard, three cells, a way round behind the hall.
k.trail('cell-way',[[70.2,78.8,3.6],[77,80.6,3.5],[84,79.6,3.1],[90,75.6,2.4],[94.4,70.6,1.7],[97.2,64.4,.7],[97.8,57,.1],[98.4,50.4,.3],[99.2,45.6,.8],[97.4,41.8,1.1]],{half:1.5,shoulder:1.3});
k.shelf('cell-yard',[94.4,72,1.9],{r:4.8,lip:1.6});
// One of them went higher, to sit.
k.trail('seat-way',[[98,73.6,1.9],[102,71,3.4],[103.8,65.4,6.2],[103.8,59.4,9.2],[103,54.4,11.2]],{half:1.3,shoulder:.8,paved:true}).shelf('seat',[102,52,11.4],{r:2.3,lip:.9});
k.trail('door-way',[[90,42,0],[95,38,0],[99,34,0]],{half:2.2});

k.chasm('deep',{shape:[{polygon:[[39.4,53],[45,49.2],[54,48.4],[66,48.6],[80,49.4],[85.6,51.4],[87.4,54],[87.4,61],[85.4,66],[84.6,70],[77,73.4],[66,74],[58,75],[48,76],[42.6,74],[39,69],[37.4,63],[37.6,57]]}],fall:42,run:4.6,rough:1.6,soft:3});
// Beyond the west end of the court, low enough to bow for: where the ones who cut
// him cut first, and those who could not cut left what they could.
k.trail('first-way',[[21.4,40.6,0],[17.2,37.6,-.2],[14.8,33.4,-.5],[15,29.6,-.6]],{half:1.3,shoulder:1.4,paved:true}).shelf('first-room',[15.4,27.2,-.6],{r:4.2,lip:1.6});
k.shelf('needle',[68,61,2.4],{r:3.8,lip:1.6});
k.bridge('south-span',[70,74.6,3.6],[68.6,64.4,2.4],{style:'cave-timber',width:2.4}).bridge('north-span',[68.6,56.9,2.4],[71,48,0],{style:'cave-timber',width:2.4});

// The carvers' stair: out of the room of their first tries, up behind his back, round the edge of
// his niche and onto his shoulder.
k.trail('carvers',[[13.4,24,-.6],[10.8,19.6,1.4],[11.6,14.4,3.9],[16,10.8,6.6],[22,10.2,9.5],[26.6,13,12.1],[27,18.4,14.8],[26.2,24,17.4],[27.4,28.6,19.8],[30.8,30,21.4],[34,29.4,22]],{half:1.55,shoulder:.8,paved:true});
k.shelf('ear-ledge',[32.4,29.9,22],{shape:[{line:[[30.6,29.9,1.5],[34.4,29.2,1.7]]}],lip:.6});
k.gallery('shawl',{shape:[{line:[[33.4,29.2,1.6],[37,27.6,1.5],[39.4,24.8,2.3],[40.6,23.4,2.2]]}],z:22.12,thick:1.4,cell:.5});

// He fills his own niche; the wall behind him is his back.
k.touch((x,y,z)=>{const d=Math.max(Math.abs(x-50)-20.2,18.6-y,y-26);return d<.8&&z>0?z*smooth(d,-.4,.8):z;});
// What the carvers left standing keeps off the court and out of their room.
k.touch((x,y,z,{way})=>{const court=Math.min(y-33.4,48.6-y,x-20.5,46-x),room=4.7-Math.hypot(x-15.4,y-27.6);let v=z;
  if(court>-1.2&&y>32)v=Math.min(v,lerp(Math.max(z,0),.05,smooth(court,-1.2,.2)));const lap=Math.min(x-36.4,56-x,34.6-y);if(lap>-.8&&y>18)v=Math.min(v,lerp(Math.max(z,0),0,smooth(lap,-.8,.2)));if(room>-1.2&&y>23.6&&x<20.4)v=Math.min(v,lerp(Math.max(z,-.6),-.55,smooth(room,-1.2,.2)));return v;});
// The rock the niches are cut in: it stands over the ledge and comes forward on both sides of them.
k.touch((x,y,z,{way})=>{const u=(x-13.8)*.918-(y-61)*.397,v=(x-13.8)*.397+(y-61)*.918,n=(fbm(x*.4,y*.4,2,61)-.5)*2,mass=smooth(v,-1.1,-2.1)*smooth(v,-8,-5)*smooth(Math.abs(u+.6),6.4+n,5),wing=smooth(Math.abs(u),3.2,3.9)*smooth(Math.abs(u),6.8+n,5.4)*smooth(v,1.6+n*.6,.5)*smooth(v,-1.6,-.4),w=Math.max(mass,wing*.75)*smooth(way,.2,1.5);const sill=smooth(v,-.2,.4)*smooth(v,3.4,1.8)*smooth(Math.abs(u),4.6,3.8)*smooth(way,-.6,1);if(sill>0&&z>2)z=lerp(z,Math.max(z,5.66),sill);return w>0&&y>50?Math.max(z,lerp(z,12.4+n,w)):z;});
// The floor of the court was cut round what was too hard: backs of the old rock left along the brink, and the way between them worn down.
const backs=[[[56.4,48.4,1.9],[57.4,46.6,1.6],[57.2,44.4,1]],[[41.4,48.2,2],[40,46.6,1.5],[39.4,45.2,.9]],[[65.6,47.8,1.3],[65.2,46,1]],[[31.6,40.4,.9],[33.4,41,1.3],[34.6,42.6,.9]],[[84.6,47.6,1.2],[82.6,48.2,1.4]]].map((l,i)=>[form.curve(l,.5),[1.5,1.35,.95,.8,.9][i]]);
k.touch((x,y,z,{way})=>{if(y<37||y>49.4||x<28||x>88)return z;let up=0;for(const [l,h] of backs){const q=form.nearest(l,x,y),e=q.d/(q.row[2]*(.85+.5*fbm(x*.7,y*.7,2,33)));up=Math.max(up,h*(1-smooth(e,.45,1.15))*(.75+.5*fbm(x*.9,y*.9,2,34)));}
  const worn=.24*(1-smooth(Math.abs(y-40.4-Math.sin(x*.16)*1.2),1.1,2.6))*smooth(x,36,42)*(1-smooth(x,66,72));return z-worn*(z>-.5&&z<.5)+up*smooth(way,.1,1);});
// A pool lies in the court where his face falls into it.
k.pond('mirror-court',{shape:[{line:[[44.6,43.7,1.2],[47.4,44,1.9],[50,43.3,1.4]]}],level:-.2,depth:.36,shore:1.1});
// Lime over the brink of the niches' ledge and down into the wet hall, and in front of his west knee over the court.
const w1=flowstone({line:[[20.4,64.6,1.6],[23,63.6,2.4],[26,62.8,2.2]],rise:3.4,lobe:1.2,spread:.6,seed:6,keep:.1}),w2=flowstone({line:[[79.4,33.4,2.4],[78.4,36.4,2.6],[77.6,39.6,2]],rise:2.6,lobe:1,spread:.5,seed:9,keep:.3});
k.touch((x,y,z,o)=>z<4.6?w1(x,y,z,o):z).touch((x,y,z,o)=>w2(x,y,z,o));
// The water of the wet hall goes to the brink over pans it has built.
const run=(x,y)=>-6.3-Math.max(0,x-33)*.5-Math.max(0,y-63)*.12,pan=rimstone(run,{rise:.42,wander:.9,reach:.12,lip:.12,seed:16,where:(x,y)=>smooth(x,31.6,34)*smooth(y,58.6,60.6)*(1-smooth(y,67.6,69))*(1-smooth(x,37,38.6))});
k.touch((x,y,z,o)=>z<-5?lerp(z,pan(x,y,run(x,y)),smooth(x,31.6,34)*smooth(y,58.6,60.6)*(1-smooth(y,67,68.6))*(1-smooth(x,37,38.6))*smooth(o.way,-.2,1)):z);
// Under the west end of the court, back to it, the one before him.
k.touch((x,y,z)=>{const d=Math.max(Math.abs(x-26)-4.6,Math.abs(y-52.4)-2.5);return d<.9?Math.min(z,lerp(-7,z,smooth(d,0,.9))):z;});
k.work('first-one',[26,52.9],-7.1,{'first-one':['act2-drowned-buddha']},{face:[27.6,80],floor:true});
k.pond('mirror',{shape:[[26,57.6,2.8],[28.4,59,1.6]],level:-6.72,depth:.38,shore:1});
k.work('buddha',[50,22],0,{buddha:['act2-buddha']},{face:[50,60],stand:true});
k.touch((x,y,z)=>x>84&&x<95&&y>51.4&&y<63.4?Math.min(z,-.15):z);
k.work('hall',[90,56],0,{hall:['act2-jamunsa']},{face:[60,56],stand:true});
k.trail('works-way',[[99,34,0],[103,30,0],[108,25,-.4]],{half:1.7,shoulder:.8,outside:true});
k.prop('works-door','cave-timber-gateway',[100.4,32.4],{face:[92,40.8],pad:false}).prop('works-post','act2-prop-post',[96.6,32.2],{yaw:40});
k.prop('eye-lamp-w','act2-offerings',[36.1,35.4]).prop('eye-lamp-e','act2-offerings',[64.4,35.2]);
k.prop('bowls','act2-offerings',[90,48.4,3.6],{yaw:80,pad:false}).prop('court-lamp-a','act2-lantern-post',[30,45.4]).prop('court-lamp-b','act2-lantern-post',[80.6,45.6]).prop('south-lamp','act2-lantern-post',[49,79.4]).prop('hall-lamp','act2-lantern-post',[91.2,39.4]).prop('bridge-lamp','act2-lantern-post',[66.6,76.6]).prop('west-lamp','act2-lantern-post',[20.2,70.4]);

k.set('first-a','act2-small-buddhas',[16.4,23.3],{face:[15,31]}).set('first-b','act2-small-buddhas-rough',[18.7,25.2],{face:[15.4,31]}).set('first-c','act2-small-buddhas-rough',[12.4,28],{face:[17,28]}).set('first-d','act2-small-buddhas-rough',[18.6,28.6],{face:[13,28]}).set('first-lamp','act2-offerings',[15.4,25.6],{face:[15.4,31]}).set('first-tools','act2-tools',[15.4,30.4],{yaw:80});
// The pilgrims' ledge: whoever could not climb further cut one here.
k.set('niches','act2-niche-cliff',[13.8,61],{face:[17.6,69.8],z:5.62}).set('niche-lamp','act2-offerings',[13.8,63.4],{face:[16.4,69]});
k.set('brink-a','act2-tally',[56.4,78.8],{yaw:18}).set('brink-b','act2-tally',[59.6,46.8],{yaw:-8}).prop('brink-stele','act3-stele',[51.6,80.4],{face:[55,86],pad:.7});
k.prop('ledge-bells','act2-bell-rack',[29.6,81.9],{face:[27,76],pad:1.1}).prop('water-place','land-trough',[74,39.6],{yaw:-30,pad:.9}).set('water-bowls','act2-offerings',[72.2,38.8],{yaw:12});
// What the hole lets grow: it is the only green in here.
k.set('day-pine','act2-cliff-pine-a',[40.8,47],{yaw:30}).set('day-fern-a','fern',[43.2,45.6],{scale:1.1}).set('day-fern-b','fern',[52,44.6],{yaw:80}).set('day-fern-c','fern',[42,44.2],{yaw:160,scale:.8}).set('day-fern-d','fern',[55.4,46.8],{yaw:220});
k.prop('rice-store','act2-granary',[77,77.4],{face:[78.6,84]}).set('store-jar','cave-jar',[74.6,77.6],{});
k.set('bow-lamp','act2-offerings',[50,68],{face:[50,60]});
// The wet hall.
k.set('drip-lamp','act2-offerings',[29.6,60.6],{face:[26,52]}).set('drip-a','cave-stalagmite',[23.4,59.6],{scale:1.5,yaw:40}).set('drip-b','cave-stalagmite',[34,56.8],{scale:1.55,yaw:70}).set('drip-c','cave-stalagmite',[34.6,66.4],{scale:1.2,yaw:200}).set('drip-d','cave-stalagmite',[24.6,65.6],{scale:.9,yaw:100});
// The monks' yard.
k.prop('cell-a','cave-lean-house',[90,67.4],{face:[92.4,78]}).prop('cell-b','cave-lean-house',[87.2,73.4],{face:[96,76],scale:1.05}).prop('cell-hearth','land-hearth-ruin',[95.2,77],{yaw:-14}).prop('cell-jars','act2-jars',[93.2,67.6],{yaw:8}).prop('cell-rick','land-wood-rick',[100.6,75.6],{yaw:78}).prop('cell-rack','act2-drying-rack',[99.8,78.2],{yaw:-40}).prop('cell-trough','land-trough',[91.4,79.2],{yaw:30}).prop('cell-lamp','act2-lantern-post',[92.6,70.2],{yaw:30});
k.set('seat-stupa','act4-stupa-b',[102.6,50.8],{}).set('seat-lamp','cave-candle',[101.2,50.8],{scale:1.3});
k.set('needle-stupa','act4-stupa-a',[65.8,62.2],{});
// Their stage, and what lies along the stair behind it.
k.set('carver-stage','act2-carver-stage',[31,35.4],{face:[31,48]}).set('carver-bed','act2-hideaway',[16.8,8.8],{yaw:-10});
k.shelf('carver-bay',[16.4,10,6.6],{r:2.3,lip:.8});
k.mount('carver-lamp-a','cave-work-lamp',[9.4,17,4.6]).mount('carver-lamp-b','cave-work-lamp',[24.6,10.4,12.8]).mount('carver-lamp-c','cave-work-lamp',[29,20,18]);
k.set('ear-tools','act2-tools',[40.8,25.4],{yaw:74,z:22.14}).set('ear-lamp','act2-offerings',[38.6,23.2],{yaw:10,z:22.14});
// What the hole in the roof let fall when it opened.
k.corestones('fallen',{rows:[[37.6,46.8,1.3,{split:.3,long:1.6,yaw:30}],[39.8,47,.7,{yaw:80}],[29.8,46.6,1.1,{long:1.5,yaw:-20,tip:.2}],[28.2,47.4,.6],[37.4,51.6,1.2,{yaw:60,long:1.4}],[32,51.6,.9,{yaw:10}],[33.2,50.2,.5]]});
// Cut or laid by hand: the stairs of the pilgrims and of the carvers.
const cut=k.plan.trails.filter(t=>['drip-way','carvers','first-way','seat-way','bow'].includes(t.id)).map(t=>form.curve(t.points.map(p=>p.slice(0,3)),1)),hewn=(x,y)=>cut.some(l=>form.nearest(l,x,y).d<1.25);
k.paint((x,y,q,m)=>{if(m==='rock-wet')return m;if(hewn(x,y))return 'slate-weathered';const n=q.noise;m=m==='rock'||m==='slate-weathered'?'limestone-dry':m;if(q.slope>30)return m;
  if(Math.abs(x-54.4)<4.4+n*2&&y>77&&y<98)return 'slate-weathered';
  if(x>38+n*5&&x<82+n*4&&Math.abs(y-40.6-Math.sin(x*.16)*1.2)<2.9+n*3.4)return 'slate-weathered';return q.core<q.half?'cave-sediment':m;});
k.scree().cover().cavern({density:.5}).fungi({density:.35});

k.anchors({start:[55.6,85,4.2],'npc-jeja':[58.8,28.8,6.72],'npc-nosung':[60.4,29.2,6.72],'hall-porch':[87.8,46.6,3.6],record:[88.5,49.4,3.6],out:[98,36],exit:'out',
  'eye-west':[37.6,36.6],'eye-east':[62.8,36.4],'gaze-west':[31,42],'gaze-east':[68,61,2.4],skylight:[52,44],
  'knee-top':[68,32,6.72],'trace-hand':[50,29.3,7.9],'trace-chain':[92.4,41.6],'trace-bowls':[89.4,47.8,3.6],first:[15.4,28],
  'trace-bow':[50.2,70,4.6],'trace-niche':[16.2,64.6,5.6],'trace-first-one':[28.6,61.8,-6.5],'trace-cell':[94.6,71.6,1.9],'trace-seat':[101.6,52.8,11.4]}).anchor('trace-shoulder',[39.6,25.4,22.12],{on:'shawl'});
k.actor('npc-jeja','npc-jeja',{kind:'npc',role:'jeja',look:[60.4,29.2]}).actor('npc-nosung','npc-nosung',{kind:'npc',role:'nosung',look:[58.8,28.8]});
k.actor('jeja-spirit',[56,38.6],{kind:'mourner',level:12,role:'B1',look:[60,50]});
k.actor('lantern-west',[41,42],{kind:'stoneLantern',level:12,role:'C1',look:[41,60]}).actor('lantern-east',[74.6,42.6],{kind:'stoneLantern',level:12,role:'C1',look:[70,60]});
k.actor('ledge-warden',[18.4,64.6],{kind:'warden',level:12,role:'A1',look:[24,78]}).actor('court-shade',[31.6,39],{kind:'shade',level:12,role:'A1',look:[20,48]});
k.actor('deep-bat',[66.6,60,2.4],{kind:'bat',level:12,role:'B2',look:[56,80]}).actor('stair-bat',[80,46],{kind:'bat',level:12,role:'B2',look:[60,80]});
k.actor('stair-warden',[34.6,81.6],{kind:'warden',level:12,role:'A1',look:[46,83]}).actor('way-ghost',[22.4,75.4],{kind:'ghost',level:12,role:'A1',look:[34,82]}).actor('court-shade-b',[27.6,43.4],{kind:'shade',level:12,role:'A2',look:[18,52]});
k.actor('deep-bat-b',[69.8,62.4,2.4],{kind:'bat',level:12,role:'B2',look:[66,76]}).actor('deep-bat-c',[69.6,59.2,2.4],{kind:'bat',level:12,role:'B2',look:[68,76]}).actor('bridge-hound',[62.6,79.6],{kind:'hound',level:12,role:'A3',look:[56,84]});
k.actor('court-warden',[69.6,41.4],{kind:'warden',level:12,role:'C1',look:[70,56]}).actor('court-mourner',[47.6,38.4],{kind:'mourner',level:12,role:'B1',look:[50,52]}).actor('knee-ghost',[72.6,31.4,6.72],{kind:'ghost',level:12,role:'B1',look:[86,34]});
k.spawn('from-abyss/3',[84.4,43],{kind:'geuseundae',level:12,role:'S1'}).spawn('from-abyss/4',[62,45],{kind:'mourner',level:12,role:'S1'}).spawn('from-abyss/5',[27.4,41],{kind:'geuseundae',level:12,role:'S1'});
k.spawn('from-abyss/0',[52,45],{kind:'geuseundae',level:12,role:'S1'}).spawn('from-abyss/1',[79,45.6],{kind:'ghost',level:12,role:'S1'}).spawn('from-abyss/2',[37,45],{kind:'ghost',level:12,role:'S1'});
k.rest([60,107,9],{name:'돌계단 참',size:6});
k.walk('start','eye-west','eye-east').walk('start','gaze-east','eye-east','knee-top','npc-jeja').walk('npc-jeja','hall-porch','out').walk('eye-west','first');
// One vault from the stairs to his brow, given in the open and taken back to what the kit measures from the floor.
k.lay(k=>{const c=k.plan.caves[0],{level}=floorLevel(c,k.land,k.plan,[4,4,108,112]);
  for(let y=80;y>45;y-=3.6)for(let x=22;x<101;x+=3.6){const high=12.6+(80-y)*.42-Math.max(0,x-88)*.35-Math.max(0,30-x)*.3;c.roof.domes.push([x,y,5.6,high-level(x,y)]);}
  c.roof.domes.push([102.6,53,7,8]);});
await k.build();
