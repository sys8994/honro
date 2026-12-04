import {createHash} from 'node:crypto';
import {mkdir,readFile} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import {fileURLToPath} from 'node:url';
import sharp from 'sharp';
import {writeGenerated} from '../../shared/write-generated.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';
import {titleScene} from '../src/dss-scenes.mjs';
import {compileFile} from './cte-map-cli.mjs';

const folder=new URL('../editable/cte/dss/title-naru/',import.meta.url);
const hash=source=>createHash('sha256').update(source).digest('hex').slice(0,16);

// Preserve shared color and water detail. These secondary maps are sampled at
// the fixed title camera distances, where a full campaign texture has no benefit.
const compactMaps=['cc0-moss-color',...['forest','track','granite','moss']
  .flatMap(family=>['normal','rough'].map(channel=>`cc0-${family}-${channel}`))];

async function compactTextures(write){
  const target=new URL('../assets/world3d/dss/',import.meta.url);
  if(write)await mkdir(target,{recursive:true});
  return Object.fromEntries(await Promise.all(compactMaps.map(async name=>{
    const source=fileURLToPath(new URL(`../assets/world3d/materials/${name}.webp`,import.meta.url));
    const bytes=await sharp(source).resize({width:512,height:512,fit:'inside',withoutEnlargement:true})
      .webp({quality:86}).toBuffer();
    const file=`${name}.${hash(bytes)}.webp`;
    if(write)await writeGenerated(fileURLToPath(new URL(file,target)),bytes);
    return [name,file];
  })));
}

export async function compileDssScenery({writeTextures=false}={}){
  const file=new URL('final.hmap.json',folder);
  const [packet,source,dressing,textures]=await Promise.all([
    compileFile(file),
    readFile(file,'utf8').then(JSON.parse),
    readFile(new URL('scenery.json',folder),'utf8').then(JSON.parse),
    compactTextures(writeTextures),
  ]);
  const location=source.locations.find(row=>row.id===titleScene.locationId);
  if(packet.cte.mapId!==titleScene.sourceMapId||!location||source.campaign?.bindingRevision||
    packet.placements.some(row=>row.kind!=='doodad'))throw Error('Invalid independent DSS source');
  const {x,y,width,height}=location.rect;
  const collision=buildWorldCollision(packet,0,{prepareSweeps:false});
  const ids=new Set();
  const props=dressing.props.map(prop=>{
    if(ids.has(prop.id)||prop.parent&&!ids.has(prop.parent))throw Error(`DSS mount: ${prop.id}`);
    ids.add(prop.id);
    if(prop.parent)return prop;
    const [px,py]=prop.at;
    if(px<x||px>x+width||py<y||py>y+height)throw Error(`DSS prop outside Location: ${prop.id}`);
    const ground=collision.support(px,py,Infinity,face=>face.kind==='ground');
    if(!ground)throw Error(`DSS prop has no ground support: ${prop.id}`);
    return {...prop,at:[px,ground.z+(prop.lift??0),py]};
  });
  const {version,metersPerCell,bounds,elevationRevision,surfaceFields,surfaceEffects,surfaces,
    hydrology,connectors,bridges,falls}=packet;
  const {deepWater,playBounds,...cte}=packet.cte;
  const placements=packet.placements.filter(row=>!props.some(prop=>prop.at&&
    Math.hypot(row.x-prop.at[0],row.y-prop.at[2])<1.8));
  const scenery={version,cte,metersPerCell,bounds,elevationRevision,surfaceFields,surfaceEffects,surfaces,
    hydrology,connectors,bridges,falls,placements,textures,location:{id:location.id,rect:location.rect,props,mist:dressing.mist}};
  return {...scenery,sceneRevision:'dss-'+hash(JSON.stringify({scenery,card:titleScene}))};
}

export async function buildDssScenery(){
  const contents=JSON.stringify(await compileDssScenery({writeTextures:true}))+'\n';
  const path=`topview/data/dss-title-naru.${hash(contents)}.json.gz`;
  await writeGenerated(fileURLToPath(new URL('../../'+path,import.meta.url)),gzipSync(contents,{level:6}));
  return path;
}
