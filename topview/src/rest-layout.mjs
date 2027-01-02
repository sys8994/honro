import {restPropTarget,restBodyWidth} from './rest-targets.mjs';
import {THREE} from '../characters/world-api.mjs';
import {tavernSeatPose} from './cutscene-poses.mjs';
import {createRestOccluders} from './rest-occluders.mjs';
import {compileTavernV4,resolveTavernV4} from './tavern-v4-route.mjs';
import {authored} from './cte/campaign-pilot.mjs';
import {createRims} from './cte/rims.mjs';
import {softenStart,walkRound} from './cte/walk-round.mjs';

// Published CTE packets used journalRole to mark a site with no hearth.
export function maintenanceRole(rest){
  if(rest.type==='preparation'||rest.objects?.supplies||rest.sockets?.supplies)return 'supplies';
  return rest.journalRole==='journal'&&!rest.objects?.campfire&&!rest.sockets?.campfire?'supplies':'campfire';
}
export const restObjectHeight={campfire:.44,supplies:.34,journal:.49,practice:.76,departure:1.02};
export const restActorSlots={archer:[2.4,.55],mage:[.8,1.05],occultist:[-.8,1.15],knight:[-2.4,.45]};
// [across, ahead] around the fire. Ahead points away from the rest camera.
// Each hero keeps one seat on the far half-ring, whoever else has joined.
const restCircleAngles={archer:68,mage:21,occultist:-21,knight:-68},restRingRadius=1.74;
export const restCircleSlots=Object.fromEntries(Object.entries(restCircleAngles).map(([cls,degrees])=>{
  const angle=degrees*Math.PI/180;
  return [cls,[Math.sin(angle)*restRingRadius,Math.cos(angle)*restRingRadius]];
}));
export const restMarkerHeight=(rest,role)=>rest.departure&&role==='departure' ? .80 : restObjectHeight[role];
export const restFov=(aspect,zoom=1,minimum=.28)=>2*Math.atan(Math.max(minimum,.328/aspect)/zoom)*180/Math.PI;
export const authoredRestFov=(pose,aspect,zoom=1,minimum=.28)=>pose?.fov?
  2*Math.atan(Math.tan(pose.fov*Math.PI/360)/zoom)*180/Math.PI:restFov(aspect,zoom,minimum);

