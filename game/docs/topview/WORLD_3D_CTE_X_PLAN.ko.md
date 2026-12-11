# CTE-X — 정적 자유 3D 지형 및 자연 조형 통합 개발 계획

- 작성: 2026-12-09 KST
- 상태: X1–X3 대표 기술 검수 및 사용자 검수판 발행, X4 대표 기술 검수 및 runtime-only 빌드 통과. [X4 결과서](WORLD_3D_CTE_X_X4_REPORT.ko.md) 및 실제 발행 CI 참조. 2026-12-10 사용자 확정 §7–9의 프리셋/스테이지 분리 우선. X5 대표 기술 60/60·GUI·runtime-only 빌드 통과, 사용자 미술/조작 수락 대상으로 [X5 보고서](WORLD_3D_CTE_X_X5_REPORT.ko.md) 참조. 단계별 기술 Gate 이전 완료 주장 금지.
- 기획 기준 master: a93a529a6b78cb8155249c9ee2652d246b1b8ea1 (2026-12-09 14:26 KST). 착수 시 최신 origin/master 재확인.
- CTE-X는 기존 CTE의 확장 가칭이지 새 엔진이나 별도 실행 경로가 아니다.
- 입력: 사용자의 CTE-V1~V3 자유 지형 논의 및 HONRO_CTE_VOLUMETRIC_TERRAIN_REVIEW_20261209_V3.ko.md, 첨부 HONRO_CTE_SURFACE_RESEARCH_20261209.ko.md(R01~R10, 표면 생성·물리·에디터·검수), 12/09 추가 요구(브러시 randomness, 신규 지도 3종 및 프리셋, 중력/동적 지형 제외). 이 문서는 현재 구현 범위와 순서를 통합한 독립 인계서이다. 기존 CTE/HPX/MAP-DRAFT의 유효 계약은 계승하며 변경은 검증 후 정본에 통합한다.

## 1. 목표와 범위

**LESS DETAIL, BETTER ART. 사람과 AI가 같은 도구로 자연스러운 자유 3D 지형을 쉽게 저작하고, 게임에서 실제로 보행·도약·포격할 수 있게 한다.**

- 일반 지형: 기존 Z heightmap, 자연 곡면, 길/흙/풀, 수계/폭포, 절벽, 배치, MapPlan 생성 및 정식 1막은 유지한다. 기존 맵은 신규 옵션을 적용하지 않으면 원천과 geometry/collision/revision 및 외관이 변하지 않는다.
- 공동 지형: 바닥·자연스러운 측벽·높은 천장이 있는 실제 3D 자유 공간. 큰 동굴 방, 굴, 암반 돌출, 지형으로 생성된 종유석과 석주, 상하 통로. 2막의 거대한 공동 분위기를 확보; 실제 전술은 스테이지 저작에서 설계.
- 부유 지형: 기본 바닥이 없는 자유 공간에 독립된 닫힌 지형체. 큰 하늘우물 지형과 여러 크기·고도의 독립 섬, 자연스러운 상면·측면·하면. 오브젝트 장식이나 invisible floor로 흉내내지 않는다.
- 자연 조형: 기존 높이 브러시와 자유 시점 3D Sculpt의 양쪽에 조절 가능한 자연 변이(randomness)를 제공. 단순 랜덤 삼각형이 아니라 지질의 coherent 형상, 면 크기·분포·결·풍화 선택.
- 단일 정본: GUI·CLI/MAP-DRAFT가 동일 generator/evaluator, 렌더·HPX·탄도·배치·AI가 동일 실제 기하를 사용. 데이터와 기능을 별도 AI용 경로/실험용 엔진으로 분리하지 않는다.
- 이번 구현의 명시적 제외: 임의/회전/변수 중력, 턴별 지형 변화, 실시간 파괴, phase editor, 런타임 geometry swap, moving terrain/kinematic dynamics, 전체 캠페인 지도 재생성, 전역 고밀도 voxel, 다층 자동 유역·흐름, 광범위 신규 물성 밸런싱. 전역 g=(0,0,-9.81) 및 현행 HPX/탄도 규칙 유지. 장기 검토는 §10만 참고한다.

## 2. 확인된 기준 및 위험

이번 기획에서 최신 master의 AGENTS.md, game/docs/INDEX.md, topview/editor/map-size-dialog.mjs, terrain-noise.mjs, random-terrain.mjs, topview/src/cte/terrain-surface.mjs, terrain-finish.mjs, MAP-DRAFT SOP 관련 구간을 읽었다. 이전 V3의 동일 master 에디터/충돌 감사와 Surface 연구의 4baa94a 감사도 계승한다. 정적 열람이며 테스트 실행은 아님.

