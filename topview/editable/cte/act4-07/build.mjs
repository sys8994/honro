// 37장 · 곶의 뒤편. Night, and the moon on the water. The old cargo road goes up the back of the cape by
// ramps of dry stone; at its end a gangway crosses to the third gallery of 망해탑. From there the climb is on the outside,
// up a scaffold nobody finished. The tower has no light. Whoever lights it is answered.
import {chapter,form} from '../act2-kit/kit.mjs';
import {floors,gallery,mastFoot,mastScale,scales} from '../../../src/rebirth/act4/pagoda-plan.mjs';
const {smooth,lerp,fbm,ridged,curve}=form;
const wait=(radius,after='hunt',alarm)=>({mission:'wait',trigger:'approach',radius,after,...(alarm&&{alarm})}),keep=(anchor,radius)=>({mission:'defend',anchor,radius});
const k=chapter({stage:37,title:'곶의 뒤편',size:[180,140],play:[8,16,172,132],campaign:{behaviors:{
  'ramp-guard':wait(14,'hunt','ramp'),'ramp-archer':keep('ramp-up',15),'ramp-archer-b':keep('ramp-up',15),'ramp-picks':wait(13,'hunt','ramp'),'ramp-hound':wait(15,'hunt','ramp'),
  'cape-stone':keep('cape',14),'cape-ghost':wait(14,'hunt','cape'),'cape-ghost-b':wait(14,'hunt','cape'),'cape-lamp':wait(17,'hunt','cape'),'cape-shade':wait(13,'hunt','cape'),
  'quay-crab':wait(12),'quay-crab-b':wait(12),'quay-drowned':wait(11),'salt-shade':wait(11),'salt-ghost':wait(11),'base-warden':wait(12)}}});
const T=[74,72],DECK=22.2,BASE=+(DECK-floors[2]).toFixed(3),G=i=>+(BASE+floors[i-1]).toFixed(3); // G(n): the floor of the n-th storey

