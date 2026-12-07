# MOTION-R — Full 3D 모션 런타임 재설계 (P0)

- 2026-12-08 사용자 승인. 상태: **PF-09 재발 / P0 미해결, 재설계 착수 전**. [기존 PLAY-FEEDBACK](WORLD_3D_PLAY_FEEDBACK_20261207_PLAN.ko.md) 및 [세션 B 결과](WORLD_3D_PLAY_FEEDBACK_20261207_SESSION_B.ko.md)는 역사적 근거로 보존한다.
- 독립 조사 기준 master `12584f3733ab9395ab10823788ec64faef778948`, 기획 등록 전 최신 master `7d698788e8f418342fcf013391797fa6c25491b7`. 착수 때 최신 origin/master, 관련 worktree, 실제 정식 실행판을 다시 대조한다.
- 필수 상위 규칙: [AGENTS](../../../AGENTS.md), [인물 제작 SOP](WORLD_3D_CHARACTER_SOP.ko.md) §16~18, [HPX](WORLD_3D_HPX_PLAN.ko.md) §14. 필요한 부분만 기존 [컷씬 SOP](WORLD_3D_CUTSCENE_SOP.ko.md), [01 V4 주막 출정](WORLD_3D_ACT1_TAVERN_DEPARTURE_V4_PLAN.ko.md), [몬스터 제작](../MONSTER_ART_PIPELINE.md), [정식 발행](../RELEASE_OPERATION_GUARD.md)에서 확인한다. 이전 수정계획의 세부 해법은 강제하지 않는다.
- **2026-12-08 실행·검수 경량화:** §5~7의 필수 gate와 종료 조건이 이번 작업의 유일한 추가 수락 목록이다. §2~4의 관찰·설계 예시·조사 후보는 모두 별도 검수 항목이나 전수 작업 지시가 아니다. 기존 SOP의 과거 전수 조합·정상속도 영상·독립 평가 등은 이 과업에 중복 적용하지 않는다. 범위와 품질 기준은 유지하되 증거는 대표 경로로 최소화한다.

## 1. 목적 및 구현 위임

사용자 실제 플레이에서 다양한 모션의 목·머리·팔·손 등이 갑자기 튀었다 돌아오는 결함이 지속된다. 01 주막 출정, 일반 보행, 방위각 조준만의 문제가 아니며 개별 포즈를 임시 수정하여 해결할 범위가 아니다. 기존 세션 B의 일부 개선과 테스트 통과는 전체 시간 연속성의 증거가 아니다.

**최종 목표는 시간적으로 연속되고 일관된 3D 배우의 자세·이동·회전·장비 표현을 생성하는 단일 공통 모션 런타임이다.** 새 캐릭터/몬스터/클립/기예/컷씬을 추가하더라도 같은 종류의 기본 오류가 다시 발생하지 않는 구조로 한다. 의도된 빠른 움직임·짧은 타격·명시된 순간이동은 허용하되, 원치 않는 단일 프레임 점프·떨림·역꺾임·보정 누적·계단형 위상 갱신을 정상으로 취급하지 않는다.

이번 승인 범위에는 공통 런타임의 구조적 교체, 불필요한 기존 코드 폐기, 접지/조준/시선/무기/컷씬 연동의 재설계, 문제 있는 실제 모션 데이터와 제작 경로의 수정이 포함된다. 작은 patch만 하라는 범위 제한은 없다. Codex는 아래 조사 결과 및 제안 외의 근본 원인을 추가로 발굴하고, 더 단순하고 성능이 좋은 구조를 선택·구현·검증할 권한이 있다. 제안된 모듈명, 시간 보간 알고리즘, constraint 방식, 세부 수치, 단계 수는 구현 강제가 아니다. 필수 결과와 경계 계약은 변경할 수 없다. 설계 선택의 근거, 폐기/재사용 범위, 기술적 trade-off를 짧게 기록하고 사용자 재승인 대기로 작업을 멈추지 않는다. 단 별도 게임 디자인·외형·기예/물리 밸런스 변경은 승인하지 않는다.

