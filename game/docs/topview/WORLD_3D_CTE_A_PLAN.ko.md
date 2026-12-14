# HONRO CTE-A — Procedural Adaptive Terrain Compiler

- 2026-12-14 사용자 결정 기반 실행 명세. A1 완료, 후속 지시에 따라 A2 파일럿 구현·검증. A3 후속 지시 반영. 단계별 실측과 판정은 [실행 기록](WORLD_3D_CTE_A_EXECUTION.ko.md)에서 관리한다.
- 조사 기준 master: `3d7290dd05ecbe24d0af0061c928074fdd55a38c`. 착수 시 최신 origin/master 및 병행 작업을 재확인한다.
- 목표: 기존 1막 01~10의 모든 정식 HMAP을 AI의 개별 조형·튜닝 없이 같은 공용 알고리즘으로 자연스럽고 효율적인 비정형 XYZ 메시로 변환하고 실제 게임/에디터에 출고한다.
- 실행: A1(알고리즘) → A2(통합/파일럿) → A3(전 장 변환/발행). 각 단계는 별도 작업 지시로 착수한다. A1/A2는 격리 브랜치에 커밋·push하고 정식 맵/Pages는 유지한다. A3에서 최종 통합/발행한다.
- 상위 계약: [AGENTS](../../../AGENTS.md), [INDEX](../INDEX.md), [WORLDCRAFT](WORLD_3D_WORLDCRAFT_PLAN.ko.md), [MAP-DRAFT SOP §9.8~9.10](WORLD_3D_MAP_DRAFT_SOP.ko.md#98-surface--geological-refinement), [CTE](WORLD_3D_CTE_PLAN.ko.md), [CTE-X](WORLD_3D_CTE_X_PLAN.ko.md), [HPX](WORLD_3D_HPX_PLAN.ko.md), [배포](../RELEASE_OPERATION_GUARD.md), [저장](../CAMPAIGN_CONTINUITY.md). 이전 CTE-X와 WORLDCRAFT의 미술 및 물리 계약을 계승한다. 완료 시 실제로 확립된 규칙만 해당 정본 및 INDEX에 통합한다.

## 1. 목표와 금지사항

**Good Defaults, Intentional Overrides / LESS DETAIL, BETTER ART / AI-independent conversion.** 저작 방식(Heightmap, 브러시, 절벽 Drawing, 기존 수계·재질·키트, CTE-X Sculpt, MapPlan)은 유지한다. 최종 메시의 정점 위치·방향·밀도·삼각분할·자연스러운 경계는 컴파일러가 자동 결정한다. 새 맵을 만들거나 기존 맵을 재컴파일할 때 별도의 최적화 지시, 외부 AI 호출, 그림 평가 루프, 개별 스테이지별 튜닝 없이 동작해야 한다. 기존 사용자 의도에 따른 지형/지질 예외는 입력으로 보존하지만 CTE-A 전용 수동 최적화 예외는 만들지 않는다.

- AI는 **공용 알고리즘 개발/기술 검수**에 참여할 수 있다. 맵 변환 실행에는 AI가 필요하지 않으며 AI/사람이 정점·삼각형을 직접 작성하거나 개별 맵에 밀도, 오차, seed, smoothing을 조정하는 것은 금지한다. stage ID·좌표·특정 폭포에 따른 특례, 장별 메시/마스크 수작업, 후보 seed 미술 선정, 원천 맵 재조형을 금지한다.
- 자유 메시화는 기존 source를 대체하는 메시 편집기 또는 전역 가변 Grid 스키마가 아니다. HMAP과 기존 volume/body recipe가 정본; 비정형 메시 및 provenance/진단은 재생성 가능한 결과물이다. Grid는 저작·공간 탐색·캐시 등에 남길 수 있다. 실제 면의 경계는 Grid에 구속되지 않는다.
- 모든 지형에서 삼각형을 무조건 줄이거나 늘리지 않는다. 평지/완만한 사면/큰 암반 면/수직 평면은 단순화하고, 능선·곡률 변화·절리·동굴 개구·물가·낙수 경계는 실제 형상 오차에 따라 필요할 때 분할한다. 미세 재질 결은 기존 shader/normal에 맡긴다. 소스에 없는 디테일은 보간만으로 복원할 수 없으며 이미 검증된 profile/evaluator가 제공하는 디테일만 샘플링한다.
- 기존 WORLDCRAFT 산세·실루엣·절리·습윤/암질 구분, 배우/오브젝트 위치·ID, 캠페인 사건·공유 지리, 카메라·휴식터·전술 자유, 물성 및 30Hz HPX 계약을 보호한다. 실제 오류를 고칠 목적의 제한된 경계 복원만 허용한다. 임의의 지형 재설계, 길 만들기/길 막기, 그래프 기반 전술 강제, 새 물성 밸런싱, 지형 파괴·동적 지형, 전역 고밀도 voxel, 전체 유체 시뮬레이션/다층 수계 기능 확대, 새 렌더/물리 엔진, 새 범용 에디터, 외부 유료 서비스는 비목표다.
- 최종 구현은 단일 공용 생산 경로다. 임시 A/B 경로와 기존 발행 보존은 허용되지만 영구 이중 엔진, 렌더만 변경하고 충돌·수계를 낡은 형상에 두는 구현, 전 장 legacy fallback으로 완료하는 행위를 금지한다.

## 2. 현행 시스템 조사 및 대상 인벤토리

[WORLDCRAFT Surface 보고](WORLD_3D_WORLDCRAFT_SURFACE_REPORT.ko.md)는 groundSurfaceVersion=2와 기본 재질/키트 지질 생성, 기존 전 지도 갱신을 기록한다. 이전 CTE-X X5의 제한을 현행 규칙처럼 복원하지 않는다. [1막 완료 기록](WORLD_3D_WORLDCRAFT_ACT1_COMPLETION.ko.md)은 장별 사건·공유 지리·성능·저장 계약의 출처이다. 보고서의 실측은 당시 판본 결과로 현재 성능을 보장하지 않는다.

조사한 원천(각 `topview/editable/cte/act1-NN/final.hmap.json`; 정식 사건은 같은 폴더 campaign.json). 숫자는 실제 JSON의 grid, water 배열, terrain.cliffEdges, terrainBodies 배열의 원소 수이며 컴파일 면 수가 아니다.

| 장 | grid 간격(m) | W×H 셀 | 물 원천 | 명시 절벽 edge | terrainBodies | 국소 volumeSculpt 필드 |
|---|---:|---:|---:|---:|---:|---|
| 01 | .8 | 154×143 | 3 | 31 | 8 | 없음 |
| 02 | 1 | 88×110 | 2 | 39 | 10 | 없음 |
| 03 | .8 | 155×123 | 1 | 0 | 11 | 없음 |
| 04 | 1 | 100×97 | 0 | 0 | 13 | 없음 |
| 05 | 1 | 152×159 | 5 | 366 | 26 | 있음 |
| 06 | 1 | 146×100 | 2 | 0 | 31 | 있음 |
| 07 | 1 | 108×122 | 2 | 0 | 11 | 없음 |
| 08 | 1 | 152×104 | 1 | 0 | 12 | 없음 |
| 09 | 1 | 140×130 | 1 | 0 | 13 | 없음 |
| 10 | 1 | 140×130 | 1 | 0 | 13 | 없음 |

04 이외에는 auto hydrology가 존재한다. 09/10은 같은 지리의 일부를 공유하며 동일한 지리/암체/고정물 결과와 서로 다른 사건·전장·휴식터 계약을 유지해야 한다. 01~10 모두 terrainBodies가 있으므로 일반 지표만 최적화하고 끝내지 않는다. 타이틀 DSS, 허공터, 과거 draft/pre-rest/snapshot은 A3의 10장 실적에 넣지 않는다. 단 공용 기본값 변경의 영향으로 발행되는 다른 현행 입력은 정식 빌드/필요 대표 회귀로 보호한다.

| 현재 경로(topview/ 기준) | 이관·보호할 계약 |
|---|---|
| src/cte/map.mjs: cteTerrainTopology, cteWaterGeometry, buildCtePacket, protectedGround, builder.triangle, cteRevisionPayload | grid fan/void/cliff, 기존 source→surface/collision/fields, geometry revision, 지지·배치 및 편집 캐시 |
| src/cte/terrain-surface.mjs, terrain-finish.mjs, rock-surface.mjs, terrain-sculpt.mjs, environment-catalog.mjs | 현재 지형·지질 field, normal/crease, 재질 속성/가중치, embedded/scenic/closed bodies 및 국소 CSG |
| src/cte/water.mjs, hydrology.mjs, flow-boundary.mjs, waterfalls.mjs | half-cell 소유와 인접 관계, wet polygon/depth/flow, 자동 유출구와 낙수 curtain/impact, 수계 ID·보호 경계 |
| editable/cte/act1-05/worldcraft.mjs | 연속 하천 축과 tier 함수가 셀 중심의 label과 X/Y cliff edge로 양자화되는 실제 원인. 역사적 스크립트 전체를 재실행해 현행 HMAP을 덮지 않는다. |
| src/world3d-collision.mjs, src/cte/movement.mjs, HPX/탄도/AI 소비자 | 실제 XYZ 삼각형과 다층 support/solid/sweep. 공간 hash bucket은 실제 정점 위치를 강제하지 않지만 큰 면의 AABB 중복 비용을 확인한다. |
| editor/terrain-edit.mjs, editor/editor.mjs, editor/viewport.mjs, editor/waterfall-fit.mjs, landform-presets.mjs, terrain-kit.mjs | 기존 편집 동작, hit→원천 매핑, 공통 recipe, 저장·Undo/Redo/F5·draft compile |
| tools/build-cte-campaign.mjs, src/cte/campaign-pilot.mjs, src/cte/editor-playtest.mjs | 실제 final HMAP/campaign→packet/rest/binding revision→정식 게임/편집 F5, 전체 공식 빌드 |

05의 스크린샷상 톱니형 폭포 lip은 grid cliff와 auto hydrology의 경계 추적에 의한 것으로 강하게 지지된다. 어두운 삼각형 노출은 지형 교차·낙수 분할·가림 등 원인을 실제 packet/대표 렌더에서 확인해야 한다. 원인이 미확인인 상태로 셰이더나 VFX로 숨기지 않는다.

## 3. 공통 알고리즘 설계

### 3.1 소스와 계산 파이프라인

기존 HMAP/재질/키트/CSG → 원천 evaluator 및 의미 경계 추출 → **형상 복원(필요한 경계만)** → constrained adaptive meshing(지표/3D body) → 공통 지형 surface graph → 수계 계산/물 surface·fall 생성 → 물/지형 공통 경계·접합 검증 → 기존 packet 발행(render/collision/material/support/ID/revision).

기존 수계가 만드는 wet/flow 보호 정보를 초기에 이용할 수 있다(기존 half 기반 예비 계산 또는 보존된 원천 mask). 단 A2 최종에서는 변환한 지형의 동일 surface를 기준으로 수심, flow, outlet 및 충돌/이동 의미를 다시 확정한다. 기존 wet topology를 그대로 둔 채 최종 geometry만 변경하지 않는다. 반복이 필요한 경우 한정된 재계산·종료 조건을 두고 전역 반복 solver는 피한다. 원래 지형 evaluator와 최종 메시를 분리하고, 동일 입력/시드/버전이면 실행 환경 내 stable ordering과 canonical vertex/edge/provenance로 동일 결과를 만든다. 편집 preview는 빠른 기존 작업 표현을 활용할 수 있으나 commit/F5/export/정식 build는 같은 canonical compiler 결과이다.

### 3.2 Shape reconstruction — Grid aliasing 제거

- 신규 Drawing·절벽·수계 프리셋은 기존 사용자 입력의 world XY stroke/continuous curve 또는 기존 recipe의 경계 함수와 의미(상류/하류, 좌/우 팬, hard corner)를 양자화 전에 보존한다. 정점 선택은 숨은 알고리즘이다. 스키마 확장은 필요 최소만, 기존 HMAP은 입력으로 계속 읽는다.
- 기존 1막 맵은 HMAP topology의 cliff edge chain, split fan, void, water regions/outlets, terrainBody/CSG 및 보호 객체에서 특징을 **일반적으로** 추출한다. 연속 원천이 확실하게 존재하면 그것을 재사용할 수 있으나, 단일 장용 역사 스크립트를 별도 메셔로 실행하거나 소스 재생성으로 최신 편집을 소실시키지 않는다.
- 직선/완만한 곡선의 규칙적 계단형 패턴은 체인 단순화 + bounded curve fitting(예: RDP/orthogonal fit, 제한적 spline)으로 복원한다. 단순한 라플라시안 평균이나 모든 모서리 smoothing은 금지. 끝점·교차점·의도된 hard corner·폭/수위·좌우 단차·인접 경계와 구조물·필수 사건/지지면은 고정 또는 엄격 제한한다. legacy 격자만으로 원래 곡선은 유일하게 복원 불가하므로 불확실한 구간은 보수적으로 유지하고 이유와 길이를 진단한다.
- 복원된 곡선을 오차에 맞게 sample하여 constrained edge로 삽입, 상류/하류 patch와 cliff wall을 같이 재삼각분할한다. 수직 단차는 XY가 같아도 별도 Z fan/vertex로 유지하고 방향/표면 ID 보존. 외곽 접합 vertex를 canonical 공유하며 T-junction/구멍/중복/교차 금지. 기존 물가 smoothing의 hard guard는 무조건 해제하지 말고 실제 새 경계로 재정의한다.
- 05의 실제 낙수 구간은 상단 수면·절벽 crest·낙수 ribbon의 출발 경계를 공유한다. 단순 물 mesh만 휘지 않는다. 낙하 수직면 또는 제한된 연속 곡면을 지형·유량 표현에 맞게 생성하며 실제 solid와의 교차·UV 누적·fall impact·기존 수막 제어/제의 공동을 검사한다. 수평 수면→낙수는 자연스러운 전이로 만들되 기존 물의 충돌/수막 규칙은 유지한다.

### 3.3 Adaptive heightfield meshing

- 기존 grid/sample/continuous surface evaluator에서 높이·재질·normal·hard features를 조회한다. chunk/region 경계와 cliff/ridge/void/수계/재질·물성/기초 등 필요한 제약선을 먼저 구성한다. 내부는 error-driven greedy point insertion 또는 constraint-preserving coarsening + 필요 국소 refinement. CDT는 유력한 선택이며 기존 JS 환경의 최소 구현/검증된 작은 의존성 중 실증으로 결정한다. Delatin 계열은 heightfield approximation의 참고이지 cliff fan·CDT 전체의 대체가 아니다.
- 삼각형의 원천 높이 대비 max error, normal/경계 거리, 의도된 creases, 물리 분류/수심을 함께 평가한다. 정점뿐 아니라 내부/edge 검사 지점 및 고주파/좁은 특징을 확인한다. 최대 edge 길이/최소 triangle quality와 chunk budget으로 매우 길고 가는 삼각형, 큰 AABB의 spatial hash 증폭을 제한한다. 경사 자체가 크다는 이유만으로 분할하지 않는다.
- 실제 새 표면은 기존 재질 색·월드 투영·normal/crease·수변 마스크의 공간 위치를 보존한다. 시각적 재질 blend는 원천 grid field에서 샘플링할 수 있으나 HPX contact material·landable·depth 같은 의미 경계를 임의로 혼합하지 않는다. 동일 plane이라도 보호 제약이나 물성 변화가 있으면 분할한다.
- 이미 세분된 기존 surface를 단순화할 때는 재질/normal/공유 경계/ID 보존이 가능한 region 단위로 한다. 전체 맵을 촘촘하게 생성한 뒤 brute-force로 한꺼번에 처리하는 방법은 대표 성능을 확인한다. bounded local rebuild와 cache 우선. 1m 이하 전면 고밀도화 금지.

### 3.4 Adaptive 3D body / volume remeshing

- CTE-X actual evaluator/mesh 및 WORLDCRAFT 지질 field를 재사용한다. 독립 body, embed, scenic, 국소 volume/boolean 결과를 구분해 처리한다. Heightfield 알고리즘으로 동굴·오버행을 눌러 펴지 않는다.
- feature-aware QEM edge collapse 또는 coplanar/near-coplanar merge, 필요 edge split/flip·원천 surface projection의 조합을 후보로 한다. 실제 3D 표면의 양방향 거리, normal, creases, component 및 solid/free-space 분류, thin-wall/clearance/입구·천창·seam·embedded root/경계로 제한한다. QEM 값 하나만으로 면 제거 허용 금지. 고체의 닫힌 component·winding과 의미 있는 개구 유지(기존 의도된 경계와 구별).
- 무리한 3D topology 변경, mesh Boolean 재설계, SDF 전역 재샘플링은 하지 않는다. 기존 body ID·transform·seed·profile 유지. scenic은 기존 비충돌 계약 그대로이며 실제 물리 body의 시각/충돌은 같은 canonical 삼각형이다.
- 공용 절대/상대 tolerance policy는 기존 material/kit 및 의미 태그로 선택한다. stage별 override 없음. 현재 profile이 만드는 큰 파쇄면은 적극 단순화하되 실루엣과 중요한 작은 형상은 보존한다. 자동 geometry refinement가 없는 원천 데이터를 창작하는 도구가 되어서는 안 된다.

### 3.5 통합 위험과 최소 해법

- **수계:** 현재 faceAt/refAt/edgeAt 및 index>>1, next*3 등 half-cell 주소를 사용한다. 공통 graph adapter에서 actual triangle vertex/adjacency, cliff 양면·portal/span, 안정적 face reference, 원천 cell coverage를 제공한다. 일반 grid/비정형 양쪽이 같은 flow 규칙을 사용하도록 필요한 부분만 일반화한다. 큰 면이 여러 source cell/수역과 겹치므로 소유권은 단순 중심 cell 하나가 아니다. 물리 수심 임계, wet clipping, 지형과 수면의 연속 접합, 복수 수위/outlet/낙수 ID·impact, 겹친 층을 유지한다. 기존 다층 수계 미지원 범위를 새 기능으로 확대할 필요는 없으나 기존 동작의 손실은 허용하지 않는다.
- **정점/triangle ID:** picking, cliff attachment, terrainMount(현 10개 HMAP에는 해당 entity 0건, 일반 기능은 유지), support, 재질 브러시, entity/bridge/landable 위치, 캐시/해시를 감사한다. 새 face ID와 원천 provenance/좌표·표면 의미 기반 remapping을 제공한다. 셀 ID 위조·조용한 장식 탈락 금지. 동일 지리의 stable IDs가 stage ID에 불필요하게 의존하지 않게 한다.
- **물리:** 기존 collision index/sweep/support/solidAt 및 HPX 그대로 활용한다. normal/height/slope 35° 분류 및 기존 물성 유지. 접합 seam에서 실제 이동/착지/낙하·벽/천장/탄도 예측·실제 탄착·AI 경로가 맞는지 대표 엔진 테스트. 기존 자유 전술을 차단하거나 route graph를 강제하지 않는다. 과도하게 큰 삼각형은 지역 경계/edge cap으로 해결하고 필요가 실측된 경우에만 index 변경.
- **Editor/CLI:** 기존 도구와 기본값 유지, 신규 세부 메시 UI 금지. 일반적인 drawing/copy/crop/resize/rotate/undo/redo/저장·재열기/F5/export/MapPlan 재현을 공용 compiler로 일치시킨다. 원천 좌표/curve가 변환에 맞춰 갱신되는지 확인한다. 한정된 dirty region+halo 및 cache revision을 사용하되 불확실하면 정확한 전체 commit compile로 검증한다.
- **출고:** 물리 또는 surface 판본 변경은 existing elevationRevision/bindingRevision과 cache를 정상 변경한다. 동일 판본을 위조하지 않는다. 전투 저장 호환 여부는 현행 절차로 판정, 필요 시 해당 장 재시작 안내와 성장·장비·SP·완료/보상 보존. 오래 열린 클라이언트의 실제 성공 발행 asset graph 보호.

## 4. 품질 및 성능 Gate (세 단계 공통)

수치는 초기 정책/실증 목표이며 측정값이 아니다. A1에서 동일 기준·환경의 baseline과 원천 오차, 기존 엔진 최소 특징 크기를 실측해 공용 threshold를 확정하고 기록한다. 의미/저장/기능 hard gate는 수치 목표를 맞추려고 완화하지 않는다. 지형 개선과 최적화 오차를 분리한다(복원된 의도 경계와 새 mesh의 근사 오차; legacy 디지털 경계의 실제 이동량 별도).

| 검수 | 목표/판정 |
|---|---|
| 평탄 fixture | 동일 extent와 재질의 1m grid 대비 terrain triangle 70% 이상 감소; world-space plane 유지 |
| 일반 지표 | 초기 최대 높이 오차 0.05m, 기초·필수 지지면은 더 엄격하게 보존; normal/경사 분류 및 contact material 유지 |
| cliff/water feature | 연속 원천 곡선 대비 0.02~0.05m 후보. legacy 복원 이동은 초기 최대 0.5~0.75 cell 범위 후보이며 fixed features/수심·통로·겹침 제약 우선; exact source가 없으면 복원 confidence 및 이동량 별도 기록 |
| 3D 표면 | 양방향 surface distance 초기 0.05~0.10m 후보(작은 개구/얇은 wall/지지면 더 엄격); topology/solid/clearance/crease 보존 |
| seam 및 mesh | 새 crack, T-junction, degenerate, 잘못된 winding·비의도 교차·구멍, dangling/zero-area 신규 면 0; 물리/렌더 canonical physical faces 일치 |
| 수계 및 게임 계약 | 실제 물 깊이/영역·flow·fall·교량/수막/사건·지지·탄도·이동의 의도치 않은 변화 0; fixture로 수치 검증. 05 계단형 lip 제거와 어두운 삼각형 결함 실제 확인 |
| 결정론 | 동일 source/policy/compiler version 입력의 반복 compile 및 순서 독립 배치 처리 결과 동일 canonical geometry/revision/packet 의미(hash); timestamps/압축 메타데이터 제외 조건 명시 |
| 전 장 커버리지 | 10/10 정식 HMAP 전부 공용 변환 경로. 각 장의 ground, cliff, water(있을 때), body/volume/scenic 유형별 입력·출력 및 최적화·보호·fallback 면/면적/길이 공개. 일부 feature 보호는 정상이나 whole map/type 통째 legacy fallback·미구현·수동 예외는 실패. 각 장의 적격 면에서 실제 비정형 변환/단순화가 일어났음을 확인. 05/06/09·10 주요 영역이 제외되면 실패 |
| 성능 | 평탄/대표 산지/큰 암체에서 유효한 면 감소, 전체 10장 terrain-only triangle 합계 20% 이상 감소를 초기 목표로 둔다(렌더/충돌 각각, 물·body·scenic 항목 분리, 배치 asset 제외). 장별 순증은 특징 보존 필요와 비용 증거가 있어야 한다. 목표 미달은 원인/대안 제시 후 미달로 명시, 무단 기준 하향·수동 지형 조정 금지 |
| CPU/메모리/모바일 | 같은 환경 A/B, 대표 반복 median/p95: compile, patch commit, parse/load, collision index, heap, support/sweep/trajectory 및 대표 AI 실제 연산, packet raw/gzip, draw/visible triangles. 주요 runtime 지표의 재현 가능한 10% 초과 악화는 원인 해결 또는 사용자 승인 전 출고 금지(초기 guard). compiler 비용과 runtime 구분. 실제 모바일 WebGL 측정 가능하면 동일 기기/카메라로 측정, 불가 시 미측정 명시. SwiftShader를 실기 FPS로 해석하지 않는다 |

기존 실제 [cte-x6-bench.mjs](../../../topview/tests/cte-x6-bench.mjs) 및 관련 단위/통합 fixture를 우선 재사용한다. baseline을 먼저 측정하고 동일 원천/환경에서 비교한다. 전체 게임 클리어, 정상 전술 해법 그래프/탐색 정답 검수, 수십 장의 반복 캡처는 하지 않는다. 05/06 등 대표 기술 화면에서 실제 형상·water seam/triangle 결함만 짧게 확인한다. 미술과 플레이 감각은 사용자 수락으로 분리하며 기술 결함을 사용자에게 떠넘기지 않는다.

## 5. 실행 단계 (세 단계만)

### A1 — 공용 알고리즘 실증 및 구현 (첫 작업 범위)

목적: 문서나 별도 demo만이 아니라 A2에서 재사용할 실제 JS/CTE 모듈로 자동 변환의 핵심을 검증한다.

1. 최신 원격/기존 병행 브랜치, source/packet 및 소비자 의존성을 읽고 대표 baseline을 기록한다. 현재 grid 양자화가 만든 05 lip을 actual source/geometry에서 재현하여 top seam 및 어두운 삼각형 원인을 구분한다. 기존 테스트 실패를 기록해 신규 회귀와 분리한다.
2. 기존 CTE 코드와 연결 가능한 공용 모듈에 deterministic feature extraction+bounded reconstruction, constraint-preserving heightfield adaptive triangulation, feature-aware 3D simplification/refinement를 구현한다. 한 가지 최소 공통 정책과 diagnostics/metrics를 제공한다. 알고리즘은 fixture에서도 동일하게 사용하고 CLI/코드로 재현할 수 있어야 한다. 전체 엔진과 UI를 재설계하지 않는다. 작은 일반 graph adapter/packet 연결 실증까지 허용하되 A2 범위를 선행 완결하려고 하지 않는다.
3. 자동 fixture: flat, sloped plane, 곡률 변화 hill, 대각선/곡선 cliff 및 복수 낙차 water strip, intentional corner, 재질/void/seam, 큰 판상 rock과 작은 crease, 얇은 벽/동굴 입구/천장/overhang/closed body. 0.8m/1m, 비영점 origin, 회전·스케일·시드 및 동일 입력 반복. 높이/양방향 표면 거리/normal/위상, 면 수, 시간/메모리 계측. known analytic curve의 ground truth와 legacy staircase 복원을 구별한다. boundary와 물리 의미를 공유하는 fixture를 포함한다.
4. 실제 05의 동일 HMAP에서 일반 알고리즘으로 낙수/인접 지표 부분의 변환 후보를 격리 생성하고 전후 동일 좌표 비교(정점/triangle/lip step/편차, 지형과 수면·낙수 접합). 06의 실제 body/volume 대표 부분에도 같은 알고리즘으로 면 감소와 개구/실루엣 보존을 실증한다. 일반 dry patch(예: 04)도 확인한다. stage-specific 코드/수동 crop 결과를 생산 해법으로 삼지 않는다. 실제 전체 HMAP을 통한 읽기/컴파일이 가능한 경우 활용하고 fixture와 real candidate의 근거를 구분한다. 검증 불가능한 어두운 삼각형은 A2 재현 대상/미해결로 명시한다.

**A1 Gate:** 알고리즘 코드+관련 자동 테스트+재현 가능한 측정 명령 및 baseline/candidate 보고. flat 70% 이상, analytic cliff/물 경계 오차 및 seam gate, 동굴/암반 보호 gate, 반복 해시 동일. 실제 05에서 톱니 감소의 수치적·기하학적 근거와 06의 body/volume 적용 증거. 원천 및 출고 패킷 변경 금지. 동일 공통 정책으로 시험하고 모든 중대 실패 수정 또는 명시적 BLOCKED. 브랜치에 구현·테스트·실행 기록 push 후 A1 종료. A2 자동 착수 및 master/Pages 배포 금지.

### A2 — 공용 CTE 생산 경로 통합 및 05/06 실제 파일럿

목적: A1 알고리즘을 buildCtePacket 및 실제 hydrology/HPX/에디터/MapPlan 경로에 통합해 정상 게임에 사용 가능한 상태로 만든다.

- A1 알고리즘의 단일 소유권을 확립. canonical terrain graph/물리 mesh 및 기존 water semantics를 통합. 새로운 원천 Drawing/recipe 정보 보존과 기존 맵의 자동 추출을 같은 compiler에서 수행. geometry+material+normal+fields+provenance+revision/cache+support/placement/fall output 일치. 기존 preview/commit/CLI/F5/저작 roundtrip 보존.
- 파일럿은 05(다단 폭포, 물길진, 실제 제의 공동, 수막 전후 포격)와 06(암교·천창·동굴·embed/scenic·부상자 호송·끊어진 교량). 02(강둑/교량/호송)는 간결한 수계·연결 대표 회귀, 건조 04는 material/지표 확인에 사용한다. 실제 캠페인 source는 수정하지 않고 격리 후보 생성/필요 시 같은 경로의 preview 빌드를 쓴다.
- 공용 policy 확정과 A/B 측정. 최소 관련 테스트: cte-hydrology/cte-water/cte-waterfalls/cte-surface, cte-x3/cte-x6, world3d-collision, cte-depth-movement, 기존 HPX 대표, 05 이벤트·탄도·06 실제 지지/공동, cte-release/편집/저장. 최신 파일명·테스트 선택은 실제 repo에서 확인. 05 상단·중간 결함을 같은 실제 전술 시점으로 확인한다(재현 스샷과 직접 비교할 수 없는 경우 한계 명시). 짧은 실제 편집·저장·재열기/F5 대표 확인. 모든 기능 반복/전체 장 클리어 금지.
- stage별 보정 없이 pilot 통과. 알려진 실패는 기준/신규 구분. 이 단계에서 수계의 의미 불일치 또는 geometry 소비자 불일치가 남으면 A3 금지.

#### A2 추가 계약 · 연속 낙수 (2026-12-14 사용자 지시 우선)

- 수심·공유된 젖은 경계·유출구와 방향을 이용해 연결된 상류만 가속한다. 여러 출구의 영향을 고려하고 고립 수역과 원거리 정수역을 보존한다. 기존 flow, velocity, turbulence, foam을 활용한다.
- 직각 낙수 전이를 유한한 돌출의 곡면으로 바꾼다. 선형 저항 해, 지수 감쇠, 제한 spline/Bezier의 외형·절벽 밀착·자유 공간·제약·비용을 비교한다. 무저항 포물선, 매 프레임 수치 적분, 유체 시뮬레이션, 고밀도 동적 메시와 파티클 증량은 제외한다. 정적 곡률 적응 분할과 기존 shader를 우선한다.
- 상류부터 착수까지 같은 물줄기에서 UV 거리·위상·잡음 기준을 이어주고 실제 착수에 포말·물보라를 둔다. 05 공동의 분할부 단절 원인을 검증하고 개구·수막 제어·포격과 A1에서 해결한 톱니·교차를 함께 확인한다.
- 실제 감소율과 과보호·3D CPU 비용을 조사하고 품질 계약 안에서 개선한다. 같은 입력에서 반복 해시와 면·컴파일·메모리·패킷·대표 런타임 전후를 측정한다. 미측정 성능과 주관적 미술 수락은 분리한다. 검수 가능한 격리 후보와 재현 방법을 제공하고 RLS/RPO 병행 작업을 보호한다.

**A2 Gate:** 추가 계약 및 공통 compiler에서 05/06 실제 packet 생성, renderer/HPX/water/편집/저장 정합, 기존 02/04 대표 회귀, 객관적 결함 해결 및 geometry 성능 측정. 후보 preview 및 관련 테스트 증거/보고 push. 정식 10장 재발행/기본 전환/master/Pages는 A3만 수행. 필요 시 명시적 BLOCKED 종료.

**A2 당시 실행 결정(폐기된 실험 스위치).** 격리한 공용 compiler 정책은 `--cte-adaptive` 또는 에디터의 `?cteAdaptive=1`에서 선택한다. 같은 생성 경로에서 지표·암체를 단순화하고 움직인 경계로 수계를 다시 확정한다. 상류는 젖은 공유 변을 따라 출구별로 역추적하고 낙수는 제한 cubic으로 만든다. 개구의 양편은 원래 물줄기의 누적 거리·잡음·위상을 공유한다. 구현 선택 이유, 출고판 대비 실측, 후보 접근과 재현 명령은 [실행 기록 A2](WORLD_3D_CTE_A_EXECUTION.ko.md#a2--생산-경로와-연속-낙수)를 따른다. 10장 합계 목표·실기 성능·출고 수락은 A2 판정에 포함하지 않는다.

### A3 — 1막 10개 맵 무인 일괄 변환, 기본 정책 전환 및 출고

#### A3 우선 계약 · 2026-12-14

공용 정책 v3를 기본값으로 채택했다. 저작·출고 운영 정본은 [지도 제작 SOP §9.5](WORLD_3D_MAP_DRAFT_SOP.ko.md#95-기술-확인과-한계), 실제 결과는 [실행 기록](WORLD_3D_CTE_A_EXECUTION.ko.md)과 [10장 실측](WORLD_3D_CTE_A_RECEIPT.ko.md)이다. 이전 단계의 스위치는 더 이상 사용하지 않는다.

A2의 원래 수직면·착수점 복귀 조건 및 해당 합격 판정을 폐기한다. 출구에서 하류 변위는 단조 비감소, 초기 수평 접선에서 수직으로 전환한 뒤 그 위치를 유지한다. 컴파일 때만 전이부를 적응 분할한다. 실제 하류 수면·지형과 교차하는 위치가 착수점이다. 공간 부족은 처음부터 돌출을 제한한다. 수면·낙수 UV, 위상, 잡음, 착수 포말·물보라, HPX 삼각형과 실제 수막 창·공동 및 포격을 같이 검증한다. 개별 출구별 조정은 금지한다.

1. M1에서 선형 저항 해, 단조 지수, 단조 다항식을 비교하고 05와 다양한 grid·규모·복수 출구 fixture의 수평/수직 단면으로 P0부터 판정한다. 통과 전 전 장 일괄 변환을 금지한다. 편집 비용·짧은 sweep p95도 재확인한다.
2. M2에서 원천 해시를 동결하고 공통 명령으로 01~10을 변환한다. 전체 초기 수치를 먼저 확인한 뒤 품질 제약 안에서 최적화하고 결정론·F5·바인딩·휴식터·09/10·저장·주요 런타임을 검증한다.
3. M3에서 옵션 없이 공용 기본값으로 전환하고 정본·빌드와 성공 발행 자산을 확인한다. 위 성능 guard와 필수 기능 검수를 통과한 후 최신 master와 통합하고 Pages 성공 및 실제 공개 진입점을 확인한다.

목적: 별도 조형/AI 없이 기존 1막 전체가 실제 정식 게임에서 자유 메시화된다.

- 최신 master의 01~10 final.hmap.json과 campaign.json을 확정하고 원천 해시·배치/사건/공유 지리/기존 발행 상태를 동결·기록한다. 최신 병행 작업을 비강제 통합한다. A2 확정 공용 정책을 신규/기존 맵의 compiler 기본 동작으로 전환한다. 기존 source 보존 우선(불가피한 공용 schema/metadata migration만 deterministic script로 적용, 개별 장 조형 금지).
- 기존 build-cte-campaign.mjs/공식 build 경로를 활용하여 01~10을 **하나의 비대화형 배치 명령**으로 처리한다. 추가 실행 스크립트는 꼭 필요한 얇은 wrapper/receipt 정도만. stage별 예외·수동 mesh·AI 호출 없음. 새 checkout에서 입력과 명령만으로 결과 재현. 실패 장/영역은 공용 알고리즘 문제로 수정하여 다시 전체 동일 정책 실행한다. 정식 전 장 packet, rest/campaign/binding revision, F5 및 공개 게임 일치. 09·10 공유 지리 및 원천 보호. 이전 draft/과거 증거는 변환하지 않는다.
- 장별 자동 receipt: baseline SHA, source hash, policy/compiler version, grid, 전후 triangle(ground/cliff/water/body/volume/scenic, render/collision 구분), 최적화 coverage·보호·fallback, 원천 편차, mesh/수계/기초 진단, packet raw/gzip, compile/parse/index time/heap 대표, revision 및 테스트 결과. 전체 합계·장별 변화와 실패 목록. 전체 10장의 엄격 compile/F5 parity/캠페인 바인딩·휴식터·필수 지지·수계·공유 지리·저장 계약을 자동 검증한다. 대표 실제 전술 화면과 런타임 표본만 확인한다.
- 10/10 기술 Gate 통과 후 기존 SOP/AGENTS/INDEX에서 중복 없이 지속 규칙을 정본에 통합(기획/보고 분리). 임시 변환 실험 경로 제거 또는 검증 fixture로 한정. legacy data reader/저장/실제 발행 보존은 유지한다. `npm run typecheck`, 관련 Node 테스트, `npm run build` 및 공식 배포/보존 SOP 적용. 기존 원격/병행 작업과 대조하여 비강제 master 반영, Pages 실제 성공 및 공개 정식 부팅/대표 05 낙수·에디터 경로 확인. 실제 사용자 플레이/미술 수락은 별도.
- 공개 발행 실패 또는 hard gate 미해결 시 정상 판본을 유지/복구하고 실패 근거를 남긴다. 일부 장을 이전 패킷으로 유지한 상태를 '1막 전체 완료'라고 보고하지 않는다.

**A3 최종 완료:** 최신 공식 1막 01~10의 10/10 동일 알고리즘 변환, 새 지도 기본 적용, 05의 문제 해결, 06 실제 입체 지형/09·10 공유 지리/HPX·저장 유지, 장별/합산 실측과 재현 명령, master/Pages 실제 반영. 원천은 여전히 기존 HMAP/recipe로 수정할 수 있어야 한다.

## 6. 장기 작업 실행 및 인계

OpenAI 공식 [Run long horizon tasks with Codex](https://developers.openai.com/blog/run-long-horizon-tasks-with-codex), [ExecPlans](https://developers.openai.com/cookbook/articles/codex_exec_plans), [Using Goals in Codex](https://developers.openai.com/cookbook/examples/codex/using_goals_in_codex)를 참고한다. 이 명세가 spec/완료조건의 정본이며 대화의 앞선 내용을 재현할 필요가 없다. 실행 기록은 기존 경로의 `WORLD_3D_CTE_A_EXECUTION.ko.md` 하나로 유지하고 단계별 결론을 여기에 이어 쓴다(새로운 운영 시스템/별도 다수 문서 불필요).

- A1 첫 착수에서 독립 worktree와 `work/cte-a-20261214`(기존 동등 브랜치가 있으면 재사용)를 준비. 실행 기록에 기준 SHA, scope/비목표, 현재 phase, 2~4개 실행 체크포인트, 실제 검증 명령/기준, Progress, Decisions, Evidence, Known issues 및 Next를 기록한다. 기준 계획의 세 단계는 바꾸지 않는다.
- 스스로 기술 구현·테스트·수정 루프를 계속한다. 각 체크포인트에서 검증 실패를 먼저 해결하고 진행 상태·결정을 기록한다. compaction/재개 때 이 명세와 실행 기록, git 상태·최신 원격을 읽어 이어간다. 같은 실패 접근을 반복하지 말고 원인을 좁혀 방법을 변경한다. 무관한 리팩터링/전수 테스트/장시간 중복 연산을 피한다. 프로세스가 정체되면 진단하고 해당 프로세스만 안전하게 종료, 유효 작업 보존.
- 검증된 논리 단위 커밋 및 원격 push. 무단 force push/타 세션 작업 덮기 금지. raw 캡처/로그/대형 intermediate는 Git 밖 또는 기존 CI artifact, 필요한 source/test/Markdown 요약만 Git. baseline/known failure와 미검증을 분리한다.
- 사용자 중간 지시가 없어도 해당 단계의 구현·검증까지 진행한다. 객관적 불가/권한/환경/안전·설계 충돌로 진전이 불가능하면 BLOCKED 사유·재현·남은 범위·필요 결정·커밋을 기록하고 종료한다. 정해진 Gate가 통과하면 해당 단계 종료, 다음 단계 임의 착수 금지. A1/A2는 코드/보고 push 후 격리 유지; A3에만 정식 발행.
- 사용자용 결과: 완료/미완료, source/branch/HEAD, 실측 전후, 검증 명령·결과·증거, 결함/한계/다음 단계. 테스트 없는 성공 선언 금지.

## 7. 첫 단계 Codex bootstrap

```text
HONRO CTE-A A1 — 공용 절차적 자유 메시 알고리즘을 구현·실증하라.

최신 origin/master와 AGENTS.md를 확인하고,
game/docs/topview/WORLD_3D_CTE_A_PLAN.ko.md를 전체 명세로 읽어라.
이번 작업은 §5 A1만이다. §1·3·4·6의 원칙/검증/운영 계약을 따른다.

독립 worktree/작업 브랜치에서 WORLD_3D_CTE_A_EXECUTION.ko.md를
만들어 실행계획·진행·결정·검증 근거를 지속 갱신하라.
실제 코드 구현 → 검증 → 실패 수정 → 재검증을 A1 Gate까지 수행하라.
공용 결정론적 알고리즘만 허용하며 장별 수동 메시/튜닝/특례는 금지한다.

완료 시 재현 명령·실측·한계·다음 단계와 함께 커밋/push하라.
정식 HMAP/출고 패킷은 보존하고 master/Pages 배포 및 A2 착수는 하지 마라.
해결 불가한 실제 blocker만 근거를 기록하고 종료하라.
```

A1 실증과 A2 통합의 측정 결과는 실행 기록을 따른다. A3 전 장 목표는 별도 판정한다.

## 8. A4 · 최적화 및 종결 (2026-12-14)

기존 세 단계 뒤의 사용자 추가 계약이다. 이전 원천·좌표·경계·공동·낙수·지지·저장과 단일 생성 경로를 유지한다. 기준은 CTE-A 이전 `755cee1`, A3 `a5a8a0d2`, 최신 master 기반 A4다.

1. M1. 보호·분할·거부 원인을 계측하고 공용 단순화를 개선한다. 10장 합산 렌더·충돌 각각 기존 대비 20% 이상이 목표다. 허용 오차와 보호 계약은 그대로다.
2. M2. 05·06 strict와 재질 한 셀 변경을 프로파일링한다. 입력과 결과가 같은 계산부터 재사용하고, 편집·저장·F5·빌드 정합과 전 장 결정론을 확인한다. 전체 컴파일·편집 시간은 기준판 수준이 목표다.
3. M3. 06 혼합·분리 탐색, 05·06 물리 쿼리를 세 판본에서 교대 측정한다. 실사용 주요 지표에 반복되는 10% 초과 악화 및 기능 결함을 해소한다. 수치 목표 미달은 원인·비용을 별도 보고한다. 변경 관련 회귀와 정식 빌드 후 최신 master 통합, Pages와 실제 공개 진입을 확인한다.

[실행 기록](WORLD_3D_CTE_A_EXECUTION.ko.md)에 판정과 재현 방법을 남긴다.

### 8.1 채택 결과

- v4의 지표 병합은 원천과 후보의 투영 교집합을 직접 대조한다. 현재 상한은 지표 35mm, 암체 15mm, 법선차 12°이다. 지표의 50mm 외곽 보호 여유는 유지한다. 낙수는 A3 궤적과 착수 기준을 유지한다.
- 편집은 재질 변경과 동일 지표를 구별하고, 보호·접촉 처리까지 마친 구역의 동등성을 확인한다. 충돌은 불변 버퍼를 지연 확장한다. 다층 보행에서 점유와 후퇴를 계속 검사하며, 성공한 방향별 내부 접촉열만 제한적으로 보관한다.
- 10장 삼각형과 한 셀 편집 합계 목표를 충족했다. 전체 컴파일은 A3보다 줄었으나 기준판 회복에 미달했다. [비용과 비교표](WORLD_3D_CTE_A_RECEIPT.ko.md) 및 [현행 제작 절차](WORLD_3D_MAP_DRAFT_SOP.ko.md#95-기술-확인과-한계)를 따른다.
