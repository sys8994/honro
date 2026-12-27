import {assignment} from './monster-behavior.mjs';
import {riverLocations} from './river-chapters.mjs';
import {center} from './terrain.mjs';
import {placeLamps} from './rebirth/m1/pass-rules.mjs';
import {projectJourney} from './genesis/journey-field.mjs';
import {addRefugees} from './cte/refuge.mjs';

const G=globalThis;

const near=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const clone=p=>({x:p.x,y:p.y});
const limits=(n,a,b)=>Math.max(a,Math.min(b,n));

// The old side-view act 4 ran its own tide, doors and proofs off these marks; a chapter of the journey has its own.
function dropSideView(b){if(b.honroStage>=31&&b.honroStage<=40)for(const key of Object.keys(b))if(/^honroAct4/.test(key))delete b[key];}

// The opposite roost and the low funeral road now share a planar gorge. Both
// the actual flying bodies and the announced reinforcements use these bounds.
export function configureAirspace(b,space){
  // A region drawn for the old side-on stage means nothing on this ground.
  if(b.honroMap?.flightRegion&&b.honroStage!==2){b.honroMap={...b.honroMap};delete b.honroMap.flightRegion;}
  if(b.honroStage!==2)return;
  if(space.map.campaignPlacement?.flightRegion){
    (b.honroMap??={}).flightRegion={...space.map.campaignPlacement.flightRegion};
    return;
  }
}
export function placeBierEntries(b,space){
  if(!b.honroStage8BierSpec||!space.map.waveSites)return;
  function locate(entry){
    const pair=space.map.waveSites[entry.side];if(!pair)return;
    [entry,...(entry.alternates||[])].forEach((option,index)=>{
      const [cx,cy]=pair[Math.min(index,pair.length-1)];
      const x=cx*space.cell,y=cy*space.cell;
      Object.assign(option,{x,y,spacing:180});
      for(const [i,m] of (option.members||[]).entries()){
        const def=globalThis.HonroWorld.archetypes[m.kind];
        const foot=space.free({x:x+[-134,134,0][i],y:y+[30,18,-156][i]},def.r,!!def.flying);
        if(!foot)throw Error('상여 증원 발점 '+m.role);
        Object.assign(m,{x:foot.x,y:foot.y+def.h/2});
      }
    });
    for(const alternate of entry.variants||[])locate(alternate);
  }
  for(const entry of Object.values(b.honroStage8BierSpec.entries))locate(entry);
}
// An authored beast may carry its own name and size (산군 사슴). Everything
// that reads the actor scale follows: model, hit shapes, pick box, body, mass.
export const siteBody=({name,scale,body})=>({...(name?{name}:null),...(scale?{tvCteActorScale:scale}:null),...(body?{folk:body}:null)});
export function prepareMap3(b,space,stage){
  const {actorSites,spawnSites}=space.map;
  // Materialize the native middle defense wave before binding its Tiled slots.
  if(b.honroStage===4)G.HonroEncounters.configure(b);
  const original=new Map(b.units.map(unit=>[unit.id,unit]));
  const boss=unit=>unit.honroMidboss||unit.honroFinalBoss||unit.id==='boss';
  b.units=b.units.filter(unit=>unit.side!==1||unit.honroObjectiveTarget||boss(unit));
  const enemyIds=new Set(b.units.map(unit=>unit.id));
  const wards=space.map.guards;
  if(wards)for(const marker of b.honroMarkers)if(marker.rescueGuards)marker.rescueGuards=[...(wards[marker.target]??[])];
  if(b.honroStage===7&&!wards){
    const assigned=new Set();
    for(const marker of b.honroMarkers.filter(m=>m.rescueGuards?.length)){
      const person=actorSites[marker.target];
      if(!person)continue;
      const guards=Object.entries(actorSites).filter(([id,site])=>!enemyIds.has(id)&&!assigned.has(id)&&site.kind==='hound')
        .sort(([,a],[,z])=>near(a,person)-near(z,person)).slice(0,marker.rescueGuards.length);
      marker.rescueGuards=guards.map(([id])=>id);
      for(const id of marker.rescueGuards)assigned.add(id);
    }
  }
  for(const [id,site] of Object.entries(actorSites)){
    if(!G.HonroWorld.archetypes[site.kind]||enemyIds.has(id))continue;
    const prior=original.get(id);
    const group=Number(site.role.slice(1));
    const keep=site.kind===(prior?.honroVariant||prior?.honroType)&&!!prior.elite===!!site.elite&&prior.level===site.level;
    const u=keep?prior:G.HonroWorld.createEnemy(b,{kind:site.kind,level:site.level,x:site.x*space.cell,y:site.y*space.cell,elite:!!site.elite,absolute:true});
    Object.assign(u,{id,group,honroCluster:'map3-'+site.role,honroContributionId:id,...siteBody(site)});
    b.units.push(u);
  }
  G.HonroMonsterRoster?.prepareField?.(b);
  if(space.map.refuge){
    addRefugees(b,space.map,G.HonroWorld.ally);
    b.honroMarkers=b.honroMarkers.filter(m=>m.type!=='hauntHabitat');
    // What is said when fear stops them, when the first have sat down, and once everybody is out.
    for(const [id,after] of [['refuge-held','refuge-halt'],['refuge-first','refuge-safe'],['refuge-last','refuge-out']])b.honroEvents.push({id,when:{after},action:null,text:'',lines:[],once:true});
  }
  if(space.map.approach)b.honroEvents.push({id:space.map.approach.event,when:{},action:null,text:'',lines:[],once:true});
  for(const [id,when] of Object.entries(space.map.voices??{}))b.honroEvents.push({id,when:structuredClone(when),action:null,text:'',lines:[],once:true});
  if(b.honroStage===1){
    for(const [id,key] of Object.entries({shrine:'witness',lookout:'more',woodcutter:'witness'})){
      b.honroMapAnchors[id]??={};
      // These native anchors are used by the story camera after projection.
      b.honroMapAnchors[id].tvSite=key;
    }
    placeLamps(b,space.map);
  }
  if(!space.map.meta?.cteCampaign)return;
  // The old field announced its own drafting notes ("왼쪽 전면 호위로"); the land speaks for itself.
  if(b.honroStage>1)b.honroMarkers=b.honroMarkers.filter(m=>m.type!=='sector');
  const named=prefix=>Object.keys(space.map.anchors).filter(id=>id.startsWith(prefix));
  // What others left along the road. Looking costs nothing and gives the
  // party's own reading of it; the words are in the narrative catalogue.
  const traces=named('trace-'),supplies=named('supply-');
  if(traces.length)b.honroMarkers=b.honroMarkers.filter(m=>m.type!=='inscription');
  for(const id of traces)b.honroMarkers.push({id,type:'trace',action:'readSite',label:'살펴보기',x:0,y:0});
  // Where a body draws breath there stands a well, a jar or a fire to do it at.
  const breath=supplies.length&&b.honroMarkers.find(m=>m.type==='rest');
  if(breath){
    b.honroMarkers=b.honroMarkers.filter(m=>m.type!=='rest');
    for(const id of supplies)b.honroMarkers.push({...breath,id,label:supplyNames[id.split('-')[1]]??breath.label,x:0,y:0});
  }
}
export const supplyNames={well:'우물',jars:'물독',spring:'샘',fire:'화톳불',lamp:'등불',hearth:'아궁이'};

