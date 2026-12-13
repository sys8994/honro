# CTE 맵에디터·수계 저작 정본

기존 CTE1.5→1.6→1.7 공개 피드백→1.8→1.9의 유효 조항을 통합한다. GUI/AI는 같은 HMAP과 공통 컴파일러를 사용한다. [CTE 공간/물리 총괄](WORLD_3D_CTE_PLAN.ko.md), [실제 연속 표면](WORLD_3D_CTE_Q_PLAN.ko.md), [지도 생성·저작 SOP](WORLD_3D_MAP_DRAFT_SOP.ko.md), [정식 지도·저장 선택](WORLD_3D_ACT1_CTE_RELEASE.ko.md)이 각각의 규칙을 소유한다. 과거 독립 브랜치 착수/운영판 보류는 당시 절차이며 현재 [개발·발행 SOP](../RELEASE_OPERATION_GUARD.md)를 따른다.

## A. 원천·공간·기본 편집

2026-12-13부터 재질을 칠하면 [지질·표면 기본값](WORLD_3D_MAP_DRAFT_SOP.ko.md#98-surface--geological-refinement)이 즉시 적용된다. `terrain.surfaceSeed`는 재현용 시드다. `visualMaterials`는 물리 ID와 맞는 세부 재질만 기록한다. `surfaceProfile`을 비우면 재질·키트 기본값으로 돌아간다. 지표의 예외 영역은 셀 직사각형으로 저장하고 자르기·전체 회전·크기 맞춤 때 함께 변환한다. 구판의 64셀 조건과 `artVersion` 선택은 폐기한다.

HMAP의 세계 X/Y는 수평, Z는 위(m), Three 표시 경계에서만 XZY로 바꾼다. `grid{width,height,cellMeters,origin}`, vertex의 절대 `heights`, cell의 `materials/voidMask`, 명시 `cliffEdges`와 연결 fan별 `splitVertices`, `water`, `structures`, `entities`, `locations`, `environment`와 기존 사건 참조를 보존한다. 원천 cell/half 주소는 논리적 주소이며 현재 렌더·충돌·수계는 CTE-Q의 같은 공통 표면에서 파생한다. 초기 고정 삼각분할/별도 높이 샘플을 새 물리 표면으로 다시 만들지 않는다.

Terrain Bounds는 전체 실제 지형, Play Bounds는 배우/전투 건물·목표/이동·착지·소환·설치 기예 범위, Camera Bounds는 카메라 중심/초점 범위다(eye/가시 범위와 다름). 외곽도 같은 지형의 지지·물·충돌·미술이며 소품·장식 건물·구조물·Location을 둘 수 있다. 실제 플레이 공간까지 걸치는 부분은 충돌한다. 탄과 카메라 sweep은 전체 지형을 쓰고 Play Bounds에 가짜 벽/조기 탄 소멸을 만들지 않는다. 일반/공중 배우의 정상 이동·스폰·착지는 몸체 반경을 포함해 Play Bounds를 검사한다. 누락한 옛 Play Bounds는 당시 전체 지형으로 확정하고, 명시한 범위는 resize 때 월드 좌표를 유지한다. 자름/범위 무효·배우/참조 영향은 미리 보여주고 자동 이동·삭제하지 않는다.

새 지도 GUI의 격자 기본은1m이며 기존.8/1.6m 원천도 읽는다. 이름/ID·Tileset·미터 가로/세로·격자 간격·초기 재질/절대고도·플레이 여백과 실제 크기를 표시한다. 원천 셀 수는 양의 정수·총65536셀 이내다. 타일셋은 실제 자산이 있는 작은 등록값이며 미제작 동굴/읍성/해안 등을 제공한다고 표시하지 않는다. 평지/프리셋/자동 생성은 실제3D를 미리 보고 적용한다.

resize는9방향 고정점과 확장/크롭 미리보기를 사용한다. 중앙의 홀수 차이는 확장 때 왼쪽/위, 축소 때 오른쪽/아래에 여분 한 셀을 둔다. 남는 지형·fan·기존 ID/월드 위치·수역/흐름·구조물·배우·Note를 보존한다. 부분 Location은 사각형을 자르고 Note를 유지하며 완전 삭제/끊긴 참조는 알린다. 초기값·자연 확장·지정 프리셋을 선택하고, 전체 지도 늘이기/줄이기는 명시 옵션이다. 격자 간격 변경은 기존 삼각면에서 보간하고 나누어떨어지지 않는 범위는 정수 셀/실제 미터 크기를 표시한다. 자동 물/절벽 참조를 깨뜨리는 변환은 진단하며 한 번 Undo로 되돌린다.

Raise/Lower·Plateau·Smooth와 재질 paint/연결 Fill/Replace·명시 절벽 편집을 제공한다. 높이는 실수 절대값이고0/3/6/9/12m는 입력 프리셋이며 층이 아니다. 한 획의 같은 정점은 한 번 반영하고 일반 브러시/Smooth가 기존 절벽 fan을 넘거나 절벽을 지우지 않는다. 올리기 상한·내리기 하한은 각각 기본 off, 범위 밖 기존 높이는 보존하고 새 변화만 지정값에서 멈춘다. 부드러운 평탄화는 기본 on·전이5m에서 시작하며 내부는 목표값, 밖은 제한된 거리에서 기존 높이로 연결한다. 브러시/피킹은 실제 지형/상판·셀·높이에 붙고 큰 고저차에서 다른 셀을 편집하지 않는다.70° 이상 지표면의 암벽 마감과 실제 명시 절벽은 구별한다.

배치 preview/확정/F5는 같은 실제 지지면·경사·기초·재질·축척·교차/점유를 쓴다. 초안은 오류가 있어도 편집/저장할 수 있고, 오류 목록의 명시 삭제는 해당 ID만 지우며 Undo 가능하다. 조형 때문에 기존 배치가 잘못되면 진단하고 몰래 이동/삭제하지 않는다. 구조물의 직접 유효 배치는 지형/물을 바꾸지 않고, 필요할 때만 실제 폭/진입부를 국소 조형한다. 경사로의 옆·밑면도 실제 렌더/충돌에 포함한다. 끝점·길이 부족·수계/잠금 영향은 짧게 표시한다.

### 수중 배치

바위·나무·장식 건물·고정 전투 건물은 깊이와 관계없이 실제 수중 지표에 기초를 둘 수 있다. 수면 클릭은 바닥 Z+저작 offset으로 해석하고 preview/F5가 같다. 기초·재질·경사·충돌·배치 영역은 계속 검사한다. 일반 배우의 수심별 배치/보행과 구조물 입구의 건조 조건은 별도다. 초기1.5/1.6의 일괄 수중 Doodad 금지를 현행으로 적용하지 않는다. 자연물의 Seed/변형/실제 절벽 부착·LOD/solid는 [PERF-VEG](WORLD_3D_PERF_VEG_PLAN.ko.md)가 소유한다.

## B. 실제 GUI·입력·파일과 Note

로컬 `topview/editor/`는 같은 Three/조명/자산·공통 CTE를 쓰는 데스크톱 저작 도구다. 지형·장식물·유닛/건물·구조물·위치의5계층과 미니맵, 얇은 상단 메뉴/아이콘·문서 dirty, 현재 도구의 필요한 속성·하단 XYZ/경사/수심/검사 상태를 사용한다. 다른 계층의 eye/lock을 존중한다. 초기4계층만 고집해 후속 구조물 계층을 제거하지 않는다. 텍스트 나열 대신 기능군/작은 모달·드롭다운을 쓰되 빈번한 도구는1~2클릭으로 찾고 전체 메뉴 접근도 유지한다. SVG 아이콘/썸네일·활성/disabled/focus를 구별하고 색/hover만으로 의미를 전달하지 않는다.

| 입력 | 현행 문법 |
| --- | --- |
| Esc/V, B, C | 선택, 그리기, 시점. 모드별 커서와 활성 도구를 표시한다. |
| 좌클릭/드래그 | 현재 계층 연속 편집, 사이 셀을 보간한다. 시점 모드에서는 회전이다. |
| Ctrl, [ / ] | 그리기 중 임시9×9/기본1·3·5·9 크기. 시점의 Ctrl+드래그는 패닝이다. |
| 휠/중간·우클릭 드래그 | 커서 중심 확대/패닝. 짧은 우클릭은 취소이며 드래그와 문턱으로 구별한다. 카메라 reset은 실제 게임 기본 자세다. |
| Alt+클릭, R | 현재 재질/고도/자산 추출, 배치 프리뷰45° 회전. |
| Shift 선택, Enter/더블클릭 | 선택 추가/제거, 오른쪽 속성. XY8핸들/회전 핸들과 수치로 실제 크기/방향을 바꾼다. |
| Ctrl Z/Y, C/X/V, Delete | 획 단위 Undo/Redo·복사/잘라내기/붙여넣기·선택 삭제. |
| Ctrl O/S, Ctrl Shift S, F5 | 열기/저장·다른 이름, 같은 작업본의 실제30Hz 전투와 편집 복귀. |

최종 피드백은 즉시 hover/focus 도움말이다(초기300~500ms 지연안 대체). 이름·설명·shortcut·disabled 사유·aria를 제공하고 화면 밖/모달 뒤로 나가지 않는다. 툴팁은 피킹·드래그를 막지 않으며 leave/blur/click/drag/Esc/모달/scroll/resize에서 정리한다. Note/input/dialog/menu 포커스 중 전역 편집키를 막고 닫을 때 focus를 돌린다. 단순 UI toggle은 map dirty/history·전체 mesh 재생성을 만들지 않는다.1440×900/1280×720/1024×768에서 실제 클릭·overflow·잘림·viewport를 확인하고 모바일 전용 대형 에디터는 만들지 않는다.

Location은 안정 ID·name·세계 XY rect·여러 줄 Note를 저장한다. 중복 이름은 허용하지만 ID 충돌은 금지, 복제는 새 ID다. 이동/크기/회전·복사·재열기·Undo는 Note 원문과 편집하지 않은 unknown field를 보존한다. 자연어는 자동 Trigger/코드/외부명령으로 실행하지 않는다. AI는 같은 HMAP/정본을 읽고 각 Location ID 순으로 주변 높이·지지면·배우/기존 사건을 대조한 뒤 원천을 수정한다. 반영/미반영·충돌과 변경 파일을 ID별 보고하고 원문을 보존해 GUI에서 다시 연다. 기존 승인 서사와 충돌하면 설계를 임의로 바꾸지 않는다. 별도 Note 상태기계·LLM/MCP·트리거 DSL·승인 DB는 만들지 않는다.

UTF-8 HMAP의 안정적인 배열/키·ID와 기존 사건 소유자를 보존한다. session 선택/카메라는 원천과 구별한다. 명시 선택 파일의 저장 API가 없으면 JSON 다운로드/가져오기, 미저장 복구 한 개와 변경 경고를 쓴다. 저장·로딩만으로 원천을 다시 생성하지 않는다. F5는 현재 원천을 공통 strict 컴파일러로 검증해 같은 오리진 임시 전장에 넘기고 정상 프로필/캠페인 진행을 덮어쓰지 않는다. 돌아오면 작업 상태/Note가 같고 임시 전투 입력은 정리된다. GUI Note가 캠페인 스크립트를 자동 생성하지 않는다.

## C. 지형 생성·확장·스탬프와 산길

8종은 들판(.5~2m)·구릉(2~6)·능선(6~15)·고개(5~12)·실제 명시 암벽(3~12)·계곡(4~12)·비대칭 분지(3~8)·복합(4~15)의 초기 조형 범위를 갖는다. 값은 강제 분포/난도 합격률이 아니다. Tileset과 형상을 구별하고 seeded correlated noise/큰 능선·가지/골·안부로 서로 다른 형상을 만든다. white noise·같은 Gaussian 언덕 반복·경사를 전역 clamp하는 평탄화는 금지한다. 갤러리8 HMAP/썸네일은 같은 실제 지형 렌더이며 필요하면 최소 F5 배우만 둔다. 출력 높이는 원천에 저장하고 런타임 재생성하지 않는다.

Generate의 전체/선택·add/replace·Seed/고도차·기준 높이·상관길이/디테일을 명시한다. Context Fill은 주변4~8셀의 같은 연결 fan 높이·경사/roughness/방향을 읽고 선택 밖/공유 경계를 정확히 보존한다. 첫 내부 링의 기울기를 제한 외삽하고 극단값·void/절벽 건너 평균을 막는다. 표본이 부족하면 지정 프리셋으로 돌아가며 P1 삼각면에 수학적C1을 주장하지 않는다. Extend는9방향/corner를 하나의 새 영역으로 처리하고 세계좌표 Seed를 사용해 기존 정점/위치/ID/명시 절벽 낙차를 보존한다. 내부 물 membership·산길/배치를 몰래 확장하지 않고 재채우기/진단을 제시한다. Naturalize는 기존 macro relief/고도 방향 위에 평균에 가까운 작은 굴곡만 더한다. 외곽 생성은 Play 내부와 경계를 바꾸지 않는다. 모든 preview/cancel/단일 Undo·동일Seed를 검증하고 범용 PDE/침식/도로망 엔진을 만들지 않는다.

Terrain Stamp는 지역 복사 JSON·이름/기준 높이·작은 썸네일을 사용해 export/import·회전/반전·절대/상대 높이·offset·내부 feather를 적용한다. 유닛/Note는 기본 미포함, 수역/구조물은 명시 포함한다. 연속 지형2×는 가능하지만 절벽/수계가 있는 스탬프는1×로 제한하고 대각 half/fan 참조를 검증한다. Auto Surface는 높이·경사·실제 wet polygon/수변 거리로 기존grass/dirt/rock/path만 제안하고 기본적으로 산길/수동 재질을 보호한다. 실제 기본값은31°·전이6°·수변1.6m다. manual/initial/replace 범위를 명시하며 재질만 바꾸고 지형/수역/Note는 불변이다.

Sketch는 능선/골 polyline·폭/상대 높이·Soft/Hard·Seed로 실제 높이를 만들고 끝 taper/내부 feather·fan/void/범위를 보존한다. 점 이동/삭제/취소를 제공하고 미리보기 가이드는 실행 노드가 아니다. Path Grading은 endpoint/필수 높이를 고정하고 폭 전체의 실제 삼각면·support·deep water·기초·절벽을 검사한다. 예20~25°는 저작 목표이며 HPX 마찰을 고정 경사로 대체하지 않는다. 거리상 불가능하면 Δh/tanθ 등의 필요 길이와 건너뛴 구간을 알리고 끝점/물/배우/절벽을 몰래 옮기지 않는다. 생성·스탬프·Sketch/Grading은 [MapPlan→Generate→Refine→Validate](WORLD_3D_MAP_DRAFT_SOP.ko.md)의 공통 파이프라인과 기존 수동 국소 편집을 함께 쓴다.

## D. Terrain-first 물의 원천·동작

지형 조형과 물을 분리한다. 정적 Basin은 `water[]{id,level,flow,cells,halves?,seed?}`의 고정 절대 수위다. half0=00→10→11, half1=00→11→01이며 cells만 있는 파일은 그 셀의 두 논리 half를 사용한다. `halves`는 [cellX,cellY,half], `seed`는 실제세계XY/필요 triangle 참조다. 깊이는 공통 실제 표면과 수위에서 파생하고 별도 원천 배열로 중복 저장하지 않는다.

Flood Fill은 실제 삼각면의 수위 아래 양의 면적에서 시작해 양의 길이로 연결된 젖은 공유 변만 따른다. 점 접촉·마른 seed·void/다른 fan/명시 절벽을 가짜8이웃 fill로 넘지 않는다. preview는 면적/열린 경계·수역/배치 영향을 보여주고 취소는 불변이다. 재채우기는 저장 seed를 사용하며 마르면 새 seed를 지정한다. 같은수위 병합은 ID/기존 참조를 검사해 명시 선택하고, 배수는 수면만 지운다. 기존 '물길 조형'은 바닥도 바뀌는 별도 도구다. legacy 고정 membership은 지형 획만으로 자동 확대하지 않는다.

신규 자동 수계는 `hydrology.mode='auto'`, 곡선 물가는 `flowVersion:2`다. 기존 파일은 저장 모드대로 읽고 명시 preview/전환 때만 바꾼다. `autoBasins:false`와 수역별 자동 흐름 해제는 예외 제어이며 일반 제작은 지형/수위만으로 흐름을 만든다. 수위보다 둑을 낮추면 실제 물이 닿는 개구 전체가 열리고 넓히기·분할/합류·닫기에 따라 바뀐다. 실제 유출폭은 세계 입술 고도와 수위의 선형 교점으로 구하며 정수 셀 폭·화면 투영폭으로 대체하지 않는다. 단순 steep cutoff/선택 경계 전체를 outlet으로 보지 않는다.

Basin의 기존 ID/수위/authoring seed를 고정하고 같은 분지의 shore 변화와 실제 하류 spill을 구분한다. 다른 수역 영역을 탈취하거나 상류 수위로 하류 전체를 잠그지 않는다. 모호한 분수계·너무 큰 침수/한계는 진단/수위·seed 수정으로 처리한다. 흐름은 실제 하상/지형 fan/하강 경로를 따라 여러 폭 표본으로 추적하고 마른 암체·void·bridge 상판을 강바닥으로 혼동하지 않는다. 열린 지형은 Terrain 경계로 유출하고 지도 밖 가짜 Basin을 만들지 않는다. 다단/분기/합류는 유한 visited/cap·중복 제거를 갖추고 현재 한계는4096 pool faces/32 Basins/16384 trace다. 한계 도달을 조용히 숨기지 않는다.

마른 물받이는 실제 도달한 바닥+약.5m를 초기 수위로 제안하되 낮은 유출구/상류 수위 아래로 제한한다. 충분한 분지가 없으면 흐름을 이어가며 땅을 파서 가두지 않는다. 기존 하류 수위는 바꾸지 않는다. 확정된 자동 Basin은 일반 수역이므로 입술을 닫아도 남고 사용자 배수/편집이 가능하다. 다시 열면 재연결하고 복제하지 않는다. `resolveCteHydrology/buildCtePacket`은 순수 조회, `applyCteHydrology`는 명시 편집/CLI commit이다. 지형 획+그로 생긴 수역/흐름은 한 Undo이고 load/preview/cancel/Undo에서 side effect를 재적용하지 않는다.

Flow Reach는 실제하상 H 위의 비수평 Z_w·폭·국소 수심·방향/시각 속도를 가진 파생 ribbon/sheet다. 같은 폭 직사각 strip·수평 물기둥을 강제하지 않고 좁음/넓음·곡류·갈라짐/합류·마른 섬·접합을 표현한다. 실제 cliff/하상 단절은 lip→최초 받는 지형/수면의 자유 낙수, 지표와 닿으면 흐름으로 잇는다. 단순 steep한 수역 내부를 폭포로 오인하지 않는다. 계류/급류/경사 폭포의 구분과 속도는 경사·폭·수심·개구 수두의 안정적 시각 추정이며 실제 유량/CFD·침식·시간별 수위·수영/유속 밀림은 구현 범위가 아니다.

물리 수심은 Basin W−H, 흐르는 지표수는 실제 Z_w−H다. `waterPolicy:'depth'`의 일반 보행은.50m exactly까지 같은 깊은 polygon/몸체 footprint/경로 검사를 사용하고 추가 물 페널티를 임의 도입하지 않는다. 실제 바닥이 support이며 물 표면/자유 낙수는 보행면이 아니다. 교량은 deck support를 선택한다. HPX의 실제 접지/마찰·충격량과 저작/경로의35° 검사를 구별한다. 물가/수심 색은 연속 변화하며.5m에 인위적 색벽을 만들지 않는다. 얕은 물의 배우가 수면 충돌 때문에 무적이 되지 않는지 실제 예측/발사로 검증한다.

새 auto 지도는 일반 폭포를 structures로 설치하지 않는다. 기존 수동 waterfall의 from/to/start/end/lip 점열·특수05 사격창/이벤트 ID는 읽기·명시 이행에 필요한 범위만 보존하고 중복 낙수를 만들지 않는다. 고정 수위 수역 두 곳을 수동 연결할 때는 실제 젖은 절벽 입술·낙차·폭·하류/중간 장벽을 검사한다. 회전/반전/크롭/resize/복사·stamp는 half/seed/수위/flow/ID/lip과 Note를 함께 변환하고 대각선 재표본의 손실/불가능을 진단한다. 현재 source-only 호환을 구판 게임 패킷/실행 선택기로 확대하지 않는다.

## 1. 물·구조물 마감의 공통 범위

아래 W1~5/S1/T1/PERF는 실제 물리·저작·미술의 유효 수락이다. '초기'라고 명시한 알고리즘/허용량은 설계 검토값이며 현재 상수를 자동 교체하는 명령이 아니다. 형상 보정은 원천/정식 판본/CTE-Q 공통 표면을 보존하고 현재 불일치는 마지막 검수 범위에 기록한다. 반복 미술을 정지 텍스처로 숨기거나 새 물리/편집 엔진으로 재설계하지 않는다.

## 2. W1 (P0) — Flow Boundary Smoothing
### 2.1 범위와 원인
기존 유출구 및 실제 terrain topology 기반 trace는 수계의 정본으로 유지. 문제는 trace 결과를 삼각면마다 선형 polygon으로 만든 뒤 그대로 외곽을 표시하는 것. 삼각면 경계의 반복된 톱니와 일부 경계 접합 자국을 제거한다. 단순 subdivision은 선분에 점만 늘려 톱니를 없애지 못하고, normals만 smoothing하거나 shader alpha로 경계를 감추는 방식도 단독 해결책이 아님.
### 2.2 경계 보정 규격
1) splitFlowEdges 이후의 실제 공유 edge/half 정보를 활용해 동일 수계의 내부 경계를 제외하고 **외곽 polyline/loop**를 추출. 기존 합류로 overlap 제거된 patch를 이용하고, 서로 다른 fan/높이의 동일 XY를 한 경계로 오인하지 않는다. hole/마른 암체, 좁은 유출구, 분기/합류, 맵/void 끝, 자유 낙수 lip 및 수역 접점 구분. 전체 지도 polygon boolean 엔진 도입보다 기존 adjacency/edge 자료로 필요한 경계만 구성.
2) 유출구 폭과 lip endpoints, 기존 Basin 접합, 자유 낙수 상하단, 분기/합류의 연결점, 실제 벽/void/마른 바위에 의해 정해진 경계를 anchor로 고정. 자유 외곽선만 Chaikin corner cutting/제한 Laplacian 또는 동등한 곡선 보정 1~2 pass로 smoothing. 초기 이동 한도 0.1~0.3셀, 샘플 간격 약 0.1~0.25셀을 검토(월드 m 기준, 자동 적응). 지나치게 좁은 물길이나 날카로운 실제 구조는 폭/지형에 맞춰 보정량 축소. 단순 평균으로 실재 지형의 굴곡을 다 없애지 않는다.
3) 원래 경계 주변의 국소 band에 대해서만 재삼각화/clip. 실제 CTE terrain 면/fan에 대해 새 위치의 H를 조회하고 Z_w와 depth를 일치시킨다. 높아진 호안/암체/void/별도 수역을 침범하거나 지면 아래로 물을 보내지 않는다. 물길의 폭이 갑자기 사라지거나 부풀지 않도록 최소 폭·면적 변화·self-intersection·분기 연결/holes 검사. 범위 내에서 안전한 보정을 찾지 못하면 해당 구간에 원본 경계를 유지하고 원인을 기록. 경계 보정을 위해 terrain.heights/voidMask/cliffEdges 또는 수역 level/seed/ID를 변경 금지.
4) 실제 물 영역을 바꾸는 보정은 editor+game+CLI 공통 파생 geometry에 반영하여 물 메시·수심·deep polygon·탄착/피킹·미니맵 정합. 가능한 기존 addFlowSurfaces의 공통 surface 생성 경로를 유지. 시각 전이만 추가하는 W2와 혼동 금지. 내부 patch seam의 같은 높이/분할점 보존, zero depth 접합 및 공유 정점 일치. 과거 물리 판본을 재현할 수 있게 기존 auto hydrology v1 경로/revision과 새 polish 경로를 명확하게 구분(필요시 최소 버전 필드, 새 지도/새 판본에 적용; 구판 load만으로 source 변경 금지).
5) 고정 수위 Basin은 현행 exact wetPolygon 수위-지면 교차를 우선 유지. 얕은 물가의 시각적 각은 W2로 개선. 일반 Flow Reach의 인공적인 톱니와 지형 자체의 실제 각짐을 구분하고, 후자 때문에 필요한 경우 국소적 시각 전이만 적용. 전체 물리 지형을 매끄럽게 다시 만드는 작업은 하지 않는다.
### 2.3 수락
기존 mountain-stream 동일 원천·동일 카메라 확대/게임 시점에서 좌우 경계의 반복 톱니가 현저히 감소. 좁은/넓은/굽은/대각선 물길, 중간 마른 섬·분기·합류·다단 폭포에서 연결 보존. 정확한 outlet 폭은 선행 수치 유지, 수역 level/terrain 원천 불변. 경계 오차/면적 차이 및 최대 이동량의 대표 측정, 무효/교차/누수·수심 불일치 없음. smoothing 때문에 실제 급경사/암벽 실루엣이 남으면 별도로 명시.

