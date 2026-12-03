# HONRO CTE1.8 — Auto Hydrology: 지형 기반 자동 수계·계류·급류·폭포

> **2026-12-03 후속 승인:** [CTE1.9 Terrain & Water Polish](WORLD_3D_CTE19_PLAN.ko.md)가 자동 수계의 그래픽·성능 및 구조물 접합 보완의 우선 정본이다. CTE1.8의 실제 유출 폭, Basin/Flow Reach, 원천/수위 보존, 자동 하류, 공통 수심·충돌은 유지한다. 물길 외곽선 국소 보정, 물가 전이, 실제 하류 advection 및 유속 가독성, 자유 낙수/착수 개선을 적용한다. 구판 호환 및 실제 영상 검수 필수.


2026-12-03 KST · 사용자 승인 기획 / 구현 전. [CTE 총괄](WORLD_3D_CTE_PLAN.ko.md) · [CTE1.6](WORLD_3D_CTE16_PLAN.ko.md) · [CTE1.7](WORLD_3D_CTE17_PLAN.ko.md) · [최신 편집기 상태](WORLD_3D_CTE17_STATUS.ko.md). CTE1.8은 기존 폭포 제작 문법을 근본적으로 바꾸는 독립 후속 작업이다. **정적 수역, 흐르는 물(계류·급류), 자유 낙수(폭포)를 모두 이번 한 세션에서 구현한다.** 기존 운영 캠페인 교체, CTE2/3 및 다른 UI/기예 작업은 별도 승인.

## 0. 사용자 그림의 의미와 성공 조건
2026-12-02~03 사용자 제공 XZ/YZ 단면 3개를 설계 기준으로 한다.
- Case A: 상류 수역과 낮은 하류 수역 사이의 둑/절벽 입술을 기존 고도 브러시로 낮추면 물이 넘치는 실제 구간에 폭포가 자동으로 생긴다. 별도 폭포 구조물 설치/시작·끝·폭·높이 입력이 없어야 한다.
- Case B: 하류 수역이 없어도 동일하게 자동 낙수·하강 물길이 생기고, 적합한 하류 물받이 분지에는 새 수역이 자동 생성된다. 그 수위를 사용자가 일반 수역처럼 편집한다.
- YZ (흐름을 가로지르는 정면 단면): 낮춘 지형 중 상류 수위보다 낮고 실제 물이 닿는 열린 구간의 **실제 폭 전체**만 낙수/흐름으로 표현. 넓게 깎으면 넓고, 좁게 깎으면 좁게, 중간 높은 암체는 물을 나누고 다시 깎으면 합쳐진다. 격자 단위 고정 폭 금지.
- XZ (흐름을 따르는 단면): 하류 지형 경사 및 낙차에 따라 완만한 계류, 급류, 가파른 사면을 타는 폭류, 급격한 자유 낙수가 자연스럽게 이어진다. 평면 수위로만 강을 구성하거나 모든 낙수를 수직 curtain으로 강제하지 않는다. 같은 물줄기 내부에서 국소 경사·유속·폭·수심에 따라 표현 연속 변화.
- 사용자가 지형과 수위만 만들면 수면/흐름/낙수가 자동 결정된다. 지형 고도를 다시 높여 닫으면 폭포도 좁아지거나 사라진다. 자동 수계가 기존 지형을 몰래 깎거나 높이는 동작 금지. 자동 유체 시뮬레이션, 침식, 실제 물 수량 보존, 시간에 따른 수위 변화, 캐릭터 유속 밀림은 범위 밖.

