import {passiveVfxProfile} from './world3d-vfx-profile.mjs';
import {THREE} from '../characters/world-api.mjs';
import {displayScale} from './world3d-vfx-scale.mjs';

const limit=56, perTarget=4, rounds=2;
const up=new THREE.Vector3(0,1,0);
const paperNormal=new THREE.Vector3(0,0,1);
const straw=new THREE.Color(0xd4c2a0);
const rust=new THREE.Color(0xc68b79);
const paper=new THREE.Color(0xf5ede0);
const activePaper=new THREE.Color(0xe8be9a);
const vec=(p,out)=>out.set(p.x,p.z,p.y);
const xyz=v=>({x:v.x,y:v.z,z:v.y});
const coreName=/spine|chest|pelvis|torso|neck|head|body|rib|hip/i;

export class LodgedProjectiles{
  constructor(){
    this.rows=new Map();
    this.pose=new THREE.Object3D();
    this.world=new THREE.Matrix4();
    this.position=new THREE.Vector3();
    this.direction=new THREE.Vector3();
    this.boneAt=new THREE.Vector3();
    this.bounds=new THREE.Frustum();
    this.viewProjection=new THREE.Matrix4();
    this.nearest=new THREE.Vector3();
    this.vertex=new THREE.Vector3();
  }

  clear(){this.rows.clear();}

  add(ev,persistent=false){
    const {arrow=ev.attachment,xyz}=ev;
    if(!arrow||this.rows.has(arrow.id))return;
    if(persistent){
      this.rows.set(arrow.id,{...arrow,xyz,persistent,record:arrow});
      return;
    }
    if(arrow.target){
      const same=[...this.rows.values()].filter(r=>r.target===arrow.target&&!r.persistent);
      if(same.length>=perTarget)this.rows.delete(same[0].id);
    }
    if(this.rows.size>=limit){
      const first=[...this.rows.values()].find(row=>!row.persistent);
      if(first)this.rows.delete(first.id);
    }
    this.rows.set(arrow.id,{...arrow,xyz,record:arrow});
  }

  chooseAnchor(entry,contact,weightBone){
    const root=entry.root;
    root.updateWorldMatrix(true,true);
    entry.contactBones??=entry.meshes.flatMap(({part})=>part.skeleton?.bones??[])
      .filter((b,i,list)=>coreName.test(b.name)&&list.indexOf(b)===i).slice(0,18);
    let closest=weightBone??root, distance=.52*.52;
    for(const bone of entry.contactBones){
      const d=this.boneAt.setFromMatrixPosition(bone.matrixWorld).distanceToSquared(contact);
      if(d<distance){distance=d;closest=bone;}
    }
    return closest;
  }

  placeOnSkin(entry,contact){
    entry.root.updateWorldMatrix(true,true);
    const limit=Math.max(10,Math.floor(288/entry.meshes.length));
    let best=Infinity,bone;
    this.nearest.copy(contact);
    for(const {part} of entry.meshes){
      const vertices=part.geometry.getAttribute('position');
      const weights=part.geometry.getAttribute('skinWeight'), indices=part.geometry.getAttribute('skinIndex');
      if(!vertices||!part.visible)continue;
      const step=Math.max(1,Math.ceil(vertices.count/limit));
      for(let i=0;i<vertices.count;i+=step){
        part.getVertexPosition(i,this.vertex).applyMatrix4(part.matrixWorld);
        const d=this.vertex.distanceToSquared(contact);
        if(d>=best)continue;
        best=d;this.nearest.copy(this.vertex);bone=undefined;
        if(part.skeleton&&weights&&indices){
          let weight=.02;
          for(let j=0;j<4;j++){
            const candidate=part.skeleton.bones[indices.getComponent(i,j)];
            const amount=weights.getComponent(i,j);
            if(amount>weight&&candidate){bone=candidate;weight=amount;}
          }
        }
      }
    }
    contact.copy(this.nearest);
    return bone;
  }