### 범위
- 실제 Full 3D의 주인공 4인, NPC/동맹, 지상·비행 몬스터, 소환수, 움직이는 장비/부속 배우. 실제 출고 모델/기예 경로를 기준으로 한다. 미래 미제작 콘텐츠를 새로 만드는 과제가 아니다.
- 전투(MOVE/AIM/공격/회복/피격/사망/HPX 이동), 휴식·정비, 01 V4, 저작 인게임 컷씬, 허공터·기예 미리보기, 정식 맵에디터/F5 및 동일 pose를 소비하는 기타 현행 3D 뷰. 실제 소비자를 코드 참조로 확인해 공통 경로로 수렴시킨다(모든 소비자의 별도 브라우저·전수 동작 검수는 불필요). 정적 물체/화면에는 불필요한 skeletal runtime을 만들지 않는다.
- FACE-LITE의 인간 선택 기반 얼굴 조형·바이너리/JSON·GLB bake 계약과 HAND-LITE, 실제 무료/상업 이용 가능 제작 원천, 승인 얼굴·의상·실루엣·텍스처·기존 정상 모션을 보존한다. 얼굴 에디터 카메라/형상 편집의 목적을 모션 시스템에 종속시키거나 별도 전신/외형 재제작을 하지 않는다.

## 2. 독립 조사 근거 — 출발점이지 조사 상한이 아니다

다음은 2026-12-08 독립 조사에서 확인한 사실과 가설이다. 실제 GLB, 레포 내 Three.js r179 및 관련 모듈을 직접 사용한 headless 수치 실험이다. GLB의 Meshopt 애니메이션 payload를 해석하여 원래 관절 계층과 AnimationClip을 구성했다. 전체 production 브라우저/실제 사용자 기기 재현은 아니다. 통제 입력과 합성 지형의 수치이며, 모든 실기 증상의 원인으로 확정하지 않는다. 현재 구현과 차이를 확인하고 §5의 최소 회귀에 재사용한다. 전체 독립 실험을 다시 수행할 의무는 없다.

| ID | 관찰·실험 | 상태 |
| --- | --- | --- |
| R1 | `world3d-actors.mjs:setPose`가 clip 전환 전에 기존 보정이 반영된 bone TRS를 snapshot으로 저장한다. 기존 aim/lowReady 일부만 선행 restore하고, 뒤에서 `restorePose` → mixer → blend 후 foot/상체/aim을 다시 적용한다. 동일 additive 상체/머리 입력으로 Walk→Idle 전환을 실행한 실험에서 blend 직후 변화 0, 보정 재적용 직후 머리 world 27.9956°/local 20.318°, 목 1.3291cm, 오른팔꿈치 3.591cm 변화. | **중복 보정의 재현된 결함** |
| R2 | `shared/runtime/main.js:frame`의 fixed simulation tick → `world3d-actors.mjs:update`의 현재 actorWorld 직접 root 적용 → `character-motion.mjs`의 누적 gait/HPX 시간 기반 위상. 이전/현재 물리 snapshot 사이 표시 보간 없음. 실제 설오 Walk와 30Hz 입력/60Hz pose sampling, 3m/s 통제 조건에서 192개 간격 중 머리 root-relative 변위 0인 간격 96개, 최대 머리 2.61cm, 왼발 18.54cm. Root 자체도 tick마다 약 10cm 이동. | **계단형 샘플링 재현** (3m/s Walk 스트레스 입력, 실제 game gait 자동 선택 전체 재현 아님) |
| R3 | 출고 GLB 원본 인접 key(약 41.7ms): 설오 Draw lowerarm_l local 171.63°, 휘겸 Draw hand_r 136.19°, 휘겸 Slash upperarm_r 77.14°, 설오 Release upperarm_l 46.18°, 소단 Walk lowerarm_r 27.38°. 설오 Draw 0.0417→0.0833s raw pose에서 오른손 root-relative 51.42cm 및 world 152.66°, 왼팔꿈치 world 141.38°. 실제 조준 overlay 이전 값. | **원본 급회전/변위 확인**. 빠른 공격의 의도적 변화와 제작/리타기팅/IK flip을 구분할 것 |
| R4 | 설오/담허/휘겸/소단/사냥개/귀신 GLB의 반복 Walk·Idle 등 endpoint 및 quaternion norm 검사: 영웅들의 loop seam 최대 회전 오차 0.000073° 미만, STEP은 관찰 범위에서 상수 트랙뿐. | loop endpoint 또는 STEP 일괄 변경이 근본 해법이라는 가정은 기각 |
| R5 | `seolo-foot-contact.mjs`의 pelvis lift/reach clamp(-.076~+.032m × scale), 지지발 anchor reset, reach/ground branch, solveLeg의 pole 재선택. 인위적인 굴곡 지형 1.5m/s/60Hz에서 설오 머리 root-relative 최대 3.44cm, 양손 3.83~3.87cm. | 접지 보정의 전신 전달 확인. 최대 10.8cm는 보정 범위 차이의 이론 상한이지 실측 아님 |
| R6 | 일부 attack/cast marker 및 sword ownership 변경 시 blend 생략, 같은 clip에서 phase 점프는 전환 조건에 미포함, `poseNodes`가 일부 주인공 계열에만 생성. aim root heading 직접 적용. HPX time과 performance.now/clip elapsed/scene time 혼용. `ui2-rest.mjs`는 별도 Start/Walk/Idle 선택과 시선 cue의 boolean `||` 선택을 사용. | 추가 코드 취약점. 각각 실제 원인 및 영향은 재현 필요 |
| R7 | 이전 검수는 한 physics tick당 pose 한 번, 일부 손목 최대 변위 <.12m 조건과 전후 최대치 감소, 일부 고정각 Hold/IK에 집중했다. 이로써 10cm 수준의 실제 튐 또는 render/physics 주기 비율 문제를 통과시킬 수 있다. | 검수 기준과 테스트 자극의 결함 |

