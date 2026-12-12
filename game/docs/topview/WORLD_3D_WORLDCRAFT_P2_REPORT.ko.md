# WORLDCRAFT Phase 2 — 입체 지형 키트와 운문재

2026-12-12 · 기준 `origin/master`의 `f53af4197`(`e56f1dd` 이후) · 작업 브랜치 `work/worldcraft-p2-terrain-kit`

[WORLDCRAFT v3](WORLD_3D_WORLDCRAFT_PLAN.ko.md) · [제작 SOP §9](WORLD_3D_MAP_DRAFT_SOP.ko.md#91-운문재로-시작하기) · [MapPlan](../../../topview/editable/worldcraft/pine-gate.mapplan.json) · **[편집용 HMAP](../../../topview/editable/worldcraft/pine-gate.hmap.json)** · [검수 카메라](../../../topview/editable/worldcraft/pine-gate.poses.json)

## 1. 결과와 적용 범위

**운문재는 06장의 높은 산악 지형을 연구하기 위한 독립 HMAP이다.** 기존 CTE 맵에디터에서 지형을 다듬고 저장한 뒤 다시 열 수 있다. 팔레트와 CLI가 같은 생성기, X3 영역, 편집 이력과 실제 CTE 컴파일러를 쓴다. Phase 1의 런타임, HPX·탄도·카메라·AI, 정식 장 원천과 배포 파일은 변경하지 않았다. master 반영, 캠페인 재생성과 Pages 배포는 Phase 3 범위다.

이 표본의 질문은 “깊은 골에 걸린 바위가 낮은 곳에서는 하늘을 가르고 높은 곳에서는 산줄기의 일부로 읽히는가”였다. 돌문 한쪽을 길게 세우고 반대편은 낮고 두껍게 받쳤다. 교각과 같은 방향으로 길게 뻗은 지맥 사이로 골이 빠져나간다. 등 뒤의 절리 암봉과 옆의 처마 같은 선반, 해가 드는 굴은 서로 다른 크기로 잡았다. 서쪽은 소나무를 모으고 돌문 앞은 성기게 비웠다. 장승·서낭 돌무더기·석등을 사람 크기의 기준으로 썼다.

프리셋은 지형 재료다. 층수·고저차·동선·사격점·통행성·전투 난도는 제작 조건에 넣지 않았다. 본편은 기복만으로 충분한 장소와 깊은 입체 지형이 필요한 장소를 섞는다. 막당 거대 오브젝트 약 2~4개는 연출 방향으로 유지한다. 정상적인 도약, 축지진목, 예상 밖의 지름길, 안전한 포격, 넉백과 낙사 활용은 플레이어가 발견할 몫이다.

## 2. 공용 저작 경로

| 구현 위치 | 역할 |
| --- | --- |
| [terrain-kit](../../../topview/editor/terrain-kit.mjs) · [terrain-preset](../../../topview/editor/terrain-preset.mjs) | 절리 암봉, 자연 암교, 절벽 선반, 산정 암벽, 관통 석굴, 분기 공동, 하늘구멍 공동, 절리 협곡을 국소 쌓기·굴착으로 생성한다. X4 단품, 다중 조합, 직접 배치가 공용 함수를 쓴다. |
| [landform-presets](../../../topview/editor/landform-presets.mjs) · [landform-compose](../../../topview/editor/landform-compose.mjs) | 기존 산등성이·골·암괴·너덜과 새 `cliff-rim`의 상승·낙차를 합성한다. 수로와 암반 도색을 공유한다. Worldcraft 모드에서만 경로·평탄지·구조물 하부 가공을 행별 `grade:true`로 제한한다. |
| [MapPlan](../../../topview/editor/map-draft-plan.mjs) · [생성기](../../../topview/editor/map-draft.mjs) · [식생](../../../topview/editor/map-draft-ecology.mjs) | `worldcraft.version=1`에서 바탕, 모듈, 실제 공백, 수계, 구조물, 체적, 식생·장식과 보호 영역을 조합한다. 자동 경로 탐색이나 전투 평가 없이 최종 HMAP을 엄격히 컴파일한다. |
| [에디터](../../../topview/editor/editor.mjs) · [초안 대화상자](../../../topview/editor/map-draft-ui.mjs) · [공용 편집](../../../topview/editor/map-draft-edit.mjs) | 기존 자유 3D 팔레트에서 키트를 놓고 밀기·당기기·다듬기, 표면과 재질을 수정한다. 선택 영역의 키트만 바꾸고 기존 Undo/Redo로 되돌린다. |
| [CTE CLI](../../../topview/tools/cte-map-cli.mjs) · [조합 CLI](../../../topview/tools/compose-stage.mjs) | `terrain-kits`, `terrain-preset`, `draft`, `draft-edit`의 `kit`·`sculpt`, `regenerate`, `assess`, `validate`를 쓴다. `--worldcraft`는 독립 Plan과 별도 출력만 받는다. 과거 장별 합성기는 이미 입체 조형한 지도에 자동 보정과 재기록을 하지 않는다. |

`at`, 폭·높이·방향, 시드와 변이, 절리·풍화와 암반 재질을 지정한다. 어깨와 정수리의 획을 기울이고 어긋나게 쌓은 뒤 구멍을 판다. 같은 `group`은 한 영역에서 합쳐진다. 별도 `sculpt`는 키트 로컬 XYZ로 추가한다. `draft-edit sculpt`는 실제 월드 XYZ의 손질이다. `ports`는 생성 시점의 기하 참고값이며 충돌면에 자동으로 고정되지 않는다.

**저장 보호.** 생성 후의 원천은 HMAP이다. 부분 재생성은 원래 Plan과 지형 계층, 선택 범위, 그룹과 ID, 현재 저장된 생성 획을 대조한다. 재생성 범위가 기존 영역을 넘거나 수동 조형과 충돌하면 원본을 유지하고 중단한다. 수동 획이 있을 때는 획을 그대로 두고 충돌하지 않는 표면만 바꿀 수 있다. 다른 지표와 타 영역, 사용자 배치는 재생성하지 않는다. 팔레트에서 개별 추가한 키트도 HMAP의 표준 `terrain.volumeSculpt`에 남는다. 독립 지형체용 X4 변형 기능의 범위는 유지했다.

## 3. 운문재의 실제 기하

월드 82×70m, 1m 격자, 시드 61307. 높이장 모듈 22개가 만든 바탕의 높이는 −18.8993~47.8667m다. 협곡 남쪽에 있는 `pool`은 수위 −8.5m, 실제 침수 94셀이다. 물과 체적 영역은 분리했다. 이 수치는 재현용 기록이다.

| 영역 | X3 셀 범위 [시작, 끝) | 하·상 레이어 | 획 | 국소 샘플 | 접합 모서리 | 암반 삼각형 |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| `crane` 절리 암봉 | (20,17)–(31,28) | 18 / 63 | 30 | 163,215 | 86 | 51,136 |
| `wind` 돌문 | (30,32)–(48,40) | 19 / 36 | 36 | 132,275 | 104 | 42,524 |
| `eave` 돌출 선반 | (54,25)–(66,37) | 15 / 41 | 16 | 134,232 | 96 | 39,568 |
| `well` 천창 공동 | (52,41)–(67,55) | 21 / 30 | 23 | 173,808 | 113 | 55,720 |

- 저장 HMAP을 다시 읽어 `buildCtePacket`으로 컴파일했다. `bodyRock` 렌더와 `terrainBody` 충돌의 좌표 순서를 맞춰 삼각형 키를 대조했다. 양쪽 각 188,948개, 불일치 0개. 지면과 체적의 모서리 방향도 대조했다. 지도 외곽 548개를 제외한 내부 337,097쌍에서 미접합 0개, 같은 방향으로 붙은 쌍 0개, 연결 성분 1개였다. 이는 기하의 연결성 검사다.
- `buildWorldCollision`에서 `supportSpans`와 `solidAt`을 조회했다. 돌문 (39,36)의 위쪽을 향한 면은 Z 3.232와 15.196m다. Z 9m는 비고 13m는 암반이다. 선반 (58,33)은 6.097과 19.249m로, Z 11m는 비고 17m는 암반이다. 굴 (62,48.8)은 바닥과 천장 위 면이 5.860과 12.918m다. 천창 (58.5,47.55)은 바닥 5.273m만 남는다. 지형층을 숨기거나 별도 통행 바닥을 넣지 않았다.
- 자동 식생은 X3 범위와 보호 여백 밖의 높이장에 먼저 정착시킨다. 최종 지지면이 달라져 탈락한 자동 후보 23개를 제외하고 287개를 유지했다. 소나무 두 유형은 50그루와 62그루다. 명시적으로 둔 장식 3개까지 290개다. 수목 후보만 검사하는 동안 큰 체적 지형을 반복해서 메시화하지 않는다. 마지막에는 암반과 배치를 모두 포함해 검사한다.
- HMAP SHA-256은 `8933ddfeba4ec21c70bf968a612bb8714ce7fb353f3eaa875a19d9835f715c2d`, 공통 패킷 판본은 `cte1-fe083fa2d560d38e`다.

## 4. 후속 조합의 작동 범위

[실행 명령](WORLD_3D_MAP_DRAFT_SOP.ko.md#96-후속-조합을-재사용할-때)으로 다음 두 조합을 만들고 저장 자료를 다시 컴파일했다. 두 자료는 제작 기능을 설명하는 소형 예제다.

- [이단 물굽이](../../../topview/editable/worldcraft/twin-falls.mapplan.json)는 기존 v2의 실제 절벽과 출수구를 사용한다. 수위 18 → 9 → 0m로, 낙차가 각각 9m인 두 물줄기가 `pot`과 `tail`로 들어간다. [추가 조형](../../../topview/editable/worldcraft/twin-falls.kit.json)은 (16,29)의 마른 옆 사면에 분기 공동을 결합한다. 추가 전 `cte1-2aba4ace6e29a389`, 추가 후 `cte1-78bd877ec399ce5c`, 재개방 후에도 자동 낙수 두 개를 확인했다. 폭포 뒤로 같은 XY에서 이어지는 동굴은 아직 지원하지 않는다.
- [암벽 곁 목재 발판](../../../topview/editable/worldcraft/timber-ledge.mapplan.json)은 (12,20)과 (36,20)의 두 마른 끝에 폭 1.9m의 `bridge / cave-platform`을 얹었다. 절벽 선반과 공존하고, 중간 (24,20)에서 발판과 낮은 골 바닥이 실제로 구분된다. `cte1-813d345925d7b8f8`. 양단 지지 방식으로 가능한 잔도 조합이다. 암벽 옆면에만 장선을 박아 굽이치는 외팔 잔도는 후속 작업이다.
## 5. 기술 검수와 재현

**편집기.** Chromium에서 기존 `topview/editor/`로 진입했다. 빈 지도에서 자유 3D 팔레트로 자연 암교를 놓았다. 별도로 작은 암교의 표면을 밀기 브러시로 깎고, 지형 선택 사각형에서 원래 10m인 암교의 설계 높이를 9m로 재생성했다. 운문재는 새 지도 대화상자에서 Plan을 읽고 3D 미리보기와 초안 적용 후 (40,20) 지면을 높였다. 각 작업에서 실행 취소·다시 실행과 파일로 저장·재열기를 확인했다. 수동 획과 부분 재생성은 각각 같은 CLI 입력의 파일과 바이트가 일치했다. 운문재의 지면을 올려도 4개 체적 획 목록은 유지됐다. 새 Plan과 기존 높이장 Plan으로 수동 편집 파일을 덮어쓰려는 명령은 모두 거부됐고 원본 해시가 유지됐다.

**렌더.** [공용 화면 검수 도구](../../../topview/tools/capture-cte-stage.py)에 선택적 `HONRO_CTE_SKY=1`을 추가했다. Playwright가 해당 탭에서만 기존 캐노피·하늘·안개·조명을 호출한다. 실제 HMAP과 에디터의 게임 뷰에서 화면을 얻었다. 게임 클라이언트에 검수 API를 넣거나 지형을 잘라내지 않았다. 운문재 7시점과 후속 조합 2시점에서 에디터 진단과 페이지 오류는 각각 0건이었다. 아래는 저장소 루트를 3000번 포트에서 제공할 때의 재현 명령이다.

```sh
sample=topview/editable/worldcraft/pine-gate
HONRO_CTE_SKY=1 CHROMIUM=/usr/bin/chromium python topview/tools/capture-cte-stage.py \
  "$sample.hmap.json" "$sample.poses.json" _local/p2/review http://127.0.0.1:3000/
```

- `stone-gate`·`pass`·`pines`는 돌문과 암봉의 실루엣, `ledge`는 옆으로 뻗은 선반, `valley`는 외곽과 물받이, `grotto`·`skylight`는 굴 외부와 내부에서 본 개구부를 확인한다. 검수 입력만 Git에 보관한다.
- **남은 시각 결함.** 특히 `valley`와 `grotto`에서 일부 암반 밑동의 색 경계가 직사각형으로 읽힌다. 주변까지 같은 건조 석회암을 이어 칠해도 X3 영역 안의 완만한 바닥은 `bodyRock`의 절벽 UV·조명을, 밖은 `cteGround`의 지표 투영을 사용한다. 경계 정점과 충돌면은 맞는다. 이 재질 차이는 Phase 1에 넘긴다. 운문재와 후속 예제를 정식 06장 미술 수락으로 계산하지 않는다.

**회귀.** [신규 검증](../../../topview/tests/worldcraft-terrain.test.mjs) 7건을 포함한 두 묶음에서 **141건 중 139건 통과**. 첫 묶음 120/122, 추가 수계 묶음 19/19. 개별 키트 8종의 실체·공기 단면, 렌더와 충돌 삼각형 대응, 그룹과 포트, 실제 공백, 보호 영역, 직접 조형 보존, 선택 재생성, 운문재 재현과 후속 조합을 확인했다. 프리셋 보행·사격·전투 검사를 추가하지 않았다.

```bash
node --test --test-concurrency=2 topview/tests/worldcraft-terrain.test.mjs \
  topview/tests/cte-x{1,2,3-sculpt-bounds,3-volume,4-preset,5-art}.test.mjs \
  topview/tests/map-draft*.test.mjs \
  topview/tests/cte-editor-{map-draft-ui,terrain,vegetation,hydrology-cache,map-size,placement-edit}.test.mjs \
  topview/tests/cte1{6-terrain-edit,7-presets,7-stamp-surface,7-guide-terrain}.test.mjs
node --test --test-concurrency=2 topview/tests/cte-{hydrology,waterfall-placement,waterfalls,water}.test.mjs
```

변경 전 `f53af4197`을 별도 경로에 풀어 동일한 의존성과 테스트로 재현했다. 경로와 시간만 정규화한 두 실패 로그가 일치했다. 기존 입력과 기대값은 그대로 두었다.

| 기존 실패 | 관찰 |
| --- | --- |
| [cte17-presets](../../../topview/tests/cte17-presets.test.mjs) | 과거 높이장 표본의 `preset-scout` 지점 (32.800000000000004, 24.8)이 보행 경사를 초과한다. |
| [map-draft-water](../../../topview/tests/map-draft-water.test.mjs) | 구판 v1의 저장 HMAP과 재생성 결과가 다르다. `maxSlopeMeasured` 실측 19.777511486045565, 저장값 20.059750241897383 등이 양쪽 실행에서 동일하게 달랐다. |

`npm run typecheck`과 분리한 복사본의 [공식 런타임 빌드](../../../topview/build.mjs) `buildTopviewRuntime()` 통과. 기존 CTE 패킷을 재사용했다. 전체 `buildTopview()`는 정식 캠페인 전 장을 다시 생성하므로 이번 작업에서 제외했다. 컷씬·모션·게임 런타임에 변경이 없으며 실기 프레임률이나 장 진행·완주를 검증한 결과는 포함하지 않는다.

## 6. 병렬 작업 인계

**Phase 1 · CTE-X6.** 재현 입력은 운문재의 `wind`와 `well`이다. 현행 `terrain.volumeSculpt`에 `id, cells, step, layers, bodyIds, ops, surfaceProfile, visualMaterial`을 저장한다. X3는 건조한 영역만 처리하며 지도당 16개, 한 영역당 96획과 180,000샘플 한도가 있다. 영역 사이에 온전한 셀이 필요하다. 이 범위에서 같은 그룹의 획은 이미 결합된다. X6에는 다음 연동을 제안한다.

1. X3 입력을 그대로 읽고 `buildCtePacket` 결과에 영역별 실제 비용, 갱신할 XYZ 범위와 안정적인 지지면 ID 대응을 제공한다. 편집 시 바뀐 영역과 인접 지면, 영향을 받는 지지점만 다시 계산할 수 있게 한다. `well`의 173,808샘플은 국소 예산에 가까운 재현 입력이다.
2. 넓은 결합부를 여러 영역에 나눌 때 경계 위치·법선·충돌의 소유권을 공유하고 겹친 XY의 서로 다른 Z 범위를 구분한다. 큰 암반의 합집합과 굴착이 경계에서 잘리지 않는지 본다. 지면에 결합하지 않은 독립체를 임의로 관통시키거나 가짜 충돌면을 만들지 않는다.
3. [지형 렌더](../../../topview/src/world3d-terrain.mjs)의 완만한 X3 밑동을 바깥 지표와 같은 월드 투영과 재질로 연속 보간한다. 절벽과 천장에는 암반 결을 남긴다. 기하·판정을 바꾸지 않고 `valley`와 `grotto`에서 각진 색 경계를 재확인한다. 이 세 항목은 X6 측 제안이다.

**Phase 3 · 06장.** [기존 장 원천](../../../topview/editable/cte/act1-06/final.hmap.json)과 [진행 원천](../../../topview/editable/cte/act1-06/campaign.json)을 먼저 대조한다. `rescue`·`objective`, `ally-ropeguard`, `westHead`·`westDeck`·`midDeck`·`eastHead`, `exit`, 호송 9행과 `lower-stone-bridge` 참조, 휴식터·증원·저장 이행을 보존한다. 자연 암교의 포트로 기존 호송 지지면을 자동 치환하지 않는다. 운문재의 지형 어휘를 가져와 장의 지리에 맞게 새로 붙이고, 실제 장의 목교와 구조·호송 사건, 기예·물리·탄도·AI·저장·재개와 대표 성능을 확인한다. 기존 포격 국소 반투명을 유지한다. 사용자 플레이로 재미와 분위기를 확인한다.

**Phase 4 · 다층 수계.** `twin-falls`의 첫 낙수 입술 (28,20), 수위 18→9m와 `hollow`를 결합 입력으로 쓴다. 현재는 낙수의 XY 투영 전체를 잠근다. 낙수 뒤의 빈 공간과 아래쪽 물, 위의 지지면을 분리하려면 높이 구간별 젖은 면·수심·낙수와 실제 수신 수역, 충돌·시야·저장 식별의 공통 계약이 필요하다. 그전에는 마른 옆 공동과 서로 다른 수역의 낙수 조합만 사용한다.
