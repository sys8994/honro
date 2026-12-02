# 혼로 Full 3D — CAVE-1: 2막 동굴 공통 인프라 및 구현 계약

> **CTE 연계 유의 (2026-12-02):** [CTE 총괄](WORLD_3D_CTE_PLAN.ko.md)에서 신규 연속 절대고도·혼로 전용 에디터를 결정했다. 아래 CAVE-1의 HTE/Tiled 전제는 현 구판/독립 동굴 작업의 기준이며, 실제 2막을 CTE로 저작할 때 충돌하는 규약만 별도 조정한다. CTE1~3은 1막 대상이며 일반 복층·천장/동굴·낙사 신규 정책을 범위에 추가하지 않는다. 진행 중인 CAVE-1/ART-A2/MAP-A2 작업을 중단하거나 덮어쓰지 않는다.

작성 2026-12-01 KST. 상태: 사용자 요청에 따른 상세 설계안. 구현/배포 전. CAVE-1/ART-A2/MAP-A2는 이번 작업의 구분명이며 기존 로드맵 번호를 변경하지 않는다.

## 0. 범위와 선후관계

목표는 2막(글로벌 장 11~20)의 Full 3D 구현에 필요한 최소 공통 기술을 **먼저** 제공하는 것이다. [1막 M3.5 통합 상태](WORLD_3D_STATUS.ko.md) 기준 실제 01~10장 MAP-3, 공용 XYZ 기예, ART-A1, 허공터, 판본/압축 패킷이 존재한다. 최신 master와 실제 동시 진행 브랜치를 시작 시 확인한다. 조회 기준 통합 런타임 c88b8403b6163c629dd6ed497b968c69a238d4fe, 이후 검수/계획 커밋 존재. 이 명세는 아직 2막 신규 원천/TMJ/코드를 수정하지 않는다.

- 메인(CAVE-1): 기존 Tiled/컴파일러·XYZ 전투/이벤트 및 카메라를 활용해 공통 인프라와 한 검토 전장을 구현. 2막 캠페인 실제 어댑터에 필요한 계약/대표 구현을 제공. 기존 1막과 진행 저장 보호.
- 미술(ART-A2): [별도 제작 명세](WORLD_3D_ACT2_ASSET_PLAN.ko.md). 동굴 표면/심연/개구·다리·생활 시설·잠운사·석불·묵종과 작동 부품. 모델/재질/표시 검토판, 실제 치수·접점·소켓·원본/카탈로그 인계. 전투/저작 스키마 소유권은 메인.
- 맵(MAP-A2): [11~15 상세](map-design/ACT2_01_05_MAP2_DETAIL.ko.md), [16~20 상세](map-design/ACT2_06_10_MAP2_DETAIL.ko.md). 공통 기능을 선별 적용하여 실제 원천/패킷/배치/목표/장간 연결/컷신 제작, 순차 검수. CAVE-1/ART-A2의 진행 중 파일을 덮어쓰지 않는다. 메인 통합/Pages 배포는 별도 승인. 계획은 세션의 시작 지시용이며 자동 실행/병합 승인 아님.
- 우선 읽기: [공통 맵](WORLD_3D_MAP_DESIGN.ko.md), [M3.3](WORLD_3D_POST_M3_PLAN.ko.md), [3D 제작](WORLD_3D_PRODUCTION_SOP.ko.md), [Tiled](PRODUCTION_SOP.md), [기예](WORLD_3D_SKILL_REDESIGN.ko.md), [탄도](PROJECTILE_FLIGHT.md), [컷신 SOP](WORLD_3D_CUTSCENE_SOP.ko.md), [UI](WORLD_3D_UIUX_PLAN.ko.md), [정량 v3](../planning/new-version-20261106/HONRO_40_STAGE_CRITERIA_v3.md), [2·3막 스토리 개정](../story/HONRO_ACT2_ACT3_REVISION_AGENT_SPEC_v1.0.md), [스토리 바이블](../story/HONRO_FULL_STORY_BIBLE_v1.0.md), [실제 narrative](../../../shared/data/narrative-current.json). 기존 live objective/step/actor/scene/후처리 및 revision이 오래된 정량·구판 스크립트보다 우선. 충돌하면 의미를 보호하고 차이 기록.
- 사용자 최신 결정: 인간이 묵종을 의도적으로 비밀 이송한 사실·운송 기록·인양축을 통한 구조 가능성 입증은 보존한다. 물리적으로 완결된 대종 운반 통로/운반법은 요구하지 않는다. 당시 어그러진 이치를 제한적으로 활용했을 가능성은 열어두되 극중 인물의 지식이나 확정된 정사로 새로 선언하지 않는다. 자동 이송/자연 순간이동으로 사건 책임을 바꾸지 않는다.
- 장소는 여러 독립 공동+연결굴, 15(2-5)만 좁고 낮은 S/지그재그 Passage. 18(2-8)만 비대칭 반나선/편측 지그재그 하강. 나머지는 단일값 지면+의도된 계단/경사, 진짜 복층은 꼭 필요한 교량 하나의 예외. 심연은 접근 불가능하며 깊이와 안개가 핵심. 무명사 수준의 뒤틀림은 앞당기지 않는다.

