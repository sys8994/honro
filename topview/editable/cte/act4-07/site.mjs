// The head of the cape: chapters 37 (inside, by night) and 40 (the morning after) stand on the same rock.
// Forty-four metres of wall over the sea. Nobody levelled it: the tower was fitted to the rock, stone by stone.
import {form} from '../act2-kit/kit.mjs';
import {clefts} from '../landform/relief.mjs';
import {blockOf,skin} from '../act2-kit/cliff.mjs';
import {raise} from './tower.mjs';
const {smooth,lerp,clamp,fbm,ridged,noise,hash,curve,nearest,footprint}=form;
export const T=[90,50],BASE=44;
export const size=[180,150],play=[8,8,172,142];

// The cape as the sea has left it. Its brow; the floor of rock the waves have planed at its foot; and one joint
// that has opened right into it, under the court: the first landing, where the timbers of the tower came ashore.
const BROW=[[30,-12],[21,6],[18,22],[21,38],[27,50],[29,64],[28,78],[33,88],[46,94],[55,103],[60,112],[70,117.6],[82,118],[89,119],[101,119.4],[110,116.6],[121,111],[133,106.6],[144,99.6],[156,94.6],[167,89],[196,82],[196,-12]];
const FLOOR=[[6,86],[4,104],[5,122],[9,134],[20,139],[31,137],[40,136.6],[52,136],[60,133],[69,133],[80,130.6],[92,131],[103,131.6],[113,128],[125,126.4],[136,122],[147,115],[150,104],[120,96],[60,96],[30,86]];
const SLOT=[[98,140,8],[96.4,128,6.6],[94.6,118,5.2],[93.4,109,3.6]],WATER=[[98,142,3.4],[96.6,128,2.2],[96,118,1.7],[95.4,111.6,1.2]];
const SPRING=[[153.6,26,41.1,2.4,3,.8],[153.8,33,41.1,2.2,3,.8],[154,36,40.2,1,2.4,.36],[154.6,41,40.2,1,2.4,.36],[155.2,43.6,38.8,1,2.4,.36],[156,50,38.8,1,2.4,.36],[156.8,53,37,1,2.4,.36],[157.6,61,37,1.1,2.4,.4],[158.4,64.6,30.4,1.6,1.4,.6]];
const PIT=[[147,72],[151,67.6],[156,66],[163.6,65],[164.6,74],[163,82.4],[156,84],[148.6,84]];
// Where the current turns and puts down what it carried: a bowl the sea has eaten, open to the south-west, with a bench of rock at its back.
const BOWL=[[5,100.6],[10,98.4],[14,99.4],[14.4,108.4],[11.2,111.6],[9.4,118],[2.6,118],[2.4,108]];
/** Living rock the first builders left standing on the tower's own floor: how much above the paving. */
export const nave=(x,y)=>{let h=0;for(const [a,b,p,q,t,seed] of [[86,22.4,10,2.7,1.35,3],[110.6,28.6,5.4,4.6,2.7,5],[67.4,29.6,3,3.6,1.5,9]]){const e=Math.hypot((x-a)/p,(y-b)/q)+(fbm(x*.3,y*.3,2,seed)-.5)*.5,u=t*(1-smooth(e,.3,1.05))/.45,n=Math.floor(u);h=Math.max(h,(n+smooth(u-n,.5,.95))*.45);}return h;};
const ledge=.9;
/** Rock below a way: not one sheer sheet but falls of uneven height, with room on each for grass and a pine. */
const fall_=(out,x,y)=>{const h=out*(1.55+1.5*noise(x*.09,y*.09,73)),u=h/6.2+fbm(x*.05,y*.05,2,75)*2.2,n=Math.floor(u),broken=smooth(fbm(x*.06,y*.06,2,77),.36,.56);return h+(n+smooth(u-n,.42,.92)-u)*6.2*broken*smooth(h,0,5);};
/** What the sea has cut off and not finished with: foot, half width, height, how much longer than wide, turn; 1 where only the beds are left, broken off and tipped. */
const STACKS=[[83.6,141,3,13,1.5,70],[78.6,143.6,1.8,5,1.4,20,1],[107.4,138.4,3.6,16,1.5,-20],[112.6,140.6,1.9,6,1.3,40,1],[144,124.6,4.2,22,1.4,-30],[152,120.4,2.9,8.6,1.5,24,1],[62,141.4,2.4,6.4,1.6,10,1],[6,139.4,2.6,9,1.4,50],[163,112.4,3,10.5,1.5,-40,1],[150,136,3,2,1.4,0]];
/** A low stack: a broad crown broken along its beds, one side higher than the other, and what fell off it standing against the foot. */
const stub=(t,u,v,e,x,y)=>{const lean=t*(.86+.26*v-.12*u),q=lean/1.15+(fbm(x*.3,y*.3,2,93)-.5)*.7,crown=(Math.floor(q)+smooth(q-Math.floor(q),.6,.95))*1.15,side=v<0?1:.0,body=lerp(crown,-4,.4*smooth(e,-.35,.35)+.6*smooth(e,.55+side*.5,1.35+side*.5));
  return Math.max(body,lerp(t*.46+(fbm(x*.5,y*.5,2,95)-.5)*1.2,-4,smooth(Math.hypot(u+.95,v+.5)-.62+(fbm(x*.4,y*.4,2,97)-.5)*.5,-.1,.45)));};
