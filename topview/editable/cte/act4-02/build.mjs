// 32장 · 빈 포구. Noon, wind, white light and nobody. Black rock ran down here once and the sea has been taking it back;
// people put a village into what was left. A spring under the shrine falls past the houses and out between the boats; the
// tide comes up a cut to meet the other spring, under its old tree. No lane is straight, because no rock was moved that
// could be walked round. On the seaward side one goes with the low tide: pools, lamp tower, reef, and the cleft that sounds.
import {chapter,form} from '../act2-kit/kit.mjs';
import {enclosure} from '../landform/places.mjs';
const {smooth,lerp,fbm,nearest,curve}=form;
const wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})}),keep=(anchor,radius)=>({mission:'defend',anchor,radius});
const k=chapter({stage:32,title:'빈 포구',size:[164,128],play:[8,10,156,118],campaign:{behaviors:{
  'mole-drowned':wait(13,'hunt','mole'),'mole-drowned-b':wait(13,'hunt','mole'),'mole-crow':wait(17,'hunt','mole'),'mole-human':keep('mole-mid',15),'mole-shade':keep('mole-foot',15),
  'quay-human':wait(14,'hunt','quay'),'quay-human-b':keep('quay',17),'quay-hound':wait(15,'hunt','quay'),'quay-ghost':keep('quay-east',14),'quay-crow':wait(17,'hunt','quay'),
  'yard-guard':keep('yard',14),'yard-human':keep('yard',13),'yard-shade':keep('lane',14),'yard-ghost':keep('yard',14),'slip-human':wait(11),'slip-drowned':wait(11),'slip-lantern':wait(12)}}});

// ---------------------------------------------------------------- the land
k.sea({levels:{mid:0},start:'mid',open:[48,100]});
k.mass([[0,0,15],[40,0,20],[82,0,22],[124,0,19],[164,0,16],[0,30,11],[146,14,15],[150,26,13.6],[164,22,10],[160,40,-2.6],[164,32,-1.6],[0,60,6.4],[30,60,2.6],[134,60,-1.6],[164,58,-3.2],[0,82,3],[0,98,1],[164,84,-3.4],[74,74,-2.5],[50,74,-2.3],[112,74,-2.7],[0,116,-2],[40,102,-2.4],[40,116,-3],[90,110,-3.6],[140,110,-3.4],[0,128,-3.6],[80,128,-4],[164,128,-4]]);
k.grain({relief:1.1,swell:.9,rib:.5,bed:.3});
// The mole, and the quay that is no longer one quay: two pieces with the cut between them.
k.shelf('mole',[134,92,1.6],{shape:[{line:[[137,92,3.6],[124,94,3.6],[112,95,3.2],[98,93.8,3.8],[84,94.6,3.2],[68,92.4,3.5],[56,91,3.2],[36,84,3.6]]}],lip:2.4,exact:true});
k.shelf('west',[24,72,1.8],{shape:[{line:[[33,81.6,3.4],[26,73,3.4],[26,63,3.6]]}],lip:4});
k.shelf('quay',[70,57,1.7],{shape:[{line:[[33,59.4,3.4],[46,58.8,3.8],[55,59.4,3],[64,57,4.2],[72,58.6,3.8],[79,58.8,3.2]]}],lip:1.9,exact:true});
k.shelf('quay-e',[100,57,1.6],{shape:[{line:[[93.6,58,3],[101,57.8,3.5],[108.6,57.6,2.8]]}],lip:2,exact:true});
// Levels of the village. Each holds one house or two, and no two are of one height.
k.shelf('yard',[66,41.6,3.3],{shape:[{line:[[57.4,38.6,5],[66,38,7.6],[74.6,38,6.4]]},{line:[[60,43,4],[72,43.4,3.4]]}],lip:2.6}).shelf('alley',[60,29.2,3.3],{shape:[{line:[[56,30,1.6],[60,29.4,1.7],[67.4,28.8,1.7],[75,29.6,1.5]]}],lip:1.6,exact:true});
k.shelf('terrace',[36,37,6],{shape:[{line:[[33.4,33.6,5.4],[39.4,32.8,5]]},[34.4,39.6,3.4]],lip:3}).shelf('west-2',[22.6,31,7.6],{shape:[{line:[[22.4,31.4,3.6],[24.6,29.8,4]]}],lip:2.6}).shelf('west-3',[12.8,30.2,8.9],{r:3.4,lip:2.6});
k.shelf('upper',[94,31,7],{shape:[{line:[[90.8,34,3],[95.4,27.8,5]]}],lip:3}).shelf('upper-2',[105,29.4,8.4],{shape:[{line:[[103.4,27.6,4],[107,31,2.8]]}],lip:3}).shelf('low-house',[111.8,39.8,5],{r:5.4,lip:2.2,exact:true}).shelf('brow',[122,24,11.6],{r:5.4,lip:5});
k.shelf('pad-q',[58.8,51,2.6],{r:4.1,lip:1.7,exact:true}).shelf('pad-j',[34.8,49.7,3.1],{r:4.7,lip:1.8,exact:true}).shelf('pad-m',[114,47.6,2.3],{r:4.4,lip:2,exact:true}).shelf('pad-d',[106,26.4,8.4],{r:4.4,lip:2.4,exact:true});
k.shelf('slip',[127,50,1.2],{shape:[{line:[[122,49,5],[129.6,44,6.2],[131,51,5]]}],lip:2.6,exact:true});
// The headland, the sacred knoll over the roofs, the rock under the mole, the beach where boats are laid up.
k.shelf('head',[146,24,13],{r:4.4,lip:5}).shelf('shrine',[58,14.6,15],{shape:[{line:[[48.6,16,3.4],[54,15,4],[62,14,4.6]]}],lip:4}).shelf('pools',[98,103.4,.62],{shape:[{line:[[88,103,2.6],[98,104,3.6],[108,103,2.6]]}],lip:3}).shelf('beach',[13,82,1.2],{shape:[{line:[[12,76,3],[13.4,90,4]]}],lip:5}).shelf('plot',[78,24.4,8.4],{half:[7,3.6],lip:3}).shelf('perch',[8.6,37,10.8],{r:2.6,lip:4});
k.shelf('grave',[29.6,17,12.4],{half:[5,3.8],lip:3}).shelf('birds',[66,24.8,8],{shape:[{line:[[58,24.6,1.1],[66,25,1.1],[74,25.6,1.1]]}],lip:1.6,exact:true}).shelf('spring-floor',[80.2,47.3,.88],{r:1.6,lip:1.2,exact:true}).shelf('tree',[86.4,43,2.7],{r:2.5,lip:1.5,exact:true}).shelf('wash',[51.4,47,2.15],{r:1.8,lip:1.2,exact:true}).shelf('bower',[89,14,13.4],{exact:true,shape:[{line:[[84.6,12.4,7],[94.4,12.2,7.6]]}],lip:3.4}).shelf('skerry',[70.6,111.6,1.5],{r:4.4,lip:2}).shelf('cove',[149.6,49.4,.95],{shape:[{line:[[146,47.6,2.6],[150,49.6,3.8]]}],lip:3}).shelf('salt',[15.4,66,3],{r:4.5,lip:3}).shelf('mill',[9.6,58,5.4],{r:4,lip:4});
k.shelf('watch',[131,33.4,6.6],{shape:[{line:[[128,34.4,1.9],[133.8,33.2,2.4]]}],lip:1.6,exact:true}).shelf('notch',[154.4,39.6,.8],{shape:[{line:[[154.2,43.4,1.5],[154.4,37.6,1.6]]}],lip:1.6}).shelf('sill',[19.4,111.4,.9],{shape:[{line:[[16.4,111.6,1.8],[22.4,111.2,1.8]]}],lip:2});

