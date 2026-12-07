# PLAY-FEEDBACK 2026-12-07 — AI-GT / HPX / CAM-DIR · MOTION · MAP-REST 후속 수정 실행계획

- 상태: 사용자 승인, 구현 착수 전. 기준 조사 master `bad11cfd`, 최신 기획 기준 `d92f853`. 각 세션 착수 시 최신 origin/master와 실제 공개 실행 경로를 다시 확인한다.
- 공통: [AGENTS](../../../AGENTS.md), [정본 인덱스](../INDEX.md), [발행 SOP](../RELEASE_OPERATION_GUARD.md). 여기서는 9건의 재현/수정/수락과 세 작업 세션의 경계를 정의한다. 지속 규격은 해당 분야 정본을 따른다. 기존 보고서의 완료 주장은 당시 증거이며 현재 재현의 대체가 아니다.
- 작업 세션 A: **AI-GT → HPX 유닛 접촉 → CAM-DIR** 순차 진행. 세션 B: **MOTION** 독립 진행. 세션 C: **MAP-REST** 독립 진행. P0는 A1 및 B1. 3세션은 서로 독립 worktree로 동시 착수 가능하며 각자 최신 master 병합 및 발행까지 책임진다.

## 0. 승인 요구 및 담당

| ID | 사용자 제보와 변경 | 담당 |
|---|---|---|
| PF-01 | 저장 전투 없으면 휴식터 출발 모달 없이 즉시 출발 | C |
| PF-02 | 몬스터 사망 방향 실제 다양화 | B |
| PF-03 | 01 전용 보행 연출을 02 및 미승인 장에 실행하지 않음, SOP 수정 | C |
| PF-04 | 자동 행동 중 카메라 수동 제어는 실제 조작 동안만, 해제 후 0.5~1초 복귀 | A3 |
| PF-05 | P0 몬스터 장애물 교착·AI 품질·무한 턴 심층 분석/수정 | A1 |
| PF-06 | 일반 동맹 NPC 그룹 동시 행동, 주요 NPC solo | A1 |
| PF-07 | 자동 카메라 약 20~30% 가속, 개별/그룹 시작은 카메라 준비 후 | A3 |
| PF-08 | **일반 이동 시 유닛 간 물리 충돌 없음, 밀기 없음, 통과 가능** | A2 |
| PF-09 | P0 보행/조준 등 모션 순간 튐, 시간 연속성 — 재발·미해결 | [MOTION-R](WORLD_3D_MOTION_RUNTIME_REDESIGN_PLAN.ko.md) |

수치는 특별히 승인된 범위 외 초기 튜닝 제안이다. 기존 공격·HPX 물성·피해·형기혼·턴/보상/서사/저장/실제 지도는 변경 범위 밖에서 보존한다. PF-08은 앞선 '일반 보행 차단' 제안을 폐기한다.

## 1. 세션 A — AI-GT → HPX → CAM-DIR

정본: [전투·스토리 규칙](../COMBAT_STORY_RULES.md), [GT/CAM-DIR 기존 실행계획/Q2](WORLD_3D_GROUP_TURN_CAM_DIR_PLAN.ko.md), [HPX](WORLD_3D_HPX_PLAN.ko.md), [카메라](../CAMERA_BOUNDS.md). 기존 [역탄도 AI](WORLD_3D_AI1_INVERSE_BALLISTICS.ko.md)·[저장](../CAMPAIGN_CONTINUITY.md)은 실제 변경 부분만 참조.

### A1. AI-GT P0 (PF-05, PF-06)

먼저 실제 정식 CTE 01의 나무/경사/좁은 길과 동일 HPX/AI 실행 경로에서 정체를 재현한다. 기존 테스트 입력 재사용, 필요 시 작은 fixture. 단순 legacy 2D enemyAI.ts 개선을 실제 Full 3D 수정으로 보고하지 않는다.

