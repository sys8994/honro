import {applyShadowPolicy} from './world3d-shadow.mjs';
import {buildWorldCollision} from './world3d-collision.mjs';

const mix=(a,b,t)=>a+(b-a)*t;
const length=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
const stoneCrests=[0xd5dee1,0xc7d4d4,0xc0c6bf,0xc5d0d1];
const stoneRoots=[0x898d79,0x929688,0x9b9c88,0xa1a18b];

function connectorFrame(link,packet,map){
  const [a,b,c,d]=link.sides.flat().map(([x,z])=>[
    x*packet.metersPerCell/map.tileWidth,z*packet.metersPerCell/map.tileHeight,
  ]);
  const point=(u,v)=>[
    mix(mix(a[0],b[0],u),mix(c[0],d[0],u),v),
    mix(mix(a[1],b[1],u),mix(c[1],d[1],u),v),
  ];
  return {point, width:(length(a,b)+length(c,d))*.5, run:length(point(.5,0),point(.5,1))};
}

function reliefMesh(THREE,material,uv){
  const positions=[], colors=[], uvs=[];
  const tint=new THREE.Color();
  function triangle(a,b,c,shades){
    for(const [i,p] of [a,b,c].entries()){
      positions.push(p[0],p[1],p[2]);
      colors.push(...tint.setHex(shades[i]).toArray());
      uvs.push(...uv(p));
    }
  }
  function mesh(name){
    if(!positions.length)return null;
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
    geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    geometry.computeVertexNormals();
    const result=new THREE.Mesh(geometry,material);
    result.name=name;
    applyShadowPolicy(result,'receiver');
    // Terrain trims are never included in picking, aiming or unit occlusion.
    result.raycast=()=>{};
    return result;
  }
  return {triangle,mesh};
}

function supportFor(link,packet){
  const surfaces=packet.collision.surfaces.filter(s=>s.id===link.id&&s.landable&&s.kind===link.kind);
  if(!surfaces.length)return null;
  const support=buildWorldCollision({bounds:packet.bounds,collision:{...packet.collision,surfaces}}).support;
  return (x,z)=>support(x,z)?.z;
}

function drape(frame,support){
  return ([u,v],above=0)=>{
    const [x,z]=frame.point(u,v), y=support(x,z);
    return Number.isFinite(y)?[x,y+above,z,u,v]:null;
  };
}

function facetedPlate(mesh,point,border,crest,lift,[crestA,crestB,foot],buriedRim=false){
  const low=border.map(p=>point(p,-.014));
  const rim=border.map((p,i)=>point(p,buriedRim?.003:lift*(.16+.26*((i+1)%3)/2)));
  const top=point(crest,lift);
  if(!top||low.some(p=>!p)||rim.some(p=>!p))return;
  const [a,b]=rim;
  const clockwise=(b[0]-a[0])*(top[2]-a[2])-(b[2]-a[2])*(top[0]-a[0])<0;
  if(!clockwise){low.reverse();rim.reverse();}
  for(let i=0;i<rim.length;i++){
    const j=(i+1)%rim.length, accent=i%3===1?crestB:crestA;
    mesh.triangle(top,rim[i],rim[j],buriedRim?[crestA,foot,foot]:[crestA,accent,crestB]);
    mesh.triangle(rim[i],low[i],low[j],[accent,foot,foot]);
    mesh.triangle(rim[i],low[j],rim[j],[accent,foot,crestB]);
  }
}

function shoulderPlates(mesh,point,frame,buried){
  // Unlike banks. The inner tips taper into the tread of the existing cut.
  const cap=Math.min(.42/frame.width,.32);
  const shelves=buried?[[[.15,.37,.81]],[[.59,.81,.86]]]:
    [[[.10,.49,1],[.56,.78,.44]],[[.23,.39,.57],[.46,.89,.91]]];
  shelves.forEach((shelf,side)=>shelf.forEach(([lo,hi,size],i)=>{
    const inner=cap*size;
    const rim=(u,v)=>[side?1-u:u,mix(lo,hi,v)];
    const outer=buried?.045:0;
    const ring=[rim(outer+.012,0),rim(inner*.49,.11),rim(inner*.71,.23),rim(inner,.47),
      rim(inner*.82,.70),rim(inner*.27,.84),rim(outer+.009,1),rim(outer*.70+.005,.56)];
    const shade=buried?[0xcac2a6,0xbcba9f,0xa6a184]:
      [stoneCrests[(i+side+2)%4],stoneCrests[(i+side+1)%4],stoneRoots[i]];
    facetedPlate(mesh,point,ring,rim(inner*.40,.51),(buried?.046:.078)*size,shade,buried);
  }));
}

