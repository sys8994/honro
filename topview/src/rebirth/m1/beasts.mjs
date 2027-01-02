import {THREE} from '../../../characters/world-api.mjs';
import {carryRebirth,hair,outline,strandLight,wear} from '../people.mjs';
import {addLight} from '../water.mjs';

// The beasts of the pass. Something left the dead and settled in them: a pale
// ember behind clouded eyes, a head that is never quite level, breath that
// smokes although the night is not that cold. Presentation only: nothing here
// is read by the battle, and an unfinished frame leaves nothing behind.
const farther=18,ember=new THREE.Color(1,.70,.42);

// Per species: where the breath leaves (rest metres, head bone's frame of the
// model), how large it is, how the head hangs and how far a call lifts it.
// `stoop`: how far the head goes down to what lies on the ground.
const nature={
  hound:{muzzle:[0,.735,.775],breath:.85,tilt:.19,sink:.10,pace:2.1,stoop:.95},
  stag:{muzzle:[0,1.150,.750],breath:.90,tilt:.17,sink:.05,pace:3.3,stoop:1.10},
  boar:{muzzle:[0,.440,.760],breath:1.15,tilt:.13,sink:.03,pace:2.6,stoop:.42},
  crow:{muzzle:[0,.520,.720],breath:.40,tilt:.36,sink:0,pace:2.3,stoop:.42},
  stag_lord:{muzzle:[0,1.150,.750],breath:1.35,tilt:.11,sink:.12,pace:4.2,
    // Points of the rack that give off the thin smoke of old offerings.
    wisps:[[.30,1.62,.33],[-.32,1.60,.34],[.52,1.88,.39],[-.44,1.74,.35],[.10,1.45,.41]]},
};
const smoothstep=THREE.MathUtils.smoothstep,clamp=THREE.MathUtils.clamp;
const turned=(to,from)=>Math.atan2(Math.sin(to-from),Math.cos(to-from));
// How far a head can come round before it has to look over its shoulder.
const reach=1.15;

// ------------------------------------------------------------- materials
// Hair lies along the tangent the coat was combed with; hide, horn and the wet
// nose keep the ordinary lobe. The bake tells them apart by roughness.
const strand=`
  {
    rbHairy=smoothstep(.60,.70,material.roughness);
    #ifdef USE_TANGENT
      vec3 along=normalize(vTangent);
    #else
      vec3 along=normalize(cross(normal,vec3(.31,.95,.02)));
    #endif
    along-=normal*dot(along,normal);
    rbStrand=normalize(along+vec3(1e-6,0.,0.));rbShift=0.;
  }`;
const lay=`
  {
    vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition);vec2 ux=dFdx(vMapUv),uy=dFdy(vMapUv);
    vec3 along=(dy*ux.x-dx*uy.x)*sign(ux.x*uy.y-ux.y*uy.x+1e-20);
    along-=normal*dot(along,normal);
    rbStrand=normalize(along+vec3(1e-6,0.,0.));rbShift=fract(sin(floor(vMapUv.x*140.)*12.9898)*43758.5453)-.5;
  }`;
// Overlapping hair returns little of the open sky, and what it returns is dull.
const shade='reflectedLight.indirectSpecular*=mix(1.,.30,rbHairy);reflectedLight.indirectDiffuse*=mix(1.,1.12,rbHairy);';
// A card stands for the hair of the skin below it, whichever way it is seen.
const oneSided=THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0','1.0');

