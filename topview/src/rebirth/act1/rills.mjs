import {THREE} from '../../../characters/world-api.mjs';
import {waterNoiseGlsl} from '../../world3d-water-noise.mjs';
import {curve} from '../m1/hero-mesh.mjs';
import {overWater} from '../water.mjs';
import {wind} from '../foliage.mjs';

function leafOf(colour){
  const s=new THREE.Shape(),tips=5;for(let i=0;i<tips*2;i++){const a=i/(tips*2)*Math.PI*2,r=(i%2?.024:.040)*(1+.30*Math.cos(a));s[i?'lineTo':'moveTo'](Math.sin(a)*r,Math.cos(a)*r);}s.closePath();
  const flat=new THREE.ShapeGeometry(s).rotateX(-Math.PI/2),dye=new THREE.MeshStandardMaterial({color:new THREE.Color(...colour),roughness:.55,side:THREE.DoubleSide});dye.userData.rbDressed=true;
  return {flat,dye};
}
// What lies under a tree in autumn, on the earth and on the still water beside it.
// `rows` {at:[east,south], radius, count, level: height of the water or none}.
export function createLitter(rows,ground,{leaf=[.30,.045,.018],seed=1}={}){
  const {flat,dye}=leafOf(leaf),spots=[],next=()=>{const v=Math.sin(seed++*127.1+311.7)*43758.5453;return v-Math.floor(v);};
  for(const {at:[x,y],radius,count,level} of rows)for(let i=0;i<count;i++){
    const a=next()*Math.PI*2,d=radius*Math.pow(next(),.62),px=x+Math.cos(a)*d,py=y+Math.sin(a)*d,h=ground.height(px,py),wet=level!==undefined&&h<level;
    spots.push([px,wet?level+.012:h+.02+next()*.03,py,next()*6.3,wet?0:(next()-.5)*.7,.8+next()*.7]);
  }
  const mesh=new THREE.InstancedMesh(flat,dye,spots.length),m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler();
  spots.forEach(([x,z,y,turn,tilt,size],i)=>mesh.setMatrixAt(i,m.compose(new THREE.Vector3(x,z,y),q.setFromEuler(e.set(tilt,turn,tilt*.6)),new THREE.Vector3(size,size,size))));
  const tint=new THREE.Color();spots.forEach((_,i)=>mesh.setColorAt(i,tint.setRGB(.45+next()*.9,.35+next()*1.5,.5+next()*.6)));
  mesh.name='REBIRTH litter';mesh.receiveShadow=true;mesh.raycast=()=>{};
  return {mesh,dispose(){mesh.removeFromParent();mesh.dispose();flat.dispose();dye.dispose();}};
}

