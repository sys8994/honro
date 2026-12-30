// Offline only. UAL1 Standard (Quaternius, CC0), sampled by ../sample-ual.mjs.
// 1/10 degrees (trunk pitch, shoulder yaw, gaze yaw/pitch), then mm
// (hip x/y, right and left wrist y/z measured from the shoulder).
import curves from './ual.json' with {type:'json'};
import {spline} from '../compose.mjs';
import {planted} from './common.mjs';
import {runScore} from './run.mjs';
import {bowHand} from './seolo.mjs';

const keys=rows=>fn=>rows.map((row,i)=>[i/(rows.length-1),fn(row,i)]);
export const stopPhase=[0,4,8,11,15,19,22,26].map(i=>i/30);

// Match the foot passing under the pelvis, not frame zero of the donor.
// Sample the same wrist path at the incoming phase of each braking clip.
function gait(kind,name){
  const run=name.startsWith('Run'),stop=/Stop(\d+)/.exec(name);
  const rows=run?curves.Run:curves.Walk;
  const phase=stop?(run?stopPhase[+stop[1]]:+stop[1]/12):0;
  const arm=(left,amount)=>{
    const axis=i=>spline(keys(rows)(r=>r[i]));
    const up=axis(left?8:6),forward=axis(left?9:7);
    const target=t=>{
      const f=(t+(run?.13:.96))%1;
      let high=up(f)/565,ahead=(run?.35:.04)+forward(f)/560;
      if(run){
        // The donor sprints: its hand folds up beside the ribs behind it, and
        // on a chest leaning into a jog that lifted the elbow to the shoulder.
        // Jogging, the hand passes the hip and the elbow stays open.
        const back=1-Math.min(1,Math.max(0,(ahead+.08)/.88));
        high-=.24*back;
        // Damheo's other hand carries the staff: this one does the swinging.
        ahead=kind==='damheo'?.10+.86*ahead:.23+.48*ahead;
      }
      // Shorter swing for a loaded arm. Leave clearance outside the skirt.
      return {at:[kind==='damheo'?.29:.21,high,ahead],
        w:amount,free:amount*.62};
    };
    return stop?[[0,target(phase)],[.32,{...target(phase+.07),w:amount*.68}],[.87,{w:0,free:0}]]:
      keys(rows)((r,i)=>target(i/16));
  };
  const arms={r:arm(false,kind==='damheo'&&!run?.69:.84)};
  // A tool quiets its arm, Sodan's bell least of all.
  const carried={hwigyeom:.52,sodan:run?.64:.32}[kind];
  if(carried)arms.l=arm(true,carried);
  if(kind==='seolo'){
    // The bow goes with the stride by a little, its line kept.
    const mean=rows.reduce((a,r)=>a+r[9],0)/rows.length,ahead=spline(keys(rows)(r=>r[9])),much=run?.34:.42;
    const swing=t=>(ahead((t+(run?.13:.96))%1)-mean)/560*much;
    arms.l=stop?[[0,swing(phase)],[.32,swing(phase+.07)*.68],[.87,0],[1,0]].map(([t,z])=>[t,{...bowHand()[0][1],at:[.60,-.03+(run?.05:0),.16+z]}]):
      Array.from({length:17},(_,i)=>[i/16,{...bowHand()[0][1],at:[.60,-.03+(run?.05:0),.16+swing(i/16)]}]);
  }
  return {...(run&&runScore(kind,stop?phase:null)),arms};
}

// HOLD push_recover_from_stand 38.47–40.25 s and 100STYLE Balance_SW
// 16.78–18.59 s. Reduce the capture to the catch and transfer of support.
// Root travel stays with HPX. The unloaded foot moves relative to the hips.
// Lengths in arm units. Left catch, right follow on the shove; right step
// into a wider base on ice. Slide holds the last key until friction stops it.
function recover(brace){
  const rows=brace?
    [[0,0,0,0,0,0,0],[.19,.02,.045,.05,.04,3,.1],[.44,.10,.10,.105,.16,8,.23],
      [.58,.13,.135,0,.21,10,.19],[.78,.11,.15,0,.21,8,.14],[1,.09,.125,0,.21,7,.11]]:
    [[0,0,0,0,0,0,0],[.17,-.045,.045,.11,.04,-6,.12],[.30,-.085,.10,.17,.14,-11,.26],
      [.45,-.08,.15,0,.24,-6,.20],[.6,-.04,.115,0,.24,2,.11],[.8,0,.07,.075,.13,5,.065],[1,0,0,0,0,0,0]];
  const map=f=>rows.map(([t,x,d,y,z,a,h])=>[t,f(x,d,y,z,a,h)]);
  return {
    pelvis:map((x,d,y,z,a)=>({side:-x,drop:d,pitch:a,fwd:brace?0:-z*.37})),
    head:map((x,d,y,z,a)=>({pitch:-a*.58,yaw:x*36,w:.8})),
    feet:{[brace?'r':'l']:map((x,d,y,z)=>({add:brace?[-z,y,-z*.32]:[z*.33,y,-z]}))},
    arms:{r:map((x,d,y,z,a,h)=>({add:[h*.68,h,h*.84],free:h})),l:planted}
  };
}

export function adaptation(kind,clip,idle){
  const score=adapted(kind,clip,idle);
  if(kind!=='seolo'||!/^(Idle|Start|Turn\w*|Jump\w+|AirLoop|Fall|Land\w+|Brace|Stagger|Hurt|Stop|Turn)$/.test(clip.name))return score;
  return {...score,arms:{l:bowHand(),...score?.arms}};
}
function adapted(kind,clip,idle){
  const name=clip.name;
  if((kind==='sodan'||kind==='damheo')&&['Brace','Stagger'].includes(name)){
    // The old knockdown source ended supine. Start from the equipped stance.
    clip.tracks=idle.tracks.map(track=>{
      const t=track.clone();t.times=t.times.slice(0,1);t.values=t.values.slice(0,track.getValueSize());return t;
    });
    return recover(name==='Brace');
  }
  if(/^(Walk|Run|(?:Run)?Stop\d+)$/.test(name))return gait(kind,name);
  if(!curves[name])return;
  const rows=curves[name],map=keys(rows);
  const talk=name==='Talk',air=name==='AirLoop',hurt=name==='Hurt';
  const amplitude=kind==='damheo'?.85:kind==='sodan'?1.08:1;
  // Hit_Chest starts at full compression. Approach that key from the
  // existing ready pose and let the recorded recovery run to neutral.
  const sample=(i,j)=>{
    const k=hurt?Math.max(0,Math.round((i-4)*16/12)):i;
    return (rows[k][j]-rows[hurt?16:0][j])*(hurt?Math.min(i/4,1):1);
  };
  const score={
    pelvis:map((r,i)=>({pitch:sample(i,0)*.065*amplitude,yaw:sample(i,1)*.06,
      side:sample(i,4)*.002,drop:-sample(i,5)*.00165})),
    head:map((r,i)=>({pitch:sample(i,3)*(hurt?.035:.1),yaw:sample(i,2)*.09,w:Math.min(1,i/2,(16-i)/2)})),
    arms:{r:map((r,i)=>{
      if(talk)return {at:[.31,r[6]/530,r[7]/500],w:.74,free:.6};
      return {add:[0,sample(i,6)*.0016,sample(i,7)*(hurt?.00085:.0016)]};
    })}
  };
  if(kind==='damheo')score.arms.l=planted;
  if(air)score.feet={r:map((r,i)=>({add:[0,-sample(i,6)*.0012,sample(i,7)*.0017]}))};
  return score;
}
