import {THREE} from '../characters/world-api.mjs';

// A long coat is skinned to the thighs alone: with the knee up its front ran
// on past the knee like a board, and a squat pushed the knee out of it. The
// part of each panel beyond the knee gets a joint of its own there, and that
// joint lets it hang: straight down, or down the shin where the shin is in
// the way. Whatever clip plays, worn by whoever has thighs, knees and a coat.
const sides=['l','r'];
const bend=[.68,1.12]; // where down the thigh it starts to give, and where it hangs
const near=.045; // metres of cloth that move alike
const under=.014; // how far beneath its cover a layer is kept (m)
const settle=9; // cloth follows its fall at this rate (1/s), so it swings in
const V=()=>new THREE.Vector3(),Q=()=>new THREE.Quaternion();
const smooth=THREE.MathUtils.smoothstep;
const down=new THREE.Vector3(0,-1,0);

// Pieces hung from the hips that reach below the knee: coats, not trousers.
const rootsOf=new WeakMap();
function pieceOf(geometry){
  if(rootsOf.has(geometry))return rootsOf.get(geometry);
  const {position}=geometry.attributes,index=geometry.index,count=position.count,parent=new Uint32Array(count).map((_,i)=>i);
  const find=i=>{while(parent[i]!==i)i=parent[i]=parent[parent[i]];return i;};
  const at=new Map();
  for(let i=0;i<count;i++){
    const key=`${Math.round(position.getX(i)*2e4)},${Math.round(position.getY(i)*2e4)},${Math.round(position.getZ(i)*2e4)}`;
    if(at.has(key))parent[find(i)]=find(at.get(key));else at.set(key,i);
  }
  for(let i=0;i<index.count;i+=3){
    const a=find(index.getX(i));parent[find(index.getX(i+1))]=a;parent[find(index.getX(i+2))]=a;
  }
  for(let i=0;i<count;i++)parent[i]=find(i);
  rootsOf.set(geometry,parent);return parent;
}
function sheetsOf(geometry){
  const sheets=new Map();
  for(const [i,root] of pieceOf(geometry).entries())(sheets.get(root)??sheets.set(root,[]).get(root)).push(i);
  return [...sheets.values()];
}
function hangingPieces(geometry,share){
  const {count}=geometry.attributes.position,parent=pieceOf(geometry),pieces=new Map();
  for(let i=0;i<count;i++){
    const root=parent[i],piece=pieces.get(root)??pieces.set(root,{beyond:0,shin:0,hips:0,all:0,rows:[]}).get(root),row=share(i);
    piece.all++;piece.shin+=row.shin;piece.hips+=row.hips;if(row.beyond)piece.beyond++;
    if(row.thigh+row.shin>0)piece.rows.push(i);
  }
  const every=[...pieces.values()];
  return {coats:every.filter(piece=>piece.beyond>3&&piece.shin<.12*piece.all&&piece.hips>.3*piece.all),trousers:every.filter(piece=>piece.shin>.2*piece.all)};
}