// One composition for every campfire rest: a low three-quarter front view of
// the party around the fire. Prefer the closer, lower rest framing; fit the
// party and props rather than prescribing a fixed distance per chapter, then
// adjust yaw and pitch only if the view is obstructed. The lower screen keeps room for dialogue.
export const restCameraPitch=()=>16*Math.PI/180;
export const restCameraYaw=0;
export const restLensFov=(aspect)=>aspect<1?56:38;
export function restCameraPose(layout,aspect,zoom=1){
  const authored=aspect<1&&layout.rest.camera?.portrait||layout.rest.camera;
  if(authored){
    const from=(pose,drawn)=>pastTrunks(layout,aspect,{...pose,fov:authoredRestFov(pose,aspect)},drawn);
    // Upright, the wide shot's own place is the other way in, with a lens that holds them all.
    const pose=from(authored,true)??(authored===layout.rest.camera?null:from({...layout.rest.camera,target:middle(layout),fov:94}));
    if(pose)return zoom===1?pose:{...pose,fov:authoredRestFov(pose,aspect,zoom)};
  }
  const paths=[layout.stroll,layout.watchPaths,layout.treePaths].filter(paths=>paths?.length);
  // Start with the prior safe frame as a fallback/idle-path contract, not as a
  // distance or elevation clamp. On a phone the old fit could climb to 55°
  // and move 15 m from a 2 m person simply to fit horizontal props.
  const standard=fitRestCamera(layout,aspect,paths);
  const preferred=fitRestCamera(layout,aspect,paths,standard);
  const safe=preferred.clear&&standard.visible.every((visible,i)=>!visible||preferred.visible[i])?preferred:standard;
  const intimate=fitRestCamera(layout,aspect,paths,safe,true);
  const pose=intimate?.pose??safe.pose;
  return zoom===1?pose:{...pose,fov:authoredRestFov(pose,aspect,zoom)};
}
const middle=layout=>{
  const all=[...layout.actors.values(),...Object.keys(restObjectHeight).map(role=>layout[role]).filter(Boolean)];
  const mid=key=>(Math.min(...all.map(p=>p[key]))+Math.max(...all.map(p=>p[key])))/2;
  return [mid('x'),mid('y'),mid('z')+.9];
};
// The woods may grow in front of a lens that was set down before them. Then it
// moves over, as little as it can: round the camp, nearer and wider past the
// trunk, then higher. The party keeps the order in which it sat on the screen.
// null: no place near the drawn one sees them all.
function pastTrunks(layout,aspect,pose,drawn){
  const camera=new THREE.PerspectiveCamera(pose.fov,aspect,.08,200),target=new THREE.Vector3(pose.target[0],pose.target[2],pose.target[1]),v=new THREE.Vector3();
  const away=new THREE.Spherical().setFromVector3(v.set(pose.eye[0],pose.eye[2],pose.eye[1]).sub(target)),half=Math.tan(pose.fov*Math.PI/360);
  const place=(turn,near,lift,wide)=>{
    camera.fov=2*Math.atan(half*wide/near)*180/Math.PI;camera.updateProjectionMatrix();
    camera.position.setFromSphericalCoords(away.radius*near,Math.max(.5,away.phi-lift*Math.PI/180),away.theta+turn*Math.PI/180).add(target);
    camera.lookAt(target);camera.updateMatrixWorld();
  };
  const shot=()=>({...pose,eye:[camera.position.x,camera.position.z,camera.position.y],fov:camera.fov});
  const width=aspect<1?390:aspect>=2?844:960,height=width/aspect,x=p=>v.set(p.x,p.z+.7,p.y).project(camera).x;
  // From the training post to the sign in their order, nobody on the edge or under another.
  const order=['practice',...['archer','mage','occultist','knight'].filter(cls=>layout.actors.has(cls)),'departure'].map(key=>layout.actors.get(key)??layout[key]).filter(Boolean);
  const whole=()=>(!layout.campfire||!!layout.innkeeper||order.every((p,i)=>!i||x(p)-x(order[i-1])>=(aspect<1?.15:.13/aspect)))&&
    [...layout.actors.values()].every(p=>[0,2.05].every(up=>{v.set(p.x,p.z+up,p.y).project(camera);return Math.abs(v.x)<=.8&&Math.abs(v.y)<=.68;}))&&
    Object.keys(restObjectHeight).every(role=>{
      if(!layout[role])return true;
      const p=restPropTarget(role,layout[role],camera,width,height,v,!!layout.tavernSeat);
      return p.x>=26&&p.x<=width-26&&p.y>=26&&p.y<=height-26;
    });
  const walks=[layout.stroll,layout.watchPaths,layout.treePaths].filter(paths=>paths?.length);
  let open=null,tried=0;
  for(const lift of aspect<1?[0,7,14,22,30,38]:[0,7,14,22,30])for(const turn of [0,6,12,18,26,34,44,55,68])for(const near of aspect>=1?[1,.84,.7,1.16,.6,1.3]:drawn?[1,.84,.7,.58,.5,.42]:[1.8,1.5,1.25,1])for(const wide of [1,1.2])for(const side of turn?[1,-1]:[1]){
    place(side*turn,near,lift,wide);
    const asDrawn=drawn&&!turn&&!lift&&near===1&&wide===1;
    if(!asDrawn&&!whole()||restViewAudit(layout,camera,aspect).blocked.length)continue;
    if(asDrawn)return shot();
    // Moved over, a walk beside the camp is worth a little more, 설오's first.
    const seen=walks.reduce((n,paths)=>n+(visibleWatchPath(layout,camera,paths)?paths===layout.stroll?3:1:0),0);
    if(!open||seen>open.seen)open={seen,...shot()};
    if(seen>=walks.length+2||++tried>=16)break;
  }
  if(open)delete open.seen;
  return open;
}
function fitRestCamera(layout,aspect,paths,standard,cinematic=false){
  const closer=!!standard,portrait=aspect<1;
  const party=[...layout.actors.values()].flatMap(p=>[
    new THREE.Vector3(p.x,p.z,p.y),new THREE.Vector3(p.x,p.z+2.05,p.y)]);
  const props=[];
  for(const role of Object.keys(restObjectHeight)){
    const p=layout[role];
    if(!p)continue;
    const pair=[new THREE.Vector3(p.x,p.z-.05,p.y),new THREE.Vector3(p.x,p.z+restObjectHeight[role]+.30,p.y)];
    (role==='campfire'||role==='supplies'?party:props).push(...pair);
  }
  const hearth=layout.campfire??layout.supplies;
  const box=new THREE.Box3().setFromPoints([...party,...props]),target=box.getCenter(new THREE.Vector3());
  if(hearth){target.x=hearth.x;target.z=hearth.y;}
  const [fx,fy]=layout.forward,[sx,sy]=[fy,-fx];
  const degree=Math.PI/180,baseFov=restLensFov(aspect);
  const pitch=cinematic?restCameraPitch(aspect):closer?Math.max((portrait?26:23)*degree,standard.tilt-5*degree):(portrait?31:28)*degree;
  let fov=closer?2*Math.atan(Math.tan(baseFov*degree/2)*.92)/degree:baseFov;
  const camera=new THREE.PerspectiveCamera(fov,aspect,.08,200);
  const look=new THREE.Vector3(),eye=new THREE.Vector3(),local=new THREE.Vector3();
  const place=(distance,lift,tilt,yaw,shift=0)=>{
    const run=Math.cos(tilt)*distance,c=Math.cos(yaw),s=Math.sin(yaw);
    const dx=fx*c-sx*s,dy=fy*c-sy*s;
    look.copy(target);look.y+=lift;look.x-=dy*shift;look.z+=dx*shift;
    eye.set(look.x-(fx*c-sx*s)*run,look.y+Math.sin(tilt)*distance,look.z-(fy*c-sy*s)*run);
    camera.position.copy(eye);camera.lookAt(look);camera.updateMatrixWorld();
  };
  // Screen budget in normalized device coordinates. Landscape keeps the party
  // a little above centre for the dialogue strip; portrait centres the fire
  // and party, and keeps both side objects whole and away from the edge
  // (edge-swipe gestures swallow taps there).
  const side=.80;
  const propSide=cinematic?(portrait?.88:.91):closer?(portrait?.86:.90):(portrait?.82:.86);
  const top=cinematic?(portrait?.64:.66):closer?(portrait?.50:.67):(portrait?.46:.64);
  const bottom=cinematic?(portrait?-.64:-.33):closer?(portrait?-.50:-.23):(portrait?-.46:-.18);
  let ty=Math.tan(fov*Math.PI/360),tx=ty*aspect;
  const extent=(points)=>{
    let maxX=0,left=Infinity,right=-Infinity,maxY=-Infinity,minY=Infinity;
    for(const point of points){
      local.copy(point).applyMatrix4(camera.matrixWorldInverse);
      const depth=Math.max(.1,-local.z),x=local.x/(depth*tx),y=local.y/(depth*ty);
      left=Math.min(left,x);right=Math.max(right,x);maxX=Math.max(maxX,Math.abs(x));maxY=Math.max(maxY,y);minY=Math.min(minY,y);
    }
    return {maxX,left,right,maxY,minY};
  };
  // Centre the vertical extent inside the budget by sliding the look point,
  // then test the whole budget at that framing.
  const settle=(distance,tilt,yaw)=>{
    let lift=0,shift=0;
    place(distance,lift,tilt,yaw);
    for(let i=0;i<3;i++){
      const a=extent(party),b=extent(props);
      lift+=((Math.max(a.maxY,b.maxY)+Math.min(a.minY,b.minY))/2-(top+bottom)/2)*ty*distance*.92;
      if(cinematic){
        // Slide the lens with the actual cast rather than wasting one side
        // of a narrow frame when only part of the party has joined.
        const left=Math.min(a.left,b.left),right=Math.max(a.right,b.right);
        shift=THREE.MathUtils.clamp(shift+(left+right)*.5*tx*distance*.92,-.92,.92);
      }
      place(distance,lift,tilt,yaw,shift);
    }
    const a=extent(party),b=extent(props);
    if(cinematic){
      // Fit the complete physical target, not just its projected centre.
      const width=aspect<1?390:aspect>=2?844:960,height=width/aspect;
      for(const role of Object.keys(restObjectHeight))if(layout[role]){
        const {rect}=restPropTarget(role,layout[role],camera,width,height,local,!!layout.tavernSeat);
        if(rect.left<6||rect.right>width-6||rect.top<8||rect.bottom>height-8)return false;
      }
    }
    return a.maxX<=side&&b.maxX<=propSide&&Math.max(a.maxY,b.maxY)<=top+.01&&Math.min(a.minY,b.minY)>=bottom-.01;
  };
  const frame=(tilt,yaw)=>{
    let near=closer&&!cinematic?Math.max(2.5,standard.distance*.98):2.5,far=40;
    for(let i=0;i<15;i++){const mid=(near+far)/2;if(settle(mid,tilt,yaw))far=mid;else near=mid;}
    settle(far,tilt,yaw);
    return far;
  };
  // Keep the lens above the ground and clear of a ridge or rock behind it:
  // first swing around the fire, and only then look down more steeply. Every
  // candidate must pass the same audit the tests apply (restViewAudit).
  // Around a campfire the party reads left to right in class order, with
  // the training post on Seolo's left and the sign on Hwigyeom's right.
  const circle=layout.campfire&&!layout.innkeeper;
  const order=['practice',...['archer','mage','occultist','knight'].filter(cls=>layout.actors.has(cls)),'departure'];
  const ordered=()=>{
    if(!circle)return true;
    let last=-Infinity;
    for(const key of order){
      const p=layout.actors.get(key)??layout[key];
      if(!p)continue;
      const x=local.set(p.x,p.z+.7,p.y).project(camera).x;
      if(x-last<(portrait?.19:.16/aspect))return false;
      last=x;
    }
    return true;
  };
  const audit=(limit=Infinity)=>{
    // All penalties are nonnegative. A rejected pose cannot displace an
    // equally scored earlier fallback. Closer shots only accept clear poses.
    const penalty=ordered()?0:1000;
    if(penalty&&penalty>=limit)return null;
    const result=scoreRestView(layout,camera,aspect,limit-penalty);
    if(result&&penalty)return {...result,clear:false,score:result.score+penalty};
    return result;
  };
  const size=()=>{
    let sum=0,n=0;
    for(const p of layout.actors.values()){
      const base=local.set(p.x,p.z,p.y).project(camera).y;
      sum+=local.set(p.x,p.z+1.88,p.y).project(camera).y-base;n++;
    }
    return sum/Math.max(1,n);
  };
  if(cinematic){
    // Use a wider vertical lens on a narrow portrait screen to approach the
    // camp without a fisheye horizontal FOV; preserve the actual touch frame.
    // Lower shots are tried across both sides before increasing elevation.
    const prior=standard.pose;
    camera.fov=prior.fov;camera.updateProjectionMatrix();
    camera.position.set(prior.eye[0],prior.eye[2],prior.eye[1]);
    camera.lookAt(prior.target[0],prior.target[2],prior.target[1]);camera.updateMatrixWorld();
    const oldSize=size();
    let best=null;
    const lenses=portrait?[70,78,62,56]:[44,50,38];
    const turns=[0,7,-7,14,-14,24,-24,37,-37].map(x=>x*degree);
    const required=standard.visible;
    for(let tilt=pitch;tilt<=Math.min(standard.tilt+3*degree,60*degree)+1e-6;tilt+=4*degree){
      const candidates=[];
      for(const value of lenses){
        fov=value;camera.fov=fov;camera.updateProjectionMatrix();ty=Math.tan(fov*degree/2);tx=ty*aspect;
        for(const yaw of turns){
          const distance=frame(tilt,yaw);
          const ratio=size()/Math.max(.001,oldSize);
          if(ratio<.99||!ordered())continue;
          const score=ratio+(standard.tilt-tilt)/degree*.024-(standard.distance-distance)/standard.distance*.18;
          if(!best||score>best.score)candidates.push({score,tilt,distance,yaw,fov,eye:eye.clone(),look:look.clone()});
        }
      }
      // Sort the cheap projected-size candidates before doing the costly
      // terrain/visual/idle visibility checks. Stop at the best clear shot.
      candidates.sort((a,b)=>b.score-a.score);
      for(const candidate of candidates){
        const {eye:from,look:at,fov:lens}=candidate;
        camera.fov=lens;camera.updateProjectionMatrix();camera.position.copy(from);camera.lookAt(at);camera.updateMatrixWorld();
        if(!audit(0)?.clear)continue;
        const visible=paths.map(points=>!!visibleWatchPath(layout,camera,points));
        if(required.some((yes,i)=>yes&&!visible[i]))continue;
        best={...candidate,visible,pose:{eye:[from.x,from.z,from.y],target:[at.x,at.z,at.y],fov:lens}};
        break;
      }
      // The lower shot is the purpose of this view. Only compare the next
      // pitch band after a clear candidate; do not climb to a tactical view.
      if(best&&tilt>=best.tilt+4*degree-1e-6)break;
    }
    return best;
  }
  let chosen=null,best=null;
  const tilts=[];
  const limit=closer?standard.tilt:60*degree;
  for(let tilt=pitch;tilt<=limit+1e-6;tilt+=3*degree)tilts.push(tilt);
  if(closer&&tilts.at(-1)<limit-1e-6)tilts.push(limit);
  const yaws=closer?[standard.yaw,standard.yaw-7*degree,standard.yaw+7*degree].filter(yaw=>Math.abs(yaw)<=37*degree+1e-6):
    [0,-7,7,-14,14,24,-24,37,-37].map(yaw=>yaw*degree);
  search:for(const tilt of tilts){
    for(const yaw of new Set(yaws)){
      const distance=frame(tilt,yaw),result=audit(closer?0:best?.score);
      if(!result)continue;
      if(result.clear){chosen={distance,tilt,yaw};break search;}
      if(!best||result.score<best.score)best={distance,tilt,yaw,score:result.score};
    }
  }
  // Nothing is fully clear: keep the least obstructed view, never a blind one.
  if(!chosen&&closer)return {clear:false};
  if(!chosen)frame(best.tilt,best.yaw);
  const lens=fov;
  return {clear:!!chosen,...(chosen??best),pose:{eye:[eye.x,eye.z,eye.y],target:[look.x,look.z,look.y],fov:lens},
    visible:paths.map(points=>!!visibleWatchPath(layout,camera,points))};
}