## 1. 현재 코드와 보존 계약
조사 기준 master `577f574dc772abb3339da7e4851b61bd95afbb67`. 이전 CTE1.7/후속 편집기 수정이 master에 반영되어 있으므로 최신 origin/master부터 독립 브랜치에서 진행. 다른 세션의 최신 병행 변경을 덮어쓰지 않는다.
- topview/src/cte/water.mjs: 실제 삼각면 wetPolygon, segmentRange, 연결된 half 탐색, previewFlood/compileWater. 현재 고정 water[].cells/halves/seed/level/flow, 비절벽 경계 누수·다른 수위 경고. 기존 Flood Fill은 명시 절벽을 건너지 않으며 기존 membership은 지형 수정만으로 넓어지지 않는다.
- topview/src/cte/waterfalls.mjs: waterfallCandidates/traceWaterfall/validateWaterfall, 양쪽 실제 젖은 절벽 edge의 유효 구간, 수위차, from/to/lip 참조. 아직 source.structures에 폭포 row가 있어야 생성된다.
- topview/src/cte/map.mjs: compileWater와 지표/절벽/수역/구조물/충돌/보행 파생 패킷, draft/strict 검증. topview/editor/editor.mjs, terrain-edit.mjs 및 최근 구조물 자동 조형 도구는 폭포 배치가 선행되고 필요시 지형·수역을 변경한다. 새 방식은 지형 수정이 선행한다. 
- 최근 CTE 사본은 0.8m 격자 및 명시 절벽을 연속 급경사로 바꾼 전장도 있으므로 명시 절벽만 지원하는 것은 불충분. 1.6m/0.8m 및 현행 지원 cellMeters 모두 월드 m 기준으로 동작.
- world3d-terrain.mjs의 addFalls 및 기존 물 메시, world3d-materials.mjs의 creekShader/terrainField, flow 벡터에 따른 normal map 애니메이션·수심 기반 재질 혼합을 재사용. movement.mjs의 실제 지표/0.5m 수심·발자국/경로 정책 및 최신 수중 장식물·건물 배치 허용, Play Bounds/외곽 장식, CTE1.7 UI/프리셋/스탬프/Undo/Note/F5 보존. 구판 30Hz/AI/AIM-3D/ART-SKY/VFX/기예 및 기존 저장 revision 보존.
- 최신 master의 실제 변경을 먼저 감사. 이 파일의 오래된 지침보다 최신 사용자 결정(수중 장식물과 건물 허용 등)을 우선한다. legacy MAP-3/HTE/CTE1/CTE1.6~1.7의 저장·재현 경로를 무단 변경하지 않는다.

## 2. 공통 물 모델 — Basin + Flow Reach
원천은 기존 CTE 높이장 H(x,y), 실제 cliff fan/void, 사용자 지정 water body의 seed·level·ID·기존 편집 영역. 한 수역의 고정 절대 수위 W는 저수지/연못/평탄한 하천 구간(Basin)에만 적용. 흐르는 물(Flow Reach)은 x,y마다 실제 물 표면 Z_w(x,y), 하상 H, 흐름 방향 v, 국소 속도/강도, 폭, 수심이 달라지는 파생 기하이다.
- 모든 Basin은 게임용 지속 공급/유지 수역으로 간주. 넘쳐도 사용자가 지정한 W는 감소하지 않고, 물을 받아도 기존 하류 수위는 임의 변경하지 않는다. 실제 수량·유량 시간적 보존 모델 아님. 정적 authoring/bake + 런타임에는 가벼운 시각 애니메이션만.
- 새로운 자동 수계 정책 opt-in/version 식별(예: source.hydrology.mode='auto', 명칭은 실제 스키마에 맞춤). 신규 맵 기본 자동. 이전 맵은 기존 정책 그대로 읽고 사용자 명시 전환/미리보기 후 적용. 물 보행 waterPolicy와 별개. GUI/AI/CLI 동일 pure resolver와 동일 결과. buildCtePacket은 원천을 변이시키지 않는다.
- Basin은 기존 water[] 사용. 자동 생성된 하류 Basin도 새 안정 ID 및 seed/level/halves/cells를 일반 수역으로 확정·저장. 필요 최소 자동 생성 provenance(부모 수역/출구, 후속 편집으로 일반 수역 취급)만 기록; 별도 그래프 DB 없음. 기존 수역 ID/수위 유지가 우선. Flow Reach와 폭포는 terrain+water에서 결정적으로 파생(패킷에 geometry/flow/depth/ID). 새 일반 폭포를 structures[]로 저장하지 않는다. 파생 캐시를 유일한 원천으로 삼지 않는다.
- 수역의 고정 W와 내려가는 흐름의 Z_w가 시각적으로 접속. 기존 수면을 지면 아래로 보내거나 수평 물기둥으로 협곡 전체를 채우지 않는다. 자유 낙수는 지지면 없음, 흐르는 얕은 물 아래의 지표는 support. 실제 면 mesh/collision/depth/minimap/preview 동일.
- Reference: Barnes, Callaghan, Wickert (2021), Fill–Spill–Merge, https://doi.org/10.5194/esurf-9-105-2021. 분지/유출구/하류 연결 원리만 참고하며 실제 강수량·volume conservation이나 논문 알고리즘 전체 재현 불필요. 완만한 흐름은 기존 normal/flow shader 활용.

