import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {campaign as registry,cteCampaignStages,cteCampaignPacketPath} from '../../topview/src/cte/campaign-pilot.mjs';
import {actorIdentity} from '../../topview/src/actor-geometry.mjs';
import {actorPhysicalProfile,hpxMaterials} from '../../topview/src/hpx-parameters.mjs';
import {act1Cutscenes} from '../../topview/src/act1-cutscenes.mjs';
import {regionReady,sceneReview} from './review.mjs';
import {ENVIRONMENT_SFX as env,waterEmitter,waterMix,footRecipe,travelSound} from '../../topview/src/ui2-rest-audio.mjs';
import {bellSounds} from '../../topview/src/rebirth/m1/pack-bell.mjs';
import {createEvenings,night} from '../../topview/src/rebirth/m1/two-evenings.mjs';
import {createRoadHome} from '../../topview/src/rebirth/m1/road-home.mjs';
const read=async path=>JSON.parse(await readFile(path,'utf8'));
const join=set=>[...set].sort().join(', ')||'—';
// The bell and the far stroke, as the story's own clocks ring them.
function storyBells(){
  const heard=new Map(),hear=(part,cues)=>{for(const cue of cues){
    if(!heard.has(part))heard.set(part,new Set());heard.get(part).add(cue.sound??cue);}};
  const run=(tale,part,seconds)=>{for(let t=0;t<seconds;t+=1/30)hear(part,tale.step(1/30).cues);};
  const tale=createEvenings({cold:true});
  run(tale,'첫 저녁',45);assert(tale.pass());run(tale,'그 밤',night.end+.1);assert.equal(tale.evening,2);
  run(tale,'이튿날 저녁',30);tale.call();run(tale,'고갯길에서 부른 뒤',6);
  run(createRoadHome({lit:[]}),'02 첫 쉼터',90);
  const kinds=new Set([...heard.values()].flatMap(set=>[...set]));kinds.delete('gust');
  assert.deepEqual([...kinds].sort(),Object.keys(bellSounds).sort(),'bell never rung, or rung without a recording');
  return heard;
}
export async function campaign({C,add,section,general,trace}){
  const archetypes=globalThis.HonroWorld.archetypes,models=new Map(),attacks=new Map();
  const source=async name=>readFile(name,'utf8');
  const [view,actors,main,combat,body,engine,allies,director,rest]=await Promise.all([
    'topview/src/world3d-view.mjs','topview/src/world3d-actors.mjs','shared/runtime/main.js',
    'topview/src/world3d-combat.mjs','topview/src/hpx-world.mjs','shared/engine/src/engine.ts',
    'shared/runtime/allies.js','topview/src/cutscene-director.mjs','topview/src/ui2-rest.mjs'].map(source));
  const linked=main.includes('.field(ev.fieldAudio)')&&engine.includes("name:'field',fieldAudio:event");
  const controlled=k=>linked&&trace.controlled.has(k);
  const actorAttack=linked&&engine.includes("actorSound(u,'attack'")&&allies.includes('actorSound');
  const travel=actors.includes('actorFoley(app,entry,hpx')&&view.includes('this.soundFocus=aim');
  const native=await read('topview/generated/native.json'),project=await read(native.project);
  assert.equal(project.stages.length,cteCampaignStages.length);
  const chapters=await readdir('topview/data');
  assert.deepEqual(chapters.filter(f=>registry.stages.some(n=>registry.entry(n).packet==='data/'+f)).sort(),
    cteCampaignStages.map(n=>cteCampaignPacketPath(n).slice(5)));
  function actor(u,stage,role,kind,ids=[]){
    const {model,physicalProfile,airborneOrdinary}=actorIdentity(u,stage);
    const {mass}=actorPhysicalProfile(u,{stage});
    const key=role+' '+kind+' / '+model;
    if(!models.has(key))models.set(key,{model,physicalProfile,mass,role,airborneOrdinary,stages:new Set(),skills:new Set()});
    const row=models.get(key);
    if(stage)row.stages.add(stage);
    for(const id of ids){
      assert(C.SKILLS[id],'unknown attack '+id);
      row.skills.add(id);
      if(!attacks.has(id))attacks.set(id,new Set());
      attacks.get(id).add(model);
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
    const source=await read('topview/editable/cte/'+registry.entry(stage).folder+'/campaign.json');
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
    const emitter=waterEmitter(packet),look=packet.environment??{};
    const zones=packet.environmentZones?.map(z=>z.preset)??[];
    if(packet.campaign.grotto)assert(emitter,'unresolved grotto '+stage);
    const reaches=packet.hydrology?.reaches??[],falls=packet.falls??[];
    const profile=env.regions[stage]??env.grove[stage];
    const ready=regionReady(env,stage);
    add(target,'bed / 시간 / 날씨 / 자연 단발','지역',stage===1?join(env.woodland):join(profile?.files??[]),
      [look.climate,look.look,...zones].filter(Boolean).join(' ')||'기본',
      !ready?'프로필 누락':stage===1?'주막과 출정 경계 보존':'대화 감쇠 · 자연음 간격 ≥ '+(profile.wait??17)+'초',!ready&&'BED');
    const links=packet.cte.links.filter(x=>x.kind==='bridge').map(x=>x.id);
    const markers=packet.placements.filter(p=>/torch|flame|campfire|brazier|gate|door|bridge|lantern/.test(p.asset)).map(p=>p.id);
    const water=[...reaches.map(x=>x.id),...falls.map(x=>x.id+'×'+(x.impacts?.length??0))];
    const flow=!!(reaches.length||packet.campaign.grotto);
    const point=emitter?.cells?.[0]??emitter;
    const audible=point&&waterMix(emitter,{x:point.x,z:point.y,y:point.z},{matrixWorld:{elements:[1,0,0]}}).gain>0;
    const correct=flow===!!audible&&(!flow||view.includes('waterEmitter(packet,spatial')&&
      env.recordings.concat(env.waterfall.asset).includes(emitter.asset)&&
      (!packet.campaign.grotto||emitter.id===packet.campaign.grotto.fallId&&emitter.asset==='cascade'));
    add(target,'수계 / 낙수 / 공간',flow?'유수':'유수 없음',emitter?.asset??'—',join(water),!correct?'수원 대조 실패':
      emitter?.id?emitter.cells.map(x=>x.id).join(' / ')+' → 낙수 1 loop · 동굴 83ms':emitter?emitter.cells.length+'개 구역 → 근거리 1 loop':'고인 물·경계는 무음',!correct&&'WATER');
    const touch=footRecipe({ground:{material:'wood'}})?.asset;
    add(target,'교량 / 불 / 문','실체와 상호작용',touch+' · fire (장작불 위치에서만)',
      'bridge '+join(links)+' · prop '+join(markers),'발 접촉·타격. 정지 문·땔감에는 연속음 없음',
      !(travel&&touch&&rest.includes('campfire:!!fire'))&&'LOCAL');
  }
  section('개체 · 기본 체급과 실제 행동 · 해금·소환 및 호환 정의 포함');
  for(const cls of C.CLASS_IDS)actor({id:'p-'+cls,cls},0,'영웅',cls);
  for(const kind of Object.keys(archetypes))enemy(kind,0);
  for(const kind of Object.keys(C.SUMMON_TUNING))actor({id:kind,summoned:true,summonKind:kind},0,'소환',kind);
  for(const [target,row] of models){
    const {model,role,physicalProfile,mass,airborneOrdinary:air,stages,skills}=row;
    const fixed=!Number.isFinite(mass);
    const evidence=physicalProfile+' '+(!fixed?+mass.toFixed(1)+'kg':'고정')+' · '+(stages.size?join(stages):'정의');
    const hero=role==='영웅',summon=role==='소환',voice=C.voiceOf(model),surface=C.surfaceOf(model);
    const fight=hero||summon||skills.size||['boss','적','ally','동맹'].includes(role);
    const cue=phase=>C.fieldCue({model,phase})?.asset??'—';
    const fly=travelSound({},{tick:1,velocity:{x:1,y:0,z:0},time:1,flying:true},model);
    const move=air?fly?.asset:/boar|stag|charger/.test(model)?'timber':/hound|stalker/.test(model)?'scrape':join(env.steps);
    add(target,air?'flight / wing':'move / foot / cloth',fixed?'고정체':'이동 시',fixed?'—':move,evidence,
      fixed?'이동음 불필요':air?'속도와 간격 제한':'HPX 보행·발 표식과 거리 감쇠',!fixed&&!(travel&&move)&&'MOVE');
    add(target,'prepare / attack',fight?'행동 시':'공격 없음',hero?'기예 표':summon?'소환 행동 표':
      fight?voice+' · '+cue('prepare')+' → '+cue('attack'):'—',evidence,fight?'준비가 있는 행동만 예고':'배치·호송',
      fight&&!hero&&!summon&&!(actorAttack&&controlled(voice+'.attack')&&controlled(voice+'.prepare'))&&'FOE');
    add(target,'receive / guard / reaction','실제 손실',surface+' · '+cue('receive')+' / '+cue('react'),evidence,
      '가드 시 금속 · 생물 손실 8.5% 이상만 반응',!(controlled(surface+'.receive')&&controlled(voice+'.react')&&
      engine.includes("actorSound(u,'react'")&&combat.includes('soundTarget(u)'))&&'TARGET');
    add(target,'death / depart','종료 조건',summon?'spirit_depart':cue('death'),evidence,
      summon?'만료·소환 해제':'사망 진입 한 번. 사체 재접촉 제외',!(controlled(voice+'.death')&&engine.includes("'death'"))&&'LIFE');
  }
  section('공격 정의와 배치 · 일반 공격은 모델별 행동, 피해는 대상 물성');
  for(const [id,s] of Object.entries(C.SKILLS)){
    if(!attacks.has(id)&&(s.passive||C.PLAYER_SKILL_AUDIO[id]))continue;
    const users=attacks.get(id);
    const outputs=[...users??[]].map(model=>C.fieldCue({phase:'attack',model,skill:id,branch:s.cls})?.asset);
    add(id+' '+s.name,'attack / hit',users?join(users):'배치 없는 호환 정의',join(new Set(outputs)),
      id.startsWith('HBM')?'beastMelee':s.enemyEffectDesc?'enemyEffects':'fireFor',
      users?'실제 발동 → 대상 receive':'정식 배치 분모 제외. 사용 시 actorSound 경유',
      users&&!(actorAttack&&outputs.every(Boolean))&&'FOE');
  }
  section('확정 HPX 물성 · 발 접지 / 충돌');
  for(const material of Object.keys(hpxMaterials)){
    const foot=footRecipe({ground:{material},tangent:{x:1.5,y:0,z:0},tick:1});
    const slide=travelSound({},{tick:1,ground:{material},slip:true,travel:.1,velocity:{x:1,y:0,z:0},time:1},'human');
    add(material,'foot / slide','실제 strike', (foot?.asset??join(env.steps))+' / '+slide?.asset,
      '속력 1.5 m/s · rate '+foot?.rate,'접지와 미끄러짐 분리',!(travel&&foot&&slide?.asset)&&'STEP');
    for(const kind of ['wall','landing']){
      const cue=C.contactAudioCue({kind,material,energy:16,speed:5});
      add(material,kind,'충격 ≥ 2 J/kg',cue?.asset+' · '+cue?.recipe+' '+cue?.hz+' Hz',
        trace.world.has(kind)?'종류 발행, 재질별 해석':'조건 해석','에너지와 속도 반영',!(cue&&main.includes('contact(ev.contactAudio)'))&&'BODY');
    }
  }
  const pair=C.contactAudioCue({kind:'pair',material:'hide',energy:16,speed:5});
  add('actor pair','body contact','쌍 충돌',pair?.asset,'HPX → contactAudio','쌍 키로 병합',
    !(pair&&body.includes('pair')&&combat.includes("'pair'"))&&'BODY');
  add('HPX','jump','도약',general('jump'),'Engine → AudioEngine','도약 시점',general('jump')==='—'&&'STEP');
  add('HPX','support / seam / teleport / predict','의도적 무음','—','receipt / strike gate','지속 지지와 예측에는 실제 신규 접촉 없음');
  section('서사 · 01 출정 · 정지와 전환');
  for(const [key,at,id,gain] of env.departureCues)
    add('01 V4',key+' +'+at,'신규 진입',id+' · '+gain,'ui2-rest → tavernSpatialCue','승인 · 넘김 소급 금지');
  for(const [part,kinds] of storyBells())
    add('짐말 방울',part,'이야기 시각',[...kinds].map(k=>bellSounds[k]?.join('/')??k).join(', '),'two-evenings · road-home → pack-bell',
      '울린 자리의 거리와 방향으로 감쇠 · 넘긴 시간은 소급하지 않음');
  add('01 주막','경계 → 전장','구간',join(Object.keys(env.safe))+' → canopy','updateTavernAudio','승인 · BGM 인계 보존');
  const title=await read('topview/editable/cte/dss/title-naru/final.hmap.json');
  const ambience=title.environment.dss.ambience;
  add('DSS 나루','제스처 / 떠남','재생 중',JSON.stringify(ambience),'dss-player → createAmbientBed','전환·숨김 정지');
  add('기후','비','rain > 0',env.rain.asset,'world3d-view → createRainAmbience','절차 생성 · 시점 전환 정지',
    !view.includes('createRainAmbience()')&&'BED');
  for(const [id,scene] of Object.entries(act1Cutscenes)){
    const cues=scene.beats.filter(b=>b.sound||b.foley).map(b=>b.at+' '+(b.sound?general(b.sound):C.ACCENTS[b.foley]?.asset));
    const decision=sceneReview(C,id,scene);
    add(id,scene.source??scene.staging,cues.length?'연출 단발':'정적',cues.join(', ')||'—',
      'cutscene-director · '+scene.beats.length+' beats',decision??'연출 결정 없음',
      !(decision&&director.includes('ui?.(beat.foley)')&&director.includes('play(beat.sound)'))&&'STORY');
  }
}
