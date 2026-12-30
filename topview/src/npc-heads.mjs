import {THREE,GLTFLoader,MeshoptDecoder} from '../characters/world-api.mjs';

// The townsfolk's heads. Their bodies were carved with a head of a few planes;
// it is taken off as the model loads and one of three shared heads is set in its
// place, wearing a face painted from an approved portrait. Topknots, bands, hats
// and buns stay the body's own. Models and everything measured on them are left
// as they are: only what is drawn changes. Made by tools/human/faces.
const root=new URL('../assets/characters3d/heads/',import.meta.url);

// head: which of the shared heads · rest: how the painted features ease when nothing is felt · hair: its colour, for what the body keeps of its own · iris, white: what the ball behind the lids looks like
const faces={
  worker:{head:'man',rest:{corner:.12},iris:[.055,.030,.018]},
  young:{head:'man',iris:[.050,.026,.016]},
  elder:{head:'man',rest:{browIn:.12,corner:.08},iris:[.062,.044,.032],white:[.55,.47,.38],hair:[.147,.133,.126]},
  keeper:{head:'man',rest:{browIn:.25,corner:.1},iris:[.045,.026,.016]},
  abbot:{head:'bald',rest:{browIn:-.25},iris:[.050,.032,.022],white:[.56,.48,.39]},
  monk:{head:'bald',iris:[.050,.028,.018]},
  wife:{head:'woman',rest:{browIn:-.35,corner:.08},iris:[.055,.028,.018]},
  maid:{head:'woman',rest:{browIn:-.42,corner:.12},iris:[.060,.030,.020]},
  kid:{head:'woman',rest:{browIn:-.38,browOut:.15,lid:-.14,corner:.16},iris:[.055,.027,.017]},
  seer:{head:'woman',rest:{browIn:-.2},iris:[.060,.046,.036],white:[.55,.47,.40],hair:[.32,.295,.275]},
  shade:{head:'man',iris:[.42,.27,.05],white:[.30,.24,.13]},
};
// Who wears which. tone: the weather on the skin · size: against a grown head · wide: breadth ·
// young: a short jaw
const people={
  deoksu:{face:'worker'},npc_mansu:{face:'worker',tone:[.93,.90,.88],wide:1.03},npc_porter:{face:'young',tone:[.90,.87,.85],wide:1.03},woodcutter:{face:'worker',tone:[.97,.93,.90],wide:.98},
  npc_cave_man:{face:'worker',tone:[.86,.85,.85],wide:.95},npc_soldier:{face:'young',tone:[.94,.91,.89],wide:.98},npc_gwakjin:{face:'keeper'},nowi:{face:'keeper',tone:[.90,.86,.83],wide:1.03},
  npc_ungaek:{face:'keeper',tone:[1,.99,.98],wide:.95},npc_yuheon:{face:'keeper',tone:[.95,.97,1],wide:.96},
  baeksan:{face:'young',wide:1.02},bokman:{face:'young',tone:[.96,.94,.92]},npc_gilchan:{face:'young'},npc_resident11:{face:'young',tone:[.88,.86,.85],wide:.97},npc_townsman:{face:'worker',tone:[1.02,1,.98],wide:.97},
  chilbok:{face:'elder'},npc_boatman:{face:'elder',tone:[.93,.89,.86],wide:1.03},npc_cave_elder:{face:'elder',tone:[.92,.92,.93],wide:.95},npc_seokgong:{face:'elder',tone:[1.04,1.02,1],wide:1.01},
  npc_nosung:{face:'abbot'},npc_jeja:{face:'monk'},
  yeonsil:{face:'maid'},npc_okbun:{face:'wife',tone:[1.02,1.01,1]},village_woman:{face:'wife',wide:.97},village_healer:{face:'wife',tone:[.94,.91,.89],wide:1.03},npc_townswoman:{face:'wife',tone:[1.04,1.03,1.02],wide:.98},npc_cave_woman:{face:'maid',tone:[.90,.89,.89]},
  npc_child:{face:'kid',size:1.14,wide:1.08,young:true},npc_child_shod:{face:'kid',size:1.14,wide:1.08,young:true},
  // Neighbours dressed from the bodies above (rebirth/act1/folk.mjs) with a face of their own.
  'folk-grandmother':{face:'seer',tone:[.95,.91,.88]},'folk-hurt':{face:'elder'},'folk-boy':{face:'kid',size:1,wide:1.05,young:true},'folk-daughter':{face:'maid'},'folk-child':{face:'kid',young:true},
  mourner:{face:'elder',tone:[.80,.82,.84]},possessed:{face:'shade'},medium:{face:'seer',tone:[.78,.84,.86]},drowned:{face:'maid',tone:[.55,.70,.68]},
};

