import {actorIdentity,ordinaryAirborneActor} from './actor-geometry.mjs';

export const HPX_REVISION=1;
export const HPX_GRAVITY=9.81;
export const HPX_STEP=1/30;
// Effective quadratic drag of an unbraced, tumbling body (kg/m³).
export const HPX_TUMBLE_DRAG=20;
export const HPX_CONTACT_GRIP=1.30;
export const HPX_MOTOR_RESPONSE=.10/Math.log(20);
export const HPX_MOTOR_ACCELERATION=8;
export const HPX_MOTOR_TRACTION=6;

export const hpxMaterials=Object.freeze({
  grass:[.55,.40],path:[.70,.50],dirt:[.75,.55],rock:[1,.72],stone:[.85,.60],
  wood:[.65,.45],wetRock:[.38,.28],wetWood:[.40,.30],mud:[.45,.32],ice:[.15,.10],
  metal:[.60,.42],crystal:[.45,.32],
});

const materialAlias={ground:'path',valley:'dirt',bank:'rock',riverbed:'mud',cliff:'rock',
  caveDeckStone:'stone',caveTrimStone:'stone',caveDeckTimber:'wood',caveTrimTimber:'wood',
  cteDeck:'wood',bridge:'wood',deck:'wood',bridgeSupport:'wood',roof:'wood',prop:'wood',
  pathEdge:'path',ramp:'stone',stairs:'stone',riser:'stone',support:'stone',
  barrel:'wood',device:'metal'};

export function frictionAt(contact,grip=1) {
  const key=contact.material??contact.kind;
  const entry=hpxMaterials[key]??hpxMaterials[materialAlias[key]];
  if(!entry)throw Error(`Missing HPX material: ${key}`);
  const stat=Math.max(.05,Math.min(1.6,entry[0]*grip));
  return [stat,Math.min(stat,1.2,Math.max(.035,entry[1]*grip))];
}

const profiles={
  seolo:[72,1,1.15,7,1],damheo:[75,.95,1,6,1],hwigyeom:[92,1.30,1.30,8,.90],sodan:[58,.90,1.05,6.5,1],
  human:[78,1,1,6,1],possessed:[80,1,.95,6,1],possessedGuard:[110,1.15,.8,6,.95],
  gateMaster:[150,1.2,.8,6,.90],archerMaster:[95,1.1,1,6,.95],archiveFiend:[80,.95,.8,5.5,1],kilnFiend:[130,1.15,.65,5.5,.95],
  hound:[50,1.15,1.10,9,1],boar:[155,1.10,.55,7,.95],stag:[135,1.15,1.15,8,1],
  ghost:[48,.85,.65,5,1],shade:[60,.80,.65,5,1],mourner:[115,1.10,.70,5.5,.95],warden:[300,1.20,.25,4,.90],
  ferry_warden:[1800,1.35,0,3,.85],pier_warden:[2200,1.40,0,3,.85],
  bat:[20,.8,0,5,1,5,40],crow:[30,.9,0,5,1,4,40],lantern:[40,.85,0,4,1,3,30],
  empty_bier:[180,.8,0,4,1],funeral_bier:[120,.85,0,3,1],porter:[85,1.05,.75,5,1],woodcutter:[75,1.05,.75,5,1],
  medium:[60,.9,.65,4,1],villager:[65,.9,.65,4,1],litter:[100,.85,0,3,1],
  fixed:[Infinity,1,0,0,1],minecart:[240,.62,0,4,.95],waterwheel:[900,.52,0,2.6,.9],stoneLantern:[620,1.05,.2,3,.95],picks:[82,1.05,.75,5.5,1],
  sealGuard:[135,1.25,.6,5.5,.92],sealArcher:[88,1.05,.85,6,1],ledgerGhost:[42,.85,.7,5,1],drowned:[92,1.0,.6,5,1],taerok:[190,1.35,.6,5.5,.9],
  mudCrab:[165,1.20,.35,6,.92],seaLamp:[34,.80,0,4,1,3.2,30],netGhost:[1500,1.35,0,2.6,.9],lampKeeper:[260,1.30,.05,4,.9],
  resonance:[55,.85,.4,4,1],keeper:[78,1.10,.8,5,1],leaper:[100,1.15,1.25,7,.95],bomber:[85,1,.85,6,1],
  geuseundae:[100,1.05,.9,7,1],dokkaebibul:[40,.85,0,4,1,3.5,30],eoduksini:[85,1,.6,5,.95],
  sonmalmyeong:[60,.9,.6,5,1],gaekgwi:[55,.9,.7,6,1],dueoksini:[380,1.25,.45,4.5,.9],yagwanggwi:[65,1,1,7,1],
  mulgwishin:[120,.95,.6,5,1],geuseunsae:[100,1,.8,6,1],muyeo:[60,.9,.8,5,1],vanguard:[180,1.25,.65,6,.9],
  marksman:[95,1.05,.85,6,1],device:[280,1.1,0,4,.9],pursuer:[180,1.2,1,7,.95],
};

