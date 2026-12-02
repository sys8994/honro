import {mkdir,writeFile} from 'node:fs/promises';
import {createMap} from '../editor/terrain-edit.mjs';
import {generateTerrain,TERRAIN_PRESETS} from '../editor/random-terrain.mjs';
import {CTE_ACTORS} from '../src/cte/editor-actors.mjs';
import {buildCtePacket,serializeCteMap} from '../src/cte/map.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';
import {createCteMovement} from '../src/cte/movement.mjs';

const dir=new URL('../editor/presets/',import.meta.url);
const width=40,height=30,cellMeters=1.6,seed=1727,base=0;
await mkdir(dir,{recursive:true});

for(const preset of TERRAIN_PRESETS){
  const source=createMap({id:`preset-${preset.id}`,title:preset.name,width,height,cellMeters});
  source.environment.look='noon';
  const map=generateTerrain(source,{...preset,preset:preset.id,seed,base});
  const packet=buildCtePacket(map),collision=buildWorldCollision(packet),movement=createCteMovement(packet,collision);
  const {id:asset,radius}=CTE_ACTORS.seolo,candidates=[];
  for(let y=2;y<height-2;y++)for(let x=2;x<width-2;x++)candidates.push([x,y]);
  const distance=([x,y])=>Math.hypot(x-width/2,y-height/2);
  candidates.sort((a,b)=>distance(a)-distance(b));
  for(const [x,y] of candidates){
    const ground=movement.surfaceAt((x+.5)*cellMeters,(y+.5)*cellMeters);
    if(!movement.canStand(ground,radius))continue;
    map.entities.push({id:'preset-scout',kind:'unit',asset,team:'player',radius,x:ground.x,y:ground.y,surfaceId:ground.surfaceId});
    break;
  }
  if(!map.entities.length)throw Error(`No playable placement in ${preset.id}`);
  buildCtePacket(map);
  await writeFile(new URL(`${preset.id}.hmap.json`,dir),serializeCteMap(map));
}

await writeFile(new URL('index.json',dir),serializeCteMap({seed,base,cellMeters,width,height,presets:TERRAIN_PRESETS}));
