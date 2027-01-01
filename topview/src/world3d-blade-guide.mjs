import {uploadPrefix} from './world3d-instance-upload.mjs';
import {THREE} from '../characters/world-api.mjs';

// Where a sword will pass, before it is swung. One brush line follows the tip,
// thin at both ends; a little ink sinks inward from it and is gone well before
// the hand. No filled plane, no spokes. The line keeps its width on screen.
// Drawing only: every point comes from the prediction.

const MAX=6144;
const INNER=.38;

const vertex=`
attribute vec4 stroke;
varying vec4 vStroke;
void main(){vStroke=stroke;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
// stroke: share along the cut, reach 0..1, metres along the tip, strength (below zero: broken line).
const fragment=`
uniform vec3 color;
varying vec4 vStroke;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
void main(){
  float share=vStroke.x,reach=vStroke.y,metres=vStroke.z,strength=abs(vStroke.w);
  // The brush lands light, leans in past the middle and is drawn out.
  float x=clamp(share,0.,1.),body=smoothstep(0.,.6,x)*(1.-smoothstep(.72,1.,x)),ends=smoothstep(0.,.10,x)*(1.-smoothstep(.90,1.,x));
  float px=max(fwidth(reach),1e-5),from=1.-reach;
  float grain=noise(vec2(metres*2.6,2.)),bristle=smoothstep(.30,.80,noise(vec2(reach*52.,metres*.55)));
  float wide=max(.030,2.6*px)*(.38+.80*body)*(.82+.36*grain);
  float outer=smoothstep(0.,px,from);
  float line=outer*(1.-smoothstep(wide*.45,wide,from));
  // The stroke dries inward: split hairs first, then a thin wash.
  float dry=outer*(1.-smoothstep(wide*.6,wide*.6+max(.13,5.*px)*(.4+.6*body),from))*bristle;
  float wash=pow(clamp((reach-${INNER})/${(1-INNER).toFixed(2)},0.,1.),1.9)*(.55+.45*bristle)*(.35+.65*body);
  float shade=outer*(1.-smoothstep(wide*.7,wide+max(.10,5.*px),from));
  float broken=vStroke.w<0.?smoothstep(.40,.52,abs(fract(metres*1.5)-.5)*2.):1.;
  float light=max(max(line*.90,dry*.40),wash*.28)*broken,ink=shade*.34*broken;
  float alpha=(ink+light*(1.-ink))*strength*(.22+.78*ends);
  if(alpha<.004)discard;
  gl_FragColor=vec4(mix(vec3(.05,.045,.04),color,light/max(light+ink*(1.-light),1e-4)),alpha);
  gl_FragColor=sRGBTransferEOTF(gl_FragColor);
  #include <colorspace_fragment>
}`;

const between=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t});
const paper=new THREE.Color('#e9e6d8');

export class BladeGuide{
  constructor(parent){
    const geometry=new THREE.BufferGeometry();
    this.positions=new THREE.BufferAttribute(new Float32Array(MAX*3),3).setUsage(THREE.DynamicDrawUsage);
    this.strokes=new THREE.BufferAttribute(new Float32Array(MAX*4),4).setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('position',this.positions);geometry.setAttribute('stroke',this.strokes);
    this.material=new THREE.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,transparent:true,depthWrite:false,
      side:THREE.DoubleSide,toneMapped:false,uniforms:{color:{value:paper.clone()}}});
    this.mesh=new THREE.Mesh(geometry,this.material);
    this.mesh.frustumCulled=false;this.mesh.renderOrder=3;this.mesh.visible=false;
    parent.add(this.mesh);this.count=0;
  }

  begin(stance){
    this.count=0;
    this.material.uniforms.color.value.copy(paper);
    if(stance)this.material.uniforms.color.value.lerp(new THREE.Color(stance),.6);
  }

  // edge: the tip's way. root: one point, or one for each point of the edge.
  stroke(root,edge,{strength=1,closed=false,broken=false}={}){
    const roots=Array.isArray(root)?root:edge.map(()=>root),power=broken?-strength:strength;
    let metres=0;
    const at=(i,outer,m)=>{
      const n=this.count++,p=outer?edge[i]:between(roots[i],edge[i],INNER);
      this.positions.setXYZ(n,p.x,p.z,p.y);this.strokes.setXYZW(n,closed?.5:i/(edge.length-1),outer?1:INNER,m,power);
    };
    for(let i=1;i<edge.length&&this.count+6<=MAX;i++){
      const a=edge[i-1],b=edge[i],next=metres+Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z);
      at(i-1,0,metres);at(i-1,1,metres);at(i,1,next);at(i-1,0,metres);at(i,1,next);at(i,0,next);
      metres=next;
    }
  }

  end(){
    this.mesh.geometry.setDrawRange(0,this.count);
    this.mesh.visible=this.count>0;
    if(this.count){uploadPrefix(this.positions,this.count);uploadPrefix(this.strokes,this.count);}
  }

  hide(){this.count=0;this.mesh.visible=false;}

  dispose(){this.mesh.removeFromParent();this.mesh.geometry.dispose();this.material.dispose();}
}
