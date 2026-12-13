# SFX 1.0 · Coverage Matrix

> npm run audit:sfx 로 생성. 직접 수정하지 않는다. [운영 절차](WORLD_3D_SFX_SOP.ko.md) · [승인 기획](WORLD_3D_SOUND_DESIGN_NOTES.ko.md)

[Phase 2 개발 목록](WORLD_3D_SFX_PHASE2_BACKLOG.ko.md) · 1012행, 활성 64종, 패시브 20종, 장비 52종 / 효과 32종.

기예의 등록된 ID·phase 229쌍. flight를 세 상태로 펼친 뒤 격리 시연에서 해석한 고유 키 178개, 재생 시작 또는 루프 제어 170개. 미시작 M01.hit, M02.hit, M04.hit, M05.burst, M06.hit, M13.hit, O05.hit, S14.burst. 자동 발사는 별도 관측 A01→bow_release, O01→qi_launch, O11→qi_launch, O12→qi_launch.

무음인 시연 엔진에서 발행을 관찰한 뒤 같은 player와 Web Audio 대역으로 재생 제어를 검사했다. 실제 청취나 전 장 연결 수락을 뜻하지 않는다. 발동 조건과 장면별 미확인은 표에 남긴다. 일반음의 / 뒤는 합성 fallback이다.

## 기예 · 경지 4, 충전 0.5 기준의 유효 Recipe

