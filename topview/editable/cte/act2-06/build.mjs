// 16장 · 운상정. The last bend of the cleft belongs to this hillside.
import {chapter,form} from '../act2-kit/kit.mjs';
const {smooth,lerp,clamp,ridged,fbm,curve,nearest}=form;
// The bridge men built: from the meadow up to the pavilion.
const archEnds=[[37.9,36.2,12.5],[29.6,38,13.4]];
const ridgeLine=curve([[24.6,36,13.4],[24.4,32.6,14.6],[24,29.4,16],[22.8,27.2,16.8]],.6);

const k=chapter({stage:16,seed:20261240,title:'운상정',size:[112,96],play:[8,8,104,83],cave:true});
k.cave('cleft',{floor:6,wall:25,run:3,rough:1.2,niches:0,soft:2,
  shape:[{line:[[86,77,2.6],[86,66,2.8],[84.8,56,2.8],[82,52,3]]}],
  roof:{neck:4.6,hall:5,open:[{line:[[75,45,9],[82,51,7]]}],teeth:2,pillars:0}});
// The mountain stands to the east and south of the terrace, and nothing else does.
k.form((x,y,z)=>{
  const west=68+8*smooth(y,36,46)*(1-smooth(y,60,68)),m=Math.max(smooth(x+(fbm(x*.05,y*.05,3,15)-.5)*7,west,west+8),smooth(y+(fbm(x*.06,y*.06,3,16)-.5)*7,64,73));
  // Beside the open end of the crack the shoulder toward the drop is low.
  const tall=Math.max(smooth(x+(fbm(x*.09,y*.09,3,18)-.5)*5,85,94),smooth(y,64,76),1-smooth(y,28,38))*(1-.94*Math.exp(-(((x-94)/11)**4)-((y-68)/13)**4));
  const north=lerp(84,74.6,smooth(x,30,37)*(1-smooth(x,72,79)));const rock=y>north?z:Math.max(15.4+(15.6+ridged(x*.045,y*.045,3,17)*13)*tall+ridged(x*.13,y*.13,3,19)*2.4,z*smooth(y,north-6,north+2));
  return lerp(11.6,rock,m);
});

// Its last twenty paces have no roof: the light comes in before the view does.
k.trail('threshold',[[86.4,77,5.8],[86,66,8.2],[84.8,56,12.3],[80,48.6,16.4],[76,45.3,17.1],[72,42,15.12],[67,40.6,12.5]],{half:1.8,shoulder:1.2,outside:true});

// 운상정. Not the top of the world: a high side valley, half way up a great
// mountain. The mountain goes on above it to the north, water falls from it in
// three steps, and below everything lies cloud. The valley floor broke away long
// ago; what is left of it stands as a company of rocks, tall and small, and one
// goes from rock to rock: over a laid slab, over an arch the rain made, over an
// arch men built, and along a ridge no wider than two feet.
const stands={ // x, y, half width, level
  pine:[57.4,36.6,3.8,12.5],meadow:[43,33.2,5.7,12.5],pavilion:[24.8,39,4.6,13.4],wheel:[21.6,25.2,3.9,16.8]};