// ---------------------------------------------------------------- the ways
k.trail('main',[[64,57.6,1.7],[66.6,53.6,2.1],[64.4,50,2.9],[65.8,45.4,3.3]],{half:1.7,shoulder:1.6,paved:true});
k.trail('west-way',[[36,84,1.6],[28.4,75,1.8],[26.4,65,1.8],[31,60.4,1.7],[36,59,1.7]],{half:1.9,paved:true}).trail('beck-lane',[[37,57.4,1.7],[38.6,53,2.4],[41,48,4],[40.4,43.8,5.5],[38,40.4,6]],{half:1.3,shoulder:1.4,paved:true});
k.trail('house-lane',[[53.4,41.6,3.3],[57,42.4,3.3]],{half:1.6}).trail('house-lane-b',[[44.4,39.8,5.5],[41.4,38.4,6]],{half:1.5}).trail('spring-stair',[[73.6,45.4,3.3],[76.8,46.4,2.3],[80,47.6,.86]],{half:1.15,shoulder:.9,paved:true}).trail('spring-foot',[[80.8,48.6,.88],[82,52,1.3],[81.2,56.6,1.7]],{half:1.05,shoulder:.8,paved:true});
k.trail('east-lane',[[76,41.6,3.3],[81,40,3.7],[85.4,36.6,5.6],[89.6,35.2,7]],{half:1.6,shoulder:1.8,paved:true}).trail('brow-lane',[[96.8,34.4,7],[101.4,34.4,7.6],[106,32.2,8.4],[112.6,30.4,9.4],[119,26,11.4]],{half:1.4,shoulder:1.8}).trail('back-lane',[[96,34.6,7],[101,38.6,6],[104.6,43.4,4],[103,48.4,2.6],[103.6,53.6,1.6]],{half:1.3,shoulder:1.6,paved:true}).trail('low-way',[[104.4,42.6,4.2],[108,41.4,4.8]],{half:1.1});
k.trail('wash-way',[[54.8,44,3.3],[52.8,45.6,2.7],[51.4,47,2.15]],{half:1,shoulder:1}).trail('slip-way',[[107,57.4,1.6],[113,55.4,1.6],[117.4,53,1.4],[121,50,1.2]],{half:1.7}).trail('inlet-ramp',[[92.4,56.6,1.6],[91.8,55,1.75],[89.7,53.1,.73],[87.6,51.2,-.28]],{half:1.1,shoulder:.9});
k.trail('leave',[[30.6,39.4,6],[25,43.4,6.3],[19.6,44.6,6.6],[14,50,6.8]],{half:1.7,paved:true}).trail('leave-low',[[25.4,62,1.8],[21.4,57.6,3.6],[17,52,6.3]],{half:1.5}).trail('p-way',[[20.4,55.4,4.7],[22.6,53.6,4.7]],{half:1.1});
k.trail('west-up',[[31,38.4,6],[27.4,37.6,6.6],[24.4,36.4,7.3],[22,34.8,7.6],[18.8,33.6,7.8],[15.2,32,8.9],[14.6,35.4,9.3],[11.8,38.4,10.2],[9.6,37.4,10.8]],{half:1.15,shoulder:1.4}).trail('field-way',[[13.6,27.4,9],[16.6,23.6,11.2],[21,20.4,12],[25,20.6,12.4],[29.8,20.4,12.4]],{half:1.1,shoulder:1.4}).trail('perch-way',[[14,47,7.2],[10.6,42.4,9.2],[9.2,39.4,10.7]],{half:1.1,shoulder:1.6});
k.trail('pass-way',[[17.4,22.4,11.5],[14.4,19.4,12.6],[11.4,14.6,13.8]],{half:1,shoulder:1.4}).trail('ne-way',[[148.4,21.4,13],[151.6,17.6,13.6],[152.6,15,14]],{half:1,shoulder:1.4});
k.trail('fall-way',[[55,29.6,3.3],[53,27.4,4],[52,25.6,4.9]],{half:1,shoulder:1}).trail('fall-ford',[[52,25.6,4.9],[48,25.8,4.9],[44.4,26.4,6]],{half:1.05,shoulder:1.1});
k.trail('head-way',[[126.4,24.4,11.7],[134,22.6,12.6],[141,23.6,13]],{half:1.2,shoulder:2}).trail('head-down',[[148,27.6,12.8],[148.4,33,8.6],[145.6,38,4.6],[140,42,1.7],[134.6,45.6,1.2]],{half:1.2,shoulder:1.6});
k.trail('watch-up',[[118.4,45,1.5],[119,40.6,3.5],[122,36.4,5.6],[126.6,34.8,6.6]],{half:1,shoulder:1}).trail('watch-on',[[135,32.4,6.7],[138.6,31.6,8.2],[140.6,28.6,9.9],[138.8,25.6,11.4],[137,23.4,12.7]],{half:1,shoulder:1});
k.trail('shrine-way',[[41.6,29.6,6],[42.8,24.4,6.6],[37,22.4,8.8],[32,21.4,11.4],[31,19.8,12.3]],{half:1.2,shoulder:1.8}).trail('shrine-plot',[[64.6,16.4,14.8],[73,16.6,12.6],[80,18.6,10.6],[79.6,23,8.6]],{half:1.1,shoulder:1.6}).trail('plot-lane',[[84,27,8.2],[88.4,31.4,7]],{half:1.1,shoulder:1.4}).trail('grave-way',[[33.4,18.8,12.3],[38,19.4,12.2],[42.4,19.8,12.4],[45.4,17.8,13.5],[48.6,16.4,14.9]],{half:1.1,shoulder:1.4});
k.trail('bower-way',[[71.6,15,13.1],[75.6,12.4,13.3],[80,13.6,13.4]],{half:1.05,shoulder:1.2}).trail('bower-down',[[99,13.8,13.4],[102.8,16,12.2],[107,18.6,11],[110.4,22.4,9.2],[110,27,8.6]],{half:1.05,shoulder:1.2});
k.trail('pool-steps',[[99.6,96,1.6],[99.4,99.8,.9],[99,102,.62]],{half:1.2,shoulder:.8}).trail('beach-way',[[22,76.4,1.8],[17,79,1.3]],{half:1.4}).trail('mole-crest',[[93,97,1.6],[87,97.2,2.9],[76,97.3,3.1],[66,95.9,2.9],[60.6,94.6,1.6]],{half:.95,shoulder:.8});
k.trail('weir-way',[[91,104.4,.6],[86,107.4,.42],[80,108.8,.5],[75,110.4,1.2]],{half:1.15,shoulder:1.3}).trail('cove-way',[[140.4,43,1.6],[143.4,45.6,1.2],[146,47.4,.95]],{half:1.2,shoulder:1.2}).trail('notch-way',[[152,48,.95],[154,45.6,.6],[154.2,43,.8]],{half:1.05,shoulder:1.1}).trail('salt-way',[[24,71,1.8],[20,69.6,2.4],[17,68.4,3]],{half:1.3}).trail('mill-way',[[17,55.6,5.6],[13,57,5.4]],{half:1.3});
// With the low tide: from the tower along the back of the reef to the black head, through it, and out on the beach.
k.trail('reef-way',[[66.8,112.4,1.3],[61,111.4,.36],[54,108.8,.42],[46.6,108.4,-.12],[41,110,.4],[34,111.6,.46],[28,110.4,-.14],[23,111,.8]],{half:1.15,shoulder:1.5});
k.trail('cleft',[[17.4,110.6,.9],[18.6,107,.55],[16.6,103.4,.5],[18,99.4,.7],[16,95.6,1],[14,92,1.2]],{half:.95,shoulder:.55}).trail('flow-top',[[10.4,91.4,1.3],[8.8,95.6,3],[10.4,100,4.9]],{half:1.05,shoulder:1.3}).trail('reed-way',[[37.4,86,1.6],[34,87.2,1.2]],{half:1.2}).trail('reed-out',[[20.8,88.6,1.1],[17.4,87.6,1.2]],{half:1.2});
k.bridge('reed-bridge',[33.2,87.3,1.2],[21.2,88.6,1.1],{style:'seop'}).bridge('cut-bridge',[81.6,58.6,1.72],[91.2,57.6,1.66],{style:'granite'}).bridge('beck-bridge',[53,41.4,3.36],[45,40,5.5],{style:'timber'}).bridge('beck-slab',[36.6,58.8,1.72],[46.4,58.4,1.72],{style:'cave-slab'});

