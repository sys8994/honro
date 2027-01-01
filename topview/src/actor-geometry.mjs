import {actorGeometryMetadata} from './actor-geometry-data.mjs';

// Model identity belongs to the authored actor, independently of its current
// allegiance. The existing model manifest owns the foot-relative geometry.
const heroes={archer:'seolo',mage:'damheo',knight:'hwigyeom',occultist:'sodan'};
const namedModels={
  'p-archer':'seolo','p-mage':'damheo','p-knight':'hwigyeom','p-occultist':'sodan',
  'npc-woodcutter':'woodcutter','ally-bokman':'woodcutter','ally-baeksan':'baeksan',
  'npc-yeonsil':'yeonsil','npc-damheo':'damheo','npc-hwigyeom':'hwigyeom','npc-sodan':'sodan',
  'npc-chunrye':'village_healer','resident-1':'woodcutter','resident-2':'village_woman',
  'resident-3':'woodcutter','ally-ropeguard':'hwigyeom',
  'midboss-stage3':'ferry_warden','midboss-stage6':'pier_warden',ledger:'binding',
  'npc-resident-11':'npc_resident11','npc-seokgong':'npc_seokgong','npc-gilchan':'npc_gilchan',
  'npc-okbun':'npc_okbun','npc-mansu':'npc_mansu','npc-child':'npc_child','npc-nosung':'npc_nosung',
  'npc-jeja':'npc_jeja','npc-yuheon':'npc_yuheon','act2-keeper':'npc_yuheon','npc-ungaek':'npc_ungaek',
  'npc-trapped-a':'npc_cave_woman','npc-trapped-b':'npc_cave_man','npc-trapped-c':'npc_cave_elder',
  'npc-gwakjin':'npc_gwakjin','npc-boatman':'npc_boatman','npc-taerok':'taerok','npc-hometown':'npc_townswoman','npc-dosik':'npc_townsman',
  'npc-sook':'npc_townswoman','npc-aunt':'npc_townswoman','npc-man':'npc_porter','npc-old':'npc_cave_elder',slipper:'possessed',
  'soul-brother':'woodcutter','soul-sister':'npc_cave_woman','soul-father':'npc_cave_man',
};
// The nameless people of the caves. Their number picks the body, so a row of
// them is never three of the same: 1 a woman, 2 a man, 3 an elder, and round again.
const caveResidents=['npc_cave_elder','npc_cave_woman','npc_cave_man'];
// The walled town's people go by what they are: soldier-1, porter-2, townsman-3, townswoman-4.
const townsfolk={soldier:'npc_soldier',porter:'npc_porter',townsman:'npc_townsman',townswoman:'npc_townswoman',towngirl:'npc_child_shod',townelder:'npc_cave_elder',haulcart:'haul_cart'};
function caveResident(id){
  const town=/^(soldier|porter|townsman|townswoman|towngirl|townelder|haulcart)-/.exec(id??'')?.[1];
  if(town)return townsfolk[town];
  const number=/^cave-resident-(?:.*?)(\d+)$/.exec(id??'')?.[1];
  if(number)return caveResidents[number%3];
  return id?.startsWith('cave-resident-')?caveResidents[[...id].reduce((n,c)=>n+c.charCodeAt(0),0)%3]:null;
}
const aliases={
  human:'possessed',possessedArcher:'possessed',villager:'village_woman',
  villager_woman:'village_woman',civilian:'field_stretcher',gate:'refuge_gate',bier:'empty_bier',
  ally:'woodcutter',porter:'baeksan',medium:'medium',resident:'village_woman',refugee:'village_woman',beast:'hound',
};
const aliasProfiles={possessedArcher:'possessed',villager:'villager',villager_woman:'villager',
  civilian:'villager',gate:'fixed',bier:'empty_bier',ally:'human',porter:'porter',resident:'villager',refugee:'villager'};
