// Who stands where when a chapter opens, and who may still come.
//   node topview/editable/cte/act2-kit/encounter.mjs act3-03 [act4-07 …] [--check]
//
// encounter.json lies beside a chapter and is laid over what its build script
// declares, after the land is finished: bodies look for room on the ground as
// it is. Nothing is felled, levelled or kept clear for them.
//   groups   name: {role, level, look, foes:{kind:[[x,y,z?],…]}} and one of
//            wait:metres (asleep until somebody comes near), keep:[anchor,metres]
//            (holds a place), duty:{…}; none of them means it hunts on sight.
//   spawns   event: the same, for those who come with that event; `from` is the
//            number of the first, after the ones the build script gives it
//   actors   id: {at,kind,level,role,look,duty} to move or change one row of the
//            build script, null to take it out
//   anchors  id: [x,y,z?]      places  hero: anchor, for whoever sets out apart
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import {buildWorldCollision} from '../../../src/world3d-collision.mjs';
import {cteRuntimeMap} from '../../../src/cte/map.mjs';
import {createCteMovement} from '../../../src/cte/movement.mjs';
import {createWorldCombat} from '../../../src/world3d-combat.mjs';
import {terrainSpace} from '../../../src/terrain.mjs';

// How broad each body is, in metres, where it is broader than a person.
const wide={shade:.196,hound:.285,stag:.338,boar:.365,crow:.294,bat:.249,lantern:.222,warden:.285,mourner:.231,geuseundae:.267,dokkaebibul:.214,
  picks:.214,minecart:.383,waterwheel:.516,stoneLantern:.285,resonance:.196,sealGuard:.24,drowned:.196,taerok:.267,mudCrab:.32,seaLamp:.214,lampKeeper:.32,netGhost:.516};
const round=(v,n=2)=>Math.round(v*10**n)/10**n;
export const asText=manifest=>JSON.stringify(manifest,null,1).replace(/\[\s+([^\[\]{}]*?)\s+\]/g,(_,s)=>'['+s.replace(/\s+/g,' ')+']')+'\n';

const dutyOf=(g,name)=>g.wait?{mission:'wait',trigger:'approach',radius:g.wait,after:'hunt',alarm:name}:g.keep?{mission:'defend',anchor:g.keep[0],radius:g.keep[1]}:g.duty;
function rowsOf(groups={},event){
  const rows={};
  for(const [name,g] of Object.entries(groups)){
    let n=g.from??0;
    for(const [kind,spots] of Object.entries(g.foes))spots.forEach((at,i)=>{
      const id=event?`${name}/${n++}`:`${name}-${kind}-${i+1}`;
      rows[id]={at,kind,level:g.level,role:g.role,...(g.look&&{look:g.look}),...(dutyOf(g,name)&&{duty:dutyOf(g,name)})};
    });
  }
  return rows;
}

