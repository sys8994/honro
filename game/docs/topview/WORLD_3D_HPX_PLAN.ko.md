# HONRO Physics (HPX) — 통합 3D 운동·접촉·충격량·전투 물리 실행 정본

> **2026-12-05 최신 사용자 보완 — HPX-M v1.3:** M1~M4 전체를 계승하고 **§14.6 형기혼·혼행 밸런싱, §14.7 부적 부착(M5)**까지 같은 위임에서 구현한다. [Parameter v1.3 §11](WORLD_3D_HPX_PARAMETERS_V1.ko.md)이 방어 반응 D/소단 혼행 J0/주박 J=0의 최신 정본. 기존 형기혼 내적 및 피해 공식은 그대로 두고 적군의 D만 차등화한다. 이전 §14 M4 및 Parameter §10의 '기존 방어 수치 유지', 이전 소단 J0/부적 유효 impulse의 상충 부분을 폐기한다. 소단 혼행 J 하향 및 strong 기준 혼형 약 2m/형형 약 .2~.3m는 §11의 정량 근거로 검수한다. HUD 변경 금지.

> **2026-12-05 최신 사용자 위임 — HPX-M:** HPX 중심으로 3D 게임의 물리·모션·형상·공격 충격량을 일반화하고 중복/미사용 구판 규칙을 제거한다. **§14 M1~M4 및 [Parameter v1 §10](WORLD_3D_HPX_PARAMETERS_V1.ko.md)**가 실행 정본이다. 기존 [CHAR-HPX 결과](WORLD_3D_CHARACTER_HPX_REPORT.ko.md)를 계승하며 새 모션 엔진을 중복 개발하지 않는다. 현재의 관용적인 실제 피격 영역은 축소 금지, 휘겸 발/하체 명중 누락은 실제 지형/판정 경로를 검수하여 교정한다. 형·기·혼의 기존 공격/방어 반응 내적을 모든 실제 공격성 충격량에 공통 적용하고 혼령 계열 일괄 J=0 예외를 제거한다. 기존 피해 벡터/공식은 보존. R2-01~05는 아직 원격 구현 미확인 상태이므로 별도 진행 중 작업과 최신 병합을 보호한다. HUD 변경 금지.

> **2026-12-05 최신 사용자 위임 — HPX-R2:** HPX-R1~R9의 정식 구현·배포(`cb22b92be`, 완료 기록 `1a8867276`)를 계승한다. 실제 플레이에서 재발한 지표 관통/심연 추락은 P0 Critical로 재개방한다. **아래 §13의 R2-01~05 전체** 및 [CTE-Q §8](WORLD_3D_CTE_Q_PLAN.ko.md), [Parameter v1 §9](WORLD_3D_HPX_PARAMETERS_V1.ko.md)를 실행한다. 설오 화살 충격량은 현행의 **1/2**(1/3 제안 폐기), 일반 점프 높이는 ×1.20, 이동 Space 점프/조준 Space 사격, 사망 방향 다양화. **HUD의 표시·구성·레이아웃·스타일 변경 금지.** 이전 Ctrl 점프, 평사 1m 기준, 시체 방향 및 상충하는 구판 규칙은 §13/물성 §9 우선. 병행 CHAR-HPX/ENTRY/PERF-VEG의 최신 성과 보존, 범위 내 검수 후 master/정식 Pages까지 반영한다.