k.sea({levels:{low:0},open:[70,200]});
k.mass([[0,0,30],[50,0,36],[100,0,40],[140,0,34],[180,0,30],[0,26,18],[50,24,27],[100,24,32],[140,24,26],[180,26,22],[0,60,-4],[180,60,14],[0,80,-6],[30,84,-3],[60,96,-3],[110,104,-3],[150,104,-2],[180,96,3],[0,140,-10],[60,140,-10],[120,140,-10],[180,140,-7]]);
k.grain({relief:1.2,swell:.8,rib:1.1,bed:.9});
const plan=[[180,86],[164,85],[150,82],[136,80],[122,82],[110,81],[103,77],[98.6,69],[97,61],[90,51],[76,48],[62,47.4],[48,46],[37,53],[28,64],[18,71],[8,70],[0,66]],shelfLine=[[180,98],[160,98],[142,97],[124,99],[108,98],[94,93],[82,86],[70,86],[58,92],[42,94],[26,88],[12,80]];
const along=(line,x,y)=>{let best={d:Infinity,s:1};for(let i=1;i<line.length;i++){const [ax,ay]=line[i-1],[bx,by]=line[i],dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy))),px=ax+dx*t,py=ay+dy*t,d=Math.hypot(x-px,y-py);if(d<best.d)best={d,s:Math.sign(dx*(y-py)-dy*(x-px))||1};}return best;};
k.form((x,y,z)=>{
  const w=(fbm(x*.09,y*.09,3,37)-.5)*4.4+(fbm(x*.04+4,y*.05,2,67)-.5)*8,a=along(plan,x,y),inside=a.s*a.d+w*.6;
  const top=lerp(22.4,11.5,smooth(x,112,170))-(1-smooth(x,10,60))*7+(y<46?(46-y)*.34:0)+(fbm(x*.05,y*.05,3,13)-.5)*3.6;
  const foot=along(shelfLine,x,y),lie=2.6+(fbm(x*.10,y*.10,3,7)-.5)*2.2-(y-90)*.04,q=lie/.62,step=(Math.floor(q)+smooth(q-Math.floor(q),.66,.96))*.62;
  const bench=step-smooth(foot.s<0?foot.d+w*.7+(ridged(x*.07,y*.07,2,9)-.5)*4:0,8,13.5)*7.5,wall=smooth(inside,-1.6,1.9);
  return lerp(Math.max(bench,-8),Math.max(z*.3+top*.7,top),wall);
});
// The stack on the seaward side of the tower. A gangway goes over to it, and the road goes down it.
k.touch((x,y,z,q)=>{if(q.way<1)return z;const w=(fbm(x*.13,y*.13,3,77)-.5)*2.8,d=Math.hypot((x-44)*.96,y-73)+w,t=1-smooth(d,8.4,11.4);return t>0?lerp(z,DECK-.35+(fbm(x*.16,y*.16,2,3)-.5)*.5,t):z;});
// The basin the cargo boats lay in, cut out of the reef.
k.touch((x,y,z,q)=>{const t=smooth(x,107,111)*(1-smooth(x,133,137))*smooth(y,98.6,100.4)*(1-smooth(y,116,122));return t>0&&!(q.way<1)?lerp(z,Math.min(z,-2.6),t):z;});
k.shelf('camp',[174,64,13.4],{r:5,lip:3}).shelf('gate',[158,66,13],{r:5.4,lip:4});
// 옛 짐길: long straight ramps, a turn, another ramp. Wheels have worn two grooves in it.
k.trail('ramp-1',[[170,65,13.2],[158,66,13],[148,69,13.4],[136,71,15.6],[129,70.4,17.4],[124,68,19]],{half:2.4,shoulder:1.2,paved:true}).shelf('turn',[121,64.4,19.6],{r:4.8,lip:3});
k.trail('ramp-2',[[122.6,60.4,19.6],[128.6,56.4,21.2],[135,52,23.2],[138,46.4,24.6]],{half:2,shoulder:1.2,paved:true}).shelf('pines',[136,42,25],{shape:[{line:[[131,42,4.4],[140,41,5]]}],lip:3}).trail('ramp-3',[[127,41.4,25],[118,43,24.4],[110,48,23.2],[106,54,22.4]],{half:1.8,shoulder:1.2,paved:true});
k.trail('ramp-4',[[117,64.8,19.6],[112,64.6,20.8],[107,64,22.2],[103,64,22.2]],{half:2.2,shoulder:1,paved:true}).shelf('cape',[102.6,62.6,DECK],{shape:[{line:[[105,58,4.2],[102.6,66.4,4.6]]}],lip:2.6});
// Down to the water: the quay where the cargo came in, the salt house, the foot of the tower.
k.trail('down',[[150,71,13.4],[153.6,76,11.6],[152,82,9],[145,86,6.6],[138,89,4.6],[132,92,2.8]],{half:1.9,shoulder:1.1,paved:true}).shelf('quay',[122,93.6,2.2],{shape:[{line:[[132,93.4,3.6],[122,93.6,4.6],[111,92,3.6]]}],lip:3});
k.shelf('salt',[156,95.4,3],{shape:[{line:[[150,94.6,4.6],[161,93.6,6]]}],lip:3}).trail('salt-way',[[134,94.4,2.4],[141,96,2.6],[147,96,3]],{half:1.8,shoulder:1.4});
k.trail('shore',[[108,91,2.2],[101,88,2.8],[96,86,2.4],[90,86,2.2]],{half:1.9,shoulder:1.4,paved:true}).shelf('base',[74,84,BASE],{shape:[{line:[[62,74,9],[62,88,7],[86,88,7],[86,74,9]]},{line:[[66,74,14],[82,74,14]]}],lip:3});
k.trail('stair',[[104,89,2.6],[109.6,87.4,5.4],[115.4,85.4,8.4],[120.8,82,11.4],[124.6,77.4,14.4],[126.6,71.8,17.4]],{half:1.4,shoulder:.9,paved:true});
k.trail('stack-down',[[45,74,DECK],[49.6,78,21],[50.8,83,18.6],[48.4,88,16],[42.6,89.6,13.2],[37,86.8,9.8],[32.6,83,6.8],[30,79.4,4.6],[27,79,3],[24.6,80.6,2.05]],{half:1.5,shoulder:.9}).shelf('stack',[44,72,DECK-.03],{r:5.6,lip:2.4});
k.shelf('cove',[19,83,2],{shape:[{line:[[17,79.4,4.6],[22,87,4.6]]}],lip:3}).trail('strand',[[62,90,2.2],[57,93,2.2],[50,94,2.2],[38,93.6,2.1],[28,90,2]],{half:1.8,shoulder:2});
// Off the road.
k.shelf('look',[104,34,28.6],{r:3.6,lip:3}).trail('look-way',[[124,39,25.2],[116,36,27],[108,34.4,28.4]],{half:1.2,shoulder:1.6});
k.shelf('keepers',[152,43.6,24.8],{r:5.4,lip:3}).trail('keepers-way',[[141,42,25],[146,42.6,24.9],[150,43.6,24.8]],{half:1.3,shoulder:1.4});
k.shelf('pool',[92,97,1.4],{shape:[{line:[[87,97,2.8],[97,97.4,3.2]]}],lip:3}).trail('pool-way',[[99.4,88.6,2.7],[97.6,92.6,1.9],[95,95.4,1.4]],{half:1.2,shoulder:1.4});
k.shelf('lee',[70,54.6,BASE],{shape:[{line:[[60,56,3],[70,54.4,2.8],[86,55.4,3]]}],lip:1.8});
k.shelf('nook',[52,57.6,3.4],{r:3.3,lip:1}).trail('nook-way',[[61,56.6,2.2],[57,57.2,2.8],[53,57.6,3.4]],{half:1,shoulder:.8});
k.shelf('north',[60,36,22],{r:3.6,lip:3}).trail('north-way',[[104,52,22.6],[97,47,22.8],[86,44,22.6],[74,42.4,22.2],[65,38,22]],{half:1.2,shoulder:1.6});
for(const [i,[x,legs]] of [[88.2,0],[94.4,1],[59.8,1],[53.6,0]].entries())k.work('gangway-'+i,[x,T[1]],DECK,{deck:[legs?'act4-gangway-legs':'act4-gangway']},{part:'tower',face:[x+20,T[1]],floor:true,calm:.01});
k.trail('gang-foot',[[102.4,67,DECK],[101.4,72,DECK],[97,72,DECK]],{half:1.8,shoulder:.8}).trail('gang-stack',[[44,72,DECK],[51,72,DECK]],{half:1.7,shoulder:.8});
k.cliffs('slate',{levels:[5.6,12,18],bed:1.05,joint:3.6,bold:1.5,crown:1.2,talus:.9,notch:[2.4,4.2,.8],needles:[
  {at:[30,107],r:3.8,top:11,long:1.4,yaw:20},{at:[23,113],r:2.2,top:5.6,long:1.3,yaw:60},{at:[40,113],r:1.9,top:3.4,long:1.6},{at:[104,112],r:3,top:7.6,long:1.5,yaw:-20},{at:[111,116.6],r:1.9,top:3.8},{at:[138,114],r:2.6,top:5.2,long:1.6,yaw:15},{at:[9,70],r:3,top:12,long:1.3,yaw:-30}],
  where:(x,y)=>y>47,gaps:[[28.4,81,3],[17,76,4],[48,72,3],[101,71.6,3.6]]});
