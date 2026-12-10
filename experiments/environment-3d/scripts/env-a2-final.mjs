import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {encode, writeThumbnail} from './env-a2-model.mjs';
import {temple, buddha, bell} from './env-a2-landmarks.mjs';
import {caveFacilities} from './env-a2-facilities.mjs';

const library=new URL('../../../topview/assets/world3d/props/',import.meta.url);
const thumbs=new URL('cave-thumbnails/',library);
const registry=new URL('../../../topview/editable/terrain/doodads.json',import.meta.url);
const catalog=JSON.parse(readFileSync(registry,'utf8'));
const assets=[...caveFacilities(),temple(),buddha(),bell('cave-mukjong-hung','묵종 · 매달림',true),
  bell('cave-mukjong-seated','묵종 · 석좌 안착',false)];
const openFrames={
  'cave-rock-portal':[79,-4.1,31,20],
  'cave-stone-gate-open':[66.4,0,11.4,14.1],
  'cave-sluice-open':[66.4,0,15.2,19.25],
};
const wood=new Set(['cave-sluice-open','cave-sluice-closed','cave-hoist','cave-waterwheel','cave-quarry-cart','cave-quarry-brace']);

mkdirSync(fileURLToPath(thumbs),{recursive:true});
for(const asset of assets){
  const {id,label,type,tags,dimensions:[w,d,h],hulls}=asset;
  const visualOnly=!hulls.length;
  const feet=openFrames[id];
  const piers=feet?[-1,1].map(side=>[side*feet[0],...feet.slice(1)]):null;
  catalog[id]={
    name:label,type,regionTags:tags,search:label, width:40*w,height:40*h,rx:20*w,ry:13.75*d,anchor:[.5,.84],
    movement:!visualOnly,projectile:!visualOnly,surfaces:['grass','dirt','path','rock'],
    act1Model:{library:'props',axes:[1,1,1],...(visualOnly?{}:{solid:[w,d,h]})},
    ...(piers?{piers}:null),
    thumbnail:'world3d/props/cave-thumbnails/'+id+'.webp',
    ...(!visualOnly?{physical:{material:wood.has(id)?'wood':'stone',height:h},
      collisionRings:hulls.map(hull=>hull.map(row=>row.map(p=>p.map(v=>+v.toFixed(4)))))}:{}),
  };
  const filename=new URL(id+'.glb',library);
  writeFileSync(filename,encode(asset));
  await writeThumbnail(new URL(id+'.webp',thumbs),asset,id==='cave-relief-buddha'?.14:.43);
}
const encoded=JSON.stringify(catalog,null,2);
const start=encoded.indexOf('  "cave-rock-portal":');
const legacy=encoded.slice(0,start);
const point=/\[\n\s+(-?[\d.]+),\n\s+(-?[\d.]+),\n\s+(-?[\d.]+)\n\s+\]/g;
writeFileSync(registry,legacy+encoded.slice(start).replace(point,'[$1, $2, $3]')+'\n');

// Maintain the part and socket contract alongside the original editable sources.
writeFileSync(new URL('env-a2-part-contracts.json',import.meta.url),JSON.stringify(
  Object.fromEntries(assets.map(({id,dimensions,parts,contract})=>
    [id,{dimensions,parts:Object.fromEntries(parts.map(p=>[p.name,p.pivot])),...contract}])),null,2)+'\n');

const {CAVE_BRIDGE_STYLES,caveBridgeTrim}=await import('../../../topview/src/cte/cave-structures.mjs');
const {model,rock,timber}=await import('./env-a2-model.mjs');
for(const [id,style] of Object.entries(CAVE_BRIDGE_STYLES)){
  const deck=model(id,style.label,'structure',style.regionTags);
  const stone=style.rails==='stone',length=5.4;
  deck.part('deck',stone?'stone':'wood');
  deck.box(0,-.18,0,length,.18,style.width,stone?rock:timber);
  caveBridgeTrim(style,length,style.width,(t,u,h)=>[t-length/2,h,u],(part,points,material)=>{
    const stone=material.endsWith('Stone');
    deck.quad(...points.toReversed(),stone?rock:timber);
  });
  const geometry=deck.build();
  // Use the compiler's own trim and deck for the palette image.
  encode(geometry);
  await writeThumbnail(new URL(id+'.webp',thumbs),geometry,.66);
}