// Folded over a knee, coarse layers cut through one another: lining through
// coat, trouser knee through both. Fold the legs once, here, and whatever has
// come through the cloth that covered it at rest goes back under it.
function tuckUnder(scene,part,pieces,worn,near){
  const sheetOf=new Map(pieces.flatMap(({rows},k)=>rows.map(i=>[i,k]))),cloth=[...sheetOf.keys()];
  const {index}=part.geometry,faces=new Set(cloth),triangle=new THREE.Triangle(),n=V(),q=V(),d=V(),p=V();
  const at=new Map([...new Set([...cloth,...worn])].map(i=>[i,V()]));
  const read=()=>{for(const [i,v] of at)part.getVertexPosition(i,v).applyMatrix4(part.matrixWorld);};
  read();
  const outer=[],ball=[];
  for(let i=0;i<index.count;i+=3){
    const face=[index.getX(i),index.getX(i+1),index.getX(i+2)];
    if(!face.every(v=>faces.has(v))||!face.some(near))continue;
    triangle.set(...face.map(v=>at.get(v))).getNormal(n);triangle.getMidpoint(p);
    if(n.x*p.x+n.z*p.z>0){outer.push(face);ball.push(p.x,p.y,p.z,Math.max(...face.map(v=>p.distanceTo(at.get(v)))));}
  }
  const depth=(i,[a,b,c],within=Infinity)=>{
    triangle.set(at.get(a),at.get(b),at.get(c));
    const point=at.get(i),plane=triangle.getNormal(n).dot(d.subVectors(point,triangle.a));
    if(Math.abs(plane)>within)return null;
    triangle.closestPointToPoint(point,q);d.subVectors(point,q);
    return {far:d.length(),out:d.dot(n)};
  };
  // The face of a coat covers its lining, never itself.
  const {normal}=part.geometry.attributes,shows=i=>faces.has(i)&&n.fromBufferAttribute(normal,i).dot(p.copy(at.get(i)).setY(0).normalize())>.2;
  const covers=new Map(),balls=new Float32Array(ball);
  for(const i of at.keys()){
    if(!near(i))continue;
    const own=shows(i);
    const most=faces.has(i)?.09:.18,here=at.get(i);
    let over=[];
    for(let k=0;k<outer.length;k++){
      const span=most+balls[k*4+3],dy=here.y-balls[k*4+1];
      if(dy>span||dy<-span)continue;
      const dx=here.x-balls[k*4],dz=here.z-balls[k*4+2],face=outer[k];
      if(dx*dx+dy*dy+dz*dz>span*span||face.includes(i)||own&&sheetOf.get(face[0])===sheetOf.get(i))continue;
      const found=depth(i,face,most);
      if(found&&found.far<most&&found.out<-.001&&found.out<-.6*found.far)over.push([found.far,face]);
    }
    over=over.sort((a,b)=>a[0]-b[0]).slice(0,24).map(([,face])=>face);
    if(over.length)covers.set(i,over);
  }
  // Where two panels of a coat lap, neither is the other's lining.
  for(const {rows} of pieces){
    const face=rows.filter(i=>near(i)&&shows(i)),under=face.filter(i=>covers.has(i));
    if(under.length<.8*face.length)for(const i of under)covers.delete(i);
  }
  const legs=sides.map(s=>({thigh:scene.getObjectByName('thigh_'+s),calf:scene.getObjectByName('calf_'+s)}));
  const rest=legs.map(({thigh,calf})=>[thigh.quaternion.clone(),calf.quaternion.clone()]),entry={rig:scene,root:scene},turn=new THREE.Quaternion(),frame=new THREE.Quaternion(),X=new THREE.Vector3(1,0,0);
  const swing=(bone,angle)=>{
    bone.getWorldQuaternion(frame);turn.setFromAxisAngle(X,angle);
    bone.quaternion.multiply(frame.clone().invert().multiply(turn).multiply(frame));bone.updateMatrixWorld(true);
  };
  for(const angle of [.6,1.5,1.05]){
    for(const [k,{thigh,calf}] of legs.entries()){
      thigh.quaternion.copy(rest[k][0]);calf.quaternion.copy(rest[k][1]);thigh.updateMatrixWorld(true);
      swing(thigh,-angle);swing(calf,angle);
    }
    hangCloth(entry);part.skeleton.update();read();
    for(const [i,over] of covers){
      // Cloth keeps under the sheet it lies against; a knee under every sheet.
      let best=null;const sheet=faces.has(i);
      for(const face of over){
        const {far,out}=depth(i,face);
        if(sheet?!best||far<best.far:Math.abs(out)>.85*far&&out<.10&&(!best||out>best.out))best={far,out,n:n.clone()};
      }
      if(best&&best.out>-under&&best.out<.10)place(part,i,at.get(i).addScaledVector(best.n,-under-best.out));
    }
  }
  for(const [k,{thigh,calf}] of legs.entries()){thigh.quaternion.copy(rest[k][0]);calf.quaternion.copy(rest[k][1]);}
  for(const s of sides)scene.getObjectByName('hem_'+s).quaternion.identity();
  scene.updateMatrixWorld(true);part.skeleton.update();
}

