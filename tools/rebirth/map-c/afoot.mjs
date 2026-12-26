// Walks every trodden line of a built chapter by the game's own judgement of where a
// body can stand and go. A line drawn as a path has to be one.
//   node tools/rebirth/map-c/afoot.mjs 6 [--anchors: and from the start to every named place]
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import {gunzipSync} from 'node:zlib';
import {cteCampaignMap} from '../../../topview/src/cte/campaign-placement.mjs';
import {createWorldCombat} from '../../../topview/src/world3d-combat.mjs';

const root=new URL('../../../topview/',import.meta.url);
export async function afoot(stage,{anchors=false,radius=.26,say=console.log}={}){
  const id=String(stage).padStart(2,'0'),packet=JSON.parse(gunzipSync(fs.readFileSync(new URL(`data/cte-act1-${id}-world3d.json.gz`,root)))),{manifest}=packet.campaign;
  const {movement}=createWorldCombat(cteCampaignMap(packet,manifest),packet),[x0,y0,x1,y1]=packet.cte.playBounds;
  const {ways=[]}=(await import(new URL(`src/rebirth/act1/lands/${id}.mjs?${fs.statSync(new URL(`src/rebirth/act1/lands/${id}.mjs`,root)).mtimeMs}`,root))).default;
  const inside=([x,y])=>x>x0+.5&&y>y0+.5&&x<x1-.5&&y<y1-.5,short=p=>[p.x??p[0],p.y??p[1]].map(v=>v.toFixed(1)).join(',');
  let closed=0;const bad=text=>{closed++;say('! '+text);};
  for(const [n,line] of ways.entries()){
    let last;
    for(const p of line){
      if(!inside(p)){last=undefined;continue;}
      // A hair off the lattice, where two triangles would both claim the foot.
      const at=movement.surfaceAt(p[0]+.017,p[1]+.011),why=at?movement.standIssue(at,radius):'no ground';
      // Something may have been put down beside a line; only the ground itself can close it.
      if(why){if(/slope|steep|deep|depth/.test(why.message??why))bad(`way ${n} ${short(p)} ${why.message??why}`);continue;}
      if(last){
        const {points,cost}=movement.route(last,at,radius,{maxVisited:60000}),d=Math.hypot(at.x-last.x,at.y-last.y);
        if(!points.length)bad(`way ${n} ${short(last)} → ${short(at)} closed on foot`);
        else if(cost>d*2.4+4)bad(`way ${n} ${short(last)} → ${short(at)} ${cost.toFixed(0)} m round for ${d.toFixed(0)} m`);
      }
      last=at;
    }
  }
  if(anchors){
    const place=v=>{while(typeof v==='string')v=manifest.anchors[v];return v?.xy??v;},from=movement.surfaceAt(...place('start'));
    for(const name of Object.keys(manifest.anchors)){
      const p=place(name);if(typeof manifest.anchors[name]==='string'||!inside(p))continue;
      const at=movement.surfaceAt(...p),why=at&&movement.standIssue(at,radius);
      if(why){say(`  ${name} ${p} nobody stands there: ${why.message??why}`);continue;}
      const {points,cost}=movement.route(from,at,radius);say(`  ${name} ${p} ${points.length?Math.round(cost)+' m':'✗ not on foot'}`);
    }
  }
  return closed;
}
if(import.meta.url===pathToFileURL(process.argv[1]??'').href){
  const closed=await afoot(+process.argv[2],{anchors:process.argv.includes('--anchors')});
  if(!closed)console.log('every way can be walked');
}
