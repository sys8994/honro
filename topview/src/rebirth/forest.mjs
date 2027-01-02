import {THREE} from '../../characters/world-api.mjs';
import {fbm,seeded} from './ground.mjs';
import {dressMaterial} from './props.mjs';
import {beyondPainted,inView} from './m1/vista.mjs';

const {smoothstep}=THREE.MathUtils;
// Woods on every slope nobody can walk: the outer hills and the dead ground
// inside the map. They only dress the view; paths, cover and sight lines keep
// the authored trees.
// A land that is itself a wood (`woodland`) goes on as one: closer, with fewer gaps, as far as the eye has detail.
// What stands beyond the edge is what stands inside it: oaks go on as oaks, a fir wood as a fir wood, each kind in its stands.
const broad=/^act1-(oak|fir|birch|hornbeam)/,stem=/^(pine_|naru-pine|act1-(oak|fir|birch|hornbeam))/;
const kinOf=asset=>broad.test(asset)?asset.slice(5).replace(/-[a-z]$/,''):'pine';
/** The kinds other than pine that this map plants: [name of the shape in the act 2 shelf, …]. */
export const farKinds=packet=>[...new Set((packet.placements??[]).filter(p=>broad.test(p.asset)).map(p=>p.asset.slice(5)))].sort();
/** Their shapes out of that shelf, as this file reads them: one list of {geometry,material} for each tier. */
export async function farShapes(shelf,names){
  const plain=({model,material})=>{const o=model.position;return {geometry:o.lengthSq()>1e-8?model.geometry.clone().translate(o.x,o.y,o.z):model.geometry,material};};
  const rows=await Promise.all(names.map(async name=>{
    // A crown thins out of sight long before its trunk turns coarse: wood from each tier, leaves from the one above it.
    const tiers=await shelf.tiers(name),bark=p=>p.material.name==='A2_bark';
    return [name,tiers.map((parts,i)=>[...parts.filter(bark),...tiers[Math.max(0,i-1)].filter(p=>!bark(p))].map(plain))];
  }));
  return new Map(rows);
}
export function createForest(library,rocks,ground,packet,others=null){
  const group=new THREE.Group();group.name='REBIRTH far woods';
  if(!library)return {group,count:0};
  const kinds=['pine_v1','pine_v2','pine_v3','pine_v4','pine_v5'].filter(k=>library.get(k)?.[1]);
  // How much of the wood inside each kin is. Ground as it is there: a slope that carries birch inside carries birch outside.
  const stems=(packet.placements??[]).filter(p=>stem.test(p.asset)),shares=Object.entries(stems.reduce((m,p)=>(m[kinOf(p.asset)]=(m[kinOf(p.asset)]??0)+1,m),{pine:0}));
  const forms=kin=>[...others?.keys()??[]].filter(k=>k.replace(/-[a-z]$/,'')===kin),mixed=others?.size&&stems.length>12;
  const kinAt=(x,y,i,j)=>{
    // Stands, with strays in them: each kin has its own slow pattern, weighed by its share.
    let best='pine',most=-1;
    shares.forEach(([kin,n],k)=>{if(!n||kin!=='pine'&&!forms(kin).length)return;const v=(n/stems.length)**.55*(.25+1.5*smoothstep(fbm(x*.034+k*17,y*.034-k*9,3,231+k),.30,.72))*(.55+.9*seeded(i,j,240+k));if(v>most){most=v;best=kin;}});
    return best;
  };
  const [x0,y0,x1,y1]=ground.bounds,dense=!!ground.grove,spacing=dense?3.7:4.6,reach=92;
  const taken=(packet.placements??[]).filter(p=>p.room||/pine|rock|hut|shed|shrine|gate|bedrock|schist/.test(p.asset));
  const eye=packet.campaign?.rest?.camera?.eye,rows=new Map(),n=new THREE.Vector3(),up=new THREE.Vector3(0,1,0);
  const q=new THREE.Quaternion(),lean=new THREE.Quaternion(),matrix=new THREE.Matrix4();
  let count=0;
  for(let j=0,y=y0-reach;y<y1+reach;j++,y=y0-reach+j*spacing)for(let i=0,x=x0-reach;x<x1+reach;i++,x=x0-reach+i*spacing){
    const px=x+(seeded(i,j,201)-.5)*spacing*1.1,py=y+(seeded(i,j,202)-.5)*spacing*1.1;
    const inside=px>x0&&px<x1&&py>y0&&py<y1,free=ground.wild(px,py);
    if(inside&&(!ground.yard||free<.92||ground.road(px,py)<9||Math.hypot(px-ground.yard.x,py-ground.yard.y)<16))continue;
    ground.normalAt(px,py,n);
    if(n.y<.70)continue;
    // The painted ranks take over from here; past the exit the view stays open.
    if(ground.yard&&(beyondPainted(px,py)||inView(px,py)))continue;
    const stand=fbm(px*.045+3,py*.045-6,3,211),h=ground.height(px,py);
    if(ground.sea&&h<ground.sea.top+1.2||!inside&&ground.outflow.wet(px,py,h))continue;
    if(seeded(i,j,203)>.08+.92*smoothstep(stand,dense?.28:.40,dense?.50:.62))continue;
    if(inside&&taken.some(p=>Math.hypot(p.x-px,p.y-py)<(p.room??2.4)))continue;
    if(eye&&Math.hypot(px-eye[0],py-eye[1])<9)continue;
    const kin=mixed?kinAt(px,py,i,j):'pine',row=kin==='pine'?kinds:forms(kin),kind=row[(seeded(i,j,204)*row.length)|0],level=inside&&ground.road(px,py)<22?1:2,size=(inside?1.15:1)+.6*seeded(i,j,205);
    // Coarse cells reject whole stands before the individual sphere tests.
    const sector=level===2?64:30,key=[kind,level,Math.floor(px/sector),Math.floor(py/sector)].join(':');
    lean.setFromUnitVectors(up,n.lerp(up,.86).normalize());
    q.setFromAxisAngle(up,seeded(i,j,206)*6.2832).premultiply(lean);
    matrix.compose(new THREE.Vector3(px,h-.12*size,py),q,new THREE.Vector3(size,size*(kin==='pine'?1.05+.5*seeded(i,j,207):.92+.24*seeded(i,j,207)),size));
    (rows.get(key)??rows.set(key,[]).get(key)).push(matrix.clone());
    count++;
  }
  // Bare stone breaks the turf on the same dead ground.
  const outcrops=['outcrop_v1','outcrop_v2','outcrop_v3','outcrop_v4','outcrop_v5'].filter(k=>rocks?.get(k)?.[0]);
  const grid=7.4;
  if(outcrops.length)for(let j=0,y=y0-26;y<y1+26;j++,y=y0-26+j*grid)for(let i=0,x=x0-26;x<x1+26;i++,x=x0-26+i*grid){
    const px=x+(seeded(i,j,221)-.5)*grid,py=y+(seeded(i,j,222)-.5)*grid;
    const inside=px>x0&&px<x1&&py>y0&&py<y1,road=inside?ground.road(px,py):30;
    if(inside&&(!ground.yard||ground.wild(px,py)<.95||road<8||Math.hypot(px-ground.yard.x,py-ground.yard.y)<17))continue;
    if(ground.yard&&inView(px,py)&&py<y0)continue;
    if(ground.sea&&ground.height(px,py)<ground.sea.top+.4||!inside&&ground.outflow.wet(px,py,ground.height(px,py)+.5))continue;
    ground.normalAt(px,py,n);
    const slope=1-n.y,want=.10+1.5*smoothstep(slope,.06,.34);
    if(seeded(i,j,223)>want*(.35+.9*smoothstep(fbm(px*.07-2,py*.07+5,3,223),.38,.62)))continue;
    if(eye&&Math.hypot(px-eye[0],py-eye[1])<13||taken.some(p=>p.room&&Math.hypot(p.x-px,p.y-py)<p.room*.55+1))continue;
    const kind=outcrops[(seeded(i,j,224)*outcrops.length)|0],size=.8+1.0*seeded(i,j,225),level=road<14?0:1;
    lean.setFromUnitVectors(up,n.lerp(up,.45).normalize());
    q.setFromAxisAngle(up,seeded(i,j,226)*6.2832).premultiply(lean);
    // The buried foot reaches .8 down; it has to stay under the lowest ground around it.
    const tall=size*(.8+.4*seeded(i,j,227));
    let level0=ground.height(px,py)-.18*size;
    for(let a=0;a<12;a++){
      const dx=Math.cos(a*Math.PI/6)*2.2*size,dy=Math.sin(a*Math.PI/6)*2.2*size;
      level0=Math.min(level0,ground.height(px+dx,py+dy)+(n.x*dx+n.z*dy)/n.y+.72*tall);
    }
    matrix.compose(new THREE.Vector3(px,level0,py),q,new THREE.Vector3(size,tall,size));
    const key=[kind,level,Math.floor(px/36),Math.floor(py/36)].join(':');
    (rows.get(key)??rows.set(key,[]).get(key)).push(matrix.clone());
    count++;
  }
  const materials=new Map(),batches=new Map();
  for(const [key,list] of rows){
    const [kind,level]=key.split(':');
    const stone=/^outcrop/.test(kind),leafy=others?.has(kind),levels=(stone?rocks:leafy?others:library).get(kind);
    for(const [part,{geometry,material}] of (levels[level]??levels[1]??levels[0]).entries()){
      let own=stone?dressMaterial(material):materials.get(material);
      if(!own){own=material.clone();own.userData={...own.userData,rbDressed:!!leafy};
        if(leafy){own.onBeforeCompile=material.onBeforeCompile;own.customProgramCacheKey=material.customProgramCacheKey;} // a clone leaves these behind
        materials.set(material,own=dressMaterial(own));own.color.multiply(new THREE.Color(.52,.56,.60));}
      const id=kind+':'+level+':'+part;
      let batch=batches.get(id);
      if(!batch)batches.set(id,batch={geometry,own,kind,stone,sectors:[],size:0,range:[0,Infinity]});
      // Wind moves these trees by less than a metre, even at their largest
      // authored scale. Keep a margin on both tests, including the cell seam.
      if(!geometry.boundingSphere)geometry.computeBoundingSphere();
      const bounds=new THREE.Sphere(),trees=[];
      for(const matrix of list){
        const sphere=geometry.boundingSphere.clone().applyMatrix4(matrix);
        sphere.radius+=stone?.01:1;
        trees.push({sphere,matrix});bounds.union(sphere);
      }
      batch.sectors.push({bounds,trees});batch.size+=trees.length;
    }
  }
  // Past `afar` metres a bare stone is drawn from its next level, a pixel's difference there.
  const afar=42;
  for(const [id,batch] of [...batches]){
    const next=batch.stone&&rocks.get(batch.kind)[+id.split(':')[1]+1]?.[0]?.geometry;
    if(!next)continue;
    batches.set(id+':afar',{...batch,geometry:next,range:[afar,Infinity]});batch.range=[0,afar];
  }
  // Submit a single stream per primitive, including every overlapping tree.
  // These are decorative non-casters. Never compact collision or shadow slots.
  for(const batch of batches.values()){
    const {geometry,own,kind,stone,size}=batch;
    const mesh=batch.mesh=new THREE.InstancedMesh(geometry,own,size);
    mesh.name='far woods '+kind;mesh.raycast=()=>{};mesh.castShadow=false;mesh.receiveShadow=stone;
    mesh.matrixAutoUpdate=false;mesh.frustumCulled=false;
    if(!stone)mesh.renderOrder=own.alphaTest?90:60;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    batch.shown=[];group.add(mesh);
  }
  const frustum=new THREE.Frustum(),view=new THREE.Matrix4(),last=new THREE.Matrix4();
  function update(camera){
    view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    if(view.equals(last))return;
    last.copy(view);frustum.setFromProjectionMatrix(view);
    const eye=camera.position,zoom=Math.max(1,camera.projectionMatrix.elements[5]/2.36); // a 46° lens
    for(const {sectors,shown,mesh,range} of batches.values()){
      let n=0,first=Infinity;
      for(const {bounds,trees} of sectors)if(frustum.intersectsSphere(bounds)){
        for(const tree of trees)if(frustum.intersectsSphere(tree.sphere)){
          const d=eye.distanceTo(tree.sphere.center)/zoom;
          if(d<range[0]||d>=range[1])continue;
          if(shown[n]!==tree){
            shown[n]=tree;mesh.setMatrixAt(n,tree.matrix);first=Math.min(first,n);
          }
          n++;
        }
      }
      mesh.visible=n>0;mesh.count=n;
      if(first<n){
        mesh.instanceMatrix.clearUpdateRanges();
        mesh.instanceMatrix.addUpdateRange(first*16,(n-first)*16);
        mesh.instanceMatrix.needsUpdate=true;
      }
    }
  }
  return {group,count,update};
}