const shared=new Map();
const once=(key,make)=>{if(!shared.has(key)){const task=make();shared.set(key,task);task.catch(()=>shared.delete(key));}return shared.get(key);};
/** Everything `kind` needs to be given its head, or null when it keeps its own. */
export function fetchHead(kind){
  const person=people[kind];if(!person)return Promise.resolve(null);
  const face=faces[person.face];
  return Promise.all([
    once('heads',()=>new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(new URL('heads.glb',root).href).then(({scene})=>{
      scene.updateMatrixWorld(true);const out={};
      scene.traverse(n=>{if(n.isMesh){const g=n.geometry.clone();for(const [name,row] of Object.entries(g.attributes)){const a=new Float32Array(row.count*row.itemSize);for(let i=0;i<row.count;i++)for(let k=0;k<row.itemSize;k++)a[i*row.itemSize+k]=row.getComponent(i,k);g.setAttribute(name,new THREE.BufferAttribute(a,row.itemSize));}out[n.name]=g.applyMatrix4(n.matrixWorld);}});
      return out;
    })),
    once(person.face,()=>new THREE.TextureLoader().loadAsync(new URL(person.face+'.webp',root).href).then(map=>{
      map.flipY=false;map.colorSpace=THREE.SRGBColorSpace;map.wrapS=THREE.RepeatWrapping;map.anisotropy=8;return map;
    })),
  ]).then(([heads,map])=>({person,face,map,geometry:heads[face.head]})).catch(error=>{console.warn('Head unavailable',kind,error);return null;});
}

// Where eyes, nose and hair sit on the shared heads, in metres.
const build={man:{eye:1.551,nose:.124,half:.0745,front:.107,back:-.080,crown:1.674,neck:1.43},woman:{eye:1.4465,nose:.144,half:.0745,front:.128,back:-.064,crown:1.578,neck:1.33}};
build.bald=build.man;
// Steps of the face the old heads were painted with: 128+angle*52 across, 202-height*980 down.
const oldEye={man:94,bald:94,woman:104};

// The pieces a body is made of: triangles that share a place.
function pieces(geometry,at){
  const {count}=geometry.getAttribute('position'),index=geometry.index.array,root=new Int32Array(count),seen=new Map(),find=i=>{while(root[i]!==i)i=root[i]=root[root[i]];return i;};
  for(let i=0;i<count;i++){const key=`${Math.round(at[i*3]*2e4)},${Math.round(at[i*3+1]*2e4)},${Math.round(at[i*3+2]*2e4)}`;root[i]=seen.get(key)??i;if(!seen.has(key))seen.set(key,i);}
  for(let i=0;i<index.length;i+=3){const a=find(index[i]);root[find(index[i+1])]=a;root[find(index[i+2])]=find(a);}
  return Int32Array.from(root,(_,i)=>find(i));
}

const carved=new WeakMap();
/** Takes the carved head off the model's one skinned mesh and sets the shared one on.
 * A body that already wears one is given another. */
