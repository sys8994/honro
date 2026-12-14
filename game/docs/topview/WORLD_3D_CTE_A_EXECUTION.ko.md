# CTE-A 실행 기록

[작업 명세](WORLD_3D_CTE_A_PLAN.ko.md) §5 A1, 2026-12-14 UTC. 사용자 지시에 따라 A1만 수행한다. 기준은 원격 master `2d7acaa2083bf6643e1f1fbfb20add49ccb2af12`. 구현에 사용한 독립 worktree `/workspace/cte-a`, 브랜치 `work/cte-a-20261214`. 정식 HMAP·campaign·출고 패킷·master·Pages 유지. 소스 재저작, 장별 예외, 에디터·출고 경로 전환, A2/A3 제외.

**현재 단계 · A1 Gate 통과, 격리 종료.** 재개 시 이 기록과 명세, git 상태 및 최신 원격을 대조한다. A2는 별도 지시가 필요하다.

## Progress

1. 완료. 기준 의존성과 기존 시험 결과, 05 낙수·06 암체와 volume·04 건조 지표를 확인했다.
2. 완료. 공통 정책과 결정론적 제약 메시, 경계 복원 및 3D 보호를 구현하고 fixture 실패를 수정했다.
3. 완료. 같은 코드로 실제 입력의 격리 후보를 만들고 형상·접합·개구·반복 해시와 비용을 비교했다.
4. 완료. 관련 회귀·보존을 확인하고 구현·시험·계측을 작업 브랜치에 push했다.

## Decisions

- AGENTS.md, INDEX, README, BUGFIX_CONTEXT, BUG_LOG, 명세 전체와 원격 heads 대조. 같은 작업 브랜치는 없었다. CTE-X, WORLDCRAFT 관련 기존 브랜치는 유지한다.
- `map.mjs`의 split fan과 half 주소, 지질 생성 후의 실제 삼각형, 엄격 빌드의 물/낙수·공동 절단 결과를 기준으로 비교한다. 물리 XYZ와 렌더 XZY의 winding이 다르다. 형상 복원 이동량과 이후 근사 오차를 분리한다.
- 공통 기준은 평지 70% 이상 감소, 높이 ≤0.05 m, 연속 경계 ≤0.05 m, legacy 이동 ≤0.75 cell, 3D 양방향 ≤0.10 m, 새 seam·위상·물성 오류 0, 동일 입력 반복 해시 일치. 실제 수치와 미검증 범위는 아래에 갱신한다.

## Evidence

- `git ls-remote --heads origin`과 `git rev-parse origin/master` 대조. 기준 벤치 명령은 `node --expose-gc topview/tests/cte-x6-bench.mjs 05 06`.

### 1. 원격 기준과 기존 시험

Node v24.22.3, Linux x64, 4 CPU quota, 16 GiB. 저장소 루트에서 실행했다.

```sh
node --test topview/tests/{cte-hydrology,cte-water,cte-waterfalls,cte-surface,cte-x3-volume,cte-x6-composite,world3d-collision,worldcraft-p4a}.test.mjs
node --expose-gc topview/tests/cte-x6-bench.mjs 05 06
```

기준 55/55 통과. 기존 벤치 1회(전후 runtime 판정에는 쓰지 않음).

|장|strict ms|충돌 ground / cliff / body / water|raw / gzip MB|parse / index ms|heap packet / index MB|support / 짧은 sweep / arc µs|
|---|---:|---|---|---|---|---|
|05|3082.1|154664 / 760 / 84084 / 4112|70.826 / 8.935|187.2 / 869.8|304.6 / 349.0|4.55 / 28.742 / 313.848|
|06|2293.0|95039 / 0 / 105800 / 4281|66.847 / 8.296|177.3 / 571.7|278.1 / 292.4|4.773 / 25.419 / 297.296|

05 worldcraft.mjs 166–212행은 연속 tier를 셀 중심 label과 축별 edge로 저장한다. HMAP → cteWaterGeometry의 두 half → resolveHydrology의 실제 cliff span → map.mjs의 충돌 quad와 recordFall의 XZY curtain으로 이어진다. 88, 54, 26, 15 m 주 낙수 top에 각각 6, 6, 6, 10 span과 0, 0, 2, 9 직각이 있다. 15 m lip의 (62,32.959934)~(57.962985,37) 계단은 이미 셰이더 전부터 존재한다. ritualGrotto.cut은 별도로 벽과 수막을 절단한다. addAutoFalls는 double-sided 투명, depthWrite=false, polygonOffset을 쓴다. 격자 계단만으로 검은 삼각형의 원인을 단정할 수 없다.