// Tops nobody walks on: x, y, half width, height, how pointed.
const needles=[[51.9,28.4,1.5,17.4,.5],[62.8,30.2,2.1,20.6,.7],[67.2,23.6,2.6,27,.8],[57.2,24.6,1.6,14.2,.3],[60.6,19.6,1.9,23.5,.8],[33.2,46.4,1.8,9.4,.35],[13.7,47.2,2.1,16,.65],[13.4,37.6,2.2,15.6,.5],[10.6,29.6,2.7,22,.7],[32.6,29,1.6,16.8,.5],[47.6,45.8,1.8,7.6,.2],[53,48.2,1.35,6.8,.2],[13,48.6,2.5,7,.3],[31.2,15.4,2.2,25.8,.67],[25.6,12.7,1.85,27.4,.4],[12,57,2.3,13.4,.6],[37.4,58.8,1.8,8.4,.36],[40,68.4,2.4,11,.6],[57,65.6,1.9,7.3,.4],[16.6,31.4,1.3,13.4,.4],[51.6,42.8,1.2,9.6,.3],[37.4,24.8,1.4,18.4,.5]];
// The rock folds under the pine, breaks the surface of the cloud in
// three places, then climbs out on the far side of the pavilion. These
// broad spurs are also the lip of the chasm, not paths painted over a void.
const shoal=[[56.6,37.7,12.5],[57.3,41.4,10.95],[59,45.5,9.1],[60,49.6,7.2],[58,53.6,5.6],[53,55.2,5.1],[47.2,54.8,4.6],[42.6,52.7,6],[40.2,48.4,7.9],[42.3,44,9.7],[43.8,40,11.4],[43,36.4,12.5]];
const crown=[[40.2,48.4,7.9],[36.8,51.4,9.1],[32.4,53,10],[29,56.6,11.1],[28.4,62,12.6],[25.6,65.4,14.5],[24.1,70.1,16.7],[26.9,74.7,19.1],[32,75.1,21.5],[34.9,71.8,23.6],[34.2,68.4,24.8]];
const spring=[[35.8,23.6,15.5],[33,21.1,16.5],[29.2,19,18.5],[25.4,18.4,20.1],[21.7,16.8,21.4],[17.4,17,21.1],[14.4,20.6,19.7],[15.6,24.1,18.4],[19.4,25.8,16.9],[22.6,26.3,16.8]];
const outcrops=[[60.2,48.6,2.45,7.6],[54.6,56.2,3,5],[46.6,54.9,3.5,4.6],[39.4,48.8,3.3,8.1],[44.8,42.7,2.3,10.6],[29,56.8,3,11.3],[24.1,70.2,3.4,17.1],[31,74.8,3.9,21.4],[34.4,68.4,4,24.85],[16.6,19.2,4,20.3],[22,17.5,3.9,21.3]];
const spurs=[shoal,crown,spring].map(way=>({line:way.map(([x,y],i)=>[x,y,1.83+.34*Math.sin(i*1.72)])}));
k.chasm('cloud-void',{shape:[{polygon:[[-14,-12],[6,-12],[8,12.4],[20,17],[34,14.6],[48,13.4],[58,15],[68.6,17],[71.4,27],[71,36],[74,45],[76,54],[71,62],[67,73],[58,105],[-14,105]]}],fall:36,run:4.2,rough:1,soft:2.4,
  except:[...spurs,...outcrops.map(([x,y,r])=>[x,y,r]),...Object.values(stands).map(([x,y,r])=>[x,y,r]),...needles.map(([x,y,r])=>[x,y,r]),[38.6,29.6,3],[47.6,30.4,3.2],{line:[[42.8,30,5.4],[43.6,22,4.6],[44,13,5.6]]},[49.4,25.2,2.9],{line:[[40.4,22.4,2.4],[35.4,23,3.2]]},{line:[[24.6,35,1.9],[24.2,31,1.7],[22.6,27.6,2.2]]},{line:[[21,24,3],[17,16,4]]},{line:[[69,41.4,4],[74,42,4.6]]}]});
