import {THREE} from '../characters/world-api.mjs';

const up = new THREE.Vector3(0, 1, 0);
const tint = (color, strength) => new THREE.MeshStandardMaterial({
  color:0x28212a, emissive:color, emissiveIntensity:strength, roughness:.87,
});
const valid = xyz => xyz&&[xyz.x,xyz.y,xyz.z].every(Number.isFinite);
const v = xyz => new THREE.Vector3(xyz.x, xyz.z, xyz.y);
const vector = ([x,y,z]) => new THREE.Vector3(x,y,z);

export const glowLife = Object.freeze({thunder:.42, fire:.78, frost:.62});

export function lanternFlame(){
  const profile = [[0,0],[.064,.006],[.083,.048],[.059,.105],[.031,.161],[0,.191]];
  const flame = new THREE.Mesh(new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(...p)),7),
    tint(0xff9b3c,1.05));
  flame.name = 'Lantern flame';
  return flame;
}

export function spiritPaper(material){
  if(material.name!=='Lamp paper')return material;
  const copy=material.clone();
  copy.color.setHex(0x89647d);
  copy.emissive.setHex(0xb579ab);
  copy.emissiveIntensity=.62;
  return copy;
}

function streak(group, points, thickness, color) {
  const path = new THREE.CatmullRomCurve3(points.map(vector),false,'centripetal');
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(path,points.length*2,thickness,4,false), color);
  group.add(mesh);
}

function thunder(group, shell, core){
  const strike = [[0,3.3,0],[-.14,2.6,.06],[-.44,2.12,.08],[.24,1.46,.13],[-.10,.69,-.13],[0,.04,0]];
  // Taper the branches while retaining the direction changes of the main bolt.
  const segment = (a,b,width,mat)=>{
    const start=vector(a), end=vector(b), d=end.clone().sub(start);
    const part=new THREE.Mesh(new THREE.CylinderGeometry(width*.67,width,d.length(),5),mat);
    part.position.copy(start).lerp(end,.5);
    part.quaternion.setFromUnitVectors(up,d.normalize());
    group.add(part);
  };
  for(let i=1;i<strike.length;i++){
    segment(strike[i-1], strike[i], i%2?.026:.034, core);
  }
  const forks=[
    [strike[2],[-.85,1.48,.04],[-1,.96,-.07]],
    [strike[3],[.62,1.22,.33],[.84,.81,.26]],
    [strike[4],[-.48,.38,-.34],[-.69,.21,-.43]],
  ];
  for(const [a,b,c] of forks){
    segment(a,b,.019,shell);
    segment(b,c,.012,shell);
  }
}

function fire(group,shell,core){
  const tongues=[
    [[-.34,.02,.04],[-.42,.34,.12],[-.27,.61,.03],[-.39,.83,-.08]],
    [[0,.03,0],[.13,.38,-.05],[.04,.7,-.21],[.23,1.02,-.24]],
    [[.27,.02,.18],[.42,.31,.23],[.48,.48,.15],[.40,.59,-.04]],
  ];
  for(const [i,line] of tongues.entries()){
    const blade = new THREE.Mesh(new THREE.LatheGeometry([
      new THREE.Vector2(0,0),new THREE.Vector2(.105,.09),new THREE.Vector2(.134,.31),
      new THREE.Vector2(.067,.61),new THREE.Vector2(0,1),
    ],7),shell);
    blade.position.copy(vector(line[0]));
    const end=vector(line.at(-1)).sub(blade.position);
    blade.scale.y=end.length();
    blade.quaternion.setFromUnitVectors(up,end.normalize());
    group.add(blade);
    if(i===1)streak(group,line,.032,core);
  }
}

function frost(group,shell,core){
  const shards=[[-.47,.18,.12,.54],[-.24,.31,-.19,.99],[.05,.17,.06,.78],
    [.32,.12,-.13,1.24],[.52,.27,.13,.57],[.14,.04,.31,.44]];
  for(const [i,[x,y,z,height]] of shards.entries()){
    const shard=new THREE.Mesh(new THREE.ConeGeometry(.105+i%2*.026,height,4),i%3===1?core:shell);
    shard.position.set(x,y+height/2,z);
    shard.rotation.z=-x*.68;
    shard.rotation.x=z*.53;
    group.add(shard);
  }
}

