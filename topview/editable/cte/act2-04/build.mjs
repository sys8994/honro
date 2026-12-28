// 14장 · 가만한 등잔. Three streets of stone houses, one above another, inside a
// mountain. People keep a lamp that stands still. What is not a lamp gutters.
import {chapter,form} from '../act2-kit/kit.mjs';
import {crust,embank,rimstone} from '../landform/landform.mjs';
import {flowstone} from '../landform/relief.mjs';
import {wallrun} from '../landform/town.mjs';

// Each house is held by something of its own: on the top street by weight, in the
// middle by fire on a narrow ledge, below by what lies flat until somebody comes near.
const wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})}),keep=(anchor,radius)=>({mission:'defend',anchor,radius});
const k=chapter({stage:14,title:'가만한 등잔',size:[106,106],play:[7,12,100,95],cave:true,campaign:{behaviors:{
  'gilchan-guard':keep('npc-gilchan',6),'top-warden':keep('npc-gilchan',11),'top-hound':wait(13,'hunt','top'),'top-hound-b':wait(13,'hunt','top'),
  'okbun-fire':keep('npc-okbun',7),'okbun-fire-b':keep('npc-okbun',7),
  'mansu-shade':wait(12,'hunt','low'),'mansu-shade-b':wait(12,'hunt','low')}}});

k.cave('hollow',{floor:0,wall:30,shape:[{line:[[28,72,17],[54,70,20],[82,68,16]]},{line:[[28,46,15],[56,42,16],[80,44,15]]},{line:[[26,28,13],[56,25,13],[82,28,13]]},{line:[[17.6,79,4.4],[16.4,85.6,6]]},{line:[[92,72,4],[91.6,79.6,5.6]]},{line:[[19,53,3.4],[11.8,49.4,5.4]]},{line:[[85,30,4.4],[93.4,21.8,6]]},
  {line:[[12,48,3],[10.8,40,2.8],[12.4,33,3],[16,26,4]]},{line:[[94,24,4],[97.4,30,3.4],[95.6,37.6,3.6],[88,44,4]]},{line:[[34,86,6],[50,90,8],[64,88,6],[76,86,6]]}],
  roof:{neck:5,hall:9.4,skylights:[{at:[60.4,76.4],r:3,long:1.25}],domes:[[49,87,8,8.4],[66,19.4,4.6,6.6],[54.6,37,6,12],[11.6,49.2,5,8],[93.6,21.6,6,8.4],[57,71,17,16],[15.4,84.4,8.4,8.6],[92,79.6,5.4,7.6]],
    press:[{line:[[20,58],[28,54],[38,54]],half:2.6,clear:5},{line:[[72,56],[84,54],[92,58]],half:2.6,clear:5},{at:[47,34],r:4.4,clear:7},{line:[[46,22],[39,18.8],[31,18.8]],half:2.2,clear:3.6},{line:[[68,20],[77,20],[86,21]],half:2.2,clear:3.8},{line:[[11,46],[10.8,40],[12.4,33]],half:2.4,clear:3.4},{line:[[97,29],[97.2,34]],half:2.2,clear:4}],columns:[[99,54,1.7]],
    // No stone comes down on the steps through the banks or at their feet.
    keep:(x,y,r)=>[74,37].some(cx=>Math.abs(x-cx)<1.8+r&&y>47-r&&y<64+r),teeth:36,pillars:5}});

