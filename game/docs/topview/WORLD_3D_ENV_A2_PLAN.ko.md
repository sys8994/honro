# HONRO ENV-A2 — 개방형 환경 애셋 라이브러리 및 2막 동굴 제작

작성: 2026-12-10 KST · 사용자 기획 진행 승인 · 상태: **기획, 구현 미착수**.
검토 기준 master: eb543799b9a31c5f1bc1a8c342b58bffbe4f8589 (CTE-X5 통합). 각 구현 단계 착수 시 최신 origin/master 및 병행 작업을 재확인한다.

## 0. 목적·정본·범위

2막 실제 지도 저작에 앞서 1막 환경 자산을 확장하여 동굴 terrain/object/structure/environment를 실제 맵에디터에서 사용할 수 있게 한다. 타일셋은 배타적 맵 종류가 아니라 검색·분류를 위한 지역 태그이다. 산지와 동굴을 같은 HMAP에 자유롭게 섞어 사용할 수 있어야 한다. 미래 도시·왕궁·해안·대숲·하늘우물·무명사도 동일 체계에 추가한다.

- [AGENTS](../../../AGENTS.md), [분야별 정본](../INDEX.md), [Full 3D SOP](WORLD_3D_PRODUCTION_SOP.ko.md), [맵 저작 SOP](WORLD_3D_MAP_DRAFT_SOP.ko.md), [HMAP 규격](../../../MAP_SCHEMA.md), [CTE-X](WORLD_3D_CTE_X_PLAN.ko.md)·[X5 결과](WORLD_3D_CTE_X_X5_REPORT.ko.md), [HPX](WORLD_3D_HPX_PLAN.ko.md), [HLS](WORLD_3D_HLS_PLAN.ko.md), [PERF-VEG](WORLD_3D_PERF_VEG_PLAN.ko.md)를 계승한다.
- 본 문서는 환경 카탈로그·CTE 연동·실행 순서의 ENV-A2 승인 실행 기준이다. [ART-A2](WORLD_3D_ACT2_ASSET_PLAN.ko.md)의 B01~B10 개별 미술·치수 후보·기능 소켓·랜드마크·서사 요구와 [1막 자산 카탈로그](ACT1_3D_ASSET_CATALOG.ko.md)를 계승한다. 중복 제작을 금지한다. ART-A2의 Tiled/HTE 전제·분리된 엔진 및 제작 브랜치 지시는 현행 CTE/MapPlan/HMAP 및 이 계획으로 대체한다. [CAVE-1](WORLD_3D_ACT2_INFRA_PLAN.ko.md)의 서사·기믹·공간 계약은 실제 장 제작에서 현대화하고 보존한다.
- [2막 1~5장](map-design/ACT2_01_05_MAP2_DETAIL.ko.md), [6~10장](map-design/ACT2_06_10_MAP2_DETAIL.ko.md), [컷씬](map-design/ACT2_CUTSCENE_DETAIL.ko.md), [MAP-REST](WORLD_3D_MAP_REST_PLAN.ko.md)의 의도와 ID는 변경하지 않는다. 2-2와 2-10의 혼합 환경 저작 능력을 제공하되 정식 장의 경로나 이벤트를 이번에 재설계하지 않는다.
- 이번 과업은 CTE-X6, 별도 동굴 엔진, 별도 애셋 에디터, 물리·전투·내비게이션 개편, 다층 수계 신규 지원, 신규 몬스터/리깅, 실제 장 11~20 제작·전면 게임플레이 검수를 포함하지 않는다. 지도 프리셋의 자동 동선·전투 가능성도 요구하지 않는다. LESS DETAIL, BETTER ART.

## 1. 실제 코드 검토와 주요 위험