## 1. 최신 소스 확인 및 공통 계약
| 실제 소스 | 확인된 기반 / 부족한 부분 |
|---|---|
| topview/src/install.mjs | map3Stages=[1..10], 판본 선택, gzip 지도/충돌 및 준비. 11~20 신규 XYZ 선택·재시작/이어하기 별도 확대 필요 |
| topview/src/campaign-field.mjs | prepareMap3/projectBattle의 구판 배우·앵커 대응, 증원/호송 전용 어댑터는 1막 사례. 2막 목표/terrain/dynamic sites를 단순 삭제하고 좌표 warp하면 안 됨 |
| topview/authoring/terrain.py | Elevation(-1 void), Material, Connector/Waterfall, Doodad, Zone/Anchor/Actor/Spawn/Trail/Escort. bridge 같은 L 양끝, 물/void 교차 조건, 일부 겹침 금지. 실제 공간 좌표 모드와 현재 Tiled extension 확인 |
| topview/authoring/world3d.py | tops L>=0, 낮은 면에서 높은 footprint 제거, 빈 exterior에 valley landable 생성. 심연을 이 경로에서 배제해야 함. bridgeSupport/교대·접지/고정 수위와 Minor 보호 사용 |
| topview/authoring/world3d_collision.py; topview/src/world3d-collision.mjs | 삼각형 XYZ sweep, kind/id/landable 및 support(x,y,ceiling,accept), 기존 deck/rail/pier. 복수 실제 표면 수용 가능. 아래 보행 및 동적 충돌 갱신은 검증 필요 |
| topview/src/world3d-coordinates.mjs; terrain.mjs; engine.mjs | atlas/실제 XY·L·support 변환, link 첫 일치 우선, 평면 walk/route/landing/free, canDrop false. 다층 보행·낙사 자동 지원 아님 |
| topview/src/world3d-view.mjs | 자유 카메라, fieldHit/sweep/fieldLanding/pick. 가려진 천장/교량 표시 선택과 물리 ray를 분리할 필요 |
| topview/src/world3d-combat.mjs | 실제 XYZ 기예/actorWorld/supportUnder/connectedSupport/피해·착지. 1막 통합 이후 공용 범위 확대, 2막 H2 기예/동적 목표는 개별 확인 |
| shared/runtime/act2.js, act2-content.js, act2-pacing.js, evidence-quests.js, route-branches.js, stage18-bell.js | 실제 active steps, hold, wave, 비살상, 증언, 동적 종, route 12/15→다음 장 A/B, 저장. legacy 높이·접근·공간 검사 및 동적 상태를 XYZ로 연결. 기존 사용자 승인 최신 개정 우선 |

기준 H=1.5L+h, 1.6m 셀, ±.25m/0.05m 제어점, 인접 .15m 및 동일층 경사 약 10°, atlas 투영 보정 1회. 지면은 기본적으로 단일값이고 실제 mesh/collision/support 공통. 물리 XY/Z(m), Three 경계 (X,Z,Y). 모든 제안 이름/속성은 아래의 의미 계약으로, 현행 naming/schema에 맞게 최소 조정 가능(실제 필드와 대응표 필수). 저작 원천은 기존 Tiled/빌드이며 새 포맷·에디터·범용 NavMesh·절차 생성기 금지.