## 3. W2 (P0) — Shoreline & Wet Bank
물과 마른 땅의 단절된 색상·불투명한 종이 외형 개선. 실제 경계까지 거리 및 local depth를 이용해 얕은 가장자리의 물색/normal/foam 강도를 연속 감소시키고 바닥 재질이 자연스럽게 보이게 한다.
- 초기 시각 전이 폭 0.1~0.3셀, 좁은 물길에서는 폭에 비례해 축소. 지형과 실제 물의 접촉부, 하상, 인접 젖은 암반/흙의 어둡고 약간 낮은 roughness를 기존 재질/필드에 소량 적용. 새로운 물가 재질 ID, 별도 타일 도배, 대규모 투명 오버레이 금지.
- 흐르는 물의 내부 patch edge를 shore로 오인 금지. 실제 노출 외곽/수역 접합을 구분. 수면 전체를 유리처럼 투명하게 만들지 말고 기존 depth-based bedColor/normal 혼합 우선. foam은 실제 암체 접촉/흐름과 착수에서만 의미 있게 배치, 전 물가를 균일 흰색 테두리로 두르지 않는다.
- 시각 wet-bank band는 보행·수심·물 영역을 새로 생성하지 않음. 명시 절벽 반대편, 마른 섬, void에 새 물/젖음 누수 금지. 실제 geometry smoothing과 별개 시각 field임을 코드/검수 문서에 명확히 표시. 기존 물가 깊이, Doodad 접지, normal/roughness 및 조명 보존.
- 필요한 경우 terrain-finish의 연속 급경사/일반 지표 재질 전이도 좁게 보정하여 삼각형 단위 재질 대비가 과장되지 않게 한다. 명시 cliff와 실제 물리 기하 보존, 전역 terrain remesh나 별도 대형 미술 작업 금지.

