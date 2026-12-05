# HONRO — CTE (Continuous Terrain Elevation) 총괄 기획 및 수정 계획

> **2026-12-05 최신 지형/물리 품질 결정:** [CTE-Q](WORLD_3D_CTE_Q_PLAN.ko.md)는 기존 CTE 저작 grid(약 1m)를 유지하고 일반 지표의 연결 법선·곡률 보간·동일 렌더/물리 표면을 개선하는 최신 실행 정본이다. [HPX](WORLD_3D_HPX_PLAN.ko.md)와 [Parameter v1](WORLD_3D_HPX_PARAMETERS_V1.ko.md)이 후속 통합 운동·전투 물리 계약이며 기존 실제 보행/넉백의 상충 규칙보다 우선한다. MAP-DRAFT의 recipe/저작 구조, 수계, 명시 절벽, 정식 지도와 병행 성과를 보존한다. 기존 아래 단계별 상태는 당시 이력으로 읽는다.

> **상시 완료 기준 · 2026-12-03.** 명시적인 실험판 유지 또는 배포 보류 지시가 없는 경우, 기능·미술·관련 회귀 검수 후 정식 원천 반영, master 병합, Pages 배포와 공개 주소 확인까지 수행한다. 과거 단계의 재승인·배포 보류는 해당 시점의 기록이다. 필수 검수 실패나 저장 손상 위험을 해결한 뒤 공개한다. [상시 운영 원칙](../../../AGENTS.md#혼로-상시-완료-기준)

> **2026-12-03 신규 저작 결정:** [MAP-DRAFT 초안 생성 시스템](WORLD_3D_MAP_DRAFT_PLAN.ko.md)과 [AI 맵 제작 SOP](WORLD_3D_MAP_DRAFT_SOP.ko.md)를 신규 CTE 장의 지형 생성·편집 정본으로 삼는다. 기존 CTE1~1.9 및 PERF-VEG Step 2 구현을 계승. MAP-DRAFT 1 인프라 → MAP-DRAFT 2=CTE2 파일럿 → 사용자 검수 → CTE3 전 장 재제작. AI는 개별 고도 배열을 직접 작성하지 않고 기획 recipe→공통 생성→국소 수정→실제 플레이 검수를 수행한다. MAP-DRAFT 1 기술 결과 검토 후 이번 착수는 MAP-DRAFT 2=CTE2 01~02와 필요한 국소 보완만. [실행 계약 §11](WORLD_3D_MAP_DRAFT_PLAN.ko.md#11-map-draft-1-검토-및-map-draft-2cte2-착수-계약-2026-12-03).


> **별도 PERF-VEG 후속 기획 (2026-12-03):** [환경 렌더링 및 Parametric Asset](WORLD_3D_PERF_VEG_PLAN.ko.md)은 CTE1.9 최종판을 계승하는 별도 미술/성능 인프라 작업이다. 대량 자연물 배치 전 증분 편집/공간 인스턴싱·LOD와 자동 랜덤/경사 적응을 검수한다. CTE2/3 장 재제작과는 별도 착수 승인.


2026-12-02 KST 작성 당시 설계 및 착수 기록. 조사 기준 master dfa6dfc897418301d2b166e9e3ff71a2df89c63d. 최신 사용자 승인 착수 대상은 MAP-DRAFT 2=CTE2이며 MAP-DRAFT 1 검토 브랜치의 결과를 계승한다. CTE1.9 및 PERF-VEG Step 2는 검토 브랜치에 구현되어 있으며 신규 생성기에서 계승한다. CTE1.8은 검토 브랜치에 구현되어 있으며 CTE1.9에서 이를 계승한다. CTE1~1.7 및 후속 편집기 개선은 master에 반영되어 있다. CTE2는 독립 검토판에서 01/02만 착수하며 운영 캠페인 교체와 CTE3은 별도 승인한다.

## 1. 배경과 목표
혼로는 이동과 위치 선점, 포물선 포격과 지형 반사, 동행 간 협력을 핵심으로 하는 한국형 다크 판타지 턴제 RPG다. CTE 전환 전 HTE는 Major 층 L과 층 내부 h를 합산(H=1.5L+h)한다. 실제 1.6m 샘플, 0.05m 양자화, ±0.25m Minor, 인접 차이 0.15m 제한, 수변/기초/접점 보호 때문에 층 내부가 대부분 평탄하고 층간 이동은 연결 Doodad에 의존한다. 이전 분석에서 141/175개의 Minor 저작 객체가 flat(80.6%)이고, 실제 표면의 편차는 대략 2.5~4.7cm, 저경사 비중이 높았다고 보고했다. 객체 비중과 면적 비중은 다르며, 최신 패킷에서 재측정하여 정의·대상·분모를 기록한다. 이 문서의 수치는 과거 분석 인계값이지 이번 커밋에서 재실측한 값이 아니다.

**CTE가 공식 명칭이다. HTE2나 단순 Minor 진폭 확대가 아니다.** 일반 지표는 절대 고도 H(x,y)와 연속 삼각면으로 표현하고, 의도된 절벽만 명시적 불연속이다. 높이 프리셋은 편집 편의용이다. 자연 경사로 층간 이동을 대신하고, 경사·지지면·실제 높이차가 이동, 사선, 곡사, 차폐, 반사, 배치에 영향을 준다. 지도 외곽/카메라 경계는 구분한다. Major/Meso/Micro는 디자인 스케일로만 쓸 수 있으며 물리적 층이나 독립 Minor 필드를 만들지 않는다. 지형은 한국 산세, 능선·안부·골짜기·구불구불한 산길·가파른 암벽·다방향 수계의 의미 있는 구조를 먼저 그린다. 큰 산세를 랜덤 노이즈로 대체하거나 모든 지역을 균일한 경사로 만드는 것을 금지한다. 건물, 휴식처, 전투 거점 등 의도된 평지는 유지한다.

## 2. 마일스톤 및 의존성
| 단계 | 정본 | 범위 / 종료 기준 |
|---|---|---|
| CTE1 | [공통 기술 및 수정 계획](WORLD_3D_CTE1_INFRA_PLAN.ko.md) | 절대고도·명시 절벽·수역/연결·동일 물리/렌더·경사 이동·원천/패킷·호환 계약. 전용 Lab 실제 전투로 검증. 운영 1~10장 미교체. |
| CTE1.5 | [혼로 맵에디터](WORLD_3D_CTE15_EDITOR_PLAN.ko.md) | 스타1 조작 문법, 워크3식 핵심 높이 브러시, 실시간 렌더, 유효 배치, 파일 교환/Location Note, 실제 테스트. 사람이 직접 지형을 제작할 수 있어야 함. |
| CTE1.6 | [맵에디터·수계 제작 고도화](WORLD_3D_CTE16_PLAN.ko.md) | Tileset/초기값/resize, 랜덤 지형, Terrain-first Flood Fill, 수심 보행 및 폭포 연결. CTE1.5 개선 후 파일럿 착수. |
| CTE1.7 | [지형 자동화·영역·UIUX 개편](WORLD_3D_CTE17_PLAN.ko.md) | Play Bounds, 8종 프리셋, Context Fill/Extend/Naturalize, Stamp/Auto Surface, Sketch/Path Grading 및 UIUX 개편(P0~P2 전부). |
| CTE1.8 | [Auto Hydrology 자동 수계](WORLD_3D_CTE18_PLAN.ko.md) | 실제 유출 폭, 상·하류 자동 연결/물받이 생성, 연속 사면과 명시 절벽의 계류·급류·폭포, 경사·폭·수심·유속 기반 물 표현. |
| CTE1.9 | [Terrain & Water Polish](WORLD_3D_CTE19_PLAN.ko.md) | 물길 경계/shore·유속/흐름/낙수 VFX, 교량·계단·경사로 연속 방향, 8방향 재질 경계, 편집 성능(P0/P1 전부). |
| MAP-DRAFT 1 | [초안 생성 시스템](WORLD_3D_MAP_DRAFT_PLAN.ko.md) / [AI 제작 SOP](WORLD_3D_MAP_DRAFT_SOP.ko.md) | 전체·지역별 자연 지형/가이드/수계·경로·재질·자연물, 제약/보호·공통 GUI/CLI·기술 표본. CTE1.9 및 PERF-VEG Step 2 계승. |
| CTE2 / MAP-DRAFT 2 | [1막 전환 및 장별 수정 계획](WORLD_3D_CTE2_3_MAP_PLAN.ko.md) §3~4 | 01 연목·02 강 건너 상여길만 본격 재설계. 사람/AI 공동 저작 및 실제 플레이·품질 검수. |
| CTE3 | 같은 문서 §5~7 | 03~10장 순차 재제작, 공유 지도/이벤트/저장/전투 회귀 검수, 제작 SOP 확립. |

CTE1.5는 CTE1 데이터/물리 계약을 확정한 후 시작한다. CTE1에서는 최소한의 headless 생성/검사 및 실험 전장만 제작한다. CTE1.5에서 모든 맵을 재제작하지 않는다. CTE1.6은 CTE1.5의 실제 편집기 위에서 진행하고, CTE1.7은 CTE1.6 위에서 P0~P2와 UIUX를 한 세션에서 구현한다. CTE1.8은 CTE1.7과 최신 편집기 개선 위에서 자동 수계를 구현한다. CTE1.9는 CTE1.8 구현 위에서 그래픽·조형·성능을 집중 보완한다. CTE2(MAP-DRAFT 2)는 CTE1.9/PERF-VEG 자연물 인프라 및 MAP-DRAFT 1 완료·사용자 검수 후, CTE3는 파일럿 검수 및 사용자 피드백 이후 시작한다. 이번 문서 작성은 구현 또는 배포가 아니다.

## 3. 현재 소스와 최신 기준

정식 01~10은 `topview/editable/cte/act1-*/`의 HMAP과 캠페인으로 구축된다. 캠페인에서 읽는 패킷과 저장 판본은 [운영 인계](WORLD_3D_ACT1_CTE_RELEASE.ko.md), 현행 편집 절차는 [MAP-DRAFT SOP](WORLD_3D_MAP_DRAFT_SOP.ko.md), 01 사건 좌표는 [V4 편집 인계](WORLD_3D_ACT1_TAVERN_DEPARTURE_V4_REPORT.ko.md)를 따른다. 아래 Tiled·HTE 수치와 경로는 원천 이행과 재현 기록이다.
- 기존 Tiled 프로젝트: topview/editable/honro.tiled-project, terrain/*.tmj 및 extensions/honro-terrain.js. 2~10장 초기 원천에는 editable/act1/fields.py 및 tools/compile-act1.py도 있다. 실제 운영 MAP-3 원천/패킷 경로 및 생성자 선택은 최신 checkout에서 확인한다.
- 기존 Python bake: topview/authoring/{compile,terrain,world3d,world3d_elevation,world3d_collision,world3d_profiles,world3d_waterfall}.py. world3d_elevation.py의 CELL=1.6, UNIT=.05, STEP=3, 층별 Minor 제약을 CTE에 이식하지 않는다.
- Runtime: topview/src/world3d-{coordinates,terrain,collision,combat,view,props,materials}.mjs, install.mjs, campaign-field.mjs. Three.js 경계만 Y-up, 물리 XY/Z(m). legacy projected XY는 어댑터에서 한 번만 변환.
- [현재 상태](WORLD_3D_STATUS.ko.md), [TRAJ-1](WORLD_3D_TRAJ1_RESULTS.ko.md): 운영판은 XYZ 30Hz를 채택했다. 60/120Hz 재도입 금지. AI-1 역탄도, MOVE/AIM 분리, 최신 기예/VFX/카메라/HUD/컷씬·허공터를 보존한다.
- [M3.3 역사 계약](WORLD_3D_POST_M3_PLAN.ko.md#6-m33--hybrid-terrain-elevation-후속-별도-작업), [맵 철학](WORLD_3D_MAP_DESIGN.ko.md), [제작 SOP](WORLD_3D_PRODUCTION_SOP.ko.md), [탑뷰 SOP](PRODUCTION_SOP.md), [스테이지 제작](../STAGE_PRODUCTION_SOP.md), [컷씬](WORLD_3D_CUTSCENE_SOP.ko.md), [에셋 카탈로그](ACT1_3D_ASSET_CATALOG.ko.md), [교전 배치](../ENCOUNTER_PLACEMENT.md), [교전 수락](../ENCOUNTER_ACCEPTANCE.md), [취향서](../taste/HONRO_TASTE_BIBLE.md), [서사 가이드](../story/HONRO_NARRATIVE_VOICE_GUIDE_v2.0.md).
- 2막 CAVE-1/ART-A2/MAP-A2 및 별도 미술·기예 작업은 중단하거나 덮어쓰지 않는다. CTE1은 일반 복층/동굴 천장/오버행/심연 낙사 정책을 구현하지 않는다. [2막 인프라 계획](WORLD_3D_ACT2_INFRA_PLAN.ko.md)의 구판 HTE 저작 전제는 CTE 채택 시 별도 이행 조정 대상이다. CTE1~3 범위에 2막 전면 재설계를 추가하지 않는다.

## 4. 사람과 AI
사용자는 스타1 맵디자이너로 익숙한 인터페이스를 통해 공간 골격·전투 위치를 직접 디자인하고 AI 결과도 수정한다. AI는 같은 JSON 원본과 검증/컴파일러를 사용한다. AI는 기존 런타임과 SOP를 이용해 이벤트·대사·컷씬·퀘스트와 세부 미술을 구현한다. GUI에 트리거 편집기, 컷씬 타임라인, 자체 LLM, 복잡한 리뷰 시스템을 만들지 않는다. Location Note에 자연어 지시를 남기고 후속 AI가 읽어 구현한다. 저장된 노트 원문은 보존한다.

## 5. 작업 운영
최신 origin/master 및 병행 작업의 파일 소유권 확인 후 CTE 전용 브랜치/worktree를 사용한다. 이번 사용자 지시는 CTE 구현을 Codex에 명시 위임한다(AGENTS의 과거 일괄 금지보다 이 작업에 한해 우선). 승인된 사용자 지시 없이 다른 단계·새 막을 시작하지 않는다. 코드 변경은 필요한 관련 테스트와 실제 브라우저/플레이 사례로 검증한다. 문서만 변경하면 빌드/게임 테스트 불필요. 기존 운영판과 구판 저장, 캠페인 성장/장비/완료/사건/진행 중 물리 판본을 유지한다. generated 파일 수동 수정 금지. 작업 보고에 실제 파일/명령/결과/미검증/다음 단계 인계 및 원격 SHA를 남긴다. 검수 이후 master 통합과 배포, 실제 운영 적용 상태를 각각 확인한다.
