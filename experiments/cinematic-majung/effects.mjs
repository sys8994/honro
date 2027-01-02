// 화살, 넋불, 넋의 사람들. 모두 시각의 함수라 어느 컷에서 시작해도 같은 그림이 나온다.
import {THREE} from '../../topview/characters/world-api.mjs';

const {clamp,lerp,smoothstep:smooth}=THREE.MathUtils;

// 둥근 빛점의 무리. 화면 크기는 월드 미터로 준다.
function glowPoints(count){
  const g=new THREE.BufferGeometry(),at=new THREE.BufferAttribute(new Float32Array(count*3),3),look=new THREE.BufferAttribute(new Float32Array(count*4),4),size=new THREE.BufferAttribute(new Float32Array(count),1);
  g.setAttribute('position',at);g.setAttribute('look',look);g.setAttribute('size',size);
  const uniforms={px:{value:800}};
  const material=new THREE.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:`attribute vec4 look;attribute float size;uniform float px;varying vec4 v;varying float soft;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;
      float s=projectionMatrix[1][1]*px*.5*size/max(.05,-p.z);gl_PointSize=clamp(s,1.5,240.);v=look;v.a*=min(1.,s/1.5)*smoothstep(.25,1.1,-p.z);soft=s;}`,
    fragmentShader:`varying vec4 v;varying float soft;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;
      float core=exp(-r*r*26.),halo=pow(1.-r,2.6);gl_FragColor=vec4(v.rgb*(core*2.1+halo*.24)*v.a+vec3(1.,.8,.5)*exp(-r*r*70.)*v.a*.55,1.);}`});
  const mesh=new THREE.Points(g,material);mesh.frustumCulled=false;mesh.raycast=()=>{};mesh.visible=false;mesh.renderOrder=6;
  return {mesh,count,begin(){this.n=0;},
    put(x,y,z,s,r,gr,b,a){if(this.n>=count||a<=.002)return;const i=this.n++;at.setXYZ(i,x,y,z);size.setX(i,s);look.setXYZW(i,r,gr,b,a);},
    end(px){g.setDrawRange(0,this.n);mesh.visible=this.n>0;uniforms.px.value=px;at.needsUpdate=look.needsUpdate=size.needsUpdate=true;}};
}

function buildArrow(){
  const root=new THREE.Group(),wood=new THREE.MeshStandardMaterial({color:0x8a6a42,roughness:.7}),iron=new THREE.MeshStandardMaterial({color:0x9aa0a8,metalness:.8,roughness:.35}),plume=new THREE.MeshStandardMaterial({color:0xd8d2c4,roughness:.9,side:THREE.DoubleSide}),cord=new THREE.MeshStandardMaterial({color:0x8e1f1c,roughness:.8});
  // +z 쪽이 촉.
  const add=(g,m,z,rx=Math.PI/2)=>{const o=new THREE.Mesh(g,m);o.rotation.x=rx;o.position.z=z;o.castShadow=true;root.add(o);return o;};
  add(new THREE.CylinderGeometry(.0042,.0042,.82,10),wood,0);
  add(new THREE.ConeGeometry(.0085,.062,4),iron,.44).rotation.y=0;
  add(new THREE.CylinderGeometry(.0058,.0048,.03,10),iron,.40);
  add(new THREE.CylinderGeometry(.0052,.0052,.026,10),cord,-.25);add(new THREE.CylinderGeometry(.0052,.0052,.016,10),cord,-.395);
  for(let i=0;i<3;i++){
    const s=new THREE.Shape();s.moveTo(0,0);s.lineTo(.135,0);s.quadraticCurveTo(.10,.013,.02,.021);s.lineTo(0,.017);
    const f=new THREE.Mesh(new THREE.ShapeGeometry(s,6),plume);f.rotation.y=-Math.PI/2;const h=new THREE.Group();h.add(f);h.rotation.z=i*2.0944+.3;h.position.z=-.385;f.position.y=.004;h.traverse(o=>o.castShadow=true);root.add(h);
  }
  root.visible=false;return root;
}

