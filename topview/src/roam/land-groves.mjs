import {THREE as T} from '../../characters/world-api.mjs';
import {grassMaterial,grassPatch} from '../rebirth/grass.mjs';
import {dressMaterial} from '../rebirth/props.mjs';
import {objects,rites,height,road,noise,random,smooth} from './land.mjs';
import {normalAt} from './land-surface.mjs';

const up=new T.Vector3(0,1,0),normal=new T.Vector3(),q=new T.Quaternion(),tilt=new T.Quaternion();
const position=new T.Vector3(),scale=new T.Vector3();
function planting(x,y,z,yaw,size,lean){
  q.setFromAxisAngle(up,yaw);
  if(lean){
    normalAt(x,z,normal);
    tilt.setFromUnitVectors(up,normal.lerp(up,1-lean).normalize());
    q.premultiply(tilt);
  }
  return new T.Matrix4().compose(position.set(x,y,z),q,scale.setScalar(size));
}

// One instance stream per primitive at each distance, shared across all
// sectors. Stable rows do not need to be uploaded on a frame with no changes.
function colorPrefix(){this.count=this.userData.colorCount;}
function allCasters(){this.count=this.userData.totalCount;}
const white=new T.Color(0xffffff),burnt=new T.Color(.21,.16,.12);
function append(tier,place){
  const i=tier.count++;
  if(tier.shown[i]===place)return;
  tier.shown[i]=place;tier.dirty=true;
  for(const m of tier.meshes){
    m.setMatrixAt(i,place);
    if(place.charred||m.instanceColor)m.setColorAt(i,place.charred?burnt:white);
  }
}
function stream(scene,name,levels,capacity,shadow){
  const tiers=levels.map((parts,i)=>{
    const meshes=parts.map(({geometry,material})=>{
      const mesh=new T.InstancedMesh(geometry,dressMaterial(material),capacity);
      mesh.name=name;mesh.matrixAutoUpdate=false;mesh.frustumCulled=false;
      mesh.receiveShadow=true;mesh.castShadow=shadow&&i<2;
      if(mesh.castShadow){
        // Three r179 submits shadows independently. Keep the complete count
        // outside the colour draw, including when the prefix is empty.
        mesh.onBeforeRender=colorPrefix;
        mesh.onAfterRender=allCasters;
      }
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.renderOrder=material.alphaTest?2:0;
      scene.add(mesh);return mesh;
    });
    return {meshes,shown:[],count:0,dirty:false,tail:shadow&&i<2?new Array(capacity):null,hidden:0};
  });
  return {
    add(place,n,visible=true){
      const tier=tiers[Math.min(n,tiers.length-1)];
      if(visible)append(tier,place);
      else if(tier.tail)tier.tail[tier.hidden++]=place;
    },
    flush(){
      for(const tier of tiers){
        const colorCount=tier.count;
        for(let i=0;i<tier.hidden;i++)append(tier,tier.tail[i]);
        tier.hidden=0;
        for(const m of tier.meshes){
          m.visible=tier.count!==0;m.count=tier.count;
          if(m.castShadow){m.userData.colorCount=colorCount;m.userData.totalCount=tier.count;}
          if(tier.dirty){
            m.instanceMatrix.clearUpdateRanges();m.instanceMatrix.addUpdateRange(0,tier.count*16);
            m.instanceMatrix.needsUpdate=true;
            if(m.instanceColor)m.instanceColor.needsUpdate=true;
          }
        }
        tier.count=0;tier.dirty=false;
      }
    },
  };
}

function patch(i,j,library){
  const rnd=k=>random(i,j,k),x=(i+rnd(33))*.82,z=(j+rnd(37))*.82,y=height(x,z);
  if(y<-.13||(z<-68&&z>-84&&Math.abs(x-138)<6))return;
  if(rites.some(o=>(x-o.x)**2+(z-o.z)**2<2.35**2))return;
  const r=road(x,z),shallow=y<.44;
  if(r<1.14&&rnd(1)<.88)return;
  const slope=normalAt(x,z,normal).y;
  if(slope<.67)return;
  const drift=noise(x*.12,z*.12,18),p=rnd(90);
  let kind,size=.72+rnd(16)*.52;
  if(y>36&&rnd(6)<.43)kind='pebbles_v1';
  else if(shallow||z>186&&y<1.2&&r>3){
    if(p<.52)kind='eulalia_v1';
    else if(p<.65)kind='pebbles_v1';
  }else if(r<1.4){
    if(p<.25)kind='pebbles_v1';
  }else if(p<.045&&drift>.48)kind=rnd(21)<.4?'fern_v1':'shrub_v1';
  else if(p<.16&&drift>.34)kind=rnd(22)<.45?'grassclump_v1':'grassclump_v2';
  else if(p<.61+drift*.4)kind=drift>.66?'tall':drift>.42?'meadow':'turf';
  if(!kind)return;
  const heavy=kind.includes('_v'),dist=heavy?31:22;
  size*=smooth(1,2.5,r)*.52+.48;
  return {x,y,z,dist,heavy,batch:library.get(kind),place:planting(x,y-.012,z,rnd(128)*6.28,size,.92)};
}

