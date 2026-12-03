# HONRO CTE1.7 — 지형 제작 자동화, Play Bounds 및 맵에디터 UIUX 상세 수정 계획

> **2026-12-03 후속 확장:** [MAP-DRAFT 초안 생성 시스템](WORLD_3D_MAP_DRAFT_PLAN.ko.md)은 기존 8종 preset/Context Fill/Sketch/Path Grading/Auto Surface/Stamp를 공통 생성 파이프라인으로 통합한다. 수계·자연물·지역별 style·기획 제약 및 GUI/CLI를 추가하고 기존 단일 도구/수동 편집/Undo를 보존한다. 이번은 MAP-DRAFT 1 인프라, 실제 장 재제작은 후속.


> **PERF-VEG 연계 (2026-12-03 기획):** [자동 랜덤 배치 및 경사 적응](WORLD_3D_PERF_VEG_PLAN.ko.md)이 자연물 팔레트·개별 외형 및 접지 개선의 정본이다. 자연물은 기본 크기/방위각/색/형태 Seed를 배치 후보에서 결정하며 actual slope/절벽 face anchor를 지원한다. 유닛 보행/건물 기초는 기존 계약 유지. 아직 미구현.


> **2026-12-03 후속 승인:** [CTE1.9 Terrain & Water Polish](WORLD_3D_CTE19_PLAN.ko.md)에서 교량·계단·경사로를 임의 연속 방향으로 자동 접합(선택적 8/16방향 스냅)하고 8방향 이웃 기반 재질 블렌딩 및 수계 그래픽·성능을 보완한다. 기존 구조물/편집 UI와 자동 수계 계약 유지, 새로운 복잡한 도구 추가 금지.


> **2026-12-03 후속 승인:** [CTE1.8 Auto Hydrology](WORLD_3D_CTE18_PLAN.ko.md)가 신규 수계 제작의 우선 계약이다. 최신 CTE1.7 및 후속 에디터 기능을 유지하며 폭포는 구조물 대신 지형과 수역으로부터 자동 파생한다. 계류·급류·경사 폭포·자유 낙수 모두 이번 범위. 기존 수동 폭포 및 특수 기믹은 호환/명시 이행한다.


2026-12-02 KST · 사용자 승인 기획 / 구현 전. [CTE 총괄](WORLD_3D_CTE_PLAN.ko.md) · [CTE1.5](WORLD_3D_CTE15_EDITOR_PLAN.ko.md) · [CTE1.6](WORLD_3D_CTE16_PLAN.ko.md) · [CTE2/3](WORLD_3D_CTE2_3_MAP_PLAN.ko.md). 신규 맵의 제작 생산성을 높이는 마지막 인프라 작업. P0~P2와 UIUX를 이번 한 세션에서 모두 구현한다. 우선순위는 구현 순서/중요도를 뜻하며 P1/P2를 생략해도 된다는 뜻이 아니다. 운영 캠페인 교체 및 CTE2/3은 별도 승인.

