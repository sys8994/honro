// 19장 · 세 번의 작별. The room of chapter 18, the day after. The bell sits, the cords are
// gone, and what was heard under the ringing all along has the hall to itself: water. It
// comes in through a crack in the north east, goes down a stair of pans it has built, stands
// round the bell, and leaves beside the way to the village. The people stand on what it left dry.
import {chapter,form} from '../act2-kit/kit.mjs';
import {flowstone} from '../landform/relief.mjs';
import {crust} from '../landform/landform.mjs';
const {smooth,lerp,fbm,footprint,ridged}=form;

const bell=[60,58],W=-.2;
const k=chapter({stage:19,title:'세 번의 작별',size:[120,118],play:[9,14,111,104],cave:true});
k.grain({broken:.45});

// Posts of dripstone, older than the bell. The oldest souls stand between them.
const posts=[[53.4,40.6,1.1],[55.6,35.4,1.5],[60.2,32.6,1.2],[65.2,33.2,1.7],[69.6,36.6,1.1],[71.8,41.8,1.4],[50.2,34.6,.9],[74.4,35.8,.9]];
// And thin ones along the outer edge of the gallery: one walks behind them and has the bell in the gaps.
const piers=[[24.7,54.2,.55],[25.6,49.6,.8],[26.7,46.9,.5],[52.2,28.6,.6],[66.4,28,.75]];
k.cave('hall',{floor:0,wall:34,shape:[[60,58,38],{line:[[20,66,12],[22,46,12]]},{line:[[92,50,14],[90,74,14]]},{line:[[49.6,90,3.4],[48.6,94.6,2.6],[47,98.4,5]]},{line:[[96,35,3.2],[99.4,31.4,2.8],[103.8,26.4,5.6]]},{line:[[105,22,1.8],[106.2,17.4,1.1]]},{line:[[88,80,6],[97,84,6],[106,89,5]]}],soft:6,
  roof:{neck:4.8,hall:8.6,domes:[[56,60,25,19.5],[47,98.2,5,6.6],[104.6,26.6,5.6,11]],skylights:[{at:[46,67.8],r:3.3,long:1.5},{at:[104.6,23],r:2.1,long:1.6}],columns:[...posts,...piers],
    press:[{line:[[52,24],[62,25],[70,26]],half:3,clear:4.8},{line:[[22,46],[28,38]],half:3,clear:5},{line:[[30,80],[36,84]],half:2.6,clear:4.8},{line:[[95,34.4],[99,31]],half:2,clear:3.6}],teeth:44,pillars:3}});

// The half spiral: in at the west wall, over the north, down by the east along the pans.
k.shelf('entry',[19,68,12],{r:4.6,lip:1.8});
k.trail('gallery',[[12,75,12.6],[19,68,12],[19.6,56,11.4],[24,43,10.4],[33.6,32.6,9.2],[47,26,8],[61,24.4,6.8],[75,27.4,5.6],[84,31.6,4.7],[92,36,3.75],[95.6,39.8,3.05],[96.8,42.8,2.95],[98.2,47.6,1.8],[98.2,53,.9],[97.4,57.6,.4],[96.6,62,.15],[96.2,67,.05],[94.8,71,-.2]],{half:2.1,shoulder:1.5});
k.shelf('north-turn',[60,25,6.9],{r:4.4,lip:1.5}).shelf('west-turn',[25,42.4,10.3],{r:4.4,lip:1.6});
k.trail('steps',[[20,70,12],[25.6,77.4,9],[32.6,82.6,5.6],[39,83,2]],{half:1.8,shoulder:1.4,paved:true});
k.shelf('light-ledge',[41,81.6,1.9],{shape:[{line:[[38.6,82.6,3.6],[43.4,80.4,3.6]]}],lip:1.7});
k.trail('steps-foot',[[44.4,79.6,1.9],[49,75.4,.5],[52,72.6,.1],[55,69,0]],{half:1.7,shoulder:1.8,paved:true});
k.trail('low-way',[[48.4,78,.6],[50.4,84,.1],[49.6,90,-.4],[48.4,94.4,-.8]],{half:1.3,shoulder:1.6}).shelf('low-room',[47,98,-.9],{r:4,lip:1.2});

