// The impact receipt and display preparation use the same classification.
export function blastVisual(skill,mode){
  if(mode==='gourdIce'||mode==='frost')return 'frost';
  return skill==='M06'||skill==='M13'||skill==='H2STONE'?'fire':skill==='M04'?'sky':
    ['O01','LO01','O02','O03','O04','O05','O16'].includes(skill)?'spirit':skill==='M01'?'dust':null;
}

// The last tangent of a qi pulse, in HPX coordinates. A steep drop or a
// normal hit has no readable forward sweep. Never invent one from the camera.
export function soilSweep(hit){
  const face=hit?.worldSurface,n=face?.normal,v=hit?.velocity;
  if(hit?.unit||face?.kind!=='ground'||face.material!=='dirt'||!v||!(n?.z>.6))return null;
  const into=v.x*n.x+v.y*n.y+v.z*n.z;
  if(!(into<0))return null;
  const x=v.x-into*n.x,y=v.y-into*n.y,z=v.z-into*n.z;
  const length=Math.hypot(x,y,z);
  if(!(length>Math.max(.1,-into*.20))||!Number.isFinite(length))return null;
  return {forward:{x:x/length,y:y/length,z:z/length},up:{x:n.x,y:n.y,z:n.z}};
}

const basics=new Set(['A01','M01','S00','O01']);
const arrows={tau:.43,width:1.18,alpha:1.30};
const gourds={size:1.25,alpha:1.25};
const waves={width:1.30,alpha:1.25,glow:1.20};
const stakes={tau:.43,size:1.25,alpha:1.30};
const blades={tau:.42,width:1.25,alpha:1.25};
const cut={width:1.35,alpha:1.25,glow:1.25};
const souls={width:1.25,alpha:1.20};
const charms={tau:.48,size:1.20,alpha:1.30};
const summon={size:1.25,alpha:1.30};

export const activeGrowth=Object.freeze({
  A14:{...arrows,size:1.15},A02:{...arrows,size:1.25},A06:{...arrows,size:1.20},A10:{size:1.20,alpha:1.35},
  A99:{...arrows,tau:.58,width:1.25,glow:1.25},A11:{...arrows,tau:.56,alpha:1.35,size:1.20},
  A09:{...arrows,tau:.45},A13:{...arrows,tau:.58,width:1.20,alpha:1.25},
  A12:{...arrows,tau:.50,size:1.20},A15:{...arrows,tau:.55,childTau:.46,alpha:1.20},
  A05:{...arrows,width:1.20,size:1.25},A04:{...arrows,tau:.40,alpha:1.25},
  A07:{...arrows,tau:.50,width:1.25,size:1.20},A03:{...arrows,tau:.50,glow:1.25},
  A08:{...arrows,tau:.53,childTau:.31,alpha:1.25,size:1.20},

  M06:{...gourds,tau:.70,impactSize:1.20,glow:1.25,kick:1.20},
  M02:{...gourds,tau:.63,impactSize:1.15,kick:1.15},
  M04:{...gourds,tau:.52,width:1.25,glow:1.25,kick:1.15},
  M13:{...gourds,tau:.75,impactSize:1.25,kick:1.20},
  M05:{tau:.55,width:1.30,glow:1.35,size:1.25,alpha:1.20,kick:1.20},
  M03:{...waves,tau:.52},M11:{...waves,tau:.55,width:1.25,alpha:1.30,glow:1.30},
  M12:{...waves,tau:.48,alpha:1.20},M14:{...waves,alpha:1.30},M15:{...waves,tau:.52,width:1.25,alpha:1.30},
  M07:stakes,M10:{...stakes,size:1.20},M08:{...stakes,width:1.25},M09:stakes,
  M99:{...stakes,tau:.50,width:1.30,alpha:1.25},

  S03:cut,S05:{...cut,alpha:1.20,glow:1.30},S07:{...cut,width:1.25,glow:1.30},
  S08:{...cut,width:1.25,size:1.25,alpha:1.30},S02:{...cut,glow:1.30},
  S01:{...blades,tau:.47,width:1.20,size:1.20,kick:1.20},
  S06:{...blades,tau:.50,alpha:1.30,kick:1.20},
  S04:{...blades,tau:.55,size:1.25,kick:1.20},
  S15:{...blades,tau:.49,size:1.20,kick:1.20},
  S13:{...blades,tau:.48,width:1.30,kick:1.20},
  S09:{...blades,width:1.30,glow:1.25,alpha:1.20},
  S10:{...blades,alpha:1.30},S11:{...blades,tau:.45,alpha:1.30},
  S14:{...blades,width:1.35,alpha:1.20},S12:{...blades,tau:.43},

  O02:{...souls,tau:2,width:1.30,alpha:1.25},
  O03:{...souls,tau:2,childTau:1.85,width:1.20},
  O04:{...souls,tau:1.95,size:1.25,alpha:1.25},
  O05:{...souls,width:1.30,alpha:1.25},
  O16:{...souls,tau:2,width:1.20},
  O06:charms,O07:charms,O08:{...charms,tau:.52,size:1.25},O09:{...charms,tau:.52,width:1.25},
  O10:{...charms,size:1.25},O11:summon,O12:{...summon,tau:2,size:1.20,alpha:1.25},O13:summon,
  O15:{...summon,alpha:1.25},O14:summon
});

