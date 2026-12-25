// Does the map hold? Stands, ways, clearance, the lens, and what it weighs.
//   node topview/editable/cte/act2-kit/check.mjs act2-01 [--walk start,hall,exit]
import fs from 'node:fs';
import zlib from 'node:zlib';
import {pathToFileURL} from 'node:url';
import {cteCampaignMap} from '../../../src/cte/campaign-placement.mjs';
import {buildWorldCollision} from '../../../src/world3d-collision.mjs';
import {createCteMovement} from '../../../src/cte/movement.mjs';
import {overheadRoofs} from '../../../src/world3d-camera-cutaway.mjs';
import {tacticalEye} from './lens.mjs';

export const limits={triangles:230000,macro:220000,kilobytes:6000,bodies:32,props:900};
const wide={hound:.2844,stag:.3378,boar:.3644,crow:.2933};
/** The packet as it stands under some flags: true or false for all of them, or
 * {flag:value}. A row {state:{flag,is}} is there only while the flag is `is`. */
export function atTime(packet,flags={}){
  const value=f=>typeof flags==='boolean'?flags:flags[f]??false;
  const gone=new Set(packet.placements.filter(p=>p.state&&![p.state.is??true].flat().includes(value(p.state.flag))).map(p=>p.id));
  if(!gone.size)return packet;
  return {...packet,placements:packet.placements.filter(p=>!gone.has(p.id)),collision:{...packet.collision,surfaces:packet.collision.surfaces.filter(s=>s.kind!=='prop'||!gone.has(s.id))}};
}
export function inspect({map,packet,manifest,routes=[],log=console.log}){
  const problems=[],bad=text=>{problems.push(text);log('! '+text);};
  const states=packet.placements.some(p=>p.state)?[false,true]:[false];
  const worlds=states.map(later=>{const p=atTime(packet,later),collision=buildWorldCollision(p,0,{prepareSweeps:false});return {later,packet:p,collision,move:createCteMovement(p,collision)};});
  const [first]=worlds,last=worlds.at(-1),spots={};
  const row=id=>{let r=id,n=0;while(typeof r==='string'&&n++<9)r=manifest.anchors[r]??manifest.actorSites[r]?.site??manifest.spawnSites[r]?.site;return r;};
  const stand=(world,id)=>{const r=row(id);if(!r)return;const [x,y]=r.xy??r,z=r.heightRange?(r.heightRange[0]+r.heightRange[1])/2:undefined;
    return world.move.surfaceAt(x,y,z===undefined?Infinity:z+.45,r.surfaceId);};
  try{cteCampaignMap(packet,manifest,buildWorldCollision(packet,0,{prepareSweeps:false}));}
  catch(e){/판본과 전장 ID/.test(e.message)?log('장 등록 전이라 campaign.json 결속은 건너뜁니다.'):bad(e.message);}
  const roofs=overheadRoofs(first.packet,first.collision);
  const kinds={...Object.fromEntries(Object.keys(manifest.anchors).map(id=>[id,'']))};
  for(const [id,s] of [...Object.entries(manifest.actorSites),...Object.entries(manifest.spawnSites)])kinds[id]=s.kind??'';
  const short=[];
  for(const [id,kind] of Object.entries(kinds)){
    if(typeof manifest.anchors[id]==='string')continue;
    const r=wide[kind]??.19;
    const why=worlds.map(w=>{const p=stand(w,id);spots[id]??=p;return p?w.move.standIssue(p,r,undefined,false,undefined,false,{bodyHeight:kind==='stag'?2:1.75,bodyRadius:r}):'디딜 면이 없음';});
    if(why.every(Boolean))bad(`${id}: ${why[0]}`);
    const p=spots[id];if(!p)continue;
    const depth=first.move.waterDepth(p);if(depth>.45)bad(`${id}: 물속 ${depth.toFixed(2)} m`);
    const eye=tacticalEye(first.packet,first.collision,p,{roofs});
    if(eye.arm<11||eye.pitch>62)short.push(`${id} ${eye.arm} m/${eye.pitch}도`);
  }
  if(short.length)log('전술 화면이 좁은 자리:',short.join(', '));
  const lines=[];
  for(const ids of routes)for(let i=1;i<ids.length;i++){
    const [a,b]=[ids[i-1],ids[i]];let done=false,note='';
    for(const w of worlds){
      const p=stand(w,a),q=stand(w,b);if(!p||!q){bad(`길 ${a} > ${b}: 표식이 없습니다`);done=true;break;}
      const way=w.move.route(p,q,.19,{bodyHeight:1.75,bodyRadius:.19,searchRadius:400});
      if(Number.isFinite(way.cost)&&way.points.length){lines.push({a,b,points:[p,...way.points].map(({x,y,z})=>[x,y,z])});done=true;
        let m=0,rise=0;for(const [k,v] of way.points.entries()){const u=k?way.points[k-1]:p,run=Math.hypot(v.x-u.x,v.y-u.y);m+=run;if(run>.3)rise=Math.max(rise,Math.atan2(Math.abs(v.z-u.z),run)*57.3);}
        log(`길 ${a} > ${b} ${m.toFixed(0)} m, 가장 가파른 곳 ${rise.toFixed(0)}도${note}`);break;}
      note=' (상태가 바뀐 뒤)';
    }
    if(!done)bad(`길 ${a} > ${b}: 걸어서 이어지지 않습니다`);
  }
  if(manifest.rest){
    const [x,y]=manifest.rest.center,rect=map.locations.find(l=>l.id===manifest.rest.locationId)?.rect,[l,t,r,b]=map.playBounds;
    if(!rect)bad('쉼터 자리가 없습니다: '+manifest.rest.locationId);
    else{
      if(x>l&&x<r&&y>t&&y<b)bad('쉼터는 playBounds 밖에 둡니다.');
      const zs=[];for(const u of [.05,.35,.65,.95])for(const v of [.05,.35,.65,.95]){const s=last.collision.support(rect.x+rect.width*u,rect.y+rect.height*v,Infinity,f=>f.landable&&f.surfaceId==='ground');zs.push(s?.z??NaN);if(s&&last.move.waterDepth(s)>0)bad('쉼터에 물이 있습니다.');}
      const spread=Math.max(...zs)-Math.min(...zs);if(!(spread<.35))bad(`쉼터 바닥이 고르지 않습니다 (${spread.toFixed(2)} m)`);
    }
  }
  const size=zlib.gzipSync(JSON.stringify(packet),{level:6}).length/1024|0,triangles=packet.collision.surfaces.reduce((n,s)=>n+s.points.length/9,0),macro=packet.collision.surfaces.filter(s=>s.kind==='terrainBody').reduce((n,s)=>n+s.points.length/9,0);
  const weight={triangles,body:macro,kilobytes:size,bodies:map.terrainBodies.length,props:packet.placements.length};
  log('무게',JSON.stringify(weight));
  if(triangles>limits.triangles)bad(`면 ${triangles}개. ${limits.triangles}개 아래로 줄이세요.`);
  if(size>limits.kilobytes)bad(`묶음 ${size} KB. ${limits.kilobytes} KB 아래로 줄이세요.`);
  log(problems.length?`고칠 것 ${problems.length}`:'검사 통과');
  if(problems.length)process.exitCode=1;
  return {problems,lines,spots,short,weight};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const {readPacket,readSource}=await import('./view.mjs');
  const [name]=process.argv.slice(2),i=process.argv.indexOf('--walk'),{packet,campaign}=await readPacket(name);
  inspect({map:readSource(name),packet,manifest:campaign,routes:i<0?[]:[process.argv[i+1].split(',')]});
}
