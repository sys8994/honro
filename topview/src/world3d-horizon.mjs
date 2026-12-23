import {applyShadowPolicy} from './world3d-shadow.mjs';
import {THREE} from '../characters/world-api.mjs';
import {reliefNoise} from './world3d-sky-art.mjs';
import {artFrequency} from './world3d-surface-art.mjs';
import {terrainUV} from './world3d-materials.mjs';

const landKeys=['grass','rock','cliff','bank','path','pathEdge','ramp','stairs','dirt','water'];
const rows=[0,1.1,2.7,4.5,6.3,8.7,12,16,21,26,30,34,38,42,47,52,58,65,74,87,103];
const {lerp,smoothstep}=THREE.MathUtils;

// Read top surfaces in the actual boundary strip and its existing visual
// extensions. The exterior has no entry in the spatial or picking indexes.
function edgeSurface(packet){
  const [west,north,east,south]=packet.bounds;
  const cells=new Map(), tile=6;
  const innerBand=packet.cte?.grid.cellMeters??.11;
  for(const kind of landKeys){
    const p=packet.surfaces[kind]??[];
    for(let i=0;i<p.length;i+=9){
      const ax=p[i],ay=p[i+1],az=p[i+2];
      const ux=p[i+3]-ax,uy=p[i+4]-ay,uz=p[i+5]-az;
      const vx=p[i+6]-ax,vy=p[i+7]-ay,vz=p[i+8]-az;
      const left=ax+Math.min(0,ux,vx),right=ax+Math.max(0,ux,vx);
      const top=az+Math.min(0,uz,vz),bottom=az+Math.max(0,uz,vz);
      if(left>west+innerBand&&right<east-innerBand&&top>north+innerBand&&bottom<south-innerBand)continue;
      const determinant=ux*vz-uz*vx;
      if(Math.abs(determinant)<1e-8)continue;
      const normal=new THREE.Vector3(uz*vy-uy*vz,determinant,uy*vx-ux*vy).normalize();
      if(normal.y<0)normal.negate();
      const triangle={ax,ay,az,ux,uy,uz,vx,vy,vz,inverse:1/determinant,kind,normal};
      for(let x=Math.floor(left/tile);x<=Math.floor(right/tile);x++){
        for(let z=Math.floor(top/tile);z<=Math.floor(bottom/tile);z++){
          const index=x+','+z;
          const bucket=cells.get(index);
          if(bucket)bucket.push(triangle);
          else cells.set(index,[triangle]);
        }
      }
    }
  }
  return (x,z)=>{
    let land=-Infinity,water=-Infinity,kind='grass',normal;
    for(const t of cells.get(Math.floor(x/tile)+','+Math.floor(z/tile))??[]){
      const dx=x-t.ax,dz=z-t.az;
      const u=(dx*t.vz-dz*t.vx)*t.inverse,v=(t.ux*dz-t.uz*dx)*t.inverse;
      if(u<-.0001||v<-.0001||u+v>1.0001)continue;
      const y=t.ay+t.uy*u+t.vy*v;
      if(t.kind==='water')water=Math.max(water,y);
      else if(y>land){land=y;kind=t.kind;normal=t.normal;}
    }
    return {land,water,kind,normal};
  };
}

