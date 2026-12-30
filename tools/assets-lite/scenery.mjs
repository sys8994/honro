#!/usr/bin/env node
// node tools/assets-lite/scenery.mjs [--check]
// Picture budget of the scenery models. Geometry is not touched.
// A picture gives up its finest level only where the nearest camera of the
// game (about 400 device pixels per metre) could never have shown it; the rule
// is measured with texels.mjs. PNG and JPEG become WebP. A finished file says so
// in asset.extras, so running it again changes nothing.
import {readFile,readdir,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {imageBytes,imageUses,readGlb,replaceImages,writeGlb} from './glb.mjs';
import {halve,sizeOf,webp} from './pictures.mjs';

const assets=fileURLToPath(new URL('../../topview/assets/',import.meta.url)),check=process.argv.includes('--check');
export const mark='honroTexels';
// [file, material names, how many levels to drop, roles]; the first row that fits a use decides.
export const budget={
  'rebirth/tavern/tavern_set.glb':[[/^RB_rock_field|^RB_plaster_ember/,1,/color|normal/],[/^RB_|^Warm/,1]],
  'rebirth/tavern/lantern.glb':[],
  'rebirth/props/props.glb':[[/^RB_(wood_(old|painted|dark)|rock_(hearth|granite|field)|metal_brass|paper|plaster|thatch|cloth)/,1]],
  'rebirth/flora/pine.glb':[[/^RB_foliage_pinecard/,2,/color/],[/^RB_foliage_pinecard/,1],[/^RB_(bark|wood|foliage)/,1,/color|normal/]],
  'rebirth/flora/pine_tall.glb':[[/pinecard/,1]],
  'rebirth/flora/shrubs.glb':[[/^RB_bark_maple/,1]],
  'rebirth/ground/cover.glb':[[/^RB_foliage_cover/,1,/color|normal/]],
};
const plain=(await readdir(assets+'world3d/props')).filter(f=>f.endsWith('.glb')).map(f=>'world3d/props/'+f);

let before=0,after=0,stale=0;
for(const file of [...Object.keys(budget),...plain]){
  const bytes=await readFile(assets+file),glb=readGlb(bytes),rows=budget[file]??[];
  if(glb.json.asset.extras?.[mark])continue;
  const uses=imageUses(glb.json),pictures=new Map();
  for(const [i,image] of (glb.json.images??[]).entries()){
    if(image.bufferView===undefined)continue;
    const {role}=uses[i].find(u=>u.role==='color')??uses[i].find(u=>u.role==='normal')??uses[i][0]??{role:'data'};
    const drops=uses[i].length?Math.min(...uses[i].map(u=>rows.find(([name,,roles])=>name.test(u.material)&&(roles?.test(u.role)??true))?.[1]??0)):0;
    let picture=imageBytes(glb,i);
    if(!drops&&image.mimeType==='image/webp')continue;
    for(let k=0;k<drops;k++)picture=await halve(picture,role);
    const packed=await webp(picture,role);
    if(drops||packed.length<picture.length)pictures.set(i,packed);
  }
  if(!pictures.size)continue;
  if(check){console.error('Over budget:',file);stale++;continue;}
  const next=replaceImages(glb,pictures);
  next.json.asset.extras={...next.json.asset.extras,[mark]:1};
  const out=writeGlb(next.json,next.bin);
  before+=bytes.length;after+=out.length;
  await writeFile(assets+file,out);
  console.log(file,(bytes.length/1e6).toFixed(2),'→',(out.length/1e6).toFixed(2),'MB',await Promise.all([...pictures.values()].slice(0,3).map(async p=>(await sizeOf(p)).join('×'))));
}
if(check&&stale)process.exit(1);
if(!check)console.log('MB',(before/1e6).toFixed(1),'→',(after/1e6).toFixed(1));
