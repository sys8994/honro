import {uploadPrefix} from './world3d-instance-upload.mjs';
import {THREE} from '../characters/world-api.mjs';

// A camera-facing band along the expected path (STANCE-SHOW, 2026-12-16).
// The dotted guide line is one pixel wide; seen end-on from the eyes it
// shrinks to a few dots. The band keeps a minimum on-screen width with
// distance, so the path reads in first person and, in a stance, carries
// the stance's strong colour with a slow ink flow toward the target.
// Drawing only: the points are the prediction's own (or the caller's
// lifted copy), and nothing here feeds aim, preview or hit tests.

const MAX=320;

const vertex=`
attribute float along;
attribute float side;
varying float vAlong;
varying float vSide;
void main(){
  vAlong=along;vSide=side;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
const fragment=`
uniform vec3 color;
uniform vec3 core;
uniform float alpha;
uniform float time;
uniform float flow;
uniform float shade;
uniform float length;
varying float vAlong;
varying float vSide;
float hash(float n){return fract(sin(n)*43758.5453);}
float noise(float x){float i=floor(x),f=fract(x);return mix(hash(i),hash(i+1.),f*f*(3.-2.*f));}
void main(){
  // The stroke takes the inner part of the band; a soft shade lies around it,
  // so the same pale stroke reads on a bright slope as on dark ground.
  float s=abs(vSide)*mix(1.,2.,step(.001,shade));
  // Ragged brush edge: the band's half width wanders along its length.
  float edge=.78+.22*noise(vAlong*9.+vSide*3.);
  float body=1.-smoothstep(edge*.55,edge,s);
  float dark=shade*pow(max(0.,1.-s*.5),1.6)*(1.-body);
  if(body+dark<=.001)discard;
  float spine=pow(max(0.,1.-s/edge),2.6);
  // Dry-brush streaks along the stroke.
  float streak=.72+.28*noise(vSide*11.+floor(vAlong*2.));
  // Ink pulses travel from the hand to the target.
  float pulse=flow>0.?.55+.45*smoothstep(.2,.9,sin(vAlong*5.2-time*5.)):1.;
  // Fade in over the first half metre so the band leaves the tool softly.
  float start=smoothstep(0.,.45,vAlong);
  float end=1.-smoothstep(length-.25,length,vAlong);
  vec3 c=mix(color,core,spine*.75*flow);
  float light=alpha*body*streak*pulse;
  float a=light+dark*(1.-light);
  gl_FragColor=vec4(mix(vec3(.045,.038,.03),c,light/max(a,1e-4)),a*start*max(end,.35));
  gl_FragColor=sRGBTransferEOTF(gl_FragColor);
  #include <colorspace_fragment>
}`;

export class GuideRibbon{
  constructor(parent){
    const geometry=new THREE.BufferGeometry();
    this.positions=new THREE.BufferAttribute(new Float32Array(MAX*2*3),3).setUsage(THREE.DynamicDrawUsage);
    this.along=new THREE.BufferAttribute(new Float32Array(MAX*2),1).setUsage(THREE.DynamicDrawUsage);
    const side=new Float32Array(MAX*2);
    for(let i=0;i<MAX;i++){side[i*2]=-1;side[i*2+1]=1;}
    const index=[];
    for(let i=0;i<MAX-1;i++){const a=i*2;index.push(a,a+1,a+2,a+1,a+3,a+2);}
    geometry.setAttribute('position',this.positions);
    geometry.setAttribute('along',this.along);
    geometry.setAttribute('side',new THREE.BufferAttribute(side,1));
    geometry.setIndex(index);
    this.material=new THREE.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,transparent:true,
      depthWrite:false,side:THREE.DoubleSide,toneMapped:false,
      uniforms:{color:{value:new THREE.Color()},core:{value:new THREE.Color()},alpha:{value:1},time:{value:0},
        flow:{value:0},shade:{value:0},length:{value:1}}});
    this.mesh=new THREE.Mesh(geometry,this.material);
    this.mesh.frustumCulled=false;
    this.mesh.renderOrder=3;
    this.mesh.visible=false;
    parent.add(this.mesh);
    this.points=[];
    this.style=null;
    this.a=new THREE.Vector3();this.b=new THREE.Vector3();this.t=new THREE.Vector3();
    this.v=new THREE.Vector3();this.s=new THREE.Vector3();
  }

  // points: game xyz (z up). style: {color, core, width, minAngle, alpha, flow, shade} or null.
  set(points,style){
    this.points=style&&points?.length>1?points.slice(0,MAX):[];
    this.style=style;
  }

  update(camera,time){
    const {points,style}=this;
    if(!style||points.length<2||!camera){this.mesh.visible=false;return;}
    const p=this.positions,al=this.along,eye=camera.position;
    let along=0,n=0;
    for(let i=0;i<points.length;i++){
      const q=points[i],prev=points[Math.max(0,i-1)],next=points[Math.min(points.length-1,i+1)];
      if(!Number.isFinite(q.x)||!Number.isFinite(q.y)||!Number.isFinite(q.z))continue;
      this.a.set(q.x,q.z,q.y);
      if(i>0)along+=Math.hypot(q.x-prev.x,q.y-prev.y,q.z-prev.z);
      this.t.set(next.x-prev.x,next.z-prev.z,next.y-prev.y);
      if(this.t.lengthSq()<1e-10)this.t.set(1,0,0);
      this.v.copy(eye).sub(this.a);
      const distance=this.v.length();
      this.s.crossVectors(this.t,this.v);
      if(this.s.lengthSq()<1e-10)this.s.set(0,1,0);
      // World width, held to a minimum angular width far away.
      const half=Math.max(style.width,distance*style.minAngle)*(style.shade?1:.5);
      this.s.normalize().multiplyScalar(half);
      p.setXYZ(n*2,this.a.x-this.s.x,this.a.y-this.s.y,this.a.z-this.s.z);
      p.setXYZ(n*2+1,this.a.x+this.s.x,this.a.y+this.s.y,this.a.z+this.s.z);
      al.setX(n*2,along);al.setX(n*2+1,along);
      n++;
    }
    if(n<2){this.mesh.visible=false;return;}
    // From the eyes the companion's own arm and tool stand between the eye
    // and the path's start; the prediction already ends at the first
    // contact, so the band is drawn over them there.
    this.material.depthTest=!style.overArms;
    const u=this.material.uniforms;
    u.color.value.set(style.color);u.core.value.set(style.core??style.color);
    u.alpha.value=style.alpha;u.flow.value=style.flow?1:0;u.shade.value=style.shade??0;u.time.value=time;u.length.value=along;
    this.mesh.geometry.setDrawRange(0,(n-1)*6);
    uploadPrefix(p,n*2);uploadPrefix(al,n*2);
    this.mesh.visible=true;
  }

  dispose(){
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.material.dispose();
  }
}
