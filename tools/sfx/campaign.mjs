import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {cteCampaignStages,cteCampaignPacketPath} from '../../topview/src/cte/campaign-pilot.mjs';
import {actorIdentity} from '../../topview/src/actor-geometry.mjs';
import {actorPhysicalProfile,hpxMaterials} from '../../topview/src/hpx-parameters.mjs';
import {act1Cutscenes} from '../../topview/src/act1-cutscenes.mjs';
import {ENVIRONMENT_SFX as env,fallEmitter,footRecipe} from '../../topview/src/ui2-rest-audio.mjs';
const read=async path=>JSON.parse(await readFile(path,'utf8'));
const join=set=>[...set].sort().join(', ')||'—';
export async function campaign({C,add,section,general,trace}){
  const archetypes=globalThis.HonroWorld.archetypes,models=new Map(),attacks=new Map();
  const native=await read('topview/generated/native.json'),project=await read(native.project);
  assert.equal(project.stages.length,cteCampaignStages.length);
  const chapters=await readdir('topview/data');
  assert.deepEqual(chapters.filter(f=>/^cte-act1-\d+-world3d\.json\.gz$/.test(f)).sort(),
    cteCampaignStages.map(n=>cteCampaignPacketPath(n).slice(5)));
  function actor(u,stage,role,kind,ids=[]){
    const {model,physicalProfile,airborneOrdinary}=actorIdentity(u,stage);
    const {mass}=actorPhysicalProfile(u,{stage});
    const key=role+' '+kind+' / '+model;
    if(!models.has(key))models.set(key,{physicalProfile,mass,role,airborneOrdinary,stages:new Set(),skills:new Set()});
    const row=models.get(key);
    if(stage)row.stages.add(stage);
    for(const id of ids){
      assert(C.SKILLS[id],'unknown attack '+id);
      row.skills.add(id);
      if(!attacks.has(id))attacks.set(id,new Set());
      attacks.get(id).add(kind);
    }
    return model;
  }
  const enemy=(kind,stage,id=kind,source=archetypes[kind])=>{
    assert(source,'unclassified monster '+kind);
    const u={id,side:1,cls:source.cls,honroVariant:source.variant??kind,loadout:[...source.skills],ranks:{}};
    C.migrateEnemySkills(u);
    return actor(u,stage,'적',kind,u.loadout);
  };
  section('Full 3D 1막 · 공개 장 파일과 CTE 컴파일 패킷');
  for(const stage of cteCampaignStages){
    const chapter=await read(project.stages[stage-1]);
    const packet=JSON.parse(gunzipSync(await readFile('topview/'+cteCampaignPacketPath(stage))));
    const {manifest:m}=packet.campaign,tag=String(stage).padStart(2,'0'),target=tag+' '+chapter.name;
    assert.equal(m.stage,stage);
    const source=await read('topview/editable/cte/act1-'+tag+'/campaign.json');
    for(const k of ['actorSites','spawnSites','waveSites'])assert.deepEqual(m[k],source[k],'recompile '+target+' '+k);
    const counts={},indices=new Set(),roster=[];
    for(const record of chapter.units){
      const {id,kind}=record;assert(kind in archetypes||C.CLASS_IDS.includes(kind)||/^(object|ally|boss):/.test(kind),'new kind '+kind);
      const template=project.unitTemplates.find(t=>t.kind===kind);
      roster.push(id+'='+kind);
      if(kind in archetypes||kind.startsWith('boss:')||C.CLASS_IDS.includes(kind))continue;
      actor({...template,...record},stage,kind.startsWith('ally:')?'동맹':'호송',kind,record.loadout??[]);
    }
    for(const [slot,sites] of [['actor',m.actorSites],['spawn',m.spawnSites]]){
      for(const [id,{kind,role}] of Object.entries(sites)){
        const k=kind??role;
        counts[k]=(counts[k]??0)+1;
        if(k in archetypes)enemy(k,stage,id);
        else if(k==='site')indices.add(id);
        else{
          assert(['npc','ally','boss','target','bier'].includes(k),'unclassified CTE actor '+id+'/'+k);
          const unit=chapter.units.find(u=>u.id===id);
          const model=actor({id},stage,k,id,unit?.loadout??[]);
          indices.add(id+'='+model);
        }
      }
      add(target,slot+' 배치 '+Object.keys(sites).length,'개체 대조','—',Object.entries(sites).map(([id,v])=>id+'='+ (v.kind??v.role)).join(' '),
        '아래 물성·행동 행 참조');
    }
    const waves=Object.entries(m.waveSites??{}).map(([id,sites])=>id+'×'+sites.length);
    add(target,'배치 근거','등록 대조','—','장 템플릿 '+roster.join(' '),
      '슬롯 '+Object.entries(counts).map(([id,n])=>id+'×'+n).join(' ')+' · '+join(indices)+' · wave '+join(waves));
    const emitter=fallEmitter(packet),look=packet.environment??{};
    const zones=packet.environmentZones?.map(z=>z.preset)??[];
    if(packet.campaign.grotto)assert(emitter,'unresolved grotto '+stage);
    const reaches=packet.hydrology?.reaches??[],falls=packet.falls??[];
    const grove=env.grove[stage];
    add(target,'bed / 시간 / 날씨 / 자연 단발','장별 검토',stage===1?join(env.recordings):grove?join(Object.keys(grove)):'—',
      [look.climate,look.look,...zones].filter(Boolean).join(' ')||'기본',
      '비는 lighting.rain > 0 조건부. '+(stage===1?'경계 프로필':grove?'성역 전장 · 대화 시 감쇠, 방울은 사건 전용':'고유 프로필 미등록'),stage!==1&&'BED');
    const links=packet.cte.links.filter(x=>x.kind==='bridge').map(x=>x.id);
    const markers=packet.placements.filter(p=>/torch|flame|campfire|brazier|gate|door|bridge|lantern/.test(p.asset)).map(p=>p.id);
    const water=[...reaches.map(x=>x.id),...falls.map(x=>x.id+'×'+(x.impacts?.length??0))];
    add(target,'수계 / 낙수 / 공간',water.length?'국소 검토':'수계 후보 없음',emitter?env.waterfall.asset:'—',
      join(water),emitter?emitter.id+' → 1 loop, 동굴 경계':'활성 국소 수음 없음',water.length&&'WATER');
    add(target,'교량 / 불 / 문',links.length||markers.length?'표식 대조':'직접 표식 없음',stage===1?'fire (주막)':'—',
      'bridge '+join(links)+' · prop '+join(markers),'시각 표식만으로 작동·불꽃을 추론하지 않음',(links.length||markers.length)&&'LOCAL');
  }
  section('개체 · 기본 체급과 실제 행동 · 해금·소환 및 호환 정의 포함');
  for(const cls of C.CLASS_IDS)actor({id:'p-'+cls,cls},0,'영웅',cls);
  for(const kind of Object.keys(archetypes))enemy(kind,0);
  for(const kind of Object.keys(C.SUMMON_TUNING))actor({id:kind,summoned:true,summonKind:kind},0,'소환',kind);
  for(const [target,row] of models){
    const {role,physicalProfile,mass,airborneOrdinary:air,stages,skills}=row;
    const evidence=physicalProfile+' '+(Number.isFinite(mass)?+mass.toFixed(1)+'kg':'고정')+' · '+(stages.size?join(stages):'정의');
    const hero=role==='영웅',summon=role==='소환',prop=role==='target'||role==='bier'||role==='호송';
    const fight=hero||summon||skills.size||['boss','적','ally','동맹'].includes(role);
    add(target,air?'flight / wing':'move / foot / cloth',!Number.isFinite(mass)?'고정체':'이동 시',hero?join(env.steps):'—',
      evidence,hero?'HPX strike · 비활성 감쇠':air?'발동 wing은 이동과 다름':'전용 이동음 없음',!hero&&Number.isFinite(mass)&&'MOVE');
    add(target,'prepare / attack',fight?'행동 시':'직접 공격 미확인',hero?'기예 표':summon?'소환자 기예':join(skills),
      evidence,hero?'태세·충전 참조':fight?'전조·발동 구별 필요':'배치·호송 전용',fight&&!hero&&(summon?'SPIRIT':'FOE'));
    add(target,'receive / guard / reaction',fight||prop?'피격 시':'상호작용 조건 확인','공격자 hit / block',evidence,
      '물성·체급·방어별 반응 부족','TARGET');
    add(target,'death / depart',fight||prop?'종료 시':'사망 가능성 확인',summon?'spirit_depart':general('down'),
      '공통 경로, 조건부','전용 사망·억제 여부 대조','LIFE');
  }
  section('일반 공격 fallback · 실제 분기에서 전용 동작이 선점할 수 있음');
  for(const [id,s] of Object.entries(C.SKILLS)){
    if(!attacks.has(id)&&(s.passive||C.PLAYER_SKILL_AUDIO[id]))continue;
    const users=attacks.get(id),active=!!users,melee=id.startsWith('HBM'),effect=!!s.enemyEffectDesc;
    const fire=melee?'impact':effect?null:C.legacyLaunchCue(id,s.mode,s.cls);
    const hit=C.legacyHitCue(s.cls,s.branch==='wave'||s.id==='M01');
    add(id+' '+s.name,'attack / hit',active?join(users):'호환 정의 · 배치 미확인',
      (fire?general(fire):'전용 경고음 없음')+' → '+general(effect?'hit':hit),
      melee?'beastMelee':effect?'enemyEffects':'일반 투사체 조건식만',
      active?'전용음·실발행 추가 검증':'활성 집계 제외',active?'FOE':'LEGACY');
  }
  section('확정 HPX 물성 · 발 접지 / 충돌');
  for(const material of Object.keys(hpxMaterials)){
    const foot=footRecipe({ground:{material},tangent:{x:1.5,y:0,z:0},tick:1});
    add(material,'foot / slide','실제 strike',join(env.steps)+' · rate '+foot.rate,'속력 1.5 m/s','발 접지 변주, 미끄러짐 별도음 없음','STEP');
    for(const kind of ['wall','landing']){
      const cue=C.contactAudioCue({kind,material,energy:16,speed:5});
      add(material,kind,'충격 ≥ 2 J/kg',cue.asset+' · '+cue.recipe+' '+cue.hz+' Hz',
        trace.world.has(kind)?'종류 발행, 재질별 해석':'해석만','대표 변주, 체급·재질 원천 보완','BODY');
    }
  }
  add('actor pair','body contact','접촉 피해','hit','일반 피해 경로','두 몸체·한 사건 병합 미확인','BODY');
  add('HPX','jump','도약',general('jump'),'Engine → AudioEngine','접지 이탈 시점 대조','STEP');
  add('HPX','support / seam / teleport / predict','의도적 무음','—','receipt / strike gate','지속 지지와 예측에는 실제 신규 접촉 없음');
  section('서사 · 01 출정 · 정지와 전환');
  for(const [key,at,id,gain] of env.departureCues)
    add('01 V4',key+' +'+at,'신규 진입',id+' · '+gain,'ui2-rest → tavernSpatialCue','승인 · 넘김 소급 금지');
  add('01 주막','경계 → 전장','구간',join(Object.keys(env.safe))+' → canopy','updateTavernAudio','승인 · BGM 인계 보존');
  const title=await read('topview/editable/cte/dss/title-naru/final.hmap.json');
  const ambience=title.environment.dss.ambience;
  add('DSS 나루','제스처 / 떠남','재생 중',JSON.stringify(ambience),'dss-player → createAmbientBed','전환·숨김 정지');
  add('기후','비','rain > 0',env.rain.asset,'world3d-view → createRainAmbience','기존 합성 · 구역 전환 청취','BED');
  for(const [id,scene] of Object.entries(act1Cutscenes)){
    const cues=scene.beats.filter(b=>b.sound).map(b=>b.sound);
    for(const cue of cues)assert(C.SYNTH_SFX[cue]||C.RECORDED_SFX[cue],id+' unknown beat '+cue);
    add(id,scene.source??scene.staging,'연출 검토',cues.length?cues.map(general).join(', '):'—','cutscene-director · '+scene.beats.length+' beats',
      cues.length?'장면 단발, 본체 방울과 구별':'대사 외 직접 beat 없음 · 정적 의도 확인',!cues.length&&'STORY');
  }
}
