# 01 고개 아래 주막 미술 마감

2026-12-03 · `pilot/act1-cte3-production`. 인계 커밋 `a6c2f6be`의 자연 후보 위에서 마감했다. 1장의 검수 파일은 `topview/evidence/mr-map/01/natural-rework/v3/polished/`에 있다. [인계 시점의 v2](STAGE01_NATURAL_REWORK_REPORT.ko.md) · [MAP-REST 위치·출발 계약](https://github.com/sys8994/honro/blob/2eb953df/game/docs/topview/WORLD_3D_MAP_REST_PLAN.ko.md#81-1막-1장-시그니처--주막에서-고갯길로-필수-상세-디렉션)

## 사용 및 검수

저장소 루트에서 정적 서버를 열고 `/topview/editor/`의 **파일 → 열기**로 최종 HMAP을 읽는다. 낮은 두 시점과 출발 영상은 같은 지도에서 렌더했다. 영상의 모닥불과 주변 불빛은 기존 휴식터 모닥불과 검수용 점광원으로 표시했다. 설오와 `village_woman`은 검수용 실모델이다. [최종 HMAP](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/mr-map/01/natural-rework/v3/polished/final.hmap.json) · [낮은 시점](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/mr-map/01/natural-rework/v3/polished/01-tavern-low.jpg) · [세로 시점](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/mr-map/01/natural-rework/v3/polished/05-tavern-portrait.jpg) · [연속 영상](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/mr-map/01/natural-rework/v3/polished/tavern-to-pass.mp4)

```sh
# 터미널 1
python -m http.server 3811 --bind 127.0.0.1

# 터미널 2
node game/docs/topview/map-design/act1-map-draft/polish_tavern.mjs /tmp/honro-01-tavern-review
python game/docs/topview/map-design/act1-map-draft/capture_tavern_polish.py /tmp/honro-01-tavern-review
```

촬영에는 Python Playwright와 Chromium, 영상 출력에는 FFmpeg를 사용한다. `--stills-only`로 다섯 지점의 정지 화면만 재현할 수 있다. [촬영 도구](capture_tavern_polish.py)

## 미술과 경로

- 낮은 초가의 앞 들보에 한지등 두 개를 다르게 배치했다. 기존 문 앞 바구니와 장작은 왼쪽 골격을 만들고, 낮은 평상과 짐자루를 오른쪽에 두어 머무는 자리와 출입구가 따로 읽힌다. 장승과 기존 바위가 있는 굽이에는 낮은 판석 한 개를 보탰다. [마당에서 출발](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/mr-map/01/natural-rework/v3/polished/02-yard-departure.jpg)
- 시작 카메라는 액터와 주막 앞면을 함께 보는 동남 사선으로 옮겼다. 바위와 소나무는 인물 앞에서 벗어나 화면 가장자리와 숲길의 깊이를 잡는다. 출발 중에는 같은 월드를 보며 초가의 등불에서 장승·바위, 나무 그늘과 전투 시작점으로 상승한다. [숲으로 들어가는 굽이](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/mr-map/01/natural-rework/v3/polished/03-forest-turn.jpg) · [전술 구도 도착](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/mr-map/01/natural-rework/v3/polished/04-tactical-arrival.jpg)
- 1204×788 가로 화면과 557×1008 세로 화면의 첫 구도에서 두 배우의 상체·머리 시야가 확보됐다. 128프레임 연속 영상에서 3프레임마다 설오의 상체와 머리까지 실제 소품 메시 및 지형 가림을 검사했고, 86개 표본 모두 가림 없이 화면 안에 들어왔다. 편집기 배치 문제와 페이지 오류는 0건이었다. [카메라·가림 검수 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/mr-map/01/natural-rework/v3/polished/browser-report.json)
- 출발 경로는 바닥의 두 굽이를 0.5m씩 둥글게 잇는다. 실제 CTE 지지에서 길이 11.161m, 고도 −0.031→0.183m, 하강과 수심 0, 최대 경사 2.36%다. 연출 검수 속도 1.2m/s에서 보행은 9.30초다. 반경 0.28m를 각 구간에서 양방향으로 검사했다. 기존 자연 지형의 골과 시작점을 살리기 위해 0.215m의 실제 상승을 채택했다. v2 인계안의 초기 상승 목표 0.6m에는 미달한다. [경로·발점 실측](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/mr-map/01/natural-rework/v3/polished/tavern-art.receipt.json)
- 10,349개 높이 정점, 10,140개 재질, 수계·구조물·전투 경계와 기존 543개 배치 행을 동일하게 보존했다. 원 Plan 재검사와 HMAP strict 검사를 통과했다. 일반 전투 경계에서 주막 출발 지점은 외곽이고, 기존 전투 시작점의 접지는 유효하다. [Plan 검사](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/mr-map/01/natural-rework/v3/polished/final.receipt.json) · [CTE 검사](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/mr-map/01/natural-rework/v3/polished/strict-validate.txt)
- 별도의 F5 검수 사본에서만 Play Bounds를 넓히고 설오를 주막 발점에 놓았다. 실제 마우스 우클릭 세 번으로 30Hz 전투 엔진에서 두 굽이를 지나 기존 전투 시작 XYZ로 걸었다. 세 지점에서 수심은 0이었고, 1라운드의 이동량을 정상 소비했다. 도착 기록 이후 검사 창 캡처는 안정 상태 대기에서 시간 초과했다. [F5 실제 보행 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/mr-map/01/natural-rework/v3/polished/native-walk-report.json)

## 소품과 MR-1 연결점

| 항목 | 원천과 연결 |
| --- | --- |
| 평상 `rest-01-platform` | `tavern-daybed`, 1.74×0.91m 원형·상판 0.428m·지면 피벗. 배치 축척 0.86에서 상판 약 0.368m. CTE의 직사각형 기초와 기존 소품 충돌을 사용한다. |
| 처마등 `rest-01-lantern-left/right` | `tavern-eave-lantern`, 나무 고리 피벗에서 아래로 0.358m. 기존 초가 GLB의 두 들보 밑면 Z 1.983m에 각각 Z 1.997m를 써서 고리가 실제 목재에 닿는다. 발광 한지 표면은 GLB 원천이며 주변 점광원 좌표는 저작 기록의 `lanternLightCenters`에 있다. |
| 설오·주모 | `rest-act1-01`의 `sockets.seolo`, `sockets.innkeeper`는 실제 바닥 XYZ다. 주모의 승인 외형·복식·대사·포즈와 설오의 준비 동작은 MR-1/ART/Story가 적용한다. |
| 모닥불·이정표·허공터 | `fire`, `sign`, `practiceDirection`을 기본 소켓으로 보낸다. 모닥불과 이정표의 계획 반경에서 보행 여유를 확인했다. 상호작용과 표시, 불빛 연결은 MR-1의 공통 경로를 사용한다. |
| 출발 | `departure.samples`와 기존 시작 `(11.2,46.8,0.18335)m`, `camera`와 실제 촬영 포즈를 전달한다. XYZ는 CTE의 월드 좌표이며 편집 카메라 `target`은 렌더러의 `[x,z,y]`다. 저장·취소·건너뛰기와 조작권 반환은 MR-1이 맡는다. |

새 GLB는 기존 `act1Model` 카탈로그와 공유 배치 검사를 사용한다. 평상 792삼각형·107,052바이트, 한지등 1,352삼각형·134,940바이트다. 텍스처 원천은 Blender 생성 소스에 들어 있다. [재현 가능한 모델 원천](../../../../../tools/environment/build-tavern-props.py) · [공통 카탈로그](../../../../../topview/editable/terrain/doodads.json)

## 승인 후 03~09 적용

1. 각 장의 기존 `hasRest`와 실제 전투 시작 XYZ를 확인한다. 그 장의 땅에서 안전한 외곽 지지면을 고르고, 필요한 방향의 Extension만 넓힌다. 큰 빈터에 맞춰 기존 경사나 물을 옮길 이유가 생기면 다음 소규모 자연 발점을 먼저 확인한다.
2. `rest-act1-NN` Location Note에 경관과 통로, 공통 모닥불·과녁·이정표가 들어갈 방향만 적는다. 각 장의 나루·폭포·민가·창고·사찰이 보여 주는 고유한 이유에 맞춰 적은 수의 접지 소품을 배치한다. 01의 주막 배치와 카메라를 복제할 필요는 없다.
3. 물·전투 경계·사건 ID·전투 배우의 발점을 비교한 뒤, 실제 낮은 시점과 출발 구도를 가로·세로로 본다. MR-1에 검증된 지지점만 전달하고, 실제 UI에서 이동과 저장을 확인한 뒤 장별로 수락한다. 09의 고정 소품과 지형은 10의 공유 영역에서도 동일하게 보존한다.
4. 02 장례 행렬과 10 소단은 직접 연결을 따른다. 01→02와 09→10은 기존 전환을 사용한다. [장별 인계표](MR_MAP_HANDOFF.ko.md)

현재 인계 범위는 01의 지형·고정 소품과 실제 CTE 렌더 검수다. 출발 영상은 지지점으로 구성한 미술 검수이고, 공통 런타임에서의 주모 대사·상호작용과 저장·전투 전환은 통합 검수 항목이다.