증거가 지목하는 추가 원인을 자율적으로 조사한다. 아래는 선택형 진단 후보이며 전수 조사를 요구하지 않는다. GPU skinning/행렬 갱신 순서, GLTF binding·sparse track·mixer의 dirty-write 최적화, TRS 복구 및 소유권, Quaternion shortest arc/near antipodal IK, 축/단위/negative scale, dynamic reparent/socket, LOD/culling, rendering submission/pause, input event sampling, trajectory preview CPU 비용/GC·frame stall, 카메라와 배우의 서로 다른 presentation time 등은 현재 결함/실질적인 회귀와 연결되는 경우에만 조사하고 해결한다. 충분한 원인을 확보하면 관련 없는 가설 탐색을 종료한다. GPU/FPS만 탓하거나 수치만으로 결론을 내리지 않는다. 이미 정상인 자산을 이유 없이 변형하지 않는다.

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

## 4. 원본 모션 및 제작 품질

- 기존 조사에서 발견된 설오 Draw, 휘겸 Draw 등 명백한 급변 후보 및 실제 런타임 재현에서 지목된 clip부터 확인한다. root-relative joint/socket의 위치·회전, key/loop 경계와 실제 동작 의미로 빠른 의도적 모션과 결함을 구별한다. 실제 결함이면 해당 원천/IK/retarget/export를 수정하고 최종 GLB·manifest·필요 소켓/marker만 정합한다.
- 신규·수정 clip의 finite TRS, 시간·회전·반복 경계 및 눈에 띄는 관절 급변은 기존 제작 테스트/loader를 활용한 간단한 자동 검사로 보호한다. 필요한 최소 회귀를 기존 도구에 넣는다. 변경하지 않은 전체 GLB/모든 clip을 다시 해석·촬영·재저작할 의무는 없다. 이미 확보한 정상 loop/STEP 검사 결과는 그대로 사용 가능하다. 간단한 일괄 검사도 쉽게 재사용할 수 있을 때만 실시한다.
- 기존 정상 자산·조형·HAND-LITE/FACE-LITE 및 HPX-friendly 계약을 유지한다. 전신/얼굴/모캡 재제작, 전역 low-pass filter, FPS/동작/IK 삭제 또는 축소로 튐을 숨기는 방식은 범위 밖이다.

