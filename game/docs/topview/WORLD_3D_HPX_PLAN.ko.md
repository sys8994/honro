# HONRO HPX — 3D 운동·접촉·전투 물리

[HPX-RE · 자유낙하·투사체·공통 힘](#hpx16)과 [실측 보고서](../genesis/HPX_RE_REPORT.ko.md)가 이전 낙하 비율·물질탄 정량 기준에 우선한다. SKILL-R 후속 콘텐츠의 범위는 §16.4~5에서 구분한다.

> **2026-12-08 후속 승인 — 구현 대기:** [CTRL](WORLD_3D_CONTROL_STYLE_PLAN.ko.md)의 조작 컨텍스트가 §4/§13 등 입력 조항에 우선한다. 전술형 MOVE Space 점프/AIM 기존 충전, 현장형 직접·V 전술 Space 점프(phase 무관), Ctrl 단독 점프 금지. 실제 점프·충돌·이동 비용·HPX는 그대로. [STANCE](WORLD_3D_COMBAT_STANCE_PLAN.ko.md)의 설오 이동력 결손 등 전투 비용은 실제 엔진과 연결. 기존 HUD 변경 금지 범위에서 임시 태세 버튼·상단 문구·이동력 결손 표현만 예외, UI-4 보류.

30Hz로 실제 월드 지형·몸체를 적분하는 현재 설계다. 물성 및 화살·점프·형기혼 수치는 [현행 물성표](WORLD_3D_HPX_PARAMETERS_V1.ko.md), 실제 플레이 및 구현 차이는 [검수 기록](WORLD_3D_HPX_REPORT.ko.md)에 있다. HPX-R/R2/M, CTE-Q 및 캐릭터 제작 계약을 합쳤다. [개정 원문](https://github.com/sys8994/honro/blob/d7370875e8929c6147f3e303da137ccb977ddfe8/game/docs/topview/WORLD_3D_HPX_PLAN.ko.md)

## 1. 사용자 확정 사항

- 모든 실제 배우(아군/적군/중립/NPC/소환귀/시체)는 유한 양의 질량 또는 명시적 고정 몸체를 갖는다. 질량·재질 마찰·배우/장비 접지력·기예 충격량으로 이동/미끄러짐/넉백 차이를 자연스럽게 만든다. 생존/HP/행동권과 물리적 존재를 구분. 혼령 공격은 실제 적중 사건에서 등록된 충격량을 전달한다. 효과 객체에는 동적 질량을 만들지 않는다.
- 경사각을 물리 법칙으로 하드코딩하여 상/하향 이동을 차단하지 않는다. 접촉의 마찰·추진·중력으로 결정. 지지면을 잃으면 자유낙하한다. 일반 점프와 입력은 §4와 §13의 규격을 사용한다. 낮은 각도에서도 낮은 마찰이면 미끄러진다.
- 일반 자발 이동의 유닛 간 비충돌은 §5.2 최신 승인 규격이다. 실제 물리 접촉 restitution e=0(법선 상대속도 비탄성, 영구 결합 아님). 법선 방향에서는 접촉면에 들어가는 성분만 제거하고 접촉면에서 벗어나는 속도는 보존한다. 실제 신규 정적 지지면 충돌에는 §5의 접선 마찰 충격량도 적용한다. 모든 공격은 실제 XYZ 방향. 폭발에 의해 뜨는 것은 자연스러운 결과. 연폭호의 충격량 field 원점은 실제 폭발 원점보다 낮게 offset; 별도 upward push나 forced airborne를 만들지 않는다.
- 공격 스킬의 기존 피해/형·기·혼/치명/관통/차폐/유도/비행 경로 등 보존. 설오 물리 화살은 §16.3의 실제 상대속도와 환산질량에 따른 impulse, 관통하면 일부 유효 충격량만 전달하고 잔여 예산 감소, 종결 명중은 잔여 전부 전달. **관통 후 속력/탄도/예상 궤적을 바꾸지 않는다.** 호리병은 직접 충돌 J=0, 실제 기폭만 방사형 J. 담허 지팡이 대부분 J=0(기파/원호파 소량). 휘겸 검술 방사형, 검기 방향성, 도약/돌격 적당히 강함, 연참 J=0. 소단의 실제 혼행에는 내적으로 보정된 충격량을 적용하고, 주박 및 OP01 잔부의 J는 0으로 유지한다. 의도된 당김/유인 등은 공통 힘/운동 목표로 표현.
- 공중 배우는 지상 마찰 없음. 비행 제어력(중력 보상, spring-damper)으로 목표 위치 복귀, 사망 순간 모든 능동 제어 해제. 치명타의 J는 사망하더라도 적용되며 XYZ 운동을 지속. 박힌 화살은 기존 부착 애니메이션과 함께 실제 몸체를 따라간다.
- 모든 도달 가능한 기예·몬스터·배우에 명시적인 프로필을 부여한다. 기준 사례부터 역산하고 등록부 누락 없이 정책과 값을 검증한다. SP/통달/장비 변경이 공통 물성으로 연결되도록 하되 신상품/전체 성장체계 재기획은 불필요.
- 행동·투사체/실제 공격 사건 및 유의미한 모션이 끝난 뒤 약 1초 관찰하고 턴 종료. 미세한 미끄러짐/진동으로 턴이 지연되거나 영원히 멈추지 않게 한다. 실제 낙하/착지·피해는 생략 금지.

## 2. 구현 소유권

| 대상 | 실행 경로 |
|---|---|
| 실제 운동과 몸체 상태 | `topview/src/hpx-world.mjs`, `topview/src/hpx-*.mjs`, 엔진의 물리 어댑터. 월드 좌표·속도·지지·정착·사인은 이 경로가 소유한다. |
| 지형과 콜라이더 | `world3d-collision.mjs`, `topview/src/cte/`의 절대 고도·지지·고체 표면. 저작·AI 이동의 허용성 검사와 실제 몸체 접촉을 구분한다. |
| 실탄·미리보기·확정 타격 | `world3d-combat.mjs`, `world3d-projectiles.mjs`, `hpx-attacks.mjs` 및 `shared/engine/src/spatialPolicy.ts`. 기존 치명·관통·차폐·유도·대상 자격을 유지한다. |
| 실제 방어·성장·보상 | `shared/engine/src/existence.ts`, 장비·기여도 등록부. 첫 명중과 파생·후속 환경 피해의 기여 귀속을 구분한다. |
| 모델과 자세 | `world3d-actors.mjs`, [캐릭터 SOP](WORLD_3D_CHARACTER_SOP.ko.md). 렌더 자세 보정은 권위 있는 충돌과 부착 좌표를 바꾸지 않는다. |

## 3. 모델 및 단위

월드 XY 수평, Z 위, m/s/kg/N/N·s/J. g=(0,0,-9.81)m/s², 기존 world gravity/drag/wind 정책 보존; 자유 운동은 기존 integrateWorld의 정확한 상수 힘+linear drag 해를 재사용. Three XZY 변환 및 legacy scale은 경계에서만. 물리 body는 회전/토크 없는 capsule(또는 기존 복합 hitbox와 분리된 최소 locomotion envelope), 위치 r·속도 v·mass·contact·motion target·provenance·sleep·revision. Actor pose origin=발점, COM offset은 실제 body 크기에서 유도; 렌더/피격/카메라/AI/저장 모두 동일 world state. legacy u.x/y는 필요 시 동기화하되 역으로 HPX Z를 덮지 않는다. 실제 hitbox envelope와 지형 이동 hull은 용도 분리, 양쪽 연속 충돌 및 천장/head clearance 확보.

공통 API 개념: body 등록/제거/명시 teleport, applyForce(id,F), applyImpulse(id,J,source), setMotionTarget(id,target), step(dt), readPose, contact/impact event. 스킬이 position/velocity를 직접 조작 금지. 데이터/API 실제 이름은 기존 모듈에 맞춰 최소화. 정적 지형/고정 구조물 invMass=0, 동적 양의 mass. 캐릭터와 투사체의 차이는 collision mask, 힘/제어 입력 및 contact response 정책이지 서로 다른 운동 법칙이 아니다. 투사체 해석적 비행/반사/유도는 유지하고 접촉에서 공통 impulse 이벤트 연결. 게임적 유효 충격량은 실제 질량의 운동량 보존 주장 아님.

## 4. 접촉, 마찰, 보행, 점프

**2026-12-18 PLAY-FEEDBACK:** [보행·제동 검수](WORLD_3D_PLAY_FEEDBACK_20261218_PLAN.ko.md#5-구현과-검수-결과). 일반 지상 배우의 목표 보행·제동·정지는 동일한 HPX 접촉에서 유한 발 추진력으로 계산한다. 아래는 실제 적용 계약이다.

1. 접촉은 unilateral: Jn≥0. 외력/중력 반영 후 v*=v+J/m, static surface의 법선 응답은 v'=v*−min(0,v*·n)n. 접촉에서 벗어나는 성분 유지. 신규 정적 지지면 충돌의 접선 마찰은 §5에서 추가 해결한다. 지속 접촉 N/m≈max(0,−g·n) (평면 정지 기준), 실제 여러 contact의 정상 충격량 기반 마찰 예산. convex crest에서 N<0이면 붙잡지 않고 이탈, 지면 snap은 아주 작은 수치 오차 보정만.
2. 접선 성분 g∥=g−(g·n)n. 정지마찰 한계 |Jt|≤μs Jn, 운동마찰 방향은 접선 상대 운동 반대, 크기 μk Jn 이하(이번 step에 정지할 만큼이면 더 적용하지 않음). 평면 정지 한계 θ=atan(μs). 재질·actor·장비 곱의 μeff. static 가능 시 정지, 아니면 자연 미끄러짐. ground contact의 gravity/motor/마찰을 각각 중복 적용하지 않는다.
3. 자발 지상 motor는 목표 속도를 실제 지지면에 투영한다. 접선 중력 보상과 목표 속도 응답 `1−exp(−dt/τ)`를 하나의 충격량으로 합쳐 적용하며 τ=.10/ln(20)s다. 가속 한도는 `min(8×배우 accel, g×n_z⁴×μs_eff×(1+5×min(1,2×μs_eff)))`다. 정상 지지력에 각도에 따른 발 추진 레버리지와 유효 재질 그립을 함께 반영한다. 마찰 상수와 수동 Coulomb 운동은 같은 절의 수동 정지 한계를 그대로 쓴다. 능동 한도가 중력을 감당하지 못하는 접촉에서는 가속이 포화되어 실제 미끄러짐이 이어진다. 이동 경로와 능동 정지 가능성도 같은 가용 힘과 접선 중력의 차이를 사용한다. 경로에서는 지지면 위의 재출발과 방향 전환을 위해 배우 기본 가속과 가용 힘의 절반 중 작은 값을 남겨 둔다.
4. 피격 직후 능동 이동은 짧게 중단(파라미터 v1의 recoil recovery). 수동 마찰과 몸체 접촉이 감속 담당. 회복 이후 자세 유지/브레이크는 같은 contact budget 안에서 적용. 정지 마찰 가능하면 실제 정지. 위험 경사면에서 원하는 위치로 강제 복귀/벽 생성/속도 0 강제 금지. ground target position spring은 불필요; 지면에서 작은 속도/제어 입력으로 브레이크. 피격 전 AI 목표를 순간 복원하지 않음. 이동력 0도 자세 유지/수동 운동 가능.
5. 일반 점프는 이동 모드의 Space 입력으로 접촉한 보행 몸체에서 시작하는 것이 승인 규격이다. 조준 Space는 충전·발사에만 사용하며 Ctrl+드래그 카메라는 유지한다. 반복 입력·이중 점프를 막고 전투에서만 허용한다. 수평 관성을 유지하고 공중 조향은 구매한 수평 이동 및 제어 한도 안에서 해결한다. 초기 수직 속도는 √(2gH), 일반 H는 물성표의 1.20 적용값을 사용한다. 천장·턱·다리 상하의 충돌 표면과 실제 통과 여유를 검사한다. 기존 HUD 배치·표시·스타일은 이 입력 변경의 범위 밖이다. 운영판 Ctrl 차이는 §13에 기록한다.
6. 하향 cliff/bridge edge/void 지지 상실 시 자유 운동. 상향 장애물은 실제 geometry 접촉. 물/맵 밖의 처리: 기존 playable boundary 유지(가상 actor-only contact), 깊은 물/바닥 없는 void는 명시적 환경 실패/구조/사망 정책으로 종료, hidden wall로 일반 절벽을 차단 금지. 수영/유체는 이번 범위 밖. shallow water·bridge·floor/ceiling은 실제 접촉. actor support와 물리 충돌, spawn validator의 landable을 구분.
7. 턴 이동력: 자발적 motor의 이동만 기존 canonical stride/movement budget으로 소비. 점프 기동 비용 및 허용 수평 이동 예산 명시(§v1), free fall·knockback·gravity slip은 무료; 관성 강제 정지 금지. 이동력 0에서 motor 목표 0/브레이크, 계속 중력 적용. 기존 휘겸 기예의 유료 이동/착지·후속 공격, 장비 환급의 의미 보존.

지상 waypoint와 남은 이동 예산에는 각각 4×motor response와 6×motor response의 접근 제동을 적용한다. 실제 전체 dt로 주문하고 도달한 발점과 지지면을 확인한다. 자발 보행에서 생긴 관성은 입력 해제 후에도 같은 유한 motor로 제동하며 실제 수평거리의 이동력을 계속 청구한다. 외력·점프/비행·free 기예 및 돌격은 보행 소유권을 해제한다. 실제 이음면에서 한 스텝의 자유낙하 범위 내로 짧게 이격되면 기존 보행의 제동 책임만 이어받고 실제 접촉 전까지 지상 motor와 제동 비용을 적용하지 않는다. 지지면이 그 범위를 벗어나면 기존 낙하로 진행한다. 능동 제동이 사면 운동을 줄이지 못하는 구간의 밀림에는 제동 이동력을 청구하지 않는다. 2026-12-06의 .304m/path/hound fixture는 수정 전 최종 목표를 .2714m 지나쳤고, 최종 경사 제동 보완 후 실제 이동 .299230735m와 청구 거리 .299230735m가 일치했으며 정지 오차는 +.004769m였다. 정상 속도 시각 검수는 별도다.

2026-12-06 공통 접지력은 저작 grip×1.30으로 한 번 합성한다. 실제 S01/S04/S06/S13/S15 돌격의 비행과 착지 회복은 추가 ×1.50을 사용한다. 착지 후에는 이 마찰로 제동하며 지상 quiet .25s, abort, 다른 행동 또는 사망에서 일반 grip으로 복원한다. 재질별 μs/μk와 상한, 일반 점프 H×1.20, 공격 J×.50의 기존 합성은 각 담당 원천에서 유지한다.

## 5. 충돌과 물리 피해

- 충돌 탐색: 기존 4m spatial buckets 및 swept sphere/actor capsule/shape 재사용. 실제 몸체 lower/upper/중간 sweep 또는 정확한 capsule sweep의 적합성 검증, 천장/좁은 기둥/빠른 낙하 누락 금지. actor-pair는 움직이는 actor의 국소 broadphase(초기 24/48인에서 cheap AABB pair도 실측 허용), relative sweep/최초 TOI. 정적·동적을 같은 contact response에 연결. 시작 overlap/depenetration은 수치 보정만, 그 보정 에너지는 damage 아님.
- 일반 collision e=0. 접근할 때만 상대 normal speed vn<0, j=−(1+e)vn/(invMassA+invMassB), vA+=j*n*invMassA, vB−=j*n*invMassB (n은 B→A). 지형은 invMass=0. 벽·천장 및 §5.2에서 허용된 배우 간 실제 접촉은 접선 속도를 보존한다. 실제 신규 정적 지지면 충돌은 HPX-LANDING 접선 충격량을 적용한 뒤 지속 접촉 운동마찰을 계산한다. 다중 접촉은 작은 bounded sequential solve(4~8회의 제한된 반복 범위), same-contact warm start/epsilon/순서 안정화. time-of-impact에서 속도 변경 후 잔여 시간 재계산. 단순 projectile reflection은 기존 특수 정책(e≠0 또는 마법 제어) 유지.
- 에너지 손실: static ΔE=0.5m*vn². 동적 pair ΔE=0.5*reducedMass*vn² (e=0). 각 배우 부담 ΔEi=0.5*j²/m_i, 합이 ΔE. 동일 collision event의 에너지 중복 계상 금지. persistent support/motor/friction/수치적 seam correction은 피해 제외. 정당한 별도 재충돌은 새 사건(0.3s 공통 피해 무효화 같은 old cooldown 제거). 같은 사건 다중 contact/iteration은 하나의 에너지 ledger로 계산.
- HPX-RE 피해는 §16.2의 실제 손실량을 사용한다. ε=ΔEi/mᵢ는 기록과 안전 판정에, Q=mᵢ max(0, ε−39.24)는 절대 피해에 사용한다. D=round(.015 Q / √(1+Q/12000) × impactDamageScale). 기존 허용 돌격 착지는 문턱 +20 J/kg와 피해 ×.5를 적용한다. 기본 방호/armor가 동일 기준을 무효화하지 않도록 environmental damage의 명확한 bypass/기존 서사 보호 예외만, 일반 방어 패시브와 중복 감소 금지. HP 감소/사망/보상은 기존 hurt/quest/reward API 연동, post mitigation 최종 정책 확인. 스킬 direct damage에 같은 화살-배우 접촉의 에너지 피해를 추가하지 않는다. 별도의 후속 지형/배우 충돌에만 추가 physical damage. intentional rush 착지/무적 스킬은 명시된 보호 정책이 있을 때만 tolerance/scale로 적용, 일괄 면제 금지.
- 곡면 세분 triangle의 내부 seam은 connected patch/접촉 지속성으로 처리. 실제 sharp bend·벽·새 착지는 별도 충격. 접촉 normal은 물리 geometry, 임의 렌더 normal 사용 금지. 12m 자유낙하→60° 사면→마찰 후 수평면 사례의 속도·에너지·피해를 해석값과 비교.

가속된 몸체의 접촉은 chord 오차가 skin .001m의 1/4 이하인 국소 궤적 구간에서 실제 finite triangle/edge/vertex를 다시 sweep한다. 무한 접촉 평면으로 TOI만 보정하지 않는다. actor-pair도 같은 실제 상대 궤적의 국소 capsule sweep을 사용한다. separation은 다른 실제 고체까지 sweep하여 허용 범위로 제한하고, 이미 접지한 발은 기존 지지면의 허용 반공간과 같은 finite floor의 반력을 함께 푼다. 상체가 교량 가장자리의 아래쪽에 닿아 발을 지표 아래로 밀어 넣는 경우를 이 접촉 제약으로 처리한다. 지원 높이 허용오차는 기존 .004m다.

### 5.1 HPX-LANDING — 신규 지지면 충돌의 접선 마찰 (2026-12-07)

회전 없는 기존 body, e=0, 실제 finite swept contact/TOI 및 현재 `frictionAt`(재질, grip)을 사용한다. 실제 신규 정적 지지면 접근 충돌에서 vn=dot(v⁻,n)<0, Jn=−m*vn, vt=v⁻−vn*n. m*|vt|≤μs_eff*Jn이면 Jt=−m*vt다. 그 외에는 Jt=−min(μk_eff*Jn,m*|vt|)*normalize(vt)이며 vt=0이면 Jt=0이다. v⁺=v⁻+(Jn*n+Jt)/m이며 접선 속도를 역전하거나 에너지를 주입하지 않는다. 법선 손실에만 §16.2를 적용한다. 접선 소산 에너지는 별도로 기록한다.

`hpx-body.mjs`는 충돌 지점에서 발을 받치는 유한 표면과 sweep 법선이 일치할 때 `supportContactImpulse`를 적용한다. 독립 body step, 월드 접촉, 돌격 착지와 AI 단차 도약의 착지 예측에서 같은 응답을 사용한다. 월드와 독립 step의 TOI 반복은 같은 충돌의 접선 예산을 한 번 사용한다. 지속 지지, 거의 같은 방향의 인접 면, 겹침 분리, 반복 법선 보정은 그 예산을 쓰지 않는다. 기존 motor·재질·grip과 지속 접촉으로 급경사·저마찰의 하향 미끄러짐을 계산한다. 충돌 기록의 `impulse`와 `energy`는 기존 법선량이며 새 지지면에서는 `tangentImpulse`(N·s, XYZ)와 `tangentEnergyLoss`(J/kg)를 함께 기록한다. 저장 버전은 1이다. [실행계획](WORLD_3D_HPX_LANDING_PLAN.ko.md) · [구현과 전후 실측](WORLD_3D_HPX_REPORT.ko.md#hpx-landing--2026-12-07)

### 5.2 HPX 일반 이동 유닛 비충돌 — 2026-12-07 사용자 승인 및 세션 A 구현

[PLAY-FEEDBACK 세션 A2](WORLD_3D_PLAY_FEEDBACK_20261207_PLAN.ko.md#a2-hpx-일반-이동-비충돌-pf-08-a1-뒤). 일반 자발 이동(보행/달리기, 능동 일반 점프·비행 포함)에서 진영과 관계없이 유닛 간 물리 충돌을 적용하지 않는다. 지나가기/교차/일시 겹침을 허용하며 상대 이동·충격량·피해·추가 이동력 소모·정지 후 강제 overlap 분리를 발생시키지 않는다. AI의 이동 후보/route에도 동일한 mask 적용, 전술적 간격은 soft 선호만. 단순 질량 상향/무한 질량 장벽/밀기 전술은 채택하지 않는다.

실제 지형·벽·교량·나무/바위/고정 장식물과 물리 지지 및 충돌은 유지한다. 실제 외력/넉백/강제 낙하/견인 및 명시 공격 돌진·도약에 대한 승인된 충돌과 피해/형기혼/질량/충격량은 유지. 운동 원인으로 pair를 구별하고 일반 보행 모터가 접촉마다 반복적으로 상대에게 J를 공급하지 않게 한다. 겹친 상태에서 외력 시작 시 가짜 분리 에너지·텔레포트 금지. attack hull, projectile/근접 적중, 시체 비차단과 별개. 이 예외가 §1/4/5/R3의 일반 actor-pair 접촉보다 우선한다. 사망 orientation/실제 downed 형상은 MOTION 세션 소유.

## 6. 공격 impulse 정책

- 공통 event profile: none/directional/radial/attract/physical-contact. 물질탄은 §16.3의 환산질량과 접근 상대속도를 사용한다. instantaneous velocity from hit.velocity 또는 실제 궤적의 해당 t 계산. 판정이 방향성 검기·beam이면 실제 전개 방향과 정해진 J0. radial J=J0*max(1−d/R,0)*unit(COM−origin), d는 actual 3D 거리. source=center 또는 hit/impact/actor COM 등 명시. origin offset은 field 좌표만 이동하고 피해 판정·이펙트 중심은 그대로. r=0/singular일 때 deterministic 방향(실제 입사 방향/시전자→대상) 또는 0. 기존 hit target/friendly fire/occlusion/existence/방호 승인 기준 안에서 J 적용; damage eligibility와 impulse eligibility를 명시 분리(무효·소환·보호대상에 accidental push 금지).
- A02 pass-through transfer η=.15씩 남은 예산에서 소비; terminal eligible actor residual 100%; wall termination 소진. 실제 speed/drag/trajectory 그대로. A12 return, chain, split, child, volley는 profile 별로 예산 재분배. 유도/분열이 생성하는 기운은 마법적 입력, 폐쇄계 운동량 보존 아님. 최초 명중과 파생 타격의 동일 event 중복 금지.
- M13 낮은 impulse origin Δz=-0.65m 초기; R은 실제 해당 폭발 범위, COM에서 방향·거리 계산; origin을 지면 아래로 옮겨 가짜 차폐가 발생하지 않게 차폐는 원래 실제 폭발 origin을 이용한다. 폭발 중심보다 위쪽/가까운 표적이 자연스럽게 뜨게 한다. 여러 폭발의 J budget 분배, 동일 캐릭터 중첩 규칙/상한 v1. 호리병/진목의 충돌 자체 J=0. 빙호·반탄파·회귀·형기혼 기예의 특수 반사·투과 유지. M05 천뢰는 실제 낙뢰 contact 위치와 차폐, 작은 J; 자동 폭발 generic push 제거.
- 휘겸 기본 검술은 시전자 COM 기준 outward, 연참 J=0(콤보 보존). 견인참은 inward impulse/제한 힘, 기존 시전 조건/후속 베기 보존; 유인진목/오방봉진은 intended control target/force. 도약참·파산격·쇄진돌격은 body m*v 및 공통 contact, 필요 시 기예 효과 J를 분리하고 같은 몸체 접촉에서 이중 impulse 금지. 돌격 경로의 수동/능동 contact를 모두 반영, 예측 궤적에 새 동역학 적용. 기술 고유 이동(순간이동/공중 조작) 외의 위치 강제 이동 제거.
- **견인참 S10 개정 (2026-12-17 사용자 결정, 위 inward·후속 베기·서사 보스 제외 조항을 대체):** 위치 이동(body.pull)·후속 베기·`pullImmune` 폐지. 피격 순간 검기 속도의 반대 방향(B안)으로 속도와 무관한 일정 J0=1350(`hpx-attacks.mjs` `S10_PULL_IMPULSE`, 2차 사용자 기준 "멧돼지 4~7m"), 경지마다 +4%(`S10_PULL_GROWTH`), 충전 세기 ×0.9~1.1(`s10PullCharge`), 형기혼 결합·장비 보정은 공통 경로. 하강 중 맞힌 검기는 대상을 띄워 당기고 상승 중 맞힌 검기는 지면에 눌러 마찰이 커진다. 보스·거대 몬스터 예외 없음(질량·접지력이 결정, 평지 7.5m 실측: 155kg 1경지 약 6m·8경지 발치 도달, 300kg 2.5~4.4m, 2200kg 사실상 0). 가벼운 몸이 시전자를 지나쳐 날아가지 않도록 적용 J는 대상 지면의 운동마찰로 시전자 발치까지 미끄러지는 값을 상한(`bladePullArrival`); 사이의 낭떠러지는 그대로 떨어진다. 피해 43→30. VFX `bladeHook`(검기 갈고리+먹 견인줄, 대상 추종). 회귀: `topview/tests/hwigyeom-pull.test.mjs`.
- 동일 정책이 아군/적군/NPC 및 실제 몬스터 공격에 적용. 일반 actor pair 물리 충돌은 팀에 무관하나 물리 피해/공헌도/퀘스트 보호 정책을 명시. 기존 A05 shove chain은 일반 접촉 전달·에너지 피해로 대체, 별도 18% 추가 피해/70% 속도 전달 없음. 기존 HWD02 예고/인터럽트 유지, enemyPush의 고정 안전거리 이동은 공통 J. 약한 경사/절벽에서 더 위험해지는 것을 허용하되 보호 대상/튜토리얼/서사 진행 검수.
- 피격 처리의 순서: 결정론적 hit event snapshot → 기존 direct damage/defense/quest adjudication → 승인된 J 적용(사망이어도 body 유효) → 비행/보행 능동 제어 제거 여부 → 후속 물리 적분/충돌. 사망한 body가 현재 hit에 반응할 수 있어야 하고 이후 일반 공격 표적/충돌 정책과 분리한다. corpse는 사망 순간부터 생존 배우의 이동/경로를 막지 않는 mask로 전환하고, 실제 몸체/사망 포즈/화살 부착은 전장 종료까지 유지한다. 일반 시체 fade/destroy/reclaim 금지(§12 R7). HP=0으로 미리 삭제/초기 위치에 고정 금지.
- source(attackId/shot/owner/allegiance/skill) 및 causal motion chain은 실제 J와 충돌 전달에 전파, 스스로 안정화/능동 이동 시작/다른 원인 takeover 시 종료. 복수 원인에서 최근 유의미한 충격/기여량으로 결정, deterministic. 물리 낙사/연쇄 kill·XP/기여도는 공격자 기록. 반복 reward/환경 피해 중복 방지. 직접 환경 추락은 owner 없음.

## 7. 공중 객체

- 생존 중 비행 제어 Fflight=−mg−mω²(r−rtarget)−2mζω(v−vtarget). ζ≈1, ω 및 유한 최대 control acceleration은 v1. 3축 동일 식, 지형 CCD 적용. 타겟은 현재 AI의 계획 pose이며 장애물과 겹치지 않게 수정, 무한히 벽을 밀지 않음. Ground traction 없음. 공기 저항은 existing projectile/actor profile만. alive/flight controller와 legacy fixed 분리. AI 이동도 실제 target/force, 위치 즉시 변경 금지.
- 사망 시 k=c=중력보상=0, gravityScale=1인 실제 body는 자유낙하. 기존 hit에서 받은 XYZ 속도/J 유지. 박힌 화살은 actor local attachment 유지; 새 독립 탄도/렌더 낙하 금지. 순수 영체의 기존 의도된 소산은 물리 body가 없는 effect lifecycle로 명시하고 전투 가능한 실체는 질량/pose를 갖는다. 조종이 잠시 정지하는 견인/포획/지박 등은 profile/controller state로 표현.

## 8. 턴 종료, 휴면 및 작은 모션 문제

- 기존 flight phase의 settleBusy/resolveAge, review phase early return, visualReviewManaged, finishAction/summon/follow-up/승패 체크를 같이 수정. 투사체·volley·지연 폭발·유효한 후속 기예·실제 motion/impact가 남아 있으면 action resolve 유지. 의미 있는 모션이 끝난 이후 **시뮬레이션 약 1.0초** review. 0.12s 별도 대기+1s review 등 중복 hold 금지. 새로운 의미 있는 움직임/impact 발생 시 review clock reset. 정상 게임 속도 기준, 배속 정책 보존. review 중 physics를 반드시 계속 step하며 마지막 적 사망 시에도 pending motion을 보일 기회 보장(결과 보상은 한 번). 무관한 ambient/fly idle/지속 VFX는 blocking 아님.
- sleep: grounded, 접촉 안정, no input/new force/impulse, 접선 속도 ≤.08m/s 및 .25s 동안 이동량 ≤.02m 초기 기준, static friction으로 해당 지점에 실제 정지 가능한 경우. 작은 v 수치 오차만 0으로 settle, support/geometry/material/force 변화 시 wake. 공중 hover는 비행 목표 오차 ≤.04m 및 상대속도 ≤.08m/s .25s, target feasible 조건. 시체는 지상 안정 후 sleep. sleep을 위해 임의 위치 조정/낙하 중 속도 강제 제거 금지.
- slow drift: 실제로 정지할 수 없는 near-critical slope에서 tiny motion이 이어질 수 있다. .25s rolling window 속도≤.12m/s, 이동≤.03m, |tangent acceleration|≤.15m/s², 현재 contact 안정/edge/위험 접촉까지 ≥.5m(몸체 반경 포함)이고 앞으로 1s 가속 포함 예측 이동이 안전할 때만 nonblocking passive drift로 분류. physics는 계속 진행하며 새 낙하/충돌/위험 발생 시 turn gate 재활성화. active player가 걷는 중/공중/빠른 미끄러짐/실제 낙하/새 damage pending에는 이 예외 금지. 비행체가 고정 목표에 미세 복원 중인 경우도 같은 원칙(오차/안전). 미세 motion 때문에 phase 전체를 기다리지 않게 하되 위험한 낙하를 review에서 잘라내지 않는다.
- 약 6s settle watchdog는 정체 원인별 해소 및 안전한 미세 비활성 상태 재평가를 실제 수행하는 정책(§12 R4)이며 단순 진단만 남기면 미완료. 큰 낙하나 실제 고속 이동을 강제 종료하는 hard timeout 아님. 불가능한 비행 target/충돌 끼임/무한 void를 원인별 정상 해소, no-progress solver 반복은 제한된 iteration과 실제 nonpenetrating 상태 유지. 진짜 긴 낙하/연쇄 운동은 전부 보여준다. 장기 passive drift가 다음 턴에 위험으로 변하면 필요한 행동 게이트를 다시 활성화하고 실제 결과를 반영한다(§12 R4). 독립 ambient pose animation은 motion gate와 분리.
- 피격 후 잠깐 회복 brake를 적용하되 정지마찰의 범위를 넘는 경사에서는 못 멈춘다. 기존 exp(-9dt) 감쇠, 공중 순간 넉백, artificial position return, hardcoded boss immunity를 일반 해결책으로 사용하지 않는다.

자발 보행 중에는 `motionState.command`에 요청 거리, 실제 달성한 지시축 거리, 실제 지불 거리와 막힌 시간을 남긴다. 접지/비행이 유효하고 recoil이 끝난 뒤 실제 속도가 지시 속도의 12% 또는 .08m/s 이내로 회복되면 이전 충격의 cause를 종료한다. 그렇지 않으면 자발 이동 중 계속 quiet가 갱신되어 과거 cause가 남고 적의 busy 예외를 막을 수 있다. 이 종료는 기존 impulse receipt·속도·피해를 유지한다. AI의 이동 취소는 해당 intent와 경로만 취소하고 실제 물리 운동을 계속한다.

행동 가능 판정에서 둥근 probe의 최근 접촉을 사용할 때는 접촉한 틱을 포함해 수직 속도가 −.45m/s보다 커야 한다. 정체를 근거로 한 대기 해제에는 현재 지지가 필요하다. 이 규칙은 절벽을 스친 실제 낙하와 지지면 이음부를 구별한다. [종결 검수](WORLD_3D_PLAY_FEEDBACK_20261218_PLAN.ko.md#종결-검수)

## 9. 스키마와 기존 코드 정리

- HPX state version=1 및 parameter revision v1. 물리 profile 한 registry, attack impulse profile 한 registry, SI 단위 한 경계. CTE data material ID/actor id, SKILLS id 및 specialized child mode를 정본으로 resolve. 기존 skill damage, progression, equipment, source collision mask와 role을 중복 등록하지 않고 stable ID 참조. 64 active/20 passive와 몬스터/legacy/save child/소환/적 재사용 모든 reachable ID에 명시 정책 또는 검증된 명시 alias. 값 표는 별도 v1 정본 참조; 실제 runtime 등록 후 누락 검사로 전수 확인.
- old Engine.impulse의 XY 상수 호출, generic blast push, A05 shove loop, flying knockback, enemyPush, exp(-9dt), fallDamage/collisionDamage, old jump/drop, velocity/direct movement mutation, 35° 실제 이동 gate 및 사망 렌더 낙하 등 전수 audit. HPX 경로에 동일 의미의 old rule이 살아 있거나 임시 wrapper로 이중 적용되면 실패. active 3D 및 명시 유지해야 하는 legacy import/save 호환만 최소 adapter. 2D 역사 엔진 코드가 다른 정식 도구/저장에 실제 필요한 경우 삭제하지 말고 비활성 경계 명확히, 제거 불가 사유 보고. 사용되지 않는 wrapper/flag/필드/테스트는 관련 범위에서 제거 또는 업데이트. dead code scan; repo 전체 무관한 리팩토링 금지.
- 과거 body/attack projectile 저장은 실제 위치와 속도/phase에 맞춰 versioned migration, 단위 전환 1회. 구판 body-owned flight flag와 새 state ownership 중복 금지. 저장 시 motion state/contact/flight target/remaining impulse budget/causal provenance/review timer/attachment/action IDs 포함. resume로 피해/충격/XP를 재발동하지 않음. 안전한 명시 restart가 필요한 경우 기존 프로필/진행 보존. 정식 URL 하나·일반/디버그 동일 규칙.
- 기존 궤적 preview는 실전과 동일 투사체 step·collision 및 impulse profile. 대표 탄도만 예측하는 기존 정책 보존. prediction은 독립 state, live write 금지. 충돌 후 target 이동까지 예측해야 다음 관통/연쇄의 충돌점이 실제와 같다면 동일 actor step을 사용(가시/필수 후보만, 최적화); 탄 자체의 관통 speed/trajectory 변경 금지. AI는 inexpensive safe route/risk estimate를 사용, 모든 각도에 전체 HPX를 복제해 돌리지 않는다.

## 10. 단계 및 검수

| 단계 | 요구 |
|---|---|
| HPX-1 | CTE-Q 표면 계약 위 공통 body/contact solver, 질량·마찰·보행·점프/낙하·collision energy·actor pair·flight controller, fixed 30Hz. 최소 대표 실제 조작과 해석적 fixture |
| HPX-2 | 공격 event·스킬/몬스터 전수 v1, 기존 전용 rule 정리, 이동/턴/사망/퀘스트/저장/preview 연결. HPX 미적용 구판 실제 실행 경로 남기지 않기 |
| HPX-3 | 실제 1막/허공터에서 전투 물리 품질, AI safe movement·낙하/점프 위험 추정, SP/통달/장비 profile 수정 연결, 모션/사운드/카메라, 24·48인 성능, SOP/정본·master/Pages 마감 |

- 최소 해석 검증: 100kg, μk=.50, 30m/s 수평 중립 평사 141.80N·s에서 수동 약 .205m; 50/100/200kg d ratio 4:1:.25; μk .25/.5/1 비율 2:1:.5; 0/1/4/8/12/20m 자유낙하 및 충돌 속도/피해(동일 기본 profile). g 평면 운동·static critical·kinetic decel·stop·airborne TOI, 두 actor j 및 energy sum, upward impulse separates / inward component-only, smooth internal edge에서 가짜 피해 없음. 30Hz와 60Hz reference 오차·필요 국소 substep 측정. high-speed swept collision, bridge upper/lower/head, complex curved cliff/steep water. 일반 점프의 1m 턱 양방향, 좁은 통로/다리에서 새 낙하, no input recovery.
- 전투: A01/A02/A05/A07/A04/A15, M01/M02/M05/M06/M13/M08/M99, S00/S07/S10/S04/S15/S13, O01/O02/O06/O16, 물리 몬스터 HBM02/HWD02 및 혼령 몬스터 대표. all registered IDs policy coverage 자동 검사. direct damage baseline 보존(물리 후속 피해만 의도 차이), trajectory preview/parity, piercing no speed loss, upward M13 offset, 생존/치명 공중 피격 실제 궤적·부착 화살, 지형 차폐, 몬스터 연쇄/낙사 credit, 중립/NPC 및 퀘스트. 기존 회피/무적/차폐/방어와 중복 적용 금지.
- 턴: 정상 모션 끝 후 1s±1tick, 미세 drift/sleep가 무한 settle을 만들지 않음, 20m 낙하 2초 도중 turn/result skip 금지, 새 hit reset, 오래된 slow effect가 전투 종료 막지 않음, review 중 physics 계속, enemy/player/summon/follow-up/승패/retry/continue. 저장 중 공중/반동/관통/비행 복원·review를 복원, repeat reward 금지.
- 성능: 기존 TRAJ-1 30Hz(60→30Hz 8장 적 턴 CPU 181.9→102.2ms 과거 보고)를 baseline으로 보호, 고정 30Hz+국소 CCD/필요 substep만. static spatial index·sleep·contact cache·움직이는 actor의 국소 탐색. 24/48인 01/03/08 동일 카메라/해상도/그래픽·turn 조건에서 physics CPU p50/p95, contacts/sweeps/active bodies, AI/preview, render p95. 초기 추가 physics 예산 대표 p95 ≤2ms desktop 또는 baseline 대비 +15% frame p95 이내 목표; 실제 기기/조건 보고, 성능 악화 시 필요한 병목만 수정. 별도 대규모 physics engine/WASM/rigid-body stack/rotation/ragdoll/fluid/worker 의무 없음.
- user-visible 결과는 실제 정식 Pages 게임에서 정상·디버그·허공터 조작으로 확인(별도 playable 경로 금지). physics source SHA, v1 coverage, A/B 결과, 잔존 legacy inventory, 미확인 및 변경값/근거를 WORLD_3D_HPX_REPORT.ko.md에 기록. 관련 검증만 실행하고 raw artifact는 AGENTS 규칙. 동시 진행 ENTRY/CHAR/PERF-VEG 보존, force push 금지. 구현 완료 후 master/정식 배포·검수; 문서 작성만으로 구현 완료 아님.

## 11. 기술 참고 및 범위

- Rapier JS rigid body forces/impulses/CCD: https://rapier.rs/docs/user_guides/javascript/rigid_bodies/
- Box2D simulation (Coulomb friction, contacts, sleep, time step): https://box2d.org/documentation/md_simulation.html
- Jolt CharacterVirtual: https://jrouwe.github.io/JoltPhysics/class_character_virtual.html
- Unreal Add Radial Impulse: https://dev.epicgames.com/documentation/en-us/unreal-engine/BlueprintAPI/Physics/AddRadialImpulse
- 참고 모델을 이해하는 용도이며 라이브러리 교체 지시가 아니다. 실제 정적 지형/capsule/기존 탄도/전술의 제약에 맞춘 최소 병진 물리로 충분한 품질을 우선한다. 구현 중 solver 한계가 입증될 때만 비교 대안 제안.

## 12. HPX-R — 독립 검토 후 P0/P1 전부 보완 (2026-12-05 사용자 승인)

### 12.0 현황 / 범위 / 우선순위

- 검토 대상은 `codex/cte-q-hpx` 첫 구현(검토 당시 master `3c46d8f84` 대비 4커밋 선행, 이후 master `445613899`의 인물 V3.1 기획 추가 확인). [기존 CTE-Q 보고](WORLD_3D_CTE_Q_REPORT.ko.md) / [기존 HPX 보고](WORLD_3D_HPX_REPORT.ko.md)는 작업 브랜치의 결과이며 전체 완료 보고가 아니다. 실제 원격 HEAD 재확인, 최신 master merge, 관련 브랜치 작업 보존. 기존 작업을 새로 시작하거나 범용 엔진으로 전면 재작성하지 않는다.
- 기존 네 모듈(hpx-body/world/parameters/attacks), CTE-Q fan/곡률/인덱스, 30Hz/공간 탐색 성과를 계승. P0 R1~R5 및 신규 사용자 지시 R6~R7을 먼저 해결하고 P1 R8~R9까지 동일 위임에서 완료. 하위 단계별 추가 사용자 승인 대기 없음. 본 절은 앞선 §1~11의 물리 계약을 폐기하는 것이 아니라 미충족 항목을 명확히 하고, 시체/장식물/settle을 개정한다. 모든 항목은 최종 acceptance 대상.
- 원래 64개 플레이어 액티브의 direct damage/형기혼/반사/관통 속도/연폭호 offset/정식 궤적/장비·서사·01 교량·저장 계약 보존. 사용자 요청으로 새 solid decoration projectile 차폐와 corpse 차폐만 의도된 신규 전술 효과. 신규 그래픽 후보 제작, 전체 AI 재설계, unrelated 리팩토링 금지.

### R1 [P0] — 접지 허용 오차로 인한 충돌 에너지 소실

- 독립적으로 실제 hpx-body.mjs/hpx-parameters.mjs를 추출 실행한 단순 수평면 fixture(100kg, 100HP, 30Hz): 8m→25, 12m→50, **19.620m/19.622m→0(기대 98)**, 19.625m→98, 20m→100. 실제 전체 브라우저가 아니라 공통 solver 독립 재현이다. hpx-body.mjs:99~103에서 foot이 지면 4mm 이내, inward v일 때 기존 접촉 여부를 구분하지 않고 ground로 인정 → supportedMotion의 tangent 투영에서 법선 운동에너지가 사라짐.
- 접촉의 발생/지속/분리와 단순 support query를 구분. 새 접근 contact는 반드시 e=0 normal impulse 및 실제 dissipated energy ledger를 거치며, ground 획득 과정에서 고속 inward v를 소거하거나 v=0 처리 금지. 이미 접지된 support에서의 gravity constraint, 수치 보정, smooth triangle internal seam은 손상 이벤트 아님. 별도 충돌에만 새로운 damage. 평면/경사/벽/천장·볼록 능선 접촉 및 outgoing impulse 보존 검증.
- 실제 triangle sweep와 순수 fixture 양쪽에서 0~25m 높이를 비정수 구간/스텝 위상까지 다양하게 스캔(특히 19.620/19.622/19.625m 고정 회귀), 30/60Hz. 수직 평면 기대 specific energy gh, 정상 4m 이하 0%, 20m 100%, HP 반올림 ±1 이내 및 energy 오차 합리적 범위 기록. 모든 높이에서 단조로운 정상 결과; 지면 접촉 수치 오차로 치명적 피해 누락 금지. 12m→60° 사면→하부 충돌, true bend와 smooth seam 구별, 동일 사건 중복 피해 검증.

### R2 [P0] — 실제 이동 물체와 투사체의 공통 지형 접촉

- CTE-Q §7의 새 solid scenery 계약 적용. 기존 map.mjs의 placements.filter(blocksProjectile) hull만 HPX sweep하는 구조 때문에 movement-only 장애물 누락. 물리 인프라 하나를 공유하되 실제 질량체와 투사체/특수 관통/시야의 filter를 정확히 연결. 나무 줄기·목질 큰 가지·바위·장승·건축/난간 등의 solid는 지형처럼 양쪽의 충돌 대상. 순수 잎/풀/장식 이펙트와 두꺼운 실체는 구분(자산별 명시). 배치 scale/yaw/경사 부착/높이/변형 후 실제 solid hull과 일치, visual LOD와 무관.
- 걷기뿐 아니라 넉백/점프/낙하/비행/AI/교량 상하/실탄·예상 궤적에서 동일한 proxy. actor-only 의도적 playable bounds 등 별도 mask는 허용하되 solid scenery의 누락·phantom collision 금지. 정적 물체에 invMass=0, 재질·법선·정상 충돌 피해를 반환. 기존 나무 projectile=false 유지 지침은 사용자 결정으로 폐기(CTE-Q §7, PERF-VEG 최신 우선 메모). 모든 1막 지도 및 허공터 packet rebuild/검증, 새 지도·에디터 SOP도 갱신.

### R3 [P0] — 다중 몸체/지형 충돌의 시간순 및 에너지 일관성

- 기존 hpx-world.mjs:212~234는 모든 몸체의 지형 이동/피해 적용 후 actor pair를 배열 순서대로 검사하고 위치를 되돌린다. 이미 확정된 지형 피해를 rollback 없이 남기거나, 3체 연쇄가 배열 순서에 의존하고 접촉에서 이미 소실된 운동량을 다시 사용하는 구조를 제거. 현재 e=0 scalar contactImpulse 공식을 보존하고 integration/event order를 교정한다.
- 움직이는 body와 가까운 static/actor 후보만 broadphase. 현재 substep의 earliest TOI(지형/물체/배우 동일 시각) 또는 동등한 event/국소 island solver로 접촉 시점까지 advance → 그 시점 상대 v로 정상 impulse → 남은 dt 재계산. 동일 시각 다중 contact는 안정적인 ID tie-break 및 4~8회 bounded projection/iteration 초기값. 순수 correction은 에너지/피해 없음; 실제 충돌 event의 energy ledger는 확정된 trajectory에서 한 번만 commit. full scene rigid solver, rotation, ragdoll 불필요. 겹침/벽 끼임에서 무한 t=0 반복을 해결하는 제한된 nonpenetration projection, 기록 가능한 residual; 피해/위치 순간이동으로 은폐 금지.
- 검수: 2체 해석값, 3/4체 연쇄·배열 순열 변경·지형과 actor 충돌 같은 tick·벽 근처 상대 접근/분리·절벽 끝 연쇄 낙하, energy sum 및 공격자 provenance, 반복 접촉 중복 피해 없음. 실제 격퇴시로 3명 이상의 적을 밀어 떨어뜨리는 일반 물리 검수(서로 가까워서 실제 닿는 배치). A05 전용 연쇄 효과를 재도입해 통과 금지. 시체의 live-collision mask는 R7 적용.

### R4 [P0] — Motion settlement와 턴 종료의 단일 계약

- 가장 중요한 설계는 **physical sleep ≠ action settled**. 현재 busy()는 전역 속도/target/pull 등을 매번 읽고, 6초 watchdog는 diagnostics.longest만 기록한다. shared/engine/src/engine.ts의 summon wait/후속타/일부 finishAction/transition 및 review 경로가 서로 다른 대기 계약이다. 이를 HPX의 하나의 gate(예 motionSettlement + actionPending)로 통일한다. 모든 실제 운동은 aim/enemy/flight/review/summon/transition 등 gameplay phase에서 계속 step. Pause/컷씬/정식 배속/저장 정책은 보존. animation loop, camera motion, ambient particles, idle wingbeat, 전장 다음 턴에 발동할 지속 zone은 gate 아님. 이미 유효한 공격의 지연 폭발/volley/후속/피해 이벤트는 gate.
- 세 분류: (1) Sleep: 정지마찰이 실제 균형 가능한 grounded/feasible hover에서 no meaningful intent/new force, 접선/상대 속도≤.08m/s 및 .25s rolling 실제 이동 경로 길이≤.02m, hover error≤.04m. 수치 잔차만 정지 처리, support/geometry/새 J 변화 시 wake. (2) Passive(nonblocking drift): 실제로 움직이지만 .25s간 속도≤.12m/s, 경로 길이≤.03m, |a_t|≤.15m/s², 안정된 접촉 또는 feasible hover. (3) Resolving: 새 의미 있는 J, 투사체/후속, 실제 낙하/상향 발사/새 위험 접촉, 유의미한 반동/미끄러짐, 아직 해결되지 않은 충돌. Sleep/Passive는 턴을 막지 않으며 시체에도 동일한 물리/분류 적용. Passive는 물리를 중단하거나 속도를 0으로 만드는 상태가 아니다.
- Passive 안전 판정: 현재 contact patch 및 실제 body envelope, 1.25s의 짧은 conservative trajectory(속도/가속도, 진행 방향 포함)를 기존 support/sweep으로 검증. 현재 몸체 외곽에서 위험 경계·ledge·void/deep water·wall/actor 접촉까지 최소 .5m 여유, 동일 또는 연속 support, 예상 낙하/의미 있는 충격 없음. 공중 hover는 목표가 도달 가능한 공간이고 곧 충돌/낙하하지 않는 작은 잔차만. 단순 velocity threshold로 공중 정점·느린 cliff edge 접근을 settled 처리 금지. rolling path length는 순변위만으로 대체하지 않는다(떨림 상쇄 방지). 표준 entry 기준과 exit hysteresis(속도 .18m/s 또는 위험/새 meaningful event 즉시 해제)로 재분류 thrash 방지.
- 능동 자세 회복: 살아 있는 ground actor는 J 후 .16s recoil 동안 voluntary motor를 끄고 kinetic friction으로 실제 반동; 회복 이후 target v_t=0의 제동/균형 제어를 기존 traction/accel budget에서 적용. 서 있을 수 있는 위치로 몸을 순간 이동/원래 좌표 spring 복귀 금지. Coulomb 마찰과 motor가 같은 접촉력을 두 번 소모하지 않는다. 정지마찰 한계 밖에는 실제 슬립. 시체는 motor/brace/flight recovery가 전혀 없고 수동 마찰만. 살아 있는 flyer는 현재 AI target을 향한 임계감쇠 PD(현재 가능한 목표)로 안정화. 정적 장애물/다른 배우에 막힌 목표는 sweep으로 feasible point로 재설정(실제 body를 이동시키지 말고 목표만). 막힌 목표를 매 tick 같은 unreachable 위치로 재설정 금지. 능동 AI 이동 중인 현재 배우 자체가 enemy planning/이동 진행을 막지 않도록 active locomotion과 attack resolution을 분리.
- **6초 watchdog는 실제 복구 동작**: 현재 action에서 유의미한 progress 없이 계속 blocking이면 원인 분류. (a) 안정 접촉의 미세 반복 충돌/침투: contact persistence/epsilon/중복 constraint 교정 및 실제 안정할 수 있을 때만 sleep, (b) unreachable flight target: nearest feasible local target/현재 유효 위치로 reanchor, (c) 막힌 voluntary/pull/gear action: 기존 실패/종료 정책으로 control 종료 후 잔여 물리 유지, (d) 실제 안전한 저속 drift: 완화 기준 v≤.25m/s, .25s path≤.0625m, |a|≤.15m/s² 및 위 1.25s safety test 통과 시 Passive(완화 진입 후 exit v>.30m/s), (e) 정상 긴 낙하/빠른 slide/위험 연쇄: 계속 resolving; 강제 위치 복원/속도 제거/피해 skip/결과 조기 종료 금지. 단순 6초 timeout 또는 diagnostics만으로 끝나면 실패. 보정 실패/물리적으로 무한한 oscillation은 원인/fixture 수정. 맵 밖 바닥 없는 void는 기존 명시적인 환경 실패로 끝내고 무한 낙하 금지.
- action resolve/review: 공격/지연/후속 사건 pending 및 resolving motion의 의미 있는 변화가 마지막으로 발생한 시점부터 **약 1초** quiet review. .25s 분류 확인 시간은 가능하면 같은 1s에 포함(별도 .12s+.25s+1s 중복 타이머 금지); motion stop 검출 후 1s±1tick 또는 분류 확인에 따른 ≤.25s 보수 오차 보고. 새 meaningful event/재차 위험 시 clock reset. active turn가 끝나기 전에 실제 큰 낙하/사망 모션 보임. 이후 안전 Passive drift는 계속 시뮬레이션하되 새 위험/실제 피해가 발생하면 현재 action/input과 outcome에 필요한 동안 gate 재활성화. 모든 무관 idle/corpse 미세운동이 전역적으로 매 틱 clock reset하지 않게 한다. 일반 공격, 적, 소환 연속 행동, 파진연격 follow-up, 자동 반격, 연속 시위, 승패 및 review 저장/재개를 동일 gate로 연결. 결과가 한 번만 반영되며 phase 전환을 영구 막지 않는다. 사용자 입력의 기존 MOVE/AIM 분리 보존.
- 검수: 0.16초 회복 후 일반 넉백/평면 정지, 20m 낙하 중 턴 전환 금지, 공중 정점에서 0 velocity여도 대기, 평면 떨림/near-critical slope와 매우 작은 drift 지속·6s 진단 이후 실제 해소, 절벽 10cm 앞 느린 운동은 대기, 안전 drift는 다음 actor/turn 동안 위치 계속 변화, unreachable flying target/다수 flyer 충돌, 시체 누적/재피격, 소환·follow-up·승패·save/reload에서 1s. 각 시험에 max settling time 및 원인/상태/transition 기록, 정상 대표 행동과 장기 정체를 분리한다. 실제 긴 물리 사건을 임의 timeout으로 통과 금지.

### R5 [P0] — 실제 물리 경로 하나 / 기존 규칙 정리

- WorldCombatEngine.impulse가 usesWorldPhysics이면 no-op(224~228행)인 상태는 통합 완료가 아니다. 모든 도달 가능한 실제 3D 호출(돌격귀/문지기귀, legacy gravity/pull, body carry/release, monsterPatterns/enemyEffects, equipment, summon/quest/script 등)을 inventory화. 승인된 물리 입력은 HPX SI J/force/controller로 이행; 불필요한 generic blast/old shove/중복 impulse는 제거. 2D 역사 실행/저장 import에서만 필요한 호출을 명확한 adapter 또는 분리된 legacy branch로 유지. 3D no-op으로 feature silently 제거하거나 전부 legacy vx를 J로 단순 배율 변환 금지. 기존 의도적 control/teleport/capture와 일반 물리 분리.
- hpx-world.get()의 sameSlot 불일치로 새 body·v=0을 생성하는 방식(54~68행)은 의도치 않은 legacy 좌표 쓰기로 위치/속도/낙하를 잃을 수 있다. HPX body position/velocity 유일 정본. legacy 좌표는 output projection. explicit spawn/teleport/save migration/lifecycle만 명시적인 body 갱신. 컷씬 등 명시 motion target/전환과 특수 도약기의 body projectile ownership을 정리. rush projection/skill trajectory는 기존 해석 경로와 기예 의미 유지, 발점/속도/충돌 반응/에너지 처리 권한은 HPX로 일원화하고 separate settleRush snap/clamp/old damage의 중복 제거. 회귀 test에서 실제 XYZ/velocity/provenance 보존.
- old 35° 실제 이동 gate/exp(-9dt)/knockbackFlyingEnemy/legacy contactDamage/visual death fall의 정식 3D 활성 경로 전수 감사. AI와 저작용 안정성 validator는 사용 목적 명시, 실제 접지 한계는 material/grip 사용. 이미 HPX에서 무효화한 불필요 branch/필드/테스트/함수 제거. legacy만 남은 사유와 호출처를 결과에 기록.

### R6 [P0, 신규] — 모든 실체 장식물은 지형이다

CTE-Q §7이 source/packet/geometry/material/충돌 규격의 정본이다. HPX는 공통 정적 hull/invMass=0/material normal을 이용한다. 나무와 바위 같은 명백한 입체 물체를 이동만 또는 렌더만 막는 장식으로 둘 수 없다. 포격/이동/낙하/넉백/AI가 같은 solid geometry와 실제 배치 변환을 공유한다. collision proxy는 저비용이고 해당 solid 형태를 충실히 근사해야 한다. 예측과 실탄/기존 반사·관통 정책도 새 obstacle에 대해 일치. R2와 하나의 구현/검수로 처리(별도 중복 엔진 금지).

### R7 [P0, 신규] — 시체 잔존, 물리 및 비차단 이동

- **일반 몬스터가 사망해도 시체를 회수/숨김/소멸시키지 않는다.** 전장이 유지되는 동안(모든 턴/저장·재개/승패 결과 관찰 포함) 실제 body 및 downed pose를 보존한다. 아군·물리적 NPC 사망에도 같은 원리. 정상 장 전환/재도전/전장 폐기 때만 cleanup. 순수 비물질 FX의 수명 종료, 명시적으로 존재를 잃는 서사/임시 소환의 해제는 사망한 물리 몬스터와 구분한 lifecycle; 일반 ghost/혼령 외형이라는 이유로 시체 자동 소산 금지. 실제 맵 바깥 무바닥 void처럼 관측할 위치가 없으면 기존 환경 종료 처리(일반 지면/수역에서 임의 회수 금지).
- 현 코드 world3d-actors.mjs:298~301의 departed(사망 후 1.45s), entries 제거, shared engine의 summon cleanup 및 arrow attachment/visual eviction을 감사. 실제 사망 순간 기존 HPX 질량/속도/충격량/원인 보존, AI/보행/비행 제어만 종료. 지면과 정적 장식물과 계속 충돌, 자유낙하 및 수동 마찰, 잠들어도 body와 render mesh/화살 유지. 실제 downed clip의 최종 자세에 맞춘 작은 누운 body envelope(기존 capsule/저렴한 yaw-aligned 2~3 probe), 발점과 COM/ground offset 정합. 낙하 중에는 진행 중 포즈와 body를 연결하고 착지하면 실제 지지면에 눕도록 한다. full ragdoll/torque/rotation solver 금지. 단순 살아 있는 높이 capsule을 시체 아래에 세워 phantom obstruction 만들지 않는다.
- **시체는 생존 캐릭터의 이동을 막지 않는다**: 사망 순간부터 corpse↔living locomotion collision mask 제외(시체 통과/겹침 허용, 살아 있는 캐릭터 속도/경로 비용/standing/rush/AI에 영향 없음). 이동 중인 corpse도 alive actor를 연쇄로 밀거나 충돌 damage를 주지 않는 단순 gameplay 근사. corpse↔corpse blocking도 기본 생략(쌓기/난잡한 강체 무더기 방지); corpse↔static terrain/solid props는 항상 physical. 초기 치명타 직전 살아 있는 배우 간 충돌은 R3대로 유지. 이 비상호작용은 명시 mask 예외이며 질량이 0이라는 뜻 아님.
- 잔존 시체는 실제 **물리적 투사체 접촉/폭발 impulse 대상**으로 취급한다(사용자의 물리 객체 의도에 따른 v1 정책). 실체 화살/검기 등에서 기존 stopper/pierce/phase 정책을 존중: 일반 물리 정지탄은 corpse hull에 닿으면 정상 차단·J 전달, 관통형은 같은 잔여 J 규칙/속도 유지, 비물질·투과 기예는 기존 의미 보존. 직접 damage, debuff, life drain, XP, 기여/kill, 미션·AI target 및 UI lock-on은 발생하지 않음. 폭발은 기존 live damage target 목록과 분리하여 물리 body에 한 번만 J(동일 field/차폐/예산); 지형 contact/corpse-only contact가 cast의 special healing/소환 trigger를 잘못 일으키지 않도록 물리 contact와 유효 hit adjudication 분리. 명중 화살 박힘은 existing attachment와 함께 body 이동. 예상 궤적에서도 실체 시체 차폐를 동일 적용. 초기 구현은 같은 몸체 mass/grip/재질 그대로; 능동 motor 및 flight control은 없음. 플레이어 시체 포함 여부/순수 FX 예외는 위 명시 규칙.
- 성능: 안정화된 corpse는 동일 sleep 판정으로 적분/actor pair 생략. static spatial corpse index 또는 기존 근접 후보 공유, impulse/지지 변화 시 wake 및 index update. 멈춘 Death pose를 매 프레임 skeleton evaluation하지 말고 기존 pose cache/공유 mesh/material/visibility culling 활용. 거리 culling은 실제 scene frustum에서만, 접근하면 그대로 다시 표시. corpse 수 제한으로 오래된 시체 제거하거나 HP 0 개체를 일괄 filter/reclaim 금지. 저장에는 body position/velocity/pose orientation/attachment/생존 상태 및 sleep 포함, 재개 시 기존 사망/보상 이벤트 반복 금지.
- 검수: 지상/공중 치명타 후 시체가 실제 낙하/미끄러져 제자리에 남음, 10턴 이상 시간 경과 및 save/reload와 카메라 이탈/복귀 후 잔존, 다른 actor가 걸어서/AI 이동으로 통과·path 비용 불변, 후속 화살과 폭발로 시체 재이동/terrain contact, no repeated reward, 일반 물리/관통 궤적 예측과 일치, 24/48 corpse+생존 배우 혼재에서 성능 측정. 모든 실제 몬스터 시체를 대상으로 한다. UI가 dead unit을 전투 대상 목록에 포함하지 않도록 확인.

2026-12-06 실제08의 비관통·접지된 warden이 정식 O04 치명 J를 받아 누울 때, 확장된 Death hull이 옆 나무와 겹쳐 ground의 시간0 접촉을 영구 반복하는 경로를 확인했다. 사망 자세가 처음 확정될 때 실제 누운 sphere와 prop의 유한 face/edge/vertex 및 기존 `solidAt` inside 판정으로 겹침을 검사한다. 최대16회의 .05m 이하 탐색 이동에서 겹침 제곱합이 감소하는 후보만 적용한다. 발은 연결된 실제 지지면과 기존 .004m 지원 ceiling/.001m skin을 보호하고, 다른 고체와 이동 경계는 실제 sweep한다. 접촉 투영은 형상·사망 방향·질량·속도·치명 J·피해·원인 receipt를 바꾸지 않으며 자발 보행 거리로 청구하지 않는다. 전체 공간의 최단 분리나 모든 비볼록 배치의 해를 보장하는 범용 solver는 아니다. 한도 안에 풀리지 않으면 `poseContact.remaining` 및 `hpxDiagnostics.poseOverlap`에 잔여 깊이를 남기며 정착/낙하를 강제 종료하지 않는다.

경사에서 접선 후보의 예상 지지높이는 현재 지지면 높이와 후보의 실제 Z 이동량을 더한 값이다. 동일 surface/normal과 그 예상 높이 대비 기존 .004m 편차를 검사하고 실제 sweep을 통과한 후보만 적용한다. 경사면을 따라 생기는 정상 높이 변화를 전역 .004m 이동 한도로 오인하지 않는다.

`poseContactPending`, `poseContactRevision=2`, 작은 `poseContact` 결과는 plain body 상태로 저장한다. revision이 없거나 1인 구저장 시체는 최초 재개 때 실제 겹침을 한 번 재검사하며, 처리된 revision2 시체나 후속 J에서는 투영을 반복하지 않는다. 실제 재검사에서 겹침이 없으면 이전 잔여 진단을 지운다. 전역 저장/HPX 버전과 실제 사망 방향·속도·J·공격/보상 기록은 유지한다. 탐색 자료는 호출 안에서만 보관한다. 실제 shape offset과 최대 이동범위를 덮는 정적 triangle 후보를 재사용하고, 기존 `solidAt(q, accept, candidates)`의 선택적 후보 인자를 통해 같은 inside 판정을 수행한다. 인자를 생략한 기존 충돌 경로는 동일하다. 실제 나무의 bounded 후보/full-column parity, 정식 치명타→Continue→재피격과 기존 교량·낙하·receipt 회귀는 `topview/tests/hpx-death-contact.test.mjs` 및 기존 HPX suite로 검증한다. 실제 정상 속도 렌더·하드웨어 합격은 이 headless 결과에 포함하지 않는다.

경사 후속의 집중56회귀와 actual08의3시체×3방향 조합27개는 통과했다. 두 18.55° 유한 경사의 실제 치명타는 수정 전 무진행 FAIL→후 PASS였다. 실제 revision1 실패 저장의 정식 검증→새 엔진 재개와 revision 누락 대조 총4조건에서도 잔여0·중복 충격/보상0이었다. 원래9조합의375tick 무진행/적 guard도 사라졌다. 최신 실제 설오(r.24m,low.26m)의01 양 교량984입력은 유효 초기점960개/초기 제약24개로 분리했다. strict solidAt 후보42개 중41개는 유한 표면거리≤1e−7m의 경계, 나머지는 .160mm로 기존 skin1mm 안이며 더 깊은 관통0이었다. 발점−실제 바닥 최소는 −5.50×10⁻¹⁵m다. 이전 통제 r.22m 스캔과 구분한다.

동일 고정08 packet/session/seed/후보 fixture의 경사 revision2 최종2회 CPU 후속은24동적+고정2에서 physics p95 .602/.648ms,48동적+고정2에서 .946/.933ms, 실제 enemyAction270~280회와 guard0이었다.01/03에는 초기 pose 교정이 없음을 확인하여 기존 ABBA를 재사용했다. 이전 캐시 원천의 별도 실제 사망 첫 프레임20표본은 p50 5.455ms/p95=max13.896ms였으며, 경사 후속의 단발 비용은 재측정하지 않았다. 이전48 stress 한 표본 max67.711ms와 원래 unseeded heap peak 전체의 원인은 미특정으로 보존한다. 이 수치는 headless CPU 범위의 p95≤2ms 목표와 한계이며 GPU/frame·장기/모바일 메모리 또는 정상 속도 실기 합격으로 바꾸지 않는다. 자세한 범위는 통합 수정 보고서에 연결한다.

### R8 [P1] — 기예·배우·물성 v1의 실제 발동 및 AI 통합

- 141 skill IDs/204 authored actor profile lookup이 성공했다는 보고는 실행 경로 검증과 다르다. 실제 registry의 모든 64 active 및 reachable 몬스터/legacy/child/장비/소환/동적 spawn에 명시 profile. known class/role alias는 정확히 명시된 identity만 허용, unknown honroType/variant/model/summon이 class fallback으로 숨는 경우 실패. 모든 ID의 resolved mode/trigger/source/direction/amount/unit/횟수/피해 자격을 actual event fixture로 검사(실제 피해 및 impulse/hit를 최소 1회, J=0도 명시 검증). 동일 data table 중복 사본 금지. 전수 조합 영상/벤치마크 필요 없음.
- 독립 공격 모듈에서 재현한 S14 파열참 오류: hpx-attacks.mjs melee set에 S14 포함되어 blast가 없는 spatialBladePanel hit의 radial origin이 시전자 COM, 10m 떨어진 impact에서 J=0. **파열참은 실제 검기 impact/전개 원점**으로 설정; 실제 panel hit geometry, 반경/COM/최소거리·0거리 방향을 일치시키고 hit event 중복 금지. A02 actual pass/terminal, A07 shock, A12 왕복 budget, A15/A04/AP01 및 S12 child/volley, M13 main/residual/offset, M05 낙뢰, M07 진목 실제 burst, S07 연참 0, S10 pull, M08 유인, M99 경계, HWD02 및 legacy summon/monster scripted damage까지 실제 source path 검사. A02 speed 불변. 모든 attack impulse와 direct damage 보존/차폐를 일대일 검증. M13 offset 때문에 실제 피해 중심에 가까운 body가 충격 반경에서 부당하게 제외되면 distance falloff는 원래 explosion center/shape, 방향만 낮춘 origin에서 계산하는 최소 보정(§v1 8), 실제 피해 규칙 변경 금지.
- SP rank, 통달의 현행 실제 데이터/효과 원천 조사해 중복 성장 없이 common modifier로 연결(별도 통달이 존재하지 않으면 기존 경지와의 관계를 명시, 임의 새 progression 금지). 기존 장비의 승인된 밀침/brace/단련/jump 등 모두 실제 profile/effect 이벤트에 연결. mass/grip/jumpHeight/impactDamageScale/impact coefficient 수정 가능한 한 registry. 1m/100kg/30m/s 및 질량·마찰·성장 스케일 해석값 재검증. 20m lethality 기준 보존(명시 저항/퀘스트 예외 제외).
- AI는 기존 안전 경로 구조 활용. routeHazard만 추가하고 legacy MAX_WALK_SLOPE=35°가 실제로 길을 막는 경로는 재검토. actor-specific grip/물성으로 안전 통행 판단; 가파른 오르막은 실제 못 오르고 안전한 내리막/낮은 턱·점프 가능 경로는 제한된 edge action으로 지원. 최초에는 낮은 턱과 안전 낙차 후보(예 0~3m, 실제 clearance/impact energy/landable target 및 HP 위험 평가)만 이용, 대규모 경로 물리 brute force 금지. 적/아군/NPC의 기존 역할 및 mission 보호, 실제 AI 전투 01/03/08에서 이동/포격/턴 복귀 확인. 물리 엔진과 경로의 3D support ID/pose 일치, 이동 예산 회피 금지.

### R9 [P1] — 실제 미술·음향·성능·저장·정식 배포 마감

- CTE-Q §7의 근접/AIM/실제 재질·clay/에디터 재열기 및 성능 남은 검수 완료. HPX는 실제 피격/미끄러짐/낙하/착지/공중 복원/치명타/시체 잔존, 물리 방향과 모션의 일치, 착지음/충돌 강도에 따른 SFX/VFX, 발 지면·카메라·박힌 화살의 일치. 기존 CHAR-V3.1 authored pose 및 발사 원점 재설계 우선 규칙 보존; 부자연스러운 motion을 물리 값 왜곡으로 숨기지 않는다. 신규 캐릭터 모델 제작은 제외.
- 기존 보고된 24/48 body 물리 p95 0.8~1.5ms, 01/03/05/08 화면 갱신 p95 ~18ms와 collision batching 개선을 기준으로 비교. 이전 synthetic 반복 impulse만으로 완료 금지. 실제 03·08 밀집 전장 AI/조준 preview 및 다수 actor/corpse, 신규 solid props 수백 개 포함. CPU/GPU frame p95, physics/sweep/AI p95, memory, packet gzip/initial load를 비교. full engine step마다 전체 mesh/proxy rebuild 금지. 대표 24/48 인원·시체 조건 최소 검수(기존 physics p95≤2ms 목표, p95 frame regression 목표 기존 계획 준수, 초과 시 병목 설명·수정). 실제 모바일/GPU 불가 시 측정 한계 명시. 필요 최소 검사 원칙, 동일 수치 반복 산출 금지.
- actual game 01 출정/교량·03 전투·05 물길·08 상여 연속 미션, 허공터 모든 64 기예 actual event, 동적 spawn/소환, 관통 중·공중 사망·시체 재피격·review 중 저장/재개 검수. 저장 migration 및 기존 프로필/장비/진행 유지. 현재 baseline master의 공개 campaign workflow 실패도 조사하고 최종 정식 주소의 관련 검사 정상 확인; unrelated 실패는 근거와 해결/격리 필요, 실패를 PASS로 표시 금지. 공식 master/Pages 및 정상/디버그 동일 경로(새 preview URL을 운영으로 남기지 않음). 최신 master 병행 변경 보존, 강제 푸시 금지.
- 기존 두 결과 보고서를 R1~R9/CTE-Q §7 항목별 PASS/FAIL 및 실제 근거/commit/실측/재현으로 업데이트. 미검수·미반영은 완료가 아니다. 특히 R1~R7 미해결이면 master 병합 금지, R8~R9도 이번 위임 범위라 전체 완료 전 보완. 사용자에게 최종 정식 커밋 및 배포 확인 결과를 보고. AGENTS.md의 증거/최소 검수/단일 정식 실행 규칙 준수.

## 13. HPX-R2 — 지표 관통 긴급 수정 및 조작·밸런스·사망 방향 보완

2026-12-05 사용자 승인. 검토 기준 master `1a8867276cddd66abfecc988559ad43f37413609`, 실행 판본 `cb22b92be` 및 [HPX-R 보고](WORLD_3D_HPX_REPORT.ko.md#hpx-r-후속-검수). 이후 병행 CHAR-HPX 계획 `54c4b463` 포함 최신 master를 다시 읽고 그 위에서 작은 범위의 후속 작업을 수행한다. 기존 R1~R9의 구현/배포 기록은 유지하지만 이번 플레이 제보를 이전 테스트 성공으로 기각하지 않는다. 새 코드·수치의 현재 정본은 본 절 및 Parameter v1 §9. R2-01~05 전부 이번 위임에 포함한다.

### R2-01 [P0 Critical] — 연속 지표 관통 및 심연 추락

**사용자 제보:** 1막 1장 다리 주변의 경사면에서 일반 이동하던 캐릭터가 실제 지형 아래로 떨어져 추락사. 정확한 XY/다리/입력은 미확인. 두 교량(상부교/수레교)과 주변 경사면을 모두 조사한다. 실제 절벽에서의 정상 낙하를 차단하는 수정은 금지.

**독립 코드 재현:** 검토판의 실제 `hpx-body.mjs`, `hpx-parameters.mjs`, `world3d-collision.mjs`를 실행하고 기존 hpx-world.sweepActor의 sole ray + 3 rounded probes에 해당하는 간소화된 fixture를 구성했다. 9×9 cell, .4m 간격, 10×10 vertex 연속 단일 지표(구멍/절벽/교량 없음), 표면 path, 72kg, grip 1, accel 7m/s², 30Hz. 다음 결정론적 입력은 회귀 fixture로 재사용할 수 있다. 이것은 실제 01 사고 위치의 재현이 아니라 **동일 종류의 연속 지표 관통을 독립 solver에서 재현한 것**이다.

```js
let seed=1234567;
const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const heights=Array.from({length:100},(_,i)=>
  .22*Math.sin((i%10)*.9)+.18*Math.cos(Math.floor(i/10)*1.2)+.12*(rand()-.5));
// Cells x,y=0..8. Each cell uses [a,b,c], [a,c,d] with +Z winding.
// XY=(.4*x,.4*y), z=heights[y*10+x].
const x=.3+rand()*3, y=.3+rand()*3, angle=rand()*2*Math.PI;
// x=1.1648627274669707, y=.6396408779080958, angle=.9225891930630772
// Initial foot on support(x,y), velocity zero, ground=that support.
// Intent (2*cos(angle),2*sin(angle),0) m/s, tick 0..15, then release.
// collision.support, sole ray with current upward-face filter;
// rounded sphere probes radius .22, center z offset .22,.75,1.28,
// same face filter as hpx-world.sweepActor. Actual stepBody dt=1/30.
```

| tick (0-based) | foot Z − actual local ground Z |
|---:|---:|
| 12 | +.001105m |
| 13 | +.001344m |
| 14, first contact after separation | −.002502m |
| 14, end | −.011195m |
| 15 | −.047874m |
| 20 | −.395469m |
| 40 | −4.726637m |
| 59 | −12.770470m |

14번 tick에서 최초 직선 sweep은 t≈.36104274, normal=(.3608893,.02183125,.9323531), contact point=(1.58157284,1.19148906,−.21632638)m를 반환했다. 가속 궤적상의 TOI 보정 및 separation 뒤 다음 sweep의 시작점은 (1.59267071,1.20835638,−.21994447)m로 실제 면 아래 2.50mm였다. 이후 지표 탐색/접촉이 누락되어 낙하가 지속됐다.

**우선 원인 조사:** hpx-body.mjs:92~154의 supportNow/planBody/advanceBodyPlan/staticBodyContact, hpx-world.mjs:95~119의 sweepActor, advanceContacts의 TOI/separatePair/동시 contact 및 world3d-collision.mjs의 finite triangle sweep/정상 방향/inside 판정. 직선 chord의 contact plane에서 보정한 가속 TOI가 실제 finite triangle/edge/vertex 및 인접면을 다시 검증하지 않는 경로, 지표면보다 낮아진 foot에 ceiling+4mm support query가 실패하는 경로가 재현된 원인 후보. 실제 사고 지점에서 동일 원인인지 확인하고 bridgeEntrance, seam/triangle winding, 좁은 lower deck 및 pair separation까지 조사한다.

**구현 계약:**
- chord에서 얻은 후보 접촉은 실제 가속 경로상의 위치/접촉 feature/finite face와 일치하는지 검증. 필요하면 가속 궤적을 bounded local subsegment로 분할하여 actual earliest TOI 재탐색, 인접 triangle 포함. 접선/곡면 경계, apex에서의 비단조 운동, 여러 동시 접촉, seam 및 교량 하부 처리. contact 시점·position·normal·velocity·energy가 같은 사건을 나타내야 한다. 기존 30Hz 및 국소 CCD 성과 유지. 전체 60/120Hz 상향, 범용 엔진 도입 불필요.
- 이미 유효한 지표 위에서 시작한 운동이 연결된 지표의 solid side를 통과하지 않도록 각 실제 advance/contact/separation의 비관통 불변식을 검사. 지면에서 이탈한 정당한 자유낙하와 수치적 침투 구분. 침투가 검출되면 해당 substep의 이전 유효 pose, 실제 접근 측, connected surface/triangle/fan, headroom을 사용하여 충돌 재계산 및 최소 depenetration. 수정된 경로에서만 실제 impulse/피해/착지 event commit. 수치 보정에 별도 충돌 피해 부과 금지. R1의 실제 낙하 에너지 및 R3의 순서/운동량 보호. 반복 해결 실패는 bounded 진단·안전한 마지막 유효 substep 복구; 정상적인 cliff 낙하, 사망, void를 임의 복구하지 않는다.
- **단순히 support ceiling/tolerance를 크게 늘리거나 highest floor로 snap, 맵 전체 가상 바닥, invisible cliff fence, 피해 면제, 강제 위치 초기화로 증상을 숨기지 말 것.** 같은 surfaceId=ground라도 cliff fan/다층의 접촉 연결이 다를 수 있다. 지표 내부인지 정당한 교량 아래인지 구분할 근거(이전 pose/solid side/connected patch/actual geometry)를 확보. 아래쪽 접근을 위로 순간 이동시키지 않는다. 현재 01 상·하판 실제 clearance와 bridge normal 계약 보존.
- 검수: 위 fixture는 수정 전 FAIL→수정 후 PASS를 실제 기록. 동일 정상 지표에서 tick마다 signed clearance 검사(수치 skin 범위 내, 지속/누적 관통 절대 금지; 초기 허용 최대 2~4mm의 근거 보고), input release 후 안정 정지. 다양한 경사 normal 변화, cell/half/subcell seam, convex/concave, slope angle/material/속도·입력·시뮬레이션 위상/30Hz와 비교 60Hz, 경계/넉백/점프/비행/시체를 소수 결정론적 parameter sweep으로 검수. 지형/물리/actor-pair 통합 경로에서도 같은 불변식 적용. 기존 19.620/19.622/19.625m, 4/20m, 실제 절벽 낙하, 3체 연쇄 피해/귀속, 지면에서 벗어나는 upward J, 나무 충돌, 턴 안정화 회귀. 
- 실제 정식 01의 두 교량 입구·출구·상판·하부 및 주변 모든 연결 경사면을 world data의 후보 support에서 스캔하여 방향키/WASD(8방향 + 대각/사면 법선 변화 방향), 이동/정지/왕복, jump/knockback으로 탐색. 유효 지상 pose가 지표 내부로 진입하거나 심연으로 떨어지는지 자동 검출. 위험 좌표/normal/triangleId/TOI의 정확한 재현 로그 및 실제 정상 플레이 증거. 03/05/08 및 1막 전체 packet의 geometry invariant는 관련 최소 회귀로 확인. 사용자 사고 지점을 특정하지 못하면 그 사실을 명시하되 자동 탐색 결과와 유사 재현 수정을 제시한다. 실제 정식 주소에서 교량 주변을 플레이하기 전 완료로 표시 금지.

2026-12-06 후보 구현에서 원문의 seed fixture를 실제 `stepBody`와 `createWorldBodies`로 재현했다. 기준 tick59의 지표 간격은 각각 −12.770470m와 −12.808489m였다. 국소 finite sweep 수정 후 같은 입력의 관통이 사라졌다. 실제 01 CTE 양 교량의 인근 support를 8방향으로 시험하자 cart-bridge 가장자리에서 추가 5건의 접촉 실패가 나왔다. 예를 들어 시작 (33.5293523, 36.6487823, −.5558610)m에서 남쪽으로 걸을 때 tick5에 −7.6408mm를 관통했다. 원인은 상체의 deck edge 접촉이 지지된 발을 아래로 밀어낸 것이었다. 기존 지지면과 edge의 접촉을 함께 풀고 separation의 실제 고체 sweep을 추가한 뒤 328개 보행·정지 및 총 984개 보행/점프/충격 입력에서 관통 0건이었다. 이 범위의 최소 signed support 간격은 부동소수점 오차 약 −4.22×10⁻¹⁵m였다. 입력은 `topview/tests/hpx-contact-regression.test.mjs`에 남긴다. 기존 낙하 임계·양 교량 entrance/side·시체·공중 복원 회귀도 통과했다. 실제 사고 XY는 미특정이며 정상 속도 실기·정식 공개판 확인은 남아 있다.

### R2-02 [P1] — 설오 화살 계열 충격량 ×0.50

아래는 R2 당시의 실측 기준이다. HPX-RE는 이 전달률을 계승하며 격퇴시의 물성과 모든 물질탄의 환산질량은 §16.3을 따른다.

- 사용자 최종 결정: **기존 HPX-R 대비 절반(1/2)**. 검토 중의 1/3 제안 폐기. 현재 hpx-attacks.mjs의 arrow family profile/child/shock/follow-up/volley/귀환·관통 budget에 한 번만 공통 factor를 적용. Parameter v1 §9가 새 기준. 평사 M_eff 10.44→5.22kg, 격퇴시 20.88→10.44kg, 쇄암시 14.62→7.31kg. A04/A15 등 분열·파생 총 budget, A07 shock, ironChip 및 실제 화살계 AP follow-up도 같은 비율. 0인 효과 및 순수 control/teleport는 그대로. 같은 A/LA 물리 화살 스킬을 적이 재사용하면 동일 기예 물성 사용(별도 caster 전용 multiplier 금지), 별도 몬스터 깃/목편/파동·다른 직업의 검기/호리병은 대상 아님. 공격별 실제 root profile에 기반해 분류, 단순 prefix로 무관 effect까지 중복 적용 금지.
- 피해·발사 속도/궤적/사거리/중력/항력/관통 속도와 η=.15 및 기존 성장·장비 multiplier는 그대로. 질량/마찰/비행 PD/turn gate를 화살 밸런스 조정에 맞춰 왜곡 금지. HPX 예측·실탄과 시체 재피격도 같은 계산. 현재 100kg, 30m/s 평사 수평 fixture에서 J=156.6N·s, Δv=1.566m/s, μk=.5 수동 Coulomb 평지 정지거리≈.25m(능동 회복 시 더 짧을 수 있음). 이 비교 조건은 실측의 능동 회복과 구분한다. 100kg A05 at 26m/s: Δv=2.7144m/s, 수동 정지거리≈.751m; 30kg 까마귀 A05 at 26m/s: Δv≈9.048m/s vs 18.096m/s. 초기 속도 절반/운동마찰 평지 거리 1/4, 공중 변위는 포화 controller에 따라 달라짐.
- 실제 허공터 및 01/03의 소형 공중 까마귀/박쥐 생존·사망, 일반 지상/대형 몬스터 평사·격퇴시, 관통시/A07/A04/A15 representative event에서 실제 J의 비율, 탄도 일치, corpse wake/turn settle을 확인. 넉백의 시각적 효과는 유지하되 과도하게 전장 밖으로 날아가는 문제 개선. 수치를 임의 재조정하지 않는다.

### R2-03 [P1] — 일반 점프/사격 입력 모드 분리, HUD 변경 금지

- Full 3D 전투에서 이동 모드의 **Space keydown 단발 일반 점프**, repeat 무시, keyup으로 사격 release 금지. 조준 모드에서는 Space keydown 충전/keyup 발사, 일반 점프 불가. Ctrl 단독/keyup의 기존 점프 경로를 전부 제거하고 카메라 Ctrl+좌드래그·일반 Ctrl 조합 유지. Z/Shift 등 실제 기존 MOVE/AIM 상태 하나에 따라 판단. 이동 모드에서는 새로운 공격/충전 시작 금지. 조준 모드에서 일반 점프 입력(터치/HUD 버튼 포함) 무효. UI 표시 상태는 변경하지 않고 기존 버튼/키 입력의 행동 핸들러만 적용. **HUD 마크업·배치·크기·아이콘·스타일·버튼 가시성/disabled 시각 표시 변경 금지. HUD 개편은 후속 별도 위임.** 입력에 대한 기존 키 도움말/shortcut 안내만 Ctrl→Space 및 모드별 동작으로 필요한 만큼 정정하고 신규 UI/레이아웃 추가 금지.
- install.mjs의 window capture ControlLeft/Right 처리와 shared/runtime/main.js의 document keydown/keyup(공용 Space begin/release, Ctrl jump)이 동시에 발생하는 이중 경로를 정리. Full 3D 입력 처리에서 Space press origin action(jump vs charge), 소유 actor/skill/engine/mode를 한 번 기억하고, mode/actor/turn/modal/blur/visibility가 바뀌면 안전하게 취소. 이동에서 눌렀다가 Z로 바꾼 뒤 떼어도 사격 금지, AIM에서 충전 후 MOVE 전환되면 발사 금지. 키 hold/repeat로 이중 점프/공격 금지. Ctrl+Space 같은 modifier 조합과 포커스된 입력/대화/모달은 정상 기본 처리. UI 입력을 통한 AI/디버그/엔진 단위 fire API 변경 금지; normal player input에 동일 guard.
- 기존 얼음호 수동 기폭, 파산격 급강하, 전로시 추가 조작처럼 이미 발동된 기예의 허용 후속 입력은 일반 신규 공격/일반 jump와 구분하여 기존 동작 유지. FPS pointer lock/마우스 사격/터치 charging cancel, 게임 배속, pause, 휴식터/주막/컷씬/대화에서는 기존 금지 정책 유지. 실제 normal/debug/허공터의 키/버튼/조준 시점, mode 전환 도중 Space, Ctrl 드래그, special follow-up 테스트. 기존 역사 2D 실행 경로의 조작을 이번에 개편하지 않는다. HUD screenshot/layout 변경 없는지 확인.

### R2-04 [P1] — 일반 점프 높이 +20%

- 최종 일반 자유 점프 높이는 설오 1.38m, 담허 1.20m, 휘겸 1.56m, 소단 1.26m다. 물성표 §9의 동일 높이 배율 ×1.20과 `sqrt(2gH)`를 사용한다. 기존 H>0인 실제 일반 점프 가능 배우의 공통 기본 H만 20% 상향(0은 0, 비행/고정 제외); 기존 장비/SP03 배율 한 번만 합성. 사용자 요구의 전반적 개선을 위해 공통 일반 jump profile에 적용한다. 특수 공격 도약/돌격의 기존 탄도·거리는 변경하지 않는다. 이동력 비용과 기존 공중 조향 budget 보존, 기존 safeHop AI 판단은 새 물성 사용하되 무리한 경로 개척 금지.
- 단순 높이 증가가 아니라 실제 구렁 탈출을 검수. 1m 턱/1.2m 전후 턱 및 굴곡, 다리 주변 낮은 홈/경사, 좁은 공간/천장, 착지/수평 입력/점프 중 실제 접촉. R2-01의 solver 오류를 상향값으로 은폐 금지. 기존 접지 판정이 자발 점프를 불필요하게 막는지/수평 조향 및 이동 budget 사용이 정상인지 확인. 정상 접촉을 유지한 경사에서는 적절히 점프, airborne/이중 점프는 금지. 설오 이론 vz≈5.203m/s, apex≈1.38m, 같은 높이 체공≈1.061s; 30Hz 실제 오차 기록. 20%는 높이 기준이며 속도 20% 증가(높이 44% 증가) 금지.

### R2-05 [P1] — 몬스터 사망 방향 다양화 및 물리 자세 정합

- 현재 character-motion.mjs의 단일 Death clip 선택, world3d-actors.mjs의 visualHeading/Death freeze, world3d-combat.mjs actorShape의 dead hull이 생전 heading에 종속된 경로 조사. 모든 일반 몬스터가 같은 쪽으로만 쓰러지는 시각적 반복 개선. 마지막 실제 치명 충격의 XYZ/수평 방향을 우선 고려하고, 일정 범위의 결정론적 좌우/전후 변형을 허용. 유의미한 충격 방향이 없으면 사망 당시 id/battle seed 등의 안정 해시에서 좌우/후방 등 가능한 변형을 선택. combat RNG 순서를 소비하거나 매 프레임 Math.random, 사망 방향의 재선택 금지. 사망마다 한 번만 선택하여 body state/save에 기록. 기존 시체 위치·속도·질량 및 물리 규칙 변경 금지.
- 별도 대규모 애니메이션 제작/rig 변경/ragdoll 금지. 기존 authored Death pose/clip을 좌우 mirror 또는 소수의 자연스러운 variant, 실제 local down-axis에 대응하는 부드러운 yaw 조정으로 재사용. 모델별 실제 최종 자세 확인, 머리/꼬리/팔다리 뒤틀림·발점 순간 이동·negative scale의 culling/normal 부작용 금지. 명백한 충격 방향의 경우 그쪽으로 쓰러지되 자연스럽게 다양화. 공중 사망은 HPX 실제 낙하/충돌 위치를 따르고 착지/사망 pose 표현만 다양화. 최종 downed pose, 실제 corpse hull axis/COM/ground offset/충돌 bounds와 동일한 authoritative death orientation 사용. 시체 물리/공격/preview가 보이는 형상과 일치. 박힌 화살/부착물, 렌더 freeze/culling/재피격 및 save/reload에서도 방향 유지.
- 병행 [캐릭터 자세 합성](WORLD_3D_CHARACTER_SOP.ko.md#163-자세-합성과-회귀-gate)의 자세 합성/실제 물리 모션 연결과 충돌할 수 있다. HPX-R2 담당은 사망 방향 상태/실제 corpse geometry 및 공통 표시 입력만 책임지고, 애니메이션 합성·리타기팅은 CHAR-HPX 계약의 소비 경로에 연결한다. 최신 CHAR 변경을 보존; 동일 파일 병행 수정은 담당 범위 협의 또는 좁은 patch/merge 후 확인. 새로운 인물 전면 모델링 금지. 대표 인간형/짐승/공중형 몬스터 반복 사망에서 좌우/후방의 자연스러운 변형 및 actual pose/hull 일치, camera 복귀/저장 재개/후속 화살과 폭발의 충돌·재이동, 생존 배우 이동 비차단, 시체 잔존·no duplicate XP 검수.

### 13.6 승인 설계와 운영판의 차이

R2의 승인 입력 정책은 이동 Space 점프, 조준 Space 충전·발사, Ctrl 점프 제거다. 기준 운영판의 `install.mjs`에는 단독 Ctrl 해제의 jump 호출이 남아 있고 `shared/runtime/main.js`의 Space는 충전을 시작한다. `hpx-world.mjs`의 일반 점프 높이 ×1.20은 코드에 연결되어 있다. 점프 높이, 입력 연결, HUD 변경 금지를 별개로 검수한다. 이 문서 갱신은 입력 동작을 바꾸지 않는다.

## 14. HPX-M — 물리 기반 캐릭터·전투 엔진 통합 및 형기혼 충격량

2026-12-05 사용자 승인. 설계 조사 기준 master `f997d0d568665cab84dea7e13f4ac1cba3ad4281`. 실제 착수 시 최신 origin/master/관련 worktree 재확인. CHAR-HPX의 정식 실행판 `aee6dcff` 및 공개 검수 기록 `f997d0d5` 이후의 구현을 계승한다. 기존 codex/cte-q-hpx 브랜치는 조사 당시 master보다 12커밋 뒤처짐/신규 commit 없음, HPX-R2 앱코드는 원격 미확인. R2 구현을 덮거나 같은 문제를 병렬로 중복 수정하지 말고 최신 R2와 통합한 판본으로 최종 검증한다. [캐릭터 SOP §17](WORLD_3D_CHARACTER_SOP.ko.md)와 [캐릭터 자세 합성](WORLD_3D_CHARACTER_SOP.ko.md#163-자세-합성과-회귀-gate)의 연동 계약도 적용. 이 과업은 M1~M4의 공통 인프라와 실제 적용/검수이며, 다른 인물의 모델·모션 전면 재제작은 별도 위임. HUD는 수정하지 않는다.

### 14.0 설계 원칙

> **2026-12-08 MOTION-R P0 후속 승인 (구현 전).** [공통 모션 런타임 재설계](WORLD_3D_MOTION_RUNTIME_REDESIGN_PLAN.ko.md)에서 PF-09 재발을 해결한다. HPX 30Hz의 실제 body/충돌/운동/공격·턴/저장과 receipt 정본은 유지한다. 필요한 이전/현재 확정 state를 읽기 전용 값 snapshot으로 취득하고 렌더 시각 사이의 root·gait·회전·pose를 일관되게 보간한다. 이는 새 물리 계산이 아니다. 접촉/공격 marker/teleport/epoch 등 실제 이산 사건을 구분하며 renderer의 보간값·Bone/표시 FPS를 판정·AI/피해·이동력/턴에 역입력하지 않는다. 전투 action time 및 휴식/저작/입력 시간의 의미도 명시한다. 필요한 HPX presentation interface 변경을 허용하되 기존 motionState/receipt/소켓/저장 의미와 일반 유닛 비충돌·외력 계약을 계승한다. 아래 M1의 과거 physicalPose/pose composition 구현 경로는 새로운 단일 runtime으로 교체 가능하며 구·신 실행 경로를 병존시키지 않는다.

- HPX는 실제 위치/속도/접촉/운동 원인/공격 전달/충돌 에너지/형상과 시간의 단일 정본. 캐릭터 모션은 물리적 현상을 소비하는 표현이고, 생체/전투 의도(조준·시전·대화·휴식 등)는 기존 결정론적 action state를 사용한다. 모든 연출을 강체 시뮬레이션으로 만들라는 뜻이 아님. 실제 위치를 애니메이션 root motion, 임의 고도별 규칙, 렌더 FPS 또는 스켈레톤 결과로 다시 계산 금지. 게임적으로 의도된 기예/서사/비물질 효과는 명시 입력/이벤트로 표현. 30Hz 및 기존 시간순 접촉 solver/CTE를 그대로 사용.
- 동일 물리 법칙을 배우/소환/몬스터 전체에 적용하되 수치/기예별 유효 impulse·범위·제어 profile은 데이터로 관리. 모델마다 별도 운동 법칙 금지. 이미 정식 CHAR-HPX에서 도입한 읽기용 motionState와 pose composition을 확장하고 새 병렬 상태 머신을 만들지 않는다. 렌더링과 물리의 단일 방향 소유권, 실제 발사/타격 소켓의 결정론적 공통 데이터만 반대 방향으로 입력.
- 모든 이전 엔진의 **실제 미사용 코드·중복 로직·obsolete schema/flags/API**를 관련 범위에서 삭제하고 호출처/테스트/빌드 참조도 정리한다. 구판과 신판을 active 3D 경로에서 조건 분기로 유지하거나 no-op으로 무시하지 않는다. 필요한 저장 이행/명시적 역사 도구(실제 호출 근거)만 경계에 격리하여 보존. 별도 플레이 가능한 구판을 유지하는 명분으로 dead code를 남기지 않는다. 반대로 현행 미션/AI/제작기·필수 migration 등 사용 중인 기능을 근거 없이 삭제하지 않는다. 전역 재포맷·무관 리팩토링 금지.

### M1 [P0] — HPX Motion State 및 물리 사건의 공통 정본

**2026-12-05 조사 기반:** hpx-world.mjs의 motionEvents WeakMap/motionState(u,result), advance의 landingMotion/airAt/fallAt, jump/impulse의 receipt, character-motion.mjs의 physicalPose 및 world3d-actors의 HPX 소비 경로. 당시 CHAR-HPX는 실제 지지/법선 접근속도/단위질량 에너지를 이용한 JumpStart/AirLoop/Fall/LandSoft/LandHard/Brace/Stagger를 설오에 연동했고, 시체/다른 인물의 공통 소비도 시작했다. 당시 rush의 null 반환 및 접촉·이동 정보 부족을 같은 인터페이스에서 보완하는 것이 아래 M1의 목적이다.

2026-12-06 구현은 rush를 포함한 실제 몸체의 상태와 최신 receipt를 같은 인터페이스로 제공한다. Continue는 작은 `b.hpxClock` version1의 time/tick/sequence와 `u.hpx.motion`의 gait·원인·최신 실제 receipt를 보존한다. 저장에는 plain 값만 두며 epoch는 새 수신 캐시에 생성한다. 같은 owner/skill/shot의 jumpCause를 실제 복원 cause에 연결하여 자발 점프를 피격으로 오분류하지 않는다. motion 기록이 없는 구저장은 실제 몸체와 jumping 의도를 사용하며 저장되지 않은 과거 gait·사건 시간을 만들어 내지 않는다. 기존 객체를 재사용하고 바뀐 사건만 shallow copy한다. actor-pair 접점은 상대 sweep 좌표를 실제 두 capsule의 TOI world 접점으로 변환해 두 수신자의 receipt에 동일하게 남긴다. 표시 주기·culling·save 및 실제 리그/발사 원점 검수와 한계는 [캐릭터 SOP §18.1](WORLD_3D_CHARACTER_SOP.ko.md)과 통합 보고서에 연결한다.

1. 실제 HPX body에서 position/velocity, 필요 시 실제 step acceleration, facing/heading, contact/surfaceId/normal/material, 실제 support 여부, active flight/hover, jump/rush/pull/forced impulse/ground traction, slip/locomotion/recovery/passive/sleep/dead 및 현재 시간/tick을 읽는다. cause와 locomotion 상태는 동시에 존재 가능(단일 enum으로 물리 현상 손실 금지). locomoting은 단순 입력 여부가 아니라 실제 추진/접촉 결과, slip은 motor의 traction/접촉 제약 및 실제 운동에서 유도. 기존 기록으로 충분하면 새 저장 필드 금지. 실제 ground tangential velocity 및 해당 tick의 유효 grounded travel distance(사면 길이 포함), 자발 gait travel과 passive displacement 구별. 기존 tvStride의 예산용 거리와 표시용 지지발 stride를 혼동하지 않는다. 읽기 시 body 생성/상태 변경/렌더 의존 금지. 기존 result object 재사용/cheap cached view 허용; 반환 값 쓰기로 물리 변경 불가 계약.
2. 실제 승인된 takeoff, support loss, impulse/recoil, contact impact, landing, death, explicit placement/teleport 및 필요 state transition에서 작은 presentation receipt를 확정. impact는 actorId, engine epoch/tick/sequence, contact point/normal/feature/material, pre/post velocity와 normal relative speed, 실제 J(단위 N·s) 및 specific dissipated energy(단위 J/kg), cause/owner/skill 식별을 필요한 만큼 제공. 같은 확정 접촉의 iteration/rollback/지속 지지에서 가짜 반복 event 금지. R2-01 수정과 충돌하지 않도록 확정된 contact에서만 publish. impulse 입력 event와 실제 collision event의 에너지 혼동 금지. 기존 worldBodyImpact/landing/gear/FX/SFX를 가능한 한 같은 receipt에서 파생. 유효한 impact energy < 피해 임계치인 일반 착지도 표현. 현재 CHAR의 22J/kg 강착지 및 0.25J/kg grazing 무시 등 표시용 분류는 CHAR 소유, HPX의 39.24/196.2 피해 기준은 보존.
3. 고유 사건 ID/시간과 짧은 per-actor receipt(필요 최소 bounded history 또는 latest significant events)를 유지하여 15/30/60Hz·가시성/culling·pose 갱신 저빈도에서 실제 이륙/착지/치명타를 누락하거나 매 프레임 재생하지 않음. 엔진 preview는 독립 state 및 receipt; live 렌더/음향 부작용 금지. 저장/재개는 현재 HPX state에서 올바른 모션을 재구성하고 과거 충돌 피해/사운드 재발화 금지. 필요한 영속 정보(사망 orientation 및 실제 lifecycle/ongoing action)만 versioned 저장. transient cosmetic event를 전부 저장할 필요 없음.
4. CHAR 모션 소비는 기존 physicalPose/pose composition을 통해 통일. 일반 이동/jump/낙하/슬립/반동/비행/시체와 special rush/명시 컷씬의 경계를 명확히. HPX-enabled 실제 이동에 u.airborne/u.moving/u.vx fallback 및 별도 렌더 낙하/랜덤 root motion으로 상태 추정 금지. 기존 스킬 legacy flags가 현행 action identity에 실제 필요하면 명시 역할로 제한. 실제 support에 따른 foot IK, passive/slip/air에서 old foot lock 해제. 보행 거리·속도는 물리에서, clip/pose/hysteresis/IK는 CHAR에서 결정. root position은 이전/현재 물리 tick 사이 보간만 필요 시 적용(teleport/discrete phase boundary는 reset); 렌더 pose를 다시 물리로 입력하지 않는다.
5. 검수: 기존 CHAR-HPX actual pose/접촉/재개·주막 및 궁술 V3.1 회귀. 1.2배 일반 jump의 정상 착지, 절벽 이탈·정점·슬립·넉백·M13 upward impulse·rush·비행/사망·재피격/시체, 실제 30Hz simulation vs 15/30/60Hz renderer·culling·save. 상태/충돌/피해/턴은 렌더 여부와 독립. 1s settle gate에 animation loop/clip duration이 새 blocker가 되지 않음. 기존 부족 모션은 명시된 의미 fallback 유지하고 자산 없음을 기록(가짜 구현 완료 금지).

### M2 [P0/P1] — 모델 형상 데이터 정본 및 현행 공격 판정 관용성 보호

- 사용자가 실제로 경험한 문제: 시각상 휘겸 검이 몬스터의 발/하체에 닿아도 맞지 않는 사례. 설오 조준 난이도를 높이는 작은 hurt volume은 반려. **현재 넓은 피격 판정 수준을 유지하는 것이 확정 요구사항.** 정확한 피부/뼈 충돌과 게임의 재미를 동일시하지 않는다. 실제 공격 판정이 모델보다 다소 넓어도 정상적 게임 affordance. 미술 모델 크기 변경을 이유로 hit volume을 축소하지 않는다.
- 실제 world3d-combat.mjs:27~41 `envelopes/projectileAllowance`, :412~455 actorShape, :452~490 cache/actorCollisionGeometry, :1696~1715 attackShape. 현행 body shape와 실제 attack volume은 분리되어 있다. 지상 적은 foot/ground plane까지 확장하고 radius에 width allowance 및 1.20배, 공중 적의 projectile에는 각 part radius+.26m, low−.18m, high+.25m. 다른 적 유형의 개별 width/height allowance(예 hound .16/.55, boar .17/.52, stag .13/.34, crow .12/.24, bat .13/.23, ghost .12/.22, 일반 .12/.22)와 기존 team/summon/objective/grounded 조건, 실제 기예별 collision mask/precision 약점 판정을 보존. 최신 R2 이후의 actual baseline과 대조. HPX physical movement hull과 attack volume을 하나의 작은 capsule로 강제 통합 금지.
- **M2a/P0:** 기존 넓은 영역을 고정한 실제 projectile/near-foot/하체/공중 몬스터 hit regression을 먼저 작성. 설오 실제 탄도와 예상 궤적/차폐에서 중심·가장자리·하체 명중 parity. 휘겸 spatialMeleeContact(:1649~1667)의 0~2m caster-relative vertical band, attackShape ground extension, sector/span/reach, terrain sweep origin(foot+.92) 및 lower edge/neighbor surfaceId를 조사한다. 일반 동일/연속 지지면에서 검술이 실제 유효 범위에 닿는 발/하체의 false negative 해결. 피격 면을 body center만으로 판단하거나 접촉 허용 폭을 줄이지 않는다. 여러 valid contact candidate 중 실제 차폐되지 않은 점 사용 등 필요한 최소 수정. 실제 높이 차이·벽/절벽·범위 밖·반대 방향은 정상 miss. 모든 melee hit가 벽 너머까지 적중하도록 broadphase/occlusion 무효화 금지. 기존 hit count/damage/precision 유지. 기존 hit 영역 안의 표본이 새 데이터로 miss가 되면 실패; 정당한 버그 수정으로 확대된 표본과 이유 기록. 실질적으로 불필요한 모든 관절별 hull 생성 금지.
- **M2b/P1:** 현행 envelope/allowance 및 캐릭터 root/scale/COM/downed shape/필요 socket/contact anchor를 explicit actor asset metadata로 옮기고 기존 manifest 또는 그와 같은 저작 원천에서 headless용 결정론적 profile을 생성한다. 한 원천/생성 규칙, sync simulation 초기화 전에 검증 가능한 데이터; physics가 브라우저 GLB load/render bone에 의존하지 않도록 한다. modelScale/giant/merge/복합 hull·정적 gate 등 모든 실제 키와 기존 명시 alias를 지원. model shape/physics profile을 서로 복사하여 두 독립 정본으로 유지 금지. 기존 geometry dimensions를 그대로 이행하고 실제 baseline volume parity 및 물리/시체/attachment 검수. metadata를 새로 채웠다는 이유로 재밸런싱 금지. 질량/grip/jump/flight/HPX coeff는 HPX 소유, model mesh로 자동 질량 산출 금지. 지형 운동용 capsule/몸통 proxy, 관용적인 공격용 volume, 시체 downed hull의 용도 분리. 필요한 경우 소수 compound primitives. 실제 COM은 기존 aimWorld 효과 중심과 구분(향후 새 모델에서 정해진 값; 이번 이행에서는 기존 radial center·hit 위치를 의도 없이 변경하지 않음).
- 머리/몸통/사지/무기·발점·Death pose의 실제 scale/좌표·yaw·support offset을 새 모델 저작/manifest에서 검증. R2-05 사망 방향 authoritative orientation/시체 hull 및 박힌 화살 정합을 계승. 정식 후속 모델에서 profile이 누락되거나 기존 관용성 baseline보다 작아지면 production validation 실패. 모든 actor geometry를 실시간 스켈레톤/triangle collision으로 전환하지 않는다. 24/48인 budget 보호. CHAR와 동일 파일을 병렬 전체 교체하지 않는다.

### M3 [P1] — 물리와 기예 모션의 발사·타격 시각/시간 계약

- 설오 V3.1 `seolo-launch.mjs/seolo-launch-sockets.mjs`의 실제 authored pose에서 추출된 소켓 및 seoloLaunchState를 공통 원리의 첫 implementation으로 계승. actual/preview/AI/rendering이 같은 world position·heading·skill action phase·정해진 socket/launch direction 사용. 기존 설오 소켓 정확도/발사 허용 위치/실탄·예상 일치를 보호. 모델 로딩 여부, Bone 현재 프레임이나 렌더 FPS를 읽어 authoritative hit/발사점을 결정 금지. 신규 projectile origin을 매 기예에 하드코딩하지 않고 기존 실제 제공 데이터/명시 기존 fallback을 정리한다.
- 시전/발사/타격의 결정론적 action clock 및 markers (prepare/release/contact/recovery, 복수 stroke index)를 실제 현행 스킬 사건에서 공통화. warriorMechanics.ts tickWarrior의 delay(.075/.20/.25 등), interval 및 hit count를 기존 의미대로 보존하여 데이터/marker 계약으로 제공. animation callback으로 피해/충격량/턴을 발생시키지 않음. 실제 타격·release event에서 renderer, 음향, VFX를 같은 tick/phase에 맞춤. 기존 공격 범위와 관대한 hurt volume, 회복 시간, 비용, 피해/HPX movement를 재밸런싱하지 않는다.
- 당장 범위: 설오 existing launch proof 및 공통 asset profile/marker contract, 현재 4인 및 대표 몬스터의 기존 기예 이벤트 매핑/검증. 새 모션 없는 담허 투척 손/지팡이, 휘겸 검기/타격, 소단 부적/혼령 등의 실제 socket/timing은 저작된 원천이 존재하는 부분만 적용. 이후 실제 3D 제작에서 SOP §17로 필수 제공/검수. 없는 데이터를 임의 bone 좌표/하드코딩으로 발명하지 말고 기존 의도된 geometry를 fallback으로 명시. 새 모델·모션 패키지를 전면 제작하거나 전 스킬의 blade sweep를 실시간 뼈 기반으로 바꾸는 작업 금지. 앞으로 approved model의 소켓·타격 marker는 실제 물리 판정과 동기화하되 판정의 관용성과 기예 범위 보존.

### M4 [P0 설계/ P1 구현] — 형·기·혼 결합을 통한 공격 충격량 통합

#### (a) 형기혼 결합과 피해

피격 직전의 실제 정규화 공격 A와 효과 방어 D에서 `dot(A,D)`를 구하고, 정해진 공격성 J₀에 한 번 곱한다. 기존 장비·패시브·채널별 override 및 실제 provenance를 유지한다. 방어 프로필, 양의 혼행 충격량과 J=0인 주박은 [물성표 §10–11](WORLD_3D_HPX_PARAMETERS_V1.ko.md)에 있다. 피해의 clamp·affinity·치명타·보상·대상 보호는 기존 피해 경로가 소유한다. 임의 D 정규화, 반복 결합, 지수/threshold를 추가하지 않는다.

#### (b) 공통 hit snapshot 및 실제 impulse 적용 경로

- engine.ts applyHit의 실제 attack resolution(명시 damageSkill, p.existenceAttack, 등록 skill, 소환 실제 attackForHit, raw source/credited source, captured equipment.vector와 echo/keeper-return 예외), target defense를 하나의 기존 existence helper/receipt로 정리. 피격 직전 실제 A/D를 한 번 확정하여 피해 계산과 HPX impulse 양쪽에 같은 snapshot 전달. 현재 resolvedHit은 applyHit 후 HP/shield 감소를 보고 호출하므로, 치명타/현형부/상태변화 후 별도 벡터 재해석으로 차이가 생기지 않도록 실제 hit receipt 전달. projectile root/child/반향/return/소환/장비 공격 벡터를 damage와 다르게 재구성 금지. exported HONRO_CORE/공유 TS 모듈을 통해 동일 함수 재사용; HPX JS에 ATTACK_EXISTENCE/MONSTER_EXISTENCE 복사 금지. 직접 피격/유효 damage event 자격, 현재 shield/guard/퀘스트/nonlethal·팀 규칙 유지. 기존 0 HP/방어로 막힌 event가 새로 damage를 일으키거나 무적·보호 actor를 강제로 밀지 않음. 시체의 유효 physical impulse만 별도 기존 승인 contact 경로에서 같은 A/D 계산(사망 body의 현재 effective defense, 생명/피해/XP 없이). 
- 실제 `hpx-attacks.mjs`의 none O계/HGS/HLN/HSH/HMO01/H2 등 및 `spiritualChildren` 전체 제외·meteor O prefix 예외는 충격을 전달하는 실제 사건에 대해 제거. §10의 base J0 profile 및 existing damage geometry/actual velocity/origin 기반 direction/radial/child budgets 적용. 비물질 투사체는 유효 충격량(유효 질량 0인 강체를 만들지 않음)을 가진 힘/기의 효과 객체일 수 있다. **phase/stopper/반사/관통/차폐는 별도의 실제 collision policy**, J>0이라 해서 혼령탄이 물리 화살처럼 지형이나 시체에 막히게 만들지 않는다. 현재 world3d-combat의 projectileCollision에서 physical=attackProfile.type 포함 여부를 이용하여 corpse blocker를 결정하는 경로와 corpse blast/hit 처리 등을 분리. 기존 authorized sweep/phase hit 및 burst geometry에서만 corpse impulse(필요 시 nonstopping), 기존 생존 target/damage 범위·지형 투과/차폐 계약 보존. 반대로 물리 화살의 기존 corpse stopper 및 A02 관통/실탄 parity 보존. 추가 피해를 만들기 위해 새 collision mask 도입 금지.
- 최종 impulse 관문은 실제 공격에 공통 적용. resolvedHit, monster pattern/enemy effect의 별도 attack impulse, M99 경계, summon charge, 공격성 script/legacy force의 순간 J 경로도 조사하여 same hit/source receipt 및 coupling 한 번 사용. 기존 명시된 공격과 movement controller를 분리: 정상 중력·마찰·점프·비행·보행·충돌 solver와 actor-pair 연쇄 전달은 일반 역학이므로 형기혼 내적을 다시 곱하지 않는다. 공격으로 주입하는 J에만 적용. 특수 rush의 실제 body contact와 별도 strike J 구분, contact J를 다시 감쇠하여 운동량 불일치 만들지 않는다. 실제 공격성 pull impulse에는 적용, 설치/teleport/포획/속박의 제어 의미 및 단순 강제 control target을 임의 피해/넉백으로 바꾸지 않는다. DoT, 치유, HP 공유/전달, 순수 상태이상, 설치/소환, 준비, 유저 승인 no-knockback 연참(S07) 등 명시 event-only의 J=0은 정당한 의미. 혼령/직업이라는 이유만으로 공격 J=0 설정 금지. 기존 M11 등 기예의 승인된 no-shove 의미는 보존(향후 별도 기예 변경 위임).
- 다중 폭발·관통·반향·child·지속 공격은 기존 root hit ledger와 실제 발수/방향/budget을 보존. 동일 attack receipt가 여러 경로로 전해져도 coupling/impulse 한 번. 힘을 주지 않는 periodic 피해를 impulse event로 오인 금지. 독립 물리 접촉과 스킬 직접 피해를 중복 계산하지 않는다. A02 물리 투사체의 속도 유지, 전달 budget은 기존처럼 pass/terminal의 raw J를 분배한 뒤 각 표적 coupling 적용(상대 반응과 projectile 운동량을 다시 보존한다는 뜻 아님). 기존 HPX-R2 1/2 화살 계수를 전제한 새 §10 테스트는 coupling=1인 중립 fixture에서 직접 기준 검증; 실제 형기혼이 다른 표적의 충격값은 내적으로 달라지는 의도된 변화.

#### (c) 필수 검수 및 밸런스

- [물성표의 공통 결합과 프로필](WORLD_3D_HPX_PARAMETERS_V1.ko.md)의 전체 추가 profile과 공통 coupling을 실제 64 active/몬스터/child/legacy/소환 및 장비의 hit receipt로 검사. 등록 coverage만으로 완료 금지. 순수 basis A=(1,0,0)/(0,1,0)/(0,0,1), neutral D=(1,1,1), orthogonal zero, D>1, mixed/manifested/ward/existenceShift, captured gear vector, echo/return/summon raw source, shield/무적/퀘스트, corpse 및 terminal/pass-through를 테스트. A/D snapshot은 실제 피해 경로와 동일하되 기존 피해 결과/기여도 유지. 실제 A01/A05 vs human/ghost/crow, O01/O02/O03/O04/O05/O16 vs human/ghost, O06/O08/O10 실제 첫 접촉 및 DoT, summonBolt/echo, 적군 혼령 HGS/HLN/HSH/HMO01 및 별도 burst/스크립트. 동일 J_base와 질량의 fixture에서 Δv 비율=내적 비율; 실게임에서는 실제 mass/grip/flight 차이까지 포함해 시각적 넉백 확인. 1/2 arrow 및 기존 1s turn settle/시체/낙하 에너지 regression. new soul attack는 기존 phase/terrain/prop/corpse 차폐와 예상 탄도를 바꾸지 않아야 함.
- HPX-M 완료는 physics/state/geometry/attack의 한 정본이 실제 사용되며 불필요한 legacy 규칙·unused fields/test/config가 제거된 상태. 실제 호출 그래프/검색과 build/runtime coverage로 제거/유지 사유 목록을 작성하고 dead code가 존재하면 정리. CHAR-HPX에서 이미 해결된 공중 pose/mixer 문제를 재작업하지 않고 M1 소비 계약에 맞춘다. 신규 본편 HUD/스킬 수치/모델 외형 전면 재제작 금지. 성능은 30Hz, 대표 01/03/08 및 24/48인에서 관련 물리/조준/모션 p95 및 프레임, culling/sleep/preview 독립성. 추가 allocation/GLB loading 의존이나 전체 전장 pose evaluation 금지.

### 14.5 물리·모션 제작 경계

HPX는 물리 state·형상 조회·실제 공격 사건·접촉 영수증을 소유한다. 캐릭터 제작은 GLB·리그·포즈·발·IK·소켓 및 모델의 형상 원천을 소유한다. 모델별 geometry metadata는 공통 compiler/validator를 거쳐 사용한다. 기존 실제 피격 너비를 줄이지 않고 휘겸 발·하체의 유효 명중을 검사한다. 충돌 형상과 표현 포즈를 따로 검증하며 모델 변경이 물리 누락이나 추가 공격을 일으키지 않게 한다.

### 14.6 형기혼과 주박

피해와 충격량은 피격 직전의 같은 normalized A와 effective D를 사용한다. 형·기·혼 계열의 차등 저항과 저장/소환의 identity·override는 [물성표](WORLD_3D_HPX_PARAMETERS_V1.ko.md)의 종류별 수치에 따른다. 보스 기믹과 아군·중립의 보호를 유지한다. 적군 human과 아군 human을 구별한다. 진영 전환은 원래 저항을 임의로 바꾸지 않는다.

혼령탄·투과령·황천창·실제 소환 공격에는 사건별 양의 J를 사용한다. O06~10·동급 legacy charm·OP01은 실제 피해가 있어도 전달 J=0이다. 피해 수치와 부착/저주는 각자의 사건으로 남는다. 강한 혼행의 혼형 약 2m, 형형 .2~.3m 목표는 대표 최대 수평 전달 기준이다. 8경지 O04에서 자세 회복을 포함한 실측은 혼형 1.606m 및 형형 .250m였다. 일괄 거리 고정, 질량·그립 조작, 피해 D 별도 재정의는 금지한다.

### 14.7 M5 [P1] — 부적의 실제 접촉 부착 및 잔부 시각화

**목표:** 주박 O06~O10의 부적은 충격량 없이 기존 공격/상태 효과를 전달한 후 몬스터 몸 또는 실제 명중한 지형에 붙는다. 기존 화살 부착 및 부적 모델을 재사용하고 물리/게임 규칙과 표시를 분리한다. 공중에서 사라지던 부적을 지형에 가짜로 스냅하는 것이 아님. 새로운 기예/패시브/충돌 규칙/HUD/전면 VFX 제작 범위 아님.

#### 현행 코드와 통합 지점
- shared/engine/src/occultData.ts: OP01 잔부 '빗나간 부적이 잠시 남아 닿은 적에게 약한 주박'. shared/engine/src/engine.ts: occultImpact는 O06/O07 및 O08의 기존 조건에서 OP01 occultTraps를 생성하고 projectile 제거, tickOccult는 현재 expires/대상/범위/저주/피해를 처리 후 trap 제거. O06/O07 trap에는 O08과 달리 worldAnchor가 없는 코드가 확인되어 실제 3D에서 상하층/차폐 불일치 가능성이 있다. 기존의 **기예별 OP01 자격(현재 O06/O07/O08), rank/damage/지속/최대 trap 수/소모/발동 시점**은 바꾸지 않는다. 현재 실제 3D 좌표로 연결하고 동일 XY라도 다른 deck/벽 뒤는 잘못 발동하지 않도록 실제 support/차폐 검수. O09/O10 미명중 부적도 보이는 paper는 남되 신규 OP01 효과 추가 금지.
- topview/src/world3d-combat.mjs: worldHit의 실제 worldSurface/point/normal, impact의 실제 terminal 제거 직후 arrowLodged 및 u.hpx.lodged. topview/src/world3d-vfx-lodged.mjs: 기존 LodgedArrows의 target local/bone binding, placeOnSkin의 제한 샘플, instance 표시 및 corpse 지속 처리. world3d-projectiles.mjs 및 world3d-vfx-flight.mjs의 실제 charm 모델/flight style. 이 기반을 같은 attachment pipeline으로 정리하며 별도의 부적용 대규모 엔진을 만들지 않는다. 기존 화살 수명/시체/살흔 및 표시 효과의 회귀 금지.

#### 실제 접촉 사건 및 상태
1. O06/O07/O08/O09/O10 및 실제 주박 전달체인 legacy charm의 **유효 terminal contact 1회**를 확정한 실제 HPX/game hit receipt에 연결. projectile identity/skill/owner/action·shot/tick, targetId 또는 실제 surface/prop ID, world contact point/normal, 필요 local anchor/pose, trapId(실제 존재 시), 표시 활성 상태를 작은 공통 discriminated attachment record(kind=arrow/charm 등)에 담는다. 동일 projectile/terminal contact 중복 방지. 유효한 O09의 무피해 접촉도 시각 부착은 허용. AOE로 피해·현형·저주가 번진 모든 대상에 실제 한 장의 부적을 복제하지 않는다. 직접 접촉한 대상 하나 또는 해당 지형에만 실제 한 장. 피해 불허로 그냥 통과하거나 미실행 취소/단순 air timeout/예상 궤적에서는 생성하지 않는다. existing phase/stopper/피해 대상·보호/관통 그대로. 기존 corpse 차폐는 HPX-M4의 분리 정책을 유지하며 부적의 J=0 때문에 임의 새 collision blocker가 생기지 않는다.
2. actor 부착: 실제 hit 지점/normal 및 모델/몸체 anchor를 기준으로 종이 표면이 신체/옷에 접하도록 붙인다. 넓은 허용 hit volume 때문에 실제 skin과 접촉점이 차이나면 기존 화살의 제한된 closest-skin/anchor 투영을 표시만에 사용, 판정 위치/넓이/HPX impulse는 변경하지 않는다. actor/bone local position+orientation을 가능한 범위에서 안정적으로 기록하여 실제 걸음, 회전, 피격, 공중 낙하, R2-05 death orientation/downed pose, corpse 재이동 및 카메라 culling/복귀에도 함께 움직임. 실제 모델 좌표계 및 정해진 anchor 계약 활용, 매 프레임 전체 mesh scan 금지. authoritative gameplay attachment는 renderer state와 무관, 렌더 보정은 시각만. 저장/재개에서 기존 actor-relative anchor를 복원하고 갑자기 다른 본/반대편 피부로 이동하지 않도록 검수.
3. terrain/prop 부착: 실제 hit.worldSurface.point 및 normal로 종이의 넓은 면을 지형에 평행하게 배치, 1~3mm 정도 normal offset(실제 모델/장면에 맞게)으로 z-fighting 방지. 평지/경사/절벽/벽/천장, 나무/바위/교량 상판·하판의 원래 surface를 사용. highest support를 찾아 스냅하거나 항상 수평으로 두지 않는다. 고정 지형은 world anchor, 실제 움직임/변형을 지원하는 물체는 기존 local transform 및 lifecycle 사용. 실제 정상 접촉이 없는 공중 소멸에서 가짜 부적 금지. 기존 독립 geometry/solid hull은 그대로, 종이 자체는 collision/mass/HPX target 없음.
4. OP01: 생성된 trap의 실제 worldAnchor는 occultImpact의 유효 contact geometry에서 전달하고 동일 부착 record의 trapId와 일치. 기존 x/y 및 저장 호환은 필요한 경계에서만 유지. O06/O07/O08의 기존 조건/지속/발동을 보호하고 실제 terrain anchor·3D 범위/차폐를 사용한다. 표면 normal offset은 렌더/actual query 구분, 벽/교량 아래/상층 오발동 금지. 활성 잔부만 기존 OP01 성장 색/은은한 문양 등으로 약하게 구별, 이미 현재 보이는 반응 VFX 활용. trigger/만료 시 기존 trap만 제거하고 종이는 비활성으로 남김. passive가 없거나 발동 자격이 아닌 부적은 처음부터 장식만. 부적 부착 자체가 추가 저주/피해/충격량/XP/턴 지연의 원인이 되면 실패.
5. **잔존 수명 초기 결정:** 일반 명중 부적 종이는 해당 전장 유지 동안 남긴다. 배우에 붙은 부적은 시체와 함께 유지; terrain 부착은 실제 표면 존재 동안. 저주/잔부가 종료되면 마법 활성 표시만 해제, 종이 자체를 즉시 지우지 않는다. 전장 종료/재도전/실제 body 또는 지형 제거 시 해당 record만 정리. 공중에 떠 있는 고아 종이 금지. 일반 save/reload에서는 actor 및 지형 부착과 trap 연동 상태/소모/만료를 복원(트랩 재발동 금지). 이전 저장의 실제 occultTraps가 존재하면 그 anchor의 부적 시각 복원 가능, 없는 과거 contact를 창작하지 않는다. 같은 종류의 표면 인스턴싱·가시성 culling·sleep corpse pose cache와 기존 부착 구조 재사용, 과도한 겹침/부착 샘플 비용 검수. 화살의 기존 cap/expiry 정책을 모든 부적에 그대로 적용하여 활성 잔부를 가려버리거나 바로 없애는 방식 금지.
6. 외형: 기존 작은 한지 주박 부적 모델/색/문양, 폭과 길이 및 얇은 두께 유지. 붙는 순간 자연스럽게 종이가 평면에 놓이고 비행 자세/트레일 종료. 불필요한 발광·큰 카드·게임 UI 표시 금지. 적당한 작은 시각 효과로 active OP01 및 실제 현재 curse 표시, 기본 비활성 종이는 자연스럽고 알아볼 수 있도록. 새로운 대형 asset이나 별도 절차적 cloth simulation 불필요.

#### M5 완료 검수
- 허공터 실제 조작으로 O06~O10 각 직접 명중/지형 빗나감, O09 zero-damage control, O08/O10 실제 AOE는 1장만, OP01 장착/미장착, 현재 eligible O06/O07/O08의 활성/trigger/expiry/비활성 잔존 및 실제 피해·저주 1회. 모든 주박 actual attack J=0(기존 피해 및 상태는 정상), 일반 혼행은 v1.3 새 양의 J.
- 실제 01/03의 경사·나무/벽/바위·교량 상/하판에 부적이 올바른 면으로 붙음. AI/실제 몸 이동·회전·사망·후속 폭발·시체, 카메라 이탈·복귀, 저장/재개·다음 턴/전장 정리. 중복 FX/추가 damage, OP01 활성 범위와 화면 부착 위치, 같은 XY 다른 Z에서 오발동 여부, 기존 화살/살흔의 회귀. 예측은 실제 충돌/피해 parity 유지하되 부착 record와 표시 부작용 없음.
- 24/48 actor 및 부적/화살/시체 혼재 대표 장면에서 bounded bind/인스턴싱/캐시, 30Hz 물리와 기존 p95 예산 유지. 반복 전체 FPS 검사는 불필요. HUD/UI 표시 변경 금지.
- **M1~M5 전부 완료** 및 v1.3 data/실제 damage·J 회귀, 기존 보고서에 변경표/정량·영상/미확인/legacy 정리 근거 기록. 최종 최신 master와 병합·정식 Pages actual verification까지 수행. 기존 병행 R2 및 CHAR/ENTRY 성과 보존.

## 15. 걷는 발 — 디딤, 매달림, 추락 복귀 (TERRAIN-PLAY, 2026-12-26)

접촉, 낙하, 충격량은 HPX가 정한다. 다리가 더하는 일만 `hpx-footing.mjs`가 맡고, 돌아올 수 있는 땅의 판단은 `hpx-refuge.mjs`가 맡는다. 장별 좌표나 보이지 않는 벽은 쓰지 않는다.

### 원인

| 증상 | 원천 |
| --- | --- |
| 계단과 낮은 단차에서 멈춤 | 엔진. 걷는 몸이 단차를 딛는 규칙이 없었다. |
| 모서리에서 계속 뛰는 모션, 도약 불가 | 엔진. 접지를 몸 중심의 수직선 하나로만 봐서, 캡슐이 모서리에 걸리면 땅을 찾지 못했다. 걷는 시간의 14~16%가 공중으로 처리됐다. |
| 구름 아래에 갇힘 | 엔진. 운해 아래 바닥이 실제 착지면이라 추락 기준에 닿지 않았고 돌아오는 길도 없었다. |
| 정자에 걸어 오르지 못함 | 자료. 그림에 있는 위쪽 디딤돌이 충돌체에 없어 59 cm 턱이 됐다. |

### 규칙

- **걸음 하나의 높이.** 몸 높이의 .24배, 영웅은 약 42 cm다. 그보다 낮은 단차는 걸어 오르내리고, 그보다 좁은 틈은 넘는다. 더 높은 턱은 벽이며 도약으로 오른다. 비스듬히 만난 계단은 좌우 디딤도 찾는다. 이동력은 수평 거리만큼만 든다.
- **직접 조작에만 적용한다.** 경로 이동, AI, 밀려난 몸은 스스로 계단을 밟지 않는다.
- **낮은 것은 넘어 딛는다.** (LANDSCAPE-2, 2026-12-28) 통나무나 뿌리처럼 디딜 면이 없는 것도 한 걸음 높이(영웅 .42 m) 아래이고 폭이 반 미터쯤이면 정면으로 걸어 넘는다. 너머 바닥이 16 cm 안에서 같은 높이이고 더 걸을 자리가 있을 때만이다. 비스듬히 만나면 옆으로 미끄러지고, 뒤가 끊긴 난간돌이나 돌테 안으로는 넘지 않는다.
- **접지를 지킨다.** 걷는 발은 비탈이 꺾이는 곳에서 뜨지 않는다. 발밑과 1 mm 간격을 둔다. 간격이 0이면 상판 모서리에 안쪽에서 걸린다.
- **매달린 몸.** 발밑 없이 .2초 멈추면 닿을 수 있는 가장 가까운 디딤으로 옮기고, 없으면 마지막 디딤으로 돌아간다. 두 고체 사이에 겹쳐 낀 몸도 움직이려 하면 같은 규칙으로 빠져나온다.
- **추락.** 떨어지는 것은 막지 않는다. 장의 기준점들에서 걸어 이어지는 땅이면 어디든 그대로 탐험한다. 8 m 넘게 떨어졌고 아래에 그런 땅이 없거나, 이어지지 않는 바닥에 멈췄을 때만 기존 허공 추락으로 처리한다. 최대 체력의 25%를 잃고 마지막 디딤에 선다. 떨어지며 부딪힌 충격 피해는 따로 받는다. 쓴 이동력은 돌려주지 않는다.
- **마지막 디딤.** 걸을 수 있는 기울기에서 쉰 자리만 기록한다. 바닥 자체를 디딤으로 기록한 옛 저장은 가장 가까운 이어진 땅으로 옮긴다.

### 자료와 검사

- 그려 놓은 디딤돌과 계단은 충돌체에도 있어야 한다. 디딤 사이의 높이는 42 cm 이하로 한다.
- `node topview/tools/check-footing.mjs [장 ...] [--runs= --walks= --seed= --box=x0,y0,x1,y1]`은 실제 엔진으로 무작위로 걷고 뛴 뒤 여덟 방향이 모두 막힌 자리와, 경로 계산은 곧다고 했지만 몸이 못 간 길을 찾는다. 새 지도와 건축물의 충돌체를 바꾼 뒤 그 장만 돌린다.
- 회귀 입력은 `topview/tests/footing.test.mjs`다.

<a id="hpx16"></a>

## 16. SKILL-R · 자유낙하와 공격이 몸에 전달되는 과정

[기예 정비 4차](../genesis/SKILL_R_PLAN.ko.md)의 선행 물리 구현이다. [HPX-RE 보고서](../genesis/HPX_RE_REPORT.ko.md)에 구판 9751e8d76 대조, 초안 실험과 채택 근거를 둔다. 본 절과 [물성표](WORLD_3D_HPX_PARAMETERS_V1.ko.md)의 현행값을 함께 사용한다. §12~15의 나머지 계약은 계승한다.

### 16.1 현재 구현과 유지할 경계

- [hpx-body](../../../topview/src/hpx-body.mjs)의 contactImpulse는 접근하는 두 몸의 법선 상대속도를 없앤다. e=0이며 영구 결합하지 않는다. 정지 지면의 접선 마찰, 보행 제동, 비행 제어와 분리한다. [hpx-world](../../../topview/src/hpx-world.mjs)의 연쇄 접촉·실제 착지·충격 원인 추적을 보존한다.
- [hpx-attacks](../../../topview/src/hpx-attacks.mjs)가 탄의 잔여 질량과 양쪽의 충돌 직전 속도, 법선·출사 방향에서 기본 전달량을 정한다. [world3d-combat](../../../topview/src/world3d-combat.mjs)의 resolvedHit → applyAttackImpulse → worldBodies.impulse에서 장비 및 형·기·혼 결합을 한 번 적용한 뒤 Δv = J/M으로 바꾼다. 고정면은 역질량 0이다.
- 공격 직접 피해, 외력이 만든 운동, 이후 실제 충돌에서 소실된 에너지를 따로 기록한다. 위치 순간 이동, 피격 종류별 고정 밀림, 지상 전용 충격 배율, 경지별 가상 낙하 높이를 사용하지 않는다. 일반 비행체 질량 ×1.30과 화살 공통 ×0.5 등 기존 조정의 영향은 대조군에 남긴다.

### 16.2 자유낙하 · HPX-RE

구판 impactDamage는 ε = ½(Jn/M)², D = round(maxHP × clamp((ε−39.24)/156.96, 0, 1) × scale)이다. 평지 정지 출발·완전 정지·배율 1에서 4/8/12/16/20m는 0/25/50/75/100%다. 같은 낙차에서 질량은 상쇄된다. 무거운 적은 같은 충격으로 적게 뜨는 문제도 별도로 존재한다.

**현행** 4m 상당의 질량당 안전 문턱을 유지하고, 문턱 위에서 실제로 소실된 법선 운동에너지(J)를 절대 HP로 환산한다. 같은 속도에서 큰 질량의 충격이 커지며, 많은 체력의 이점도 남는다. 높은 레벨에 대한 일괄 배율과 20m 즉사 강제는 넣지 않는다.

```text
정지면   E = ½ M max(0, vn전² − vn후²)   (접근하는 새 접촉만)
두 몸    E합 = ½ μ max(0, un전² − un후²), μ = m₁m₂/(m₁+m₂)
배분     E₁ = E합 × m₂/(m₁+m₂), E₂ = E합 − E₁
일반     Q = max(0, Eᵢ − 39.24 × mᵢ)
돌격     Q = max(0, Eᵢ − (39.24 + 20) × mᵢ), 별도 완충 ×0.5
피해     D = round(0.015 HP/J × Q / √(1 + Q / 12000 J) × 기존 damageScale × 해당 완충)
```

vn은 면 기준 법선속도, un은 두 몸의 상대 법선속도다. 배분은 질량중심계 법선 운동에너지 비중이다. 고정 지형은 별도 정지면 식을 쓴다. 돌격 완충은 기존 허용 착지 경로에서만 한 번 쓴다. 순간 접선 마찰 손실은 우선 제외한다. 미끄러짐·서 있기·보행 제동·위치 보정은 피해가 없다. 같은 접촉의 반복 해법에서 매 반복마다 문턱과 반올림을 적용하지 않는다. 새 충돌 사건별로 정산하며 다중 접촉에서는 외력 일을 제외한 전체 손실을 넘기지 않는지 확인한다.

아래는 2026-12-31의 최초 비교안(0.01 HP/J 선형)이다. 실제 채택한 식과 715개 배치의 비교는 [보고서](../genesis/HPX_RE_REPORT.ko.md)를 참조한다.

| 정지면 낙차 | 구판 HP 비율 | 50 kg | 155 kg | 2,200 kg |
| --- | ---: | ---: | ---: | ---: |
| 4 m | 0% | 0 | 0 | 0 |
| 8 m | 25% | 20 | 61 | 863 |
| 12 m | 50% | 39 | 122 | 1,727 |
| 20 m | 100% | 78 | 243 | 3,453 |

위는 g=9.81, 배율 1, 체력 차감 전의 계산값이다. 무거운 보스의 과벌과 가벼운 후반 적의 무력화를 반드시 실제 HP와 비교한다. 초과 손실이 큰 경우만 완만하게 만드는 이전 제곱근식은 [비교 기록](https://github.com/sys8994/honro/blob/994be4ca8870622d61e3a6e4aaed392c0576bfda/game/docs/genesis/SKILL_R_PLAN.ko.md)에 보관한다. 고정 3 kJ 문턱은 2,200 kg에서 약 14 cm에도 다쳐 채택하지 않는다.

- 역천령은 일정 목표 높이를 향해 실제 힘을 주고 천장에 막히면 거기서 멈춘다. 고정 충격량이면 h가 질량 제곱에 반비례하고, 고정 에너지면 무거운 적이 안전 문턱을 거의 넘지 못한다. 목표 높이는 바닥부터 실제 달성한 높이로 확인한다. 구속 해제 시 속도를 지우지 않는다. 해제 순간 피해 선지급은 없다.
- 경신부가 만료되어 유효 질량이 바뀌면 위치·속도는 연속으로 두고 그 변경 자체에 충돌 피해를 만들지 않는다. 착지 순간의 질량을 사용한다. 같은 높이에서는 가벼운 적이 덜 다쳐도 같은 J로 더 높이 뜰 수 있다.
- 탐험 중 단차, 점프, 돌격, 지형 추락, 전투 중 밀침과 강제 낙하가 같은 접촉 판정을 공유한다. 바닥이 없는 심연은 기존 FLOW 복귀 규칙을 쓴다. 벽·몸체도 같은 식을 쓴다. 충돌 기록의 energy는 J/kg, joules는 배분된 J다. 역천령·경신부의 콘텐츠는 후속이다.

### 16.3 물질형 투사체와 격퇴시

모든 물질형 직격은 projectileImpulse를 거친다. 접촉 법선 n을 탄에서 표적으로 향하게 잡고 접근속도 u = max(0, (v탄−v몸)·n)로 정한다. 멈추는 탄의 기준 전달량은 Jn = u/(1/m탄 + 1/M)이다. 실제 접촉 법선과 접선 미끄러짐을 구별한다. 비스듬한 화살이 몸 중앙으로 자동 회전하지 않도록 입사 방향과 표면 방향을 함께 확인한다. 기존 유효 질량에 이미 흡수한 전달률을 또 곱하지 않는다. 경지 성장과 장비·형기혼의 변환 전후를 분리 기록한다. 형기혼 변환 뒤의 마법적 증폭까지 닫힌 두 물체의 운동량 보존으로 해석하지 않는다.

- 관통·도탄은 남은 탄 운동량과 방향 변화를 포함한 전후 차이를 한 번만 넘긴다. 분열은 자탄 전체에 예산을 배분한다. 아군·적·파생탄에 같은 규칙을 쓴다. 폭발·검기·견인·주술·물체 돌격은 각각 실제 힘의 원천을 유지한다. 빗맞은 후속 폭발과 직격의 중복 전달 금지.
- 구판 A05는 13.572 × v × [1 + 0.06(r−1)]이다. 이전 HPX 함수 독립 실험은 1경지 수평 20m/s, 생존·기본 크기·장비 없음, 까마귀 39kg 공중과 멧돼지 155kg 평지 path에서 최대 변위 0.801/0.192m였다. 단순 +25%는 1.205/0.300m, 유효 질량 20kg 정면 비탄성은 0.765/0.327m, 22kg은 0.853/0.386m였다. 22kg을 정답으로 쓰지 않는다. 이 값은 최신 스테이지 실측이 아니다.
- 구현의 표면 법선은 위 정의와 반대인 표적 바깥 방향이다. 분리 중에는 J=0이다. 정지탄의 접선 소거 속도는 접근속도 이하로 제한한다. 도탄은 상대 출사 속도에 잔여 비율을 곱해 입사 상대속도에서 뺀다. 관통 직진은 잔량의 15%를 전달하고 통과한 뒤 질량 85%를 유지한다.
- 탄의 질량 m에 경지와 분할을 먼저 반영한다. 환산질량 m/(1+m/M)에 의한 응답에 전달률을 한 번 곱한다. A05는 m=150[1+.06(r−1)] kg, 전달률 .40이다. 일반 화살은 .50, 몬스터 고유 물질탄은 1이다. A05의 경지별 실제 변위·대열·벽·비행과 사망 결과는 보고서에서 확인한다.

#### 사망 후 자유 운동

직격의 Δv와 질량은 생전과 같다. 자세 제어를 잃고 지지를 받지 않는 사망체에만 정지 공기 기준의 수동 항력 F = −20 A |v| v 를 적용한다. A ≈ π r R은 누운 몸의 캡슐을 여러 방향에서 본 평균 투영면적이다. r은 형상의 최대 반지름, R은 HPX가 접촉 후보 판정에 이미 구한 원점부터 끝까지의 수평 반경이다. 실제 회전이나 개별 깃을 적분하지 않는다.

[planBody](../../../topview/src/hpx-body.mjs)는 해당 자유 구간의 시작 속도를 1 + 20 A |v| Δt / m 으로 나눈 뒤 중력 증분을 더해 끝 속도를 구한다. 기존 연속 접촉 해법이 구간을 나누면 충돌 뒤의 속도로 다시 계산한다. 접지 중에는 기존 지지면 마찰을 쓴다. 공격자 충격 기록, 생존체, 기예의 바람장과 사망 자세·부착 시계는 유지한다. [전후 실측](../genesis/HPX_RE_REPORT.ko.md#hpx-close)

### 16.4 힘으로 만드는 곡사

[탄도 적분](../../../topview/src/inverse-ballistics.mjs)과 worldForces·advanceProjectile의 기존 시간을 공유한다. 추혼시와 칠성추혼 자탄은 가시 표적에 대한 유한 횡조향을 쓴다. 아래 접익·회전·상대풍 항력과 windDose 적분은 skill.air로 실행할 수 있다. 새 기예 등록과 보너스 지급은 후속이다. v는 지면 기준 속도, w는 해당 위치의 풍속, u=v−w다. 공통 중력·항력·환경 효과에 추가 힘을 합쳐 같은 발사 상태로 미리보기와 본탄을 적분한다. 기존 풍력 항과 새 항력에서 같은 바람을 두 번 더하지 않는다. 운동량 전달용 유효 질량과 비행용 탄도 계수는 분리한다.

| 기예 | 힘의 원천과 첫 구현 |
| --- | --- |
| 접익시 | 상승 중 u에 수직인 위쪽 성분에 제한된 양력을 준다. 최초 상승→하강에서 한 번만 접어 양력을 없애고 수평 상대풍 항력을 높인다. 수평 속도를 지우지 않는다. 처음부터 하향 발사면 접힌 채 시작한다. |
| 휘돌이시 | 수직축 회전촉의 마그누스형 횡력 F = C(ω × u). 화살 길이축으로 도는 일반 깃과 구별한다. 회전이 약해지면 힘도 줄어든다. 무풍에서 이 항만으로 속력이 커지지 않게 회전 적분 또는 중점법으로 검증한다. |
| 바람시 | 넓은 깃의 상대풍 항력을 높인다. 같은 상태에서 무풍과의 가속도 차 중 속도에 수직인 성분의 크기를 시간 적분해 B(m/s)를 얻는다. 보너스 = 경지별 최대치 × min(1, B/8). 무풍·중력·유도력은 가산하지 않는다. |
| 추혼시·칠성추혼 | 보이는 적을 향한 방향에서 속도와 평행한 성분을 빼고 옆으로만 유한한 조향력을 준다. 분열 뒤 각 탄은 각자의 첫 장애물에서 끝난다. |

무풍의 접익시·휘돌이시도 작동해야 한다. 모든 투사체의 조작은 손을 떠날 때 끝난다. 경로를 임의의 곡선으로 그려 결과에 맞추지 않는다. 예측 이후 움직인 적과 미확정 분열은 예측 가능한 구간만 보장한다.

### 16.5 선풍호 · 힘과 충격량

공통 실행 예시는 worldBodies.addWind다. 아래 §16.5의 콘텐츠 중 체류 피해·경신부 추가 피해·시각 효과는 후속이다. 구현은 30Hz 몸체 준비 중 노출된 가동 배우에 힘을 합성한다. 높이와 폭의 곱을 기준면적 .4928m²로 나누고 형기혼 결합과 경계 감쇠를 적용한다. 정적 구조물은 차폐에 참여한다. 각 스텝의 선형 상대풍은 아래 1차 근사 Δt 대신 M(1−exp(−Σk Δt/M))/Σk를 곱해 적분한다. 시전·대상별 body.transfers에 실제 각 충격량의 크기와 적용 시간을 누적한다.

기본 규격은 3.5초, 반경 R=4m, 높이 H=6m, 기준 풍속 U=18→30m/s다. 30Hz에서 총 105스텝이다. 시전자 입력과 추가 확인은 없다. 축은 중력 반대 방향이다. r은 축에서 거리, ρ=r/R, z는 밑동 기준 높이다. eᵣ은 바깥쪽 법선, eθ는 수평 접선, e_z는 위쪽이다. 회전은 접선, 흡인은 음의 법선 성분이다.

```text
q = max(0, 1−ρ²) × max(0, 1−(z/H)²) × 시간 포락선
w = U q [ 0.5ρ eθ − 1.1ρ eᵣ + 0.9 e_z ]
F = k (w − v몸),   k = k₀ × (노출 투영면적 / 기준면적)
ΔJ = F Δt,   Δv = ΔJ / M
```

반경·높이 밖과 완전 차폐, 종료 뒤에는 힘이 없다. 외곽과 소멸 시 인공 제동을 막기 위해 k에도 경계에서 0으로 내려가는 짧은 페이드를 둔다. 축에서는 수평 두 항을 0으로 둔다. k는 kg/s 단위의 선형 결합계수다. 정지한 몸에서 F=kw, 바람과 함께 움직이면 줄어든다. 질량에 정비례시켜 크기 차이를 없애지 않는다. 기존 HPX 형상의 폭과 높이로 투영면적을 근사하고 삼각형 전수 계산은 피한다. 거대한 적도 한 번의 수평 밀림에 그치지 않도록 중심부의 k·w_z와 Mg를 비교한다.

155kg 정지 표본, 완전 노출·중심·시간 포락선 1이면 U=18에서 떠오르기 위한 k는 약 93.86kg/s 초과다. 이 표본의 k를 110kg/s로 시작한다. 다른 크기는 면적비로 환산한다. 기류가 너무 강한 작은 몸은 상대속도 감쇠를 안정적으로 적분한다. 회전만 하고 빠져나가면 내향 성분과 회전 속도부터 조정한다. 나선 경로나 중앙 좌표를 강제하지 않는다.

- 적과 움직일 수 있는 물체의 외력은 공통 HPX에 넣고 지면 반력·마찰·천장·이탈을 보존한다. 아군 외력은 기존 공격 허용 규칙을 따른다. 체류 피해는 적의 실제 노출 시간에 비례하며 연출 프레임과 분리한다. 종료 후 남은 속도는 보존한다.
- 경신부는 공격 원인으로 실제 전달된 각 ΔJ의 크기를 누적하고, 같은 시전·대상별 누적 피해에서 지급분을 뺀다. 회전에 의한 벡터 상쇄와 매 틱 정수 반올림을 피한다. 지지·착지·자기 보행·재귀 피해는 제외한다. 추가 피해가 새 충격을 만들지 않는다.
- 효과 기간은 물리 시간이다. 일반 턴 종료나 카메라 변경으로 장을 삭제하지 않는다. 피해 정산과 다른 개체의 반응은 병행한다. 별도 연출 대기 3.5초를 더하지 않는다. 장이 없을 때 추가 전역 순회가 없어야 한다. 반복 저장과 복원에서 수명·피해 잔량이 같아야 한다.
- 흙먼지·낙엽과 끊어진 바람결이 같은 장을 읽는다. 낮은 시점에서도 축과 안쪽으로 끌리는 발, 위로 풀리는 꼬리가 보이게 한다. 좁은 동굴에서 이펙트가 천장을 넘지 않게 한다. 카메라·그래픽 등급과 무관하게 충격·피해·착지 결과는 같다.

**선풍호 사전 수치 점검**. 게임 실행과 분리한 30Hz 점질량 계산에서 초기 반경 2m, 높이 0, 정지한 155kg, k=110kg/s를 사용했다. 처음의 회전 2·내향 1.3은 U=18에서 3.5초 뒤 반경 13.88m, 최고 높이 0m로 이탈했다. 표기한 0.5·1.1로 바꾸면 U=18/30에서 종료 반경은 1.29/1.12m, 최고 높이는 1.57/5.51m였다. 같은 크기 비율로 면적을 질량의 ⅔승에 비례시킨 500kg 표본도 U=30에서 최고 2.91m였다. 낮은 경지에선 떠오르지 않았다. 가벼운 39kg 표본은 U=30에서 상단을 벗어나므로 과한 이탈을 실기에서 확인한다.

재현은 속도 갱신 뒤 위치를 갱신하는 반암시적 오일러, 처음·끝 6스텝에 q 선형 증감, k는 외곽 0.4m·상단 0.6m·마지막 6스텝 선형 감쇠 중 최솟값을 쓴다. 바닥은 z=0에서 하향 속도만 막고 마찰·비행 복귀·지형·충돌·형기혼은 제외했다. 정지면에서 실제 힘이 정지 마찰을 넘는지, 공중 제어 및 저천장의 영향은 게임 안에서 추가 검증한다.

<a id="hpxperf"></a>

### 16.6 공통 성능 기준 · 2026-12-31

- 기존 몸체의 30Hz 고정 물리 스텝과 투사체의 공통 탄도·연속 접촉 경로를 유지한다. 렌더 FPS에 따라 물리 시간을 바꾸지 않는다. 별도 저주기 스케줄러를 추가하지 않는다. 휘돌이시의 횡력, 선풍호의 지속 외력, 고속 탄의 막 교차와 착지 시점이 같아야 한다. 선풍호는 3.5초면 105스텝이다.
- 조준 미리보기와 실탄은 같은 계산을 쓴다. 발사 상태·환경·표적·차폐가 같으면 중복 예측을 피하고, 달라질 때는 즉시 갱신한다. 움직이는 상대와 변화하는 바람에 과거 예측을 쓰지 않는다. 기존 공간 질의와 몸체 형상을 우선한다. 활성 장 주변 후보만 처리하고 제거 후 추가 전역 순회를 남기지 않는다.
- 물리와 화면 표현을 분리한다. 먼지·검흔을 각각 HPX 몸체로 만들지 않는다. 투영면적은 형상 변경 때 갱신한다. 파티클·셰이더·인스턴싱 등은 자유롭게 선택하되 동작 중 불필요한 할당, GC, 첫 사용 컴파일, 큰 투명 면의 중첩과 잔류 자원을 확인한다.
- 같은 기기·해상도·품질·카메라·입력·시드에서 기존판과 변경판을 비교한다. 비활성·조준 유지와 연속 변경·단독 발동·밀집 충돌·연속 발동 후 해제를 구별한다. 첫 사용과 반복 사용을 나눠 물리·예측 CPU 시간, 프레임 시간 중앙값·p95와 큰 지연, 가능하면 GPU 시간과 메모리를 확인한다. 시뮬레이션 표본과 실기 렌더 측정을 구분한다.
- 30/60 FPS 등 다른 표시 조건에서도 같은 물리 시간의 충격 누적, 착점, 첫 차단, 피해와 턴 종료를 비교한다. 실제 회귀가 확인되면 비용을 분리해 원인부터 수정하고 재측정한다. 상한 FPS 때문에 가려진 비용이나 성능 부담을 다른 장면으로 옮긴 경우를 개선으로 판정하지 않는다.
