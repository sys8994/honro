import {THREE} from '../../../characters/world-api.mjs';
import {curve,Model,rng,round,sweep} from '../m1/hero-mesh.mjs';
import {raise} from './spans.mjs';

// 짚신. Whoever means to cross leaves the pair that carried them here and goes on
// in new ones. Heel at the origin, toe along +z, the foot stands on +y.
const straw=(v,g=0)=>[v,v*(.95-g*.04),v*(.84-g*.12)],lerp=(a,b,t)=>a+(b-a)*t,FAR=48;
const half=t=>t<.15?lerp(.022,.036,t/.15):t<.42?lerp(.036,.034,(t-.15)/.27):t<.7?lerp(.034,.049,(t-.42)/.28):lerp(.049,.010,Math.pow((t-.7)/.3,1.7));
const rim=s=>curve([[s*.026,.012,.012],[s*.043,.036,.055],[s*.047,.044,.115],[s*.032,.047,.178],[s*.010,.036,.226],[0,.016,.252]],.045);
function shoe(model,put){
  const own=new Model();
  sweep(own,'HR_weave',Array.from({length:8},(_,i)=>[0,.004+.010*Math.pow(i/7,3),.262*i/7]),{ring:round(8),up:[0,1,0],size:t=>[half(t),.011],uv:(p,l)=>[p*.9,l*5.2],tint:t=>straw(.92-.18*Math.sin(t*3.1))});
  for(const s of [-1,1]){
    const edge=rim(s);sweep(own,'HR_fibre',edge,{ring:round(4),size:()=>.0056,uv:(p,l)=>[p,l*9],tint:()=>straw(.95)});
    for(let k=0;k<6;k++){const z=.098+k*.026,q=edge.reduce((a,b)=>Math.abs(b[2]-z)<Math.abs(a[2]-z)?b:a);sweep(own,'HR_fibre',[[s*half(z/.262)*.94,.006,z],q],{ring:round(3),size:()=>.0030,uv:(p,l)=>[p,l*9],tint:()=>straw(1.02)});}
  }
  sweep(own,'HR_fibre',curve([[-.026,.012,.012],[-.028,.050,-.004],[0,.062,-.010],[.028,.050,-.004],[.026,.012,.012]],.03),{ring:round(4),size:()=>.0056,uv:(p,l)=>[p,l*9],tint:()=>straw(.95)});
  model.stand(own,put);
}
const at=(at,yaw,pitch=0)=>({at,yaw,pitch});
// `lines` {a,b,sag,pairs,small:[which],gap}: a rope from rock to rock, hung full.
// `ground` {at:[x,y],turn,size,z}: a pair set down side by side.
export function createShoes({lines=[],floor=[]},ground,kit,{seed=6}={}){
  const q=rng(seed),ropes=new Model(),group=new THREE.Group(),made=[],hung=[],laid=[];group.name='REBIRTH straw shoes';
  for(const {a,b,sag=.2,pairs=12,small=[],turn=0} of lines){
    const point=t=>[lerp(a[0],b[0],t),lerp(a[2],b[2],t)-sag*4*t*(1-t),lerp(a[1],b[1],t)];
    if(a!==b)sweep(ropes,'HR_fibre',Array.from({length:15},(_,i)=>point(i/14)),{ring:round(6),size:()=>.013,uv:(p,l)=>[p+l*4,l*5],tint:t=>straw(.60+.1*Math.sin(t*40))});
    const yaw=Math.atan2(-(b[1]-a[1]),b[0]-a[0]);
    for(let i=0;i<pairs;i++){
      const t=pairs===1?.5:(i+.7+q.in(-.22,.22))/(pairs+.4),p=point(t),child=small.includes(i);
      hung.push({p,yaw:yaw+turn+(q()<.5?Math.PI:0)+q.in(-.5,.5),size:child?.60:q.in(.90,1.10),seed:q.in(0,6.3),age:q()});
    }
  }
  for(const {at:[x,y],turn=0,size=1,z,age=.5} of floor)laid.push({p:[x,z??ground.height(x,y)+.012,y],yaw:turn,size,age});
  const shape=(build,rows,name)=>{
    const model=new Model();build(model);const one=raise(model,kit.binder,name);
    return one.group.children.filter(o=>o.isMesh).map(({geometry,material})=>{
      const mesh=new THREE.InstancedMesh(geometry,material,rows.length),tint=new THREE.Color();
      rows.forEach((r,i)=>{const v=lerp(.46,1.12,r.age);mesh.setColorAt(i,tint.setRGB(v,v*lerp(.98,.93,r.age),v*lerp(.96,.78,r.age)));});
      mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.raycast=()=>{};made.push(mesh,geometry);group.add(mesh);return mesh;
    });
  };
  const m=new THREE.Matrix4(),v=new THREE.Vector3(),s=new THREE.Vector3(),r=new THREE.Quaternion(),e=new THREE.Euler(0,0,0,'YXZ');
  const place=(meshes,i,row,swing,twist)=>{m.compose(v.set(...row.p),r.setFromEuler(e.set(swing,row.yaw+twist,0)),s.setScalar(row.size));for(const mesh of meshes)mesh.setMatrixAt(i,m);};
  // Hung by the heels from one cord, soles outward.
  const swinging=hung.length?shape(model=>{
    sweep(model,'HR_fibre',[[-.040,-.095,.0],[-.014,-.03,0],[0,.014,0],[.014,-.03,0],[.040,-.095,.0]],{ring:round(4),size:()=>.005,uv:(p,l)=>[p,l*9],tint:()=>straw(.8)});
    shoe(model,at([-.042,-.090,.004],.22,Math.PI/2));shoe(model,at([.044,-.098,-.004],Math.PI+.16,Math.PI/2));
  },hung,'hung shoes'):[];
  const still=laid.length?shape(model=>{shoe(model,at([-.056,0,0],.05));shoe(model,at([.056,0,.012],-.06));},laid,'laid shoes'):[];
  laid.forEach((row,i)=>place(still,i,row,0,0));
  if(lines.length)group.add(raise(ropes,kit.binder,'shoe ropes').group);
  const first=hung[0]?.p??laid[0]?.p??[0,0,0];let was=-1;
  return {
    group,
    update(clock,camera,wind=1){
      group.visible=Math.hypot(camera.position.x-first[0],camera.position.z-first[2])<FAR;
      if(!group.visible||clock===was)return;was=clock;
      hung.forEach((row,i)=>{const gust=.5+.5*Math.sin(clock*.37+row.p[0]*.3+row.p[2]*.2),a=.05*wind*(.4+gust);place(swinging,i,row,a*(1+Math.sin(clock*2.3+row.seed)),a*1.6*Math.sin(clock*1.1+row.seed*2));});
      for(const mesh of swinging)mesh.instanceMatrix.needsUpdate=true;
    },
    dispose(){group.removeFromParent();for(const o of made)o.dispose();},
  };
}