function ridges(bounds,stage){
  const [west,north,east,south]=bounds;
  const cx=(west+east)/2,cz=(north+south)/2;
  const scale=stage===5?1.22:stage===8?.90:1;
  // Crest points are [x,z, height, left flank width, right flank width].
  // Spurs start on the parent crest and lose both height and breadth downhill.
  return [
    [west,cz,.96,[[-66,-48,3,20,23],[-55,-33,11,24,28],[-47,-22,16,26,31],
      [-41,-11,23,23,24],[-45,-4,15,25,27],[-43,8,20,23,29],
      [-49,18,13,23,31],[-57,30,12,29,32],[-65,48,3,23,28]]],
    [west,cz,1.16,[[-41,-11,23,13,18],[-31,-7,16,12,16],[-25,-15,10,13,17],[-14,-18,2,11,13]]],
    [west,cz,1.29,[[-43,8,20,15,17],[-36,15,14,13,19],[-28,19,9,12,16],[-16,28,2,10,13]]],
    [west,cz,1.18,[[-57,30,12,16,18],[-44,37,10,13,17],[-30,39,4,13,15],[-24,50,1,9,11]]],
    [cx,north,1.18,[[-54,-62,4,28,22],[-43,-54,15,31,27],[-29,-47,10,23,33],
      [-12,-51,14,33,24],[7,-45,9,22,30],[22,-31,3,21,24]]],
    [cx,north,1.25,[[-29,-47,10,17,13],[-19,-34,8,13,13],[-10,-26,4,10,10],[-1,-17,1,10,8]]],
    [east,cz,1.08,[[55,-57,4,22,27],[43,-43,12,29,22],[39,-26,17,24,30],
      [48,-16,12,21,33],[53,-2,11,23,28],[51,13,3,24,27]]],
    [east,cz,1.20,[[39,-26,17,14,17],[32,-16,12,12,14],[32,2,8,10,19],[17,14,1,14,12]]],
    [east,south,1.18,[[62,18,3,21,31],[55,31,12,21,27],[42,45,15,25,23],
      [26,48,10,27,19],[15,57,4,20,25]]],
    [cx,south,1.27,[[-52,54,3,27,24],[-35,48,9,24,30],[-17,48,12,19,23],
      [-5,45,7,21,22],[5,27,2,19,13]]],
  ].map(([ox,oz,profile,points])=>({
    profile,
    segments:points.slice(1).map(([bx,bz,bh,bl,br],i)=>{
      const [ax,az,ah,al,ar]=points[i],dx=bx-ax,dz=bz-az;
      return {x:ox+ax,z:oz+az,dx,dz,inverse:1/(dx*dx+dz*dz),
        h0:ah*scale,h1:bh*scale,al,ar,bl,br};
    }),
  }));
}

function mountainHeight(ranges,x,z){
  let mass=0;
  for(const {profile,segments} of ranges){
    let nearest=Infinity,crest=0,width=0;
    for(const s of segments){
      const dx=x-s.x,dz=z-s.z;
      const t=THREE.MathUtils.clamp((dx*s.dx+dz*s.dz)*s.inverse,0,1);
      const u=dx-t*s.dx,v=dz-t*s.dz,distance=u*u+v*v;
      if(distance>=nearest)continue;
      nearest=distance;
      crest=lerp(s.h0,s.h1,lerp(t,t*t*(3-2*t),.20));
      width=dx*s.dz-dz*s.dx<0?lerp(s.al,s.bl,t):lerp(s.ar,s.br,t);
    }
    if(nearest>=width*width)continue;
    const r=Math.sqrt(nearest)/width;
    const flank=((r+.035)**profile-.035**profile)/(1.035**profile-.035**profile);
    const height=crest*(1-flank)**1.24;
    // A shallow union at junctions softens the join without filling the valleys.
    const overlap=Math.max(0,1-Math.abs(mass-height));
    mass=Math.max(mass,height)+overlap*overlap*.22*Math.min(1,mass,height);
  }
  return mass;
}


