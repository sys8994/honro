# 혼로 MAP-3 · 1막 4–10장 제작 및 검수

[1–3장 파일럿 보고서](ACT1_01_03_MAP3_REPORT.ko.md) · [4–10장 상세 설계](ACT1_04_10_MAP2_DETAIL.ko.md) · [공간 부록](ACT1_04_10_V04_GEOMETRY.ko.md) · [ART-A1 카탈로그](https://github.com/sys8994/honro/blob/e63f395c21eed87ed6082489ff06beefd0d698b1/game/docs/topview/ACT1_3D_ASSET_CATALOG.ko.md)

작업 브랜치는 `codex/map-act1-04-10-v04`다. 시작점은 master `d6b4e82fc`와 파일럿 `d625765d7`이다. 갱신된 설계와 M3.5·VFX 계획 문서를 포함하는 master `74cf6f85d`를 작업 브랜치로 가져왔다. 전장 저작과 게임 연결은 `b70403e97`, 절벽 이음부 보정은 `d9ef8f6aa`, 파일럿의 표시 자산 보정은 `a71e57a96`, 사격턱과 구조전 보정은 `f1dc028be`다. 이 작업은 해당 브랜치에만 푸시했다.

## 최종 검수 범위와 결과

최종 사용자 지시에 따라 각 장을 승리할 때까지 반복하던 검수를 중단했다. 수락 기준은 04–10의 실제 XYZ 입장과 경로·계단·비탈·교량·호송의 이동 가능 여부다. 승패·전투·캠페인 기록은 지시가 바뀌기 전에 이미 확보한 증거다.

- **01–06 정상 여정 기록**. 실제 타이틀에서 시작한 플레이에서 승리까지 4·20·5·9·8·12라운드가 걸렸다. 06에서 운반대는 체력 1,127로 도착했고 이어 07에 입장했다. 이후 H 사격턱과 07의 교전 활성화 보정이 들어간 재검수에서는 01–05 승리와 06 호송 진행까지 관찰했다. [진입·정산 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/campaign-boundaries.json) · [06 승리 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/06-normal-won.jpg)
- **07–10 이동 검수**. 전장의 모든 저작 경로 구간과 연결로의 지지면을 검사했다. 호송 경로는 배우의 실제 반경으로 검사했다. 07의 조기 교전으로 주민이 사망한 사례와 수정한 활성화 규칙의 회귀 검사를 남겼다. 08의 상여와 10의 소단은 통제 장면에서 실제 지지면을 따라 목적지에 도착했다. 최종 판본의 07–10 정상 연속 클리어는 미측정이다. [07 수정 전 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/07-before-activation-fix.json) · 전장·이동 회귀 검사(당시 로컬 로그, 현재 트리 미포함)
- **막 경계**. 별도 10장 검수의 실제 승리·엔딩 저장을 기존 전체 캠페인 실행판에 이관해 소단과 11장에 입장했다. 탑뷰 실행판에서는 1막 엔딩 뒤 타이틀에 돌아왔다. [이관 기록](evidence/act1-04-10-map3/act2-handoff.json) · [11장 진입 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/11-handoff.jpg)
- **빌드와 저장**. 표준 빌드와 Node 회귀 34건을 통과했다. 이전 04 XY 저장의 위치·배우를 유지하고 재도전에서 XYZ를 선택하는 동작과 05 의식 중 이어하기를 확인했다. 표준 빌드(당시 로컬 로그, 현재 트리 미포함) · [저장 호환](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/save-continue.json)

## 저작과 실행

Tiled 1.12.2에서 7개 TMJ를 저장했다. 기존 오브젝트 레이어를 이용해 기준면, 수계, 연결로, Minor, 소품, 배우와 증원 소켓을 저작했다. `*-map3.json` 및 `*-world3d-map3.json`은 같은 TMJ에서 생성된다. 정상 신규 입장과 재도전은 XYZ 패킷을 선택한다. 역대 지도와 저장 호환용 소스는 `*-pre-map3.tmj`에 있다.

| 장 | Tiled | 전장 m | 최고 Major | 길 | 계단·비탈 | 교량·파손 단편 | 초기 + 유한 적 |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: |
| 04 | 56×44 | 89.6×70.4 | L4 | 16 | 8 | 0 | 14 + 12 |
| 05 | 64×56 | 102.4×89.6 | L11 | 20 | 22 | 2 | 16 + 8 |
| 06 | 76×44 | 121.6×70.4 | L5 | 18 | 15 | 3 | 21 + 9 |
| 07 | 52×72 | 83.2×115.2 | L7 | 24 | 22 | 3 | 22 + 8 |
| 08 | 80×60 | 128×96 | L5 | 26 | 20 | 0 | 37 + 12 |
| 09 | 48×56 | 76.8×89.6 | L6 | 20 | 19 | 0 | 24 + 8 |
| 10 | 72×64 | 115.2×102.4 | L6 | 31 | 25 | 0 | 17 + 23 |

[장별 실제 발점·편성 및 패킷 수치](evidence/act1-04-10-map3/tiled-world-contracts.json)

## 주요 판정

- **04**. 중앙 피란문과 동서 방어턱, 양측 회차, 후방 대피마당을 구성했다. `objective`가 피란문의 체력과 파괴를 소유한다. `siege-0`·`siege-mid`·`siege-1`은 3·5·7라운드에 각각 네 체가 들어온다. 독립 플레이에서 8회의 방어 뒤 9라운드 승리, 통제 검수에서 마지막 방어 전 승리 거부와 문 파괴 실패를 확인했다.
- **05**. 9.50m 폭의 경사진 낙수, 15m 낙차, L10 상류와 L0 소를 연결했다. 바위 굴은 L3에 발점과 측벽·천장·깊이를 갖는다. 주박목은 설계의 L 좌표에서 1.18m 굴 안쪽으로 옮겼으며 높이 4.50m를 유지했다. H의 발점을 같은 L3에서 2.12m 이동하고 틈을 3.86m로 넓혀 G와 H 모두에서 사격이 가능하게 했다. `receiver-5`의 의식이 연출과 충돌 패킷에서 같은 틈을 연다.
- **06**. L4 양쪽 파손 교량과 L0 하류 석교를 각각 저작했다. C→I→J→T→H→K→L의 운반로에 교각귀와 부상자 상호작용을 연결했다. 통제 검수에서는 접촉 구조, 교각귀 생존 중 승리 거부, 운반대 손실, 구조와 실제 쉼터 도착 및 교각귀 제압 후 승리를 확인했다.
- **07**. 세 주민의 고유 배우와 기존 2/3/2 차단병 ID를 유지했다. 판정에 지지면의 높이와 실제 차폐를 적용했다. 연속 플레이에서 현장에 도착하기 전에 주민 스스로 인근 적을 활성화해 사망에 이르는 문제를 재현했다. 07의 활성화와 교전 후보는 동행·기타 아군의 접근으로 결정하도록 고쳤다. 활성화된 적의 주민 공격·사망과 구조 차단은 기존 판정을 사용한다. 통제 검수에서 각 주민의 구조 거부, 차단병 제압 후 구조, 주민 사망 실패, 두 번의 완료 적 구간 뒤 승리를 확인했다.
- **08**. `s8-0`부터 `s8-35`까지 기존 종족·정예·전투 값과 상여 본체를 사용한다. 두 결박의 기존 HP와 F→G→H→I의 연속 지지면을 연결했다. 통제 검수에서 살아 있는 초기 점유자가 경로를 막고, 길을 비우면 상여가 6m 지지면에서 1.5m 회차면까지 실제로 이동했다. 결박 두 개와 본체 제압을 모두 승리 조건으로 사용한다. 증원은 기존 예고와 기회 소유자가 네 체씩 처리한다. 예고의 종족과 표시 좌표를 Tiled 편성과 발점에 맞췄다.
- **09**. 기존 두 받이진과 소단의 거점을 복원했다. 서쪽 진을 위협이 점유할 때 설치가 거부되고 제압 후 두 진이 설치됐다. 바람 0과 현행 정착 판정을 확인했다.
- **10**. 공통 마당에서 동쪽 전각과 두 퇴로를 확장했다. J–V의 첫 비탈은 공유 경계 동쪽으로 옮겼고 N–AA는 L1 골짜기를 따른다. 기존 `sodan-binding`과 같은 소단 배우의 협력 전환을 사용한다. 첫 파동은 서쪽 지상 4체와 동쪽 외문 밖 비행 4체다. 후속 슬롯은 완료 적 구간 1·3·5에 각각 최대 6·6·3체로 예약된다. 통제 검수에서는 양 진 계승, 바깥 주박 판정, 소단 보호 실패, 6회 보호, 세 사람만 도착했을 때 진행 유지, 네 사람의 외문 도착과 승리를 확인했다.

09·10에서 공유한 Major 분포와 수계의 공유 영역 대칭차 면적은 0㎡였다. 공통 Minor seed는 `129069`다. 같은 이름의 18개 제어 영역 및 279개 소품 인스턴스가 일치한다. 우물·두 진·신수 의식 좌표와 XYZ 지지면도 대조했다.

## 집중 플레이 검수

| 장 | 실제 조작과 판정 | 기록 |
| --- | --- | --- |
| 04 | 서쪽과 동쪽 엄호점에서 23.98m와 18.81m를 실제 평사로 명중해 63·77 피해를 줬다. 별도 정상 방어에서 세 파동을 받고 8회 적 구간을 지나 문 체력 3,600으로 승리했다. | [사격](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/04-aim-proof.json) · [정상 방어](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/04-defense.json) · [승패 반례](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/04-mission-control.json) |
| 05 | G와 H에서 각각 74.89°와 151.45°, 충전 65%의 동일 평사를 열린 상태와 닫힌 상태에 쐈다. 두 발점 모두 닫혔을 때 `waterfall-window`에 닿아 피해가 0이었다. 담허가 떠났다가 다시 의식한 뒤에는 두 발점 모두 목표 체력 320→240을 기록했다. | [G 비교](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/05-waterfall-control.json) · [H 비교](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/05-h-waterfall-control.json) · [닫힘](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/05-closed-control.jpg) · [열림](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/05-open-control.jpg) · [착탄](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/05-impact-control.jpg) |
| 06 | 실제 호송 중 교각귀가 11번째 구간에서 길을 막았다. 이어 제압하고 하류 길을 지나 17번째 구간의 쉼터에 도착했다. 통제 기록에는 교각귀 생존 및 운반대 파괴 시 판정이 있다. | [실제 지지면과 발점](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/06-motion.json) · [호송 반례](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/06-mission-control.json) |
| 07 | 각 집결지의 차단병을 제압한 뒤 구조할 수 있었다. 두 가지 순서와 세 주민 생존, 적 정착 구간 2회 및 주민 사망 시 실패를 확인했다. | [기본 순서](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/07-mission-control.json) · [역순](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/07-alternate-control.json) |
| 08 | 두 사격점의 평사는 실제 두 결박에 83·80 피해를 줬다. 양 순서와 살아 있는 초기 방해자를 확인했다. 통제 검수에서 71.52m 상여 경로의 점유를 해소한 뒤 전신이 F에서 I까지 지지면을 따라 내려갔다. | [사격](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/08-aim-proof.json) · [결박과 점유](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/08-mission-control.json) · [역순](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/08-alternate-control.json) · [이동 좌표](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/08-motion.json) |
| 09 | 위협 점유 상태에서는 설치가 막혔고, 제압 뒤 양 진을 두 순서로 설치했다. 바람은 0으로 수렴했다. | [진터 점유](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/09-mission-control.json) · [역순](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/09-alternate-control.json) |
| 10 | L에서 외곽 주박까지 17.31m 평사로 83 피해를 줬다. 서쪽 4체·동쪽 4체의 첫 파동과 협력, 6회 보호, 같은 소단이 L1 지지면을 따라 걸어 외문에 들어가는 장면을 기록했다. 독립 통제에서는 8·6·6·3체 모두의 실제 진입 발점을 기록했다. | [사격](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/10-aim-proof.json) · [협력·호위 반례](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/10-mission-control.json) · [파동 23체](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/10-alternate-control.json) · [철수 좌표](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/10-motion.json) |

05·06의 자유 카메라에서 절벽 이음 사이로 배경이 노출됐다. 양쪽 고도와 접합하는 좁은 면을 표시·물리 패킷에 함께 생성했다. 06의 동일 카메라 검사용 광선에서 이전에 빠졌던 7개가 모두 실제 암벽에 닿았다. [접합 회귀 검사](https://github.com/sys8994/honro/blob/44424c083cd3664c15bc21e29cffa67f4ff52626/topview/tests/map3-act1-extension.test.mjs)

## 미술과 성능

ART-A1 완료 SHA `e63f395c21eed87ed6082489ff06beefd0d698b1`의 GLB 32개와 수피 자료를 선별 인계했다. 해당 전장 소품과 배우는 지도에 기록된 모델 ID로 불러오며 A01 연결로 장식은 실제 상판과 단계에 붙는다. 표시 자산의 회전·스케일은 현재 등록부와 동일 배치에서 계산한다.

- **01–03**. 파일럿의 관목 21·45·41개를 비충돌 고사리·산풀로 교체하고 4·15·13개 연결로에 A01 마감을 붙였다. 항법 ID·배우와 증원 좌표, 물리 표면·충돌 패킷은 파일럿과 일치한다. 파일럿의 구조물과 02의 움직이는 상여는 기존 모델을 유지한다. [물리 대조](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/pilot-art-compatibility.json) · [01](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/01-entry.jpg) · [02](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/02-entry.jpg) · [03](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/03-entry.jpg)
- **연결로**. `natural`, `bedrock`, `stone-stair`, `timber` 네 외형을 기존 Connector에 연결했다. 유효 폭과 경사 및 단 높이는 지형이 소유한다.
- **산세**. `bedrock-slab`, `fern`, `mountain-grass`, `cut-log`, `deadfall`, `jangseung-quiet`를 기존 수림·암군·경계 배치에 섞었다. 잎과 풀은 시각 전용이며 차폐 소품은 실제 충돌 형상을 사용한다.
- **정착지**. `hut`, `shed`, `cargo`, `cargo_crate`, `cargo_basket`, `cargo_sack`, `lookout`, `palisade`, `guardtree`, `well`을 사용했다. 04 피란문은 `refuge_gate`, 06의 파손 상판은 `broken_pier`, 기존 부상자 배우는 `field_stretcher`로 표시한다. 05·10 주박은 `binding_wood`, 08 결박은 `binding_post`, 움직이는 상여는 기존 `empty_bier` 스킨이다.
- 04–10 전체 정적 인스턴스는 190·339·280·301·370·279·470개, ART-A1 정적 모델은 78·118·102·113·142·104·174개다. 일반 장승과 적 장승, 장식과 기능성 목표는 각각 독립 배치다. 이번 배치에서 사용한 ID와 교체 가능한 제작군을 수량으로 남겼다. [장별 모델·마감·기능 배우](evidence/act1-04-10-map3/art-a1-instances.json)
- 큰 건물과 차폐 소품은 실모델의 원점, 발점 축척, 회전과 실제 차폐 윤곽을 대응시켰다. 06 파손 상판은 중심 대신 육지 쪽 시작점을 기준으로 실제 상판과 장선을 맞췄다. 02의 `funeral_bier` 4개 멜채 소켓, 03의 선택 잔교 실모델, 일부 의식 및 물류 장식 후보의 밀도는 기존 표시와 배치를 유지했다.

검수 장비는 Chromium의 ANGLE Vulkan SwiftShader다. 기본 입장과 전체 지도 카메라의 대표 샘플을 비교했다. CPU 제출 시간은 단일 프레임 표본이다. 08 기본 입장 샘플에는 모델 초기화 시점이 포함된다.

| 장 | 지형 패킷 | 기본 카메라 삼각형 / 드로 / 가시 배우 / 제출 | 전체 전장 삼각형 / 드로 / 가시 배우 / 제출 |
| --- | ---: | ---: | ---: |
| 05 | 35.20 MB | 268,471 / 42 / 4 / 38.1 ms | 590,176 / 269 / 17 / 30.8 ms |
| 08 | 34.66 MB | 189,087 / 22 / 3 / 350.8 ms | 636,883 / 346 / 35 / 37.5 ms |
| 10 | 40.48 MB | 292,431 / 59 / 3 / 38.8 ms | 852,173 / 418 / 19 / 71.0 ms |

실기 모바일 GPU 프레임과 부하는 미측정이다. [05 재현값](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/05-render.json) · [08 재현값](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/08-render.json) · [10 재현값](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/10-render.json)

## 화면과 영상

입장과 세부 사진은 정상 조명과 안개를 사용했다. 전체 전장 사진에는 전장 끝까지 구조를 읽을 수 있도록 검수용 안개 거리를 사용했다. 네 편의 영상은 최종 지형 패킷을 사용한 실제 엔진의 통제 작동 장면이며 무음이다. 05와 10의 터치 검수는 에뮬레이션에서 실제 입력 이벤트로 이동, 발사와 이어하기를 확인했다. [터치 입력 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/touch.json)

| 장 | 기본·전체 | 핵심 구역 | 대표 영상 |
| --- | --- | --- | --- |
| 04 | [입장](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/04-entry.jpg) · [전체](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/04-overview.jpg) | [피란문](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/04-gate.jpg) · [서쪽 엄호턱](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/04-west.jpg) | · |
| 05 | [입장](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/05-entry.jpg) · [전체](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/05-overview.jpg) | [낙수와 소](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/05-cataract.jpg) · [상류](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/05-upper-river.jpg) | [의식과 탄도](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/05-gameplay.mp4) |
| 06 | [입장](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/06-entry.jpg) · [전체](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/06-overview.jpg) | [파손 교대](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/06-broken-abutments.jpg) · [하류 석교](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/06-lower-bridge.jpg) · [쉼터](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/06-shelter.jpg) | [운반대](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/06-gameplay.mp4) |
| 07 | [입장](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/07-entry.jpg) · [전체](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/07-overview.jpg) | [아랫마을](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/07-lower-homes.jpg) · [동쪽 마을](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/07-east-homes.jpg) · [윗마을](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/07-upper-homes.jpg) | · |
| 08 | [입장](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/08-entry.jpg) · [전체](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/08-overview.jpg) | [서쪽 곡창](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/08-west-warehouse.jpg) · [동쪽 창고](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/08-east-warehouse.jpg) · [상여길](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/08-bier-road.jpg) | [상여 이동](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/08-gameplay.mp4) |
| 09 | [입장](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/09-entry.jpg) · [전체](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/09-overview.jpg) | [공유 당마당](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/09-shared-shrine.jpg) · [우물](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/09-drinking-yard.jpg) | · |
| 10 | [입장](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/10-entry.jpg) · [전체](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/10-overview.jpg) | [공유 당마당](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/10-shared-shrine.jpg) · [외곽 주박](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/10-outer-binding.jpg) · [동쪽 외문](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/10-east-exit.jpg) | [소단과 철수](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/10-gameplay.mp4) |

## 재현

루트에서 다음 명령을 실행한다. 브라우저의 `/topview/`에서 정상 캠페인을 시작한다.

```sh
npm ci --ignore-scripts
npm ci --prefix game --ignore-scripts
npm run build
node --test topview/tests/map3-pilot.test.mjs topview/tests/map3-act1-extension.test.mjs topview/tests/world3d*.test.mjs
python topview/tests/test_world3d_elevation.py
TILED=/path/to/tiled python topview/tests/test_terrain_authoring.py
python -m http.server 8785 --bind 127.0.0.1
```

Tiled 1.12.2, Node 24.22.3, Python 3.12, Shapely 2.1.2와 GEOS 3.13.1로 검증했다. 브라우저 자동 플레이는 실제 이동 예산, 조준·실탄, 적 구간, 입장과 결과 화면을 사용한다. 통제 검수는 사례를 직접 재현하기 위해 초기 발점과 일부 행동 경계를 설정한 별도 기록이다.
