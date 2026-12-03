/** Build the flat-to-vertical Step 2 authoring range and matched 500-tree pair. */
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {createMap} from '../editor/terrain-edit.mjs';
import {buildCtePacket} from '../src/cte/map.mjs';

const destination=resolve(process.argv[2]??'_local/reports/perf-veg-step2/maps');
const catalog=JSON.parse(await readFile(new URL('../editable/terrain/doodads.json',import.meta.url),'utf8'));
const write=(name,map)=>writeFile(join(destination,name+'.hmap.json'),JSON.stringify(map)+'\n');
const round=n=>Math.round(n*1e6)/1e6;
const rise=(x,y)=>{
  const band=Math.min(5,Math.floor(x/10)),offset=x-band*10-4.5;
  if(band===5)return y<13?6.5:0;
  const diagonal=band===3?20*Math.PI/180:0;
  const reach=Math.min(5,Math.max(0,15-y+offset*Math.tan(diagonal)));
  return round(reach*Math.cos(diagonal)*Math.tan([0,20,35,50,70][band]*Math.PI/180));
};
const map=createMap({id:'perf-veg-slope-yard',title:'솔령 · 경사와 절벽 접지 검수',width:60,height:24,
  cellMeters:1,tileset:'yeonmok',initialHeight:0});
const {width,height}=map.grid;
for(let y=0;y<=height;y++)for(let x=0;x<=width;x++){
  map.terrain.heights[y*(width+1)+x]=rise(x,y);
  if(x===width||y===height)continue;
  const gap=x%10===9&&x<49&&y<17;
  map.terrain.voidMask[y*width+x]=gap||x===49&&y<17;
  map.terrain.materials[y*width+x]=y>=17?'path':x>=40?'rock':'grass';
}
for(let x=50;x<60;x++)map.terrain.cliffEdges.push({axis:'x',x,y:13});
for(let x=50;x<=60;x++)
  map.terrain.splitVertices.push({x,y:13,cellX:Math.min(59,x),cellY:12,z:6.5});
map.entities.push(
  {id:'p-seolo',kind:'unit',asset:'seolo',team:'player',x:54.45,y:14.5,surfaceId:'ground',radius:.26},
  {id:'e-hound',kind:'unit',asset:'hound',team:'enemy',x:56.7,y:20.5,surfaceId:'ground',radius:.28},
  {id:'lower-bank-pine',kind:'doodad',asset:'pine_a',x:52.9,y:14.3,surfaceId:'ground',scale:.85,rotation:.28},
);
buildCtePacket(map,catalog);
await mkdir(destination,{recursive:true});
await write('slope-yard',map);

if(process.argv.includes('--terrain-only'))process.exit(0);
const {vegetationVariation}=await import('../src/cte/vegetation.mjs');
const forest=JSON.parse(await readFile(new URL('../evidence/perf-veg/pine-pass-500.hmap.json',import.meta.url),'utf8'));
const varied={...forest,entities:forest.entities.map((row,index)=>{
  if(!row.id.startsWith('pine-'))return row;
  return {...row,variation:vegetationVariation(row.asset,424242+index*97,.65)};
})};
buildCtePacket(forest,catalog);
buildCtePacket(varied,catalog);
await write('forest-off',forest);
await write('forest-on',varied);