// ---------------------------------------------------------------- what rock and water did
// Black rock behind the beach, five metres thick, sheer to the sea.
k.form((x,y,z,c)=>{const e=flow(x,y);return e>2?z:lerp(z,Math.max(z,4.9+.05*(103-y)+(fbm(x*.2,y*.2,2,71)-.5)*1.1),1-smooth(e,-.6,.9));});
const flowEdge=form.footprint([{line:[[9.4,102,5.4],[16,102.6,5.6],[24,103,5]]}],3);function flow(x,y){return flowEdge(x,y)+(fbm(x*.21,y*.21,2,73)-.5)*2.2;}
{const run=[[34,103.4],[44,102.6],[60,104],[74,104.2],[84,102.6],[91,99.6]],pts=curve(run,1);k.form((x,y,z)=>{const d=nearest(pts,x,y).d;return d>4?z:lerp(z,-2,1-smooth(d,1,3.4));});}
k.erode({where:(x,y)=>(1-smooth(y,60,70))*(1-smooth(x,130,142)),deep:3.4,force:1.2,spread:.8,least:5,beds:{thick:2.3,hard:.12,soft:1,dip:[.03,-.04],fold:3}});
const rockAt=(x,y)=>smooth(Math.min(Math.hypot(x-70,y-34)-9,Math.hypot(x-64.5,y-28)-3),0,2);
for(const o of [{at:[51.6,53],r:[4.4,3.2],yaw:20,rise:3.1},{at:[84.6,31.4],r:[3.4,4.6],yaw:12,rise:3.4},{at:[96.6,39.6],r:[3,1.8],yaw:28,rise:1.8},{at:[70,48],r:[3.2,2.2],yaw:-18,rise:2},{at:[46.6,31.6],r:[3,4.6],yaw:-6,rise:1.6},{at:[28.6,45.8],r:[4.6,2.6],yaw:-16,rise:2.2},
  {at:[118,33.6],r:[4,2.8],yaw:-24,rise:3},{at:[66,20.8],r:[8,3],yaw:4,rise:3},{at:[145.4,94],r:[5,3.6],yaw:14,rise:2.8},{at:[9,11],r:[6,3.6],yaw:-10,rise:3},{at:[153,10.6],r:[7,4],yaw:8,rise:3},{at:[128.4,98.6],r:[4.4,2.4],yaw:-8,rise:1.8},{at:[72,99.6],r:[5,2],yaw:4,rise:1.2},{at:[20,24.8],r:[5.4,3],yaw:-14,rise:2.6}])
  k.dome({sheets:3,lift:.9,flat:.2,cracks:.8,keep:.25,...o,where:rockAt});
// The spring that runs from under the shrine. It is why the shrine is there.
k.beck('beck',[[51,19.6,11,.6,1.4,.3],[50.9,21,11,.6,1.4,.3],[50.6,22.9,4.6,1.6,2.2,.38],[50,26.6,4.6,1.3,2,.34],[49.6,28.6,2.95,1.1,2,.34],[49.2,33,2.95,1.2,2,.34],[49,35.2,2.4,1.2,2,.34],[49,41.6,2.4,1.2,2,.34],[48.2,44,1.8,1.9,2.2,.36],[47,48.2,1.8,1.9,2.2,.36],[45.4,50.6,1.1,1.1,2,.34],[43.4,54.4,1.1,1.1,2,.34],[42,56.6,.5,1.1,1.8,.34],[41.2,60.4,.5,1.2,1.8,.34],[41,64.4,-.5,1.8,2.4,.4]],{flow:.3});
{const pool=form.footprint([{line:[[50,75,8.4],[74,75.4,9.4],[98,76,9.4],[120,74,9]]}],3);k.touch((x,y,z,c)=>{const d=pool(x,y);return d<0?Math.min(z,lerp(.3,-2.4,smooth(-d,0,5.5))):z;});}
k.touch((x,y,z,c)=>{const d=Math.hypot((x-64.8)/1.5,y-62.8)+(fbm(x*.5,y*.5,2,87)-.5)*1.2;return d<2.4?Math.max(z,lerp(3.1,z,smooth(d,.5,2.4))+(d<1.8?.35*(fbm(x*.9,y*.9,2,88)-.5):0)):z;});
// The west bank of the ford: a ramp out of the beck, not a step.
k.touch((x,y,z,c)=>{const t=(48-x)/3.6,o=Math.abs(y-26.2);return t>0&&t<1&&o<2?Math.max(z,lerp(lerp(4.65,6,t),z,smooth(o,1.1,2))):z;});
k.pond('spring',{at:[82.6,46.6],shape:[[82.6,46.6,1.3]],level:.62,depth:.36,shore:.8});
// The cut the tide comes up; where waves went over the mole one winter; the reedy slough behind the beach.
{const cut=curve([[86.6,68,3.6],[86.4,62,2.5],[86.6,57,2.2],[87,52,1.9],[86.4,50,1.4],[85.8,49.4,1]],.7),slough=curve([[21,102.4,2],[27.6,96,3],[27,88,2.8],[28.4,82.4,1.4]],.8);
  k.touch((x,y,z,c)=>{
    const q=nearest(cut,x,y),half=q.row[2]+(fbm(x*.5,y*.5,2,81)-.5)*.5;
    if(q.d<half+1.2)z=Math.min(z,lerp(y>62?-1.2:-.34,Math.max(z,1),smooth(q.d,half,half+1.1)));
    const s=nearest(slough,x,y),w=s.row[2]+(fbm(x*.3,y*.3,2,83)-.5)*1.6;
    if(s.d<w+2.4&&c.way>.2)z=Math.min(z,lerp(-.36,Math.max(z,.9),smooth(s.d,w,w+2.4)));
    const b=Math.abs(x-118.6-(y-94)*.16+(fbm(y*.3,2,2,85)-.5)*1.4);
    if(y>86&&y<102&&b<4.6)z=Math.min(z,lerp(-.24,Math.max(z,.6),smooth(b,1,4.4)));
    const p=Math.hypot(x-82.6,y-46.6);if(p>1.5&&p<3.1)z=Math.max(z,.82);
    return z;});}