> **2026-12-05 후속 사용자 위임 / 필수 보완:** 첫 구현 브랜치 `codex/cte-q-hpx`의 독립 검토 결과를 반영한 **§12 HPX-R1~R9 전체**가 현재 실행·병합 계약이다. §12가 이전의 시체 회수/fade, settle/충돌 정책 및 상충하는 구판 규칙보다 우선한다. [CTE-Q §7](WORLD_3D_CTE_Q_PLAN.ko.md#7-cte-q-후속-보완) 및 [Parameter v1 §8](WORLD_3D_HPX_PARAMETERS_V1.ko.md#8-hpx-r-추가-물성-및-안정화-정책)도 함께 적용. 현재 구현 브랜치를 계승하고 최신 master의 병행 작업을 보존한다. master/Pages 반영은 이번 보완 완료 후 필수이며 검수 전 병합 금지.

2026-12-05 KST · 최초 설계 및 후속 보완 실행 정본. [CTE-Q 선행 정본](WORLD_3D_CTE_Q_PLAN.ko.md) · [물성/기예 Parameter v1 정본](WORLD_3D_HPX_PARAMETERS_V1.ko.md).
기존 CMP/UCP 제안은 HPX에 흡수한다. HPX-1/2/3은 동일 위임의 실행 단계이며 별도 승인 없이는 전체 구현·master/Pages 정식 검수를 완료하는 범위다. 단일 공통 커널과 데이터 정본을 만들되 범용 물리 엔진/신규 프레임워크 개발은 금지한다.

## 1. 사용자 확정 사항

- 모든 실제 배우(아군/적군/중립/NPC/소환귀/시체)는 유한 양의 질량 또는 명시적 고정 몸체를 갖는다. 질량·재질 마찰·배우/장비 접지력·기예 충격량으로 이동/미끄러짐/넉백 차이를 자연스럽게 만든다. 생존/HP/행동권과 물리적 존재를 구분. 혼령 공격 자체는 운동량을 전달하지 않는 효과 객체, 질량 0인 동적 물체가 아니다.
- 경사각을 물리 법칙으로 하드코딩하여 상/하향 이동을 차단하지 않는다. 접촉의 마찰·추진·중력으로 결정. 지지면 상실 시 자유낙하, Ctrl 점프, 평지 약 1m 높이/1m 턱 통과 지향. 낮은 각도에서도 낮은 마찰이면 미끄러진다.
- 일반 접촉 restitution e=0(법선 상대속도 비탄성, 영구 결합 아님). **접촉면에 들어가는 성분만 제거**하고 접촉면에서 벗어나는 속도는 보존. 모든 공격은 실제 XYZ 방향. 폭발에 의해 뜨는 것은 자연스러운 결과. 연폭호의 충격량 field 원점은 실제 폭발 원점보다 낮게 offset; 별도 upward push나 forced airborne를 만들지 않는다.
- 공격 스킬의 기존 피해/형·기·혼/치명/관통/차폐/유도/비행 경로 등 보존. 설오 물리 화살은 실제 명중 속도 비례 impulse, 관통하면 일부 유효 충격량만 전달하고 잔여 예산 감소, 종결 명중은 잔여 전부 전달. **관통 후 속력/탄도/예상 궤적을 바꾸지 않는다.** 호리병은 직접 충돌 J=0, 실제 기폭만 방사형 J. 담허 지팡이 대부분 J=0(기파/원호파 소량). 휘겸 검술 방사형, 검기 방향성, 도약/돌격 적당히 강함, 연참 J=0. 소단 혼행/부적술 J=0. 의도된 당김/유인 등은 공통 힘/운동 목표로 표현.
- 공중 배우는 지상 마찰 없음. 비행 제어력(중력 보상, spring-damper)으로 목표 위치 복귀, 사망 순간 모든 능동 제어 해제. 치명타의 J는 사망하더라도 적용되며 XYZ 운동을 지속. 박힌 화살은 기존 부착 애니메이션과 함께 실제 몸체를 따라간다.
- 모든 스킬/몬스터/배우의 합리적인 v1 파라미터를 이번 구현에 포함. 기준 사례부터 역산하고 등록부 누락 없이 정책과 값을 검증한다. SP/통달/장비 변경이 공통 물성으로 연결되도록 하되 신상품/전체 성장체계 재기획은 불필요.
- 행동·투사체/실제 공격 사건 및 유의미한 모션이 끝난 뒤 약 1초 관찰하고 턴 종료. 미세한 미끄러짐/진동으로 턴이 지연되거나 영원히 멈추지 않게 한다. 실제 낙하/착지·피해는 생략 금지.

## 2. 현재 코드 감사 및 통합 대상

2026-12-04~05 master에서 확인한 실제 경로. 구현 착수 시 최신 HEAD와 모든 호출처를 다시 조사한다.
- topview/src/world3d-combat.mjs: createWorldCombat, integrateWorld(해석적 중력+항력), actorWorld/cachedActorShape, projectileCollision(충돌 t와 XYZ velocity 반환), bodyFlightCollision/commitFlight/landRush, blast/impact. 현재 actorWorld는 일반 지상 지지면 및 body projectile에 종속. 기존 hitbox/투사체 정책과 실제/예측 parity 보존.
- topview/src/world3d-collision.mjs: 정적 triangle bucket/sweep/support/solidAt. sweep의 결과에 material·connected surface·실제 contact feature 필요, landable의 normal.z>.35를 물리 접촉 필터로 사용하지 않는다. 위치/normal/접촉을 공통화하되 카메라/탄도 raycast 의미 보존.
- topview/src/cte/movement.mjs: MAX_WALK_SLOPE=35°, standIssue의 cliff/void/steep 차단, walk/route의 support 추적. actual movement에서 각도/절벽 이탈 차단 제거. 저작 배치 안정성/안전 경로/금지 영역과 몸체 충돌 정책 구분.
- topview/src/engine.mjs: walkVector의 즉시 XY 이동, jump()/canDrop() false, integrateBody의 exp(-9dt) 감쇠 및 space.move, tick/grounded/finishAction. 실제 body state에 통합.
- shared/engine/src/engine.ts: impulse(1258 부근)는 XY delta-v 하드코딩·±480 clamp·fixed/사망 제외·flying 분기. blast(1347 부근)는 damage>15일 때 ±95/-45 일반 밀침. stepUnits(2339 부근)는 dead/airborne/fixed를 건너뛰며 body projectile에만 airborne 허용. contactDamage/landUnit/settleBusy/finishAction/actionReviewSeconds/tick(review 조기 return)도 변경 대상. shared/engine/src/physics.ts의 old collisionDamage/fallDamage는 2D legacy 단위/별도 공식.
- shared/engine/src/skillMechanics.ts: A05 고정 440 XY impulse + shove.life/remaining/18% secondary 피해/70% 전달 전용 루프, A07 고정 밀침. warriorMechanics.ts: S15 반복 고정 300 impulse. enemyAI.ts: knockbackFlyingEnemy는 XY 위치를 즉시 옮기고 속도 0. enemyEffects.ts의 HWD02 enemyPush, 기타 monsterPatterns/occultMechanics/equipmentCombat/gearImpulse/gearStepMove/gearLandingRetreat/flightClear, summon/quest scripts에도 직접 좌표/속도 변경 존재. 모든 실제 호출처를 audit. 의도적 teleport(축지 등)/소환/포획/컷씬/저작 placement는 물리 이동과 구분된 명시적 lifecycle API.
- topview/src/world3d-actors.mjs: 사망 공중 낙하의 별도 lerp 및 body projectile.vz 기반 모션. HPX body pose를 유일한 위치 원천으로 전환. 기존 화살 박힘/모델/포즈/카메라/SFX 계약 보호.
- shared/engine/src/spatialPolicy.ts 및 실제 SKILLS 등록: stopper/reaction/terminal/drag/gravity, child modes. 비행 정책과 HPX attack impulse profile을 한 연결 정본으로 관리. 기예 설명도 바뀐 A05, HWD02, 단련/장비 등 실제 동작과 일치하도록 업데이트.
- shared/engine/src/contribution.ts/environmentalLoss: 환경 피해는 현재 공격자 빈 문자열로 기록. J 사건 provenance와 후속 물리 피해·XP/퀘스트 kill attribution 통합.

## 3. 모델 및 단위

월드 XY 수평, Z 위, m/s/kg/N/N·s/J. g=(0,0,-9.81)m/s², 기존 world gravity/drag/wind 정책 보존; 자유 운동은 기존 integrateWorld의 정확한 상수 힘+linear drag 해를 재사용. Three XZY 변환 및 legacy scale은 경계에서만. 물리 body는 회전/토크 없는 capsule(또는 기존 복합 hitbox와 분리된 최소 locomotion envelope), 위치 r·속도 v·mass·contact·motion target·provenance·sleep·revision. Actor pose origin=발점, COM offset은 실제 body 크기에서 유도; 렌더/피격/카메라/AI/저장 모두 동일 world state. legacy u.x/y는 필요 시 동기화하되 역으로 HPX Z를 덮지 않는다. 실제 hitbox envelope와 지형 이동 hull은 용도 분리, 양쪽 연속 충돌 및 천장/head clearance 확보.

공통 API 개념: body 등록/제거/명시 teleport, applyForce(id,F), applyImpulse(id,J,source), setMotionTarget(id,target), step(dt), readPose, contact/impact event. 스킬이 position/velocity를 직접 조작 금지. 데이터/API 실제 이름은 기존 모듈에 맞춰 최소화. 정적 지형/고정 구조물 invMass=0, 동적 양의 mass. 캐릭터와 투사체의 차이는 collision mask, 힘/제어 입력 및 contact response 정책이지 서로 다른 운동 법칙이 아니다. 투사체 해석적 비행/반사/유도는 유지하고 접촉에서 공통 impulse 이벤트 연결. 게임적 유효 충격량은 실제 질량의 운동량 보존 주장 아님.

## 4. 접촉, 마찰, 보행, 점프

1. 접촉은 unilateral: Jn≥0. 외력/중력 반영 후 v*=v+J/m, static surface에서는 v'=v*−min(0,v*·n)n. 접촉에서 벗어나는 성분 유지. 지속 접촉 N/m≈max(0,−g·n) (평면 정지 기준), 실제 여러 contact의 정상 충격량 기반 마찰 예산. convex crest에서 N<0이면 붙잡지 않고 이탈, 지면 snap은 아주 작은 수치 오차 보정만.
2. 접선 성분 g∥=g−(g·n)n. 정지마찰 한계 |Jt|≤μs Jn, 운동마찰 방향은 접선 상대 운동 반대, 크기 μk Jn 이하(이번 step에 정지할 만큼이면 더 적용하지 않음). 평면 정지 한계 θ=atan(μs). 재질·actor·장비 곱의 μeff. static 가능 시 정지, 아니면 자연 미끄러짐. ground contact의 gravity/motor/마찰을 각각 중복 적용하지 않는다.
3. Motor: 입력/AI를 접선 목표 속도로 투영; 중력 이후 요구 접선 impulse를 locomotion 최대 추진력(또는 최대 능동 가속도) 및 마찰 cone 안에서 해결. 비슬립의 추진/브레이크는 하나의 static friction budget 사용. slip에는 kinetic friction을 적용; 접지력 이상으로 속도 강제 설정 금지, friction을 두 번 빼거나 모터로 free acceleration 금지. 평지 목표 속도·조작감은 기존 m/s 환산을 우선 보존. 마찰 한계를 넘으면 오르지 못하고 기존 관성만 남음.
4. 피격 직후 능동 이동은 짧게 중단(파라미터 v1의 recoil recovery). 수동 마찰과 몸체 접촉이 감속 담당. 회복 이후 자세 유지/브레이크는 같은 contact budget 안에서 적용. 정지 마찰 가능하면 실제 정지. 위험 경사면에서 원하는 위치로 강제 복귀/벽 생성/속도 0 강제 금지. ground target position spring은 불필요; 지면에서 작은 속도/제어 입력으로 브레이크. 피격 전 AI 목표를 순간 복원하지 않음. 이동력 0도 자세 유지/수동 운동 가능.
5. Jump: Ctrl 단독(키 repeat 금지), 접촉된 정상 보행 body의 world-up 초기 속도 최소 sqrt(2gH), 기존 수평 관성 유지, air-control은 초기 제한된 사용자 입력/이미 구매한 이동 거리(기본 점프 중 가속 최소화). 중력·CCD·천장·낙차 동일. 이중점프 금지. 1m 턱을 통과할 H=1.15m 기본(자유 apex 약 1.15m, 이동속도/거리·충돌 여유 시험). 실제 jump distance와 높이는 구분. Ctrl+좌드래그 기존 orbit 보존(단독 Ctrl release로 jump 예약, orbit/조합/모달/blur 시 취소; UX 대안 검증). 이동/조준 모드, HUD 터치 점프 버튼·입력 해제·키 도움말 갱신. 본 전투에서만, 주막/컷씬/대화/휴식 중 금지.
6. 하향 cliff/bridge edge/void 지지 상실 시 자유 운동. 상향 장애물은 실제 geometry 접촉. 물/맵 밖의 처리: 기존 playable boundary 유지(가상 actor-only contact), 깊은 물/바닥 없는 void는 명시적 환경 실패/구조/사망 정책으로 종료, hidden wall로 일반 절벽을 차단 금지. 수영/유체는 이번 범위 밖. shallow water·bridge·floor/ceiling은 실제 접촉. actor support와 물리 충돌, spawn validator의 landable을 구분.
7. 턴 이동력: 자발적 motor의 이동만 기존 canonical stride/movement budget으로 소비. 점프 기동 비용 및 허용 수평 이동 예산 명시(§v1), free fall·knockback·gravity slip은 무료; 관성 강제 정지 금지. 이동력 0에서 motor 목표 0/브레이크, 계속 중력 적용. 기존 휘겸 기예의 유료 이동/착지·후속 공격, 장비 환급의 의미 보존.

## 5. 충돌과 물리 피해

- 충돌 탐색: 기존 4m spatial buckets 및 swept sphere/actor capsule/shape 재사용. 실제 몸체 lower/upper/중간 sweep 또는 정확한 capsule sweep의 적합성 검증, 천장/좁은 기둥/빠른 낙하 누락 금지. actor-pair는 움직이는 actor의 국소 broadphase(초기 24/48인에서 cheap AABB pair도 실측 허용), relative sweep/최초 TOI. 정적·동적을 같은 contact response에 연결. 시작 overlap/depenetration은 수치 보정만, 그 보정 에너지는 damage 아님.
- 일반 collision e=0. 접근할 때만 상대 normal speed vn<0, j=−(1+e)vn/(invMassA+invMassB), vA+=j*n*invMassA, vB−=j*n*invMassB (n은 B→A). 지형은 invMass=0. 접선은 그대로 유지(순간 tangential collision friction 생략), 이후 운동마찰. 다중 접촉은 작은 bounded sequential solve(초기 4~8 iteration 후보), same-contact warm start/epsilon/순서 안정화. time-of-impact에서 속도 변경 후 잔여 시간 재계산. 단순 projectile reflection은 기존 특수 정책(e≠0 또는 마법 제어) 유지.
- 에너지 손실: static ΔE=0.5m*vn². 동적 pair ΔE=0.5*reducedMass*vn² (e=0). 각 배우 부담 ΔEi=0.5*j²/m_i, 합이 ΔE. 동일 collision event의 에너지 중복 계상 금지. persistent support/motor/friction/수치적 seam correction은 피해 제외. 정당한 별도 재충돌은 새 사건(0.3s 공통 피해 무효화 같은 old cooldown 제거). 같은 사건 다중 contact/iteration은 하나의 에너지 ledger로 계산.
- 피해 기준 specific energy ε=ΔEi/m_i, E0=39.24 J/kg, E20=196.2 J/kg. Damage=round(maxHP*clamp((ε−E0)/(E20−E0),0,1)*impactDamageScale). 일반 배율 1, 4m 자유낙하 0%, >4m부터, 20m 완전 수직 낙하 100%; 기본 방호/armor가 동일 기준을 무효화하지 않도록 environmental damage의 명확한 bypass/기존 서사 보호 예외만, 일반 방어 패시브와 중복 감소 금지. HP 감소/사망/보상은 기존 hurt/quest/reward API 연동, post mitigation 최종 정책 확인. 스킬 direct damage에 같은 화살-배우 접촉의 에너지 피해를 추가하지 않는다. 별도의 후속 지형/배우 충돌에만 추가 physical damage. intentional rush 착지/무적 스킬은 명시된 보호 정책이 있을 때만 tolerance/scale로 적용, 일괄 면제 금지.
- 곡면 세분 triangle의 내부 seam은 connected patch/접촉 지속성으로 처리. 실제 sharp bend·벽·새 착지는 별도 충격. 접촉 normal은 물리 geometry, 임의 렌더 normal 사용 금지. 12m 자유낙하→60° 사면→마찰 후 수평면 사례의 속도·에너지·피해를 해석값과 비교.

## 6. 공격 impulse 정책

- 공통 event profile: none/directional/radial/attract/physical-contact. directional J=effectiveImpactMass*actual v_hit*remaining budget*growth; instantaneous velocity from hit.velocity 또는 실제 궤적의 해당 t 계산. 판정이 방향성 검기·beam이면 실제 전개 방향과 정해진 J0. radial J=J0*max(1−d/R,0)*unit(COM−origin), d는 actual 3D 거리. source=center 또는 hit/impact/actor COM 등 명시. origin offset은 field 좌표만 이동하고 피해 판정·이펙트 중심은 그대로. r=0/singular일 때 deterministic 방향(실제 입사 방향/시전자→대상) 또는 0. 기존 hit target/friendly fire/occlusion/existence/방호 승인 기준 안에서 J 적용; damage eligibility와 impulse eligibility를 명시 분리(무효·소환·보호대상에 accidental push 금지).
- A02 pass-through transfer η=.15씩 남은 예산에서 소비; terminal eligible actor residual 100%; wall termination 소진. 실제 speed/drag/trajectory 그대로. A12 return, chain, split, child, volley는 profile 별로 예산 재분배. 유도/분열이 생성하는 기운은 마법적 입력, 폐쇄계 운동량 보존 아님. 최초 명중과 파생 타격의 동일 event 중복 금지.
- M13 낮은 impulse origin Δz=-0.65m 초기; R은 실제 해당 폭발 범위, COM에서 방향·거리 계산; origin을 지면 아래로 옮겨 가짜 차폐가 발생하지 않게 차폐는 원래 실제 폭발 origin을 이용한다. 폭발 중심보다 위쪽/가까운 표적이 자연스럽게 뜨게 한다. 여러 폭발의 J budget 분배, 동일 캐릭터 중첩 규칙/상한 v1. 호리병/진목의 충돌 자체 J=0. 빙호·반탄파·회귀·형기혼 기예의 특수 반사·투과 유지. M05 천뢰는 실제 낙뢰 contact 위치와 차폐, 작은 J; 자동 폭발 generic push 제거.
- 휘겸 기본 검술은 시전자 COM 기준 outward, 연참 J=0(콤보 보존). 견인참은 inward impulse/제한 힘, 기존 시전 조건/후속 베기 보존; 유인진목/오방봉진은 intended control target/force. 도약참·파산격·쇄진돌격은 body m*v 및 공통 contact, 필요 시 기예 효과 J를 분리하고 같은 몸체 접촉에서 이중 impulse 금지. 돌격 경로의 수동/능동 contact를 모두 반영, 예측 궤적에 새 동역학 적용. 기술 고유 이동(순간이동/공중 조작) 외의 위치 강제 이동 제거.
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

- 최소 해석 검증: 100kg horizontal impact 30m/s 평사 v1에서 약 1m(+/-10%); 50/100/200kg d ratio 4:1:.25; μk .25/.5/1 비율 2:1:.5; 0/1/4/8/12/20m 자유낙하 및 충돌 속도/피해(동일 기본 profile). g 평면 운동·static critical·kinetic decel·stop·airborne TOI, 두 actor j 및 energy sum, upward impulse separates / inward component-only, smooth internal edge에서 가짜 피해 없음. 30Hz와 60Hz reference 오차·필요 국소 substep 측정. high-speed swept collision, bridge upper/lower/head, complex curved cliff/steep water. 실제 Ctrl 1m 턱 양방향, 좁은 통로/다리에서 새 낙하, no input recovery.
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

### R2-02 [P1] — 설오 화살 계열 충격량 ×0.50

- 사용자 최종 결정: **기존 HPX-R 대비 절반(1/2)**. 검토 중의 1/3 제안 폐기. 현재 hpx-attacks.mjs의 arrow family profile/child/shock/follow-up/volley/귀환·관통 budget에 한 번만 공통 factor를 적용. Parameter v1 §9가 새 기준. 평사 M_eff 10.44→5.22kg, 격퇴시 20.88→10.44kg, 쇄암시 14.62→7.31kg. A04/A15 등 분열·파생 총 budget, A07 shock, ironChip 및 실제 화살계 AP follow-up도 같은 비율. 0인 효과 및 순수 control/teleport는 그대로. 같은 A/LA 물리 화살 스킬을 적이 재사용하면 동일 기예 물성 사용(별도 caster 전용 multiplier 금지), 별도 몬스터 깃/목편/파동·다른 직업의 검기/호리병은 대상 아님. 공격별 실제 root profile에 기반해 분류, 단순 prefix로 무관 effect까지 중복 적용 금지.
- 피해·발사 속도/궤적/사거리/중력/항력/관통 속도와 η=.15 및 기존 성장·장비 multiplier는 그대로. 질량/마찰/비행 PD/turn gate를 화살 밸런스 조정에 맞춰 왜곡 금지. HPX 예측·실탄과 시체 재피격도 같은 계산. 현재 100kg, 30m/s 평사 수평 fixture에서 J=156.6N·s, Δv=1.566m/s, μk=.5 수동 Coulomb 평지 정지거리≈.25m(능동 회복 시 더 짧을 수 있음). 기존 1m는 v1 역사 기준, 새 값에 맞춰 regression expectation을 갱신한다. 100kg A05 at 26m/s: Δv=2.7144m/s, 수동 정지거리≈.751m; 30kg 까마귀 A05 at 26m/s: Δv≈9.048m/s vs 18.096m/s. 초기 속도 절반/운동마찰 평지 거리 1/4, 공중 변위는 포화 controller에 따라 달라짐.
- 실제 허공터 및 01/03의 소형 공중 까마귀/박쥐 생존·사망, 일반 지상/대형 몬스터 평사·격퇴시, 관통시/A07/A04/A15 representative event에서 실제 J의 비율, 탄도 일치, corpse wake/turn settle을 확인. 넉백의 시각적 효과는 유지하되 과도하게 전장 밖으로 날아가는 문제 개선. 수치를 임의 재조정하지 않는다.

### R2-03 [P1] — 일반 점프/사격 입력 모드 분리, HUD 변경 금지

- Full 3D 전투에서 이동 모드의 **Space keydown 단발 일반 점프**, repeat 무시, keyup으로 사격 release 금지. 조준 모드에서는 Space keydown 충전/keyup 발사, 일반 점프 불가. Ctrl 단독/keyup의 기존 점프 경로를 전부 제거하고 카메라 Ctrl+좌드래그·일반 Ctrl 조합 유지. Z/Shift 등 실제 기존 MOVE/AIM 상태 하나에 따라 판단. 이동 모드에서는 새로운 공격/충전 시작 금지. 조준 모드에서 일반 점프 입력(터치/HUD 버튼 포함) 무효. UI 표시 상태는 변경하지 않고 기존 버튼/키 입력의 행동 핸들러만 적용. **HUD 마크업·배치·크기·아이콘·스타일·버튼 가시성/disabled 시각 표시 변경 금지. HUD 개편은 후속 별도 위임.** 입력에 대한 기존 키 도움말/shortcut 안내만 Ctrl→Space 및 모드별 동작으로 필요한 만큼 정정하고 신규 UI/레이아웃 추가 금지.
- install.mjs의 window capture ControlLeft/Right 처리와 shared/runtime/main.js의 document keydown/keyup(공용 Space begin/release, Ctrl jump)이 동시에 발생하는 이중 경로를 정리. Full 3D 입력 처리에서 Space press origin action(jump vs charge), 소유 actor/skill/engine/mode를 한 번 기억하고, mode/actor/turn/modal/blur/visibility가 바뀌면 안전하게 취소. 이동에서 눌렀다가 Z로 바꾼 뒤 떼어도 사격 금지, AIM에서 충전 후 MOVE 전환되면 발사 금지. 키 hold/repeat로 이중 점프/공격 금지. Ctrl+Space 같은 modifier 조합과 포커스된 입력/대화/모달은 정상 기본 처리. UI 입력을 통한 AI/디버그/엔진 단위 fire API 변경 금지; normal player input에 동일 guard.
- 기존 얼음호 수동 기폭, 파산격 급강하, 전로시 추가 조작처럼 이미 발동된 기예의 허용 후속 입력은 일반 신규 공격/일반 jump와 구분하여 기존 동작 유지. FPS pointer lock/마우스 사격/터치 charging cancel, 게임 배속, pause, 휴식터/주막/컷씬/대화에서는 기존 금지 정책 유지. 실제 normal/debug/허공터의 키/버튼/조준 시점, mode 전환 도중 Space, Ctrl 드래그, special follow-up 테스트. 기존 역사 2D 실행 경로의 조작을 이번에 개편하지 않는다. HUD screenshot/layout 변경 없는지 확인.

### R2-04 [P1] — 일반 점프 높이 +20%

- Parameter v1 §9 기준 **기존 최대 자유 점프 높이 H ×1.20**, 수직 takeoff velocity sqrt(2gH) 즉 √1.2≈1.095445배. 설오 1.15→1.38m, 담허 1→1.20m, 휘겸 1.30→1.56m, 소단 1.05→1.26m. 기존 H>0인 실제 일반 점프 가능 배우의 공통 기본 H만 20% 상향(0은 0, 비행/고정 제외); 기존 장비/SP03 배율 한 번만 합성. 사용자 요구의 전반적 개선을 위해 공통 일반 jump profile에 적용한다. 특수 공격 도약/돌격의 기존 탄도·거리는 변경하지 않는다. 이동력 비용과 기존 공중 조향 budget 보존, 기존 safeHop AI 판단은 새 물성 사용하되 무리한 경로 개척 금지.
- 단순 높이 증가가 아니라 실제 구렁 탈출을 검수. 1m 턱/1.2m 전후 턱 및 굴곡, 다리 주변 낮은 홈/경사, 좁은 공간/천장, 착지/수평 입력/점프 중 실제 접촉. R2-01의 solver 오류를 상향값으로 은폐 금지. 기존 접지 판정이 자발 점프를 불필요하게 막는지/수평 조향 및 이동 budget 사용이 정상인지 확인. 정상 접촉을 유지한 경사에서는 적절히 점프, airborne/이중 점프는 금지. 설오 이론 vz≈5.203m/s, apex≈1.38m, 같은 높이 체공≈1.061s; 30Hz 실제 오차 기록. 20%는 높이 기준이며 속도 20% 증가(높이 44% 증가) 금지.

### R2-05 [P1] — 몬스터 사망 방향 다양화 및 물리 자세 정합

- 현재 character-motion.mjs의 단일 Death clip 선택, world3d-actors.mjs의 visualHeading/Death freeze, world3d-combat.mjs actorShape의 dead hull이 생전 heading에 종속된 경로 조사. 모든 일반 몬스터가 같은 쪽으로만 쓰러지는 시각적 반복 개선. 마지막 실제 치명 충격의 XYZ/수평 방향을 우선 고려하고, 일정 범위의 결정론적 좌우/전후 변형을 허용. 유의미한 충격 방향이 없으면 사망 당시 id/battle seed 등의 안정 해시에서 좌우/후방 등 가능한 변형을 선택. combat RNG 순서를 소비하거나 매 프레임 Math.random, 사망 방향의 재선택 금지. 사망마다 한 번만 선택하여 body state/save에 기록. 기존 시체 위치·속도·질량 및 물리 규칙 변경 금지.
- 별도 대규모 애니메이션 제작/rig 변경/ragdoll 금지. 기존 authored Death pose/clip을 좌우 mirror 또는 소수의 자연스러운 variant, 실제 local down-axis에 대응하는 부드러운 yaw 조정으로 재사용. 모델별 실제 최종 자세 확인, 머리/꼬리/팔다리 뒤틀림·발점 순간 이동·negative scale의 culling/normal 부작용 금지. 명백한 충격 방향의 경우 그쪽으로 쓰러지되 자연스럽게 다양화. 공중 사망은 HPX 실제 낙하/충돌 위치를 따르고 착지/사망 pose 표현만 다양화. 최종 downed pose, 실제 corpse hull axis/COM/ground offset/충돌 bounds와 동일한 authoritative death orientation 사용. 시체 물리/공격/preview가 보이는 형상과 일치. 박힌 화살/부착물, 렌더 freeze/culling/재피격 및 save/reload에서도 방향 유지.
- 병행 [CHAR-HPX](WORLD_3D_CHARACTER_HPX_PLAN.ko.md)의 자세 합성/실제 물리 모션 연결과 충돌할 수 있다. HPX-R2 담당은 사망 방향 상태/실제 corpse geometry 및 공통 표시 입력만 책임지고, 애니메이션 합성·리타기팅은 CHAR-HPX 계약의 소비 경로에 연결한다. 최신 CHAR 변경을 보존; 동일 파일 병행 수정은 담당 범위 협의 또는 좁은 patch/merge 후 확인. 새로운 인물 전면 모델링 금지. 대표 인간형/짐승/공중형 몬스터 반복 사망에서 좌우/후방의 자연스러운 변형 및 actual pose/hull 일치, camera 복귀/저장 재개/후속 화살과 폭발의 충돌·재이동, 생존 배우 이동 비차단, 시체 잔존·no duplicate XP 검수.

### 13.6 완료 및 병행 작업 보호

- 최신 origin/master 위 별도 작업 브랜치 또는 안전하게 계승한 기존 브랜치로 진행. HPX-R 완료 기록을 포함한 정식 원천과 최신 CHAR-HPX/ENTRY/PERF-VEG 작업을 보호. HUD는 별도 사용자 위임 전까지 변경하지 않는다. unrelated 전체 파일 재포맷/리팩토링, 강제 push, 과거 branch snapshot으로 최신 master 덮기 금지. generated artifacts는 최종 최신 통합 원천에서 정식 빌더로 재생성.
- R2-01은 실제 사용자 피해를 야기한 P0 Critical로 먼저 처리, R2-02~05도 이번 위임에 모두 완료. 기존 HPX-R의 24/48인 p95 성과, terrain collision index/packet 메모리, corpse sleep/1s settle gate, 신규 solid scenery, 01 양방향 교량·05 물길/08 상여/저장·공헌도, Seolo V3.1 발사점·실제/예측 탄도 보존. 성능 검수는 국소 CCD 변경의 영향 중심(대표 01/03/08 24·48인, 실제 적 행동 포함; 기존 48인 HPX p95 .7ms, 목표 ≤2ms, frame p95 회귀 확인). 모든 과거 FPS/모션 조합을 반복할 필요 없음.
- [HPX 보고서](WORLD_3D_HPX_REPORT.ko.md)에 R2-01~05의 수정 전후 재현/fixture·실제 게임 결과·파라미터·남은 한계·commit을 추가하고 [CTE-Q 보고서](WORLD_3D_CTE_Q_REPORT.ko.md)에 지표 관통/교량 회귀 결과를 연결. 관련 자동·실제 검수 실패 시 반려, 통과 후 최신 master 병합→정식 Pages 배포→실제 공개 normal/debug 01 다리 주변 및 5개 변경 확인. 공개 파일/배포 SHA/검수 링크를 보고. 사용자 재승인 대기 없이 전 범위 완료하되 확인하지 못한 사실은 명시한다.

## 14. HPX-M — 물리 기반 캐릭터·전투 엔진 통합 및 형기혼 충격량

2026-12-05 사용자 승인. 설계 조사 기준 master `f997d0d568665cab84dea7e13f4ac1cba3ad4281`. 실제 착수 시 최신 origin/master/관련 worktree 재확인. CHAR-HPX의 정식 실행판 `aee6dcff` 및 공개 검수 기록 `f997d0d5` 이후의 구현을 계승한다. 기존 codex/cte-q-hpx 브랜치는 조사 당시 master보다 12커밋 뒤처짐/신규 commit 없음, HPX-R2 앱코드는 원격 미확인. R2 구현을 덮거나 같은 문제를 병렬로 중복 수정하지 말고 최신 R2와 통합한 판본으로 최종 검증한다. [캐릭터 SOP §17](WORLD_3D_CHARACTER_SOP.ko.md)와 [CHAR-HPX 계획](WORLD_3D_CHARACTER_HPX_PLAN.ko.md)의 연동 계약도 적용. 이 과업은 M1~M4의 공통 인프라와 실제 적용/검수이며, 다른 인물의 모델·모션 전면 재제작은 별도 위임. HUD는 수정하지 않는다.

### 14.0 설계 원칙

- HPX는 실제 위치/속도/접촉/운동 원인/공격 전달/충돌 에너지/형상과 시간의 단일 정본. 캐릭터 모션은 물리적 현상을 소비하는 표현이고, 생체/전투 의도(조준·시전·대화·휴식 등)는 기존 결정론적 action state를 사용한다. 모든 연출을 강체 시뮬레이션으로 만들라는 뜻이 아님. 실제 위치를 애니메이션 root motion, 임의 고도별 규칙, 렌더 FPS 또는 스켈레톤 결과로 다시 계산 금지. 게임적으로 의도된 기예/서사/비물질 효과는 명시 입력/이벤트로 표현. 30Hz 및 기존 시간순 접촉 solver/CTE를 그대로 사용.
- 동일 물리 법칙을 배우/소환/몬스터 전체에 적용하되 수치/기예별 유효 impulse·범위·제어 profile은 데이터로 관리. 모델마다 별도 운동 법칙 금지. 이미 정식 CHAR-HPX에서 도입한 읽기용 motionState와 pose composition을 확장하고 새 병렬 상태 머신을 만들지 않는다. 렌더링과 물리의 단일 방향 소유권, 실제 발사/타격 소켓의 결정론적 공통 데이터만 반대 방향으로 입력.
- 모든 이전 엔진의 **실제 미사용 코드·중복 로직·obsolete schema/flags/API**를 관련 범위에서 삭제하고 호출처/테스트/빌드 참조도 정리한다. 구판과 신판을 active 3D 경로에서 조건 분기로 유지하거나 no-op으로 무시하지 않는다. 필요한 저장 이행/명시적 역사 도구(실제 호출 근거)만 경계에 격리하여 보존. 별도 플레이 가능한 구판을 유지하는 명분으로 dead code를 남기지 않는다. 반대로 현행 미션/AI/제작기·필수 migration 등 사용 중인 기능을 근거 없이 삭제하지 않는다. 전역 재포맷·무관 리팩토링 금지.

### M1 [P0] — HPX Motion State 및 물리 사건의 공통 정본

**현재 확인된 기반:** hpx-world.mjs:17~44의 motionEvents WeakMap/motionState(u,result), advance의 landingMotion/airAt/fallAt, jump/impulse의 receipt, character-motion.mjs의 physicalPose 및 world3d-actors의 HPX 소비 경로. CHAR-HPX는 실제 지지/법선 접근속도/단위질량 에너지를 이용한 JumpStart/AirLoop/Fall/LandSoft/LandHard/Brace/Stagger를 이미 설오에 연동했고, 시체/다른 인물의 공통 소비도 시작했다. 현행 motionState는 rush에서 null을 반환하고, 접촉의 전체 방향·재질·impulse·사건 식별/실제 이동 거리 및 근거를 다 제공하지는 않는다. 이것을 **동일 인터페이스**에서 정리한다.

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

#### (a) 기존 체계와 수학적 계약

- 실제 `shared/engine/src/existence.ts`: ATTACK_EXISTENCE, MONSTER_EXISTENCE, normalizedAttack, defenseForUnit, effectiveDefenseForUnit, attackForHit, existenceMultiplier. 공격 성분 A는 비음수 합 1인 구성비. 방어 D는 비음수 response(감수성)이며 확률/비율이 아니고 1이 중립, 1 초과는 증폭이다. defense를 L1/L2 정규화하지 않는다. effective defense는 existenceDefense/base + existenceShift + manifested formDamageTakenBonus + soulDefenseBonus의 감산 등을 이미 처리한다. 현행 피해 multiplier는 clamp(.1,1.5, dot(A,D)*(1+A.soul*soulAffinityBonus))이다.
- 사용자의 새 물리 규칙: `coupling = A.form*D.form + A.qi*D.qi + A.soul*D.soul; J_final = J_HPX * coupling`. A는 기존 **실제 hit에 선택된 normalized attack vector**, D는 그 피격 시점의 existing effective defense. 양의 scalar이므로 방향 유지. 새 class/monster별 추가 계수나 형기혼 물리 전용 벡터 테이블 금지. **공격 impulse에서 damage clamp/최소 .1, 피해 전용 soulAffinity 증폭, armor/HP damage/crit/defenseMultiplier를 그대로 곱하지 않는다**(사용자 지정 내적 자체). 0이면 정확히 0, 1 초과 D의 실제 증폭 허용. 비유한/음수 입력은 기존 validation/normalization 계약에 맞춰 방지. 실제 값의 검수만 하고 임의 max cap/중복 계수 도입 금지. 기존 SP/장비/대상 impulse modifier 및 HPX-R2 화살 ×.5는 독립적으로 한 번만 곱한다.
- 피해는 이미 같은 내적을 사용하지만 피해 전용 clamp/affinity/방어/치명타/기여도 계산을 보존. 기존 damage 결과가 형기혼 변경 때문에 바뀌면 실패. 현행 벡터를 그대로 쓰면 평사 A=(.96,.04,0)→ghost D=(.20,1.05,1.32)는 .234, resonance D=(.06,.40,1.32)는 .0736. 인간 D=(1,1,.88)에 혼령탄 A=(0,.16,.84)의 내적은 .8992, ghost는 1.2768. **혼령 공격→인간형 충격이 거의 0이라는 예상은 현행 수치로는 성립하지 않음.** 방어값/피해 밸런스를 임의로 수정하지 말고 §10 초기 J로 적당히 제어. 향후 더 강한 배타성은 별도 사용자 승인 아래 전체 존재 반응 밸런스 검토. 기존 D를 비율로 정규화하거나 내적 제곱/threshold 등으로 의도와 다른 물리 규칙 만들지 않는다.

#### (b) 공통 hit snapshot 및 실제 impulse 적용 경로

- engine.ts applyHit의 실제 attack resolution(명시 damageSkill, p.existenceAttack, 등록 skill, 소환 실제 attackForHit, raw source/credited source, captured equipment.vector와 echo/keeper-return 예외), target defense를 하나의 기존 existence helper/receipt로 정리. 피격 직전 실제 A/D를 한 번 확정하여 피해 계산과 HPX impulse 양쪽에 같은 snapshot 전달. 현재 resolvedHit은 applyHit 후 HP/shield 감소를 보고 호출하므로, 치명타/현형부/상태변화 후 별도 벡터 재해석으로 차이가 생기지 않도록 실제 hit receipt 전달. projectile root/child/반향/return/소환/장비 공격 벡터를 damage와 다르게 재구성 금지. exported HONRO_CORE/공유 TS 모듈을 통해 동일 함수 재사용; HPX JS에 ATTACK_EXISTENCE/MONSTER_EXISTENCE 복사 금지. 직접 피격/유효 damage event 자격, 현재 shield/guard/퀘스트/nonlethal·팀 규칙 유지. 기존 0 HP/방어로 막힌 event가 새로 damage를 일으키거나 무적·보호 actor를 강제로 밀지 않음. 시체의 유효 physical impulse만 별도 기존 승인 contact 경로에서 같은 A/D 계산(사망 body의 현재 effective defense, 생명/피해/XP 없이). 
- 실제 `hpx-attacks.mjs`의 none O계/HGS/HLN/HSH/HMO01/H2 등 및 `spiritualChildren` 전체 제외·meteor O prefix 예외는 충격을 전달하는 실제 사건에 대해 제거. §10의 base J0 profile 및 existing damage geometry/actual velocity/origin 기반 direction/radial/child budgets 적용. 비물질 투사체는 유효 충격량(유효 질량 0인 강체를 만들지 않음)을 가진 힘/기의 효과 객체일 수 있다. **phase/stopper/반사/관통/차폐는 별도의 실제 collision policy**, J>0이라 해서 혼령탄이 물리 화살처럼 지형이나 시체에 막히게 만들지 않는다. 현재 world3d-combat의 projectileCollision에서 physical=attackProfile.type 포함 여부를 이용하여 corpse blocker를 결정하는 경로와 corpse blast/hit 처리 등을 분리. 기존 authorized sweep/phase hit 및 burst geometry에서만 corpse impulse(필요 시 nonstopping), 기존 생존 target/damage 범위·지형 투과/차폐 계약 보존. 반대로 물리 화살의 기존 corpse stopper 및 A02 관통/실탄 parity 보존. 추가 피해를 만들기 위해 새 collision mask 도입 금지.
- 최종 impulse 관문은 실제 공격에 공통 적용. resolvedHit, monster pattern/enemy effect의 별도 attack impulse, M99 경계, summon charge, 공격성 script/legacy force의 순간 J 경로도 조사하여 same hit/source receipt 및 coupling 한 번 사용. 기존 명시된 공격과 movement controller를 분리: 정상 중력·마찰·점프·비행·보행·충돌 solver와 actor-pair 연쇄 전달은 일반 역학이므로 형기혼 내적을 다시 곱하지 않는다. 공격으로 주입하는 J에만 적용. 특수 rush의 실제 body contact와 별도 strike J 구분, contact J를 다시 감쇠하여 운동량 불일치 만들지 않는다. 실제 공격성 pull impulse에는 적용, 설치/teleport/포획/속박의 제어 의미 및 단순 강제 control target을 임의 피해/넉백으로 바꾸지 않는다. DoT, 치유, HP 공유/전달, 순수 상태이상, 설치/소환, 준비, 유저 승인 no-knockback 연참(S07) 등 명시 event-only의 J=0은 정당한 의미. 혼령/직업이라는 이유만으로 공격 J=0 설정 금지. 기존 M11 등 기예의 승인된 no-shove 의미는 보존(향후 별도 기예 변경 위임).
- 다중 폭발·관통·반향·child·지속 공격은 기존 root hit ledger와 실제 발수/방향/budget을 보존. 동일 attack receipt가 여러 경로로 전해져도 coupling/impulse 한 번. 힘을 주지 않는 periodic 피해를 impulse event로 오인 금지. 독립 물리 접촉과 스킬 직접 피해를 중복 계산하지 않는다. A02 물리 투사체의 속도 유지, 전달 budget은 기존처럼 pass/terminal의 raw J를 분배한 뒤 각 표적 coupling 적용(상대 반응과 projectile 운동량을 다시 보존한다는 뜻 아님). 기존 HPX-R2 1/2 화살 계수를 전제한 새 §10 테스트는 coupling=1인 중립 fixture에서 직접 기준 검증; 실제 형기혼이 다른 표적의 충격값은 내적으로 달라지는 의도된 변화.

#### (c) 필수 검수 및 밸런스

- [Parameter v1 §10]의 전체 추가 profile과 공통 coupling을 실제 64 active/몬스터/child/legacy/소환 및 장비의 hit receipt로 검사. 등록 coverage만으로 완료 금지. 순수 basis A=(1,0,0)/(0,1,0)/(0,0,1), neutral D=(1,1,1), orthogonal zero, D>1, mixed/manifested/ward/existenceShift, captured gear vector, echo/return/summon raw source, shield/무적/퀘스트, corpse 및 terminal/pass-through를 테스트. A/D snapshot은 실제 피해 경로와 동일하되 기존 피해 결과/기여도 유지. 실제 A01/A05 vs human/ghost/crow, O01/O02/O03/O04/O05/O16 vs human/ghost, O06/O08/O10 실제 첫 접촉 및 DoT, summonBolt/echo, 적군 혼령 HGS/HLN/HSH/HMO01 및 별도 burst/스크립트. 동일 J_base와 질량의 fixture에서 Δv 비율=내적 비율; 실게임에서는 실제 mass/grip/flight 차이까지 포함해 시각적 넉백 확인. 1/2 arrow 및 기존 1s turn settle/시체/낙하 에너지 regression. new soul attack는 기존 phase/terrain/prop/corpse 차폐와 예상 탄도를 바꾸지 않아야 함.
- HPX-M 완료는 physics/state/geometry/attack의 한 정본이 실제 사용되며 불필요한 legacy 규칙·unused fields/test/config가 제거된 상태. 실제 호출 그래프/검색과 build/runtime coverage로 제거/유지 사유 목록을 작성하고 dead code가 존재하면 정리. CHAR-HPX에서 이미 해결된 공중 pose/mixer 문제를 재작업하지 않고 M1 소비 계약에 맞춘다. 신규 본편 HUD/스킬 수치/모델 외형 전면 재제작 금지. 성능은 30Hz, 대표 01/03/08 및 24/48인에서 관련 물리/조준/모션 p95 및 프레임, culling/sleep/preview 독립성. 추가 allocation/GLB loading 의존이나 전체 전장 pose evaluation 금지.

### 14.5 실행 순서·책임·완료

- 최신 R2 및 CHAR-HPX 결과를 먼저 확인하여 병행 작업 범위를 보호. M1(기존 motionState/receipt 확장)과 M2a(공격 판정 보호 및 하체 false negative fixture) 우선, M2b(형상 metadata), M3(발사/타격 계약), M4(형기혼 공통 helper/실제 attack impulse 및 profile)까지 모두 한 위임에서 진행. M4는 M1의 impulse receipt와 공통 hit event를 공유, 독립 체계 금지. 중간 구현/테스트는 좁은 커밋으로 수행. 기존 CHAR가 이미 제공한 기능은 재구현하지 말고 baseline 및 통합 검증으로 인정. R2가 아직 진행 중이면 먼저 동일 파일의 변경/최종 원격 판본을 정합한 뒤 병합. 다른 세션의 미커밋 파일/브랜치를 수정하거나 강제 push 금지.
- HPX는 물리 state/receipt/shape read 및 결정론적 실제 공격 이벤트를 소유, CHAR는 GLB/rig/pose/IK/소켓 및 모션 원천을 소유. 모델별 geometry metadata는 CHAR 저작→공통 compiler/validator→HPX read. 기존 CHAR-HPX에서 정의한 자세 합성과 asset license/검수 규약을 보존. 새 모델 작업이 필요한 부분은 기존 자료를 명시 fallback으로 유지하고 다음 제작 요구로 남기며 이번 물리 인프라를 가짜 완료로 판정하지 않는다.
- HPX_M 결과는 `WORLD_3D_HPX_REPORT.ko.md`에 §14 M1~M4별 실제 변경/근거, coverage/피격 baseline/형기혼 검수/legacy 삭제·유지 목록, 성능, 저장/예상·실탄/CHAR 회귀, 미확인 사항을 추가. 새 독립 playable 경로 금지. 기존 HPX-R2의 P0 실제 지형 통과 수정 및 5개 과업과 최신 CHAR/ENTRY 병행 결과를 보존한 상태로 모든 필수 검수 후 master 병합·정식 Pages 공개 검수까지 마감. 실제 미확인/실패는 미완료. 사용자 승인 대기 없이 본 범위까지 구현하되 새 밸런스 벡터나 다른 인물 전체 제작의 추가 위임을 추정하지 않는다.

### 14.6 M4 최신 보완 — 방어 반응 차등화 및 혼행 J 하향 (v1.3)

- 최신 사용자 결정은 [Parameter v1 §11](WORLD_3D_HPX_PARAMETERS_V1.ko.md)이다. 기존 §14 M4의 normalized A·effective D·내적 C, 피해용 clamp/affinity, HPX 공격성 J에 내적 1회 적용, 실제 hit snapshot, corpse/phase/stopper/차폐 분리, 일반 물리 접촉에 C 미적용은 모두 유지한다. **기존 몬스터 D 수치 보존과 이전 O 계열 J0 유지에 관한 지시만 대체**한다. A 구성비, 피해 공식, 다른 물리 파라미터 및 성장/장비 공식은 변경하지 않는다.
- 방어 D의 계열 예시 형(1,.7,.4), 기(.8,1,.6), 혼(.25,.4,1.1), 실제 종류별 구체적인 표는 §11.1. 일반 형 몬스터의 혼 반응은 소단 피해가 지나치게 약하지 않도록 대체로 .45~.60. 초반 소단 합류 전의 Act1 기존 혼령 형 저항 완화는 의도된 명시 override로 새 값 적용. 실제 혼령/형/기 혼합 전투의 피해와 공략 선택이 차별화되어야 한다. 피해에 반영되는 D와 impulse의 D는 동일 실제 hit snapshot. 기존 아군/중립/더미의 D, 고유 boss/phase/상태/장비 보호 계약 보존.
- 단순 MONSTER_EXISTENCE 표 변경으로 끝내지 말 것. 기존 act1-roster.js의 ghost/shade/lantern override, act2.js의 configureEnemy와 echo possession, world.js act3Fiend의 human override, old migrateAirborneBalance와 저장/동적 생성의 방어값 주입을 전수 조사. 적군 human과 기존 아군 human 분리 resolve. 실제 적 identity/profile이 allegiance 전환 때문에 바뀌지 않도록 하며, 필요 시 기존 저장의 생성된 기본 D만 versioned migrate. 명시 custom override, 실제 상태 delta, 보스 기믹을 보존. 현재 실제 생존 actor의 effective D를 검사하고 중복 데이터/구판 수치 주입 및 obsolete migration을 제거 또는 경계에 격리한다.
- 소단 혼행/실제 혼령 소환 공격의 J0는 §11.2로 하향, 주박 O06~O10/해당 실제 legacy charm 및 OP01 잔부 공격은 **J=0**으로 명시. 부적 무충격은 주박 전달체의 물리적 성질에 따른 정당한 event profile이며 직업 전체의 임의 무충격 예외가 아니다. 부적의 damage/현형/섭혼/지박/저주/패시브 동작 및 형기혼 피해 계산 유지. 혼령탄·투과령·황천창 등 실제 혼행의 J는 새 공통 내적 적용. 적군 혼령의 공격 base 및 다른 캐릭터 J0는 기존 §10/HPX-R2 수치 유지.
- v1.3의 목표는 강한 혼행이 혼형에게 충분한 약 2m, 형형에게 약 .2~.3m의 밀림을 만드는 것. §11의 실제 질량·마찰·A/D 기준, O04 강한 수평 근접 명중(경지1/8)과 O01 기본기를 구분한다. 모든 공격·모든 거리/재질/랭크에 동일 거리 강제 금지. J를 낮추면서 모든 O01을 2m로 만들 수 없는 수학적 제한과 실제 능동 회복/비행/거리 감쇠를 보고. 같은 기본 D에 대해 피해/impulse가 일관되고 소단의 일반 몬스터 상대 성능이 지나치게 저하되지 않는지 01~10 및 대표 후기 막/허공터 실전 시험. 필요 시 사용자 승인 범위의 D/J0만 근거 있게 미세조정, 결과 기록. 방어 수치 변경에 따른 정상 피해 차이는 의도된 변화이므로 기존 동일 damage regression은 neutral D/동일 D fixture 및 변경되지 않은 수식의 parity로 대체. 전체 기존 base damage/HP/armor/난이도/경지 체계 재밸런싱 금지.
- 기존 §14.5 M1~M4 완료에 M5 및 v1.3 데이터/실제 damage+J 검수를 더한다. 현재 최신 원격 및 별도 HPX-R2/CHAR 진행 상태를 재확인하며 기존 구현이 있으면 이어서 수정. 과거 v1.2 숫자와 새 숫자가 runtime에서 중복 적용되면 실패. 실제 3D 공격/몹 종류/방어 override의 테스트 결과를 HPX 보고서에 기록.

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
