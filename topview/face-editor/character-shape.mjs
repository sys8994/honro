import {THREE} from '../characters/world-api.mjs';
import {characterCatalog, inspection} from './catalog.mjs';
import {rigContacts} from './rig-contact.mjs';
import {sourceDeltas} from './shape.mjs';
import {garmentDelta,surfaceOrder} from './surface-order.mjs';

const vector = () => new THREE.Vector3();
const smooth = THREE.MathUtils.smoothstep;
const toWorld = ([x,y,z]) => new THREE.Vector3(x,z,-y);
const toSource = p => [p.x,-p.z,p.y];
const restMatrix = node => new THREE.Matrix4().fromArray(node.matrix);
const nodePoint = node => node?.point ?? [0,0,0];
const difference = (a,b) => a.map((v,i)=>v-b[i]);
const mix = (target, value, weight) => {
  for(let axis=0;axis<3;axis++)target[axis]+=value[axis]*weight;
};

export function partBasis(data, bytes, basisHash, seoloFace) {
  const owners = new Uint8Array(bytes);
  if (owners.length!==data.meshes.reduce((n,m)=>n+m.count,0) ||
      owners.some(index=>index>=data.parts.length)) throw new Error('제작 부품 매핑이 손상되었습니다.');
  const profile = characterCatalog(data, seoloFace);
  return {...data,...profile, nodeByName:profile.nodes, owners,basisHash,seoloFace,
    nodes:data.nodes.map(n=>({...n,point:profile.nodes[n.name]?.point}))};
}

// Additive offsets in rest-world space. Local animation translations and bind
// inverses receive the corresponding transforms. MotionPose still samples the
// existing tracks, clock, rotation keys and clip names.
export function restOffsets(basis, parameters, equipmentEnabled=true, order=null) {
  const parent = new Map();
  for(const [i,node] of basis.nodes.entries())
    for(const child of node.children??[])parent.set(child,i);
  const attachments = new Map();
  for(const [,equipment] of equipmentEnabled?basis.equipment:[])
    for(const name of equipment.markers)attachments.set(name,equipment);
  const skeleton = basis.nodes.map(()=>null);
  const foot = nodePoint(basis.nodes.find(n=>n.name==='foot_l'));
  const calf = nodePoint(basis.nodes.find(n=>n.name==='calf_l'));
  const thigh = nodePoint(basis.nodes.find(n=>n.name==='thigh_l'));
  const hip = nodePoint(basis.nodes.find(n=>n.name==='pelvis'));
  const neck = nodePoint(basis.nodes.find(n=>n.name==='neck_01'));
  const head = nodePoint(basis.nodes.find(n=>n.name==='head'));
  const displacement = (name,x,y,z,previous) => {
    const base=Math.max(0,z-foot[2]);
    const leg=Math.max(.15,thigh[2]-foot[2]);
    const legRatio= z<=thigh[2] ? base/leg : (1-smooth(z,thigh[2],head[2]));
    const dz=.049*parameters.stature*base+.043*parameters.legRatio*legRatio+
      .034*parameters.thighLength*Math.max(0,Math.min(1,(z-calf[2])/(thigh[2]-calf[2])))+
      .034*parameters.shinLength*Math.max(0,Math.min(1,base/(calf[2]-foot[2])))+
      .045*parameters.torsoLength*Math.max(0,Math.min(1,(z-hip[2])/(neck[2]-hip[2])))+
      .021*parameters.neckLength*Math.max(0,Math.min(1,(z-neck[2])/(head[2]-neck[2])));
    const arm = /^(?:clavicle|upperarm|lowerarm|hand)_([lr])$/.exec(name);
    if(!arm)return [previous[0],previous[1],dz];
    const side=arm[1],sign=side==='l'?1:-1;
    const at=n=>nodePoint(basis.nodes.find(node=>node.name===n+'_'+side));
    const dx= name.startsWith('clavicle') ? .008 : .028;
    const shift=[dx*sign*parameters.shoulderSpan,0,dz];
    if(/^(lowerarm|hand)_/.test(name))mix(shift,difference(at('lowerarm'),at('upperarm')),.105*parameters.upperArmLength);
    if(name.startsWith('hand'))mix(shift,difference(at('hand'),at('lowerarm')),.105*parameters.forearmLength);
    return shift;
  };
  const visit = i => {
    if(skeleton[i])return skeleton[i];
    const node=basis.nodes[i], parentId=parent.get(i);
    const inherited=parentId===undefined?[0,0,0]:visit(parentId);
    const point=nodePoint(node);
    let shift=inherited.slice();
    const structural=/^(?:pelvis|spine_\d+|neck_\d+|head|clavicle_[lr]|upperarm_[lr]|lowerarm_[lr]|hand_[lr]|thigh_[lr]|calf_[lr]|foot_[lr]|ball_[lr]|toe_[lr])$/.test(node.name??'');
    if(structural)shift=displacement(node.name,...point,inherited);
    const equipment=attachments.get(node.name);
    if(equipment) {
      // A socket's absolute equipment offset is sampled in the same space
      // as the edited surface. Subtract inherited offsets from its owner.
      let ancestor=parentId;
      while(ancestor!==undefined&&attachments.get(basis.nodes[ancestor].name)!==equipment)ancestor=parent.get(ancestor);
      if(ancestor!==undefined){
        const prior=basis.nodes[ancestor];
        mix(shift,equipment.calc(prior.point,parameters,prior.name),-1);
      }
      const values=node.name==='BellClapper'?parameters:{...parameters,bellClapper:0};
      mix(shift,equipment.calc(point,values,node.name),1);
    }
    if(node.name==='SeoloCharmSocket')
      mix(shift,garmentDelta(basis,{role:'ornament'},point,parameters),1);
    if(/^Dangi(?:Left|Right)$/.test(node.name??'')){
      const p=basis.parts.findIndex(part=>part.role==='ribbon');
      if(p>=0){
        const related=basis.controls.filter(c=>c.group==='hair'&&c.delta&&c.targets?.[p]&&parameters[c.id]);
        const ribbon=[0,0,0];
        for(const c of related)mix(ribbon,c.delta(point,basis.parts[p],basis,[1,1,1]),parameters[c.id]);
        if(order)order.tie(point,basis.parts[p],ribbon);
        mix(shift,ribbon,1);
      }
    }
    return skeleton[i]=shift;
  };
  for(const i of basis.nodes.keys())visit(i);
  const local=skeleton.map((world,i)=>{
    const pi=parent.get(i);
    const p=pi===undefined?[0,0,0]:skeleton[pi];
    const delta=toWorld(difference(world,p));
    if(pi!==undefined&&basis.nodes[pi].matrix){
      const inv=new THREE.Matrix3().setFromMatrix4(restMatrix(basis.nodes[pi])).invert();
      delta.applyMatrix3(inv);
    }
    return delta;
  });
  return {world:skeleton,local};
}