## 2. C1 — 동굴 공동/통로, 실제 천장과 Cutaway (필수)

- 공동은 기존 Elevation/Material/Minor/Connector로 작성. 보행 가능한 바닥과 비보행 암벽/상부는 구분. 기존 -1을 동굴 외부의 암체 경계에 무조건 쓰지 않는다. solid cave rock와 열린 abyss의 구분 필요. 동굴의 경계는 실제 측벽·충돌, 암반 뒤에 가짜 이동면/바깥 계곡이 없어야 한다.
- 새 최소 저작 후보: 기존 Zone/객체 속성으로 cave 영역(geometry polygon), 선택적 Ceiling polygon+clearance 또는 절대 Z/프로파일, wall opening/암반 구역. 실제 중첩/우선순위가 명확하고 계단 접합에서 최저 여유 높이·배우 캡슐/큰 적/비행 검사. 고저차별 천장 z는 local floor+clearance 또는 넓은 공동의 지정 절대 높이. 천장이 낮아지는 경계의 실제 메시·측면·충돌에 틈 금지. 석주/종유석은 비보행 표시 또는 실제 차폐 envelope, 필요시에만 충돌. 천장 윗면 landable=false.
- 일반 주 전투 공간의 주요 최고 사격대 위 15~20m, 동굴마을 15~25m, 묵종은 최고 사격대 기준 15~20m 이상 및 안착면 기준 약 39~48m 후보. 수치는 실제 SKILL 최댓값/성장/장비/예측과 검증. 15만 통로 폭 2~5m, 여유 높이 2.8~5m, 교전 턱 6~9m 폭/5~8m, 소수 고천장 사격 포켓 8~12m. 고각을 모든 공간에서 무력화하거나 필수 목표에 특정 장착 기예를 요구하지 않는다.
- 표시: 카메라에 가까운 천장·전면 암벽 구역을 필요한 만큼 hide/짧은 fade. 멀리 있는 벽/상단/암굴 입구와 천장 일부 남김. 메시 구역 분할 기반, 실시간 CSG/전체 반투명 금지. 카메라 yaw/pitch/줌 유지; active/target/조준 위치의 가시성 확보. 물리(실탄·예상·AI·VFX)에서는 숨긴 천장도 계속 충돌. 실제 첫 접촉이 숨긴 천장인 경우 작은 접촉 표식 및 근처 윤곽/짧은 표시; 가림으로 거짓 착점 금지.
- 선택 레이와 물리 레이를 구분. 표시에서 제거된 천장/벽은 선택 ray에서만 제외하되 실제 다른 보이는 장애물, 적법 지지면/층을 판정. 카메라 자체는 실제 지면 관통 방지와 잘려 보이는 암반의 일관성 보장, 카메라가 천장 밖에 위치하는 것은 cutaway 설계상 허용. 투사체 sweep은 동일. 15의 좁은 S자와 층 변화에서 모바일까지 1회 집중 확인.

