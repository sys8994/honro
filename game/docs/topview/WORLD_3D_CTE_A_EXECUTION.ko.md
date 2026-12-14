# CTE-A 실행 기록

[작업 명세](WORLD_3D_CTE_A_PLAN.ko.md) §5 A1, 2026-12-14 UTC. 사용자 지시에 따라 A1만 수행한다. 기준은 원격 master `2d7acaa2083bf6643e1f1fbfb20add49ccb2af12`. 독립 worktree `/workspace/cte-a`, 브랜치 `work/cte-a-20261214`. 정식 HMAP·campaign·출고 패킷·master·Pages 유지. 소스 재저작, 장별 예외, 에디터·출고 경로 전환, A2/A3 제외.

## Progress

1. **진행 중** 기준 의존성과 실패 확인. 기존 strict compiler/벤치와 실제 05 낙수, 06 암체·volume, 04 건조 지표를 측정한다.
2. 대기. 공통 정책과 결정론적 제약 메시, cliff/wet 경계 복원 및 3D 보호 구현. 합성 fixture에서 실패를 수정한다.
3. 대기. 같은 코드로 실제 입력의 격리 후보를 만들고 형상·접합·개구·반복 해시와 비용을 비교한다.
4. 대기. 관련 회귀·보존 확인, A1 Gate 판정 및 작업 브랜치 push.

## Decisions

- AGENTS.md, INDEX, README, BUGFIX_CONTEXT, BUG_LOG, 명세 전체와 원격 heads 대조. 같은 작업 브랜치는 없었다. CTE-X, WORLDCRAFT 관련 기존 브랜치는 유지한다.
- `map.mjs`의 split fan과 half 주소, 지질 생성 후의 실제 삼각형, 엄격 빌드의 물/낙수·공동 절단 결과를 기준으로 비교한다. 물리 XYZ와 렌더 XZY의 winding이 다르다. 형상 복원 이동량과 이후 근사 오차를 분리한다.
- 공통 기준은 평지 70% 이상 감소, 높이 ≤0.05 m, 연속 경계 ≤0.05 m, legacy 이동 ≤0.75 cell, 3D 양방향 ≤0.10 m, 새 seam·위상·물성 오류 0, 동일 입력 반복 해시 일치. 실제 수치와 미검증 범위는 아래에 갱신한다.

## Evidence

- `git ls-remote --heads origin`과 `git rev-parse origin/master` 대조. 기준 벤치 명령은 `node --expose-gc topview/tests/cte-x6-bench.mjs 05 06`.

## Known issues / Next

05의 격자 계단과 화면의 어두운 삼각형은 별개로 검증한다. 현재 원인 미확정. 중단 후에는 이 기록과 명세, git 상태 및 최신 원격을 확인하고 첫 미완료 항목부터 재개한다.

### 1. 기준 완료, 2. 공용 구현 진행 중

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

05 worldcraft.mjs 166–212행은 연속 tier를 셀 중심 label과 축별 edge로 저장한다. HMAP → cteWaterGeometry의 두 half → resolveHydrology의 실제 cliff span → map.mjs의 충돌 quad와 recordFall의 XZY curtain으로 이어진다. 88, 54, 26, 15 m 주 낙수 top에 각각 6, 6, 6, 10 span과 0, 0, 2, 9 직각이 있다. 15 m lip의 (62,32.959934)~(57.959934,37) 계단은 이미 셰이더 전부터 존재한다. ritualGrotto.cut은 별도로 벽과 수막을 절단한다. addAutoFalls는 double-sided 투명, depthWrite=false, polygonOffset을 쓴다. 격자 계단만으로 검은 삼각형의 원인을 단정할 수 없다.

06 volume breathing-stone은 51,536면, embed wind-window는 12,108면이다. 기존 supportSpans, solidAt, sweep과 X6의 실제 개구 표본을 재사용한다. terrain-sculpt의 최소 step 0.2 m, volume 0.2~0.5 m(실제 두 지도 0.5 m), ground grid 최소 0.4 m, collision의 지지 normal.z > .35와 이동 35°, bucket 0.5 m를 확인했다. 분류 경계를 제약으로 둔다.

### 2. 구현 중간 기록

- 공용 `adaptiveMesh`는 방향이 일치하는 단일 정점 fan을 다시 삼각분할한다. 지표는 XY, body는 국소 평면으로 투영한다. 두 표면이 머무르는 평면 잔차의 폭을 단계별 누적해 내부와 edge 교차점까지 양방향 상계를 둔다. 3D는 최소 CSG 간격보다 작은 0.015 m, 지표는 0.05 m를 적용한다. 원천 ID 집합은 보수적인 coverage이다.
- 첫 시험에서 flat 2,048→236면. 06 암교 12,108→12,108면으로 실패했다. 다른 sheet와의 교차 검사에서 한 삼각형의 축만 쓰면 꼭짓점만 닿는 이웃도 거부했다. 투영한 양쪽의 분리축으로 수정한 뒤 외부 접합 보호 전 11,204면, volume 39,324면. 아래 최종 수치는 인접 물체와 기초 보호를 포함한다.
- 05 첫 경계 추출은 고정점을 먼저 잘라 반복 계단 판별에 실패했다. 전체 디지털 패턴으로 신뢰도를 판단하고 실제 이동에서는 보호점을 고정한다. 공동과 겹치는 벽 양 끝, 부분 유출구, 접합·물성 경계는 고정한다. 유효 이동에 동일 half의 affine 변환을 써서 지표, 양 fan, 벽, 수면, 낙수와 중간 절단점을 같이 옮긴다.

### 2. 자동 fixture 8/8 통과, 3. 실제 후보 검증 중

`CTE_A_METRICS=1 node --expose-gc --test topview/tests/cte-a.test.mjs`. 같은 코드로 합성 plane/hill·재질/void·고정면, 연속 곡선과 2단 낙수, 분기·고정점·불확실한 체인, 장변 분할·작은 절리, 회전과 scale을 준 판상체, 기존 X3 cave-volume, 두 seed의 관통 벽을 실행했다. 첫 곡선 시험은 수직면을 세분했을 때 부동소수점 수준 양의 normal.z를 위쪽 면으로 분류해 실패했다. map.mjs와 동일한 raw XY 외적 > 1e-7로 수정하고 다시 통과했다. 메트릭은 별도의 Three.Triangle로 정점·edge 중점·무게중심에서 양방향 거리를 확인하고 방향 있는 경계, incidence, component, Euler, 물성과 지지 분류를 검사한다.

|fixture|전→후 면|검증|
|---|---|---|
|1 / 0.8 m 평면|2048→236 / 180|88.48 / 91.21% 감소, 높이 오차 0|
|1 / 0.8 m hill|2048→1280 / 1280|상계 0.04982 / 0.04984 m 이내, 외딴 peak 유지|
|연속 대각선 / sin|구간 4~6 / 20|각 구간 65점 대조, 최대 약 4e-15 / 0.024643 m, bed/벽 및 수면/낙수 rail 공유|
|회전 31°·배율 1.25 판상체|8208→2208|닫힌 고체와 안팎 보존|
|X3 동굴·천장|28256→22822|경계 288개 동일, 천장 hit, 입구 sweep 통과, 내부 free, 종유석 여유 유지|