// What stays dry: the floor under the bell, the ground people came in over, and a room for each of three.
k.shelf('floor',[60,58,0],{shape:[[60,58,10.6],{line:[[60,62,6],[74,65,4.2]]},{line:[[57,64,6],[52,71,3.4]]}],lip:2});
k.shelf('east-floor',[84,67,0],{shape:[{line:[[83.4,67.6,3.4],[89,68.4,4]]}],lip:2});
k.shelf('brother-room',[46.6,72.4,.35],{shape:[{line:[[44.4,74.2,3.4],[47.6,71.4,3.4]]}],lip:1.6});
k.shelf('sister-room',[74.4,72.6,.3],{shape:[[73.8,72,4.4],[78,73.4,2.6]],lip:1.6});
k.shelf('souls-floor',[62,41,.08],{shape:[[62.4,41,5.6],{line:[[61,46,2.4],[60,49,2.6]]}],lip:1.6});
k.shelf('islet',[41,48.6,.14],{shape:[[41.4,48.8,2.1],[39.6,47.4,1.5]],lip:1.6});
k.trail('village-way',[[84,67,0],[92,70,0],[99,75,-1.4],[108,82,-4]],{half:1.8,shoulder:1,outside:true});

// After the sound: past the ford under the pans, up a crack one has to turn sideways in, to where it comes out of the rock.
const up=[[92.4,37.4,3.6],[95.2,34.6,4.3],[96.8,31.6,4.8],[99.4,30.3,5.1],[101.4,28.2,5.5],[102,26,5.5]];
k.trail('spring-way',up,{half:1,shoulder:.8}).shelf('spring-room',[102,25.2,5.5],{shape:[[101.8,25.2,2.5],[103,22.6,1.4]],lip:1});
// And where it goes: over the lip in the south east, beside the people going home. They set their lamps on it.
k.trail('sending-way',[[94.4,71.4,-.25],[95,75,-.62],[94.4,79.4,-.95]],{half:1.3,shoulder:1.2}).shelf('sending-stone',[93.8,80.4,-.95],{r:2.3,lip:1});
k.beck('leaving',[[88.8,82.8,-1.3,1.7,1],[93.4,84.6,-1.3,2.4,1.2],[96.6,86.2,-1.3,1.1,1],[98,87,-2.8,1.7,1],[103,89.4,-2.8,2,1.2],[105,90.6,-2.8,1.1,1],[106.6,91.6,-5,1.6,1]],{depth:.36,flow:.4});

// The lake. Knee deep where it has been laying its floor down, black where the first builders cut their stone.
const lake=footprint([{line:[[34,69,3],[31.6,58,5.4],[37,45,7],[47,37,6]]},{line:[[42,60,4.4],[47,49,4.6]]},{line:[[47,37,6],[60,36,6.4],[74,38,6.4],[78.6,46,4]]},{line:[[73,47,3.6],[75.6,55,3],[78.4,60,1.9],[78.6,66,1.5],[80.4,72,1.6],[80,78,2.6]]},{line:[[87.4,82,1.5],[84,81.2,1.6],[80,79.6,2.6],[70,80.6,4],[60,80.4,4.6],[55,79.4,2.4]]}],2);
const black=footprint([{line:[[32,62,2],[32.6,53,3.4],[36.6,41.6,3.6],[46,34.6,2.4]]},{line:[[74,34.8,1.6],[77,41,2.4]]}],2);
const dry=footprint([[62.4,41,5.8],{line:[[61,46,2.2],[60,49,2.4]]},{line:[[39.4,46.8,1.5],[41.6,49,2.3],[44.2,50,1.2]]},{line:[[42.6,45.4,.8],[41.8,47,1.2]]},{line:[[46.4,72,3.6],[48,71,3.6]]},[73.8,72,4.5],[60,58,10.4],{line:[[60,62,5.6],[74,65,3.6]]},{line:[[57,64,5.6],[52,71,3.2]]},
  [64.6,80.2,1.7],[58.4,82.2,1.3],[70.2,79,1.2],[36.8,60.6,1.7],[52.6,45,1.4],[78,51.6,.9],[56.4,79.4,1]],1.2);