const bump=(x,y,a,b,r)=>Math.exp(-((x-a)**2+(y-b)**2)/(r*r));
k.form((x,y,z)=>{
  if(y>84)return z;
  const g=(f,o)=>(fbm(x*f,y*f,3,o)-.5);
  // The mountain behind: a wall that steps back in ledges, highest over the fall.
  const crest=20+22*bump(x,0,45,2,13)+17*bump(x,0,18,2,9)+13*bump(x,0,64,2,10)+9*bump(x,0,31,2,6)+g(.10,51)*12,near=bump(x,0,44.3,0,5.5);
  const run=lerp(9.5,3.2,near),t=clamp((16.4+g(.12,53)*6*(1-near)-y)/run),u=t*2.6+g(.09,55)*1.2,step=(Math.floor(u)+smooth(u-Math.floor(u),.30,.72))/2.6;
  let h=12.5+g(.16,31)*.5+(t>0?(lerp(t,clamp(step),.62*(1-near)))*crest+(ridged(x*.23,y*.12,2,57)-.4)*3.2*smooth(t,.05,.5):0);
  const wander=g(.42,33)*1.5,rise=(a,b,r,top,soft)=>{h=lerp(h,Math.max(h,top+g(.3,35)*.3),1-smooth(Math.hypot(x-a,y-b)+wander,r,r+soft));};
  for(const [a,b,r,top] of [stands.pavilion,stands.wheel])rise(a,b,r+1.4,top,1);
  rise(58.8,33.7,2.3,13.5,1.5);rise(49.4,25,2.5,15.4,1.6);rise(43.7,22.9,3.4,15.5,1.1);rise(44,17,4.2,19.2,1);rise(38.2,28.2,1.6,13.9,1.4);rise(40,22,1.5,15.4,1);rise(35.2,23.2,2.3,15.5,1);
  // The knife ridge between the pavilion and the wheel.
  const q=nearest(ridgeLine,x,y);if(q.d<4)h=lerp(h,q.row[2],1-smooth(q.d,1.5,3));
  // Windward shoulders are blunt. The three outer peaks lean into the valley.
  if(y>39.5&&x<68){
    h=1.6+g(.133,13)*3.1;
    for(const [a,b,r,top] of outcrops)if(b>39)rise(a,b,r-.65,top,.9+r*.46);
    const q=nearest(y>48.1&&x<40.2?crown:shoal,x,y);
    h=lerp(h,q.row[2]+g(.23,91)*1.4,1-smooth(q.d,1.8,3.9));
    h=lerp(h,13.4,(1-smooth(Math.hypot(x-24.8,y-39),5.7,7.1)));
    h=lerp(12.5,h,smooth(y,39.5,42));
  }
  for(const [a,b,r,top,sharp] of needles){const d=Math.hypot(x-a,y-b)+wander*.5;if(d<r+1.8)h=top-sharp*(d/r)**2*r*1.5+(ridged(x*.6,y*.6,2,37)-.5)*sharp*1.6;}
  return lerp(z,h,1-smooth(x+g(.1,39)*4,66,72));
});
// Wind goes round in a pot the water ground out beside the crack, long dry.
k.shelf('pot',[88.6,64.4,8.5],{shape:[{line:[[88.8,62.6,2.5],[87.8,67.6,2]]}],lip:1.1,outside:true,exact:true});
k.shelf('sill',[67,40.6,12.5],{shape:[{line:[[68,40.9,2.35],[66.4,40.6,2.45]]}],lip:1.8,outside:true});
k.shelf('pine-rock',[57,37.4,12.5],{shape:[{line:[[59.8,37.8,1.8],[55,37,1.7]]}],lip:1.4,outside:true}).shelf('summit-ledge',[22,25.6,16.8],{r:2.6,lip:1.4,outside:true}).shelf('pavilion-top',[25.2,38.8,13.4],{r:4.2,lip:1.3,outside:true});
k.bridge('stone-slab',[65,39.9,12.5],[60.6,38.3,12.5],{style:'cave-slab'});
k.gallery('rain-arch',{shape:[{line:[[55.4,37,1.6],[51,36.1,1.25],[46.6,35.6,1.6]]}],z:12.5,thick:1,cell:.45,arch:{from:[55.4,37],to:[46.6,35.6],deep:9}});
k.trail('over-meadow',[[47.4,35.7,12.5],[43.4,36,12.5],[38.6,35.6,12.5]],{half:.9,shoulder:1.4,outside:true,paved:true});
k.bridge('men-arch',archEnds[0],archEnds[1],{style:'cave-slab'});
k.trail('knife-ridge',ridgeLine,{half:.85,shoulder:.8,outside:true});
// A way up beside the water, for whoever wants to see where it comes from.
k.trail('to-cherry',[[45.8,34.6,12.5],[48.4,31.4,12.9],[49.6,28,14.2],[49.2,25.4,15.4]],{half:.8,shoulder:1,outside:true,paved:true});
// And past the water, ankle deep along its foot, to a rock nobody built anything on.
k.trail('behind-fall',[[49.2,25.4,15.4],[47.4,23.6,15.4],[45.6,22.7,15.06],[42.2,22.6,15.06],[39.6,22.6,15.4],[36,23.4,15.5]],{half:.75,shoulder:.8,outside:true,free:true}).shelf('beyond-ledge',[35.8,23.6,15.5],{r:1.7,lip:.9,outside:true});
// Leave the main crossing intact. Either end of the ford is visible
// from it. At the fork only the pine on the high lip can be seen.
for(const [id,way,half] of [['cloud-ford',shoal,1.17],['swallow-back',crown,1.24],['spring-head',spring,1.28]])
  k.trail(id,way,{half,shoulder:1.15,outside:true,free:true});
