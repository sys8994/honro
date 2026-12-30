import {passiveVfxProfile} from './world3d-vfx-profile.mjs';
import {THREE} from '../characters/world-api.mjs';
import {arrowShaftLength,displayScale} from './world3d-vfx-scale.mjs';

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

// Distance back from the head (fraction of the shaft), release in seconds,
// retained forward speed (fraction), sideways and outward speed in m/s.
const drops=[
  {along:.46,delay:0,life:.44,carry:.128,across:-.81,out:1.85,radius:.036},
  {along:.66,delay:.07,life:.37,carry:.086,across:1.04,out:1.4,radius:.026},
  {along:.90,delay:.21,life:.31,carry:.009,across:0,out:0,radius:.032,nock:true},
];

// A fixed head and a free nock. Flex only the submitted shaft axis, never
// the contact, rest matrix, bone attachment or simulation.
function settle(row,matrix,ink,dt,reduced){
  const strike=row.strike,t=strike.age,{normal:n,material,wet}=strike;
  const duration=material==='wood'?.46:material==='dirt'?.29:.38;
  if(reduced||t>=(wet?.52:duration)){row.strike=null;return;}
  strike.age+=dt;
  const v=row.velocity,speed=Math.hypot(v.x,v.y,v.z),strength=Math.min(1,speed/24);
  const sx=n.y*v.z-n.z*v.y,sy=n.z*v.x-n.x*v.z,sz=n.x*v.y-n.y*v.x;
  const length=Math.hypot(sx,sy,sz)||1;
  const kick=.17*strength*Math.sin(t*36)*Math.max(0,1-t/duration)**2/length;
  const m=matrix.elements,scale=.7*displayScale[row.model];
  m[4]+=sx*kick*scale;m[5]+=sz*kick*scale;m[6]+=sy*kick*scale;
  if(!wet||!ink)return;

  // Two drops slip ahead along the face, the last hangs on the fletching
  // through the first rebound. HPX uses z for height.
  const into=Math.min(0,v.x*n.x+v.y*n.y+v.z*n.z);
  const shaft=.7*arrowShaftLength[row.model];
  for(const drop of drops){
    const age=Math.max(0,t-drop.delay);
    const fade=Math.min(1,(drop.life-age)*12);
    if(fade<=0)continue;
    const reach=drop.along*shaft,travel=age*drop.carry;
    const side=drop.across*strength*age/length-(drop.nock?reach*kick:0);
    const lift=drop.out*strength*age-into*travel;
    const x=row.xyz.x+v.x*(travel-reach/speed)+n.x*lift+sx*side;
    const y=row.xyz.y+v.y*(travel-reach/speed)+n.y*lift+sy*side;
    const z=row.xyz.z+v.z*(travel-reach/speed)+n.z*lift+sz*side-4.905*age*age;
    ink.bead(x,y,z,age,fade,drop.radius);
  }
}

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
    const strike=ev.shaftSurface?{...ev.shaftSurface,age:0}:null;
    this.rows.set(arrow.id,{...arrow,xyz,record:arrow,strike});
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

  update(e,actors,models,ink,growth=true,camera,dt=0,reduced=false){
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
      if(row.scenery&&e.combat3d?.collision?.removed(row.scenery)||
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
      if(row.strike)settle(row,matrix,ink,dt,reduced);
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