const edge=(x,y)=>Math.max(lake(x,y)+(fbm(x*.3,y*.3,3,191)-.5)*2.2,-dry(x,y)+(fbm(x*.34,y*.34,2,193)-.5)*1.1);
// Each post stands on a foot of its own making.
const foot=(x,y)=>posts.reduce((h,[a,b,r])=>Math.max(h,W-1+(r*1.5+3.6)*(1-smooth(Math.hypot(x-a,y-b)+(fbm(x*.6,y*.6,2,199)-.5)*.8,r*.7,r*1.3+1.3))**1.25),-9);
k.touch((x,y,z,{way})=>{const e=edge(x,y);if(e>2.4||x>87.4&&y>78)return z;
  if(e>0)return e<2&&z<W+.1?lerp(W+.12,Math.max(z,W+.1),smooth(e,0,2)):z>.6?lerp(W+.14,z,smooth(e,0,2.4)):z;
  const d=black(x+(fbm(x*.16,y*.16,2,205)-.5)*7,y+(fbm(x*.16+9,y*.16,2,207)-.5)*5)+(fbm(x*.4,y*.4,2,209)-.5)*2,shelving=.33*smooth(-e,-.1,1.7)+1.4*smooth(-d,-1.6,2.8);
  return W-.02-shelving+(fbm(x*.5,y*.5,2,197)-.5)*.10*smooth(-e,.2,1.2);});
k.touch((x,y,z)=>x>46&&x<78&&y>28&&y<46?Math.max(z,foot(x,y)):z);
const seed=(id,at,shape)=>k.pond(id,{shape,level:W,depth:.5,at});
// The feet of the posts part it in two.
seed('still',[36.6,43],[[36.6,43,3]]);seed('still-east',[77,40.6],[[77,40.6,2]]);

// The pans. Where it comes over a brim it slows at the edges and lays down a rim, always bowed downhill: so each level is
// a gathering of rounds, great and small, and the next lower looks out from under it. x, y, radius of the rounds of a level.
const pans=[
  // The brook from the split in the rock down to them,
  [6.05,[106.1,17.4,1.5],[105.9,18.7,1.5],[105.6,20,1.5]],
  [5.25,[105,22.6,1.6],[104.7,24.6,2.3],[104.7,26.4,1.7],[103.9,28,1.5]],
  [4.55,[102.8,30.2,1.5],[101.6,31.5,1.6],[100.4,32.6,1.5]],
  [3.8,[99.2,33.8,1.5],[98.2,35.2,1.5]],
  [3.05,[97,37.3,1.4],[95.6,39.6,2.3],[93.2,40.9,1.3]],
  [2.5,[90.4,41.6,3.5],[93.9,43.4,1.5],[86.9,40.2,1.6],[88,44.3,1.1]],
  [1.9,[86,44.8,4.4],[91.8,46.6,2.5],[94.3,46.2,1],[81.8,42.4,1.7],[82.2,47.4,1.3]],
  [1.3,[91,50.4,2.9],[81.2,47.6,2.7],[87.2,50,1.7],[79,44.6,1.2],[84.6,50.3,1],[94.2,50.6,1.2]],
  [.72,[85.4,53.2,4.7],[92.2,54.4,1.9],[79.8,51.2,1.8],[90.5,56.4,1.1],[81,55.4,1.4]],
  [.17,[84,58.6,3.7],[89.4,59.4,3],[87.6,62.9,2.3],[93,58.2,1.3],[80.4,57.8,1.1],[91,62.6,1.3]],
  // and what goes on past the feet of whoever has just come in, and down beside the people going home.
  [-.3,[91.2,65.2,1.6],[91.9,67,1.5],[91.8,69,1.55],[91.6,70.8,1.6]],
  [-.95,[91.2,73.2,1.6],[91.4,75.2,1.7],[91.2,77.2,1.5],[90.8,79,1.5]]];
