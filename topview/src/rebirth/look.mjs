import {THREE} from '../../characters/world-api.mjs';

// Scene-linear light for one evening: the last sun over the yard, embers along
// the western ridge at the first bend, a dark wood, then the moon on the pass.
const c=(r,g,b)=>[r,g,b];
const polar=(azimuth,altitude)=>{const a=azimuth*Math.PI/180,h=altitude*Math.PI/180;return [Math.cos(a)*Math.cos(h),Math.sin(h),Math.sin(a)*Math.cos(h)];};
export const dusk={
  // key light
  sun:c(1,.60,.32),strength:7.2,direction:polar(-158,15.5),shadow:1,
  sky:c(.42,.44,.62),ground:c(.30,.22,.16),fill:1.95,environment:2.5,
  // sky dome
  zenith:c(.060,.095,.235),middle:c(.235,.215,.330),rim:c(.56,.37,.36),glow:c(1.05,.46,.17),ember:c(1.5,.42,.08),
  cloudLit:c(1.75,.86,.52),cloudShade:c(.225,.185,.270),sunDisk:c(38,17,6),skySun:polar(-158,8.5),
  cloudShape:[.47,.86,.42],starlight:0,
  earth:c(.075,.052,.034),woods:c(.075,.070,.066),
  // air
  fogColor:c(.310,.262,.318),fogGlow:c(.74,.42,.26),fogShape:[.0056,.11,-3,.0009],fogPhase:[.74,.72,2.5],
  farWood:[26,58,0,0],hollow:[-1.5,2.5,0,1.5],
  shaft:c(.36,.185,.08),
  ridgeAlbedo:c(.050,.058,.040),ridgeSun:c(5.2,2.7,1.2),ridgeSky:c(.42,.42,.60),ridgeHaze:[.00030,.72,.72,0],
  // film
  exposure:1.33,saturation:1.10,contrast:1.16,vignette:.42,bloom:.10,
  shadowsTint:c(.004,.000,.012),lightsTint:c(.012,.004,-.010),aoTint:c(.52,.40,.40),outline:c(.55,.42,.34),
};
// The sun is just gone: a burning band low in the west, violet overhead.
export const ember={
  ...dusk,
  sun:c(1,.54,.31),strength:7.6,direction:polar(-157,18),
  sky:c(.36,.42,.60),ground:c(.28,.20,.15),fill:1.95,environment:2.25,
  zenith:c(.034,.064,.185),middle:c(.135,.150,.290),rim:c(.40,.27,.33),glow:c(.86,.33,.15),ember:c(1.7,.44,.08),
  cloudLit:c(1.05,.44,.36),cloudShade:c(.105,.105,.190),sunDisk:c(0,0,0),skySun:polar(-158,3.2),
  cloudShape:[.47,.86,.40],starlight:.25,
  earth:c(.046,.040,.036),woods:c(.044,.048,.056),
  fogColor:c(.140,.155,.225),fogGlow:c(.86,.40,.20),fogShape:[.0085,.13,-2,.0011],fogPhase:[.70,.66,5],
  farWood:[26,58,.35,.03],hollow:[-.5,2.5,.010,1.5],
  shaft:c(.22,.13,.12),
  ridgeAlbedo:c(.050,.058,.045),ridgeSun:c(2.3,1.1,.72),ridgeSky:c(.26,.29,.46),ridgeHaze:[.00032,.71,.76,0],
  exposure:1.5,saturation:1.18,contrast:1.21,vignette:.40,bloom:.11,
  shadowsTint:c(.000,.001,.010),lightsTint:c(.012,.004,-.009),aoTint:c(.42,.38,.46),outline:c(1.3,1.3,1.4),
};
export const nightfall={
  ...dusk,
  sun:c(.60,.76,1),strength:7.8,direction:polar(-152,31),
  sky:c(.29,.41,.68),ground:c(.17,.17,.20),fill:2.25,environment:1.85,
  zenith:c(.022,.044,.135),middle:c(.062,.105,.215),rim:c(.165,.175,.300),glow:c(.30,.13,.10),ember:c(.80,.21,.05),
  cloudLit:c(.30,.20,.27),cloudShade:c(.050,.070,.140),sunDisk:c(0,0,0),skySun:polar(-158,1.2),
  cloudShape:[.45,.84,.34],starlight:.85,
  earth:c(.026,.030,.036),woods:c(.026,.034,.046),
  fogColor:c(.054,.092,.160),fogGlow:c(.22,.22,.31),fogShape:[.0165,.20,-1.5,.0023],fogPhase:[.62,.55,9],
  farWood:[24,56,.80,.36],hollow:[2.5,3,.034,2.5],
  shaft:c(.105,.140,.220),
  ridgeAlbedo:c(.050,.060,.055),ridgeSun:c(.9,.52,.52),ridgeSky:c(.16,.21,.36),ridgeHaze:[.00034,.70,.80,0],
  exposure:1.75,saturation:1.18,contrast:1.24,vignette:.38,bloom:.12,
  shadowsTint:c(-.004,.002,.010),lightsTint:c(.006,.002,-.002),aoTint:c(.36,.38,.52),outline:c(2.2,2.6,3.0),
};
// Above the mist on the pass: a clear sky and a high moon to the north-east.
export const summit={
  ...nightfall,
  sun:c(.66,.80,1),strength:8.6,direction:polar(-64,33),
  sky:c(.24,.38,.72),ground:c(.10,.13,.20),fill:1.9,environment:1.6,
  zenith:c(.009,.022,.082),middle:c(.026,.056,.142),rim:c(.075,.115,.225),glow:c(.05,.06,.10),ember:c(.05,.04,.05),
  cloudLit:c(.26,.34,.50),cloudShade:c(.022,.036,.082),skySun:polar(-158,.4),
  cloudShape:[.40,.80,.30],starlight:1.25,moonlight:1,
  fogColor:c(.026,.046,.092),fogGlow:c(.150,.205,.320),fogShape:[.020,.17,-4.5,.0013],fogPhase:[.62,.85,10],
  farWood:[16,50,.93,.42],hollow:[5.0,3,.050,3.0],
  shaft:c(.110,.155,.250),
  ridgeSun:c(.62,.76,1.02),ridgeSky:c(.11,.17,.33),
  exposure:1.72,saturation:1.14,contrast:1.24,vignette:.40,bloom:.13,
  shadowsTint:c(-.005,.001,.012),lightsTint:c(.000,.002,.004),outline:c(2.0,2.6,3.2),
};
const moods=[dusk,ember,nightfall,summit];
export const moodCount=moods.length;
const colors=['zenith','middle','rim','glow','ember','cloudLit','cloudShade','sunDisk','ridgeAlbedo','ridgeSun','ridgeSky'];