// The three streets.
k.shelf('yard',[54,67,0],{r:12.5,lip:4}).shelf('low-west',[27,68,1.2],{r:6,lip:3}).shelf('low-east',[82,66,1.4],{r:6,lip:3});
k.shelf('mid-west',[36,46.4,6.2],{shape:[{line:[[30,45,6.4],[42,45,6.4]]}],lip:1.4}).shelf('mid-east',[68,46.4,6.2],{shape:[{line:[[61,45.4,6.4],[76,44.8,6.8]]}],lip:1.4});
k.shelf('top-west',[33,27.4,12.8],{shape:[{line:[[28,27,6.4],[39,26,6]]}],lip:1.4}).shelf('top-mid',[56,25.4,12.8],{r:5.6,lip:1.6}).shelf('top-east',[77,28,12.2],{shape:[{line:[[72,27.4,6.6],[83,26.8,6.8]]}],lip:1.4});
k.trail('entry',[[80,87,-.2],[74,81,-.1],[66,76,0]],{half:2.2});
k.trail('low-road-w',[[44,68,0],[34,69,.8],[28,69,1.2]],{half:1.9}).trail('low-road-e',[[66,67,0],[74,67,.8],[81,67,1.4]],{half:1.9});
k.trail('stair-west',[[30,63.6,1.2],[21,60,3],[20.6,53,4.8],[27,48,6.2]],{half:1.6,shoulder:1.8,paved:true});
k.trail('stair-mid',[[45.6,60.4,.2],[47.6,56,1.9],[53.4,53,4],[60.4,50.6,6.2]],{half:1.6,shoulder:1.8,paved:true});
k.trail('mid-way',[[42,46.6,6.2],[51,47.4,6.2],[61,47,6.2]],{half:1.7,shoulder:1.8});
k.trail('stair-up-west',[[31,42.6,6.2],[23,40,8.4],[20.6,34,10.6],[26,29,12.8]],{half:1.5,shoulder:1.8,paved:true});
k.trail('stair-up-east',[[77,41.8,6.2],[85,39,8.4],[87.6,33.4,10.4],[83,29,12.2]],{half:1.5,shoulder:1.8,paved:true});
k.trail('top-way',[[61,26.2,12.8],[67,28.2,12.4],[72,28.8,12.2]],{half:1.6,shoulder:1.8});
// Below the street a stair nobody sweeps. One house, and the table still laid.
k.trail('sunk-way',[[24.6,72.4,1],[20.4,75.6,-.4],[17.6,79.6,-1.8]],{half:1.4,shoulder:1.6,paved:true}).shelf('sunk-court',[16.4,85.4,-2],{r:5,lip:1.6});
// Where the water leaves the village: a stone to kneel on, and what was sent from it.
k.trail('adrift-way',[[87.6,69.4,1.2],[91.6,73.4,.3],[92.6,76.6,-.2]],{half:1.3,shoulder:1.5}).shelf('adrift',[92.4,77.6,-.2],{r:2.6,lip:1.2});
// Off the west stair a cell full of small faces; over the top street the bed where they grow what does not need the sun.
k.trail('cell-way',[[20.8,53.4,4.8],[16.6,51.8,5.1],[13.4,50.2,5.4]],{half:1.2,shoulder:1.4}).shelf('cell',[11.8,49.2,5.4],{r:4.2,lip:1.4});
k.trail('bed-way',[[84.4,29.6,12.2],[88.4,27,12],[91.6,23.8,11.8]],{half:1.4,shoulder:1.4}).shelf('bed',[93.6,21.6,11.8],{r:4.8,lip:1.4});
k.pond('adrift-water',{shape:[[92.6,81.8,2.7],[90.2,82.6,2]],level:-.62,depth:.9});
k.bridge('high-bridge',[41.4,27,12.8],[50.8,26.4,12.8],{style:'cave-timber',width:2.2});
// Two ways out: under with the water, or over the rocks.
k.trail('water-way',[[86,66,1.2],[92,60,-.4],[95,52,-1.4],[95.4,46,-1.8]],{half:1.8,shoulder:2});
k.trail('rock-way',[[24,28,12.8],[17,25,14.4],[13.6,19,16.2]],{half:1.6,shoulder:2});

// Behind the houses. Up beside the white stone, under the bridge, and round by the backs of the top street.
k.trail('goat-way',[[49.8,45.6,6.2],[48.6,40,7],[47.4,33,8.6],[46.4,27,9],[44.6,21.4,9.8],[39.4,18.8,11.6],[33,18.8,12.9],[25.6,21.4,13.4],[21.6,26.4,13.2]],{half:1.15,shoulder:1.3});
k.trail('white-stair',[[46.6,25,9.2],[49.4,21.6,11],[53,22.6,12.8]],{half:1.1,shoulder:1.2});
k.trail('back-lane',[[63,25,12.8],[66,22.8,12.7],[70.6,20.8,12.9],[77.4,20.2,13],[84.6,20.6,12.4],[90,22,11.8]],{half:1.25,shoulder:1.3});
// The dark tube the water left on the west side, from the cell to the way over the rocks.
k.trail('tube-way',[[14.2,47.6,5.4],[13.2,43.4,6.2],[10.8,39.4,7.5],[11.2,35.4,9],[13.4,30,11.4],[16.6,25.4,14.2]],{half:1.3,shoulder:1.2}).shelf('tube-window',[13.6,38.4,8],{r:1.9,lip:1.2});
// From the bed down along the east wall, high over the water that goes out.
k.trail('east-ledge',[[94.6,24,11.8],[97.2,29,10.8],[96.4,34,9.2],[91.6,38.2,7.6],[86.8,43.4,6.4],[82,46,6.3]],{half:1.7,shoulder:1.6});
// The shore. The cradles in the yard have a way down to it, too wide for any cart.
k.trail('shore',[[76.4,87.4,-.2],[68,87.6,-1],[59,86.4,-1.9],[49.3,85.8,-2.3],[39,86.4,-2.3],[29,86.8,-2.1],[20.4,86.4,-2]],{half:1.7,shoulder:2.2});
k.trail('slip',[[49.3,74,-.1],[49.3,79.4,-.7],[49.3,85.8,-2.3],[49.3,90.6,-3.6]],{half:3.4,shoulder:1.6});
k.pond('black-water',{shape:[[43,93,4],[50,92.6,4.4],[57.4,93.2,4],[61,91.4,2],[63.6,90.8,1.6],[66.2,91,1.1]],level:-2.9,depth:1.5});
k.shelf('kiln-yard',[30.4,79,-.7],{shape:[{line:[[28,79.2,3.5],[33.4,79,3]]}],lip:1.6}).trail('kiln-way',[[32.6,72.6,.4],[32.4,76.6,-.6],[33.6,81,-.8],[33.4,86.4,-2.2]],{half:1.4,shoulder:1.4});
// What the village drinks: a basin in the rock, the white wall it has laid down, the washing place, and out by the mirror.
k.pond('cistern',{shape:[[65.8,18.8,2.1],[68.4,18.2,1.5]],level:12.3,depth:.8});
k.pond('under-pool',{shape:[[98,50,1.7],[97.6,52.4,1.2]],level:-2.05,depth:.6});
k.pond('wash',{shape:[[53,41.5,1.8],[54.9,41.7,1.4]],level:5.95,depth:.85,shore:.9});
k.beck('out-brook',[[76.8,77,-.62,.8,1.7,.3],[80,78.4,-.62,1,1.7,.3],[84.4,80.6,-.62,.9,1.7,.3],[90,82.4,-.62,1.2,1.7,.4]]);