| 대상 | 사건 / phase | 적용 | 현재 원천 · Recipe | 근거 | 진단 / 무음 사유 | 인계 |
| --- | --- | --- | --- | --- | --- | --- |
| A01 평사 · basic | charge / hold / cancel | 입력 시 | bow_charge → bow_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 | — |
| A01 평사 · basic | launch | 조건 성립 시 | bow_release · bow_release / target p3 | 발행→해석→재생 제어 | 개별 | — |
| A01 평사 · basic | hit | 조건 성립 시 | bow_hit · bow_hit / contact p2 | 발행→해석→재생 제어 | 개별 정체성 검토 ×13 | SFX-BOW, SFX-TARGET |
| A01 평사 · basic | block | 조건 성립 시 | arrow_block · arrow_block / contact p2 | 등록/해석만 | 개별 정체성 검토 ×15 | SFX-BOW, SFX-TARGET, SFX-OBS |
| A01 평사 · basic | flight.start/update/stop | 청각 필요 검토 | — | 루프 없음 | 주요 투사체 선별, 군집 대표만 | SFX-AIR |
| A02 관통시 · distance | charge / hold / cancel | 입력 시 | bow_charge → bow_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 | — |
| A02 관통시 · distance | launch | 조건 성립 시 | bow_release · bow.distance / target p3 | 발행→해석→재생 제어 | 개별 정체성 검토 ×3 | SFX-BOW |
| A02 관통시 · distance | hit | 조건 성립 시 | bow_hit · bow_hit / contact p2 | 발행→해석→재생 제어 | 개별 정체성 검토 ×13 | SFX-BOW, SFX-TARGET |
| A02 관통시 · distance | block | 조건 성립 시 | arrow_block · arrow_block / contact p2 | 발행→해석→재생 제어 | 개별 정체성 검토 ×15 | SFX-BOW, SFX-TARGET |
| A02 관통시 · distance | flight.start/update/stop | 청각 필요 검토 | — | 루프 없음 | 주요 투사체 선별, 군집 대표만 | SFX-AIR |
| A02 관통시 · distance | pierce | 조건 성립 시 | — | 동작 pierce | 전용 연결 없음 · 공통음과 대조 | SFX-TARGET |
| A03 연환시 · speed | charge / hold / cancel | 입력 시 | bow_charge → bow_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 | — |
| A03 연환시 · speed | launch | 조건 성립 시 | bow_release · bow.speed / target p3 | 발행→해석→재생 제어 | 개별 정체성 검토 ×3 | SFX-BOW |
| A03 연환시 · speed | hit | 조건 성립 시 | bow_hit · bow_hit / contact p2 | 등록/해석만 | 개별 정체성 검토 ×13 | SFX-BOW, SFX-TARGET, SFX-OBS |
| A03 연환시 · speed | block | 조건 성립 시 | arrow_block · arrow_block / contact p2 | 발행→해석→재생 제어 | 개별 정체성 검토 ×15 | SFX-BOW, SFX-TARGET |
| A03 연환시 · speed | flight.start/update/stop | 청각 필요 검토 | — | 루프 없음 | 주요 투사체 선별, 군집 대표만 | SFX-AIR |
| A03 연환시 · speed | chain | 조건 성립 시 | — | 동작 chainArrow | 전용 연결 없음 · 공통음과 대조 | SFX-AIR |
| A04 산개사 · speed | charge / hold / cancel | 입력 시 | bow_charge → bow_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 | — |
| A04 산개사 · speed | launch | 조건 성립 시 | bow_release · bow.speed / target p3 | 발행→해석→재생 제어 | 개별 정체성 검토 ×3 | SFX-BOW |
| A04 산개사 · speed | hit | 조건 성립 시 | bow_hit · bow_hit / contact p2 | 발행→해석→재생 제어 | 개별 정체성 검토 ×13 | SFX-BOW, SFX-TARGET |
| A04 산개사 · speed | block | 조건 성립 시 | arrow_block · arrow_block / contact p2 | 발행→해석→재생 제어 | 개별 정체성 검토 ×15 | SFX-BOW, SFX-TARGET |
| A04 산개사 · speed | flight.start/update/stop | 청각 필요 검토 | — | 루프 없음 | 주요 투사체 선별, 군집 대표만 | SFX-AIR |
| A05 격퇴시 · speed | charge / hold / cancel | 입력 시 | bow_charge → bow_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 | — |
| A05 격퇴시 · speed | launch | 조건 성립 시 | bow_release · bow.A05 / target p3 | 발행→해석→재생 제어 | 개별 | — |
| A05 격퇴시 · speed | hit | 조건 성립 시 | bow_hit · bow_hit / contact p2 | 발행→해석→재생 제어 | 개별 | SFX-TARGET |
| A05 격퇴시 · speed | block | 조건 성립 시 | arrow_block · arrow_block / contact p2 | 등록/해석만 | 개별 정체성 검토 ×15 | SFX-BOW, SFX-TARGET, SFX-OBS |
| A05 격퇴시 · speed | flight.start/update/stop | 청각 필요 검토 | — | 루프 없음 | 주요 투사체 선별, 군집 대표만 | SFX-AIR |
| A06 회기시 · distance | charge / hold / cancel | 입력 시 | bow_charge → bow_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 | — |
| A06 회기시 · distance | launch | 조건 성립 시 | bow_release · bow.distance / target p3 | 발행→해석→재생 제어 | 개별 정체성 검토 ×3 | SFX-BOW |
| A06 회기시 · distance | hit | 조건 성립 시 | bow_hit · bow_hit / contact p2 | 발행→해석→재생 제어 | 개별 정체성 검토 ×13 | SFX-BOW, SFX-TARGET |
| A06 회기시 · distance | block | 조건 성립 시 | arrow_block · arrow_block / contact p2 | 등록/해석만 | 개별 정체성 검토 ×15 | SFX-BOW, SFX-TARGET, SFX-OBS |
| A06 회기시 · distance | flight.start/update/stop | 청각 필요 검토 | — | 루프 없음 | 주요 투사체 선별, 군집 대표만 | SFX-AIR |
| A06 회기시 · distance | recover | 조건 성립 시 | — | 동작 recoveryArrow | 전용 연결 없음 · 공통음과 대조 | SFX-BOW |
| A07 쇄암시 · speed | charge / hold / cancel | 입력 시 | bow_charge → bow_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 | — |
| A07 쇄암시 · speed | launch | 조건 성립 시 | bow_release · bow.A07 / target p3 | 발행→해석→재생 제어 | 개별 | — |
| A07 쇄암시 · speed | hit | 조건 성립 시 | bow_hit · bow_hit / contact p2 | 발행→해석→재생 제어 | 개별 | SFX-TARGET |
| A07 쇄암시 · speed | block | 조건 성립 시 | arrow_block · arrow_block / contact p2 | 등록/해석만 | 개별 정체성 검토 ×15 | SFX-BOW, SFX-TARGET, SFX-OBS |
| A07 쇄암시 · speed | terrain-break | 조건 성립 시 | rock_impact · rock_impact / cast p2 | 등록/해석만 | 다른 사건 동일 음색 ×2 | SFX-OBS |
| A07 쇄암시 · speed | flight.start/update/stop | 청각 필요 검토 | — | 루프 없음 | 주요 투사체 선별, 군집 대표만 | SFX-AIR |
| A08 철화 · speed | charge / hold / cancel | 입력 시 | bow_charge → bow_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 | — |
| A08 철화 · speed | launch | 조건 성립 시 | bow_release · bow.speed / target p3 | 발행→해석→재생 제어 | 개별 정체성 검토 ×3 | SFX-BOW |
| A08 철화 · speed | hit | 조건 성립 시 | bow_hit · bow_hit / contact p2 | 발행→해석→재생 제어 | 개별 정체성 검토 ×13 | SFX-BOW, SFX-TARGET |
| A08 철화 · speed | block | 조건 성립 시 | arrow_block · arrow_block / contact p2 | 등록/해석만 | 개별 정체성 검토 ×15 | SFX-BOW, SFX-TARGET, SFX-OBS |
| A08 철화 · speed | flight.start/update/stop | 청각 필요 검토 | — | 루프 없음 | 주요 투사체 선별, 군집 대표만 | SFX-AIR |
| A08 철화 · speed | split | 조건 성립 시 | — | 동작 ironFlower | 전용 연결 없음 · 공통음과 대조 | SFX-AIR |
| A09 전로시 · drop | charge / hold / cancel | 입력 시 | bow_charge → bow_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 | — |
| A09 전로시 · drop | launch | 조건 성립 시 | bow_release · bow.drop / target p3 | 발행→해석→재생 제어 | 개별 정체성 검토 ×4 | SFX-BOW |
| A09 전로시 · drop | hit | 조건 성립 시 | bow_hit · bow_hit / contact p2 | 발행→해석→재생 제어 | 개별 정체성 검토 ×13 | SFX-BOW, SFX-TARGET |
| A09 전로시 · drop | block | 조건 성립 시 | arrow_block · arrow_block / contact p2 | 등록/해석만 | 개별 정체성 검토 ×15 | SFX-BOW, SFX-TARGET, SFX-OBS |
| A09 전로시 · drop | flight.start | 조건 성립 시 | bow_charge_loop · arrow.air / loop p1 | 발행→해석→재생 제어 | 곡사 마찰 1개 ×2 | — |
| A09 전로시 · drop | flight.update | 조건 성립 시 | bow_charge_loop · arrow.air / loop p1 | 발행→해석→재생 제어 | 곡사 마찰 1개 ×2 | — |
| A09 전로시 · drop | flight.stop | 조건 성립 시 | bow_charge_loop · arrow.air / loop p1 | 발행→해석→재생 제어 | 곡사 마찰 1개 ×2 | — |
| A09 전로시 · drop | turn | 조건 성립 시 | — | 동작 turnArrow | 전용 연결 없음 · 공통음과 대조 | SFX-AIR |
| A10 정심 · distance | charge / hold / cancel | 입력 시 | bow_charge → bow_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 | — |
| A10 정심 · distance | status | 조건 성립 시 | qi_launch · focus / cast p2 | 발행→해석→재생 제어 | 개별 | SFX-BOW |
| A10 정심 · distance | flight.start/update/stop | 비해당 | — | 루프 없음 | 이동체 루프 대상 외 | — |
| A11 급락시 · drop | charge / hold / cancel | 입력 시 | bow_charge → bow_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 | — |
| A11 급락시 · drop | launch | 조건 성립 시 | bow_release · bow.A11 / target p3 | 발행→해석→재생 제어 | 개별 | — |
| A11 급락시 · drop | hit | 조건 성립 시 | bow_hit · bow_hit / contact p2 | 발행→해석→재생 제어 | 개별 정체성 검토 ×13 | SFX-BOW, SFX-TARGET |
| A11 급락시 · drop | block | 조건 성립 시 | arrow_block · arrow_block / contact p2 | 등록/해석만 | 개별 정체성 검토 ×15 | SFX-BOW, SFX-TARGET, SFX-OBS |
| A11 급락시 · drop | flight.start | 조건 성립 시 | bow_charge_loop · arrow.air / loop p1 | 발행→해석→재생 제어 | 곡사 마찰 1개 ×2 | — |
| A11 급락시 · drop | flight.update | 조건 성립 시 | bow_charge_loop · arrow.air / loop p1 | 발행→해석→재생 제어 | 곡사 마찰 1개 ×2 | — |
| A11 급락시 · drop | flight.stop | 조건 성립 시 | bow_charge_loop · arrow.air / loop p1 | 발행→해석→재생 제어 | 곡사 마찰 1개 ×2 | — |
| A11 급락시 · drop | accelerate | 조건 성립 시 | — | 동작 dropArrow | 전용 연결 없음 · 공통음과 대조 | SFX-AIR |
| A12 귀환시 · drop | charge / hold / cancel | 입력 시 | bow_charge → bow_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 | — |
| A12 귀환시 · drop | launch | 조건 성립 시 | bow_release · bow.drop / target p3 | 발행→해석→재생 제어 | 개별 정체성 검토 ×4 | SFX-BOW |
| A12 귀환시 · drop | hit | 조건 성립 시 | bow_hit · bow_hit / contact p2 | 발행→해석→재생 제어 | 개별 정체성 검토 ×13 | SFX-BOW, SFX-TARGET |
| A12 귀환시 · drop | block | 조건 성립 시 | arrow_block · arrow_block / contact p2 | 발행→해석→재생 제어 | 개별 정체성 검토 ×15 | SFX-BOW, SFX-TARGET |
| A12 귀환시 · drop | flight.start/update/stop | 청각 필요 검토 | — | 루프 없음 | 주요 투사체 선별, 군집 대표만 | SFX-AIR |
| A12 귀환시 · drop | return | 조건 성립 시 | — | 동작 return | 전용 연결 없음 · 공통음과 대조 | SFX-AIR |
| A13 추혼시 · drop | charge / hold / cancel | 입력 시 | bow_charge → bow_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 | — |
| A13 추혼시 · drop | launch | 조건 성립 시 | bow_release · bow.drop / target p3 | 발행→해석→재생 제어 | 개별 정체성 검토 ×4 | SFX-BOW |
| A13 추혼시 · drop | hit | 조건 성립 시 | bow_hit · bow_hit / contact p2 | 발행→해석→재생 제어 | 개별 정체성 검토 ×13 | SFX-BOW, SFX-TARGET |
| A13 추혼시 · drop | block | 조건 성립 시 | arrow_block · arrow_block / contact p2 | 등록/해석만 | 개별 정체성 검토 ×15 | SFX-BOW, SFX-TARGET, SFX-OBS |
| A13 추혼시 · drop | flight.start/update/stop | 청각 필요 검토 | — | 루프 없음 | 주요 투사체 선별, 군집 대표만 | SFX-AIR |
| A14 급소시 · distance | charge / hold / cancel | 입력 시 | bow_charge → bow_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 | — |
| A14 급소시 · distance | launch | 조건 성립 시 | bow_release · bow.A14 / target p3 | 발행→해석→재생 제어 | 개별 | — |
| A14 급소시 · distance | hit | 조건 성립 시 | bow_hit · bow_hit / contact p2 | 발행→해석→재생 제어 | 개별 정체성 검토 ×13 | SFX-BOW, SFX-TARGET |
| A14 급소시 · distance | block | 조건 성립 시 | arrow_block · arrow_block / contact p2 | 등록/해석만 | 개별 정체성 검토 ×15 | SFX-BOW, SFX-TARGET, SFX-OBS |
| A14 급소시 · distance | flight.start/update/stop | 청각 필요 검토 | — | 루프 없음 | 주요 투사체 선별, 군집 대표만 | SFX-AIR |
| A15 칠성추혼 · drop | charge / hold / cancel | 입력 시 | bow_charge → bow_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 | — |
| A15 칠성추혼 · drop | launch | 조건 성립 시 | bow_release · bow.drop / target p3 | 발행→해석→재생 제어 | 개별 정체성 검토 ×4 | SFX-BOW |
| A15 칠성추혼 · drop | hit | 조건 성립 시 | bow_hit · bow_hit / contact p2 | 발행→해석→재생 제어 | 개별 정체성 검토 ×13 | SFX-BOW, SFX-TARGET |
| A15 칠성추혼 · drop | block | 조건 성립 시 | arrow_block · arrow_block / contact p2 | 발행→해석→재생 제어 | 개별 정체성 검토 ×15 | SFX-BOW, SFX-TARGET |
| A15 칠성추혼 · drop | split | 조건 성립 시 | synth:split · arrow.split / cast p2 | 발행→해석→재생 제어 | 개별 | — |
| A15 칠성추혼 · drop | flight.start/update/stop | 청각 필요 검토 | — | 루프 없음 | 주요 투사체 선별, 군집 대표만 | SFX-AIR |
| A99 절명시 · distance | charge / hold / cancel | 입력 시 | bow_charge → bow_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 | — |
| A99 절명시 · distance | launch | 조건 성립 시 | bow_release · bow.distance / target p3 | 발행→해석→재생 제어 | 개별 정체성 검토 ×3 | SFX-BOW |
| A99 절명시 · distance | hit | 조건 성립 시 | bow_hit · bow_hit / contact p2 | 발행→해석→재생 제어 | 개별 정체성 검토 ×13 | SFX-BOW, SFX-TARGET |
| A99 절명시 · distance | block | 조건 성립 시 | arrow_block · arrow_block / contact p2 | 등록/해석만 | 개별 정체성 검토 ×15 | SFX-BOW, SFX-TARGET, SFX-OBS |
| A99 절명시 · distance | flight.start/update/stop | 청각 필요 검토 | — | 루프 없음 | 주요 투사체 선별, 군집 대표만 | SFX-AIR |
| A99 절명시 · distance | execute | 조건 성립 시 | — | 동작 executeArrow | 전용 연결 없음 · 공통음과 대조 | SFX-BOW |
| M01 기파 · wave | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 · 기/검/혼 공용 | SFX-CHARGE |
| M01 기파 · wave | launch | 조건 성립 시 | qi_launch · qi_launch / target p3 | 발행→해석→재생 제어 | 개별 정체성 검토 ×11 | SFX-QI |
| M01 기파 · wave | hit | 조건 성립 시 | qi_hit · qi_hit / contact p2 | 발행→해석, 개별 시작 없음 | 다른 사건 동일 음색 ×12 · 동시 접촉 병합 | SFX-QI, SFX-TARGET |
| M01 기파 · wave | burst | 조건 성립 시 | qi_hit · qi_hit / cast p2 | 발행→해석→재생 제어 | 다른 사건 동일 음색 ×12 · 동시 접촉 병합 | SFX-QI, SFX-TARGET |
| M01 기파 · wave | reflect | 조건 성립 시 | qi_hit · qi_reflect / contact p2 | 등록/해석만 | 개별 정체성 검토 ×11 | SFX-QI, SFX-OBS |
| M01 기파 · wave | block | 조건 성립 시 | qi_hit · qi_block / contact p2 | 등록/해석만 | 개별 정체성 검토 ×11 | SFX-QI, SFX-TARGET, SFX-OBS |
| M01 기파 · wave | flight.start/update/stop | 청각 필요 검토 | — | 루프 없음 | 주요 투사체 선별, 군집 대표만 | SFX-AIR |
| M02 빙호 · gourd | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 · 기/검/혼 공용 | SFX-CHARGE |
| M02 빙호 · gourd | launch | 조건 성립 시 | gourd_throw · gourd_throw / target p3 | 발행→해석→재생 제어 | 개별 정체성 검토 ×5 | SFX-JAR |
| M02 빙호 · gourd | hit | 조건 성립 시 | ice_hit · ice_hit / single p3 | 발행→해석, 개별 시작 없음 | 본체 1회 ×2 · 시그니처 병합 | — |
| M02 빙호 · gourd | burst | 조건 성립 시 | ice_hit · ice_hit / single p3 | 발행→해석→재생 제어 | 본체 1회 ×2 · 시그니처 병합 | — |
| M02 빙호 · gourd | block | 조건 성립 시 | qi_hit · qi_block / contact p2 | 발행→해석→재생 제어 | 개별 정체성 검토 ×11 | SFX-JAR, SFX-TARGET |
| M02 빙호 · gourd | reflect | 조건 성립 시 | qi_hit · qi_reflect / contact p2 | 등록/해석만 | 개별 정체성 검토 ×11 | SFX-JAR, SFX-OBS |
| M02 빙호 · gourd | flight.start/update/stop | 청각 필요 검토 | — | 루프 없음 | 주요 투사체 선별, 군집 대표만 | SFX-AIR |
| M02 빙호 · gourd | detonate | 조건 성립 시 | — | 동작 gourdIce | 전용 연결 없음 · 공통음과 대조 | SFX-JAR |
| M03 원호파 · wave | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 · 기/검/혼 공용 | SFX-CHARGE |
| M03 원호파 · wave | launch | 조건 성립 시 | qi_launch · qi_launch / target p3 | 발행→해석→재생 제어 | 개별 정체성 검토 ×11 | SFX-QI |
| M03 원호파 · wave | hit | 조건 성립 시 | qi_hit · qi_hit / contact p2 | 발행→해석→재생 제어 | 다른 사건 동일 음색 ×12 | SFX-QI, SFX-TARGET |
| M03 원호파 · wave | burst | 조건 성립 시 | qi_hit · qi_hit / cast p2 | 발행→해석→재생 제어 | 다른 사건 동일 음색 ×12 | SFX-QI, SFX-TARGET |
| M03 원호파 · wave | reflect | 조건 성립 시 | qi_hit · qi_reflect / contact p2 | 등록/해석만 | 개별 정체성 검토 ×11 | SFX-QI, SFX-OBS |
| M03 원호파 · wave | block | 조건 성립 시 | qi_hit · qi_block / contact p2 | 등록/해석만 | 개별 정체성 검토 ×11 | SFX-QI, SFX-TARGET, SFX-OBS |
| M03 원호파 · wave | flight.start/update/stop | 청각 필요 검토 | — | 루프 없음 | 주요 투사체 선별, 군집 대표만 | SFX-AIR |
| M04 뇌호 · gourd | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 · 기/검/혼 공용 | SFX-CHARGE |
| M04 뇌호 · gourd | launch | 조건 성립 시 | gourd_throw · gourd_throw / target p3 | 발행→해석→재생 제어 | 개별 정체성 검토 ×5 | SFX-JAR |
| M04 뇌호 · gourd | hit | 조건 성립 시 | thunder_hit · thunder_hit / single p3 | 발행→해석, 개별 시작 없음 | 본체 1회 ×2 · 시그니처 병합 | — |
| M04 뇌호 · gourd | burst | 조건 성립 시 | thunder_hit · thunder_hit / single p3 | 발행→해석→재생 제어 | 본체 1회 ×2 · 시그니처 병합 | — |
| M04 뇌호 · gourd | block | 조건 성립 시 | qi_hit · qi_block / contact p2 | 등록/해석만 | 개별 정체성 검토 ×11 | SFX-JAR, SFX-TARGET, SFX-OBS |
| M04 뇌호 · gourd | reflect | 조건 성립 시 | qi_hit · qi_reflect / contact p2 | 등록/해석만 | 개별 정체성 검토 ×11 | SFX-JAR, SFX-OBS |
| M04 뇌호 · gourd | flight.start/update/stop | 청각 필요 검토 | — | 루프 없음 | 주요 투사체 선별, 군집 대표만 | SFX-AIR |
| M05 천뢰호 · gourd | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 · 기/검/혼 공용 | SFX-CHARGE |
| M05 천뢰호 · gourd | launch | 조건 성립 시 | gourd_throw · gourd_throw / target p3 | 발행→해석→재생 제어 | 개별 정체성 검토 ×5 | SFX-JAR |
| M05 천뢰호 · gourd | hit | 조건 성립 시 | cheonroe_thunder · cheonroe_thunder / single p3 | 발행→해석→재생 제어 | 본체 1회 ×2 · 시그니처 병합 | — |
| M05 천뢰호 · gourd | burst | 조건 성립 시 | cheonroe_thunder · cheonroe_thunder / single p3 | 발행→해석, 개별 시작 없음 | 본체 1회 ×2 · 시그니처 병합 | — |
| M05 천뢰호 · gourd | block | 조건 성립 시 | qi_hit · qi_block / contact p2 | 등록/해석만 | 개별 정체성 검토 ×11 | SFX-JAR, SFX-TARGET, SFX-OBS |
| M05 천뢰호 · gourd | reflect | 조건 성립 시 | qi_hit · qi_reflect / contact p2 | 등록/해석만 | 개별 정체성 검토 ×11 | SFX-JAR, SFX-OBS |
| M05 천뢰호 · gourd | flight.start/update/stop | 청각 필요 검토 | — | 루프 없음 | 주요 투사체 선별, 군집 대표만 | SFX-AIR |
| M05 천뢰호 · gourd | strike | 조건 성립 시 | — | 동작 gourdSky | 전용 연결 없음 · 공통음과 대조 | SFX-JAR |
| M06 화호 · gourd | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 · 기/검/혼 공용 | SFX-CHARGE |
| M06 화호 · gourd | launch | 조건 성립 시 | gourd_throw · gourd_throw / target p3 | 발행→해석→재생 제어 | 개별 정체성 검토 ×5 | SFX-JAR |
| M06 화호 · gourd | hit | 조건 성립 시 | fire_hit · fire_hit / single p3 | 발행→해석, 개별 시작 없음 | 본체 1회 ×2 · 시그니처 병합 | SFX-JAR |
| M06 화호 · gourd | burst | 조건 성립 시 | fire_hit · fire_hit / single p3 | 발행→해석→재생 제어 | 본체 1회 ×2 · 시그니처 병합 | SFX-JAR |
| M06 화호 · gourd | block | 조건 성립 시 | qi_hit · qi_block / contact p2 | 발행→해석→재생 제어 | 개별 정체성 검토 ×11 | SFX-JAR, SFX-TARGET |
| M06 화호 · gourd | reflect | 조건 성립 시 | qi_hit · qi_reflect / contact p2 | 등록/해석만 | 개별 정체성 검토 ×11 | SFX-JAR, SFX-OBS |
| M06 화호 · gourd | flight.start/update/stop | 청각 필요 검토 | — | 루프 없음 | 주요 투사체 선별, 군집 대표만 | SFX-AIR |
| M07 파진목 · stake | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 · 기/검/혼 공용 | SFX-CHARGE |
| M07 파진목 · stake | launch | 조건 성립 시 | qi_launch · qi_launch / target p3 | 발행→해석→재생 제어 | 개별 정체성 검토 ×11 | SFX-QI |
| M07 파진목 · stake | plant | 조건 성립 시 | stake_plant · stake_plant / cast p2 | 발행→해석→재생 제어 | 같은 동작/물성 ×5 | — |
| M07 파진목 · stake | trigger | 조건 성립 시 | stake_trigger · stake_trigger / target p2 | 발행→해석→재생 제어 | 개별 정체성 검토 ×3 | SFX-QI |
| M07 파진목 · stake | block | 의도적 무음 | — | 발행→무음 | 설치 접촉은 plant가 담당 | — |
| M07 파진목 · stake | hit | 의도적 무음 | — | 발행→무음 | 진목 본체는 trigger 한 번 | — |
| M07 파진목 · stake | burst | 의도적 무음 | — | 정책 | 진목 본체는 trigger 한 번 | — |
| M07 파진목 · stake | flight.start/update/stop | 청각 필요 검토 | — | 루프 없음 | 주요 투사체 선별, 군집 대표만 | SFX-AIR |
| M08 유인진목 · stake | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 · 기/검/혼 공용 | SFX-CHARGE |
| M08 유인진목 · stake | launch | 조건 성립 시 | qi_launch · qi_launch / target p3 | 발행→해석→재생 제어 | 개별 정체성 검토 ×11 | SFX-QI |
| M08 유인진목 · stake | plant | 조건 성립 시 | stake_plant · stake_plant / cast p2 | 발행→해석→재생 제어 | 같은 동작/물성 ×5 | — |
| M08 유인진목 · stake | trigger | 조건 성립 시 | stake_trigger · stake_trigger / target p2 | 발행→해석→재생 제어 | 개별 정체성 검토 ×3 | SFX-QI |
| M08 유인진목 · stake | block | 의도적 무음 | — | 발행→무음 | 설치 접촉은 plant가 담당 | — |
| M08 유인진목 · stake | hit | 의도적 무음 | — | 발행→무음 | 진목 본체는 trigger 한 번 | — |
| M08 유인진목 · stake | burst | 의도적 무음 | — | 정책 | 진목 본체는 trigger 한 번 | — |
| M08 유인진목 · stake | flight.start/update/stop | 청각 필요 검토 | — | 루프 없음 | 주요 투사체 선별, 군집 대표만 | SFX-AIR |
| M09 축지진목 · stake | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 · 기/검/혼 공용 | SFX-CHARGE |
| M09 축지진목 · stake | launch | 조건 성립 시 | qi_launch · qi_launch / target p3 | 발행→해석→재생 제어 | 개별 정체성 검토 ×11 | SFX-QI |
| M09 축지진목 · stake | plant | 조건 성립 시 | stake_plant · stake_plant / cast p2 | 발행→해석→재생 제어 | 같은 동작/물성 ×5 | — |
| M09 축지진목 · stake | gate-depart | 조건 성립 시 | gate_depart · gate_depart / cast p2 | 발행→해석→재생 제어 | 개별 | — |
| M09 축지진목 · stake | gate-arrive | 조건 성립 시 | gate_arrive · gate_arrive / cast p2 | 발행→해석→재생 제어 | 개별 | — |
| M09 축지진목 · stake | block | 의도적 무음 | — | 발행→무음 | 설치 접촉은 plant가 담당 | — |
| M09 축지진목 · stake | hit | 의도적 무음 | — | 정책 | 진목 본체는 trigger 한 번 | — |
| M09 축지진목 · stake | burst | 의도적 무음 | — | 정책 | 진목 본체는 trigger 한 번 | — |
| M09 축지진목 · stake | flight.start/update/stop | 청각 필요 검토 | — | 루프 없음 | 주요 투사체 선별, 군집 대표만 | SFX-AIR |
| M10 회생진목 · stake | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 · 기/검/혼 공용 | SFX-CHARGE |
| M10 회생진목 · stake | launch | 조건 성립 시 | qi_launch · qi_launch / target p3 | 발행→해석→재생 제어 | 개별 정체성 검토 ×11 | SFX-QI |
| M10 회생진목 · stake | plant | 조건 성립 시 | stake_plant · stake_plant / cast p2 | 발행→해석→재생 제어 | 같은 동작/물성 ×5 | — |
| M10 회생진목 · stake | heal | 조건 성립 시 | heal · heal / target p2 | 발행→해석→재생 제어 | 같은 동작/물성 ×2 | — |
| M10 회생진목 · stake | block | 의도적 무음 | — | 발행→무음 | 설치 접촉은 plant가 담당 | — |
| M10 회생진목 · stake | hit | 의도적 무음 | — | 정책 | 진목 본체는 trigger 한 번 | — |
| M10 회생진목 · stake | burst | 의도적 무음 | — | 정책 | 진목 본체는 trigger 한 번 | — |
| M10 회생진목 · stake | flight.start/update/stop | 청각 필요 검토 | — | 루프 없음 | 주요 투사체 선별, 군집 대표만 | SFX-AIR |
| M11 반탄파 · wave | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 · 기/검/혼 공용 | SFX-CHARGE |
| M11 반탄파 · wave | launch | 조건 성립 시 | qi_launch · qi_launch / target p3 | 발행→해석→재생 제어 | 개별 정체성 검토 ×11 | SFX-QI |
| M11 반탄파 · wave | hit | 조건 성립 시 | qi_hit · qi_hit / contact p2 | 등록/해석만 | 다른 사건 동일 음색 ×12 | SFX-QI, SFX-TARGET, SFX-OBS |
| M11 반탄파 · wave | burst | 조건 성립 시 | qi_hit · qi_hit / cast p2 | 등록/해석만 | 다른 사건 동일 음색 ×12 | SFX-QI, SFX-TARGET, SFX-OBS |
| M11 반탄파 · wave | reflect | 조건 성립 시 | qi_hit · qi_reflect / contact p2 | 발행→해석→재생 제어 | 개별 정체성 검토 ×11 | SFX-QI |
| M11 반탄파 · wave | block | 조건 성립 시 | qi_hit · qi_block / contact p2 | 등록/해석만 | 개별 정체성 검토 ×11 | SFX-QI, SFX-TARGET, SFX-OBS |
| M11 반탄파 · wave | flight.start/update/stop | 청각 필요 검토 | — | 루프 없음 | 주요 투사체 선별, 군집 대표만 | SFX-AIR |
| M12 삼재파 · wave | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 · 기/검/혼 공용 | SFX-CHARGE |
| M12 삼재파 · wave | launch | 조건 성립 시 | qi_launch · qi_launch / target p3 | 발행→해석→재생 제어 | 개별 정체성 검토 ×11 | SFX-QI |
| M12 삼재파 · wave | hit | 조건 성립 시 | qi_hit · qi_hit / contact p2 | 발행→해석→재생 제어 | 다른 사건 동일 음색 ×12 | SFX-QI, SFX-TARGET |
| M12 삼재파 · wave | burst | 조건 성립 시 | qi_hit · qi_hit / cast p2 | 발행→해석→재생 제어 | 다른 사건 동일 음색 ×12 | SFX-QI, SFX-TARGET |
| M12 삼재파 · wave | reflect | 조건 성립 시 | qi_hit · qi_reflect / contact p2 | 등록/해석만 | 개별 정체성 검토 ×11 | SFX-QI, SFX-OBS |
| M12 삼재파 · wave | block | 조건 성립 시 | qi_hit · qi_block / contact p2 | 등록/해석만 | 개별 정체성 검토 ×11 | SFX-QI, SFX-TARGET, SFX-OBS |
| M12 삼재파 · wave | flight.start/update/stop | 청각 필요 검토 | — | 루프 없음 | 주요 투사체 선별, 군집 대표만 | SFX-AIR |
| M13 연폭호 · gourd | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 · 기/검/혼 공용 | SFX-CHARGE |
| M13 연폭호 · gourd | launch | 조건 성립 시 | gourd_throw · gourd_throw / target p3 | 발행→해석→재생 제어 | 개별 정체성 검토 ×5 | SFX-JAR |
| M13 연폭호 · gourd | hit | 조건 성립 시 | fire_hit · chain_fire / single p3 | 발행→해석, 개별 시작 없음 | 본체 1회 ×2 · 시그니처 병합 | SFX-JAR |
| M13 연폭호 · gourd | burst | 조건 성립 시 | fire_hit · chain_fire / single p3 | 발행→해석→재생 제어 | 본체 1회 ×2 · 시그니처 병합 | SFX-JAR |
| M13 연폭호 · gourd | block | 조건 성립 시 | qi_hit · qi_block / contact p2 | 발행→해석→재생 제어 | 개별 정체성 검토 ×11 | SFX-JAR, SFX-TARGET |
| M13 연폭호 · gourd | reflect | 조건 성립 시 | qi_hit · qi_reflect / contact p2 | 등록/해석만 | 개별 정체성 검토 ×11 | SFX-JAR, SFX-OBS |
| M13 연폭호 · gourd | flight.start/update/stop | 청각 필요 검토 | — | 루프 없음 | 주요 투사체 선별, 군집 대표만 | SFX-AIR |
| M13 연폭호 · gourd | chain | 조건 성립 시 | — | 동작 gourdBurst | 전용 연결 없음 · 공통음과 대조 | SFX-AIR |
| M14 동심파 · wave | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 · 기/검/혼 공용 | SFX-CHARGE |
| M14 동심파 · wave | launch | 조건 성립 시 | qi_launch · qi_launch / target p3 | 발행→해석→재생 제어 | 개별 정체성 검토 ×11 | SFX-QI |
| M14 동심파 · wave | hit | 조건 성립 시 | qi_hit · qi_hit / contact p2 | 발행→해석→재생 제어 | 다른 사건 동일 음색 ×12 | SFX-QI, SFX-TARGET |
| M14 동심파 · wave | burst | 조건 성립 시 | qi_hit · qi_hit / cast p2 | 발행→해석→재생 제어 | 다른 사건 동일 음색 ×12 | SFX-QI, SFX-TARGET |
| M14 동심파 · wave | reflect | 조건 성립 시 | qi_hit · qi_reflect / contact p2 | 등록/해석만 | 개별 정체성 검토 ×11 | SFX-QI, SFX-OBS |
| M14 동심파 · wave | block | 조건 성립 시 | qi_hit · qi_block / contact p2 | 등록/해석만 | 개별 정체성 검토 ×11 | SFX-QI, SFX-TARGET, SFX-OBS |
| M14 동심파 · wave | flight.start/update/stop | 비해당 | — | 루프 없음 | 이동체 루프 대상 외 | — |
| M15 팔괘파 · wave | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 · 기/검/혼 공용 | SFX-CHARGE |
| M15 팔괘파 · wave | launch | 조건 성립 시 | qi_launch · qi_launch / target p3 | 발행→해석→재생 제어 | 개별 정체성 검토 ×11 | SFX-QI |
| M15 팔괘파 · wave | hit | 조건 성립 시 | qi_hit · qi_hit / contact p2 | 발행→해석→재생 제어 | 다른 사건 동일 음색 ×12 | SFX-QI, SFX-TARGET |
| M15 팔괘파 · wave | burst | 조건 성립 시 | qi_hit · qi_hit / cast p2 | 발행→해석→재생 제어 | 다른 사건 동일 음색 ×12 | SFX-QI, SFX-TARGET |
| M15 팔괘파 · wave | reflect | 조건 성립 시 | qi_hit · qi_reflect / contact p2 | 등록/해석만 | 개별 정체성 검토 ×11 | SFX-QI, SFX-OBS |
| M15 팔괘파 · wave | block | 조건 성립 시 | qi_hit · qi_block / contact p2 | 등록/해석만 | 개별 정체성 검토 ×11 | SFX-QI, SFX-TARGET, SFX-OBS |
| M15 팔괘파 · wave | flight.start/update/stop | 청각 필요 검토 | — | 루프 없음 | 주요 투사체 선별, 군집 대표만 | SFX-AIR |
| M99 오방봉진 · stake | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 · 기/검/혼 공용 | SFX-CHARGE |
| M99 오방봉진 · stake | launch | 조건 성립 시 | qi_launch · qi_launch / target p3 | 발행→해석→재생 제어 | 개별 정체성 검토 ×11 | SFX-QI |
| M99 오방봉진 · stake | plant | 조건 성립 시 | stake_plant · stake_plant / cast p2 | 발행→해석→재생 제어 | 같은 동작/물성 ×5 | — |
| M99 오방봉진 · stake | trigger | 조건 성립 시 | stake_trigger · stake_trigger / target p2 | 발행→해석→재생 제어 | 개별 정체성 검토 ×3 | SFX-QI |
| M99 오방봉진 · stake | block | 의도적 무음 | — | 발행→무음 | 설치 접촉은 plant가 담당 | — |
| M99 오방봉진 · stake | hit | 의도적 무음 | — | 발행→무음 | 진목 본체는 trigger 한 번 | — |
| M99 오방봉진 · stake | burst | 의도적 무음 | — | 정책 | 진목 본체는 trigger 한 번 | — |
| M99 오방봉진 · stake | flight.start/update/stop | 청각 필요 검토 | — | 루프 없음 | 주요 투사체 선별, 군집 대표만 | SFX-AIR |
| O01 혼령탄 · spirit | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 · 기/검/혼 공용 | SFX-CHARGE |
| O01 혼령탄 · spirit | launch | 조건 성립 시 | sodan_release · sodan_release / single p4 | 발행→해석→재생 제어 | 방울 고정 ×16 · 시그니처 병합 | — |
| O01 혼령탄 · spirit | hit | 조건 성립 시 | spirit_hit · spirit_hit / contact p2 | 발행→해석→재생 제어 | 다른 사건 동일 음색 ×23 · 동시 접촉 병합 | SFX-SPIRIT, SFX-TARGET |
| O01 혼령탄 · spirit | block | 조건 성립 시 | spirit_hit · spirit_block / contact p2 | 등록/해석만 | 개별 정체성 검토 ×16 | SFX-SPIRIT, SFX-TARGET, SFX-OBS |
| O01 혼령탄 · spirit | burst | 조건 성립 시 | spirit_hit · spirit_hit / cast p2 | 발행→해석→재생 제어 | 다른 사건 동일 음색 ×23 · 동시 접촉 병합 | SFX-SPIRIT, SFX-TARGET |
| O01 혼령탄 · spirit | flight.start/update/stop | 청각 필요 검토 | — | 루프 없음 | 주요 투사체 선별, 군집 대표만 | SFX-AIR |
| O02 투과령 · spirit | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 · 기/검/혼 공용 | SFX-CHARGE |
| O02 투과령 · spirit | launch | 조건 성립 시 | sodan_release · sodan_release / single p4 | 발행→해석→재생 제어 | 방울 고정 ×16 · 시그니처 병합 | — |
| O02 투과령 · spirit | hit | 조건 성립 시 | spirit_hit · spirit_hit / contact p2 | 등록/해석만 | 다른 사건 동일 음색 ×23 · 동시 접촉 병합 | SFX-SPIRIT, SFX-TARGET, SFX-OBS |
| O02 투과령 · spirit | block | 조건 성립 시 | spirit_hit · spirit_block / contact p2 | 등록/해석만 | 개별 정체성 검토 ×16 | SFX-SPIRIT, SFX-TARGET, SFX-OBS |
| O02 투과령 · spirit | burst | 조건 성립 시 | spirit_hit · spirit_hit / cast p2 | 발행→해석→재생 제어 | 다른 사건 동일 음색 ×23 · 동시 접촉 병합 | SFX-SPIRIT, SFX-TARGET |
| O02 투과령 · spirit | flight.start/update/stop | 청각 필요 검토 | — | 루프 없음 | 주요 투사체 선별, 군집 대표만 | SFX-AIR |
| O02 투과령 · spirit | pierce | 조건 성립 시 | — | 동작 phaseWraith | 전용 연결 없음 · 공통음과 대조 | SFX-TARGET |
| O03 역천령 · spirit | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 · 기/검/혼 공용 | SFX-CHARGE |
| O03 역천령 · spirit | launch | 조건 성립 시 | sodan_release · sodan_release / single p4 | 발행→해석→재생 제어 | 방울 고정 ×16 · 시그니처 병합 | — |
| O03 역천령 · spirit | hit | 조건 성립 시 | spirit_hit · spirit_hit / contact p2 | 발행→해석→재생 제어 | 다른 사건 동일 음색 ×23 · 동시 접촉 병합 | SFX-SPIRIT, SFX-TARGET |
| O03 역천령 · spirit | block | 조건 성립 시 | spirit_hit · spirit_block / contact p2 | 발행→해석→재생 제어 | 개별 정체성 검토 ×16 | SFX-SPIRIT, SFX-TARGET |
| O03 역천령 · spirit | burst | 조건 성립 시 | spirit_hit · spirit_hit / cast p2 | 발행→해석→재생 제어 | 다른 사건 동일 음색 ×23 · 동시 접촉 병합 | SFX-SPIRIT, SFX-TARGET |
| O03 역천령 · spirit | flight.start/update/stop | 청각 필요 검토 | — | 루프 없음 | 주요 투사체 선별, 군집 대표만 | SFX-AIR |
| O03 역천령 · spirit | reverse | 조건 성립 시 | — | 동작 reverseGhost | 전용 연결 없음 · 공통음과 대조 | SFX-AIR |
| O04 황천창 · spirit | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 · 기/검/혼 공용 | SFX-CHARGE |
| O04 황천창 · spirit | launch | 조건 성립 시 | sodan_release · sodan_release / single p4 | 발행→해석→재생 제어 | 방울 고정 ×16 · 시그니처 병합 | — |
| O04 황천창 · spirit | hit | 조건 성립 시 | spirit_hit · spirit_hit / contact p2 | 발행→해석→재생 제어 | 다른 사건 동일 음색 ×23 · 동시 접촉 병합 | SFX-SPIRIT, SFX-TARGET |
| O04 황천창 · spirit | block | 조건 성립 시 | spirit_hit · spirit_block / contact p2 | 등록/해석만 | 개별 정체성 검토 ×16 | SFX-SPIRIT, SFX-TARGET, SFX-OBS |
| O04 황천창 · spirit | burst | 조건 성립 시 | spirit_hit · spirit_hit / cast p2 | 등록/해석만 | 다른 사건 동일 음색 ×23 · 동시 접촉 병합 | SFX-SPIRIT, SFX-TARGET, SFX-OBS |
| O04 황천창 · spirit | flight.start/update/stop | 청각 필요 검토 | — | 루프 없음 | 주요 투사체 선별, 군집 대표만 | SFX-AIR |
| O05 회귀망령 · spirit | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 · 기/검/혼 공용 | SFX-CHARGE |
| O05 회귀망령 · spirit | launch | 조건 성립 시 | sodan_release · sodan_release / single p4 | 발행→해석→재생 제어 | 방울 고정 ×16 · 시그니처 병합 | — |
| O05 회귀망령 · spirit | hit | 조건 성립 시 | spirit_hit · spirit_hit / contact p2 | 발행→해석, 개별 시작 없음 | 다른 사건 동일 음색 ×23 · 동시 접촉 병합 | SFX-SPIRIT, SFX-TARGET |
| O05 회귀망령 · spirit | block | 조건 성립 시 | spirit_hit · spirit_block / contact p2 | 등록/해석만 | 개별 정체성 검토 ×16 | SFX-SPIRIT, SFX-TARGET, SFX-OBS |
| O05 회귀망령 · spirit | burst | 조건 성립 시 | spirit_hit · spirit_hit / cast p2 | 발행→해석→재생 제어 | 다른 사건 동일 음색 ×23 · 동시 접촉 병합 | SFX-SPIRIT, SFX-TARGET |
| O05 회귀망령 · spirit | flight.start/update/stop | 청각 필요 검토 | — | 루프 없음 | 주요 투사체 선별, 군집 대표만 | SFX-AIR |
| O05 회귀망령 · spirit | return | 조건 성립 시 | — | 동작 wraithReturn | 전용 연결 없음 · 공통음과 대조 | SFX-AIR |
| O06 쇠망부 · curse | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 · 기/검/혼 공용 | SFX-CHARGE |
| O06 쇠망부 · curse | launch | 조건 성립 시 | sodan_release · sodan_release / single p4 | 발행→해석→재생 제어 | 방울 고정 ×16 · 시그니처 병합 | — |
| O06 쇠망부 · curse | hit | 조건 성립 시 | spirit_hit · spirit_hit / contact p2 | 발행→해석→재생 제어 | 다른 사건 동일 음색 ×23 | SFX-SPIRIT, SFX-TARGET |
| O06 쇠망부 · curse | block | 조건 성립 시 | spirit_hit · spirit_block / contact p2 | 발행→해석→재생 제어 | 개별 정체성 검토 ×16 | SFX-SPIRIT, SFX-TARGET |
| O06 쇠망부 · curse | status | 조건 성립 시 | curse_attach · curse_attach / target p2 | 발행→해석→재생 제어 | 개별 정체성 검토 ×5 | SFX-SPIRIT |
| O06 쇠망부 · curse | flight.start/update/stop | 청각 필요 검토 | — | 루프 없음 | 주요 투사체 선별, 군집 대표만 | SFX-AIR |
| O06 쇠망부 · curse | status-end | 조건 성립 시 | — | 동작 curseWeak | 전용 연결 없음 · 공통음과 대조 | SFX-SPIRIT |
| O07 증오부 · curse | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 · 기/검/혼 공용 | SFX-CHARGE |
| O07 증오부 · curse | launch | 조건 성립 시 | sodan_release · sodan_release / single p4 | 발행→해석→재생 제어 | 방울 고정 ×16 · 시그니처 병합 | — |
| O07 증오부 · curse | hit | 조건 성립 시 | spirit_hit · spirit_hit / contact p2 | 발행→해석→재생 제어 | 다른 사건 동일 음색 ×23 | SFX-SPIRIT, SFX-TARGET |
| O07 증오부 · curse | block | 조건 성립 시 | spirit_hit · spirit_block / contact p2 | 등록/해석만 | 개별 정체성 검토 ×16 | SFX-SPIRIT, SFX-TARGET, SFX-OBS |
| O07 증오부 · curse | status | 조건 성립 시 | curse_attach · curse_attach / target p2 | 발행→해석→재생 제어 | 개별 정체성 검토 ×5 | SFX-SPIRIT |
| O07 증오부 · curse | flight.start/update/stop | 청각 필요 검토 | — | 루프 없음 | 주요 투사체 선별, 군집 대표만 | SFX-AIR |
| O07 증오부 · curse | status-end | 조건 성립 시 | — | 동작 curseBetray | 전용 연결 없음 · 공통음과 대조 | SFX-SPIRIT |
| O08 현형부 · curse | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 · 기/검/혼 공용 | SFX-CHARGE |
| O08 현형부 · curse | launch | 조건 성립 시 | sodan_release · sodan_release / single p4 | 발행→해석→재생 제어 | 방울 고정 ×16 · 시그니처 병합 | — |
| O08 현형부 · curse | hit | 조건 성립 시 | spirit_hit · spirit_hit / contact p2 | 발행→해석→재생 제어 | 다른 사건 동일 음색 ×23 | SFX-SPIRIT, SFX-TARGET |
| O08 현형부 · curse | block | 조건 성립 시 | spirit_hit · spirit_block / contact p2 | 등록/해석만 | 개별 정체성 검토 ×16 | SFX-SPIRIT, SFX-TARGET, SFX-OBS |
| O08 현형부 · curse | status | 조건 성립 시 | curse_attach · curse_attach / target p2 | 발행→해석→재생 제어 | 개별 정체성 검토 ×5 | SFX-SPIRIT |
| O08 현형부 · curse | flight.start/update/stop | 청각 필요 검토 | — | 루프 없음 | 주요 투사체 선별, 군집 대표만 | SFX-AIR |
| O08 현형부 · curse | status-end | 조건 성립 시 | — | 동작 curseManifest | 전용 연결 없음 · 공통음과 대조 | SFX-SPIRIT |
| O09 섭혼부 · curse | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 · 기/검/혼 공용 | SFX-CHARGE |
| O09 섭혼부 · curse | launch | 조건 성립 시 | sodan_release · sodan_release / single p4 | 발행→해석→재생 제어 | 방울 고정 ×16 · 시그니처 병합 | — |
| O09 섭혼부 · curse | hit | 조건 성립 시 | spirit_hit · spirit_hit / contact p2 | 등록/해석만 | 다른 사건 동일 음색 ×23 | SFX-SPIRIT, SFX-TARGET, SFX-OBS |
| O09 섭혼부 · curse | block | 조건 성립 시 | spirit_hit · spirit_block / contact p2 | 등록/해석만 | 개별 정체성 검토 ×16 | SFX-SPIRIT, SFX-TARGET, SFX-OBS |
| O09 섭혼부 · curse | status | 조건 성립 시 | curse_attach · curse_attach / target p2 | 발행→해석→재생 제어 | 개별 정체성 검토 ×5 | SFX-SPIRIT |
| O09 섭혼부 · curse | flight.start/update/stop | 청각 필요 검토 | — | 루프 없음 | 주요 투사체 선별, 군집 대표만 | SFX-AIR |
| O09 섭혼부 · curse | status-end | 조건 성립 시 | — | 동작 curseEnthrall | 전용 연결 없음 · 공통음과 대조 | SFX-SPIRIT |
| O10 지박부 · curse | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 · 기/검/혼 공용 | SFX-CHARGE |
| O10 지박부 · curse | launch | 조건 성립 시 | sodan_release · sodan_release / single p4 | 발행→해석→재생 제어 | 방울 고정 ×16 · 시그니처 병합 | — |
| O10 지박부 · curse | hit | 조건 성립 시 | spirit_hit · spirit_hit / contact p2 | 발행→해석→재생 제어 | 다른 사건 동일 음색 ×23 · 동시 접촉 병합 | SFX-SPIRIT, SFX-TARGET |
| O10 지박부 · curse | block | 조건 성립 시 | spirit_hit · spirit_block / contact p2 | 등록/해석만 | 개별 정체성 검토 ×16 | SFX-SPIRIT, SFX-TARGET, SFX-OBS |
| O10 지박부 · curse | summon | 조건 성립 시 | summon_appear · summon_appear / target p2 | 발행→해석→재생 제어 | 같은 동작/물성 ×6 | — |
| O10 지박부 · curse | depart | 조건 성립 시 | spirit_depart · spirit_depart / target p2 | 발행→해석→재생 제어 | 같은 동작/물성 ×6 | — |
| O10 지박부 · curse | status | 조건 성립 시 | curse_attach · curse_attach / target p2 | 등록/해석만 | 개별 정체성 검토 ×5 | SFX-SPIRIT, SFX-OBS |
| O10 지박부 · curse | burst | 조건 성립 시 | spirit_hit · spirit_hit / cast p2 | 등록/해석만 | 다른 사건 동일 음색 ×23 · 동시 접촉 병합 | SFX-SPIRIT, SFX-TARGET, SFX-OBS |
| O10 지박부 · curse | flight.start/update/stop | 청각 필요 검토 | — | 루프 없음 | 주요 투사체 선별, 군집 대표만 | SFX-AIR |
| O10 지박부 · curse | status-end | 조건 성립 시 | — | 동작 curseEarth | 전용 연결 없음 · 공통음과 대조 | SFX-SPIRIT |
| O11 배회령 · summon | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 · 기/검/혼 공용 | SFX-CHARGE |
| O11 배회령 · summon | launch | 조건 성립 시 | sodan_release · sodan_release / single p4 | 발행→해석→재생 제어 | 방울 고정 ×16 · 시그니처 병합 | — |
| O11 배회령 · summon | hit | 조건 성립 시 | spirit_hit · spirit_hit / contact p2 | 발행→해석→재생 제어 | 다른 사건 동일 음색 ×23 | SFX-SPIRIT, SFX-TARGET |
| O11 배회령 · summon | block | 조건 성립 시 | spirit_hit · spirit_block / contact p2 | 발행→해석→재생 제어 | 개별 정체성 검토 ×16 | SFX-SPIRIT, SFX-TARGET |
| O11 배회령 · summon | summon | 조건 성립 시 | summon_appear · summon_appear / target p2 | 발행→해석→재생 제어 | 같은 동작/물성 ×6 | — |
| O11 배회령 · summon | depart | 조건 성립 시 | spirit_depart · spirit_depart / target p2 | 발행→해석→재생 제어 | 같은 동작/물성 ×6 | — |
| O11 배회령 · summon | flight.start/update/stop | 청각 필요 검토 | — | 루프 없음 | 주요 투사체 선별, 군집 대표만 | SFX-AIR |
| O11 배회령 · summon | summon-action | 조건 성립 시 | — | 동작 summonStalker | 전용 연결 없음 · 공통음과 대조 | SFX-SPIRIT |
| O12 등불귀 · summon | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 · 기/검/혼 공용 | SFX-CHARGE |
| O12 등불귀 · summon | launch | 조건 성립 시 | sodan_release · sodan_release / single p4 | 발행→해석→재생 제어 | 방울 고정 ×16 · 시그니처 병합 | — |
| O12 등불귀 · summon | hit | 조건 성립 시 | spirit_hit · spirit_hit / contact p2 | 발행→해석→재생 제어 | 다른 사건 동일 음색 ×23 | SFX-SPIRIT, SFX-TARGET |
| O12 등불귀 · summon | block | 조건 성립 시 | spirit_hit · spirit_block / contact p2 | 등록/해석만 | 개별 정체성 검토 ×16 | SFX-SPIRIT, SFX-TARGET, SFX-OBS |
| O12 등불귀 · summon | summon | 조건 성립 시 | summon_appear · summon_appear / target p2 | 발행→해석→재생 제어 | 같은 동작/물성 ×6 | — |
| O12 등불귀 · summon | depart | 조건 성립 시 | spirit_depart · spirit_depart / target p2 | 등록/해석만 | 같은 동작/물성 ×6 | SFX-OBS |
| O12 등불귀 · summon | flight.start/update/stop | 청각 필요 검토 | — | 루프 없음 | 주요 투사체 선별, 군집 대표만 | SFX-AIR |
| O12 등불귀 · summon | summon-action | 조건 성립 시 | — | 동작 summonLantern | 전용 연결 없음 · 공통음과 대조 | SFX-SPIRIT |
| O13 호혼령 · summon | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 · 기/검/혼 공용 | SFX-CHARGE |
| O13 호혼령 · summon | launch | 조건 성립 시 | sodan_release · sodan_release / single p4 | 발행→해석→재생 제어 | 방울 고정 ×16 · 시그니처 병합 | — |
| O13 호혼령 · summon | hit | 조건 성립 시 | spirit_hit · spirit_hit / contact p2 | 등록/해석만 | 다른 사건 동일 음색 ×23 | SFX-SPIRIT, SFX-TARGET, SFX-OBS |
| O13 호혼령 · summon | block | 조건 성립 시 | spirit_hit · spirit_block / contact p2 | 발행→해석→재생 제어 | 개별 정체성 검토 ×16 | SFX-SPIRIT, SFX-TARGET |
| O13 호혼령 · summon | summon | 조건 성립 시 | summon_appear · summon_appear / target p2 | 발행→해석→재생 제어 | 같은 동작/물성 ×6 | — |
| O13 호혼령 · summon | depart | 조건 성립 시 | spirit_depart · spirit_depart / target p2 | 등록/해석만 | 같은 동작/물성 ×6 | SFX-OBS |
| O13 호혼령 · summon | heal | 조건 성립 시 | heal · heal / target p2 | 발행→해석→재생 제어 | 같은 동작/물성 ×2 | — |
| O13 호혼령 · summon | flight.start/update/stop | 청각 필요 검토 | — | 루프 없음 | 주요 투사체 선별, 군집 대표만 | SFX-AIR |
| O13 호혼령 · summon | summon-action | 조건 성립 시 | — | 동작 summonWarden | 전용 연결 없음 · 공통음과 대조 | SFX-SPIRIT |
| O14 먹귀 · summon | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 · 기/검/혼 공용 | SFX-CHARGE |
| O14 먹귀 · summon | launch | 조건 성립 시 | sodan_release · sodan_release / single p4 | 발행→해석→재생 제어 | 방울 고정 ×16 · 시그니처 병합 | — |
| O14 먹귀 · summon | hit | 조건 성립 시 | spirit_hit · spirit_hit / contact p2 | 등록/해석만 | 다른 사건 동일 음색 ×23 | SFX-SPIRIT, SFX-TARGET, SFX-OBS |
| O14 먹귀 · summon | block | 조건 성립 시 | spirit_hit · spirit_block / contact p2 | 발행→해석→재생 제어 | 개별 정체성 검토 ×16 | SFX-SPIRIT, SFX-TARGET |
| O14 먹귀 · summon | summon | 조건 성립 시 | summon_appear · summon_appear / target p2 | 발행→해석→재생 제어 | 같은 동작/물성 ×6 | — |
| O14 먹귀 · summon | depart | 조건 성립 시 | spirit_depart · spirit_depart / target p2 | 발행→해석→재생 제어 | 같은 동작/물성 ×6 | — |
| O14 먹귀 · summon | flight.start/update/stop | 청각 필요 검토 | — | 루프 없음 | 주요 투사체 선별, 군집 대표만 | SFX-AIR |
| O14 먹귀 · summon | summon-action | 조건 성립 시 | — | 동작 summonEater | 전용 연결 없음 · 공통음과 대조 | SFX-SPIRIT |
| O15 반향령 · summon | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 · 기/검/혼 공용 | SFX-CHARGE |
| O15 반향령 · summon | launch | 조건 성립 시 | sodan_release · sodan_release / single p4 | 발행→해석→재생 제어 | 방울 고정 ×16 · 시그니처 병합 | — |
| O15 반향령 · summon | hit | 조건 성립 시 | spirit_hit · spirit_hit / contact p2 | 등록/해석만 | 다른 사건 동일 음색 ×23 | SFX-SPIRIT, SFX-TARGET, SFX-OBS |
| O15 반향령 · summon | block | 조건 성립 시 | spirit_hit · spirit_block / contact p2 | 등록/해석만 | 개별 정체성 검토 ×16 | SFX-SPIRIT, SFX-TARGET, SFX-OBS |
| O15 반향령 · summon | summon | 조건 성립 시 | summon_appear · summon_appear / target p2 | 발행→해석→재생 제어 | 같은 동작/물성 ×6 | — |
| O15 반향령 · summon | depart | 조건 성립 시 | spirit_depart · spirit_depart / target p2 | 등록/해석만 | 같은 동작/물성 ×6 | SFX-OBS |
| O15 반향령 · summon | flight.start/update/stop | 청각 필요 검토 | — | 루프 없음 | 주요 투사체 선별, 군집 대표만 | SFX-AIR |
| O15 반향령 · summon | summon-action | 조건 성립 시 | — | 동작 summonEcho | 전용 연결 없음 · 공통음과 대조 | SFX-SPIRIT |
| O16 만혼귀결 · spirit | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 · 기/검/혼 공용 | SFX-CHARGE |
| O16 만혼귀결 · spirit | launch | 조건 성립 시 | sodan_release · sodan_release / single p4 | 발행→해석→재생 제어 | 방울 고정 ×16 · 시그니처 병합 | — |
| O16 만혼귀결 · spirit | hit | 조건 성립 시 | spirit_hit · spirit_hit / contact p2 | 발행→해석→재생 제어 | 다른 사건 동일 음색 ×23 · 동시 접촉 병합 | SFX-SPIRIT, SFX-TARGET |
| O16 만혼귀결 · spirit | block | 조건 성립 시 | spirit_hit · spirit_block / contact p2 | 등록/해석만 | 개별 정체성 검토 ×16 | SFX-SPIRIT, SFX-TARGET, SFX-OBS |
| O16 만혼귀결 · spirit | burst | 조건 성립 시 | spirit_hit · spirit_hit / cast p2 | 등록/해석만 | 다른 사건 동일 음색 ×23 · 동시 접촉 병합 | SFX-SPIRIT, SFX-TARGET, SFX-OBS |
| O16 만혼귀결 · spirit | flight.start/update/stop | 청각 필요 검토 | — | 루프 없음 | 주요 투사체 선별, 군집 대표만 | SFX-AIR |
| O16 만혼귀결 · spirit | converge | 조건 성립 시 | — | 동작 spiritConverge | 전용 연결 없음 · 공통음과 대조 | SFX-SPIRIT |
| S00 평참 · sword | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 · 기/검/혼 공용 | SFX-CHARGE |
| S00 평참 · sword | swing | 조건 성립 시 | sword_swing · sword_swing / stroke p3 | 발행→해석→재생 제어 | 같은 동작/물성 ×6 | — |
| S00 평참 · sword | hit | 조건 성립 시 | sword_hit · sword_hit / contact p2 | 발행→해석→재생 제어 | 다른 사건 동일 음색 ×17 | SFX-STEEL, SFX-TARGET |
| S00 평참 · sword | launch | 의도적 무음 | — | 발행→무음 | 실제 검격 위상에서만 swing | — |
| S00 평참 · sword | flight.start/update/stop | 비해당 | — | 루프 없음 | 이동체 루프 대상 외 | — |
| S01 도약참 · rush | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 · 기/검/혼 공용 | SFX-CHARGE |
| S01 도약참 · rush | launch | 조건 성립 시 | sword_swing · rush / target p3 | 발행→해석→재생 제어 | 개별 정체성 검토 ×5 | SFX-STEEL |
| S01 도약참 · rush | hit | 조건 성립 시 | sword_hit · sword_hit / contact p2 | 발행→해석→재생 제어 | 다른 사건 동일 음색 ×17 | SFX-STEEL, SFX-TARGET |
| S01 도약참 · rush | flight.start/update/stop | 비해당 | — | 루프 없음 | 이동체 루프 대상 외 | — |
| S02 사생참 · sword | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 · 기/검/혼 공용 | SFX-CHARGE |
| S02 사생참 · sword | swing | 조건 성립 시 | sword_swing · sword_swing / stroke p3 | 발행→해석→재생 제어 | 같은 동작/물성 ×6 | — |
| S02 사생참 · sword | hit | 조건 성립 시 | sword_hit · sword_hit / contact p2 | 발행→해석→재생 제어 | 다른 사건 동일 음색 ×17 | SFX-STEEL, SFX-TARGET |
| S02 사생참 · sword | launch | 의도적 무음 | — | 발행→무음 | 실제 검격 위상에서만 swing | — |
| S02 사생참 · sword | flight.start/update/stop | 비해당 | — | 루프 없음 | 이동체 루프 대상 외 | — |
| S03 횡참 · sword | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 · 기/검/혼 공용 | SFX-CHARGE |
| S03 횡참 · sword | swing | 조건 성립 시 | sword_swing · sword_swing / stroke p3 | 발행→해석→재생 제어 | 같은 동작/물성 ×6 | — |
| S03 횡참 · sword | hit | 조건 성립 시 | sword_hit · sword_hit / contact p2 | 발행→해석→재생 제어 | 다른 사건 동일 음색 ×17 | SFX-STEEL, SFX-TARGET |
| S03 횡참 · sword | launch | 의도적 무음 | — | 발행→무음 | 실제 검격 위상에서만 swing | — |
| S03 횡참 · sword | flight.start/update/stop | 비해당 | — | 루프 없음 | 이동체 루프 대상 외 | — |
| S04 파산격 · rush | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 · 기/검/혼 공용 | SFX-CHARGE |
| S04 파산격 · rush | launch | 조건 성립 시 | sword_swing · rush / target p3 | 발행→해석→재생 제어 | 개별 정체성 검토 ×5 | SFX-STEEL |
| S04 파산격 · rush | hit | 조건 성립 시 | sword_hit · sword_hit / contact p2 | 발행→해석→재생 제어 | 다른 사건 동일 음색 ×17 | SFX-STEEL, SFX-TARGET |
| S04 파산격 · rush | landing | 조건 성립 시 | rock_impact · rock_impact / cast p2 | 발행→해석→재생 제어 | 다른 사건 동일 음색 ×2 | — |
| S04 파산격 · rush | swing | 조건 성립 시 | sword_swing · sword_swing / stroke p3 | 발행→해석→재생 제어 | 같은 동작/물성 ×6 | — |
| S04 파산격 · rush | flight.start/update/stop | 비해당 | — | 루프 없음 | 이동체 루프 대상 외 | — |
| S05 회신참 · sword | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 · 기/검/혼 공용 | SFX-CHARGE |
| S05 회신참 · sword | swing | 조건 성립 시 | sword_swing · sword_swing / stroke p3 | 발행→해석→재생 제어 | 같은 동작/물성 ×6 | — |
| S05 회신참 · sword | hit | 조건 성립 시 | sword_hit · sword_hit / contact p2 | 발행→해석→재생 제어 | 다른 사건 동일 음색 ×17 | SFX-STEEL, SFX-TARGET |
| S05 회신참 · sword | launch | 의도적 무음 | — | 발행→무음 | 실제 검격 위상에서만 swing | — |
| S05 회신참 · sword | flight.start/update/stop | 비해당 | — | 루프 없음 | 이동체 루프 대상 외 | — |
| S06 회풍참 · rush | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 · 기/검/혼 공용 | SFX-CHARGE |
| S06 회풍참 · rush | launch | 조건 성립 시 | sword_swing · rush / target p3 | 발행→해석→재생 제어 | 개별 정체성 검토 ×5 | SFX-STEEL |
| S06 회풍참 · rush | hit | 조건 성립 시 | sword_hit · sword_hit / contact p2 | 발행→해석→재생 제어 | 다른 사건 동일 음색 ×17 | SFX-STEEL, SFX-TARGET |
| S06 회풍참 · rush | flight.start/update/stop | 비해당 | — | 루프 없음 | 이동체 루프 대상 외 | — |
| S07 연참 · sword | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 · 기/검/혼 공용 | SFX-CHARGE |
| S07 연참 · sword | swing | 조건 성립 시 | sword_swing · sword_swing / stroke p3 | 발행→해석→재생 제어 | 같은 동작/물성 ×6 | — |
| S07 연참 · sword | hit | 조건 성립 시 | sword_hit · sword_hit / contact p2 | 발행→해석→재생 제어 | 다른 사건 동일 음색 ×17 | SFX-STEEL, SFX-TARGET |
| S07 연참 · sword | launch | 의도적 무음 | — | 발행→무음 | 실제 검격 위상에서만 swing | — |
| S07 연참 · sword | flight.start/update/stop | 비해당 | — | 루프 없음 | 이동체 루프 대상 외 | — |
| S08 응수세 · sword | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 · 기/검/혼 공용 | SFX-CHARGE |
| S08 응수세 · sword | block | 조건 성립 시 | sword_parry · sword_parry / contact p2 | 발행→해석→재생 제어 | 개별 | SFX-TARGET |
| S08 응수세 · sword | hit | 조건 성립 시 | sword_hit · sword_hit / contact p2 | 발행→해석→재생 제어 | 다른 사건 동일 음색 ×17 | SFX-STEEL, SFX-TARGET |
| S08 응수세 · sword | launch | 의도적 무음 | — | 발행→무음 | 응수세는 실제 방어 시점에 발음 | — |
| S08 응수세 · sword | flight.start/update/stop | 비해당 | — | 루프 없음 | 이동체 루프 대상 외 | — |
| S09 월영참 · blade | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 · 기/검/혼 공용 | SFX-CHARGE |
| S09 월영참 · blade | launch | 조건 성립 시 | blade_launch · blade_launch / target p3 | 발행→해석→재생 제어 | 개별 정체성 검토 ×5 | SFX-STEEL |
| S09 월영참 · blade | hit | 조건 성립 시 | sword_hit · sword_hit / contact p2 | 발행→해석→재생 제어 | 다른 사건 동일 음색 ×17 | SFX-STEEL, SFX-TARGET |
| S09 월영참 · blade | flight.start/update/stop | 청각 필요 검토 | — | 루프 없음 | 주요 투사체 선별, 군집 대표만 | SFX-AIR |
| S10 견인참 · blade | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 · 기/검/혼 공용 | SFX-CHARGE |
| S10 견인참 · blade | launch | 조건 성립 시 | blade_launch · blade_launch / target p3 | 발행→해석→재생 제어 | 개별 정체성 검토 ×5 | SFX-STEEL |
| S10 견인참 · blade | hit | 조건 성립 시 | sword_hit · sword_hit / contact p2 | 발행→해석→재생 제어 | 다른 사건 동일 음색 ×17 | SFX-STEEL, SFX-TARGET |
| S10 견인참 · blade | flight.start/update/stop | 청각 필요 검토 | — | 루프 없음 | 주요 투사체 선별, 군집 대표만 | SFX-AIR |
| S11 관통참 · blade | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 · 기/검/혼 공용 | SFX-CHARGE |
| S11 관통참 · blade | launch | 조건 성립 시 | blade_launch · blade_launch / target p3 | 발행→해석→재생 제어 | 개별 정체성 검토 ×5 | SFX-STEEL |
| S11 관통참 · blade | hit | 조건 성립 시 | sword_hit · sword_hit / contact p2 | 발행→해석→재생 제어 | 다른 사건 동일 음색 ×17 | SFX-STEEL, SFX-TARGET |
| S11 관통참 · blade | flight.start/update/stop | 청각 필요 검토 | — | 루프 없음 | 주요 투사체 선별, 군집 대표만 | SFX-AIR |
| S11 관통참 · blade | pierce | 조건 성립 시 | — | 동작 bladePierce | 전용 연결 없음 · 공통음과 대조 | SFX-TARGET |
| S12 회륜검기 · blade | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 · 기/검/혼 공용 | SFX-CHARGE |
| S12 회륜검기 · blade | launch | 조건 성립 시 | blade_launch · blade_launch / target p3 | 발행→해석→재생 제어 | 개별 정체성 검토 ×5 | SFX-STEEL |
| S12 회륜검기 · blade | hit | 조건 성립 시 | sword_hit · sword_hit / contact p2 | 발행→해석→재생 제어 | 다른 사건 동일 음색 ×17 | SFX-STEEL, SFX-TARGET |
| S12 회륜검기 · blade | flight.start/update/stop | 청각 필요 검토 | — | 루프 없음 | 주요 투사체 선별, 군집 대표만 | SFX-AIR |
| S12 회륜검기 · blade | revolve | 조건 성립 시 | — | 동작 bladeOrbit | 전용 연결 없음 · 공통음과 대조 | SFX-AIR |
| S13 파진연격 · rush | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 · 기/검/혼 공용 | SFX-CHARGE |
| S13 파진연격 · rush | launch | 조건 성립 시 | sword_swing · rush / target p3 | 발행→해석→재생 제어 | 개별 정체성 검토 ×5 | SFX-STEEL |
| S13 파진연격 · rush | hit | 조건 성립 시 | sword_hit · sword_hit / contact p2 | 발행→해석→재생 제어 | 다른 사건 동일 음색 ×17 | SFX-STEEL, SFX-TARGET |
| S13 파진연격 · rush | flight.start/update/stop | 비해당 | — | 루프 없음 | 이동체 루프 대상 외 | — |
| S13 파진연격 · rush | follow | 조건 성립 시 | — | 동작 warriorFollow | 전용 연결 없음 · 공통음과 대조 | SFX-STEEL |
| S14 파열참 · blade | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 · 기/검/혼 공용 | SFX-CHARGE |
| S14 파열참 · blade | launch | 조건 성립 시 | blade_launch · blade_launch / target p3 | 발행→해석→재생 제어 | 개별 정체성 검토 ×5 | SFX-STEEL |
| S14 파열참 · blade | hit | 조건 성립 시 | sword_hit · sword_hit / contact p2 | 발행→해석→재생 제어 | 다른 사건 동일 음색 ×17 · 동시 접촉 병합 | SFX-STEEL, SFX-TARGET |
| S14 파열참 · blade | burst | 조건 성립 시 | sword_hit · sword_hit / cast p2 | 발행→해석, 개별 시작 없음 | 다른 사건 동일 음색 ×17 · 동시 접촉 병합 | SFX-STEEL, SFX-TARGET |
| S14 파열참 · blade | flight.start/update/stop | 청각 필요 검토 | — | 루프 없음 | 주요 투사체 선별, 군집 대표만 | SFX-AIR |
| S15 쇄진돌격 · rush | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop | App.beginCharge → player · 취소 20ms | attack 1회, 해제음 생략 · 기/검/혼 공용 | SFX-CHARGE |
| S15 쇄진돌격 · rush | launch | 조건 성립 시 | sword_swing · rush / target p3 | 발행→해석→재생 제어 | 개별 정체성 검토 ×5 | SFX-STEEL |
| S15 쇄진돌격 · rush | hit | 조건 성립 시 | sword_hit · sword_hit / contact p2 | 발행→해석→재생 제어 | 다른 사건 동일 음색 ×17 | SFX-STEEL, SFX-TARGET |
| S15 쇄진돌격 · rush | flight.start/update/stop | 비해당 | — | 루프 없음 | 이동체 루프 대상 외 | — |

