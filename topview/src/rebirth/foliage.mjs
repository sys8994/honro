import {frost} from './frost.mjs';
import {filterEnvironmentShadow} from './shadow-filter.mjs';
import {THREE} from '../../characters/world-api.mjs';
import {windBend} from '../world3d-environment-particles.mjs';

// Leaves, needles and grass: wind, light through thin blades, crown occlusion.
// Vertex colour carries R occlusion, G sway, B hue.
// XZ in render space is XY on the field. rbWind holds bend, clock and
// exposure. In rbAir, xy is distance carried and zw the slower plume lean.
// What is left of a lamp behind paper when the sun is on the other side of it: 1 after dark.
export const lamplit={rbLamp:{value:1}};
export const wind={rbWind:{value:new THREE.Vector4(.82,.57,0,1)},rbAir:{value:new THREE.Vector4()}};

// One history per attached field. Material uniforms are shared by the live
// renderer, so restore all components even after a visit to another map.
export function fieldBreeze(sheltered){
  let last,x=0,y=0,dx=0,dy=0,smokeX=0,smokeY=0;
  return (time,speed,exposure)=>{
    // b.wind acts along world X. The aim dial also includes the selected
    // projectile's response, drafts, gravity and local forces. None belongs
    // here. A camp without a battle keeps its own evening breeze.
    const field=Number.isFinite(speed);
    const targetX=field?windBend(speed):sheltered?0:.82;
    const targetY=field||sheltered?0:.57;
    const dt=time-last;
    last=time;
    if(!(dt>=0)||time===0){
      x=targetX;y=targetY;dx=dy=0;
      smokeX=x*exposure;smokeY=y*exposure;
    }else if(dt){
      const bend=1-Math.exp(-dt*7),trail=1-Math.exp(-dt*3);
      x+=(targetX-x)*bend;y+=(targetY-y)*bend;
      // Integrate once, never multiply the new heading by the age of the
      // level. A reversal must not transport old leaves across the field.
      dx+=x*exposure*dt;dy+=y*exposure*dt;
      smokeX+=(x*exposure-smokeX)*trail;smokeY+=(y*exposure-smokeY)*trail;
    }
    wind.rbWind.value.set(x,y,time,exposure);
    wind.rbAir.value.set(dx,dy,smokeX,smokeY);
  };
}
const weights=new WeakMap();
// Bound the wind term after the transpose(place) and forward transform.
// The squared Frobenius norm bounds both rotations and non-uniform scales.
export function needleMargin(mesh,slot){
  const color=mesh.geometry.attributes.color;
  if(!color||!mesh.matrixWorld.equals(identity))return Infinity;
  let weight=weights.get(color);
  if(weight===undefined){
    weight=0;
    for(let i=0;i<color.count;i++)weight=Math.max(weight,Math.abs(color.getY(i)));
    weights.set(color,weight);
  }
  const a=mesh.instanceMatrix.array,i=slot*16;
  const x=a[i]**2+a[i+1]**2+a[i+2]**2;
  const sum=x+a[i+4]**2+a[i+5]**2+a[i+6]**2+a[i+8]**2+a[i+9]**2+a[i+10]**2;
  const v=wind.rbWind.value;
  // A batch may have been built at a lull. Bound the whole turn.
  const push=1.23*Math.hypot(1,.12)+.122;
  return .01+sum/Math.max(x,1e-4)*push*mesh.windMargin*Math.abs(v.w)*weight;
}
const identity=new THREE.Matrix4();

// Dense, overlapping needle cards spend much more time lighting hidden
// fragments than transforming vertices. Reuse the final colour shader
// through its alpha and cutaway tests, including wind and trunk deformation.
// Three calls the material hook after computing this draw's model-view matrix.
export function primeNeedles(material){
  const depth=material.clone();
  depth.colorWrite=false;
  // Link the exact same program for both draws. Compiling a stripped-down
  // fragment shader can change varying packing and subpixel alpha coverage.
  const compile=material.onBeforeCompile,key=material.customProgramCacheKey();
  depth.customProgramCacheKey=material.customProgramCacheKey=()=>key+'|needle-depth';
  depth.onBeforeCompile=material.onBeforeCompile=function(shader,renderer){
    compile.call(this,shader,renderer);
    shader.uniforms.rbDepthOnly={value:this===depth};
    shader.fragmentShader='uniform bool rbDepthOnly;\n'+shader.fragmentShader.replace(
      '#include <roughnessmap_fragment>',
      'if(rbDepthOnly){gl_FragColor=vec4(0.);return;}\n#include <roughnessmap_fragment>');
  };
  material.onBeforeRender=(renderer,scene,camera,geometry,mesh,group)=>{
    material.depthFunc=depth.depthFunc;
    if(!mesh.count||!material.depthWrite||material.transparent||scene.overrideMaterial)return;
    // Keep small projected batches on the single-pass path. The switch
    // only controls redundant shading, never the geometry or the opacity.
    const sphere=mesh.boundingSphere;
    if(sphere&&camera.isPerspectiveCamera&&sphere.center.distanceTo(camera.position)>
      sphere.radius*camera.projectionMatrix.elements[5]*2.25)return;
    renderer.renderBufferDirect(camera,scene,geometry,depth,mesh,group);
    material.depthFunc=THREE.EqualDepth;
  };
  material.addEventListener('dispose',()=>depth.dispose());
  return depth;
}
// Where grass is young while the hills around it are bleached: x, y, radius, 1/soft.
export const spring={rbSpring:{value:new THREE.Vector4(0,0,-1e4,1)}};