## 3. C2 — Abyss/심연 (필수)
- 기존 Elevation L=-1/void 및 blockedWater의 통행 불가 의미를 재사용한다. 단, 물과 심연의 표시·물리·사건은 분리한다. 기존 valley/exterior/apron/수면 생성에서 abyss와 비보행 암체 제외, 실제 구역에 ground/landable/support를 생성하지 않는다. 맵 외곽으로 확장된 심연도 동일.
- 지면 상단 실제 H(s)와 기존 가변 높이 절벽 단면에서 아래쪽으로 20~30m 이상 시각 연장(깊이 파라미터는 저작/Look, 기본값을 둔다). 실제 side collision/법선은 필요한 낙하 범위·포격 위치까지 일치. 실질 무한 깊이/전체 고해상도 메시 금지. 최하단은 숨은 렌더 경계/유효 세계 경계로 처리하고 가짜 평면 착점이나 수면 피해/VFX 금지. 안전 비행 예산/소거는 기존 정책, type B 시간/거리 해소도 기존 기예 의미. 빈 공간으로 가는 일반 탄을 보이지 않는 평면으로 반사시키지 않는다.
- 표시/안개: 깊이 기반 명암, 1~2개 낮은 비용 안개층 또는 기존 shader 확장. 본 전투 표면을 덮거나 화면 전체를 붉게 만들지 않는다. 13 자연 청회색, 14~15 중성, 16 미세 자주, 17~18 저채도 적갈/암홍, 19 약해짐, 20 자연광. 붉은 심연은 물리 오류 그 자체라고 확정하지 않는다. 자유 카메라 저각/고각에서 메시 끝, 안개판 모서리, 바닥 노출 금지.
- Tiled: 기존 -1 폴리곤 + 최소 선택 속성(예: abyssDepth/Look profile), 단순 void 표본과 cave solid boundary 구별. validator가 실재 교대/출입구와 심연 주변 보행/스폰/필수 목표가 겹치지 않음을 검사. 기존 1막 void/물/외곽 unchanged.

## 4. C3 — 교량 두 유형 및 제한적 복층 보행 (필수)
A. 심연 횡단교: 기존 bridge와 같은 L 양단, 아래는 nonlandable void. 길이/폭에 맞춘 deck/rail/교대/장선, 필요 없는 물속 중앙 교각 대신 현실적 지지 파트/가벼운 매달림 외형. 실제 통행 폭·상판·난간을 공유한다. 17의 아득한 심연. 현재 bridge skin별 고정치/교차 검사 확인; geometry에 맞춰 실제 크기 조정, 공중에 떠 있는 가짜 상판·발점 금지.

B. 하부 보행교: 18의 중간 암단 양끝에 **하나** 우선 구현, 필요하면 14의 피난교를 일반 동일 L 교량으로 유지. 같은 XY의 아래 지면을 제거하지 않는다. 하부 유효 지면/상판 간 기본 높이차 4.5~6m 이상(실제 난간/보강재/배우·사격 여유 확인), 폭 2.5~3.5m, 양단 같은 L. 저작 후보 기존 Connector kind=bridge + allowUnderpass=true + 기존 skin, 실제 양단 L/하부 clearance를 검사. bridge가 water/void만 가로질러야 한다는 현 검사를 이 명시 옵션에만 예외화, 모든 일반 Elevation 중첩 금지 유지. 컴파일러가 deck과 하부 ground를 별개 support id로 보존, 표면의 렌더/충돌/landability 일치.
- 최소 보행 확장: 먼저 현 atlas에서 실제 L별 좌표가 구분되는 사례를 검증하고, 모호한 곳만 지면/bridgeId support 식별을 명시해 actor·이동 목표·spawn·이벤트·저장·AI 경로에 전달. 바닥 경로와 좁은 교량 경로, 양끝만 연결되는 접속점. 교량 측면에서 순간적으로 상판으로 붙거나, 하부 통과 중 상부 인물과 수평 충돌/목표 완료가 일어나지 않음. 기존 평면 경로를 재사용하는 제한 graph/층 키로 해결, 범용 stacked terrain/navmesh 금지. 비행체/도약·진목·소환은 현재 물리/기예 계약 준수. 기존 stage-specific movement를 가짜 snap으로 우회하지 않는다.
- 가림: 활성 배우 아래에 있을 때 해당 상판만 필요시 fade. 선택 가능한 지지면을 명확히 보여줌. 필요하면 가까운 한 개 후보의 명시 전환을 최소 UI로 검토하되 기본은 기존 camera/피킹. 실제 화살/반사/폭발/급락시/검술/장판 차폐에는 fade 영향 없음. 상판 아래 적은 옆으로 날아가는 탄에는 맞고 위에서 수직으로 상판을 관통하지 않는다(특정 기예의 기존 투과 예외 유지).
- 교량 위/아래 동시 적·아군, 양 방향 통행·AI·저장, 상부 교대·하부 경로·높이로 구별된 spawn/target, 교량 위→노출된 하부 표적·아래→deck 충돌·옆사격·보존된 반탄파 정책을 실제 검증.