## 공유 전수 대조 · 같은 원천과 같은 처리의 구별

| 대상 | 사건 / phase | 적용 | 현재 원천 · Recipe | 근거 | 진단 / 무음 사유 | 인계 |
| --- | --- | --- | --- | --- | --- | --- |
| G1 | A01.hit A14.hit A02.hit A06.hit A99.hit A04.hit A03.hit A08.hit A11.hit A09.hit A13.hit A12.hit A15.hit | 공유 대조 | bow_hit · bow_hit | 유효 파라미터 일치 | 공유 위험 · 기예 구별 | SFX-BOW |
| G2 | A01.block A14.block A02.block A06.block A99.block A05.block A04.block A07.block A03.block A08.block A11.block A09.block A13.block A12.block A15.block | 공유 대조 | arrow_block · arrow_block | 유효 파라미터 일치 | 공유 위험 · 기예 구별 | SFX-BOW |
| G3 | A02.launch A06.launch A99.launch | 공유 대조 | bow_release · bow.distance | 유효 파라미터 일치 | 공유 위험 · 기예 구별 | SFX-BOW |
| G4 | A04.launch A03.launch A08.launch | 공유 대조 | bow_release · bow.speed | 유효 파라미터 일치 | 공유 위험 · 기예 구별 | SFX-BOW |
| G5 | A07.terrain-break S04.landing | 공유 대조 | rock_impact · rock_impact | 유효 파라미터 일치 | 공유 위험 · 의미 충돌 | SFX-BOW |
| G6 | A11.flight A09.flight | 공유 대조 | bow_charge_loop · arrow.air | 유효 파라미터 일치 | 같은 동작 | — |
| G7 | A09.launch A13.launch A12.launch A15.launch | 공유 대조 | bow_release · bow.drop | 유효 파라미터 일치 | 공유 위험 · 기예 구별 | SFX-BOW |
| G8 | M01.launch M03.launch M11.launch M12.launch M14.launch M15.launch M07.launch M08.launch M99.launch M10.launch M09.launch | 공유 대조 | qi_launch · qi_launch | 유효 파라미터 일치 | 공유 위험 · 기예 구별 | SFX-QI |
| G9 | M01.hit M01.burst M03.hit M03.burst M11.hit M11.burst M12.hit M12.burst M14.hit M14.burst M15.hit M15.burst | 공유 대조 | qi_hit · qi_hit | 유효 파라미터 일치 | 공유 위험 · 의미 충돌 | SFX-QI |
| G10 | M01.reflect M03.reflect M11.reflect M12.reflect M14.reflect M15.reflect M02.reflect M04.reflect M05.reflect M06.reflect M13.reflect | 공유 대조 | qi_hit · qi_reflect | 유효 파라미터 일치 | 공유 위험 · 기예 구별 | SFX-QI |
| G11 | M01.block M03.block M11.block M12.block M14.block M15.block M02.block M04.block M05.block M06.block M13.block | 공유 대조 | qi_hit · qi_block | 유효 파라미터 일치 | 공유 위험 · 기예 구별 | SFX-QI |
| G12 | M02.launch M04.launch M05.launch M06.launch M13.launch | 공유 대조 | gourd_throw · gourd_throw | 유효 파라미터 일치 | 공유 위험 · 기예 구별 | SFX-JAR |
| G13 | M02.hit M02.burst | 공유 대조 | ice_hit · ice_hit | 유효 파라미터 일치 | 한 행동/폭발 본체 | — |
| G14 | M04.hit M04.burst | 공유 대조 | thunder_hit · thunder_hit | 유효 파라미터 일치 | 한 행동/폭발 본체 | — |
| G15 | M05.hit M05.burst | 공유 대조 | cheonroe_thunder · cheonroe_thunder | 유효 파라미터 일치 | 한 행동/폭발 본체 | — |
| G16 | M06.hit M06.burst | 공유 대조 | fire_hit · fire_hit | 유효 파라미터 일치 | 한 행동/폭발 본체 | — |
| G17 | M13.hit M13.burst | 공유 대조 | fire_hit · chain_fire | 유효 파라미터 일치 | 한 행동/폭발 본체 | — |
| G18 | M07.plant M08.plant M99.plant M10.plant M09.plant | 공유 대조 | stake_plant · stake_plant | 유효 파라미터 일치 | 같은 동작 | — |
| G19 | M07.trigger M08.trigger M99.trigger | 공유 대조 | stake_trigger · stake_trigger | 유효 파라미터 일치 | 공유 위험 · 기예 구별 | SFX-QI |
| G20 | M10.heal O13.heal | 공유 대조 | heal · heal | 유효 파라미터 일치 | 같은 동작 | — |
| G21 | S00.swing S02.swing S03.swing S05.swing S07.swing S04.swing | 공유 대조 | sword_swing · sword_swing | 유효 파라미터 일치 | 같은 동작 | — |
| G22 | S00.hit S02.hit S03.hit S05.hit S07.hit S08.hit S01.hit S04.hit S06.hit S13.hit S15.hit S09.hit S10.hit S11.hit S12.hit S14.hit S14.burst | 공유 대조 | sword_hit · sword_hit | 유효 파라미터 일치 | 공유 위험 · 의미 충돌 | SFX-STEEL |
| G23 | S01.launch S04.launch S06.launch S13.launch S15.launch | 공유 대조 | sword_swing · rush | 유효 파라미터 일치 | 공유 위험 · 기예 구별 | SFX-STEEL |
| G24 | S09.launch S10.launch S11.launch S12.launch S14.launch | 공유 대조 | blade_launch · blade_launch | 유효 파라미터 일치 | 공유 위험 · 기예 구별 | SFX-STEEL |
| G25 | O01.launch O02.launch O03.launch O04.launch O05.launch O16.launch O06.launch O07.launch O08.launch O09.launch O10.launch O11.launch O12.launch O13.launch O14.launch O15.launch | 공유 대조 | sodan_release · sodan_release | 유효 파라미터 일치 | 한 행동/폭발 본체 | — |
| G26 | O01.hit O01.burst O02.hit O02.burst O03.hit O03.burst O04.hit O04.burst O05.hit O05.burst O16.hit O16.burst O06.hit O07.hit O08.hit O09.hit O10.hit O10.burst O11.hit O12.hit O13.hit O14.hit O15.hit | 공유 대조 | spirit_hit · spirit_hit | 유효 파라미터 일치 | 공유 위험 · 의미 충돌 | SFX-SPIRIT |
| G27 | O01.block O02.block O03.block O04.block O05.block O16.block O06.block O07.block O08.block O09.block O10.block O11.block O12.block O13.block O14.block O15.block | 공유 대조 | spirit_hit · spirit_block | 유효 파라미터 일치 | 공유 위험 · 기예 구별 | SFX-SPIRIT |
| G28 | O06.status O07.status O08.status O09.status O10.status | 공유 대조 | curse_attach · curse_attach | 유효 파라미터 일치 | 공유 위험 · 기예 구별 | SFX-SPIRIT |
| G29 | O10.summon O11.summon O12.summon O13.summon O14.summon O15.summon | 공유 대조 | summon_appear · summon_appear | 유효 파라미터 일치 | 같은 동작 | — |
| G30 | O10.depart O11.depart O12.depart O13.depart O14.depart O15.depart | 공유 대조 | spirit_depart · spirit_depart | 유효 파라미터 일치 | 같은 동작 | — |

