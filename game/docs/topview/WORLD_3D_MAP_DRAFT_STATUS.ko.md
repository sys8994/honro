# MAP-DRAFT 1 · 의도 기반 맵 초안 생성

연목과 상여길의 실전 제작, v2 수계와 캠페인 연동은 별도 보고서에 기록했다. [CTE2 검토판](WORLD_3D_CTE2_STATUS.ko.md)

2026-12-03 · 검토 브랜치 `codex/map-draft-1`. 기획 `5c8c9403`과 PERF-VEG Step 2 `8f9449fb`를 계승하고, 작업 중 갱신된 master `fe1e546`을 통합했다. 고정 포격 구도와 좌우 어깨 설정, 허공터 설정 전환, 팔괘파의 최초 접촉 처리도 포함한다. [상세 기획](WORLD_3D_MAP_DRAFT_PLAN.ko.md) · [AI 맵 제작 SOP](WORLD_3D_MAP_DRAFT_SOP.ko.md) · [PERF-VEG Step 2](WORLD_3D_PERF_VEG_STATUS.ko.md#step-2--자연물-변형과-절벽-접지)

## 실행과 편집

저장소 루트에서 검토 브랜치를 체크아웃한 뒤 정적 서버를 연다.

```sh
git fetch origin refs/heads/codex/map-draft-1:refs/remotes/origin/codex/map-draft-1
git switch -c map-draft-review --track origin/codex/map-draft-1
python3 -m http.server 3000
```

`http://localhost:3000/topview/editor/`에서 편집기를 연다.

1. **파일 → 새 지도 → 맵 초안 생성**에서 지도 크기와 셀 간격, 플레이 여백, 기본 지형, 기준 고도, 고도차, Seed, 물, 자연물 밀도를 정한다. 가벼운 시작은 기본 지형과 **3D 미리보기**만으로 충분하다. **Seed 다시 뽑기**는 새 후보를 만든다. **기획선**은 지역, 가이드, 확정 위치, 보호 및 실패 위치를 표시한다. 기하 진단에 좌표가 있으면 눌러 해당 위치로 이동한다.
2. 아래 예제는 **고급 · Plan JSON → Plan 불러오기**에서 생성하거나 **파일 → 열기**에서 HMAP을 바로 불러온다. 후보를 적용하기 전까지 현재 지도는 그대로 열린다. 적용 후 `Ctrl+Z`/`Ctrl+Y`로 한 번에 되돌리거나 복원한다. 수동 브러시, 스탬프, 지형 스케치, 물 채우기, 교량, 장식물 속성, Location Note를 이어서 편집할 수 있다.
3. 지형에서 영역을 선택한 뒤 **지형 → 생성 → 맵 초안 생성**을 열어 선택 영역, 이름이 있는 Plan 지역, 전체 지도 중 범위와 재생성할 계층을 고른다. 고급 메뉴의 **선택을 지역으로 추가**로 사각 영역의 스타일과 전이 폭을 지정할 수 있다. 원형과 다각형은 Plan의 좌표를 쓴다. 지형 또는 장식물 잠금, 보호 영역, 완성한 거점과 경로, 수동 편집, 범위 밖 데이터를 보존한다. 저장한 HMAP을 다시 열면 저장된 높이와 객체가 표시된다.
4. HMAP을 저장한 뒤 `F5`로 실제 3D 자유 전투에 입장한다. 세 표본에 플레이어와 적이 배치되어 있다. 새로 만든 지도에는 플레이어 유닛을 배치한 후 F5를 실행한다. 편집기 기획선은 전투에 표시되지 않는다.

## 공통 생성과 검증

| 명세 | 구현과 결과 |
| --- | --- |
| MD1 · 복합 지형과 국소 생성 | `plain`, `rolling`, `ridged`, `pass`, `escarpment`, `valley`, `basin`, `mixed`의 기존 형상을 공통 월드 좌표에서 평가한다. 사각·원·다각형의 우선순위, 가중치와 전이 폭으로 저주파 산세를 연결한다. 생성 판본·Seed와 항목 ID로 난수를 결정한다. 국소 생성은 선택 경계에 전이를 두고 네 계층을 개별 처리한다. |
| MD2·MD6 · 의미 조건과 검수 | 능선·골·가변 절벽, 반경·탐색 구역·절대 고도를 갖는 거점, 보호 구역 및 명시 유닛·소품을 받는다. 실제 지지면과 이동·수심·경사를 기준으로 거점을 고른다. 장소에 필요한 경우 전이 폭을 둔 기초를 만들고 실제 XYZ와 지지면을 Location Note에 기록한다. 진단은 필수·참고 및 통과·실패·미확인 상태를 기록한다. |
| MD3 · 수계 | 분지, 둑, 낮은 유출구를 지형에 조형하고 기존 CTE 삼각면 Flood Fill과 Auto Hydrology v2에 연결한다. 실제 물가, 유출 폭·낙차·하류 수역, 보호 구역 침수와 외곽 유출을 검사한다. 수계 계층만 재생성하면 기존 지면을 사용한다. |
| MD4 · 산길과 교량 | 시작·경유·끝, 경로 가이드, 폭과 경사 조건을 받는다. 실제 CTE 보행으로 가능한 길을 먼저 찾고, 필요한 구간에서 기존 Path Grading과 구조물 자동 접합을 사용한다. 양방향 통행, 최대 종·횡경사, 보정량과 실패 구간을 기록한다. |
| MD5 · 재질과 자연물 | 기존 Auto Surface에 지역 프로필과 실제 수면·흐름·경사·산길을 전달한다. 등록 에셋을 밀도·수변·사면·근접 객체에 따라 군집 배치한다. PERF-VEG의 Seed 변형, 지형 법선 정렬, 경사 접지, 절벽 면 부착 및 공통 배치 검사를 사용한다. |
| MD7·MD8 · 제작 도구와 예제 | 맵에디터와 CLI가 같은 Plan 정규화·생성·검사 모듈을 호출한다. 성공한 초안은 기존 CTE 엄격 컴파일을 통과한 일반 HMAP이다. 저장된 생성 정보에는 Plan, 거점과 경로, 자동 객체 소유권과 8×8 구역별 지형·재질 지문을 담는다. |

검사 가능한 조건은 `anchorValid`, `anchorDry`/`drySite`, `routeConnected`, `outletConnected`, `lineOfSight`, 비교 원본이 있는 `protectedUnchanged`다. `lineOfSight`는 지정한 두 XYZ 사이의 직선 충돌과 선택 거리 제한을 검사한다. `noPath`/`routeBlocked`는 실제 통행 가능한 반례가 있으면 실패하며, 탐색에서 통로를 찾지 못하면 미확인으로 보고한다. `hard`가 켜진 조건이 실패하거나 미확인이면 적용과 HMAP 출력을 보류한다. 정확한 포격 및 임무 조건은 실제 플레이에서 검수한다.

## CLI와 Plan 형식

`rect`는 `[왼쪽, 위, 오른쪽, 아래]` 월드 m, `circle`은 `{center:[x,y], radius}`, `polygon`은 `[[x,y], ...]`다. Plan의 격자 폭과 높이는 셀 수이며, 좌표와 절대 고도·수위·길이는 m다. `grid.origin`을 적용한다. 방향은 +X에서 +Y 쪽으로 도는 각도 또는 `outlets.direction`의 월드 XY 벡터를 쓴다. 배열 지형은 HMAP 안에 저장되며 Plan에는 프리셋·영역·의미 조건을 입력한다. 최소 Plan 예는 다음과 같다.

```json
{"mapId":"ridge-check","seed":17,"grid":{"width":48,"height":36,"cellMeters":1},"terrain":{"preset":"ridged","base":2,"range":4},"ecology":false}
```

`regions`에 `shape`, `terrain`, `featherMeters`, `priority`, `weight`, `ecology`, `surface`를 둔다. `features`는 `ridge`/`valley`/`cliff`/`escarpment`/`keep-out`, `anchors`는 좌표·검색 반경 또는 영역, `water`와 `outlets`는 수원/수위와 실제 유출 방향·하류·폭·낙차 범위, `routes`는 앵커와 가이드·폭·경사·교량 양단이다. `entities`와 `locations`에서 앵커 ID로 유닛과 노트의 위치를 지정할 수 있다. `protectedAreas`의 `noTerrain`, `noMaterial`, `dry`, `noScatter`로 보호할 항목을 고른다. 실제 조합은 아래 Plan 세 개를 참고한다.

```sh
sample=topview/evidence/map-draft/rolling-glade.mapplan.json
node topview/tools/cte-map-cli.mjs draft "$sample" /tmp/glade.draft.hmap.json /tmp/glade.receipt.json
node topview/tools/cte-map-cli.mjs assess /tmp/glade.draft.hmap.json "$sample" /tmp/glade.check.json
node topview/tools/cte-map-cli.mjs regenerate /tmp/glade.draft.hmap.json "$sample" /tmp/glade.local.hmap.json 5 6 10 10 terrain,materials
node topview/tools/cte-map-cli.mjs validate /tmp/glade.draft.hmap.json
```

`regenerate`의 `X Y WIDTH HEIGHT`는 격자 셀 좌표와 셀 개수다. 선택 계층은 `terrain,materials,water,scatter` 중 쉼표로 구분한다. Plan의 Seed나 지역 설정을 바꾸면 해당 범위에서 새 후보를 만든다. `draft-edit MAP OPERATION OUT [RECEIPT]`는 `context`, `sketch`, `grade`, `surface`, `structure`, `flood`를 기존 편집 연산에 연결한다. 아래 JSON을 `refine.json`으로 저장하고 `draft-edit`에 전달하면 A의 작은 구역을 다시 칠할 수 있다.

```json
{"operation":"surface","options":{"scope":"selection","rect":{"x":6,"y":7,"width":8,"height":8},"protection":"replace","slopeDegrees":8}}
```

`assess MAP`은 HMAP에 저장된 Plan을 쓴다. 자동 생성과 국소 변경은 입력과 출력·검수 JSON에 서로 다른 경로를 사용한다. 검수 JSON에는 정규화 Plan·카탈로그 지문, Seed, 단계 시간, 실제 지형·수계·거점·길·자연물 수치, 보호 결과와 CTE 패킷 리비전이 들어간다.

## 재현 가능한 표본

| 표본 | 데이터 | 실제 지형과 경로 |
| --- | --- | --- |
| A · 솔마루와 열린 숲터 | [Plan](../../../topview/evidence/map-draft/rolling-glade.mapplan.json) · [HMAP](../../../topview/evidence/map-draft/rolling-glade.draft.hmap.json) · [검수 JSON](../../../topview/evidence/map-draft/rolling-glade.receipt.json) | 59×49m. 북쪽 능선이 완만한 안부와 열린 숲터로 연결된다. 숲터까지 27.89m, 최대 종경사 3.63°, 고도 변경 0개. 자동 자연물 392개. |
| B · 골물과 나무다리 | [Plan](../../../topview/evidence/map-draft/river-crossing.mapplan.json) · [HMAP](../../../topview/evidence/map-draft/river-crossing.draft.hmap.json) · [검수 JSON](../../../topview/evidence/map-draft/river-crossing.receipt.json) | 56×51m. 4.30m 폭·0.80m 낙차의 남향 유출이 하류 골물에 닿는다. 폭 2.8m 교량을 포함한 21.32m 경로의 최대 종경사 20.03°, 변경 정점 94개, 변경 평균 0.18m·최대 0.77m. 자동 자연물 339개. |
| C · 남동 물굽이와 두 산길 | [Plan](../../../topview/evidence/map-draft/southeast-cascade.mapplan.json) · [HMAP](../../../topview/evidence/map-draft/southeast-cascade.draft.hmap.json) · [검수 JSON](../../../topview/evidence/map-draft/southeast-cascade.receipt.json) | 80×65m. 폭 8.08m·낙차 15.00m의 남동향 자유 낙수가 314.58m² 하류 수역에 닿는다. 의식터와 사격대 길은 각각 22.36m, 22.59m이며 고도 보정 없이 연결된다. 자동 자연물 430개 중 하나는 명시 절벽에 부착된다. |

A를 Seed `53081`로 다시 생성한 HMAP은 바이트 단위로 같았다. Seed `53082`에서는 정점 3,000개의 높이가 바뀌었고, 평균 변화량은 0.45m였다. B의 침수된 거점에 건조 조건을 추가하면 `assess`가 종료 코드 1과 실패 위치를 기록한다. [Seed 대조](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/map-draft/seed-reproducibility.json) · [실패 Plan](../../../topview/evidence/map-draft/river-crossing-failed.mapplan.json) · [실패 검수 JSON](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/map-draft/river-crossing-failed.receipt.json)

[C · 폭포와 두 접근로의 실제 편집기 3D 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/map-draft/southeast-cascade-wide.jpg)

A의 동일 Seed 기본 구릉과 복합 지형을 같은 등고선으로 비교했다. 북쪽 산줄기가 이어지고 낮은 쪽의 통행 경사가 유지된다. B의 단면에는 물과 교량 지지면이 분리되어 있고, C의 단면에는 15m 낙차와 깊은 물받이가 보인다. 3D 화면에서 A는 밀집 산복과 열린 숲터를 구분할 수 있다. B의 중앙 물길과 C의 상단 암벽에는 직선과 격자면이 일부 눈에 띈다. [등고선과 실제 지지면 단면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/map-draft/terrain-sections.png) · [A 전체](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/map-draft/rolling-glade-wide.jpg) · [B 물가와 교량](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/map-draft/river-crossing-detail.jpg) · [C 낙수 확대](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/map-draft/southeast-cascade-detail.jpg) · [Plan 미리보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/map-draft/plan-preview.jpg)

## 검증

- master `5c7c9d1` 통합 뒤 표준 `npm run build`를 통과했다. 이어 `fe1e546`의 전투 엔진을 다시 번들링해 이 커밋의 배포용 엔진 파일과 바이트 일치를 확인했다. Node 집중 검사 51건에서 8종 지형 월드 샘플, 동일 Seed 재현, 저장 후 국소 재생성, 선택 경계에 걸친 객체 지지면 보호, CTE 수계와 교량·수심 보행, Auto Surface, F5 진입, 고정 포격 카메라와 자연물 편집을 확인했다.
- CLI로 A를 생성하고 저장한 뒤 Seed를 바꾸어 10×10셀의 지형·재질만 재생성했다. 정점 81개와 재질 15셀이 바뀌고 보호 검사가 통과했다. `draft-edit`의 Auto Surface는 별도 8×8셀 안에서만 54셀을 바꿨으며 지면 높이와 유닛을 유지했다.
- Chromium에서 새 지도 미리보기·Seed 다시 뽑기·취소·적용, Plan 불러오기·내보내기, HMAP 저장·재개를 확인했다. 수동으로 높인 정점과 추가한 소나무를 유지한 채 사각 선택 및 Plan의 이름 있는 원형 범위를 재생성했고, Undo/Redo로 전후 HMAP을 복원했다. 최종 A의 선택 영역에서 변형 세기를 수동 수정한 소나무와 경계 밖 객체를 보호하면서 정점 242개를 재생성했고 저장 후 같은 상태로 열었다. [국소 미리보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/map-draft/local-preview.jpg) · [저장 재개 HMAP](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/map-draft/rolling-glade-refined.hmap.json)
- 세 표본 모두 브라우저에서 Plan을 미리 보고 적용한 HMAP과 CTE 패킷 리비전이 CLI와 일치했다. Linux Chromium 156·SwiftShader, 1280×800에서 실제 미리보기 요청부터 결과 표시까지 A 4.76초, B 9.11초, C 11.07초였다. 브라우저와 빌드가 병행된 각 한 차례의 관찰값이며 하드웨어 GPU FPS는 계측하지 않았다. [GUI 재현 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/map-draft/browser-run.json)
- A와 C의 정확한 예제 HMAP을 F5로 열어 실제 전투에서 우클릭으로 약 3m 이동했다. 두 사례에서 엔진은 1/30초 물리와 일반 지면 지지를 사용했다. C의 사격대에서는 같은 충돌 패킷으로 하류 감시 위치와의 직선 시야가 열리고 상류 능선을 향한 시야는 지면에 막히는 것을 확인했다. [A 전투](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/map-draft/rolling-glade-f5.jpg) · [C 전투](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/map-draft/southeast-cascade-f5.jpg) · [이동 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/map-draft/battle-ac.json)
- B의 실제 F5 전투에서 서쪽 땅을 출발해 교량의 세 지점을 밟고 동쪽 땅까지 건넜다. 같은 교량으로 돌아와 서쪽 땅에 도착했다. 교량 위 높이는 통행 중 0.55~0.68m였고, 30Hz 물리의 네 라운드에 걸쳐 이동했다. `fe1e546`을 통합한 다음 별도 F5 전투에서 마우스로 조준하고 A01을 발사했다. 교량 건너편 최초 탄착의 실제 XYZ `(43.7011, 30.0381, 0.8514)m`와 가이드 예측이 일치했다. [교량 위 전투](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/map-draft/river-crossing-f5-deck.jpg) · [왕복 이동 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/map-draft/river-crossing-f5-walk.json) · [포격 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/map-draft/river-crossing-f5-shot.jpg) · [탄착 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/map-draft/river-crossing-f5-shot.json)

정적 서버를 연 상태에서 Playwright와 Chromium으로 브라우저 검수를 재현할 수 있다. `--part gui`, `--part local`, `--part battle`, `--part shot`으로 검수 항목을 선택한다. [브라우저 검수 스크립트](../../../topview/tests/map-draft-browser.py)

```sh
python topview/tests/map-draft-browser.py --base http://localhost:3000 --out /tmp/honro-map-draft-evidence
```

## 남은 문제와 CTE2 인계

- 국소 재생성은 수동 변경을 감지한 8×8 구역 전체의 해당 계층을 보수적으로 보호한다. 지역 내 수계가 선택 밖과 연결돼 실제 삼각면이 바뀌는 경우 후보를 적용할 수 없다. 기존 편집기로 직접 국소 조형하고 `assess`로 다시 확인할 수 있다.
- 산길 탐색의 비용과 시도 횟수에는 상한이 있다. 입력을 넓게 열어 둔 조건이나 서로 충돌하는 하드 요구는 실패 또는 미확인으로 나타날 수 있다. 복층 동굴·천장·오버행과 상태에 따라 열리는 탄도 개구는 별도의 설계와 검수가 필요하다.
- 복합 초안은 지도와 조건 수에 따라 미리보기에 수 초가 걸린다. 요청한 시점에만 계산하며, 시도 중에는 다음 입력을 받기까지 기다려야 한다.
- CTE2의 01·02 파일럿은 장별 서사·전술 카드에서 별도 Plan과 안정 ID를 만들고, 선택한 초안과 편집 최종본을 각각 보존한다. 기존 이벤트·배우·목표·컷씬 ID를 검수 JSON의 XYZ 및 지지면과 대응시키고, 실제 캠페인에서 목표 상태·탄도·저장·재도전을 확인한다. C 표본은 05의 물막과 주박목·물길진에 필요한 정적 고저와 수계의 검수 자료다. 1막 1~10장 재제작과 운영 배포는 후속 승인 범위다. [CTE2/3 장별 기획](WORLD_3D_CTE2_3_MAP_PLAN.ko.md)