export function dressBeast(scene,kind){
  const seen=new Set();
  scene.userData.rebirth=true;scene.userData.beast=kind;
  scene.traverse(node=>{
    if(!node.isMesh)return;
    const {material}=node;
    if(!seen.has(material)){
      seen.add(material);
      for(const map of [material.map,material.normalMap,material.roughnessMap])if(map)map.anisotropy=8;
      if(/^RB_coat/.test(material.name)){
        wear(material,{pars:strandLight,key:'coat',setup:strand,after:shade});
      }else if(/^RB_fur/.test(material.name)){
        material.side=THREE.DoubleSide;material.forceSinglePass=true;material.transparent=false;
        material.alphaTest=.36;material.alphaToCoverage=true;
        wear(material,{pars:hair,key:'fur',setup:lay,normals:oneSided,after:'reflectedLight.indirectSpecular*=.30;reflectedLight.indirectDiffuse*=1.12;'});
      }else if(/^RB_beasteye/.test(material.name)){
        material.roughness=.16;material.emissive.copy(ember);
        // The vertex alpha marks the clouded pupil; the lid's edge stays dark.
        wear(material,{key:'beasteye',after:'totalEmissiveRadiance*=vColor.a;'});
      }else if(/^RB_hang/.test(material.name)){
        material.side=THREE.DoubleSide;material.forceSinglePass=true;material.transparent=false;material.alphaTest=.4;material.alphaToCoverage=true;
        // Old cotton and moss: no sheen of the sky on them.
        wear(material,{key:'hang',after:'reflectedLight.indirectSpecular*=.12;reflectedLight.directSpecular*=.3;'});
      }
    }
    // Only the coat, and the crow's own feathers, throw a shadow worth drawing.
    node.userData.beastShade=/^coat/.test(node.name)||kind==='crow'&&/^fur/.test(node.name);
    if(/^hang/.test(node.name)&&node.geometry.attributes.uv1){
      node.geometry.setAttribute('rbHang',node.geometry.attributes.uv1);
      node.geometry.deleteAttribute('uv1');
    }
  });
}

// What was tied to the sacred tree falls from its knot under its own weight,
// whatever the head does, and trails the way the animal came.
function hanging(material){
  const uniforms={rbSwing:{value:new THREE.Vector3()},rbHangTime:{value:0},rbHangScale:{value:1}};
  const previous=material.onBeforeCompile,key=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>`${key}|rb-fall`;
  material.onBeforeCompile=function(shader,renderer){
    previous?.call(this,shader,renderer);
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader='attribute vec2 rbHang;uniform vec3 rbSwing;uniform float rbHangTime,rbHangScale;\n'+
      shader.vertexShader.replace('#include <skinning_vertex>',`#include <skinning_vertex>
      {
        float s=rbHang.x*rbHangScale,t=rbHangTime,p=rbHang.y*6.2832;
        vec3 sway=vec3(sin(t*1.10+p)+.5*sin(t*2.3+p*1.7),0.,cos(t*.90+p*1.3)+.5*sin(t*1.9+p*.7))*.055;
        vec3 fall=normalize(vec3(0.,-1.,0.)+(rbSwing+sway)*(.55+.9*rbHang.x))*s;
        fall+=vec3(sin(t*4.1-rbHang.x*15.+p),0.,cos(t*3.6-rbHang.x*13.+p*1.4))*s*rbHang.x*(.05+.16*length(rbSwing));
        transformed+=inverse(mat3(modelMatrix))*fall;
      }`);
  };
  return uniforms;
}

