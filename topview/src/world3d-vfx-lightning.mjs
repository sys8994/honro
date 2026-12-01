import {THREE} from '../characters/world-api.mjs';

const directUp=new THREE.Vector3(0,1,0);
const pixelsPerMetre=112.5;
const goldAngle=2.399963;

export function boltInSpace(paths,seed,length){
  const roll=seed/4294967296*Math.PI*2;
  const trunk=paths.trunk.map(({x,y},i)=>{
    const wobble=roll+.71*Math.sin(i*.57+roll);
    const sway=x/pixelsPerMetre*3.8;
    return new THREE.Vector3(sway*Math.cos(wobble),y/pixelsPerMetre,sway*Math.sin(wobble));
  });
  trunk[0].set(0,0,0);trunk.at(-1).set(0,length,0);
  function traceAt(y){
    const i=paths.trunk.findIndex(q=>q.y>=y);
    if(i<=0)return trunk[Math.max(0,i)].clone();
    const a=paths.trunk[i-1],b=paths.trunk[i];
    return trunk[i-1].clone().lerp(trunk[i],(y-a.y)/(b.y-a.y));
  }
  const joints=new Map();
  const forks=paths.forks.map((line,i)=>{
    const p=line[0],parent=traceAt(p.y);
    const angle=roll+i*goldAngle, dx=Math.cos(angle), dz=Math.sin(angle);
    return line.map(q=>{
      const side=(q.x-p.x)/pixelsPerMetre*1.46;
      const f=(q.y-p.y)/pixelsPerMetre;
      const point=parent.clone().add(new THREE.Vector3(dx*side-dz*f*.16,f,dz*side+dx*f*.16));
      joints.set(q,{point,angle});
      return point;
    });
  });
  const twigs=paths.twigs.map((line,i)=>{
    const p=line[0],{point,angle}=joints.get(p);
    const bend=angle+(i%2===0?.83:-.87);
    return line.map(q=>{
      const side=(q.x-p.x)/pixelsPerMetre*1.44;
      return point.clone().add(new THREE.Vector3(Math.cos(bend)*side,(q.y-p.y)/pixelsPerMetre,Math.sin(bend)*side));
    });
  });
  const contact=Array.from({length:9},(_,i)=>{
    const a=roll+i*goldAngle, r=.22+.27*(.5+.5*Math.sin(i*4.91+roll));
    return [new THREE.Vector3(0,length,0),
      new THREE.Vector3(Math.cos(a+.24)*r*.51,length-.12-Math.sin(i*2)*.12,Math.sin(a+.24)*r*.51),
      new THREE.Vector3(Math.cos(a)*r,length-.19-Math.sin(i*2)*.25,Math.sin(a)*r)];
  });
  return {trunk,forks,twigs,contact};
}

const rgba=(hex,a)=>{const c=new THREE.Color(hex);return [c.r,c.g,c.b,a];};
const trunkInk=[
  [-1,0x548fe9,0],[-.52,0x548fe9,.14],[-.26,0x89baff,.31],[-.105,0xd9f1ff,.88],
  [0,0xffffff,1],[.105,0xd9f1ff,.88],[.26,0x89baff,.31],[.52,0x548fe9,.14],[1,0x548fe9,0],
].map(([at,h,a])=>[at,rgba(h,a)]);
const fineInk=[[-1,rgba(0x76acfb,0)],[0,rgba(0xd6eeff,.76)],[1,rgba(0x76acfb,0)]];

function meshGeometry(paths){
  const positions=[],tangent=[],side=[],pigment=[],indices=[];
  function ink(line,width,colors,taper=false){
    const start=side.length;
    const n=colors.length;
    for(const [i,p] of line.entries()){
      const axis=line[Math.min(i+1,line.length-1)].clone().sub(line[Math.max(0,i-1)]).normalize();
      const t=i/(line.length-1);
      const widthAt=width*(taper?1-.85*t:.87+.13*Math.sin(t*Math.PI));
      for(const [offset,color] of colors){
        positions.push(p.x,p.y,p.z);
        tangent.push(axis.x,axis.y,axis.z);
        side.push(widthAt*offset);
        pigment.push(...color);
      }
      if(i)for(let j=0;j<n-1;j++){
        const a=start+(i-1)*n+j,b=a+n;
        indices.push(a,a+1,b+1,a,b+1,b);
      }
    }
  }
  ink(paths.trunk,.128,trunkInk);
  for(const fork of paths.forks)ink(fork,.034,fineInk,true);
  for(const twig of paths.twigs)ink(twig,.022,fineInk,true);
  for(const ray of paths.contact)ink(ray,.027,fineInk,true);
  const geo=new THREE.BufferGeometry();
  for(const [key,array,width] of [['position',positions,3],['along',tangent,3],['offset',side,1],['inkColor',pigment,4]])
    geo.setAttribute(key,new THREE.Float32BufferAttribute(array,width));
  geo.setIndex(indices);
  geo.computeBoundingSphere();
  geo.boundingSphere.radius+=.18;
  return geo;
}

export function richStrike(group,start,end,seed,pathSource,haze,growth){
  const axis=end.clone().sub(start),len=axis.length();
  const bolt=new THREE.Group();
  bolt.quaternion.setFromUnitVectors(directUp,axis.normalize());
  group.add(bolt);
  const geometries=[];
  const geometry=phase=>geometries[phase]??=meshGeometry(boltInSpace(pathSource(0,0,0,len*pixelsPerMetre,phase,seed),seed,len));
  const material=new THREE.ShaderMaterial({
    fog:true,transparent:true,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true,
    blending:THREE.AdditiveBlending,
    uniforms:{...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),power:{value:0},width:{value:growth?.width??1},energy:{value:growth?.glow??1}},
    vertexShader:`
      attribute vec3 along;
      attribute float offset;
      attribute vec4 inkColor;
      varying vec4 ink;
      uniform float width;
      #include <fog_pars_vertex>
      void main(){
        vec4 mvPosition=modelViewMatrix*vec4(position,1.0);
        vec3 d=normalize(mat3(modelViewMatrix)*along);
        vec3 side=cross(d,normalize(-mvPosition.xyz));
        if(dot(side,side)<.0001)side=cross(d,vec3(0.0,1.0,0.0));
        mvPosition.xyz+=normalize(side)*offset*width;
        gl_Position=projectionMatrix*mvPosition;
        ink=inkColor;
        #include <fog_vertex>
      }`,
    fragmentShader:`
      varying vec4 ink;
      uniform float power;
      uniform float energy;
      #include <fog_pars_fragment>
      void main(){
        gl_FragColor=vec4(ink.rgb*(.79+power*.66)*energy,min(1.,ink.a*power));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  const mesh=new THREE.Mesh(geometry(0),material);
  mesh.renderOrder=3;
  bolt.add(mesh);
  const contact=new THREE.Group();
  contact.position.copy(end).sub(start);
  group.add(contact);
  const halo=haze(contact,1,growth?.accent??0xaed6ff,0,true);
  return {
    update(age,reduced){
      const t=age/.9,phase=reduced?0:Math.min(2,Math.floor(t*7));
      const envelope=(1-t)**1.32;
      const flicker=reduced?1:1-.21*Math.sin(age*64)**2+.11*Math.sin(age*26);
      mesh.geometry=geometry(phase);
      material.uniforms.power.value=envelope*flicker;
      halo(age,Math.min(.96,.84*envelope*flicker*(growth?.alpha??1)),(1.35+t*.46)*(growth?.size??1));
    },
    dispose(){
      for(const form of geometries)if(form&&form!==mesh.geometry)form.dispose();
    },
  };
}