export function setHead(scene,kind,{person,face,geometry:shape,map}){
  let body,worn;scene.traverse(n=>{if(n.isSkinnedMesh){if(n.name==='Head')worn=n;else body??=n;}});
  worn?.removeFromParent();scene.updateMatrixWorld(true);
  const source=carved.get(body.geometry)??body.geometry,position=source.getAttribute('position'),{count}=position,at=new Float32Array(count*3),v=new THREE.Vector3(),c=new THREE.Color();
  for(let i=0;i<count;i++)v.fromBufferAttribute(position,i).applyMatrix4(body.bindMatrix).toArray(at,i*3);
  const {bones}=body.skeleton,head=bones.findIndex(b=>b.name==='head'),joint=source.getAttribute('skinIndex'),weight=source.getAttribute('skinWeight'),color=source.getAttribute('color'),uv=source.getAttribute('uv'),{width,height}=body.material.map.image;
  const group=pieces(source,at),parts=new Map();
  for(let i=0;i<count;i++){
    const p=parts.get(group[i])??parts.set(group[i],{n:0,on:0,patch:0,min:[9,9,9],max:[-9,-9,-9],color:[0,0,0],rows:[],other:new Map()}).get(group[i]);
    p.n++;p.rows.push(i);
    for(let k=0;k<4;k++){const w=weight.getComponent(i,k),j=joint.getComponent(i,k);if(j===head)p.on+=w;else if(w>0)p.other.set(j,(p.other.get(j)??0)+w);}
    if(uv.getX(i)*width<257&&uv.getY(i)*height<230)p.patch++;
    for(let k=0;k<3;k++){p.min[k]=Math.min(p.min[k],at[i*3+k]);p.max[k]=Math.max(p.max[k],at[i*3+k]);p.color[k]+=Math.sqrt(color?color.getComponent(i,k):1);}
  }
  for(const p of parts.values()){p.on/=p.n;p.patch/=p.n;p.color=p.color.map(x=>x/p.n);p.half=Math.max(-p.min[0],p.max[0]);}
  const all=[...parts.values()].filter(p=>p.on>.28);
  const old=all.reduce((a,p)=>p.patch>.8&&p.n>(a?.n??0)?p:a,null);
  if(!old)throw Error('No carved face on '+kind);
  // Height against the rows of the old paint gives the eyes and the scale.
  let n=0,sy=0,sh=0,syy=0,syh=0;
  for(const i of old.rows){const row=uv.getY(i)*height,h=at[i*3+1];if(row<60||row>190)continue;n++;sy+=row;sh+=h;syy+=row*row;syh+=row*h;}
  const slope=(n*syh-sy*sh)/(n*syy-sy*sy),s=-slope*980,eye=sh/n+slope*(oldEye[face.head]-sy/n),nose=old.max[2];
  const span=(p,k,o)=>[(p.min[k]-o)/s,(p.max[k]-o)/s],far=(a,b)=>Math.hypot(...a.map((x,k)=>x-b[k]));
  const ear=all.filter(p=>p!==old&&p.on>.95&&(p.max[0]-p.min[0])<.034*s&&Math.abs(p.max[0]+p.min[0])/2>.064*s&&(p.max[1]-p.min[1])<.09*s)[0],
    cap=all.filter(p=>p!==old&&!(ear&&far(p.color,ear.color)<.12)&&p.half<.106*s&&p.on>.95&&p.half>.07*s&&span(p,1,eye)[1]>.11&&span(p,1,eye)[0]<.03).sort((a,b)=>b.n-a.n)[0];
  const inside=p=>{const [low,high]=span(p,1,eye),[back]=span(p,2,nose);return p.half<(cap&&far(p.color,cap.color)<.085?.113:.106)*s&&low>-.26&&high<.20&&back>-.30;};
  const drop=new Set(),keep=[];
  for(const p of all){
    const [low,high]=span(p,1,eye),front=span(p,2,nose)[1],neck=p.on<.93&&p.min[1]<eye-.13*s&&p.half<.1*s&&p.half>.05*s,
      band=high-low<.105&&p.half>.088*s&&low>-.02,behind=front<-.155,top=low>.095,strange=cap&&far(p.color,cap.color)>.085&&(!ear||far(p.color,ear.color)>.13)&&!(high<0&&p.half<.06*s);
    if(p===old||p===cap||p===ear||neck||inside(p)&&p.n<14||inside(p)&&!band&&!behind&&!top&&!strange)drop.add(p);
    else if(p.on>.6)keep.push(p);
  }
  const left=new THREE.BufferGeometry();for(const [name,row] of Object.entries(source.attributes))left.setAttribute(name,row);left.boundingBox=source.boundingBox;left.boundingSphere=source.boundingSphere;
  // What stays on the head is drawn in to the new one's breadth.
  const b=build[face.head],size=1.06*s*(person.size??1),wide=size*(person.wide??1),place=position.clone(),back=body.bindMatrix.clone().invert(),cx=0;
  const z=q=>nose-.004*s+(q-b.nose)*size,capAt=cap??old,middle=(capAt.min[2]+capAt.max[2])/2,depth=(capAt.max[2]-capAt.min[2])/2;
  const fx=(b.half*wide+.005*s)/(capAt.half),fz=((b.front-b.back)/2*size+.006*s)/depth,to=(z(b.front)+z(b.back))/2,lift=(eye+(b.crown-b.eye)*size)-(cap?cap.max[1]:old.max[1]);
  for(const p of keep)for(const i of p.rows){
    v.fromArray(at,i*3);const high=THREE.MathUtils.smoothstep(v.y,eye,eye+.12*s);
    v.set((v.x-cx)*fx,v.y+lift*high,to+(v.z-middle)*fz).applyMatrix4(back);place.setXYZ(i,v.x,v.y,v.z);
  }
  // Topknot and bun take the colour of the hair they belong to.
  if(cap&&color){
    const dark=[.0105,.0079,.0073],want=face.hair??dark,own=cap.color.map(x=>Math.max(.002,x*x)),fresh=new Float32Array(count*3);
    for(let i=0;i<count;i++)for(let k=0;k<3;k++)fresh[i*3+k]=color.getComponent(i,k);
    for(const p of keep)if(far(p.color,cap.color)<.085)for(const i of p.rows)for(let k=0;k<3;k++)fresh[i*3+k]=Math.min(1,fresh[i*3+k]/own[k]*want[k]);
    left.setAttribute('color',new THREE.BufferAttribute(fresh,3));
  }
  const gone=new Set([...drop].flatMap(p=>p.rows)),index=[];
  for(let i=0;i<source.index.count;i+=3)if(!gone.has(source.index.getX(i)))index.push(source.index.getX(i),source.index.getX(i+1),source.index.getX(i+2));
  left.setAttribute('position',place);left.setIndex(index);carved.set(left,source);body.geometry=left;
  // The shared head, in this body's own bind space.
  const g=new THREE.BufferGeometry(),from=shape.getAttribute('position'),turned=shape.getAttribute('normal'),total=from.count,P=new Float32Array(total*3),N=new Float32Array(total*3),J=new Uint16Array(total*4),W=new Float32Array(total*4),F=new Float32Array(total*2),tex=shape.getAttribute('uv');
  const collar=[...drop].find(p=>p.on<.93),chest=collar&&[...collar.other].sort((a,b)=>b[1]-a[1])[0]?.[0]||bones.findIndex(b=>b.name==='core'),flip=new THREE.Matrix3().getNormalMatrix(back);
  for(let i=0;i<total;i++){
    v.fromBufferAttribute(from,i);const h=v.y;
    v.set(v.x*wide,eye+(v.y-b.eye)*size*(person.young&&v.y<b.eye?.90:1),z(v.z)).applyMatrix4(back).toArray(P,i*3);
    v.fromBufferAttribute(turned,i).applyMatrix3(flip).normalize().toArray(N,i*3);
    const w=THREE.MathUtils.smoothstep(h,b.neck-.085,b.neck);J[i*4]=head;J[i*4+1]=chest;W[i*4]=w;W[i*4+1]=1-w;
    F[i*2]=128+(tex.getX(i)*576-288)/2.4;F[i*2+1]=56+(tex.getY(i)*512-100)/2.4;
  }
  for(const [name,a,k] of [['position',P,3],['normal',N,3],['skinIndex',J,4],['skinWeight',W,4],['faceAt',F,2]])g.setAttribute(name,new THREE.BufferAttribute(a,k));
  g.setAttribute('uv',tex);g.setIndex(shape.index);
  const material=body.material.clone();material.name=body.material.name+' | head';material.map=map;material.vertexColors=false;material.color=c.set(1,1,1).clone();
  if(person.tone)material.color.setRGB(...person.tone,THREE.LinearSRGBColorSpace);
  const mesh=new THREE.SkinnedMesh(g,material);
  mesh.name='Head';mesh.castShadow=body.castShadow;mesh.receiveShadow=body.receiveShadow;
  body.parent.add(mesh);mesh.position.copy(body.position);mesh.quaternion.copy(body.quaternion);mesh.scale.copy(body.scale);
  mesh.bind(body.skeleton,body.bindMatrix);
  return {mesh,face};
}