// What the rest lens must see: every hero's legs, chest and head and each
// rest object, past terrain (collision sweep) and drawn scenery (visual
// volumes). Around the party and its objects on screen nothing but low
// grass may stand in front; elsewhere scenery may frame the shot, a fern or
// rock along the bottom edge is set dressing, but it may not fill the frame.
export const restViewLimits={cover:.32,margin:[.12,.16]};
const restSightHeights=[.55,1.1,1.6];
const grass=new Set(['fern','shrub','mountain-grass']);
// Protect the centre of each projected control, using the same minimum touch
// size as the DOM. A candidate must work for either posture on each log.
function interactionProbes(layout,camera,aspect){
  const width=aspect<1?390:aspect>=2?844:960;
  const height=width/aspect,v=new THREE.Vector3();
  const project=(p,h)=>{
    v.set(p.x,p.z+h,p.y).project(camera);
    return {x:(1+v.x)*width/2,y:(1-v.y)*height/2};
  };
  const props=[];
  for(const key of Object.keys(restObjectHeight)){
    if(layout[key])props.push({...restPropTarget(key,layout[key],camera,width,height,v,!!layout.tavernSeat),key});
  }
  const people=[];
  const body=(key,p,seated)=>{
    const base=project(p,0),head=project(p,seated?1.42:1.88);
    const radius=restBodyWidth(width,height)/2;
    return {key,...project(p,seated?.79:1.02),rect:{left:base.x-radius,right:base.x+radius,top:head.y-4,bottom:base.y+6}};
  };
  for(const [cls,site] of layout.actors){
    const seat=layout.logSeats.get(cls);
    people.push(body(cls,layout.tavernSeat??site,seat||layout.tavernSeat));
    if(seat?.stand)people.push(body(cls,seat.stand,false));
  }
  const inside=(p,r)=>p.x>r.left-1&&p.x<r.right+1&&p.y>r.top-1&&p.y<r.bottom+1;
  const obstacles=[...props,...people];
  const blocker=p=>obstacles.find(o=>o.key!==p.key&&(inside(p,o.rect)||inside(o,p.rect)));
  return {obstacles,blocker,walkBlocked:(cls,p)=>blocker(body(cls,p,false))};
}