function tint(r,g,b,scale){
  // Rotate/mix an existing palette with its original lightness intact.
  const hue=scale*.5;
  const l=.2126*r+.7152*g+.0722*b;
  const warm=[r*1.25+.07*l,g*.93,b*.60];
  const cool=[r*.61,g*.99,b*1.30+.12*l];
  const target=hue<0?cool:warm, w=Math.abs(hue);
  return [r+(target[0]-r)*w,g+(target[1]-g)*w,b+(target[2]-b)*w].map(x=>Math.min(1,x));
}

export function changedControls(basis, parameters) {
  const active=basis.controls.filter(control=>parameters[control.id]!==0);
  if(basis.characterId==='damheo'&&active.some(c=>c.rig)){
    const rig=Object.fromEntries(active.filter(c=>c.rig).map(c=>[c.id,parameters[c.id]]));
    const equipment=basis.equipment.get('staff');
    active.push({weight:1,targets:basis.parts.map(p=>p.role==='staff'),
      delta:(xyz,part)=>equipment.surface(xyz,part,rig)});
  }
  return active;
}

export function prepareShape(basis,parameters){
  const active=changedControls(basis,parameters);
  const legacy=basis.seoloFace&&active.some(c=>c.legacy)?
    sourceDeltas(basis.seoloFace,{...parameters,eyeSpacing:0,outerLid:0,upperLid:0,lowerLid:0}):null;
  return {active,legacy,order:surfaceOrder(basis,active,parameters,legacy)};
}

export function changeVertex(basis, active, parameters, xyz, partId, rgb, result) {
  const part=basis.parts[partId];
  for(const c of active){
    if(!c.targets?.[partId])continue;
    if(c.delta)mix(result,c.delta(xyz,part,basis,rgb),c.weight??parameters[c.id]);
  }
  if(part.role==='face'&&active.some(c=>c.paint))basis.paint.edit(xyz,parameters,rgb);
  for(const c of active){
    if(!c.color||!c.targets[partId])continue;
    const w=c.mask?c.mask(xyz,part,rgb,parameters):c.id==='irisColor'?
      1-smooth(.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2],.20,.47):1;
    if (!w) continue;
    const strength=parameters[c.id]*w;
    if(c.tone==='Gray'){
      const target=strength<0?[.049,.039,.029]:[.88,.86,.80];
      const mix=Math.abs(strength)*(strength<0?.70:.87);
      for(let i=0;i<3;i++)rgb[i]+=(target[i]-rgb[i])*mix;
    }else if(c.tone==='Lightness'||c.tone==='Density'){
      const gain=2**(strength*(c.tone==='Density' ? -.52 : 1.35));
      for(let i=0;i<3;i++)rgb[i]=Math.min(1,rgb[i]*gain);
    }else rgb.splice(0,3,...tint(...rgb,strength));
  }
  return result;
}