// Older than the temple: two pairs of cradles cut for something enormous.
k.touch((x,y,z)=>{let d=9;for(const a of [47.2,51.4])for(const b of [69.4,75.6])d=Math.min(d,Math.max(Math.abs(x-a)-.95,Math.abs(y-b)-2.5));return d<.9?z-.42*(1-form.smooth(d,-.3,.9)):z;});
// People made the slope into ground a house can stand on: a wall, a strip, a wall, as far
// down as the stones lasted. Below each street two strips; under the top one, one and then rock.
const banks=[];
const bank=(id,x0,x1,y,top,{low=false,back=5,ease=1.6,foot}={})=>{const h=low?1.2:2.4;banks.push([id,x0,x1,y,top-h,low]);k.touch(embank([[x0-.4,y-.35,top],[x1+.4,y-.35,top]],{back,ease,front:1.8,foot:foot??top-h}));};
bank('mid-w',31,43,51.6,6.2,{back:3});
bank('strip-w',31,43,56.4,3.8,{back:4.2,ease:.4,foot:1.3});
bank('mid-e',64,80,51.6,6.2,{back:3});
bank('strip-e',64,80,56.4,3.8,{back:4.2,ease:.4,foot:1.4});
bank('top-w',27,43,34,12.8,{back:3});
bank('top-e',68,80,34,12.2,{back:3});
for(const [id,x0,x1,y,z,low] of banks)for(let i=0,n=Math.round((x1-x0)/4);i<n;i++){const x=x0+2+i*4;if(id==='mid-w'&&i===1||id==='strip-w'&&i===1||id==='mid-e'&&i===2||id==='strip-e'&&i===2)k.work(`bank-${id}-${i}`,[x,y+1.95],z,{stone:['land-field-steps']},{face:[x,y+20],floor:true,part:'bank'});
  else k.work(`bank-${id}-${i}`,[x,y],z,{stone:['land-field-bank'+(low?'-low':'')+(i%2?'-b':'')]},{face:[x,y+20],floor:true,part:'bank'});}
// At the foot of the walls the ground runs out level to the yard.
const {smooth,lerp,fbm,curve,nearest}=form,inBox=(x,y,x0,x1,y0,y1,e)=>smooth(x,x0-e,x0)*(1-smooth(x,x1,x1+e))*smooth(y,y0-.1,y0)*(1-smooth(y,y1,y1+e));
k.touch((x,y,z)=>{const n=(fbm(x*.3,y*.3,2,147)-.5)*.3,e=inBox(x,y,63.6,80.4,57,64,2.2),w=inBox(x,y,30.4,40.6,57,62,1.6)*smooth(Math.hypot(x-42.4,y-60.6),2.2,3.6)*smooth(Math.hypot(x-29.4,y-62.6),1.6,3);
  if(e)z=lerp(z,lerp(lerp(1.4,.15,smooth(y,58.5,65)),1.25,smooth(x,72.5,77))+n*smooth(y,58,60),e);
  return w?lerp(z,lerp(1.4,.5,smooth(y,60.8,64)*smooth(x,36,43))+n*smooth(y,60.6,62),w):z;});