조사 단서(기준 SHA에서 확인, 직접 재현 원인으로 확정한 것은 아님):
- topview/src/engine.mjs travelToward: 경로 정체 .5s 및 HPX blocked .45s로 중단하지만 목표·차단점 기억과 재계획의 유효성, 실제 지지면/waypoint/HPX 명령 성패·점프 실패, tvPath/aiMove/moveTarget의 소유권을 확인.
- observeEnemyDecision/observeEnemyDecisionWall: b.side===1 및 enemyDeciding 제한, planning working/waiting이면 5초 무진행 감시 조기 반환, working을 실제 진척으로 간주. actor별 계산 기회·실제 iterator 진척·재시작 횟수·settle/flight/대기 상태를 구분.
- shared/engine/src/engine.ts enemyTurnStep: actorSettleBusy/settleBusy, actionMotionPending, waitingEnemyMoves/lurePlanning, individual completion delivery, group/turn transition. ready가 아닌 action과 마지막 그룹 뒤 잔류 motion·projectile·cast·volley·공유 queue/이벤트를 포함해 모든 무한 대기 경로 조사.
- worldEnemyAction/beginWorldEnemyMoveSteps: 목표 방향 단일 목표점 및 작은 편측 offset/국소 후보, 부분 경로·재시도 예산. 실제 walkRouteSteps/CTE support/solid prop hull과 HPX 이동 스윕의 정합성을 확인. 정상 AI의 의도/대상/시전 commit 및 실제 공격 예측 보존.

**턴 생존성 계약**
- 기존 scheduler에 독립적이고 상한 있는 actor/group/team deadline 및 진행 감시를 추가/통합한다. queue 구성·계획 예산 대기/재개·이동·공중·피격 정착·flight/연사·review·그룹 완료/사건 전달·다음 팀 전환을 모두 포괄한다. 상태 전환/계획 재시작/작은 흔들림으로 상한을 초기화하지 않는다. 단순 timeout 연장이나 stall flag 삭제 금지.
- 초기 튜닝: 물리 차단 .5s 전후, 유효 진행 없음 3s 전후(현행 5s guard와 중복 제거), 일반 actor 10s·일반 group 15s의 실행 상한을 출발점으로 계측하고 정상 특수/장시간 투사체/보스는 명시적 유한 예산을 둔다. team 상한은 실제 group/solo 수와 queue/정착/사건의 유한 예산 합으로 산정한다. 일반 적 턴 전체에 고정 15s를 적용하거나 정상 공격 중 무조건 제거하지 않는다.
- 공유 4ms 계획 예산의 정상 대기·느린 기기·정상 유효 운동과 실제 hang을 구분한다. actor별 부여된 계산량과 실제 진척을 우선하며 전경 활성 시간의 독립 최후 감시로 무한 대기를 방지한다. 탭 hidden, 명시 pause, 필수 대사에는 활성 감시 시간 정지/재개. 합법적인 저장/재개에서 미완 예산을 무제한 재부여하지 않는다. JS main thread 자체를 영구 점유하는 동기 루프는 bounded chunk로 제거(타이머만으로 해결 불가).
- 정체 시 이동 취소/제어 해제 → 제한된 재탐색 → 다른 공격/대상 또는 경계/행동 종료. 최종 guard는 해당 행동 소유 자원 및 미완료 flags를 정리하고 실제 안전한 물리/공격 종결 경로를 거쳐 다음 그룹/턴으로 진행. 정상 비행 중인 다른 배우의 탄/피해·장비/기력/이동력·XP·목표·완료 이벤트·반응권을 삭제/복제하지 않는다. 실제 승패·필수 사건 보존. 이유/actor/group/phase/HPX 위치·command·잔여 예산을 작은 진단 receipt로 남긴다. 불능 종료/강제 종료는 각각 1회, stale callback 취소. 자동 승리·텔레포트·피해 누락으로 교착을 은폐하지 않는다.

