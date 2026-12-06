# CTE1 초기 지형·경사·Lab 비교 원자료

> 역사 측정: 초기HTE/CTE 비교와 고정687a0a9 시험장의 원자료다. 현재 격자/fan은 [지도 저장 규격](../../../MAP_SCHEMA.md), 실제 표면/물리는 CTE-Q/HPX, 저작은 [에디터 정본](WORLD_3D_CTE19_PLAN.ko.md)이 소유한다. 아래MAP3운영·독립Lab주소·35°/초기비용·옛실행명령은 당시 구조이며 현재 정식 게임의 선택/저장 정책이 아니다.

기준은 `origin/master`와 기획 커밋 `9bcb007e55608ad6ceb6c59f4e24b01981d6f950`다. 검토 브랜치는 `codex/cte1-infrastructure`이며 구현 커밋은 `687a0a940979b6d11b798d626eda6bf2ad763156`다. 시험장 판본은 `cte1-8fd7ab3e6d72be16`이다. `/?field=cte-lab`에서 **허공터**를 열면 같은 전투·조준·렌더러로 시험장에 입장한다. 시험장 주소는 프로필과 조작 힌트에 `honro-cte1-lab:` 네임스페이스를 사용한다. 일반 주소의 신규 입장·재도전은 기존 MAP-3 선택을 따른다. [검토 브랜치](https://github.com/sys8994/honro/tree/codex/cte1-infrastructure)

## 당시 코드와 운영 데이터

- 운영 1~10장 입력은 `topview/editable/terrain/{yeonmok,act1-NN}.tmj`다. `authoring/compile.py`가 `terrain.py`, `world3d.py`, 고도·충돌·프로필·낙수 모듈을 호출해 보행용 `*-map3.json`과 물리·미술 `*-world3d-map3.json`을 만든다. `topview/build.mjs`는 정확한 JSON을 gzip으로 제공한다. `bake-campaign.py`의 타일 베이크는 구판 평면 표시용이다.
- 구판 `worldCoordinates`가 TMJ 아틀라스의 층별 Y 보정을 역변환하며 `terrainSpace`가 수면·기초·가장자리를 보행에 적용한다. XYZ 삼각형은 `world3d-collision`의 4m 공간 인덱스를 거쳐 지지면·발사·반사·가시성에 사용된다. `install`이 저장 판본을 고르고 `campaign-field`가 MAP-3의 ID·배치를 네이티브 캠페인 전투에 연결한다.
- CTE 패킷의 좌표와 보행 정책은 `world3d-coordinates`, `terrain`, `engine`, `world3d-combat`의 선택 분기로 들어간다. 플레이어 우클릭·키보드, AI 이동 후보, 이동력 표시, XYZ 발사, 피킹과 미니맵에 연속 고도가 반영된다. 스테이지 선택·스토리·정상 캠페인 배치 경로에는 CTE 스테이지를 추가하지 않았다.

## HTE 기준선과 Lab

분모는 실활성 XYZ 패킷의 건조 `ground` 삼각형 수평투영 면적이다. 구판 물·교량·연결로·`valley`·절벽은 다른 종류의 면으로 집계했다. Lab 수면 아래의 지표는 실제 수위에서 잘라 분모에서 제했다. 고도 백분위는 삼각형 내부 선형 보간을 면적 가중했고, 국소 높이 변화는 각 삼각형 최대 Z와 최소 Z의 차이다. 보행 성분은 0.8m 간격, 반경 0.35m의 8방향 배치와 각 판본의 실제 정적 통행 검사 기준이다. 동적 유닛 점유와 턴 예산은 포함하지 않았다. [장별 원시 계측](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte1/terrain-audit.json)

| 장 | 건조 m² | 경사 구간별 면적 % (0–3 / 3–10 / 10–20 / 20–35 / ≥35°) | Z P05 / P50 / P95 m | 국소 ΔZ P50 / P95 m | 보행 성분 | 연결로 |
|---|---:|---|---|---|---:|---:|
| 01 | 1766.85 | 86.76 / 13.24 / 0 / 0 / 0 | 0 / 1.50 / 3.00 | 0 / 0.102 | 5 | 6 |
| 02 | 7145.43 | 86.16 / 13.84 / 0 / 0 / 0 | 0 / 3.07 / 6.14 | 0.050 / 0.100 | 21 | 17 |
| 03 | 5834.01 | 90.94 / 9.06 / 0 / 0 / 0 | −0.02 / 2.92 / 5.99 | 0 / 0.100 | 13 | 14 |
| 04 | 6115.42 | 83.93 / 16.07 / 0 / 0 / 0 | −0.04 / 1.55 / 4.60 | 0.050 / 0.100 | 9 | 8 |
| 05 | 8016.69 | 88.78 / 11.22 / 0 / 0 / 0 | 0 / 4.51 / 14.98 | 0.031 / 0.100 | 112 | 24 |
| 06 | 7862.93 | 86.86 / 13.14 / 0 / 0 / 0 | −0.10 / 2.97 / 7.50 | 0.043 / 0.100 | 71 | 18 |
| 07 | 8876.12 | 86.18 / 13.82 / 0 / 0 / 0 | −0.01 / 3.10 / 9.02 | 0.036 / 0.100 | 163 | 25 |
| 08 | 11910.66 | 85.72 / 14.28 / 0 / 0 / 0 | −0.02 / 4.37 / 7.53 | 0.047 / 0.100 | 79 | 20 |
| 09 | 6555.19 | 87.11 / 12.89 / 0 / 0 / 0 | 0 / 4.50 / 9.00 | 0.027 / 0.100 | 78 | 19 |
| 10 | 11286.08 | 85.08 / 14.92 / 0 / 0 / 0 | 0 / 4.32 / 8.98 | 0.043 / 0.100 | 110 | 25 |
| CTE Lab | 1754.59 | 39.98 / 0.51 / 6.57 / 42.68 / 10.27 | 0 / 1.38 / 9.51 | 0.589 / 1.777 | 5 | 2 |

## 원천과 공통 코드 계약

- `topview/editable/cte/cte-lab.hmap.json`은 schema 1이다. 세계 X/Y는 수평, Z는 위쪽 미터다. `grid.origin`은 (0,0) 정점의 세계 XY다. `heights[y*(width+1)+x]`는 절대 고도, `materials[y*width+x]` 및 `voidMask[y*width+x]`는 셀 자료다. 셀 대각선은 (x,y)에서 (x+1,y+1)이다. 일반 지표는 하나의 `surfaceId`를 가지며 삼각형 ID는 셀 번호와 반쪽 인덱스를 보존한다. Lab은 1.6m 셀에 실수 Z를 저장한다. 정밀 경사 시험 표본은 소수점 여섯 자리로 생성했다.
- `cliffEdges`의 `{x,y,axis:"x"|"y"}`는 그 정점에서 해당 축의 양의 방향으로 이어지는 격자 변이다. `splitVertices`의 `{x,y,cellX,cellY,z}`는 닿아 있는 셀을 대표로 그 정점의 연결된 면 묶음에 고도 하나를 지정한다. 비절벽 변을 따라 고도를 공유한다. 절벽을 없애면 합쳐진 묶음의 중복 override를 함께 정리해야 한다. 끝·굽이·분기의 공통 높이에서 벽 경계를 분할한다. 부호가 역전되거나 같은 수직 구간을 세 면 이상이 공유하는 입력은 해당 위치에서 거절한다. 낙차 0인 끝은 삼각형을 퇴화시키며 명시한 변은 보행 경계로 남는다.
- `water`는 셀의 세계 수위와 XY 흐름 벡터를 저장한다. 같은 지표 삼각형을 수위에서 잘라 물 표면을 만들고 물속 지표는 바닥으로 유지한다. `structures`에는 양 끝 XY와 너비를 가진 교량·계단·비탈, 수역 ID와 실제 낙수 입술을 가진 폭포를 둔다. `entities`는 세계 XY, 지지면 ID, 고도 오프셋 또는 공중 Z를 사용한다. 지형 전체, `playBounds`, `environment.cameraBounds`는 각각 세계 XY 사각형이다. 장소 메모는 `locations[].rect`와 `note`에 보존하며 컴파일러는 원문을 런타임에 전달하지 않는다.
- `src/cte/map.mjs`의 `loadCteMap`, `serializeCteMap`, `buildCtePacket`, `resolveCtePlacement`는 브라우저와 CLI에서 함께 쓴다. `world3d-collision.mjs`는 `support(x,y,ceiling,accept)`에 지지면·삼각형 ID와 법선을 반환한다. Three 변환은 메시 경계에서만 XZY를 적용한다. `movement.mjs`의 `surfaceAt`, `standIssue`, `walk`, `route`가 지지면과 몸체 크기를 공유한다.
- 최대 표면 경사는 기본 보행에서 35°까지다. 진행 방향 경사 0~10°는 기존 수평 비용이고, 10~35°에서 `sec(θ)·(1+0.5·max(0,sin θ))`까지 연속적으로 섞는다. 이 계수를 이동 속도와 예산에 한 번 적용한다. 설오의 기존 환산은 HUD 1점당 15 수평 게임 단위이며 112.5 단위가 1m다. 계단은 전체의 유효 방향 경사와 실제 통행 거리를 비용에 사용한다. 걷기는 투영 삼각형·절벽 교차점과 최대 0.16m의 중간 간격을 검사한다.
- 빌드는 원천에서 같은 충돌 삼각형과 렌더 좌표를 생성한다. 형상·물리 판본은 `cte1-…` 해시로 구분한다. 변환이 필요한 구판은 `review-legacy`로 기존 좌표를 1회 역변환하고 ID·지지면·수역·연결 정보를 검토 자료로 추출한다. 맵 재제작 때 격자와 정확히 맞지 않는 경계나 수동 배치가 필요한 위치를 그 자료에서 확인한다.

## 당시 고정판의 실행

```sh
node topview/tools/cte-map-cli.mjs validate topview/editable/cte/cte-lab.hmap.json
node topview/tools/cte-map-cli.mjs at topview/editable/cte/cte-lab.hmap.json 40 30.4 -0.7
node topview/tools/cte-map-cli.mjs build-lab
node topview/tools/cte-map-cli.mjs review-legacy topview/data/yeonmok-map3.json topview/data/yeonmok-world3d-map3.json
node topview/tools/audit-cte-terrain.mjs
node --test topview/tests/{cte,world3d-collision,world3d-ballistics,world3d-elevation,world3d-terrain}.test.mjs
node topview/build.mjs
python -m http.server 3000
python topview/tests/cte-lab.py --base http://127.0.0.1:3000/ --out _local/reports/cte1
```

## 검증과 인계

- CTE 검사와 관련 구판 지형·충돌·탄도 Node 검사 28건이 통과했다. `node topview/build.mjs`의 기존 베이크 검증과 네이티브 번들 생성이 통과했다. 최종 시험장 패킷을 별도 경로로 다시 만들어 바이트가 일치했다. gzip SHA-256은 `b65b3d2b458e0e384b56caa8b45f201ef930a09ccc42ec4a4a21945ba08247b5`다.
- 일반 입력 표본은 기본 설오·평사에서 우클릭 이동으로 시작했다. 고도 0m에서 약 6.41m까지 17.63m의 수평 거리를 이동했다. 계획 소모량은 145.24 HUD점이며 실제 소모량은 145.18점이다. MOVE 중 탄도 예측은 0회였다. 급락시로 바꾼 뒤 AIM과 저각 시점 전환을 확인했다. 45°로 축세해 발사한 첫 접촉은 XYZ (45.00968, 25.70049, 0.03200)m였고 화면 예고와 수치가 일치했다. [등반](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte1/ascent.jpg) · [조준](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte1/aim.jpg) · [입력과 착탄 좌표](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte1/play.json)
- 명시 낙차 1.05/6/9/12m와 위아래 지지면, 급경사·절벽·물의 보행 차단, 교량·계단의 양방향 연결, 경사 이동력 경계, 잘못된 접점·배치, 구판 지형 테스트를 Node로 확인했다. 시험장 보기에 공급한 표면과 물리 삼각형의 XYZ 목록을 대조했다. [절벽과 수역](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte1/cliff-water.jpg) · [자동 검사](../../../topview/tests/cte.test.mjs)
- 교량·계단 입구로 배우를 배치한 별도 전투 표본에서 실제 우클릭으로 동쪽 교량을 10.30m 횡단했고 서쪽 계단을 올라 1.05m의 윗면에 닿았다. 이동 중에는 각각 `east-bridge`, `west-stairs` 지지면을 사용했고 종료점에서는 `lab-ground`로 복귀했다. [교량 위 이동](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte1/bridge.jpg) · [교량·계단 좌표](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte1/crossings.json)
- 휘겸·담허·소단, AI와 저장 재생은 같은 시험장을 로드한 Chromium에서 기존 검수 도구로 지정 위치와 기예를 설정한 진단이다. 반탄파의 실제 벽 반사와 진목 배치, 회신참과 파산격, 공중 등불귀와 암체 내부 소환 거절, XYZ 비행 스냅샷 재생의 첫 접촉, 적 고정 고도각 역탄도 예고와 실제 피해를 확인했다. [기예·저장·AI 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte1/cases.json)
- 캠페인 연목 MAP-3 `3af7e9d0ca3d680b`와 이전 Hybrid `3c3ce7d9597b388e`의 저장을 Chromium에서 각각 다시 열어 기존 발점과 30Hz를 확인했다. 일반 허공터는 원래 MAP-3와 프로필을 사용했다. [구판 실행 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte1/legacy.json)
- Chromium Cloud SwiftShader 1320×820, DPR 1에서 Lab 전투는 19명, 25 draws/44,813 삼각형, 8개 프레임의 작업시간 중앙값 2.8ms였다. 고밀도 표본은 8장 42명, 충돌 142,514면, 22 draws/192,621 삼각형이다. 기준과 검토판의 작업시간 중앙값은 각각 44.20ms와 31.00ms였다. 기준의 첫 표본에 초기 렌더 지연이 포함돼 이 8프레임 측정으로 성능 차이를 판정하기 어렵다. 측정값은 소프트웨어 렌더러의 해당 시점에서 수집했고 모바일 실기와 하드웨어 FPS는 미측정이다. [Lab 표본](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte1/play.json) · [8장 기준 표본](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte1/dense-reference.json) · [8장 검토판 표본](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte1/dense-candidate.json)
- CTE1.5는 공통 원천을 저장하고 `buildCtePacket`으로 작업 복사본을 재생성할 수 있다. 커서 위치의 셀과 지지면은 실제 XYZ 레이 피킹 결과를 사용한다. 절벽 브러시는 연결된 fan별 override를 수정하고 기존 Notes와 미인지 필드를 보존한다. 선택지별 검사는 `resolveCtePlacement`와 `standIssue`, 최종 저장 검사는 전체 패킷 빌드를 사용한다.
- 정식 장의 변환 저작, 오버행이나 일반 복층, 에디터 브러시 응답성, 전체 기예·기기·캠페인 전수 회귀는 이번 실행 범위 밖이다. Lab 연결로는 현재 카탈로그의 재질과 지지·충돌을 사용하고 대상 장의 승인 모델 및 기믹 접합은 해당 장 작업에서 검수한다. CTE1 Lab 소품의 충돌 외피는 등록 반경 기반이며 복합 기초·세부 외피의 동일성은 후속 저작에서 점검한다.

[CTE1 구판 실행 검수 원본](https://github.com/sys8994/honro/blob/dfe391b1da2ee1651ea3f74844f3c9b3a1d68acf/topview/tests/cte-lab.py) · [정식 CTE와 에디터](WORLD_3D_CTE_PLAN.ko.md)
