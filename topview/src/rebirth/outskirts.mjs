import {THREE} from '../../characters/world-api.mjs';
import {createFarLights} from './far-lights.mjs';

const V=THREE.Vector3,UP=new V(0,1,0);
/** People who live past the edge of the map: seen over the water, never reached.
    rows: [shape, east, south, yaw, height above the ground or {float: height above the water}]; lamps: [east, south, height]. */
export async function createOutskirts({rows,lamps=[]},shelf,level){
  const shapes=new Map();
  for(const [name] of rows)if(!shapes.has(name))shapes.set(name,await shelf.tiers(name));
  let far=null;const group=new THREE.Group(),made=[];group.name='REBIRTH outskirts';
  return {group,
    // For the water: {at, size, power}, as a chapter's own fires are.
    flames:[],
    place(ground){
      const lots=new Map(),at=new V(),n=new V(),q=new THREE.Quaternion(),pose=new THREE.Matrix4(),all=new THREE.Matrix4(),turn=new THREE.Matrix3();
      for(const [name,x,y,yaw=0,up=0] of rows){
        const tiers=shapes.get(name),parts=tiers[Math.min(1,tiers.length-1)];
        pose.compose(at.set(x,up.float!==undefined?level+up.float:ground.height(x,y)+up,y),q.setFromAxisAngle(UP,yaw),new V(1,1,1));
        for(const {model,material} of parts){const key=material.uuid+Object.keys(model.geometry.attributes).sort();if(!lots.has(key))lots.set(key,{material,parts:[]});lots.get(key).parts.push({g:model.geometry,m:all.multiplyMatrices(pose,model.matrix).clone()});}
      }
      // One draw for each material, whoever's wall it is.
      for(const {material,parts} of lots.values()){
        const total=parts.reduce((s,{g})=>s+g.attributes.position.count,0),out=new THREE.BufferGeometry(),index=[];
        for(const [name,{itemSize}] of Object.entries(parts[0].g.attributes)){
          const to=new Float32Array(total*itemSize);let k=0;
          for(const {g,m} of parts){
            const from=g.attributes[name];turn.getNormalMatrix(m);
            for(let i=0;i<from.count;i++,k+=itemSize){
              if(name==='position')at.fromBufferAttribute(from,i).applyMatrix4(m).toArray(to,k);
              else if(name==='normal')n.fromBufferAttribute(from,i).applyMatrix3(turn).normalize().toArray(to,k);
              else for(let c=0;c<itemSize;c++)to[k+c]=from.getComponent(i,c);
            }
          }
          out.setAttribute(name,new THREE.BufferAttribute(to,itemSize));
        }
        let base=0;for(const {g} of parts){if(g.index)for(let i=0;i<g.index.count;i++)index.push(base+g.index.getX(i));else for(let i=0;i<g.attributes.position.count;i++)index.push(base+i);base+=g.attributes.position.count;}
        out.setIndex(index);made.push(out);
        const mesh=new THREE.Mesh(out,material);mesh.name='REBIRTH outskirts '+material.name;mesh.raycast=()=>{};mesh.matrixAutoUpdate=false;group.add(mesh);
      }
      const lit=lamps.map(([x,y,h])=>({at:new V(x,ground.height(x,y)+h,y),kind:1,power:1,near:[18,30]}));
      if(lit.length){far=createFarLights(lit,ground);group.add(far.mesh);this.flames=lit.map(({at})=>({at,size:.5,power:.40,far:true}));}
    },
    update(time,camera){far?.update(time,camera);},
    dispose(){for(const g of made)g.dispose();far?.dispose();},
  };
}
