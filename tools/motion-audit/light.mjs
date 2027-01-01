// Independent release check for the shared light humanoid hierarchy. Read
// the actual inverse binds and skinned vertices. No authoring curves or IK.
import {THREE} from '../../topview/characters/world-api.mjs';
import {MotionPose} from '../../topview/src/motion-pose.mjs';
import {loadActor,manifest} from './clips.mjs';
import {deathGroundOffset} from '../../topview/src/actor-geometry.mjs';
import {displayRate} from './detect.mjs';

const V=(...a)=>new THREE.Vector3(...a),Q=()=>new THREE.Quaternion(),deg=180/Math.PI;
export const lightKinds=Object.keys(manifest).filter(k=>manifest[k].npc||manifest[k].lightHumanoid);
const point=node=>node.getWorldPosition(V());
const direction=(a,b)=>b.clone().sub(a).normalize();
const sides=['L','R'];
const length=(p,a,b)=>a.distanceToSquared(b)<1e-10?p.distanceTo(a):p.distanceTo(new THREE.Line3(a,b).closestPointToPoint(p,true,V()));
const xyz=(attribute,i)=>V().fromBufferAttribute(attribute,i);

// Only this hierarchy is registered. Extra prop bones are allowed. Fail
// closed on a different layout instead of silently skipping a missing limb.
export function lightProbe(model,kind){
  // A tailored villager is several skinned meshes on one skeleton order.
  const rig=model.scene,meshes=rig.getObjectsByProperty('isSkinnedMesh',true),mesh=meshes[0];
  const {bones,boneInverses}=mesh.skeleton;
  const nodes=Object.fromEntries(bones.map(b=>[b.name,b]));
  const bind={},previous=new Map();
  for(const [i,b] of bones.entries()){
    const world=boneInverses[i].clone().invert();
    bind[b.name]={p:V().setFromMatrixPosition(world),q:Q().setFromRotationMatrix(world)};
  }
  const p=n=>bind[n].p;
  if(!nodes.hips||nodes.hips.parent.isBone)throw Error('Missing light rig root');
  for(const [name,parent] of [['core','hips'],['head','core'],...sides.flatMap(s=>[
    ['arm'+s,'core'],['fore'+s,'arm'+s],['hand'+s,'fore'+s],
    ['thigh'+s,'hips'],['shin'+s,'thigh'+s],['boot'+s,'shin'+s]])]){
    if(nodes[name]?.parent!==nodes[parent]||!nodes[name])throw Error('Light rig hierarchy: '+name);
  }
  const up=direction(p('hips'),p('armL').clone().lerp(p('armR'),.5)),across=direction(p('thighR'),p('thighL'));
  const front=across.clone().cross(up).normalize(),unit=p('thighL').distanceTo(p('bootL'))/.8;
  const axis={};
  for(const [name,b] of Object.entries(bind)){
    const child=nodes[name].children.find(n=>n.isBone&&n.name!=='grip');
    const along=child?direction(b.p,p(child.name)):name==='head'?up:direction(p(nodes[name].parent.name),b.p);
    axis[name]=along.clone().applyQuaternion(b.q.clone().invert());
  }
  // Skin seams, support pads and prop points come from mesh weights.
  const regions={},seams=[],selected=new Set();
  for(const mesh of meshes){
  const {position,skinWeight,skinIndex}=mesh.geometry.attributes,index=mesh.geometry.index;
  const vertices=Array.from({length:position.count},(_,i)=>{
    let max=0;
    for(let j=1;j<4;j++)if(skinWeight.getComponent(i,j)>skinWeight.getComponent(i,max))max=j;
    const part=bones[skinIndex.getComponent(i,max)].name;
    const v={i,mesh,part,bind:xyz(position,i).applyMatrix4(mesh.bindMatrix),now:V()};
    (regions[part]??=[]).push(v);
    if(/^(boot|grip|hand)/.test(part))selected.add(v);
    return v;
  });
  // Separate cloth gives between the thighs and under a raised arm; only the body itself has seams to keep.
  if(meshes.length>1&&!/skin/.test(mesh.material.name))continue;
  for(let i=0;i<index.count;i+=3)for(let j=0;j<3;j++){
    const a=vertices[index.getX(i+j)],b=vertices[index.getX(i+(j+1)%3)];
    const rest=a.bind.distanceTo(b.bind);
    // The drawn cord changes length by design; check its grip separately.
    if(a.part!=='draw'&&b.part!=='draw'&&a.part!==b.part&&rest>.018*unit){
      selected.add(a);selected.add(b);seams.push({a,b,rest});
    }
  }
  }
  const anchor=nodes.grip&&regions.grip.reduce((a,b)=>
    a.bind.distanceTo(p('grip'))<b.bind.distanceTo(p('grip'))?a:b);
  const stance={};
  return function check({clip,phase=0,frame=0,skin=true,reset=false,stride,transition=false}){
    rig.updateMatrixWorld(true);
    if(reset){previous.clear();for(const s of sides)delete stance[s];}
    const errors=[];
    const limit=(part,metric,v,lo,hi)=>{
      if(!Number.isFinite(v)||v<lo||v>hi)errors.push({clip,frame,part,metric,value:+v.toFixed(3)});
    };
    for(const bone of bones){
      const k=bone.name,parent=bone.parent.name;
      const q=bone.quaternion;
      if(previous.has(k))limit(k,'step°',q.angleTo(previous.get(k))*deg,0,k==='grip'?42:30);
      previous.set(k,q.clone());
      limit(k,'scale',bone.scale.distanceTo(V(1,1,1)),0,.015);
      if(k==='draw'){
        limit(k,'travel m',bone.position.length()/unit,.08,.59);
        continue;
      }
      if(k==='hips'){
        if(clip!=='Death')limit(k,'pelvis lean°',up.angleTo(up.clone().applyQuaternion(q))*deg,0,52);
        continue;
      }
      const expected=p(k).distanceTo(p(parent));
      limit(k,'length drift mm',Math.abs(bone.position.length()-expected)*1000/unit,0,3);
      if(k==='grip')continue;
      // Delta in the bone's own bind basis. Swing-twist decomposition about
      // the anatomical segment, including terminal bones with no child.
      const delta=bind[k].q.clone().invert().multiply(bind[parent].q).multiply(q).normalize();
      if(delta.w<0)delta.set(-delta.x,-delta.y,-delta.z,-delta.w);
      const twist=2*deg*Math.atan2(V(delta.x,delta.y,delta.z).dot(axis[k]),delta.w);
      const key=k.replace(/[LR]$/,'');
      const max={arm:99,fore:78,hand:82,thigh:62,shin:27,boot:40,core:56,head:76}[key];
      if(max)limit(k,'twist°',twist,-max,max);
      const dir=axis[k].clone().applyQuaternion(delta);
      const cap={core:63,head:68,arm:167,hand:76,thigh:127,boot:68}[key];
      if(cap)limit(k,'swing°',axis[k].angleTo(dir)*deg,0,cap);
      if(key==='shin'||key==='fore'){
        const long=axis[k].clone().applyQuaternion(bind[k].q);
        const hinge=long.clone().cross(front).normalize();
        if(key==='shin')hinge.negate();
        const moved=dir.applyQuaternion(bind[k].q);
        const flex=Math.atan2(long.clone().cross(moved).dot(hinge),long.dot(moved))*deg;
        limit(k,'flex°',flex,-5,key==='shin'?155:154);
        limit(k,'hinge deviation',Math.abs(moved.dot(hinge)),0,.27);
      }
    }
    if(!skin)return errors;
    for(const v of selected)v.mesh.getVertexPosition(v.i,v.now).applyMatrix4(v.mesh.matrixWorld);
    let stretch=0,collapse=1;
    for(const {a,b,rest} of seams){
      const d=a.now.distanceTo(b.now);
      stretch=Math.max(stretch,(d-rest)/unit);collapse=Math.min(collapse,d/rest);
    }
    limit('skin','seam stretch mm',stretch*1000,0,84);
    limit('skin','seam ratio',collapse,.1,1);
    if(anchor){
      const socket=point(nodes.grip);
      limit('grip','palm gap mm',socket.distanceTo(point(nodes.handL))*1000/unit,54,96);
      limit('grip','mesh gap mm',socket.distanceTo(anchor.now)*1000/unit,0,34);
    }
    const hip=point(nodes.hips),neck=point(nodes.head),chest=hip.clone().lerp(neck,.71);
    const waist=hip.clone().lerp(neck,.21);
    if(regions.grip){
      const inside=regions.grip.filter(v=>length(v.now,waist,chest)<.09*unit);
      limit('grip','inside trunk',inside.length/regions.grip.length,0,.08);
    }
    const feet=[],ground=[];
    for(const s of sides){
      const foot=point(nodes['boot'+s]);
      const h=Math.min(...regions['boot'+s].map(v=>v.now.y))/unit;
      feet.push(foot);ground.push(h);
      const hand=point(nodes['hand'+s]);
      const elbow=point(nodes['fore'+s]);
      limit('fore'+s,'elbow to trunk mm',length(elbow,waist,chest)*1000/unit,99,Infinity);
      limit('fore'+s,'forearm to trunk mm',length(elbow.lerp(hand,.5),waist,chest)*1000/unit,84,Infinity);
      let deep=0;
      for(const v of regions['hand'+s])if(length(v.now,waist,chest)<.085*unit)deep++;
      limit('hand'+s,'inside torso',deep/regions['hand'+s].length,0,.16);
      limit('hand'+s,'wrist to trunk mm',length(hand,waist,chest)*1000/unit,92,Infinity);
      if(!transition&&clip==='Walk'){
        const t=(phase+(s==='L'?0:.5))%1;
        if(t<.5){
          const support=foot.clone().addScaledVector(front,stride*t);
          if(!stance[s])stance[s]=support;
          limit('boot'+s,'slide mm',support.distanceTo(stance[s])*1000/unit,0,10);
        }else delete stance[s];
      }
    }
    if(nodes.draw&&clip==='Prepare'&&phase===1){
      const palm=nodes.handR.localToWorld(V(.016,-.08,.018).multiplyScalar(unit));
      limit('handR','draw contact mm',palm.distanceTo(point(nodes.draw))*1000/unit,0,38);
    }
    if(clip==='Death'){
      const floor=new THREE.Box3().setFromObject(rig,true).min.y/unit+deathGroundOffset({tvCteActorModel:kind},phase,11);
      // As the game lays the body down: nobody hangs over the ground. How much of whom may press into it: fallen.test.mjs.
      limit('body','fall floor mm',floor*1000,kind==='taerok'?-320:-300, // the tails of his cape
        transition?65:23);
    }else{
      // Straw soles are 5 mm thicker than the boots the clips were planted with.
      limit('boot','floor mm',Math.min(...ground)*1000,transition?-43:meshes.length>1?-15:-10,transition?55:14);
      // A gross balance guard, not a full centre-of-mass or fabric solver.
      const mass=hip.lerp(chest,.42).setY(0);
      const support=feet.filter((_,i)=>ground[i]<.023).map(f=>f.setY(0));
      if(support.length)limit('body','support m',length(mass,support[0],support.at(-1))/unit,0,
        clip==='Walk'||transition?.43:.285);
    }
    return errors;
  };
}