function apronGeometry(sample,ranges,side,other,outward,flip,cellMeters,valleyDepth=0){
  const segments=Math.round((side[1]-side[0])/(cellMeters??1.65)), stride=segments+1;
  const positions=[], weights=[], edgeProfile=[], indices=[];
  const coord=(t,d)=>{
    const s=lerp(side[0],side[1],t)+(2*t-1)*d;
    const v=other+outward*d;
    return flip?[v,s]:[s,v];
  };
  const edges=Array.from({length:stride},(_,i)=>{
    const [x,z]=coord(i/segments,0), inner=coord(i/segments,-.07);
    const edge=sample(x,z), near=sample(...inner);
    const ground=Number.isFinite(edge.land)?edge.land:Number.isFinite(near.land)?near.land:-valleyDepth;
    const kind=Number.isFinite(edge.land)?edge.kind:near.kind;
    return {seam:ground,ground:Math.min(ground,edge.water>ground-.28?edge.water-.24:Infinity),
      grade:Number.isFinite(near.land)?THREE.MathUtils.clamp((ground-near.land)/.07,-.32,.32):0,
      normal:edge.normal??near.normal,
      stone:['rock','cliff','bank','stairs'].includes(kind)?1:0,
      track:['path','pathEdge','ramp','dirt'].includes(kind)?1:0,
      channel:edge.water>ground-.28};
  });
  // Narrow channels widen into the valley as their existing long banks recede.
  const channels=edges.flatMap((edge,i)=>edge.channel?[i/segments]:[]);
  for(const d of rows)for(let i=0;i<=segments;i++){
    const t=i/segments,[x,z]=coord(t,d), edge=edges[i];
    const fall=smoothstep(d,0,29), rise=smoothstep(d,7.5,28);
    const tail=smoothstep(d,65,103);
    const grove=reliefNoise(x*.081+14,z*.081-6);
    const variation=reliefNoise(x*.053-8,z*.047+11);
    const channelNear=channels.reduce((value,center)=>Math.max(value,
      1-smoothstep(Math.abs(t-center),.025,.095)),0);
    const valley=channelNear*smoothstep(t,0,.10)*(1-smoothstep(t,.90,1));
    const mass=mountainHeight(ranges,x,z);
    const localRise=mass*(.90+variation*.17)+(grove-.46)*(1.15+mass*.095);
    const continuation=edge.ground+edge.grade*Math.min(d,2.7)*(1-smoothstep(d,2.7,8.7));
    let y=lerp(continuation,-.45,fall)-(.003+smoothstep(d,1.1,12)*.90);
    y+=rise*lerp(localRise,-1.85,valley*.88);
    y=lerp(y,-11+variation*4,tail);
    // Beyond an open precipice, carry the drop into the foothills.
    // At a water outlet keep the authored bank and channel elevation.
    if(valleyDepth){
      // Spread the negative relief along the rim as the foothills recede.
      // Interpolating a binary edge mask would extrude the last cell into
      // kilometre-like straight walls. Keep the first row at the exact seam.
      let abyss=0;
      for(let k=-10;k<=10;k++){
        const neighbor=edges[THREE.MathUtils.clamp(i+k,0,segments)];
        abyss+=smoothstep(-neighbor.seam,2,valleyDepth*.55)*(11-Math.abs(k))/121;
      }
      const spread=smoothstep(d,0,12);
      const depth=lerp(smoothstep(-edge.seam,2,valleyDepth*.55),smoothstep(abyss,.02,.74),spread);
      const descent=depth*(1-smoothstep(d,22,73));
      const basin=lerp(edge.seam,-valleyDepth,smoothstep(d,0,12));
      y=lerp(y,Math.min(y,basin+(variation-.5)*9*rise+localRise*rise*.59),descent);
    }
    const existing=sample(x,z);
    if(d>0)y=Math.min(y,existing.land===-Infinity?Infinity:existing.land-.09,
      existing.water===-Infinity?Infinity:existing.water-.23);
    if(cellMeters&&d===0)y=edge.seam;
    positions.push(x,y,z);
    weights.push(grove,fall,valley*rise);
    edgeProfile.push(d,edge.stone,edge.track);
  }
  // Let the light pick out the slope of each spur across a smooth shared mesh.
  const reverse=flip?outward<0:outward>0;
  for(let j=0;j<rows.length-1;j++)for(let i=0;i<segments;i++){
    const a=j*stride+i,b=a+1,c=a+stride,e=c+1;
    if(reverse)indices.push(a,c,b,b,c,e);
    else indices.push(a,b,c,b,e,c);
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('surfaceMix',new THREE.Float32BufferAttribute(weights,3));
  geometry.setAttribute('edgeProfile',new THREE.Float32BufferAttribute(edgeProfile,3));
  geometry.setIndex(indices);
  geometry.userData.reverse=reverse;
  geometry.computeVertexNormals();
  if(cellMeters){
    const attr=geometry.getAttribute('normal'),normal=new THREE.Vector3();
    for(let i=0;i<stride;i++){
      const edge=edges[i].normal;
      if(!edge||edge.y<.18)continue;
      for(let row=0;row<3;row++){
        const index=row*stride+i;
        normal.fromBufferAttribute(attr,index).lerp(edge,1-smoothstep(rows[row],0,3)).normalize();
        attr.setXYZ(index,normal.x,normal.y,normal.z);
      }
    }
  }
  geometry.computeBoundingSphere();
  return geometry;
}

function cteContinuation(ground){
  const source=ground.material,material=source.clone();
  material.transparent=true;
  material.depthWrite=false;
  material.polygonOffset=true;
  material.polygonOffsetFactor=-1;
  material.polygonOffsetUnits=-1;
  material.customProgramCacheKey=()=>source.customProgramCacheKey()+'-horizon';
  material.onBeforeCompile=function(shader,renderer){
    source.onBeforeCompile.call(this,shader,renderer);
    shader.vertexShader='attribute vec3 edgeProfile; varying float vApronDistance;\n'+
      shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nvApronDistance=edgeProfile.x;');
    shader.fragmentShader='varying float vApronDistance;\n'+shader.fragmentShader
      .replace('vec2 local=(world-honroPaintWorld.xy)/honroPaintWorld.z;',
        'vec2 local=clamp((world-honroPaintWorld.xy)/honroPaintWorld.z,vec2(.001),honroPaintGrid.xy-.001);')
      .replace('#include <opaque_fragment>',`
        float fadeNoise=honroGroundNoise(vHonroSurface.xz*.31)*4.;
        diffuseColor.a*=1.-smoothstep(3.,15.,vApronDistance+fadeNoise);
        #include <opaque_fragment>
      `);
  };
  return material;
}

function addCteContinuation(group,slope,ground,material,art){
  const columns=slope.attributes.position.count/rows.length;
  const end=rows.findIndex(distance=>distance>=15);
  const geometry=new THREE.BufferGeometry();
  for(const name of ['position','normal','edgeProfile']){
    const {array,itemSize}=slope.getAttribute(name);
    geometry.setAttribute(name,new THREE.BufferAttribute(array.slice(0,columns*(end+1)*itemSize),itemSize));
  }
  const position=geometry.getAttribute('position');
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(terrainUV(position.array,'cteGround',null,art),2));
  geometry.setIndex(new THREE.BufferAttribute(slope.index.array.slice(0,(columns-1)*end*6),1));
  const mesh=new THREE.Mesh(geometry,material);
  mesh.onBeforeRender=ground.onBeforeRender;
  applyShadowPolicy(mesh,'receiver');
  mesh.raycast=()=>{};
  mesh.name='CTE material continuation';
  group.add(mesh);
}

