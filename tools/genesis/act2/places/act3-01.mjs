// 21장 · two lengths of the town wall with a hole at the bottom: the small door in the corner behind the gate's arm,
// and the place where the town's stream goes out. Both carry the walk of the wall over them, like any other length.
import {block,boulder,iron,Model,pole,rng} from './lib.mjs';
import {ashlar,granite} from './town.mjs';
import {wallTop} from './castle.mjs';

export const postern={half:.92,top:2.35},culvert={half:.95,pier:.55,sole:-2.7,top:-.15};
const F=1.6,B=-1.5;
/** One face from x0 to x1, outward to the field (+z) or to the street (-z). */
const face=(m,q,x0,x1,y,h,field,o={})=>field?ashlar(m,q,[x0,y,F+.02],[x1,y,F+.02],h,{thick:.6,size:[.62,1.25],batter:.02,damp:.3,moss:.16,...o}):ashlar(m,q,[x1,y,B],[x0,y,B],h,{thick:.55,size:[.6,1.1],batter:.02,damp:.2,moss:.22,dark:granite*.9,...o});
/** The two cheeks of a passage and the slabs that roof it. */
const through=(m,q,x,half,y0,y1,courses,wet=.3)=>{
  ashlar(m,q,[x-half,y0,F-.1],[x-half,y0,B+.1],y1-y0,{thick:.3,courses,size:[.6,1.1],batter:0,damp:wet,moss:.12,dark:granite*.86});
  ashlar(m,q,[x+half,y0,B+.1],[x+half,y0,F-.1],y1-y0,{thick:.3,courses,size:[.6,1.1],batter:0,damp:wet,moss:.12,dark:granite*.86});
  for(let i=0;i<4;i++)block(m,q,[x,y1+.2,B+.42+i*.76],[half+.35,.21,.37],{bevel:.1,chips:2,rough:.02,n:[2,1,1],faces:20,dark:granite*q.in(.7,.86),moss:.05});
};
const walk=(m,q)=>{for(let i=0;i<7;i++)for(let j=0;j<4;j++)block(m,q,[-3+(i+.5)*6/7,wallTop-.07,-1.05+j*.70],[.42,.08,.34],{bevel:.12,chips:2,rough:.02,n:[1,1,1],faces:12,blind:[0,-1,0],dark:granite*q.in(.78,.98),moss:.26});};
const lintel=(m,q,x,half,y,field,o={})=>block(m,q,[x,y,field?F-.14:B+.14],[half,.29,.34],{bevel:.12,chips:3,rough:.03,n:[4,1,1],faces:44,dark:granite*1.02,moss:.14,...o});

const door=()=>{const m=new Model(),q=rng(2140),{half:w,top:h}=postern;
  for(const field of [true,false]){
    face(m,q,-3,-w,-.6,h+.6,field,{courses:5});face(m,q,w,3,-.6,h+.6,field,{courses:5});
    lintel(m,q,0,w+.62,h+.29,field);face(m,q,-3,-w-.6,h,.58,field,{courses:1});face(m,q,w+.6,3,h,.58,field,{courses:1});
    face(m,q,-3,3,h+.58,wallTop-h-.58,field,{courses:3});}
  through(m,q,0,w,-.6,h,5);walk(m,q);
  // The sill, hollowed in the middle; what is left of the leaf leans against the cheek inside.
  block(m,q,[0,-.1,F-.35],[w,.12,.3],{bevel:.2,chips:3,rough:.03,n:[3,1,1],faces:30,dark:granite*.9,moss:.05});
  for(let i=0;i<3;i++)pole(m,q,[[-w+.16+i*.02,.02,B+.5+i*.23],[-w+.05,2.0-i*.09,B+.42+i*.23]],.09,.085,{sides:5,dark:.7});
  return {body:m};};
const drain=()=>{const m=new Model(),q=rng(2141),{half:w,pier:p,sole:s,top:h}=culvert,xs=[-w-p/2,w+p/2],e=p/2+2*w;
  for(const field of [true,false]){
    face(m,q,-3,-e,s,h-s,field,{courses:5,damp:.6});face(m,q,e,3,s,h-s,field,{courses:5,damp:.6});
    for(const x of xs)lintel(m,q,x,w+.27,h+.29,field,{damp:.5});face(m,q,-3,-e-.02,h,.58,field,{courses:1});face(m,q,e+.02,3,h,.58,field,{courses:1});
    face(m,q,-3,3,h+.58,wallTop-h-.58,field,{courses:7});
    // The pier splits the water with an edge, not a face.
    block(m,q,[0,(s+h)/2,field?F-.05:B+.05],[p*.42,(h-s)/2,p*.42],{yaw:Math.PI/4,bevel:.1,chips:3,rough:.02,n:[1,3,1],faces:40,dark:granite*.84,damp:.6,moss:.2});}
  for(const x of xs)through(m,q,x,w,s,h,4,.7);walk(m,q);
  // Iron in both mouths. Something went out through the left one.
  for(const [n,x] of xs.entries())for(let i=0;i<5;i++){const u=x-w+(i+.5)*w*2/5,torn=n===0&&i>0&&i<4;
    pole(m,q,torn?[[u,h+.05,F-.5],[u+(i-2)*.12,h-.6,F-.36],[u+(i-2)*.34,h-1.15-i%2*.3,F+.25]]:[[u,h+.05,F-.5],[u+.01,(h+s)/2,F-.5],[u,s,F-.5]],.04,.036,{sides:5,dark:.42,knots:.02});}
  for(let i=0;i<5;i++)boulder(m,2150+i,[q.in(-2.4,2.4),s+.55+q()*.3,F+q.in(.5,1.0)],[q.in(.25,.5),q.in(.2,.34),q.in(.24,.4)],{level:1,moss:.35,dark:.95,damp:.5});
  return {body:m};};
void iron;
const far={rays:20,reach:3,ratios:[.34,.1],errors:[.04,.12],keep:.8};
export default {'wall-postern':{make:door,bake:far},'wall-culvert':{make:drain,bake:far}};