const summonProfiles={
  stalker:[50,.9,.8,6,1],lantern:[35,.85,0,4,1,3.5,30],charger:[100,1.15,.8,7,1],
  host:[180,1.2,.4,5,.95],warden:[95,1.05,.6,5,1],eater:[220,1.15,0,4,.95],
  echo:[40,.85,0,4,1,3,30],earthbound:profiles.fixed,
};

const aliases={
  possessedArcher:'possessed',archer:'human',mage:'human',knight:'human',occultist:'human',
  bow:'human',crossbow:'human',slinger:'human',fire:'human',frost:'human',storm:'human',ice:'human',
  healer:'human',ward:'human',guard:'possessedGuard',beast:'hound',
  baeksan:'porter',bokman:'porter',ropeguard:'porter',yeonsil:'medium',chunrye:'medium',village_healer:'medium',
  villager_woman:'villager',village_woman:'villager',civilian:'villager',resident:'villager',ally:'human',
  binding:'fixed',refuge_gate:'fixed',ruin_gate:'fixed',gate:'fixed',
  ballista:'fixed',
};

const named={
  'p-archer':'seolo','p-mage':'damheo','p-knight':'hwigyeom','p-occultist':'sodan',
  'midboss-stage3':'ferry_warden','midboss-stage6':'pier_warden','cliff-cleat':'fixed',
  'npc-woodcutter':'woodcutter','npc-hwigyeom':'hwigyeom','npc-damheo':'damheo','npc-sodan':'sodan',
  'ally-baeksan':'porter','ally-bokman':'porter','ally-ropeguard':'porter',
  'npc-yeonsil':'medium','npc-chunrye':'medium','resident-1':'villager','resident-2':'villager','resident-3':'villager',
};

const structures=new Set(['fixed','binding','refuge_gate','ruin_gate','gate','ballista']);
export function fixedMovementObstacle(u,stage,identity) {
  if(u.dead||u.summoned||u.eaterCapturedBy||u.honroVisualOnly)return false;
  const {physicalProfile}=identity??actorIdentity(u,stage);
  return u.honroObjectiveTarget||structures.has(physicalProfile)||physicalProfile==='device'&&u.fixed;
}

export function actorPhysicalProfile(u,{flying=false,grip=1,jump=1,stage,identity=actorIdentity(u,stage)}={}) {
  const known=key=>profiles[aliases[key]??key];
  const bier=(u.honroVariant??u.honroType)==='bier';
  const key=identity.physicalProfile;
  const base=u.summonKind?summonProfiles[u.summonKind]:known(key);
  if(!base)throw Error(`Missing HPX actor profile: ${u.id} (${key})`);
  const special=identity.hero||u.honroObjectiveTarget||bier||stage===8&&u.id==='boss'||u.id==='objective'||named[u.id];
  const [baseMass,baseGrip,height,accel,damageScale,omega=3.5,flightAccel=30]=base;
  const size=(u.tvCteActorScale??1)*(u.summonKind==='eater'?1+.14*Math.min(5,u.summonGrowthHits??0):
    u.honroMonsterScale?.base?u.h/u.honroMonsterScale.base.h:u.honroMonsterVariant==='giant'?1.5:1);
  const mass=baseMass*(special?1:Math.min(4,Math.max(.7,size))**2.2)*(ordinaryAirborneActor(u,stage,identity)?1.30:1);
  return {mass,invMass:1/mass,grip:baseGrip*HPX_CONTACT_GRIP*grip*(u.honroMonsterVariant==='captain'?1.1:1),
    height:height*jump,accel:accel*baseMass/mass||0,damageScale,
    flight:flying&&Number.isFinite(mass)?{omega,accel:flightAccel}:null};
}