기준 SHA에서 확인:
- topview/src/cte/map.mjs: GROUND_MATERIALS는 grass/path/dirt/rock 4종, 수계 substrate는 배열 indexOf를 사용한다. triangle 그룹과 충돌 material, Doodad surfaces 검증이 이 지표에 의존한다. cteRevisionPayload는 cte, collision, placements, 수계 등을 포함한다. 메타데이터나 새 packet 필드가 기존 revision을 불필요하게 바꾸지 않게 해야 한다.
- topview/src/cte/rock-surface.mjs: granite-fractured, vertical-joints, layered-weathered; Height Map의 단일 rect profile·64셀 건조 암반 제한. X5의 geometry profile/3D body/volume 지역 도구는 유지한다.
- topview/editable/terrain/doodads.json: 공용 ID/footprint/physical/surfaces/art/act1Model 등의 실제 정의. map.mjs의 doodadVisual 및 foundations, cte/solid-scenery.mjs, cte/mount.mjs와 여러 렌더 소비자가 모델 정보에 의존한다. act1Model을 단순 문자열 치환하거나 신규 병렬 모델 registry를 만들지 않는다.
- topview/editor/editor.mjs 및 ui.mjs: 이름/썸네일/favorites/재질 swatch 일부 하드코딩. 현재 검색·분류/배치/브러시를 확장한다.
- topview/src/world3d-materials.mjs: 기존 공유 PBR 및 terrainField, 물의 waterLook 파라미터와 substrate별 하상 색상; world3d-look.mjs에 cave 및 scene-level look. world3d-terrain.mjs의 재질 캐시와 HLS를 재사용한다. 현행 수면 프로필이 지역별 독립 uniform이나 국소 광원 반사를 이미 지원한다고 간주하지 않는다.

## 2. 공통 라이브러리 계약 (P1)

### 2.1 데이터 소유권
- Terrain: 물리 지표(기존 4종) / 시각 재질 / 표면 형상 profile을 별개 개념으로 취급한다. Object: 자연물·건축·생활·시설·랜드마크. Structure: 교량·계단·경사·폭포 등 기존 구조물 기능과 호환 외형. Environment: Look·물 외형·안개. 기존 각 정의의 소유권을 유지하고 공통 읽기/검증 인터페이스를 제공한다. 단일 모놀리식 JSON에 전부 복사할 필요가 없다.
- regionTags(필드명 후보) 다중 태그: common, mountain, cave, village, temple, city, palace, coast, bamboo, skywell, mumyeongsa. 현재 실제 애셋에 적합한 태그만 지정하고 미제작 지역은 필요 시 확장한다. kind/category와 regionTags는 독립; common은 반복 사용 가능한 자산의 분류이지 자동 충돌 예외가 아니다.
- 맵에는 필수 tilesetId를 도입하지 않는다. 지역 태그는 추천/필터/검색만 담당한다. 서로 다른 태그의 재질/오브젝트/구조를 자유롭게 조합한다. 지지면·headroom·실제 footprint·표면·충돌·상호작용 제약은 종전과 동일하게 적용한다.
- ID 안정성: 기존 ID, GLB 경로, 카탈로그 데이터, scale/rotation, 배치 좌표, 모델·충돌·mount·HPX 값 및 공식 지도 유지. 기존 파일 경로를 지역 태그에 맞춰 이동할 필요 없음. 모델 필드가 act1Model인 경우 기존 이름 자체는 호환 계약으로 유지 가능하다. 일반화가 필요하면 단일 정규화 accessor/alias로 후속 애셋을 처리하고 기존 packet 표현을 유지한다. 동등하지 않은 양쪽 값은 조용히 우선순위로 덮지 말고 오류 처리한다. 각 소비자 audit 선행.
- 최소 메타데이터: stable ID, 표시 이름(한국어), 종류/세부 분류, 지역 태그, 검색 문자열 및 실제 thumbnail/기존 썸네일 fallback. 모델/물리/배치 데이터의 중복 정의 금지. 메타데이터는 packet의 판정·revision 입력에 복제하지 않는다. 등록 누락·중복 ID(종류 내), 태그 오류·잘못된 참조를 검증한다. 기존 등록 대상의 검증은 기존 특수 예외(예: 도구용/비팔레트 항목)를 유지한다.

