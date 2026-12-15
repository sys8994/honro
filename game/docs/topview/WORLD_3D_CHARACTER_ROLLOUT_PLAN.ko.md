# 혼로 Full 3D 전 캠페인 캐릭터 제작계획 — CHAR-ROLLOUT / HPX-native

2026-12-05 KST · 기획 기준 master `6ecff5f94a133c8ba4b4cda557dca2ae70b1a489` · 제작 시작 전 최신 master 및 병행 HPX 상태 재확인.
**계획 등록이며 제작 위임이 아니다.** 기존 2D의 6막 60장 설정·실제 조우·인물·행동을 바탕으로 단계적으로 3D 자산을 완성한다. 2D 게임을 다시 실행 가능하게 만들거나 스토리/전투 규칙을 재기획하지 않는다. [캐릭터 SOP](WORLD_3D_CHARACTER_SOP.ko.md) §16~18, [HPX 정본](WORLD_3D_HPX_PLAN.ko.md) 최신 M/R2, [CHAR-HPX 결과](WORLD_3D_CHARACTER_HPX_REPORT.ko.md) 우선. **LESS DETAIL, BETTER SHAPE.**

## 1. 검토 기준과 현재 보유량

- CHAR-HPX `aee6dcf`: 설오 7,996 triangles, 34 clips, GLB SHA256 `a69ca7b8950f1512247d68063e0a6fa2c22d443a99601430faa49d9642776479`. 주막 누적 회전 재현/수정, HPX 이륙/착지/Brace/Stagger, 반복 자세/관련 배포 검사 통과. 나머지 세 주인공은 공통 구동 경로만 확보했으며 전용 물리 동작 자산은 미완. HPX-M의 실제 채택 범위·형상/모션/부착 계약은 현재 HPX 정본과 소스에 대조한다. 당시 병행 상태를 영구적인 미완 판정으로 삼지 않는다.
- CHAR-R1 휘겸 S 파일럿 `fe0eafe` 후속 보완. 43개 클립과 휘겸의 07 기반 외형을 유지하며, 독립 검수에서 확인된 발도·납도 접점, 회전 베기 그립, 공중 자세·착지·반동 및 사망 자세를 수정했다. 평참·연참 contact와 검기 release에 맞춰 표시한다. 현재 파일과 해시는 [자산 manifest](../../../topview/assets/characters3d/manifest.json), 저작 이력과 재현 경로는 [휘겸 원천](../../../art/characters3d/hwigyeom/SOURCES.md)에 있다.
- FACE-FIT V1에서 설오·휘겸의 얼굴을 다시 만들고 V2에서 광대·턱의 연결, 눈매와 입 주변의 형태를 승인 초상에 맞춰 보완했다. 기존 34개와 43개 클립, 장비 소켓, HPX 형상 수치를 계승한다. 원화 기준 카드와 재현 명령은 두 인물의 편집 원천 옆에 있다. 현행 얼굴 제작과 비교 검수는 [캐릭터 SOP §11.4.1](WORLD_3D_CHARACTER_SOP.ko.md#1141-aesthetic-prior-인간형-얼굴)을 따른다.
- FACE-FIT V3 Lite에서 휘겸 HM08 원생 피팅을 실증한 뒤, 같은 솔버로 휘겸·설오의 Studio 형상 변수를 피팅했다. 기존 삼각형 예산과 장비·HPX 수치를 유지했다. 동일 조명·카메라의 원화 대응, 정면·45°·측면에서 독립 검수로 출고 후보를 확인했다. 현행 얼굴 출고는 [캐릭터 SOP §11.4.1](WORLD_3D_CHARACTER_SOP.ko.md#1141-aesthetic-prior-인간형-얼굴)를 따른다.
- **1막 인간 NPC 출고 기준** [manifest](../../../topview/assets/characters3d/manifest.json)에 43 ID가 등록되어 있다. 주인공 4명(설오 34,983 · 담허 39,403 · 휘겸 39,783 · 소단 33,656), 인간 NPC 10명, 소환 8종, 적·물체 21종이다. 위의 초기 파일럿 수치는 이력이다. 캐릭터별 현재 비용과 클립은 출고 GLB와 주인공 Motion Pack에서 확인한다.
- CHAR-HPX: 100STYLE Balance_SW.bvh 및 HOLD push_recover_from_stand.bvh CC BY 4.0 채택/고지. 41+2 선별 검사 통과; 구판 지도 참조 act1-cutscene 검사 실패는 기존 baseline에도 있음. 실제 사용 의존성을 정리하되 구판 지도 복구 금지. 모바일 실기 성능 및 모든 배우/모션의 시각 검수는 아직 확대 과업이다.

## 2. 등급별 저작/검수 예산

2026-12-07 개정: [캐릭터 SOP](WORLD_3D_CHARACTER_SOP.ko.md)의 인디게임 미술 우선/기본 오류 반려 및 §7.4 HAND-LITE를 모든 인간형 제작에 적용한다. 미세 형상/모션 정밀도, 수치/반복 횟수는 목표가 아니다. 아래 과거 고정 루프 횟수와 전수 미술 검수는 폐기하고 실제 역할별 대표 검사와 관련 기능 검사를 사용한다.

아래는 첫 저작 목표 범위(장비 포함 대표 근경 렌더 모델 triangle)이며 하한을 채우거나 기존 모델을 무조건 감량할 의무가 없다. 실루엣·모션 가독성이 동일하면 적은 수를 선택한다. 큰 보스는 크기/카메라/복합 실루엣에 따라 근거 있는 예외를 기록한다. draw primitive는 재질/mesh 및 실제 렌더 draw call과 별도로 계측.

| 등급 | 대상 | triangles 시작 범위 | primitive 목표 | 독립 미술 수정 루프 계획 |
| --- | --- | ---: | ---: | --- |
| S | 주인공 4, 주요 인간형 보스 | 6,000~10,000 (주인공 6~8k 우선) | 4~7 이하 | 대표 주요 상태/고유 기예, 기본 오류 국소 재검수 |
| S+ | 주요 대형·복합 보스/시그니처 괴이 | 8,000~14,000, 실제 필요 시 예외 | 4~8 이하 | 대표 고유 국면·약점·접촉/사망 |
| A | 중요 실명 NPC, 중간보스, 주요 특수 몬스터 | 3,000~6,000 | 2~4 이하 | 대표 주요 역할과 모션 |
| B | 일반 NPC/인간형 적/사족형 적/주요 소환 | 1,000~3,000 | 1~2 이하 | 가족별 대표 및 변종 실제 표본 |
| C | 작은 비행체/단순 소환·물체 | 300~1,500 | 1~2 이하 | 가족 단위 대표 검사+결함 재검수 |

기존 정상 결과는 재사용한다. 대표 시각 검사 → 기본 오류 국소 수정 → 해당 범위 재검수 → 종료. 같은 원인에서 두 차례 실질 개선이 없으면 더 단순한 방법으로 전환하거나 해당 후보의 차단 상태를 기록한다. 신규/전면 제작의 S/S+/A는 가능한 독립 최종 검수, B/C는 공용 원형/변형 대표 검수를 사용한다. 등급과 무관하게 기본 오류와 HPX 기능 gate는 유지한다. 얼굴은 §11.4.1, 손은 §7.4를 따른다.

공용 인간형/사족형/비행형/부유형/물체형/복합형 skeleton·clip·material은 적합한 경우 공유한다. 동일 인물의 이야기/전투/소환/들림 변형은 동일 identity와 명시 profile/action variant를 우선한다. 억지 공유로 다른 체형이나 동작을 망치지 않는다. Sparse TRS/공용 재질/공용 skeleton과 검증된 런타임을 활용하고 불필요한 고해상도 텍스처·메시·본·채널을 추가하지 않는다. NPC 동작은 성격과 실제 역할에 따라 선택한다. 실제 동작 자료는 CC0/CC BY 등 사용·수정·재배포 허용 범위를 확인, 원본/가공본·고지·재현 명령 기록. 2D 벡터/애니메이션은 형태/사건 레퍼런스이지 3D 실제 motion capture가 아니다.

혼합 씬 1-pass 참고: 주인공 4×8k + 일반 20×2k = 72k tris(총24), 일반 44×2k =120k(총48). 보스·장비·시체·지형·그림자/VFX 추가 전의 계획 산술이며 FPS 보증/강제 cap 아님. 대표 24/48 배우, 실제 그림자/시체 포함, 실제 PC/모바일 성능 및 draw/CPU/GPU/메모리 측정은 batch 단위 수행. 성능 기준은 현행 운영판과 동일 조건으로 정한다.

## 3. HPX-native 자산 카드와 검수

기존 자산 metadata/HPX registry 및 §17 compiler 결과를 재사용하며 아래는 필수 의미 목록이지 별도 schema 도입 지시가 아니다.
- identity/asset ID/alias, 막·장·spawn/scene/action 출처, 원화/동작·권리, tier, 편집 원천/GLB hash, actual scale/foot or root anchor, family 및 능력/기존 HPX profile ID.
- body/locomotion hull, 기존 넓은 attack volume baseline, COM/effect anchor, ground/flight/contact geometry, downed/corpse shape orientation, 무기 소켓·타격 marker·화살/부적 attachment, 확정 HPX/게임 사건과 clip·phase 연결. 질량·마찰·형기혼·공격 impulse·피해는 HPX owner 소유. 자연스러운 저작 자세에서 결정론적인 소켓 자료 추출, headless·렌더·예상/실탄 동일. 기존 공격 범위 축소 금지.
- humanoid: 실제 이동/점프(허용 배우만)/낙하·착지/슬립·반동/사망·공격·시전·장비/대화 등. quadruped: 실제 발 지지·보행/질주·미끄러짐·낙하/착지·충격·죽음과 실제 공격. flyer/hover: 살아 있는 비행/부유와 강제 반동/죽음 낙하 분리. fixed/articulated object: 실제 이동 제한, pivot/접촉/공격/파괴 및 잔존. grotesque/compound: 승인된 실제 collision/attack parts, 동작 예고/접촉/사망 계약만 제작. visual-only: 물리 profile 가짜 생성 금지.
- 자세 합성 반복, 관련 지상/공중/접촉/충돌/부착, 실제 action clock·예상/실탄, 렌더 Hz/culling·저장/재개·시체 회귀. 설오 1,000회 누적 및 15/30/60Hz 방식은 공통 pose 변경/새 family 대표와 해당 결함 경로에 적용. 모든 작은 변종에 전체 동일 테스트를 반복하기보다 공용 기술 증거+개별 관련 동작 및 actual consumer를 확인.
- HPX-M의 receipt/특수 돌진/형상 compiler/부적 연결은 현재 구현과 정본의 실제 지원 범위를 확인해 사용하고 미지원 조건만 pending으로 기록한다. 필요한 인터페이스는 HPX 세션에 좁게 인계하며 임시 별도 엔진 금지. 현재 3D 미개방 장은 asset-ready와 runtime-verified를 분리한다.

## 4. R0 — 전체 실제 등장 목록 동결 (선행)

막 1~6의 현행 2D 자료를 최신 override/이벤트까지 대조하고 실제 3D 사용처와 연결하는 **가벼운 재현 가능한 인벤토리**를 작성한다. 단순 배치 행 수가 아니라 고유 모델 필요 단위/공유 family/variant를 센다.
- 1~3막 `shared/data/campaign.json` (30장), runtime monster-rework-roster.js, monster-diversity-data.js 및 실제 stage owner/동적 조우/대사 등장.
- 4막 `shared/data/act4/world.parts/manifest.json`의 분할 원천을 실제 복원, act4-coast-maps/events, act4-pilot-combat, act4-finale-author 등 현행 소유자 적용.
- 5막 `shared/data/act5/encounters-early.mjs`, encounters-late.mjs, 각 실제 stage owner와 NPC/보스 설정.
- 6막 `shared/act6-mumyeongsa/exterior-encounters.mjs`, stage58-owner/59-owner 등 최신 finale 및 `tools/actor-forge/art-act6`/catalog. 실제 전투 배우와 배경 군세/visual-only 분리.
- `game/config/npc-portraits.json`, NPC/스토리 자료는 identity/외형의 근거이고 초상 등록을 실체 배치 근거로 사용하지 않는다. 현재 `tools/actor-forge/catalog.mjs` 및 도감의 `tools/character-catalog/{references,reviews}.json`을 재사용한다. 폐기된 도감 inventory 실행기를 복구해 새로운 인벤토리 시스템을 만들지 않는다.
- 동적 소환/증원, 조건부/비살상/phase 전환, alias/변종/공용 actor, 실제 도달 가능한 경우와 주막/컷씬 배역, 기존 3D GLB/manifest/loader/HPX 연결 상태를 확인한다. unknown→ghost fallback으로 누락을 은폐하지 않는다.
- 산출 표: modelId | actual entity IDs/막·장·근거 경로 | role/family | tier | reference | profile | reuse/adapt/new/portrait-only/visual-only/historical/proposed | 실제 준비/출고 상태. 정본 확인 불가 행은 pending. 실제 고유 제작 수와 batch 예산은 이 표가 확정된 뒤 집계. 이하 목록은 이번 기획의 근거 있는 사전 우선순위이며 동적 전수 census 완료를 주장하지 않는다.

## 5. 막별 제작 우선순위

### 공통 주인공 (S)
설오 보존/HPX-M 연동 확인. 휘겸 → 담허 → 소단 순서로 각 1인 완료 후 다음으로 간다. 휘겸은 실제 검의 저작 궤적·칼집·0~2m 타격 band(관용 범위 유지), 담허는 지팡이/도술·노년 체형/보행·실제 시전 기준, 소단은 방울/부적·주술/소환·HPX-M5 attachment. 실제 점프/착지/슬립/반동 등 필요한 상태 전부 연결. 실제 장비 및 스킬 규칙 보존. 기존 설오 결과를 대량으로 복제하거나 인물별 물리 코드 생성 금지.

R1의 담허·소단은 기존 배우와 HPX 이동 형상을 계승하고, 시전 원점과 장비·사망 표본을 출고 GLB에서 저작한다. 소단은 10장 보스와 동료가 같은 모델을 사용한다. [담허 원천](../../../art/characters3d/damheo/SOURCES.md) · [소단 원천](../../../art/characters3d/sodan/SOURCES.md)

### 1막 01~10 연목의 매듭 (R2)
- A/S: 03 침수된 나루장승(ferry_warden), 06 부러진 교각귀(pier_warden), 08 빈 상여(empty_bier, 꼭두상여 개편안과 실제 actor 이름/계약 대조), 10 소단(S, 동일 인물/적대→합류 상태 공유). 나루/교각 모델은 현재 등록분을 먼저 검수하고 필요한 부분만 개선.
- **인간 NPC 조사·제작 완료** `04728da`에서 [캠페인](../../../shared/data/campaign.json)의 units, [CTE 10개 장](../../../topview/editable/cte/)의 placements·actorSites·spawnSites·rest와 [초상](../../config/npc-portraits.json), [컷씬](../../../topview/src/act1-cutscenes.mjs), 동맹 턴·구조·저장 복원을 대조했다. [경량 제작 절차](WORLD_3D_CHARACTER_SOP.ko.md#1막-인간-npc-경량-제작)를 적용했다. 아래는 3D 표시 ID이며 괄호는 이전 ID다.

|장|실체와 장면|모델 · 구분|원화 / 공용 모듈|tris · 클립|행동|
|---|---|---|---|---:|---|
|01|주모 `rest-innkeeper` · 고개 아래 주막|jumo 신규 (village_woman)|주막 연출 / 쪽머리·앞치마|3,712 · 1|Idle 위에 시선·응대·배웅|
|01|나무꾼 `npc-woodcutter` · 수레 뒤 숨김 → 증언·정찰|woodcutter 교체|worker_mature + support / 삿갓·장작|4,926 · 7|Walk · Talk · Attack · Guard|
|02|연실 `npc-yeonsil` · 상여 동행·대화·구호|yeonsil 교체|yeonsil / 상복·쪽머리|3,604 · 7|Walk · Talk · Aid · Clear|
|02|백산 `ally-baeksan` · 호위·경계|baeksan 교체|support / 호위 조끼|4,462 · 6|Walk · Attack · Guard|
|02|복만 `ally-bokman` · 상여 전진·호위·장애물 처리|bokman 신규 (woodcutter)|support / 흰 머리띠·밧줄|4,282 · 6|Walk · Escort · Clear|
|03|휘겸 등장, 홍만의 장부|추가 인체 없음|주인공·물체 유지|—|—|
|04|춘례 `npc-chunrye` · 피란문 공개·구호|village_healer 교체|woman_mature / 붕대·약보|3,788 · 6|Walk · Talk · Aid|
|05|낙수·주박목|추가 인체 없음|피란민 언급|—|—|
|06|노위 `ally-ropeguard` · 부상자 운반대 지원|nowi 신규 (hwigyeom)|support / 청회색 호위복·밧줄|4,872 · 6|Walk · Attack · Guard|
|07|덕수 `resident-1` · 구조·증언|deoksu 신규 (woodcutter)|worker_mature / 조끼|4,026 · 5|Talk · Aid|
|07|월이 `resident-2` · 구조·방향 지시|village_woman 교체|woman_mature / 먹빛 치마|3,660 · 5|Talk · Aid|
|07|칠복 `resident-3` · 구조·증언|chilbok 신규 (woodcutter)|man_elder / 회색 수염·앞치마|4,135 · 5|Talk · Aid|
|08|빈 상여·결박|추가 인체 없음|보스·물체 유지|—|—|
|09|소단 등장|추가 인체 없음|주인공 유지|—|—|
|10|소단·구속·이탈|추가 인체 없음|주인공·물체 유지|—|—|

주막 외 9명은 Idle·Hurt·Death가 공통이다. 행동 열의 추가 클립과 기존 컷씬 제스처를 조합한다. 02에서 복만 이탈 후 상여를 인계받은 백산은 Guard·Attack, 연실은 Aid·Clear를 호위·길 정리에 쓴다. support는 `topview/assets/actors/support-<actor ID>.webp`다. 주모는 독립 초상 매핑이 없어 주막 배역에 맞춰 의상을 정했다. 홍만·장부 속 산사람·피란민·부상자는 대사나 물체로만 표현된다. 추가 독립 초상 배역이나 익명 인간 spawn은 없었다. 무덤·결박·상여·운반대·피란문·구조 marker는 사람으로 세지 않는다. 들린 사람과 상두꾼은 적 계열이다. 07의 세 명은 초상 별칭이나 구조 시점이 바뀌어도 같은 실체다.

10명 합계 **41,467 tris · 54클립**이다. 한 장의 동시 비용과 구분한다. 기존 5종의 단순 메시를 교체하고 5종을 분리했다. 1인당 1개 스킨·1개 재질로 등급 B의 초기 3천 면 지침을 넘겼다. 근경 얼굴·겹깃·옷자락과 소품을 남기고 공용 몸판과 모션 원천을 공유했다. 06은 휘겸 39,783면 대역을 4,872면으로 줄였다. 나머지 구형 단순 인체의 면 수는 증가했다.

**검수** — `6bb744e` 통합 후 191개 관련 회귀, 타입 검사, 공식 빌드와 모션 감사 통과. NPC 전용 GLB의 60 Hz snap·reversal은 구판 5종 35클립 43건(최고 1.69)에서 10종 54클립 12건(1.24)으로 바뀌었다. 두 집합 모두 심각도 3 이상 0건이다. 평지 지지발·사망 축·스킨 바닥과 저장 시점의 행동 중복 방지를 검사했다. PC에서 주막 응대, 나무꾼 공개, 상여 일행, 춘례 공개, 노위 및 덕수 구조를 확인했다. 복만의 보행 중 바지 노출은 겉옷 안쪽과 스킨을 고친 뒤 재검수했다. 승계는 동맹 신호와 클립으로 검사했다. 모든 전투 분기·지형 및 모바일 실기는 미확인이다.

#### 1막 경량 인간형 몬스터 · 실행 기록

검토판 `243601c`. CTE actorSites·spawnSites와 monster-diversity-data, monster-rework-roster, actorIdentity를 대조한다. ① 들린 사람·상두꾼·점복무녀의 출고판과 원화, 장별 실제 생성·공격 확인 ② NPC 공용 인체와 UAL 원천을 재사용해 3종 외형·발동·접지 교체 ③ 출고 GLB의 bind·스킨과 전환을 독립 검사하고 오염 표본으로 검증 ④ NPC 10종까지 회귀·직접 시각 검수 후 정본 갱신·발행. HPX 피격·사망 축과 프록시, 공격 사건·저장, 승인 얼굴을 보존한다. 구판 모션 감사 기준은 심각도 3 이상 21건(기검토), 실패 0건이다.

**제작 결과** · 1~2장에는 대상이 없다. 3~10장 순으로 [CTE](../../../topview/editable/cte/) `actorSites`의 human/mourner 자리는 5/4, 3/5, 5/5, 1/5, 8/4, 2/4, 3/7, 4/5다. 상두꾼 `spawnSites`는 4·6·7·8·9장에 각각 2·1·2·4·1개다. 자리 수는 동시 등장 수와 다르다. [교체표](../../../shared/runtime/monster-diversity-data.js)의 원종 검사와 [종별 재편](../../../shared/runtime/monster-rework-roster.js)을 거친 뒤 3·5·6·10장 실제 roster를 대조했다. 5장 `s5-entry-hound`가 무녀다. 10장 `foe-0-cluster`는 이미 상두꾼이어서 hound → muyeo 교체 조건을 통과하지 않는다. 10장 소단과 보스·영체는 제외했다. 정예 giant·burning·cursed·hungry·captain은 기존 배역의 조건부 속성이다. 별도 인체를 만들지 않고 발걸음은 실제 배율에 맞춘다.

|실체 → 표시 ID|장|이전 → 현재 tris|본 / 클립|동작과 출고 GLB SHA-256 앞 12자리|
|---|---|---:|---:|---|
|들린 사람 human → possessed|03~10|2,032 → 5,518|17 / 7|LA01·LA02, 낮은 맨발 자세·활·시위 접점 `ef2985ae3cea`|
|들린 상두꾼 mourner|03~10|2,512 → 6,226|16 / 8|고깔·짚옷·손 소품, HMO01 곡소리와 지원 link는 Wail, HMO02 상여추는 Attack `203eb5855d40`|
|점복무녀 muyeo → medium|05|1,674 → 4,488|15 / 7|백발·댕기·긴 치마, omen 예고·지목·중단. 내부 beast/hound·HBM01 유지 `67aae5d9e5f1`|

[제작 원천](../../../tools/character-pipeline/act1_hostiles.py)은 NPC의 몸·손·리그·복식과 UAL1 표본을 상속한다. 세 모델 합계 16,232면, 각 1스킨·1재질이다. Idle·Walk·Prepare·Attack·Recover·Hurt·Death 공통, 행동별 상체와 접점은 오프라인 제작했다. HPX 원점·판정·쓰러짐 축·프록시는 유지했다. 구형 부착물의 본 로컬 캐시는 저장된 표면 접점에서 다시 계산한다.

**검수 기록** · 3장 창고와 5장 숲을 교체 전후에 열었다. 원화·독립 검수에 따라 들린 사람의 자세·신발과 상두꾼 망토를 다시 잡았다. 피격 때 활 끝이 바닥을 먼저 건드려 발이 약 37 mm 뜨던 현상은 기울기를 고쳤다. 연실·춘례·월이의 양 정강이를 잇던 치마 밑면을 없앴고 백산·복만·노위의 옷단 가중치를 분산했다. NPC 총 84면 감소, 클립 유지. 영웅·정상 NPC 4종의 GLB는 그대로다. 두 번 생성한 GLB·manifest·형상 데이터가 일치했다. 13종 76클립 및 전환 10,581표본, 독립 오류 0건. 전역 모션 후보 1,218 → 1,211건, 심각도 3 이상은 기존 검토 21건 그대로다. 병행 카메라·연습장 변경을 포함한 `dbe38a3`과 통합해 타입 검사·관련 회귀 234개·HCE 및 발행 보존 7개·공식 빌드를 통과했다. `243601c`에서도 실패하던 돌풍 실험의 병합 평지를 절벽까지 남기고 시작 접지를 검증했다. 모든 분기 플레이·모바일 실기·임의 지형의 복잡한 옷 겹침까지 확인한 것은 아니다.

- B/C: 들린 산개·멧돼지·숫사슴·까마귀·박쥐, 들린 사람/수의귀/상두꾼/혼/등불/장승, 점복무녀·그슨대·도깨비불 등의 실제 활성 변형. 기존 16개 계열 재사용/alias/실제 모션 확인. 소환 8개 family도 공통 정리.

#### MONSTER-FINAL · 1막 전 계열

기준 `7ead8c2`, 착수 `6bd7ef8`. M0에서 CTE 01~10 양쪽 site 표, 맵 컴파일러, 재편·다양화·이벤트, actorIdentity·battleModels, 소환 턴·이탈과 HPX 사망 경로를 대조했다. 20종의 출고 GLB에서 대기·이동·예비·발동·사망 중간과 끝을 같은 조명으로 보았다. 원천은 [혼로 Blender 생성기](../../../experiments/act1-monsters/scripts/creatures.py)다. 기존 15종을 시험 재생성해 기준 GLB와 바이트가 일치했다. 구판 전체 감사 1,211후보, 심각도 3 이상 기존 검토 21건.

|단계|판정과 범위|통과 조건|
|---|---|---|
|M1 동물|산개·멧돼지·숫사슴의 체형 보존, 지지발과 체중 이동 보완. 까마귀·박쥐는 날개를 펼치고 선 채 죽어 추락·착지 교체|보행 거리와 발바닥, 앞뒤 관절 굽힘, 날개 연결, HPX 낙하·접지 전후 실루엣 검사|
|M2 영체·구조물|혼·수의귀·등불과 장승 3종·빈 상여의 조형을 재사용. 같은 주기와 거의 온전한 상여 사망을 반려|석재·목재·상여의 서로 다른 하중과 결속 해제. 혼은 떠나고 충돌과 부착이 있는 잔해는 식별 가능|
|M3 소환·연동|8종의 배역별 장식 유지, 준비와 회수가 단절된 동작, 소환·해제와 저장 복원 보완|실제 사건·시각에서만 발현. HPX 부재 후 물체·부착물 또는 재시작한 소멸 없음|
|M4 통합|들린 사람·상두꾼·점복무녀 및 10장 소단의 기저·모션 유지. 변종은 실제 종·속성으로 추적|전 클립과 전환의 독립 검사·오염 대조, 직접 렌더 검수, 대표 실전·회귀·빌드·발행 검증|

### 2막 11~20 울리지 않는 종 (R3)
- S: 18 종지기 유헌(act2-keeper). 실제 의식·보스 phase, 비살상 제압과 이후 대사/작별 보존. 종과 종지기/장치의 물리 역할 구분.
- A/B: 13·20 석공, 14·20 길찬, 16 노승/승려, 18·19 생존자, 19 유족/실제 등장 혼, 20 호송 주민 및 동굴 노동자. 실제 초상 identity와 대응.
- A/B/C: picks 곡괭이, minecart 광차, resonance/monkVessel 공명 계열, waterwheel, stoneLantern, hoist, bellCluster 등 실제 가동/고정 장치와 기존 적 계열. 단순 물체에 인간 rig 강제 금지. 어둑시니/손말명 등 동적 출현 확인. 장식/HPX 실체/공격용 actor 구분. 좁은 동굴/경사/접촉 및 고정·가동 상태 검증.

### 3막 21~30 지워진 기록 (R4)
- S/A: 29 한태록(stage29-hantaerok, 특수 보스/배역의 실제 활성 여부 R0에서 확인; 관련 모듈 단독으로 정식 진입을 활성화하지 않음). 실제 등장·phase·기록 처리 계약 보존. 곽진(A, 21/28/30 및 후속 막 재사용).
- A/B NPC: 기록 운반인, 공방 주민, 나루 사공, 기타 실제 도시 NPC. 27 정체 미공개 목소리는 실제 실체/공개가 없으면 모델 생성 대상 아님.
- B/A: possessedGuard, possessedArcher, archiveFiend, kilnFiend, picks/minecart 등. 전위/사수/두억시니/객귀/야광귀 등 실제 다양화 분기 확인. 군사/경비 복식과 무기 변형, 사격과 검술 접점·차폐 공유.

### 4막 31~40 끊긴 옛길 (R5)
- S+: 39 폐선(a4-wreck): 고정 수상 포격 actor, 선체/포격 소켓과 물리 hull, 공격·파괴 상태. 40 포구의 들린 장승(honroAct4FinaleBoss)은 S/A 고유 실루엣/phase. 실제 물때/공격 규칙 보존.
- A: 31 둑틈봉쇄체, 34 턱포격체, 39 그물봉쇄체, 40 포구봉쇄체/포구 결박귀·선착장 포격귀 등 실제 활성분. 동작/실루엣이 다른 경우만 고유 모델화; 동일 family의 이름만 다른 경우 변형.
- A/B NPC: 도식(38~40 및 다음 막 재사용), 연실/고향 인물, 실제 구조/안전 주민. 7 안전·4 구조·2 이미 사망의 서사/조건을 임의 변경하지 않음.
- B/A: 물귀신/그슨새 및 재사용한 육상·비행·해안 계열. 실제 수중/부유/고정/지지면 정책 기준; 신규 수영·수계 물리 발명 금지.

### 5막 41~50 (R6)
- S: 43 장무율, 군패/갑주와 소단 분리 및 비살상 흐름 보존. 도식/곽진은 기존 identity 재사용. 46 현묵 기억은 실제 실체와 회상 표현 구별.
- A: 41 천막 봉쇄귀·보초막 수문귀, 42 군령받이, 43 군패 수문귀, 44 거목 수목귀, 45 줄상여귀·석축 돌장승, 48 수면흉, 49 역행귀, 50 사찰 문턱귀 등 실제 조우. 46·47에 새 필수 보스를 추가하지 않는다. **46 우물의 기존 선택 개체 큰 어둠은 보스 승리조건과 별개로 보존**한다. [몬스터 정본](../MONSTER_REDESIGN_PLAN_v1.md#큰-어둠의-별도-후속-결정)의 기존 eoduksini3 원천·10/13/16m·선택 처치/보급/성장·공격 계약을 계승하며 이 문구로 누락하거나 새 전용 원화를 무단 제작하지 않는다.
- B/C: 기존 장승/상두꾼/수의귀/인간형·짐승·비행계와 해당 변형 중심. 하늘우물의 실제 경사·공중/지지·낙하/강제 운동, CTE/HPX 동기.

### 6막 51~60 무명사 (R7)
- S: 58 인간 대도사(boss_daedosa). `tools/actor-forge/art-act6` 승인 외형(갈라진 관, 낡은 붉은 관끈, 금실, 긴 얼굴/회색 수염, 도복·짧은 진목, 활 없음). 3국면·실제 시전 및 이동과 인간 사망/쓰러짐을 고유 저작. 정본의 종결 사건과 피해·소켓/HPX를 보존.
- S+/A: 58 거꾸로 매달린 상주(grot_hanging), 천수귀(grot_hands), 입 벌린 문짝(grot_door); 59 넘쳐온 원혼(wonhon), 맺힌 원혼(wonhon_knotted), 문턱 꼭두(gate_armor), 혼류의 앞발(forepaw). 실제 기존 2D rig/원화·stage owner 기반. 괴이별 pivot/접촉/예고/타격/phase. 앞발은 실제 부분 배우로 다루며 배경 거체 전체를 물리화하지 않는다. 제기혼·먹줄 메아리·유지점·미결의 장부 등은 actual actor/visual-only를 구분.
- A/B NPC/동맹: 곽진/마지막 방어대와 실제 구조·결말 배역, 60 네 주인공/후일 살아 있는 담허. 60 새로운 보스 없음. 51~57 공용 병사/원혼/짐승·장치 등 실제 조우에 필요한 자산을 재사용.
- 최종 승인 설정과 실제 구판 구현을 대조하고 불일치를 기록한다. 구판 코드만으로 유효한 설계를 폐기하지 않는다. 미채택/제안 단계의 여귀 무리·불가사리·큰지네·이무기·강철이 및 구 colossus 등은 현행 정본에서 실제 사용이 확인될 때만 제작. 제안/이름/초상만으로 신규 보스 생성 금지.

## 6. 실행 단계, 완료 기준 및 분담

| 단계 | 내용 | 종료 gate |
|---|---|---|
| R0 | 전수 목록/재사용 매핑·source lock 및 실제 HPX 계약 확인 | 모델 수/등급/우선순위·누락 ID 확정 |
| R1 | 휘겸 S 파일럿 → 담허 → 소단 | 각 1인 원화/동작/HPX·고유 기예 검수; 설오 회귀 |
| R2 | 1막 기존 배우 정리·부족 NPC/중간보스/빈 상여·공용 family 및 소환 | 01~10 실제 사용처·alias·특수 목표 및 pose/physics 검수 |
| R3 | 2막 종지기/동굴 NPC/장치형 | 고유 인간 보스 및 물체 family 검증, 실제 장 준비에 따라 integration |
| R4 | 3막 군사/도시 NPC/주요 인물·중간보스 | 3막 실제 actor/동작·장비 및 재사용 검증 |
| R5 | 4막 폐선/포구 장승/해안 구조 NPC | 특수 고정·가동·물 접촉 및 호송 의미 보존 |
| R6 | 5막 장무율/경계 전투·하늘우물 | 공중/경사·기존 고유 기예/비살상 검수 |
| R7 | 6막 대도사 및 7개 고유 괴이·최종 배역 | 각 국면/괴이의 실제 공격·접촉/사망/시각 검수 |
| R8 | 6막 전체 실제 연결 및 성능·저장 회귀 | 실제 진행 가능한 3D 장별 출고 증거, 미개방 장은 준비 상태 분리 |

R0 후 독립된 자산 디렉터리/family는 병렬 저작 가능하나 같은 캐릭터 .blend/GLB와 공통 exporter/manifest/rig/HPX 계약에는 동시에 한 세션만 쓰기 소유권을 갖는다. 최신 원천을 동결하고 통합 변경을 조율한다. 새 family 첫 대표가 통과하기 전 다수 복제를 금지한다. 건강한 모델/클립은 보존하며 타 세션 최신 변경을 fetch/merge하고 무관한 수정·force push 금지. 미완 HPX/3D 장은 asset-ready와 runtime-verified를 분리한다. 정식 실행 주소와 기존 배포 방식 하나를 유지한다.

배치 보고서: inventory 변화·자산/clip/profile/권리/hash, 실제 재사용/신규/미완 수, 등급별 실제 triangles/primitive/본/채널, 독립 결함 기록·레퍼런스 및 정상 속도 영상, 해당 HPX 상태/판정/저장·성능 검증, 출고/asset-ready 분리. 이미지/영상은 기존 접근 가능한 artifact 규칙을 사용. 카메라·HUD·기예 수치/스토리·지형 본 작업은 별도 위임.

## 7. 원천 추적

- [기존 1~3막 campaign](../../../shared/data/campaign.json), [기본 도감 기록](../CHARACTER_CATALOG.md), [도감 참고 원화](../../../tools/character-catalog/references.json) · [기존 검수](../../../tools/character-catalog/reviews.json), [동적 다양화](../../../shared/runtime/monster-diversity-data.js), [몬스터 개편 roster](../../../shared/runtime/monster-rework-roster.js).
- [4막 world manifest](../../../shared/data/act4/world.parts/manifest.json), [4막 조수/폐선](../../../shared/runtime/act4-coast-maps.js), [4막 피날레](../../../shared/act4-finale-author.mjs).
- [5막 전반 조우](../../../shared/data/act5/encounters-early.mjs), [5막 후반 조우](../../../shared/data/act5/encounters-late.mjs), [6막 피날레 정본](../planning/act6-finale-20261125/HONRO-ACT6-FINALE-REVISED.ko.md), [58장 구판 소유자 원문](https://github.com/sys8994/honro/blob/44424c083cd3664c15bc21e29cffa67f4ff52626/shared/runtime/stage58-owner.mjs), [59장 구판 소유자 원문](https://github.com/sys8994/honro/blob/44424c083cd3664c15bc21e29cffa67f4ff52626/shared/runtime/stage59-owner.mjs), [6막 actor catalog](../../../tools/actor-forge/catalog.mjs).
- [NPC 초상 설정](../../config/npc-portraits.json), [현재 3D manifest](../../../topview/assets/characters3d/manifest.json), [CHAR-HPX 보고서](WORLD_3D_CHARACTER_HPX_REPORT.ko.md).
 
주의: 이번 계획 조사는 1~3막 초기 배치, 4막 주요 실제 코드, 5~6막 조우/배역·최종 스토리 원천, 현재 3D manifest의 직접 확인이다. 4막 분할 전체 world 복원 및 60장 fresh runtime 전수 스폰/조건부 경로 census는 R0에서 실시한다. 예산·등급·제작 순서는 제안이며 확정 설정/기존 게임 규칙과 구별한다.

구판의58/59 실행 소유자는 정식 Full3D 앱의 활성 진입점이 아니며 폐기된 구현의 읽기용 근거는 고정SHA를 사용한다. R0는 기존 설정·실제 조우/동적 source와 현재 모델의 대응을 확인하는 후속 제작 준비이고, 구판 실행 경로·CI·pilot을 다시 활성화하는 과업이 아니다.

## 8. HAND-LITE — 네 주인공 손 결함 재수정 (2026-12-07)

**사용자 승인 계획 `d92f853`.** 기존 미니맵/Fog 수정 master `bad11cfd`를 보호한다. 기준은 착수 시 최신 master와 네 주인공의 실제 원천이다. 보존 브랜치 [`codex/honro-m1-hands-paused-20261207` / `9843c205`](https://github.com/sys8994/honro/tree/9843c205603506685f564f03d362ffa40bd729a6)의 [손 저작 보고](https://github.com/sys8994/honro/blob/9843c205603506685f564f03d362ffa40bd729a6/game/docs/topview/WORLD_3D_HAND_MINIMAP_ZOOM_20261207.ko.md)를 필요한 부분만 확인한다. 해당 브랜치는 완성본이 아니다. 설오 bind/웨이트 결함과 정상 MPFB 손 후보, 휘겸 발도/납도 교정, 소단 소환/착석 교정, 담허 Run/RunStop02 잔여 과굴곡(보고 약 100°/98°)을 진단 근거로 쓴다. `author_hands.py`의 전체 NLA 전 프레임 재저작은 이번 방법론에서 제외한다. 당시 모델 196개 클립을 반복 bake한 범위와 병행 모델 교체에 따른 재작업을 재발시키지 않는다. 후보가 실제로 좋은지 대표 자세에서 확인하고 좋은 원천만 선별 이행한다. 전체 브랜치를 병합하지 않는다.

| 단계 | 작업 및 종료 조건 |
|---|---|
| HL1 설오 파일럿 | 실제 현재/보존 후보의 중립 손·대표 활 자세를 비교하여 정상 메시/웨이트/본을 선택. §7.4의 손목+엄지+네 손가락 그룹 제어 및 Relaxed/Open/Grip/(필요 시 Hook)만으로 대기·이동·조준/발사·휴식 대표 자세를 정상화한다. 기존 반복 보정이 원인이면 대체한다. 파일럿이 기본 오류 없이 실제 게임에서 읽히고 관련 기능이 유지될 때 다음으로 진행. |
| HL2 다른 세 인물 | 휘겸의 발도/납도, 담허의 지팡이·Run/RunStop02, 소단의 방울·소환/착석 등 알려진 결함과 양손의 대표 이완/그립/펴기를 확인한다. 정상인 부분은 보존하고 문제 있는 부분만 공통 규격으로 수정. 담허는 보행 보존 분기와 지팡이 지지 보정이 손목을 꺾는지 분리하고 팔/그립을 조정하되 보폭·접지를 유지한다. |
| HL3 통합·발행 | 실제 출고 GLB/manifest/원천/필요한 소켓만 갱신. 기존 HPX/장비/발사/시전/검술 접점·자세 복구·보행 관련 회귀와 최종 대표 실제 게임 화면을 확인. 네 인물의 기본 오류가 해결되면 공식 빌드·master/Pages 적용 및 최신판 부팅 확인. 이미 고친 미니맵/Fog/휴식터·외형 및 병행 작업은 보호. |

제작 제약: 한 캐릭터씩 진행하고 .blend/GLB의 쓰기 소유권을 고정한다. 기존의 다섯 손가락 외형과 본/소켓 호환은 가능하면 유지하며, 제어만 그룹화한다. 손가락별 고급 IK/충돌 최적화/새 프레임워크, 개별 프레임 오프셋 추격, 정상 몸체·얼굴·보행 및 전체 클립 재저작을 금지한다. 필요한 기존 자산/도구로 최소 키포즈·보간을 구현한다. 변경된 클립만 bake하며 공통 구조 변경이 불가피하면 기계적 재사용/일괄 내보내기는 허용하되 전체 클립별 새 저작·전수 렌더를 하지 않는다. 대표 검수는 실제 카메라와 손의 기본 오류를 읽을 최소 확대/연속 구간으로 충분하다. 미세 디테일은 수락 조건에서 제외한다. 기본 오류가 남으면 두 차례 국소 개선 후 더 단순한 방법을 채택한다. 그래도 남으면 해당 자산만 보류하고 원인·병목·잔존 결함을 보고한다. 완성되어 독립적으로 안전한 자산은 분리 출고할 수 있다(공통 의존성 정합 필수). 미완성 후보를 정상 출고로 표시하지 않는다.

최종 기록: 캐릭터별 실제 기본 오류·수정·대표 검사·관련 기능 검사·잔존 문제 및 출고 SHA. 고유 원천과 필요한 테스트를 Git에, 최소 원시 시각 근거는 기존 `_local/`에 둔다. 불필요한 새 검수 체계와 장별 전체 플레이는 제외한다.

### 8.1 적용과 검수 기록

- **HL1 설오.** 손 메시·웨이트와 손가락 바인드를 교체했다. 엄지와 네 손가락에 이완·펴기·그립·시위 걸기 자세를 적용하고 궁술·공중 동작의 문제 구간만 팔 곡선을 옮겼다. 정식 GLB로 대기·이동·충전·발사·회복·공중 자세와 실제 1막 1장 주막 대화와 출발 초입의 활 집기를 확인했다. 기존 활 접점·발사 원점·좌면과 발 접지 계약을 검사했다.
- **HL2 휘겸·담허·소단.** 휘겸의 발도·납도에서 팔과 칼·칼집 소켓을 맞췄다. 담허는 달리기·정지의 지팡이 손과 진목·호리병 손을, 소단은 소환·착석·공중의 방울 손과 빈 손을 교정했다. 정식 GLB의 양손을 여러 방향에서 독립 검수하고 기존 검술·시전 소켓과 보행·달리기 접지를 표본화했다.
- 이전 중단판은 손 바인드와 선택한 팔·장비 곡선의 출처로 사용했다. 현행 편집 원천은 각 인물의 `art/characters3d/<id>/<id>.blend`이며 [손 자세 적용 도구](../../../tools/character-pipeline/hand_lite.py)는 손가락 그룹 키와 이전 곡선을 옮기는 용도로만 쓴다. 네 인물의 전 클립 렌더링이나 전체 플레이는 수행하지 않았다.
- **HL3 기술 판정.** 네 인물의 클립 목록과 보행 manifest를 기존 값과 대조했다. 담허 달리기의 지팡이 접점 최대 오차 11.7mm는 기존 20mm 허용치 이내다. 궁술·HPX·모델 identity·발행 보존 집중 검사 57개, TypeScript 검사와 공식 빌드가 통과했다. 식별 가능한 대표 자세에서 출고를 막는 손 결함은 발견하지 않았다. 주막 기립 후반은 소프트웨어 렌더링 확인 중 제한 시간에 도달해 화면으로 확인하지 못했고 자동 회귀에서 좌면·활 접점과 자세 복구를 검사했다.
