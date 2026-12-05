# CHAR-HPX — 런타임 자세 결함 수정 및 HPX 기반 캐릭터 모션 통합

작성: 2026-12-05 KST. 상태: 사용자 위임에 따른 구현 계획. 이 문서 반영은 코드 수정/미술 검수 완료가 아니다.
조사 기준 master: `1a8867276cddd66abfecc988559ad43f37413609`. 착수 시 최신 원격 및 병행 worktree 재확인.

정본: [캐릭터 제작 SOP §16](WORLD_3D_CHARACTER_SOP.ko.md), [HPX 물리 정본](WORLD_3D_HPX_PLAN.ko.md), [HPX 실행 기록](WORLD_3D_HPX_REPORT.ko.md), [자가개선 스킬](../../../.agents/skills/honro-character-refinement/SKILL.md). 실제 구현에서 필요한 부분만 읽는다. 과거 비활성 이동/구판 물리 계약을 되살리지 않는다.

## 0. 목표·범위·소유권

**LESS DETAIL, BETTER SHAPE. 자연스러운 캐릭터와 HPX 물리의 일치가 목표다.** 이번에는 설오의 주막 목 꺾임을 우선 수정하고 공통 자세 합성 결함 및 HPX 물리 상태의 모션 소비를 교정한다. 새로운 캐릭터 모델링(휘겸/담허/소단 전면 재제작), 지형/카메라/UI 개편, HPX 물리 재설계, 전신 ragdoll은 범위 밖이다.

- CHAR-HPX-01~03(P0) → CHAR-HPX-04~05(P1) 순서로 같은 세션에서 수행한다. P0를 우선 해결하고 P1까지 마감한다. 새 모션이 필요한 부분은 설오 파일럿과 관련 공통 소비 경로에 집중한다. 다른 기존 인물은 실제 보유 클립/의미 mapping으로 호환하며 부족한 모션은 명시적인 임시 표시와 다음 인물 제작 요구로 남긴다. 없는 동작을 구현했다고 보고하지 않는다.
- HPX 세션이 따로 진행 중이다. 최신 master에 이미 통합된 HPX 성과를 보존한다. HPX는 XYZ 위치·속도·접촉/마찰·질량/충격량·피해·턴·저장의 정본, CHAR는 해당 상태를 소비하는 표시 자세·모션·장비 연결의 정본이다. 물리 값을 렌더링이 쓰거나 별도 root motion/중력/충돌을 중복 실행하지 않는다. 기존 event/state로 부족할 때만 작은 읽기용 상태/접촉 사건 계약을 HPX 담당 세션과 정합한다. HPX/CTE/ENTRY 전반을 재작업하거나 기존 판본으로 되돌리지 않는다.
- 다른 세션의 worktree/미커밋 변경을 건드리지 않는다. 최신 원격을 기반으로 독립 작업하고 공유 파일의 변경을 사전·최종에 대조한다. 특히 world3d-actors, world3d-combat, hpx-world, engine, ui2-rest, cutscene-poses 및 저장/배포의 병행 수정은 의미 단위로 합친다. force push, 전체 파일의 구판 덮어쓰기, 공유 브랜치 초기화 금지. HPX 측 인터페이스 변경이 필요하면 작은 계약/테스트와 이유를 남겨 충돌을 방지한다. 핵심 버그 수정은 불필요하게 HPX의 전체 후속 종료를 기다리지 않는다.
- V3.1 실제 출고(`14d575c3`) 및 후속 HPX 통합 실행판(`cb22b92be`), 최신 운영 확인(`1a886727`)의 설오 원천을 보호한다. 조사 시 GLB SHA-256 `ac3b418f116d1f13199c3ac35ccc28d51cab57d7bdb6e60f09c7794ae18e2370`, 7,996 tris, 32 clips. 출고 후 GLB·.blend·manifest·seolo-archery/launch/sockets 및 rest/cutscene 파일의 blob은 동일했고 world3d-actors만 HPX 연결로 변경됐다. 최신판을 다시 대조한다. 궁술 소켓/예측/실탄/표시, 보행 stride·지형 IK, 스파스 TRS·Skeleton 공유, 기존 장비 및 휴식터/출정 흐름을 보존한다.
- 사용자 직접 반려: 1막 1장 주막에서 설오 대화 시 머리/목이 비정상적으로 뒤로 회전·꺾임. 해당 실제 장면을 최우선 재현한다. 다른 모션까지 같은 문제가 있을 가능성을 검사한다. 32개 원본 클립이 전부 잘못됐다는 가정으로 전체 자산을 교체하지 않는다.

