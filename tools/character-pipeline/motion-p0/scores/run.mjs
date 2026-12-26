// The four heroes' jog, from the hips down. The source touched the ground
// for a seventh of the cycle and hung in a split for the rest, which read as
// skating. A runner plants each foot for over a quarter of the cycle, folds
// the free leg up behind and brings its knee through. The heroes run at 2.5
// m/s and, with levels, near 3.8: 130 to 200 steps a minute at this stride. Lengths are in leg lengths, so the same figures
// serve a short and a tall runner; phase 0 is the left foot's contact.
import {spline} from '../compose.mjs';

// Metres a cycle covers, per metre of leg (locomotion.run.strideM). Sodan's
// short legs reach further, or her feet would patter at speed.
const strides={sodan:2.8},usual=2.65;
const stance=.27,flat=.045;        // phases: toe-off, sole down
const [heelBack,ankleUp]=[.132,.071]; // ankle from the ball of the foot, sole flat
// Ankle ahead of the hips, above its standing height, toe-down degrees.
const swing=[[.40,-.47,.26,78],[.53,-.33,.36,86],[.66,-.03,.305,56],[.78,.24,.185,20],[.89,.37,.10,-4],[.955,.345,.04,-11]];
const planted=(p,stride)=>{
  // The ball of the foot stays put while the body passes over it.
  const ball=.312-(p-flat)*stride,roll=Math.max(0,p-.14)/(stance-.14);
  const pitch=p<flat?-9*(1-p/flat):54*roll*roll*(1.6-.6*roll),a=pitch*Math.PI/180;
  return p<flat?[ball-heelBack,.014*(1-p/flat),pitch]:
    [ball-heelBack*Math.cos(a)+ankleUp*Math.sin(a),heelBack*Math.sin(a)-ankleUp*(1-Math.cos(a)),pitch];
};
const feet=kind=>{
  const step=[0,.02,flat,.09,.14,.18,.22,.25,stance].map(p=>[p,...planted(p,strides[kind]??usual)]);
  const cycle=[-1,0,1].flatMap(turn=>[...step,...swing].map(([p,...row])=>[p+turn,...row]));
  return [1,2,3].map(i=>spline(cycle.map(row=>[row[0],row[i]])));
};

// A long coat balloons over a high thigh: its wearers carry the knee lower.
const lifts={damheo:.72,hwigyeom:.74,sodan:.9};

const wave=(p,at)=>Math.cos(2*Math.PI*(p-at)),wrap=p=>((p%1)+1)%1;
function pose(p,lift,[ahead,above,toe]){
  p=wrap(p);
  const foot=q=>{
    q=wrap(q);
    const up=above(q),free=Math.max(0,Math.min(1,(q-.45)/.12,(.93-q)/.12));
    return {at:[.115,up*(1-(1-lift)*free),ahead(q)],pitch:toe(q)};
  };
  return {
    // Lowest over the planted foot, highest between steps; the free hip drops.
    pelvis:{height:.955-.029*wave(2*p,.25),yaw:-6*wave(p,0),roll:2.6*wave(p,.15),side:.016*wave(p,.15)},
    spine:{lean:9,twist:13*wave(p,0),side:-2*wave(p,.15)},
    head:{pitch:-9,yaw:-6*wave(p,0)},
    l:foot(p),r:foot(p+.5)
  };
}
// phase: where in the cycle a braking clip takes over; it lets go by .5.
export function runScore(kind,phase=null){
  const lift=lifts[kind]??1,path=feet(kind);
  const at=phase===null?Array.from({length:33},(_,i)=>[i/32,pose(i/32,lift,path),1]):
    [[0,phase,1],[.12,phase+.07,.92],[.24,phase+.12,.6],[.5,phase+.15,0],[1,phase+.15,0]].map(([t,p,w])=>[t,pose(p,lift,path),w]);
  const track=read=>at.map(([t,value,w])=>[t,read(value,w)]);
  return {
    pelvis:track((v,w)=>({height:v.pelvis.height,level:w,yaw:v.pelvis.yaw*w,roll:v.pelvis.roll*w,side:v.pelvis.side*w})),
    spine:track((v,w)=>({...v.spine,w})),
    head:track((v,w)=>({...v.head,w:.9*w})),
    feet:{l:track((v,w)=>({...v.l,w})),r:track((v,w)=>({...v.r,w}))}
  };
}