**AI 알고리즘**
- 전술 판단(목표/사거리/사선/공격 가능 위치), navigation(도달 가능한 후보/경로), HPX 실행(실제 결과)의 책임을 분리한다. 현행 CTE route 탐색기를 조사하고 가능한 최소 개선부터 사용. 장애물을 우회하는 다방향/다중 목표 후보, 실제 footprint·경사·절벽·다리·지지면·고도·수역과 이동력, 국소 부분 경로의 진척을 고려. 단순 목표 직선 재시도 금지. 근접은 도달 가능한 공격 접점, 원거리는 유효 사거리·사선/역탄도 후보. 도달 불가 목표는 대체 타깃/현재 가능한 공격/경계로 유한 종료. 차단된 구간을 기억하고 의미 있는 다른 경로를 선택. 필요 시 기존 grid/support graph의 bounded A* 개선; 별도 대규모 NavMesh/AI 엔진 금지. AI가 전술상 정지하는 정상 경우와 실패를 구분. 01뿐 아니라 후속 CTE 대표 경사/교량/좁은 구간을 보존.
- PF-06: groupTurn.ts, engine.ts 및 실제 shared/runtime/allies.js의 allyQueue 소비자·이벤트/저장과 공격 귀속을 조사. 일반 동맹을 적군과 같은 진영 독립 그룹 스케줄/계획·행동 문맥으로 실행, 기존 후보 자격·진영/목표·특수 NPC 대사·원정·보호 대상·반응권을 유지. 주요 NPC는 명시 actionPolicy solo(실제 주요 NPC 데이터 분류, 이름/elite 추측 금지), 일반 그룹 1~3개 원칙, 그룹 내부 동시, 그룹 간 순차. 직접 조작 파티·별도 소환/용병의 기존 규칙은 유지. 기존 구/신 저장과 allyQueue/migration을 실제 왕복, 비용/피해/종료/사건이 배우마다 1회. 적 AI를 그대로 호출해서 아군을 공격하거나 공용 b.active/flight/volley 상태를 덮지 않는다.

**A1 수락:** 실제 나무 우회 또는 유효 공격/유한 종료, 차단/도달 불가·반복 계획 무효화·공유 budget starvation·jump/settle 영구 flag·미종료 flight/review 및 마지막 그룹 대기 fault injection의 bounded 완료; 정상 장시간 공격/느린 기기/일시정지에서 부당 취소 없음. 동시 적/동맹 2~3 및 밀집 대표 입력, 주요 NPC solo, 다음 그룹/플레이어 턴·저장 재개·개인/팀 완료 1회. 해당 입력에서 실제 원인/수정 전후를 보고.

### A2. HPX 일반 이동 비충돌 (PF-08; A1 뒤)

현행 hpx-world.mjs pairContact/separatePair/advanceContacts, hpx-body.mjs supportedMotion/contactImpulse, hpx-parameters.mjs motor 8/traction 6의 경로가 반복 보행 충격량을 전달할 수 있음. 질량/가속 계수를 임의로 바꾸는 해법 폐기. **일반 자발 이동은 진영과 관계없이 유닛을 통과한다. 정지한 유닛을 밀거나 막히지 않고, 상호 교차·일시 겹침 허용.** 일반 보행/달리기 및 능동 이동(일반 점프/비행의 자발 이동 포함)으로 해석한다. 이는 별도 밀기 전술을 만들지 않는 정책이다. 고정 장식물/나무/바위/벽/지형/교량·천장/물/경사 접촉은 유지한다. 전투 목표/장치가 실제 지형 역할을 가진 경우 기존 고정 obstacle 계약을 유지하고 일반 유닛과 구분한다.

