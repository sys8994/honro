import {THREE} from '../../characters/world-api.mjs';
import {humanSurfaces} from './human.mjs';
import {beastFiles} from './m1/bestiary.mjs';

// Skin, hair, eyes and cloth for the rebuilt cast. Everything stays a Standard
// or Physical material, so feedback tints, cutaways and shadows keep working.
const folder=new URL('../../assets/rebirth/characters/',import.meta.url);
export const rebirthCast={seolo:'seolo-human.glb',jumo:'jumo-rebirth.glb',...beastFiles};
export const rebirthModel=kind=>new URL(rebirthCast[kind],folder);

const direct=(name,body)=>`
#include <lights_physical_pars_fragment>
void ${name}(const in IncidentLight directLight,const in vec3 geometryPosition,const in vec3 geometryNormal,const in vec3 geometryViewDir,const in vec3 geometryClearcoatNormal,const in PhysicalMaterial material,inout ReflectedLight reflectedLight){
${body}
}
#undef RE_Direct
#define RE_Direct ${name}
`;
// Light bleeds red past the terminator and glows through ears and fingers.
const skin=direct('RE_Direct_Skin',`
  float ndl=dot(geometryNormal,directLight.direction);vec3 before=reflectedLight.directSpecular;
  RE_Direct_Physical(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
  vec3 wrap=saturate((ndl+vec3(.42,.17,.09))/(1.+vec3(.42,.17,.09)));
  vec3 extra=max(vec3(0.),wrap-saturate(ndl));
  reflectedLight.directDiffuse+=extra*directLight.color*material.diffuseColor*vec3(1.,.62,.48)*RECIPROCAL_PI;
  // A second, tighter lobe: the oil on the nose and brow.
  vec3 halfway=normalize(directLight.direction+geometryViewDir);
  float glint=pow(saturate(dot(geometryNormal,halfway)),70.)*(1.-material.roughness)*.55;
  reflectedLight.directSpecular+=glint*saturate(ndl)*directLight.color*.25;
  // A painted eye is the wettest part of the sheet; a cooking fire at arm's
  // length laid one grey sheen over all of its iris.
  vec3 shine=reflectedLight.directSpecular-before;
  reflectedLight.directSpecular=before+shine/(1.+shine*14.*(1.-smoothstep(.30,.46,material.roughness)));`);
// Two shifted highlights along the strand (Kajiya–Kay with Marschner's shifts).
export const hair=direct('RE_Direct_Hair',`
  float ndl=dot(geometryNormal,directLight.direction);
  float wrap=saturate((ndl+.35)/1.35);
  // Black hair keeps its colour a hand's breadth from a lamp.
  vec3 light=directLight.color/(1.+.16*max(directLight.color.r,max(directLight.color.g,directLight.color.b)));
  reflectedLight.directDiffuse+=wrap*light*material.diffuseColor*RECIPROCAL_PI;
  vec3 halfway=normalize(directLight.direction+geometryViewDir);
  vec3 t1=normalize(rbStrand+geometryNormal*(-.10+rbShift*.16)),t2=normalize(rbStrand+geometryNormal*(.12+rbShift*.20));
  float a=dot(t1,halfway),b=dot(t2,halfway);
  float s1=pow(max(0.,1.-a*a),90.)*smoothstep(-1.,0.,a),s2=pow(max(0.,1.-b*b),26.)*smoothstep(-1.,0.,b);
  reflectedLight.directSpecular+=light*saturate(ndl*.8+.25)*(vec3(.042)*s1+(material.diffuseColor*1.1+vec3(.006,.0055,.005))*s2*.45);
  float back=pow(saturate(dot(-geometryViewDir,directLight.direction)),8.);
  reflectedLight.directDiffuse+=light*(material.diffuseColor*.5+vec3(.0045,.0032,.0024))*back;`);