k.reefs('reef',{strike:-10,gap:2.8,size:[.18,.9],sweep:.5,keep:.85,where:(x,y,z)=>z<4&&z>-1.4&&y>88?.85:0});
k.paint((x,y,q,m)=>q.z<4.6&&q.slope<32?'dirt':q.slope>38?'rock':m);

// The tower, and what stands at its foot.
k.work('tower',T,BASE,{body:['act4-plinth']},{part:'tower',face:[74,100],floor:true});
for(const [i,n] of scales.entries())k.work('storey-'+(i+1),T,G(i+1),{body:[i?'act4-storey':'act4-storey-foot']},{part:'tower',face:[74,100],floor:true,scale:n,calm:.01});
k.work('mast',T,BASE+mastFoot,{body:['act4-mast']},{part:'tower',face:[74,100],scale:mastScale,calm:.01});
// 비계. Three flights up the south face, each nearer the wall than the last, and a landing where each one turns.
{let n=0;const up=(from,x0,dir,lane)=>{const s=scales[from-1],run=7.6*s;for(const q of [0,1])k.work('flight-'+n++,[+(T[0]+x0+dir*run*(q+.5)).toFixed(3),T[1]+lane],+(G(from)+3.7*s*q).toFixed(3),{board:['act4-flight']},{part:'tower',face:[T[0]+x0+dir*200,T[1]+lane],floor:true,scale:s,calm:.01});},
  land=(on,x,ys)=>ys.forEach((y,i)=>k.work('landing-'+n++,[+(T[0]+x).toFixed(3),+(T[1]+y).toFixed(3)],G(on),{board:[n%2?'act4-stage':'act4-stage-b']},{part:'tower',face:[T[0]+x,T[1]+200],floor:true,calm:.01})),row=(on,k0)=>Array.from({length:k0},(_,i)=>gallery(on-1)+1.65+i*3.3);
  land(3,-9.26,row(3,3));up(3,-7.6,1,18.1);land(4,9.26,row(4,3));up(4,7.6,-1,14.8);land(5,-8.05,row(5,3));up(5,-6.39,1,11.4);for(const x of [8.04,11.44,14.84])land(6,x,row(6,3));
  // Down to the rock, nine metres at a time.
  const legs=(x,y,z,s=1)=>{for(let h=z-4.1*s;h>BASE+.5;h-=9*s)k.work('legs-'+n++,[+(T[0]+x).toFixed(3),+(T[1]+y).toFixed(3)],+h.toFixed(3),{body:['act4-stage-legs']},{part:'tower',face:[T[0]+x,T[1]+200],scale:s,calm:.01});};
  for(const y of row(3,3).slice(1))legs(-9.26,y,G(3));for(const y of row(4,3).slice(1))legs(9.26,y,G(4));legs(-8.05,row(5,3)[2],G(5));for(const y of row(6,3))legs(14.84,y,G(6));for(const x of [-3.8,0,3.8])legs(x,18.1,G(3)+(x+7.6)*.48);}
{const row=(id,line,z,face)=>{const pts=curve(line,.2);let m=2,n=0;for(let i=1;i<pts.length;i++){m+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);if(m<4.02)continue;m=0;const a=pts[Math.max(0,i-9)],b=pts[Math.min(pts.length-1,i+9)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy),[x,y]=pts[i];k.work(id+'-'+n,[+x.toFixed(2),+y.toFixed(2)],z,{stone:[n%2?'act4-seawall-b':'act4-seawall']},{part:'seawall',face:[x-dy/l*face*9,y+dx/l*face*9],floor:true,calm:.01});n++;}};
  row('quay-f',[[134,97.4],[122,98.6],[110,96.4]],2.18,-1);}
