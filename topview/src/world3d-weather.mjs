// Visual presets. The campaign's environment is owned by HonroTimeOfDay.weather.
// These coefficients respond to an authored intensity in the range [0, 1].
const clear={label:'맑음',cloud:.56,opacity:.57,key:1,fill:1,range:1,mist:0,halo:0,speed:1};
const presets={
  clear,
  'broken-cloud':{...clear,label:'구름',cloud:.39,opacity:.78,key:.82,fill:1.04,mist:.12},
  fog:{...clear,label:'안개',cloud:.37,opacity:.83,key:.57,fill:1.13,range:.63,mist:.66,halo:.82,speed:.74},
  rain:{...clear,label:'비',cloud:.25,opacity:.95,key:.35,fill:1.16,range:.72,mist:.53,halo:.5,speed:1.8,particle:'rain'},
  'soul-drift':{...clear,label:'혼의 잔향',particle:'soul-drift'},
};
export const weatherOptions=Object.entries(presets).map(([id,{label}])=>[id,label]);
const closed={...clear,cloud:1,opacity:0,speed:0};
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const smooth=(a,b,n)=>{const t=clamp((n-a)/(b-a));return t*t*(3-2*t);};
const lerp=(a,b,t)=>a+(b-a)*t;

export function resolveWeather(authored,preview,indoors,reveal=1){
  const override=Object.hasOwn(presets,preview);
  let id=override?preview:authored?.id;
  if(!Object.hasOwn(presets,id)||indoors&&id!=='soul-drift')id='clear';
  const preset=presets[id], base=indoors?closed:clear;
  const strength=(override?1:authored?.strength??1)*reveal;
  return {id,strength,particle:strength>0?(preset.particle??null):null,
    cloud:lerp(base.cloud,preset.cloud,strength),opacity:lerp(base.opacity,preset.opacity,strength),
    key:lerp(1,preset.key,strength),fill:lerp(1,preset.fill,strength),
    range:lerp(1,preset.range,strength),mist:preset.mist*strength,halo:preset.halo*strength,
    speed:lerp(base.speed,preset.speed,strength)};
}

const sunrise=335, sunset=1104;
function bearing(azimuth,altitude){
  const horizontal=Math.cos(altitude);
  return [Math.cos(azimuth)*horizontal,Math.sin(altitude),Math.sin(azimuth)*horizontal];
}

export function celestialAt(minutes,moon){
  const day=(minutes%1440+1440)%1440;
  const arc=clamp((day-sunrise)/(sunset-sunrise));
  const dayAltitude=Math.sin(Math.PI*arc)**.78*1.04;
  const dayBearing=lerp(.26,3.53,arc);
  const sun=bearing(dayBearing,dayAltitude);
  const sunDisk=smooth(sunrise,sunrise+13,day)*(1-smooth(sunset-13,sunset,day));
  // At twilight use the brighter sky sector as a soft key. The sun disk
  // fades before moving the key away from the actual solar direction.
  const overnight=(day-sunset+1440)%1440/(1440-sunset+sunrise);
  const skyBearing=day>=sunrise&&day<=sunset?dayBearing:
    lerp(3.53,Math.PI*2+.26,smooth(0,1,overnight));
  const twilight=bearing(skyBearing,.47);
  const sunKey=smooth(sunrise,sunrise+24,day)*(1-smooth(sunset-24,sunset,day));
  const darkness=1-smooth(295,353,day)*(1-smooth(1090,1160,day));
  const progress=moon?.progress??0;
  const lunar=bearing(lerp(.55,3.5,progress),Math.sin(Math.PI*progress)*.92);
  const moonKey=moon?darkness*smooth(0,26,moon.sinceRise)*smooth(0,27,moon.untilSet):0;
  const moonDisk=moon?darkness*smooth(0,22,moon.sinceRise)*smooth(0,20,moon.untilSet):0;
  return {sun,lunar,twilight,sunDisk,sunKey,moonDisk,moonKey,phase:clamp(moon?.phase??1)};
}
