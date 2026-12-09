import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as api from '../../topview/face-editor/sodan-v7.mjs';
import {SODAN_V8_PRESET as V8} from '../../topview/face-editor/sodan-v8-preset.mjs';
import {SODAN_V9_PRESET as V9} from '../../topview/face-editor/sodan-v9-preset.mjs';
import {SODAN_V10_PRESET as V10} from '../../topview/face-editor/sodan-v10-preset.mjs';
function auditR4(api, raw, presets, selected=["V7","V8","V9","V10"]){
  const {readV7Glb,V7_WIDE_CONTROLS:controls,makeV7WideWarp,makeV7Warp,migrateV7Parameters,deformV7,verifyV7Triangles,resolveWideEdit}=api;
  const {document,primitives,floats,dv}=readV7Glb(raw);
  const mesh=primitives.map((p,i)=>{
    const a=document.accessors[p.indices],v=document.bufferViews[a.bufferView],off=(v.byteOffset??0)+(a.byteOffset??0);
    if(a.componentType!==5123)throw Error("Expected unsigned short indices");
    return {p:floats(p.attributes.POSITION).values,n:floats(p.attributes.NORMAL).values,indices:Uint16Array.from({length:a.count},(_,j)=>dv.getUint16(off+2*j,true)),role:document.materials[p.material].name,i};
  });
  const ids=controls.map(c=>c.id), zero=Object.fromEntries(ids.map(id=>[id,0]));
  const profiles={V7:zero,V8:{...zero,...migrateV7Parameters(presets.V8)},V9:{...zero,...presets.V9},V10:{...zero,...presets.V10}};
  // Fixed bind-space sampling windows, NOT hand-annotated anatomical landmarks.
  // The aim is triage and signed response, not proof of semantic sufficiency.
  const windows={
    head:[8,9,10,11,13],face:[8],cheek:[8],jaw:[8],chin:[8],neck:[10,11],forehead:[8],
    eye:[8,2,3,4,6,7],lid:[8,3,4],brow:[5],nose:[8],radix:[8],dorsum:[8],tip:[8],alar:[8],
    mouth:[8,1],upperLip:[8,1],lowerLip:[8,1],hair:[13],knot:[13]
  };
  const contains=(region,x,y,z)=>{const a=Math.abs(x);switch(region){
    case "head":return y>.815;
    case "face":return y>.778&&y<.94&&z>.05;
    case "cheek":return a>.035&&y>.825&&y<.88&&z>.055;
    case "jaw":return y<.83&&y>.778&&a>.015&&z>.04;
    case "chin":return y<.817&&a<.035&&z>.055;
    case "neck":return y>.734&&y<.823;
    case "forehead":return y>.908&&z>.06;
    case "eye":case "lid":return a>.012&&a<.085&&y>.859&&y<.905&&z>.065;
    case "brow":return true;
    case "nose":return a<.025&&y>.835&&y<.905&&z>.08;
    case "radix":return a<.018&&y>.875&&y<.903&&z>.08;
    case "dorsum":return a<.018&&y>.853&&y<.882&&z>.09;
    case "tip":return a<.016&&y>.835&&y<.86&&z>.112;
    case "alar":return a>.007&&a<.028&&y>.835&&y<.861&&z>.09;
    case "mouth":return a<.038&&y>.802&&y<.836&&z>.08;
    case "upperLip":return a<.032&&y>.817&&y<.836&&z>.08;
    case "lowerLip":return a<.032&&y>.801&&y<.818&&z>.08;
    case "hair":return y>.79;
    case "knot":return z<-.015&&y<.92;
  }};
  const specs={
    headWidth:["head","width"],headHeight:["head","headHeight"],headDepth:["head","depth"],faceWidth:["face","width"],malarWidth:["cheek","width"],malarDepth:["cheek","z"],jawWidth:["jaw","width"],chinWidth:["chin","width"],chinHeight:["chin","down"],chinDepth:["chin","z"],neckVolume:["neck","width"],
    eyeOpeningWidth:["lid","eyeWidth"],eyeOpeningHeight:["lid","eyeHeight"],eyeSize:["eye","eyeSize"],eyeSpacing:["eye","width"],outerLid:["lid","eyeTilt"],upperLid:["lid","up"],lowerLid:["lid","up"],browHeight:["brow","up"],browAngle:["brow","eyeTilt"],browGap:["brow","width"],
    noseWidth:["nose","width"],noseTipDepth:["tip","z"],noseBridge:["dorsum","z"],noseLength:["tip","down"],mouthWidth:["mouth","width"],mouthDepth:["mouth","z"],mouthHeight:["mouth","up"],mouthCorner:["mouth","corner"],lipFullness:["mouth","lipHeight"],
    hairWidth:["hair","width"],hairHeight:["hair","up"],hairVolume:["hair","depth"],parting:["hair","x"],fringeVolume:["hair","z"],knotLength:["knot","down"],knotWidth:["knot","width"],
    foreheadProjection:["forehead","z"],faceOval:["face","width"],lowerFaceLength:["chin","down"],chinProjection:["chin","z"],midfaceLength:["nose","down"],radixProjection:["radix","z"],dorsumProjection:["dorsum","z"],tipProjection:["tip","z"],alarWidth:["alar","width"],
    eyeSpan:["eye","eyeWidth"],eyeAperture:["lid","eyeHeight"],eyeTilt:["lid","eyeTilt"],eyeSocketDepth:["eye","z"],lipProjection:["mouth","z"],lipSpan:["mouth","width"],upperLipVolume:["upperLip","up"],lowerLipVolume:["lowerLip","down"],eyeUpperArc:["lid","upperArc"],eyeLowerArc:["lid","lowerArc"],mouthGap:["mouth","lipHeight"],browArch:["brow","arch"]
  };
  const sign=x=>Math.sign(x);
  function direction(kind,x,y,z){
    switch(kind){
      case "width":return [sign(x),0,0];case "headHeight":return [0,sign(y-.855),0];case "depth":return [0,0,sign(z-.018)];
      case "z":return [0,0,1];case "x":return [1,0,0];case "up":return [0,1,0];case "down":return [0,-1,0];
      case "eyeWidth":return [sign(x-sign(x)*.033),0,0];case "eyeHeight":return [0,sign(y-.884),0];
      case "eyeSize":return [sign(x-sign(x)*.033)/Math.SQRT2,sign(y-.884)/Math.SQRT2,0];
      case "eyeTilt":return [0,sign(Math.abs(x)-.034),0];case "corner":return [0,Math.abs(x)>.016?1:0,0];
      case "lipHeight":return [0,sign(y-.818),0];case "upperArc":return [0,y>.884&&Math.abs(Math.abs(x)-.032)<.018?1:0,0];
      case "lowerArc":return [0,y<.884&&Math.abs(Math.abs(x)-.032)<.018?-1:0,0];
      case "arch":return [0,Math.abs(Math.abs(x)-.046)<.018?1:-1,0];
      default:throw Error("Unknown metric "+kind);
    }
  }
  const samples=ids.map(id=>{
    const [region,kind]=specs[id],out=[];
    for(const m of mesh){if(!windows[region].includes(m.i))continue;
      for(let j=0;j<m.p.length;j+=3){const [x,y,z]=m.p.subarray(j,j+3);if(!contains(region,x,y,z))continue;const d=direction(kind,x,y,z);if(d.some(Boolean))out.push([m.i,j,d]);}}
    if(!out.length)throw Error("Empty sampling mask "+id);
    return {id,region,kind,out};
  });
  const evaluate=(parameters,legacy=false)=>{
    const w=(legacy?makeV7Warp:makeV7WideWarp)(parameters);let minArea=1;
    const p=mesh.map(m=>{if(m.i===0||m.i===12)return m.p;
      const d=deformV7(m.p,m.n,m.i,w);
      if(d.changed)minArea=Math.min(minArea,verifyV7Triangles(m.p,d.positions,m.indices));
      return d.positions;
    });
    return {p,minArea};
  };
  const r=v=>Math.round(v*1e6)/1e6;
  function metric(sample,a,b){let s=0;for(const [i,j,d] of sample.out)for(let k=0;k<3;k++)s+=(b[i][j+k]-a[i][j+k])*d[k];return 1000*s/sample.out.length;}
  function difference(sample,a,b){
    const inside=new Set(sample.out.map(([i,j])=>i+":"+j));
    let energy=0,outside=0,max=0;const roleMax=[];
    for(let i=0;i<a.length;i++){let rm=0;
      for(let j=0;j<a[i].length;j+=3){const d=(b[i][j]-a[i][j])**2+(b[i][j+1]-a[i][j+1])**2+(b[i][j+2]-a[i][j+2])**2;energy+=d;if(!inside.has(i+":"+j))outside+=d;rm=Math.max(rm,d);}
      roleMax.push(r(1000*Math.sqrt(rm)));max=Math.max(max,rm);
    }
    return {maxMm:r(1000*Math.sqrt(max)),outsideEnergyFraction:r(energy?outside/energy:0),roleMaxMm:roleMax};
  }
  function jacobiEigenvalues(A){
    A=A.map(row=>row.slice());const n=A.length;
    for(let sweep=0;sweep<80;sweep++){let max=0;for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const v=A[i][j];max=Math.max(max,Math.abs(v));if(Math.abs(v)<1e-12)continue;const phi=.5*Math.atan2(2*v,A[j][j]-A[i][i]),c=Math.cos(phi),s=Math.sin(phi),ii=A[i][i],jj=A[j][j];
      for(let k=0;k<n;k++)if(k!==i&&k!==j){const x=A[k][i],y=A[k][j];A[k][i]=A[i][k]=c*x-s*y;A[k][j]=A[j][k]=s*x+c*y;}
      A[i][i]=c*c*ii-2*c*s*v+s*s*jj;A[j][j]=s*s*ii+2*c*s*v+c*c*jj;A[i][j]=A[j][i]=0;
    }if(max<1e-10)break;}
    return A.map((row,i)=>row[i]).sort((a,b)=>b-a);
  }
  const dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0);
  const norm=a=>Math.sqrt(dot(a,a));
  const spectrum=columns=>{
    const gram=columns.map(a=>columns.map(b=>dot(a,b)));
    const singular=jacobiEigenvalues(gram).map(v=>Math.sqrt(Math.max(0,v)));
    return {singular:singular.map(r),relativeRank1pct:singular.filter(v=>v>singular[0]*.01).length,relativeRank5pct:singular.filter(v=>v>singular[0]*.05).length};
  };
  const testEig=jacobiEigenvalues([[2,1],[1,2]]);
  if(Math.abs(testEig[0]-3)>1e-9||Math.abs(testEig[1]-1)>1e-9)throw Error("Eigen regression");
  const base=mesh.map(m=>m.p),faceIds=controls.filter(c=>c.group!=="hair").map(c=>c.id);
  // Use the actual R4 map at +/- 0.01 for the local Jacobian (metres -> mm).
  const h=.01, columns=[],J=samples.map(()=>[]);
  for(const id of ids){
    const w1=makeV7WideWarp({[id]:h}),w2=makeV7WideWarp({[id]:-h});
    const a=mesh.map(m=>Float64Array.from(m.p)),b=mesh.map(m=>Float64Array.from(m.p));
    for(const m of mesh)for(let j=0;j<m.p.length;j+=3){
      a[m.i].set(w2.map(...m.p.subarray(j,j+3),m.i),j);
      b[m.i].set(w1.map(...m.p.subarray(j,j+3),m.i),j);
    }
    if(faceIds.includes(id))columns.push(Float64Array.from(b[8],(v,i)=>(v-a[8][i])/(2*h)));
    samples.forEach((sample,k)=>J[k].push(metric(sample,a,b)/(2*h)));
  }
  const normalized=columns.map(c=>{const n=norm(c);return c.map(x=>n?x/n:0);});
  const pairs=[];for(let i=0;i<normalized.length;i++)for(let j=i+1;j<normalized.length;j++){const cos=dot(normalized[i],normalized[j]);if(Math.abs(cos)>.85)pairs.push([faceIds[i],faceIds[j],r(cos)]);}
  pairs.sort((a,b)=>Math.abs(b[2])-Math.abs(a[2]));
  const normalizedRows=J.map(row=>{const n=norm(row);return row.map(x=>n?x/n:0);});
  const semanticColumns=ids.map((_,j)=>normalizedRows.map(row=>row[j]));
  const v8Original=evaluate(presets.V8,true),v8Migrated=evaluate(profiles.V8);
  let migrationMax=0;for(let i=0;i<mesh.length;i++)for(let j=0;j<mesh[i].p.length;j++)migrationMax=Math.max(migrationMax,Math.abs(v8Original.p[i][j]-v8Migrated.p[i][j]));
  const rows=[],summary={};
  for(const name of selected){
    const previous=profiles[name],baseline=evaluate(previous);let limited=0,zeroEffect=0,wrongSign=0,minArea=1,minRatio=1;
    for(let k=0;k<controls.length;k++){
      const {id,min,max}=controls[k],sample=samples[k];
      for(const requested of [min,0,max]){
        let reason=null;
        const req={...previous,[id]:requested};
        let latest;
        const check=p=>{try{latest=evaluate(p);}catch(e){reason=e.message;throw e;}};
        const resolved=resolveWideEdit(previous,req,check);
        // The last attempted check may be rejected; evaluate the actual accepted values.
        const final=evaluate(resolved.parameters),applied=resolved.parameters[id],change=applied-previous[id];
        const signedMm=metric(sample,baseline.p,final.p),d=difference(sample,baseline.p,final.p);
        if(resolved.limited)limited++;
        if(Math.abs(change)>1e-5&&Math.abs(signedMm)<.05)zeroEffect++;
        if(Math.abs(change)>1e-5&&signedMm*change<-.00001)wrongSign++;
        const desired=requested-previous[id],ratio=desired===0?1:Math.abs(change/desired);minRatio=Math.min(minRatio,ratio);
        minArea=Math.min(minArea,final.minArea);
        rows.push({baseline:name,id,requested,applied,previous:previous[id],limited:resolved.limited,reason:resolved.limited?reason:null,signedProxyMm:r(signedMm),minAreaRatio:r(final.minArea),...d});
      }
    }
    summary[name]={cases:controls.length*3,limited,weakProxy:zeroEffect,oppositeProxy:wrongSign,minArea:r(minArea),minAppliedFraction:r(minRatio),baselineArea:r(baseline.minArea)};
  }
  return {scope:"Exact R4 evaluator/triangle/range transaction on real GLB; no browser, no anatomical gate",units:"native bind-space mm",primitiveRoles:mesh.map(m=>({primitive:m.i,role:m.role,vertices:m.p.length/3})),sampleDefinitions:samples.map(s=>({id:s.id,region:s.region,kind:s.kind,count:s.out.length})),ids,faceIds,v8MigrationMaxCoordinateMm:r(migrationMax*1000),vertexSpectrum:spectrum(normalized),proxySpectrum:spectrum(semanticColumns),cosinePairs:pairs,proxyJacobianMmPerUnit:J.map(row=>row.map(r)),summary,rows};
}
const raw=readFileSync(new URL('../../topview/face-editor/candidates/sodan-v7.glb',import.meta.url));
if(createHash('sha256').update(raw).digest('hex')!==api.V7_HASH)throw Error('V7 asset hash mismatch');
const result=auditR4(api,raw,{V8,V9,V10},process.argv.length>3?process.argv.slice(3):undefined);
writeFileSync(process.argv[2]??'sodan-r4-audit.json',JSON.stringify(result));
console.log(JSON.stringify({summary:result.summary,vertexSpectrum:result.vertexSpectrum,proxySpectrum:result.proxySpectrum,cosinePairs:result.cosinePairs,migration:result.v8MigrationMaxCoordinateMm},null,2));
