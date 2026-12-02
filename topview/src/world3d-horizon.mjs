import {THREE} from '../characters/world-api.mjs';
import {reliefNoise} from './world3d-sky-art.mjs';
import {artFrequency} from './world3d-surface-art.mjs';

const landKeys=['grass','rock','cliff','bank','path','pathEdge','ramp','stairs','dirt','water'];
const rows=[0,1.1,2.7,4.5,6.3,8.7,12,16,21,27,34,42,51,61,72,86,103];
const {lerp,smoothstep}=THREE.MathUtils;

// Read top surfaces in the actual boundary strip and its existing visual
// extensions. The exterior has no entry in the spatial or picking indexes.
function edgeSurface(packet){
  const [west,north,east,south]=packet.bounds;
  const cells=new Map(), tile=6;
  for(const kind of landKeys){
    const p=packet.surfaces[kind]??[];
    for(let i=0;i<p.length;i+=9){
      const ax=p[i],ay=p[i+1],az=p[i+2];
      const ux=p[i+3]-ax,uy=p[i+4]-ay,uz=p[i+5]-az;
      const vx=p[i+6]-ax,vy=p[i+7]-ay,vz=p[i+8]-az;
      const left=ax+Math.min(0,ux,vx),right=ax+Math.max(0,ux,vx);
      const top=az+Math.min(0,uz,vz),bottom=az+Math.max(0,uz,vz);
      if(left>west+.11&&right<east-.11&&top>north+.11&&bottom<south-.11)continue;
      const determinant=ux*vz-uz*vx;
      if(Math.abs(determinant)<1e-8)continue;
      const triangle={ax,ay,az,ux,uy,uz,vx,vy,vz,inverse:1/determinant,water:kind==='water'};
      for(let x=Math.floor(left/tile);x<=Math.floor(right/tile);x++){
        for(let z=Math.floor(top/tile);z<=Math.floor(bottom/tile);z++){
          const index=x+','+z;
          const bucket=cells.get(index);
          if(bucket)bucket.push(triangle);
          else cells.set(index,[triangle]);
        }
      }
    }
  }
  return (x,z)=>{
    let land=-Infinity,water=-Infinity;
    for(const t of cells.get(Math.floor(x/tile)+','+Math.floor(z/tile))??[]){
      const dx=x-t.ax,dz=z-t.az;
      const u=(dx*t.vz-dz*t.vx)*t.inverse,v=(t.ux*dz-t.uz*dx)*t.inverse;
      if(u<-.0001||v<-.0001||u+v>1.0001)continue;
      const y=t.ay+t.uy*u+t.vy*v;
      if(t.water)water=Math.max(water,y);
      else land=Math.max(land,y);
    }
    return {land,water};
  };
}

function ridges(bounds,stage){
  const [west,north,east,south]=bounds;
  const cx=(west+east)/2,cz=(north+south)/2;
  const height=stage===5?1.25:stage===8?.86:1;
  // Asymmetric granite head to the west, a long forest spur across the
  // northern shoulder and lower rolling foothills across the river.
  return [
    [west-39,cz-15,27,39,-.62,17*height],
    [west-33,cz-24,12,19,-.43,6*height],
    [west-47,cz-5,14,23,.54,5*height],
    [west-52,cz+37,23,38,.93,12*height],
    [cx-31,north-57,42,17,.28,14*height],
    [east+45,cz-29,21,41,-.44,12*height],
    [east+52,south+34,35,18,.54,15*height],
    [cx-16,south+51,37,19,-.37,9*height],
  ].map(([x,z,w,h,heading,peak])=>({x,z,w,h,cos:Math.cos(heading),sin:Math.sin(heading),peak}));
}

function mountainHeight(ranges,x,z){
  let y=0;
  for(const {x:cx,z:cz,w,h,sin,cos,peak} of ranges){
    const dx=x-cx,dz=z-cz;
    const along=(dx*cos+dz*sin)/w,across=(dz*cos-dx*sin)/h;
    y+=peak*Math.exp(-(along*along+across*across)*1.62);
  }
  return y;
}

