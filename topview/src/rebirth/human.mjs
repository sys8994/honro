import {THREE} from '../../characters/world-api.mjs';

// Close-up human surfaces: skin, eyes, hair cards and fine strands. The model
// names its materials HM_*; each stays a Standard material, so shadows, fog,
// lamps, cutaways and feedback tints reach it like any other.
const direct=(name,body)=>`
#include <lights_physical_pars_fragment>
void ${name}(const in IncidentLight directLight,const in vec3 geometryPosition,const in vec3 geometryNormal,const in vec3 geometryViewDir,const in vec3 geometryClearcoatNormal,const in PhysicalMaterial material,inout ReflectedLight reflectedLight){
${body}
}
#undef RE_Direct
#define RE_Direct ${name}
`;
export const humanClock={hmTime:{value:0}};

// Vertex colour carries ambient shade, the shade of the hair and curvature.
const skin={
  shaded:0,
  pars:'vec3 hmSmooth;vec3 hmBake;float hmThin;\n',
  lights:direct('RE_Direct_Human_Skin',`
  vec3 L=directLight.direction,V=geometryViewDir;
  // Pores bend the glint; light that travelled inside sees a softer surface.
  vec3 nr=normalize(mix(geometryNormal,hmSmooth,.85)),ng=normalize(mix(geometryNormal,hmSmooth,.5)),nb=normalize(mix(geometryNormal,hmSmooth,.25));
  vec3 ndl=vec3(dot(nr,L),dot(ng,L),dot(nb,L));
  vec3 w=vec3(.16,.055,.03)+hmBake.b*vec3(.40,.13,.065);
  vec3 soft=saturate((ndl+w)/(1.+w));soft*=mix(vec3(1.),soft,w*1.4)/(1.+w*.35);
  float under=mix(1.,hmBake.r*hmBake.r,.55)*mix(1.,hmBake.g,.62);
  reflectedLight.directDiffuse+=soft*directLight.color*under*BRDF_Lambert(material.diffuseColor);
  PhysicalMaterial oil=material;oil.roughness=max(.16,material.roughness*.62);
  float hard=saturate(dot(geometryNormal,L));
  vec3 gloss=mix(BRDF_GGX(L,V,geometryNormal,material),BRDF_GGX(L,V,geometryNormal,oil),.30);
  reflectedLight.directSpecular+=hard*directLight.color*gloss*under*smoothstep(-.02,.22,dot(hmSmooth,L));
  float through=pow(saturate(dot(V,-normalize(L+hmSmooth*.35))),3.)*.55+saturate(-dot(hmSmooth,L))*.18;
  // A lantern an arm's length behind an ear warms it; it does not light it up like the lantern.
  vec3 within=directLight.color/(1.+.45*max(directLight.color.r,max(directLight.color.g,directLight.color.b)));
  reflectedLight.directDiffuse+=within*material.diffuseColor*vec3(1.,.30,.17)*hmThin*through*RECIPROCAL_PI*1.6;`),
  // Weathered by the road: the painted map is lit for a studio.
  map:'#include <map_fragment>\ndiffuseColor.rgb*=vec3(.69,.555,.445);',
  setup:`hmSmooth=nonPerturbedNormal;hmBake=vColor.rgb;hmThin=texture2D(roughnessMap,vRoughnessMapUv).r;
    float hmCavity=texture2D(roughnessMap,vRoughnessMapUv).b;`,
  after:`{
    vec3 shade=pow(vec3(max(hmBake.r,.02)),vec3(1.25,1.75,1.95))*mix(.22,1.,smoothstep(.04,1.,hmBake.g));
    reflectedLight.indirectDiffuse*=shade*mix(1.5,1.14,smoothstep(.05,.24,dot(material.diffuseColor,vec3(.333))));
    float held=saturate(pow(saturate(dot(geometryNormal,geometryViewDir))+hmBake.r,1.6)-1.+hmBake.r)*hmBake.g*hmCavity;
    reflectedLight.indirectSpecular*=held*.85;reflectedLight.directSpecular*=hmCavity;
  }`,
};

