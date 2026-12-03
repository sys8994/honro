# 혼로 Full 3D 전장 제작 SOP

> **신규 CTE 맵 제작 정본 (2026-12-03):** [AI 맵 제작 SOP](WORLD_3D_MAP_DRAFT_SOP.ko.md) 및 [MAP-DRAFT](WORLD_3D_MAP_DRAFT_PLAN.ko.md)의 Plan→Generate→Refine→Validate를 적용한다. AI는 전술과 자연 지형 의도를 설계하고 공통 초안 생성기로 전체 heightmap·절벽·수계·산길·재질·자연물을 생성한다. 세부 수정은 기존 에디터/공통 CLI에서 국소 수행. 기존 이벤트·컷씬·저장/전투 검수 계약 유지. 아래 Tiled/HTE 방식은 구판 재현. MAP-DRAFT 1 구현/CTE2 파일럿 확인 후 실제 SOP를 보완한다.


> **PERF-VEG 제작 체계 (2026-12-03 기획):** [환경 자산 성능·외형 변형·경사 적응 명세](WORLD_3D_PERF_VEG_PLAN.ko.md). 반복 자산은 원본/LOD/공유 텍스처·허용 deformation profile·자연물 접지/절벽 부착 규칙·필요 proxy를 함께 정의한다. 근경 품질 일괄 저하 금지, 실측 병목 기반 최적화. 이전 자산은 기존 의미로 보존, 자동 랜덤/새 접지 규칙은 신규 저작에서 명시 적용한다. 완료 이후 실제 구현 결과에 따라 제작 SOP를 확정한다.


> **CTE 제작 체계 전환 예정 (2026-12-02):** [CTE 정본](WORLD_3D_CTE_PLAN.ko.md)의 CTE1/1.5 완료 후 해당 맵에는 [전용 맵에디터](WORLD_3D_CTE15_EDITOR_PLAN.ko.md) 및 canonical JSON, 공통 validator/builder를 적용한다. 아래 Tiled/M3.3 Minor 절차는 기존 판본/마이그레이션용으로 보존한다. 이벤트·컷씬은 GUI가 아닌 AI가 기존 SOP 및 Location Note에 따라 구현한다. 현재 운영판은 미전환 상태다.


