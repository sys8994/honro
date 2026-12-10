# CTE-X X4 — 지형 생성 및 저작 시스템
- 2026-12-10 KST. **대표 기술 Gate PASS / runtime-only build PASS / 사용자 검수판 발행 대상.** 공개 배포 및 공개 에디터 실제 조작 확인은 발행 커밋의 Pages/Verify public topview campaign CI로 별도 판정한다.
- 기준 origin/master: `da8e7f81133341d09cbe9322d8548c3769920af8`; X3 검증 코드 fe70760 / 빌드 f5cf879 및 X3 결과 §7.
- 격리 브랜치: `work/cte-x4-terrain-authoring-20261210`. 최종 검증 코드 [7d03c226](https://github.com/sys8994/honro/commit/7d03c2260f9998ce5ea9e2e2026e7acffaecc446), 검증 빌드 [7bbd9b38](https://github.com/sys8994/honro/commit/7bbd9b388152bfe49059fb55aeec2954cd79e2a2), [최종 기술 CI 48449589162](https://github.com/sys8994/honro/actions/runs/48449589162).
- 직접 로컬 clone은 github.com DNS 오류로 불가. 원격 API 비강제 commit/격리 CI와 실제 Chromium으로 수행. 다른 작업 브랜치 및 공식 캠페인 지도 원천/패킷 변경 없음.

## 1. 기획 정정
통합 정본 §7–9, MapDraft SOP 및 Full 3D 제작 SOP에서 프리셋과 실제 스테이지 저작을 분리한다. 프리셋은 자연·미술·기하 기술만 수락한다. safeHop, 도약, 필수 동선, AI 경로, 전투, 클리어, 보행 조건, 이들을 이유로 한 seed 선택/자동 수정, 배우·적·이벤트·이동 진목 자동 배치를 금지한다. X3의 공통 물리 계약과 실제 스테이지 제작 SOP는 그대로 유지한다. LESS DETAIL, BETTER ART.

## 2. 실제 생성 및 저작
새 지도 Dialog의 일반/공동/부유는 초기 recipe의 선택이며 동일 CTE 지도 형식/컴파일러/런타임을 사용한다. 일반은 기존 프리셋 전체, 높이맵, 수계/자동 생성 및 MapDraft를 유지한다.
- 공동: great-cavern(거대한 암반 공동), pillar-cavern(석주·종유석 공동). 닫힌 암반과 내부 자유 공간, 실제 바닥·천장·벽 및 solid 석주/종유석. 불균일한 거시 형상과 높이/밀도/변이. 단면 및 내부 보기.
- 부유: empty(기본 바닥 없는 공간), central-island(중심 부유섬), archipelago(여러 고도/크기 및 암반 파편). 모두 all-void height mask, 독립 닫힌 지형체. invisible floor 없음. 빈 CTE 충돌 패킷의 명시적 emptyTerrain 표현.
- 크기/높이/밀도/변이/seed, 다시 뽑기, 실제 3D 미리보기와 확정에 동일 결정론 evaluator. GUI·CLI·MapPlan 공통 terrain-preset recipe. 일반 기존 evaluator 재사용.
- 독립 지형체 관리: 선택·이동·균일 크기·수직축 회전·복제·복사·붙여넣기·삭제. 원천 base/seed와 국소 Sculpt 연산을 보존하는 transform, 고유 복제 ID, actual geometry/충돌/탄도 일치. 전체 지도 90도 회전, 경계 확장/축소, 경계 밖 지형체 전체 제거 Crop. Undo/Redo/저장/재열기 및 기존 자유 Sculpt, 단면, 작업 평면, Smooth, Region 방향 Profile 유지.
- 기존 국소 SDF/CSG와 conforming prism 재사용. island/cavern macro field를 body-local 저밀도 격자에서 동일 tetra surface emitter로 추출한다. 별도 렌더 전용 지형/전역 고밀도 voxel 없음.

## 3. 예산 및 실측
Body 8→32, Region 8→16. 기존 local samples 180,000 및 operations 96 한도 유지. macro 간격 .2–4m, 기존 국소 .2–.5m. macro triangle 합계 예산 220,000. 실제 규모에 맞춰 body별 pitch 결정; 불필요한 재계산 감소를 위해 body mesh/base field/region의 bounded LRU 캐시 적용. Region key는 해당 지역·한 셀 halo의 원천 geometry/material/lock/recipe/body를 포함한다.

최종 CI Node runner 단회 실측(아래 100×100m, 대표 seed; 대형 공동 별도). compileMs는 해당 검사 계측 범위의 생성·컴파일 시간, 대형 공동은 meshCheck 포함. packet은 비압축 JSON 바이트, heapDelta는 실행 전후 V8 heapUsed 차이로 GC 영향이 있어 peak memory나 상주 메모리와 다르다.

| 프리셋 | Body | triangles | 생성/compile ms | packet bytes | heapDelta bytes |
|---|---:|---:|---:|---:|---:|
| great-cavern | 1 | 40,496 | 631.3 | 13,013,340 | 201,172,224 |
| pillar-cavern | 1 | 42,344 | 519.9 | 13,613,498 | -79,975,712 |
| central-island | 1 | 19,744 | 248.0 | 6,690,886 | -91,356,368 |
| archipelago | 16 | 42,604 | 447.9 | 16,001,757 | 37,396,352 |
| empty | 0 | 0 | 6.7 | 50,634 | -29,128,944 |
| 192×144m 대형 공동(높이 recipe 80m) | 1 | 35,544 | 712.8 | 12,242,844 | 미측정 |

변환된 중심 부유섬의 대표 brush preview 320.8ms, commit compile 365.4ms, 재열기+compile 376.2ms, 결과 20,032 triangles. 모든 브러시/기기에서 실시간 FPS를 보장하는 수치는 아니다. 32 Body/16 Region 동시 최대 스트레스 및 peak heap은 미측정.

## 4. 기술 검수
[최종 CI 48449589162](https://github.com/sys8994/honro/actions/runs/48449589162): 신규 X4 9/9, 영향 받는 기존 CTE/HPX/탄도 대표 회귀 56/56, 합계 **65/65 PASS**. skip 0. 실제 대표 geometry 유효성·edge incidence/winding/중복면·solid/free·실제 collision/mesh 일치, 결정론, 생성/변환/저장, transformed body brush, 기존 일반/Region 기능 검사. 모든 seed의 일반적 self-intersection 전수 보증은 아니다.
- 실제 Chromium: floating preset, 3D preview, transform, undo/redo, export/reopen PASS. cave seed reroll/section/interior, empty preview/create PASS.
- runtime-only `buildTopviewRuntime()` PASS. 공식 캠페인 원천 및 패킷 124개 SHA256 빌드 전후 동일; 기준 master 대비 diff 0. 직전 성공 Pages 발행 그래프 보호.
- 최초 작은 파편 pitch/empty collision 및 회귀 환경 오류 수정. 기본 campaign metadata guard 및 중복 GUI selector 오류 수정 후 최신 최종 CI 통과. 과거 실패를 삭제하지 않음.
- 별도 게임플레이 검사·AI 경로·도약·전투·클리어·성능 benchmark 미수행. 기존 물리 기술 회귀만 선별. 일반 사용자 HCE 공개 검사는 기준 master CI 48440234319에서 이미 별도 assertion 실패한 이력이 있음; X4 공개 단계 결과와 구분한다.

## 5. 사용법
[공개 맵에디터](https://sys8994.github.io/honro/topview/editor/) → 새 지도 → 일반/공동/부유 → 프리셋 선택 → 크기/높이/밀도/자연 변이/seed → 미리보기/다시 뽑기/확정. 공동은 단면 및 내부 보기. 독립 지형체 관리에서 변환/복제/삭제, 지도 경계/90도 회전, 기존 Sculpt/저장 기능을 사용한다. 최초 recipe는 변환 뒤에도 생성 provenance로 보존한다.

AI/CLI:
```sh
node topview/tools/cte-map-cli.mjs terrain-preset PLAN.json OUT.json
node topview/tools/cte-map-cli.mjs terrain-body-edit OUT.json COMMAND.json EDITED.json
```
`kind: "terrain-preset"`인 MapPlan은 기존 draft 명령도 같은 generator를 사용한다.
```json
{"kind":"terrain-preset","version":1,"mapType":"floating","preset":"archipelago","seed":1701,"grid":{"width":100,"height":100,"cellMeters":1,"origin":[0,0]},"playBounds":[0,0,100,100],"mapId":"x4-test","title":"하늘우물","tileset":"yeonmok","initialHeight":0,"heightMeters":40,"density":0.6,"variation":0.75}
```
변환 command 예시: `{"action":"transform","id":"실제 body ID","offset":[0,0,10],"yawDeg":35,"scale":0.8}`. 생성된 지도에서 실제 ID를 선택한다. 공통 evaluator/MapPlan Node 검수는 수행했으나 CLI 외부 subprocess 전체 인수 경로를 별도 전수 시험하지 않았다.

## 6. 남은 제약 및 X5 인계
- macro는 body-local의 거친 격자; 미세 조각은 pitch와 brush 크기 guard 제약. 기존 fine local SDF/prism 유지, macro 안에 임의 적응형 fine patch를 새로 구현하지 않음. arbitrary macro–macro union 및 Region join은 안전 거부. 미세 형상 보존과 모든 교차 상황을 전수 보증하지 않는다.
- 독립 body 변환/clipboard/map 경계 변환은 dry all-void 지형 전용. 배치물·수계·Region 등이 있는 복합 지도에는 일괄 변환을 적용하지 않음. Crop은 경계 밖 body 전체만 제거하며 body를 가르는 절단 거부. 균일 scale 및 yaw만 제공. 기존 height map 변환 경로 보존.
- 다층 자동 수계, 임의 중력/동적 지형 미구현(요청 범위 밖). Region의 기존 Profile은 유지; 본격적 암반 면군·절리·풍화·자갈 및 독립 macro surface profile은 X5 인계.
- 실제 GUI/기하 기술 검수 수행. 직접 로컬 렌더 이미지의 미술적 판단과 사용자 조작감/미술 최종 수락은 미검증·사용자 이관. 대형 지형 미세 저작 비용, packet/메모리, 임의 형상 검증 및 편집 범위 확대는 실사용 필요에 따라 개선한다.
- X5 자동 착수 없음. 공식 캠페인 지도/스테이지 수정 및 재생성 없음.
