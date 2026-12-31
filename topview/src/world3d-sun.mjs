import {THREE} from '../characters/world-api.mjs';

// The directional light is shared by the whole field. Right tile = the
// landscape in light space, left tile = a full density window at the actor.
// Both use the same light-space Z and the normal USP caster traversal.
export const sunTiles={x:0,y:0,z:0,w:0};
export const sunBlend={x:.5,y:.5};
export const sunGLSL=`
uniform vec4 hrTiles;
uniform vec2 hrBlend;
float hrWide(vec2 uv){
  vec2 d=abs(uv-hrBlend);
  return smoothstep(.29,.45,max(d.x,d.y));
}
vec2 hrField(vec2 uv){return (uv-.5)*hrTiles.xy+hrTiles.zw;}
vec2 hrTile(vec2 uv,float tile){return vec2((uv.x+tile)*.5,uv.y);}
`;

// Only the directional call is tiled. Leave point lamps, editor views and
// scenes with their own fixed lighting on the stock Three path.
const chunk=THREE.ShaderChunk;
chunk.shadowmap_pars_fragment+=`
#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
${sunGLSL}
float hrSun(sampler2D map_,vec2 size_,float intensity,float bias,float radius,vec4 p){
  if(hrTiles.x==0.)return getShadow(map_,size_,intensity,bias,radius,p);
  vec3 q=p.xyz/p.w;
  float t=hrWide(q.xy);
  vec2 size=size_*vec2(2.,1.);
  float a=1.,b=1.;
  // A texel of the landscape is a hand or two wide, and the ground rises or
  // falls within it: what the surface itself does across one is not a shadow.
  vec3 qx=dFdx(q),qy=dFdy(q);
  float det=qx.x*qy.y-qx.y*qy.x,wide=-bias*5./hrTiles.x;
  float lean=abs(det)<1e-14?wide:(abs(qx.z*qy.y-qy.z*qx.y)/hrTiles.x+abs(qy.z*qx.x-qx.z*qy.x)/hrTiles.y)/(abs(det)*size_.y);
  if(t<1.)a=getShadow(map_,size,intensity,bias,radius,vec4(hrTile(q.xy,0.),q.z,1.));
  if(t>0.){
    vec2 uv=hrField(q.xy);
    if(min(uv.x,uv.y)>.002 && max(uv.x,uv.y)<.998){
      // Linear depth comparison, then bilinear coverage. Avoid spreading
      // a near-sized PCF kernel across several large landscape texels.
      vec2 at=hrTile(uv,1.)*size-.5,f=fract(at),lo=(floor(at)+.5)/size;
      vec2 d=1./size;
      float z=q.z+bias*1.5-min(lean*1.1,wide);
      float v=mix(mix(texture2DCompare(map_,lo,z),texture2DCompare(map_,lo+vec2(d.x,0.),z),f.x),
                  mix(texture2DCompare(map_,lo+vec2(0.,d.y),z),texture2DCompare(map_,lo+d,z),f.x),f.y);
      b=mix(1.,v,intensity);
    }else if(radius<0.)b=1.-intensity;
  }
  return mix(a,b,t);
}
#endif
`;
for(const key of ['lights_fragment_begin','shadowmask_pars_fragment']){
  chunk[key]=chunk[key].replaceAll('getShadow( directionalShadowMap','hrSun( directionalShadowMap');
}
for(const name of ['standard','physical','lambert','phong','toon','shadow']){
  const u=THREE.ShaderLib[name].uniforms;
  u.hrTiles={value:sunTiles};u.hrBlend={value:sunBlend};
}

