// 36장 · 쇠가 없는 마을. A bowl in the hills with no sea in it. The village climbs its north side in five
// terraces, and in the last blue light not one house has a lamp, a hinge or a pot. Whoever walks here lights them.
import {chapter,form} from '../act2-kit/kit.mjs';
const {smooth,lerp,fbm,curve}=form;
const wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})});
const k=chapter({stage:36,title:'쇠가 없는 마을',size:[176,140],play:[8,8,168,128],campaign:{behaviors:{
  'gate-guard':wait(14,'hunt','gate'),'gate-human':wait(14,'hunt','gate'),'gate-shade':wait(14,'hunt','gate'),'gate-hound':wait(15,'hunt','gate'),
  'mill-drowned':wait(10),'mill-ghost':wait(11),'pit-lamp':wait(11),'pit-lamp-b':wait(11),'pit-stone':wait(10)}}});

// Every lane is an arc that holds the bowl. `row(n,x)` is where lane n runs.
const LANE=[[98,3.4],[81.4,6.4],[64.8,9.4],[48.2,12.4],[27.4,15]],arc=x=>((x-86)/46)**2*8.5,row=(n,x,d=0)=>[x,+(LANE[n][0]+arc(x)*(1-n*.16)+d).toFixed(2)],Z=n=>LANE[n][1];
k.mass([[0,0,40],[44,0,36],[88,0,34],[132,0,36],[176,0,34],[0,26,30],[44,20,25],[88,14,22],[132,20,24],[176,26,26],[0,56,22],[30,52,17],[88,40,14],[146,52,16],[176,56,19],[0,84,15],[26,80,10],[88,72,8],[150,80,9],[176,86,12],[20,104,6],[88,96,3.2],[150,104,4.6],[176,110,8],[0,112,9],[0,140,12],[44,140,9],[88,140,8],[132,140,8.6],[176,140,11],[88,116,1.4],[40,120,3],[130,120,3]]);
k.grain({relief:2.2,swell:1.4,rib:.7,bed:.5});
const lane=(n,x0,x1,step=9)=>{const out=[];for(let x=x0;x<x1;x+=step)out.push(row(n,x));out.push(row(n,x1));return out;};
const SPAN=[[52,120],[46,124],[52,118],[60,112]];
for(let n=0;n<4;n++){const [a,b]=SPAN[n];k.shelf('step-'+n,[...row(n,86,-1.6),Z(n)],{shape:[{line:lane(n,a,b).map(([x,y])=>[x,y-2.1,6.2])}],lip:2.2});}
k.shelf('big',[86,26.4,Z(4)],{half:[17,6.4],lip:2});
for(let n=0;n<4;n++)k.trail('lane-'+n,lane(n,SPAN[n][0]+4,SPAN[n][1]-4,12).map(p=>[...p,Z(n)]),{half:1.5,paved:true});
// Alleys: never one above another, so that nobody sees straight up to the big house.
const up=(id,n,x,to,half=1.7)=>{const [a,b]=row(n,x),[c,d]=row(n+1,to),y=b-6.3,w=d+4.1;k.trail(id,[[a,b,Z(n)],[lerp(a,c,.2),y,Z(n)+.05],[lerp(a,c,.6),(y+w)/2,(Z(n)+Z(n+1))/2],[lerp(a,c,.9),w,Z(n+1)-.1],[c,d,Z(n+1)]],{half,shoulder:.9,paved:true});};
up('alley-a',0,112,107);up('alley-b',0,66,72);up('alley-c',1,93,86);up('alley-d',1,53,57);up('alley-e',2,106,101);up('alley-f',2,67,73);k.trail('alley-g',[[88,48,12.4],[87.6,41.4,12.4],[86.6,38.2,13.8],[86,34.6,15],[86,30,15]],{half:1.8,shoulder:.8,paved:true});
k.shelf('gate',[142,92,7.6],{shape:[{line:[[137.6,93,4.6],[146,90.4,5.2]]}],lip:3}).shelf('start',[158,77.6,11.4],{r:4.6,lip:3});
k.trail('in',[[158,79,11.4],[153,83.4,9.8],[148.6,87.6,7.7],[142,92,7.6]],{half:2,shoulder:1.4,paved:true}).trail('in-low',[[136.4,97.6,7.5],[132.4,101.6,5.9],[127.6,103.4,4.2],[121,104.4,3.4]],{half:2,shoulder:1.4,paved:true}).trail('in-high',[[133.4,91.4,7.4],[130.6,89,6.8],[124.6,88.4,6.4]],{half:1.8,shoulder:1.2,paved:true});
// Out: the west road leaves the second lane and goes up over the rim, where wind comes in again.
k.trail('out',[[50,86,6.4],[42,86.6,7.8],[34,82,10.4],[29,74,13.6],[25,66,16.6],[21,58,18.8]],{half:2,shoulder:1.6,paved:true}).shelf('rim',[20,54,19],{r:5.6,lip:3}).trail('out-low',[[56,103,3.4],[48,103,3.8],[41,98,5.8],[41,88,7.6]],{half:1.8,shoulder:1.4}).trail('rim-on',[[18,50,19],[14,44,19.6],[10,40,20]],{half:2,shoulder:2,paved:true});
// The stream under the lowest lane, and what stands along it: washing stones, a mill that has lost its axle, dead paddies.
k.beck('stream',[[152,127,3.4,1.6],[136,119.6,2,2],[133,118.4,1.5,2.2],[112,114.8,1.5,1.9],[106,114.8,.9,2],[90,114.6,.9,2.4],[74,114.8,.9,2],[69,114.6,.3,1.9],[46,118,.3,2],[40,120,-.4,2.4],[20,128,-.4,2.6]],{depth:.6});
k.trail('low-way',[[116,103.4,3.4],[112,106,2.4],[104,109.2,1.9],[88,109.4,1.6],[70,108.4,1.4],[58,105,2.6]],{half:1.5,shoulder:1.4}).shelf('wash',[88,109.2,1.6],{shape:[{line:[[82,109,2.6],[94,109.4,2.6]]}],lip:1.6}).shelf('mill',[127,111,3],{r:4,lip:2}).trail('mill-way',[[126,103.6,3.6],[127,107.6,3.1]],{half:1.5});
k.shelf('paddy-a',[40,109.4,2.6],{shape:[{line:[[34,109.6,3.6],[46,109,3.8]]}],lip:1}).shelf('paddy-b',[30,102.6,4.2],{shape:[{line:[[25,103,3.2],[35,102.4,3.4]]}],lip:1}).shelf('paddy-c',[24,95,6],{shape:[{line:[[20,95.6,3],[28,94.6,3.2]]}],lip:1}).trail('paddy-way',[[56,105.4,2.8],[50,107.6,2.7],[45.6,107,2.6]],{half:1.2,shoulder:1}).trail('paddy-up',[[43.6,105.4,2.7],[41,102.6,3.6],[37,101.8,4.2]],{half:1,shoulder:.8}).trail('paddy-mid',[[31.6,99.4,4.3],[32.6,97.2,5.1],[30.6,95.4,6]],{half:1,shoulder:.8}).trail('paddy-out',[[27,93,6],[31,89,7.8],[35,83.4,10]],{half:1.1,shoulder:1});
// Around it: the smith's pit, the graves on the east spur, the bier house nobody goes to, a cellar under a rock, the ledge behind the big house.
k.shelf('pit',[141,69,13.4],{shape:[{line:[[138,69.4,4.2],[145,67.6,4.4]]}],lip:3}).trail('pit-way',[[127.6,86,6.4],[132.6,82,8.8],[136,78,11.2],[137.2,73.4,13.3]],{half:1.5,shoulder:1.2}).trail('pit-in',[[155,75.4,11.5],[151,73.4,12.4],[147,70.4,13.4]],{half:1.4,shoulder:1.4});
k.shelf('graves',[133,44,19],{shape:[{line:[[128,45,4],[138,42,4.4]]}],lip:3}).trail('graves-way',[[115.4,50.6,12.4],[121,53.4,15],[126,52,17.4],[128.4,48.8,18.9]],{half:1.3,shoulder:1.2}).trail('graves-pit',[[138,46,19],[141.4,51,17.6],[142.6,58,15],[142,64,13.5]],{half:1.2,shoulder:1.2});
k.shelf('bier',[27,34,24.4],{r:4.4,lip:3}).trail('bier-way',[[21,49.6,19.4],[23,43,22],[26,37.6,24.2]],{half:1.1,shoulder:1.2});
k.shelf('behind',[104,13.2,22.8],{shape:[{line:[[99,13.6,3],[108,12.6,3.2]]}],lip:3}).trail('behind-way',[[101.6,27,15],[108,25.4,17],[112.6,21,20.4],[110.4,15.4,22.7]],{half:1.2,shoulder:1.1}).trail('behind-west',[[97,13.6,22.8],[88,13.4,22],[76,14.4,20.2],[67,18.6,17.6],[62.6,25,15.2],[61.6,34,13.6],[64,43,12.4]],{half:1.1,shoulder:1.2});
k.shelf('cellar',[56,29.6,14.6],{r:3.4,lip:2}).trail('cellar-way',[[62,30,14.6],[58.6,30,14.6]],{half:1.1});
k.paint((x,y,q,m)=>q.slope>42?'rock':q.wet>0?m:q.slope<24&&y>104&&y<112?'dirt':fbm(x*.10,y*.10,3,17)>.63&&q.way>1?'grass':m);
k.cliffs('back',{levels:[19,24,29],bed:1.6,joint:2.9,bold:1.2,crown:1,talus:1.4,steep:44,min:2.6,where:(x,y)=>y<30||x<20&&y>56||x>150&&y<70});

