import {buildCtePacket,resolveCtePlacement} from '../src/cte/map.mjs';
import {fitFence} from '../src/cte/boundaries.mjs';
import {distanceToLine,draftSeed,shapeDistance} from './map-draft-plan.mjs';

// One editable decision per place, independent of the replaceable vegetation layer.
// An absent row at a settled site is a deletion. Never infer it again on refresh.
const uses={
  hut:'home',shed:'store',well:'well',shrine:'shrine','stone-offering-altar':'shrine',
  broken_pier:'landing',ruin_gate:'gate'
};
const goods={
  home:['firewood-stack','cargo_basket','cargo_sack'],store:['cargo_crate','cargo_sack','cargo_basket','firewood-stack'],
  well:['cargo_basket'],landing:['cargo_basket','cargo_crate','cargo_sack'],
  gate:['jangseung-watch','jangseung-worn'],shrine:['stone_lantern','seonang-cairn','ritual_rope','jangseung-quiet']
};
const goodsSet=new Set(Object.values(goods).flat());
const synonyms={home:/마을|민가|취락|주거|village|home|dwelling/,store:/창고|적재|곳간|store|market/,
  landing:/나루|부두|landing|ferry|wharf/,gate:/산문|방어|관문|gate|defen/,shrine:/서낭|제단|제의|사당|shrine|temple|ritual/,well:/우물|well/};
const purpose=value=>Object.keys(synonyms).find(k=>synonyms[k].test(String(value).toLowerCase()));
const rounded=n=>Math.round(n*1000)/1000;
const near=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const inside=([l,t,r,b],x,y,d)=>x>l+d&&y>t+d&&x<r-d&&y<b-d;
const center=shape=>shape.circle?.center??(shape.rect?[0,1].map(i=>(shape.rect[i]+shape.rect[i+2])/2):
  [0,1].map(i=>shape.polygon.reduce((s,p)=>s+p[i],0)/shape.polygon.length));

export function styleCrossings(map,plan={}){
  const seen=[];
  for(const row of map.structures.filter(r=>r.kind==='bridge')){
    const x=(row.start[0]+row.end[0])/2,y=(row.start[1]+row.end[1])/2;
    if(!row.style){
      const span=Math.hypot(row.end[0]-row.start[0],row.end[1]-row.start[1]);
      const sacred=map.entities.some(e=>uses[e.asset]==='shrine'&&near(e,{x,y})<18);
      const wet=map.water.some(w=>w.cells?.some(([i,j])=>Math.hypot(map.grid.origin[0]+(i+.5)*map.grid.cellMeters-x,
        map.grid.origin[1]+(j+.5)*map.grid.cellMeters-y)<span/2));
      const score={timber:2,seop:(wet?2.3:-Infinity)+(row.width<2.5?1:0)-(row.width>3?3:0),
        granite:(sacred?2:0)+(span>17?1.5:0)+(row.width>=3?1.4:0)};
      for(const peer of seen)if(near(peer,{x,y})<65&&Object.hasOwn(score,peer.style))score[peer.style]-=2.5;
      row.style=Object.keys(score).sort((a,b)=>score[b]-score[a])[0];
      if(row.style==='timber')row.strength=rounded(Math.min(1,Math.max(.08,(row.width-2)*.71+draftSeed(plan.seed,row.id)%19/100)));
    }
    seen.push({x,y,style:row.style});
  }
}

function placeHints(map,plan,anchors){
  const sites=map.entities.flatMap(row=>uses[row.asset]?[{...row,use:uses[row.asset]}]:[]);
  const locations=map.locations.filter(row=>!row.id.startsWith('draft-anchor-')).map(row=>{
    const hint=plan.locations?.find(l=>l.id===row.id);
    return {...row,purpose:hint?.purpose??hint?.use??row.purpose};
  });
  for(const row of [...(plan.anchors??[]),...(plan.regions??[]),...(plan.worldcraft?.pads??[]),...locations]){
    const use=purpose(row.purpose??row.use??row.name);
    if(!use)continue;
    const slot=anchors?.find(a=>a.id===row.id);
    const p=slot?.ok?[slot.x,slot.y]:row.xy??row.center??(row.shape?center(row.shape):row.rect?
      [row.rect.x+row.rect.width/2,row.rect.y+row.rect.height/2]:null);
    if(!Array.isArray(p)||p.length!==2||!p.every(Number.isFinite))continue;
    const site={id:row.id,x:p[0],y:p[1],use,shape:row.shape,virtual:true};
    if(!sites.some(s=>near(site,s)<6))sites.push(site);
  }
  return sites;
}