for(const [id,x,y,z,r] of [['cloud-bank',47.2,54.8,4.6,2.4],['swallow-nest',34.4,68.4,24.85,3.1],['spring-rim',21.6,16.9,21.35,2.3]])
  k.shelf(id,[x,y,z],{r,lip:1.35,outside:true,free:true});
k.pond('cloud-pond',{shape:[[42.2,30.6,2.3],[44.6,29.6,2.5],[41,31.6,1.6]],level:12.32,depth:.75,shore:1.4});
k.pond('spring-pool',{shape:[[44,17.6,2.3]],level:18.9,depth:.8,shore:1.2}).pond('step-pool',{shape:[[43.6,23,1.8]],level:15.2,depth:.6,shore:1});
// Each basin spills over one worn lip, and the water has eaten the rock below it back.
k.touch((x,y,z)=>{
  if(x<39||x>49||y<18||y>31)return z;
  const lip=(level,top,wide,foot,at)=>{const c=Math.abs(x-at)+(fbm(x*.9,y*.9,2,41)-.5)*.35;if(y>top[0]&&y<=top[1])z=lerp(level+.03,Math.max(z,level+.12),smooth(c,wide*.5,wide*.5+.5));
    else if(y>top[1]&&y<top[1]+1.6)z=lerp(Math.min(z,foot),z,smooth(c,wide*.5+.5,wide*.5+1.5));};
  lip(18.9,[19.4,20.9],1.7,14.7,44);lip(15.2,[24.2,26.4],2,11.65,43.7);return z;
});
for(const way of [[[46.4,22.9,15.06],[42.2,22.6,15.06],[40.4,22.6,15.3]],[[47.8,32.2,12.7],[48.6,30.8,13],[49.3,29.2,13.7],[49.6,27.8,14.4],[49.3,26,15.2],[49.1,25,15.4]]])
  k.touch((x,y,z)=>{const q=nearest(way,x,y);return q.d<1.5?lerp(q.row[2],z,smooth(q.d,.8,1.5)):z;});