## 5. C4 — 심연 추락 및 안전 (국소 기능)
일반 이동·자동 경로는 심연 경계에서 정지한다. 기존 canDrop=false, blockedWater/slide 때문에 강제 이동도 기본 차단됨. 사용자가 희망한 공격에 의한 추락은 17의 지정 난간 없는 구간에 한정된 새 물리 정책으로 검증한다. 18의 일부 승인 지점에 재사용 가능. 명확한 실루엣/위험 표시, 넉백 방향 및 실제 접촉/지원표면 검사. 일반 보행·회전·카메라 가림·미세 지형 때문에 추락하지 않는다. 난간은 실제로 밀림을 막고, 경계를 넘는 기존 강제 이동만 추락. 같은 XY 하부 유효면이 있는 교량은 실제 지원표면/착지를 검사(심연 낙사와 분리). 소단/비행 배우 및 필수 목표/호송/보스 등은 원래 의미 보호. 초기 추천 정책(사용자 수치 미확정): 아군 최대 HP 15% 피해(최소 HP 1, 별도 수치 승인 전 검토값), 마지막 안전 support/가까운 적법 지점으로 복귀; 일반 적은 동일 판정을 우선 적용해 밸런스 확인. 필수 대상의 무단 추락 즉사·보상/승리 우회 금지. 낙하 자체를 본편 보스의 핵심 조건으로 만들지 않는다. 구현 비용/부작용이 크면 안전 경계 보존하고 국소 추락 미완을 명시, 가짜 구현 금지. 3막 7장의 특수 서사 낙하 이벤트가 일반 낙사보다 우선해야 한다.

## 6. C5 — 공간 연결점(Spatial Gateway)·이벤트·장간 상태
기존 Anchor/Actor/Spawn/Zone/route + cutscene/event 소유자 활용. 별도 Gateway 엔진이나 오픈월드, 실시간 스트리밍 불필요. Tiled에서 현재 layer/객체 이름+필요 속성(진입/출구 방향, support, 반경, 짧은 접근 경로, event 참조)만 추가. 모델의 입구 실제 2.8~3.5m 여유(대표 3m)·폭/접점·내부 2~4m short stub, 장식용 막힌 문과 실제 상호작용의 판정 구분. 일반 입구·다리·내려가는 계단은 동일 역할을 갖는다.
- 이전 출구↔다음 진입: 공유 연결 ID, 형상/재질/방향 및 지리 관계, 다음 장 기존 조건의 실제 동선. 대종/호송/필수 서사 종료를 출구 추가로 무단 연장하지 않는다. 필요할 때만 기존 arrival/reach/route 활용, 그 외 실제 cutscene 이동·암전·기존 승리/정산. route-branches.js는 12/15/29와 A/B 다음 장에 제한; 12→13,15→16 기존 선택·다른 진입/배우 변형/대사, same support/실제 거리·조건·한 번 인계·retry/continue 유지. 다른 층/벽 너머의 XY 근접만으로 완료 금지.
- 증원은 실제 굴/길목의 spawn, 안전 행동 경계와 예고, 유한 기존 wave count/role/trigger·동시 행동 상한, 실제 초기 이동, 점유/막힌 지점의 기존 대안. 적들이 막힌 암반에 생기거나 맵 중앙에 팝업되지 않게. 모든 문이 증원 차단 장치인 것은 아님.
- 발견/선택 서사는 같은 맵의 접근+기존 이벤트로 충분. 1회/보상 소유/저장/재도전 정책, 필수 진행·스토리 공개 순서에 영향 없음. 보이는 닫힌 문·장식과 상호작용 가능 구분. 초기 2막에서 별도 히든 스테이지 런타임은 제작 범위 아님(후보만, 승인 후 정규 장 완료 뒤 단방향 분기/합류부터). 1막 완료판 무단 변경하지 않으며 공통 자산과 계약을 이후 막에 재사용.

