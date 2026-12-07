# MOTION-R — Full 3D 모션 런타임 재설계 (P0)

- 2026-12-08 사용자 승인. 상태: **PF-09 재발 / P0 미해결, 재설계 착수 전**. [기존 PLAY-FEEDBACK](WORLD_3D_PLAY_FEEDBACK_20261207_PLAN.ko.md) 및 [세션 B 결과](WORLD_3D_PLAY_FEEDBACK_20261207_SESSION_B.ko.md)는 역사적 근거로 보존한다.
- 독립 조사 기준 master `12584f3733ab9395ab10823788ec64faef778948`, 기획 등록 전 최신 master `7d698788e8f418342fcf013391797fa6c25491b7`. 착수 때 최신 origin/master, 관련 worktree, 실제 정식 실행판을 다시 대조한다.
- 필수 상위 규칙: [AGENTS](../../../AGENTS.md), [인물 제작 SOP](WORLD_3D_CHARACTER_SOP.ko.md) §16~18, [HPX](WORLD_3D_HPX_PLAN.ko.md) §14. 필요한 부분만 기존 [컷씬 SOP](WORLD_3D_CUTSCENE_SOP.ko.md), [01 V4 주막 출정](WORLD_3D_ACT1_TAVERN_DEPARTURE_V4_PLAN.ko.md), [몬스터 제작](../MONSTER_ART_PIPELINE.md), [정식 발행](../RELEASE_OPERATION_GUARD.md)에서 확인한다. 이전 수정계획의 세부 해법은 강제하지 않는다.

## 1. 목적 및 구현 위임

사용자 실제 플레이에서 다양한 모션의 목·머리·팔·손 등이 갑자기 튀었다 돌아오는 결함이 지속된다. 01 주막 출정, 일반 보행, 방위각 조준만의 문제가 아니며 개별 포즈를 임시 수정하여 해결할 범위가 아니다. 기존 세션 B의 일부 개선과 테스트 통과는 전체 시간 연속성의 증거가 아니다.

**최종 목표는 시간적으로 연속되고 일관된 3D 배우의 자세·이동·회전·장비 표현을 생성하는 단일 공통 모션 런타임이다.** 새 캐릭터/몬스터/클립/기예/컷씬을 추가하더라도 같은 종류의 기본 오류가 다시 발생하지 않는 구조로 한다. 의도된 빠른 움직임·짧은 타격·명시된 순간이동은 허용하되, 원치 않는 단일 프레임 점프·떨림·역꺾임·보정 누적·계단형 위상 갱신을 정상으로 취급하지 않는다.

이번 승인 범위에는 공통 런타임의 구조적 교체, 불필요한 기존 코드 폐기, 접지/조준/시선/무기/컷씬 연동의 재설계, 문제 있는 실제 모션 데이터와 제작 경로의 수정이 포함된다. 작은 patch만 하라는 범위 제한은 없다. Codex는 아래 조사 결과 및 제안 외의 근본 원인을 추가로 발굴하고, 더 단순하고 성능이 좋은 구조를 선택·구현·검증할 권한이 있다. 제안된 모듈명, 시간 보간 알고리즘, constraint 방식, 세부 수치, 단계 수는 구현 강제가 아니다. 필수 결과와 경계 계약은 변경할 수 없다. 설계 선택의 근거, 폐기/재사용 범위, 기술적 trade-off를 짧게 기록하고 사용자 재승인 대기로 작업을 멈추지 않는다. 단 별도 게임 디자인·외형·기예/물리 밸런스 변경은 승인하지 않는다.

### 범위
- 실제 Full 3D의 주인공 4인, NPC/동맹, 지상·비행 몬스터, 소환수, 움직이는 장비/부속 배우. 실제 출고 모델/기예 경로를 기준으로 한다. 미래 미제작 콘텐츠를 새로 만드는 과제가 아니다.
- 전투(MOVE/AIM/공격/회복/피격/사망/HPX 이동), 휴식·정비, 01 V4, 저작 인게임 컷씬, 허공터·기예 미리보기, 정식 맵에디터/F5 및 동일 pose를 소비하는 기타 현행 3D 뷰. 소비자를 조사하여 실행 경로 하나로 수렴시킨다. 정적 물체/화면에는 불필요한 skeletal runtime을 만들지 않는다.
- FACE-LITE의 인간 선택 기반 얼굴 조형·바이너리/JSON·GLB bake 계약과 HAND-LITE, 실제 무료/상업 이용 가능 제작 원천, 승인 얼굴·의상·실루엣·텍스처·기존 정상 모션을 보존한다. 얼굴 에디터 카메라/형상 편집의 목적을 모션 시스템에 종속시키거나 별도 전신/외형 재제작을 하지 않는다.