// A trickle no deeper than a sole, down a groove the map already has: a dark
// wet skin over the ground, white where it falls, and a leaf now and then that
// came from where it comes from. `line` [east, south, half width].
export function createRill(line,ground,{leaves=5,leaf=[.30,.045,.018],shade=[.030,.040,.036]}={}){
  const path=curve(line,.28),n=path.length,p=[],uv=[],index=[],lay=[],run=[0];
  const height=(x,y)=>ground.height(x,y);
  for(let i=1;i<n;i++)run.push(run[i-1]+Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]));
  // Water keeps falling: no reach may stand higher than the one before it.
  let top=Infinity;const level=path.map(([x,y])=>top=Math.min(top,height(x,y)+.028));
  const across=[-1,-.5,0,.5,1];
  for(let i=0;i<n;i++){
    const a=path[Math.max(0,i-1)],b=path[Math.min(n-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,d=[(b[0]-a[0])/l,(b[1]-a[1])/l],w=path[i][2]*(1+.34*Math.sin(run[i]*1.7)+.2*Math.sin(run[i]*4.3+1)),fall=(level[Math.max(0,i-1)]-level[Math.min(n-1,i+1)])/l;
    lay.push([path[i][0],level[i],path[i][1],Math.atan2(d[0],d[1])]);
    for(const k of across){const x=path[i][0]-d[1]*w*k,y=path[i][1]+d[0]*w*k;p.push(x,Math.max(level[i],height(x,y)+.014-.02*Math.abs(k)),y);uv.push(k,run[i],Math.min(1,Math.max(0,(fall-.06)*2.6)),i/(n-1));}
  }
  for(let i=0;i<n-1;i++)for(let j=0;j<across.length-1;j++){const a=i*across.length+j,b=a+across.length;index.push(a,b,b+1,a,b+1,a+1);}
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(p,3));geometry.setAttribute('rill',new THREE.Float32BufferAttribute(uv,4));geometry.setIndex(index);geometry.computeVertexNormals();
  const material=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.16,metalness:0,transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,...overWater});
  material.name='REBIRTH rill';material.userData.rbDressed=true;material.customProgramCacheKey=()=>'rebirth-rill';
  const uniforms={rbShade:{value:new THREE.Color(...shade)}};
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,wind,uniforms);
    shader.vertexShader='attribute vec4 rill;varying vec4 vRill;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRill=rill;');
    shader.fragmentShader=`varying vec4 vRill;uniform vec4 rbWind;uniform vec3 rbShade;${waterNoiseGlsl}\n`+shader.fragmentShader.replace('#include <map_fragment>',`
      float t=rbWind.z,go=mix(.55,1.5,vRill.z),e=.03;
      vec2 at=vec2(vRill.x*.9,vRill.y-t*go);
      float h=waterNoise(at*vec2(4.,3.2))*.6+waterNoise(at*vec2(9.,7.)+3.)*.4,hx=waterNoise((at+vec2(e,0.))*vec2(4.,3.2))*.6+waterNoise((at+vec2(e,0.))*vec2(9.,7.)+3.)*.4,hy=waterNoise((at+vec2(0.,e))*vec2(4.,3.2))*.6+waterNoise((at+vec2(0.,e))*vec2(9.,7.)+3.)*.4;
      float rim=1.-smoothstep(.62,1.,abs(vRill.x)+.28*(waterNoise(vec2(vRill.x*2.,vRill.y*3.))-.5));
      float froth=smoothstep(.50,.74,waterNoise(vec2(vRill.x*5.,vRill.y*2.6-t*go*2.2))*.6+waterNoise(vec2(vRill.x*13.,vRill.y*7.-t*go*2.9))*.4+vRill.z*.22-.14)*vRill.z*.8;
      diffuseColor.rgb=mix(rbShade,vec3(.62,.66,.66),froth);
      diffuseColor.a=rim*mix(.66,.95,froth)*smoothstep(0.,.02,vRill.w)*(1.-smoothstep(.985,1.,vRill.w));`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.13,.8,froth);')
      .replace('#include <normal_fragment_maps>','{vec2 tilt=vec2(h-hx,h-hy)/e*.10;normal=normalize(normal+(viewMatrix*vec4(tilt.x,0.,tilt.y,0.)).xyz);}');
  };
  const mesh=new THREE.Mesh(geometry,material);mesh.name='REBIRTH rill';mesh.receiveShadow=true;mesh.renderOrder=2;mesh.raycast=()=>{};
  // Leaves on their way down.
  const {flat,dye}=leafOf(leaf);
  const drift=new THREE.InstancedMesh(flat,dye,Math.max(1,leaves)),m=new THREE.Matrix4(),q=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0),v=new THREE.Vector3(),one=new THREE.Vector3(1,1,1);
  drift.frustumCulled=false;drift.raycast=()=>{};drift.name='REBIRTH rill leaves';
  const group=new THREE.Group();group.add(mesh,drift);group.name='REBIRTH rill';
  const length=run.at(-1);
  return {
    group,
    update(clock){
      for(let i=0;i<leaves;i++){
        const way=(clock*(.34+.05*(i%3))+i*length/leaves+i*1.37)%length;let k=0,hi=n-1;while(hi-k>1){const c=k+hi>>1;run[c]>way?hi=c:k=c;}
        const f=(way-run[k])/((run[hi]-run[k])||1),a=lay[k],b=lay[hi],side=.10*Math.sin(way*1.3+i*2);
        v.set(a[0]+(b[0]-a[0])*f+side*Math.cos(a[3]),a[1]+(b[1]-a[1])*f+.022,a[2]+(b[2]-a[2])*f-side*Math.sin(a[3]));q.setFromAxisAngle(up,way*1.1+i*1.7);drift.setMatrixAt(i,m.compose(v,q,one));
      }
      drift.instanceMatrix.needsUpdate=true;
    },
    dispose(){group.removeFromParent();geometry.dispose();material.dispose();flat.dispose();dye.dispose();drift.dispose();},
  };
}
