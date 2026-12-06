# HPX-LANDING — 추락·착지 시 접선 충격량 개선 실행계획

- 상태: 2026-12-07 사용자 승인 설계 / 실제 재현·구현·검증 전.
- 기준 조사: master `250f35812b0b1fc091126f59c5dbe4fac6472d94` (최초 물리 코드 분석 `c307124e6496daea6f8c4413f0ad2d0df979ce43`).
- 정본: [HPX §5 및 최신 결정](WORLD_3D_HPX_PLAN.ko.md), [물성표](WORLD_3D_HPX_PARAMETERS_V1.ko.md). 기존 [HPX 결과](WORLD_3D_HPX_REPORT.ko.md)는 변경 전 증거다. [AGENTS](../../../AGENTS.md), [발행 SOP](../RELEASE_OPERATION_GUARD.md)의 기술 검수/사용자 플레이 책임을 따른다.

## 0. 사용자 문제와 결정

1막 2장 높은 절벽에서 떨어진 뒤 경사면/하단에 도달하고도 가로 방향으로 길게 미끄러지는 부자연스러운 현상을 개선한다. HPX의 공통 물리 구조를 유지한다. 이미 적용한 지속 접촉 Coulomb 마찰·grip을 전역 상향하는 대신, 신규 지지면 충돌 순간의 접선 마찰 충격량을 생략했던 단순화를 보완한다. 물리적으로 정지 불가능한 급경사·빙판에서의 정상적인 하향 운동은 보존한다.

추가: 실제 지면 착지/재충돌에서 법선 충격량에 비례하는 접선 마찰 및 필요한 접촉 진단.
폐기: 모든 정적 충돌에서 접선 성분을 무조건 보존하던 정책 중 실제 신규 지지면 충돌에 해당하는 부분.
계승: 정상 법선 e=0, TOI/finite geometry, 기존 재질/배우·장비별 grip과 지상 마찰, 자유낙하, 공격 J/형기혼, normal-energy 피해, 비행/점프, 배우 간 충돌·벽/천장·투사체/반사, 시체·모션/저장/턴 계약. 전체 rigid-body/Ragdoll 엔진 도입이나 게임 전반 재밸런싱은 범위 밖.

## 1. LAND-1 — 정확한 원인 재현

`topview/src/hpx-body.mjs`의 contactImpulse는 접근 법선 속도만 제거(e=0)하고 접선 속도를 보존한다. staticBodyContact는 이 결과를 적용하고, supportedMotion은 이후 weight=−g·n에 기반한 지속 접촉 운동/정지 마찰을 적용한다. `topview/src/hpx-world.mjs`의 advanceContacts는 TOI 및 bounded multi-contact iteration을 소유하며, landRush는 별도로 contactImpulse를 호출한다. 따라서 큰 낙하 속도가 경사면을 통해 접선 이동으로 전환되는 것은 기존 설계(구 §5의 '순간 tangential collision friction 생략')와 일치한다.

기존 보고서/테스트의 12m 자유낙하→60° 사면은 29.43J/kg의 첫 법선 충돌 에너지, 피해0(100HP 기준), 접선 이동 유지로 검증되었다. 이번 변경에서는 첫 법선 피해를 바꾸지 않고 접선 응답을 수정한다. 현재 hpx-parameters.mjs의 일반 grip 공통 배율 1.30, rush의 추가 1.50, 기존 재질 μ와 actor profile·clamp를 사용한다. 전역 grip, motor, jump 높이·추진, 공격 J는 변경하지 않는다.

정확한 사용자 좌표·속도는 아직 모른다. 최신 정식 02 HMAP/패킷에서 실제 높은 절벽 및 하단 경사→완만 지면 사례를 찾아 현재 엔진으로 재현한다. 동일 초기 위치/속도/배우, 실제 접촉 normal/support/material과 시간, 충돌 전후 XYZ 속도, Jn/Jt, normal/tangent energy, 최초 착지에서 이후 지지면까지의 운동, 하단 평탄 지지면 도달 후 수평 이동 거리·정착 시간, 피해/turn gate를 기록한다. 정상 경사 미끄러짐, 공중 조향/충격, 경계 충돌, 지지면 분류·seam, 지속 마찰을 분리한다. 정확한 플레이 상황이 없으면 재현 fixture와 한계를 보고하며 새 동작을 명시적으로 검증한다. 02 배치는 MAP-ECO와 별도이므로 첫 비교는 동일 지형/충돌 원천에서 시행한다.

## 2. LAND-2 — 공통 지면 충돌 마찰