function canopyHull(){
  const outline=[[1,0],[.45,.74],[-.47,.81],[-.90,.04],[-.29,-.83],[.52,-.70]];
  const vertices=[], colors=[], indices=[];
  // The two offset crowns overlap above ground and share the baked foliage.
  for(const [ox,oz,radius,height] of [[-.33,.07,1,.88],[.60,-.17,.74,.56]]){
    const base=vertices.length/3;
    for(let ring=0;ring<2;ring++)for(const [x,z] of outline){
      const scale=radius*(ring?.71:1);
      vertices.push(ox+x*scale+(ring?.13:0),ring?height*.49:-.32,oz+z*scale);
      colors.push(ring?.87:.40,1,-1);
    }
    const apex=vertices.length/3;
    vertices.push(ox-.14,height,oz+.09);
    colors.push(1,1,-1);
    for(let i=0;i<outline.length;i++){
      const a=base+i,b=base+(i+1)%outline.length,c=a+outline.length,d=b+outline.length;
      indices.push(a,c,b,b,c,d,apex,d,c);
    }
  }
  const result=new THREE.BufferGeometry();
  result.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  result.setAttribute('surfaceMix',new THREE.Float32BufferAttribute(colors,3));
  result.setAttribute('edgeProfile',new THREE.Float32BufferAttribute(
    Array.from({length:vertices.length/3},()=>[103,0,0]).flat(),3));
  result.setIndex(indices);
  result.computeVertexNormals();
  return result;
}

