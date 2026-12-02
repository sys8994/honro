# CTE1 — 연속 지형 공통 인프라 상세 설계 및 수정 계획

2026-12-02 KST · 상태: 구현 전 · [총괄](WORLD_3D_CTE_PLAN.ko.md). CTE1만 실행. GUI는 [CTE1.5](WORLD_3D_CTE15_EDITOR_PLAN.ko.md), 실제 장 재설계는 [CTE2/3](WORLD_3D_CTE2_3_MAP_PLAN.ko.md).

## 1. 출발점 감사와 수락 범위
최신 master에서 실제 운영 MAP-3의 원천/베이크/압축 패킷/버전 선택, projected 좌표, 이동·AI·탄도·배치 소비자를 확인한다. 현행 HTE의 1~10장별 분포를 baseline으로 남긴다: 유효 건조 지표 삼각형의 수평투영 면적 가중 경사 분포(0~3°,3~10°,10~20°,20~35°,35° 이상), 높이 P05/P50/P95·국소 고도 변화, 보행 연결 성분, 연결 Doodad 수. 명시 절벽·수면·외곽 비플레이·교량은 별도 집계. flat 객체 수를 면적 비율로 오인하지 않는다. 이 측정은 Lab 전후/파일럿에서 같은 방식으로 비교할 수 있게 작은 도구로 남긴다. 정량값은 진단이지 미술 품질 합격률이나 균일한 강제 분포가 아니다.