## 2. 독립 조사 근거 — 출발점이지 조사 상한이 아니다

다음은 2026-12-08 독립 조사에서 확인한 사실과 가설이다. 실제 GLB, 레포 내 Three.js r179 및 관련 모듈을 직접 사용한 headless 수치 실험이다. GLB의 Meshopt 애니메이션 payload를 해석하여 원래 관절 계층과 AnimationClip을 구성했다. 전체 production 브라우저/실제 사용자 기기 재현은 아니다. 통제 입력과 합성 지형의 수치이며, 모든 실기 증상의 원인으로 확정하지 않는다. 실제 구현 단계에서 현재 파일/공식 loader/공식 게임 경로로 재현·확장한다.

| ID | 관찰·실험 | 상태 |
| --- | --- | --- |
| R1 | `world3d-actors.mjs:setPose`가 clip 전환 전에 기존 보정이 반영된 bone TRS를 snapshot으로 저장한다. 기존 aim/lowReady 일부만 선행 restore하고, 뒤에서 `restorePose` → mixer → blend 후 foot/상체/aim을 다시 적용한다. 동일 additive 상체/머리 입력으로 Walk→Idle 전환을 실행한 실험에서 blend 직후 변화 0, 보정 재적용 직후 머리 world 27.9956°/local 20.318°, 목 1.3291cm, 오른팔꿈치 3.591cm 변화. | **중복 보정의 재현된 결함** |
| R2 | `shared/runtime/main.js:frame`의 fixed simulation tick → `world3d-actors.mjs:update`의 현재 actorWorld 직접 root 적용 → `character-motion.mjs`의 누적 gait/HPX 시간 기반 위상. 이전/현재 물리 snapshot 사이 표시 보간 없음. 실제 설오 Walk와 30Hz 입력/60Hz pose sampling, 3m/s 통제 조건에서 192개 간격 중 머리 root-relative 변위 0인 간격 96개, 최대 머리 2.61cm, 왼발 18.54cm. Root 자체도 tick마다 약 10cm 이동. | **계단형 샘플링 재현** (3m/s Walk 스트레스 입력, 실제 game gait 자동 선택 전체 재현 아님) |
| R3 | 출고 GLB 원본 인접 key(약 41.7ms): 설오 Draw lowerarm_l local 171.63°, 휘겸 Draw hand_r 136.19°, 휘겸 Slash upperarm_r 77.14°, 설오 Release upperarm_l 46.18°, 소단 Walk lowerarm_r 27.38°. 설오 Draw 0.0417→0.0833s raw pose에서 오른손 root-relative 51.42cm 및 world 152.66°, 왼팔꿈치 world 141.38°. 실제 조준 overlay 이전 값. | **원본 급회전/변위 확인**. 빠른 공격의 의도적 변화와 제작/리타기팅/IK flip을 구분할 것 |
| R4 | 설오/담허/휘겸/소단/사냥개/귀신 GLB의 반복 Walk·Idle 등 endpoint 및 quaternion norm 검사: 영웅들의 loop seam 최대 회전 오차 0.000073° 미만, STEP은 관찰 범위에서 상수 트랙뿐. | loop endpoint 또는 STEP 일괄 변경이 근본 해법이라는 가정은 기각 |
| R5 | `seolo-foot-contact.mjs`의 pelvis lift/reach clamp(-.076~+.032m × scale), 지지발 anchor reset, reach/ground branch, solveLeg의 pole 재선택. 인위적인 굴곡 지형 1.5m/s/60Hz에서 설오 머리 root-relative 최대 3.44cm, 양손 3.83~3.87cm. | 접지 보정의 전신 전달 확인. 최대 10.8cm는 보정 범위 차이의 이론 상한이지 실측 아님 |
| R6 | 일부 attack/cast marker 및 sword ownership 변경 시 blend 생략, 같은 clip에서 phase 점프는 전환 조건에 미포함, `poseNodes`가 일부 주인공 계열에만 생성. aim root heading 직접 적용. HPX time과 performance.now/clip elapsed/scene time 혼용. `ui2-rest.mjs`는 별도 Start/Walk/Idle 선택과 시선 cue의 boolean `||` 선택을 사용. | 추가 코드 취약점. 각각 실제 원인 및 영향은 재현 필요 |
| R7 | 이전 검수는 한 physics tick당 pose 한 번, 일부 손목 최대 변위 <.12m 조건과 전후 최대치 감소, 일부 고정각 Hold/IK에 집중했다. 이로써 10cm 수준의 실제 튐 또는 render/physics 주기 비율 문제를 통과시킬 수 있다. | 검수 기준과 테스트 자극의 결함 |

