import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import * as api from '../face-editor/sodan-r5-pilot-core.mjs';
function runPilotTests(api,parsed){
 const ev=api.pilotEvaluator(parsed),ids=api.CONTROLS.map(c=>c.id),rows=[],assert=(x,m)=>{if(!x)throw Error(m)};
 const near=(a,b,t=1e-7)=>Math.abs(a-b)<t;
 for(const id of ids)for(const sign of [-1,1]){
  const p={...api.ZERO,[id]:sign},d=ev.check(p);
  assert(d.response[id]*sign>0.1,id+" wrong or weak intended sign");
  rows.push({id,sign,response:d.response,area:d.minAreaRatio});
 }
 const neutral=ev.check(api.ZERO),def=ev.check(parsed.parameters);
 assert(neutral.minAreaRatio===1,"zero changed");
 let safe=0,rejected=0,minArea=1,limited=0;
 for(let bits=0;bits<64;bits++){
  const p=Object.fromEntries(ids.map((id,i)=>[id,bits&(1<<i)?1:-1]));
  try{const d=ev.check(p);safe++;minArea=Math.min(minArea,d.minAreaRatio);}
  catch(e){if(e.name!=="V7ShapeRangeError")throw e;rejected++;}
 }
 for(const id of ids)for(const value of [-1,0,1]){
  const result=ev.edit(parsed.parameters,id,value);if(result.limited)limited++;
  assert(ids.filter(x=>x!==id).every(x=>result.parameters[x]===parsed.parameters[x]),"Other control changed");
 }
 let rejectedProfile=0;
 for(const x of [{...api.profileOf(parsed.parameters),basisId:"legacy"}, {...api.profileOf(parsed.parameters),parameters:{...api.ZERO,tipRotation:2}}]){
  try{api.readProfile(x);}catch{rejectedProfile++;}
 }
 assert(rejectedProfile===2,"Invalid profile accepted");
 const profile=api.readProfile(JSON.parse(JSON.stringify(api.profileOf(parsed.parameters))));
 assert(ids.every(id=>near(profile[id],parsed.parameters[id])),"JSON roundtrip");
 const edited={...parsed.parameters,chinRoundness:.25,radixHeight:.2},a=ev.check(edited);
 const encoded=api.exportPilotGlb(parsed,edited),reimport=api.parsePilotGlb(encoded),after=api.pilotEvaluator(reimport).check(reimport.parameters);
 assert(ids.every(id=>near(reimport.parameters[id],edited[id])),"GLB weights roundtrip");
 assert(a.positions.every((x,i)=>x===after.positions[i]),"GLB geometry mismatch");
 assert(parsed.bin.length===reimport.bin.length&&parsed.bin.every((x,i)=>x===reimport.bin[i]),"GLB binary changed");
 return {endpoints:rows,neutralArea:neutral.minAreaRatio,defaultArea:def.minAreaRatio,defaultMetrics:def.response,corners:{safe,rejected,minArea},defaultTransactions:{cases:18,limited},rejectedProfiles:rejectedProfile,profileRoundtrip:true,glbPositionRoundtrip:true,binRoundtrip:true};
}
const raw=readFileSync(new URL('../../art/characters3d/sodan/vita-review/r5/sodan-r5-pilot.glb',import.meta.url));
if(createHash('sha256').update(raw).digest('hex')!==api.ASSET_SHA256)throw Error('R5 asset hash mismatch');
console.log(JSON.stringify(runPilotTests(api,api.parsePilotGlb(raw)),null,2));
