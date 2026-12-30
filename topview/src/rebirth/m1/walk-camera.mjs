import {THREE} from '../../../characters/world-api.mjs';
import {overShoulder} from './first-sight.mjs';
import {frameShot} from './camera-path.mjs';
import {innDrift} from './inn-life.mjs';

// Seven pictures of the road up, one to a scene of walk.mjs. Each is a place to
// stand and something to look at, in map metres with z up. `t` is the seconds
// the picture has been held, `p` where 설오 is. `on` puts what it looks at on the
// screen; `wide` is the half width a narrow screen must keep.
const {lerp,smoothstep}=THREE.MathUtils;
const turned=(to,from)=>Math.atan2(Math.sin(to-from),Math.cos(to-from));
const mix=(a,b,k)=>a.map((v,i)=>lerp(v,b[i],k));
const along=({x,y,z,heading},ahead,right,up)=>
  [x+Math.sin(heading)*ahead-Math.cos(heading)*right,y+Math.cos(heading)*ahead+Math.sin(heading)*right,z+up];
export const pictures={
  // From behind the pot: 주모 near, the guest getting up and going.
  yard:{eye:t=>mix([-24.55,61.75,-1.55],[-24.4,61.7,-1.5],smoothstep(t,0,6)),at:p=>[p.x,p.y,p.z+1.05],on:[.2,.02],slim:[.12,.05],fov:37,wide:.36},
  // The knot on its pine, the lights of the inn behind.
  knot:{eye:t=>mix([-6.1,64.15,-1.75],[-5.85,64.0,-1.8],smoothstep(t,0,4)),at:p=>[p.x,p.y,p.z+1.25],on:[.16,-.06],slim:[.1,-.05],fov:36,wide:.34},
  gorge:{eye:t=>[8.6-.10*t,72.5,1.2],at:p=>[lerp(p.x,1.6,.5),62.3,-2.2],on:[0,-.16],fov:40,wide:.52},
  // A long way on: nobody, no light, and the wood closing over the road.
  hollow:{eye:t=>mix([5.2,62.9,-1.9],[5.9,62.7,-1.9],smoothstep(t,0,6)),at:p=>[p.x,p.y,p.z+1.3],on:[.12,-.1],slim:[.06,-.08],fov:40,wide:.36},
  // The face that listens.
  call:{eye:()=>[16.7,58.15,-.62],at:p=>[p.x,p.y,p.z+1.5],on:[.14,.1],slim:[0,.12],fov:30,wide:.2},
  // Behind the shoulder, low, going after the deer.
  deer:{eye:(t,p)=>along(p,-2.5,.85,1.25),at:(p,{deer})=>[deer.x,deer.y,deer.z+.9],on:[.16,.02],slim:[.1,.05],fov:34,wide:.3,follow:true},
};

export function createWalkCamera({ground=()=>-Infinity,still=false}){
  const eye=new THREE.Vector3(),aim=new THREE.Vector3(),pivot=new THREE.Vector3(),from=new THREE.Vector3(),onward=new THREE.Vector3();
  const spherical=new THREE.Spherical(),overhead=new THREE.Spherical(),stand=new THREE.PerspectiveCamera();
  const shoulder={eye:new THREE.Vector3(),target:new THREE.Vector3(),fov:0};
  let shown=null,time=0,held=null;
  const set=(out,[x,y,z])=>out.set(x,z,y);
  return {
    // `deer`: where it is; `rise`: how far the lens has climbed from the
    // shoulder to the field's own lens, `end`. Returns what it looks at.
    update(camera,{walk,dt,width,height,deer,rise=0,end}){
      const {point,scene}=walk,aspect=width/height;
      const cut=scene!==shown;
      time=cut?0:time+dt;shown=scene;
      camera.zoom=1;
      if(scene!=='brow'){
        const shot=pictures[scene],slim=smoothstep(1.25-aspect,0,.6);
        // A following lens has weight: it does not copy every step.
        const heavy=1-Math.exp(-5*dt),p=!held||cut?held={...point}:held;
        for(const key of ['x','y','z'])p[key]=lerp(p[key],point[key],shot.follow?heavy:1-Math.exp(-9*dt));
        p.heading=p.heading+turned(point.heading,p.heading)*(1-Math.exp(-2*dt));
        set(eye,shot.back?mix(shot.eye(time,p),shot.back,slim):shot.eye(time,p));set(aim,shot.at(p,{deer}));
        if(!still)innDrift(time+shot.fov,.5,eye,aim,eye);
        eye.y=Math.max(eye.y,ground(eye.x,eye.z)+.4);
        const half=Math.max(Math.tan(shot.fov*Math.PI/360),Math.min(.95,shot.wide/aspect));
        frameShot(camera,eye,aim,shot.slim?mix(shot.on,shot.slim,slim):shot.on,half,aspect);
      }else{
        overShoulder(shoulder,point,aspect);
        camera.position.copy(shoulder.eye);camera.lookAt(shoulder.target);camera.fov=shoulder.fov;
        camera.position.y=Math.max(camera.position.y,ground(camera.position.x,camera.position.z)+.42);
        if(rise>0){
          // Up round 설오 to the field's own lens, without turning from the road.
          pivot.set(point.x,point.z+1,point.y);
          spherical.setFromVector3(from.copy(camera.position).sub(pivot));
          overhead.setFromVector3(from.copy(end.eye).sub(pivot));
          spherical.set(Math.exp(lerp(Math.log(spherical.radius),Math.log(overhead.radius),rise)),
            lerp(spherical.phi,overhead.phi,rise),spherical.theta+turned(overhead.theta,spherical.theta)*rise);
          stand.position.copy(end.eye);stand.lookAt(end.target);
          camera.position.setFromSpherical(spherical).add(pivot);
          camera.quaternion.slerp(stand.quaternion,rise);
          camera.fov=lerp(camera.fov,end.fov,rise);
          if(rise===1){camera.position.copy(end.eye);camera.quaternion.copy(stand.quaternion);camera.near=end.near;camera.far=end.far;}
        }
        aim.copy(camera.position).add(camera.getWorldDirection(onward).multiplyScalar(6));
      }
      camera.updateProjectionMatrix();camera.updateMatrixWorld();
      return aim;
    },
  };
}