## 1. CHAR-HPX-01 (P0 Critical) — 주막 목 꺾임과 누적 자세 복구

확인한 코드상 원인 가설(아직 브라우저에서 인과 재현한 확정 원인은 아님):

- ui2-rest.mjs:454~475 — bow.restore 후 baseHead 복구 → actors.setPose(앉은 Idle 위상 고정) → baseHead 갱신 및 head.rotateX(.075*beat) → setCutscenePose 및 bow.place.
- world3d-actors.mjs:setPose — archery/foot/cutscene/transition 복구와 mixer.update(0) 사이에 여러 기준 자세가 존재한다.
- cutscene-poses.mjs의 keep/restoreCutscenePose는 적용 직전 본 자세를 저장한다. ui2-rest에서 head를 먼저 회전하면 그 회전이 다음 복구 기준에 들어갈 수 있다. 현행 Three.js PropertyMixer는 직전 계산 버퍼와 값이 동일하면 property write를 생략한다. 고정 Idle 위상에서는 mixer.update(0)만으로 외부 변경을 덮어쓴다고 가정할 수 없다.
- 매 프레임 누적되는 경우 1.55s 반응의 최대 의도 각도 4.3°가 60Hz에서 이론적으로 총 254° 정도가 될 수 있다. 이 계산은 실제 재현 측정값이 아니다.

실행:
1. 정식 01 주막 새 진입, 설오 클릭/대화 및 반복 대화에서 실제 GLB의 head/neck/spine quaternion과 각 보정 전후를 시간순으로 계측한다. 동일 Idle phase에서 반복 계산, 대화 반응/제스처, 휴식 활 처리의 경계를 분리해 원인을 입증한다. 증상만 clamp/visibility/모션 생략으로 감추지 않는다.
2. baseHead/rotateX의 독립 저장·복구를 제거하거나 단일 합성 경로로 통합한다. 현재 프레임의 고정 base pose에 현재 대화 제스처를 절대적으로 계산한다. head/neck/torso/팔·소품을 포함한다. 실제 연출은 보존한다. 앉기/말하기/듣기/평상 대기/활 내려놓기·집기/일어나기/출정에서 머리·발·좌면·장비가 정상이다.
3. 관련 공통 결함을 찾으면 §2와 함께 교정한다. 모션 데이터 자체가 정상이라면 Blender 메시/클립을 다시 저작하지 않는다.

Gate: 사용자 반려 장면 정상 조작 재현, 반복 대화/고정 위상/오래 머무르기(예 60s), 실제 근접 화면의 정상 인체 자세, 다른 휴식 배우 및 주모의 동작·활 소유/접점/출정 연출 회귀. 임의로 제스처를 제거하거나 카메라로 가리지 않는다.

## 2. CHAR-HPX-02 (P0) — 공통 Pose Composition 계약

현행 AnimationMixer, poseTransition/poseRestore, cutscene, 시선/대화, 앉기, foot IK, archery IK, rest bow, 장비, secondary motion을 감사한다. 수정 본/객체와 적용·해제 순서 및 캐시 무효화 조건을 짧게 정리한다.