const crest=.09,sunk=.29;
// The ground carries a rim one step wide round every level, tight to the water; the fine one lies over it (pans-rim).
const rankAt=(x,y)=>{const wx=x+(fbm(x*.42,y*.42,2,201)-.5)*1.7,wy=y+(fbm(x*.42+7,y*.42,2,203)-.5)*1.7;return pans.findIndex(([,...rounds])=>rounds.some(([a,b,r])=>Math.hypot(wx-a,wy-b)<r));};
const brim=(x,y,own)=>{for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const q=rankAt(x+i*.8,y+j*.8);if(q<0||q>own)return true;}return false;};
let round=-1;
function panAt(x,y,z,fine){
  const wx=x+(fbm(x*.42,y*.42,2,201)-.5)*1.7+(fine?(fbm(x*1.3,y*1.3,2,211)-.5)*.35:0),wy=y+(fbm(x*.42+7,y*.42,2,203)-.5)*1.7;
  let own=-1,over=9,above=0,best=9,near=0,a=9,b=9;
  for(let i=0;i<pans.length;i++){let d=9,e=9;for(let j=1;j<pans[i].length;j++){const [px,py,r]=pans[i][j],q=Math.hypot(wx-px,wy-py)-r;if(q<d){e=d;d=q;}else if(q<e)e=q;}
    if(d<best){best=d;near=pans[i][0];}
    if(d<0){own=i;a=d;b=e;break;}
    if(d<over){over=d;above=pans[i][0];}}
  const top=fine?crest*(.7+.7*fbm(x*.8,y*.8,2,213)):.004,lobes=fine?(fbm(x*.9,y*.9,2,215)-.5)*.22:0;
  round=own;
  if(own<0)return best>1.9?z:lerp(near+top,z,smooth(best+lobes,.05,1.7));
  const level=pans[own][0],floor=level-sunk*(.75+.5*fbm(x*.3,y*.3,2,217));
  let h=fine?lerp(level+top,floor,smooth(-a,.12,.85)):brim(x,y,own)?level+top:lerp(level,floor,smooth(-a,0,1));
  // Where two rounds of one level meet, a seam no wider than a hand, open here and there.
  if(fine&&b<0)h=Math.max(h,lerp(level+top*.7,floor,smooth((b-a)/2,.04,.42))-.5*smooth(fbm(x*.33,y*.33,2,219),.54,.66));
  return over<1.3?Math.max(h,lerp(above+top,floor,smooth(over+lobes,0,1.15))):h;}
const panEdge=(x,y)=>{let d=9;for(const [,...rounds] of pans)for(const [px,py,r] of rounds)d=Math.min(d,Math.hypot(x-px,y-py)-r);return d;};
k.touch((x,y,z,{way})=>x>74&&y>14&&y<83?lerp(z,panAt(x,y,z),rankAt(x,y)<0?smooth(way,.05,.9):1):z);
// One seed of water at the deepest place of every pan that is wide enough to show.
{const at=(i,j)=>panAt(i*.8,j*.8,99),seen=new Set();let n=0;
  for(const [rank,[level]] of pans.entries())for(let j=18;j<104;j++)for(let i=94;i<138;i++){if(seen.has(i+','+j)||at(i,j)>level-.02||round!==rank)continue;
    const own=[[i,j]],id=i+','+j;seen.add(id);for(const [a,b] of own)for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1]]){const q=(a+u)+','+(b+v);if(!seen.has(q)&&at(a+u,b+v)<level){seen.add(q);own.push([a+u,b+v]);}}
    const [x,y]=own.reduce((p,q)=>at(...q)<at(...p)?q:p);
    if(process.env.PANS)console.log('pan',level,own.length,(x*.8).toFixed(1),(y*.8).toFixed(1));
    if(own.length>4)k.pond('pan-'+n++,{shape:[[x*.8,y*.8,.5]],level,depth:.3,shore:1,at:[x*.8+.05,y*.8+.03]});}}