k.touch((x,y,z)=>{const w=inBox(x,y,72.4,75.6,57,61.6,1.4);return w?lerp(z,Math.max(z,1.4),w):z;});
// Rock that was here before the walls: it comes up through them, and the houses lean on it.
const knob=(x,y,cx,cy,a,b,yaw=0)=>{const c=Math.cos(yaw),q=Math.sin(yaw),dx=x-cx,dy=y-cy,u=dx*c+dy*q,v=dy*c-dx*q;return 1-smooth(Math.hypot(u/a,v/b)+(fbm(x*.34,y*.34,2,77)-.5)*.5,.35,1);};
const knobs=[[37,35,2.6,3.4,2.2],[73.8,36.4,2.8,3,1.8,.4],[66.4,57.6,2.6,2.6,1.7],[27.6,48.6+8,3,3,2.4,.5],[25.6,43.6,2.6,2.4,2.6],[38.6,63.8,2,1.6,1.3,.3],[16.6,43,1.9,4.4,3.4,.1],[16.6,35.4,1.7,2.6,1.6,.1],[23.8,36,1.9,2.8,1.9,-.3],[26.6,35.2,2.2,2.2,2.8],[79.2,59.4,1.9,2.4,1.7],[57.6,49.6-9.6,2.2,3,2.2],[23.6,81.4,1.8,2.4,2],[41.6,80,3,3.4,2.2,.4],[43.2,76.8,1.8,1.8,1.8],[62,79.2,2.4,2.6,2.1,-.4],[69.6,81.6,2.2,1.6,1.2,.6]];
k.touch((x,y,z,{way})=>{let up=0;for(const [cx,cy,a,b,h,yaw] of knobs)if(Math.abs(x-cx)<9&&Math.abs(y-cy)<9)up=Math.max(up,h*knob(x,y,cx,cy,a,b,yaw));return z+up*smooth(way,.2,1.6);});
// The white wall: the stone the water has let down between the two halves of the village. On the west it still stands as high
// as the street above; on the east the water has gone over longer and it has come down in low shoulders, one can see over it.
const white=[flowstone({line:[[90,29.4,1.6],[90.6,35,2]],rise:1.4,lobe:.9,seed:4,keep:.3}),flowstone({line:[[63.6,16,1.6],[65,17.2,1.8]],rise:1.2,lobe:.8,seed:6})];
k.ease((x,y,z,{way})=>(1-smooth(Math.hypot((x-55.6)/5.2,(y-37)/5),.7,1.1))*smooth(way,.1,1),3);
const step=(y,rows)=>{for(let i=1;i<rows.length;i++)if(y<rows[i][0])return lerp(rows[i-1][1],rows[i][1],smooth(y,rows[i-1][0],rows[i][0]));return rows.at(-1)[1];};
k.touch((x,y,z,{way})=>{if(x<49||x>64||y<29||y>42.4)return z;
  const n=(fbm(x*.42,y*.42,2,91)-.5),off=smooth(way,.2,1.5),u=x+n*2.2;
  const tall=step(y+n*1.6,[[30,12.9],[33.4,12.6],[35.4,11.2],[37.4,10.7],[40.6,6]]),low=step(y+n*1.6,[[29.4,12.75],[30.9,11.5],[32.2,10.8],[33.6,10.5],[35.4,8.9],[37,8.6],[38.8,7],[39.8,6.8],[41.4,5.9]]);
  const cleft=1-smooth(Math.abs(u-(55.9+(y-34)*.06)),.35,1.25),face=smooth(u,51.2,53)*(1-smooth(u,60.6,62.4)),west=1-smooth(u,55,56.6);
  const h=lerp(low,tall,west)-cleft*1.5*smooth(y,31.4,33.4)*(1-smooth(y,39.4,41));
  return lerp(z,h,face*off*smooth(y,29,30)*(1-smooth(y,40,41.2)));});
k.touch((x,y,z,{way})=>{for(const f of white)z=f(x,y,z,{way});return z;});
// A sill in the rock of the west stair: through it one sees into the dark tube beside it.
k.touch((x,y,z,{way})=>{const w=(1-smooth(Math.abs(y-38.9),.7,1.7))*(1-smooth(Math.abs(x-16.8),2,3.2))*smooth(way,-.2,.6);return w&&z>9.1?lerp(z,9.1,w):z;});
// The south-west corner behind the sunk house is rock down to the floor.
k.touch((x,y,z)=>{const w=smooth(y,89.6,92)*(1-smooth(x+(fbm(y*.3,2,2,8)-.5)*2.4,9.4,12));return w?lerp(z,Math.max(z,3.4+(fbm(x*.5,y*.35,2,21)-.5)*3),w):z;});
// The shore runs out under the black water over a few steps.
k.ease((x,y,z,{way})=>x>34&&x<66&&y>87.4&&y<98&&z<-2.2?smooth(way,.1,1):0,6);
// The cradles go on down the slip as two ruts, and do not stop at the water.
k.touch((x,y,z)=>{let d=9;for(const a of [47.2,51.4])d=Math.min(d,Math.abs(x-a)-.8);return z-.75*(1-smooth(d,-.2,.7))*smooth(y,77.4,78.6);});
// Beyond the black water and beyond the east ledge the mountain closes.
k.touch((x,y,z)=>z+17*Math.max(smooth(y,99.6,103.4)*(1-smooth(x,84,90)),smooth(x+(fbm(y*.2,3,2,5)-.5)*2,101,104.6)*smooth(y,16,24)*(1-smooth(y,62,68))));
// The village's water goes over the east side, and has built pans there on its way down,
// each a jump below the last: a way for whoever will not walk round by the houses.
const pans=form.footprint([{line:[[82.4,50,2.6],[86.6,52,5.4],[90.4,54,5.6]]}],1.6),fall=(x,y)=>6-7.4*form.clamp((x+(y-52)*.22-81.4)/12.2);
k.touch((x,y,z,{way})=>{const w=(1-smooth(pans(x,y),-.4,2))*smooth(way,.1,1.4);return w?lerp(z,Math.max(fall(x,y)-1.15,-.95),w):z;});
k.calm([86,53,6],[90,55,4],[80.6,81.8,2.4]);
const plain=[[[48.6,41],[47.4,33],[46.4,27],[44.6,21.4],[39.4,18.8],[30,19]],[[46.6,25],[49.4,21.6]],[[14.2,47],[13.2,43.4],[10.8,39.4],[11.2,35.4],[13.4,30]],[[97,28],[97.2,29],[96.4,34],[91.6,38.2],[87,43.4]],[[72,87.6],[59,86.4],[49.3,85.8],[29,86.8]],[[32.4,76.6],[33.6,81],[33.4,86.4]]].map(l=>curve(l.map(p=>[...p,1]),.8));
const washEdge=form.footprint([{line:[[53,41.5,1.8],[54.9,41.7,1.4]]}],1);
k.paint((x,y,q,m)=>{const n=q.noise;
  if(m==='rock-wet')return m;
  if([69.4,75.6].some(b=>Math.abs(y-b)<2.2)&&Math.min(Math.abs(x-47.2),Math.abs(x-51.4))<.9)return 'rock-wet';
  if(y>77.6&&y<96&&Math.abs(x-49.3)<4.2+n)return Math.min(Math.abs(x-47.2),Math.abs(x-51.4))<1?'cave-sediment':q.slope<24&&Math.abs(x-49.3)<1.2?'slate-weathered':q.slope>24?'limestone-dry':'cave-sediment';
  if(plain.some(l=>nearest(l,x,y).d<2.2))return q.slope>30?'limestone-dry':'cave-sediment';
  if(washEdge(x,y)<-.2)return 'rock-wet';if(x>51.6+n&&x<61+n&&y>30.6&&y<41.4)return 'limestone-dry';
  const yard=Math.hypot((x-55.4)/7.4,(y-66.6)/3.2)+n*.5<1||Math.abs(x-54)<11+n*4&&Math.abs(y-67)<1.5+n;
  const street=Math.abs(y-47.6)<1.7+n&&(x>25&&x<47||x>59&&x<82)||Math.abs(y-29.4)<1.6+n&&(x>25&&x<41||x>66&&x<84)||q.core<q.half*.8&&q.core<1.5&&x<88;
  return yard||street&&q.slope<30?'slate-weathered':'cave-sediment';});