const profileModels={
  human:'possessed',possessedGuard:'possessed',gateMaster:'warden',archerMaster:'possessed',
  archiveFiend:'shade',kilnFiend:'mourner',
  keeper:'npc_yuheon',leaper:'possessed',bomber:'possessed',geuseundae:'ghost',
  sealGuard:'seal_guard',sealArcher:'seal_archer',ledgerGhost:'paper_shade',drowned:'drowned',
  dokkaebibul:'lantern',eoduksini:'ghost',sonmalmyeong:'ghost',gaekgwi:'ghost',dueoksini:'ghost',
  yagwanggwi:'ghost',mulgwishin:'ghost',geuseunsae:'ghost',muyeo:'medium',vanguard:'warden',
  marksman:'possessed',device:'binding',pursuer:'possessed',
};
const roleProfiles={
  archer:'human',mage:'human',knight:'human',occultist:'human',bow:'human',crossbow:'human',
  slinger:'human',fire:'human',frost:'human',storm:'human',ice:'human',healer:'human',ward:'human',
  guard:'possessedGuard',beast:'hound',ritualist:'medium',daoist:'damheo',scout:'human',
};
const airborneProfiles=new Set(['bat','crow','lantern','dokkaebibul']);
const descriptions=new Map();

function descriptor(model,profile){
  const geometry=actorGeometryMetadata[model];
  if(!geometry)throw Error(`Missing authored actor geometry: ${model}`);
  const physicalProfile=profile??geometry.profile;
  let variants=descriptions.get(model);
  if(!variants)descriptions.set(model,variants=new Map());
  let entry=variants.get(physicalProfile);
  if(!entry){
    entry=Object.freeze({model,physicalProfile,hero:!!geometry.hero,
      airborneOrdinary:airborneProfiles.has(physicalProfile),geometry});
    variants.set(physicalProfile,entry);
  }
  return entry;
}

function byKey(key){
  if(!key)return null;
  if(profileModels[key])return descriptor(profileModels[key],key);
  const model=aliases[key]??key;
  return actorGeometryMetadata[model]?descriptor(model,aliasProfiles[key]):null;
}

export function partyIdentity(unit){
  if(unit.partyKind)return unit.partyKind;
  if(unit.summoned||unit.enthrall||unit.honroMonsterSpecies||unit.honroVariant||unit.honroType)return null;
  if(unit.id?.startsWith('p-')&&namedModels[unit.id])return namedModels[unit.id];
  // Reserved legacy party slots predate the factory's explicit identity tag.
  return /^p[0-3]$/.test(unit.id)?heroes[unit.cls]??null:null;
}

/** 부름을 받은 혼의 판정 몸. 갈무리령은 맞지 않는 주머니라 작은 혼의 몸을 빌린다. */
const summonBodies={gleaner:'echo',sew:'earthbound'};
export function actorIdentity(unit,stage){
  const required=key=>{
    const result=byKey(key);
    if(!result)throw Error(`Missing HPX actor profile: ${unit.id} (${key})`);
    return result;
  };
  if(unit.tvCteActorModel)return required(unit.tvCteActorModel);
  const party=partyIdentity(unit);
  if(party)return descriptor(party);
  if(unit.honroObjectiveTarget)return descriptor('binding');
  const named=namedModels[unit.id]??caveResident(unit.id);
  if(named)return descriptor(named);
  // These are authored campaign objects, rather than allegiance aliases.
  if(stage===5&&unit.id==='cliff-cleat')return descriptor('binding_wood');
  if(stage===8&&unit.id?.startsWith('bier-knot-'))return descriptor('binding_post');
  if(stage===8&&unit.id==='boss')return descriptor('empty_bier');
  if(stage===10&&unit.id==='sodan-binding')return descriptor('binding_wood');
  if(stage===10&&unit.id==='boss')return descriptor('sodan');
  if(unit.id==='objective'){
    const model={2:'funeral_bier',4:'refuge_gate',6:'field_stretcher'}[stage]??'field_stretcher';
    return descriptor(model);
  }
  if(unit.summonKind)return required('summon_'+(summonBodies[unit.summonKind]??unit.summonKind));
  const species=unit.honroMonsterSpecies??unit.honroVariant??unit.honroType;
  if(species)return required(species);
  const role=roleProfiles[unit.allyRole??unit.role]??unit.allyRole??unit.role;
  return byKey(role)??descriptor('possessed','human');
}

