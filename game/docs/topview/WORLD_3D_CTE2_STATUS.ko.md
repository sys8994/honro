# CTE2 · 연목 고갯길과 강 건너 상여길

2026-12-03 · 검토 브랜치 `codex/cte2-map-draft-pilots`. MAP-DRAFT 1 `bec9a6c8`과 최신 master의 기획 `84c5464c`를 통합해 시작했다. [CTE2 상세 기획](WORLD_3D_CTE2_3_MAP_PLAN.ko.md) · [MAP-DRAFT §11](WORLD_3D_MAP_DRAFT_PLAN.ko.md#11-map-draft-1-검토-및-map-draft-2cte2-착수-계약-2026-12-03) · [AI 맵 제작 SOP](WORLD_3D_MAP_DRAFT_SOP.ko.md)

## 실행

공개 게임의 [CTE2 파일럿](https://sys8994.github.io/honro/?field=cte2-pilot)에서 **새 여정**을 시작한다. 01의 결과와 쉼터를 거쳐 02를 시작하며, 다음 방문에도 이 주소의 **이어하기**에서 파일럿 진행을 읽는다. 일반 게임 주소는 기존 캠페인 저장을 사용한다.

저장소에서 검토 브랜치를 체크아웃한 뒤 정적 서버를 실행한다.

```sh
git fetch origin
git switch codex/cte2-map-draft-pilots
python3 -m http.server 3000
```

- `http://localhost:3000/?field=cte2-pilot`의 타이틀에서 새 여정을 시작한다. 이 주소는 01·02의 신규 전장과 독립 검토 저장소를 사용한다. 02 결과 이후 03은 기존 MAP-3 전장이다. 일반 주소와 허공터는 기존 지형을 사용한다.
- `http://localhost:3000/topview/editor/`의 **파일 → 열기**에서 장별 `final.hmap.json`을 연다. **맵 초안 생성 → 고급 → Plan 불러오기**에서 초기 초안을 다시 만들 수 있다. F5는 편집 지도와 유닛의 자유 전투용이다. 이벤트와 장간 연결은 위 캠페인 주소에서 확인한다.

## 제작 원천

| 장 | 장별 설계 | Plan | 자동 생성 초안 | 최종 편집 지도 | 생성·최종 검사 |
| --- | --- | --- | --- | --- | --- |
| 01 연목 고갯길 | [설계](map-design/ACT1_01_CTE2_PLAN.ko.md) | [Plan](../../../topview/editable/cte/act1-01/plan.mapplan.json) | [초안](../../../topview/editable/cte/act1-01/draft.hmap.json) | [최종 HMAP](../../../topview/editable/cte/act1-01/final.hmap.json) | [초안](../../../topview/editable/cte/act1-01/draft.receipt.json) · [최종](../../../topview/editable/cte/act1-01/final.receipt.json) |
| 02 강 건너 상여길 | [설계](map-design/ACT1_02_CTE2_PLAN.ko.md) | [Plan](../../../topview/editable/cte/act1-02/plan.mapplan.json) | [초안](../../../topview/editable/cte/act1-02/draft.hmap.json) | [최종 HMAP](../../../topview/editable/cte/act1-02/final.hmap.json) | [초안](../../../topview/editable/cte/act1-02/draft.receipt.json) · [최종](../../../topview/editable/cte/act1-02/final.receipt.json) |

초안은 공통 생성기에서 얻는다. 최종 편집본과 기존 배우·이벤트 ID 대응표를 함께 베이크하면 실제 캠페인 패킷을 재현할 수 있다.

```sh
node topview/tools/cte-map-cli.mjs draft topview/editable/cte/act1-01/plan.mapplan.json /tmp/yeonmok.hmap.json
node topview/tools/build-cte-campaign.mjs 1 2
```

## 캠페인 지형 연결

CTE2 전장은 표준 CTE 패킷에 기존 배우와 장소·증원·운구 경유점의 대응표를 넣는다. 런타임은 대응표의 절대 XY에서 실제 지지면을 확인한 뒤 기존 전투·카메라·컷씬·목표 소유자에 단위를 맞추어 전달한다. HMAP의 `Location Note`는 제작 인계에 쓴다. 실제 이벤트와 대사는 기존 캠페인 소스에 있다. [01 대응표](../../../topview/editable/cte/act1-01/campaign.json) · [02 대응표](../../../topview/editable/cte/act1-02/campaign.json)

진행 중인 검토 저장은 CTE 지면 패킷 ID와 별도의 배우·이벤트 결합 리비전을 기록한다. 두 값이 맞는 전투는 원래 발점·진행 상태에서 재개한다. 지형이나 이벤트 결합이 바뀌면 기존 안전 재도전 계약을 적용해 해당 장의 입구로 돌아간다. 일반 캠페인 저장은 기존 판본을 선택한다.

## 지형과 수계

높은 산지에는 비대칭 다각형, 연속된 주능선과 지능선, 고개 사이 낮은 골을 사용했다. 초반 조작 공간과 거점의 국소 지지면을 확보한 뒤 산길은 기존 고도장을 우선 사용했다. 각 장의 필수 경로, 교량, 수심, 거점의 실제 값은 위 검사 JSON에 기록한다.

01의 시작·목격자·고갯마루 지지는 각각 0.18m, 3.25m, 7.28m다. 필수 진입로와 선택 우회를 합쳐 여덟 경로를 확인했고 두 교량을 실제 상판으로 만들었다. 작은 계류의 실제 유출은 폭 3.62m, 낙차 0.92m다. 초안 이후 동쪽 암턱 아래 기존 편집기로 폭 2.30m, 높이차 0.72m인 선택 석계단을 추가했다. 고도 정점 63개를 바꾸고 소나무 뿌리에 닿는 판석 한 개의 위치를 약 1.34m 조정했다. [01 국소 편집 재현](../../../topview/editable/cte/act1-01/refine.mjs)

02의 남쪽 사격대와 상여 출발 지지는 각각 13.89m와 1.77m다. 고도 보정 없이 63.74m의 엄호 능선과 85.78m의 하안 운구로가 성립했다. 상여 반경 0.40m로 13개 운구 구간을 확인했고, 경로 검사는 더 넓은 0.62m 반경에서도 통과했다. 북서 사면의 국소 경사 조정으로 상부 20.57m를 연결했다. 좁게 지정한 하부 가이드의 전체 통과 조건은 미충족이다. 실제 설오 반경으로 탐색한 대체 하산로는 나루 교량을 거쳐 출구까지 69.01m이고 모든 구간을 양방향으로 걸을 수 있다. [02 국소 편집 재현](../../../topview/editable/cte/act1-02/refine.mjs) · [대체 하산로 실제 보행 검사](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte2/02-descent-alternate.json)

`map-draft-v2`는 지도에 적합한 낮은 골과 실제 유출구가 있으면 먼저 재사용한다. 보정이 필요한 구간에만 가이드와 폭 변화 값을 사용한다. `outlets.mode`의 `auto`, `continuous`, `explicit`은 연속 흐름과 의도된 낙수를 구분한다. Native Auto Hydrology는 실제 삼각면을 읽고 물길을 합성하며 v2의 `limitFlowHead`는 유량이 갈라져도 유효 수두를 넘는 마른 사면으로 물이 확장되는 현상을 막는다. 기존 v1 A·B·C는 HMAP과 CTE 패킷 리비전이 모두 재현됐다. UI의 새 초안은 v2를 지정하며 이전 Plan이나 판본이 없는 Plan은 기존 판본으로 연다.

02의 같은 Seed `519078`, 산세, 카메라로 수계만 비교했다. v1은 1.00m 낙차에 폭 5.15m의 자유낙수를 형성했다. v2는 폭 4.77m의 계류·급류가 같은 하류에 이어졌다. 열린 상류와 폭이 변하는 굽이가 보였고, 낮은 하류는 얕은 물 밑의 하상 재질이 비친다. 사면 가장자리 일부에는 각진 면이 남았다. 비교용 미리보기에는 산길·목교·오브젝트를 빼고 물 차이를 남겼다. [v1 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte2/gui/02-water-before.jpg) · [v2 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte2/gui/02-water-after.jpg) · [동일 카메라](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte2/gui/water-camera.json)

## 플레이와 시각 검증

- 표준 빌드와 집중 Node 검사 26건을 통과했다. 검사에는 v1 수계 회귀, v2 수위·연속 흐름·명시 폭포, 기존 MAP-3 01~03 지지면, 네이티브 배치·호송과 저장 판본을 포함했다. 최종 캠페인 패킷의 지형 리비전은 01 `cte1-9dfc672a3e05583d`, 02 `cte1-b80aa13daaf9840b`다. 배우·이벤트 대응판은 각각 `cte2-0a50c756d86dcb5c`, `cte2-a03a3c178fc6222f`다.
- 01 기본 시점에서 낮은 연습 지면과 첫 적이 읽히고, 먼 시점에서 울창한 사면과 두 다리, 북동쪽 능선이 이어진다. 지형 단면의 74.41m 대표 길은 시작부터 7.10m 오른다. 02 사격대에서 운구로를 자른 28.50m 단면에는 12.18m 높이차와 그 사이 실제 물 지형이 보인다. [01 등고선·단면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte2/gui/01-terrain.png) · [02 등고선·단면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte2/gui/02-terrain.png) · [실제 단면 수치](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte2/gui/terrain-section-values.json)
- 기존 MAP-3 01에서는 단차마다 평탄한 전투면이 나뉘고 CTE2 01에서는 숲길과 사면을 따라 연속해서 오른다. 02의 기존 전투 입장도 보존했다. 장별 새 지도와 구판의 월드 크기가 달라 이 화면은 각 지형에 맞춰 카메라를 배치했다. [01 기존 멀리 보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte2/01-map3-wide.jpg) · [01 신규 멀리 보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte2/campaign/01-wide.jpg) · [02 기존 입장](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte2/02-map3-entry.jpg) · [구판 검사 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte2/map3-baseline.json)
- 에디터에서 두 Plan을 불러와 미리보기와 적용을 진행했다. 01은 CLI 초안과 일치했고, 02는 최대 경사 진단값 두 곳에서 브라우저와 CLI의 마지막 소수 자릿수가 달랐다. 실제 지도 데이터는 일치했다. 두 최종본의 사본에서 Location Note를 바꾸고 Undo/Redo, HMAP 내보내기와 재열기, 30Hz F5 및 편집 복귀를 확인했다. [GUI 검사 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte2/gui/editor-roundtrip.json) · [01 에디터 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte2/gui/01-editor-wide.jpg) · [02 에디터 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte2/gui/02-editor-wide.jpg) · [01 F5 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte2/gui/01-editor-f5.jpg) · [02 F5 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte2/gui/02-editor-f5.jpg)
- 데스크톱 Chromium과 소프트웨어 SwiftShader에서 01의 정상 캠페인 입장, 초기 A01 명중, 기존 수레 사건과 `01-1` 컷씬을 실제 입력으로 확인했다. A01의 가이드와 최초 실제 접촉점이 XY·Z에서 일치했고 표적 `foe-1`의 HP가 1이 됐다. 새로고침 뒤 **이어하기**로 같은 발점, 2라운드, 발사 수, 성장, 지형·배치판을 복원했다. 수레 사건 이후 세 번 우클릭해 목교를 따라 이동했고, 화면이 선택한 지형과 발밑 지지가 모두 `cart-bridge`였다. [01 실제 플레이 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte2/campaign/01-first-run.json) · [01 전투 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte2/campaign/01-A01-hit.jpg) · [수레 컷씬](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte2/campaign/cutscene-01-1.jpg) · [실제 목교 조작 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte2/campaign/01-physical-bridge.json)
- 별도의 가속 재생은 새 프로필의 운영 타이틀에서 시작해 기존 캠페인 엔진을 1/30초씩 구동했다. 기존 이동·방어·발사, 대화 넘기기, 결과와 여정 메뉴를 사용했다. 8라운드에 수레·새 떼·나무꾼·능선 사건을 모두 밟고 01을 완료했다. 같은 프로필의 02 진입 저장에는 01 클리어와 02 첫 컷씬의 커서가 기록됐다. [01 재생 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte2/replay/01-accelerated-replay.json) · [01 결과 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte2/replay/01-accelerated-result.jpg)
- 이 02 진입 저장을 새 Chromium 창에서 **이어하기**로 열고 새로고침한 뒤 같은 `02-1` 컷씬과 대사 커서를 복원했다. **다음**으로 장면을 마친 상태와 별도로 **건너뛰기**를 누른 상태가 1라운드 입력, 배우와 상여의 발점, 상여 HP 1,700, 경유점, 발사 수, 이벤트, 성장에서 일치했다. 같은 브라우저에 둔 구판 MAP-3 저장의 바이트도 일치했다. [02 컷씬 이어하기·정상 진행](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte2/campaign/02-dialogue-reload-normal.json) · [건너뛰기 대조](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte2/campaign/02-dialogue-parity.json) · [복원된 첫 장면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte2/campaign/02-dialogue-resumed.jpg)
- 02에서 민간인 연실이 강 건너 배우를 향해 324~340개 경유점의 경로를 거듭 탐색했고 SwiftShader 검사 중 각 호출이 17.7~35.8초 걸렸다. 민간인이 상여와 함께 걷도록 02 파일럿의 이동 목표를 교정했다. 같은 진입 저장의 13라운드까지 연실의 상여 주변 경로 9건은 최대 2.30ms, 연실 이동 처리 267건은 최대 14.6ms였다. [교정 이전 실제 호출 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte2/replay/02-civilian-route-before.json)
- 교정 후 같은 02 진입 저장에서 가속 재생을 완료했다. 실제 고지 사격과 호송 턴을 거쳐 `procession-seen`, `road-pressure`, `sniper-seen`, `right-cliff`, `last-flight`가 모두 발동했다. 15라운드에 상여가 HP 1,700으로 13번째 경유점에 진입했다. 기존 `02-2` 아웃트로가 열렸고, 결과 화면에서 적 18체 제압과 담허 합류를 확인했다. 결과와 쉼터의 여정 버튼으로 기존 03 서낭나루에 진입했고 MAP-3 리비전 `7a256a138833e4aa`과 01·02 클리어 기록을 확인했다. [02 재생 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte2/replay/02-03-accelerated-replay.json) · [02 결과 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte2/replay/02-accelerated-result.jpg) · [기존 03 진입 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte2/replay/03-accelerated-entry.jpg)
- 최종 코드의 별도 연속 재생은 새 프로필에서 01을 8라운드, 02를 15라운드에 완료하고 기존 03까지 한 세션에서 진입했다. 페이지 오류와 실패한 자원 요청은 없었다. [01→02→03 연속 재생 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte2/replay/01-03-continuous-replay.json)
- 02의 별도 검수에서는 선행 장 기록과 필요한 배우 발점을 격리 프로필에 준비했다. 27.40m 떨어진 실제 고지·저지 사이에서 A01을 위력 100%로 발사했다. 13.69m에서 −12°로 쏜 화살은 강변 적의 HP를 116에서 41로 줄였다. 역방향 +25° 발사는 지면에 막혔다. 두 발 모두 30Hz 예측과 최초 충돌이 일치했다. 상여에서 2.5m 떨어진 실제 적이 이동을 정지시켰고, 적이 원위치로 돌아간 뒤 35틱에 4.98m 전진했다. 일시정지 메뉴의 **재시도**로 상여 발점, 1라운드와 초기 발사 수가 복구되고 기존 성장과 선행 클리어가 유지됐다. [02 전술·저장 검수](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte2/tactics/02-tactics.json) · [위협으로 정지](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte2/tactics/02-convoy-threat-hold.jpg) · [운구 재개](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte2/tactics/02-convoy-resumed.jpg)

브라우저 검수는 설치한 Chromium과 Python Playwright로 재현할 수 있다. [실제 캠페인 입력](../../../topview/tests/cte2-campaign-browser.py) · [30Hz 가속 캠페인 재생](../../../topview/tests/cte2-replay.py) · [에디터 저장·F5](../../../topview/tests/cte2-editor-browser.py) · [2장 단일 전술·호송 조건](../../../topview/tests/cte2-tactics-browser.py) · [등고선과 단면 그리기](../../../topview/tests/cte2-terrain-figures.py)

## 남은 문제와 후속 인계

- 02의 가장 좁은 선택 하산 가이드는 북서 발판 아래에서 끊긴다. 답사에는 양방향으로 검증한 나루 교량 쪽 하산로를 사용한다. 더 짧은 길이 필요하면 02 Plan의 능선과 운구로를 유지하면서 이 사면만 다시 검토한다.
- 근경 암벽의 일부 각진 면, 목교 상판의 단순한 평면, 얕은 물과 젖은 하안의 낮은 명암 차가 남아 있다. 편집기에서 실제 지형 외곽까지 보이면 02의 하류 물이 외곽 끝에서 끊기는 모습도 보인다. 02 F5 기본 시점의 가까운 소나무가 배우 일부를 가린다. 스크린샷은 데스크톱 Chromium에서 얻었다. 실기 GPU의 프레임 시간과 모바일 조작은 이번에 측정하지 않았다.
- 폭 900px의 검사 창에서는 발사 버튼 오른쪽 일부가 잘렸다. 1,000px 창에서 실제 버튼을 눌러 충전과 발사를 확인했다. CTE2 전장의 대조 검수는 가로 1,000px 이상에서 진행했다.
- 02 후반 소프트웨어 검사에서 상여를 따라가는 연실의 51개 경유점 탐색이 199ms, 같은 하안의 담허 탐색 한 건이 약 607ms 걸렸다. 위 수치는 대표 호출을 관찰한 값이다. [같은 실행의 호출 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte2/replay/02-03-accelerated-replay.json)
- 후속 장은 각 장의 설계서, Plan, 자동 초안, 최종 편집본과 런타임 ID 대응표를 따로 유지한다. 01·02에서는 `draft`와 `refine.mjs`로 제작 출처를 재현할 수 있다. 사용자 검토 후 다음 장을 제작할 때 최종 지형에서 필수 동선·증원·컷씬 발점과 실제 캠페인 저장을 다시 확인한다.
