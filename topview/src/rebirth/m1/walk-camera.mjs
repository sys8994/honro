import {THREE} from '../../../characters/world-api.mjs';
import {sampleDeparture} from '../../rest-layout.mjs';
import {frameTavernPortrait} from '../../tavern-v4-route.mjs';
import {overShoulder} from './first-sight.mjs';
import {cueMarks,routeHeading} from './walk.mjs';

// The lens that walks with him. Each stretch of the trail has its own
// composition; what he notices decides which shoulder it looks over. The
// player can look round inside a comfortable cone and it settles back.
const {clamp,lerp,smoothstep}=THREE.MathUtils;
const ease=(rate,dt)=>1-Math.exp(-rate*dt);
const turned=(to,from)=>Math.atan2(Math.sin(to-from),Math.cos(to-from));
// drag behind, across over the shoulder, rise above his feet, ahead of him and
// how high it aims, lens; portrait keeps him nearer the middle.
const shots={
  yard:{drag:4.7,across:1.25,rise:1.95,ahead:3.4,aim:1.10,fov:44},
  knot:{drag:4.1,across:1.45,rise:1.35,ahead:3.8,aim:1.55,fov:43},
  boundary:{drag:4.9,across:1.15,rise:2.05,ahead:3.6,aim:1.15,fov:46},
  presence:{drag:3.3,across:1.25,rise:1.55,ahead:3.2,aim:1.20,fov:42},
  silhouette:{drag:4.6,across:1.35,rise:1.80,ahead:4.4,aim:1.30,fov:44},
  tacticalStart:{drag:5.2,across:1.10,rise:2.70,ahead:4.0,aim:1.05,fov:46},
};
// Before his first step the picture stays on the open side of the yard.
const sendOff={drag:6.4,across:0,rise:1.95,ahead:.3,aim:1.0};
const fields=['drag','across','rise','ahead','aim','fov'];

// Authored `views` on the departure ({cue or at, any of the fields, side})
// replace a stretch's own numbers; the rest stays as composed here.
export function walkShots(cues,length){
  const marks=cueMarks(cues);
  const rows=[{at:0,...shots.yard},...['knot','boundary','presence','silhouette','tacticalStart'].map(key=>({key,at:marks[key]-(key==='knot'?5.5:key==='presence'?2.2:3.2),...shots[key]}))];
  for(const {cue,at,...view} of cues.views??[]){
    const row=cue?rows.find(shot=>shot.key===cue):null;
    if(row)Object.assign(row,view);
    else if(Number.isFinite(at))rows.push({...shots.boundary,...view,at:at<=1?at*length:at});
  }
  return rows.sort((a,b)=>a.at-b.at);
}

