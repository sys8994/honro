# 혼로 MAP-3 파일럿 · 1막 1–3장

- 기준 master `245940c937c62f3cb3c0b783a381595fb0ad48f5`
- 검수한 구현의 마지막 커밋 `6a0124fecaefc7e3b1f1b6e030a9b6bb7f4062ea`
- 작업 브랜치 `codex/map-act1-01-03-v04`
- 설계 원본 [1막 1–3장 상세 설계](ACT1_01_03_MAP2_DETAIL.ko.md)
- 일반 캠페인 진입점 `/topview/`

## 저작과 판본

세 장의 Major 지형, 수면, 계단·비탈·교량, 길, 시작·목표 지점, 배우·증원, Doodad 및 Minor 제어점을 TMJ에 저장했다. 각 장을 Tiled 1.12.2의 JSON 스크립팅 API로 열고 레이어 색을 편집해 다시 저장했다. 같은 파일을 기존 지형 컴파일러가 읽어 전술 지도와 XYZ 표면·충돌 패킷으로 베이크한다.

설계 단위 `(u,v)`는 `(3.2u,3.2v)` m, TMJ는 `(128u,88v)` px, 기존 캠페인 보행 좌표는 `(360u,360v)`다. 새 지도는 Tiled에 수평 발점을 직접 저작하는 `world3dGroundAtlas`를 사용한다. 세계 좌표의 높이는 공통 Major 및 Minor 표면에서 한 번 계산한다. 전투와 렌더의 각 축은 기존 `worldCoordinates` 및 Three.js 어댑터가 변환한다. 이전 연목의 투영 원천에는 기존 52 px Major 보정이 그대로 적용된다.

| 장 | TMJ 프레임 | 수평 외곽 | Major | 초기 적 / 유한 증원 | 대표 연결 | Minor 시드 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 01 연목 고갯길 | 32 × 24 | 51.2 × 38.4 m | L0–2 | 8 / 4 | 11 | 129061 |
| 02 강 건너 상여길 | 48 × 64 | 76.8 × 102.4 m | L0–5 | 12 / 6 | 21 | 129062 |
| 03 서낭나루 | 64 × 40 | 102.4 × 64.0 m | L0–4 | 14 / 4 | 18 | 129063 |

- 연목은 수레터와 두 교량, 북서 수림, 증언을 듣는 산문 아래, 고갯마루를 이었다. 새 맵의 `cart`는 M의 네 슬롯을 하나의 원자적 증원으로 등록한다. `more`와 `witness`는 두 교량에서 합류하는 I 접근에서 확인할 수 있다.
- 상여길은 B–D–F의 L4 엄호 능선, A–C–U–E–G–F 역사면, 중류와 북쪽 하산로, 동안의 약 95m 운구선을 저작했다. 사건의 진행 기준은 가로 좌표에서 실제 운구 경유점으로 이동했다. 상여는 기존 보행 예산을 사용한다. 같은 위치로 보이는 다른 층과 절벽은 상여 도착 및 위협 검사에 반영한다.
- 서낭나루는 강과 소, 목재 잔교, 하역장, 창고 마당, 암릉, P–K 상부 접근을 연결했다. 장승은 `midboss-stage3`의 실제 배우로 유지했다. 장부는 근접 지지면과 접근선 검사 후 기존 상호작용으로 얻는다. 안정화는 원본의 적 행동 종료 두 회 규칙을 적용한다.

### 현장 ID