export function fieldSun(sun,landscape,props,size){
  const shadow=sun.shadow;
  // Three uploads a projection only when the program or the camera object
  // changes. With one camera for both tiles, whatever was drawn first in the
  // near tile with the program last used in the wide one kept the wide
  // projection: a hero's body cast no shadow while the hair still did.
  const cameras=[shadow.camera,shadow.camera.clone()];
  // Exclude sky, particle bounds and purely decorative horizons. Include
  // all deployed opaque casters, including geometry behind the camera.
  const box=new THREE.Box3();
  for(const group of [landscape,props])group.traverse(o=>{
    if(o.isMesh&&o.castShadow)box.expandByObject(o);
  });
  if(box.isEmpty())box.setFromObject(landscape);
  box.expandByScalar(6);
  const center=box.getCenter(new THREE.Vector3()),half=box.getSize(new THREE.Vector3()).multiplyScalar(.5);
  const radius=half.length()+12,right=new THREE.Vector3(),up=new THREE.Vector3(),offset=new THREE.Vector3();
  const span=v=>half.x*Math.abs(v.x)+half.y*Math.abs(v.y)+half.z*Math.abs(v.z);
  const near=size*(27/2048),grid=2*near/size*64;
  let x,y,w,h;
  const extents=new THREE.Vector2(2,1),tiles=[new THREE.Vector4(1,0,1,1),new THREE.Vector4(0,0,1,1)];
  shadow.getFrameExtents=()=>extents;
  shadow.getViewportCount=()=>2;
  shadow.getViewport=index=>tiles[index];
  shadow.bias=-.01944/(radius*2);
  sun.target.position.copy(center);
  function project(index){
    const c=shadow.camera=cameras[index];
    const a=index?near:w,b=index?near:h;
    const u=index?x:0,v=index?y:0;
    Object.assign(c,{left:u-a,right:u+a,bottom:v-b,top:v+b,near:.2,far:2*radius+.2});
    c.updateProjectionMatrix();
  }
  function align(direction,foot){
    right.crossVectors(sun.up,direction).normalize();
    up.crossVectors(direction,right).normalize();
    w=Math.max(near,span(right));h=Math.max(near,span(up));
    if(foot)offset.set(foot.x,foot.z,foot.y).sub(center);
    const a=offset.dot(right),b=offset.dot(up);
    const nx=Math.round(a/grid)*grid,ny=Math.round(b/grid)*grid;
    const changed=x!==nx||y!==ny;
    x=nx;y=ny;
    // Snapping by whole light texels keeps samples fixed. The blend follows
    // the unsnapped world position so even crossing a grid line is continuous.
    Object.assign(sunTiles,{x:near/w,y:near/h,z:.5+x/(2*w),w:.5+y/(2*h)});
    sunBlend.x=.5+(a-x)/(2*near);sunBlend.y=.5+(b-y)/(2*near);
    return changed;
  }
  const mid=new THREE.Vector3(),extent=new THREE.Vector3();
  // Orthographic extrusion preserves both transverse coordinates. Every
  // caster entirely in the full-density core can skip the wide pass.
  function casterMask(box){
    box.getCenter(mid).sub(center);box.getSize(extent).multiplyScalar(.5);
    const a=mid.dot(right),b=mid.dot(up);
    const rx=extent.x*Math.abs(right.x)+extent.y*Math.abs(right.y)+extent.z*Math.abs(right.z)+.2;
    const ry=extent.x*Math.abs(up.x)+extent.y*Math.abs(up.y)+extent.z*Math.abs(up.z)+.2;
    return (Math.max(Math.abs(a-x)+rx,Math.abs(b-y)+ry)>near*.5?1:0)|
      (Math.abs(a-x)<=near+rx&&Math.abs(b-y)<=near+ry?2:0);
  }
  return {align,project,casterMask,distance:radius+.2};
}

// The hour turns the key light while people play under it. Measured where it is
// seen: how far the end of a tree's shadow travels over the ground. A hand's
// breadth at a time, slowly, nobody sees it move; turned by half a degree at once
// a low sun threw the same shadows most of a metre.
const casterHeight=8,stride=.08,pace=.12,otherLight=Math.cos(25*Math.PI/180);
export function sunGlide(){
  const axis=new THREE.Vector3();
  let last,credit=0;
  const travel=(a,b)=>Math.hypot(a.x/Math.max(.15,a.y)-b.x/Math.max(.15,b.y),a.z/Math.max(.15,a.y)-b.z/Math.max(.15,b.y))*casterHeight;
  // Moves `shown` towards `wanted`; true when the depth has to be drawn again.
  return function(shown,wanted,time,cut=false){
    const dt=last===undefined?0:Math.min(.1,Math.max(0,time-last));last=time;
    if(shown.equals(wanted)){credit=0;return false;}
    // Another light altogether (the moon after the last glow) comes in the dark.
    if(cut||shown.dot(wanted)<otherLight){shown.copy(wanted);credit=0;return true;}
    const way=travel(shown,wanted),step=Math.min(way,stride);
    credit=Math.min(stride,credit+dt*pace);
    if(way>1e-4&&credit+1e-9<step)return false;
    credit=0;
    if(way<=stride)shown.copy(wanted);
    else{
      const angle=shown.angleTo(wanted);
      axis.crossVectors(shown,wanted).normalize();
      shown.applyAxisAngle(axis,angle*stride/way).normalize();
    }
    return true;
  };
}