export function createWalkCamera({route,floor,cues,length,start,ground,clearEye,walls=[]}){
  const views=walkShots(cues,length),current={...views[0]};
  const eye=new THREE.Vector3(),target=new THREE.Vector3(),pivot=new THREE.Vector3(),goal=new THREE.Vector3(),aim=new THREE.Vector3();
  const arm=new THREE.Vector3(),spherical=new THREE.Spherical(),overhead=new THREE.Spherical();
  const shoulderShot={eye:new THREE.Vector3(),target:new THREE.Vector3(),fov:0},stand=new THREE.PerspectiveCamera();
  const onward=new THREE.Vector3();
  const facing=Math.atan2(start.target.x-start.eye.x,start.target.z-start.eye.z),away=Math.hypot(start.target.x-start.eye.x,start.target.z-start.eye.z);
  let bearing=null,side=1,shoulder=1,reach=1,raised=0,pivotHeight=null,notice=0,leaving=null,seen=facing,swung=0,behind=false,gathered=0,kept=null;
  const noticed=new THREE.Vector3();
  const look={yaw:0,pitch:0,held:false,free:0,drag(dx,dy){
    look.free=0;
    look.yaw=clamp(look.yaw-dx*.0052,-.88,.88);look.pitch=clamp(look.pitch+dy*.0036,-.21,.38);
  }};
  // Which shoulder leaves the coming sight open: he takes the other side of the picture.
  function open(at,point,heading){
    if(!at)return 0;
    const across=-(at.x-point.x)*Math.cos(heading)+(at.y-point.y)*Math.sin(heading);
    return Math.abs(across)<.5?0:Math.sign(across);
  }
  const inside=(x,y,z,room=0)=>walls.some(wall=>z<wall.z+wall.top+.25+room&&Math.hypot(x-wall.x,y-wall.y)<wall.radius*.94+room);
  // Share of the way from him to the lens that no house stands in.
  function unwalled(to){
    for(let t=.2;t<=1;t+=.04){
      const x=lerp(pivot.x,to.x,t),y=lerp(pivot.z,to.z,t);
      if(inside(x,y,lerp(pivot.y,to.y,t)))return Math.max(.2,t-.08);
    }
    return 1;
  }
  // How much higher the lens has to be to see his knees over the grass on the banks between them.
  function grown(from){
    let need=0;
    for(let t=0;t<.76;t+=.125)need=Math.max(need,
      (ground(lerp(from.x,pivot.x,t),lerp(from.z,pivot.z,t))+.7-lerp(from.y,pivot.y-.68,t))/(1-t));
    return need;
  }
  // Whatever he notices, he himself stays in the picture.
  function hold(from,gaze,fov,aspect,limit){
    const half=fov*Math.PI/360,bx=pivot.x-from.x,bz=pivot.z-from.z,gx=gaze.x-from.x,gz=gaze.z-from.z;
    const far=Math.hypot(gx,gz)||1,wide=Math.atan(Math.tan(half)*aspect)*limit,body=Math.atan2(bx,bz);
    const off=turned(Math.atan2(gx,gz),body),yaw=body+clamp(off,-wide,wide);
    const low=Math.atan2(pivot.y-from.y,Math.hypot(bx,bz)),rise=clamp(Math.atan2(gaze.y-from.y,far),low-half*.62,low+half*.50);
    gaze.set(from.x+Math.sin(yaw)*far,from.y+Math.tan(rise)*far,from.z+Math.cos(yaw)*far);
  }
  const events=[['knot','knot',.62],['lantern','lanternGlance',.34],['bell','listen',.26],['deer','glance',.46]];
  return {
    look,
    // Where the lens faces, for steering by the picture.
    get yaw(){return seen;},
    // `things`: where the bell and the deer are. `rise`: how far it has climbed
    // from his shoulder to the field's own lens, `end`.
    update(camera,{walk,elapsed,dt,width,height,beats,sight=0,still=false,things={},rise=0,end}){
      const {point,distance}=walk,aspect=width/height,portrait=aspect<1;
      const targets={...cues.targets,...things};
      // The lens reads the bend before he takes it.
      const near=routeHeading(route,Math.max(0,distance-1),length,floor);
      const on=sampleDeparture(route,Math.min(length,distance+4.6),floor);
      const from=sampleDeparture(route,Math.max(0,Math.min(distance,length-1.5)-.8),floor);
      const line=Math.hypot(on.x-from.x,on.y-from.y)>.4?Math.atan2(on.x-from.x,on.y-from.y):near;
      if(bearing===null)bearing=line;
      const swing=turned(line,bearing),turn=swing*ease(2.3,dt);
      bearing+=clamp(turn,-1.35*dt,1.35*dt);
      const view=views.findLast(row=>distance>=row.at)??views[0],settle=ease(1.5,dt);
      for(const key of fields)current[key]=lerp(current[key],view[key],settle);
      const next=['knot','lantern','bell','deer'].find((key,n)=>!walk.crossed(['knot','boundary','presence','silhouette'][n]));
      const want=view.side??(next?open(targets[next],point,near):0);
      if(want)side=want;
      shoulder=lerp(shoulder,side,ease(1.15,dt));
      // Looking round is the player's; it comes home once he is under way.
      if(!look.held){
        look.free+=dt;
        const home=still?look.free>3.5?.9:0:look.free>.5?1.7:0;
        look.yaw*=1-ease(home,dt);look.pitch*=1-ease(home,dt);
      }
      // Along the last bend it settles over his shoulder, on what lies ahead.
      const merge=smoothstep(distance,cues.tacticalStart,length-.5),own=1-merge;
      // It comes round behind him as he sets off, on the side with no house.
      const under=smoothstep(distance,.35,9),follow=bearing+shoulder*.17;
      let round=turned(follow,facing);
      if(leaving===null){
        const mid=facing+round/2,house=inside(point.x-Math.sin(mid)*shots.yard.drag,point.y-Math.cos(mid)*shots.yard.drag,point.z+1.9);
        leaving=house?round-Math.sign(round)*Math.PI*2:round;
      }
      round+=Math.round((leaving-round)/(Math.PI*2))*Math.PI*2;leaving=round;
      const rig=under<1?Object.fromEntries(['drag','across','rise','ahead','aim'].map(key=>[key,lerp(key==='drag'?Math.min(sendOff.drag,away*.8):sendOff[key],current[key],under)])):current;
      // With the house still at his back it waits out in the yard.
      let reached=round*under;
      for(let n=0;under<1&&n<40;n++){
        const a=facing+reached,x=point.x-Math.sin(a)*rig.drag,y=point.y-Math.cos(a)*rig.drag;
        if(!inside(x,y,point.z+rig.rise,.45)||Math.abs(reached)<.06)break;
        reached-=Math.sign(round)*.06;
      }
      swung+=behind?reached-swung:clamp((reached-swung)*ease(3.6,dt),-1.2*dt,1.2*dt);
      behind||=under===1&&Math.abs(reached-swung)<.012;
      const yaw=facing+swung+look.yaw*own,pitch=look.pitch*own;
      const fx=Math.sin(yaw),fy=Math.cos(yaw);
      // A narrow screen hangs back at the last light and has it in the picture as it goes out.
      const light=portrait?smoothstep(distance,cues.boundary-7,cues.boundary-2.5)*(1-smoothstep(distance,cues.boundary+1.4,cues.boundary+4.2)):0;
      const drag=rig.drag*(portrait?lerp(.80,1.34,light):1);
      const across=rig.across*shoulder*(portrait?.42:1),ahead=rig.ahead*(portrait?.8:1);
      pivotHeight=pivotHeight===null?point.z:lerp(pivotHeight,point.z,ease(7,dt));
      pivot.set(point.x,pivotHeight+1.18,point.y);
      // The rig turns as one piece about his chest: looking round keeps the
      // composition instead of swinging him out of it.
      const c=Math.cos(pitch),s=Math.sin(pitch);
      const set=(out,forward,right,up)=>{
        const f=forward*c+up*s,u=up*c-forward*s;
        out.set(pivot.x+fx*f-fy*right,pivot.y+u,pivot.z+fy*f+fx*right);
      };
      // Positive shoulder puts the lens on his right hand and him on the left.
      set(goal,-drag,across,rig.rise-1.18);
      set(aim,ahead,across*.62,rig.aim-1.18);
      let weight=0;
      for(const [key,beat,amount] of events){
        const source=targets[key],strength=(beat==='knot'?sight:beats[beat]??0)*amount*(portrait?.7:1);
        if(!source||strength<=.001)continue;
        arm.set(source.x,source.z+(key==='lantern'?-.14:key==='knot'?-.1:.9),source.y);
        // However far off it is, he only looks that way.
        arm.sub(pivot).clampLength(0,7).add(pivot);
        if(weight<=0)noticed.copy(arm);else noticed.lerp(arm,strength/(strength+weight));
        weight=Math.max(weight,strength);
      }
      notice=lerp(notice,weight,ease(4.2,dt));
      if(notice>.001)aim.lerp(noticed,notice*(1-Math.min(1,Math.abs(look.yaw)/.7)));
      let fov=portrait?61:current.fov;
      if(portrait&&cues.targets){
        const {knot,lantern,deer}=targets,sentry=Math.max(sight,light);
        // A narrow screen keeps some hold of the deer round the bend.
        const [subjects,amount]=sentry>.02?[sight>.1?[point,knot,lantern]:[point,lantern],sentry]:
          deer&&walk.crossed('silhouette')?[[point,deer],Math.max(beats.glance??0,.5)]:[null,0];
        if(subjects)kept=subjects;
        gathered=lerp(gathered,amount,ease(3.2,dt));
        if(kept&&gathered>.004){
          // It lets go of what falls behind the lens before that swings it round.
          const {x,y}=kept.at(-1),far=Math.hypot(point.x-goal.x,point.y-goal.z)||1;
          const before=((x-goal.x)*(point.x-goal.x)+(y-goal.z)*(point.y-goal.z))/far;
          fov=frameTavernPortrait(goal,aim,kept,aspect,gathered*own*smoothstep(before,.3,2.4));
        }
      }
      // Leave the inn on the composition the player was looking at.
      const leave=THREE.MathUtils.smootherstep(elapsed,.3,3.6);
      goal.lerpVectors(start.eye,goal,leave);aim.lerpVectors(start.target,aim,leave);
      fov=lerp(start.fov,fov,leave);
      if(!eye.lengthSq()){eye.copy(goal);target.copy(aim);}
      eye.lerp(goal,ease(8.5,dt));target.lerp(aim,ease(8.5,dt));
      camera.position.copy(eye);aim.copy(target);
      // A trunk or a bank pulls the lens in at once and lets it out slowly.
      // Measured from him, not from what he looks at.
      arm.copy(camera.position);clearEye(pivot,arm);
      const clear=leave<1?1:Math.min(unwalled(eye),clamp(Math.hypot(arm.x-pivot.x,arm.z-pivot.z)/Math.max(.01,Math.hypot(eye.x-pivot.x,eye.z-pivot.z)),.2,1));
      reach=lerp(reach,clear,ease(clear<reach?16:1.7,dt));
      camera.position.lerpVectors(pivot,eye,Math.min(reach,clear+.04));
      raised=lerp(raised,grown(camera.position)*leave,ease(2.6,dt));
      camera.position.y=Math.max(camera.position.y+raised,ground(camera.position.x,camera.position.z)+.42);
      if(leave>.5)hold(camera.position,aim,fov,aspect,lerp(2,.66,leave*2-1));
      camera.zoom=1;camera.fov=fov;camera.lookAt(aim);
      if(merge>0){
        const shot=overShoulder(shoulderShot,point,aspect);
        stand.position.copy(shot.eye);stand.lookAt(shot.target);
        camera.position.lerp(shot.eye,merge);camera.quaternion.slerp(stand.quaternion,merge);
        camera.fov=lerp(fov,shot.fov,merge);
        camera.position.y=Math.max(camera.position.y,ground(camera.position.x,camera.position.z)+.42);
      }
      if(rise>0){
        // Up round him to the field's own lens, without turning from the road.
        const pivotAt=arm.set(point.x,point.z+1,point.y);
        spherical.setFromVector3(onward.copy(camera.position).sub(pivotAt));
        overhead.setFromVector3(onward.copy(end.eye).sub(pivotAt));
        spherical.set(Math.exp(lerp(Math.log(spherical.radius),Math.log(overhead.radius),rise)),
          lerp(spherical.phi,overhead.phi,rise),spherical.theta+turned(overhead.theta,spherical.theta)*rise);
        stand.position.copy(end.eye);stand.lookAt(end.target);
        camera.position.setFromSpherical(spherical).add(pivotAt);
        camera.quaternion.slerp(stand.quaternion,rise);
        camera.fov=lerp(camera.fov,end.fov,rise);
        if(rise===1){camera.position.copy(end.eye);camera.quaternion.copy(stand.quaternion);camera.near=end.near;camera.far=end.far;}
      }
      camera.getWorldDirection(onward);
      if(merge>0)aim.copy(camera.position).addScaledVector(onward,6);
      if(Math.hypot(onward.x,onward.z)>.02)seen=Math.atan2(onward.x,onward.z);
      camera.updateProjectionMatrix();camera.updateMatrixWorld();
      return aim;
    },
  };
}
