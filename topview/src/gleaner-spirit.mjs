import {THREE} from '../characters/world-api.mjs';

// 갈무리령의 몸. 명주 주머니 하나에 붉은 끈과 자투리 천을 달았다.
// 한 덩이 지오메트리에 홀쭉한 꼴과 부푼 꼴을 함께 담고, 정기를 품은 만큼 그 사이를 오간다.
const TAU=Math.PI*2,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const lights={red:0xe0694a,blue:0x6fb4d8,gold:0xf0bd55};
const silk=[.86,.80,.68],shade=[.50,.43,.36],hem=[.30,.27,.30],cord=[.55,.07,.06],old=[.66,.58,.46];
// [높이, 반지름]. 바닥에서 목을 지나 벌어진 주둥이까지.
const slack=[[-.215,.004],[-.212,.030],[-.195,.055],[-.155,.074],[-.105,.078],[-.055,.072],[-.005,.060],[.045,.045],[.085,.031],[.110,.022],[.126,.021],[.142,.030],[.166,.052],[.190,.070],[.202,.078]];
const plump=[[-.190,.004],[-.186,.060],[-.160,.112],[-.110,.152],[-.050,.168],[.005,.158],[.050,.126],[.084,.084],[.106,.046],[.120,.025],[.133,.023],[.148,.034],[.172,.058],[.196,.079],[.208,.088]];

function pouchGeometry(){
  const from=[],to=[],color=[],trait=[],index=[];
  const put=(a,b,c,cloth,sway,phase)=>{from.push(...a);to.push(...b);color.push(...c);trait.push(cloth,sway,phase);return from.length/3-1;};
  const blend=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  const grid=(rows,cols,at)=>{const first=from.length/3;for(let r=0;r<=rows;r++)for(let c=0;c<=cols;c++)put(...at(r/rows,c/cols));
    for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const i=first+r*(cols+1)+c;index.push(i,i+1,i+cols+1,i+1,i+cols+2,i+cols+1);}};
  const along=(rows,t)=>{const q=t*(rows.length-1),i=Math.min(rows.length-2,Math.floor(q)),f=q-i;return blend(rows[i],rows[i+1],f);};
  // 주름은 목에서 깊고 배에서 펴진다. 주둥이는 두 귀가 선 복주머니 꼴이다.
  grid(34,56,(v,u)=>{
    const a=u*TAU,place=(rows,deep)=>{const [y,r]=along(rows,v),neck=Math.exp(-(((y-.115)/.075)**2)),fold=Math.cos(a*11+.6*Math.sin(a*3))*deep*(.25+neck),ear=y>.13?(y-.13)/.08:0;
      const k=r*(1+fold+.05*Math.sin(a*2+1)*(1-neck))*(1+.34*ear*Math.cos(a)**2),flat=.90;return [k*Math.cos(a),y+.034*ear*Math.cos(a*2)+.006*ear*Math.cos(a*9),k*Math.sin(a)*flat];};
    const crease=.5+.5*Math.cos(a*11+.6*Math.sin(a*3)),low=clamp((v-.02)/.22),tone=blend(blend(hem,shade,low),silk,clamp(low*(.35+.65*crease)));
    return [place(slack,.20),place(plump,.085),tone,1,.12+.35*clamp((v-.8)/.2),a];
  });
  // 밑단에 덧댄 쪽물 조각.
  const tube=(path,radius,tint,cloth=0)=>{const n=path.length-1;grid(n,6,(v,u)=>{const p=path[Math.round(v*n)],a=u*TAU,q=path[Math.min(n,Math.round(v*n)+1)],b=path[Math.max(0,Math.round(v*n)-1)];
    const d=new THREE.Vector3(...q.at).sub(new THREE.Vector3(...b.at)).normalize(),x=new THREE.Vector3(0,1,0).cross(d);if(x.lengthSq()<1e-4)x.set(1,0,0);x.normalize();const y=d.clone().cross(x),r=radius(v);
    const o=x.multiplyScalar(Math.cos(a)*r).add(y.multiplyScalar(Math.sin(a)*r)).toArray();
    return [p.at.map((w,i)=>w+o[i]),(p.full??p.at).map((w,i)=>w+o[i]),tint,cloth,p.sway??0,p.phase??0];});};
  // 목을 두 번 감은 붉은 끈과 앞매듭.
  for(let k=0;k<2;k++)tube(Array.from({length:25},(_,i)=>{const a=i/24*TAU,y=.110+k*.014;return {at:[.030*Math.cos(a),y,.027*Math.sin(a)],full:[.033*Math.cos(a),y+.004,.030*Math.sin(a)]};}),()=>.0075,cord);
  for(const s of [-1,1]){
    tube(Array.from({length:13},(_,i)=>{const a=i/12*TAU;return {at:[s*(.020+.030*(1-Math.cos(a))*.9),.116+.024*Math.sin(a),.036+.010*Math.sin(a*.5)],sway:.10,phase:s};}),()=>.0062,cord);
    tube(Array.from({length:12},(_,i)=>{const t=i/11;return {at:[s*(.012+.030*t),.108-.235*t,.040+.022*Math.sin(t*2.4)],full:[s*(.012+.050*t),.108-.225*t,.046+.135*Math.sin(t*2.1)],sway:t,phase:s*1.7+1};}),t=>.0052*(1-.25*t),cord);
    // 끈 끝의 술.
    for(let n=0;n<5;n++)tube(Array.from({length:5},(_,i)=>{const t=i/4,a=n/5*TAU;return {at:[s*.042+.012*t*Math.cos(a),-.127-.052*t,.055+.012*t*Math.sin(a)],full:[s*.062+.012*t*Math.cos(a),-.117-.052*t,.164+.012*t*Math.sin(a)],sway:1+.25*t,phase:s*1.7+1+n*.2};}),t=>.0045*(1-.7*t),cord);
  }
  // 뒤로 끌리는 자투리 천 셋.
  for(let n=0;n<3;n++){const a=Math.PI*1.5+(n-1)*.95,long=.27+.07*(n===1);
    grid(10,3,(t,u)=>{const w=(u-.5)*(.046*(1-.45*t)),fold=.010*Math.sin(u*Math.PI*2+t*4),r=.030+.055*t,rag=t===1?.018*Math.cos(u*TAU*1.5+n):0,x=Math.cos(a),z=Math.sin(a);
      const row=(k,drop)=>[x*k-z*w+x*fold,.112-drop*t+rag,z*k+x*w+z*fold];return [row(r,long*.92),row(r+.115*Math.sin(Math.min(1,t*1.6)*Math.PI*.55),long),blend(n===1?old:silk,hem,clamp(t*1.2-.35)),.55,.25+t,n*2.3];});}
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(from,3));g.setAttribute('aFull',new THREE.Float32BufferAttribute(to,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(color,3));g.setAttribute('aTrait',new THREE.Float32BufferAttribute(trait,3));g.setIndex(index);
  const normals=data=>{const t=new THREE.BufferGeometry();t.setAttribute('position',new THREE.Float32BufferAttribute(data,3));t.setIndex(index);t.computeVertexNormals();return t.getAttribute('normal');};
  g.setAttribute('normal',normals(from));g.setAttribute('aFullNormal',normals(to));
  return g;
}

