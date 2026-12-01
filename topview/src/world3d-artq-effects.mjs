import {THREE} from '../characters/world-api.mjs';
import {glowLife} from './world3d-emission.mjs';

const up = new THREE.Vector3(0, 1, 0);
const point = p => new THREE.Vector3(p.x, p.z, p.y);
const valid = p => !!p && [p.x,p.y,p.z].every(Number.isFinite);
const vec = xyz => new THREE.Vector3(...xyz);
const clamp = THREE.MathUtils.clamp;
const ease = (value, start, end) => THREE.MathUtils.smoothstep(value, start, end);
const color = hex => new THREE.Color(hex);
const sink = () => ({position:[], color:[], drift:[]});

function sample(to, p, c, drift = [0,0,0]){
  to.position.push(p.x, p.y, p.z);
  to.color.push(c.r, c.g, c.b);
  to.drift.push(...drift);
}

function geometry(data){
  const result = new THREE.BufferGeometry();
  for(const [key,values] of Object.entries(data)){
    result.setAttribute(key, new THREE.Float32BufferAttribute(values,3));
  }
  result.computeVertexNormals();
  result.computeBoundingSphere();
  return result;
}

// Continuous tapered skin, with no separate caps or one-mesh-per-segment submits.
function ribbon(to, points, widths, palette, sides, ringColor){
  const rings = points.map((p,i)=>{
    const axis = points[Math.min(i+1,points.length-1)].clone()
      .sub(points[Math.max(0,i-1)]).normalize();
    const outward = new THREE.Vector3(-axis.y,axis.x,0).normalize();
    const across = axis.clone().cross(outward);
    return Array.from({length:sides},(_,j)=>{
      const a = j*2*Math.PI/sides;
      const r = widths[i]*(1 + .11*Math.sin(j*2.85+i*.9));
      const vertex = p.clone().addScaledVector(outward,Math.cos(a)*r)
        .addScaledVector(across,Math.sin(a)*r);
      return {vertex,c:ringColor?.(i,j)??palette[i]};
    });
  });
  function emit(r,i){
    const {vertex,c}=rings[r][i%sides];
    sample(to,vertex,c);
  }
  for(let r=1;r<rings.length;r++){
    for(let i=0;i<sides;i++){
      emit(r-1,i); emit(r-1,i+1); emit(r,i);
      emit(r,i); emit(r-1,i+1); emit(r,i+1);
    }
  }
}

