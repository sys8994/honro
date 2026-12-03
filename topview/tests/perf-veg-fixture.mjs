/** Deterministic Step 1 benchmark terrain. This runs offline, not in the editor. */
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {createMap} from '../editor/terrain-edit.mjs';
import {buildCtePacket,previewCteFlood} from '../src/cte/map.mjs';

const destination=process.argv[2]??new URL('../evidence/perf-veg',import.meta.url).pathname;
const catalog=JSON.parse(await readFile(new URL('../editable/terrain/doodads.json',import.meta.url),'utf8'));
const map=createMap({id:'perf-veg-pine-pass',title:'솔령 · 밀집 산림 검수',width:80,height:58,cellMeters:1,
  tileset:'yeonmok',initialHeight:0,hydrology:{mode:'auto',autoBasins:true,flowVersion:2}});
const {width,height}=map.grid;
const round=n=>Math.round(n*1000)/1000;
let seed=41557;
function random(){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  return seed/4294967296;
}
for(let y=0;y<=height;y++)for(let x=0;x<=width;x++){
  const hollow=Math.exp(-((x-15)**2/61+(y-12)**2/41));
  const ridge=Math.exp(-((x-66)**2/154+(y-21)**2/260));
  const east=Math.exp(-((x-57)**2/300+(y-46)**2/135));
  map.terrain.heights[y*(width+1)+x]=round(
    .56+.38*Math.sin(x*.15)+.32*Math.sin(y*.18+x*.055)-2.45*hollow+3.4*ridge+1.45*east);
  if(x===width||y===height)continue;
  const trail=Math.abs(x-(39+.75*Math.sin(y*.15)));
  map.terrain.materials[y*width+x]=trail<1.55?'path':trail<2.75?'dirt':
    ridge>.57&&Math.sin(x*.56+y*.31)>.23?'rock':'grass';
}

const {seed:waterSeed,cells,halves}=previewCteFlood(map,{x:15.5,y:12.5},-.4);
map.water.push({id:'forest-pond',level:-.4,surfaceId:'ground',cells,halves,seed:waterSeed,flow:[.09,.03]});
map.entities.push(
  {id:'p-seolo',kind:'unit',asset:'seolo',team:'player',x:39.5,y:33.5,surfaceId:'ground',radius:.26},
  {id:'e-hound',kind:'unit',asset:'hound',team:'enemy',x:39.5,y:22.5,surfaceId:'ground',radius:.28},
);
const positions=[];
for(let y=2;y<height-1;y+=1.68)for(let x=2;x<width-1;x+=1.68){
  const trail=Math.abs(x-39);
  if(trail<3.6||(x>11&&x<43&&Math.abs(y-46)<2.05)||Math.hypot(x-15,y-12)<8.5)continue;
  positions.push({x:round(x+(random()-.5)*.12),y:round(y+(random()-.5)*.12)});
}
for(let index=positions.length-1;index>=0;index--){
  const other=Math.floor(random()*(index+1));
  [positions[index],positions[other]]=[positions[other],positions[index]];
}
if(positions.length<1000)throw Error('Forest does not have enough planting sites');
for(const [index,p] of positions.slice(0,1000).entries()){
  map.entities.push({id:`pine-${String(index+1).padStart(4,'0')}`,kind:'doodad',
    asset:random()<.78?'pine_a':'pine_b',surfaceId:'ground',x:p.x,y:p.y,
    rotation:round(2*Math.PI*random()),scale:round(.76+.43*random())});
}
for(const [index,x,y,asset] of [[1,16.1,11,'rock_large'],[2,14,13.4,'rock_small'],[3,18.5,12,'schist'],
  [4,12.5,10.5,'shrub'],[5,19.8,10,'schist'],[6,41.2,14.5,'rock_small']]){
  map.entities.splice(2,0,{id:`shore-${index}`,kind:'doodad',asset,surfaceId:'ground',x,y});
}
buildCtePacket(map,catalog);
await mkdir(destination,{recursive:true});
for(const count of [0,50,100,300,500,1000]){
  const source={...map,entities:map.entities.slice(0,8+count)};
  await writeFile(join(destination,`pine-pass-${count}.hmap.json`),JSON.stringify(source)+'\n');
}