### 2.2 기존 에디터 통합
- 기존 지형/장식물/유닛·건물/구조물/위치 레이어와 브러시·선택/Undo·Redo를 유지한다. 지역 필터 기본 전체, 기존 category/favorites와 조합, ID/이름/검색 태그 검색. 필터에 없는 배치 자산도 선택·변환·삭제 가능; 기존 저장 열기/내보내기에 필터 영향 없음.
- Terrain의 현재 4종 swatch와 Profile 목록도 동일 태그 읽기 계약을 따르도록 하되 P1에서는 기존 4종의 의미와 저작 값을 그대로 유지. 실제 Structure/Environment 타입은 기존 소유 정의에서 필요한 메타데이터만 연결; P1에 신규 조명/안개 UI는 없음. 필터 적용으로 도구가 사라지거나 현재 선택을 자동 변경하지 않는다. 신규 자산의 실제 3D 썸네일은 생산 단계에서 생성; P1의 기존 표시 자원은 유지.
- 별도 타일셋 선택 화면·새 툴바·새 독립 카탈로그 관리 앱 금지. 필터 선택은 UI 상태이지 맵 저장 또는 캠페인 revision 조건이 아니다.

## 3. Terrain 제작 (P2)

### 3.1 재질
초기 8종 후보. 건조 석회암(rock), 습윤 암반(rock), 이끼 암반(rock), 동굴 퇴적토(dirt), 인공 절삭 암반(rock), 풍화 판석(rock/path 저작 의도), 석회질 침전층(rock), 지하 하상(rock/dirt 저작 의도). 매핑은 표시 선택과 별개이며 기존 지표·HPX 마찰/배치 정책을 바꾸지 않는다. 물 밑 시각 재질도 기존 수계/유효 침수 판정과 분리한다.
- 기존 GROUND_MATERIALS의 순서/숫자 인덱스·물리 판정은 유지. 독립적인 시각 material ID는 명시적 선택 시만 저작·컴파일·렌더에 전달한다. 단일 기본값만 가진 옛 HMAP의 의미와 표시 결과 유지. schema 변경 시 버전/이행 문서와 이전 roundtrip 테스트; 미지 ID를 조용히 다른 재질로 저장하지 않는다.
- 자연스러운 산지↔동굴, dry↔wet, rock↔sediment 경계의 기존 혼합·UV 스케일·wet-bank/flow를 활용한다. 높이 변화나 측벽·천장에 UV 늘어짐 방지. 기존 PBR/atlas 우선, 석회암/유석 등 의미 있는 신규 원천만 추가. 기존 terrainField의 물리 substrate 채널을 재정의하지 않는다.
- 시각 재질만 바꾼 경우 실제 mesh/collision/물리 저장 판정을 바꾸지 않는다. 기존 revision/hash의 구조와 값은 보호하고 시각 갱신·캐시 무효화가 필요한 경로는 별도 확인한다. 넓은 revision payload를 일괄 제거하거나 기존 검사를 느슨하게 하지 않는다.

### 3.2 Surface Profile (메시)
신규 3종 목표: 석회암 용식형(불규칙 굴곡/침식 홈), 유석 침식형(중력 방향 둥근 큰 굴곡), 파쇄 암층형(방향성의 큰 판석과 절리). 화강암·수직 절리·판상 풍화암은 그대로 사용.
- CTE-X5의 region/body/Height Map profile/기존 recipe를 확장. 서로 구별되는 큰 형상과 음영을 우선하고 미세 노이즈/전체 메시 고밀도화 금지. 기존 version 1/2 recipe 결과 보호.
- 공동의 거시 형상은 기존 생성/자유 조형이 소유한다. Height Map 64셀·보호 조건을 무작정 해제하지 않는다. 필요할 때만 복수 국소 profile의 우선순위/겹침/제거를 지원하고 실제 검증 후 범위를 확대. 새 독립 Boolean/voxel 엔진 금지.
- 렌더와 충돌은 동일 컴파일 형상. support/surfaceId/triangleId와 headroom·접합·winding 보존. 새 material/profile의 authoring 데이터는 copy/paste, crop/resize/rotate/mirror, Undo/Redo, save/load 및 MapPlan/HMAP 공통 경로에서 변환 또는 명시적인 안전 거부 처리한다. 시각-only와 실제 geometry 변화의 revision 구별.