## 0. 현재 기준과 작업 경계
조사 기준 master `d5b108f5d44bf70efe4139fb8a787f74c9ad761f`, CTE1.6 완료 브랜치 `codex/cte16-water-editor` `cdf5f9e95c028b30140848b09d93cb56e544845a`. CTE1/1.5/1.6 및 ART-SKY 통합이 해당 브랜치에 존재하며 운영 master에는 아직 미병합. 최신 origin/master와 실제 ancestry/diff 확인 후 별도 CTE1.7 작업 브랜치에서 선행 구현과 최신 master를 안전하게 통합한다. [CTE1.6 구현·검수 결과](https://github.com/sys8994/honro/blob/cdf5f9e95c028b30140848b09d93cb56e544845a/game/docs/topview/WORLD_3D_CTE16_STATUS.ko.md), CTE1.5 상태/기획, CTE1 데이터/물리 규격을 읽는다.
- 기존 `topview/editor/random-terrain.mjs`는 4종 생성기, correlated value noise, domain warp, 주 능선 및 분기, 선택 경계 2셀 feather, split fan의 동등 delta를 구현했다. 그러나 선택 영역 내부 독립 후보를 생성/정규화하고 경계에서 섞을 뿐 주변 경사·능선 연속성을 추론하지 않는다.
- `terrain-edit.mjs`의 resizeMap/extractMap은 9방향 anchor, 월드 origin/기존 좌표 보존, crop 영향, 새 영역 초기값과 cliff fan 처리를 지원. 자연 확장 생성은 없음. playBounds가 기존 지도 외곽과 일치하면 새 외곽으로 이동하는 기존 동작을 수정해야 한다.
- `map.mjs`는 grid/packet.bounds, source.playBounds, environment.cameraBounds를 이미 구분. movement.mjs는 playBounds를 보행에 적용, install.mjs가 실제 전투/camera 계약에 연결. 그러나 GUI에서 범위를 그리거나 편집할 수 없으며 모든 entity/Doodad 배치도 playBounds로 제한되어 있음. projectile/collision은 전체 지형의 bounds를 재사용한다.
- `editor.mjs`의 terrainPalette/renderPalette 및 index.html/CSS는 많은 텍스트 버튼·브러시 크기·높이 프리셋·카메라/도구 설정을 한꺼번에 노출. 신규 도구 수만 늘리면 UX 악화. UI 개편은 필수 범위이며 기존 기능/단축키/Note를 제거하는 방식 금지.
- CTE1.6 기존 수역, waterPolicy/depth 0.5m, half triangle flood, waterfall lip/flow, 이전 판본 호환, F5/저장 격리, 30Hz/AI/AIM-3D/ART-SKY/기예/VFX/UI를 보존한다. 편집기 내부 CSS/DOM과 공통 CTE만 필요한 범위 수정. 신규 프레임워크/서버/LLM/유체·침식 시뮬레이션 금지.

## 1. P0-A — 전체 지형과 플레이 영역 분리
### 1.1 데이터와 실제 정책
기존 계약을 재사용: Terrain Bounds는 grid 원점/크기/셀의 전체 실제 월드 XY 사각형, Play Bounds는 그 안의 축정렬 사각형, Camera Bounds는 실제 카메라 중심 이동/초점 제한이며 카메라 eye/가시 범위는 별개. 신규 임의 다각형/복층 영역 시스템 금지. 기존 파일 playBounds 누락 시 전체 지형을 기본으로 한다. 새 지도는 명시 playBounds를 저장하고 전체 지도와 일치하는 0-margin도 허용. 사방 8~12셀(1.6m 기준 12.8~19.2m)은 권장 프리셋이며 강제하지 않는다.
- Terrain: 전 영역 편집, 실제 수계·절벽·재질·지형 지지/충돌. 외곽은 가짜 스커트 또는 별도 dummy terrain이 아니라 같은 CTE 원본의 연속 지형이다. ART-SKY는 먼 산세를 계속 담당한다.
- Play: 일반 아군/적/NPC/전투 건물·목표 배치와 이동, AI, 지상/공중 조작, 소환·도약/강제이동 착지와 정상 스폰은 기존 의미에 맞게 playBounds 안에서만. 몸체 반경/기초 폭 검사. 외부로 이동·스폰·착지 허용되지 않아야 한다.
- 외곽의 나무·바위·장승·장식용 건물과 연결 구조물은 전체 Terrain Bounds에서 실제 재질·경사·기초·충돌을 검사한다. 전투 건물과 유닛은 Play Bounds 안에서 배치한다. 소품과 구조물이 플레이 영역까지 걸치면 실제 충돌과 점유가 적용된다. 수역에 들어가는 오브젝트는 현행 수중 배치 규칙을 따른다.
- 탄은 Play Bounds를 넘어 실제 외곽 지형/물/소품에 충돌·반사/착탄 가능. 경계 자체에 가짜 수직 벽·조기 소멸을 추가하지 않는다. 전체 Terrain Bounds/기존 투사체 수명·월드 경계를 사용. 실제 스킬 설치/착지/소환은 플레이 영역 정책을 따른다. camera arm과 전체 실제 지형 support/sweep, ART-SKY 전환 유지. 카메라 중심은 기본 playBounds 또는 현행 cameraBounds 명시값, 사용자 변경 가능. 카메라가 실제 보이는 범위는 제한 사각형보다 클 수 있다.
### 1.2 GUI
별도 편집 계층 추가 금지. 파일→새 지도 및 도구→맵 영역 설정(또는 지도 속성)에서 전체 크기와 플레이 영역 inset/직접 사각형 입력, 기본 카메라 영역 자동/수동 설정. 도구 선택 시 실제 월드 셀 기반 노란 Play Bounds 사각형의 모서리/변 핸들 드래그, 재지정/수치 입력. 카메라 범위는 다른 점선/색으로 구분. 지도 밖 부분은 약한 음영, 3D 지표에 붙는 경계와 미니맵에 동일 표시, 보기 메뉴에서 표시/숨김. 편집기 카메라는 전체 지형을 이동하고 영역 밖 편집 가능. 게임에서 경계선은 기본 숨김(디버그 제외), 편집 경계/오버레이가 피킹/포격 충돌면이 되지 않는다. 크기·m 및 면적비를 표시.
변경 preview→적용, 잘못된 사각형/경계 밖 기존 배우·목표·Location 참조/연결 구조 영향 표시, 자동 삭제/이동 금지. Location Note는 전역 저작 영역에 가능; 실제 이벤트 생성은 AI가 기존 계약으로 처리. resize의 기본은 명시 playBounds 월드좌표 유지, 일부 크롭 시 명시 preview 및 intersection, 유효하지 않으면 사용자 재설정 필요. 사용자가 원할 때만 플레이 영역도 확장하는 옵션. 기존 누락 값은 기존 전체 범위를 한 번 확정 후 resize. cameraBounds auto/explicit 의미 및 rotate/flip/mirror/crop/Undo/Redo/JSON roundtrip 일치. 기존 CTE1.6 테스트에서 playBounds=old 전체일 때 무조건 확장되는 가정은 새 의도에 맞춰 수정하고 이유 기록. 최초 생성/기존 파일/호환성 각각 확인.

## 2. P0-B — Terrain Preset 라이브러리 8종
Tileset(재질/자산/환경)과 지형 형상 프리셋을 분리. 기존 rolling/ridged/valley/mixed를 계승하고 4종 추가. 모든 유형을 서로 다른 큰 형상 함수 + 공통 correlated noise/detail로 구성. 각 프리셋은 사용자에게 이해하기 쉬운 이름, 짧은 용도, 대표 미리보기, 기본 고도차/상관길이/세부 굴곡/방향을 가진 작은 등록 데이터. 아래 값은 1.6m 셀 혼로 전장용 추천 시작값, 사용자 변경 가능.
| 프리셋 | 기본 형상과 초기 고도차 |
|---|---|
| 들판 plain | 넓은 평지와 완만한 작은 굴곡, 0.5~2m. 완전 flat 반복 대신 절제된 변주. |
| 구릉 rolling | 상관된 둥근 구릉, 2~6m. |
| 산악 능선 ridged | 뾰족한 crest, 주/가지 능선, 비대칭 산세, 6~15m. 기존 sharp ridge 기반 개선. |
| 산마루/고개 pass | 양측 고지 사이 낮은 안부/가로지르는 접근, 5~12m. 두 산의 단순 가우시안 합만 쓰지 않는다. |
| 암벽/절벽 escarpment | 불규칙한 경계 양측 독립 고도, 실제 cliffEdges/splitVertices로 3~12m 낙차, 상단/하단 굴곡. 급경사만으로 절벽 흉내 금지. |
| 계곡/협곡 valley | 연속적으로 굽은 골짜기와 양측 사면, 4~12m. 수역은 별도 Flood Fill. |
| 분지 basin | 비대칭 저지/둘러싼 높은 지형, 3~8m. 중심만 낮은 원형 가우시안으로 통일하지 않는다. |
| 복합 mixed | 연결 능선·분지·계곡·평지 조합, 4~15m. 의미 없이 모든 면에 노이즈를 뿌리지 않는다. |
8종의 실제 유효한 .hmap.json 샘플(같은 기준 크기·Seed/대표 파라미터, 필요시 각자 기본값)을 topview/editor/presets/ 또는 기존 editable/cte 예제 위치에 두고 파일→예제/프리셋 갤러리에서 로드 가능. 썸네일은 실제 생성된 지형을 동일 카메라로 렌더한 것, 레퍼런스 사진으로 구현 결과를 대신하지 않는다. 빈 예제에는 필요한 경우 최소 테스트 아군 시작점을 둬 F5 실행 가능하게 하되 캠페인/이벤트 맵은 만들지 않는다. 프리셋 생성은 Seed 재현/다시 뽑기, 범위, base/range/correlation/detail, 필요시 방향/날카로움. 단순 parameter preset만이 아니라 실제 다른 형상. 절벽 생성은 공통 topology/validator, 선택 경계 보존, 기존 cliff와 교차 시 분할/진단. 신규 명시 절벽은 escarpment나 명시 스탬프 모드에서만; Add/Naturalize/Context Fill 기본은 기존 위상을 보존.

## 3. P0-C — Context Fill, Extend, Naturalize
기존 랜덤 지형 대화상자를 Generate(신규/대체), Context Fill(주변 맞춤), Naturalize(기존 큰 형태 유지/add)로 통합. Extend는 resize 및 외곽 자동 생성에서 같은 경계 보정 함수를 호출한다. 공통 순수 함수와 작은 설정만 사용. 기존 랜덤 add/replace는 동등 기능으로 유지.
### 3.1 주변 정보 추출과 경계 조건
선택 영역 주변 4~8셀(가용 폭/크기에 따라 제한)과 실제 fan/triangle 높이에서 평균/median, robust 범위(P05/P95), 국소 기울기, roughness, 상관 길이, 주 방향(간단한 slope/gradient covariance 또는 구조 텐서)을 추정. 빈/완전 평지/표본 부족 시 선택 프리셋 및 기존 기본값 fallback; 수치 불안정한 방향은 강제하지 않는다. 기존 절벽·void 경계를 넘어 무관한 높이 통계를 평균내지 않음. 특징이 뚜렷한 경우 능선/계곡의 방향을 주변에서 계승. 사용자 Auto(기본), 지정 프리셋, Seed/굴곡 강도 정도를 주 옵션; 나머지는 고급 설정으로 접음.
기존 경계 정점과 선택 밖 원본은 정확히 불변. 높이 C0 일치, 인접 기존 삼각면의 진행 방향 gradient를 첫 내부 링에서 제한 외삽하여 불필요한 slope jump를 최소화. P1 삼각면은 수학적 C1 연속을 엄밀하게 만족할 수 없으므로 기울기 근사/실제 seam 품질로 검수. 후보 G를 세계 좌표 기반으로 생성하고 주변 제약 H0-G를 보정: 간단한 거리 가중 보간/경사 외삽 + smooth blend 우선; 필요 시 소규모 screened Laplace 보정 (Laplacian(C)-C/L^2=0, 경계 C=H0-G), 또는 동등한 가벼운 방식. 전체 맵의 전역 PDE/최적화, 딥러닝 모델, 추가 dependency 금지. 과도한 외삽으로 극단 고도/불가능한 fan이 생기지 않도록 robust clamp/제약; 완전 보존이 어려운 경우 미리보기 진단. 고정 경계값과 기존 명시 절벽 낙차는 clamp로 파괴하지 않는다. 목적은 경계 수치만 맞추는 것이 아니라 능선·골짜기·사면의 시각적 연결성을 만드는 것.
### 3.2 Context Fill
Terrain 선택 사각형에서 주변 context를 기반으로 빈 구역/부자연스러운 구역을 새 형상으로 조형. 현재 전체/선택 범위 및 preview/apply/cancel, reroll, 한 작업 Undo 유지. 경계와 기존 수역·구조·Note/유닛·재질은 자동으로 재작성하지 않는다. 명시 절벽 팬의 기존 높이차 유지, 필요시 내부 팬별 같은 delta. 생성으로 기존 물/배치가 부적합해지면 draft 오류/재채우기 유도. 선택 영역 1셀처럼 변경 가능한 내부가 없으면 설명 표시. 자동으로 외부 데이터를 변경하지 않는다.
### 3.3 Extend / 외곽 경관 생성
resize에 초기값/주변 자연 확장(기본 권장)/지정 프리셋 선택 추가. 9방향 anchor, 증가·감소 혼합 및 corner 영역을 하나의 새 영역 mask로 처리, 독립 띠 생성 사이 이음새 금지. 남는 기존 셀·정점/fan·물·ID/Note/오브젝트의 월드좌표 정확히 유지. 기존 경계에서 height/gradient 및 능선·계곡 방향을 이어가고 멀어질수록 새로운 noise/form의 영향 증가. 경계에서 원래 물길/산길을 지형 형상으로 이어줄 수 있으나 수역 membership/경로/배치는 자동 변경하지 않는다. 수역이 확장 가능하면 재채우기 안내. 새 영역 재질은 초기값 또는 인접 재질/선택 Auto Surface로 적용. 기존 재질은 불변. 기존 절벽이 경계를 만나면 fan/edge를 적법하게 이어가거나 기존 taper 방식 유지, 낙차를 평탄화하여 없애지 않는다.
절대 world XY의 seed noise + 고정 스케일, 영역 중심/최소·최대에 의존하는 정규화 금지(Extend 및 contextual noise). 같은 월드 좌표의 원천 노이즈 재현, 이미 확정한 높이는 절대 다시 생성하지 않는다. 연속 확장과 한 번 확장의 결과가 boundary-conditioned 보정 때문에 완전히 동일할 필요는 없지만, 기존 영역 불변과 이음새가 핵심. 도구→외곽 지형 자동 생성은 기존 Play Bounds 외부만 mask로 생성(내부 및 경계 정점 불변), 필요 시 맵 여백 확장 옵션. 이미 외곽에 사용자가 만든 부분은 적용 대상과 덮어쓸 범위 명확히 표시/preview, 별도 복잡한 영역 보호 시스템 없음. 생성 결과는 원본 높이장에 저장. 먼 원경은 ART-SKY 담당.
### 3.4 Naturalize
기존 add 개선: 기존 macro relief/경사 방향 유지, mean≈0인 상관된 작은 변위, 주변 roughness 기반 default; 경계 feather/절벽 보존. 큰 능선이나 골짜기 방향을 새로 만들거나 통행을 무의미하게 차단하지 않음. 물/기초/명시 보존 영역의 invalid 진단. 다른 도구와 같은 preview/Undo/seed 재현. 큰 형상/기본 고도 유지 여부 및 전후 실제 표면을 비교.

## 4. P1 — Terrain Stamp 및 Auto Surface (이번 구현 필수)
### 4.1 Terrain Stamp
기존 copyTerrain/pasteTerrain/transform 및 상대 고도 offset을 재사용한다. Terrain 선택→스탬프로 저장(이름, 간단 썸네일/크기/기준 높이)→갤러리에서 선택→위치/회전/반전/절대·상대 높이 또는 Z offset 선택→미리보기→적용. 라이브러리는 파일 export/import 가능한 작은 JSON(기존 지역 복사 구조 기반)과 기존 브라우저 로컬 설정으로 충분, 서버/DB 없음. 기본은 지형 높이·재질·명시 절벽, 수역/구조물 포함은 현행 copy 기능과 호환되는 경우 명시 옵션. 유닛/Note는 기본 미포함, 기존 원본은 보존. 유저 스탬프 재사용 및 기본 8종 프리셋의 지형 일부 복사 가능. 경계 블렌딩은 내부 feather로 기존 이웃과 연결, cliff fan/위상 및 물 참조 검증; 불법 겹침/회전/대각선 remap은 draft 진단. 크기 변경은 동일 셀 크기에서 정수 영역 리샘플링/단순 1~2개 배율 등 안전한 최소 방식만, split cliff/water를 자동 변환해 깨뜨리지 않는다. 복잡한 스케일 변환이 안전하지 않으면 제한과 이유 표시. 임의 mesh stamping, procedural asset graph 금지. 한 번 적용=Undo 한 번.
### 4.2 Auto Surface
Terrain 선택/전체/외곽 범위에서 높이·경사·실제 wet polygon/수변 거리 기준으로 기존 tileset 재질 grass/dirt/rock/path 중 자연 재질만 자동 제안. 기본 규칙: 완만한 건조 지면 grass, 급경사/노출 능선 rock, 물가/강바닥 dirt 등. 실제 지형 단위에 맞춘 초기 경사 threshold와 전이 band를 문서화하고 간단히 조절 가능. 색칠 결과만 변경, 높이/절벽/물/배치 불변. 기존 path 및 수동 지정 재질은 기본 보호(선택 영역에서 기존 값 유지/초기 재질만/전체 대체 중 명시 옵션); 수변 돌/이끼는 실제 tileset에 없는 가짜 새 재질 ID 만들지 않는다. seed와 의미 규칙으로 경계 변주, checkerboard 금지. preview, apply/undo, 기존 도구로 수정 가능. 새로운 셰이더/재질 엔진 만들지 않음. 기존 구조물 기초와 재질 허용 조건이 깨지는 경우 draft 진단.

## 5. P2 — Sketch-to-Terrain 및 Path Grading (이번 구현 필수)
### 5.1 Sketch-to-Terrain
Terrain의 생성 기능 그룹에 가이드 그리기(능선/골짜기 두 가지) 추가. 실제 XY 지면에 클릭/드래그하여 polyline, 점 이동/삭제/취소, 기본 width(m), 상대 높이/깊이(m), Soft/Hard 정도만. 중심선을 따라 거리 기반 profile(crest sharp/valley) + 기존 seeded correlated detail, 양끝 taper 및 경계 feather, 주변 context와 합성. 주 능선/보조 능선은 사용자가 여러 가이드를 차례로 적용해 만들 수 있어야 한다. 절벽 생성과 혼동 금지: 연속 형상 기본, 명시 절벽·void·잠긴 영역/선택 범위 밖을 자동으로 넘어 수정하지 않음. 가이드는 미리보기 임시 데이터로 충분하며 실제 결과는 CTE 높이장에 저장. 필요 시 가이드 재편집 편의 최소 metadata, 거대 spline/node editor/constraint graph 금지. 물길 골짜기는 지형만 파고 물은 CTE1.6 Flood Fill로 후속 채움.
### 5.2 Path Grading
사용자가 산길 중심선을 그리면 폭(m) 내의 급한 요철을 완화하고 기존 경사·시작/끝 고도와 주변 지형을 최대한 유지. 기존 path 재질 적용 여부는 단순 체크 옵션. 경로 중심의 arclength에 따른 높이 profile에서 endpoint/필수 고도 조건 고정, 방향 경사/횡경사와 실제 캐릭터 폭 검토. 기본 목표 경사 CTE 보행 한계 35°보다 낮은 사용자 선택값(예 20~25°); 기존 이동 물리 상수 자체를 변경하지 않음. 고저차/거리상 불가능하면 최소 필요 길이(Δh/tanθ 등의 하한) 및 실제 문제 구간 표시, 자동으로 길을 돌아가게 만들거나 끝점/절벽·수계/유닛을 몰래 이동하지 않음. 검수는 centerline 뿐 아니라 실제 지형 triangle 및 폭 전체 support/경사·deep water·cliff·기초와 movement.walk/route로 수행. 목표 범위를 만족 못하면 불가능/수동 조정 안내; 강제 적용 허용 시 명시 draft 진단. 국소 smoothing/보간으로 해결하고 범용 도로망, NavMesh 재작성, 자동 길찾기 최적화 엔진 없음. 명시 절벽을 무단 제거하거나 가짜 보행 연결 금지. 자연 산길은 별도 ramp 없이 실제 지형으로 이동 가능해야 함.

## 6. UIUX 전면 개선 — 기능 추가와 동일한 P0 필수 범위
### 6.1 현행 문제와 디자인 원칙
현재 terrainPalette()는 모든 재질·고도·cliff·flood·flow·erase·water·random 도구와 입력/높이 프리셋을 연속 나열. index.html 상단 메뉴와 툴바에 중복 버튼, 브러시 크기 4개, viewport 시점 버튼 4개, 다른 layer 팔레트도 검색/목록/설정이 동시에 노출될 수 있다. CTE1.7의 도구를 이 방식으로 추가 금지. 목표는 **스타1식 친숙한 조작을 유지하면서 현대적인 컴팩트 아이콘 인터페이스**. 어두운 중립색, 과한 장식/테두리/강조색 금지. 실제 3D viewport 최대 확보. 항상 표시하는 것은 자주 쓰는 작업과 현재 도구/상태 뿐. 사용자가 기능을 찾기 위한 깊은 메뉴 탐색도 금지.
### 6.2 화면 및 그룹핑 계약
| 영역 | 상시 표시 | 필요할 때 표시 |
|---|---|---|
| 상단 | 파일/편집/보기/도구/도움말 메뉴, 문서명/dirty, 주요 새로/열기/저장/undo/redo/선택/그리기 아이콘, 테스트 | 메뉴의 전체 명령 목록(텍스트+아이콘+shortcut), 낮은 빈도 작업, 작은 화면 overflow |
| 브러시/카메라 | 현재 size 값(예 3x3) + dropdown, 현재 카메라 모드 버튼, grid 등 핵심 토글 | 1/3/5/9 선택, shape/falloff, 카메라 4모드, 높이/통행/경계 등 보기 옵션. Ctrl 9x9와 [ ] 즉시 사용 유지 |
| 좌측 | 미니맵, 기존 4계층(짧은 이름/아이콘/eye/lock), 현재 계층 팔레트 | 진단 목록, 전체 배치 목록/속성, 낮은 빈도 항목은 접거나 popover |
| Terrain | 기능군별 아이콘: 재질 / 고도 / 절벽 / 수역 / 생성(또는 별도 도구 메뉴)과 현재 활성 도구 | 선택한 기능군의 2차 아이콘/필요 설정만. 높이 변화량은 raise/lower, 목표 높이는 plateau/cliff, Smooth 강도는 Smooth, 수위/수역 선택은 해당 water tool. 다른 모드의 입력창 동시 노출 금지. |
| 생성 | 생성 그룹/버튼 하나와 현재 모드 | Generate/Context Fill/Naturalize, 8종 gallery, stamp library, Auto Surface, sketch/grade, advanced 설정의 modal/dropdown. Extend는 resize/외곽 생성에 통합. 미리보기 시 지도 대부분 노출 |
| Doodads/Units | 현재 카테고리/선택 자산 및 필요한 배치 속성, 작은 썸네일 격자 | 카테고리 dropdown, 검색, 즐겨찾기/전체 목록, 연결로 선택/속성은 해당 도구 활성화 시만 |
| Locations | 현재 도구/선택된 Location 및 간단 목록 | 더블클릭 이름/Note modal; 이벤트/컷씬 편집기 금지 |
| 하단 | 좌표·고도·현재 도구/size, 저장/검사 상태 | 오류 세부 내용은 접힌 진단 패널을 열어 확인 |
Terrain 도구 그룹의 예: Material(재질 swatch, paint/fill, replace는 메뉴), Sculpt(raise/lower/plateau/smooth), Cliff(cliff/erase), Water(flood/shape/flow/drain/erase), Generate(프리셋/context/naturalize/stamp/auto surface/sketch/grade). 그룹 클릭 후 한 번 더 클릭 또는 split button의 마지막 선택 도구를 즉시 실행; 활성 도구는 항상 아이콘 강조와 짧은 명칭/상태바에서 확인. 실제 주력 편집은 1~2클릭으로 접근, 모든 기능을 3단 이상 메뉴 안에 숨기지 않는다. 선택 모드에서 사용할 명령을 상황별 표시. 고도 프리셋 0/3/6/9/12m 등은 현재 숫자 입력 옆 dropdown, 필요시 단축 버튼. Flood preview/apply/merge/cancel 및 경고는 진행 중에만 나타남. 새 도구도 동일 구성 규칙.
### 6.3 아이콘/커스텀 툴팁
- 현행 inline SVG/icon을 일관된 stroke 기반 SVG 세트(동일 viewBox, 16~20px 표시, 28~34px 정도의 누르기 영역)로 통일. 기능 의미가 명확한 아이콘 선택(재질/페인트/높이↑↓/평탄/스무딩/절벽/물통/유량/도형/지도 경계 등). 기존 로컬 SVG 또는 필요한 소수의 정적 SVG를 사용하며 무거운 아이콘 프레임워크/CDN 불필요. 이모지/유니코드 글꼴 의존 버튼은 최소화. 선택/hover/pressed/disabled/focus를 구분; 색만으로 상태를 전달하지 않음.
- 일반 툴바·브러시·카메라·계층 보조 조작은 icon-only 중심. 메뉴, 4계층의 주요 이름, 수치 단위/중요 경고/Apply/Cancel/Playtest 등 의미가 필요한 곳은 텍스트를 유지. 자산 자체의 thumbnail/재질 swatch는 아이콘보다 우선. 아이콘 의미를 알아야만 쓸 수 있는 UX 금지.
- 커스텀 tooltip 한 개의 공통 구현(가벼운 DOM, event delegation). hover 약 300~500ms 또는 keyboard focus, 이름+짧은 기능 설명+단축키(있을 때)+비활성 이유(필요 시). 예: '고도 올리기 / 선택한 지형을 0.25m 올립니다 / Ctrl: 9×9'. viewport 가장자리에서 화면 밖으로 나가지 않고 menu/dialog에 가리지 않음; pointer-events:none, 렌더/피킹/드래그를 막지 않음. pointer leave, blur, 클릭, 드래그 시작, Esc, modal 전환, scroll/resize에서 정리. 터치에서는 hover에 의존하지 않고 메뉴 라벨/명시 도움말로 의미 제공. 브라우저 title과 커스텀 tooltip 중복 표시 금지. aria-label, aria-pressed, aria-expanded, disabled, focus-visible 및 필요 aria-describedby 유지. tooltip이 keydown으로 지형 편집을 발동시키지 않음.
### 6.4 사용성 및 레이아웃
기존 이벤트 위임(data-action/data-tool 등), state/history/dialog, keyboard, pointer capture를 최대한 재사용. UI 변경을 별도 편집 엔진 재작성으로 확대하지 않는다. 명령 registry(이름/icon/shortcut/설명) 작은 공통 구조로 메뉴/툴바/tooltip의 의미가 어긋나지 않게 하고 중복 등록 제거. 다만 메뉴에서 명령을 찾을 수 있게 주요 도구의 메뉴 접근은 유지. Popover/dropdown은 바깥 클릭/Esc 닫기, focus 이동/복귀, input/Note/modal 포커스 중 전역 단축키 차단, 캔버스 드래그와 menu 입력 분리. UI toggle/패널 열기만으로 map dirty/history/mesh rebuild 하지 않음.
데스크톱 주력: 1440x900과 1280x720/1024x768에서 실제 확인, viewport 크기와 클릭 가능성, 스크롤/줄바꿈/overlay 가림. 사이드바는 컴팩트 약 220~250px부터 검토, 필요한 경우 접기/폭 조절 최소 구현; 기존 254px보다 무조건 좁히는 목표 아님. 상단 1~2개의 얇은 줄, 작은 화면에서 overflow/dropdown, 가로 스크롤/버튼 중첩/라벨 깨짐 금지. 모달은 선택 옵션/프리뷰에 충분한 공간, 3D preview를 과도하게 가리지 않도록 기존 map-preview-dialog 활용. 모바일 전면 에디터 별도 제작은 제외. 키보드·마우스 사용성 우선. 사용자 기준: 가장 빈번한 그리기·올리기·내리기·평탄화·물 채우기·선택·undo/redo가 접근하기 쉬워야 한다. 시각적 UI 밀도만 줄이기 위해 조작 클릭 수를 과도하게 늘리지 않는다.

## 7. 구현 순서 및 최소 아키텍처
0) 기존 CTE1.6 통합/기능/스크린샷 baseline. 1) UI 골격/명령 그룹과 Play Bounds 정책·GUI. 2) 프리셋/공통 context 생성/Extend/Naturalize. 3) stamp/Auto Surface. 4) sketch/grade. 5) 최종 UIUX 통합 및 실기 집중 검수. P2까지 동일 세션에서 완료. 중간 결과를 정본에 반영, 작업을 무관한 기예/미술/캠페인으로 확대 금지.
| 파일 | 수정 책임 |
|---|---|
| topview/editor/index.html, editor.css, editor.mjs | 아이콘·툴팁·도구 그룹·context panel, 대화상자, 범위/생성/스탬프/가이드, 기존 단축키/파일 조작 |
| topview/editor/viewport.mjs | 지표에 붙는 play/camera boundary, 가이드/선택/생성 preview, 미니맵과 일치, 렌더 자원 재사용 |
| topview/editor/random-terrain.mjs 및 필요시 작은 순수 모듈 | 8종 형상, seeded context/extend/naturalize, 경계 제약 및 sketch/grade의 공통 연산 |
| topview/editor/terrain-edit.mjs, document.mjs | anchored resize 및 playBounds 보존, stamp/Auto Surface, 선택/copy/transform/history/metadata |
| topview/editor/presets/ 또는 기존 editable 예제 위치 | 8종 실제 샘플·썸네일/작은 manifest, 정적 패키지 포함 |
| topview/src/cte/map.mjs, movement.mjs, 실제 호출부 | domain/placement/이동·착지·소환·탄·카메라 정책 구분, 기존 water/depth/physics 유지 |
| topview/tools/package.py, cte-map-cli.mjs, 관련 tests | 새 샘플 정적 배포/공통 검증, 새 JSON과 구판 호환 |
구조 예시를 무조건 파일 분리 요구로 해석하지 않는다. 필요한 작은 모듈 외 프레임워크/범용 command bus/노드 에디터 불필요. 큰 지도에서 전체 compiler 갱신 병목이 있으면 기존 dirty/queue 최적화를 최소 범위에서 적용. CTE1.6 p95 69.0ms는 47회 SwiftShader CPU compile→장면 갱신 요청 표본이지 실기 FPS 아님. 실제 32x24 및 대표 중대형 80x64 등에서 편집/생성 preview 시간과 viewport 반응을 집중 비교. 같은 작업 중 전체 build/AI/경로 전수 탐색 반복 금지. Preview와 최종 commit 구분, latest request만 반영, 취소/Undo/redo로 완전 복구.

