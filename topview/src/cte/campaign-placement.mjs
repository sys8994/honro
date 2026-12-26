import {authored as registry} from './campaign-pilot.mjs';
import {checkBehaviors} from '../monster-behavior.mjs';
import {readRefuge} from './refuge.mjs';
import {readBeats} from './beat.mjs';
import {cteRuntimeMap} from './map.mjs';
import {buildWorldCollision} from '../world3d-collision.mjs';
import {stances} from '../resting-stance.mjs';

const escortEvents=['road-pressure','sniper-seen','right-cliff','last-flight'];
const pointIn=([x,y],[left,top,right,bottom])=>x>=left&&x<=right&&y>=top&&y<=bottom;
const pointPair=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite);
const EPS=1e-6;
// Non-monster socket kinds; every other site kind is a monster and needs a level.
const SITE_MARKERS=new Set(['npc','ally','target','site','boss']);

/** Bind native campaign slots to one compiled CTE field. The returned map
 * uses the compatibility engine's unprojected coordinates, retaining the
 * resolved XYZ contact for callers that distinguish overlapping surfaces. */
export function cteCampaignMap(packet,manifest,index) {
  const map=cteRuntimeMap(packet),{stage}=map.meta;
  const bad=(id,message)=>{throw Error(`CTE ${stage}장 ${id} · ${message}`);};
  if(manifest?.schemaVersion!==1||manifest.stage!==stage||manifest.mapId!==packet.cte.mapId||!registry.has(stage))
    bad('manifest','캠페인 배치 판본과 전장 ID가 다릅니다.');
  if(!manifest.anchors||!manifest.placements||!manifest.actorSites||!manifest.spawnSites||
    (stage===2&&!Array.isArray(manifest.convoy)))bad('manifest','배치 소켓과 호송 경유점을 확인하세요.');

  checkBehaviors(manifest,bad);
  const {origin:[ox,oy],cellMeters:m}=packet.cte.grid,play=packet.cte.playBounds;
  const collision=index??buildWorldCollision(packet,0,{prepareSweeps:false});
  const anchors=Object.create(null);
  const authored=(binding,id,seen)=>{
    if(typeof binding==='string')return anchor(binding,seen);
    const {xy,surfaceId,heightRange}=Array.isArray(binding)?{xy:binding}:binding??{};
    if(!pointPair(xy)||!pointIn(xy,play))bad(id,'플레이 영역 내 월드 XY를 지정하세요.');
    const [x,y]=xy;
    const at=collision.support(x,y,Infinity,face=>face.landable&&(!surfaceId||face.surfaceId===surfaceId));
    if(!at?.landable)bad(id,'실제 CTE의 유효한 지지면이 없습니다.');
    if(heightRange&&(!pointPair(heightRange)||at.z<heightRange[0]-EPS||at.z>heightRange[1]+EPS))
      bad(id,`지지면 높이 ${at.z.toFixed(2)} m가 배치 허용 범위를 벗어났습니다.`);
    return {x:(x-ox)/m,y:(y-oy)/m,z:at.z,surfaceId:at.surfaceId};
  };
  function anchor(id,seen=new Set()){
    if(Object.hasOwn(anchors,id))return anchors[id];
    if(!Object.hasOwn(manifest.anchors,id)||seen.has(id))bad(id,'누락되거나 순환하는 배치 소켓입니다.');
    return anchors[id]=authored(manifest.anchors[id],id,new Set([...seen,id]));
  }
  for(const id of Object.keys(manifest.anchors))anchor(id);
  const required=stage===1?['start','exit','cart','more','witness','ridge','cart-wave','crosswind']:
    stage===2?['start','archerPerch','procession','exit','overwatchMiddle','overwatchFerry',
      'safeDescentUpper','safeDescentLower','firstWing','eastWing','leftBasin','rightBasin','rightShelf',...escortEvents]:['start','exit'];
  for(const id of required)anchor(id);
  if(!manifest.placements['p-archer'])bad('p-archer','설오 출발 소켓이 없습니다.');
  for(const id of Object.values(manifest.placements))anchor(id);
  const readSites=rows=>Object.fromEntries(Object.entries(rows).map(([id,{site,look,kind,role,elite,level,name,scale,body,altitudeAt,airOffset=1.8,stance}])=>{
    if(typeof role!=='string'||!role||kind!==undefined&&typeof kind!=='string')
      bad(id,'기존 배우의 종류와 그룹 ID를 지정하세요.');
    // MONSTER-CORE: every monster site authors its own level (elite = one level higher).
    const monster=kind!==undefined&&!SITE_MARKERS.has(kind);
    if(monster&&!(Number.isInteger(level)&&level>=1&&level<=30))bad(id,'몬스터 배치에 정수 레벨(1~30)을 지정하세요.');
    // A named beast may be larger than its kind: body, mass and hit shapes grow with the model.
    if(name!==undefined&&(typeof name!=='string'||!name.trim()))bad(id,'이름을 확인하세요.');
    if(scale!==undefined&&!(monster&&Number.isFinite(scale)&&scale>=.7&&scale<=1.6))bad(id,'몬스터 배율(0.7~1.6)을 확인하세요.');
    if(stance!==undefined&&(monster||!stances.has(stance)))bad(id,`사람의 자세를 ${[...stances].join(', ')} 가운데서 지정하세요.`);
    if(altitudeAt&&(!Number.isFinite(airOffset)||airOffset<.5||airOffset>8))bad(id,'비행 높이 오프셋을 확인하세요.');
    const at=authored(site,id);
    // What it has its mind on when the battle opens: the body starts out facing that.
    // A third number is a height: the head stays up on that point until it wakes.
    let heading,gaze;
    if(look!==undefined){
      const spot=Array.isArray(look)&&look.length===3&&Number.isFinite(look[2])?look.slice(0,2):look;
      if(spot!==look)gaze={x:look[0],y:look[1],z:look[2]};
      const dx=pointPair(spot)?(spot[0]-ox)/m-at.x:NaN,dy=pointPair(spot)?(spot[1]-oy)/m-at.y:NaN,away=Math.hypot(dx,dy);
      if(!(away*m>=.3))bad(id,'바라보는 곳을 자리에서 떨어진 월드 XY로 지정하세요.');
      heading={x:dx/away,y:dy/away};
    }
    return [id,{...at,kind,role,...(heading?{heading}:null),...(gaze?{gaze}:null),...(elite?{elite}:null),...(monster?{level}:null),...(name?{name}:null),...(scale?{scale}:null),...(body?{body}:null),...(stance?{stance}:null),...(altitudeAt?{airZ:anchor(altitudeAt).z+airOffset}:null)}];
  }));
  const legacy=({x,y,z,surfaceId})=>({x:x*map.cell,y:y*map.cell,z,surfaceId});
  const convoy=(manifest.convoy??[]).map((site,index)=>legacy(authored(site,`convoy/${index}`)));
  const campaign={unitsPerMeter:map.cell/m,origin:[ox,oy]};
  const crossings=Object.fromEntries(packet.cte.links.filter(link=>link.kind==='bridge')
    .map(({id,start,end})=>[id,[start,end].map(([x,y])=>legacy({x:(x-ox)/m,y:(y-oy)/m}))]));
  const crossingMarkers=Object.fromEntries(Object.entries(manifest.crossingMarkers??{}).map(([id,{bridge,reverse}])=>{
    if(!crossings[bridge]||typeof reverse!=='boolean')bad(id,'이동 표식에 실제 다리와 건너는 방향을 지정하세요.');
    return [id,reverse?crossings[bridge].toReversed():crossings[bridge]];
  }));
  const waveSites=Object.fromEntries(Object.entries(manifest.waveSites??{}).map(([id,sites])=>[id,sites.map((site,index)=>{
    const {x,y}=authored(site,`waveSites/${id}/${index}`);return [x,y];
  })]));
  if(stage===2){
    const last=convoy.at(-1),start=convoy[0],home=legacy(anchor('procession')),exit=legacy(anchor('exit'));
    const at=(a,b)=>a&&Math.hypot(a.x-b.x,a.y-b.y)<.01&&a.surfaceId===b.surfaceId;
    if(!at(start,home)||!at(last,exit))bad('convoy','호송로는 상여 시작점에서 출구까지 이어져야 합니다.');
    let previous=0;
    for(const id of escortEvents){
      const index=convoy.findIndex(p=>at(p,legacy(anchor(id))));
      if(index<=previous)bad(id,'호송 사건의 경유점과 순서를 확인하세요.');
      previous=index;
    }
    const box=manifest.flightRegion;
    if(!Array.isArray(box)||box.length!==4||!box.every(Number.isFinite)||
      !pointIn(box.slice(0,2),play)||!pointIn(box.slice(2),play)||box[2]<=box[0]||box[3]<=box[1])
      bad('flightRegion','플레이 영역 안의 실제 비행 구역을 지정하세요.');
    const [left,top,right,bottom]=box.map((n,i)=>(n-(i%2?oy:ox))/m*map.cell);
    campaign.flightRegion={left,top,right,bottom};
  }
  const triggerRadii=manifest.triggerRadii??{};
  for(const [id,round] of Object.entries(manifest.eventRounds??{})){
    if(stage===2&&!escortEvents.includes(id)||!Number.isInteger(round)||round<1||round>30)
      bad(id,'증원 턴은 1~30의 정수로 지정하세요.');
  }
  for(const [id,radius] of Object.entries(triggerRadii)){
    anchor(id);
    if(!Number.isFinite(radius)||radius<=0||radius>8)bad(id,'이벤트 반경을 미터로 지정하세요.');
  }
  const refuge=readRefuge(manifest,{anchor,bad}),beats=readBeats(manifest,{anchor,bad});
  // A place the party has to see before it can know the rest of its errand:
  // the event told there, and what to call the way to it. Whoever comes in by
  // another way (`also`) has seen it just the same.
  const approach=manifest.approach;
  if(approach){
    for(const id of [approach.anchor,...(approach.also??[])])anchor(id);
    if(!/^[a-z][a-z0-9-]*$/.test(approach.event??'')||!approach.name||!approach.note||!(approach.radius>0&&approach.radius<=12))
      bad('approach','먼저 다가갈 사건 ID, 이름, 안내와 12 m 이하의 반경을 지정하세요.');
  }
  // Who holds a captive: only their own keepers have to be drawn off before
  // anybody can untie him. Any kind of foe may keep watch.
  const guards=manifest.guards;
  for(const [id,rows] of Object.entries(guards??{}))
    if(!manifest.actorSites[id]||!Array.isArray(rows)||rows.some(v=>!manifest.actorSites[v]?.level))bad(id,'붙잡힌 사람과 곁을 지키는 몬스터 배치를 지정하세요.');
  // What is said on the way when something has happened: event id -> its condition.
  const voices=manifest.voices;
  // `near`: [anchor, metres] rows, any of which a hero has to come to.
  for(const [id,when] of Object.entries(voices??{})){
    if(!/^[a-z][a-z0-9-]*$/.test(id)||!when||typeof when!=='object'||!Object.keys(when).length)bad(id,'말이 나올 사건 ID와 조건을 지정하세요.');
    for(const [at,metres] of when.near??[]){anchor(at);if(!(metres>0&&metres<=30))bad(id,'말이 나올 자리와 30 m 이하의 반경을 지정하세요.');}
  }
  const questDestination=manifest.questDestination;
  if(questDestination)anchor(questDestination.id);
  return {...map,behaviors:manifest.behaviors,vanish:manifest.vanish,questDestination,meta:{...map.meta,cteCampaign:true},anchors,placements:{...manifest.placements},
    actorSites:readSites(manifest.actorSites),spawnSites:readSites(manifest.spawnSites),convoy,waveSites,crossingMarkers,...(refuge&&{refuge}),...(approach&&{approach}),...(guards&&{guards}),...(voices&&{voices}),...(beats&&{beats}),
    campaignPlacement:{...campaign,triggerRadii,eventRounds:manifest.eventRounds??{}}};
}