## 4. W3/W4 (P0) — Flow-aligned Advection / Flow Continuity
### 4.1 유속 가독성
현재 v의 3.02 이상 포화를 없앤다. 유속 proxy의 저속·중속·고속 차이가 실제 **하류 이동 속도**로 관찰되어야 한다. 물리 모델의 절대 유량/m/s를 정확히 계산한다는 뜻은 아니다.
- 기존 flow/speed/roughness/depth를 재사용. 물길을 따라 진행 거리 s 또는 travel time T(s)=integral(ds/v), 폭 방향 u에 해당하는 연속 좌표/위상, 또는 동등한 flow-map advection을 사용. 단순히 매 fragment의 local v*t를 빼면 구간별 위상이 갈라지므로 접합부에서 연속되는 위상/보간을 보장. 지표면의 실제 3D 거리/경사 및 XY 방향을 올바르게 해석(경사가 큰 곳의 XY 거리만으로 속도 표현 왜곡 금지).
- 물결뿐 아니라 **실제 흰 거품/물줄기/밝은 streak 무늬 자체가 시간에 따라 하류로 이동**. 정적 waterVein 위에서 반짝이기만 하는 방식 개선. 저렴한 tileable noise/normal, phase-crossfade 등을 활용하고 필요한 경우 최소 vertex attributes. 반복 주기와 fade에서 역류/순간 점프/정지 패턴이 생기지 않도록 조정. 고속에서 drift amplitude만 clamp하기보다는 phase rate/공간 주기와 속도 스케일을 함께 설계. 안정적 상한은 허용하되 현재 유속 범위 전체의 구별이 사라지는 조기 포화 금지.
- 계류: 바닥이 보이는 얕은 흐름, 작은 잔물결과 적은 foam. 급류: 빠르게 이동하는 불규칙한 흰 거품, 난류/암체 뒤 변화. 경사 폭포: 길고 방향성 강한 밝은 줄기, 속도감과 바닥 가시성 감소. 자유 낙수는 W5. 경사/유속/난류에 따른 연속 혼합이며 15°/45° 등 분류 경계에서 material이 갑자기 바뀌지 않음. 전체를 균일 회색/흰 sheet로 덮지 않는다. 실제 흐름 방향과 역방향의 애니메이션 금지.
### 4.2 삼각면 경계
현행 patch별 고정 방향/속도/roughness를 실제 연결된 같은 물길의 공유점/경계에서 거리·유입 방향에 따라 보간한다. 서로 맞닿는 patch의 world XYZ, 수면 높이, flow vector, speed, roughness/phase 및 렌더용 normal 일관성. normalized direction의 부드러운 변화, 반대 방향/분기 합류는 임의 평균으로 흐름이 0 또는 역류하지 않도록 유입/하류 연결을 고려. 실제 cliff/split fan/별도 수역/폭포 lip을 가로지르는 평균 금지. 물리 충돌 normal이나 지형 경사 판정 자체를 시각적 normal smoothing으로 덮지 않는다. 정상/flow data의 중복 분리 정점은 시각상 seam이 없도록 공유 속성. 기존 GPU material pool와 shader time uniform 활용, per-frame geometry rebuild 금지.
### 4.3 수락 방법
동일 camera에서 정적 수역, 계류, 급류, 경사 폭포 및 자유 낙수의 실제 영상. 유속 proxy low/mid/high 3개 이상, 3~7 고속 범위도 이동 속도 차이 확인. 특정 거품/패턴의 연속 프레임 하류 이동, 굽은 물길 seam 및 loop wrap 시 역류/점프 없음. F5 전장 및 에디터에서 같은 흐름 표현. 실제 표시 속도/캡처 환경 및 time sample 근거를 남긴다. 물리 30Hz 변경 없이 animation time만 갱신.