회전/토크 없는 기존 몸체를 유지하며 실제 정적 지지면 신규 충돌에서만 마찰 충격량을 적용한다. 월드 Z 상향, n은 표면의 바깥쪽 단위 법선, m은 움직일 수 있는 몸체의 질량. 접근 v_n=dot(v_minus,n)<0, Jn=−m*v_n (e=0), v_t=v_minus−v_n*n (법선 응답 직후의 접선 성분). frictionAt(실제 접촉 재질, 현재 grip)으로 μs_eff, μk_eff를 한 번 계산한다.

- 정지 충격 가능: m*|v_t| ≤ μs_eff*Jn이면 Jt=−m*v_t.
- 그 외: Jt=−min(μk_eff*Jn, m*|v_t|)*normalize(v_t). 접선 속도0은 Jt=0.
- 최종 v_plus=v_minus+(Jn*n+Jt)/m. 즉 법선 속도 제거 후 접선 방향의 실제 마찰만 추가한다. 마찰로 속도 방향을 역전하거나 에너지를 증가시키지 않는다. Jt는 vector이며 지면 접선 평면에서 처리한다.
- 이후 지속 접촉의 gravity·supportedMotion/정지 및 운동마찰·제어력은 현행 그대로 적용. 이미 정착한 경사에서 tan(theta)>μs이면 중력으로 다시 미끄러져야 한다. 마찰 없는 구름이나 임의 고정/정지 timer로 대체 금지.

적용 조건은 공중/지지 상실 이후 실제 지지 가능한 지형·구조물과의 접근 충돌 및 실제 새 지지면의 유의미한 재충돌이다. actual finite swept hit/support geometry와 기존 supporting/landable/normal 계약을 사용한다. 단순히 body.ground 유무 또는 normal.z 임계 하나로 분류하지 말고 actual 착지 경로와 edge/bridge 사례에서 검증한다. 공중 회피/분리 중 속도, routine 지속 접촉 및 삼각 seam, overlap/depenetration 보정에는 신규 충돌 마찰을 중복 적용하지 않는다. 단순 벽면·천장·배우 간 collision 및 projectile 경로는 현재 정상 응답을 유지한다. 지지 가능한 나무/바위/교량 등 실제 정적 고체는 같은 원칙(기존 collision 역할)을 따르되 가짜 지지면은 만들지 않는다.

현재 staticBodyContact와 advanceContacts의 반복 solver 및 standalone stepBody 경로, landRush의 착지 adapter와 AI 이동/도약 착지 예측(실제 소비 경로)을 조사한다. 법선 충격량 함수의 기존 공용 계약을 무조건 바꾸지 말고, 공통 지지면 응답을 한곳에 두고 필요한 모든 실제 착지 경로에서 사용한다. solver iteration마다 같은 Jn을 새 예산으로 재사용하지 않는다. contact/TOI event별로 실제 정상 충격량과 접선 누적 budget을 관리(또는 동등하게 1회 적용)하여 |누적 Jt|≤μ*누적 Jn을 보장하고 다른 contact와의 제약을 함께 만족시킨다. 실제 새 충돌만 새 budget. 접선 속도 역전·에너지 주입·침투/잔여시간 반복을 막고 기존 bounded solve 및 remaining TOI 적분, stable ID/order를 보존한다. 기존 30Hz와 수치 skin/tolerance를 근거 없이 변경하지 않는다.

피해/receipt: 첫 접촉의 specific normal impact energy ε_n=.5*v_n²는 유지하고 기존 39.24/196.2 J/kg 임계 및 HPX damage scale/후속 정상 충돌·kill/공격 귀속 경로를 유지한다. 접선 마찰로 소산된 에너지는 별도 진단(E_t_before−E_t_after≥0)이며 피해에 추가하지 않는다. 실제 궤적 변경에 따라 이후 다른 충돌/피해는 자연스럽게 달라질 수 있다. 한 사건에 damage/land/impact를 중복 발행하지 않으며 모션/카메라/음향의 normal-energy 호환을 유지한다. 시체도 동일 물성·지원면 규칙으로 처리하되 motor/flight off, 기존 비차단 이동과 피해/보상 무효 계약을 보존한다.

### 해석적 기준

수직 낙하 h에서 v=√(2gh), v_n=−v cosθ, v_t=v sinθ. 12m, 60° 건조 rock, 일반 설오 grip=1.30이면 μs_eff=1.30, μk_eff=.936. 기존 v_t≈13.29m/s, horizontal≈6.64m/s, 운동에너지 잔존75%; 신규 v_t≈6.11m/s, horizontal≈3.05m/s, 잔존 약15.8%. 첫 법선 에너지 29.43J/kg 동일, 피해0. tan60°>μs이므로 최초 충돌 이후에도 실제 사면에서 중력으로 미끄러진다. 전체 최종 수평 거리는 유한 사면 길이·하단 normal/재질·후속 충돌 및 자세 제어를 통해 결정되며 이 해석값이 실제 02 정지거리나 모든 경사의 의무 수치라는 뜻이 아니다.

