import {through} from '../steps.mjs';
import {textureScale} from './options.mjs';
import {THREE,GLTFLoader,MeshoptDecoder} from '../../characters/world-api.mjs';
import {fbm,seeded} from './ground.mjs';
import {foliageMaterial,wind,TREADS} from './foliage.mjs';
import {dressMaterial} from './props.mjs';
import {grassKinds,grassMaterial,grassPatch,slivers} from './grass.mjs';
import {detailLevel} from '../graphics-settings.mjs';
import {cropKinds,cropMaterial,cropPatch,isCrop} from './act1/crops.mjs';

const {smoothstep,clamp,lerp}=THREE.MathUtils;
export const far=52;
const near=9,cell=6,herbs=26;
// Past this a grass blade is narrower than a pixel and its bend about one: a single triangle draws it.
const sliver=22;

function picturesOf(root){
  const sources=new Set();
  root.traverse(o=>{
    if(o.isMesh)for(const m of [o.material].flat())for(const v of Object.values(m))
      if(v?.isTexture&&v.source?.data)sources.add(v.source);
  });
  return sources;
}
// Only at final field eviction. A GL context loss or a rest-to-battle
// handoff still needs the decoded pictures for the next upload.
export function releasePictures(sets){
  if(THREE.Cache.enabled)return;
  const seen=new Set();
  for(const set of sets)if(set?.scene)for(const {data} of picturesOf(set.scene)){
    if(!seen.has(data)){data.close?.();seen.add(data);}
  }
}
async function slim(root,pictures){
  for(const source of picturesOf(root)){
    const image=source.data;
    if(image.width<=512)continue;
    source.data=await createImageBitmap(image,{resizeWidth:Math.round(image.width*pictures),resizeHeight:Math.round(image.height*pictures),resizeQuality:'medium',premultiplyAlpha:'none',colorSpaceConversion:'none'});
    source.needsUpdate=true;image.close?.();
  }
}
// A burst of embedded image decodes can exhaust the browser's bitmap pool.
// Retry only failed blobs, one at a time, before Three replaces them with null.
let retry=Promise.resolve();
export function loadModels(name){
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  let failed;
  loader.register(({textureLoader:images})=>{
    if(images.isImageBitmapLoader){
      const read=images.load.bind(images);
      images.load=(url,ok,progress,error)=>read(url,ok,progress,cause=>{
        if(!url.startsWith('blob:')||cause?.name==='AbortError')return error(cause);
        retry=retry.then(()=>new Promise((resolve,reject)=>read(url,resolve,progress,reject)))
          .then(ok,e=>{failed=e;URL.revokeObjectURL(url);error(e);});
      });
    }
    return {name:'HonroSceneryImages'};
  });
  return loader.loadAsync(new URL('../../assets/rebirth/'+name,import.meta.url).href).then(async gltf=>{
    if(failed){releasePictures([gltf]);throw failed;}
    const pictures=textureScale();
    if(pictures<1)await slim(gltf.scene,pictures);
    const models=new Map();
    gltf.scene.traverse(o=>{
      const match=o.isMesh||o.isGroup?/^(.+)__lod(\d)$/.exec(o.name):null;
      if(!match)return;
      const parts=o.isMesh?[o]:o.children.filter(c=>c.isMesh);
      (models.get(match[1])??models.set(match[1],[]).get(match[1]))[+match[2]]=parts.map(({geometry,material})=>({geometry,material}));
    });
    models.scene=gltf.scene;
    return models;
  });
}