export function furnishEnvironment(map,catalog,{plan=map.authoring?.draft?.plan??{},anchors,paths=[],reserved=()=>false,
  sites=placeHints(map,plan,anchors),packet,bridges=false}={}){
  const report={props:[],fences:[],bridges:[]};
  if(bridges)styleCrossings(map,plan);
  report.bridges=map.structures.filter(r=>r.kind==='bridge').map(({id,style})=>({id,style}));
  const settled=new Set(map.authoring?.environmentSites??[]);
  const pending=sites.filter(s=>!settled.has(s.id)&&inside(map.playBounds,s.x,s.y,1));
  if(!pending.length||!Object.keys(catalog).length)return report;
  packet??=buildCtePacket(map,catalog,{draft:true});
  const {editorCollision:collision,editorSupportMovement:movement}=packet;
  const placed=packet.placements.slice();
  const lines=[...paths,...map.structures.filter(r=>r.start&&r.end).map(r=>({points:[r.start,r.end],width:r.width}))];
  const corridors=lines.flatMap(line=>(line.parts??[line.points]).filter(ps=>ps?.length>1)
    .map(ps=>({width:line.width??2,points:ps.map(p=>Array.isArray(p)?p:[p.x,p.y])})));
  const blocked=(x,y,d)=>!inside(map.playBounds,x,y,d)||reserved(x,y,'scatter')||
    plan.worldcraft?.keep?.some(k=>shapeDistance(k.shape,x,y)>=-d)||
    corridors.some(({points,width})=>distanceToLine(points,x,y)<width/2+d+.45)||
    map.fences?.some(f=>distanceToLine(f.points,x,y)<d+1)||
    placed.some(p=>near(p,{x,y})<d+(p.kind==='unit'?1.6:p.radius??.4)+.2);
  const support=(x,y)=>{
    const p=movement.surfaceAt(x,y,Infinity,map.terrain.surfaceId);
    return p&&p.normal.z>.89&&p.material!=='path'&&movement.waterDepth(p)<.015?p:null;
  };
  for(const site of pending){
    if(!goods[site.use]||settled.has(site.id))continue;
    const local=placed.filter(p=>near(p,site)<6),existing=local.filter(p=>goodsSet.has(p.asset));
    const shrine=site.use==='shrine',gate=site.use==='gate',home=site.use==='home';
    const seed=draftSeed(plan.seed??map.terrain.surfaceSeed,site.id);
    const around=(a,r,t=0)=>[rounded(site.x+Math.cos(a)*r-Math.sin(a)*t),rounded(site.y+Math.sin(a)*r+Math.cos(a)*t)];
    const wet=Array.from({length:8},(_,i)=>around(i*Math.PI/4,5)).some(([x,y])=>
      collision.support(x,y,Infinity,f=>f.kind==='water'));
    const open=(x,y,r)=>!blocked(x,y,r)&&(!site.shape||shapeDistance(site.shape,x,y)>r)&&support(x,y);
    const yaw=-(site.rotation??0);
    const sides=Array.from({length:8},(_,i)=>yaw+((i+seed%8)%8)*Math.PI/4);
    // Keep road-facing frontage and wet banks clear. A wall belongs only along an open flank.
    const guarded=gate&&(site.virtual||local.some(p=>p.asset==='palisade'));
    const sidesUsed=map.fences?.filter(f=>distanceToLine(f.points,site.x,site.y)<9)??[];
    const enough=sidesUsed.length||existing.length>=2||local.some(p=>p.asset==='terrace_wall'||p.asset==='palisade'&&!gate);
    if(!enough&&(guarded||home||shrine&&!existing.length)){
      for(const a of sides){
        const r=site.virtual?3.2:3.55;
        const span=guarded?2.1:1.5+seed%9*.09;
        const points=[around(a,r-.38,-span),around(a,r),around(a,r+.12,span)];
        const foot=points.map(([x,y])=>open(x,y,.39));
        if(!foot.every(Boolean)||Math.abs(foot[0].z-foot[2].z)>1.35)continue;
        const rock=shrine||foot.some(p=>p.material==='rock')||Math.abs(foot[0].z-foot[2].z)>.47;
        const other=map.fences?.find(f=>distanceToLine(f.points,site.x,site.y)<17);
        const style=guarded?'stockade':rock||!wet&&(other?other.style==='brush':seed%3===0)?'fieldstone':'brush';
        const row={id:'edge-'+site.id,style,points,curve:!guarded,surfaceId:map.terrain.surfaceId};
        let fit;
        try{fit=fitFence(row,collision);}catch{continue;}
        if(fit.segments.some(({a,b})=>!open(a[0],a[1],.38)||!open(b[0],b[1],.38)))continue;
        (map.fences??=[]).push(row);report.fences.push(row.id);break;
      }
    }
    const pool=goods[site.use].filter(k=>catalog[k]);
    if(pool.length&&!existing.some(e=>pool.includes(e.asset))&&existing.length<2){
      const score=k=>placed.reduce((n,p)=>n+(p.asset===k?Math.max(0,18-near(p,site)):0),0)+
        (draftSeed(seed,k)%100)*.018-(wet&&k==='cargo_basket'?1:home&&k==='firewood-stack'?1.1:0);
      pool.sort((a,b)=>score(a)-score(b));
      function place(choices,id,positions){
        for(const asset of choices){
          const prop=catalog[asset],radius=Math.max(prop.rx/40,prop.ry/27.5);
          for(const [a,x,y] of positions(radius)){
            const foot=open(x,y,radius);
            if(!foot||foot.normal.z<.96)continue;
            const row={id,kind:'doodad',asset,x,y,rotation:rounded(-a),surfaceId:foot.surfaceId};
            try{
              const p=resolveCtePlacement(row,{doodads:catalog,collision,movement,placements:placed});
              placed.push(p);map.entities.push(row);report.props.push(row.id);return {a,radius,asset};
            }catch{/* Try the other side without moving an existing placement. */}
          }
        }
      }
      const distance=site.virtual?1.7:site.use==='well'?1.4:2.65;
      const first=place(pool,'yard-'+site.id,r=>sides.map(a=>[a,...around(a,distance+r)]));
      // Only active, empty loading areas need a second, different piece beside the first.
      const loading=site.use==='landing'&&wet||site.use==='store'&&local.some(p=>uses[p.asset]==='landing');
      if(first&&loading&&!existing.length){
        const {a,radius,asset}=first;
        place(pool.filter(k=>k!==asset&&k.startsWith('cargo_')),'load-'+site.id,r=>[-1,1].map(side=>
          [a+side*.24,...around(a,distance+radius,side*(r+radius+.39))]));
      }
    }
    settled.add(site.id);
  }
  map.authoring={...map.authoring,environmentSites:[...settled]};
  return report;
}
