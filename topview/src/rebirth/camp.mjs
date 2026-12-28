import {THREE} from '../../characters/world-api.mjs';
import {campfireShadow} from '../world3d-light.mjs';
import {createEmbers,createFlame,createPlume} from './fire.mjs';

// Sheets of the timber texture to a metre.
const grain=1/1.07;

// What a rest sets on the ground in the rebuilt fields: fire, book, signpost
// and the log one sits on. The inn's yard and the camps on the road share it.
// `lettered`: the board's words name the mountain pass, so only the camps on it show them.
export function createCamp(art,look,{lettered=true}={}){
  // The painted face turned back to plain wood, its grain running along the board.
  function bare(geometry){
    const plain=geometry.clone(),at=geometry.attributes.position,uv=new Float32Array(at.count*2);
    for(let i=0;i<at.count;i++){uv[i*2]=.392+(at.getY(i)-.85)*grain;uv[i*2+1]=.46+at.getX(i)*grain;}
    plain.setAttribute('uv',new THREE.BufferAttribute(uv,2));
    return plain;
  }
  const sculpt=(key,parent)=>{
    const tiers=art.tiers(key);if(!tiers)return false;
    const wood=key==='signpost'&&!lettered?tiers[0].find(row=>row.material.name==='RB_wood_old')?.material:null;
    for(const {model,material:own} of tiers[0]){
      const blank=wood&&own.name==='RB_metal_brass',material=blank?wood:own;
      const mesh=new THREE.Mesh(blank?bare(model.geometry):model.geometry,material);mesh.castShadow=!/^RB_foliage/.test(material.name);mesh.receiveShadow=true;parent.add(mesh);
    }
    return true;
  };
  return {
    // Same contract as the original campfire(): returns its per-frame update.
    // `pot`: something stands over it, and the fire is kept low.
    hearth(world,own,foot,scale=1,{pot=false}={}){
      const hearth=new THREE.Group();
      hearth.position.set(foot.x,foot.z,foot.y);hearth.scale.setScalar(scale);world.add(hearth);
      if(!sculpt('campfire',hearth))return null;
      const light=new THREE.PointLight(pot?0xffb878:0xff9448,24,9.5,2);
      const strength=pot?8.5:24;light.position.y=pot?.50:.72;hearth.add(light);campfireShadow(light,own);
      const flame=createFlame(own,pot?{width:.70,height:.50}:{}),embers=createEmbers(own);
      // A thin blue thread from the fire, so the air of the yard has a height.
      const smoke=createPlume(own,look,{width:1.15,height:3.6,strength:.30,speed:.46,lean:.62});
      smoke.mesh.position.y=.55;
      flame.mesh.position.y=.10;hearth.add(flame.mesh,embers.mesh,smoke.mesh);
      return t=>{smoke.update(t);
        light.intensity=strength*(1+Math.sin(t*8)*.067+Math.sin(t*11+.5)*.058+Math.sin(t*2.3)*.05);
        flame.update(t);embers.update(t);
      };
    },
    marker(world,role){
      const key=role==='journal'?'journal':role==='departure'?'signpost':null;
      if(!key||!art.tiers(key))return null;
      const root=new THREE.Group();world.add(root);sculpt(key,root);
      return root;
    },
    log:()=>art.tiers('cut_log')?.[0].map(({model,material})=>({geometry:model.geometry,material,matrixWorld:model.matrixWorld}))??null,
  };
}
