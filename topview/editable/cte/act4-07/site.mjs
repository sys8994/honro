// The head of the cape: chapters 37 (inside, by night) and 40 (the morning after) stand on the same rock.
// Forty-four metres of wall over the sea. Nobody levelled it: the tower was fitted to the rock, stone by stone.
import {form} from '../act2-kit/kit.mjs';
import {raise} from './tower.mjs';
const {smooth,lerp,fbm,ridged,curve}=form;
export const T=[90,50],BASE=44;
export const size=[180,150],play=[8,8,172,142];

const edge=[[-6,54],[14,60],[30,80],[48,100],[66,112],[88,116],[112,113],[132,103],[150,92],[166,84],[186,80]];
const edgeAt=x=>{for(let i=1;i<edge.length;i++)if(x<=edge[i][0]){const [a,b]=edge[i-1],[c,d]=edge[i];return lerp(b,d,smooth((x-a)/(c-a),0,1));}return 80;};
export function site(k,o={}){
  k.sea({levels:{low:0},open:[20,175]});
  k.mass([[0,0,30],[40,0,50],[90,0,56],[140,0,52],[180,0,40],[0,40,20],[40,40,46],[90,40,45],[140,40,46],[180,40,36],[40,80,44],[90,90,44],[140,80,40],[180,76,26],[0,90,-6],[40,120,-4],[90,130,-8],[140,120,-8],[180,110,-6],[0,150,-9],[90,150,-10],[180,150,-9]]);
  k.grain({relief:1.8,swell:1.0,rib:1.3,bed:1.0});
  k.form((x,y,z)=>{
    const w=(fbm(x*.09,y*.09,3,41)-.5)*7+(ridged(x*.05,y*.05,2,8)-.5)*6,E=edgeAt(x)+w,out=y-E;
    // The head: beds of rock tilted a little to the sea, worn into steps, with tors left standing.
    const dx=Math.abs(x-T[0]),dy=Math.abs(y-T[1]),near=1-smooth(Math.max(dx,dy),31,37);
    const roll=(fbm(x*.045,y*.045,3,12)-.5)*7,tilt=(y-70)*-.045,q=(roll+tilt)/.9,step=(Math.floor(q)+smooth(q-Math.floor(q),.5,.98))*.9,tor=Math.max(0,ridged(x*.075,y*.075,3,55)-.62)*17*smooth(Math.max(dx,dy),36,44);
    const east=smooth(x,126,172)*20,north=Math.max(0,14-y)*.6,head=lerp(BASE+step+tor-east+north,BASE-.12,near);
    // The west cove: a fall of ledges the lamp-keepers cut their way down.
    const c=smooth(62-x,0,16)*smooth(y,80,94),cove=lerp(44,.8,smooth(y+(40-x)*.16+w*.5,90,130)),t=cove/6.4,ledge=(Math.floor(t)+smooth(t-Math.floor(t),.5,.95))*6.4;
    const wall=smooth(-out,-1.4,2.2),foot=-3.2+(fbm(x*.1,y*.1,3,9)-.5)*3-smooth(out,6,20)*5;
    return lerp(lerp(foot,head,wall),Math.max(foot+.6,ledge+(fbm(x*.14,y*.14,3,6)-.5)*1.6),c);
  });
  // The road along the face of the cliff, half cut, half built; and the stair of the keepers, down to the boats.
  k.trail('ledge',[[172,85.4,22.6],[160,90,25.4],[149,96.6,30],[139,104,34.6],[130,108.6,38.4],[121,108.6,41.6],[113,103,44]],{half:2.1,shoulder:.9,paved:true}).shelf('camp',[174,84.6,22.6],{r:4.6,lip:3});
  k.trail('court',[[113,103,44],[104,98,44.3],[95,94,44.5],[90,88,44.4],[90,82,44]],{half:2.6,shoulder:2.4,paved:true});
  k.trail('court-w',[[90,94,44.4],[80,97,44.2],[70,99,44.1],[61,97,43.6]],{half:1.9,shoulder:2.2,paved:true});
  k.trail('keepers',[[61,97,43.6],[52,92,40.2],[42,89,36],[31,90,31],[21,96,26.2],[18,104,22.4],[27,108.6,18.6],[38,109,14.4],[49,111.6,10.4],[54,117,7.6],[46,121.6,4.6],[38,125,2.2],[40,131,1.5]],{half:1.7,shoulder:.9,paved:true}).shelf('landing',[46,133,1.4],{shape:[{line:[[38,132,4],[53,133,4]]}],lip:2.4});
  // Off the road.
  k.trail('grove-way',[[70,97,44],[60,88,44.6],[53,78,45.4],[50,68,46.4]],{half:1.3,shoulder:1.8}).shelf('grove',[46,62,47],{shape:[{line:[[45,57,4.4],[48,67,4]]}],lip:2.4});
  k.trail('hall-way',[[111,101,44],[122,94,43.4],[130,86,42.6],[134,76,42.4]],{half:1.4,shoulder:1.8}).shelf('hall',[137,68,42.4],{shape:[{line:[[133,69,5.6],[145,68,7]]}],lip:2.4});
  k.trail('point-way',[[86,97,44.2],[84.6,101.6,43.6],[82,105.6,42.4],[79,109,41.4]],{half:1.2,shoulder:1.2}).shelf('point',[77,111.4,41.4],{r:3.2,lip:1.6});
  // Inside: living rock round the foot of the post, and the cleft in it that goes down to the sea.
  k.trail('door',[[90,82,44],[90,76,44],[90,66,44.05]],{half:3.4,shoulder:3,paved:true}).trail('root',[[97,56,44],[104,49,43.2],[106,41,41.6],[103,34.6,40.4],[97,32.6,39.6],[91,33,39.3]],{half:1.7,shoulder:.7}).shelf('mouth',[88,33.4,39.2],{shape:[{line:[[85,33.6,4.2],[92,33.6,4]]}],lip:1.2});
  k.cliffs('slate',{levels:[7.4,15.6,24.4,33.6],bed:2.5,joint:6.4,bold:2.1,crown:1.6,talus:.8,notch:[2.4,4.4,.8],needles:[{at:[70,130],r:3.8,top:17,long:1.4,yaw:20},{at:[79,136],r:2.4,top:8,long:1.4},{at:[106,128],r:3.4,top:12,long:1.5,yaw:-20},{at:[142,120],r:4,top:21,long:1.3,yaw:-30},{at:[152,114],r:2.6,top:10,long:1.4},{at:[12,118],r:3.4,top:13,long:1.4,yaw:40}],where:(x,y)=>Math.max(Math.abs(x-T[0]),Math.abs(y-T[1]))>36&&(y>88||x<30)&&(x>24||y<108)});
  k.reefs('reef',{strike:-12,gap:5.4,size:[.3,1.2],sweep:.5,keep:.85,where:(x,y,z)=>z<1.4&&z>-1.6?.8:0});
  k.paint((x,y,q,m)=>Math.max(Math.abs(x-T[0]),Math.abs(y-T[1]))<30.6?(q.slope>16||fbm(x*.13,y*.13,3,33)>.56?'rock':'limestone-dry'):q.slope>36?'rock':q.slope>25&&m==='grass'?'slate-weathered':m);
  const tower=raise(k,T,BASE);

  // What six hundred years of coming here left in front of the door.
  const stand=(id,rows)=>rows.forEach(([asset,x,y,o={}],i)=>k.prop(id+'-'+i,asset,[x,y],{yaw:(i*53)%360,...o}));
  stand('lamp',[['act4-court-lamp',99.4,97.6],['act4-court-lamp',85.2,91.4],['act4-court-lamp',97.6,88.4],['act4-court-lamp',117.6,106.4]]);
  stand('stupa',[['act4-stupa-a',43.4,57.4],['act4-stupa-b',45.4,54.6],['act4-stupa-a',49,56.4],['act4-stupa-c',43,60.4],['act4-stupa-b',50.6,61],['act4-stupa-a',42.6,65.2],['act4-stupa-b',45.6,69.4],['act4-stupa-c',50.6,69.8],['act4-stupa-a',56.4,84.6],['act4-stupa-b',58.4,81.4],['act4-stupa-b',120.4,99.6]]);
  stand('cairn',[['act2-cairn',102.6,95.2],['spirit_cairn',105.4,93.8],['act2-cairn',107.8,97.2],['act2-tally',104,100.8],['spirit_cairn',75,97],['act2-cairn',67.4,100.4],['act2-tally',83.4,96.4],['act2-cairn',87.6,99.8],['spirit_cairn',123.4,96.6],['act2-cairn',63.4,100.6]]);
  stand('stele',[['act3-stele',80.6,89.2,{yaw:4}],['act3-stele-scratched',76.6,94.2,{yaw:-7}],['act3-stele',103.6,88.4,{yaw:-5}]]);
  stand('tablets',[['act4-tablets',108.4,103.4,{yaw:-30}],['act4-tablets-low',101.8,101.8,{yaw:-160}],['act4-tablets',71.6,103,{yaw:196}],['act4-tablets-low',66.8,93.4,{yaw:30}],['act4-tablets-low',97.2,102,{yaw:170}]]);
  stand('gift',[['act2-offerings',83.4,87.2,{yaw:180}],['act2-small-buddhas-rough',74.6,90.4,{yaw:8}],['act2-small-buddhas-rough',106,90,{yaw:-12}],['act2-small-buddhas-rough',52.8,65.6,{yaw:-60}],['act2-offerings',47.6,60.8,{yaw:150}]]);
  // The hall where families slept, burnt out; the wall of its yard; a well.
  stand('hall',[['act3-burnt-house',137,63.4,{yaw:0}],['act2-well',131.4,72.4],['act2-jars',132.8,67.6,{yaw:20}],['act2-drying-rack',128.4,80.4,{yaw:60}],['firewood-stack',134,78.6,{yaw:80}]]);
  stand('bird',[['act3-sotdae-a',80.4,108,{yaw:10}],['act3-sotdae-b',74.6,109,{yaw:-20}],['act2-lantern-post',97.4,94.6,{yaw:30}]]);
  stand('landing',[['act4-port-house-dark',42,129.4,{face:[50,150],scale:.8}],['act4-net-rack',49.6,129.6,{yaw:-8}],['act4-net-heap',35.4,130.6,{yaw:40}],['act2-jars',53.4,130.6,{scale:.8}]]);
  k.wall('hall-w',[[126,90],[128,79],[127,68],[131,60]],{style:'fieldstone',gaps:[[8,12]]}).wall('grove-w',[[40,70],[39,60],[42,51],[51,51.6]],{style:'fieldstone'}).wall('court-e',[[116,99],[112,90],[106,86.6]],{style:'fieldstone'}).wall('court-w1',[[66,88],[75,86.4],[84,85.8]],{style:'fieldstone'});
  const bare=[[172,85],[160,90],[150,96],[139,104],[128,109],[113,103],[100,96],[90,88],[80,97],[66,98],[52,92],[34,90],[50,66],[137,70],[131,84]];
  const free=(x,y)=>Math.max(Math.abs(x-T[0]),Math.abs(y-T[1]))>38&&!bare.some(([u,v])=>Math.abs(x-u)<6&&y-v>-2&&y-v<10);
  k.scatter({id:'pine',of:{pine_a:1,pine_b:1,'act2-cliff-pine-a':1,'act2-cliff-pine-b':1},step:3.8,scale:[.9,1.5],slope:[0,44],way:[2.6,70],limit:130,density:(x,y,a)=>a.z>16&&free(x,y)?.72*smooth(fbm(x*.06,y*.06,3,71),.30,.5):0});
  k.scatter({id:'tor',of:{'act2-pond-stone-a':2,'act2-pond-stone-b':2,'act2-pond-stone-c':1},step:3.6,scale:[.8,1.65],way:[1.3,30],limit:90,density:(x,y,a)=>a.z>8&&Math.max(Math.abs(x-T[0]),Math.abs(y-T[1]))>35?.42:0});
  k.scatter({id:'wet-stone',of:{'act2-pond-stone-a':2,'act2-pond-stone-b':2,'act2-pond-stone-c':1},step:4,scale:[.6,1.5],way:[1.6,60],limit:36,density:(x,y,a)=>a.z<2.4&&a.z>-.4?.5:0});
  k.sow('reed',{poly:[[34,44],[62,44],[62,100],[44,96],[34,78]],patch:.36,high:.8,way:1.4},{poly:[[118,40],[166,40],[168,82],[146,92],[120,96]],patch:.38,high:.8,way:1.4});
  k.brush({density:.8}).scree({density:.7});
  return tower;
}