// Terrace faces: field stone as big as four men can carry, laid without mortar, with a gap where an alley comes through.
{const cut=[[0,112,66],[1,92,53],[2,106,67],[3,88]];
 for(let n=1;n<4;n++){const [a,b]=SPAN[n],gaps=(cut[n-1]??[]).slice(1),pts=curve(lane(n,a+3,b-3),.2);let m=3,c=0;
  for(let i=1;i<pts.length;i++){m+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);if(m<4.05)continue;const [x,y]=pts[i],to=[[107,72],[87,57],[101,73]][n-1];if(to.some(g=>Math.abs(x-g)<4.4)||gaps.some(g=>Math.abs(x-g)<2.6))continue;m=0;
   const p=pts[Math.max(0,i-9)],q=pts[Math.min(pts.length-1,i+9)],dx=q[0]-p[0],dy=q[1]-p[1],l=Math.hypot(dx,dy);k.work(`face-${n}-${c}`,[+x.toFixed(2),+(y+3.9).toFixed(2)],Z(n)-.02,{stone:[c%2?'act4-seawall-b':'act4-seawall']},{part:'seawall',face:[x-dy/l*20,y+4+dx/l*20],floor:true,calm:.01});c++;}}}

// The houses. No two yards alike: who fired pots, who dried persimmon, who had a loom, who had a dog.
const HOUSE=[[0,115,'hut'],[0,104.4,'act4-port-house-dark'],[0,92,'act4-port-ruin'],[0,79,'hut'],[0,57,'act2-house-b-dark'],[1,117,'act2-house-b-dark'],[1,107.6,'hut'],[1,99,'act4-port-house-dark'],[1,80,'hut'],[1,65,'act2-house-b-dark'],[2,113,'hut'],[2,95,'act2-house-b-dark'],[2,80,'hut'],[2,58,'act4-port-ruin'],[3,105,'act2-house-b-dark'],[3,97,'hut'],[3,78,'act4-port-house-dark'],[3,66,'hut']];
const facing=(x,y)=>[lerp(x,86,.2),y+24];
HOUSE.forEach(([n,x,kind],i)=>{const at=row(n,x,-5.6);k.prop('house-'+i,kind,at,{face:facing(...at),scale:.92+i%3*.05});});
k.prop('big-house','act3-tile-house-b-dark',[86,24],{face:[86,60]}).prop('big-wing','act2-house-b-dark',[73.4,25.6],{face:[82,34]}).prop('big-store','act2-granary',[98.6,23.4],{face:[96,60]}).prop('big-gate','act3-tall-gate',[86,32],{face:[86,60]});
for(const [i,x] of [71.4,74.5,77.6,80.7,91.3,94.4,97.5,100.6].entries())k.prop('big-wall-'+i,i%3?'act3-yard-wall':'act3-yard-wall-b',[x,32.2],{face:[x,60]});
k.prop('gate-door','act4-ironless',row(1,117,-1.5),{face:row(1,117,20)});

