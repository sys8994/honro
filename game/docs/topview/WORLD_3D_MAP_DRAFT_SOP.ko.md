# HONRO 맵 제작 SOP — WORLDCRAFT

**전 막 설계 LOCK**　[스테이지 설계 대원칙](../genesis/STAGE_DIRECTION.ko.md)을 지형 지침과 함께 우선 적용한다. 생성·재생성 시에도 장별 출발과 사건, 군집의 역할과 도착 조건을 보존한다.

**2027-01-02 · 지형·스테이지 최상위 지침**　[공통 지침](../../../AGENTS.md#terrain)과 [CRAFT P-034](../genesis/craft/PRINCIPLES.ko.md#p-034)를 §9와 모든 생성·편집·재생성 절차에 우선 적용한다. 장소가 요구하는 숲과 건물을 충분히 만든다. 시야·사격 편의와 예상 비용을 위한 자동 공백이나 밀도 상한을 미술의 기준으로 삼지 않는다.

**현행 제작은 §9에서 시작한다.** [WORLDCRAFT v3](WORLD_3D_WORLDCRAFT_PLAN.ko.md)의 공간 설계와 [Phase 2 저작 절차](#91-운문재로-시작하기)를 우선한다. §0~8의 기존 제작 자료·저장·사건 계약은 상충하지 않는 범위에서 이어 쓴다.

실제 01 주막·출정의 지형/Location·사건은 [01 주막·출정](WORLD_3D_ACT1_TAVERN_DEPARTURE_V4_PLAN.ko.md)을 따른다. 아래는 공통 생성·저작·검수 절차다.

> **상시 완료 기준 · 2026-12-03.** 명시적인 실험판 유지 또는 배포 보류 지시가 없는 경우, 기능·미술·관련 회귀 검수 후 정식 원천 반영, master 병합, Pages 배포와 공개 주소 확인까지 수행한다. 과거 단계의 재승인·배포 보류는 해당 시점의 기록이다. 필수 검수 실패나 저장 손상 위험을 해결한 뒤 공개한다. [상시 운영 원칙](../../../AGENTS.md#혼로-상시-완료-기준)

휴식터는 모든 장의 실제 지도 Extension(Terrain Bounds 안, Play Bounds 밖)에 저작하며 R(일반)/P(간이) 중 하나를 지정한다. 02·10은 신규 저작 대상. 최종 01은 주막·주모/등불·평상·동행 및 연결 경로를 [V4](WORLD_3D_ACT1_TAVERN_DEPARTURE_V4_PLAN.ko.md)의 실제 정상속도·공간/카메라/대사로 저작한다. 초기 저지대 주막·10초/42m 경로를 고정 규격으로 사용하지 않는다. 기존 전술·수계·stable ID 및 09/10 공유 원천을 보호한다.

**휴식터 구도 필수 SOP(REST-COMPOSITION).** [MAP-REST §5.4](WORLD_3D_MAP_REST_PLAN.ko.md#54-rest-composition--전-장-화면-구도-및-제작-sop). 모든 신규 및 변경 휴식터는 카메라 기준 좌측 허공터(허용 시)/별도 여정첩, 중앙 모닥불(또는 정비용 짐)과 실제 동행, 우측 출발의 역할 분리를 Plan/Note 및 실제 저작에서 지킨다. 자연스러운 장별 변형·01 V4·P 기립/허공터 없음은 보호. 지형/인물/소품/라벨의 상호 가림과 이동 중 입력, 가로/세로 화면을 기존 rest-camera-clear.test.mjs로 검수한다. 인물 상시 이름표·실루엣을 덮는 라벨 금지. 전장 재생성 대신 국소 조정.

일반 R/P 카메라는 [REST-COMPOSITION](WORLD_3D_MAP_REST_PLAN.ko.md#54-rest-composition--전-장-화면-구도-및-제작-sop)의 가까운 낮은 사선 구도(가로·세로 16° 초기 후보, 모바일 인물의 실제 화면 크기를 우선 확보)를 기본으로 시작한다. 장별 지형과 실제 가림·터치·자세·보행 검사에서 안전한 후보를 선택하며 01 V4/직접 저작 구도는 보존한다.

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
| 전술 공간(선택적 스케치) | 장소의 XYZ·고도·엄폐·공간적 가능성과 필요한 경우 참고 동선/사선. 그래프 작성·검수는 요구하지 않음. 실제 필수 사건 앵커는 배치 항목으로 보호 |
| 배치 | 시작/몬스터 군집/증원, 목표·건물·랜드마크·기능 오브젝트 ID와 후보 영역, 장소에 맞는 자연물 밀도 및 실제 점유가 필요한 최소 영역. 군집별 임무와 퀘스트 단계별 역할 전환, 증원의 '위협 형성까지의 턴'(실제 경로, 몬스터 약 6.4m/턴), 집결·철수점의 경로 거리 — [교전 배치 기준](../ENCOUNTER_PLACEMENT.md) 11~15 |
| 휴식터 (MAP-REST) | R/P 유형, 장별 장소/시간·Extension 영역 Location 및 Note, 실제 지지면/카메라·자동 배치 방향, 고유 소품, start 연결 경로(연출 승인 아님), 기본 direct/01 V4 주막/주모·현장 연결 경로, §5.4 화면 구도 및 표식 무가림, P는 기립·무기 소지/정비용 짐·별도 여정첩 앵커·허공터 없음 |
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
- [공통 반려 기준](../genesis/STAGE_DIRECTION.ko.md#limits)을 따른다. 배우의 시작 부피·필수 자동 호송체의 실제 점유 폭 등 필수 기능이 성립하는 데 필요한 최소 공간만 보호한다. 플레이어 예상 동선·포격선·거점 시야·컷씬 구도를 보호 영역으로 지정하지 않는다. 자연물의 위치·크기·밀도·생성 가중치와 배제 조건을 바꿔 같은 효과를 내는 것도 금지한다. 중요한 장승/당목/제단/집/목표는 장의 의미에 따라 직접 배치한다.
- 기존 맵의 이벤트 ID/앵커를 actual resolved XYZ/support/actor IDs와 대응시킨다. Location Note는 AI 인계용, 이벤트 자체는 기존 runtime owner/실제 CTE campaign 경로에 구현. 노트 원문/상태/행동과 save/retry/연속 장 보존. 명시 이벤트/스토리 결정 없는 상태에서 몬스터 편성·보상·스킬·승패 무단 변경 금지. 기존 cutscene director와 stage SOP를 사용하고 새 전투/이벤트 엔진 금지.
- Final HMAP은 저장 시 생성 recipe를 재실행하지 않는다. 지역 재생성은 확정 부분 보호 및 영향 preview, source/변경량/diagnostic 확인, 한 Undo. AI가 적용한 국소 명령/이유/영역, 실제 feature/anchor shift와 원래 요구 대응을 간단히 기록. 사용자가 이미 만든 초안/수동 수정은 보존.
- `ecology.playBoundsOnly`를 사용하는 recipe는 Play Bounds 안에서 자동 자연물 한도를 적용한다. 각 지역의 `ecology.featherMeters`로 지형의 페더와 별도로 식생 경계의 폭을 저작할 수 있다. 생성 후에는 뿌리가 잠근 실제 지면에서 식생을 다시 검증한다. 공식 1막은 `node topview/tools/refine-campaign-ecology.mjs <장>`으로 현재 `final.hmap.json`에 자연물 계층만 적용한다. 발점이 고체에 잠기거나 필수 호송체의 실제 운동이 불가능한 결함은 원인별로 바로잡는다. 첫 사선과 특정 공략이 막힌다는 이유로 한 그루라도 식재를 제외하거나 줄이지 않는다. 생성 조건과 보호 영역을 검토하고 현재 원천·빌드 절차로 검증한 HMAP과 기록을 저장한다. 09나 10을 지정하면 양쪽 전장의 보호 공간을 합쳐 두 장의 공통 자연물을 함께 갱신한다.

- 모든 장은 기존 HMAP의 외곽에서 실제 지지면·경관/카메라 및 start 연결 경로를 저작하고 공통 자동 배치 영역·주요 고유 소품을 보호. 01은 직접 주막/주모 발점·등불/평상/길과 카메라·대사 연출을 설계. 이미 제작한 지도는 전체 재생성 대신 기존 공통 명령으로 국소 확장/정리. 실제 Note/campaign metadata는 MAP-REST 계약과 일치시킴. 일반 전투 외곽 이동 금지 및 09/10 공유 원천 보호.

## 4. Validate — 실제 지형 및 플레이
기존 compiler strict validate/build 및 변경에 필요한 실제 기하·지지면·물리·탄도·AI·목표·저장·컷씬 기능을 확인한다. 기존 generator assess/지표/동선 그래프는 WORLDCRAFT 필수 검수나 합격 기준이 아니다(§9). 명시적 호송/필수 사건의 진행 불능과 판정 오류만 해결하고 정상적인 예상 외 해법은 보존한다. F5 자유 전투와 실제 캠페인 이벤트/저장/진행은 구분한다.
- 자연스러움: 동일 2:1/자유 시점에서 큰 산세·비대칭/능선/계류/절벽, 작은 지형 다양성, 연결된 자연 산길과 물가, 재질 및 군집, 여백·외곽, UI/전투 판독성 확인. 원래 좋았던 프리셋의 자연스러운 형상 대비 인공적 평탄화/직각 corridor/반복 지형이 되돌아오지 않아야 함. 실제 화면과 등고선/대표 단면을 남긴다.
- 게임플레이 기술: 변경에 영향 받는 실제 시작/목표/호송/기믹/적 행동/저장·전환 기능 및 HPX·30Hz actual trajectory를 확인한다. 일반 동선 그래프/경로수/전술·공격 루트 검수 및 의도 외 정상 이동 차단 금지. 전체 장 클리어 반복 금지. 35°는 초기 저작 참고이며 실제 물리를 일괄 차단하는 gate가 아니다. 실패/미검증 명시.
- 성능: [WORLDCRAFT §8](WORLD_3D_WORLDCRAFT_PLAN.ko.md) 및 기존 PERF-VEG/HPX/TRAJ-1/AI-1 실측 재사용. 실제 파일럿의 렌더/물리/탄도/AI/로딩·메모리 비용 및 반복 멈춤을 분리하여 병목만 수정. 전수 벤치/그래프 검수 금지. 사용자 미술·재미·실기 체감 수락 별도.

- 휴식터: 장별 실제 외곽/높이·경로 및 3D 카메라의 접지/가림, §5.4 화면 구도와 상호 무가림·자동 배치·클릭 세트/동행/대화, 정상 조작권 복귀/저장 및 해당 장 휴식터 인계 확인. 01은 V4 정상속도 출정→비정지 대사/현장 인물 반응→전술 구도의 무암전 연속 영상과 실제 1턴. 지도 저작/F5만 완료하면 MAP-REST 런타임 완료가 아니므로 미검증 표시.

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

**퀘스트가 있는 지도 · 2026-12-16 제작 기준** — [혼의 인도 §2](WORLD_3D_QUEST_GUIDANCE_PLAN.ko.md)의 유형과 실제 판정용 참조를 사용한다. 안내 전용 좌표를 따로 저작하지 않는다. 에디터·직접 JSON·생성기는 공용 캠페인 결합·출고 검증을 사용한다. 연결된 장의 F5에서는 실제 판정과 목표 안내, 인장 재확인이 함께 실행된다. **일반 지형 테스트**는 편집용 배치를 확인하는 경로다.

산지의 큰 경계는 곡선 가이드, 비대칭 지역, 넓은 전이로 먼저 만든다. 물의 위치와 단면을 고를 때 실제 낮은 골을 먼저 확인한다. 필요한 연결은 공통 수계 생성에 경로와 허용 값을 전달하고, 전술에 필요한 동선과 발점만 국소 보정한다. 같은 수위와 지면에서도 실제 물 폭과 낙차는 삼각면에서 다시 읽는다.

`topview/editable/cte/act1-01/`과 `act1-02/`처럼 장별로 Plan, 자동 초안, 최종 HMAP과 검사 기록을 둔다. `campaign.json`에는 기존 배우·목표·증원·컷씬·호송 ID와 최종 HMAP에서 검증한 소켓의 대응을 기록한다. `node topview/tools/build-cte-campaign.mjs 1 2`가 해당 대응표와 엄격 컴파일한 CTE 지형을 하나의 패킷으로 묶는다. 기존 이벤트와 컷씬의 순서, 승패 및 장간 결과 처리는 각각의 캠페인 소유자가 담당한다.

정식 루트 `/?`의 일반/격리된 디버그 저장으로 들어가 실제 캠페인에서 조작·컷씬·결과를 검수한다. 저장의 지형·대응표 판본과 로드한 베이크의 판본을 대조하고, 수동 입력·가속 동일 엔진·준비된 조건의 증거를 각각 기록한다. [현재 진입·저장 계약](WORLD_3D_ACT1_CTE_RELEASE.ko.md) · [파일럿 당시 실측](WORLD_3D_CTE2_STATUS.ko.md)

## 8. 프리셋 조합 방식 — 프리셋 → 조합 초안 → 게임 편집 (2026-12-11 사용자 결정)

> 2026-12-12: 신규·개편 지도의 상위 절차는 §9 WORLDCRAFT가 대체한다. 아래 높이맵 조합은 바닥·원경 재료로 계속 쓴다.

기존 단일 노이즈+가이드 초안이 1막에서 평탄·직선·희소한 지형을 만든다는 진단(플레이 고저차 5~9 m, 10 m 창 기복 1.2~3.0 m, 물길 사행도 1.00~1.09)에 따라, 신규·개편 장의 지형은 아래 3단계로 만든다. 사용자 원칙: AI 자율 판단을 최대한 존중하고, 프리셋은 사전 승인 없이 만들어 구현하며 사용자가 나중에 검수·지적한다. 지형 모듈에 경로 연결(커넥터) 정보를 붙이는 것은 §0의 프리셋·스테이지 분리와 무관하게 허용한다. 각 장을 만든 뒤에는 반드시 실제 게임 렌더 스크린샷 4~5장(전체, 여러 각도, 주요 이벤트 지점)을 사용자에게 제공한다. 기획 원문: Claude Doc "혼로 맵 제작 방법론 v2".

1. **프리셋 라이브러리** `topview/editor/landform-presets.mjs` — L1 지세(`river-valley`, `gorge`, `ridge-crest`, `basin`: 축선과 양측 단면, 거대 기복), L0 원경(`backdrop`: Play Bounds 밖 산줄기), L2 지형 모듈(`spur` 능선 지맥, `tor` 암괴, `scarp` 단애대, `terraces` 다랑이·축대, `bench` 대지, `knoll` 언덕, `gully` 골, `gorge` 협곡 절개, `boulders` 너덜). 모듈은 세계 좌표 m의 순수 높이장이며 혼합 방식(smax/smin/add/replace), 노출 암반 마스크, 게임 태그와 선택적 커넥터를 가진다.
2. **조합기** `topview/editor/landform-compose.mjs` — 지세 → 원경 → 모듈(전역 도메인 왜곡으로 직선 경계 제거) → 사행 물길 굴착 → 통합 패스(배수 누적 침식 + 열적 안식각 완화, 암반은 보존) → 보존 구역 1차 → 경로 직조(최대 경사 제한 종단 + 절·성토 어깨, 토공량 기록) → 터 고르기(큰 터 우선, 가장자리는 높이차에 비례해 넓게) → 구조물 하부 여유 → 보존 구역 재확정. 같은 recipe/seed는 같은 결과를 낸다. AI는 의미 기반 recipe만 쓰고 높이 배열을 직접 쓰지 않는다(§0 유지).
3. **장 적용(게임 편집)** `node topview/tools/compose-stage.mjs <장>` — 입력은 `composition.json`과 `pre-compose.final.hmap.json`(개편 전 최종본, 첫 실행 때 보존). 개편 전 최종본의 구조물·저작 배치·Location·휴식터·캠페인 대응을 그대로 옮기고, 저작 소품·건물 터와 모든 캠페인 발점 아래를 자동으로 고르며, 엄격 컴파일이 거부한 저작 배치는 터를 넓혀 재조합한다(`repairs`). 공중 배우는 새 지면 기준 여유 고도를 유지하고, 호송 구간은 `convoyRoute`로 정확히 직조한다. 재질은 새 경사·암반 마스크로 다시 칠하고 자동 자연물은 캠페인 발점·호송 예약을 지켜 다시 산포한다. `shareWith`(10→09)는 같은 지형·수계·구조물·비배우 배치를 공유 장에 파생하고 그 장의 배우·Play Bounds·메타데이터를 보존한다. 결과는 `final.hmap.json`과 `compose.receipt.json`(경로 경사·토공, 수계 사행도, 터, 보정, 캠페인 발점 점검, 게이트)에 남긴다.
4. **게이트** `topview/editor/terrain-metrics.mjs` — G1 고저차, G2 10 m 창 기복, G3 평탄 비율·최대 평탄 덩어리, G4 4 m 이상 급사면 수, G5 물길·경로 사행도, G6 축 정렬 편향, G7 경로 수·고저 분리, G8 식생 군집도. 하한선 진단이며 통과가 미술 수락은 아니다. 미술·체감은 스크린샷과 사용자 플레이로 판정한다.
5. **검증** `node topview/tools/build-cte-campaign.mjs <장…>` 후 `node --test topview/tests/cte-release.test.mjs`(발점 보행, 호송 경로, 휴식터 경로·Play Bounds 밖, 09/10 공유). 스크린샷은 `python topview/tools/capture-cte-stage.py <HMAP> <poses.json> <out>`로 실제 맵에디터 게임 뷰에서 찍고 원시 캡처는 `_local/`에만 둔다.

**이전 높이장 파일럿의 한계(2026-12-11, 03·06·10).** 지면에 붙는 독립 암주(terrainBodies)는 CTE가 높이장과 교차하는 독립 바디를 거부하므로 아직 쓰지 않는다(X3 높이 영역 결합이 필요). 원경은 격자를 북쪽으로 넓혀 만든다. 물길은 단일 수위 수역이라 경사 계류 대신 수위가 다른 두 수역과 문턱으로 표현한다.

## 9. WORLDCRAFT — 입체 세계 설계 우선 (2026-12-12 사용자 결정, §8을 상위에서 대체)

**최신 [WORLDCRAFT v3 정본](WORLD_3D_WORLDCRAFT_PLAN.ko.md) 및 법칙 기반 플레이 철학(§1, §4)이 §0~8과 기존 장 설계/검수의 상충 규정보다 우선한다.** 이전 기획(역사 자료): [Claude 입체 지형·세계 기획 통합](https://claude.ai/artifact/63MUSv5cNc4RiJzooTqZJY). 프리셋/스테이지 분리와 실제 기능/저장/발행 계약은 유지한다.

- **세계는 제작자가 만들고 길은 플레이어가 발견한다.** 혼로는 고유 물리·포격 법칙을 이해하고 응용하는 Law-driven RPG다. 레벨·장비·스킬·성장곡선·몬스터 스펙과 사용자 자신의 숙련도가 공존한다. 정해진 공략을 유도하는 지도 대신 실제 위치·차폐·포물선·지지면·충격량·기예가 상호작용하는 공간을 만든다. 예상하지 못한 정상적인 지름길, 축지진목/도약, 안전한 포격 위치, 넉백/대량 낙사를 성공적인 플레이로 보호한다. 쉽게 이겼다는 이유로 자동 봉쇄/너프하지 않는다. 실제 물리/기예/저장/필수 임무 진행 버그만 해결한다.
- **동선·전투·여정 그래프는 선택적 참고이며 검수 대상이 아니다.** 작성·제출·일치도, 층수/중첩/경로수/소요 턴/사격점/고저차/마감 종류의 의무·gate, seed 선별, 자동 조형 및 의도 외 정상 해법 탐색/차단 금지. 기존 G1~G8/route assess는 과거 도구의 선택적 제작 참고 자료일 뿐 수락 기준이 아니다. 실제 호송 스크립트·필수 사건/목표/휴식터의 기능 및 기하/물리/저장 검사는 유지한다.
- 한국적 정체성·판타지 규모·Less Detail, Greater Form. 평탄형 비중은 낮게, 자연 기복·입체 혼합·고도화된 시그니처 전장을 다양하게 섞는다. 모든 지도에 다층 구조를 강제하지 않는다. 막당 거대 오브젝트 약 2~4개(가변), 매 장 강제 금지. 장마다 고유 장소·정서·실루엣과 막 전체의 대비.
- 기존 높이장/CTE-X 체적 지형·3D brush·공용 도구로 조형한다. 암주·자연 암교·오버행·공동·선반·잔도·폭포·외곽 등의 키트, 선택적 XYZ port/개구부/결합 범위는 기하 정보이며 보행 보증이 아니다. AI 자율적 신규 프리셋 제작 허용. 레고식 반복과 전역 voxel화 금지.
- 실제 지형과 비충돌 원경을 구분. 낭떠러지·상향 절벽·숲·강/바다·공동·심연·성벽 등 지리/서사별 마감. 보이지 않는 바닥 금지. 1막 산정부는 중간(04~07 후보), 09/10 신수와 소단은 산정 아님. 공유 지리 유지.
- **걷는 발:** 그려 놓은 디딤돌과 계단은 충돌체에도 둔다. 디딤 사이는 42 cm 이하로 하고, 지도나 건축물을 바꾼 뒤 `topview/tools/check-footing.mjs`로 갇히는 자리를 찾는다. [HPX §15](WORLD_3D_HPX_PLAN.ko.md#15-걷는-발--디딤-매달림-추락-복귀-terrain-play-2026-12-26)
- **걷는 몸과 그림:** 조각이 충돌체보다 넓은 자산은 `topview/src/cte/drawn-rims.mjs`의 테두리로 걷는 몸만 돌아가게 한다. 소품의 조각이나 배치를 바꾼 뒤 `node topview/tools/drawn-collision.mjs rims`와 `ways`를 차례로 실행해 다시 굽는다. 길이나 이름 붙은 자리를 막는 소품의 테두리는 `ways`가 자동으로 뺀다. `audit <장>`은 아직 겹치는 소품을 보여 준다. 탄도와 낙하 판정은 패킷의 충돌체만 쓴다. 지형에 직접 그린 뿌리·돌담·여장과 배치가 겹쳐 생긴 틈은 `drawn-spots.mjs`가 맡는다. 지도나 조각을 바꾸면 `node topview/tools/drawn-collision.mjs spots <폴더> <장>`을 바뀐 장마다 돌리고 40장의 결과가 모이면 `spots <폴더> write`로 쓴다. 길을 막는 것은 소품 전체가 아니라 걸린 조각만 비킨다. 소품이나 지형을 바꾼 장은 `drawn-collision.mjs exits <폴더> write`로 갇히는 구석의 출구 표(`drawn-exits.mjs`)도 다시 만든다.
- **카메라:** 게임에서 절단/cutaway 및 천장/층 통째 제거 금지. 기존 포격 모드의 카메라~주인공 사이 국소 반투명(coverage/dither) 재사용. 내부 cutaway라는 코드 명칭은 반투명 구현이며 삭제 대상 아님. 실제 물리·탄도·AI 불변. 에디터 저작 단면과 구별. [카메라 정본](../CAMERA_BOUNDS.md).
- **성능:** WORLDCRAFT §8의 GPU/HPX/탄도/AI/로드·메모리/편집 전략. 기존 30Hz와 실제 물리·기예 자유 유지. 기존 최적화 우선, 실제 병목에 한해 Z-aware 공간 가속·cache·계산 분할·LOD 등을 개선. 제작용 그래프를 런타임 탐색에 강제하지 않는다.

| 단계 | 하는 일 |
| --- | --- |
| 1. World Concept | 장의 지리·서사·정서와 앞뒤 장의 대비를 한 문장으로 잡는다. 크고 작은 지형 중 어디에 시선이 머물지 정한다. |
| 2. Spatial Art | 실제 전술 시점과 낮은 시점에서 하늘선, 골짜기의 빈 공간, 바위의 앞뒤 겹침, 외곽을 구상한다. 필요할 때만 단면이나 아이디어 스케치를 쓴다. |
| 3. Terrain Kit & Sculpt | 높이장으로 산줄기와 물받이를 만든다. 뚫리거나 머리 위로 나오는 부분만 국소 3D로 만든다. 큰 획으로 무게 중심과 개구부를 바꾼다. 결은 재질과 키트에서 정한다. |
| 4. Composition · [Surface & Geological Refinement](#98-surface--geological-refinement) | 지맥과 암반 밑동, 너덜과 물가를 이어 큰 덩어리로 읽히게 한다. 측면과 안쪽에서도 열린 공간을 확인하고 잘 드러나지 않는 반복 장식을 덜어낸다. |
| 5. Game Editing & Environmental Art | 실제 장에서만 임무·호송·이벤트·배우·휴식터를 배치한다. 소나무와 장소 고유의 건축·소품, 빛과 소리를 더한다. 필요한 발밑만 직접 다듬는다. |
| 6. Technical Check & User Play | 공통 컴파일러로 형상과 저장을 검사하고, 실제 장에 연결한 뒤 변경한 물리·탄도·AI·임무·저장과 성능을 검증한다. 대표 화면으로 기술 결함을 고치고 체감과 미술의 최종 수락은 사용자 플레이로 넘긴다. |

06(산악 협곡·자연 암교·공동·목교·계류)을 첫 파일럿으로 삼는다. 이후 05(다단 폭포)와 09/10(신수·성역)의 순서와 병행은 제작 상황에 맡긴다. 06의 목교와 호송 기능을 보호한다. 전 장 일괄 재생성은 하지 않는다. [WORLDCRAFT §9~11](WORLD_3D_WORLDCRAFT_PLAN.ko.md)과 [Phase 2 제작 보고](WORLD_3D_WORLDCRAFT_P2_REPORT.ko.md)를 함께 본다.

### 9.1 운문재로 시작하기

[운문재 HMAP](../../../topview/editable/worldcraft/pine-gate.hmap.json)은 조형이 끝난 독립 표본이다. [MapPlan](../../../topview/editable/worldcraft/pine-gate.mapplan.json)은 그 출발점이다. 두 파일을 구별한다. **직접 손댄 뒤의 정본은 저장한 HMAP이다.**

- 기존 CTE 맵에디터에서 **파일 → 열기**로 HMAP을 연다. **지형 → 자유 3D 조형**에서 암교 아래와 공동 안쪽을 본다. 밀기·당기기·다듬기와 암반 표면·재질을 사용한다. 높이맵 편집으로 돌아가 바깥 산줄기와 소품을 조정한다. 실행 취소·다시 실행 후 새 파일로 저장하고 다시 연다.
- 처음부터 조합할 때는 **새 지도 → 일반 → 맵 초안 생성 → 고급 · Plan JSON → Plan 불러오기**로 MapPlan을 읽고 3D 미리보기에서 확인한 다음 **초안 적용**을 누른다. 동일한 Plan을 CLI에서도 쓴다.
- 기존 지면에 하나만 더할 때는 **자유 3D 조형 → 입체 지형 키트**에서 종류·폭·높이·방향·자연 변이·시드를 정한다. 주변까지 암반으로 바뀌는 것을 확인하고 **관통/분리 허용**을 켠 뒤 비어 있는 마른 지면을 클릭한다. 원 표시는 중심과 폭의 참고다. 실제 범위는 획 방향과 반경에 따라 더 넓다. 클릭 한 번을 한 번에 취소할 수 있다. X3의 일반 밀기·당기기에도 관통 허용이 필요하다.
- AI는 아래 명령으로 같은 지형을 만든다. 저장 경로를 분리한다. 프로젝트 루트에서 실행하며 결과 폴더는 미리 만든다. 영수증에 실제 영역 크기·획·샘플 수·접합 모서리와 참고 포트가 나온다.

```sh
mkdir -p _local/worldcraft
cli=topview/tools/cte-map-cli.mjs
sample=topview/editable/worldcraft/pine-gate
out=_local/worldcraft/pine
node "$cli" terrain-kits
node "$cli" draft "$sample.mapplan.json" "$out.hmap.json" "$out.receipt.json"
node "$cli" validate "$out.hmap.json"
node "$cli" assess "$out.hmap.json"
```

같은 생성기를 `node topview/tools/compose-stage.mjs --worldcraft PLAN OUT [RECEIPT]`로도 호출한다. 이 옵션은 장 번호, 캠페인 데이터와 장별 자동 보정 코드를 사용하지 않는다. 과거 `compose-stage.mjs 6`은 정식 장의 별도 작업이므로 표본 제작에 쓰지 않는다.

### 9.2 키트 선택과 조형

[공용 키트](../../../topview/editor/terrain-kit.mjs)의 기본 비례다. 폭·높이는 설계 크기이며 암반 끝과 결을 포함한 완성 메시의 경계 상자와 다를 수 있다.

| `use` | 기본 폭 × 높이(m) | 조형 요령 | 선택적 포트 |
| --- | --- | --- | --- |
| `spire` | 7 × 18 | 장가계형 절리 암봉. 한쪽 봉우리를 남기고 옆 지맥을 어깨로 밀어 올린다. | `crest` |
| `stone-arch` | 14 × 10 | 높이가 다른 교각을 잇는다. 배 아래를 비스듬히 파고 한쪽 발을 지맥에 묻는다. | `west`, `east`, `eye` |
| `shelf` | 9 × 10 | 상부 암반을 계곡 쪽으로 내민다. 뒷벽은 능선에, 돌출 끝은 빈 공간에 둔다. | `lip` |
| `wall` | 13 × 13 | 높이가 다른 암벽과 돌출 어깨. 긴 산정은 `cliff-rim`과 연결한다. | `shoulder` |
| `passage` | 11 × 8 | 비스듬한 앞뒤 굴과 비대칭 입구를 만든다. | `mouth` |
| `chamber` | 12 × 9 | 굴 중앙을 넓히고 옆으로 분기한다. | `mouth`, `side` |
| `skylight` | 12 × 9 | 공동에서 한쪽으로 빗겨 올라가는 천창을 판다. | `mouth`, `side`, `sky` |
| `ravine` | 13 × 10 | 어긋난 양쪽 벽 사이로 지면 아래까지 굴착한다. 긴 골은 `gorge`를 먼저 쓴다. | `notch` |

키트만 살펴볼 때 다음 JSON을 `_local/worldcraft/arch.json`으로 저장하고 `node topview/tools/cte-map-cli.mjs terrain-preset _local/worldcraft/arch.json _local/worldcraft/arch.hmap.json`을 실행한다. 한 개를 중앙에 놓는 X4 방식이다.

```json
{
  "kind":"terrain-preset", "version":1, "mapType":"kit", "preset":"stone-arch",
  "grid":{"width":42,"height":42,"cellMeters":1}, "seed":17,
  "allowThrough":true, "kit":{"yawDeg":0,"variation":0.75}
}
```

여럿을 조합하거나 부분 재생성할 때는 아래처럼 MapPlan에 `worldcraft.version: 1`을 쓴다. 키트의 로컬 좌표는 미터 단위다. 아래의 마지막 획은 암교 하부를 가로질러 파낸다.

```json
{
  "schemaVersion":1, "generatorVersion":"map-draft-v2", "mapId":"ridge", "seed":17,
  "grid":{"width":42,"height":42,"cellMeters":1}, "terrain":{"preset":"rolling","range":0},
  "worldcraft":{
    "version":1, "allowThrough":true,
    "kits":[{"id":"wind","use":"stone-arch","at":[21,21],"height":10,"width":14,
      "yawDeg":0,"variation":0.75,
      "sculpt":[{"tool":"push","from":[1,1.8,5],"to":[0.5,-1.8,5.9],"radius":1.15}]}]
  }
}
```

- `seed`는 32비트 부호 없는 정수다. `id`는 소문자·숫자로 시작하고 하이픈도 허용한다. 같은 시드와 ID를 유지하면 다른 키트를 추가해도 해당 획의 변이 난수는 유지된다.
- 아래 설명은 기본 `mode:"volume"`에 적용한다. 독립 암체의 크기와 밑면 좌표는 [§9.7](#97-06장처럼-산악-지형-조합하기)을 참고한다. `at:[x,y]`는 합성한 높이장에서 뿌리 높이를 읽는다. `[x,y,z]`는 직접 정한다. 뿌리가 지면과 실제로 맞닿는지 확인한다. 로컬 X는 길이 방향, +Y는 계곡·입구 방향, Z는 위다. `yawDeg`는 +X에서 +Y로 회전한다. `width`는 기본의 0.72~1.6배, `height`는 0.65~2.2배, `variation`과 `weathering`은 0~1이다. 허용 범위 안에서도 실제 획과 샘플 예산을 만족해야 한다.
- 장소에 특별한 결이 필요할 때만 `profile`을 지정한다. `vertical-joints`, `granite-fractured`, `layered-weathered`, `limestone-karst`, `flowstone-eroded` 중에서 고른다. `material`은 `rock`, `limestone-dry`, `rock-wet` 중 하나다. `worldcraft.apron`은 새 초안에서 주변 암반 지표를 불규칙하게 연장한다.
- 맞물릴 둘에 같은 `group`을 주면 한 X3 영역에서 순서대로 조형한다. 첫 키트에만 암반 속성을 지정한다. 뒤의 굴착은 앞에서 쌓은 암반도 깎는다. `sculpt`의 `from`과 `to`는 뿌리와 함께 이동·회전한다. `pull`은 쌓고 `push`는 판다. 길이 1.42~96m, 반경 0.71~8m의 획을 사용한다. 긴 획은 엔진 한도에 맞게 나뉜다.
- 영수증의 `ports`는 `wind.eye`처럼 `id`, 월드 `xyz`, 방향 `direction`, 폭 `width`를 제공한다. 조합할 때 위치와 방향을 참고한다. 풍화·추가 조형을 마친 실제 표면은 다시 확인한다. 포트에는 보행, 착지, 연결 판정을 넣지 않는다.
### 9.3 조합과 직접 편집

1. `terrain`으로 바탕을 만들고 `worldcraft.modules`에 [높이장 모듈](../../../topview/editor/landform-presets.mjs)을 순서대로 얹는다. `spur`와 `gorge`의 `points`에는 XYZ를 주고, `tor`의 큰 덩이와 `boulders`의 너덜로 접합부를 조형한다. `warp`와 `unify`는 합성 범위 전체에 작용하므로 큰 윤곽부터 확인한다. `keep[].shape`는 원래 높이로 돌려놓을 구역이다. 계층별 보호는 Plan의 `protectedAreas`를 쓴다.
2. 외곽은 `cliff-rim`의 꺾인 XY 선에 `side`(`left` 또는 `right`), `rise`(양수는 올림, 음수는 낙차), `face`(사면 폭), `reach`(영향 거리), `taper`(끝 감쇠 거리), `variation`을 조합한다. 선 끝을 지도 너머로 빼거나 낮은 숲으로 잇는다. 바닥이 실제로 없는 곳은 `"voids":[{"id":"abyss","shape":{"polygon":[[2,4],[9,6],[7,10],[2,11]]}}]`로 제거한다. 플레이 가능 영역과 실제 외곽, 비충돌 원경을 구분한다.
3. `worldcraft.water`에는 운문재의 `pool`처럼 `id`, `points`, `width`, 절대 `level`, 수심 `depth`와 둑 폭 `bankWidth`를 둔다. 실제 침수 셀은 공용 수계가 결정한다. 필요하면 수로 안쪽 `seed:[x,y]`를 명시한다. X3 영역과 물·낙수·공백·길·지정 재질·보호 지지점이 만나면 조합을 분리한다. `structures`에는 기존 HMAP의 `bridge`, `ramp`, `stairs`를 사용하고 접지와 간섭을 검사한다.
4. `worldcraft.kits`로 쌓거나 깎은 뒤 전체를 함께 본다. 긴 지맥·깊은 골과 국소 오버행이 서로 이어지는지, 공동 천장이 실제로 열렸는지 확인한다. `regions`로 소나무 군락과 비워 둘 앞마당을 나누고 `ecology`와 명시적 `entities`로 환경을 입힌다. 자동 식생은 조형 영역과 그 주위를 피한다. 수동 배치는 임의 삭제하지 않는다.
5. 평탄화는 요청한 범위에 한정한다. `worldcraft.routes`, `pads`, `clearances`는 개별 항목에 `grade:true`가 있을 때만 실제 흙을 깎거나 쌓는다. 기존 상위 `anchors`·`routes`·`constraints`·`water`·`outlets`는 이 방식과 섞지 않는다. 스케치를 넣어 경로를 자동으로 뽑거나 합격 조건으로 쓰지 않는다. 구판 MapPlan과 높이장 조합은 기존 동작을 유지한다.

**CLI에서 수동 작업을 이어 가는 예.** 빈 지도의 기존 HMAP에 암교를 넣고 정수리를 깎는다. 입력은 원점 (0,0), 1m 격자 42×42, 높이 0인 건조한 지도다. 첫 JSON을 `place.json`, 둘째를 `cut.json`으로 저장한다.

```json
{"operation":"kit","seed":17,"allowThrough":true,
 "kits":[{"id":"test","use":"stone-arch","at":[21,21]}]}
```

```json
{"operation":"sculpt","id":"test","at":[21,21,10],"tool":"push",
 "direction":[0,0,-1],"radius":1.1,"depth":1.7,"allowThrough":true}
```

```sh
node "$cli" draft-edit blank.hmap.json place.json arch.hmap.json
node "$cli" draft-edit arch.hmap.json cut.json carved.hmap.json
node "$cli" validate carved.hmap.json
```

`draft-edit sculpt`는 기존 영역 ID를 받아 월드 XYZ의 한 획을 추가한다. `direction`은 획 진행 방향이다. 독립 지형체는 실제 표면 법선 `normal`도 준다. `push`·`pull`·`smooth`는 에디터와 같은 미리보기, 영역 한도, 컴파일러를 사용한다. 팔레트나 `draft-edit kit`로 직접 더한 암반은 HMAP에 저장된다. 기존 MapPlan의 생성 목록에는 자동 편입되지 않는다.

### 9.4 직접 조형을 보존하는 부분 재생성

- 원본 HMAP을 연다. `assess`에서 `regions[].cells`를 읽고, 바꿀 영역 전체를 지형 선택 사각형에 넣는다. `cells`는 시작 열·행 포함, 끝 열·행 제외다. **도구 → 맵 초안 생성**에서 지형만 선택하고 고급 JSON의 `worldcraft.kits`만 조정해 미리보기 후 적용한다.
- CLI에서도 원본을 입력한다. 예를 들어 운문재 Plan 복사본 `revised.mapplan.json`에서 `wind`의 `weathering`만 0.4로 바꾸고 아래를 실행한다. 선택은 셀 단위 X, Y, 폭, 높이다. 생성과 편집 명령에서 이미 내용이 다른 Worldcraft 출력·영수증 파일을 덮어쓸 수 없다.

```sh
node "$cli" regenerate "$sample.hmap.json" revised.mapplan.json revised.hmap.json 30 32 18 8 terrain revised.receipt.json
```

- 변경한 영역의 원래 생성 획을 현재 높이장 위에서 재구성하고 저장된 획의 앞부분과 대조한다. 높이와 지표, 다른 영역, 수동으로 더한 획은 그대로 둔다. 수동 획이 있으면 생성 획이 그대로인 표면 조정만 허용한다. 수동 표면과 같은 속성을 덮는 경우, 원형이 달라진 경우, 선택이 작거나 새 범위가 원래 영역보다 큰 경우에는 중단한다. 실패하면 기존 HMAP에서 직접 다듬거나 별도 초안에서 비교한다.
- ID·그룹·순서의 변경, 추가·삭제, 바탕 높이장과 전역 시드 교체는 새 초안으로 분리한다. 기존 파일에 대한 전역 재합성과 수동 획의 임의 재배치는 하지 않는다. X4 독립 지형체 변형 도구는 기존 적용 범위에서 쓴다. 지면에 결합한 암반을 독립 물체로 옮기지 않는다.

### 9.5 기술 확인과 한계

**CTE-A 공통 컴파일 · 2026-12-14.** 새 지도·재개방·MapPlan·CLI·F5·정식 배치는 모두 별도 옵션 없이 같은 절차적 자유 메시를 사용한다. 원천은 HMAP의 높이·재질·절벽·수계·조형 recipe다. 기존 지도는 불러올 때 생성기를 다시 돌리지 않는다. 원천을 수정하고 저장한 뒤 실제 표면·배치·판본을 다시 확인한다. 재생성 시 재질과 법선에 의존하는 식생 배치는 바뀔 수 있다.

- 정책 v4는 일반 지표 최대 35mm, 입체 표면 15mm, 법선차 12° 이내에서 기초·경사 등급·접합과 수심을 보호한다. 같은 기초에 재질만 칠하면 변경 셀과 이웃의 지표를 재평가한다. 특수 암면 프로필·높이·보호 범위가 바뀌면 전체 지표를 다시 계산한다. 자유 메시 재사용은 평가된 좌표·재질·보호 상태가 일치하는 직전 영역으로 제한한다. 단일 삼각형 ID를 셀 주소로 가정하지 않는다. 선택 영역은 실제 XY와 면의 교집합으로 구한다.
- 자동 수계는 젖은 연결을 따라 출구 쪽으로만 국소 가속한다. 낙수는 여유에 맞춰 처음부터 돌출을 제한하고 전이 뒤 그 위치에서 수직으로 떨어진다. 착수와 포말은 실제 하류면을 따른다. 수막을 나눠도 거리 UV·위상·시드와 HPX 면을 공유한다. 개별 폭포를 수동 성형하거나 역행시켜 기존 착수점에 맞추지 않는다.
- `node topview/tools/cte-map-cli.mjs validate 지도.hmap.json`으로 검증한다. `node topview/tools/build-cte-campaign.mjs`는 정식 01~10 전체를 갱신한다. 개별 패킷이나 생성 HTML을 손으로 고치지 않는다. 출고는 `npm run build` 및 [보존 절차](../RELEASE_OPERATION_GUARD.md)를 따른다. 판본이 다른 진행 중 전투는 기존 확인창을 거쳐 그 장에서 다시 시작한다. 성장·장비·SP와 완료 기록을 유지한다.
- 생성 정점이나 분할 판정이 바뀌면 Node와 브라우저의 수치 차이도 검사한다. 저장소 루트의 로컬 서버에 대해 `python3 topview/tests/cte-a3-browser.py http://127.0.0.1:3193/ 05 06`으로 Chromium에서 F5와 정식 패킷의 형상·판본을 대조한다. 장 번호를 생략하면 1막 전체를 검사한다.

- 키트는 기하·미술·편집성만 검사한다. `node --test topview/tests/worldcraft-terrain.test.mjs`로 공용 렌더와 충돌 면, 개구부와 실체, 편집 보존, 표본 재현을 확인한다. 파일을 저장해 다시 열고, 대표 시점에서 안팎·이음매·그림자를 본다. 보행성·AI·전투·동선 검수나 수치에 맞춘 시드 선별은 하지 않는다.
- X3는 격자 0.4~1m, 이 키트의 수직 간격 0.5m, 지도당 최대 16개 영역, 영역당 최대 96획·180,000샘플을 쓴다. 외곽 및 영역 사이에 손대지 않은 셀이 한 칸 이상 필요하다. 높이 편차와 회전도 샘플 수에 영향을 준다. 초과하면 밑산은 높이장으로 돌리고 비어 있어야 하는 부분에만 3D를 쓴다. 겹친 영역을 억지로 잘라 붙이지 않는다.
- **다단 수계 (Phase 4A).** 수역 한 줄은 못의 실제 셀을 모두 적는다. 못이 낮은 턱이나 명시 절벽을 만나면 계류와 낙수가 자동으로 생겨 아래 수역으로 이어진다. 낙수 ID는 격자에 따라 바뀌므로 격자를 넓히면 `campaign.grotto.fallId`를 다시 맞춘다. 제의 공동(`campaign.grotto`)은 박힌 암체·X3 영역과 한 지도에 둘 수 있다. 암체와 영역은 공동의 XY에서 한 칸 이상 떨어뜨린다. 수심은 그 물이 놓인 바닥에만 적용된다. 못 아래의 공동과 처마 밑 수면은 각자의 높이로 판정한다.
- **강 어귀와 얹힌 바위.** 맵 밖으로 나가는 강은 `openMouths`가 가장자리 둑을 열고 `rebirth/outflow.mjs`가 안개까지 잇는다. `settleStones`는 떠 있는 바위를 아래 바위나 땅에 얹는다(`tools/rebirth/map-c/rest.mjs`). 돌린 뒤 `topview/tests/explore-reach.test.mjs`로 샛길을, `cte-release`로 낙수 틈을 확인한다.
- **원경 안개.** 수직 규모가 아주 큰 전장만 `environment.airReach`(1~3)로 안개 끝 거리를 늘린다. 기본값 1은 기존 장과 같다.
- 실제 장에서는 기존 스크립트와 필수 목표, 물리·기예·탄도·AI·전환·저장에 미친 영향을 검증한다. 대표 게임 화면과 사용자 플레이 기준은 [WORLDCRAFT](WORLD_3D_WORLDCRAFT_PLAN.ko.md)를 따른다. 표본의 편집기 렌더와 정식 장의 실행 증거를 구분한다. 다층 수계의 후속 과제는 [Phase 2 인계](WORLD_3D_WORLDCRAFT_P2_REPORT.ko.md), 현재 접합 범위는 [Phase 3 보고](WORLD_3D_WORLDCRAFT_P3_REPORT.ko.md)에 정리했다.

### 9.6 후속 조합을 재사용할 때

`twin-falls`는 기존 v2 MapPlan의 실제 절벽·수계 기능으로 상·중·하 세 수면과 두 낙수를 먼저 만든다. 그 뒤 별도 `draft-edit kit`로 건조한 옆 사면에 분기 공동을 판다. 두 물줄기는 서로 다른 XY를 쓴다. 폭포 바로 뒤까지 같은 XY로 굴을 밀어 넣는 작업은 다층 수계 지원을 기다린다. `timber-ledge`는 선반 곁의 두 건조 지지점에 기존 목재 발판을 건다.

```sh
cli=topview/tools/cte-map-cli.mjs
kits=topview/editable/worldcraft
out=_local/worldcraft
mkdir -p "$out"
node "$cli" draft "$kits/twin-falls.mapplan.json" "$out/water.hmap.json"
node "$cli" draft-edit "$out/water.hmap.json" "$kits/twin-falls.kit.json" "$out/hollow.hmap.json"
node "$cli" validate "$out/hollow.hmap.json"
node "$cli" draft "$kits/timber-ledge.mapplan.json" "$out/boards.hmap.json"
node "$cli" validate "$out/boards.hmap.json"
```

[이단 물굽이](../../../topview/editable/worldcraft/twin-falls.mapplan.json) · [암굴 획 생성](../../../topview/editable/worldcraft/twin-falls.kit.json) · [양단 지지 발판](../../../topview/editable/worldcraft/timber-ledge.mapplan.json). 이단 수계의 명시 절벽은 기존 v2 Plan에서 처리한다. 이 단계에서 사용한 `water`·`outlets`는 Worldcraft 조합 내부의 단일 수위 수로와 구별한다. 구판 높이장 Plan에 입체 획을 더한 파일도 전체 재생성으로 덮지 않는다.

### 9.7 06장처럼 산악 지형 조합하기

[06장 편집본](../../../topview/editable/cte/act1-06/final.hmap.json)을 **파일 → 1막 지도 열기 → 6장**에서 연다. 동쪽 짝봉 뒤로 산줄기가 사라지고, 끊어진 목교 사이로 자연 암교 아래의 물빛이 보이는 구도다. 실제 전술 카메라와 낮은 포격 시점에서 이 장면의 빈 공간을 먼저 본다. 산줄기와 물받이는 높이장에 남긴다. 높이차 자체나 지나가는 길의 수는 제작 목표가 아니다.

| 조형할 부분 | 공용 제작 방법 |
| --- | --- |
| 목교 너머 암교처럼 양끝만 닿는 바위, 높은 암봉과 선반 | `mode:"embed"`로 닫힌 바위를 지맥에 박는다. 큰 암주 옆에 높이와 기울기가 다른 작고 좁은 면을 붙인다. 암교 끝은 실제 사면과 겹치고 배 아래는 비워 둔다. |
| 장승 뒤 입구와 옆굴, 천창처럼 한 암반 안에서 이어지는 빈 공간 | `mode:"volume"` 또는 생략. 하나의 작은 X3 영역에서 쌓은 뒤 판다. 이웃 절벽 전체를 같은 해상도로 채우지 않는다. 무늬가 끊기는 경계에서는 밑동의 완만한 면과 안쪽 천장의 투영을 각각 본다. |
| 발아래 먼 봉우리 | `mode:"scenic"`은 격자 전체 바깥에 둔다. 각 삼각면의 XY 투영이 경계에 닿아도 거부된다. 지지면·소품 부착·탄도·엄폐가 필요하면 실제 암체로 만든다. 낮은 외곽은 `environment.valleyDepth`(m, 기본 0, 최대 120)로 원경에 깊이를 줄 수 있다. 이 값은 물리 지형을 바꾸지 않는다. |

**공용 입력.** [형상 원천](../../../topview/editable/cte/act1-06/worldcraft.mjs)의 조합은 `worldcraft.kits`와 `draft-edit`의 `operation:"kit"`에서 같은 함수를 쓴다. 아래는 [혼합 편집 검사](../../../topview/tests/worldcraft-terrain.test.mjs)와 같은 작은 지도다. 새 파일에 저장한 뒤 `node topview/tools/compose-stage.mjs --worldcraft PLAN OUT RECEIPT`로 만든다.

```json
{
  "mapId":"ridge","grid":{"width":60,"height":52,"origin":[0,0],"cellMeters":1},
  "seed":17,"terrain":{"preset":"rolling","range":0},
  "worldcraft":{"version":1,"allowThrough":true,"kits":[
    {"id":"cavern","use":"skylight","at":[17,21]},
    {"id":"peak","mode":"embed","use":"spire","at":[42,24],"width":9,"depth":8,"height":24,"yawDeg":30},
    {"id":"far","mode":"scenic","use":"wall","at":[78,23,-12],"width":14,"depth":8,"height":22,"step":2.5}
  ]}
}
```

- `spire`, `wall`, `shelf`, `stone-arch`는 세 모드를 모두 지원한다. X6의 `at:[x,y,z]`에서 Z는 밑면 기준 높이다. `embed`에서 Z를 생략하면 높이장에서 높이의 22%만큼 묻는다. 원경은 XYZ가 필요하다. `width/depth/height`는 각 2×`step` 이상 160m 이하, `step`은 0.2~4m의 국소 샘플 간격이다. 좁은 접합부만 촘촘하게 한다. `lean`은 암봉과 암벽의 기울기(-0.45~0.45)다. 시드·변이·풍화·방향을 공유한다. 공통 컴파일러가 실제 크기와 면·샘플 예산을 확인한다.
- **편집기**에서 지형 → 자유 3D 조형 → 입체 지형 키트 → 결합을 고른다. 고급 설정에서 깊이·간격(0이면 자동)과 암봉·암벽 기울기를 지정한다. 관통/분리 허용 후 지면을 클릭한다. 배치 후 브러시가 밀기로 돌아오므로 다음 암체를 놓을 때는 키트를 다시 고른다. 원경은 가장 가까운 바깥 변으로 옮겨진다. 지형 → 선택 → 암체 목록에서 원경도 고를 수 있다. 속성에서 위치·회전·배율을 조절한다. 이름으로 붙은 수목은 함께 옮긴다. 유닛은 먼저 실제 지지면을 다시 지정한다. 잠금과 실행 취소를 확인하고 다른 이름으로 저장한다.
- **CLI**에서 `node topview/tools/cte-map-cli.mjs terrain-kits`로 지원 모드를 조회한다. 위 예시에서 `{"action":"transform","id":"peak","yawDeg":10,"offset":[1,0,0]}`을 파일로 저장한 뒤 `terrain-body-edit MAP COMMAND OUT`으로 회전을 10도 더한다. X6의 조형은 개별 암체에 실제 표면 법선을 지정한 `draft-edit sculpt` 또는 기존 브러시로 한다. 변환 전 로컬 좌표에서 반경은 샘플 간격의 1.5배 이상, 깊이는 0.5배 이상을 쓴다. `group`과 초기 `sculpt` 획, 접속 포트, 부분 재생성은 X3용이다. X6 암체를 선택 영역 재생성으로 교체하지 않는다.
- **접합 검사**에서 `embed`는 닫힌 두 돌의 교차를 허용한다. 겹친 내부가 비어야 하면 그 부분을 하나의 X3 조형으로 설계한다. 실제 장에서는 접합 단면에서 양쪽 발 지지, 머리 여유, 내부·외부의 실탄 첫 접촉과 가림 복구를 본다. 호송이 있으면 실제 운반대 규격과 사건 조건으로 확인한다. 사용자의 예기치 않은 도약·축지진목·안전 사격은 보존한다.
- **저장 원천**은 최종 HMAP과 장별 `campaign.json`이다. 06장의 구판 초안·조합 영수증은 이력이다. 수작업 후에는 최종 HMAP 사본을 계속 편집한다. 공식 패킷은 `node topview/tools/build-cte-campaign.mjs 6`으로 검사한다. 직전 판본의 전투를 새 지형에서 재시작할 때는 사용자 확인을 거친다.

### 9.8 Surface & Geological Refinement

몇 미터에서 수십 미터의 암반, 석축, 판석, 담은 [landform 도구](../../../topview/editable/cte/landform/README.ko.md)로 만든다. 판단 근거는 [풍경 사례](../genesis/craft/LANDSCAPE_CASES.ko.md)에 있다.

**Good Defaults, Intentional Overrides.** 기본 품질은 공용 도구가 책임진다. 작가는 세계의 덩어리와 빛이 걸리는 면, 그 장소만의 예외에 집중한다. 다음 순서는 §9의 지형 조형부터 환경 배치까지에 걸친 작업법이다.

1. **큰 형태를 잡는다.** 먼 능선과 계류는 높이장에 두고 절벽 어깨를 비껴 깎는다. 가까운 암봉은 기울기와 폭, 깊이를 다르게 준다. 암교의 좌우 받침은 높이와 길이를 달리하고 실제 오목한 천장과 맞닿는 사면을 본다. 발아래 먼 봉우리는 `scenic`으로 둔다.
2. **재질을 칠하거나 키트를 놓는다.** 에디터의 새 지도, 재질 칠하기, MapPlan과 CLI는 아래 기본값을 공유한다. 새 초지에 전체 생성한 기복은 사면에 암반과 흙을 드러낸다. 기존 칠, 절벽 fan, 부분 조형은 보존한다.
3. **필요한 곳만 추가 조형한다.** 넓은 면이나 깊은 틈이 부족하면 비례·방향·경사 또는 3D 밀기·당기기를 먼저 쓴다. 암봉의 턱이 지나치게 잔잔하면 인접 암봉의 기울기와 단면을 바꾼다. 종류를 바꾸려는 부분에만 결·풍화·절리 간격을 지정한다. 전역 해상도와 요철을 올리지 않는다.
4. **기하와 재질을 잇는다.** 암체의 뿌리가 지면에 물리는지, 머리 위 빈 공간과 돌출 끝이 남는지 비스듬히 본다. 06장처럼 받침 한쪽이 뜨면 그 아래 사면만 경사에 맞게 잇는다. 수계는 실제 물받이와 유출구로 만든다. 젖은 색으로 수심을 만들 수 없다.
5. **환경 미술과 게임 요소를 놓는다.** 소나무·장승 등의 크기와 여백으로 바위의 규모를 읽게 한다. 지형을 고친 뒤에는 필수 배치의 실제 지지면, 교량과 수변 접합, 관련 사건과 저장만 영향 범위에서 확인한다. 전술이나 길을 정답으로 만들지 않는다.

| 칠·키트 | 기본 결과 | 선택할 이유 |
|---|---|---|
| `grass` | 극값을 넘지 않는 곡면과 약한 잔결 | 넓은 풀비탈 |
| `dirt` · `cave-sediment` | 공유 가장자리 안에서 침식된 흙과 기복이 작은 퇴적토로 구분 | 흙 둔덕, 굴 안의 낮은 퇴적면 |
| `path` · `slate-weathered` | 통행면을 평활하게 유지하고 마모와 판석의 방향성을 재질로 표현 | 흙길, 닳은 사찰 돌길 |
| `rock` · `stone-arch` | 불규칙한 화강암 면군과 다른 방향으로 끊기는 파쇄면 | 노출 사면, 암교의 어깨와 아치 |
| `spire` · `wall` · `ravine` | 수직 절리와 길게 갈라지는 면 | 암주, 산정 암벽과 협곡 |
| `shelf` | 기울어진 판상 파쇄와 풍화된 턱 | 절벽 중턱과 오버행 |
| `limestone-dry` · `skylight` | 용식 홈과 불규칙한 절리 | 석회암 노두와 천창 |
| `rock-wet` · 물가 | 젖은 색과 낮은 거칠기만 정한다. 면군은 키트 문맥을 따르고, 문맥이 없으면 `rock`과 같은 화강암 면군이다. 실제 물가에는 하상·수심에 따른 습윤 전이 | 폭포 문설주, 계류의 암반, 물이 흐른 자국 |

**습윤과 암질 (2026-12-13, Phase 4A).** 습윤은 마감이고 암질이 아니다. `rock-wet`은 고유 결을 갖지 않는다. 젖은 화강암 절벽은 화강암 면군, 젖은 암벽 키트는 수직 절리를 유지한다. 실제 동굴 유석이 필요한 곳에만 `flowstone-eroded`를 직접 지정한다.

**기본값의 소유권.** [재질 카탈로그](../../../topview/src/cte/environment-catalog.mjs) → [키트 문맥과 결](../../../topview/src/cte/rock-surface.mjs) → 명시한 예외 순으로 정한다. 예를 들어 젖은 암주의 색과 거칠기는 습윤 암반, 큰 결은 암주에 맞는 수직 절리다. 기본 결을 HMAP에 미리 굳혀 넣지 않는다. 원천 `terrain.surfaceSeed`와 키트 ID, 방향, 크기와 샘플 간격을 사용한다. 재현이 필요하면 시드와 ID를 유지한다.

**에디터.** 보통은 지표 재질만 고른다. 직접 결을 바꿀 때는 지형 선택 영역의 **암반 표면** 또는 3D 조형 중 대상 암체의 표면을 쓴다. **재질·키트 기본값**으로 예외를 해제한다. 지표의 기본 암반 면군에는 면적과 구역 수 제한이 없다. 직접 지정할 때는 지도당 `terrain.surfaceProfile` 한 곳을 쓴다. 예를 들어 `{"version":2,"kind":"vertical-joints","seed":17,"rect":[2,3,16,9],"directionDeg":25}`의 직사각형은 왼쪽 셀·위쪽 셀·폭·높이다. 그 안의 주변까지 마른 암반인 부분에 적용한다. 수변·기초·명시 절벽·3D 조형의 접합을 유지한다. 서로 다른 두 예외 영역을 붙여넣으려 하면 기존 작업을 덮지 않고 중단한다. 독립 암체와 각 국소 체적 영역은 개별 지정한다.

**CLI.** 아래 예를 `arch.json`으로 저장한다. `allowThrough`는 지면 결합을 허용한다. 별도 프로필 없이 공용 암교를 만든다.

```json
{"kind":"terrain-preset","version":1,"mapType":"kit","preset":"stone-arch","allowThrough":true,"seed":17,"grid":{"width":42,"height":42,"cellMeters":1},"kit":{"mode":"embed","yawDeg":17}}
```

```sh
node topview/tools/cte-map-cli.mjs terrain-kits
node topview/tools/cte-map-cli.mjs terrain-preset arch.json arch.hmap.json
node topview/tools/compose-stage.mjs --worldcraft topview/editable/worldcraft/pine-gate.mapplan.json pine-study.hmap.json
```

`terrain-kits`가 인쇄하는 `profile`은 보통 암반에서의 기본값 안내다. recipe에 복사할 필요가 없다. 강한 판상 파쇄가 필요한 장소라면 해당 `kit`에만 `"profile":"layered-weathered","weathering":0.4`를 넣는다. 결과는 별도 이름으로 열고 수동 편집 이후에는 HMAP을 원천으로 삼는다. 부분 재생성 시 §9.4의 획과 편집 영역 보호를 지킨다.

### 9.9 공유 지리와 고유 랜드마크

09·10장처럼 같은 장소를 재방문하면 지면·암체·고정물·식생을 한 번만 만든다. [성역 조합 원천](../../../topview/editable/cte/act1-10/sanctuary.mjs)은 두 장의 사건 지점을 비워 두고, 어느 한쪽에서 접지에 실패한 자동 식재를 양쪽에서 제외한다. 각 장의 플레이 범위, 배우·사건, 환경, 휴식터, 원래 ID와 campaign 연결은 해당 장에서 가져온다.

최종 편집은 맵에디터로 해당 장의 `final.hmap.json`을 열어 진행한다. 공통부를 바꿀 때 한 장에서 편집한 grid·terrain·terrainBodies와 doodad 일체를 같은 ID와 순서로 다른 장에도 반영한다. 다른 장의 배우와 Location Note는 덮어쓰지 않는다. 두 파일을 저장하고 `node topview/tools/build-cte-campaign.mjs 9 10`으로 컴파일한 뒤 `node --test topview/tests/cte-release.test.mjs topview/tests/worldcraft-sanctuary.test.mjs`로 공유 여부와 임무 접점·충돌을 확인한다. [최초 제작 재현](WORLD_3D_WORLDCRAFT_P4B_REPORT.ko.md#원천과-편집)은 별도 출력 폴더에서만 한다.

고유 나무의 주근과 줄기는 GLB와 CTE가 같은 목질 단면을 쓰도록 만든다. 큰 뿌리를 흙과 바위에 걸치고 묻힌 끝과 노출된 등면을 모두 살핀다. 작은 제물과 가지 끝에는 불필요한 충돌을 붙이지 않는다. 장면에서 배우가 가리키는 매듭 등은 모델의 국소 좌표로 등록해 배치 변환을 함께 받게 한다.

### 9.10 한 막을 잇는 지형 작업

**연목의 예.** [1막 제작 기록](WORLD_3D_WORLDCRAFT_ACT1_COMPLETION.ko.md) · [지형 조합 원천](../../../topview/editable/cte/yeonmok.mjs)

- 장마다 먼저 풍경을 한 문장으로 정한다. 주막 처마에서 보이던 완만한 산이 강 건너 절벽으로 바뀌고 나루에서 잠시 열린다. 고개를 넘으면 같은 돌과 물이 집터의 축대와 계류로 보인다. 반복할 소재는 장소와 사건에 맞게 바꾼다. 02의 행렬 옆 만장은 08에서 주인 없는 상여 곁에 남는다. 09·10에서는 높은 능선 안쪽의 오래된 숲이 신수를 둘러싼다.
- **거시 조형**은 높이장 산줄기로 시작한다. 물과 맞닿는 하상·교대·분할 정점, 기초가 이미 정해진 출정 장면을 함께 확인한다. 산줄기 위로 드러나는 큰 면은 묻힌 암체로 이어 주고, 원경은 플레이 영역 바깥으로 빼낸다. 선반의 이마와 암봉의 기울기를 엇갈리게 하면 같은 키트로도 다른 장소가 나온다.
- **생활 공간**은 집 하나와 담·땔감이 함께 놓일 작은 기단을 만든다. 경사를 조금 남기고 바깥 흙으로 완만하게 돌아가게 한다. 취락 전체를 평탄화하지 않는다. 경사와 바닥 접촉 오류는 해당 기단과 배치에서 푼다. 자갈과 표토는 물가·암벽 밑동·일손이 닿는 곳을 중심으로 기존 재질 브러시로 잇는다.
- **동굴 입구**가 뭉쳐 보이면 실제로 뚫은 획의 중심과 폭부터 손본다. 05의 수막 뒤 제의 홈과 동쪽 석굴은 별개의 공간이다. 수막과 임무 표적은 공용 물리로 확인한다. 입구의 등불은 체적 패치 경계 밖에 실제 지지가 있는 자리를 찾는다.
- **식재와 가림**은 실제 지면에 뿌리가 닿는지, 눈에 보이는 몸체와 충돌·파손·전도 결과가 일치하는지 본다. 잎이 가득 찬 숲을 솎아 카메라를 해결하지 않는다. 카메라가 배우 뒤에서 막힐 때는 기존 시점별 가림 처리를 확인하고, 배우 앞의 지형과 실제 사선은 보존한다. 배치 필터가 겹쳐 군락·하층 식생이 통째로 빠진 곳을 살핀다. 같은 시각과 구도에서 품질을 남기고 실측 병목을 고친다.
- **실전 연결**은 출발, 사건의 실제 접점, 호송체와 교량 끝, 재개를 점검한다. 일반 포격과 상태 전환을 분리해서 확인한다. 예를 들어 05는 담허가 물길진을 열 때 같은 조건의 화살이 수막과 고리쇠 중 무엇에 닿는지 본다. 사건 준비를 위한 위치·턴 주입이 있으면 기록한다.

현행 편집은 각 장 `final.hmap.json`에서 계속한다. 최초 조합을 연구하려면 다음처럼 **다른 파일**에 쓴다. 기존 세부 편집을 일괄 덮어쓰지 않는다.

```sh
mkdir -p _local/yeonmok
git show 861567d62:topview/editable/cte/act1-07/final.hmap.json > _local/yeonmok/source-07.json
node topview/editable/cte/yeonmok.mjs _local/yeonmok/source-07.json _local/yeonmok/study-07.hmap.json
```

조합 스크립트는 최초 입력의 해시와 출력 파일의 부재를 확인한다. 에디터에서 연구본을 열고 비교한 뒤 채택한 편집만 정식 원천에 저장한다. `node topview/tools/build-cte-campaign.mjs 7`로 해당 장을 컴파일하고 F5·일반 캠페인의 표면과 사건을 대조한다.

#### 물가와 공용 수정에서 배운 것 (LANDSCAPE-2)

- 여울과 보의 턱은 못 끝에서 두 칸을 더 평평하게 둔 뒤 떨어뜨린다. 바로 기울이면 물 대신 어두운 쐐기가 보인다.
- 물가는 두 칸 이상에 걸쳐 낮춘다. 한 칸에 떨어뜨리면 물가가 톱니처럼 각진다.
- 바위 묶음의 돌 하나가 길이나 물에 걸리면 `map-c`는 그 돌을 옮기고, 자리가 없으면 그 돌만 뺀다. 빌드 기록에 `taken out`이 있으면 무엇이 빠졌는지 화면에서 확인한다.
- 시야를 여는 판정은 가는 소품이면 뿌리 자리에서 한 번만 한다. 부위마다 따로 물으면 등롱이나 억새 이삭이 공중에 남는다. 새 소품은 원점을 발밑 한가운데에 둔다.
- 물가를 얇게 찢는 효과는 좁은 여울과 폭포의 물을 지우지 않는 세기로 둔다.
- 공용 도구를 고치면 영향을 받는 장을 같은 자리에서 고치기 전과 나란히 본다. 한 장을 고친 규칙이 다른 장의 물길, 계단, 나무를 망가뜨릴 수 있다.

### 9.11 환경 오브젝트의 저작과 자동 선택

사람과 AI는 같은 MapPlan, HMAP과 CTE 저작 함수를 사용한다. 새 지도는 건물, 지역·거점·위치의 `purpose`·`use`·이름, WORLDCRAFT `pads`의 용도로 장소를 정의한다. 예를 들어 `{"id":"bank","purpose":"나루","shape":{"circle":{"center":[20,15],"radius":6}}}`를 `regions`에 넣는다. 민가·창고·나루·우물·제단·방어 산문 등을 인식한다. 건물이 없는 야생 지형에 목적 없이 인공물을 만들지 않는다.

- `topview/editor/environment-layout.mjs`에서 물가, 재질, 높이차, 진입로·교량·기존 물건과의 거리, 이미 갖춘 기능과 이웃의 반복을 평가한다. 새 생활 소품은 용도 후보군과 실제 모델·지지면 허용 조건을 함께 지정한다. 교량은 필요성이 정해진 기존 건넘만 꾸민다. 미지정 외형은 폭·길이·수계·제의 공간과 주변 교량에 따라 고른다.
- 새 초안 생성 시 자동으로 실행한다. 기존 지도는 구조물 → **생활 공간 채우기**에서 미리 보고 적용하거나 `draft-edit`의 `{"operation":"environment"}`를 사용한다. 기존 교량 스타일을 바꾸려면 교량 가이드를 사용한다. `authoring.environmentSites`와 장소 ID를 보존한다. 결과는 일반 편집 행이며 식생 재생성 소유권을 부여하지 않는다. 적용한 장소에서 소품·담을 지우거나 이동한 후 다시 실행해도 빈자리를 되채우지 않는다.
- 구조물 계층에서 **교량 가이드**로 양 끝·폭·종류를 지정한다. `timber`의 `strength`는 0~1의 짜임이다. `seop`과 `granite`도 같은 CTE 접합을 쓴다. **울타리·담장 그리기**에서 점들을 찍고 모서리를 둥글게 할지 선택한다. 빈 구간은 시작점에서 다듬은 경로를 따라 잰 거리(m)를 `1.5-3, 6-8`처럼 넣는다. **경로 다시 편집**에서 기존 ID를 열어 점과 종류를 고친다. 적용 전 미리보기와 취소, 적용 후 Undo/Redo와 HMAP 저장·재열기를 확인한다.
- AI는 `node topview/tools/cte-map-cli.mjs draft-edit MAP OPERATION OUT [RECEIPT]`로 별도 파일에 편집한다. OPERATION은 아래와 같은 JSON 파일이다. 좌표와 거리의 단위는 m다. 지원하지 않는 침수·급단차에서는 지지면을 확인해 끝점을 바꾸거나 빈 구간을 둔다.

```json
{"operation":"fence","row":{"id":"yard-screen","style":"brush","points":[[3,7],[7,8],[14,7]],"curve":true,"gaps":[[3,4.8]]}}
```

```json
{"operation":"bridge","row":{"id":"ford","start":[6,10],"end":[16,10],"width":2.2,"style":"seop"}}
```

새 지도는 지형·수계·필수 도로와 동선을 확보한 다음 건물·교량, 울타리·생활 소품, 식생·바위, 기타 장식 순으로 처리한다. WORLDCRAFT와 일반 초안, compose-stage 모두 `furnishEnvironment`를 사용한다. 후속 식생은 경계의 실제 선분과 기존 물건의 점유를 피한다. 교량 종류가 하나면 명시 지정과 보호 구역을 제외하고 용도·길이·폭에 맞으며 양안 보행을 통과한 대안 하나만 검토한다.

`authoring.environmentSites`의 과거 완료·삭제 기록은 유지한다. 새 `environmentResults`의 `placed`와 `satisfied`는 성공과 기존 충족이다. 명시한 `empty`와 생성물이 삭제된 완료 장소는 보호한다. `failed:사유`와 미처리만 제작자가 재실행할 때 다시 검토한다. 런타임은 재배치하지 않는다. 보고서의 legacy나 pending만으로 완성 지도를 소급 수정하지 않는다.

야간·해질녘의 MapPlan은 `look`에 `night`·`dusk` 등의 시간대를 둔다. 정식 장 조합은 타임라인 시작·종료도 본다. 사람과 AI 모두 같은 생성기에서 반경 8m의 기존 등화를 먼저 확인한다. 초가·창고의 처마, 우물·나루·산문의 고정 횃불, 독립 거점의 석등 순으로 장소에 맞는 후보를 검토한다. 지지면, 통로와 예약지를 확인하고 부족한 곳만 밝힌다. `environmentResults`의 `light-장소ID`로 생활 소품과 별도로 재시도·삭제를 관리한다. 명시적 공백은 `empty`다. 완료 후 수동 삭제는 유지하고 예전 지도는 `check-light` 목록을 실제 전술 시점과 대조한다. 등화 수와 실시간 광원 수는 다르다. 신설 계열은 `fixtureAssets`와 생성 후보, 실제 출고 수를 함께 확인한다.

저작물은 배치 ID, 경계는 같은 경로 판본의 span ID로 전투 차분을 받는다. 신규 계열은 자동 선택 조건과 `hpx-scenery.mjs`의 재질·반응, 파손 전후의 이동·지지·예상/실제 탄도와 보호 사유를 결정한다. 의식·주막·호송·진행 부재와 교량 상판은 보존한다. 경로를 재저작하면 정식 패킷 판본을 다시 만들고 구판 span 손상을 옮기지 않는다. 출고 감사에서 미연결 계열과 각 장의 반응·파손 수를 확인한다.

울타리 종류는 `brush`·`fieldstone`·`stockade`다. 새 자산을 추가하면 자산명 없이 선택되는 양성 사례와 길·보호지·기존 밀도 때문에 생략하는 사례를 검사한다. 기존 장은 사건·호송·주막·공유 지리와 수동 편집을 먼저 확인하고 필요한 곳만 편집한다. 생성기만 바꾼 상태와 실제 출시 지도에 기록한 상태를 구별한다. 정식 빌드 이후 `node topview/tools/audit-environment.mjs 기준커밋`으로 HMAP·출고 패킷·판본과 사용처를 대조한다. 비교 기준은 동일 지형과 사건 원천을 가진 작업 직전 커밋이다. 새 종류의 집계 기준과 대표 화면도 함께 갱신한다.