## 3. Spill Edge — 실제 유출 폭과 상류/하류 분리 (필수)
### 3.1 실제 개구
상류의 물이 닿는 유출 가능한 경계 C(s) (s=월드 XY 호길이), 각 위치에서 입술 고도 H_lip(s), 수위 W_u. 유효 개구는 W_u−H_lip(s)>epsilon AND 상류 wet polygon과 양의 길이로 연결 AND 유출 방향의 실제 하강 경로가 존재. B=sum/integral of eligible segment lengths. 실제 edge/contour의 선형 보간으로 t=(W_u−z0)/(z1−z0) 교점 계산, 부분 interval 보존. B가 셀 크기 정수배일 필요 없음. 점접촉/제로폭은 무효. 입술 고도와 수위가 같은 접점은 유출 아님. 양 끝의 높이/개구 수심이 다르면 폭에 걸친 흐름량/두께도 달라질 수 있음. **화면상의 노출 폭이나 2D 투영을 그대로 쓰지 않고 월드 XYZ에서 계산.**
명시 cliff edge에서는 기존 geometry.edges와 split fan, wetPolygon/segmentRange를 재사용. 기존 후보 함수는 양쪽에 이미 water가 있어야 하므로 dry downstream 및 열린 출구 탐색을 추가. 최근 낙차 부호 반전이 허용되는 cliff는 교점에서 고/저 side를 분할하여 올바른 방향으로 평가. 연속 지형에서는 실제 basin outlet/sill 및 하류 gradient/누적 낙차를 평가하여 물가의 단순 급경사·잠긴 강바닥·상류 내부의 암벽을 낙수로 잘못 분류하지 않는다. 연결된 양의 폭의 구간만 동일 outlet/flow sheet로 묶고 중간 높은 암체/마른 구간은 별개로 분리. 구불구불한 lip과 여러 독립 outlet 지원.
### 3.2 Overflow-aware Flood Fill
일반 Flood Fill을 높은 W로 무제한 수행하면 하류까지 같은 W로 침수된다. 반대로 기존 half membership을 그대로 유지하면 연못의 낮아진 호안조차 채워지지 않는다. 단순 steep-triangle cutoff 또는 선택 경계 전체를 넘침으로 간주하는 방식 모두 금지.
- 기존 seed/확정 water membership 및 사용자 지정 수위를 상류 의도의 기준으로 사용. 지형 수정 후 실제 wet polygon 재계산, 보통 호안/같은 분지의 낮아진 연결 영역은 확장/축소. seed가 마르거나 분리되면 원본 ID 유지 및 재지정/분리 안내.
- 연결된 terrain topology에 대해 유효한 saddle/유출구와 낮은 하류 분지를 구분한다. 작은 local depression/downslope routing 또는 priority-flood/minimax escape elevation 및 drainage labels를 이용할 수 있다. 기존 half/triangle adjacency와 cliff side를 사용하고 flat plateau는 deterministic tie-break/visited/출구 거리로 처리. 기존 수역/낙수 개구를 seed constraint로 삼아 다른 고정 수위 Basin의 영역을 탈취하지 않는다. 일반 같은 분지의 shore expansion vs 하류로의 spill을 실제 사례로 검수. 명시 절벽은 일반 Basin fill barrier이되 spill 탐색 시 올바른 하강 방향으로만 통과.
- 단일 연속 지형에서 실제 분수계가 불분명하면 기존 수역의 authoring footprint/seed 및 경사 변화가 제약이 된다. 하나의 heightfield만으로 모든 인간 의도나 유량을 유일하게 결정할 수 없으므로, 자동 결과가 모호하거나 지나치게 큰 침수면 preview/진단 및 수위/seed 조정. 기존 별도 구조물 placement를 요구하는 기본 문법으로 되돌리지 않는다. 필요한 예외는 수역 속성의 자동 흐름 해제/기존 수동 방식으로 제한.
- 동일 수위로 실제 연결된 수역은 병합 후보, 기존 ID/참조 및 사용자가 편집한 수위 보존. 합류/병합에서 기존 이벤트/Note 참조를 무단 삭제하지 않는다. 다른 수위가 같은 평탄 공간을 겹치거나 하류 W가 상류 W 이상인 경우 폭포 아님, 충돌 진단/해결 제안. 명시 수역의 W를 자동 변경하지 않는다.