## 2. 단일 물리 좌표와 원천
- 기존 물리 좌표계 X,Y 수평, Z 위(m) 고정. 편집 원본은 world m 및 cell index를 명시적으로 구분. Three에 넘길 때만 (x,z,y), 2:1 마름모 격자는 카메라 투영일 뿐 저장 좌표 왜곡이 아니다. 격자는 직사각 맵의 정방 셀, 기본 1.6m 유지. 1cm 높이 양자화는 제안 초기값이며 더 큰 격자/서브격자 체계부터 만들지 않는다.
- JSON 단일 원본(예: topview/editable/cte/*.hmap.json). schemaVersion, mapId, grid{width,height,cellMeters,origin}, terrain{surfaceId,heights,materials,cliffEdges,voidMask}, water, structures, entities, locations, environment/기존 환경 참조, 캠페인 연결 참조. 64x48 셀이라면 일반 정점 65x49. 재질은 cell, 높이는 vertex; 인접 셀은 정점을 공유. row-major 및 단위/원점/인덱스 규약 문서화. JSON 필드명/배열 표현은 기존 코드와 맞추되 의미는 유지. 높이 음수/비정수 허용. HTE의 tier/Minor는 구판 데이터 읽기 전용이다.
- 명시 절벽: 그리드 edge에 양측 고도와 연결 단절을 표현. 각 꼭짓점에서 해당 edge로 분리된 인접 면 그룹마다 높이 자유도를 공유하고 절벽을 건너서는 공유하지 않는다. 기본 높이장+필요한 split vertex override 방식 또는 동등한 최소 표현; 한 격자에 별도 전역 Major 층 생성 금지. 끝점·굽이·교차·분기에서 모호/비수밀 상태를 금지하고, 불가능한 입력은 원인을 표시. 절벽 낙차는 D(s)=Hhigh(s)-Hlow(s), 위치에 따라 변하며 1.05m·6m·9m·12m 등 검증. 양 끝에서 높은 쪽이 바뀌면 양쪽 지표선이 만나는 점에서 벽을 두 구간으로 나눠 각각 반대 방향으로 삼각분할한다. 저장 높이와 절벽 ID를 유지하고 퇴화 면은 생략한다. 절벽 연결·제거는 실제 위상과 collision 함께 갱신. 인위적 수직 벽을 일반 급경사로 근사 금지.
- 일반 면은 고정 대각선/결정적 삼각분할로 생성. 같은 삼각면의 barycentric 높이와 법선이 실제 지원면/물리 기준. 보간 샘플로 다른 collision을 만들지 않는다. 표시용 미세 재질/암벽 장식은 실루엣·충돌 의미를 바꾸지 않는 범위에서 현행 art 재사용. 절벽 벽/상단/하단, 수면/강바닥, 구조물 접점에서 균열 및 중복면 방지. 삼각형 id/surfaceId/landable/kind 유지. 평지-완만-급경사 연속 경계에 보이지 않는 tier barrier 금지.
- surfaceId 및 지원면 식별/ceiling 필터를 남겨 교량 상판/하부를 구별. CTE1에서 복수 일반 heightfield, 동굴·voxel/CSG·임의 오버행은 금지. 기존 bridge/ramp/stairs만 실제 별도 지지/충돌면으로 연결.

## 3. 경사와 이동 (새 공통 계약)
수평거리 ds에 대한 방향 경사 theta=atan2(dz,ds); 표면 법선으로 최대 경사 alpha=atan(hypot(dH/dx,dH/dy)). 표면의 삼각법선과 실제 연속 경로 샘플을 사용. 최대 지표 경사와 진행 방향 경사를 혼동하지 않는다. 작은 간격의 경로 검사를 통해 절벽을 건너뛰거나 급경사 옆을 잘라 통과하지 않는다. 몸체 반경·발판 폭·점유·물/void·낙차·구조물의 기존 제한도 적용. 인접 높이차를 강제로 clamp하지 않고 이동 가능 여부로 의미를 표현한다.

초기 검토값(사용자 확정값 아님, Lab에서 게임 감각 확인):
| 조건 | 제안 정책 |
|---|---|
| alpha 0~10° | 일반 이동, 기존 이동력 단위 유지 |
| alpha 10~35° | 연속 경사 이동 가능, 방향 경사에 따라 비용이 부드럽게 증가 |
| alpha >35° | 기본 지상 이동 차단, 명시 계단/특수 이동은 현행 정책으로 별도 |
| 명시 절벽·물·void | 경사와 별개로 기본 보행 차단 |
| 공중·도약·축지·넉백·강제 이동 | 기존 개별 기예/비행/낙하 정책 유지, support 및 XYZ collision만 공통 사용 |

오르막/내리막 비대칭의 최소 모델: 한 구간의 비용=기존 수평 이동력 단위 × 실제 거리 비율 sec(theta) × (1+k*max(0,sin(theta))). 초기 k=0.5 검토, 0도에서는 기존과 동일, 내리막도 비용 할인으로 무한 이동이 되지 않도록 1 이상. 계단은 발판 단차를 매번 급경사로 오판하지 않고 기존 명시 connector의 통행 계약과 실제 경로 비용 사용. 이동 속도도 같은 비용 계수에서 유도하여 UI 이동력/실제 이동/AI 경로가 서로 다르게 페널티를 두 번 적용하지 않게 한다. 구간 비용 합산, 남은 이동력 경계 정지, 예상/실제 경로 일치, 방향별 비용, 지형 차단/캐릭터 반경/고도 표시. 실제 게임의 기존 이동 단위 및 함수와 대조해 상수·최종식 근거를 기록한다. 35°/k/1cm 등은 실험값이므로 사용자 후속 튜닝 가능. 기존 캐릭터별 이동량·기예 사거리·밸런스 자체는 범위 밖.

## 4. 수역, 절벽 연결, Doodad 및 유닛
- 수역은 명시 영역과 실제 수면 고도/흐름, 강바닥을 구분. 물 표면은 보행면 아님(기존 예외 유지). 연속 지면을 물에 맞춰 전역 평탄화하지 않는다. 물 가장자리와 지면의 교차·호안·낙수 시작/받는 수역을 공통 기하로 검사. 수로는 일관된 수위/흐름, 폭포는 실제 낙차 및 연결. 5장 남동향 폭포 등 기존 의도 보존.
- 자연 경사는 동일 지표면의 보행 가능 경사라면 별도 ramp Doodad 없이 연결. 계단/교량/특수 절벽 연결로는 실제 필요한 곳만 배치. 상하단/폭 전체 지지, 중간 장애/빈 공간, 입구와 통행·탄 충돌 동일. 고정 1단/동일 L 조건을 절대 높이·실제 접점 검사로 대체; 기존 승인 외형과 카탈로그 사용.
- 물체/배우 anchor는 ID, XY, surfaceId와 필요한 z offset. 일반 지상 유닛/나무는 support에서 높이 산출, 모델의 루트 및 기초/발자국 전체 점유 검사. 공중형은 실제 공중 고도, 상판과 아래 지면은 ceiling/ID로 구분. 배치 규칙은 기존 catalog/검증 로직에서 공통 데이터로 도출. 유효하지 않은 재질/경사/수역/충돌을 자동 숨기거나 임의 teleport하지 않는다. terrain 변경 후 종속 배치 오류를 좌표/ID/원인으로 보고. 노트는 런타임 실행 대상이 아님.
- 기존 전투용 Doodad/목표/파괴/폭포 트리거가 쓰는 ID, 기초·충돌·반사 법선·피격체를 보존. CTE1에서 모델 신규 제작이나 장별 이벤트 변경 금지.

## 5. 실제 수정 대상 (초기 조사 기준, checkout에서 실파일과 호출자 확정)
| 대상 | 현행 | 수정/보존 |
|---|---|---|
| topview/authoring/world3d_elevation.py, world3d.py, world3d_collision.py, terrain.py, world3d_profiles.py, world3d_waterfall.py | Major 폴리곤+Minor 및 Shapely bake | CTE 공통 mesh/절벽/수역/구조물 builder, validator; 기존 HTE 컴파일은 구판 유지. |
| topview/tools/compile-map.py, compile-act1.py, bake-campaign.py, build.mjs 및 실제 MAP-3 생성자 | 구판 source/packet pipeline | versioned CTE 원천과 출력 연결; deterministic build/동일 해시, 기존 gzip/manifest 및 revision 규약 유지. |
| topview/src/world3d-coordinates.mjs | tier/atlas rise 및 levelAt | CTE 월드 좌표 직접 조회; legacy toWorld/toLegacy 호출 계약 별도 어댑터. projected y에서 elevation을 중복 적용 금지. |
| world3d-terrain.mjs, world3d-materials.mjs, world3d-surface-art.mjs, world3d-connector-art.mjs, world3d-connector-trim.mjs | baked triangle/material renderer | 동일 CTE triangle support/render, 기존 재질/수광/절벽 모양 유지; 기존 packet 별기 유지. |
| world3d-collision.mjs | swept sphere/triangle, support/solidAt/freeSegments | 동일 삼각형, support ID/ceiling, 실제 법선, 경사 정책. 기존 broadphase/30Hz 최적화 재사용. |
| world3d-combat.mjs, install.mjs, campaign-field.mjs, ground.mjs/engine.mjs 및 실제 이동·AI·UI 소비자 | XYZ + legacy XY/level 경로 혼재 | 실제 호출 그래프 조사, CTE 경사·거리 비용을 단일 함수로 연결. 적·아군·경로 예상·포격·피킹·미니맵 공통. 기존 inverse-ballistics와 실제 발사 일치 보존. |
| world3d-view.mjs, world3d-props.mjs, world3d-actors.mjs, world3d-overlay.mjs, world3d-practice.mjs | 기존 공유 3D world | 동일 위치와 카메라/가이드/접지; 실험 Lab 전장 연결. 신규 에디터나 별도 전투 루프 만들지 않음. |

새 코드 최소 경계: portable JS/mjs CTE 원천 schema/load/save, terrain geometry/검증/변환, shared spatial policy. GUI와 AI/CLI에서 동일 함수를 호출할 수 있게 DOM/Python 프로세스와 분리한다. 기존 Python은 구판 import와 offline 패키징에 활용할 수 있다. 두 언어로 같은 지형 판정을 중복 구현하거나 드래그 때 Python 전체 bake를 요구하지 않는다. CTE1에서는 완전한 편집 Command/History/UI 불필요. 작은 CLI/script로 원천 생성·검증·패킷 출력과 영역 조회를 제공하고 CTE1.5가 재사용한다. 새 패키지/프레임워크/범용 NavMesh 도입은 구체적 필요를 증명하기 전 금지.

## 6. 저장 및 이전 버전 이행
CTE 신설은 기존 HTE/XY 판본 제거 작업이 아니다. 새 map revision 및 명시 schema로 구분; 이전 진행 중 전투는 기존 version/packet으로 이어하기, 신규 입장/재도전은 승인된 장에서만 최신 CTE를 선택. 기존 성장·장비·SP·스토리 플래그·장 완료·컷씬 재개와 비행 중 저장 유지. 개발 Lab/플레이테스트는 기존 프로필을 복제/격리. 기존 원천을 그대로 보관하며 기존 map import는 투영 변환과 support/ID 참조를 보존한다. HTE에서 CTE로 옮길 때 절벽·수역·구조물·목표를 우선 보존하고 flatten/부드럽게 변환 여부는 장 재설계에서 결정한다. exact 자동 이행이 불가능하면 경고·수동 보정 목록; 손실된 정보를 조용히 버리지 않는다.

## 7. Lab 및 완료 판정
운영 1~10장 미변경. 하나의 소규모 CTE 검토 전장(기존 terrain lab/debug 경로 재사용 가능)에서 다음을 실제 렌더·이동·발사한다.
1. 경사 0/10/20/35/45°와 곡선 산길, 완만한 구릉·안부·골, 동일 XY 셀 내 연속 표면. 0→6m 이상 자연 경사로 올라가기, 별도 ramp 없이 이동. 급경사 차단과 이동력/표시/AI 일치, 내리막·경계.
2. 1.05m 및 6/9/12m 명시 절벽, 경계 따라 변하는 낙차, 코너·끝·경사 접점. 부드러운 면과 절벽의 구분, 위/아래 충돌·탄 반사/최초 접촉.
3. 강/연못·폭포·계단·교량 및 양안, 지지면과 발점/소품, 위아래 support 식별. 불법 배치/잘못된 endpoint 검증.
4. 설오 곡사, 담허 반탄파/진목 설치, 휘겸 검술·특수 이동, 소단 공중/소환 대표 사례 및 AI 역탄도. 조준과 실제 발사 최초 피격, MOVE/AIM·카메라 회전/저각 및 저장/재개. 최신 30Hz 유지.
5. JSON→compile→load→save 또는 serialize roundtrip/결정성, CTE 형상/충돌 일치, 구판 HTE 대표 장 진입/이어하기 및 허공터 회귀. 구조적 차단/구판 테스트 실패와 새 결함 구별.
6. 대표 Lab 및 고밀도 한 사례에서만 성능 비교. 기존 가속·30Hz/예측 예산 유지. 실기와 소프트웨어 렌더러 구별. 성능 악화 근거 있으면 원인 분석.
7. 실제 화면 또는 짧은 영상(같은 시점 비교, 경사/절벽/보행/포격), 높이 분포와 테스트 명령/결과, 선택한 물리 상수, source-to-runtime 규격·변경 파일·미검증 범위 보고. 사용자 승인 전 운영판 교체, GUI 구현, CTE2/3 진행 금지.

CTE1 완료는 CTE1.5가 같은 원천을 읽고 지형을 실시간 갱신할 수 있는 계약의 완성이다. CTE1.5의 사용성까지 완료했다고 주장하지 않는다.