일반 이동 때문에 pair sweep, 충격량/충돌 피해, overlap 분리로 상대가 밀림, route cost/reservation 차단, 이동력 추가 소모가 발생하지 않도록 실제 solver·locomotion·AI nav의 필터를 같은 의미로 정합. 정지/이동 종료 직후 겹침을 강제 분리하여 밀어내는 우회 구현 금지. AI의 전술적 간격은 soft 선호만 가능. 외력(포격·폭발·넉백·강제 낙하·견인 등) 및 명시 공격 돌진/도약의 승인된 실제 충돌·피해/충격량은 보존한다. 외력 충돌이 일반 이동과 겹친 경우 운동 원인/실제 상대 접촉을 판별하고 일반 모터가 반복 충격량을 공급하지 않게 한다. 자발 이동 통과로 형성된 overlap에서 외력이 시작될 때 가짜 관통 보정 에너지·텔레포트 금지. attack hull/projectile hit/근접 타격·AI 타깃/형기혼/시체 정책은 이동 mask와 구별. HPX motionState/receipt·저장 계약 유지. 사망 orientation/hull의 수정 소유권은 B에 둔다.

**A2 수락:** 플레이어→정지 몬스터, 몬스터→아군, 서로 교차 이동, 동맹끼리, 일반 점프/비행 통과, 겹쳐 정지/재개에서 상대 위치/HP/충격량에 일반 이동의 영향 없음(자체 실제 운동은 제외). 지형과 나무·다리 충돌 유지, 외력/공격 돌진·투사체 hit/2차 강제 충돌·사망체 잔존 회귀. 실제 AI 경로가 유닛에 막히지 않고 A1 교착 방지 유지. 성능·이동력과 저장 호환을 확인한다.

### A3. CAM-DIR (PF-04, PF-07; A1/A2 뒤)

현재 shared/runtime/attack-camera.js endGesture는 gesture만 false로 하고 manual 유지; update는 행동 경계에서만 resume. field-camera.mjs는 manual/blocksFocus이면 followEncounter/actor tracking을 차단. 같은 그룹에서 자동 복귀하지 못하는 직접적인 설계 불일치. encounter-camera.mjs의 HOLD/allowCut/coverage/occlusion/현재 pose/그룹 상태도 조사하여 입력 없는 고정 현상의 다른 원인을 구분한다.

- 자동 행동 턴(적·동맹·기존 소환 자동 포함)에서 실제 pan/pinch/drag/wheel/minimap 제스처가 유지되는 동안에만 직접 제어 우선. 해제/마지막 실제 조작 후 .75s 초기값(승인 .5~1s) 지나면 현재 표시 pose에서 자동 연출로 복귀. 재조작하면 grace 갱신, pointerup/cancel/lostpointercapture/blur/멀티터치/모달·탭 전환 처리. UI 탭/카메라 이동 없는 우발 접촉을 영구 manual로 처리하지 않음. 직접 조작 플레이어 턴 기존 자유 조작, A/B·휘겸·AIM·후퇴·필수 대사/컷씬/증원 우선권 보존. stale owner/tween/복귀 snapshot 폐기.
- PAN .36→.29s, REFRAME .58→.46s, CUT .19→.15s(속도 ×1.25 초기값; CUT은 방향 단서 인지 유지). 기타 자동 이동 계수도 실제 효과를 보고 20~30% 속도 증가. 기존 HOLD/가림/방향 단서/최소 전환 유지, 안전 영역에 이미 있으면 즉시 ready.
- **다음 solo 또는 실행 그룹 하나를 배우 단위로**: 앞 그룹의 실제 행동/정상 결과 감상/필수 사건 종료 → 다음 그룹 framing → camera ready → 해당 그룹 실제 이동/공격 개시. 다음 그룹 계산은 앞 그룹 결과 반영 후 카메라 이동과 병행 가능. 한 그룹 내부 전원 동기화 장벽·배우별 카메라 획득 대기·개별 일반 탄 추적 금지. 같은 그룹 내 실제 발사/피격/HPX/턴 dt는 변경하지 않는다.
- scheduler의 group-entry presentation gate만 연결. 실제 render/표시 pose 기준 ready, headless/카메라 부재/reduced motion/수동 제어 중에는 적절히 bypass, 정상적으로 이동 중이면 짧은 유한 상한(초기 0.8~1s) 후 cut/안전 framing 또는 행동 허용. 수동 조작을 강제로 뺏거나 게임 진행을 장시간 중단 금지. scene/round/side/group ID로 stale ready 무효화, 재개/중복 boundary에서 deadlock 금지. A1 최후 watchdog이 gate에 종속되지 않는다. 카메라가 그룹 구성·타깃·실제 공격 판정/RNG를 직접 변경하지 않는다.

