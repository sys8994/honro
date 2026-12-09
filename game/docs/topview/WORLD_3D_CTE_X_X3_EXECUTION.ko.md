# CTE-X X3 — 일반 정적 3D 지형 및 게임 통합 실행계획
- 작성 2026-12-09 KST. 기준 master `3321266f2e2ddcdf8180eaa316f11451e8183356` (원격 master 직접 조회).
- 격리 브랜치 `work/cte-x3-game-integration-20261209`. X1/X2 성공 기록은 유지. X3 전체 Gate가 완료되기 전 master 통합/Pages 금지.
- 기준: [AGENTS](../../../AGENTS.md), [통합 계획](WORLD_3D_CTE_X_PLAN.ko.md), [X2 결과](WORLD_3D_CTE_X_X2_REPORT.ko.md). 사용자 12/09 X3 지시 A–E 및 V01–V07/V09.
- 캠페인 원천 및 패킷 수정/재생성 금지. X4/X5, 임의 중력 및 동적 지형 제외.

## 순서 및 Gate
| 작업 | 구현 방향 | 필수 Gate |
|---|---|---|
| G0 기준 | 최신 원격, 병행 보존, 실제 CTE/HPX/에디터/빌드 기준 테스트와 비용 측정. 기준 실패(HPX attack receipt, Sodan clip) 분리 | 이전 지도 hash/실패 원인 기록 |
| G1 공통 기하 | 기존 CTE triangle emitter와 닫힌 body SDF를 재사용. Height Map 국소 절삭/합집합은 실제 경계 remesh가 기존 외부 삼각형의 분할점과 일치해야 한다. 지원하지 않는 보호/water/bridge/body 교차 명시 거부. 단순 중첩을 성공으로 간주하지 않는다. | 실제 seam edge incidence 2, orientation, T-junction/내부면 없음, solid/free parity, packet renderer/HPX/탄도 공통 XYZ. legacy 미변경 |
| G2 Span | 먼저 공통 collision XY column에서 실제 위쪽 지지면과 천장을 열거. 동일 XY 같은 ID라도 다른 층. A*의 node key에 층을 포함, 이동은 실제 접촉 연속성·35° 및 clearance. 열거 순번은 해당 XY와 collision revision에 한정, 저장용 ID 아님. 이어서 geometry revision, support/footprint/placement/HPX/AI/저장 소비자를 모두 연결. 몸체와 heightmap/다른 body 사이 전이는 물리 seam이 검증된 경우만 허용 | 동일 XY 층별 목표, 실제 상하 연결, 잘못된 상층 void/water/cliff 차단, 수정 후 cache/revision, 저장/재열기 |
| G3 실제 플레이 | 독립 공동/부유섬/혼합 지도와 공통 F5. HPX 고정 중력·충격·도약/착지/추락/사망체, AI, 탄도 preview와 실제 충돌 | 지상 연결, 종유석, 각 층 AI·전투, 실제 점프 가능/불가, 낮은/높은 천장, 저장 |
| G4 카메라 | 기존 world3d-camera-cutaway를 공유, 눈↔현재 actor 실제 시선 corridor, tactical용 후방/거리 제한 재검토, 기존 AIM 유지. 20% 잔여 표시, CPU visual picking과 shader 동일 조건. collision/LOS 불변 | 실제 high ceiling off/low ceiling on, 반투명면 탄도 충돌, 2:1 및 AIM 회귀 |
| G5 저작 | heightmap와 sculpt 공존, 단면/층 선택, X1 profile 방향성 최소 실증, GUI/CLI 공통 preview/commit, Undo/Redo·저장 및 재열기. X2 smooth/workplane/CLI 실제 E2E | 같은 source와 geometry, 노란 실제 영향, 기존 편집/보호 회귀 |
| G6 비용 | X2 180k samples / 96 op / 8 body 한도 그대로. bounded local operation, cache/dirty region, thin-shell 진단 및 geometry 수. 전역 고밀도 grid 금지 | 대표 기존/신규 compile, brush, HPX, route, triangles 비용, thin shell 실패 거부 |
| G7 발행 | 기준 실패와 신규 회귀 분리, 관련 테스트/실제 에디터/게임. runtime-only build, 캠페인 SHA 전후 및 master diff 0, 최신 master 병합/Pages/공개 반영 | 전 G1–G6 PASS 시에만 실행. 사용자 미술/조작감 수락 분리 |

G2의 독립적인 열거/이동 기반을 G1과 별도로 먼저 실증한다. 이 순서 변경은 제한된 실행환경에서 검증 가능한 작은 단위부터 보존하기 위한 것이다. 전체 X3에서 G1은 생략 불가이며, 현재 dry-body만 지원하는 기존 제한을 유지한다. 새로운 지형 엔진, 가짜 floor/연결, 물리 밸런스 변경 없음.
