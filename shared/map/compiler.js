(function(G){'use strict';
const C=G.HONRO_CORE,M=G.HonroMaps,Q=G.HonroGeometry,clone=M.clone;
const renderLayer=layer=>({far:'back',interactive:'prop',terrain:'prop',units:'front',events:'front'})[layer]||layer||'back';
function profileFor(st){const p=C.defaults(),sid=st.metadata?.stageId||1;p.recruited=[...new Set(st.units.filter(u=>u.team==='player').map(u=>G.HONRO_CONTENT.hero[u.kind]?u.kind:u.cls).filter(Boolean))];if(!p.recruited.length)p.recruited=['archer'];for(const c of p.recruited)p.heroes[c].xp=G.HonroProgression.xpAt(G.HonroProgression.plan(sid).entryLevel);return p;}
// Pure visual instances embedded in an existing solid. They never compile
// asset collision, targets or additional walking surfaces.
function terrainAttachments(st,project,terrain,worldTerrain){return(st.design?.space?.terrainAttachments||[]).map(spec=>{
 const asset=project.library.find(a=>a.id===spec.assetId),host=terrain.find(t=>t.id===spec.terrainId);
 if(!asset||!host||host.oneWay||asset.interactionType||spec.embedFade!==undefined&&(!Number.isFinite(spec.embedFade)||spec.embedFade<0||spec.embedFade>1000))throw Error('Invalid terrain attachment '+spec.id);
 const ps=C.poly(host),edge=spec.anchor?.edge,u=ps[edge],v=ps[(edge+1)%ps.length],along=spec.anchor?.along;
 if(!['walk','boundary'].includes(spec.anchor?.kind||'walk')||spec.anchor?.kind!=='boundary'&&!host.honroWalkEdges?.includes(edge)||!Number.isInteger(edge)||edge<0||edge>=ps.length||!u||!v||!Number.isFinite(along)||along<0||along>1)throw Error('Invalid face anchor '+spec.id);
 const x=u.x+(v.x-u.x)*along,walkY=u.y+(v.y-u.y)*along,scale=spec.scale??1,range=asset.reference?.scaleRange||[.1,8];
 if(!Number.isFinite(scale)||scale<range[0]||scale>range[1]||!['surface','base'].includes(spec.depthMode)||!Number.isFinite(spec.walkClearance)||spec.walkClearance<4||spec.walkClearance>120||!Number.isFinite(spec.inset)||spec.inset<0)throw Error('Invalid face scale/inset '+spec.id);
 let datum=walkY;if(spec.depthMode==='base'){const section=C.poly(worldTerrain?.find(t=>t.id===host.id)||host),hits=[];for(let i=0;i<section.length;i++){const a=section[i],z=section[(i+1)%section.length];if(Math.abs(z.x-a.x)<.001||x<Math.min(a.x,z.x)||x>Math.max(a.x,z.x))continue;const y=a.y+(z.y-a.y)*(x-a.x)/(z.x-a.x);if(y>walkY+.1)hits.push(y);}if(!hits.length)throw Error('Missing solid base '+spec.id);datum=Math.min(...hits);}
 const rotation=spec.rotation||0,cs=Math.cos(rotation),sn=Math.sin(rotation),foot=asset.reference?.foot||{x:0,y:0},fx=(foot.x-(asset.anchor?.x||0))*scale,fy=(foot.y-(asset.anchor?.y||0))*scale;
 return{...clone(spec),kind:'terrain-face',x:x-fx*cs+fy*sn,y:datum+spec.inset-fx*sn-fy*cs,scale,rotation,depthLayer:'L1',visualRole:'scenery',asset:clone(asset),surfaceAnchor:{x,y:walkY,datum}};
});}
function compile(st,project){
 if(st.pending)throw Error('Chapter data is not prepared: '+st.id);
 const terrain=st.terrains.map(t=>Q.terrain(t,st.height)),elements=[],landmarks=[];
 for(const instance of st.elements){
  const asset=project.library.find(a=>a.id===instance.assetId);if(!asset)throw Error('Missing element '+instance.assetId);
  const e=clone(instance);if(e.snap){const hit=G.HonroMapEngine.surfaceY(terrain,e.x,e.y);if(hit)e.y=hit.y;}
  if(asset.renderer==='landmark'){
   const {assetId,scale,rotation,snap,depthLayer,...native}=e;
   // Native landmarks have no embedded asset. Preserve only the common
   // author-declared presentation semantics when compiling that route.
   const semantics={};for(const key of ['visualRole','visualDepth','gameplayLinks']){const value=e[key]??asset[key]??asset.params?.[key];if(value!==undefined)semantics[key]=clone(value);}
   landmarks.push({...native,...semantics,layer:renderLayer(native.layer),kind:asset.kind,size:scale??e.size??1,rotation:rotation||0});
  }else{
   const collision=Q.collision(asset,e);for(const t of collision){t.honroElementId=e.id;t.honroElementCollision=true;}terrain.push(...collision);
   const element={...e,kind:'canonical-element',asset:clone(asset),collisionIds:collision.map(t=>t.id)};
   elements.push(element);landmarks.push({...element,layer:renderLayer(e.layer)});
  }
 }
 const worldTerrain=st.terrainBounds?st.terrains.map(t=>({...Q.terrain(t,st.height,true),...(t.playProjection?{honroDomainProjection:clone(t.playProjection)}:{})})):null;
 return{terrain,worldTerrain,landmarks,elements,terrainAttachments:terrainAttachments(st,project,terrain,worldTerrain),materials:st.materials.map(m=>Q.material(st,m,terrain))};
}
function createBattle(st,project,profile=profileFor(st),options={}){
 // Authored pilot tags must never silently turn into ordinary enemy behavior.
 const pilot=(st.units||[]).some(u=>u.stageOverrides?.honroPilotMidboss||u.stageOverrides?.honroPilotCombatBudget);
 if(pilot&&(![31,34,39,40].includes(st.metadata?.stageId)||st.initialState?.honroAct4Preview!==st.metadata.stageId||(st.units||[]).some(u=>(u.stageOverrides?.honroPilotMidboss||u.stageOverrides?.honroPilotCombatBudget)&&(u.team!=='enemy'||u.stageOverrides?.honroPilotMidboss&&u.stageOverrides.honroPilotMidboss!==({31:'levee',34:'shelf',39:'net',40:'harbor'})[st.metadata.stageId]))))throw Error('Invalid pilot combat chapter/marker');
 if(pilot&&(!G.HonroAct4PilotCombat?.attach||!G.HonroAct4PilotCombat?.tuneFresh||G.HONRO_ACT4_PILOT_COMBAT_REFERENCE?.version!==2||!G.HONRO_ACT4_PILOT_COMBAT_REFERENCE?.stages?.[31]))throw Error('Pilot combat module/reference unavailable for tagged actors');
 if(pilot&&st.initialState?.honroPilotRosterRevision===1&&!G.HonroEncounterDensity?.installActivation)throw Error('Pilot encounter activation unavailable');
 const sid=st.metadata?.stageId||1,content=G.HonroSplitCampaign?.content(profile,sid)||G.HONRO_CONTENT.stages[sid-1],b=C.createBattle(1,clone(profile),'practice',{party:['archer'],distance:900});
 Object.assign(b,clone(st.initialState||{}));
 const map=compile(st,project);
 Object.assign(b,{stage:sid,honroStage:sid,honroRevision:20,honroMapRevision:20,honroLayoutRevision:G.HonroLayouts.revision,
  honroMapOrigin:options.origin==='campaign'?'campaign':'workshop',honroCanonical:true,honroAuthoredId:st.id,honroCustom:st.metadata?.campaign!==true,honroBackdrop:st.backdrop,
  honroEnvironment:{...clone(st.environment),placements:st.environment.placements.map(e=>({...clone(e),asset:clone(project.library.find(a=>a.id===e.assetId))}))},
  mode:'campaign',width:st.width,height:st.height,vertical:st.height>st.width*1.08,honroCamera:clone(st.camera||{}),
  difficulty:profile.settings.difficulty,heroes:clone(profile.heroes),startXP:Object.fromEntries(Object.entries(profile.heroes).map(([c,h])=>[c,h.xp])),
  session:'honro-map-'+st.id+'-'+Date.now(),sceneVersion:st.initialState?.sceneVersion??80,
  terrain:map.terrain,...(map.terrainAttachments.length?{honroTerrainAttachments:map.terrainAttachments}:{}),...(map.worldTerrain?{honroWorldTerrain:map.worldTerrain,honroPlayBounds:clone(st.playBounds),honroTerrainBounds:clone(st.terrainBounds),honroTerrainDomainVersion:1}:{}),honroLandmarks:map.landmarks,honroElements:map.elements,honroSurfaceZones:map.materials,
  honroMapAnchors:clone(st.anchors||{}),honroMap:clone(st.design||{}),honroRoute:clone(st.routes||[]),honroDetailStats:clone(st.detailStats||{}),
  honroMarkers:clone(st.markers||[]),honroEvents:clone(st.events.filter(e=>e.when)),honroAuthoredEvents:clone(st.events.filter(e=>!e.when)),honroObjectives:clone(st.objectives),
  projectiles:[],units:[],events:[],fields:[],drafts:[],waters:map.materials.filter(z=>z.conductive&&z.kind==='water-pool').map(z=>({x:z.surface[0][0],y:z.surface[0][1],w:z.surface[1][0]-z.surface[0][0],depth:Math.max(...z.bottom.map(p=>p[1]))-z.surface[0][1],bottom:z.bottom.map(([x,y])=>({x,y})),frozen:0,kind:'water'})),zones:[],decor:[],queue:[],phase:'aim',round:1,side:0,
  honroState:clone(st.initialState?.honroState||{flags:{},collected:[],hold:0,lastRound:1,rescued:false,combatLog:[]})});
 delete b.volley;delete b.summonTurn;delete b.honroGrowth;
 for(const e of b.honroAuthoredEvents){
  if(e.type==='interaction')b.honroMarkers.push({...clone(e),action:'authored',authoredAction:e.action});
  else if(e.type==='objective')b.honroObjectives.push({...clone(e),type:e.objectiveType||'reach'});
  else b.honroEvents.push({...clone(e),when:{region:{x:e.x,y:e.y,radius:e.radius||160,width:e.width,height:e.height}},action:e.action||(e.type==='spawn'?{type:'spawn',n:e.count||1,x:e.x,kind:e.unit?.kind||'hound'}:null),text:e.label,once:true});
 }
 for(const e of map.elements)if(e.asset.interactionType){
  const sockets=e.asset.sockets.length?e.asset.sockets:[{id:'anchor',x:e.asset.anchor.x,y:e.asset.anchor.y}];
  for(const socket of sockets){const position=Q.transformPoint(socket,e.asset,e);b.honroMarkers.push({id:`${e.id}:socket:${socket.id}`,type:'interaction',action:'authored',label:e.asset.name,elementId:e.id,...position});}
 }
 b.units=st.units.map(u=>G.HonroUnits.create(u,b,profile,content));
 G.HonroAct5?.prepare(b,content);
 for(const [i,group] of st.encounters.entries())if(group.behavior)for(const id of group.unitIds){const u=b.units.find(u=>u.id===id);if(u){u.group=i+1;u.honroCluster=group.key||group.id;if(group.behavior==='aggressive'){u.awake=true;u.aggroUntil=999;}if(group.behavior==='stationary')u.fixed=true;}}
 G.HonroSplitCampaign?.initialize(b,profile);
 if(!options.legacyBalance)G.HonroEncounters.balance(b);
 b.active=b.units.find(u=>u.side===0&&!u.summoned)?.id||b.units[0]?.id;
 b.honroActiveLimit=st.initialState?.honroActiveLimit??content.active;b.enemyLimit=b.honroActiveLimit;
 b.honroCounters={initialEnemies:b.units.filter(u=>u.side===1&&!u.honroAct5Reserve).length,allyActions:0,spawned:0};
 G.HonroAct3?.initialize(b);
 G.HonroAct3Encounters?.initialize(b);
 G.HonroProgression.initialize(b,profile);
 // Compile the same initial elite roster for Game, Stage View and Playtest.
 // attach() remains idempotent for saved battles and later reinforcement waves.
 if(b.honroAct2Revision>=2)for(const u of b.units)if(u.side===1)G.HonroAct2?.tuneEncounter(u,b.honroStage);
 G.HonroRouteBranches?.prepareFresh(b,profile);
 G.HonroNarrativeRevision?.prepareFresh(b);
 G.HonroStoryStaging?.prepareFresh(b);
 G.HonroQuestTargets?.migrate(b);
 G.HonroAct23V4?.prepare(b,profile);
 G.HonroAct4Content?.prepare(b,profile);
 G.HonroCampaignReinforcements?.prepareFresh(b);
 G.HonroMonsterRoster?.prepareFresh(b);
 G.HonroMonsterDiversity?.prepare(b);
 G.HonroMonsterScale?.prepare(b);
 for(const u of b.units)C.configureExistenceDefense(b,u);
 if(b.honroMapOrigin==='campaign'&&!b.honroCustom)b.honroEquipmentRewardRevision=2;
 G.HonroCampaignMapRevision?.stamp(b);
 C.initializePlayerTurnOrder(b,profile);
 return b;
}
// Imported legacy Workshop projects are normalized once; exported data is always v3.
function importSpec(spec,id='imported-stage',project=G.HONRO_PROJECT){
 const width=spec.dimensions[0],height=spec.dimensions[1],st=M.emptyStage(id,spec.design?.title||'Imported stage',width,height),map=G.HonroMapEngine.compile({id:1,w:width,h:height},spec);
 st.backdrop=({ravine:'valley',village:'gate'})[spec.backdrop?.kind]||spec.backdrop?.kind||'forest';st.design=clone(spec.design||{});st.anchors=map.anchors;st.routes=map.routes;
 st.environment=G.HonroEnvironment.makeEnvironment(st);
 st.terrains=map.terrain.map(t=>{const {vertices,x,y,w,h,id,mat,oneWay,indestructible,...properties}=t;return{id,name:id,type:'solid',points:vertices,baseMaterial:mat,oneWay,breakable:!indestructible,properties,layer:'terrain'};});
 st.materials=map.surfaceZones.map(m=>({...m,terrainId:m.support}));
 st.elements=(spec.editorData?.elements?clone(spec.editorData.elements):map.landmarks.map((l,i)=>({...l,id:l.id||`landmark-scatter-${i}`,assetId:project.library.some(a=>a.id===l.kind)?l.kind:'builtin:'+l.kind,scale:l.size||1,rotation:l.rotation||0,snap:false}))).map(e=>({...e,depthLayer:'L1'}));
 st.units=(spec.editorData?.units||map.enemySpawns.map((s,i)=>G.HonroUnits.record(s.kind,'imported-foe-'+i,s.x,s.y,'enemy')));
 if(!st.units.some(u=>u.team==='player')){const x=map.anchors?.spawn?.x??220,y=G.HonroMapEngine.surfaceY(map.terrain,x)?.y??height/2;st.units.unshift(G.HonroUnits.record('archer','imported-player',x,y));}
 st.events=clone(spec.editorData?.events||[]);return st;
}
Object.assign(M,{compile,createBattle,profileFor,importSpec});
})(globalThis);
