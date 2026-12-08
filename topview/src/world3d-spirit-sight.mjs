import {THREE} from '../characters/world-api.mjs';

// Presentation-only peripheral veil. Draw before canvas labels; the central
// aiming region stays clear, and the overlay never participates in picking.
export function drawSpiritSight(ctx,w,h,time){
  if(w<=0||h<=0)return;
  ctx.save();
  const cx=w*.5,cy=h*.48,r=Math.hypot(w,h)*.51;
  const veil=ctx.createRadialGradient(cx,cy,Math.min(w,h)*.22,cx,cy,r);
  veil.addColorStop(0,'rgba(30,8,24,0)');
  veil.addColorStop(.52,'rgba(45,9,32,0.035)');
  veil.addColorStop(1,'rgba(20,4,18,0.44)');
  ctx.fillStyle=veil;ctx.fillRect(0,0,w,h);
  const n=7;
  for(const side of [-1,1]){
    const edge=side<0?0:w;
    for(let i=0;i<n;i++){
      const t=time*.29+i*1.8;
      const y=h*(i+.45)/n;
      const bend=Math.min(w,h)*(.035+.026*(1+Math.sin(t)));
      ctx.beginPath();
      ctx.moveTo(edge,y-h*.16);
      ctx.bezierCurveTo(edge-side*bend,y-h*.07,edge-side*bend*.25,y+h*.03,edge,y+h*.24);
      ctx.strokeStyle=i%3===0?'rgba(188,91,100,0.12)':'rgba(38,10,42,0.19)';
      ctx.lineWidth=Math.max(1,Math.min(w,h)*(.002+i%3*.001));
      ctx.stroke();
    }
  }
  ctx.restore();
}

const auraVertex=`
varying vec2 vUv;
void main(){
  vUv=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}
`;
const auraFragment=`
varying vec2 vUv;
uniform float clock,seed;
void main(){
  vec2 uv=vUv;
  float t=clock*.46+seed*6.283;
  float y=uv.y;
  float x=uv.x-.5;
  float a=.18*sin(y*8.-t)+.07*sin(y*19.+t*.8);
  float b=-.19*sin(y*6.+t*.73)+.10*sin(y*14.-t);
  float width=.055+.04*sin(y*8.+t)*sin(y*8.+t);
  float d=(x-a)/width,e=(x-b)/(width*1.25);
  float strand=exp(-d*d)+.64*exp(-e*e);
  float f=(x-a)/(.15+width);
  float smoke=.48*exp(-f*f);
  float fade=smoothstep(0.,.16,y)*(1.-smoothstep(.62,1.,y))*(1.-smoothstep(.32,.50,abs(x)));
  float pulse=.80+.20*sin(y*9.-t*2.);
  float alpha=clamp((strand*.53+smoke*.32)*fade*pulse,0.,.62);
  gl_FragColor=vec4(mix(vec3(.14,.31,.32),vec3(.57,.87,.81),min(strand,1.)),alpha);
  #include <colorspace_fragment>
}
`;

// Three tapered wisps follow the actor's silhouette and remain depth tested.
export function createSpiritAura(root,base,top,radius,seed){
  const group=new THREE.Group(),height=Math.max(.75,top-base);
  const size=Math.max(.25,radius);
  const geometry=new THREE.PlaneGeometry(size*1.5,height*1.42);
  const material=new THREE.ShaderMaterial({
    uniforms:{clock:{value:0},seed:{value:seed}},vertexShader:auraVertex,fragmentShader:auraFragment,
    transparent:true,depthTest:true,depthWrite:false,side:THREE.DoubleSide,toneMapped:false,
  });
  group.name='spirit-sight-aura';
  group.position.y=base+height*.65;
  for(let i=0;i<3;i++){
    const mesh=new THREE.Mesh(geometry,material),angle=i*2*Math.PI/3;
    mesh.position.set(Math.cos(angle)*size*.88,0,Math.sin(angle)*size*.88);
    mesh.rotation.y=-angle+Math.PI/2;
    mesh.raycast=()=>{};
    group.add(mesh);
  }
  root.add(group);
  return {
    update(time){group.visible=true;material.uniforms.clock.value=time;group.rotation.y=seed*6.283+time*.19;},
    hide(){group.visible=false;},
    dispose(){group.removeFromParent();geometry.dispose();material.dispose();},
  };
}
