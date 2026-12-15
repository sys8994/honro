# 전술 카메라 지형 대응 개선 — 구현·검수 기록 (2026-12-14)

정본: [CAMERA_BOUNDS — Terrain-relative Focus & Physical Arm](../CAMERA_BOUNDS.md#전술-카메라-개선--terrain-relative-focus--physical-arm-2026-12-14) · 승인 기획 `f9b47847a70e5be6e2621550a1b2186f34d2a65c` · 구현 기준 master `fc081d3`.

## 원인 (실측)

- 정식 1막 01~10 패킷은 모두 `terrainBodyIds`를 가져 `layered`다. `currentLens`는 이 경우 수동 탐색 중에도 활성 배우 발 높이를 초점 고도로 썼다. 기준판 05장에서 저지대(배우 2.46m)에서 상부 폭포 쪽으로 팬해도 초점 2.46m 고정.
- 수동 최대 줌아웃 거리 18.75m(1280×720, `fieldZoom().min`). 05장 카메라 경계는 114×142m, 수면 0~88m.
- eye 보정은 eye 끝점의 지표만 보고 pitch를 올리거나 상향 탈출(`layeredCameraFloor`)했다. 초점→eye 경로의 천장·벽은 검사하지 않았고, 전술 국소 반투명이 구조 암반도 열었다.

## 변경

| 파일 | 내용 |
| --- | --- |
| `topview/src/world3d-view.mjs` | `settleTacticalFocus`(표시 프레임당 1회): 배우 추적 높이 / 관찰 표면(층 연속) 초점, .22초 보간. `setView`: 구조 지형 sweep arm, `armHold` 즉시 축소·.35초 복귀, far 확장. `cameraLimits`: 맵 범위 최대 줌아웃. `zoom`: 막힌 동안 줌아웃 무시, 실제 arm 기준 줌인, 커서 표면 높이를 층 기준으로 |
| `topview/src/world3d-camera-cutaway.mjs` | `structuralTerrain`, `tacticalArmReach`(기존 `sweep`/`solidAt`/`freeSegments` 재사용), `observedLayer`. `tacticalCutawayTarget`은 구조 지형이 가리면 반투명을 켜지 않음 |
| 테스트 | `world3d-camera-arm`: 소품 가림만 반투명·암체 비반투명, 실제 X3 공동 천장 아래 arm 정지·층 선택·물/소품 비차단 / `cte-x6-native`: X6 아치·공동과 06 실제 동굴 천장에서 arm 축소, 자유 공간 eye, 반투명 없음 |

새 모드·버튼·설정·장별 예외·지도/패킷 변경 없음. `perspective.mjs`·`field-camera.mjs`·포격(후방/추적/1인칭) 카메라는 수정하지 않았다. 컷씬(`scene.cutscene`) 렌즈는 기존 eye 보정을 유지한다.

## 기술 검수

- `node --test topview/tests/*.test.mjs`: 800 통과 / 7 실패. master `fc081d3`(799/7)와 실패 목록 동일. 신규 테스트 1건 추가.
- 실제 게임 헤드리스(SwiftShader, 1280×720 / 390×844 터치) 측정, 실제 마우스 드래그·Ctrl 회전·휠:

| 장면 | 결과 |
| --- | --- |
| 05 시작(평지) | 초점 2.46m=배우, arm 10.84m, pitch 42°, 기본 줌 2.0 — 기준판과 동일 |
| 05 최대 줌아웃 | arm 85.2m(기준판 18.75m), 막힘 없음 |
| 05 저지대→상부 폭포 팬 | 초점 2.49→5.09→38.6m(관찰 표면), 회전 후 43.8m, arm 85.2m 유지 |
| 06 석교 | 초점 −0.1~4.4m(교량 아래 수면/하상 층 연속), arm 37.8m 막힘 없음 |
| 06 동굴 바닥(12.15m, 천장 16.0m) | 입구 쪽 22.9m 정상 / 안쪽으로 회전 시 4.95m로 즉시 축소, 줌아웃 입력 무시(희망 22.94m 고정, 누적 없음) / 되돌리면 21.8m로 복귀 중 |
| 06 동굴 천장 위 층 선택 | 초점 12.15→20.16m 보간 중 arm 22.65m 유지(층 전환 중 근접 급강하 없음) |
| 모바일 세로 05 | 기본 arm 16.9m(기준판과 같은 프로필), 핀치 줌아웃 85.2m |
| 후방 조준 진입 | 기존 후방 구도 정상 |

- eye 자유 공간: 06 동굴 안쪽 회전 eye `(25.89, 27.97, 15.81)` `solidAt=false`, 테스트에서 초점→eye 경로 비차단 확인.

## 미검증·사용자 플레이 검수

- 실기(60fps) 체감: 보간·복귀 시정수(.22/.35초)와 줌아웃 85m의 가독성·성능. SwiftShader 약 1fps라 dt 상한으로 복귀가 느리게 측정된다.
- 실제 포격 발사→추적→전술 복귀, CAM-DIR 적 턴, 저장/재개는 기존 단위·통합 테스트로만 확인(이번 실화면 미촬영).
- 2막 거대 공동·5막 부유섬은 정식 지도가 없어 X3/X6 표본과 06 동굴로 대신했다.
- 05 최대 줌아웃에서 맵 외곽 절벽/원경이 그대로 드러난다(기존 외곽 미술; 판단은 사용자).

## 기존 결함 (master `fc081d3`에서도 동일 실패)

`A1 response, control, HPX contact and saved-state contracts`, `F5 checks the same Extension sockets as the campaign compiler`, `the actual first-field hillside pack keeps moving across turns and reaches a real bite`, `title uses an independently authored CTE reach and a content-addressed scenery packet`, 파일 단위 `world3d-art`·`world3d-elevation`·`world3d-terrain` 테스트. 이번 변경과 무관(같은 컨테이너에서 master worktree와 실패 목록 비교).

`npm run typecheck`, `npm run build` 통과. 빌드의 Linux 수치 편차(01/02/05/06/07 패킷·타이틀 DSS 패킷·index.html 참조)는 이번 변경과 무관해 커밋하지 않았다.

## TCR-Q 최종 보완 (2026-12-15)

리뷰(master `a5a8a0d`)가 지적한 세 결함만 고쳤다. 정본: CAMERA_BOUNDS "구현 결과"의 arm·가림·UI 투영 배율 항목.

| 결함 | 수정 |
| --- | --- |
| P1-01 보간 중 arm 충돌 우회 | `tacticalArmReach`의 `loose` 우회, "초점 암반·eye 자유면 통과", `freeSegments` 재출발·재시도를 모두 제거했다. 자유 공간 초점은 보간 중에도 항상 sweep 1회를 거친다. 암반 안 초점은 `null`이고, `setView`는 요청 eye가 자유 공간이며 직전 표시 eye에서 구조 지형을 건너지 않을 때만 쓴다. 아니면 `currentLens`가 목표 층으로 즉시 전환한다. 구조 지형이 가르는 두 층(동굴 바닥↔천장 윗면)은 보간하지 않고 바로 전환한다(`settleTacticalFocus`, `structureBetween`). desired/실제 거리 분리, 즉시 축소와 .35초 복귀는 그대로다. |
| P1-02 구조 지형 반투명 | 지형 메시 중 데크·교량 목재·물이 아닌 재질을 구조 재질로 설치(`install(material,true)`, 셰이더 `CUT_STRUCTURAL`)해 전술 마스크에서 열리지 않는다. `faded(x,y,z,structural)`가 같은 규칙으로 시각 선택(`firstVisible`·`fieldHit`)과 몸체 가림(`cameraSeesBody`)에 쓰인다. 소품·식생·데크는 기존대로 열리고, 후방 포격 마스크는 바꾸지 않았다. |
| P2-01 UI 투영 배율 | `toScreen().scale = h·P[5] / (2·mapPixelsPerMeter·depth)`(실제 투영). 충돌 없는 전술·포격 렌즈에서는 기존식과 같은 값이다. |

검수:

- `node --test topview/tests/*.test.mjs`: 828 통과 / 3 실패(F5 소켓, 타이틀 CTE reach, A1 계약 — 위 기존 결함 목록의 일부, 이번 변경과 무관). `npm run typecheck` 통과.
- 신규·갱신 테스트(`world3d-camera-arm`): 실제 X3 공동에서 바닥~천장 윗면 모든 초점 높이를 .25m 간격으로 검사(암반 안=null, 자유 초점의 eye는 항상 자유 공간이고 초점→eye 비차단), 두 층 구조 분리, 전술 마스크가 구조 면/재질을 열지 않고 소품·데크는 연다, 후방 마스크는 여전히 연다, 구조 재질 셰이더 정의.
- 실제 게임 헤드리스(1280×720, 실제 드래그·Ctrl 회전·휠):

| 장면 | 결과 |
| --- | --- |
| 06 동굴 바닥 → 안쪽 회전 | arm 8.5→5.09m 즉시 축소, 줌아웃 입력 무시(희망 8.5m) |
| 06 바닥 → 천장 윗면 선택 | 초점 12.15→20.16m 한 프레임 전환(암반 통과 보간 없음), arm 5.7→7.7m 복귀 |
| 06 윗면 → 바닥 복귀 | 초점 즉시 12.15m, arm 5.09m(같은 자리에서 같은 결과) |
| 05 저지대 → 상부 폭포 팬·회전 | 초점 2.46→18.4m, arm 80m 막힘 없음 |
| UI 배율 | 1m의 실제 화면 폭 ÷ scale = 지도 px/m. 06 기본 40.0, 동굴 자유 arm 40.0, arm 축소(5.09/8.5m) 41.6(화면 가장자리 원근 차). 옛 식은 같은 장면에서 2.95(실제 4.92, 약 40% 작게). 05 기본·최대 줌아웃·폭포·후방 조준도 같은 비율 |

미검증(사용자 플레이): 60fps에서 층 즉시 전환의 체감, 실제 포격 발사→추적→전술 복귀와 CAM-DIR 적 턴·모바일 세로 화면(이번엔 단위·통합 테스트로만 확인), 소품 사이 구조 지형이 불투명하게 남는 화면의 가독성.

## CAM-P0 카메라 이동 튐 수정 (2026-12-15)

사용자 P0: 허공터 폭포 부근 등 고저차 지형에서 카메라를 옮기면 급격히 줌인됐다가 바로 줌아웃된다. 정본: CAMERA_BOUNDS "CAM-P0".

재현: 실제 게임(허공터·05·06)을 헤드리스로 띄워 렌더 없이 `settleTacticalFocus`+`currentLens`를 60Hz로 돌리며 `panScreen`으로 손가락 끌기 속도(6px/프레임)의 팬을 경로 114개(줌 3단계, 8방향, 회전 4방향) 실행했다. 원인과 수정:

| 원인 | 수정 |
| --- | --- |
| 막히면 거리만 줄이고 .35초에 복귀 → 붕괴·복귀 반복 | 같은 거리에서 기울기 우선(`tacticalClearTilt`), 지붕 아래에서만 거리 단축, 복귀 속도 상한 |
| 경사를 오를 때 보간 중인 초점이 지면 아래로 처짐 → arm이 땅속에서 시작 | 피벗 = max(초점, 실제 바닥)+.35m |
| 급경사·기운 벽 옆에서 .2m 구가 면을 스침 → 시작점에서 정지 | 스침이면 .1m 구 결과 사용 |
| 바위 밑 1m 틈·아치 밑 바닥을 관찰 층으로 고름 | 머리 높이 2m 미만 제외, 열린 eye의 수동 팬은 지붕 없는 층 |
| 화면 중심 한 점의 높이를 따라감 → 웅덩이·골마다 오르내림 | 같은 층 9점 발자국 평균 |
| 막힌 채 기울기가 내려오며 eye가 바위 속으로 | 통과 기울기가 없으면 기울기 유지 |

| 측정(60Hz 팬) | master | 수정 |
| --- | --- | --- |
| 허공터 폭포 협곡 48경로: 거리 15% 이상 단축 프레임 | 3,825 | 0 |
| 같은 경로: 카메라 높이 왕복 이동 합 | 2,036m | 87m |
| 같은 경로: 프레임당 최대 카메라 높이 변화 | 28.7m | 3.5m |
| 허공터 전역 24경로 단축 프레임 / 높이 왕복 | 617 / 460m | 0 / 10m |
| 05장 18경로 단축 프레임 | 535 | 0 |
| 06장 동굴 밖 16경로 단축 프레임 | 1,300 | 0 |

06 동굴 바닥을 커서로 고른 경로는 의도대로 짧은 arm을 유지하고, 동굴 끝·입구에서 층을 바꾼다. 프레임당 기울기 변화는 최대 약 5°(드물게 지붕 직전 통과 기울기로 12°). 프레임당 계산 평균 .1ms.

검사: `node --test topview/tests/*.test.mjs` 841 통과 / 2 실패(F5 소켓, A1 계약 — 기존 결함). 신규 `tactical-camera-terrain.test.mjs`(허공터 실제 경사 스침, 협곡 단면의 기울기·자유 eye), `world3d-camera-arm` 추가 2건(능선 기울기·지붕 단축, 스침). `npm run typecheck` 통과.

미검증(사용자 플레이): 60fps 실기에서 기울기 변화(.1초 상승)의 체감, 발자국 평균이 좁은 웅덩이를 들여다볼 때 초점이 약간 높게 잡히는 느낌, 배우 추적·포격·CAM-DIR 적 턴은 테스트로만 확인.