**A3 수락:** 한 그룹 행동 중 drag 후 .5~1s 자동 추적 복귀, 입력 취소/연속 터치/PC mouse/pinch 및 player 자유 조작 보존. 먼 A→B/동맹·solo 경계에서 B가 화면 준비 전 행동하지 않음, 이미 보일 때 불필요 대기 없음, 정상 동시 그룹 진행 유지. manual/headless/no-ready/scene disposal/저장 재개에서 유한 진행 및 A1 guard 회귀. 아군 실제 대표탄 추적·휘겸·D3/필수 대사·가림 유지. 짧은 실제 장면으로 기술 확인.

## 2. 세션 B — MOTION (PF-09 P0, PF-02)

> **2026-12-08 후속 사용자 승인:** PF-09는 실제 플레이 재발로 P0 미해결 상태다. [MOTION-R — 공통 모션 런타임 재설계](WORLD_3D_MOTION_RUNTIME_REDESIGN_PLAN.ko.md)가 B1의 최신 승인 실행계획과 수락 기준을 대체한다. 이전 세션 B의 구현 및 검수 결과는 역사적 근거이며 전체 연속성 수락이 아니다. PF-02 사망 방향과 HPX/저장/부착 계약은 새 런타임에서 회귀 보호한다. 다른 PF 항목은 이 결정으로 재오픈하지 않는다.

정본 [캐릭터 SOP §16~17](WORLD_3D_CHARACTER_SOP.ko.md), [HPX §13 R2-05](WORLD_3D_HPX_PLAN.ko.md), [AGENTS](../../../AGENTS.md). 기존 LESS DETAIL, BETTER ART 및 HAND-LITE 보존. 얼굴/손 재조형·전원 재리깅은 이번 목적이 아니다.

### B1. 시간적 불연속의 직접 재현 및 원인 제거
- 실제 01 주막→산길 후방 카메라, 인게임 평지/경사 이동·정지/방향 반전·walk/run/idle loop, 조준 360° 왕복/±π 경계·고도/충전/해제에서 짧게 직접 렌더 재현. 저FPS인지 실제 자세 discontinuity인지 분리. 최신 GLB/manifest/runtime과 1a27e70f 전후를 필요한 부분만 비교.
- world3d-actors.mjs setPose/restorePose(restoreSeoloAim/CutscenePose/FootContact, poseRestore), character-motion.mjs의 phase wrap/transition, seolo-foot-contact.mjs 골반/IK, 조준/무기 소켓, ui2-rest.mjs의 실제 출발 자세 합성·컷씬, HPX fixed tick vs render를 조사. GLB 자체 loop seam·sparse TRS/보간·bone hierarchy·두 writer 중복 및 이전 표시 pose 복구·캐시/visibility·transition·IK branch를 구분.
- 실제 rig에서 root/골반/목/머리/어깨/팔꿈치/손목/발목/무기 socket의 parent-local, root-relative 및 world TRS를 시간 순서로 기록. 기본 mixer → transition → IK → procedural pose → aim → 최종 matrix/skin 등 단계별 기록으로 원인 위치를 식별. 위치 차분/속도/가속, quaternion shortest-arc 각속도(정규화 및 abs dot), phase/dt/tick/clip/owner와 비교. 정상 루트 이동·의도된 공격 급동작·명시 teleport를 분리하고 10cm 수준의 비정상 순간 튐을 실제로 검출. 단일 전역 수치 허용치로 정상 동작을 반려하지 않음.
- 원인 제거: 같은 입력의 반복 합성에서 drift 없음, 연속 입력/phase에서 합성 결과 연속, writer 순서/기준 pose 복원/phase·quaternion·IK 전환을 필요한 부분만 수정. 렌더 보간은 실제 필요한 경우만. 모든 모션에 smoothing을 걸거나 FPS 낮추기/가림/동작 삭제로 은폐 금지. HPX 판정/실제 소켓·공격 timing/foot contact 유지. 실제 공통 원인이 확인되면 전체 캐릭터/몬스터의 공통 runtime에 반영하고 대표 4인 동작에서 회귀.

