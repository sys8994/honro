// Keep the original row metadata for staging, the journal and saved dialogue cursors.
const river = {
  2:{
    title:'강 건너 상여길',
    markers:{'marker-0':'북안의 사격터','marker-1':'남안 상여길','marker-3':'버들다리 너머 운구로','marker-5':'동쪽 여울 둥지'},
    events:{'procession-seen':'남안의 상여가 나루 쪽으로 움직인다.','sniper-seen':'까마귀 떼가 여울을 가로질러 북안의 설오를 노린다.','right-cliff':'동쪽 여울의 새들이 날개를 펴고 강으로 나선다.'}
  },
  5:{
    title:'폭포 틈의 한 발',
    goal:'담허로 물길을 가른 뒤 맞은편 물가에서 동굴의 주박목 파괴',
    guide:'담허가 서쪽 물길진을 붙들면 낙수가 두 갈래로 벌어집니다. 설오를 맞은편 사격터로 보내 낙수 뒤 동굴을 겨누세요. 물에 닿은 화살은 하류로 휩쓸리고, 담허가 진을 떠나면 장막이 닫힙니다. 주박목 파괴 뒤 두 적 턴을 견디세요.',
    story:{
      3:'서쪽 물굽이에 물길진이 남아 있군. 내가 여기서 낙수를 둘로 갈라 놓겠네.',
      4:'발을 떼면 물이 다시 합쳐질 걸세. 양쪽 물기둥 사이로 드러나는 주박목을 쏘게. 그 옆에 걸린 실은 건드리지 말고!',
      5:'그럼 저는 맞은편 물가로 돌겠습니다. 거기서 낙수 쪽을 보면 동굴 안까지 곧게 들어가겠어요.'},
    markers:{'marker-3':'맞은편 물굽이 사격터','marker-5':'두 낙수 사이의 동굴','habitat-5-1':'서쪽 솔숲 새 둥지'},
    events:{'pine-flight-warning':'서쪽 솔숲에서 날갯짓이 가까워진다.','pine-flight':'솔숲의 까마귀가 물가로 날아든다.'}
  }
};
function revise(content,id){
  if(!content)return;
  const spec=river[id];
  if(spec.goal)content.goal=spec.goal;
  if(spec.guide)content.guide=spec.guide;
  for(const key of ['story','outro'])for(const [index,line] of Object.entries(spec[key]||{})){
    if(content[key]?.[index])content[key][index][1]=line;
  }
  if(id===5&&content.storySummary)content.storySummary=content.storySummary.replace('낙수를 비튼','낙수를 둘로 가른');
}
export function installRiverStory(){
  const G=globalThis;
  for(const [key,spec] of Object.entries(river)){
    const id=Number(key);
    revise(G.HonroNarrativeCatalogue.data.stages[id],id);
    const stage=G.HONRO_CONTENT.stages[id-1];stage.name=spec.title;revise(stage,id);
  }
  const catalogue=G.HonroNarrativeCatalogue.data;
  const eventLines={
    '2.events.sniper-seen':['까마귀가 물 위를 돌아 이쪽 강둑으로 옵니다!','상여 앞은 우리가 버틸 만하네. 자네 자리부터 지키게!'],
    '2.events.right-cliff':['동쪽 여울에서도 날갯짓이 들리네! 나루에 닿을 때까지 저쪽을 맡아 주게!'],
    '5.lower-beasts.intactHolding':['물길진으로 산개가 달려옵니다! 제가 놈들을 쏠 테니 물살만 붙들어 주십시오!'],
    '5.lower-beasts.intactNotHolding':['물가 길로 산개가 달려옵니다! 진에 닿기 전에 막겠습니다!'],
    '5.lower-beasts.broken':['주박목은 끊었습니다! 이제 물굽이를 돌아오는 산개만 막겠습니다!']
  };
  for(const [key,lines] of Object.entries(eventLines))for(const [i,line] of lines.entries()){
    const row=catalogue.scenes[key][i];row[1]=line;
  }
  G.HonroStage5Waterfall.guide=river[5].guide;
}
export function riverLocations(b,space){
  const id=b.honroStage,spec=river[id];
  if(!spec)return;
  revise(b.honroNarrativeContent,id);
  if(b.honroMap?.stage2LayeredRoad)b.honroMap.stage2LayeredRoad.guide=spec.guide;
  for(const m of b.honroMarkers)if(spec.markers[m.id])m.label=spec.markers[m.id];
  for(const ev of b.honroEvents)if(spec.events[ev.id])ev.text=spec.events[ev.id];
  if(id!==5)return;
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
