(function(G){'use strict';
const C=G.HONRO_CORE;
// Monster attacks are authored as monster skills.  Human seal troops may reuse martial techniques,
// but beasts/spirits do not masquerade as player classes just to borrow their buttons.
const MONSTER_SKILLS={
 HBM01:{id:'HBM01',enemyOnly:true,cls:'knight',name:'깨물기',tag:'산개 · 근접',desc:'턱을 벌리고 가까운 상대를 한 번 깨문다.',cost:0,damage:32,radius:24,mode:'beastBite',icon:'break',color:'#8b8b6d',speed:1,wind:0,terrain:0},
 HBM02:{id:'HBM02',enemyOnly:true,cls:'knight',name:'멧돼지 돌진',tag:'멧돼지 · 근접',desc:'몸을 낮춘 뒤 짧게 달려 접촉한 상대를 들이받는다.',cost:0,damage:32,radius:28,mode:'beastRam',icon:'break',color:'#8b8b6d',speed:1,wind:0,terrain:0},
 HBM03:{id:'HBM03',enemyOnly:true,cls:'knight',name:'뿔 받기',tag:'숫사슴 · 근접',desc:'뿔을 숙여 가까운 상대를 한 번 들이받는다.',cost:0,damage:32,radius:34,mode:'beastGore',icon:'break',color:'#8b8b6d',speed:1,wind:0,terrain:0},
 HBT01:{id:'HBT01',cls:'mage',name:'울림비명',tag:'박쥐 · 초음파',desc:'앞쪽 공기를 떨게 하는 짧고 빠른 초음파. 직접 피해는 낮고 폭발 반경이 넓다.',cost:0,damage:18,radius:92,mode:'honroSonic',icon:'resonance',color:'#a9beb0',speed:.994,wind:.10,terrain:.15,gravity:.08},
 HBT02:{id:'HBT02',cls:'mage',name:'메아리침',tag:'박쥐 · 반향',desc:'가느다란 반향 덩어리를 직선에 가깝게 쏜다.',cost:0,damage:23,radius:26,mode:'honroEchoNeedle',icon:'resonance',color:'#869f9d',speed:.896,wind:.12,terrain:.10,gravity:.12},
 HGS01:{id:'HGS01',cls:'occultist',name:'망자의 한숨',tag:'행렬귀 · 저중력',desc:'느리게 떠가는 한숨이 닿은 곳의 기운을 흐린다.',cost:0,damage:25,radius:56,mode:'honroDeadBreath',icon:'rune',color:'#a99ab4',speed:.82,wind:.15,terrain:.20,gravity:.22},
 HGS02:{id:'HGS02',cls:'occultist',name:'상여그늘',tag:'행렬귀 · 음영',desc:'낮게 깔리는 혼기 덩어리.',cost:0,damage:21,radius:76,mode:'honroFuneralShade',icon:'vortex',color:'#8e8298',speed:.76,wind:.22,terrain:.18,gravity:.30},
 HBR01:{id:'HBR01',cls:'knight',name:'뿌리쐐기',tag:'뿌리짐승 · 파편',desc:'굳은 뿌리 파편을 무겁게 던진다.',cost:0,damage:35,radius:48,mode:'honroRootShard',icon:'break',color:'#8b8b6d',speed:.76,wind:.55,terrain:1.30,gravity:1.18},
 HBR02:{id:'HBR02',cls:'knight',name:'흙울음',tag:'뿌리짐승 · 충격',desc:'흙과 돌을 뭉쳐 낮게 날린다.',cost:0,damage:29,radius:82,mode:'honroEarthRoar',icon:'quake',color:'#727b5f',speed:.72,wind:.62,terrain:1.65,gravity:1.25},
 HLN01:{id:'HLN01',cls:'occultist',name:'혼불방울',tag:'등불귀 · 혼불',desc:'느린 혼불이 목표 부근에서 크게 번진다.',cost:0,damage:24,radius:84,mode:'honroSoulFlame',icon:'flame',color:'#c4c697',speed:.68,wind:.18,terrain:.10,gravity:.16},
 HLN02:{id:'HLN02',cls:'occultist',name:'혼무씨',tag:'등불귀 · 혼무',desc:'짙은 혼무 덩어리를 떨어뜨린다.',cost:0,damage:20,radius:112,mode:'honroMistSeed',icon:'rune',color:'#9fae92',speed:.62,wind:.26,terrain:.10,gravity:.35},
 HSH01:{id:'HSH01',cls:'occultist',name:'수의가시',tag:'수의귀 · 투과',desc:'얇은 수의 조각이 지형을 스치듯 지나간다.',cost:0,damage:32,radius:24,mode:'honroShroudNeedle',icon:'pierce',color:'#aea0ad',speed:.756,wind:.18,terrain:.12,gravity:.20,phase:'terrain'},
 HSH02:{id:'HSH02',cls:'occultist',name:'매듭실',enemyEffectDesc:'고정 범위를 예고한다. 범위 밖으로 이동하거나 준비 중 수의귀를 직접 공격해 차단. 명중하면 다음 유효 행동의 이동 예산이 55%가 된다. 사격·도약은 가능하며 행동 후 또는 시전자 처치·정화약으로 해제.',tag:'수의귀 · 결박',desc:'긴 천조각처럼 날아가 넓게 터진다.',cost:0,damage:22,radius:74,mode:'honroShroudKnot',icon:'bind',color:'#8d7b89',speed:.86,wind:.30,terrain:.10,gravity:.40},
 HCW01:{id:'HCW01',cls:'archer',name:'썩은깃',tag:'산송장 까마귀 · 깃',desc:'썩은 깃을 뭉쳐 날리는 독자 공격.',cost:0,damage:23,radius:38,mode:'honroRotFeather',icon:'arrow',color:'#879184',speed:.826,wind:.38,terrain:.18,gravity:.60},
 HCW02:{id:'HCW02',cls:'archer',name:'검은깃비',tag:'산송장 까마귀 · 산개',desc:'검은 깃 덩어리를 크게 흩뿌린다.',cost:0,damage:18,radius:82,mode:'honroFeatherBurst',icon:'rain',color:'#66766f',speed:.92,wind:.55,terrain:.15,gravity:.75},
 HWD01:{id:'HWD01',cls:'knight',name:'장승못',tag:'장승 · 목편',desc:'묵직한 나무못을 날린다.',cost:0,damage:34,radius:34,mode:'honroWoodSpike',icon:'break',color:'#a08e67',speed:.82,wind:.42,terrain:.85,gravity:1.05},
 HWD02:{id:'HWD02',cls:'knight',name:'터줏바람',enemyEffectDesc:'고정 범위와 밀림 방향을 예고한다. 범위 밖으로 이동하거나 준비 중 장승을 직접 공격해 차단. 명중 시 지형에 막히는 안전한 거리만 밀리며 이미 바뀐 위치는 정화약으로 되돌리지 않는다.',tag:'장승 · 밀침',desc:'나무틈에서 터지는 압력파.',cost:0,damage:24,radius:100,mode:'honroWardGust',icon:'push',color:'#8f997d',speed:.76,wind:.28,terrain:.25,gravity:.30},
 HMO01:{id:'HMO01',cls:'knight',name:'곡소리',tag:'상두꾼 · 충격파',desc:'목 없는 몸에서 검은 울림이 퍼진다.',cost:0,damage:30,radius:92,mode:'honroMournerWail',icon:'resonance',color:'#9f7978',speed:.80,wind:.20,terrain:.25,gravity:.24},
 HMO02:{id:'HMO02',cls:'knight',name:'상여추',tag:'상두꾼 · 중량',desc:'상여 장식의 무거운 파편을 던진다.',cost:0,damage:42,radius:52,mode:'honroBierWeight',icon:'slam',color:'#8e7762',speed:.70,wind:.48,terrain:1.15,gravity:1.30}
};
for(const skill of Object.values(MONSTER_SKILLS))Object.assign(skill,{damageSpread:C.damageSpread(skill),enemyOnly:true,existenceAttack:C.attackForSkill(skill)});
Object.assign(C.SKILLS,MONSTER_SKILLS);
const ARCHETYPES={
 ghost:{name:'떠도는 혼',role:'fire',look:'ghost',cls:'occultist',skills:['HGS01','HGS02'],hp:102,attack:.50,h:105,r:21,intent:'망자의 한숨'},
 shade:{name:'매듭진 수의귀',role:'ice',look:'shade',cls:'occultist',skills:['HSH01','HSH02'],hp:126,attack:.51,h:115,r:22,intent:'수의가시와 매듭실'},
 hound:{name:'들린 산개',role:'leaper',look:'beast',variant:'hound',cls:'knight',skills:['HBM01'],hp:108,attack:.54,h:88,r:32,intent:'접근 후 깨물기'},
 boar:{name:'들린 멧돼지',role:'leaper',look:'beast',variant:'boar',cls:'knight',skills:['HBM02'],hp:154,attack:.64,h:108,r:41,intent:'몸을 낮춘 뒤 짧은 돌진'},
 stag:{name:'들린 숫사슴',role:'leaper',look:'beast',variant:'stag',cls:'knight',skills:['HBM03'],hp:132,attack:.58,h:116,r:38,intent:'뿔을 낮춘 뒤 들이받기'},
 bat:{name:'들린 산박쥐',role:'storm',look:'bat',cls:'mage',skills:['HBT01','HBT02'],hp:56,attack:.38,h:66,r:28,flying:true,intent:'초음파와 반향'},
 crow:{name:'들린 까마귀',role:'bow',look:'crow',cls:'archer',skills:['HCW01','HCW02'],hp:70,attack:.47,h:80,r:33,flying:true,intent:'썩은깃과 검은깃비'},
 human:{name:'들린 사람',role:'bow',look:'human',cls:'archer',skills:['A01','A02'],hp:116,attack:.50,h:91,r:21,intent:'불규칙한 사격'},
 lantern:{name:'혼을 삼킨 등불',role:'fire',look:'lantern',cls:'occultist',skills:['HLN01','HLN02'],hp:94,attack:.53,h:92,r:25,flying:true,intent:'혼불과 혼무'},
 warden:{name:'들린 장승',role:'guard',look:'warden',cls:'knight',skills:['HWD01','HWD02'],hp:194,attack:.65,h:146,r:32,intent:'장승못과 터줏바람'},
 mourner:{name:'들린 상두꾼',role:'leaper',look:'mourner',cls:'knight',skills:['HMO01','HMO02'],hp:164,attack:.60,h:120,r:26,intent:'곡소리와 상여추'}
};

function top(b,x,reference,support){return G.HonroMapEngine.surfaceY(b.terrain,x,reference,support)?.y??b.height-150;}
// Authored content extends beyond the legacy 36-entry core table. makeEnemy
// consumes stage.id; preserve existing descriptors and use the real chapter, never clamp.
function createEnemy(b,st,x,kind,index,y,absolute=false,boss=false){const def=ARCHETYPES[kind]||ARCHETYPES.ghost,u=C.makeEnemy({role:def.role,x,y:y??top(b,x)},b.terrain,C.STAGES[st.id-1]||st,index);const inheritedMobile=!u.fixed;
 Object.assign(u,{id:'foe-'+index,name:def.name,honroType:def.look,h:def.h,r:def.r,x,y:y??top(b,x),awake:false,aggroUntil:0,group:Math.floor(x/(st.w/4)),fixed:!!def.flying,elite:st.id===1?false:index%11===10,cls:def.cls||u.cls,loadout:[...(def.skills||u.loadout)],intent:def.intent||u.intent,honroVariant:def.variant||kind,...(boss?{honroMidboss:true}:{})});u.ranks={...u.ranks};for(const sid of u.loadout)u.ranks[sid]=Math.max(1,Math.min(4,1+Math.floor((st.level-1)/3)));
 if(def.flying&&!absolute)u.y-=170+(index%3)*85;
 C.migrateEnemySkills(u);u.armor=u.elite?.12:.04;u.spawnX=u.x;u.spawnY=u.y;u.honroDifficulty=b.difficulty;u.level=Math.floor(G.HonroProgression.plan(st.id).entryLevel);G.HonroProgression.tuneEnemy(st,u,kind);G.HonroProgression.enemyXP(b,u);C.migrateEnemySkills(u);if(def.act2)G.HonroAct2.configureEnemy(u,def);if(def.act3Fiend)u.honroAct3Fiend=true;
 if(inheritedMobile&&u.fixed&&!def.flying&&u.movementBudgetRevision===1)C.setMovementBudget(u,u.maxMove/C.MOVEMENT_BUDGET_SCALE,u.moveLeft/C.MOVEMENT_BUDGET_SCALE);
 if(b.mode==='campaign'&&!b.honroCustom&&b.honroMapOrigin!=='workshop')C.migrateCampaignEnemyDamage(u);if(b.honroAct5!==1)G.HonroMonsterRoster?.prepareSpawn(b,u);C.configureExistenceDefense(b,u);return u;
}
// Chapter cast: Damheo leads the bier's rite, Hwigyeom leads the chokepoint
// defense, and Yeonsil and Chunrye have authored protection/story boundaries.
const soloAllies=new Set(['npc-damheo','npc-hwigyeom','npc-yeonsil','npc-chunrye']);
const allyActionPolicy=id=>soloAllies.has(id)?'solo':'group';
function ally(b,st,id,role,x,y){
 const cls=role==='ritualist'||role==='healer'||role==='daoist'?'mage':role==='medium'?'occultist':'knight';
 const names={porter:'만석',guard:'노위',archer:'철언',healer:'단비',ritualist:'보각',daoist:'담허',medium:'소단',scout:'나루지기'};
 const loadout=cls==='knight'?['S01','S09']:cls==='occultist'?['O01','O06']:role==='daoist'?['M01','M06']:['M01'];
 const level=st.recruit===cls?G.HonroProgression.joinLevel(st):Math.max(1,Math.floor(G.HonroProgression.plan(st.id)?.entryLevel||st.level||1));
 const u=C.makeUnit(cls,2,x,y??top(b,x),{id,name:names[role]||'동맹',level,loadout:[...loadout]});
 const ref=G.HonroProgression.referenceStats(st),profile={guard:[1.34,.70,.18],porter:[.98,.48,.08],healer:[.82,.30,.06],ritualist:[.90,.44,.08],daoist:[1.06,.62,.09],medium:[1.00,.60,.08],scout:[.90,.48,.08]}[role]||[.90,.48,.08];
 let hp=Math.round(ref.hp*profile[0]),attack=ref.attack*profile[1],armor=profile[2];
 if(id==='npc-damheo'){hp=Math.round(hp*1.18);attack*=1.15;armor=.12;}
 if(id==='npc-hwigyeom'){hp=Math.round(hp*1.32);attack*=1.20;armor=.24;}
 Object.assign(u,{honroAlly:true,actionPolicy:allyActionPolicy(id),allyRole:role,honroType:'ally',role:'ally-'+role,fixed:false,hp,maxHp:hp,focus:160,maxFocus:160,attack,armor,r:20,h:90,acted:true,allyState:'follow',awake:true,group:-1,damageBy:{},spawnX:x,spawnY:y??top(b,x)});
 for(const sid of loadout)u.ranks[sid]=Math.max(1,Math.min(4,1+Math.floor((level-1)/2)));
 C.migrateEnemySkills(u);return u;
}

function trainingWorld(st,profile,cls,skill,legacy){
 // Every engaged group acts, as in the act 1 campaign (balance.ts CAMPAIGN_ACTIVE_ENEMIES).
 // The old two-actor ration let ranged crows take both turns every round.
 const b=legacy(st,profile,true,cls,skill);Object.assign(b,{width:6000,height:2300,practiceCombat:true,practiceWind:7,enemyLimit:12,honroRevision:20,terrain:[],waters:[],drafts:[],decor:[],honroLandmarks:[],honroSurfaceZones:[]});
 // A continuous mountain footpath, with a roof reached by the western ledges.
 // The sheltered lower lane is a deliberate dead end; its roof is the through route.
 const crest=[[0,1510],[480,1510],[900,1490],[1210,1510],[1420,1450],[1650,1400],[1880,1400],[2140,1480],[2450,1500],[2900,1500],[3240,1490],[3430,1100],[3570,1090],[3780,1330],[3970,1470],[4100,1530],[4520,1530],[4660,1460],[4920,1430],[5250,1460],[5500,1420],[5770,1430],[6000,1390]];
 b.terrain=[{id:'training-ground',x:-1600,y:1090,w:9200,h:2210,vertices:[{x:-1600,y:1540},...crest.map(([x,y])=>({x,y})),{x:7600,y:1470},{x:7600,y:3300},{x:-1600,y:3300}],mat:'rock',hp:99999,maxHp:99999,indestructible:true,route:true}];
 const solid=(id,vertices)=>{const xs=vertices.map(p=>p[0]),ys=vertices.map(p=>p[1]);b.terrain.push({id,x:Math.min(...xs),y:Math.min(...ys),w:Math.max(...xs)-Math.min(...xs),h:Math.max(...ys)-Math.min(...ys),vertices:vertices.map(([x,y])=>({x,y})),mat:'rock',hp:99999,maxHp:99999,indestructible:true,route:true});};
 solid('training-shelter',[[2630,1150],[2750,1090],[3020,1060],[3250,1080],[3470,1100],[3440,1370],[3330,1450],[3280,1240],[3010,1220],[2780,1240],[2630,1220]]);
 solid('training-cover',[[2840,1500],[2830,1420],[2890,1400],[2940,1435],[2950,1500]]);
 const ledge=(id,x,y,w)=>b.terrain.push({id,x,y,w,h:22,mat:'wood',hp:99999,maxHp:99999,indestructible:true,oneWay:true,route:true});
 ledge('training-low-ledge',1550,1230,260);ledge('training-high-ledge',1810,1060,250);ledge('training-return-ledge',2110,1280,230);
 ledge('training-shelter-step',2390,1310,210);ledge('training-shelter-perch',2530,1130,180);
 b.terrain.push({id:'training-barrel',x:3160,y:1430,w:45,h:70,mat:'barrel',hp:48,maxHp:48});
 for(let i=0;i<crest.length-1;i++){const a=crest[i],z=crest[i+1];b.honroSurfaceZones.push({id:'training-surface-'+i,kind:i>=14&&i<=16?'mud-mass':i>=9&&i<=13?'exposed-rock-mass':i%3===0?'stone-road':'moss-mass',points:[a,z,[z[0],z[1]+48],[a[0],a[1]+48]],surface:[a,z],attached:true});}
 // Sloped banks share the actual ground: no rectangular water floating above a pit.
 b.waters.push({x:4035,y:1500,w:545,depth:30,frozen:0,kind:'water',conductive:true,bottom:[{x:4035,y:1500},{x:4100,y:1530},{x:4520,y:1530},{x:4580,y:1500}]});
 b.honroSurfaceZones.push({id:'training-shallows',kind:'water-pool',points:[[4035,1500],[4580,1500],[4520,1530],[4100,1530]],surface:[[4035,1500],[4580,1500]],bottom:[[4035,1500],[4100,1530],[4520,1530],[4580,1500]],attached:true});
 // Reuse the common outdoor material pass and its grounded rear rock forms.
 b.honroMap={act1Scene:{version:1,scenery:[],replaced:[],lights:[],rocks:[
  {id:'yard-shoulder',supportId:'training-ground',x:650,width:720,height:230,kind:'shoulder'},
  {id:'ledge-back',supportId:'training-ground',x:1760,width:760,height:300,kind:'shoulder'},
  {id:'shelter-root',supportId:'training-ground',x:3490,width:700,height:520,kind:'buttress'},
  {id:'bank-shoulder',supportId:'training-ground',x:4880,width:600,height:240,kind:'shoulder'}
 ]}};
 b.honroMap.act1Scene.rocks.forEach(r=>{r.y=top(b,r.x,2200);});
 // Keep the common atmosphere/sky without generic campaign scenery placements.
 const trainingStage={id:'training',width:b.width,height:b.height,backdrop:'forest',metadata:{stageId:1},elements:[]},environmentProject={library:G.HONRO_PROJECT.library.map(a=>({...a})),stages:[trainingStage]};
 G.HonroEnvironment.upgradeComposition(environmentProject);b.honroEnvironment={...trainingStage.environment,placements:[]};
 for(const [id,assetId,x,scale] of [['west-pine','rooted-pine',160,.72],['yard-remains','ruined-court',1220,.55],['ridge-pine','rooted-pine',2310,.62],['roof-pine','rooted-pine',3530,.65],['bank-court','ruined-court',4810,.65],['east-pine','rooted-pine',5900,.8]]){
  const asset=G.HONRO_PROJECT.library.find(a=>a.id==='act1-scene:'+assetId);if(!asset)continue;
  const y=top(b,x,2200)+5*scale;b.honroLandmarks.push({id:'training-'+id,kind:'canonical-element',asset,assetId:asset.id,x,y,scale,rotation:0,layer:'back',depthLayer:'L1'});
  b.honroMap.act1Scene.scenery.push({id:'training-'+id,supportId:'training-ground',x,y,scale,visualOnly:true});
 }
 for(const [kind,x,size] of [['fernPatch',4020,.8],['fernPatch',4590,.65],['fernPatch',490,.75],['fernPatch',3850,.8]])b.honroLandmarks.push({kind,x,y:top(b,x,2200),size,layer:'prop'});
 const hero=b.units.find(u=>u.side===0);b.units=[hero];C.applyHero(hero,b.heroes[cls],true);Object.assign(hero,{x:340,y:1510,spawnX:340,spawnY:1510,acted:false,cooldowns:{},vx:0,vy:0});
 // Practice stations share the normal combat simulation. Each station is a
 // group that belongs where it stands on the Full 3D practice ridge
 // (topview/editable/cte/practice-act1/worldcraft.mjs owns the positions and
 // repeats these kinds per slot; placePractice rejects a mismatch).
 const stations=[
  {id:'precision',targets:[['hound',800],['hound',880],['hound',960],['hound',1040]]},
  {id:'elevation',targets:[['human',1720,1230],['human',1800,1180],['human',1980,1060],['boar',2180],['boar',2260]]},
  {id:'shelter',targets:[['human',3040],['human',3110],['shade',3220],['shade',3290]]},
  {id:'water',targets:[['stag',4230],['stag',4300],['hound',4430],['hound',4500],['ghost',4690]]},
  {id:'mixed',targets:[['mourner',5320],['mourner',5380],['mourner',5440],['mourner',5500],['shade',5560],['shade',5620],['lantern',5680,1200],['lantern',5740,1180]]},
  {id:'air',targets:[['crow',5160,1140],['crow',5400,1080],['crow',5620,990],['bat',5820,1200],['bat',5880,1160]]},
  {id:'elite',targets:[['warden',5550]]},
  {id:'spirit',targets:[['ghost',1240],['ghost',1310],['shade',1440],['shade',1510]]}
 ];
 let index=0;
 for(const [group,station] of stations.entries())for(const [kind,x,airY] of station.targets){
  const i=index++,u=createEnemy(b,{...st,w:b.width},x,kind,i,airY??top(b,x,2200),airY!==undefined),elite=station.id==='elite',hp=elite?3400:130+(i%4)*45;
  u.name=elite?'장승 언덕의 주인 · 수련':u.name+' · 수련';
  if(station.id==='spirit')u.spiritHidden=true;
  Object.assign(u,{hp,maxHp:hp,attack:elite?1.05:.72,armor:elite?.28:.04,elite,awake:true,aggroUntil:0,group,honroTrainingStation:station.id,honroTrainingKind:kind,cooldowns:{},focus:180,maxFocus:180});if(['bat','crow'].includes(kind))u.combatBaseHp=hp/(C.DIFFICULTIES[b.difficulty]||C.DIFFICULTIES.normal).hp;delete u.honroAirborneBalanceRevision;C.migrateAirborneBalance(u);b.units.push(u);
 }
 b.active=hero.id;b.sceneVersion++;return b;
}
function build(st,profile,training,cls,skill,legacy){
 if(training)return trainingWorld(st,profile,cls,skill,legacy);
 const old=G.HonroSplitCampaign.legacy(profile,st.id),project=old?{...G.HONRO_PROJECT,library:[...(G.HONRO_SPLIT_V1.library||[]),...G.HONRO_PROJECT.library]}:G.HONRO_PROJECT,map=(old?G.HONRO_SPLIT_V1.stages:project.stages).find(s=>s.metadata.stageId===st.id);
 if(!map)throw Error('Missing canonical stage '+st.id);
 const b=G.HonroMaps.createBattle(map,project,profile,{origin:'campaign'});
 // A1 pilot: only these existing actors in NEW campaign battles. Never retrofit Continue.
 const pilot=st.id===5?['s5-cave-shade','HSH02']:st.id===8?['s8-15','HWD02']:null;
 if(pilot){const owner=b.units.find(u=>u.id===pilot[0]&&u.side===1&&!u.dead&&u.loadout?.includes(pilot[1]));if(owner){b.honroMonsterEffectsRevision=1;owner.honroMonsterEffectSkill=pilot[1];}}

 if(b.honroStoryCanonRevision===1){
  if(profile.honroStoryEvents?.['act3-void-v1'])b.honroVoidWitness=true;
  if(profile.honroStoryEvents?.['act2-bell-anomaly-v1'])b.honroBellWitness=true;
 }
 return b;
}

G.HonroWorld={build,top,createEnemy,ally,allyActionPolicy,archetypes:ARCHETYPES};
})(globalThis);
