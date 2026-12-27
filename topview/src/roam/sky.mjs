// One lens and one sun for the valley. The actual GENESIS skies and grades
// follow the party across the passes. In particular, the sun does not turn
// back when the player returns to an old hearth.
import {THREE} from '../../characters/world-api.mjs';
import {createLook,polar,dusk,ember} from '../rebirth/look.mjs';
import {hours} from '../rebirth/act1/hours.mjs';
import {loadSky,createRebirthSky,createSkyEnvironment} from '../rebirth/sky.mjs';
import {createPipeline} from '../rebirth/pipeline.mjs';
import {outline} from '../rebirth/people.mjs';
import {humanClock} from '../rebirth/human.mjs';
import {wind} from '../rebirth/foliage.mjs';
import {createAir} from '../rebirth/air.mjs';
import {mirror} from '../rebirth/water.mjs';

const {clamp,smoothstep,lerp}=THREE.MathUtils;
const hour=(place,i=0)=>hours['act1-'+String(place).padStart(2,'0')].clock[i][1];
const sunward=(m,azimuth,altitude)=>({...m,skySun:polar(azimuth,altitude),direction:polar(azimuth,altitude+6)});
const clock=[
  sunward(dusk,-107,13),sunward(ember,-107,4), // inn & the darkening path
  hour(2),hour(2,1),hour(2,2), // violet mist over the ford, sunrise
  hour(3),hour(3,1),hour(3,2), // last light across the water
  hour(4),hour(4,1),hour(5),hour(5,1),hour(6),
  hour(7),hour(7,1),hour(8),hour(8,2),hour(9),hour(10),hour(10,2)
];
const stops=[0,2,5,8,10,12,13,15,17,18,19];
const ambient=[1,1,0,.86,1.8,1.56,1,.4,.08,.88,1.84,2,2,1.43,1,.42,0,0,0,1.12];
export const look=createLook('roam',{clock:clock.map((v,i)=>[i,v])});
export const sun=new THREE.DirectionalLight();
const hemisphere=new THREE.HemisphereLight();
const up=new THREE.Vector3(0,1,0),east=new THREE.Vector3(),north=new THREE.Vector3();
const focus=new THREE.Vector3();

// Project the focus onto the axes of the moving shadow camera, then fit it
// to integer shadow texels. Walking never shifts a stationary tree by half
// a texel. No change to collision geometry, colour LOD or the player's lens.
function shadows(player,dir){
  const span=28;
  const {camera,mapSize}=sun.shadow;
  const texel=span*2/mapSize.x;
  east.crossVectors(up,dir).normalize();
  north.crossVectors(dir,east);
  focus.copy(player);
  for(const axis of [east,north]){
    const u=focus.dot(axis);
    focus.addScaledVector(axis,Math.round(u/texel)*texel-u);
  }
  sun.target.position.copy(focus);
  sun.position.copy(focus).addScaledVector(dir,98);
  if(camera.right!==span){
    Object.assign(camera,{left:-span,right:span,bottom:-span,top:span,near:.2,far:180});
    camera.updateProjectionMatrix();
  }
}

function apply(phase,scene,pipe,p){
  look.apply(phase);
  const color=(key,to)=>to.setRGB(...look.light(key,phase)),mix=k=>look.mix(k,phase);
  color('sun',sun.color);sun.intensity=look.strength(phase);
  shadows(p,look.key(phase));
  sun.shadow.intensity=mix('shadow');
  color('sky',hemisphere.color);color('ground',hemisphere.groundColor);
  hemisphere.intensity=mix('fill');
  scene.environmentIntensity=mix('environment');
  mirror.rbMirror.value=.92/scene.environmentIntensity;
  color('outline',outline.rbRim.value);
  scene.fog.color.copy(look.fog.fogColor.value);
  // The valley climbs thirty metres. The permanent haze has more reach than
  // the lying mist; the latter stays with the ford when we climb the bluff.
  const shape=look.fog.fogShape.value;
  shape.z=2;shape.y*=.60;shape.w+=.0022;
  if(!pipe)return;
  const {grade,compose}=pipe;
  for(const key of ['exposure','saturation','contrast','vignette'])grade[key].value=mix(key);
  grade.bloomGain.value=mix('bloom');
  grade.shadowsTint.value.fromArray(mix('shadowsTint'));
  grade.lightsTint.value.fromArray(mix('lightsTint'));
  compose.shaftColor.value.setRGB(...mix('shaft'));
  compose.aoTint.value.setRGB(...mix('aoTint'));
  compose.poolAt.value.copy(p);
  compose.poolGain.value=.12;
  // The two travelling lights also colour a little of the air around them.
  let lit=0;
  for(const light of scene.children){
    if(!light.isPointLight||!light.visible||light.intensity<=0||lit===compose.lamps.value.length)continue;
    const {x,y,z}=light.position;
    compose.lamps.value[lit].set(x,y,z,1.05);
    compose.lampColors.value[lit++].copy(light.color).multiplyScalar(.0012*light.intensity);
  }
  compose.lampTotal.value=lit;
}

