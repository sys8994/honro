// Auditable decisions, not a second asset or playback map. A new phase needs
// receipt + start (or a verified coalescing predecessor), even if registered.
export function receipt(t,key){
  if(t.started.has(key))return '고정 입력 → 시작/제어';
  if(t.confirmed.has(key))return '조건 검사 '+t.conditional.get(key)+' → 시작/제어';
  if(t.merged.has(key))return '선행 본체 시작 → 병합';
  return null;
}

export function identityIssues(C){
  const signatures=new Map(),bad=new Set();
  for(const id of Object.keys(C.PLAYER_SKILL_AUDIO)){
    const phase=C.gesturePhase(id);
    const cue=(rank,strength)=>C.skillAudioCue({skill:id,phase,rank,strength});
    const a=cue(1,.5),b=cue(8,.5),c=cue(1,1);
    if(!a||!b||!c||a.hz===b.hz||a.tail===c.tail||!(a.rate>0||a.rate===undefined))bad.add(id);
    const key=JSON.stringify([a?.asset,a?.eq,a?.hz,a?.tail,a?.rate]);
    if(signatures.has(key)){bad.add(id);bad.add(signatures.get(key));}
    signatures.set(key,id);
  }
  return bad;
}

export function required(p,mode){
  const phases=new Set(),add=(...args)=>args.forEach(k=>phases.add(k));
  if(!['prepare','waveRing'].includes(mode)&&p.family!=='sword')add('flight');
  if(p.family==='gourd')add('fracture','burst');
  if(p.branch==='wave')add('burst');
  if(p.branch==='curse')add('status');
  if(p.branch==='summon'||mode==='curseEarth')add('summon','depart');
  if(p.branch==='stake')add('plant',...(
    mode==='stakeGate'?['gate-depart','gate-arrive']:mode==='stakeHeal'?['heal']:['trigger']));
  const specific={pierce:'pierce',recoveryArrow:'recover',ironFlower:'split',chainArrow:'chain',
    turnArrow:'turn',return:'return',seekRain:'split',dropArrow:'accelerate',breakArrow:'terrain-break',
    executeArrow:'execute',waveBounce:'reflect',gourdIce:'reflect',gourdBurst:'chain',summonWarden:'heal',
    warriorDive:'landing',warriorFollow:'follow',bladePierce:'pierce',bladeOrbit:'revolve',
    wraithReturn:'return',phaseWraith:'pierce',spiritConverge:'converge',reverseGhost:'reverse'};
  if(specific[mode])add(specific[mode]);
  return [...phases].filter(phase=>!p.events[phase]);
}

export function regionReady(env,stage){
  const p=env.regions[stage]??env.grove[stage];
  return stage===1?env.safe.fire>0&&env.ominous.canopy>0&&env.departureCues.length===4:
    !!p&&p.canopy>0&&p.files.every(f=>env.recordings.includes(f))&&
    (p.branch>0||p.gain>0&&p.wait>0&&p.accent.length>0&&p.accent.every(f=>p.files.includes(f)));
}

// Cards without an authored acoustic action have a defined quiet purpose.
// New cards or lost cues on other cards are not approved by default.
export const quietCards={
  '01-1':'수레 매복의 경계','01-2':'증언','02-2':'상여 앞 묵념','03-1':'나루 대치',
  '04-1':'관문 문답','04-2':'지붕과 실의 원경','05-1':'빈 수면','05-2':'다음 방울 앞의 여백',
  '06-2':'호송 뒤 인사','07-1':'구조 문답','07-2':'구조 문답','07-3':'구조 문답',
  '08-M':'마당 대치','08-2':'남은 자리',
  '09-1':'받이진 사건이 방울 소유','09-2':'성역 대화','10-2a':'성역 대화',
  '10-1':'성역 대화','10-2b':'성역 대화','10-3a':'퇴각 전 정적','10-3b':'퇴각 중 대사'
};
export function sceneReview(C,id,scene){
  const cues=scene.beats.filter(b=>b.sound||b.foley);
  if(cues.length)return cues.every(b=>b.sound?C.SYNTH_SFX[b.sound]||C.RECORDED_SFX[b.sound]:C.ACCENTS[b.foley])?
    '최초 진입 단발, 스킵·회고 억제':null;
  return quietCards[id]??null;
}