### B2. 실제 사망 방향 다양화
- actor-geometry.mjs chooseDeathPose/corpseHeading, hpx-world.mjs deathPose receipt, actor-geometry-data/manifest downAxis·downed 형상, character-motion.mjs Death clip 및 world3d-actors.mjs root yaw/freeze, actual GLB animation coverage를 추적. 현재 충격/velocity 우선, 안정 hash 좌/우/후방 fallback이 존재하지만 실제 Death pose 없는 자산·방향 편중/표시 축 불일치 가능. variant 값만 확인해 완료 금지.
- 실제 명확한 치명 충격 방향을 존중하되 자연스러운 좌우/후방의 다양한 자세/방향 구현. 방향 불명은 battle seed+actor ID 안정적 분포로 선택하고 동일 사망에서 한 번만 기록/재개. 단일 모델 local down-axis와 실제 몸체 회전/ground offset/hull/attachment 정합. 유의한 편중은 실제 시각 원인에 따라 교정. 불필요한 full ragdoll/전종 재저작/전투 RNG 소비 금지. 공중 사망은 실제 HPX 낙하·착지에 이어 자연스럽게 눕고 시체·화살 유지, 비차단/후속 외력은 기존 규칙 유지.

**B 수락:** 실제 01 걷기와 조준의 수정 전후 시계열 및 짧은 영상/직접 프레임 검수, 원인별 단계 기록과 loop/전환/360°·culling/재개 경계에서 재현된 튐 제거(정지 스샷으로 대체 금지). 실제 동일 입력 반복의 안정성, 정상 스킬/무기/foot 접점, 대표 4인. 대표 인간형/짐승/공중형 사망에서 충격 및 fallback 다양성, 최종 화면 방향·물리 hull 및 저장/부착 정합. 방향 데이터가 다양하나 화면이 같은 경우 실패. 추가 자산 수정은 결함에 필요한 범위로 제한. SOP §16.3 및 필요한 제작 skill의 기본 오류/연속성 규칙 보강.

## 3. 세션 C — MAP-REST (PF-01, PF-03)

정본 [MAP-REST §4/8](WORLD_3D_MAP_REST_PLAN.ko.md), [MAP-DRAFT SOP](WORLD_3D_MAP_DRAFT_SOP.ko.md), [전 장 휴식터 개편](WORLD_3D_MAP_REST_ALL_STAGES_PLAN.ko.md), [01 주막 V4](WORLD_3D_ACT1_TAVERN_DEPARTURE_V4_PLAN.ko.md).