| 장 | 아군·목표 | 적과 사건 |
| --- | --- | --- |
| 01 | `p-archer` A, `npc-woodcutter` I, `cart` C, `witness` I, `marker-7` K | `foe-*`와 기존 클러스터 ID를 E1–3에 재배열. `watch-1-pine-2-1`은 E2. `cart`가 `cart-wave/0…3`을 소유. |
| 02 | `p-archer` A, `objective` L, `ally-bokman`·`ally-baeksan`·`npc-damheo`·`npc-yeonsil`은 L 주변, `exit` R | `foe-0…5` 및 `-cluster`를 E1–5에 대응. `road-pressure`와 `sniper-seen`이 각 세 슬롯을 소유. `procession-seen`, `right-cliff`, `last-flight` 유지. |
| 03 | `p-archer`·`p-mage` A, `npc-hwigyeom` K, `ledger` I, `midboss-stage3` D | `site-3-patrol-*`와 `map3-ferry-crow`가 일반 13체. E2의 상두꾼 한 체 정예. `dock-beasts/0…3`은 하안·상부 군집을 기존 `dock-beasts` 원자적 사건 한 번으로 입장시킨다. |

공용 원형, 피해·성장 공식, 정상 행동 상한, 원본 내러티브 행과 합류·정산을 사용했다. 신규 편성은 이미 확장된 원본 적 목록에 더하지 않고 대체한다. 특정 역할에 같은 종류의 기존 배우가 있으면 그 배우를 유지하고, 종류가 바뀐 슬롯에는 공용 생성기와 해당 장의 전투 수치를 사용한다.

새 입장과 다시 걷기는 새 XYZ 패킷을 선택한다. 로더는 `tvElevationRevision`으로 이전 연목 Hybrid와 신규 전장을 구분하며, 연목의 이전 평탄 패킷과 2·3장 XY 저장용 지도를 별도로 보관한다. 원래 TMJ는 `*-pre-map3.tmj`에서 다시 열 수 있다. 판본 불일치는 입장 오류로 처리한다.

## 미술

- 1장의 수레, 사당, 석등, 노송, 산문과 두 교량은 현재 공용 모델을 사용했다. 다른 두 장도 같은 지형 재질, 수면 처리, 조명과 인스턴싱을 사용한다. 나루 물길은 서→동 단면으로 처리했다.
- 최신 master의 [ART-A1 계획](../WORLD_3D_ACT1_ASSET_PLAN.ko.md)에 지정된 정상 운구 상여, 민가·창고, 화물, 망루, 깃발의 전용 모델은 기준 작업 트리에 없었다. 검수판에서는 사당 조형을 민가·창고·망루 크기에 맞추고, 수레 조형을 하역 화물의 대역으로 사용했다. 2장 상여와 운구 인력에도 기존 리그를 대역으로 사용했다. 2장 깃발 전용 표현은 미구현이다. 이 상태로 해당 자산의 최종 미술 합격을 판정할 수 없다.
- 장별 평면도는 베이크한 Major, 물, 연결면 및 TMJ 배치를 표시한다. 점선은 상세 설계의 포격 방향이다. 실제 사격 검수 결과는 별도 기록했다. [1장](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-01-03-map3/01-plan.png) · [2장](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-01-03-map3/02-plan.png) · [3장](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-01-03-map3/03-plan.png)

## 검수 범위

시험 장치 데스크톱 Chromium WebGL2, SwiftShader 소프트웨어 GPU. 브라우저 격리 프로필을 사용했다. 정상 입장·UI 입력과 배우의 시작 위치를 조정한 통제 검수를 각 원자료에 구분해 기록했다. 실제 PC·모바일 GPU의 성능은 미측정이다.

### 실제 결과

| 장 | L2+ 육지 비율 | Doodad/교량 항목 | Minor 객체 | 입장 컬러 패스 |
| --- | ---: | ---: | ---: | --- |
| 01 | 20.26% | 101 | 7 | 4인 가시, 38회 / 131,028 tris |
| 02 | 63.15% | 209 | 13 | 1인 가시, 26회 / 153,248 tris |
| 03 | 52.16% | 203 | 7 | 2인 가시, 32회 / 169,497 tris |

수림·암군 면적의 기준 편차는 −3.84/+5.05/+2.46%p다. 입장 수치는 1,180×637 단일 프레임이며 24·48인 및 프레임 간격의 실측치와 구별된다. 집중 표본에서 2장은 사격점 B의 8인 가시 화면이 41회 / 174,848 tris였다. 공간 인스턴스 분할 앞선 2장 입장 표본은 351,255 tris였다. 그림자 초기 베이크는 별도 계측이다. [입장 데이터](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-01-03-map3/runtime-entry.json)