## 5. W5 (P1) — Freefall / Impact Polish
기존 world3d-terrain.mjs addAutoFalls/addFallImpacts 및 낙차별 travel phase를 최대한 재사용. 자유 낙수의 폭/위치/상하 연결은 정확한 outlet에서 파생된 기존 geometry 유지.
- 낙수 폭 안에 서로 다른 굵기/밝기/밀도의 물줄기, 상관 noise를 사용한 seed 기반 변주, 실제 낙차에 따라 늘어나며 가속하는 물결. 반복적인 동일 간격 하얀 수직 줄을 줄이고 반투명 물 sheet와 밝은 물줄기의 밀도 차이로 깊이감. lip에서 자연스럽게 꺾이고 착수에서 흐름이 이어짐. water texture와 경사 폭포의 색/속도 문법 통일. 화면 축 고정 표현 금지.
- 착수 효과는 실제 impact width/drop/direction에 비례. 인접한 span의 중복 foam/spray를 연속적으로 합치거나 최소화하고 마른 틈을 가로질러 하나로 만들지 않는다. 적당한 물보라/거품/하류로 확산하는 물결, 투명 billboard/particle 수와 범위 제한. 광범위한 안개·과도한 밝기/입자 남발 금지.
- 정지 폭포/수직 curtain의 단순 사각형 인상 개선. 짧은/높은/굽은/두 갈래 및 다단 폭포, 실제 하류 수면과 접합 검수. 기존 수동 폭포/5장 특수 충돌과 event ref 유지. GPU 시간/메모리가 과도하게 늘지 않도록 기존 batching 유지.