조사 범위를 제한하지 말 것. GPU skinning/행렬 갱신 순서, GLTF binding·sparse track·mixer의 dirty-write 최적화, TRS 복구 및 소유권, Quaternion shortest arc/near antipodal IK, 축/단위/negative scale, dynamic reparent/socket, LOD/culling, rendering submission/pause, input event sampling, trajectory preview CPU 비용/GC·frame stall, 카메라와 배우의 서로 다른 presentation time 등도 실제 증거가 있으면 조사하고 해결한다. GPU/FPS만 탓하거나 수치만으로 결론을 내리지 않는다. 이미 정상인 자산을 이유 없이 변형하지 않는다.

## 3. 새로운 런타임의 필수 아키텍처 계약

아래는 추천 책임 분리이다. 더 좋은 동등 구조로 변경 가능하다. 새 엔진/프레임워크나 모든 클래스를 만들라는 뜻이 아니다.

```
HPX / action receipts / input / authored scene intent
                 │ read-only, time-stamped
      Presentation snapshot & clock
                 │ sampled presentation state
      Motion state / clip / phase / transition
                 │ clean base pose
      Constraints (support, gaze, aim, equipment)
                 │ coherent resolved pose
      Final pose / sockets / render commit
                 │ one result per actor per displayed time
       renderer · camera · attachments · VFX/SFX
```

### 3.1 권위 상태와 표시 시간의 분리 (R2, R6)
- HPX는 실제 운동·지형/유닛 충돌·피해·공격/턴·물리 시간의 정본이다. 현행 30Hz 유지. 사용자 승인 일반 이동 유닛 비충돌, 실제 외력, HPX 질량·마찰·형기혼/피해/AI/GT/CAM-DIR·저장 계약 보존. 렌더 보간 때문에 실제 이동력·위치·속도·공격·RNG·턴이 달라지면 실패.
- 필요한 이전/현재 확정 물리/행동 표본을 작은 값 snapshot으로 취득한다. root XYZ, heading, 누적 자발 gait, 시간/tick, 필요한 support/운동 원인/상태와 실제 action receipt를 포함한다. `motionState(u,result)` 재사용 객체의 참조를 그대로 history에 저장해 둘 다 최신 값이 되는 문제 방지. 기존 값과 receipt를 최대한 재사용.
- 추천: fixed-step accumulator의 잔여 시간 또는 동등한 명시적인 presentation time으로 이전/현재 표본 사이 root와 연속 quantity(거리/phase/heading)를 함께 샘플. wrap 전 unwrapped phase/거리, shortest arc 회전, 필요 시 보수적인 velocity 보간. 1 tick 지연은 초기 선택지이지 고정 의무가 아니다. 현재 상태 hold/제한 예측/receipt별 샘플 등 더 적절한 방식을 선택할 수 있다. **실제 display cadence에서 중간 표본이 존재하고 root·gait·pose가 시간상 일관돼야 한다.** 단순히 physics Hz나 렌더 FPS를 높이는 방식으로 은폐하지 않는다.
- 서로 다른 상태를 숫자로 평균 내지 않는다. 충돌/착지/지지면 전환/이륙/공격 marker/teleport/respawn/맵 및 save load/scene epoch 등의 실제 사건 경계를 명시한다. 정상 충돌 궤적·벽/절벽/지면 관통 방지 및 정착 표현을 유지. 명시된 순간이동은 history reset, 유효한 비연속 이벤트와 결함을 분리. 렌더 보간이 충돌을 뒤집거나 가짜 intermediate hit를 생성하지 않음.
- 전투 action time, HPX time, live aim/input time, 휴식·저작 컷씬의 presentation time은 의미가 다를 수 있다. 공통 evaluator에 각 domain의 명시적인 clock/epoch/정지·재개·속도 계약을 전달한다. wall clock을 여러 함수에서 독립적으로 읽어 위상/보정/state를 진행시키지 않는다. pause/reduced motion/slow frame/fast-forward/scene handoff에서 시간 역행·catch-up 폭주·이벤트 재생 금지. 입력 반응 및 조준 release는 실제 게임 이벤트와 정합하고 불필요한 1 tick 입력 지연을 강요하지 않는다.
- animation state 및 contact history는 실제 진행 시간/사건에 따라 한 번만 advance. 같은 시각의 render/debug/picking/preview 재호출, frame skip, dt=0, 미표시 때문에 state가 새로 진행되지 않도록 한다. 같은 초기 상태와 시간·입력 이력에서 동일 결과, 합법적인 foot lock의 history 의존성은 명시적. culling/LOD는 표시 작업만 줄이고 논리 시계와 필수 전환/사건을 보존; 재등장 시 오래된 frame/보정 누적/미완 clip replay 금지.

