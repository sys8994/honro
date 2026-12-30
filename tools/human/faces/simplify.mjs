import {pathToFileURL} from 'node:url';
const {MeshoptSimplifier:M}=await import(pathToFileURL(process.env.HONRO_GLTF_TOOLS+'/node_modules/meshoptimizer/index.js'));
import fs from 'fs';await M.ready;
const [,,f,out]=process.argv,d=JSON.parse(fs.readFileSync(f)),P=new Float32Array(d.P),A=new Float32Array(d.A),I=new Uint32Array(d.I);
const [r,e]=M.simplifyWithAttributes(I,P,3,A,d.a,d.w,null,d.n*3,1,d.lock?['LockBorder']:[]);
fs.writeFileSync(out,JSON.stringify([...r]));console.log(I.length/3,'→',r.length/3,e);