// ------------------------------------------------------------- eyes from afar
// Two sparks that never shrink below what a small screen can show.
const sparkShader={
  vertexShader:`uniform float px,glow;attribute vec3 gaze;varying float vGlow;
    void main(){
      vec4 at=modelViewMatrix*vec4(position,1.);vec3 to=normalize(-at.xyz);
      float seen=smoothstep(-.42,.10,dot(normalize((modelViewMatrix*vec4(gaze,0.)).xyz),to));
      at.xyz+=to*.035;gl_Position=projectionMatrix*at;
      float size=projectionMatrix[1][1]*px*.5*.105/-at.z,shown=clamp(size,6.5,64.);
      gl_PointSize=shown;
      // Close by, the eye itself is the light; the spark steps back.
      vGlow=seen*glow*smoothstep(3.5,9.,-at.z*2.9/projectionMatrix[1][1])*min(1.,.45+size/shown*.55);
    }`,
  fragmentShader:`uniform vec3 ember;varying float vGlow;
    void main(){float d=length(gl_PointCoord-.5)*2.;float a=exp(-d*d*6.)-.0025;if(a<=0.||vGlow<=.003)discard;gl_FragColor=vec4(ember*vec3(1.,.82,.62)*(a*vGlow),1.);}`,
};
function sparks(eyes,skeleton){
  // Centres and gaze straight from the eyeballs, in the head bone's frame.
  const {position,normal,color}=eyes.geometry.attributes,head=skeleton.bones.findIndex(b=>b.name==='head');
  const rest=skeleton.boneInverses[head],at=[],to=[],shine=[];
  const p=new THREE.Vector3(),n=new THREE.Vector3();
  for(const side of [1,-1]){
    let top=-1;
    for(let i=0;i<position.count;i++)if(position.getX(i)*side>0&&color.getW(i)>top){top=color.getW(i);p.fromBufferAttribute(position,i);n.fromBufferAttribute(normal,i);}
    p.applyMatrix4(rest);at.push(p.x,p.y,p.z);
    n.transformDirection(rest);to.push(n.x,n.y,n.z);shine.push(top);
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(at,3));
  geometry.setAttribute('gaze',new THREE.Float32BufferAttribute(to,3));
  const material=new THREE.ShaderMaterial({...sparkShader,transparent:true,depthWrite:false,...addLight,
    uniforms:{px:{value:720},glow:{value:0},ember:{value:ember}}});
  const points=new THREE.Points(geometry,material);
  points.name='beast eyes';points.frustumCulled=false;points.raycast=()=>{};points.renderOrder=3;
  skeleton.bones[head].add(points);
  // A blind side keeps its place but not its light.
  if(shine[1]<.4*shine[0])geometry.setDrawRange(0,1);
  return points;
}

// ------------------------------------------------------------- breath
// One draw for every mouth on the mountain: a ring of soft puffs left in the air.
const count=72;
export class BeastBreath{
  constructor(group){
    const geometry=new THREE.BufferGeometry();
    this.position=new THREE.BufferAttribute(new Float32Array(count*3),3);
    this.travel=new THREE.BufferAttribute(new Float32Array(count*3),3);
    // born, lasts, size, strength
    this.life=new THREE.BufferAttribute(new Float32Array(count*4).fill(-1),4);
    for(const [name,a] of [['position',this.position],['travel',this.travel],['life',this.life]])geometry.setAttribute(name,a.setUsage(THREE.DynamicDrawUsage));
    const uniforms=this.uniforms={time:{value:0},px:{value:720},air:outline.rbRim};
    const material=new THREE.ShaderMaterial({uniforms,transparent:true,depthWrite:false,
      vertexShader:`uniform float time,px;attribute vec3 travel;attribute vec4 life;varying float vAlpha,vAge,vSeed;
        void main(){
          float age=(time-life.x)/max(life.y,.01);vAge=age;vSeed=fract(life.x*7.13+position.x);
          float on=step(0.,age)*step(age,1.)*step(0.,life.x);
          float t=age*life.y,k=1.7;
          vec3 at=position+travel*(1.-exp(-k*t))/k+vec3(sin(t*1.7+vSeed*20.)*.05,.10*t+.05*t*t,cos(t*1.3+vSeed*31.)*.05)*(.3+age);
          vec4 v=modelViewMatrix*vec4(at,1.);gl_Position=projectionMatrix*v;
          float size=life.z*(.30+1.25*sqrt(max(age,0.)));
          gl_PointSize=on*min(300.,projectionMatrix[1][1]*px*.5*size/-v.z);
          // Never a curtain in front of the lens.
          vAlpha=on*life.w*smoothstep(0.,.10,age)*pow(1.-clamp(age,0.,1.),1.4)*smoothstep(.5,1.6,-v.z);
        }`,
      fragmentShader:`uniform vec3 air;varying float vAlpha,vAge,vSeed;
        float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*45758.5453);}
        float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
        void main(){
          vec2 p=gl_PointCoord-.5;float r=length(p)*2.;
          float c=vSeed*6.283+vAge*1.1;mat2 m=mat2(cos(c),-sin(c),sin(c),cos(c));p=m*p;
          float curl=n(p*5.+vSeed*17.)*.62+n(p*11.-vAge*1.5)*.38;
          float a=vAlpha*(1.-smoothstep(.12,1.,r+(curl-.5)*.75))*(.35+.9*curl);
          if(a<.004)discard;
          gl_FragColor=vec4(air*vec3(.115,.125,.135)+vec3(.010,.013,.018),a);
        }`});
    this.object=new THREE.Points(geometry,material);
    this.object.name='beast breath';this.object.frustumCulled=false;this.object.raycast=()=>{};this.object.renderOrder=4;
    this.object.visible=false;this.next=0;this.last=-1;
    group.add(this.object);
  }
  puff(at,velocity,time,lasts,size,strength){
    const i=this.next;this.next=(i+1)%count;
    this.position.setXYZ(i,at.x,at.y,at.z);this.travel.setXYZ(i,velocity.x,velocity.y,velocity.z);
    this.life.setXYZW(i,time,lasts,size,strength);
    this.position.needsUpdate=this.travel.needsUpdate=this.life.needsUpdate=true;
    this.last=Math.max(this.last,time+lasts);
  }
  update(time,height){
    this.uniforms.time.value=time;this.uniforms.px.value=height||720;
    this.object.visible=time<this.last;
  }
  dispose(){this.object.removeFromParent();this.object.geometry.dispose();this.object.material.dispose();}
}

