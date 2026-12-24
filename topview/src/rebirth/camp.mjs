import {THREE} from '../../characters/world-api.mjs';
import {campfireShadow} from '../world3d-light.mjs';
import {createEmbers,createFlame,createPlume} from './fire.mjs';

// What a rest sets on the ground in the rebuilt fields: fire, book, signpost
// and the log one sits on. The inn's yard and the camps on the road share it.
export function createCamp(art,look){
  const sculpt=(key,parent)=>{
    const tiers=art.tiers(key);if(!tiers)return false;
    for(const {model,material} of tiers[0]){
      const mesh=new THREE.Mesh(model.geometry,material);mesh.castShadow=!/^RB_foliage/.test(material.name);mesh.receiveShadow=true;parent.add(mesh);
    }
    return true;
  };
  return {
    // Same contract as the original campfire(): returns its per-frame update.
    hearth(world,own,foot,scale=1){
      const hearth=new THREE.Group();
      hearth.position.set(foot.x,foot.z,foot.y);hearth.scale.setScalar(scale);world.add(hearth);
      if(!sculpt('campfire',hearth))return null;
      const light=new THREE.PointLight(0xff9448,24,9.5,2);
      light.position.y=.72;hearth.add(light);campfireShadow(light,own);
      const flame=createFlame(own),embers=createEmbers(own);
      // A thin blue thread from the fire, so the air of the yard has a height.
      const smoke=createPlume(own,look,{width:1.15,height:3.6,strength:.30,speed:.46,lean:.62});
      smoke.mesh.position.y=.55;
      flame.mesh.position.y=.10;hearth.add(flame.mesh,embers.mesh,smoke.mesh);
      return t=>{smoke.update(t);
        light.intensity=24+Math.sin(t*8)*1.6+Math.sin(t*11+.5)*1.4+Math.sin(t*2.3)*1.2;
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