- **01 정상 데스크톱**. 신규 타이틀, 실제 클릭 조준과 발사, 우클릭 이동 및 방어로 5라운드에 승리했다. 첫 산개 HP 76→1, 석교 상판 0.025m, 증언 1.5m, 최종 발점 3m. 실제 보행 누적 약 53.8m. 수레에서 네 증원이 한 번 입장했다. 초기·증원 합계 12체가 살아 있는 상태에서 출구로 이겼고 결과 화면으로 2장 Full 3D에 진입했다. 이후 2장 데스크톱 연속 입력은 검수 스크립트의 비어 있는 이동 누적값 처리 오류로 중단됐다. 두 교량의 통제 보행 10.42/9.90m를 공용 보행·상판 지지로 추가 확인했다. Chromium 터치에서 회전, 이동, 조준, 첫 피격의 예측과 실접촉을 대조했다. [데스크톱](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-01-03-map3/normal-01-to-02.json) · [두 교량](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-01-03-map3/mission-controls.json) · [터치](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-01-03-map3/01-touch.json)
- **02 통제 실탄과 호송**. B/D/F에서 기존 A01을 충전 30%로 실제 발사했다. 각각 산개 HP 128→0, 혼 116→10, 까마귀 79→0이었고 세 건 모두 예측과 최초 실제 접촉의 XYZ가 일치했다. 포인터 연속 충전 입력의 별도 표본에서는 소프트웨어 렌더링에서 목표 충전 구간을 넘겨 빗나갔다. 호송 위협 시 운구 예산 0, 위협 제거 뒤 보행 재개, 동일 XY에서 공중에 있는 상여의 도착 거부, 괴멸 피해로 인한 패배를 실제 판정으로 확인했다. 운구 경유점은 95.05m, 출구 허용 거리까지 실제 지지면을 따라 이동한 통제 표본은 94.02m였다. [포격](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-01-03-map3/02-xyz-focus.json) · [호송](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-01-03-map3/mission-controls.json)
- **03 장부와 선택 교전**. 시작점에서 장부 상호작용을 거부했다. 통제 접근에서 버튼으로 장부를 회수하고 실제 적 행동 종료 0→1→2에 따라 승리 여부가 거짓→거짓→참으로 변했다. 장승 HP 848을 유지한 채 이겼으며 장부 증원 4체가 입장했다. 동일 통제의 전환 버튼 대기는 시간 초과였다. 아래 동일 캠페인에서는 4장 인계까지 확인했다. 별도의 장승 직접 교전에서 설오 A01 848→825, 담허 M01 848→835였고 각각 실제 XYZ와 예측이 일치했다. [장부 안정화](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-01-03-map3/03-settlement.json) · [장승 실발사](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-01-03-map3/mission-controls.json)
- **동일 신규 캠페인 가속 검수**. 정상 타이틀에서 입장한 격리 프로필에서 보행 비용, 사용 가능한 기예, 피격, 파티 상태, 승패, 결과 및 쉼터와 정산을 유지했다. 검수기가 이동·발사와 동일 전투 틱을 빠르게 호출했다. 4/20/5라운드에 1/2/3장을 이기고 원본 4장에 설오와 담허가 입장했다. 2장은 두 증원 사건을 모두 실행해 적 18체 편성을 확인했고 상여 HP 1700으로 도착했다. 5~7R 비교치 및 7~12R 탐색 범위보다 길었다. 95m 운구로와 턴당 최대 약 4.98m의 기존 예산이 주된 편차다. 3장은 설오 장부 회수와 담허의 M01/M03 실제 전투를 기록했다. [43단계 이상 전투·전환 원자료](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-01-03-map3/continuous-01-to-04.json) · [4장 인계](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-01-03-map3/04-continuous-entry.jpg)
- **저장**. 연목 M3.2 기존 비행 중 화살의 ID와 XYZ, 비용, 발점 및 이벤트 기록을 그대로 복원하고 명시적 재도전으로 새 지형을 선택했다. M3.3 Hybrid와 2·3장 구판 XY의 정상 이어하기에서 배우 좌표, HP, 기력, 사격 수 및 저장 판본이 재입장 직전과 일치했다. [M3.2 비행](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-01-03-map3/legacy-in-flight.json) · [M3.3 및 XY](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-01-03-map3/legacy-saves.json)