/** The road under the tower, and what lies below it. */
const LEDGE=[[172,85.4,22.6],[160,90,25.4],[149,96.6,30],[139,104,34.6],[130,108.6,38.4],[121,108.6,41.6],[113,103,44]],BAY=[140.8,107.2,34.4,2.7];
const STRAND=[[52,131.4,1.5],[59,127.6,1.8],[66,125.4,2.1],[74,124,2.2],[82,124.6,1.9],[89.6,125.4,1.9]];
const SPILL=[[160,79.4,30.85,1.1,1],[160.2,82.2,30.85,.8,1],[160.6,84.3,24.7,1.3,1.1],[160.8,86.2,24.7,1.2,1]];
/** Its face between the road and the stair from the sea: how far each part stands out (+) or is eaten back (-): [x, half width, how much]. */
const FACE=[[160.6,4.4,.30],[153.6,1.7,-.34],[147,4.6,.20],[136.6,2.9,.34],[131.6,1.5,-.26]];
/** Ways cut into the face, from the top down. `free`: the hill does not bend to them, they are cut into it. */
const cut={
  keepers:[[61,97,43.6],[52,92,40.2],[42,89,36],[31,90,31.2],[21.6,95.4,26.6],[17,103,22.8],[20,107.4,20.4],[27,108.8,17.8],[38,109,14.4],[49,111.6,10.4],[54,117,7.6],[46,121.6,4.6],[37.4,125.4,2.2],[36.8,130.6,1.5]],
  'west-stair':[[34.4,43,44.4],[30.4,42.2,43.4],[26.8,45,41.4],[25,50,39.2],[24,56,36.2],[23,62,33.6],[23.6,70,31],[24,79,28.8],[24,88,27.4],[22.4,93,26.6]],
  eyrie:[[61,98,43.6],[60.4,103,41.4],[60.6,108,38.9],[62.6,112,36.8],[65.4,114.4,35.6]],
  'sea-stair':[[134,117.4,3.6],[141.6,114.6,6.7],[149.6,111,10.5],[155.2,107,13.4],[160,103,15.6],[165.4,98.8,18],[170.4,93.8,20.8],[171.4,88.8,22.4]],
  'low-west':[[11.6,102,2.3],[11,94,5.4],[11.2,84,9.8],[11.8,75,13.8],[13.2,68,16.6],[16.2,65.4,18],[18.8,69,19.6],[18.6,77,22.6],[18,84,25],[18.8,90,26.6],[20.6,93,26.6]],
};
/** A stone squared by hand, its edges knocked. */
const squared=([x,y,z],[a,b,h],yaw=0,tip=0)=>{const w=yaw*Math.PI/180,c=Math.cos(w),s=Math.sin(w),p=[],put=(u,v,t)=>p.push(...[x+u*c-v*s,y+u*s+v*c,z+t+u*tip].map(q=>Math.round(q*100)));
  for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){put(u*a/2,v*b/2,-.7);put(u*a/2,v*b/2,h-.09);put(u*(a/2-.08),v*(b/2-.08),h);put(0,0,h);put(0,0,-.7);}return {ring:5,count:4,wrap:true,points:p};};
/** Steps laid on a way from metre a to metre b of it, a flight at a time: each as long as the bank wants it, some long since gone over the edge. */
const flights=(k,id,line,a,b,gone=[],wide=.94)=>k.lay(()=>{const run=curve(line,.2),rows=[];let m=0;run.forEach((p,i)=>rows.push([p[0],p[1],m+=i?Math.hypot(p[0]-run[i-1][0],p[1]-run[i-1][1]):0]));const at=v=>rows.find(q=>q[2]>=v)??rows.at(-1);
  for(let v=a,i=0,was;v+2.4<b;i++){let p=at(v),q=at(v+2.28);const turn=()=>Math.atan2(q[1]-p[1],q[0]-p[0]),bend=was===undefined?0:Math.abs(turn()-was);if(bend>.03){v+=2*Math.min(bend,1);p=at(v);q=at(v+2.28);}was=turn();const f=k.ground(p[0],p[1]),g=k.ground(q[0],q[1]),[lo,hi,zl,zh]=f<g?[p,q,f,g]:[q,p,g,f],rise=zh-zl;v+=2.3+(i%3===2?.8:.16);
    if(gone.includes(i)||rise<.5)continue;
    k.prop(id+'-'+i,'land-field-steps-low',[(lo[0]+hi[0])/2,(lo[1]+hi[1])/2],{face:[lo[0]*2-hi[0],lo[1]*2-hi[1]],axes:[+(wide+.12*hash(i,1,a+7)).toFixed(2),+(rise/1.2).toFixed(2),1],pad:false,airborne:true,floor:true,z:+(zl-rise/6+.06).toFixed(2)});}});
