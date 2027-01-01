import {THREE} from '../../characters/world-api.mjs';

// Scene-linear light for one evening: the last sun over the yard, embers along
// the western ridge at the first bend, a dark wood, then the moon on the pass.
const c=(r,g,b)=>[r,g,b];
export const polar=(azimuth,altitude)=>{const a=azimuth*Math.PI/180,h=altitude*Math.PI/180;return [Math.cos(a)*Math.cos(h),Math.sin(h),Math.sin(a)*Math.cos(h)];};
export const dusk={
  // key light
  sun:c(1,.60,.32),strength:7.2,direction:polar(-157,18),shadow:1,
  sky:c(.42,.44,.62),ground:c(.30,.22,.16),fill:1.95,environment:2.5,
  // sky dome
  zenith:c(.036,.052,.125),middle:c(.105,.09,.125),rim:c(.3,.17,.14),glow:c(.8,.33,.115),ember:c(1.5,.42,.08),
  cloudLit:c(1.02,.45,.25),cloudShade:c(.082,.064,.09),sunDisk:c(38,17,6),skySun:polar(-158,8.5),
  cloudShape:[.47,.86,.42],starlight:0,
  earth:c(.075,.052,.034),woods:c(.075,.070,.066),
  // air
  fogColor:c(.14,.112,.13),fogGlow:c(.46,.25,.15),fogShape:[.0056,.11,-3,.0009],fogPhase:[.74,.72,2.5],
  farWood:[26,58,0,0],hollow:[-1.5,2.5,0,1.5],
  shaft:c(.24,.12,.05),
  ridgeAlbedo:c(.050,.058,.040),ridgeSun:c(2.8,1.4,.6),ridgeSky:c(.23,.22,.31),ridgeHaze:[.00030,.72,.72,0],
  // film
  exposure:1.29,saturation:1.10,contrast:1.16,vignette:.42,bloom:.10,
  shadowsTint:c(.004,.000,.012),lightsTint:c(.012,.004,-.010),aoTint:c(.52,.40,.40),outline:c(.55,.42,.34),
};
// The sun is just gone: a burning band low in the west, violet overhead.
export const ember={
  ...dusk,
  sun:c(1,.54,.31),strength:7.6,direction:polar(-157,18),
  sky:c(.36,.42,.60),ground:c(.28,.20,.15),fill:1.95,environment:2.25,
  zenith:c(.022,.038,.105),middle:c(.08,.084,.155),rim:c(.26,.165,.185),glow:c(.64,.24,.1),ember:c(1.7,.44,.08),
  cloudLit:c(.7,.28,.215),cloudShade:c(.058,.056,.098),sunDisk:c(0,0,0),skySun:polar(-158,3.2),
  cloudShape:[.47,.86,.40],starlight:.25,
  earth:c(.046,.040,.036),woods:c(.044,.048,.056),
  fogColor:c(.08,.086,.122),fogGlow:c(.52,.24,.12),fogShape:[.0085,.13,-2,.0011],fogPhase:[.70,.66,5],
  farWood:[26,58,.35,.03],hollow:[-.5,2.5,.010,1.5],
  shaft:c(.22,.13,.12),
  ridgeAlbedo:c(.050,.058,.045),ridgeSun:c(1.35,.62,.4),ridgeSky:c(.155,.17,.26),ridgeHaze:[.00032,.71,.76,0],
  exposure:1.45,saturation:1.18,contrast:1.21,vignette:.40,bloom:.11,
  shadowsTint:c(.000,.001,.010),lightsTint:c(.012,.004,-.009),aoTint:c(.42,.38,.46),outline:c(1.3,1.3,1.4),
};
export const nightfall={
  ...dusk,
  sun:c(.60,.76,1),strength:9.6,direction:polar(-155,24),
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
const colors=['zenith','middle','rim','glow','ember','cloudLit','cloudShade','sunDisk','ridgeAlbedo','ridgeSun','ridgeSky'];

// The day, the moon and the first light that the fields beyond the pass start from.
export const daylight={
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
export const moonlight={
  ...nightfall,sun:c(.49,.71,.98),direction:polar(-121,42),strength:5.3,
  sky:c(.23,.38,.51),ground:c(.13,.17,.16),fill:4.3,environment:2.9,
  zenith:c(.012,.032,.082),middle:c(.042,.090,.136),rim:c(.129,.203,.238),glow:c(.25,.23,.21),
  cloudLit:c(.22,.26,.31),cloudShade:c(.042,.068,.093),fogColor:c(.046,.090,.115),fogGlow:c(.27,.34,.36),
  fogShape:[.018,.185,0,.0021],fogPhase:[.60,.46,7],shaft:c(.082,.118,.142),exposure:1.86,
  outline:c(1.4,2.1,2.4),shadowsTint:c(-.006,.002,.007),
};
export const dawn={...dusk,sun:c(1,.57,.33),direction:polar(22,19),skySun:polar(22,6),
  strength:5.6,sky:c(.43,.38,.56),fill:3.2,exposure:1.46,fogColor:c(.26,.195,.24),fogShape:[.013,.15,0,.0016]};
// Funeral lamps against a violet horizon, cool spray under morning sun,
// and the low, warmer western light of the open practice valley.
export const evening={...moonlight,sun:c(.84,.75,.85),strength:4.7,direction:polar(-132,26),
  middle:c(.089,.091,.16),rim:c(.27,.18,.16),glow:c(.52,.23,.13),skySun:polar(-132,1),
  cloudLit:c(.38,.27,.25),cloudShade:c(.075,.073,.12),starlight:.32,
  fogColor:c(.084,.092,.135),fogGlow:c(.46,.28,.21),fogShape:[.018,.146,0,.0023],
  ridgeSun:c(1.24,.68,.61),ridgeSky:c(.23,.23,.32),shaft:c(.16,.114,.106),
  shadowsTint:c(-.005,.001,.009),lightsTint:c(.017,.004,-.009),exposure:1.74};
export const morning={...daylight,direction:polar(48,32),skySun:polar(48,32),
  sun:c(1,.86,.63),strength:7.1,sky:c(.40,.65,.76),ground:c(.22,.31,.24),
  fogColor:c(.213,.386,.425),fogGlow:c(.75,.72,.54),fogShape:[.006,.16,0,.00086],
  shaft:c(.295,.28,.203),ridgeSky:c(.36,.59,.67),shadowsTint:c(-.006,.006,.009)};
const palettes={inn:moods},turnOfDay=1440;
// `hours` (act1/hours.mjs) names a field's skies along its story clock, and the
// one of the camp before it. Without them a field keeps one sky, or walks the inn's.
// `own`: the one or two moods of a chapter that keeps its light in its own file
// (act2/NN.mjs), which also says how far the second one has come.
export function createLook(profile='inn',hours=null,own=null){
  const clock=hours?.clock.map(([at])=>at),ahead=hours?.rest?1:0;
  const moods=hours?[...(ahead?[hours.rest]:[]),...hours.clock.map(([,mood])=>mood)]:(own??palettes[profile]).slice(),count=moods.length;
  if(count===1)moods.push(moods[0]);
  function phase(arrival,minutes,resting=false){
    if(!hours)return profile==='inn'?arrival:0;
    if(resting&&ahead)return 0;
    if(minutes==null)return ahead;
    let at=minutes,i=0;while(at<clock[0]-turnOfDay/2)at+=turnOfDay;
    while(i<clock.length-1&&clock[i+1]<=at)i++;
    return ahead+i+(i<clock.length-1?THREE.MathUtils.clamp((at-clock[i])/(clock[i+1]-clock[i]),0,1):0);
  }
  const v3=(...a)=>({value:new THREE.Vector3(...a)}),color=()=>({value:new THREE.Color()});
  const sky=Object.fromEntries(colors.map(k=>[k,color()]));
  Object.assign(sky,{closed:{value:0},skySun:v3(0,1,0),cloudShape:{value:new THREE.Vector4()},starlight:{value:0},moonlight:{value:0},moonAt:v3(...polar(-64,21)),cloudMap:{value:null},ridgeHaze:{value:new THREE.Vector4()}});
  const fog={fogColor:color(),fogGlow:color(),fogSun:color(),sunDir:v3(0,1,0),fogShape:{value:new THREE.Vector4()},fogPhase:v3(),farWood:{value:new THREE.Vector4()},hollow:{value:new THREE.Vector4()}};
  // One evening on a line: 0 the yard, 1 the first bend, 2 the dark wood, 3 the pass.
  const span=(k,t)=>{const i=Math.min(moods.length-2,Math.max(0,Math.floor(t)));return [moods[i][k]??0,moods[i+1][k]??0,Math.min(1,Math.max(0,t-i))];};
  const mix=(k,t)=>{const [a,b,f]=span(k,t);return Array.isArray(a)&&Array.isArray(b)?a.map((v,i)=>v+(b[i]-v)*f):Array.isArray(a)||Array.isArray(b)?a||b:a+(b-a)*f;};
  // Directions travel over the sphere; colours cross in log space so neither
  // end of the walk goes grey in the middle.
  const moons=moods.map(m=>m.moonAt??polar(-64,21)),moonTo=new THREE.Vector3();
  const direction=(k,t)=>{const [a,b,f]=span(k,t);return new THREE.Vector3(...a).lerp(new THREE.Vector3(...b),f).normalize();};
  const light=(k,t)=>{const [a,b,f]=span(k,t);return a.map((v,i)=>{const w=b[i];return v>0&&w>0?Math.exp(Math.log(v)+(Math.log(w)-Math.log(v))*f):v+(w-v)*f;});};
  // The last glow dies in the west before the moon clears the ridge: one key
  // light hands over to the other in the dark instead of wheeling round.
  // The two moods of a chapter are two places, not two hours: nothing sets there.
  const wheels=moods.map((m,i)=>!own&&!!moods[i+1]&&m.direction.reduce((sum,v,q)=>sum+v*moods[i+1].direction[q],0)<.5);
  const handover=t=>{const i=Math.min(moods.length-2,Math.max(0,Math.floor(t)));return wheels[i]&&t>i?Math.min(1,t-i):-1;};
  const key=t=>{const f=handover(t);return f<0?direction('direction',t):new THREE.Vector3(...moods[Math.min(moods.length-2,Math.floor(t))+(f<.5?0:1)].direction).normalize();};
  const strength=t=>{const f=handover(t);return mix('strength',mouth(t))*(f<0?1:Math.min(1,Math.abs(2*f-1)*1.25));};
  // Out of a cave the mouth blazes long before the ground under one's feet is lit.
  const mouth=t=>{const [a,b,f]=span('closed',t),s=THREE.MathUtils.smoothstep;return a===b?t:t-f+(a>b?s(f,0,.24):s(f,.76,1));};
  // Weather over an hour: cloud closes the sky and takes its colour and its sun,
  // mist and rain thicken the air. Each keeps the hour's own brightness.
  let veil=0,damp=0;
  const grey=new THREE.Color(),sheet=(target,amount,level)=>{const l=target.r*.2126+target.g*.7152+target.b*.0722;target.lerp(grey.setRGB(l*.94*level,l*level,l*1.1*level),amount);};
  function overcast(weather){
    const s=weather?.strength??0;
    veil={'broken-cloud':.5,fog:.55,rain:.62+.36*s}[weather?.id]*(weather?.id==='rain'?Math.min(1,.55+s):s)||0;
    damp={fog:1,rain:.62,'broken-cloud':.06}[weather?.id]*s||0;
  }
  function shroud(){
    if(!veil&&!damp)return;
    const shape=sky.cloudShape.value;shape.x=Math.min(.97,shape.x+veil*.42);shape.y=Math.min(1,shape.y+veil*.14);
    for(const k of ['zenith','middle','rim'])sheet(sky[k].value,veil*.78,1-.14*veil);
    for(const k of ['glow','ember','cloudLit'])sheet(sky[k].value,veil*.82,1-.56*veil);
    sheet(sky.cloudShade.value,veil*.5,1+.25*veil);
    sky.sunDisk.value.multiplyScalar((1-veil)**3);sky.starlight.value*=(1-veil)**2;sky.moonlight.value*=1-.9*veil;
    sheet(sky.ridgeSun.value,veil*.8,1-.55*veil);
    sheet(fog.fogGlow.value,veil*.75,1-.4*veil);sheet(fog.fogColor.value,veil*.5,1+.18*damp);
  }
  const closed=t=>mix('closed',mouth(t)),outside=/^(zenith|middle|rim|glow|ember|cloudLit|cloudShade|sunDisk)$/;
  function apply(t){
    for(const k of colors)sky[k].value.setRGB(...light(k,outside.test(k)?mouth(t):t));
    sky.skySun.value.copy(direction('skySun',t));
    {const i=Math.min(moods.length-2,Math.max(0,Math.floor(t))),f=Math.min(1,Math.max(0,t-i));sky.moonAt.value.set(...moons[i]).lerp(moonTo.set(...moons[i+1]),f).normalize();}
    const drift=sky.cloudShape.value.z;
    const [cover,density,high]=mix('cloudShape',t);sky.cloudShape.value.set(cover,density,drift,high);
    sky.starlight.value=mix('starlight',t);sky.moonlight.value=mix('moonlight',t);
    sky.closed.value=closed(t);
    sky.ridgeHaze.value.fromArray(mix('ridgeHaze',t));
    fog.fogColor.value.setRGB(...light('fogColor',t));fog.fogGlow.value.setRGB(...light('fogGlow',t));
    fog.fogShape.value.fromArray(mix('fogShape',t));fog.fogPhase.value.fromArray(mix('fogPhase',t));
    fog.farWood.value.fromArray(mix('farWood',t));fog.hollow.value.fromArray(mix('hollow',t));
    fog.sunDir.value.copy(direction('direction',t));
    shroud();
  }
  apply(0);
  return {sky,fog,apply,overcast,sheet,get veil(){return veil;},get damp(){return damp;},mix,closed,light,direction,key,strength,phase,count};
}
