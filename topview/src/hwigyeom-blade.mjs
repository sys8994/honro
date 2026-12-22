import {THREE} from '../characters/world-api.mjs';

// Hwigyeom's hwando as the game presents it (2026-12-14 user direction:
// seen from his eyes it read short and blunt). The authored source
// (tools/character-pipeline/hwigyeom_equipment.py) keeps its proportions;
// the shipped model is reshaped once at load, in the Sword and Sheath bone
// frames (+Y along the blade, +X the edge side, Z the flat's thickness).
// Bones, sockets other than the blade's own, clips and HPX are untouched:
// melee reach is the art's rule, never the mesh's length.
export const bladeShape=Object.freeze({heel:.087,tip:.805,length:1.14,width:.68,thickness:.78,
  // The last span narrows further so the point reads sharp at a distance.
  point:[.58,.805],pointNarrow:.32,sheathMouth:.111});

// The source blade's mild curve, and the scabbard's centre line.
const bladeCurve=[[.087,0],[.27,.001],[.51,.009],[.675,.023],[.758,.034],[.805,.042]];
const sheathCurve=[[.086,.008],[.139,.006],[.569,.012],[.608,.016],[.757,.030],[.791,.037],[.827,.043]];
const along=(table,y)=>{
  if(y<=table[0][0])return table[0][1];
  for(let i=1;i<table.length;i++)if(y<=table[i][0]){
    const [a,p]=table[i-1],[b,q]=table[i];return p+(q-p)*(y-a)/(b-a);
  }
  return table.at(-1)[1];
};
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};

// Blade frame [x,y,z] → reshaped [x,y,z], with the frame's scale for normals.
function blade([x,y,z]){
  const {heel,length,width,thickness,point,pointNarrow}=bladeShape;
  if(y<=heel+1e-4)return null;
  const c=along(bladeCurve,y),narrow=width*(1-pointNarrow*smooth((y-point[0])/(point[1]-point[0])));
  return {at:[c+(x-c)*narrow,heel+(y-heel)*length,z*thickness],scale:[narrow,length,thickness]};
}
function sheath([x,y,z]){
  const {sheathMouth,length,width,thickness}=bladeShape;
  if(y<=sheathMouth)return null;
  // The scabbard keeps its wall: it slims less than the blade it covers.
  const c=along(sheathCurve,y),w=.5+.5*width;
  return {at:[c+(x-c)*w,sheathMouth+(y-sheathMouth)*length,z*(.5+.5*thickness)],scale:[w,length,.5+.5*thickness]};
}

// Blade-frame position of a reshaped point (sockets, glow).
export function shapedBladePoint(x,y,z=0){return blade([x,y,z])?.at??[x,y,z];}

export function shapeHwigyeomBlade(scene){
  if(scene.userData.hwigyeomBlade)return;
  scene.userData.hwigyeomBlade=true;
  scene.updateWorldMatrix(true,true);
  const v=new THREE.Vector3(),n=new THREE.Vector3();
  scene.traverse(part=>{
    if(!part.isSkinnedMesh)return;
    const bones=part.skeleton.bones,geometry=part.geometry;
    const frames=[['Sword',blade],['Sheath',sheath]].map(([name,shape])=>{
      const index=bones.findIndex(bone=>bone.name===name);
      if(index<0)return null;
      const into=part.skeleton.boneInverses[index].clone().multiply(part.bindMatrix);
      const out=into.clone().invert();
      return {index,shape,into,out,normalIn:new THREE.Matrix3().getNormalMatrix(into),normalOut:new THREE.Matrix3().getNormalMatrix(out)};
    }).filter(Boolean);
    if(!frames.length)return;
    const position=geometry.attributes.position,normal=geometry.attributes.normal;
    const skinIndex=geometry.attributes.skinIndex,skinWeight=geometry.attributes.skinWeight;
    let changed=false;
    for(let i=0;i<position.count;i++){
      for(const frame of frames){
        let weight=0;
        for(let k=0;k<4;k++)if(skinIndex.getComponent(i,k)===frame.index)weight+=skinWeight.getComponent(i,k);
        if(weight<.99)continue;
        v.fromBufferAttribute(position,i).applyMatrix4(frame.into);
        const shaped=frame.shape(v.toArray());
        if(!shaped)break;
        v.fromArray(shaped.at).applyMatrix4(frame.out);
        position.setXYZ(i,v.x,v.y,v.z);
        if(normal){
          n.fromBufferAttribute(normal,i).applyMatrix3(frame.normalIn);
          n.set(n.x/shaped.scale[0],n.y/shaped.scale[1],n.z/shaped.scale[2]).applyMatrix3(frame.normalOut).normalize();
          normal.setXYZ(i,n.x,n.y,n.z);
        }
        changed=true;
        break;
      }
    }
    if(changed){
      position.needsUpdate=true;
      if(normal)normal.needsUpdate=true;
      geometry.computeBoundingBox();geometry.computeBoundingSphere();
    }
  });
  // The blade's own sockets follow the steel (trails and glints read them).
  for(const name of ['SwordTip','SwordEdge']){
    const socket=scene.getObjectByName(name);
    if(socket)socket.position.fromArray(shapedBladePoint(socket.position.x,socket.position.y,socket.position.z));
  }
}