// The ramp boats were hauled up, out of the tidal cut.
k.touch((x,y,z,c)=>{const ax=91.8,ay=55,dx=-4.2,dy=-3.8,L=dx*dx+dy*dy,t=((x-ax)*dx+(y-ay)*dy)/L,o=Math.abs((x-ax)*dy-(y-ay)*dx)/Math.sqrt(L);return t>0&&t<1&&o<1.3?lerp(lerp(1.75,-.28,t),z,smooth(o,.8,1.3)):z;});
const moleLine=curve([[146,95],[137,92],[124,94],[112,95],[98,93.8],[84,94.2],[68,92.4],[56,91],[36,84],[28,76]],1);
k.paint((x,y,q,m)=>{
  if(Math.hypot((x-64.8)/1.5,y-62.8)<2.3||k.bare(x,y)>.42&&q.way>.1||flow(x,y)<.8&&q.way>.3&&fbm(x*.25,y*.25,2,31)>.43)return 'rock';
  if(y>79&&y<101&&x>33&&x<146&&q.z>1.1&&q.way<1.5){const d=nearest(moleLine,x,y),n=(fbm(x*.3,y*.3,3,9)-.5)*2;return d.d+n<1.15?'dirt':d.d+n*1.6>2.7?'rock':'grass';}
  if(q.z<1.05&&q.slope<30)return y>99&&q.way>0?'rock':'dirt';
  if(q.slope<24&&q.way<.6&&q.core>90)return 'path';
  if(y>53&&y<63&&x>33&&x<110&&q.slope<20)return fbm(x*.17,y*.25,3,5)>.40?'path':'dirt';
  return q.slope<24&&q.way<.6?(fbm(x*.23,y*.23,3,15)>.5?'path':'dirt'):m==='rock'&&q.slope<34?'grass':m;});

k.cliffs('head-rock',{levels:[2.2,6.6,10.6],bed:.86,joint:3.4,bold:1.5,crown:1,talus:.8,gaps:[[148.4,33,4],[145.6,38,4],[140,42,4]],where:(x,y)=>x>132&&y<43&&!(x>151&&y>35),needles:[
  {at:[159.6,47],r:3,top:6.4,long:1.4,yaw:30},{at:[156.6,54],r:2,top:3.2,long:1.5,yaw:10},{at:[161,54],r:1.7,top:1.6,long:1.6},{at:[160,36],r:2.4,top:5.2,long:1.3,yaw:-30}]});
k.reefs('ribs',{strike:12,gap:3.4,size:[.5,.9],where:(x,y)=>y>99&&y<114&&x>27&&x<138||x>134&&y>44&&y<66});
// The posts of the black head stand along its edges; people walk between them.
k.columns('posts',{box:[2,94,32,112],size:1.35,step:.8,broken:.6,tilt:[.02,.03],top:(x,y)=>5.9+.06*(103-y)+(fbm(x*.13,y*.13,2,91)-.5)*1.6,where:(x,y)=>{const e=flow(x,y);return y>96&&e>-2.2&&e<1.7||Math.abs(x-17.6)<3&&e<1.6?1:0;},limit:210});
k.arch('lintel',{line:[[14,104.4,5.8,1],[17,104.5,5.7,.9],[20.6,104.8,5.9,1.1]],floor:.5,opening:4,from:.1,to:.9,rough:.4});
k.shelter('watch-brow',{line:[[128.2,30.6],[131.6,29.8],[135.2,28.8]],out:4.4,back:2.6,clear:3.2,rise:1.2,thick:2.9,floor:()=>6.6});
k.shelter('notch-brow',{line:[[151.4,44.4],[151.2,40],[151.4,35.4]],out:4.4,back:1.3,clear:3,rise:1.1,thick:2.2,floor:()=>.8});
k.corestones('boulders',{rows:[[115.4,96.8,1.3,{long:1.4}],[121.8,97.4,1.5],[117,100.4,1.7],[120.6,101.2,1.1],[122.6,91.2,.9],[114.6,91,1],[126.4,90.4,1.3,{long:1.6}],[88.6,91.6,.9],[64,94.6,1.2,{long:1.5}],[62,89.2,.8],[43,83.4,1.1],[10,12.6,1.9,{long:1.4,split:.14}],[13.6,14.6,1.1],[6.6,17.4,1.4],[152,13.6,2,{long:1.5}],[155.6,15.6,1.2],[149.4,10.6,1.3],[55.6,54.4,1],[79.6,60.4,.9],[71.6,62.4,.8],[91.8,63.4,1.1],[112.4,60,1],[111.6,62.6,1.6,{long:1.3}],[115.2,58.6,1.2],[117.6,60.4,1.5],[120,57.8,.9],[9.6,96.4,.9],[12.4,95,.8],[24.6,97.4,1.3],[27.8,107,1.5],[37.6,107.6,1.3],[51,111.2,1.4],[58,113.6,1.2],[88.4,49.2,.9],[84,51,.8],[54.4,24.8,1.1],[47.4,23,1.2],[151.6,52.4,1]]});

// ---------------------------------------------------------------- the harbour
{const row=(id,line,face,open=()=>false)=>{const pts=curve(line,.2);let m=0,n=0;for(let i=1;i<pts.length;i++){m+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);if(m<4.02)continue;m=0;const a=pts[Math.max(0,i-9)],b=pts[Math.min(pts.length-1,i+9)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy);const [x,y]=pts[i];if(open(x,y))continue;k.work(id+'-'+n,[+x.toFixed(2),+y.toFixed(2)],id.startsWith('quay')?1.62:1.5,{stone:[n%2?'act4-seawall-b':'act4-seawall']},{part:'seawall',face:[x-dy/l*face*9,y+dx/l*face*9],floor:true,calm:.01});n++;}};
  const breach=x=>Math.abs(x-118.6)<6;
  row('mole-in',[[132,88],[112,90.8],[97.6,89.4],[84,90.4],[68,88.2],[57,86.8],[41,80.2]],1,breach);row('mole-out',[[132,96.6],[112,99.2],[98,98.6],[86,98.8],[56,95.2]],-1,x=>breach(x)||x>96.4&&x<103);
  row('quay-f',[[36,63.4],[46,63.4],[55,63],[64,62],[72,63.2],[80,62.8]],-1,x=>x>37.6&&x<44.6||x>62&&x<67);row('quay-g',[[92.4,62],[101,62],[108,61.4]],-1);}
// The old crossing: two wharves that no longer meet.
for(const [i,y] of [87.8,81.4].entries())k.work('pier-s'+i,[74,y],1.55,{deck:[i?'act4-wharf-end':'act4-wharf']},{face:[74,40],floor:true,part:'seawall'});
for(const [i,y] of [66,72.4].entries())k.work('pier-n'+i,[74,y],1.62,{deck:[i?'act4-wharf-end':'act4-wharf']},{face:[74,120],floor:true,part:'seawall'});
for(const [i,y] of [65.4,71.8].entries())k.work('pier-e'+i,[100.6-i*.9,y],1.6,{deck:[i?'act4-wharf-end':'act4-wharf']},{face:[92,120],floor:true,part:'seawall'});
for(const [id,a,x,y,to] of [['boat-a','act4-fisher',69,78,[62,60]],['boat-b','act4-fisher',104.6,70,[108,50]],['boat-c','act4-fisher',51,68.4,[74,72]],['boat-d','act4-fisher-sail',86,79,[60,82]],['boat-e','act4-fisher',116,82,[100,76]]])k.work(id,[x,y],.05,{hull:[a]},{part:id,face:to,stand:true});
k.work('seat-steps-a',[57.4,65.4],.2,{deck:['act4-step-a']},{part:'seat-a',face:[57,40],stand:true});