function silkMaterial(){
  const uniforms={uTime:{value:0},uFull:{value:0},uLight:{value:new THREE.Color()},uGlow:{value:0},uDrag:{value:new THREE.Vector3()}};
  const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.58,metalness:0,transparent:true,side:THREE.DoubleSide,forceSinglePass:true});
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
attribute vec3 aFull,aFullNormal,aTrait;uniform float uTime,uFull;uniform vec3 uDrag;varying vec3 vTrait;varying float vHeight;`)
      .replace('#include <beginnormal_vertex>','vec3 objectNormal=normalize(mix(normal,aFullNormal,clamp(uFull,0.,1.))+vec3(1e-5));')
      .replace('#include <begin_vertex>',`vec3 transformed=mix(position,aFull,uFull);vTrait=aTrait;vHeight=transformed.y;
float sway=aTrait.y*aTrait.y;
transformed+=sway*(uDrag+.030*vec3(sin(uTime*2.3+aTrait.z+position.y*9.),.35*sin(uTime*3.1+aTrait.z*1.7),cos(uTime*1.9+aTrait.z*1.3+position.y*7.)));
transformed+=objectNormal*aTrait.x*.0035*sin(uTime*2.6+position.y*24.+aTrait.z*3.);`);
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
uniform vec3 uLight;uniform float uGlow,uFull,uTime;varying vec3 vTrait;varying float vHeight;`)
      .replace('#include <opaque_fragment>',`
// 속불이 명주를 비추어 나온다. 비스듬한 결은 천이 겹쳐 짙다.
float facing=abs(dot(normalize(normal),normalize(vViewPosition))),cloth=vTrait.x;
float heart=exp(-pow((vHeight+.045)/(.070+.075*uFull),2.))*pow(facing,1.6);
outgoingLight+=cloth*uLight*uGlow*(heart*(1.15+.20*sin(uTime*5.3+vHeight*30.))+.10);
outgoingLight+=cloth*.05*diffuseColor.rgb;
diffuseColor.a*=mix(1.,mix(.96,.76,facing),cloth);
#include <opaque_fragment>`);
  };
  material.customProgramCacheKey=()=>'gleaner-silk';
  return {material,uniforms};
}

const fullness=u=>{const g=u.glean;if(!g)return .16;const c=globalThis.HONRO_CORE.gleanTime;
  return g.stage==='out'?.06:g.stage==='draw'?clamp(g.age/c.draw)**1.3*1.04:g.stage==='back'?1:1-.97*clamp(g.age/c.give);};