k.pond('mirror',{shape:[[66,72.6,4.2],[71,74.4,3]],level:-.22,depth:1});
k.crag('yard-tooth',[37,76],[2.6,2.2,3]).crag('street-tooth',[45,37.6],[2.6,2.2,5.6],{kind:'spire'}).crag('east-tooth',[92,72],[2.6,2.4,6],{kind:'spire'});

// Houses with somebody at home, and houses with something.
const S=[0,40];
k.prop('lamp-house','act2-house-c',[56,61.6],{scale:1.5}).prop('house-gilchan','act2-house-a',[30.6,25],{scale:1.2}).prop('house-okbun','act2-house-b',[70.4,43.4],{scale:1.2}).prop('house-mansu','act2-house-a',[24.6,65.4],{scale:1.2});
for(const [id,kind,at] of [['a','b',[82.6,63]],['b','c',[36.6,43]],['c','a',[73.6,25.6]]])
  k.twin('house-'+id,[`act2-house-${kind}-cold`,`act2-house-${kind}-dark`],at,{flag:'cold-'+id,scale:1.2});
k.prop('house-d','act2-house-b-dark',[82.4,25],{scale:1.2}).prop('house-e','act2-house-a-dark',[60.6,43],{scale:1.1}).prop('granary','act2-granary',[43.4,43]).prop('granary-low','act2-granary',[88,64.6],{yaw:-20});
k.prop('sunk-house','act2-house-b-dark',[13.8,82.6],{scale:1.15,yaw:18}).prop('sunk-table','act2-set-table',[17.8,85.8],{yaw:12,pad:false}).prop('sunk-lamp','act2-lantern-post',[19.8,88.4],{yaw:50,pad:.7}).prop('sunk-jars','act2-jars',[12.6,87.4],{yaw:80});
k.prop('adrift-a','act2-sent-lamp',[91,77.2],{yaw:.4,scale:1.5,pad:false}).prop('adrift-b','act2-sent-lamp-out',[93.9,77.9],{yaw:1.4,scale:1.5,pad:false}).prop('adrift-c','act2-sent-lamp-out',[91.4,81.8],{yaw:2.2,scale:1.5,pad:false,airborne:true,z:-.66}).lay(k=>k.prop('adrift-d','act2-sent-lamp',[92.6,83],{yaw:.9,scale:1.5,pad:false,airborne:true,z:+Math.max(-.66,k.ground(92.6,83)+.04).toFixed(2)})).prop('adrift-e','act2-sent-lamp-out',[90,82.4],{yaw:3,scale:1.5,pad:false,airborne:true,z:-.66});
k.prop('temple-gate','cave-stone-gate-closed',[56,20.8],{pad:4.4});
for(const [i,at] of [[72,78.6],[61.4,65],[45,64.4],[33,66],[76,64],[55.6,50],[33.8,49.4],[66.4,49.4],[26,30.4],[37,30.4],[53,28.4],[60,28.6],[79,31]].entries())k.prop('post-'+i,'act2-lantern-post',at,{yaw:(i*47)%360,pad:.7});
k.prop('well','act2-well',[42.4,60.6]).prop('rack','act2-drying-rack',[74.6,49.6],{yaw:8}).prop('rack-low','act2-drying-rack',[30.6,71.6],{yaw:-14}).prop('jars-a','act2-jars',[74.6,42.6]).prop('jars-b','act2-jars',[29.4,62.6],{yaw:30}).prop('jars-c','act2-jars',[35,24]).prop('jars-d','act2-jars',[60.6,60.4],{yaw:-20});
k.prop('tools-gilchan','act2-tools',[34.2,28.4],{yaw:24,pad:false}).prop('tools-mansu','act2-anvil',[29.2,65.6],{yaw:-16});