function projectMap3Events(b,space){
  const {map}=space;
  const campaign=map.campaignPlacement;
  const region=(id,site,radius)=>{
    const point=space.point(site);
    return {...point,
      radius:(campaign.triggerRadii[id]??radius/campaign.unitsPerMeter)*campaign.unitsPerMeter,tvCteSite:true};
  };
  const escortEvents=new Set(['road-pressure','sniper-seen','right-cliff','last-flight']);
  for(const event of b.honroEvents){
    if(event.when?.near){
      const {near:places,...rest}=event.when;
      event.when={...rest,any:places.map(([id,metres])=>({region:region(event.id,id,metres*campaign.unitsPerMeter)}))};
    }
    if(b.honroStage===1&&map.anchors[event.id]){
      delete event.when.progress;
      event.when.region=region(event.id,event.id,event.id==='ridge'?220:260);
    }
    if(b.honroStage===2&&event.id==='procession-seen'){
      event.when={region:region(event.id,event.id,270)};
    }
    if(b.honroStage===2&&escortEvents.has(event.id)){
      const point=space.point(event.id);
      const leg=map.convoy.findIndex(waypoint=>near(waypoint,point)<.01);
      if(leg<0)throw Error('Missing escort event waypoint '+event.id);
      event.when={...event.when,any:[{progress:leg},{enemiesAtMost:0}]};
      delete event.when.progress;
    }
    if(b.honroStage===3){
      // The post in the shallows is told of near the water, the thread under the eaves near the house.
      if(event.id==='midboss-stage3-seen')event.when={region:region(event.id,'midboss-stage3',1750)};
      if(event.id==='transfer')event.when={region:region(event.id,'ledger',900)};
    }
    if(event.id===map.approach?.event)event.when={any:[map.approach.anchor,...(map.approach.also??[])]
      .map(id=>({region:region(event.id,id,map.approach.radius*campaign.unitsPerMeter)}))};
    // Down there nothing looks at people who keep still. What comes, comes once the
    // litter is on its way: from behind, then over the climb, then down it.
    if(b.honroStage===6){
      const reached={'midboss-stage6-seen':'haul-2','bridge-crows':'haul-5','bridge-boars':'haul-10'}[event.id];
      if(reached){
        const leg=map.convoy.findIndex(waypoint=>near(waypoint,space.point(reached))<.01);
        if(leg<0)throw Error('Missing litter waypoint '+reached);
        event.when={rescued:true,progress:leg};
        // One post among others until somebody comes close, or the way leads past it.
        if(event.id==='midboss-stage6-seen')event.when={any:[{region:region(event.id,'midboss-stage6',900)},event.when]};
      }
    }
    // The crows come over the lip of the fall at whoever has crossed the water.
    if(b.honroStage===5&&event.id==='pine-flight-warning')event.when={region:region(event.id,'shoreShot',900)};
    // What follows them up from the village comes over the south bank once either lot is
    // reached; the crows come for whoever is out on the water, where nothing covers him.
    if(b.honroStage===9){
      if(event.id==='evac-beasts')Object.assign(event,{when:{any:['receiver-west','receiver-east'].map(id=>({region:region(event.id,id,900)}))},
        warning:'남쪽 둑 너머에서 들린 짐승들이 올라온다.',text:'들린 짐승들이 남쪽 둑을 넘었다.'});
      if(event.id==='evac-crows')Object.assign(event,{when:{any:[{region:region(event.id,'mirror',1100)},{region:region(event.id,'exit',900)}]},
        warning:'절벽의 까마귀 떼가 물 위로 내려온다.',text:'까마귀 떼가 물 위로 내려왔다.'});
    }
    if(Number.isInteger(campaign.eventRounds?.[event.id]))event.when={round:campaign.eventRounds[event.id],...(event.when.after?{after:event.when.after}:null)};
    const socket=b.honroStage===1&&event.id==='cart'?'cart-wave':event.id;
    const actions=map3SpawnActions(space,socket);
    if(!actions.length)continue;
    if(b.honroStage===8){
      // The bier encounter owns the warning, opportunity and atomic admission.
      event.action.n=actions.length;
    }else event.action={type:'multi',actions};
  }
  if(b.honroStage===10){
    // Whoever comes near the post sees what is already on its way over the pass.
    const event=b.honroEvents.find(ev=>ev.id==='sodan-hounds');
    if(event)Object.assign(event,{action:null,when:{region:region(event.id,'sodan-binding',1000)},
      warning:'동쪽 고개에서 들린 짐승들이 넘어온다.',text:'동쪽 고개로 넘어온 짐승들에게는 붉은 줄이 없다.'});
  }
}