export async function auditLight(kind){
  const model=await loadActor(kind),probe=lightProbe(model,kind),pose=new MotionPose(model.scene,true);
  const clips=model.clips,problems=new Map();
  let frames=0,time=0;
  function run(name,transition=false,start=0,end=1){
    const clip=clips.get(name);
    if(!clip||!(clip.duration>0))throw Error(kind+' missing or empty clip '+name);
    const count=Math.ceil(Math.abs(end-start)*clip.duration*displayRate);
    for(let frame=0;frame<=count;frame++){
      const phase=start+(end-start)*frame/count;
      const reset=!transition&&frame===0;
      pose.composeBase(clip,phase,time,{loop:name==='Idle'||name==='Walk',transition:['Hurt','Death'].includes(name)?.08:.13,reset});
      time+=1/displayRate;frames++;
      for(const err of probe({clip:name,frame,phase,reset,transition,skin:frame%4===0||frame===count||transition&&frame<9,
        stride:manifest[kind].strideM})){
        const key=[transition,name,err.part,err.metric].join('/');
        if(!problems.has(key))problems.set(key,{kind,transition,...err});
      }
    }
  }
  for(const name of Object.keys(manifest[kind].clips))if(!clips.has(name))throw Error(kind+' missing '+name);
  for(const name of clips.keys()){
    run(name);
    if(name==='Walk'||name==='Idle')run(name,true,0,.16);
  }
  if(clips.has('Prepare')){
    run('Prepare',false,0,.82);run('Prepare',true,.82,0);
  }
  if(clips.has('Wail')){
    run('Prepare',false,.58,1);run('Wail',true);run('Recover',true);
    // The support link may start directly, without a projectile warning.
    run('Idle',false,.9,1);run('Wail',true);run('Recover',true);
  }
  run('Idle',false,.76,1);
  for(const name of ['Idle','Walk','Prepare','Attack','Recover','Prepare','Idle','Aid','Hurt','Death']){
    if(clips.has(name))run(name,true,0,name==='Idle'?.14:name==='Walk'?.67:1);
  }
  return {kind,clips:clips.size,frames,failures:[...problems.values()]};
}

if(import.meta.url==='file://'+process.argv[1]){
  const args=process.argv.slice(2);
  for(const kind of args.length?args:lightKinds){
    const result=await auditLight(kind);
    console.log(kind,result.clips,result.frames,result.failures.length);
    for(const f of result.failures)console.log(' ',f.transition?'mix':'raw',f.clip,f.frame,f.part,f.metric,f.value);
    if(result.failures.length)process.exitCode=1;
  }
}
