import {THREE} from '../../../characters/world-api.mjs';
import {addLight} from '../water.mjs';

// Candles, and the same candles upside down in a film of water. One draw for the
// flames, one for the wax, one for the reflections, however many there are.
const wind=`
uniform float time;uniform vec2 lean;attribute vec4 place;attribute float seed;
varying vec2 vF;varying float vLit;
vec3 flamePoint(vec2 q,vec3 eye){
  float beat=sin(time*5.1+seed*37.)*.5+sin(time*8.7+seed*91.)*.3+sin(time*1.3+seed*11.)*.6;
  vec3 side=normalize(vec3(eye.z-place.z,0.,place.x-eye.x));float h=max(q.y,0.);
  vec3 p=place.xyz+side*q.x*place.w+vec3(0.,q.y*place.w,0.);
  p.xz+=(lean*(1.+.35*beat)+vec2(beat*.05,-beat*.035))*h*h*place.w;
  vLit=.86+.14*beat;return p;
}`;
const flameShape=`
varying vec2 vF;varying float vLit;
vec3 flameColor(){
  float y=vF.y,w=.30*sqrt(max(0.,y+.05))*(1.-smoothstep(.1,1.,y));
  float body=(1.-smoothstep(w*.55,w,abs(vF.x)))*step(0.,y)*step(y,1.);
  float d=length(vec2(vF.x,(vF.y-.38)*.82)),glow=max(0.,1.-d/1.42);
  vec3 core=mix(vec3(1.5,.52,.12),vec3(3.1,1.9,.82),(1.-smoothstep(.15,.95,y+abs(vF.x)*1.6)));
  return (core*body*1.9+vec3(1.,.42,.13)*glow*glow*glow*.26)*vLit;
}`;
export function createVigil(ctx,places,{lean=[0,0],size=.3,water}={}){
  const uniforms={time:{value:0},lean:{value:new THREE.Vector2(...lean)},level:{value:water?.level??0}};
  const place=new Float32Array(places.length*4),seed=new Float32Array(places.length),matrix=new THREE.Matrix4();
  // A shallow dish and a stub of wax, in one lathe.
  const dish=[[0,.002],[.115,.002],[.175,.052],[.165,.056],[.10,.022],[.046,.022],[.043,.17],[.028,.182],[0,.176]].map(p=>new THREE.Vector2(...p));
  const wax=new THREE.InstancedMesh(ctx.own(new THREE.LatheGeometry(dish,9)),ctx.own(new THREE.MeshStandardMaterial({color:0x8d8069,roughness:.72,emissive:0xff8a3c,emissiveIntensity:.10})),places.length);
  places.forEach(([x,y,z=ctx.land(x,y),scale=1],i)=>{
    const s=scale*(.82+.36*ctx.rng(i,41)),h=.5+.7*ctx.rng(i,42);
    place.set([x,z+.012+.175*h*s,y,size*s],i*4);seed[i]=ctx.rng(i,43);
    wax.setMatrixAt(i,matrix.makeScale(s,h*s,s).setPosition(x,z+.012,y));
  });
  wax.castShadow=false;wax.receiveShadow=true;wax.computeBoundingSphere();ctx.group.add(wax);
  const geometry=ctx.own(new THREE.InstancedBufferGeometry());
  const card=new THREE.PlaneGeometry(3,3,1,12).translate(0,.4,0);geometry.setAttribute('position',card.attributes.position);geometry.setIndex(card.index);
  geometry.setAttribute('place',new THREE.InstancedBufferAttribute(place,4));geometry.setAttribute('seed',new THREE.InstancedBufferAttribute(seed,1));
  const draw=(vertexShader,fragmentShader,order)=>{
    const mesh=new THREE.Mesh(geometry,ctx.own(new THREE.ShaderMaterial({uniforms,vertexShader,fragmentShader,transparent:true,depthWrite:false,...addLight,side:THREE.DoubleSide})));
    mesh.frustumCulled=false;mesh.renderOrder=order;ctx.group.add(mesh);return mesh;
  };
  draw(`${wind}void main(){vF=position.xy;gl_Position=projectionMatrix*viewMatrix*vec4(flamePoint(position.xy,cameraPosition),1.);}`,
    `${flameShape}void main(){gl_FragColor=vec4(flameColor(),1.);}`,6);
  if(water){
    const film=ctx.mesh(new THREE.CircleGeometry(water.r,72).rotateX(-Math.PI/2),ctx.own(new THREE.MeshStandardMaterial({color:0x050a0b,roughness:.34,metalness:.1,transparent:true,opacity:.62,depthWrite:false})),{role:'surface'});
    // It thins out over the stone; there is no line where it ends.
    film.material.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vFilm;').replace('#include <begin_vertex>','#include <begin_vertex>\nvFilm=position.xz;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vFilm;').replace('#include <opaque_fragment>',`float rim=length(vFilm)/${water.r.toFixed(2)}+.05*sin(atan(vFilm.y,vFilm.x)*5.)+.03*sin(atan(vFilm.y,vFilm.x)*11.+2.);diffuseColor.a*=1.-smoothstep(.66,.94,rim);\n#include <opaque_fragment>`);};
    film.position.set(water.x,water.level,water.y);film.castShadow=false;film.renderOrder=2;
    // Each mirrored point is drawn where the eye's ray to it meets the water, so
    // stones, feet and the shore hide it as they should.
    draw(`${wind}uniform float level;varying float vGraze;varying vec2 vAt;void main(){vF=position.xy;
      vec3 p=flamePoint(position.xy,cameraPosition);p.y=2.*level-p.y;
      vec3 ray=p-cameraPosition;float t=(cameraPosition.y-level)/max(1e-3,-ray.y);vec3 hit=cameraPosition+ray*t;
      p.x+=sin(hit.z*7.+time*1.1+seed*6.)*.022;p.z+=sin(hit.x*6.-time*.9)*.018;hit=cameraPosition+(p-cameraPosition)*t;
      vAt=hit.xz;vGraze=normalize(-ray).y;gl_Position=projectionMatrix*viewMatrix*vec4(hit+vec3(0.,.012,0.),1.);}`,
      `${flameShape}varying float vGraze;varying vec2 vAt;void main(){if(distance(vAt,vec2(${water.x.toFixed(2)},${water.y.toFixed(2)}))>${water.r.toFixed(2)})discard;
      float f=.22+.78*pow(1.-clamp(vGraze,0.,1.),2.4);gl_FragColor=vec4(flameColor()*f*(1.-smoothstep(${(water.r*.8).toFixed(2)},${water.r.toFixed(2)},distance(vAt,vec2(${water.x.toFixed(2)},${water.y.toFixed(2)})))),1.);}`,5);
  }
  return dt=>{uniforms.time.value+=dt;};
}