export function restViewAudit(layout,camera,aspect=camera.aspect){
  return scoreRestView(layout,camera,aspect,Infinity);
}

function scoreRestView(layout,camera,aspect,limit){
  const {floor,sweep,visual}=layout,blocked=[];
  camera.updateMatrixWorld();
  const eye={x:camera.position.x,y:camera.position.z,z:camera.position.y};
  const support=floor?.(eye.x,eye.y);
  if(support&&eye.z<support.z+.6)blocked.push({who:'lens',by:'ground'});
  const {obstacles,blocker}=interactionProbes(layout,camera,aspect);
  for(const p of obstacles){
    const other=blocker(p);
    if(other)blocked.push({who:p.key,by:other.key});
  }
  const sights=[];
  for(const [cls,p] of layout.actors)for(const h of [0,...restSightHeights,2.05])sights.push({who:cls,x:p.x,y:p.y,z:p.z+h,probe:h>0&&h<2});
  for(const role of Object.keys(restObjectHeight)){
    const p=layout[role];
    if(p)sights.push({who:role,x:p.x,y:p.y,z:p.z+restObjectHeight[role]*.7+.1,probe:true});
  }
  const screen=new THREE.Vector3(),box={left:Infinity,right:-Infinity,bottom:Infinity,top:-Infinity};
  for(const point of sights){
    screen.set(point.x,point.z,point.y).project(camera);
    box.left=Math.min(box.left,screen.x);box.right=Math.max(box.right,screen.x);
    box.bottom=Math.min(box.bottom,screen.y);box.top=Math.max(box.top,screen.y);
    if(!point.probe)continue;
    if(sweep?.(point,eye)){blocked.push({who:point.who,by:'terrain'});continue;}
    const hit=visual?.first(eye,point,.55);
    if(hit)blocked.push({who:point.who,by:hit.row.id});
  }
  // The 280 foreground rays can only add to this lower bound.
  const obstruction=blocked.length*100;
  if(blocked.length&&obstruction>=limit)return null;
  const [mx,my]=restViewLimits.margin;
  box.left-=mx;box.right+=mx;box.bottom-=my;box.top+=my;
  // Screen grid, out to the fire's depth.
  const hearth=layout.campfire??layout.supplies;
  let cover=0,central=0,cells=0;
  const covering=new Set();
  if(visual&&hearth){
    const inverse=camera.matrixWorldInverse,toWorld=camera.matrixWorld;
    const local=new THREE.Vector3(hearth.x,hearth.z+.3,hearth.y).applyMatrix4(inverse);
    const depth=-local.z-.9,ty=Math.tan(camera.fov*Math.PI/360),tx=ty*aspect;
    const ray=new THREE.Vector3();
    for(let i=0;i<20;i++)for(let j=0;j<14;j++){
      const nx=-.95+1.9*i/19,ny=-.95+1.9*j/13;
      ray.set(nx*tx*depth,ny*ty*depth,-depth).applyMatrix4(toWorld);
      cells++;
      const hit=visual.first(eye,{x:ray.x,y:ray.z,z:ray.y},0,.22);
      if(!hit)continue;
      cover++;
      if(!grass.has(hit.row.asset)&&nx>box.left&&nx<box.right&&ny>box.bottom&&ny<box.top){central++;covering.add(hit.row.id);}
    }
  }
  cover=cells?cover/cells:0;
  const clear=!blocked.length&&!central&&cover<=restViewLimits.cover;
  return {clear,blocked,cover,central,covering:[...covering],score:obstruction+central*4+cover*20};
}

// CTE locations and campaign anchors are XY metres. Support supplies height.
export function compileRestMetadata(stage,locations,manifest,placements){
  if(manifest.rest?.enabled===false)throw Error(`Campaign rest is required for chapter ${stage}`);
  const source=manifest.rest??{};
  const id=source.locationId??`rest-${authored.entry(stage).folder}`;
  const location=locations.find(row=>row.id===id);
  if(!location)throw Error(`Unknown rest location ${id}`);
  const {x,y,width,height}=location.rect;
  const start=manifest.anchors?.start?.xy??manifest.anchors?.start;
  const xy=point=>Array.isArray(point)&&point.length===2&&point.every(Number.isFinite);
  const inside=([u,v])=>u>=x&&u<=x+width&&v>=y&&v<=y+height;
  const center=source.center??[x+width/2,y+height/2];
  if(!xy(start)||!xy(center)||!inside(center))throw Error(`Invalid rest center or start anchor for ${id}`);
  const direction=source.heading??[start[0]-center[0],start[1]-center[1]];
  if(!xy(direction)||Math.hypot(...direction)<.01)throw Error(`Invalid rest heading for ${id}`);
  // Under a roof the highest surface is not the one they camp on: `z` is the
  // height of the pad and `surfaceId`, when given, the only surface it may use.
  const {z,surfaceId}=source;
  if(z!==undefined&&!Number.isFinite(z)||surfaceId!==undefined&&(typeof surfaceId!=='string'||z===undefined))
    throw Error(`Invalid rest height for ${id}`);
  const departureMode=source.departureMode??'direct',version=source.departure?.version;
  if(!['direct','authored-cinematic'].includes(departureMode)||
    (departureMode==='authored-cinematic'?(stage!==1||version!==4):version!==undefined))
    throw Error(`Unapproved rest departure mode for ${id}`);
  const v4=departureMode==='authored-cinematic'?compileTavernV4(source,locations,placements,start,manifest.actorSites):null;
  const route=v4?.route??source.departure?.route;
  if(route&&(!Array.isArray(route)||route.length<2||!route.every(xy)||route.some((p,i)=>i&&Math.hypot(p[0]-route[i-1][0],p[1]-route[i-1][1])<.01)||!inside(route[0])||
    Math.hypot(route.at(-1)[0]-start[0],route.at(-1)[1]-start[1])>.02))throw Error(`Invalid rest departure route for ${id}`);
  const camera=source.camera;
  const validCamera=pose=>[pose.eye,pose.target].every(p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite))&&
    Math.hypot(...pose.eye.map((value,index)=>value-pose.target[index]))>=.5&&
    (pose.fov===undefined||pose.fov>=28&&pose.fov<=85);
  if(camera&&(!validCamera(camera)||camera.portrait&&!validCamera(camera.portrait)))throw Error(`Invalid rest camera for ${id}`);
  const type=source.type??'rest';
  if(!['rest','preparation'].includes(type))throw Error(`Unknown rest type for ${id}`);
  const preparation=type==='preparation';
  if(preparation&&(source.practice===true||source.seat||source.innkeeper||source.lamps||source.departure?.version))
    throw Error(`Preparation cannot use practice or tavern staging for ${id}`);
  if(preparation&&!route)throw Error(`Preparation requires a departure route for ${id}`);
  const practice=!preparation&&source.practice!==false;
  const journalRole=preparation||source.objects?.journal||source.sockets?.journal?'journal':'campfire';
  const role=maintenanceRole({...source,journalRole});
  if(role==='supplies'&&(source.objects?.campfire||source.sockets?.campfire))throw Error(`Conflicting maintenance anchors for ${id}`);
  const roles=['journal',role,'departure',...(practice?['practice']:[])];
  const sockets=v4?.sockets??source.sockets??{};
  for(const [role,foot] of Object.entries(sockets)){
    if(!roles.includes(role)||!xy(foot)||!inside(foot))throw Error(`Invalid rest ${role} socket for ${id}`);
  }
  const {lamps,arrival}=source;
  if(arrival&&(!xy(arrival.stand)||!inside(arrival.stand)||!xy(arrival.toward)||Math.hypot(arrival.toward[0]-arrival.stand[0],arrival.toward[1]-arrival.stand[1])<1))
    throw Error(`Invalid rest arrival for ${id}`);
  const {innkeeper,seat}=v4??source;
  if(innkeeper&&(!xy(innkeeper)||!inside(innkeeper)))throw Error(`Invalid innkeeper socket for ${id}`);
  if(seat&&(!xy(seat)||!inside(seat)))throw Error(`Invalid seat socket for ${id}`);
  if(lamps&&(!Array.isArray(lamps)||lamps.length>3||lamps.some(p=>!Array.isArray(p)||
    p.length!==3||!p.every(Number.isFinite)||!inside(p.slice(0,2)))))throw Error(`Invalid rest lamps for ${id}`);
  const objects={},used=new Set();
  for(const [role,ref] of Object.entries(source.objects??{})){
    const model=placements.find(p=>p.kind==='doodad'&&p.id===ref);
    if(!roles.includes(role)||!model||used.has(ref)||!inside([model.x,model.y]))throw Error(`Invalid rest ${role} for ${id}`);
    used.add(ref);objects[role]={id:ref,x:model.x,y:model.y,z:model.z,radius:model.radius};
  }
  const cues=v4?.cues;
  return {id,type,departureMode,journalRole,name:location.name,rect:[x,y,x+width,y+height],stage,center,direction,objects,sockets,start,route,
    camera,innkeeper,lamps,seat,...(z!==undefined&&{z}),...(surfaceId&&{surfaceId}),...(v4&&{seatId:v4.seatId}),...(!practice&&{practice:false}),...(arrival&&{arrival}),...(cues&&{departure:cues})};
}