k.prop('names-a','act4-tablets',[66,90.4],{yaw:8}).prop('names-b','act4-tablets',[79,92.4],{yaw:-8}).prop('names-c','act4-tablets-low',[58,86],{yaw:30}).prop('base-gift','act2-offerings',[70.6,91],{yaw:180}).prop('base-stele','act3-stele',[91.6,82],{face:[94,100]}).prop('base-anchor','act4-anchor',[56.6,80],{yaw:50});
k.prop('quay-crane','act4-anchor',[127,90.6],{yaw:20}).prop('quay-house','act4-port-house-dark',[118.6,90],{face:[120,110],scale:.9}).prop('quay-goods','act3-goods-a',[125.4,94.4],{yaw:15}).prop('quay-goods-b','act3-goods-b',[113.6,91],{yaw:-30}).prop('quay-net','act4-net-heap',[131,91.6],{yaw:40}).prop('quay-boat','act4-fisher',[121,103.6],{face:[140,104],pad:false,airborne:true,z:.06}).prop('quay-post','act3-stake',[121,96.8]).prop('quay-post-b','act3-stake',[129,96.6]);
k.prop('salt-house','act4-boathouse',[158,92],{face:[156,110],scale:.9}).prop('salt-pan','act4-salt-pan',[151.4,96.4],{yaw:6}).prop('salt-pan-b','act4-salt-pan',[160,97.4],{yaw:-8}).prop('salt-wood','firewood-stack',[151.4,91.6],{yaw:4});
k.prop('gate-stone','act2-signstone',[161,62.4],{yaw:170}).prop('gate-post','jangseung-worn',[154.6,62.8],{face:[165,66]}).prop('turn-goods','act3-goods-a',[118,61.4],{yaw:30}).prop('turn-lamp','act2-mist-post',[125,63]).prop('cape-lamp-a','act2-mist-post',[107.4,67.4]).prop('cape-lamp-b','act2-mist-post',[104.6,61.4]).prop('cape-cairn','act2-cairn',[108.6,56.4]).prop('knot-a','act4-knot-mark',[121,72.6],{yaw:20}).prop('knot-b','act4-knot-mark',[106.6,69.4],{yaw:-20}).prop('knot-c','act4-knot-mark',[24,80.6],{yaw:40});
k.prop('camp-fire','act2-hideaway',[136,40],{yaw:20}).prop('camp-shoe','act2-straw-shoe',[138.4,42.6],{yaw:70}).prop('camp-rack','act2-drying-rack',[131.6,40],{yaw:10});
for(const [i,[x,y]] of [[151,42.6],[155,43.4],[153,46]].entries())k.prop('keeper-'+i,'act3-mound-low',[x,y],{yaw:i*40,scale:.95});
k.prop('keeper-post','act3-tomb-post',[149.4,46.2]).prop('keeper-pine','act2-cloud-pine',[129.4,43.6],{scale:.8}).prop('look-seat','act2-small-buddhas-rough',[102.4,32.4],{face:[106,60]}).prop('look-pine','act2-cliff-pine-a',[107,32.4],{scale:1.1}).prop('north-stones','spirit_cairn',[58.4,35]).prop('north-pine','act2-cliff-pine-b',[62.6,34],{scale:1.2});
k.prop('stack-shrine','act2-small-buddhas-rough',[42,68.6],{face:[60,76]}).prop('stack-bird','act3-sotdae-a',[41,71],{face:[20,100]}).prop('stack-bird-b','act3-sotdae-b',[41,73.6],{face:[20,100]}).prop('nook-gift','act2-sent-lamp-out',[53,55.4]).prop('nook-things','act2-jars',[51,58.6],{yaw:50,scale:.8}).prop('lee-heap','act4-net-heap',[63,54.6],{yaw:80}).prop('lee-hull','act4-bones',[79,54.8],{yaw:96,scale:.56});
k.prop('pool-basket','cargo_basket',[88,96]).prop('cove-boat','act4-fisher',[25.4,88],{yaw:130}).prop('cove-net','act4-net-heap',[14.6,85],{yaw:20}).prop('cave','act4-sea-cave',[17,76],{face:[18,84],tint:0x8f8d88,pad:false,airborne:true,z:2.05});
k.shelf('far',[40,125,2.4],{r:3.2,lip:4}).crag('far-rock',[36.4,121],[3.6,2.6,3.2],{kind:'shelf',yaw:20});
k.wall('ramp-w1',[[150,65.6],[138,67.6],[126,66.6]],{gaps:[[9,12]]}).wall('ramp-w2',[[129,58],[137,53.4],[141,48]]).wall('gate-w',[[153,61],[158,60],[164,60.6]]).wall('keep-w',[[149.6,37.6],[153,37],[157,37.6]],{style:'fieldstone'}).wall('base-w',[[55,90],[62,92.6],[70,93]],{style:'fieldstone'}).wall('base-w2',[[78,93],[88,91.4]],{style:'fieldstone'}).wall('salt-w',[[148,91.4],[148,94]]);
const open=[[170,65],[158,66],[146,70],[134,71],[122,69],[114,63],[104,62],[125,56],[136,50],[136,42],[126,41],[116,43],[108,50],[104,34],[114,36],[150,44],[96,47],[84,44],[72,42],[60,36],[44,72],[153,76],[150,83]];
k.scatter({id:'pine',of:{pine_a:50,pine_b:50},step:4.2,scale:[.85,1.3],slope:[0,46],way:[4,80],limit:110,density:(x,y,a)=>a.z>12&&!open.some(([u,v])=>Math.abs(x-u)<8&&y-v>-3&&y-v<11)?.6*smooth(fbm(x*.05,y*.05,3,71),.34,.56):0});
k.scatter({id:'cliff-pine',of:{'act2-cliff-pine-a':1,'act2-cliff-pine-b':1},step:7,scale:[.8,1.3],slope:[0,44],way:[2.8,50],limit:22,density:(x,y,a)=>a.z>10&&y>44?.5:0});
k.scatter({id:'wet-stone',of:{'act2-pond-stone-a':2,'act2-pond-stone-b':2,'act2-pond-stone-c':1},step:4.4,scale:[.5,1.2],way:[2.6,60],limit:40,density:(x,y,a)=>a.z<4&&a.z>-.2?.4:0});
k.sow('reed',{poly:[[92,40],[130,30],[156,34],[160,56],[142,58],[112,56],[96,50]],patch:.40,high:.85,way:1.8},{poly:[[150,50],[176,50],[176,82],[150,60]],patch:.4,high:.85,way:2});
k.brush({density:.45}).scree({density:.4});