// What was left in the yards.
k.prop('hub-tree','act2-thick-tree',row(1,74,-4.4),{scale:1.25}).prop('hub-stones','spirit_cairn',row(1,70.4,-3.6)).prop('hub-gift','act2-offerings',row(1,76,-1.4),{yaw:180});
k.prop('well','act2-well',row(0,86,-1.8),{yaw:15}).prop('bell-post','act2-prop-post',row(0,72,-2.4)).prop('gate-man','jangseung-worn',[138.6,98.4],{face:[150,88]}).prop('gate-man-b','jangseung-quiet',[143,95.6],{face:[150,88]}).prop('gate-birds','act3-sotdae-a',[139.8,86.6],{face:[86,60]}).prop('gate-birds-b','act3-sotdae-b',[141.8,86],{face:[86,60]}).prop('gate-stone','act2-signstone',[147.4,93.6],{yaw:150});
const yard=(n,x,d,asset,o={})=>k.prop(`y${n}-${x}`,asset,row(n,x,d),o);
yard(0,109,-3.4,'act2-jars',{yaw:20});yard(0,98,-3.8,'jar_stand',{yaw:0});yard(0,87,-4,'act2-axle',{yaw:40});yard(0,72.6,-6,'firewood-stack',{yaw:4});yard(0,63.6,-6,'act2-drying-rack',{yaw:6});yard(0,52,-3.4,'persimmon_tree',{scale:.95});
yard(1,112.4,-3,'persimmon_tree',{});yard(1,103.2,-2.4,'jar_stand',{yaw:0});yard(1,52.6,-6,'wash_line',{yaw:4});yard(1,58,-4.6,'act2-jars',{yaw:60});yard(1,49,-2.4,'firewood-stack',{yaw:70});
yard(2,102,-7,'act2-drying-rack',{yaw:12});yard(2,118.6,-4.4,'act2-jars',{});yard(2,89,-4.4,'persimmon_tree',{scale:1.05});yard(2,72,-6,'jar_stand',{yaw:0});yard(2,63.4,-3.6,'firewood-stack',{yaw:30});yard(2,53.4,-3.6,'persimmon_tree',{scale:.9});
yard(3,90.6,-5.4,'wash_line',{yaw:-6});yard(3,84,-5,'act2-jars',{yaw:30});yard(3,72.2,-6,'act2-drying-rack',{yaw:-10});yard(3,61.6,-3,'persimmon_tree',{scale:.86});
k.prop('big-jars','jar_stand',[79.4,21.6],{yaw:0}).prop('big-stele','act3-stele',[79,30],{face:[79.4,60]}).prop('big-tree','persimmon_tree',[93.4,28.4],{scale:1.1});
k.prop('wash-stone','act2-pond-stone-b',[85,111.2]).prop('wash-stone-b','act2-pond-stone-a',[91,111.4],{yaw:40}).prop('wash-willow','act2-willow-old',[97.6,107],{scale:.95}).prop('wash-basket','cargo_basket',[82,108]).prop('wash-line','wash_line',[78.6,107],{yaw:4});
k.prop('mill-house','water_mill',[130,108.8],{face:[126,120]}).prop('mill-axle','act2-axle',[123.6,110.6],{yaw:60}).prop('mill-goods','act3-goods-b',[130,113.6],{yaw:20});
k.prop('paddy-man','scarecrow',[40.6,109.4],{yaw:10}).prop('paddy-man-b','scarecrow',[29,102.8],{yaw:-20}).prop('paddy-hut','act2-hideaway',[22,93.6],{yaw:40});
k.prop('pit-forge','act3-forge',[141.4,66],{face:[142,80]}).prop('pit-pots','act2-old-plate',[137.6,67.6],{yaw:30}).prop('pit-anvil','act2-anvil',[144.6,69.4],{yaw:30}).prop('pit-jars','act2-jars',[146.6,65.8],{yaw:-30}).prop('pit-wood','firewood-stack',[136.6,66.2],{yaw:60}).prop('pit-goods','act3-goods-a',[147.4,68.8],{yaw:50});
for(const [i,[x,y]] of [[127,43.4],[130.6,42.4],[134.4,41.2],[138,40],[131.6,46.4],[136,45]].entries())k.prop('grave-'+i,i%3?'act3-mound-low':'act3-mound',[x,y],{yaw:i*31,scale:.92});
k.prop('grave-post','act3-tomb-post',[128.6,46.6]).prop('grave-pine','naru-pine',[141,41],{scale:1.3}).prop('grave-seat','act2-offerings',[133.6,44.6],{yaw:180});
k.prop('bier-house','shed',[27,30.8],{face:[26,50]}).prop('bier-post','act2-mist-post',[23.6,34.6]).prop('bier-cairn','act2-tally',[30.6,35]);
k.prop('cellar-bed','act2-hideaway',[56,28.2],{yaw:20}).prop('cellar-shoe','act2-straw-shoe',[57.8,30.4],{yaw:30});k.crag('cellar-rock',[53.6,26.4],[3.2,2.2,3.6],{kind:'shelf',yaw:20});
k.prop('behind-seat','act2-small-buddhas-rough',[101,11.4],{face:[102,40]}).prop('behind-pine','act2-cliff-pine-a',[110.4,11],{face:[112,40],scale:1.15}).prop('behind-shoe','act2-straw-shoe',[105,14.4],{yaw:80});
k.prop('rim-post','act2-mist-post',[24.8,57.2]).prop('rim-cairn','act2-cairn',[15.4,56]).prop('rim-pine','act2-cloud-pine',[14.6,50.6],{scale:1.1}).prop('rim-knot','act4-knot-mark',[22.4,51.4],{yaw:20}).prop('gate-knot','act4-knot-mark',[52,83],{yaw:-20});

