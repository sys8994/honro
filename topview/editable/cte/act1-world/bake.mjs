// What the page of the open world would otherwise work out for minutes on every
// visit: the shading of its ground, where the paint of it lies, and which faces
// stand over which column. The compiled world (build.mjs) goes in, its download out.
//
//   node --max-old-space-size=12000 topview/editable/cte/act1-world/bake.mjs
import fs from 'node:fs';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import {createRequire} from 'node:module';
import {decodeWorld,encodeWorld} from '../../../src/openworld/codec.mjs';
import {worldLand} from '../../../src/openworld/land.mjs';

const at=path=>new URL(path,import.meta.url),began=performance.now();
const told=text=>console.log(((performance.now()-began)/1000).toFixed(1)+'s '+text);
const packet=decodeWorld(fs.readFileSync(at('../../../../.cache/act1-openworld.raw')));
told('읽음');
const {cteTerrainFinish}=await import('../../../src/cte/terrain-finish.mjs');
const {createGround}=await import('../../../src/rebirth/ground.mjs');
const {buildWorldCollision}=await import('../../../src/world3d-collision.mjs');
const {packIndex}=await import('../../../src/world3d-collision-index.mjs');
const {through}=await import('../../../src/steps.mjs');

const land=worldLand(),ground=createGround(packet,{},false,land);
let finish=cteTerrainFinish(packet);told('땅의 결');
finish={...finish,ground:through(ground.shape(finish.ground))};told('땅의 빛');
through(ground.paint(finish));told('땅의 칠');
const short=list=>Int16Array.from(list,v=>Math.round(Math.max(-1,Math.min(1,v))*32767));
const part=p=>({positions:p.positions,fields:p.fields,indices:Uint32Array.from(p.indices),normals:short(p.normals)});
packet.finish={ground:part(finish.ground),steep:part(finish.steep),paint:finish.paint,textureWidth:finish.textureWidth,textureHeight:finish.textureHeight,
  ...(finish.bodyRock&&{bodyRock:finish.bodyRock})};
for(const key of ['grass','path','dirt','rock','soil','gravel'])if(packet.surfaces[key]&&packet.surfaceFields[key]){delete packet.surfaces[key];delete packet.surfaceFields[key];}
delete packet.surfaceEffects.waterBanks;delete packet.surfaceEffects.rockCreases;
{
  // Render heights in millimetres, steps along each row.
  const {raw,road,mask}=ground.fields,nx=Math.round((packet.cte.grid.width*packet.cte.grid.cellMeters)/.4)+1;
  const mm=Int32Array.from(raw,(v,i)=>Math.round(v*1000)-(i%nx?Math.round(raw[i-1]*1000):0));
  packet.ground={nx,raw:mm,road:Uint16Array.from(road,v=>Math.min(65535,Math.round(v*100)))};
  const sharp=createRequire(import.meta.url)('sharp'),{grain}=land,w=Math.round(packet.cte.grid.width*.8/grain),h=mask.length/4/w,rgb=Buffer.alloc(w*h*3),shade=Buffer.alloc(w*h*3);
  for(let i=0;i<w*h;i++){rgb[i*3]=mask[i*4];rgb[i*3+1]=mask[i*4+1];rgb[i*3+2]=mask[i*4+2];shade[i*3]=shade[i*3+1]=shade[i*3+2]=mask[i*4+3];}
  fs.mkdirSync(at('../../../data/openworld/'),{recursive:true});
  for(const [name,data,quality] of [['ground-a',rgb,88],['ground-b',shade,80]])
    fs.writeFileSync(at(`../../../data/openworld/${name}.webp`),await sharp(data,{raw:{width:w,height:h,channels:3}}).webp({quality,smartSubsample:true}).toBuffer());
  told('칠 그림 '+w+'×'+h);
}
packet.collision.index=packIndex(buildWorldCollision(packet,0,{prepareSweeps:false}));told('물리 색인');
packet.elevationRevision='cte1-'+crypto.createHash('sha256').update(JSON.stringify(packet.collision.index.count)+packet.finish.ground.positions.length+Date.now()).digest('hex').slice(0,16);
const bytes=encodeWorld(packet);told('묶음 '+(bytes.length/1e6).toFixed(1)+' MB');
const small=zlib.gzipSync(bytes,{level:9});
// Pages that serve only pictures and scripts still serve this one.
fs.writeFileSync(at('../../../data/openworld/act1-world.bin'),small);
told('내려받을 크기 '+(small.length/1e6).toFixed(1)+' MB');
