# HONRO CTE1.6 — 맵에디터 기본 기능, 랜덤 지형 및 Terrain-first 수계 제작 상세 수정 계획

2026-12-02 KST · 사용자 승인 기획 / 구현 전. [CTE 총괄](WORLD_3D_CTE_PLAN.ko.md) · [CTE1.5 명세](WORLD_3D_CTE15_EDITOR_PLAN.ko.md) · [CTE2/3](WORLD_3D_CTE2_3_MAP_PLAN.ko.md). 본 문서는 CTE1.5의 후속 수정 정본이며 충돌하는 기존 범위 제한보다 우선한다. 이번 작업은 CTE1.6 A~E를 한 세션에서 진행한다. CTE2/3 및 캠페인 운영판 교체는 별도 승인.

## 0. 기준 소스 및 운영
조사 시 master `4dfdeb48c40e8f626eaeea168fb450ab9ab76c92`, CTE1.5 브랜치 `codex/cte15-map-editor` `cebdb9f703048500ba3d99ac50417bf6fab7a015`. 두 브랜치는 아직 분기되어 있다. 최신 master와 CTE1.5 완료판의 차이/조상을 확인하고 별도 브랜치에서 안전하게 통합한 뒤 시작한다. 특히 world3d-view.mjs의 CTE와 ART-SKY 카메라/원경 변경을 함께 보존한다. CTE1.5의 [구현 보고서](https://github.com/sys8994/honro/blob/cebdb9f703048500ba3d99ac50417bf6fab7a015/game/docs/topview/WORLD_3D_CTE15_EDITOR_STATUS.ko.md), CTE1 상태, 관련 코드 및 실제 테스트를 읽는다. 최신 master의 30Hz/AI/조준/스킬/UI/미술/원경과 다른 진행 중 작업을 덮어쓰지 않는다. GUI는 기존 topview/editor/ 페이지, 공통 CTE는 topview/src/cte/를 재사용. 독립 엔진·프레임워크·서버·유체 시뮬레이터 금지.
현행 확인: createMap()은 32x24/1.6m 기본, 높이 0/grass 고정. resizeMap()은 좌상단 고정, 확장 시 가장자리 높이를 복제하고 새 재질은 grass. paintWater()는 물 영역을 칠할 때 지형 고도와 waterBank 절벽도 수정한다. map.mjs의 wetPolygon()/addWater()는 실제 삼각형을 고정 수위로 절단하고 셀 단위 소유자 및 누수/수위차 검사. movement.mjs는 물 기본 보행 금지. world3d-materials.mjs의 creekShader는 terrainField.w에 있는 수심으로 색을 혼합. 기존 폭포는 from/to 수역 ID와 두 점의 lip을 사용. CTE1.5 draft/strict 컴파일, Locations/Note, Undo/Redo, F5 임시 플레이테스트는 이미 구현된 기능으로 재작성하지 않는다.

## A. 새 맵, Tileset 및 크기 변경 (P0)
- 파일 → 새 지도: 이름, 맵 종류(Tileset), 가로/세로 셀 수(정수), 셀 크기(m, 기존 1.6 기본), 초기 재질, 초기 절대 고도(m)를 지정. 월드 실제 크기를 즉시 표시. 기존 최대 65,536셀 및 합리적 UI 제한 유지, 임의 정수 크기를 허용하고 제한을 명시. 무제한 맵/런타임 스트리밍을 개발하지 않는다.
- Tileset은 환경/재질/장식/조명 기본값을 묶은 작은 등록 데이터. 지금은 실제 자산이 있는 연목 산지(예: yeonmok)만 활성화. 동굴·읍성·해안·대숲 등 미래 종류를 위한 확장 경계만 유지. 미구현 자산을 제공한다고 표시하지 않는다. 기존 지도에 tileset 누락 시 연목 호환 기본값. 공통 CTE 물리와 기존 카탈로그 재사용. 별도 Tileset 엔진 금지.
- 초기 재질/고도는 createMap 및 확장 새 셀의 기본값으로 저장(예: authoring 기본값 또는 기존 환경 메타데이터, 명칭은 최소 변경). 기존 셀/정점과 split fan의 값은 보존. 확장부 경계 정점은 기존 값 유지, 안쪽은 설정한 기본값으로 채우며 자연스럽게 연결; 의도하지 않은 cliff나 광역 수정 금지.
- 지도 크기 변경은 기존 9방향 기준점(좌상/상/우상, 좌/중앙/우, 좌하/하/우하)을 선택, 기본 중앙 또는 기존 좌상단 중 명시 표시. 홀수 차이의 반올림 규약 고정. 새 경계/삭제 범위와 잘리는 개체/Location/수역/연결로를 사전 미리보기 및 경고, 명시 적용. 격자 원점을 옮겨 남는 월드 좌표와 ID를 보존; 기존 물 cell indices, split vertices, cliff edges, seed, flow와 폭포 참조 등 모든 종속값 일치. 부분 크롭 Location은 사각형 자르고 Note 유지, 완전 삭제/연결 끊김은 명시 보고. playBounds/cameraBounds와 UI 선택/미니맵을 일관되게 갱신. 한 번 Undo/Redo로 완전 복구. 셀 크기 변경에 의한 리샘플링은 이번 작업 범위 밖.

## B. Random Surface Generator (P0)
Terrain 팔레트 또는 도구 메뉴에 하나의 생성 대화상자. 전체 맵 또는 현재 선택 영역, preview/재추첨/적용/취소. 기존 높이 대체와 기존 높이에 국소 굴곡 추가를 명시 선택. Seed 동일하면 동일 입력/영역/파라미터에서 같은 결과. 생성된 실제 높이를 terrain.heights/splitVertices에 저장; seed/파라미터는 필요 최소 재현 정보로만 유지. 런타임 재생성 금지.

| 설정 | 초기 제안 |
|---|---|
| 유형 | 구릉(Rolling), 산악(Ridged), 계곡(Valley), 혼합(Mixed) |
| 고도차 | 전체 peak-to-peak m, 기본 8m 예시, 범위 조절 |
| 기준 고도 | 기존/설정 절대 고도, 대체 모드 기준 |
| 상관 길이 | 월드 m 단위, 예 6~50m / 기본 20m |
| 세부 굴곡 | 0~100%, 기본 30% 예시 |
| Seed | 정수 입력과 재추첨 |
| 고급 (필요시 접기) | 능선 방향 및 날카로움, 기본은 프리셋 |

값은 조작 탐색값, 사용자 확정 물리 규격 아님. 규칙적 Gaussian 언덕만 만들거나 white noise를 직접 정점에 뿌리지 않는다. seeded low-resolution lattice value/gradient noise + 부드러운 보간, 여러 공간 스케일, ridged(절댓값 변환)/valley, 방향성 스케일 및 가벼운 domain warp, 높이 remap을 사용. 산악 프리셋은 sharp peak와 연결된 주 능선·가지처럼 분기되는 보조 능선이 실제로 나오도록 생성 형상을 검수한다. 필요한 경우 소수의 불규칙 능선 중심선 및 거리 기반 프로파일을 노이즈에 혼합하되 범용 산악/침식 엔진을 만들지 않는다. 계곡형은 이어지는 골과 분지가 형성되게 하고 혼합형은 여러 형상 문법 혼용. 격자 해상도보다 미세한 노이즈 aliasing 방지. 생성 높이와 실제 경사/보행 판정 공유. 전역 경사 clamp로 급경사 자체를 없애지 않는다.
선택 영역 외 값/절벽의 위상·재질·물·엔티티·Note를 암묵적으로 변경하지 않는다. 경계 feather를 제한된 영역 안에서 적용하고 cliff fan을 보존. 기본 기존 절벽 보호; 대체로 절벽을 지우는 동작은 없음. 영향으로 수역/배치가 불법이면 draft 진단 표시, 자동 이동·삭제 금지. 한번 적용은 하나의 history 작업. 간단한 같은 seed/다른 seed 테스트와 실제 3D 프리셋 비교 화면, 단순 둥근 언덕 반복이 아닌지 시각 검수.

## C. Terrain-first Water Fill (P0, 핵심)
### C1. 사용자 제작 문법
물을 그리는 것과 지면을 조형하는 것을 분리한다. 기존 Raise/Lower/Smooth/절벽 도구로 계곡·강바닥·웅덩이·여울을 직접 디자인. Terrain > 물 채우기(Flood Fill)에서 수면의 절대 고도 H_w를 m로 지정하고 원하는 지면을 클릭(실제 XYZ 피킹, 수면/교량이 있으면 바닥 선택 가능). 클릭한 지점과 연결된 지표 중 H(x,y)<H_w인 영역만 표시하고 적용. 원래 지형 고도·절벽·재질은 불변. seed는 임의 저지점을 자동 대체하지 않는다. 마른 seed는 이유 표시. 맵 전체 저지대 자동 침수 금지.
- 수위 조절/재채우기: 기존 물을 선택하여 level 수정, 저장된 seed에서 새 범위 미리보기(추가/제거, 다른 수역/경계/배치와 충돌), 명시 적용. 지형 조형 시 물 메시/수심은 현재 확정된 범위 안에서 실제 지면에 맞게 갱신하되 영역 확장/다른 수역 병합은 몰래 수행하지 않는다. 새 누수·마른 seed·단절·겹침·폭포 무효를 draft 오류로 표시하고 재채우기/지우기로 수정. seed가 크롭되거나 마르면 새 seed 지정. Fill preview/취소는 원본 불변; 적용은 Undo 한 번. 수역 ID 유지 우선, 병합/분할과 폭포 참조 재지정은 명시 선택 및 검증; 자동 삭제 금지.
- 기존 물 그리기(빠른 도랑/바닥 조형) 유지, 지형도 바뀐다는 점을 명확히 표시. 기존 paintWater와 새 Fill의 작동을 섞지 않는다. 물 지우기/Drain은 새 Fill 수역의 수면만 제거, 지면 보존. 기존 조형형 물 브러시의 legacy 동작이 필요한 경우 구분하여 기존 지도 호환. 물가 절벽을 강제로 생성해 누수를 감추지 않는다.
- 폐쇄 웅덩이뿐 아니라 맵 경계와 연결된 강 허용. 열린 가장자리/잠기는 면적과 다른 수역 접촉을 preview에서 알려 적용 전에 확인. 수량/유량 보존, 자동 범람, 배수, 수면 높이의 런타임 동적 변화 없음.

### C2. 공통 기하와 연결성 알고리즘
현재 CTE의 고정 대각선(정점 00→11), 실제 fan별 높이와 void를 사용. 각 삼각형 T에서 기존 wetPolygon과 동일한 선형 클리핑으로 W_T = T ∩ {H<H_w} 생성. 양의 면적만 후보. 클릭 좌표가 포함된 wet polygon에서 BFS/DFS. 공유 변의 수위 이하 구간이 양의 길이로 겹치는 경우에만 연결. 셀 모서리 한 점/수면과 정확히 같은 높이의 점 접촉은 미연결(공통 EPS). 동일 셀 내부 대각선도 같은 규칙. 셀 평균/중심 높이, 8방향 셀 flood로 대체 금지. 실제 cliff split side와 void 면 누락을 사용. 기본 명시 절벽은 fill barrier. 같은 수위가 절벽 양쪽에 있어도 서로 독립 수역으로 authoring 가능; 절벽을 넘겨 병합하는 기능은 필수 아님. 절벽 꼭짓점에서 다른 fan으로 누수 금지. 탐색/클리핑 O(지형 삼각형 수), 현재 맵 크기에 충분한 간단한 구현. 별도 hydrology 라이브러리/유체 엔진 금지.
수위차가 있는 인접 wet polygon은 명시 절벽 등 실제 분리 경계에서만 허용. 두 수역의 실제 겹침 및 공유 변의 젖은 구간을 검사하고 기존 셀 단위 누수 검사를 삼각면 기반으로 보완. 빈 셀/부분 침수 및 동일 셀 안 서로 다른 wet component를 정확히 표현. 서로 다른 수역의 점 접촉은 겹침으로 오판하지 않음. 예고한 fill 면, minimap, mesh, 충돌, depth query가 동일한 polygon/triangle ownership을 사용.

### C3. 저장 규격
원천 heights/materials/cliffEdges/splitVertices/voidMask 유지. 기존 water[].id/level/flow/cells 및 structures[].from/to 호환 유지. 셀의 두 삼각면 중 특정 면만 소유하거나 동일 셀을 서로 다른 수역이 부분적으로 소유할 수 있게 선택적 half mask/triangle references 등의 최소 필드 추가(정확한 이름은 현행 스키마에 맞춰 문서화). 기존 cells만 있는 지도는 해당 셀 양 삼각면의 젖은 부분을 기존 의미로 해석. Fill seed는 실제 월드 XY와 필요한 triangle/fan 식별, 저작용. 확정한 membership을 canonical JSON에 저장하고 로드시 재추첨/자동 fill 금지. Depth는 d=H_w−H_ground 파생값이지 중복 source 배열 아님. 저장/불러오기/회전/반전/복사/붙여넣기(상대 고도 offset 포함)/대칭/크롭/확장에서 cell 및 half mask(회전 시 대각선 변화 포함), seed, flow, 수위, 폭포 참조를 함께 변환. 기존 CTE 고정 대각선에서 회전 후 원래 형상의 정확한 보존이 불가능한 경우 의미를 재계산하고 사용자에게 알림; mask를 단순 숫자 교환해 오채움 금지. Unknown fields 및 Note 원문 보존, AI CLI와 브라우저가 동일 결과. schema/revision 변경이 필요하면 backward-compatible migration과 이전 packet 재개를 보존. 기존 샘플/GUI 맵 원본 손실 금지.

## D. 수심 기반 보행과 그래픽 (P0)
- d(x,y)=max(0,H_w−H_ground). 실제 동일 XY의 연결된 해당 수역, 삼각면과 지지면에 기반. CTE의 일반 지상 유닛은 건조 지표 및 0<d<=0.50m에서 보행 가능, d>0.50m에서 차단(0.50m 초기 채택값, 중앙 공통 상수로 관리). 얕은 물에서 추가 이동 페널티는 이번에 넣지 않는다. 기존 경사 비용/35° 한계, 절벽/void/점유/배치 경계는 그대로. 잠긴 바닥의 발점 사용, 수면은 landable 아님. 교량 위는 선택한 deck support 기준(수면 아래 다른 지지면과 혼동하지 않음). 0.50m exactly 포함, EPS 명시. 기존 HTE/구판 XYZ 및 기존 진행 중 CTE 저장 판본의 정책을 바꾸지 않도록 패킷 revision/compat 분기 확인; 새 CTE1.6 맵/새 빌드에 수심 보행 정책 적용.
- 중심점만 샘플링하면 발자국이 깊은 물에 겹치거나 좁은 깊은 띠를 건너뛸 수 있다. 기존 ground clipping에서 d>limit인 실제 deep polygon을 파생하여 footprint/경로 검사에 이용(동등한 정확한 기하 판정 가능). 0.50m 경계선, 삼각형/변 교차, 몸체 반경, 경로 중간 검사, 보행/경로탐색·AI·이동 예고·실제 이동·에디터 통행 overlay 일치. 기존 standIssue/walk/route와 spatial support를 공유. 공중 이동 및 스킬 강제 이동의 기존 계약을 불필요하게 바꾸지 않음. 지상 Doodad/건물 및 연결로 dry landing 조건은 보행과 분리하여 유지. 기존 물속 배치 거절 규칙을 실수로 완화하지 않는다.
- 현행 terrainField.w는 수심을 shader에 제공, creekShader의 색·바닥 혼합을 활용. 0~.2m는 바닥이 잘 보이는 밝은 여울, .2~.5m는 구분 가능한 중간색, 더 깊으면 짙고 어두운 색. 수심은 연속 시각 변화, .5m에서 인위적인 색 절벽 만들 필요 없음. 지면과 수면 사이 실제 높이차가 표현되어야 함. 기존 바닥 재질/flow/waterImpact/조명 유지, 비싼 실제 투명 렌더 패스는 필요한 경우에만; 단순 기존 shader 혼합 우선. 에디터 커서/수역 속성 또는 기존 상태바에 실제 수심 및 통행 가능 표시. 전문 분석 UI 금지. 얕은 물의 유닛 발목·피격체/착탄과 물 표면 가림은 실제 게임으로 검수.
- 기존 투사체의 수면/물 충돌·스킬 효과는 임의로 바꾸지 않는다. 수면에서 막혀 얕은 물의 유닛이 비정상 무적이 되거나 반대로 벽을 관통하는 등 회귀가 없는지 대표 예측/실발사로 검사; 문제 발견 시 원인 및 최소 정책 수정 근거 기록. 새 유체 저항·수영·밀림·낙사·수중 전투 기믹은 제외.

## E. 고정 수위 수역과 폭포 연결 (P0)
하나의 수역에는 수평 절대 수위 하나. 다른 수위의 수역을 별도로 저작하고 명시적인 폭포로 연결(Stepped Water Body). 지면은 능선/자연 계곡/명시 절벽으로 받친다. 경사진 수면 spline, 연속 유량/유속 시뮬레이션 없음.
- 기존 Doodads > 폭포 도구와 두 점 지정 방식을 유지·개선. 상·하류 수역의 실제 wet boundary와 cliff edge에서 수위차가 있고 양쪽 젖은 입술 구간이 실제로 겹치는 후보를 강조. 사용자는 후보 경계를 클릭/드래그하여 폭포 폭 지정. 자동 상류/하류 ID 선택(높은 수위→낮은 수위), 기존 수동 선택/두 점 방식도 유지. World XY 방향이며 카메라 방향 독립. 임의 가로/세로/사선 방향은 실제 절벽 경계가 지원하는 범위에서 처리. 휘어진 경계는 연속 구간을 기존 직선 curtain으로 연결, 틈·중복물보라 방지; 새 곡면 유체 엔진 불필요. 실제 지형이 계단형 edge이면 허위 직선으로 지형을 관통하지 않는다.
- 낙수 높이 = 상·하류 수위차. 상류 수원/입술, 하류 수역/받는 지점, 폭 전체 지지 및 중간 가로막는 형상 검증. 절벽의 실제 상부가 수원보다 높아 낙수를 막는 경우나 지면이 없는 가짜 폭포 금지. 잘못된 후보는 생성하지 않고 짧은 사유 표시. 수위·지형 수정으로 연결이 무효가 되면 draft 경고, 원본 폭포 ID/지시를 조용히 삭제하지 않는다. 재선택/수정/Undo 가능.
- 기존 structures waterfall from/to/start/end의 호환성 유지, 여러 lip segment 필요시 최소 확장. 기존 world3d-terrain.mjs의 curtain/물보라/착수 표현 재사용. 폭포 상하단 실제 수면 연결과 법선, 시각/충돌 일치, 기존 waterfall projectile policy 보존. 6/9/12m 및 낮은 폭포, 3단 연결 대표 사례. 다리와 낙수가 의도하지 않게 겹치지 않음. CTE2/3의 5장 특별 이벤트 폭포는 이번에 수정하지 않는다.
- Terrain > 흐름 방향: 물 영역 클릭 및 화살표 드래그로 기존 water[].flow XY 벡터를 지정. 폭포는 높은 곳→낮은 곳의 자동 흐름. 각 수역별 하나의 벡터가 P0, 휘어지는 하천의 소수 flow 제어점/보간은 P1(필요성 및 최소 비용 확인 후, 미구현 사유 보고). 시각적 물결 방향만 반영. 유속에 의한 이동/전투 영향 없음.

## F. 미래 Abyss
C의 연결 영역 탐색을 저지대 선택 함수로 분리하여 미래 심연/특수 지형에도 재사용할 수 있게 한다. 기존 voidMask와 별도 nonlandable/안개/낙하 규격을 사용해야 하며 심연을 검은 물로 표현하지 않는다. 실제 Abyss Fill GUI, 부분 삼각면 void/다층·동굴/오버행·낙사 정책은 2막 이후 별도 작업. 미리 구현하지 않는다.

## G. 변경 대상 및 단순성
| 대상 | 변경 |
|---|---|
| topview/editor/index.html, editor.mjs, editor.css | 새 맵/resize/랜덤 대화상자, 물 채우기/재채우기/지우기/흐름 도구, 폭포 후보, 기존 네 계층 및 키보드 유지 |
| topview/editor/terrain-edit.mjs, document.mjs | createMap/resize, seed 기반 높이 생성, fill 적용 및 기존 편집 history/변환. 필요하면 작은 순수 연산 모듈 한두 개 분리 |
| topview/editor/viewport.mjs | 실제 preview/피킹/수심/폭포 후보·미니맵. 기존 renderer 재사용 |
| topview/src/cte/map.mjs | 공통 삼각면 연결/수위 clipping/membership/depth/검증 및 폭포 생성. 필요시 작은 water 모듈 분리. 기존 strict/draft 차이 보존 |
| topview/src/cte/movement.mjs, world3d-collision.mjs 및 실제 호출부 | deep water 경계 및 support/경로 검사, 이전 판본과 정책 분리. CTE 물리 30Hz 유지 |
| topview/src/world3d-materials.mjs, world3d-terrain.mjs | 수심 시각화/기존 폭포 표시. ART-SKY/원경 및 현행 미술 공유 |
| topview/tools/cte-map-cli.mjs, 관련 tests | 새 JSON validation/재현 및 기존 패킷 호환. GUI와 공통 함수 사용 |

기존 전체 packet을 작은 맵에서 재생성하는 단순 경로부터 시작. 기존 CTE1.5 계측 32x24에서 compile→update 요청 p95 75.3ms였으므로 새 연산과 입력 지연이 심해지는지 직접 확인. preview는 최신 요청만, 필요한 경우 local/dirty 영역으로 최소 최적화. 마우스 이벤트마다 전체 유체/AI/경로 계산 금지. 새로운 범용 command bus, 복잡한 worker/LOD, 자체 AI·서버·고급 분석 도구 금지. 새 도구를 기존 메뉴/팔레트/대화상자에 통합하여 네 편집 계층·스타1 조작 문법을 유지.

## H. 완료 및 검수 (최소 집중 사례)
1. 실제 GUI에서 연목 Tileset/비정방 임의 크기/초기 흙·고도 등 선택, 9방향 중 대표 확장·축소/크롭/Undo/Redo, 기존 Note/ID·폭포·지지면 보존 확인. 기존 4계층/드래그/단축키/파일 저장/복사 조작 유지.
2. 랜덤 프리셋 4종과 다른 seed/같은 seed, 실제 3D 형상, 일부 영역·add/replace/절벽 및 외부 값 불변. 서로 다른 형태 및 부드러운 상관성을 직접 확인.
3. 두 독립 웅덩이(다른 바닥 고도 포함), 수위가 안부를 넘어 연결되는 경우, 모서리만 닿는 분지 및 동일 셀 두 분리 wet triangles, 명시 절벽과 void, 맵 끝까지 이어지는 강, 마른 seed. Fill/Drain 전후 terrain 배열 동일, 수위 조절·재채우기 preview/Undo, 기존 paintWater 호환. 셀 내부 부분 수역 및 물가 메시/미니맵/CLI 일치.
4. 0.49/0.50/0.51m 경계, 0.5m 이하 여울을 걸어 강을 건넘, 깊은 물로 진입 차단, 발자국 가장자리/좁은 깊은 띠/급경사/교량 상하 지지면 및 수중 Doodad 금지. 실제 아군 조작·적 AI와 이동 예고/소모, 실제 포격·예상 궤적 일치. 시각적으로 수심 구별.
5. 서로 다른 2개 수역과 3단 폭포, 굽은 lip, 흐름 방향과 수위 변경에 따른 불법 연결 표시. 교량/폭포/Location이 포함된 지도 저장/불러오기·회전/반전/대칭/크롭 및 AI CLI 검증. 이전 CTE1 Lab/CTE1.5 파일을 읽고 해당 판본 의미와 저장 유지. 이전 패킷 생성 시의 revision 및 구판 HTE 대표 사례 보존.
6. 실제 브라우저에서 새 맵→랜덤 지형→직접 계곡 조형→Flood Fill→얕은 여울→상하 수역/폭포→배치→Note→F5 실제 이동·포격→복귀→JSON 저장/다시 열기. 이 대표 전장과 간단한 연산 단위 검사만 수행하고 무관한 전체 캠페인 테스트 반복 금지. 실제 사용자 PC 미측정/SwiftShader 등 환경 구분. 기존 캠페인 프로필 오염 금지.
7. CTE1.6 상태 보고서(예: WORLD_3D_CTE16_STATUS.ko.md)에 실제 실행 경로, 간결한 사용법, 새 데이터 계약, 테스트 명령/결과, 전후 화면/대표 영상 또는 캡처, 성능·결함·미검증 범위 기록하고 공통 상태에 링크. 원격 작업 브랜치에 push. 운영판/캠페인 맵 교체와 CTE2/3 시작은 사용자 검토 후.

## 참고 방향
StarCraft/SCMDraft의 New Map/Tileset, Warcraft III의 얕은/깊은 물, StarCraft II 및 일반 3D 에디터의 지면-수면 분리, Unreal Landscape Water Body의 호수/강 구분을 디자인 참조로만 사용. 이번 정본은 사용자 승인한 Terrain-first와 고정 수위 flood fill이다. 물리적으로 사실적인 모든 강을 재현하는 엔진이나 외부 편집기 이식이 목표가 아니다.
