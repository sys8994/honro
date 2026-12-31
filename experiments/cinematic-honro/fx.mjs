// 먼지와 안개, 무너지는 돌, 놋방울.
import {THREE,V,clamp,lerp,smooth} from './stage.mjs';
import {loadModels} from '../../topview/src/rebirth/cover.mjs';
import {dressMaterial} from '../../topview/src/rebirth/props.mjs';
import {rnd} from './host.mjs';
// 부드러운 연기 한 덩이씩. 달빛을 받는 쪽이 밝고, 결은 잡음이 만든다.
export function createSmoke(world,max=2600){
  const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);
  const row=()=>new THREE.InstancedBufferAttribute(new Float32Array(max*4),4).setUsage(THREE.DynamicDrawUsage),A=row(),B=row(),C=row();g.setAttribute('sA',A);g.setAttribute('sB',B);g.setAttribute('sC',C);
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:{value:0}},vertexShader:`attribute vec4 sA,sB,sC;varying vec2 q;varying vec4 c;varying vec4 k;void main(){vec4 a=viewMatrix*vec4(sA.xyz,1.);float r=sB.x,s=sin(r),o=cos(r);vec2 p=mat2(o,s,-s,o)*position.xy;a.xy+=p*sA.w;a.z+=sA.w*.3;q=position.xy;c=sC;k=vec4(sB.y,sB.z,p.y,-a.z);gl_Position=projectionMatrix*a;}`,
    fragmentShader:`varying vec2 q;varying vec4 c,k;uniform float time;float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*45758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float fb(vec2 p){return n(p)*.5+n(p*2.1+3.)*.27+n(p*4.3)*.15+n(p*8.7)*.08;}
      void main(){float r=length(q);if(r>1.)discard;vec2 w=q*1.7+k.x*37.;float d=fb(w+fb(w*1.3+time*.07)*1.3),a=smoothstep(1.,.15,r+(d-.5)*.9)*c.a*smoothstep(.4,2.2,k.w);if(a<.003)discard;
        float lit=.55+.55*clamp(k.z*.5+.5+(d-.5)*1.2,0.,1.);gl_FragColor=vec4(c.rgb*lit,a);}`});
  const mesh=new THREE.Mesh(g,m);mesh.frustumCulled=false;mesh.renderOrder=8;mesh.raycast=()=>{};mesh.visible=false;world.add(mesh);let n=0,list=[];
  return {mesh,begin(){n=0;list=[];},put(x,y,z,size,color,alpha,{spin=0,seed=0}={}){if(alpha>.003&&list.length<max)list.push([x,y,z,size,spin,seed,color,alpha]);},
    end(time,camera){const e=camera.position,f=camera.getWorldDirection(V());for(const p of list)p.d=(p[0]-e.x)*f.x+(p[1]-e.y)*f.y+(p[2]-e.z)*f.z;list.sort((a,b)=>b.d-a.d);
      for(const p of list){if(p.d<-p[3])continue;const i=n++*4;A.array.set([p[0],p[1],p[2],p[3]],i);B.array.set([p[4],p[5],0,0],i);C.array.set([...p[6],p[7]],i);}
      g.instanceCount=n;mesh.visible=n>0;m.uniforms.time.value=time;for(const a of [A,B,C]){a.clearUpdateRanges();a.addUpdateRange(0,n*4);a.needsUpdate=true;}}};
}
// 쌓인 바위. 맨 아래 굄돌이 깨지면 차례로 기울어 비탈을 구른다. 한 번만 풀어 두고 시각으로 읽는다.
export async function createBoulders(s,{at,stones,debris=70,fall}){
  const rocks=await loadModels('ground/rocks.glb'),group=new THREE.Group(),rows=[],H=s.host.height,dt=1/60,N=60*9;s.world.add(group);const mats=new Map();
  const model=(k,l)=>{const parts=rocks.get('boulder_v'+k)[l],box=new THREE.Box3();for(const p of parts){p.geometry.computeBoundingBox();box.union(p.geometry.boundingBox);}const c=box.getCenter(V()),d=box.getSize(V()),o=new THREE.Group(),inner=new THREE.Group();for(const p of parts){let m=mats.get(p.material);if(!m)mats.set(p.material,m=dressMaterial(p.material));const x=new THREE.Mesh(p.geometry,m);x.castShadow=x.receiveShadow=true;x.position.copy(c).negate();inner.add(x);}inner.scale.setScalar(2/((d.x+d.y+d.z)/3));o.add(inner);return o;};
  const z0=H(...at);let top=z0-.5;
  const make=(k,l,r,p,v,start,spin)=>{const o=model(k,l);o.scale.setScalar(r);group.add(o);
    const path=new Float32Array(N*3),turn=new Float32Array(N*4),hits=[];let pos=p.clone(),vel=V(),q=new THREE.Quaternion().setFromAxisAngle(V(0,1,0),spin*6.28),w=V();const q0=q.clone();
    for(let i=0;i<N;i++){const t=i*dt;if(t>=start){if(t-start<dt)vel.copy(v);vel.y-=9.8*dt;pos.addScaledVector(vel,dt);const g=H(pos.x,pos.z)+r*.82;
        if(pos.y<g){const e=.6,n=V(H(pos.x-e,pos.z)-H(pos.x+e,pos.z),2*e,H(pos.x,pos.z-e)-H(pos.x,pos.z+e)).normalize(),vn=vel.dot(n);pos.y=g;if(vn<0){if(-vn>2.2)hits.push([t,pos.x,pos.y-r*.8,pos.z,-vn*r]);vel.addScaledVector(n,-vn*(1+(-vn>1.5?.26:0)));}vel.multiplyScalar(1-.22*dt*(r>1?1:3));
          w.set(vel.z,0,-vel.x).divideScalar(r);}
        const a=w.length();if(a>.01)q.premultiply(new THREE.Quaternion().setFromAxisAngle(w.clone().divideScalar(a),a*dt));}
      path.set([pos.x,pos.y,pos.z],i*3);turn.set([q.x,q.y,q.z,q.w],i*4);}
    rows.push({o,r,path,turn,hits,q0,start,small:l>1});};
  stones.forEach(([k,r,dx,dy,vx,vy,start],i)=>{const y=top+r*.80;top=y+r*.72;make(k,0,r,V(at[0]+dx,y,at[1]+dy),V(vx,.2,vy),start,rnd(i,50));});
  const mid=(top+z0)/2;for(let i=0;i<debris;i++){const a=rnd(i,60)*6.28,sp=1+5*rnd(i,61);make(1+i%7,2,.07+.34*rnd(i,62)**2.4,V(at[0]+Math.cos(a)*1.6,z0+.6+rnd(i,63)*(top-z0-1),at[1]+Math.sin(a)*1.4),V(Math.cos(a)*sp+fall[0]*2.6,1+4*rnd(i,64),Math.sin(a)*sp+fall[1]*2.6),.02+rnd(i,65)*1.5,rnd(i,66));}
  const hits=rows.flatMap(r=>r.hits).sort((a,b)=>a[0]-b[0]);
  return {group,rows,hits,top,at,set(t){for(const b of rows){b.o.visible=!b.small||t>=b.start;const i=clamp(Math.floor(t/dt),0,N-1);b.o.position.fromArray(b.path,i*3);b.o.quaternion.fromArray(b.turn,i*4);}},
    where(t,k){const i=clamp(Math.floor(t/dt),0,N-1)*3,p=rows[k].path;return V(p[i],p[i+1],p[i+2]);}};
}
// 놋방울: 두 쪽이 물린 둥근 몸, 아래로 갈라진 입, 안에서 구르는 쇠알.
export function createBell(world){
  const root=new THREE.Group(),bronze=new THREE.MeshPhysicalMaterial({color:0x9a6b34,metalness:1,roughness:.34,side:THREE.DoubleSide}),dark=new THREE.MeshStandardMaterial({color:0x1a0f08,roughness:.6,metalness:.6}),dew=new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.02,transparent:true,opacity:.55});
  bronze.userData.rbDressed=dark.userData.rbDressed=true;
  bronze.onBeforeCompile=sh=>{sh.vertexShader='varying vec3 bP;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbP=position;');sh.fragmentShader=`varying vec3 bP;float bh(vec3 p){return fract(sin(dot(p,vec3(41.3,289.1,97.7)))*45758.5);}float bn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(bh(i),bh(i+vec3(1,0,0)),f.x),mix(bh(i+vec3(0,1,0)),bh(i+vec3(1,1,0)),f.x),f.y),mix(mix(bh(i+vec3(0,0,1)),bh(i+vec3(1,0,1)),f.x),mix(bh(i+vec3(0,1,1)),bh(i+vec3(1,1,1)),f.x),f.y),f.z);}\n`+sh.fragmentShader.replace('#include <roughnessmap_fragment>',`float roughnessFactor=roughness;{float w=bn(bP*9.)*.6+bn(bP*31.)*.4,groove=smoothstep(.09,.0,abs(bP.y-.0))+smoothstep(.05,.0,abs(bP.y-.34))*.6;roughnessFactor=mix(.24,.72,w);diffuseColor.rgb*=mix(vec3(1.05),vec3(.34,.46,.40),smoothstep(.45,.75,w)*.75+groove*.4);}`);};
  const ball=new THREE.SphereGeometry(1,72,48);const p=ball.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i),x=p.getX(i),z=p.getZ(i),r=1+.05*Math.exp(-((y/.05)**2));let k=r;if(y<-.1){const gap=Math.exp(-((x/.10)**2))*smooth(-y,.12,.4);k*=1-.16*gap;}p.setXYZ(i,x*k,y*.94,z*k);}ball.computeVertexNormals();root.add(new THREE.Mesh(ball,bronze));
  const slit=new THREE.Mesh(new THREE.TorusGeometry(.93,.036,8,60,Math.PI*.72),dark);slit.rotation.set(0,Math.PI/2,0);slit.rotation.z=0;slit.rotation.x=0;slit.geometry.rotateZ(Math.PI+Math.PI*.14);root.add(slit);
  for(const sg of [-1,1]){const h=new THREE.Mesh(new THREE.SphereGeometry(.105,20,14),dark);h.position.set(0,-.38,.905*sg);h.scale.z=.35;root.add(h);}
  const ear=new THREE.Mesh(new THREE.TorusGeometry(.20,.06,12,28),bronze);ear.position.y=1.10;root.add(ear);
  for(let i=0;i<16;i++){const a=rnd(i,1)*6.28,b=.2+rnd(i,2)*1.1,d=new THREE.Mesh(new THREE.SphereGeometry(.022+.03*rnd(i,3),12,8),dew);d.position.set(Math.cos(a)*Math.cos(b),Math.sin(b)*.94*(rnd(i,4)<.75?1:-1),Math.sin(a)*Math.cos(b)).multiplyScalar(1.02);root.add(d);}
  root.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;}});root.visible=false;world.add(root);
  return {root,hang(p,scale=.021,swing=0,roll=0,yaw=.6){root.visible=true;root.scale.setScalar(scale);root.rotation.set(swing,yaw,roll);root.position.copy(p).add(V(0,-1.3,0).multiplyScalar(scale).applyEuler(root.rotation));}};
}
