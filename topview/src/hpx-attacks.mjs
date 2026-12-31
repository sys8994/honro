const none=Object.freeze({type:'none',amount:0});
const momentum=(amount,directBlastContact=false)=>({type:'momentum',amount,corpseStop:true,
  ...(directBlastContact?{directBlastContact:true}:null)});
const radial=(amount,corpseStop=true)=>({type:'radial',amount,corpseStop});
const directed=(amount,corpseStop=true)=>({type:'directional',amount,corpseStop});
const arrow=(amount,factor=.5)=>({...momentum(amount),factor});

// 견인참 S10 (2026-12-17 사용자 결정): 투사체 속도와 무관한 일정 견인 충격량.
// 방향은 피격 순간 검기 속도의 반대(B안), 크기는 경지(SP)마다 +4%, 충전 세기로
// ×0.9~1.1. 보스 면제 없음 — 질량·접지력·지형이 끌려오는 정도를 정한다.
// 2차(사용자 "멧돼지 최소 4~7m"): 155kg 평지 1경지 4~6m, 8경지 최대 약 10m.
export const S10_PULL_IMPULSE=1350;
export const S10_PULL_GROWTH=.04;
export const s10PullCharge=power=>.9+.2*Math.max(0,Math.min(1,Number.isFinite(power)?power:.5));

const attacks=Object.freeze({
  A01:arrow(10.44),A02:arrow(10.44),A03:arrow(8.35),A04:arrow(10.44*1.25),
  A05:arrow(150,.40),A06:arrow(8.35),A07:arrow(14.62),A08:arrow(10.44),A09:arrow(10.44),A10:none,
  A11:arrow(12.53),A12:arrow(10.44),A13:arrow(10.44),A14:arrow(7.31),A15:arrow(10.44),A99:arrow(13.05),
  M01:radial(45),M02:radial(75),M03:directed(45),M04:radial(60),M05:directed(90),M06:radial(240),
  M07:radial(45),M08:none,M09:none,M10:none,M11:none,M12:none,
  M13:radial(700),M14:none,M15:none,M99:directed(120),
  S00:radial(200),S01:radial(180),S02:radial(300),S03:radial(220),S04:radial(180),S05:radial(180),S06:radial(170),S07:none,
  S08:radial(200),S09:directed(150),S10:{type:'pull',amount:S10_PULL_IMPULSE},S11:directed(100),S12:directed(160),
  S13:radial(180),S14:radial(180),S15:radial(180),
  O01:radial(80,false),LO01:radial(80,false),O02:radial(80,false),O03:radial(120,false),O04:radial(150,false),O05:radial(70,false),
  O06:none,O07:none,O08:none,O09:none,O10:none,O11:directed(60,false),O12:directed(70,false),
  O13:none,O14:none,O15:none,O16:radial(150,false),O99:radial(80,false),
  AP01:none,AP02:none,AP03:none,AP04:none,AP05:none,MP01:none,MP02:none,MP03:none,MP04:none,MP05:none,
  SP01:none,SP02:none,SP03:none,SP04:none,SP05:none,OP01:none,OP02:none,OP03:none,OP04:none,OP05:none,
  HBM01:radial(75),HBM02:radial(150),HBM03:radial(150),HBT01:radial(45),HBT02:directed(35),HGS01:radial(65,false),HGS02:radial(55,false),
  HBR01:momentum(8,true),HBR02:radial(150),HLN01:radial(75,false),HLN02:radial(65,false),
  HSH01:directed(75,false),HSH02:radial(35,false),HCW01:momentum(5,true),HCW02:radial(85),
  HWD01:momentum(12,true),HWD02:directed(250),HMO01:radial(100),HMO02:radial(180),
  H2PICK:radial(120),H2CART:radial(180),H2WATER:radial(320),H2STONE:radial(60,false),H2RESONANCE:radial(170,false),
  H3SHIELD:radial(210),H3ROPE:{type:'inward',amount:170},H3GLAIVE:radial(260),
  H4CLAW:radial(260),H4NET:{type:'inward',amount:210},H4BOW:radial(320),H4WICK:{type:'inward',amount:200},H4LADLE:radial(300),
  H2KEEPER:{type:'inward',amount:230,corpseStop:true},
  LA01:arrow(10.44),LA02:arrow(10.44),LA03:arrow(10.44),LA04:arrow(13.05),LA05:arrow(20.88),
  LA06:arrow(8.35),LA07:arrow(14.62),LA08:arrow(10.44),LA09:{type:'inward',amount:220,factor:.5},LA10:arrow(8.35),
  LA11:arrow(10.44),LA12:arrow(10.44),LA13:arrow(10.44),LA14:arrow(10.44),LA15:arrow(10.44),LA99:arrow(10.44),
  LM01:radial(150),LM02:radial(75),LM03:radial(60),LM04:radial(60),LM05:none,LM06:radial(240),LM07:radial(150),
  LM08:none,LM09:none,LM10:radial(60),LM11:radial(120),LM12:radial(75),LM13:radial(150),LM14:radial(60),LM15:none,LM99:radial(220),
  LS01:radial(180),LS02:radial(300),LS03:radial(180),LS04:radial(180),LS05:radial(300),LS06:radial(180),LS07:directed(180),
  LS08:none,LS09:directed(150),LS10:directed(150),LS11:directed(140),LS12:radial(180),LS13:radial(180),
  LS14:directed(150),LS15:radial(180),LS99:radial(180),S99:radial(180),
  LO08:none,LO09:none,LO10:none,LO13:none,LO14:none,LO15:none,LO99:radial(80,false),
  V4_HAN_THRUST:radial(180),
});

