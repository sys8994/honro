// The moment after: a load coming off its gallows, a bell on the ground, fire
// out of broken jars. Reads b.gimmicks only. The dust, the sounds and whatever
// rolls belong to rebirth/m1/pass-art.mjs, which draws them for every chapter.
import {THREE} from '../../characters/world-api.mjs';
import {GIMMICKS,HANG,dropTime} from './kinds.mjs';
import {gallows,hanging} from './models.mjs';

const V=THREE.Vector3,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
export function createGimmickArt(packet,{mats,models,ground,puff,sound}){
  const rows=(packet.placements??[]).filter(p=>['trap-load','trap-bell'].includes(p.asset));
  const group=new THREE.Group(),owned=[];group.name='REBIRTH gimmicks';
  const build=parts=>{const g=new THREE.Group();for(const {geometry,material} of parts){const o=new THREE.Mesh(geometry,material);o.castShadow=o.receiveShadow=true;o.raycast=()=>{};owned.push(geometry);g.add(o);}return g;};
  const share=new Map(),of=asset=>{if(!share.has(asset))share.set(asset,{frame:build(gallows(mats,0,false)),load:build(hanging(mats,models,asset,0))});return share.get(asset);};
  const hung=rows.map(p=>{
    const {frame,load}=of(p.asset),box=new THREE.Group(),kind=GIMMICKS[p.asset],s=p.scale??1;
    const weight=load.clone();box.add(frame.clone(),weight);
    box.position.set(p.x,p.z+ground.lift(p.x,p.y),p.y);box.rotation.y=p.rotation??0;box.scale.setScalar(s);box.visible=false;group.add(box);
    return {p,kind,box,weight,s,bed:null,live:false};
  });
  // Flame, soot and the bell's one ring: a few cards each, made once.
  const FLAMES=54,quad=new THREE.InstancedBufferGeometry(),spot=new THREE.InstancedBufferAttribute(new Float32Array(FLAMES*4),4),look=new THREE.InstancedBufferAttribute(new Float32Array(FLAMES*4),4);
  quad.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));quad.setIndex([0,1,2,0,2,3]);
  spot.setUsage(THREE.DynamicDrawUsage);look.setUsage(THREE.DynamicDrawUsage);quad.setAttribute('spot',spot);quad.setAttribute('look',look);quad.instanceCount=0;
  const flameMaterial=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,vertexShader:`
    attribute vec4 spot,look;varying vec2 vAt;varying vec4 vLook;
    void main(){vAt=position.xy;vLook=look;vec4 eye=viewMatrix*vec4(spot.xyz,1.);float c=cos(look.z*6.283),s=sin(look.z*6.283);
      eye.xy+=mat2(c,s,-s,c)*position.xy*spot.w;gl_Position=projectionMatrix*eye;}`,fragmentShader:`
    varying vec2 vAt;varying vec4 vLook;
    float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
    void main(){
      float r=length(vAt),t=vLook.x;if(r>=1.)discard;
      float curl=n(vAt*2.4+vLook.z*31.+vec2(0.,-t*1.6))*.6+n(vAt*5.3-vLook.z*17.)*.4;
      float body=smoothstep(1.,.2,r+.7*(curl-.45)),hot=clamp(body*1.5-t*1.75-.25*r,0.,1.);
      vec3 fire=mix(vec3(1.1,.16,.02),vec3(2.6,1.35,.42),hot)*hot*(1.-smoothstep(.25,.8,t));
      float soot=body*(1.-t)*(1.-t)*smoothstep(.02,.4,t)*.55*vLook.y;
      gl_FragColor=vec4(fire*vLook.y+vec3(.028,.022,.02)*soot,clamp(soot+hot*.25*vLook.y,0.,1.));
    }`});
  const flames=new THREE.Mesh(quad,flameMaterial);flames.frustumCulled=false;flames.raycast=()=>{};flames.renderOrder=8;flames.visible=false;flames.name='REBIRTH gimmick fire';
  const ringMaterial=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{t:{value:0}},blending:THREE.AdditiveBlending,
    vertexShader:'varying vec2 vAt;void main(){vAt=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform float t;varying vec2 vAt;void main(){float r=length(vAt),a=0.;
      for(int i=0;i<3;i++){float e=t*1.25-float(i)*.17;if(e>0.)a+=exp(-pow((r-e)*(26.-float(i)*5.),2.))*(1.-smoothstep(.55,1.,r))/(1.+float(i));}
      if(a<.01)discard;gl_FragColor=vec4(vec3(.92,.80,.50)*a*.75*(1.-t*.7),1.);}`});
  const plate=new THREE.PlaneGeometry(2,2).rotateX(-Math.PI/2),ring=new THREE.Mesh(plate,ringMaterial);ring.visible=false;ring.frustumCulled=false;ring.raycast=()=>{};ring.renderOrder=8;ring.name='REBIRTH gimmick ring';
  const fires=[],light={at:new V(),color:new THREE.Color(1,.5,.18),level:0};
  let battle=null,rung=null,warm=3;

  function burst(at,radius){
    for(let i=0;i<30;i++){
      const a=i*2.399,d=Math.sqrt((i+.5)/30),up=.5+1.7*((i*7)%11)/11;
      fires.push({x:at.x,y:at.z,z:at.y,vx:Math.cos(a)*d*radius*1.7,vz:Math.sin(a)*d*radius*1.7,vy:up*2.3,size:(.5+.9*((i*5)%7)/7)*radius*.34,age:-.012*(i%5),life:.75+.6*((i*3)%8)/8,seed:(i*.618)%1});
    }
    while(fires.length>FLAMES)fires.shift();
    light.at.set(at.x,at.z+1,at.y);light.level=1;
  }
  function event(ev,app,camera){
    const at=ev.xyz,spot=new V(at.x,at.z,at.y);
    if(ev.event==='burst'){burst(at,ev.radius);sound.boom?.(app,camera,spot);for(let i=0;i<8;i++)puff(at.x+Math.cos(i*.785)*1.2,at.z,at.y+Math.sin(i*.785)*1.2,.8,.34,i*.137);}
    else if(ev.event==='land'){sound.thud?.(app,camera,spot,ev.power??1);for(let i=0;i<14;i++)puff(at.x+Math.cos(i*.45)*(.5+.05*i),at.z+.05,at.y+Math.sin(i*.45)*(.5+.05*i),.62,.44,i*.173);}
    else if(ev.event==='ring'){sound.toll?.(app,camera,spot);rung={at:spot,reach:ev.reach,t:0};}
  }
  const queue=[];
  return {
    group,
    record(ev){queue.push(ev);},
    mount(world){world.add(group,flames,ring);},
    air:()=>light.level>.02?[{at:light.at,light:{color:light.color,intensity:46*light.level}}]:[],
    update(b,dt,camera,app){
      if(!b)return;
      const fresh=battle!==b;if(fresh){battle=b;fires.length=0;rung=null;queue.length=0;light.level=0;}
      const link=warm>0;if(link)warm--;
      for(const ev of queue.splice(0))event(ev,app,camera);
      for(const row of hung){
        const state=b.gimmicks?.[row.p.id],gone=!!state;
        row.box.visible=gone||link;row.box.scale.setScalar(gone?row.s:1e-5);
        if(!gone){row.live=false;continue;}
        const at=b&&app?.engine?.combat3d?.gimmicks?.sites.get(row.p.id)?.at;
        if(row.bed===null&&at)row.bed=(at.z-row.p.z)/row.s;
        const half=row.p.asset==='trap-bell'?.40:.42,top=row.kind.hang,bottom=(row.bed??0)+half,T=dropTime((top-(row.bed??0))*row.s);
        if(!row.live){row.live=true;if(!state.done&&!fresh)sound.snap(app,camera,new V(row.p.x,row.p.z+row.kind.hang*row.s,row.p.y));}
        const t=state.done?9:state.t,k=clamp(t/T),after=Math.max(0,t-T),hop=t>T?.13*Math.exp(-after*7)*Math.abs(Math.sin(after*11)):0;
        row.weight.position.set(0,top+(bottom-top)*k*k+hop,HANG.z);
        const lie=clamp(after/.45);
        row.weight.rotation.set((row.p.asset==='trap-bell'?1.25:.38)*lie*lie*(3-2*lie)+.16*k,.3*k,.12*k);
      }
      let k=0;
      for(let i=fires.length-1;i>=0;i--)if((fires[i].age+=dt)>=fires[i].life)fires.splice(i,1);
      for(const f of fires){
        if(f.age<0)continue;
        const t=f.age/f.life,reach=(1-Math.exp(-f.age*4.2))/4.2;
        spot.setXYZW(k,f.x+f.vx*reach,f.y+f.vy*reach+.9*f.age*f.age,f.z+f.vz*reach,f.size*(.55+1.5*Math.sqrt(t)));look.setXYZW(k++,t,1,f.seed,0);
      }
      quad.instanceCount=k;flames.visible=k>0||link;if(k)spot.needsUpdate=look.needsUpdate=true;
      light.level=Math.max(0,light.level-dt*1.5);
      if(rung){rung.t+=dt/1.15;if(rung.t>=1)rung=null;else{ring.position.copy(rung.at);ring.scale.setScalar(rung.reach);ringMaterial.uniforms.t.value=rung.t;}}
      ring.visible=!!rung||link;if(link&&!rung)ring.scale.setScalar(1e-4);
    },
    dispose(){for(const o of [group,flames,ring])o.removeFromParent();for(const g of owned)g.dispose();quad.dispose();plate.dispose();flameMaterial.dispose();ringMaterial.dispose();},
  };
}
