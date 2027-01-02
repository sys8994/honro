(function(G){'use strict';
// 허공터의 무리와 하늘. 씨앗 하나가 늘 같은 무리와 같은 하늘을 낸다.
// 설 자리는 지도와 지형이 정한다(topview/src/world3d-practice.mjs).
const C=G.HONRO_CORE,H=G.HONRO_CONTENT,S=C.SKILLS;
const clone=x=>JSON.parse(JSON.stringify(x));
function stream(seed){let s=(seed>>>0)||1;return()=>{s=s+0x6D2B79F5>>>0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}
const freshSeed=()=>1+Math.floor(Math.random()*0x7ffffffe);

// ---- 하늘 ------------------------------------------------------------------
const hours={dawn:['여명','05:20'],morning:['아침','08:00'],noon:['한낮','12:20'],afternoon:['늦은 오후','16:10'],dusk:['해질녘','18:12'],night:['밤','22:10']};
// [이름, 날씨, 세기, 바람이 부는 범위]
const weathers={
 clear:['맑음','clear',1,0,9],cloud:['흐림','broken-cloud',1,2,12],mist:['옅은 안개','fog',.5,0,4],
 drizzle:['가랑비','rain',.4,1,8],downpour:['장대비','rain',1,3,12],gale:['강풍','broken-cloud',.45,18,25],storm:['비바람','rain',.86,17,26]
};
// 그 시각에 어울리는 날씨만 고른다. 같은 이름이 두 번이면 그만큼 잦다.
const suited={dawn:['mist','mist','clear','cloud','drizzle'],morning:['clear','clear','mist','drizzle','gale'],
 noon:['clear','clear','cloud','gale','downpour'],afternoon:['clear','clear','cloud','gale','drizzle'],
 dusk:['clear','clear','cloud','gale','mist','storm'],night:['clear','clear','mist','downpour','storm']};
/** 고정한 것은 그대로 두고 나머지를 씨앗으로 고른다. */
function sky(o){
 const r=stream(o.skySeed),times=Object.keys(hours);
 const a=r(),b=r(),c=r(),d=r();
 const time=hours[o.time]?o.time:times[Math.floor(a*times.length)];
 const weather=weathers[o.weather]?o.weather:suited[time][Math.floor(b*suited[time].length)];
 const [, id,strength,low,high]=weathers[weather];
 const wind=Number.isFinite(o.wind)?o.wind:(d<.5?-1:1)*Math.round(low+(high-low)*c);
 return {time,weather,wind,entry:{id:[time,weather,o.skySeed].join(':'),start:hours[time][1],end:hours[time][1],endRound:8,profile:'default',moon:'act1',weather:id,weatherStrength:strength}};
}

// ---- 무리 ------------------------------------------------------------------
// 한 구역에 한 무리. [종류, 가장 적을 때, 가장 많을 때]의 묶음 가운데 하나가 선다.
// veiled: 혼안으로만 보이는 무리.
const zones=[
 {id:'weak',level:-1,herds:[[['hound',1,2]],[['human',1,2]],[['ghost',1,2]],[['shade',1,1]],[['picks',1,2]],[['dokkaebibul',1,2]]]},
 {id:'squad',herds:[[['human',2,3]],[['sealGuard',1,1],['sealArcher',1,2]],[['human',1,2],['hound',1,1]],{veiled:true,kinds:[['ghost',1,2],['shade',1,1]]},[['picks',2,3]],[['ledgerGhost',1,1],['sealGuard',1,2]]]},
 {id:'gate',herds:[[['boar',2,2]],[['boar',1,1],['stag',1,1]],[['minecart',1,2]],[['waterwheel',1,1]],[['warden',1,1],['boar',1,1]],[['mudCrab',2,2]]]},
 {id:'air',air:true,herds:[[['crow',3,6]],[['bat',4,6]],[['crow',2,3],['bat',2,3]],[['lantern',3,5]],[['seaLamp',3,4]],[['lantern',1,2],['bat',2,4]]]},
 {id:'elite',level:1,elite:true,herds:[[['geuseundae',1,1]],[['stag',1,1]],[['warden',1,1]],[['muyeo',1,1]],[['stoneLantern',1,1]],[['mourner',1,1]]]},
 {id:'mixed',herds:[[['stag',1,1],['hound',2,3],['crow',1,2]],[['mourner',1,2],['shade',1,2],['ghost',1,2]],[['drowned',2,2],['human',1,2]],[['sealGuard',1,2],['sealArcher',1,2],['lantern',1,1]],[['picks',2,3],['resonance',1,2]],[['boar',1,1],['human',2,2],['bat',1,2]]]},
 {id:'dense',level:-1,herds:[[['hound',9,14]],[['mourner',3,5],['shade',3,5],['lantern',2,4]],[['ghost',5,7],['shade',3,5],['dokkaebibul',2,3]],[['human',4,7],['hound',4,7]],[['picks',7,11],['resonance',1,3]],[['sealGuard',4,6],['sealArcher',4,7]]]},
 {id:'file',herds:[[['mourner',4,7]],[['human',4,6]],[['sealGuard',2,3],['sealArcher',2,4]],[['picks',4,7]],[['shade',4,6]],[['hound',5,7]]]},
 {id:'lord',level:1,herds:[[['naruWarden',1,1],['hound',2,3]],[['bridgeWarden',1,1],['ghost',2,2]],[['taerok',1,1],['sealArcher',2,2],['sealGuard',1,1]],[['lampKeeper',1,1],['lantern',2,2]],[['netGhost',1,1],['drowned',2,2]]]}
];
// 장에서만 이름을 얻는 두 큰 장승은 그 자리의 몸과 기세를 그대로 가져온다.
const lords={naruWarden:['warden','midboss-stage3','침수된 나루장승'],bridgeWarden:['warden','midboss-stage6','부러진 교각귀']};
function herd(seed){
 const r=stream(seed);
 return zones.map(z=>{
  const pick=z.herds[Math.floor(r()*z.herds.length)],kinds=[];
  for(const [kind,low,high] of pick.kinds||pick)for(let n=low+Math.floor(r()*(high-low+1));n>0;n--)kinds.push(kind);
  return {...z,kinds,turn:r(),veiled:!!pick.veiled};
 });
}
// 적의 레벨은 30까지다. 동행이 두 레벨 자랄 때 적은 한 레벨 자란다.
const matched=hero=>Math.min(C.MONSTER_LEVEL_MAX,1+Math.floor(C.growthSteps(hero)));
const foeLevel=(o,hero,z)=>Math.max(1,Math.min(C.MONSTER_LEVEL_MAX,(Number.isFinite(o.foeLevel)?o.foeLevel:matched(hero))+(z.level||0)));
function foe(b,z,group,kind,index,level){
 const [body,id,name]=lords[kind]||[kind],W=G.HonroWorld,air=!!W.archetypes[body].flying;
 // 자리를 잡기 전까지는 구역끼리 멀리 떨어뜨려 서로의 무리로 치지 않게 한다.
 const u=W.createEnemy(b,{kind:body,level,x:3000*(group+1),y:3000,absolute:true,index,elite:!!z.elite,group});
 if(id){
  C.applyMonsterStats(u,kind,level);
  Object.assign(u,{id,name,honroMidboss:true,actionPolicy:'solo',honroMonsterPattern:kind});delete u.honroMonsterEffectSkill;
 }
 return Object.assign(u,{honroTrainingZone:z.id,honroTrainingKind:kind,honroTrainingAir:air,honroTrainingTurn:z.turn,cooldowns:{}},z.veiled&&{spiritHidden:true});
}
/** 한 구역의 무리를 새로 세운다. 자리는 아직 정하지 않는다. */
function stand(b,o,z,group,first){
 const hero=b.units.find(u=>u.side===0&&!u.summoned&&!u.enthrall),level=foeLevel(o,hero.level,z);
 return z.kinds.map((kind,i)=>foe(b,z,group,kind,first+i,level));
}
/** 구역의 원래 무리. 섭혼부로 잠시 편이 바뀐 적도 제 무리에 남는다. */
const members=(b,zone)=>b.units.filter(u=>u.honroTrainingZone===zone);
/** 이 구역에서 이번 차례에 할 일. 산 적이나 갈무리령이 거두는 시체가 있으면 그대로 둔다. */
function turnover(b,zone){
 const all=members(b,zone),fallen=b.practiceFallen??={};
 if(!all.length){delete fallen[zone];return 'stand';}
 if(all.some(u=>!u.dead)||b.units.some(u=>u.glean&&!u.dead&&all.some(v=>v.id===u.glean.corpse))){delete fallen[zone];return 'keep';}
 fallen[zone]??=b.round;
 return all.every(u=>u.gleaned)||b.round-fallen[zone]>=3?'clear':'keep';
}
function battle(stage,profile,cls,o){
 const b=C.createBattle(1,clone(profile),'practice',{party:[cls],distance:900}),hero=C.makeUnit(cls,0,0,0,{id:'p-'+cls,name:H.hero[cls].name,loadout:[...profile.loadouts[cls]],tune:profile.tuning[cls]??.5});
 Object.assign(b,{stage:stage.id,stageId:stage.id,honroStage:stage.id,mode:'practice',vertical:false,terrain:[],projectiles:[],fields:[],drafts:[],waters:[],zones:[],decor:[],events:[],queue:[],
  round:1,side:0,phase:'aim',turnAge:0,resolveAge:0,reviewLeft:0,reviewDamage:{},heroes:clone(profile.heroes),heroDamage:0,damageDone:0,shots:0,kills:0,winnerReason:'',lastShots:{},
  session:'honro-'+Date.now(),honroState:{flags:{},collected:[],hold:0,lastRound:1,rescued:false},honroMarkers:[],honroLandmarks:[],honroSurfaceZones:[],
  practiceCombat:true,honroRevision:20,honroMonsterReworkRevision:1,units:[hero],active:hero.id});
 b.startXP=Object.fromEntries(Object.keys(b.heroes).map(c=>[c,b.heroes[c].xp]));
 C.applyHero(hero,b.heroes[cls],true);Object.assign(hero,{acted:false,cooldowns:{}});
 let index=0;
 for(const [group,z] of herd(o.herdSeed).entries()){b.units.push(...stand(b,o,z,group,index));index+=z.kinds.length;}
 rule(b,o);setSky(b,o);b.sceneVersion=(b.sceneVersion||0)+10;
 return b;
}
/** 전투를 그대로 둔 채 바로 바뀌는 것들. */
function rule(b,o){b.practiceIdle=!!o.idle;b.practiceFocus=!!o.focus;}
function setSky(b,o){const now=sky(o);b.practiceSky=now.entry;b.practiceWind=b.wind=now.wind;return now;}
const labels=(table)=>Object.entries(table).map(([id,[name]])=>[id,name]);
G.HonroTrainingField={matched,hours,weathers,zones,sky,herd,battle,stand,members,turnover,rule,setSky,freshSeed,times:labels(hours),skies:labels(weathers)};
})(globalThis);