## 6. S1 (P0) — 교량·계단·경사로 자유 방향 자동 조형
### 6.1 설계
axisFor의 X/Y 강제 선택은 자동 조형 fallback에 남은 제한이며 물리/메시 엔진은 이미 임의 방향을 지원. 8→16→자유 방향 순차 구현 불필요. 기본 연속 방향, 선택적 각도 snap 45°(8방향), 22.5°(16방향). 기존 90° 축 방향도 자연스럽게 포함. 구조물은 원래 start/end/width/drop/deckLift 계약 유지. 단순 회전된 model만 표시하고 실제 deck/발판/충돌을 기존 축에 두는 것 금지.
월드 시작 p0, 끝 p1, L=|p1−p0|, dir=(p1−p0)/L, across=(-dir_y,dir_x). 각 정점 r의 local t=(r−p0)·dir, u=(r−p0)·across. axisFor/cellsIn의 격자 축 사각형 대신 회전된 실제 폭 footprint와 양쪽 landing, 필요한 transition band를 사용한다.
### 6.2 공통 자동 조형
- 기존 direct placement validator를 먼저 통과하면 **원천 지형/물 변경 없이** 설치. 자동 조형 필요시 양 끝의 실제 전체 폭과 필요한 진입부를 기준으로 국소 target surface/transition을 계산. 현재 start/end/direction을 임의 축으로 다시 맞추지 않는다. 동일 t에서 deck과 지표의 실제 support, 바닥/접근로 grade, bridge underside clearance, stair drop/tread/ramp 경사를 기존 규칙으로 검사. 폭 및 높이차/지형 공간이 부족하면 기존처럼 이유 표시. 
- 회전된 polygon과 교차하는 지형 삼각면/정점을 고려. 단순 cell center 또는 사각 bounding box 전체를 평탄화하면 사선 끝에 턱/틈/잘린 하천이 생김. 회전된 footprint 내부 및 경계의 영향을 받을 정점/fan을 대상으로 제한적 접합 평탄화/feather. 정점 격자만으로 정확한 착지가 어려우면 기존 connector geometry로 짧은 접근면을 명시적으로 생성하는 최소 대안 또는 유효 배치 거절. 렌더/충돌/양방향 movement 동일. 새로운 범용 지형 tessellation 엔진 금지.
- 기존 0.8/1.6m 등 셀 크기, 음수 origin, 실제 폭 임의값 지원. 주변 지형/수계/유닛/Note/절벽 보존. 교량 아래 하상이나 전체 교량 길이를 필요 없이 파지 않고 실제 간섭 구간만 조정. 지나치게 넓은 수역 손상/누수/물길 차단/절벽 fan 삭제를 자동으로 만들지 않는다. terrain lock 존중, draft 진단/실패 시 원본 유지.
- auto hydrology 지도에서는 CTE1.8 공통 resolver의 최종 결과로 수역/흐름/낙수 연결 및 clearance를 검사. 기존 refitWater의 고정수역/previewFlood 로직을 새 auto 모드에서 중복 실행하여 수위를 바꾸거나 membership을 되돌리지 않도록 한다. legacy 지도는 기존 refit/검증 계약. 다리 밑의 물길은 실제 통과, 급류/폭포에 설치 시 간섭 진단. 구조물 설치 및 자동 조형/수계 갱신은 하나의 Undo.
### 6.3 UI
기존 구조물 계층의 두 점 지정 방식 유지. 기본 자유 방향, 필요한 경우 하나의 각도 snap dropdown/간단 옵션으로 8/16방향. 위치 격자 스냅과 각도 스냅 구분(각도를 맞춘 뒤 격자 재스냅해서 각도가 틀어지지 않음). 최종 점은 preview와 실제 적용 동일. 현재 방향/길이/폭 및 유효 여부와 오류 이유 표시. 기존 속성의 endpoint 이동, rotate/flip/copy/paste/resize/Undo·저장 후 reopen에서 같은 각도와 ID. 새로운 복잡한 회전 모드 UI 불필요.
### 6.4 수락
기존 축 방향, 22.5°, 45°, 30~35° 임의 각, 반대 방향의 교량 설치(정적 물 및 auto 계류), 적어도 실제 자동 조형이 필요한 사면 사례를 포함. 각도/endpoint 오차, 양 끝 폭 전체의 실제 지지와 통행, F5 양방향 보행, 교량 위/아래 support와 수심, 포격 충돌 및 물길 보존. 계단·경사로도 사선/임의 방향 및 기존 drop 제한·tread/grade 검수. 무효 배치와 terrain lock, Undo/Redo/JSON roundtrip. 단순 평지 direct placement만 통과시키고 완료 선언 금지.