### 인게임 근거

- 01 [입장](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-01-03-map3/01-normal-entry.jpg) · [수레](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-01-03-map3/01-cart-play.jpg) · [증언](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-01-03-map3/01-witness-play.jpg) · [먼 줌](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-01-03-map3/01-far.jpg)
- 02 [B](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-01-03-map3/02-archerPerch-hit.jpg) · [D](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-01-03-map3/02-overwatchMiddle-hit.jpg) · [F](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-01-03-map3/02-overwatchFerry-hit.jpg) · [먼 줌](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-01-03-map3/02-far.jpg)
- 03 [하역장](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-01-03-map3/03-ferry-final.jpg) · [장부](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-01-03-map3/03-ledger-approach.jpg) · [장승 직접 교전](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-01-03-map3/03-boss-p-archer.jpg) · [먼 줌](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-01-03-map3/03-far.jpg)
- 50초 실제 플레이 편집본은 1장 첫 사격, 석교 이동, 2장 신규 입장을 보여 준다. [MP4](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-01-03-map3/normal-play.mp4)

Tiled 내보내기 포함 저작 검사 21건, Python 고도 4건, Node 공간·탄도·지표·MAP-3 검사 31건을 통과했다. 50개 대표 연결의 런타임 경로, 계단·비탈·교량 중심선의 실제 XYZ 지지면, 초기·증원 발점 고도를 샘플링했다. 1장 바위 차폐의 독립 UI 재현, 2장 두 하산로의 연속 UI 통과, 2·3장 터치, 카메라 모든 외곽 극단 및 24/48인 부하 시험은 남아 있다. [경로와 발점 원자료](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-01-03-map3/geometry.json)

### 재현

```sh
python -m pip install shapely==2.1.2
npm ci --ignore-scripts
npm ci --prefix game --ignore-scripts
python topview/authoring/compile.py --check topview/editable/terrain/yeonmok.tmj topview/editable/terrain/act1-02.tmj topview/editable/terrain/act1-03.tmj
python topview/authoring/bake_contract.py
python topview/tests/test_world3d_elevation.py
node --test topview/tests/map3-pilot.test.mjs topview/tests/world3d-elevation.test.mjs topview/tests/world3d-ballistics.test.mjs topview/tests/world3d-collision.test.mjs topview/tests/world3d-terrain.test.mjs
npm run build
python -m http.server 3000 --bind 127.0.0.1
```

`http://127.0.0.1:3000/topview/`를 격리 프로필에서 연다. 기존 연목 검토판은 `/topview/world3d.html`에서 열 수 있다.

정상 입력으로 2장 체크포인트를 얻고 해당 체크포인트에서 3장까지 공용 전투 틱으로 재생할 수 있다.

```sh
python topview/tests/play_chapter.py --base http://127.0.0.1:3000/topview/ --save-checkpoint /tmp/honro-map3-ch02.json --out /tmp/honro-map3-play
python topview/tests/simulate_campaign.py --base http://127.0.0.1:3000/topview/ --checkpoint /tmp/honro-map3-ch02.json --stop-after 3 --out /tmp/honro-map3-replay
python topview/tests/m33_save.py --base http://127.0.0.1:3000/topview/ --out /tmp/honro-map3-legacy
```

[MAP-3 당시 M3.2 전투 재개 검사](https://github.com/sys8994/honro/blob/dfe391b1da2ee1651ea3f74844f3c9b3a1d68acf/topview/tests/m33_save.py) · [현행 CTE 저장 이행](../WORLD_3D_ACT1_CTE_RELEASE.ko.md)