// Walls between neighbours, and garden rows gone to seed along the lip of every terrace; silver grass where rice was.
const fence=(id,pts,o)=>k.wall(id,pts,o);
[[0,119.4],[0,110],[0,98.6],[0,85],[0,74.4],[0,61.4],[1,121.4],[1,102.8],[1,70],[1,61],[2,117.4],[2,108],[2,90.6],[2,76],[2,62.4],[3,109.2],[3,92.6],[3,73.6],[3,61.6]].forEach(([n,x],i)=>fence('side-'+i,[row(n,x,-7.8),row(n,x+(i%3-1)*.5,i%2?-2.6:-3.2)],{curve:false}));
[[1,56,62],[1,68,82],[1,97,104],[1,110,120],[2,60,70],[2,74,84],[2,90,102],[3,66,82],[3,93,102]].forEach(([n,a,b],i)=>fence('lip-'+i,[row(n,a,3.3),row(n,(a+b)/2,3.5),row(n,b,3.3)],{style:i%2?'fieldstone':'drystone'}));
[[0,107,112],[0,69,76],[1,72,80],[1,111,119],[2,61,68],[2,92,100],[3,68,75],[3,95,101]].forEach(([n,a,b],i)=>k.sow(i%3===1?'buckwheat':'stubble',{poly:[row(n,a,1.6),row(n,b,1.6),row(n,b,3),row(n,a,3)]}));
fence('door-w',[row(1,112.6,-1.9),row(1,116.2,-1.5)],{curve:false}).wall('door-e',[row(1,117.8,-1.5),row(1,121.2,-2)],{curve:false});
fence('gate-w',[[133.4,89.6],[136.4,87.4],[140,85.4],[147,85]],{style:'drystone'}).wall('gate-s',[[133.4,99],[138.6,100],[145,97.4]]).wall('grave-w',[[124.6,41.4],[131,38.4],[139.6,35.6]],{style:'fieldstone'}).wall('pit-w',[[135,64],[141,63],[148,62]]);
k.wall('low-w1',[[118,107],[111,109.6],[100,111.4]],{style:'fieldstone',gaps:[[8,11]]}).wall('low-w2',[[62,102.4],[70,104],[79,103.6]],{style:'fieldstone',gaps:[[7,9]]}).wall('field-w',[[47,104],[40,105.4],[33,106]],{style:'fieldstone',gaps:[[7.4,10.6]]});
k.sow('reed',{poly:[[33,107],[47,106],[48,112],[33,113]],patch:.7,high:1.05,way:1.6},{poly:[[21,100],[37,100],[38,105.6],[21,106]],patch:.6,high:1.05,way:1.5},{poly:[[16,92],[30,92],[31,98],[16,98.6]],patch:.6,high:1,way:1.5}).sow('stubble',{poly:[[36,96.6],[44,95],[45,102],[37,102]],patch:.5});
k.sow('sasa',{poly:[[60,10],[116,10],[116,24],[60,24]],rings:4,way:1.2,high:1.1},{poly:[[8,60],[40,60],[40,96],[8,92]],rings:4.4,way:1.4,high:1},{poly:[[120,30],[168,30],[168,62],[120,62]],rings:4.4,way:1.4,high:.9});