## 5. 필수 검수 — 네 개 gate만

AGENTS 및 기존 발행 SOP에 따라 **headless/정량 검수를 우선하고, 시각 검수는 최종 대표 장면에 집중한다.** 검수 수단 자체를 새 프로젝트로 만들지 않는다. 다음 네 gate의 실질적 통과가 완료 조건이며, 다른 문서의 검사 목록과 아래 예시를 곱집합으로 전수 실행하지 않는다.

| Gate | 필수 확인 및 최소 증거 |
| --- | --- |
| G1 연속성·합성 | 실제 GLB와 실제 공통 runtime을 쓰는 집중 회귀로 R1 중복 보정 및 R2 물리 tick 사이 sample-and-hold가 기준판에서 실패하고 수정판에서 통과함을 확인. HPX 30Hz/표시 60Hz에서 실제 움직이는 root·gait/pose가 중간 프레임에서도 진행. 동일 state/time/history 반복 평가에 drift 없음. 대표 clip 전환·loop·방향 변경과 stall 또는 재호출을 같은 작은 fixture에 묶는다. |
| G2 실제 자산·소비자·기능 보존 | 지목된 원본 급회전과 새로 발견된 명백한 결함을 판정·해결. 변경 GLB에만 제작/소켓 회귀. 네 영웅의 대표 행동 및 지상/공중 몬스터 등 실제 서로 다른 pose 경로는 기존 headless 검사로 확인. 실제 소비자가 공통 runtime을 사용하고, 관련 HPX/공격 소켓·판정/저장·사망·부착/기존 컷씬 handoff 및 AI/턴 의미가 바뀌지 않음을 기존 관련 테스트와 코드 대조로 확인한다. 다른 모델·스킬·장별 동일 경로를 반복 재검수하지 않는다. |
| G3 실제 화면 | 기능을 모두 이관한 통합판에서 실제 01 V4의 문제 구간 및 실제 전투 보행/방향·조준/충전 전환을 한 번의 묶음 검수로 짧게 확인. 연속 프레임/직접 영상 관찰로 목·머리·팔·손·골반의 비의도적 튐을 확인하며 정지 스샷만으로 대체하지 않는다. 다른 동작·배우는 G1/G2를 기본으로 하며 독자적인 시각 문제를 발견한 경우에만 관련 짧은 구간을 추가 확인한다. |
| G4 통합·발행 | 최종 변경 범위의 집중 테스트와 필요한 타입 검사, 공식 build, 최신 master 통합 및 기존 Pages 워크플로 성공·소스 일치/부팅 확인. 공개판에서 G3 전체를 다시 촬영하지 않고 변경 경로의 최소 확인 또는 해당 증거가 이미 최신 공개판과 일치하면 재사용. |

### 5.1 검수 비용 제한