## 4. 하류 추적 및 자동 수역 생성 (필수)
상류 outlet의 실제 폭 구간에서 하류 방향으로 여러 sample/streamline 또는 triangle drainage를 따라간다. 수평 XY 방향은 상류에서 하류로 정해지고, 경사면은 실제 triangle gradient, cliff는 하단 fan/실제 착수 지점으로 이동. 직선 거리 가장 가까운 물 선택 금지. 암체/벽/능선을 뚫거나 지형을 임의 수정하지 않는다. 실제 하강과 평탄 연결, 분기/합류, 하류 수역/분지/void/맵 외곽 확인. 기존 교량 상판을 땅으로 혼동하지 말고 물 아래 실제 terrain을 추적. 구조물이 흐름을 완전히 가로막거나 실제 받는 면이 없으면 진단. 흐름이 교량 아래로 지나갈 수 있는 실제 clearance는 보존.
- 기존 수역 발견: 실제 도달 가능한 낮은 수역에 연결. 기존 ID/W/membership을 필요 최소 갱신하되 수위 고정, 사용자가 조형한 지형 보존.
- 건조 저지대/분지 발견: 실제 물받이 지표의 대표 바닥 z_land에서 기본 0.5m를 더한 W_guess. 실제 하류 분지의 낮은 유출구/안부 z_spill 및 상류 W보다 낮아야 하는 조건을 적용. 초기 제안 W_new=min(z_land+0.5m, z_spill−epsilon, W_u−epsilon). z_land는 자유 낙수 하단 직후 또는 하류 trace가 도달한 실제 분지의 시작 seed(필요시 바닥 최소값)이고 극소 1점/원거리 전역 min을 무조건 사용하지 않는다. 유출구까지 충분한 양의 깊이가 없으면 인공 물받이를 만들지 않고 하류 흐름/열린 유출로 진행. 사용자는 생성된 water row를 선택하여 W 조절 가능. 지형을 파거나 둑을 세워 물을 가두지 않는다.
- 하류가 계속 하강/열린 경계: 흐르는 물을 실제 지형을 따라 Terrain Bounds 밖 유출점까지 연결. 맵 바깥에 가짜 수역 생성하지 않는다. void/심연은 지형 없는 실제 낙수 종료로 표현 가능하되 일반 Abyss/낙사 시스템 구현은 범위 밖. 맵 밖/void 하강 표시 길이의 합리적 시각적 제한.
- 다단 폭포/여러 outlet/분기/합류를 지원. 수역 간 엄격 하강의 DAG(같은 수위 평탄 연결은 병합/진단), terrain trace visited와 finite cap, 중복 후보 제거. 같은 하류 분지는 중복 생성 금지. 새 Basin이 실제로 다시 넘칠 때만 다음 단계 자동 연결. 기존 낮은 곳을 전역 수위로 채우는 재귀 금지. 자동 생성 면적/개수/경로 길이에 합리적 안전 상한과 진단을 두고 사용자가 결과 확인. 상한 도달 시 침묵 생략하지 않음.
- 입술 높여 닫기: 연결과 파생 흐름만 제거. 이미 확정한 자동 하류 Basin은 일반 수역으로 남김(원하는 경우 사용자 배수). Undo는 생성과 그 원인이 된 지형 획을 모두 복원. 다시 열면 같은 하류에 재연결, duplicate 금지.