const paths=[[158,79],[150,86],[142,92],[134,99],[126,103],[131,78],[138,70],[145,68],[118,49],[128,45],[138,42],[142,54],[142,62],[107,27],[111,22],[104,17],[88,16],[76,17],[67,21],[62,30],[56,30],[22,48],[23,43],[26,36],[20,54],[25,66],[29,74],[34,82],[41,90],[14,44],[48,103],[104,109],[70,108],[33,90],[28,95],[33,103],[150,75]];
const seen=(x,y)=>paths.some(([a,b])=>Math.abs(x-a)<8&&y-b>-3&&y-b<12)||x>44&&x<134&&y>22&&y<118+arc(x);
k.scatter({id:'bamboo',of:{'act4-bamboo-a':40,'act4-bamboo-b':22,'act4-bamboo-c':38},step:3.2,scale:[.85,1.2],slope:[0,46],way:[3.4,80],limit:150,density:(x,y)=>(y<25&&x>58&&x<128||x>146&&y>66&&y<100)&&!paths.some(([a,b])=>Math.abs(x-a)<7&&y-b>-3&&y-b<11)?.85:0});
k.scatter({id:'yard-tree',of:{persimmon_tree:1},step:5,scale:[.7,1],slope:[0,34],way:[2.4,30],limit:16,density:(x,y,a)=>x>50&&x<122&&y>30&&y<106+arc(x)?.5:0});
k.scatter({id:'pine',of:{pine_a:50,pine_b:50},step:4.6,scale:[.85,1.35],slope:[0,46],way:[4,80],limit:190,density:(x,y,a)=>seen(x,y)?0:.55*smooth(fbm(x*.05,y*.05,3,71),.34,.58)});
k.scatter({id:'fern',of:{fern:2,'mountain-grass':2},step:3,scale:[.7,1.2],slope:[0,40],way:[1.6,30],limit:120,density:()=>.35});
k.brush({density:.5}).scree({density:.4});