function shoulderFaces(THREE,mesh,link,packet,frame,support){
  const points=packet.collision.surfaces.find(s=>s.id===link.id&&s.kind==='cliff')?.points;
  if(!points)return;
  const broadFaces=[];
  for(let i=0;i<points.length;i+=9){
    const face=[i,i+3,i+6].map(k=>new THREE.Vector3(points[k],points[k+2],points[k+1]));
    const [a,b,c]=face;
    const normal=b.clone().sub(a).cross(c.clone().sub(a));
    const height=Math.max(a.y,b.y,c.y)-Math.min(a.y,b.y,c.y);
    const area=normal.length()*.5;
    if(height>.36&&area>.345)broadFaces.push({face,normal,area});
  }
  for(const {face:[a,b,c],normal} of broadFaces.sort((a,b)=>b.area-a.area).slice(0,3)){
    const center=a.clone().add(b).add(c).multiplyScalar(1/3);
    const floor=support(center.x,center.z);
    if(!Number.isFinite(floor))continue;
    const [x,z]=frame.point(.5,.5);
    // Select the visible side of the existing wall relative to the cut.
    const towardPath=normal.x*(x-center.x)+normal.z*(z-center.z)>0;
    const flip=towardPath!==(center.y>floor);
    normal.normalize().multiplyScalar(flip?-1:1);
    const onFace=(u,v,h)=>a.clone().lerp(b,u).addScaledVector(c.clone().sub(a),v)
      .addScaledVector(normal,h).toArray();
    const rim=[[.095,.16],[.34,.12],[.63,.24],[.39,.48],[.12,.57]].map(([u,v])=>onFace(u,v,.007));
    const crest=onFace(.30,.36,.027);
    if(flip)rim.reverse();
    rim.forEach((p,i)=>mesh.triangle(crest,p,rim[(i+1)%rim.length],[0x85877a,0x6c736b,0x878b7b]));
  }
}

function bedrockSheets(mesh,point,frame){
  // One exposed rock tongue with three broad fracture planes.
  const shapes=[
    [[.12,.18],[.29,.101],[.53,.13],[.67,.18],[.80,.326],[.54,.303],[.40,.354],[.17,.346]],
    [[.18,.355],[.40,.364],[.56,.314],[.81,.336],[.89,.49],[.76,.585],[.58,.629],[.28,.595],[.18,.46]],
    [[.28,.605],[.58,.639],[.76,.595],[.91,.705],[.84,.838],[.52,.902],[.37,.842],[.20,.738]],
  ];
  const lift=Math.min(.038,frame.width*.015);
  shapes.forEach((ring,i)=>{
    const crest=[ring.reduce((a,p)=>a+p[0],0)/ring.length,ring.reduce((a,p)=>a+p[1],0)/ring.length];
    facetedPlate(mesh,point,ring,crest,lift,[stoneCrests[i],stoneCrests[i+1],stoneRoots[i]]);
  });
}

function stairPlates(mesh,point,steps){
  for(let i=0;i<steps;i++){
    const split=.49+.17*Math.sin(i*1.9);
    // A complete slab or a pair of fractured stones within the same tread.
    const edges=i%3===1?[[.06,.94]]:[[.063+.053*Math.sin(i*2.3),split-.013],[split+.011,.953-.037*Math.cos(i*1.8)]];
    edges.forEach(([left,right],j)=>{
      const cap=(u,v)=>[mix(left,right,u),(i+v)/steps];
      const skew=.095*Math.sin(i*1.7+j*2.2);
      const setBack=(i===0||i===steps-1)?.12:0;
      const ring=[cap(.008,.22+setBack),cap(.17+skew,.13+setBack),cap(.76,.09+setBack),
        cap(.985,.24-skew),cap(.92,.78+skew),cap(.68,.91),cap(.072,.86-skew)];
      const color=(i+j)%4;
      facetedPlate(mesh,point,ring,cap(.48,.46),.029+.009*Math.sin(i*2.41),
        [stoneCrests[color],stoneCrests[(color+1)%4],stoneRoots[color]]);
    });
  }
}