// One shell: a clear cornea in front, and the iris seen through it, bent.
const eye={
  shaded:0,
  pars:'varying vec3 hmX,hmY,hmZ,hmAt;vec3 hmIris;float hmClear;\n',
  vertexPars:'varying vec3 hmX,hmY,hmZ,hmAt;\n',
  vertex:`#include <skinnormal_vertex>
    #ifdef USE_SKINNING
      hmX=normalMatrix*(skinMatrix*vec4(1.,0.,0.,0.)).xyz;hmY=normalMatrix*(skinMatrix*vec4(0.,1.,0.,0.)).xyz;hmZ=normalMatrix*(skinMatrix*vec4(0.,0.,1.,0.)).xyz;
    #else
      hmX=normalMatrix*vec3(1.,0.,0.);hmY=normalMatrix*vec3(0.,1.,0.);hmZ=normalMatrix*vec3(0.,0.,1.);
    #endif
    // The ball sits a little high in its socket: at rest the pupil stands in the
    // middle of the opening, not behind the upper lid.
    hmAt=vec3((uv.x-.5)*34.,-(uv.y-.5)*34.+1.75,(position.z-.0805)*1000.);`,
  lights:direct('RE_Direct_Human_Eye',`
  vec3 L=directLight.direction;
  float lit=mix(saturate((dot(geometryNormal,L)+.25)/1.25),saturate(dot(hmIris,L)*.85+.15),hmClear);
  reflectedLight.directDiffuse+=lit*directLight.color*BRDF_Lambert(material.diffuseColor)*vec3(1.,.96,.94);
  // Light entering at one side gathers on the far side of the iris.
  float gather=pow(saturate(dot(normalize(hmX*hmAt.x+hmY*hmAt.y+hmZ*.6),-L)*.8+.35),3.)*hmClear;
  reflectedLight.directDiffuse+=gather*directLight.color*material.diffuseColor*RECIPROCAL_PI*.8;
  reflectedLight.directSpecular+=saturate(dot(geometryNormal,L))*directLight.color*BRDF_GGX(L,geometryViewDir,geometryNormal,material);`),
  map:`{
    vec3 X=normalize(hmX),Y=normalize(hmY),Z=normalize(hmZ),V=normalize(vViewPosition),n=normalize(vNormal);
    vec3 v=vec3(dot(V,X),dot(V,Y),dot(V,Z)),m=vec3(dot(n,X),dot(n,Y),dot(n,Z));
    float r=length(hmAt.xy);
    hmClear=1.-smoothstep(5.55,6.45,r);
    vec3 bent=refract(-v,m,1./1.336);
    vec2 q=hmAt.xy+bent.xy/min(bent.z,-.25)*-max(0.,hmAt.z+.15);
    q=mix(hmAt.xy,q,hmClear);
    vec2 iuv=vec2(.5)+q/13.;
    float rim=length(q);
    // Dark brown, darker toward the rim and under the lid.
    vec3 iris=texture2D(map,iuv).rgb*vec3(.150,.094,.062)*(1.-.88*smoothstep(3.9,5.5,rim))*smoothstep(1.75,2.25,rim);
    // Ball of the eye: warm white that turns to flesh in the corners, a few vessels.
    float side=smoothstep(6.,13.,abs(hmAt.x)),veins=pow(saturate(1.-abs(sin(hmAt.y*1.9+sin(hmAt.x*.9)*1.6+sin(hmAt.x*2.3)*.5))),14.)*smoothstep(6.5,12.,r);
    vec3 ball=mix(vec3(.39,.36,.33),vec3(.30,.15,.125),side*side*.75);ball=mix(ball,vec3(.34,.14,.12),veins*.30*(.3+side));
    diffuseColor.rgb=diffuse*mix(ball,iris,hmClear);
    hmIris=normalize(Z-(X*q.x+Y*q.y)*.075);
  }`,
  after:`{
    // Lid and lashes shade the upper third of the ball.
    float lid=mix(1.,.24,smoothstep(2.3,5.6,hmAt.y+hmLid))*mix(1.,.62,smoothstep(7.,13.,abs(hmAt.x)))*mix(.75,1.,smoothstep(-6.,-3.2,hmAt.y));
    reflectedLight.directDiffuse*=lid;reflectedLight.indirectDiffuse*=lid*.92;
    reflectedLight.indirectSpecular*=lid*lid*mix(.75,.3,hmClear);
    // The open sky over the viewer's shoulder, mirrored by the wet cornea.
    vec3 sky=normalize(geometryViewDir+vec3(-.27,.05,0.));
    float spot=smoothstep(.972,.985,dot(reflect(-geometryViewDir,geometryNormal),sky))*hmClear;
    reflectedLight.directSpecular+=spot*(irradiance+iblIrradiance)*.39*lid;
  }`,
};

