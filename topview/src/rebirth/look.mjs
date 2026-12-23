import {THREE} from '../../characters/world-api.mjs';

// Scene-linear light for one evening: the last sun over the yard, then the
// blue hour on the mountain with embers left along the western ridge.
const c=(r,g,b)=>[r,g,b];
const polar=(azimuth,altitude)=>{const a=azimuth*Math.PI/180,h=altitude*Math.PI/180;return [Math.cos(a)*Math.cos(h),Math.sin(h),Math.sin(a)*Math.cos(h)];};
export const dusk={
  // key light
  sun:c(1,.60,.32),strength:7.2,direction:polar(-158,15.5),shadow:1,
  sky:c(.42,.44,.62),ground:c(.30,.22,.16),fill:2.15,environment:2.8,
  // sky dome
  zenith:c(.060,.095,.235),middle:c(.235,.215,.330),rim:c(.56,.37,.36),glow:c(1.05,.46,.17),ember:c(1.5,.42,.08),
  cloudLit:c(1.75,.86,.52),cloudShade:c(.225,.185,.270),sunDisk:c(38,17,6),skySun:polar(-158,8.5),
  cloudShape:[.47,.86,.42],starlight:0,
  earth:c(.075,.052,.034),woods:c(.075,.070,.066),
  // air
  fogColor:c(.310,.262,.318),fogGlow:c(.74,.42,.26),fogShape:[.0056,.11,-3,.0009],fogPhase:[.74,.72,2.5],
  shaft:c(.36,.185,.08),
  ridgeAlbedo:c(.050,.058,.040),ridgeSun:c(5.2,2.7,1.2),ridgeSky:c(.42,.42,.60),ridgeHaze:[.00030,.72,.72,0],
  // film
  exposure:1.33,saturation:1.10,contrast:1.16,vignette:.42,bloom:.10,
  shadowsTint:c(.004,.000,.012),lightsTint:c(.012,.004,-.010),aoTint:c(.52,.40,.40),outline:c(.55,.42,.34),
};
export const nightfall={
  ...dusk,
  sun:c(.60,.76,1),strength:7.2,direction:polar(-152,31),
  sky:c(.29,.41,.68),ground:c(.16,.15,.16),fill:4.6,environment:3.2,
  zenith:c(.022,.044,.135),middle:c(.062,.105,.215),rim:c(.165,.175,.300),glow:c(.30,.13,.10),ember:c(.80,.21,.05),
  cloudLit:c(.30,.20,.27),cloudShade:c(.050,.070,.140),sunDisk:c(0,0,0),skySun:polar(-158,2.5),
  cloudShape:[.45,.84,.34],starlight:.85,
  earth:c(.026,.030,.036),woods:c(.026,.034,.046),
  fogColor:c(.058,.092,.160),fogGlow:c(.36,.22,.22),fogShape:[.0165,.20,-1.5,.0023],fogPhase:[.62,.55,9],
  shaft:c(.105,.140,.220),
  ridgeAlbedo:c(.050,.060,.055),ridgeSun:c(.9,.52,.52),ridgeSky:c(.16,.21,.36),ridgeHaze:[.00034,.70,.80,0],
  exposure:1.75,saturation:1.16,contrast:1.17,vignette:.38,bloom:.12,
  shadowsTint:c(-.004,.002,.010),lightsTint:c(.006,.002,-.002),aoTint:c(.36,.38,.52),outline:c(2.2,2.6,3.0),
};
const colors=['zenith','middle','rim','glow','ember','cloudLit','cloudShade','sunDisk','ridgeAlbedo','ridgeSun','ridgeSky'];

// Linear lighting endpoints. The authored story clock chooses the phase.
// Static daylight needs only one filtered sky, regardless of map size.
const daylight={
  ...dusk,
  sun:c(1,.91,.74),strength:6.5,direction:polar(-43,49),shadow:.91,
  sky:c(.46,.64,.75),ground:c(.31,.30,.21),fill:2.45,environment:2.35,
  zenith:c(.068,.19,.37),middle:c(.25,.42,.56),rim:c(.58,.68,.68),glow:c(.87,.84,.69),ember:c(1,.87,.66),
  cloudLit:c(1.6,1.49,1.32),cloudShade:c(.30,.38,.42),sunDisk:c(34,30,23),skySun:polar(-43,49),
  cloudShape:[.52,.67,.26],earth:c(.095,.082,.061),woods:c(.057,.081,.052),
  fogColor:c(.28,.42,.45),fogGlow:c(.64,.65,.52),fogShape:[.005,.12,0,.00088],fogPhase:[.61,.31,5],
  shaft:c(.23,.24,.18),ridgeSun:c(3.3,3,2.45),ridgeSky:c(.43,.58,.72),
  exposure:1.07,saturation:1.08,contrast:1.15,vignette:.29,bloom:.072,
  shadowsTint:c(-.005,.003,.008),lightsTint:c(.006,.004,-.008),aoTint:c(.46,.49,.50),outline:c(.66,.74,.72),
};
const moonlight={
  ...nightfall,sun:c(.49,.71,.98),direction:polar(-121,42),strength:5.3,
  sky:c(.23,.38,.51),ground:c(.13,.17,.16),fill:4.3,environment:2.9,
  zenith:c(.012,.032,.082),middle:c(.042,.090,.136),rim:c(.129,.203,.238),glow:c(.25,.23,.21),
  cloudLit:c(.22,.26,.31),cloudShade:c(.042,.068,.093),fogColor:c(.046,.090,.115),fogGlow:c(.27,.34,.36),
  fogShape:[.018,.185,0,.0021],fogPhase:[.60,.46,7],shaft:c(.082,.118,.142),exposure:1.86,
  outline:c(1.4,2.1,2.4),shadowsTint:c(-.006,.002,.007),
};
const dawn={...dusk,sun:c(1,.57,.33),direction:polar(22,19),skySun:polar(22,6),
  strength:5.6,sky:c(.43,.38,.56),fill:3.2,exposure:1.46,fogColor:c(.26,.195,.24),fogShape:[.013,.15,0,.0016]};