- 프레임의 기본 포즈(클립/phase 및 정당한 transition)와 그 위의 절대 보정을 구분한다. 이전 보정 제거는 실제 적용의 역순(LIFO), 또는 동등한 단일 기준 포즈 재구성으로 한다. 전환에서 이전 표시 자세를 읽는 경우 별도 snapshot을 보존하고 기본 포즈를 오염시키지 않는다. 중복 restore/두 기준 저장을 없앤다.
- mixer의 dirty/write 최적화 및 sparse TRS에 대응한다. 필요한 본은 올바르게 샘플된 base transform을 복원/재평가한 뒤 보정한다. mixer가 반드시 모든 변환을 쓰거나, 무조건 bind pose를 대입하면 안전하다고 가정하지 않는다(샘플 생략 시 잘못된 rest pose가 남을 수 있음). 캐시된 base sample을 쓰는 경우 state/phase/전환/모델/가시성 변화 시 적절히 갱신한다. 전 본·전 프레임 강제 리셋이나 거대한 새 애니메이션 프레임워크 대신 실제 문제 경로의 최소 해결을 우선한다.
- 동일한 클립·phase·시간·입력·전환 및 접촉 상태에서 같은 포즈를 1회/1,000회 재계산해도 누적 차이가 없어야 한다. 정상 quaternion/부동소수점 허용 오차 안에서 비교(예: 수정 본의 local rotation 1e-4rad, position 1e-4m 이내를 초기 검사값으로 하고 실제 필요 근거를 기록). 의도된 시간 변화와 순수 재평가를 구별한다. 서로 다른 렌더 Hz에서 동일 시뮬레이션 시점의 자세를 확인한다.
- 실제 GLB/Three.js를 사용하여 고정 Idle, 각종 반복 루프와 전환, 대화/시선/앉기/foot contact/궁술/무기 소유, culling→복귀, pause/resume, reduced motion, 저장 재개, 컷씬 스킵에서 누적·본 뒤틀림·상태 누출을 검사한다. 실제 렌더 갱신이 없는 동안에도 물리 결과는 같아야 한다. 정식 32개 클립은 최초/최종 대표 포즈/전환을 점검하고 발견된 결함 및 변경부는 집중 영상 검수한다. 원화/정상 동작 레퍼런스에 대한 독립 절대평가를 별도로 수행한다.

Gate: 실제 원인과 수정 전 재현 실패/수정 후 통과 증거, 15/30/60Hz(필요시 24Hz) 반복 비교, 주요 보정 경계에서 정상 자세. 설오 외 기존 인물의 공통 코드 영향은 대표 상태로 검사. 기존 독립 검사/장비/궁술 launch 계약을 무력화하지 않는다.

## 3. CHAR-HPX-03 (P0) — 실제 HPX 점프·공중·낙하·착지 연결

조사 당시 character-motion.mjs:50의 seoloPose는 `!!u.airborne`을 공중 기준으로 사용한다. HPX jump는 hpx.ground 해제, 수직 속도 및 u.jumping 설정을 사용하고 일반 legacy u.airborne을 항상 설정하지 않는다. 공유 엔진의 legacy body-projectile 정리도 u.airborne을 해제한다. world3d-actors.mjs는 verticalVelocity에 u.hpx.velocity.z를 전달하지만 aim/foot lock에도 legacy !u.airborne 검사가 남았다. 따라서 HPX 물리적 이륙/지지면 상실이 Idle/Walk로 남을 가능성이 있다.

- 현재 HPX body.position/velocity/ground, locomoting/recoil/passive/cause, 유효한 flight target 및 기존 스킬·접촉 event를 읽는 작은 공통 표현을 마련한다. 이름은 구현에 맞춘다. 일반 HPX에서는 실제 지지면과 속도를 우선하고 legacy rush/carried/fly/비전투 상태와의 경계를 명시한다. ground=null만으로 모든 actor를 추락 처리하지 않는다. 정상적인 비행/hover 및 스킬의 소유권을 구별한다. 비-HPX/기존 휴식/컷씬 경로도 보호한다.
- 기존 jump input을 실제 받아들인 사건과 support loss를 구분한다. 승인된 자발적 점프는 JumpStart→AirLoop→Fall, 단순 절벽 이탈은 Fall, 충격에 의한 공중 이동은 Hurt/공중 반응→Fall. 공중 정점에서 v_z≈0이어도 Idle/지상으로 되돌리지 않는다. 고도/수직속도는 HPX가 결정한다. 애니메이션 클립 duration으로 공중 시간이나 물리를 변경하지 않는다. 공중에서 ground foot lock 금지. 기존 조준/공격 보정이 공중/피격 상태를 무조건 덮지 않게 실제 게임 상태/스킬 계약에 맞춘다.
- 실제 접촉 사건에서 충돌 직전 법선 상대속도 및 에너지(단위 질량당 에너지 등)를 재사용해 LandSoft/LandHard를 선택한다. 기존 화면 프레임의 priorVelocity나 4.5m/s 고정 기준만 쓰지 않는다. HPX 기본 1.15m 점프의 이상적 착지속도는 약 4.75m/s이므로 기존 기준은 평범한 점프도 강한 착지로 오판할 수 있다. 일반 점프와 강한 낙차/충돌을 실제 자연스러운 포즈로 구별한다. 현재 HPX 피해 임계값과 애니메이션 강도를 같은 것으로 강제하지 않는다. 접촉 후 속도 0만 읽어 강도를 잃거나 렌더 Hz가 낮아 이벤트가 누락/중복되는 것을 막는다. 필요 시 확정된 HPX 접촉 이벤트의 최소 sequence/tick/강도 snapshot을 소비하고 물리 자체를 재계산하지 않는다.
- 설오의 기존 JumpStart(.333s), AirLoop(1.5s), Fall(.417s), LandSoft(.333s), LandHard(.583s) 자산을 먼저 실제 재생한다. 단계/시작·종료 포즈가 부자연스러우면 무료 공개 모션을 리타기팅하거나 국소 교정한다. 상태와 클립이 연결되지 않은 것을 새 모델 탓으로 돌리지 않는다.
- landing/발소리/충돌 SFX/VFX는 기존 HPX 이벤트를 소비하고 애니메이션이 중복 피해/충돌음을 발생시키지 않는다. 포즈 전환은 물리 tick·실제 시점과 연결하고 렌더 보간은 표현만 담당한다.