| 근거 (topview/ 기준) | 현재 계약 및 조치 |
|---|---|
| editor/terrain-noise.mjs | terrainHash, terrainNoise, terrainFade의 결정론적 2D value noise가 이미 있다. 그대로 쓰거나 공통 순수 함수로 추출하고 3D 확장을 검토. 매 프레임 Math.random 금지. |
| editor/terrain-edit.mjs:createTerrainStroke | 셀·vertex fan, stroke 시작 원본·최대 weight·raise/lower/plateau/smooth/heightLimit. 기존 경로 유지하며 자연 변이만 opt-in. |
| editor/map-size-dialog.mjs:makeNewMap | 기존 타일셋, 크기(m), 격자, startTerrain=flat/preset/random/draft, 자동 수계, TERRAIN_PRESETS가 존재. 새로운 mapType은 startTerrain과 다른 개념이다. 기존 dialog 및 일반 지형 프리셋 재사용. |
| src/cte/terrain-surface.mjs:cteGroundSurface | 기존 보간 및 조건부 midpoint, 최대 8 triangles/cell; 보호 셀/half와 cliff fan. 암반 프로파일은 새 기능. |
| src/cte/terrain-finish.mjs:cteTerrainFinish | 반 셀 lattice, connectedFan/normalRows의 평균 법선. 임의 노드와 crease/normal group을 지원하도록 선택적 경로를 보완하고 기존 fast path 보존. |
| src/cte/map.mjs:buildCtePacket, builder.triangle | CTE source→XYZ 공통 collision/render/fields. locked ground, hydrology, half 소유, triangle ID, support/placement cache, cteRevisionPayload 등 소비자 추적. ritual-grotto는 장 전용 절삭이고 내부 보행 동굴 정본이 아님. |
| src/world3d-collision.mjs:support, solidAt | XYZ sweep 재활용. ceiling으로 복수 높이 선택 가능하나 solidAt은 groundKinds 상향면 위쪽 교차 시 고체로 판단하는 legacy 가정. 닫힌 독립 body 및 공동의 내외부에 대해 정확한 고체 판정 필요. |
| src/cte/movement.mjs | surfaceId/XY 기반 route, bridge 전용 연결/clearance 및 void/deepWater/steep 제한. 일반 다층 span, 머리 공간, 연결 seam, 같은 surfaceId 내 다른 높이, 겹치는 섬을 확장. |
| editor/viewport.mjs:pick/orbit | ray→XYZ/normal/triangleId를 이미 반환. cell 주소/재질 추론 의존, orbit pitch 12~87°, 카메라 지표 상승 보정. free camera에는 snap 금지, 자유 body hit 및 단면 pick 보완. |
| editor/editor.mjs:updateSource | draft compile/cache/viewport/배치/성능 통계 있음. pointermove 전체 compile 금지. 동일 revision으로 정확한 commit. |
| src/world3d-camera-cutaway.mjs 및 world3d-view.mjs | 기존 포격/근접 카메라의 국소 dither 가림과 CPU faded 판정 재사용. 약 20% 잔여 coverage가 현재 구현의 출발점. 거리/뒤쪽/바닥 가정 일반화 필요. |
| src/hpx-world.mjs, hpx-body.mjs, world3d-combat.mjs | 고정 중력, XYZ sweep·접지·도약. 현 작업은 geometry 소비자 정합만, 중력/충돌체 회전/가변 가속도 개발 금지. |

Surface 첨부 연구의 1막 원천 지도 집계(당시 4baa94a): 01 0.8m /154×143/rock 2494, 02 1.0m /88×110/rock 2241, 03 0.8m /155×95/rock 3340. 현재 실측으로 재인용하지 말 것. 셀 간격과 facetSpacingM은 독립. 첨부에서 과거 CTE-Q의 35° 분류 rollback과 현행 코드 사이에 불확실성이 제기되었으므로 회귀 fixture로 확인한다. HPX 35° 보행 분류와 기존 마찰값은 변경하지 않는다. grass/path/dirt/rock material index 및 water substrate 순서 유지.

관련 정본: [AGENTS](../../../AGENTS.md), [INDEX](../INDEX.md), [CTE](WORLD_3D_CTE_PLAN.ko.md), [CTE-Q](WORLD_3D_CTE_Q_PLAN.ko.md), [에디터](WORLD_3D_CTE19_PLAN.ko.md), [HPX](WORLD_3D_HPX_PLAN.ko.md), [MAP-DRAFT SOP](WORLD_3D_MAP_DRAFT_SOP.ko.md), [CAMERA](../CAMERA_BOUNDS.md), [2막 인프라](WORLD_3D_ACT2_INFRA_PLAN.ko.md). 기존 기획의 장별 의도·서사 및 출고 자산 보호.

## 3. 데이터 및 기하 정본

저작 grid, 계산 해상도, surface facet 크기를 서로 구분한다. 평면 지형에는 legacy heightmap fast path, 특수 지형에는 닫힌 독립 terrain body와 국소 volumetric operation을 사용한다. 일반 지도도 국소 3D sculpt를 할 수 있다. Heightmap은 유효한 초기 지형 원천이지만 모든 map의 실물 바닥일 필요는 없다. 자유 공간의 XY grid/bounds metadata를 호환 목적으로 유지할 수는 있어도 가상의 바닥/지지를 생성해서는 안 된다.

source(기존 terrain + 선택적 body/region/profile/ordered sculpt op + seed/version) → 공통 compiler → XYZ geometry + provenance + solid/free-space + support/clearance/nav + collision/render/material. 기존 좌표 XYZ(m), Three.js XZY 변환 및 winding 보존. render용 normals와 실제 contact normals, surface orientation은 분리. visual detail과 물리 형상도 명시적으로 구별.