// ---------------------------------------------------------------- the houses
// Three poles across the gap: nobody home. Poles down: somebody is, or means to be back by dark.
// Under every yard its own floor, a step wider than the wall.
const lot=(id,points,[x,y,w=2.7],poles='land-three-poles',to=[x,y+9],z)=>{const cx=points.reduce((s,p)=>s+p[0],0)/points.length,cy=points.reduce((s,p)=>s+p[1],0)/points.length;
  k.shelf(id+'-floor',[+cx.toFixed(1),+cy.toFixed(1),z],{shape:[{polygon:points.map(([a,b])=>{const l=Math.hypot(a-cx,b-cy);return [a+(a-cx)/l*2.1,b+(b-cy)/l*2.1];})}],lip:1.7,exact:true});enclosure(k,id,points,{open:[[x,y,w]]});if(poles)k.work(id+'-poles',[x,y],0,{poles:[poles]},{face:to,floor:true,part:id});};
lot('lot-home',[[64.8,30.8],[74.6,31],[75.6,36.2],[74.2,40.4],[66,40.6],[64.2,36.6]],[70,40.6,3.4],null,undefined,3.3);
lot('lot-a',[[52.8,33],[57.4,30.6],[62,32.4],[62,39],[56,40.4],[52.8,38]],[54.6,39.4,2.6],'land-three-poles',[50,46],3.3);
lot('lot-b',[[32,27.8],[39.4,27],[41.8,30.4],[40.6,35.8],[34.4,36.8],[31.4,33]],[38.4,36.5],'land-three-poles-down',undefined,6);
lot('lot-g',[[20,28.6],[25,26.4],[27.6,29.6],[26.6,33],[21.4,33.2]],[24.4,33.2,2.6],undefined,undefined,7.6);
lot('lot-n',[[9.8,29],[11.6,27.2],[14.9,28],[15.1,31.4],[12.8,33]],[14.2,32.3,2.8],undefined,undefined,8.9);
lot('lot-c',[[88.4,26.6],[93.6,22.2],[98.4,24.2],[98.2,30.6],[91.8,32.4]],[92.2,31.6,2.8],'land-three-poles',[86,38],7);
lot('lot-l',[[70.2,50.6],[75.2,49.8],[78.4,51.8],[77.8,55.6],[71.6,55.8]],[77.4,55.2,2.6],'land-three-poles',[84,62],2.3);
lot('lot-e',[[90.8,45.8],[95.4,42.6],[102,45.2],[100.8,51],[92.2,51.6]],[92.2,50.6,2.6],'land-three-poles',[84,54],2.7);
lot('lot-p',[[20.8,49.2],[25.6,46.8],[28.8,50],[27.2,54.8],[22.8,55.2]],[22.4,54.2,2.4],'land-three-poles',[18,60],4.7);
const house=(id,asset,at,face,scale=1,more={})=>k.prop(id,'act4-port-'+asset,at,{face,scale,...more});
house('home','house',[70,33.6],[70,60]);
house('house-a','house-dark',[56.8,35],[52,56]);house('house-b','house-b-dark',[36.2,30.8],[41,56],.96);house('house-c','house-dark',[94.3,27.5],[84,45],1.04,{tint:0xe2cf9f});house('house-d','ruin',[106,26.4],[99,50]);house('house-e','house-b-dark',[97.2,47.7],[84,61],.92);
house('house-g','house-dark',[23,29.6],[31,50],.9,{tint:0xe6d3a2});house('house-h','house-b-dark',[112.2,39.4],[101,60],.7,{tint:0xcdbf98});house('house-j','ruin',[34.8,49],[42,60],.8);house('house-k','house-dark',[79.2,34.8],[70,50],.74,{tint:0x9fa88c});house('house-l','house-dark',[73.8,52.6],[85,63],.86,{tint:0xd6c497});house('house-n','house-dark',[12.4,29.8],[17,46],.7,{tint:0x8f9a80});
house('house-q','ruin',[58.8,51],[68,64],.84);house('house-m','house-dark',[114,48],[106,64],.66,{tint:0xb9b48e});house('house-p','house-b-dark',[25,50.6],[18,66],.78);
k.prop('boathouse','act4-boathouse',[129.6,42.8],{face:[127,64]}).prop('new-hull','act4-bones',[127.6,52.4],{face:[128,80]}).prop('tools','act2-tools',[122.4,47.4],{yaw:40});
k.prop('hut-quay','land-straw-hut',[34.8,56],{face:[44,62],scale:.9});

// Walls against the wind. They go round the rock, and stop where the wind did it for them.
k.wall('wind-1',[[55,45.6],[58.4,46.6],[62,46.2]]).wall('wind-2',[[54.6,56],[56.8,54.6],[61.6,54.6]]).wall('wind-3',[[42.6,51],[43.8,46],[43,42.6]]).wall('wind-4',[[35.6,45.6],[37.2,42.6],[33.6,42.8],[28,43]]).wall('wind-5',[[101.6,43.6],[100,40.6],[96.8,38.2]]).wall('wind-6',[[106.4,46.4],[107,51],[110,53.6]]).wall('wind-7',[[82,37],[79.4,38.2],[76.8,38]]);
k.wall('net-1',[[104.8,59.6],[108,60],[111.6,57.8]],{style:'fieldstone'}).wall('net-2',[[94.4,55.2],[97.6,54.4],[101,54.8]],{style:'fieldstone'}).wall('terr-1',[[16.4,41.4],[20,42],[24.6,40.6]]).wall('upper-1',[[88,37],[91.6,37.3],[94.2,36.5]]);
k.wall('plot-1',[[71.4,29],[78,28.6],[83.6,29.6]],{style:'fieldstone',gaps:[[6,7.6]]}).wall('shrine-1',[[53.4,18.6],[58,18.8],[65.6,17.8]],{gaps:[[4.6,7]]});
k.wall('field-1',[[11.4,23.6],[14.4,24]],{style:'fieldstone'}).wall('field-2',[[19,17.6],[24,16.6]],{style:'fieldstone'}).wall('field-5',[[86,22.4],[91,20.8]],{style:'fieldstone',curve:false}).wall('olle-b',[[31.4,75],[30.6,69],[31,64.6],[35,62.8]],{style:'drystone'}).wall('olle-d',[[13,71],[9.6,70],[9.8,64]],{style:'fieldstone'});