export async function lighting(scene,renderer){
  const art=await loadSky();
  const sky=createRebirthSky(scene,art,look),air=createAir(look);
  scene.add(sun,sun.target,hemisphere,air.group);
  sun.castShadow=true;
  sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow,{bias:-.00018,normalBias:.034,radius:1.05});
  let phase=null,pipe,environment,journey;
  function rebind(next){
    pipe?.release();environment?.dispose();
    renderer=next;
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=THREE.PCFShadowMap;
    renderer.toneMapping=THREE.NeutralToneMapping;
    const hdr=renderer.extensions.has('EXT_color_buffer_float');
    // HDR film places haze once, from scene depth. With no float attachment
    // use the native forward fog and transfer function on the same canvas.
    scene.fog=hdr?new THREE.Fog(0,1e6,2e6):new THREE.FogExp2(0,.0125);
    pipe=hdr?createPipeline(renderer,look.fog):null;
    environment=null;scene.environment=null;
    if(pipe){
      pipe.shadowLight=sun;
      // Three filtered skies cover night, flame-coloured dusk and high day.
      // No filtering pause or texture churn at a change of time.
      environment=createSkyEnvironment(renderer,look,[17,0,12].map(i=>({
        apply:()=>look.apply(i),earth:new THREE.Color(...clock[i].earth),woods:new THREE.Color(...clock[i].woods)
      })));
      scene.environment=environment.texture;
    }
    look.apply(phase??0);
  }
  rebind(renderer);
  function update(s,dt,camera,time){
    const i=s.progress;
    const elapsed=s.quest?.clock??0;
    const target=stops[i]+(i<10?(stops[i+1]-stops[i]-1)*smoothstep(elapsed,0,50):0);
    if(journey!==s){journey=s;phase=target;}
    const rate=i===10?.22:.13;
    phase+=clamp(target-phase,-dt*rate,dt*rate);
    apply(phase,scene,pipe,s.p);
    const k=Math.floor(phase);
    environment?.blend(lerp(ambient[k],ambient[k+1]??ambient[k],phase-k));
    if(!pipe)renderer.toneMappingExposure=look.mix('exposure',phase);
    const airSpeed=1-smoothstep(phase,16,17)+smoothstep(phase,18,19);
    const windNow=wind.rbWind.value;
    if(s.wind&&Math.hypot(s.wind.x,s.wind.z)>.01){
      const length=Math.hypot(s.wind.x,s.wind.z);
      windNow.x=s.wind.x/length;windNow.y=s.wind.z/length;
    }
    windNow.z=humanClock.hmTime.value=time;
    windNow.w=airSpeed*(1+.9*Math.max(0,1-Math.abs(phase-12)));
    sky.render(time,airSpeed===0);
    air.update(camera);
  }
  function render(camera){
    if(pipe)pipe.render(()=>renderer.render(scene,camera),camera);
    else renderer.render(scene,camera);
  }
  function dispose(){
    pipe?.release();environment?.dispose();scene.environment=null;
    sky.dispose();air.dispose();sun.shadow.dispose();
    scene.remove(sun,sun.target,hemisphere,air.group);
    for(const image of Object.values(art))image.close();
  }
  return {update,render,rebind,dispose};
}