export function map3SpawnActions({map,cell},group){
  return Object.entries(map.spawnSites).filter(([id])=>id.startsWith(group+'/')).map(([id,site])=>({
    type:'spawn',n:1,kind:site.kind,level:site.level,...(site.elite?{elite:true}:null),...(site.name||site.scale||site.body?{actor:siteBody(site)}:null),x:site.x*cell,y:site.y*cell,maxDistance:cell,clearance:4,
    tvAuthored:true,tvSurface:{z:site.z,surfaceId:site.surfaceId},...(site.heading?{tvHeading:site.heading}:null),
    contributionSource:id
  }));
}

// Native actors, named sites and event positions are authored in the original
// stage coordinates. Preserve their local grouping on the corresponding shelf.
export function projectBattle(b,space){
  const {map}=space,old=b.honroMapAnchors;
  const campaign=map.campaignPlacement;
  if(!campaign)throw Error('CTE 캠페인 배치가 없습니다.');
  b.width=space.width;b.height=space.height;
  dropSideView(b);configureAirspace(b,space);
  const sites=Object.keys(old).filter(k=>map.anchors[k]).map(k=>({from:old[k],to:space.point(k)}));
  const points=sites.filter((v,i)=>sites.findIndex(w=>near(v.from,w.from)<1)===i);
  function warp(x,y){
    const nearest=points.map(p=>({...p,d:Math.hypot(x-p.from.x,(y-p.from.y)*.83)})).sort((a,b)=>a.d-b.d).slice(0,3);
    if(nearest[0].d<1)return clone(nearest[0].to);
    let sx=0,sy=0,total=0;
    for(const p of nearest){const weight=1/Math.max(45,p.d)**2.4;total+=weight;
      sx+=(p.to.x+(x-p.from.x)*.91)*weight;sy+=(p.to.y+(y-p.from.y)*.78)*weight;}
    return {x:limits(sx/total,80,space.width-80),y:limits(sy/total,80,space.height-80)};
  }
  function pointFor(id,x,y){
    const key=map.placements[id]||(map.anchors[id]?id:null);
    return key?space.point(key):warp(x,y);
  }
  // Each threatened household has its own named guards in the original mission.
  // Put those same actors on the approach to their resident, within the native
  // rescue challenge. Displacing or stunning the guard still opens the rescue.
  const guardSites=new Map();
  if(!map.guards)for(const marker of b.honroMarkers.filter(m=>m.rescueGuards?.length)){
    const origin=space.point(map.placements[marker.target]);
    marker.rescueGuards.forEach((id,i)=>guardSites.set(id,{x:origin.x+[-218,198,84][i%3],y:origin.y+[-43,79,118][i%3]}));
  }
  // Like the rescue guards, the escort forms up on its principal on
  // fresh deployment. Existing saves retain their exact body positions.
  const spirit='foe-1-cluster',boss=map.actorSites?.boss;
  const order=map.behaviors?.[spirit];
  if(b.honroStage===10&&boss&&map.actorSites[spirit]?.kind==='ghost'&&
    (order?.mission??'escort')==='escort'&&(order?.target??'boss')==='boss'){
    const m=campaign.unitsPerMeter;
    guardSites.set(spirit,{x:boss.x*map.cell-2.3*m,y:boss.y*map.cell+1.1*m});
  }
  const placed=[],groupCount=new Map();
  function seat(u,hidden=false){
    const authored=map.actorSites?.[u.id];
    // Whoever the party has by now, it sets out together from one place.
    const key=map.placements[u.id]??(b.honroJourney&&u.side===0&&map.anchors.start&&'start');
    let p=guardSites.get(u.id)||(key?space.point(key):pointFor(u.id,u.x,u.y));
    if(authored&&!guardSites.has(u.id))p={x:authored.x*map.cell,y:authored.y*map.cell,
      z:authored.z,surfaceId:authored.surfaceId};
    else if(key){
      const n=groupCount.get(key)||0;groupCount.set(key,n+1);
      if(n){const offset=[[108,45],[44,117],[-106,65],[-80,-70],[75,-95]][(n-1)%5];p={...p,x:p.x+offset[0],y:p.y+offset[1]};}
    }
    const flying=!!G.HonroWorld.archetypes[u.honroVariant||u.honroType]?.flying;
    const fixedSeal=b.honroStage===5&&u.id==='cliff-cleat';
    const accept=p.surfaceId?q=>{
      const floor=space.surface({x:q.x,y:q.y,surfaceId:p.surfaceId});
      return floor&&Math.abs(floor.z-p.z)<=.5&&near(q,p)<=map.cell&&(!flying||
        G.HONRO_CORE.flightClear({b:{...b,width:space.width,height:space.height,terrain:[],units:placed}},u,{x:q.x,y:q.y+u.h*.5}));
    }:undefined;
    const dest=fixedSeal?space.point('cleat'):space.free(p,u.r,flying,placed,accept)||
      // On rough ground, as near to the meeting place as there is room.
      (key==='start'&&!map.placements[u.id]&&space.free(space.point(key),u.r,false,placed))||
      (!accept&&space.landing(p,u.r,flying,placed));
    if(!dest)throw Error(map.meta.title+' · 배치할 발점 없음 '+u.id);
    Object.assign(u,{x:dest.x,y:dest.y+u.h/2,spawnX:dest.x,spawnY:dest.y+u.h/2,vx:0,vy:0,tvHeading:{x:u.side===1?-1:1,y:0}});
    if(authored?.heading){u.tvHeading={...authored.heading};u.facing=u.tvHeading.x<0?-1:1;}
    if(authored?.stance)u.tvStance=authored.stance;
    if(authored?.gaze)u.tvGaze={...authored.gaze};
    if(authored)Object.assign(u,siteBody({name:authored.name,body:authored.body}));
    const ground=space.surface({x:dest.x,y:dest.y,surfaceId:p.surfaceId});
    if(ground&&!flying)u.tvCteSupport={...dest,z:ground.z,surfaceId:ground.surfaceId};
    if(flying&&Number.isFinite(authored?.airZ))u.tvCteAirZ=authored.airZ;
    // Under a roof the air it was given is the air of that room, not the air over the roof.
    else if(flying&&authored){
      const top=space.surface({x:dest.x,y:dest.y});
      if(top&&top.z-authored.z>3)u.tvCteAirZ=authored.z+1.15;
    }
    if(map.meta.cteCampaign&&(u.side===1&&!u.honroObjectiveTarget||u.honroAlly))
      u.tvBehavior=assignment(u,b.honroStage,map,map.campaignPlacement.unitsPerMeter);
    if(!hidden)placed.push(u);
  }
  b.units.slice().sort((a,c)=>(map.placements[c.id]?2:guardSites.has(c.id)?1:0)-(map.placements[a.id]?2:guardSites.has(a.id)?1:0)).forEach(u=>seat(u));
  for(const u of Object.values(b.honroStaging?.hidden||{}))seat(u,true);
  for(const t of b.honroQuestTargets||[]){const u=b.units.find(v=>v.id===t.id);if(u)Object.assign(t,{x:u.x-t.w/2,y:u.y-t.h});}
  for(const m of b.honroMarkers){
    const p=pointFor(m.id,m.x,m.y);const target=m.target&&b.units.find(u=>u.id===m.target);
    const dest=target?(target.tvCteSupport||center(target)):space.free(p,27)||space.landing(p,27);
    if(dest)Object.assign(m,dest);
    if(m.action==='climbSite'&&m.to){
      const crossing=map.crossingMarkers[m.id];
      if(!crossing)throw Error('Missing CTE crossing '+m.id);
      const [from,to]=crossing;
      Object.assign(m,from,{label:'나무다리 건너기'});Object.assign(m.to,to);
    }
  }
  const raw=[...Object.values(old)].sort((a,b)=>a.x-b.x);
  function baseline(x){return raw.reduce((a,p)=>Math.abs(p.x-x)<Math.abs(a.x-x)?p:a,raw[0]).y;}
  function position(o){
    if(!o||!Number.isFinite(o.x))return;
    const wasX=o.x,wasY=o.y??o.airY??baseline(wasX),p=warp(wasX,wasY);
    Object.assign(o,p);if(Number.isFinite(o.airY))o.airY=p.y;
  }
  function action(a,id){
    if(!a)return;
    const site=map.spawnSites?.[id];
    if(site)Object.assign(a,{x:site.x*map.cell,y:site.y*map.cell});
    else position(a);
    (a.actions||[]).forEach((q,i)=>action(q,id+'/'+i));
    for(const q of a.entryOptions||[])position(q);
  }
  function condition(w){if(!w)return;if(w.progress!=null)w.progress=warp(w.progress,baseline(w.progress)).x;
    if(w.region){
      const q=w.region;
      if(q.width===undefined)Object.assign(q,warp(q.x,q.y));
      else{const p=warp(q.x+q.width/2,q.y+q.height/2);Object.assign(q,{x:p.x-q.width/2,y:p.y-q.height/2});}
    }
    for(const q of w.any||[])condition(q);for(const q of w.all||[])condition(q);
  }
  for(const ev of b.honroEvents){condition(ev.when);action(ev.action,ev.id);}
  const relocateEntry=o=>{
    if(!o||typeof o!=='object')return;
    position(o);
    if(Number.isFinite(o.maxBossX))o.maxBossX=warp(o.maxBossX,baseline(o.maxBossX)).x;
    if(Number.isFinite(o.minBossX))o.minBossX=warp(o.minBossX,baseline(o.minBossX)).x;
    for(const key of ['members','alternates','variants','points'])for(const child of o[key]||[])relocateEntry(child);
  };
  if(b.honroStage8BierSpec){
    for(const o of Object.values(b.honroStage8BierSpec.entries))relocateEntry(o);
    placeBierEntries(b,space);
    const movement=b.honroStage8BierSpec.movement;
    movement.destinations=[{id:'central-court',...space.point('courtyard')}];
    movement.routes=[{id:'east-courtyard',points:map.convoy}];
  }
  for(const [name,p] of Object.entries(old)){const site=p.tvSite||name;const dest=map.anchors[site]?space.point(site):warp(p.x,p.y);Object.assign(p,dest);delete p.tvSite;}
  // PACE 2 (1-10): the break-out rally at the head of the lower road.
  if(b.honroStage===10&&map.anchors.withdrawal)b.honroMapAnchors.withdrawal={id:'withdrawal',...space.point('withdrawal')};
  if(map.questDestination){
    const {id}=map.questDestination;
    b.honroMapAnchors[id]={id,...space.point(id)};
  }
  for(const cells of [b.honroMap?.positioning?.cells||[]])for(const cell of cells){if(cell.region)condition({region:cell.region});}
  b.honroTopview=1;b.tvTerrainRevision=map.meta.revision;b.width=space.width;b.height=space.height;b.vertical=false;
  for(const name of ['terrain','waters','drafts','fields','decor','honroElements','honroWorldTerrain','honroLandmarks','honroSurfaceZones','routePoints'])b[name]=[];
  const forces=[];
  riverLocations(b,space);
  projectMap3Events(b,space);
  b.physics=G.HONRO_CORE.makePhysics({gravity:{x:0,y:0},regions:forces});
  if(b.honroStage===9)b.wind=0;
  if(b.honroStage===2)b.honroEscortGoalX=space.point('exit').x;
  if(b.honroJourney)projectJourney(b,space);
  dropSideView(b);configureAirspace(b,space);b.sceneVersion++;
}
