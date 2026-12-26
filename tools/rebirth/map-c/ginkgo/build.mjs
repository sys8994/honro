#!/usr/bin/env node
// node tools/rebirth/map-c/ginkgo/build.mjs <folder with node_modules> [--fast]  ->  topview/assets/rebirth/act1/ginkgo.glb, ginkgo-leaves.bin
import {mkdirSync,writeFileSync,statSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {bakeAO,clamp,fbm,lerp,mix,Model,smooth,writeGLB} from '../../map-m1/hero/kit.mjs';
import {dressWood} from '../../map-m1/hero/tree.mjs';
import {geumjul,packSprays,rods} from '../../map-m1/hero/tree-dress.mjs';
import {MeshoptSimplifier} from '../../map-m1/hero/timber.mjs';
import {buildWood,sprays} from './tree.mjs';

const [deps,...rest]=process.argv.slice(2),fast=rest.includes('--fast'),root=fileURLToPath(new URL('../../../../',import.meta.url)),out=root+'topview/assets/rebirth/act1/',raw=root+'_local/hero/raw/';
mkdirSync(raw,{recursive:true});
const wood=await buildWood(MeshoptSimplifier,[[52000,.004],[15000,.02],[6400,.06]],fast?.14:.085),{plan}=wood;
console.log('raw',wood.raw,'limbs',plan.limbs.length,'second',plan.second.length,'third',plan.third.length);
// Grey, corky, dry; moss only at the foot and on the backs of the lying limbs.
const tint=(p,n)=>{
  const [x,y,z]=p,l=fbm(x*1.1,y*.7,z*1.1,3),g=fbm(x*2.6+5,y*2.2,z*2.6,2);let c=[.96,.95,.93].map(v=>v*lerp(.72,1.12,l));
  c=mix(c,[1.10,1.12,1.06],smooth(g,.58,.78)*.44*smooth(y,.8,3));
  const moss=clamp(smooth(n[1]+(g-.5)*1.2,.35,.95)*lerp(.9,.25,smooth(y,3,10))+smooth(1.3-y+(l-.5)*2.4,.2,1.5)*.45*smooth(-n[2]*.5-n[0]*.3+.5,.1,.8));
  c=mix(c,[.44,.54,.30],moss*.60);return mix(c,[.34,.31,.29],smooth(-n[1],.3,.95)*.30*smooth(y,3,5));
};
const lod=[0,1,2].map(i=>{const m=new Model();dressWood(m,'HR_bark',{...wood,index:wood.levels[i],tint});return m;});
for(const m of lod)bakeAO(m,{rays:fast?10:24,reach:2.4,floor:.10});
const rope=geumjul(wood,{height:2.9,radius:.075,axis:[.06,0],from:4.2});bakeAO(rope,{rays:fast?10:20,reach:.45,against:[lod[1]],skip:/strip/});
const join=(...list)=>{const m=new Model();for(const o of list)for(const [n,p] of o.parts)m.parts.set(n,p);return m;};
const models={wood__lod0:join(lod[0]),wood__lod1:join(lod[1]),wood__lod2:join(lod[2]),rods__lod0:rods(plan,tint,{min:.022}),rods__lod1:rods(plan,tint,{min:.028,sides:3}),rods__lod2:rods(plan,tint,{min:.040,sides:3,keep:.75}),rope__lod0:rope};
writeGLB(raw+'ginkgo.glb',models);
execFileSync(process.execPath,[root+'tools/rebirth/pack-glb.mjs',deps,raw+'ginkgo.glb',out+'ginkgo.glb'],{stdio:'inherit'});
for(const [k,m] of Object.entries(models))console.log('  ',k.padEnd(14),Math.round(m.triangles),[...m.parts].map(([n,p])=>n+':'+Math.round(p.index.length/3)).join(' '));
const list=sprays(plan);writeFileSync(out+'ginkgo-leaves.bin',packSprays(list));
const kinds={};for(const s of list)kinds[s.cell]=(kinds[s.cell]??0)+1;console.log('sprays',list.length,JSON.stringify(kinds));
// Where things can be tied: along the lying limbs, on the bark's underside.
const hold=plan.limbs.filter(l=>l.low).map(l=>({name:l.name,at:[.18,.30,.42,.54,.66,.78].map(t=>{const p=l.pts[Math.round(t*(l.pts.length-1))];return p.map(v=>+v.toFixed(2));})}));
writeFileSync(out+'ginkgo-limbs.json',JSON.stringify(hold));
for(const f of ['ginkgo.glb','ginkgo-leaves.bin','ginkgo-limbs.json'])console.log(f,(statSync(out+f).size/1e6).toFixed(2)+' MB');