  bind(row,entry){
    const {pose,position,direction}=this;
    const saved=row.record.presentation;
    // Old monster rigs reused several bone names but not their bind bases.
    // Reproject their cached local once from the stored HPX surface receipt.
    if(entry&&saved?.model===entry.kind&&saved.bindVersion===entry.bindVersion&&
        Array.isArray(saved.local)&&saved.local.length===16&&
        saved.local.every(Number.isFinite)){
      const anchor=saved.bone?entry.rig.getObjectByName(saved.bone):entry.root;
      if(anchor){
        row.entry=entry;row.anchor=anchor;
        row.local=new THREE.Matrix4().fromArray(saved.local);
        if(row.kind!=='charm'&&saved.arrowScale!==.7)row.local.scale(new THREE.Vector3(.7,.7,.7));
        return;
      }
    }
    vec(row.xyz,position);
    const charm=row.kind==='charm';
    vec(charm?row.normal:row.velocity,direction).normalize();
    let bone;
    if(charm&&entry&&row.anchorPoint){
      const yaw=entry.root.rotation.y;
      vec(row.anchorPoint,position).applyAxisAngle(up,yaw).add(entry.root.position);
      vec(row.localNormal,direction).applyAxisAngle(up,yaw).normalize();
      bone=this.placeOnSkin(entry,position);
    }else if(entry&&row.actorAt){
      // The actor may already have moved a simulation substep since this receipt.
      position.x+=entry.root.position.x-row.actorAt.x;
      position.y+=entry.root.position.y-row.actorAt.z;
      position.z+=entry.root.position.z-row.actorAt.y;
      bone=this.placeOnSkin(entry,position);
    }
    pose.position.copy(position).addScaledVector(direction,charm?.003:row.target?.048:.018);
    pose.quaternion.setFromUnitVectors(charm?paperNormal:up,direction);
    if(charm)pose.scale.set(1,1,.12);
    else pose.scale.setScalar(.7*(displayScale[row.model]??displayScale.arrow));
    pose.updateMatrix();
    row.local=pose.matrix.clone();
    if(entry){
      row.anchor=this.chooseAnchor(entry,pose.position,bone);
      row.entry=entry;
      row.local.premultiply(this.world.copy(row.anchor.matrixWorld).invert());
      // This is a visual bone-local attachment cache. It never participates in
      // damage or contact, and preserves the same surface through Continue.
      row.record.presentation={model:entry.kind,...(entry.bindVersion?{bindVersion:entry.bindVersion}:{}),arrowScale:.7,bone:row.anchor===entry.root?null:row.anchor.name,
        local:row.local.toArray()};
    }
  }

  update(e,actors,models,ink,growth=true,camera){
    let count=0,wounds=0;
    const marked=new Set();
    const traps=new Set((e.b.occultTraps??[]).map(t=>t.id));
    if(camera)this.bounds.setFromProjectionMatrix(this.viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    for(const ev of e.b.lodgedTerrain??[])this.add(ev,true);
    if(e.usesWorldPhysics)for(const u of e.b.units){
      if(u.hpx?.removed||!u.hpx?.lodged?.length)continue;
      for(const ev of u.hpx.lodged){
        const attachment=ev.attachment??ev.arrow;
        if(u.dead&&this.rows.has(attachment.id))this.rows.get(attachment.id).persistent=true;
        else if(!this.rows.has(attachment.id))this.add(ev,u.dead||attachment.kind==='charm');
      }
    }
    for(const [id,row] of this.rows){
      const unit=row.target?e.unit(row.target):null,entry=unit&&actors.get(unit.id);
      if(row.scenery&&e.combat3d?.scenery?.broken.has(row.scenery)||
          !row.persistent&&(e.b.round>row.round+rounds||!e.unit(row.owner))||
          row.target&&(!unit||unit.hpx?.removed||!row.persistent&&(unit.dead||unit.hp<=0)||unit.eaterCapturedBy||row.unit&&row.unit!==unit)||
          row.terrain&&!e.b.terrain.some(t=>t.id===row.terrain&&!t.broken)){
        this.rows.delete(id);continue;
      }
      if(unit&&!entry)continue;
      if(unit)row.unit=unit;
      if(entry&&row.entry&&row.entry!==entry){
        row.entry=null;row.anchor=null;row.local=null;
      }
      if(entry&&!entry.root.visible)continue;
      if(!entry&&row.kind==='charm'&&camera&&!this.bounds.containsPoint(vec(row.xyz,this.position)))continue;
      if(!row.local)this.bind(row,entry);
      const model=row.kind==='charm'?models.charm:models[row.model]??models.arrow;
      if(!model)continue;
      const matrix=this.world.copy(row.local);
      if(row.entry&&row.anchor){
        row.anchor.updateWorldMatrix(true,false);
        matrix.premultiply(row.anchor.matrixWorld);
      }
      const active=unit?.salheun?.[row.owner]?.entries.find(q=>q.turn===row.markTurn&&q.damage>0);
      model.add(matrix,row.kind==='charm'?(traps.has(row.trapId)?activePaper:paper):active?rust:straw);
      row.renderAt=xyz(this.position.setFromMatrixPosition(matrix));
      if(active){
        const d=xyz(this.direction.set(0,-1,0).transformDirection(matrix));
        ink.wound(row.renderAt,d,Math.min(1,(unit.salheunFlash??0)/.22),passiveVfxProfile('AP05',active.visualRank,growth)??undefined);
        marked.add(unit.id);
        wounds++;
      }
      count++;
    }
    // Old saves and evicted decorative arrows still show an existing wound.
    for(const unit of e.b.units){
      if(!unit.salheun||marked.has(unit.id)||unit.dead||unit.hp<=0||unit.eaterCapturedBy)continue;
      const rank=Math.max(0,...Object.values(unit.salheun).flatMap(h=>h.entries.filter(q=>q.damage>0).map(q=>q.visualRank??1)));
      if(!rank)continue;
      const entry=actors.get(unit.id);
      if(!entry?.root.visible)continue;
      const q=e.aimWorld(unit),d={x:Math.sin(entry.root.rotation.y),y:Math.cos(entry.root.rotation.y),z:0};
      ink.wound({x:q.x+d.x*.19,y:q.y+d.y*.19,z:q.z+.035},d,Math.min(1,(unit.salheunFlash??0)/.22),passiveVfxProfile('AP05',rank,growth)??undefined);
      wounds++;
    }
    return {lodged:count,wounds};
  }
}