06 volume breathing-stone은 51,536면, embed wind-window는 12,108면이다. 기존 supportSpans, solidAt, sweep과 X6의 실제 개구 표본을 재사용한다. terrain-sculpt의 최소 step 0.2 m, volume 0.2~0.5 m(실제 두 지도 0.5 m), ground grid 최소 0.4 m, collision의 지지 normal.z > .35와 이동 35°, bucket 0.5 m를 확인했다. 분류 경계를 제약으로 둔다.

### 2. 구현 중간 기록

- 공용 `adaptiveMesh`는 방향이 일치하는 단일 정점 fan을 다시 삼각분할한다. 지표는 XY, body는 국소 평면으로 투영한다. 두 표면이 머무르는 평면 잔차의 폭을 단계별 누적해 내부와 edge 교차점까지 양방향 상계를 둔다. 3D는 최소 CSG 간격보다 작은 0.015 m, 지표는 0.05 m를 적용한다. 원천 ID 집합은 보수적인 coverage이다.
- 첫 시험에서 flat 2,048→236면. 06 암교 12,108→12,108면으로 실패했다. 다른 sheet와의 교차 검사에서 한 삼각형의 축만 쓰면 꼭짓점만 닿는 이웃도 거부했다. 투영한 양쪽의 분리축으로 수정한 뒤 외부 접합 보호 전 11,204면, volume 39,324면. 아래 최종 수치는 인접 물체와 기초 보호를 포함한다.
- 05 첫 경계 추출은 고정점을 먼저 잘라 반복 계단 판별에 실패했다. 전체 디지털 패턴으로 신뢰도를 판단하고 실제 이동에서는 보호점을 고정한다. 첫 후보에서는 공동과 겹치는 벽 양 끝, 부분 유출구, 접합·물성 경계를 고정했다. 공동 접합은 아래 §3에서 수정했다. 유효 이동에 동일 half의 affine 변환을 써서 지표, 양 fan, 벽, 수면, 낙수와 중간 절단점을 같이 옮긴다.

### 2. 자동 fixture 8/8 통과

`CTE_A_METRICS=1 node --expose-gc --test topview/tests/cte-a.test.mjs`. 같은 코드로 합성 plane/hill·재질/void·고정면, 연속 곡선과 2단 낙수, 분기·고정점·불확실한 체인, 장변 분할·작은 절리, 회전과 scale을 준 판상체, 기존 X3 cave-volume, 두 seed의 관통 벽을 실행했다. 첫 곡선 시험은 수직면을 세분했을 때 부동소수점 수준 양의 normal.z를 위쪽 면으로 분류해 실패했다. map.mjs와 동일한 raw XY 외적 > 1e-7로 수정하고 다시 통과했다. 메트릭은 별도의 Three.Triangle로 정점·edge 중점·무게중심에서 양방향 거리를 확인하고 방향 있는 경계, incidence, component, Euler, 물성과 지지 분류를 검사한다.

|fixture|전→후 면|검증|
|---|---|---|
|1 / 0.8 m 평면|2048→236 / 180|88.48 / 91.21% 감소, 높이 오차 0|
|1 / 0.8 m hill|2048→1280 / 1280|상계 0.04982 / 0.04984 m 이내, 외딴 peak 유지|
|연속 대각선 / sin|구간 4~6 / 20|각 구간 65점 대조, 최대 약 4e-15 / 0.024643 m, bed/벽 및 수면/낙수 rail 공유|
|회전 31°·배율 1.25 판상체|8208→2208|닫힌 고체와 안팎 보존|
|X3 동굴·천장|28256→22822|경계 288개 동일, 천장 hit, 입구 sweep 통과, 내부 free, 종유석 여유 유지|

### 3. 실제 05 결함 분리

기준 패킷을 Chromium SwiftShader, buildWorldTerrain, 940×640 DPR 1, Perspective 39°, near/far 0.2/320, Three XZY eye (69,21,49)→(60,12,35), t=1, closed에서 확인했다. 지형·수계만 있는 기술 시점이다. 중간의 검은 삼각형 두 쌍은 1차 lip 복원 뒤에도 남았다. 픽셀 중심 광선 (367,363)은 ritual-grotto 지붕 z=11에서 거리 19.4507 m, 이후 waterfall-window 19.8376 m였다. (383,563)은 바닥 z=5.2에 23.0581 m, 그 뒤 계단 벽에 23.2984 m였다. 직선 개구 앞단이 디지털 수막을 뚫고 나오는 실제 교차다. 상단 수면 seam과 구별하며, 셰이더 오프셋으로 가리지 않는다.