export function encounterOf(manifest,plan,{packet,collision=buildWorldCollision(packet,0,{prepareSweeps:false}),log=console.log}){
  const world=createWorldCombat(cteRuntimeMap(packet),packet),space=terrainSpace(cteRuntimeMap(packet),world),move=world.movement,plain=createCteMovement(packet,collision),out=structuredClone(manifest),problems=[],taken=[];
  const bad=text=>{problems.push(text);log('! '+text);};
  const floor=([x,y,z],on)=>collision.support(x,y,Number.isFinite(z)?z+1.2:Infinity,f=>f.landable&&(on?f.surfaceId===on:Number.isFinite(z)||f.surfaceId==='ground'));
  // The nearest room to the place it was given, on the same floor.
  const stand=(id,at,kind,on)=>{
    const s=floor(at,on);if(!s){bad(`${id}: (${at.join(', ')}) 디딜 면이 없습니다`);return;}
    const r=wide[kind]??.19,body={bodyHeight:kind==='stag'?2:1.75,bodyRadius:r};
    for(const d of [0,.4,.8,1.2,1.7,2.2,2.7,3.2])for(let k=0;k<(d?12:1);k++){
      const a=k*Math.PI/6,x=round(at[0]+Math.cos(a)*d,1),y=round(at[1]+Math.sin(a)*d,1);
      if(taken.some(q=>Math.abs(q.z-s.z)<1.6&&Math.hypot(q.x-x,q.y-y)<q.r+r+.34))continue;
      const p=floor([x,y,s.z],s.surfaceId);
      // A doorstep or a plank may lie over the ground: whoever stands there stands on that.
      if(!p||!move.surfaceAt(x,y,p.z+.45,p.surfaceId)||Math.abs(p.z-s.z)>.9||move.waterDepth(p)>.45||[move,plain].some(m=>m.standIssue(p,r,undefined,false,undefined,false,body))||plain.standIssue(p,.19,undefined,false,undefined,false,{...body,bodyRadius:.19}))continue;
      // The battle seats a body by its own rule: there has to be room within a metre by that one too.
      const spot=world.toLegacy(p,p),seat=q=>{const f=space.surface({x:q.x,y:q.y,surfaceId:p.surfaceId});return !!f&&Math.abs(f.z-p.z)<=.4&&Math.hypot(q.x-spot.x,q.y-spot.y)<=world.scale;};
      if(!space.free(spot,r*world.scale,false,[],seat))continue;
      taken.push({x,y,z:p.z,r});
      return {xy:[x,y],surfaceId:p.surfaceId,heightRange:[round(p.z-.4),round(p.z+.4)]};
    }
    bad(`${id}: (${at.join(', ')}) 둘레 3.2 m 안에 설 자리가 없습니다`);
  };
  // What an earlier run laid goes first, so a group may be renamed or dropped.
  for(const id of out.laid??[]){delete out.actorSites[id];delete out.spawnSites[id];delete out.behaviors?.[id];delete out.anchors[id];
    for(const [who,at] of Object.entries(out.placements))if(at===id)delete out.placements[who];}
  plan={...plan,actors:{...plan.actors,...rowsOf(plan.groups)},spawns:rowsOf(plan.spawns,true)};
  for(const group of ['actorSites','spawnSites'])for(const [id,row] of Object.entries(out[group])){
    const mine=plan[group==='actorSites'?'actors':'spawns'];
    if(mine&&id in mine)continue;
    const s=row.site;if(s?.xy&&group==='actorSites')taken.push({x:s.xy[0],y:s.xy[1],z:(s.heightRange[0]+s.heightRange[1])/2,r:wide[row.kind]??.19});
  }
  out.behaviors={...out.behaviors};
  for(const [id,at] of Object.entries(plan.anchors??{})){const site=stand(id,at);if(site)out.anchors[id]=site;}
  if(plan.places)out.placements={...out.placements,...plan.places};
  for(const [from,to] of [['actors','actorSites'],['spawns','spawnSites']])for(const [id,row] of Object.entries(plan[from]??{})){
    delete out.behaviors[id];
    if(!row){delete out[to][id];continue;}
    const {at,on,duty,...rest}=row,site=stand(id,at,row.kind,on);
    if(!site)continue;
    out[to][id]={...rest,site};
    if(duty)out.behaviors[id]=duty;
  }
  out.laid=[...Object.keys(plan.anchors??{}),...Object.keys(plan.actors),...Object.keys(plan.spawns)];
  return {manifest:out,problems};
}
export const readEncounter=dir=>{const file=new URL('encounter.json',dir);return fs.existsSync(file)?JSON.parse(fs.readFileSync(file)):null;};

if(import.meta.url===pathToFileURL(process.argv[1]??'').href){
  const {buildCtePacket}=await import('../../../src/cte/map.mjs'),{cteCampaignMap}=await import('../../../src/cte/campaign-placement.mjs');
  const args=process.argv.slice(2),doodads=JSON.parse(fs.readFileSync(new URL('../../terrain/doodads.json',import.meta.url)));
  for(const name of args.filter(a=>!a.startsWith('--'))){
    const dir=new URL(`../${name}/`,import.meta.url),plan=readEncounter(dir),file=new URL('campaign.json',dir);
    if(!plan)continue;
    const packet=buildCtePacket(JSON.parse(fs.readFileSync(new URL('final.hmap.json',dir))),doodads),collision=buildWorldCollision(packet,0,{prepareSweeps:false});
    const {manifest,problems}=encounterOf(JSON.parse(fs.readFileSync(file)),plan,{packet,collision,log:t=>console.log(name,t)});
    cteCampaignMap(packet,manifest,collision);
    if(problems.length)process.exitCode=1;
    else if(!args.includes('--check'))fs.writeFileSync(file,asText(manifest));
    console.log(name,Object.values(manifest.actorSites).filter(r=>r.level).length,'+',Object.values(manifest.spawnSites).filter(r=>r.level).length);
  }
}