// Out here there is soil, and turf holds it; only the way is worn.
k.paint((x,y,q,m)=>x>76||y>81||x>66&&y>58?y<78&&m==='limestone-dry'&&q.slope<32?'dirt':m:q.slope+q.noise*10>44?'rock':q.core<q.half*.8?'path':'grass');
// Granite on end among the softer stands.
for(const [id,at,half,z,lean,yaw] of [['peak-back',[36.4,13.8],[2.9,2.4,11],19,.05,12],['peak-side',[53.6,16.6],[2.5,2.2,11],15,-.06,70],['isle-east',[66.2,31.4],[2,1.8,12],6.2,.05,40],['isle-west',[8.4,38.4],[2.8,2.3,14],4.5,.06,10]])k.crag(id,at,half,{kind:'spire',z,lean,yaw});
// What grows here holds on to bare rock, so each thing takes the height of its own place.
const grown=[
  ['wind-pine','act2-cloud-pine',[36.6,68.7],.65,{yaw:234,scale:.95}],
  ['bent-pine','act2-cloud-pine',[60.9,51.1],.6,{yaw:64,scale:.63}],
  ['spring-maple','act2-maple',[20.6,15.45],.6,{yaw:177,scale:.8}],
  ['fold-cherry','act2-cherry',[22.4,70],.8,{yaw:110,scale:.79}],
  ['nest-stone','act2-pond-stone-b',[32.8,67.2],.5,{yaw:110,scale:1.4}],
  ['white-stone','act2-pond-stone-a',[46.8,56.6],.45,{yaw:75,scale:1.3}],
  ['lip','act2-cairn',[42.4,39.7],.4,{yaw:217,scale:.74}],
  ['cloud-pine','act2-cloud-pine',[59.2,33.6],1.1,{yaw:10}],['cherry','act2-cherry',[49.6,23.8],.9,{yaw:200}],['cherry-young','act2-cherry',[24.2,23.6],.6,{yaw:150,scale:.62}],['maple','act2-maple',[38.2,28],.7,{yaw:40}],['maple-young','act2-maple',[22,42.4],.5,{yaw:210,scale:.7}],['ridge-pine','act2-cloud-pine',[18.2,26.4],.9,{yaw:180,scale:.62}],['fall-pine','act2-cloud-pine',[39.6,18.6],.9,{yaw:150,scale:.74}],
  ['pond-stone-a','act2-pond-stone-a',[45.8,32.4],.6,{yaw:20}],['pond-stone-b','act2-pond-stone-b',[47.4,29],.6,{yaw:70}],['pond-stone-c','act2-pond-stone-c',[39.4,33.8],.5,{yaw:-30}],['pond-stone-d','act2-pond-stone-a',[41.2,27.4],.5,{yaw:140,scale:.86}],['pond-stone-e','act2-pond-stone-c',[46.4,25.8],.5,{yaw:64,scale:1.15}],
  ...[[55.95,40.2,.68],[29.5,75.2,.95],[23.25,67.5,.72],[30.6,57.6,.85],[22.7,18.6,.59],[15.9,22.1,.9],[40.8,22,1.05],[46.6,22.2,1.15],[47.2,18.6,.9],[36.8,30.6,1.1],[20.9,40.2,1],[40.6,37.8,.9],[61,36,.8],[54.6,38.4,.7],[44.4,37.7,.9],[24.6,26.8,.9],[26.4,42.4,.8],[26.8,35.7,.7],[41.4,17,.9],[51.4,26.6,.8],[58.4,39.6,.85],[20.2,28.4,.8]].map(([x,y,r],i)=>['azalea-'+i,'act2-azalea',[x,y],0,{yaw:i*67,scale:r}]),
  // Small pines hold the heads of the lesser rocks, and the ledges of the wall.
  ...needles.map(([x,y,r],i)=>['rock-pine-'+i,'act2-cliff-pine-'+'ab'[i*7%3%2],[x,y],0,{yaw:i*97,scale:clamp(.62+r*.28+(i%3)*.09,.7,1.5)}]).filter((_,i)=>i!==3&&i!==16&&i!==17),
  ...[[53.4,12.4,1.3],[37.6,16.6,1.1],[49.2,13.6,1.2],[29.4,14.6,1.4],[22,13.8,1.2],[61.4,14,1.3],[41,10.6,1.2],[57.4,12,1],[16.4,13.6,1.1],[33.6,12.4,1.3]].map(([x,y,s],i)=>['wall-pine-'+i,'act2-cliff-pine-'+'ab'[i%2],[x,y],0,{yaw:-90+i*41,scale:s}]),
  ['cairn-a','act2-cairn',[55.8,34.8],.5,{yaw:20}],['cairn-b','act2-cairn',[25.6,29.2],.5,{yaw:120,scale:.8}]];
for(const [,,at,r] of grown)if(r)k.plan.pads.push({at,r});