function sleepers(mesh,point,frame){
  const profiles=[[.17,.16,.84],[.36,.07,.77],[.60,.20,.94],[.78,.17,.74]];
  // Low, water-worn ties are sunk into the slope.
  profiles.forEach(([v,left,right],i)=>{
    const span=Math.min(.17/frame.run,.038);
    const tie=(u,w)=>[mix(left,right,u),v+span*(w-.5+u*Math.sin(i*1.9)*.52)];
    const ring=[tie(.04,0),tie(.86,.034),tie(.99,.23),tie(.95,.83),tie(.78,.88),tie(.17,1),tie(.015,.71)];
    facetedPlate(mesh,point,ring,tie(.53,.56),.045+[.001,.007,-.008,.009][i],
      [0xbab1a0,0xa39a89,0x645e50]);
  });
}

function sourceMaps(terrain){
  const tex=terrain.textures;
  return {map:tex.get('cc0-granite-color')??null,normalMap:tex.get('cc0-granite-normal')??null,
    roughnessMap:tex.get('cc0-granite-rough')??null};
}

/** Apply A01 art to existing authored connector surfaces, in render metres. */
export function addAct1Connectors({THREE,scene,map,packet,terrain,styles={},woodMap=null}){
  const group=new THREE.Group();
  group.name='ART-A1 · connector surfaces';
  scene.add(group);
  const stone=new THREE.MeshStandardMaterial({color:0xe6ecee,roughness:.87,vertexColors:true});
  stone.normalScale.setScalar(.48);
  const wood=new THREE.MeshStandardMaterial({color:woodMap?0xeee4d4:0x6e5741,map:woodMap,roughness:.92,vertexColors:true});
  const ready=Promise.resolve(terrain.ready).then(()=>{
    stone.setValues(sourceMaps(terrain));
    stone.needsUpdate=true;
  });
  const parts=[];
  for(const link of packet.connectors){
    const style=styles[link.id]??(link.kind==='stairs'?'stone-stair':'off');
    if(style==='off')continue;
    if(link.kind==='stairs'?style!=='stone-stair':!['natural','bedrock','timber'].includes(style)){
      throw Error('Incompatible A01 connector finish: '+link.id+' / '+style);
    }
    const frame=connectorFrame(link,packet,map);
    const ground=supportFor(link,packet);
    if(!ground||frame.width<=0||frame.run<=0)continue;
    const point=drape(frame,ground);
    const rock=reliefMesh(THREE,stone,([x,y,z])=>[x*.72+y*.16,z*.72-y*.21]);
    if(style==='stone-stair')stairPlates(rock,point,link.steps);
    else if(style==='bedrock')bedrockSheets(rock,point,frame);
    else shoulderPlates(rock,point,frame,style==='natural');
    if(link.kind==='ramp')shoulderFaces(THREE,rock,link,packet,frame,ground);
    const rockMesh=rock.mesh(link.id+' · '+style+' granite');
    if(rockMesh)group.add(rockMesh);
    let timberMesh;
    if(style==='timber'){
      // Lower-left cell in the structures.glb bridge plank atlas.
      const timber=reliefMesh(THREE,wood,([,,,u,v])=>[.015+.30*u,.772+.195*(v*4%1)]);
      sleepers(timber,point,frame);
      timberMesh=timber.mesh(link.id+' · embedded sleepers');
      if(timberMesh)group.add(timberMesh);
    }
    const triangles=[rockMesh,timberMesh].reduce((n,mesh)=>n+(mesh?.geometry.attributes.position.count??0)/3,0);
    if(triangles)parts.push({id:link.id,style,width:frame.width,length:frame.run,triangles});
  }
  return {group,parts,ready,dispose(){
    group.removeFromParent();
    for(const mesh of group.children)mesh.geometry.dispose();
    stone.dispose();
    wood.dispose();
  }};
}