/** 소환된 갈무리령만 그린다. 몸 하나가 드로우콜 하나이고, 떠난 몸의 자리는 다음 소환이 다시 쓴다. */
export class GleanerSpirits{
  constructor(group){this.group=group;this.pool=[];this.live=new Map();this.up=new THREE.Vector3();this.to=new THREE.Vector3();this.turn=new THREE.Quaternion();this.axis=new THREE.Vector3(0,1,0);}
  body(){
    const spare=this.pool.find(row=>!row.used);if(spare){spare.used=true;return spare;}
    this.geometry??=pouchGeometry();
    const skin=silkMaterial(),mesh=new THREE.Mesh(this.geometry,skin.material);mesh.name='gleaner-spirit';mesh.frustumCulled=false;mesh.castShadow=false;mesh.receiveShadow=false;mesh.visible=false;
    mesh.scale.setScalar(.98);this.group.add(mesh);const row={mesh,uniforms:skin.uniforms,used:true,velocity:new THREE.Vector3(),last:new THREE.Vector3(),full:.16,tilt:new THREE.Vector3(0,1,0)};this.pool.push(row);return row;
  }
  prepare(){const row=this.body();row.used=false;return [row.mesh];}
  update(e,time,dt,reduced,ink){
    for(const u of e.b.units){
      if(u.summonKind!=='gleaner'||u.dead)continue;
      let row=this.live.get(u.id);const p=e.actorPoint(u),fresh=!row;
      if(!row){row=this.body();this.live.set(u.id,row);row.mesh.visible=true;row.seed=this.live.size*2.1;}
      row.seen=time;const m=row.mesh,still=reduced?0:1,g=u.glean,bob=still*(g?.012:.032)*Math.sin(time*1.9+row.seed);
      this.to.set(p.x,p.z+.10+bob,p.y);if(fresh){row.last.copy(this.to);row.velocity.set(0,0,0);}
      if(dt>0){this.up.copy(this.to).sub(row.last).divideScalar(dt);if(this.up.length()>40)this.up.set(0,0,0);row.velocity.lerp(this.up,1-Math.exp(-dt*9));}
      row.last.copy(this.to);m.position.copy(this.to);
      // 주둥이는 거둘 몸과 나눌 이를 향하고, 날 때는 바람에 뒤로 눕는다.
      const mark=g?.stage==='draw'?e.unit(g.corpse):g?.stage==='give'?e.unit(u.summonOwner):null;
      this.up.set(.07*still*Math.sin(time*1.1+row.seed),1,.07*still*Math.cos(time*.9+row.seed));
      if(mark){const q=e.actorPoint(mark);this.up.multiplyScalar(.35).add(new THREE.Vector3(q.x,q.z+.15,q.y).sub(this.to).normalize());}
      else this.up.addScaledVector(row.velocity,.055);
      row.tilt.lerp(this.up.normalize(),1-Math.exp(-Math.max(dt,0)*11)).normalize();
      const face=u.tvHeading?Math.atan2(u.tvHeading.x,u.tvHeading.y):row.seed+.25*Math.sin(time*.5+row.seed);
      row.face=row.face===undefined?face:row.face+Math.atan2(Math.sin(face-row.face),Math.cos(face-row.face))*(1-Math.exp(-dt*6));
      m.quaternion.setFromUnitVectors(this.axis,row.tilt).multiply(this.turn.setFromAxisAngle(this.axis,row.face));
      row.full+=(fullness(u)-row.full)*(1-Math.exp(-Math.max(dt,0)*16));
      const gulp=g?.stage==='draw'&&still?.035*Math.sin(time*26):still*.03*Math.sin(time*1.7+row.seed),v=row.uniforms;
      v.uTime.value=reduced?0:time+row.seed;v.uFull.value=row.full+gulp;v.uLight.value.setHex(lights[u.gleanLight??'red']);v.uGlow.value=.34+1.15*row.full;
      v.uDrag.value.copy(row.velocity).multiplyScalar(-.026).applyQuaternion(this.turn.copy(m.quaternion).invert()).clampLength(0,.20);
      ink?.glow({x:p.x,y:p.y,z:p.z+.07+bob},.30+.26*row.full,.10+.17*row.full,v.uLight.value);
      if(g&&(g.stage==='out'||g.stage==='back')&&!reduced){
        const speed=row.velocity.length();
        if(speed>2)for(let n=0;n<3;n++){const path=Array.from({length:7},(_,i)=>{const t=i/6,k=-.034*t,w=.05*t*Math.sin(time*9+n*2.1-t*5);return {x:p.x+row.velocity.x*k+w,y:p.y+row.velocity.z*k-w,z:p.z+.06+row.velocity.y*k+(n-1)*.05+.03*Math.sin(time*7+n-t*4)};});ink?.line(path,.030*(1-.2*n),(g.stage==='back'?.62:.30)*Math.min(1,speed/10),v.uLight.value,true,f=>1-f);}
      }
    }
    for(const [id,row] of this.live)if(row.seen!==time){this.live.delete(id);row.used=row.mesh.visible=false;row.face=undefined;row.full=.16;row.tilt.set(0,1,0);}
  }
  dispose(){for(const row of this.pool){row.mesh.removeFromParent();row.mesh.material.dispose();}this.geometry?.dispose();this.pool=[];this.live.clear();}
}