## 7. C6 — 수문, 장치, 묵종 및 Act2 런타임 XYZ 이행 (필수)
현재 실제 act2.js, stage18-bell.js, evidence-quests.js, route-branches.js, act2-pacing.js, 활성 Workshop/narrative/후처리의 revision별 계약을 감사하고 장별 대응표 작성. 기존 XY 목표/사이드뷰 y축·terrainRect·같은 층 근사·top·hold/rescue·escort·회복·비행·적 생성/행동 조건을 actual support/XYZ로 이행. 공용 1막 어댑터/이벤트·actor/quest target/owner/비살상 판정 재사용. 실제 현행 H2CART/PICK/WATER/STONE/RESONANCE/ECHO/HOIST/KEEPER, 보스/정예/영체 전용 정책·실제 모델/리그·AI/능력·보상 유지, 누락된 XYZ 비행/적 표현은 현행 기예 policy에 최소 추가. 기존 방위각+충전 조작, VFX 최신 branch/통합 사용. 적 체력/공격/행동/XP를 임의 일괄 증감하지 않는다.
- 13 석공/잠긴 문: 실제 비살상 혼 분리·안전 이동, 석문 빗장/열림 상태와 실제 충돌·가시화. 14 주민의 혼 분리/보행/피난교/hold-refuge, 최신 활성 주민 수/행동 순서 유지. 일반 암굴은 새 실내 게임 구현 불필요.
- 15 수문: 기존 하층 선택 배수 vs 고지 우회. 물에 잠긴 L0 마른 발판을 원천에 저작. 수차 정지/조건·수문 열기 후 **실제** 수위/마스크/landable support/가시화/피킹/경로 갱신. 가장 간단한 wet/dry 두 결정론적 authored state + 동일 revision/상태별 packet 또는 현행 동적 구역 갱신 활용, 전체 전장 재생성/CFD/연속 유체 불필요. 중간 연출 중 물리 상태 전환은 안전 경계에서 atomic. 잠긴 바닥으로 미리 이동 불가, 배수 후 통과, 우회 시 수차/배수 강제 금지, 같은 기록/분기 데이터 인계. 오래된 홈과 최근 도구 흔적 필수.
- 16 actual nonlethal/회복 이동, 증언·기록실/열쇠/afterEvidence 보존. 17 brace→repair/hoist/hold/notes 등 실제 활성 순서, 부품 단일 소유·실제 운반·회수, 안전 작업턱 및 증원. 안전 버팀목은 상태형 prop, 임의 동굴 붕괴/물리 시뮬레이션 없음.
- 18 대종/받침/고정구: stage18-bell.js의 현행 내려앉힘, sweep, warning/waiting/lowering/settled, 안전 행동 경계, 점유 검사와 회피, 병렬 hold-silence/upper-chain, clear-wards, leak, keeper 비살상 보존. 현재 shift가 legacy y에 delta를 적용함: 신규 XYZ 판에서는 실제 Z 하강·명시 소켓/위치, 로컬 dynamic collision/월드 ray/preview/target/표시 모두 동일 pose; 정적 terrain packet에 움직이는 종의 오래된 충돌을 동시에 남기지 않는다. 실제 종의 큰 bronze body, lip/swept envelope, 안착 지면/하부 통과 공간, moving region과 guard/cargo 안전. 필요한 경우 기존 상태 판본을 유지한 단순 rigid translation+좁은 충돌 인덱스 업데이트. 종 자체는 피해 대상 아님; 고정구 및 실제 과녁 ID, 보스/혼 별도. 그래픽 모델과 기획 크기 달라도 collision/actor 소켓 일치.
- 이상현상: 기존 스토리 명세 A2의 최초 비핵심 실제 플레이 투사체 쏠림/소실 단 1회. 기존 활성 구현 여부부터 조사. 필요한 경우 명확한 안전 행동 경계/한 번 플래그/시도 비용 및 대사, boss 필수 타격과 클리어를 해치지 않음. 이후 좁은 구역의 전조·예측과 실제 동일한 field 또는 명확한 예측 불확실성. 무한 투사체 무효화/전체 중력 변화 금지. 실제 normal terrain collision과 별도이며 19/다른 장에 누출 금지.
- 19 no combat/no turns/no enemies, 실제 장례·세 가족/혼(이름 없는 혼 포함) 자유 순서/천도진/퇴장/표식과 18의 settled pose/공간 공유. 비전투 기존 actor/대사/cutscene 진행을 XYZ로 연결. 20 호송 실제 발점·행렬/쉼터·부축/짐 전달/경고·정상 exit, 기존 주민 생존/안전 및 행렬 속도 보존.