export function site(k,o={}){
  k.sea({levels:{low:0},open:[180,152]});
  k.mass([[0,0,41],[0,60,42],[0,110,42],[90,-6,43],[140,0,41],[180,0,33],[180,40,30],[180,76,25.6],[180,110,20],[90,40,45],[90,112,42.6],[58,100,43.4],[40,90,42],[90,150,40],[130,112,37],[40,150,40]]);
  k.grain({relief:1.5,swell:.9,rib:1.2,bed:.9});
  const brow=footprint([{polygon:BROW}]),floor=footprint([{polygon:FLOOR}]),quarry=footprint([{polygon:PIT}]),bowl=footprint([{polygon:BOWL}]),slot=curve(SLOT,.8),water=curve(WATER,.8),run=curve(SPRING.slice(0,8),.8),ways=Object.values(cut).map(p=>curve(p,.8));
  k.form((x,y,top)=>{
    const dx=Math.abs(x-T[0]),dy=Math.abs(y-T[1]),far=Math.max(dx,dy),near=1-smooth(far,31,36);
    // The head: beds of rock tilted a little to the sea, worn into steps, with tors left standing.
    const roll=(fbm(x*.045,y*.045,3,12)-.5)*5,q=roll/.9,step=(Math.floor(q)+smooth(q-Math.floor(q),.5,.98))*.9,tor=Math.max(0,ridged(x*.075,y*.075,3,55)-.66)*15*smooth(far,38,44)*smooth(y,12,20)*smooth(fbm(x*.034+3,y*.034,2,57),.46,.60);
    const head=lerp(top+step+tor-.8,BASE-.12+(far<29.4?nave(x,y):0),near);
    // The face goes down in one, two or three falls, with grass and pines on what is left between them.
    const w=(fbm(x*.10,y*.10,3,41)-.5)*5+(ridged(x*.047,y*.047,2,8)-.55)*6,d=brow(x,y)+w*smooth(far,33,40);
    const b0=4.4*smooth(fbm(x*.055,y*.055,2,61),.46,.62),b2=3.6*smooth(fbm(x*.06+7,y*.06,2,63),.42,.60),s1=.18+.22*noise(x*.05,y*.05,65),s2=.30;
    // East, under the road, the face lies back: it has room for turf and pines.
    const east=smooth(x,106,114)*(1-smooth(x,142,152)),lie=1+.6*east,b1=b0+2.8*east,fall=s1*smooth(d,-1.2,-1.2+1.8*lie)+s2*smooth(d,.6*lie+b1,2.2*lie+b1)+(1-s1-s2)*smooth(d,2.2*lie+b1+b2,4.4*lie+b1+b2);
    // At its foot a floor of rock, planed off a little above the tide.
    const fd=floor(x,y)+(fbm(x*.13,y*.13,3,9)-.5)*6,bed=1.35+(fbm(x*.12,y*.12,3,19)-.5)*1.9,u=(bed+x*.03+y*.012)/.42,flat=bed+((Math.floor(u)+smooth(u-Math.floor(u),.55,.95))-u)*.42*.8,foot=lerp(flat+1.2*smooth(d,9,4),-4,smooth(fd,-1.6,3.4));
    // The west cove: a fall of ledges the lamp-keepers cut their way down.
    const c=smooth(60-x,0,13)*smooth(y,84,96)*smooth(x,8,18),cove=lerp(43,1,smooth(y+(40-x)*.16+w*.5,90,130)),t=cove/6.4,shelf=(Math.floor(t)+smooth(t-Math.floor(t),.5,.95))*6.4+(fbm(x*.14,y*.14,3,6)-.5)*1.6-9*smooth(fd,-2,3);
    let z=lerp(lerp(head,foot,fall),Math.max(foot,shelf),c);
    // What carries a way along the face: rock left standing below it, and the slope it was cut from above.
    for(const line of ways){const q=nearest(line,x,y);if(q.d>15)continue;const up=brow(x,y)<brow(q.row[0],q.row[1])-.2,out=Math.max(0,q.d-1.9-ledge*1.2-3.2*Math.max(0,ridged(x*.13,y*.13,2,71)-.5));z=Math.max(z,q.row[2]-(up?.10*q.d:fall_(out,x,y)));}
    // The quarry: courses taken out one behind another, and the lowest left to the water.
    const p=quarry(x,y)+(noise(x*.35,y*.35,85)-.5)*.9;
    const b=nearest(run,x,y);if(b.d<9)z=lerp(Math.max(z,b.row[2]+.5),z,smooth(b.d,5,9));
    if(p<13){const m=p/3.1,n=Math.floor(m);z=p<0?31.4:Math.min(p<5?lerp(Math.max(z,31.4),z,smooth(p,1,5)):z,31.4+2.9*(n+smooth(m-n,0,.28)));}
    const w0=bowl(x,y)+(noise(x*.4,y*.4,91)-.5)*1.4;
    if(w0<2.4){const out=smooth(y-x*.5,103.6,110),bench=.5*smooth(102.6-(x-6)*.34-y,-.3,.2)*(1-smooth(x,10,10.8));z=Math.min(z,lerp(lerp(2.12+bench,-.7,out*(1-smooth(x,9.6,11.6))),z,smooth(w0,0,2.4)));}
    // The slot.
    const g=nearest(slot,x,y),e=g.d-g.row[2]+(fbm(x*.2,y*.2,3,81)-.5)*1.8;
    if(e<3){const deep=nearest(water,x,y),low=lerp(-1.9,1.75+(fbm(x*.3,y*.3,2,83)-.5)*.5,smooth(deep.d-deep.row[2],-.2,.9));z=Math.min(z,lerp(low,z,smooth(e,0,1.5)));}
    for(const [sx,sy,r,t,long,turn,low] of STACKS){const a=turn*Math.PI/180,u=((x-sx)*Math.cos(a)+(y-sy)*Math.sin(a))/long,v=(y-sy)*Math.cos(a)-(x-sx)*Math.sin(a),e=Math.hypot(u,v)-r+(fbm(x*.34,y*.34,2,87)-.5)*r*1.1;if(low){z=Math.max(z,stub(t,u/r,v/r,e,x,y));continue;}if(e<3)z=Math.max(z,lerp(t*(1+.16*v/r)+(fbm(x*.4,y*.4,2,89)-.5)*1.6,-4,.52*smooth(e,-1.1,.5)+.48*smooth(e,.9,2.4)));}
    return z;
  });
  k.field(((f=clefts({yaw:72,gap:9,half:.9,deep:2.3,cross:.35,seed:5,floor:-1.4,where:(x,y,z)=>smooth(z,.2,.8)*(1-smooth(z,2.8,3.6))*smooth(y,96,104)}))=>(z,{nx,ny,X,Y,way})=>{for(let j=0,q=0;j<ny;j++)for(let i=0;i<nx;i++,q++)z[q]=f(X(i),Y(j),z[q],{way:way[q]});})());
  // What stands under the look-out does not reach over the way along the foot: from there one looks up the whole face.
  k.field(((foot)=>(z,{nx,ny,X,Y})=>{for(let j=0,q=0;j<ny;j++)for(let i=0;i<nx;i++,q++){const x=X(i),y=Y(j);if(x<56||x>79.5||y<120||y>133)continue;const n=nearest(foot,x,y),s=y>n.row[1]?n.d:-n.d,low=2.3+(fbm(x*.3,y*.3,2,321)-.4)*2.4;
    if(z[q]>low)z[q]=lerp(z[q],low,smooth(s,-3,-1.2)*smooth(x,56,58.6)*(1-smooth(x,77,79.4)));}})(curve(STRAND,.8)));
  // Below the road: a few great buttresses of unequal width, a gully that goes the whole way down, and two beds that carry turf.
  k.field(((up,low)=>(z,{nx,ny,X,Y,way})=>{for(let j=0,q=0;j<ny;j++)for(let i=0;i<nx;i++,q++){const x=X(i),y=Y(j);if(x<125||x>171||y<87||y>121)continue;
    const a=nearest(up,x,y),b=nearest(low,x,y);if(y<a.row[1]||y>b.row[1]||a.d>16||b.d>16)continue;
    const du=Math.max(0,Math.min(a.d-2.5,Math.hypot(x-BAY[0],y-BAY[1])-BAY[3])),dl=Math.max(0,b.d-1.9);const lip=.55*Math.min(du,1.7);let v=Math.max(0,du-1.4)/(Math.max(0,du-1.4)+dl+.01);
    for(const [c,w,o] of FACE)v-=o*Math.exp(-(((x-c-(y-104)*.25)/w)**2))*smooth(v,0,.25)*(1-smooth(v,.7,1));
    v+=(noise(a.m*.11,3,311)-.5)*.16*smooth(v,.05,.3)*(1-smooth(v,.8,1))+(fbm(x*.2,y*.2,2,313)-.5)*.07;
    const s1=.34+.18*noise(a.m*.07,9,315),e=.48+.16*(noise(a.m*.09,5,317)-.5),p=s1*smooth(v,-.04,e-.08)+.1*smooth(v,e-.1,e+.12)+(.9-s1)*smooth(v,e+.04,1.04);
    z[q]=lerp(z[q],lerp(a.row[2]-.1-lip,b.row[2]+.7*Math.min(dl,1.6),p)+(fbm(x*.3,y*.3,2,319)-.5)*.9*smooth(v,.1,.3)*(1-smooth(v,.85,1)),smooth(x,125,130)*(1-smooth(x,166,171)));}
  })(curve(LEDGE,.8),curve([[117,122,2],[126,120,2.6],...cut['sea-stair']],.8)));
  // Out of sight under the tide the bottom is one level floor.
  k.touch((x,y,z)=>z<-1.5?lerp(z,-3.4,smooth(z,-1.5,-2.4)):z);
  // The sills of the upper pools stop at their own banks, short of the ways on either side.
  k.touch((x,y,z)=>x>161&&y>59&&y<61.4?Math.min(z,34.8-(y-59)*.55):x>164&&x<167&&y>31.4&&y<33?Math.min(z,38.4-(y-31)*.3):x>148.2&&x<151&&y>61&&y<63.1?Math.min(z,36.4-(y-60.8)*.5):z);
  // Nor does the pool under the spill lift the road that goes by it.
  k.touch(((road,graves,run)=>(x,y,z)=>{if(x<152||x>177||y<76||y>97||nearest(run,x,y).d<2.1)return z;const a=nearest(road,x,y),b=nearest(graves,x,y);
    if(a.d<3)return Math.min(z,a.row[2]);if(b.d<2)return Math.min(z,b.row[2]);if(Math.hypot(x-174.4,y-85)<4)return Math.min(z,22.7);
    return x>165&&y>79&&y<92?Math.min(z,lerp(a.row[2],31,smooth(a.d,3.2,7)*(1-smooth(x,166,169.6)))):z;})(curve(LEDGE,.8),curve([[168.4,64,31.2],[169.6,73,27.2],[171,81,22.9],[172.6,84.6,22.6]],.8),curve(SPILL,.6)));
  // The road along the face of the cliff, half cut, half built; and the stair of the keepers, down to the boats.
  k.trail('ledge',LEDGE,{half:2.1,shoulder:.9,paved:true}).shelf('camp',[174,84.6,22.6],{r:4.6,lip:3});
  // Where the road turns out over the surf; and where the wall stands back and the pool of the quarry comes over its lip.
  k.shelf('bay',BAY.slice(0,3),{r:BAY[3],lip:1.1,free:true}).shelf('wayside',[164.2,85.4,24.3],{r:2,lip:1,free:true});
  k.beck('spill',SPILL,{depth:.36});
  k.trail('court',[[113,103,44],[104,98,44.3],[95,94,44.5],[90,88,44.4],[90,82,44]],{half:2.6,shoulder:2.4,paved:true});
  k.trail('court-w',[[90,94,44.4],[80,97,44.2],[70,99,44.1],[61,97,43.6]],{half:1.9,shoulder:2.2,paved:true});
  k.trail('keepers',cut.keepers,{half:1.7,shoulder:.9,paved:true,free:true}).shelf('hairpin',[53,116.8,7.9],{r:1.8,lip:.8,free:true}).shelf('landing',[46,133,1.4],{shape:[{line:[[38,132,4],[53,133,4]]}],lip:2.4,free:true});
  // Off the road.
  k.trail('grove-way',[[70,97,44],[60,88,44.6],[53,78,45.4],[50,68,46.4]],{half:1.3,shoulder:1.8}).shelf('grove',[46,62,47],{shape:[{line:[[45,57,4.4],[48,67,4]]}],lip:2.4});
  k.trail('hall-way',[[111,101,44],[122,94,43.4],[130,86,42.6],[134,76,42.4]],{half:1.4,shoulder:1.8}).shelf('hall',[137,68,42.4],{shape:[{line:[[133,69,5.6],[140.4,68,5.6]]}],lip:2.2});
  k.trail('point-way',[[86,97,44.2],[84.6,101.6,43.6],[82,105.6,42.4],[79,109,41.4]],{half:1.2,shoulder:1.2}).shelf('point',[77,111.4,41.4],{r:3.2,lip:1.6});
  // Round the head. West: the prow where fire was kept before there was a tower, and a stair down the weather side.
  k.trail('prow-way',[[45,57,46.8],[41,53,46],[36,48,44.6],[33,38,44.4],[32,28,45.2],[33.4,23,46]],{half:1.2,shoulder:1.8}).shelf('prow',[33,20.6,46],{shape:[{line:[[31.4,19.4,4.8],[37,19,3.6]]}],lip:2});
  k.trail('west-stair',cut['west-stair'],{half:1.25,shoulder:.8,paved:true,free:true}).shelf('hollow-w',[22.6,62,33.6],{shape:[{line:[[22.8,59,1.9],[22.4,65,1.9]]}],lip:1,free:true});
  k.trail('low-west',cut['low-west'],{half:1.15,shoulder:.8,free:true}).shelf('bend',[16.2,66,18],{r:1.7,lip:.8,free:true}).shelf('turn',[21.6,93.6,26.6],{r:2.4,lip:.9,free:true}).shelf('return',[11.8,103,2.2],{shape:[{line:[[11.6,101,2.6],[12.4,107,3]]}],lip:1.6,free:true});
  k.trail('strand-w',[[38,133,1.4],[30,133.4,1.4],[22,131.4,1.4],[15.4,125.6,1.6],[12.6,116,1.8],[12.2,107,2.2]],{half:1.2,shoulder:1.6,free:true});
  // North: between the back of the tower and the drop.
  k.trail('north',[[37.4,21,45.9],[40,16.2,45.3],[45,12,44.7],[52,10.8,44.3],[60,12.6,44.1],[68,14.4,44.4],[76,12.2,45],[83,9.8,45.2],[91,10.6,44.5],[98,13.6,43.9],[106,14.2,43.9],[113,11.6,44.5],[121,11,44.4],[130,15,43.2],[138,21,42.4],[146,25,41.9]],{half:1.15,shoulder:1.4});
  // East: the spring, the water that runs from it through the quarry, and the empty graves.
  k.trail('spring-way',[[143,66,42.4],[142.4,58,42.4],[143.6,48,42.2],[145.4,38,41.9],[146.6,31,41.8],[146,25,41.9]],{half:1.2,shoulder:2});
  k.trail('grave-way',[[146,25,41.9],[151,19.6,42],[158,19.4,41.8],[163.4,24.6,40.2],[165.8,32,38],[167,42,35.8],[167.4,54,34.4],[168.4,64,31.2],[169.6,73,27.2],[171,81,22.9]],{half:1.15,shoulder:2}).shelf('graves',[166.6,51,34.8],{shape:[{line:[[167.6,45.6,5],[167.8,54,5]]}],lip:2.2});
  k.trail('quarry-way',[[151.2,92.4,29.4],[150.4,88,30.4],[150.6,82,31.3]],{half:1.4,shoulder:1.2}).shelf('quarry',[151.4,76.6,31.4],{shape:[{polygon:[[146.6,71.6],[155,70],[155.4,82],[148,83]]}],soft:2,lip:.9});
  k.trail('quarry-up',[[149.6,73.4,31.4],[149.8,71,31.6],[149.8,65,34.4],[149.4,59,37.2],[148.4,53,40],[145.4,48.4,42.1]],{half:1.1,shoulder:.8,free:true});
  k.beck('spring',SPRING).pond('quarry-pond',{shape:[{line:[[158.8,67.6,3],[159.6,77.4,3.2]]}],level:30.85,depth:1.4,shore:1.6});
  // Round the foot: from the boats to the slot and on, to come up again at the start of the road.
  k.trail('strand',STRAND,{half:1.25,shoulder:1.8,free:true});
  k.trail('slip',[[89.2,124.6,1.9],[90.2,118,1.9],[90.8,113.4,2]],{half:1.3,shoulder:.8,paved:true,free:true}).shelf('slip-foot',[89.4,123,1.9],{r:2.7,lip:1.6,free:true}).shelf('slip-head',[91.6,110.4,2],{r:2.3,lip:1,free:true});
  k.bridge('slip-bridge',[92,125.6,1.9],[100.6,126,1.9],{style:'timber'});
  k.trail('strand-e',[[102,126,1.9],[109,124,2.2],[117,122,2],[126,120,2.6],[134,117.4,3.6]],{half:1.25,shoulder:1.8,free:true}).trail('sea-stair',cut['sea-stair'],{half:1.3,shoulder:.8,paved:true,free:true});
  // A ledge under the point, with a brow of rock over it, where someone was always looking out.
  k.trail('eyrie',cut.eyrie,{half:1.1,shoulder:.8,paved:true,free:true}).shelf('watch',[68.6,114.8,35.6],{shape:[{line:[[66,114.4,2],[73,115.8,2.2]]}],lip:1,free:true});
  // Inside: living rock round the foot of the post, and the cleft in it that goes down to the sea.
  k.trail('door',[[90,82,44],[90,76,44],[90,66,44.05]],{half:3.4,shoulder:3,paved:true}).trail('root',[[97,56,44],[104,49,43.2],[106,41,41.6],[103,34.6,40.4],[97,32.6,39.6],[91,33,39.3]],{half:1.7,shoulder:.7}).shelf('mouth',[88,33.4,39.2],{shape:[{line:[[85,33.6,4.2],[92,33.6,4]]}],lip:1.2});
  k.reefs('reef',{strike:-12,gap:4.2,size:[.25,1],sweep:.5,keep:.85,where:(x,y,z)=>z<2.6&&z>-1?.85:0});
  k.paint((x,y,q,m)=>Math.max(Math.abs(x-T[0]),Math.abs(y-T[1]))<30.6?(q.slope>16||fbm(x*.13,y*.13,3,33)>.56?'rock':'limestone-dry'):q.slope>(q.z<4?9:29)+(fbm(x*.21,y*.21,2,35)-.5)*14||q.z<2.9&&q.way>.3?(m==='path'?m:'rock'):m);
  const tower=raise(k,T,BASE);

  // What the quarrymen left lying: stones for a tenth storey that was not built.
  k.rock((h,{clear})=>{const at=(x,y,size,yaw,tip,up=0)=>y<86||clear(x,y,size[0]/2+.2)?squared([x,y,h(x,y)+up],size,yaw,tip):console.log('돌 자리 없음',x,y),rock=(x,y,r,seed,up)=>blockOf(x,y,up??h(x,y),r,seed,{tall:1});
    return [skin('quarried',[
      at(152.8,74,[2.3,1.3,1.1],8),at(152.4,77.6,[2.3,1.3,1.1],4),at(152.6,77.5,[2.2,1.2,1],10,.02,1.08),at(148.2,81.6,[2.2,1.2,1.1],80),at(152.8,82.4,[2,1.2,1],-20,.06),at(148.4,76.4,[1.6,1.1,.9],85),at(152.4,70.6,[3.4,1.8,1.5],2),
      at(92.7,109.2,[1.5,1.1,.9],20),at(112.6,119.8,[2.2,1.3,1],35,.12,-.1),at(128,124.2,[2.2,1.3,1.1],-20,-.16,-.1)].filter(Boolean)),
      // Where the joint goes on into the hill the rock has come down, and one piece never reached the bottom.
      skin('slot-fall',[rock(93.2,106.4,2.3,11),rock(95.8,106.8,1.9,12),rock(94.6,108.6,1.4,13),rock(92.8,105.4,1.7,14,3.6),rock(95.4,105.6,1.5,15,3.2),rock(94.2,111.4,.9,17),rock(94,112.8,4.1,21,21.5),rock(94.6,117.4,3.7,23,31)])];});
  // One rock at three ages: the cliff, the hole the sea has made in it, and what is left when the roof has gone.
  k.arch('sea-gate',{line:[[80,117.6,23,2],[81,125,19.4,2.5],[82,130,14.6,2.3],[82.8,134.6,8.4,2.7]],floor:1.7,opening:8.4,from:.26,to:.78,rough:1.1});
  // Brows of rock over the two places where someone was always looking out.
  k.shelter('watch-brow',{line:[[67.6,112.7],[70.4,113.2],[74.4,113.4]],out:2.8,back:1.7,clear:3.3,rise:1.1,thick:2.4,floor:()=>35.6});
  k.shelter('west-brow',{line:[[25.4,58.6],[25.2,62],[25.2,66]],out:2.8,back:1.7,clear:3.2,rise:1,thick:2.2,floor:()=>33.6});

  // Things that lie by a body of rock ask for no ground of their own.
  const lay=(id,rows)=>k.lay(()=>rows.forEach(([asset,x,y,o={}],i)=>k.prop(id+'-'+i,asset,[x,y],{yaw:(i*53)%360,pad:false,airborne:true,floor:true,z:+(k.ground(x,y)+.02).toFixed(2),...o})));
  // What six hundred years of coming here left in front of the door.
  const stand=(id,rows)=>rows.forEach(([asset,x,y,o={}],i)=>k.prop(id+'-'+i,asset,[x,y],{yaw:(i*53)%360,...o}));
  stand('lamp',[['act4-court-lamp',99.4,97.6],['act4-court-lamp',85.2,91.4],['act4-court-lamp',97.6,88.4],['act4-court-lamp',117.6,106.4]]);
  flights(k,'west-step',cut['west-stair'],37,60,[4]);flights(k,'west-step-b',cut['west-stair'],22,34,[1]);flights(k,'keep-step',cut.keepers,41,52,[2],1.1);flights(k,'keep-step-b',cut.keepers,60,79,[4],1.1);flights(k,'sea-step',cut['sea-stair'],1,28,[3,7]);
  lay('bay',[['act2-cliff-pine-b',138,111,{yaw:200,scale:1.5}],['act2-cairn',138.8,107.2],['act2-sent-lamp-out',141.6,109],['act4-tablets-low',143.4,108,{yaw:-130}]]);
  lay('quarry-mouth',[['act2-lantern-post',149.4,90.4,{yaw:200}],['act2-failed-pins',152.6,92,{yaw:-26}]]);
  lay('wayside',[['act2-small-buddhas-rough',164.4,84.4,{yaw:-14}],['act2-sent-lamp',163,84.8],['act2-irises',158.8,86.2,{yaw:40}],['spirit_cairn',165.6,86.4]]);
  stand('stupa',[['act4-stupa-a',43.4,57.4],['act4-stupa-b',45.4,54.6],['act4-stupa-a',49,56.4],['act4-stupa-c',43,60.4],['act4-stupa-b',50.6,61],['act4-stupa-a',42.6,65.2],['act4-stupa-b',45.6,69.4],['act4-stupa-c',50.6,69.8],['act4-stupa-a',56.4,84.6],['act4-stupa-b',58.4,81.4],['act4-stupa-b',120.4,99.6]]);
  stand('cairn',[['act2-cairn',102.6,95.2],['spirit_cairn',105.4,93.8],['act2-cairn',107.8,97.2],['act2-tally',104,100.8],['spirit_cairn',75,97],['act2-cairn',67.4,100.4],['act2-tally',82.4,99.6],['act2-cairn',87.6,99.8],['spirit_cairn',123.4,96.6],['act2-cairn',63.4,100.6]]);
  stand('stele',[['act3-stele',80.6,89.2,{yaw:4}],['act3-stele-scratched',76.6,94.2,{yaw:-7}],['act3-stele',103.6,88.4,{yaw:-5}]]);
  stand('tablets',[['act4-tablets',108.4,103.4,{yaw:-30}],['act4-tablets-low',101.8,101.8,{yaw:-160}],['act4-tablets',71.6,103,{yaw:196}],['act4-tablets-low',66.8,93.4,{yaw:30}],['act4-tablets-low',104.8,106,{yaw:-150}]]);
  stand('gift',[['act2-offerings',83.4,87.2,{yaw:180}],['act2-small-buddhas-rough',74.6,90.4,{yaw:8}],['act2-small-buddhas-rough',106,90,{yaw:-12}],['act2-small-buddhas-rough',52.8,65.6,{yaw:-60}],['act2-offerings',47.6,60.8,{yaw:150}]]);
  // The hall where families slept, burnt out; the wall of its yard; a well.
  stand('hall',[['act3-burnt-house',137,63.4,{yaw:0}],['act2-well',131.4,72.4],['act2-jars',132.8,67.6,{yaw:20}],['act2-drying-rack',128.4,80.4,{yaw:60}],['firewood-stack',134,78.6,{yaw:80}]]);
  stand('bird',[['act3-sotdae-a',80.4,108,{yaw:10}],['act3-sotdae-b',74.6,109,{yaw:-20}],['act2-lantern-post',97.4,94.6,{yaw:30}]]);
  stand('landing',[['act4-port-house-dark',42.2,128.3,{face:[50,150],scale:.8}],['act4-net-rack',48.4,127.8,{yaw:-8}],['act4-net-heap',35.4,130.6,{yaw:40}],['act2-jars',55.6,134,{scale:.8}]]);
  // The prow: the ring where fire was kept before anyone built a tower for it, and the pine that has leaned away from the wind as long.
  stand('prow',[['land-fire-ring',33.4,18.9,{yaw:20}],['act2-cloud-pine',27.2,20.6,{yaw:205}],['act2-cairn',30,24.6],['act4-tablets-low',37.4,23.4,{yaw:-120}],['spirit_cairn',28.8,28.6],['act2-cairn',29,39]]);
  lay('west-watch',[['act2-hideaway',23.6,60.4,{yaw:-90}],['act2-jars',23.8,64.6,{yaw:-90,scale:.8}],['act2-lantern-post',21.6,57.6,{yaw:180}]]);
  lay('watch',[['act2-hideaway',69,114.2,{yaw:0}],['act2-jars',72.4,114.3,{yaw:4,scale:.8}],['act4-sea-lamp',74.4,115.6],['act2-offerings',66,115.8,{yaw:-60}]]);
  // Along the back of the tower: only those who mend it and those who will not go home come here.
  lay('back',[['act2-cairn',50.6,8.2],['spirit_cairn',62,8.4],['act2-cairn',74.4,8],['act2-tally',90,8.2],['spirit_cairn',103,8.2],['act2-cairn',116,8.8],['act2-lantern-post',70,12.6,{yaw:180}],['act2-lantern-post',112,12.6,{yaw:180}],['act2-tools',97.4,9.4],['act2-axle',84,12.8,{yaw:4}],['act2-offerings',58,12.6,{yaw:180}]]);
  lay('by-spring',[['act2-willow-old',150.4,24.2,{yaw:30}],['act2-offerings',150.4,29,{yaw:70}],['act2-irises',151,33.6],['act2-irises',156,31.4,{yaw:80}],['act2-azalea',156.6,26.4],['act2-azalea',152,38.4,{yaw:70}],['land-trough',150.4,31.4,{yaw:84}],['act2-asters',149,34.8],['act2-azalea',158.6,47,{yaw:120}]]);
  lay('quarry',[['act2-failed-pins',149,71.6,{yaw:20}],['act2-tools',151,77.4,{yaw:60}],['act2-axle',147.8,79.4,{yaw:80}],['act2-hoist-axle',151.6,86,{yaw:180}]]);
  stand('grave',[['act3-mound',164.8,46.8,{yaw:20}],['act3-mound-low',170.2,43.8,{yaw:70}],['act3-mound-low',169.6,53.4,{yaw:-10,scale:.9}],['act3-mound-low',164.4,50.8],['act3-mound',164.8,55.4,{yaw:30}],['act3-tomb-post',166.4,49.4,{yaw:-14}],['act3-tomb-table',165.4,58.6,{yaw:24}],['act3-sotdae-small',167.6,41.4],['act3-sotdae-small',170.8,50.6,{yaw:40}],['act2-sent-lamp',166.2,57.2]]);
  // The first landing. Nobody has tied a boat here since the last timber went up.
  for(const [i,y] of [114.6,121].entries())k.work('old-wharf-'+i,[93.6,y],1.55,{deck:[i?'act4-wharf-end':'act4-wharf']},{part:'old-wharf',face:[93.6,y+30],floor:true,calm:.01});
  lay('slot',[['act2-hoist-axle',93.6,101.6,{yaw:0}],['act2-axle',99.4,103,{yaw:70}],['act4-anchor',89.4,121.4,{yaw:60}],['act2-tools',90.6,110,{yaw:20}],['act2-sent-lamp',89.8,113.4]]);
  k.work('hung-stone',[93.4,105.6],27.6,{stone:['act2-hung-rock-high']},{part:'hung-stone',face:[93.4,150],calm:.01});
  lay('strand',[['act4-net-heap',62.6,130.4,{yaw:20}],['act4-bones',69.6,129.4,{yaw:100}],['act4-tide-weir',29.6,136.6,{yaw:6}],['act4-net-rack',57.6,129.8,{yaw:-24}],['act4-tide-weir-gap',21.6,135.4,{yaw:-24}],['act4-knot-mark',114.4,125.4,{yaw:20}]]);
  // Where the current puts down what it has carried. Someone sets it out along the rock, above the tide.
  lay('found',[['act4-bones',6.2,109,{yaw:152,scale:.8}],['act4-net-heap',12.6,109.4,{yaw:70}],['act2-offerings',10.4,101.6,{yaw:180}],['act4-tablets-low',12.6,100.4,{yaw:200}],['act2-sent-lamp-out',4.4,104.8],['act2-sent-lamp',5.4,101.9],['act2-sent-lamp-out',10.4,107.2],['act4-knot-mark',12.8,105.6,{yaw:-60}],...Array.from({length:11},(_,i)=>['act2-straw-shoe',6+i*.4,101.7-i*.13+Math.sin(i*2.1)*.06,{yaw:180+Math.sin(i*5)*20}])]);
  k.wall('hall-w',[[126,90],[128,79],[127,68],[131,60]],{style:'fieldstone',gaps:[[8,12]]}).wall('grove-w',[[41,71],[38.6,66],[38.4,59]],{style:'fieldstone'}).wall('grove-n',[[45.4,51.4],[51,51.6]],{style:'fieldstone'}).wall('court-e',[[116,99],[112,90],[106,86.6]],{style:'fieldstone'}).wall('court-w1',[[66,88],[75,86.4],[84,85.8]],{style:'fieldstone'});
  const bare=[[172,85],[160,90],[150,96],[139,104],[128,109],[113,103],[100,96],[90,88],[80,97],[66,98],[52,92],[34,90],[50,66],[137,70],[131,84]];
  const free=(x,y)=>Math.max(Math.abs(x-T[0]),Math.abs(y-T[1]))>38&&!bare.some(([u,v])=>Math.abs(x-u)<6&&y-v>-2&&y-v<10);
  k.scatter({id:'pine',of:{pine_a:1,pine_b:1,'act2-cliff-pine-a':1,'act2-cliff-pine-b':1},step:3.8,scale:[.9,1.5],slope:[0,50],way:[2.4,70],limit:190,density:(x,y,a)=>a.z>5&&free(x,y)?.9*smooth(fbm(x*.06,y*.06,3,71),.22,.42):0});
  k.scatter({id:'ledge-pine',of:{pine_b:1,'act2-cliff-pine-a':2,'act2-cliff-pine-b':2},step:3,scale:[.8,1.3],slope:[0,52],way:[1.9,80],limit:44,density:(x,y,a)=>a.z>3.4&&a.z<37&&y>60&&free(x,y)?.95:0});
  k.scatter({id:'tor',of:{'act2-pond-stone-a':2,'act2-pond-stone-b':2,'act2-pond-stone-c':1},step:3.6,scale:[.8,1.65],way:[1.3,30],limit:34,density:(x,y,a)=>a.z>8&&Math.max(Math.abs(x-T[0]),Math.abs(y-T[1]))>35?.42:0});
  k.scatter({id:'wet-stone',of:{'act2-pond-stone-a':2,'act2-pond-stone-b':2,'act2-pond-stone-c':1},step:4,scale:[.6,1.5],way:[1.6,60],limit:30,density:(x,y,a)=>a.z<2.4&&a.z>-.4?.5:0});
  k.sow('reed',{poly:[[34,44],[62,44],[62,100],[44,96],[34,78]],patch:.36,high:.8,way:1.4},{poly:[[118,40],[166,40],[168,82],[146,92],[120,96]],patch:.38,high:.8,way:1.4});
  k.brush({density:.8}).scree({density:.7});
  return tower;
}