- Body는 stable id, shape recipe, transform, 재질/지질 region, operation list를 가짐. POC에서 스키마 이름 확정; optional 필드 누락 시 legacy 의미/해시 유지. 필요한 경우에만 version bump/migration. Heightmap 기반 solid는 cliff split/void를 포함한 실제 영역을 정의하고 해당 국소 범위에서 닫힌 volume으로 변환. 외부 기존 표면과 watertight seam. 내부 체적·경계는 동일 evaluator가 판단한다.
- CSG union/subtract 또는 local SDF + 국소 remesh가 관통/분리/합체에 필요한 topology를 처리. 작은 정점 이동은 선택적 세부조형/프리뷰; topology 불변 변형으로 관통 동굴을 해결했다고 간주 금지. CSG는 보간과 cap 접합이 안정적인 소형 fixture에서 기술 선택. 구형/ellipsoid/swept profile/parametric shell 등 생성식이 단순한 경우 analytic procedural mesh 우선 검토; 모든 공간을 voxelize할 이유 없음. 0.25~0.5m local resolution은 초기 후보일 뿐. 보호 두께, seam, 충돌/성능으로 결정.
- 공통 indexed surface emission: shared edge에는 동일 위치/분할 순서, C0 연속. normal/crease group은 별도. 기존 half ownership 및 stable triangle provenance를 가능한 유지; free geometry는 body/surface/patch 기준으로 주소 지정, cell ID 위조 금지. 위치를 대략 반 셀 lattice로 반올림하는 로직/그리드 paint 의존을 검증한다. 비정규 geometry에는 공통 메쉬 어댑터, 새 렌더 엔진 금지.
- 산지의 기존 CTE 보간/구조·수계 보호 그대로; 실제 3D 영역은 opt-in이고 물리 영향이 있는 경우 collision/revision/cache 무효화. 모든 편집·발행은 source의 결정론적 재생성. bake된 mesh는 발행물/캐시이며 무작위 런타임 업데이트 금지. 불필요한 전역 schema, 대형 의존성, shader-only 가짜 형상 금지.

## 4. 브러시 자연 변이 — 두 도구에 공통 적용

사용자의 'mesh node 좌표 randomness'를 그대로 independent per-node random offset으로 구현하면 삼각 피라미드/가시/뒤집힘/틈/경사 진동이 생긴다. 원하는 효과는 자연스러운 불규칙한 실루엣과 면이다. 아래 3개 층을 구분한다.

1. 브러시 변이: stroke가 의도한 변위의 크기/외곽을 공간적으로 상관된 noise로 조절. 예: signed depth s, direction d, falloff w, randomness a∈[0,1], bounded n(p/λ,seed)∈[-1,1]이면 Δp=s·w·(1+a n)·d. height brush는 Δz만, Sculpt는 방향 또는 체적 field의 경계를 변경한다. 완전한 물리식이 아니라 초기 제안이며 clipping, 보호점, heightLimit, 최소 두께 및 topology 제약 우선. 부호 뒤집힘 방지, 경계 w=0. CSG에서는 swept profile의 반경/깊이/SDF zero boundary의 bounded noise로 같은 조작 의미를 구현하고 새 geometry까지 검사. 세로 평평한 벽/종유석/암반을 손쉽게 자연화.
2. 노드 분포: surface remesh의 interior jitter/최소거리 sampling 및 constraint triangulation. shared boundary의 정점은 한 번만 canonical 결정. 기존 높이 편집의 XY grid를 무작위로 움직이지 않는다. 기존 heightmap에는 Z 변위만, 실제 submesh의 내부 node XY 분포는 profile/mesher가 관리. 3D Sculpt도 직접 모든 XYZ 정점을 독립 흔들기 대신 공유 표면의 coherent displacement와 mesh sampling.
3. 지속적인 surface profile: brush stroke가 끝난 후에도 지질/재질에 따라 나타나는 facet/절리/풍화. brush randomness와 별도로 제어. 동일 noise가 이중 적용되어 거친 표면이 되지 않게 amplitude budget/scale 구분. 작은 미세결은 shader/normal.

기본 UX: 기존 브러시 및 Sculpt 공통으로 '자연 변이' 0~100%와 '변이 크기(m)'(고급) 제공. 0은 기존 동작과 동일. seed는 고급, 명시적 다시 뽑기만 변경. 초기 기본값: 기존 지도/기존 툴은 0; 신규 자연 지형 프리셋의 변이는 preset에서 선택. 노출 슬라이더·초깃값은 실증 후 조정. falloff(영향 경계), smooth 도구(실제 표면 다듬기), randomness(형상 편차), facet size(표면 면 크기)는 독립. 단순 random마다 다른 결과 대신 stroke seed, 안정된 authoring/body-local 좌표, 시작 snapshot, fixed distance sampling과 stroke id를 기록. hover와 commit 같은 seed/함수/좌표; frame rate·pointer event 개수·재로드 무관. 같은 command replay=같은 geometry/hash; 취소·undo/redo와 copy/crop/resize/rotate/stamp 시 seed/좌표 계약 정의. height stroke 결과를 저장하는 경우 seed는 실행 recipe/receipt에 남기고 복원 시 다시 noise를 더하지 않는다. Phase 1에서는 raise/lower에 먼저 적용, plateau/heightLimit 정확한 목표 보존(plateau와 smooth는 randomness를 적용하지 않거나 별도 '자연화' 옵션을 명시하고 후속 검증). 보호 구조와 기존 물길은 compiler의 잠금과 유효성 검사 우선; 의도된 높이 편집 후 현행 수계 재계산/기초 오류 진단은 유지. 자연 변이가 몰래 지형을 수정하지 않는다.