// ------------------------------------------------------------- one animal
const v=new THREE.Vector3(),w=new THREE.Vector3();
const hash=(a,b)=>{const x=Math.sin(a*127.1+b*311.7)*43758.5453;return x-Math.floor(x);};
export const callSeconds=2.6;

export class BeastPresence{
  constructor(entry){
    this.kind=entry.model.scene.userData.beast;
    this.nature=nature[this.kind];
    this.stagger=entry.stagger;this.lean=entry.stagger<.5?-1:1;
    this.near=[];this.far=[];this.owned=[];
    this.bones={};
    this.glow=0;this.call=-1;this.exhale=0;this.wisp=0;
    let eyes;
    for(const {part} of entry.meshes){
      const {name}=part;
      part.castShadow=!!part.userData.beastShade;
      if(/_lod0$/.test(name))this.near.push(part);
      else if(/_lod1$/.test(name)){this.far.push(part);part.visible=false;}
      else if(name==='eyes')eyes=part;
      else if(name==='hang')this.hang=part;
      if(part.skeleton)this.skeleton??=part.skeleton;
    }
    // The rig's bones have axes of their own. Keep the animal's right-hand
    // side, up and forward in each bone's frame, so a turn means the same anywhere.
    (this.skeleton?.bones??[]).forEach((bone,i)=>{
      const rest=this.skeleton.boneInverses[i],axis=(x,y,z)=>new THREE.Vector3(x,y,z).transformDirection(rest);
      this.bones[bone.name]={bone,pitch:axis(1,0,0),turn:axis(0,1,0),roll:axis(0,0,1)};
    });
    if(eyes){
      // Each animal wakes on its own, so its light is its own. The hit tint
      // leaves the eyes alone.
      this.eye=eyes;eyes.material=carryRebirth(eyes.material,eyes.material.clone());
      this.owned.push(eyes.material);
      entry.meshes.splice(entry.meshes.findIndex(row=>row.part===eyes),1);
      this.spark=sparks(eyes,eyes.skeleton);
      this.owned.push(this.spark.material,this.spark.geometry);
      this.light(0);
    }
    if(this.hang){
      const material=this.hang.material=carryRebirth(this.hang.material,this.hang.material.clone());
      this.fall=hanging(material);this.owned.push(material);
      const row=entry.meshes.find(row=>row.part===this.hang);row.material=material;
      this.swing=new THREE.Vector3();this.push=new THREE.Vector3();
    }
    const head=this.head=this.bones.head?.bone;
    if(head){
      const rest=this.skeleton.boneInverses[this.skeleton.bones.indexOf(head)];
      const local=p=>new THREE.Vector3(...p).applyMatrix4(rest);
      this.muzzle=local(this.nature.muzzle);this.wisps=this.nature.wisps?.map(local);
      this.forward=new THREE.Vector3(0,-.18,1).transformDirection(rest);
    }
  }