### 3. 수정 및 재검증

- 입구 직선은 기존 recipe의 mouth·bounds에서 읽는다. 실제 잘린 벽 전체를 잠그던 중간안을 변경했다. 유효한 계단 구간을 그 연속 경계에 투영하고 한계와 기초·경사 guard를 적용한다. 원래 fan에서 벽을 다시 만들고 기존 recordFall로 UV·impact를 재계산한 후 같은 ritualGrotto 절단기로 수막과 벽을 자른다. 개구 바닥·천장·표적 좌표는 고정했다.
- 첫 재절단에서 한쪽에만 남는 edge 분할을 발견했다. XYZ 동일 선분의 중간점을 양쪽 면에 삽입하고 UV도 보간했다. 실제 05 영향부의 T 접합 수는 지표+벽 10→0, 물+낙수 8→0. 열린 수막/닫힌 수막 가로 sweep, 바닥 hit, 같은 네 픽셀에서 가림 순서 역전을 확인했다. 검증 카메라는 테스트에만 있다.
- `git fetch origin master` 재확인 결과 원격이 `36bd23bad4ff02a98aab0232b667702dd3805a9b`로 이동했다. AGENTS의 단일 WebGL 소유권, INDEX의 RLS, terrain.uploadTextures 반환 추가를 재확인했다. CTE-A 명세·공통 CTE·정식 04/05/06 HMAP 및 출고 패킷에 병행 변경 없음. 격리 기준 SHA는 유지한다.

### 3. 실제 HMAP 후보 최종 계측

```sh
node --expose-gc topview/tests/cte-a-bench.mjs 3
```

실행 단위는 전체 final HMAP과 doodads로 다시 만든 strict packet이다. 04→05→06, 역순, 정순으로 세 번 계산했다. 원본의 collision 전체가 기존 gzip 패킷의 collision과 같은지 검사했다. 04는 건조 지표 전체, 05는 모든 auto 낙수와 절벽 및 움직이는 지점 주위의 지표·수면, 06은 면 수가 가장 큰 embed, 국소 Boolean 전체와 기초 상자 부피가 가장 큰 scenic을 선택했다. 수동 crop, 장별 설정, 스테이지 스크립트 재실행은 없다. 테스트의 고정 사건 ID와 카메라 좌표는 결과 관측 전용이다.

|05 낙수 높이|직각 수|누적 절대 회전|lip 길이 m|최대 이동 m|유지 구간 m|
|---|---|---|---|---:|---:|
|26 m|2→0|180°→157.72°|5.151→4.635|0.48610|2.151|
|15 m|9→0|810°→269.39°|8.077→6.032|0.56833|0.077|

- 동일한 양 끝점과 높이에서 측정했다. 1 m cell의 0.75배 이내다. 연속 원천이 없는 곳의 신뢰 근거는 단조 방향과 반복 교대 패턴이다. 원래 곡선에 대한 오차로 해석하지 않는다. 26 m의 이질 재질과 양쪽 부분 edge, 15 m의 양쪽 부분 edge는 고정했다. 나머지 직선 두 구간(4.530, 4.573 m), 수신처 바깥 유출 체인(13.800 m, 재질 경계와 불확실한 모서리)은 유지했다.
- 이동점 9개. 같은 영향부 지표+수면의 고유 정점/면은 220/247→227/255, 전체 벽(공동 포함)은 775/760→769/780, auto 낙수는 236/214→237/214. 수량 증가는 접합부 추가 분할 비용이다. 상단 16개 span 각각 17점에서 bed↔지표·벽과 수위↔수면·낙수의 최근접 거리 최댓값은 전후 모두 8e-15 m 이내다. 기존 상단에 균열은 관측되지 않았다. 꺾임과 중간 교차가 문제였다.
- 네 광선에서 낙수 거리 빼기 공동 거리는 +0.240~+0.387 m에서 −0.459~−0.134 m로 역전했다. 동일 카메라에서 검은 삼각형이 사라졌다. 물막의 개폐 영역은 밝기 차이가 보인다. 입구의 실제 직선과 투영된 지점은 구분한다. Game의 특정 제보 화면과 픽셀 대조한 결과는 아니다. 06도 같은 렌더러로 전경 암교 기준 화면을 확인했다.

