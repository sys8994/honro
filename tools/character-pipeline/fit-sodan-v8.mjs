// Deterministic V8 fit of the exact HCE controls. Targets are manually
// art-directed bind-space displacement constraints (mm), not a calibrated
// pixel correspondence or automatic likeness score.
import {readV7Glb,makeV7Warp,bakeV7Glb} from '../../topview/face-editor/sodan-v7.mjs';
export const V8_PRIOR=Object.freeze({foreheadProjection:-.65,radixProjection:.55,dorsumProjection:.08,tipProjection:-.38,alarWidth:.18,eyeSpan:-.23,eyeAperture:-.18,eyeTilt:-.23,eyeSocketDepth:.12,eyeUpperArc:-.05,eyeLowerArc:-.10,browArch:-.28,lipProjection:-.35,lipSpan:-.18,upperLipVolume:.12,lowerLipVolume:.28,mouthGap:-.40,faceOval:-.30,lowerFaceLength:.32,midfaceLength:.27,chinProjection:-.08});
export function fitSodanV8(input){
  const model=readV7Glb(input),ids=Object.keys(V8_PRIOR),points=model.primitives.map(p=>{
    const a=model.floats(p.attributes.POSITION).values;
    return Array.from({length:a.length/3},(_,i)=>[a[i*3],a[i*3+1],a[i*3+2]]);
  });
  const near=(i,x,y,z)=>[i,points[i].reduce((a,b)=>Math.hypot(b[0]-x,b[1]-y,b[2]-z)<Math.hypot(a[0]-x,a[1]-y,a[2]-z)?b:a)];
  const p={forehead:near(8,0,.9422,.1058),root:near(8,-.0048,.8907,.116),bridge:near(8,-.0039,.8669,.1237),tip:near(8,-.0013,.8454,.1333),ala:near(8,.018,.841,.121),chin:near(8,0,.7795,.1146),cheek:near(8,.066,.831,.077),inner:near(2,.0157,.8813,.0979),outer:near(2,.0509,.8877,.0773),eyeTop:near(2,.038,.8907,.0882),eyeBottom:near(2,.0359,.8722,.0874),iris:near(6,.0314,.884,.100),brow:near(5,.046,.920,.113),upper:near(8,0,.8184,.1237),lower:near(8,0,.8112,.1163),corner:near(8,.026,.816,.104),mouthUpperSeam:near(8,0,.8163,.1204),mouthLowerSeam:near(8,0,.8154,.1163)};
  const goals=[];
  const single=(name,a,axis,target,scale=1.5)=>goals.push({name,terms:[[p[a],axis,1]],target,scale});
  const diff=(name,a,b,axis,target,scale=1.5)=>goals.push({name,terms:[[p[a],axis,1],[p[b],axis,-1]],target,scale});
  single('forehead setback','forehead',2,-5.8,1.2);
  single('radix forward','root',2,4.5,1.2);
  single('dorsum continuity','bridge',2,1.2,1.5);
  single('nose tip setback','tip',2,-3.3,1.2);
  single('alar width per side','ala',0,.65);
  single('cheek contour per side','cheek',0,-1.5);
  single('chin depth','chin',2,-.5,1.6);
  diff('lower face length','tip','chin',1,2.8);
  diff('midface length','iris','tip',1,1.5);
  diff('eye width','outer','inner',0,-1.3,1.4);
  diff('eye aperture','eyeTop','eyeBottom',1,-.7,1.2);
  diff('eye corner tilt','outer','inner',1,-.9,1.4);
  single('orbit depth','iris',2,.6,1.7);
  single('brow arch','brow',1,-.7,1.4);
  single('upper lip setback','upper',2,-3,1.2);
  single('lower lip setback','lower',2,-2.5,1.4);
  single('mouth width per side','corner',0,-.7,1.4);
  diff('lip vertical contour','upper','lower',1,.7,1.2);
  diff('mouth seam','mouthUpperSeam','mouthLowerSeam',1,-.25,1.1);
  const measure=warp=>goals.map(g=>g.terms.reduce((sum,[[i,pt],k,sign])=>sum+sign*1000*(warp.map(...pt,i)[k]-pt[k]),0));
  const A=ids.map(id=>measure(makeV7Warp({[id]:1})));
  const x=ids.map(id=>V8_PRIOR[id]),lambda=.32;
  let y=goals.map((_,i)=>x.reduce((s,v,j)=>s+v*A[j][i],0));
  for(let iteration=0;iteration<120;iteration++)for(let j=0;j<x.length;j++){
    let num=lambda*(V8_PRIOR[ids[j]]-x[j]),den=lambda;
    for(let i=0;i<goals.length;i++){const g=goals[i],w=1/g.scale**2;num+=w*A[j][i]*(g.target-y[i]);den+=w*A[j][i]**2}
    const next=Math.max(-1,Math.min(1,x[j]+num/den)),delta=next-x[j];x[j]=next;
    for(let i=0;i<goals.length;i++)y[i]+=A[j][i]*delta;
  }
  const parameters=Object.fromEntries(ids.map((id,j)=>[id,Math.round(x[j]*10000)/10000]));
  const actual=measure(makeV7Warp(parameters)),baseLoss=goals.reduce((s,g)=>s+(g.target/g.scale)**2,0),
    finalLoss=goals.reduce((s,g,i)=>s+((g.target-actual[i])/g.scale)**2,0);
  return {parameters,baseLoss,finalLoss,metrics:goals.map((g,i)=>({name:g.name,targetMm:g.target,actualMm:+actual[i].toFixed(3)}))};
}

// Run: node tools/character-pipeline/fit-sodan-v8.mjs [output-directory]
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const source=readFileSync(new URL('../../topview/face-editor/candidates/sodan-v7.glb',import.meta.url));
 const result=fitSodanV8(source),out=resolve(process.argv[2]||'_local/sodan-v8-fit');
 mkdirSync(out,{recursive:true});
 writeFileSync(resolve(out,'fit.json'),JSON.stringify(result,null,2)+'\n');
 writeFileSync(resolve(out,'sodan-v8.glb'),bakeV7Glb(source,result.parameters));
 console.log(JSON.stringify(result,null,2));
}
