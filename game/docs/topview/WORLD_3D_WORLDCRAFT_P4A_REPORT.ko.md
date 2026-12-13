# WORLDCRAFT Phase 4A — 1막 5장 폭포 틈의 한 발

2026-12-13 · [상위 기획](WORLD_3D_WORLDCRAFT_PLAN.ko.md) · [제작 SOP §9](WORLD_3D_MAP_DRAFT_SOP.ko.md#9-worldcraft--입체-세계-설계-우선-2026-12-12-사용자-결정-8을-상위에서-대체) · [Phase 3](WORLD_3D_WORLDCRAFT_P3_REPORT.ko.md) · [표면 적용](WORLD_3D_WORLDCRAFT_SURFACE_REPORT.ko.md)

## 1. 네 번 떨어지는 물

산정의 작은 못(88 m)에서 시작한 물이 소(54 m), 걸린 못(26 m), 윗못(15 m)을 거쳐 제의가 벌어지는 소(0 m)로 떨어진다. 낙차는 34·28·11·15 m로 고르지 않다. 가장 긴 두 폭포는 서로 크기가 다른 화강암 문설주 사이로 떨어지고, 동쪽 문설주는 물 쪽으로 기운다. 소를 빠져나간 물은 좁은 협곡을 지나 지도 동남쪽 44 m 낭떠러지 밖으로 사라진다.

기존 전장(아래쪽 폭포, 물막 뒤 공동, 소, 서쪽 저지대와 쉼터)은 좌표와 형상을 그대로 두었다. 그 위와 바깥으로 산을 쌓았다. 격자는 100×99에서 152×159로 북·동·남으로 넓혔고 기존 월드 좌표는 바뀌지 않는다.

- [정식 HMAP](../../../topview/editable/cte/act1-05/final.hmap.json) · [사건·배치 원천](../../../topview/editable/cte/act1-05/campaign.json)(변경 없음) · [조형 과정](../../../topview/editable/cte/act1-05/worldcraft.mjs) · [출고 패킷](../../../topview/data/cte-act1-05-world3d.json.gz)
- 조형 과정은 `node topview/editable/cte/act1-05/worldcraft.mjs <기준 HMAP> <출력>`으로 다시 실행한다. 기준 HMAP은 `6e4ad20`의 05장 `final.hmap.json`(SHA-256 `3951d11f…d71560`)이다. 저장된 HMAP이 정본이고 스크립트는 제작 이력이다.

## 2. 전장 구성

| 요소 | 내용 |
|---|---|
| 수계 | 수역 5개(`sky-tarn` 88, `pot-pool` 54, `hanging-pool` 26, `upper-pool` 15, `deep-receiver` 0). 못의 실제 셀만 저작하고 계류·낙수·아래 수역 연결은 공용 자동 수문이 만든다. 수문 진단 0건 |
| 암체 | 박힌 암체 16개(문설주 2, 산정 암벽과 암봉, 물막 위 처마, 협곡 문과 상인방 등)와 원경 봉우리 10개. 젖은 문설주는 `rock-wet`, 처마와 선반은 판상 풍화 |
| 공동 | 물막 뒤 제의 공동(기존 `campaign.grotto`, 벼랑 쐐기 위치 유지). 소 동쪽 기슭의 관통 석굴 `veil-passage`(X3 영역, 실제 바닥과 천장) |
| 가장자리 | 동·남쪽은 44 m 낭떠러지와 심연(`valleyDepth` 70), 북·서쪽은 100 m급 능선. `playBounds` [5,−52,112,82] |
| 식생 | 암반 턱의 소나무, 물가의 고사리와 씻긴 돌. 기존 저지대 식생 유지. 폭포 앞과 문설주 주변은 비움 |
| 안개 | `environment.airReach` 1.7. 위쪽 두 폭포가 실루엣으로 남는다 |

**보존.** `cliff-cleat`/`cleat`, `shotGap`, `shoreShot`, `upperShot`, `receiver`, `receiver-5`, `ritualEast`, `ritualWest`, `waterfallFoot`, `basin` 등 캠페인 앵커 24개와 배우·증원 자리 전부가 기존 좌표에서 엄격 빌드를 통과했다. 물막 통과 기믹(`waterfall-window`), 대사·컷씬·목표, `rest-act1-05`, 등장 인물(설오·담허)은 수정하지 않았다. 실제 게임에서 23명의 초기 배치와 벼랑 쐐기의 공동 안 위치를 확인했다.

## 3. 공용 기술 변경

1. **제의 공동과 입체 지형의 공존** ([map.mjs](../../../topview/src/cte/map.mjs)). 이전에는 `campaign.grotto`가 있는 지도에 암체나 X3 영역을 둘 수 없었다. 이제 함께 쓴다. 암체 면과 영역은 공동의 XY에서 한 칸 이상 떨어져야 하고, 어기면 컴파일 오류다.
2. **높이별 수심** ([movement.mjs](../../../topview/src/cte/movement.mjs) `waterDepth`). 같은 XY의 가장 높은 수면만 보던 판정을, 그 물이 실제로 놓인 바닥에만 적용하도록 고쳤다. 윗못(15 m) 아래 공동 바닥(5.2 m)은 수심 0이다. 윗못 처마 밑의 소는 소 자신의 수심을 갖는다. 이전 판정으로는 각각 9 m, 17 m 물속이었다.
3. **원경 안개 거리** ([world3d-light.mjs](../../../topview/src/world3d-light.mjs)). `environment.airReach`(1~3)가 안개 끝 거리만 늘린다. 지정하지 않은 장은 그대로다.
4. **습윤과 암질 분리** ([environment-catalog.mjs](../../../topview/src/cte/environment-catalog.mjs)). `rock-wet`의 기본 결 `flowstone-eroded`를 없앴다. 젖은 암반은 색·거칠기만 바뀌고 면군은 키트 문맥(암벽·암봉은 수직 절리, 선반은 판상), 문맥이 없으면 화강암 면군을 따른다. 유석형은 직접 지정할 때만 쓴다. 새 재질 체계는 만들지 않았다.
5. **초상화 대체 경로** ([portraits.js](../../../shared/runtime/portraits.js)). Full 3D 장면에는 2D 인물 그리기 함수가 없어 승인 초상화가 없는 화자에서 `scene.unit is not a function`이 났다. 그 경우 예외 없이 빈 틀을 유지한다.

검토했으나 넣지 않은 것: 물 밑을 지나는 X3 영역. 낙수는 모두 명시 절벽 위에 있고 X3 영역은 절벽 ±1칸을 쓸 수 없어 05장에 쓸 자리가 없었다. 필요한 장이 나오면 그때 다룬다.

## 4. 다른 장에 미친 영향

- `rock-wet` 기본 결 변경으로 젖은 암반을 칠한 01(32칸)·02(12칸)·03(29칸)·07(15칸)·09(8칸)·10(8칸)장의 지형 판본이 바뀌어 패킷을 다시 냈다. 05장을 포함한 이 장들에서 전투 도중 저장한 판은 기존의 명시적 전투 재시작 절차를 탄다. 성장·SP·장착·완료 기록은 보존된다. 09·10장은 Phase 4B의 성소 지도(`cdb623e`) 위에서 다시 냈다(`cte1-43c272380ec2fc08`, `cte1-257963436e80149d`). 01장의 이전 판본 저장 호환 예외(`battleSaveCompatibility`)는 판본이 바뀌어 더는 적용되지 않는다.
- 02장 `road-pressure` 3턴, `sniper-seen` 5턴은 2026-12-13 사용자 요청으로 진행 템포를 줄인 값(`2af9ec7`)이다. 브리프 6.1의 복원 대상에서 제외하고 현행 값을 유지했다.
- 06장 패킷, 타이틀 패킷, `index.html`의 Linux 빌드 편차는 되돌렸다.

## 5. 검증과 성능

- `npm run typecheck`, `npm run build` 통과. `node --test topview/tests/*.test.mjs` 기준판 `6e4ad20` 810/825, 작업판 815/829(전용 검사 4건 포함). 실패 14건은 모두 기준판 실패 15건에 들어 있는 이름이다(교량·경사 맞춤, 전장 경계, 04장 연출 등). 이번에 고치지 않았다.
- [전용 검사](../../../topview/tests/worldcraft-p4a.test.mjs): 수역 높이와 낙수 연결, 공동·암체·석굴 공존, 높이별 수심, 습윤 기본 결.
- 성능 표본 `node --expose-gc topview/tests/cte-x6-bench.mjs 05`: 컴파일 2.9초, 충돌 삼각형 287,574, gzip 9.0 MB(06장 8.3 MB), JSON 파싱 342 ms, 충돌 색인 887 ms, 단일 지지면 6.1 μs, 시야선 303 μs, 60분할 호 443 μs. 출발→제의 자리 안내 탐색 350 ms, 재탐색 18 ms.
- 실제 게임(SwiftShader): 기본 전술 화면 약 50만 삼각형, 폭포 조망 115회·56만, 전체 조망 217회·78만. JS 힙 약 451 MB(06장 488 MB). 06장과 같은 수준이라 별도 최적화는 하지 않았다. GPU 완료 시간과 실기 체감은 측정하지 않았다.
- 전장 판본 `cte1-1a080abf4d8a5a25`, 바인딩 `cte-act1-71e96be761a27cdc`. HMAP SHA-256 `13f6af84…a745c5`, gzip SHA-256 `176b8628…c90bca`.

## 6. 남은 것

- 미술·분위기, 전투 흐름과 난이도, 실기 성능은 사용자 플레이로 넘긴다. 전 장 클리어는 반복하지 않았다.
- 위쪽 세 단은 걸어서 오르는 길을 만들지 않았다. 축지·도약으로 닿으면 정상 지형으로 동작한다.
- 관통 석굴은 작고 어둡다. 쓰임새가 약하면 크기와 위치를 다시 잡는다.
- 원시 캡처는 Git에 넣지 않았다. 전달 화면은 실제 게임 WebGL 렌더이며 기본 전술만 HUD를 포함한다.