// The lip the lake goes over.
k.touch((x,y,z)=>y>71&&y<84.5?Math.max(z,lerp(z,W+.06+(fbm(x*.5,y*.5,2,225)-.5)*.06,1-smooth(Math.abs(x-87.4+(y-78)*.1),.85,1.6))):z);
// The crack: rock comes in from both sides to the width of one person and the brook, and turns once, so that the pool is heard first.
const crackWay=footprint([{line:up.slice(1).map(p=>[p[0],p[1],1.05])},{line:pans[0].slice(1).map(([x,y])=>[x,y,.75])},{line:[...pans[2].slice(1),...pans[3].slice(1)].map(([x,y])=>[x,y,1.35])},[104.7,24.8,2.8],[101.9,25,2.8],[103,22.6,1.5]],.6);
k.touch((x,y,z,{way})=>{if(x<92.6||y>39.4||x>111)return z;const d=crackWay(x,y)+(fbm(x*.45,y*.45,2,221)-.5)*.9;if(d<=.1)return z;
  const gate=smooth(x+y*.25,103.2,104.6)*smooth(Math.hypot(x-95.6,y-39.6),2.8,4.4),south=smooth(y-(66-.36*x),-6,-1),rise=lerp(4.6,2.5,south);
  return Math.max(z,lerp(z,lerp(4,5.5,smooth(x,94,102))+rise*smooth(d,.1,1.5)**.7+(ridged(x*.3,y*.3,2,223)-.5)*1.2*smooth(d,.4,1.6),gate));});

// The white wall: it ran down from under the west stair long before anybody built one.
const white=flowstone({line:[[23.6,61.2,1.3],[25.8,60.4,2],[28.4,58.8,2.5],[31.4,57,3]],rise:2.5,lobe:1,spread:.7,seed:14,keep:.4}),veil=[flowstone({line:[[43,23.6,1.6],[44.6,28,2.2],[46.4,34,2.8]],rise:2.4,lobe:1.3,spread:.6,seed:31,keep:.3}),flowstone({line:[[71,21.6,1.6],[72.2,27,2.2],[73.6,33.6,2.8]],rise:2.4,lobe:1.3,spread:.6,seed:37,keep:.3})],low=flowstone({line:[[33.4,75.4,1.6],[36.6,72.4,2.2],[38.8,69,2.6]],rise:2,lobe:1.1,spread:.6,seed:22,keep:.4});
k.field((z,{nx,ny,X,Y,way})=>{for(let q=0;q<z.length;q++){const x=X(q%nx),y=Y((q/nx)|0);if(x>18&&x<44&&y>50&&y<80)z[q]=low(x,y,white(x,y,z[q],{way:way[q]}),{way:way[q]});else if(y>18&&y<40&&x>38&&x<80)for(const f of veil)z[q]=f(x,y,z[q],{way:way[q]});}});

k.ease((x,y,z,{way})=>x>23&&x<37&&y>53&&y<67?.9*smooth(way,.3,1.6):0,3);
// A bowl under the gallery wall that fills by the drop.
k.pond('drip',{shape:[[87.5,30.5,1.1],[88.6,31,.7]],level:4.72,depth:.4,shore:1,at:[87.5,30.5]});

k.calm([91.7,69.6,1.6],[60,58,9],[46.6,72.4,3.6],[86,66,4],[74,72,4],[62.4,41,5],[41.6,49,3],[88,50,8],[93.8,80.4,2]);
k.paint((x,y,q,m)=>{
  if(Math.hypot(x-60,y-58)<7.4+q.noise*1.6)return 'slate-weathered';
  return 'cave-sediment';});