// ---------------------------------------------------------------- what is left at the doors
k.prop('shrine-house','shrine',[56,12.6],{face:[57,30]}).prop('shrine-tree','naru-pine',[63,12.4],{scale:1.4}).prop('shrine-stones','spirit_cairn',[51.6,14.4]).prop('shrine-pole','jangseung-worn',[48.4,14],{face:[40,26]}).prop('shrine-pole-b','jangseung-quiet',[48.2,18.6],{face:[40,26]}).prop('shrine-gift','act2-offerings',[57,15.6],{yaw:180});
k.prop('persimmon-a','persimmon_tree',[61,38.2]).prop('persimmon-b','persimmon_tree',[40.2,32.8],{scale:.9}).prop('persimmon-c','persimmon_tree',[97.4,31],{scale:.85}).prop('wash-a','wash_line',[63.2,42.4],{yaw:60}).prop('wood-a','firewood-stack',[62.8,33],{yaw:86}).prop('wood-b','firewood-stack',[100.6,34],{yaw:20}).prop('jar-e','jar_stand',[39.8,34.4],{yaw:70}).prop('jar-f','jar_stand',[93.6,50],{yaw:-60});
k.prop('beach-a','boat_keel',[11.4,74.6],{yaw:30}).prop('beach-b','boat_keel',[9.4,85],{yaw:70}).prop('beach-c','act4-bones',[7,79.6],{yaw:-15,scale:.72}).prop('beach-net','net_rack',[17.6,82.6],{yaw:100}).prop('beach-lamp','act4-sea-lamp',[17.6,76.6]).prop('beach-ring','land-fire-ring',[13.6,91.6]);
k.prop('perch-seat','act2-small-buddhas-rough',[7.6,35.6],{face:[14,44]}).prop('perch-pine','act2-cliff-pine-b',[6.4,38.4],{scale:.9}).prop('head-cairn','act2-cairn',[148.6,22.6]).prop('head-signal','act4-signal',[145,21.2]).prop('head-pine','act2-cliff-pine-a',[150.4,24.6],{face:[162,30],scale:1.1}).prop('pool-basket','cargo_basket',[104.4,102.8]).prop('pool-post','act4-knot-mark',[90,102.2],{yaw:20});
k.prop('play-birds','act3-sotdae-small',[99.2,40],{yaw:20}).prop('play-shoe','act2-straw-shoe',[98.8,39.2],{yaw:60});
// The dead man's field: a wall all round him, and one gap in it no wider than a man, for him.
enclosure(k,'grave-wall',[[25.6,13.8],[33.4,13.6],[33.6,19.6],[25.8,19.8]],{style:'fieldstone',open:[[29.8,19.8,1.5]]});
k.prop('grave-mound','act3-mound',[29.6,16],{scale:.8}).prop('grave-boy','act3-stone-man',[27,18.6],{face:[29.6,30],scale:.6}).prop('grave-boy-b','act3-stone-man',[32.2,18.6],{face:[29.6,30],scale:.6});
for(const [i,[x,y]] of [[80,12.6],[83,9.8],[86.6,8.8],[90.4,8.6],[94.2,9.2],[97.6,11.4],[101.4,11.4]].entries())k.prop('bower-bamboo-'+i,'act4-bamboo-'+'accb'[i%4],[x,y],{yaw:i*77%360,scale:.9+i%5*.07});
k.scatter({id:'house-bamboo',of:{'act4-bamboo-a':1,'act4-bamboo-b':2,'act4-bamboo-c':2},step:1.9,scale:[.58,.86],slope:[0,33],way:[1.2,60],limit:34,density:(x,y,a)=>[[34.6,24.9,5.6,2.6],[21.6,25.4,5,2.4],[91,22.8,5.6,2.8],[30.4,44.6,4.4,2.6],[76.4,30.6,5,2.6],[55,31.6,4.6,2],[117.4,37.4,3.6,3.4],[100.8,43.8,3,2.4]].some(([p,q,r,u])=>((x-p)/r)**2+((y-q)/u)**2<1)?.9:0});
for(let i=0;i<13;i++){if(i===10)continue;const a=i/13*6.283,r=i%2?3.3:2.1;k.prop('play-room-'+i,'act2-pond-stone-c',[89+Math.cos(a)*r*1.25,14.5+Math.sin(a)*r*1.05],{scale:.6,yaw:i*83%360,pad:false});}
k.prop('play-house-bird','act3-sotdae-small',[89,11.4],{face:[150,50]}).prop('play-house-shoe','act2-straw-shoe',[90,14.2],{yaw:-30}).prop('play-house-bowl','act3-spoons',[88.6,13.6],{yaw:20});
// Behind the sleeping houses there is an alley one man wide, and in the rock behind the lit house a low door.
k.work('cellar',[64,27.5],3.3,{door:['cave-storage-door']},{face:[64,40],floor:true});
for(const [i,[x,y]] of [[58.6,24.8],[61.8,25],[65.8,25],[70,25.2],[73.6,25.6]].entries())k.prop('bird-'+i,i%2?'act3-sotdae-a':'act3-sotdae-b',[x,y],{face:[150,50]});
k.prop('skerry-tower','land-lamp-tower',[70,111.6],{yaw:0}).prop('skerry-post','act3-stake',[75.6,111.8]);
k.work('weir',[87.4,109.6],.05,{a:['act4-tide-weir',,{yaw:0}]},{part:'weir',face:[86,100],stand:true}).work('weir-b',[80,113],.05,{a:['act4-tide-weir-gap']},{part:'weir',face:[80,100],stand:true});
k.work('cove-cave',[148.6,43.8],.9,{mouth:['act4-sea-cave']},{face:[148,60],floor:true,part:'cove'}).prop('cove-keel','boat_keel',[149.4,51.4],{yaw:75}).prop('cove-lamp','act4-sea-lamp',[145.4,45.2],{scale:.8}).prop('cove-basket','cargo_basket',[146.4,49.6]);
k.prop('salt-pan','act4-salt-pan',[15,65],{face:[17,80]}).prop('salt-wood','land-wood-rick',[11.8,67],{yaw:80}).prop('salt-hut','land-straw-hut',[18.4,62.8],{yaw:8}).prop('mill-stone','land-millstone',[9.4,58],{yaw:20}).prop('mill-tree','naru-pine',[6,54.6],{scale:1.3});
// The spring under its tree: a gourd's reach of sweet water with the salt lying just below it.
k.prop('spring-tree','act2-willow-old',[86.4,43],{yaw:30,scale:.86}).prop('spring-gift','spirit_cairn',[83,41.6],{scale:.8});
k.work('cut-boat',[85.2,55.4],-.1,{hull:['boat']},{part:'cut-boat',face:[84,64],stand:true});
k.prop('rock-pine','act2-cliff-pine-a',[51.4,52],{face:[44,60],scale:1.25}).prop('rock-pine-c','act2-cliff-pine-b',[118,33.4],{scale:1.05,face:[130,50]}).prop('mole-pine','act2-cliff-pine-b',[129.6,98.4],{scale:.75,face:[140,110]}).prop('flow-pine','act2-cliff-pine-a',[8.4,103.4],{face:[2,112],scale:1.15});
k.prop('quay-tree','act2-cloud-pine',[55.4,56.4],{yaw:140,scale:.8}).prop('quay-seat','act2-pond-stone-a',[57.6,60.2],{yaw:16}).prop('west-pine','naru-pine',[30.4,66.4],{scale:1.3}).prop('olle-pine','naru-pine',[19.6,59.6],{scale:1.15}).prop('m-persimmon','land-winter-persimmon',[108.8,47.4]).prop('upper-persimmon','land-winter-persimmon',[86.6,34.4]);
// What the winter sea left of the mole: its own stones, out of line.
for(const [i,[x,y,z,yaw]] of [[116,99.4,-1.3,40],[120.8,98.6,-1.7,-25],[118.4,101.2,-2.1,75],[115.6,88.4,-1.5,-30],[121.4,87,-1.9,20]].entries())k.work('fallen-'+i,[x,y],z,{stone:[i%2?'act4-seawall-b':'act4-seawall',,{yaw}]},{part:'fallen-'+i,floor:true,calm:.01});
k.lay(k=>{for(const [i,[x,y,a,s]] of [[115,95.6,'rock_large',1.35],[122.2,95.4,'erratic',1.3],[121.4,90.8,'rock_large',1.1],[117,92.2,'erratic',.9],[118,96.6,'rock_small',1.5]].entries())k.prop('breach-'+i,a,[x,y],{yaw:i*70,scale:s,pad:false,airborne:true,z:+(k.ground(x,y)+.02).toFixed(2)});});
k.prop('fish-hut','land-straw-hut',[73.6,57.9],{face:[78,70],scale:.9});
{const c=[82.6,46.6];k.lay(k=>{for(let i=0;i<9;i++){const a=i/9*6.283+.3;if(Math.cos(a)<-.75)continue;const x=c[0]+Math.cos(a)*1.95,y=c[1]+Math.sin(a)*1.8;k.prop('spring-stone-'+i,i%3?'act2-pond-stone-c':'act2-pond-stone-b',[x,y],{yaw:i*97%360,scale:.62+i%3*.08,pad:false,airborne:true,floor:true,z:k.ground(x,y)-.06});}});}
k.prop('mole-hut','land-straw-hut',[78.6,93.5],{face:[82,110],scale:.85}).prop('mole-wood','firewood-stack',[75.6,94.2],{yaw:70,scale:.8}).prop('mole-oyster','act4-oyster-rack',[90.4,93.3],{yaw:-6,scale:.8}).prop('mole-pine-b','act2-cliff-pine-b',[114.8,97.4],{scale:.7,face:[120,110]}).prop('mole-pine-c','act2-cliff-pine-a',[48.6,91.6],{scale:.85,face:[60,104]});
k.prop('pass-cairn','seonang-cairn',[12.2,17.4],{scale:1.2}).prop('pass-pine','act2-cliff-pine-a',[8.6,14.8],{scale:1.2,face:[4,30]}).prop('ne-pine','act2-cliff-pine-a',[154.4,12.2],{scale:1.25,face:[170,20]}).prop('ne-seat','act2-pond-stone-a',[151.4,16.2],{yaw:30});
k.prop('foot-fish','act2-drying-rack',[44.6,86],{yaw:18}).prop('foot-heap','act4-net-heap',[53,93],{yaw:40}).prop('start-jars','act2-jars',[137.6,95.2],{yaw:30,scale:.9}).prop('ward-a','land-round-cairn',[34.6,77.4],{scale:.75});
k.prop('mole-keel','boat_keel',[126,95.6],{yaw:12}).prop('mole-keel-b','boat_keel',[111.4,97.4],{yaw:-6}).prop('mole-nets','net_rack',[102.6,93.4],{yaw:80}).prop('quay-keel','boat_keel',[48.6,56.6],{yaw:8}).prop('quay-keel-b','boat_keel',[70.6,60.4],{yaw:-26}).prop('quay-trough','land-trough',[61,56.6],{yaw:12});
k.prop('well','act2-well',[57.4,43.8]).prop('jars-a','act2-jars',[73.2,38.8],{yaw:-40}).prop('jars-b','act2-jars',[65.8,37.2],{yaw:-70}).prop('rack-a','act4-net-rack',[98,60],{yaw:4}).prop('rack-b','act4-net-rack',[106.4,55.6],{yaw:-32}).prop('rack-c','act4-net-rack',[98.4,56.2],{yaw:16}).prop('rack-d','act4-net-rack',[108,93],{yaw:-8}).prop('fish','act2-drying-rack',[34.4,61.4],{yaw:8});
k.prop('heap-a','act4-net-heap',[103.4,59.6],{yaw:30}).prop('heap-b','act4-net-heap',[106.6,95.2],{yaw:80}).prop('anchor-b','act4-anchor',[94,96],{yaw:-60}).prop('goods-a','act3-goods-a',[75.4,60.4],{yaw:12});
k.prop('jars-q','act2-jars',[50.4,60.8],{yaw:50}).prop('jars-d','act2-jars',[87,93],{yaw:10}).prop('goods-d','act3-goods-a',[129.4,90.6],{yaw:-30}).prop('fish-c','act2-drying-rack',[117.6,57.4],{yaw:20}).prop('trestle','act4-bones',[118.6,55],{yaw:72,scale:.56});
k.prop('mole-lamp','act4-sea-lamp',[139.6,90.4],{scale:1.5}).prop('quay-lamp','act4-sea-lamp',[77.4,60.8]).prop('yard-tree','naru-pine',[60.8,32.4],{scale:1.15}).prop('brow-pine','act2-cliff-pine-a',[127,20.6],{scale:1.1,face:[150,60]});
k.prop('small-mound','act3-mound-low',[122.4,22]).prop('small-bird','act3-sotdae-small',[124.6,23.4],{face:[150,40]}).prop('shoe','act2-straw-shoe',[121,24],{yaw:30});
k.prop('watch-hearth','land-fire-ring',[131.8,33],{scale:.55}).prop('watch-wood','firewood-stack',[134.4,33.4],{yaw:-10,scale:.7}).prop('notch-gods','act2-small-buddhas-rough',[154.2,36.9],{face:[154.6,50],scale:.8}).prop('notch-gift','act2-offerings',[154.6,38.4],{yaw:180,scale:.6});
for(const [i,[x,y]] of [[60.4,61],[94,59.8]].entries())k.prop('post-'+i,'act3-stake',[x,y],{face:[x,90]});
for(const [i,[x,y]] of [[129,93],[96,92.4],[66,90.4],[47,87.2],[36,110.2],[56,110.4]].entries())k.prop('mole-post-'+i,'act3-stake',[x,y],{face:[x,120]});
for(let i=0;i<9;i++)if(i!==5&&i!==6)k.crag('mole-rock-'+i,[44+i*11.6,98.4+Math.sin(i*2.3)*1.1],[1.6+i%3*.3,1.3,1.1],{kind:'shelf',yaw:i*47%180});
k.prop('scare-a','scarecrow',[17.6,20.2],{yaw:-20}).prop('field-basket','cargo_basket',[19.4,22.6]).prop('aster-a','act2-asters',[61.8,48]).prop('stone-seat','act2-pond-stone-a',[54.8,48.4],{yaw:20,scale:.8});