const hair={
  shaded:.25,
  pars:'varying vec3 hmAlong;vec3 hmT;vec4 hmStrand;vec3 hmBake;\n',
  vertexPars:'attribute vec4 tangent;varying vec3 hmAlong;uniform float hmTime;\n',
  vertex:`#include <skinnormal_vertex>
    #ifdef USE_SKINNING
      hmAlong=normalMatrix*(skinMatrix*vec4(tangent.xyz,0.)).xyz;
    #else
      hmAlong=normalMatrix*tangent.xyz;
    #endif`,
  sway:`#include <begin_vertex>
    transformed+=vec3(sin(hmTime*1.7+position.y*9.+position.x*31.),0.,cos(hmTime*1.31+position.y*7.+position.x*23.))*.0032*color.b*color.b;`,
  lights:direct('RE_Direct_Human_Hair',`
  vec3 L=directLight.direction,V=geometryViewDir;
  vec3 light=directLight.color/(1.+.10*max(directLight.color.r,max(directLight.color.g,directLight.color.b)));
  float under=hmBake.r*mix(.45,1.,hmStrand.g),ndl=dot(geometryNormal,L);
  float tl=dot(hmT,L),wrap=saturate((ndl+.42)/1.42);
  // Fibres face the light along their whole length, not as a sheet does.
  reflectedLight.directDiffuse+=light*under*wrap*mix(1.,sqrt(max(0.,1.-tl*tl)),.7)*material.diffuseColor*RECIPROCAL_PI*1.5;
  vec3 H=normalize(L+V);float shift=(hmStrand.b-.5)*.20;
  vec3 t1=normalize(hmT-geometryNormal*(.085-shift)),t2=normalize(hmT+geometryNormal*(.15+shift*1.3));
  float a=dot(t1,H),b=dot(t2,H);
  float s1=pow(max(0.,1.-a*a),110.),s2=pow(max(0.,1.-b*b),24.);
  float rimF=.35+.65*pow(1.-saturate(dot(V,L)*.5+.5),1.);
  float gate=saturate(ndl*1.1+.28)*under*under;
  reflectedLight.directSpecular+=light*gate*(vec3(.052,.050,.050)*s1*(.55+.9*hmStrand.r)+(material.diffuseColor*1.3+vec3(.0080,.0070,.0062))*s2)*rimF;
  float back=pow(saturate(dot(-V,L)),7.)*(1.-hmBake.r*.35);
  reflectedLight.directDiffuse+=light*back*(material.diffuseColor*.6+vec3(.0050,.0034,.0024))*mix(.4,1.,hmStrand.g);`),
  map:`{
    vec4 s=texture2D(map,vMapUv);
    // Smaller mips average the cover away; give it back.
    vec2 texel=vMapUv*vec2(2048.,1024.);s.a=saturate(s.a*(1.+.30*max(0.,log2(max(length(dFdx(texel)),length(dFdy(texel)))))));hmStrand=s;hmBake=vColor.rgb;
    float tone=saturate(s.r*.75+(hmBake.g-.5)*.7+.12);
    diffuseColor.rgb=diffuse*mix(vec3(.0056,.0056,.0064),vec3(.0215,.0200,.0200),tone*tone);
    diffuseColor.a=opacity*s.a;
  }`,
  setup:'hmT=hmAlong-normal*dot(hmAlong,normal)*.6;hmT=normalize(hmT+vec3(1e-6,0.,0.));',
  after:`{
    float under=hmBake.r*mix(.4,1.,hmStrand.g);
    reflectedLight.indirectDiffuse*=under*vec3(1.05,1.,.95);
    // The sky is mirrored as a band across the strands, not as on lacquer.
    vec3 R=normalize(hmT*dot(hmT,geometryViewDir)*-1.+geometryNormal*1.0);
    float band=pow(max(0.,1.-abs(dot(hmT,normalize(geometryViewDir+(viewMatrix*vec4(0.,1.,0.,0.)).xyz)))),3.);
    reflectedLight.indirectSpecular*=.20*under*under*(.35+1.3*band)*(.5+hmStrand.r);
  }`,
};