### 3.2 단일 pose 소유권 및 합성 (R1, R6)
- Rig의 immutable rest/reference transforms, clip의 clean sampled pose, transition source, constraint inputs/state, resolved final pose의 의미를 분리한다. baseline은 sparse TRS/constant tracks/non-bone weapon nodes까지 결정적이어야 한다. mixer의 이전 sample 및 dirty optimization이 모든 변환을 새로 덮는다고 가정하지 않는다.
- **이미 보정된 final pose를 raw base로 간주하여 동일 constraint를 다시 적용하지 않는다.** 예: base→base blend 후 현재 constraint 평가, 또는 양쪽을 동일 시각/제약으로 평가한 final→final transition, 또는 명시적인 inertialization/residual offset으로 연속성 확보 후 제약 투영. 어떤 방식이든 source와 target의 합성 단계가 같고 실제 이전 final의 경계 연속성을 확보해야 한다. 같은 입력·phase·history에서 한 번 평가한 결과와 반복 평가 결과가 같아야 한다.
- 발 IK, pelvis, 상체, 시선, 조준, 무기/손 접촉, 부착물 등의 writer/order/권한을 명시하고 단일 평가 pipeline에서 관리. 반복 수치 IK iteration 자체는 금지하지 않되 결과를 중복 누적하는 독립 후처리 금지. 최종 TRS/matrix와 skinning 갱신/attachment sample은 동일 final pose를 사용. scratch pose buffer/기존 rig의 결정적 복원 중 효율적인 구현을 선택한다.
- clip 교체 뿐 아니라 같은 clip 내 phase re-map, wrap, marker/hold/release, 방향 반전, 중간 취소/재시작, 짧은 frame 연속 스킬, 소켓 ownership 변경 등에도 continuity 계약 적용. quaternion 최단 원호와 정상화, 불필요한 scale 보간 금지. 연속 입력의 작은 변화에서 유한한 출력 변화. 의도적 cut/teleport 등은 좁은 명시 사건. 공격 marker가 필요하다고 몸 전체 보간을 일괄 생략하는 정책은 폐기; 접촉 부위의 정확한 constraint와 나머지 pose의 자연스러운 transition을 해결한다. 이미 정상인 특수 기예의 표시/타격감 유지.
- 모델마다 필요한 clip/rig/constraints는 data/작은 의미 adapter로 기술한다. 사람형/비인간형/비행/비물질/무기 없는 몬스터가 서로 다른 의미의 pose를 요구할 수 있으나, 공통 pose·clock·전환·commit 원칙은 동일하다. 무조건 같은 사람형 IK를 전종에 적용하지 않는다.