// How many walkers a sown stand can open round at once.
export const TREADS=14;
export const backlight=`
#include <lights_physical_pars_fragment>
void RE_Direct_Leaf(const in IncidentLight directLight,const in vec3 geometryPosition,const in vec3 geometryNormal,const in vec3 geometryViewDir,const in vec3 geometryClearcoatNormal,const in PhysicalMaterial material,inout ReflectedLight reflectedLight){
  RE_Direct_Physical(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
  float back=saturate(dot(-geometryNormal,directLight.direction)*.8+.2);
  float through=pow(saturate(dot(-geometryViewDir,directLight.direction)),5.);
  reflectedLight.directDiffuse+=directLight.color*material.diffuseColor*RB_THIN*(back*.30+through*1.15)*RECIPROCAL_PI;
}
#undef RE_Direct
#define RE_Direct RE_Direct_Leaf
`;

export function foliageMaterial(material,{sway=.10,thin=vec(1.25,1.15,.62),tint=null,fade=0,key='leaf',cutoff=.42,blade=false,coat='',parting=false,uniforms:more=null}={}){
  const {onBeforeCompile}=material,previous=material.customProgramCacheKey();
  material.vertexColors=false;
  material.side=THREE.DoubleSide;material.forceSinglePass=true;
  material.transparent=false;material.alphaTest=blade?0:cutoff;material.alphaToCoverage=false;
  material.metalness=0;
  material.rbSway=sway;
  const uniforms={rbSway:{value:sway},rbFade:{value:fade},rbTint:{value:tint??new THREE.Color(1,1,1)}};
  material.customProgramCacheKey=()=>`${previous}|rb-${key}-${fade>0}`;
  material.onBeforeCompile=function(shader,renderer){
    onBeforeCompile?.call(this,shader,renderer);
    filterEnvironmentShadow(shader);
    Object.assign(shader.uniforms,wind,uniforms,blade?{...spring,...frost}:null,more??{});
    shader.vertexShader=`attribute vec3 color;varying vec3 vRbLeaf;varying float vRbShade;varying vec2 vRbField;uniform vec4 rbWind;uniform float rbSway,rbFade;${parting?`uniform vec4 rbTread[${TREADS}];`:''}\n`+shader.vertexShader
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        vRbLeaf=color;
        {
          mat4 place=modelMatrix;
          #ifdef USE_INSTANCING
            place=modelMatrix*instanceMatrix;
          #endif
          vec3 root=place[3].xyz;
          vec3 spot=(place*vec4(transformed,1.)).xyz;
          float t=rbWind.z,gust=.55+.45*sin(t*.31+root.x*.045+root.z*.06);
          float w=sin(t*1.25+root.x*.42+root.z*.31)*.42+sin(t*2.7+spot.x*1.3+spot.z*1.1+color.b*6.)*.20+.61;
          vec3 push=vec3(rbWind.x,-.12,rbWind.y)*w*gust+vec3(sin(t*5.3+spot.x*7.+color.b*9.),cos(t*4.7+spot.z*6.),sin(t*6.1+spot.y*7.))*.07;
          float scale=length(place[0].xyz);
          transformed+=transpose(mat3(place))*push*(rbSway*rbWind.w*color.g/max(scale*scale,1e-4));
          ${parting?`// A sown stand opens round whoever walks through it.
          for(int i=0;i<${TREADS};i++){
            vec2 gap=spot.xz-rbTread[i].xy;float away=length(gap),bent=rbTread[i].w*(1.-smoothstep(rbTread[i].z*.55,rbTread[i].z*1.7,away))*smoothstep(.04,.34,transformed.y);
            transformed+=transpose(mat3(place))*vec3(gap.x,0.,gap.y)*(bent*.24/max(away*scale*scale,1e-3));
            transformed.y*=1.-.42*bent;
          }`:''}
          // Low growth ends at its horizon, and lies down where a lens stands in it.
          ${fade>0?`float d=distance(root,cameraPosition);
          transformed*=smoothstep(.55,1.9,d)*(1.-smoothstep(rbFade*.78,rbFade,d));`:''}
          vRbField=root.xz;
          vRbShade=fract(sin(dot(floor(root.xz*3.),vec2(12.9898,78.233)))*43758.5453);
        }`);
    shader.fragmentShader=`varying vec3 vRbLeaf;varying float vRbShade;varying vec2 vRbField;uniform vec3 rbTint;${blade?'uniform vec4 rbSpring;uniform vec4 rbFrost;':''}\n#define RB_THIN vec3(${thin.map(v=>v.toFixed(3))})\n`+shader.fragmentShader
      .replace('#include <lights_physical_pars_fragment>',backlight)
      .replace('#include <map_fragment>',blade?`
        {
          // Late-autumn hill grass: olive low growth, straw drifts, bleached tips.
          vec2 f=vRbField;
          float drift=.5+.5*sin(f.x*.21+sin(f.y*.17+1.3)*1.7)*sin(f.y*.19-sin(f.x*.13)*1.4);
          float dry=clamp(vRbLeaf.b*.75+drift*.42+vRbShade*.22-.06,0.,1.);
          vec3 fresh=mix(vec3(.056,.058,.025),vec3(.116,.114,.045),vRbLeaf.r);
          vec3 straw=mix(vec3(.090,.068,.032),vec3(.215,.168,.080),vRbLeaf.r);
          float ripe=dry*dry*(3.-2.*dry);
          // Far blades are thinner than a pixel: they settle into the tone of the meadow.
          diffuseColor.rgb=mix(mix(fresh,straw,ripe),mix(vec3(.084,.082,.034),vec3(.140,.112,.052),ripe),smoothstep(9.,30.,length(vViewPosition))*.68)*rbTint;
          float young=clamp((rbSpring.z-distance(f,rbSpring.xy))*rbSpring.w,0.,1.);
          if(young>0.){
            // New blades: deep at the root, lit yellow-green at the tip, in slow drifts.
            vec3 root_=mix(vec3(.030,.072,.016),vec3(.052,.092,.018),drift),tip_=mix(vec3(.112,.205,.034),vec3(.205,.262,.052),drift*.7+vRbLeaf.b*.3);
            vec3 blade_=mix(root_,tip_,smoothstep(.25,1.,vRbLeaf.r));
            diffuseColor.rgb=mix(diffuseColor.rgb,mix(blade_,mix(vec3(.066,.124,.026),vec3(.112,.160,.034),drift),smoothstep(9.,30.,length(vViewPosition))*.6),young);
          }
          {${coat}}
          diffuseColor.rgb=mix(diffuseColor.rgb,rbFrost.yzw,min(.8,rbFrost.x*1.1)*smoothstep(.45,1.,vRbLeaf.r));
        }`:`#include <map_fragment>
        diffuseColor.rgb*=rbTint*mix(vec3(.84,.92,.96),vec3(1.16,1.05,.86),vRbLeaf.b*.6+vRbShade*.4);`)
      // A mip chain thins alpha with distance. Widen the cut instead of losing the crown.
      .replace('#include <normal_fragment_begin>',blade?`#include <normal_fragment_begin>
        normal=normalize(vNormal);nonPerturbedNormal=normal;`:`#include <normal_fragment_begin>
        // Soft crown normals hold for both faces of a leaf: no dark reverse at the edges.
        normal=normalize(vNormal);nonPerturbedNormal=normal;
        #ifdef USE_NORMALMAP_TANGENTSPACE
          tbn[2]=normal;
        #endif`)
      .replace('#include <alphatest_fragment>',blade?'#include <alphatest_fragment>':`
        {
          vec2 texels=vMapUv*vec2(textureSize(map,0));
          float level=max(0.,.5*log2(max(dot(dFdx(texels),dFdx(texels)),dot(dFdy(texels),dFdy(texels)))));
          diffuseColor.a*=1.+min(level,5.)*.22;
        }
        #include <alphatest_fragment>`)
      .replace('#include <aomap_fragment>',`
        {float leafShade=mix(.66,1.,vRbLeaf.r);reflectedLight.indirectDiffuse*=leafShade;reflectedLight.indirectSpecular*=leafShade*.7;reflectedLight.directDiffuse*=mix(.72,1.,vRbLeaf.r);reflectedLight.directSpecular*=${blade?'.55':'.26'};}`)
      // How much of the screen-space occlusion this surface still takes.
      .replace('#include <dithering_fragment>',`gl_FragColor.a=${blade?'.3':'.6'};`);
  };
  return material;
}
function vec(...a){return a;}