function wear(material,key,parts,uniforms={}){
  const previous=material.onBeforeCompile,name=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>`${name}|hm-${key}`;
  material.onBeforeCompile=function(shader,renderer){
    previous?.call(this,shader,renderer);
    Object.assign(shader.uniforms,uniforms);
    const declared=Object.keys(uniforms).map(u=>`uniform float ${u};\n`).join('');
    if(parts.vertexPars)shader.vertexShader=parts.vertexPars+shader.vertexShader.replace('#include <skinnormal_vertex>',parts.vertex);
    if(parts.sway)shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',parts.sway);
    let f=(parts.vertexPars?.includes('hmTime')?'':declared)+(parts.pars??'')+shader.fragmentShader;
    if(parts.lights)f=f.replace('#include <lights_physical_pars_fragment>',parts.lights);
    if(parts.map)f=f.replace('#include <map_fragment>',parts.map);
    // Baked shade is light, not pigment.
    if(!parts.pigment)f=f.replace('#include <color_fragment>','');
    f=f.replace('#include <lights_physical_fragment>',`#include <lights_physical_fragment>\n${parts.setup??''}`)
      .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>\n${parts.after??''}`);
    // The frame's own ambient shade works from flat facets of the depth image.
    // Close up those show; the shade baked with rays takes over (alpha is its share).
    if(parts.inside)f=f.replace('#include <opaque_fragment>',`${parts.inside}\n#include <opaque_fragment>`);
    if(parts.shaded!==undefined)f=f.replace('#include <opaque_fragment>',`#include <opaque_fragment>
      gl_FragColor.a=mix(${parts.shaded.toFixed(2)},.75,smoothstep(.8,4.5,length(vViewPosition)));`);
    shader.fragmentShader=f;
  };
  material.userData.rebirth=`human-${key}`;
  return material;
}

const dress={
  HM_skin(material){
    // Past parted lips one sees the inside of the cheeks, not through the head.
    Object.assign(material,{metalness:0,side:THREE.DoubleSide,forceSinglePass:true,shadowSide:THREE.BackSide});material.normalScale.setScalar(1);
    return wear(material,'skin',{...skin,inside:'if(!gl_FrontFacing){if(abs(dot(normalize(vNormal),normalize(vViewPosition)))<.35)discard;outgoingLight=vec3(.010,.0028,.0024);}'});
  },
  HM_moist(material){
    material.metalness=0;material.roughness=.2;material.envMapIntensity=.55;
    return wear(material,'moist',{pigment:true,after:'{float open=smoothstep(.02,.34,max(diffuseColor.r,diffuseColor.g));reflectedLight.indirectSpecular*=open*.7;reflectedLight.directSpecular*=open;/* behind the lips it is dim */reflectedLight.directDiffuse*=.42;reflectedLight.indirectDiffuse*=.30;}'});
  },
  HM_strand(material){
    Object.assign(material,{transparent:true,depthWrite:false,forceSinglePass:true,alphaTest:.02,envMapIntensity:.15,roughness:.62});
    material.map.colorSpace=THREE.NoColorSpace;
    return wear(material,'strand',{map:'{diffuseColor.rgb=diffuse*vec3(.0165,.0125,.0105);diffuseColor.a=opacity*saturate(texture2D(map,vMapUv).a*.98);}',after:'reflectedLight.indirectSpecular*=.12;reflectedLight.directSpecular*=.35;'});
  },
  HM_eye(material,shared){
    material.roughness=.075;material.metalness=0;material.envMapIntensity=.28;
    return wear(material,'eye',eye,{hmLid:shared.lid});
  },
  HM_hair(material){
    Object.assign(material,{side:THREE.DoubleSide,forceSinglePass:true,transparent:false,alphaTest:.5,depthWrite:true,metalness:0,roughness:.42});
    material.map.colorSpace=THREE.NoColorSpace;
    return wear(material,'hair',hair,humanClock);
  },
};

