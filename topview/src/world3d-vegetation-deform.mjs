import {THREE} from '../characters/world-api.mjs';
import {pineTrunkOffset,pineTrunkRange} from './cte/vegetation.mjs';

// Heights are in the local metres of the Step 1 GLB masters. Every stem,
// branch, needle fan and impostor samples the same continuous field.
const recovery=1.52, branchStart=.61, branchEnd=2.72, crownStart=1.84, crownEnd=4.36;
const bendStart=.37, bendEnd=4.83, wallStart=.31, wallEnd=2.19;
// ART-Q2 fans first reach their broad lateral envelope near this source height.
const crownReach=3.12, crownShelf=2.30;
const branchSpread=.22, crownSpread=.18, bendX=.57, bendZ=.25;
const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
const weight=(y,a,b)=>{
  const t=clamp((y-a)/(b-a),0,1);
  return t*t*(3-2*t);
};
const localNormal=({x,y,z},yaw)=>{
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const length=Math.hypot(x,y,z);
  return length?[(c*x-s*y)/length,clamp(z/length,0,1)-1,(s*x+c*y)/length]:[0,0,0];
};
const wallShift=(s,dy,spread,crown,bend)=>{
  const reach=crownReach+.67*Math.max(0,spread)+.55*Math.max(0,crown)+
    .56*Math.abs(bend);
  const clearance=s*recovery/2+(1+dy)*(crownShelf+dy*recovery/2)/Math.max(s,.001);
  return Math.max(0,reach-clearance);
};

// Main colour and shadow draws consume the same two vec4 attributes. ROCK
// and SHRUB contact orientation comes from their ordinary instance matrix.
export function vegetationCoefficients(kind,row,yaw=0){
  if(!['pine','rock','shrub'].includes(kind))return null;
  const pose=row.vegetationPose??row.cteAnchor?.vegetationPose;
  const variation=row.variation??row.cteAnchor?.variation;
  const trunkExtension=kind==='pine'?row.trunkExtension??0:0;
  if(!pose&&!variation&&!trunkExtension)return null;
  const normal=pose?.normal;
  const [nx,dy,nz]=kind==='pine'&&normal?localNormal(normal,yaw):[0,0,0];
  const strength=Number.isFinite(variation?.strength)?clamp(variation.strength,0,1):0;
  const value=name=>{
    const amount=variation?.parameters?.[name];
    return Number.isFinite(amount)?clamp(amount,-1,1):0;
  };
  return kind==='pine'?{kind,deform:[nx,dy,nz,strength*value('bend')],
    contact:[strength*value('spread'),strength*value('crown'),trunkExtension,value('tint')]}:
    {kind,deform:[0,0,0,0],contact:[0,0,strength*value('form'),value('tint')]};
}

export function deformVegetationPoint(point,coefficients,target=new THREE.Vector3()){
  const {x,y,z}=point;
  if(!coefficients)return target.copy(point);
  const [nx,dy,nz,bend]=coefficients.deform;
  const [spread,crown,form]=coefficients.contact;
  if(coefficients.kind!=='pine'){
    const shrub=coefficients.kind==='shrub',w=weight(y,shrub ? .087 : 0,shrub ? .44 : 1.03);
    return target.set(x*(1+.16*form*w),y*(1+.13*form*w),z*(1-.10*form*w));
  }
  const t=clamp(y/recovery,0,1),t2=t*t;
  const remaining=1-t2*(3-2*t);
  const integral=recovery*(t+t2*t*(-1+.5*t))+Math.min(0,y);
  const upper=weight(y,crownStart,crownEnd),branches=weight(y,branchStart,branchEnd);
  const radial=1+branchSpread*spread*branches+crownSpread*crown*upper;
  const contact=Math.hypot(nx,nz);
  const ax=contact>1e-7?nx/contact:1,az=contact>1e-7?nz/contact:0;
  const ring=(ax*x+az*z)*radial;
  const shift=integral*contact+dy*remaining*ring+
    wallShift(contact,dy,spread,crown,bend)*weight(y,wallStart,wallEnd);
  const sway=bend*weight(y,bendStart,bendEnd);
  const height=y+dy*integral-contact*remaining*ring;
  return target.set(x*radial+ax*shift+bendX*sway,height+pineTrunkOffset(height,form),z*radial+az*shift+bendZ*sway);
}

