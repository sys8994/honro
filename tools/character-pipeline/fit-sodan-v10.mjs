// Sodan V10: single approved portrait, manually annotated pixel correspondences.
// The portrait is a painting, not an orthographic measurement. Jointly fit
// weak-perspective camera and editable R4 coefficients; regularize to V9.
// This is geometric alignment, NOT a likeness/beauty score.
import {readV7Glb,makeV7WideWarp,V7_WIDE_LIMITS,bakeV7WideGlb} from '../../topview/face-editor/sodan-v7.mjs';
import {SODAN_V9_PRESET} from '../../topview/face-editor/sodan-v9-preset.mjs';
export const REFERENCE='art/portraits/approved-v1/sodan.png';
export const REFERENCE_SIZE=[1024,1536];
// [name, primitive, bind-space seed XYZ, target pixel XY, uncertainty px]
// Negative X is the visible near side. Approximate annotations of the
// approved painting; hair-covered silhouette and uncertain depth omitted.
export const LANDMARKS=[
 ['near iris',6,[-.0314,.884,.100],[582,266],5],
 ['far iris',6,[.0314,.884,.100],[664,286],6],
 ['near outer canthus',2,[-.0509,.8877,.0773],[552,258],8],
 ['near inner canthus',2,[-.0157,.8813,.0979],[606,274],7],
 ['far inner canthus',2,[.0157,.8813,.0979],[648,290],8],
 ['far outer canthus',2,[.0509,.8877,.0773],[686,280],10],
 ['nose tip',8,[-.0013,.8454,.1333],[636,326],6],
 ['near mouth corner',8,[-.026,.816,.104],[580,376],7],
 ['far mouth corner',8,[.026,.816,.104],[630,370],9],
 ['upper lip centre',8,[0,.8184,.1237],[607,366],6],
 ['lower lip centre',8,[0,.8112,.1163],[605,380],6],
 ['chin apex',8,[0,.7795,.1146],[587,427],10],
 ['near brow arch',5,[-.046,.920,.113],[609,241],10],
 ['far brow arch',5,[.046,.920,.113],[675,255],11]
];
const ids=['faceOval','jawWidth','malarWidth','malarDepth','lowerFaceLength','chinWidth','chinProjection','midfaceLength','eyeSpan','eyeAperture','eyeTilt','eyeSpacing','eyeUpperArc','eyeLowerArc','browArch','browHeight','radixProjection','tipProjection','noseLength','alarWidth','lipSpan','lipProjection','mouthHeight','upperLipVolume','lowerLipVolume','mouthGap'];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function fitSodanV10(input){
 const model=readV7Glb(input),prior=migrateV7Parameters(SODAN_V8_PRESET);
 const positions=model.primitives.map(p=>model.floats(p.attributes.POSITION).values);
 const landmarks=LANDMARKS.map(([name,i,seed,pixel,sigma])=>{
   const p=positions[i];let best=Infinity,index=0;
   for(let j=0;j<p.length;j+=3){const d=(p[j]-seed[0])**2+(p[j+1]-seed[1])**2+(p[j+2]-seed[2])**2;if(d<best){best=d;index=j/3;}}
   return {name,primitive:i,index,point:Array.from(p.subarray(index*3,index*3+3)),pixel,sigma};
 });
 // yaw, pitch, roll (rad), scale px/metre, translation px
 const camera0=[-.62,.04,.20,1800,610,303],cameraBounds=[[-1.05,-.32],[-.32,.32],[-.18,.40],[1100,2500],[500,720],[200,420]];
 const project=(q,c)=>{
   const [yaw,pitch,roll,scale,tx,ty]=c,x=q[0],y=q[1]-.862,z=q[2]-.09;
   const X=x*Math.cos(yaw)-z*Math.sin(yaw),D=x*Math.sin(yaw)+z*Math.cos(yaw);
   const Y=y*Math.cos(pitch)-D*Math.sin(pitch);
   return [tx+scale*(X*Math.cos(roll)+Y*Math.sin(roll)),ty+scale*(X*Math.sin(roll)-Y*Math.cos(roll))];
 };
 function measure(parameters,camera){
   const warp=makeV7WideWarp(parameters);
   return landmarks.map(l=>{const pixel=project(warp.map(...l.point,l.primitive),camera);return {...l,projected:pixel,error:Math.hypot(pixel[0]-l.pixel[0],pixel[1]-l.pixel[1])};});
 }
 function score(p,c){
   const residual=measure(p,c);
   const data=residual.reduce((s,l)=>{const t=l.error/l.sigma;return s+(t<2?t*t:4*t-4)},0);
   const reg=ids.reduce((s,id)=>s+.18*((p[id]-prior[id])/.45)**2,0);
   return {data,reg,total:data+reg,rms:Math.sqrt(residual.reduce((s,l)=>s+l.error*l.error,0)/residual.length),residual};
 }
 function search(parameters,camera,shape){
   const p={...parameters},c=[...camera];let best=score(p,c).total;
   const camSteps=[.045,.035,.035,65,7,7];
   for(const factor of [1,.5,.25,.125,.0625,.03125]){
     for(let sweep=0;sweep<35;sweep++){
       let changed=false;
       for(let j=0;j<c.length;j++){
         const old=c[j];let chosen=old;
         for(const dir of [-1,1]){c[j]=clamp(old+dir*factor*camSteps[j],...cameraBounds[j]);const cost=score(p,c).total;if(cost<best-1e-8){best=cost;chosen=c[j];changed=true;}}
         c[j]=chosen;
       }
       if(shape)for(const id of ids){
         const old=p[id];let chosen=old;
         for(const dir of [-1,1]){
           p[id]=clamp(old+dir*factor*.10,Math.max(V7_WIDE_LIMITS[id][0],prior[id]-.8),Math.min(V7_WIDE_LIMITS[id][1],prior[id]+.8));
           const cost=score(p,c).total;if(cost<best-1e-8){best=cost;chosen=p[id];changed=true;}
         }
         p[id]=chosen;
       }
       if(!changed)break;
     }
   }
   return {parameters:p,camera:c,score:score(p,c)};
 }
 const base=search(prior,camera0,false),fit=search(prior,base.camera,true);
 // Respect actual source mesh safety, rather than ignoring an invalid fit.
 let accepted;
 for(const gain of [1,.75,.5,.25,0]){
   const p=Object.fromEntries(Object.keys(prior).map(id=>[id,Math.round((prior[id]+gain*(fit.parameters[id]-prior[id]))*10000)/10000]));
   try{bakeV7WideGlb(input,p);const r=search(p,fit.camera,false);if(r.score.data<=base.score.data+1e-6){accepted={...r,gain};break;}}catch(e){if(e.name!=='V7ShapeRangeError')throw e;}
 }
 if(!accepted)throw Error('No safe V10 candidate');
 return {reference:REFERENCE,referenceSize:REFERENCE_SIZE,method:'approximate painted landmarks + weak-perspective camera, R4 constrained regularized fit from V9',parameters:accepted.parameters,camera:accepted.camera,gain:accepted.gain,baseline:{rmsPx:base.score.rms,loss:base.score.data,camera:base.camera},candidate:{rmsPx:accepted.score.rms,loss:accepted.score.data,regularization:accepted.score.reg},landmarks:accepted.score.residual};
}

import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const source=readFileSync(new URL('../../topview/face-editor/candidates/sodan-v7.glb',import.meta.url));
 const fit=fitSodanV10(source),out=resolve(process.argv[2]||'_local/sodan-v10-fit');
 mkdirSync(out,{recursive:true});
 writeFileSync(resolve(out,'fit.json'),JSON.stringify(fit,null,2)+'\n');
 writeFileSync(resolve(out,'sodan-v10.glb'),bakeV7WideGlb(source,fit.parameters));
 console.log(JSON.stringify(fit,null,2));
}
