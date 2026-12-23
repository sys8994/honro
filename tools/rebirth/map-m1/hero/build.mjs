#!/usr/bin/env node
// node tools/rebirth/map-m1/hero/build.mjs <folder with node_modules> [tree] [kit] [--fast]
// Needs @gltf-transform/{core,extensions,functions}@4, meshoptimizer and sharp.
import {mkdirSync,writeFileSync,statSync} from 'node:fs';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {fileURLToPath,pathToFileURL} from 'node:url';
import path from 'node:path';
import {bakeAO,clamp,fbm,lerp,mix,Model,noise,Rays,smooth,writeGLB,frame} from './kit.mjs';
import {buildWood,dressWood} from './tree.mjs';
import {dressLimbs,geumjul,packSprays,rods,sprays} from './tree-dress.mjs';
import {boulder} from './stones.mjs';

const [deps,...rest]=process.argv.slice(2),want=rest.filter(a=>!a.startsWith('--')),fast=rest.includes('--fast');
const need=createRequire(path.resolve(deps,'x.js')),{MeshoptSimplifier}=await import(pathToFileURL(path.join(deps,'node_modules/meshoptimizer/index.js')));await MeshoptSimplifier.ready;
const root=fileURLToPath(new URL('../../../../',import.meta.url)),out=root+'topview/assets/rebirth/pass/',raw=root+'_local/hero/raw/';
mkdirSync(out,{recursive:true});mkdirSync(raw,{recursive:true});
const ship=(name,models)=>{
  writeGLB(raw+name+'.glb',models);
  execFileSync(process.execPath,[root+'tools/rebirth/pack-glb.mjs',deps,raw+name+'.glb',out+name+'.glb'],{stdio:'inherit'});
  for(const [k,m] of Object.entries(models))console.log('  ',k.padEnd(26),Math.round(m.triangles),[...m.parts].map(([n,p])=>n+':'+Math.round(p.index.length/3)).join(' '));
};
const all=!want.length;

if(all||want.includes('tree')){
  const wood=await buildWood(MeshoptSimplifier,[[44000,.004],[12500,.02],[5600,.06]],fast?.075:.05),{plan,field}=wood;
  // Age in the bark: rain-dark underside, lichen on the weather side, moss low down and in the crotch.
  const tint=(p,n)=>{
    const [x,y,z]=p,l=fbm(x*1.7,y*1.1,z*1.7,3),g=fbm(x*3.7+5,y*3.1,z*3.7,2);
    let c=[.98,.95,.90].map(v=>v*lerp(.70,1.10,l));
    c=mix(c,[1.10,1.12,1.02],smooth(g,.60,.78)*.42*smooth(y,.8,2.4));
    const moss=clamp(smooth(n[1]+(g-.5)*1.2,.25,.95)*lerp(1,.18,smooth(y,2.2,7))+smooth(1.5-y+(l-.5)*2.4,.2,1.5)*.55*smooth(-n[2]*.5-n[0]*.3+.5,.1,.8));
    c=mix(c,[.46,.60,.27],moss*.72);
    return mix(c,[.30,.26,.24],smooth(-n[1],.3,.95)*.25*smooth(y,2.5,4));
  };
  const models={},lod=[0,1,2].map(i=>{const m=new Model();dressWood(m,'HR_bark',{...wood,index:wood.levels[i],tint});return m;});
  // Every tier casts its rays among its own triangles; the soil shades too.
  for(const [i,m] of lod.entries())bakeAO(m,{rays:fast?12:26,reach:1.5,floor:.10});
  const stones=new Model();for(const r of plan.rocks)boulder(stones,'HR_rock',r.seed,r.at,r.size,{level:3,moss:.85,yaw:0,dark:.92});
  bakeAO(stones,{rays:fast?12:24,reach:.8,against:[lod[1]]});
  const rope=geumjul(wood);bakeAO(rope,{rays:fast?10:20,reach:.35,against:[lod[1]],skip:/strip/});
  const cloth=dressLimbs(plan,wood);
  const fine=rods(plan,tint),mid=rods(plan,tint,{min:.017,sides:3}),far=rods(plan,tint,{min:.026,sides:3,keep:.75});
  const join=(...list)=>{const m=new Model();for(const o of list)for(const [n,p] of o.parts)m.parts.set(n,p);return m;};
  models.wood__lod0=join(lod[0],stones);models.wood__lod1=join(lod[1]);models.wood__lod2=join(lod[2]);
  models.rods__lod0=fine;models.rods__lod1=mid;models.rods__lod2=far;models.rope__lod0=rope;models.cloth__lod0=cloth.model;
  ship('dangsan',models);
  const list=sprays(plan),data=packSprays(list);writeFileSync(out+'dangsan-leaves.bin',data);
  const kinds={};for(const s of list)kinds[s.cell]=(kinds[s.cell]??0)+1;console.log('sprays',list.length,JSON.stringify(kinds));
  // Solid trunk for the doodad catalogue: rings of the real figure.
  const rings=[-.6,.35,1.1,2.2,3.3].map(y=>Array.from({length:10},(_,i)=>{const a=-i/10*Math.PI*2,c=[Math.cos(a),Math.sin(a)];let d=3.4;for(let k=0;k<200&&d>.3;k++){const p=[.2+c[0]*d,Math.max(y,.05),c[1]*d],e=field.distance(...p,wood.listAt(...p));if(e<.01)break;d-=Math.max(.01,e*.7);}return [+(.2+c[0]*Math.min(d,2.15)).toFixed(3),y,+(c[1]*Math.min(d,2.15)).toFixed(3)];}));
  writeFileSync(raw+'dangsan-hull.json',JSON.stringify([rings]));
}
if(all||want.includes('kit')){const {kitModels}=await import('./props.mjs');ship('pass-kit',kitModels({fast}));}
for(const f of ['dangsan.glb','dangsan-leaves.bin','pass-kit.glb','zelkova_leaf.webp','zelkova_leaf_n.webp'])try{console.log(f,(statSync(out+f).size/1e6).toFixed(2)+' MB');}catch{}