export const patternImpulses=Object.freeze({mulgwishin:220,stag:150,naruWarden:180,dueoksini:250,vanguard:180,
  bridgeWarden:145,bier:155,summonCharge:180,resonance:400,keeper:430,sealGuard:230,drowned:240,taerok:260,mudCrab:330,seaLamp:170,netGhost:330,lampKeeper:300});
/** A rolling body's launch speed (m/s). Its mass and grip decide the blow and where it stops. */
export const rollSpeed=Object.freeze({minecart:9.4,waterwheel:6.4});
/** What the point of a pick gives the loose rock it lands on (N·s, scenery strength). */
export const PICK_ROCK_IMPULSE=265;
const melee=new Set(['S00','S01','S02','S03','S05','S06','S07','S08','S13','S15','HBM01','HBM02','HBM03',
  'H2PICK','H2CART','H2WATER','H2RESONANCE','H3SHIELD','H3ROPE','H3GLAIVE','H4CLAW','H4NET','H4BOW','H4WICK','H4LADLE','V4_HAN_THRUST']);
const passes=[1,1,2,2,3,3,4,5];
export const A05_IMPULSE_GROWTH=.06;
export const piercePasses=rank=>passes[Math.min(8,Math.max(1,rank??1))-1];
const unit=v=>{
  const d=Math.hypot(v.x,v.y,v.z);
  return d?{x:v.x/d,y:v.y/d,z:v.z/d}:{x:0,y:0,z:0};
};
const fromTo=(a,b)=>({x:b.x-a.x,y:b.y-a.y,z:b.z-a.z});
const vector=({vx,vy,vz})=>({x:vx,y:vy,z:vz});

export function attackProfile(id) {
  const profile=attacks[id];
  if(!profile)throw Error(`Missing HPX attack: ${id}`);
  return profile;
}

export function corpseStopsProjectile(p){
  return !p.body&&attackProfile(p.skill).corpseStop===true;
}

// Normal points out of the hit surface. Sticking consumes the incident
// relative velocity. A grazing contact can only arrest as much tangent speed
// as normal speed. With no surface normal, use the incident line of flight.
export function projectileImpulse(velocity,mass,receiver,normal,outgoing,retained=0){
  const body=receiver?.velocity;
  let x=velocity.x-(body?.x??0),y=velocity.y-(body?.y??0),z=velocity.z-(body?.z??0);
  const reduced=mass/(1+mass*(receiver?.invMass??0));
  if(normal){
    const vn=x*normal.x+y*normal.y+z*normal.z;
    if(vn>=-1e-7)return null;
    if(!outgoing){
      const tx=x-vn*normal.x,ty=y-vn*normal.y,tz=z-vn*normal.z;
      const tangent=Math.hypot(tx,ty,tz);
      if(tangent>-vn){
        const slide=1+vn/tangent;
        x-=tx*slide;y-=ty*slide;z-=tz*slide;
      }
    }
  }
  if(outgoing){
    x-=retained*(outgoing.x-(body?.x??0));
    y-=retained*(outgoing.y-(body?.y??0));
    z-=retained*(outgoing.z-(body?.z??0));
  }
  return {x:x*reduced,y:y*reduced,z:z*reduced};
}

