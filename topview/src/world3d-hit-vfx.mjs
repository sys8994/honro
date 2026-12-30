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
  refuge_gate:['hard',0x9e947e],field_stretcher:['hard',0x907f64],
  // Timber, iron and stone chip; paper, lamps and the drowned scatter; nobody
  // without blood in them bleeds.
  minecart:['hard',0x8a7158],waterwheel:['hard',0x8d7757],resonance:['hard',0x8f8a7c],
  stoneLantern:['hard',0x9b978c],mudCrab:['hard',0x8c6f58],lampKeeper:['hard',0x7c6a52],
  seal_guard:['hard',0x74706a],seal_archer:['hard',0x74706a],picks:['hard',0x7d776b],
  seaLamp:['spirit',0x9db3a8],netGhost:['spirit',0x8ea39b],paper_shade:['spirit',0xc9c0a6],
  drowned:['spirit',0x7f918b],
  taerok:['soft',0x5a5650],npc_yuheon:['soft',0x57544f]
};
const fallback=['soft',0x9b9182];
const motion={soft:[9,.48,.46,-.72],air:[7,.50,.42,-.19],hard:[7,.42,.40,-.80],spirit:[4,.57,.43,.31]};
const white=new THREE.Color(0xe6d6b6);
const cap=32,merge=.076;
// What flies when a shot goes in: how many, how fast (m/s), how thick (m), how
// long, and what pulls at it. Dark, heavy and few.
const torn={
  soft:{count:16,speed:[1.6,5.4],width:.016,life:.72,pull:-9.8,tail:.045,colors:[0x4d0b0a,0x6e1410,0x35100d]},
  air:{count:13,speed:[1.3,4.2],width:.017,life:.85,pull:-6.2,tail:.036,colors:[0x4d0b0a,0x23242b,0x2f3038]},
  hard:{count:14,speed:[2,6.4],width:.015,life:.66,pull:-9.8,tail:.034,colors:[0x7c5b39,0xa98a5f,0x3b2a1b]},
  spirit:{count:12,speed:[.8,2.7],width:.020,life:.92,pull:1.1,tail:.10,colors:[0xb9b6a2,0x7f8f8b,0xd8cfae]},
};
const burst=.10;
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
    const way=torn[profile],drops=[];
    if(finite(hit.direction)){
      // Most goes on with the shot, some comes back at whoever loosed it.
      const heavy=hit.weight??0,count=Math.round(way.count*(1+.5*heavy));
      for(let j=0;j<count;j++){
        const back=j%3===0?-1:1,r=k=>rand(seed,j*7+k+101),wide=(back<0?.95:.62)*(r(1)*2-1);
        const speed=mix(...way.speed,r(2)**1.7)*(back<0?.62:1)*(1+.25*heavy),side=unit(v(-bias.y,bias.x,0));
        const d=unit(v(bias.x*back+side.x*wide,bias.y*back+side.y*wide,bias.z*back*.45+mix(-.15,1.05,r(3))));
        drops.push({at:ray(xyz,d,radius*.35),v:v(d.x*speed,d.y*speed,d.z*speed),width:way.width*mix(.6,1.5,r(4))*Math.sqrt(extent),
          life:way.life*mix(.55,1,r(5)),color:new THREE.Color(way.colors[j%way.colors.length])});
      }
    }
    const row={id,targetId,action,drops,way,floor:e.actorWorld?.(target)?.z,bias,at:{...xyz},age:0,life:drops.length?Math.max(life,way.life):life,flecks:life,model,profile,particles,gravity,extent,rgb,tint};
    this.recent.set(targetId,row);
    this.shots.push(row);
  }

  // Thrown streaks with weight, and for a blink the stroke of the blow itself.
  spray(ink,{drops,way,age,at,bias,extent,floor=-Infinity},reduced){
    if(age<burst&&drops.length&&!reduced){
      const t=age/burst,reach=extent*mix(.16,.42,t**.5),power=(1-t)**1.4;
      ink.line([ray(at,bias,-reach*.7),at,ray(at,bias,reach)],.034*extent*(1-t*.6),power,white);
      const side=unit(v(-bias.y,bias.x,.55));
      ink.line([ray(at,side,-reach*.5),at,ray(at,side,reach*.5)],.022*extent*(1-t*.6),power*.7,white);
    }
    for(const drop of drops){
      if(age>=drop.life)continue;
      const {at:from,v:speed,width,color}=drop,t=age/drop.life,drag=(1-Math.exp(-2.2*age))/2.2;
      const p=v(from.x+speed.x*drag,from.y+speed.y*drag,from.z+speed.z*drag+way.pull*age*age*.5);
      const slow=Math.exp(-2.2*age),now=v(speed.x*slow,speed.y*slow,speed.z*slow+way.pull*age);
      if(p.z<floor+.02)continue;
      ink.line([ray(p,now,-way.tail),ray(p,now,-way.tail*.4),p],width*(1-.45*t),.95*(1-t**3),color);
    }
  }

  update(ink,dt,reduced){
    let visible=0;
    const dense=this.shots.length>12;
    for(const shot of this.shots){
      if(shot.drawn)shot.age+=dt;
      shot.drawn=true;
      if(shot.age>=shot.life){if(this.recent.get(shot.targetId)===shot)this.recent.delete(shot.targetId);continue;}
      this.spray(ink,shot,reduced);
      const t=Math.min(1,shot.age/shot.flecks),u=1-t;
      if(!u)continue;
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