## 5. Surface Profile — 첨부 연구의 핵심 반영

암반의 면은 위치가 이어지는 C0 표면이며 일부 기울기/법선이 불연속. flatShading 전체 적용 금지. 하나의 암판을 여러 삼각면이 공유하고 넓은 면과 좁은 파쇄면·방향성·풍화면이 공존해야 한다. 기존 흙/풀/길 곡면은 유지.

| 계층 | 제어 |
|---|---|
| 거시 지형 | heightmap/body/CSG, brush |
| 지질 영역 | 지역 mask, seed, 방향·층리, coherence |
| 표면 geometry profile | legacySmooth/fractured/layered/worn/granular, 비정규 면 및 relief |
| visual finish | 선택적 normal group, triplanar, 색/roughness/미세 결, 습윤·이끼 |
| contact material | 현행 HPX 재질/마찰을 그대로 사용, 시각 풍화와 독립 |
| detail asset | 자갈/암설/식생 및 큰 고체, 작은 입자는 불필요한 충돌 없음 |

첫 단계는 선택한 건조 rock region의 opt-in surface profile, half 내부 irregular split/jittered sampling + shared edge contract. 기본면의 높이 + 공간상 일관된 relief field를 평가; facetSpacingM은 m 단위. 모든 cell edge에서 noise=0으로 만들지 말고 shared edge가 동일 field를 평가하게 한다(보호 경계만 기존 surface에 정확히 고정하고 감쇠). seam/T-junction/zero area/자가교차 금지. 넓은 판 및 narrow crease를 구분할 수 있는 normal group을 최소 실증. 단순 무작위 높이 또는 삼각 타일의 flat shading만으로 완료 금지. 첫 구현은 1개 실제 profile(예: granite-fractured)과 legacy control, 방향성/풍화 파라미터의 소형 비교. 이후 면군/절리·3D 결·자갈을 단계 확장한다.

초기 후보(미측정): facetSpacingM .25~.55m, sizeVariation .0~.6, walkable reliefM .01~.04m부터, 벽/비보행 .05~.20m(후속). anisotropy 1~5, jointSpacingM .4~3m, coherence 3~15m, crease 20~50°, weathering 0~1, boundaryBlend .2~.8m. .15m 전면 적용 금지. Phase 1은 8~24 faces/cell 후보 A/B 측정 후 예산 확정. 실제 slope와 footprint가 기존 임계 35° 분류를 의도치 않게 바꾸면 진폭 감소/fallback 및 진단. 새 geometry는 렌더/충돌 동일 face로 발행. cache key에 profile/region/seed/version/halo를 포함하고 support placement·revision까지 갱신. 원래 wet half, 물가/폭포 lip/구조물/경로/기초/void/cliff 팬 보호. cliff wall 자체의 변경은 Phase 3/5.

프리셋 후보: legacy-smooth, granite-fractured, granite-vertical-joints, layered-slab, river-worn-rock, gravel-scree, cave-fractured. 각진/판상/풍화/자갈의 실제 차이를 의도. 3D 지질장은 world/body-space 3D 평면 방향을 벽·바닥·천장에 일관되게 투영(벽의 수직 결을 XY 방위각만으로 구현하지 않음). gravel은 초기에 기존 contact material과 visual/geometry profile 조합으로 가능성 검토; 새 material key는 shader/물성/발소리/water index/저장 등 모두 검증 후 승인. 미세 결·장식은 물리 표면과 분리. 한국형 화강암의 큰 노두와 수직 절리, 수평 판상 암반, 하천 마모면, 암설의 대비를 사용(첨부 연구 §5·§8·§9); 모든 rock이 동일 패턴을 띠지 않게 한다. reference: 설악산 암반 연구 https://doi.org/10.1007/s12371-018-0332-x ; terrain triangulation https://doi.org/10.1155/2008/316790 ; GPU Gems https://developer.nvidia.com/gpugems/gpugems3/part-i-geometry/chapter-1-generating-complex-procedural-terrains-using-gpu . 원문 연구가 제시한 관찰/후보이며 신규 구현의 검증 결과가 아님.

## 6. 3D Sculpt 및 편집 UX

기존 에디터의 Height Map 모드를 그대로 유지. 3D Sculpt는 자유 비행/시점(상·하·측면, 자유 pitch)에서 ray hit → 방향/범위 → 밀기·당기기·다듬기. 기본 camera forward를 stroke 시작 시 고정, 선택 surface normal/±XYZ. perspective pick ray와 camera forward 구분. 밀기=시선 방향, 당기기=반대, normal 모드는 inward/outward 규약과 화살표 일치. 반경/깊이/거리 m, 원형 먼저, shape와 falloff/softness, 자연 변이. 화면에 보이는 같은 body의 connected/front patch와 유한 depth를 기본; 뒤쪽 벽/다른 body 보호. 관통/합체를 명시적으로 선택할 경우 예상 영향과 경고, 허용된 solid 변화만 수행.