## 5. Flow Reach 기하 — 경사·폭·수심·유속을 함께 표현 (계류/급류/폭포 모두 필수)
### 5.1 공통 흐름 기하
출구에서 실제 흐르는 물의 폭은 §3의 B. 아래쪽 폭은 해당 하상 횡단면, 지형의 골/장애물/합류 및 유출 방향에 따라 변한다. 동일 폭의 긴 직사각형 strip 강제 금지. 폭 방향으로 복수 sample/실제 wet cross section을 만들고 흐름 진행 arclength를 따라 cross-section을 연결하여 surface ribbon/sheet/triangle mesh. 좁아지는 바위 사이, 넓어지는 여울, 굽은/부채꼴 물길, 둘로 갈라지는 물길을 지원. 매 triangle에 복잡한 CFD를 수행할 필요 없음. 실제 terrain above/below 및 수심에서 clip, 외곽 높은 지형을 넘거나 멀리 떠 있는 수면 방지. 작은 폭·곡률의 샘플 밀도는 cellMeters/폭에 맞춰 제한. 합류 seam과 Basin 접합에서 구멍/겹침/z-fight/중복 충돌·foam 방지.
- 지표를 타고 흐르는 구간: 물 표면 Z_w(s,u)=H(s,u)+d(s,u)>H, u는 횡단 방향. 얕은 흐름의 수심 d는 국소 단면 및 상류 개구에 맞춰 완만하게 변화. 실제 접촉 상류 W_u, 하류 W_d와 자연스럽게 이어지는 짧은 transition. 모든 구간을 수평 수위로 bake하지 않는다. flow surface normal 및 실제 흐름 벡터를 제공. 수심이 바닥보다 음수가 되거나 흐름 표면이 지형 내부로 들어가면 clip/재계산. 자유 낙수 구간의 d를 바닥 보행 수심으로 해석 금지.
- 자유 낙수: 실제 lip에서 시작, 경사면과 접하면 표면 흐름으로 전환, 암벽이 끊긴 곳에서 떨어지는 curtain/sheet. 끝은 실제 하류 수면 또는 최초 받는 지형까지. 좁은 수직 폭포와 경사진 암벽 폭포를 동일한 world XYZ flow geometry로 표시. 단순 ballistic curve/짧은 전방 편차는 시각적으로 허용하되 실제 암체를 관통하거나 출구와 물받이가 분리되지 않게. 낙하 곡률을 위해 별도 particle physics/유체 solver 만들지 않음. 기존 waterfall renderer/curtain/segments를 공통 mesh에 맞게 재활용.

