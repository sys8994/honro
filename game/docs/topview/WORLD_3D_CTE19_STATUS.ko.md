# CTE 에디터·수계 · 역사 측정과 재현 원자료

> 현재 기능/조작/이행은 [에디터 정본](WORLD_3D_CTE19_PLAN.ko.md)과 CTE-Q/HPX를 따른다. 아래는 각 고정판의 실제 표본·한계이며 옛브랜치 착수/공개 편집기 주소·고정35°/구판패킷 실행 유지의 현행 지시가 아니다.

기획 `5decc387`과 CTE1.8 완료 `afe0f5d1`을 `7d4a379`에서 통합했다. 이 통합본을 개선 전 기준으로 사용했다. 구현은 `3f142cb`에 기록했다. 후속 마스터 문서 `e6d770e`도 작업 브랜치에 통합했다. 검토 브랜치는 `codex/cte19-terrain-water-polish`다. [CTE1.9 기획](WORLD_3D_CTE19_PLAN.ko.md) · [선행 측정](#선행-지형-저작-측정)

## 실행과 조작

1. 검토 브랜치의 저장소 루트에서 `python -m http.server 3000`을 실행하고 [맵에디터](http://localhost:3000/topview/editor/)를 연다.
2. 새 지도는 곡선 물가를 기본으로 사용한다. 기존 CTE1.8 지도에서 **도구 → 자동 수계 설정 → 흐르는 물 가장자리 → 곡선 물가 (CTE1.9)**를 고르고 **3D 미리보기**를 확인한 뒤 적용한다. 같은 설정에서 CTE1.8 물 표면을 선택할 수 있다. 이전에 저장한 지도는 저장할 때 지정된 판본을 그대로 읽는다.
3. **지형 → 수역 → 물 채우기**로 상류 수위를 지정하고, 고도 브러시로 낮춘 둑에 물길을 만든다. 물이 있는 지도에서 고도 획을 끄는 동안 노란 범위를 표시하며, 마우스를 놓으면 정확한 지형과 수계를 갱신한다. **Ctrl+Z**는 원인 획과 그 획에서 생긴 물받이를 함께 되돌린다.
4. **구조물**에서 교량·계단·경사로를 고르고 폭과 필요한 높이차를 입력한다. 각도는 기본 **자유**, 보조 옵션은 **8방향(45°)**과 **16방향(22.5°)**이다. 두 점을 차례로 지정한다. 격자 밖의 세밀한 지점을 고르려면 상단 위치 스냅을 끈다. 계단·경사로는 높은 쪽부터 고른다. 팔레트 미리보기에 방향·길이·폭과 접합 가능 여부가 표시된다.
5. **C** 시점 모드에서 왼쪽 드래그는 회전, 우클릭 드래그는 패닝이다. **F5**에서 현재 지도를 실제 전장으로 연다.

## 구현 결과

- **물길 경계와 물가**. 공유 물 가장자리의 겹치는 구간을 빼고 노출된 물가를 찾는다. 자유 외곽의 볼록한 굴곡을 제한된 곡선으로 안쪽에서 다듬고 해당 구간의 삼각면만 다시 만든다. 실제 섬·절벽·void·입술과 수역/폭포 접합을 고정한다. 같은 파생 메시에서 표시·피킹·수심·깊은 물·탄착을 계산한다. 산지 예제는 24곳을 다듬었고 최대 이동은 0.084m였다. 흐르는 면적은 46.674m²에서 46.651m²로 줄었다. 유출 폭 2.653483m와 기존 수위 11.5m·1.3m는 그대로였다.
- **유속·거품·낙수**. 연결된 물길의 중복 정점에서 방향·유속·난류와 렌더 법선을 보간하고, 서로 반대인 방향은 주요 유입 방향 기준으로 처리한다. 경사면을 따르는 속도를 월드 XY 이동으로 투영해 거품과 흰 줄기의 텍스처를 하류로 보낸다. 시간 위상이 바뀔 때 두 샘플을 교차 페이드한다. 물가에서는 수심과 외곽까지 거리에 따라 바닥을 드러내고, 실제 연결된 호안의 얇은 띠만 어둡고 조금 매끈하게 처리한다. 자유 낙수는 기존 입술과 착수 위치에서 밀도와 굵기가 다른 물줄기를 떨어뜨리고, 이웃한 착수 구간의 거품과 제한된 물보라를 합친다.
- **구조물**. 기존 판정에 맞는 시작·끝점은 바로 사용하고, 조형이 필요한 경우 회전된 실제 폭과 삼각면이 겹치는 범위에서 진입면을 잇는다. 교량의 바닥과 상판 사이 실제 수계 여유를 검사한다. 기존 자동 수계의 유출구와 하류 연결을 보호하며, 고도 조정과 구조물 저장은 한 편집으로 기록한다.
- **8방향 재질**. 기존 작은 재질 텍스처에 연결 이웃 정보를 담았다. 연결된 최대 8개 이웃의 거리 가중치와 낮은 강도의 월드 좌표 변화를 섞고, 같은 가중치를 색·법선·거칠기에 적용한다. 절벽과 void의 연결 차단을 유지한다. 단일 재질 내부에서는 ID 텍스처를 한 번 읽는다.
- **편집 응답**. 초안 컴파일 시 지형 높이·수역·경계를 값으로 비교해 자동 수계와 충돌 인덱스를 재사용한다. 재질 변경에서는 수계 추적을 생략하고 일반 배치·위치 변경에서는 충돌 인덱스와 표시 메시를 재사용한다. 물만 있는 장면은 자동 낙수까지 넣은 뒤 충돌 인덱스를 한 번 만든다. 여러 입력이 이어지는 고도 획은 마우스를 놓을 때 최종 물리를 확정한다. F5와 CLI는 최신 원천에서 엄격하게 다시 컴파일한다.

## 화면과 영상

전후는 CTE1.8에서 저장한 산지 계류와 다단 폭포 JSON을 사용했다. 개선본에서는 수계 판본만 2로 지정했다. 카메라 포즈, 조명, 화면 크기를 대응시켰다.

- [산지 시작 지도](../../../topview/evidence/cte18/mountain-stream.hmap.json) · [산지 편집 완료 지도](../../../topview/evidence/cte18/stream-edited.hmap.json)
- [다단 시작 지도](../../../topview/evidence/cte18/terrace-gates.hmap.json) · [다단 편집 완료 지도](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte18/terrace-edited.hmap.json) · [마른 물받이](../../../topview/evidence/cte18/dry-catch.hmap.json)
- [재질 경계 전후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte19/contextual-blending.jpg) · [재질 재현 지도](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte19/contextual-terrain.hmap.json)

| 장면 | 전후 스크린샷 | 실제 모션 영상 |
|---|---|---|
| 산지 계류, 확대와 게임 시점 | [비교](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte19/stream-comparison.jpg) | [CTE1.8](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte19/stream-before.mp4) · [CTE1.9](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte19/stream-after.mp4) |
| 산지 전체와 다단 폭포 | [비교](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte19/watershed-comparison.jpg) | [CTE1.8 다단](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte19/terrace-before.mp4) · [CTE1.9 다단](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte19/terrace-after.mp4) |

같은 위치의 1.2초·2.7초·4.3초 영상 프레임에서 산지 물가의 얇은 명암 전이, 하류로 바뀌는 거품 무늬와 다단 착수면을 대조했다. 다단 출구 폭은 10.666667m와 4.636364m를 유지했다. 확대에서 실제 암벽의 각은 보인다.

산지의 실시간 영상은 전후 7.826초에 25개, 7.855초에 26개 원본 프레임이었다. 다단은 전후 8.048초에 29개, 7.964초에 33개였다. 실제 캡처는 약 3~4fps였고 원래 시간 간격을 보존했다. 별도 산지 영상은 셰이더 시간을 0부터 1.8초까지 1/30초 간격으로 지정해 전후 각각 55개의 렌더 프레임을 기록했다. [동일 시각 샘플 CTE1.8](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte19/stream-clock-before.mp4) · [동일 시각 샘플 CTE1.9](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte19/stream-clock-after.mp4) · [카메라·프레임·브라우저 계측](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte19/water-browser-evidence.json)

## 검증

- 기존 지도를 GUI에서 전환할 때 미리보기와 취소에서 원본이 일치했다. 적용한 결과는 수계 판본 필드만 바뀌었고 Ctrl+Z/Ctrl+Y와 실제 입술 폭 보존을 확인했다.
- 기존 CTE1.8 산지와 다단 예제의 판본은 각각 `cte1-7c8bda855845bc9b`, `cte1-0bc464339586f447`로 재현됐다. CTE Lab 패킷 JSON이 바이트 단위로 일치했다. 자동 물받이·닫힌 유출구·수동 폭포·깊이 보행을 포함한 집중 Node 검사 76건을 통과했다.
- 같은 셰이더의 WebGL 제어 시험에서 시각 유속 0.42, 1.55, 3.70, 7.00m/s의 흰 무늬는 42ms 동안 하류로 각각 2, 7, 16, 29픽셀 이동했다. 카메라 배율은 100px/m이며, 위상이 재시작되는 구간을 포함한 두 번째 시간 쌍에서도 같은 이동량을 읽었다. 이는 지정 시간의 표시 결과이며 산지 영상의 실시간 캡처 속도와 별개다. 산지 물 메시의 공유 정점 2,758곳에서 표시 속도 차가 없었다.
- 브라우저에서 자동으로 진입부를 조형한 32.000° 교량, 22.5° 계단, 45° 경사로를 설치했다. 잠금 상태에서 지형 조형이 거절됐고 Undo/Redo와 JSON 재열기로 복구했다. F5 30Hz에서 교량 위를 건너 반대편 지면에 닿은 뒤 돌아왔다. 산지 계류 위 32.005° 교량은 실제 유출 폭 2.653483m와 기존 수위를 유지했다. [사선 배치](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte19/free-angle-and-snaps.jpg) · [구조물 예제](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte19/oblique-structures.hmap.json) · [교량 전장](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte19/native-oblique-bridge.jpg) · [산지 교량](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte19/auto-stream-bridge.jpg) · [계측 원본](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte19/structure-evidence.json)
- 같은 시점의 재질 예제에서 직선·한 셀 폭 산길, L자·T자, 대각선, 네 재질 접점 및 절벽과 void를 비교했다. 코너 변화는 국소적이었고 좁은 길의 중심과 절벽 양쪽의 재질이 유지됐다. 측정한 예제 프레임의 WebGL 드로 호출은 전후 모두 6회였다.
- 산지 예제에 산개를 추가해 F5에서 `A01`을 실제 발사했다. 유출 흐름 면의 예상과 첫 탄착이 `(15.700, 16.116, 8.627)m`에서 일치했다. 이어 산개가 적 턴에서 `HBM01`을 발동했고 물리 시간 간격은 1/30초였다.
- 곡선 물가를 켠 산지 지도에서 우클릭으로 설오를 실제 이동시켰다. 도착 수심은 0.200m였으며 수심 0.517m 웅덩이와 수심 0.055m의 가파른 면은 보행 검사에서 차단됐다. 저장·재열기 JSON이 일치했고 브라우저 전장과 CLI 판본은 모두 `cte1-52a81c34a81df4e6`였다. [실제 계류 보행](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte19/native-wade.jpg)

### 편집 성능

Chromium 156, SwiftShader, 1280×800의 같은 카메라에서 128×96셀(1m) 지도의 같은 지점을 편집했다. 전후 각 동작 한 번을 측정했다. 높이 획은 양쪽 모두 1.666667m의 실제 유출구를 열었다.

| 계측 | 개선 전 | 개선 후 |
|---|---:|---:|
| 내리기 클릭부터 결과 패킷까지 | 1,071.10ms | 1,038.81ms |
| 내리기 패킷 빌드 | 226.1ms | 136.0ms |
| 내리기 3D 장면 인계 | 133.1ms | 208.5ms |
| 내리기 수계 추적 / 충돌 인덱스 생성 | 2회 / 2회 | 1회 / 1회 |
| 재질 변경 클릭부터 결과 패킷까지 | 1,238.25ms | 861.27ms |
| 재질 변경 수계 추적 / 충돌 인덱스 생성 | 1회 / 2회 | 0회 / 1회 |

높이 획의 빌드는 90ms 줄었고, 새 물가를 포함한 3D 장면 인계가 75ms 늘었다. 한 번의 높이 클릭 전체에서 관찰된 차이는 32ms였다. 실제 드래그에서 누르고 있는 동안 수계 추적과 패킷 갱신은 0회였다. 놓은 뒤 두 예제 모두 패킷을 한 번 갱신했다. 기존 하류 지도는 추적 1회, 새 물받이가 생겨 원천이 달라진 지도는 추적 2회였으며, 두 지도에서 Undo/Redo와 4.636364m 출구를 확인했다. 계측값에는 브라우저 입력과 소프트웨어 렌더 대기가 포함된다.

```sh
node --test topview/tests/{cte,cte-hydrology,cte-editor-hydrology-cache,cte-editor-playtest,cte-editor-map-size,cte-editor-terrain,cte-water,cte-waterfalls,cte-depth-movement,cte-structure-fit,world3d-terrain,world3d-collision,world3d-ballistics}.test.mjs
python topview/tests/cte19-comparison.py --label after --scenario visual --scenario perf --scenario native --scenario upgrade
```

## 남은 확인

- 곡선 보정은 자유 물가의 안쪽 일부에만 적용한다. 급경사 확대에서는 실제 암반 윤곽, 첫 입술의 가는 자국, 원래 오목한 물가의 각이 일부 보인다.
- 한 번의 대형 고도 편집은 소프트웨어 렌더 환경에서 약 1초였다. 실제 GPU의 지속 편집 성능, 모바일 화면과 장시간 편집은 미측정이다.
- 검수 영상의 프레임 간격은 소프트웨어 렌더 환경의 캡처 간격을 반영한다. 유속 비교는 실시간 장면과 별도로 같은 시각의 셰이더 샘플도 확인했다.

## 선행 지형 저작 측정

| 당시 단계/고정 원문 | 고유 결과와 한계 |
| --- | --- |
| [1.5 편집기](https://github.com/sys8994/honro/blob/44424c083cd3664c15bc21e29cffa67f4ff52626/game/docs/topview/WORLD_3D_CTE15_EDITOR_STATUS.ko.md) | 41검사. 실제32×24 저작의 경사/28절벽/100수역셀·교량·Note·F5·프로필 격리·저장/자동복구. SwiftShader75회 compile→갱신요청 중앙14.9/p95 75.3ms(목표50ms 초과). 실기·큰지도·OS파일 덮어쓰기 미검수. |
| [1.6 물/격자](https://github.com/sys8994/honro/blob/44424c083cd3664c15bc21e29cffa67f4ff52626/game/docs/topview/WORLD_3D_CTE16_STATUS.ko.md) | 52검사,47회17.4/69.0ms.28×19/12.4m 초깃값,12/9/3m·59/50/50 half·두폭포·90°변환/크롭/Note/CLI를 확인했다. F5 .35m여울을 건넜고 .85m차단, deck과바닥깊이 분리·A01동일탄착·적29스텝 최대수심.296m. 후속Cte17은수중소품/건물 금지를 대체했다. |
| [1.7 생성/피드백](https://github.com/sys8994/honro/blob/44424c083cd3664c15bc21e29cffa67f4ff52626/game/docs/topview/WORLD_3D_CTE17_STATUS.ko.md) | 73검사,42회15.6/58.4ms·80×64고개 미리보기622ms.8프리셋/42절벽,context seam .0988→약0m/m,자연화평균3.779m,nonzero-origin 확장·외곽탄착22.768m·stamp/grade·Note 보존. 옛MAP3편집사본은27970절벽/25870split을연속면으로변환하고91부적합소품은참조에남겼다. 이중간사본은현재정식HMAP/편집목록이아니다. |
| [1.8 자동수계](https://github.com/sys8994/honro/blob/44424c083cd3664c15bc21e29cffa67f4ff52626/game/docs/topview/WORLD_3D_CTE18_STATUS.ko.md) | 79검사와판본후속15검사. 실제개구0→1.666667m→분기각1.666667→합류10.666667/추가4.636364m,기존10.5/5.9/1.5m수위보존. 마른basin-13-19-0은1.241645m생성→1.197m사용자조정/배수/닫기·재연결·단일Undo.0.8m계류/급류/낙수·F5 .200m보행/.517m차단·첫탄착(15.700,16.116,8.627)·30Hz.128×96 단회click→갱신1.28s/compile→scene768ms.5.58s영상9원본프레임은실시간30fps가아니다. |

위 원문은 원격에 보존된 동일blob에서 복구한다. 미검수 장시간·모바일·실기/전장완주를 후속 보고가 자동 합격시키지 않는다. 실제 조작·데이터 계약은 에디터 정본에 직접 통합했으며 과거 실행 명령을 되살릴 필요가 없다. 최초CTE의HTE 면적/고도/경사 비교는 [초기비교 원자료](WORLD_3D_CTE1_STATUS.ko.md)에 유지한다.