### 3.3 연속적인 접지·시선·조준·장비 (R5, R6)
- Ground support는 실제 CTE/HPX에서 읽는다. foot acquisition/release, stance/swing, supportId/normal 및 실제 이동·슬립·공중 전환을 구분한다. 지지발 변경·anchor 재설정·양발 reach 교차·경사/삼각면·턱/다리의 support 분기가 pelvis에 순간적인 변위를 만들지 않도록 설계한다. 이전 유효한 contact의 안전한 release와 지속적인 constraint weight/target·pole 연속성, 필요하면 국소적으로 bounded pelvis offset/velocity를 선택. 지면 관통·심한 발 미끄러짐으로 해결하지 않는다. 지형상 완전 접지가 불가능하면 작은 자연스러운 발 이탈이 허용되며 상체를 갑자기 순간이동시키지 않는다.
- 팔/다리 IK의 bend plane 유지와 singularity/near straight/antipodal/target outside reach 처리를 명시. 작은 입력 변화로 팔꿈치·무릎 방향이 뒤집히지 않게 한다. 팔꿈치/손목을 고정하기 위해 팔 길이를 늘리거나 본 위치를 바꾸는 임시 해법 금지. 손의 HAND-LITE 그룹 포즈와 현재 정상 손·무기 접점을 보존. 실제 rig에 필요한 경우에만 제어/리타기팅을 수정한다.
- Aim yaw/pitch는 조작 방향·캐릭터 root·상체 회전·무기/조준 벡터를 일관된 표시 시각으로 생성. ±π 및 360° wrap, 입력 방향 반전, 충전/풀기/취소, 사선 차단/해제, 휘겸 칼집↔손, 담허 지팡이/호리병, 소단 부적/방울의 ownership 변화 처리. 입력 반응성을 유지하고 실제 예측/실발사/소켓/타격 marker 일치. 총괄 pose 평가가 실제 공격 판정 소유자가 되어서는 안 된다. 공식 launch table과 bone sample 차이가 생기면 저작 원천/소켓 재생성 및 headless 판정 parity를 먼저 확인.
- 컷씬/휴식에서는 state/clip/time/대상/gesture/contact intent만 넘기고 공통 sampler/composer를 사용한다. 01 V4의 승인된 주막·기립/활 인계·보행/정지·혼매듭·소등·LowReady·발견 및 전술 카메라 handoff/음향을 유지하면서 모션을 정합한다. `ui2-rest` 내부에 별도의 pose transition 엔진을 새로 두지 않는다. 시선 cue 전환은 대상 또는 회전/weight의 연속적인 변화로 표현; Boolean truthiness로 임의 대상을 급변시키지 않는다. 사용자 승인 없는 다른 장 출발 보행을 추가하지 않는다.
- 사망 방향 다양화(PF-02)·실제 downed hull/ground offset·시체 잔존·외력·부적/화살 등의 실제 의미와 save/reload 보존. 보간된 시각 자세를 물리 collision geometry의 새 정본으로 사용하지 않는다. 카메라/표시 무기·효과·부착물·HP/UI overlay는 해당 렌더 pose와 필요한 한도에서 같은 시각을 사용해 상대적 튐 방지. 실제 world targeting/physics diagnostics는 권위 위치로 구별.

## 4. 원본 모션 및 제작 파이프라인의 품질 계약

런타임이 정상이어도 잘못 제작된 clip은 부자연스러울 수 있다. 실제 출고 GLB의 모든 active clip을 저비용 자동 조사하고, 실패 후보를 원본/저작 단계에서 확인한다. 필요한 변경을 허용하며 정상이면 재사용한다.

