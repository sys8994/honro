import {pineTrunkRange,supportsPineTrunk,vegetationProfile,vegetationRandom,vegetationVariation} from '../src/cte/vegetation.mjs';

export const vegetationLabels={bend:'줄기 굽힘',spread:'가지 폭',crown:'수관 폭',tint:'색조',form:'형상'};
export const vegetationDefaults={auto:true,scaleMin:.8,scaleMax:1.25,yaw:true,tint:true,strength:.3,slopeAdapt:true};
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const range=(a,b,min,max)=>[clamp(Math.min(a,b),min,max),clamp(Math.max(a,b),min,max)];
const interpolate=([min,max],t)=>min+(max-min)*t;
const precise=n=>Number(n.toFixed(5));

export const freshVegetationSeed=()=>crypto.getRandomValues(new Uint32Array(1))[0];
export const nextVegetationSeed=seed=>Math.floor(vegetationRandom(seed,'editor-next')*0x100000000);

export function vegetationCandidate(asset,seed,settings,{scale,rotation}) {
  const profile=vegetationProfile(asset);
  const extension=Number.isFinite(settings?.trunkExtension)?clamp(settings.trunkExtension,0,pineTrunkRange.maxExtension):0;
  const trunk=supportsPineTrunk(asset)&&extension?{trunkExtension:extension}:{};
  if(!profile)return {scale,rotation,...trunk};
  const {auto,scaleMin,scaleMax,yaw,tint,strength,slopeAdapt,limits={}}={...vegetationDefaults,...settings};
  if(!auto)return {scale,rotation,slopeAdapt,...trunk};
  const parameters={};
  for(const key of profile.parameters){
    const {min=-1,max=1}=limits[key]??{};
    parameters[key]=key==='tint'&&!tint?0:precise(interpolate(range(min,max,-1,1),vegetationRandom(seed,key)));
  }
  return {scale:precise(interpolate(range(scaleMin,scaleMax,.55,1.6),vegetationRandom(seed,'scale'))),
    rotation:yaw?precise((rotation+2*Math.PI*vegetationRandom(seed,'yaw'))%(2*Math.PI)):rotation,
    slopeAdapt,...trunk,variation:vegetationVariation(asset,seed,clamp(strength,0,1),parameters)};
}

export function updateVegetationRows(rows,values,seedFor=freshVegetationSeed) {
  const edited=new Map(),reroll=values.has('vegReroll');
  const seed=values.get('vegSeed'),strength=values.get('vegStrength');
  const adaptation=values.get('slopeAdapt');
  const extension=values.get('trunkExtension');
  for(const row of rows){
    const profile=vegetationProfile(row.asset);
    let next=row;
    if(supportsPineTrunk(row.asset)&&extension!==null&&extension!==''&&Number(extension)!==(row.trunkExtension??0)){
      const value=clamp(Number(extension),0,pineTrunkRange.maxExtension);
      if(Number.isFinite(value)){
        const {trunkExtension,...base}=row;
        next=value?{...base,trunkExtension:value}:base;
        edited.set(row.id,next);
      }
    }
    if(!profile)continue;
    if(adaptation&&adaptation!=='keep')next={...next,slopeAdapt:adaptation==='on'};
    const previous=row.variation;
    const parameters=Object.fromEntries(profile.parameters.filter(key=>{
      const value=values.get(`veg-${key}`);
      return value!==null&&value!==''&&(rows.length!==1||Number(value)!==previous?.parameters?.[key]);
    })
      .map(key=>[key,Number(values.get(`veg-${key}`))]));
    const seedChanged=seed!==null&&seed!==''&&Number(seed)!==previous?.seed;
    const strengthChanged=strength!==null&&strength!==''&&Number(strength)!==previous?.strength;
    if(reroll||seedChanged||strengthChanged||Object.keys(parameters).length){
      const nextSeed=reroll?seedFor():seedChanged?Number(seed):previous?.seed??seedFor();
      const sameSeed=nextSeed===previous?.seed&&!reroll;
      const variation=vegetationVariation(row.asset,nextSeed,strength!==null&&strength!==''?Number(strength):previous?.strength??vegetationDefaults.strength,
        {...(sameSeed?previous.parameters:null),...parameters});
      next={...next,variation:{...previous,...variation,parameters:{...previous?.parameters,...variation.parameters}}};
    }
    if(next!==row)edited.set(row.id,next);
  }
  return edited;
}