function placeCanopies(slope,hull,material){
  const {position,normal,surfaceMix}=slope.attributes;
  const columns=position.count/rows.length, plants=[];
  const point=new THREE.Vector3(),sum=new THREE.Vector3(),part=new THREE.Vector3();
  for(let row=1;row<rows.length-1;row++){
    if(rows[row]<12||rows[row]>58)continue;
    for(let col=2;col<columns-2;col++){
      const i=row*columns+col;
      const n=normal.getY(i), wet=surfaceMix.getZ(i), grove=surfaceMix.getX(i);
      if(n<.70||wet>.27||grove<.44||position.getY(i)<2.5)continue;
      const x=position.getX(i),z=position.getZ(i);
      const seed=reliefNoise(x*1.97+17,z*2.09-9);
      const outer=smoothstep(rows[row],10,30);
      if(seed<lerp(.97,.83,outer))continue;
      // Interpolate inside an actual triangle on the exterior surface. The
      // hull's bottom sits below it, even on the downhill lip of a grove.
      const diagonal=slope.userData.reverse;
      const indices=diagonal?[i,i+columns,i+1]:[i,i+1,i+columns];
      const a=.13+.21*seed,b=.14+.26*reliefNoise(x*.77,z*1.41);
      point.fromBufferAttribute(position,indices[0]).multiplyScalar(1-a-b);
      sum.fromBufferAttribute(position,indices[1]);part.fromBufferAttribute(position,indices[2]);
      point.addScaledVector(sum,a).addScaledVector(part,b);
      if(plants.some(p=>p.at.distanceToSquared(point)<20))continue;
      const scale=(1.07+reliefNoise(x*.071-4,z*.083+11)*1.21)*lerp(.52,1,outer);
      plants.push({at:point.clone(),scale,yaw:seed*108});
      if(plants.length>=31)break;
    }
    if(plants.length>=31)break;
  }
  if(!plants.length)return null;
  const batch=new THREE.InstancedMesh(hull,material,plants.length);
  const transform=new THREE.Object3D();
  for(const [i,{at,scale,yaw}] of plants.entries()){
    transform.position.copy(at);
    transform.scale.setScalar(scale);
    transform.rotation.y=yaw;
    transform.updateMatrix();
    batch.setMatrixAt(i,transform.matrix);
  }
  batch.raycast=()=>{};
  batch.computeBoundingSphere();
  batch.name='Forest crown groups';
  return batch;
}