## 태세 · 패시브 · 장비

| 대상 | 사건 / phase | 적용 | 현재 원천 · Recipe | 근거 | 진단 / 무음 사유 | 인계 |
| --- | --- | --- | --- | --- | --- | --- |
| mage | weight 중기 태세 | 진입 | synth:weightReady | stance.available → install | 해제 시 의도적 정적 | — |
| archer | focus 집중 태세 | 진입 | synth:focusReady | stance.available → install | 해제 시 의도적 정적 | — |
| knight | blood 연혈 태세 | 진입 | synth:bloodReady | stance.available → install | 해제 시 의도적 정적 | — |
| occultist | sight 개안 태세 | 진입 | synth:sightReady | stance.available → install | 해제 시 의도적 정적 | — |
| MP01 법맥 | passive | 수치·지속 | — | 시연 중 일반음 없음 | 별도 발음 생략 · 기본 동작에 귀속 | — |
| MP02 기해 | passive | 수치·지속 | — | 시연 중 일반음 없음 | 별도 발음 생략 · 기본 동작에 귀속 | — |
| MP04 기맥전도 | passive | 조건 발동 | — | 시연 중 일반음 없음 | 전용 발동 구별 미확인 | SFX-PASS |
| MP03 회기 | passive | 조건 발동 | — | 시연 중 일반음 없음 | 전용 발동 구별 미확인 | SFX-PASS |
| MP05 주천 | passive | 조건 발동 | synth:qiRebound | 동일 이름 요청→억제 | 일반음이 scope를 통과하지 않음 | SFX-PASS |
| AP04 궁세 | passive | 수치·지속 | — | 시연 중 일반음 없음 | 별도 발음 생략 · 기본 동작에 귀속 | — |
| AP02 급소 간파 | passive | 수치·지속 | — | 시연 중 일반음 없음 | 별도 발음 생략 · 기본 동작에 귀속 | — |
| AP01 연속 시위 | passive | 조건 발동 | — | 시연 중 일반음 없음 | 전용 발동 구별 미확인 | SFX-PASS |
| AP03 이탈보 | passive | 조건 발동 | — | 시연 중 일반음 없음 | 전용 발동 구별 미확인 | SFX-PASS |
| AP05 살흔 | passive | 조건 발동 | bow_hit / arrowhit | 동일 이름 요청→억제 | 일반음이 scope를 통과하지 않음 | SFX-PASS |
| SP01 검세 | passive | 수치·지속 | — | 시연 중 일반음 없음 | 별도 발음 생략 · 기본 동작에 귀속 | — |
| SP02 단련 | passive | 수치·지속 | — | 시연 중 일반음 sword/arrowhit | 별도 발음 생략 · 기본 동작에 귀속 | — |
| SP03 경신 | passive | 수치·지속 | — | 시연 중 일반음 jump | 별도 발음 생략 · 기본 동작에 귀속 | — |
| SP04 연세 | passive | 조건 발동 | sword_swing / sword | 동일 이름 요청→억제 | 일반음이 scope를 통과하지 않음 | SFX-PASS |
| SP05 불굴 | passive | 조건 발동 | — | 시연 중 일반음 sword/arrowhit | 전용 발동 구별 미확인 | SFX-PASS |
| OP01 잔부 | passive | 수치·지속 | — | 시연 중 일반음 sword/arrowhit | 별도 발음 생략 · 기본 동작에 귀속 | — |
| OP02 혼맥 | passive | 수치·지속 | — | 시연 중 일반음 sword/arrowhit | 별도 발음 생략 · 기본 동작에 귀속 | — |
| OP03 분혼 | passive | 조건 발동 | — | 시연 중 일반음 sword/arrowhit | 전용 발동 구별 미확인 | SFX-PASS |
| OP04 매듭보전 | passive | 조건 발동 | — | 시연 중 일반음 없음 | 전용 발동 구별 미확인 | SFX-PASS |
| OP05 잔혼 | passive | 조건 발동 | — | 시연 중 일반음 down | 전용 발동 구별 미확인 | SFX-PASS |
| itm_se_01 낡은 깃매듭 | stat | 비해당 | — | 기본 옵션 | 수치 옵션, 장착은 UI 소유 | — |
| itm_se_02 솔바람 화살통 | stat | 비해당 | — | 기본 옵션 | 수치 옵션, 장착은 UI 소유 | — |
| itm_se_03 능선 깃장식 | stat | 비해당 | — | 기본 옵션 | 수치 옵션, 장착은 UI 소유 | — |
| itm_se_04 바위턱 화살통 | stat | 비해당 | — | 기본 옵션 | 수치 옵션, 장착은 UI 소유 | — |
| itm_se_05 고개깃 활장식 | se_drop / A11,PRIMARY_ARROW | 효과 조건 검토 | — | 효과 정의 · U01 | 개별 소리 미등록 · 급락시가 바닥에서 낮게 한 번 튕깁니다. 고지에서 화살 본체를 직격하면 해당 적의 이동 속도를 18% 늦춥니다. 튕김 위력65% ·  | SFX-GEAR |
| itm_se_06 멎은줄 화살통 | se_push / A05 | 효과 조건 검토 | — | 효과 정의 · U04 | 개별 소리 미등록 · 격퇴된 첫 적이 벽에 닿으면 느려집니다. 이동35% 감속1턴 · 보스 제외 | SFX-GEAR |
| itm_se_07 송곳눈 활장식 | se_pierce / A02 | 효과 조건 검토 | — | 효과 정의 · U02 | 개별 소리 미등록 · 마지막 관통 뒤 마무리 충격을 냅니다. 반경120 · 기본 피해45% · 마지막 직격 대상 제외 | SFX-GEAR |
| itm_se_08 잔숨 화살통 | se_recover / A06 | 효과 조건 검토 | — | 효과 정의 · U03 | 개별 소리 미등록 · 기력이 낮을 때 체력은 그대로, 기력을 두 배 회수합니다. 시전 기력40% 이하 · 한 사격 기력25% 상한 | SFX-GEAR |
| itm_da_01 풀매듭 호리병 | stat | 비해당 | — | 기본 옵션 | 수치 옵션, 장착은 UI 소유 | — |
| itm_da_02 숯칠 지팡이매듭 | stat | 비해당 | — | 기본 옵션 | 수치 옵션, 장착은 UI 소유 | — |
| itm_da_03 청뢰 지팡이장식 | da_reserve / DEFEND | 효과 조건 검토 | — | 효과 정의 · da_reserve | 개별 소리 미등록 · 방어 뒤 첫 유료 기예의 기력 소모가 7%p 더 줄어듭니다. 기력 소모 감소 합계 상한 30%. 방어를 반복해도 중첩되지 않습니다. | SFX-GEAR |
| itm_da_04 절수 호리병 | da_cover / DEFEND | 효과 조건 검토 | — | 효과 정의 · da_cover | 개별 소리 미등록 · 방어할 때 같은 층 가까운 부상 동행 한 명에게 최대 체력의 5% 보호막을 줍니다. 거리 310 이내. 엄폐 너머와 구조 대상에는 적 | SFX-GEAR |
| itm_da_05 장정 지팡이매듭 | da_stake / M11 | 효과 조건 검토 | — | 효과 정의 · U07 | 개별 소리 미등록 · 반탄파가 분열 대신 두 번 더 반사합니다. 한 발 집중형 · 반사 후 위력90% · 수명 유지 | SFX-GEAR |
| itm_da_06 맑은숨 호리병 | da_heal / M02 | 효과 조건 검토 | — | 효과 정의 · U08 | 개별 소리 미등록 · 빙호가 터진 자리에 서리를 남깁니다. 폭발100% · 파편75% · 반경160/감속35%/1턴 | SFX-GEAR |
| itm_da_07 좁은벼락 호리병 | da_sky / M05 | 효과 조건 검토 | — | 효과 정의 · U09 | 개별 소리 미등록 · 천뢰호의 중심 적에게 강한 벼락을 내립니다. 중심180% · 나머지60% · 상부 차폐 유지 | SFX-GEAR |
| itm_da_08 원륜 지팡이장식 | da_arc / M03 | 효과 조건 검토 | — | 효과 정의 · U06 | 개별 소리 미등록 · 벽에 닿은 원호파를 뒤로 넓게 펼칩니다. 위력100% · 각도20% 확대 · 반경 유지 | SFX-GEAR |
| itm_hw_01 삼베 손목감개 | stat | 비해당 | — | 기본 옵션 | 수치 옵션, 장착은 UI 소유 | — |
| itm_hw_02 낡은 칼끈 | stat | 비해당 | — | 기본 옵션 | 수치 옵션, 장착은 UI 소유 | — |
| itm_hw_03 석결 손목감개 | hw_brace / DEFEND | 효과 조건 검토 | — | 효과 정의 · hw_brace | 개별 소리 미등록 · 지면에서 방어하면 이번 라운드의 첫 적 본체 투사체 밀침이 40% 줄어듭니다. 한 라운드 1회. 다른 장비의 밀침 경감과 겹치지 않습 | SFX-GEAR |
| itm_hw_04 수문 검집끈 | hw_takeoff / JUMP | 효과 조건 검토 | — | 효과 정의 · hw_takeoff | 개별 소리 미등록 · 한 라운드의 첫 도약 이동도 소모가 15% 줄어듭니다. 일반 도약에 적용됩니다. | SFX-GEAR |
| itm_hw_05 가벼운 칼끈 | hw_jump_cost / S01 | 효과 조건 검토 | — | 효과 정의 · U11 | 개별 소리 미등록 · 도약참 뒤 안전한 뒷자리로 착지합니다. 피해 유지 · 최대180 · 불가 경로는 원래 착지 | SFX-GEAR |
| itm_hw_06 침골 손목감개 | hw_life / S02 | 효과 조건 검토 | — | 효과 정의 · U12 | 개별 소리 미등록 · 사생참의 체력 비용 절반을 기력으로 대신 냅니다. 대체 HP의25% 기력 대납 · 기력 부족 시 원래 HP 비용 | SFX-GEAR |
| itm_hw_07 검세 손목감개 | hw_guard / S08 | 효과 조건 검토 | — | 효과 정의 · U13 | 개별 소리 미등록 · 반격을 그대로 맞히고 밀어내며 물러섭니다. 적 최대100/자기 최대120 · 턴주기1회 · 안전 지면만 | SFX-GEAR |
| itm_hw_08 먼칼 검집끈 | hw_blade / S09 | 효과 조건 검토 | — | 효과 정의 · U10 | 개별 소리 미등록 · 월영참이 바닥을 따라 더 전진합니다. 최대400 · 원래 수명·사거리 · 벼랑/벽에서 종료 | SFX-GEAR |
| itm_so_01 해진 방울끈 | stat | 비해당 | — | 기본 옵션 | 수치 옵션, 장착은 UI 소유 | — |
| itm_so_02 무명 매듭 | stat | 비해당 | — | 기본 옵션 | 수치 옵션, 장착은 UI 소유 | — |
| itm_so_03 잔향 방울끈 | so_ground / NORMAL_HERO_CAST | 효과 조건 검토 | — | 효과 정의 · so_ground | 개별 소리 미등록 · 도약하지 않고 지면에서 발사하면 주 공격의 형·기 비중 절반을 혼으로 옮깁니다. 총량 유지. 다른 장비의 공격 성질 변환이 우선합니다 | SFX-GEAR |
| itm_so_04 나루길 매듭 | so_land / JUMP | 효과 조건 검토 | — | 효과 정의 · so_land | 개별 소리 미등록 · 일반 도약 뒤 첫 착지 때 최대 체력의 4% 보호막을 얻습니다. 한 라운드 1회. 기존 보호막에 더해지지 않습니다. | SFX-GEAR |
| itm_so_05 머문혼 방울끈 | so_echo / O15 | 효과 조건 검토 | — | 효과 정의 · U17 | 개별 소리 미등록 · 반향령 하나가 유료 혼행을 한 번 더 따라 쏩니다. 개체당1회/시전당1회 · 남은 수명2턴 이상에서1턴 소모 | SFX-GEAR |
| itm_so_06 여운 매듭 | so_weak / O06 | 효과 조건 검토 | — | 효과 정의 · U15 | 개별 소리 미등록 · 쓰러진 적의 쇠망부가 가까운 적에게 옮겨갑니다. 반경450 · 약화1~2턴 · 재전염/벽 통과 없음 | SFX-GEAR |
| itm_so_07 넓은울림 방울끈 | so_basic / O01 | 효과 조건 검토 | — | 효과 정의 · U20 | 개별 소리 미등록 · 혼령탄 폭발 뒤 작은 파편이 돌아옵니다. 기존 폭발100% + 귀환50% · 최대600 · 폭발 대상 재적중 없음 | SFX-GEAR |
| itm_so_08 결끝 매듭 | so_converge / O10 | 효과 조건 검토 | — | 효과 정의 · U16 | 개별 소리 미등록 · 지박된 적이 움직이면 부착 자리로 한 번 당깁니다. 최대140 · 원래 피해 유지 · 보스/불가 경로 제외 | SFX-GEAR |
| itm_co_01 해진 장명부 | stat | 비해당 | — | 기본 옵션 | 수치 옵션, 장착은 UI 소유 | — |
| itm_co_02 숨돌림 옥돌 | stat | 비해당 | — | 기본 옵션 | 수치 옵션, 장착은 UI 소유 | — |
| itm_co_03 약향 주머니 | stat | 비해당 | — | 기본 옵션 | 수치 옵션, 장착은 UI 소유 | — |
| itm_co_04 마른 솔가지패 | stat | 비해당 | — | 기본 옵션 | 수치 옵션, 장착은 UI 소유 | — |
| itm_co_05 먹빛 종이학 | stat | 비해당 | — | 기본 옵션 | 수치 옵션, 장착은 UI 소유 | — |
| itm_co_06 석수 호신패 | stat | 비해당 | — | 기본 옵션 | 수치 옵션, 장착은 UI 소유 | — |
| itm_co_07 맑은 샘 구슬 | stat | 비해당 | — | 기본 옵션 | 수치 옵션, 장착은 UI 소유 | — |
| itm_co_08 붉은 실 호패 | stat | 비해당 | — | 기본 옵션 | 수치 옵션, 장착은 UI 소유 | — |
| itm_co_09 청동 뇌문 | stat | 비해당 | — | 기본 옵션 | 수치 옵션, 장착은 UI 소유 | — |
| itm_co_10 흙먼지 발고리 | stat | 비해당 | — | 기본 옵션 | 수치 옵션, 장착은 UI 소유 | — |
| itm_co_11 고갯돌 매듭 | co_jump / JUMP | 효과 조건 검토 | — | 효과 정의 · U21 | 개별 소리 미등록 · 낮고 길게 도약합니다. 수평 약30% 증가 · 높이 약10% 감소 · 기본 비용 유지 | SFX-GEAR |
| itm_co_12 고른돌 추 | co_stable / NORMAL_DAMAGING_CAST | 효과 조건 검토 | — | 효과 정의 · EXISTING_STABLE | 개별 소리 미등록 · 피해 편차를 절반으로 줄입니다. 평균과 치명타는 그대로 | SFX-GEAR |
| itm_co_13 요동추 | co_wild / NORMAL_DAMAGING_CAST | 효과 조건 검토 | — | 효과 정의 · EXISTING_WILD | 개별 소리 미등록 · 평균 피해가10% 높아집니다. 행동별 편차±25% · 같은 사격 표본 유지 | SFX-GEAR |
| itm_co_14 절수옥 | co_costly / PAID_SKILLS | 효과 조건 검토 | — | 효과 정의 · U27 | 개별 소리 미등록 · 기력이 조금 모자라도 한 번 시전합니다. 전투1회/최대기력20% 부족분 · 다음 기본 회복50% 감소1회 | SFX-GEAR |
| itm_co_15 묵향 부적집 | co_cursed / NORMAL_HERO_PRIMARY | 효과 조건 검토 | — | 효과 정의 · U25 | 개별 소리 미등록 · 동행에게 쏜 본체로 상처를 돌봅니다. 최대HP15% 회복/실회복1/3 자기부담 · 턴주기1회 · 자기HP20% 보존 | SFX-GEAR |
| itm_co_16 무구 백의 | co_friendly / NORMAL_HERO_PRIMARY | 효과 조건 검토 | — | 효과 정의 · U22 | 개별 소리 미등록 · 주공격이 첫 동행 한 명을 피해 없이 통과합니다. 사격당1명 · 적 관통예산 유지 · 폭발 아군 HP피해 추가50% 완화 | SFX-GEAR |
| itm_co_17 온혼 거울 | co_soul / NORMAL_HERO_CAST | 효과 조건 검토 | — | 효과 정의 · U23 | 개별 소리 미등록 · 도약 후 시전하면 형·기의 절반을 혼으로 바꿉니다. 같은 본인 턴의 실제 점프·착지 후 시전 · 그 외 형30%를 기로 전환 | SFX-GEAR |
| itm_co_18 빈샘옥 | co_low_mp / INCOMING_NORMAL | 효과 조건 검토 | — | 효과 정의 · U24 | 개별 소리 미등록 · 첫 적 본체 피격의 피해와 밀침을 줄입니다. HP피해15%/밀침75% 감소 · 최대기력5% · 턴주기1회 | SFX-GEAR |
| itm_co_19 무딘 동전 | co_noncrit / INCOMING_NORMAL | 효과 조건 검토 | — | 효과 정의 · U28 | 개별 소리 미등록 · 지상에서 첫 적 밀침을 한 번 버팁니다. 턴주기1회 · 다음 이동력10% 감소1회 · 환경 추락 제외 | SFX-GEAR |
| itm_co_20 틈새 호패 | co_armor / NORMAL_HERO_CAST | 효과 조건 검토 | — | 효과 정의 · U26 | 개별 소리 미등록 · 적 방어의 30%를 무시합니다. 보스·목표물 제외 | SFX-GEAR |

## Full 3D 1막 · 공개 장 파일과 CTE 컴파일 패킷