/** Render-only receipt. xyz is a confirmed Z-up world point (metres). */
export function skillGlow(kind, xyz, xyz2){
  const palettes={thunder:[0x6295f9,0xc0e7ff],fire:[0xe05925,0xffc35e],frost:[0x69a1c1,0xc0e7ef]};
  const palette=palettes[kind];
  if(!Object.hasOwn(palettes,kind)||!valid(xyz)||kind==='thunder'&&!valid(xyz2))return null;
  const group=new THREE.Group();
  const shell=tint(palette[0],.74), core=tint(palette[1],.96);
  const draw={thunder,fire,frost}[kind];
  draw(group,shell,core);
  group.position.copy(v(xyz));
  if(kind==='thunder'&&xyz2){
    const d=v(xyz2).sub(group.position);
    if(d.lengthSq()>0){
      group.scale.y=d.length()/3.3;
      group.quaternion.setFromUnitVectors(up,d.normalize());
    }
  }
  const scale=group.scale.clone();
  return {
    group,
    update(age,reduced){
      const life=glowLife[kind];
      group.visible=age>=0&&age<life;
      if(!group.visible)return;
      const phase=age/life;
      const energy=(.28+.72*Math.min(1,phase*12))*Math.pow(1-phase,.79);
      shell.emissiveIntensity=.88*energy;
      core.emissiveIntensity=1.44*energy;
      if(kind!=='thunder'&&!reduced){
        group.scale.copy(scale);
        group.scale.y*=.55+.45*Math.min(1,phase*4);
      }
    },
  };
}

function glowMaterial(color,strength,radius,isFloor){
  return new THREE.ShaderMaterial({
    uniforms:{tint:{value:new THREE.Color(color)},strength:{value:strength},radius:{value:radius}},
    transparent:true, depthWrite:false, blending:THREE.AdditiveBlending,
    vertexShader:`
      varying vec2 offset;
      void main() {
        offset=${isFloor?'position.xz':'position.xy'};
        gl_Position=projectionMatrix * modelViewMatrix * vec4(position,1.0);
      }`,
    fragmentShader:`
      uniform vec3 tint;
      uniform float strength;
      uniform float radius;
      varying vec2 offset;
      void main() {
        float fade = 1.0-smoothstep(0.04,1.0,length(offset)/radius);
        gl_FragColor=vec4(tint, strength*fade*fade);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

export function airGlow(radius){
  return new THREE.Mesh(new THREE.PlaneGeometry(2*radius,2*radius),glowMaterial(0xffaa50,.20,radius,false));
}

const receivers = new Set(['path','pathEdge','grass','dirt','rock','stairs','ramp']);
const terrainOnly = new Set(['ground','valley','water','riverbed','ramp','stairs']);

/** Conservative footprint: the projected X/Y bounds of blockers limit the radius.
 * At the receiver, use actual authored triangles and a single elevation band.
 */
export function floorGlow(origin, radius, ground, blockers, owner){
  let limit=radius;
  for(const {id,kind,points} of blockers){
    if(id===owner||terrainOnly.has(kind))continue;
    for(let i=0;i<points.length;i+=9){
      const x=[points[i],points[i+3],points[i+6]], z=[points[i+1],points[i+4],points[i+7]];
      const y=[points[i+2],points[i+5],points[i+8]];
      if(Math.max(...y)<origin.y+.05||Math.min(...y)>origin.y+1.7)continue;
      const distance=(p,lo,hi)=>Math.max(0,lo-p,p-hi);
      const dx=distance(origin.x,Math.min(...x),Math.max(...x));
      const dz=distance(origin.z,Math.min(...z),Math.max(...z));
      limit=Math.min(limit, Math.hypot(dx,dz)-.045);
    }
  }
  if(limit<.35)return null;
  const vertices=[];
  for(const mesh of ground){
    if(!receivers.has(mesh.name))continue;
    const a=mesh.geometry.getAttribute('position');
    for(let i=0;i<a.count;i+=3){
      const x=[],y=[],z=[];
      for(let j=i;j<i+3;j++){
        x.push(a.getX(j)-origin.x);
        y.push(a.getY(j)-origin.y);
        z.push(a.getZ(j)-origin.z);
      }
      if(y.some(h=>Math.abs(h)>.12)||Math.min(...x)>limit||Math.max(...x)<-limit||
         Math.min(...z)>limit||Math.max(...z)<-limit)continue;
      for(let j=0;j<3;j++)vertices.push(x[j],y[j]+.008,z[j]);
    }
  }
  if(!vertices.length)return null;
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  const mesh=new THREE.Mesh(geometry,glowMaterial(0xfb9d4f,.26,limit,true));
  mesh.position.copy(origin);
  mesh.name='Lantern floor reflection';
  return mesh;
}
