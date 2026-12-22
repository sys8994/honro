import {THREE} from '../../characters/world-api.mjs';

// Scene-linear light for one evening: the last sun over the yard, then the
// blue hour on the mountain with embers left along the western ridge.
const c=(r,g,b)=>[r,g,b];
const polar=(azimuth,altitude)=>{const a=azimuth*Math.PI/180,h=altitude*Math.PI/180;return [Math.cos(a)*Math.cos(h),Math.sin(h),Math.sin(a)*Math.cos(h)];};
export const dusk={
  // key light
  sun:c(1,.60,.32),strength:7.2,direction:polar(-158,15.5),shadow:1,
  sky:c(.42,.44,.62),ground:c(.30,.22,.16),fill:1.25,environment:2.5,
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
  exposure:1.24,saturation:1.10,contrast:1.17,vignette:.42,bloom:.10,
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
  fogColor:c(.058,.092,.160),fogGlow:c(.36,.22,.22),fogShape:[.0145,.22,-1.5,.0021],fogPhase:[.62,.55,9],
  shaft:c(.105,.140,.220),
  ridgeAlbedo:c(.050,.060,.055),ridgeSun:c(.9,.52,.52),ridgeSky:c(.16,.21,.36),ridgeHaze:[.00034,.70,.80,0],
  exposure:1.75,saturation:1.14,contrast:1.12,vignette:.38,bloom:.12,
  shadowsTint:c(-.004,.002,.010),lightsTint:c(.006,.002,-.002),aoTint:c(.36,.38,.52),outline:c(2.2,2.6,3.0),
};
const colors=['zenith','middle','rim','glow','ember','cloudLit','cloudShade','sunDisk','ridgeAlbedo','ridgeSun','ridgeSky'];

export function createLook(){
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
  return {sky,fog,apply,mix,light,direction,dusk,nightfall};
}