// Low plants and litter for everywhere a player or camera comes close. Fixed
// instance buffers are refilled from per-cell rows as the view moves.
/** `spring:{at:[x,y],radius}`: nothing has fallen there yet, and nothing is dead. */
export const createCover=(...input)=>through(coverSteps(...input));
export function* coverSteps(models,ground,packet,spatial,{spring}={}){
  const group=new THREE.Group();group.name='REBIRTH cover';
  const kinds=[...models.keys()].filter(k=>models.get(k)[0]&&!k.startsWith('grass_'));
  const blades=[...grassKinds,...cropKinds].flatMap(k=>[k+'_0',k+'_1',k+'_2']);
  const pick=(prefix,r)=>{const list=kinds.filter(k=>k.startsWith(prefix));return list[Math.min(list.length-1,(r*list.length)|0)];};
  const cells=new Map(),matrix=new THREE.Matrix4(),q=new THREE.Quaternion(),lean=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0),n=new THREE.Vector3(),scale=new THREE.Vector3(),at=new THREE.Vector3();
  const [px0,py0,px1,py1]=ground.play;
  const solid=[];
  for(const p of packet.placements??[]){
    const r=/^(pine_|naru)/.test(p.asset)?.34:/^(hut|shed|tavern-daybed)$/.test(p.asset)?1.9:/^(fern|mountain-grass|shrub)/.test(p.asset)?.12:p.radius??0;
    if(r>.1)solid.push([p.x,p.y,r]);
  }
  const buckets=new Map();
  for(const s of solid){const k=(s[0]/4|0)+','+(s[1]/4|0);(buckets.get(k)??buckets.set(k,[]).get(k)).push(s);}
  const blocked=(x,y,pad)=>{
    const i=x/4|0,j=y/4|0;
    for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++)for(const [sx,sy,r] of buckets.get((i+a)+','+(j+b))??[])if((x-sx)**2+(y-sy)**2<(r+pad)**2)return true;
    return false;
  };
  let count=0;
  function put(kind,x,y,size,yaw,h,tilt=.8){
    if(!kind||ground.sea&&h<ground.sea.top+.25&&!/^(reed|samphire|pebbles)/.test(kind))return;
    if(spring&&/^(leaves|needles|twigs|mushroom|stump|log|fernlet)/.test(kind)&&Math.hypot(x-spring.at[0],y-spring.at[1])<spring.radius)return;
    ground.normalAt(x,y,n);
    lean.setFromUnitVectors(up,n.lerp(up,1-tilt).normalize());
    q.setFromAxisAngle(up,yaw).premultiply(lean);
    // What the wind and the trees dropped lies on the soil; everything rooted stands in it.
    matrix.compose(at.set(x,h+(/^(leaves|needles|twigs)/.test(kind)?.006:/^pebbles/.test(kind)?-.016*size:-.012),y),q,scale.set(size,size*(.85+.3*((yaw*7.3)%1)),size));
    const key=Math.floor(x/cell)+','+Math.floor(y/cell);
    let row=cells.get(key);
    if(!row)cells.set(key,row={rows:new Map(),sphere:new THREE.Sphere(new THREE.Vector3((Math.floor(x/cell)+.5)*cell,h,(Math.floor(y/cell)+.5)*cell),cell*.82),low:h,high:h});
    row.low=Math.min(row.low,h);row.high=Math.max(row.high,h);
    (row.rows.get(kind)??row.rows.set(kind,[]).get(kind)).push(...matrix.elements);
    count++;
  }
  const spacing=.40,{still}=ground;
  const x0=ground.yard?Math.min(px0,ground.yard.x-16):px0-3,x1=px1+3,y0=py0-3,y1=ground.yard?Math.max(py1,82):py1+3;
  for(let j=0;j*spacing<y1-y0;j++)for(let i=0;i*spacing<x1-x0;i++){
    if(!(i&31))yield;
    const r0=seeded(i,j,101),r1=seeded(i,j,102),r2=seeded(i,j,103),r3=seeded(i,j,104);
    const x=x0+(i+r0)*spacing,y=y0+(j+r1)*spacing;
    const field=x>px0-3&&y>py0-3&&x<px1+3&&y<py1+3;
    const road=ground.road(x,y),yard=!ground.yard?Infinity:Math.hypot(x-ground.yard.x,y-ground.yard.y);
    if(!field&&road>10&&yard>15)continue;
    // Nothing grows or lies in water one looks into for what stands above it.
    if(still&&ground.height(x,y)<still.level+.03&&((x-still.at[0])/still.half[0])**2+((y-still.at[1])/still.half[1])**2<1.12)continue;
    const soil=ground.soil(x,y),stone=ground.stone(x,y),damp=ground.damp(x,y),open=ground.open(x,y);
    const clump=fbm(x*.33+4,y*.33-8,3,121),drift=fbm(x*.17-6,y*.17+2,3,131);
    ground.normalAt(x,y,n);
    if(n.y<.5)continue;
    const steep=1-smoothstep(n.y,.56,.80);
    if(blocked(x,y,.05))continue;
    let h=ground.height(x,y);
    if(field){
      const top=spatial.collision.sampleSupport(x,y);
      if(top?.kind!=='ground')continue;
      if(ground.free(x,y)<=0)h=top.z;
    }
    // Sown ground carries its own rows and nothing else.
    let sown=field&&n.y>.94&&road>.5&&ground.crop(x,y);if(sown&&road<(sown.way??.5))sown=null;
    if(sown){
      const cx=x0+(i+.5)*spacing+(r0-.5)*.05,cy=y0+(j+.5)*spacing+(r1-.5)*.05;
      put(sown.kind+'_'+((r2*3)|0),cx,cy,(.90+.22*r3)*(sown.high??1),(r1-.5)*.35+(r2>.5?Math.PI:0),ground.height(cx,cy),.95);
      continue;
    }
    // The banks between two fields are kept mown.
    const mown=field&&ground.crop(x,y)?.poly!=null;
    // Trodden soil keeps only what the wind has brought.
    const wear=soil*(1-.35*r3),bare=Math.max(stone,steep*.8);
    const lush=clamp((1-wear*1.35)*(1-bare*.9),0,1);
    // Overhanging tufts and stones break the brink of every bank.
    const here=ground.height(x,y),round=[ground.height(x+.7,y),ground.height(x-.7,y),ground.height(x,y+.7),ground.height(x,y-.7)],drop=here-Math.min(...round);
    // A lip is where the ground turns over, not every place on a slope: there ferns hang in company, elsewhere the rock stays rock.
    const lip=smoothstep(drop-.85*Math.max(0,Math.max(...round)-here),.16,.42),company=Math.max(lip*.7,smoothstep(fbm(x*.42+17,y*.42-3,2,141),.54,.64));
    const brink=smoothstep(drop,.26,.55)*(.5+.5*lip)*smoothstep(road,.4,.9)*(1-.8*wear);
    const yaw=r2*6.283,size=.8+.55*r3;
    const p=r1*.999+.0005,dice=seeded(i,j,105);
    if(dice<lush*(.42+.85*smoothstep(clump,.34,.60))*(.55+.5*open)){
      const taste=seeded(i,j,106);
      if(open<.55&&taste<.16)put(pick('fernlet',r0),x,y,size,yaw,h,.6);
      else if(taste>.965)put(pick('forb',r0),x,y,size,yaw,h,.6);
    }
    // One continuous coat. Growth thins at trodden edges and under dense crowns
    // and rises where drifts were never walked.
    // Under a close wood the grass gives out and what the trees drop takes its place.
    const grove=ground.grove?.(x,y)??0,floor=smoothstep(grove,.24,.68);
    const growth=(1-.94*floor)*lush*(.30+.70*smoothstep(open,.12,.62))*(.35+.95*smoothstep(clump,.30,.58));
    if(brink>.25&&seeded(i,j,112)<brink*.8){
      const outward=seeded(i,j,113);
      put((mown?'turf_':outward>.55?'tall_':'meadow_')+((r2*3)|0),x,y,mown?.62+.4*r3:.8+.55*r3,yaw,h,.55);
      if(outward<.34)outward>=.18?put(pick('pebbles',r0),x,y,1+1.1*r3,yaw,h,1):seeded(i,j,115)<company*1.6&&put(pick(outward<.10?'fernlet':'moss',r0),x,y,.7+1.5*r3,yaw,h,1);
    }else if(seeded(i,j,109)<growth*1.25){
      const rise=smoothstep(drift,.42,.66)*smoothstep(growth,.35,.85)*(1-.6*damp);
      const step=seeded(i,j,110)*.5+rise;
      const kind=mown?(step>1.3?'meadow':'turf'):step>1.18?'tall':step>.52?'meadow':'turf';
      put(kind+'_'+((r2*3)|0),x,y,(.72+.5*r3)*(.7+.3*Math.min(1,growth*1.4)),yaw,h,.9);
    }else if(lush>.30&&seeded(i,j,114)<(.24+.38*lush)*(1-.95*floor))put('turf_'+((r2*3)|0),x,y,.46+.26*r3,yaw,h,1);
    const litter=seeded(i,j,107),trees=1-open;
    if(floor>.05&&litter<floor*.62*(1-.55*wear)*(1-bare*.55)){
      const kind=seeded(i,j,116);
      if(kind<.52)put(pick('needles',p),x,y,.95+.75*r2,yaw,h,1);else if(kind<.86)put(pick('leaves',p),x,y,.7+.5*r2,yaw,h,1);else if(kind<.95)put(pick('twigs',r0),x,y,.9+.7*r3,yaw,h,1);else if(kind<.985)put(pick('fernlet',r0),x,y,size,yaw,h,.6);else put(pick('moss',r0),x,y,.9+.9*r3,yaw,h,1);
    }else if(litter<(.035+.20*trees+.05*drift)*(1-.55*wear)*(1-bare*.5))put(pick('leaves',p),x,y,.75+.5*r2,yaw,h,1);
    else if(trees>.55&&wear<.4&&litter>1-.10*trees*(1-bare*.6))put(pick('needles',p),x,y,.8+.5*r2,yaw,h,1);
    const rare=seeded(i,j,108);
    // Loose stone gathers on worn edges, banks and under bare rock.
    if(road>1.3&&seeded(i,j,111)<.006+.10*damp+.07*stone*(1-stone)*4+.016*wear*(1-wear)*4)put(pick('pebbles',r0),x,y,.7+.8*r3,yaw,h,1);
    if(rare<.006*(1-.6*wear))put(pick('twigs',r0),x,y,.8+.5*r3,yaw,h,1);
    else if(rare>.965&&stone+damp>.2&&wear<.4)put(pick('moss',r0),x,y,.9+.8*r3,yaw,h,1);
    else if(rare>.9985&&open<.6&&wear<.3)put(pick('mushroom',r0),x,y,1,yaw,h,.6);
    // Fallen wood only where nobody walks: it never looks like battle cover.
    else if(rare>.9&&rare<.9045&&wear<.05&&!bare&&ground.wild(x,y)>.35)put(pick(rare<.9018?'stump':'log',p),x,y,.8+.5*r3,yaw,h,.85);
  }
  // Nobody treads close to a boulder: growth stands taller there, and leaves,
  // moss and split stone gather in its lee.
  for(const [k,p] of (packet.placements??[]).entries()){
    if(!/^(rock_|schist|bedrock|erratic|washstones)/.test(p.asset))continue;
    const wide=(p.radius??.5)*1.22,ring=Math.round(wide*6.283/.24);
    for(let i=0;i<ring;i++){
      const r0=seeded(i,k,141),r1=seeded(i,k,142),r2=seeded(i,k,143),a=(i+r0)/ring*6.283,d=wide+.02+.26*r1*r1,x=p.x+Math.cos(a)*d,y=p.y+Math.sin(a)*d;
      const soil=ground.soil(x,y),damp=ground.damp(x,y),h=ground.height(x,y);
      if(damp>.55||Math.abs(h-p.z)>1.1)continue;
      const dice=seeded(i,k,144);
      if(dice<.80-.42*soil)put((r2>.55&&soil<.55?'tall_':'meadow_')+((r0*3)|0),x,y,.66+.40*r1,r2*6.283,h,.8);
      else if(dice<.88)put(pick('leaves',r2),x,y,.8+.4*r0,r1*6.283,h,1);
      else if(dice<.95)put(pick('moss',r2),x,y,.8+.5*r0,r1*6.283,h,1);
      else put(pick('pebbles',r2),x,y,.8+.6*r0,r1*6.283,h,1);
    }
  }
  yield;
  for(const row of cells.values()){
    row.sphere.center.y=(row.low+row.high)/2;row.sphere.radius=Math.hypot(cell*.72,(row.high-row.low)/2+.4);
    for(const [k,v] of row.rows)row.rows.set(k,Float32Array.from(v));
  }
  const leaves=new Map(),leafy=source=>{
    let own=leaves.get(source);
    if(!own){
      own=foliageMaterial(source.clone(),{sway:.085,fade:herbs,key:'cover',thin:[1.15,1.05,.55],tint:new THREE.Color(.92,.84,.76)});
      own.name='REBIRTH cover';leaves.set(source,own);
    }
    return own;
  };
  const grass=grassMaterial(far),sowings=new Map(),solids=new Map();
  const sowing=kind=>sowings.get(kind)??sowings.set(kind,cropMaterial(kind,far)).get(kind);
  // Small stones lie in the light of the road; keep them near its own tone.
  const hard=source=>{
    let own=solids.get(source);
    if(!own){own=source.clone();own.userData={...own.userData,rbDressed:false};dressMaterial(own);if(/rock/.test(source.name))own.color.setRGB(1.05,.97,.86);solids.set(source,own);}
    return own;
  };
  const totals=new Map();
  for(const row of cells.values())for(const [k,v] of row.rows)totals.set(k,(totals.get(k)??0)+v.length/16);
  const batches=new Map(),streams=[];
  let distant;
  for(const [kind,total] of totals)batches.set(kind,[0,1,2].map(level=>{
    const blade=blades.includes(kind);
    if(level===2&&(!blade||isCrop(kind.split('_')[0])))return null;
    const wood=!blade&&!/^RB_foliage/.test(models.get(kind)[0][0].material.name),[name,variant]=kind.split('_');
    // The distant stream also absorbs near overflow. Never let new cells
    // entering from one side evict visible roots on the other side.
    const capacity=level?total:Math.min(total,900);
    const geometry=level===2?slivers(distant):isCrop(name)?cropPatch(name,level,+variant):blade?grassPatch(name,level,+variant):(models.get(kind)[level]?.[0]??models.get(kind)[0][0]).geometry;
    if(level===1)distant=geometry;
    const mesh=new THREE.InstancedMesh(geometry,isCrop(name)?sowing(name):blade?grass:(wood?hard:leafy)(models.get(kind)[0][0].material),capacity);
    // The fade scales toward the root. Keep the whole root-centred
    // envelope, not just the original (often offset) bounding sphere.
    if(!geometry.boundingSphere)geometry.computeBoundingSphere();
    const bound=geometry.boundingSphere;
    const radius=bound.radius+bound.center.length();
    const limit=blade?far:/^(moss|needles|twigs|mushroom|pebbles)/.test(kind)?18:herbs;
    // Most instances are inexpensive distant blades. Keep their cell
    // runs intact so a turn does not repack thousands of far matrices.
    const rows=level||isCrop(name)?[]:null;
    const stream={mesh,limit,radius:radius*1.151,tread:isCrop(name)?.32*TREADS:0,rows,used:0,reserved:0,first:Infinity,last:0};
    streams.push(stream);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.count=0;mesh.visible=false;mesh.frustumCulled=false;mesh.receiveShadow=true;mesh.castShadow=false;mesh.raycast=()=>{};
    mesh.name='cover '+kind;group.add(mesh);
    return stream;
  }));
  // Bind each cell to its two existing streams once. No string lookups
  // or Map iterator pairs in the camera's inner loop.
  for(const row of cells.values()){
    const runs=[];
    row.envelope=row.sphere.radius;
    const c=row.sphere.center;
    for(const [kind,data] of row.rows){
      const levels=batches.get(kind);
      runs.push(levels,data);
      const radius=Math.max(levels[0].radius,levels[1].radius);
      for(let j=0;j<data.length;j+=16){
        const distance=Math.hypot(data[j+12]-c.x,data[j+13]-c.y,data[j+14]-c.z);
        const scale=Math.hypot(data[j],data[j+1],data[j+2]);
        row.envelope=Math.max(row.envelope,distance+radius*scale+levels[0].tread);
      }
    }
    row.rows=runs;
  }
  const frustum=new THREE.Frustum(),view=new THREE.Matrix4(),last=new THREE.Matrix4();
  const seen=[],sphere=new THREE.Sphere();
  let shown=0,windLimit=0,quality=0;
  function update(camera){
    if(quality!==detailLevel.value){
      quality=detailLevel.value;
      for(const {mesh} of streams)mesh.geometry.userData.detail?.(quality);
    }
    view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    // foliage.mjs: |push| < 1.4, sway <= .16, blade weight <= .74/.45,
    // and the root transform's Y/X scale ratio <= 1.15. Include gusts
    // even while the camera stands still. Tread-deformed crops opt out.
    const gust=Math.max(1,Math.ceil(Math.abs(wind.rbWind.value.w)));
    if(view.equals(last)&&gust<=windLimit)return;
    windLimit=gust;
    last.copy(view);frustum.setFromProjectionMatrix(view);
    for(const stream of streams)stream.mesh.count=stream.reserved=0;
    const eye=camera.position;
    // Reserve close detail in distance order even behind the viewer.
    seen.length=0;
    for(const row of cells.values()){
      const d=row.sphere.center.distanceTo(eye)-row.sphere.radius;
      if(d>=far)continue;
      sphere.copy(row.sphere);sphere.radius=row.envelope+.55*gust;
      row.inView=frustum.intersectsSphere(sphere);
      if(d<near||row.inView){row.distance=d;seen.push(row);}
    }
    seen.sort((a,b)=>a.distance-b.distance);shown=0;
    const thin=sliver*Math.max(1,camera.projectionMatrix.elements[5]/2.36); // a 46° lens
    for(const row of seen){
      const d=row.distance;
      const level=d<near?0:d<thin?1:2;
      for(let i=0;i<row.rows.length;i+=2){
        const levels=row.rows[i],data=row.rows[i+1];
        let stream=levels[level]??levels[1],n=data.length/16;
        if(d>stream.limit)continue;
        // Reserve the original slots *before* rejecting individual plants.
        // Otherwise a full near tier could silently promote a later row.
        if(stream.reserved+n>stream.mesh.instanceMatrix.count)stream=levels[1];
        const {mesh,radius}=stream,dest=mesh.instanceMatrix.array;
        stream.reserved+=n;
        if(!row.inView)continue;
        if(stream.rows){
          const index=stream.used++,offset=mesh.count*16;
          if(stream.last||stream.rows[index]!==data){
            stream.rows[index]=data;
            dest.set(n*16===data.length?data:data.subarray(0,n*16),offset);
            stream.first=Math.min(stream.first,offset);
            stream.last=offset+n*16;
          }
          mesh.count+=n;
          continue;
        }
        for(let src=0;src<n*16;src+=16){
          sphere.center.fromArray(data,src+12);
          const x=data[src],y=data[src+1],z=data[src+2];
          sphere.radius=radius*Math.sqrt(x*x+y*y+z*z)+.55*gust;
          if(!frustum.intersectsSphere(sphere))continue;
          const offset=mesh.count++*16;
          for(let i=0;i<16;i++)if(dest[offset+i]!==data[src+i]){
            for(let j=i;j<16;j++)dest[offset+j]=data[src+j];
            stream.first=Math.min(stream.first,offset+i);
            stream.last=offset+16;
            break;
          }
        }
      }
    }
    for(const stream of streams){
      const {mesh}=stream;
      if(stream.rows){stream.rows.length=stream.used;stream.used=0;}
      shown+=mesh.count;
      mesh.visible=mesh.count>0;
      if(!stream.last)continue;
      const attr=mesh.instanceMatrix;
      attr.clearUpdateRanges();attr.addUpdateRange(stream.first,stream.last-stream.first);
      attr.needsUpdate=true;
      stream.first=Infinity;stream.last=0;
    }
  }
  return {group,update,stats:()=>({total:count,shown}),dispose(){
    for(const {mesh} of streams){mesh.dispose();mesh.geometry.dispose();}
    for(const m of leaves.values())m.dispose();grass.dispose();for(const m of sowings.values())m.dispose();for(const m of solids.values())m.dispose();
  }};
}
