// Finds where a loosed thing would count, and writes it into the maps.
//
//   node topview/tools/place-gimmicks.mjs propose [act1-02 …]   suggests rows for maps that have none
//   node topview/tools/place-gimmicks.mjs apply   [act1-02 …]   editable/cte/gimmicks.json → final.hmap.json
//
// gimmicks.json is the authored list: move, add or delete rows by hand and only
// `apply` them. `propose` never touches a map that is already in the list, and
// `--fresh` is the one way to ask for it again, `--all` lists every place it weighed. A row is used only where it can
// reach somebody: rolls are rolled on the real ground, falls are tried under
// real posts. A map with no foe nearby enough gets nothing rather than an ornament.
import {readFile,writeFile} from 'node:fs/promises';
import {readdirSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {buildCtePacket,serializeCteMap} from '../src/cte/map.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';
import {createCteMovement} from '../src/cte/movement.mjs';
import {combatSites} from '../src/monster-behavior.mjs';
import {createPassRules,rollSite} from '../src/rebirth/m1/pass-rules.mjs';
import {releasePile,siteLayout,stepLogs} from '../src/rebirth/m1/log-sim.mjs';
import {isGimmick,readGimmicks,withGimmicks} from './gimmick-list.mjs';
import {belongs,GIMMICKS,hangPoint,SETTING} from '../src/gimmicks/kinds.mjs';

const folder=new URL('../editable/cte/',import.meta.url);
const file=map=>new URL(`${map}/final.hmap.json`,folder);
const round=(v,k=100)=>Math.round(v*k)/k;
const near=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
// Every chapter leans on another pair, so no two in a row are read the same way.
const kinds=['trap-snag','trap-boulder','trap-oil','trap-deadwood','trap-load','log-pile','trap-column','trap-bell'];
const near2=(asset,p,rows)=>{const {by,near:reach}=SETTING[asset];return by?Math.min(...rows.filter(q=>by.test(q.asset)).map(q=>Math.hypot(q.x-p.x,q.y-p.y)),reach)/reach:.5;};

export async function propose(map){
  const source=JSON.parse(await readFile(file(map),'utf8')),doodads=JSON.parse(await readFile(new URL('../terrain/doodads.json',folder),'utf8'));
  source.entities=source.entities.filter(e=>!isGimmick(e));
  const packet=buildCtePacket(source,doodads);
  packet.campaign={manifest:JSON.parse(await readFile(new URL(`${map}/campaign.json`,folder),'utf8'))};
  const manifest=packet.campaign.manifest,stage=manifest.stage;
  const collision=buildWorldCollision(packet),movement=createCteMovement(packet,collision);
  const point=v=>{for(let i=0;typeof v==='string'&&i<6;i++)v=manifest.anchors[v]??manifest.actorSites[v]?.site??manifest.spawnSites?.[v]?.site??null;
    const at=v?.xy??v;return Array.isArray(at)?{x:at[0],y:at[1]}:null;};
  // The soil itself: never a roof, a deck or the top of a rock.
  const on=p=>{if(!p)return null;const s=movement.surfaceAt(p.x,p.y),g=collision.support(p.x,p.y,1e3,f=>f.kind==='ground');return s&&g&&Math.abs(s.z-g.z)<.12?{...p,z:g.z}:null;};
  const foes=combatSites(manifest).map(([id,s])=>{const p=on(point(s.site));return p&&{...p,id,flying:s.kind==='crow'||s.kind==='bat',late:id in (manifest.spawnSites??{})};}).filter(Boolean);
  const friends=[...Object.entries(manifest.actorSites).filter(([id,s])=>['npc','ally','site','target'].includes(s.kind)||id==='objective').map(([,s])=>point(s.site)),
    ...Object.entries(manifest.placements).map(([,s])=>point(s)),...(manifest.convoy?.route??manifest.convoy?.path??[]).map(point)].filter(Boolean);
  const marks=Object.values(manifest.anchors).map(point).filter(Boolean),start=on(point('start'))??on(friends[0]);
  const solid=packet.placements.filter(p=>p.kind!=='unit'&&(p.blocksMovement||p.radius>.4)).map(p=>({x:p.x,y:p.y,r:p.radius??.4}));
  const things=packet.placements.filter(p=>p.asset&&p.kind!=='unit');
  const material=p=>{const g=source.grid,[ox,oy]=g.origin??[0,0];return source.terrain.materials?.[Math.floor((p.y-oy)/g.cellMeters)*g.width+Math.floor((p.x-ox)/g.cellMeters)];};
  // Nothing grows, stands or hangs in the middle of the road.
  const offRoad=(p,r=1)=>[[0,0],[r,0],[-r,0],[0,r],[0,-r]].every(([x,y])=>material({x:p.x+x,y:p.y+y})!=='path');
  const sky=p=>!collision.sweep({x:p.x,y:p.y,z:p.z+2},{x:p.x,y:p.y,z:p.z+40},.1,f=>f.kind!=='prop');
  const weight=f=>(f.late?.1:1)*(f.flying?.35:1);
  const ground=createPassRules({placements:[{id:'x',asset:'log-pile',x:0,y:0,z:0}]},{collision}).ground;
  const h=(x,y,z)=>{const f=collision.support(x,y,z+2.4,f=>f.kind!=='prop'&&f.kind!=='water');return f&&Math.abs(f.z-z)<2.4?f.z:null;};
  const free=(p,r)=>solid.every(s=>Math.hypot(s.x-p.x,s.y-p.y)>s.r+r);
  const level=(p,r,drop)=>{for(let i=0;i<8;i++){const z=h(p.x+Math.cos(i*.785)*r,p.y+Math.sin(i*.785)*r,p.z);if(z===null||Math.abs(z-p.z)>drop)return false;}return true;};
  const open=(p,r,tall)=>[[0,0],[r,0],[-r,0],[0,r],[0,-r]].every(([x,y])=>!collision.sweep({x:p.x+x,y:p.y+y,z:p.z+.6},{x:p.x+x,y:p.y+y,z:p.z+tall},.12,()=>true));
  // Places to shoot it from: dry ground some way off with a clear line to it.
  function seen(p,z){
    let n=0;
    for(let i=0;i<14;i++)for(const d of [9,15]){
      const q=on({x:p.x+Math.cos(i*.449)*d,y:p.y+Math.sin(i*.449)*d});
      if(q&&!collision.sweep({x:q.x,y:q.y,z:q.z+1.3},{x:p.x,y:p.y,z:p.z+z},.06,()=>true,true))n+=near(q,start??q)<near(p,start??p)?1:.5;
    }
    return n;
  }
  // The ways to the places off the road stay open.
  const ways=Object.values(await readFile(new URL(`../../tests/explore-routes/${map}.json`,folder),'utf8').then(JSON.parse,()=>({})));
  const clear=(p,r)=>ways.every(way=>way.every(([x,y],i)=>{
    const [u,v]=way[i+1]??way[i],l=(u-x)**2+(v-y)**2,t=l?Math.min(1,Math.max(0,((p.x-x)*(u-x)+(p.y-y)*(v-y))/l)):0;
    return Math.hypot(p.x-x-(u-x)*t,p.y-y-(v-y)*t)>r;}));
  const spare=(p,r)=>free(p,r)&&clear(p,r+1.4)&&friends.every(f=>near(f,p)>6.5)&&marks.every(m=>near(m,p)>r+1)&&(!start||near(start,p)>9);
  const found=[];
  const spots=(r0,r1,step)=>{
    const seenCells=new Set(),out=[];
    for(const f of foes)for(let x=-r1;x<=r1;x+=step)for(let y=-r1;y<=r1;y+=step){
      const d=Math.hypot(x,y),key=Math.round((f.x+x)/step)+','+Math.round((f.y+y)/step);
      if(d<r0||d>r1||seenCells.has(key))continue;seenCells.add(key);
      const p=on({x:Math.round((f.x+x)/step)*step,y:Math.round((f.y+y)/step)*step});
      if(p)out.push(p);
    }
    return out;
  };
  const count=(at,r)=>foes.reduce((n,f)=>n+(Math.hypot(f.x-at.x,f.y-at.y)<r&&Math.abs(f.z-(at.z??f.z))<2?weight(f)*(1-.35*Math.hypot(f.x-at.x,f.y-at.y)/r):0),0);
  const put=(asset,p,rotation,score,trigger,extra)=>{if(!belongs(asset,p,things,sky(p)))return;const view=seen(p,trigger);if(view>=2)found.push({asset,x:round(p.x),y:round(p.y),rotation:round(rotation,1000),score:score*(1+.03*Math.min(8,view))*(1.35-.5*near2(asset,p,things)),z:p.z,...extra});};
  // Standing traps. A post beside the thing is where a foe already waits; most
  // also walk past it, so being close counts a little too.
  for(const p of spots(1.3,4.2,1)){
    const foot=foes.every(f=>near(f,p)>1.25);
    if(!foot)continue;
    const crowd=count(p,3.1),wide=count(p,7);
    if(crowd>.5&&spare(p,1)&&offRoad(p,.7)&&level(p,.7,.3))put('trap-oil',p,round((p.x*7+p.y*3)%6.28),crowd+.08*wide,.45);
    if(spare(p,1.2)&&offRoad(p)&&level(p,1.1,.32)&&open(p,1,4.1)){
      let best={n:0};
      for(let i=0;i<8;i++){const at=hangPoint({...p,rotation:i*.785}),n=count({...at,z:p.z},1.95);if(n>best.n)best={n,yaw:i*.785};}
      if(best.n>.4)for(const asset of ['trap-snag','trap-load'])put(asset,p,best.yaw,best.n*1.35+.1*wide,2.8);
      if(wide>1.6)put('trap-bell',p,best.yaw??0,wide*.62+best.n*.6,2.6);
    }
  }
  for(const p of spots(1.6,5.4,1.2)){
    if(foes.some(f=>near(f,p)<1.3)||!spare(p,.8)||!offRoad(p,.6)||!level(p,.55,.24)||!open(p,.5,5.8))continue;
    // It falls away from the bow: count only what lies beyond it.
    let best=0;const from=start?Math.atan2(p.y-start.y,p.x-start.x):0;
    for(let i=-3;i<=3;i++){
      const a=from+i*.45,c=Math.cos(a),s=Math.sin(a);
      const n=foes.reduce((m,f)=>{const x=f.x-p.x,y=f.y-p.y,l=x*c+y*s;return m+(l>.4&&l<5.4&&Math.abs(y*c-x*s)<1.1&&Math.abs(f.z-p.z)<1.4?weight(f):0);},0)*(1-.08*Math.abs(i));
      best=Math.max(best,n);
    }
    if(best>.4)for(const asset of ['trap-deadwood','trap-column'])put(asset,p,round((p.x*5+p.y*3)%6.28),best*1.2+.06*count(p,7),2.6);
  }
  // Rolls: from a shelf above them, straight down the fall of the ground.
  const heads=[];
  for(const p of spots(4,15,2)){
    if(!spare(p,1.9)||!offRoad(p))continue;
    let best=null;
    for(let i=0;i<16;i++){const a=i*Math.PI/8,z5=h(p.x+Math.cos(a)*5,p.y+Math.sin(a)*5,p.z-1.4),z2=h(p.x+Math.cos(a)*2,p.y+Math.sin(a)*2,p.z);if(z5===null||z2===null)continue;const drop=p.z-z5;if(drop>1&&z2<p.z-.15&&(!best||drop>best.drop))best={drop,a};}
    if(best&&level(p,.8,.62))heads.push({p,...best,hope:count({x:p.x+Math.cos(best.a)*7,y:p.y+Math.sin(best.a)*7},6.5)});
  }
  heads.sort((a,b)=>b.hope*b.drop-a.hope*a.drop);
  for(const {p,a,hope} of heads.slice(0,36))for(const asset of ['trap-boulder','log-pile']){
    if(hope<.5)continue;
    const rotation=Math.PI/2-a,site=rollSite({id:'try',asset,x:p.x,y:p.y,z:p.z,rotation}),{logs}=siteLayout(site),state=releasePile(site),hit=new Map();
    let far=0;
    for(let i=0;i<220;i++){
      const done=stepLogs(state,logs,ground,{});
      for(const [k,l] of state.logs.entries()){
        if(l.gone)continue;
        const v=Math.hypot(...l.v);far=Math.max(far,Math.hypot(l.p[0]-p.x,l.p[2]-p.y));
        if(v>2.2)for(const f of foes)if(Math.hypot(l.p[0]-f.x,l.p[2]-f.y)<logs[k].l*.7+.6&&Math.abs(l.p[1]-f.z)<1.6)hit.set(f.id,Math.max(hit.get(f.id)??0,Math.min(1,v/5)*weight(f)));
      }
      if(done)break;
    }
    const n=[...hit.values()].reduce((a,b)=>a+b,0);
    if(n>.4&&far>4)put(asset,p,rotation,n*1.5+.05*far,.6,{far:round(far)});
  }
  const barred=new Set(),key=c=>c.asset+c.x+','+c.y;
  function choose(){
    const chosen=[],room=Math.max(2,Math.min(3,Math.round(foes.length/8)+1));
    const turn=stage*2%kinds.length,wish=[...kinds.slice(turn),...kinds.slice(0,turn)];
    const fits=c=>chosen.every(o=>near(o,c)>9);
    const best=asset=>found.filter(c=>c.asset===asset&&!barred.has(key(c))&&fits(c)).sort((a,b)=>b.score-a.score)[0];
    for(const asset of wish){if(chosen.length>=room)break;if(chosen.some(c=>c.asset===asset))continue;const c=best(asset);if(c&&c.score>.55)chosen.push(c);}
    // A chapter never leans on a single one: where the ground offers no other
    // kind, a second of the same grows as naturally as the first.
    while(chosen.length<2){
      const c=wish.map(best).filter(Boolean).sort((a,b)=>b.score-a.score)[0];
      if(!(c?.score>.4))break;
      chosen.push(c);
    }
    // One chain where there is room for it: jars beside something that will go with them.
    const anchor=chosen.find(c=>/load|boulder/.test(c.asset));
    if(stage>5&&stage%2===0&&anchor&&!chosen.some(c=>c.asset==='trap-oil')){
      const jar=found.filter(c=>c.asset==='trap-oil'&&!barred.has(key(c))&&near(c,anchor)>1.9&&near(c,anchor)<2.75).sort((a,b)=>b.score-a.score)[0];
      if(jar)chosen.push(jar);
    }
    return chosen;
  }
  // The compiler has the last word on footings: what it refuses is not asked for again.
  let chosen,rows;
  for(let tries=0;;tries++){
    chosen=choose();
    const names={};
    rows=chosen.map(c=>({id:`trap-${c.asset.replace('trap-','')}-${names[c.asset]=(names[c.asset]??0)+1}`,asset:c.asset,x:c.x,y:c.y,rotation:c.rotation}));
    const entities=rows.map(c=>({kind:'doodad',surfaceId:'ground',...c}));
    let bad;
    try{bad=(buildCtePacket({...source,entities:[...source.entities,...entities]},doodads,{draft:true}).diagnostics??[]).filter(d=>/^trap-/.test(d.id)).map(d=>rows.findIndex(r=>r.id===d.id));}
    catch(error){
      const cell=/cell (\d+),(\d+)/.exec(error.message),t=source.grid??{},ox=t.origin?.x??t.origin?.[0]??0,oy=t.origin?.y??t.origin?.[1]??0,size=t.cellMeters??1;
      if(!cell)throw error;
      const at={x:ox+(+cell[1]+.5)*size,y:oy+(+cell[2]+.5)*size};
      bad=[rows.map((r,i)=>[near(r,at),i]).sort((a,b)=>a[0]-b[0])[0][1]];
    }
    if(!bad.length)break;
    if(tries>30)throw Error(map+': no footing found');
    for(const i of new Set(bad))for(const c of found)if(near(c,chosen[i])<(c.asset===chosen[i].asset?1.1:.6))barred.add(key(c));
  }
  return {map,stage,foes:foes.length,offered:Object.fromEntries(Object.keys(GIMMICKS).map(k=>[k,found.filter(c=>c.asset===k).length])),rows,scores:chosen.map(c=>round(c.score)),found:found.map(c=>({...c,score:round(c.score)}))};
}
export async function applyGimmicks(map){
  const path=file(map),text=await readFile(path,'utf8'),source=JSON.parse(text);
  source.entities=withGimmicks(source.entities,map);
  // Keep the layout the map's own builder writes.
  await writeFile(path,text.startsWith('{\n')?serializeCteMap(source):JSON.stringify(source)+'\n');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [command,...rest]=process.argv.slice(2),fresh=rest.includes('--fresh'),named=rest.filter(a=>!a.startsWith('-'));
  const maps=named.length?named:readdirSync(folder).filter(n=>/^act\d-\d\d$/.test(n)).sort(),list=readGimmicks();
  for(const map of maps){
    if(command==='apply'){if(list[map])await applyGimmicks(map);continue;}
    if(list[map]&&!fresh)continue;
    const {found,...result}=await propose(map);
    console.log(JSON.stringify(rest.includes('--all')?{...result,found}:result));
  }
}