// A log is only as wide as its own place on the ring. Check the ends and
// both boots on the actual surface, independently of the other seats.
function logAt(cls,site,fire,floor,clear,company,open){
  const heading=Math.atan2(fire.x-site.x,fire.y-site.y);
  const length=cls==='mage'?1.02:.82,radius=cls==='occultist'?.19:.22;
  const seat={...site,cls,heading,length,radius};
  const diameter=radius*2;
  const log={...site,rotation:heading,visual:{act1Model:{solid:[length,diameter,diameter],scale:1}}};
  const pose=tavernSeatPose(log,{x:site.x,z:site.y},heading,floor);
  if(!pose)return null;
  const {hip,feet,forward,lateral}=pose;
  for(const sign of [-1,1]){
    const end=clear(site.x+sign*lateral.x*length*.38,site.y+sign*lateral.z*length*.38,.13);
    if(!end||Math.abs(end.z-site.z)>.22)return null;
  }
  const stance=cls==='knight'?[.41,.46,.23]:cls==='mage'?[.59,.38,.15]:
    cls==='occultist'?[.25,.41,.12]:[.42,.45,.15];
  for(const [i,foot] of feet.entries()){
    foot.copy(hip).addScaledVector(forward,stance[i]).addScaledVector(lateral,i?-stance[2]:stance[2]);
    const ground=clear(foot.x,foot.z,.09);
    if(!ground||Math.abs(site.z-ground.z)>.33)return null;
    foot.y=ground.z+.069;
  }
  pose.bothHands=cls==='knight'||cls==='archer';
  const x=(feet[0].x+feet[1].x)/2,y=(feet[0].z+feet[1].z)/2;
  const step=Math.max(0,.54-Math.hypot(x-site.x,y-site.y));
  // At the open end of the log Seolo stays clear of the seated mage's
  // silhouette. Her optional walk starts at this very same support.
  const side=cls==='archer'&&company?-.89:cls==='knight'?.78:cls==='mage'?-.20:cls==='occultist'?.20:0;
  const rise=side=>{
    const sx=x+step*forward.x+side*lateral.x,sy=y+step*forward.z+side*lateral.z,base=clear(sx,sy,.28);
    return base&&Math.abs(base.z-site.z)<.22?{x:sx,y:sy,z:base.z}:null;
  };
  // Beside somebody else's log or the sign there is no room to stand up: a little along, then.
  const free=side=>{const at=rise(side);return at&&open(at)?at:null;};
  let stand=null;
  for(const along of [0,.15,-.15,.3,-.3,.45,-.45,.6,-.6,.8,-.8])if(stand??=free(side+along))break;
  stand??=rise(side);
  return {...seat,pose,stand};
}

// A few straight steps from where someone rises off a log, or null.
// All terrain work is done here. The display samples this short strip.
function straightWalk(seat,dx,dy,length,clear,occupied){
  const {x,y}=seat.stand,points=[],steps=Math.ceil(length/.17);
  for(let i=0;i<=steps;i++){
    const px=x+dx*i*length/steps,py=y+dy*i*length/steps;
    if(occupied.some(p=>p.x===seat.x&&p.y===seat.y?
      Math.hypot(px-p.x,py-p.y)<.46:Math.hypot(px-p.x,py-p.y)<p.radius+.43))return null;
    const ground=clear(px,py,.29);
    if(!ground||i&&Math.abs(points[i-1].z-ground.z)>.078)return null;
    points.push({x:px,y:py,z:ground.z});
  }
  return {cls:seat.cls,points,heading:Math.atan2(dx,dy),length};
}

// Step clear of the log on the fire side before turning out toward the road.
function watchPaths(seat,forward,clear,occupied,trees){
  if(!seat?.stand)return [];
  const {x,y}=seat.stand;
  const paths=[];
  function straight(dx,dy,length,tree){
    const path=straightWalk(seat,dx,dy,length,clear,occupied);
    if(path)paths.push({...path,tree});
  }
  if(trees){
    for(const tree of trees){
      const dx=tree.x-x,dy=tree.y-y,d=Math.hypot(dx,dy);
      if(d>4.2||d<1.7||dx*forward[0]+dy*forward[1]<=0||!/^(pine|tree|oak|ginkgo|willow)/.test(tree.asset))continue;
      const length=d-(tree.radius??.35)-.55;
      if(length>=1&&length<=3)straight(dx/d,dy/d,length,tree);
    }
    return paths;
  }
  const sign=seat.cls==='archer'?-1:1;
  for(const offset of [.16,0,.38,.54,-.18,-.32]){
    const across=offset*sign,along=-Math.sqrt(1-across*across);
    straight(forward[0]*along-forward[1]*across,forward[1]*along+forward[0]*across,1.67);
  }
  return paths;
}

