# HONRO AI 맵 제작 SOP — Plan → Generate → Refine → Validate

실제 01 주막·출정의 지형/Location·사건은 [01 주막·출정](WORLD_3D_ACT1_TAVERN_DEPARTURE_V4_PLAN.ko.md)을 따른다. 아래는 공통 생성·저작·검수 절차다.

> **상시 완료 기준 · 2026-12-03.** 명시적인 실험판 유지 또는 배포 보류 지시가 없는 경우, 기능·미술·관련 회귀 검수 후 정식 원천 반영, master 병합, Pages 배포와 공개 주소 확인까지 수행한다. 과거 단계의 재승인·배포 보류는 해당 시점의 기록이다. 필수 검수 실패나 저장 손상 위험을 해결한 뒤 공개한다. [상시 운영 원칙](../../../AGENTS.md#혼로-상시-완료-기준)

휴식터는 모든 장의 실제 지도 Extension(Terrain Bounds 안, Play Bounds 밖)에 저작하며 R(일반)/P(간이) 중 하나를 지정한다. 02·10은 신규 저작 대상. 최종 01은 주막·주모/등불·평상·동행 및 연결 경로를 [V4](WORLD_3D_ACT1_TAVERN_DEPARTURE_V4_PLAN.ko.md)의 실제 정상속도·공간/카메라/대사로 저작한다. 초기 저지대 주막·10초/42m 경로를 고정 규격으로 사용하지 않는다. 기존 전술·수계·stable ID 및 09/10 공유 원천을 보호한다.

현행 CTE 자연 지형 제작 절차다. 기존 Tiled/HTE/MAP-2/3는 유효한 사건·공간 관계와 고유 제작 원천을 보호하되 신규 게임의 지형 선택 경로로 사용하지 않는다. [공통 생성 규격](WORLD_3D_MAP_DRAFT_PLAN.ko.md) · [CLI·표본](WORLD_3D_MAP_DRAFT_STATUS.ko.md#cli와-plan-형식) · [1막 장별 의도](WORLD_3D_CTE2_3_MAP_PLAN.ko.md) · [CTE 저작](WORLD_3D_CTE19_PLAN.ko.md) · [Full 3D 제작 SOP](WORLD_3D_PRODUCTION_SOP.ko.md) · [장 제작 SOP](../STAGE_PRODUCTION_SOP.md)


**출발 연출 금지 규칙 (2026-12-07 사용자 승인):** 모든 일반 R/P의 기본은 출발 즉시 전투 진입이다. 현재 승인된 1막 1장 V4만 보행 출정 연출을 실행하며 다른 장은 사용자 명시 승인/대상 지정 없이 보행·기립/무기 챙기기 시퀀스·카메라 투어·출발 컷씬을 저작하거나 런타임에 추가하지 않는다. start 연결 route는 지리·저작 데이터이며 실행 승인과 독립이다. 저장 전투 없으면 출발 선택 모달 없음. [MAP-REST §8](WORLD_3D_MAP_REST_PLAN.ko.md#8-출발-연출-및-로딩-계약) 및 [후속 실행계획 C](WORLD_3D_PLAY_FEEDBACK_20261207_PLAN.ko.md).

## 0. 책임 및 금지

**2026-12-11 사용자 결정 — 프리셋 조합 방식([§8](#8-프리셋-조합-방식--프리셋--조합-초안--게임-편집-2026-12-11-사용자-결정)).** 지형 모듈의 경로 커넥터는 허용하며, 프리셋 조합 초안 뒤의 게임 편집 단계에서만 필수 경로·배치를 적용한다. **2026-12-10 사용자 확정 — 프리셋과 스테이지 분리.** [CTE-X §7–9](WORLD_3D_CTE_X_PLAN.ko.md#7-신규-지도-유형-및-프리셋--2026-12-10-사용자-확정) 우선. 지형 프리셋은 자연·미술·규모 및 기하 기술만을 대상으로 생성/검수한다. 게임플레이 조건, safeHop/도약, 필수 동선·AI 경로·보행·전투·클리어를 생성 제약이나 seed 선별/자동 수정에 사용하지 않는다. 배우·적·이벤트·이동 진목 등을 자동 배치하지 않는다. 접근 불가/단절 지형 자체는 결함이 아니다. 아래 §1–5의 필수 경로, 배치 및 플레이 검수는 **실제 스테이지 MapDraft 저작에만** 적용하고 프리셋에는 적용하지 않는다. 기존 물리·렌더·저장 기술 계약은 유지한다.

**X5 최종 저작 UX 원칙 (2026-12-10 사용자 확정):** LESS DETAIL, BETTER ART를 코드/UI에도 적용한다. 기존 팔레트·선택·속성·보기·편집 명령을 재사용하고, 활성 도구/브러시 크기/강도/자연 변이를 중심으로 표시한다. 세부 수치/seed/격자/방향은 필요한 경우 고급 설정에 둔다. 위험한 관통 허용·작업 평면은 해당 조작에서 명시하며 안전 제한을 자동 해제하지 않는다. 별도 툴바·전용 편집 모드·실증 메뉴 누적·불필요한 단축키·내부 ID 노출을 금지한다. 프리셋의 미술 및 기하 기술 검수와 스테이지 검수를 분리한다. 기존 저작 동작·legacy recipe·공식 캠페인 원천/패킷 보호. [X5 작업 및 검수 상태](WORLD_3D_CTE_X_X5_REPORT.ko.md).

AI는 전술/서사/장면의 설계자이자 도구 사용자, 절차적 생성기가 전체 산세의 조형자, AI/사람은 실제 장의 세부 편집자와 검수자. AI가 직접 raw 높이 배열 또는 전체 셀별 고도 스케치를 작성해 맵으로 확정하는 방식 금지. 새 전역 terrain drawing 코드, 기존 HTE 정수 층 재현, AI 전용 생성 엔진 금지. 의도된 건물 기초·목표·경사 접합·특수 기믹의 국소 수정은 기존 에디터 도구를 통해 허용. 큰 지형이 잘못되면 recipe/seed/region/feature를 수정하여 재생성. 사람의 실제 GUI 편집은 자유롭고 우선 보호한다. AI는 GUI와 동일한 pure generator/CLI로 효율적으로 저작하되 실제 3D 화면 및 게임을 확인한다.

## 1. Plan — 장별 제작 의도
착수 시 최신 runtime, 실제 원천/이벤트/승패/스토리/컷씬/기예/출현 ID, 이전 기획 및 사용자 수정 지침을 읽는다. 기존 위치를 단순 복제하지 말고 어떤 관계가 필수인지 분리한다. 이전 장/다음 장, 고저차·동선·전술과 사건 순서, 주요 landscape identity 보존. 기존 projected/Tiled/Major 좌표는 참고용, 신규 CTE는 world XY/Z m.

장별 Markdown 설계 카드를 아래 항목으로 작성한다.
| 항목 | 내용 |
|---|---|
| 서사/플레이 목적 | 지역 정서, 시작과 끝, 기존 목표/패배, 배우와 고유 기믹 |
| 지형 콘셉트 | 산세, 고저차 범위, region style, 능선/계곡/절벽/수계 위치와 연결, 외곽 경관 |
| 전술 지도 | 실제 XY m 또는 탐색 범위의 대략 anchor, 필요한 상대/절대 고도, 경로 graph/폭, 사선·차폐·반사, 필수/선택 루트, 직접 접근 불가 영역 |
| 배치 | 시작/몬스터 군집/증원, 목표·건물·랜드마크·기능 오브젝트 ID와 후보 영역, 자연물 밀도 및 clear zones |
| 휴식터 (MAP-REST) | R/P 유형, 장별 장소/시간·Extension 영역 Location 및 Note, 실제 지지면/카메라·자동 배치 방향, 고유 소품, start 연결 경로(연출 승인 아님), 기본 direct/01 V4 주막/주모·현장 연결 경로, P는 기립·무기 소지/여정첩 앵커·허공터 없음 |
| 이벤트 및 연출 | 기존 사건/승패/Location Note, scene ID, trigger, 배우 경로/카메라/대사/스킵·저장·재개 |
| 수락 | 지형 생성 hard/soft 및 실제 전투·미션·컷씬 검수, 기존 ID 대응, 지원하지 않는 특수 기술 |

도면은 그리드·좌표/영역·대표 단면으로 충분히 구체적으로 작성하되 매 셀의 고도를 지정하지 않는다. 대략 앵커에 허용 이동 반경을 부여하고, 고정된 사건/거리/방향/수위만 hard로 명시. hard 예: 필수 루트, 물막/차단과 사격창, 실제 목표. soft 예: 숲 밀도와 능선 윤곽, 길의 굴곡. 미세 굴곡과 자연물 세부 위치는 generator에 위임.

Plan에는 지리 구역별 주종과 보조종, 군집과 여백, 재질·차폐·사선·동선과 몬스터의 서식·방어·출현 이유를 함께 기획한다. 기존 장은 최종 HMAP의 자동 자연물을 선택적으로 재배분한다. 지형·수계·수동 확정분·휴식터·이벤트 ID·필수 사격창을 보호한다. 지역별 수량과 대표 기능·성능 확인을 기록하고, 미술과 밸런스는 사용자 플레이로 이관한다. [1막 MAP-ECO 결과](WORLD_3D_MAP_ECO_REPORT.ko.md)

### 환경 Look 저작 (HLS, 2026-12-07)

[HLS](WORLD_3D_HLS_PLAN.ko.md) 및 [환경 미술](WORLD_3D_ART_PLAN.ko.md)을 따른다. 정식 장별 서사 시각과 날씨 ID·강도는 `shared/data/timeline.json`에 둔다. CTE의 지도 속성에서 기존 조명과 F5 날씨를 조합해 검사한다. `environment.previewWeather`는 F5에서만 적용하며 정식 장의 날씨는 timeline에서 읽는다. 따뜻한 휴식터/어두운 전장 대비, 근경 가독성, 자연스러운 중·원경/하늘, 천체·국소 광원·입자·음향의 서사 일치를 대표 실제 시점에서 확인한다. 기존 편집기/preview 재사용, 별도 기상 편집기나 장별 조명 엔진 금지. 비/환경 효과의 전투 수치는 별도 승인 범위.

## 2. Generate — Plan을 실제 초안으로
Markdown 기획에서 공통 `.mapplan.json` recipe를 작성. 지도 크기/격자, Play Bounds/Camera Bounds, 전체 preset/seed, 지역별 mask/style/고저차·noise/feather, feature/anchor/route, 수원/유출/하류, density 및 보호 영역, 필요한 explicit placement, 안정 ID와 요구사항. 파라미터를 의미에 맞춰 AI가 결정하고 기본값을 적극 활용. 예를 들어 큰 절벽이 필요하면 'cliff'와 drop 범위, 폭포는 source/outlet/downstream을 사용; raw arrays 작성 금지.
- MAP-DRAFT 1에서 실제 확정된 CLI/GUI의 help/schema와 examples를 사용. 예시(명령 이름은 구현 정본 우선): `node topview/tools/cte-map-cli.mjs draft stage.mapplan.json stage.draft.hmap.json`, `assess stage.draft.hmap.json stage.mapplan.json`. 동일 generatorVersion/seed로 재현.
- 결과 HMAP을 실제 에디터에서 열어 3D 기본·먼 줌 및 필요한 낮은 시점, 등고선/단면, actual receipt를 비교. 1~3개 정도 의미 있는 후보 seed부터 선택; 무한 seed 탐색/여러 후보마다 전체 전투 검수 금지. hard 위반·실제 자연스러움, 전술 위치 관계, minimal earthwork, soft 비교. 실패 진단을 보고 기획에서 허용된 범위 내 param/region/route 조정. hard 의도를 바꾸는 경우 명시 변경 기록, 필요한 사용자 결정. AI가 terrain arrays를 재작성하여 수치만 맞추거나 보기 좋다는 이유로 mandatory route/목표 제거 금지.
- 초안 단계에는 실제 terrain/water/route/material/natural scenery가 존재한다. 모든 임무 이벤트까지 자동 생성할 필요 없음. 별도 지원이 필요한 동굴/복층/특수 충돌은 blocker로 인계. 선택한 seed/recipe/실제 generated map/receipt 보존 후 수동 편집본으로 복제.

## 3. Refine — AI/사람이 맵에디터로 완성
순서: 지형 큰 관계 검토 → 필수 동선/거점/수계/사격점의 국소 보정 → 주요 기능 오브젝트/구조물/배우 → 몬스터/증원과 자연물·재질 마감 → Location Note의 실제 이벤트/컷씬 구현.
- 기존 Context Fill/Sketch/Path Grading/Naturalize/Stamp/Auto Surface/고도 브러시/수역/자유 방향 구조물 및 PERF-VEG 배치·경사 적응 사용. GUI나 같은 공통 저작 명령으로 국소 조형. 필수 산길은 먼저 기존 경사를 이용하고 안부/우회·실제 폭을 확인, 필요한 부분만 깎는다. 부분 grade 성공을 전체 연결로 간주 금지. 확정 지형의 보호 영역 및 외부 source/ID 보존, 전체 형상 변경은 regenerate/recipe 수정부터.
- 자동 자연물은 출발/경로/거점/필수 포격/컷씬 공간의 실제 footprint를 침범하지 않게 선택적으로 재배치·제거. AI가 숲 전체의 개별 나무를 다시 수동으로 심을 필요 없음. 필요하면 지역 density 또는 auto scatter만 수정. 중요한 장승/당목/제단/집/목표는 장의 의미에 따라 직접 배치.
- 기존 맵의 이벤트 ID/앵커를 actual resolved XYZ/support/actor IDs와 대응시킨다. Location Note는 AI 인계용, 이벤트 자체는 기존 runtime owner/실제 CTE campaign 경로에 구현. 노트 원문/상태/행동과 save/retry/연속 장 보존. 명시 이벤트/스토리 결정 없는 상태에서 몬스터 편성·보상·스킬·승패 무단 변경 금지. 기존 cutscene director와 stage SOP를 사용하고 새 전투/이벤트 엔진 금지.
- Final HMAP은 저장 시 생성 recipe를 재실행하지 않는다. 지역 재생성은 확정 부분 보호 및 영향 preview, source/변경량/diagnostic 확인, 한 Undo. AI가 적용한 국소 명령/이유/영역, 실제 feature/anchor shift와 원래 요구 대응을 간단히 기록. 사용자가 이미 만든 초안/수동 수정은 보존.
- `ecology.playBoundsOnly`를 사용하는 recipe는 Play Bounds 안에서 자동 자연물 한도를 적용한다. 각 지역의 `ecology.featherMeters`로 지형의 페더와 별도로 식생 경계의 폭을 저작할 수 있다. 생성 후에는 뿌리가 잠근 실제 지면에서 식생을 다시 검증한다. 공식 1막은 `node topview/tools/refine-campaign-ecology.mjs <장>`으로 현재 `final.hmap.json`에 자연물 계층만 적용한다. 캠페인 발점·호송·필수 사선의 새 산포를 제한하고 엄격 검사를 통과한 HMAP과 검수 기록을 저장한다. 09나 10을 지정하면 양쪽 전장의 보호 공간을 합쳐 두 장의 공통 자연물을 함께 갱신한다.

- 모든 장은 기존 HMAP의 외곽에서 실제 지지면·경관/카메라 및 start 연결 경로를 저작하고 공통 자동 배치 영역·주요 고유 소품을 보호. 01은 직접 주막/주모 발점·등불/평상/길과 카메라·대사 연출을 설계. 이미 제작한 지도는 전체 재생성 대신 기존 공통 명령으로 국소 확장/정리. 실제 Note/campaign metadata는 MAP-REST 계약과 일치시킴. 일반 전투 외곽 이동 금지 및 09/10 공유 원천 보호.

## 4. Validate — 실제 지형 및 플레이
기존 compiler strict validate/build, generator assess hard/soft/pending, 실제 slope·높이·폭·수위·수계 연결, 모든 필수 경유점/보행 폭 및 접근 제한, 실제 support·포격/반사/타깃을 검사. 장별 설계에 필요한 실제 기예/목표 상태/AI와 컷씬. 기존 CTE F5는 자유 전투이며 캠페인 이벤트/컷씬을 수행하지 않는다는 점을 분명히 구분; 실제 장의 신규 campaign integration 경로에서 별도 이벤트/저장/장간 진행 검수. F5 shot 일치만으로 캠페인 합격 선언 금지.
- 자연스러움: 동일 2:1/자유 시점에서 큰 산세·비대칭/능선/계류/절벽, 작은 지형 다양성, 연결된 자연 산길과 물가, 재질 및 군집, 여백·외곽, UI/전투 판독성 확인. 원래 좋았던 프리셋의 자연스러운 형상 대비 인공적 평탄화/직각 corridor/반복 지형이 되돌아오지 않아야 함. 실제 화면과 등고선/대표 단면을 남긴다.
- 게임플레이: start→필수 route/목표, 고저차/사거리/엄폐/탄착, monster 배치와 실제 행동, mission 상태 변화, 우회 불가 조건, 컷씬 normal/skip/reload, 저장/재도전/장간 전환. 해당 장의 특수 요구에 집중. 실패/미검증은 명시. 0.5m 수심 정책, 실제 HPX 마찰·몸체 지지/충돌, 30Hz actual trajectory 및 CTE 지원 범위를 검증한다. 35°는 초기 저작/경로 목표이며 실제 물리를 일괄 차단하는 gate가 아니다.
- 성능: 기존 PERF-VEG/CTE의 측정 재사용. 새 생성·밀집 지도에서 실제 editor/게임 대표 표본만 계측, 모든 장/각 조작 전수 성능 검사 금지. 기능/미술/전술의 개별 합격 구분, 실제 사용자 검수 후 확정.

- 휴식터: 장별 실제 외곽/높이·경로 및 3D 카메라의 접지/가림, 자동 배치·클릭 세트/동행/대화, 정상 조작권 복귀/저장 및 해당 장 휴식터 인계 확인. 01은 V4 정상속도 출정→비정지 대사/현장 인물 반응→전술 구도의 무암전 연속 영상과 실제 1턴. 지도 저작/F5만 완료하면 MAP-REST 런타임 완료가 아니므로 미검증 표시.

## 5. 산출물 및 source ownership
각 장의 위치는 기존 repo 구조와 충돌하지 않게 정한다(예 `game/docs/topview/map-design/<stage>-plan.ko.md`, `topview/editable/cte/<stage>/`). 필수 산출물:
| 파일 | 의미 |
|---|---|
| 장별 설계 Markdown | 서사·전술·공간 관계·수락·기존 ID의 의도 정본 |
| stage.mapplan.json | 생성기에 전달할 소형 의미 기반 recipe |
| stage.draft.hmap.json | 선택한 generator의 초기 산출물, 선택 seed/버전/hash와 receipt |
| stage.hmap.json | 사람이/AI가 편집한 최종 canonical 원천. 유일한 신규 전장 원천 |
| receipt/검수 기록 | 실제 앵커, 수계, 길/고도, hard/soft/pending, 국소 수정, 미술 및 실제 전투 결과, packet hash |
| 기존 generated packet 및 campaign/events/cutscene 변경 | 실제 runtime이 소비하는 산출물. 원천에서 정식 build, 수동 수정 금지 |

생성 초안과 최종본은 별도 파일로 다룬다. 비교·재실행용 후보 HMAP, 실패 receipt, 스크린샷·영상·측정 로그는 `_local/` 또는 Actions artifact에만 보관한다. 정식 Plan·recipe·채택한 HMAP과 빌드/저장 호환에 필요한 원천 및 실제 테스트 fixture는 Git에 둔다. Markdown 보고서에는 기준 SHA, seed와 조건, hard/soft 결과와 대표 실측, 남은 한계 및 필요한 증거 링크를 남긴다. 정식 반영과 배포는 상단 상시 완료 기준을 따른다. [보관 기준](../RELEASE_OPERATION_GUARD.md#검수-산출물-보관과-정리)

## 6. 적용 범위와 후속 콘텐츠
공통 생성 인프라와 01/02 파일럿 이후 03~10 정식 제작이 이어졌다. 신규·개편 장에도 같은 Plan/Generate/Refine/Validate를 적용한다. 05의 독립 약 15m 남동향 폭포 표본은 수계/접근로 자료이며 실제 동적 물막·주박목/물길진/탄도/이벤트는 본편에서 별도 검수한다. 2막 동굴·도시·해안·하늘우물·무명사로 확장할 때 해당 특수 구조/tileset/자산과 미구현 요구를 보존한다. 일반 heightfield로 불가능한 천장/오버행/복층을 평면화해 구현 완료로 보고하지 않는다.

## 7. 정식 캠페인 제작 연결

산지의 큰 경계는 곡선 가이드, 비대칭 지역, 넓은 전이로 먼저 만든다. 물의 위치와 단면을 고를 때 실제 낮은 골을 먼저 확인한다. 필요한 연결은 공통 수계 생성에 경로와 허용 값을 전달하고, 전술에 필요한 동선과 발점만 국소 보정한다. 같은 수위와 지면에서도 실제 물 폭과 낙차는 삼각면에서 다시 읽는다.

`topview/editable/cte/act1-01/`과 `act1-02/`처럼 장별로 Plan, 자동 초안, 최종 HMAP과 검사 기록을 둔다. `campaign.json`에는 기존 배우·목표·증원·컷씬·호송 ID와 최종 HMAP에서 검증한 소켓의 대응을 기록한다. `node topview/tools/build-cte-campaign.mjs 1 2`가 해당 대응표와 엄격 컴파일한 CTE 지형을 하나의 패킷으로 묶는다. 기존 이벤트와 컷씬의 순서, 승패 및 장간 결과 처리는 각각의 캠페인 소유자가 담당한다.

정식 루트 `/?`의 일반/격리된 디버그 저장으로 들어가 실제 캠페인에서 조작·컷씬·결과를 검수한다. 저장의 지형·대응표 판본과 로드한 베이크의 판본을 대조하고, 수동 입력·가속 동일 엔진·준비된 조건의 증거를 각각 기록한다. [현재 진입·저장 계약](WORLD_3D_ACT1_CTE_RELEASE.ko.md) · [파일럿 당시 실측](WORLD_3D_CTE2_STATUS.ko.md)

## 8. 프리셋 조합 방식 — 프리셋 → 조합 초안 → 게임 편집 (2026-12-11 사용자 결정)

기존 단일 노이즈+가이드 초안이 1막에서 평탄·직선·희소한 지형을 만든다는 진단(플레이 고저차 5~9 m, 10 m 창 기복 1.2~3.0 m, 물길 사행도 1.00~1.09)에 따라, 신규·개편 장의 지형은 아래 3단계로 만든다. 사용자 원칙: AI 자율 판단을 최대한 존중하고, 프리셋은 사전 승인 없이 만들어 구현하며 사용자가 나중에 검수·지적한다. 지형 모듈에 경로 연결(커넥터) 정보를 붙이는 것은 §0의 프리셋·스테이지 분리와 무관하게 허용한다. 각 장을 만든 뒤에는 반드시 실제 게임 렌더 스크린샷 4~5장(전체, 여러 각도, 주요 이벤트 지점)을 사용자에게 제공한다. 기획 원문: Claude Doc "혼로 맵 제작 방법론 v2".

1. **프리셋 라이브러리** `topview/editor/landform-presets.mjs` — L1 지세(`river-valley`, `gorge`, `ridge-crest`, `basin`: 축선과 양측 단면, 거대 기복), L0 원경(`backdrop`: Play Bounds 밖 산줄기), L2 지형 모듈(`spur` 능선 지맥, `tor` 암괴, `scarp` 단애대, `terraces` 다랑이·축대, `bench` 대지, `knoll` 언덕, `gully` 골, `gorge` 협곡 절개, `boulders` 너덜). 모듈은 세계 좌표 m의 순수 높이장이며 혼합 방식(smax/smin/add/replace), 노출 암반 마스크, 게임 태그와 선택적 커넥터를 가진다.
2. **조합기** `topview/editor/landform-compose.mjs` — 지세 → 원경 → 모듈(전역 도메인 왜곡으로 직선 경계 제거) → 사행 물길 굴착 → 통합 패스(배수 누적 침식 + 열적 안식각 완화, 암반은 보존) → 보존 구역 1차 → 경로 직조(최대 경사 제한 종단 + 절·성토 어깨, 토공량 기록) → 터 고르기(큰 터 우선, 가장자리는 높이차에 비례해 넓게) → 구조물 하부 여유 → 보존 구역 재확정. 같은 recipe/seed는 같은 결과를 낸다. AI는 의미 기반 recipe만 쓰고 높이 배열을 직접 쓰지 않는다(§0 유지).
3. **장 적용(게임 편집)** `node topview/tools/compose-stage.mjs <장>` — 입력은 `composition.json`과 `pre-compose.final.hmap.json`(개편 전 최종본, 첫 실행 때 보존). 개편 전 최종본의 구조물·저작 배치·Location·휴식터·캠페인 대응을 그대로 옮기고, 저작 소품·건물 터와 모든 캠페인 발점 아래를 자동으로 고르며, 엄격 컴파일이 거부한 저작 배치는 터를 넓혀 재조합한다(`repairs`). 공중 배우는 새 지면 기준 여유 고도를 유지하고, 호송 구간은 `convoyRoute`로 정확히 직조한다. 재질은 새 경사·암반 마스크로 다시 칠하고 자동 자연물은 캠페인 발점·호송 예약을 지켜 다시 산포한다. `shareWith`(10→09)는 같은 지형·수계·구조물·비배우 배치를 공유 장에 파생하고 그 장의 배우·Play Bounds·메타데이터를 보존한다. 결과는 `final.hmap.json`과 `compose.receipt.json`(경로 경사·토공, 수계 사행도, 터, 보정, 캠페인 발점 점검, 게이트)에 남긴다.
4. **게이트** `topview/editor/terrain-metrics.mjs` — G1 고저차, G2 10 m 창 기복, G3 평탄 비율·최대 평탄 덩어리, G4 4 m 이상 급사면 수, G5 물길·경로 사행도, G6 축 정렬 편향, G7 경로 수·고저 분리, G8 식생 군집도. 하한선 진단이며 통과가 미술 수락은 아니다. 미술·체감은 스크린샷과 사용자 플레이로 판정한다.
5. **검증** `node topview/tools/build-cte-campaign.mjs <장…>` 후 `node --test topview/tests/cte-release.test.mjs`(발점 보행, 호송 경로, 휴식터 경로·Play Bounds 밖, 09/10 공유). 스크린샷은 `python topview/tools/capture-cte-stage.py <HMAP> <poses.json> <out>`로 실제 맵에디터 게임 뷰에서 찍고 원시 캡처는 `_local/`에만 둔다.

**현재 한계(2026-12-11 파일럿 03·06·10):** 지면에 붙는 독립 암주(terrainBodies)는 CTE가 높이장과 교차하는 독립 바디를 거부하므로 아직 쓰지 않는다(X3 높이 영역 결합이 필요). 원경은 격자를 북쪽으로 넓혀 만든다. 물길은 단일 수위 수역이라 경사 계류 대신 수위가 다른 두 수역과 문턱으로 표현한다.