const rigNode = (model,index) => [...model.parser.associations].find(([,a])=>a.nodes===index)?.[0];
const copyAttribute = (source,size) => {
  const output = new Float32Array(source.count*size), names=['getX','getY','getZ','getW'];
  for(let i=0;i<source.count;i++)for(let j=0;j<size;j++)output[i*size+j]=source[names[j]](i);
  return output;
};

export function characterEditor(model,basis) {
  const nodeIndex = new Map(basis.nodes.map((node,i)=>[node.name,i]));
  const objects=basis.nodes.map((_,i)=>rigNode(model,i));
  const meshes = basis.meshes.map(info=>{
    const mesh=model.scene.getObjectByName(info.name);
    const base=mesh?.geometry;
    if(!base||base.attributes.position.count!==info.count)throw new Error('출고 메시의 정점 수가 HCE 매핑과 다릅니다.');
    const center=new THREE.Matrix4().fromArray(info.transform);
    const inverse=new THREE.Matrix3().setFromMatrix4(center).invert();
    const positions=copyAttribute(base.attributes.position,3), normals=copyAttribute(base.attributes.normal,3);
    const color=base.attributes.color, colorSize=color?.itemSize??3;
    const colors=color?copyAttribute(color,colorSize):null;
    const coord=new Float32Array(info.count*3), p=vector();
    for(let i=0;i<info.count;i++)coord.set(toSource(p.fromArray(positions,3*i).applyMatrix4(center)),3*i);
    const joints=mesh.skeleton?.bones.map(b=>nodeIndex.get(b.name));
    const scratch=new THREE.BufferGeometry().setIndex(base.index)
      .setAttribute('position',new THREE.BufferAttribute(positions,3));
    scratch.computeVertexNormals();
    const neutral=scratch.attributes.normal.array.slice();
    return {info,mesh,base,positions,normals,colors,colorSize,coord,inverse,joints,scratch,neutral,bind:mesh.skeleton?.boneInverses.slice()};
  });

  function createBuffer() {
    return meshes.map(m=>{
      const geometry=new THREE.BufferGeometry().setIndex(m.base.index);
      for(const [name,attr] of Object.entries(m.base.attributes))geometry.setAttribute(name,attr);
      geometry.setAttribute('position',new THREE.BufferAttribute(m.positions.slice(),3).setUsage(THREE.DynamicDrawUsage));
      geometry.setAttribute('normal',new THREE.BufferAttribute(m.normals.slice(),3).setUsage(THREE.DynamicDrawUsage));
      if(m.colors)geometry.setAttribute('color',new THREE.BufferAttribute(m.colors.slice(),m.colorSize).setUsage(THREE.DynamicDrawUsage));
      return geometry;
    });
  }

  const baselineNormal=vector();
  const hiddenRole = (role,hidden)=>hidden.some(id=>inspection[id]?.includes(role));
  function evaluate(buffers, parameters, hidden=[]) {
    const {active,legacy,order}=prepareShape(basis,parameters);
    const offsets=active.length?restOffsets(basis,parameters,true,order):null;
    const hasAnatomy=active.some(c=>c.rig);
    const anatomy=hasAnatomy?restOffsets(basis,Object.fromEntries(basis.controls.map(c=>[c.id,c.rig?parameters[c.id]:0])),false):null;
    const contactKey=active.some(c=>c.rig||c.contact)&&JSON.stringify(
      basis.controls.filter(c=>c.rig||c.contact).map(c=>parameters[c.id]));
    const retarget=contactKey?{key:contactKey,offsets,grounded:hasAnatomy,parameters}:null;
    const rig=offsets?.world.some(p=>p.some(x=>Math.abs(x)>1e-10));
    const shift=vector();
    const edited=meshes.map((m,j)=>{
      if(!active.length&&!hidden.length)return {geometry:m.base};
      const output=buffers[j], pose=output.attributes.position, normal=output.attributes.normal;
      const color=output.attributes.color;
      const useColor=!!color&&active.some(c=>c.color||c.paint||['eyePaint','hairPaint','wrinkles'].includes(c.surface)||c.id==='glabellaTension');
      const useShape=rig||active.some(c=>c.delta||c.legacy||['eye','hair','cloth'].includes(c.surface));
      pose.array.set(m.positions);
      normal.array.set(m.normals);
      if(color)color.array.set(m.colors);
      const weights=m.base.attributes.skinWeight, joints=m.base.attributes.skinIndex;
      const fields = [0,0,0], xyz = [0,0,0], rgb = [1,1,1];
      const get=['getX','getY','getZ','getW'];
      let changedPositions=false, changedColors=false;
      if(useShape||useColor)for(let i=0;i<m.info.count;i++){
        const k=i*3, c=i*m.colorSize;
        for(let axis=0;axis<3;axis++){
          xyz[axis]=m.coord[k+axis];
          rgb[axis]=color?m.colors[c+axis]:1;
          fields[axis]=0;
        }
        changeVertex(basis,active,parameters,xyz,basis.owners[m.info.offset+i],rgb,fields);
        if(legacy&&m.info.name===basis.seoloFace.mesh){
          const p=basis.seoloFace.mapping[i]*3;
          if(p>=0){
            fields[0]+=legacy[p];fields[1]+=legacy[p+1];fields[2]+=legacy[p+2];
          }
        }
        if(order)order.edit(xyz,basis.parts[basis.owners[m.info.offset+i]],fields,rgb);
        if(anatomy&&weights)for(let k=0;k<4;k++){
          const influence=weights[get[k]](i);
          const ji=m.joints[joints[get[k]](i)];
          if(influence&&ji!==undefined)mix(fields,anatomy.world[ji],influence);
        }
        if(fields.some(x=>Math.abs(x)>1e-8)){
          shift.set(fields[0],fields[2],-fields[1]).applyMatrix3(m.inverse);
          pose.setXYZ(i,m.positions[k]+shift.x,m.positions[k+1]+shift.y,m.positions[k+2]+shift.z);
          changedPositions=true;
        }
        if(useColor&&(rgb[0]!==m.colors[c]||rgb[1]!==m.colors[c+1]||rgb[2]!==m.colors[c+2])){
          color.setXYZ(i,...rgb);
          changedColors=true;
        }
      }
      if(changedPositions){
        m.scratch.setAttribute('position',pose);
        m.scratch.computeVertexNormals();
        const n=m.scratch.attributes.normal.array;
        for(let i=0;i<n.length;i+=3){
          shift.set(n[i]-m.neutral[i],n[i+1]-m.neutral[i+1],n[i+2]-m.neutral[i+2]);
          if(shift.lengthSq()===0)continue;
          shift.add(baselineNormal.fromArray(m.normals,i)).normalize();
          normal.setXYZ(i/3,shift.x,shift.y,shift.z);
        }
      }
      const removed = i => {
        const part=basis.parts[basis.owners[m.info.offset+i]];
        return (parameters.hideOrnament===1&&part.role==='ornament') || hiddenRole(part.role,hidden);
      };
      let changedIndices=false;
      if(hidden.length||parameters.hideOrnament===1){
        const kept=m.base.index.array.filter((_,i,a)=>{
          const t=i-i%3;
          return Number(removed(a[t]))+Number(removed(a[t+1]))+Number(removed(a[t+2]))<2;
        });
        changedIndices=kept.length!==m.base.index.count;
        output.setIndex(changedIndices?new THREE.BufferAttribute(kept,1):m.base.index);
      }else output.setIndex(m.base.index);
      pose.needsUpdate=normal.needsUpdate=true;
      if(color)color.needsUpdate=true;
      return {geometry:output, changedPositions, changedColors, changedIndices};
    });
    const inverse = meshes.map(m=>m.bind?.map((bind,i)=>{
      if(!rig)return bind;
      const d=offsets.world[m.joints[i]]??[0,0,0];
      // The inverse bind already includes the mesh's quantized bind frame.
      // Apply the world displacement on that frame's input side.
      shift.set(-d[0],-d[2],d[1]).applyMatrix3(m.inverse);
      return bind.clone().multiply(new THREE.Matrix4().makeTranslation(shift.x,shift.y,shift.z));
    }));
    return {edited, offsets, anatomy, retarget, rig, inverse};
  }

  const contacts=rigContacts(model,basis,objects);
  function display(result, motion, clip, time) {
    if(result.retarget&&clip)contacts.curves(clip,result);
    motion.restore();
    for(const [i,object] of objects.entries()){
      const delta=result.offsets?.local[i];
      if(object&&delta)object.position.add(delta);
    }
    if(result.retarget&&clip)contacts.apply(clip,time,result);
    for(const [i,ref] of meshes.entries()){
      ref.mesh.geometry=result.edited[i].geometry;
      if(ref.mesh.skeleton)ref.mesh.skeleton.boneInverses=result.inverse[i];
    }
    model.scene.updateMatrixWorld(true);
  }

  return {createBuffer,evaluate,display,objects,meshes,contacts};
}