// Doors in the rock on the west stair, and what stands behind the houses.
k.prop('rock-house-w','cave-lean-house',[16.6,57.4],{yaw:70,scale:1.15}).prop('rock-jars-w','act2-jars',[18,61.4],{yaw:60});
k.prop('stair-m-lamp','cave-oil-lamp',[49.4,57.6],{pad:false}).prop('stair-w-lamp','act2-lantern-post',[25,52.8],{yaw:120,pad:.7}).prop('goat-lamp','cave-oil-lamp',[45.6,33.4],{pad:false}).prop('goat-jars','act2-jars',[47.8,18.8],{yaw:-20});
k.prop('rock-house-n','cave-lean-house',[24.6,18.2],{yaw:6,scale:1.2,pad:2.8}).prop('rock-lamp-n','act2-lantern-post',[28,18.8],{yaw:20,pad:.7}).prop('rock-jar-n','cave-jar',[21.8,18.6]).prop('goat-lamp-b','act2-lantern-post',[43.2,18],{yaw:-30,pad:.7});
k.prop('back-rick','land-wood-rick',[36.6,20.8],{yaw:10}).prop('back-trough','land-trough',[30.4,20.6],{yaw:-16}).prop('back-lamp','act2-lantern-post',[73.6,21.8],{yaw:200,pad:.7}).prop('back-jars','act2-jars',[80.6,21.4],{yaw:170}).prop('cistern-jar','cave-jar',[62.4,23.4]).prop('cistern-lamp','cave-oil-lamp',[67.6,20.8],{pad:false});
k.prop('wash-sent','act2-sent-lamp',[53,41.6],{yaw:.6,scale:1.5,pad:false,airborne:true,z:5.91}).prop('wash-lamp','act2-lantern-post',[51.2,45],{yaw:-40,pad:.7}).lay(k=>k.prop('drain-a','land-street-drain',[54.8,47],{yaw:89,tint:'#6d716f',pad:false,airborne:true,floor:true,z:6.17}));
for(const [i,[x,y,a,yaw]] of [[52.4,44.4,'a',8],[54.6,44.5,'a',-6]].entries())k.lay(k=>k.prop('wash-stone-'+i,'act2-pond-stone-'+a,[x,y],{yaw,scale:.8,pad:false,airborne:true,floor:true,z:5.92}));
k.prop('window-lamp','cave-oil-lamp',[14.6,38],{pad:false}).prop('ledge-lamp','act2-lantern-post',[95.4,35.4],{yaw:80,pad:.7});
// On the way out over the rocks, what those who left did not take further.
for(const [i,[x,y,on]] of [[16.4,20.6,1],[15.9,21.5,0],[12.6,20.8,0]].entries())k.lay(k=>k.prop('left-lamp-'+i,on?'act2-sent-lamp':'act2-sent-lamp-out',[x,y],{yaw:i*70,scale:1.5,pad:false,airborne:true,z:+(Math.max(...[-.25,0,.25].flatMap(a=>[-.25,0,.25].map(b=>k.ground(x+a,y+b))))+.02).toFixed(2)}));
// Where the lamps are made, and the ones that have not been lit yet.
k.prop('kiln','land-kiln',[28,79.2],{yaw:64,scale:.7}).prop('kiln-rick','land-wood-rick',[36.4,82.6],{yaw:-30}).prop('kiln-bench','cave-workbench',[35.6,78.6],{yaw:-70});
// They dry in tight rows on the floor out of the way of feet; one row is short, and by the bench are the ones that cracked.
const dry=[];for(let r=0;r<3;r++)for(let c=0;c<5;c++)if(!(r===1&&c>2))dry.push([29.7+c*.6+r*.08,75.95+r*.42+c*.03,.06*(c%3-1)]);
dry.push([31.6,76.46,.1,1]);
dry.push([34.7,77.5,.5],[35.3,77.1,.62],[34.3,77,1.2]);
k.lay(k=>{for(const [i,[x,y,yaw,on]] of dry.entries())k.prop('new-lamp-'+i,on?'act2-sent-lamp':'act2-sent-lamp-out',[x,y],{yaw:yaw*57,scale:1.5,pad:false,airborne:true,z:+(k.ground(x,y)+.03).toFixed(2)});});
k.prop('new-lamp-lit','cave-oil-lamp',[34.4,78.4],{pad:false});
// Lamps on the water, over the ruts and past them.
for(const [i,[x,y,on]] of [[47,91.4,1],[52.2,92.4,1],[44,93.2,0],[56.8,92,1],[49.6,94.6,1],[59.4,93.8,0],[61.4,90.8,1],[64.6,90.7,0]].entries())k.prop('far-lamp-'+i,on?'act2-sent-lamp':'act2-sent-lamp-out',[x,y],{yaw:i*1.1,scale:1.5,pad:false,airborne:true,z:-2.94});
// Somebody sets lamps along the ruts, down to the last dry one, as one lights a road for whoever comes late.
k.lay(k=>{for(const [i,[x,y,on]] of [[47.2,75.4,0],[47.1,79.2,1],[47.3,81.8,1],[47.2,84.3,1],[51.4,69.6,0],[51.5,77,1],[51.3,80.6,1],[51.4,83.2,0],[51.5,85.2,1]].entries())k.prop('rut-lamp-'+i,on?'act2-sent-lamp':'act2-sent-lamp-out',[x,y],{yaw:i*1.9,scale:1.6,pad:false,airborne:true,z:+(Math.max(...[-.25,0,.25].flatMap(a=>[-.25,0,.25].map(b=>k.ground(x+a,y+b))))+.02).toFixed(2)});});
k.prop('under-lamp','act2-lantern-post',[93,50],{yaw:70,pad:.7}).prop('under-sent','act2-sent-lamp',[98,50.4],{yaw:.6,scale:1.5,pad:false,airborne:true,z:-2.09});
k.prop('slip-lamp','act2-lantern-post',[45,83.4],{yaw:160,pad:.7}).prop('shore-lamp','act2-lantern-post',[64.6,85.2],{yaw:190,pad:.7}).prop('brook-lamp','act2-lantern-post',[80.6,81.6],{yaw:-30,pad:.7});
k.prop('brook-sent','act2-sent-lamp',[79.4,78.2],{yaw:.7,scale:1.5,pad:false,airborne:true,z:-.66}).prop('brook-sent-b','act2-sent-lamp-out',[84.2,80.5],{yaw:2.7,scale:1.5,pad:false,airborne:true,z:-.66});

