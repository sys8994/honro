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

// 개안 blink: `closed` 0 (open) .. 1 (shut). The shown sight follows the
// wanted one only at full close, .15 s in; the lids are open again at .3 s.
export const SPIRIT_BLINK_SECONDS=.3;
export function spiritBlink(state,wanted,now,instant=false){
  if(!state||instant)return {shown:wanted,wanted,start:null,closed:0};
  if(state.start===null&&wanted===state.shown)return {...state,wanted,closed:0};
  const start=state.start??now,t=(now-start)/1000/SPIRIT_BLINK_SECONDS;
  if(t>=1)return {shown:wanted,wanted,start:null,closed:0};
  const shown=t>=.5?wanted:state.shown;
  // Ease in and out of the shut moment, as a lid does.
  const k=t<.5?t*2:(1-t)*2,closed=k*k*(3-2*k);
  return {shown,wanted,start,closed};
}

// Two lids meet at the middle of the screen; their edges bow a little, as
// an eye closes, with a soft dark rim.
export function drawEyelids(ctx,w,h,closed){
  if(w<=0||h<=0||closed<=0)return;
  const reach=h*.5*Math.min(1,closed)*1.04,bow=Math.min(h*.06,w*.08)*(1-closed*.6);
  ctx.save();
  ctx.fillStyle='#050404';
  for(const top of [true,false]){
    const edge=top?reach:h-reach,dir=top?1:-1;
    ctx.beginPath();
    ctx.moveTo(-2,top?-2:h+2);
    ctx.lineTo(w+2,top?-2:h+2);
    ctx.lineTo(w+2,edge-dir*bow);
    ctx.quadraticCurveTo(w/2,edge+dir*bow,-2,edge-dir*bow);
    ctx.closePath();
    ctx.fill();
    const rim=ctx.createLinearGradient(0,edge,0,edge+dir*h*.05);
    rim.addColorStop(0,'rgba(5,4,4,.55)');rim.addColorStop(1,'rgba(5,4,4,0)');
    ctx.fillStyle=rim;
    ctx.fillRect(0,Math.min(edge,edge+dir*h*.05),w,h*.05);
    ctx.fillStyle='#050404';
  }
  ctx.restore();
}

// One transient draw. The clock comes from the actor's HPX pose or a live
// summon edge. No timer, random state, collision shape or save field.
export function createDeparture(parent,mode,colour){
  const debris=mode==='debris',birth=mode==='birth';
  const count=debris?18:24,geometry=new THREE.BufferGeometry();
  const positions=[],uv=[],seeds=[];
  for(let i=0;i<count;i++)for(const [x,y] of [[0,0],[1,0],[0,1],[0,1],[1,0],[1,1]]){
    positions.push(0,0,0);uv.push(x,y);seeds.push(i);
  }
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.setAttribute('seed',new THREE.Float32BufferAttribute(seeds,1));
  const material=new THREE.ShaderMaterial({
    uniforms:{t:{value:0},tint:{value:new THREE.Color(colour)}},
    transparent:true,depthWrite:false,blending:debris?THREE.NormalBlending:THREE.AdditiveBlending,
    vertexShader:`
      attribute float seed;
      uniform float t;
      varying vec2 v;
      varying float strength;
      void main(){
        v=uv*2.-1.;
        float r=fract(seed*.38197+.12);
        float u=clamp((t-.25*r)/.75,0.,1.);
        float a=seed*2.4;
        float size;
        float h;
        float radius;
        strength=sin(3.14159*u);
        ${debris?`
          h=.05+(1.-u)*.18+u*(1.-u)*(.36+1.35*r);
          radius=.14+(.38+.42*r)*u;
          size=.022+.037*r;
        `:`
          float p=${birth?'1.-u':'u'};
          a+=2.4*p;
          radius=(.06+.34*r)*(1.-.64*p);
          h=.20+(.94+.82*r)*p;
          size=seed<5.?.138+.048*r:.026+.019*r;
          v.y*=.63;
        `}
        vec4 center=modelViewMatrix*vec4(radius*cos(a),h,radius*sin(a),1.);
        vec2 offset=(uv*2.-1.)*vec2(1.,${debris?'1.':'2.15'})*size;
        center.xy+=offset*length(modelMatrix[0].xyz);
        gl_Position=projectionMatrix*center;
      }`,
    fragmentShader:`
      varying vec2 v;
      varying float strength;
      uniform vec3 tint;
      void main(){
        ${debris?`
          float edge=abs(v.x+.38*v.y)+abs(v.y);
          gl_FragColor=vec4(tint*(.62+.33*v.y),strength*(1.-smoothstep(.63,.96,edge)));
        `:`
          vec2 q=vec2(v.x+.33*sin(4.*v.y),v.y*1.52);
          float d=length(q);
          float core=1.-smoothstep(.02,.32,d);
          gl_FragColor=vec4(mix(tint,vec3(1.,.99,.83),core),strength*(.41*(1.-smoothstep(0.,1.,d))+.68*core));
        `}
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const object=new THREE.Mesh(geometry,material);
  object.frustumCulled=false;
  object.raycast=()=>{};
  parent.add(object);
  return {object,update(t){material.uniforms.t.value=t;},
    dispose(){object.removeFromParent();geometry.dispose();material.dispose();}};
}