k.anchors({start:[165,65.4],ramp:[144,69.8],'ramp-up':[131,70.6],turn:[121,64.4],cape:[103.4,63],deck:[84.2,74,DECK],'gallery-w':[63.9,74,DECK],scaffold:[64.7,88,DECK],fourth:[83.3,86,G(4)],'fourth-in':[76,81.4,G(4)],fifth:[65.5,86.6,G(5)],lamp:[86.6,83.2,G(6)],rail:[82.4,88.2,G(6)],'lamp-fire':[87.6,82.4,G(6)],stack:[44,72.6],cove:[20,83],mouth:[17.4,79],exit:[17.4,80],out:'exit',base:[74,92],quay:[123,93.4],'far-rock':[40,125],
  'trace-camp':[135,42.4],'trace-keepers':[151,44],'trace-look':[104,34.4],'trace-salt':[155,95.4],'trace-pool':[92.6,96.8],'trace-lee':[71,54.8],'trace-nook':[54,57.6],'trace-north':[60.4,36.4],'trace-names':[68,92],'trace-shrine':[44,70]});
const foe=(id,at,kind,level,role,look,o={})=>k.actor(id,at,{kind,level,role,look,...o});
foe('ramp-guard',[141,71],'sealGuard',23,'A1',[160,66]);foe('ramp-picks',[138,70.8],'picks',23,'A1',[160,66]);foe('ramp-archer',[127,69.6],'sealArcher',23,'A1',[150,68]);foe('ramp-archer-b',[121,66],'sealArcher',22,'A1',[150,68]);foe('ramp-hound',[132,72],'hound',23,'A1',[156,66]);
foe('cape-stone',[104,60],'stoneLantern',24,'B1',[116,63]);foe('cape-ghost',[107,55.6],'ghost',23,'B1',[116,62]);foe('cape-ghost-b',[101.4,65],'ghost',23,'B1',[116,62]);foe('cape-lamp',[100.6,60.6],'seaLamp',23,'B1',[110,64]);foe('cape-shade',[106,62.6],'shade',23,'B1',[116,62]);
foe('deck-keeper',[85.4,85.4,G(6)],'warden',25,'D1',[80,90],{elite:true,name:'불 꺼진 등지기'});foe('deck-lantern',[72,82,DECK],'lantern',23,'C1',[90,72]);foe('deck-shade',[64.7,86.6,DECK],'shade',23,'C1',[90,72]);foe('climb-ghost',[83.3,87.6,G(4)],'ghost',23,'C2',[66,90]);foe('climb-shade',[65.5,86,G(5)],'shade',23,'C2',[84,86]);
foe('quay-crab',[126,93],'mudCrab',23,'X1',[136,92]);foe('quay-crab-b',[116.6,93.4],'mudCrab',23,'X1',[132,92]);foe('quay-drowned',[121.6,94.6],'drowned',23,'X1',[134,92]);foe('salt-shade',[154,94],'shade',23,'X2',[142,95]);foe('salt-ghost',[159,94.6],'ghost',23,'X2',[142,95]);foe('base-warden',[83,93],'warden',23,'X3',[92,88]);
k.spawn('rise/0',[22,87],{kind:'drowned',level:24,role:'S1'}).spawn('rise/1',[17,85],{kind:'drowned',level:23,role:'S1'}).spawn('rise/2',[30,91],{kind:'mudCrab',level:23,role:'S1'}).spawn('rise/3',[24,83.4],{kind:'ghost',level:24,role:'S1'}).spawn('rise/4',[21,79],{kind:'seaLamp',level:23,role:'S1'});
for(const [id,asset,x,y,z,scale] of [['tower-jars','act2-jars',80.6,82.4,6,.7],['tower-goods','act3-goods-b',65.4,92,3,.7],['tower-gift','act2-straw-shoe',82.6,83,4,1]])k.work(id,[x,y],G(z),{body:[asset]},{part:'tower',face:[x,y+20],scale,calm:.01});
k.work('lamp-cold',[88.9,81.4],G(6),{cold:['firewood-stack',{flag:'beacon',is:false}],fire:['act4-signal',{flag:'beacon',is:true},{scale:.8}]},{part:'tower',face:[88.9,100],scale:.8,calm:.01});
k.actor('npc-far',[40,125],{role:'NPC',look:[70,80]});
k.rest([176.6,62.6,13.4],{name:'짐길 어귀',size:4.6,heading:[150,68]});
k.walk('start','ramp','ramp-up','turn','cape').walk('start','quay','base','cove','exit').walk('stack','cove').walk('turn','trace-camp','trace-keepers').walk('trace-camp','trace-look').walk('cape','trace-north').walk('quay','trace-salt').walk('quay','trace-pool').walk('base','trace-lee','trace-nook').walk('base','trace-names').walk('quay','turn').walk('cape','deck','scaffold','fourth','fifth','lamp','rail').walk('scaffold','gallery-w','stack','trace-shrine').walk('fourth','fourth-in');
await k.build();
