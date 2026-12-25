// 15장 · 거꾸로 흐르는 물, 그리고 운상정. A flooded gallery cut round a great
// wheel; a crack in its wall; and, at the end of the crack, noon over the clouds.
import {chapter,form} from '../act2-kit/kit.mjs';
const {smooth,lerp,ridged,fbm}=form;

const k=chapter({stage:15,title:'거꾸로 흐르는 물',size:[112,146],play:[8,8,104,136],cave:true});

// The works fill the south of the map.
k.cave('works',{floor:0,wall:27,shape:[{line:[[24,122,13],[50,116,18],[80,116,16]]},{line:[[30,99,12],[56,96,14],[82,99,13]]},{line:[[84.6,92,4],[87,82,2.7],[86.4,77,2.6]]}],soft:4,
  roof:{spring:17,crown:29,skylights:[],open:[{line:[[74,46,12],[86,58,12]]}],columns:[[56,98.4,1.6]],teeth:28}});
// The mountain stands to the east and south of the terrace, and nothing else does.
k.form((x,y,z)=>{
  const west=68+8*smooth(y,36,46)*(1-smooth(y,60,68)),m=Math.max(smooth(x+(fbm(x*.05,y*.05,3,15)-.5)*7,west,west+8),smooth(y+(fbm(x*.06,y*.06,3,16)-.5)*7,66,77));
  // Beside the open end of the crack the shoulder toward the drop is low.
  const tall=Math.max(smooth(x+(fbm(x*.09,y*.09,3,18)-.5)*5,85,94),smooth(y,64,76),1-smooth(y,28,38));
  const rock=y>84?z:Math.max(15.4+(15.6+ridged(x*.045,y*.045,3,17)*13)*tall+ridged(x*.13,y*.13,3,19)*2.4,z*smooth(y,78,86));
  return lerp(11.6,rock,m);
});

k.shelf('landing',[23,122,1.4],{r:6.5,lip:4}).shelf('sluice-yard',[81,99,2.2],{shape:[{line:[[75,99,6],[86,99,5.4]]}],lip:2}).shelf('wheel-ledge',[33,97,7.4],{shape:[{line:[[27,97,5.6],[38,96,5.4]]}],lip:1.6}).shelf('stair-head',[91.4,122.6,6.4],{r:5,lip:2.4});
k.trail('quay',[[28,122,1.4],[40,124,.8],[54,123.6,.7],[66,120,.9],[74,112,1.4],[79,104,2.2]],{half:2.2});
k.trail('rock-way',[[22,117,1.5],[16.6,111,3.8],[17.4,103,6],[24,98,7.4]],{half:1.6,shoulder:1.8});
k.trail('over-pipe',[[40,95,7.4],[50,91,6.4],[60,91,4.6],[70,96,2.4]],{half:1.7,shoulder:2});
k.trail('channel',[[84,106,1.8],[88,110,.2],[92.4,112.4,0],[97,114.6,1.8],[98.6,119,4.4],[93.4,122.4,6.4]],{half:1.8,shoulder:2,paved:true});
k.pond('basin',{shape:[{line:[[34,112,4.2],[50,109,6.2],[64,109,4.2]]}],level:-.2,depth:1});

// The crack: sixty paces, one body wide, climbing all the way.
k.trail('narrow',[[84,95.6,2.2],[86.4,86,4],[86.4,77,5.8]],{half:1.5,shoulder:1});
// Its last twenty paces have no roof: the light comes in before the view does.
k.trail('threshold',[[86.4,77,5.8],[86,66,8.2],[84.8,56,10.6],[80,48.6,12.2],[72,42,12.5]],{half:1.8,shoulder:1.2,outside:true});

// 운상정. Granite over nothing.
k.chasm('cloud-void',{shape:[{polygon:[[-6,-6],[66,-6],[66,30],[69,36],[74,45],[76,54],[73,62],[62,70],[-6,70]]}],fall:36,run:5,rough:1.2,soft:3});
k.shelf('sill',[67,40.6,12.5],{shape:[{line:[[71,41.4,3.6],[66,40.4,3.8]]}],lip:2.2,outside:true}).shelf('mirror-ground',[43,35,12.5],{shape:[{line:[[36,34.4,8.4],[47.4,33.4,9]]}],lip:2.6,outside:true}).shelf('pine-foot',[52.6,30.6,12.5],{r:4.6,lip:2.2,outside:true}).shelf('summit-ledge',[26,24.4,13.4],{r:4.4,lip:2,outside:true});
k.trail('to-edge',[[35,34,12.5],[30.6,30.6,12.8],[26.6,27,13.4]],{half:1.8,shoulder:1.6,outside:true});
k.bridge('stone-slab',[63,39.8,12.5],[55,37.6,12.5],{style:'cave-slab'});
k.pond('cloud-pond',{shape:[[42.4,31,2.8],[46.4,30.2,2.4]],level:12.32,depth:.6});

