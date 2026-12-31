// STANCE-SHOW (2026-12-16 user direction): a stance change must read at
// once, and the stance in force must read the whole time it lasts.
// Presentation only: the stance itself (engine.stance) changes at once and
// no rule, cost, aim value or HPX body depends on anything here.
//
// - The switch: the held weapon dips and comes back up (actors), an ink
//   bloom washes in from the screen edges in the stance's colour, and the
//   stance's name is brushed down the left margin.
// - While it lasts: the name stays in the margin as a vertical brush
//   inscription, the expected path becomes a thick flowing ribbon in a
//   strong stance colour (world3d-guide-ribbon.mjs), and a faint ink tint
//   holds at the corners of the screen.
// Sodan's 개안 keeps its own lids and veil (world3d-spirit-sight.mjs).

import {THREE} from '../characters/world-api.mjs';

export const STANCE_SWITCH_SECONDS=.62;

// Strong, mutually distinct hues: the normal guide is the pale class
// colour, so a stance guide must not be a tint of it.
export const stanceLooks={
  focus:{name:'집중',guide:'#ff5e33',core:'#ffe0c4',ember:'#e0401c',ink:'#2c0c06'},
  weight:{name:'중기',guide:'#f2a12e',core:'#fff0c8',ember:'#b8741e',ink:'#231708'},
  blood:{name:'연혈',guide:'#ec1f3c',core:'#ffc4c4',ember:'#a00e22',ink:'#2a0408'},
  sight:{name:'개안',guide:'#72e6d6',core:'#e8fffb',ember:'#3fb8a8',ink:'#08201d'},
};

export const stanceLook=id=>id?stanceLooks[id]??null:null;

const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};

// Per-scene tracker. A change of acting companion shows its stance at once;
// only a change by the same companion plays the switch.
export function trackStance(state,actor,id,now){
  id=id??null;
  if(!state||state.actor!==actor)return {actor,id,from:null,at:-Infinity};
  if(state.id===id)return state;
  return {actor,id,from:state.id,at:now};
}

// 0..1 through the switch, null outside it.
export function stanceSwitch(state,now){
  if(!state)return null;
  const t=(now-state.at)/STANCE_SWITCH_SECONDS;
  return t>=0&&t<1?t:null;
}

// Stance switch motion, per companion (2026-12-16 user: only 담허 changes
// tools — 중기 hands him the heavier gourd or stake — so only he puts the
// tool away and takes it out again; the others shift their grip, as a
// fighter settles the weapon before a different kind of blow).
//
// 담허 · 중기      stow: the art's own draw clip back to its first frame (gourd
//                  at the belt, stake to the girdle, staff down), a breath,
//                  then out again. 1 s.
// 휘겸 · 연혈      regrip: the sword hand turns the hilt in the fist (edge
//                  rolls over and back), the point dips and comes up with a
//                  small overshoot, the chest settles. .9 s.
// 설오 · 집중      regrip: the bow hand cants the bow and squares it again
//                  while the string hand eases a little of the draw and takes
//                  it back; the arrow stays on the string. .8 s.
// 소단 · 개안      her eyes close and open (world3d-spirit-sight.mjs); both
//                  hands turn their tool a little with the blink. .6 s.
// Presentation only: no aim value, cost or HPX body depends on it.
const motions={
  damheo:{seconds:1,stow:1},
  hwigyeom:{seconds:.9,arms:[{side:'r',twist:.62,flex:.42,lift:.08}],chest:.07},
  seolo:{seconds:.8,stow:.16,arms:[{side:'l',twist:.36,flex:.06}]},
  sodan:{seconds:.6,arms:[{side:'l',twist:.42,flex:.14},{side:'r',twist:-.42,flex:.14}]},
};
export const STANCE_STOW_SECONDS=motions.damheo.seconds;

// A regrip: out, back past the rest by a hair, settle.
function regripCurve(t){
  if(t<.35)return smooth(t/.35);
  if(t<.80)return 1-smooth((t-.35)/.45);
  return -.12*Math.sin(Math.PI*(t-.8)/.2);
}