export function ordinaryAirborneActor(unit,stage,identity=actorIdentity(unit,stage)){
  return identity.airborneOrdinary&&!unit.summoned&&!unit.summonKind&&
    !unit.boss&&!unit.honroMidboss&&!unit.honroFinalBoss&&!unit.honroAct2Boss;
}

export function actorGeometry(unit,stage){return actorIdentity(unit,stage).geometry;}

export function actorBaseScale(unit){
  const swell=unit.honroMonsterWindup?.expanded&&unit.honroMonsterPattern==='geuseundae'?1.45:1;
  const variant=unit.honroMonsterScale?.base?.h?unit.h/unit.honroMonsterScale.base.h:
    unit.honroMonsterVariant==='giant'?1.5:1;
  const growth=unit.summonKind==='echo'||unit.summonKind==='gleaner'?.4:unit.summonKind==='eater'?1+.14*Math.min(5,unit.summonGrowthHits??0):mergedActorScale(unit);
  return (unit.tvCteActorScale??1)*variant*growth*swell;
}

export function actorVisualScale(unit,stage,identity){
  return actorBaseScale(unit)*(ordinaryAirborneActor(unit,stage,identity)?.8:1);
}

export const deathTurnSeconds=.34;
export function corpseHeading(unit,time){
  const pose=unit.dead&&unit.hpx?.deathPose;
  if(!pose?.heading)return unit.tvHeading??{x:unit.facing===-1?-1:1,y:0};
  if(!pose.facing||!Number.isFinite(time))return pose.heading;
  // The first landing of a killed flyer owns the turn. An unrelated
  // collision or a later corpse landing must never restart it.
  const start=pose.onGround?pose.at:pose.landedAt;
  if(!Number.isFinite(start))return pose.facing;
  const phase=Math.max(0,Math.min(1,(time-start)/deathTurnSeconds));
  if(phase===1)return pose.heading;
  const from=Math.atan2(pose.facing.x,pose.facing.y),to=Math.atan2(pose.heading.x,pose.heading.y);
  const arc=Math.atan2(Math.sin(to-from),Math.cos(to-from));
  const yaw=from+arc*phase*phase*(3-2*phase);
  return {x:Math.sin(yaw),y:Math.cos(yaw)};
}

export function chooseDeathPose(unit,velocity,impulse,seed='',stage){
  const before=unit.tvHeading;
  const length=before&&Math.hypot(before.x,before.y);
  const facing=length?{x:before.x/length,y:before.y/length}:{x:unit.facing===-1?-1:1,y:0};
  const geometry=actorGeometry(unit,stage);
  if(!geometry.downed)return {heading:facing,fall:{x:-facing.x,y:-facing.y},
    variant:'static',source:'asset-without-death'};
  const force=impulse?.vector??impulse;
  let direction=force&&Math.hypot(force.x,force.y)>.05?force:
    velocity&&Math.hypot(velocity.x,velocity.y)>.1?velocity:null;
  let source=force===direction?'impulse':'velocity';
  if(!direction){
    let hash=2166136261;
    for(const char of String(seed)+':'+unit.id)hash=Math.imul(hash^char.charCodeAt(0),16777619)>>>0;
    // Use the same deterministic result for all clients. Angle within a
    // sector avoids three identical layouts across groups killed in place.
    const angle=[-Math.PI/2,Math.PI/2,Math.PI][hash%3]+((hash>>>8)/0xffffff-.5)*.5;
    direction={x:facing.x*Math.cos(angle)-facing.y*Math.sin(angle),
      y:facing.x*Math.sin(angle)+facing.y*Math.cos(angle)};
    source='actor-seed';
  }
  const span=Math.hypot(direction.x,direction.y),fall={x:direction.x/span,y:direction.y/span};
  const side=facing.x*fall.y-facing.y*fall.x;
  const forward=facing.x*fall.x+facing.y*fall.y;
  const variant=Math.abs(side)>.45?(side>0?'left':'right'):forward>0?'forward':'back';
  const [axisX,axisY]=geometry.downAxis;
  const yaw=Math.atan2(fall.x,fall.y)-Math.atan2(axisX,axisY);
  // The final yaw maps the actual asset axis to the physical fall direction.
  return {heading:{x:Math.sin(yaw)||0,y:Math.cos(yaw)||0},facing,fall,variant,source};
}