export function createLook(){
  const v3=(...a)=>({value:new THREE.Vector3(...a)}),color=()=>({value:new THREE.Color()});
  const sky=Object.fromEntries(colors.map(k=>[k,color()]));
  Object.assign(sky,{skySun:v3(0,1,0),cloudShape:{value:new THREE.Vector4()},starlight:{value:0},moonlight:{value:0},moonAt:v3(...polar(-64,21)),cloudMap:{value:null},ridgeHaze:{value:new THREE.Vector4()}});
  const fog={fogColor:color(),fogGlow:color(),fogSun:color(),sunDir:v3(0,1,0),fogShape:{value:new THREE.Vector4()},fogPhase:v3(),farWood:{value:new THREE.Vector4()},hollow:{value:new THREE.Vector4()}};
  // One evening on a line: 0 the yard, 1 the first bend, 2 the dark wood, 3 the pass.
  const span=(k,t)=>{const i=Math.min(moods.length-2,Math.max(0,Math.floor(t)));return [moods[i][k]??0,moods[i+1][k]??0,Math.min(1,Math.max(0,t-i))];};
  const mix=(k,t)=>{const [a,b,f]=span(k,t);return Array.isArray(a)?a.map((v,i)=>v+(b[i]-v)*f):a+(b-a)*f;};
  // Directions travel over the sphere; colours cross in log space so neither
  // end of the walk goes grey in the middle.
  const direction=(k,t)=>{const [a,b,f]=span(k,t);return new THREE.Vector3(...a).lerp(new THREE.Vector3(...b),f).normalize();};
  const light=(k,t)=>{const [a,b,f]=span(k,t);return a.map((v,i)=>{const w=b[i];return v>0&&w>0?Math.exp(Math.log(v)+(Math.log(w)-Math.log(v))*f):v+(w-v)*f;});};
  // The last glow dies in the west before the moon clears the ridge: one key
  // light hands over to the other in the dark instead of wheeling round.
  const change=moods.length-2,handover=t=>t<=change?-1:Math.min(1,t-change);
  const key=t=>{const f=handover(t);return f<0?direction('direction',t):new THREE.Vector3(...moods[change+(f<.5?0:1)].direction).normalize();};
  const strength=t=>{const f=handover(t);return mix('strength',t)*(f<0?1:Math.min(1,Math.abs(2*f-1)*1.25));};
  function apply(t){
    for(const k of colors)sky[k].value.setRGB(...light(k,t));
    sky.skySun.value.copy(direction('skySun',t));
    const drift=sky.cloudShape.value.z;
    const [cover,density,high]=mix('cloudShape',t);sky.cloudShape.value.set(cover,density,drift,high);
    sky.starlight.value=mix('starlight',t);sky.moonlight.value=mix('moonlight',t);
    sky.ridgeHaze.value.fromArray(mix('ridgeHaze',t));
    fog.fogColor.value.setRGB(...light('fogColor',t));fog.fogGlow.value.setRGB(...light('fogGlow',t));
    fog.fogShape.value.fromArray(mix('fogShape',t));fog.fogPhase.value.fromArray(mix('fogPhase',t));
    fog.farWood.value.fromArray(mix('farWood',t));fog.hollow.value.fromArray(mix('hollow',t));
    fog.sunDir.value.copy(direction('direction',t));
  }
  apply(0);
  return {sky,fog,apply,mix,light,direction,key,strength};
}