// H04 rest space, in metres. Bake the orbital occlusion lost under
// multiple soft lanterns into the skin's existing shade channel. Carried
// by the eyelid vertices through each blink, with no extra texture pass.
function shadeSockets(geometry){
  const p=geometry.attributes.position,c=geometry.attributes.color;
  if(!c||!p)return;
  for(let i=0;i<p.count;i++){
    const x=Math.abs(p.getX(i)),y=p.getY(i),z=p.getZ(i);
    if(z<.052||y<1.58||y>1.65)continue;
    const dx=x-.0315,dy=y-1.6136-.09*dx;
    const radial=(w,h,v)=>Math.exp(-((dx/w)**2+((dy-v)/h)**2));
    const orbit=.23*radial(.026,.011,.005)+.18*radial(.018,.004,.003)+.085*radial(.024,.009,-.007);
    c.setX(i,c.getX(i)*(1-orbit*THREE.MathUtils.smoothstep(z,.052,.074)));
  }
}

// Called once per loaded model, before it is cloned for the stage.
export function humanSurfaces(scene){
  const shared={lid:{value:0}},done=new Map();let hairMesh=null,found=false;
  scene.traverse(node=>{
    const m=node.isMesh&&node.material;
    if(!m||!dress[m.name])return;
    found=true;
    if(m.name==='HM_skin')shadeSockets(node.geometry);
    if(!done.has(m)){
      for(const map of [m.map,m.normalMap,m.roughnessMap])if(map)map.anisotropy=8;
      dress[m.name](m,shared);done.set(m,true);
    }
    node.userData.human=m.name.slice(3);
    if(m.name==='HM_hair')hairMesh=node;
    if(m.name==='HM_strand'){node.renderOrder=2;node.userData.shadowRole='receiver';}
  });
  if(hairMesh){
    // The soft edge of every lock: what the cut-out leaves over, blended.
    const {parent,geometry,skeleton,bindMatrix,material}=hairMesh,fringe=material.clone();
    fringe.name='HM_fringe';fringe.onBeforeCompile=material.onBeforeCompile;
    const key=material.customProgramCacheKey;
    Object.assign(fringe,{transparent:true,depthWrite:false,alphaTest:.03});
    const compile=material.onBeforeCompile;
    fringe.onBeforeCompile=function(shader,renderer){
      compile.call(this,shader,renderer);
      shader.fragmentShader=shader.fragmentShader.replace(/gl_FragColor\.a=mix[^;]+;/,'').replace('#include <alphatest_fragment>','#include <alphatest_fragment>\nif(hmStrand.a>=.5)discard;\ndiffuseColor.a=min(1.,diffuseColor.a*1.7);');
    };
    fringe.customProgramCacheKey=()=>`${key()}|fringe`;
    fringe.userData={...material.userData};
    const soft=new THREE.SkinnedMesh(geometry,fringe);
    soft.name='Seolo_hair_fringe';soft.bind(skeleton,bindMatrix);soft.renderOrder=3;soft.userData.human='fringe';soft.userData.shadowRole='receiver';
    parent.add(soft);
  }
  if(found)scene.userData.human=true;
  return found;
}