// 넋: 옷자락의 가장자리만 빛나는 사람.
export function spiritMaterial(map,color=[1,.56,.22]){
  return new THREE.ShaderMaterial({uniforms:{glow:{value:1},tint:{value:new THREE.Color(...color)},time:{value:0},rise:{value:0}},transparent:true,depthWrite:true,blending:THREE.AdditiveBlending,
    vertexShader:`#include <common>
      #include <skinning_pars_vertex>
      varying vec3 vN,vE,vW;void main(){
      #include <beginnormal_vertex>
      #include <skinbase_vertex>
      #include <skinnormal_vertex>
      #include <defaultnormal_vertex>
      #include <begin_vertex>
      #include <skinning_vertex>
      #include <project_vertex>
      vN=normalize(transformedNormal);vE=-mvPosition.xyz;vW=(modelMatrix*vec4(transformed,1.)).xyz;}`,
    fragmentShader:`varying vec3 vN,vE,vW;uniform float glow,time,rise;uniform vec3 tint;
      float h(vec3 p){return fract(sin(dot(p,vec3(41.3,289.1,97.7)))*45758.5453);}
      float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
      void main(){float f=1.-abs(dot(normalize(vN),normalize(vE)));float veil=.55+.75*n(vW*vec3(5.,2.2,5.)-vec3(0.,time*.55,0.));
        float a=(.20+1.15*pow(f,1.8))*veil*glow;gl_FragColor=vec4(tint*a*1.15+vec3(1.,.72,.40)*pow(f,5.)*glow*.55,1.);}`});
}

export function createEffects(world,{actors}){
  const group=new THREE.Group();group.name='마중 effects';world.add(group);
  const glow=glowPoints(16000),arrow=buildArrow();group.add(glow.mesh,arrow);
  const draws=[],leaves=buildLeaves();group.add(leaves);
  const face=new THREE.Vector3();
  const fx={group,glow,arrow,draws,
    // 은행잎: since초 전에 나무가 잎을 놓았다. null이면 없다.
    fall(since,part=1){leaves.geometry.instanceCount=Math.round(5200*part);leaves.visible=since!==null&&since>0;if(leaves.visible)leaves.material.uniforms.since.value=since;},
    // 화살을 자리와 방향으로 놓는다. 길이는 보기 위해 조금 키울 수 있다.
    shaft(at,direction,scale=1,roll=0){arrow.visible=!!at;if(!at)return;arrow.position.copy(at);arrow.lookAt(face.copy(at).add(direction));arrow.rotateZ(roll);arrow.scale.setScalar(scale);},
    // 산 사람의 몸을 넋으로 입힌다.
    spirit(entry,color){
      if(entry.spirit)return entry.spirit;const own=[];
      for(const row of entry.meshes){const m=spiritMaterial(null,color);
        // 겹친 옷감이 비쳐 보이지 않게 가장 앞의 면만 남긴다.
        const front=m.clone();front.colorWrite=false;front.polygonOffset=true;front.polygonOffsetFactor=2;front.polygonOffsetUnits=60;front.blending=THREE.NormalBlending;const shell=row.part.clone();shell.material=front;shell.renderOrder=4;shell.castShadow=false;shell.frustumCulled=false;row.part.parent.add(shell);if(shell.isSkinnedMesh)shell.bind(row.part.skeleton,row.part.bindMatrix);row.part.material=m;row.part.castShadow=false;row.part.receiveShadow=false;row.part.renderOrder=5;own.push(m);}
      return entry.spirit={set(g,t){for(const m of own){m.uniforms.glow.value=g;m.uniforms.time.value=t;}entry.root.visible=g>.004;}};
    },
    update(time,dt,camera,height){glow.begin();for(const d of draws)d(glow,time);glow.end(height);},
  };
  return fx;
}

// 등지기의 종이 초롱. 손에 쥔 막대 끝에 매달려 흔들린다.
export function buildLantern(){
  const root=new THREE.Group(),frame=new THREE.MeshStandardMaterial({color:0x2a1b12,roughness:.8}),paper=new THREE.MeshStandardMaterial({color:0xe8d3ae,roughness:.95,emissive:0xff8a2c,emissiveIntensity:0,side:THREE.DoubleSide});
  const mesh=(g,m,x=0,y=0,z=0)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);root.add(o);return o;};
  const profile=[[.052,-.125],[.082,-.10],[.098,-.04],[.100,.02],[.086,.085],[.054,.115]].map(p=>new THREE.Vector2(...p));
  const body=mesh(new THREE.LatheGeometry(profile,8),paper,0,-.30);
  for(const [y,r] of [[-.427,.056],[-.182,.058]]){const o=mesh(new THREE.TorusGeometry(r,.0065,6,16),frame,0,y);o.rotation.x=Math.PI/2;}
  for(let i=0;i<8;i++){const a=i/8*Math.PI*2+Math.PI/8;const pts=profile.map(p=>new THREE.Vector3(Math.cos(a)*p.x*1.01,p.y-.30,Math.sin(a)*p.x*1.01));mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),8,.0022,4),frame);}
  mesh(new THREE.CylinderGeometry(.058,.058,.008,16),frame,0,-.43);
  for(const s of [-1,1]){const pts=[new THREE.Vector3(s*.056,-.182,0),new THREE.Vector3(s*.04,-.10,0),new THREE.Vector3(0,-.055,0)];mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),8,.002,4),frame);}
  mesh(new THREE.CylinderGeometry(.0018,.0018,.06,4),frame,0,-.028);
  root.traverse(o=>{if(o.isMesh)o.castShadow=o!==body;});
  return {root,light(v){paper.emissiveIntensity=v*1.6;},flame:new THREE.Vector3(0,-.32,0)};
}

