import {THREE} from '../../../characters/world-api.mjs';
import {invalidateStaticShadows,propShadowLayer} from '../../world3d-shadow.mjs';
import {backlight,foliageMaterial,wind} from '../foliage.mjs';
import {seeded} from '../ground.mjs';
import {layOn} from './hero-ground.mjs';

// The sacred zelkova of the crest: wood in three tiers, a crown of instanced
// sprays, straw rope, old cloth, and leaves that never stop coming down.
const {Color,Matrix4,Quaternion,Vector3,Vector4,MathUtils:{clamp,smoothstep}}=THREE;
const cellSize=[.25,682/2048];
// The figures there are. `step`: metres to the middle and the far tier; `foot`:
// from where to where the wood settles on the ground, out from the axis and up;
// `open`: how high a limb must be to make way for a lens above the player.
const figures={
  zelkova:{glb:'pass/dangsan.glb',rows:'pass/dangsan-leaves.bin',leaf:'pass/zelkova_leaf',step:[25,58],centre:[.2,6.4,-.1],bound:[.2,8.4,0,13.4],heart:5,foot:[.7,1.9,1.7],open:[3.1,4.4],thin:[1.55,.95,.42],sway:.085},
  ginkgo:{glb:'act1/ginkgo.glb',rows:'act1/ginkgo-leaves.bin',limbs:'act1/ginkgo-limbs.json',leaf:'act1/ginkgo_leaf',step:[46,88],centre:[0,12.5,0],bound:[0,15.5,0,23],heart:12,foot:[1.5,3.4,2.2],open:[5.0,6.6],thin:[1.45,1.16,.34],sway:.06},
};
const phone=()=>typeof matchMedia==='function'&&matchMedia('(pointer: coarse)').matches;

// Whatever stands between a high lens and the ground round the player opens
// up: sprays draw back to their twigs, limbs are cut out, the shadow remains.
const veilPars=`uniform vec4 crownFocus;
  float crownVeil(vec3 p){
    float near=1.-smoothstep(1.4,3.2,distance(p,cameraPosition));
    if(crownFocus.w<=0.)return near;
    float drop=cameraPosition.y-p.y;
    if(drop<.05)return max(near,crownFocus.w);
    vec3 ground=cameraPosition+(p-cameraPosition)*((cameraPosition.y-crownFocus.y)/drop);
    return max(near,crownFocus.w*(1.-smoothstep(10.,15.,distance(ground.xz,crownFocus.xz))));
  }
`;

