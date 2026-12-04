import {createHash} from 'node:crypto';
import {mkdir,readFile} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import {fileURLToPath} from 'node:url';
import sharp from 'sharp';
import {writeGenerated} from '../../shared/write-generated.mjs';
import {dssScenery,titleSceneSource} from '../src/dss-scenes.mjs';
import {compileFile} from './cte-map-cli.mjs';

const hash=source=>createHash('sha256').update(source).digest('hex').slice(0,16);

// The bank and track normals already have 512px sources. Keep more of their
// detail when encoding, and share the original granite normal with gameplay.
const compactMaps=['cc0-moss-color','cc0-moss-normal','cc0-forest-normal','cc0-track-normal',
  ...['forest','track','granite','moss'].map(family=>`cc0-${family}-rough`)];
const detailed=new Set(['cc0-forest-normal','cc0-track-normal']);

async function compactTextures(write){
  const target=new URL('../assets/world3d/dss/',import.meta.url);
  if(write)await mkdir(target,{recursive:true});
  return Object.fromEntries(await Promise.all(compactMaps.map(async name=>{
    const source=fileURLToPath(new URL(`../assets/world3d/materials/${name}.webp`,import.meta.url));
    const bytes=await sharp(source).resize({width:512,height:512,fit:'inside',withoutEnlargement:true})
      .webp({quality:detailed.has(name)?94:86}).toBuffer();
    const file=`${name}.${hash(bytes)}.webp`;
    if(write)await writeGenerated(fileURLToPath(new URL(file,target)),bytes);
    return [name,file];
  })));
}

export async function compileDssScenery({writeTextures=false}={}){
  const [packet,source,textures]=await Promise.all([
    compileFile(titleSceneSource),
    readFile(titleSceneSource,'utf8').then(JSON.parse),
    compactTextures(writeTextures),
  ]);
  const scenery=dssScenery(source,packet,textures);
  return {...scenery,sceneRevision:'dss-'+hash(JSON.stringify(scenery))};
}

export async function buildDssScenery(){
  const contents=JSON.stringify(await compileDssScenery({writeTextures:true}))+'\n';
  const path=`topview/data/dss-title-naru.${hash(contents)}.json.gz`;
  await writeGenerated(fileURLToPath(new URL('../../'+path,import.meta.url)),gzipSync(contents,{level:6}));
  return path;
}