k.work('seat',bell,0,{seat:['act2-bell-seat'],frame:['act2-bell-frame'],'frame-axle':['act2-bell-axle'],'frame-ropes':['act2-bell-ropes'],bell:['act2-mukjong',undefined,{lift:1.15}]},{face:[60,90]});

// The brother's: under the one piece of day, among what a man works with.
k.prop('gift-tools','act2-tools',[44.8,71],{yaw:36}).prop('brother-anvil','act2-anvil',[43.6,74.6],{yaw:-18}).prop('brother-post','act2-prop-post',[48.8,75],{yaw:14}).prop('brother-log','cut-log',[43,71.4],{yaw:100,pad:false});
// The sister's: a table laid for one more.
k.prop('gift-jars','act2-jars',[70.8,74.8],{yaw:-24}).prop('sister-table','act2-set-table',[76.4,71.2],{yaw:-14}).prop('sister-basket','cargo_basket',[74.6,75.6],{pad:false}).prop('sister-hearth','cave-jar',[70.2,72.6],{pad:false});
// Nobody has brought anything for the third.
k.prop('father-lamp','act2-sent-lamp-out',[43.3,49.7],{yaw:50,scale:1.5,pad:false}).prop('father-post','cave-stalagmite',[42.5,45.7],{yaw:40,scale:2.1,pad:false}).prop('father-stub','cave-stalagmite',[39.4,46],{yaw:160,scale:.9,pad:false});
// For all of them.
k.prop('gift-table','act2-offerings',[60,70.4],{face:[60,82]}).prop('gift-plate','act2-old-plate',[50.4,62.4],{face:[60,58]}).prop('signal-post','act2-prop-post',[94,64.4],{yaw:20});
k.prop('gift-isle-a','act2-offerings',[64.6,80],{yaw:14,pad:1}).prop('gift-isle-b','act2-small-buddhas-rough',[58.4,82],{yaw:-10,pad:false}).prop('gift-isle-c','act2-sent-lamp',[70.2,79],{yaw:20,scale:1.5,pad:false}).prop('gift-isle-e','act2-sent-lamp',[52.6,45],{yaw:80,scale:1.3,pad:false});
k.prop('cord-west','act2-knot-loose',[50.4,51],{face:[60,58]}).prop('cord-east','act2-knot-loose',[74.4,61.6],{face:[60,58]}).prop('cord-north','act2-knot-loose',[60,26.6,6.8],{face:[60,58]});
k.prop('lamp-way','act2-lantern-post',[93.4,72.6]).prop('lamp-entry','act2-lantern-post',[21.6,64.6,12]).prop('lamp-north','act2-lantern-post',[56.8,27]).prop('lamp-steps','act2-lantern-post',[37.8,79.4]);
k.lay(k=>{for(const [i,[x,y]] of [[91.6,82.8],[93.2,84.8],[95.6,85.4],[84.6,81],[100.6,88.4],[79.6,76.4],[91.7,67.4],[91.3,75.6],[91.1,77.4],[91.6,71]].entries())k.prop('sent-'+i,i%3===1?'act2-sent-lamp-out':'act2-sent-lamp',[x,y],{yaw:i*73,scale:1.5,pad:false,airborne:true,z:(x<87?W:y<72?-.3:y<78?-.95:x<97?-1.3:-2.8)-.04});});
// Where it begins somebody has been drawing water.
k.prop('spring-dipper','act2-old-plate',[102.9,23.6],{yaw:30,scale:.7,pad:false}).prop('spring-jar','cave-jar',[100.6,24],{pad:false}).prop('spring-post','cave-stalagmite',[107.3,24.6],{yaw:20,scale:2,pad:false}).prop('spring-post-b','cave-stalagmite',[103.3,20.9],{yaw:120,scale:1.3,pad:false});
// Those who built the gallery had their own to look after them, and slept where they could see the water.
k.prop('north-buddhas','act2-small-buddhas-rough',[60.6,22.4],{face:[60,40]}).prop('west-camp','act2-hideaway',[23,39.8],{face:[34,46]});
// Set down where one first sees the water.
k.prop('start-seat','cut-log',[88.8,70],{yaw:14}).prop('start-basket','cargo_basket',[87,70.6],{pad:false}).prop('start-basket-b','cargo_basket',[82.6,70],{yaw:60,pad:false});
// Older than the lamps: stones put one on another at the water's edge, for those whose names nobody here had known either.
for(const [i,[x,y,q]] of [[56.8,84.8,1],[59,86,.7],[61.6,84.7,1.2],[63.4,86.2,.6],[66,85.4,.9],[68.8,84.4,.65],[54.6,84,.6]].entries())k.prop('stones-'+i,'act2-cairn',[x,y],{yaw:i*67,scale:q,pad:.6*q});
k.prop('sending-basket','cargo_basket',[92.4,79.2],{pad:false});

