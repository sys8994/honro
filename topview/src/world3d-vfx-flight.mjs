import {vfxProfile,passiveVfxProfile} from './world3d-vfx-profile.mjs';
import {uploadPrefix} from './world3d-instance-upload.mjs';
import {THREE} from '../characters/world-api.mjs';

const make=(kind,tau,width,alpha,tint,fray=0)=>Object.freeze({kind,tau,width,alpha,tint,fray});
const arrow=(tau,heavy=false)=>make('arrow',tau,heavy?.078:.049,.43,heavy?0xd8d2bf:0xd4d9d0);
const veil=(tau,width,fray=1)=>make('spirit',tau,width,.76,0xbda0bd,fray);
const wave=make('wave',.38,.17,.48,0xc7d5cb);
const sword=make('blade',.28,.12,.50,0xd5e1df);
const rush=make('body',.33,.10,.51,0xd1dbd8,2);
const stake=make('stake',.30,.050,.32,0xc4ae87);
const paper=make('charm',.35,.071,.36,0xb193a5);
const fragment=make('fragment',.20,.042,.47,0xe1c9a7);
const wind=make('gourd',.55,.15,.44,0x9c927d);
const fire=make('gourd',.50,.14,.55,0xbe6944);
const frost=make('gourd',.45,.12,.48,0x9abfc6);
const storm=make('gourd',.35,.078,.48,0xa1b9d7);
export const flightProfiles={
  A01:arrow(0),A02:arrow(.30),A03:arrow(.35),A04:arrow(.28,true),A05:arrow(.30,true),
  A06:make('arrow',.30,.048,.41,0xd3c5a2),A07:make('arrow',.38,.052,.46,0x9fae86,1),
  A08:arrow(.40,true),A09:make('arrow',.52,.055,.47,0xdfe3d8,1),A11:arrow(.40),A12:make('arrow',.42,.050,.52,0xd6e2df,1),A13:arrow(.40),
  A14:arrow(.30),A15:arrow(.40),A99:arrow(.40,true),
  M01:make('wave',.35,.15,.48,0xd5e0d4),M02:frost,M03:wave,M04:storm,M05:{...storm,tau:.40},M06:fire,
  M07:stake,M08:stake,M09:stake,M10:stake,M11:{...wave,tau:.40,width:.080},M12:{...wave,tau:.35},
  M13:wind,M15:wave,M99:{...stake,tau:.35},
  S01:rush,S04:{...rush,tau:.40},S06:{...rush,tau:.35},S13:rush,S15:{...rush,tau:.35},
  S09:{...sword,kind:'crescent',tau:0},S10:sword,S11:{...sword,tau:.30},S12:{...sword,tau:.30,width:.072},
  O01:veil(2,.43,2),O02:veil(1.8,.25),O03:veil(1.8,.27),O04:veil(1.5,.18),
  O05:veil(2,.34,2),O06:paper,O07:paper,O08:{...paper,tau:.38},O09:{...paper,tau:.38},O10:paper,
  O11:{...paper,tau:.40},O12:veil(1.6,.23),O13:make('charm',.70,.040,.62,0xb53a32),O14:veil(.45,.20,0),
  O16:veil(1.6,.245),
  H2STONE:make('coal',.62,.15,.46,0xa85a38),H2KEEPER:make('plumb',.75,.085,.92,0x14100f)
};
const noFlight=new Set(['waveRing','skyWait','microWait','ironEmitter','microEmitter','scope','concentrate']);
const spiritChild=veil(1.5,.22);
const childArrow=arrow(.35);
export function flightProfile(p,enabled=true){
  if(noFlight.has(p.mode))return null;
  const child=p.mode.endsWith('Chip')||p.mode==='spiritRain'||p.worldArrow==='seek';
  const base=p.mode.endsWith('Chip')?fragment:p.mode==='spiritRain'?spiritChild:p.worldArrow==='seek'?childArrow:
    flightProfiles[p.skill]??(p.body?rush:p.mode.startsWith('gourd')?fire:p.skill.startsWith('A')?childArrow:wave);
  const v=vfxProfile(p.skill,{rank:p.visualRank??p.skillRank,environment:p.visualEnvironment,enabled});
  const passiveId=p.followup?'AP01':p.body?'SP03':p.skill.startsWith('M')?'MP01':null;
  const passive=passiveVfxProfile(passiveId,p.visualPassiveRank,enabled);
  const stance=p.stanceCast?.id;
  const end=(child?v.childTau:v.tau)??base.tau;
  const mix=(v.rank-1)/7;
  const grown=!enabled||v.rank===1&&!v.palette&&(!passive||passive.rank===1)?base:{...base,rank:v.rank,tau:base.tau+Math.max(0,end-base.tau)*mix,
    width:base.width*Math.max(v.width,passive?.width??1),alpha:Math.min(.91,base.alpha*Math.max(v.alpha,passive?.alpha??1)),
    tint:v.palette?.tint??base.tint,edge:v.palette?.edge,size:v.size,glow:v.glow};
  const glow=grown.glow??1;
  if(stance==='focus')return {...grown,tau:grown.tau||.22,tint:0xef6959,glow:glow*1.25};
  if(stance==='weight')return {...grown,width:grown.width*(grown.kind==='wave'?1.5:1.2),alpha:grown.alpha*.83,tint:grown.kind==='wave'?0xd3d0ba:grown.tint};
  if(stance==='blood')return {...grown,tint:0xb5665a,glow:glow*1.15};
  if(stance==='sight')return {...grown,tint:grown.kind==='charm'?0xba929f:0xc3a0ac,glow:glow*1.12};
  return grown;
}
export const flyPalette={
  M02:{kind:'frost',binding:0x91afad}, M04:{kind:'storm',binding:0x627d9b}, M05:{kind:'storm',binding:0x627d9b},
  M06:{kind:'fire',binding:0xa9583d}, M13:{kind:'wind',binding:0xb9b49b}, H2STONE:{kind:'fire'}
};
export {arrowForm} from './world3d-vfx-scale.mjs';
export const traceKey=(p,part)=>part===undefined?p.id:`${p.id}:${part}`;
const clamp=x=>Math.max(0,Math.min(1,x));
const maxPoints=72, maxTraces=96;
const point=(q,t,corner)=>({x:q.x,y:q.y,z:q.z,t,...(corner?{corner:true}:{})});
const sq=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2+(a.z-b.z)**2;
const finite=q=>q&&Number.isFinite(q.x)&&Number.isFinite(q.y)&&Number.isFinite(q.z);

