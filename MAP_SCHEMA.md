# 현행 지도 저장 규격

현행 저작 원천은 CTE HMAP `schemaVersion: 1`이다. 구현은 `topview/src/cte/map.mjs`의 `buildCtePacket`·`serializeCteMap`·`loadCteMap`, 사용 절차는 [지도 저작 SOP](game/docs/topview/WORLD_3D_MAP_DRAFT_SOP.ko.md)다. 공식 01~10은 `topview/editable/cte/act1-*/`에 있다.

| 원천 필드 | 규칙과 소비자 |
| --- | --- |
| `mapId`, `schemaVersion` | 안정 지도 ID와 명시 버전. 미지원 schema는 거부한다. |
| `grid` | `origin:[x,y]`, 정수 `width/height`, 미터 단위 `cellMeters`. 수평 X/Y와 절대 고도 Z를 분리한다. |
| `terrain` | `surfaceId`, 정점 `heights`, `materials`, `voidMask`, `cliffEdges`, `splitVertices`. 하나의 실제 지형 원천에서 표시·충돌·보행을 컴파일한다. 그림만 있는 면을 지지면으로 추정하지 않는다. |
| `playBounds`, `environment.cameraBounds` | 플레이·카메라·전체 지형 범위를 구별한다. 카메라 viewport는 플레이 바깥을 볼 수 있고 발사체는 실제 외곽 지형과 접촉한다. |
| `structures` | 계단·경사로·교량 등 공통 구조. 실제 상·하면과 접근·보행·몸체 headroom을 검증한다. 그림이 겹친다고 통과를 허용하지 않는다. |
| `entities` | doodad/배우·팀·asset·위치·회전·scale 및 지지/부착 정보. ID는 같은 지도 안에서 유일하고 편집·발행·저장 중 안정적이어야 한다. |
| `water`, `waterPolicy`, `hydrology` | 고정 수위·수심·흐름과 파생 폭포/수계. 저작 원천과 자동 파생을 구별하고 같은 폭포를 이중 표시하지 않는다. |
| `locations`, `campaign`, `authoring` | 이름 있는 공간/범위, 캠페인 장 연결 및 저작 근거. 사건은 Location·실제 소품 ID를 사용한다. 사용자 메모/미지 확장 필드를 왕복 중 삭제하지 않는다. |

`campaign.json`은 `stage/mapId`, anchors·배치·actorSites·spawnSites·convoy 등 장별 연결과 휴식/출정 메타데이터를 제공한다. 실제 HMAP 지지면과 공통 compiler에서 해석한다. 숨은 좌표 추정이나 다른 휴식터로의 조용한 fallback을 만들지 않는다. 필수 서사·목표·동행·유한 증원 ID를 유지한다.

컴파일 패킷의 elevationRevision은 실제 원천의 결정론적 직렬화, bindingRevision은 캠페인 배치 규격에서 산출한다. 저장 호환은 두 판본과 명시된 승인 예외로 결정한다. [정식 반영](game/docs/topview/WORLD_3D_ACT1_CTE_RELEASE.ko.md)·[저장](game/docs/CAMPAIGN_CONTINUITY.md)

## 구형 콘텐츠와 이행 경계

`shared/data/campaign.json`의 honro-map v6는 기존 콘텐츠·배우/사건 ID와 구판 저장을 해석하는 내부 원천이다. HMAP 버전, 앱 프로필 schema 5, 코어 Profile version 2는 서로 다른 계약이다. 필드 이름이 비슷해도 버전 번호를 섞지 않는다. 기존 Project 정규화는 원래 geometry·미지 속성을 보존한다. 새로운 CTE 저작에 예전 화면 Y, ground/ribbon/branch spec, Workshop Agent API를 사용하지 않는다.

[퇴역 v1~v6 원문과 flag별 이행](https://github.com/sys8994/honro/blob/44424c083cd3664c15bc21e29cffa67f4ff52626/MAP_SCHEMA.md)은 역사 자료다. 옛 oneWay·고리쇠·결박 등 특정 저장 보정을 새 HMAP의 물리 규칙으로 일반화하지 않는다.