const blend=new THREE.Matrix4(),one=new THREE.Matrix4();
// Puts a vertex where the current pose shows it at a world point.
function place(part,i,point){
  const {position,skinIndex,skinWeight}=part.geometry.attributes,{bones,boneInverses}=part.skeleton;
  blend.elements.fill(0);
  for(let j=0;j<4;j++){
    const w=skinWeight.getComponent(i,j),b=skinIndex.getComponent(i,j);
    if(!(w>0))continue;
    one.multiplyMatrices(bones[b].matrixWorld,boneInverses[b]);
    for(let e=0;e<16;e++)blend.elements[e]+=one.elements[e]*w;
  }
  one.copy(part.matrixWorld).multiply(part.bindMatrixInverse).multiply(blend).multiply(part.bindMatrix).invert();
  const local=point.clone().applyMatrix4(one);
  position.setXYZ(i,local.x,local.y,local.z);position.needsUpdate=true;
}

// A skirt of several sheets whose sheets were weighted each on its own: with a
// leg stretched out behind, the lining came through the panel over it. Cloth
// that lies together takes one share of the bones, whichever sheet it is.
export function layCloth(scene,near=.09,inset=.012){
  if(scene.userData.clothLaid||!scene.getObjectByName('SkirtLeft'))return;
  scene.userData.clothLaid=true;scene.updateMatrixWorld(true);
  scene.traverse(part=>{
    if(!part.isSkinnedMesh||!part.geometry.index)return;
    const {geometry,skeleton:{bones}}=part,{skinIndex,skinWeight}=geometry.attributes,skirts=new Set(['SkirtLeft','SkirtRight'].map(name=>bones.findIndex(b=>b.name===name)));
    const sheets=sheetsOf(geometry).filter(rows=>rows.length>24&&rows.some(i=>[0,1,2,3].some(j=>skinWeight.getComponent(i,j)>.1&&skirts.has(skinIndex.getComponent(i,j)))));
    if(!sheets.length)return;
    const rows=sheets.flat();
    const at=rows.map(i=>part.getVertexPosition(i,V()).applyMatrix4(part.matrixWorld)),held=rows.map(i=>[0,1,2,3].map(j=>[skinIndex.getComponent(i,j),skinWeight.getComponent(i,j)]));
    for(const [n,i] of rows.entries()){
      const mean=new Map();
      for(const [k,other] of at.entries()){
        const d=at[n].distanceToSquared(other);
        if(d>near*near*6)continue;
        const share=Math.exp(-d/(near*near));
        for(const [bone,w] of held[k])if(w>0)mean.set(bone,(mean.get(bone)??0)+w*share);
      }
      const kept=[...mean].sort((a,b)=>b[1]-a[1]).slice(0,4),sum=kept.reduce((n,[,w])=>n+w,0);
      for(let j=0;j<4;j++){skinIndex.setComponent(i,j,kept[j]?.[0]??0);skinWeight.setComponent(i,j,(kept[j]?.[1]??0)/sum);}
    }
    // Sheets that lap lie a hair apart as they were made, and cross as soon as
    // they swing. Each one that goes under another moves a finger further in.
    part.skeleton.update();
    const spots=new Map(rows.map((i,n)=>[i,at[n]])),own=new Map(sheets.flatMap((rows,s)=>rows.map(i=>[i,s]))),faces=sheets.map(()=>[]),index=geometry.index;
    for(let k=0;k<index.count;k+=3){const s=own.get(index.getX(k));if(s!==undefined)faces[s].push([0,1,2].map(j=>spots.get(index.getX(k+j))));}
    const ray=new THREE.Ray(),hit=V(),over=sheets.map(()=>[]);
    for(let a=0;a<sheets.length;a++)for(let b=0;b<sheets.length;b++)if(a!==b){
      let above=0;
      for(const i of sheets[a]){
        const point=spots.get(i);ray.direction.set(point.x,0,point.z).normalize();ray.origin.copy(point).addScaledVector(ray.direction,-.08);
        for(const face of faces[b])if(ray.intersectTriangle(...face,false,hit)){const gap=ray.origin.distanceTo(hit)-.08;if(gap<.08)above-=Math.sign(gap);break;}
      }
      if(above>6)over[b].push(a);else if(above<-6)over[a].push(b);
    }
    const depth=(s,seen=[])=>seen.includes(s)?0:Math.max(0,...over[s].map(t=>1+depth(t,[...seen,s]))),top=Math.max(...at.map(p=>p.y));
    for(const [s,rows] of sheets.entries()){
      const inward=inset*depth(s);
      if(inward)for(const i of rows){
        const point=spots.get(i),out=Math.hypot(point.x,point.z),k=1-inward*smooth(top-point.y,.03,.2)/Math.max(.05,out);
        place(part,i,V().set(point.x*k,point.y,point.z*k));
      }
    }
    skinIndex.needsUpdate=skinWeight.needsUpdate=true;
  });
}

