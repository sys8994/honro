// Saves the map a chapter had before it was reworked, whole, for a plan that
// keeps most of it: its cliffs and split corners, its mountain, its high pools.
//   node tools/rebirth/map-c/base.mjs 5 [commit]
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {gunzipSync,gzipSync} from 'node:zlib';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createLand,smooth} from './land.mjs';

const file=id=>fileURLToPath(new URL(`./plans/${id}-base.json.gz`,import.meta.url));
export const base=stage=>JSON.parse(gunzipSync(fs.readFileSync(file(String(stage).padStart(2,'0')))));

// The old ground on its own grid, given back everywhere but where `free` is 1.
// Whatever a cliff's split corners belong to stays, or the rock would tear.
export function over({map},{seed,free,near=2.1,fade=3.2}){
  const {cellMeters:cell,width:w,height:h,origin:[ox,oy]}=map.grid,nx=w+1,t=map.terrain;
  const land=createLand({grid:{...map.grid,cell},seed}),far=new Float32Array(nx*(h+1)).fill(99),r=Math.ceil((near+fade)/cell);
  for(const {axis,x,y} of t.cliffEdges)for(const [i,j] of [[x,y],axis==='x'?[x+1,y]:[x,y+1]])for(let b=-r;b<=r;b++)for(let a=-r;a<=r;a++){
    const u=i+a,v=j+b;if(u>=0&&v>=0&&u<nx&&v<=h)far[v*nx+u]=Math.min(far[v*nx+u],Math.hypot(a,b)*cell);}
  land.z.set(t.heights);
  const old=Float64Array.from(t.heights),k=(x,y)=>Math.min(h,Math.max(0,Math.round((y-oy)/cell)))*nx+Math.min(w,Math.max(0,Math.round((x-ox)/cell)));
  land.keep((x,y)=>old[k(x,y)],(x,y)=>Math.max(1-free(x,y),1-smooth(far[k(x,y)],near,near+fade)));
  land.cliffAt=(x,y)=>far[k(x,y)];
  return land;
}

if(import.meta.url===pathToFileURL(process.argv[1]??'').href){
  const [stage,commit='e2568c5c3']=process.argv.slice(2),id=String(stage).padStart(2,'0');
  const read=name=>JSON.parse(execFileSync('git',['show',`${commit}:topview/editable/cte/act1-${id}/${name}`],{maxBuffer:1<<28}));
  const {authoring,...map}=read('final.hmap.json');
  fs.writeFileSync(file(id),gzipSync(JSON.stringify({commit,map,campaign:read('campaign.json')}),{level:9}));
  console.log(file(id),fs.statSync(file(id)).size);
}