// Small cover uses a ring around the eye; its distribution only depends
// on the ground and the cell, so the same ferns return on the way back.
function understory(scene,models){
  const library=new Map(),grass=grassMaterial(22);
  for(const kind of ['turf','meadow','tall']){
    const parts=[0,1].map(l=>[{geometry:grassPatch(kind,l,1),material:grass}]);
    library.set(kind,stream(scene,kind,parts,4500,false));
  }
  for(const kind of ['eulalia_v1','fern_v1','grassclump_v1','grassclump_v2','shrub_v1','pebbles_v1'])
    library.set(kind,stream(scene,kind,models.get(kind),4500,false));
  const cells=new Map(),width=8;
  let lastA,lastB;
  function move(a,b){
    for(const [id,c] of cells)if(Math.abs(c.a-a)>5||Math.abs(c.b-b)>5)cells.delete(id);
    for(let i=a-5;i<=a+5;i++)for(let j=b-5;j<=b+5;j++){
      const id=i*1024+j;
      if(cells.has(id))continue;
      const rows=[];
      for(let u=0;u<width;u++)for(let v=0;v<width;v++){
        const spot=patch(i*width+u,j*width+v,library);
        if(spot)rows.push(spot);
      }
      cells.set(id,{a:i,b:j,rows});
    }
    lastA=a;lastB=b;
  }
  const spot=new T.Sphere();
  return (eye,frustum)=>{
    const a=Math.floor(eye.x/(width*.82)),b=Math.floor(eye.z/(width*.82));
    if(a!==lastA||b!==lastB)move(a,b);
    for(const c of cells.values())for(const row of c.rows){
      const sq=(row.x-eye.x)**2+(row.z-eye.z)**2+(row.y-eye.y)**2;
      if(sq>row.dist**2)continue;
      spot.center.set(row.x,row.y+.42,row.z);spot.radius=row.heavy?1.45:.82;
      if(frustum&&!frustum.intersectsSphere(spot))continue;
      row.batch.add(row.place,(sq<36?0:sq<170?1:2));
    }
    for(const stream of library.values())stream.flush();
  };
}

export function groves(scene,models,placements){
  const leaves=understory(scene,models),stands=new Map();
  for(const {x,y,z,kind,size,yaw,id} of objects){
    if(!/^(pine_v|maple_v|boulder)/.test(kind))continue;
    if(!stands.has(kind))stands.set(kind,[]);
    const rock=kind.startsWith('boulder'),r=(rock?1.45:4.7)*size;
    const bounds=new T.Sphere(new T.Vector3(x,y+(rock?.5:2.8)*size,z),r);
    const place=planting(x,y,z,yaw,size,rock?.8:.12);
    const row={bounds,place,size:size*(rock?.51:1)};
    stands.get(kind).push(row);
    placements.set(id,{size:{y:(rock?1.3:5.09)*size},tiers:[[]],
      transform(delta,hidden,charred){
        row.hidden=hidden;
        row.place=delta?new T.Matrix4().multiplyMatrices(delta,place):charred?place.clone():place;
        row.place.charred=charred;
      }});

  }
  const all=[];
  for(const [kind,rows] of stands){
    const levels=models.get(kind);
    const envelope=new T.Box3();
    for(const parts of levels)for(const {geometry} of parts){
      if(!geometry.boundingBox)geometry.computeBoundingBox();
      envelope.union(geometry.boundingBox);
    }
    all.push({rows,envelope,batch:stream(scene,kind,levels,rows.length,true)});
  }
  const view=new T.Matrix4(),frustum=new T.Frustum(),box=new T.Box3();
  return (eye,camera,reach)=>{
    if(camera){
      camera.updateMatrixWorld();
      view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
      frustum.setFromProjectionMatrix(view);
    }
    for(const {rows,batch,envelope} of all){
      for(const {bounds,place,size,hidden} of rows){
        if(hidden)continue;
        const dist=eye.distanceToSquared(bounds.center);
        // Preserve the existing shadow radius. Near the camera test the
        // transformed asset bounds with extra room for peak wind sway.
        if(dist>reach*reach||camera&&dist>18**2&&!frustum.intersectsSphere(bounds))continue;
        const visible=!camera||dist>18**2||frustum.intersectsBox(box.copy(envelope).applyMatrix4(place).expandByScalar(.25));
        const d=dist/(size*size);
        batch.add(place,d<9**2?0:d<19**2?1:d<49**2?2:3,visible);
      }
      batch.flush();
    }
    leaves(eye,camera?frustum:null);
  };
}