### 5.2 경사 및 속도 모델
국소 진행 방향 실제 하상 경사 theta=atan2(-dH/ds,1) 또는 segment fall angle, 누적 낙차/단절/지지면 유무를 함께 사용. gradient 크기만으로 수역의 내부 급경사를 폭포로 분류 금지.
| 유형 | 초기 검토 기준 (사용자 확정값 아님) | 표현 |
|---|---|---|
| 정적 수역 | 수평 W, 평탄 수면 | 기존 물결·수심/바닥 표현 |
| 계류 | 완만한 하강, 예 theta 0~15° | 지면을 타는 흐름, 잔물결, 투명/얕은 표면 |
| 급류 | 예 15~45°, 실제 흐름 연결 | 더 빠른 streak·세부 turbulence·국소 foam |
| 경사 폭포 | 예 45~60° 이상 및 의미 있는 누적 낙차 | 바닥을 타는 얇은 폭류, 긴 밝은 줄기·물보라 |
| 자유 낙수 | 명시 절벽/하상이 끊기는 낙차 또는 매우 가파른 구간 | 실제 lip에서 떨어지는 sheet, 착수 foam/spray |
분류 threshold는 조형·스케일에 맞춰 실측 조정. 단일 구간에서 0.5~1m 정도 누적 낙차 검토값, 낮은 물턱은 자연스러운 작은 급류로 표현. CTE 보행 35°와 수계 표현은 별도. 변화가 딱 끊어지지 않도록 slope·speed·roughness의 연속 가중치/구간 전이. 수평 구간에서도 상류 공급/하류 출구가 있으면 느리게 흘러갈 수 있음.
유속은 실제 유체를 시간적분하는 것이 아닌 안정적 시각용 추정. 예: 수두 h_open=max(0,W_u−H_lip)에서 유출량 proxy Q∝∫h_open(s)^(3/2)ds, 넓이/개구 깊이에 따라 유량 강도가 달라짐. 지표 흐름에서는 국소 수심·경사·폭 기반 속도 proxy(예 Manning 형태 v≈k*d^(2/3)*sqrt(max(grade,epsilon)) 또는 단순 slope/수두 기반 clamp). 자유 낙수는 누적 자유 낙차 Δz에 따른 v≈sqrt(v0²+2gΔz) 형태로 시각 강도만 증가. 너무 얕거나 급해도 과도한 속도를 내지 않게 상한·smooth transition. 필요시 단면적과 유량 proxy로 폭/두께/속도를 조화시키되 실제 유량 보존이나 정확한 m/s 예측을 주장하지 않는다. 사용자가 별도 물리 파라미터를 일일이 입력할 필요 없음. 기존 water.flow는 수역 내부 물결 방향의 보조 설정, 자동 흐름 방향은 실제 경로에서 파생.

## 6. 공통 렌더링·충돌·게임플레이
- 기존 water shader의 surfaceField depth/flow, normal texture 스크롤, 기존 폭포 curtain/foam과 material pool을 재사용. 필요한 최소 per-vertex/segment attribute(direction, speed/flow intensity, depth, slope/foam factor 등) 추가, 수평 Basin과 비수평 Flow Reach/자유 낙수를 같은 물 미술 문법으로 연결. world XYZ→Three XZY 변환 한 번. 방향은 카메라가 아니라 물의 실제 월드 진행 방향. 역류하는 텍스처/월드 축 고정 줄무늬 금지.
- 느린 계류: 바닥이 비치는 얕은 물, 흐르는 잔물결; 급류: 빨라지는 방향성 normal/스트릭, 물결/거품; 경사 폭포: 밝고 긴 하강줄기·불규칙 얇은 흰 물줄기; 자유 낙수: 속도감 있는 투명 sheet+흰 줄기, lip/착수점의 작은 foam 및 bounded spray. 폭포 폭과 낙차가 크면 효과의 공간적 범위 및 강도도 증가. 하류 수면은 착수 위치의 국소 foam/물결과 연결. 실제 혼로 한국 산지의 기존 재질/물색·조명 사용. 전체 폭포를 불투명 흰색 직사각형이나 정지 텍스처 한 장으로 대체하지 않는다. 입자 남발/과도한 투명 패스·실시간 CFD 금지; 반복 shared geometry/material과 시간 uniform 우선.
- 공통 파생 surface/flow mesh와 실제 support/collision. 기존 투사체 수면 및 낙수 충돌 정책을 유지/명시, CTE와 구판의 특수 포격창/폭포 기믹 보존. 렌더링만 있는 가짜 물 또는 보이지 않는 충돌면 금지. 기존 경사 기반 보행과 0.5m 수심 한계: Basin은 W−H, 흐르는 지표수는 실제 local Z_w−H. 깊은 영역은 실제 파생 폴리곤/footprint 검사, 유효 지면 없는 자유 낙수는 보행면 아님. 교량은 deck support 기준. 급류/유속 페널티·캐릭터 밀림은 도입하지 않는다. 물이 흐르는 경사면도 기존 slope limit과 깊이/실제 지지면으로 판단. 기존 수중 장식물·건물 배치 허용 정책 및 기초, 임의 이동/삭제 금지. 바뀐 수계로 배우/구조가 불법일 때 draft 진단.
- F5 및 실제 게임은 GUI와 동일 resolver/패킷; 30Hz, 예상/실발사, AIM-3D, 저장 격리 유지. 렌더는 GPU shader animation만 매 프레임, 지형/수계 geometry는 저작 시 또는 결정적 compile 시만 계산. 필요시 기존 broadphase 재사용. 성능은 실제 편집 중 지형 갱신/한 획 완료, 대표 다단 물길, 대형맵 1개로 집중 확인.