Gate: 실제 HPX 정상 Ctrl/HUD 점프와 평지 착지, 1m 턱, 절벽 이탈과 낙하, 일반/강한 착지, 폭발로 상승→낙하 및 피격/이동 재개를 실제 01/허공터/현행 게임 조작에서 검수한다. 물리/저장/비용/턴/피해/궁술 결과가 변경되지 않는지 대조한다. 테스트를 위한 격리 fixture와 일반 실플레이를 구분한다.

## 4. CHAR-HPX-04 (P1) — 수동 미끄러짐·반동·추락·시체 표현

HPX는 능동 추진과 수동 운동, 반동, 마찰, 접촉을 이미 계산한다. 이를 읽어 다음의 표시 동작을 만들고 상태를 혼동하지 않는다.

| 실제 물리 상황 | 표시 동작 원칙 |
|---|---|
| 지면에서 자발적 걷기/정지 | 거리 기반 Walk/Start/Stop, 지지발 lock |
| 미끄러운 지면에서 수동 이동/슬립 | Slide/Brace, 지면 접선 방향·속도·법선에 맞춘 균형 자세. 발이 실제 지면 위를 미끄러짐 |
| 충격/견인/급제동의 수평 이동 | Stagger/Knockback/Brace 또는 적절한 피격 반응; 충격 방향과 하중을 읽고 복귀 |
| 비자발 공중 반동·낙하 | 공중 반응→Fall→실제 landing. 능동 점프와 구별 |
| 정상 비행/hover | 종류별 날갯짓/부유 모션과 실제 HPX 이동·속도; 낙하와 구별 |
| 사망한 몸체 | 공중 사망/낙하→착지→downed pose, 시체 재이동에도 실제 body/붙은 화살 추종. 생존자의 발 디딤·회복·brace를 적용하지 않음 |

- 속도만으로 걷기를 판단하지 않는다. 실제 locomoting/intent와 접선 운동·recoil/cause를 활용하며 안전한 passive 미세 drift를 격렬한 미끄러짐으로 과장하지 않는다. 능동 이동 중 실제 슬립의 경우도 필요한 접지/균형 보정이 우선한다. 발목 lock이 물리 이동을 상쇄하거나 땅에 붙은 몸이 늘어나는 효과 금지. 자세의 방향은 실제 충격/미끄러짐과 캐릭터가 바라보는 방향을 구별한다. 경사 경계/작은 속도에서 pose가 떨리지 않게 상태 전환의 작은 hysteresis를 적용한다.
- 설오 Slide/Brace, Stagger/Knockback 등 실제 필요한 부족 클립을 CC0/CC BY 공개 데이터에서 폭넓게 확보하고 직접 리타기팅한다. 별도 클립이 필요하지 않으면 기존 적합한 모션+최소 가중 보정으로 구현해도 된다. 명칭/개수 자체가 목표가 아니다. 자연스러운 동작 레퍼런스를 고정하고 실제 게임에서 직접 대조한다. 공중/미끄러짐의 근거 없는 파라미터 애니메이션부터 발명하지 않는다.
- HPX corpse mask/envelope, 잔존/재충격/저장 계약을 보존한다. 누운 포즈의 발점·지지면/COM offset이 몸체를 의미 있게 표시하는지 확인한다. ragdoll·토크 solver·별도 시체 중력 도입 금지. 다른 인물/몬스터는 공통 상태 해석을 적용할 수 있는 곳만 반영하고 전용 자산 부재는 다음 제작 과업에 남긴다.
- 실제 01/허공터 경사/낙차 및 대표 충격/사망/재이동 장면에서 정상 속도 영상과 상태 trace를 검수한다. HPX의 물리 1s 관찰/settle 기준을 애니메이션 루프 때문에 지연시키거나 실제 낙하를 잘라내지 않는다. 물리가 정지했다고 포즈를 갑자기 바꾸지 말고 기존 표시용 전환을 사용한다.

