import {THREE} from '../../../characters/world-api.mjs';

// What a rite was tied to gives way under the last blow: the foot stays in the
// ground, the rest folds over to where the pull is and comes to lie with its
// head on the floor. `body` is the standing one, so both halves wear its skins.
const PALE=[.60,.43,.23],DUSK=[.30,.17,.075];

function halve(geometry,level){
  const names=Object.keys(geometry.attributes),read=names.map(name=>geometry.attributes[name]);
  const index=geometry.index,count=index?index.count:read[0].count,sides=[names.map(()=>[]),names.map(()=>[])];
  const point=i=>read.map(a=>Array.from({length:a.itemSize},(_,c)=>a.getComponent(i,c)));
  const p=names.indexOf('position'),over=v=>v[p][1]-level(v[p][0],v[p][2]);
  const between=(a,b,t)=>a.map((row,n)=>row.map((x,c)=>x+(b[n][c]-x)*t));
  for(let i=0;i<count;i+=3){
    const tri=[0,1,2].map(k=>point(index?index.getX(i+k):i+k)),d=tri.map(over);
    for(const side of [0,1]){
      const keep=x=>side?x>=0:x<0,out=[];
      for(let k=0;k<3;k++){
        const n=(k+1)%3;
        if(keep(d[k]))out.push(tri[k]);
        if(keep(d[k])!==keep(d[n]))out.push(between(tri[k],tri[n],d[k]/(d[k]-d[n])));
      }
      for(let k=1;k+1<out.length;k++)for(const v of [out[0],out[k],out[k+1]])v.forEach((row,n)=>sides[side][n].push(...row));
    }
  }
  return sides.map(data=>{
    const g=new THREE.BufferGeometry();
    names.forEach((name,n)=>g.setAttribute(name,new THREE.Float32BufferAttribute(data[n],read[n].itemSize)));
    return g;
  });
}

// Long pale splinters standing in the break.
function teeth(radius,up,seed){
  const at=[],tint=[];
  for(let i=0;i<13;i++){
    const a=i*2.4+seed,r=radius*Math.sqrt((i+.5)/13)*.94,x=Math.cos(a)*r,z=Math.sin(a)*r,w=radius*.24,h=(.05+.13*Math.abs(Math.sin(i*3.7+seed)))*(up?1:-1)*(1-.45*r/radius);
    const foot=[0,1,2].map(k=>[x+Math.cos(a+k*2.094)*w,(up?-1:1)*.03,z+Math.sin(a+k*2.094)*w]),tip=[x*1.12+.012*Math.sin(i),h,z*1.12];
    for(let k=0;k<3;k++){at.push(...foot[k],...foot[(k+1)%3],...tip);tint.push(...DUSK,...DUSK,...PALE);}
    at.push(...foot[0],...foot[2],...foot[1]);tint.push(...DUSK,...DUSK,...DUSK);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(at,3));g.setAttribute('color',new THREE.Float32BufferAttribute(tint,3));g.computeVertexNormals();
  return g;
}