export function downedActorShape(unit,position,stage,scale=actorVisualScale(unit,stage),time){
  const geometry=actorGeometry(unit,stage).downed;
  if(!geometry)return null;
  const heading=corpseHeading(unit,time),length=Math.hypot(heading.x,heading.y)||1;
  const dx=heading.x/length,dy=heading.y/length;
  const parts=geometry.parts.map(([x,y,z,radius])=>({
    x:position.x+(x*dy+y*dx)*scale,y:position.y+(-x*dx+y*dy)*scale,
    low:position.z+z*scale,high:position.z+z*scale,radius:radius*scale,footZ:position.z,
  }));
  return {x:position.x,y:position.y,footZ:position.z,
    low:Math.min(...parts.map(part=>part.low)),high:Math.max(...parts.map(part=>part.high)),
    radius:Math.max(...parts.map(part=>part.radius)),parts};
}

export function deathGroundOffset(unit,phase,stage){
  const downed=actorGeometry(unit,stage).downed;
  if(!downed)return 0;
  const samples=downed.groundOffsets;
  if(!samples)return downed.groundOffset;
  const at=Math.max(0,Math.min(1,phase))*(samples.length-1);
  const index=Math.min(samples.length-2,Math.floor(at));
  return samples[index]+(samples[index+1]-samples[index])*(at-index);
}

// [bottom, top, radius, optional half-length, optional head proxy], in meters.
export const actorEnvelopes=Object.freeze(Object.fromEntries(
  Object.entries(actorGeometryMetadata).map(([model,geometry])=>[model,geometry.envelope])));

// Authored hit affordance, independent of the movement and corpse proxies.
export const attackAllowance=Object.freeze({
  hound:[.16,.55],boar:[.17,.52],stag:[.13,.34],
  crow:[.12,.24],bat:[.13,.23],ghost:[.12,.22],
  default:[.12,.22],flying:[.26,.18,.25],groundScale:1.20,
});

// The sword cut plane, in meters above the swordsman's feet: the height the
// drawn blade travels at (Hwigyeom's Draw grip 1.0-1.1, tip ~1.45; the 1P hold
// ~1.4). The forecast fan, the cut VFX and the real hit band all use it; the
// band reaches `half` above and below the (pitched) plane.
export const swordCutPlane=Object.freeze({height:1.2,half:.55});
// Player launch height band, m above the feet (user, 2026-12-18): the guide
// is read from an eye at about 1.6-1.7 m, so every companion's shot starts a
// little below it. A tool released lower (a talisman at the waist, a summon
// from the hip, a blade wave at the chest) leaves from the band instead.
// The rush guide, a feet path, is drawn at rush above the real path.
export const launchBand=Object.freeze({min:1.3,max:1.6,rush:1.4});

export const refugeGateGeometry=Object.freeze({
  pierBottom:.40,pierTop:2.78,pierRadius:.40,pierOffsets:[-2.37,2.37],
  beamHeight:2.96,beamRadius:.30,beamOffsets:[-1.80,-1.20,-.60,0,.60,1.20,1.80],
  pickHalfWidth:3.19,pickHalfDepth:1.25,pickHeight:3.15,
});

export const bindingsGeometry=Object.freeze({bottom:.27,top:1.77,radius:.29});
export const downedGeometry=Object.freeze({radiusFactor:.68,minRadius:.13,maxRadius:.26,lengthFactor:.24,offsets:[-.27,0,1]});
// Legacy aim/effect center inside the proxy. This does not represent center of mass.
export const effectCenterHeight=.53;

export function mergedActorScale(unit){
  return unit.honroMonsterState?.merge?.length>1?1.4:1;
}