| 대상 | 사건 / phase | 적용 | 현재 원천 · Recipe | 근거 | 진단 / 무음 사유 | 인계 |
| --- | --- | --- | --- | --- | --- | --- |
| 01 연목 고갯길 | actor 배치 10 | 개체 대조 | — | eco-cart-road-hound=hound npc-woodcutter=npc foe-0=hound foe-0-cluster=hound foe-1=stag foe-1-cluster=hound watch-1-pine-2-1=hound foe-2=boar foe-3=crow foe-3-cluster=crow | 아래 물성·행동 행 참조 | — |
| 01 연목 고갯길 | spawn 배치 4 | 개체 대조 | — | cart-wave/0=hound cart-wave/1=hound cart-wave/2=crow cart-wave/3=crow | 아래 물성·행동 행 참조 | — |
| 01 연목 고갯길 | 배치 근거 | 등록 대조 | — | 장 템플릿 p-archer=archer foe-0=hound foe-1=crow foe-2=stag foe-3=hound npc-woodcutter=ally:scout | 슬롯 hound×7 npc×1 stag×1 boar×1 crow×4 · npc-woodcutter=woodcutter · wave — | — |
| 01 연목 고갯길 | bed / 시간 / 날씨 / 자연 단발 | 장별 검토 | branch, canopy, evening, far-animal, fire, gust, sparse-cricket | pass | 비는 lighting.rain > 0 조건부. 경계 프로필 | — |
| 01 연목 고갯길 | 수계 / 낙수 / 공간 | 국소 검토 | — | flow-north-spring-32038, flow-south-run-71710, flow-south-run-71710×7 | 활성 국소 수음 없음 | SFX-WATER |
| 01 연목 고갯길 | 교량 / 불 / 문 | 표식 대조 | fire (주막) | bridge cart-bridge, upper-bridge · prop rest-01-lantern-annex, rest-01-lantern-main-a, rest-01-lantern-main-b, ruin_gate-59, stone_lantern-58, v4-boundary-lantern | 시각 표식만으로 작동·불꽃을 추론하지 않음 | SFX-LOCAL |
| 02 상여 위의 높은 길 | actor 배치 16 | 개체 대조 | — | objective=bier foe-0=hound foe-0-cluster=hound foe-3=hound foe-3-cluster=stag foe-5=hound foe-5-cluster=hound foe-2=boar foe-2-cluster=ghost foe-4=hound foe-4-cluster=hound eco-west-pine-hound=hound eco-bier-terrace-hound=hound eco-middle-shore-hound=hound foe-1=crow foe-1-cluster=crow | 아래 물성·행동 행 참조 | — |
| 02 상여 위의 높은 길 | spawn 배치 6 | 개체 대조 | — | road-pressure/0=hound road-pressure/1=hound road-pressure/2=hound sniper-seen/0=crow sniper-seen/1=bat sniper-seen/2=crow | 아래 물성·행동 행 참조 | — |
| 02 상여 위의 높은 길 | 배치 근거 | 등록 대조 | — | 장 템플릿 p-archer=archer foe-0=hound foe-1=crow foe-2=boar foe-3=hound foe-4=bat foe-5=hound objective=object:bier ally-bokman=ally:porter ally-baeksan=ally:guard npc-damheo=ally:daoist npc-yeonsil=ally:healer | 슬롯 bier×1 hound×13 stag×1 boar×1 ghost×1 crow×4 bat×1 · objective=funeral_bier · wave — | — |
| 02 상여 위의 높은 길 | bed / 시간 / 날씨 / 자연 단발 | 장별 검토 | — | pass | 비는 lighting.rain > 0 조건부. 고유 프로필 미등록 | SFX-BED |
| 02 상여 위의 높은 길 | 수계 / 낙수 / 공간 | 국소 검토 | — | flow-north-reach-162, flow-north-reach-162×0, flow-north-reach-28738, flow-south-reach-57886, flow-south-reach-57886×0 | 활성 국소 수음 없음 | SFX-WATER |
| 02 상여 위의 높은 길 | 교량 / 불 / 문 | 표식 대조 | — | bridge ferry-bridge, willow-bridge · prop landing-stone-lantern | 시각 표식만으로 작동·불꽃을 추론하지 않음 | SFX-LOCAL |
| 03 서낭나루 | actor 배치 18 | 개체 대조 | — | eco-naru-reeds-hound=hound eco-roof-flank=human eco-warehouse-guard=mourner map3-ferry-crow=crow midboss-stage3=boss npc-hwigyeom=npc site-3-patrol-0-0=mourner site-3-patrol-0-1=human site-3-patrol-0-2=human site-3-patrol-1-0=mourner site-3-patrol-1-1=mourner site-3-patrol-1-2=hound site-3-patrol-2-0=crow site-3-patrol-3-0=hound site-3-patrol-3-1=hound site-3-patrol-3-2=ghost site-3-patrol-3-3=human site-3-patrol-3-4=human | 아래 물성·행동 행 참조 | — |
| 03 서낭나루 | spawn 배치 4 | 개체 대조 | — | dock-beasts/0=hound dock-beasts/1=hound dock-beasts/2=crow dock-beasts/3=bat | 아래 물성·행동 행 참조 | — |
| 03 서낭나루 | 배치 근거 | 등록 대조 | — | 장 템플릿 p-archer=archer p-mage=mage npc-hwigyeom=ally:guard midboss-stage3=warden site-3-patrol-0-0=hound site-3-patrol-0-1=hound site-3-patrol-0-2=boar site-3-patrol-1-0=hound site-3-patrol-1-1=crow site-3-patrol-1-2=bat site-3-patrol-2-0=human site-3-patrol-3-0=human site-3-patrol-3-1=human site-3-patrol-3-2=hound site-3-patrol-3-3=boar site-3-patrol-3-4=crow | 슬롯 hound×6 human×5 mourner×4 crow×3 boss×1 npc×1 ghost×1 bat×1 · midboss-stage3=ferry_warden, npc-hwigyeom=hwigyeom · wave dock-beasts×4 | — |
| 03 서낭나루 | bed / 시간 / 날씨 / 자연 단발 | 장별 검토 | — | ferry afternoon | 비는 lighting.rain > 0 조건부. 고유 프로필 미등록 | SFX-BED |
| 03 서낭나루 | 수계 / 낙수 / 공간 | 국소 검토 | — | flow-naru-river-93005, flow-naru-river-93005×0, flow-naru-river-94855, flow-naru-river-94855×0 | 활성 국소 수음 없음 | SFX-WATER |
| 03 서낭나루 | 교량 / 불 / 문 | 직접 표식 없음 | — | bridge — · prop — | 시각 표식만으로 작동·불꽃을 추론하지 않음 | — |
| 04 문 밖에 남은 사람들 | actor 배치 21 | 개체 대조 | — | eco-gate-east-lookout=human eco-gate-south-approach=hound eco-west-flank-guard=mourner eco-west-gate-foreguard=hound foe-0=mourner foe-0-cluster=mourner foe-1=shade foe-1-cluster=boar foe-2=boar foe-2-cluster=hound foe-3=hound foe-3-cluster=mourner foe-4=mourner foe-4-cluster=hound foe-5=human foe-5-cluster=human foe-6=crow foe-6-cluster=crow npc-chunrye=npc npc-hwigyeom=ally objective=target | 아래 물성·행동 행 참조 | — |
| 04 문 밖에 남은 사람들 | spawn 배치 12 | 개체 대조 | — | siege-0/0=hound siege-0/1=hound siege-0/2=boar siege-0/3=boar siege-1/0=crow siege-1/1=crow siege-1/2=crow siege-1/3=bat siege-mid/0=mourner siege-mid/1=mourner siege-mid/2=hound siege-mid/3=hound | 아래 물성·행동 행 참조 | — |
| 04 문 밖에 남은 사람들 | 배치 근거 | 등록 대조 | — | 장 템플릿 p-archer=archer p-mage=mage foe-0=hound foe-1=hound foe-2=human foe-3=boar foe-4=hound foe-5=crow foe-6=hound objective=object:gate npc-hwigyeom=ally:guard npc-chunrye=ally:healer | 슬롯 human×3 hound×9 mourner×7 shade×1 boar×4 crow×5 npc×1 ally×1 target×1 bat×1 · npc-chunrye=village_healer, npc-hwigyeom=hwigyeom, objective=refuge_gate · wave siege-0×4, siege-1×4, siege-mid×4 | — |
| 04 문 밖에 남은 사람들 | bed / 시간 / 날씨 / 자연 단발 | 장별 검토 | — | palisade afternoon | 비는 lighting.rain > 0 조건부. 고유 프로필 미등록 | SFX-BED |
| 04 문 밖에 남은 사람들 | 수계 / 낙수 / 공간 | 수계 후보 없음 | — | — | 활성 국소 수음 없음 | — |
| 04 문 밖에 남은 사람들 | 교량 / 불 / 문 | 표식 대조 | — | bridge — · prop stage-4-prop-0 | 시각 표식만으로 작동·불꽃을 추론하지 않음 | SFX-LOCAL |
| 05 폭포 틈의 한 발 | actor 배치 20 | 개체 대조 | — | eco-pine-shoulder-watch=human eco-ravine-approach-hound=hound eco-upper-ledge-watch=human eco-waterfall-skirt=mourner s5-cave-ghost=mourner s5-cave-hound=mourner s5-cave-shade=shade s5-entry-boar=boar s5-entry-ghost=shade s5-entry-hound=hound s5-pine-archer=mourner s5-upper-archer=human s5-upper-crow=crow watch-5-cave-mouth-4-1=crow watch-5-low-entry-1-1=hound watch-5-low-entry-1-2=hound watch-5-pine-shot-3-1=mourner watch-5-pine-shot-5-1=human watch-5-upper-crossfire-2-1=human watch-5-upper-crossfire-2-2=crow | 아래 물성·행동 행 참조 | — |
| 05 폭포 틈의 한 발 | spawn 배치 8 | 개체 대조 | — | lower-beasts/0=hound lower-beasts/1=hound lower-beasts/2=ghost lower-beasts/3=hound pine-flight/0=crow pine-flight/1=crow pine-flight/2=crow pine-flight/3=bat | 아래 물성·행동 행 참조 | — |
| 05 폭포 틈의 한 발 | 배치 근거 | 등록 대조 | — | 장 템플릿 p-archer=archer p-mage=mage s5-entry-hound=hound s5-entry-boar=boar s5-entry-ghost=ghost s5-upper-archer=human s5-upper-crow=crow s5-pine-archer=human s5-cave-hound=hound s5-cave-ghost=ghost s5-cave-shade=shade | 슬롯 human×5 hound×7 mourner×5 shade×2 boar×1 crow×6 ghost×1 bat×1 · — · wave lower-beasts×4, pine-flight×4 | — |
| 05 폭포 틈의 한 발 | bed / 시간 / 날씨 / 자연 단발 | 장별 검토 | — | fall afternoon | 비는 lighting.rain > 0 조건부. 고유 프로필 미등록 | SFX-BED |
| 05 폭포 틈의 한 발 | 수계 / 낙수 / 공간 | 국소 검토 | river | flow-upper-pool-19567, flow-upper-pool-19567×10, waterfall-window×0 | flow-upper-pool-19567 → 1 loop, 동굴 경계 | SFX-WATER |
| 05 폭포 틈의 한 발 | 교량 / 불 / 문 | 직접 표식 없음 | — | bridge — · prop — | 시각 표식만으로 작동·불꽃을 추론하지 않음 | — |
| 06 끊어진 나무다리 | actor 배치 29 | 개체 대조 | — | ally-ropeguard=ally eco-east-approach-guard=mourner eco-east-wall-watch=human eco-lower-bypass-hound=hound eco-west-pillar-crow=crow eco-west-ravine-hound=hound foe-0=hound foe-0-cluster=hound foe-1=boar foe-1-cluster=boar foe-2=mourner foe-2-cluster=mourner foe-3=hound foe-3-cluster=hound foe-4=stag foe-4-cluster=hound foe-5=hound foe-5-cluster=lantern foe-6=mourner foe-6-cluster=mourner foe-7=lantern foe-7-cluster=crow foe-8=crow foe-8-cluster=crow foe-9=bat foe-9-cluster=bat marker-7=site midboss-stage6=boss objective=target | 아래 물성·행동 행 참조 | — |
| 06 끊어진 나무다리 | spawn 배치 9 | 개체 대조 | — | bridge-boars/0=boar bridge-boars/1=boar bridge-boars/2=hound bridge-crows/0=crow bridge-crows/1=crow bridge-crows/2=bat pursuit/0=hound pursuit/1=hound pursuit/2=mourner | 아래 물성·행동 행 참조 | — |
| 06 끊어진 나무다리 | 배치 근거 | 등록 대조 | — | 장 템플릿 p-archer=archer p-mage=mage p-knight=knight foe-0=crow foe-1=hound foe-2=boar foe-3=crow foe-4=bat foe-5=hound foe-6=stag foe-7=bat foe-8=crow foe-9=boar objective=object:civilian ally-ropeguard=ally:guard midboss-stage6=warden | 슬롯 ally×1 mourner×6 human×1 hound×11 crow×6 boar×4 stag×1 lantern×2 bat×3 site×1 boss×1 target×1 · ally-ropeguard=hwigyeom, marker-7, midboss-stage6=pier_warden, objective=field_stretcher · wave bridge-boars×3, bridge-crows×3, pursuit×3 | — |
| 06 끊어진 나무다리 | bed / 시간 / 날씨 / 자연 단발 | 장별 검토 | — | ravine afternoon | 비는 lighting.rain > 0 조건부. 고유 프로필 미등록 | SFX-BED |
| 06 끊어진 나무다리 | 수계 / 낙수 / 공간 | 국소 검토 | — | flow-north-gorge-37270, flow-north-gorge-456, flow-north-gorge-456×0, flow-south-gorge-87190, flow-south-gorge-87190×0 | 활성 국소 수음 없음 | SFX-WATER |
| 06 끊어진 나무다리 | 교량 / 불 / 문 | 표식 대조 | — | bridge lower-stone-bridge · prop foe-5-cluster, foe-7 | 시각 표식만으로 작동·불꽃을 추론하지 않음 | SFX-LOCAL |
| 07 돌당골 | actor 배치 30 | 개체 대조 | — | eco-east-yard-watch=human eco-lower-yard-watch=human eco-shrine-verge=ghost eco-stone-lane-watch=human eco-upper-house-lintel=mourner resident-1=npc resident-2=npc resident-3=npc site-7-patrol-0-0=shade site-7-patrol-0-1=hound site-7-patrol-0-2=human site-7-patrol-0-3=hound site-7-patrol-0-4=human site-7-patrol-1-0=ghost site-7-patrol-1-1=human site-7-patrol-1-2=shade site-7-patrol-1-3=human site-7-patrol-1-4=mourner site-7-patrol-1-5=bat site-7-patrol-2-0=ghost site-7-patrol-2-1=human site-7-patrol-2-2=mourner site-7-patrol-2-3=shade site-7-patrol-2-4=crow site-7-patrol-3-0=crow site-7-patrol-3-1=hound site-7-patrol-3-2=hound site-7-patrol-3-3=lantern v04-path-sentinel=mourner v04-yard-sentinel=shade | 아래 물성·행동 행 참조 | — |
| 07 돌당골 | spawn 배치 8 | 개체 대조 | — | upper-crows/0=hound upper-crows/1=mourner upper-crows/2=crow upper-crows/3=crow yard-hounds/0=hound yard-hounds/1=hound yard-hounds/2=mourner yard-hounds/3=bat | 아래 물성·행동 행 참조 | — |
| 07 돌당골 | 배치 근거 | 등록 대조 | — | 장 템플릿 p-archer=archer p-mage=mage p-knight=knight resident-1=ally:healer resident-2=ally:healer resident-3=ally:healer site-7-patrol-0-0=hound site-7-patrol-0-1=hound site-7-patrol-0-2=human site-7-patrol-0-3=bat site-7-patrol-0-4=crow site-7-patrol-1-0=hound site-7-patrol-1-1=hound site-7-patrol-1-2=stag site-7-patrol-1-3=human site-7-patrol-1-4=shade site-7-patrol-1-5=bat site-7-patrol-2-0=hound site-7-patrol-2-1=human site-7-patrol-2-2=shade site-7-patrol-2-3=bat site-7-patrol-2-4=crow site-7-patrol-3-0=hound site-7-patrol-3-1=human site-7-patrol-3-2=stag site-7-patrol-3-3=crow | 슬롯 human×8 ghost×3 mourner×6 npc×3 shade×4 hound×7 bat×2 crow×4 lantern×1 · resident-1=woodcutter, resident-2=village_woman, resident-3=woodcutter · wave upper-crows×4, yard-hounds×4 | — |
| 07 돌당골 | bed / 시간 / 날씨 / 자연 단발 | 장별 검토 | — | village afternoon | 비는 lighting.rain > 0 조건부. 고유 프로필 미등록 | SFX-BED |
| 07 돌당골 | 수계 / 낙수 / 공간 | 국소 검토 | — | flow-lower-stream-78778, flow-lower-stream-78778×0, flow-upper-stream-348, flow-upper-stream-348×0, flow-upper-stream-37294 | 활성 국소 수음 없음 | SFX-WATER |
| 07 돌당골 | 교량 / 불 / 문 | 표식 대조 | — | bridge middle-bridge, north-bridge, south-bridge · prop site-7-patrol-3-3 | 시각 표식만으로 작동·불꽃을 추론하지 않음 | SFX-LOCAL |
| 08 돌아오는 빈 상여 | actor 배치 43 | 개체 대조 | — | bier-knot-0=target bier-knot-1=target boss=boss eco-bier-descent-watch=mourner eco-court-recess=hound eco-east-store-entry=hound eco-north-ridge-watch=crow s8-0=hound s8-1=boar s8-10=hound s8-11=boar s8-12=human s8-13=bat s8-14=lantern s8-15=warden s8-16=ghost s8-17=lantern s8-18=warden s8-19=ghost s8-2=ghost s8-20=crow s8-21=human s8-22=warden s8-23=crow s8-24=hound s8-25=boar s8-26=mourner s8-27=ghost s8-28=lantern s8-29=crow s8-3=crow s8-30=warden s8-31=mourner s8-32=ghost s8-33=bat s8-34=crow s8-35=lantern s8-4=mourner s8-5=boar s8-6=hound s8-7=warden s8-8=ghost s8-9=lantern | 아래 물성·행동 행 참조 | — |
| 08 돌아오는 빈 상여 | spawn 배치 22 | 개체 대조 | — | east-0=site east-1=site east-hatch-0=site east-hatch-1=site stage8-first-seal/0=hound stage8-first-seal/1=hound stage8-first-seal/2=mourner stage8-first-seal/3=mourner stage8-low-health/0=hound stage8-low-health/1=hound stage8-low-health/2=mourner stage8-low-health/3=mourner stage8-settled-crows/0=crow stage8-settled-crows/1=crow stage8-settled-crows/2=crow stage8-settled-crows/3=bat upper-branch-0=site upper-branch-1=site west-0=site west-1=site west-shoulder-0=site west-shoulder-1=site | 아래 물성·행동 행 참조 | — |
| 08 돌아오는 빈 상여 | 배치 근거 | 등록 대조 | — | 장 템플릿 p-archer=archer p-mage=mage p-knight=knight s8-0=hound s8-1=boar s8-2=hound s8-3=crow s8-4=hound s8-5=boar s8-6=hound s8-7=warden s8-8=ghost s8-9=lantern s8-10=hound s8-11=boar s8-12=hound s8-13=crow s8-14=lantern s8-15=warden s8-16=hound s8-17=lantern s8-18=warden s8-19=ghost s8-20=crow s8-21=hound s8-22=warden s8-23=crow s8-24=hound s8-25=boar s8-26=hound s8-27=ghost s8-28=lantern s8-29=crow s8-30=warden s8-31=hound s8-32=ghost s8-33=crow s8-34=crow s8-35=lantern boss=boss:bier | 슬롯 target×2 boss×1 mourner×8 hound×10 crow×9 boar×4 human×2 bat×3 lantern×5 warden×5 ghost×6 site×10 · bier-knot-0=binding_post, bier-knot-1=binding_post, boss=empty_bier, east-0, east-1, east-hatch-0, east-hatch-1, upper-branch-0, upper-branch-1, west-0, west-1, west-shoulder-0, west-shoulder-1 · wave east-0×1, east-1×1, east-hatch-0×1, east-hatch-1×1, stage8-first-seal×4, stage8-low-health×4, stage8-settled-crows×4, upper-branch-0×1, upper-branch-1×1, west-0×1, west-1×1, west-shoulder-0×1, west-shoulder-1×1 | — |
| 08 돌아오는 빈 상여 | bed / 시간 / 날씨 / 자연 단발 | 장별 검토 | — | store sunset | 비는 lighting.rain > 0 조건부. 고유 프로필 미등록 | SFX-BED |
| 08 돌아오는 빈 상여 | 수계 / 낙수 / 공간 | 수계 후보 없음 | — | — | 활성 국소 수음 없음 | — |
| 08 돌아오는 빈 상여 | 교량 / 불 / 문 | 표식 대조 | — | bridge — · prop s8-14, s8-17, s8-28, s8-35, s8-9 | 시각 표식만으로 작동·불꽃을 추론하지 않음 | SFX-LOCAL |
| 09 바람 없는 마당 | actor 배치 33 | 개체 대조 | — | eco-hollow-veil=ghost eco-receiver-east-watch=mourner eco-ridge-roost=crow eco-well-verge-hound=hound eco-west-ritual-approach=hound eco-withdrawal-flank=hound foe-0=human foe-0-cluster=human foe-1=mourner foe-1-cluster=mourner foe-10=crow foe-10-cluster=hound foe-11=hound foe-11-cluster=human foe-2=hound foe-2-cluster=hound foe-3=hound foe-3-cluster=mourner foe-4=mourner foe-4-cluster=lantern foe-5=lantern foe-5-cluster=hound foe-6=hound foe-6-cluster=lantern foe-7=lantern foe-7-cluster=crow foe-8=crow foe-8-cluster=mourner foe-9=mourner foe-9-cluster=crow npc-sodan=npc receiver-east=site receiver-west=site | 아래 물성·행동 행 참조 | — |
| 09 바람 없는 마당 | spawn 배치 8 | 개체 대조 | — | evac-beasts/0=hound evac-beasts/1=hound evac-beasts/2=boar evac-beasts/3=mourner evac-crows/0=crow evac-crows/1=crow evac-crows/2=crow evac-crows/3=bat | 아래 물성·행동 행 참조 | — |
| 09 바람 없는 마당 | 배치 근거 | 등록 대조 | — | 장 템플릿 p-archer=archer p-mage=mage p-knight=knight foe-0=human foe-1=hound foe-2=crow foe-3=hound foe-4=hound foe-5=bat foe-6=crow foe-7=boar foe-8=human foe-9=hound foe-10=hound foe-11=ghost npc-sodan=ally:medium | 슬롯 ghost×1 mourner×8 crow×8 hound×12 human×3 lantern×4 npc×1 site×2 boar×1 bat×1 · npc-sodan=sodan, receiver-east, receiver-west · wave evac-beasts×4, evac-crows×4 | — |
| 09 바람 없는 마당 | bed / 시간 / 날씨 / 자연 단발 | 장별 검토 | branch, canopy, evening | still afternoon | 비는 lighting.rain > 0 조건부. 성역 전장 · 대화 시 감쇠, 방울은 사건 전용 | SFX-BED |
| 09 바람 없는 마당 | 수계 / 낙수 / 공간 | 수계 후보 없음 | — | — | 활성 국소 수음 없음 | — |
| 09 바람 없는 마당 | 교량 / 불 / 문 | 표식 대조 | — | bridge — · prop foe-4-cluster, foe-5, foe-6-cluster, foe-7, grove-vow-15, grove-vow-19, grove-vow-2, grove-vow-25, grove-vow-29, grove-vow-44, rest-09-prop-02, stage-10-prop-11, stage-10-prop-9 | 시각 표식만으로 작동·불꽃을 추론하지 않음 | SFX-LOCAL |
| 10 소단 — 놓지 못한 밤 | actor 배치 22 | 개체 대조 | — | boss=boss eco-altar-flank=lantern eco-outer-east-threshold=human eco-west-hall-approach=mourner eco-withdrawal-rear-hound=hound foe-0=mourner foe-0-cluster=mourner foe-1=ghost foe-1-cluster=ghost foe-2=human foe-2-cluster=lantern foe-3=lantern foe-3-cluster=crow foe-4=mourner foe-4-cluster=mourner foe-5=human foe-5-cluster=human foe-6=hound foe-6-cluster=hound foe-7=lantern foe-7-cluster=ghost sodan-binding=target | 아래 물성·행동 행 참조 | — |
| 10 소단 — 놓지 못한 밤 | spawn 배치 24 | 개체 대조 | — | finale-east/0=crow finale-east/1=crow finale-east/2=crow finale-east/3=crow finale-east/4=bat finale-east/5=bat finale-high/0=crow finale-high/1=crow finale-high/2=crow finale-high/3=crow finale-lower/0=hound finale-lower/1=hound finale-lower/2=hound finale-lower/3=boar finale-lower/4=boar finale-lower/5=boar finale-tail/0=hound finale-tail/1=hound finale-tail/2=boar finale-west/0=hound finale-west/1=hound finale-west/2=hound finale-west/3=hound sodan-hounds=site | 아래 물성·행동 행 참조 | — |
| 10 소단 — 놓지 못한 밤 | 배치 근거 | 등록 대조 | — | 장 템플릿 p-archer=archer p-mage=mage p-knight=knight foe-0=hound foe-1=ghost foe-2=hound foe-3=boar foe-4=hound foe-5=hound foe-6=hound foe-7=hound boss=boss:sodan | 슬롯 boss×1 lantern×4 human×4 mourner×5 hound×12 ghost×3 crow×9 target×1 bat×2 boar×4 site×1 · boss=sodan, sodan-binding=binding_wood, sodan-hounds · wave finale-east×6, finale-high×4, finale-lower×6, finale-tail×3, finale-west×4, sodan-hounds×1 | — |
| 10 소단 — 놓지 못한 밤 | bed / 시간 / 날씨 / 자연 단발 | 장별 검토 | branch, canopy, evening | ritual sunset | 비는 lighting.rain > 0 조건부. 성역 전장 · 대화 시 감쇠, 방울은 사건 전용 | SFX-BED |
| 10 소단 — 놓지 못한 밤 | 수계 / 낙수 / 공간 | 수계 후보 없음 | — | — | 활성 국소 수음 없음 | — |
| 10 소단 — 놓지 못한 밤 | 교량 / 불 / 문 | 표식 대조 | — | bridge — · prop foe-2-cluster, foe-3, foe-7, grove-vow-15, grove-vow-19, grove-vow-2, grove-vow-25, grove-vow-29, grove-vow-44, rest-09-prop-02, stage-10-prop-11, stage-10-prop-9 | 시각 표식만으로 작동·불꽃을 추론하지 않음 | SFX-LOCAL |

## 개체 · 기본 체급과 실제 행동 · 해금·소환 및 호환 정의 포함

