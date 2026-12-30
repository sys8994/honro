import {richStrike} from './world3d-vfx-lightning.mjs';
import {THREE} from '../characters/world-api.mjs';
import {glowLife} from './world3d-emission.mjs';

const up = new THREE.Vector3(0, 1, 0);
const point = p => new THREE.Vector3(p.x, p.z, p.y);
const valid = p => !!p && [p.x,p.y,p.z].every(Number.isFinite);
const vec = xyz => new THREE.Vector3(...xyz);
const clamp = THREE.MathUtils.clamp;
const ease = (value, start, end) => THREE.MathUtils.smoothstep(value, start, end);
const color = hex => new THREE.Color(hex);
const sink = () => ({position:[], color:[], drift:[], alpha:[]});

function sample(to, p, c, drift = [0,0,0], alpha=1){
  to.position.push(p.x, p.y, p.z);
  to.color.push(c.r, c.g, c.b);
  to.drift.push(...drift);
  to.alpha.push(alpha);
}

function geometry({indices,...data}){
  const result = new THREE.BufferGeometry();
  for(const [key,values] of Object.entries(data)){
    result.setAttribute(key, new THREE.Float32BufferAttribute(values,key==='alpha'?1:3));
  }
  if(indices)result.setIndex(indices);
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
  const {bend=0, blend=THREE.NormalBlending, motion='legacy', side=THREE.DoubleSide}=options;
  const material = new THREE.ShaderMaterial({
    vertexColors:true, transparent:true, depthWrite:false, side, forceSinglePass:true,
    blending:blend, fog:true,
    uniforms:{
      ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
      uAge:{value:0}, uEnergy:{value:0}, uOpacity:{value:0}, uSpread:{value:0}, uTint:{value:color(0xffffff)},
    },
    vertexShader:`
      uniform float uAge, uSpread;
      attribute vec3 drift;
      attribute float alpha;
      varying vec3 pigment;
      varying float coverage;
      #include <fog_pars_vertex>
      void main(){
        float localAlpha=1.;
        ${motion==='hearth'?`// World-space fire folds: each rooted lick has its own continuous phase.
        vec3 p=position;
        float h=max(0.,p.y), seed=drift.y;
        float wave=sin(uAge*5.7+seed+h*7.4), curl=sin(uAge*4.1+seed*1.7-h*9.);
        p.y=h*(.86+.14*wave+.055*sin(uAge*9.3+seed*2.));
        p.x+=h*h*(.15*curl+.055*wave);
        p.z+=h*h*.13*sin(uAge*4.8+seed+h*5.3);
        localAlpha=.87+.13*sin(uAge*7.1+seed-h*6.);`:motion==='flame'?`float delay=.046*fract(sin(dot(drift,vec3(14.7,69.3,38.1)))*171.7);
        float t=max(0.,uAge-delay),stretch=1.-exp(-t*24.);
        vec3 p=position*(.19+.81*stretch)*(1.-.18*smoothstep(.23,.49,t))+drift*stretch;
        float tip=min(1.,length(position)*1.3);
        p.x+=sin(position.z*13.+t*22.)*.075*stretch*tip;
        p.y+=.60*t*t;
        p.z+=sin(position.x*18.+t*16.)*.061*stretch*tip;
        localAlpha=smoothstep(0.,.022,t)*(1.-smoothstep(.17,.46,t+tip*.078));`:motion==='radial'?`vec3 p=position*(.19+.81*uSpread)+drift*uSpread;
        p.y+=.42*uAge*uAge;
        p.x+=.06*sin(position.z*19.+uAge*17.)*uSpread;`:(motion==='scatter'||motion==='ember')?`vec3 p=position+drift*uSpread;
        p.y+=${motion==='ember'?'(.28+.4*max(0.,drift.y))*uAge': '-.33*uAge*uAge'};`:`vec3 p=position+drift*uAge;
        if(drift.y>0.0){
          p.y=max(0.055,p.y-1.9*uAge*uAge);
        }
        p.x+=${bend.toFixed(3)}*position.y*position.y*sin(uAge*17.0+position.y*5.5+position.z*3.0);`}
        pigment=color;
        coverage=alpha*localAlpha;
        vec4 mvPosition=modelViewMatrix*vec4(p,1.0);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader:`
      uniform float uEnergy;
      uniform float uOpacity;
      uniform vec3 uTint;
      varying vec3 pigment;
      varying float coverage;
      #include <fog_pars_fragment>
      void main(){
        gl_FragColor=vec4(pigment*uEnergy*uTint,uOpacity*coverage);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(data.isBufferGeometry?data:geometry(data), material);
  // The bound includes the small shader-animated fragment travel range.
  if(!data.isBufferGeometry)mesh.geometry.boundingSphere.radius += .4;
  return mesh;
}

function pulse(mesh, age, energy, opacity, spread=0){
  mesh.visible = opacity > .013;
  const u = mesh.material.uniforms;
  u.uAge.value = age;
  u.uEnergy.value = energy;
  u.uOpacity.value = opacity;
  u.uSpread.value = spread;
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

function thunder(group, start, end, receipt){
  const strike = new THREE.Group();
  const direction = end.sub(start);
  strike.quaternion.setFromUnitVectors(up,direction.clone().normalize());
  strike.scale.y=direction.length()/3.3;
  const growth=receipt?.growth;
  if(receipt){
    strike.rotateY(receipt.seed);
    strike.scale.x=strike.scale.z=receipt.skill==='M05'?1.20:.92;
  }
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
  const edge=color(receipt?0x8cadf2:0x77a2ec), white=color(0xe8f9ff);
  const bolt=outer=>{
    const data=sink();
    for(const [i,[line,widths]] of channels.entries()){
      const tint=!outer&&i===0?white:edge;
      ribbon(data,line.map(vec),outer?widths.map(r=>r*2):widths,line.map(()=>tint),4);
    }
    return data;
  };
  // All confirmed bolts keep individual transforms, timing and exact endpoints.
  const sheath=glow(receipt?sharedGeometry('boltSheath',()=>bolt(true)):bolt(true),{blend:THREE.AdditiveBlending});
  const core=glow(receipt?sharedGeometry('boltCore',()=>bolt(false)):bolt(false));
  strike.add(core,sheath);
  const sparks=particles(group,[white,edge],6,.88,1.36,.025,true);
  return (age,phase,reduced)=>{
    const t=reduced ? .08 : age;
    const rebound=reduced ? .58 : Math.max(.27,1-t*2.2)*(1-.30*Math.sin(t*51)**2);
    const body=1-ease(phase,receipt?.24:.53,.97);
    pulse(core,t,((receipt?1.55:1.25)*rebound+.35)*(growth?.glow??1),Math.min(.98,body*.94*(growth?.alpha??1)));
    pulse(sheath,t,.74*(growth?.glow??1),body*.34*rebound*(growth?.alpha??1));
    pulse(sparks,t,.95, .79*ease(phase,.02,.18)*(1-ease(phase,.39,1)));
  };
}

const fireLicks = [
    {profile:[[0,.02,0],[.006,.108,0],[-.04,.251,.013],[-.11,.44,.018],[-.06,.63,-.026],
      [.009,.779,-.115],[.092,.91,-.184],[.101,1.03,-.205]], widths:[.106,.199,.218,.164,.132,.071,.037,.003]},
    {profile:[[-.09,.025,.055],[-.155,.13,.059],[-.231,.255,.078],[-.293,.41,.058],
      [-.267,.557,-.005],[-.243,.638,-.046]], widths:[.08,.143,.132,.086,.046,.003]},
    {profile:[[.065,.027,.067],[.154,.147,.075],[.229,.285,.11],[.233,.437,.135],
      [.291,.55,.08],[.372,.665,.058]], widths:[.075,.116,.110,.082,.036,.004]},
    {profile:[[.042,.021,-.10],[.078,.195,-.129],[.132,.33,-.16],[.108,.51,-.23],
      [.189,.63,-.258],[.273,.712,-.32]], widths:[.061,.099,.111,.067,.044,.004]},
];

function fire(group){
  const to=sink();
  const ash=color(0x852817), vermilion=color(0xd95725), copper=color(0xe8883a), amber=color(0xffdb91);
  for(const [lick,{profile,widths}] of fireLicks.entries()){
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

const impactLife={fire:1.24,frost:.72,thunder:.29,chip:.24,dust:.43,spirit:.65,stake:.36,sky:.32};
const phase=i=> (Math.sin((i+.31)*78.233)*43758.5453)%1*.5+.5;
const palette=(...tones)=>tones.map(color);
function radialDirection(i){
  const y=1-2*((i+.5)%17)/17, angle=i*2.399963, r=Math.sqrt(1-y*y);
  return vec([r*Math.cos(angle),y,r*Math.sin(angle)]);
}
const impactGeometry=new Map();
function sharedGeometry(key, create){
  if(!impactGeometry.has(key)){
    const shape=geometry(create());
    shape.userData.sharedImpact=true;
    if(!key.startsWith('bolt'))shape.boundingSphere.set(new THREE.Vector3(),1.6);
    impactGeometry.set(key,shape);
  }
  return impactGeometry.get(key);
}

function flameLobes(){
  const data=sink(), shape=new THREE.IcosahedronGeometry(1,2), points=shape.getAttribute('position');
  const ink=palette(0x64291c,0xaa3821,0xdc571e,0xf29539,0xffdb97,0xffedbf);
  for(let i=0;i<11;i++){
    const axis=i?radialDirection(i>=6?i+5:i):vec([.14,.87,.44]).normalize();
    const center=axis.clone().multiplyScalar(i?.31+.24*phase(i):.09).toArray();
    const turn=new THREE.Quaternion().setFromUnitVectors(up,axis), r=i?.23+.15*phase(i+30):.39;
    for(let j=0;j<points.count;j++){
      const q=new THREE.Vector3().fromBufferAttribute(points,j);
      const warp=1+.15*Math.sin(6*q.x+q.z*7+i)+.09*Math.cos(7*q.y-i);
      const at=vec([q.x*r,q.y*r*(i?1.33:1.13),q.z*r*.89]).multiplyScalar(warp).applyQuaternion(turn);
      const shade=clamp(2.75-1.84*q.y+.87*q.z+.56*Math.sin(3*q.x+4*q.y+i)+(i?0:1.17),0,4.98);
      const tone=ink[Math.floor(shade)].clone().lerp(ink[Math.ceil(shade)],shade%1);
      sample(data,at,tone,center);
    }
  }
  shape.dispose();
  // Keep the tapered ART-Q tongues in the leading edges of the hot volume.
  for(const [i,{profile,widths}] of fireLicks.entries()){
    const axis=radialDirection(i*3+1);
    const turn=new THREE.Quaternion().setFromUnitVectors(up,axis);
    const strip=sink();
    const tints=profile.map((p,j)=>ink[4].clone().lerp(ink[1],j/profile.length));
    ribbon(strip,profile.map(p=>vec(p).multiplyScalar(.37)),widths.map(r=>r*.43),tints,5);
    const drift=axis.multiplyScalar(.42).toArray();
    for(let j=0;j<strip.position.length;j+=3){
      const p=new THREE.Vector3().fromArray(strip.position,j).applyQuaternion(turn);
      sample(data,p,new THREE.Color().fromArray(strip.color,j),drift);
    }
  }
  return data;
}

// Open skins reuse the ART-Q flame profiles. Cool rims and pointed tips
// fade through the mesh while the middle carries a slender hot vein.
// The M06/M13 flame profiles also support a steady, wood-fed fire. Keep
// the actual curved skins/rim fade, not the radial explosion lifecycle.
// Merge all rooted licks into one small mesh; no camera-facing cards, extra
// lights, depth/shadow passes or per-lick materials/objects.
export function createCampfireFlame(){
  const data=sink();data.indices=[];
  const red=color(0xd64416),orange=color(0xff8428),gold=color(0xffb94b),hot=color(0xffe6a0);
  // Larger central tongues plus lower, scattered split flames at the logs.
  const licks=[
    [0,.01,.01,1.01,.92,.25], [1,-.12,.02,.90,.79,2.32],
    [2,.11,-.04,.92,.84,4.13], [3,.04,.08,1.02,.85,5.13],
    [0,-.14,-.09,.67,.71,3.48],[0,.14,.09,.61,.63,1.17],
    [1,-.22,.07,.60,.82,5.84],[2,.22,-.10,.58,.68,2.71],
    [3,-.05,.20,.65,.74,.71],[2,.03,-.20,.57,.66,3.89],
    [0,.02,-.12,.43,.49,2.97], [1,.04,.16,.45,.61,4.74],
  ];
  for(const [i,[kind,x,z,height,width,yaw]] of licks.entries()){
    const {profile,widths}=fireLicks[kind],c=Math.cos(yaw),sn=Math.sin(yaw);
    const seed=i*2.399963;
    for(const angle of [yaw,yaw+Math.PI*.48]){
      const u=Math.cos(angle),v=Math.sin(angle),base=data.alpha.length;
      for(const [j,[px,py,pz]] of profile.entries()){
        const t=j/(profile.length-1);
        // An offset midline and curved cross-section make every lick a true
        // 3D fold. Red transparent edges and a thin hot vein reuse ART-Q ink.
        for(const [k,offset] of [-1,-.40,.30,1].entries()){
          const w=widths[j]*width*offset*(1-.33*ease(t,.48,1));
          const at=vec([x+(px*c-pz*sn)*height*.67+w*u,py*height,
            z+(px*sn+pz*c)*height*.67+w*v+.10*w*w]);
          const rim=k===0||k===3;
          const pigment=(rim?red:k===2?orange:gold).clone()
            .lerp(rim?orange:hot,(1-ease(t,.27,.80))*(rim?.22:.83));
          const alpha=[0,.96,.82,0][k]*(.36+.64*ease(t,0,.23))*(1-ease(t,.70,1));
          sample(data,at,pigment,[x,seed,z],alpha);
        }
        if(j)for(let k=0;k<3;k++){
          const a=base+(j-1)*4+k,b=a+4;
          data.indices.push(a,a+1,b+1,a,b+1,b);
        }
      }
    }
  }
  const mesh=glow(data,{motion:'hearth'});
  mesh.name='Campfire · rooted ART-Q flame folds';
  mesh.position.y=.19;
  mesh.raycast=()=>{};
  return {mesh,update(time){pulse(mesh,time,1.24,.89);}};
}

function flameFolds(){
  const data=sink(), ash=color(0xb33619), red=color(0xf16021),
    gold=color(0xff8f2d), white=color(0xffda9d);
  data.indices=[];
  for(let i=0;i<15;i++){
    const axis=radialDirection(i+(i%3===0?3:0));
    const turn=new THREE.Quaternion().setFromUnitVectors(up,axis);
    const {profile,widths}=fireLicks[i%fireLicks.length];
    const core=i>=13;
    const length=core?.48:.67+.28*phase(i+17);
    const width=core?.93:.65+.24*phase(i+21);
    const drift=axis.multiplyScalar(core?.055:.15+.18*phase(i+44)).toArray();
    for(let fold=0;fold<(i%3===0?2:1);fold++){
      const angle=i*2.31+fold*Math.PI*.48, c=Math.cos(angle), sn=Math.sin(angle);
      const rows=profile.map(([x,y,z],j)=>{
        const t=j/(profile.length-1);
        return [-1,-.38,.31,1].map((offset,k)=>{
          const w=widths[j]*width*offset*(1-.48*ease(t,.43,1));
          const bend=Math.sin(t*5.1+i)*.18*t*t;
          const at=vec([x*length+bend+w*c,y*length,z*length+w*sn+.10*w*w]).applyQuaternion(turn);
          const rim=k===0||k===3;
          const pigment=(rim?red:k===2?red:gold).clone().lerp(rim?ash:white,rim?t*.50:(core?.68:.34)*(1-t));
          const edge=[0,.94,.78,0][k], tip=1-ease(t,.71,1);
          return {at,pigment,alpha:edge*tip*(.26+.74*ease(t,0,.29))};
        });
      });
      // Each fold has its own pigment, drift and edge fade. Share vertices
      // within it only, retaining the exact transparent triangle order.
      const base=data.alpha.length;
      for(const row of rows)for(const v of row)sample(data,v.at,v.pigment,drift,v.alpha);
      for(let row=1;row<rows.length;row++)for(let k=0;k<3;k++){
        const a=base+(row-1)*4+k,b=a+4;
        data.indices.push(a,a+1,b+1,a,b+1,b);
      }
    }
  }
  return data;
}

function shards(kind){
  const data=sink(), frost=kind==='frost';
  const tones=frost?palette(0x91b9c8,0xf3fcff,0x527f99,0xaad2df):kind==='fire'?
    palette(0x9b512a,0xf3b85d,0xffe3a2,0xc47743):palette(0xa29e97,0xfffdfa,0xe4e0dc);
  for(let i=0;i<(frost?12:14);i++){
    const axis=radialDirection((i+3)%17), drift=axis.clone().multiplyScalar(.52+.36*phase(i+9)).toArray();
    const turn=new THREE.Quaternion().setFromUnitVectors(up,axis);
    if(frost){
      const fragment=sink();
      crystal(fragment,[0,0,0],vec([.035,0,0]),.13+.23*phase(i+30),.033+.014*(i%3),tones,i*.43);
      for(let j=0;j<fragment.position.length;j+=3){
        const at=new THREE.Vector3().fromArray(fragment.position,j).applyQuaternion(turn);
        sample(data,at,new THREE.Color().fromArray(fragment.color,j),drift);
      }
    }else{
      const w=.012+.011*phase(i+5), h=.045+.09*phase(i+30);
      const form=[[0,h,0],[-w,.02,0],[0,-.043,0],[w,.02,0],[0,.02,w],[0,.02,-w]];
      for(const j of [0,1,2,0,2,3,0,4,2,0,2,5])sample(data,vec(form[j]).applyQuaternion(turn),tones[i%tones.length],drift);
    }
  }
  return data;
}

const hazeForms=new Map();
// One low tail, two shoulders and a raised leading wisp. Keep the same four
// quads, shader and lifetime as the round cloud.
const soilPuffs=[[-.22,.06,0],[.12,.17,-.42],[.18,.21,.39],[.60,.40,.04]];
function hazeForm(count, flash, sweep){
  const key=sweep?-1:flash?0:count;
  if(hazeForms.has(key))return hazeForms.get(key);
  const at=[], fade=[], quad=[],indices=[];
  for(let i=0;i<count;i++){
    const axis=radialDirection(i*2+4), r=flash?0:.22+.30*phase(i+12);
    const base=i*4;
    indices.push(base,base+1,base+2,base,base+2,base+3);
    for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      if(sweep)at.push(...soilPuffs[i]);
      else at.push(axis.x*r,axis.y*r,axis.z*r);
      fade.push(.57+.43*phase(i+28),i*.81,.67+phase(i+3)*.50);
      quad.push(x,y);
    }
  }
  const form=new THREE.BufferGeometry();
  form.setAttribute('position',new THREE.Float32BufferAttribute(at,3));
  form.setAttribute('puff',new THREE.Float32BufferAttribute(fade,3));
  form.setAttribute('corner',new THREE.Float32BufferAttribute(quad,2));
  form.setIndex(indices);
  form.boundingSphere=new THREE.Sphere(new THREE.Vector3(),2.1);
  form.userData.sharedImpact=true;
  hazeForms.set(key,form);
  return form;
}

// One batch of soft wisps. The puffs rise (or settle for frost) in world Y.
function haze(group, count, tint, lift, flash=false, sweep=false){
  const mat=new THREE.ShaderMaterial({
    fog:true,transparent:true,depthWrite:false,
    blending:flash?THREE.AdditiveBlending:THREE.NormalBlending,
    uniforms:{...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
      lift:{value:lift},tint:{value:color(tint)},clock:{value:0},spread:{value:0},opacity:{value:0}},
    vertexShader:`
      uniform float clock, spread, lift;
      attribute vec3 puff;
      attribute vec2 corner;
      varying vec2 xy;
      varying vec3 pigment;
      varying float density;
      ${flash?'':'varying vec2 rotation;'}
      uniform vec3 tint;
      uniform float opacity;
      #include <fog_pars_vertex>
      void main(){
        vec3 q=position*(.32+spread)+vec3(position.z*.23,lift,-position.x*.19)*clock;
        vec4 mvPosition=modelViewMatrix*vec4(q,1.);
        float radius=${flash?'.42*spread':'.19+.41*spread'}*puff.z*length(modelMatrix[0].xyz);
        mvPosition.xy+=corner*radius;
        xy=corner;
        pigment=tint*(.62+.38*puff.x);
        density=opacity*puff.x;
        ${flash?'':'rotation=vec2(cos(puff.y+clock),sin(puff.y+clock));'}
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader:`
      ${flash?'':'uniform float clock; varying vec2 rotation;'}
      varying vec2 xy;
      varying vec3 pigment;
      varying float density;
      #include <fog_pars_fragment>
      void main(){
        float radius2=dot(xy,xy);
        if(radius2>=1.)discard;
        float d=sqrt(radius2);
        float envelope=1.-smoothstep(.10,1.,d);
        ${flash?'envelope*=envelope;':`
        // Compose sin(4*angle + phase) from the unit direction using
        // double-angle identities. The phase is constant over each puff.
        vec2 axis=xy+vec2(.0001,0.);
        float invRadius2=1./max(dot(axis,axis),1.e-20);
        float sin2=2.*axis.x*axis.y*invRadius2;
        float cos2=(axis.x*axis.x-axis.y*axis.y)*invRadius2;
        float wave=dot(vec2(2.*sin2*cos2,1.-2.*sin2*sin2),rotation);
        envelope*=smoothstep(.03,.55,envelope+.16*wave*sin(9.*d-2.*clock));`}
        if(envelope<=0.)discard;
        gl_FragColor=vec4(pigment,density*envelope);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  const mesh=new THREE.Mesh(hazeForm(count,flash,sweep),mat);
  mesh.renderOrder=flash?4:2;
  group.add(mesh);
  return (age,opacity,spread,travel=0)=>{
    if(sweep)mesh.position.x=travel;
    mesh.visible=opacity>.012;
    mat.uniforms.clock.value=age;
    mat.uniforms.opacity.value=opacity;
    mat.uniforms.spread.value=spread;
  };
}

// Large and small fire blooms use the same shader with distinct puff buffers.
export function prepareImpact(kind,refined){
  const sample=createArtQSkillGlow(kind,{x:0,y:0,z:0},null,
    {radius:kind==='fire'?2:1,seed:0,refined,tint:0xffffff});
  if(kind==='fire')haze(sample.group,5,0x463538,.90);
  sample.group.userData.kind=kind;
  return sample.group;
}

function radialImpact(group, kind, receipt){
  const {radius,seed,growth}=receipt, fire=kind==='fire', frost=kind==='frost', elemental=fire||frost;
  const bloom=growth?.impactSize??1,energyScale=growth?.glow??1,opacityScale=Math.max(growth?.alpha??1,receipt.passive?.alpha??1);
  const size=clamp(radius,elemental?.35:.16,elemental?4.5:1.8);
  group.scale.setScalar(size);
  group.rotation.y=seed;
  if(kind==='dust')group.scale.y*=.53;
  const sweep=kind==='dust'&&receipt.sweep;
  if(sweep){
    const along=point(sweep.forward),normal=point(sweep.up);
    group.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(along,normal,along.clone().cross(normal)));
  }
  if(kind==='chip'&&valid(receipt.normal)){
    group.quaternion.setFromUnitVectors(up,point(receipt.normal).normalize());
    group.rotateY(seed);
  }
  const hazeColor=kind==='spirit'&&growth?.palette?growth.palette.tint:{fire:0x463538,frost:0xc0d5dc,dust:sweep?0xd4b88b:0x9f876c,spirit:0xa789b9,
    stake:0xb6ac89,sky:0xabc9e2,chip:0xb6a18a}[kind];
  const smoke=kind==='chip'?null:haze(group,fire?(size>=1.6?8:5):frost?5:4,hazeColor,
    fire?.90:frost?-.19:kind==='spirit'?.38:sweep?.54:.20,false,sweep);
  const flash=elemental||kind==='sky'?haze(group,1,fire?0xffe0a2:0xdcf4ff,0,true):null;
  const open=fire&&receipt.refined;
  const body=fire?glow(open?sharedGeometry('flameFolds',flameFolds):sharedGeometry('flameLobes',flameLobes),
    {motion:open?'flame':'radial',side:open?THREE.DoubleSide:THREE.FrontSide}):null;
  const chipKind=elemental?kind:'chip';
  const chips=['dust','spirit'].includes(kind)?null:glow(sharedGeometry(chipKind,()=>shards(chipKind)),
    {motion:fire?'ember':'scatter',blend:frost?THREE.NormalBlending:THREE.AdditiveBlending});
  if(body){
    body.name=open?'Fire tongues':'Fire volume';
    if(open)body.scale.setScalar(bloom);
    group.add(body);
  }
  if(chips){
    if(!elemental)chips.material.uniforms.uTint.value.set(receipt.tint);
    chips.scale.setScalar(bloom);
    chips.renderOrder=3;
    group.add(chips);
  }
  return (age,t,reduced)=>{
    const spread=1-Math.pow(1-clamp(age/(fire?.23:.26),0,1),2.35);
    if(body){
      const opacity=(.54+.46*ease(age,0,.052))*(1-ease(age,.19,.48));
      body.material.depthWrite=!open&&opacity>.91;
      const accent=open&&receipt.polished&&receipt.skill==='M06'?.24*(1-ease(age,.045,.145)):0;
      const energy=open?1.68+accent-.56*ease(age,.08,.44):1.12-.37*ease(age,.12,.45);
      // The folded flame shader has zero coverage at t=0 for every vertex.
      // Keep the flash and embers on that frame, skip only the empty draw.
      if(open&&age===0)body.visible=false;
      else pulse(body,age,energy*energyScale,Math.min(open?.66:1,opacity*(open?.66:1)*opacityScale),spread);
    }
    const fireAccent=open&&receipt.polished&&receipt.skill==='M06';
    flash?.(age,(fire?(fireAccent?.77:.69):.61)*(1-ease(age,.018,fire?(fireAccent?.098:.09):.16)),.42+spread*.85*bloom);
    if(chips)pulse(chips,age,1.18*energyScale,Math.min(.98,(frost?.97:.84)*(1-ease(t,.27,.96))*opacityScale),Math.min(1,.13+age*(elemental?2.3:4.6)));
    if(sweep)smoke(age,.58*ease(t,0,.22)*(1-ease(t,.36,1))*(reduced?.60:1),spread*.88+t*.10,reduced?0:.54*spread);
    else smoke?.(age,(fire?.43:frost?.36:.38)*ease(t,.04,.33)*(1-ease(t,.49,1))*(reduced?.60:1), (spread*.81+t*.17)*bloom);
  };
}

/** One display-only effect. XYZ is authoritative Z-up world metres. */
export function createArtQSkillGlow(kind, xyz, xyz2, receipt){
  const pathSource=globalThis.HONRO_CORE?.cheonroeLightningPaths;
  const rich=kind==='thunder'&&receipt?.refined&&receipt.skill==='M05'&&Number.isFinite(receipt.lightningSeed)&&pathSource;
  // Delays stagger presentation only. All confirmed contacts have already
  // occurred together at the existing 42-step cast boundary.
  const onset=rich&&receipt.ordinal>0?.014+.080*(receipt.lightningSeed/4294967296):0;
  const life=rich?.9+onset:receipt&&Object.hasOwn(impactLife,kind)?impactLife[kind]:
    Object.hasOwn(glowLife,kind)?glowLife[kind]:0;
  if(!life||!valid(xyz)||kind==='thunder'&&!valid(xyz2))return null;
  const start=point(xyz);
  const end=kind==='thunder'?point(xyz2):null;
  if(end && end.distanceToSquared(start)<1e-6)return null;
  const group=new THREE.Group();
  group.name=(receipt?'Impact · ':'ART-Q · ')+kind;
  group.position.copy(start);
  group.visible=false;
  const strike=rich?richStrike(group,start,end,receipt.lightningSeed,pathSource,haze,receipt.growth):null;
  const animate=strike?null:receipt&&kind!=='thunder'?radialImpact(group,kind,receipt):
    {thunder,fire,frost}[kind](group,start,end,receipt);
  // Visual meshes never participate in aim picking or shadow passes.
  group.traverse(item=>{if(item.isMesh)item.raycast=()=>{};});
  return {
    group, life, onset,
    update(age,reduced){
      group.visible=age>=onset&&age<life;
      if(group.visible){
        if(strike)strike.update(age-onset,reduced);
        else animate(age,clamp(age/life,0,1),reduced);
      }
    },
    dispose(){
      group.removeFromParent();
      strike?.dispose();
      group.traverse(item=>{
        if(!item.isMesh)return;
        if(!item.geometry.userData.sharedImpact)item.geometry.dispose();
        item.material.dispose();
      });
    },
  };
}