// Away, a breath, and out again.
const stowCurve=t=>t<.42?smooth(t/.42):t<.54?1:1-smooth((t-.54)/.46);

export function stanceMotion(kind,state,now){
  const m=motions[kind];
  if(!m||!state||!Number.isFinite(state.at))return null;
  const t=(now-state.at)/m.seconds;
  if(t<0||t>=1)return null;
  // Until the weapon is away (or the grip has turned) the body still holds
  // the stance it left.
  const out={from:state.from,to:state.id,putAway:t<.48,toward:smooth((t-.2)/.6),stow:0,regrip:0,profile:m};
  if(m.stow)out.stow=m.stow*(m.arms?Math.max(0,regripCurve(t)):stowCurve(t));
  if(m.arms)out.regrip=regripCurve(t);
  return out;
}
// 담허's full stow, kept for callers and tests.
export function stanceStow(state,now){return stanceMotion('damheo',state,now);}

// The same for a change of art under the same aim: a gourd goes back to the
// belt before the stake leaves it, a bell before the paper. `state` is kept by
// the actor; what it returns names the draw to show and how far it is put away.
const swapSeconds={damheo:1,sodan:.8};
export function toolSwap(state,kind,clip,now){
  const seconds=swapSeconds[kind];
  if(!seconds||!state)return {clip,next:clip,at:-Infinity,stow:0};
  let {at,next}=state;const from=state.clip;
  if(next!==clip){
    // Changed again halfway: go on from how far the hand has come down.
    const down=state.stow;next=clip;at=now-seconds*(down>=1?.42:.42*(.5-Math.sin(Math.asin(1-2*down)/3)));
  }
  const t=(now-at)/seconds;
  if(t<0||t>=1)return {clip,next:clip,at:-Infinity,stow:0};
  return {clip:t<.48?from:next,next,at,stow:stowCurve(t)};
}

// The regrip layer, applied after every grip and first-person layer: the
// forearm turns about its own axis (pronation/supination), the wrist bends
// about the body's side axis, the upper arm lifts a little, the chest
// settles. All within ordinary joint range; the held tool follows the hand.
const axis=new THREE.Vector3(),side=new THREE.Vector3(),q=new THREE.Quaternion(),pq=new THREE.Quaternion(),lq=new THREE.Quaternion();
const va=new THREE.Vector3(),vb=new THREE.Vector3();
function turnBone(bone,worldAxis,angle){
  if(!bone?.parent||!angle)return;
  q.setFromAxisAngle(worldAxis,angle);
  bone.parent.getWorldQuaternion(pq);
  lq.copy(pq).invert().multiply(q).multiply(pq);
  bone.quaternion.premultiply(lq);
  bone.updateWorldMatrix(false,true);
}
export function poseStanceRegrip(entry,motion){
  const k=motion?.regrip;
  if(!k)return;
  const rig=entry.rig,m=motion.profile;
  entry.root.updateWorldMatrix(true,true);
  side.set(1,0,0).applyQuaternion(entry.root.getWorldQuaternion(q)).normalize();
  if(m.chest)turnBone(rig.getObjectByName('spine_02'),side,m.chest*k);
  for(const arm of m.arms){
    const upper=rig.getObjectByName('upperarm_'+arm.side),fore=rig.getObjectByName('lowerarm_'+arm.side),hand=rig.getObjectByName('hand_'+arm.side);
    if(!upper||!fore||!hand)continue;
    if(arm.lift)turnBone(upper,side,-arm.lift*k);
    fore.getWorldPosition(va);hand.getWorldPosition(vb);
    axis.subVectors(vb,va);
    if(axis.lengthSq()>1e-8)turnBone(fore,axis.normalize(),arm.twist*k*(arm.side==='l'?-1:1));
    turnBone(hand,side,arm.flex*k);
  }
}