// A beast's coat: the same strands lying along the skin, and the ordinary lobe
// wherever the bake shows hide, horn or a wet nose (rbHairy = 0).
export const strandLight=direct('RE_Direct_Coat',`
  float ndl=dot(geometryNormal,directLight.direction),bend=.30*rbHairy;
  float wrap=saturate((ndl+bend)/(1.+bend));
  vec3 light=directLight.color/(1.+.10*rbHairy*max(directLight.color.r,max(directLight.color.g,directLight.color.b)));
  reflectedLight.directDiffuse+=wrap*light*material.diffuseColor*RECIPROCAL_PI;
  vec3 halfway=normalize(directLight.direction+geometryViewDir);
  vec3 t1=normalize(rbStrand+geometryNormal*-.10),t2=normalize(rbStrand+geometryNormal*.14);
  float a=dot(t1,halfway),b=dot(t2,halfway);
  float s1=pow(max(0.,1.-a*a),64.)*smoothstep(-1.,0.,a),s2=pow(max(0.,1.-b*b),18.)*smoothstep(-1.,0.,b);
  reflectedLight.directSpecular+=rbHairy*light*saturate(ndl*.8+.2)*(vec3(.030)*s1+(material.diffuseColor*.9+vec3(.005))*s2*.42);
  if(rbHairy<.99)reflectedLight.directSpecular+=(1.-rbHairy)*saturate(ndl)*directLight.color*BRDF_GGX(directLight.direction,geometryViewDir,geometryNormal,material);
  float back=pow(saturate(dot(-geometryViewDir,directLight.direction)),8.);
  reflectedLight.directDiffuse+=rbHairy*light*(material.diffuseColor*.4+vec3(.004,.0032,.0026))*back;`);

// The open sky behind a figure outlines it: people and beasts stay readable
// from above without lifting the night itself.
export const outline={rbRim:{value:new THREE.Color(0,0,0)},rbMistLight:{value:new THREE.Color(0,0,0)}};
function outlined(material){
  if(!material.isMeshStandardMaterial||material.userData.rebirthRim)return material;
  const previous=material.onBeforeCompile,name=material.customProgramCacheKey();
  material.userData.rebirthRim=true;material.userData.rebirth??='figure';
  material.customProgramCacheKey=()=>`${name}|rb-rim`;
  material.onBeforeCompile=function(shader,renderer){
    previous?.call(this,shader,renderer);
    Object.assign(shader.uniforms,outline);
    // Across a stretched coat panel the smoothed normal passes the edge of
    // sight before the cloth does. Left behind it, the highlight has no bound
    // and the panel shone like torn film with a hard border.
    shader.fragmentShader='uniform vec3 rbRim,rbMistLight;\n'+shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      {
        vec3 sight=normalize(vViewPosition);
        normal=normalize(normal+sight*max(0.,.16-dot(normal,sight)));
      }`).replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
      {
        float facing=saturate(dot(normal,normalize(vViewPosition)));
        float above=saturate((vec4(normal,0.)*viewMatrix).y*.65+.35);
        // Sky scatter on distant figures under canopy. Only the already
        // visible surface catches it, before the ordinary fog and grade.
        reflectedLight.directDiffuse+=rbMistLight*smoothstep(30.,62.,length(vViewPosition))*above*(1.-facing*.75);
        reflectedLight.directDiffuse+=rbRim*pow(1.-facing,2.4)*above*(diffuseColor.rgb*.8+${/^(RB|HM)_hair/.test(material.name)?'.004':/^(RB|HM)_(skin|face|eye|cornea|moist)/.test(material.name)?'.02':/^RB_(fur|hang|beasteye)/.test(material.name)?'.006':'.045'});
      }`);
  };
  return material;
}
export function outlineActor(scene){
  scene.traverse(node=>{if(node.isMesh)for(const m of [].concat(node.material))if(!m.transparent)outlined(m);});
}