| 대상 | 사건 / phase | 적용 | 현재 원천 · Recipe | 근거 | 진단 / 무음 사유 | 인계 |
| --- | --- | --- | --- | --- | --- | --- |
| 동맹 ally:scout / woodcutter | move / foot / cloth | 이동 시 | — | woodcutter 75kg · 1 | 전용 이동음 없음 | SFX-MOVE |
| 동맹 ally:scout / woodcutter | prepare / attack | 행동 시 | S01, S09 | woodcutter 75kg · 1 | 전조·발동 구별 필요 | SFX-FOE |
| 동맹 ally:scout / woodcutter | receive / guard / reaction | 피격 시 | 공격자 hit / block | woodcutter 75kg · 1 | 물성·체급·방어별 반응 부족 | SFX-TARGET |
| 동맹 ally:scout / woodcutter | death / depart | 종료 시 | synth:down | 공통 경로, 조건부 | 전용 사망·억제 여부 대조 | SFX-LIFE |
| 적 hound / hound | move / foot / cloth | 이동 시 | — | hound 50kg · 1, 10, 2, 3, 4, 5, 6, 7, 8, 9 | 전용 이동음 없음 | SFX-MOVE |
| 적 hound / hound | prepare / attack | 행동 시 | HBM01 | hound 50kg · 1, 10, 2, 3, 4, 5, 6, 7, 8, 9 | 전조·발동 구별 필요 | SFX-FOE |
| 적 hound / hound | receive / guard / reaction | 피격 시 | 공격자 hit / block | hound 50kg · 1, 10, 2, 3, 4, 5, 6, 7, 8, 9 | 물성·체급·방어별 반응 부족 | SFX-TARGET |
| 적 hound / hound | death / depart | 종료 시 | synth:down | 공통 경로, 조건부 | 전용 사망·억제 여부 대조 | SFX-LIFE |
| npc npc-woodcutter / woodcutter | move / foot / cloth | 이동 시 | — | woodcutter 75kg · 1 | 전용 이동음 없음 | SFX-MOVE |
| npc npc-woodcutter / woodcutter | prepare / attack | 행동 시 | S01, S09 | woodcutter 75kg · 1 | 전조·발동 구별 필요 | SFX-FOE |
| npc npc-woodcutter / woodcutter | receive / guard / reaction | 피격 시 | 공격자 hit / block | woodcutter 75kg · 1 | 물성·체급·방어별 반응 부족 | SFX-TARGET |
| npc npc-woodcutter / woodcutter | death / depart | 종료 시 | synth:down | 공통 경로, 조건부 | 전용 사망·억제 여부 대조 | SFX-LIFE |
| 적 stag / stag | move / foot / cloth | 이동 시 | — | stag 135kg · 1, 2, 6 | 전용 이동음 없음 | SFX-MOVE |
| 적 stag / stag | prepare / attack | 행동 시 | HBM03 | stag 135kg · 1, 2, 6 | 전조·발동 구별 필요 | SFX-FOE |
| 적 stag / stag | receive / guard / reaction | 피격 시 | 공격자 hit / block | stag 135kg · 1, 2, 6 | 물성·체급·방어별 반응 부족 | SFX-TARGET |
| 적 stag / stag | death / depart | 종료 시 | synth:down | 공통 경로, 조건부 | 전용 사망·억제 여부 대조 | SFX-LIFE |
| 적 boar / boar | move / foot / cloth | 이동 시 | — | boar 155kg · 1, 10, 2, 4, 5, 6, 8, 9 | 전용 이동음 없음 | SFX-MOVE |
| 적 boar / boar | prepare / attack | 행동 시 | HBM02 | boar 155kg · 1, 10, 2, 4, 5, 6, 8, 9 | 전조·발동 구별 필요 | SFX-FOE |
| 적 boar / boar | receive / guard / reaction | 피격 시 | 공격자 hit / block | boar 155kg · 1, 10, 2, 4, 5, 6, 8, 9 | 물성·체급·방어별 반응 부족 | SFX-TARGET |
| 적 boar / boar | death / depart | 종료 시 | synth:down | 공통 경로, 조건부 | 전용 사망·억제 여부 대조 | SFX-LIFE |
| 적 crow / crow | flight / wing | 이동 시 | — | crow 39kg · 1, 10, 2, 3, 4, 5, 6, 7, 8, 9 | 발동 wing은 이동과 다름 | SFX-MOVE |
| 적 crow / crow | prepare / attack | 행동 시 | HCW01, HCW02 | crow 39kg · 1, 10, 2, 3, 4, 5, 6, 7, 8, 9 | 전조·발동 구별 필요 | SFX-FOE |
| 적 crow / crow | receive / guard / reaction | 피격 시 | 공격자 hit / block | crow 39kg · 1, 10, 2, 3, 4, 5, 6, 7, 8, 9 | 물성·체급·방어별 반응 부족 | SFX-TARGET |
| 적 crow / crow | death / depart | 종료 시 | synth:down | 공통 경로, 조건부 | 전용 사망·억제 여부 대조 | SFX-LIFE |
| 호송 object:bier / funeral_bier | move / foot / cloth | 이동 시 | — | funeral_bier 120kg · 2 | 전용 이동음 없음 | SFX-MOVE |
| 호송 object:bier / funeral_bier | prepare / attack | 직접 공격 미확인 | — | funeral_bier 120kg · 2 | 배치·호송 전용 | — |
| 호송 object:bier / funeral_bier | receive / guard / reaction | 피격 시 | 공격자 hit / block | funeral_bier 120kg · 2 | 물성·체급·방어별 반응 부족 | SFX-TARGET |
| 호송 object:bier / funeral_bier | death / depart | 종료 시 | synth:down | 공통 경로, 조건부 | 전용 사망·억제 여부 대조 | SFX-LIFE |
| 동맹 ally:porter / woodcutter | move / foot / cloth | 이동 시 | — | woodcutter 75kg · 2 | 전용 이동음 없음 | SFX-MOVE |
| 동맹 ally:porter / woodcutter | prepare / attack | 행동 시 | S01, S09 | woodcutter 75kg · 2 | 전조·발동 구별 필요 | SFX-FOE |
| 동맹 ally:porter / woodcutter | receive / guard / reaction | 피격 시 | 공격자 hit / block | woodcutter 75kg · 2 | 물성·체급·방어별 반응 부족 | SFX-TARGET |
| 동맹 ally:porter / woodcutter | death / depart | 종료 시 | synth:down | 공통 경로, 조건부 | 전용 사망·억제 여부 대조 | SFX-LIFE |
| 동맹 ally:guard / baeksan | move / foot / cloth | 이동 시 | — | porter 85kg · 2 | 전용 이동음 없음 | SFX-MOVE |
| 동맹 ally:guard / baeksan | prepare / attack | 행동 시 | S01, S09 | porter 85kg · 2 | 전조·발동 구별 필요 | SFX-FOE |
| 동맹 ally:guard / baeksan | receive / guard / reaction | 피격 시 | 공격자 hit / block | porter 85kg · 2 | 물성·체급·방어별 반응 부족 | SFX-TARGET |
| 동맹 ally:guard / baeksan | death / depart | 종료 시 | synth:down | 공통 경로, 조건부 | 전용 사망·억제 여부 대조 | SFX-LIFE |
| 동맹 ally:daoist / damheo | move / foot / cloth | 이동 시 | — | damheo 75kg · 2 | 전용 이동음 없음 | SFX-MOVE |
| 동맹 ally:daoist / damheo | prepare / attack | 행동 시 | M01, M06 | damheo 75kg · 2 | 전조·발동 구별 필요 | SFX-FOE |
| 동맹 ally:daoist / damheo | receive / guard / reaction | 피격 시 | 공격자 hit / block | damheo 75kg · 2 | 물성·체급·방어별 반응 부족 | SFX-TARGET |
| 동맹 ally:daoist / damheo | death / depart | 종료 시 | synth:down | 공통 경로, 조건부 | 전용 사망·억제 여부 대조 | SFX-LIFE |
| 동맹 ally:healer / yeonsil | move / foot / cloth | 이동 시 | — | medium 60kg · 2 | 전용 이동음 없음 | SFX-MOVE |
| 동맹 ally:healer / yeonsil | prepare / attack | 행동 시 | M01 | medium 60kg · 2 | 전조·발동 구별 필요 | SFX-FOE |
| 동맹 ally:healer / yeonsil | receive / guard / reaction | 피격 시 | 공격자 hit / block | medium 60kg · 2 | 물성·체급·방어별 반응 부족 | SFX-TARGET |
| 동맹 ally:healer / yeonsil | death / depart | 종료 시 | synth:down | 공통 경로, 조건부 | 전용 사망·억제 여부 대조 | SFX-LIFE |
| bier objective / funeral_bier | move / foot / cloth | 이동 시 | — | funeral_bier 120kg · 2 | 전용 이동음 없음 | SFX-MOVE |
| bier objective / funeral_bier | prepare / attack | 직접 공격 미확인 | — | funeral_bier 120kg · 2 | 배치·호송 전용 | — |
| bier objective / funeral_bier | receive / guard / reaction | 피격 시 | 공격자 hit / block | funeral_bier 120kg · 2 | 물성·체급·방어별 반응 부족 | SFX-TARGET |
| bier objective / funeral_bier | death / depart | 종료 시 | synth:down | 공통 경로, 조건부 | 전용 사망·억제 여부 대조 | SFX-LIFE |
| 적 ghost / ghost | move / foot / cloth | 이동 시 | — | ghost 48kg · 10, 2, 3, 5, 7, 8, 9 | 전용 이동음 없음 | SFX-MOVE |
| 적 ghost / ghost | prepare / attack | 행동 시 | HGS01, HGS02 | ghost 48kg · 10, 2, 3, 5, 7, 8, 9 | 전조·발동 구별 필요 | SFX-FOE |
| 적 ghost / ghost | receive / guard / reaction | 피격 시 | 공격자 hit / block | ghost 48kg · 10, 2, 3, 5, 7, 8, 9 | 물성·체급·방어별 반응 부족 | SFX-TARGET |
| 적 ghost / ghost | death / depart | 종료 시 | synth:down | 공통 경로, 조건부 | 전용 사망·억제 여부 대조 | SFX-LIFE |
| 적 bat / bat | flight / wing | 이동 시 | — | bat 26kg · 10, 2, 3, 4, 5, 6, 7, 8, 9 | 발동 wing은 이동과 다름 | SFX-MOVE |
| 적 bat / bat | prepare / attack | 행동 시 | HBT01, HBT02 | bat 26kg · 10, 2, 3, 4, 5, 6, 7, 8, 9 | 전조·발동 구별 필요 | SFX-FOE |
| 적 bat / bat | receive / guard / reaction | 피격 시 | 공격자 hit / block | bat 26kg · 10, 2, 3, 4, 5, 6, 7, 8, 9 | 물성·체급·방어별 반응 부족 | SFX-TARGET |
| 적 bat / bat | death / depart | 종료 시 | synth:down | 공통 경로, 조건부 | 전용 사망·억제 여부 대조 | SFX-LIFE |
| 동맹 ally:guard / hwigyeom | move / foot / cloth | 이동 시 | — | hwigyeom 92kg · 3, 4, 6 | 전용 이동음 없음 | SFX-MOVE |
| 동맹 ally:guard / hwigyeom | prepare / attack | 행동 시 | S01, S09 | hwigyeom 92kg · 3, 4, 6 | 전조·발동 구별 필요 | SFX-FOE |
| 동맹 ally:guard / hwigyeom | receive / guard / reaction | 피격 시 | 공격자 hit / block | hwigyeom 92kg · 3, 4, 6 | 물성·체급·방어별 반응 부족 | SFX-TARGET |
| 동맹 ally:guard / hwigyeom | death / depart | 종료 시 | synth:down | 공통 경로, 조건부 | 전용 사망·억제 여부 대조 | SFX-LIFE |
| 적 human / possessed | move / foot / cloth | 이동 시 | — | human 78kg · 10, 3, 4, 5, 6, 7, 8, 9 | 전용 이동음 없음 | SFX-MOVE |
| 적 human / possessed | prepare / attack | 행동 시 | LA01, LA02 | human 78kg · 10, 3, 4, 5, 6, 7, 8, 9 | 전조·발동 구별 필요 | SFX-FOE |
| 적 human / possessed | receive / guard / reaction | 피격 시 | 공격자 hit / block | human 78kg · 10, 3, 4, 5, 6, 7, 8, 9 | 물성·체급·방어별 반응 부족 | SFX-TARGET |
| 적 human / possessed | death / depart | 종료 시 | synth:down | 공통 경로, 조건부 | 전용 사망·억제 여부 대조 | SFX-LIFE |
| 적 mourner / mourner | move / foot / cloth | 이동 시 | — | mourner 115kg · 10, 3, 4, 5, 6, 7, 8, 9 | 전용 이동음 없음 | SFX-MOVE |
| 적 mourner / mourner | prepare / attack | 행동 시 | HMO01, HMO02 | mourner 115kg · 10, 3, 4, 5, 6, 7, 8, 9 | 전조·발동 구별 필요 | SFX-FOE |
| 적 mourner / mourner | receive / guard / reaction | 피격 시 | 공격자 hit / block | mourner 115kg · 10, 3, 4, 5, 6, 7, 8, 9 | 물성·체급·방어별 반응 부족 | SFX-TARGET |
| 적 mourner / mourner | death / depart | 종료 시 | synth:down | 공통 경로, 조건부 | 전용 사망·억제 여부 대조 | SFX-LIFE |
| boss midboss-stage3 / ferry_warden | move / foot / cloth | 이동 시 | — | ferry_warden 1800kg · 3 | 전용 이동음 없음 | SFX-MOVE |
| boss midboss-stage3 / ferry_warden | prepare / attack | 행동 시 | HWD01, HWD02 | ferry_warden 1800kg · 3 | 전조·발동 구별 필요 | SFX-FOE |
| boss midboss-stage3 / ferry_warden | receive / guard / reaction | 피격 시 | 공격자 hit / block | ferry_warden 1800kg · 3 | 물성·체급·방어별 반응 부족 | SFX-TARGET |
| boss midboss-stage3 / ferry_warden | death / depart | 종료 시 | synth:down | 공통 경로, 조건부 | 전용 사망·억제 여부 대조 | SFX-LIFE |
| npc npc-hwigyeom / hwigyeom | move / foot / cloth | 이동 시 | — | hwigyeom 92kg · 3 | 전용 이동음 없음 | SFX-MOVE |
| npc npc-hwigyeom / hwigyeom | prepare / attack | 행동 시 | S01, S09 | hwigyeom 92kg · 3 | 전조·발동 구별 필요 | SFX-FOE |
| npc npc-hwigyeom / hwigyeom | receive / guard / reaction | 피격 시 | 공격자 hit / block | hwigyeom 92kg · 3 | 물성·체급·방어별 반응 부족 | SFX-TARGET |
| npc npc-hwigyeom / hwigyeom | death / depart | 종료 시 | synth:down | 공통 경로, 조건부 | 전용 사망·억제 여부 대조 | SFX-LIFE |
| 호송 object:gate / refuge_gate | move / foot / cloth | 고정체 | — | fixed 고정 · 4 | 전용 이동음 없음 | — |
| 호송 object:gate / refuge_gate | prepare / attack | 직접 공격 미확인 | — | fixed 고정 · 4 | 배치·호송 전용 | — |
| 호송 object:gate / refuge_gate | receive / guard / reaction | 피격 시 | 공격자 hit / block | fixed 고정 · 4 | 물성·체급·방어별 반응 부족 | SFX-TARGET |
| 호송 object:gate / refuge_gate | death / depart | 종료 시 | synth:down | 공통 경로, 조건부 | 전용 사망·억제 여부 대조 | SFX-LIFE |
| 동맹 ally:healer / village_healer | move / foot / cloth | 이동 시 | — | medium 60kg · 4 | 전용 이동음 없음 | SFX-MOVE |
| 동맹 ally:healer / village_healer | prepare / attack | 행동 시 | M01 | medium 60kg · 4 | 전조·발동 구별 필요 | SFX-FOE |
| 동맹 ally:healer / village_healer | receive / guard / reaction | 피격 시 | 공격자 hit / block | medium 60kg · 4 | 물성·체급·방어별 반응 부족 | SFX-TARGET |
| 동맹 ally:healer / village_healer | death / depart | 종료 시 | synth:down | 공통 경로, 조건부 | 전용 사망·억제 여부 대조 | SFX-LIFE |
| 적 shade / shade | move / foot / cloth | 이동 시 | — | shade 60kg · 4, 5, 7 | 전용 이동음 없음 | SFX-MOVE |
| 적 shade / shade | prepare / attack | 행동 시 | HSH01, HSH02 | shade 60kg · 4, 5, 7 | 전조·발동 구별 필요 | SFX-FOE |
| 적 shade / shade | receive / guard / reaction | 피격 시 | 공격자 hit / block | shade 60kg · 4, 5, 7 | 물성·체급·방어별 반응 부족 | SFX-TARGET |
| 적 shade / shade | death / depart | 종료 시 | synth:down | 공통 경로, 조건부 | 전용 사망·억제 여부 대조 | SFX-LIFE |
| npc npc-chunrye / village_healer | move / foot / cloth | 이동 시 | — | medium 60kg · 4 | 전용 이동음 없음 | SFX-MOVE |
| npc npc-chunrye / village_healer | prepare / attack | 행동 시 | M01 | medium 60kg · 4 | 전조·발동 구별 필요 | SFX-FOE |
| npc npc-chunrye / village_healer | receive / guard / reaction | 피격 시 | 공격자 hit / block | medium 60kg · 4 | 물성·체급·방어별 반응 부족 | SFX-TARGET |
| npc npc-chunrye / village_healer | death / depart | 종료 시 | synth:down | 공통 경로, 조건부 | 전용 사망·억제 여부 대조 | SFX-LIFE |
| ally npc-hwigyeom / hwigyeom | move / foot / cloth | 이동 시 | — | hwigyeom 92kg · 4 | 전용 이동음 없음 | SFX-MOVE |
| ally npc-hwigyeom / hwigyeom | prepare / attack | 행동 시 | S01, S09 | hwigyeom 92kg · 4 | 전조·발동 구별 필요 | SFX-FOE |
| ally npc-hwigyeom / hwigyeom | receive / guard / reaction | 피격 시 | 공격자 hit / block | hwigyeom 92kg · 4 | 물성·체급·방어별 반응 부족 | SFX-TARGET |
| ally npc-hwigyeom / hwigyeom | death / depart | 종료 시 | synth:down | 공통 경로, 조건부 | 전용 사망·억제 여부 대조 | SFX-LIFE |
| target objective / refuge_gate | move / foot / cloth | 고정체 | — | fixed 고정 · 4 | 전용 이동음 없음 | — |
| target objective / refuge_gate | prepare / attack | 직접 공격 미확인 | — | fixed 고정 · 4 | 배치·호송 전용 | — |
| target objective / refuge_gate | receive / guard / reaction | 피격 시 | 공격자 hit / block | fixed 고정 · 4 | 물성·체급·방어별 반응 부족 | SFX-TARGET |
| target objective / refuge_gate | death / depart | 종료 시 | synth:down | 공통 경로, 조건부 | 전용 사망·억제 여부 대조 | SFX-LIFE |
| 호송 object:civilian / field_stretcher | move / foot / cloth | 이동 시 | — | litter 100kg · 6 | 전용 이동음 없음 | SFX-MOVE |
| 호송 object:civilian / field_stretcher | prepare / attack | 직접 공격 미확인 | — | litter 100kg · 6 | 배치·호송 전용 | — |
| 호송 object:civilian / field_stretcher | receive / guard / reaction | 피격 시 | 공격자 hit / block | litter 100kg · 6 | 물성·체급·방어별 반응 부족 | SFX-TARGET |
| 호송 object:civilian / field_stretcher | death / depart | 종료 시 | synth:down | 공통 경로, 조건부 | 전용 사망·억제 여부 대조 | SFX-LIFE |
| ally ally-ropeguard / hwigyeom | move / foot / cloth | 이동 시 | — | hwigyeom 92kg · 6 | 전용 이동음 없음 | SFX-MOVE |
| ally ally-ropeguard / hwigyeom | prepare / attack | 행동 시 | S01, S09 | hwigyeom 92kg · 6 | 전조·발동 구별 필요 | SFX-FOE |
| ally ally-ropeguard / hwigyeom | receive / guard / reaction | 피격 시 | 공격자 hit / block | hwigyeom 92kg · 6 | 물성·체급·방어별 반응 부족 | SFX-TARGET |
| ally ally-ropeguard / hwigyeom | death / depart | 종료 시 | synth:down | 공통 경로, 조건부 | 전용 사망·억제 여부 대조 | SFX-LIFE |
| 적 lantern / lantern | flight / wing | 이동 시 | — | lantern 52kg · 10, 6, 7, 8, 9 | 발동 wing은 이동과 다름 | SFX-MOVE |
| 적 lantern / lantern | prepare / attack | 행동 시 | HLN01, HLN02 | lantern 52kg · 10, 6, 7, 8, 9 | 전조·발동 구별 필요 | SFX-FOE |
| 적 lantern / lantern | receive / guard / reaction | 피격 시 | 공격자 hit / block | lantern 52kg · 10, 6, 7, 8, 9 | 물성·체급·방어별 반응 부족 | SFX-TARGET |
| 적 lantern / lantern | death / depart | 종료 시 | synth:down | 공통 경로, 조건부 | 전용 사망·억제 여부 대조 | SFX-LIFE |
| boss midboss-stage6 / pier_warden | move / foot / cloth | 이동 시 | — | pier_warden 2200kg · 6 | 전용 이동음 없음 | SFX-MOVE |
| boss midboss-stage6 / pier_warden | prepare / attack | 행동 시 | HWD01, HWD02 | pier_warden 2200kg · 6 | 전조·발동 구별 필요 | SFX-FOE |
| boss midboss-stage6 / pier_warden | receive / guard / reaction | 피격 시 | 공격자 hit / block | pier_warden 2200kg · 6 | 물성·체급·방어별 반응 부족 | SFX-TARGET |
| boss midboss-stage6 / pier_warden | death / depart | 종료 시 | synth:down | 공통 경로, 조건부 | 전용 사망·억제 여부 대조 | SFX-LIFE |
| target objective / field_stretcher | move / foot / cloth | 이동 시 | — | litter 100kg · 6 | 전용 이동음 없음 | SFX-MOVE |
| target objective / field_stretcher | prepare / attack | 직접 공격 미확인 | — | litter 100kg · 6 | 배치·호송 전용 | — |
| target objective / field_stretcher | receive / guard / reaction | 피격 시 | 공격자 hit / block | litter 100kg · 6 | 물성·체급·방어별 반응 부족 | SFX-TARGET |
| target objective / field_stretcher | death / depart | 종료 시 | synth:down | 공통 경로, 조건부 | 전용 사망·억제 여부 대조 | SFX-LIFE |
| 동맹 ally:healer / woodcutter | move / foot / cloth | 이동 시 | — | woodcutter 75kg · 7 | 전용 이동음 없음 | SFX-MOVE |
| 동맹 ally:healer / woodcutter | prepare / attack | 행동 시 | M01 | woodcutter 75kg · 7 | 전조·발동 구별 필요 | SFX-FOE |
| 동맹 ally:healer / woodcutter | receive / guard / reaction | 피격 시 | 공격자 hit / block | woodcutter 75kg · 7 | 물성·체급·방어별 반응 부족 | SFX-TARGET |
| 동맹 ally:healer / woodcutter | death / depart | 종료 시 | synth:down | 공통 경로, 조건부 | 전용 사망·억제 여부 대조 | SFX-LIFE |
| 동맹 ally:healer / village_woman | move / foot / cloth | 이동 시 | — | villager 65kg · 7 | 전용 이동음 없음 | SFX-MOVE |
| 동맹 ally:healer / village_woman | prepare / attack | 행동 시 | M01 | villager 65kg · 7 | 전조·발동 구별 필요 | SFX-FOE |
| 동맹 ally:healer / village_woman | receive / guard / reaction | 피격 시 | 공격자 hit / block | villager 65kg · 7 | 물성·체급·방어별 반응 부족 | SFX-TARGET |
| 동맹 ally:healer / village_woman | death / depart | 종료 시 | synth:down | 공통 경로, 조건부 | 전용 사망·억제 여부 대조 | SFX-LIFE |
| npc resident-1 / woodcutter | move / foot / cloth | 이동 시 | — | woodcutter 75kg · 7 | 전용 이동음 없음 | SFX-MOVE |
| npc resident-1 / woodcutter | prepare / attack | 행동 시 | M01 | woodcutter 75kg · 7 | 전조·발동 구별 필요 | SFX-FOE |
| npc resident-1 / woodcutter | receive / guard / reaction | 피격 시 | 공격자 hit / block | woodcutter 75kg · 7 | 물성·체급·방어별 반응 부족 | SFX-TARGET |
| npc resident-1 / woodcutter | death / depart | 종료 시 | synth:down | 공통 경로, 조건부 | 전용 사망·억제 여부 대조 | SFX-LIFE |
| npc resident-2 / village_woman | move / foot / cloth | 이동 시 | — | villager 65kg · 7 | 전용 이동음 없음 | SFX-MOVE |
| npc resident-2 / village_woman | prepare / attack | 행동 시 | M01 | villager 65kg · 7 | 전조·발동 구별 필요 | SFX-FOE |
| npc resident-2 / village_woman | receive / guard / reaction | 피격 시 | 공격자 hit / block | villager 65kg · 7 | 물성·체급·방어별 반응 부족 | SFX-TARGET |
| npc resident-2 / village_woman | death / depart | 종료 시 | synth:down | 공통 경로, 조건부 | 전용 사망·억제 여부 대조 | SFX-LIFE |
| npc resident-3 / woodcutter | move / foot / cloth | 이동 시 | — | woodcutter 75kg · 7 | 전용 이동음 없음 | SFX-MOVE |
| npc resident-3 / woodcutter | prepare / attack | 행동 시 | M01 | woodcutter 75kg · 7 | 전조·발동 구별 필요 | SFX-FOE |
| npc resident-3 / woodcutter | receive / guard / reaction | 피격 시 | 공격자 hit / block | woodcutter 75kg · 7 | 물성·체급·방어별 반응 부족 | SFX-TARGET |
| npc resident-3 / woodcutter | death / depart | 종료 시 | synth:down | 공통 경로, 조건부 | 전용 사망·억제 여부 대조 | SFX-LIFE |
| target bier-knot-0 / binding_post | move / foot / cloth | 고정체 | — | fixed 고정 · 8 | 전용 이동음 없음 | — |
| target bier-knot-0 / binding_post | prepare / attack | 직접 공격 미확인 | — | fixed 고정 · 8 | 배치·호송 전용 | — |
| target bier-knot-0 / binding_post | receive / guard / reaction | 피격 시 | 공격자 hit / block | fixed 고정 · 8 | 물성·체급·방어별 반응 부족 | SFX-TARGET |
| target bier-knot-0 / binding_post | death / depart | 종료 시 | synth:down | 공통 경로, 조건부 | 전용 사망·억제 여부 대조 | SFX-LIFE |
| target bier-knot-1 / binding_post | move / foot / cloth | 고정체 | — | fixed 고정 · 8 | 전용 이동음 없음 | — |
| target bier-knot-1 / binding_post | prepare / attack | 직접 공격 미확인 | — | fixed 고정 · 8 | 배치·호송 전용 | — |
| target bier-knot-1 / binding_post | receive / guard / reaction | 피격 시 | 공격자 hit / block | fixed 고정 · 8 | 물성·체급·방어별 반응 부족 | SFX-TARGET |
| target bier-knot-1 / binding_post | death / depart | 종료 시 | synth:down | 공통 경로, 조건부 | 전용 사망·억제 여부 대조 | SFX-LIFE |
| boss boss / empty_bier | move / foot / cloth | 이동 시 | — | empty_bier 180kg · 8 | 전용 이동음 없음 | SFX-MOVE |
| boss boss / empty_bier | prepare / attack | 행동 시 | HMO01, HMO02 | empty_bier 180kg · 8 | 전조·발동 구별 필요 | SFX-FOE |
| boss boss / empty_bier | receive / guard / reaction | 피격 시 | 공격자 hit / block | empty_bier 180kg · 8 | 물성·체급·방어별 반응 부족 | SFX-TARGET |
| boss boss / empty_bier | death / depart | 종료 시 | synth:down | 공통 경로, 조건부 | 전용 사망·억제 여부 대조 | SFX-LIFE |
| 적 warden / warden | move / foot / cloth | 이동 시 | — | warden 300kg · 8 | 전용 이동음 없음 | SFX-MOVE |
| 적 warden / warden | prepare / attack | 행동 시 | HWD01, HWD02 | warden 300kg · 8 | 전조·발동 구별 필요 | SFX-FOE |
| 적 warden / warden | receive / guard / reaction | 피격 시 | 공격자 hit / block | warden 300kg · 8 | 물성·체급·방어별 반응 부족 | SFX-TARGET |
| 적 warden / warden | death / depart | 종료 시 | synth:down | 공통 경로, 조건부 | 전용 사망·억제 여부 대조 | SFX-LIFE |
| 동맹 ally:medium / sodan | move / foot / cloth | 이동 시 | — | sodan 58kg · 9 | 전용 이동음 없음 | SFX-MOVE |
| 동맹 ally:medium / sodan | prepare / attack | 행동 시 | O01, O06 | sodan 58kg · 9 | 전조·발동 구별 필요 | SFX-FOE |
| 동맹 ally:medium / sodan | receive / guard / reaction | 피격 시 | 공격자 hit / block | sodan 58kg · 9 | 물성·체급·방어별 반응 부족 | SFX-TARGET |
| 동맹 ally:medium / sodan | death / depart | 종료 시 | synth:down | 공통 경로, 조건부 | 전용 사망·억제 여부 대조 | SFX-LIFE |
| npc npc-sodan / sodan | move / foot / cloth | 이동 시 | — | sodan 58kg · 9 | 전용 이동음 없음 | SFX-MOVE |
| npc npc-sodan / sodan | prepare / attack | 행동 시 | O01, O06 | sodan 58kg · 9 | 전조·발동 구별 필요 | SFX-FOE |
| npc npc-sodan / sodan | receive / guard / reaction | 피격 시 | 공격자 hit / block | sodan 58kg · 9 | 물성·체급·방어별 반응 부족 | SFX-TARGET |
| npc npc-sodan / sodan | death / depart | 종료 시 | synth:down | 공통 경로, 조건부 | 전용 사망·억제 여부 대조 | SFX-LIFE |
| boss boss / sodan | move / foot / cloth | 이동 시 | — | sodan 58kg · 10 | 전용 이동음 없음 | SFX-MOVE |
| boss boss / sodan | prepare / attack | 행동 시 | O01, O09, O10 | sodan 58kg · 10 | 전조·발동 구별 필요 | SFX-FOE |
| boss boss / sodan | receive / guard / reaction | 피격 시 | 공격자 hit / block | sodan 58kg · 10 | 물성·체급·방어별 반응 부족 | SFX-TARGET |
| boss boss / sodan | death / depart | 종료 시 | synth:down | 공통 경로, 조건부 | 전용 사망·억제 여부 대조 | SFX-LIFE |
| target sodan-binding / binding_wood | move / foot / cloth | 고정체 | — | fixed 고정 · 10 | 전용 이동음 없음 | — |
| target sodan-binding / binding_wood | prepare / attack | 직접 공격 미확인 | — | fixed 고정 · 10 | 배치·호송 전용 | — |
| target sodan-binding / binding_wood | receive / guard / reaction | 피격 시 | 공격자 hit / block | fixed 고정 · 10 | 물성·체급·방어별 반응 부족 | SFX-TARGET |
| target sodan-binding / binding_wood | death / depart | 종료 시 | synth:down | 공통 경로, 조건부 | 전용 사망·억제 여부 대조 | SFX-LIFE |
| 영웅 mage / damheo | move / foot / cloth | 이동 시 | step-1, step-2, step-3, step-4, step-5 | damheo 75kg · 정의 | HPX strike · 비활성 감쇠 | — |
| 영웅 mage / damheo | prepare / attack | 행동 시 | 기예 표 | damheo 75kg · 정의 | 태세·충전 참조 | — |
| 영웅 mage / damheo | receive / guard / reaction | 피격 시 | 공격자 hit / block | damheo 75kg · 정의 | 물성·체급·방어별 반응 부족 | SFX-TARGET |
| 영웅 mage / damheo | death / depart | 종료 시 | synth:down | 공통 경로, 조건부 | 전용 사망·억제 여부 대조 | SFX-LIFE |
| 영웅 archer / seolo | move / foot / cloth | 이동 시 | step-1, step-2, step-3, step-4, step-5 | seolo 72kg · 정의 | HPX strike · 비활성 감쇠 | — |
| 영웅 archer / seolo | prepare / attack | 행동 시 | 기예 표 | seolo 72kg · 정의 | 태세·충전 참조 | — |
| 영웅 archer / seolo | receive / guard / reaction | 피격 시 | 공격자 hit / block | seolo 72kg · 정의 | 물성·체급·방어별 반응 부족 | SFX-TARGET |
| 영웅 archer / seolo | death / depart | 종료 시 | synth:down | 공통 경로, 조건부 | 전용 사망·억제 여부 대조 | SFX-LIFE |
| 영웅 knight / hwigyeom | move / foot / cloth | 이동 시 | step-1, step-2, step-3, step-4, step-5 | hwigyeom 92kg · 정의 | HPX strike · 비활성 감쇠 | — |
| 영웅 knight / hwigyeom | prepare / attack | 행동 시 | 기예 표 | hwigyeom 92kg · 정의 | 태세·충전 참조 | — |
| 영웅 knight / hwigyeom | receive / guard / reaction | 피격 시 | 공격자 hit / block | hwigyeom 92kg · 정의 | 물성·체급·방어별 반응 부족 | SFX-TARGET |
| 영웅 knight / hwigyeom | death / depart | 종료 시 | synth:down | 공통 경로, 조건부 | 전용 사망·억제 여부 대조 | SFX-LIFE |
| 영웅 occultist / sodan | move / foot / cloth | 이동 시 | step-1, step-2, step-3, step-4, step-5 | sodan 58kg · 정의 | HPX strike · 비활성 감쇠 | — |
| 영웅 occultist / sodan | prepare / attack | 행동 시 | 기예 표 | sodan 58kg · 정의 | 태세·충전 참조 | — |
| 영웅 occultist / sodan | receive / guard / reaction | 피격 시 | 공격자 hit / block | sodan 58kg · 정의 | 물성·체급·방어별 반응 부족 | SFX-TARGET |
| 영웅 occultist / sodan | death / depart | 종료 시 | synth:down | 공통 경로, 조건부 | 전용 사망·억제 여부 대조 | SFX-LIFE |
| 소환 stalker / summon_stalker | move / foot / cloth | 이동 시 | — | summon:stalker 50kg · 정의 | 전용 이동음 없음 | SFX-MOVE |
| 소환 stalker / summon_stalker | prepare / attack | 행동 시 | 소환자 기예 | summon:stalker 50kg · 정의 | 전조·발동 구별 필요 | SFX-SPIRIT |
| 소환 stalker / summon_stalker | receive / guard / reaction | 피격 시 | 공격자 hit / block | summon:stalker 50kg · 정의 | 물성·체급·방어별 반응 부족 | SFX-TARGET |
| 소환 stalker / summon_stalker | death / depart | 종료 시 | spirit_depart | 공통 경로, 조건부 | 전용 사망·억제 여부 대조 | SFX-LIFE |
| 소환 charger / summon_charger | move / foot / cloth | 이동 시 | — | summon:charger 100kg · 정의 | 전용 이동음 없음 | SFX-MOVE |
| 소환 charger / summon_charger | prepare / attack | 행동 시 | 소환자 기예 | summon:charger 100kg · 정의 | 전조·발동 구별 필요 | SFX-SPIRIT |
| 소환 charger / summon_charger | receive / guard / reaction | 피격 시 | 공격자 hit / block | summon:charger 100kg · 정의 | 물성·체급·방어별 반응 부족 | SFX-TARGET |
| 소환 charger / summon_charger | death / depart | 종료 시 | spirit_depart | 공통 경로, 조건부 | 전용 사망·억제 여부 대조 | SFX-LIFE |
| 소환 host / summon_host | move / foot / cloth | 이동 시 | — | summon:host 180kg · 정의 | 전용 이동음 없음 | SFX-MOVE |
| 소환 host / summon_host | prepare / attack | 행동 시 | 소환자 기예 | summon:host 180kg · 정의 | 전조·발동 구별 필요 | SFX-SPIRIT |
| 소환 host / summon_host | receive / guard / reaction | 피격 시 | 공격자 hit / block | summon:host 180kg · 정의 | 물성·체급·방어별 반응 부족 | SFX-TARGET |
| 소환 host / summon_host | death / depart | 종료 시 | spirit_depart | 공통 경로, 조건부 | 전용 사망·억제 여부 대조 | SFX-LIFE |
| 소환 lantern / summon_lantern | move / foot / cloth | 이동 시 | — | summon:lantern 35kg · 정의 | 전용 이동음 없음 | SFX-MOVE |
| 소환 lantern / summon_lantern | prepare / attack | 행동 시 | 소환자 기예 | summon:lantern 35kg · 정의 | 전조·발동 구별 필요 | SFX-SPIRIT |
| 소환 lantern / summon_lantern | receive / guard / reaction | 피격 시 | 공격자 hit / block | summon:lantern 35kg · 정의 | 물성·체급·방어별 반응 부족 | SFX-TARGET |
| 소환 lantern / summon_lantern | death / depart | 종료 시 | spirit_depart | 공통 경로, 조건부 | 전용 사망·억제 여부 대조 | SFX-LIFE |
| 소환 warden / summon_warden | move / foot / cloth | 이동 시 | — | summon:warden 95kg · 정의 | 전용 이동음 없음 | SFX-MOVE |
| 소환 warden / summon_warden | prepare / attack | 행동 시 | 소환자 기예 | summon:warden 95kg · 정의 | 전조·발동 구별 필요 | SFX-SPIRIT |
| 소환 warden / summon_warden | receive / guard / reaction | 피격 시 | 공격자 hit / block | summon:warden 95kg · 정의 | 물성·체급·방어별 반응 부족 | SFX-TARGET |
| 소환 warden / summon_warden | death / depart | 종료 시 | spirit_depart | 공통 경로, 조건부 | 전용 사망·억제 여부 대조 | SFX-LIFE |
| 소환 eater / summon_eater | move / foot / cloth | 이동 시 | — | summon:eater 220kg · 정의 | 전용 이동음 없음 | SFX-MOVE |
| 소환 eater / summon_eater | prepare / attack | 행동 시 | 소환자 기예 | summon:eater 220kg · 정의 | 전조·발동 구별 필요 | SFX-SPIRIT |
| 소환 eater / summon_eater | receive / guard / reaction | 피격 시 | 공격자 hit / block | summon:eater 220kg · 정의 | 물성·체급·방어별 반응 부족 | SFX-TARGET |
| 소환 eater / summon_eater | death / depart | 종료 시 | spirit_depart | 공통 경로, 조건부 | 전용 사망·억제 여부 대조 | SFX-LIFE |
| 소환 echo / summon_echo | move / foot / cloth | 이동 시 | — | summon:echo 40kg · 정의 | 전용 이동음 없음 | SFX-MOVE |
| 소환 echo / summon_echo | prepare / attack | 행동 시 | 소환자 기예 | summon:echo 40kg · 정의 | 전조·발동 구별 필요 | SFX-SPIRIT |
| 소환 echo / summon_echo | receive / guard / reaction | 피격 시 | 공격자 hit / block | summon:echo 40kg · 정의 | 물성·체급·방어별 반응 부족 | SFX-TARGET |
| 소환 echo / summon_echo | death / depart | 종료 시 | spirit_depart | 공통 경로, 조건부 | 전용 사망·억제 여부 대조 | SFX-LIFE |
| 소환 earthbound / summon_earthbound | move / foot / cloth | 고정체 | — | summon:earthbound 고정 · 정의 | 전용 이동음 없음 | — |
| 소환 earthbound / summon_earthbound | prepare / attack | 행동 시 | 소환자 기예 | summon:earthbound 고정 · 정의 | 전조·발동 구별 필요 | SFX-SPIRIT |
| 소환 earthbound / summon_earthbound | receive / guard / reaction | 피격 시 | 공격자 hit / block | summon:earthbound 고정 · 정의 | 물성·체급·방어별 반응 부족 | SFX-TARGET |
| 소환 earthbound / summon_earthbound | death / depart | 종료 시 | spirit_depart | 공통 경로, 조건부 | 전용 사망·억제 여부 대조 | SFX-LIFE |