// 눈앞을 지나는 은행잎. 부채꼴은 셰이더가 그린다.
function buildLeaves(count=5200){
  const g=new THREE.InstancedBufferGeometry(),a=new Float32Array(count*4),b=new Float32Array(count*4),rnd=(i,k)=>{const v=Math.sin(i*91.7+k*47.3)*43758.5453;return v-Math.floor(v);};
  for(let i=0;i<count;i++){const r=Math.sqrt(rnd(i,1))*13,t=rnd(i,2)*6.2832;a.set([56+Math.cos(t)*r*1.15,17+8*rnd(i,3),40+Math.sin(t)*r*1.1+3,.2+5.5*rnd(i,4)**1.5],i*4);b.set([rnd(i,5),rnd(i,6),rnd(i,7),rnd(i,8)],i*4);}
  g.setAttribute('position',new THREE.Float32BufferAttribute([-.5,-.5,.06,.5,-.5,.06,.5,.5,-.03,-.5,.5,-.03],3));g.setIndex([0,1,2,0,2,3]);
  g.setAttribute('from',new THREE.InstancedBufferAttribute(a,4));g.setAttribute('seed',new THREE.InstancedBufferAttribute(b,4));g.instanceCount=count;
  const material=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{since:{value:0}},vertexShader:`uniform float since;attribute vec4 from,seed;varying vec2 q;varying float lit;varying float far;
    void main(){float t=since-from.w;float v=.85+.75*seed.x,h=from.y-12.03,T=h/v;
      // 첫 잎이 닿은 뒤에도 비는 이어진다.
      float m=mod(max(t,0.),T+2.);float y=max(from.y-v*m,12.03);float air=step(12.04,y);
      vec3 at=vec3(from.x+m*(.55+.5*seed.y)+.55*air*sin(m*1.9+seed.z*30.),y,from.z+m*.22+.45*air*cos(m*1.6+seed.w*30.));
      float a=seed.y*6.28+m*(1.+2.*seed.z)*air,b=mix(1.5,sin(m*2.3+seed.w*20.)*1.3,air),c=cos(a),s=sin(a),d=cos(b),e=sin(b);
      mat3 R=mat3(c,0.,s,0.,1.,0.,-s,0.,c)*mat3(1.,0.,0.,0.,d,-e,0.,e,d);
      vec3 w=at+R*position*(.085+.045*seed.x)*step(0.,t)*smoothstep(1.2,2.8,distance(at,cameraPosition));q=position.xy*2.;vec3 n=R*vec3(0.,0.,1.);lit=.40+.75*abs(dot(n,normalize(vec3(-.6,.6,-.5))));vec4 e4=viewMatrix*vec4(w,1.);far=-e4.z;gl_Position=projectionMatrix*e4;}`,
    fragmentShader:`varying vec2 q;varying float lit,far;void main(){vec2 p=q+vec2(0.,.82);float r=length(p),a=atan(p.x,p.y);float edge=1.55+.07*sin(a*16.)-.20*exp(-a*a*90.);bool blade=r<edge&&abs(a)<1.02&&r>.18;bool stem=abs(p.x)<.05&&p.y<.35;if(!(blade||stem))discard;
      vec3 c=vec3(.62,.33,.035)*(.75+.35*r/1.5)*lit;gl_FragColor=vec4(mix(c,vec3(.07,.10,.16),1.-exp(-far*.012)),1.);}`});
  const mesh=new THREE.Mesh(g,material);mesh.frustumCulled=false;mesh.visible=false;mesh.raycast=()=>{};mesh.name='마중 은행잎';return mesh;
}