k.twin('sluice-gate',['act2-sluice-gate-closed','act2-sluice-gate-open'],[88.4,110.4],{flag:'drained',yaw:45}).prop('wheel-works','cave-waterwheel',[34,104],{pad:2.4});
k.prop('handle-stump','act2-broken-handle',[81,96.4]).prop('board-a','act2-prop-post',[83,93.4],{yaw:20,state:{flag:'narrow-open',is:false}}).prop('board-b','act2-prop-post',[84.8,93.6],{yaw:-14,state:{flag:'narrow-open',is:false}});
k.prop('pavilion','act2-pavilion',[37,33.6],{face:[42,30]}).prop('cloud-pine','act2-cloud-pine',[53.4,29.6]).prop('outer-wheel','act2-sluice-wheel',[25.4,22.8],{face:[29,27]});
k.prop('go-board','act2-baduk',[37.4,33.2],{pad:false});
k.prop('pond-stone-a','act2-pond-stone-a',[45.6,34.2],{yaw:20}).prop('pond-stone-b','act2-pond-stone-b',[49.2,32.2],{yaw:70}).prop('pond-stone-c','act2-pond-stone-c',[40,34.6],{yaw:-30});

k.prop('quay-lamp','act2-lantern-post',[27.4,119.4]).prop('yard-lamp','act2-lantern-post',[78.2,95.4]).prop('ledge-lamp','act2-lantern-post',[28.6,94.4]);
k.hang({on:'works-roof',count:22});
k.scree({density:.5}).cover().cavern({density:.55}).fungi({density:.4});

k.anchors({start:[22,123],'start-high':[18.4,104,6],sluice:[80.4,98],'narrow-foot':[84.4,94],passage:[85.6,60],cloudsea:[46,36.4],summit:[52,36.6],ungaek:[36.4,34.6],'ungaek-seat':[36.2,32.6],wheel:[27.2,24.6],'cave-mouth':[71,41.6],scratches:[88,108.6],out:[91.6,122.6],exit:'out',
  'trace-axle-hole':[76.4,96.4],'trace-old-hoist':[36,94.4],'trace-pond':[44.4,35.2]});
// Two sheets of falling water hang between the ways in and the sluice.
k.veil('fall-west',[45.6,103],[45.6,127],{z:[-1.6,24],until:'drained'}).veil('fall-east',[67.4,92],[71.4,122],{z:[-.8,24],until:'drained'});
// By the great wheel the water climbs: what crosses it is carried up.
k.veil('climbing',[28.4,107.6],[41.6,106.6],{z:[-.6,10.5],pull:-46,half:1.3,until:'drained'});
k.actor('npc-ungaek','ungaek-seat',{kind:'npc',role:'ungaek',look:[37.4,33.2]});
k.actor('great-wheel',[36.4,100.4],{kind:'waterwheel',level:12,role:'B1',look:[50,104]}).actor('quay-lantern',[56.6,121.6],{kind:'lantern',level:12,role:'A1',look:[40,123]}).actor('quay-shade',[62,117.6],{kind:'shade',level:12,role:'A1',look:[44,122]});
k.actor('pipe-bat',[59.6,90.6],{kind:'bat',level:12,role:'B2',look:[40,95]}).actor('yard-warden',[79.6,101.6],{kind:'warden',level:12,role:'C1',look:[60,116]}).actor('yard-picks',[75.4,103.4],{kind:'picks',level:12,role:'C1',look:[60,118]});
k.spawn('from-water/0',[79,103.6],{kind:'shade',level:12,role:'S1'}).spawn('from-water/1',[88,99],{kind:'shade',level:12,role:'S1'}).spawn('from-water/2',[71.4,108.6],{kind:'mourner',level:12,role:'S1'});
k.rest([102,142,2],{name:'벼랑길 어귀',size:8});
k.walk('start','sluice','narrow-foot','cave-mouth','summit','ungaek','wheel').walk('start-high','sluice').walk('sluice','out');
await k.build();
