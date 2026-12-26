import {applyShadowPolicy} from './world3d-shadow.mjs';
import {THREE} from '../characters/world-api.mjs';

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

function drawThread(line,from,to,sag,quiver=0){
  const v=line.geometry.attributes.position;
  for(let i=0;i<9;i++){
    const t=i/8,bend=4*t*(1-t);
    v.setXYZ(i,THREE.MathUtils.lerp(from.x,to.x,t),THREE.MathUtils.lerp(from.y,to.y,t)-sag*bend,
      THREE.MathUtils.lerp(from.z,to.z,t)+quiver*bend);
  }
  v.needsUpdate=true;line.visible=true;
}

export function createCutsceneArt(world,map,terrain,props){
  const group=new THREE.Group();
  group.name='Act 1 story props';world.add(group);
  const stage=map.meta.stage;
  const book=stage===3?addBook(group):null;
  const material=new THREE.LineBasicMaterial({color:0x9c5348,transparent:true,opacity:.76});
  const threads=Array.from({length:[3,7].includes(stage)?1:0},()=>addThread(group,material));
  const anchor=(id,lift=0)=>{
    const at=map.anchors[id];return at&&terrain.position(at.x*map.cell,at.y*map.cell,lift,new THREE.Vector3());
  };
  const landmark=(id,lift)=>props.get(id)?.transform.at.clone().add(new THREE.Vector3(0,lift,0));
  const hand=new THREE.Vector3();
  function handOf(entries,id){
    const entry=entries.get(id);
    if(!entry?.root.visible)return null;
    const socket=entry.rig.getObjectByName('hand_l')??entry.rig.getObjectByName('handL');
    return socket?.getWorldPosition(hand);
  }
  if(book){const at=anchor('ledger',.025);if(at){book.position.copy(at);book.rotation.y=-.32;}}
  return {
    update(scene){
      const d=scene.cutscene,id=d?.card.id,t=d?.motionTime??0;
      if(book)book.visible=id==='03-2'&&d.index<20;
      for(const thread of threads)thread.visible=false;
      if(!d||!threads.length)return;
      if(id==='03-2'&&d.index>=20){
        const eave=landmark('hut-71',1.75),to=anchor('ledger',.36);
        if(eave&&to)drawThread(threads[0],eave,to,.31,.035*Math.sin(t*12)*Math.exp(-t*1.6));
      }
      if(stage===7&&t<1.65){
        const resident='resident-'+id.at(-1),from=handOf(scene.actors3d.entries,resident);
        if(from){const length=Math.max(0,1.45-t*.87);drawThread(threads[0],from,from.clone().add(new THREE.Vector3(length,-.34,-.38)),.12);}
      }
    },
    dispose(){
      group.removeFromParent();
      for(const row of threads)row.geometry.dispose();
      material.dispose();
      book?.traverse(obj=>{if(obj.isMesh)obj.geometry.dispose();});
      if(book)for(const material of new Set(book.children.map(obj=>obj.material)))material.dispose();
    }
  };
}