## 4. Environment 제작 (P3)

### 4.1 조명과 지역 전이
HLS와 기존 cave look부터 활용. 자연광 입구(회녹), 깊은 동굴(회청/회갈), 마을(작고 따뜻한 amber 생활등), 잠운사(절제된 법등), 묵종(저채도 냉광·희미한 암홍). 2막에서 무명사의 전면 왜곡을 선취하지 않는다.
- 맵 기본 look + 저작된 국소 환경 영역. 기존 영역 UI를 재사용할 수 있는지 검토하고 최소 3D 범위(Z 범위 또는 surface/volume 연계)를 제공하여 같은 XY 상하층을 구별한다. 경계 blend 거리, 우선순위/겹침 결정론, 외부 fallback을 정의. 화면/플레이 기준의 안정된 blend를 공통 runtime/editor/F5에서 사용하되 턴/카메라 이동 때 깜빡임이나 급격한 노출 변화 방지. 첫 구현은 근사적인 look 전이이며 실제 GI/실시간 광 전달 엔진 아님.
- 국소 등불은 필요한 일부만 실제 광원(예산/거리 제한), 다수는 emissive 표시. 천장 cutaway는 카메라 표시만 변경하고 환경 분류, 날씨, 광원/물리 충돌을 변경하지 않는다. 실외 강우가 닫힌 공간에 관통하지 않는 기존 계약을 유지한다. 배우·조준선 가독성 확보. 지도마다 전역 look만 강제하는 방식으로 혼합 구역을 대체하지 않는다.

### 4.2 수면
지하 정체수 / 지하 흐름수 두 외형 후보. 동일 수계, 다른 하상/투과/광량/국소 반사·색상·거품·잔물결. 얕은 물의 바닥은 보이고 깊은 물은 어두운 청록/회청색; 검은 페인트처럼 보이지 않게 한다. 기존 수위·depth·flow/폭포/배수/침수·HPX는 변경하지 않는다. 외형 기본값은 기존 산지. 한 지도 다른 수역에서 look 혼용 가능하게 하며 기존 uniform/material cache의 공유로 색상 오염이 발생하지 않게 한다. 반사 효과는 기존 셰이더 근사 우선, 신규 실시간 반사/GI 금지. 다층 수계 지원을 본 작업으로 확대하지 않는다.

### 4.3 Abyss
Natural(암흑), Cold(회청 안개), Glowing(암홍 발광), Fading(발광 강도 감쇠) 4 preset 후보를 한 공용 depth/color/density/emissive 함수로 표현. Fading은 별도 셰이더가 아니라 파라미터 보간. 실제 CTE void/crevasse와 연계한 국소 3D 안개/깊이 효과이며 절벽 기하/낙사·피킹·통행과 독립한다.
- 깊이에 따라 안개가 증가하고 발광은 아래에서 은근히 드러난다. 물/용암/검은 충돌판/평평한 발광판 금지. 카메라 회전·저각에서도 안개판 끝, 위층 오염, 갑작스러운 경계 노출을 피한다. 불투명 지형·배우에 올바른 depth 처리, 안개 자체는 보행·포격 차폐나 피킹 대상으로 등록하지 않는다.
- 낮은 비용의 기존 fog/공간 마스크/제한적 볼륨 근사부터. 전역 volumetric engine/Bloom 남용 금지. 광원을 전역 붉게 하지 않는다. 장차 skywell/무명사에 색상·높이·강도를 파생할 수 있게 한다. 초자연적 물리·턴 효과는 이번 범위 밖.

## 5. Object·Structure 제작 (P4, P5)

