// Who waited in the tower, told by what they left on each floor.
import {wallAt} from '../../../src/rebirth/act4/pagoda-plan.mjs';
import {T} from './site.mjs';
const [X,Y]=T;
/** Things people brought in and left, by storey: [asset, x, y from the post, options]. */
let n=0;
export const put=(k,G,storey,rows)=>rows.forEach(([asset,x,y,{at,yaw,...o}={}])=>k.work('in-'+n++,[+(X+x).toFixed(2),+(Y+y).toFixed(2)],G(storey),{body:[asset]},{part:'tower',face:at?[X+at[0],Y+at[1]]:[X+x+Math.sin((yaw??0)*.01745)*50,Y+y+Math.cos((yaw??0)*.01745)*50],scale:o.scale??1,calm:.01}));
const tag='act4-tablets',low='act4-tablets-low';
/** The rooms of the tower, floor by floor. Chapters 37 and 40 walk the same ones. */
export function furnish(k,G){
  const put_=(storey,rows)=>put(k,G,storey,rows);
/** The same by side: along the wall from its middle (+ is south or east), and out from the wall. */
const by=(storey,rows)=>rows.forEach(([asset,side,along,out,{turn=0,...o}={}])=>{const w=wallAt(storey)-.5-out,[x,y,a]=side==='n'?[along,-w,0]:side==='w'?[-w,along,90]:[w,along,-90];put_(storey,[[asset,x,y,{yaw:a+turn,...o}]]);});
const wall='act4-names-wall',worn='act4-names-wall-b',bedA='act4-wait-bed-a',bedB='act4-wait-bed-b',bedC='act4-wait-bed-c',screen='act4-wait-screen',jars='act2-jars',lamp='act3-paper-lamp',meal='act3-soban';
// 1 · where names are given in: the desk by the door, aisles of names under the galleries, bare rock, and a way of flags to the post.
const flag=[];for(let i=0;i<9;i++)for(let j=0;j<7;j++){const x=65.6+i*6.1,y=77.2-j*4.12,way=Math.abs(x-90)<4&&j<5,h=Math.abs(Math.sin(i*12.9898+j*78.233)*43758.5453)%1;if(!way&&(h<.34||j>4&&h<.6||Math.hypot(x-90,y-50)<5.6||x>98&&y<59))continue;flag.push([x+(h-.5)*.12,y]);}
flag.forEach(([x,y],i)=>k.work('flag-'+i,[+x.toFixed(2),+y.toFixed(2)],44.02+(i%3)*.02,{body:['act3-paving']},{part:'tower',face:[x,150],floor:true,calm:2.6}));
for(const [id,a,x,y,o={}] of [['desk','act3-desk',79.4,65.6,{yaw:60}],['desk-shelf','act3-bookshelf',63.6,66,{yaw:90,up:.4}],['desk-shelf-b','act3-bookshelf-b',63.6,70,{yaw:90,up:.4}],['desk-lamp',lamp,81.4,62.8],['desk-fall','act3-bookshelf-fallen',66.4,74,{yaw:20}],['alms','act2-offerings',84,58,{yaw:180}],['alms-b','act2-offerings',96,58.6,{yaw:180}],['buddha','act2-small-buddhas-rough',79,24],['buddha-b','act2-small-buddhas-rough',82.6,24.2],['buddha-lamp','act2-lantern-post',76,28],['buddha-lamp-b','act2-sent-lamp-out',85,25.6],
  ...[[66,56],[66,49],[66,42],[66,35],[71,52],[71,45],[76.4,49],[114,60],[114,53],[114,45.6],[114,38],[109.6,62]].map(([x,y],i)=>['aisle-'+i,i%3===1?worn:wall,x,y,{yaw:90,up:i===5?.45:0}]),
  ['north-a',wall,97,23.4],['north-b',worn,104,23.4],['north-c',wall,111,23.4],['north-d',worn,71,23.4],['low-a',low,86,61,{yaw:30}],['low-b',low,101.6,66,{yaw:-30,up:.35}],['jars',jars,117,66,{yaw:-90}],['jars-b',jars,117,69.6,{yaw:-90}],['net','act4-net-heap',68.4,78,{up:.2}],['anchor','act4-anchor',113,73,{yaw:40,up:.2}],['bones','act4-bones',72.6,29,{yaw:70,scale:.7,up:.4}],['cart','act3-load-cart',106,71,{yaw:120,up:.1}],['bench',meal,77.6,61],['bed-a',bedA,81.6,75,{yaw:20,up:.1}],['bed-b',bedB,78,76.6,{yaw:-10,up:.1}],['shoes','act2-straw-shoe',86.4,75],['shoes-b','act2-straw-shoe',93.8,74.4,{yaw:60}],['shoes-c','act2-straw-shoe',94.6,76.2,{yaw:-30}],['post-lamp','act2-lantern-post',98.4,62.4],['post-lamp-b','act2-lantern-post',80,42,{yaw:120,up:.5}],['post-lamp-c','act2-lantern-post',101.6,75.6,{yaw:200}],
  ...Array.from({length:9},(_,i)=>{const a=(i*40+8)*.01745;return ['vigil-'+i,i%3===2?'act2-sent-lamp-out':'act2-sent-lamp',90+Math.cos(a)*(4+.5*(i%2)),50+Math.sin(a)*(4+.5*(i%2)),{yaw:i*70}];}),['kneel-a','act2-straw-shoe',86.6,55.6],['kneel-b','act2-straw-shoe',91.6,56.2,{yaw:40}],['rock-a','act2-pond-stone-a',85,34,{up:-.3,scale:1.3}],['rock-b','act2-pond-stone-b',81,37.4,{up:.7,scale:1.5}],['rock-c','act2-pond-stone-a',99.6,40,{up:.3,scale:1.4,yaw:80}],['rock-d','act2-pond-stone-b',102.6,46,{up:.3,scale:1.2,yaw:140}],['rock-e','act2-pond-stone-c',84,45.6,{up:.5,scale:1.4}]])
  {const w=(o.yaw??0)*.01745;k.work('nave-'+id,[x,y],44.02+(o.up??0),{body:[a]},{part:'tower',face:[x+Math.sin(w)*50,y+Math.cos(w)*50],scale:o.scale??1,calm:2.2});}
for(const [i,[x,y,z,yaw]] of [[-11,-13,53,25],[11.5,-14,56.6,-35],[10,-13,75,20]].entries())k.work('slung-'+i,[X+x,Y+y],z,{body:['act4-slung-boat']},{part:'tower',face:[X+x+Math.sin(yaw*.01745)*50,Y+y+Math.cos(yaw*.01745)*50],floor:true,scale:1.15,calm:.01});
// 2 · where they waited. A bay to a family, paper between, and the way left open along the rail.
by(2,[[bedA,'w',15,3.2],[bedB,'w',12.4,3.2],[meal,'w',9.6,3],[screen,'w',8,2.6,{turn:90}],[bedB,'w',4.6,3],['act3-goods-b','w',1.6,1.8],[screen,'w',-.6,2.6,{turn:90}],[bedC,'w',-3.6,2.2],[bedC,'w',-6.2,2.2],[jars,'w',-9,1.8],[lamp,'w',2.4,4.6],
  ['act3-tag-rack','n',-23,1.4],[bedA,'n',-17,3],[bedA,'n',-14.4,3],[meal,'n',-12,3.6],[screen,'n',-9.6,2.6,{turn:90}],['act2-drying-rack','n',-6,1.8],[bedB,'n',-3,3],[lamp,'n',-.6,3.6],[screen,'n',1,2.6,{turn:90}],['act3-goods-a','n',4,1.8],[bedC,'n',7,2.4],[bedA,'n',10,3],[screen,'n',12.4,2.6,{turn:90}],['act2-tools','n',16,1.6],['cargo_basket','n',19,1.4],[jars,'n',22.6,1.6],
  [bedB,'e',-15,3],[bedA,'e',-12.2,3],[screen,'e',-9.6,2.6,{turn:90}],[meal,'e',-7,3.4],['act2-set-table','e',-3.4,3],[lamp,'e',-1,4.2],['act3-goods-b','e',1.6,1.8],[screen,'e',3.8,2.6,{turn:90}],[bedC,'e',6.6,2.4],['act3-tag-rack','e',10,1],['act2-straw-shoe','e',12,3],[jars,'e',15,1.6],[bedA,'e',18.4,3]]);
// 3 · the names of the sea. Walls of them, and lamps for the ones who come to read.
by(3,[[wall,'w',18,.8],[wall,'w',11.4,.8],[worn,'w',4.8,.8],[wall,'w',-1.8,.8],[wall,'w',-8.4,.8],[wall,'w',12,4],[worn,'w',5,4],[wall,'w',-13,4],[lamp,'w',8.4,5.6],['act2-offerings','w',1,3.4],[low,'w',-17,3,{turn:20}],['act2-sent-lamp','w',-.8,3],
  [wall,'n',-17,.8],[wall,'n',-10.4,.8],[worn,'n',-3.8,.8],[wall,'n',2.8,.8],[wall,'n',9.4,.8],[worn,'n',16,.8],['act2-offerings','n',-1,3],['act2-sent-lamp','n',-3.4,2.8],['act2-sent-lamp','n',1.6,2.8],[lamp,'n',6,3.4],[lamp,'n',-12,3.4],['act3-bookshelf-fallen','n',21,2.4,{turn:-20}],
  [wall,'e',-14,.8],[wall,'e',-7.4,.8],[worn,'e',-.8,.8],[wall,'e',5.8,.8],[wall,'e',12.4,.8],[wall,'e',8,4],[worn,'e',-16,4],[lamp,'e',3,5],['act2-offerings','e',-3,3.2],[low,'e',18,3,{turn:-20}],['act3-stone-man','e',20,1.6]]);
put_(3,[['act2-hoist-axle',-3.6,-6.8],['cargo_basket',-6.8,-6.6]]);
// 4 · 저문골. Tags in one hand, all of a morning; and a rack that is newer than the rest.
by(4,[[wall,'e',-13,.8],[wall,'e',-6.4,.8],[wall,'e',.2,.8],['act3-spoons','e',5,1.8],[lamp,'e',-3,3.4],['act2-offerings','e',-9,3],[bedC,'e',9,2.4],[jars,'e',13,1.6],['act3-goods-a','e',17,1.8],
  [wall,'n',11,.8],[wall,'n',4.4,.8],[tag,'n',-1.6,2],[tag,'n',-6,2],[lamp,'n',1.2,3.4],[low,'n',-11,2.4],[worn,'n',-15,.8],['act2-sent-lamp','n',7,3],
  ['act2-offerings','w',-9,2.6],['act3-desk','w',2,2.4],['act3-bookshelf','w',-2,1],[lamp,'w',5,2.6],['act2-bell-rack','w',11,1.8],['act2-bell-rack','w',14,1.8],['act2-tools','w',18,1.6],[jars,'w',-16.4,1.6],[bedB,'w',-13,2.6],['act2-straw-shoe','w',-11.4,3.4,{turn:30}],
  [screen,'e',-16.4,2.4,{turn:90}],['act2-drying-rack','e',20.6,1.8],['act2-sent-lamp-out','e',14.6,2.6],['act2-sent-lamp-out','e',15.2,3.2]]);
// 5 · the keeper's: a bed that has been made, one bowl, and oil for a fire nobody asked for.
by(5,[[bedC,'w',5.6,2.4],[meal,'w',2.6,3],['act3-desk','w',11,2.2],['act3-bookshelf','w',14.4,1],['act3-bookshelf-b','w',17,1],[lamp,'w',12.6,4],[jars,'w',-1,1.6],[jars,'w',-4,1.6],['firewood-stack','w',-9,1.8],['firewood-stack','w',-13,1.8],[screen,'w',8,2.4,{turn:90}],
  ['act2-hoist-axle','n',-3,2.6],['cargo_basket','n',-2,1.6],['cargo_basket','n',0,1.4],['firewood-stack','n',5,1.8],['firewood-stack','n',9,1.8],[jars,'n',13,1.6],['act2-tools','n',16.6,1.4],
  [jars,'e',-12,1.6],[jars,'e',-9,1.6],['act3-goods-a','e',-4,1.8],['act2-sent-lamp-out','e',0,2],['act2-sent-lamp-out','e',2,2.6],[low,'e',6,2.4],['act2-drying-rack','e',11,1.8],['act4-net-heap','e',14.6,2.2,{turn:20}],['firewood-stack','e',18,1.8],['firewood-stack','e',20.8,1.8],['act4-net-rack','n',-13.6,1.4],['act2-set-table','n',-9.4,2.4],['act2-sent-lamp-out','w',19.4,2.2]]);
// 6 · the lamp floor, in both chapters: wood stacked out of the weather, a watch's bed on the lee side, and along the seaward rail
// the small lamps of those who climbed up to look for one boat.
put_(6,[['firewood-stack',-17.4,-7,{yaw:90}],['firewood-stack',-17.4,-3.6,{yaw:90}],['firewood-stack',17.4,-5,{yaw:-90}],['act2-hideaway',-17,9.6,{yaw:90}],[meal,-14.8,7.8],[screen,-17,12.4,{yaw:0}],
  ['act2-hoist-axle',-13.4,-17.2],['act2-tools',12.4,-17.2],['act2-axle',17,11,{yaw:-90}],['act4-net-heap',16.4,15,{yaw:-60}],[jars,-16.6,16.4,{yaw:90}],
  ...[-10.6,-9.4,-8.7,-6.1,-4.9,-1.6,-.7,2.4,4.4,5.3,6.1,9.2,10.4].map((x,i)=>[i%5===2?'act2-straw-shoe':i%7===3?'act2-sent-lamp':'act2-sent-lamp-out',x,17.2+(i%3)*.35,{yaw:i*47}]),['act2-offerings',.8,16.9,{yaw:180}]]);
}