// Render-owned history. Samples come from committed engine steps and exact contacts.
export class FlightHistory {
  constructor(enabled=true){this.enabled=enabled;this.rows=new Map();this.profiles=new WeakMap();}
  clear(){this.rows.clear();this.profiles=new WeakMap();}
  profile(p){
    const prev=this.profiles.get(p);
    if(prev?.mode===p.mode&&prev?.arrow===p.worldArrow)return prev.value;
    const value=flightProfile(p,this.enabled);
    this.profiles.set(p,{mode:p.mode,arrow:p.worldArrow,value});
    return value;
  }
  record(p,q,t,part,corner=false){
    if(!finite(q)||!Number.isFinite(t))return;
    const key=traceKey(p,part);
    let row=this.rows.get(key);
    const profile=this.profile(p);
    if(!profile?.tau)return;
    if(!row){
      if(this.rows.size>=maxTraces){
        const expired=[...this.rows].find(([,r])=>r.fading>0);
        if(!expired)return;
        this.rows.delete(expired[0]);
      }
      const head=point(q,t,corner);
      row={id:p.id,skill:p.skill,profile,echo:!!p.echoSource,points:[head],head,active:false,fading:0};
      this.rows.set(key,row);return;
    }
    if(t<row.head.t-1e-5)return;
    row.profile=profile;
    const prev=row.points.at(-1);
    if(t===row.head.t&&sq(row.head,q)<1e-9)return;
    row.head=point(q,t,corner);
    const enoughTime=t-prev.t>=.034, moved=sq(prev,q);
    if(moved<1e-8||!corner&&(!enoughTime&&moved<.30))return;
    row.points.push(row.head);
    while(row.points.length>2&&(row.points.length>maxPoints||row.points[1].t<t-profile.tau))row.points.shift();
  }
  mark(p,part){
    const row=this.rows.get(traceKey(p,part));
    if(row){row.active=true;row.fading=0;}
  }
  *visible(dt){
    for(const [key,row] of this.rows){
      const decay=row.profile.kind==='spirit'?.78:.17;
      if(!row.active)row.fading+=dt;
      row.active=false;
      if(row.fading>=decay){this.rows.delete(key);continue;}
      if(row.points.length<2&&sq(row.points[0],row.head)<1e-8)continue;
      yield row;
    }
  }
}
const maxVertices=19200;
const pos=(p,v)=>v.set(p.x,p.z,p.y);
const worldUp=new THREE.Vector3(0,1,0), worldRight=new THREE.Vector3(1,0,0);
const vertex=`
attribute vec4 ink;
attribute float brim;
varying vec4 pigment;
varying float edge;
void main(){
  pigment=ink;edge=brim;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
}`;
const fragmentShader=`
varying vec4 pigment;
varying float edge;
void main(){
  float contour=1.0-smoothstep(.16,1.0,abs(edge));
  vec3 color=pigment.rgb*mix(.61,1.19,contour);
  gl_FragColor=vec4(color,pigment.a*contour);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export class FlightRibbons {
  constructor(group){
    const geometry=new THREE.BufferGeometry();
    this.xyz=new THREE.BufferAttribute(new Float32Array(maxVertices*3),3).setUsage(THREE.DynamicDrawUsage);
    this.ink=new THREE.BufferAttribute(new Float32Array(maxVertices*4),4).setUsage(THREE.DynamicDrawUsage);
    this.brim=new THREE.BufferAttribute(new Float32Array(maxVertices),1).setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('position',this.xyz);geometry.setAttribute('ink',this.ink);geometry.setAttribute('brim',this.brim);
    const material=new THREE.ShaderMaterial({vertexShader:vertex,fragmentShader,
      transparent:true,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true});
    this.mesh=new THREE.Mesh(geometry,material);
    this.mesh.frustumCulled=false;this.mesh.renderOrder=5;this.mesh.visible=false;
    group.add(this.mesh);
    this.a=new THREE.Vector3();this.b=new THREE.Vector3();this.c=new THREE.Vector3();
    this.tangent=new THREE.Vector3();this.side=new THREE.Vector3();this.up=new THREE.Vector3();
    this.prevSide=new THREE.Vector3();this.color=new THREE.Color();
    this.prior=[new THREE.Vector3(),new THREE.Vector3()];
  }
  begin(){this.count=0;this.routes=0;}
  write(v,alpha,edge){
    const index=this.count++;
    this.xyz.setXYZ(index,v.x,v.y,v.z);
    this.ink.setXYZW(index,this.color.r,this.color.g,this.color.b,alpha);
    this.brim.setX(index,edge);
  }
  stroke(row,lane,scale,swim,reduced){
    const {profile,id,head,points}=row;
    const cut=head.t-profile.tau;
    const prior=this.prior;
    let hasPrior=false,priorAlpha=0;
    const [a,b,c,tangent,side,up,prevSide]=[this.a,this.b,this.c,this.tangent,this.side,this.up,this.prevSide];
    prevSide.set(0,0,0);
    // Include the live head and interpolate the time cut on the first surviving segment.
    for(let i=0;i<=points.length;i++){
      let p=points[i]??head;
      const next=points[i+1]??head,prev=points[i-1]??p;
      if(p.t<cut){
        if(next.t<=cut)continue;
        const k=(cut-p.t)/(next.t-p.t);
        p={x:p.x+(next.x-p.x)*k,y:p.y+(next.y-p.y)*k,z:p.z+(next.z-p.z)*k,t:cut};
      }
      if(i===points.length&&sq(prev,p)<1e-8)continue;
      pos(next,tangent).sub(pos(prev,c));
      if(tangent.lengthSq()<1e-9)continue;
      tangent.normalize();
      side.crossVectors(tangent,Math.abs(tangent.y)>.93?worldRight:worldUp).normalize();
      if(prevSide.dot(side)<0)side.negate();
      prevSide.copy(side);
      up.crossVectors(tangent,side).normalize();
      const age=head.t-p.t,u=clamp(age/profile.tau), fresh=1-u;
      const wave=(ch)=>Math.sin(age*ch-id*.617-head.t*(3+ch*.23)+lane*1.4);
      const drift=(reduced?0:swim)*Math.sin(u*Math.PI)*(.96+.29*wave(11));
      const phase=lane===0?.0:lane*.94+age*2.2;
      c.copy(side).multiplyScalar(Math.cos(phase)).addScaledVector(up,Math.sin(phase));
      const wing=profile.kind==='body'?lane*.26*(.72+.28*Math.sin(u*Math.PI*.86)):0;
      pos(p,a).addScaledVector(side,wing+drift*(wave(9)+lane*.78)).addScaledVector(up,drift*.92*wave(12));
      // Shape a long body with a narrow attachment and an uneven, translucent skirt.
      const spread=lane===0?1:profile.kind==='body'?.56:.39;
      const taper=fresh**.70;
      const root=profile.kind==='spirit'?.52+.72*Math.sin(Math.min(1,u*4)*1.9):.70+.30*fresh;
      const width=profile.width*spread*taper*root*(1+.17*wave(11));
      const fade=1-clamp(row.fading/(profile.kind==='spirit'?.78:.17));
      const alpha=profile.alpha*scale*fade*fresh**1.15*(lane===0?1:profile.kind==='body'?.72:.47)*(row.echo?.58:1);
      b.copy(a).addScaledVector(c,width*.50);
      a.addScaledVector(c,-width*.50);
      if(hasPrior&&this.count+6<=maxVertices){
        this.write(prior[0],priorAlpha,-1);this.write(prior[1],priorAlpha,1);this.write(b,alpha,1);
        this.write(prior[0],priorAlpha,-1);this.write(b,alpha,1);this.write(a,alpha,-1);
      }
      hasPrior=true;
      prior[0].copy(a);prior[1].copy(b);priorAlpha=alpha;
    }
  }
  draw(row,dense,reduced){
    const p=row.profile,isSpirit=p.kind==='spirit';
    this.color.setHex(p.tint).multiplyScalar(p.glow??1);
    this.routes++;
    const swim=isSpirit?(dense?.14:.32):p.kind==='body'?.075:0;
    this.stroke(row,0,dense?.74:1,swim,reduced);
    const count=isSpirit?(dense?0:p.fray):reduced?0:p.fray;
    if(count&&p.edge)this.color.setHex(p.edge);
    for(let i=0;i<count;i++)this.stroke(row,i===0?1:-1,1,swim*1.28,reduced);
  }
  finish(){
    this.mesh.visible=this.count>0;
    this.mesh.geometry.setDrawRange(0,this.count);
    for(const buffer of [this.xyz,this.ink,this.brim])uploadPrefix(buffer,this.count);
  }
  dispose(){this.mesh.geometry.dispose();this.mesh.material.dispose();}
}