- Hover: 실제 영향을 받는 surface triangle/weight를 노란색으로 강조(원형 커서만 금지). press/drag: 정확한 형상 변화 ghost 및 필요한 section, 제거/신규 면·숨은 반대편을 구별. preview와 commit 공용 evaluator/seed/revision. coarse preview라면 오차/미확정 상태 표시; stale preview commit 금지.
- 클릭=지정 깊이, drag=변위 조정, release 1 transaction. 취소/undo/redo는 완전 복원. 초기에는 continuous hold 필수 아님. 필요한 경우 fixed-distance sampling. 카메라 이동 키는 기존 keymap 확인 후 모드에서만 적용. 자유 시점 카메라(예: WASD/QE, RMB look, focus, Esc), 단면 보기/상하 층 선택, 빈 공간 workplane 및 지형체 생성·Gizmo·복제. clipping은 편집 UI이며 실제 물리 절삭과 다르다.
- 기술 기본값(샘플 해상도/chunk/vertex)은 숨기고 반경·깊이·형상·부드러움·자연 변이·방향·표면 프로파일만 기본 노출. 프리셋을 쓰더라도 모든 지형에 동일 Sculpt 도구. 사용자/AI가 raw voxel/node arrays 없이 작업. AI는 GUI 모방 대신 동일 pure op/CLI, XYZ+direction+radius+depth+seed+targetBody 등의 의미 기반 명령. 수정 반경+halo만 갱신; hover에 전체 compile 금지.
- editor material/placement/anchor·resize/crop/copy/paste/stamp/undo/save/load/draft/regenerate/release의 새 data 보존, 지원 안 되는 operation은 명확한 진단 및 원천 보호. 후속 지역의 recipe로 기존 사람 편집을 덮지 않음.

## 7. 신규 지도 유형 및 프리셋 — 2026-12-10 사용자 확정

프리셋 생성과 실제 스테이지 저작을 엄격히 분리한다. **LESS DETAIL, BETTER ART.** 프리셋은 혼로 테마의 자연스러운 실루엣·깊이·웅장함을 생성하고 사람/AI가 동일하게 편집하는 지형 원천이다. 게임플레이 가능성은 생성 제약이나 수락 기준이 아니다. safeHop/도약·동선·AI 경로·보행·전투·클리어 검사, 그에 따른 seed 선별/자동 수정, 캐릭터·적·이벤트·이동 진목 등의 자동 배치를 금지한다. 고립된 섬, 거대한 고도 차, 절벽, 급경사, 좁은 동굴 및 단절은 결함이 아니다. 실제 스테이지는 별도 저작 단계에서 축지·진목·이동 진목·이벤트·원거리 공격 등의 전략과 동선을 설계한다.

새 지도 dialog에서 일반 / 공동 / 부유를 선택한다. 이는 초기 recipe 차이일 뿐 별도 엔진/배타적 형식이 아니다. 기존 일반 타일셋·크기·격자·시작 방식·자동 수계·MapDraft를 유지한다. 새 유형은 크기·높이·밀도·자연 변이·seed의 직관적 설정, 동일 evaluator의 실제 3D preview/명시적 다시 뽑기/확정을 제공한다.

| 유형 | 초기 프리셋 및 방향 |
|---|---|
| 일반 | 기존 전체 프리셋 및 자동 생성, 자연스러운 산지·계곡·협곡·암반, X1 Surface Profile과 높이 편집/수계 유지. 기존 결과 무단 변경 없음. |
| 공동 | 거대 암반 공동, 석주·종유석 공동, 깊은 동굴 협곡 중 최소 두 종류. 실제 바닥·벽·천장·석주/종유석 기하, 불규칙한 공간/높이, 비대칭과 자연스러운 굴곡. 직육면체 방·반복 배치 금지. |
| 부유 | 빈 공간 직접 저작, 중심 거대 섬, 여러 크기·고도의 섬, 거대 지형체와 작은 파편 중 최소 두 생성 프리셋. 기본 바닥이나 가짜 연결 지형 없음. 크기·고도·두께·분포·상하 실루엣에 다양성. |

공동/부유 초기 프리셋은 건조 지형. 다층 수계 미지원 및 기존 수계 보호. 실제 기하 유효성·고체/자유 공간·의도한 연결/분리만 검증하며 게임플레이 접근성을 보장하거나 강제하지 않는다. 적절한 seed는 미술/기하를 기준으로 선택한다. 사용자가 최종 미술/조작감을 수락한다.

## 8. 공통 기하 및 단계별 수락 조건

