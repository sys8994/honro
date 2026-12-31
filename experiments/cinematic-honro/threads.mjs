// 붉은 실. 한 가닥은 두 끝과 눌리는 한 점, 처짐과 떨림을 가진 카메라 앞의 가는 띠다. 수천 가닥을 한 번에 그린다.
import {THREE} from '../../topview/characters/world-api.mjs';
const STEPS=28;
export function createStrands(world,max=9000,{steps=STEPS,name='실'}={}){
  const g=new THREE.InstancedBufferGeometry(),p=[],ix=[];
  for(let i=0;i<=steps;i++){p.push(i/steps,-1,0,i/steps,1,0);if(i<steps){const a=i*2;ix.push(a,a+1,a+2,a+1,a+3,a+2);}}
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);
  const row=()=>new THREE.InstancedBufferAttribute(new Float32Array(max*4),4).setUsage(THREE.DynamicDrawUsage),rows={A:row(),B:row(),C:row(),S:row(),H:row()};
  for(const k in rows)g.setAttribute('s'+k,rows[k]);g.instanceCount=0;
  const uniforms={time:{value:0},px:{value:.001},moon:{value:new THREE.Color(.52,.62,.85)},haze:{value:new THREE.Color(.06,.09,.15)},tint:{value:new THREE.Vector3(.30,.008,.010)},thin:{value:.0032}};
  const material=new THREE.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:THREE.DoubleSide,vertexShader:`
    attribute vec4 sA,sB,sC,sS,sH;uniform float time,px,thin;uniform vec3 tint;varying vec4 v;varying vec3 vC;varying float vD;
    // sA 한끝+씨앗, sB 다른 끝+처짐, sC 눌린 점+그 위치(0이면 없다), sS 드러난 처음·끝·떨림·굵기, sH 온기 앞섬·온기 세기·짙기·풀림
    float hs(float n){return fract(sin(n*91.7)*43758.5);}
    vec3 at(float t){
      vec3 p=mix(sA.xyz,sB.xyz,t);float L=distance(sA.xyz,sB.xyz),sag=sB.w;
      if(sC.w>0.){float c=sC.w;vec3 q=t<c?mix(sA.xyz,sC.xyz,smoothstep(0.,1.,t/c)*.35+t/c*.65):mix(sB.xyz,sC.xyz,smoothstep(0.,1.,(1.-t)/(1.-c))*.35+(1.-t)/(1.-c)*.65);p=q;}
      p.y-=4.*t*(1.-t)*sag;
      float e=sin(3.1416*t),w=sA.w*6.283;
      vec3 sh=vec3(sin(t*19.+time*41.+w),sin(t*23.-time*47.+w*3.),cos(t*17.+time*37.+w*2.));p+=sh*sS.z*e;
      // 느슨한 가닥은 공기에 흔들린다
      float lo=.25*sag+sH.w*L*.05;p+=vec3(sin(time*.9+w+t*5.),.35*sin(time*1.3+w*2.+t*7.),cos(time*.8+w*3.+t*4.))*lo*e*.5;
      if(sH.w>0.)p+=vec3(sin(t*21.+w*9.),cos(t*27.+w*5.),sin(t*24.+w*7.))*sH.w*L*.03*e;
      return p;}
    void main(){float u=mix(sS.x,sS.y,position.x),h=.004;vec3 p=at(u),q=at(u+h)-at(u-h);
      vec4 a=viewMatrix*vec4(p,1.);vec3 d=(viewMatrix*vec4(q,0.)).xyz;vec3 n=normalize(cross(d,a.xyz)+vec3(1e-7));
      float want=thin*sS.w,least=px*max(.05,-a.z)*.62,w=max(want,least);
      a.xyz+=n*position.y*w;gl_Position=projectionMatrix*a;vD=-a.z;
      vec3 T=normalize(q),V=normalize(cameraPosition-p),M=normalize(vec3(-.35,.72,.6)),H=normalize(V+M);float s=pow(max(0.,1.-abs(dot(T,H))*1.),1.);float sp=pow(sqrt(max(0.,1.-dot(T,H)*dot(T,H))),60.);
      float lit=.30+.70*sqrt(max(0.,1.-dot(T,M)*dot(T,M)));
      vC=tint*lit*(.25+.75*pow(hs(sA.w*7.+3.),1.6))*.36+vec3(.62,.26,.26)*sp*.10;
      float f=sH.x-u;float on=sH.y*smoothstep(0.,.02,f)*(.55+.45*sin(u*60.-time*5.+w*8.)),edge=sH.y*exp(-f*f*5000.)*3.;vC+=vec3(1.,.50,.13)*(on*1.5+edge);
      v=vec4(position.y,min(1.,want/least)*sH.z*smoothstep(.12,.4,-a.z),position.x,on+edge);}`,
    fragmentShader:`varying vec4 v;varying vec3 vC;varying float vD;uniform vec3 haze;void main(){float r=1.-v.x*v.x;float a=v.y;if(a<.004)discard;
      vec3 c=vC*(.45+.75*r);float k=1.-exp(-vD*.0052);gl_FragColor=vec4(mix(c,haze,k*(1.-min(1.,v.w))),a*mix(1.,.35,k*(1.-min(1.,v.w))));}`});
  const mesh=new THREE.Mesh(g,material);mesh.frustumCulled=false;mesh.renderOrder=7;mesh.raycast=()=>{};mesh.name=name;mesh.visible=false;world.add(mesh);let n=0;
  return {mesh,uniforms,get count(){return n;},begin(){n=0;},
    put(a,b,{seed=0,sag=0,mid=null,tc=.5,from=0,to=1,shiver=0,width=1,heat=0,power=0,alpha=1,loose=0}={}){if(n>=max||alpha<=.003||to<=from)return;const i=n++*4;
      rows.A.array[i]=a.x;rows.A.array[i+1]=a.y;rows.A.array[i+2]=a.z;rows.A.array[i+3]=seed;rows.B.array[i]=b.x;rows.B.array[i+1]=b.y;rows.B.array[i+2]=b.z;rows.B.array[i+3]=sag;
      rows.C.array[i]=mid?mid.x:0;rows.C.array[i+1]=mid?mid.y:0;rows.C.array[i+2]=mid?mid.z:0;rows.C.array[i+3]=mid?tc:0;
      rows.S.array[i]=from;rows.S.array[i+1]=to;rows.S.array[i+2]=shiver;rows.S.array[i+3]=width;rows.H.array[i]=heat;rows.H.array[i+1]=power;rows.H.array[i+2]=alpha;rows.H.array[i+3]=loose;},
    end(time,camera,height){g.instanceCount=n;mesh.visible=n>0;uniforms.time.value=time;uniforms.px.value=2*Math.tan(camera.fov*Math.PI/360)/height;for(const k in rows){rows[k].clearUpdateRanges();rows[k].addUpdateRange(0,n*4);rows[k].needsUpdate=true;}},
  };
}
