import {THREE} from '../characters/world-api.mjs';
import {modelKind} from './world3d-actors.mjs';
import {beastSpecies} from './rebirth/m1/bestiary.mjs';

const appearance={
  hound:['soft',0xcdc0a4],boar:['soft',0x866f57],stag:['soft',0xa49883],possessed:['soft',0x66574c],
  mourner:['soft',0x6e5840],medium:['soft',0xbcb096],woodcutter:['soft',0x746a57],
  seolo:['soft',0x525745],damheo:['soft',0x53504c],hwigyeom:['soft',0x4a4c52],sodan:['soft',0xc6bcae],
  crow:['air',0x646875],bat:['air',0x8a6f6a],
  ghost:['spirit',0xc6bba4],shade:['spirit',0x796040],lantern:['spirit',0x7d6243],
  summon_lantern:['spirit',0xa2c6be],summon_echo:['spirit',0x8b9191],summon_earthbound:['spirit',0x939789],
  summon_stalker:['spirit',0x788485],summon_charger:['spirit',0x626f76],summon_host:['spirit',0x81745b],
  summon_warden:['spirit',0xb9a980],summon_eater:['spirit',0xb9ae87],
  empty_bier:['hard',0xa78362],binding:['hard',0x866446],binding_wood:['hard',0xa38e6c],binding_post:['hard',0xa38e6c],
  warden:['hard',0x947854],pier_warden:['hard',0xc7ab7e],ferry_warden:['hard',0xc4a476],
  refuge_gate:['hard',0x9e947e],field_stretcher:['hard',0x907f64]
};
const fallback=['soft',0x9b9182];
const motion={soft:[9,.48,.46,-.72],air:[7,.50,.42,-.19],hard:[7,.42,.40,-.80],spirit:[4,.57,.43,.31]};
const white=new THREE.Color(0xe6d6b6);
const cap=32,merge=.076;
const mix=(a,b,s)=>a+(b-a)*s;
const v=(x,y,z)=>({x,y,z});
const ray=(a,d,s)=>v(a.x+d.x*s,a.y+d.y*s,a.z+d.z*s);
const finite=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(p.z);
const rand=(seed,k)=>{
  const bits=Math.imul((seed^Math.imul(k+37,0x9e3779b9))>>>0,0x85ebca6b)>>>0;
  return ((bits^(bits>>>16))>>>0)/4294967296;
};
const unit=p=>{
  const n=Math.hypot(p?.x??0,p?.y??0,p?.z??0);
  return n>1e-5?v(p.x/n,p.y/n,p.z/n):v(0,0,0);
};

export function hitAppearance(target,battle){
  const model=beastSpecies(modelKind(target,battle));
  const [profile,rgb]=appearance[model]??fallback;
  return {model,profile,rgb};
}

export class TargetReactions{
  shots=[];
  recent=new Map();
  next=0;

  clear(){this.shots.length=0;this.recent.clear();}
  add(ev,e,action){
    const {hit,xyz}=ev,target=hit&&e?.unit(hit.targetId);
    if(!target||!(hit.actual>0)||!finite(xyz))return;
    const {id,targetId}=hit;
    const prev=this.recent.get(targetId);
    if(prev&&(prev.id===id||prev.age<merge))return;
    if(this.shots.length>=cap)return;
    const {model,profile,rgb}=hitAppearance(target,e.b);
    const [count,life,spread,gravity]=motion[profile];
    const extent=Math.min(2.05,Math.max(.71,hit.extent??1));
    const salt=typeof id==='number'?id:++this.next;
    const seed=[...targetId].reduce((n,c)=>Math.imul(n^c.charCodeAt(0),16777619),7001^salt);
    const tint=new THREE.Color(rgb).lerp(white,.15),bias=finite(hit.direction)?unit(hit.direction):v(0,0,0);
    const radius=Math.max(.15,Math.min(.58,hit.radius??extent*.23));
    const particles=Array.from({length:count},(_,j)=>{
      const angle=(j*.618+rand(seed,j+9)*.31)*Math.PI*2, m=spread*(.52+rand(seed,j+31)*.56)*extent;
      const direction=v(Math.cos(angle)*m+bias.x*m*.25,Math.sin(angle)*m+bias.y*m*.25,
        (profile==='spirit'?.46:.24)*m+rand(seed,j+54)*m*.81+bias.z*m*.16);
      const outward=v(Math.cos(angle),Math.sin(angle),.10+rand(seed,j+17)*.29);
      const spreadFromSurface=(hit.surface?.48:.94)*radius;
      return {origin:ray(xyz,outward,spreadFromSurface),direction,turn:angle,scale:extent*mix(.043,.094,rand(seed,j+63)),
        color:tint.clone().multiplyScalar(mix(.92,1.09,rand(seed,j+85)))};
    });
    const row={id,targetId,action,at:{...xyz},age:0,life,model,profile,particles,gravity,extent,rgb,tint};
    this.recent.set(targetId,row);
    this.shots.push(row);
  }

  update(ink,dt,reduced){
    let visible=0;
    const dense=this.shots.length>12;
    for(const shot of this.shots){
      if(shot.drawn)shot.age+=dt;
      shot.drawn=true;
      if(shot.age>=shot.life){if(this.recent.get(shot.targetId)===shot)this.recent.delete(shot.targetId);continue;}
      const t=shot.age/shot.life,u=1-t;
      const age=1-u*u,form=shot.profile;
      const right=unit(v(ink.eye.y-shot.at.y,shot.at.x-ink.eye.x,0));
      const up=v(0,0,1);
      const n=dense||reduced?Math.ceil(shot.particles.length*.65):shot.particles.length;
      for(let i=0;i<n;i++){
        const {origin,direction,turn,scale,color}=shot.particles[i];
        const center=ray(origin,direction,age);
        center.z+=shot.gravity*t*t*.16*shot.extent;
        const phase=turn+(reduced?0:t*1.7),c=Math.cos(phase),s=Math.sin(phase),w=scale*(.75+.46*t);
        const a=ray(ray(center,right,c*w),up,s*w);
        const k=form==='spirit'?2.9:shot.model==='crow'?2.15:1;
        const b=ray(ray(center,right,-s*w*.62),up,c*w*k);
        const d=ray(ray(center,right,-c*w),up,-s*w);
        const f=ray(ray(center,right,s*w*.53),up,-c*w*.72);
        const alpha=(form==='spirit'?.56:.84)*u**1.3*Math.min(1,.55+t*8);
        if(form==='hard'){
          ink.tri(a,b,d,color,color,color,alpha*.61,alpha,alpha*.30);
          ink.tri(a,d,f,color,color,color,alpha*.61,alpha*.30,0);
        }else{
          ink.tri(center,a,b,color,color,color,alpha,0,0);
          ink.tri(center,b,d,color,color,color,alpha,0,0);
          ink.tri(center,d,f,color,color,color,alpha,0,0);
          ink.tri(center,f,a,color,color,color,alpha,0,0);
        }
      }
      if(form==='hard'&&t<.45)ink.line([ray(shot.at,up,-.055),ray(shot.at,up,.075)],.017,(1-t/.45)*.72,white);
      visible+=n;
    }
    this.shots=this.shots.filter(s=>s.age<s.life);
    return visible;
  }
}