### 5.1 자연물·생활 (P4)
- B01/B02: 동굴 침식암·낙석·판석·암설, 종유석(가늘고 긴/굵은/군집), 석순(낮은/뾰족/군집), 자연 석주(대형·연결), 유석 커튼·벽면 돌출암. 파생 모양은 seed/scale/rotation/기존 variation 재사용. 실제 저작 지형체 석주는 CTE로 생성할 수 있게 하고 소품과 구별한다.
- 식생: 이끼 재질+작은 군집, 암벽 부착 이끼, 소형 고사리·바위틈 풀, 매달린/흘러내린 뿌리·덩굴, 작은 버섯/균류. 입구·천창·광원 주변의 제한적인 생태. 깊은 암굴에 녹색 숲/발광 버섯·형광 수정 남용 금지. 기존 소나무/고사리/산풀은 자유롭게 사용.
- B04/B05/B06: 암벽 기대 민가·돌집, 굴 주거 목재 입구/천 가림, 저장·작업굴, 낮은 작업장·장터, 절벽 생활 발판/축대/난간, 호롱·벽걸이 작업등·법등·촛불·공물·항아리·석공 작업대. 기존 hut/shed/stone_lantern/cargo/장작/평상/목책/제단 등의 구성 파트를 우선 사용. 시각적으로 다른 생활 모습, 평탄한 기초와 통행폭 보존. 2-4의 불규칙한 여러 높이의 주민 생활 공간이 성립할 모듈 구성.
- B06 gateway: 자연 개구, 보강굴, 석문, 하강형. 실제 통행 개구는 CTE 지형 저작과 통합하고 문틀/외형은 조합 파트. 장식 입구는 장식임을 식별. 구체적 개구/폭 후보는 ART-A2.
- 공통 제작 계약: metre 단위, 기존 glTF Y-up→world XYZ 변환·anchor/pivot, 크기, footprint, 권장 지지면·방향, 배치 오프셋/법선/지정 surface·triangle, 조명 소켓 및 모델 부품. 바닥/벽/천장 부착을 명시적으로 구분한다. P4 필요한 최소 부착 기능만 기존 CTE picking/attachment로 일반화; 실제 지지면 없으면 허용하지 않는다. 동일 XY의 잘못된 층에 붙지 않고 이동/회전/복제·재로딩 및 지형 수정 뒤 재검증/안전 거부. 단순 D(장식/비충돌), T(고형·지형/엄폐), F(기능 부품/후속 연결) 분류를 명시. 작은 이끼·뿌리 장식은 비충돌; 큰 석순·석주·벽·발판의 실제 통행/포격 차폐는 HPX 정합. 임의 시각 높이의 충돌 복제 금지. 기능 모델을 새 actor/event로 만들지 않는다.

### 5.2 시설·랜드마크 (P5)
- B07: 기존 CTE 교량/계단/경사로용 동굴 돌교·고소 목교, 난간·교대·장선/파손 segment 외형. 길이·폭·실제 지지/충돌은 Structure가 소유. 별도 가짜 도보 발판 없음; 2-8 상·하층 clearance 보존. B08: 수차·수문(열림/닫힘), 인양틀·축·밧줄·도르래·사슬·버팀목·고정구·작업 수레/도구. 기존 actor 및 소켓/모델 재사용 확인. 기능의 실제 이벤트·판정은 후속 장 제작.
- B09: 잠운사의 작은 한국 절간과 거대 마애형 석불(높이 10~14m 후보). 큰 암벽에서 형상이 자연스럽게 드러나고 작고 따뜻한 절간과 대비. 보스/괴물화·붉은 눈 금지. B10: 묵종(지름 6~8m, 높이 8~12m 후보), 절제된 한국 범종 실루엣·산화 청동. 몸체, hang/lip/resting datum, 고정구/받침·인양부·sweep 여유를 별도 모듈/피벗/소켓으로 제공. 매달림·안착 외형 상태를 동일 모델로 지원하되 Stage18 실제 기믹·이벤트와 공격 판정은 바꾸지 않는다. 종 자체는 처치 대상이 아니다.
- 신규·파생 object 30~45종(초기 범위; 독립 GLB 수량 아님), 재질 8·profile 3·물 2·심연 4·핵심 랜드마크 2는 제작 기준 후보이며 무의미한 변형으로 수량을 채우지 않는다. B01~B10 요구 누락/대체·수량 조정은 보고. 기존 1막 자산의 전역 재색칠 금지. 출처·라이선스(자체/CC0 또는 적법), 저작 원천·가공·실제 치수, 공유 메시/PBR/atlas, LOD/instancing 및 3D 썸네일 기록. 실제 카메라의 미술적 완성도 우선.