// Old cloth: every strip hangs from its own knot. `focus` lets a crown's
// strips open with it; without one they only leave the lens.
export function clothMaterial(binder,focus=null){
  const cloth=binder.material('HR_hemp').clone(),uniforms=focus??{crownFocus:{value:new Vector4(0,0,0,0)}};
  cloth.name='HR_strip';cloth.color.setRGB(1,1,1);cloth.userData={rbDressed:true};cloth.side=THREE.DoubleSide;cloth.roughness=1;
  cloth.customProgramCacheKey=()=>'rebirth-vow-cloth';
  cloth.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms,wind);
    shader.vertexShader='attribute vec3 _sway;varying float vHidden;uniform vec4 rbWind;\n'+veilPars+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      {
        float s=_sway.x,ph=_sway.y*6.2832,slack=_sway.z,t=rbWind.z;
        vec3 knot=(modelMatrix*vec4(position+vec3(0.,s,0.),1.)).xyz;
        float gust=.55+.45*sin(t*.31+knot.x*.045+knot.z*.06),lift=(.10+.24*gust*gust+.05*sin(t*1.1+ph))*rbWind.w*slack;
        vec2 down=vec2(rbWind.x,rbWind.y),side=vec2(-down.y,down.x);
        float run=min(s*.92,lift*pow(s,1.55));
        float wave=sin(s*3.4-t*2.9+ph)*.050*s*slack*(.5+gust),shiver=sin(s*8.-t*6.3+ph*2.)*.012*s*slack*gust;
        vec3 push=vec3(down.x*(run+shiver)+side.x*wave,s-sqrt(max(s*s-run*run*dot(down,down),0.)),down.y*(run+shiver)+side.y*wave);
        transformed+=transpose(mat3(modelMatrix))*push;
        vHidden=crownVeil(knot);
      }`);
    shader.fragmentShader='#define RB_THIN vec3(.95,.86,.70)\nvarying float vHidden;\n'+shader.fragmentShader.replace('#include <alphatest_fragment>','#include <alphatest_fragment>\nif(vHidden>.45)discard;').replace('#include <lights_physical_pars_fragment>',backlight);
  };
  return cloth;
}

export async function loadTree(kind='zelkova'){
  const figure=figures[kind],base='../../../assets/rebirth/',url=n=>new URL(base+n,import.meta.url).href;
  const texture=async(name,srgb)=>{const t=await new THREE.TextureLoader().loadAsync(url(name));t.flipY=false;t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.anisotropy=8;return t;};
  const {loadModels}=await import('../cover.mjs');
  const [models,rows,map,normalMap]=await Promise.all([loadModels(figure.glb),fetch(url(figure.rows)).then(r=>{if(!r.ok)throw Error('leaves '+r.status);return r.arrayBuffer();}),texture(figure.leaf+'.webp',true),texture(figure.leaf+'_n.webp',false)]);
  return {models,rows:new Int16Array(rows),map,normalMap,figure,kind,limbs:figure.limbs?await fetch(url(figure.limbs)).then(r=>r.json()):[]};
}

// A spray of leaf, cupped and drooping a little; foot at the origin, tip up.
function card(columns,lines,grow=1){
  const p=[],uv=[],n=[],c=[],index=[];
  for(let j=0;j<=lines;j++)for(let i=0;i<=columns;i++){
    const u=i/columns,v=j/lines,x=(u-.5)*.75*grow,fold=.34*Math.abs(x)+.16*v*v;
    p.push(x,v*grow,fold);uv.push(u,1-v);
    n.push(...new Vector3(-(x<0?-.34:x>0?.34:0),-.26*v,1).normalize());c.push(.62+.38*v,v**1.3,seeded(i,j,5));
  }
  for(let j=0;j<lines;j++)for(let i=0;i<columns;i++){const a=j*(columns+1)+i,b=a+columns+1;index.push(a,a+1,b+1,a,b+1,b);}
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex(index);
  return g;
}

// Another village's tree is the same wood in another build: `scale` its size,
// `tone` the year its leaves turned in, `share` how much of them still hangs.
// `plain`: a tree nobody ever prayed to, without stones, straw rope and cloth; it may stand beside the other.
// `litter:false`: nothing has fallen yet, and nothing falls.
export function createTree({models,rows,map,normalMap,figure,kind},{binder,look,ground,at,yaw=0,scale=1,tone=[1,1,1],share=1,plain=false,litter=true}){
  const {step}=figure,centre=new Vector3(...figure.centre),group=new THREE.Group(),owned=[],own=r=>{owned.push(r);return r;};group.name='REBIRTH sacred tree';
  const foot=ground.height(at[0],at[1]);
  group.position.set(at[0],foot,at[1]);group.rotation.y=yaw;group.scale.setScalar(scale);group.updateMatrixWorld(true);
  const uniforms={crownFocus:{value:new Vector4()},crownOpen:{value:new THREE.Vector2(...figure.open)}},small=phone();
  const patch=(material,key,change)=>{
    const inner=material.onBeforeCompile,was=material.customProgramCacheKey();
    material.customProgramCacheKey=()=>was+'|'+key;
    material.onBeforeCompile=function(shader,renderer){inner?.call(this,shader,renderer);Object.assign(shader.uniforms,uniforms,wind);change(shader);};
    return material;
  };

  // ---------------------------------------------------------------- wood
  const skins=new Map();
  function skin(name){
    if(skins.has(name))return skins.get(name);
    let m=own(binder.material(name).clone());m.userData={rbDressed:true};
    if(name==='HR_strip'||name==='HR_cloth')m.side=THREE.DoubleSide;
    if(!m.side&&name!=='HR_rock'){
      const base=binder.material(name);m.onBeforeCompile=base.onBeforeCompile;m.customProgramCacheKey=base.customProgramCacheKey;
      patch(m,'crown-wood-'+kind,shader=>{
        shader.vertexShader='varying vec3 vCrown;varying float vRise;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvCrown=(modelMatrix*vec4(transformed,1.)).xyz;vRise=position.y;');
        shader.fragmentShader='varying vec3 vCrown;varying float vRise;uniform vec2 crownOpen;\n'+veilPars+shader.fragmentShader.replace('#include <alphatest_fragment>',`#include <alphatest_fragment>
          {
            float open=crownVeil(vCrown)*smoothstep(crownOpen.x,crownOpen.y,vRise);
            if(open>0.&&fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))<open*1.02)discard;
          }`);
      });
    }
    skins.set(name,m);return m;
  }
  // Roots follow the real slope, however it was finally cut.
  const settled=new Set(),v=new Vector3();
  function settle(geometry){
    if(settled.has(geometry))return geometry;
    const g=geometry,p=g.getAttribute('position');settled.add(g);
    for(let i=0;i<p.count;i++){
      const y=p.getY(i);if(y>figure.foot[2])continue;
      v.fromBufferAttribute(p,i);const r=Math.hypot(v.x,v.z);v.applyMatrix4(group.matrixWorld);
      const d=clamp(ground.height(v.x,v.z)-foot,-1.3,1.3)*(1-smoothstep(y,.45,figure.foot[2]))*smoothstep(r,figure.foot[0],figure.foot[1]);
      p.setY(i,y+d/scale);
    }
    p.needsUpdate=true;g.computeBoundingSphere();return g;
  }
  const tiers=[[],[],[]],finish=(mesh,name)=>{mesh.name='REBIRTH tree '+name;mesh.raycast=()=>{};mesh.matrixAutoUpdate=false;mesh.updateMatrixWorld(true);return mesh;};
  const mesh=(geometry,material,name)=>{const m=finish(new THREE.Mesh(geometry,material),name);m.castShadow=false;m.receiveShadow=true;group.add(m);return m;};
  for(const key of ['wood','rods'])for(const [tier,parts] of (models.get(key)??[]).entries())for(const {geometry:shape,material} of parts??[]){
    if(plain&&material.name==='HR_rock')continue;
    const geometry=plain&&key==='wood'?own(shape.clone()):shape;
    if(key==='wood')settle(geometry);
    tiers[tier].push(mesh(geometry,skin(material.name),key));
  }
  // The stones and rope serve two tiers; the far one is only a figure.
  for(const m of tiers[0].filter(m=>m.material.name==='HR_rock'))tiers[1].push(m);
  for(const {geometry,material} of plain?[]:models.get('rope')?.[0]??[])if(material.name!=='HR_strip'){const m=mesh(geometry,skin(material.name),'straw rope');tiers[0].push(m);tiers[1].push(m);}

  // -------------------------------------------------------------- shadows
  const caster=(geometry,material)=>{const m=finish(new THREE.Mesh(geometry,material),'shade');m.castShadow=true;m.receiveShadow=false;m.layers.set(propShadowLayer);group.add(m);return m;};
  for(const key of ['wood','rods'])for(const {geometry,material} of models.get(key)?.[1]??[])if(!plain||material.name!=='HR_rock')caster(geometry,skin(material.name));
  for(const m of tiers[0].filter(m=>m.material.name==='HR_rock'))caster(m.geometry,m.material);

  // --------------------------------------------------------------- crown
  const count=rows.length/12|0,places=new THREE.InstancedBufferAttribute(new Float32Array(count*16),16),tints=new THREE.InstancedBufferAttribute(new Float32Array(count*3),3),cells=new THREE.InstancedBufferAttribute(new Float32Array(count*2),2);
  {
    const m=new Matrix4(),q=new Quaternion(),s=new Vector3(),p=new Vector3();
    for(let i=0;i<count;i++){
      const r=rows.subarray(i*12,i*12+12);
      q.set(r[3],r[4],r[5],r[6]).normalize();s.setScalar(r[7]/8192);p.set(r[0]/1000,r[1]/1000,r[2]/1000);
      m.compose(p,q,s).toArray(places.array,i*16);cells.setXY(i,(r[8]%4)*cellSize[0],(r[8]>>2)*cellSize[1]);tints.setXYZ(i,r[9]/8192*tone[0],r[10]/8192*tone[1],r[11]/8192*tone[2]);
    }
  }
  const cellUv=s=>s.replace('#include <uv_vertex>',`#include <uv_vertex>
    vMapUv=uv*vec2(${cellSize[0]},${cellSize[1].toFixed(6)})+leafCell;
    #ifdef USE_NORMALMAP
      vNormalMapUv=vMapUv;
    #endif`);
  const leaf=own(new THREE.MeshStandardMaterial({name:'RB_foliage_'+kind,map,normalMap,roughness:.72,metalness:0}));
  leaf.normalScale.set(.75,-.75);leaf.userData.rbDressed=true;
  foliageMaterial(leaf,{sway:figure.sway,thin:figure.thin,cutoff:.40,key:kind});
  patch(leaf,'crown-leaf-'+kind,shader=>{
    shader.vertexShader='attribute vec2 leafCell;\n'+veilPars+cellUv(shader.vertexShader)
      .replace('#include <defaultnormal_vertex>',`#include <defaultnormal_vertex>
        {
          // Lit as one round crown, not as a deck of cards.
          vec3 bulk=normalize(normalMatrix*(instanceMatrix[3].xyz-vec3(${centre.x.toFixed(2)},${centre.y.toFixed(2)},${centre.z.toFixed(2)})));
          if(dot(transformedNormal,bulk)<0.)transformedNormal=-transformedNormal;
          transformedNormal=normalize(normalize(transformedNormal)*.55+bulk*.62);
        }`)
      .replace('#include <project_vertex>','transformed*=1.-crownVeil((modelMatrix*instanceMatrix[3]).xyz);\n#include <project_vertex>');
    // Seen along its edge a card is no spray at all: let the sky through.
    shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>',`
      {vec3 flat_=cross(dFdx(vViewPosition),dFdy(vViewPosition));diffuseColor.a*=smoothstep(.12,.60,abs(dot(normalize(flat_),normalize(vViewPosition))))*.86+.14;}
      #include <alphatest_fragment>`);
  });
  const leafDepth=own(new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map,alphaTest:.45,side:THREE.DoubleSide}));
  leafDepth.customProgramCacheKey=()=>'crown-depth';
  leafDepth.onBeforeCompile=shader=>{shader.vertexShader='attribute vec2 leafCell;\n'+cellUv(shader.vertexShader);};
  const crowns=[],sprays=(geometry,share,name)=>{
    geometry.setAttribute('leafCell',cells);own(geometry);
    const m=finish(new THREE.InstancedMesh(geometry,leaf,0),name);
    m.instanceMatrix=places;m.instanceColor=tints;m.count=Math.round(count*share);m.castShadow=false;m.receiveShadow=true;m.userData.share=share;crowns.push(m);
    m.boundingSphere=new THREE.Sphere(new Vector3(...figure.bound),figure.bound[3]);group.add(m);return m;
  };
  const thin=(small?.62:1)*share,stout=small?1.18:1;
  tiers[0].push(sprays(card(2,small?2:4,stout),thin,'crown'));
  tiers[1].push(sprays(card(2,small?1:2,stout),thin,'crown'));
  tiers[2].push(sprays(card(1,1,1.36),.52*share,'crown'));
  const shade=sprays(card(1,2,1.03),(small?.6:1)*share,'crown shade');shade.castShadow=true;shade.receiveShadow=false;shade.layers.set(propShadowLayer);shade.customDepthMaterial=leafDepth;

  // --------------------------------------------------------------- cloth
  const cloth=own(clothMaterial(binder,uniforms));
  for(const [tier,parts] of (plain?[]:models.get('cloth')??[]).entries())for(const {geometry} of parts??[]){
    const m=mesh(geometry,cloth,'cloth');if(tier)tiers[2].push(m);else{tiers[0].push(m);tiers[1].push(m);}
  }
  for(const {geometry,material} of plain?[]:models.get('rope')?.[0]??[])if(material.name==='HR_strip'){const m=mesh(geometry,cloth,'paper');tiers[0].push(m);tiers[1].push(m);}

  // -------------------------------------------------------------- litter
  const bed=own(new THREE.MeshStandardMaterial({name:'RB_foliage_zelkova_bed',map,normalMap,roughness:.9,metalness:0}));
  bed.color.setRGB(...tone);bed.normalScale.set(.6,-.6);bed.userData.rbDressed=true;foliageMaterial(bed,{sway:0,thin:[.3,.2,.1],cutoff:.36,key:'zelkova-bed'});
  const carpet=litter?(()=>{
    const spots=[],beds=small?30:52;
    for(let k=0;k<beds;k++){
      const a=k*2.39996+1.1*seeded(k,1,71),r=1.5+7.4*((k+.5)/beds)**.72*(.7+.6*seeded(k,2,71));v.set(Math.cos(a)*r-.6,0,Math.sin(a)*r+.5).applyMatrix4(group.matrixWorld);
      spots.push({x:v.x,y:v.z,size:1.5+1.0*seeded(k,3,71),spin:seeded(k,4,71)*6.2832,tone:.72+.5*seeded(k,5,71),hue:seeded(k,6,71)});
    }
    const m=finish(new THREE.Mesh(own(layOn(ground,spots,[.5,2*cellSize[1],.75,2*cellSize[1]+.25])),bed),'fallen leaves');m.receiveShadow=true;return m;
  })():null;
  if(carpet){tiers[0].push(carpet);tiers[1].push(carpet);}

  // ------------------------------------------------------- falling leaves
  const fall=litter?(()=>{
    const total=small?46:96,g=own(new THREE.InstancedBufferGeometry()),seed=new Float32Array(total*4);
    for(let i=0;i<seed.length;i++)seed[i]=seeded(i,9,433);
    g.setAttribute('position',new THREE.Float32BufferAttribute([-.5,-.5,.08,.5,-.5,.08,.5,.5,-.02,-.5,.5,-.02],3));g.setAttribute('uv',new THREE.Float32BufferAttribute([0,1,1,1,1,0,0,0],2));g.setIndex([0,1,2,0,2,3]);
    g.setAttribute('seed',new THREE.InstancedBufferAttribute(seed,4));g.instanceCount=total;
    const m=own(new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{...wind,...uniforms,carry:{value:new THREE.Vector2()},leaf:{value:map},tone:{value:new Vector3(...tone)},air:look.fog.fogColor,glow:look.fog.fogGlow,sunDir:look.fog.sunDir},vertexShader:`
      ${veilPars}uniform vec4 rbWind;uniform vec2 carry;attribute vec4 seed;varying vec2 vAt;varying float vLight;uniform vec3 sunDir;
      void main(){
        float a=seed.x*6.2832,r=sqrt(seed.y)*8.6,top=4.6+7.8*seed.z*(1.-.35*seed.y),pace=.42+.30*seed.w,span=top/pace+4.;
        float life=mod(rbWind.z+seed.z*97.+seed.x*31.,span)*pace,y=top-life;
        float swing=rbWind.z*(1.0+.7*seed.w)+seed.x*40.;
        vec3 at=vec3(cos(a)*r-.6,max(y,.05),sin(a)*r*.82);
        at.xz+=vec2(sin(swing),cos(swing*.83))*.34*step(.06,y);
        float roll=swing*1.6*step(.06,y)+seed.y*20.,tip=mix(1.45,sin(swing*1.3)*1.1,step(.06,y));
        mat3 turn=mat3(cos(roll),0.,sin(roll),0.,1.,0.,-sin(roll),0.,cos(roll))*mat3(1.,0.,0.,0.,cos(tip),-sin(tip),0.,sin(tip),cos(tip));
        vec3 world=(modelMatrix*vec4(at,1.)).xyz;
        world.xz+=carry*min(life,top)*(.30+.22*sin(a));
        float keep=smoothstep(0.,.35,life)*(1.-smoothstep(top+2.6,top+4.*pace,life))*smoothstep(.7,1.6,distance(world,cameraPosition));
        world+=turn*position*(.115+.05*seed.w)*keep;
        vAt=(uv+vec2(mod(floor(seed.w*16.),2.),floor(seed.y*1.999)))*vec2(.125,.125)+vec2(.75,${(2*cellSize[1]).toFixed(6)});
        vec3 n=turn*vec3(0.,0.,1.),look=normalize(world-cameraPosition);
        vLight=.42+.58*abs(dot(n,sunDir))+1.5*pow(max(0.,dot(look,sunDir)),4.);
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,fragmentShader:`varying vec2 vAt;varying float vLight;uniform sampler2D leaf;uniform vec3 air,glow,tone;
      void main(){vec4 c=texture2D(leaf,vAt);if(c.a<.4)discard;gl_FragColor=vec4(c.rgb*tone*(air*2.6+glow*1.5)*vLight,1.);}`}));
    const leaves=finish(new THREE.Mesh(g,m),'falling leaves');leaves.frustumCulled=false;group.add(leaves);return leaves;
  })():null;

  const heart=new Vector3(centre.x,figure.heart,centre.z).applyMatrix4(group.matrixWorld),shown=new Set(),lens=new Vector3(Infinity,0,0);let level=-1,veil=0,last=0;
  function show(next){
    level=next;const on=new Set(tiers[next]);
    for(const list of tiers)for(const m of list)m.visible=on.has(m);
  }
  show(0);
  return {
    group,carpet,heart,uniforms,leaf:{map,normalMap,material:bed,cell:[.125,.125,.75,2*cellSize[1]]},get level(){return level;},
    // `above`: where the player stands when the tactical lens looks down.
    update(time,camera,above){
      const d=camera.position.distanceTo(heart),bias=small?.72:1,slack=1.6;
      let next=d<step[0]*bias?0:d<step[1]*bias?1:2;
      if(level>=0&&next!==level&&Math.abs(d-step[Math.min(next,level)]*bias)<slack)next=level;
      if(next!==level)show(next);
      const dt=clamp(time-last,0,.1);last=time;
      const reach=above?Math.hypot(above.x-heart.x,above.z-heart.z):99,want=above&&reach<28?1:0;
      // A cut to another lens finds the crown whole, or already open.
      const cut=!(lens.distanceToSquared(camera.position)<16);lens.copy(camera.position);
      veil=cut?want:clamp(veil+clamp(want-veil,-dt*3.2,dt*3.2),0,1);
      if(above)uniforms.crownFocus.value.set(above.x,above.y,above.z,veil);else uniforms.crownFocus.value.w=veil;
      if(fall){
        // Falling leaves retain the preceding wind over the descent. Wind
        // lives in world space even when the tree was planted at an angle.
        const carry=fall.material.uniforms.carry.value,air=wind.rbWind.value;
        const rate=air.z===0?1:dt*.45;
        carry.x+=(air.x*air.w*scale-carry.x)*rate;
        carry.y+=(air.y*air.w*scale-carry.y)*rate;
        fall.visible=d<62;
      }
    },
    // From how low down the wood opens to a high lens: to the roots, for whoever has gone round behind it.
    part(v){const [a,z]=figure.open;uniforms.crownOpen.value.set(a+(.55-a)*v,z+(1.5-z)*v);},
    // How much of the crown still hangs, 0..1 of what was there.
    hang(left){for(const m of crowns)m.count=Math.round(count*m.userData.share*left);},
    shadowsReady(){if(group.parent)invalidateStaticShadows(group.parent);},
    stats:()=>({level,triangles:tiers[level].reduce((s,m)=>s+(m.geometry.index.count/3)*(m.isInstancedMesh?m.count:1),0)}),
    dispose(){for(const r of owned)r.dispose();map.dispose();normalMap.dispose();for(const levels of models.values())for(const parts of levels)for(const p of parts??[])p.geometry.dispose();},
  };
}