export function dressCloth(scene){
  if(scene.userData.clothFall)return;
  const node=name=>scene.getObjectByName(name);
  if(!sides.every(s=>node('thigh_'+s)&&node('calf_'+s)&&node('foot_'+s)))return;
  scene.updateWorldMatrix(true,true);
  const legs=sides.map(s=>{
    const thigh=node('thigh_'+s),calf=node('calf_'+s),hip=V().setFromMatrixPosition(thigh.matrixWorld),knee=V().setFromMatrixPosition(calf.matrixWorld);
    return {s,thigh,calf,hip,knee,length:hip.distanceTo(knee),along:knee.clone().sub(hip).normalize(),bone:null};
  });
  const v=V();
  let hung=0;
  scene.traverse(part=>{
    if(!part.isSkinnedMesh||!part.geometry.index)return;
    const {geometry,skeleton}=part,{skinIndex,skinWeight}=geometry.attributes,bones=skeleton.bones;
    const own=legs.map(leg=>bones.indexOf(leg.thigh)),shin=legs.map(leg=>bones.indexOf(leg.calf)),hips=bones.findIndex(b=>b.name==='pelvis');
    if(own.includes(-1)||geometry.userData.clothFall)return;
    // How far down the thigh's line a vertex lies: 1 at the knee.
    const reach=(i,leg)=>part.getVertexPosition(i,v).applyMatrix4(part.matrixWorld).sub(leg.hip).dot(leg.along)/leg.length;
    const share=i=>{
      let thigh=0,held=0,hung=0,beyond=false;
      for(let j=0;j<4;j++){
        const w=skinWeight.getComponent(i,j),b=skinIndex.getComponent(i,j),side=own.indexOf(b);
        if(!(w>0))continue;
        if(side>=0){thigh+=w;beyond||=w>.1&&reach(i,legs[side])>1;}
        else if(shin.includes(b))held+=w;
        else if(b===hips)hung+=w;
      }
      return {thigh,shin:held,hips:hung,beyond};
    };
    const {coats:pieces,trousers}=hangingPieces(geometry,share);
    if(!pieces.length)return;
    geometry.userData.clothFall=true;
    const slot=legs.map((leg,k)=>{
      if(!leg.bone){
        leg.bone=new THREE.Bone();leg.bone.name='hem_'+leg.s;
        leg.thigh.add(leg.bone);leg.bone.position.copy(leg.thigh.worldToLocal(leg.knee.clone()));
        leg.bone.updateMatrixWorld(true);
      }
      leg.bone.updateMatrix();
      // Relative to the thigh's own inverse, which also undoes a packed mesh's scale.
      bones.push(leg.bone);skeleton.boneInverses.push(leg.bone.matrix.clone().invert().multiply(skeleton.boneInverses[own[k]]));
      return bones.length-1;
    });
    skeleton.boneMatrices=null;skeleton.init();
    // Coat and lining a finger apart must move as one, or one comes through the
    // other: every vertex takes the mean of what the cloth around it is held by.
    const all=pieces.flatMap(({rows})=>rows),at=all.map(i=>part.getVertexPosition(i,V()).applyMatrix4(part.matrixWorld));
    const joints=[...new Set([...all.flatMap(i=>[0,1,2,3].map(j=>skinIndex.getComponent(i,j))),...own,...slot,...shin])];
    const place=new Map(joints.map((b,k)=>[b,k])),J=joints.length,[O,S,K]=[own,slot,shin].map(list=>list.map(b=>place.get(b)));
    const holds=new Float32Array(all.length*J),side=new Int8Array(all.length);
    for(const [n,i] of all.entries()){
      const held=holds.subarray(n*J,n*J+J);
      for(let j=0;j<4;j++)held[place.get(skinIndex.getComponent(i,j))]+=skinWeight.getComponent(i,j);
      for(const [k,leg] of legs.entries()){
        const past=held[O[k]]*smooth(reach(i,leg),...bend);
        held[O[k]]-=past;held[S[k]]+=past+held[K[k]];held[K[k]]=0;
      }
      side[n]=Math.sign(held[O[0]]+held[S[0]]-held[O[1]]-held[S[1]]);
    }
    const mean=new Float32Array(J),xyz=new Float32Array(at.flatMap(({x,y,z})=>[x,y,z])),wide=near*near*6;
    for(const [n,i] of all.entries()){
      mean.fill(0);
      const X=xyz[n*3],Y=xyz[n*3+1],Z=xyz[n*3+2];
      for(let m=0;m<side.length;m++){
        const dy=Y-xyz[m*3+1];
        if(dy*dy>wide||side[n]*side[m]<0)continue;
        const dx=X-xyz[m*3],dz=Z-xyz[m*3+2],d=dx*dx+dy*dy+dz*dz;
        if(d>wide)continue;
        const share=Math.exp(-d/(near*near));
        for(let b=0;b<J;b++)mean[b]+=holds[m*J+b]*share;
      }
      const kept=[...mean].map((w,k)=>[joints[k],w]).sort((a,b)=>b[1]-a[1]).slice(0,4),sum=kept.reduce((n,[,w])=>n+w,0);
      for(let j=0;j<4;j++){skinIndex.setComponent(i,j,kept[j]?.[0]??0);skinWeight.setComponent(i,j,(kept[j]?.[1]??0)/sum);}
    }
    const bends=new Map([...all,...trousers.flatMap(({rows})=>rows)].map(i=>[i,legs.some(leg=>{const t=reach(i,leg);return t>.2&&t<1.6;})]));
    tuckUnder(scene,part,pieces,trousers.flatMap(({rows})=>rows),i=>bends.get(i));
    hung+=all.length;
    skinIndex.needsUpdate=skinWeight.needsUpdate=true;
  });
  scene.userData.clothFall=hung;
}

