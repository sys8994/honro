import {applyShadowPolicy} from './world3d-shadow.mjs';
import {villageThreadRoofs} from './act1-cutscenes.mjs';
import {THREE,GLTFLoader} from '../characters/world-api.mjs';

export const withdrawalGateId='ruin_gate-617';
const useGate=map=>map.meta.map3&&map.meta.stage===10&&map.objects.some(o=>o.id===withdrawalGateId);
export async function loadCutsceneGate(base,map){
  if(!useGate(map))return null;
  const {scene}=await new GLTFLoader().loadAsync(new URL('assets/world3d/act1/refuge_gate.glb',base).href);
  return scene;
}

function addBook(group){
  const book=new THREE.Group();
  const covers=new THREE.MeshStandardMaterial({color:0x493b30,roughness:.92});
  const paper=new THREE.MeshStandardMaterial({color:0xbead83,roughness:.93});
  const ink=new THREE.MeshStandardMaterial({color:0x47392c,roughness:1});
  function slab(w,h,d,material,x,y,z){
    const obj=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
    applyShadowPolicy(obj,h<.01?'receiver':'surface');
    obj.position.set(x,y,z);book.add(obj);
  }
  slab(.52,.035,.36,covers,0,.055,0);
  slab(.235,.03,.32,paper,-.126,.086,0);
  slab(.235,.03,.32,paper,.126,.086,0);
  for(const side of [-1,1])for(let i=0;i<4;i++){
    slab(.135-(i%2)*.024,.001,.008,ink,side*.126,.103,-.085+i*.054);
  }
  book.visible=false;group.add(book);
  return book;
}

function addThread(group,material){
  const geometry=new THREE.BufferGeometry(),attribute=new THREE.BufferAttribute(new Float32Array(27),3);
  geometry.setAttribute('position',attribute.setUsage(THREE.DynamicDrawUsage));
  const line=new THREE.Line(geometry,material);
  line.frustumCulled=false;line.visible=false;group.add(line);
  return line;
}

const xyz=(x,y,z)=>new THREE.Vector3(x,z,y);
function drawThread(line,from,to,sag,quiver=0){
  const v=line.geometry.attributes.position;
  for(let i=0;i<9;i++){
    const t=i/8,bend=4*t*(1-t);
    v.setXYZ(i,THREE.MathUtils.lerp(from.x,to.x,t),THREE.MathUtils.lerp(from.y,to.y,t)-sag*bend,
      THREE.MathUtils.lerp(from.z,to.z,t)+quiver*bend);
  }
  v.needsUpdate=true;line.visible=true;
}

