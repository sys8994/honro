#!/usr/bin/env node
// node tools/rebirth/map-c/kit/build.mjs <folder with node_modules> [village] [rites] [harvest] [--fast] [--only=hut,boat] [--out=folder]
// The made things of the later chapters. Shapes only: HR_* names take the game's
// own pictures (topview/src/rebirth/m1/hero-kit.mjs). Same shop as the pass kit.
import {mkdirSync,statSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {bakeAO,writeGLB} from '../../map-m1/hero/kit.mjs';
import {MeshoptSimplifier,reduce} from '../../map-m1/hero/timber.mjs';

const [deps,...rest]=process.argv.slice(2),want=rest.filter(a=>!a.startsWith('--')),fast=rest.includes('--fast');
const option=k=>rest.find(a=>a.startsWith('--'+k+'='))?.slice(k.length+3),only=option('only')?.split(',');
const root=fileURLToPath(new URL('../../../../',import.meta.url)),raw=root+'_local/kit/',out=option('out')??(only||fast?raw:root+'topview/assets/rebirth/act1/');
mkdirSync(raw,{recursive:true});mkdirSync(out,{recursive:true});
for(const set of want.length?want:['village','rites','harvest']){
  const {models}=await import(`./${set}.mjs`),made={};
  // name: [make,{mid,far: share of triangles kept,reach,floor: occlusion,error}]; make() gives a Model or {body,cloth}.
  for(const [name,[make,{mid=.34,far=.09,reach=.5,floor=.14,error=.03}={}]] of Object.entries(models)){
    if(only&&!only.some(k=>name.includes(k)))continue;
    const piece=make(),{body,cloth}=piece.body?piece:{body:piece,cloth:null};
    bakeAO(body,{rays:fast?10:26,reach,floor,skip:/fringe|needle|HR_ash|HR_flame/});
    made[name+'__lod0']=body;made[name+'__lod1']=reduce(MeshoptSimplifier,body,mid,error);made[name+'__lod2']=reduce(MeshoptSimplifier,body,far,error*4);
    if(cloth)made[name+'_cloth__lod0']=cloth;
    const [lo,hi]=body.bounds();
    console.log(name.padEnd(18),'triangles',[0,1,2].map(i=>Math.round(made[`${name}__lod${i}`].triangles)).join(' '),'| size',hi.map((v,i)=>(v-lo[i]).toFixed(2)).join(' '),'| low',lo.map(v=>v.toFixed(2)).join(' '));
  }
  const file=set+(only?'-part':'')+'.glb';
  writeGLB(raw+'raw-'+file,made);
  execFileSync(process.execPath,[root+'tools/rebirth/pack-glb.mjs',deps,raw+'raw-'+file,out+file],{stdio:'inherit'});
  console.log(out+file,(statSync(out+file).size/1e6).toFixed(2)+' MB');
}