  light(level){
    this.glow=level;
    if(!this.eye)return;
    this.eye.material.emissiveIntensity=.62*level;
    this.spark.material.uniforms.glow.value=2.3*level;
    this.spark.visible=level>.02&&this.eye.visible;
  }

  // Where its mind is. Until it has found anyone its head is down at what lies
  // before it; then the head comes up and stays on him. `aware` is the field's
  // own answer, `on` his place (world point), `tug` the seconds since the
  // harness bell rang for the one that has it in its teeth.
  attend(entry,time,{aware,on,high=.26,dt,clip='Idle',tug,at=0,reduced=false}){
    if(aware&&!this.aware)this.found=this.mind?time+at:time;
    this.aware=aware;
    const up=aware&&time>=this.found,quiet=clip==='Idle';
    const down=!up&&quiet&&!!this.nature.stoop,first=this.mind===undefined;
    const ease=(value,goal,rate)=>first||reduced?goal:THREE.MathUtils.damp(value,goal,rate,dt);
    const mind=this.mind??={down:0,on:0,turn:0,lift:0};
    mind.down=ease(mind.down,Number(down),down?2.6:quiet?6.5:12);
    mind.on=ease(mind.on,Number(up),up?5.5:3);
    if(on&&up){
      const {position,rotation,scale}=entry.root,dx=on.x-position.x,dz=on.z-position.z;
      const off=turned(Math.atan2(dx,dz),rotation.y),behind=smoothstep(Math.abs(off),2.2,2.9);
      const rise=Math.atan2(on.y-position.y-this.nature.muzzle[1]*scale.y,Math.max(1,Math.hypot(dx,dz)));
      mind.turn=ease(mind.turn,clamp(off,-reach,reach)*(1-behind),6);
      mind.lift=ease(mind.lift,clamp(rise,-.32,high),6);
    }
    this.tug=tug;
  }

  // Head and shoulders at work on the ground, by kind: small, uneven, busy.
  work(time,reduced){
    const t=time+this.stagger*31,slow=Math.sin(t*1.3)+.5*Math.sin(t*2.9+1);
    if(reduced)return {pitch:0,turn:0,roll:0,back:0,jaw:0};
    if(this.kind==='hound'){
      // It worries at it, then sets its feet and wrenches.
      const gap=3.7+1.9*hash(Math.floor(t/5.2),this.stagger),own=t%5.2-gap*.6;
      const pull=this.tug!==undefined?this.tug+.12:own,k=pull>0&&pull<.85?Math.sin(Math.PI*pull/.85):0;
      return {pitch:.045*slow+.05*Math.sin(t*9.1)*(1-k)-.10*k,turn:.07*slow+.36*k*Math.sin(pull*27),
        roll:.20*k*Math.sin(pull*27+.8),back:.075*k,jaw:.10+.06*Math.sin(t*9.1)};
    }
    if(this.kind==='boar')return {pitch:.09*Math.sin(t*4.4)+.04*slow,turn:.13*Math.sin(t*1.7),roll:.05*slow,back:0,jaw:.05};
    // On the wing it only searches the ground below, this side and that.
    if(this.kind==='crow')return {pitch:.05*slow,turn:.30*Math.sin(t*1.1)*Math.abs(Math.sin(t*.37)),roll:.04*slow,back:0,jaw:0};
    return {pitch:.05*slow,turn:.06*Math.sin(t*.7),roll:.03*slow,back:0,jaw:.03+.03*Math.sin(t*5.3)};
  }

  // Raise the head and cry out. Authored scenes may name it as a pose ('bellow').
  bellow(time){if(!(time-this.call<callSeconds))this.call=time;}