const LAMPS={'lamp-1':row(0,103,-2.6),'lamp-2':row(0,79,-2.6),'lamp-3':row(0,57,-2.6),'lamp-4':row(1,109,-2.6),'lamp-5':row(1,99,-2.6),'lamp-6':row(1,65,-2.6),'lamp-7':row(2,113,-2.6),'lamp-8':row(2,95,-2.6),'lamp-9':row(2,80,-2.6),'lamp-10':row(3,106,-2.6),'lamp-11':row(3,78,-2.6),'lamp-12':row(3,66,-2.6)};
for(const [id,at] of Object.entries(LAMPS))k.prop('dish-'+id,'act2-sent-lamp-out',[at[0]+1.5,+(at[1]+.5).toFixed(2)],{yaw:at[0]*7%360});
k.anchors({start:[156,79.6],gate:[141,92],yard:row(1,80),door:row(1,117,.3),tree:row(1,75,.4),well:row(0,87.6,.6),big:[86,30],numbers:[81.4,28.6],west:[44,86],rim:[21,56],exit:[17.6,49],out:'exit',view:[24,62],
  ...Object.fromEntries(Object.entries(LAMPS).map(([id,at])=>[id,[at[0],+(at[1]+1.4).toFixed(2)]])),
  'trace-wash':[88,109.6],'trace-mill':[126.6,110.6],'trace-paddy':[37,108],'trace-pit':[140.6,69],'trace-graves':[133,43.6],'trace-bier':[26.6,34.6],'trace-behind':[104,13.8],'trace-cellar':[57,30],'trace-stone':[146,91]});