function apronGeometry(sample,ranges,side,other,outward,flip){
  const segments=Math.ceil((side[1]-side[0])/1.65), stride=segments+1;
  const positions=[], weights=[], indices=[];
  const coord=(t,d)=>{
    const s=lerp(side[0],side[1],t)+(2*t-1)*d;
    const v=other+outward*d;
    return flip?[v,s]:[s,v];
  };
  const edges=Array.from({length:stride},(_,i)=>{
    const [x,z]=coord(i/segments,0), inner=coord(i/segments,-.07);
    const edge=sample(x,z), near=sample(...inner);
    const ground=Number.isFinite(edge.land)?edge.land:Number.isFinite(near.land)?near.land:0;
    return {ground:Math.min(ground,edge.water>ground-.28?edge.water-.24:Infinity),
      channel:edge.water>ground-.28};
  });
  // Narrow channels widen into the valley as their existing long banks recede.
  const channels=edges.flatMap((edge,i)=>edge.channel?[i/segments]:[]);
  for(const d of rows)for(let i=0;i<=segments;i++){
    const t=i/segments,[x,z]=coord(t,d), edge=edges[i];
    const fall=smoothstep(d,0,29), rise=smoothstep(d,7.5,28);
    const tail=smoothstep(d,65,103);
    const grove=reliefNoise(x*.081+14,z*.081-6);
    const variation=reliefNoise(x*.053-8,z*.047+11);
    const channelNear=channels.reduce((value,center)=>Math.max(value,
      1-smoothstep(Math.abs(t-center),.025,.095)),0);
    const valley=channelNear*smoothstep(t,0,.10)*(1-smoothstep(t,.90,1));
    const mass=mountainHeight(ranges,x,z);
    const localRise=mass*(.69+variation*.47)+(grove-.46)*(2.8+mass*.29);
    let y=lerp(edge.ground,-.45,fall)-(.012+Math.min(d,7)*.13);
    y+=rise*lerp(localRise,-1.85,valley*.88);
    y=lerp(y,-11+variation*4,tail);
    const existing=sample(x,z);
    if(d>0)y=Math.min(y,existing.land===-Infinity?Infinity:existing.land-.09,
      existing.water===-Infinity?Infinity:existing.water-.23);
    positions.push(x,y,z);
    weights.push(grove,fall,valley*rise);
  }
  // Let the light pick out the slope of each spur across a smooth shared mesh.
  const reverse=flip?outward<0:outward>0;
  for(let j=0;j<rows.length-1;j++)for(let i=0;i<segments;i++){
    const a=j*stride+i,b=a+1,c=a+stride,e=c+1;
    if(reverse)indices.push(a,c,b,b,c,e);
    else indices.push(a,b,c,b,e,c);
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('surfaceMix',new THREE.Float32BufferAttribute(weights,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

const vertexShader=`
attribute vec3 surfaceMix;
varying vec3 point, surfaceNormal;
varying vec3 blend;
void main(){
  point=(modelMatrix*vec4(position,1.)).xyz;
  surfaceNormal=mat3(modelMatrix)*normal;
  blend=surfaceMix;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}
`;
const fragmentShader=`
uniform vec3 ridgeTint,ridgeShade,ridgeMist,lightTint,lightDirection;
uniform sampler2D clouds,grassMap;
uniform vec3 grassTint;
uniform float grassFrequency,seamLight;
varying vec3 point,surfaceNormal;
varying vec3 blend;
void main(){
  vec3 normal=normalize(surfaceNormal);
  vec2 uv=point.xz;
  float shape=texture2D(clouds,uv*.044+vec2(.2,.1)).r;
  // Paint wide folds down the face and keep the smaller brushwork in the canopy.
  vec2 crease=vec2(dot(uv,vec2(.79,.61))*.087,dot(uv,vec2(-.61,.79))*.028-point.y*.031);
  float wash=smoothstep(.25,.62,texture2D(clouds,crease).r);
  float face=dot(normal,lightDirection)*.5+.5;
  float steep=1.-max(normal.y,0.);
  float crest=smoothstep(3.,12.,point.y);
  float stone=smoothstep(.12,.40,steep+(shape-.39)*.41)*crest;
  float forest=smoothstep(.30,.66,blend.x*.62+shape*.51);
  vec3 shade=mix(ridgeShade,ridgeTint,clamp(face*.67+forest*.37,0.,1.));
  vec3 rock=mix(ridgeTint,ridgeMist,.34)*(.55+face*.39+wash*.46);
  vec3 land=mix(shade*(.68+forest*.54)*(.72+wash*.42),rock,stone);
  land=mix(land,land*(lightTint*.5+vec3(.63)),face*.35);
  // Sample the same forest substrate at the join, then leave the open field
  // color behind as the terrain drops into the wooded valley.
  if(grassFrequency>0. && blend.y<.60) {
    vec3 ground=texture2D(grassMap,uv*grassFrequency).rgb*grassTint;
    ground*=mix(vec3(1.09,1.08,.60),lightTint,.22)*seamLight*(.88+shape*.31);
    land=mix(ground,land,smoothstep(.025,.60,blend.y+shape*.035));
  }
  float distanceToEye=distance(point,cameraPosition);
  float mist=clamp(smoothstep(16.,132.,distanceToEye)*.79+
    blend.z*smoothstep(10.,76.,distanceToEye)*.24,0.,.94);
  vec3 color=mix(land,ridgeMist,mist);
  gl_FragColor=vec4(color,1.);
  #include <colorspace_fragment>
}
`;

export function buildWorldHorizon(world,packet,stage,sky,grass,art){
  const [west,north,east,south]=packet.bounds;
  const sample=edgeSurface(packet), ranges=ridges(packet.bounds,stage);
  const keys=['ridgeTint','ridgeShade','ridgeMist','lightTint','lightDirection','clouds','seamLight'];
  const uniforms=Object.fromEntries(keys.map(key=>[key,sky[key]]));
  uniforms.grassMap={value:grass?.map??null};
  uniforms.grassTint={value:grass?.color??new THREE.Color(0xffffff)};
  uniforms.grassFrequency={value:grass?.map?(art?artFrequency.forest:.45):0};
  const material=new THREE.ShaderMaterial({uniforms,vertexShader,fragmentShader,toneMapped:false});
  const group=new THREE.Group();
  group.name='Outer valleys and foothills';
  const corners=new Map();
  for(const [side,other,outward,flip] of [
    [[west,east],north,-1,false],[[west,east],south,1,false],
    [[north,south],west,-1,true],[[north,south],east,1,true],
  ]){
    const geometry=apronGeometry(sample,ranges,side,other,outward,flip);
    const {position,normal}=geometry.attributes;
    const columns=position.count/rows.length;
    for(let row=0;row<rows.length;row++)for(const column of [0,columns-1]){
      const i=row*columns+column;
      const key=position.getX(i)+','+position.getZ(i);
      const neighbor=corners.get(key);
      if(!neighbor)corners.set(key,{normal,i});
      else {
        const v=new THREE.Vector3().fromBufferAttribute(normal,i)
          .add(new THREE.Vector3().fromBufferAttribute(neighbor.normal,neighbor.i)).normalize();
        normal.setXYZ(i,v.x,v.y,v.z);
        neighbor.normal.setXYZ(neighbor.i,v.x,v.y,v.z);
      }
    }
    const mesh=new THREE.Mesh(geometry,material);
    mesh.raycast=()=>{};
    group.add(mesh);
  }
  world.add(group);
  return {
    show(open){group.visible=open;},
    dispose(){
      group.removeFromParent();
      for(const mesh of group.children)mesh.geometry.dispose();
      material.dispose();
    },
  };
}
