# HONRO MAP-DRAFT — Intent-guided Map Generation (초안 생성 시스템)

> **상시 완료 기준 · 2026-12-03.** 명시적인 실험판 유지 또는 배포 보류 지시가 없는 경우, 기능·미술·관련 회귀 검수 후 정식 원천 반영, master 병합, Pages 배포와 공개 주소 확인까지 수행한다. 과거 단계의 재승인·배포 보류는 해당 시점의 기록이다. 필수 검수 실패나 저장 손상 위험을 해결한 뒤 공개한다. [상시 운영 원칙](../../../AGENTS.md#혼로-상시-완료-기준)

2026-12-03 KST · MAP-DRAFT 1 검토 브랜치 기술 결과 수락, MAP-DRAFT 2/CTE2 착수 지침은 §11 우선. [AI 맵 제작 SOP](WORLD_3D_MAP_DRAFT_SOP.ko.md) · [CTE 총괄](WORLD_3D_CTE_PLAN.ko.md) · [CTE1.9](WORLD_3D_CTE19_PLAN.ko.md) · [PERF-VEG](WORLD_3D_PERF_VEG_PLAN.ko.md) · [CTE2/3 장별 기획](WORLD_3D_CTE2_3_MAP_PLAN.ko.md).

## 0. 결정 및 역할
기존 1막은 AI가 전술 도면을 그리드 단위로 작성하고 이를 구현하는 과정에서 형상과 통로가 지나치게 인공적·평탄·격자형이 되었다. 반면 실제 CTE 프리셋의 자연스러운 높이장과 산세는 사용자 평가가 좋다. 신규 제작은 **Plan → Generate → Refine → Validate**로 바꾼다. AI는 전체 지형 콘셉트, 공간 관계, 고저/전술 의도, 경유점/산길, 등장인물·적·주요 오브젝트·이벤트·컷씬을 설계한다. 알고리즘은 그 의도에 맞춰 자연스러운 전체 지형 초안(높이장, 명시 절벽, 수계, 산길, 재질, 자연 장식)을 생성한다. AI/사람은 초안을 평가하고 기존 편집기 도구로 국소 보정 및 장의 디테일을 완성한다.
- **AI가 개별 셀/정점의 높이를 직접 작성하거나 자체 스크립트로 전체 heightmap을 그리는 방식을 신규 장의 기본 제작법으로 사용하지 않는다.** AI가 지정하는 것은 의미 있는 지역·가이드·앵커·고도 범위·생성 파라미터·제약·seed. 실제 배열은 공통 생성 알고리즘과 기존 저작 함수가 작성한다. 그리드 기반 기획도와 실제 등고선/단면은 소통·검수용으로 유지하되 raw height authoring의 정본으로 삼지 않는다.
- 최종 지도는 여전히 일반 canonical HMAP이고 생성 recipe는 저작용 provenance다. 게임은 기존 CTE compiler/baked packet을 사용하며 매번 랜덤 재생성하지 않는다. 사용자의 직접 편집권, 기존 평지/프리셋/부분 생성과 수동 편집 기능 보존. 기획에 따라 특별한 장소는 수동 국소 조형 가능.
- 1막 전체 재제작의 순서는 MAP-DRAFT 1(인프라) → MAP-DRAFT 2/CTE2(1~2장 파일럿) → 사용자 검수 → CTE3(3~10장) → 운영 통합/배포 승인. 이후 막도 이 SOP를 계승하되 그 막의 실제 인프라/tileset/기믹을 별도 확장. 초기 위임은 MAP-DRAFT 1이었으며 이번 후속 착수는 §11의 MAP-DRAFT 2/CTE2 01~02 파일럿 및 필요한 보완에 한정한다. 운영 캠페인 교체/실제 1~10장 제작, 2막 동굴 전체, 별도 AI 엔진, UI 게임 개편은 범위 아님.

## 1. 선행 구현과 작업 경계
조사 기준 master `47fec06d2b438f400dcc4ace4e35dfc09ffd9a6b`, PERF-VEG Step 2 원격 `codex/perf-veg-step2` `8f9449fbdb4228f3be3a9034fe51adac1ced454a`. 이 브랜치에 CTE1.8/1.9, Step 1/2 및 CAM-Q1 통합과 최신 검수 자료가 있다. 실제 Step 2 최종 검수·최신 head/ancestry를 확인하고 최신 master와 해당 선행 구현을 계승한 별도 `codex/map-draft-1` 브랜치/worktree에서 진행한다. Step 3(몬스터 외형·원경/SOP)는 병렬 가능: Step 2 자연물 프로필과 데이터 계약을 사용하고 공용 렌더러/캐릭터/에셋 파일을 불필요하게 변경하지 않는다. 나중에 Step 3 결과를 통합한다. Step 2 보고서의 구현/검증은 선행 인계이며 이번 문서 작성에서 독립 재실행하지 않았다.
| 기존 경로 | 재사용 계약 |
|---|---|
| topview/editor/random-terrain.mjs, terrain-noise.mjs | 8종 plain/rolling/ridged/pass/escarpment/valley/basin/mixed; seed, base/range, correlation, detail, direction, sharpness, rect. landform과 coherent noise, escarpment의 실제 cliffEdges/splitVertices. 현재 단일 rect의 min-max 정규화와 경계 fade는 복합 전체장 생성에서 개선. |
| context-terrain.mjs, terrain-edit.mjs | Context Fill/Extend/Naturalize, createMap, 공유 높이/팬/경계/Undo. 전체 기본값 및 Play/Terrain/Camera Bounds, 기존 선택 영역 보존. |
| guide-terrain.mjs | sketchTerrain(능선/골) 및 gradeTerrain(월드 XY guide, 고정 height, width, maxSlope, 실제 검증). 부분 성공/건너뛴 구간을 반환하므로 필수 경로 전체 연결을 별도 증명. |
| stamp-surface.mjs, structure-fit.mjs | Auto Surface의 경사/수변/수동 재질 보호; 기존 스탬프; 연속 방향의 교량/계단/경사로 및 실제 양단 fitStructure. |
| topview/src/cte/{map,water,hydrology,flow-boundary,waterfalls,movement}.mjs | 실제 CTE 삼각면, fan, previewCteFlood/resolveCteHydrology/applyCteHydrology, 파생 수계 v2, 35°/0.5m 보행 및 실제 collision/AI/탄도. |
| topview/src/cte/vegetation.mjs, topview/editor/vegetation-tools.mjs | vegetationProfile, vegetationRandom/Variation, vegetationCandidate의 결정적 scale/yaw/tint/shape/slopeAdapt, cliffAttachmentAt/실제 부착 및 공통 support/placement index. 기존 인스턴싱·LOD·선택/그림자 유지. |
| topview/tools/cte-map-cli.mjs, editor.mjs, viewport.mjs | 현행 CLI validate/format/build/at/flood/hydrology; 생성/조형 GUI와 같은 순수 함수로 draft/assess/국소 명령을 추가. CLI는 아직 generate/grade 일괄 생성 지원이 없다. |

원본/구판 revision·기존 CTE/HTE/MAP-3/캠페인·30Hz·AIM-3D·CAM-Q1·VFX·PERF-VEG·Location Note/경계 계약 보존. 새 엔진, NavMesh 전면 재작성, 실시간 erosion/CFD, 범용 constraint DSL/최적화 플랫폼/LLM 내장/자체 브라우저 자동화 서버 금지. 기본 CTE 격자 제한(최대 65,536셀, cellMeters .4~8, GUI 현행 폭/높이 4~256) 안에서 작동하고 임의로 전역 해상도를 높이지 않는다.

## 2. MD1 — 기획 기반 지역 혼합형 지형 생성
### 2.1 입력과 영역
기존 8종 landform 프리셋을 유지. 전체 기본 preset + 0개 이상의 region override. 각 region은 rect/circle/polygon(월드 m), style, base/range/correlation/detail/direction/sharpness, featherMeters, 명시 우선순위/weight를 갖는다. 자연물·수계·재질 지역 프로필도 선택적으로 적용. 영역은 지리 의도(북쪽 능선·중앙 협곡·남쪽 평지), 딱 잘린 타일의 사각형 형상이 아님. 기본 UI는 전체 스타일 하나로 즉시 생성 가능하며 모든 param은 기본값 사용 가능.
- 절대 높이의 기준은 월드 m. base/range는 현재 preset의 기준고도 및 진폭/고저차 의미를 계승하고 escarpment처럼 별도 낙차를 만드는 경우 명확히 구분. 하드 절대 고도는 anchor/feature에서 명시한다. region 자체를 정확한 min/max로 고정하여 불필요한 평탄/절벽을 만드는 것 금지. 지도 전체에 공통 seed와 저주파 형상(능선·골·수계 방향)을 공유.
- H(x,y)=sum_i w_i(x,y) H_i(x,y), sum_i w_i=1을 출발점으로, 기본장과 지역 landform의 큰 구조/세계좌표 노이즈 및 지역 amplitude를 일관되게 합성. mask 내부/feather 경계의 연속 weight, 겹침 우선순위 결정적. 단순 순차 rect replace 및 개별 영역의 min-max/2셀 fade만으로 사각 틈·평지띠가 생기지 않도록 한다. 하나의 월드 좌표계/스케일에서 landform 평가 또는 기존 함수의 제한된 리팩터링. 공통 저주파 ridge/valley 방향을 유지하고 필요한 경우 context extrapolation/국소 seam 조정. 급경사·고지 비율은 의도에 따라 달라지고 전역 수치 맞추기용 노이즈 금지.
- 명시 cliff는 연속 blend 대상이 아니다. 해당 feature의 low/high side 및 팬 높이·절벽 edge를 따로 구성한 뒤 연속장과 연결. 기존 fan topology 검증. 절벽 선의 사선/곡선은 실제 CTE가 지원하는 edge rasterization으로 근사하고, 불필요한 톱니는 지원 범위에서 개선. 새 임의 3D 면/오버행 엔진 만들지 않음.
- seed는 uint32; 같은 generatorVersion, normalized Plan, catalog/asset profile revision으로 재현. region/feature/route/scatter 별 독립 deterministic sub-seed(semantic ID+channel hash), 생성 순서와 preview 입력 횟수에 따른 난수 변주 금지. 자동 재추첨 seed는 명시 동작. 생성 알고리즘 개선에 따른 판본은 명확히 기록.
### 2.2 지역 재생성 및 보호
전체 Draft 생성 외, 선택/region 재생성 및 일부 layer만 재생성(지형/재질/수계/자동 자연물) 지원. 새로운 후보를 같은 세계장 기준에서 평가하고 경계의 실제 값/연결을 유지하며 국소 반영. 보호 영역(거점, 길, 수역/절벽 연결, 수동 확정 조형, 건물 기초, Note/배우/목표)과 현재 layer lock/선택 외부를 준수한다. 자동 생성분과 수동 편집분의 소유권은 최소 provenance(예 draft ID, feature/region/생성 group ID, 원래 생성본 및 변경 diff)로 구분. 전 정점에 무거운 메타데이터 요구하지 않는다. 기존 원천/객체를 몰래 삭제/재배치/재랜덤화 금지. 변경된 자동 자연물만 선택 범위에서 교체, 수동 수정한 row/ID는 보호 또는 명시 승인. 수계가 영역 밖으로 연결되는 경우 영향 preview와 관련 참조를 표시하며 밖의 보호 상태를 침범하면 실패/취소. 재생성은 한 Undo 단위, 저장 후 다시 열 때 자동 재실행 없음. 기존 Context Fill/Stamp/Auto Surface의 protection/lock 기능 최대한 재사용.

## 3. MD2/MD6 — 의미 기반 Feature, Anchor, 제약
다섯 종류 정도의 공통 feature로 시작하고 복잡한 그래프 편집 UI를 만들지 않는다.
| 종류 | 입력 | 생성 결과 |
|---|---|---|
| ridge / valley | 대략적 polyline, 영향 폭(m), 상대 높이/깊이, sharpness/strength | 기존 sketch/noise 기반 능선 또는 골의 주축, 주변 자연 형상 |
| cliff / escarpment | 대략적 line/region, 높은 쪽 또는 아래쪽 방향, 낙차 범위, 연속 급경사 또는 explicit cliff | 실제 가변 낙차·지지면·cliffEdges/fans, 능선/계곡과 연결 |
| site / anchor | XY 또는 탐색 영역, 필요 반경/폭, 높이 범위/목표, 요구 경사·지지면 | 시작/전투/의식/건물/사격 거점의 국소 안정 공간, 실제 XYZ 결정 |
| basin / water source / outlet | 공급원·물받이의 위치/범위, 수위/깊이, 하류 방향, 허용 개구/낙차 | 지형 먼저 조형, 실제 수면/자동 흐름 생성(§4) |
| route / keep-out | 시작·경유·끝, corridor, 폭, 목표 경사, 금지/보호 영역 | 통행 가능한 지형 및 산길/교량 요구, 자연물 제외/밀도 조절 |

AI가 입력하는 위치는 반드시 실제 grid origin 기준 XY m(물리 Z가 고도). 좌표 exact와 후보 탐색 영역을 구분: 위치가 고정된 이벤트는 고정/허용 오차 명시, 자연스러운 사격대·통로는 반경/다각형 후보 내에서 적합한 지점을 선택. ID는 장별 stable semantic ID; 실제 선택된 위치·Z·surfaceId 및 이동량을 receipt와 Location Note로 기록. 높이/경사·물 여부·footprint·사선·유효 거리 등의 제약으로 선택. 기존 legacy projected U/V 및 L 단계 좌표를 그대로 m로 해석 금지. 방향은 world XY 벡터 또는 +X에서 +Y 쪽을 양의 각(도)으로 명시하고 기존 preset direction/절벽 tangent와 flow vector는 필요 시 변환한다.
- Hard는 실제 미션의 필수 요구(연결/접근 차단, 목표 고도 범위, 주요 수계/낙차/물의 연결, 필수 거점·유효 support, 보호 영역 불변). Soft는 전체 미술 스타일, 예상 지형의 비율/형상, 대략 경로, 수목 밀도 등. 미지정 상세는 알고리즘 자율. hard 간 상충하면 자동 완화/삭제하지 않고 어떤 anchor/feature/route가 충돌했는지 좌표·수치·해결 제안을 출력.
- 보호 규칙은 자연물 배치 제외와 지형 수정 금지 및 수역 침수 금지를 구분. 모든 전장을 평지/빈 공간으로 보호하거나 모든 사격선을 제거하지 않는다. 정확한 포격/동적 이벤트/컷씬은 실제 해당 기예/상태에서 검수해야 한다. Draft의 geometric predicate와 캠페인 acceptance를 구분. 지원하지 않는 predicate는 pending/unsupported로 기록하고 hard 통과로 위장 금지.
- 제약 충족은 단순 지형 가이드/국소 조형 → 제한된 후보 탐색/seed 재생성 → 진단/사용자 또는 AI 수정. 전역 constraint solver나 무한 재시도 불필요. 초기 1~3 후보, 필요할 때 몇 차례 제한 국소 보정; hard 통과 우선, 자연스러움/수정량/soft 점수로 비교. 임의로 고도 목표/금지 경로/필수 사선을 바꾸지 않음.

## 4. MD3 — 지형과 함께 생성되는 수계
기존 Auto Hydrology를 그대로 사용. AI가 water 삼각형, 임의 폭포 mesh/structure를 직접 입력하지 않는다. 물 없는 프리셋도 지원.
- 기본 수계 recipe는 source Basin seed region/고정 수위, 필요시 downstream Basin/seed와 수위 또는 깊이, 흐름 목표 방향/하류 corridor/출구, waterfall drop/open width 범위, 열린 외곽 허용 여부. 물을 임의 저지대 전역에 채우지 않고 실제 공급원에서 출발. AI가 물길의 모든 굴곡/좌표를 정할 필요 없음.
- 지형 생성 단계에서 상류의 실제 저장 공간과 둑/입술, 하류 골/물받이, 경사를 연속 지형에 맞게 형성. 명시 절벽은 실제 fan/edge 높이에서 유출. 필요한 하류의 basin depth와 lip opening만 제한 국소 보정. 목표 폭/방향/낙차는 해당 feature의 실제 기하로 검증, 물 폭을 임의 렌더 값으로 덮지 않음.
- 공통 previewCteFlood, 실제 wet polygon/seed/cells/halves 및 applyCteHydrology를 사용. 현 GUI floodSource/commit에서 source row를 생성하는 순수 부분은 필요한 만큼 추출해 CLI와 동일하게 사용. 자동 수계 mode/flowVersion은 최신 CTE1.9 정본과 동일하게 생성. 수위가 있는 기존 Basin의 W 유지. 자동 물받이/계류/급류/낙수/분기·합류는 기존 resolver가 결정. 댐·유출구 보호, 이상 침수/중복/다른 수위 충돌, 필수 통로/거점 침수, 하류가 없어 open drain인지 실패인지 구분.
- path/connector 및 국소 지형 보정 뒤 실제 수계를 다시 resolve/validate하고 필요한 경우 명시 apply. source/compile 순수 계약 유지. 물 전역 재계산을 per-vertex 또는 매 프레임 반복하지 않음. 물길의 경계 곡선화/유속/VFX는 CTE1.9 그대로.
- 장5와 같은 특수 물막의 opened/closed collision 및 폭포 뒤 굴 개구는 일반 정적 flow로 대체하지 않는다. 별도 지원된 기존 소켓/가변 충돌 이행 여부를 기록. 높이장만으로 오버행/동굴/일반 복층을 해결했다고 주장 금지.

## 5. MD4 — 산길 생성과 최소 지형 보정
생성 전 AI의 의도된 route skeleton을 읽어 고지 사이 안부/사면을 적절히 배치. 생성 후 실제 지표에서 경로를 찾아 기존 Path Grading으로 필요한 곳만 편집. 고저차가 큰 전투/사격 지형을 모두 평지로 만드는 방식 금지.
- 입력: route ID, from/to와 via anchor IDs 또는 world polyline, 허용 corridor(폭 또는 polygon), 통행 폭/actor radius/목표 slope, required/optional, 허용 crossing(ground/명시 bridge·stair·ramp 후보, 기존 깊이≤0.5m의 여울), 보호할 지형·고도 핀. required 길은 모든 필수 경유점을 통과. 정확한 end XY/Z/width를 실제 support 기준으로 재검사. 대략적 길의 방향은 AI가 제어하되 세부 curve는 자동 결정.
- 먼저 지형을 손대지 않고 적법한 길을 찾는다. 기존 격자/실제 support와 slope, cliff/void/water/보호 영역을 이용한 국소 제한 A*/Dijkstra 수준의 탐색. 비용 J=length + slope/cross-slope + estimated cut/fill + deviation + 기존 path 재사용/turn penalty; weights 정규화 및 실제 단위 문서화. 깊은 물과 금지 절벽·접근차단을 단순 높은 비용으로 허용하지 않음. 필요한 경우 승인 교량/계단의 actual endpoints/clearance를 fitStructure로 저작, 불가능하면 진단. 자동으로 모든 길을 교량으로 이어 붙이거나 다른 거점의 전술을 무너뜨리지 않는다.
- 급한 높이차는 먼저 우회/굽은 산길/안부 이용. 목표 grade theta (초기 20~25°)에서 L>=abs(deltaZ)/tan(theta). 경로 폭에 대한 실제 cross slope 및 유닛 footprint. polyline simplification/curve는 보호 mask와 이동 유효성 재확인. 원래 지면이 적합한 구간은 재질만 칠하고, 부적합한 짧은 구간에 gradeTerrain을 활용한다. 주변 shoulder의 전이 및 원천 고도 보존.
- 현재 gradeTerrain은 endpoint height pin, 폭 전체 실제 삼각면 slope/보행 solver 및 부분 성공을 지원. required route에서 skipped span 하나라도 연결 실패면 hard fail, 부분 성공을 전체 성공으로 집계 금지. optional path는 skipped 진단과 성공 부분 표시. 상하 경로의 actual bridge deck/ground support 및 F5 actual walk 확인. 고도 변화량(평균/최대 및 영향 면적/절성토 proxy)과 경로 길이/최대 경사/수정된 구간을 보고해 최소 조형이 실제로 성립하는지 검수.
- 금지 접근은 최종 지형/물/구조/실제 blocking prop 이후 해당 actor의 지지면과 보행 규칙으로 확인. 단순 격자 직선/길 texture의 연결 여부만으로 no-path를 증명하지 않는다. 연결 탐색은 보수적 근사와 실제 보행 segment 확인, 실패/불확실을 구분. 전체 캠페인의 AI/축지/점유/행동별 검증은 장 제작 단계에서 추가.

## 6. MD5 — 재질과 자연물 자동 배치
### 6.1 재질
기존 autoSurface를 생성된 실제 slope, 높이, 수변(정적 basin뿐 아니라 실제 auto flow footprint), region/tileset, 산길 mask를 기준으로 실행. 기존 grass/dirt/path/rock 재사용. 젖은 물가는 CTE1.9의 실제 수계/재질 효과를 사용. 수동 지정/주요 거점 및 path 재질을 보호. 연속 변화의 작은 noise를 이용하여 같은 지역에서도 여러 소재가 공존. 격자 경계는 CTE1.9 contextual blending 유지; 별도 shader 대규모 개편 금지.
### 6.2 자연물 군집
지역별 density profile/asset weights/scale·variation/cluster scale/최소 간격/고도·경사·수변 선호/허용 cliff anchor/avoid mask. 소나무·바위·관목·양치류·풀·고사목 등 실제 catalog 등록 자산만. 기본 산지 profile부터. 예: 능선/산복에 솔숲, 암벽/급경사에 화강암, 물가에 관목과 자갈·유목, 산길 주변은 낮은 식생, 전투 거점·주요 오브젝트 주변은 필요한 정도의 여백. 등록 profile 없는 자산은 기존 배치 제한 준수. 건물·제단·장승·NPC·목표와 몬스터는 AI가 의미 있는 ID로 명시 배치; 자동 forest scatter가 임의 제작하지 않음.
- 밀도장 rho_k = baseDensity * regionWeight * slopePreference * waterPreference * heightPreference * clusterNoise * exclusion. 선호는 완만한 연속 함수/소수 규칙. 세계좌표 seed 노이즈로 자연스러운 군집/여백, 균일격자/완전 iid 분포 금지. Poisson-disk 또는 deterministic jittered candidate + existing spatial index/실제 반경 narrow phase. 목표 density는 개체/m² 또는 구역당 범위로 정의하고 footprint/실제 지원면 때문에 달성 못 하면 보고; 전 장 500그루 강제 아님. 수목 숫자/생성 후보 시도/시간의 합리적 cap, 무한 생성 금지.
- 기존 vegetationCandidate(asset, seed, settings, {scale,rotation}), vegetationProfile, 공통 resolveCtePlacement/placement index 사용. natural slopeAdapt 및 cliff attachment는 실제 topology/face ID/side/along/heightRatio에서 선택, 실제 root/contact 및 rock proxy 검증. 모든 명시 절벽에 소나무가 빽빽하게 자라지 않게 확률/규모 제한. 절벽 면 후보가 없으면 자연 사면을 사용. failed placement는 자동 scatter에서 skip/계수 보고(원래 수동 draft invalid 객체 삭제 금지).
- 필수 이동 corridor는 actor radius와 actual prop footprint로 보호, 필요한 firing lane/target/카메라/컷씬 공간을 3D/2D 여유 mask로 명시. 자동 생성물을 넣은 이후 실제 필수 동선과 정적 탄도 가능성 재검사. 접근 금지를 나무만으로 억지 달성하지 않는다. 전략적 바위/엄폐·랜드마크는 AI 명시 배치 및 별도 검증.
- 공통 PERF-VEG 배칭/LOD/변형으로 효율 확보. 런타임에 seed마다 모델 복제 금지. 대량 row는 한 저작 transaction에서 적용, 기존 placement index 사용. 매 개체마다 전체 buildCtePacket 호출 금지. 파생 통계/재질/수계/자연물 생성은 저작 시 한정, 전투 중 생성 없음.

## 7. MD7 — Plan JSON 및 공통 저작 인터페이스
### 7.1 최소 versioned recipe
기획서(Markdown)는 사람/AI의 전술·서사 의도 정본, .mapplan.json은 생성에 필요한 구조화 입력. schemaVersion, generatorVersion, mapId, seed, grid/Terrain·Play·Camera bounds/tileset/look, global terrain, region shapes/overrides, features, anchors, routes, water system, ecology, protected areas, hard/soft constraints, 주요 explicit placements/location notes와 캠페인 ref. 생략 가능한 항목은 기존 preset defaults. 필요한 fields만 채운다. JSON에 수만 개의 heights/materials/cells 또는 raw voxel, 임의 코드/스크립트를 넣지 않는다. 단순 schema validation과 오류 메시지; 새 DSL·노드 그래프 불필요. 기존 source HMAP 스키마와 분리하고 최소 authoring.draft provenance만 저장.
아래는 신규 스키마 논의용 **완결된 예시 recipe**이며 실제 생성 결과/5장 확정 좌표가 아니다. 필드명은 구현 과정에서 기존 코드와 맞춰 조정 가능하나 개념/단위/참조/판본/검증 계약을 유지하고 최종 schema/실제 실행 가능한 예제를 저장한다.
```json
{
  "schemaVersion": 1,
  "generatorVersion": "map-draft-v1",
  "mapId": "waterfall-study",
  "title": "산악 폭포 기술 표본",
  "seed": 72166,
  "grid": {"width": 120, "height": 96, "cellMeters": 0.8, "origin": [0, 0]},
  "playBounds": [6.4, 6.4, 89.6, 70.4],
  "tileset": "yeonmok",
  "terrain": {"preset": "mixed", "base": 7, "range": 16, "correlation": 24, "detail": 35},
  "regions": [
    {"id":"upper","shape":{"rect":[8,5,86,26]},"terrain":{"preset":"ridged","base":16,"range":7},"featherMeters":8},
    {"id":"lower","shape":{"rect":[32,38,86,68]},"terrain":{"preset":"basin","base":1,"range":4},"featherMeters":8},
    {"id":"approach","shape":{"circle":{"center":[22,51],"radius":14}},"terrain":{"preset":"rolling","base":2,"range":3},"featherMeters":6}
  ],
  "features": [
    {"id":"crest","kind":"ridge","points":[[11,17],[31,10],[57,14],[80,11]],"width":15,"amount":3},
    {"id":"ravine","kind":"valley","points":[[53,33],[62,46],[66,64]],"width":16,"amount":3}
  ],
  "anchors": [
    {"id":"start","xy":[15,62],"searchRadius":3,"siteRadius":2,"heightRange":[0,3]},
    {"id":"ritual","xy":[40,54],"searchRadius":3,"siteRadius":2.5,"heightRange":[1,3]},
    {"id":"shot","xy":[31,39],"searchRadius":4,"siteRadius":2,"heightRange":[4,6]}
  ],
  "water": [
    {"id":"upper-pool","seed":[44,17],"level":15,"basinRadius":7},
    {"id":"lower-pool","seed":[59,45],"level":0,"basinRadius":8}
  ],
  "outlets": [
    {"id":"main-fall","from":"upper-pool","to":"lower-pool","lip":[48,28],"direction":[1,1],"widthRange":[7,11],"dropRange":[14,16]}
  ],
  "routes": [
    {"id":"ritual-path","from":"start","to":"ritual","via":[],"guide":[[15,62],[28,59],[40,54]],"corridorMeters":6,"width":3,"maxSlope":22,"required":true},
    {"id":"shot-path","from":"start","to":"shot","via":[],"guide":[[15,62],[21,49],[31,39]],"corridorMeters":7,"width":3,"maxSlope":22,"required":true}
  ],
  "ecology":{"profile":"yeonmok-mountain","density":1,"variation":0.35,"slopeAdapt":true},
  "protectedAreas":[{"id":"ritual-clear","shape":{"circle":{"center":[40,54],"radius":4}},"noScatter":true,"dry":true}],
  "constraints":[
    {"kind":"routeConnected","ref":"ritual-path","hard":true},
    {"kind":"routeConnected","ref":"shot-path","hard":true},
    {"kind":"outletConnected","ref":"main-fall","hard":true}
  ]
}
```
rect=[left,top,right,bottom] in m, width/height grid cell counts; direction vector normalized. slope in degrees, all Z/water levels absolute m. example water surface separation=15m; actual inlet/exit geometry and width are assessed, not assumed. no actual mission target/event. No blanket requirement that example numbers fit on first seed; generator may propose bounded corrections or report infeasible. Final schema examples include one valid minimal plan and executed rich plans with receipts. Optional fields for selected region ecological override, explicit cliff, site and safe foundation, keep-out, actual actor/prop placement with stable IDs. For campaign-only predicates, use existing design/SOP references rather than implement arbitrary custom executable condition syntax.

### 7.2 공통 core/CLI
- Pure common draft generator (suggest topview/editor/map-draft.mjs, split terrain/route/ecology modules only as needed) accepts plan/catalog and optional base/selection/protected masks, returns canonical source + generation receipt/diagnostics; existing modules remain authoritative. Preview does not mutate source. Seeded stages/normalized recipe, final commit one atomic edit/undo. Core independent of DOM/browser-specific APIs, current Node and GUI same. Build packets/collision caches once per meaningful generation phase and reuse between candidates where safe.
- Extend cte-map-cli.mjs with draft PLAN OUT [receipt] (new full draft), assess MAP PLAN [receipt] (read-only actual geometry/constraints), a small common edit/apply interface or commands for existing context fill/sketch/grade/autoSurface/flood/fit/scatter/region regeneration. CLI command names are proposed; actual help + working examples required. Do not create a large scripting language or duplicate tools. HMAP output is editable in GUI. Strict validate/build when ready. Hard failure nonzero or explicit failed draft/receipt saved to separate path; never silently write valid final output. Existing CLI behavior unchanged.
- AI may use CLI/pure shared functions for recipe generation and local modifications rather than hundreds of GUI clicks. Must actually inspect and reopen generated/final map in GUI, compare real 3D camera and F5, retain editability. No AI-specific hidden height generator. CLI and GUI same seed/recipe output canonical geometry/IDs/revision. Generated arrays never manually edited in campaign production.
- Receipt: normalized plan hash/version/catalog revision and selected seed; stage durations, height statistics/regions/actual cliffs, basin/outlet/actual width/drop/direction/area, anchor actual XYZ and reason, route length/grade/earthwork/skipped spans/connectedness, per-region nature counts/skips, hard pass/fail/pending vs soft deviations, protected modifications/diff, source/packet revision. Human-readable brief and machine JSON; no large dashboards. Plan/Draft/Final remain separate; receipt doesn't become runtime source of truth.

## 8. GUI and local editing
Existing '새 지도' 평지·프리셋·자동 생성과 지형 Generate group에서 '맵 초안 생성' 진입. 기본 모드: style, size/spacing/Play margin, base/range, seed/reroll, water style/off, ecology density/off, optional path generation. Without explicit anchors/routes, avoid making fake mandatory campaign routes; optional natural trail can be created only when selected. 기존 단일 프리셋/수동 조형 유지. 고급: region shape 지정/선택, per-region params/feather, terrain guide/anchor/route/protection reuse overlay/Location Note, water source/outlet inputs, import/export Plan JSON. Complex feature list via compact modal/side palette, not constant toolbar. No embedded AI, timeline/trigger editor, complex node graph. 
- 3D preview, plan overlay, hard diagnostics with actual problem location and generated counts; hide overlay in preview game. Preview/regenerate/cancel/apply, one Undo, existing locks. Slow generation show stage/cancel or coalesce only when necessary; not run heavy generator on each mousemove. Keep latest valid preview or original scene on error. Local regenerate in selection with protect outside; no automatic new seeds from hover. Save/reopen editable HMAP with authored heights, entities, water, cliff fan, connectors, notes. User can continue normal brush/sketch/grade/auto surface/flood/prop tools and save.
- AI plan import same schema/version validation and exact generator. Basic default works without plan JSON. UI only supports useful common operations; the advanced Plan file may carry detailed feature constraints without creating dozens of controls. Existing GUI style dark compact icon tooltips/palette, desktop viewport preservation. No separate full-screen app or unrelated UI redesign.

## 9. MD8 — actual generation order / acceptance / pilot
Generation order (single work unit, not eight separate sessions):
1. Normalize plan, bounds and semantic IDs; global landform + region blending → ridge/valley/cliff/basin/anchors + coarse route intent.
2. Shape actual outlets/basins → initial Auto Hydrology; resolve anchors/route corridors; grade only needed spans or fit declared crossings; re-resolve water and validate protected sites. Bounded iteration rather than cyclic endless resculpt.
3. Auto Surface → explicit fixed footprints and exclusion masks → deterministic natural scatter using shared profile/placement validator → final strict packet and assess. Actual gameplay entities/events are only explicitly planned, no random monsters. If a route fails after scatter, remove/reposition only conflicting automatically generated objects with receipt or report failed, never silent deletion of user objects.
4. Preview/select/apply in GUI and CLI, separate receipt, handoff SOP. Baseline generation and final scene comparison, actual samples, focused tests. All MD1~8 in MAP-DRAFT 1 same implementation session; no separate micro-milestones, excessive benchmarks, full stage production.
Mandatory sample set, at least 3 actual reproducible Plan/HMAP/receipt:
- A — plain/rolling mixed with ridge/pass and 2 connected sites, one natural path preserving elevation; region blending, material variation, protected glade, vegetation density gradients and actual slope contact. Same seed reproducibility/changed seed variation.
- B — ridged/valley river/bridge with multiple region styles, paths around actual slopes and water, forest/rocks/shore, playable/outer bounds. Required bridge allowed explicit endpoints; verify actual two-way movement and at least representative artillery shot. One failed hard constraint test (insufficient grade length, dry site flooded or forbidden route), meaningful receipt/no fake success.
- C — 1막 5장에 대응하는 독립 기술 표본: 큰 연결 산세, 약 15m 남동향 낙수, 상류 pool/하류 깊은 basin, 7~11m 정도 폭 후보(실제 기존 기획 입술 9.50m), 두 접근로와 낮은 의식터/중간 사격대, 암벽/절벽 소나무와 하류 숲. 기존 legacy 투영 좌표를 직접 이식하지 않는다. 실제 물의 width/drop/direction/connection, 보행/차폐, 3D 시각 결과 검수. 이 표본은 캠페인 5장이나 물길진 이벤트 구현 아님; full campaign opened/closed target aperture/multi-layer cavity가 필요한 경우 실제 지원/미지원 및 후속 인계 명시.
- 실제 GUI에서 빈 맵 생성/Plan import, region override 및 seed reroll preview, apply/save/reopen, 보호 영역 유지 상태의 국소 재생성, Undo/Redo, 새 자연물 개별 수정, F5 actual walk/shot. CLI 동일 recipe/seed와 HMAP/packet/receipt 주요 결과 parity. 같은 seed/hashes deterministic(환경별 부동소수 반올림 규약 유지). 자동 생성 후 raw height array 직접 수정으로 sample 성공 연출 금지.
- 실제 3D 전체·기본 2:1·낮은 시점 및 등고선/대표 단면. 기존 8 preset의 자연스러운 산세보다 복합 지형 경계가 인공적으로 보이지 않는지, 물의 연결, 산길·거점·숲 배치/밀도, cliffs와 sky/외곽 조화 평가. 수치/테스트만으로 미술 합격 선언 금지. 각 sample의 실제 route/protection 및 생성량 수치, baseline 대비 grade 조형량, 서로 다른 seed의 대표 변주. 같은 조건에서 대표 300~500 자연물 지도 한 번 정도 생성 시간/편집 응답성/F5 확인; 1000 stress는 Step 1 근거 재사용, 전 조합 반복 금지. SwiftShader/실기 구분.
- 최소 구현 파일: 위 §1과 작은 generator/plan validation/assessment 모듈, cte-map-cli, editor/map-size dialog/viewport 필요 범위, existing vegetation tools, relevant tests. Runtime/game files는 공통 계약에 꼭 필요한 수정만. 실제 도구 help/schema, 샘플 위치(예 topview/evidence/map-draft/ 또는 topview/editor/presets/draft/), screenshots, test commands, supported/unsupported predicates, performance and limitations. `WORLD_3D_MAP_DRAFT_STATUS.ko.md` 작성 및 공통 상태 링크; 실제 원격 작업 브랜치 push. Step 2/CTE2의 착수는 사용자 검토 후.

## 10. 이후 MAP-DRAFT 2 / CTE2·CTE3
MAP-DRAFT 2는 별도 기술 개발 세션을 하나 더 늘리는 것이 아니라 기존 CTE2의 01 연목 및 02 강 건너 상여길을 **새 SOP로 실제 완성**하는 파일럿이다. 1막의 기존 장별 사건, 전투, 배우·스킬·목표·컷씬 및 장간 저장을 기준으로 새 계획을 작성하고 생성기→GUI/CLI 국소 편집→실제 캠페인에서 검수. 5장 기술 sample은 MD1에서 만든 것을 계승하고 본편 실제 사격창/물막 이벤트 구현은 CTE3의 05 작업에서 확인. CTE2 결과로 SOP/default/필요한 국소 버그만 조정. 사용자가 두 장의 공간/미술/게임플레이를 검수한 후 CTE3의 03~10장 제작. 이후 막은 같은 생성·검수 interface를 사용하되 CAVE-1/도시/해안/하늘우물/무명사 특수 구조 등 별도 feature 지원과 실제 자산을 단계별 확장. 동굴 천장·overhang·복층·중력 왜곡은 일반 Height Map만으로 대체하지 않는다.

## 11. MAP-DRAFT 1 검토 및 MAP-DRAFT 2/CTE2 착수 계약 (2026-12-03)

### 11.1 검토 및 통합
MAP-DRAFT 1 기술 기반은 후속 제작에 충분하다. [완료판 STATUS](https://github.com/sys8994/honro/blob/bec9a6c855b3862f04a4be6b1fdb290d2fb3b9dd/game/docs/topview/WORLD_3D_MAP_DRAFT_STATUS.ko.md), `codex/map-draft-1` `bec9a6c855b3862f04a4be6b1fdb290d2fb3b9dd`; 검사 시 master `a8405bf4843eca87a2c74cb2db213e630a6184ee`. 이번 검토는 실제 코드·Plan/HMAP/receipt·원본 3D 및 등고선/단면을 대조한 결과이며 독립 빌드/브라우저 재실행은 하지 않았다. 51건 Node 검사와 build 통과는 Codex 보고. A: 59×49m, 392 자연물(소나무 123), 길 27.89m·최대 종경사 3.63°·길 grading 0. B: 56×51m, 339 자연물(소나무 103), 21.32m 교량 포함 길·94 정점 변경(평균 0.1826m/최대 0.7733m), 4.30m 폭/0.80m 낙차. C: 80×65m, 430 자연물(소나무 116), 8.08m 실제 outlet 폭·15m 수면 낙차·314.58m² 하류 수역, 두 길의 grading 0(단 별도 사격대/감시 거점 pad 101/96 정점 변경, 수계/지형 조형 포함 전체 수정량 0이라는 의미 아님). A 동일 seed 바이트 재현 및 다른 seed 변주, hard 실패 예제, CLI/GUI HMAP/packet parity, 지역 재생성 및 보호/Undo, 실제 F5 30Hz/B 교량 양방향·평사 예상/실제 일치가 보고됐다. A/C F5 약 3m 이동은 전체 필수 경로나 캠페인 수행 증거 아님. GUI 생성 미리보기 4.76/9.11/11.07초는 SwiftShader/병행 빌드 단회, 실기 FPS나 일반 latency 아님. 기존 인프라를 수락하고 별도 MAP-DRAFT 1.5 또는 전체 재개발을 만들지 않는다.
- 최신 origin/master와 MAP-DRAFT 1 결과를 안전하게 통합한 독립 `codex/cte2-map-draft-pilot` 또는 동등 브랜치. master의 작업 후 추가된 전투/기예·VFX·카메라/공용 런타임 및 다른 승인 병행 작업을 보존한다. 특히 shared engine/generated bundle/install/world3d-view/combat 변경과 원천/생성물 불일치 금지. PERF-VEG Step 2/CAM-Q1/CTE1.9 보존. PERF-VEG Step 3이 최종 완료됐으면 관련 에셋·렌더 변경을 검토해 계승, 미완이면 현재 Step 2 프로필로 진행하고 병행 세션 파일 변경을 피한다. 당시 CTE2 위임 범위는 독립 검토판까지였다. 운영 반영 이후의 완료 기준은 문서 상단을 따른다.

### 11.2 파일럿에 함께 포함할 제한된 보완 — 자연스러운 산세와 수계
실제 A/B/C 스크린샷/등고선을 보면 A의 구릉·숲·열린 길은 기능 표본으로 적절하지만 01의 산악 고저 경험을 대신하지 못한다(A base height range 약 3.60m, start→glade 고도차 약 0.55m). B는 두 둥근 수역과 직선으로 좁아지는 물길, 낮은 자유 낙수와 긴 직선 절벽/교량으로 인공 수로처럼 보인다. C는 높은 직사각형 region을 그대로 상단 산지로 사용하여 평탄한 넓은 고원·긴 벽/각진 림이 두드러진다. 15m 낙수 성립 자체는 성공이나 산지 미술의 최종 수락은 아님. [실제 A/B/C](https://github.com/sys8994/honro/tree/bec9a6c855b3862f04a4be6b1fdb290d2fb3b9dd/topview/evidence/map-draft).
1. Plan/seed/region masks와 landform을 먼저 개선. 높은 region의 rect 윤곽을 그대로 지형 실루엣으로 굳히지 않는다. polygon/circle, 연속 능선·지능선·안부·골짜기, 여러 스케일의 고저/방향/feather를 사용하고 높은 곳 내부도 산세가 이어지게. 기존 좋은 단일 프리셋의 품질을 기준으로 복합 생성에서 큰 산세·능선 연속성과 비대칭을 살린다. 01/02에서 과도한 평탄 공터나 상·하 두 평면, 규칙적 지형 띠 반복 금지. 자연물로 인공적인 지형을 숨기거나 raw heights 재작성 금지. 공통 field/mask 조합 자체 결함이 확인될 때만 국소 수정.
2. `map-draft-water.mjs`의 channelProfiles/poolWeight/basinTarget/shapeWater는 현재 seed↔lip 직선 축, basinRadius 기반 규격 분지와 완만한 원형 림, 모든 outlet에 명시 cliff seam을 넣는 경향(실제 B 0.80m outlet도 freefall)을 가진다. 자연 하천과 폭포를 구분하는 **작은 공통 개선**을 CTE2의 02 수계에 적용한다. 기존 골/낮은 지형/유효 수면·흐름을 우선 탐색하여 적합하면 그대로 사용; 필요한 수원/유출구/연결/깊이만 보정. 기존 지형에 따른 불규칙 물가·변동 폭, 대략적 구불구불한 계곡/guide 및 비대칭 분지(기존 valley/ridge/region 재사용), 기존 산세와의 전이를 개선. outlet 유형을 자동/연속 흐름/명시 낙수로 구분하는 최소 규약(예 mode:auto|continuous|explicit; 실제 schema에 맞춤), 작고 완만한 낙차마다 명시 절벽을 강제하지 않음. 계류·급류는 실제 경사와 Auto Hydrology v2, 실제 높은 폭포는 명시/급경사 낙수. 실제 수면/유출 폭·낙차/방향·연결·수심과 보호/기존 지형의 의미를 유지. 자연스럽게 열린 하류 및 실제 외곽 연속성. 원형 수역/직선 자체가 금지인 것은 아니며 의도된 연못·운하·직벽은 허용. 실측 오류 또는 실제 02에서 필요한 부분만 수정; 별도 CFD/침식/수계 엔진/높이장 해상도 상승 금지. 기존 3 sample/recipe와 generatorVersion 호환 및 이전 결과 재현, 바뀐 새 generation version/provenance 기록. 대표 B/C 회귀 및 02의 개선 전후 화면 한 번으로 검수.
3. 자연물 밀도는 total Doodad와 실제 나무 수를 구분. A/B/C는 각각 392/339/430 자연물 중 일반 소나무 123/103/116; cap 근처 숫자 자체가 산림 밀도 수락은 아니다. 01/02는 역할에 따른 숲 군집/여백, 낮은 식생, 암릉·물가를 기존 ecology 지역 프로필로 조율하고 실제 전투·컷씬 시야/이동을 막지 않게 한다. 모든 장에 동일 개수/자산 비율 강제 금지. 대형 렌더러 수정이나 모델 전수 재제작 불필요.
4. 보호 영역의 8×8 chunk 보수적 잠금, 영역 밖으로 이어진 물 재생성 제한 및 수 초 preview는 현재 허용. 실제 파일럿의 제작을 막는 경우에만 기존 국소 edit/진단을 우선 사용하고 최소 보완한다. preview를 매 마우스 입력마다 실행하거나 성능 전수 벤치 반복 금지. `lineOfSight`는 직선 검증일 뿐 실제 탄도 아님; `noPath`/routeBlocked는 현재 반례 발견 시 fail, 길 미발견 시 pending. hard pending을 묵시 pass로 변경 금지. 파일럿의 실제 장 기능에 필요한 접근 금지 조건은 actor 능력/실제 지형·보행·물리·미션 상태의 명확한 검수로 증명, 지원 안 되면 미검증. 일반 제약 solver 개발로 범위 확대 금지.

### 11.3 CTE2 = MAP-DRAFT 2 실제 두 장 제작
[CTE2/3 장별 수정계획 §3~4](WORLD_3D_CTE2_3_MAP_PLAN.ko.md)와 [AI 맵 제작 SOP](WORLD_3D_MAP_DRAFT_SOP.ko.md), MAP-DRAFT 1 STATUS/실행 가능한 3 sample을 따른다. 01/02를 각각 완성하며 01에서 공통 campaign CTE 진입 계약을 확인하고 02가 이를 재사용한다. 이 세션에 11.2의 필요한 공통 보완을 포함한다. 05 본편/03~10 제작 금지.
- 01 연목 고갯길: tutorial의 낮은 초기 전투/학습터, 자연 산비탈→안부·능선으로 연결된 상승/위치 변화(기존 의도 0→6m 이상을 실제 유효 루트에서 검토), 나무꾼/수레/산문/목교·계단 등 기존 지리 및 필수 사건/증원·대사·컷씬, 초반 설오 스킬과 목표 수행. 02의 큰 고저/수계와 미술적 차별화. 낮은 구릉 표본 A를 그대로 장으로 사용하지 않는다.
- 02 강 건너 상여길: 설오 높은 능선·포격 거점과 낮은 행렬/호송 경로를 분리, 강 굽이와 비대칭 양안/계곡·높은 암릉·중간 사격턱/실제 하강로. 고저차/거리와 기존 호송 기믹을 기준으로 실제 사격의 의미를 확인. 단순 교량 왕복만으로 02 수락 금지. 실제 행렬·호송 actor radius/지지면/이벤트 경유점, 기존 동행/구조/증원/비행 구역·승패·컷씬을 계승. 기존 01~03 MAP2/MAP3, 컷씬 detail 및 최신 활성 이벤트/actor IDs 우선. 이전 좌표를 신규 CTE 세계 m로 직접 복사하지 않는다. 
- 두 장 모두 장별 Markdown/recipe/초기 draft HMAP/최종 HMAP/receipt를 분리. 안정 semantic IDs 및 실제 anchor XYZ·support 대응표, 초기 계획과 변경량/이유. actual 3D에서 최대 1~3개의 의미 있는 seed 후보 비교부터, 자연 지형→기획 조건에 맞게 기존 편집기로 국소 수정, 자동 자연물/물길을 최대한 활용. 생성기 원천과 사람의 후속 수정 보존. 전체 height array 직접 작성 및 기존 MAP-3/노후 CTE 사본을 재포장하여 신규 제작이라고 주장 금지.
- **실제 캠페인 연동은 별도 필수 작업이다.** `topview/src/install.mjs` 현행 defaultVersion/saveVersion/loadField는 map3와 cte-lab/cte-editor-test에 집중, `campaign-field.mjs` prepareMap3/projectBattle는 MAP-3 anchor/spawn/convoy 규약, `cte/editor-playtest.mjs`는 stage1 custom battle로 actors/clear만 만들고 honroEvents=[]이다. 따라서 새 HMAP을 F5로 열기만 해서는 01/02 실제 캠페인이 완성되지 않는다. 기존 CTE packet과 actual campaign owner를 활용하는 최소 revisioned pilot map selection/manifest/loader/adapter를 구현한다. 01/02에만 명시 선택 가능한 검토 모드/브랜치에서 신규 지도 사용, 기본 운영/구판 MAP-3 원천·패킷/저장 보존. 전투 시작/배우·event ID·앵커·spawn sites/convoy·목표/컷씬 경로 및 카메라를 실제 XYZ support로 매핑, spawn/move/aim/actor ownership 및 기존 상태 머신·mission/encounter/content 재사용. `map.meta.map3`를 가짜로 설정하거나 custom F5의 authored-clear를 캠페인 승리로 대체하지 않는다. 기존 save revision 식별·resume/retry/다음 장·허공터/휴식터와 정합(현 승인 기능 보존, MAP-REST 추가 구현은 별도). 01→02 완료 및 02→기존 후속 장 진입/명시 인계, 구판 저장은 기존 판본 또는 기존 안전 재도전 규약. 새로운 캠페인/컷씬/AI 엔진 개발 금지. 미지원 기능은 blocker/미검증으로 보고.
- 실제 검수: 01 첫 조작부터 해당 장 핵심 사건/목표 완료→02 진입, 02 고지 설오의 아래 행렬 엄호·실제 호송/이벤트/승리/다음 장 연결, 실제 고저/포격/AI·예상/탄착 및 양방향 필요한 이동. normal/skip/reload 컷씬과 save/resume/retry 대표 경로. F5 편집·저장·다시 열기와 별개 실제 campaign mode에서 검수. 원천·실제 플레이·미술·캠페인 수락을 구분한다. 수치만으로 합격 선언 금지. 기존 51건 및 Step 1/2 근거 재사용, 필요한 focused regression와 대표 밀집 stage 실제 시점. 실제 GPU가 없으면 명시, 모든 조합 반복 검사 금지.
- 산출물 `WORLD_3D_CTE2_STATUS.ko.md` 및 MAP-DRAFT STATUS/SOP의 실제 필요 보완, 두 장의 plan/draft/final 및 실제 3D 전체/근경/등고선·단면·전투/컷씬 캡처와 재현 방법, 생성기 수정과 전후, campaign mapping·revision 및 시험 결과, 제한/미해결. 당시 두 장은 독립 브랜치에 제출했고 사용자 검토 후 CTE3(03~10)와 운영 반영이 이어졌다. CTE2의 당시 작업 범위는 01·02였으며 현재 배포 절차는 상단 기준을 따른다.