연목에서 검증한 경로다. 전투·캐릭터·지도 저작의 기존 원본과 담당 파일을 사용한다. 기술과 효과의 실제 XYZ 판정은 전환 기획의 별도 단계에서 다룬다. [전환 기획 §9](WORLD_3D_TRANSITION.ko.md#9-m15--3d-지형-품질-개선과-제작-표준-확립) · [Tiled 제작 SOP](PRODUCTION_SOP.md) · [환경 모델 SOP](../../../experiments/environment-3d/SOP.ko.md) · [독립 검수](../../../.agents/skills/honro-character-refinement/SKILL.md)

## 0. 장별 실시간 인게임 컷신 (2026-12-01)

Full 3D 장 제작은 지형·배우·승패·이벤트와 함께 실시간 컷신을 저작한다. [공통 스테이지 제작 SOP §6](../STAGE_PRODUCTION_SOP.md#6-대사씬-및-실시간-인게임-컷신), [컷신 제작 SOP](WORLD_3D_CUTSCENE_SOP.ko.md), [1막 후보](map-design/ACT1_CUTSCENE_CANDIDATES.ko.md)를 적용한다. 장별 TMJ 앵커/지지면·실제 XYZ 경로, 현재 GLB/리그/모션 및 renderer, 카메라/가림·가로세로 프레이밍을 함께 확인한다. 기존 이벤트와 저장·전투 상태는 소유자가 유지하며 단순 연출용 상태를 분리한다. 공용 Director와 UI 표시 계약은 각각 한 번만 마련하고 장별 엔진을 만들지 않는다. 실제 컷신의 정상 재생/스킵/재개 및 조작 복귀를 바뀐 범위에서 검수한다. 현재 단순 전장/재질 변경에서는 컷신 신규 저작 의무가 없다.

## 1. 전술 골격과 장면 예산

스테이지 카드에 전투 시야, 통로, 고저차, 물길, 주요 사건, 기본·먼 줌의 최대 가시 배우와 반복 소품 수를 적는다. 24인 일반 전투는 메인 컬러 패스 300k tris를 시작점으로 삼는다. 배우 150k, 지형 35k, 소품 70k, 월드 투사체·VFX 15k, 여유 30k를 우선 배분한다. 48인 450~500k, 드로 콜 80~120(밀집 약 150)은 실기 검증이 필요한 탐색값이다. 실제 일반 부하와 높은 부하를 각각 확인하고 장면의 비중과 병목에 따라 여유분을 옮긴다. 투명·깊이·그림자 패스와 화면 합성 비용은 별도 기록한다.

| 런타임 자산 | 기본 줌의 시작 범위 | 공유 재질의 시작점 |
| --- | ---: | --- |
| 주인공 | 12k~22k tris | 1~3개, 1024px부터 |
| 일반 적·NPC / 작은 동물·소환수 | 3k~7k / 0.5k~3k | 1~2개, 512~1024px |
| 대형·보스 | 8k~20k | 1~3개, 1024px부터 |
| 소나무 / 바위 | 2k~4k / 0.3k~1.5k | 1~2개, 512px 공용 |
| 사당·건축 / 교량 | 2k~8k / 1k~4k | 1~3개, 512~1024px 아틀라스 |
| 작은 소품·월드 투사체 | 0.1k~0.6k | 1개, 공용 맵 256~512px 또는 정점색 |

배우의 승인된 형태와 모션을 기준으로 예외를 배분한다. 같은 모델 20개를 인스턴싱해도 삼각형 처리량에는 20개가 남는다. GLB 프리미티브 수와 실제 호출 수, 설치 용량과 GPU 메모리를 구분한다. 연목 M1.5b의 활성 맵 16장은 512²다. RGBA8에 밉맵 전체를 가정한 약 21.33MiB와 브라우저 전송량, 실측 VRAM을 구분한다.

## 2. 레퍼런스, 모델, 공용 재질

절벽은 연속된 큰 마루와 발치, 갈라지는 방향, 바닥과 맞닿는 면을 먼저 잡는다. 나무와 바위는 실루엣과 뿌리·밑면의 방향을 확인하고 한국식 기와 지붕은 구조와 그늘로 읽히게 한다. 치수·원점·발점·라이선스와 GLB의 tris/프리미티브를 기록하고 [환경 SOP](../../../experiments/environment-3d/SOP.ko.md)의 Blender 원본 및 미터 단위 내보내기를 사용한다. 반복 배치는 [공용 소품](../../../topview/assets/world3d/props/)의 기하·재질과 경량 소나무를 참조한다.

| 공용 표면 | 주 사용처 | 입력과 색 공간 |
| --- | --- | --- |
| 숲바닥 | 숲길 밖 바닥, 바깥 계곡, 흙길 가장자리 | 숲 토양과 이끼 군집, Base Color sRGB · Normal/Roughness linear |
| 다져진 흙·자갈 | 길, 돌비탈, 노출 흙과 하상 | 땅의 흙과 얕은 자갈, 같은 세 채널 |
| 풍화 화강암 | 절벽, 둑, 계단과 암반 | 넓은 암면, 드문 절리, 같은 세 채널 |
| 이끼 / 젖은 자갈 | 절벽의 습한 틈 / 둑 하단과 얕은 물 | 부위별 색·노멀·거칠기와 하상색 |
| 계류 | 수면과 접안 | 물결 Normal linear, 수면색·거품은 컴파일 가중치로 계산 |

연목 M1.5b는 Poly Haven과 ambientCG의 CC0 원본을 로컬에서 받아 512px 무손실 RGB WebP로 가공했다. 승인한 색 덩어리를 되살리기 위해 숲바닥·다져진 흙·풍화 암반의 원본색을 저장소의 저작색과 오프라인에서 섞었다. 노멀과 거칠기는 외부 원본에서 줄인 채널을 사용한다. 이끼와 젖은 자갈에는 이 색 혼합을 적용하지 않았다. 원본 다운로드 URL, 라이선스와 SHA-256은 `sources.json`, 후보 가공 해시는 `runtime.json`에 있다. 실제 검토판에는 선택한 15개 파생 맵과 내부 생성 물결 노멀만 사용한다. [CC0 원본과 가공 이력](../../../experiments/world-3d/m15b-local/README.ko.md) · [공용 맵](../../../topview/assets/world3d/materials/) · [선택과 재현](../../../experiments/environment-3d/scripts/yeonmok-release-materials.py)

### 실제 게임 배율에서 조형과 수광을 분리해 고르기

실루엣 불만은 재질을 먼저 밝히기 전에 원래 접지·외곽을 얹어 본 무광 컷으로 원인을 확인한다. ART-Q 소나무처럼 큰 잎판이 바늘잎 외곽을 가리면 침엽 묶음과 빈 공간을 다시 설계한다. 화강암의 넓은 면은 먼저 같은 노멀로 이어 보고, 의미 있는 절리와 젖은 발치에만 면 변화와 표면 대비를 둔다. 절벽·교량처럼 기존 지형 패킷이 판정과 표시를 함께 소유하면 가림·지지 원본을 따로 확인한 뒤 표시 피부만 비교한다. 마루와 발치를 만든 원천 지도 형상이 남는 한계인지 기록한다.

국소광 비교는 같은 카메라·시각·배우에서 발광, 바닥 반사, 직접광, 그림자를 순서대로 바꾼다. 작은 재질 샘플보다 실제 석등 틀·목재·배우와 조준선이 들어간 화면을 사용한다. 반사는 지면에서만 보이고, 직접광은 각 재질의 법선·거리와 차폐에 반응한다. 광원에 가까운 틀이 과하게 밝아지거나 가려진 경계가 깔끔한 사각형으로 잘리면 강도 조정보다 소켓·조사 방향·원뿔 범위를 먼저 검토한다. 정적 광원이 충분한 장면은 그림자 지도를 다시 쓰는 시점과 평상시 비용을 나눠 기록한다.

캡처 도구는 새 Playwright 프로필에서 네이티브 전장 로더로 연목을 바로 연다. 오프닝 시네마와 모닥불을 건너뛰고 카메라를 한 페이지에서 차례로 맞춘다. 실제 플레이·입력·저장·경로 검수는 일반 진입을 별도로 사용한다. 첫 캡처에서 직접 진입과 일반 진입의 배우·카메라·시간대가 맞는지 확인한다.

## 3. Tiled 저작에서 런타임까지

1. **Macro.** Tiled의 Elevation, Material, Connector, Trail, Doodad에 높이·물길·판정 경계·다리·길·배치를 기록한다. 2D 저작 규격의 atlas 높이 보정은 컴파일에서 한 차례 역산한다. 배우와 조준, 실제 월드 위치는 M1의 XY/Z 변환과 동일하다.
2. **Meso.** 컴파일러가 절벽 마루와 발치, 연결부의 지지선을 고정한다. 가로로 길게 이어지는 단면을 서로 다른 깊이·폭의 암괴와 비스듬한 절리로 끊고, 필요할 때 얕은 암반 정수리를 같은 암괴에 연결한다. 얕은 덧면은 보행 원천을 바꾸지 않는다. 강둑은 단면 위치에 따라 폭을 조정한 뒤 수면과 하상을 같은 경계에서 삼각화한다. 재투영 뒤 스냅 결과에서 유효한 다각형과 중복 없는 수면 단면을 확인한다. M2 충돌은 Tiled 경계·지지면에서 단순화하고 큰 암괴와 가림, 교각 아래 통과 영역을 실제 전장과 비교한다.
3. **Micro.** 컴파일된 정점 가중치가 이끼, 습기, 넓은 표면 변화, 길의 가장자리를 정한다. 암면은 단면의 진행 방향과 표고로 UV를 얻는다. 보통 지면은 한 PBR 세트를 읽는다. 길 가장자리는 숲바닥을, 절벽과 둑은 각각 이끼와 젖은 자갈을 섞는다. 각 표면은 색·노멀·거칠기에 동일한 가중치를 사용한다. 두 노멀은 같은 방향의 UV 축에서 샘플링하고, 섞은 뒤 정규화한다. 수면과 젖은 암반은 기존 광원에서 확인한다.
4. **런타임.** 기존 공용 Three.js 장면과 카메라로 확인한다. 넓은 단면·습기·접점은 지도 원본을 변경해 다시 만든다. 지형 오류를 나무나 바위의 수량으로 가리지 않는다. 편집 원본과 게임 패킷, 검수 증거의 버전을 함께 보존한다.

자유 카메라가 켜진 장에서는 같은 위치·줌으로 기본 44°, 반대 방향의 90°·180°, 낮은 시점과 높은 시점을 검사한다. 낮은 구도에서는 절벽 뒷면·교각·수관과 맵 외곽을 확인한다. 조작 광선은 실제 월드 충돌을 사용하고, 카메라 각도는 장면이 소유한다. 광원·저작 좌표·충돌 원천은 월드에 고정한다. 카메라가 달라도 같은 발사 입력의 실탄 최초 접촉이 같은지 브라우저 검사 `topview/tests/m32_camera.py`로 확인한다. [시점과 입력 계약](WORLD_3D_POST_M3_PLAN.ko.md#5-m32--자유-카메라-후속-별도-작업)

지형과 재질을 조정할 때 원천과 출력을 함께 본다. 단면·유속은 컴파일러의 `world3d_profiles.py`, 정점 필드와 접합은 `world3d.py`, 공용 맵 샘플링은 `world3d-materials.mjs`에서 소유한다. [형상과 흐름 생성](../../../topview/authoring/world3d_profiles.py) · [전체 지도 컴파일](../../../topview/authoring/world3d.py) · [런타임 재질](../../../topview/src/world3d-materials.mjs)

연목의 수면은 불투명 메시다. 얕은 곳의 하상색은 젖은 자갈의 색과 컴파일된 수심으로 근사한다. 노멀 두 표본을 흐름을 따라 이동시키고 교각과 수변의 암석 주변에만 포말 가중치를 둔다. 컴파일러는 남북 단면마다 가장 긴 물 구간의 중심을 이으므로 분기·회귀·폭포·해안에 일반화할 근거는 없다. 그런 지형이 필요한 장에서는 편집기의 의미 있는 수로 축과 유향을 저작한다.

```sh
npm ci
npm --prefix game ci
python -m pip install 'shapely==2.1.2' 'pillow==13.0.0' 'numpy==2.3.5' 'playwright==1.58.0'
python experiments/environment-3d/scripts/world-materials.py
python experiments/world-3d/m15b-local/materials/prepare.py
python experiments/environment-3d/scripts/yeonmok-release-materials.py
python experiments/environment-3d/scripts/yeonmok-release-materials.py --check
python topview/authoring/compile.py topview/editable/terrain/yeonmok.tmj
python topview/authoring/bake_contract.py
python topview/authoring/check_world3d_regeneration.py --out /tmp/yeonmok-regeneration.json
node --test topview/tests/world3d-terrain.test.mjs topview/tests/space.test.mjs topview/tests/terrain.test.mjs
npm run build
python -m http.server 39252
```

`check_world3d_regeneration.py`는 임시 Tiled 파일의 물길 서쪽 굴곡을 편집한다. 물·둑 형상, 습기·흐름 정점 값, 보행 차단 면의 재생성을 검증하고 기존 배우·사건 앵커와 연결로가 그대로인지 확인한다. 두 교량과 두 고도 연결 구역이 같은 생성 규칙을 사용한다. 새 장을 옮길 때에는 해당 장의 의미 레이어를 같은 입력 구조에 연결하고 실제 장의 접점과 흐름을 먼저 확인한다. 다른 장 전체에 이행한 실적은 없다.

공용 Three.js 진입 모듈을 수정한 경우 `npm --prefix topview/characters ci` 뒤 `npm --prefix topview/characters run build:world`로 브라우저 번들을 재생성한다. 지형의 36° 이내 노멀 보간에는 이 번들의 기존 Three.js 유틸리티를 사용한다.

### 연목의 Minor Elevation 저작 (M3.3)

1. `editable/terrain/yeonmok.tmj`의 `MinorElevation` 객체 레이어에 정수 `seed`를 둔다. 동일한 시드에 실제 XY의 1.6m 격자와 Major 층별 독립 높이장이 재생성된다. 큰 변주는 약 0.20m·6.4–8.8m, 작은 변주는 0.07m·2.8–3.5m다. 같은 층의 길은 굴곡을 줄이고 최대 6.5cm 낮추며, 호안 접근은 변화 폭을 줄이고 최대 9cm 낮춘다. 수륙 경계, 통행 연결부와 구조물 기초에는 기존 높이를 고정하고 바깥으로 완만하게 전이한다.
2. Major 레이어를 켠 상태로 해당 층 내부에 점 또는 영역을 놓는다. 지도 메뉴 **혼로 · 선택한 미세 고도 지정**에서 `point`로 가까운 격자점을 고정하고 `flat`으로 영역의 표본 높이를 고정한다. `offset`은 지정한 양을 더한다. `smooth`는 작은 굴곡을 줄인다. `generate`와 `strength`는 지역 자동 굴곡의 세기를 조정한다. 높이는 -5~5의 정수이며 한 단위는 0.05m다. 레이어 표시로 편집 대상으로 지정한 점과 영역을 확인한다. 보호된 접점과 충돌하거나 인접 격자의 최대 0.15m를 넘겨 양립할 수 없는 고정값은 검사에서 거부한다. 오류에 붙은 Tiled 객체 이름에서 원본을 고친다.
3. 렌더와 물리 지면은 같은 XY 삼각형을 각 재질 경계에서 잘라 생성한다. 클립 정점은 같은 평면에서 보간한다. 매끄러운 표시 노멀과 물리 접촉 면의 법선은 각각 셰이딩과 시뮬레이션을 담당한다. 절벽은 격자·대각선이 경계를 지나는 위치에서 높은 층과 낮은 층을 각각 샘플링한다. 공유 단면의 실제 높이는 `low + t * (high - low)`다. 계단·경사로·교량은 원래 접속 높이를 유지한다.
4. 52px atlas 보정과 Major/Connector ID는 수평 정변환·역변환에 사용한다. 배우, 발사 소켓, 무기 피킹과 발점은 물리 지표를 공유한다. 나무와 큰 바위는 기존 회전과 원점을 유지하며 같은 면에 접지한다. 작은 비충돌 관목은 국소 법선을 따른다. 별도 미술 통합에서 자산 원점이나 지표 재분할을 바꿀 때 이 계약을 유지한다.
5. `data/yeonmok-world3d-hybrid.json`은 신규 입장과 명시적 재도전에 사용한다. 진행 중인 M3.2/그 이전 연목 저장은 보존된 `data/yeonmok-world3d.json`을 사용한다. Hybrid의 지형 판본은 `tvElevationRevision`으로 전투에 함께 고정한다. 새 저작에서 이 판본을 교체할 때 진행 중인 이전 Hybrid 전투가 필요로 하는 실제 패킷과 식별자를 먼저 보존해야 한다.

```sh
python topview/authoring/compile.py topview/editable/terrain/yeonmok.tmj
python topview/authoring/bake_contract.py
python topview/tests/test_world3d_elevation.py
node --test topview/tests/world3d-elevation.test.mjs
python topview/tests/m33_save.py --base http://127.0.0.1:39252/ --out /tmp/yeonmok-elevation-save
```

미세 고도 단독 수정은 기존 XY 전술 지형이나 이미지 bake를 갱신할 필요가 없다. Tiled 검사는 임시 저장한 실제 TMJ를 컴파일한다. 위 명령은 국소 편집, 보호 면 충돌, 같은 시드의 재현과 기존 층의 무굴곡 호환을 확인한다. 브라우저에서는 대표 연결로와 실제 회전·조준·발사 및 2장 연결을 따라간다. [실행 결과와 증거](WORLD_3D_STATUS.ko.md#m33--연목-hybrid-terrain-elevation)

### 폭포를 사용하는 장

Tiled 원천에서 상류 수면과 마루·낙하 끝점·하류 수면을 잇는다. 마루를 따라 간단한 수면 리본을 만들고, 진행 UV와 흐름을 낙하 방향으로 바꾼다. 도착 수면에는 국소 포말과 짧은 물보라를 쓴다. 보행·스킬 조건을 갖는 폭포는 방해물과 개폐 규칙을 각 상태에서 기존 게임과 대조한다. 연목은 폭포가 없는 장이다. 리본의 실제 게임 연결은 해당 장의 제작 때 입증한다. [기존 폭포 저작과 수막 검수](PRODUCTION_SOP.md)

## 4. 실제 전장 검수 및 배포

### 성능 검수는 비용 위험에 비례한다 (2026-11-30 사용자 결정)

기존 실측 기준선을 재사용하고 미술 자가개선의 시각 검수와 성능 벤치를 분리한다. 단순 색조/vertex color, 기존 동일 규모 텍스처 교체·UV/노멀 강도 조정, 작은 메시 수정은 대표 실제 화면 및 필요한 접지·실루엣 검사로 확인한다. tris/draws/재질·텍스처 수 등 기존 통계의 정적 대조면 충분한 경우 별도 FPS 측정을 하지 않는다. 예를 들어 101 tris 바위를 약 130 tris로 다듬되 인스턴싱과 재질 구조를 유지하는 변화만으로 7/24/48인 벤치 전수를 재실행할 필요는 없다.

새 텍스처 채널/큰 메모리 증가, 전체 장면의 유의미한 지오메트리/드로 증가, 셰이더·광원·그림자·후처리·투명 패스·렌더 구조 변경, 관찰된 실제 프레임 문제 등 관련 비용 위험이 있을 때만 필요한 대표 표본을 측정한다. 가능한 한 후보를 확정한 후 의미 있는 변경 단위에서 한 번 집중 측정하며, 작은 후속 조정마다 반복하지 않는다. 통합/출고에서 누적 비용이 유의미하게 바뀌었거나 기준선이 유효하지 않을 때만 전후 실기를 확인한다. M3.5의 실제 통합 전투/실기 및 모바일 검수는 별도다. 성능을 측정하지 않은 변경은 필요성/생략 이유를 기록하고 측정했다고 주장하지 않는다. 성능 목표는 유지하되 FPS가 일정한 작은 후보를 선별하는 형식적 게이트로 사용하지 않는다.

아래 명령은 관련 검수에 선택적으로 사용하는 도구 목록이지 모든 자산 수정마다 실행해야 할 체크리스트가 아니다. 미술 작업의 가장 중요한 판단 기준은 실제 게임 화면의 품질이며, 새로운 검수 프레임워크나 중복 보고서 제작을 기본 요구로 하지 않는다.


동일 지도 중심, 카메라, viewport/DPR, 줌, 입력 상태에 전후를 맞춘다. 절벽·경사로, 개울·교대, 숲길과 전체 네 구역을 촬영한다. 제작에 참여하지 않은 검수자에게 이름을 가린 실제 A/B를 준다. 발 딛는 면, 나무·다리·배우의 가림, 길의 가독성, 물의 흐름, 전투 대비를 확인한다. 명확한 접지·가림·동선 결함을 고친 뒤 영향 구역을 다시 확인한다.

```sh
python topview/tests/world3d_review.py --base http://127.0.0.1:39252/topview/world3d.html --out /tmp/yeonmok-art --evidence
python topview/tests/world3d_review.py --base http://127.0.0.1:39252/topview/world3d.html --out /tmp/yeonmok-play --routes --video --timing
python topview/tests/play_chapter.py --base http://127.0.0.1:39252/topview/world3d.html --out /tmp/yeonmok-campaign
python topview/tools/package.py /tmp/honro-world3d-release
```

첫 명령은 실제 WebGL과 전장 오버레이 버퍼를 저장한다. 프레임 시간은 캡처용 버퍼를 쓰지 않은 브라우저에서 비교한다. 장면당 삼각형·드로 콜·가시 배우, CPU 구간, 전체 프레임 간격, 텍스처 크기, 장치를 함께 적는다. WebGL2 기능·조작을 확인한 Cloud SwiftShader와 물리 GPU 성능을 구분한다. 전체 캠페인 입력과 연결부 테스트의 시작점 설정도 구분해 기록한다.

연결로의 외형 변주는 고정된 발 디딜 면에서 보간한다. 암반과 이끼를 경사 양쪽에 배치해 중앙 흙길의 색을 이어 주고, 계단에서는 밝기가 다른 디딤면과 챌면을 남겨 단차를 보여 준다. 가까운 화면과 먼 화면에서 길이 이어져 보이는지 확인한다.

접합만 다시 볼 때는 `--evidence --views ramp stairs upper-bridge cart`로 촬영을 좁힌다. 실기는 두 빌드를 각각 같은 로컬 서버와 [780M 기준 측정 도구](../../../experiments/world-3d/m15b-local/README.ko.md)로 재생한다. 동일 장치·브라우저·해상도·DPR·줌·배우 수를 기록한다. 검토판의 `--hardware --timing`은 고정 7인 빠른 점검을 제공하며 소프트웨어 렌더러에서 중단한다. 24·48인 리그 부하와 실제 전투 부하를 따로 기록한다.

촬영은 Chromium과 FFmpeg를 사용한다. Chromium 실행 파일이 `/usr/bin/chromium`과 다른 환경에서는 `CHROMIUM`으로 경로를 지정한다.

작업 브랜치에 캡처·측정과 SOP를 남기고 최신 master와 보존 대상을 비교한다. M3 이후 기본 Pages 주소의 1장과 별도 연목 검토판을 갱신한다. 일반 진입과 두 저장 키, 나머지 장의 XY 동작을 확인한다. 공개 검증은 `Verify public topview campaign`의 파일 대조 및 실제 WebGL 진입을 사용한다. [기존 배포 가드](../RELEASE_OPERATION_GUARD.md) · [연목 실측과 검수 결과](WORLD_3D_STATUS.ko.md)

## 5. M2 충돌과 미술 인계

`topview/authoring/world3d_collision.py`가 Tiled 지면과 주요 물체에서 단순 collision 패킷을 생성한다. 같은 월드에서 렌더 메시와 별도다. `world3d.html?collision=1`에서 지형·교량·소품의 실제 형태를 맞춰 본다. 휜 잎, 잔가지, 장식과 발광은 시각 자산으로 유지한다. 엄폐 높이, 다리 아래 공간, 표고·연결로, 배우 몸통·발사 소켓의 변경은 모델이나 재질 교체와 함께 검토한다. `actorWorld`의 발점과 `p.xyz`는 미터이며 Three.js에서는 `(x,z,y)`다. 공중 충돌 위치는 아래 지면에 붙이지 않는다.

```sh
node --test topview/tests/world3d-ballistics.test.mjs topview/tests/world3d-collision.test.mjs topview/tests/world3d-terrain.test.mjs
python topview/tests/world3d-combat-check.py --base http://127.0.0.1:39252/topview/world3d.html --out /tmp/yeonmok-m2 --registry
python topview/tests/play_chapter.py --base http://127.0.0.1:39252/topview/world3d.html --out /tmp/yeonmok-m2-campaign
```

첫 브라우저 명령은 실제 엔진에서 분리 복제본으로 충돌·예측·기예를 검증한다. 둘째는 네이티브 조작으로 실제 발사와 캠페인 진행을 확인한다. `worldStats.guideMs`와 `worldStats.projectileVisualMs`는 소프트웨어 렌더링을 포함한 프레임 시간과 구분한다. 실기는 [Radeon 기준 측정 도구](../../../experiments/world-3d/m15b-local/README.ko.md)를 사용한다.

연목의 풍화 암면처럼 표현만 바꿀 때는 기존 판정 메시의 정점을 보존하고 표시용 메시를 별도로 조정한다. 접합선과 교량·계단·경사로 주변은 고정한다. 작은 암편과 풀은 원래 지지면을 확인한 뒤 별도 렌더 그룹에 생성하고 월드 입력의 레이캐스트 목록에 추가하지 않는다. 변경 전후의 Tiled·충돌 패킷 해시를 대조하고 `node --test topview/tests/world3d-art.test.mjs`로 원본 지지면·가림·조준 메시의 일치와 장식 재현성을 검사한다. [연목 ART-3 실측과 재현](WORLD_3D_ART_STATUS.ko.md#art-3--지표-절벽-발치와-수변)

### M3 기본 진입과 조준 검수

빌드 후 저장 이행과 실제 입력을 기본 주소에서 확인한다. 별도 검토판은 조형·경로·하드웨어 비교에 사용할 수 있다. `--charge-frame-ms`는 충전 중 프레임만 늦춘 실제 입력 검사다. 하드웨어 성능 측정에는 이 옵션을 쓰지 않는다.

```sh
python topview/tests/world3d-promotion.py --base http://127.0.0.1:39252/ --out /tmp/yeonmok-production-save
python topview/tests/play_chapter.py --base http://127.0.0.1:39252/ --entry-only --out /tmp/yeonmok-input
python topview/tests/play_chapter.py --base http://127.0.0.1:39252/HONRO.html --entry-only --mobile --charge-frame-ms 160 --out /tmp/yeonmok-touch
python topview/tests/world3d_flight_video.py --base http://127.0.0.1:39252/ --out /tmp/yeonmok-shot
```

실기에서는 기존 [Radeon 780M 계측 도구](../../../experiments/world-3d/m15b-local/README.ko.md)를 같은 해상도와 24·48인 설정으로 다시 실행한다. 위 입력 검사로 게이지·표시 방위각·실발사·최초 XYZ 접촉을 기록한다. `worldStats.guideMs`는 프리뷰, `projectileVisualMs`는 투사체 표시 준비, `submitMs`는 CPU 장면 갱신과 제출을 포함한다. AI 재계획과 고정 물리 스텝은 `world3d-combat-check.py --registry`의 분리 표본을 함께 확인한다.

### M3.5 허공터·공간 기예 검수

일반 타이틀에서 허공터를 연다. 기존 연목의 Hybrid 패킷과 전투 상태를 사용하며, 별도 브라우저 컨텍스트에서 캠페인 저장 그대로 재개되는지 확인한다. 수련의 설정은 임시 프로필에만 적용한다. 일시정지 → 설정 → 플레이에서 실제 피격체·지형 충돌체·예상/실제 착점을 볼 수 있다. 설치 효과나 소환이 남아 있으면 명시적인 재수련으로 정리한다. 승인된 표시용 연결로 메시는 해당 지지면을 참조하고 XYZ 충돌 패킷을 그대로 둔다.

```sh
python topview/tests/m35_practice.py --base http://127.0.0.1:39263/ --out /tmp/honro-practice
python topview/tests/m35_practice.py --mobile --base http://127.0.0.1:39263/HONRO.html --out /tmp/honro-practice-touch
python topview/tests/world3d-skill-redesign.py --skill-q --base http://127.0.0.1:39263/ --out /tmp/honro-m35-skills
```

MAP-3의 TMJ는 기존 컴파일러로 전술 지도와 XYZ 충돌 패킷을 생성한다. 표준 빌드가 Tiled와 원본 JSON을 대조한 뒤 XYZ 패킷의 gzip 배포본을 만든다. 공개 검수에서 전장마다 같은 공간 데이터가 제공되는지 원본과 복원 바이트를 대조한다. 기존 저장은 저장 시점의 판본으로 열며, 새 전투와 재도전에서 새 지도를 선택한다.

정기 검수는 장별 XYZ 진입과 이동 가능 여부를 기준으로 한다. `map3-pilot.test.mjs`와 `map3-act1-extension.test.mjs`로 1–10장의 저작 동선, 비탈·계단·교량 지지면, 호송 경로를 확인한다. 공개 브라우저에서는 장별 장면을 열고 대표 구간의 실제 이동, 조준·발사 및 저장 재개를 검사한다. 몬스터 배치와 승리 조건은 설계 및 변경 범위에 맞춰 확인한다. 장별 전투 완주는 검수 필수 단계에서 제외한다.