- track 시간의 단조성/finite TRS, normalized quaternion/shortest arc, scale/translation 및 hierarchy/본 길이·joint range, loop C0 및 의도된 접합의 속도, sparse channels/binding, dynamic STEP의 의미를 확인. local rotation만으로 최종 외관 판단 금지. actor-root 상대 joint/socket positions 및 world orientation/linear·angular velocity/acceleration을 실제 sampled pose로 검사.
- 재현된 설오 Draw early keys, 휘겸 Draw wrist, 필요한 보행·공격의 peak, 그 외 조사에서 발견한 결함을 원천 clip/IK/retarget/export 단계까지 추적. 의도된 빠른 검술과 활을 잡으러 가는 정상 큰 이동을 구별. 급격한 flip/역꺾임/비정상 bone translation 또는 손이 떨어지는 motion은 원인을 제거하고 데이터 재저작. 전신/얼굴/실루엣/정상 클립의 무관한 수정 금지.
- 수정 자산은 기존 편집 원천/authoring tool과 reproducible export를 갱신하고 최종 GLB/manifest/checksum/소켓·death geometry·foot contact marker를 필요 범위에서 일치시킨다. 기존 무료·권리 검증 원천, HAND-LITE/ FACE-LITE 및 HPX-friendly 규칙 유지. 신규 제작자/agent가 같은 결함을 포함한 GLB를 출고하지 못하도록 SOP와 기존 제작 검수에 작고 빠른 asset continuity gate를 통합. 고해상도 geometry/정밀 손가락/모캡 신규 수급/대규모 전수 재저작이 목표가 아니다.
- 단순 최종 pose 전역 low-pass filter, 일괄 속도 저하, 프레임 삭제, FPS 강제 저하, animation/IK/공격 동작 제거, 가림·카메라 축소, 상시 static pose로 결함을 숨기는 해결책은 반려. 특정 제약/전환의 연속적인 설계나 정상적인 보간은 허용.

## 5. 검수 — 실제 연속성을 증명할 것

기존 AGENTS의 효율적인 기술 검수 원칙을 계승한다. 이번 과제는 객관적인 P0 모션 오류이므로 실제 rig 데이터와 짧은 실제 렌더 검수는 필수이다. 모든 장의 전체 클리어/반복 스크린샷/매 수정마다 브라우저 재실행/모든 기기 조합/거대 별도 하네스는 금지한다.

### 5.1 재현과 단계별 계측
- 먼저 R1 중복 보정 및 R2 fixed-step sample-and-hold를 현재 production 소비자 또는 동일 코드의 실제 GLB fixture에서 수정 전 재현. 실제 01 V4 출발과 조준/평지·경사 이동을 짧게 실행해 사용자 증상과 연결하고, 재현되지 않은 것은 별도 표시. 추가로 발견한 근본 원인도 작은 실패 fixture로 기록한다. 이후 같은 입력·같은 자산/상태에서 수정 전후 비교. 구현 코드가 없는 mock pose를 통과시켜 실제 수정 완료로 보고 금지.
- 최종 renderer에 실제 제출할 root 및 bone/world matrices를 관찰. mixer 직후, 전환, 각 constraint 전후와 최종 제출에서 시간·tick·epoch/clip/phase·constraint owner/weight·contact/aim input을 기록할 수 있어야 한다. 목·머리·골반·몸통·손목·팔꿈치·발·무기/부착 socket 등 대표 관심 노드를 중심으로 원인에 맞춰 좁게 계측. 이상 검출 시 해당 조상/자식과 단계로 좁힌다. 원시 로그/영상은 _local 또는 Actions artifact, 요약 및 필요한 작은 fixture만 Git.
- 단순 최대값 감소나 평균 FPS가 합격 기준이 아니다. 샘플 간격 h를 줄여 연속 운동의 위치/회전 차이와 시간차분(속도/각속도), 급가속/jerk 또는 근방 대비 spike를 평가한다. 부호 반전 q와 -q는 동일 회전; shortest-arc angle = 2 acos(clamp(abs(dot(q1,q2)),0,1)). root-relative/world/parent-local을 구분. 연속 입력의 좌우에서 C0 jump가 남지 않으며 눈에 띄는 비의도적 속도 급변도 해소해야 한다. 모든 실제 충격/정지에 수학적 C1/C2를 강제하지 않는다.
- 고정 입력/동일 상태/동일 history에서 1회와 반복 평가의 결과 일치(기존 1000회 또는 동등한 drift 회귀). 시간에 따른 유효 상태 변화는 별도. 30Hz physical step을 고정한 채 display 30/60/120Hz 및 국소 240Hz에서 동일 시각 비교, 연속 입력·정상 loop/transition에서 sample spacing 감소에 따른 변위 수렴, 60/120Hz에서 physics tick 사이 pose/root가 실제로 진행하는지 확인. frame jitter/15Hz/긴 render stall/0dt·중복 평가 및 중간 frame skip/pause-resume에서도 비의도적 phase jump/중복 이벤트 없음. 정상 정지/Hold를 '변위 0 금지'로 오판하지 않는다. 느린 렌더의 큰 시간 간격에 따른 합법적 이동과 1-frame discontinuity 구분.
- 임계값은 rig scale·시간 간격·모션 유형·물리 입력에 맞춰 정상 reference와 비교하고 사유 기록. 12cm 미만 같은 관대한 단일 전역 상한이나 평균 수치만으로 통과 금지. 사용자가 제보한 10cm 수준 및 R1의 28° 급변을 놓치지 않아야 한다. 동일 입력 전환의 비의도적 중복 변화는 수치 오차 수준이어야 한다. 정상 타격에 큰 변위가 있으면 실제 의도/접점/시간으로 설명; 단순 제외/threshold 완화 금지.