// Bounds enclose the position field even at intermediate ramp heights, where
// the extrema can be away from the rest box corners.
export function deformVegetationBounds(box,coefficients,target=new THREE.Box3()){
  target.copy(box);
  if(!coefficients||box.isEmpty())return target;
  const {min,max}=box, x=Math.max(Math.abs(min.x),Math.abs(max.x)),
    z=Math.max(Math.abs(min.z),Math.abs(max.z));
  const [nx,dy,nz,bend]=coefficients.deform;
  const [spread,crown,form]=coefficients.contact;
  if(coefficients.kind!=='pine'){
    const shrub=coefficients.kind==='shrub',w=weight(max.y,shrub ? .087 : 0,shrub ? .44 : 1.03);
    const dx=.16*Math.abs(form)*w*x,dz=.10*Math.abs(form)*w*z;
    const height=.13*form*w*Math.max(max.y,0);
    target.min.add(new THREE.Vector3(-dx,Math.min(height,0),-dz));
    target.max.add(new THREE.Vector3(dx,Math.max(height,0),dz));
    return target;
  }
  const maxRadial=branchSpread*Math.abs(spread)*weight(max.y,branchStart,branchEnd)+
    crownSpread*Math.abs(crown)*weight(max.y,crownStart,crownEnd);
  const contact=Math.hypot(nx,nz);
  const ax=contact>1e-7?nx/contact:1,az=contact>1e-7?nz/contact:0;
  const ring=weight(recovery-min.y,0,recovery)*(Math.abs(ax)*x+Math.abs(az)*z)*(1+maxRadial);
  const horizontal=wallShift(contact,dy,spread,crown,bend)*
    weight(max.y,wallStart,wallEnd)+contact*(recovery/2);
  const lowerOffset=Math.min(0,min.y)*contact;
  const sway=bend*weight(max.y,bendStart,bendEnd);
  const padX=x*maxRadial+Math.abs(ax*dy)*ring;
  const padZ=z*maxRadial+Math.abs(az*dy)*ring;
  const lowerCompensation=dy*Math.min(min.y,0);
  target.min.set(min.x-padX+Math.min(ax*horizontal,ax*lowerOffset)+Math.min(bendX*sway,0),
    min.y+dy*(recovery/2)-contact*ring,
    min.z-padZ+Math.min(az*horizontal,az*lowerOffset)+Math.min(bendZ*sway,0));
  target.max.set(max.x+padX+Math.max(ax*horizontal,ax*lowerOffset)+Math.max(bendX*sway,0),
    max.y+lowerCompensation+contact*ring,
    max.z+padZ+Math.max(az*horizontal,az*lowerOffset)+Math.max(bendZ*sway,0));
  target.min.y+=pineTrunkOffset(target.min.y,form);
  target.max.y+=pineTrunkOffset(target.max.y,form);
  return target;
}

// Each compact pick/cutaway proxy follows its local tangent frame. Sampling
// takes place at pose changes; the draw loop only consumes the GPU buffers.
export function deformVegetationProxy(matrix,coefficients,target=new THREE.Matrix4()){
  if(!coefficients)return target.copy(matrix);
  const center=new THREE.Vector3(),x=new THREE.Vector3(),y=new THREE.Vector3(),z=new THREE.Vector3();
  center.setFromMatrixPosition(matrix);
  matrix.extractBasis(x,y,z);
  const a=new THREE.Vector3(),b=new THREE.Vector3(),h=.001;
  for(const axis of [x,y,z]){
    deformVegetationPoint(a.copy(center).addScaledVector(axis,h),coefficients,a);
    deformVegetationPoint(b.copy(center).addScaledVector(axis,-h),coefficients,b);
    axis.subVectors(a,b).multiplyScalar(.5/h);
  }
  return target.makeBasis(x,y,z).setPosition(deformVegetationPoint(center,coefficients,center));
}

const common=`
attribute vec4 propDeform;
attribute vec4 propContact;

vec2 honroVegRamp(float y,float a,float b) {
  float t=clamp((y-a)/(b-a),0.0,1.0);
  return vec2(t*t*(3.0-2.0*t),6.0*t*(1.0-t)/(b-a));
}
bool honroVegRestShape() {
  return all(equal(propDeform,vec4(0.0))) && all(equal(propContact.xyz,vec3(0.0)));
}
`;