function inkBloom(ctx,w,h,look,amount){
  if(amount<=.002)return;
  const r=Math.hypot(w,h)*.55,cx=w*.5,cy=h*.47;
  const g=ctx.createRadialGradient(cx,cy,Math.min(w,h)*(.30+.12*(1-amount)),cx,cy,r);
  g.addColorStop(0,hexAlpha(look.ember,0));
  g.addColorStop(.55,hexAlpha(look.ember,.10*amount));
  g.addColorStop(.85,hexAlpha(look.ink,.42*amount));
  g.addColorStop(1,hexAlpha(look.ink,.62*amount));
  ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
}

function hexAlpha(hex,a){
  const n=parseInt(hex.slice(1),16);
  return `rgba(${n>>16&255},${n>>8&255},${n&255},${Math.max(0,Math.min(1,a)).toFixed(3)})`;
}

// A dry vertical brush stroke: a ragged band, darker at its spine.
function brushBand(ctx,x,y,width,height,look,alpha,seed){
  ctx.save();
  ctx.globalAlpha=alpha;
  const steps=18;
  for(let layer=0;layer<3;layer++){
    const spread=width*(1-.28*layer);
    ctx.beginPath();
    for(let i=0;i<=steps;i++){
      const t=i/steps,wob=Math.sin(seed*3.1+t*9.7+layer)*.12+Math.sin(seed*7.3+t*23.1)*.06;
      const taper=Math.sin(Math.PI*Math.min(1,t*1.08))**.55;
      ctx.lineTo(x-spread*.5*taper*(1+wob),y+height*t);
    }
    for(let i=steps;i>=0;i--){
      const t=i/steps,wob=Math.sin(seed*5.7+t*11.3-layer)*.12+Math.sin(seed*2.9+t*19.7)*.06;
      const taper=Math.sin(Math.PI*Math.min(1,t*1.04))**.55;
      ctx.lineTo(x+spread*.5*taper*(1+wob),y+height*t);
    }
    ctx.closePath();
    ctx.fillStyle=layer===0?hexAlpha('#0a0806',.42):layer===1?hexAlpha(look.ink,.55):hexAlpha('#050403',.45);
    ctx.fill();
  }
  // Dry-brush streaks along the stroke.
  ctx.strokeStyle=hexAlpha(look.ember,.20);
  ctx.lineWidth=1;
  for(let k=0;k<4;k++){
    const off=(k/3-.5)*width*.55;
    ctx.beginPath();
    ctx.moveTo(x+off,y+height*(.06+.05*k));
    ctx.bezierCurveTo(x+off*1.15,y+height*.4,x+off*.9,y+height*.6,x+off*1.05,y+height*(.92-.04*k));
    ctx.stroke();
  }
  ctx.restore();
}