export function visibleWatchPath(layout,camera,paths=layout.watchPaths){
  if(!paths.length)return null;
  const eye={x:camera.position.x,y:camera.position.z,z:camera.position.y},v=new THREE.Vector3();
  const {walkBlocked}=interactionProbes(layout,camera,camera.aspect);
  return paths.find(({cls,points})=>points.every(p=>!walkBlocked(cls,p)&&[0,1,2.02].every(h=>{
    v.set(p.x,p.z+h,p.y).project(camera);
    if(Math.abs(v.x)>.85||v.y<-.70||v.y>.72||v.z>1)return false;
    if(!h)return true;
    const at={...p,z:p.z+h};
    return !layout.sweep(at,eye)&&!layout.visual.first(eye,at,.55);
  })));
}

export function placeMapRest(packet,spatial,classes){
  const rest=packet.campaign?.rest;
  if(!rest)return null;
  const {rect:[left,top,right,bottom],center,direction}=rest;
  const preparing=rest.type==='preparation';
  const [px,py,pr,pb]=packet.cte.playBounds;
  const overlapsPlay=(x,y,r)=>Math.hypot(Math.max(px-x,0,x-pr),Math.max(py-y,0,y-pb))<=r;
  const d=Math.hypot(...direction),[dx,dy]=direction.map(n=>n/d);
  const forward=preparing?[-dy,dx]:[dx,dy],side=[forward[1],-forward[0]];
  const occupied=[];
  // As high as a bank beside the pad may rise, and below any roof over it.
  const ceiling=Number.isFinite(rest.z)?rest.z+1.6:Infinity;
  const floor=(x,y)=>{
    const support=spatial.support(x,y,ceiling,t=>t.landable&&t.kind!=='water'&&(!rest.surfaceId||t.surfaceId===rest.surfaceId));
    const water=spatial.support(x,y,ceiling,t=>t.kind==='water');
    if(!support||water&&water.z>=support.z-.02)return null;
    return support;
  };
  // What is drawn beyond a collider is no place to sit or walk either.
  const rims=createRims(packet);
  const dryFoot=(foot,radius,ignoreProp)=>!rims.depth(foot,radius,ignoreProp)&&spatial.movement.canStand(foot,radius,undefined,false,ignoreProp,true)&&
    spatial.movement.footprint(foot,radius).every(p=>p&&spatial.movement.waterDepth(p)<.02);
  const samples=[[0,0],[0,-.5],[0,.5],[-.5,0],[.5,0],[-.45,-.45],[.45,-.45],[-.45,.45],[.45,.45],
    [0,-1],[0,1],[-1,0],[1,0],[-.7,1],[.7,1],[-.7,-1],[.7,-1]];
  const views=rest.camera?[[rest.camera,640,420],[rest.camera.portrait??rest.camera,333,720]].map(([pose,w,h])=>{
    const [x,y,z]=pose.eye,[tx,ty,tz]=pose.target;
    const camera=new THREE.PerspectiveCamera(authoredRestFov(pose,w/h),w/h,.08,200);
    camera.position.set(x,z,y);camera.lookAt(tx,tz,ty);camera.updateMatrixWorld();
    return {camera,w,h,eye:{x,y,z},anchors:[]};
  }):[];
  const project=({camera,w,h},{x,y,z},height)=>{
    const p=new THREE.Vector3(x,z+height,y).project(camera);
    return {x:THREE.MathUtils.clamp((p.x+1)*w/2,52,w-52),y:(1-p.y)*h/2,visible:Math.abs(p.x)<1&&p.z<1&&p.y>-.87&&p.y<.75};
  };
  // A trunk that grew up at the lens hides the whole ground. The lens steps aside for that
  // (restView), so only what stands out in the camp decides where things can lie.
  const past=(eye,foot)=>{
    const d=Math.hypot(foot.x-eye.x,foot.y-eye.y),t=Math.min(.5,3.6/d);
    return {x:eye.x+(foot.x-eye.x)*t,y:eye.y+(foot.y-eye.y)*t,z:eye.z+(foot.z+1-eye.z)*t};
  };
  function visible(foot,role){
    const height=restMarkerHeight(rest,role);
    return views.every(view=>{
      const at=project(view,foot,height);
      return at.visible&&view.anchors.every(p=>Math.abs(p.x-at.x)>=58||Math.abs(p.y-at.y)>=49)&&
        !spatial.collision.sweep(past(view.eye,foot),{...foot,z:foot.z+height},0);
    });
  }
  function probe(x,y,radius,role){
    if(x-radius<left||x+radius>right||y-radius<top||y+radius>bottom||
      overlapsPlay(x,y,radius))return null;
    const foot=floor(x,y);
    if(!dryFoot(foot,radius))return null;
    if(role&&!visible({x,y,z:foot.z},role))return null;
    if(occupied.some(p=>Math.hypot(p.x-x,p.y-y)<p.radius+radius+.17))return null;
    return foot;
  }
  function findSite(origin,across,ahead,radius,candidates=samples,role){
    for(const [ax,ay] of candidates){
      const x=origin[0]+side[0]*(across+ax)+forward[0]*(ahead+ay);
      const y=origin[1]+side[1]*(across+ax)+forward[1]*(ahead+ay);
      const foot=probe(x,y,radius,role);
      if(!foot)continue;
      occupied.push({x,y,radius});return {x,y,z:foot.z};
    }
    return null;
  }
  // Slide the fire inside the rest area until every present hero's ring seat
  // stands on dry, open ground. Shallow sites move the fire toward the camera.
  function ringFire(present){
    const at=(o,a,b)=>[o[0]+side[0]*a+forward[0]*b,o[1]+side[1]*a+forward[1]*b];
    // A hero already standing at the authored route start fixes the ring.
    const fixed=[...actors.keys()].filter(cls=>restCircleSlots[cls]);
    const anchor=fixed[0]&&actors.get(fixed[0]);
    // Its own seat first, then any other place on the far half-ring.
    const angles=anchor?[restCircleAngles[fixed[0]],-66,66,-44,44,-22,22,0]:[];
    const origins=angles.map(degrees=>{
      const angle=degrees*Math.PI/180,fire=at([anchor.x,anchor.y],-Math.sin(angle)*restRingRadius,-Math.cos(angle)*restRingRadius);
      const d=[fire[0]-center[0],fire[1]-center[1]];
      return [d[0]*side[0]+d[1]*side[1],d[0]*forward[0]+d[1]*forward[1]];
    });
    for(const ahead of [.35,0,-.45,-.9,-1.35,-1.8])for(const across of [0,-.7,.7,-1.4,1.4])origins.push([across,ahead]);
    for(const [across,ahead] of origins){
      const fire=at(center,across,ahead);
      if(!probe(...fire,.54,'campfire'))continue;
      const seats=present.filter(cls=>!actors.has(cls)).map(cls=>at(fire,...restCircleSlots[cls]));
      if(seats.every(([x,y])=>probe(x,y,.3)&&Math.hypot(x-fire[0],y-fire[1])>.9))return [across,ahead];
    }
    return [0,.35];
  }
  function requireSite(site,role){
    if(!site)throw Error(`No dry, visible ${role} support at ${rest.id}`);
    return site;
  }
  for(const p of Object.values(rest.objects)){
    const r=p.radius??.45,foot=floor(p.x,p.y);
    if(p.x-r<left||p.x+r>right||p.y-r<top||p.y+r>bottom||
      overlapsPlay(p.x,p.y,r)||!dryFoot(foot,r,p.id)||
      Math.abs(foot.z-p.z)>.12)throw Error(`Rest doodad lacks dry support at ${rest.id}: ${p.id}`);
    occupied.push({...p,radius:r});
  }
  const route=rest.route?.map(([x,y])=>({x,y,z:floor(x,y)?.z}));
  const v4=rest.departure?.version===4;
  const actors=new Map();
  if(route&&classes.includes('archer'))actors.set('archer',requireSite(findSite(rest.route[0],0,0,.28,[samples[0]]),'departure actor'));
  const innkeeper=rest.innkeeper&&requireSite(findSite(rest.innkeeper,0,0,.22,[samples[0]]),'innkeeper');
  let tavernSeat,tavernDaybed,tavernMeal,seatedPose;
  if(innkeeper&&actors.has('archer')){
    const daybed=packet.placements.find(row=>row.id===(rest.seatId??'rest-01-platform')&&row.asset==='tavern-daybed');
    if(daybed){
      const socket=rest.seat??[daybed.x-1.10,daybed.y-.04],foot=floor(...socket);
      if(foot&&(rest.seat?Math.hypot(daybed.x-foot.x,daybed.y-foot.y)<1.45:dryFoot(foot,.28))){
        tavernSeat={x:foot.x,y:foot.y,z:foot.z};
        tavernDaybed=daybed;
        const model=daybed.visual?.act1Model;
        if(model?.solid){
          const [long,wide,high]=model.solid.map(size=>size*model.scale);
          // Place the tray on the unoccupied end, across from the bow.
          const along=long*.27,across=-wide*.18;
          const c=Math.cos(daybed.rotation),s=Math.sin(daybed.rotation);
          tavernMeal={x:daybed.x+c*along+s*across,y:daybed.y+c*across-s*along,
            z:daybed.z+high,rotation:daybed.rotation,scale:model.scale};
        }
      }
    }
  }
  if(v4){
    if(!tavernSeat)throw Error(`Tavern V4 seat lacks a daybed and dry ground: ${rest.id}`);
    // Sit on the long front edge, facing out of the bed. Facing the host used
    // to snap the pelvis to its far end while buttons and bow stayed behind.
    const face=tavernDaybed.rotation;
    seatedPose=tavernSeatPose(tavernDaybed,{x:tavernSeat.x,z:tavernSeat.y},face,floor);
    if(!seatedPose)throw Error(`Tavern V4 feet lack ground below the daybed edge: ${rest.id}`);
    tavernSeat={x:seatedPose.hip.x,y:seatedPose.hip.z,z:floor(seatedPose.hip.x,seatedPose.hip.z)?.z??tavernSeat.z};
    const [leftFoot,rightFoot]=seatedPose.feet;
    const stance=floor((leftFoot.x+rightFoot.x)/2,(leftFoot.z+rightFoot.z)/2);
    if(!dryFoot(stance,.22))throw Error(`Tavern V4 standing position blocked at the daybed: ${rest.id}`);
    route.unshift(stance);
  }
  function validateRoute(points){
    if(points.some(p=>!Number.isFinite(p.z)))throw Error(`Rest route lacks support at ${rest.id}`);
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],run=Math.hypot(b.x-a.x,b.y-a.y),steps=Math.ceil(run/.24);
      let previous=a.z;
      for(let step=1;step<=steps;step++){
        const x=a.x+(b.x-a.x)*step/steps,y=a.y+(b.y-a.y)*step/steps,foot=floor(x,y);
        if(!dryFoot(foot,.28)||Math.abs(foot.z-previous)>.13)throw Error(`Rest route blocked at ${rest.id} near (${x.toFixed(2)}, ${y.toFixed(2)})`);
        previous=foot.z;
      }
    }
  }
  for(const [role,foot] of Object.entries(rest.objects)){
    for(const view of views)view.anchors.push(project(view,foot,restMarkerHeight(rest,role)));
  }
  function object(role,across,ahead,radius){
    if(rest.objects[role])return rest.objects[role];
    const origin=rest.sockets?.[role]??[center[0]+side[0]*across+forward[0]*ahead,center[1]+side[1]*across+forward[1]*ahead];
    const fixed=v4&&rest.sockets?.[role];
    let foot=findSite(origin,0,0,radius,fixed?[samples[0]]:samples,role);
    if(fixed)requireSite(foot,`${role} Location`);
    if(!foot){
      const candidates=[];
      for(let x=left+radius;x<=right-radius;x+=.45)for(let y=top+radius;y<=bottom-radius;y+=.45){
        const dx=x-origin[0],dy=y-origin[1];
        candidates.push([dx*side[0]+dy*side[1],dx*forward[0]+dy*forward[1]]);
      }
      candidates.sort((a,b)=>Math.hypot(...a)-Math.hypot(...b));
      foot=requireSite(findSite(origin,0,0,radius,candidates,role),role);
    }
    for(const view of views)view.anchors.push(project(view,foot,restMarkerHeight(rest,role)));
    return foot;
  }
  const present=classes.filter(cls=>restActorSlots[cls]);
  const dryCamp=maintenanceRole(rest)==='supplies';
  const circle=!dryCamp&&!v4&&!innkeeper;
  const [ringAcross,ringAhead]=circle&&!rest.objects.campfire&&!rest.sockets?.campfire?ringFire(present):[0,.35];
  const campfire=dryCamp?null:object('campfire',ringAcross,ringAhead,.54);
  const supplies=dryCamp?object('supplies',-.55,-1.25,.4):null;
  const hearth=campfire??supplies;
  // Campfire rests seat the party on the far half of a ring around the fire,
  // facing it and the camera. Other sites keep their authored line.
  const slots=circle?restCircleSlots:preparing?{mage:[1.18,.4],occultist:[-1.08,.45],knight:[-2.15,.1]}:restActorSlots;
  const origin=circle?[hearth.x,hearth.y]:center;
  // A house drawn where the seat was meant: the nearest free ground round it.
  const wider=[1.4,1.8,2.2,2.6,3].flatMap(r=>Array.from({length:16},(_,i)=>[r*Math.cos(i*Math.PI/8),r*Math.sin(i*Math.PI/8)]));
  for(const cls of Object.keys(restActorSlots)){
    if(classes.includes(cls)&&!actors.has(cls)&&slots[cls])
      actors.set(cls,requireSite(findSite(origin,...slots[cls],.3)??findSite(origin,...slots[cls],.3,wider),cls));
  }
  // Around a ring the training post and the sign flank the fire itself.
  const hearthX=circle?(hearth.x-center[0])*side[0]+(hearth.y-center[1])*side[1]:0;
  const hearthY=circle?(hearth.x-center[0])*forward[0]+(hearth.y-center[1])*forward[1]:0;
  const practice=rest.practice===false?null:object('practice',circle?hearthX+2.40:3.55,circle?hearthY+1.60:1.6,.36);
  const departure=object('departure',circle?hearthX-(actors.has('knight')?2.45:actors.has('occultist')?2.15:1.95):preparing?-3.15:-3.55,circle?hearthY+1.30:.15,.32);
  const journal=object('journal',v4?-.39:preparing?2.35:hearthX+2.35,v4?-3.02:preparing?-.35:hearthY-.15,v4?.30:.42);
  // The walk was drawn before the sign and the book were set out: past them, not through.
  if(v4){
    const [sx,sy]=rest.route[0],others=occupied.filter(p=>p.x!==sx||p.y!==sy);
    const free=(x,y)=>!others.some(p=>Math.hypot(p.x-x,p.y-y)<p.radius+.27)&&dryFoot(floor(x,y),.28);
    const line=route.map(({x,y,z})=>({x,y,z})),round=walkRound(line,free)??line;
    route.splice(0,route.length,...softenStart(round,free).map(p=>({...p,z:floor(p.x,p.y)?.z})));
  }
  else if(route){
    // A sapling or a stone that came to lie on the walk is gone round as well.
    const line=route.flatMap((a,i)=>{
      const b=route[i+1],n=b?Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/.24):1;
      return Array.from({length:n},(_,k)=>b?{x:a.x+(b.x-a.x)*k/n,y:a.y+(b.y-a.y)*k/n}:{x:a.x,y:a.y});
    }),round=walkRound(line,(x,y)=>dryFoot(floor(x,y),.28));
    if(round&&round!==line)route.splice(0,route.length,...round.map(p=>({...p,z:floor(p.x,p.y)?.z})));
  }
  if(route)validateRoute(route);
  const staged=v4?resolveTavernV4(rest.departure,route):rest.departure;
  if(v4){
    for(const [key,distance,height] of [['knot',staged.knotStop,0],['lantern',staged.knotStop,-.13]]){
      const target=staged.targets[key],walker=sampleDeparture(route,distance,floor);
      const eye={...walker,z:walker.z+1.51};
      const hit=spatial.collision.sweep(eye,{x:target.x,y:target.y,z:target.z+height},0);
      if(Math.hypot(target.x-walker.x,target.y-walker.y)>12||hit&&hit.t<.90)
        throw Error(`Tavern V4 target ${target.id} is beyond sight at ${key}${hit?' (blocked by '+hit.id+')':''}`);
    }
    const {actor}=staged.deer,way=staged.deer.route.map(([x,y])=>{
      const foot=floor(x,y);
      if(!foot||!dryFoot(foot,.3))throw Error(`Tavern V4 deer ${actor} cannot stand near (${x.toFixed(2)}, ${y.toFixed(2)})`);
      return {x,y,z:foot.z};
    });
    const from=sampleDeparture(route,staged.silhouette,floor),there=way[0];
    const hit=spatial.collision.sweep({...from,z:from.z+1.51},{...there,z:there.z+1},0);
    if(hit&&hit.t<.95)throw Error(`Tavern V4 deer ${actor} is hidden where 설오 should first see it (${hit.id??hit.surfaceId})`);
    staged.deer={actor,route:way};
  }
  const clear=(x,y,r)=>{
    if(x-r<left||x+r>right||y-r<top||y+r>bottom||overlapsPlay(x,y,r))return null;
    const p=floor(x,y);
    return p&&dryFoot(p,r)?p:null;
  };
  const logSeats=new Map();
  // Logs lie square to the fire; the signs, the book and the fire itself are round.
  const roomAt=(cls,p)=>[...actors].every(([other,at])=>{
    if(other===cls)return true;
    const l=Math.hypot(hearth.x-at.x,hearth.y-at.y)||1,u=[(hearth.y-at.y)/l,-(hearth.x-at.x)/l],dx=p.x-at.x,dy=p.y-at.y;
    const t=Math.max(-.46,Math.min(.46,dx*u[0]+dy*u[1]));
    return Math.hypot(dx-u[0]*t,dy-u[1]*t)>.5;
  })&&[campfire,supplies,practice,departure,journal].every(at=>!at||Math.hypot(at.x-p.x,at.y-p.y)>.6);
  if(circle&&!preparing)for(const [cls,site] of actors){
    const seat=logAt(cls,site,hearth,floor,clear,actors.has('mage'),p=>roomAt(cls,p));
    if(seat)logSeats.set(cls,seat);
  }
  const stroll=watchPaths(logSeats.get('archer'),forward,clear,occupied);
  const treePaths=watchPaths(logSeats.get('occultist'),forward,clear,occupied,packet.placements);
  // Where 설오 looks back over the way here before sitting down the first time.
  let arrival=null;
  if(rest.arrival&&logSeats.get('archer')?.stand){
    const seat=logSeats.get('archer'),{stand:[x,y],toward:[tx,ty]}=rest.arrival,dx=x-seat.stand.x,dy=y-seat.stand.y,length=Math.hypot(dx,dy);
    // Straight to the seat, or from the nearest side of it that has come to be clear.
    let path=null;
    search:for(const near of [1,.8,.6,.45])for(const turn of [0,10,20,30,45,60,80,100])for(const side of turn?[1,-1]:[1]){
      const a=side*turn*Math.PI/180,c=Math.cos(a)/length,s=Math.sin(a)/length,run=length*near;
      if(run>.9&&(path=straightWalk(seat,dx*c-dy*s,dx*s+dy*c,run,clear,occupied)))break search;
    }
    // With no room for those steps they are already at the fire; the road goes on.
    if(path)arrival={...path,look:Math.atan2(tx-x,ty-y)};
  }
  const watch=watchPaths(logSeats.get('knight'),forward,clear,occupied);
  const sweep=(from,to,radius=0)=>!!spatial.collision.sweep(from,to,radius);
  // Rest furniture authored for this site belongs in the shot.
  const visual=createRestOccluders(packet.placements,new Set([...Object.values(rest.objects).map(p=>p.id),
    ...(tavernDaybed?[tavernDaybed.id]:[])]));
  return {rest:v4?{...rest,departure:staged}:rest,actors,forward,campfire,supplies,journal,practice,departure,
    innkeeper,tavernSeat,tavernDaybed,tavernMeal,seatedPose,logSeats,arrival,stroll,treePaths,watchPaths:watch,route,floor,sweep,visual};
}

function spanLength(a,b){return Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z);}
export function departureLength(route){
  return route.slice(1).reduce((length,point,i)=>length+spanLength(route[i],point),0);
}

export function sampleDeparture(route,meters,floor){
  let remaining=meters;
  for(let i=1;i<route.length;i++){
    const a=route[i-1],b=route[i],dx=b.x-a.x,dy=b.y-a.y,run=spanLength(a,b);
    if(remaining<=run||i===route.length-1){
      const t=Math.max(0,Math.min(1,remaining/run)),x=a.x+dx*t,y=a.y+dy*t;
      return {x,y,z:floor(x,y)?.z??a.z+(b.z-a.z)*t,heading:Math.atan2(dx,dy)};
    }
    remaining-=run;
  }
}