## 8. 완료 검수 (모든 P0~P2 + UIUX)
- 실제 GUI: 새 맵, 네 계층, Ctrl 9x9, [ ], 마우스 드래그/회전/미니맵, 재질·고도·절벽·물·Doodad/Units·Note, 파일 및 Undo/Redo, F5를 유지. 메뉴/아이콘/tooltip hover/focus/닫기, 드롭다운/모달/keyboard, 활성·비활성 상태 실제 클릭 확인. 1440x900 및 1280x720/1024x768의 전후 캡처; 도구 3군 이상 전환 시 화면 밀도/입력 노출/viewport 보존, 수평 overflow·텍스트 잘림·피킹 가로막기 없음. 도움말 업데이트. 사용자의 직접 조작 평가가 최종 미감 기준이다.
- 8종 프리셋 실제 .hmap.json 및 3D 미리보기, 동일 seed 재현/다른 seed 변주, 들판/고개/분지/능선 차이 및 절벽 실제 topology 검증. 단순 가우시안 반복이 아닌 시각 검수. 전체/국소 생성, 외부/팬 높이차 보존, Undo.
- Context Fill: 경사면(경계 높이/gradient 비교), 능선/골짜기 두 방향, 좁은 영역/void/절벽/수역, 기존 값 불변. Extend: 한쪽/양쪽/네 방향, corner와 nonzero origin, 크롭 혼합, 기존 절벽·물·Note/actor 보존. seam slope 및 연결된 형상 전후 비교. Naturalize macro 유지 및 roughness만 변화. 외곽만 생성 시 play 내부/경계 불변.
- Play Bounds: 기본 없는 구판, 새 명시 영역/resize 유지, 드래그/미니맵/회전/crop/Undo/JSON. 외곽의 나무·바위·장식 구조/물/절벽을 배치하고 실제 렌더. 아군·적·공중/목표 외부 배치 거절, 실제 이동·AI·소환/착지 경계, 포격이 경계를 지나 외곽 지형에 충돌(가짜 벽 없음), 카메라 끝 시점/ART-SKY/AIM-3D. 기존 playBounds에 걸친 배치는 명시 오류, 위치 자동 삭제/이동 금지.
- Terrain Stamp: 샘플 지형 선택 저장, 다시 로드/다른 맵 paste, 상대/절대고도, 회전, 경계·cliff 및 지원 수역 참조, 취소/Undo. Auto Surface: 건조 평탄/암벽/수변의 합리적 재질, path/수동 재질 보호, 높이/수역/Note 불변, 다시 수정 가능.
- Sketch: 곡선 능선과 분기 또는 두 선, 골짜기 width/depth, preview 및 국소 경계/기존 cliff 보존. Path Grading: 실제 산길의 endpoint/폭/경사, 가능한 경로의 실제 이동과 불가능 조건 안내, deep water/절벽에서 자동 편법 없음. 각각 실제 GUI, 저장/Undo/F5를 확인.
- 하나의 종합 샘플: 맵과 플레이 영역 생성→프리셋→Context Fill/Sketch→Naturalize/Path Grading→Extend/외곽 생성→Auto Surface/Stamp→CTE1.6 물·여울·폭포→Doodad 및 배우·Note→F5 이동·실발사→복귀/저장/다시 열기. 필요한 관련 Node tests와 실제 브라우저 입력, 구판 CTE/HTE 대표 호환 및 수심/폭포 회귀 검사만 집중. 새 프리셋/도구를 screenshot-only mock으로 완료 선언 금지.
- 상태 보고서 WORLD_3D_CTE17_STATUS.ko.md: 실제 실행 경로, 한 페이지 사용법/아이콘·그룹·단축키, 8종 샘플 위치, 적용된 알고리즘/수치·정량/시각/브라우저 근거, 구판 호환, 성능 측정 환경, 미완/실기 미검수/제약 기록. 원격 작업 브랜치에 push 및 최종 SHA 확인. P0~P2 누락 시 이유/실제 blocker 명시. 운영 캠페인 및 CTE2/3 미착수.