## 7. T1 (P0) — 8-Neighbor Contextual Terrain Blending
### 7.1 요구 의도
기존 4축 경계 smoothstep는 부드럽지만 사각형 타일 윤곽이 남음. 실제 주변 8방향(3×3)에서 같은 재질이 많고 가까운 방향으로 재질 영향이 증가하도록 한다. 같은 재질의 연결 방향은 연속 유지, 다른 재질에 둘러싸인 볼록 모서리는 더 둥글어지고 오목 모서리/대각선도 주변 분포에 따라 형상 변화. A가 왼쪽과 아래에 연결된 L자에서 우상단 B 쪽 영향 증가. 내부 A-A 경계가 보이지 않아야 함. 격자형 원천 data와 그림 사이의 차이는 렌더링 한정.
### 7.2 재질 보간 규격
- 현행 ctePaintMix 및 terrain-finish의 작은 DataTexture와 palette, Albedo/Normal/Roughness 혼합 재사용. 주변 3×3의 타일 중심 c_i, 현재 pixel r. 예: compact radial kernel K(d)=(1−q)^4(4q+1), q=d/R, q<1, 그 외 0. R 약 1.3~1.5셀 초기 검토(영향 범위와 중심 cell 전환에서 끊김이 없는지 확인). 재질 m의 weight W_m=sum_i∈m K(|r−c_i|), P_m=W_m/sum_j W_j. 필요시 P'_m=P_m^gamma/sum_j P_j^gamma, gamma 1.5~3 초기 검토. 동등한 거리/이웃 contextual 방식 허용. 셀 내부/경계 전체에서 가중치 연속 및 합=1 보장.
- 기존 작은 월드 공간 noise로 query 위치/경계 가중치를 약하게 왜곡(약 0.05~0.15셀부터 검토). 부드럽고 자연스러운 형태 후 미세 굴곡만 추가. 블렌드 전체가 지나치게 뿌옇거나 무작위로 타일이 얼룩지지 않게. 좁은 한 셀 산길/재질 섬의 중심이 다른 재질에 의해 사라지지 않도록 kernel radius/contrast/최소 중심 보호를 연속적으로 조정. 2개 재질뿐 아니라 풀밭·산길·흙·암반 4종의 접점도 안정적으로 혼합. Albedo, Normal(정규화), Roughness에 같은 P'_m 사용. 물의 depth/flow/CTE 실제 material ID 및 Doodad 검사 불변.
- 기존 cliff mask의 양쪽 연결 및 void/지도 밖 유효성 보존. 대각선 이웃은 실제 연결 가능한 직교 경로/동일 지형 fan을 통해서만 혼합. 막힌 cliff를 diagonal shortcut/noise가 우회하지 않도록 한다. 경계에서 유효 이웃만 재정규화, no zero denominator/black pixels. 연속 급경사의 재질과 명시 절벽을 구분. 실제 높은 벽의 기하학적 톱니를 texture blend로 해결했다고 주장하지 않는다.
- 우선 최대 9회의 작은 ID texture lookup으로 간결한 GPU 구현. 현재 per-pixel의 4조회 대비 비교. 고해상도 실제 material texture를 9번씩 중복 샘플링할 필요 없음; 기존 재질별 weight 공유. 단일 재질 구간은 가능한 저렴한 경로. GPU 성능 저하가 확인될 때만 CPU/저작 단계의 RGBA weightmap(4 재질) 및 local dirty update로 대체/최적화 검토. 둘 다 중복 필수 구현하지 않는다. 전역 tilemesh 분할/대형 texture atlas 추가 불필요.
### 7.3 수락
같은 원천·카메라·조명에서 straight path, 고립 타일, 1셀 좁은 길, L자 볼록/오목, diagonal, T자, 3~4재질 junction, 명시 cliff 양쪽, void/외곽을 비교. 실제 B가 많은 모서리와 A 연결부의 차이가 명확하고 사각 타일 반복 감소. 산길 단절/사라짐, cliff leakage, checkerboard, mip/texture seam 금지. 동일 shader가 에디터/게임에서 작동. 저장 JSON 및 게임 물리 변화 없음. 전체 지형 해상도/geometry 수 증가 없음.