export function createCutsceneArt(world,map,terrain,props,gateModel,cutawayMaterial){
  const group=new THREE.Group();
  group.name='Act 1 story props';world.add(group);
  const stage=map.meta.stage,gateAt=props.get(withdrawalGateId)?.transform;
  const gate=gateModel&&gateAt?gateModel.clone(true):null;
  if(gate){
    gate.traverse(mesh=>{
      if(mesh.isMesh){
        applyShadowPolicy(mesh);
        mesh.material=Array.isArray(mesh.material)?mesh.material.map(cutawayMaterial):cutawayMaterial(mesh.material);
      }
    });
    gate.position.copy(gateAt.at);gate.rotation.y=gateAt.yaw;
    gate.scale.set(gateAt.scale[0]*1.55/4.62,gateAt.scale[1],gateAt.scale[2]*.65);
    group.add(gate);
  }
  const west=gate?.getObjectByName('West_gate_leaf_and_hinge');
  const east=gate?.getObjectByName('East_gate_leaf_and_hinge');
  const book=stage===3?addBook(group):null;
  const material=new THREE.LineBasicMaterial({color:0x9c5348,transparent:true,opacity:.76});
  const sealMaterial=new THREE.MeshBasicMaterial({color:0xb9bc7c,side:THREE.DoubleSide,transparent:true,opacity:.64});
  const sealGeometry=new THREE.RingGeometry(.24,.32,32).rotateX(-Math.PI/2);
  const seals=Array.from({length:[5,9,10].includes(stage)?2:0},()=>{
    const disc=new THREE.Mesh(sealGeometry,sealMaterial);
    disc.visible=false;group.add(disc);return disc;
  });
  const threads=Array.from({length:[3,4,5,7,8,9,10].includes(stage)?2:0},()=>addThread(group,material));
  const anchor=(id,lift=0)=>{
    const at=map.anchors[id];return at&&terrain.position(at.x*map.cell,at.y*map.cell,lift,new THREE.Vector3());
  };
  const landmark=(id,lift)=>props.get(id)?.transform.at.clone().add(new THREE.Vector3(0,lift,0));
  const [leftRoof,rightRoof]=villageThreadRoofs(map);
  const sacred=map.objects.find(o=>o.act1Model?.threadKnot);
  const pose=sacred&&props.get(sacred.id)?.transform;
  const tree=pose?new THREE.Vector3(...sacred.act1Model.threadKnot)
    .multiply(new THREE.Vector3(...pose.scale)).applyAxisAngle(new THREE.Vector3(0,1,0),pose.yaw).add(pose.at)
    :landmark('ancient-guardtree-158',1.76);
  const hand=new THREE.Vector3();
  function handOf(entries,id){
    const entry=entries.get(id);
    if(!entry?.root.visible)return null;
    const socket=entry.rig.getObjectByName('hand_l')??entry.rig.getObjectByName('handL');
    return socket?.getWorldPosition(hand);
  }
  if(book){const at=anchor('ledger',.025);if(at){book.position.copy(at);book.rotation.y=-.32;}}
  return {
    update(scene,engine){
      const b=engine.b,d=scene.cutscene,id=d?.card.id,t=d?.motionTime??0;
      const state=b.honroState.sodanWithdrawal;
      if(west&&east){
        const closing=state?.phase==='safe'?1:state?.phase==='withdrawing'?Math.min(1,state.elapsed/.72):0;
        west.rotation.y=(1-closing)*1.47;east.rotation.y=(closing-1)*1.47;
      }
      if(book)book.visible=id==='03-2'&&d.index<20;
      for(const thread of threads)thread.visible=false;
      const installed=stage===5?(b.honroState.waterfallSight?['receiver-5']:[]):
        ['receiver-west','receiver-east'].filter(id=>b.honroMarkers?.some(m=>m.id===id&&(m.collected||stage===10&&b.honroState.receivers===2)));
      for(const [i,seal] of seals.entries()){
        const at=d&&installed[i]&&anchor(installed[i],.049);
        seal.visible=!!at;
        if(at){seal.position.copy(at);seal.scale.setScalar(1+(scene.reducedMotion.matches?0:.1*Math.sin(t*2.1)));}
      }
      if(!d||!threads.length)return;
      if(id==='03-2'&&d.index>=20){
        const eave=landmark('hut-71',1.75),to=anchor('ledger',.36);
        if(eave&&to)drawThread(threads[0],eave,to,.31,.035*Math.sin(t*12)*Math.exp(-t*1.6));
      }
      if(id==='05-3'&&engine.combat3d.waterfall){
        const p=engine.combat3d.waterfall.target,beam=xyz(p.x,p.y,p.z+.72);
        const side=xyz(p.x-2.3,p.y-1.2,p.z+1.7);
        drawThread(threads[0],beam,side,.06+Math.min(.6,t*.33));
        drawThread(threads[1],beam,xyz(p.x+2.1,p.y-2.3,p.z+1.8),Math.max(.045,.45-t*.27));
      }
      if(id==='04-2'&&d.index>=1&&d.index<=2){
        const left=landmark(leftRoof,1.85),right=landmark(rightRoof,1.65);
        if(left&&right)drawThread(threads[0],left,right,.32,.05*Math.sin(t*8)*Math.exp(-t*.85));
      }
      if(stage===7&&t<1.65){
        const resident='resident-'+id.at(-1),from=handOf(scene.actors3d.entries,resident);
        if(from){const length=Math.max(0,1.45-t*.87);drawThread(threads[0],from,from.clone().add(new THREE.Vector3(length,-.34,-.38)),.12);}
      }
      if((stage===9||stage===10)&&tree&&id!=='10-3b'){
        const from=handOf(scene.actors3d.entries,stage===9?'npc-sodan':'boss');
        if(from){
          const release=id==='10-3a'?(d.index>0?1:Math.min(1,t/1.4)):0;
          const end=from.clone().lerp(tree,release*.65);
          drawThread(threads[0],end,tree,(id==='09-2'?.23:.085)+release*.65);
        }
      }
    },
    dispose(){
      group.removeFromParent();
      for(const row of threads)row.geometry.dispose();
      material.dispose();sealMaterial.dispose();sealGeometry.dispose();
      book?.traverse(obj=>{if(obj.isMesh)obj.geometry.dispose();});
      if(book)for(const material of new Set(book.children.map(obj=>obj.material)))material.dispose();
    }
  };
}
