const scale=112.5;
const sides={
  player:['player','enemy','neutral'],
  enemy:['enemy','neutral'],
  neutral:['neutral']
};

const heroes=[
  ['seolo','설오','archer'],['damheo','담허','mage'],
  ['hwigyeom','휘겸','knight'],['sodan','소단','occultist']
];
const monsters=[
  ['ghost','떠도는 혼',21],['shade','매듭진 수의귀',22],['hound','들린 산개',32],
  ['boar','들린 멧돼지',41],['stag','들린 숫사슴',38],['bat','들린 산박쥐',28,true],
  ['crow','들린 까마귀',33,true],['human','들린 사람',21,false,'possessed'],
  ['lantern','혼을 삼킨 등불',25,true],['warden','들린 장승',32],['mourner','들린 상두꾼',26],
  // Independent species (MONSTER-CORE M3.1): the kind alone sets stats, skills and AI pattern.
  ['geuseundae','그슨대',30,false,'ghost'],['dokkaebibul','도깨비불',24,false,'lantern'],['muyeo','점복무녀',21,false,'medium'],
  ['picks','곡괭이귀',24],['minecart','들린 수레',43],['waterwheel','들린 수차',58],
  ['stoneLantern','석등귀',32],['resonance','울림',22],['keeper','종지기 유헌',22,false,'npc_yuheon'],
  ['sealGuard','봉문군 방패',27,false,'seal_guard'],['sealArcher','봉문군 궁수',21,false,'seal_archer'],['ledgerGhost','장부귀',21,false,'paper_shade'],
  ['drowned','물에 묶인 이',22],['taerok','한태록',30],
  ['mudCrab','들린 농게',36],['seaLamp','물등불',24,true],['netGhost','그물귀',58],['lampKeeper','불 꺼진 등지기',36]
];
const civilians=[
  ['woodcutter','나무꾼'],['baeksan','백산'],['yeonsil','연실'],
  ['village_healer','마을 의원'],['village_woman','마을 주민']
];
const namedEnemies=[
  ['ferry_warden','나루장승',33],['pier_warden','부러진 교각귀',29]
];
const buildings=[
  ['binding','주박',.36,1.5,140],['refuge_gate','피난문',2.77,3.15,400]
];

export const CTE_ACTORS=Object.fromEntries([
  ...heroes.map(([id,name,cls])=>({id,name,model:id,cls,team:'player',radius:21/scale,paletteGroup:'character'})),
  ...civilians.map(([id,name])=>({id,name,model:id,team:'neutral',radius:20/scale,paletteGroup:'character'})),
  ...namedEnemies.map(([id,name,r])=>({id,name,model:id,archetype:'warden',team:'enemy',radius:r/scale,paletteGroup:'character'})),
  ...monsters.map(([id,name,r,airborne=false,model=id])=>({id,name,model,archetype:id,airborne,team:'enemy',radius:r/scale,paletteGroup:'monster'})),
  ...buildings.map(([id,name,radius,height,hp])=>({id,name,model:id,team:'enemy',building:true,radius,height,hp,paletteGroup:'building'}))
].map(actor=>[actor.id,{...actor,teams:sides[actor.team]}]));

// CTE1 Lab predates authored actor references. Its explicit practice slots
// resolve to the same native archetypes when opened in the editor.
const practice={
  precision:['human','hound'],elevation:['human','shade','boar'],shelter:['ghost','human'],
  water:['ghost','hound','stag'],mixed:['hound','mourner','shade','human'],
  air:['bat','crow','lantern'],elite:['warden'],spirit:['ghost','shade']
};

export function cteActor(row) {
  const asset=row.asset??row.actorRef??(row.id==='p-archer'?'seolo':
    (Object.hasOwn(practice,row.practiceStation)?practice[row.practiceStation][row.slot]:undefined));
  return Object.hasOwn(CTE_ACTORS,asset)?CTE_ACTORS[asset]:undefined;
}
