import {through} from './steps.mjs';
import {applyShadowPolicy,invalidateStaticShadows} from './world3d-shadow.mjs';
import {boundaryMesh} from './world3d-boundaries.mjs';
import {streamSeed} from './cte/fall-flow.mjs';
import {waterNoiseGlsl,waterStrandsGlsl} from './world3d-water-noise.mjs';
import {CAVE_MATERIALS} from './cte/environment-catalog.mjs';
import {THREE, toCreasedNormals} from '../characters/world-api.mjs';

import {worldCoordinates} from './world3d-coordinates.mjs';
import {buildWorldCollision} from './world3d-collision.mjs';
import {GROUND_MATERIALS} from './cte/map.mjs';
import {cteTerrainFinish,rockNormals} from './cte/terrain-finish.mjs';
import {terrainMaterials, terrainUV} from './world3d-materials.mjs';
import {sculptCliff} from './world3d-surface-art.mjs';
import {dressConnector,dressRampLanding,isConnectorSurface} from './world3d-connector-art.mjs';

const heights = new Set(['grass','path','pathEdge','dirt','rock','stairs','ramp','bridgeSupport','cteDeck','caveDeckTimber','caveDeckStone','cteGround','cteSteep']);
const screenBlockers = new Set(['cliff','riser','bank','caveTrimStone','caveTrimTimber']);
const quadCorners=[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]];
function addFallImpacts(impacts,group,meshes,time,polished){
  if(!impacts.length)return;
  const foamPosition=[],foamUV=[],foamStrength=[];
  const strength=drop=>Math.min(1,.36+Math.sqrt(drop)*.28);
  const sprayCounts=impacts.map(({width,drop})=>Math.ceil(width*(polished?7:9)*strength(drop)));
  const sprayRate=Math.min(1,360/sprayCounts.reduce((sum,count)=>sum+count,0));
  const sprayPosition=[],sprayUV=[],sprayDrift=[],sprayShape=[];
  let sprayTotal=0;
  for(const [index,{x,y,z,width,drop,flow}] of impacts.entries()){
    const direction=Math.hypot(...flow)||1,dx=flow[0]/direction,dy=flow[1]/direction;
    const reach=polished?Math.min(1.65,.27+Math.sqrt(drop)*.34):Math.min(1.2,.26+drop*.21);
    const amount=strength(drop);
    for(const [u,v] of quadCorners){
      const across=u*(width*.54+Math.min(.22,reach*.29)),along=(.52+v*.6)*reach;
      foamPosition.push(x+dx*along-dy*across,z+.018,y+dy*along+dx*across);
      foamUV.push(u,polished?along:v);
      foamStrength.push(amount);
    }
    const count=Math.floor(sprayTotal+sprayCounts[index]*sprayRate)-Math.floor(sprayTotal);
    sprayTotal+=sprayCounts[index]*sprayRate;
    for(let i=0;i<count;i++){
      const phase=(i*.754877666+index*.569840296)%1;
      const offset=(((i+.5)/count)-.5)*width;
      const push=(.46+phase*.61)*reach,lateral=(phase-.5)*reach;
      const apex=Math.min(.82,.14+Math.sqrt(drop)*.19)*(.52+phase*.48);
      const size=polished?.018+Math.pow(phase,2)*.061:.027+phase*.044;
      for(const [u,v] of quadCorners){
        sprayPosition.push(x-dy*offset,z+.045,y+dx*offset);
        sprayUV.push(u,v);
        sprayDrift.push(dx*push-dy*lateral,dy*push+dx*lateral);
        sprayShape.push(phase,.93+phase*.85,apex,size);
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
    fragmentShader:polished?`varying vec2 contactUv, worldXZ;
      varying float intensity;
      uniform float time;
      ${waterNoiseGlsl}
      void main(){
        float along=contactUv.y;
        float edge=(1.-smoothstep(.56,1.,abs(contactUv.x)))
          *smoothstep(-.09,.045,along)*exp(-along*(3.25-intensity*1.4));
        float broad=waterNoise(worldXZ*vec2(3.9,4.2)+.33);
        vec2 current=vec2(worldXZ.x+worldXZ.y*.323,along-time*(.56+intensity*.22));
        float flecks=waterNoise(current*vec2(14.,9.)+vec2(broad*.84,0.));
        float curls=waterNoise(current*vec2(3.8,17.)+vec2(broad,broad*.52));
        float foam=smoothstep(.34,.76,flecks*.64+curls*.36)*(.6+broad*.4);
        gl_FragColor=vec4(mix(vec3(.21,.39,.4),vec3(.75,.85,.79),foam),
          (foam*.79+.055)*edge*intensity);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`:`varying vec2 contactUv, worldXZ;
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
  if(polished)foam.renderOrder=.2;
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
  if(polished)spray.renderOrder=.3;
  group.add(spray);meshes.push(spray);
}

function mergeImpactSpans(impacts) {
  const result=[];
  for(const row of impacts){
    const [dx,dy]=row.flow,limit=.002;
    let next={...row};
    for(let i=0;i<result.length;i++){
      const old=result[i];
      const x=old.x-next.x,y=old.y-next.y;
      if(dx*old.flow[0]+dy*old.flow[1]<.999||Math.abs(x*dx+y*dy)>.025||
        Math.abs(next.z-old.z)>.025||Math.abs(next.drop-old.drop)>.20)continue;
      const along=-x*dy+y*dx;
      const left=Math.min(-next.width/2,along-old.width/2);
      const right=Math.max(next.width/2,along+old.width/2);
      // Only join actual contiguous impact intervals. Dry slots remain.
      if(Math.abs(along)>(old.width+next.width)/2+limit)continue;
      const center=(left+right)*.5,weight=old.width/(old.width+next.width);
      next={...next,x:next.x-center*dy,y:next.y+center*dx,z:next.z+(old.z-next.z)*weight,
        width:right-left,drop:next.drop+(old.drop-next.drop)*weight};
      result.splice(i,1);i--;
    }
    result.push(next);
  }
  return result;
}

function addAutoFalls(falls,group,meshes,time,polished){
  const positions=[],uv=[],impacts=[],seeds=[];
  for(const fall of falls){
    if(!fall.curtain?.length)continue;
    if(fall.uv?.length!==fall.curtain.length/3*2)throw Error('3D waterfall UV size: '+fall.id);
    for(const coordinate of fall.curtain)positions.push(coordinate);
    for(const coordinate of fall.uv)uv.push(coordinate);
    const valid=(fall.impacts??[]).filter(impact=>impact.width>0&&impact.drop>0);
    for(const impact of polished&&!fall.stream?mergeImpactSpans(valid):valid)impacts.push(impact);
    if(polished){
      const seed=streamSeed(fall.stream??fall.id);
      for(let i=0;i<fall.curtain.length;i+=3)seeds.push(seed);
    }
  }
  if(!positions.length)return;
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  if(polished)geometry.setAttribute('waterSeed',new THREE.Float32BufferAttribute(seeds,1));
  const material=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,uniforms:{time},
    vertexShader:polished?`attribute float waterSeed;
      varying float sheetSeed;
      varying vec2 sheet;
      void main(){ sheet=uv; sheetSeed=waterSeed; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`
      :`varying vec2 sheet;
      void main(){ sheet=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader:polished?`varying vec2 sheet;
      varying float sheetSeed;
      uniform float time;
      ${waterStrandsGlsl}
      void main(){
        float x=sheet.x+sheetSeed*53.;
        float drop=max(0.,sheet.y);
        // Constant phase follows distance fallen under gravity.
        float travel=(sqrt(2.56+19.62*drop)-1.6)/9.81-time;
        vec3 pattern=waterStrands(x,travel);
        float group=pattern.x,density=pattern.y,strands=pattern.z;
        float crest=(1.-smoothstep(.0,.27,drop))*smoothstep(.18,.84,group)*.38;
        vec3 base=mix(vec3(.055,.136,.156),vec3(.29,.47,.47),density);
        gl_FragColor=vec4(mix(base,vec3(.78,.88,.83),clamp(strands*.94+crest,0.,1.)),
          clamp(.24+density*.25+strands*.39+crest*.23,0.,.9));
        ${falls.some(f=>f.stream)?'gl_FragColor=mix(waterCrest(pattern),gl_FragColor,smoothstep(0.,.52,drop));':''}
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`:`varying vec2 sheet;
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
  if(polished)mesh.renderOrder=.1;
  group.add(mesh);meshes.push(mesh);
  addFallImpacts(impacts,group,meshes,time,polished);
  return mesh;
}

function addFalls(falls,group,meshes,cte,polished){
  const time={value:0},windows=[];
  const autoFalls=[],gatedFalls=[];
  for(const fall of falls??[]){
    if(fall.auto){(fall.ritualWindow?gatedFalls:autoFalls).push(fall);continue;}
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
  gl_FragColor=sRGBTransferEOTF(gl_FragColor);
  #include <colorspace_fragment>
          }`
      });
      const mesh=new THREE.Mesh(geometry,material);
      mesh.name=connected?'수계 낙수 '+fall.id:'돌당골 낙수 '+key;
      meshes.push(mesh);
      if(key==='window')windows.push(mesh);
      group.add(mesh);
    }
  }
  addAutoFalls(autoFalls,group,meshes,time,polished);
  const gate=addAutoFalls(gatedFalls,group,meshes,time,polished);
  if(gate)windows.push(gate);
  return (seconds,open)=>{
    time.value=seconds;
    for(const mesh of windows)mesh.visible=!open;
  };
}
function geometryFor(positions, key, fields, surfaceUVs, normals, art, indices, caveCodes) {
  const geometry=new THREE.BufferGeometry();
  if (fields && fields.length!==positions.length/3*4) throw Error('3D terrain field size: '+key);
  if (surfaceUVs && surfaceUVs.length!==positions.length/3*2) throw Error('3D terrain UV size: '+key);
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(terrainUV(positions,key,surfaceUVs,art),2));
  if(caveCodes){
    if(caveCodes.length!==positions.length/3)throw Error('Invalid cave body paint count');
    const styles=new Map(Object.values(CAVE_MATERIALS).map(p=>[p.code,p]));
    const colors=[],rough=[];
    for(const code of caveCodes){const p=styles.get(code);colors.push(...(p?.tint??[1,1,1]));rough.push(p?.rough??1);}
    geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    geometry.setAttribute('caveRoughness',new THREE.Float32BufferAttribute(rough,1));
  }
  if(indices)geometry.setIndex(ArrayBuffer.isView(indices)?new THREE.BufferAttribute(new Uint32Array(indices.buffer,indices.byteOffset,indices.length),1):indices);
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

function finishPolishedCurrent(geometry,reach) {
  const {position,normal,terrainField,waterCurrent}=geometry.attributes;
  const {count}=position,velocity=new Float32Array(count*2),joined=new Map();
  const point=i=>[position.getX(i),position.getY(i),position.getZ(i)];
  const quantize=n=>Math.round(n*1e5);
  for(let i=0;i<count;i++){
    const speed=waterCurrent.getX(i);
    if(!reach[i]||speed<=0)continue;
    const p=point(i),first=i-i%3;
    const a=point(first+(i+1)%3).map((v,k)=>v-p[k]);
    const b=point(first+(i+2)%3).map((v,k)=>v-p[k]);
    const cosine=a.reduce((sum,v,k)=>sum+v*b[k],0)/(Math.hypot(...a)*Math.hypot(...b));
    const angle=Math.acos(Math.max(-1,Math.min(1,cosine)))||1e-4;
    const [,y]=p,bed=y-terrainField.getW(i);
    const key=[reach[i],...p.map(quantize),quantize(bed)].join(',');
    const group=joined.get(key)??{vertices:[],nx:0,ny:0,nz:0};
    group.nx+=normal.getX(i)*angle;
    group.ny+=normal.getY(i)*angle;
    group.nz+=normal.getZ(i)*angle;
    const sample={i,x:terrainField.getY(i),y:terrainField.getZ(i),angle,speed};
    group.vertices.push(sample);
    if(!group.dominant||angle*speed>group.dominant.angle*group.dominant.speed)group.dominant=sample;
    joined.set(key,group);
  }
  for(const {vertices,nx,ny,nz,dominant} of joined.values()){
    const n=Math.hypot(nx,ny,nz)||1;
    const dx=dominant.x,dy=dominant.y;
    let x=0,y=0,speed=0,turbulence=0,weight=0;
    for(const row of vertices){
      // An intersecting face cannot cancel the direction of the incoming
      // current. Across bends aligned contributions have a softer influence.
      const w=row.angle*Math.max(0,(row.x*dx+row.y*dy));
      x+=row.x*w;y+=row.y*w;
      speed+=row.speed*w;turbulence+=waterCurrent.getY(row.i)*w;weight+=w;
    }
    const length=Math.hypot(x,y);
    x=length>0?x/length:dx;y=length>0?y/length:dy;
    speed=weight>0?speed/weight:dominant.speed;
    turbulence=weight>0?turbulence/weight:waterCurrent.getY(dominant.i);
    // The proxy is measured along the sloping surface. Project that motion
    // once into the world XY coordinates used by the translating texture.
    const rise=-(nx*x+nz*y)/Math.max(Math.abs(ny),.03*n);
    const horizontalSpeed=speed/Math.hypot(1,rise);
    for(const {i} of vertices){
      normal.setXYZ(i,nx/n,ny/n,nz/n);
      terrainField.setY(i,x);terrainField.setZ(i,y);
      waterCurrent.setXY(i,speed,turbulence);
      velocity[i*2]=x*horizontalSpeed;velocity[i*2+1]=y*horizontalSpeed;
    }
  }
  geometry.setAttribute('waterVelocity',new THREE.BufferAttribute(velocity,2));
}

function waterBankTexture(packet) {
  const banks=packet.surfaceEffects?.waterBanks;
  if(!banks?.length)return;
  const {width,height,origin,cellMeters:step}=packet.cte.grid,[ox,oy]=origin;
  const radius=step*.23;
  const xCell=x=>Math.max(0,Math.min(width-1,Math.floor((x-ox)/step)));
  const yCell=y=>Math.max(0,Math.min(height-1,Math.floor((y-oy)/step)));
  let minX=width,minY=height,maxX=0,maxY=0;
  for(const {start:a,end:b} of banks){
    minX=Math.min(minX,xCell(Math.min(a[0],b[0])-radius));
    minY=Math.min(minY,yCell(Math.min(a[1],b[1])-radius));
    maxX=Math.max(maxX,xCell(Math.max(a[0],b[0])+radius));
    maxY=Math.max(maxY,yCell(Math.max(a[1],b[1])+radius));
  }
  const cols=maxX-minX+1,rows=maxY-minY+1;
  const density=Math.min(12,Math.floor(1536/Math.max(cols,rows)));
  if(density<1)return;
  const nx=cols*density,ny=rows*density,unit=step/density;
  const x0=ox+minX*step,y0=oy+minY*step;
  const mask=new Uint8Array(nx*ny);
  const walls=new Uint8Array(width*height);
  for(const {ends,sourceEnds} of packet.cte.cliffs){
    const [a,b]=sourceEnds??ends;
    const x=Math.round((a[0]-ox)/step),y=Math.round((a[1]-oy)/step);
    if(a[0]===b[0]){
      walls[y*width+x]|=1;
      walls[y*width+x-1]|=2;
    }else{
      walls[y*width+x]|=4;
      walls[(y-1)*width+x]|=8;
    }
  }
  const open=(x,y)=>x>=0&&x<width&&y>=0&&y<height&&!packet.cte.voidMask[y*width+x];
  function adjacent(x,y,s,t){
    if(!open(s,t))return false;
    const flags=walls[y*width+x];
    return !(flags&(s<x?1:s>x?2:t<y?4:8));
  }
  function connected(x,y,s,t){
    if(x===s&&y===t)return true;
    if(x===s||y===t)return adjacent(x,y,s,t);
    return adjacent(x,y,s,y)&&adjacent(s,y,s,t)||adjacent(x,y,x,t)&&adjacent(x,t,s,t);
  }
  for(const {index,start:a,end:b,hard} of banks){
    const cell=index>>1,ownerX=cell%width,ownerY=Math.floor(cell/width);
    const vx=b[0]-a[0],vy=b[1]-a[1],length=vx*vx+vy*vy;
    if(length<1e-10)continue;
    const xStart=Math.max(0,Math.floor((Math.min(a[0],b[0])-radius-x0)/unit));
    const xEnd=Math.min(nx-1,Math.floor((Math.max(a[0],b[0])+radius-x0)/unit));
    const yStart=Math.max(0,Math.floor((Math.min(a[1],b[1])-radius-y0)/unit));
    const yEnd=Math.min(ny-1,Math.floor((Math.max(a[1],b[1])+radius-y0)/unit));
    for(let j=yStart;j<=yEnd;j++)for(let i=xStart;i<=xEnd;i++){
      const tx=minX+Math.floor(i/density),ty=minY+Math.floor(j/density);
      if(hard?(tx!==ownerX||ty!==ownerY):!connected(ownerX,ownerY,tx,ty))continue;
      const dx=x0+(i+.5)*unit-a[0],dy=y0+(j+.5)*unit-a[1];
      const t=Math.max(0,Math.min(1,(dx*vx+dy*vy)/length));
      const q=Math.max(0,1-Math.hypot(dx-vx*t,dy-vy*t)/radius);
      const at=j*nx+i;
      mask[at]=Math.max(mask[at],Math.round(220*q*q*(3-2*q)));
    }
  }
  const texture=new THREE.DataTexture(mask,nx,ny,THREE.RedFormat);
  texture.minFilter=texture.magFilter=THREE.LinearFilter;
  texture.needsUpdate=true;
  return {texture,x:x0,y:y0,width:cols*step,height:rows*step,origin,step,density};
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

function sectorGround(mesh){
  const source=mesh.geometry,points=source.getAttribute('position'),index=source.getIndex();
  const indices=index?.array,point=new THREE.Vector3(),sectors=new Map();
  for(let i=0;i<(index?.count??points.count);i+=3){
    const a=indices?indices[i]:i,b=indices?indices[i+1]:i+1,c=indices?indices[i+2]:i+2;
    const x=(points.getX(a)+points.getX(b)+points.getX(c))/3;
    const z=(points.getZ(a)+points.getZ(b)+points.getZ(c))/3;
    const key=Math.floor(x/30)+':'+Math.floor(z/30);
    if(!sectors.has(key))sectors.set(key,{triangles:[],box:new THREE.Box3()});
    const {triangles,box}=sectors.get(key);
    triangles.push(a,b,c);
    for(const v of [a,b,c])box.expandByPoint(point.fromBufferAttribute(points,v));
  }
  return [...sectors.values()].map(({triangles,box})=>{
    // Share the authored vertices and shading data. The main and depth
    // cameras can each cull terrain outside their own view.
    const geometry=new THREE.BufferGeometry();
    for(const [key,attribute] of Object.entries(source.attributes))geometry.setAttribute(key,attribute);
    geometry.setIndex(triangles);
    geometry.boundingBox=box;
    geometry.boundingSphere=box.getBoundingSphere(new THREE.Sphere());
    const sector=new THREE.Mesh(geometry,mesh.material);
    sector.shadowCullBox=box;
    sector.matrixAutoUpdate=false;
    sector.name=mesh.name;
    sector.userData=mesh.userData;
    applyShadowPolicy(sector);
    sector.onBeforeRender=mesh.onBeforeRender;
    return sector;
  });
}

/** Adapt the authored projected XY game positions to the M1 XYZ review world. */
export const buildWorldTerrain=(...input)=>through(worldTerrainSteps(...input));
export function* worldTerrainSteps(map,packet,group,art=null,spatial,materialPool,dynamicGroup,rebirth=null){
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
  const localGround=!!packet.campaign?.manifest;
  const materials=materialPool??terrainMaterials(art);
  const pooled=new Set();
  yield;
  let finish=packet.finish??(packet.cte?cteTerrainFinish(packet):null);
  yield;
  if(rebirth)finish=yield* rebirth.finish(finish);
  const polished=packet.hydrology?.flowVersion===2;
  const wetBanks=polished?waterBankTexture(packet):null;
  const surfaces=Object.entries(packet.surfaces).filter(([key])=>!finish||!GROUND_MATERIALS.includes(key));
  if(finish?.ground.positions.length)surfaces.push(['cteGround',finish.ground.positions]);
  if(finish?.steep.positions.length)surfaces.push(['cteSteep',finish.steep.positions]);
  let paint;
  for(const [key,original] of surfaces){
    const walls=key==='bodyRock'?finish?.bodyRock:null;
    const positions=walls?.positions??original;
    if(!positions.length)continue;
    yield;
    const indexed=key==='cteGround'?finish.ground:key==='cteSteep'?finish.steep:null;
    const fields=walls?.fields??indexed?.fields??packet.surfaceFields?.[key];
    if(key!=='bridgeSupport'&&!fields)throw Error('3D terrain is missing surface fields: '+key);
    const codes=key==='bodyRock'?(packet.surfaceEffects?.bodyVisual?walls?.codes??packet.surfaceEffects.bodyVisual:undefined)
      :key==='cliff'?packet.surfaceEffects?.cliffVisual:key==='cteSteep'?indexed?.caveCodes:undefined;
    const normals=key==='bodyRock'?rockNormals(positions,codes):indexed?.normals??packet.surfaceNormals?.[key];
    const geometry=rebirth?.rock&&key==='bodyRock'?yield* rebirth.rock(positions):geometryFor(positions,key==='cteSteep'||key==='bodyRock'?'cliff':key,fields,
      packet.surfaceUVs?.[key],normals,art,indexed?.indices,packet.finish?undefined:codes);
    const connector=!packet.cte&&art?.materialFinish&&!map.meta.map3&&(packet.elevationRevision?(key==='ramp'):isConnectorSurface(key));
    const rockRamp=connector&&key==='ramp'&&art.rockRamp;
    const waterCurrent=key==='water'?packet.surfaceEffects?.waterCurrent:null;
    const flowing=waterCurrent?.some((value,i)=>i%2===0&&value>0);
    const materialKey=key==='water'&&polished?'ctePolishedWater':flowing?'cteFlowWater'
      :key==='water'&&packet.cte?.waterDepthLimit!==undefined?'cteWater'
      :key==='bodyRock'?(codes?'cteCaveBody':'cteRock'):key==='cteSteep'?(indexed?.caveCodes?(wetBanks?'cteCaveWetRock':'cteCaveBody'):(wetBanks?'cteWetRock':'cteRock')):key==='cteGround'&&(packet.visualMaterials||finish.bodyRock&&packet.surfaceEffects?.bodyVisual)?(wetBanks?'cteCaveWetGround':'cteCaveGround'):key==='cteGround'&&wetBanks?'cteWetGround':key;
    const lookKey=rockRamp?'rock':key==='cliff'&&packet.cte?(codes?'cteCaveBody':'cteRock'):key==='water'&&packet.environment?.look==='cave'?'cave-water:'+materialKey:materialKey;
    const own=rebirth?.material(key);
    const {material,ready:materialReady,bindGroundPaint,bindWetBanks,bindEnvironment}=own?{material:own}:materials.create(
      (packet.environmentZones?.length?'zone:':'')+lookKey);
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
    }
    if(bindGroundPaint||bindWetBanks||bindEnvironment)mesh.onBeforeRender=()=>{
      bindEnvironment?.(packet.environmentZones);
      bindGroundPaint?.(paint,packet.cte.grid);
      bindWetBanks?.(wetBanks);
    };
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
    if(heights.has(key)&&!(localGround&&indexed))ground.push(mesh);
    if(screenBlockers.has(key))occlusion.push(mesh);
    if(key==='water'){
      const count=geometry.getAttribute('position').count;
      const impact=packet.surfaceEffects?.water ?? new Float32Array(count);
      if(impact.length!==count)throw Error('3D terrain impact field size: water');
      geometry.setAttribute('waterImpact',new THREE.Float32BufferAttribute(impact,1));
      if(waterCurrent&&waterCurrent.length!==count*2)throw Error('3D terrain current field size: water');
      if(flowing||polished){
        geometry.setAttribute('waterCurrent',new THREE.Float32BufferAttribute(waterCurrent??new Float32Array(count*2),2));
        if(polished){
          const {waterShore,waterReach}=packet.surfaceEffects;
          if(waterShore?.length!==count||waterReach?.length!==count)throw Error('3D terrain shoreline field size: water');
          geometry.setAttribute('waterShore',new THREE.Float32BufferAttribute(waterShore,1));
          const ribbon=packet.surfaceEffects.waterRibbon;
          if(ribbon&&ribbon.length!==count*3)throw Error('3D terrain ribbon field size');
          geometry.setAttribute('waterRibbon',new THREE.Float32BufferAttribute(ribbon??new Float32Array(count*3),3));
          finishPolishedCurrent(geometry,waterReach);
          rebirth?.current?.(geometry);
        }else finishWaterCurrent(geometry);
      }
      water.push(mesh);
    }
    if(key==='bridgeSupport'){
      // Rendered decks use the bridge GLB. The invisible copy is only a picking surface.
      applyShadowPolicy(mesh,'none');
      mesh.updateMatrixWorld();
      continue;
    }
    // A rebuilt footbridge brings its own boards: its deck stays for picking only.
    if((key==='cteDeck'||key==='caveDeckStone')&&rebirth?.bridges?.size){
      const rest=rebirth.otherDecks(geometry);
      applyShadowPolicy(mesh,'none');mesh.updateMatrixWorld();
      if(localGround&&indexed)ground.push(mesh);
      if(!rest)continue;
      visible=new THREE.Mesh(rest,material);visible.name=key;visible.userData.terrain=key;visible.raycast=()=>{};
      if(materialReady)pending.push(materialReady);
      applyShadowPolicy(visible,'surface');visible.matrixAutoUpdate=false;
      meshes.push(visible);group.add(visible);
      continue;
    }
    if(materialReady)pending.push(materialReady);
    applyShadowPolicy(visible,key==='water'?(art?.water===true?'receiver':'none'):'surface');
    visible.matrixAutoUpdate=false;
    const rendered=localGround&&(key==='cteGround'||key==='cteSteep'||key==='bodyRock')?sectorGround(visible):[visible];
    // Use the same indexed triangles for aiming and the depth test. The
    // sector boxes also reject whole patches behind a nearby actor.
    if(heights.has(key)&&localGround&&indexed)ground.push(...rendered);
    meshes.push(...rendered);
    group.add(...rendered);
  }
  yield;
  const paths=localGround?[]:undefined;
  const spans=rebirth?.bridges?.size?{...packet.cte,links:packet.cte.links.filter(l=>!rebirth.bridges.has(l.id))}:packet.cte;
  const boundaries=boundaryMesh(spans,paths,()=>invalidateStaticShadows(group),dynamicGroup,group,!!rebirth?.timber);
  if(boundaries){
    rebirth?.timber?.(boundaries.material);
    const rendered=paths??[boundaries];
    meshes.push(...rendered);occlusion.push(...rendered);group.add(...rendered);
  }
  yield;
  if(rebirth)yield* rebirth.dress(group,spatial,meshes);
  yield;
  const updateFalls=addFalls(rebirth?.falls?.(packet.falls)??packet.falls,group,meshes,!!packet.cte,polished);
  invalidateStaticShadows(group);
  const ready=Promise.all(pending).then(()=>{
    const stone=materials.textures.get('cc0-granite-color');
    if(boundaries&&stone&&!rebirth?.timber){
      boundaries.material.map=stone;
      boundaries.material.color.setRGB(4.65,5.3,6.35);
      boundaries.material.needsUpdate=true;
    }
  });
  function dispose(){
    paint?.dispose();
    wetBanks?.texture.dispose();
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
    // onBeforeCompile also binds textures outside the standard material slots.
    uploadTextures(){return [...materials.textures.values(),paint,wetBanks?.texture,...rebirth?.textures??[]].filter(Boolean);},
    ready,update(seconds,open){materials.update(seconds);updateFalls(seconds,open);},dispose};
}
