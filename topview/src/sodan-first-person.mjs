import {applyShadowPolicy} from './world3d-shadow.mjs';
// Sodan's first-person lens (SODAN-TOOL-1). Her robe has wide hanging
// sleeves skinned to the upper and lower arm; kept whole in front of the lens
// they covered a quarter of the screen beside each hand. In the lens only a
// cuff stays: sleeve vertices further than `cuff` metres (bind pose) from the
// wrist are dropped, so the hand, the wrist edge of the sleeve and whatever
// the hand carries remain. Shadows, picking and every other view keep the
// full robe (focusArms only feeds the lens draw range). A cuff radius of 0
// drops the whole sleeve; SodanLensSleeves below dresses the forearm.
const cuff=0;
const sleeveBone=/^(upperarm|lowerarm)_[lr]$/;

export function sodanSleeveKeep(part,kept){
  const skin=part.geometry.getAttribute('skinIndex'),weight=part.geometry.getAttribute('skinWeight');
  const position=part.geometry.getAttribute('position');
  const bones=part.skeleton.bones;
  const sleeve=bones.map(({name})=>sleeveBone.test(name));
  const wrists=['hand_l','hand_r'].map(name=>{
    const index=bones.findIndex(bone=>bone.name===name);
    if(index<0)return null;
    const e=part.skeleton.boneInverses[index].clone().invert().elements;
    return [e[12],e[13],e[14]];
  }).filter(Boolean);
  if(!wrists.length)return;
  const limit=(globalThis.HonroSodanCuff??cuff)**2;
  for(let i=0;i<kept.length;i++){
    if(!kept[i])continue;
    let share=0;
    for(let j=0;j<4;j++)if(sleeve[skin.getComponent(i,j)])share+=weight.getComponent(i,j);
    if(share<.5)continue;
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
    kept[i]=limit>0&&wrists.some(([wx,wy,wz])=>(x-wx)**2+(y-wy)**2+(z-wz)**2<limit)?1:0;
  }
}

// With the hanging sleeve gone from the lens, a narrow sleeve of the robe's
// dusk-lilac silk runs from just over the wrist back to the elbow along the
// real forearm, darkening and fading toward the lens like an arm entering
// from the screen edge, so the hand does not end in the robe's raw wrist
// edge and no sleeve fills a corner. Lens only: hidden in every other view
// and never casts shadow.
export class SodanLensSleeves{
  constructor(THREE,group){
    this.THREE=THREE;
    const geometry=new THREE.CylinderGeometry(.026,.034,1,12,40,true);
    geometry.translate(0,.5,0);
    const position=geometry.getAttribute('position'),colors=new Float32Array(position.count*4);
    for(let i=0;i<position.count;i++){
      const t=position.getY(i),fold=.9+.1*Math.sin(Math.atan2(position.getZ(i),position.getX(i))*3+t*5);
      const shade=(1-.55*t)*fold;
      // A plain faded ivory edging at the cuff, the robe's one ornament.
      const edge=THREE.MathUtils.smoothstep(t,.0,.02)*(1-THREE.MathUtils.smoothstep(t,.05,.08));
      colors.set([shade*(1+.42*edge),shade*(1+.36*edge),shade*(1+.22*edge),1-THREE.MathUtils.smoothstep(t,.45,1)],i*4);
    }
    geometry.setAttribute('color',new THREE.BufferAttribute(colors,4));
    const material=new THREE.MeshStandardMaterial({color:'#8a7f93',roughness:.95,metalness:0,vertexColors:true,
      transparent:true,depthWrite:false,side:THREE.DoubleSide});
    this.arms=['l','r'].map(side=>{
      const mesh=new THREE.Mesh(geometry,material);
      applyShadowPolicy(mesh,'none');mesh.visible=false;mesh.name=`SodanLensSleeve_${side}`;
      mesh.renderOrder=30;
      group.add(mesh);
      return {side,mesh};
    });
    this.geometry=geometry;this.material=material;
    this.a=new THREE.Vector3();this.b=new THREE.Vector3();this.up=new THREE.Vector3(0,1,0);this.dir=new THREE.Vector3();
  }
  update(entry,show){
    for(const {side,mesh} of this.arms){
      const hand=show&&entry.rig.getObjectByName(`hand_${side}`),elbow=show&&entry.rig.getObjectByName(`lowerarm_${side}`);
      mesh.visible=!!(hand&&elbow);
      if(!mesh.visible)continue;
      const scale=entry.root.scale.y;
      hand.getWorldPosition(this.a);elbow.getWorldPosition(this.b);
      const dir=this.dir.copy(this.b).sub(this.a),length=dir.length();
      dir.divideScalar(length||1);
      // from just short of the wrist joint to the elbow, leaving the red
      // thread bracelet (signature-arms.mjs) on the wrist in view
      mesh.position.copy(this.a).addScaledVector(dir,.004*scale);
      mesh.quaternion.setFromUnitVectors(this.up,dir);
      mesh.scale.set(scale,length-.004*scale,scale);
    }
  }
  dispose(){for(const {mesh} of this.arms)mesh.removeFromParent();this.geometry.dispose();this.material.dispose();}
}
