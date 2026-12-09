import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as api from '../../topview/face-editor/sodan-v7.mjs';
import {SODAN_V9_PRESET as V9} from '../../topview/face-editor/sodan-v9-preset.mjs';
function authorR5(api,raw,V9){
  const baseBytes=api.bakeV7WideGlb(raw,V9),base=api.readV7Glb(baseBytes),source=api.readV7Glb(raw);
  const readMesh=(glb,i)=>{
    const p=glb.primitives[i],a=glb.document.accessors[p.indices],v=glb.document.bufferViews[a.bufferView],off=(v.byteOffset??0)+(a.byteOffset??0);
    if(a.componentType!==5123)throw Error("Unexpected index format");
    return {p:glb.floats(p.attributes.POSITION).values,n:glb.floats(p.attributes.NORMAL).values,idx:Uint16Array.from({length:a.count},(_,j)=>glb.dv.getUint16(off+2*j,true))};
  };
  const m=readMesh(base,8),src=readMesh(source,8),N=m.p.length/3;
  const xyz=(p,i)=>[p[i*3],p[i*3+1],p[i*3+2]],key=p=>p.map(x=>Math.round(x*1e6)).join(",");
  const groups=[],byKey=new Map(),groupOf=[];
  for(let i=0;i<N;i++){const k=key(xyz(src.p,i));if(!byKey.has(k)){byKey.set(k,groups.length);groups.push({members:[],adj:new Map(),p:xyz(src.p,i),locked:false});}const g=byKey.get(k);groups[g].members.push(i);groupOf[i]=g;}
  // Lock every coincident vertex across other skin, sclera, oral and attachment primitives.
  // A local skin morph must not tear any known shared point.
  for(let i=0;i<14;i++){if(i===8)continue;const q=readMesh(source,i).p;for(let j=0;j<q.length/3;j++){const g=byKey.get(key(xyz(q,j)));if(g!==undefined)groups[g].locked=true;}}
  for(let j=0;j<m.idx.length;j+=3)for(let k=0;k<3;k++){const a=groupOf[m.idx[j+k]],b=groupOf[m.idx[j+(k+1)%3]];if(a===b)continue;const d=Math.hypot(...groups[a].p.map((x,h)=>x-groups[b].p[h]));const w=1/Math.max(d,.001);groups[a].adj.set(b,w);groups[b].adj.set(a,w);}
  const mirror=i=>{
    const [x,y,z]=xyz(src.p,i),t=[-.00018-x,y,z];let best=i,dist=Infinity;
    for(let j=0;j<N;j++){const d=Math.hypot(...xyz(src.p,j).map((v,k)=>v-t[k]));if(d<dist){dist=d;best=j;}}
    if(dist>.003)throw Error("Missing symmetric vertex "+i+" distance "+dist);
    return best;
  };
  const defs=[
    {id:"chinRoundness",label:"턱끝 뾰족함 ↔ 둥글기",metric:"centre chin Y relative to shoulders",unit:"mm",domain:([x,y,z])=>Math.abs(x)<.045&&y<.802&&z>.067,
      anchors:[[399,[0,.003,0]],[407,[0,.0024,0]],[400,[0,.0025,0]],[398,[0,.0028,0]],[397,[0,.0022,0]],[401,[.0008,.0018,0]],[402,[.0007,.0015,0]],[17,[.0014,-.0006,0]],[15,[.0015,-.0005,0]],[16,[.0016,-.0004,0]],[23,[.001,0,0]]],symmetric:true},
    {id:"jawAngleWidth",label:"하악각 좁게 ↔ 넓게",metric:"paired jaw angle lateral separation",unit:"mm",domain:([x,y,z])=>Math.abs(x)>.027&&y>.788&&y<.847&&z>.023&&z<.10,
      anchors:[[26,[.003,0,0]],[12,[.0032,0,0]],[13,[.0028,0,0]],[14,[.0027,0,0]],[5,[.0015,0,0]],[3,[.0017,0,0]]],symmetric:true},
    {id:"radixHeight",label:"코뿌리 낮게 ↔ 높게",metric:"root Y",unit:"mm",domain:([x,y,z])=>Math.abs(x)<.023&&y>.875&&y<.933&&z>.093,
      anchors:[[113,[0,.0025,0]],[122,[0,.0035,0]],[123,[0,.0025,0]],[121,[0,.0018,0]],[178,[0,.0018,0]]],symmetric:false},
    {id:"radixDepth",label:"코뿌리 후퇴 ↔ 돌출",metric:"root Z",unit:"mm",domain:([x,y,z])=>Math.abs(x)<.023&&y>.875&&y<.933&&z>.093,
      anchors:[[113,[0,0,.0028]],[122,[0,0,.0038]],[123,[0,0,.0028]],[121,[0,0,.0018]],[178,[0,0,.0018]]],symmetric:false},
    {id:"tipRotation",label:"코끝 하향 ↔ 상향",metric:"tip vector rotation about transverse axis",unit:"deg",domain:([x,y,z])=>Math.abs(x)<.025&&y>.833&&y<.873&&z>.103,
      rotation:[168,166,167,169,170,171,172,173,174,305,306,442,443],pivot:[.858,.114]},
    {id:"columellaRecess",label:"코 밑 전이 돌출 ↔ 후퇴",metric:"columella Z relative to nasal apex",unit:"mm",domain:([x,y,z])=>Math.abs(x)<.022&&y>.825&&y<.854&&z>.105,
      anchors:[[165,[0,0,-.004]],[164,[0,0,-.0027]],[441,[0,0,-.0027]],[152,[0,0,-.0014]]],symmetric:true}
  ];
  function endpoint(def,sign){
    const fixed=new Map(),anchorIds=new Set();
    groups.forEach((g,i)=>{if(g.locked||!def.domain(g.p))fixed.set(i,[0,0,0]);});
    const add=(i,d)=>{
      const g=groupOf[i];
      if(groups[g].locked)throw Error(def.id+" anchor touches fixed seam "+i);
      if(!def.domain(groups[g].p))throw Error(def.id+" anchor outside support "+i);
      fixed.set(g,d);anchorIds.add(i);
    };
    if(def.rotation){
      const theta=sign*8*Math.PI/180,c=Math.cos(theta),s=Math.sin(theta),[py,pz]=def.pivot;
      for(const i of def.rotation){const [,y,z]=xyz(m.p,i),Y=y-py,Z=z-pz;add(i,[0,c*Y+s*Z-Y,-s*Y+c*Z-Z]);}
    }else for(const [i,d] of def.anchors){
      add(i,d.map(v=>v*sign));
      if(def.symmetric&&Math.abs(src.p[i*3]+.00009)>.003){const j=mirror(i);add(j,d.map((v,k)=>v*sign*(k===0?-1:1)));}
    }
    const delta=groups.map((_,i)=>fixed.get(i)?.slice()??[0,0,0]);
    // Solve a topology-neighbour harmonic interpolation with fixed, hand-selected
    // shape anchors and fixed boundary. This is a mesh target, not an R4 spatial field.
    for(let iter=0;iter<600;iter++){
      let change=0;
      for(let i=0;i<groups.length;i++){if(fixed.has(i))continue;const g=groups[i],d=[0,0,0];let wsum=0;
        for(const [j,w] of g.adj){for(let k=0;k<3;k++)d[k]+=delta[j][k]*w;wsum+=w;}
        if(!wsum)continue;
        for(let k=0;k<3;k++){const x=d[k]/wsum;change=Math.max(change,Math.abs(x-delta[i][k]));delta[i][k]=x;}
      }
      if(change<1e-9)break;
    }
    return {d:Float64Array.from({length:m.p.length},(_,j)=>delta[groupOf[Math.floor(j/3)]][j%3]),anchorIds:[...anchorIds].sort((a,b)=>a-b)};
  }
  function normalSums(p){
    const out=new Float64Array(p.length);
    for(let j=0;j<m.idx.length;j+=3){const [a,b,c]=[m.idx[j],m.idx[j+1],m.idx[j+2]].map(x=>3*x),u=[p[b]-p[a],p[b+1]-p[a+1],p[b+2]-p[a+2]],v=[p[c]-p[a],p[c+1]-p[a+1],p[c+2]-p[a+2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];for(const i of [a,b,c])for(let k=0;k<3;k++)out[i+k]+=n[k];}
    return out;
  }
  const originalSums=normalSums(m.p);
  function normalsFor(p){
    const next=normalSums(p),out=m.n.slice();
    for(let j=0;j<N*3;j+=3){
      if(Math.hypot(...p.subarray(j,j+3).map((v,k)=>v-m.p[j+k]))<1e-10&&groups[groupOf[j/3]].locked)continue;
      const old=xyz(originalSums,j/3),now=xyz(next,j/3),a=Math.hypot(...old),b=Math.hypot(...now);
      if(a<1e-12||b<1e-12)continue;
      // Preserve the authored normal and rotate it with the local surface.
      const u=old.map(x=>x/a),v=now.map(x=>x/b),cross=(x,y)=>[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]],axis=cross(u,v),c=u.reduce((s,x,k)=>s+x*v[k],0);
      if(c<-.99)throw Error("Local normal inversion");
      const n=xyz(m.n,j/3),d=cross(axis,n),e=cross(axis,d),q=n.map((x,k)=>x+d[k]+e[k]/(1+c)),l=Math.hypot(...q);
      if(!Number.isFinite(l)||l<1e-8)throw Error("Bad normal");
      out.set(q.map(x=>x/l),j);
    }
    return out;
  }
  const posFrom=d=>Float32Array.from(m.p,(v,j)=>v+d[j]);
  const maxMm=d=>{let max=0;for(let j=0;j<d.length;j+=3)max=Math.max(max,Math.hypot(d[j],d[j+1],d[j+2]));return max*1000;};
  const targets=[];
  for(const def of defs)for(const sign of [-1,1]){
    const e=endpoint(def,sign);let scale=1,p,minArea;
    for(;scale>=.25;scale*=.8){
      p=posFrom(e.d.map(v=>v*scale));
      try{minArea=api.verifyV7Triangles(m.p,p,m.idx);if(minArea>=.25)break;}catch{}
    }
    if(scale<.25)throw Error("Unsafe target "+def.id+"/"+sign);
    const n=normalsFor(p),dp=Float32Array.from(p,(v,j)=>v-m.p[j]),dn=Float32Array.from(n,(v,j)=>v-m.n[j]);
    for(let j=0;j<N;j++)if(groups[groupOf[j]].locked&&Math.hypot(...dp.subarray(j*3,j*3+3))>1e-9)throw Error("Locked vertex moved");
    targets.push({id:def.id,sign,scale,anchorIds:e.anchorIds,minArea,maxMm:maxMm(dp),dp,dn});
  }
  // A conservative authored study, not a fitted or artist-approved V11.
  const preset={chinRoundness:.9,jawAngleWidth:.4,radixHeight:-.75,radixDepth:-.7,tipRotation:.3,columellaRecess:.8};
  const weights=targets.map(t=>Math.max(0,preset[t.id]*t.sign));
  const combined=Float64Array.from(m.p,(_,j)=>targets.reduce((s,t,k)=>s+t.dp[j]*weights[k],0)),p=posFrom(combined);
  const combinedArea=api.verifyV7Triangles(m.p,p,m.idx);
  if(combinedArea<.25)throw Error("Unsafe combined preset");
  const combinedNormal=normalsFor(p);
  // Span residual against ALL old facial fields, using modified Gram-Schmidt
  // with a second pass. This is a mesh-space diagnostic, not a beauty score.
  const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),norm=a=>Math.sqrt(dot(a,a)),Q=[];
  const residual=a=>{const x=Float64Array.from(a);for(let rep=0;rep<2;rep++)for(const q of Q){const k=dot(x,q);for(let j=0;j<x.length;j++)x[j]-=k*q[j];}return x;};
  for(const c of api.V7_WIDE_CONTROLS.filter(c=>c.group!=="hair")){
    const w=api.makeV7WideWarp({[c.id]:.01}),d=Float64Array.from(src.p,(_,j)=>{const i=j-j%3;return (w.map(...src.p.subarray(i,i+3),8)[j%3]-src.p[j])/.01;});
    const x=residual(d),n=norm(x);if(n>norm(d)*1e-9&&n>1e-12)Q.push(x.map(v=>v/n));
  }
  const validation={
    v9BasePrimitive:8,vertexCount:N,weldedVertices:groups.length,lockedGroups:groups.filter(g=>g.locked).length,oldFieldRank:Q.length,
    targets:targets.map(t=>({id:t.id,sign:t.sign,scale:t.scale,anchors:t.anchorIds,maxMm:t.maxMm,minArea:t.minArea,outsideOldSpanFraction:norm(residual(t.dp))/norm(t.dp)})),
    combinedArea,combinedMaxMm:maxMm(combined),preset,
    otherPrimitivesUntouched:true,
    caveats:["exact shared-position locks, not self-intersection or lip/eye contact proof","skin-only pilot; no eyeball, iris or eyelid reconstruction","no Blender retopology, no approved V11, no HCE UI integration"]
  };
  // Build a native glTF shape-key asset: V9 geometry + paired actual POSITION
  // and NORMAL deltas. Other primitives share all-zero accessors for each target.
  const doc=base.document,parts=[base.bin.slice(0,doc.buffers[0].byteLength)],align=n=>(n+3)&~3;
  let size=parts[0].length;
  function appendFloats(a){
    const pad=align(size)-size;if(pad){parts.push(new Uint8Array(pad));size+=pad;}
    const bytes=new Uint8Array(a.length*4),view=new DataView(bytes.buffer);for(let j=0;j<a.length;j++)view.setFloat32(j*4,a[j],true);
    const bufferView=doc.bufferViews.length;doc.bufferViews.push({buffer:0,byteOffset:size,byteLength:bytes.length,target:34962});parts.push(bytes);size+=bytes.length;
    const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(let j=0;j<a.length;j++){min[j%3]=Math.min(min[j%3],a[j]);max[j%3]=Math.max(max[j%3],a[j]);}
    const accessor=doc.accessors.length;doc.accessors.push({bufferView,componentType:5126,count:a.length/3,type:"VEC3",min,max});return accessor;
  }
  const morphs=targets.map(t=>({POSITION:appendFloats(t.dp),NORMAL:appendFloats(t.dn)})),zeros=new Map();
  for(let i=0;i<doc.meshes[0].primitives.length;i++){
    const prim=doc.meshes[0].primitives[i],count=doc.accessors[prim.attributes.POSITION].count;
    if(i===8)prim.targets=morphs;else{
      if(!zeros.has(count)){const z=appendFloats(new Float32Array(count*3));zeros.set(count,z);}
      prim.targets=targets.map(()=>({POSITION:zeros.get(count),NORMAL:zeros.get(count)}));
    }
  }
  if(doc.animations.some(a=>a.channels.some(c=>c.target.path==="weights")))throw Error("Unexpected preexisting morph animation");
  doc.meshes[0].weights=weights;doc.meshes[0].extras={...(doc.meshes[0].extras??{}),targetNames:targets.map(t=>t.id+(t.sign<0?"_minus":"_plus"))};
  doc.asset.generator="HONRO Sodan R5 topology-constrained research pilot";
  doc.asset.extras={...(doc.asset.extras??{}),sourceHash:api.V7_HASH,basisId:"sodan-v9-r5-pilot-r1",reviewOnly:true};
  doc.buffers[0].byteLength=size;
  const bin=new Uint8Array(align(size));let offset=0;for(const bytes of parts){bin.set(bytes,offset);offset+=bytes.length;}
  const json=JSON.stringify(doc),len=align(json.length),glb=new Uint8Array(28+len+bin.length),dv=new DataView(glb.buffer);
  dv.setUint32(0,0x46546c67,true);dv.setUint32(4,2,true);dv.setUint32(8,glb.length,true);dv.setUint32(12,len,true);dv.setUint32(16,0x4e4f534a,true);glb.fill(32,20,20+len);
  for(let j=0;j<json.length;j++){const c=json.charCodeAt(j);if(c>127)throw Error("Unexpected non-ASCII GLB metadata");glb[20+j]=c;}
  dv.setUint32(20+len,bin.length,true);dv.setUint32(24+len,0x004e4942,true);glb.set(bin,28+len);
  // Check that original V9 binary content is byte-identical in output;
  // targets are appended, not rewriting rig, weights, animations or textures.
  for(let i=0;i<parts[0].length;i++)if(glb[28+len+i]!==parts[0][i])throw Error("Changed V9 binary source");
  validation.originalV9BinaryPrefixBytes=parts[0].length;
  validation.outputBytes=glb.length;validation.animationCount=doc.animations.length;validation.jointCount=doc.skins[0].joints.length;validation.imageCount=doc.images.length;
  const asset={basisId:"sodan-v9-r5-pilot-r1",sourceHash:api.V7_HASH,basePreset:"V9",preset,controls:defs.map(({id,label,metric,unit})=>({id,label,metric,unit,range:[-1,1],role:"face skin primitive 8",verification:"geometry pilot only"})),
    targets:targets.map(t=>({id:t.id,sign:t.sign,scale:t.scale,anchors:t.anchorIds,deltas:Array.from({length:N},(_,i)=>[i,...Array.from(t.dp.subarray(3*i,3*i+3)),...Array.from(t.dn.subarray(3*i,3*i+3))]).filter(a=>a.slice(1).some(v=>v!==0))}))};
  return {glb,asset,validation,baseMeshes:Array.from({length:14},(_,i)=>({...readMesh(base,i),i})),combinedPositions:p,combinedNormals:combinedNormal};
}
const raw=readFileSync(new URL('../../topview/face-editor/candidates/sodan-v7.glb',import.meta.url));
if(createHash('sha256').update(raw).digest('hex')!==api.V7_HASH)throw Error('V7 hash mismatch');
const r=authorR5(api,raw,V9),prefix=process.argv[2]??'sodan-r5-pilot';
writeFileSync(prefix+'.glb',r.glb);
writeFileSync(prefix+'-targets.json',JSON.stringify(r.asset));
writeFileSync(prefix+'-validation.json',JSON.stringify(r.validation,null,2));
console.log(JSON.stringify(r.validation,null,2));