  // Bones already hold this frame's clip; the wrongness is laid over it.
  pose(entry,time,{clip,phase},reduced){
    if(!this.head)return;
    // Positive pitch lowers the nose.
    const move=(name,axis,angle)=>{const row=this.bones[name];if(row&&angle)row.bone.rotateOnAxis(row[axis],angle);};
    const dead=clip==='Death',ease=clip==='Idle'?1:clip==='Walk'?.6:clip==='Prepare'?.45:.25;
    // Another deed takes the head over; it is not let go in a single frame.
    const passed=time-(this.posedAt??-Infinity);this.posedAt=time;
    const calm=this.calm=passed>=0&&passed<.25&&!reduced?THREE.MathUtils.damp(this.calm??ease,ease,14,passed):ease;
    const settle=dead?1-smoothstep(phase,0,.4):1,awake=this.awake??0;
    const beat=time*.45+this.stagger*40,turn=Math.floor(beat),within=beat-turn;
    // Now and then the head snaps to another angle, and stays there.
    const from=hash(turn-1,this.stagger)-.5,to=hash(turn,this.stagger)-.5;
    const snap=reduced?0:from+(to-from)*smoothstep(within,0,.055);
    const {tilt,sink,stoop=0}=this.nature,mind=this.mind;
    if(mind&&!dead){
      const bent=mind.down*settle,held=mind.on*calm*settle;
      if(bent>.002){
        const {pitch,turn,roll,back,jaw}=this.work(time,reduced);
        move('core','pitch',-back*bent);
        move('head','turn',turn*bent);move('head','pitch',(stoop+pitch)*bent);
        move('head','roll',roll*bent);move('jaw','pitch',jaw*bent);
      }
      move('head','turn',mind.turn*held);
      move('head','pitch',-mind.lift*held);
    }
    const roll=(this.lean*tilt+snap*tilt*1.1*awake)*calm*settle;
    const shiver=reduced||within>.14?0:Math.sin(within*130)*.012*(1-within/.14)*awake*calm;
    move('head','roll',roll+shiver);
    move('head','turn',snap*.20*awake*calm*settle);
    move('head','pitch',sink*(1-.7*awake)*calm*settle);
    const t=time-this.call;
    if(this.call>=0&&t<callSeconds&&!dead){
      // Draw in, throw the head up, hold the cry until it breaks.
      const draw=smoothstep(t,0,.42)*(1-smoothstep(t,.42,.78)),cry=smoothstep(t,.46,.92)*(1-smoothstep(t,1.85,callSeconds));
      const tremble=reduced?0:Math.sin(t*47)*.012*cry;
      move('core','pitch',.05*draw-.045*cry);
      move('head','pitch',.26*draw-.50*cry+tremble);
      move('head','roll',-roll*.7*cry);
      move('jaw','pitch',.38*cry+tremble*2);
      move('tail0','pitch',-.35*cry);
    }else if(t>=callSeconds)this.call=-1;
    this.head.parent.updateWorldMatrix(false,true);
  }

