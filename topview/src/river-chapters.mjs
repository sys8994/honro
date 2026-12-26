// The names two chapters by the water give their places and their field notices.
// What people say, the goal and the guide are in shared/data/narrative-current.json.
const river = {
  2:{
    title:'강 건너 상여길',
    markers:{'marker-0':'서쪽 등성이','marker-1':'상여길','marker-3':'버들다리 너머 상여길','marker-5':'바위문 아래 여울'},
    events:{'procession-seen':'강 건너 상여가 나루 쪽으로 움직인다.','sniper-seen':'까마귀 떼가 여울을 가로질러 서쪽 등성이를 노린다.','right-cliff':'나루 쪽 솔숲에서 짐승 소리가 난다.'}
  },
  5:{
    title:'폭포 틈의 한 발',
    markers:{'marker-3':'건너편 물가','marker-5':'폭포 뒤 동굴','habitat-5-1':'서쪽 솔숲 새 둥지'},
    events:{'lower-beasts-warning':'골짜기 아래에서 개 짖는 소리가 올라온다.','pine-flight-warning':'폭포 위 솔숲에서 날갯짓이 가까워진다.','pine-flight':'까마귀 떼가 폭포를 넘어 내려온다.'}
  }
};
export function installRiverStory(){
  const G=globalThis;
  for(const [id,spec] of Object.entries(river))G.HONRO_CONTENT.stages[id-1].name=spec.title;
  G.HonroStage5Waterfall.guide=G.HonroNarrativeCatalogue.data.stages[5].guide;
}
export function riverLocations(b,space){
  const id=b.honroStage,spec=river[id];
  if(!spec)return;
  for(const m of b.honroMarkers)if(spec.markers[m.id])m.label=spec.markers[m.id];
  for(const ev of b.honroEvents)if(spec.events[ev.id])ev.text=spec.events[ev.id];
  if(id!==5)return;
  // What an arrow has just done is told before what comes next.
  b.honroEvents.sort((x,y)=>(y.id==='bell')-(x.id==='bell'));
  if(space.map.meta.map3||space.map.meta.cteCampaign)return; // The same ritual flag drives the XYZ curtain.
  // Closed, the whole front face has current. Open, a single concave contour
  // runs down both sides and joins upstream, behind the visible target.
  const target=b.units.find(u=>u.id==='cliff-cleat'),center={x:target.x,y:target.y-target.h*.5};
  // The ground projection scales x and y differently. The two axes below
  // project to down-right (crest) and down-left (outflow) at 45 degrees each.
  const aspect=space.map.tileWidth/space.map.tileHeight;
  const host=space.map.relief?.falls.find(f=>f.opening==='waterfallSight');
  const direction=host?Math.atan2(host.lip[1][1]-host.lip[0][1],host.lip[1][0]-host.lip[0][0]):Math.PI/4;
  const alongScale=host?(host.lip[1][0]-host.lip[0][0])/252:1;
  const axis=(along,down)=>({x:Math.cos(direction)*along*alongScale-Math.sin(direction)*down,
    y:(Math.sin(direction)*along*alongScale+Math.cos(direction)*down)*aspect});
  const path=pairs=>pairs.map(([u,v])=>{const p=axis(u,v);return {x:center.x+p.x,y:center.y+p.y};});
  b.tvWaterCourses={
    center,closed:path([[-520,-185],[515,-185],[545,202],[404,290],[113,316],[-273,303],[-541,237]]),
    opened:path([[-520,-185],[515,-185],[545,202],[404,290],[215,302],[185,181],[192,-93],[-184,-93],[-172,158],[-203,300],[-390,282],[-541,237]])
  };
  const points=b.tvWaterCourses[b.honroState.waterfallSight?'opened':'closed'];
  const xs=points.map(p=>p.x),ys=points.map(p=>p.y),flow=axis(0,390);
  const veil=b.terrain.find(q=>q.id==='waterfall-veil')||{};
  Object.assign(veil,{id:'waterfall-veil',mat:'water',x:Math.min(...xs),y:Math.min(...ys),w:Math.max(...xs)-Math.min(...xs),h:Math.max(...ys)-Math.min(...ys),vertices:points,
    honroWaterFluidVertices:points,honroWaterFlowX:flow.x,honroWaterFlowY:flow.y,honroWaterOpen:!!b.honroState.waterfallSight,indestructible:true,broken:false});
  if(!b.terrain.includes(veil))b.terrain.push(veil);
}
// A resumed battle can already contain fired arrows and earned mission flags.
// Keep those in world space. Relocate only tied scenery, an untouched start
// formation, and the traveled section of an escorted road that changed banks.
export function restoreRiverSites(b,space){
  const id=b.honroStage, map=space.map, anchors=b.honroMapAnchors;
  const fixed=b.units.find(u=>u.id==='cliff-cleat'),convoy=b.units.find(u=>u.id==='objective');
  const seal=b.honroQuestTargets?.find(q=>q.id==='cliff-cleat');
  const marker=b.honroMarkers.find(m=>m.id==='receiver-5');
  const held=b.units.find(u=>u.id===b.honroState.ritual?.holderId);
  const raised=held&&!held.dead&&b.honroState.ritual?.active&&marker&&Math.abs(held.x-marker.x)<=125&&Math.abs(held.y-marker.y)<=80;
  const holderOffset=raised&&{x:held.x-marker.x,y:held.y-marker.y};
  const setFoot=(u,p)=>{Object.assign(u,{x:p.x,y:p.y+u.h*.5});delete u.tvPath;delete u.tvEscortGoal;delete u.tvEscortPath;};
  if(id===2){
    b.honroEscortGoalX=space.point('exit').x;
    const oldStart=anchors.procession,newStart=space.point('procession');
    for(const u of b.units){
      delete u.tvEscortGoal;delete u.tvEscortPath;
      if(u.dead||!map.placements[u.id]||u.x!==u.spawnX||u.y!==u.spawnY)continue;
      const at=space.point(map.placements[u.id]), grouped=map.placements[u.id]==='procession';
      const pos=grouped?{x:newStart.x+u.x-oldStart.x,y:newStart.y+u.y-u.h*.5-oldStart.y}:at;
      const p=space.free(pos,u.r,!!globalThis.HonroWorld.archetypes[u.honroType]?.flying);
      if(p){setFoot(u,p);u.spawnX=u.x;u.spawnY=u.y;}
    }
    if(convoy?.tvConvoyStep>0&&!convoy.dead){
      const leg=Math.min(convoy.tvConvoyStep,map.convoy.length-1);
      const a=map.convoy[leg-1],z=map.convoy[leg],k=Math.max(0,Math.min(1,(convoy.x-a.x)/(z.x-a.x||1)));
      const p=space.free({x:a.x+(z.x-a.x)*k,y:a.y+(z.y-a.y)*k},convoy.r);
      if(p)setFoot(convoy,p);
    }
  }
  for(const [name,p] of Object.entries(anchors))if(map.anchors[name])Object.assign(p,space.point(name));
  const sites=id===2?{'marker-0':'archerPerch','marker-1':'procession','marker-2':'leftBasin','marker-3':'rightBasin','marker-5':'rightShelf'}:{'marker-3':'upperShot','marker-5':'cleat'};
  for(const m of b.honroMarkers){const name=map.placements[m.id]||sites[m.id];if(name)Object.assign(m,space.point(name));}
  if(id===5&&fixed){
    setFoot(fixed,space.point('cleat'));fixed.spawnX=fixed.x;fixed.spawnY=fixed.y;
    if(seal)Object.assign(seal,{x:fixed.x-seal.w/2,y:fixed.y-seal.h});
    if(raised)Object.assign(held,{x:marker.x+holderOffset.x,y:marker.y+holderOffset.y});
  }
  riverLocations(b,space);
}
