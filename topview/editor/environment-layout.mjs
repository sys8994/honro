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

export function styleCrossings(map,plan={},catalog={}){
  const seen=[],alternatives=[];
  const rows=map.structures.filter(r=>r.kind==='bridge');
  for(const row of rows){
    const x=(row.start[0]+row.end[0])/2,y=(row.start[1]+row.end[1])/2;
    if(!row.style){
      const span=Math.hypot(row.end[0]-row.start[0],row.end[1]-row.start[1]);
      const sacred=map.entities.some(e=>uses[e.asset]==='shrine'&&near(e,{x,y})<18);
      const wet=map.water.some(w=>w.cells?.some(([i,j])=>Math.hypot(map.grid.origin[0]+(i+.5)*map.grid.cellMeters-x,
        map.grid.origin[1]+(j+.5)*map.grid.cellMeters-y)<span/2));
      const score={timber:2,seop:(wet?2.3:-Infinity)+(row.width<2.5?1:0)-(row.width>3?3:0),
        granite:(sacred?2:0)+(span>17?1.5:0)+(row.width>=3?1.4:0)};
      const fit={...score};
      for(const peer of seen)if(near(peer,{x,y})<65&&Object.hasOwn(score,peer.style))score[peer.style]-=2.5;
      row.style=Object.keys(score).sort((a,b)=>score[b]-score[a])[0];
      const strength=rounded(Math.min(1,Math.max(.08,(row.width-2)*.71+draftSeed(plan.seed,row.id)%19/100)));
      if(row.style==='timber')row.strength=strength;
      if(!row.protected&&row.width>=1.2&&!plan.protectedAreas?.some(a=>shapeDistance(a.shape,x,y)>=-span/2)){
        for(const style of Object.keys(fit)){
          if(style===row.style||fit[style]<1.35||style==='seop'&&row.width>2.8||
            style==='granite'&&row.width<2.3||style==='timber'&&(span>26||row.width>4.6))continue;
          alternatives.push({row,style,strength,loss:fit[row.style]-fit[style]});
        }
      }
    }
    seen.push({x,y,style:row.style});
  }
  if(rows.length<2||new Set(rows.map(r=>r.style)).size>1)return;
  // Only one change, with the existing CTE joins, full width and both approaches intact.
  for(const {row,style,strength} of alternatives.sort((a,b)=>a.loss-b.loss)){
    const other={...row,style};
    if(style==='timber')other.strength=strength;else delete other.strength;
    try{
      const packet=buildCtePacket({...map,structures:map.structures.map(r=>r===row?other:r)},catalog,{draft:true});
      if(packet.diagnostics.length)continue;
      const m=packet.editorMovement,l=packet.cte.links.find(l=>l.id===row.id);
      const ends=[row.start,row.end].map(([x,y],i)=>m.surfaceAt(x+l.dir[0]*(i?.33:-.33),y+l.dir[1]*(i?.33:-.33)));
      if(!ends.every(Boolean)||!m.walk(ends[0],ends[1],.25).complete||!m.walk(ends[1],ends[0],.25).complete)continue;
      delete row.strength;Object.assign(row,other);
      return row.id+' · 양방향 접합 확인 후 '+style;
    }catch{/* Keep the original if the alternative does not compile. */}
  }
  return alternatives.length?'대안의 접합·보행 미충족':'명시 지정 또는 폭·길이·용도·보호 조건 유지';
}