  update(entry,u,{time,dt,camera,height,clip='Idle',phase=0,shown=true,shadowOnly=false,acting=null,reduced=false,breath,feedback}){
    // Distance as the lens sees it: a long lens asks for the near coat again.
    const at=entry.root.position;
    const distance=camera?camera.position.distanceTo(at)*2.904/camera.projectionMatrix.elements[5]/entry.root.scale.y:0;
    const far=shadowOnly||distance>farther+(this.isFar?-1.5:0);
    if(far!==this.isFar){
      this.isFar=far;
      for(const part of this.near)part.visible=!far;
      for(const part of this.far)part.visible=far;
    }
    const hidden=feedback==='concealed'||!shown;
    const waking=u.dead?0:acting||u.awake?1:0;
    this.awake=THREE.MathUtils.damp(this.awake??waking,waking,u.dead?9:3,dt);
    if(this.kind==='stag_lord'&&waking&&this.wasAwake===false&&!acting)this.bellow(time);
    this.wasAwake=!!waking;
    if(acting==='bellow'&&this.acted!==acting)this.bellow(time);
    this.acted=acting;
    // Smouldering, never steady; the lid drops for a moment now and then.
    const wink=(time*.19+this.stagger*9)%1,lid=reduced?1:1-smoothstep(wink,.955,.965)*(1-smoothstep(wink,.975,.99));
    const smoulder=reduced?1:.90+.07*Math.sin(time*2.3+this.stagger*50)+.03*Math.sin(time*7.1+this.stagger*90);
    const crying=this.call>=0?.45:0;
    const level=u.dead?(clip==='Death'?1-smoothstep(phase,.05,.75):0):(.45+.55*this.awake)*smoulder*lid*(1+crying);
    if(this.eye)this.eye.visible=!hidden;
    this.light(hidden?0:level);
    if(this.spark)this.spark.material.uniforms.px.value=height||720;
    this.trail(entry,time,dt,reduced);
    if(breath&&!reduced&&!hidden&&!shadowOnly&&!far)this.breathe(entry,u,breath,time,dt,clip);
    if(u.dead&&!this.gone&&!reduced&&breath&&!hidden&&this.muzzle){
      // What had settled in it goes out with the last breath.
      this.gone=true;
      if(clip==='Death'&&phase<.6)for(let i=0;i<5;i++){
        this.place(v,this.muzzle);w.set((hash(i,1)-.5)*.35,.35+.35*hash(i,2),(hash(i,3)-.5)*.35);
        breath.puff(v,w,time+i*.11,1.8+.8*hash(i,4),.42*this.nature.breath,.26);
      }
    }else if(!u.dead)this.gone=false;
  }

  place(out,local){return out.copy(local).applyMatrix4(this.head.matrixWorld);}

  breathe(entry,u,breath,time,dt,clip){
    if(!this.muzzle||u.dead||!(this.awake>.5))return;
    const {breath:size,pace}=this.nature,labour=clip==='Idle'?1:.55;
    const crying=this.call>=0&&time-this.call>.55&&time-this.call<1.9;
    const cycle=pace*labour*(.9+.2*this.stagger);
    this.lung=((this.lung??this.stagger*cycle)+dt)%cycle;
    this.exhale-=dt;
    if((crying||this.lung<cycle*.30)&&this.exhale<=0){
      this.exhale=crying?.075:.17;
      this.place(v,this.muzzle);
      w.copy(this.forward).transformDirection(this.head.matrixWorld).multiplyScalar(crying?1.7:.62*size);
      if(crying)w.y+=.25;
      breath.puff(v,w,time,crying?1.9:1.25,(crying?.34:.24)*size,crying?.24:.17);
    }
    if(this.wisps){
      this.wisp-=dt;
      if(this.wisp<=0){
        this.wisp=.42;this.step=((this.step??0)+1)%this.wisps.length;
        this.place(v,this.wisps[this.step]);w.set(0,.10,0);
        breath.puff(v,w,time,2.6,.30,.075);
      }
    }
  }

  // A damped swing: the strips lag a turn of the head and overshoot a stop.
  trail(entry,time,dt,reduced){
    if(!this.fall)return;
    const {rbSwing,rbHangTime,rbHangScale}=this.fall,{head}=this;
    rbHangScale.value=entry.root.scale.y;rbHangTime.value=reduced?0:time;
    v.set(0,.35,0).applyMatrix4(head.matrixWorld);
    const last=this.anchor;
    if(!last||dt<=0){this.anchor??=v.clone();if(!last)this.anchor.copy(v);return;}
    const step=Math.min(dt,.05);
    w.copy(v).sub(last).divideScalar(Math.max(dt,1e-3));
    last.copy(v);
    if(reduced||w.lengthSq()>400){this.swing.set(0,0,0);this.push.set(0,0,0);rbSwing.value.copy(this.swing);return;}
    w.multiplyScalar(-.30);w.y=0;w.clampLength(0,1.1);
    // Critically loose: spring to the drag, light damping.
    this.push.addScaledVector(w.sub(this.swing),38*step).multiplyScalar(Math.exp(-4.6*step));
    this.swing.addScaledVector(this.push,step);
    rbSwing.value.copy(this.swing);
  }

  dispose(){this.spark?.removeFromParent();for(const item of this.owned)item.dispose();}
}
