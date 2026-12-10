# 현행 지도 저장 규격

현행 저작 원천은 CTE HMAP `schemaVersion: 1`이다. 구현은 `topview/src/cte/map.mjs`의 `buildCtePacket`·`serializeCteMap`·`loadCteMap`, 사용 절차는 [지도 저작 SOP](game/docs/topview/WORLD_3D_MAP_DRAFT_SOP.ko.md)다. 공식 01~10은 `topview/editable/cte/act1-*/`에 있다.

| 원천 필드 | 규칙과 소비자 |
| --- | --- |
| `mapId`, `schemaVersion` | 안정 지도 ID와 명시 버전. 미지원 schema는 거부한다. |
| `grid` | `origin:[x,y]`, 정수 `width/height`, 미터 단위 `cellMeters`. 수평 X/Y와 절대 고도 Z를 분리한다. |
| `terrain` | `surfaceId`, 정점 `heights`, `materials`, `voidMask`, `cliffEdges`, `splitVertices`. 하나의 실제 지형 원천에서 표시·충돌·보행을 컴파일한다. 그림만 있는 면을 지지면으로 추정하지 않는다. |
| `terrain.visualMaterials` (선택) | 셀 선형 인덱스(`y*width+x`) → `limestone-dry`, `rock-wet`, `cave-sediment`, `slate-weathered`. 대응 물리 재질(rock/rock/dirt/path)과 일치해야 하며 없으면 기존 표면. 시각 전용. |
| `terrain.surfaceProfile`, `terrainBodies[].surfaceProfile`, `terrain.volumeSculpt (객체 또는 배열)의 surfaceProfile` (선택) | 명시적인 실제 암반 조형. 기존 recipe 판본을 유지하며 표시·충돌을 공통 컴파일한다. |
| `terrainBodies[].visualMaterial`, `terrain.volumeSculpt (객체 또는 배열)의 visualMaterial` (선택) | rock 계열 시각 프리셋, Boolean으로 합친 body는 소유 region에서 지정한다. |
| `playBounds`, `environment.cameraBounds` | 플레이·카메라·전체 지형 범위를 구별한다. 카메라 viewport는 플레이 바깥을 볼 수 있고 발사체는 실제 외곽 지형과 접촉한다. |
| `structures` | 계단·경사로·교량 등 공통 구조. 실제 상·하면과 접근·보행·몸체 headroom을 검증한다. 그림이 겹친다고 통과를 허용하지 않는다. |
| `entities` | doodad/배우·팀·asset·위치·회전·scale 및 지지/부착 정보. ID는 같은 지도 안에서 유일하고 편집·발행·저장 중 안정적이어야 한다. |
| `water`, `waterPolicy`, `hydrology` | 고정 수위·수심·흐름과 파생 폭포/수계. 저작 원천과 자동 파생을 구별하고 같은 폭포를 이중 표시하지 않는다. |
| `locations`, `campaign`, `authoring` | 이름 있는 공간/범위, 캠페인 장 연결 및 저작 근거. 사건은 Location·실제 소품 ID를 사용한다. 사용자 메모/미지 확장 필드를 왕복 중 삭제하지 않는다. |

## 격자·절벽·지지면의 구체 계약

정점 높이는 `heights[y*(width+1)+x]`, 재질/void는 `materials[y*width+x]`/`voidMask[y*width+x]`다. 원점은(0,0)정점의 세계XY이며 음수/비정수 고도를 허용한다. 원천 셀의 논리 half0은00→10→11, half1은00→11→01이다. 원천 해상도와 실제 CTE-Q 세분 삼각형 해상도를 섞지 않는다. 안정된 cell/half/edge/triangle·surface ID로 저작/수계/피킹/배치와 컴파일 표면을 연결한다.

`cliffEdges`의 `{x,y,axis:'x'|'y'}`는 해당 정점에서 양의 축 방향의 변이다. `splitVertices`의 `{x,y,cellX,cellY,z}`는 그 꼭짓점에서 대표 셀과 연결된 fan의 높이다. 같은 fan은 공유하고 명시 절벽/void 너머는 공유하지 않는다. 절벽 제거 시 합쳐진 fan의 중복 override를 정리한다. 낙차 부호가 변하는 edge는 두 지표선의 교점에서 양쪽 방향으로 분할하며 원천 고도/절벽 ID를 보존한다.0낙차 퇴화면은 생략하고 모호한 중첩/비수밀 입력은 원인·위치를 진단한다. 자연 급경사를 자동 절벽/층으로 치환하지 않는다.