// `normals` swaps the normal chunk: a hair card is lit like the skin below it.
export function wear(material,{pars='#include <lights_physical_pars_fragment>',setup='',after='',normals,key}){
  const previous=material.onBeforeCompile,name=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>`${name}|rb-${key}`;
  material.onBeforeCompile=function(shader,renderer){
    previous?.call(this,shader,renderer);
    if(normals)shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',normals);
    shader.fragmentShader=(/^(hair|fur|coat)$/.test(key)?'vec3 rbStrand;float rbShift,rbHairy;\n':'')+shader.fragmentShader
      .replace('#include <lights_physical_pars_fragment>',pars)
      .replace('#include <lights_physical_fragment>',`#include <lights_physical_fragment>\n${setup}`)
      .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>\n${after}`);
  };
  material.userData.rebirth=key;
  return material;
}

export function rebirthPeople(scene){
  scene.userData.rebirth=true;
  humanSurfaces(scene);
  const seen=new Set();
  scene.traverse(node=>{
    if(!node.isMesh)return;
    for(const material of [].concat(node.material)){
      if(seen.has(material))continue;seen.add(material);
      for(const map of [material.map,material.normalMap,material.roughnessMap])if(map)map.anisotropy=8;
      const {name}=material;
      if(/^RB_(skin|face)/.test(name)){
        // Under open shade light travels inside the skin and fills its hollows.
        wear(material,{pars:skin,key:'skin',after:'reflectedLight.indirectDiffuse*=mix(1.5,1.14,smoothstep(.05,.24,dot(material.diffuseColor,vec3(.333))));'});
      }else if(/^RB_hair.*soft$/.test(name)){
        // Lashes and loose wisps: the few cards that may truly blend.
        material.side=THREE.DoubleSide;material.forceSinglePass=true;material.transparent=true;material.depthWrite=false;material.alphaTest=.02;
        material.roughness=Math.max(material.roughness,.6);material.envMapIntensity=.3;
      }else if(/^RB_hair/.test(name)){
        material.side=THREE.DoubleSide;material.forceSinglePass=true;material.transparent=false;
        material.alphaTest=.36;material.alphaToCoverage=true;material.depthWrite=true;
        // Strands shade each other: little of the open sky comes back from hair.
        wear(material,{pars:hair,key:'hair',after:'reflectedLight.indirectSpecular*=.22;reflectedLight.indirectDiffuse*=vec3(.95,.85,.72);',setup:`
          {
            vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition);vec2 ux=dFdx(vMapUv),uy=dFdy(vMapUv);
            vec3 along=(dy*ux.x-dx*uy.x)*sign(ux.x*uy.y-ux.y*uy.x+1e-20);
            along-=normal*dot(along,normal);
            rbStrand=normalize(along+vec3(1e-6,0.,0.));
            rbShift=fract(sin(floor(vMapUv.x*260.)*12.9898)*43758.5453)-.5;
          }`});
      }else if(/^RB_cornea/.test(name)){
        // A clear wet shell: only what it reflects is visible.
        material.transparent=true;material.opacity=.12;material.roughness=.035;material.metalness=0;material.color.setRGB(.02,.02,.02);
        material.depthWrite=false;material.blending=THREE.NormalBlending;material.premultipliedAlpha=false;material.envMapIntensity=1.6;
      }else if(/^RB_eye/.test(name)){
        material.roughness=Math.min(material.roughness,.28);
      }
    }
  });
}

// Material.clone drops shader hooks; tinted feedback must not turn skin to clay.
export function carryRebirth(from,to){
  if(!from.userData?.rebirth)return to;
  to.onBeforeCompile=from.onBeforeCompile;to.customProgramCacheKey=from.customProgramCacheKey;
  return to;
}

// The baked carry clips leave the bow a hand's width below the fist. Slide it
// along so the grip closes; a drawn, stowed or laid-down bow is left alone.
const palm=new THREE.Vector3(),grip=new THREE.Vector3();
export function closeBowGrip(entry,hold=1){
  if(!(hold>0)||!entry.model.scene.userData.rebirth)return;
  const nodes=entry.rebirthGrip??=['Bow','hand_l'].map(name=>entry.rig.getObjectByName(name));
  const [bow,hand]=nodes;
  if(!bow||!hand||!bow.parent)return;
  hand.updateWorldMatrix(true,false);bow.updateWorldMatrix(true,false);
  palm.set(.030,.094,.018).applyMatrix4(hand.matrixWorld);
  grip.setFromMatrixPosition(bow.matrixWorld);
  const gap=palm.distanceTo(grip);
  const weight=hold*THREE.MathUtils.smoothstep(gap,.025,.05)*(1-THREE.MathUtils.smoothstep(gap,.20,.27));
  if(weight<=0)return;
  bow.position.copy(bow.parent.worldToLocal(grip.lerp(palm,weight)));
  bow.updateWorldMatrix(false,true);
}
