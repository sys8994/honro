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
