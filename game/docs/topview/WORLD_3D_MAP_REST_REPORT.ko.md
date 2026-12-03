# MAP-REST 공통 런타임과 1장 연결 후보

기준 master는 27011af21c622816f7d873bb26c5dc9185baa477이다. 작업 브랜치는 **codex/ui3c-map-rest-runtime**이다. 기본 주소에서는 기존 1막 휴식터가 새 상호작용을 사용한다. 1장 CTE 주막은 맵 담당의 HMAP과 소품을 로컬에서 같은 엔진에 연결해 검수했다. [실행 정본](WORLD_3D_MAP_REST_PLAN.ko.md)

## UI-3C

master에 들어온 7f2bbcb6d의 장비 수정을 계승했다. 일반 휴식터에서 바꾼 장비는 다음 새 전투에 적용된다. 진행을 저장한 전투는 당시의 장비와 효과로 돌아간다. PC와 세로 터치에서 장비를 해제하고 수련점을 투자한 뒤 여정첩, 허공터, 재접속을 거쳤다. 기존 전투 상태와 카메라가 복구됐고 새 전투에 변경이 적용됐다. 다른 쉼터에서 새 전투로 이동 중 지형 요청에 503을 주입했을 때는 원래 기록이 유지됐고, 재시도 성공 뒤 새 세션이 저장됐다. [UI-3C 보완 보고서](WORLD_3D_UI3C_REPORT.ko.md) · [PC 조작·저장 결과](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-rest-evidence/legacy-desktop.json) · [세로 터치 조작·저장 결과](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-rest-evidence/legacy-portrait.json)

구형 프로필 11건, 23장 SP·지도 판본 회귀, 31~40장 지도 판본 재시작, 분할 원정 및 지도 기록 8건, 장비 원장 13건을 통과했다. 공용 여정 VM의 도착 검사도 현행 카탈로그 기준으로 수정해 10건을 통과했다. 이 검사는 현재 도착 행을 유지하면서 전장 진입 때 같은 대사가 반복되는지 확인한다. 전체 빌드와 게임 타입 검사도 통과했다.

묶음 명령 npm run test:rest-journey는 별도의 구형 콘텐츠 하네스 tests/journey-content.mjs가 HonroNarrativeCatalogue를 초기화하기 전에 읽어 중단된다. 위의 여정 VM 10건은 수정한 tests/rest-journey.mjs를 직접 실행한 결과다.

## 공통 상호작용과 지도 인계

| 투영 대상 | 기존 동작 |
| --- | --- |
| 동행 몸, 말풍선 | 개인 정비, 선택 대화 |
| 모닥불 | 여정첩 |
| 과녁 | 허공터의 독립 수련 세션과 원래 쉼터 복귀 |
| 산길 이정표 | 출정, 저장 전투 재개와 새 전투 선택 확인 |

기존 버튼에서 동작, 키보드 포커스, 모달과 저장 규칙을 가져왔다. 첫 3D 프레임을 그린 뒤 하단 그룹을 투영 버튼으로 교체한다. 지형이나 렌더러 준비가 실패하면 기존 메뉴와 정비·대화 입력을 쓸 수 있다. 터치 면적은 최소 44×44 CSS px다. [저장 전투가 있는 PC 휴식터](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-rest-evidence/legacy-desktop.webp) · [세로 휴식터](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-rest-evidence/legacy-portrait.webp)

