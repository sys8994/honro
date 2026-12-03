# HONRO CTE1.9 — Terrain & Water Polish 상세 구현 및 수정 계획

2026-12-03 KST · 사용자 승인 / 구현 전. [CTE 총괄](WORLD_3D_CTE_PLAN.ko.md) · [CTE1.8](WORLD_3D_CTE18_PLAN.ko.md) · [CTE1.7](WORLD_3D_CTE17_PLAN.ko.md). 기존 자동 수계의 제작·물리 체계는 유지하고 물길 그래픽, 구조물 임의 방향 조형, 재질 경계, 편집 응답성을 개선한다. 아래 P0/P1은 구현 순서와 중요도이며 이번 한 세션에서 모두 진행한다. CTE2/3, 운영 캠페인 교체, 새로운 편집 기능/물리 엔진은 별도 승인.

## 0. 기준 및 관찰된 문제
조사 기준 master `1a0d91ec58308f58741e14904a01b67889af90f3`, CTE1.8 완료 브랜치 `codex/cte18-auto-hydrology` `afe0f5d1dec5618efa2082c9a8e9115b696fd222`. 현재 CTE1.8 구현은 master에 아직 미병합. 최신 origin/master 및 CTE1.8 ancestry를 확인하고 **CTE1.8 구현을 반드시 계승하는 별도 CTE1.9 브랜치**에서 진행. 이후 병행 변경은 필요한 범위에서 통합하고 다른 세션 작업을 훼손하지 않는다. [선행 구현 보고서](https://github.com/sys8994/honro/blob/afe0f5d1dec5618efa2082c9a8e9115b696fd222/game/docs/topview/WORLD_3D_CTE18_STATUS.ko.md), [검증 원본](https://github.com/sys8994/honro/blob/afe0f5d1dec5618efa2082c9a8e9115b696fd222/topview/evidence/cte18/browser-evidence.json)을 읽는다.
- 사용자 화면과 동일한 [산지 계류](https://github.com/sys8994/honro/blob/afe0f5d1dec5618efa2082c9a8e9115b696fd222/topview/evidence/cte18/mountain-stream.jpg), [접합 확대](https://github.com/sys8994/honro/blob/afe0f5d1dec5618efa2082c9a8e9115b696fd222/topview/evidence/cte18/stream-detail.jpg), [다단 폭포](https://github.com/sys8994/honro/blob/afe0f5d1dec5618efa2082c9a8e9115b696fd222/topview/evidence/cte18/multistage.jpg)를 비교 기준으로 한다. 물 경계에 반복 삼각형 톱니, 불투명한 종이처럼 보이는 경사면, 수역/사면의 접합 자국, 규칙적인 자유 낙수 줄무늬가 보인다. 사용자 불만은 실제 미술 품질이며 기능 통과만으로 수락하지 않는다.
- hydrology.mjs의 routeSpan → hull/difference로 삼각면별 patch를 생성. splitFlowEdges/stitchFlowSurfaces는 수면 seam 높이/분할점을 맞추지만 외곽 XY 윤곽이나 흐름 속성의 연속성을 해결하지 않는다. patch별 flow/speed/roughness가 map.mjs의 물 geometry 및 surfaceFields/waterCurrent에 전달된다.
- 속도 근사 v=clamp(0.30+6*d^0.66*sqrt(grade+0.025),0.32,7). creekShader의 drift=downstream*min(1.6,speed*0.53)는 speed 약 3.02 이상부터 이동량 포화. 고정 시간 주기와 정적인 waterVein 방향성 줄기의 밝기 변화를 주로 활용하므로 실제 하류로 이동하는 거품의 가독성이 부족. addAutoFalls의 travel phase/착수 VFX는 재사용하되 규칙적 반복을 개선한다.
- CTE1.8 보고서상 자동 검사 79건, 후속 판본 보정 관련 15건 통과. 실제 유출 폭 0 → 1.666667m → 분기 1.666667m씩 → 합류 10.666667m 및 추가 4.636364m, 기존 수위 보존, 자동 물받이 생성/배수/Undo, 0.2m 계류 보행, 0.517m 깊은 물 차단, 탄도 일치, 30Hz를 보고. 본 기획 작성 시 독립 재실행하지 않았으므로 선행 검증의 재현 근거이지 새 구현 성과 아님.
- [선행 영상](https://github.com/sys8994/honro/blob/afe0f5d1dec5618efa2082c9a8e9115b696fd222/topview/evidence/cte18/mountain-stream.mp4) 5.58초에 원본 캡처 9장뿐(계측 JSON). 영상 파일 존재와 정지 이미지/Shader 소스는 확인했으나 독립 영상 재생·실기 GPU 검증은 안 됨. 인코딩 FPS만으로 실제 유속/부드러움을 판단하지 않는다.
- 128×96셀 1m 지도에서 클릭→화면 1.28초, compile→scene 인계 768ms (SwiftShader 단회 보고). editor.mjs의 autoDrag 55ms throttle, commit에서 applyCteHydrology, buildCtePacket의 별도 resolve와 viewport rebuild 경로를 확인한다. 물 애니메이션은 viewport.mjs 42ms timer(활성 흐름 약 24Hz 목표, 정적 물 110ms) 및 게임 렌더 loop에서 time 갱신. 렌더 FPS와 30Hz 게임 물리, 캡처 FPS를 분리한다.
- 구조물: editor/structure-fit.mjs axisFor/connectorFooting이 X/Y축으로 자동 조형을 제한. 기존 direct valid placement 및 src/cte/map.mjs의 dir/across/width/endZ, movement.mjs의 linkPosition/nextSurface/route는 이미 임의 방향 기하를 지원한다. 이 엔진을 다시 만들 필요 없음.
- 재질: world3d-materials.mjs ctePaintMix는 현재+두 직교 이웃+해당 대각선 4셀을 각 축 smoothstep으로 보간(실제로는 대각선도 참조). 주변 8개 전체의 분포에 따른 윤곽은 고려하지 못한다. terrain-finish.mjs의 paint DataTexture 및 cliff 차단 bitmask를 재사용. 실제 지형의 삼각형 실루엣과 재질 마스크의 각짐은 구분한다.

## 1. 보존할 핵심 계약 / 제외
CTE1.8의 Terrain-first: 고도 편집만으로 정확한 유출 폭, 자동 폭포, 계류·급류·경사 폭포·자유 낙수, 하류 수역 생성, 다단/분기/합류, 수위·원천 지형 보존, read-only resolve/build와 명시 commit을 유지. 일반 auto 폭포를 source.structures로 되돌리지 않는다. CTE1.7의 Play/Camera/Terrain Bounds, 맵 편집/프리셋/스탬프/Note, 최신 수중 장식물·건물 배치, Undo/Redo/CLI/F5/저장 격리 유지. 기존 HTE/MAP-3/수동 폭포/특수 5장 폭포 기믹과 이전 CTE revision 재현을 유지.
실시간 CFD/침식·유량 물리, 물에 의한 이동 페널티/밀림, 전역 heightmap 해상도 상승, 범용 mesh 편집기, 새 엔진/프레임워크/서버, 지형/맵 전체 재제작 금지. 아래 개선값은 초기 제안이며 실제 품질과 성능에 따라 조정 가능. 계산 기하와 렌더링 결과를 분리할 수 있는 것은 분리하되 보이는 물과 실제 피격/보행 깊이의 의미를 깨지 않는다.

## 2. W1 (P0) — Flow Boundary Smoothing
### 2.1 범위와 원인
기존 유출구 및 실제 terrain topology 기반 trace는 수계의 정본으로 유지. 문제는 trace 결과를 삼각면마다 선형 polygon으로 만든 뒤 그대로 외곽을 표시하는 것. 삼각면 경계의 반복된 톱니와 일부 경계 접합 자국을 제거한다. 단순 subdivision은 선분에 점만 늘려 톱니를 없애지 못하고, normals만 smoothing하거나 shader alpha로 경계를 감추는 방식도 단독 해결책이 아님.
### 2.2 제안 구현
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
### 7.2 구현 제안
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

## 9. 작업 순서 / 변경 대상 / 최종 검수
순서: (0) 최신 통합 및 선행 fixture의 baseline 스크린샷·계측 → (1) W1/W2 및 기존 수계 물리 일치 → (2) W3/W4/W5 그래픽 → (3) S1과 auto hydrology 정합 → (4) T1 → (5) PERF 및 최종 종합검수. 성능 병목 수정은 필요 시 앞 단계에서 함께 수행. 한 세션 내 모두 완료하고 불필요한 대규모 리팩터링 금지.
| 파일 | 책임 |
|---|---|
| topview/src/cte/hydrology.mjs, map.mjs, water.mjs, movement.mjs | 실제 수계 유지, boundary/공유 속성, 파생 mesh/depth/충돌·판본 |
| topview/src/world3d-terrain.mjs, world3d-materials.mjs, cte/terrain-finish.mjs | 물 경계/shore/wet bank, flow-aligned advection, 낙수·착수, 8방향 재질 |
| topview/editor/structure-fit.mjs, editor.mjs, viewport.mjs, 필요한 ui.mjs/document.mjs | 자유 방향 접합, 최소 UI, preview/undo, 정확한 수계 재계산/애니메이션 |
| topview/tools/cte-map-cli.mjs 및 실제 판본 경로 | 공통 검증·해시·구판 재현 |
| topview/tests/cte-hydrology.test.mjs, cte-structure-fit.test.mjs, 관련 terrain/material/browser tests | 기존 fixture 확장과 대표 집중 검수 |
경로/모듈 분리는 예시. 작은 공통 순수 함수 외 신규 패키지/프레임워크/복잡한 subsystem 불필요.

필수 검수:
1. CTE1.8 terrace-gates/dry-catch/mountain-stream 및 확정 JSON을 그대로 재사용. 동일 원천·카메라에서 전후 전체/확대/게임 시점 캡처. water bank 톱니, thin seam, 실제 입술 폭, 분기/합류, 다단/마른 물받이/닫힌 둑, 얕은 0.2m/깊은 0.517m/급경사 보행, 예상/실제 탄착 일치. 추가 보정으로 위치가 조금 바뀌면 기존과 숫자 동일을 강제하지 않고 **새 물리/시각 일치** 및 바뀐 이유/허용 오차 기록. 수중 오브젝트, 기존 수위, Note/원천 불변.
2. 계류·급류·경사 폭포·자유 낙수의 동일 조건 전후 영상(실제 5~10초, 30fps 목표 또는 가능한 실측 FPS). 실제 캡처 source frame 수·타임스탬프/unique frames/실제 duration을 기록. 9장 정지 프레임을 복제/보간하여 30fps 영상이라 주장 금지. 실기 GPU 없으면 환경과 한계를 명시, 동일 time-stepped frame 시퀀스로 방향/속도/연속성을 보완 검증하되 실시간 FPS로 간주하지 않는다. 시각 합격은 실제 결과를 직접 보고 판단.
3. 사선/자유 방향 교량 및 계단/경사로, actual auto footing, F5 양방향 이동, 수계 하부 보존, 유효/무효 배치/terrain lock/Undo/저장. T1 경계 패턴과 실제 지형/카메라의 전후 렌더 및 GPU 비용. 기존 네/다섯 편집 계층과 도구/단축키 유지, UI 변경 최소.
4. 선행 구판/CTE1.8 source와 revision/packet 재현, auto mode 저장/재열기 및 CLI/GUI 일치, 30Hz, 수심/구조물/실제 탄도/카메라의 필요한 대표 회귀. 1막 전체 반복 플레이나 무관한 새 콘텐츠는 제외.
5. 위 PERF 대표 계측. 더 큰 엔진 개발로 확대하지 않고 남은 한계를 보고. 
6. `WORLD_3D_CTE19_STATUS.ko.md` 및 공통 상태 문서 링크: 구현 변경·실행 경로/조작법·실제 전후 화면/영상/샘플·테스트 명령/결과·성능 환경·남은 결함/미검증·판본 및 원격 SHA. 원격 독립 작업 브랜치 push. 사용자가 직접 조작/시각 검토하기 전 master 병합이나 운영 캠페인 교체/CTE2/3 착수 금지.
