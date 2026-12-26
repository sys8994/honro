// Takes the ground and the things of a place that stays, from the map as it was before the chapter was made again.
//   node tools/rebirth/map-c/keep.mjs 2 camp 18 95 49 110
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const [stage,name,...box]=process.argv.slice(2),id=String(stage).padStart(2,'0'),[x0,y0,x1,y1]=box.map(Number),root=fileURLToPath(new URL('../../../',import.meta.url));
const map=JSON.parse(execFileSync('git',['show',`e2568c5c350a90235ff10c46de47d6f8bdeb8aa2:topview/editable/cte/act1-${id}/final.hmap.json`],{cwd:root,maxBuffer:1<<28}));
const {cellMeters:cell,width:w,height:h,origin:[ox,oy]}=map.grid,i0=Math.max(0,Math.floor((x0-ox)/cell)),j0=Math.max(0,Math.floor((y0-oy)/cell)),i1=Math.min(w,Math.ceil((x1-ox)/cell)),j1=Math.min(h,Math.ceil((y1-oy)/cell));
const kinds=['grass','path','dirt','rock'],z=[];let ground='';
for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)z.push(map.terrain.heights[j*(w+1)+i]);
for(let j=j0;j<j1;j++)for(let i=i0;i<i1;i++)ground+=kinds.indexOf(map.terrain.materials[j*w+i]);
const entities=map.entities.filter(e=>e.kind==='doodad'&&e.x>=x0&&e.x<=x1&&e.y>=y0&&e.y<=y1);
const bodies=map.terrainBodies.filter(b=>b.base?.center&&b.base.center[0]>x0&&b.base.center[0]<x1&&b.base.center[1]>y0&&b.base.center[1]<y1);
const out=fileURLToPath(new URL(`./plans/${id}-${name}.json`,import.meta.url));
fs.writeFileSync(out,JSON.stringify({cell,origin:[ox+i0*cell,oy+j0*cell],nx:i1-i0+1,ny:j1-j0+1,z,ground,entities,bodies})+'\n');
console.log(out,z.length,'heights',entities.length,'things',bodies.length,'rocks',bodies.map(b=>b.id+' '+b.base.center.map(v=>v.toFixed(1))+' '+b.base.half).join(' | '));