function glow(data, options={}){
  const {bend=0, blend=THREE.NormalBlending}=options;
  const material = new THREE.ShaderMaterial({
    vertexColors:true, transparent:true, depthWrite:false, side:THREE.DoubleSide, forceSinglePass:true,
    blending:blend, fog:true,
    uniforms:{
      ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
      uAge:{value:0}, uEnergy:{value:0}, uOpacity:{value:0},
    },
    vertexShader:`
      uniform float uAge;
      attribute vec3 drift;
      varying vec3 pigment;
      #include <fog_pars_vertex>
      void main(){
        vec3 p=position+drift*uAge;
        if(drift.y>0.0){
          p.y=max(0.055,p.y-1.9*uAge*uAge);
        }
        p.x+=${bend.toFixed(3)}*position.y*position.y*sin(uAge*17.0+position.y*5.5+position.z*3.0);
        pigment=color;
        vec4 mvPosition=modelViewMatrix*vec4(p,1.0);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader:`
      uniform float uEnergy;
      uniform float uOpacity;
      varying vec3 pigment;
      #include <fog_pars_fragment>
      void main(){
        gl_FragColor=vec4(pigment*uEnergy,uOpacity);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(geometry(data), material);
  // The bound includes the small shader-animated fragment travel range.
  mesh.geometry.boundingSphere.radius += .4;
  return mesh;
}

function pulse(mesh, age, energy, opacity){
  mesh.visible = opacity > .013;
  const u = mesh.material.uniforms;
  u.uAge.value = age;
  u.uEnergy.value = energy;
  u.uOpacity.value = opacity;
}

function particles(parent, colors, count, spread, lift, size, additive = false){
  const to = sink();
  for(let i=0;i<count;i++){
    const angle=.52+i*2.399963;
    const r=.12 + .038*(i%6);
    const h=.07+.027*(i%4);
    const p=new THREE.Vector3(Math.cos(angle)*r,h,Math.sin(angle)*r);
    const drift=[Math.cos(angle)*spread*(.65+.13*(i%4)), lift*(.57+.12*(i%5)),
      Math.sin(angle)*spread*(.65+.13*(i%4))];
    const s=size*(.70+.15*(i%5));
    const a=p.clone().add(new THREE.Vector3(s,.7*s,0));
    const b=p.clone().add(new THREE.Vector3(-s,-.6*s,0));
    const c=p.clone().add(new THREE.Vector3(0,2.2*s,0));
    const d=p.clone().add(new THREE.Vector3(0,-.45*s,s));
    const e=p.clone().add(new THREE.Vector3(0,.28*s,-s));
    for(const corner of [a,b,c,d,e,c]){
      sample(to,corner,colors[i%colors.length],drift);
    }
  }
  const sparks=glow(to,{blend:additive?THREE.AdditiveBlending:THREE.NormalBlending});
  parent.add(sparks);
  return sparks;
}

function thunder(group, start, end){
  const strike = new THREE.Group();
  const direction = end.sub(start);
  strike.quaternion.setFromUnitVectors(up,direction.clone().normalize());
  strike.scale.y=direction.length()/3.3;
  group.add(strike);
  const path = [
    [0,.015,0],[.064,.205,-.038],[-.095,.442,.073],[-.03,.597,.111],[-.23,.832,.125],
    [-.196,1.066,.09],[.133,1.339,.01],[.077,1.588,.03],[.242,1.794,-.1],
    [-.054,2.008,-.145],[-.242,2.259,-.13],[-.144,2.404,-.05],
    [-.234,2.61,-.03],[.049,2.91,.038],[0,3.3,0],
  ];
  const channels = [
    [path,[.022,.027,.019,.028,.02,.018,.027,.034,.024,.021,.025,.017,.022,.02,.008]],
    [[path[10],[-.397,2.13,-.04],[-.344,1.98,.052],[-.61,1.80,.12],[-.63,1.65,.09]],
      [.014,.012,.011,.007,.001]],
    [[path[8],[.47,1.617,-.062],[.49,1.459,.075],[.728,1.33,.207],[.75,1.16,.19]],
      [.013,.012,.009,.005,.001]],
    [[path[5],[-.366,.947,-.065],[-.412,.773,-.17],[-.546,.683,-.259]],
      [.015,.010,.007,.001]],
    [[path[2],[.091,.371,.17],[.155,.244,.215],[.22,.205,.28]],
      [.009,.007,.006,.001]],
  ];
  const outer=sink(), inner=sink();
  const edge=color(0x77a2ec), white=color(0xe8f9ff);
  for(const [i,[line,widths]] of channels.entries()){
    const vertices=line.map(vec);
    const tint=i===0?white:edge;
    ribbon(outer,vertices,widths.map(r=>r*2),line.map(()=>edge),4);
    ribbon(inner,vertices,widths,line.map(()=>tint),4);
  }
  const sheath=glow(outer,{blend:THREE.AdditiveBlending});
  const core=glow(inner);
  strike.add(core,sheath);
  const sparks=particles(group,[white,edge],6,.88,1.36,.025,true);
  return (age,phase,reduced)=>{
    const t=reduced ? .08 : age;
    const rebound=reduced ? .58 : Math.max(.27,1-t*2.2)*(1-.30*Math.sin(t*51)**2);
    const body=1-ease(phase,.53,.97);
    pulse(core,t,1.25*rebound+.35,body*.94);
    pulse(sheath,t,.74,body*.34*rebound);
    pulse(sparks,t,.95, .79*ease(phase,.02,.18)*(1-ease(phase,.39,1)));
  };
}

function fire(group){
  const licks = [
    {profile:[[0,.02,0],[.006,.108,0],[-.04,.251,.013],[-.11,.44,.018],[-.06,.63,-.026],
      [.009,.779,-.115],[.092,.91,-.184],[.101,1.03,-.205]], widths:[.106,.199,.218,.164,.132,.071,.037,.003]},
    {profile:[[-.09,.025,.055],[-.155,.13,.059],[-.231,.255,.078],[-.293,.41,.058],
      [-.267,.557,-.005],[-.243,.638,-.046]], widths:[.08,.143,.132,.086,.046,.003]},
    {profile:[[.065,.027,.067],[.154,.147,.075],[.229,.285,.11],[.233,.437,.135],
      [.291,.55,.08],[.372,.665,.058]], widths:[.075,.116,.110,.082,.036,.004]},
    {profile:[[.042,.021,-.10],[.078,.195,-.129],[.132,.33,-.16],[.108,.51,-.23],
      [.189,.63,-.258],[.273,.712,-.32]], widths:[.061,.099,.111,.067,.044,.004]},
  ];
  const to=sink();
  const ash=color(0x852817), vermilion=color(0xd95725), copper=color(0xe8883a), amber=color(0xffdb91);
  for(const [lick,{profile,widths}] of licks.entries()){
    const palette=profile.map((p,index)=>{
      const phase=index/(profile.length-1);
      const base=vermilion.clone().lerp(copper,1-ease(phase,.29,.8));
      return base.lerp(ash,.46*ease(phase,.57,1));
    });
    ribbon(to,profile.map(vec),widths,palette,8,(row,side)=>{
      const angle=side*Math.PI/4;
      const grad=1-ease(row/(profile.length-1),.24,.76);
      const hot=(.30+.70*Math.max(0,Math.cos(angle+lick*.66)))*grad;
      return palette[row].clone().lerp(amber,hot*(lick===0?.85:.63));
    });
  }
  const flame=glow(to,{bend:.067});
  const sparks=particles(group,[amber,copper,vermilion],9,1.18,1.84,.032,true);
  group.add(flame);
  return (age,phase,reduced)=>{
    const grow=reduced ? 1 : .42 + .58*ease(phase,0,.28);
    const collapse=reduced ? 1 : 1-.46*ease(phase,.45,.98);
    flame.scale.set(1+.14*ease(phase,0,.5),grow*collapse,1);
    pulse(flame,reduced?.125:age, .87 + .62*(1-ease(phase,.19,.7)),
      .96*ease(phase,0,.085)*(1-ease(phase,.5,.98)));
    pulse(sparks,reduced?.16:age,.73, .81*ease(phase,.04,.26)*(1-ease(phase,.48,1)));
  };
}

function crystal(data, point, lean, height, radius, colors, rotation){
  const sides=5;
  const root=vec(point);
  const base=[], shoulder=[];
  for(let i=0;i<sides;i++){
    const a=rotation+i*Math.PI*2/sides;
    const r=radius*[.89,1.04,.87,1.16,1][i];
    const foot=new THREE.Vector3(Math.cos(a)*r,.012,Math.sin(a)*r).add(root);
    base.push(foot);
    shoulder.push(foot.clone().sub(root).multiplyScalar(1.07)
      .addScaledVector(lean,.36).addScaledVector(up,height*[.48,.63,.56,.52,.59][i]).add(root));
  }
  const tip=root.clone().add(lean).addScaledVector(up,height);
  for(let i=0;i<sides;i++){
    const j=(i+1)%sides;
    const facet=colors[(i+Math.floor(rotation*5))%colors.length];
    for(const p of [base[i],base[j],shoulder[j],base[i],shoulder[j],shoulder[i]]){
      const c=facet.clone().lerp(color(0x284049),p.y===base[i].y?.52:.05);
      sample(data,p,c);
    }
    for(const p of [shoulder[i],shoulder[j],tip]){
      sample(data,p,facet.clone().lerp(color(0xe5eff1),p===tip?.67:.14));
    }
  }
}

function frost(group){
  const forms = [
    [[-.02,.016,.016],[-.13,0,-.04],1.01,.112,.33],
    [[.12,.015,-.097],[.227,0,-.145],.81,.093,1.67],
    [[-.13,.009,-.06],[-.183,0,-.12],.588,.086,.85],
    [[.065,.012,.11],[.172,0,.141],.481,.072,1.24],
    [[-.28,.012,.101],[-.127,0,.022],.333,.071,.72],
    [[.288,.010,.015],[.093,0,-.047],.294,.051,1.46],
    [[-.072,.012,.20],[-.019,0,.115],.233,.063,2.26],
  ];
  const to=sink();
  const faceted=[0x4b7684,0x6d9eaa,0x9bbcc4,0x517284,0xbed6da].map(color);
  for(const [at,lean,height,radius,angle] of forms){
    crystal(to,at,vec(lean),height,radius,faceted,angle);
  }
  const ice=glow(to);
  const shards=particles(group,[faceted[2],faceted[3],faceted[4]],8,.93,.98,.029);
  group.add(ice);
  return (age,phase,reduced)=>{
    const growth=reduced ? 1 : .32 + .68*ease(phase,.02,.36);
    ice.scale.set(.78+.22*growth,growth,.78+.22*growth);
    pulse(ice,0, .80 + .49*(1-ease(phase,.26,.85)), .95*(1-ease(phase,.53,.97)));
    pulse(shards,reduced?.13:age,.86,.88*ease(phase,.05,.20)*(1-ease(phase,.40,1)));
  };
}

/** One display-only effect. XYZ is authoritative Z-up world metres. */
export function createArtQSkillGlow(kind, xyz, xyz2){
  if(!Object.hasOwn(glowLife,kind)||!valid(xyz)||kind==='thunder'&&!valid(xyz2))return null;
  const start=point(xyz);
  const end=kind==='thunder'?point(xyz2):null;
  if(end && end.distanceToSquared(start)<1e-6)return null;
  const group=new THREE.Group();
  group.name='ART-Q · '+kind;
  group.position.copy(start);
  group.visible=false;
  const animate={thunder,fire,frost}[kind](group,start,end);
  // These optional preview meshes never cast, receive or participate in aim picking.
  group.traverse(item=>{if(item.isMesh)item.raycast=()=>{};});
  return {
    group,
    update(age,reduced){
      const life=glowLife[kind];
      group.visible=age>=0&&age<life;
      if(group.visible)animate(age,clamp(age/life,0,1),reduced);
    },
    dispose(){
      group.removeFromParent();
      group.traverse(item=>{
        if(!item.isMesh)return;
        item.geometry.dispose();
        item.material.dispose();
      });
    },
  };
}