const pine=`
vec3 honroVegFrame(vec3 p,out mat3 j) {
  if(honroVegRestShape()) { j=mat3(1.0); return p; }
  float y=p.y;
  float t=clamp(y/${recovery},0.0,1.0), t2=t*t;
  float w=1.0-t2*(3.0-2.0*t);
  float dw=-6.0*t*(1.0-t)/${recovery};
  float intake=${recovery}*(t+t2*t*(-1.0+0.5*t))+min(0.0,y);
  vec2 b=honroVegRamp(y,${branchStart},${branchEnd});
  vec2 c=honroVegRamp(y,${crownStart},${crownEnd});
  vec2 sway=propDeform.w*honroVegRamp(y,${bendStart},${bendEnd});
  vec2 n=propDeform.xz;
  float d=propDeform.y, s=length(n);
  vec2 axis=s>0.0000001?n/s:vec2(1.0,0.0);
  float branch=${branchSpread}*propContact.x;
  float crown=${crownSpread}*propContact.y;
  float radial=1.0+b.x*branch+c.x*crown;
  float dr=b.y*branch+c.y*crown;
  float projected=dot(axis,p.xz);
  float ring=projected*radial;
  float reach=${crownReach}+0.67*max(0.0,propContact.x)+0.55*max(0.0,propContact.y)+
    0.56*abs(propDeform.w);
  float clearance=s*${recovery/2}+(1.0+d)*(${crownShelf}+d*${recovery/2})/max(s,0.001);
  vec2 wall=max(0.0,reach-clearance)*honroVegRamp(y,${wallStart},${wallEnd});
  float shift=s*intake+d*w*ring+wall.x;
  float ds=s*w+d*(dw*ring+w*projected*dr)+wall.y;
  float verticalGrad=-s*w*radial;
  vec2 xid=vec2(radial,0.0)+axis*d*w*radial*axis.x;
  vec2 zid=vec2(0.0,radial)+axis*d*w*radial*axis.y;
  vec2 yid=p.xz*dr+axis*ds+vec2(${bendX},${bendZ})*sway.y;
  j=mat3(xid.x,verticalGrad*axis.x,xid.y,
         yid.x,1.0+d*w-s*(dw*ring+w*projected*dr),yid.y,
         zid.x,verticalGrad*axis.y,zid.y);
  float height=y+d*intake-s*w*ring;
  vec2 trunk=propContact.z*honroVegRamp(height,${pineTrunkRange.start},${pineTrunkRange.end});
  j[0].y*=1.0+trunk.y;
  j[1].y*=1.0+trunk.y;
  j[2].y*=1.0+trunk.y;
  vec2 result=radial*p.xz+axis*shift+vec2(${bendX},${bendZ})*sway.x;
  return vec3(result.x,height+trunk.x,result.y);
}
`;

const lowPlant=kind=>`
vec3 honroVegFrame(vec3 p,out mat3 j) {
  if(honroVegRestShape()) { j=mat3(1.0); return p; }
  vec2 w=honroVegRamp(p.y,${kind==='shrub'?'0.087,0.44':'0.0,1.03'});
  vec3 shape=vec3(0.16,0.13,-0.10)*propContact.z;
  vec3 s=1.0+shape*w.x;
  vec3 yid=vec3(0.0,s.y,0.0)+p*shape*w.y;
  j=mat3(s.x,0.0,0.0,yid.x,yid.y,yid.z,0.0,0.0,s.z);
  return p*s;
}
`;

// The cofactor columns carry normals through shear and axis scaling. The
// standard shader still handles the instance matrix, lights and shadow bias.
export function patchVegetationShader(shader,kind,{tint=true}={}){
  // Standard colour materials calculate normals before the vertex position.
  // Depth/distance shaders may only evaluate the normal for displacement.
  const reusePosition=tint&&shader.vertexShader.includes('#include <beginnormal_vertex>');
  const position=reusePosition?'transformed=vegPoint;':
    'mat3 vegPositionJ; transformed=honroVegFrame(transformed,vegPositionJ);';
  shader.vertexShader=common+(kind==='pine'?pine:lowPlant(kind))+
    (tint?'varying float vHonroVegTint;\n':'')+shader.vertexShader.replace(
      '#include <beginnormal_vertex>',
      `#include <beginnormal_vertex>
       mat3 vegJ;
       ${reusePosition?'vec3 vegPoint=':''}honroVegFrame(position,vegJ);
       objectNormal=normalize(mat3(cross(vegJ[1],vegJ[2]),cross(vegJ[2],vegJ[0]),
         cross(vegJ[0],vegJ[1]))*objectNormal);
       #ifdef USE_TANGENT
         objectTangent=normalize(vegJ*objectTangent);
       #endif`).replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       ${position}
       ${tint?'vHonroVegTint=propContact.w;':''}`);
  if(tint){
    shader.fragmentShader='varying float vHonroVegTint;\n'+shader.fragmentShader.replace(
      '#include <color_fragment>',`#include <color_fragment>
      diffuseColor.rgb*=vec3(1.0)+vHonroVegTint*vec3(0.14,0.065,-0.09);`);
  }
}