- shared/runtime/rest-journey.js openDeparture: resume=canSuspend(app.profile,b) 확인 후에도 무조건 app.open('journey-confirm'). 유효한 저장 전투가 없으면 기존 requestLaunch/loader 정식 경로로 즉시 출발, 출발 선택 모달 미생성. 재개 가능한 실제 진행 중 snapshot만 선택 대상(완료 기록/성장/여정첩/invalid 저장은 해당하지 않음; 기록 복구·판본 불일치의 별도 보호 흐름은 유지). 유효 snapshot 있을 때 이어하기/새 출정(실제 교체 위험 동의), 다음 장 없으면 적절한 이어하기 또는 비활성. 취소/로딩 실패/중복 클릭/새로고침에 저장 보호, 단일 commit. 3D 이정표와 접근성 버튼 모두 같은 분기.
- 02 campaign.json의 departure.route가 존재하며 ui2-rest.mjs depart는 route 존재만으로 걷기를 실행. **모든 R/P의 기본 출발은 direct**, 01 전용 기존 V4만 승인된 authored-cinematic. 다른 장은 사용자 명시 승인/대상 장·연출 지정 전에는 보행/무기 챙기기 준비 시퀀스·카메라 투어/출발 컷씬을 자동 삽입하지 않는다. route는 지도 저작/지리/앵커 연결 데이터일 뿐 승인 아님. 공통 runtime/compiler에 명시적 연출 정책(예: departureMode direct/authored-cinematic) 및 현재 승인 01만 실행하는 validation을 적용. 일반/간이, 새 출정/재시작/재개, 여정첩·일반/디버그 경로에 동일하게 적용. 기존 재개/재도전 생략 계약과 01 최초 승인 연출·스킵·오디오/대사/비동기 핸드오프 보존. direct는 자산 준비 후 원래 시작점/필수 인게임 사건·HUD로 전환, 필요한 짧은 로딩/fade 허용. 02 첫 행렬 발견·담허 요청·02-1 및 호송/승패/서사·실제 HMAP/휴식터 귀속 유지, 보행 제거를 위해 전투 지형/사건 삭제 금지. 10 P와 후속 장도 동일. 모든 장 휴식터 자체는 유지.
- MAP-REST·MAP-DRAFT SOP 및 기존 ALL 계획/장 제작 지침의 상충 조항을 실제 구현과 정합. 미승인 연출은 데이터/테스트에서도 기본값 금지, route 자체를 필요 없이 삭제하지 않음.

**C 수락:** 실제 신규 01 출발 모달 없이 V4 유지, 02/일반 R/10 P 출발 즉시 전투(별도 walk/prep sequencer 없음) 및 필수 장 사건 정상. 저장 없음/같은 장/다른 장 snapshot/완료 기록만/다음 장 없음/교체 취소·로드 실패·연속 클릭과 재도전/재개/여정첩 경계를 기존 회귀로 확인. 미승인 route fixture가 있어도 cinematic 실행 금지. 정상/디버그 공통. 전체 장 반복 플레이 불필요.

## 4. 병렬 작업 및 공통 완료

- A가 engine/scheduler/ally/HPX pair/motionState 소유와 camera gate를 담당, B가 pose/GLB/geometry/death orientation을 담당, C가 rest UI/loader/metadata를 담당한다. hpx-world.mjs의 death pose 부분, world3d-actors.mjs·ui2-rest.mjs의 pose 부분, world3d-combat.mjs·ui-shell 등 교차 파일은 다른 담당 변경을 좁은 patch로 보존하며 선행 계약과 최종 통합에서 확인. 새 motion/HPX fork·legacy 런타임 병존 금지. C는 출발 분기만 변경하고 01의 B 모션 수정 보존.
- 3세션 모두 원격 최신 기준, 독립 worktree, 단계별 커밋/비강제 push, 병행 변경 읽기/병합/정식 원천에서 기존 공식 build·최종 Pages. 동일 generated/native manifest 및 발행 대상 동시 덮어쓰기 금지, 최신 병합 원천에서 다시 생성. P0 미해결을 완료/발행 성공으로 보고 금지.
- 각 ID별 재현 조건, 원인(확정/추정 구분), 실제 수정 경로, 최소 관련 회귀 결과, 통합 SHA/발행 상태/남은 결함 기록. 보고서는 이 계획에 대응하는 분야별 기존 보고서 또는 작은 별도 Markdown 보고로 충분. raw 영상/계측/로그는 _local 또는 Actions artifact. 전체 장 클리어, 반복 브라우저/스샷, 대형 guard/harness 금지. 본 요청의 모션 튐/사망 방향/카메라 타이밍은 실제 짧은 렌더 기술 검수가 필요하며 사용자 미적 수락으로 넘기지 않는다. 미술 취향·전체 플레이 감각은 사용자 검수. 문서/정적 코드만 보고 실제 수정 완료라 하지 않는다.
