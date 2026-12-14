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