- G1의 R1/R2 두 재현이 우선이다. 기존 독립 분석 수치와 테스트 fixture를 재사용하고 추가로 실제 문제가 발견된 경우만 작은 회귀를 추가한다. 전체 R1~R7을 매번 별도 브라우저에서 재현하거나 모든 가설의 반증 보고서를 만들지 않는다.
- final pose의 필요한 root-relative/local/world 위치와 최단 원호 회전(정규화한 quaternion의 abs(dot) 사용)을 해당 문제 구간에서 비교한다. 작은 샘플 간격에서 jump가 남는지 확인하고 정상적인 빠른 동작과 구별한다. 30/60Hz 기본, 120/240Hz·jerk·전체 bone trace·각 constraint 단계별 기록은 원인 규명에 필요한 경우만 사용한다. 동일 입력 반복 횟수는 결함을 검출하는 충분한 최소 횟수 또는 기존 테스트를 활용(별도 1,000회 의무 없음). 최대 변위 감소나 12cm 같은 관대한 공통 임계값으로 합격하지 않는다.
- 기존 `topview/tests/{seolo-archery,hpx-m,actor-identity}.test.mjs`의 관련 검사를 우선 사용. 변경 영향에 따라 HPX contact/AI/카메라/rest 등 기존 테스트 파일 또는 테스트 이름만 선택한다. 예: repo root에서 `node --test topview/tests/seolo-archery.test.mjs topview/tests/hpx-m.test.mjs topview/tests/actor-identity.test.mjs`. 실제 변경에 맞게 더 좁거나 넓게 선택할 수 있다. 기존 테스트 명령이 충분하면 새 도구를 만들지 않는다. 새 runtime 회귀가 필요하면 기존 테스트에 작은 case를 추가한다. `npm run verify`는 전체 typecheck/build/full3d를 묶으므로 기본 반복 명령이 아니다.
- G3은 기존 Chromium/Playwright 도구나 실제 렌더 실행 경로를 사용. 필요할 때 수정 전 짧은 실제 화면 재현 1회(이미 유효한 증거가 있으면 생략), 수정이 동결된 후 대표 장면을 묶어 로컬 검수 1회가 기본. 실패하면 실패 구간만 재현·수정·재확인. 브라우저 환경이 불안정하면 기존 headless/다른 사용 가능한 렌더 경로를 먼저 활용하고 G3 미실행이면 미확인으로 보고한다. 같은 SW renderer/비디오 실패를 무한 반복하지 않는다. 전체 장 클리어·전 스테이지/전 캐릭터 실기·PC/모바일/가로세로 matrix·정상속도 영상 제작·캡처 수집·독립 평가 에이전트는 필수 아님. 전체 플레이 감각/미술/실기 FPS의 최종 판단은 사용자에게 맡긴다.
- 성능은 기존 업데이트 경로를 유지하면서 구조적으로 큰 추가 비용(매 프레임 전수 복제/할당/중복 pose·mixer 등)을 피하고 대표 실행 중 명백한 회귀를 확인한다. 기존 측정 수단이 있고 쉽게 비교 가능할 때 짧은 동일 조건 smoke 수치만 남긴다. 24/48인 별도 벤치마크, p50/p95/GC 보고서, 모든 기기 측정, trajectory preview/전체 렌더 최적화는 실제 병목 증거가 있을 때만. P0와 무관한 성능 튜닝을 새 완료 gate로 만들지 않는다.

## 6. 장기 작업 실행 지침 — 작고 완결된 단계