## 7. 편집기 UX / 저장 / 이행
- 기존 지형 올리기·내리기·평탄화·Smooth 등 수정 도구 그대로. 지형/수역 변경(높이 획, 수위, flood/drain, 스탬프·생성·resize/crop·변환 포함)에 따라 영향을 받은 자동 수계를 재평가. 드래그 중에는 throttle/dirty candidate 또는 가벼운 preview, pointer-up/명시 적용 때 확정. 조작이 끝나면 사용자에게 별도 폭포 설치를 요구하지 않는다. 한 지형 획과 그에 따른 수역 확장·생성·파생 물길은 Undo/Redo 한 단위. preview 취소/ESC, lock, undo/redo/load에서는 resolver의 side effect를 재적용하지 않음. 처음에는 소규모/전체 재계산이 충분히 빠른지 확인 후 필요한 영역만 최적화.
- 수역 팔레트에 기존 물 채우기/물길 조형/배수/흐름 유지, 자동 수계는 기본 켜짐(신규 맵), 자동 하류 생성 on/off 및 필요 시 해당 수역에서만 끄기. 수위 외 일반 폭포 폭·시작/끝·높이 필드 제거. 새로 생긴 수역은 다른 수역처럼 선택·수위 설정. hover/선택 시 actual lip 폭, 상/하류 수위, 낙차/흐름 방향 정도를 간단히 표시 가능(복잡한 수문학 대시보드 금지). 미리보기에서 자동 침수/하류 생성 면적·연결·기존 객체 오류를 표시. 매우 큰 확장/상한 또는 다른 수역 W 충돌 때만 사용자 확인/진단, 정상적인 획마다 모달을 띄우지 않는다.
- 신규 auto 맵의 기본 구조물 팔레트에서 폭포 placement 제거; 다리·계단·경사로는 그대로. 구판 수동 폭포는 호환/기존 파일 편집 메뉴에만 필요한 범위 유지. 구조물 기반으로 지형/물가를 다시 깎는 기존 자동 폭포 조형을 기본 신규 제작 경로로 사용하지 않는다.
- 기존 water[].id/level/flow/cells/halves/seed와 기존 구조물 waterfall from/to/lip의 읽기·저장 호환. 구판은 별도 명시 변환 전 auto 해석하지 않는다. 신규 모드에서 기존 수동 폭포를 변환할 때 기존 지형·수역을 기준으로 자동 결과 비교 preview, 일치하지 않는 수동 폭포/이벤트 ID/5장 폭포 사격창 등의 특수 참조는 legacy override 또는 기존 metadata로 보존하고 중복 mesh 생성 금지. 현재 운영 MAP-3/이전 CTE Lab/CTE1.6/1.7 파일과 저장 판본 미변경. revision hash에 새 수계 파생 geometry/정책 반영, 이전 revision 재현. source JSON을 load하거나 compile하는 것만으로 수역 추가·삭제 금지; 새 수역 생성은 editor/CLI 명시 commit transaction에서만. headless AI도 공통 resolve→apply→validate 사용. save/load, rotate/flip/mirror/crop, stamp, copy/paste 때 world coords/triangle ownership/seed/ID/unknown fields/Location Note 유지. 파생 물길 자체를 중복 저장/수동 이동하는 구조 금지.

