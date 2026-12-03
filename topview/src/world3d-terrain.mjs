import {THREE, toCreasedNormals} from '../characters/world-api.mjs';

import {worldCoordinates} from './world3d-coordinates.mjs';
import {buildWorldCollision} from './world3d-collision.mjs';
import {GROUND_MATERIALS} from './cte/map.mjs';
import {cteTerrainFinish} from './cte/terrain-finish.mjs';
import {terrainMaterials, terrainUV} from './world3d-materials.mjs';
import {sculptCliff} from './world3d-surface-art.mjs';
import {dressConnector,dressRampLanding,isConnectorSurface} from './world3d-connector-art.mjs';

const heights = new Set(['grass','path','pathEdge','dirt','rock','stairs','ramp','bridgeSupport','cteDeck','cteGround','cteSteep']);
const screenBlockers = new Set(['cliff','riser','bank']);
const quadCorners=[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]];

function addFallImpacts(impacts,group,meshes,time){
  if(!impacts.length)return;
  const foamPosition=[],foamUV=[],foamStrength=[];
  const strength=drop=>Math.min(1,.36+Math.sqrt(drop)*.28);
  const sprayCounts=impacts.map(({width,drop})=>Math.ceil(width*9*strength(drop)));
  const sprayRate=Math.min(1,360/sprayCounts.reduce((sum,count)=>sum+count,0));
  const sprayPosition=[],sprayUV=[],sprayDrift=[],sprayShape=[];
  let sprayTotal=0;
  for(const [index,{x,y,z,width,drop,flow}] of impacts.entries()){
    const direction=Math.hypot(...flow)||1,dx=flow[0]/direction,dy=flow[1]/direction;
    const reach=Math.min(1.2,.26+drop*.21);
    const amount=strength(drop);
    for(const [u,v] of quadCorners){
      const across=u*(width*.54+Math.min(.22,reach*.29)),along=(.52+v*.6)*reach;
      foamPosition.push(x+dx*along-dy*across,z+.018,y+dy*along+dx*across);
      foamUV.push(u,v);
      foamStrength.push(amount);
    }
    const count=Math.floor(sprayTotal+sprayCounts[index]*sprayRate)-Math.floor(sprayTotal);
    sprayTotal+=sprayCounts[index]*sprayRate;
    for(let i=0;i<count;i++){
      const phase=(i*.754877666+index*.569840296)%1;
      const offset=(((i+.5)/count)-.5)*width;
      const push=(.46+phase*.61)*reach,lateral=(phase-.5)*reach;
      const apex=Math.min(.82,.14+Math.sqrt(drop)*.19)*(.52+phase*.48);
      for(const [u,v] of quadCorners){
        sprayPosition.push(x-dy*offset,z+.045,y+dx*offset);
        sprayUV.push(u,v);
        sprayDrift.push(dx*push-dy*lateral,dy*push+dx*lateral);
        sprayShape.push(phase,.93+phase*.85,apex,.027+phase*.044);
      }
    }
  }
  const settings={transparent:true,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true,uniforms:{time}};
  const foamGeometry = new THREE.BufferGeometry();
  foamGeometry.setAttribute('position',new THREE.Float32BufferAttribute(foamPosition,3));
  foamGeometry.setAttribute('uv',new THREE.Float32BufferAttribute(foamUV,2));
  foamGeometry.setAttribute('strength',new THREE.Float32BufferAttribute(foamStrength,1));
  const foam=new THREE.Mesh(foamGeometry,new THREE.ShaderMaterial({
    ...settings,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,
    vertexShader:`attribute float strength;
      varying vec2 contactUv, worldXZ;
      varying float intensity;
      void main(){
        contactUv=uv;
        worldXZ=position.xz;
        intensity=strength;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec2 contactUv, worldXZ;
      varying float intensity;
      uniform float time;
      void main(){
        vec2 p=contactUv;
        float edge=(1.-smoothstep(.55,1.,abs(p.x)))*(1.-smoothstep(.59,1.,abs(p.y)));
        float ripplePhase=p.y*16.-time*5.7+sin(worldXZ.x*7.+worldXZ.y*9.)*1.79;
        float ripples=sin(ripplePhase)*.68+sin(ripplePhase*.71+worldXZ.x*7.3-worldXZ.y*8.1)*.32;
        float speck=sin(worldXZ.x*22.3+time*2.3)*sin(worldXZ.y*25.7-time*1.7);
        float white=smoothstep(-.17,.86,ripples*.67+speck*.51);
        gl_FragColor=vec4(mix(vec3(.26,.43,.44),vec3(.70,.81,.77),white),
          (white*.74+.08)*edge*intensity);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
  foam.name='자동 폭포 착수 거품';
  group.add(foam);meshes.push(foam);
  if(!sprayPosition.length)return;
  const sprayGeometry=new THREE.BufferGeometry();
  sprayGeometry.setAttribute('position',new THREE.Float32BufferAttribute(sprayPosition,3));
  sprayGeometry.setAttribute('uv',new THREE.Float32BufferAttribute(sprayUV,2));
  sprayGeometry.setAttribute('drift',new THREE.Float32BufferAttribute(sprayDrift,2));
  sprayGeometry.setAttribute('shape',new THREE.Float32BufferAttribute(sprayShape,4));
  const spray=new THREE.Mesh(sprayGeometry,new THREE.ShaderMaterial({
    ...settings,
    vertexShader:`attribute vec2 drift;
      attribute vec4 shape;
      uniform float time;
      varying vec2 spriteUV;
      varying float fade;
      void main(){
        float age=fract(shape.x+time*shape.y);
        vec3 at=position+vec3(drift.x*age,4.*shape.z*age*(1.-age),drift.y*age);
        vec4 eye=modelViewMatrix*vec4(at,1.);
        eye.xy+=uv*shape.w*(.65+age*.9)*vec2(.83,1.25);
        gl_Position=projectionMatrix*eye;
        spriteUV=uv;
        fade=(1.-age)*smoothstep(0.,.13,age);
      }`,
    fragmentShader:`varying vec2 spriteUV;
      varying float fade;
      void main(){
        float edge=1.-smoothstep(.19,1.,dot(spriteUV,spriteUV));
        gl_FragColor=vec4(.72,.83,.79,edge*fade*.62);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
  // The animation expands beyond the fixed source positions.
  sprayGeometry.computeBoundingSphere();
  sprayGeometry.boundingSphere.radius+=2.3;
  spray.name='자동 폭포 물보라';
  group.add(spray);meshes.push(spray);
}

function addAutoFalls(falls,group,meshes,time){
  const positions=[],uv=[],impacts=[];
  for(const fall of falls){
    if(!fall.curtain?.length)continue;
    if(fall.uv?.length!==fall.curtain.length/3*2)throw Error('3D waterfall UV size: '+fall.id);
    for(const coordinate of fall.curtain)positions.push(coordinate);
    for(const coordinate of fall.uv)uv.push(coordinate);
    for(const impact of fall.impacts??[])if(impact.width>0&&impact.drop>0)impacts.push(impact);
  }
  if(!positions.length)return;
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  const material=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,uniforms:{time},
    vertexShader:`varying vec2 sheet;
      void main(){ sheet=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader:`varying vec2 sheet;
      uniform float time;
      void main(){
        float x=sheet.x + sin(sheet.x*3.1)*.067 + sin(sheet.x*9.1)*.028;
        // Distance along a falling sheet grows quadratically in travel time.
        // Phase is expressed in time so fine streaks stretch as water falls.
        float travel=(sqrt(2.2+2.0*max(sheet.y,0.))-sqrt(2.2))*3.7 - time*5.5;
        float a=sin(x*15.7+sin(travel*1.63+x*3.7)*1.05);
        float b=sin(x*31.1+sin(travel*2.1-x*2.0)*1.21);
        float breaks=sin(travel*3.7+x*9.4)+sin(travel*6.8-x*4.3)*.45;
        float threads=smoothstep(.13,.97,a*.60+b*.40+breaks*.31);
        float lip=(1.-smoothstep(0.,.27,sheet.y))*(.48+.35*threads);
        float water=smoothstep(-.6,.8,a*.57+b*.43);
        vec3 base=mix(vec3(.075,.16,.18),vec3(.23,.39,.41),water);
        vec3 white=vec3(.74,.84,.80);
        gl_FragColor=vec4(mix(base,white,clamp(threads*.8+lip*.27,0.,1.)),
          clamp(.22+water*.16+threads*.44+lip*.16,0.,.91));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const mesh=new THREE.Mesh(geometry,material);
  mesh.name='자동 수계 낙수';
  group.add(mesh);meshes.push(mesh);
  addFallImpacts(impacts,group,meshes,time);
}

function addFalls(falls,group,meshes,cte){
  const time={value:0},windows=[];
  const autoFalls=[];
  for(const fall of falls??[]){
    if(fall.auto){autoFalls.push(fall);continue;}
    for(const key of ['curtain','window','surface']){
      const points=fall[key],uv=[];
      if(!points)continue;
      const geometry=new THREE.BufferGeometry(),segments=key==='curtain'?fall.segments:null;
      geometry.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
      if(segments?.length){
        // Continue the same streaks and foam around a bend. Local XY axes
        // reverse at corners, but the distance along the lip never does.
        let across=0;
        for(const {start,end,upperZ,lowerZ} of segments){
          const next=across+Math.hypot(end[0]-start[0],end[1]-start[1]);
          const drop=upperZ-lowerZ;
          uv.push(across,0,next,0,next,drop,across,0,next,drop,across,drop);
          across=next;
        }
      }else{
        for(let i=0;i<points.length;i+=3)
          uv.push((points[i]-points[i+2])*.7071,key==='surface'?(points[i]+points[i+2])*.7071:points[i+1]);
      }
      geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      const connected=segments?.length>0,fallHeight=connected?segments[0].upperZ-segments[0].lowerZ:0;
      const material=new THREE.ShaderMaterial({
        transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{time,fallHeight:{value:fallHeight}},
        ...(cte?{polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}:null),
        vertexShader:`varying vec2 fallUv;
          void main(){ fallUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
        fragmentShader:`varying vec2 fallUv; uniform float time,fallHeight;
          void main(){
            float x=fallUv.x, y=fallUv.y+time*5.8;
            float threads=sin(x*25.+sin(y*.93+x*4.)*.65)*sin(x*9.6+y*.44);
            float flow=sin(y*2.1-x*5.9)+.65*sin(y*4.6+x*10.3);
            float streak=smoothstep(.18,.88,threads*.78+flow*.25);
            float foam=${connected?`(1.-smoothstep(0.,max(.03,min(.85,fallHeight*.28)),fallUv.y))*.76+
              smoothstep(max(0.,fallHeight-.28),fallHeight,fallUv.y)*.34`:`
              (1.-smoothstep(-.28,1.1,fallUv.y))*.76+smoothstep(13.8,14.68,fallUv.y)*.60`};
            vec3 color=mix(vec3(.28,.47,.48),vec3(.82,.91,.86),min(1.,streak+foam));
            gl_FragColor=vec4(color,.64+streak*.22+foam*.10);
          }`
      });
      const mesh=new THREE.Mesh(geometry,material);
      mesh.name=connected?'수계 낙수 '+fall.id:'돌당골 낙수 '+key;
      meshes.push(mesh);
      if(key==='window')windows.push(mesh);
      group.add(mesh);
    }
  }
  addAutoFalls(autoFalls,group,meshes,time);
  return (seconds,open)=>{
    time.value=seconds;
    for(const mesh of windows)mesh.visible=!open;
  };
}
function geometryFor(positions, key, fields, surfaceUVs, normals, art) {
  const geometry=new THREE.BufferGeometry();
  if (fields && fields.length!==positions.length/3*4) throw Error('3D terrain field size: '+key);
  if (surfaceUVs && surfaceUVs.length!==positions.length/3*2) throw Error('3D terrain UV size: '+key);
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(terrainUV(positions,key,surfaceUVs,art),2));
  if (fields) geometry.setAttribute('terrainField',new THREE.Float32BufferAttribute(fields,4));
  if (normals) geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
  else if(key==='cliff'||key==='bank')toCreasedNormals(geometry,36*Math.PI/180);
  else geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

function finishWaterCurrent(geometry) {
  const {position,normal,terrainField,waterCurrent}=geometry.attributes;
  const joins=new Map();
  const key=i=>Math.round(position.getX(i)*1e4)+','+Math.round(position.getZ(i)*1e4);
  // Unequal neighboring water depths can share an XY edge. Interpolate
  // lighting and current across that edge without moving either surface.
  for(let i=0;i<position.count;i++){
    const speed=waterCurrent.getX(i);
    if(speed<=0)continue;
    const edge=key(i);
    const row=joins.get(edge)??{nx:0,ny:0,nz:0,dx:0,dy:0,speed:0,turbulence:0,count:0};
    row.nx+=normal.getX(i);row.ny+=normal.getY(i);row.nz+=normal.getZ(i);
    row.dx+=terrainField.getY(i);row.dy+=terrainField.getZ(i);
    row.speed+=speed;row.turbulence+=waterCurrent.getY(i);row.count++;
    joins.set(edge,row);
  }
  for(let i=0;i<position.count;i++){
    if(waterCurrent.getX(i)<=0)continue;
    const {nx,ny,nz,dx,dy,speed,turbulence,count}=joins.get(key(i));
    if(count===1)continue;
    const n=Math.hypot(nx,ny,nz)||1,d=Math.hypot(dx,dy)||1;
    normal.setXYZ(i,nx/n,ny/n,nz/n);
    terrainField.setY(i,dx/d);terrainField.setZ(i,dy/d);
    waterCurrent.setXY(i,speed/count,turbulence/count);
  }
}

// The editor replaces terrain meshes while keeping existing materials, texture
// uploads and shader programs alive. A mounted battle owns its own library.
export function createTerrainMaterialPool(art) {
  const library=terrainMaterials(art), materials=new Map();
  return {
    ...library,
    create(key) {
      if(!materials.has(key))materials.set(key,library.create(key));
      return materials.get(key);
    },
    dispose() {
      for(const {material} of materials.values()) material.dispose();
      library.dispose();
      const pending=[...materials.values()].map(row=>row.ready);
      Promise.allSettled(pending).then(()=>library.dispose());
      materials.clear();
    },
  };
}

/** Adapt the authored projected XY game positions to the M1 XYZ review world. */
export function buildWorldTerrain(map,packet,group,art=null,spatial,materialPool){
  if(packet.cte){
    if(packet.version!==2||packet.cte.schemaVersion!==1||!map.meta.cte)throw Error('CTE 지형과 물리 패킷 판본이 다릅니다.');
  }else if(packet.version!==1||packet.visualHash!==map.meta.visualHash){
    throw Error('연목 3D 지형 원천이 바뀌었습니다. Tiled 지도를 다시 컴파일하세요.');
  }
  const {scale,stepHeight,rise,yPerMeter,toWorld,toLegacy,levelAt,groundSurface}=spatial??
    worldCoordinates(map,packet,packet.cte?buildWorldCollision(packet):undefined);

  function positionOnLevel(x,y,level,extraMeters=0,out=new THREE.Vector3()){
    return out.set(x/scale,level*stepHeight+extraMeters,y/scale+level*rise/yPerMeter);
  }
  function position(x,y,extraMeters=0,out=new THREE.Vector3()){
    const q=toWorld(x,y,extraMeters);
    return out.set(q.x,q.z,q.y);
  }
  function legacy(p){return toLegacy({x:p.x,y:p.z,z:p.y},true);}
  function normalAt(x,y,out=new THREE.Vector3()){
    const {x:wx,y:wy}=toWorld(x,y),floor=groundSurface(wx,wy,levelAt(x,y));
    return floor?out.set(floor.normal.x,floor.normal.z,floor.normal.y):out.set(0,1,0);
  }

  const ground=[],water=[],occlusion=[],meshes=[],pending=[];
  const materials=materialPool??terrainMaterials(art);
  const pooled=new Set();
  const finish=packet.cte?cteTerrainFinish(packet):null;
  const surfaces=Object.entries(packet.surfaces).filter(([key])=>!finish||!GROUND_MATERIALS.includes(key));
  if(finish?.ground.positions.length)surfaces.push(['cteGround',finish.ground.positions]);
  if(finish?.steep.positions.length)surfaces.push(['cteSteep',finish.steep.positions]);
  let paint;
  for(const [key,positions] of surfaces){
    const fields=key==='cteGround'?finish.ground.fields:key==='cteSteep'?finish.steep.fields:packet.surfaceFields?.[key];
    if(key!=='bridgeSupport'&&!fields)throw Error('3D terrain is missing surface fields: '+key);
    const geometry=geometryFor(positions,key==='cteSteep'?'cliff':key,fields,packet.surfaceUVs?.[key],packet.surfaceNormals?.[key],art);
    const connector=!packet.cte&&art?.materialFinish&&!map.meta.map3&&(packet.elevationRevision?(key==='ramp'):isConnectorSurface(key));
    const rockRamp=connector&&key==='ramp'&&art.rockRamp;
    const waterCurrent=key==='water'?packet.surfaceEffects?.waterCurrent:null;
    const flowing=waterCurrent?.some((value,i)=>i%2===0&&value>0);
    const materialKey=flowing?'cteFlowWater'
      :key==='water'&&packet.cte?.waterDepthLimit!==undefined?'cteWater':key==='cteSteep'?'cliff':key;
    const {material,ready:materialReady,bindGroundPaint}=materials.create(rockRamp?'rock':materialKey);
    if(materialPool)pooled.add(material);
    if(key==='ramp'&&(map.meta.map3||packet.cte)&&art?.materialFinish&&!rockRamp){
      geometry.setAttribute('connectorStone',new THREE.BufferAttribute(new Float32Array(positions.length/3),1));
    }
    const mesh=new THREE.Mesh(geometry,material);
    mesh.name=key;
    mesh.userData.terrain=key;
    if(bindGroundPaint){
      paint=new THREE.DataTexture(finish.paint,finish.textureWidth,finish.textureHeight);
      paint.needsUpdate=true;
      mesh.onBeforeRender=()=>bindGroundPaint(paint,packet.cte.grid);
    }
    let visible=mesh;
    if(!packet.cte&&art?.relief&&!map.meta.map3&&key==='cliff'){
      const sculpt=art.quality&&art.qualityRelief;
      const skin=sculptCliff(geometry,packet,map,sculpt);
      toCreasedNormals(skin,(sculpt?41:36)*Math.PI/180);
      visible=new THREE.Mesh(skin,material);
      visible.name=key;
      visible.userData.terrain=key;
      mesh.updateMatrixWorld();
    }
    const landing=art?.materialFinish&&key==='pathEdge'&&!art.rockRamp&&!packet.elevationRevision?
      dressRampLanding(geometry,packet,map):geometry;
    if(connector||landing!==geometry){
      material.vertexColors=!!connector;
      const skin=connector?dressConnector(geometry,key,packet,map,rockRamp):landing;
      visible=new THREE.Mesh(skin,material);
      visible.name=key;
      visible.userData.terrain=key;
      visible.raycast=()=>{};
      mesh.updateMatrixWorld();
    }
    if(heights.has(key))ground.push(mesh);
    if(screenBlockers.has(key))occlusion.push(mesh);
    if(key==='water'){
      const count=geometry.getAttribute('position').count;
      const impact=packet.surfaceEffects?.water ?? new Float32Array(count);
      if(impact.length!==count)throw Error('3D terrain impact field size: water');
      geometry.setAttribute('waterImpact',new THREE.Float32BufferAttribute(impact,1));
      if(waterCurrent&&waterCurrent.length!==count*2)throw Error('3D terrain current field size: water');
      if(flowing){
        geometry.setAttribute('waterCurrent',new THREE.Float32BufferAttribute(waterCurrent,2));
        finishWaterCurrent(geometry);
      }
      water.push(mesh);
    }
    if(key==='bridgeSupport'){
      // Rendered decks use the bridge GLB. The invisible copy is only a picking surface.
      mesh.updateMatrixWorld();
      continue;
    }
    if(materialReady)pending.push(materialReady);
    visible.receiveShadow=key!=='water'||art?.water===true;
    meshes.push(visible);
    group.add(visible);
  }
  const updateFalls=addFalls(packet.falls,group,meshes,!!packet.cte);
  const ready=Promise.all(pending);
  function dispose(){
    paint?.dispose();
    const used=new Set([...meshes,...ground,...occlusion]);
    for(const mesh of used){
      mesh.geometry.dispose();
      mesh.removeFromParent();
    }
    for(const material of new Set([...used].map(mesh=>mesh.material)))if(!pooled.has(material))material.dispose();
    if(!materialPool)materials.dispose();
  }
  return {position,positionOnLevel,legacy,normalAt,
    levelAt,
    scale,bounds:packet.bounds,ground,water,occlusion,textures:materials.textures,
    ready,update(seconds,open){materials.update(seconds);updateFalls(seconds,open);},dispose};
}