const vertexShader=`
attribute vec3 surfaceMix, edgeProfile;
varying vec3 point, surfaceNormal, blend, nearSurface;
varying float viewDepth;
void main(){
  vec4 local=vec4(position,1.);
  vec3 localNormal=normal;
  #ifdef USE_INSTANCING
    local=instanceMatrix*local;
    localNormal=mat3(instanceMatrix)*localNormal;
  #endif
  point=(modelMatrix*local).xyz;
  surfaceNormal=mat3(modelMatrix)*localNormal;
  blend=surfaceMix;
  nearSurface=edgeProfile;
  vec4 eye=modelViewMatrix*local;
  viewDepth=-eye.z;
  gl_Position=projectionMatrix*eye;
}
`;
const fragmentShader=`
uniform vec3 ridgeTint,ridgeShade,ridgeMist,lightTint,lightDirection;
uniform sampler2D clouds,grassMap,trackMap,stoneMap,canopyAlbedo,canopyDetail;
uniform bool forestReady;
uniform vec3 grassTint,trackTint,stoneTint,fillSky,fillEarth,displayAir,displayMist;
uniform vec3 nearFrequency;
uniform vec2 fogDepth;
uniform vec4 weatherSky;
uniform float keyStrength;
varying vec3 point,surfaceNormal,blend,nearSurface;
varying float viewDepth;
void main(){
  vec3 normal=normalize(surfaceNormal);
  vec2 uv=point.xz;
  float shape=texture2D(clouds,uv*.044+vec2(.2,.1)).r;
  // Paint wide folds down the face and keep the smaller brushwork in the canopy.
  vec2 crease=vec2(dot(uv,vec2(.79,.61))*.087,dot(uv,vec2(-.61,.79))*.028-point.y*.031);
  float wash=smoothstep(.25,.62,texture2D(clouds,crease).r);
  float face=dot(normal,lightDirection)*.5+.5;
  float steep=1.-max(normal.y,0.);
  float crest=smoothstep(3.,12.,point.y);
  float stone=smoothstep(.12,.40,steep+(shape-.39)*.41)*crest;
  bool crownHull=blend.z<0.;
  if(crownHull)stone=0.;
  float forest=crownHull?1.:smoothstep(.30,.66,blend.x*.62+shape*.51);
  vec3 shade=mix(ridgeShade,ridgeTint,clamp(face*.67+forest*.37,0.,1.));
  vec3 rock=mix(ridgeTint,ridgeMist,.34)*(.55+face*.39+wash*.46);
  vec3 land=mix(shade*(.68+forest*.54)*(.72+wash*.42),rock,stone);
  land=mix(land,land*(lightTint*.5+vec3(.63)),face*.35);
  float distanceToEye=distance(point,cameraPosition);

  float wet=max(0.,blend.z);
  float wooded=forest*(1.-stone)*smoothstep(.14,.49,blend.y)*(1.-.94*wet);
  float canopyStrength=wooded*(1.-smoothstep(70.,145.,distanceToEye));
  if(forestReady && canopyStrength>.022){
    vec2 across=vec2(.926,.378), uphill=vec2(-.378,.926);
    vec2 crownUV=vec2(dot(uv,across),dot(uv,uphill))*.04166667;
    crownUV+=vec2(shape*.28,wash*.11);
    vec4 albedo=texture2D(canopyAlbedo,crownUV);
    vec3 detail=texture2D(canopyDetail,crownUV).rgb;
    vec3 east=vec3(across.x,0.,across.y), south=vec3(uphill.x,0.,uphill.y);
    vec3 tangent=normalize(east-normal*dot(normal,east));
    vec3 bitangent=normalize(south-normal*dot(normal,south)-tangent*dot(tangent,south));
    vec2 folds=(detail.rg*2.-1.)*.35;
    float crownLight=dot(normalize(normal+tangent*folds.x+bitangent*folds.y),lightDirection)*.5+.5;
    vec3 canopy=mix(ridgeShade*.70,ridgeTint*.97,crownLight);
    canopy*=(.35+albedo.g*2.34)*mix(.52,1.08,detail.b);
    canopy=mix(canopy,canopy*(lightTint*.39+vec3(.70)),crownLight*.30);
    vec3 between=land*mix(.51,.79,detail.b);
    land=mix(land,mix(between,canopy,albedo.a),clamp(canopyStrength*1.22,0.,1.));
  }
  if(crownHull)land*=.71+.24*blend.x;
  float fog=smoothstep(fogDepth.x,fogDepth.y,viewDepth);
  float mist=clamp(smoothstep(18.,141.,distanceToEye)*.61+fog*weatherSky.z*.36+
    wet*smoothstep(10.,76.,distanceToEye)*.18,0.,.94);
  vec3 color=mix(linearToOutputTexel(vec4(land,1.)).rgb,displayMist,mist);
  if(nearSurface.x<19. && nearFrequency.x>0.){
    vec3 ground=texture2D(grassMap,uv*nearFrequency.x).rgb*grassTint;
    if(nearSurface.y>.001)ground=mix(ground,texture2D(stoneMap,uv*nearFrequency.z).rgb*stoneTint,nearSurface.y);
    if(nearSurface.z>.001)ground=mix(ground,texture2D(trackMap,uv*nearFrequency.y).rgb*trackTint,nearSurface.z);
    vec3 irradiance=mix(fillEarth,fillSky,normal.y*.5+.5)+lightTint*keyStrength*max(0.,dot(normal,lightDirection));
    ground*=irradiance*.31830989*(.88+.17*shape);
    #ifdef TONE_MAPPING
      ground=toneMapping(ground);
    #endif
    // Three r179 tone maps and converts lit surfaces before fog. Apply the
    // same output-space mix at the seam with the painted outer foothills.
    vec3 displayGround=linearToOutputTexel(vec4(ground,1.)).rgb;
    color=mix(mix(displayGround,displayAir,fog),color,smoothstep(0.,19.,nearSurface.x));
  }
  gl_FragColor=vec4(color,1.);
}
`;