목표/비목표, 검증 증거, 단계별 진행, 진척 없는 반복 종료는 OpenAI의 [장기 작업 가이드](https://developers.openai.com/blog/run-long-horizon-tasks-with-codex) 및 [Goals 가이드](https://developers.openai.com/cookbook/examples/codex/using_goals_in_codex)의 원칙을 따른다. 이 문서가 spec 및 실행계획이며 별도의 Prompt/Plan/Implement 문서, guard FSM, 검사 대시보드, 다중 에이전트 조직을 요구하지 않는다.

| 단계 | 산출물 | 단계 완료 기준 |
| --- | --- | --- |
| M1 원인·구조 | 실제 소스/소비자 확인, 최소 실패 재현, 선택한 공통 구조 | R1/R2 재현 확보 또는 기존 재현의 유효성 대조. 다음 구현을 결정할 만큼 조사했으면 즉시 코드 작업. |
| M2 구현 | 단일 pose/clock/transition/constraint runtime 및 소비자 이관, 문제 자산 수정·구 runtime 정리 | G1 통과, G2의 관련 headless 검사 통과. 실제 필수 기능/HPX 보존. |
| M3 마감·출시 | 검수·수정 동결, 기존 빌드 및 master/Pages | G3/G4 통과. 발견한 실제 새 결함만 수정한 뒤 실패했던 gate 재확인. |

- 최초에 실행할 소수 테스트 명령과 현재 단계만 짧게 정한다. 각 단계에 필요한 가벼운 검수를 통과하고 다음 단계로 진행(필수 실패는 해당 부분을 고친다). M1부터 모든 최종 테스트를 실행하지 않는다. 단계별로 동일한 Markdown 결과/진행 기록에 완료, 다음 행동, 중요한 결정, 검증 명령/결과, blocker만 갱신한다. 계획에 대한 재계획, 설계 후보의 반복 비교, 중복 문서·보고서 작성 금지. Codex가 더 단순한 구조를 선택하고 구현·이관·마감까지 자율 수행한다.
- **진척 기준:** 같은 실패/가설에 실질적인 새 증거 없이 두 차례 연속 시도했으면 같은 접근을 중단하고 원인/방법을 바꾼다. 반복 검사만 하지 말고 더 작은 입력·직접 코드/실패 로그를 이용한다. 별도 실효적 해결 경로가 남으면 계속 진행. 합리적 실행 경로가 없거나 필수 환경/자산/권한이 실제로 차단되면 완료로 위장하지 않고 현재 worktree/커밋 및 증거를 보존하고 BLOCKED로 종료(시도·미충족 gate·다음에 필요한 조치만 명시). 시간·예산 소진은 합격이 아니다.
- 비용이 큰 빌드/렌더/프로세스는 기존 명령의 합리적 정상 소요에 맞춰 유한한 대기와 진척 확인을 적용한다. 출력/진척이 없으면 상태 및 로그를 확인하고 필요시 정리한다. 정상 실행 중인 빌드를 임의로 중단하지 않는다. Pages 기존 CI가 처리하는 검사나 최신 SHA에서 이미 통과한 결과를 이유 없이 다시 실행하지 않는다.
- 기존 알려진 실패는 저장된 기준 증거와 현재 변경 영향을 확인해 구별. 관련 없고 기존에 발생했던 실패는 기록하고 진행한다. 새로운 오류·저장 손상·P0 및 필수 gate 실패는 해결하거나 명확히 BLOCKED. 무관한 레거시 실패를 전부 수정할 의무는 없다.
- 주요 조사 경로: `topview/src/{world3d-actors,character-motion,seolo-foot-contact,cutscene-poses,seolo-archery,seolo-rest-bow,hwigyeom-motion,ui2-rest,world3d-view,world3d-combat,hpx-world}.mjs`, `shared/runtime/main.js`, 실제 GLB/manifest 및 관련 테스트. 실제 호출 그래프를 따라 필요한 부분만 읽는다. 기존 자산/코드 재사용과 폐기 대상 확인은 실제 소비자/저장/발행 계약 중심.

## 7. 종료 조건 (Definition of done)

1. 공통 모션 런타임이 실제 모든 대상 소비자에 적용되고 R1/R2 및 확인된 관련 P0 결함이 제거됐다. 변경 자산의 명백한 원본 결함을 해결했으며 기존 물리·기예·저장·미술/연출 계약과 기존 정상 모션을 보존했다. 실행되는 구 runtime이 병존하지 않는다.
2. §5의 G1~G4가 통과했다. 관련 새 회귀/객관적 기본 오류/저장 손상 없음. 추가 검수 후보나 미술/밸런스/실기 감각상의 선택 개선은 종료를 막지 않는다.
3. 최신 master 통합, 기존 공식 `npm run build` 및 Pages 검증 성공/공개판 확인. 공식 발행 자산·열린 클라이언트 호환, 독립 worktree 및 병행 작업 보호, 정본의 필요한 변경을 계승한다.

**위 조건이 만족되면 즉시 작업을 종료한다.** 선택 검수·추가 최적화·새 요구사항을 찾아서 확대하지 않는다. 최종 보고서는 짧게: 선택 구조/주요 원인, G1~G4의 명령과 실제 증거(전후 대표 수치 포함), 변경 자산/남은 한계, master SHA/Pages 상태. 미실행·기준 실패·BLOCKED를 구별하며 원시 영상/로그는 기존 로컬/Actions 보관 원칙 적용. 과거 성공 기록을 덮지 않는다. 사용자 플레이로 추가 객관적 결함이 재발하면 다음 작업의 근거로 다룬다.