## 8. C7 — 저작, 저장, 통합/성능과 전달
- 기존 Tiled/validator/build 재사용. 위 새 기능마다 최소 필드·단위·기본값·실제 예시 한 개, 명시적인 오류(지원 없는 교대, 낮은 천장/부품 겹침, 막힌 exit, void 위 지지면, 필수 소켓 누락 등). Tiled에서 실제 편집/저장/compile/재로딩을 확인하고 JSON만 하드코딩하지 않는다. 단일 정본: TMJ/저작+선별 동적 사건 → 패킷/표시·물리. 1막 geometry/RNG/판본 변형 금지.
- install의 현재 1..10 범위, stage별 gzip/prefetch/폴더 선택, 배틀/호송/이벤트/미니맵·HUD/카메라/상호작용의 11..20 이행 경로 설계. CAVE-1은 검토판/대표 stage adapter까지, 실제 11..20 신규 입장 전체는 MAP-A2+통합 후. 기존 XY Continue와 map3/Hybrid revisions 및 정확한 패킷 보존. 신규 XYZ 입장이 실패하면 오류로 보고하고 구판 XY fallback 금지. 새 저장에 stage revision+dynamic state(수문, 종 pose/elapsed/phase, actor support/bridge, route choice, event/파동 및 보상, 최초 소실, cutscene cursor)와 날아가는 XYZ 탄/난수 복원. 이후 새 revision에도 저장한 원천/payload 보존. 허공터 및 Workshop/구판 별도 보호.
- 환경 profile(자연광, 생활등, 법등, 심연, 묵종, 천도, 귀환)·실제 광원/그림자와 cutaway의 조화, 전투 표식/배우 최소 명도, 기존 사운드·구역별 짧은 잔향/물방울/목재/정적(가능하면 기존 audio). 새로운 오디오 엔진·Fog of War·모든 광원 실시간 그림자·임의 파괴 금지. 기존 VFX 이벤트의 실제 충돌점과 상판/천장/심연의 상태 일치. 신규 아트는 ART-A2로 인계.
- 성능: 공용 인스턴싱/공유 재질, 필요시 구역 culling; 장당 별도 패킷, 기존 gzip. 24인 대표 컬러 패스 약 300k tris 초기 기준(기존 SOP), 실제 가시/드로/패킷·충돌 비용 대조. 위험 기반 한 차례 대표 검사, 자잘한 수정마다 FPS 측정 금지. HW GPU/실기 미측정은 명시.
- CAVE-1 완료 조건: 기존 연목/1막에 손대지 않는 작은 시험 전장 하나(4개 암단·일반 높은 천장, 굽은 낮은 통로+실제 측벽, 20m+ 심연 및 단순 bridge, 별도의 짧은 underpass bridge, 2상태 수문, movable bell proxy/고정구, gateway 및 유한 spawn). 모델은 실제 충돌과 크기 맞춘 저비용 proxy 허용. Tiled 저작→compile→실제 WebGL 입력/조준/발사→상하/물/심연/천장·가림·피킹/route/AI·낙하·상태/저장 테스트. 17/18의 실제 활성 이벤트를 격리 대표 표본으로 연동하고 원본의 victory/defeat/skip/복구 의미 대조. 검토판과 실제 캠페인 테스트 구분. CAVE-1에서 모든 2막 지도 구현/보스 미술/통합을 완료했다고 주장하지 않는다.
- 원격 산출물: 새 인프라 브랜치 권장 codex/world-3d-cave1(최신 승인된 main 기반), 실제 코드·Tiled 예제·SOP 및 짧은 구현 계약/상태 WORKLOG, 화면/짧은 입력 시연 및 핵심 테스트 결과, ART-A2/MAP-A2가 사용해야 할 실제 스키마/소켓/지원 범위 및 미해결. 검증된 공용 변경만 commit/push. 별도 지시 전 master 병합/배포 금지.