## 참고 디자인 방향
SCMDraft/StarCraft 1의 계층/빠른 드로잉과 단축키, StarCraft II의 Playable/Camera Bounds, Warcraft III의 지형 도구, World Machine Layout Generator(https://help.world-machine.com/topic/layout-generator/), Gaea terrain nodes(https://docs.gaea.app/reference/nodes/terrain), Unreal Landscape(https://dev.epicgames.com/documentation/en-us/unreal-engine/editing-landscapes-in-unreal-engine)를 참고한다. 능선·골짜기 제어 곡선과 높이/gradient constraint 기반 지형 합성은 개념 참고이며 전문 툴/논문 전체 구현을 목표로 하지 않는다. 최우선은 사람의 전술 골격을 유지하면서 작업 부담과 화면 복잡도를 줄이는 것.

## CTE1.7 편집기 후속 조정

2026-12-02 공개판 사용 피드백을 아래 순서로 반영한다. 편집용 1막 사본과 이전 CTE 원천을 계속 열 수 있어야 한다.

| 단계 | 요청 | 구현 및 확인 기준 |
|---|---|---|
| 1. 기본 조작 | 1, 2, 3, 6, 10 | Esc로 선택, 선택/그리기/시점별 커서와 상단 도구. 시점에서 왼쪽 드래그로 회전, Ctrl+드래그로 패닝. 기본은 게임 카메라이며 리셋으로 기본 자세를 복구한다. 카메라 드롭다운과 왼쪽의 중복 행을 제거하고 호버 즉시 도움말을 표시한다. |
| 2. 배치와 선택 | 4, 5, 7, 8 | 팔레트의 주요 캐릭터와 몬스터를 구분하고 실제 3D 모델 대표 이미지 한 장씩을 표시한다. 드래그 상자로 유닛·건물을 함께 선택해 복사·붙여넣기·삭제한다. Enter로 오른쪽 속성을 열고, XY 평면의 여덟 핸들과 회전 핸들로 크기·방향을 바꾼다. 그리기 중 R 키는 배치 프리뷰를 45°씩 회전한다. |
| 3. 구조물과 지형 표면 | 9, 11, 12, 14 | 교량·계단·경사로·폭포를 구조물로 모아 사용 순서와 오류를 화면에 표시한다. 같은 실행 취소 단위에서 접근부·바닥·수계를 필요한 만큼 조정한 뒤 기존 충돌 검사를 통과한 결과를 적용한다. 재질 경계는 렌더에서 자연스럽게 블렌딩한다. 70° 이상인 지표면은 자동으로 암벽 마감을 적용하고 저장된 절벽 형상은 재현한다. 가이드와 산길은 편집할 수 있는 구간을 각각 적용하며 건너뛴 지점을 표시한다. |
| 4. 지도 생성과 변형 | 13, 15 | 새 지도의 타일셋은 아이콘, 너비·높이·플레이 여백은 한 행의 미터 입력과 프리셋으로 표시한다. 평지·지형 프리셋·자동 생성 중 선택해 3D를 미리 본다. 크기 변경에는 지형을 새 영역 전체에 맞춰 늘리거나 줄이는 옵션을 둔다. |

브라우저에서 마우스·단축키를 확인하고, 저장한 원천을 다시 열어 크기·회전·지형 변경이 재현되는지 확인한다. 구조물은 설치 전에 지형·배치 영향을 검사하고 설치 후 같은 CTE 물리로 F5에서 검증한다.

### 추가 편집 피드백

- 배치 오류가 발생해도 초안은 편집하고 저장할 수 있다. 배치 검사에서 오류 오브젝트·구조물을 한 번에 삭제할 수 있고, 실행 취소가 가능하다. 전투 시작 시에는 실제 지원면과 배치를 검사한다. 절벽 양 끝의 낙차 방향이 다르면 지면선이 만나는 곳에서 렌더와 충돌의 벽을 분할한다.
- 경사로·계단·폭포는 너비와 높이차를 지정하고 위쪽과 아래쪽을 순서대로 선택한다. 경사로는 지면까지 채운 옆면과 밑면을 렌더·충돌에 사용한다. 폭포는 상류의 기존 수위 또는 하류에만 있는 기존 수위를 고정하고 반대편을 지정한 낙차로 맞춘다. 인접 마른 지형을 수면 위로 높여 두 수역을 형성한다.
- 1막 편집용 사본 10장에서는 명시 절벽선을 일반 공유 높이장으로 전환한다. MAP-3의 높이차와 경계를 기준으로 가까운 격자만 부드럽게 연결하고, 시드가 고정된 완만한 변화를 더한다. 원래 동선과 수역·교량을 최대한 유지하고, 자동 전환에서 빠진 배치·연결은 원본 참조에 남긴다.
- 새 지도에는 1m 격자가 기본값이다. 새 지도와 크기 변경 화면 모두 가로·세로와 격자 간격을 미터로 표시한다. 격자 간격을 바꾸면 기존 삼각면에서 보간해 전체 지형을 다시 만든다. 같은 미터 범위를 정확하게 나눌 수 있으면 월드 배치를 유지하고, 정수 셀로 맞추는 과정에서 범위가 달라지면 미리보기에 실제 크기를 표시한다.
- 올리기는 최대 높이, 내리기는 최소 높이를 선택적으로 적용한다. 두 제한의 기본은 꺼짐이다. 제한의 바깥에 있던 높이는 보존하고, 한 번의 붓질로 한계를 넘어가려는 정점은 지정한 높이에서 멈춘다. 평탄화는 브러시 내부를 절대 높이에 맞추고 바깥 경계부터 지정한 거리까지 기존 높이와 완만하게 연결한다. 부드러운 평탄화는 기본으로 켜고 전이 범위는 5m에서 시작한다.

### 수중 배치

바위, 나무, 장식용 건물과 고정 전투 건물은 수심과 관계없이 수중 지표에 배치할 수 있다. 수면을 클릭하면 해당 XY의 지표 Z를 기준으로 기초를 잡고, 저작된 Z 오프셋을 더한다. 미리보기와 F5 전장은 이 높이를 공유한다. 기초 지지, 재질, 경사, 충돌과 배치 영역을 계속 검사한다. 일반 유닛의 수심별 보행·배치와 구조물 입구의 건조 조건은 기존 계약을 따른다.