// The stance name written down the left margin, below the portrait panel
// and above the stick. `layout` may move it (portrait screens).
export function drawStanceMark(ctx,w,h,state,now,{reduced=false,font='"Honro Serif","Noto Serif KR",serif'}={}){
  if(!state||w<=0||h<=0)return;
  const t=stanceSwitch(state,now);
  const shownId=state.id??(t!==null?state.from:null);
  const look=stanceLook(shownId);
  if(!look)return;
  ctx.save();
  // Switch: the edges flood with ink and the stance colour, then clear.
  // 개안 has its own lids and veil; only its name is added here.
  const ownVeil=shownId==='sight';
  if(t!==null&&!reduced&&!ownVeil)inkBloom(ctx,w,h,look,(1-t)**1.6*(state.id?1:.55));
  // Held: a faint tint stays in the corners (never over the centre).
  if(state.id&&!ownVeil){
    const hold=t===null?1:smooth(t/.6);
    const g=ctx.createRadialGradient(w*.5,h*.47,Math.min(w,h)*.42,w*.5,h*.47,Math.hypot(w,h)*.56);
    g.addColorStop(0,hexAlpha(look.ember,0));
    g.addColorStop(1,hexAlpha(look.ember,.16*hold));
    ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  }
  // Name: brushed in from the top on entry, lifted off as smoke on leave.
  const entering=!!state.id;
  const k=t===null?(entering?1:0):entering?smooth(t/.55):1-smooth(t/.5);
  if(k>.001){
    const portrait=h>w;
    const size=Math.round(Math.max(22,Math.min(38,Math.min(w,h)*(portrait?.062:.052))));
    const x=Math.max(16,w*.012)+size*.78,top=portrait?Math.max(h*.30,150):Math.max(h*.24,140);
    const chars=[...look.name],gap=size*1.12,height=gap*chars.length+size*.95;
    const rise=entering?0:(1-k)*size*.9;
    const reveal=entering?k:1;
    ctx.save();
    ctx.beginPath();ctx.rect(x-size*1.2,top-size*.3-rise,size*2.4,(height+size*.6)*reveal);ctx.clip();
    brushBand(ctx,x,top-size*.2-rise,size*1.55,height+size*.3,look,.95*(entering?1:k),look.name.charCodeAt(0)%17);
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font=`800 ${size}px ${font}`;
    chars.forEach((c,i)=>{
      const cy=top+size*.45+i*gap-rise;
      ctx.globalAlpha=entering?1:k;
      ctx.shadowColor=hexAlpha(look.ember,.9);ctx.shadowBlur=size*.45;
      ctx.lineWidth=Math.max(2,size*.09);ctx.strokeStyle=hexAlpha(look.ink,.9);
      ctx.strokeText(c,x,cy);
      ctx.fillStyle=look.core;ctx.fillText(c,x,cy);
      ctx.shadowBlur=0;
      ctx.fillStyle=hexAlpha(look.guide,.55);ctx.fillText(c,x+.6,cy+.8);
    });
    // "태세" in small type under the name, like a brush signature.
    ctx.font=`600 ${Math.round(size*.42)}px ${font}`;
    ctx.fillStyle=hexAlpha(look.core,.78*(entering?1:k));
    ctx.fillText('태',x,top+size*.45+chars.length*gap-rise);
    ctx.fillText('세',x,top+size*.45+chars.length*gap+size*.46-rise);
    ctx.restore();
  }
  ctx.restore();
}

// While a stance holds, its breath rises from the held weapon: embers and
// ink smoke in the stance's colours along the bow (집중), the blade (연혈)
// or from both hands around the tool (중기). Soft points only, no light,
// no bloom; hidden with reduced motion.
const auraVertex=`
attribute float life;
attribute float seed;
uniform float pixels;
varying float vLife;
varying float vSeed;
void main(){
  vLife=life;vSeed=seed;
  vec4 view=modelViewMatrix*vec4(position,1.);
  float grow=mix(.55,1.35,clamp(1.-life,0.,1.));
  gl_PointSize=clamp(pixels*.020*grow/max(.05,-view.z),1.,18.);
  gl_Position=projectionMatrix*view;
}`;
const auraFragment=`
uniform vec3 ember;
uniform vec3 ink;
uniform float strength;
varying float vLife;
varying float vSeed;
void main(){
  vec2 p=gl_PointCoord*2.-1.;
  float r=dot(p,p);
  if(r>1.||vLife<=0.)discard;
  float soft=pow(1.-r,1.6);
  // Young puffs glow as embers; older ones darken into smoke.
  float age=1.-vLife;
  vec3 c=mix(ember,ink,smoothstep(.15,.85,age));
  float a=soft*smoothstep(0.,.12,age)*smoothstep(0.,.35,vLife)*mix(.95,.55,step(.5,fract(vSeed*7.3)));
  gl_FragColor=vec4(c,a*strength);
  gl_FragColor=sRGBTransferEOTF(gl_FragColor);
  #include <colorspace_fragment>
}`;
const AURA=56;
const auraSockets={seolo:['SeoloBowUp','SeoloBowGrip'],hwigyeom:['SwordGrip','SwordTip'],damheo:['hand_r','hand_l']};

