# CTE-X X3 — 일반 정적 3D 지형 및 게임 통합 (사용자 검수판)
- 2026-12-10 KST. **사용자 요청에 따른 opt-in X3 검수판 master 통합 대상. 기술 대표 Gate PASS / 주관적 사용자 검수와 일반화 한계는 별도.**
- 기준 master `3321266f2e2ddcdf8180eaa316f11451e8183356`, 검증 코드 `fe70760eefd0c5cddacf20dedad4e688bf9f9182`, 검증된 빌드 `f5cf879f87ad8ff8bdce0beeccb07a17e61277b5`. [최종 Gate 48439704264](https://github.com/sys8994/honro/actions/runs/48439704264).
- §1–6의 초기 판정 및 NO MERGE/NO PAGES 문구는 당시 기록이며 최신 판정은 §7이 대체한다. 이전 보존 이력은 수정하지 않는다. 공개 배포 성공은 실제 Pages 실행 결과로 별도 확인한다.
- [실행계획](WORLD_3D_CTE_X_X3_EXECUTION.ko.md), [X2 결과](WORLD_3D_CTE_X_X2_REPORT.ko.md). 로컬 GitHub DNS 차단으로 원격 connector 및 격리 CI 실행을 사용했다.

## 1. 구현 (12월 9일 최초 결과; 12월 10일 갱신은 아래 §6 참조)
### A. 공통 지형 기하
- X2의 tetrahedral surface evaluator를 공통 함수로 추출, 기존 body mesh 순서/XYZ 보존.
- `terrain.volumeSculpt`의 국소 사각형 셀 영역에 기존 CTE 실제 높이맵 삼각형을 conforming prism으로 세분. base field = z - 기존 실제 표면 높이, 명시된 base primitive를 union, brush push/pull로 국소 절삭/쌓기. 동일 field zero surface만 발행; 내부 중복 ground/Body 면 발행 금지.
- 공유 경계 정점과 sub-edge를 기존 영역 바깥 ground 삼각형에도 분할 적용. cap과 perimeter 수정 거부, 내부 edge incidence 2 및 orientation, outer seam incidence 1 및 인접 외부 edge 검사. 기존 CTE packet의 bodyRock 및 collision에 같은 XYZ 발행.
- 단일 dry rock 영역, grid <=1m, vertical step 0.2–0.5m, 180,000 local samples/96 ops/8 bodies 한도 유지. 모든 union body는 명시적으로 포함된 변경 없는 box/ellipsoid primitive여야 함. 보호 영역·void·cliff/split/profile·수계/교량/자동 hydrology·불충분한 샘플링 halo·경계 침범·unsupported smooth 거부. 임의 Body-Body Boolean/여러 혼합 영역/일반 물길 교차는 미구현.

### B. Span 및 배치
- `supportSpans(x,y)`는 실제 triangle column의 upward support, ceilingZ, clearance를 열거. solidAt으로 묻힌 면 제외. 같은 XY/surfaceId도 층별 키가 다름. 키는 column/revision local이며 영속 ID가 아님.
- A* node key에 span을 포함, goal.z 및 35° 경사 기반 근접 지지층 연속성(실험 tolerance 0.025m) 검사. body footprint/clearance는 실제 geometry 사용, 관계없는 heightmap void/cliff 투영 회피. 혼합 영역과 바깥 ground 사이 동일 surfaceId 실제 seam 보행 지원. 배치 foundation과 editor pick이 선택한 층을 유지하도록 ceiling 적용.
- volume draft에는 이전 높이맵-only cache 재사용 안 함. source 재열기 및 revision payload 변화 검수. runtime battle save/restore 및 전체 AI/HPX 소비자 계약·층별 water 판정은 아직 미완료.

### C/D. 기존 HPX 및 공용 카메라
- 새 물리 엔진, 임의 중력, HPX 재밸런싱 없음. 실제 CTE packet + 기존 world combat/HPX body를 이용해 보행·천장 충돌·부유섬 도약/착지를 검수. 실제 빈 공간을 가짜 경로로 잇지 않음.
- 기존 `world3d-camera-cutaway.mjs` CPU/GLSL 공통 corridor와 20% 잔여 표시 사용. opt-in layered map의 tactical 모드에서는 actor 중심과 eye 사이 실제 collision occlusion이 있을 때만 mask를 켜고 기존 rear 및 8.5–10.5m 감쇠 제한 제거. aim 모드 유지. 카메라가 실제 free space에 있으면 위쪽 roof로 올리지 않음. tactical visual picking만 mask를 사용; 실제 physics/LOS/탄도 packet 불변.
- camera 테스트에서 open triangle을 closed body처럼 사용한 잘못된 fixture를 실제 컴파일된 공동으로 교체. 통과한 검사는 Node CPU 및 기존 camera 회귀; 실제 shader/조작감 및 전투 전체 검수와 구별.

### E. 에디터 및 CLI
- 기존 에디터의 지형 팔레트 > CTE-X3 실증 지도 > 다층 공동/부유섬/혼합 지형. 원천 3개는 `topview/editor/terrain-x3-labs.mjs`에 독립 recipe. 기존 F5 entry point로 strict compile 후 실제 게임 시작.
- 3D Sculpt 모드에서 volume의 push/pull을 공통 `previewCteVolumeSculpt` evaluator로 처리; 실제 triangle 차분을 기존 노란 overlay로 전달하고 commit 동일 recipe. 기존 Undo/Redo/history 및 export/reopen 경로 사용. X3 수평 단면은 render clipping과 실제 ray hit filter 공유; 물리/저장 원천 변경 없음. 실제 Chromium 단면 toggle 및 원천 불변, 3개 지도 F5 native battle ready 확인 PASS(§4). 실제 단면 hit 정확도/volume GUI stroke/history 및 export/reopen은 미검증.
- CLI 예 (`OUTPUT`은 새 파일이어야 함):
  - `node topview/tools/cte-x3-labs.mjs lab cave /tmp/cave.hmap.json` (floating, mixed도 가능)
  - `node topview/tools/cte-x3-labs.mjs region INPUT RECIPE OUTPUT` (명시적 volume recipe)
  - `node topview/tools/cte-x3-labs.mjs volume INPUT OP OUTPUT` (공통 preview evaluator, strict compile)
- CLI region으로 만든 원천을 에디터에서 import해 기존 높이맵과 국소 체적 편집을 공존시킬 수 있다. 범용 GUI region 생성, X1 profile 방향성 적용, X2 smooth/작업 평면 실제 GUI E2E, X3 save/export/reopen 실제 GUI E2E는 미완료. 혼합 영역에서 별도 Body 생성은 명시적인 region recipe로 제한.

## 2. 세 지도 및 실측
| 지도 | 실제 collision triangles | volume samples | seam edges | F5 entry compile (ms) | 확인 |
|---|---:|---:|---:|---:|---|
| X2 기존 기준 | 25,320 | — | — | 미측정 | floor 1.019113, roof 6.4, clearance 3.531878m |
| X3 공동 | 18,868 | 29,700 | 56 | 715.81 | 하층 z=0.0525, 상층 z=6.5, ceiling 3.6; 종유석, 지상 개구부 |
| X3 부유섬 | 10,396 | — | — | 682.25 | 같은 XY z=5.294489 / 11.292527, 실제 빈 공간 |
| X3 혼합 | 3,616 | 6,936 | 32 | 227.42 | 굴착 깊이 -2.2783m, union 상단 1.6m, 내부면 없음 |

F5 compile 수치는 GitHub runner에서 실제 loadCteEditorField(strict compile/revision) 호출과 테스트용 재컴파일을 포함한 단회 계측, 실제 브라우저 로딩 시간 아님. 각 지도 규모가 다르므로 직접 비율 비교는 불가.
- 혼합 brush 공통 preview: 131.83ms (Node runner 단회).
- 실제 공동 HPX route: 57.34ms. 47 보행 frame + 45 정착 frame 실행 58.26ms (fixture CPU loop); 최종 (8.959176,8,0.053622)m. 실제 ceiling sweep PASS.
- 실제 부유섬 HPX voluntary jump: z=5.294489 → apex 6.674448 → z=5.295560m. 동일 lower-island에 착지. 빈 gap에 safeHop 없음. 최종 CI에서 실제 jump+impulse 후 빈 공간으로 추락하여 minZ=0.342930m, unsupported=true 확인 PASS. 섬 간 실제 착지 가능 route는 미완료.
- 공동의 지상 연결 개구부와 상하층은 실제 geometry이지만 상층↔하층의 35° 연결 통로/route를 아직 제작·검증하지 않았다.

## 3. 확장성
bounded brush AABB, op당 frame 사전 계산. 기존 scalar field 전체 평가→실제 영향 영역만 op 평가. noise/softness/cap 및 halo 보수적 범위. 전체 domain 초기 field·smooth snapshot·remesh는 여전히 존재.
동일 V8 isolate에서 unmodified X2 evaluator와 직접 A/B, 7개 fixture 실제 XYZ JSON exact equality. 시간 단회 측정, GPU FPS 아님.

| ops | triangles | 기존 ms | 변경 ms |
|---:|---:|---:|---:|
| 0 | 16,256 | 262 | 248 |
| 1 | 20,896 | 335 | 272 |
| 2 | 21,076 | 519 | 290 |
| 3 | 21,076 | 575 | 313 |
| 4 | 21,432 | 708 | 309 |
| 5 | 21,432 | 897 | 293 |
| 32 (소형 반복) | 16,288 | 3,192 | 275 |

32 op 약 11.6배. fingerprint 회귀 추가, Node 동일 mesh fixture 약 140.95ms. 한도 상향·전역 고밀도 voxel 없음. X2 0.35m 이하 얇은 shell 소실 사례와 관련하여 volume의 최소 radius/pitch, depth/halo 검사는 추가했으나 일반 body의 thin-shell 연결성/의도하지 않은 관통 진단은 여전히 필요. 다수 섬·거대 공동의 region/chunk cache와 dirty-region remesh 미실증.

## 4. 실제 검수 이력
| run | 결과와 의미 |
|---|---|
| [48286114704](https://github.com/sys8994/honro/actions/runs/48286114704) | 집중 7/7, 대표 회귀 36/36 PASS; shallow checkout으로 campaign diff만 FAIL, 수정 |
| [48286868140](https://github.com/sys8994/honro/actions/runs/48286868140) | 전체 해당 workflow SUCCESS, 9/9+36/36; runtime-only build, 124개 campaign SHA-256 동일 |
| [48288368708](https://github.com/sys8994/honro/actions/runs/48288368708) | SUCCESS, 13/13+36/36; 세 lab 실제 compile/seam/solid/render 및 보호 검사, runtime-only build/campaign SHA 동일 |
| [48289364206](https://github.com/sys8994/honro/actions/runs/48289364206) | 13/13+52/53; synthetic open roof fixture의 solid 판정 실패. 실제 closed cave fixture로 교체 |
| [48289771837](https://github.com/sys8994/honro/actions/runs/48289771837) | 16/16+57/58; 신규 volume preview/F5 entry/HPX/camera 검사 통과. 기존 editor-playtest.test의 spirit-1 registry 실패 1건. 기준 master에서 재현 확인(아래 최종 run). |
| [48290370108](https://github.com/sys8994/honro/actions/runs/48290370108) | 최종 코드 `0a8d160` 독립 CI SUCCESS. 집중 16/16, 기존 CTE/ballistics/camera 등 54/54, 기존 Lab 검사 양측 3/4(동일 spirit-1 실패). CLI 3개 source 생성/compile, 실제 unsupported fall, runtime-only build 및 124개 campaign SHA 동일, 단일 Chromium session에서 section toggle 원천 불변 및 세 지도 actual native F5 ready 모두 PASS. X3 전체 Gate를 의미하지 않음. |

기존 X1/X2의 HPX attack receipt, Sodan clip assertion은 이미 알려진 baseline 실패이며 관련 기대값을 변경하지 않았다. 이번 세션 재실행 증거는 없음. 별도 spirit-1 실패는 최종 CI에서 정확한 기준 master detached worktree 및 candidate 동일 테스트/오류/exit=1로 재현하여 기존 baseline으로 분리. assertion 변경 없음. Git compare 기준 master 대비 공식 캠페인 `topview/editable/cte`, `topview/data/cte-*.json.gz` 변경 0; X3 코드의 이전 성공 checkpoint runtime-only build에서 124개 byte hash 동일. 최종 코드 runtime-only build 및 124개 SHA 비교 역시 PASS. 실제 browser는 cave/floating/mixed 모두 '실제 전투' ready. 공개 Pages나 사용자 플레이 증거는 아님.

## 5. Gate 및 인계
| Gate | 상태 |
|---|---|
| A 실제 혼합 geometry | 제한된 국소 dry-rock Boolean PASS; 일반 static body-to-body 및 다중 region, 물/교량/보호 결합은 안전 거부 |
| B Span | 열거/경로/placement/실제 seam walk/roundtrip 부분 PASS; 일반 상하 연결, runtime save/load, 전 소비자·cache 검수 미완료 |
| C HPX/전투 | 대표 보행/ceiling/jump/landing 및 실제 impulse 후 unsupported fall PASS; AI 실제 경로, preview-vs-live 포격, 전투 넉백/사망체 접지, 실제 섬 간 이동 미완료 |
| D Cutaway | 공통 mask 구현, 실제 closed cave CPU 검사 및 기존 camera 회귀 PASS; shader/시각 picking/포격시점 실게임 Gate 미완료 |
| E 제작 | 세 lab 및 F5 strict entry, 공통 preview/commit, section 구현; 실제 브라우저 3개 native F5 ready 및 section toggle, CLI lab generation PASS. 실제 GUI stroke/section picking/Undo/Redo/export/reopen, X1 profile 및 smooth/workplane E2E 미완료 |
| 확장성 | bounded op 최적화 PASS; large-map cache, dirty-region remesh, thin-shell 진단, 동일 규모 전체 비용 비교 미완료 |
| 발행 | **NO MERGE / NO PAGES**. 모든 Gate 충족 전 master 변경 금지 |

남은 X3를 완료하기 전에 X4를 시작하지 않는다. X4에 전달할 설계 기반은 실제 CTE triangle mesh를 정본으로 삼는 conforming local Boolean, column-local Span과 실제 support continuity, bounded field evaluation이다. 남은 필수 사항은 범용 seam/층 연결, HPX/AI/save 전체 통합, 보수적 thin-shell 검증, 다수 region/body revision-local cache 및 dirty remesh, 실게임과 editor GUI 실제 Gate이다. column-local ordinal을 저장 ID로 쓰면 안 된다. 지원하지 않는 조합의 명시적 거부는 그대로 유지한다. 사용자 미술 및 조작감 최종 수락은 별도.

master/Pages 미변경. 공식 캠페인 원천 및 패킷 재생성 금지 준수. X4/X5/동적 지형/임의 중력 미착수.

### 최종 검수 보충 (0a8d160)
- [최종 Actions 48290370108](https://github.com/sys8994/honro/actions/runs/48290370108): 전체 해당 workflow SUCCESS. 합계 신규/대표 회귀 70/70 PASS; 기존 editor-playtest 3/4는 별도 기준 비교 PASS(동일 실패 1건). 실제 HPX 낙하·CLI·브라우저 F5 및 build 증거 확보.
- 마지막 F5 entry compile 단회 계측 공동 686.07ms, 부유섬 641.09ms, 혼합 258.63ms. 세 지도 실제 브라우저 native ready와 editor 원천 불변 확인. 전체 스테이지 클리어/반복 스크린샷 없음.
- 이 branch-only workflow 성공과 사용자 지정 X3 전체 Gate 성공은 다르다. §5 미완료가 남아 있으므로 배포하지 않는다.


## 6. 2026-12-10 KST — X3 보완 현재 판정 및 시간순 검수 이력 (PARTIAL, NO MERGE / NO PAGES)

### 현재 판정 (코드 c54f322, CI 48434939751)

아래 표가 §1–5 및 이 절의 과거 체크포인트에 우선한다. 과거 실패/미검증 기록은 시간순 추적용이며 현재 판정으로 해석하지 않는다.

| Gate | 현재 증거 및 판정 |
|---|---|
| 공동 실제 상하층 route, 반환 segment walk, HPX 실제 상하행 | **PASS**. 35° 경사/물성/오차 유지. 양방향 35 waypoints, cost 20.794313/18.918660. HPX 실제 ground Z=6.5/0. 동일 XY 분리층 및 미세 gap 거부 PASS. |
| 탐색 성능 | 상/하행 1,653/1,754ms (최신 16/16 run). 앞선 1,485/1,629ms 집중 run. 초기 연결 성공 27,036ms 대비 90% 이상 단축. 실시간 다중 AI 요청 및 프레임 지연 검증은 미완료. |
| 기존 geometry/Span/HPX | 최신 volume/span 16/16: X2 실제 tunnel, 공동·부유섬·혼합, 복수 region/독립 Body, 공통 preview/commit, 실제 HPX 도약/낙하 및 물길/교량 검사 PASS. 전체 X2/bounded 및 기존 대표 54개 회귀는 최신 코드에서 재실행하지 않음. |
| 자동 수계 공존 | **PASS (Node 공통 compiler)**. 지도 전체 auto/water/bridge 금지 제거, 기존 wet half/flow patch/bridge 보호와 새 auto waterfall XY 보호. dry region 생성 및 기존 수계/교량 collision geometry exact equality, body-only auto/authored 공존 및 실제 물길 교차 거부. 다층 수계 및 grotto/지원하지 않는 connector는 미구현/명시 거부. 실제 브라우저 재검수 미수행. |
| 실제 게임 소비자 | 기존 HPX 알고리즘 자체의 실제 동작과 native F5 entry 증거는 확보. 실제 몬스터 AI 층간 경로와 native 플레이어/AI 입력 도약, 층별 전투 소비자, 포격 preview/live, 넉백/사망체, 전투 저장/복원 XYZ 및 support 재결합은 아직 미검증. Span ordinal을 영속 ID로 쓰지 않는 계약의 소비자 전체 검수 미완료. |
| 추가 조형 기능 | unmodified primitive의 명시적 region union과 기존 보호/경계 incidence는 PASS. sculpted Body Boolean, thin-shell/의도치 않은 관통·지지면 단절 진단, 혼합 volume smooth, 자유 3D 표면의 X1 방향성 profile은 미완료. |
| GUI/CLI | 48340137816의 실제 새 영역·brush preview/commit·Undo/Redo·Height Map 전환·세 lab F5 PASS는 유효한 과거 증거. 실제 단면 picking/작업 평면/cancel/export/import 및 GUI/CLI 동등 recipe의 실제 조작 Gate, 수정된 자동 수계 지도 GUI 및 공개 에디터는 미검증. 기존 에디터에 암반 전환 안내 있음. |
| 전술 카메라 | 기존 CPU/공용 cutaway 구현 및 과거 F5 ready PASS. 실제 공동 렌더링/입력, 고·저 천장, 국소 반투명, 실제 물리/탄도 유지, 전술/AIM 및 picking/LOS 실게임 Gate는 미검증. |
| 발행 | **NO MERGE / NO PAGES.** master `3321266` 유지. 최신 원격 compare ahead 24/behind 0(이 보고서 커밋 전), 공식 campaign 원천·packet 변경 0. 이전 runtime-only build/124개 SHA 동일 및 대표 54/54 증거는 보존하되 최신 코드에 대한 최종 build/회귀/공개 검수를 대체하지 않음. 임시 branch-only CI 유지. |

로컬 직접 clone/ls-remote는 DNS 실패로 실제 소스 수정은 GitHub API의 원자적 fast-forward, 실행은 격리 GitHub Actions로 수행했다. 실제 브라우저를 직접 조작할 수 있는 로컬 실행 환경이 확보되지 않았다. 미완료 Gate가 남아 있는 상태를 최종 발행으로 오인하지 않도록 한다. 공식 캠페인 재생성, 임의 중력, 동적 지형, X4/X5 착수 없음.

### 과거 체크포인트 (시간순 기록)

기존 최초 결과와 검수 이력은 추적용으로 보존한다.
master `3321266f2e2ddcdf8180eaa316f11451e8183356` 유지. 기존 작업 브랜치에서 fast-forward로만 추가 작업. master 대비 공식 캠페인 원천/패킷 변경 0. 기존 branch-only CI는 정식 배포 Gate 미통과이므로 유지한다.

### 확인된 변경 및 증거

| 코드 커밋 | 실제 변경 | 실제 검수 |
|---|---|---|
| [2839123](https://github.com/sys8994/honro/commit/2839123749c48cc542409f4bdd2f9d7bd954c4c1) | 복수 국소 체적 recipe, 명시적 primitive union과 분리 독립 Body, 국소 보호 영역, GUI 암반 region 선택, 공통 CLI/GUI recipe | [48337964909](https://github.com/sys8994/honro/actions/runs/48337964909) SUCCESS. 18/18 집중 + 54/54 대표 회귀, runtime-only build, 캠페인 SHA, 3개 실제 browser native F5 |
| [fbedf1b](https://github.com/sys8994/honro/commit/fbedf1baae953dd97d5af6787a90540e5426a4c9) | cross-source 실제 지지면 구간 연속성, 목표 Z 검증, HPX safeHop/safeDrop 목표 층 검증, 기존 부유섬 lab의 수신 섬을 실제 gap 너머 배치 및 기존 HPX 도약 검사 | [48338852395](https://github.com/sys8994/honro/actions/runs/48338852395) SUCCESS. 19/19 집중 + 54/54 대표 회귀 = 73/73. 기존 spirit-1 3/4 base/candidate 동일; build 및 캠페인 보호 PASS. 3개 실제 F5 ready PASS |
| [d75d2db](https://github.com/sys8994/honro/commit/d75d2dbe916f674daab4c181782ac2348a9beb7b) | 기존 공동 lab의 30° sloped cut 2개로 실제 통로 후보, 혼합 lab 유래 외부 수계/교량 검사 | [48339840930](https://github.com/sys8994/honro/actions/runs/48339840930): 집중 20/21 (공동 경사 통로 A* FAIL), 기존 대표 54/54 PASS, 외부 authored water/bridge 실증 PASS, runtime-only build/캠페인 보호 PASS. 이후 후속 run과 겹쳐 workflow cancelled |
| [608515e](https://github.com/sys8994/honro/commit/608515eae7b91319ebf5586bcba88b31856388da) | 실제 GUI 일반 dry map import, 영역 선택 클릭, push preview/commit, undo/redo, Height Map 전환 브라우저 검사 추가 | [48340137816](https://github.com/sys8994/honro/actions/runs/48340137816) FAIL (집중 20/21, 대표 회귀 54/54). 실제 GUI 영역 생성·brush preview/commit·Undo/Redo·Height Map 전환 및 세 지도 native F5 PASS. runtime-only build/캠페인 보호 PASS. |

마지막 전체 해당 격리 workflow 성공 코드: **fbedf1b**. 그 이후 후보는 공동 실제 경사 통로 route 실패로 전체 기술 Gate 미통과 상태. 해당 커밋은 작업 브랜치의 이력으로 보존하며 정식 배포에는 사용하지 않는다.

### fbedf1b 실측 (runner 단회, F5 entry compile이지 GPU FPS나 페이지 로딩 시간 아님)
| 항목 | 결과 |
|---|---:|
| 기존 규모 공동 compile | 538.419 ms |
| 부유섬 compile (수신 섬 형상 변경) | 434.179 ms |
| 기존 규모 혼합 compile | 169.285 ms |
| 혼합 공통 brush preview | 59.778 ms |
| 기존 규모 공동 route | 40.370 ms |
| 공동 47 이동 frame + 45 정착 frame HPX loop | 37.572 ms |

다른 실행 환경의 단회 수치 비교이므로 성능 향상을 확정하지 않는다. 실제 동일 섬 점프 후 착지와 별도로 **safeHop receipt를 사용한 lower-island → next-island 실제 HPX jump/advance**가 통과했다. 최종 위치 (6, 10.89997005, 5.40108272)m; ground.surfaceId = next-island. 실제 빈 gap의 safeHop 거부 및 impulse 후 fall minZ=0.34293034m도 유지. 가짜 위치 보정·HPX 재밸런싱 없음.

### 남은 필수 Gate / 설계 결정
- 공통 기하: 복수 region은 한 셀 이상의 untouched 분리, 독립 Body는 실제 AABB로 보수적 비중첩 및 보호 지형 교차 거부. 명시적 결합은 아직 unmodified box/ellipsoid 중심이다. 임의 sculpted Body-Body Boolean, auto hydrology/grotto/unsupported connector, body-only 지도 수계·교량 공존 및 얇은 shell 진단 미완료. X1 profile이 별도 영역에 있는 경우 회귀 통과; 자유 3D 표면의 방향성 profile 적용 미구현. 외부 authored water/bridge 신규 검사 PASS(실제 dry deck 보행, 물 깊이 및 하층 차단, 기존 volume 굴착과 roundtrip).
- 항법/HPX: 서로 다른 source 지지면 사이 실제 continuity 및 목표 층, 섬 간 도약이 부분 검증됨. 공동 경사 통로 후보에서 실제 geometry/compile는 통과했으나 하층 (8,8)→상층 (21.5,5.8)의 A* route는 points=[] / cost=Infinity, 최신 CI 7349.21ms (이전 run 6764.96ms). 원인은 통로 자체의 국소 지지면/경사/clearance 또는 연결 탐색 계약으로 좁혀지나 아직 분리 진단되지 않았다. 해당 assertion을 완화하지 않는다. 실제 캐릭터/몬스터 AI 상하 이동, 전 소비자 occupancy/hit/placement, 예상 탄도 vs live, 사망체 접지, runtime battle save/load의 XYZ 및 층 유지 미완료. column-local ordinal을 영속 저장 ID로 사용하지 않는다.
- GUI: 일반 dry map에서 region 반경을 셀에 맞추고 보호 path/void는 거부, 선택 범위 grass/dirt를 rock으로 전환. step .35m 및 내부 layers 기본값을 자동 생성. 명시적 through toggle 유지. 기본 auto-hydrology 지도는 현행 제한 때문에 즉시 region 생성 불가(자동 수계를 임의로 끄지 않음). 48340137816 실제 브라우저 새 영역/brush/history 및 Height Map 조작 PASS. 실제 단면 picking/작업 평면/cancel/save-reopen은 미검증. 혼합 volume smooth 미구현.
- Cutaway: 기존 CPU/공용 구현과 F5 ready는 통과. 실제 플레이 고/저 천장, 국소 shader/picking, 포격·LOS/탄도 충돌 및 tactical/aim non-regression의 시각 검수는 미완료.
- 성능: bounded operation과 deterministic evaluator 보존. region/body cache, dirty remesh 및 giant cave/many-island 측정은 향후 범위. X4 인계 후보는 실제 Gate 완료 후 확정하며 X4에는 착수하지 않는다.
- baseline: spirit-1 editor-playtest 실패는 정확한 base/candidate 동일 실패로 분리. HPX attack receipt/Sodan clip은 기존 이력의 baseline이며 이번 추가 작업에서 재실행하지 않음.
- 환경: 로컬 git 접근 DNS 실패; GitHub connector와 isolated CI 사용. 공개 Pages 및 공개 에디터 실제 검수는 미수행.
- **전체 X3 기술 Gate 미통과. master/Pages 미변경.** 실패한 실제 상하층 route의 지지면/경사/clearance 및 탐색 원인을 분리하여 수정하고, 위 잔여 통합 및 GUI 검수 후에만 master 통합, runtime-only build, Pages 발행, 공개 editor F5 및 branch-only CI 제거를 수행한다.

### 2026-12-10 — X3 마감 작업의 현재 진단 체크포인트

- 원격 시작 HEAD `a8a63d506ea559cb2c1f41eb4ed809482a040335`, master `3321266`, ahead 16 / behind 0 확인. 위 48340137816 원본 로그의 결과로 §6을 교정했다. 이미 통과한 GUI 기능은 재구현하지 않는다.
- `56224c8`에서 임시 격리 workflow를 실패한 공동 검사 하나와 실제 메시/지지층/footprint/clearance/HPX 접촉 비교 계측으로 제한했다. 결과는 아직 확인 전이며 코드 결함 수정이나 발행 성공을 의미하지 않는다. 이후 집중 검사 완료 후 기존 전체 gate workflow를 복원하고 정식 발행 전에 제거해야 한다.
- 정적 코드에서 `standIssue`의 `f.max.z <= p.z + .12`가 정상 경사 지지 삼각형을 장애물 sweep에 포함할 수 있고, `layeredContinuation`이 동일 source ID면 연속성 검사를 생략함을 확인했다. 실제 geometry/직접 walk/HPX 진단 이전에는 원인 확정 및 허용 오차 변경 금지.
- 이번 환경의 직접 git clone/ls-remote는 DNS 오류로 불가하여 기존 GitHub connector/격리 CI 경로를 사용한다. **전체 Gate 미통과 / NO MERGE / NO PAGES.**

- [집중 진단 48430610565](https://github.com/sys8994/honro/actions/runs/48430610565): 최초 직접 보행 실패 (8,6.6681,0.0525). (8,6.25) 실제 지지 Z 1.5388m/39.08°/clearance 1.6332m, 통로 중심 (9.5,5.8) 66.15°, (10.5,5.8) 41.04°, (13.5,5.8) 42.68°. 명목 30°와 다른 실제 메시 및 연결부 결함 확인. route 5032.21ms, 921 edge attempts, 외부 support/supportSpans 각 303193, faces 23130, solidAt/sweep 각 22208. maxVisited 도달 표시 없음. A* 한도 변경하지 않는다.
- 보완 후보: 국소 prism field의 CSG signed-distance halo 보존, 공동 평탄 진입 alcove 및 26.565° 경사 recipe, HPX sole/rounded-contact 구분에 맞춘 standIssue, 동일 source ID 대신 동일 물리 triangle만 continuity shortcut. X2 bounded evaluator는 수정하지 않는다. 양방향 walk assertion 강화. **후속 집중 CI 미확정**; 합격 전 기존 전체 Gate 및 master/Pages 발행 금지.

### 2026-12-10 집중 검증 2차
- `48431416014`: FAIL. 실제 중앙 통로 경사는 다수 26–28°로 개선되었으나 입구 `(6.5,6.0409,-0.0056)` 이후 측면 충돌/상부 지지면만 존재, `(7.5,5.8)` 56.96°, `(8.75,5.8)` 37.22° 및 정상 경사 중 footprint 일부 실패. route 10,286ms, edge attempts 961, supportSpans 809,578, faces 214,829, solidAt/sweep 각 19,143. 첫 보완을 완료로 판정하지 않는다.
- 다음 후보는 기존 공동 내 수평 접근로를 경사 중심선과 직접 중첩시키고, 두 경사 cut을 동일한 평면의 hard Boolean으로 유지하며, 샘플 격자 정확한 zero 교차를 피하도록 절삭 평면의 위치를 2.5cm 조정한다. 이 변경은 실증 지도 recipe에만 적용한다. footprint 실패의 실제 ring support도 계측한다. A* 변경 및 허용 오차 확대 없음. 아직 미검증.

### 2026-12-10 집중 검증 3차
- `48432262935` / `9c0e5c0`: PASS, 기존 공동 상행·하행 route 및 모든 반환 segment의 `walk` 검증 성공. 실제 우회선 y=5.25, 시작 `(8,8,0)`, 도착 `(21.5,5.8,6.5)`, 상행 35 waypoints, cost 20.7943. 상행 원본 27,036ms / 계측 27,573ms, edge attempts 1889, supportSpans 1,554,876, faces 406,847, solidAt/sweep 각 36,976. 중앙선 일부에는 실제 35° 초과 또는 지지 단절이 남으므로 우회하며 제한을 완화하지 않았다.
- 성능 Gate는 FAIL. 실제 상하행 HPX 미검증. 다음 변경은 중복 terrain column winding 계산 제거, 정확 XY 기반 bounded span cache, 도달 가능한 Z 범위 외 삼각형 query pruning, 정적 route의 stand 결과 제한적 재사용 및 불가능 endpoint 사전 거부다. 동일 지형·물성·기존 판정 오차 유지. HPX 실제 양방향 `orderMotion`/`advance`를 원래 route 검증에 추가했다. 이후 결과 미검증, **NO MERGE / NO PAGES**.

### 2026-12-10 집중 검증 4차
- `63977a7` / [48433229034](https://github.com/sys8994/honro/actions/runs/48433229034): 집중 4/4 PASS. 동일 XY 분리층, 실제 seam/미세 gap, 양방향 route 및 walk, 실제 HPX 상·하행 성공. HPX 상행 762 frame `(21.54536,5.79045,6.50108)` ground Z=6.5; 하행 759 frame `(8.03270,8.03264,0.00101)` ground Z=0. 위치나 속도를 재설정하지 않고 정상 턴 이동 예산만 복구했다. 상행 9,244.86ms, 하행 15,658.61ms로 성능 Gate 미달.
- 다음 성능 후보: A*에서 불완전 edge의 15회 부분 보행 이분 탐색을 하지 않고 기존 complete 판정만 수행, 동일 정적 endpoint 검증 재사용, 기존 collision column pitch를 닫힌 지형에서만 0.5m로 세분화. 실제 `walk`의 부분 이동은 유지. 방문 노드 및 외부 query 계측 추가. 이전 결과와 혼동하지 말 것; 다음 집중 CI 미검증.

### 2026-12-10 집중 검증 5차
- `7bfeb9f` / [48433767323](https://github.com/sys8994/honro/actions/runs/48433767323): 집중 4/4 PASS, 동일 상하행 비용/35 waypoints 및 실제 HPX 상·하행 결과 유지. 상행 4,203.53ms (visited 396, edges 3161, endpoint rejected 400; supportSpans 564,946, faces 193,240, solidAt/sweep 각 17,573), 하행 7,698.04ms (visited 515, edges 4113, endpoint rejected 393; supportSpans 1,047,015, faces 288,958, solidAt/sweep 각 28,077). maxVisited 미도달. 성능 Gate 아직 미달.
- 후속 성능 후보: 실제 동일 XYZ edge를 공유하며 normal이 같은 동일 source의 삼각형 내부 edge만 탐색/보행 cut에서 제외한다. 모든 외곽 및 경사 변화/분리층 경계는 유지. A*에서는 비용 하한 `cost+XY distance`로 이미 모든 도착 span의 더 싼 경로가 있는 edge만 검사 생략한다. 이동 물성·경사·footprint·판정 오차·최대 방문 제한 변경 없음. 다음 CI 미검증.

### 2026-12-10 집중 검증 6차 및 수계 보완
- [704b929](https://github.com/sys8994/honro/commit/704b929442745b3ea60f5d7d71ae5f7fb56444c8) / [48434239062](https://github.com/sys8994/honro/actions/runs/48434239062): 집중 4/4 PASS. 상행 1,485.18ms, visited 396, edge 3161, reject 400, dominated 2143, supportSpans 134,547 / faces 64,488 / solidAt·sweep 각각 6,127. 하행 1,629.14ms, visited 515, edge 4113, reject 393, dominated 2988, supportSpans 150,096 / faces 66,367 / solidAt·sweep 각각 7,152. 기존 route 비용/35 waypoints 및 실제 HPX 위치·ground 동일. maxVisited 미도달. 동일 실제 XYZ edge 및 normal인 동일 source의 내부 tessellation cut만 제외하고, 실제 가능한 모든 도착 span에 대해 기존 최적 비용이 이미 더 작은 edge만 생략한다. 실제 경계/물성/35°/허용 오차 변경 없음.
- [c54f322](https://github.com/sys8994/honro/commit/c54f32294d82437482b18fe9f5f57fc0c8d2c3f6) / [48434939751](https://github.com/sys8994/honro/actions/runs/48434939751): 최신 X3 volume + span 16/16 PASS. 공동 상행 1,652.91ms / 하행 1,754.15ms, 동일 route 비용/HPX 상행 762 frame 및 하행 759 frame, 기존 부유섬 실제 도약·낙하, 복수 region/독립 Body, X2 tunnel 실제 support 및 roundtrip, 외부 authored water/bridge 모두 PASS. 신규 자동 수계 dry region 선택 및 body-only auto/authored 공존, 기존 물길·교량 collision geometry 동일, 교차 영역 거부 PASS. auto waterfall curtain XY 보호는 보수적이며 다층 수계는 구현하지 않았다. 실제 자동 낙수 특화 GUI 및 native 브라우저 조작은 아직 미검증. 이 검사는 전체 X3 기술 Gate 또는 최신 runtime-only build 및 54개 대표 회귀 전체를 의미하지 않는다.

## 7. 2026-12-10 — X3 사용자 검수판 마감

사용자는 잔여 기술 결함을 가능한 범위에서 보완하고 master에 공개하여 직접 테스트할 수 있도록 요청했다. 전면 완성/모든 조합 통과를 의미하지 않는다. X4 미착수.

- `a1b5421`: 기존 2D 호환 어댑터가 목표 z/도착 지지층을 유실하는 문제를 수정. 다층 AI는 실제 목표 지지면을 찾아 공용 A* 및 HPX motor를 이용한다. 층별 배치 겹침, 명시적 Z 배치, 저장 접지 재결합 수정. 공동 lab에 상층 적 추가.
- `7a29673`: mixed-volume Smooth는 prism 샘플 부호를 유지해 topology를 보존한다. 기존 sculpted body의 piecewise-linear SDF를 region field에 합성하고 안전 halo/경계 검사를 유지. 기존 방향성 암반 field 공유 및 XYZ 적용, GUI의 영역 암반 결 적용/해제. `48438763832` 19/19 PASS.
- `fe70760`: 실제 core/engine AI·저장·배치·근접/포격 검사, 취소 및 파일 export/import 실제 브라우저 검사, 공식 발행 전 검증.
- 최종 [48439704264](https://github.com/sys8994/honro/actions/runs/48439704264) SUCCESS: native 3/3 + X3/기존 대표 회귀 79/79 = **82/82 PASS**. native AI 실제 상층 z=6.2270m (5 waypoint, 탐색 1772.80ms); 실제 save validator와 엔진 재구성에서 동일 XY 두 층 유지, 배치 및 근접 격리. 포격 예상·실제 접촉 XYZ (10.426354,8.167232,3.549425)m, 차이 0m, 상층 적 피해 없음. 공동 HPX 상하행 및 섬 간 실제 도약 유지. cave/floating/mixed 세 F5 실제 전투 ready, GUI region, preview/commit, Undo/Redo, 취소, export/import, Height Map 전환 PASS.
- runtime-only build 성공; 공식 캠페인 원천/packet 124개 SHA-256 빌드 전후 동일 및 기준 master 대비 변경 0. 직전 성공 발행 그래프 등록 및 보호 계약 적용. 생성물은 검증된 `f5cf879f87ad8ff8bdce0beeccb07a17e61277b5`로 보존. 임시 branch CI는 통합 시 제거한다.
- **직접 사용자 검수:** [맵에디터](https://sys8994.github.io/honro/topview/editor/) → 지형 → CTE-X3 실증 지도 → 다층 공동 / 부유섬 / 혼합 지형 → F5. 공동에서 시야/천장 cutaway 및 전술/조준 조작감과 적 추적, 부유섬에서 점프/낙하, 혼합에서 3D Sculpt·수평 단면·Smooth·암반 결·저장/재열기 검수 권장. 새 지도에서 dry region을 선택해 생성 가능(암반 전환). 공식 캠페인에는 X3 지형을 자동 적용하지 않는다.
- 남은 한계: 복잡한 임의 Body-Body 교차 및 protected/wet region은 안전 거부, 다층 수계 미지원, 표본 해상도 미만 얇은 형상 보존은 보장하지 않음. 샘플 부호 보존은 일반 thin-shell 해석이나 self-intersection 전면 보증이 아니다. 거대 지형/다수 섬 성능, 다양한 사망체 및 실제 사용자 키 입력, smooth/profile GUI 및 정밀 picking·카메라 shader의 주관적 실기 수락 미검증. 기존 spirit-1, HPX attack receipt, Sodan clip baseline은 이번 대표 Gate에 포함하지 않음. 과거 실패 이력을 PASS로 변경하지 않는다. X4/X5/캠페인 재생성/물성 재밸런싱 없음.