// Each entry describes an actual receipt. Always-on values have no emitter.
export const passiveGrowth=Object.freeze({
  AP01:{width:1.20,alpha:1.25},AP02:{size:1.20,glow:1.25},AP03:{size:1.20,alpha:1.25},
  AP04:{glow:1.20},AP05:{width:1.25,alpha:1.20},
  MP01:{alpha:1.25},MP02:null,MP03:{size:1.22,alpha:1.26},MP04:{width:1.24,alpha:1.25},
  MP05:{size:1.25,alpha:1.30},SP01:{width:1.18},SP02:null,SP03:{width:1.20,alpha:1.25},
  SP04:{size:1.20,alpha:1.28},SP05:{size:1.24,alpha:1.28},
  OP01:{size:1.20,alpha:1.25},OP02:{alpha:1.25},OP03:{width:1.22,alpha:1.25},
  OP04:{size:1.20,alpha:1.27},OP05:{size:1.25,alpha:1.30}
});

export const vfxRank=value=>Number.isFinite(value)?Math.min(8,Math.max(1,Math.floor(value))):1;
const flat=Object.freeze({rank:1,width:1,alpha:1,size:1,impactSize:1,glow:1,kick:1});
const fields=['width','alpha','size','impactSize','glow','kick'];
const ranks=new Map();
const localePalettes={gwirim:{tint:0xa283c5,edge:0xc8b6e1},mumyeong:{tint:0x9f91a8,edge:0xd0c6d4}};
const neutral=v=>Number.isFinite(v)?Math.min(1.45,Math.max(1,v)):1;

export function vfxProfile(skill,{rank=1,enabled=true,environment,gear,mastery}={}){
  const end=activeGrowth[skill]??passiveGrowth[skill];
  const level=enabled&&end&&!basics.has(skill)?vfxRank(rank):1;
  let result=flat;
  if(level>1){
    const key=skill+':'+level;
    if(!ranks.has(key)){
      const q=(level-1)/7, profile={...flat,rank:level,tau:end.tau,childTau:end.childTau};
      for(const field of fields)profile[field]=1+((end[field]??end[field==='impactSize'?'size':'']??1)-1)*q;
      ranks.set(key,Object.freeze(profile));
    }
    result=ranks.get(key);
  }
  // Stable map metadata selects an occult palette. Optional decorations are
  // supplied by the confirmed receipt, independently of the rank curve.
  const palette=skill?.startsWith('O')&&Object.hasOwn(localePalettes,environment)?localePalettes[environment]:null;
  const equipment=gear?.fired?gear:null;
  const signature=mastery?.fired?mastery:null;
  if(!enabled||!palette&&!equipment&&!signature)return result;
  return {...result,palette:palette??equipment?.palette,accent:signature?.accent??equipment?.accent,
    width:Math.min(1.65,result.width*neutral(signature?.width)),
    glow:Math.min(1.65,result.glow*neutral(signature?.glow))};
}

export function passiveVfxProfile(id,rank,enabled=true){
  return rank>0&&Object.hasOwn(passiveGrowth,id)?vfxProfile(id,{rank,enabled}):null;
}