## 5. CHAR-HPX-05 (P1) — 통합 및 다른 인물 제작의 기반

- 공통 상태 소비와 clip 의미 mapping, 리그/소켓/foot contact 및 pose 복구 계약만 최소 공통화한다. 설오 전용 치수/궁술은 분리한다. 현재 담허·휘겸·소단에는 별도 JumpStart/AirLoop/Fall/LandSoft/LandHard가 없다는 조사 결과를 최신 manifest로 재확인한다. 신규 인물 제작 시 SOP §16의 필수 모션을 실제 확보·연결한다. 이번 세션에서 세 캐릭터 전체를 새로 모델링하지 않는다.
- 현재 코드의 pose/HPX 인터페이스 및 최소 자산 계약을 문서화한다. 실제로 연결/검수된 상태, 임시 표시, 미구현/미검증을 나눈다. 이미 있는 도구·공통 기능을 재사용한다.
- 성능은 변경 부위의 대표 계측과 관련 24/48인 scene 검수로 비용이 증가하지 않는지 확인한다. 수정마다 전체 FPS 시험을 반복하지 않는다. 실제 기기 측정과 소프트웨어/합성 환경은 구분한다.
- 결과 보고 `game/docs/topview/WORLD_3D_CHARACTER_HPX_REPORT.ko.md`: 각 ID의 근거/수행/검수/잔여, 원인 재현 및 해소 증거, HPX 상태↔모션 매핑과 자산/권리/해시, 실제 독립 검수의 열람 파일·판정, 대표 정상 속도 영상과 접근 가능한 Actions artifact, 최신 master 및 실제 공개판의 적용 확인. 원시 PNG/MP4/log는 Git에 커밋하지 않는다. 현행 AGENTS.md의 단일 정식 게임 및 병행 작업 보존 원칙을 따른다.
- 미술/기능 gate를 통과한 변경을 정식 master/Pages에 적용하고 최신 통합판에서 동일한 주막 대화/점프/낙하/미끄러짐/궁술을 재검수한다. 출고한 GLB와 JS가 실제 Pages에서 일치하는지 해시로 확인한다. 필수 결함/미검증은 숨기지 말고 미완료로 표시한다. 다른 캐릭터 제작으로 확대하려면 별도 사용자 위임이 필요하다.

## 6. HPX-M 연동 후속 계약 (2026-12-05)

CHAR-HPX는 [실제 구현·공개 검수 기록](WORLD_3D_CHARACTER_HPX_REPORT.ko.md) 기준으로 기존 과업을 완료했다. 이후의 HPX-M M1~M4는 [HPX 정본 §14](WORLD_3D_HPX_PLAN.ko.md) 및 [캐릭터 SOP §17](WORLD_3D_CHARACTER_SOP.ko.md)을 따른다. 기존 motionState/motionEvents/physicalPose 및 pose composition을 단일 공통 인터페이스로 정리하고, 실제 물리 state/impact receipt·결정론적 모델 형상/소켓/timing marker에 기반한 모션을 적용한다. 모션별 별도 운동·legacy 공중/낙하 추정의 미사용 코드를 제거한다. 현재의 넓고 관용적인 공격 판정 및 휘겸의 발/하체 명중 보완 계약은 HPX-M2 우선. 새 형기혼 충격량은 HPX가 실제로 전달한 물리 결과를 그대로 소비한다. 기존 34개 설오 클립/실제 주막 자세·발사 소켓 및 검수 성과 보호. 이번에 다른 3D 인물을 전면 재제작하지 않는다. HPX-R2의 Space 이동 점프/조준 발사 및 H×1.2가 통합되면 기존 §3의 Ctrl 검수 지시/일반 점프 수치는 역사값으로 읽고 최신 실제 입력/높이를 사용한다. HUD 변경 금지.