## 8. 구현 순서와 완료 조건
전부 필수이며 내부 순서만 구분.
A. 기존 코드 감사, 공통 outlet/basin/flow trace 및 test fixtures. B. 명시 cliff, 실제 subcell 폭, 기존 하류 연결 및 자동 Basin, 다단/분기/합류·열린 유출, editor transaction. C. 연속 heightfield의 계류/급류/경사 폭포 및 자유 낙수의 공통 흐름 mesh; 실제 폭/수심/경사/방향·유속 proxy. D. Shader/VFX, support/depth/collision/AI/플레이테스트, 구판 compatibility 및 UI 정리. E. 실제 GUI 검수·대표 시각 결과, 원격 인계.
수정 파일 우선: topview/src/cte/{water,waterfalls,map,movement}.mjs (필요 최소 작은 hydrology/flow 모듈), topview/src/world3d-{terrain,materials,collision,combat}.mjs 및 실제 필요 호출자, topview/editor/{editor,terrain-edit,viewport,document}.mjs/HTML/CSS, 기존 구조물 도구, topview/tools/cte-map-cli.mjs, 관련 tests. 새로운 범용 수문 플랫폼/서버/외부 의존성 불필요. 코드 중복이나 무관한 기능 대규모 재작성 금지.
집중 수락:
1. **사용자 3개 단면 그대로 재현.** YZ 입술을 높이→낮추기: 실제 0/부분 폭/전체 폭, 수위와 교점 수치, 좁은/넓은/두 갈래 및 합쳐짐, 동일 편집만으로 자동 생성/제거. XZ 기존 상·하류와 빈 하류 모두. CLI/GUI 일치, 한 획 Undo/Redo, 원천 높이의 추가 자동 변형 없음.
2. 실제 경사 높이장에 완만한 계류→급류→경사 폭포→자유 낙수→물받이로 이어지는 한 전장. 명시 cliff 및 연속 steep 0.8/1.6m. 폭이 일정하지 않은 휘어진 물길, 중간 마른 바위, 사선 방향, 합류/분기와 다단 폭포, 하류 기존 수위 유지/자동 pool 기본 0.5m 및 spill cap, 평탄/열린 경계, 중간 장벽. 높은 상류 W가 하류 전체를 잠그지 않는지, 단순 호안 확대/잠긴 급경사는 가짜 폭포가 아닌지 검사. 
3. 실제 3D 동일 카메라/자유 시점 및 영상: 수위에서 실제 폭만큼 물이 넘침, 표면 따라 내려감/자유 낙수, 급류와 잔잔한 흐름이 색/속도/흰 물줄기/foam으로 명백히 구별, 접합·구불 폭포·물받이와 착수 효과, 외형이 정적 직사각형 구조물처럼 보이지 않음. 정량 테스트만으로 시각 합격 선언 금지.
4. F5 실제 플레이: 얕은 계류 0.5m 이하 보행, 깊은 물/급경사 차단, deck/하부 구분, 자유 낙수 비보행, 이동·AI/예상·실탄·물/지형/낙수 충돌, 외곽 지형. 수중 소품/건물 및 위치/Note·기존 경계 유지. 기존 특수 폭포/이벤트/구판 packet 및 수심/30Hz 관련 최소 회귀. 
5. 저장 후 다시 열기 및 CLI 재생성의 동일 파생 결과/ID, 수위 변경/배수/복사/회전/크롭의 일관성. 신규·구판·자동 이행 예제. 성능은 한 획 편집 및 대표 실기/SwiftShader 구분. 캡처/짧은 영상, 실제 hmap.json 샘플(상류+하류/빈 하류/연속 물길)과 검수 명령·결과·수치·한계·후속 인계. 
6. WORLD_3D_CTE18_STATUS.ko.md 및 WORLD_3D_STATUS.ko.md 관련 링크, 실행 경로, 간결한 사용법, 원격 SHA. master 병합/운영 캠페인 교체 및 CTE2/3은 별도 승인. 미완 구현/실기 미확인을 명시. 