// ---------------------------------------------------------------- what grows
k.scatter({id:'shore',of:{'act2-pond-stone-a':2,'act2-pond-stone-c':2,rock_small:3},step:2.6,scale:[.45,1.2],slope:[0,38],way:[.6,60],limit:110,density:(x,y,a)=>a.z<1.5&&a.z>-.4&&(y>98||x<20||x>106)?.55:0});
k.scatter({id:'windbreak',of:{'act2-cliff-pine-a':1,'act2-cliff-pine-b':2},step:4,scale:[.8,1.2],slope:[0,44],way:[2,60],limit:22,density:(x,y,a)=>x<24&&y>44&&y<74&&a.z>1.6||x>132&&a.z>9||k.bare(x,y)>.3?.6:0});
// Trees between the houses, set by hand: pines on the banks, bamboo behind the walls.
for(const [i,[x,y,n]] of [[121.0,45.5,0],[114.7,25.2,3],[44.7,34.3,6],[43.3,48.3,0],[23.7,38.5,3],[109.8,52.5,0],[83.2,30.1,3],[105.6,49.7,4],[72.7,41.3,0],[70.6,44.8,2],[18.1,37.1,6],[33.5,37.1,2],[100.0,27.3,3],[106.3,53.2,5],[106.3,46.2,2],[113.3,21.0,3],[95.1,54.6,5],[99.3,32.2,1],[75.5,39.2,5],[44.0,28.7,0],[66.4,39.9,3],[68.5,55.3,2],[81.8,26.6,3],[62.9,35.7,4],[55.9,46.2,6],[90.2,32.9,2],[91.6,46.2,6],[62.9,55.3,0]].entries())k.prop('grove-'+i,['act2-cliff-pine-a','act4-bamboo-b','pine_b','act2-cliff-pine-b','act4-bamboo-c','pine_a','act4-bamboo-a'][n],[x,y],{yaw:Math.round(x*67+y*31)%360,pad:false,scale:[.7,.8,.85,.75,.72,.8,.7][n]});
k.scatter({id:'pine',of:{pine_a:50,pine_b:50},step:3.8,scale:[.85,1.35],slope:[0,46],way:[3,60],limit:80,density:(x,y,a)=>a.z>8.5?.66:0});
k.sow('reed',{poly:[[0,64],[22,64],[34,96],[0,110]],between:[.2,1.5],patch:.36},{poly:[[20,78],[34,78],[36,99],[18,101]],between:[-.2,1.3],patch:.2});
// Nobody has weeded since summer. Terraced plots climb the west slope; silver grass has walked into the yards.
k.sow('stubble',{poly:[[72.6,23.6],[84,23.6],[84,28.2],[72.6,28.2]]},{poly:[[34.4,43.6],[38.4,44],[37.6,47.6],[32,46.4]]},{poly:[[108,46],[112.4,44.4],[112,45.6],[109,49.6]]},{poly:[[20,55.6],[27.4,56.6],[27,59.6],[23.4,58.8]]});
k.sow('buckwheat',{poly:[[17,18.4],[24,17.6],[24.2,19.4],[19,20.6],[15.4,22.4]]},{poly:[[52,22.6],[56.6,21],[57,25],[54,26.6]]},{poly:[[105,34.6],[109,34],[108.6,37],[104,38]]},{poly:[[91,16.8],[96,17.4],[95,20.2],[89.4,20.4]]});
k.sow('reed',{poly:[[44,42.8],[46.6,43.6],[45.6,50],[42.6,53.6],[41.4,51]],patch:.2},{poly:[[50.6,33],[52.4,33],[52,39.4],[50.6,39.6]],patch:.2},{poly:[[88.8,44.6],[91,45],[90.4,53.6],[88.8,50]],patch:.24},{poly:[[79.8,24],[86,24.6],[85.4,29],[80,28.6]],patch:.22},{poly:[[112,54],[118,53],[121,57],[112,59]],patch:.3},{poly:[[6,96],[14,95],[15,108],[6,108]],between:[3.4,7],patch:.26},{poly:[[20,98.6],[27,99],[27,107],[20,107]],between:[3.4,7],patch:.26},{poly:[[134,95],[139,96.4],[136,99.6],[130,98]],between:[.8,3],patch:.3});
k.scatter({id:'yardstone',of:{'act2-pond-stone-c':1,rock_small:4},step:3,scale:[.35,.8],slope:[0,40],way:[1.2,60],limit:80,density:(x,y,a)=>a.z>1.4&&y<64&&x<120?.34:0});
k.scatter({id:'hedge',of:{shrub:5,fern:2,'mountain-grass':4},step:1.5,scale:[.8,1.35],slope:[0,36],way:[.25,6],veil:false,limit:230,density:(x,y,a)=>x>17&&x<122&&y>21&&y<57&&a.z>1.9?.13+.5*smooth(fbm(x*.17,y*.17,3,41),.50,.64):0});
k.brush({density:1.1}).scree({density:.7});