지원면 조회는 실제 XYZ·`surfaceId`·삼각형 ID·법선과 ceiling 필터를 사용해 같은XY의 교량 상판/지면·headroom을 구분한다. 최종 렌더·물리·수계/소품의 표면은 [CTE-Q](game/docs/topview/WORLD_3D_CTE_Q_PLAN.ko.md)에서 함께 파생한다. 표시 법선/미세 재질과 충돌 법선, 고형 장식물과 잎/원경을 구별한다. 일반 복층 heightfield/동굴·심연은 후속 기획이며 교량 지지면을 핑계로 별도 층 엔진을 만들지 않는다.

`campaign.json`은 `stage/mapId`, anchors·배치·actorSites·spawnSites·convoy 등 장별 연결과 휴식/출정 메타데이터를 제공한다. 실제 HMAP 지지면과 공통 compiler에서 해석한다. 숨은 좌표 추정이나 다른 휴식터로의 조용한 fallback을 만들지 않는다. 필수 서사·목표·동행·유한 증원 ID를 유지한다.

컴파일 패킷의 elevationRevision은 실제 원천의 결정론적 직렬화, bindingRevision은 캠페인 배치 규격에서 산출한다. 저장 호환은 두 판본과 명시된 승인 예외로 결정한다. [정식 반영](game/docs/topview/WORLD_3D_ACT1_CTE_RELEASE.ko.md)·[저장](game/docs/CAMPAIGN_CONTINUITY.md)

## 구형 콘텐츠와 이행 경계

`shared/data/campaign.json`의 honro-map v6는 기존 콘텐츠·배우/사건 ID와 구판 저장을 해석하는 내부 원천이다. HMAP 버전, 앱 프로필 schema 5, 코어 Profile version 2는 서로 다른 계약이다. 필드 이름이 비슷해도 버전 번호를 섞지 않는다. 기존 Project 정규화는 원래 geometry·미지 속성을 보존한다. 새로운 CTE 저작에 예전 화면 Y, ground/ribbon/branch spec, Workshop Agent API를 사용하지 않는다.

[퇴역 v1~v6 원문과 flag별 이행](https://github.com/sys8994/honro/blob/44424c083cd3664c15bc21e29cffa67f4ff52626/MAP_SCHEMA.md)은 역사 자료다. 옛 oneWay·고리쇠·결박 등 특정 저장 보정을 새 HMAP의 물리 규칙으로 일반화하지 않는다.

### ENV-A2 P2 선택 저작 필드

- `environment.look: 'cave'`: 신규 공동 지도 기본 조명·수면 외형. 기존 HMAP에는 강제 적용하지 않는다.
- `structures[].style`은 교량에서 선택하는 외형이다. `cave-timber`, `cave-stone`, `cave-platform`이 있으며 생략하면 기존 목교를 사용한다. 새 외형은 CTE가 계산한 동일 상판 끝점과 폭에서 교대·장선·난간의 비보행 형상을 컴파일한다. 높이·폭·상판 아래 여유는 기존 구조물 계약을 따른다.
- `terrainBodies[].environmentZone` 및 `terrain.volumeSculpt` 각 region의 `environmentZone`: `cave`, `mountain`, `abyss-dark`, `abyss-blue`, `abyss-red` (없음 = 기본). 최대 8개, 실제 컴파일 XYZ 경계에서 파생하며 충돌 형상은 변경하지 않는다. 결합된 body가 아닌 region에 저작한다.
- `entities[].terrainMount.triangleId`: 표면 부착 장식의 실제 CTE 삼각형 식별자. x/y/z는 접점. 해당 삼각형이 사라지거나 법선 방향이 맞지 않으면 검증 오류를 반환한다. `terrainPose`는 컴파일 파생값이다.
- 공용 doodads 카탈로그의 선택 `name`, `thumbnail`, `surfaceMount`(wall/ceiling/any), `practicalLight`, `collisionRings`(GLB 로컬 XYZ ring 배열)는 기존 모델·물리 계약을 확장한다. 환경 프리셋·지역 태그는 물리 재질 및 배치 허용 지역을 바꾸지 않는다.
