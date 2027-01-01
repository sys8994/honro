(function(G){'use strict';
const C=G.HONRO_CORE;
// Monster attacks are authored as monster skills.  Human seal troops may reuse martial techniques,
// but beasts/spirits do not masquerade as player classes just to borrow their buttons.
const MONSTER_SKILLS={
 HBM01:{id:'HBM01',enemyOnly:true,cls:'knight',name:'깨물기',tag:'산개 · 근접',desc:'턱을 벌리고 가까운 상대를 한 번 깨문다.',cost:0,damage:68,radius:24,mode:'beastBite',icon:'break',color:'#8b8b6d',speed:1,wind:0,terrain:0},
 HBM02:{id:'HBM02',enemyOnly:true,cls:'knight',name:'멧돼지 돌진',tag:'멧돼지 · 근접',desc:'몸을 낮춘 뒤 짧게 달려 접촉한 상대를 들이받는다.',cost:0,damage:67,radius:28,mode:'beastRam',icon:'break',color:'#8b8b6d',speed:1,wind:0,terrain:0},
 HBM03:{id:'HBM03',enemyOnly:true,cls:'knight',name:'뿔 받기',tag:'숫사슴 · 근접',desc:'뿔을 숙여 가까운 상대를 한 번 들이받는다.',cost:0,damage:66,radius:34,mode:'beastGore',icon:'break',color:'#8b8b6d',speed:1,wind:0,terrain:0},
 HBT01:{id:'HBT01',cls:'mage',name:'울림비명',tag:'박쥐 · 초음파',desc:'앞쪽 공기를 떨게 하는 짧고 빠른 초음파. 직접 피해는 낮고 폭발 반경이 넓다.',cost:0,damage:50,radius:92,mode:'honroSonic',icon:'resonance',color:'#a9beb0',speed:.994,wind:.10,terrain:.15,gravity:.08},
 HBT02:{id:'HBT02',cls:'mage',name:'메아리침',tag:'박쥐 · 반향',desc:'가느다란 반향 덩어리를 직선에 가깝게 쏜다.',cost:0,damage:63,radius:26,mode:'honroEchoNeedle',icon:'resonance',color:'#869f9d',speed:.896,wind:.12,terrain:.10,gravity:.12},
 HGS01:{id:'HGS01',cls:'occultist',name:'망자의 한숨',tag:'행렬귀 · 저중력',desc:'느리게 떠가는 한숨이 닿은 곳의 기운을 흐린다.',cost:0,damage:66,radius:56,mode:'honroDeadBreath',icon:'rune',color:'#a99ab4',speed:.82,wind:.15,terrain:.20,gravity:.22},
 HGS02:{id:'HGS02',cls:'occultist',name:'상여그늘',tag:'행렬귀 · 음영',desc:'낮게 깔리는 혼기 덩어리.',cost:0,damage:52,radius:76,mode:'honroFuneralShade',icon:'vortex',color:'#8e8298',speed:.76,wind:.22,terrain:.18,gravity:.30},
 HBR01:{id:'HBR01',cls:'knight',name:'뿌리쐐기',tag:'뿌리짐승 · 파편',desc:'굳은 뿌리 파편을 무겁게 던진다.',cost:0,damage:72,radius:48,mode:'honroRootShard',icon:'break',color:'#8b8b6d',speed:.76,wind:.55,terrain:1.30,gravity:1.18},
 HBR02:{id:'HBR02',cls:'knight',name:'흙울음',tag:'뿌리짐승 · 충격',desc:'흙과 돌을 뭉쳐 낮게 날린다.',cost:0,damage:67,radius:82,mode:'honroEarthRoar',icon:'quake',color:'#727b5f',speed:.72,wind:.62,terrain:1.65,gravity:1.25},
 HLN01:{id:'HLN01',cls:'occultist',name:'혼불방울',tag:'등불귀 · 혼불',desc:'느린 혼불이 목표 부근에서 크게 번진다.',cost:0,damage:59,radius:84,mode:'honroSoulFlame',icon:'flame',color:'#c4c697',speed:.68,wind:.18,terrain:.10,gravity:.16},
 HLN02:{id:'HLN02',cls:'occultist',name:'혼무씨',tag:'등불귀 · 혼무',desc:'짙은 혼무 덩어리를 떨어뜨린다.',cost:0,damage:58,radius:112,mode:'honroMistSeed',icon:'rune',color:'#9fae92',speed:.62,wind:.26,terrain:.10,gravity:.35},
 HSH01:{id:'HSH01',cls:'occultist',name:'수의가시',tag:'수의귀 · 투과',desc:'얇은 수의 조각이 지형을 스치듯 지나간다.',cost:0,damage:57,radius:24,mode:'honroShroudNeedle',icon:'pierce',color:'#aea0ad',speed:.756,wind:.18,terrain:.12,gravity:.20,phase:'terrain'},
 HSH02:{id:'HSH02',cls:'occultist',name:'매듭실',enemyEffectDesc:'고정 범위를 예고한다. 범위 밖으로 이동하거나 준비 중 수의귀를 직접 공격해 차단. 명중하면 다음 유효 행동의 이동 예산이 55%가 된다. 사격·도약은 가능하며 행동 후 또는 시전자 처치·정화약으로 해제.',tag:'수의귀 · 결박',desc:'긴 천조각처럼 날아가 넓게 터진다.',cost:0,damage:60,radius:74,mode:'honroShroudKnot',icon:'bind',color:'#8d7b89',speed:.86,wind:.30,terrain:.10,gravity:.40},
 HCW01:{id:'HCW01',cls:'archer',name:'썩은깃',tag:'산송장 까마귀 · 깃',desc:'썩은 깃을 뭉쳐 날리는 독자 공격.',cost:0,damage:68,radius:38,mode:'honroRotFeather',icon:'arrow',color:'#879184',speed:.826,wind:.38,terrain:.18,gravity:.60},
 HCW02:{id:'HCW02',cls:'archer',name:'검은깃비',tag:'산송장 까마귀 · 산개',desc:'검은 깃 덩어리를 크게 흩뿌린다.',cost:0,damage:56,radius:82,mode:'honroFeatherBurst',icon:'rain',color:'#66766f',speed:.92,wind:.55,terrain:.15,gravity:.75},
 HWD01:{id:'HWD01',cls:'knight',name:'장승못',tag:'장승 · 목편',desc:'묵직한 나무못을 날린다.',cost:0,damage:73,radius:34,mode:'honroWoodSpike',icon:'break',color:'#a08e67',speed:.82,wind:.42,terrain:.85,gravity:1.05},
 HWD02:{id:'HWD02',cls:'knight',name:'터줏바람',enemyEffectDesc:'고정 범위와 밀림 방향을 예고한다. 범위 밖으로 이동하거나 준비 중 장승을 직접 공격해 차단. 명중 시 지형에 막히는 안전한 거리만 밀리며 이미 바뀐 위치는 정화약으로 되돌리지 않는다.',tag:'장승 · 밀침',desc:'나무틈에서 터지는 압력파.',cost:0,damage:59,radius:100,mode:'honroWardGust',icon:'push',color:'#8f997d',speed:.76,wind:.28,terrain:.25,gravity:.30},
 HMO01:{id:'HMO01',cls:'knight',name:'곡소리',tag:'상두꾼 · 충격파',desc:'목 없는 몸에서 검은 울림이 퍼진다.',cost:0,damage:58,radius:92,mode:'honroMournerWail',icon:'resonance',color:'#9f7978',speed:.80,wind:.20,terrain:.25,gravity:.24},
 HMO02:{id:'HMO02',cls:'knight',name:'상여추',tag:'상두꾼 · 중량',desc:'상여 장식의 무거운 파편을 던진다.',cost:0,damage:72,radius:52,mode:'honroBierWeight',icon:'slam',color:'#8e7762',speed:.70,wind:.48,terrain:1.15,gravity:1.30},
 H2PICK:{id:'H2PICK',cls:'knight',name:'곡괭이 찍기',tag:'곡괭이귀 · 근접',desc:'한 걸음 내딛으며 곡괭이를 내리찍는다. 앞의 무른 바위는 떨어져 나간다.',cost:0,damage:70,radius:46,mode:'beastPick',icon:'break',color:'#8b8b6d',speed:1,wind:0,terrain:0},
 H2CART:{id:'H2CART',cls:'knight',name:'곧은 돌진',tag:'들린 수레 · 질량',desc:'예고한 방향으로 곧게 내달린다. 길에 있는 것은 제 편이라도 받히고, 벽에 부딪히면 멈춘다.',cost:0,damage:72,radius:28,mode:'beastRoll',icon:'break',color:'#8d7b62',speed:1,wind:0,terrain:0},
 H2WATER:{id:'H2WATER',cls:'knight',name:'무거운 구름',tag:'들린 수차 · 질량',desc:'예고한 방향으로 굴러와 무게로 밀어낸다. 옆의 굴대를 맞으면 멈춘다.',cost:0,damage:74,radius:28,mode:'beastRoll',icon:'break',color:'#77806f',speed:1,wind:0,terrain:0},
 H2STONE:{id:'H2STONE',cls:'occultist',name:'느린 불씨',tag:'석등귀 · 곡사',desc:'불씨 하나를 높이 던진다. 떨어진 자리의 마른 것은 한동안 탄다.',cost:0,damage:62,radius:78,mode:'honroSoulFlame',icon:'flame',color:'#c98f55',speed:.7,wind:.12,terrain:.10,gravity:.55},
 H3SHIELD:{id:'H3SHIELD',cls:'knight',name:'방패 밀기',tag:'봉문군 · 근접',desc:'방패를 앞세워 들이받는다. 받힌 것은 밀려난다.',cost:0,damage:66,radius:44,mode:'beastRam',icon:'break',color:'#8c6a48',speed:1,wind:0,terrain:0},
 H3ROPE:{id:'H3ROPE',cls:'occultist',name:'젖은 줄',tag:'물에 묶인 이 · 견인',desc:'묶여 있던 줄을 던져 제 쪽으로 당긴다.',cost:0,damage:58,radius:40,mode:'beastBite',icon:'bind',color:'#5c6b62',speed:1,wind:0,terrain:0},
 H3GLAIVE:{id:'H3GLAIVE',cls:'knight',name:'언월도',tag:'한태록 · 근접',desc:'긴 자루를 돌려 앞을 넓게 긋는다.',cost:0,damage:78,radius:70,mode:'beastGore',icon:'break',color:'#9a8a6a',speed:1,wind:0,terrain:0},
 H4CLAW:{id:'H4CLAW',cls:'knight',name:'집게 밀기',tag:'들린 농게 · 근접',desc:'큰 집게를 앞세워 밀어붙인다. 받힌 것은 멀리 밀려난다.',cost:0,damage:62,radius:44,mode:'beastRam',icon:'break',color:'#b0683c',speed:1,wind:0,terrain:0},
 H4WICK:{id:'H4WICK',cls:'knight',name:'심지 감기',tag:'등지기 · 견인',desc:'꼬아 둔 심지를 던져 감고 제 쪽으로 끌어온다.',cost:0,damage:58,radius:48,mode:'beastRam',icon:'bind',color:'#cbbf9f',speed:1,wind:0,terrain:0},
 H4LADLE:{id:'H4LADLE',cls:'knight',name:'기름 국자',tag:'등지기 · 밀어내기',desc:'긴 국자를 크게 돌려 둘레를 쓸어 낸다.',cost:0,damage:78,radius:78,mode:'beastRam',icon:'break',color:'#a98350',speed:1,wind:0,terrain:0},
 H4NET:{id:'H4NET',cls:'knight',name:'그물 던지기',tag:'그물귀 · 견인',desc:'젖은 그물을 던져 걸린 것을 제 쪽으로 끌어온다.',cost:0,damage:62,radius:60,mode:'beastRam',icon:'bind',color:'#5f7a72',speed:1,wind:0,terrain:0},
 H4BOW:{id:'H4BOW',cls:'knight',name:'뱃머리 찍기',tag:'그물귀 · 질량',desc:'곤두선 뱃머리를 둘레에 내리찍는다.',cost:0,damage:80,radius:74,mode:'beastRam',icon:'break',color:'#6b5a44',speed:1,wind:0,terrain:0},
 H2RESONANCE:{id:'H2RESONANCE',cls:'occultist',name:'밀어내는 울림',tag:'울림 · 파동',desc:'둘레의 모든 것을 바깥으로 밀어낸다.',cost:0,damage:46,radius:66,mode:'beastToll',icon:'resonance',color:'#a88f5f',speed:1,wind:0,terrain:0},
 H2KEEPER:{id:'H2KEEPER',cls:'occultist',name:'검은 줄',tag:'종지기 · 견인',desc:'줄에 닿은 것을 제 쪽으로 끌어당긴다.',cost:0,damage:54,radius:20,mode:'honroBlackCord',icon:'bind',color:'#4a4350',speed:.95,wind:.06,terrain:.05,gravity:.34}
};
// Authored damage is final: the player-skill score normalization never rescales a monster skill.
for(const skill of Object.values(MONSTER_SKILLS))Object.assign(skill,{authoredDamage:true,damageSpread:C.damageSpread(skill),enemyOnly:true,existenceAttack:C.attackForSkill(skill)});
Object.assign(C.SKILLS,MONSTER_SKILLS);
// MONSTER-CORE: presentation, skills and stats come from the one kind canon.
// Later-act presentation rows may extend this table, but cannot spawn until they have a canon kind.
const ARCHETYPES=Object.fromEntries(Object.entries(C.MONSTER_KINDS).filter(([,k])=>k.side==='hostile')
 .map(([id,k])=>[id,({name:k.name,role:k.role,look:k.look,cls:k.cls,skills:k.skills,h:k.h,r:k.r,flying:!!k.flying,variant:k.variant,intent:k.intent,species:!!k.species,
  move:k.move??550,walk:k.walk??290,living:!!k.living,leader:!!k.leader,effect:k.effect})]));

function top(b,x,reference,support){return G.HonroMapEngine.surfaceY(b.terrain,x,reference,support)?.y??b.height-150;}
// MONSTER-CORE M3.1: the one kind application, shared by construction and authored identity changes.
// Presentation, skills, species pattern, stats, ranks and XP all follow the kind; position, footprint
// (h/r/fixed, kept by the slot) and encounter metadata stay.
function applyKind(b,u,key,level,label){
 const def=ARCHETYPES[key];
 if(!def)throw Error('MONSTER-CORE: '+key+' is not a spawnable canon kind');
 Object.assign(u,{name:label||def.name,honroType:def.look,honroVariant:def.variant||key,cls:def.cls,role:def.role,loadout:[...def.skills],intent:def.intent});
 if(def.species)Object.assign(u,{honroMonsterSpecies:key,honroMonsterPattern:key});
 else if(C.MONSTER_KINDS[u.honroMonsterSpecies]){delete u.honroMonsterSpecies;delete u.honroMonsterPattern;}
 if(def.effect){u.honroMonsterEffectSkill=def.effect;b.honroMonsterEffectsRevision=1;}
 // A living person is brought down, never killed: one hit point stays and the fight simply leaves them.
 if(def.living)Object.assign(u,{honroNonlethal:true,honroAct2Boss:true,actionPolicy:'solo'});
 if(def.leader)Object.assign(u,{honroAct2Boss:true,actionPolicy:'solo'});
 C.applyMonsterStats(u,key,level);G.HonroProgression.enemyXP(b,u);C.migrateEnemySkills(u);
 return u;
}
// The only monster constructor: kind + explicit level (+ non-stat metadata).
// Elites are authored one level higher; the flag only names them and selects AI patterns.
function createEnemy(b,{kind,level,x,y,elite=false,index=0,absolute=false,group=0}){
 const def=ARCHETYPES[kind];if(!def)throw Error('MONSTER-CORE: unknown monster kind '+kind);
 const u=C.makeUnit(def.cls,1,x,y??top(b,x),{id:'foe-'+index,h:def.h,r:def.r,fixed:def.flying,elite:!!elite,awake:false,aggroUntil:0,group,
  maxFocus:110+level*4,focus:110+level*4,regen:22,moveLeft:def.move,maxMove:def.move,walkSpeed:def.walk,xpBudget:0,xpGranted:0});
 if(def.flying&&!absolute)u.y-=170+(index%3)*85;
 u.spawnX=u.x;u.spawnY=u.y;
 applyKind(b,u,kind,level);
 if(b.honroAct5!==1)G.HonroMonsterRoster?.prepareSpawn(b,u);C.configureExistenceDefense(b,u);return u;
}
// An authored identity change turns a fresh slot into another canon kind at its own authored level.
const becomeKind=(b,u,key,label)=>applyKind(b,u,key,u.level,label);
// Chapter cast: Damheo leads the bier's rite, Hwigyeom leads the chokepoint
// defense, and Yeonsil and Chunrye have authored protection/story boundaries.
const soloAllies=new Set(['npc-damheo','npc-hwigyeom','npc-yeonsil','npc-chunrye']);
const allyActionPolicy=id=>soloAllies.has(id)?'solo':'group';
function ally(b,id,role,kind,level,x,y){
 const cls=role==='ritualist'||role==='healer'||role==='daoist'?'mage':role==='medium'?'occultist':'knight';
 const names={porter:'만석',guard:'노위',archer:'철언',healer:'단비',ritualist:'보각',daoist:'담허',medium:'소단',scout:'나루지기',refugee:'피란민'};
 // MONSTER-CORE M3-A2: skills and ranks come from the ally's canon kind only.
 const u=C.makeUnit(cls,2,x,y??top(b,x),{id,name:names[role]||'동맹',level,loadout:[...C.monsterKind(kind).skills]});
 Object.assign(u,{honroAlly:true,actionPolicy:allyActionPolicy(id),allyRole:role,honroType:'ally',role:'ally-'+role,fixed:false,focus:160,maxFocus:160,r:20,h:90,acted:true,allyState:'follow',awake:true,group:-1,damageBy:{},spawnX:x,spawnY:y??top(b,x)});
 C.applyMonsterStats(u,kind,level);return u;
}

function build(st,profile){
 const old=G.HonroSplitCampaign.legacy(profile,st.id),project=old?{...G.HONRO_PROJECT,library:[...(G.HONRO_SPLIT_V1.library||[]),...G.HONRO_PROJECT.library]}:G.HONRO_PROJECT,map=(old?G.HONRO_SPLIT_V1.stages:project.stages).find(s=>s.metadata.stageId===st.id);
 if(!map)throw Error('Missing canonical stage '+st.id);
 // Act 1 replaces the draft packs and their waves at CTE deployment. The
 // normal mount initializes growth once those actual contributors are known.
 const deferGrowth=G.HonroTopview?.world3d&&st.id<=10;
 const b=G.HonroMaps.createBattle(map,project,profile,{origin:'campaign',deferGrowth});
 // A1 pilot: only these existing actors in NEW campaign battles. Never retrofit Continue.
 const pilot=st.id===5?['s5-cave-shade','HSH02']:st.id===8?['s8-15','HWD02']:null;
 if(pilot){const owner=b.units.find(u=>u.id===pilot[0]&&u.side===1&&!u.dead&&u.loadout?.includes(pilot[1]));if(owner){b.honroMonsterEffectsRevision=1;owner.honroMonsterEffectSkill=pilot[1];}}

 if(b.honroStoryCanonRevision===1){
  if(profile.honroStoryEvents?.['act3-void-v1'])b.honroVoidWitness=true;
  if(profile.honroStoryEvents?.['act2-bell-anomaly-v1'])b.honroBellWitness=true;
 }
 return b;
}

G.HonroWorld={build,top,createEnemy,becomeKind,ally,allyActionPolicy,archetypes:ARCHETYPES};
})(globalThis);