## 8. PERF (P1) — 수계/편집 성능
현 128×96 단회 1.28초/768ms는 목표가 아니라 개선 기준. 먼저 동일 fixture·기기·renderer·카메라·편집 획의 baseline을 재현하고 resolve, build, collision index, GPU/scene 인계, 렌더 프레임을 간단 계측해 실제 병목을 구분. 작은 산지 지도와 128×96 대형 수역 지도 1개면 충분. 매 기능의 전체 반복 벤치마크 금지.
- 우선 불필요한 재계산 제거: 물과 무관한 순수 UI/카메라/선택 변경, 재질-only/장식물 변경에서 물길 topology가 변하지 않는다면 공통 resolver를 재실행하지 않는다(수중 재질·충돌/배치만 필요한 부분 갱신). 지형/수위 변경은 실제 영향을 받으므로 정확성 우선. 변경 revision/terrain-water fingerprint 등 간결한 캐시 조건을 쓰며 구조물/수역 자동 생성/Undo/resize/변환에서 stale reuse 금지. compile이 dependency를 필요로 하면 invalidate한다.
- 실제 draw 중 반복 resolve/build 비용이 크면 dirty/coalescing 또는 이전 확정 물 geometry+가벼운 작업중 preview로 표시하되 pointer-up/명시 적용에서 정확한 최신 수계와 최종 mesh를 갱신. 과거 물 상태를 새 확정 물리로 사용하지 않는다. applyCteHydrology 후 build에서 동일 입력의 resolve가 중복되면 검증된 결과를 공유(자동 수역 commit으로 source가 달라진 경우 새 source 일치 여부 확인). worker/증분 그래프/복잡한 partial hydrology는 단순 개선으로 부족할 때 실제 근거에 한해. 기존 한 획 Undo/Redo/진단·저장·F5 strict path 보존.
- W1 보정은 편집/compile 때만, W2~5는 미리 생성한 속성 및 GPU time uniform. runtime 매 프레임 smoothing/flow routing 금지. viewport 활성 물 timer 42ms는 기존 약 24Hz 목표. 실제 renderer 성능이 충분하면 30fps 또는 rAF 애니메이션을 검토하되 단순 렌더 빈도를 늘려 GPU 병목/배터리 부담을 키우지 않는다. 문서 숨김/reduced motion 유지. CTE 물리 30Hz와 별개.
- GPU draw/프레임 비용에 T1의 작은 texture 조회 및 W1 geometry 수, W3~5 shader/투명 pass/입자 비용을 함께 확인. 목표는 실제 편집 시 체감 가능한 지연 감소와 프레임 회귀 억제. 대표 baseline 대비 중앙값/p95 또는 소수 반복값 및 sample count, 환경(실기/SwiftShader)을 정확히 보고. 임의 FPS 합격 수치/근거 없는 개선율 금지. 물리 정확성 저하나 맵 축소/낮은 그래픽 품질로 성능 개선을 주장하지 않는다.