## 6. 장별 활용과 경계

| 장 | 필요 조합 |
|---|---|
| 2-1 | 기존 산지 자산 |
| 2-2 | 산지와 동굴 입구/전이, 이끼·뿌리 |
| 2-3 | 석문·동굴 암반·석주 |
| 2-4 | 거대 공동의 다단 마을, 민가·생활등·발판 |
| 2-5 | 좁은 저천장 S형 수로, 습윤 암반·수문·수차 |
| 2-6 | 잠운사·석불·법등·절벽(약한 심연 암홍) |
| 2-7 | 심연 교량·인양축·작업턱 |
| 2-8 | 비대칭 하강 공동, 묵종·크레바스 발광 안개 |
| 2-9 | 2-8 원천 재사용, 안착·천도·촛불·감쇠 |
| 2-10 | 동굴에서 외부 산지로 점진 전이 |

장별 실제 경로·고도·전투/휴식터·전환은 MAP-A2 후속. 이번 작업은 장별 요구를 충족하는 사용 가능한 애셋을 확보하는 일이다.

## 7. 단계별 구현 및 수락

각 단계는 독립적으로 기존 master의 동작을 깨지 않는 완결 단위로 작업. 작은 단위 commit, 최신 원격과 병행 세션 대조, 비강제 통합. AGENTS의 공식 빌드·Pages 및 최소 확인을 변경 범위에 맞춰 적용한다. 임의 후속 착수 금지(사용자가 다음 단계 지시). 전체 계획/문서 상태를 구현 완료로 혼동하지 않는다.

| Phase | 범위 | 선행 | 완료 기준 |
|---|---|---|---|
| P1 Open Library | 기존 카탈로그 일반화·태그·검색/필터·호환 | X5 | 기존 자산으로 혼합 태그 편집, 1막 원천/물리/revision 보존, 공식 에디터 접근 |
| P2 Cave Terrain | 시각 재질·신규 profile·저작/컴파일·표면 혼합 | P1 | 산지/동굴 재질 혼용과 동굴 형태, 공통 geometry/HPX 및 이전 HMAP 호환 |
| P3 Cave Environment | 동굴 조명·3D 지역 전이·수면 외형·Abyss | P2 | 한 지도 국소 전이/수면 혼용/심연, 시각과 물리 분리, F5 |
| P4 Cave Objects | 자연물·식생·민가·생활등·입구/부착 | P1~P3 | 실물 팔레트·배치/접지/충돌/부착·미술 조합 |
| P5 Facilities & Signature | CTE 구조 외형·작업 시설·잠운사·석불·묵종 | P4 | 모듈·소켓·충돌/clearance 계약 및 대표 구도 |
| P6 Integration | 실제 에디터·공용 카탈로그·4개 대표 조합·인계 | P1~P5 | 정식 에디터/F5에서 직접 편집·저장·재개·발행, 카탈로그와 후속 저작 SOP |