// The strips are kitchen ground, stores and somewhere to dry things.
k.prop('strip-jars-w','act2-jars',[32.6,54.2],{yaw:12}).prop('strip-jars-e','act2-jars',[66.4,53.4],{yaw:-8}).prop('strip-rack-w','land-wash-line',[41,54.6],{yaw:4}).prop('strip-rack-e','act2-drying-rack',[70.4,54.8],{yaw:-4}).prop('strip-lamp','act2-lantern-post',[77.4,53.6],{yaw:30,pad:.7});
k.prop('cell-buddhas','act2-small-buddhas',[11.4,46.6],{yaw:0}).prop('cell-rough','act2-small-buddhas-rough',[8.6,49],{yaw:70}).prop('cell-candle','cave-candle',[12.8,48.4],{pad:false}).prop('cell-candle-b','cave-candle',[10,50.6],{pad:false}).prop('cell-tools','act2-tools',[9,51.8],{yaw:-20}).prop('cell-gift','act2-offerings',[11.6,49.6],{yaw:180,pad:false});
for(const [i,[x,y]] of [[90.6,19.4],[92.4,18.8],[94.2,18.6],[96,19],[91.4,17.6],[94.6,20.8],[96.4,21.2],[97.2,23]].entries())k.prop('bed-fungi-'+i,'cave-fungi',[x,y],{yaw:i*70,scale:[1.4,1.25,1.1][i%3]});
k.prop('bed-lamp-b','cave-oil-lamp',[92.6,20.4],{pad:false}).prop('bed-jar','cave-jar',[95.6,24.2]).prop('bed-trough','land-trough',[92.4,25],{yaw:30}).prop('bed-lamp','act2-lantern-post',[89.4,24.4],{yaw:40,pad:.7});
const pan=(x,y)=>rimstone(fall,{rise:.98,wander:1.5,reach:.2,lip:.13,face:.6,seed:141})(x,y,fall(x,y));
// Down the pans the lamps that did not go out were left where they came to rest.
for(const [i,[x,y]] of [[82.6,51.4],[85.6,55.2],[88.6,52.2],[91.4,55.4]].entries())k.prop('pan-sent-'+i,'act2-sent-lamp',[x,y],{yaw:i*1.7,scale:1.5,pad:false,airborne:true,z:+(pan(x,y)+.03).toFixed(2)});
// Along the brow over the kiln, from the rock to where it has come down beside the way.
wallrun(k,'dyke',[[42.8,76.4],[40.6,75.2],[38.4,74.2],[35.6,73.7]],{kind:'dyke'});k.lay(k=>k.prop('dyke-end','cave-fallen-rock',[33.9,74],{yaw:40,scale:.75,pad:false,airborne:true,z:+(k.ground(34.1,74)+.02).toFixed(2)}));
k.prop('pan-lamp','act2-lantern-post',[80.4,48.4],{yaw:80,pad:.7}).prop('pan-lamp-b','act2-lantern-post',[90.4,62.6],{yaw:-60,pad:.7});
k.hang({on:'hollow-roof',count:24});
k.scree({density:.6}).cover().cavern({density:.7,where:(x,y)=>Math.hypot(x-80,y-81.6)>4}).fungi({density:.5});

k.anchors({start:[78.4,85.4],'lamp-house':[54.6,66],'npc-gilchan':[31.6,28],'npc-okbun':[69.6,46.8],'npc-mansu':[25.8,68.2],'npc-child':[70.9,47],
  'seat-gilchan':[51.6,65.2],'seat-okbun':[58.2,66.2],'seat-mansu':[54,68.8],'exit-low':[95.2,48],'exit-high':[14.4,20.4],out:'exit-low',exit:'exit-low',
  'door-a':[82,66.2],'door-b':[36.4,46.2],'door-c':[74.8,28.6],'door-d':[81.8,28.2],'trace-well':[44,61.8],'trace-lamps':[61.8,67.4],'trace-steps':[53.4,53],sunk:[16.8,83.6],adrift:[92.4,76.4],'trace-cell':[11.8,50.8],'trace-bed':[92.8,22.4],'trace-slip':[49.3,84.6],'trace-kiln':[32.2,78.4],'trace-white':[53.6,44.6]});