### 5.2 집중 수락 시나리오
| 범주 | 대표 실제 입력 및 필수 수락 |
| --- | --- |
| sustained locomotion | 네 영웅 및 대표 지상 몬스터/NPC: 평지·굴곡·경사, 실제 속도 범위, Walk/Run/Start/Stop/Turn, 반복 위상과 속도 변화·급반전, 접지 유지. 중간 렌더 pose 연속, 발/골반/상체 튐 없음 |
| aim & combat | 설오 360° 양방향 방위/고도 연속 변화와 경계, 충전·Hold·Release·Cancel·사선 차단, 휘겸 발도/검술/도약·다중 타격, 담허/소단 대표 시전·무기/접점. actual marker·소켓 및 예측·실탄/HPX 판정 보존 |
| HPX & death | 일반 점프/낙하/미끄러짐/충격/착지/강제 이동·비행, PF-02 대표 인간형·짐승·비행 시체/저장/후속 외력·attachment. 실제 몸체/피해/이동력/턴·이벤트 동일 |
| rest & cutscene | 실제 01 V4 착석·기립/활 인계·보행·정지·시선·LowReady·전투 handoff, 일반 휴식/대표 대화·저작 컷씬·허공터/미리보기 공통 경로. 실제 이벤트/카메라/오디오와 저장 유지 |
| lifecycle | actor 생성/재사용·model/LOD/culling 복귀·Continue·pause/skip/scene switch·중복 evaluate, 동일 input/history에 렌더 빈도가 결과를 바꾸지 않음. 별도의 fallback runtime이 남지 않음 |
| performance | 동일 실제 대표 맵/배우 수/카메라에서 update/pose CPU, frame p50/p95 및 allocation/GC, 24/48인 대표 밀집 경로(가능한 기존 입력), trajectory preview와 동시 진행 병목. 기존 baseline 대비 비용 증가 근거 및 개선. 필수 물리/AI 계약과 사용자 체감 성능 보호 |

수치 검증은 기존 node/GLB/엔진 테스트 확장 우선. 핵심 불연속 detector가 기준판에서 실제 실패하고 수정판에서 성공하도록 증명. 최종 정식 01 V4/실제 전투 조준·보행, 다른 대표 동작은 실제 렌더 짧은 구간을 연속 프레임/영상으로 독립 확인. 화면 전체의 지연과 개별 bone 불연속을 구별. 저성능 소프트웨어 렌더를 정상속도 실기 측정으로 주장 금지. 미술 취향/전체 게임의 감각 수락만 사용자 플레이에 이관; 발견한 객관 결함은 사용자에게 다시 검수하라며 미해결 완료 처리하지 않는다.

## 6. 구현 전략 및 정리

