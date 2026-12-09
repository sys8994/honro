# CTE-X X1 구현 및 기술 검수 결과 — 마감 완료

**최종 판정 (2026-12-09): X1 기술 Gate 통과, master 통합, GitHub Pages 배포 및 실제 공개 에디터 조작 검증 완료.** §1~6은 최초 구현 후보 당시의 역사적 판정이며, 최종 증거는 §7을 우선한다.

## 1. 최초 후보의 범위와 당시 판정

- 승인 기준: [통합 기획 §9.1](WORLD_3D_CTE_X_PLAN.ko.md#91-x1-상세--이-단계만-첫-구현-세션의-범위), AGENTS.md, RELEASE_OPERATION_GUARD.md.
- 기준 origin/master: `6c89275e0409bbe6844af43673d68d22032d5b92` (2026-12-09 15:22 KST). 마지막 확인에서도 동일.
- 작업 브랜치: `work/cte-x1-20261209`; 구현 `4843d1dab40e2d55d8d43fa4224d63e59ddb75ba`, 추가 HPX/브라우저 검수 후보 `418a5f017e464740157c78ca9ad8b7119262b383`.
- 판정: **X1 구현 후보 보존, 신규 핵심 기술 검사 통과, 전체 발행 gate 미통과. master 통합 및 Pages 발행 보류.**
- 공식 캠페인 원천/패킷 변경 0건. X2~X5, 자유 3D sculpt/시점, 공동·부유 지형, 임의 중력, 동적 지형 미착수.
- 로컬 환경에서 GitHub clone/ls-remote DNS 오류로 독립 worktree를 만들지 못했다. GitHub 연결의 별도 작업 브랜치 및 Actions를 사용했다. 강제 push/기존 브랜치 재작성/병행 작업 삭제 없음.

## 2. 실제 변경

| 영역 | 소유 코드 | 구현 |
|---|---|---|
| 공통 noise | topview/src/cte/terrain-noise.mjs | 기존 hash/value noise 그대로 공용화. editor 경로는 re-export. |
| 높이 편집 | topview/editor/terrain-edit.mjs | raise/lower의 0~100% 자연 변이, 월드 XY의 correlation length(m), uint32 seed. 시작 스냅샷/max weight/falloff/heightLimit 유지. |
| 건조 암반 | topview/src/cte/rock-surface.mjs | 최대 64셀의 opt-in 영역, legacy face 위 불규칙 내부점 및 공유 edge 분할, 방향성 요철, 판 단위 normal group, 경계 감쇠, 35° 보행 분류 보존. |
| 공통 기하 | topview/src/cte/map.mjs, terrain-finish.mjs | legacy ground와 동일한 emitter에서 render/collision 동시 emit. profile/material/cache/revision 연결. 선택적 rock normal group만 변경. |
| 에디터 | topview/editor/editor.mjs, ui.mjs, map-size.mjs | 자연 변이 슬라이더 및 상세 변이 크기·seed, 별도 암반 비교 지도와 기존/절리 전환, 활성 실증 profile의 resize/copy/transform은 해제 후 수행. |
| 검수 | topview/tests/cte-x1.test.mjs, cte-x1-browser.py | 실제 컴파일러, 충돌, HPX 및 에디터 입력 검사. 브랜치 전용 CI. |

높이 변화는 기존 delta에 `1 + randomness/100 * noise(seed,worldX/variationMeters,worldY/variationMeters)`를 곱한다. Noise 0이면 기존 delta를 사용한다. 결과 높이를 bake하고 마지막 활성 stroke의 옵션 receipt를 authoring.cteX1LastStroke에 기록한다. 재로드 시 noise를 다시 적용하지 않는다. 같은 시작 지도, 동일 stamp sequence와 옵션은 pure createTerrainStroke.apply/finish를 통해 재현된다. 모든 과거 포인터 경로를 저장하는 이력 시스템은 추가하지 않았다. Plateau/smooth는 기존 동작 유지.

암반은 dry rock 1셀 halo와 보호 영역/void/cliff fan을 제외하고, 바깥 경계를 유지한다. 보행 분류가 바뀌면 region 전체 진폭을 1/2, 1/4, 1/8로 줄이고 마지막에도 불충족이면 legacy surface로 복귀한다. 최대 24 faces/cell. 전역 메시 세분화나 별도 지형/물리 엔진은 없다.

## 3. 에디터 사용법 (작업 브랜치 코드 기준)

1. 지형 > 올리기 또는 내리기 > 자연 변이: 0~100%. 0 기본값.
2. 변이 설정 > 변이 크기(m): 기본 2 m, 허용 0.1~64 m. Seed: 기본 314159, 0~4294967295.
3. 지형 > CTE-X1 암반 비교 > 비교 지도 열기 > 암반: 기존/절리 전환.
4. 동일한 14×10, 1 m grid scratch 지도에서 비교한다. 공식 지도에는 적용되지 않는다. 비교 지도 자체는 저장 가능하며 profile을 먼저 해제한 뒤 크기 변경/복사/변환한다.

실증 기본값은 32셀, seed 31871, facet spacing .55m, size variation .5, relief .035m, 방향 32°, anisotropy 2.5, joint spacing 1.2m, weathering .25, boundary blend .4m. 사용자 위임에 따라 작은 초기 기술 후보로 선정했다. 미술적 최적화 또는 수락은 아니다. 방향/풍화 비교는 source profile 및 자동 검사에 제공하며 전용 파라미터 팔레트는 이번 범위에서 추가하지 않았다.

## 4. 실제 실행 증거

### 1차: [Actions 48249586625](https://github.com/sys8994/honro/actions/runs/48249586625)

- Node 22.23.5, 기준/candidate 각각 동일 환경.
- 신규 X1: 3/3 통과. 기존 영향 범위: 기준 80/81, 후보 80/81. 양쪽 동일하게 hpx-body.test.mjs 파일 단위 실패. 이 실행의 sparse checkout은 game/engine 및 TypeScript를 포함하지 않아 검수 환경이 불완전했다. 로그에 상세 원인이 없으므로 그 실패의 원인을 확정하지 않는다.
- 실제 lab A/B 컴파일 (작은 지도 단일 관측, benchmark 아님): legacy 6.555 ms, X1 12.951 ms.
- 실증 활성 32셀의 기존 face 105개 → 483개, 국소 약 4.60배, 평균 15.09/cell, 진폭 감쇠 없이 scale=1. 총 지도/공식 맵 전체에 대한 면수 증가로 해석하지 말 것.
- 정점 XYZ 비교: collision에서 순서/좌표계 변환한 정점과 실제 surface 배열 일치, terrain-finish 최종 인덱스 위치도 1e-6m 양자화 키로 일치. normal 단위 길이 검사 통과. 경계 edge incidence 일치, T-junction/비다양체 없음(해당 fixture). 35° 보행 분류와 vertical ray/support 일치(대표 표본).
- Legacy 1막 01/02는 원천 serialize / packet / revision SHA-256 모두 기준과 후보 동일. 파일을 수정/재생성하지 않고 메모리에서 컴파일·비교했다.

| 장 | 원천 | packet | revision |
|---|---|---|---|
| 01 | cd97a36146dd80a74156862a60e461056043e71b7d4e12b0651b4c4f1ff7ef83 | ba8495bb926bc703ef232b139d277a5eecba77f84dc2a06a83511250387ee28e | fa952e4efa12d65bbb86b1f76a7c8358771a0a82d842282a48b988274891a2a3 |
| 02 | 3fd115004655ff0afb466901306a8683fb9e9ce82e87eca967d216c7f1df1404 | b42fbfd6160e16e02bc4e14535ec437b01705f536558b1f640d068d56c4a2379 | 4319a7ee17851a3840ecc89d25dbb1cf757004960e62abb7ef405aa95b1e9622 |

### 2차: [Actions 48250388804](https://github.com/sys8994/honro/actions/runs/48250388804)

- game/engine checkout 및 `npm ci --prefix game` 성공.
- Legacy hash gate 재통과.
- 신규 X1 test gate 4/4 통과 (추가된 실제 createWorldCombat collision을 사용하는 HPX body 낙하/접지/점프/재착지, 30/60Hz).
- 기존 영향 범위 회귀: 기준 101/102, 후보 101/102. 동일 실패 `hpx-body.test.mjs:390`, `v1 child budgets, hit directions and effect-only casts use separate attack receipts`, 실제 407.15999999999997 vs 기대 313.2. 두 실행 모두 동일하다. X1에 신규로 발생한 회귀는 이 검사 범위에서는 없다. 기존 HPX 공격 계약의 결함/기대값 불일치이며 이번 X1에서 값을 수정하지 않는다.
- 실제 Chromium에서 에디터 열기, 비교 지도 생성, 절리 ON(issues 없음), OFF 후 원천 완전 동일 검사를 통과했다. 이후 검수 코드가 현행 UI에서 이미 제거된 `[data-view=top]`을 찾다가 timeout으로 실패했다. 슬라이더 실입력 및 후속 Undo/Redo 미검증. 검수 코드를 현행 단일 game camera/brush dropdown에 맞게 수정했다.
- 2차 lab 컴파일 단일 관측 legacy 6.565 ms, profile 14.473 ms; 동일 면수 105→483, eligible 32, scale=1.

### 3차: [Actions 48250995286](https://github.com/sys8994/honro/actions/runs/48250995286)

- 현행 game camera 및 brush dropdown으로 브라우저 하네스를 수정한 후 재검수 요청. 검사 commit `b6f5d6ccbe54833d40a6eea93b65901fea3deea0`.
- 보고서 갱신 시점 상태: in_progress, 최종 결과 미확인. Set up job: success; Run actions/checkout@1af3b93b6815bc44a9784bd300feb67ff0d1eeb3: success; Node version: success; Existing HPX test dependency: success; Baseline and candidate legacy hashes: success; X1 unit and integration gate: success; Existing affected regression suites: in_progress; Actual editor X1 input and comparison: pending; Post Run actions/checkout@1af3b93b6815bc44a9784bd300feb67ff0d1eeb3: pending.
- 완료 로그를 직접 확인하기 전에는 이 실행을 추가 통과로 집계하지 않는다. 자동 병합/발행 경로는 없다.

## 5. 최초 후보의 검수 매트릭스와 제한

| 항목 | 판정 |
|---|---|
| zero vs ON, bound, seed/scale, 중복 stamp, pure replay, history undo/redo, HMAP serialization, cliff fan | PASS (단위·실제 컴파일러) |
| 임의 pointer event rate/취소, 브라우저 export/reopen | 미검증 |
| 실제 슬라이더/pointer, 비교 지도 toggle, browser undo/redo | 실제 비교 지도 및 ON/OFF PASS, 나머지 현행 UI selector mismatch로 미검증 |
| 공유 seam/외부 영역, dry rock / path / water / void halo, grass geometry, render/collision, profile cache/revision | PASS (대표 fixture) |
| 35° 분류, vertical sweep/support, HPX 점프·재착지 | PASS (대표 fixture) |
| 기존 water/bridge/placement/ballistics 및 HPX 회귀 전체 | 2차 기준/후보 동일 101/102, 기존 공격 receipt 1건 실패 |
| X1 profile 적용 상태의 bridge/foundation 배치 및 실제 조준 preview/실탄 비교 | 추가 실증 미검증 (일반 회귀 검사와 구별) |
| representative neutral/wireframe, 미술적 자연스러움/실기 체감 | 시각 검수 미실행, 사용자 수락 필요 |
| brush/render/HPX frame 비용, 전체 campaign compile 성능 | 미측정 |
| 최종 공식 build/Pages, 최신 배포 부팅 및 F5 | 미실행 |

정식 `npm run build` 경로가 캠페인 패킷을 재생성하는 것을 확인했다. 이번 사용자 제한에 맞춰 기존 `buildTopviewRuntime()` 경로를 검토할 수 있으나 실제 release build를 하지 않았다. 발행 자산 변경 및 master 통합은 하지 않았다. 기술 gate 실패/미완료 상태로 안정판을 유지한다.

## 6. 작업 종료 범위

구현 후보와 검수 코드, 증거 및 본 보고서는 원격 작업 브랜치에 남겼다. 기존 공격 receipt 실패 별도 담당 확인, 실제 브라우저 완료·필요한 보완, X1 적용 bridge/foundation 및 projectile preview, 캠페인 원천/패킷 불변의 공식 runtime build, 안전한 master 통합과 Pages 확인이 남은 범위다. X2 이후에는 착수하지 않았다.

## 7. 마감 재개 (2026-12-09)

3차 Actions 48250995286의 실제 에디터 step 성공을 확인했다. 기존 HPX 공격 receipt 실패 1건은 X1 범위 밖이고 기존 값/기대값을 변경하지 않는다. 최신 master 2ed719195d9703caa72a173022ab261461f70392의 HCE R4/Sodan V10 병합을 보존하여 X1 작업 브랜치에 통합한다. 보호 대상 row 편집의 지형 갱신 및 support cache를 보강하고, 필요한 추가 시험과 runtime-only build gate를 실행한다. 이 시점에는 최종 통과·발행을 아직 주장하지 않는다.

### 최종 기술 Gate — [Actions 48267010113](https://github.com/sys8994/honro/actions/runs/48267010113)

- 통합 기준 master `2ed719195d9703caa72a173022ab261461f70392` (HCE R4/Sodan V10 병렬 병합 보존), X1 보완 커밋 `9ef2510c38db12143166a7336bf080959675f29a`, 검증된 runtime-only 빌드 커밋 `b5e4844ff14f9fc04aed2a0c17f7118e948ee551`. 기존 공식 지도·패킷·HPX 공격 수치 변경 없음.
- 3차 Actions [48250995286](https://github.com/sys8994/honro/actions/runs/48250995286)의 X1 신규 및 실제 에디터 입력 step 통과를 재사용. 당시 기준/후보의 동일 공격 receipt 실패 1건(407.16 vs 313.2)은 기존 결함으로 별도 인계. X1에서 공격 구현/기대값 변경하지 않음.
- 보호 대상 편집: X1 활성 시 queueRowChanges는 기존 RAF 큐에서 공통 compile을 예약한다. protectedGround/rock halo/groundSurface/collision/placement support가 동일 갱신을 사용한다. profile 켜짐/꺼짐 전환을 포함해 X1 관련 collision이 바뀔 때 이전 footprint만 보고 support 재사용하지 않는다. 일반 지도 row-only fast path 보존. 새 보호 대상 hover는 기존 미리보기이며 최종 commit 후 정합을 검사했다.
- 신규 마감 테스트 4/4, 기존 직접 영향 범위 placement-edit/hydrology-cache 6/6 통과. 보호 대상 4종의 추가·이동·삭제 12개 상태에서 cached draft = uncached draft = strict = F5의 실제 CTE/geometry/placement. 보호 마스크 변경 13번, 원천 geometry cache 1번 실행, support runs 19. 기존 CTE-X1 자체 4/4는 3차 증거를 재사용.
- 실제 브라우저: profile ON, prop 32→23→23→32셀, 삭제 Undo/Redo 23→32, building 32→16→16→32, Location 32→20→16→32. 모든 상태에서 actual viewport ground pick / 독립 compiler의 support 최대 XYZ 오차 2.75e-13m(수치 정밀도 수준), placement 위치 일치, diagnostics 0. 높이 brush 같은 수평 drag(1 vs 17 events) 결과 동일, Escape cancel 원천 일치, HMAP export/reopen 원천 일치. 임의 다른 경로/사선의 포인터 양자화까지 동일하다고 주장하지 않음.
- 교량: 1m 폭, 양 끝 dry bank와 deckLift .03m, 전체 폭의 대표 support 및 실제 movement.walk bridge entrance 통과; 보호된 foundation/bridge geometry·배치 legacy와 동일. 별도 HPX world 보행 78 step (30Hz), 4.2→9.146m, 최종 접지 z=.857418842m vs 실제 support .856770499m (0.648mm 차). 기존 점프·재착지 30/60Hz 검수 재사용.
- 실제 native Engine A01 predict/fire, 같은 launchXYZ, actual terrain contact XYZ=(6.3158667104,5.7435051495,.7072473001)m, predicted와 actual 차 0m. 이 실증은 headless 실 엔진이며 모든 스킬 및 실제 F5 화면의 전체 교전을 검수한 것은 아니다.

| 항목 | legacy | X1 |
|---|---:|---:|
| 32셀 활성 영역 triangle count | 105 | 483 |
| 소형 lab compile 중앙값(ms) | 3.520 | 5.432 |
| cteTerrainFinish 중앙값(ms) | 2.845 | 3.480 |
| brush 중앙값(ms) | 0.616 | 0.528 |

동일 Node/CI runner에서 각각 warmup 2회, 측정 6회. 중앙값 구현은 6개 정렬값 중 상위 중간값을 취한다. brush는 0/80% 비교이고 이 작은 표본에서 빨라졌다고 일반화하지 않는다. render finish CPU 함수 측정이며 FPS/GPU/전체 맵 성능 아님.

[대표 화면 및 검수 원본 artifact](https://github.com/sys8994/honro/actions/runs/48267010113/artifacts/16266105245) — 실제 같은 editor camera legacy.png / x1.png를 비교했다. 1204×788, 픽셀 변화 80,743/948,752(8.51%), 전체 평균 RGB 채널 절대차 0.143/255. 이 수치는 조형미의 점수가 아니다. 일반 카메라에서 암반 차이는 미묘하고 눈에 띄는 경계 갈라짐이나 큰 실루엣 이상은 보이지 않는다. 미술적 세기·형태의 최종 사용자 수락과 발전은 X5에서 다룬다. 이미지 원본은 artifact 보관 정책을 적용하고 Git에는 넣지 않는다.

### 공식 런타임 빌드 및 통합

- 기존 Pages 성공판 `2ed719195d9703caa72a173022ab261461f70392` (2026-12-09T08:14:37Z, [Pages run 48258761571](https://github.com/sys8994/honro/actions/runs/48258761571))을 실제 발행 기록에 보존.
- `buildTopviewRuntime()` 성공, 20 native/adapter modules. 전체 campaign 재컴파일 경로 `buildTopview()`/npm run build는 실행하지 않았다. 124개 추적 CTE 원천/패킷의 SHA-256 목록 빌드 전후 동일; 목록 SHA-256 `03591ae74d0f151f21d38141b4c71efe2b6b965b4c79a9a7c50b47d88ff3aa15`. Git diff 캠페인 경로 0. 빌드 변경은 native/web 발행 보존 manifest 2개뿐이며 기존 생성 모듈 바이트는 그대로이다.
- 기술 Gate 통과에 따라 master 통합 대상으로 확정. 임시 branch-only CI workflow는 통합 트리에서 제거한다. 정식 Pages 배포·공개 editor smoke 결과는 후속 확인에서 아래에 기록한다.
- 제한: 작은 dry rock pilot/조작 경로만 실증. 미술 최종 수락·실기 GPU 성능 미측정. X2~X5, 중력, 동적 지형, 공식 캠페인 재생성/변경 없음.

### 공개판 검증 — X1 마감

- 통합 master SHA: `46eb551246a906b7ffcf7e45035e7475a3fd1b8d`. [Pages 48267834210](https://github.com/sys8994/honro/actions/runs/48267834210) build/deploy 성공. 통합 diff의 공식 CTE 원천/패킷 변경 0, 임시 workflow 포함 0.
- [실제 공개판 검증 48267924684](https://github.com/sys8994/honro/actions/runs/48267924684) 성공. 2026-12-09 18:11 KST 기준 공개 URL에서 editor.mjs, terrain-edit.mjs, ui.mjs, map.mjs, rock-surface.mjs, terrain-finish.mjs, terrain-noise.mjs 7개가 통합 후보 파일과 byte-for-byte 일치. 실제 Chromium에서 정식 루트 타이틀 부팅, [공개 맵에디터](https://sys8994.github.io/honro/topview/editor/) 로딩, 암반 비교 지도 생성 및 ON, diagnostics 0, 자연 변이 슬라이더 100% 설정 후 실제 높이 변경과 receipt 검증 통과.
- 기존 종합 공개 검사 [48267837091](https://github.com/sys8994/honro/actions/runs/48267837091)는 소단 클립 ID `sodan-v7-bind-r2`를 고정 비교하는 `topview/tests/map_rest_01.py:51`에서 실패. 직전 master 2ed7191의 [48258762640](https://github.com/sys8994/honro/actions/runs/48258762640)과 같은 assertion이다. 양쪽 공개 source attestation 성공 및 타이틀 ready 확인. HCE/Sodan 담당 회귀로 별도 인계하며 이번 지형 범위에서 assertion이나 모델을 변경하지 않았다. 종합 검사 전체 PASS를 주장하지 않는다.
- 임시 X1 검수 workflow는 master에 병합하지 않았고, 공개 검증 완료 후 작업 브랜치에서도 정리한다. 본 보고서와 INDEX, 실제 회귀 입력/검수 코드 및 고정 Actions 증거를 보존한다.
- X1 종료. 추가 미술 최적화·실기 GPU 성능/모든 기예 검수는 이번 제한 범위 밖이며 X2~X5 미착수. 기존 HPX 공격 receipt 실패 및 HCE 클립 고정 assertion은 X1과 별개로 남는다.