|표본|정점 전→후|면 전→후|감소율|원본→후보 / 후보→원본 최대 표본 거리 m|양방향 최대 표본 법선각|
|---|---|---|---:|---|---:|
|04 ground|25368→23851|49303→46269|6.15%|0.049156 / 0.049156|8.42°|
|06 wind-window|6056→5850|12108→11696|3.40%|0.012478 / 0.010259|10.38°|
|06 breathing-stone|25987→21705|51536→42972|16.62%|0.014076 / 0.014258|11.79°|
|06 sea-b, 비충돌|1562→1568|3120→3132|−0.38%|0.006031 / 0.005730|3.56°|

- 방향 경계와 component·Euler가 모두 같았다. 04 원본의 열린 edge 2245개는 그대로 남는다. 원본 제약 경계 전체가 닫혀 있다는 주장이 아니다. 암교 및 원경은 열린 edge 0, volume의 기존 외곽 448개 보존. 04 지표, 06 암교, volume의 접촉 등 고정면은 각각 24812, 5702, 7701개다. 원경은 6 m 초과 공유변 16회 분할, 정점 10개 제거로 12면 순증했다. 영역 밖 비충돌 상태를 확인했다.
- 06 암교·volume의 세 주 투영면별 16방향 외곽 지지값 최대 변화 0 m. 암교 아래 여유 8.977915 m 유지. 동굴 바닥 12.147218→12.144421 m, 천장 여유 3.897401→3.900198 m. 실제 collision에서 위쪽 암교 충돌, 겹친 암체 사이 free, 천장 hit 및 천창 통과를 모두 재확인했다.
- 공통 정책 v1. 최대 근사 법선각 12°, 새 면 품질 4√3×면적/세 변 길이 제곱합 ≥0.12로 fan 제거를 제한한다. 내부 장변 분할은 보호되지 않은 공유변만 적용한다. 경계·재질/지지 분류, 마운트, 접합과 맞닿은 다른 암체에 우선권을 둔다. 14개 이하 이웃과 최대 8회 국소 재시도, 3D 다른 sheet는 투영 구간과 0.05 m 여유로 검사한다. 부하가 큰 전체 재복셀화는 없다.

|구간|시간 median / p95 ms|heap 증가 median / p95 MB|
|---|---|---|
|04 strict|731 / 1640|244 / 247|
|04 추가 지표 처리|473 / 488|113 / 122|
|05 strict|2093 / 2783|529 / 535|
|05 추가 낙수·인접면 처리|182 / 185|64 / 69|
|06 strict|1970 / 2525|644 / 678|
|06 추가 암교 처리|298 / 312|96 / 121|
|06 추가 volume 처리|2286 / 2411|155 / 196|
|06 추가 원경 메시 처리|38 / 44|38 / 39|

세 번의 nearest-rank p95는 최댓값이다. GC 후 시작해 함수 반환 직후 heapUsed를 뺐다. 순간 피크나 GC 후 상주량이 아니며, 원경은 기존 body evaluator로 입력을 만든 이후부터 쟀다. 후보는 strict 뒤에 추가 실행하므로 양쪽 시간을 분리했다. 06 Boolean 후보의 CPU 비용이 특히 크다. 반복 checksum은 정책·JSON 파싱 후 source·기존 collision·후보 형상과 provenance를 SHA-256으로 집계한다. 시간, heap, gzip 메타데이터는 제외했다. 진단용 해시를 출고 revision으로 쓰지 않는다.

|장|3회 일치한 검증용 SHA-256|
|---|---|
|04|`1f56ee0c96c877199054554181c2f1c32fb7536396f273113bef5bc0d99fce65`|
|05|`b6cbf9cdc74a6c18d1d42136a0fcbb79a27526ae1fc35c4f53c2ff8b1942c1b6`|
|06|`8825b0dd33f2f8df6b5458ecd5dd2c767258a70a6d740542ff826390aa26d506`|

### 4. A1 판정과 재현

구현 이력은 기준 기록 `32bfaa2`, 핵심 알고리즘과 fixture `27ce316`, 실제 개구·검증과 계측 `2109916`. 비강제 push 후 원격 heads와 로컬 SHA가 일치했다. 아래 명령은 브랜치 루트, Bash와 Node 24 기준이다.