const foe=(id,at,kind,level,role,look)=>k.actor(id,at,{kind,level,role,look});
foe('gate-guard',[137.4,94],'sealGuard',23,'A1',[152,84]);foe('gate-human',[141,90.4],'human',22,'A1',[152,84]);foe('gate-shade',[136,90.6],'shade',23,'A1',[152,84]);foe('gate-hound',[145.6,89],'hound',22,'A1',[154,82]);
foe('mill-drowned',[125,110],'drowned',23,'X1',[126,100]);foe('mill-ghost',[125.6,107.6],'ghost',22,'X1',[126,100]);foe('pit-lamp',[143,68],'dokkaebibul',22,'X2',[136,74]);foe('pit-lamp-b',[139,68.4],'dokkaebibul',22,'X2',[136,74]);foe('pit-stone',[145.6,70.6],'stoneLantern',23,'X2',[136,74]);
for(const [i,[x,y,kind,l]] of [[34,81.6,'sealGuard',24],[30.4,76,'picks',23],[38.6,84.8,'human',23],[27.4,70,'sealArcher',23],[42,97,'human',22],[43,101,'hound',22]].entries())k.spawn('take/'+i,[x,y],{kind,level:l,role:'S1'});
k.rest([171.6,74,11.6],{name:'저문골 어귀',size:4.4,heading:[86,70]});
k.walk('start','gate','yard','door','tree','big','numbers').walk('gate','well','trace-wash').walk('tree','west','rim','exit').walk('well','lamp-3','west').walk('trace-paddy','west').walk('lamp-1','trace-mill').walk('start','trace-pit','trace-graves','lamp-10').walk('big','trace-behind','trace-cellar','lamp-12').walk('exit','trace-bier').walk('lamp-2','trace-paddy').walk('lamp-4','lamp-7','lamp-8','lamp-9','lamp-10','lamp-11','lamp-12').walk('lamp-6','lamp-5','trace-pit');
await k.build();
