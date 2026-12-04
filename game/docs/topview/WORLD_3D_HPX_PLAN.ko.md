# HONRO Physics (HPX) — 통합 3D 운동·접촉·충격량·전투 물리 실행 정본

2026-12-05 KST · 사용자 결정 반영 / 구현 전. [CTE-Q 선행 정본](WORLD_3D_CTE_Q_PLAN.ko.md) · [물성/기예 Parameter v1 정본](WORLD_3D_HPX_PARAMETERS_V1.ko.md).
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
- 피격 처리의 순서: 결정론적 hit event snapshot → 기존 direct damage/defense/quest adjudication → 승인된 J 적용(사망이어도 body 유효) → 비행/보행 능동 제어 제거 여부 → 후속 물리 적분/충돌. 사망한 body가 현재 hit에 반응할 수 있어야 하고 이후 일반 공격 표적/충돌 정책과 분리한다. corpse는 잠들면 일반 배우 path를 막지 않도록 collision mask 전환, 렌더 fade/destroy는 settle 이후. HP=0으로 미리 삭제/초기 위치에 고정 금지.
- source(attackId/shot/owner/allegiance/skill) 및 causal motion chain은 실제 J와 충돌 전달에 전파, 스스로 안정화/능동 이동 시작/다른 원인 takeover 시 종료. 복수 원인에서 최근 유의미한 충격/기여량으로 결정, deterministic. 물리 낙사/연쇄 kill·XP/기여도는 공격자 기록. 반복 reward/환경 피해 중복 방지. 직접 환경 추락은 owner 없음.

## 7. 공중 객체

- 생존 중 비행 제어 Fflight=−mg−mω²(r−rtarget)−2mζω(v−vtarget). ζ≈1, ω 및 유한 최대 control acceleration은 v1. 3축 동일 식, 지형 CCD 적용. 타겟은 현재 AI의 계획 pose이며 장애물과 겹치지 않게 수정, 무한히 벽을 밀지 않음. Ground traction 없음. 공기 저항은 existing projectile/actor profile만. alive/flight controller와 legacy fixed 분리. AI 이동도 실제 target/force, 위치 즉시 변경 금지.
- 사망 시 k=c=중력보상=0, gravityScale=1인 실제 body는 자유낙하. 기존 hit에서 받은 XYZ 속도/J 유지. 박힌 화살은 actor local attachment 유지; 새 독립 탄도/렌더 낙하 금지. 순수 영체의 기존 의도된 소산은 물리 body가 없는 effect lifecycle로 명시하고 전투 가능한 실체는 질량/pose를 갖는다. 조종이 잠시 정지하는 견인/포획/지박 등은 profile/controller state로 표현.

## 8. 턴 종료, 휴면 및 작은 모션 문제

- 기존 flight phase의 settleBusy/resolveAge, review phase early return, visualReviewManaged, finishAction/summon/follow-up/승패 체크를 같이 수정. 투사체·volley·지연 폭발·유효한 후속 기예·실제 motion/impact가 남아 있으면 action resolve 유지. 의미 있는 모션이 끝난 이후 **시뮬레이션 약 1.0초** review. 0.12s 별도 대기+1s review 등 중복 hold 금지. 새로운 의미 있는 움직임/impact 발생 시 review clock reset. 정상 게임 속도 기준, 배속 정책 보존. review 중 physics를 반드시 계속 step하며 마지막 적 사망 시에도 pending motion을 보일 기회 보장(결과 보상은 한 번). 무관한 ambient/fly idle/지속 VFX는 blocking 아님.
- sleep: grounded, 접촉 안정, no input/new force/impulse, 접선 속도 ≤.08m/s 및 .25s 동안 이동량 ≤.02m 초기 기준, static friction으로 해당 지점에 실제 정지 가능한 경우. 작은 v 수치 오차만 0으로 settle, support/geometry/material/force 변화 시 wake. 공중 hover는 비행 목표 오차 ≤.04m 및 상대속도 ≤.08m/s .25s, target feasible 조건. 시체는 지상 안정 후 sleep. sleep을 위해 임의 위치 조정/낙하 중 속도 강제 제거 금지.
- slow drift: 실제로 정지할 수 없는 near-critical slope에서 tiny motion이 이어질 수 있다. .25s rolling window 속도≤.12m/s, 이동≤.03m, |tangent acceleration|≤.15m/s², 현재 contact 안정/edge/위험 접촉까지 ≥.5m(몸체 반경 포함)이고 앞으로 1s 가속 포함 예측 이동이 안전할 때만 nonblocking passive drift로 분류. physics는 계속 진행하며 새 낙하/충돌/위험 발생 시 turn gate 재활성화. active player가 걷는 중/공중/빠른 미끄러짐/실제 낙하/새 damage pending에는 이 예외 금지. 비행체가 고정 목표에 미세 복원 중인 경우도 같은 원칙(오차/안전). 미세 motion 때문에 phase 전체를 기다리지 않게 하되 위험한 낙하를 review에서 잘라내지 않는다.
- 약 6s settle watchdog는 실패 진단/안전한 미세 비활성 상태 분류 재평가용. 큰 낙하나 실제 고속 이동을 강제 종료하는 hard timeout 아님. 불가능한 비행 target/충돌 끼임/무한 void를 원인별 정상 해소, no-progress solver 반복은 제한된 iteration과 실제 nonpenetrating 상태 유지. 진짜 긴 낙하/연쇄 운동은 전부 보여준다. 장기 passive drift가 다음 턴에 위험으로 변하면 입력/공격/승패를 필요한 동안 보류하고 실제 결과 반영. 독립 ambient pose animation은 motion gate와 분리.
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