```bash
CTE_A_METRICS=1 node --expose-gc --test topview/tests/{cte-a,cte-hydrology,cte-water,cte-waterfalls,cte-surface,cte-x3-volume,cte-x6-composite,world3d-collision,worldcraft-p4a}.test.mjs
node --expose-gc topview/tests/cte-a-bench.mjs 3
git diff --check 2d7acaa2083bf6643e1f1fbfb20add49ccb2af12 HEAD
git diff --exit-code 2d7acaa2083bf6643e1f1fbfb20add49ccb2af12 HEAD -- topview/editable topview/data topview/generated web
```

최종 63/63 통과(기준 55 + 신규 8), 실제 지도 9회 계측 통과. 보존 diff 0. 연속 fixture에서는 물리 support와 두 단의 수면·절벽/낙수 sweep을 비교했다. 정식 HMAP·campaign·출고 데이터·생성 자산을 변경하지 않았다. 기존 compiler의 기초 마스크와 수계 잠금을 구분하고 기존 벽 및 낙수 생성 함수를 공유했다. 후보 모듈을 정식 진입점에서 호출하지 않는다.

## Known issues / Next

- A1은 검증한 표본에서 공통 변환이 가능하다는 판정이다. HMAP의 원래 연속 형상이 유일하게 복원되지는 않는다. 직각 감소 후에도 26 m 재질 전환과 양 끝에는 꺾임이 있다. 임의의 연속 함수에 대한 전역 오차 보증은 제공하지 않는다. analytic 수치는 명시한 곡선의 독립 계측값이다.
- 기술 화면은 기존 buildWorldTerrain의 수면·지형 좌표와 후보의 재절단 벽·수막을 대조했다. 전체 게임 조명·배우·사용자 시점이나 출고본 검증은 포함하지 않는다. 원시 화면과 로그는 Git에 넣지 않았다.
- 별도 A2 지시가 오면 동일 그래프에서 wet half 의존성, 변환 뒤 수심·flow·outlet, 표시 속성·수막 경계, 지지/편집 picking과 revision을 확정하고 05/06 실제 통합을 검증한다. 기존 volume 비용과 원경 장변 분할 비용도 재측정 대상이다. A1의 해시는 정식 저장 호환성의 근거로 쓰지 않는다.
- 통합 후보 패킷의 parse·index·HPX·AI·draw 시간, 모바일 WebGL, 열 장 합산 20%와 runtime 10% guard는 아직 판정하지 않았다. A2, A3, 전체 출고 build, master 통합 및 Pages 배포는 수행하지 않았다.

## A2 · 생산 경로와 연속 낙수

2026-12-14 사용자 후속 지시로 A2만 착수. 위 A1의 종료 조건은 당시 기록이다. 재개 시 이 절, 명세 §3~6과 최신 git 상태부터 확인한다.

### Progress · 실행계획

1. **진행 중**. 공용 compiler 통합. A1 동일 제약에서 지표·입체·원경을 처리하고 실제 05/06 strict 배치·충돌·표시 및 판본을 확인한다. 3D 비용과 보호 원인을 계측한다.
2. 수계와 연속 낙수. 최종 지형의 젖은 연결·수심·유출구, 상류 가속, 곡면과 개구 분할·착수의 좌표 및 위상, 05 교차 광선과 06 개구를 검증한다.
3. 제작·출고 경로. 기존 편집·재열기·F5·MapPlan과 정식 패킷 생성 경로에서 격리 후보를 비교한다. 02/04 회귀와 05/06 실제 사건·HPX·저장 검사를 수행한다.
4. Gate. 같은 환경의 A/B와 결정론, 대표 화면, 증거·남은 한계·재현법을 기록하고 작업 브랜치에 push한다. 정식 데이터 교체, master 반영·Pages 및 A3는 제외한다.

### Decisions / Evidence

- 로컬과 원격 A1 모두 `7e12fef`. 독립 worktree를 같은 경로에 복원하고 최신 master `aadde82`를 작업 브랜치로 병합했다(`8c0a9c1`). RLS 생명주기는 유지한다. 별도 origin/codex/rpo-cost `8d50d01`의 collision 최적화는 직접 가져오지 않는다. AGENTS·INDEX·관련 기록과 명세 대조 완료.
- 기준 명령은 위 X6 벤치. 출고본과 같은 기본값을 유지하고 A2 후보만 compiler 단위에서 선택한다. HMAP에 선택값을 넣지 않는다.

### Known issues / Next Steps

A1에서 남긴 wet half·표시 속성·분할 위상·캐시·비용은 통합 후 판정한다. 현재는 경로 통합 전이다.