// Somebody has been in, and put back what makes them ring.
k.prop('rack-a','act2-bell-rack-tongued',[46.4,100.2,-.9],{face:[47.6,95],pad:false}).prop('rack-b','act2-bell-rack-tongued',[44.8,98.6,-.9],{face:[48,97.6],pad:false}).prop('rack-lamp','act2-sent-lamp',[48.8,99.4,-.9],{yaw:30,scale:1.3,pad:false});
k.cavern({density:.6,of:{'cave-stalagmite':74,schist:26}}).fungi({density:.4});

k.anchors({start:[85,67.6],brother:[46.8,71.8],sister:[73.8,71.2],father:[41.8,48.8],'old-soul':[62,43.4],mark:[66.6,57.4],'bell-side':[53.6,58.6],out:[97.4,73.4,-1],
  'npc-mansu':[45.6,73],'npc-okbun':[75,72.4],'npc-gilchan':[80.8,68.4],'soul-brother':[48,70],'soul-sister':[72.6,69.2],'soul-father':[40.4,47.6],
  'trace-bowls':[57,71],'trace-candles':[74.2,63.4],exit:'out',skylight:[46,67.8],rack:[47.2,97.6],'trace-spring':[102.8,26.4],'trace-sending':[94,79.6],'trace-stones':[60.4,83.4]});
k.actor('npc-mansu','npc-mansu',{kind:'npc',role:'mansu',look:[48,70]}).actor('npc-okbun','npc-okbun',{kind:'npc',role:'okbun',look:[72.6,69.2]}).actor('npc-gilchan','npc-gilchan',{kind:'npc',role:'gilchan',look:[62,68]});
k.actor('soul-brother','soul-brother',{kind:'npc',role:'soul-brother',look:[45.6,73]}).actor('soul-sister','soul-sister',{kind:'npc',role:'soul-sister',look:[75,72.4]}).actor('soul-father','soul-father',{kind:'npc',role:'soul-father',look:[56,60]});
[[57.4,42.2],[60.2,40.4],[63.6,40.8],[66.4,42.6],[61.8,38.6]].forEach((at,i)=>k.anchor('cave-resident-old-'+(i+1),at).actor('cave-resident-old-'+(i+1),at,{kind:'npc',role:'old-'+(i+1),look:[62,50]}));
k.rest([14,110,8],{name:'벽 뒤의 통로',size:6,practice:false});
k.walk('start','sister','brother','father','old-soul','mark').walk('mark','start','out').walk('father','bell-side').walk('start','rack').walk('start','trace-spring').walk('out','trace-sending');
k.walk('mark','trace-stones');
k.body(crust('pans-rim',(x,y)=>panAt(x,y,k.ground(x,y),true),k.ground,{box:[75.2,15.2,109.2,82.4],material:'limestone-dry',
  where:(x,y)=>Math.min(1-smooth(panEdge(x,y),.2,1.7),smooth(k.land.sample(k.land.way,x,y),.7,1.7))}));
await k.build();