export function buildWorldHorizon(world,packet,stage,sky,ground,art,textures){
  const [west,north,east,south]=packet.bounds;
  const sample=edgeSurface(packet), ranges=ridges(packet.bounds,stage);
  const grass=ground?.material;
  const continuation=packet.cte&&grass?.map?cteContinuation(ground):null;
  const keys=['ridgeTint','ridgeShade','ridgeMist','lightTint','lightDirection','clouds','canopyAlbedo','canopyDetail','forestReady','weatherSky'];
  const uniforms=Object.fromEntries(keys.map(key=>[key,sky[key]]));
  uniforms.grassMap={value:grass?.map??null};
  uniforms.grassTint={value:grass?.color??new THREE.Color(0xffffff)};
  uniforms.trackMap={value:textures?.get('cc0-track-color')??grass?.map??null};
  uniforms.stoneMap={value:textures?.get('cc0-granite-color')??grass?.map??null};
  uniforms.trackTint={value:new THREE.Color(art?.materialFinish?0xd4cec8:0xd5c8b1)};
  uniforms.stoneTint={value:new THREE.Color(art?.materialFinish?0xc6c9cf:0xc9cbc2)};
  uniforms.nearFrequency={value:grass?.map?new THREE.Vector3(art?artFrequency.forest:.45,
    art?artFrequency.track:.68,art?artFrequency.granite:.66):new THREE.Vector3()};
  uniforms.fillSky={value:new THREE.Color()};
  uniforms.fillEarth={value:new THREE.Color()};
  uniforms.fogDepth={value:new THREE.Vector2(28,106)};
  uniforms.keyStrength={value:1.93};
  uniforms.displayAir={value:new THREE.Color()};
  uniforms.displayMist={value:new THREE.Color()};
  const material=new THREE.ShaderMaterial({uniforms,vertexShader,fragmentShader,toneMapped:true});
  const group=new THREE.Group();
  group.name='Outer valleys and foothills';
  const corners=new Map(),slopes=[];
  const hull=sky.forestReady.value?canopyHull():null;
  for(const [side,other,outward,flip] of [
    [[west,east],north,-1,false],[[west,east],south,1,false],
    [[north,south],west,-1,true],[[north,south],east,1,true],
  ]){
    const geometry=apronGeometry(sample,ranges,side,other,outward,flip,packet.cte?.grid.cellMeters,
      THREE.MathUtils.clamp(Number(packet.environment?.valleyDepth)||0,0,120));
    const {position,normal}=geometry.attributes;
    const columns=position.count/rows.length;
    for(let row=0;row<rows.length;row++)for(const column of [0,columns-1]){
      const i=row*columns+column;
      const key=position.getX(i)+','+position.getZ(i);
      const neighbor=corners.get(key);
      if(!neighbor)corners.set(key,{normal,i});
      else {
        const v=new THREE.Vector3().fromBufferAttribute(normal,i)
          .add(new THREE.Vector3().fromBufferAttribute(neighbor.normal,neighbor.i)).normalize();
        normal.setXYZ(i,v.x,v.y,v.z);
        neighbor.normal.setXYZ(neighbor.i,v.x,v.y,v.z);
      }
    }
    const mesh=new THREE.Mesh(geometry,material);
    mesh.raycast=()=>{};
    group.add(mesh);
    slopes.push(geometry);
    const groves=hull&&placeCanopies(geometry,hull,material);
    if(groves)group.add(groves);
  }
  if(continuation)for(const slope of slopes)addCteContinuation(group,slope,ground,continuation,art);
  world.add(group);
  return {
    look(hemisphere,sun,colorSpace){
      world.fog.color.getRGB(uniforms.displayAir.value,colorSpace);
      sky.ridgeMist.value.getRGB(uniforms.displayMist.value,colorSpace);
      uniforms.fillSky.value.copy(hemisphere.color).multiplyScalar(hemisphere.intensity);
      uniforms.fillEarth.value.copy(hemisphere.groundColor).multiplyScalar(hemisphere.intensity);
      uniforms.keyStrength.value=sun.intensity;
    },
    fogRange(near,far){uniforms.fogDepth.value.set(near,far);},
    show(open){group.visible=open;},
    detach(){group.removeFromParent();},
    dispose(){
      group.removeFromParent();
      for(const mesh of group.children){
        if(mesh.isInstancedMesh)mesh.dispose();
        else mesh.geometry.dispose();
      }
      hull?.dispose();
      continuation?.dispose();
      material.dispose();
    },
  };
}