X1–X3 및 이후 기존 공통 엔진의 유효한 HPX·탄도·카메라·저장 계약을 계승한다. X3의 물리 실증과 X4 프리셋 게임플레이 검수를 혼동하지 않는다. 실제 스테이지의 이동·AI·전투·클리어 검수는 그 스테이지 저작의 범위다.
- 닫힌 Body 안/밖, 공동 내부 free, 정확한 winding, 동일 XYZ의 렌더/충돌/탄도, support 층 및 revision 보존. 기존 물성·35°·중력·공용 cutaway 유지. X4는 직접 영향 받는 기술적 비회귀 및 필요한 최소 런타임 읽기/렌더 smoke만 수행한다.
- X4는 거시적 저밀도 절차 기하와 국소 Local SDF/CSG·conforming prism을 우선한다. Body/Region/샘플/op 예산은 실제 생성·편집 기준으로 재검토하고 전역 고밀도 voxel화·단순 한도 상향을 지양한다. 변경되지 않은 body/region 재계산을 줄인다. GUI/CLI/MapPlan 공통 evaluator, Body 선택/이동/복제/삭제/크기/방향, 복수 Body/Region, Crop/Resize/Rotate/Copy/Paste/Undo/Redo/취소/저장·재열기, 좌표·ID·recipe·seed·revision·배치 정합. 위험한 미지원 조합은 이유와 함께 거부한다. 의도하지 않은 접합 오류·관통·얇은 형상 소실을 방지하되 의도한 얇은/관통 기하를 일괄 금지하지 않는다. 단면·작업 평면·Smooth·방향성 Profile 유지.
- X4 기술 검수는 mesh/seam/winding/중복·의도하지 않은 교차, render/physics 일치, 고체/자유 공간, 생성·편집·결정론·변환·저장, compile/load/brush preview/commit/triangles/heap/packet의 대표 실측에 한정한다. AI 경로·섬 간 도약·게임플레이 벤치마크 금지. 관련 기존 CTE/HPX의 기술 검사만 선별한다.
- 미술은 대표 실제 생성 화면을 개선하는 수단이며 반복 캡처/과도한 채점 체계 금지. 주관적 미술·조작감은 사용자 이관, 객관 기술 결함은 해결한다. 공식 캠페인 원천·패킷 변경/재생성 금지. 필수 기술 검수 후 runtime-only build/master/Pages 및 공개 에디터 생성·편집 확인. X5 자동 착수 금지.

## 9. 작업 분할 — 순서와 Gate

각 단계는 독립 결과 보고서와 실제 검증으로 종료. 다음 단계를 자동 착수하지 말 것. 모든 단계에서 origin/master와 변경 범위 확인, 병렬 작업 보호, 적정 worktree, 실제 code path, 기존 실패와 신규 회귀 분리. Phase 1은 좁게 가져가고 Phase 2에서 3D solid/brush 실제 연동을 조기에 실증하여 기술 리스크를 늦추지 않는다.

| 단계 | 작업 | 필수 완료 Gate |
|---|---|---|
| **X1 — 자연 조형 및 Surface 기반 (첫 작업)** | 기준 감사 + 기존 height brush randomness(raise/lower) UI/공용 순수 함수 + 암반 opt-in irregular submesh/crease 소형 POC. 제한된 region, seed, spacing/relief/sizeVariation/결·풍화 비교. 현행 compile/terrain-finish/cache/공통 collision 정본에 연결. | §9.1의 A~F. 사용자가 실제 에디터에서 자연 변이 0/ON을 조작하고 대표 rock surface를 비교 가능. 기존 맵 보존. |
| **X2 — 자유 시점 3D Sculpt vertical slice** | free camera/pick, meter radius/axis, push/pull + shared noise + yellow preview, click/drag+undo. 최소 닫힌 body/국소 CSG/remesh, empty workplane, save/reopen, GUI/CLI. 작은 dry tunnel/overhang(실제 topology) + 독립 floating solid. | 실제 geometry·solid classification·renderer/collision·HPX 기본 보행/벽/천장 hit 통합. 거대한 전체 에디터 전에 작은 PoC가 성공해야 함. 측정·실패보고. |
| **X3 — 일반 정적 3D 지형과 게임 통합** | 일반 heightmap와 3D local seam, 다층 support/span/route/placement, cavity·천장 종유석·상하 통로·floating hop, fixed gravity HPX/탄도/AI/저장, 공유 cutaway. profile의 자유 표면/3D 방향/벽 적용과 editor section. | 상하 보행 및 AI/투사체, dry cave/free space, 낮은/높은 천장 가림, 동일 packet 및 revision, 실제 스테이지 독립 테스트. 기존 1막·다리·수계 비회귀. |
| **X4 — 지도 유형 및 procedural presets** | dialog 일반/공동/부유, seed/실제 preview/preset, 공통 Body·Region 자유 편집/복제/변환, CLI/MapPlan, 성능 및 저장/발행 보호. | §7–8 기술 Gate만 적용. 공동·부유 각 2+ 프리셋과 빈 공간, 일반 보존, 실제 기하/결정론/편집/성능/공개 에디터. 게임플레이·safeHop·동선 검수 금지. |
| **X5 — 미술/표면 라이브러리 및 생산 수락** | fracture/large face groups, 3D joints/풍화/판상/자갈·암설·선택적 detail, 경계·성능 조정, SOP 정본화/통합 보고. | 대표 건조 1막 암반 opt-in 및 2막 공동/하늘우물 테스트 지도에서 실제 카메라 비교, 기술 acceptance와 사용자 미술/조작 수락 분리. 캠페인 변경/재생성은 별도 승인. |

### 9.1 X1 상세 — 이 단계만 첫 구현 세션의 범위

A. 최신 master의 AGENTS/INDEX와 §2의 관련 함수, CTE-Q 보호/triangle ID/normal, brush UI 및 history/save, tests, compile/cache/revision 경로를 읽는다. 기준 legacy source/packet/geometry hash와 영향 범위 baseline test/성능 수집. 기존 실패 기록. 기존 파일에서 필요 최소 수정만.