## 일반 공격 fallback · 실제 분기에서 전용 동작이 선점할 수 있음

| 대상 | 사건 / phase | 적용 | 현재 원천 · Recipe | 근거 | 진단 / 무음 사유 | 인계 |
| --- | --- | --- | --- | --- | --- | --- |
| M01 기파 | attack / hit | ally:daoist, ally:healer, npc-chunrye, resident-1, resident-2, resident-3 | synth:fire → synth:qiHit | 일반 투사체 조건식만 | 전용음·실발행 추가 검증 | SFX-FOE |
| M06 화호 | attack / hit | ally:daoist | synth:fire → enemy_hit / hit | 일반 투사체 조건식만 | 전용음·실발행 추가 검증 | SFX-FOE |
| S01 도약참 | attack / hit | ally-ropeguard, ally:guard, ally:porter, ally:scout, npc-hwigyeom, npc-woodcutter | sword_swing / sword → enemy_hit / hit | 일반 투사체 조건식만 | 전용음·실발행 추가 검증 | SFX-FOE |
| S09 월영참 | attack / hit | ally-ropeguard, ally:guard, ally:porter, ally:scout, npc-hwigyeom, npc-woodcutter | sword_swing / sword → enemy_hit / hit | 일반 투사체 조건식만 | 전용음·실발행 추가 검증 | SFX-FOE |
| S99 파성진 | attack / hit | 호환 정의 · 배치 미확인 | sword_swing / sword → enemy_hit / hit | 일반 투사체 조건식만 | 활성 집계 제외 | SFX-LEGACY |
| O01 혼령탄 | attack / hit | ally:medium, boss, npc-sodan | synth:spiritCast → synth:spiritImpact | 일반 투사체 조건식만 | 전용음·실발행 추가 검증 | SFX-FOE |
| O06 쇠망부 | attack / hit | ally:medium, npc-sodan | synth:spiritCast → synth:spiritImpact | 일반 투사체 조건식만 | 전용음·실발행 추가 검증 | SFX-FOE |
| O09 섭혼부 | attack / hit | boss | synth:spiritCast → synth:spiritImpact | 일반 투사체 조건식만 | 전용음·실발행 추가 검증 | SFX-FOE |
| O10 지박부 | attack / hit | boss | synth:spiritCast → synth:spiritImpact | 일반 투사체 조건식만 | 전용음·실발행 추가 검증 | SFX-FOE |
| O99 백귀야행 | attack / hit | 호환 정의 · 배치 미확인 | synth:spiritCast → synth:spiritImpact | 일반 투사체 조건식만 | 활성 집계 제외 | SFX-LEGACY |
| LO08 악령진 | attack / hit | 호환 정의 · 배치 미확인 | synth:spiritCast → synth:spiritImpact | 일반 투사체 조건식만 | 활성 집계 제외 | SFX-LEGACY |
| LO09 봉혼부 | attack / hit | 호환 정의 · 배치 미확인 | synth:spiritCast → synth:spiritImpact | 일반 투사체 조건식만 | 활성 집계 제외 | SFX-LEGACY |
| LO10 연쇄원한 | attack / hit | 호환 정의 · 배치 미확인 | synth:spiritCast → synth:spiritImpact | 일반 투사체 조건식만 | 활성 집계 제외 | SFX-LEGACY |
| LO13 돌격귀의 씨앗 | attack / hit | 호환 정의 · 배치 미확인 | synth:spiritCast → synth:spiritImpact | 일반 투사체 조건식만 | 활성 집계 제외 | SFX-LEGACY |
| LO14 수호령의 씨앗 | attack / hit | 호환 정의 · 배치 미확인 | synth:spiritCast → synth:spiritImpact | 일반 투사체 조건식만 | 활성 집계 제외 | SFX-LEGACY |
| LO15 귀문의 씨앗 | attack / hit | 호환 정의 · 배치 미확인 | synth:spiritCast → synth:spiritImpact | 일반 투사체 조건식만 | 활성 집계 제외 | SFX-LEGACY |
| LO99 백귀야행 | attack / hit | 호환 정의 · 배치 미확인 | synth:spiritCast → synth:spiritImpact | 일반 투사체 조건식만 | 활성 집계 제외 | SFX-LEGACY |
| LM01 화염탄 | attack / hit | 호환 정의 · 배치 미확인 | synth:fire → enemy_hit / hit | 일반 투사체 조건식만 | 활성 집계 제외 | SFX-LEGACY |
| LM02 반사화구 | attack / hit | 호환 정의 · 배치 미확인 | synth:fire → enemy_hit / hit | 일반 투사체 조건식만 | 활성 집계 제외 | SFX-LEGACY |
| LM03 서리구 | attack / hit | 호환 정의 · 배치 미확인 | synth:fire → enemy_hit / hit | 일반 투사체 조건식만 | 활성 집계 제외 | SFX-LEGACY |
| LM04 전격핵 | attack / hit | 호환 정의 · 배치 미확인 | synth:fire → enemy_hit / hit | 일반 투사체 조건식만 | 활성 집계 제외 | SFX-LEGACY |
| LM05 유성 인장 | attack / hit | 호환 정의 · 배치 미확인 | synth:charge → enemy_hit / hit | 일반 투사체 조건식만 | 활성 집계 제외 | SFX-LEGACY |
| LM06 성화 산개 | attack / hit | 호환 정의 · 배치 미확인 | synth:fire → enemy_hit / hit | 일반 투사체 조건식만 | 활성 집계 제외 | SFX-LEGACY |
| LM07 뇌전 인장 | attack / hit | 호환 정의 · 배치 미확인 | synth:fire → enemy_hit / hit | 일반 투사체 조건식만 | 활성 집계 제외 | SFX-LEGACY |
| LM08 극지의 핵 | attack / hit | 호환 정의 · 배치 미확인 | synth:fire → enemy_hit / hit | 일반 투사체 조건식만 | 활성 집계 제외 | SFX-LEGACY |
| LM09 빙벽핵 | attack / hit | 호환 정의 · 배치 미확인 | synth:fire → enemy_hit / hit | 일반 투사체 조건식만 | 활성 집계 제외 | SFX-LEGACY |
| LM10 잔류 전류 | attack / hit | 호환 정의 · 배치 미확인 | synth:fire → enemy_hit / hit | 일반 투사체 조건식만 | 활성 집계 제외 | SFX-LEGACY |
| LM11 빙하 파쇄 | attack / hit | 호환 정의 · 배치 미확인 | synth:fire → enemy_hit / hit | 일반 투사체 조건식만 | 활성 집계 제외 | SFX-LEGACY |
| LM12 전격 공명 | attack / hit | 호환 정의 · 배치 미확인 | synth:fire → enemy_hit / hit | 일반 투사체 조건식만 | 활성 집계 제외 | SFX-LEGACY |
| LA01 철시 | attack / hit | human | bow_release / arrow → bow_hit / arrowhit | 일반 투사체 조건식만 | 전용음·실발행 추가 검증 | SFX-FOE |
| LA02 관통시 | attack / hit | human | bow_release / arrow → bow_hit / arrowhit | 일반 투사체 조건식만 | 전용음·실발행 추가 검증 | SFX-FOE |
| LA03 도탄시 | attack / hit | 호환 정의 · 배치 미확인 | bow_release / arrow → bow_hit / arrowhit | 일반 투사체 조건식만 | 활성 집계 제외 | SFX-LEGACY |
| LA04 삼연시 | attack / hit | 호환 정의 · 배치 미확인 | bow_release / arrow → bow_hit / arrowhit | 일반 투사체 조건식만 | 활성 집계 제외 | SFX-LEGACY |
| LA05 중량쐐기 | attack / hit | 호환 정의 · 배치 미확인 | bow_release / arrow → bow_hit / arrowhit | 일반 투사체 조건식만 | 활성 집계 제외 | SFX-LEGACY |
| LA06 구속시 | attack / hit | 호환 정의 · 배치 미확인 | bow_release / arrow → bow_hit / arrowhit | 일반 투사체 조건식만 | 활성 집계 제외 | SFX-LEGACY |
| LA07 파갑시 | attack / hit | 호환 정의 · 배치 미확인 | bow_release / arrow → bow_hit / arrowhit | 일반 투사체 조건식만 | 활성 집계 제외 | SFX-LEGACY |
| LA08 시한폭발시 | attack / hit | 호환 정의 · 배치 미확인 | bow_release / arrow → bow_hit / arrowhit | 일반 투사체 조건식만 | 활성 집계 제외 | SFX-LEGACY |
| LA09 견인시 | attack / hit | 호환 정의 · 배치 미확인 | bow_release / arrow → bow_hit / arrowhit | 일반 투사체 조건식만 | 활성 집계 제외 | SFX-LEGACY |
| LA10 균열표식 | attack / hit | 호환 정의 · 배치 미확인 | bow_release / arrow → bow_hit / arrowhit | 일반 투사체 조건식만 | 활성 집계 제외 | SFX-LEGACY |
| LA11 낙우시 | attack / hit | 호환 정의 · 배치 미확인 | bow_release / arrow → bow_hit / arrowhit | 일반 투사체 조건식만 | 활성 집계 제외 | SFX-LEGACY |
| LA12 회귀시 | attack / hit | 호환 정의 · 배치 미확인 | bow_release / arrow → bow_hit / arrowhit | 일반 투사체 조건식만 | 활성 집계 제외 | SFX-LEGACY |
| LM13 화염혜성 | attack / hit | 호환 정의 · 배치 미확인 | synth:fire → enemy_hit / hit | 일반 투사체 조건식만 | 활성 집계 제외 | SFX-LEGACY |
| LM14 빙하구 | attack / hit | 호환 정의 · 배치 미확인 | synth:fire → enemy_hit / hit | 일반 투사체 조건식만 | 활성 집계 제외 | SFX-LEGACY |
| LM15 뇌운핵 | attack / hit | 호환 정의 · 배치 미확인 | synth:fire → enemy_hit / hit | 일반 투사체 조건식만 | 활성 집계 제외 | SFX-LEGACY |
| LA13 유도 화살 | attack / hit | 호환 정의 · 배치 미확인 | bow_release / arrow → bow_hit / arrowhit | 일반 투사체 조건식만 | 활성 집계 제외 | SFX-LEGACY |
| LA14 풍절시 | attack / hit | 호환 정의 · 배치 미확인 | bow_release / arrow → bow_hit / arrowhit | 일반 투사체 조건식만 | 활성 집계 제외 | SFX-LEGACY |
| LA15 추격 성좌 | attack / hit | 호환 정의 · 배치 미확인 | bow_release / arrow → bow_hit / arrowhit | 일반 투사체 조건식만 | 활성 집계 제외 | SFX-LEGACY |
| LM99 천공 심판 | attack / hit | 호환 정의 · 배치 미확인 | synth:fire → enemy_hit / hit | 일반 투사체 조건식만 | 활성 집계 제외 | SFX-LEGACY |
| LA99 별사냥 | attack / hit | 호환 정의 · 배치 미확인 | bow_release / arrow → bow_hit / arrowhit | 일반 투사체 조건식만 | 활성 집계 제외 | SFX-LEGACY |
| LS01 도약참 | attack / hit | 호환 정의 · 배치 미확인 | sword_swing / sword → enemy_hit / hit | 일반 투사체 조건식만 | 활성 집계 제외 | SFX-LEGACY |
| LS02 낙성강타 | attack / hit | 호환 정의 · 배치 미확인 | sword_swing / sword → enemy_hit / hit | 일반 투사체 조건식만 | 활성 집계 제외 | SFX-LEGACY |
| LS03 회전참 | attack / hit | 호환 정의 · 배치 미확인 | sword_swing / sword → enemy_hit / hit | 일반 투사체 조건식만 | 활성 집계 제외 | SFX-LEGACY |
| LS04 돌파찌르기 | attack / hit | 호환 정의 · 배치 미확인 | sword_swing / sword → enemy_hit / hit | 일반 투사체 조건식만 | 활성 집계 제외 | SFX-LEGACY |
| LS05 충격착지 | attack / hit | 호환 정의 · 배치 미확인 | sword_swing / sword → enemy_hit / hit | 일반 투사체 조건식만 | 활성 집계 제외 | SFX-LEGACY |
| LS06 수호착지 | attack / hit | 호환 정의 · 배치 미확인 | sword_swing / sword → enemy_hit / hit | 일반 투사체 조건식만 | 활성 집계 제외 | SFX-LEGACY |
| LS07 승천참 | attack / hit | 호환 정의 · 배치 미확인 | sword_swing / sword → enemy_hit / hit | 일반 투사체 조건식만 | 활성 집계 제외 | SFX-LEGACY |
| LS08 갈고리도약 | attack / hit | 호환 정의 · 배치 미확인 | sword_swing / sword → enemy_hit / hit | 일반 투사체 조건식만 | 활성 집계 제외 | SFX-LEGACY |
| LS09 반월검기 | attack / hit | 호환 정의 · 배치 미확인 | sword_swing / sword → enemy_hit / hit | 일반 투사체 조건식만 | 활성 집계 제외 | SFX-LEGACY |
| LS10 진공쇄도 | attack / hit | 호환 정의 · 배치 미확인 | sword_swing / sword → enemy_hit / hit | 일반 투사체 조건식만 | 활성 집계 제외 | SFX-LEGACY |
| LS11 방패투척 | attack / hit | 호환 정의 · 배치 미확인 | sword_swing / sword → enemy_hit / hit | 일반 투사체 조건식만 | 활성 집계 제외 | SFX-LEGACY |
| LS12 귀환참 | attack / hit | 호환 정의 · 배치 미확인 | sword_swing / sword → enemy_hit / hit | 일반 투사체 조건식만 | 활성 집계 제외 | SFX-LEGACY |
| LS13 관통돌격 | attack / hit | 호환 정의 · 배치 미확인 | sword_swing / sword → enemy_hit / hit | 일반 투사체 조건식만 | 활성 집계 제외 | SFX-LEGACY |
| LS14 쌍월참 | attack / hit | 호환 정의 · 배치 미확인 | sword_swing / sword → enemy_hit / hit | 일반 투사체 조건식만 | 활성 집계 제외 | SFX-LEGACY |
| LS15 천공도약 | attack / hit | 호환 정의 · 배치 미확인 | sword_swing / sword → enemy_hit / hit | 일반 투사체 조건식만 | 활성 집계 제외 | SFX-LEGACY |
| LS99 파성진 | attack / hit | 호환 정의 · 배치 미확인 | sword_swing / sword → enemy_hit / hit | 일반 투사체 조건식만 | 활성 집계 제외 | SFX-LEGACY |
| HBM01 깨물기 | attack / hit | hound | enemy_impact / impact → enemy_hit / hit | beastMelee | 전용음·실발행 추가 검증 | SFX-FOE |
| HBM02 멧돼지 돌진 | attack / hit | boar | enemy_impact / impact → enemy_hit / hit | beastMelee | 전용음·실발행 추가 검증 | SFX-FOE |
| HBM03 뿔 받기 | attack / hit | stag | enemy_impact / impact → enemy_hit / hit | beastMelee | 전용음·실발행 추가 검증 | SFX-FOE |
| HBT01 울림비명 | attack / hit | bat | enemy_wing / wing → enemy_hit / hit | 일반 투사체 조건식만 | 전용음·실발행 추가 검증 | SFX-FOE |
| HBT02 메아리침 | attack / hit | bat | enemy_wing / wing → enemy_hit / hit | 일반 투사체 조건식만 | 전용음·실발행 추가 검증 | SFX-FOE |
| HGS01 망자의 한숨 | attack / hit | ghost | synth:spiritCast → synth:spiritImpact | 일반 투사체 조건식만 | 전용음·실발행 추가 검증 | SFX-FOE |
| HGS02 상여그늘 | attack / hit | ghost | synth:spiritCast → synth:spiritImpact | 일반 투사체 조건식만 | 전용음·실발행 추가 검증 | SFX-FOE |
| HBR01 뿌리쐐기 | attack / hit | 호환 정의 · 배치 미확인 | sword_swing / sword → enemy_hit / hit | 일반 투사체 조건식만 | 활성 집계 제외 | SFX-LEGACY |
| HBR02 흙울음 | attack / hit | 호환 정의 · 배치 미확인 | sword_swing / sword → enemy_hit / hit | 일반 투사체 조건식만 | 활성 집계 제외 | SFX-LEGACY |
| HLN01 혼불방울 | attack / hit | lantern | synth:spiritCast → synth:spiritImpact | 일반 투사체 조건식만 | 전용음·실발행 추가 검증 | SFX-FOE |
| HLN02 혼무씨 | attack / hit | lantern | synth:spiritCast → synth:spiritImpact | 일반 투사체 조건식만 | 전용음·실발행 추가 검증 | SFX-FOE |
| HSH01 수의가시 | attack / hit | shade | synth:spiritCast → synth:spiritImpact | 일반 투사체 조건식만 | 전용음·실발행 추가 검증 | SFX-FOE |
| HSH02 매듭실 | attack / hit | shade | 전용 경고음 없음 → enemy_hit / hit | enemyEffects | 전용음·실발행 추가 검증 | SFX-FOE |
| HCW01 썩은깃 | attack / hit | crow | enemy_wing / wing → bow_hit / arrowhit | 일반 투사체 조건식만 | 전용음·실발행 추가 검증 | SFX-FOE |
| HCW02 검은깃비 | attack / hit | crow | enemy_wing / wing → bow_hit / arrowhit | 일반 투사체 조건식만 | 전용음·실발행 추가 검증 | SFX-FOE |
| HWD01 장승못 | attack / hit | midboss-stage3, midboss-stage6, warden | enemy_clatter / clatter → enemy_hit / hit | 일반 투사체 조건식만 | 전용음·실발행 추가 검증 | SFX-FOE |
| HWD02 터줏바람 | attack / hit | midboss-stage3, midboss-stage6, warden | 전용 경고음 없음 → enemy_hit / hit | enemyEffects | 전용음·실발행 추가 검증 | SFX-FOE |
| HMO01 곡소리 | attack / hit | boss, mourner | sword_swing / sword → enemy_hit / hit | 일반 투사체 조건식만 | 전용음·실발행 추가 검증 | SFX-FOE |
| HMO02 상여추 | attack / hit | boss, mourner | sword_swing / sword → enemy_hit / hit | 일반 투사체 조건식만 | 전용음·실발행 추가 검증 | SFX-FOE |

## 확정 HPX 물성 · 발 접지 / 충돌

| 대상 | 사건 / phase | 적용 | 현재 원천 · Recipe | 근거 | 진단 / 무음 사유 | 인계 |
| --- | --- | --- | --- | --- | --- | --- |
| grass | foot / slide | 실제 strike | step-1, step-2, step-3, step-4, step-5 · rate 1 | 속력 1.5 m/s | 발 접지 변주, 미끄러짐 별도음 없음 | SFX-STEP |
| grass | wall | 충격 ≥ 2 J/kg | rock_impact · body.wall 2706 Hz | 종류 발행, 재질별 해석 | 대표 변주, 체급·재질 원천 보완 | SFX-BODY |
| grass | landing | 충격 ≥ 2 J/kg | step_jump · body.land 1353 Hz | 종류 발행, 재질별 해석 | 대표 변주, 체급·재질 원천 보완 | SFX-BODY |
| path | foot / slide | 실제 strike | step-1, step-2, step-3, step-4, step-5 · rate 1 | 속력 1.5 m/s | 발 접지 변주, 미끄러짐 별도음 없음 | SFX-STEP |
| path | wall | 충격 ≥ 2 J/kg | rock_impact · body.wall 4100 Hz | 종류 발행, 재질별 해석 | 대표 변주, 체급·재질 원천 보완 | SFX-BODY |
| path | landing | 충격 ≥ 2 J/kg | step_jump · body.land 2050 Hz | 종류 발행, 재질별 해석 | 대표 변주, 체급·재질 원천 보완 | SFX-BODY |
| dirt | foot / slide | 실제 strike | step-1, step-2, step-3, step-4, step-5 · rate 1 | 속력 1.5 m/s | 발 접지 변주, 미끄러짐 별도음 없음 | SFX-STEP |
| dirt | wall | 충격 ≥ 2 J/kg | rock_impact · body.wall 4100 Hz | 종류 발행, 재질별 해석 | 대표 변주, 체급·재질 원천 보완 | SFX-BODY |
| dirt | landing | 충격 ≥ 2 J/kg | step_jump · body.land 2050 Hz | 종류 발행, 재질별 해석 | 대표 변주, 체급·재질 원천 보완 | SFX-BODY |
| rock | foot / slide | 실제 strike | step-1, step-2, step-3, step-4, step-5 · rate 1.045 | 속력 1.5 m/s | 발 접지 변주, 미끄러짐 별도음 없음 | SFX-STEP |
| rock | wall | 충격 ≥ 2 J/kg | rock_impact · body.wall 4100 Hz | 종류 발행, 재질별 해석 | 대표 변주, 체급·재질 원천 보완 | SFX-BODY |
| rock | landing | 충격 ≥ 2 J/kg | step_jump · body.land 2050 Hz | 종류 발행, 재질별 해석 | 대표 변주, 체급·재질 원천 보완 | SFX-BODY |
| stone | foot / slide | 실제 strike | step-1, step-2, step-3, step-4, step-5 · rate 1.045 | 속력 1.5 m/s | 발 접지 변주, 미끄러짐 별도음 없음 | SFX-STEP |
| stone | wall | 충격 ≥ 2 J/kg | rock_impact · body.wall 4100 Hz | 종류 발행, 재질별 해석 | 대표 변주, 체급·재질 원천 보완 | SFX-BODY |
| stone | landing | 충격 ≥ 2 J/kg | step_jump · body.land 2050 Hz | 종류 발행, 재질별 해석 | 대표 변주, 체급·재질 원천 보완 | SFX-BODY |
| wood | foot / slide | 실제 strike | step-1, step-2, step-3, step-4, step-5 · rate 1.045 | 속력 1.5 m/s | 발 접지 변주, 미끄러짐 별도음 없음 | SFX-STEP |
| wood | wall | 충격 ≥ 2 J/kg | enemy_clatter · body.wood 1750 Hz | 종류 발행, 재질별 해석 | 대표 변주, 체급·재질 원천 보완 | SFX-BODY |
| wood | landing | 충격 ≥ 2 J/kg | enemy_clatter · body.wood 1750 Hz | 종류 발행, 재질별 해석 | 대표 변주, 체급·재질 원천 보완 | SFX-BODY |
| wetRock | foot / slide | 실제 strike | step-1, step-2, step-3, step-4, step-5 · rate 0.93 | 속력 1.5 m/s | 발 접지 변주, 미끄러짐 별도음 없음 | SFX-STEP |
| wetRock | wall | 충격 ≥ 2 J/kg | rock_impact · body.wall 2706 Hz | 종류 발행, 재질별 해석 | 대표 변주, 체급·재질 원천 보완 | SFX-BODY |
| wetRock | landing | 충격 ≥ 2 J/kg | step_jump · body.land 1353 Hz | 종류 발행, 재질별 해석 | 대표 변주, 체급·재질 원천 보완 | SFX-BODY |
| wetWood | foot / slide | 실제 strike | step-1, step-2, step-3, step-4, step-5 · rate 0.93 | 속력 1.5 m/s | 발 접지 변주, 미끄러짐 별도음 없음 | SFX-STEP |
| wetWood | wall | 충격 ≥ 2 J/kg | enemy_clatter · body.wood 1155 Hz | 종류 발행, 재질별 해석 | 대표 변주, 체급·재질 원천 보완 | SFX-BODY |
| wetWood | landing | 충격 ≥ 2 J/kg | enemy_clatter · body.wood 1155 Hz | 종류 발행, 재질별 해석 | 대표 변주, 체급·재질 원천 보완 | SFX-BODY |
| mud | foot / slide | 실제 strike | step-1, step-2, step-3, step-4, step-5 · rate 0.93 | 속력 1.5 m/s | 발 접지 변주, 미끄러짐 별도음 없음 | SFX-STEP |
| mud | wall | 충격 ≥ 2 J/kg | rock_impact · body.wall 2706 Hz | 종류 발행, 재질별 해석 | 대표 변주, 체급·재질 원천 보완 | SFX-BODY |
| mud | landing | 충격 ≥ 2 J/kg | step_jump · body.land 1353 Hz | 종류 발행, 재질별 해석 | 대표 변주, 체급·재질 원천 보완 | SFX-BODY |
| ice | foot / slide | 실제 strike | step-1, step-2, step-3, step-4, step-5 · rate 1 | 속력 1.5 m/s | 발 접지 변주, 미끄러짐 별도음 없음 | SFX-STEP |
| ice | wall | 충격 ≥ 2 J/kg | rock_impact · body.wall 4100 Hz | 종류 발행, 재질별 해석 | 대표 변주, 체급·재질 원천 보완 | SFX-BODY |
| ice | landing | 충격 ≥ 2 J/kg | step_jump · body.land 2050 Hz | 종류 발행, 재질별 해석 | 대표 변주, 체급·재질 원천 보완 | SFX-BODY |
| metal | foot / slide | 실제 strike | step-1, step-2, step-3, step-4, step-5 · rate 1 | 속력 1.5 m/s | 발 접지 변주, 미끄러짐 별도음 없음 | SFX-STEP |
| metal | wall | 충격 ≥ 2 J/kg | rock_impact · body.wall 4100 Hz | 종류 발행, 재질별 해석 | 대표 변주, 체급·재질 원천 보완 | SFX-BODY |
| metal | landing | 충격 ≥ 2 J/kg | step_jump · body.land 2050 Hz | 종류 발행, 재질별 해석 | 대표 변주, 체급·재질 원천 보완 | SFX-BODY |
| crystal | foot / slide | 실제 strike | step-1, step-2, step-3, step-4, step-5 · rate 1 | 속력 1.5 m/s | 발 접지 변주, 미끄러짐 별도음 없음 | SFX-STEP |
| crystal | wall | 충격 ≥ 2 J/kg | rock_impact · body.wall 4100 Hz | 종류 발행, 재질별 해석 | 대표 변주, 체급·재질 원천 보완 | SFX-BODY |
| crystal | landing | 충격 ≥ 2 J/kg | step_jump · body.land 2050 Hz | 종류 발행, 재질별 해석 | 대표 변주, 체급·재질 원천 보완 | SFX-BODY |
| actor pair | body contact | 접촉 피해 | hit | 일반 피해 경로 | 두 몸체·한 사건 병합 미확인 | SFX-BODY |
| HPX | jump | 도약 | step_jump / jump | Engine → AudioEngine | 접지 이탈 시점 대조 | SFX-STEP |
| HPX | support / seam / teleport / predict | 의도적 무음 | — | receipt / strike gate | 지속 지지와 예측에는 실제 신규 접촉 없음 | — |