function placeHints(map,plan,anchors){
  const sites=map.entities.flatMap(row=>uses[row.asset]?[{...row,use:uses[row.asset]}]:[]);
  const locations=map.locations.filter(row=>!row.id.startsWith('draft-anchor-')).map(row=>{
    const hint=plan.locations?.find(l=>l.id===row.id);
    return {...row,purpose:hint?.purpose??hint?.use??row.purpose};
  });
  for(const row of [...(plan.anchors??[]),...(plan.regions??[]),...(plan.worldcraft?.pads??[]),...locations]){
    // A viewpoint named for the place below it is not another landing.
    if(!row.purpose&&!row.use&&/전망|조망|overlook|viewpoint/i.test(row.name))continue;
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

export function environmentSiteStatus(map,sites=placeHints(map,map.authoring?.draft?.plan??{},map.authoring?.draft?.anchors)){
  const {environmentSites=[],environmentResults={}}=map.authoring??{};
  const records=new Set([...map.entities,...map.fences??[]].map(r=>r.id));
  return sites.filter(s=>inside(map.playBounds,s.x,s.y,1)).map(({id})=>{
    let state=environmentResults[id]??(environmentSites.includes(id)?'legacy':'pending');
    if(state==='placed'&&!['yard-','edge-','load-'].some(prefix=>records.has(prefix+id)))state='empty';
    return {id,state};
  });
}


export const fixtureAssets=new Set(['pine-torch','stone_lantern','tavern-eave-lantern','cave-oil-lamp','cave-candle','cave-work-lamp']);
const nightSite=s=>['home','store','well','gate','landing'].includes(s.use);
export const nightHours=entry=>entry?.clock!==false&&[entry?.start,entry?.end].some(t=>t&&(t>='18:30'||t<'06:00'));
const nightPlan=(map,plan)=>/night|evening|sunset|dusk|야간|밤|황혼/i.test(plan.look??map.environment?.look??'');

export function eaveLantern(parent,id,side=-1){
  const shed=parent.asset==='shed',x=side*(shed?1.82:1.21),y=1.67;
  const c=Math.cos(parent.rotation??0),s=Math.sin(parent.rotation??0),k=parent.scale??1;
  return {id,kind:'doodad',asset:'tavern-eave-lantern',surfaceId:parent.surfaceId,
    x:rounded(parent.x+k*(x*c+y*s)),y:rounded(parent.y+k*(y*c-x*s)),rotation:0,scale:.95,
    mount:{parent:parent.id,point:[x,shed?2.36:2.25,y],pivot:[0,.356,0]}};
}

export function lightingStatus(map,plan=map.authoring?.draft?.plan??{},sites=placeHints(map,plan,map.authoring?.draft?.anchors)){
  const lights=map.entities.filter(e=>fixtureAssets.has(e.asset));
  const {environmentResults:results={},environmentLightSources:sources={}}=map.authoring??{};
  return sites.filter(s=>nightSite(s)&&inside(map.playBounds,s.x,s.y,1)).map(site=>{
    const id=site.id,key='light-'+id,result=results[key];
    if(result==='empty'||results[id]==='empty')return {id,state:'empty'};
    const owned=lights.find(l=>l.id===key);
    if(result==='placed'&&!owned)return {id,state:'empty'};
    const shared=lights.find(l=>l.id===sources[id]);
    const current=shared&&near(shared,site)<8?shared:lights.find(l=>near(l,site)<8);
    if(current)return {id,state:'lit',source:current.id};
    // Never move or duplicate the author's own fixture. A missing shared light
    // might be a deletion, even when the old receipt predates source IDs.
    if(owned)return {id,state:'review:moved'};
    if(result==='satisfied'&&!shared)return {id,state:sources[id]?'review:deleted':'review:legacy'};
    return {id,state:result?.startsWith('failed:')?result:'pending'};
  });
}

export function furnishEnvironment(map,catalog,{plan=map.authoring?.draft?.plan??{},anchors,paths=[],reserved=()=>false,
  sites=placeHints(map,plan,anchors),packet,bridges=false,night=nightPlan(map,plan)}={}){
  const report={lights:[],review:[],props:[],fences:[],bridges:[],failed:[],satisfied:[]};
  if(bridges)report.bridgeDecision=styleCrossings(map,plan,catalog);
  report.bridges=map.structures.filter(r=>r.kind==='bridge').map(({id,style})=>({id,style}));
  const settled=new Set(map.authoring?.environmentSites??[]);
  const results={...map.authoring?.environmentResults};
  const sources={...map.authoring?.environmentLightSources},relight=new Set();
  if(night)for(const {id,state,source} of lightingStatus(map,plan,sites)){
    const result=results['light-'+id];
    if(state.startsWith('review:'))report.review.push({id:'light-'+id,reason:state.slice(7)});
    else if(state==='lit'&&result==='satisfied')sources[id]=source;
    else if(state!=='empty'&&result!=='placed'){
      const legacy=settled.has(id)&&!result&&!results[id];
      if(!legacy)relight.add(id);
    }
  }
  // Completed yards only revisit the lamp, never their furnishings or paths.
  const pending=sites.filter(s=>results[s.id]!=='empty'&&inside(map.playBounds,s.x,s.y,1)&&
    (!settled.has(s.id)||relight.has(s.id)));
  if(!pending.length||!Object.keys(catalog).length){
    if(Object.keys(sources).length)map.authoring.environmentLightSources=sources;
    return report;
  }
  packet??=buildCtePacket(map,catalog,{draft:true});
  const {editorCollision:collision,editorSupportMovement:movement}=packet;
  const placed=packet.placements.slice();
  const lines=[...paths,...map.structures.filter(r=>r.start&&r.end).map(r=>({points:[r.start,r.end],width:r.width}))];
  const corridors=lines.flatMap(line=>(line.parts??[line.points]).filter(ps=>ps?.length>1)
    .map(ps=>({width:line.width??2,points:ps.map(p=>Array.isArray(p)?p:[p.x,p.y])})));
  const blocked=(x,y,d,except)=>!inside(map.playBounds,x,y,d)||reserved(x,y,'scatter')||
    plan.worldcraft?.keep?.some(k=>shapeDistance(k.shape,x,y)>=-d)||
    corridors.some(({points,width})=>distanceToLine(points,x,y)<width/2+d+.45)||
    map.fences?.some(f=>distanceToLine(f.points,x,y)<d+1)||
    placed.some(p=>p.id!==except&&near(p,{x,y})<d+(p.kind==='unit'?1.6:p.radius??.4)+.2);
  const support=(x,y)=>{
    const p=movement.surfaceAt(x,y,Infinity,map.terrain.surfaceId);
    return p&&p.normal.z>.89&&p.material!=='path'&&movement.waterDepth(p)<.015?p:null;
  };
  for(const site of pending){
    if(!goods[site.use])continue;
    const before=report.props.length+report.fences.length;
    let reason='space';
    const local=placed.filter(p=>near(p,site)<6),existing=local.filter(p=>goodsSet.has(p.asset));
    const shrine=site.use==='shrine',gate=site.use==='gate',home=site.use==='home';
    const seed=draftSeed(plan.seed??map.terrain.surfaceSeed,site.id);
    const around=(a,r,t=0)=>[rounded(site.x+Math.cos(a)*r-Math.sin(a)*t),rounded(site.y+Math.sin(a)*r+Math.cos(a)*t)];
    const wet=Array.from({length:8},(_,i)=>around(i*Math.PI/4,5)).some(([x,y])=>
      collision.support(x,y,Infinity,f=>f.kind==='water'));
    const open=(x,y,r)=>{
      if(blocked(x,y,r)||site.shape&&shapeDistance(site.shape,x,y)<=r)return;
      const p=support(x,y);
      if(!p)reason='support';
      return p;
    };
    const yaw=-(site.rotation??0);
    const sides=Array.from({length:8},(_,i)=>yaw+((i+seed%8)%8)*Math.PI/4);
    // Keep road-facing frontage and wet banks clear. A wall belongs only along an open flank.
    const lampKey='light-'+site.id;
    if(relight.has(site.id)){
      const shared=placed.find(p=>fixtureAssets.has(p.asset)&&near(p,site)<8);
      if(shared){
        results[lampKey]='satisfied';
        sources[site.id]=shared.id;
      }else{
        delete sources[site.id];
        const eave=['hut','shed'].includes(site.asset)&&catalog['tavern-eave-lantern'];
        let chosen;
        if(eave){
          for(const side of [-1,1]){
            const row=eaveLantern(site,lampKey,side);
            if(blocked(row.x,row.y,.16,site.id))continue;
            chosen=row;break;
          }
        }
        if(!chosen){
          const entry=['gate','landing','well'].includes(site.use);
          const styles=entry?['pine-torch','stone_lantern']:['stone_lantern','cave-oil-lamp'];
          outer:for(const asset of styles){
            if(!catalog[asset])continue;
            for(const a of sides){
              const [x,y]=around(a,site.virtual?2.65:site.use==='well'?1.87:3.42);
              const foot=open(x,y,.39);
              if(!foot||foot.normal.z<.965)continue;
              const row={id:lampKey,kind:'doodad',asset,x,y,rotation:rounded(-a),surfaceId:foot.surfaceId};
              try{
                resolveCtePlacement(row,{doodads:catalog,collision,movement,placements:placed});
                chosen=row;break outer;
              }catch{reason='collision';}
            }
          }
        }
        if(chosen){
          map.entities.push(chosen);placed.push({...chosen,radius:.36});
          report.lights.push(chosen.id);results[lampKey]='placed';
        }else{
          results[lampKey]='failed:'+reason;
          report.failed.push({id:lampKey,reason});
        }
      }
    }
    if(settled.has(site.id))continue;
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
        // Stone round a yard keeps wind and eyes out; before a shrine it only marks where to stop.
        const style=guarded?'stockade':rock||!wet&&(other?other.style==='brush':seed%3===0)?home?'drystone':'fieldstone':'brush';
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
            }catch{reason='collision';}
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
    if(before!==report.props.length+report.fences.length)results[site.id]='placed';
    else if(existing.some(e=>pool.includes(e.asset))||existing.length>=2){
      results[site.id]='satisfied';report.satisfied.push(site.id);
    }else{
      results[site.id]='failed:'+(pool.length?reason:'catalog');
      report.failed.push({id:site.id,reason:results[site.id].slice(7)});
      continue;
    }
    settled.add(site.id);
  }
  map.authoring={...map.authoring,environmentSites:[...settled],environmentResults:results};
  if(Object.keys(sources).length)map.authoring.environmentLightSources=sources;
  else delete map.authoring.environmentLightSources;
  return report;
}