B. terrain-noise.mjs의 deterministic noise를 활용/공용화. m 단위 correlation length와 bounded amplitude, fixed seed/start snapshot, 보호·falloff·heightLimit. 기존 raise/lower에 '자연 변이'(0~100)와 상세 '변이 크기(m)'를 실제 editor control로 연결. 0 완전 legacy, ON으로 실제 Z형상이 변해야 한다. 동일 stroke command를 pure function/CLI에서 재현; 기존 저장은 결과 높이와 원천을 보존, seed/recipe 처리 명시. 이벤트 빈도·undo/redo·cancel·save/reopen 검사. plateau/smooth 등 범위 밖 옵션은 동작 의미 유지. 기존 noise generator와 중복 로직 불필요하게 만들지 않음.

C. 건조 rock test region(실제 1막01/02 복제 또는 작은 기존 lab, 공식 원천 수정 금지)에서 최소 opt-in geometry profile: spacing/size variation/relief, region seed 및 공유 edge, bounded irregular triangulation, crease/normal group, 방향·풍화 최소 비교. 기존 half와 cliff/void/보호 경계 준수. 필요 최소 source/region metadata만 사용; 복잡한 전체 profile palette/새 재질은 X4/X5. 기준 rock과 적용 rock을 실제 에디터에서 쉽게 비교하고 적용/해제할 최소 UI 혹은 fixture 선택 기능 제공. shaders만 바꾸지 않는다.

D. buildCtePacket의 실제 공통 emitter와 terrain-finish를 통과. cache/dirty halo/profile만 변경한 case/placement support/revision 검증. protected paths/water/foundations 유지, legacy bridge·depth movement 및 HPX/ballistics의 영향 범위 회귀. shared seam crack, T-junction, degeneracy, normal 반전/면수 폭증 없음. 동일 seed/source+version 재빌드 동일, 다른 seed 차이, 35° walkability 보호. 1mm 정합은 초기 후보; 기존 정밀도 근거로 확정. dry pilot 외 전 지역 활성화 금지.

E. 기술 검증: randomness 0 vs ON의 좌표 변화·부호·경계·결정론·UI mapping, event frequency, undo/save, cliff fan; irregular surface spacing/normal distribution/real geometry·render/collision positions, 기존 smooth 영역 유지, cache invalidate, 보행·support·jump/landing·projectile/preview·water/bridge seam 대표 fixture. legacy hash 및 기존 실패와 신규 실패 분리. 삼각 수·compile/brush·HPX/render 관련 실제 가능한 baseline A/B, 최소 대표 neutral/wireframe 및 실제 전술/AIM 화면(필요할 때만). 미술은 사용자 수락. 정량 수치 허위 보고 금지.

F. 실제 정식 editor에서 단계 기능을 사용 가능한 경로로 제공하고 git commit/push. 결과서 WORLD_3D_CTE_X_X1_REPORT.ko.md(기준/변경/사용법·재현·측정·pass/fail·남은 리스크·다음 X2 경계). 구현은 본 단계 한정, AGENTS 통합/발행 규칙 적용. 단, 공식 campaign 지도 변경은 금지; 실증 기능의 통합/발행은 opt-in 상태, 필수 기술 검사 실패시 안전한 branch에 보존하고 통합하지 말 것. 배포 성공/최신 반영 확인은 실제 실행한 경우만 보고. X2 이후 구현은 착수 금지. 신규 free camera/3D Sculpt/공동·부유 생성, 중력/동적 지형을 X1에 끌어들이지 말 것. X2가 사용할 common noise/geometry contract를 설계하되 미사용 미래 API를 미리 대규모 작성하지 않는다.

### 9.2 검수 공통 매트릭스

| ID | 적용 | 필수 검증 |
|---|---|---|
| V01 | X1+ | 신규 metadata 미지정 legacy 맵의 경우 source/packet/collision/visual/revision 보존. 기존 흙·풀 및 마찰 유지. |
| V02 | X1+ | 같은 seed/recipe/version/undo/replay 동일, seed 변경 시 변화, 실제 geometry 및 render/collision 일치. |
| V03 | X1+ | 공유 edge/half/chunk/rock↔grass/void/cliff/solid seam, 유효 삼각형, protected geometry/water/bridge/foundations. |
| V04 | X1+ | 표면 프로파일과 변이 옵션이 실제 형상 및 normal group에 반영, 반복 셀/삼각 보석/가시/매끈한 인공 면을 줄임. 기존 보행 분류, slip 및 물리 회귀. |
| V05 | X2+ | 임의 시점/축, 실제 yellow region·ghost와 commit, 얇은 뒤편 보호, 의도된 topology change, body/empty-space/undo/save. |
| V06 | X3 및 실제 게임 통합 (X4 프리셋 제외) | 상하 support/clearance/route/placement, ceiling collision, jump/landing/fall, projectile/preview/LOS, 물리 solidAt/free, stage save. |
| V07 | X3 및 영향 받는 카메라 기술 회귀 | 공용 cutaway high ceiling off / low blocker fade residual, visual picking vs real hit, 기존 AIM 및 전술 camera. |
| V08 | X4+ | 3종 recipe·preset·실제 preview·GUI/CLI/MapPlan 일치, 공동/석주/종유석 실제 기하, 부유 no floor, transform/crop/copy/roundtrip, 기술 오류만 검사. |
| V09 | 단계별 | measured baseline/triangles/cache/brush/load/heap/packet; X4 프리셋 HPX/route/게임 성능 벤치마크 제외; 미측정 명시, 비용 초과 개선. 필요한 대표 visual 검수. |
| V10 | X5 | 실제 profile 비교, 3D 절리/풍화 일관, 신규 material 소비자 및 physics, SOP·정식 빌드. |

