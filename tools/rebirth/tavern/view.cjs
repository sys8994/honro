#!/usr/bin/env node
// glbview.cjs with the game's own leaf shader and paper glow, so that straw and lamps are judged as they ship. Same arguments.
const fs=require('fs'),path=require('path'),Module=require('module');
const file=path.resolve(__dirname,'../glbview.cjs');
let code=fs.readFileSync(file,'utf8').replace(/^#!.*/,'');
const swap=(a,b)=>{if(!code.includes(a))throw Error('glbview.cjs changed: '+a.slice(0,60));code=code.replace(a,()=>b);};
swap("await import('/topview/characters/world-api.mjs');","await import('/topview/characters/world-api.mjs');const {foliageMaterial}=await import('/topview/src/rebirth/foliage.mjs');");
swap("if(/^RB_foliage/.test(x.name)){x.vertexColors=false;x.alphaTest=.45;x.transparent=false;x.side=THREE.DoubleSide;}",
 "if(!x.userData.seen){x.userData.seen=1;for(const t of [x.map,x.normalMap,x.roughnessMap])if(t)t.anisotropy=8;if(/^RB_foliage/.test(x.name))foliageMaterial(x,{sway:.05,key:x.name});if(x.name==='Warm hanji paper'){x.emissive.setRGB(1,.50,.19);x.emissiveIntensity=1.5;}}");
const m=new Module(file);m.filename=file;m.paths=Module._nodeModulePaths(path.dirname(file));m._compile(code,file);