맵 담당의 rest-act1-NN Location, Play Bounds, 배치 영수증을 인계 원천으로 삼았다. 1장 검수 원천은 77112793d9ffcacb75eef8a9d13b6406ad808bd2의 주막 v3 후보와 평상·처마등이다. 검수 브라우저에서 이 원본을 제공하는 방식으로 미술 소유권을 보존했다. 아래 런타임 계약은 맵 제작 브랜치의 인계 자료에 맞춰 정의했다. [맵 담당 인계](https://github.com/sys8994/honro/blob/77112793d9ffcacb75eef8a9d13b6406ad808bd2/game/docs/topview/map-design/act1-map-draft/MR_MAP_HANDOFF.ko.md) · [주막 v3 저작 영수증](https://github.com/sys8994/honro/blob/77112793d9ffcacb75eef8a9d13b6406ad808bd2/topview/evidence/mr-map/01/natural-rework/v3/polished/tavern-art.receipt.json)

- HMAP에는 기존 Location의 id, name, rect, note를 둔다. 이미 결합된 anchors.start는 전투 진입 발점으로 사용한다. 실행용 연결은 기존 campaign.json의 선택 rest에 두고 Note는 저작 기록으로 읽는다.
- rest는 선택 enabled, locationId, center, heading, sockets, objects, camera, departure.route를 받는다. 바닥 좌표는 월드 XY 미터이며 높이는 CTE 지지면에서 계산한다. camera의 eye와 target은 XYZ이며 세로 포즈를 선택할 수 있다. sockets는 자동 오브젝트의 우선 발점이고 objects는 역할을 기존 Doodad ID에 연결한다.
- 역할은 campfire, practice, departure다. 자동 배치는 건조 지지면, 발판과 경사, 기존 소품, 카메라 가림과 터치 영역의 간격을 검사한다. 고정 Doodad를 지정하면 그 모델을 사용한다. 02·10은 공통 휴식터 생성을 건너뛴다. 휴식 메타데이터는 전투 저장의 결합 판본과 독립적으로 읽는다.

## 1장 주막 파일럿

맵 담당의 v3 후보 cte1-f970c597531a8bcd를 사용했다. 약 11.16m의 외곽 길은 설오 발점 (4.0, 38.5, -0.03148)에서 전투 시작점 (11.2, 46.8, 0.18335)로 이어진다. 런타임은 저작한 경유점 사이에서 CTE 접지를 읽는다. 보행은 1.2m/s 기준 약 9.3초이고 짧은 준비 뒤 시작한다. 같은 정적 지형·소품·Three 렌더러와 캔버스를 쓰며 후반 카메라를 전술 구도로 맞춘다. 보행 중에는 전투 인스턴스와 진행 저장을 만들지 않는다. 필요한 리소스 로드가 끝난 뒤 출발하고 기존 캠페인 진입으로 넘긴다. [좌표와 결합 판본](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-rest-evidence/stage01-binding.json)

960×640 PC 정규 보행과 390×844 터치 건너뛰기 모두 같은 캔버스로 (11.2, 46.8, 0.18335)의 1턴에서 만났다. PC Chromium·SwiftShader에서는 출발 표시부터 전투 마운트까지 11.2초, 첫 전투 렌더 확인까지 16.5초였다. 영상의 출발 구간 467프레임을 검사해 화면 95% 이상이 검은 프레임은 0개였다. 소프트웨어 GPU의 첫 전장 프레임 지연은 실제 기기 검수 항목으로 남긴다. [주막 PC](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-rest-evidence/stage01-desktop.webp) · [주막 세로](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-rest-evidence/stage01-portrait.webp) · [산길](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-rest-evidence/stage01-road.webp) · [전장 진입](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-rest-evidence/stage01-entry.webp) · [출발 영상](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-rest-evidence/stage01-departure.webm) · [PC 실측](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-rest-evidence/stage01-desktop.json) · [세로 실측](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-rest-evidence/stage01-portrait.json)

남은 작업은 주모 리그와 필수 대사·음향, 무기를 챙기는 동작과 배웅, 카메라와 발 접지 미술 수락, 승인된 CTE 패킷의 기본 주소 등록이다. 03~09와 09·10 공유 지형 확대는 담당 후보의 캠페인 등록 뒤 검수한다. 모바일은 Chromium 터치 에뮬레이션이다. 이번 검수는 휴식 조작, 상태 저장·재개, 경로와 1턴 진입을 기준으로 삼았다.

## 재현

1. 맵 담당 SHA의 topview/evidence/mr-map/01/natural-rework/v3/polished/에서 final.hmap.json과 tavern-art.receipt.json을 임시 폴더에 가져온다. 같은 SHA의 topview/editable/terrain/doodads.json과 topview/assets/world3d/act1/의 tavern-daybed.glb 및 tavern-eave-lantern.glb도 그 폴더에 둔다.
2. **node topview/tests/prepare_map_rest_01.mjs <임시 폴더>**로 원본과 영수증 판본을 대조하고 검수용 패킷을 생성한다.
3. **python topview/tests/map_rest_01.py '<로컬 주소>/topview/?field=cte2-pilot' <임시 폴더> <결과 폴더>**로 플레이한다. 세로 건너뛰기에는 **--portrait --skip**을 붙인다. 이 테스트 브라우저가 해당 지도와 GLB를 제공한다.
4. 기존 휴식터는 **python topview/tests/ui3c_journey.py '<로컬 주소>/topview/' <결과 폴더>**로 확인한다. PC 로드 실패 검사는 **--extended**, 세로는 **--portrait**다.
