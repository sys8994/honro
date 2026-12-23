import {THREE} from '../../characters/world-api.mjs';
import {invalidateStaticShadows} from '../world3d-shadow.mjs';
import {campfireShadow} from '../world3d-light.mjs';
import {createEmbers,createFlame,createPlume} from './fire.mjs';
import {dressMaterial} from './props.mjs';
import {createMoths,lampFlame} from './m1/inn-life.mjs';

// The inn was rebuilt as one place in map space. These placements still own
// collision, seats and story anchors; the new set is what the eye sees.
export const innPlacements=new Set(['rest-01-main','rest-01-annex','rest-01-platform','rest-01-platform-a','rest-01-wood','rest-01-basket',
  'valley-cargo-basket-0','rest-01-seat-log','rest-01-jug','rest-01-sack','rest-01-crate','rest-01-wall-west','rest-01-wall-front','rest-01-wall-side',
  'rest-01-lantern-main-a','rest-01-lantern-main-b','rest-01-lantern-annex']);

export function createTavern(library,art,look){
  if(!library)return null;
  const group=new THREE.Group(),owned=[],own=r=>{owned.push(r);return r;},moving=[];
  group.name='REBIRTH inn';
  const sockets=new Map();
  library.scene.updateMatrixWorld(true);
  library.scene.traverse(o=>{if(/^socket_/.test(o.name))sockets.set(o.name,o.getWorldPosition(new THREE.Vector3()));});
  // Beyond the road the carved copies step aside for light ones.
  const distant=[];
  for(const [key,levels] of library)for(const [tier,parts] of levels.slice(0,2).entries())for(const {geometry,material} of parts??[]){
    dressMaterial(material);
    if(material.name==='Warm hanji paper'){
      material.emissive??=new THREE.Color();material.emissive.setRGB(1,.50,.19);material.emissiveMap??=material.map;material.emissiveIntensity=2.1;
    }
    const mesh=new THREE.Mesh(geometry,material),soft=/^RB_foliage/.test(material.name);
    mesh.name=`REBIRTH ${key}${/thatch/i.test(material.name)?' roof':''}`;
    mesh.receiveShadow=true;mesh.castShadow=!soft&&!/ember/.test(key);mesh.raycast=()=>{};mesh.matrixAutoUpdate=false;
    if(levels[1]){
      geometry.computeBoundingBox();
      distant.push([mesh,tier,geometry.boundingBox.getCenter(new THREE.Vector3())]);mesh.visible=!tier;
    }
    group.add(mesh);
  }
  const lamps=[1,2,3].map(i=>sockets.get('socket_lamp_'+i)).filter(Boolean);
  const lantern=art.tiers('eave_lantern');
  if(lantern)for(const [i,at] of lamps.entries()){
    const swing=new THREE.Group();
    // Sockets mark the flame; the cord hangs from .23 m above it.
    swing.position.copy(at);swing.position.y+=.23;swing.rotation.y=-.69+i*.4;
    for(const {model,material} of lantern[0]){
      const paper=material.name==='Warm hanji paper',own_=paper?own(material.clone()):material;
      if(paper){
        own_.emissive.setRGB(1,.47,.16);own_.emissiveMap??=own_.map;own_.emissiveIntensity=6.2;
        moving.push(t=>{own_.emissiveIntensity=6.2*lampFlame(t,i);});
      }
      const mesh=new THREE.Mesh(model.geometry,own_);mesh.receiveShadow=true;mesh.raycast=()=>{};swing.add(mesh);
    }
    group.add(swing);
    moving.push(t=>{swing.rotation.z=.028*Math.sin(t*1.5+i*.91);swing.rotation.x=.018*Math.sin(t*1.9+i*1.7);});
  }
  // The lamp by the seats is the one in every shot of the talk.
  if(lamps.length){const moths=createMoths(own,lamps.at(-1));group.add(moths.mesh);moving.push(moths.update);}
  for(const [name,options] of [['socket_smoke',{width:1.5,height:5.2,strength:.55,speed:.42,lean:.75}],['socket_steam',{width:.55,height:.95,strength:.42,speed:.75,lean:.25}]]){
    const at=sockets.get(name);if(!at)continue;
    const plume=createPlume(own,look,options);plume.mesh.position.copy(at);group.add(plume.mesh);moving.push(plume.update);
  }
  const sculpt=(key,parent)=>{
    const tiers=art.tiers(key);if(!tiers)return false;
    for(const {model,material} of tiers[0]){
      const mesh=new THREE.Mesh(model.geometry,material);mesh.castShadow=!/^RB_foliage/.test(material.name);mesh.receiveShadow=true;parent.add(mesh);
    }
    return true;
  };
  return {
    group,lamps,has:key=>library.has(key),
    // The rest view lends its lamp lights here, in the order of `lamps`.
    lights:[],
    update(t,eye){
      for(const step of moving)step(t);
      for(const [i,light] of this.lights.entries())light.intensity=(light.userData.flame??=light.intensity)*lampFlame(t,i);
      let changed=false;
      for(const [mesh,tier,at] of distant){
        const visible=(at.distanceToSquared(eye)>21*21)===!!tier;
        if(mesh.castShadow&&mesh.visible!==visible)changed=true;
        mesh.visible=visible;
      }
      if(changed&&group.parent)invalidateStaticShadows(group.parent);
    },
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
    dispose(){for(const r of owned)r.dispose();},
  };
}