단계는 가이드이며 자율적으로 최적화 가능하다.
1. 최신 실제 실행 경로/모든 pose writer와 clock/자산·생성기/소비자·테스트 조사, 재현 및 기준 성능 측정. R1/R2/GLB 데이터를 포함해 failure case를 확보하고 원인별 결함 목록을 갱신. 설계 후보 비교(최소 복잡도·연속성·공격/HPX 보존·성능); 구체적인 API/소유권 선택.
2. 공통 sampler/clock/pose/transition/constraint 계약 구현, 설오의 전투·V4·조준에서 end-to-end 검증. 확정된 원인만 반복 패치하는 대신 새로운 공통 구조의 결과로 검증.
3. 현재 다른 영웅/NPC/몬스터/소환 및 나머지 실제 3D 소비자로 이관. 실제 필요한 자산/소켓·제작 도구와 테스트 업데이트. HPX/CTE/기예/카메라/저장 및 휴식·컷씬 회귀.
4. 폐기 가능한 기존 모션 상태/복구/중복 writer/clock/compat flag·도구/테스트/실행 참조 정리. 옛 runtime을 active 3D fallback/feature toggle로 남기지 않는다. migration 및 실제 사용 중인 고유 원천만 보호. 최종 대표 실기 기술 확인, 공식 build, 최신 master/Pages 통합.

주요 조사 경로: `topview/src/{world3d-actors,character-motion,seolo-foot-contact,cutscene-poses,seolo-archery,seolo-hands,seolo-rest-bow,hwigyeom-motion,caster-motion,ui2-rest,cutscene-director,world3d-view,world3d-combat,hpx-world,scene,install}.mjs`, `shared/runtime/main.js`, `topview/assets/characters3d/manifest.json` 및 실제 GLB/제작 원천, 관련 `topview/tests/`. 이 목록은 파일 수정 의무가 아니고 실제 소비자에 따라 조사 범위를 확장한다.

성능: 기존 Three.js/GLB 및 엔진을 유지하는 것이 기본. 적절한 preallocated buffer/immutable snapshot·관심 actor의 pose 평가·안전한 idle/culling 최적화 및 static fast path를 사용. 30Hz 물리·60Hz 화면을 분리하기 위해 전체 skeleton을 모든 physics tick에 평가하거나 고비용 전신 ragdoll/새 physics/worker/animation graph 프레임워크를 일괄 도입할 필요 없음. 과거 프레임 history 전체 저장·매 프레임 대량 clone/JSON/로그·다중 mixer 무조건 추가 금지. 실제 병목을 계측하여 해결; 실효성 있는 더 좋은 방법은 근거와 함께 채택.

## 7. 완료 기준 및 발행

- PF-09 재오픈의 원인이 해결될 때까지 P0 상태 유지. R1~R7 및 추가 발견을 각각 확정/추정/미재현/해결/영향 없는 근거로 기록. 목표는 특정 리스트 체크가 아니라 실제 모션의 연속성. 대표 4인/몬스터/필수 동작 및 actual production path가 실패하면 완료 금지.
- 단일 모션 런타임, 실제 제작 gate 및 SOP 개정, 폐기 코드 정리, HPX/스킬/저장/AI/카메라/기존 연출 계약과 성능 보호. 새로운 규격과 실제 구현을 정본 인덱스·캐릭터 SOP·HPX/컷씬/몬스터 관련 계약에 정합. 이전 보고서의 당시 결과를 지우지 말고 새 후속 결과를 연결.
- 최소 보고: 기준 SHA, 재현 및 단계별 원인, 선택 구조와 버린 대안, 수정 전후 시간 trace/대표 시각 확인·정상 모션과 실패 구분, 회귀 결과(기존 실패/새 실패 분리), 수정한 자산/소켓, 성능 전후/조건, 실제 최신 통합 SHA/Pages 및 남은 한계. 시험을 실행하지 않았거나 대표 경로가 미확인인 경우 명시.
- 독립 worktree, 병행 FACE-LITE/HPX/지도/UI/기예 작업 보호, 비강제 최신 master 통합. source 기반 기존 공식 build 및 native.json/manifest/버전·열린 클라이언트 호환 확인, Pages 성공/정식 공개판 소스 일치·정상 부팅과 수정 대표 기술 동작 최소 확인. 일반/디버그 동작 동일. P0 기술 수락을 완료하지 못했으면 완료/합격으로 보고하거나 배포를 강행하지 않는다.