// Sword-qi charge: the steel slowly whitens from the guard to the point,
// a cold breath on the blade rather than a spell's halo. Additive and
// depth-tested; presentation only.
const glowVertex=`
varying vec2 vBlade;
void main(){
  vBlade=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
}`;
const glowFragment=`
uniform float charge;
uniform float time;
varying vec2 vBlade;
float hash(float x){return fract(sin(x*127.1)*43758.5453);}
float noise(float x){float i=floor(x),f=fract(x);return mix(hash(i),hash(i+1.0),f*f*(3.0-2.0*f));}
void main(){
  float along=vBlade.y,across=abs(vBlade.x*2.0-1.0);
  // The white climbs from the guard toward the point as the charge builds.
  float reach=smoothstep(along-.18,along+.02,charge*1.18);
  // Uneven, breathing light: a frost creeping over steel, not a neon bar.
  float grain=.72+.28*noise(along*23.0-time*1.7)*noise(along*7.0+time*.6);
  // A pale sheen over the whole flat, brightest along the middle.
  float core=.45*exp(-across*across*2.5)+.55*exp(-across*across*12.0);
  float point=1.0-smoothstep(.86,1.0,along)*.55;
  float a=.95*reach*grain*core*point*(.18+.82*charge*charge);
  gl_FragColor=vec4(vec3(.86,.90,.90)*a,a);
  gl_FragColor=sRGBTransferEOTF(gl_FragColor);
  #include <colorspace_fragment>
}`;

export function createBladeGlow(sword){
  if(!sword)return null;
  const {heel}=bladeShape,steps=18,positions=[],uvs=[],index=[];
  const tip=shapedBladePoint(.042,bladeShape.tip);
  // A ribbon over each flat (just off the steel, so the blade does not hide
  // it) and one through the edge line, slightly wider than the blade.
  for(const plane of [-1,1,0]){
    const base=positions.length/3;
    for(let s=0;s<=steps;s++){
      const t=s/steps,y=heel+(tip[1]-heel)*t;
      const c=along(bladeCurve,heel+(bladeShape.tip-heel)*t);
      const half=.030*(1-.7*smooth((t-.7)/.3));
      for(const side of [-1,1]){
        positions.push(...(plane?[c+side*half,y,plane*.0062]:[c,y,side*half]));
        uvs.push(side<0?0:1,t);
      }
      if(s<steps){const a=base+s*2;index.push(a,a+1,a+2,a+1,a+3,a+2);}
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
  geometry.setIndex(index);
  const material=new THREE.ShaderMaterial({uniforms:{charge:{value:0},time:{value:0}},
    vertexShader:glowVertex,fragmentShader:glowFragment,transparent:true,depthWrite:false,
    blending:THREE.AdditiveBlending,side:THREE.DoubleSide});
  const mesh=new THREE.Mesh(geometry,material);
  mesh.name='HwigyeomBladeGlow';
  mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=3;
  sword.add(mesh);
  return mesh;
}

export function setBladeGlow(glow,charge,seconds){
  if(!glow)return;
  glow.visible=charge>.005;
  glow.material.uniforms.charge.value=charge;
  glow.material.uniforms.time.value=seconds;
}