// ---------------------------------------------------------------- who is here
k.anchors({start:[133,92.6],mole:[112,95],'mole-mid':[92,94.6],'mole-foot':[52,90],west:[25,70],quay:[60,58.6],'quay-east':[96,57.8],yard:[66,42.6],lane:[91.6,35],door:[70,38.4],inside:[70,37.6],well:[60,42.6],slip:[122,51],brow:[121,25.4],terrace:[35.6,38.6],exit:[15.6,50],out:'exit',pier:[74,87.6,1.56],'pier-n':[74,66,1.63],
  'trace-shrine':[57,16.4],'trace-pools':[98,102.8],'trace-beach':[13,83],'trace-head':[146,24.4],'trace-perch':[9,38],'trace-plot':[78,26],'trace-play':[98,38.4],'trace-lamp':[136.4,91.4],'trace-hull':[124.6,52],mound:[121.4,24.6],'trace-table':[36.4,34.6],basin:[74,76],'trace-grave':[29.8,18.4],'trace-bower':[89,16.6],'trace-cellar':[64,29.4],'trace-tower':[72.8,112.6],'trace-cove':[148,48.6],'trace-salt':[17,67.4],'trace-mill':[12.6,58],'trace-ring':[15.6,88.4],'ring-seat':[13.4,88],
  'trace-spring':[80,47.6],'trace-cleft':[17,103.4],'trace-watch':[129.6,34.2,6.6],'trace-notch':[154.4,40.4,.8],offing:[148,102],sound:[48,58.4]});
k.actor('npc-yeonsil',[136,94.6],{role:'NPC',look:[100,80]}).actor('npc-hometown',[70,38],{role:'NPC',look:[70,60]});
k.actor('mole-drowned',[111,93.4],{kind:'drowned',level:21,role:'A1',look:[134,92]}).actor('mole-drowned-b',[104.6,96],{kind:'drowned',level:21,role:'A1',look:[134,92]}).actor('mole-crow',[99,92.8],{kind:'crow',level:21,role:'A1',look:[134,92]}).actor('mole-human',[84,94.6],{kind:'human',level:21,role:'A1',look:[110,94]}).actor('mole-shade',[56,91],{kind:'shade',level:21,role:'A1',look:[90,94]});
k.actor('quay-human',[47,58.6],{kind:'human',level:21,role:'B1',look:[26,70]}).actor('quay-human-b',[60.4,59],{kind:'human',level:22,role:'B1',look:[30,64]}).actor('quay-hound',[51,59.4],{kind:'hound',level:21,role:'B1',look:[28,68]}).actor('quay-ghost',[94,57],{kind:'ghost',level:21,role:'B1',look:[60,58]}).actor('quay-crow',[77,58.6],{kind:'crow',level:21,role:'B1',look:[60,58]});
k.actor('yard-guard',[67,41.8],{kind:'human',level:23,role:'C1',look:[66,58],elite:true,name:'들린 도사공'}).actor('yard-human',[58.6,42],{kind:'human',level:21,role:'C1',look:[66,58]}).actor('yard-ghost',[75,42.6],{kind:'ghost',level:22,role:'C1',look:[66,58]}).actor('yard-shade',[91.4,34],{kind:'shade',level:22,role:'C1',look:[70,50]});
k.actor('slip-human',[123.4,50],{kind:'human',level:22,role:'X1',look:[112,54]}).actor('slip-drowned',[131.4,54],{kind:'drowned',level:22,role:'X1',look:[116,54]}).actor('slip-lantern',[121,46.4],{kind:'lantern',level:21,role:'X1',look:[112,54]});
for(const [i,[x,y,kind,l]] of [[34,59,'human',21],[49.6,60,'hound',21],[104,57.6,'drowned',22],[96,59.4,'drowned',21],[79.4,58.4,'drowned',21],[56,42,'shade',22],[93.4,59.4,'ghost',22]].entries())k.spawn('sound/'+i,[x,y],{kind,level:l,role:'S1'});
k.spawn('cove/0',[151.6,51],{kind:'drowned',level:21,role:'X2'}).spawn('cove/1',[145.4,48.6],{kind:'drowned',level:21,role:'X2'});
k.rest([157.6,96,2.2],{name:'포구 어귀',size:6});
k.walk('start','mole','mole-foot','west','quay','yard','door').walk('yard','terrace','exit').walk('yard','lane','brow').walk('quay','quay-east','slip').walk('west','exit').walk('terrace','trace-shrine','trace-plot','lane').walk('brow','trace-head','slip').walk('mole-mid','trace-pools').walk('west','trace-beach').walk('exit','trace-perch').walk('lane','trace-play').walk('trace-plot','trace-bower','lane').walk('terrace','trace-grave').walk('trace-pools','trace-tower','trace-cleft','trace-beach').walk('slip','trace-cove','trace-notch').walk('west','trace-salt').walk('exit','trace-mill').walk('trace-beach','trace-ring').walk('yard','trace-spring','quay').walk('slip','trace-watch','trace-head').walk('mole-foot','trace-ring');
await k.build();