const CHIPS=18,FALL=.66;
export function createSnapped(body,{height,toward,length,radius=.10}){
  const root=new THREE.Group(),foot=new THREE.Group(),rest=new THREE.Group(),made=[];
  root.name='REBIRTH snapped';root.visible=false;root.add(foot,rest);
  const level=(x,z)=>height+.05*Math.sin(3*Math.atan2(z,x))+.024*Math.sin(7*Math.atan2(z,x)+1);
  body.traverse(o=>{
    if(!o.isMesh)return;
    halve(o.geometry,level).forEach((g,side)=>{
      if(!g.attributes.position.count){g.dispose();return;}
      if(side)g.translate(0,-height,0);
      const mesh=new THREE.Mesh(g,o.material);
      mesh.castShadow=o.castShadow;mesh.receiveShadow=true;mesh.raycast=()=>{};(side?rest:foot).add(mesh);made.push(g);
    });
  });
  rest.position.y=height;
  const wood=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.94,side:THREE.DoubleSide});wood.userData.rbDressed=true;
  for(const [group,up,seed] of [[foot,true,.4],[rest,false,2.1]]){
    const g=teeth(radius,up,seed),mesh=new THREE.Mesh(g,wood);
    if(up)mesh.position.y=height;
    mesh.castShadow=mesh.receiveShadow=true;mesh.raycast=()=>{};group.add(mesh);made.push(g);
  }
  // Chips fly off the break and are gone in a breath.
  const chip=new THREE.BufferGeometry(),flight=new Float32Array(CHIPS*18),hue=new Float32Array(CHIPS*18);
  for(let i=0;i<CHIPS*6;i++)hue.set(i%3?PALE:DUSK,i*3);
  chip.setAttribute('position',new THREE.BufferAttribute(flight,3).setUsage(THREE.DynamicDrawUsage));chip.setAttribute('color',new THREE.BufferAttribute(hue,3));
  chip.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(CHIPS*18).map((_,i)=>i%3===1?1:0),3));
  const chips=new THREE.Mesh(chip,wood);chips.frustumCulled=false;chips.raycast=()=>{};root.add(chips);made.push(chip);
  const axis=new THREE.Vector3(),head=new THREE.Vector3(),turn=new THREE.Quaternion();
  let spent=0;
  const down=Math.PI/2+Math.asin(Math.min(.95,height/length));
  function pose(t){
    const k=Math.min(1,t/FALL),after=Math.max(0,t-FALL);
    const angle=down*k**2.3-(t>FALL?.10*Math.exp(-after*6.5)*Math.abs(Math.sin(after*10)):0);
    rest.quaternion.setFromAxisAngle(axis,angle);
    const live=t<1.1;chips.visible=live;
    if(live)for(let i=0;i<CHIPS;i++){
      const a=i*2.4,v=1.2+1.6*Math.abs(Math.sin(i*5.1)),x=Math.cos(a)*v*t,z=Math.sin(a)*v*t,y=Math.max(.02,height+(1.4+1.7*Math.abs(Math.cos(i*3.3)))*t-4.9*t*t),s=(.012+.03*Math.abs(Math.sin(i*1.9)))*(1-t/1.1),q=t*(9+i);
      for(let j=0;j<6;j++){const b=q+(j%3)*2.1+(j>2?1:0);flight.set([x+Math.cos(b)*s*(j%3?1:2.6),y+Math.sin(b)*s,z+Math.sin(b*1.3)*s],(i*6+j)*3);}
    }
    chip.attributes.position.needsUpdate=true;
  }
  return {
    group:root,
    // Where the head of the fallen half has got to, against where it stood (world axes).
    drift(at=length){head.set(0,at,0).applyQuaternion(rest.quaternion);head.y-=at;return head.multiplyScalar(root.scale.y).applyQuaternion(root.quaternion);},
    // `whole`: it stands, so remember where; `sudden`: it was broken before we came.
    stand(object){root.position.copy(object.position);root.quaternion.copy(object.quaternion);root.scale.copy(object.scale);root.visible=false;spent=0;
      axis.set(toward[1],0,-toward[0]).normalize().applyQuaternion(turn.copy(root.quaternion).invert());rest.quaternion.identity();},
    fall(dt){if(!root.visible){root.visible=true;root.updateMatrixWorld(true);}spent=Math.min(9,spent+dt);pose(spent);},
    get spent(){return spent;},
    dispose(){root.removeFromParent();for(const g of made)g.dispose();wood.dispose();},
  };
}

// Follows the unit `id` of a battle: standing it is drawn with the actors, and
// the moment it is spent its two halves take over.
export function watchPost(kit,kind,id,{height,length,toward}){
  const body=kit?.unit(kind);
  if(!body)return null;
  const size=body.scale.x,halves=createSnapped(body,{height,length,toward});
  let known=null,alive=false;
  return {group:halves.group,drift:at=>halves.drift(at),get broken(){return halves.group.visible;},
    update(app,battle,dt){
      const unit=battle?.units?.find(u=>u.id===id),root=app?.scene?.actors3d?.entries.get(id)?.root;
      if(known!==unit){known=unit;alive=false;kit.fallen.delete(id);halves.group.visible=false;}
      if(!unit)return;
      if(unit.hp>0){alive=true;kit.fallen.delete(id);if(root){halves.stand(root);halves.group.scale.multiplyScalar(size);}return;}
      if(!kit.fallen.has(id)){
        if(!alive){if(!root)return;halves.stand(root);halves.group.scale.multiplyScalar(size);}
        kit.fallen.add(id);
        if(!alive){halves.fall(9);return;}
      }
      halves.fall(dt);
    },
    dispose(){kit.fallen.delete(id);halves.dispose();}};
}