## 9. 현재 구현·검수와 남은 차이

주요 소유자는 `topview/editor/{editor,document,terrain-edit,random-terrain,stamp-surface,structure-fit}.mjs`, `topview/src/cte/{map,water,hydrology,flow-boundary,movement}.mjs`, 같은 `world3d-{terrain,materials,collision,combat}`와 기존 CLI다. CTE-Q 연속면·HPX·PERF-VEG의 실제 solid/변형/인스턴스를 사용하며 과거 구판 파이프라인을 공통 실행 기반으로 복원하지 않는다. 일반 저장과 F5 임시 프로필을 구별한다.

검수는 실제 GUI 빈 맵→편집/생성·경계·기초·수계/구조물→배우·Note→Undo/Redo→저장/재열기→CLI/F5 이동/발사→편집 복귀를 포함한다. 실제 단면 Case A/B(기존·마른 하류)/YZ 실제폭/XZ 계류→급류→경사 폭포→자유 낙수, .49/.50/.51m와 좁은 깊은 띠, 점접촉/void/fan, 다단/열린 경계·회전/한 획 자원 보존을 확인한다. 실제 유출폭/수위·소스불변, GUI/CLI 같은 mesh/depth/탄착·30Hz, 8프리셋/Sketch/산길·사선 연결/수중/Play 외곽을 범위에 맞게 검사한다. 불가능한 입력을 삭제·순간이동·낮은 품질로 통과시키지 않는다.

물의 시각 수락은 동일 카메라 실제 화면과 영상의 하류 이동·seam/loop·노출 물가·낙수/착수로 판단한다. 소프트웨어3~4fps 원본25~33장을 복제해30fps 실시간으로 부르지 않고, 동일 shader time55프레임 비교는 별도 진단이다. 현재까지의 고유 측정/한계는 [역사 측정](WORLD_3D_CTE19_STATUS.ko.md)에 남긴다. 실기GPU·장시간/대형 지도·모바일과 모든 브러시를 검증하지 않고 완료로 쓰지 않는다.

RETIRE에서 실제01 HMAP의 Note/Undo/Redo·내보내기/가져오기·CLI/F5/편집 복귀는 같은 기준/후보로 검증했다. 이는 위 모든 조형/수계/구조물 수락을 새로 완료한 증거가 아니다. 기존 CTE의 villageThread 앵커/connector fitting·preset-scout 경사·v1 mapdraft hash 실패는 [정리 보고서](../REPO_HYGIENE_20261205.md)에 기준/후보를 구별해 보존하며 원 설계나 assertion을 지우지 않는다. 미구현 심연 Fill/일반 동굴·stacked/천장·복층은 [2막 기술 기획](WORLD_3D_ACT2_INFRA_PLAN.ko.md)의 유효 후속 범위다. 심연을 검은 물로 대체하지 않는다.

수동 수역의 여러 flow 제어점/곡류 보간은 초기 조건부P1이며 현재 단일 flow 벡터와 자동 Flow Reach의 실제 하류 방향을 구별한다. 필요성·비용 검증 없이 새 편집기를 선행 구현하거나 그 의도를 침묵 폐기하지 않는다. 일반 환경은 기존 장/조명 프리셋을 사용하며 별도 Environment 계층·전투/대사/컷씬 타임라인 편집기는 추가하지 않는다.
