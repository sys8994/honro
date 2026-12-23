import {THREE} from '../../../characters/world-api.mjs';

// Small life for the opening inn: who looks where while they talk, flames that
// never burn quite still, and a pair of moths that found the eave lantern.
const {clamp,smoothstep}=THREE.MathUtils;
const span=(t,from,to,rise=.7,fall=.9)=>smoothstep(t,from,from+rise)*(1-smoothstep(t,to,to+fall));

// How much each of them looks up to the mountain on a line of the arrival talk.
export function mountainGaze(index,age){
  if(index===1)return {host:span(age,.9,2.9),guest:span(age,1.7,3.9),point:span(age,.75,2.7),sink:smoothstep(age,3.7,4.6)};
  if(index===2)return {host:span(age,1.5,2.6)*.6,guest:span(age,.05,1.15),point:0,sink:0};
  if(index===3)return {host:span(age,1.7,3.5),guest:span(age,2.5,4.9),point:0,sink:0};
  return {host:0,guest:0,point:0,sink:0};
}

// A point she can turn her eyes to in that direction without wringing her neck.
export function gazeAlong(root,head,bearing,out,limit=1.15,rise=.30){
  const off=Math.atan2(Math.sin(bearing-root.rotation.y),Math.cos(bearing-root.rotation.y)),yaw=root.rotation.y+clamp(off,-limit,limit);
  head.getWorldPosition(out);
  out.x+=Math.sin(yaw)*3;out.z+=Math.cos(yaw)*3;out.y+=rise*3;
  return out;
}

// Two slow gutters and a quick tremble. Neighbouring lamps never agree.
export function lampFlame(t,i){
  const slow=Math.sin(t*1.27+i*2.1)*.045+Math.sin(t*2.9+i*4.7)*.03,quick=Math.sin(t*11.3+i)*Math.sin(t*7.1+i*3.3)*.035;
  const gutter=Math.max(0,Math.sin(t*.61+i*1.9)-.94)*2.2;
  return 1+slow+quick-gutter;
}

// The held picture breathes: a few centimetres of drift about the same subject.
export function innDrift(t,weight,eye,target,out){
  const dx=target.x-eye.x,dz=target.z-eye.z,size=Math.hypot(dx,dz)||1,rx=-dz/size,rz=dx/size;
  const side=(Math.sin(t*.37)*.085+Math.sin(t*.83+1.3)*.020)*weight,rise=(Math.sin(t*.49+.8)*.034)*weight,near=Math.sin(t*.21+2)*.06*weight;
  return out.set(eye.x+rx*side+dx/size*near,eye.y+rise,eye.z+rz*side+dz/size*near);
}

// While they talk the lens walks in on the two of them, and holds them above
// the panel. It stops short of anything that would come between.
export function talkPose({eye,target,fov},aspect,heads,clear,guest){
  // Push in on the listener from the open side of the porch. Frame the
  // eyes above the dialogue panel. Reject a move through the host, roof
  // or posts, keeping the original two-shot as the fallback.
  if(guest){
    const host=heads.find(h=>h.distanceToSquared(guest)>.04);
    if(host){
      const toward=host.clone().sub(guest).setY(0).normalize();
      const side=new THREE.Vector3(toward.z,0,-toward.x);
      if(side.dot(eye.clone().sub(guest))<0)side.negate();
      const half=Math.tan(fov*Math.PI/360);
      const distance=Math.max(.455,.36/aspect)/half;
      for(const turn of [.58,.76,.93,1.08]){
        const at=guest.clone().addScaledVector(toward,Math.cos(turn)*distance)
          .addScaledVector(side,Math.sin(turn)*distance);
        at.y+=.10;
        if(at.distanceTo(host)<.58||!clear(eye,at)||!clear(at,guest))continue;
        const look=guest.clone().addScaledVector(toward,.12);
        look.y-=distance*half*.275;
        return {eye:at,target:look};
      }
    }
  }
  const mid=heads[0].clone().add(heads[1]).multiplyScalar(.5),away=eye.clone().sub(mid),flat=Math.hypot(away.x,away.z)||1;
  const pair=heads[1].clone().sub(heads[0]),span=Math.abs(pair.x*away.z-pair.z*away.x)/flat;
  const half=Math.tan(fov*Math.PI/360),wide=half*aspect;
  let near=clamp(Math.max(span/(wide*.52),.80/(half*.42))/flat,.42,1);
  const at=eye.clone(),look=target.clone();
  for(;near<.98;near+=.08){
    at.set(mid.x+away.x*near,mid.y+.28+(away.y-.28)*near,mid.z+away.z*near);
    if(clear(eye,at)&&heads.every(head=>clear(at,head)))break;
  }
  if(near>=.98)return null;
  look.copy(mid);look.y-=flat*near*half*.40;
  return {eye:at,target:look};
}

export function createMoths(own,at,count=2){
  const wing=[],who=[];
  for(let i=0;i<count;i++)for(const side of [-1,1]){wing.push(0,0,-.3, side,.0,-.55, side*.8,0,.5);for(let k=0;k<3;k++)who.push(i,k?side:0);}
  const geometry=own(new THREE.BufferGeometry());
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(wing,3));
  geometry.setAttribute('who',new THREE.Float32BufferAttribute(who,2));
  const uniforms={time:{value:0}};
  const material=own(new THREE.ShaderMaterial({uniforms,side:THREE.DoubleSide,vertexShader:`
    uniform float time;attribute vec2 who;varying float vNear;
    vec3 flight(float t,float s){
      float a=t*(2.1+s*.7)+s*2.6,r=.19+.10*sin(t*1.7+s*4.)+.07*sin(t*4.3+s);
      return vec3(cos(a)*r,.02+.13*sin(t*2.3+s*1.7)+.05*sin(t*6.1+s*3.),sin(a*1.13+s)*r);
    }
    void main(){
      vec3 at=flight(time,who.x),on=flight(time+.03,who.x)-at;
      float yaw=atan(on.x,on.z),beat=sin(time*(46.+who.x*5.));
      vec3 p=position*.021;p.y+=abs(who.y)*beat*.016;p.x*=.72+.28*abs(beat);
      p=vec3(p.x*cos(yaw)+p.z*sin(yaw),p.y,p.z*cos(yaw)-p.x*sin(yaw));
      vNear=1.-smoothstep(.10,.36,length(at));
      gl_Position=projectionMatrix*modelViewMatrix*vec4(at+p,1.);
    }`,fragmentShader:`varying float vNear;void main(){gl_FragColor=vec4(mix(vec3(.10,.065,.04),vec3(1.7,.80,.30),vNear),1.);}`}));
  const mesh=new THREE.Mesh(geometry,material);
  mesh.position.copy(at);mesh.frustumCulled=false;mesh.raycast=()=>{};mesh.name='REBIRTH moths';
  return {mesh,update(t){uniforms.time.value=t;}};
}
