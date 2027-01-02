#!/usr/bin/env node
// node tools/genesis/act2/places/build.mjs <folder with node_modules> [name …] [--fast] [--catalog]
// Shapes of the act 2 places → topview/assets/rebirth/act2/places/<name>.glb,
// and their rows of topview/editable/terrain/doodads.json (--catalog alone: rows only).
import {execFileSync} from 'node:child_process';
import {mkdirSync,statSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {bake,Model,tiers,writePlace} from './lib.mjs';
import {writeCatalog} from './catalog.mjs';

const [deps,...rest]=process.argv.slice(2),want=rest.filter(a=>!a.startsWith('--')),fast=rest.includes('--fast');
const root=fileURLToPath(new URL('../../../../',import.meta.url)),out=root+'topview/assets/rebirth/act2/places/',raw=root+'_local/genesis/places/';
mkdirSync(raw,{recursive:true});mkdirSync(out,{recursive:true});
if(!rest.includes('--catalog')||want.length){
  const props={};for(const file of ['forest','works','village','summit','garden','passage','after','quiet','castle','craft','under','weir','river','strand','pagoda','landscape','dwell','act4-01','houses','streets','act4-05','act4-06','act1-10','act3-01','act3-02','act3-08','act3-10','act3-03','act2-07','act2-06','act2-10','act2-03','act3-05','yeonmok','broadleaf','waterside','streetlife'])Object.assign(props,(await import('./'+file+'.mjs').catch(e=>{if(e.code!=='ERR_MODULE_NOT_FOUND')throw e;return {default:{}};})).default);
  for(const [name,prop] of Object.entries(props)){
    if(want.length&&!want.includes(name))continue;
    const t=Date.now(),parts=prop.make(),{ratios,errors,first,keep,...how}=prop.bake??{};
    bake(parts,{...how,...(fast?{rays:9}:{})});
    const levels=tiers(parts,ratios,errors,keep);if(first)levels[0]=tiers(parts,[first[0]],[first[1]])[1];
    writePlace(raw+name+'.glb',levels);
    execFileSync(process.execPath,[root+'tools/rebirth/pack-glb.mjs',deps,raw+name+'.glb',out+name+'.glb'],{stdio:['ignore','ignore','inherit']});
    const count=l=>Object.values(l).reduce((n,p)=>n+(p.model??p).triangles,0),[a,b]=Object.values(parts).map(p=>(p.model??p).bounds()).reduce((s,b)=>s?[s[0].map((v,i)=>Math.min(v,b[0][i])),s[1].map((v,i)=>Math.max(v,b[1][i]))]:b,null);
    console.log(name.padEnd(18),levels.map(count).join('/').padEnd(18),(statSync(out+name+'.glb').size/1e3).toFixed(0).padStart(4)+' kB',Object.keys(parts).join(','),'x',a[0].toFixed(2),b[0].toFixed(2),'y',a[1].toFixed(2),b[1].toFixed(2),'z',a[2].toFixed(2),b[2].toFixed(2),Date.now()-t+'ms');
  }
}
if(rest.includes('--catalog'))writeCatalog(root);