평지의 수직 낙하는 Jt=0이고 피해 동일. 비스듬한 평지 착지에서는 실제 Jn과 재질에 따라 수평 제동을 적용하지만, 이미 접지한 배우에 들어온 평지 수평 넉백(Jn 없는 경우)의 기존 정지거리와 attack budget은 보존한다. 저마찰 재질/약한 법선 입사에서는 접선 속도를 더 유지해야 한다.

## 3. LAND-3 — 최소한의 추가 모델과 모션

우선 위 접촉 모델로 실제 정지거리/체감 문제를 해결한다. 충돌 순간에 모든 수평 속도를 자르거나 추락 높이 기반 임의 감쇠, 일률적 마찰 상향, 무한 정착 force, 고도·지형별 hardcode를 사용하지 않는다. 회전 운동을 넣으면 항상 이동거리가 줄어드는 것은 아니므로 full rigid-body/Ragdoll과 별도 회전 상태/관성 텐서는 이번 범위 밖이다. 실제 반복 접촉 및 인체 변형을 근사하는 제한된 유효 에너지 소산이 필요한 경우에만 비교 근거와 함께 후속 제안한다. 추가 물성 모델을 임의로 도입하지 않는다.

HPX motionState/기존 LandHard, Fall/피격/Death의 정상 연동 및 착지 동작이 실제 속도와 맞는지 확인한다. 기존 승인 클립으로 표현할 수 있으면 재사용한다. 물리 결과에 의해 연출이 선택되며 애니메이션이 권위 위치/속도·hitbox를 이동시키지 않는다. 필요할 때만 작은 자세/착지 연출 수정, 캐릭터 전체 모델/모션 재제작 금지.

## 4. LAND-4 — 집중 기술 검수와 통합

기존 hpx-body/contact-regression/death-contact/hpx-m 및 관련 world/skill 테스트에서 최소 재현 fixture를 확장한다. 새 대형 검수 하네스·전장 순회·반복 촬영 금지. 다음은 변경 관련 필수 확인이다.
- 단일 flat/30/45/60° dry 및 wet/ice, 0에 가까운 normal/tangent, 평지 비스듬한 착지 및 12m→60° 유한 사면→수평 지면. 실제 Jn/Jt/전후 속도/energy를 해석값과 비교, 30/60Hz에서 수렴/유사 결과, 누적 예산·정지/방향·normal damage·seam.
- 최초 02 재현과 같은 조건의 변경 전/후 수평 거리/settle 및 접촉 기록. 하단에서 실제 과도한 미끄러짐이 줄었는지 확인. 급사면 장거리 하강을 임의로 끊지 않으며 미해결 상황을 보고한다. 02 사용자의 정확한 좌표를 모르면 representative fixture와 실플레이 미확인 구분.
- 기존 수평 넉백/공중 steering·비행, 점프/교량 진입·상하 충돌, 휘겸 등의 기존 rush 착지·공격 marker/비용/후속 hit, 배우 pair/다중 접촉/벽 및 projectile 반사·형기혼 J, 사망/시체 낙하 및 비차단, 턴 resolving/review, 저장/재개 중 착지 중복 피해/이동을 선별 회귀. 기존 정량 기준을 바꾸어 PASS를 만들지 않고 새 물리 의도로 바뀌어야 할 이전 접선 기대값만 근거와 함께 갱신한다.
- 저장 데이터의 기존 운동 상태/구 revision은 안전하게 계속 해석한다. 실제 변경이 필요한 경우 좁은 접촉 내부 revision/이행만 사용하고 전역 포맷 변경·강제 위치 스냅 금지. 예측이 새로운 착지 물리와 어긋나는 경우 동일 응답을 공유한다.
- 기술 통과 후 HPX 정본·물성표의 승인/구현 상태와 최소 보고에 기준 SHA, 실제 02/해석 전후 속도·거리·settle/피해, 회귀·한계를 정리. 실제 미술/조작감·게임플레이 수락은 사용자 플레이로 이관. 실제 핵심 기능 결함은 해결한다. 원시 자료는 _local/ 또는 Actions artifact.
- 최신 master에서 병행 MAP-ECO 및 캐릭터/기예 변경 보호, 공식 빌드 및 정상 정식 Pages 통합·발행/부팅 확인. 별도 구판 실행 경로를 만들지 않는다. 문서 승인만으로 구현 완료로 표시하지 않는다.
