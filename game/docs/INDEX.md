# 혼로 개발 정본

정식 게임은 [혼로](https://sys8994.github.io/honro/)다. 일반·디버그는 같은 Full 3D 캠페인과 기능을 사용하고 저장을 분리한다. 아래에서 변경할 설계의 담당 문서를 찾고, 결정 사항을 그곳에서 갱신한다. 실행계획과 검수 보고서는 그 결정의 출처와 결과를 연결하는 자료다. 레포 운영 기준은 [AGENTS](../../AGENTS.md)와 [배포·정리 SOP](RELEASE_OPERATION_GUARD.md)를 따른다.

2026-12-06 검수 책임 개정: [AI 기술 검수와 사용자 플레이 검수](../../AGENTS.md#기술-검수와-사용자-플레이-검수-2026-12-06-개정)를 우선한다. 아래 과거의 영상·실기·미술 잔여 항목은 사용자 플레이 수락이며 객관 기능 결함과 구별한다.

## 현행 정본

| 분야 | 결정별 정본 | 구현 대조 지점 |
| --- | --- | --- |
| 전투와 기예 | [기예](topview/WORLD_3D_SKILL_REDESIGN.ko.md)에 64종 판정·발동·경지, 20종 패시브·32종 장비 효과 및 실제 시연을 명시한다. [3D 탄도와 충돌](topview/WORLD_3D_TRANSITION.ko.md#3-실제-3d-탄도와-충돌-계약-m2에서-구현)은 Type A/B와 Case 1~4를 정의한다. | `shared/engine/src/`, `topview/src/world3d-{combat,projectiles,skill-geometry}.mjs`, [기예 작업 기록](topview/WORLD_3D_SKILL_WORKLOG.ko.md) |
| 형기혼·공격 충격량 | [피해와 존재성](DAMAGE_EXISTENCE_SYSTEM.md), [형기혼 프로필](EXISTENCE_PROFILES.md)은 피해와 의미의 기준. 충격량·방어 차등·혼행·부적은 [HPX §14](topview/WORLD_3D_HPX_PLAN.ko.md) 및 [물성표 §9~11](topview/WORLD_3D_HPX_PARAMETERS_V1.ko.md)의 최신 해당 항목. | `shared/engine/src/existence.ts` 및 `topview/src/hpx-*.mjs`, [HPX 실측](topview/WORLD_3D_HPX_REPORT.ko.md) |
| 성장·장비·보상 | [동행 성장](LEVELUP_COMPANION_GROWTH.md), [행동/목표 기여 XP](CONTRIBUTION_XP.md)와 [목표 귀속](OBJECTIVE_CONTRIBUTION_XP.md), [SP](SP_BALANCE_CONTRACT.md), [장비 원천·진행](equipment/README.md), [캠페인 보상](equipment/CAMPAIGN_REWARDS_ITEM_AUDIT.md). UI는 아래 UI 규격을 따른다. | `game/config/`의 밸런스와 장비, `shared/runtime/`의 성장·프로필·장비, [UI-3C 기록](topview/WORLD_3D_UI3C_REPORT.ko.md) |
| 세계관·인물·결말 | [서사 정본](STORY_CANON.md)에 세계 규칙·인물·1–6막 인과·최종 결말·정보 공개 상한을 직접 서술한다. [원고/원천 경계](story/README.md), [보이스·반응](story/HONRO_NARRATIVE_VOICE_GUIDE_v2.0.md), [스토리 연결](STORY_WRITING.md). | shared/data의 승인 원고, shared/runtime의 장별 소유자·story·act-endings, shared/campaign-stills |
| 지도·장별 이벤트 | [맵 설계](topview/WORLD_3D_MAP_DESIGN.ko.md)의 설계 카드·전술 지리·역할, [1막 CTE 장별 설계](topview/WORLD_3D_CTE2_3_MAP_PLAN.ko.md)의 실제 장별 보존 의도, [교전 배치](ENCOUNTER_PLACEMENT.md)와 [수락](ENCOUNTER_ACCEPTANCE.md), [전투·스토리 규칙](COMBAT_STORY_RULES.md). 1막의 공식 지도와 과거 출고 상태는 [CTE 정식 반영](topview/WORLD_3D_ACT1_CTE_RELEASE.ko.md), 접근·정비·재개는 [MAP-REST](topview/WORLD_3D_MAP_REST_PLAN.ko.md)의 공통 규칙. | `topview/editable/cte/act1-*/{final.hmap.json,campaign.json}`, `topview/src/cte/`, `topview/src/campaign-field.mjs` |
| 컷씬·오프닝·주막 | [컷씬 SOP](topview/WORLD_3D_CUTSCENE_SOP.ko.md)와 [01~05](topview/map-design/ACT1_01_05_CUTSCENE_DETAIL.ko.md)·[06~10](topview/map-design/ACT1_06_10_CUTSCENE_DETAIL.ko.md) 카드의 통합 연출·사건 계약, [타이틀 DSS](topview/WORLD_3D_DYNAMIC_STILL_SCENE_PLAN.ko.md)의 T1 경관·독립 CTE·진입/전환, [01 주막·출정](topview/WORLD_3D_ACT1_TAVERN_DEPARTURE_V4_PLAN.ko.md)의 비동기 주막·앉기·기립·산길 사건·환경음·카메라. | `topview/src/ui2-rest*.mjs`, `topview/src/dss-*.mjs`, `topview/editable/cte/act1-01/campaign.json`, [V4 편집 인계](topview/WORLD_3D_ACT1_TAVERN_DEPARTURE_V4_REPORT.ko.md) |
| 미술·환경·VFX | 방향과 승인 사례는 [취향서](taste/HONRO_TASTE_BIBLE.md), [취향 기록](taste/TASTE_LEDGER.md), [미술 검수](taste/AI_TASTE_REVIEW.md). 현행 작업은 [Full 3D 제작 SOP](topview/WORLD_3D_PRODUCTION_SOP.ko.md), [환경 미술](topview/WORLD_3D_ART_PLAN.ko.md), [하늘·산세](topview/WORLD_3D_SKYLINE_PLAN.ko.md), [VFX](topview/WORLD_3D_VFX_PLAN.ko.md)와 [동적 VFX](topview/WORLD_3D_DYNAMIC_VFX_PLAN.ko.md). 1막 조형과 아트 사전은 [1막 아트 바이블](topview/ART_BIBLE_ACT1.md)과 [3D 에셋 목록](topview/ACT1_3D_ASSET_CATALOG.ko.md). | `topview/assets/{source,world3d}`, `topview/src/world3d-{environment,sky,vfx-*}.mjs`, [미술 상태](topview/WORLD_3D_ART_STATUS.ko.md) |
| 캐릭터·모션 | [캐릭터 SOP](topview/WORLD_3D_CHARACTER_SOP.ko.md) §15~18의 리깅·HPX motionState·자세 합성·소켓·원천과 효율, [자산 출처/라이선스](topview/WORLD_3D_CHARACTER_SOURCES.ko.md). 실제 설오 궁술은 [발사 원점 보고서](topview/WORLD_3D_SEOLO_MOTION_V3_REPORT.ko.md)와 [CHAR‑HPX 결과](topview/WORLD_3D_CHARACTER_HPX_REPORT.ko.md). | `topview/assets/characters3d/manifest.json`, `topview/characters/`, `art/characters3d/` |
| 몬스터 전투·체급·제작 | [전투·체급·후속 보스 정본](MONSTER_REDESIGN_PLAN_v1.md)의 역할/대응/상태·유한 생성/보상·저장, §16의 개체별 마지막 결정과 §17의 Full 3D 차이를 구별한다. [제작 정본](MONSTER_ART_PIPELINE.md)은 종·소환수 식별, 발동/취소 모션·GLB/벡터 원천·노드 진단을 소유한다. | `enemyEffects.ts`, `monsterPatterns.ts`, `topview/src/world3d-actors.mjs`, [모델 원천](../../experiments/act1-monsters/INVENTORY.ko.md), `tools/monster-forge/` |
| 음악·환경음·효과음 | 재생곡·순서·루프는 [BGM 목록](../../assets/bgm/README.md). 믹스·오디오 정책은 [음향 설계](topview/WORLD_3D_SOUND_DESIGN_NOTES.ko.md)의 적용 범위, [음량 및 모바일 재생 기록](AUDIO_RELEASE_REVIEW.md), 01 사건별 발음 위치는 V4. | `shared/runtime/`의 BGM·SFX, `game/config/`의 오디오 구성, `topview/src/ui2-rest-audio.mjs` |
| UI·조작 | 이동/조준/충전·FPS/터치·고도각은 [AIM-3D](topview/WORLD_3D_HYBRID_AIM_EXPERIMENT.ko.md). [UI 총괄](topview/WORLD_3D_UI3_PLAN.ko.md), [UI-3B](topview/WORLD_3D_UI3B_DESIGN_PLAN.ko.md), [타이포그래피](topview/WORLD_3D_UI_TYPOGRAPHY_PLAN.ko.md). 정비 3D 렌더·이미지 패널·A/B 대사·비기 메뉴·PC 크기는 UI-3B가 소유한다. [HPX §13](topview/WORLD_3D_HPX_PLAN.ko.md)의 승인 규격은 이동 중 Space 점프, 조준 중 Space 충전·발사, Ctrl 점프 제거다. 현재 코드의 차이는 아래에 기록한다. HUD 개편은 UI-4 범위다. | `topview/src/{ui-shell,ui2-rest,install}.mjs`, `shared/runtime/`, `topview/*.css` |
| 물리·지형·지도 편집 | [HPX](topview/WORLD_3D_HPX_PLAN.ko.md) §12~14와 [물성표](topview/WORLD_3D_HPX_PARAMETERS_V1.ko.md), [CTE](topview/WORLD_3D_CTE_PLAN.ko.md), [에디터·수계 저작](topview/WORLD_3D_CTE19_PLAN.ko.md), [CTE-Q](topview/WORLD_3D_CTE_Q_PLAN.ko.md), [저작 SOP](topview/WORLD_3D_MAP_DRAFT_SOP.ko.md)와 [생성기](topview/WORLD_3D_MAP_DRAFT_PLAN.ko.md). CTE는 단일 절대 고도와 편집·컴파일을, CTE-Q는 실제 표면·접촉 검수를 소유한다. 에디터의 1막 목록에서 정식 HMAP 01~10을 직접 연다. | `topview/src/cte/`, `topview/src/hpx-*.mjs`, `topview/editor/`, `topview/tools/build-cte-campaign.mjs` |
| AI·카메라·성능·저장 | [GT 그룹 턴제](COMBAT_STORY_RULES.md#gt--그룹-턴제-2026-12-07)·[CAM-DIR](CAMERA_BOUNDS.md#cam-dir--사건-중심-카메라-2026-12-07)는 2026-12-07 승인 규격과 구현을 [결과 보고서](topview/WORLD_3D_GROUP_TURN_CAM_DIR_REPORT.ko.md)에 연결한다. [역탄도 AI](topview/WORLD_3D_AI1_INVERSE_BALLISTICS.ko.md), [30Hz 탄도와 비용](topview/WORLD_3D_TRAJ1_RESULTS.ko.md), [Full 3D 카메라·경계·가림](CAMERA_BOUNDS.md)와 [조준·입력](topview/WORLD_3D_HYBRID_AIM_EXPERIMENT.ko.md), [식생과 렌더링](topview/WORLD_3D_PERF_VEG_PLAN.ko.md). 저장은 [캠페인 연속성](CAMPAIGN_CONTINUITY.md)이 소유하며 앱 schema 1~5를 schema 5로 이행한다. CTE 판본 전환과 코어 Profile version 2를 구별한다. [실행 구조](../../ARCHITECTURE.md) · [HMAP 저장 규격](../../MAP_SCHEMA.md). | `topview/src/world3d-*.mjs`, `shared/runtime/profile-store.js`, `topview/tests/cte-release.test.mjs` |
| 개발·검수·발행 | [AGENTS](../../AGENTS.md), [배포·정리 SOP](RELEASE_OPERATION_GUARD.md), [버그 맥락](BUGFIX_CONTEXT.md)을 따른다. 고유 원천·마이그레이션·회귀 입력·공개 지연 로딩 자산을 추적한다. | `topview/build.mjs`, `_config.yml`, `.github/workflows/topview-public.yml`, `web/manifest.json` |

**2026-12-07.** [MAP-ECO 결과](topview/WORLD_3D_MAP_ECO_REPORT.ko.md)에 1막 열 장의 지리적 배치, 군집, 전후 수량과 기술 검수를 기록했다. [HPX-LANDING](topview/WORLD_3D_HPX_LANDING_PLAN.ko.md)의 신규 정적 지지면 마찰은 HPX §5에 적용했고 [02 전후 실측과 검수](topview/WORLD_3D_HPX_REPORT.ko.md#hpx-landing--2026-12-07)를 기록했다.

## 유효한 후속 기획

- **MAP-REST ALL (2026-12-07)** — [전 장 휴식터 공통화 및 01·02 서사 개편](topview/WORLD_3D_MAP_REST_ALL_STAGES_PLAN.ko.md). [구현·검수 기록](topview/WORLD_3D_MAP_REST_ALL_STAGES_REPORT.ko.md). 일반·간이 두 유형, 정상 직결 폐지, 02·10 실제 CTE 신규 휴식터, 01 주모·나무꾼·목표·outro와 02 첫 발견/출정. 기존 저장·원정 팀/자원·보상 보호. [MAP-REST 정본](topview/WORLD_3D_MAP_REST_PLAN.ko.md) 및 장/맵 SOP 개정.

- **HLS** — [시간대·날씨·대기·조명 통합 개선](topview/WORLD_3D_HLS_PLAN.ko.md)과 [구현·검수 결과](topview/WORLD_3D_HLS_REPORT.ko.md). [환경 미술 HLS](topview/WORLD_3D_ART_PLAN.ko.md#hls--시간대날씨대기조명-2026-12-07)·[하늘](topview/WORLD_3D_SKYLINE_PLAN.ko.md)·[서사 시계](TIME_OF_DAY_PLAN.md)·[주막 V4](topview/WORLD_3D_ACT1_TAVERN_DEPARTURE_V4_PLAN.ko.md)의 연계 조항 적용. 주막 18:00과 V4를 계승하며 01~03은 20분 늦춘다. 맑음·구름·안개를 정식 1막에 적용하고 비·혼의 잔향은 기존 지도 미리보기에서 제공한다. 미래 전투 효과는 별도 승인 범위다.

- **CAM-DIR Q2 (2026-12-07 구현)** — 동적 교전 구도, 선행 결과 프레이밍, 장거리 CUT 방향 단서, 다중 HPX 결과, 1막 독립 행동 분류, 저장·AI 안정화. [승인 실행계획 §9](topview/WORLD_3D_GROUP_TURN_CAM_DIR_PLAN.ko.md#9-cam-dir-q2) · [Q2 구현 결과](topview/WORLD_3D_GROUP_TURN_CAM_DIR_REPORT.ko.md#cam-dir-q2) · [카메라](CAMERA_BOUNDS.md#cam-dir--사건-중심-카메라-2026-12-07) · [전투](COMBAT_STORY_RULES.md#gt--그룹-턴제-2026-12-07) · [저장](CAMPAIGN_CONTINUITY.md).

- 2막 Full 3D의 [CAVE-1](topview/WORLD_3D_ACT2_INFRA_PLAN.ko.md), [ART-A2](topview/WORLD_3D_ACT2_ASSET_PLAN.ko.md), [공간·기믹·컷씬 설계](topview/map-design/ACT2_CUTSCENE_DETAIL.ko.md)는 캠페인에 들어간 1막의 범위와 구별한다. 동굴 천장·Cutaway, 심연·복층 보행, 장간 연결, 수문·묵종의 의도를 보존한다. 구형 HTE 저작 가정은 구현 착수 시 CTE와 대조한다.
- 2·3막의 [스토리 개정 원문](story/HONRO_ACT2_ACT3_REVISION_AGENT_SPEC_v1.0.md), [V4 원고와 검토](story/v4-planning/README.md), [3막 원정 구조](ACT3_SPLIT_CAMPAIGN.md), 4막 [지형·교전·보상](act4/README.md), 5막 [전투 개정](ACT5_COMBAT_REDESIGN.md)·[동선/교전](act5/ENCOUNTER_ROUTE_DESIGN_CH06_10.md), 6막 [원정·장면](planning/act6-finale-20261125/HONRO-ACT6-JOURNEY-MAP.ko.md)·[현장 기획](act6/ACT6_GAMEPLAY_REVISION_20261125.md)·[지형 미술](planning/act6-finale-20261125/HONRO-ACT6-TERRAIN-ART-v2.ko.md)은 후속 막의 원천이다. 검증된 구판 구현도 여기에 포함된다. [40장 정량 기준](planning/new-version-20261106/README.md)은 새 각색의 참조로 사용하고 현행 3D 장에 옛 픽셀 값이나 조작을 일괄 적용하지 않는다.
- [인물 확대 제작 순서](topview/WORLD_3D_CHARACTER_ROLLOUT_PLAN.ko.md)의 6막 역할·등급·목록은 HPX-native 제작의 근거다. 설오 파일럿의 완료는 다른 인물의 모델·전신 모션 완료로 간주하지 않는다. [조형 및 모션 레퍼런스](../../.agents/skills/honro-character-refinement/SKILL.md)를 유지한다.
- [UI-4](topview/WORLD_3D_UI3_PLAN.ko.md#4-ui-4--전투-hud-보류) HUD와 [EQ-1](equipment/EQUIPMENT_TRACE_PLAN.ko.md)은 별도 위임 범위다. [장별 사운드스케이프](topview/WORLD_3D_SOUND_DESIGN_NOTES.ko.md)는 01 외의 장별 저작을 포함한 방향이며 전 캠페인 적용 완료를 뜻하지 않는다. 전용 오프닝·엔딩 본편 이미지와 인게임 컷씬 전체 고도화 역시 별도 후속 범위다.
- [PERF-VEG §8~9](topview/WORLD_3D_PERF_VEG_PLAN.ko.md)에서 Step 1/2 기반을 계승한다. 전체 캐릭터 성능 파일럿·원경과 저작 확대의 수락은 다음 해당 작업에서 검증한다. [MAP-DRAFT 상태](topview/WORLD_3D_MAP_DRAFT_STATUS.ko.md)는 생성기의 기술 결과와 실제 장의 채택을 구별한다.

## 설계 이행과 검증에 남은 차이

2026-12-06의 통합 후보는 원 요청37개와 후속2개를 [39개 검수 기록](topview/WORLD_3D_INTEGRATED_FIX_20261206_REPORT.ko.md)에서 추적한다. 구현·격리 시험·소프트웨어 화면·실기·공개판을 구별하며, 아직 전체 완료 또는 Pages 반영을 뜻하지 않는다.

| 이전 결정 → 후속 결정 | 현행 적용 또는 열린 항목 |
| --- | --- |
| 횡스크롤 60장 → 2D 탑뷰 1막 → 11월 30일 Full 3D | 실제 전장은 XYZ다. 스토리, 배우·목표 ID, 기여·보상과 장별 설계 의도는 각 정본에 남는다. [이행과 기술 경계](topview/WORLD_3D_TRANSITION.ko.md) |
| Tiled/HTE 층+Minor → CTE 연속 절대 고도 → CTE-Q/R2 | 지형과 전술 좌표는 캠페인 CTE 원천이 결정한다. HTE 문서의 실제 샘플 규격과 2D·구형 MAP-3 출고 규격은 당시 기록이다. 조형 의도와 마이그레이션 참조는 유지한다. |
| 60Hz/구 발사점 → 30Hz/HPX-R/R2 → CHAR-HPX/HPX-M | 설오 실제 소켓을 예측과 실탄에 함께 쓰고 v1.3을 적용한다. 강한 혼행의 약 2m는 수동 마찰 최대 기준으로, 구현 보고서의 경지 8 실제 결과는 혼형 1.606m·형형 0.250m였다. 별도 재조정 시 설계 목표와 측정 조건을 함께 읽는다. |
| DSS-T2 → T1 경관+T2 준비/전환 → ENTRY → 주막 V4 | V2의 42m 및 주막 허공터, V3의 거리/시간은 01 현행 규격에서 대체됐다. 주막·산길·전투는 같은 정식 지도와 저장 세션을 이어 쓴다. V4 보고서 기준 정상속도 실기 가로/세로 영상, 음향 청취, 별도 디버그 출정 및 로딩 실패 복구 검수가 남아 있다. |
| HPX-R2의 이동/조준 Space 분리 | 통합 후보는 MOVE Space 점프와 AIM Space 충전·발사, press 소유권·취소를 연결하고 Ctrl 점프를 제거했다. 실제 PC/세로/가로 입력은 소프트웨어 브라우저에서 확인했으며, 최종 native·일반 여정·실기·공개판의 남은 범위는39개 검수 기록을 따른다. |
| 경신의 점프 비용 감소 → HPX 일반 점프 | [기예 정본](topview/WORLD_3D_SKILL_REDESIGN.ko.md#경신-점프-비용의-구현-불일치): 승인된 SP03 비용 감소 의도는 보존한다. 현재 HPX는 미장비 경지3/미습득 모두26.25를 소비하며 높이·이동력 성장과 비용 적용이 다르다. 기능 변경 없이 설계와 실제 값을 함께 기록했다. |
| 기존 SP 계수/모형 → 현행 3D 소비 | [SP 정본](SP_BALANCE_CONTRACT.md#재현과-구현-불일치)의 동일 기준/후보 입력에서 MP01 Lv5/r2 모형 상한, AP05 피해 `[143,151]` 대 `[144,152]`, S09 속도 단언의 차이가 남는다. 승인 설계·실제 계산을 함께 보존하며 이번 정리에서 재밸런싱하지 않는다. |
| 기예의 Major 층 장비 대체 → 후속 HPX 일반 점프 | [기예 §6.2](topview/WORLD_3D_SKILL_REDESIGN.ko.md#62-실제-구현과-남은-차이): 현재 CTE는 MajorRoute를 건너뛰며 HPX 점프 옵션은 작동한다. 유효 Major 설계·일반 점프 보존·현행 설명/계산의 조정이 남아 있으며 효과를 임의로 바꾸지 않았다. |
| 일반+디버그 구판 공개 경로 → 12월 3일 단일 정식 URL | `index.html`이 공개 진입점이다. CTE 편집기와 저작용 테스트는 로컬 진입점이다. 구판 Workshop·시연·RC 게임 빌드는 퇴역했다. 현재 CTE F5·HPX/3D, 공통 콘텐츠·저장 이행·성공 발행 자산과 고유 제작 원천은 유지한다. |
| 07장 가구별 교전의 주민 격리 → CTE | MAP-ECO에서 `activationAllies`가 CTE의 구조 대상 주민도 교전 활성화에서 제외하도록 고쳤다. 동행이 접근하면 적이 활성화되는 기존 회귀 검사가 통과했다. [MAP-ECO 기술 검수](topview/WORLD_3D_MAP_ECO_REPORT.ko.md#기술-검수) |

옛 보고서의 완료·보류·착수 표현은 해당 SHA 또는 사용자 결정 당시의 기록이다. 원문에 남은 별도 설계 조항을 발견하면 근거를 확인해 위 담당 정본에 반영한다. 구현과 승인 설계가 다를 때는 설계 의도와 관측된 동작을 함께 기록하고, 합의된 수정 범위에서 해결한다.