export function attackImpulse({skill,attack:p,source,unitAt,ownerAt,blast,rank=1,reach,distance,receiver,normal,outgoing,receipt}) {
  let profile=attackProfile(skill),factor=profile.factor??1;
  const mode=p?.mode;
  const growth=skill==='A05'?A05_IMPULSE_GROWTH:skill==='S10'?S10_PULL_GROWTH:.025;
  const multiplier=1+growth*Math.max(0,Math.min(8,rank)-1);
  const equipment=p?.hpxEquipmentImpulse?.revision===1?p.hpxEquipmentImpulse:null;
  const velocity=source?.velocity??(Number.isFinite(p?.xyz?.vz)?vector(p.xyz):null);
  const childCount=p?.hpxChildCount??1;
  if(p?.child&&(skill==='LA11'&&mode==='arrow'||skill==='LM06'&&mode==='blast'))factor/=childCount;
  if(mode==='stormBolt'&&(skill==='M04'||skill==='M05'))return null;
  if(mode==='arcBolt'||mode==='nightBolt'||mode==='stormBolt')factor/=childCount;
  if(skill==='O02'&&!blast)profile=directed(20);
  if(skill==='O03'){
    if(mode!=='spiritRain'||!blast)return null;
    factor/=childCount;
  }
  if(skill==='O04'&&!blast)profile=directed(150);
  if(skill==='O05'){
    const returning=p?.wraithState==='return'||p?.returning||p?.phase===1;
    if(!blast&&returning)return null;
    profile=blast?radial(returning?70:30):directed(15);
  }
  if(skill==='O16'){
    if(mode!=='convergeSpirit')return null;
    profile=blast?radial(60):directed(90);
    factor/=childCount;
  }
  if((skill==='O01'||skill==='HSH02')&&!blast){
    if(skill==='O01'&&equipment?.kind==='spiritReturn')profile=directed(equipment.amount,false);
    else return null;
  }
  if(skill==='O12'&&mode!=='summonBolt')return null;
  if(mode==='seekChild')profile=arrow(15.66/7);
  if(mode==='ironChip')profile=arrow(5.22/childCount);
  if(mode==='fireChip'||mode==='ember')profile=directed(60/childCount);
  if(mode==='frostChip'||mode==='iceShard')profile=directed(15/childCount);
  if(mode==='hunterBolt')factor*=.35/childCount;
  if(mode==='meteor')profile=radial(skill==='LO99'||skill==='O99'?80:220);
  if(skill==='A02'&&equipment?.kind==='pierceFinish'){
    const speed=velocity&&Math.hypot(velocity.x,velocity.y,velocity.z);
    if(!blast||!(speed>0)||!(equipment.count>0))return null;
    // A terminal body freezes its actual budget before the secondary blast.
    // On terrain there is no finite receiver.
    profile=radial(p.hpxFinishBudget??profile.amount*speed*factor*.85**(p?.pierces??0)*multiplier);
    factor=equipment.share/equipment.count/multiplier;
  }
  if(p?.followup||p?.echoSource)factor*=.45*.66**Math.max(0,(p.repeatIndex??0)-1);
  if(!profile.amount)return null;
  const {type,amount}=profile;
  const radialAt=blast?.xyz??source?.xyz??p?.xyz??ownerAt;
  if(skill==='A07'&&blast?.shock)profile=radial(75);
  let direction,impulse=profile.amount;
  if(profile.type==='momentum'){
    if(!velocity||blast&&!blast.shock)return null;
    // Divide mass before taking the reduced mass, including the remaining
    // shaft of a piercing shot. Its ballistic coefficient stays unchanged.
    const transfer=profile.factor??1;
    let mass=profile.amount*multiplier*factor/transfer,retained=outgoing?1:0,terminal=1;
    if(mode==='ironFlower')mass*=.5; // The remaining half feeds all iron chips.
    if(skill==='A04'||skill==='LA04')mass/=Math.max(1,p?.hpxVolleyCount??3);
    if(skill==='A03'){
      mass*=.72**(p?.chain??0);
      if(outgoing)retained=.72;
    }
    if(skill==='A02'||skill==='LA02'){
      const passed=p?.pierces??0;
      mass*=.85**passed;
      if(!source?.hpxStopped&&passed<piercePasses(rank))retained=.85;
      else if(equipment?.kind==='pierce')terminal=equipment.terminalShare;
    }
    if(skill==='A12'||skill==='LA12'){
      const passes=p?.hit?.length??0;
      mass*=.5*.85**passes;
      if(!passes)retained=.85;
    }
    const raw=projectileImpulse(velocity,mass,receiver,normal??source?.worldNormal,outgoing,retained);
    if(!raw)return null;
    const share=transfer*(outgoing?1:1-retained);
    if(receipt){
      receipt.mass=mass;receipt.transfer=transfer;receipt.retained=retained;
      receipt.raw=raw;receipt.budget=Math.hypot(raw.x,raw.y,raw.z)*share;
    }
    const k=share*terminal;
    return {x:raw.x*k,y:raw.y*k,z:raw.z*k};
  }else if(type==='directional'){
    if(skill==='M05'&&!source?.hpxStrike)return null;
    if(skill==='HWD02'&&p?.enemyEffectAttack){
      if(p.enemyEffectAttack.target!==p.hpxTarget)return null;
      const ground=p.enemyEffectAttack.directionXY??{x:p.enemyEffectAttack.direction,y:0};
      direction={...ground,z:0};
    }else direction=source?.hpxDirection??(skill==='M05'?{x:0,y:0,z:-1}:velocity??fromTo(ownerAt,unitAt));
    if(skill==='S11')factor*=.15*.85**(p?.hit?.length??0);
    if(skill==='S12'||skill==='LS14')factor/=Math.max(1,p?.hpxVolleyCount??2);
  }else if(type==='inward'){
    direction=fromTo(unitAt,ownerAt);
  }else if(type==='pull'){
    factor*=s10PullCharge(p?.hpxCharge);
    // Opposite the blade's velocity at contact (B안). A rising blade presses
    // the target down; a descending one lifts it toward the caster.
    direction=velocity&&Math.hypot(velocity.x,velocity.y,velocity.z)>0
      ?{x:-velocity.x,y:-velocity.y,z:-velocity.z}:fromTo(unitAt,ownerAt);
  }else{
    if(['M02','M04','M06','M07','M13'].includes(skill)&&!blast&&mode!=='meteor')return null;
    const center=melee.has(skill)&&!blast?ownerAt:radialAt;
    const origin={...center};
    if(skill==='M13'){
      origin.z-=.65;
      factor*=mode==='microWait'?.25/childCount:.75;
    }
    if(skill==='S04'){
      origin.z-=.25;
      impulse=amount+Math.min(220,.22*(p?.hpxCasterMass??0)*Math.abs(p?.xyz?.vz??0));
    }
    direction=fromTo(origin,unitAt);
    const radius=source?.hpxPanel?.reach??blast?.radius??reach;
    if(!(radius>0))return null;
    const separation=source?.hpxPanel?.distance??blast?.distance??(Number.isFinite(distance)?distance:Math.hypot(unitAt.x-center.x,unitAt.y-center.y,unitAt.z-center.z));
    factor*=Math.max(0,1-separation/radius);
    if(!Math.hypot(direction.x,direction.y,direction.z)&&velocity)direction=velocity;
  }
  const d=unit(direction);
  const j=impulse*factor*multiplier;
  return j>0?{x:d.x*j,y:d.y*j,z:d.z*j}:null;
}