// Funeral lamps against a violet horizon, cool spray under morning sun,
// and the low, warmer western light of the open practice valley.
const evening={...moonlight,sun:c(.84,.75,.85),strength:4.7,direction:polar(-132,26),
  middle:c(.089,.091,.16),rim:c(.27,.18,.16),glow:c(.52,.23,.13),skySun:polar(-132,1),
  cloudLit:c(.38,.27,.25),cloudShade:c(.075,.073,.12),starlight:.32,
  fogColor:c(.084,.092,.135),fogGlow:c(.46,.28,.21),fogShape:[.018,.146,0,.0023],
  ridgeSun:c(1.24,.68,.61),ridgeSky:c(.23,.23,.32),shaft:c(.16,.114,.106),
  shadowsTint:c(-.005,.001,.009),lightsTint:c(.017,.004,-.009),exposure:1.74};
const morning={...daylight,direction:polar(48,32),skySun:polar(48,32),
  sun:c(1,.86,.63),strength:7.1,sky:c(.40,.65,.76),ground:c(.22,.31,.24),
  fogColor:c(.213,.386,.425),fogGlow:c(.75,.72,.54),fogShape:[.006,.16,0,.00086],
  shaft:c(.295,.28,.203),ridgeSky:c(.36,.59,.67),shadowsTint:c(-.006,.006,.009)};
const afternoon={...daylight,sun:c(1,.79,.56),direction:polar(-54,31),skySun:polar(-54,31),
  rim:c(.72,.57,.43),cloudLit:c(1.8,1.42,1.19),fogColor:c(.30,.36,.42),fogShape:[.0048,.135,0,.00078],
  sky:c(.48,.60,.74),earth:c(.115,.083,.056),strength:7,contrast:1.19,exposure:1.14};
const palettes={inn:[dusk,nightfall],evening:[evening],morning:[morning],day:[afternoon],vigil:[moonlight,dawn]};
export function createLook(profile='inn'){
  const [dusk,nightfall=dusk]=palettes[profile];
  function phase(arrival,minutes){
    if(profile==='inn')return arrival;
    if(profile!=='vigil'||minutes==null)return 0;
    return THREE.MathUtils.smoothstep((minutes+1440)%1440,267,345)*Number((minutes+1440)%1440<720);
  }
  const v3=(...a)=>({value:new THREE.Vector3(...a)}),color=()=>({value:new THREE.Color()});
  const sky=Object.fromEntries(colors.map(k=>[k,color()]));
  Object.assign(sky,{skySun:v3(0,1,0),cloudShape:{value:new THREE.Vector4()},starlight:{value:0},cloudMap:{value:null},ridgeHaze:{value:new THREE.Vector4()}});
  const fog={fogColor:color(),fogGlow:color(),fogSun:color(),sunDir:v3(0,1,0),fogShape:{value:new THREE.Vector4()},fogPhase:v3()};
  const mix=(k,t)=>{const a=dusk[k],b=nightfall[k];return Array.isArray(a)?a.map((v,i)=>v+(b[i]-v)*t):a+(b-a)*t;};
  // Directions travel over the sphere; colours cross in log space so neither
  // end of the walk goes grey in the middle.
  const direction=(k,t)=>new THREE.Vector3(...dusk[k]).lerp(new THREE.Vector3(...nightfall[k]),t).normalize();
  const light=(k,t)=>dusk[k].map((v,i)=>{const w=nightfall[k][i];return v>0&&w>0?Math.exp(Math.log(v)+(Math.log(w)-Math.log(v))*t):v+(w-v)*t;});
  function apply(t){
    for(const k of colors)sky[k].value.setRGB(...light(k,t));
    sky.skySun.value.copy(direction('skySun',t));
    const drift=sky.cloudShape.value.z;
    const [cover,density,high]=mix('cloudShape',t);sky.cloudShape.value.set(cover,density,drift,high);
    sky.starlight.value=mix('starlight',t);
    sky.ridgeHaze.value.fromArray(mix('ridgeHaze',t));
    fog.fogColor.value.setRGB(...light('fogColor',t));fog.fogGlow.value.setRGB(...light('fogGlow',t));
    fog.fogShape.value.fromArray(mix('fogShape',t));fog.fogPhase.value.fromArray(mix('fogPhase',t));
    fog.sunDir.value.copy(direction('direction',t));
  }
  apply(0);
  return {sky,fog,apply,mix,light,direction,dusk,nightfall,phase,fixed:dusk===nightfall};
}