// A skirt rides on the thigh: it may lag so far behind and no further, or the
// knee comes through. A pose that already keeps it there is left as it is.
const lag=24*Math.PI/180,frame=Q(),turned=Q(),facing=Q(),drop=V(),across=V();
function rideSkirts(entry){
  const pairs=entry.skirts??=[['SkirtLeft','thigh_l'],['SkirtRight','thigh_r']].map(names=>names.map(name=>{
    const bone=entry.rig.getObjectByName(name);let rest=null;
    if(bone)entry.rig.traverse(o=>{const i=o.isSkinnedMesh&&!rest?o.skeleton.bones.indexOf(bone):-1;if(i>=0)rest=Q().setFromRotationMatrix(o.skeleton.boneInverses[i]);});
    return rest&&{bone,rest};
  })).filter(pair=>pair.every(Boolean));
  if(!pairs.length)return;
  entry.root.getWorldQuaternion(facing);frame.copy(facing).invert();across.set(-1,0,0).applyQuaternion(facing);
  const pitch=({bone,rest})=>{bone.updateWorldMatrix(true,false);drop.copy(down).applyQuaternion(bone.getWorldQuaternion(turned).multiply(rest)).applyQuaternion(frame);return Math.atan2(drop.z,-drop.y);};
  for(const [skirt,thigh] of pairs){
    const leg=pitch(thigh),behind=leg-lag-pitch(skirt);
    if(behind<=0||behind>1.2||Math.abs(leg)>1.9)continue;
    skirt.bone.parent.getWorldQuaternion(held).invert();
    skirt.bone.quaternion.premultiply(turn.setFromAxisAngle(drop.copy(across).applyQuaternion(held),behind));
    skirt.bone.updateMatrixWorld(true);
  }
}
const hip=V(),knee=V(),ankle=V(),thighLine=V(),shinLine=V(),front=V(),fall=V(),ahead=V(),turn=Q(),held=Q(),still=Q();
// After every other layer of a pose. `dt` absent or long: hung at once.
export function hangCloth(entry,dt=Infinity){
  rideSkirts(entry);
  const legs=entry.hems??=sides.map(s=>({hem:entry.rig.getObjectByName('hem_'+s),thigh:entry.rig.getObjectByName('thigh_'+s),
    calf:entry.rig.getObjectByName('calf_'+s),foot:entry.rig.getObjectByName('foot_'+s),turn:Q()})).filter(leg=>leg.hem);
  if(!legs.length)return;
  for(const leg of legs){
    leg.foot.updateWorldMatrix(true,false);
    hip.setFromMatrixPosition(leg.thigh.matrixWorld);knee.setFromMatrixPosition(leg.calf.matrixWorld);ankle.setFromMatrixPosition(leg.foot.matrixWorld);
    thighLine.subVectors(knee,hip).normalize();shinLine.subVectors(ankle,knee).normalize();
    ahead.set(0,0,1).transformDirection(entry.root.matrixWorld);
    // The side of the shin the kneecap is on.
    front.copy(thighLine).addScaledVector(shinLine,-thighLine.dot(shinLine));
    const bent=smooth(front.length(),.05,.3);
    front.normalize();
    fall.copy(down);
    const inside=Math.min(0,fall.dot(front));
    fall.addScaledVector(front,-inside*bent).normalize();
    // Only a raised knee carries cloth forward; behind him it trails the leg.
    const raised=smooth(thighLine.dot(ahead),.02,.30);
    turn.setFromUnitVectors(thighLine,fall);
    turn.slerp(still,1-raised);
    // World turn → the joint's own frame, under the thigh.
    leg.thigh.matrixWorld.decompose(hip,held,knee);
    turn.premultiply(held.clone().invert()).multiply(held);
    if(dt>=0&&dt<=.25)leg.turn.slerp(turn,1-Math.exp(-dt*settle));else leg.turn.copy(turn);
    leg.hem.quaternion.copy(leg.turn);
    leg.hem.updateMatrixWorld(true);
  }
}