## 서사 · 01 출정 · 정지와 전환

| 대상 | 사건 / phase | 적용 | 현재 원천 · Recipe | 근거 | 진단 / 무음 사유 | 인계 |
| --- | --- | --- | --- | --- | --- | --- |
| 01 V4 | crossing +0.13 | 신규 진입 | gust · 0.17 | ui2-rest → tavernSpatialCue | 승인 · 넘김 소급 금지 | — |
| 01 V4 | listening +0 | 신규 진입 | branch · 0.49 | ui2-rest → tavernSpatialCue | 승인 · 넘김 소급 금지 | — |
| 01 V4 | listening +0.21 | 신규 진입 | step-4 · 0.29 | ui2-rest → tavernSpatialCue | 승인 · 넘김 소급 금지 | — |
| 01 V4 | sighting +0.18 | 신규 진입 | far-animal · 0.24 | ui2-rest → tavernSpatialCue | 승인 · 넘김 소급 금지 | — |
| 01 주막 | 경계 → 전장 | 구간 | canopy, evening, fire → canopy | updateTavernAudio | 승인 · BGM 인계 보존 | — |
| DSS 나루 | 제스처 / 떠남 | 재생 중 | {"canopy":0.045,"river":0.04} | dss-player → createAmbientBed | 전환·숨김 정지 | — |
| 기후 | 비 | rain > 0 | synth:rain | world3d-view → createRainAmbience | 기존 합성 · 구역 전환 청취 | SFX-BED |
| 01-1 | 1.events.cart | 연출 검토 | — | cutscene-director · 2 beats | 대사 외 직접 beat 없음 · 정적 의도 확인 | SFX-STORY |
| 01-2 | 1.events.witness | 연출 검토 | — | cutscene-director · 7 beats | 대사 외 직접 beat 없음 · 정적 의도 확인 | SFX-STORY |
| 02-1 | 2.story | 연출 검토 | — | cutscene-director · 4 beats | 대사 외 직접 beat 없음 · 정적 의도 확인 | SFX-STORY |
| 02-2 | 2.outro | 연출 검토 | — | cutscene-director · 5 beats | 대사 외 직접 beat 없음 · 정적 의도 확인 | SFX-STORY |
| 03-1 | 3.story | 연출 검토 | — | cutscene-director · 4 beats | 대사 외 직접 beat 없음 · 정적 의도 확인 | SFX-STORY |
| 03-2 | interaction.ledger | 연출 검토 | — | cutscene-director · 3 beats | 대사 외 직접 beat 없음 · 정적 의도 확인 | SFX-STORY |
| 04-1 | 4.story | 연출 검토 | — | cutscene-director · 4 beats | 대사 외 직접 beat 없음 · 정적 의도 확인 | SFX-STORY |
| 04-2 | 4.outro | 연출 검토 | — | cutscene-director · 3 beats | 대사 외 직접 beat 없음 · 정적 의도 확인 | SFX-STORY |
| 05-1 | 5.story | 연출 검토 | — | cutscene-director · 3 beats | 대사 외 직접 beat 없음 · 정적 의도 확인 | SFX-STORY |
| 05-2 | interaction.ritual.currentWaterfall | 연출 검토 | — | cutscene-director · 2 beats | 대사 외 직접 beat 없음 · 정적 의도 확인 | SFX-STORY |
| 05-3 | 5.events.bell | 연출 검토 | synth:sodanBell | cutscene-director · 1 beats | 장면 단발, 본체 방울과 구별 | — |
| 06-1 | 6.story | 연출 검토 | — | cutscene-director · 3 beats | 대사 외 직접 beat 없음 · 정적 의도 확인 | SFX-STORY |
| 06-2 | 6.outro | 연출 검토 | — | cutscene-director · 3 beats | 대사 외 직접 beat 없음 · 정적 의도 확인 | SFX-STORY |
| 07-1 | interaction.rescue.덕수 | 연출 검토 | — | cutscene-director · 2 beats | 대사 외 직접 beat 없음 · 정적 의도 확인 | SFX-STORY |
| 07-2 | interaction.rescue.월이 | 연출 검토 | — | cutscene-director · 2 beats | 대사 외 직접 beat 없음 · 정적 의도 확인 | SFX-STORY |
| 07-3 | interaction.rescue.칠복 | 연출 검토 | — | cutscene-director · 2 beats | 대사 외 직접 beat 없음 · 정적 의도 확인 | SFX-STORY |
| 08-1 | 8.story | 연출 검토 | — | cutscene-director · 3 beats | 대사 외 직접 beat 없음 · 정적 의도 확인 | SFX-STORY |
| 08-M | stage8-bier-courtyard-v1 | 연출 검토 | — | cutscene-director · 3 beats | 대사 외 직접 beat 없음 · 정적 의도 확인 | SFX-STORY |
| 08-2 | 8.outro | 연출 검토 | — | cutscene-director · 2 beats | 대사 외 직접 beat 없음 · 정적 의도 확인 | SFX-STORY |
| 09-1 | 9.sodan-first-receiver | 연출 검토 | — | cutscene-director · 6 beats | 대사 외 직접 beat 없음 · 정적 의도 확인 | SFX-STORY |
| 09-2 | 9.outro | 연출 검토 | — | cutscene-director · 7 beats | 대사 외 직접 beat 없음 · 정적 의도 확인 | SFX-STORY |
| 10-1 | 10.story | 연출 검토 | — | cutscene-director · 4 beats | 대사 외 직접 beat 없음 · 정적 의도 확인 | SFX-STORY |
| 10-2a | 10.cooperation | 연출 검토 | — | cutscene-director · 3 beats | 대사 외 직접 beat 없음 · 정적 의도 확인 | SFX-STORY |
| 10-2b | 10.cooperationDefense | 연출 검토 | — | cutscene-director · 4 beats | 대사 외 직접 beat 없음 · 정적 의도 확인 | SFX-STORY |
| 10-3a | stage10-east-gate-retreat | 연출 검토 | — | cutscene-director · 2 beats | 대사 외 직접 beat 없음 · 정적 의도 확인 | SFX-STORY |
| 10-3b | 10.outro | 연출 검토 | — | cutscene-director · 7 beats | 대사 외 직접 beat 없음 · 정적 의도 확인 | SFX-STORY |
| 묵종 B | 12.beats.sign:a6e603d56a | 후속 보존 | mukjong-b | line / messageSound | 진입 1회, Continue·회고 억제 | — |
| 묵종 B | 18 rounds / keeper | 후속 보존 | mukjong-b | tone / keeper / pitch dialogue | 2 활성 라운드 단위, +5 반음 상한, 억제·duck 보존 | — |

## 공통·UI와 구형 경로 · 문자열 호출 위치는 발행 증거와 구별

| 대상 | 사건 / phase | 적용 | 현재 원천 · Recipe | 근거 | 진단 / 무음 사유 | 인계 |
| --- | --- | --- | --- | --- | --- | --- |
| AudioEngine | arrow | 호출 시 | bow_release / arrow | shared/engine/src/engine.ts | 간접 소비 | — |
| AudioEngine | arrowhit | 호출 시 | bow_hit / arrowhit | shared/engine/src/combatPassives.ts, shared/engine/src/engine.ts, shared/engine/src/skillMechanics.ts | 간접 소비 | — |
| AudioEngine | bloodReady | 호출 시 | synth:bloodReady | 직접 리터럴 없음 | 간접 소비 | — |
| AudioEngine | bodyContact | 호출 시 | 전용 분기 | topview/src/world3d-combat.mjs | App.mount | — |
| AudioEngine | boom | 호출 시 | synth:boom | shared/engine/src/engine.ts, shared/runtime/main.js | 조건·scope 미확인 | — |
| AudioEngine | break | 호출 시 | synth:break | shared/engine/src/engine.ts, shared/runtime/act4-events.js | 조건·scope 미확인 | — |
| AudioEngine | ceramic | 호출 시 | synth:ceramic | shared/engine/src/skillMechanics.ts, topview/src/world3d-combat.mjs | 조건·scope 미확인 | — |
| AudioEngine | charge | 호출 시 | synth:charge | 직접 리터럴 없음 | 간접 소비 | — |
| AudioEngine | clatter | 호출 시 | enemy_clatter / clatter | 직접 리터럴 없음 | 간접 소비 | — |
| AudioEngine | dialogue | 호출 시 | synth:dialogue | shared/runtime/rest-journey.js, shared/runtime/story.js, topview/src/maintenance.mjs | 조건·scope 미확인 | — |
| AudioEngine | down | 호출 시 | synth:down | shared/engine/src/engine.ts | 조건·scope 미확인 | — |
| AudioEngine | fire | 호출 시 | synth:fire | 직접 리터럴 없음 | 간접 소비 | — |
| AudioEngine | focusReady | 호출 시 | synth:focusReady | 직접 리터럴 없음 | 간접 소비 | — |
| AudioEngine | heal | 호출 시 | synth:heal | shared/engine/src/engine.ts, shared/runtime/mission.js, shared/runtime/progression.js | 조건·scope 미확인 | — |
| AudioEngine | hit | 호출 시 | enemy_hit / hit | shared/engine/src/enemyEffects.ts, shared/engine/src/engine.ts, shared/engine/src/monsterPatterns.ts, shared/engine/src/totemBehavior.ts, shared/engine/src/warriorMechanics.ts | 간접 소비 | — |
| AudioEngine | impact | 호출 시 | enemy_impact / impact | shared/engine/src/beastMelee.ts | 조건·scope 미확인 | — |
| AudioEngine | jump | 호출 시 | step_jump / jump | topview/src/hpx-world.mjs | 조건·scope 미확인 | — |
| AudioEngine | lose | 호출 시 | synth:lose | shared/runtime/main.js | 조건·scope 미확인 | — |
| AudioEngine | meteor | 호출 시 | synth:meteor | shared/engine/src/engine.ts | 조건·scope 미확인 | — |
| AudioEngine | mukjongKeeper | 호출 시 | 전용 분기 | shared/engine/src/keeperRitual.ts | App.mount | — |
| AudioEngine | playerSkill | 호출 시 | 전용 분기 | shared/engine/src/engine.ts | App.mount | — |
| AudioEngine | qiHit | 호출 시 | synth:qiHit | 직접 리터럴 없음 | 간접 소비 | — |
| AudioEngine | qiRebound | 호출 시 | synth:qiRebound | shared/engine/src/combatPassives.ts, shared/engine/src/keeperRitual.ts, shared/engine/src/skillMechanics.ts, shared/runtime/keeper-ritual.js | 조건·scope 미확인 | — |
| AudioEngine | qiWave | 호출 시 | synth:qiWave | shared/engine/src/engine.ts, shared/engine/src/skillMechanics.ts | 조건·scope 미확인 | — |
| AudioEngine | ricochet | 호출 시 | synth:ricochet | shared/engine/src/engine.ts, shared/runtime/act23-v4-act2-scenes.js, shared/runtime/act23-v4-act2.js, shared/runtime/act23-v4-reviewed16.js, shared/runtime/act23-v4-reviewed18.js | 조건·scope 미확인 | — |
| AudioEngine | sightReady | 호출 시 | synth:sightReady | 직접 리터럴 없음 | 간접 소비 | — |
| AudioEngine | sodanBell | 호출 시 | synth:sodanBell | 직접 리터럴 없음 | 간접/대체/미사용 확인 | SFX-LEGACY |
| AudioEngine | spiritCast | 호출 시 | synth:spiritCast | shared/engine/src/engine.ts | 간접 소비 | — |
| AudioEngine | spiritImpact | 호출 시 | synth:spiritImpact | shared/engine/src/engine.ts | 간접 소비 | — |
| AudioEngine | spiritSummon | 호출 시 | synth:spiritSummon | shared/engine/src/engine.ts, shared/engine/src/occultMechanics.ts, shared/engine/src/returningWraith.ts | 조건·scope 미확인 | — |
| AudioEngine | split | 호출 시 | synth:split | shared/engine/src/engine.ts, shared/engine/src/skillMechanics.ts, topview/src/world3d-combat.mjs | 간접 소비 | — |
| AudioEngine | sword | 호출 시 | sword_swing / sword | shared/engine/src/combatPassives.ts, shared/engine/src/engine.ts, shared/engine/src/warriorMechanics.ts, shared/runtime/allies.js | 간접 소비 | — |
| AudioEngine | turn | 호출 시 | synth:turn | shared/runtime/story.js | 조건·scope 미확인 | — |
| AudioEngine | weightReady | 호출 시 | synth:weightReady | 직접 리터럴 없음 | 간접 소비 | — |
| AudioEngine | win | 호출 시 | synth:win | shared/runtime/main.js | 조건·scope 미확인 | — |
| AudioEngine | wing | 호출 시 | enemy_wing / wing | 직접 리터럴 없음 | 간접 소비 | — |
| 동적 호출 | shared/engine/src/engine.ts legacyLaunchCue(skillId,s.mode,u.cls | 조건 확인 | — | 소스 탐색 | 변수 분기 대조 | SFX-LEGACY |
| 동적 호출 | shared/engine/src/engine.ts legacyHitCue(skill.cls,wave | 조건 확인 | — | 소스 탐색 | 변수 분기 대조 | SFX-LEGACY |
| 동적 호출 | shared/runtime/main.js ev.name | 조건 확인 | — | 소스 탐색 | 변수 분기 대조 | SFX-LEGACY |
| 동적 호출 | shared/runtime/story-staging.js step.sound | 조건 확인 | — | 소스 탐색 | 변수 분기 대조 | SFX-LEGACY |
| 동적 호출 | topview/src/cutscene-director.mjs beat.sound | 조건 확인 | — | 소스 탐색 | 변수 분기 대조 | SFX-LEGACY |
| 동적 호출 | topview/src/install.mjs stance.sound | 조건 확인 | — | 소스 탐색 | 변수 분기 대조 | SFX-LEGACY |
| UI | turn | 신규 진입 | synth:turn | shared/runtime/story.js | 공통 신호 | — |
| UI | message | 신규 진입 | synth:dialogue | shared/runtime/rest-journey.js, shared/runtime/story.js, topview/src/maintenance.mjs | 공통 신호 | — |
| UI | supply | 신규 진입 | synth:heal | shared/engine/src/engine.ts, shared/runtime/mission.js, shared/runtime/progression.js | 공통 신호 | — |
| UI | level | 신규 진입 | synth:heal | shared/engine/src/engine.ts, shared/runtime/mission.js, shared/runtime/progression.js | 공통 신호 | — |
| UI | victory | 신규 진입 | synth:win | shared/runtime/main.js | 공통 신호 | — |
| UI | defeat | 신규 진입 | synth:lose | shared/runtime/main.js | 공통 신호 | — |
| UI | sound-test | 신규 진입 | synth:boom | shared/engine/src/engine.ts, shared/runtime/main.js | 공통 신호 | — |
| UI | click | 의도적 무음 | — | AudioEngine.play 즉시 반환 | 일반 클릭은 신호를 남기지 않음 | — |
| UI | equip | 의미 검토 | — | 독립 cue 미확인 | 기존 신호와 분리 검토 | SFX-UI |
| UI | reward | 의미 검토 | — | 독립 cue 미확인 | 기존 신호와 분리 검토 | SFX-UI |
| UI | warning | 의미 검토 | — | 독립 cue 미확인 | 기존 신호와 분리 검토 | SFX-UI |
| UI | defend | 의미 검토 | — | 독립 cue 미확인 | 기존 신호와 분리 검토 | SFX-UI |
| UI | pause / transition | 의미 검토 | — | 독립 cue 미확인 | 루프 정지 우선 | SFX-UI |

## 2~6막 기획 범위 · 정식 1막 분모 제외

| 대상 | 사건 / phase | 적용 | 현재 원천 · Recipe | 근거 | 진단 / 무음 사유 | 인계 |
| --- | --- | --- | --- | --- | --- | --- |
| 2막 동굴·잠운사 | bed / 지역 / 의식 | 후속 | — | 승인 기획 §2 | 지하수·낙석·사건 종 | SFX-FUTURE |
| 3막 도시·왕궁 | bed / 지역 / 의식 | 후속 | — | 승인 기획 §2 | 마루·생활과 부재 | SFX-FUTURE |
| 4막 해안·대숲 | bed / 지역 / 의식 | 후속 | — | 승인 기획 §2 | 파도·바람·대나무 | SFX-FUTURE |
| 5막 산성·하늘우물 | bed / 지역 / 의식 | 후속 | — | 승인 기획 §2 | 고도·수직 반향 | SFX-FUTURE |
| 6막 무명사 | bed / 지역 / 의식 | 후속 | — | 승인 기획 §2 | 사찰 외부와 내부 문턱·의식 | SFX-FUTURE |

## 실파일 · 기존 고지와 처리 정보의 위치

| ID | 파일 | B | 용도 | 출처·가공 고지 |
| --- | --- | --- | --- | --- |
| bow_charge | shared/assets/sfx/skills-v2/bow_charge.mp3 | 13523 | 일회 | shared/assets/sfx/skills-v2/SOURCES.txt |
| rock_impact | shared/assets/sfx/skills-v2/rock_impact.mp3 | 9761 | 일회 | shared/assets/sfx/skills-v2/SOURCES.txt |
| qi_charge | shared/assets/sfx/skills-v2/qi_charge.mp3 | 10388 | 일회 | shared/assets/sfx/skills-v2/SOURCES.txt |
| qi_launch | shared/assets/sfx/skills-v2/qi_launch.mp3 | 5373 | 일회 | shared/assets/sfx/skills-v2/SOURCES.txt |
| qi_hit | shared/assets/sfx/skills-v2/qi_hit.mp3 | 7880 | 일회 | shared/assets/sfx/skills-v2/SOURCES.txt |
| gourd_throw | shared/assets/sfx/skills-v2/gourd_throw.mp3 | 5373 | 일회 | shared/assets/sfx/skills-v2/SOURCES.txt |
| fire_hit | shared/assets/sfx/skills-v2/fire_hit.mp3 | 20106 | 일회 | shared/assets/sfx/skills-v2/SOURCES.txt |
| ice_hit | shared/assets/sfx/skills-v2/ice_hit.mp3 | 19479 | 일회 | shared/assets/sfx/skills-v2/SOURCES.txt |
| thunder_hit | shared/assets/sfx/skills-v2/thunder_hit.mp3 | 28569 | 일회 | shared/assets/sfx/skills-v2/SOURCES.txt |
| stake_plant | shared/assets/sfx/skills-v2/stake_plant.mp3 | 7567 | 일회 | shared/assets/sfx/skills-v2/SOURCES.txt |
| stake_trigger | shared/assets/sfx/skills-v2/stake_trigger.mp3 | 10075 | 일회 | shared/assets/sfx/skills-v2/SOURCES.txt |
| sodan_release | shared/assets/sfx/skills-v2/sodan_release.mp3 | 22927 | 일회 | shared/assets/sfx/skills-v2/SOURCES.txt |
| spirit_hit | shared/assets/sfx/skills-v2/spirit_hit.mp3 | 8821 | 일회 | shared/assets/sfx/skills-v2/SOURCES.txt |
| curse_attach | shared/assets/sfx/skills-v2/curse_attach.mp3 | 6313 | 일회 | shared/assets/sfx/skills-v2/SOURCES.txt |
| summon_appear | shared/assets/sfx/skills-v2/summon_appear.mp3 | 15717 | 일회 | shared/assets/sfx/skills-v2/SOURCES.txt |
| spirit_depart | shared/assets/sfx/skills-v2/spirit_depart.mp3 | 6940 | 일회 | shared/assets/sfx/skills-v2/SOURCES.txt |
| heal | shared/assets/sfx/skills-v2/heal.mp3 | 10075 | 일회 | shared/assets/sfx/skills-v2/SOURCES.txt |
| gate_depart | shared/assets/sfx/skills-v2/gate_depart.mp3 | 9134 | 일회 | shared/assets/sfx/skills-v2/SOURCES.txt |
| gate_arrive | shared/assets/sfx/skills-v2/gate_arrive.mp3 | 9134 | 일회 | shared/assets/sfx/skills-v2/SOURCES.txt |
| bow_charge_loop | shared/assets/sfx/skills-v2/bow_charge_loop.wav | 54640 | loop | shared/assets/sfx/skills-v2/SOURCES.txt |
| qi_charge_loop | shared/assets/sfx/skills-v2/qi_charge_loop.wav | 39734 | loop | shared/assets/sfx/skills-v2/SOURCES.txt |
| sword_swing | shared/assets/sfx/weapons-v3/sword_swing.mp3 | 13835 | 일회 | shared/assets/sfx/weapons-v3/SOURCES.txt |
| sword_hit | shared/assets/sfx/weapons-v3/sword_hit.mp3 | 12999 | 일회 | shared/assets/sfx/weapons-v3/SOURCES.txt |
| sword_parry | shared/assets/sfx/weapons-v3/sword_parry.mp3 | 10492 | 일회 | shared/assets/sfx/weapons-v3/SOURCES.txt |
| blade_launch | shared/assets/sfx/weapons-v3/blade_launch.mp3 | 11327 | 일회 | shared/assets/sfx/weapons-v3/SOURCES.txt |
| bow_hit | shared/assets/sfx/weapons-v3/bow_hit.mp3 | 7148 | 일회 | shared/assets/sfx/weapons-v3/SOURCES.txt |
| arrow_block | shared/assets/sfx/weapons-v3/arrow_block.mp3 | 7148 | 일회 | shared/assets/sfx/weapons-v3/SOURCES.txt |
| cheonroe_thunder | shared/assets/sfx/weapons-v3/cheonroe_thunder.mp3 | 38077 | 일회 | shared/assets/sfx/weapons-v3/SOURCES.txt |
| bow_release | shared/assets/sfx/bowstring-v4/bowstring_release.mp3 | 8402 | 일회 | shared/assets/sfx/bowstring-v4/SOURCES.txt |
| enemy_hit | shared/assets/sfx/enemy-v1/enemy_hit.mp3 | 7985 | 일회 | shared/assets/sfx/enemy-v1/SOURCES.txt |
| enemy_impact | shared/assets/sfx/enemy-v1/enemy_impact.mp3 | 9239 | 일회 | shared/assets/sfx/enemy-v1/SOURCES.txt |
| enemy_wing | shared/assets/sfx/enemy-v1/enemy_wing.mp3 | 10911 | 일회 | shared/assets/sfx/enemy-v1/SOURCES.txt |
| enemy_clatter | shared/assets/sfx/enemy-v1/enemy_clatter.mp3 | 6731 | 일회 | shared/assets/sfx/enemy-v1/SOURCES.txt |
| step_jump | shared/assets/sfx/enemy-v1/step_jump.mp3 | 5895 | 일회 | shared/assets/sfx/enemy-v1/SOURCES.txt |
| mukjong-b | shared/assets/sfx/mukjong-b.mp3 | 93740 | 서사 | shared/assets/sfx/mukjong-b-LICENSE.txt |
| step-1 | topview/assets/sound/yeonmok/step-1.mp3 | 3500 | 일회 | topview/assets/sound/yeonmok/SOURCES.md |
| step-2 | topview/assets/sound/yeonmok/step-2.mp3 | 3500 | 일회 | topview/assets/sound/yeonmok/SOURCES.md |
| step-3 | topview/assets/sound/yeonmok/step-3.mp3 | 3500 | 일회 | topview/assets/sound/yeonmok/SOURCES.md |
| step-4 | topview/assets/sound/yeonmok/step-4.mp3 | 3500 | 일회 | topview/assets/sound/yeonmok/SOURCES.md |
| step-5 | topview/assets/sound/yeonmok/step-5.mp3 | 3500 | 일회 | topview/assets/sound/yeonmok/SOURCES.md |
| evening | topview/assets/sound/yeonmok/evening.mp3 | 307484 | loop | topview/assets/sound/yeonmok/SOURCES.md |
| canopy | topview/assets/sound/yeonmok/canopy.mp3 | 455804 | loop | topview/assets/sound/yeonmok/SOURCES.md |
| fire | topview/assets/sound/yeonmok/fire.mp3 | 89612 | loop | topview/assets/sound/yeonmok/SOURCES.md |
| branch | topview/assets/sound/yeonmok/branch.mp3 | 7820 | 일회 | topview/assets/sound/yeonmok/SOURCES.md |
| gust | topview/assets/sound/yeonmok/gust.mp3 | 19628 | 일회 | topview/assets/sound/yeonmok/SOURCES.md |
| far-animal | topview/assets/sound/yeonmok/far-animal.mp3 | 12140 | 일회 | topview/assets/sound/yeonmok/SOURCES.md |
| sparse-cricket | topview/assets/sound/yeonmok/sparse-cricket.mp3 | 13580 | 일회 | topview/assets/sound/yeonmok/SOURCES.md |
| river | topview/assets/sound/yeonmok/river.mp3 | 186272 | loop | topview/assets/sound/yeonmok/SOURCES.md |