export class StanceAura{
  constructor(parent){
    const geometry=new THREE.BufferGeometry();
    this.position=new THREE.BufferAttribute(new Float32Array(AURA*3),3).setUsage(THREE.DynamicDrawUsage);
    this.life=new THREE.BufferAttribute(new Float32Array(AURA),1).setUsage(THREE.DynamicDrawUsage);
    const seed=new Float32Array(AURA).map((_,i)=>(i*0.6180339)%1);
    geometry.setAttribute('position',this.position);
    geometry.setAttribute('life',this.life);
    geometry.setAttribute('seed',new THREE.BufferAttribute(seed,1));
    this.material=new THREE.ShaderMaterial({vertexShader:auraVertex,fragmentShader:auraFragment,transparent:true,
      depthWrite:false,toneMapped:false,
      uniforms:{ember:{value:new THREE.Color()},ink:{value:new THREE.Color()},strength:{value:0},pixels:{value:720}}});
    this.points=new THREE.Points(geometry,this.material);
    this.points.frustumCulled=false;
    this.points.renderOrder=4;
    this.points.visible=false;
    parent.add(this.points);
    this.velocity=new Float32Array(AURA*3);
    this.age=new Float32Array(AURA).fill(9);
    this.span=new Float32Array(AURA).fill(1);
    this.next=0;this.carry=0;this.strength=0;
    this.a=new THREE.Vector3();this.b=new THREE.Vector3();
  }

  update(entry,kind,stance,dt,height=720,reduced=false){
    const look=stanceLook(stance);
    const target=look&&!reduced&&entry?1:0;
    this.strength+=(target-this.strength)*Math.min(1,dt/.18);
    if(look){this.material.uniforms.ember.value.set(look.ember);this.material.uniforms.ink.value.set(look.ink);}
    this.material.uniforms.strength.value=this.strength;
    this.material.uniforms.pixels.value=height;
    const names=auraSockets[kind];
    const from=target&&names&&entry.rig.getObjectByName(names[0]),to=target&&names&&entry.rig.getObjectByName(names[1]);
    if(from&&to){
      from.getWorldPosition(this.a);to.getWorldPosition(this.b);
      this.carry+=dt*(kind==='damheo'?34:40);
      while(this.carry>=1){
        this.carry--;
        const i=this.next;this.next=(i+1)%AURA;
        const t=Math.random();
        const both=kind==='damheo';
        const at=both?(t<.5?this.a:this.b):null;
        const x=at?at.x:this.a.x+(this.b.x-this.a.x)*t,y=at?at.y:this.a.y+(this.b.y-this.a.y)*t,z=at?at.z:this.a.z+(this.b.z-this.a.z)*t;
        const j=(both?.07:.018);
        this.position.setXYZ(i,x+(Math.random()-.5)*j,y+(Math.random()-.5)*j,z+(Math.random()-.5)*j);
        // 중기 sinks heavy ash; the others rise.
        const up=kind==='damheo'?-.10:.22;
        this.velocity.set([(Math.random()-.5)*.08,up*(.6+.8*Math.random()),(Math.random()-.5)*.08],i*3);
        this.age[i]=0;this.span[i]=.75+.6*Math.random();
      }
    }
    let alive=0;
    for(let i=0;i<AURA;i++){
      this.age[i]+=dt;
      const life=1-this.age[i]/this.span[i];
      this.life.setX(i,Math.max(0,life));
      if(life<=0)continue;
      alive++;
      this.position.setXYZ(i,this.position.getX(i)+this.velocity[i*3]*dt,this.position.getY(i)+this.velocity[i*3+1]*dt,
        this.position.getZ(i)+this.velocity[i*3+2]*dt);
    }
    this.points.visible=alive>0&&this.strength>.01;
    if(this.points.visible){this.position.needsUpdate=true;this.life.needsUpdate=true;}
  }

  dispose(){
    this.points.removeFromParent();
    this.points.geometry.dispose();
    this.material.dispose();
  }
}
