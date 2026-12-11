// Recreate R3 from R2 and verify the sparse published patch is identical.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {packSurface,materializeR3,R3_SOURCE_HASH,R3_DERIVED_HASH} from '../../topview/face-editor/sodan-surface-r3.mjs';
export function refineSurface(document,bin){
 const dv=new DataView(bin.buffer,bin.byteOffset,bin.byteLength),prim=document.meshes[4].primitives[2];
 function acc(id){const a=document.accessors[id],v=document.bufferViews[a.bufferView],size={5126:4,5125:4,5123:2,5121:1}[a.componentType],n=a.type==="VEC3"?3:1,offset=(v.byteOffset||0)+(a.byteOffset||0),stride=v.byteStride||size*n,get={5126:"getFloat32",5125:"getUint32",5123:"getUint16",5121:"getUint8"}[a.componentType];return {a,offset,stride,rows:Array.from({length:a.count},(_,i)=>Array.from({length:n},(_,k)=>dv[get](offset+i*stride+k*size,true)))}}
 const P=acc(prim.attributes.POSITION),N=acc(prim.attributes.NORMAL),T=acc(prim.indices).rows.flat(),points=[],normals=[],inverse=[],groups=new Map();
 const norm=a=>{let l=Math.hypot(...a);return l>1e-14?a.map(x=>x/l):[0,0,1]},dist=(a,b)=>Math.hypot(...a.map((x,k)=>x-b[k])),dot=(a,b)=>a.reduce((s,x,k)=>s+x*b[k],0),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),smooth=(x,a,b)=>{let t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)},key=p=>p.map(v=>Math.round(v*1e7)).join(",");
 for(let i=0;i<P.rows.length;i++){const p=P.rows[i];let k=groups.get(key(p));if(k===undefined){k=points.length;groups.set(key(p),k);points.push(p.slice());normals.push([0,0,0])}inverse.push(k);for(let a=0;a<3;a++)normals[k][a]+=N.rows[i][a]}
 for(let i=0;i<normals.length;i++)normals[i]=norm(normals[i]);
 // Exclude lip core, nose, side silhouette, rear join and all other primitives.
 const weight=points.map(([x,y,z])=>(1-smooth(Math.abs(x),.035,.052))*smooth(y,1.344,1.353)*(1-smooth(y,1.395,1.403))*smooth(z,.094,.113)*smooth(Math.hypot(x/.026,(y-1.3822)/.0095),1,1.33));
 const fixed=new Set();for(const pi of [0,1,3])for(const p of acc(document.meshes[4].primitives[pi].attributes.POSITION).rows){const k=groups.get(key(p));if(k!==undefined)fixed.add(k)}for(const i of fixed)weight[i]=0;
 const selected=weight.map((w,i)=>w>1e-5?i:-1).filter(i=>i>=0),old=points.map(p=>p.slice()),nb=points.map(()=>new Set());
 for(let t=0;t<T.length;t+=3){let tri=T.slice(t,t+3).map(i=>inverse[i]);for(let i=0;i<3;i++){let a=tri[i],b=tri[(i+1)%3];if(a!==b){nb[a].add(b);nb[b].add(a)}}}
 function solve(A,b){let n=b.length,M=A.map((r,i)=>[...r,b[i]]);for(let k=0;k<n;k++){let p=k;for(let i=k+1;i<n;i++)if(Math.abs(M[i][k])>Math.abs(M[p][k]))p=i;[M[k],M[p]]=[M[p],M[k]];let v=M[k][k];if(Math.abs(v)<1e-10)return null;for(let j=k;j<=n;j++)M[k][j]/=v;for(let i=0;i<n;i++)if(i!==k){let c=M[i][k];for(let j=k;j<=n;j++)M[i][j]-=c*M[k][j]}}return M.map(r=>r[n])}
 const targets=points.map(p=>p.slice());
 for(const i of selected){const p=old[i],A=Array.from({length:6},()=>Array(6).fill(0)),b=Array(6).fill(0);let hits=0;
 for(let j=0;j<old.length;j++){let q=old[j],dx=(q[0]-p[0])/.009,dy=(q[1]-p[1])/.009,r=Math.hypot(dx,dy);if(r>=1.2||Math.abs(q[2]-p[2])>.010||q[2]<.095||dot(normals[i],normals[j])<.42)continue;const w=Math.exp(-2.5*r*r),v=[1,dx,dy,dx*dx,dx*dy,dy*dy];hits++;for(let k=0;k<6;k++){b[k]+=w*v[k]*(q[2]-p[2]);for(let l=0;l<6;l++)A[k][l]+=w*v[k]*v[l]}}
 if(hits<10)continue;for(let k=1;k<6;k++)A[k][k]+=1e-4;const fit=solve(A,b);if(fit)targets[i][2]+=clamp(fit[0],-.00045,.00045)*weight[i]*.85}
 const cross=(a,b,c)=>{let u=b.map((v,k)=>v-a[k]),v=c.map((v,k)=>v-a[k]);return [u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]};
 function quality(pos){let min=1;for(let t=0;t<T.length;t+=3){const tri=T.slice(t,t+3).map(i=>inverse[i]),a=cross(...tri.map(i=>old[i])),b=cross(...tri.map(i=>pos[i])),l=Math.hypot(...a);if(l<1e-12)continue;if(dot(a,b)<=0)return 0;min=Math.min(min,Math.hypot(...b)/l)}return min}
 let scale=1,q=quality(targets);while(q<.65&&scale>.0625){scale*=.5;for(const i of selected)targets[i][2]=old[i][2]+(targets[i][2]-old[i][2])*.5;q=quality(targets)}if(q<.65)throw Error("unsafe face surface");
 // Smooth authored normals only along welded topology; never across disconnected skin.
 let fair=normals.map(n=>n.slice());for(let pass=0;pass<4;pass++){let next=fair.map(n=>n.slice());for(const i of selected){let avg=[0,0,0],sum=0;for(const j of nb[i]){const d=dist(old[i],old[j]);if(d>.010||dot(normals[i],normals[j])<.35)continue;const w=Math.exp(-Math.pow(d/.005,2));sum+=w;for(let a=0;a<3;a++)avg[a]+=w*fair[j][a]}if(sum){avg=norm(avg);let w=.52*weight[i];next[i]=norm(fair[i].map((v,k)=>(1-w)*v+w*avg[k]))}}fair=next}
 let changed=0,normalChanged=0,maxMm=0,maxAngle=0,oldRough=0,newRough=0,numEdges=0;
 for(const i of selected)for(const j of nb[i])if(i<j&&weight[j]>.15&&weight[i]>.15){oldRough+=1-clamp(dot(normals[i],normals[j]),-1,1);newRough+=1-clamp(dot(fair[i],fair[j]),-1,1);numEdges++}
 for(let i=0;i<inverse.length;i++){const k=inverse[i];if(weight[k]<=1e-5)continue;const p=targets[k],n=norm(N.rows[i].map((v,a)=>v*(1-.88*weight[k])+.88*weight[k]*fair[k][a]));let d=Math.abs(p[2]-P.rows[i][2])*1000;if(d>1e-5){dv.setFloat32(P.offset+i*P.stride+8,p[2],true);P.rows[i][2]=Math.fround(p[2]);changed++;maxMm=Math.max(maxMm,d)}let angle=Math.acos(clamp(dot(norm(N.rows[i]),n),-1,1))*180/Math.PI;if(angle>1e-4){for(let a=0;a<3;a++)dv.setFloat32(N.offset+i*N.stride+a*4,n[a],true);normalChanged++;maxAngle=Math.max(maxAngle,angle)}}
 for(let a=0;a<3;a++){P.a.min[a]=Math.min(...P.rows.map(p=>p[a]));P.a.max[a]=Math.max(...P.rows.map(p=>p[a]))}
 const patch=document.materials[document.meshes[4].primitives[3].material];if(patch.name!=="F03_NapeSkin_Match")throw Error("wrong nape material");const previousRoughness=patch.pbrMetallicRoughness.roughnessFactor;patch.pbrMetallicRoughness.roughnessFactor=217/255;
 return {changed,normalChanged,maxMm,maxAngle,minAreaRatio:q,normalNeighbourEnergyBefore:oldRough/numEdges,normalNeighbourEnergyAfter:newRough/numEdges,scale,previousRoughness,napeRoughness:217/255,protectedSharedVertices:fixed.size};
}
export function regenerateR3(input){const v=new DataView(input.buffer,input.byteOffset,input.byteLength),l=v.getUint32(12,true);const document=JSON.parse(new TextDecoder().decode(input.subarray(20,20+l))),bin=new Uint8Array(input.subarray(28+l));const report=refineSurface(document,bin);return {out:packSurface(document,bin),report};}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){const input=new Uint8Array(readFileSync(process.argv[2]));const sha=x=>createHash('sha256').update(x).digest('hex');if(sha(input)!==R3_SOURCE_HASH)throw Error('Expected immutable R2 source');const {out,report}=regenerateR3(input);if(sha(out)!==R3_DERIVED_HASH||!Buffer.from(out).equals(Buffer.from(materializeR3(input))))throw Error('Derived surface mismatch');writeFileSync(process.argv[3],out);console.log(JSON.stringify({...report,sha256:sha(out)},null,2));}