### 7.1 P1 상세 범위 (최초 실행)
1. 현재 소비자 조사: 기존 doodads.json, terrain palette, 실제 profile/structure/look 정의, compiler/packet/renderer/MapPlan/mount/solid-scenery·build 경로에서 중복/하드코딩 및 revision 영향 파악. 실제 파일과 baseline SHA 기록.
2. 기존 카탈로그를 확장해 regionTags·표시 이름/분류/썸네일/검색 metadata의 단일 읽기 경로를 마련. existing 1막 등록 대상의 태그·공통 자산 구분을 실제 용도 기반으로 채운다. 기존 행에서 물리·모델 값을 수정하지 않는다. 필요한 accessor만 도입; 일괄 act1Model rename이나 ID/path 이동 금지. 기존 4개 terrain swatch/현 profile·기타 환경 정의에 현재 의미대로 metadata 연결.
3. 기존 에디터 팔레트에 지역 필터 전체/공통/산지/동굴/마을 등 적용 가능한 태그를 제공. 기존 분류/검색/즐겨찾기와 공존; 실제 현재 palette entry로 (예: 산지 소나무 + 동굴/공통 태그 석등·암반) 같은 테스트 HMAP에서 배치/선택/변환/Undo/Redo/저장 및 재열기. 필터에 의해 지도 내용이나 실제 적합성 판정이 바뀌지 않는다. P1에는 실제 신규 cave mesh/material이 없으므로 이 표본을 동굴 미술 완성이라 보고하지 않는다.
4. 기준 SHA 대비 공식 01~10 HMAP/campaign 원천 파일 변경 없음 및 기존 컴파일 산출물의 물리 geometry, collision, placement, hydrology, elevation/binding revision 동일 확인. 가능한 경우 기존 packet/발행 목록 hash 비교. 메타데이터가 기존 revision에 영향을 주면 원인 제거, 기존 저장 검사를 약화하지 않는다. 단위/통합 회귀: 다중 태그·검색/분류·region 무관 배치·실제 invalid support 거부·저장 roundtrip. 기존 대표 물리/맵 편집 경로 검사 및 공식 빌드.
5. 변경 범위의 에디터 GUI 대표 조작과 실제 F5 확인 1회. 전체 장 클리어/전수 화면 촬영/신규 하네스 남용 금지. 결과를 WORLD_3D_ENV_A2_P1_REPORT.ko.md에 기록(변경·카탈로그 정본·baseline/결과·미검증·SHA·배포/공개 확인), 필요 시 INDEX/저작 SOP의 유효 조항 갱신. 공식 master/Pages 발행 및 공개 에디터 반영 확인(실패/권한 등 실제 미확인은 명시). 공식 캠페인 지도를 재저작하거나 P2 이후를 함께 시작하지 않는다.

### 7.2 최종 P6 검수 및 성능
기존 검수 메뉴에 필요 최소 대표 조합: A 산지↔동굴 입구, B 공동/지하 수로(천장 부착 포함), C 동굴 마을(암단/등불/발판), D 묵종·크레바스(교량/랜드마크). 실제 HMAP 편집과 F5로 열고 공용 compiler/HPX를 사용하며 정식 2막 맵 아님. 테스트 지도/원천은 최소한으로 유지.
- 공통 검증: 이전 HMAP/정식 맵·게임 저장 보호, determinism·roundtrip·재질/region 변환·피킹/표면/geometry 정합·물리 지원, 재질/안개/수면 혼용, 실제 로드 오류 및 누락 모델 없음. 비충돌 환경 효과와 고형물의 판정 분리. 물리 위험/변경 경로의 단위·통합 검사를 우선한다.
- 성능: 동일 대표 지도/카메라 기준 triangle·draw call·texture 수/메모리·컴파일/편집 비용 등 변경 관련 지표 비교. 광원/안개·재질 변형을 끄면 추가 비용이 없거나 낮아야 한다. 기존 공유 리소스·LOD/instancing 사용. 측정하지 않은 native GPU/체감 FPS를 합격으로 선언하지 않는다. 미술/감각 최종 수락은 사용자 직접 플레이.
- 최종 ACT2_3D_ASSET_CATALOG.ko.md에는 실제 신규/공유/파생 ID·원천/라이선스·치수·피벗·support·물리/기능 소켓·썸네일·활용 예와 한계를 기록한다. 실제 데이터가 정본, 문서는 제작·저작 설명. 완료 기준은 에디터와 실제 게임 렌더에서 사용 가능한 자산, 이후 MAP-A2는 그 자산을 이용한 장별 저작이다.

## 8. 이번 결정과 미검증

지역 태그는 검색 전용이라는 사용자 요구와 동굴 물·암반·식생·건축·심연 구현 요구를 반영했다. 재질/profile/오브젝트 수, 제작 단계, 석회암 기반 방향, 근사적인 지역 Look 전이 방식은 초기 제안이며 기술 검증/미술 수락에 따라 조정한다. 기준 소스와 기획서를 검토했지만 이 문서 작성 작업에서는 실제 에디터 실행, 코드 수정, 모델 제작, GPU/CI 검수는 수행하지 않았다.