// Only the free edge on the lee side can open. The windward panel already
// lies against a leg. Keep the knee fit and the fall's own history intact.
function liftEdge(bone,angle){
  if(!bone||!angle)return;
  bone.parent.matrixWorld.decompose(hip,held,knee);
  drop.copy(ahead).applyQuaternion(held.invert());
  bone.quaternion.premultiply(turn.setFromAxisAngle(drop,angle));
  bone.updateMatrixWorld(true);
}

// Called on a freshly composed pose, once for colour and shadow together.
// Keep the response in world X until the last moment, including during turns.
export function sweepCloth(entry,wind,seconds,dt){
  if(!wind&&!entry.draft?.light&&!entry.draft?.heavy)return;
  if(wind===undefined){entry.draft.light=entry.draft.heavy=0;return;}
  const draft=entry.draft??={
    hair:entry.rig.getObjectByName('follow_hair'),light:0,heavy:0,
    edges:sides.map(s=>({
      bone:entry.rig.getObjectByName('hem_'+s)??entry.rig.getObjectByName('follow_hem_'+s)??
        entry.rig.getObjectByName(s==='l'?'SkirtLeft':'SkirtRight'),
      thigh:entry.rig.getObjectByName('thigh_'+s),calf:entry.rig.getObjectByName('calf_'+s)
    }))
  };
  const {x,z}=entry.root.position;
  const gust=wind*(.76+.16*Math.sin(3.4*seconds+x*.6+z*.3)+.08*Math.sin(6.1*seconds-z*.7));
  if(dt>=0&&dt<.5){
    draft.light+=(gust-draft.light)*(1-Math.exp(-dt*11));
    draft.heavy+=(gust-draft.heavy)*(1-Math.exp(-dt*4));
  }else draft.light=draft.heavy=gust;
  if(!wind&&Math.abs(draft.heavy)+Math.abs(draft.light)<.001){draft.light=draft.heavy=0;return;}
  ahead.set(0,0,1).transformDirection(entry.root.matrixWorld);
  liftEdge(draft.hair,.38*draft.light*ahead.z);
  const cross=draft.heavy*ahead.z;
  const {bone,thigh,calf}=draft.edges[cross>0?0:1];
  if(!bone||!thigh||!calf)return;
  hip.setFromMatrixPosition(thigh.matrixWorld);knee.setFromMatrixPosition(calf.matrixWorld);
  const free=smooth(thighLine.subVectors(knee,hip).normalize().dot(down),.65,.95);
  // The skirt hangs from the hips. The shorter tunic has much less
  // leverage, and only a fraction of its hem follows these joints.
  const opening=entry.skirts.length ? .14 : bone.name.startsWith('follow_hem_') ? .34 : .23;
  liftEdge(bone,opening*free*cross);
}