k.actor('npc-gilchan','npc-gilchan',{kind:'npc',role:'gilchan',look:[40,34]}).actor('npc-okbun','npc-okbun',{kind:'npc',role:'okbun',look:[60,56]}).actor('npc-mansu','npc-mansu',{kind:'npc',role:'mansu',look:[40,70]}).actor('npc-child','npc-child',{kind:'npc',role:'child',look:[60,56]});
k.actor('gilchan-spirit',[35,30.6],{kind:'ghost',level:11,role:'A1',look:[31,28]}).actor('okbun-spirit',[66,49],{kind:'mourner',level:11,role:'B1',look:[69,47]}).actor('mansu-spirit',[29.8,70.6],{kind:'ghost',level:11,role:'C1',look:[26,68]});
k.actor('street-fire',[50,47.2],{kind:'dokkaebibul',level:11,role:'B2',look:[56,56]}).actor('yard-hound',[61.4,69.6],{kind:'hound',level:11,role:'C2',look:[70,76]}).actor('top-warden',[66,28.2],{kind:'warden',level:11,role:'A2',look:[56,30]});
k.actor('gilchan-guard',[36.2,28.2],{kind:'warden',level:11,role:'A1',look:[44,30]}).actor('top-hound',[72,29],{kind:'hound',level:11,role:'A2',look:[84,34]}).actor('top-hound-b',[74.6,30.2],{kind:'hound',level:11,role:'A2',look:[84,34]});
k.actor('okbun-fire',[64,46.4],{kind:'dokkaebibul',level:11,role:'B1',look:[56,48]}).actor('okbun-fire-b',[73.2,47],{kind:'dokkaebibul',level:11,role:'B1',look:[80,42]}).actor('stair-lantern',[50.6,55.4],{kind:'lantern',level:11,role:'B2',look:[46,62]});
k.actor('mansu-shade',[33.6,71.4],{kind:'shade',level:11,role:'C1',look:[42,69]}).actor('mansu-shade-b',[31.4,66.6],{kind:'shade',level:11,role:'C1',look:[42,68]}).actor('yard-hound-b',[62.6,71.4],{kind:'hound',level:11,role:'C2',look:[72,78]}).actor('yard-hound-c',[60.2,72.6],{kind:'hound',level:11,role:'C2',look:[70,80]});
k.spawn('cold-a/2',[80,69.4],{kind:'dokkaebibul',level:11,role:'S1'}).spawn('cold-b/2',[38.8,48.6],{kind:'shade',level:11,role:'S2'}).spawn('cold-c/2',[72,31],{kind:'dokkaebibul',level:11,role:'S3'});
k.spawn('from-temple/3',[54.4,28],{kind:'warden',level:11,role:'S4'}).spawn('from-temple/4',[45.6,47.6],{kind:'picks',level:11,role:'S4'}).spawn('from-temple/5',[60.4,28],{kind:'ghost',level:11,role:'S4'});
k.spawn('cold-a/0',[79.6,65],{kind:'dokkaebibul',level:11,role:'S1'}).spawn('cold-a/1',[85.2,66.4],{kind:'dokkaebibul',level:11,role:'S1'});
k.spawn('cold-b/0',[39.6,46.6],{kind:'shade',level:11,role:'S2'}).spawn('cold-b/1',[33.4,46.8],{kind:'dokkaebibul',level:11,role:'S2'});
k.spawn('cold-c/0',[70.8,28.6],{kind:'mourner',level:11,role:'S3'}).spawn('cold-c/1',[78.4,28.8],{kind:'dokkaebibul',level:11,role:'S3'});
k.spawn('from-temple/0',[55,25],{kind:'warden',level:11,role:'S4'}).spawn('from-temple/1',[57.6,27],{kind:'picks',level:11,role:'S4'}).spawn('from-temple/2',[57,48],{kind:'lantern',level:11,role:'S4'});
k.rest([98,100,1],{name:'석문 안쪽 길목',size:8});
k.body(crust('water-pans',pan,k.ground,{box:[78,44,95,61.6],material:'limestone-dry',
  where:(x,y)=>Math.min(1-smooth(pans(x,y),-.2,2.3),smooth(k.land.sample(k.land.way,x,y),.9,2.4))}));
k.walk('start','trace-slip','trace-kiln','sunk').walk('trace-slip','lamp-house').walk('trace-cell','exit-high').walk('trace-bed','npc-okbun');
k.walk('start','lamp-house','npc-mansu','door-b','npc-okbun','door-c','npc-gilchan','exit-high').walk('lamp-house','door-a','exit-low').walk('npc-okbun','door-d').walk('npc-mansu','sunk').walk('door-a','adrift').walk('npc-okbun','trace-cell').walk('npc-gilchan','trace-bed');

await k.build();