테스트 후보: cte-surface, cte-editor-terrain, cte16-terrain-edit, cte17-stamp-surface, cte-editor-map-size, cte-depth-movement, cte-hydrology/waterfalls, cte-release, world3d-terrain/collision/ballistics, hpx-body/contact-regression/death-contact. 정확한 현행 파일/명령 및 범위를 조사 후 선택. 기능에 직접 관련된 테스트 중심, 전 스테이지 반복 플레이 금지.

## 10. 장기 연구 보관 — 현 개발 범위 밖

무명사 후기의 중력 방향 변화, 구형 공동의 outward field, 뒤틀린 띠/뫼비우스(비가향성·두께 있는 양면 구조), 위치별 중력과 국소 up·회전 capsule·수치 탄도·AI·camera 일반화는 별도 연구 승인 후 진행. 고정 중력으로 턴 경계 지형 전체를 회전하는 대안과 사전 bake된 phase의 원자적 전환도 비교 후보. 렌더만 회전하거나 collision field만 교체해서는 안 되며 HPX closure와 revision/placement/route/LOS/save까지 재연결 필요. 실시간 kinematic 회전, 연속 지형 파괴·변형은 더 높은 복잡성. 무명사 붕괴는 향후 정적 state authoring을 재사용할 수 있으나 이번에 phase schema/editor/rebind를 구현하지 않는다. 정적 body와 안정된 ID의 선택은 현재 기능 자체에 필요한 것만.

## 11. 현재 판단과 미확정 사항

이 문서는 기존 두 연구의 요구를 통합한 계획이며 실제 코드 변경/PoC/빌드/성능 검증은 수행하지 않았다. X1 우선순위(작은 표면 POC와 높이 브러시 → X2 3D vertical slice), CTE-X 명칭, noise 수식·parameter 초기값, 프리셋 이름, local CSG/mesher의 구체 선택 및 스키마는 제안이다. 기존 V3의 자유 Sculpt 우선 의도는 유지하되, 첨부 Surface 요구와 공통 자연 변이를 작은 첫 단계로 선행시킨다. X1 Gate 통과 후 X2의 topology 위험을 바로 실증한다. 사용자 추가 요구에 따라 동적 지형과 중력은 장기 연구에만 남긴다. 현행 테스트의 통과 여부 및 배포는 미확인. 기존 문서가 서술한 제안 기능을 구현된 사실로 간주하지 않는다.

## 12. X5 최종 저작 도구 기준 — 2026-12-10

**X5 최종 저작 UX 원칙 (2026-12-10 사용자 확정):** LESS DETAIL, BETTER ART를 코드/UI에도 적용한다. 기존 팔레트·선택·속성·보기·편집 명령을 재사용하고, 활성 도구/브러시 크기/강도/자연 변이를 중심으로 표시한다. 세부 수치/seed/격자/방향은 필요한 경우 고급 설정에 둔다. 위험한 관통 허용·작업 평면은 해당 조작에서 명시하며 안전 제한을 자동 해제하지 않는다. 별도 툴바·전용 편집 모드·실증 메뉴 누적·불필요한 단축키·내부 ID 노출을 금지한다. 프리셋의 미술 및 기하 기술 검수와 스테이지 검수를 분리한다. 기존 저작 동작·legacy recipe·공식 캠페인 원천/패킷 보호. [X5 작업 및 검수 상태](WORLD_3D_CTE_X_X5_REPORT.ko.md).

자연 지형은 큰 면군·중간 규모 geometry와 재질 미세결을 분리하며 단순 noise 증가나 고밀도 mesh를 금지한다. 기존 compiler와 단일 recipe/evaluator를 재사용한다. 일반/공동/부유 실제 조형, 기존·신규 profile 비교, 선택/변환/Undo·Redo/저장, 대표 반응성 및 기본 컨트롤 감소를 확인한다. X5 이후 임의 중력·동적 지형·다층 수계·실제 후속 장 저작을 자동으로 확대하지 않는다.


**X5 후속 조작 정상화 (2026-12-12):** 자유 3D 조형의 좌클릭은 단일 조형, 좌드래그는 최초 표면 위의 실제 경로 샘플링 및 한 획 Undo/Redo로 정의한다. 표면 브러시 외곽은 실제 변경 삼각형의 유무와 별개로 표시하며 불가 시 빨강 및 사유를 표시한다. 일반 높이맵은 재질을 암반으로 자동 전환하지 않고 기존 높이 조형을 직접 사용한다. 자유 방향·동굴·관통은 기존 명시적 3D 영역 및 보호 조건을 유지한다. 우클릭 드래그는 일반/자유 시점 공통 화면 이동, 중클릭 드래그는 회전/시선으로 정의한다. [조작 정상화 실행 계획](WORLD_3D_CTE_SCULPT_UX_FIX.ko.md). 구현·검증 상태는 후속 보고와 CI 증거로 판정한다.