// The same curtains feed the film, the map and the spatial water bed.
for(const [i,{a,b,z}] of [{a:[42.4,26.9],b:[45.2,26.8],z:[12.2,15.36]},{a:[42.8,21.6],b:[45.4,21.5],z:[15.1,19.04]},{a:[42.5,16.2],b:[45.9,16.2],z:[18.8,41]},{a:[55.8,17.6],b:[58.2,17.7],z:[-8,30]}].entries())
  k.veil('spring-'+i,a,b,{z,half:.65,pull:12});

k.prop('outer-wheel','act2-sluice-wheel',[21.2,23.4],{face:[24,28]});
const top=(x,y)=>y<48&&x<66?1:y<79&&x<65?.67:0;
k.scatter({id:'aster',of:{'act2-asters':1},step:1.5,scale:[.8,1.25],way:.2,slope:26,limit:34,density:(x,y)=>top(x,y)*(.25+1.4*smooth(fbm(x*.22,y*.22,2,71),.46,.66))});
k.scatter({id:'iris',of:{'act2-irises':1},step:1,scale:[.8,1.2],way:.2,slope:30,limit:26,wet:[.1,1.7],density:(x,y,q)=>top(x,y)*((q?.wet??9)<1.5?1:.02)});

// Anchors bind to actual CTE floors and are shared by play, preview and reload.
k.anchors({start:[86,66,8.5],passage:[84.8,56,12.3],exit:[86,70,7.4],
  'walk-sodan':[85.6,68,8],'walk-damheo':[86.4,70,7.4],'walk-hwigyeom':[86.2,72,7],
  cloudsea:[43.4,37],summit:[56.6,37.4],ungaek:[27.8,38.9],'ungaek-seat':[23.4,39.5,14.4],
  wheel:[23,26],'cave-mouth':[80.5,49.3],'pool-rim':[43.2,33.6],'look-back':[34.4,68.4,24.85],'cloud-bank':[47.2,54.8,4.6],'spring-rim':[21.6,16.9,21.35],pot:[89,63.6,8.5],'trace-pond':[42.6,34.6],
  beyond:[35.8,23.6],'pine-rest':[57.4,39.1,12.5],'board-rest':[27.2,40.1,13.4],'wheel-rest':[23.45,24.58,16.8]});
k.place('p-occultist','walk-sodan').place('p-mage','walk-damheo').place('p-knight','walk-hwigyeom');
k.rest([86,86,6],{name:'바람이 드는 틈',size:6});
k.actor('npc-ungaek','ungaek-seat',{kind:'npc',role:'ungaek',look:[29.4,39]});
// The land is finished: from here on heights are only read.
const high=([x,y])=>Math.max(...[[0,0],[.45,0],[-.45,0],[0,.45],[0,-.45]].map(([a,b])=>k.ground(x+a,y+b)));
const set=(id,asset,at,o={})=>k.prop(id,asset,at,{...o,pad:false,airborne:true,z:Math.round((Math.min(high(at),k.ground(...at)+(asset.includes('cliff')?.6:.3))+.03)*1000)/1000});
const seat=[23.6,39.6],floor=k.ground(...seat);
k.work('pavilion',seat,floor+.01,{pavilion:['act2-pavilion']},{face:[30.2,39.2],stand:true});
k.work('go-board',[24.7,39.6],floor+.90,{board:['act2-baduk']},{face:[30.2,39.2]});
{const [[ax,ay,az],[bx,by,bz]]=archEnds;k.prop('rainbow','act2-rainbow-bridge',[(ax+bx)/2,(ay+by)/2],{yaw:Math.atan2(ay-by,bx-ax)*180/Math.PI,pad:false,airborne:true,z:(az+bz)/2+.98});}
for(const [id,asset,at,,o] of grown)set(id,asset,at,o);
for(const [i,[x,y]] of [[41.2,32.2],[46,29.4],[42.8,28.6]].entries())k.prop('lilies-'+i,'act2-lilies',[x,y],{yaw:i*80,scale:[1.15,.95,.7][i],pad:false,airborne:true,z:12.33});
await k.build();
