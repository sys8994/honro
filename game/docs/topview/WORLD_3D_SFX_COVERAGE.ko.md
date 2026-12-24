# SFX 1.0 · Coverage Matrix

> npm run audit:sfx 로 생성. 직접 수정하지 않는다. [운영 절차](WORLD_3D_SFX_SOP.ko.md) · [승인 기획](WORLD_3D_SOUND_DESIGN_NOTES.ko.md)

[Phase 2 개발 목록](WORLD_3D_SFX_PHASE2_BACKLOG.ko.md) · 1107행, 활성 64종, 패시브 20종, 장비 52종 / 효과 32종.

기예의 등록된 ID·phase 277쌍. flight를 세 상태로 펼친 뒤 고정 입력에서 해석한 고유 키 344개, 재생 시작 또는 루프 제어 336개. 미시작 M01.hit, M02.hit, M04.hit, M05.burst, M06.hit, M13.hit, O05.hit, S14.burst. 자동 발사는 별도 관측 A01→bow_release, O01→qi_launch, O11→scrape, O12→fire_hit.

조건 검사에서 별도로 335키를 발행했다. 고정 입력 외 35키. wall·ground·body·arc·low는 3D 전투 고정 장면이다. A99 임계 피해, A07 파괴, O02 관통, O12 조기 접촉, 소환 만료는 계산 경계에 조건을 직접 주입했다.

재생 검사는 실제 player와 Web Audio 대역을 사용했다. 시작·제어와 이미 시작된 본체 병합을 구분한다. 개체·장비는 경로 대조와 팔레트 검사이며 모든 배치의 실청을 뜻하지 않는다. 일반음의 / 뒤는 합성 대체음이다.

## 기예 · 경지 4, 충전 0.5 기준의 유효 Recipe

| 대상 | 사건 / phase | 적용 | 현재 원천 · Recipe | 근거 | 진단 / 무음 사유 | 인계 |
| --- | --- | --- | --- | --- | --- | --- |
| A01 평사 · basic | charge / hold / cancel | 입력 시 | bow_charge → bow_charge_loop · 원본 ×1 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| A01 평사 · basic | launch | 조건 성립 시 | bow_release · highshelf 7861Hz ×1 0.323s · bow_release / target p3 | 고정 입력 → 시작/제어 | 고유 동작 | — |
| A01 평사 · basic | hit | 조건 성립 시 | bow_hit · ×1 · bow_hit / contact p2 | 고정 입력 → 시작/제어 | 물성·동작 공유 ×13 | — |
| A01 평사 · basic | block | 조건 성립 시 | arrow_block · ×1 · arrow_block / contact p2 | 조건 검사 wall → 시작/제어 | 물성·동작 공유 ×15 | — |
| A01 평사 · basic | flight.start | 조건 성립 시 | draft · highpass 1959Hz ×0.79 · air.arrow / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| A01 평사 · basic | flight.update | 조건 성립 시 | draft · highpass 1959Hz ×0.79 · air.arrow / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| A01 평사 · basic | flight.stop | 조건 성립 시 | draft · highpass 1959Hz ×0.79 · air.arrow / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| A02 관통시 · distance | charge / hold / cancel | 입력 시 | bow_charge → bow_charge_loop · 원본 ×1 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| A02 관통시 · distance | launch | 조건 성립 시 | bow_release · highshelf 4539Hz ×1 0.138s · bow.distance / target p3 | 고정 입력 → 시작/제어 | 고유 동작 | — |
| A02 관통시 · distance | hit | 조건 성립 시 | bow_hit · ×1 · bow_hit / contact p2 | 고정 입력 → 시작/제어 | 물성·동작 공유 ×13 | — |
| A02 관통시 · distance | block | 조건 성립 시 | arrow_block · ×1 · arrow_block / contact p2 | 고정 입력 → 시작/제어 | 물성·동작 공유 ×15 | — |
| A02 관통시 · distance | flight.start | 조건 성립 시 | draft · highpass 1698Hz ×0.79 · air.arrow / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| A02 관통시 · distance | flight.update | 조건 성립 시 | draft · highpass 1698Hz ×0.79 · air.arrow / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| A02 관통시 · distance | flight.stop | 조건 성립 시 | draft · highpass 1698Hz ×0.79 · air.arrow / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| A02 관통시 · distance | pierce | 조건 성립 시 | arrow_block · ×1.2 0.15s · A02.pierce / cast p2 | 고정 입력 → 시작/제어 | 물성·동작 공유 ×2 | — |
| A03 연환시 · speed | charge / hold / cancel | 입력 시 | bow_charge → bow_charge_loop · 원본 ×1 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| A03 연환시 · speed | launch | 조건 성립 시 | bow_release · lowshelf 531Hz ×1 0.166s · bow.speed / target p3 | 고정 입력 → 시작/제어 | 고유 동작 | — |
| A03 연환시 · speed | hit | 조건 성립 시 | bow_hit · ×1 · bow_hit / contact p2 | 조건 검사 body → 시작/제어 | 물성·동작 공유 ×13 | — |
| A03 연환시 · speed | block | 조건 성립 시 | arrow_block · ×1 · arrow_block / contact p2 | 고정 입력 → 시작/제어 | 물성·동작 공유 ×15 | — |
| A03 연환시 · speed | flight.start | 조건 성립 시 | draft · highpass 1383Hz ×0.79 · air.arrow / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| A03 연환시 · speed | flight.update | 조건 성립 시 | draft · highpass 1383Hz ×0.79 · air.arrow / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| A03 연환시 · speed | flight.stop | 조건 성립 시 | draft · highpass 1383Hz ×0.79 · air.arrow / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| A03 연환시 · speed | chain | 조건 성립 시 | bow_release · ×1.1 0.13s · A03.chain / cast p2 | 조건 검사 body → 시작/제어 | 개별 | — |
| A04 산개사 · speed | charge / hold / cancel | 입력 시 | bow_charge → bow_charge_loop · 원본 ×1 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| A04 산개사 · speed | launch | 조건 성립 시 | bow_release · lowshelf 797Hz ×1 0.2s · bow.speed / target p3 | 고정 입력 → 시작/제어 | 고유 동작 | — |
| A04 산개사 · speed | hit | 조건 성립 시 | bow_hit · ×1 · bow_hit / contact p2 | 고정 입력 → 시작/제어 | 물성·동작 공유 ×13 | — |
| A04 산개사 · speed | block | 조건 성립 시 | arrow_block · ×1 · arrow_block / contact p2 | 고정 입력 → 시작/제어 | 물성·동작 공유 ×15 | — |
| A04 산개사 · speed | flight.start | 조건 성립 시 | draft · highpass 1404Hz ×0.79 · air.arrow / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| A04 산개사 · speed | flight.update | 조건 성립 시 | draft · highpass 1404Hz ×0.79 · air.arrow / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| A04 산개사 · speed | flight.stop | 조건 성립 시 | draft · highpass 1404Hz ×0.79 · air.arrow / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| A05 격퇴시 · speed | charge / hold / cancel | 입력 시 | bow_charge → bow_charge_loop · 원본 ×1 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| A05 격퇴시 · speed | launch | 조건 성립 시 | bow_release · lowpass 2546Hz ×1 0.361s · bow.speed / target p3 | 고정 입력 → 시작/제어 | 고유 동작 | — |
| A05 격퇴시 · speed | hit | 조건 성립 시 | bow_hit · lowshelf 340Hz ×1 · bow_hit / contact p2 | 고정 입력 → 시작/제어 | 개별 | — |
| A05 격퇴시 · speed | block | 조건 성립 시 | arrow_block · ×1 · arrow_block / contact p2 | 조건 검사 wall → 시작/제어 | 물성·동작 공유 ×15 | — |
| A05 격퇴시 · speed | flight.start | 조건 성립 시 | draft · highpass 1368Hz ×0.79 · air.arrow / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| A05 격퇴시 · speed | flight.update | 조건 성립 시 | draft · highpass 1368Hz ×0.79 · air.arrow / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| A05 격퇴시 · speed | flight.stop | 조건 성립 시 | draft · highpass 1368Hz ×0.79 · air.arrow / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| A06 회기시 · distance | charge / hold / cancel | 입력 시 | bow_charge → bow_charge_loop · 원본 ×1 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| A06 회기시 · distance | launch | 조건 성립 시 | bow_release · highshelf 6089Hz ×1 0.238s · bow.distance / target p3 | 고정 입력 → 시작/제어 | 고유 동작 | — |
| A06 회기시 · distance | hit | 조건 성립 시 | bow_hit · ×1 · bow_hit / contact p2 | 고정 입력 → 시작/제어 | 물성·동작 공유 ×13 | — |
| A06 회기시 · distance | block | 조건 성립 시 | arrow_block · ×1 · arrow_block / contact p2 | 조건 검사 wall → 시작/제어 | 물성·동작 공유 ×15 | — |
| A06 회기시 · distance | flight.start | 조건 성립 시 | draft · highpass 1820Hz ×0.79 · air.arrow / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| A06 회기시 · distance | flight.update | 조건 성립 시 | draft · highpass 1820Hz ×0.79 · air.arrow / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| A06 회기시 · distance | flight.stop | 조건 성립 시 | draft · highpass 1820Hz ×0.79 · air.arrow / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| A06 회기시 · distance | recover | 조건 성립 시 | heal · ×1.19 0.34s · A06.recover / cast p2 | 고정 입력 → 시작/제어 | 개별 | — |
| A07 쇄암시 · speed | charge / hold / cancel | 입력 시 | bow_charge → bow_charge_loop · 원본 ×1 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| A07 쇄암시 · speed | launch | 조건 성립 시 | bow_release · lowshelf 620Hz ×1 0.261s · bow.speed / target p3 | 고정 입력 → 시작/제어 | 고유 동작 | — |
| A07 쇄암시 · speed | hit | 조건 성립 시 | bow_hit · peaking 1300Hz ×1 0.28s · bow_hit / contact p2 | 고정 입력 → 시작/제어 | 개별 | — |
| A07 쇄암시 · speed | block | 조건 성립 시 | arrow_block · ×1 · arrow_block / contact p2 | 조건 검사 wall → 시작/제어 | 물성·동작 공유 ×15 | — |
| A07 쇄암시 · speed | terrain-break | 조건 성립 시 | rock_impact · ×1 · rock_impact / cast p2 | 조건 검사 ground → 시작/제어 | 개별 | — |
| A07 쇄암시 · speed | flight.start | 조건 성립 시 | draft · highpass 1390Hz ×0.79 · air.arrow / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| A07 쇄암시 · speed | flight.update | 조건 성립 시 | draft · highpass 1390Hz ×0.79 · air.arrow / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| A07 쇄암시 · speed | flight.stop | 조건 성립 시 | draft · highpass 1390Hz ×0.79 · air.arrow / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| A08 철화 · speed | charge / hold / cancel | 입력 시 | bow_charge → bow_charge_loop · 원본 ×1 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| A08 철화 · speed | launch | 조건 성립 시 | bow_release · lowshelf 985Hz ×1 0.304s · bow.speed / target p3 | 고정 입력 → 시작/제어 | 고유 동작 | — |
| A08 철화 · speed | hit | 조건 성립 시 | bow_hit · ×1 · bow_hit / contact p2 | 고정 입력 → 시작/제어 | 물성·동작 공유 ×13 | — |
| A08 철화 · speed | block | 조건 성립 시 | arrow_block · ×1 · arrow_block / contact p2 | 조건 검사 wall → 시작/제어 | 물성·동작 공유 ×15 | — |
| A08 철화 · speed | flight.start | 조건 성립 시 | draft · highpass 1419Hz ×0.79 · air.arrow / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| A08 철화 · speed | flight.update | 조건 성립 시 | draft · highpass 1419Hz ×0.79 · air.arrow / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| A08 철화 · speed | flight.stop | 조건 성립 시 | draft · highpass 1419Hz ×0.79 · air.arrow / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| A08 철화 · speed | split | 조건 성립 시 | shale · ×1.14 0.33s · A08.split / cast p2 | 고정 입력 → 시작/제어 | 개별 | — |
| A09 전로시 · drop | charge / hold / cancel | 입력 시 | bow_charge → bow_charge_loop · 원본 ×1 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| A09 전로시 · drop | launch | 조건 성립 시 | bow_release · highshelf 5314Hz ×1 0.323s · bow.drop / target p3 | 고정 입력 → 시작/제어 | 고유 동작 | — |
| A09 전로시 · drop | hit | 조건 성립 시 | bow_hit · ×1 · bow_hit / contact p2 | 고정 입력 → 시작/제어 | 물성·동작 공유 ×13 | — |
| A09 전로시 · drop | block | 조건 성립 시 | arrow_block · ×1 · arrow_block / contact p2 | 조건 검사 wall → 시작/제어 | 물성·동작 공유 ×15 | — |
| A09 전로시 · drop | flight.start | 조건 성립 시 | bow_charge_loop · highpass 1176Hz ×0.79 · arrow.air / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| A09 전로시 · drop | flight.update | 조건 성립 시 | bow_charge_loop · highpass 1176Hz ×0.79 · arrow.air / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| A09 전로시 · drop | flight.stop | 조건 성립 시 | bow_charge_loop · highpass 1176Hz ×0.79 · arrow.air / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| A09 전로시 · drop | turn | 조건 성립 시 | fold · ×1.31 0.18s · A09.turn / cast p2 | 고정 입력 → 시작/제어 | 개별 | — |
| A10 정심 · distance | charge / hold / cancel | 입력 시 | bow_charge → bow_charge_loop · 원본 ×1 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| A10 정심 · distance | status | 조건 성립 시 | fold · lowpass 1990Hz ×0.84 0.261s · focus / cast p2 | 고정 입력 → 시작/제어 | 고유 동작 | — |
| A10 정심 · distance | flight.start/update/stop | 비해당 | — | 연속 투사체 없음 | 준비·검격·신체 이동 또는 즉시 전개 | — |
| A11 급락시 · drop | charge / hold / cancel | 입력 시 | bow_charge → bow_charge_loop · 원본 ×1 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| A11 급락시 · drop | launch | 조건 성립 시 | bow_release · highshelf 4705Hz ×1 0.38s · bow.drop / target p3 | 고정 입력 → 시작/제어 | 고유 동작 | — |
| A11 급락시 · drop | hit | 조건 성립 시 | bow_hit · ×1 · bow_hit / contact p2 | 고정 입력 → 시작/제어 | 물성·동작 공유 ×13 | — |
| A11 급락시 · drop | block | 조건 성립 시 | arrow_block · ×1 · arrow_block / contact p2 | 조건 검사 wall → 시작/제어 | 물성·동작 공유 ×15 | — |
| A11 급락시 · drop | flight.start | 조건 성립 시 | bow_charge_loop · highpass 1144Hz ×0.79 · arrow.air / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| A11 급락시 · drop | flight.update | 조건 성립 시 | bow_charge_loop · highpass 1144Hz ×0.79 · arrow.air / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| A11 급락시 · drop | flight.stop | 조건 성립 시 | bow_charge_loop · highpass 1144Hz ×0.79 · arrow.air / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| A11 급락시 · drop | accelerate | 조건 성립 시 | enemy_wing · ×1.28 0.2s · A11.accelerate / cast p2 | 고정 입력 → 시작/제어 | 개별 | — |
| A12 귀환시 · drop | charge / hold / cancel | 입력 시 | bow_charge → bow_charge_loop · 원본 ×1 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| A12 귀환시 · drop | launch | 조건 성립 시 | bow_release · highshelf 3211Hz ×1 0.371s · bow.drop / target p3 | 고정 입력 → 시작/제어 | 고유 동작 | — |
| A12 귀환시 · drop | hit | 조건 성립 시 | bow_hit · ×1 · bow_hit / contact p2 | 고정 입력 → 시작/제어 | 물성·동작 공유 ×13 | — |
| A12 귀환시 · drop | block | 조건 성립 시 | arrow_block · ×1 · arrow_block / contact p2 | 고정 입력 → 시작/제어 | 물성·동작 공유 ×15 | — |
| A12 귀환시 · drop | flight.start | 조건 성립 시 | draft · highpass 1594Hz ×0.79 · air.arrow / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| A12 귀환시 · drop | flight.update | 조건 성립 시 | draft · highpass 1594Hz ×0.79 · air.arrow / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| A12 귀환시 · drop | flight.stop | 조건 성립 시 | draft · highpass 1594Hz ×0.79 · air.arrow / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| A12 귀환시 · drop | return | 조건 성립 시 | fold · ×0.89 0.28s · A12.return / cast p2 | 고정 입력 → 시작/제어 | 개별 | — |
| A13 추혼시 · drop | charge / hold / cancel | 입력 시 | bow_charge → bow_charge_loop · 원본 ×1 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| A13 추혼시 · drop | launch | 조건 성립 시 | bow_release · highshelf 6864Hz ×1 0.228s · bow.drop / target p3 | 고정 입력 → 시작/제어 | 고유 동작 | — |
| A13 추혼시 · drop | hit | 조건 성립 시 | bow_hit · ×1 · bow_hit / contact p2 | 고정 입력 → 시작/제어 | 물성·동작 공유 ×13 | — |
| A13 추혼시 · drop | block | 조건 성립 시 | arrow_block · ×1 · arrow_block / contact p2 | 조건 검사 wall → 시작/제어 | 물성·동작 공유 ×15 | — |
| A13 추혼시 · drop | flight.start | 조건 성립 시 | draft · highpass 1881Hz ×0.79 · air.arrow / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| A13 추혼시 · drop | flight.update | 조건 성립 시 | draft · highpass 1881Hz ×0.79 · air.arrow / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| A13 추혼시 · drop | flight.stop | 조건 성립 시 | draft · highpass 1881Hz ×0.79 · air.arrow / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| A14 급소시 · distance | charge / hold / cancel | 입력 시 | bow_charge → bow_charge_loop · 원본 ×1 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| A14 급소시 · distance | launch | 조건 성립 시 | bow_release · highpass 675Hz ×1 0.166s · bow.distance / target p3 | 고정 입력 → 시작/제어 | 고유 동작 | — |
| A14 급소시 · distance | hit | 조건 성립 시 | bow_hit · ×1 · bow_hit / contact p2 | 고정 입력 → 시작/제어 | 물성·동작 공유 ×13 | — |
| A14 급소시 · distance | block | 조건 성립 시 | arrow_block · ×1 · arrow_block / contact p2 | 조건 검사 wall → 시작/제어 | 물성·동작 공유 ×15 | — |
| A14 급소시 · distance | flight.start | 조건 성립 시 | draft · highpass 1663Hz ×0.79 · air.arrow / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| A14 급소시 · distance | flight.update | 조건 성립 시 | draft · highpass 1663Hz ×0.79 · air.arrow / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| A14 급소시 · distance | flight.stop | 조건 성립 시 | draft · highpass 1663Hz ×0.79 · air.arrow / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| A15 칠성추혼 · drop | charge / hold / cancel | 입력 시 | bow_charge → bow_charge_loop · 원본 ×1 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| A15 칠성추혼 · drop | launch | 조건 성립 시 | bow_release · highshelf 4207Hz ×1 0.261s · bow.drop / target p3 | 고정 입력 → 시작/제어 | 고유 동작 | — |
| A15 칠성추혼 · drop | hit | 조건 성립 시 | bow_hit · ×1 · bow_hit / contact p2 | 고정 입력 → 시작/제어 | 물성·동작 공유 ×13 | — |
| A15 칠성추혼 · drop | block | 조건 성립 시 | arrow_block · ×1 · arrow_block / contact p2 | 고정 입력 → 시작/제어 | 물성·동작 공유 ×15 | — |
| A15 칠성추혼 · drop | split | 조건 성립 시 | synth:split · highpass 460Hz ×1 0.23s · arrow.split / cast p2 | 고정 입력 → 시작/제어 | 개별 | — |
| A15 칠성추혼 · drop | flight.start | 조건 성립 시 | draft · highpass 1672Hz ×0.79 · air.arrow / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| A15 칠성추혼 · drop | flight.update | 조건 성립 시 | draft · highpass 1672Hz ×0.79 · air.arrow / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| A15 칠성추혼 · drop | flight.stop | 조건 성립 시 | draft · highpass 1672Hz ×0.79 · air.arrow / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| A99 절명시 · distance | charge / hold / cancel | 입력 시 | bow_charge → bow_charge_loop · 원본 ×1 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| A99 절명시 · distance | launch | 조건 성립 시 | bow_release · highshelf 2879Hz ×1 0.304s · bow.distance / target p3 | 고정 입력 → 시작/제어 | 고유 동작 | — |
| A99 절명시 · distance | hit | 조건 성립 시 | bow_hit · ×1 · bow_hit / contact p2 | 고정 입력 → 시작/제어 | 물성·동작 공유 ×13 | — |
| A99 절명시 · distance | block | 조건 성립 시 | arrow_block · ×1 · arrow_block / contact p2 | 조건 검사 wall → 시작/제어 | 물성·동작 공유 ×15 | — |
| A99 절명시 · distance | flight.start | 조건 성립 시 | draft · highpass 1568Hz ×0.79 · air.arrow / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| A99 절명시 · distance | flight.update | 조건 성립 시 | draft · highpass 1568Hz ×0.79 · air.arrow / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| A99 절명시 · distance | flight.stop | 조건 성립 시 | draft · highpass 1568Hz ×0.79 · air.arrow / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| A99 절명시 · distance | execute | 조건 성립 시 | arrow_block · ×0.85 0.29s · A99.execute / cast p2 | 조건 검사 wall → 시작/제어 | 개별 | — |
| M01 기파 · wave | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop · lowpass ×0.96 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| M01 기파 · wave | launch | 조건 성립 시 | qi_launch · lowpass 4293Hz ×1 0.318s · qi_launch / target p3 | 고정 입력 → 시작/제어 | 고유 동작 | — |
| M01 기파 · wave | hit | 조건 성립 시 | qi_hit · lowpass 3895Hz ×1 0.26s · qi_hit / contact p2 | 선행 본체 시작 → 병합 | 개별 · 본체 접촉 병합 | — |
| M01 기파 · wave | burst | 조건 성립 시 | qi_hit · lowpass 3895Hz ×0.74 0.43s · qi_ring / cast p2 | 고정 입력 → 시작/제어 | 개별 · 본체 접촉 병합 | — |
| M01 기파 · wave | block | 조건 성립 시 | shale · ×0.84 0.26s · qi_block / contact p2 | 조건 검사 wall → 시작/제어 | 물성·동작 공유 ×5 | — |
| M01 기파 · wave | flight.start | 조건 성립 시 | draft · bandpass 1066Hz ×0.679 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| M01 기파 · wave | flight.update | 조건 성립 시 | draft · bandpass 1066Hz ×0.679 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| M01 기파 · wave | flight.stop | 조건 성립 시 | draft · bandpass 1066Hz ×0.679 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| M02 빙호 · gourd | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop · lowpass ×0.96 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| M02 빙호 · gourd | launch | 조건 성립 시 | gourd_throw · lowpass 6335Hz ×1.11 0.232s · gourd_throw / target p3 | 고정 입력 → 시작/제어 | 고유 동작 | — |
| M02 빙호 · gourd | hit | 조건 성립 시 | ice_hit · ×1 · ice_hit / single p3 | 선행 본체 시작 → 병합 | 본체 1회 | — |
| M02 빙호 · gourd | burst | 조건 성립 시 | ice_hit · ×1 · ice_hit / single p3 | 고정 입력 → 시작/제어 | 본체 1회 | — |
| M02 빙호 · gourd | block | 조건 성립 시 | shale · ×0.84 0.26s · qi_block / contact p2 | 고정 입력 → 시작/제어 | 물성·동작 공유 ×5 | — |
| M02 빙호 · gourd | reflect | 조건 성립 시 | timber · ×1.22 0.18s · qi_reflect / contact p2 | 조건 검사 wall → 시작/제어 | 물성·동작 공유 ×2 | — |
| M02 빙호 · gourd | flight.start | 조건 성립 시 | draft · lowpass 825Hz ×0.597 · air.jar / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| M02 빙호 · gourd | flight.update | 조건 성립 시 | draft · lowpass 825Hz ×0.597 · air.jar / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| M02 빙호 · gourd | flight.stop | 조건 성립 시 | draft · lowpass 825Hz ×0.597 · air.jar / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| M02 빙호 · gourd | fracture | 조건 성립 시 | pottery · ×0.91 0.43s · M02.fracture / cast p2 | 고정 입력 → 시작/제어 | 물성·동작 공유 ×5 | — |
| M03 원호파 · wave | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop · lowpass ×0.96 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| M03 원호파 · wave | launch | 조건 성립 시 | qi_launch · lowpass 3403Hz ×0.94 0.347s · qi_launch / target p3 | 고정 입력 → 시작/제어 | 고유 동작 | — |
| M03 원호파 · wave | hit | 조건 성립 시 | qi_hit · lowpass 3088Hz ×0.94 0.26s · qi_hit / contact p2 | 고정 입력 → 시작/제어 | 개별 | — |
| M03 원호파 · wave | burst | 조건 성립 시 | qi_hit · lowpass 3088Hz ×0.696 0.46s · qi_ring / cast p2 | 고정 입력 → 시작/제어 | 개별 | — |
| M03 원호파 · wave | flight.start | 조건 성립 시 | draft · bandpass 1020Hz ×0.671 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| M03 원호파 · wave | flight.update | 조건 성립 시 | draft · bandpass 1020Hz ×0.671 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| M03 원호파 · wave | flight.stop | 조건 성립 시 | draft · bandpass 1020Hz ×0.671 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| M04 뇌호 · gourd | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop · lowpass ×0.96 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| M04 뇌호 · gourd | launch | 조건 성립 시 | gourd_throw · lowpass 5026Hz ×1.05 0.318s · gourd_throw / target p3 | 고정 입력 → 시작/제어 | 고유 동작 | — |
| M04 뇌호 · gourd | hit | 조건 성립 시 | thunder_hit · ×1 · thunder_hit / single p3 | 선행 본체 시작 → 병합 | 본체 1회 | — |
| M04 뇌호 · gourd | burst | 조건 성립 시 | thunder_hit · ×1 · thunder_hit / single p3 | 고정 입력 → 시작/제어 | 본체 1회 | — |
| M04 뇌호 · gourd | block | 조건 성립 시 | shale · ×0.84 0.26s · qi_block / contact p2 | 조건 검사 wall → 시작/제어 | 물성·동작 공유 ×5 | — |
| M04 뇌호 · gourd | flight.start | 조건 성립 시 | draft · lowpass 777Hz ×0.59 · air.jar / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| M04 뇌호 · gourd | flight.update | 조건 성립 시 | draft · lowpass 777Hz ×0.59 · air.jar / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| M04 뇌호 · gourd | flight.stop | 조건 성립 시 | draft · lowpass 777Hz ×0.59 · air.jar / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| M04 뇌호 · gourd | fracture | 조건 성립 시 | pottery · ×0.91 0.43s · M02.fracture / cast p2 | 고정 입력 → 시작/제어 | 물성·동작 공유 ×5 | — |
| M05 천뢰호 · gourd | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop · lowpass ×0.96 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| M05 천뢰호 · gourd | launch | 조건 성립 시 | gourd_throw · lowpass 3351Hz ×0.82 0.415s · gourd_throw / target p3 | 고정 입력 → 시작/제어 | 고유 동작 | — |
| M05 천뢰호 · gourd | hit | 조건 성립 시 | cheonroe_thunder · ×1 · cheonroe_thunder / single p3 | 고정 입력 → 시작/제어 | 본체 1회 | — |
| M05 천뢰호 · gourd | burst | 조건 성립 시 | cheonroe_thunder · ×1 · cheonroe_thunder / single p3 | 조건 검사 wall → 시작/제어 | 본체 1회 | — |
| M05 천뢰호 · gourd | flight.start | 조건 성립 시 | draft · lowpass 716Hz ×0.564 · air.jar / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| M05 천뢰호 · gourd | flight.update | 조건 성립 시 | draft · lowpass 716Hz ×0.564 · air.jar / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| M05 천뢰호 · gourd | flight.stop | 조건 성립 시 | draft · lowpass 716Hz ×0.564 · air.jar / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| M05 천뢰호 · gourd | fracture | 조건 성립 시 | pottery · ×0.91 0.43s · M02.fracture / cast p2 | 고정 입력 → 시작/제어 | 물성·동작 공유 ×5 | — |
| M06 화호 · gourd | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop · lowpass ×0.96 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| M06 화호 · gourd | launch | 조건 성립 시 | gourd_throw · lowpass 2775Hz ×1 0.299s · gourd_throw / target p3 | 고정 입력 → 시작/제어 | 고유 동작 | — |
| M06 화호 · gourd | hit | 조건 성립 시 | fire_hit · ×1 · fire_hit / single p3 | 선행 본체 시작 → 병합 | 본체 1회 | — |
| M06 화호 · gourd | burst | 조건 성립 시 | fire_hit · ×1 · fire_hit / single p3 | 고정 입력 → 시작/제어 | 본체 1회 | — |
| M06 화호 · gourd | block | 조건 성립 시 | shale · ×0.84 0.26s · qi_block / contact p2 | 고정 입력 → 시작/제어 | 물성·동작 공유 ×5 | — |
| M06 화호 · gourd | flight.start | 조건 성립 시 | draft · lowpass 695Hz ×0.585 · air.jar / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| M06 화호 · gourd | flight.update | 조건 성립 시 | draft · lowpass 695Hz ×0.585 · air.jar / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| M06 화호 · gourd | flight.stop | 조건 성립 시 | draft · lowpass 695Hz ×0.585 · air.jar / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| M06 화호 · gourd | fracture | 조건 성립 시 | pottery · ×0.91 0.43s · M02.fracture / cast p2 | 고정 입력 → 시작/제어 | 물성·동작 공유 ×5 | — |
| M07 파진목 · stake | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop · lowpass ×0.96 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| M07 파진목 · stake | launch | 조건 성립 시 | timber · lowpass 3194Hz ×0.89 0.232s · qi_launch / target p3 | 고정 입력 → 시작/제어 | 고유 동작 | — |
| M07 파진목 · stake | plant | 조건 성립 시 | stake_plant · lowpass 3521Hz ×0.89 0.32s · stake_plant / cast p2 | 고정 입력 → 시작/제어 | 개별 | — |
| M07 파진목 · stake | trigger | 조건 성립 시 | stake_trigger · lowpass 3521Hz ×0.89 0.67s · stake_trigger / target p2 | 고정 입력 → 시작/제어 | 개별 | — |
| M07 파진목 · stake | flight.start | 조건 성립 시 | draft · lowpass 710Hz ×0.572 · air.jar / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| M07 파진목 · stake | flight.update | 조건 성립 시 | draft · lowpass 710Hz ×0.572 · air.jar / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| M07 파진목 · stake | flight.stop | 조건 성립 시 | draft · lowpass 710Hz ×0.572 · air.jar / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| M07 파진목 · stake | block | 의도적 무음 | — | 고정 입력→무음 | 설치 접촉은 plant가 담당 | — |
| M07 파진목 · stake | hit | 의도적 무음 | — | 고정 입력→무음 | 진목 본체는 trigger 한 번 | — |
| M07 파진목 · stake | burst | 의도적 무음 | — | 정책 | 진목 본체는 trigger 한 번 | — |
| M08 유인진목 · stake | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop · lowpass ×0.96 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| M08 유인진목 · stake | launch | 조건 성립 시 | timber · lowpass 4817Hz ×1.09 0.154s · qi_launch / target p3 | 고정 입력 → 시작/제어 | 고유 동작 | — |
| M08 유인진목 · stake | plant | 조건 성립 시 | stake_plant · lowpass 5071Hz ×1.09 0.32s · stake_plant / cast p2 | 고정 입력 → 시작/제어 | 개별 | — |
| M08 유인진목 · stake | trigger | 조건 성립 시 | stake_trigger · lowpass 5071Hz ×1.09 0.67s · stake_trigger / target p2 | 고정 입력 → 시작/제어 | 개별 | — |
| M08 유인진목 · stake | flight.start | 조건 성립 시 | draft · lowpass 770Hz ×0.595 · air.jar / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| M08 유인진목 · stake | flight.update | 조건 성립 시 | draft · lowpass 770Hz ×0.595 · air.jar / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| M08 유인진목 · stake | flight.stop | 조건 성립 시 | draft · lowpass 770Hz ×0.595 · air.jar / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| M08 유인진목 · stake | block | 의도적 무음 | — | 고정 입력→무음 | 설치 접촉은 plant가 담당 | — |
| M08 유인진목 · stake | hit | 의도적 무음 | — | 고정 입력→무음 | 진목 본체는 trigger 한 번 | — |
| M08 유인진목 · stake | burst | 의도적 무음 | — | 정책 | 진목 본체는 trigger 한 번 | — |
| M09 축지진목 · stake | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop · lowpass ×0.96 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| M09 축지진목 · stake | launch | 조건 성립 시 | gate_depart · lowpass 3089Hz ×0.88 0.338s · qi_launch / target p3 | 고정 입력 → 시작/제어 | 고유 동작 | — |
| M09 축지진목 · stake | plant | 조건 성립 시 | stake_plant · lowpass 3421Hz ×0.88 0.32s · stake_plant / cast p2 | 고정 입력 → 시작/제어 | 개별 | — |
| M09 축지진목 · stake | gate-depart | 조건 성립 시 | gate_depart · ×1 · gate_depart / cast p2 | 고정 입력 → 시작/제어 | 개별 | — |
| M09 축지진목 · stake | gate-arrive | 조건 성립 시 | gate_arrive · ×1 · gate_arrive / cast p2 | 고정 입력 → 시작/제어 | 개별 | — |
| M09 축지진목 · stake | flight.start | 조건 성립 시 | draft · lowpass 706Hz ×0.571 · air.jar / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| M09 축지진목 · stake | flight.update | 조건 성립 시 | draft · lowpass 706Hz ×0.571 · air.jar / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| M09 축지진목 · stake | flight.stop | 조건 성립 시 | draft · lowpass 706Hz ×0.571 · air.jar / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| M09 축지진목 · stake | block | 의도적 무음 | — | 고정 입력→무음 | 설치 접촉은 plant가 담당 | — |
| M09 축지진목 · stake | hit | 의도적 무음 | — | 정책 | 진목 본체는 trigger 한 번 | — |
| M09 축지진목 · stake | burst | 의도적 무음 | — | 정책 | 진목 본체는 trigger 한 번 | — |
| M10 회생진목 · stake | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop · lowpass ×0.96 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| M10 회생진목 · stake | launch | 조건 성립 시 | heal · lowpass 2618Hz ×1.1 0.299s · qi_launch / target p3 | 고정 입력 → 시작/제어 | 고유 동작 | — |
| M10 회생진목 · stake | plant | 조건 성립 시 | stake_plant · lowpass 2971Hz ×1.1 0.32s · stake_plant / cast p2 | 고정 입력 → 시작/제어 | 개별 | — |
| M10 회생진목 · stake | heal | 조건 성립 시 | heal · ×1 · heal / target p2 | 고정 입력 → 시작/제어 | 물성·동작 공유 ×2 | — |
| M10 회생진목 · stake | flight.start | 조건 성립 시 | draft · lowpass 689Hz ×0.596 · air.jar / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| M10 회생진목 · stake | flight.update | 조건 성립 시 | draft · lowpass 689Hz ×0.596 · air.jar / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| M10 회생진목 · stake | flight.stop | 조건 성립 시 | draft · lowpass 689Hz ×0.596 · air.jar / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| M10 회생진목 · stake | block | 의도적 무음 | — | 고정 입력→무음 | 설치 접촉은 plant가 담당 | — |
| M10 회생진목 · stake | hit | 의도적 무음 | — | 정책 | 진목 본체는 trigger 한 번 | — |
| M10 회생진목 · stake | burst | 의도적 무음 | — | 정책 | 진목 본체는 trigger 한 번 | — |
| M11 반탄파 · wave | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop · lowpass ×0.96 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| M11 반탄파 · wave | launch | 조건 성립 시 | stake_trigger · lowpass 5026Hz ×1.11 0.328s · qi_launch / target p3 | 고정 입력 → 시작/제어 | 고유 동작 | — |
| M11 반탄파 · wave | hit | 조건 성립 시 | qi_hit · lowpass 4560Hz ×1.11 0.26s · qi_hit / contact p2 | 조건 검사 body → 시작/제어 | 개별 | — |
| M11 반탄파 · wave | burst | 조건 성립 시 | qi_hit · lowpass 4560Hz ×0.821 0.44s · qi_ring / cast p2 | 조건 검사 wall → 시작/제어 | 개별 | — |
| M11 반탄파 · wave | reflect | 조건 성립 시 | timber · ×1.22 0.18s · qi_reflect / contact p2 | 고정 입력 → 시작/제어 | 물성·동작 공유 ×2 | — |
| M11 반탄파 · wave | flight.start | 조건 성립 시 | draft · bandpass 1105Hz ×0.694 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| M11 반탄파 · wave | flight.update | 조건 성립 시 | draft · bandpass 1105Hz ×0.694 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| M11 반탄파 · wave | flight.stop | 조건 성립 시 | draft · bandpass 1105Hz ×0.694 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| M12 삼재파 · wave | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop · lowpass ×0.96 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| M12 삼재파 · wave | launch | 조건 성립 시 | timber · lowpass 3874Hz ×1.08 0.203s · qi_launch / target p3 | 고정 입력 → 시작/제어 | 고유 동작 | — |
| M12 삼재파 · wave | hit | 조건 성립 시 | qi_hit · lowpass 3515Hz ×1.08 0.26s · qi_hit / contact p2 | 고정 입력 → 시작/제어 | 개별 | — |
| M12 삼재파 · wave | burst | 조건 성립 시 | qi_hit · lowpass 3515Hz ×0.799 0.31s · qi_ring / cast p2 | 고정 입력 → 시작/제어 | 개별 | — |
| M12 삼재파 · wave | flight.start | 조건 성립 시 | draft · bandpass 1044Hz ×0.69 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| M12 삼재파 · wave | flight.update | 조건 성립 시 | draft · bandpass 1044Hz ×0.69 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| M12 삼재파 · wave | flight.stop | 조건 성립 시 | draft · bandpass 1044Hz ×0.69 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| M13 연폭호 · gourd | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop · lowpass ×0.96 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| M13 연폭호 · gourd | launch | 조건 성립 시 | gourd_throw · lowpass 4817Hz ×0.93 0.376s · gourd_throw / target p3 | 고정 입력 → 시작/제어 | 고유 동작 | — |
| M13 연폭호 · gourd | hit | 조건 성립 시 | fire_hit · lowpass 3721Hz ×0.88 0.63s · chain_fire / single p3 | 선행 본체 시작 → 병합 | 본체 1회 | — |
| M13 연폭호 · gourd | burst | 조건 성립 시 | fire_hit · lowpass 3721Hz ×0.88 0.63s · chain_fire / single p3 | 고정 입력 → 시작/제어 | 본체 1회 | — |
| M13 연폭호 · gourd | block | 조건 성립 시 | shale · ×0.84 0.26s · qi_block / contact p2 | 고정 입력 → 시작/제어 | 물성·동작 공유 ×5 | — |
| M13 연폭호 · gourd | flight.start | 조건 성립 시 | draft · lowpass 770Hz ×0.576 · air.jar / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| M13 연폭호 · gourd | flight.update | 조건 성립 시 | draft · lowpass 770Hz ×0.576 · air.jar / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| M13 연폭호 · gourd | flight.stop | 조건 성립 시 | draft · lowpass 770Hz ×0.576 · air.jar / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| M13 연폭호 · gourd | fracture | 조건 성립 시 | pottery · ×0.91 0.43s · M02.fracture / cast p2 | 고정 입력 → 시작/제어 | 물성·동작 공유 ×5 | — |
| M13 연폭호 · gourd | chain | 조건 성립 시 | pottery · ×1.23 0.24s · M13.chain / cast p2 | 고정 입력 → 시작/제어 | 개별 | — |
| M14 동심파 · wave | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop · lowpass ×0.96 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| M14 동심파 · wave | launch | 조건 성립 시 | qi_launch · lowpass 1937Hz ×0.79 0.405s · qi_launch / target p3 | 고정 입력 → 시작/제어 | 고유 동작 | — |
| M14 동심파 · wave | hit | 조건 성립 시 | qi_hit · lowpass 1758Hz ×0.79 0.26s · qi_hit / contact p2 | 고정 입력 → 시작/제어 | 개별 | — |
| M14 동심파 · wave | burst | 조건 성립 시 | qi_hit · lowpass 1758Hz ×0.585 0.52s · qi_ring / cast p2 | 고정 입력 → 시작/제어 | 개별 | — |
| M14 동심파 · wave | flight.start/update/stop | 비해당 | — | 연속 투사체 없음 | 준비·검격·신체 이동 또는 즉시 전개 | — |
| M15 팔괘파 · wave | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop · lowpass ×0.96 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| M15 팔괘파 · wave | launch | 조건 성립 시 | timber · lowpass 2304Hz ×0.84 0.27s · qi_launch / target p3 | 고정 입력 → 시작/제어 | 고유 동작 | — |
| M15 팔괘파 · wave | hit | 조건 성립 시 | qi_hit · lowpass 2090Hz ×0.84 0.26s · qi_hit / contact p2 | 고정 입력 → 시작/제어 | 개별 | — |
| M15 팔괘파 · wave | burst | 조건 성립 시 | qi_hit · lowpass 2090Hz ×0.622 0.38s · qi_ring / cast p2 | 고정 입력 → 시작/제어 | 개별 | — |
| M15 팔괘파 · wave | flight.start | 조건 성립 시 | draft · bandpass 963Hz ×0.658 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| M15 팔괘파 · wave | flight.update | 조건 성립 시 | draft · bandpass 963Hz ×0.658 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| M15 팔괘파 · wave | flight.stop | 조건 성립 시 | draft · bandpass 963Hz ×0.658 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| M99 오방봉진 · stake | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop · lowpass ×0.96 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| M99 오방봉진 · stake | launch | 조건 성립 시 | timber · lowpass 1749Hz ×0.76 0.299s · qi_launch / target p3 | 고정 입력 → 시작/제어 | 고유 동작 | — |
| M99 오방봉진 · stake | plant | 조건 성립 시 | stake_plant · lowpass 2141Hz ×0.76 0.32s · stake_plant / cast p2 | 고정 입력 → 시작/제어 | 개별 | — |
| M99 오방봉진 · stake | trigger | 조건 성립 시 | stake_trigger · lowpass 2141Hz ×0.76 0.67s · stake_trigger / target p2 | 고정 입력 → 시작/제어 | 개별 | — |
| M99 오방봉진 · stake | flight.start | 조건 성립 시 | draft · lowpass 657Hz ×0.557 · air.jar / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| M99 오방봉진 · stake | flight.update | 조건 성립 시 | draft · lowpass 657Hz ×0.557 · air.jar / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| M99 오방봉진 · stake | flight.stop | 조건 성립 시 | draft · lowpass 657Hz ×0.557 · air.jar / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| M99 오방봉진 · stake | block | 의도적 무음 | — | 고정 입력→무음 | 설치 접촉은 plant가 담당 | — |
| M99 오방봉진 · stake | hit | 의도적 무음 | — | 고정 입력→무음 | 진목 본체는 trigger 한 번 | — |
| M99 오방봉진 · stake | burst | 의도적 무음 | — | 정책 | 진목 본체는 trigger 한 번 | — |
| O01 혼령탄 · spirit | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop · bandpass ×0.83 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| O01 혼령탄 · spirit | launch | 조건 성립 시 | sodan_release · ×1 · sodan_release_trill / single p4 | 고정 입력 → 시작/제어 | 방울 고정 | — |
| O01 혼령탄 · spirit | hit | 조건 성립 시 | spirit_hit · lowpass 3560Hz ×0.94 0.367s · spirit_hit / contact p2 | 고정 입력 → 시작/제어 | 고유 동작 · 본체 접촉 병합 | — |
| O01 혼령탄 · spirit | block | 조건 성립 시 | spirit_hit · ×1 · spirit_block / contact p2 | 조건 검사 wall → 시작/제어 | 물성·동작 공유 ×14 | — |
| O01 혼령탄 · spirit | burst | 조건 성립 시 | spirit_hit · lowpass 2550Hz ×0.799 0.55s · spirit_hit / cast p2 | 고정 입력 → 시작/제어 | 개별 · 본체 접촉 병합 | — |
| O01 혼령탄 · spirit | flight.start | 조건 성립 시 | draft · bandpass 1028Hz ×0.671 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| O01 혼령탄 · spirit | flight.update | 조건 성립 시 | draft · bandpass 1028Hz ×0.671 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| O01 혼령탄 · spirit | flight.stop | 조건 성립 시 | draft · bandpass 1028Hz ×0.671 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| O02 투과령 · spirit | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop · bandpass ×0.83 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| O02 투과령 · spirit | launch | 조건 성립 시 | sodan_release · ×1 · sodan_release_trill / single p4 | 고정 입력 → 시작/제어 | 방울 고정 | — |
| O02 투과령 · spirit | hit | 조건 성립 시 | spirit_hit · lowpass 6492Hz ×1.13 0.28s · spirit_hit / contact p2 | 조건 검사 wall → 시작/제어 | 고유 동작 · 본체 접촉 병합 | — |
| O02 투과령 · spirit | burst | 조건 성립 시 | spirit_hit · lowpass 4650Hz ×0.96 0.55s · spirit_hit / cast p2 | 고정 입력 → 시작/제어 | 개별 · 본체 접촉 병합 | — |
| O02 투과령 · spirit | flight.start | 조건 성립 시 | draft · bandpass 1181Hz ×0.697 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| O02 투과령 · spirit | flight.update | 조건 성립 시 | draft · bandpass 1181Hz ×0.697 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| O02 투과령 · spirit | flight.stop | 조건 성립 시 | draft · bandpass 1181Hz ×0.697 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| O02 투과령 · spirit | pierce | 조건 성립 시 | spirit_depart · ×1.24 0.21s · O02.pierce / cast p2 | 조건 검사 body → 시작/제어 | 개별 | — |
| O02 투과령 · spirit | block | 의도적 무음 | — | 정책 | 지형을 통과한다 | — |
| O03 역천령 · spirit | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop · bandpass ×0.83 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| O03 역천령 · spirit | launch | 조건 성립 시 | sodan_release · ×1 · sodan_release_trill / single p4 | 고정 입력 → 시작/제어 | 방울 고정 | — |
| O03 역천령 · spirit | hit | 조건 성립 시 | spirit_hit · lowpass 2304Hz ×0.78 0.425s · spirit_hit / contact p2 | 고정 입력 → 시작/제어 | 고유 동작 · 본체 접촉 병합 | — |
| O03 역천령 · spirit | block | 조건 성립 시 | spirit_hit · ×1 · spirit_block / contact p2 | 고정 입력 → 시작/제어 | 물성·동작 공유 ×14 | — |
| O03 역천령 · spirit | burst | 조건 성립 시 | spirit_hit · lowpass 1650Hz ×0.663 0.55s · spirit_hit / cast p2 | 고정 입력 → 시작/제어 | 개별 · 본체 접촉 병합 | — |
| O03 역천령 · spirit | flight.start | 조건 성립 시 | draft · bandpass 963Hz ×0.65 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| O03 역천령 · spirit | flight.update | 조건 성립 시 | draft · bandpass 963Hz ×0.65 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| O03 역천령 · spirit | flight.stop | 조건 성립 시 | draft · bandpass 963Hz ×0.65 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| O03 역천령 · spirit | reverse | 조건 성립 시 | spirit_depart · ×0.81 0.45s · O03.reverse / cast p2 | 고정 입력 → 시작/제어 | 개별 | — |
| O04 황천창 · spirit | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop · bandpass ×0.83 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| O04 황천창 · spirit | launch | 조건 성립 시 | sodan_release · ×1 · sodan_release_trill / single p4 | 고정 입력 → 시작/제어 | 방울 고정 | — |
| O04 황천창 · spirit | hit | 조건 성립 시 | spirit_hit · lowpass 4817Hz ×0.83 0.328s · spirit_hit / contact p2 | 고정 입력 → 시작/제어 | 고유 동작 · 본체 접촉 병합 | — |
| O04 황천창 · spirit | burst | 조건 성립 시 | spirit_hit · lowpass 3450Hz ×0.705 0.55s · spirit_hit / cast p2 | 조건 검사 wall → 시작/제어 | 개별 · 본체 접촉 병합 | — |
| O04 황천창 · spirit | flight.start | 조건 성립 시 | draft · bandpass 1094Hz ×0.656 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| O04 황천창 · spirit | flight.update | 조건 성립 시 | draft · bandpass 1094Hz ×0.656 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| O04 황천창 · spirit | flight.stop | 조건 성립 시 | draft · bandpass 1094Hz ×0.656 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| O04 황천창 · spirit | block | 의도적 무음 | — | 정책 | 지형을 통과한다 | — |
| O05 회귀망령 · spirit | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop · bandpass ×0.83 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| O05 회귀망령 · spirit | launch | 조건 성립 시 | sodan_release · ×1 · sodan_release_trill / single p4 | 고정 입력 → 시작/제어 | 방울 고정 | — |
| O05 회귀망령 · spirit | hit | 조건 성립 시 | spirit_hit · lowpass 2932Hz ×1.08 0.434s · spirit_hit / contact p2 | 선행 본체 시작 → 병합 | 고유 동작 · 본체 접촉 병합 | — |
| O05 회귀망령 · spirit | block | 조건 성립 시 | spirit_hit · ×1 · spirit_block / contact p2 | 조건 검사 wall → 시작/제어 | 물성·동작 공유 ×14 | — |
| O05 회귀망령 · spirit | burst | 조건 성립 시 | spirit_hit · lowpass 2100Hz ×0.918 0.55s · spirit_hit / cast p2 | 고정 입력 → 시작/제어 | 개별 · 본체 접촉 병합 | — |
| O05 회귀망령 · spirit | flight.start | 조건 성립 시 | draft · bandpass 995Hz ×0.69 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| O05 회귀망령 · spirit | flight.update | 조건 성립 시 | draft · bandpass 995Hz ×0.69 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| O05 회귀망령 · spirit | flight.stop | 조건 성립 시 | draft · bandpass 995Hz ×0.69 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| O05 회귀망령 · spirit | return | 조건 성립 시 | gasp · ×0.76 0.4s · O05.return / cast p2 | 고정 입력 → 시작/제어 | 개별 | — |
| O06 쇠망부 · curse | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop · bandpass ×0.83 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| O06 쇠망부 · curse | launch | 조건 성립 시 | sodan_release · ×1 0.42s · sodan_release / single p4 | 고정 입력 → 시작/제어 | 방울 고정 | — |
| O06 쇠망부 · curse | hit | 조건 성립 시 | curse_attach · ×0.85 0.29s · spirit_hit / contact p2 | 고정 입력 → 시작/제어 | 개별 | — |
| O06 쇠망부 · curse | block | 조건 성립 시 | spirit_hit · ×1 · spirit_block / contact p2 | 고정 입력 → 시작/제어 | 물성·동작 공유 ×14 | — |
| O06 쇠망부 · curse | status | 조건 성립 시 | talisman · lowpass 2461Hz ×0.85 0.463s · curse_attach / target p2 | 고정 입력 → 시작/제어 | 고유 동작 | — |
| O06 쇠망부 · curse | flight.start | 조건 성립 시 | draft · bandpass 971Hz ×0.659 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| O06 쇠망부 · curse | flight.update | 조건 성립 시 | draft · bandpass 971Hz ×0.659 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| O06 쇠망부 · curse | flight.stop | 조건 성립 시 | draft · bandpass 971Hz ×0.659 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| O06 쇠망부 · curse | status-end | 실제 만료 | fold | tickCurses | 시작과 구별 | — |
| O07 증오부 · curse | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop · bandpass ×0.83 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| O07 증오부 · curse | launch | 조건 성립 시 | sodan_release · ×1 0.42s · sodan_release / single p4 | 고정 입력 → 시작/제어 | 방울 고정 | — |
| O07 증오부 · curse | hit | 조건 성립 시 | curse_attach · ×1.12 0.29s · spirit_hit / contact p2 | 고정 입력 → 시작/제어 | 개별 | — |
| O07 증오부 · curse | block | 조건 성립 시 | spirit_hit · ×1 · spirit_block / contact p2 | 조건 검사 wall → 시작/제어 | 물성·동작 공유 ×14 | — |
| O07 증오부 · curse | status | 조건 성립 시 | talisman · lowpass 5550Hz ×1.12 0.309s · curse_attach / target p2 | 고정 입력 → 시작/제어 | 고유 동작 | — |
| O07 증오부 · curse | flight.start | 조건 성립 시 | draft · bandpass 1132Hz ×0.696 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| O07 증오부 · curse | flight.update | 조건 성립 시 | draft · bandpass 1132Hz ×0.696 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| O07 증오부 · curse | flight.stop | 조건 성립 시 | draft · bandpass 1132Hz ×0.696 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| O07 증오부 · curse | status-end | 실제 만료 | fold | tickCurses | 시작과 구별 | — |
| O08 현형부 · curse | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop · bandpass ×0.83 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| O08 현형부 · curse | launch | 조건 성립 시 | sodan_release · ×1 0.42s · sodan_release / single p4 | 고정 입력 → 시작/제어 | 방울 고정 | — |
| O08 현형부 · curse | hit | 조건 성립 시 | curse_attach · ×1.18 0.29s · spirit_hit / contact p2 | 고정 입력 → 시작/제어 | 개별 | — |
| O08 현형부 · curse | block | 조건 성립 시 | spirit_hit · ×1 · spirit_block / contact p2 | 조건 검사 wall → 시작/제어 | 물성·동작 공유 ×14 | — |
| O08 현형부 · curse | status | 조건 성립 시 | talisman · lowpass 7749Hz ×1.18 0.367s · curse_attach / target p2 | 고정 입력 → 시작/제어 | 고유 동작 | — |
| O08 현형부 · curse | flight.start | 조건 성립 시 | draft · bandpass 1247Hz ×0.704 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| O08 현형부 · curse | flight.update | 조건 성립 시 | draft · bandpass 1247Hz ×0.704 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| O08 현형부 · curse | flight.stop | 조건 성립 시 | draft · bandpass 1247Hz ×0.704 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| O08 현형부 · curse | status-end | 실제 만료 | fold | tickCurses | 시작과 구별 | — |
| O09 섭혼부 · curse | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop · bandpass ×0.83 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| O09 섭혼부 · curse | launch | 조건 성립 시 | sodan_release · ×1 0.42s · sodan_release / single p4 | 고정 입력 → 시작/제어 | 방울 고정 | — |
| O09 섭혼부 · curse | block | 조건 성립 시 | spirit_hit · ×1 · spirit_block / contact p2 | 조건 검사 wall → 시작/제어 | 물성·동작 공유 ×14 | — |
| O09 섭혼부 · curse | status | 조건 성립 시 | talisman · lowpass 2199Hz ×0.76 0.56s · curse_attach / target p2 | 고정 입력 → 시작/제어 | 고유 동작 | — |
| O09 섭혼부 · curse | flight.start | 조건 성립 시 | draft · bandpass 957Hz ×0.647 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| O09 섭혼부 · curse | flight.update | 조건 성립 시 | draft · bandpass 957Hz ×0.647 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| O09 섭혼부 · curse | flight.stop | 조건 성립 시 | draft · bandpass 957Hz ×0.647 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| O09 섭혼부 · curse | hit | 의도적 무음 | — | 정책 | 전향은 status | — |
| O09 섭혼부 · curse | status-end | 의도적 무음 | — | 전향 유지 | 시작과 구별 | — |
| O10 지박부 · curse | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop · bandpass ×0.83 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| O10 지박부 · curse | launch | 조건 성립 시 | sodan_release · ×1 0.42s · sodan_release / single p4 | 고정 입력 → 시작/제어 | 방울 고정 | — |
| O10 지박부 · curse | hit | 조건 성립 시 | curse_attach · ×0.92 0.29s · spirit_hit / contact p2 | 고정 입력 → 시작/제어 | 개별 | — |
| O10 지박부 · curse | block | 조건 성립 시 | spirit_hit · ×1 · spirit_block / contact p2 | 조건 검사 wall → 시작/제어 | 물성·동작 공유 ×14 | — |
| O10 지박부 · curse | summon | 조건 성립 시 | summon_appear · ×1 · summon_appear / target p2 | 고정 입력 → 시작/제어 | 개별 | — |
| O10 지박부 · curse | depart | 조건 성립 시 | spirit_depart · ×1 · spirit_depart / target p2 | 고정 입력 → 시작/제어 | 물성·동작 공유 ×6 | — |
| O10 지박부 · curse | status | 조건 성립 시 | talisman · lowpass 3822Hz ×0.92 0.328s · curse_attach / target p2 | 고정 입력 → 시작/제어 | 고유 동작 | — |
| O10 지박부 · curse | flight.start | 조건 성립 시 | draft · bandpass 1042Hz ×0.669 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| O10 지박부 · curse | flight.update | 조건 성립 시 | draft · bandpass 1042Hz ×0.669 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| O10 지박부 · curse | flight.stop | 조건 성립 시 | draft · bandpass 1042Hz ×0.669 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| O10 지박부 · curse | status-end | 실제 만료 | fold | tickCurses | 시작과 구별 | — |
| O11 배회령 · summon | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop · bandpass ×0.83 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| O11 배회령 · summon | launch | 조건 성립 시 | sodan_release · ×1 0.42s · sodan_release / single p4 | 고정 입력 → 시작/제어 | 방울 고정 | — |
| O11 배회령 · summon | hit | 조건 성립 시 | spirit_hit · bandpass 1392Hz ×0.88 0.26s · spirit_hit / contact p2 | 고정 입력 → 시작/제어 | 개별 | — |
| O11 배회령 · summon | block | 조건 성립 시 | spirit_hit · ×1 · spirit_block / contact p2 | 고정 입력 → 시작/제어 | 물성·동작 공유 ×14 | — |
| O11 배회령 · summon | summon | 조건 성립 시 | summon_appear · lowpass 3037Hz ×0.88 0.695s · summon_appear / target p2 | 고정 입력 → 시작/제어 | 고유 동작 | — |
| O11 배회령 · summon | depart | 조건 성립 시 | spirit_depart · ×1 · spirit_depart / target p2 | 고정 입력 → 시작/제어 | 물성·동작 공유 ×6 | — |
| O11 배회령 · summon | flight.start | 조건 성립 시 | draft · bandpass 1001Hz ×0.663 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| O11 배회령 · summon | flight.update | 조건 성립 시 | draft · bandpass 1001Hz ×0.663 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| O11 배회령 · summon | flight.stop | 조건 성립 시 | draft · bandpass 1001Hz ×0.663 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| O11 배회령 · summon | summon-action | 소환 후 | O11→scrape | 고정 입력 자동 발사 | 소환자 발동과 구별 | — |
| O12 등불귀 · summon | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop · bandpass ×0.83 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| O12 등불귀 · summon | launch | 조건 성립 시 | sodan_release · ×1 0.42s · sodan_release / single p4 | 고정 입력 → 시작/제어 | 방울 고정 | — |
| O12 등불귀 · summon | hit | 조건 성립 시 | spirit_hit · bandpass 2448Hz ×1.17 0.26s · spirit_hit / contact p2 | 고정 입력 → 시작/제어 | 개별 | — |
| O12 등불귀 · summon | block | 조건 성립 시 | spirit_hit · ×1 · spirit_block / contact p2 | 조건 검사 wall → 시작/제어 | 물성·동작 공유 ×14 | — |
| O12 등불귀 · summon | summon | 조건 성립 시 | summon_appear · lowpass 5340Hz ×1.17 0.589s · summon_appear / target p2 | 고정 입력 → 시작/제어 | 고유 동작 | — |
| O12 등불귀 · summon | depart | 조건 성립 시 | spirit_depart · ×1 · spirit_depart / target p2 | 조건 검사 wall → 시작/제어 | 물성·동작 공유 ×6 | — |
| O12 등불귀 · summon | flight.start | 조건 성립 시 | draft · bandpass 1121Hz ×0.702 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| O12 등불귀 · summon | flight.update | 조건 성립 시 | draft · bandpass 1121Hz ×0.702 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| O12 등불귀 · summon | flight.stop | 조건 성립 시 | draft · bandpass 1121Hz ×0.702 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| O12 등불귀 · summon | summon-action | 소환 후 | O12→fire_hit | 고정 입력 자동 발사 | 소환자 발동과 구별 | — |
| O13 호혼령 · summon | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop · bandpass ×0.83 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| O13 호혼령 · summon | launch | 조건 성립 시 | sodan_release · ×1 0.42s · sodan_release / single p4 | 고정 입력 → 시작/제어 | 방울 고정 | — |
| O13 호혼령 · summon | block | 조건 성립 시 | spirit_hit · ×1 · spirit_block / contact p2 | 고정 입력 → 시작/제어 | 물성·동작 공유 ×14 | — |
| O13 호혼령 · summon | summon | 조건 성립 시 | summon_appear · lowpass 1466Hz ×0.74 1.11s · summon_appear / target p2 | 고정 입력 → 시작/제어 | 고유 동작 | — |
| O13 호혼령 · summon | depart | 조건 성립 시 | spirit_depart · ×1 · spirit_depart / target p2 | 조건 검사 body → 시작/제어 | 물성·동작 공유 ×6 | — |
| O13 호혼령 · summon | heal | 조건 성립 시 | heal · ×1 · heal / target p2 | 고정 입력 → 시작/제어 | 물성·동작 공유 ×2 | — |
| O13 호혼령 · summon | flight.start | 조건 성립 시 | draft · bandpass 919Hz ×0.644 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| O13 호혼령 · summon | flight.update | 조건 성립 시 | draft · bandpass 919Hz ×0.644 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| O13 호혼령 · summon | flight.stop | 조건 성립 시 | draft · bandpass 919Hz ×0.644 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| O13 호혼령 · summon | hit | 의도적 무음 | — | 정책 | 수호는 heal | — |
| O13 호혼령 · summon | summon-action | 소환 후 | heal | 범위 수호 | 소환자 발동과 구별 | — |
| O14 먹귀 · summon | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop · bandpass ×0.83 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| O14 먹귀 · summon | launch | 조건 성립 시 | sodan_release · ×1 0.42s · sodan_release / single p4 | 고정 입력 → 시작/제어 | 방울 고정 | — |
| O14 먹귀 · summon | block | 조건 성립 시 | spirit_hit · ×1 · spirit_block / contact p2 | 고정 입력 → 시작/제어 | 물성·동작 공유 ×14 | — |
| O14 먹귀 · summon | summon | 조건 성립 시 | grunt · lowpass 2199Hz ×0.8 0.511s · summon_appear / target p2 | 고정 입력 → 시작/제어 | 고유 동작 | — |
| O14 먹귀 · summon | depart | 조건 성립 시 | spirit_depart · ×1 · spirit_depart / target p2 | 고정 입력 → 시작/제어 | 물성·동작 공유 ×6 | — |
| O14 먹귀 · summon | flight.start | 조건 성립 시 | draft · bandpass 957Hz ×0.652 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| O14 먹귀 · summon | flight.update | 조건 성립 시 | draft · bandpass 957Hz ×0.652 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| O14 먹귀 · summon | flight.stop | 조건 성립 시 | draft · bandpass 957Hz ×0.652 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| O14 먹귀 · summon | hit | 의도적 무음 | — | 정책 | 포획은 bind, 전가는 재타격 없음 | — |
| O14 먹귀 · summon | summon-action | 소환 후 | bind | 실제 삼킨 대상이 있을 때 | 소환자 발동과 구별 | — |
| O15 반향령 · summon | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop · bandpass ×0.83 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| O15 반향령 · summon | launch | 조건 성립 시 | sodan_release · ×1 0.42s · sodan_release / single p4 | 고정 입력 → 시작/제어 | 방울 고정 | — |
| O15 반향령 · summon | block | 조건 성립 시 | spirit_hit · ×1 · spirit_block / contact p2 | 조건 검사 wall → 시작/제어 | 물성·동작 공유 ×14 | — |
| O15 반향령 · summon | summon | 조건 성립 시 | summon_appear · lowpass 3979Hz ×1.06 1.042s · summon_appear / target p2 | 고정 입력 → 시작/제어 | 고유 동작 | — |
| O15 반향령 · summon | depart | 조건 성립 시 | spirit_depart · ×1 · spirit_depart / target p2 | 조건 검사 wall → 시작/제어 | 물성·동작 공유 ×6 | — |
| O15 반향령 · summon | flight.start | 조건 성립 시 | draft · bandpass 1050Hz ×0.688 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| O15 반향령 · summon | flight.update | 조건 성립 시 | draft · bandpass 1050Hz ×0.688 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| O15 반향령 · summon | flight.stop | 조건 성립 시 | draft · bandpass 1050Hz ×0.688 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| O15 반향령 · summon | hit | 의도적 무음 | — | 정책 | 반향은 복제한 기예로 발음 | — |
| O15 반향령 · summon | summon-action | 소환 후 | O01→qi_launch | 고정 입력 자동 발사 | 유료 시전 복제 · 방울 생략 | — |
| O16 만혼귀결 · spirit | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop · bandpass ×0.83 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| O16 만혼귀결 · spirit | launch | 조건 성립 시 | sodan_release · ×1 · sodan_release_trill / single p4 | 고정 입력 → 시작/제어 | 방울 고정 | — |
| O16 만혼귀결 · spirit | hit | 조건 성립 시 | spirit_hit · lowpass 1675Hz ×0.71 0.569s · spirit_hit / contact p2 | 고정 입력 → 시작/제어 | 고유 동작 · 본체 접촉 병합 | — |
| O16 만혼귀결 · spirit | block | 조건 성립 시 | spirit_hit · ×1 · spirit_block / contact p2 | 조건 검사 wall → 시작/제어 | 물성·동작 공유 ×14 | — |
| O16 만혼귀결 · spirit | burst | 조건 성립 시 | spirit_hit · lowpass 1200Hz ×0.603 0.55s · spirit_hit / cast p2 | 조건 검사 wall → 시작/제어 | 개별 · 본체 접촉 병합 | — |
| O16 만혼귀결 · spirit | flight.start | 조건 성립 시 | draft · bandpass 930Hz ×0.64 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| O16 만혼귀결 · spirit | flight.update | 조건 성립 시 | draft · bandpass 930Hz ×0.64 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| O16 만혼귀결 · spirit | flight.stop | 조건 성립 시 | draft · bandpass 930Hz ×0.64 · air.silk / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| O16 만혼귀결 · spirit | converge | 조건 성립 시 | spirit_depart · ×0.68 0.59s · O16.converge / cast p2 | 고정 입력 → 시작/제어 | 개별 | — |
| S00 평참 · sword | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop · highpass ×1.13 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| S00 평참 · sword | swing | 조건 성립 시 | sword_swing · lowpass 8587Hz ×1 0.444s · sword_swing / stroke p3 | 고정 입력 → 시작/제어 | 고유 동작 | — |
| S00 평참 · sword | hit | 조건 성립 시 | sword_hit · lowpass 7860Hz ×0.96 0.45s · sword_hit / contact p2 | 고정 입력 → 시작/제어 | 개별 | — |
| S00 평참 · sword | launch | 의도적 무음 | — | 고정 입력→무음 | 실제 검격 위상에서만 swing | — |
| S00 평참 · sword | flight.start/update/stop | 비해당 | — | 연속 투사체 없음 | 준비·검격·신체 이동 또는 즉시 전개 | — |
| S01 도약참 · rush | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop · highpass ×1.13 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| S01 도약참 · rush | launch | 조건 성립 시 | fold · lowpass 3833Hz ×1.05 0.28s · rush / target p3 | 고정 입력 → 시작/제어 | 고유 동작 | — |
| S01 도약참 · rush | hit | 조건 성립 시 | sword_hit · lowpass 3508Hz ×1.008 0.45s · sword_hit / contact p2 | 고정 입력 → 시작/제어 | 개별 | — |
| S01 도약참 · rush | flight.start/update/stop | 비해당 | — | 연속 투사체 없음 | 준비·검격·신체 이동 또는 즉시 전개 | — |
| S02 사생참 · sword | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop · highpass ×1.13 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| S02 사생참 · sword | swing | 조건 성립 시 | sword_swing · lowpass 4084Hz ×0.78 0.656s · sword_swing / stroke p3 | 고정 입력 → 시작/제어 | 고유 동작 | — |
| S02 사생참 · sword | hit | 조건 성립 시 | sword_hit · lowpass 3738Hz ×0.749 0.45s · sword_hit / contact p2 | 고정 입력 → 시작/제어 | 개별 | — |
| S02 사생참 · sword | launch | 의도적 무음 | — | 고정 입력→무음 | 실제 검격 위상에서만 swing | — |
| S02 사생참 · sword | flight.start/update/stop | 비해당 | — | 연속 투사체 없음 | 준비·검격·신체 이동 또는 즉시 전개 | — |
| S03 횡참 · sword | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop · highpass ×1.13 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| S03 횡참 · sword | swing | 조건 성립 시 | sword_swing · lowpass 6388Hz ×0.89 0.531s · sword_swing / stroke p3 | 고정 입력 → 시작/제어 | 고유 동작 | — |
| S03 횡참 · sword | hit | 조건 성립 시 | sword_hit · lowpass 5847Hz ×0.854 0.45s · sword_hit / contact p2 | 고정 입력 → 시작/제어 | 개별 | — |
| S03 횡참 · sword | launch | 의도적 무음 | — | 고정 입력→무음 | 실제 검격 위상에서만 swing | — |
| S03 횡참 · sword | flight.start/update/stop | 비해당 | — | 연속 투사체 없음 | 준비·검격·신체 이동 또는 즉시 전개 | — |
| S04 파산격 · rush | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop · highpass ×1.13 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| S04 파산격 · rush | launch | 조건 성립 시 | enemy_wing · lowpass 1843Hz ×0.78 0.376s · rush / target p3 | 고정 입력 → 시작/제어 | 고유 동작 | — |
| S04 파산격 · rush | hit | 조건 성립 시 | sword_hit · lowpass 1687Hz ×0.749 0.45s · sword_hit / contact p2 | 고정 입력 → 시작/제어 | 개별 | — |
| S04 파산격 · rush | landing | 조건 성립 시 | rock_impact · lowpass 1930Hz ×0.82 0.39s · sword.landing / cast p2 | 고정 입력 → 시작/제어 | 개별 | — |
| S04 파산격 · rush | swing | 조건 성립 시 | sword_swing · ×1 · sword_swing / stroke p3 | 고정 입력 → 시작/제어 | 개별 | — |
| S04 파산격 · rush | flight.start/update/stop | 비해당 | — | 연속 투사체 없음 | 준비·검격·신체 이동 또는 즉시 전개 | — |
| S05 회신참 · sword | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop · highpass ×1.13 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| S05 회신참 · sword | swing | 조건 성립 시 | sword_swing · lowpass 5655Hz ×1.12 0.357s · sword_swing / stroke p3 | 고정 입력 → 시작/제어 | 고유 동작 | — |
| S05 회신참 · sword | hit | 조건 성립 시 | sword_hit · lowpass 5176Hz ×1.075 0.45s · sword_hit / contact p2 | 고정 입력 → 시작/제어 | 개별 | — |
| S05 회신참 · sword | launch | 의도적 무음 | — | 고정 입력→무음 | 실제 검격 위상에서만 swing | — |
| S05 회신참 · sword | flight.start/update/stop | 비해당 | — | 연속 투사체 없음 | 준비·검격·신체 이동 또는 즉시 전개 | — |
| S06 회풍참 · rush | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop · highpass ×1.13 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| S06 회풍참 · rush | launch | 조건 성립 시 | sword_swing · lowpass 6702Hz ×0.92 0.502s · rush / target p3 | 고정 입력 → 시작/제어 | 고유 동작 | — |
| S06 회풍참 · rush | hit | 조건 성립 시 | sword_hit · lowpass 6135Hz ×0.883 0.45s · sword_hit / contact p2 | 고정 입력 → 시작/제어 | 개별 | — |
| S06 회풍참 · rush | flight.start/update/stop | 비해당 | — | 연속 투사체 없음 | 준비·검격·신체 이동 또는 즉시 전개 | — |
| S07 연참 · sword | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop · highpass ×1.13 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| S07 연참 · sword | swing | 조건 성립 시 | sword_swing · lowpass 9529Hz ×1.19 0.207s · sword_swing / stroke p3 | 고정 입력 → 시작/제어 | 고유 동작 | — |
| S07 연참 · sword | hit | 조건 성립 시 | sword_hit · lowpass 8723Hz ×1.142 0.45s · sword_hit / contact p2 | 고정 입력 → 시작/제어 | 개별 | — |
| S07 연참 · sword | launch | 의도적 무음 | — | 고정 입력→무음 | 실제 검격 위상에서만 swing | — |
| S07 연참 · sword | flight.start/update/stop | 비해당 | — | 연속 투사체 없음 | 준비·검격·신체 이동 또는 즉시 전개 | — |
| S08 응수세 · sword | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop · highpass ×1.13 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| S08 응수세 · sword | block | 조건 성립 시 | sword_parry · lowpass 8587Hz ×0.95 0.386s · sword_parry / contact p2 | 고정 입력 → 시작/제어 | 고유 동작 | — |
| S08 응수세 · sword | hit | 조건 성립 시 | sword_hit · lowpass 7860Hz ×0.912 0.45s · sword_hit / contact p2 | 고정 입력 → 시작/제어 | 개별 | — |
| S08 응수세 · sword | launch | 의도적 무음 | — | 고정 입력→무음 | 응수세는 실제 방어 시점에 발음 | — |
| S08 응수세 · sword | flight.start/update/stop | 비해당 | — | 연속 투사체 없음 | 준비·검격·신체 이동 또는 즉시 전개 | — |
| S09 월영참 · blade | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop · highpass ×1.13 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| S09 월영참 · blade | launch | 조건 성립 시 | blade_launch · lowpass 7435Hz ×1 0.502s · blade_launch / target p3 | 고정 입력 → 시작/제어 | 고유 동작 | — |
| S09 월영참 · blade | hit | 조건 성립 시 | blade_launch · highpass 581Hz ×0.92 0.29s · sword_hit / contact p2 | 고정 입력 → 시작/제어 | 개별 | — |
| S09 월영참 · blade | flight.start | 조건 성립 시 | draft · highpass 2745Hz ×0.885 · air.edge / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| S09 월영참 · blade | flight.update | 조건 성립 시 | draft · highpass 2745Hz ×0.885 · air.edge / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| S09 월영참 · blade | flight.stop | 조건 성립 시 | draft · highpass 2745Hz ×0.885 · air.edge / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| S10 견인참 · blade | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop · highpass ×1.13 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| S10 견인참 · blade | launch | 조건 성립 시 | blade_launch · lowpass 3874Hz ×0.76 0.618s · blade_launch / target p3 | 고정 입력 → 시작/제어 | 고유 동작 | — |
| S10 견인참 · blade | hit | 조건 성립 시 | blade_launch · highpass 581Hz ×0.699 0.29s · sword_hit / contact p2 | 고정 입력 → 시작/제어 | 개별 | — |
| S10 견인참 · blade | flight.start | 조건 성립 시 | draft · highpass 2331Hz ×0.842 · air.edge / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| S10 견인참 · blade | flight.update | 조건 성립 시 | draft · highpass 2331Hz ×0.842 · air.edge / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| S10 견인참 · blade | flight.stop | 조건 성립 시 | draft · highpass 2331Hz ×0.842 · air.edge / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| S11 관통참 · blade | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop · highpass ×1.13 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| S11 관통참 · blade | launch | 조건 성립 시 | sword_parry · lowpass 6178Hz ×1.09 0.328s · blade_launch / target p3 | 고정 입력 → 시작/제어 | 고유 동작 | — |
| S11 관통참 · blade | hit | 조건 성립 시 | blade_launch · highpass 581Hz ×1.003 0.29s · sword_hit / contact p2 | 고정 입력 → 시작/제어 | 개별 | — |
| S11 관통참 · blade | flight.start | 조건 성립 시 | draft · highpass 2599Hz ×0.901 · air.edge / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| S11 관통참 · blade | flight.update | 조건 성립 시 | draft · highpass 2599Hz ×0.901 · air.edge / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| S11 관통참 · blade | flight.stop | 조건 성립 시 | draft · highpass 2599Hz ×0.901 · air.edge / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| S11 관통참 · blade | pierce | 조건 성립 시 | arrow_block · ×1.2 0.15s · A02.pierce / cast p2 | 고정 입력 → 시작/제어 | 물성·동작 공유 ×2 | — |
| S12 회륜검기 · blade | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop · highpass ×1.13 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| S12 회륜검기 · blade | launch | 조건 성립 시 | blade_launch · lowpass 5445Hz ×0.92 0.54s · blade_launch / target p3 | 고정 입력 → 시작/제어 | 고유 동작 | — |
| S12 회륜검기 · blade | hit | 조건 성립 시 | blade_launch · highpass 581Hz ×0.846 0.29s · sword_hit / contact p2 | 고정 입력 → 시작/제어 | 개별 | — |
| S12 회륜검기 · blade | flight.start | 조건 성립 시 | draft · highpass 2514Hz ×0.871 · air.edge / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| S12 회륜검기 · blade | flight.update | 조건 성립 시 | draft · highpass 2514Hz ×0.871 · air.edge / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| S12 회륜검기 · blade | flight.stop | 조건 성립 시 | draft · highpass 2514Hz ×0.871 · air.edge / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| S12 회륜검기 · blade | revolve | 조건 성립 시 | sword_swing · ×1.09 0.32s · S12.revolve / cast p2 | 고정 입력 → 시작/제어 | 개별 | — |
| S13 파진연격 · rush | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop · highpass ×1.13 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| S13 파진연격 · rush | launch | 조건 성립 시 | fold · lowpass 4922Hz ×1.1 0.251s · rush / target p3 | 고정 입력 → 시작/제어 | 고유 동작 | — |
| S13 파진연격 · rush | hit | 조건 성립 시 | sword_hit · lowpass 4505Hz ×1.056 0.45s · sword_hit / contact p2 | 고정 입력 → 시작/제어 | 개별 | — |
| S13 파진연격 · rush | follow | 조건 성립 시 | sword_parry · ×1.13 0.24s · S13.follow / cast p2 | 고정 입력 → 시작/제어 | 개별 | — |
| S13 파진연격 · rush | flight.start/update/stop | 비해당 | — | 연속 투사체 없음 | 준비·검격·신체 이동 또는 즉시 전개 | — |
| S14 파열참 · blade | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop · highpass ×1.13 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| S14 파열참 · blade | launch | 조건 성립 시 | blade_launch · lowpass 7016Hz ×0.84 0.405s · blade_launch / target p3 | 고정 입력 → 시작/제어 | 고유 동작 | — |
| S14 파열참 · blade | hit | 조건 성립 시 | blade_launch · highpass 581Hz ×0.773 0.29s · sword_hit / contact p2 | 고정 입력 → 시작/제어 | 개별 · 본체 접촉 병합 | — |
| S14 파열참 · blade | burst | 조건 성립 시 | sword_hit · ×1 · sword_hit / cast p2 | 조건 검사 wall → 시작/제어 | 개별 · 본체 접촉 병합 | — |
| S14 파열참 · blade | flight.start | 조건 성립 시 | draft · highpass 2696Hz ×0.856 · air.edge / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| S14 파열참 · blade | flight.update | 조건 성립 시 | draft · highpass 2696Hz ×0.856 · air.edge / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| S14 파열참 · blade | flight.stop | 조건 성립 시 | draft · highpass 2696Hz ×0.856 · air.edge / loop p1 | 고정 입력 → 시작/제어 | 대표 비행 하나 | — |
| S15 쇄진돌격 · rush | charge / hold / cancel | 입력 시 | qi_charge → qi_charge_loop · highpass ×1.13 | beginCharge → player · 40ms 겹침, 취소 20ms | 시위는 고정. 다른 충전은 기예 계통별 결 | — |
| S15 쇄진돌격 · rush | launch | 조건 성립 시 | scrape · lowpass 2251Hz ×0.79 0.357s · rush / target p3 | 고정 입력 → 시작/제어 | 고유 동작 | — |
| S15 쇄진돌격 · rush | hit | 조건 성립 시 | sword_hit · lowpass 2061Hz ×0.758 0.45s · sword_hit / contact p2 | 고정 입력 → 시작/제어 | 개별 | — |
| S15 쇄진돌격 · rush | flight.start/update/stop | 비해당 | — | 연속 투사체 없음 | 준비·검격·신체 이동 또는 즉시 전개 | — |

## 피격 대상 · 공통 물성, 가드와 접촉

| 대상 | 사건 / phase | 적용 | 현재 원천 · Recipe | 근거 | 진단 / 무음 사유 | 인계 |
| --- | --- | --- | --- | --- | --- | --- |
| human | sharp / heavy / guard | 실제 피해 | enemy_hit · ×1.1 0.234s / enemy_hit · ×0.91 0.403s / sword_parry · lowpass 5700Hz ×0.792 0.336s | hurt → soundTarget → targetCue | 같은 물성은 진영 무관 | — |
| hound | sharp / heavy / guard | 실제 피해 | enemy_hit · lowpass 1680Hz ×0.946 0.202s / enemy_hit · lowpass 1680Hz ×0.783 0.347s / sword_parry · lowpass 5700Hz ×0.792 0.336s | hurt → soundTarget → targetCue | 같은 물성은 진영 무관 | — |
| bone | sharp / heavy / guard | 실제 피해 | shale · ×1.309 0.169s / shale · ×1.083 0.291s / sword_parry · lowpass 5700Hz ×0.792 0.336s | hurt → soundTarget → targetCue | 같은 물성은 진영 무관 | — |
| wood | sharp / heavy / guard | 실제 피해 | timber · ×0.99 0.163s / timber · ×0.819 0.28s / sword_parry · lowpass 5700Hz ×0.792 0.336s | hurt → soundTarget → targetCue | 같은 물성은 진영 무관 | — |
| crow | sharp / heavy / guard | 실제 피해 | fold · ×1.298 0.124s / fold · ×1.074 0.213s / sword_parry · lowpass 5700Hz ×0.792 0.336s | hurt → soundTarget → targetCue | 같은 물성은 진영 무관 | — |
| ghost | sharp / heavy / guard | 실제 피해 | spirit_hit · lowpass 2600Hz ×0.913 0.351s / spirit_hit · lowpass 2600Hz ×0.755 0.605s / sword_parry · lowpass 5700Hz ×0.792 0.336s | hurt → soundTarget → targetCue | 같은 물성은 진영 무관 | — |
| steel | sharp / heavy / guard | 실제 피해 | sword_parry · lowpass 5700Hz ×0.957 0.195s / sword_parry · lowpass 5700Hz ×0.792 0.336s / sword_parry · lowpass 5700Hz ×0.792 0.336s | hurt → soundTarget → targetCue | 같은 물성은 진영 무관 | — |

## 공유 전수 대조 · 같은 원천과 같은 처리의 구별

| 대상 | 사건 / phase | 적용 | 현재 원천 · Recipe | 근거 | 진단 / 무음 사유 | 인계 |
| --- | --- | --- | --- | --- | --- | --- |
| G1 | A01.hit A14.hit A02.hit A06.hit A99.hit A04.hit A03.hit A08.hit A11.hit A09.hit A13.hit A12.hit A15.hit | 공유 대조 | bow_hit · ×1 | 표준 입력 일치 | 공통 물성/행동, 개별 동작 별도 | — |
| G2 | A01.block A14.block A02.block A06.block A99.block A05.block A04.block A07.block A03.block A08.block A11.block A09.block A13.block A12.block A15.block | 공유 대조 | arrow_block · ×1 | 표준 입력 일치 | 공통 물성/행동, 개별 동작 별도 | — |
| G3 | A02.pierce S11.pierce | 공유 대조 | arrow_block · ×1.2 0.15s | 표준 입력 일치 | 공통 물성/행동, 개별 동작 별도 | — |
| G4 | M01.block M02.block M04.block M06.block M13.block | 공유 대조 | shale · ×0.84 0.26s | 표준 입력 일치 | 공통 물성/행동, 개별 동작 별도 | — |
| G5 | M11.reflect M02.reflect | 공유 대조 | timber · ×1.22 0.18s | 표준 입력 일치 | 공통 물성/행동, 개별 동작 별도 | — |
| G6 | M02.hit M02.burst | 공유 대조 | ice_hit · ×1 | 표준 입력 일치 | 승인 시그니처 또는 같은 폭발 본체 | — |
| G7 | M02.fracture M04.fracture M05.fracture M06.fracture M13.fracture | 공유 대조 | pottery · ×0.91 0.43s | 표준 입력 일치 | 공통 물성/행동, 개별 동작 별도 | — |
| G8 | M04.hit M04.burst | 공유 대조 | thunder_hit · ×1 | 표준 입력 일치 | 승인 시그니처 또는 같은 폭발 본체 | — |
| G9 | M05.hit M05.burst | 공유 대조 | cheonroe_thunder · ×1 | 표준 입력 일치 | 승인 시그니처 또는 같은 폭발 본체 | — |
| G10 | M06.hit M06.burst | 공유 대조 | fire_hit · ×1 | 표준 입력 일치 | 승인 시그니처 또는 같은 폭발 본체 | — |
| G11 | M13.hit M13.burst | 공유 대조 | fire_hit · lowpass 3721Hz ×0.88 0.63s | 표준 입력 일치 | 승인 시그니처 또는 같은 폭발 본체 | — |
| G12 | M10.heal O13.heal | 공유 대조 | heal · ×1 | 표준 입력 일치 | 공통 물성/행동, 개별 동작 별도 | — |
| G13 | O01.launch O02.launch O03.launch O04.launch O05.launch O16.launch | 공유 대조 | sodan_release · ×1 | 표준 입력 일치 | 승인 시그니처 또는 같은 폭발 본체 | — |
| G14 | O01.block O03.block O05.block O16.block O06.block O07.block O08.block O09.block O10.block O11.block O12.block O13.block O14.block O15.block | 공유 대조 | spirit_hit · ×1 | 표준 입력 일치 | 공통 물성/행동, 개별 동작 별도 | — |
| G15 | O06.launch O07.launch O08.launch O09.launch O10.launch O11.launch O12.launch O13.launch O14.launch O15.launch | 공유 대조 | sodan_release · ×1 0.42s | 표준 입력 일치 | 승인 시그니처 또는 같은 폭발 본체 | — |
| G16 | O10.depart O11.depart O12.depart O13.depart O14.depart O15.depart | 공유 대조 | spirit_depart · ×1 | 표준 입력 일치 | 공통 물성/행동, 개별 동작 별도 | — |

## 태세 · 패시브 · 장비

| 대상 | 사건 / phase | 적용 | 현재 원천 · Recipe | 근거 | 진단 / 무음 사유 | 인계 |
| --- | --- | --- | --- | --- | --- | --- |
| mage | weight 중기 태세 | 진입 | synth:weightReady | stance.available → install | 해제 시 의도적 정적 | — |
| archer | focus 집중 태세 | 진입 | synth:focusReady | stance.available → install | 해제 시 의도적 정적 | — |
| knight | blood 연혈 태세 | 진입 | synth:bloodReady | stance.available → install | 해제 시 의도적 정적 | — |
| occultist | sight 개안 태세 | 진입 | synth:sightReady | stance.available → install | 해제 시 의도적 정적 | — |
| MP01 법맥 | passive | 수치·지속 | — | 기본 동작에 귀속 | 별도 발음 생략 | — |
| MP02 기해 | passive | 수치·지속 | — | 기본 동작에 귀속 | 별도 발음 생략 | — |
| MP04 기맥전도 | passive | 조건 발동 | sword_parry · ×0.83 0.26s | ward | 고정 입력 전달 및 재생 검사 | — |
| MP03 회기 | passive | 조건 발동 | heal · ×1.23 0.34s | restore | 고정 입력 전달 및 재생 검사 | — |
| MP05 주천 | passive | 조건 발동 | stake_trigger · ×1.16 0.31s | ready | 고정 입력 전달 및 재생 검사 | — |
| AP04 궁세 | passive | 수치·지속 | — | 기본 동작에 귀속 | 별도 발음 생략 | — |
| AP02 급소 간파 | passive | 수치·지속 | — | 기본 동작에 귀속 | 별도 발음 생략 | — |
| AP01 연속 시위 | passive | 조건 발동 | 추가 시위 | 자동 연사 | 고정 입력 전달 및 재생 검사 | — |
| AP03 이탈보 | passive | 조건 발동 | fold · ×0.92 0.22s | step | 고정 입력 전달 및 재생 검사 | — |
| AP05 살흔 | passive | 조건 발동 | bow_hit · ×1.13 0.19s | echo | 고정 입력 전달 및 재생 검사 | — |
| SP01 검세 | passive | 수치·지속 | — | 기본 동작에 귀속 | 별도 발음 생략 | — |
| SP02 단련 | passive | 수치·지속 | — | 기본 동작에 귀속 | 별도 발음 생략 | — |
| SP03 경신 | passive | 수치·지속 | — | 기본 동작에 귀속 | 별도 발음 생략 | — |
| SP04 연세 | passive | 조건 발동 | sword_swing · ×1.16 0.23s | rally | 고정 입력 전달 및 재생 검사 | — |
| SP05 불굴 | passive | 조건 발동 | sword_parry · ×0.83 0.26s | ward | 고정 입력 전달 및 재생 검사 | — |
| OP01 잔부 | passive | 조건 발동 | talisman · ×1.1 0.25s | arrowhit, veil | 고정 입력 전달 및 재생 검사 | — |
| OP02 혼맥 | passive | 수치·지속 | — | 기본 동작에 귀속 | 별도 발음 생략 | — |
| OP03 분혼 | passive | 조건 발동 | curse_attach · ×0.91 0.28s | bind | 고정 입력 전달 및 재생 검사 | — |
| OP04 매듭보전 | passive | 조건 발동 | heal · ×1.23 0.34s | restore | 고정 입력 전달 및 재생 검사 | — |
| OP05 잔혼 | passive | 조건 발동 | stake_trigger · ×1.16 0.31s | ready | 고정 입력 전달 및 재생 검사 | — |
| itm_se_01 낡은 깃매듭 | stat | 수치 보정 | — | 기본 옵션 | 이중 발음 없음 | — |
| itm_se_02 솔바람 화살통 | stat | 수치 보정 | — | 기본 옵션 | 이중 발음 없음 | — |
| itm_se_03 능선 깃장식 | stat | 수치 보정 | — | 기본 옵션 | 이중 발음 없음 | — |
| itm_se_04 바위턱 화살통 | stat | 수치 보정 | — | 기본 옵션 | 이중 발음 없음 | — |
| itm_se_05 고개깃 활장식 | se_drop / A11,PRIMARY_ARROW | 조건 발동 | A11.block | 급락시가 바닥에서 낮게 한 번 튕깁니다. 고지에서 화살 본체를 직격하면 해당 적의 이동 속도를 18% 늦춥니다. 튕김 위력65 | 실제 동작에 귀속 | — |
| itm_se_06 멎은줄 화살통 | se_push / A05 | 조건 발동 | curse_attach · ×0.91 0.28s | 격퇴된 첫 적이 벽에 닿으면 느려집니다. 이동35% 감속1턴 · 보스 제외 | 발동 경로 대조 및 재생 검사 | — |
| itm_se_07 송곳눈 활장식 | se_pierce / A02 | 조건 발동 | shale · ×1.24 0.21s | 마지막 관통 뒤 마무리 충격을 냅니다. 반경120 · 기본 피해45% · 마지막 직격 대상 제외 | 발동 경로 대조 및 재생 검사 | — |
| itm_se_08 잔숨 화살통 | se_recover / A06 | 수치 보정 | — | 기력이 낮을 때 체력은 그대로, 기력을 두 배 회수합니다. 시전 기력40% 이하 · 한 사격 기력25% 상한 | 이중 발음 없음 | — |
| itm_da_01 풀매듭 호리병 | stat | 수치 보정 | — | 기본 옵션 | 이중 발음 없음 | — |
| itm_da_02 숯칠 지팡이매듭 | stat | 수치 보정 | — | 기본 옵션 | 이중 발음 없음 | — |
| itm_da_03 청뢰 지팡이장식 | da_reserve / DEFEND | 수치 보정 | — | 방어 뒤 첫 유료 기예의 기력 소모가 7%p 더 줄어듭니다. 기력 소모 감소 합계 상한 30%. 방어를 반복해도 중첩되지 않습 | 이중 발음 없음 | — |
| itm_da_04 절수 호리병 | da_cover / DEFEND | 조건 발동 | sword_parry · ×0.83 0.26s | 방어할 때 같은 층 가까운 부상 동행 한 명에게 최대 체력의 5% 보호막을 줍니다. 거리 310 이내. 엄폐 너머와 구조 대상 | 발동 경로 대조 및 재생 검사 | — |
| itm_da_05 장정 지팡이매듭 | da_stake / M11 | 조건 발동 | M11.reflect | 반탄파가 분열 대신 두 번 더 반사합니다. 한 발 집중형 · 반사 후 위력90% · 수명 유지 | 실제 동작에 귀속 | — |
| itm_da_06 맑은숨 호리병 | da_heal / M02 | 조건 발동 | shale · ×1.24 0.21s | 빙호가 터진 자리에 서리를 남깁니다. 폭발100% · 파편75% · 반경160/감속35%/1턴 | 발동 경로 대조 및 재생 검사 | — |
| itm_da_07 좁은벼락 호리병 | da_sky / M05 | 조건 발동 | M05.burst | 천뢰호의 중심 적에게 강한 벼락을 내립니다. 중심180% · 나머지60% · 상부 차폐 유지 | 실제 동작에 귀속 | — |
| itm_da_08 원륜 지팡이장식 | da_arc / M03 | 조건 발동 | M03.burst | 벽에 닿은 원호파를 뒤로 넓게 펼칩니다. 위력100% · 각도20% 확대 · 반경 유지 | 실제 동작에 귀속 | — |
| itm_hw_01 삼베 손목감개 | stat | 수치 보정 | — | 기본 옵션 | 이중 발음 없음 | — |
| itm_hw_02 낡은 칼끈 | stat | 수치 보정 | — | 기본 옵션 | 이중 발음 없음 | — |
| itm_hw_03 석결 손목감개 | hw_brace / DEFEND | 조건 발동 | timber · ×0.8 0.22s | 지면에서 방어하면 이번 라운드의 첫 적 본체 투사체 밀침이 40% 줄어듭니다. 한 라운드 1회. 다른 장비의 밀침 경감과 겹치 | 발동 경로 대조 및 재생 검사 | — |
| itm_hw_04 수문 검집끈 | hw_takeoff / JUMP | 수치 보정 | — | 한 라운드의 첫 도약 이동도 소모가 15% 줄어듭니다. 일반 도약에 적용됩니다. | 이중 발음 없음 | — |
| itm_hw_05 가벼운 칼끈 | hw_jump_cost / S01 | 조건 발동 | S04.landing | 도약참 뒤 안전한 뒷자리로 착지합니다. 피해 유지 · 최대180 · 불가 경로는 원래 착지 | 실제 동작에 귀속 | — |
| itm_hw_06 침골 손목감개 | hw_life / S02 | 수치 보정 | — | 사생참의 체력 비용 절반을 기력으로 대신 냅니다. 대체 HP의25% 기력 대납 · 기력 부족 시 원래 HP 비용 | 이중 발음 없음 | — |
| itm_hw_07 검세 손목감개 | hw_guard / S08 | 조건 발동 | S08.block | 반격을 그대로 맞히고 밀어내며 물러섭니다. 적 최대100/자기 최대120 · 턴주기1회 · 안전 지면만 | 실제 동작에 귀속 | — |
| itm_hw_08 먼칼 검집끈 | hw_blade / S09 | 조건 발동 | S09.flight.start | 월영참이 바닥을 따라 더 전진합니다. 최대400 · 원래 수명·사거리 · 벼랑/벽에서 종료 | 실제 동작에 귀속 | — |
| itm_so_01 해진 방울끈 | stat | 수치 보정 | — | 기본 옵션 | 이중 발음 없음 | — |
| itm_so_02 무명 매듭 | stat | 수치 보정 | — | 기본 옵션 | 이중 발음 없음 | — |
| itm_so_03 잔향 방울끈 | so_ground / NORMAL_HERO_CAST | 수치 보정 | — | 도약하지 않고 지면에서 발사하면 주 공격의 형·기 비중 절반을 혼으로 옮깁니다. 총량 유지. 다른 장비의 공격 성질 변환이 우 | 이중 발음 없음 | — |
| itm_so_04 나루길 매듭 | so_land / JUMP | 조건 발동 | sword_parry · ×0.83 0.26s | 일반 도약 뒤 첫 착지 때 최대 체력의 4% 보호막을 얻습니다. 한 라운드 1회. 기존 보호막에 더해지지 않습니다. | 발동 경로 대조 및 재생 검사 | — |
| itm_so_05 머문혼 방울끈 | so_echo / O15 | 조건 발동 | O15.summon | 반향령 하나가 유료 혼행을 한 번 더 따라 쏩니다. 개체당1회/시전당1회 · 남은 수명2턴 이상에서1턴 소모 | 실제 동작에 귀속 | — |
| itm_so_06 여운 매듭 | so_weak / O06 | 조건 발동 | curse_attach · ×0.91 0.28s | 쓰러진 적의 쇠망부가 가까운 적에게 옮겨갑니다. 반경450 · 약화1~2턴 · 재전염/벽 통과 없음 | 발동 경로 대조 및 재생 검사 | — |
| itm_so_07 넓은울림 방울끈 | so_basic / O01 | 조건 발동 | fold · ×1.22 0.19s | 혼령탄 폭발 뒤 작은 파편이 돌아옵니다. 기존 폭발100% + 귀환50% · 최대600 · 폭발 대상 재적중 없음 | 발동 경로 대조 및 재생 검사 | — |
| itm_so_08 결끝 매듭 | so_converge / O10 | 조건 발동 | curse_attach · ×0.91 0.28s | 지박된 적이 움직이면 부착 자리로 한 번 당깁니다. 최대140 · 원래 피해 유지 · 보스/불가 경로 제외 | 발동 경로 대조 및 재생 검사 | — |
| itm_co_01 해진 장명부 | stat | 수치 보정 | — | 기본 옵션 | 이중 발음 없음 | — |
| itm_co_02 숨돌림 옥돌 | stat | 수치 보정 | — | 기본 옵션 | 이중 발음 없음 | — |
| itm_co_03 약향 주머니 | stat | 수치 보정 | — | 기본 옵션 | 이중 발음 없음 | — |
| itm_co_04 마른 솔가지패 | stat | 수치 보정 | — | 기본 옵션 | 이중 발음 없음 | — |
| itm_co_05 먹빛 종이학 | stat | 수치 보정 | — | 기본 옵션 | 이중 발음 없음 | — |
| itm_co_06 석수 호신패 | stat | 수치 보정 | — | 기본 옵션 | 이중 발음 없음 | — |
| itm_co_07 맑은 샘 구슬 | stat | 수치 보정 | — | 기본 옵션 | 이중 발음 없음 | — |
| itm_co_08 붉은 실 호패 | stat | 수치 보정 | — | 기본 옵션 | 이중 발음 없음 | — |
| itm_co_09 청동 뇌문 | stat | 수치 보정 | — | 기본 옵션 | 이중 발음 없음 | — |
| itm_co_10 흙먼지 발고리 | stat | 수치 보정 | — | 기본 옵션 | 이중 발음 없음 | — |
| itm_co_11 고갯돌 매듭 | co_jump / JUMP | 조건 발동 | jump | 낮고 길게 도약합니다. 수평 약30% 증가 · 높이 약10% 감소 · 기본 비용 유지 | 실제 동작에 귀속 | — |
| itm_co_12 고른돌 추 | co_stable / NORMAL_DAMAGING_CAST | 수치 보정 | — | 피해 편차를 절반으로 줄입니다. 평균과 치명타는 그대로 | 이중 발음 없음 | — |
| itm_co_13 요동추 | co_wild / NORMAL_DAMAGING_CAST | 수치 보정 | — | 평균 피해가10% 높아집니다. 행동별 편차±25% · 같은 사격 표본 유지 | 이중 발음 없음 | — |
| itm_co_14 절수옥 | co_costly / PAID_SKILLS | 조건 발동 | stake_trigger · ×1.16 0.31s | 기력이 조금 모자라도 한 번 시전합니다. 전투1회/최대기력20% 부족분 · 다음 기본 회복50% 감소1회 | 발동 경로 대조 및 재생 검사 | — |
| itm_co_15 묵향 부적집 | co_cursed / NORMAL_HERO_PRIMARY | 조건 발동 | heal · ×1.23 0.34s | 동행에게 쏜 본체로 상처를 돌봅니다. 최대HP15% 회복/실회복1/3 자기부담 · 턴주기1회 · 자기HP20% 보존 | 발동 경로 대조 및 재생 검사 | — |
| itm_co_16 무구 백의 | co_friendly / NORMAL_HERO_PRIMARY | 조건 발동 | fold · ×0.92 0.22s | 주공격이 첫 동행 한 명을 피해 없이 통과합니다. 사격당1명 · 적 관통예산 유지 · 폭발 아군 HP피해 추가50% 완화 | 발동 경로 대조 및 재생 검사 | — |
| itm_co_17 온혼 거울 | co_soul / NORMAL_HERO_CAST | 수치 보정 | — | 도약 후 시전하면 형·기의 절반을 혼으로 바꿉니다. 같은 본인 턴의 실제 점프·착지 후 시전 · 그 외 형30%를 기로 전환 | 이중 발음 없음 | — |
| itm_co_18 빈샘옥 | co_low_mp / INCOMING_NORMAL | 조건 발동 | sword_parry · ×0.83 0.26s | 첫 적 본체 피격의 피해와 밀침을 줄입니다. HP피해15%/밀침75% 감소 · 최대기력5% · 턴주기1회 | 발동 경로 대조 및 재생 검사 | — |
| itm_co_19 무딘 동전 | co_noncrit / INCOMING_NORMAL | 조건 발동 | timber · ×0.8 0.22s | 지상에서 첫 적 밀침을 한 번 버팁니다. 턴주기1회 · 다음 이동력10% 감소1회 · 환경 추락 제외 | 발동 경로 대조 및 재생 검사 | — |
| itm_co_20 틈새 호패 | co_armor / NORMAL_HERO_CAST | 수치 보정 | — | 적 방어의 30%를 무시합니다. 보스·목표물 제외 | 이중 발음 없음 | — |

## Full 3D 1막 · 공개 장 파일과 CTE 컴파일 패킷

| 대상 | 사건 / phase | 적용 | 현재 원천 · Recipe | 근거 | 진단 / 무음 사유 | 인계 |
| --- | --- | --- | --- | --- | --- | --- |
| 01 연목 고갯길 | actor 배치 10 | 개체 대조 | — | npc-woodcutter=npc foe-1=stag foe-0=hound foe-0-cluster=hound eco-cart-road-hound=hound foe-2=boar foe-1-cluster=hound watch-1-pine-2-1=hound foe-3=crow foe-3-cluster=crow | 아래 물성·행동 행 참조 | — |
| 01 연목 고갯길 | spawn 배치 8 | 개체 대조 | — | cart-wave/0=hound cart-wave/1=hound cart-wave/2=crow cart-wave/3=crow ridge/foe-lord=stag ridge/1=hound ridge/2=hound ridge/3=crow | 아래 물성·행동 행 참조 | — |
| 01 연목 고갯길 | 배치 근거 | 등록 대조 | — | 장 템플릿 p-archer=archer foe-0=hound foe-1=crow foe-2=stag foe-3=hound npc-woodcutter=ally:scout | 슬롯 npc×1 stag×2 hound×9 boar×1 crow×5 · npc-woodcutter=woodcutter · wave — | — |
| 01 연목 고갯길 | bed / 시간 / 날씨 / 자연 단발 | 지역 | branch, gust, gust, sparse-cricket | pass | 주막과 출정 경계 보존 | — |
| 01 연목 고갯길 | 수계 / 낙수 / 공간 | 유수 | river | flow-brook-166760, flow-crown-spring-37711, flow-fall-pool-78118, flow-ford-water-61984, flow-gorge-run-103324, flow-lower-run-125482 | 34개 구역 → 근거리 1 loop | — |
| 01 연목 고갯길 | 교량 / 불 / 문 | 실체와 상호작용 | timber · fire (장작불 위치에서만) | bridge brook-bridge, log-bridge · prop rest-01-lantern-annex, rest-01-lantern-main-a, rest-01-lantern-main-b, v4-boundary-lantern | 발 접촉·타격. 정지 문·땔감에는 연속음 없음 | — |
| 02 상여 위의 높은 길 | actor 배치 16 | 개체 대조 | — | objective=bier foe-0=hound foe-0-cluster=hound foe-3=hound foe-3-cluster=stag foe-5=hound foe-5-cluster=hound foe-2=boar foe-2-cluster=ghost foe-4=hound foe-4-cluster=hound eco-west-pine-hound=hound eco-bier-terrace-hound=hound eco-middle-shore-hound=hound foe-1=crow foe-1-cluster=crow | 아래 물성·행동 행 참조 | — |
| 02 상여 위의 높은 길 | spawn 배치 6 | 개체 대조 | — | road-pressure/0=hound road-pressure/1=hound road-pressure/2=hound sniper-seen/0=crow sniper-seen/1=bat sniper-seen/2=crow | 아래 물성·행동 행 참조 | — |
| 02 상여 위의 높은 길 | 배치 근거 | 등록 대조 | — | 장 템플릿 p-archer=archer foe-0=hound foe-1=crow foe-2=boar foe-3=hound foe-4=bat foe-5=hound objective=object:bier ally-bokman=ally:porter ally-baeksan=ally:guard npc-damheo=ally:daoist npc-yeonsil=ally:healer | 슬롯 bier×1 hound×13 stag×1 boar×1 ghost×1 crow×4 bat×1 · objective=funeral_bier · wave — | — |
| 02 상여 위의 높은 길 | bed / 시간 / 날씨 / 자연 단발 | 지역 | branch, canopy, gust | pass | 대화 감쇠 · 자연음 간격 ≥ 14초 | — |
| 02 상여 위의 높은 길 | 수계 / 낙수 / 공간 | 유수 | river | flow-north-reach-162, flow-north-reach-162×0, flow-north-reach-28738, flow-south-reach-57886, flow-south-reach-57886×0 | 33개 구역 → 근거리 1 loop | — |
| 02 상여 위의 높은 길 | 교량 / 불 / 문 | 실체와 상호작용 | timber · fire (장작불 위치에서만) | bridge ferry-bridge, willow-bridge · prop landing-stone-lantern, valley-stone-lantern-0, valley-stone-lantern-1 | 발 접촉·타격. 정지 문·땔감에는 연속음 없음 | — |
| 03 서낭나루 | actor 배치 18 | 개체 대조 | — | eco-naru-reeds-hound=hound eco-roof-flank=human eco-warehouse-guard=mourner map3-ferry-crow=crow midboss-stage3=boss npc-hwigyeom=npc site-3-patrol-0-0=mourner site-3-patrol-0-1=human site-3-patrol-0-2=human site-3-patrol-1-0=mourner site-3-patrol-1-1=mourner site-3-patrol-1-2=hound site-3-patrol-2-0=crow site-3-patrol-3-0=hound site-3-patrol-3-1=hound site-3-patrol-3-2=ghost site-3-patrol-3-3=human site-3-patrol-3-4=human | 아래 물성·행동 행 참조 | — |
| 03 서낭나루 | spawn 배치 4 | 개체 대조 | — | dock-beasts/0=hound dock-beasts/1=hound dock-beasts/2=crow dock-beasts/3=bat | 아래 물성·행동 행 참조 | — |
| 03 서낭나루 | 배치 근거 | 등록 대조 | — | 장 템플릿 p-archer=archer p-mage=mage npc-hwigyeom=ally:guard midboss-stage3=warden site-3-patrol-0-0=hound site-3-patrol-0-1=hound site-3-patrol-0-2=boar site-3-patrol-1-0=hound site-3-patrol-1-1=crow site-3-patrol-1-2=bat site-3-patrol-2-0=human site-3-patrol-3-0=human site-3-patrol-3-1=human site-3-patrol-3-2=hound site-3-patrol-3-3=boar site-3-patrol-3-4=crow | 슬롯 hound×6 human×5 mourner×4 crow×3 boss×1 npc×1 ghost×1 bat×1 · midboss-stage3=ferry_warden, npc-hwigyeom=hwigyeom · wave dock-beasts×4 | — |
| 03 서낭나루 | bed / 시간 / 날씨 / 자연 단발 | 지역 | canopy, gust, songbird | ferry afternoon | 대화 감쇠 · 자연음 간격 ≥ 21초 | — |
| 03 서낭나루 | 수계 / 낙수 / 공간 | 유수 | river | flow-naru-river-93005, flow-naru-river-93005×0, flow-naru-river-94855, flow-naru-river-94855×0 | 47개 구역 → 근거리 1 loop | — |
| 03 서낭나루 | 교량 / 불 / 문 | 실체와 상호작용 | timber · fire (장작불 위치에서만) | bridge — · prop landing-torch, light-hut-west, light-shed-east, light-valley-hut-0, light-valley-hut-1, valley-stone-lantern-0 | 발 접촉·타격. 정지 문·땔감에는 연속음 없음 | — |
| 04 문 밖에 남은 사람들 | actor 배치 21 | 개체 대조 | — | eco-gate-east-lookout=human eco-gate-south-approach=hound eco-west-flank-guard=mourner eco-west-gate-foreguard=hound foe-0=mourner foe-0-cluster=mourner foe-1=shade foe-1-cluster=boar foe-2=boar foe-2-cluster=hound foe-3=hound foe-3-cluster=mourner foe-4=mourner foe-4-cluster=hound foe-5=human foe-5-cluster=human foe-6=crow foe-6-cluster=crow npc-chunrye=npc npc-hwigyeom=ally objective=target | 아래 물성·행동 행 참조 | — |
| 04 문 밖에 남은 사람들 | spawn 배치 12 | 개체 대조 | — | siege-0/0=hound siege-0/1=hound siege-0/2=boar siege-0/3=boar siege-1/0=crow siege-1/1=crow siege-1/2=crow siege-1/3=bat siege-mid/0=mourner siege-mid/1=mourner siege-mid/2=hound siege-mid/3=hound | 아래 물성·행동 행 참조 | — |
| 04 문 밖에 남은 사람들 | 배치 근거 | 등록 대조 | — | 장 템플릿 p-archer=archer p-mage=mage foe-0=hound foe-1=hound foe-2=human foe-3=boar foe-4=hound foe-5=crow foe-6=hound objective=object:gate npc-hwigyeom=ally:guard npc-chunrye=ally:healer | 슬롯 human×3 hound×9 mourner×7 shade×1 boar×4 crow×5 npc×1 ally×1 target×1 bat×1 · npc-chunrye=village_healer, npc-hwigyeom=hwigyeom, objective=refuge_gate · wave siege-0×4, siege-1×4, siege-mid×4 | — |
| 04 문 밖에 남은 사람들 | bed / 시간 / 날씨 / 자연 단발 | 지역 | branch, canopy, far-animal | palisade afternoon | 대화 감쇠 · 자연음 간격 ≥ 19초 | — |
| 04 문 밖에 남은 사람들 | 수계 / 낙수 / 공간 | 유수 없음 | — | — | 고인 물·경계는 무음 | — |
| 04 문 밖에 남은 사람들 | 교량 / 불 / 문 | 실체와 상호작용 | timber · fire (장작불 위치에서만) | bridge — · prop stage-4-prop-0, valley-stone-lantern-0, valley-stone-lantern-1 | 발 접촉·타격. 정지 문·땔감에는 연속음 없음 | — |
| 05 폭포 틈의 한 발 | actor 배치 20 | 개체 대조 | — | eco-pine-shoulder-watch=human eco-ravine-approach-hound=hound eco-upper-ledge-watch=human eco-waterfall-skirt=mourner s5-cave-ghost=mourner s5-cave-hound=mourner s5-cave-shade=shade s5-entry-boar=boar s5-entry-ghost=shade s5-entry-hound=hound s5-pine-archer=mourner s5-upper-archer=human s5-upper-crow=crow watch-5-cave-mouth-4-1=crow watch-5-low-entry-1-1=hound watch-5-low-entry-1-2=hound watch-5-pine-shot-3-1=mourner watch-5-pine-shot-5-1=human watch-5-upper-crossfire-2-1=human watch-5-upper-crossfire-2-2=crow | 아래 물성·행동 행 참조 | — |
| 05 폭포 틈의 한 발 | spawn 배치 8 | 개체 대조 | — | lower-beasts/0=hound lower-beasts/1=hound lower-beasts/2=ghost lower-beasts/3=hound pine-flight/0=crow pine-flight/1=crow pine-flight/2=crow pine-flight/3=bat | 아래 물성·행동 행 참조 | — |
| 05 폭포 틈의 한 발 | 배치 근거 | 등록 대조 | — | 장 템플릿 p-archer=archer p-mage=mage s5-entry-hound=hound s5-entry-boar=boar s5-entry-ghost=ghost s5-upper-archer=human s5-upper-crow=crow s5-pine-archer=human s5-cave-hound=hound s5-cave-ghost=ghost s5-cave-shade=shade | 슬롯 human×5 hound×7 mourner×5 shade×2 boar×1 crow×6 ghost×1 bat×1 · — · wave lower-beasts×4, pine-flight×4 | — |
| 05 폭포 틈의 한 발 | bed / 시간 / 날씨 / 자연 단발 | 지역 | canopy, gust | fall afternoon | 대화 감쇠 · 자연음 간격 ≥ 27초 | — |
| 05 폭포 틈의 한 발 | 수계 / 낙수 / 공간 | 유수 | cascade | flow-deep-receiver-109174, flow-deep-receiver-110954, flow-deep-receiver-117583, flow-deep-receiver-117583×45, flow-hanging-pool-62476, flow-hanging-pool-62476×8, flow-pot-pool-36058, flow-pot-pool-36070, flow-pot-pool-46078, flow-pot-pool-46078×7, flow-sky-tarn-17830, flow-sky-tarn-27856, flow-sky-tarn-27856×8, flow-upper-pool-63385, flow-upper-pool-65200, flow-upper-pool-84427, flow-upper-pool-84427×10, waterfall-window×0 | flow-sky-tarn-27856 / flow-pot-pool-46078 / flow-hanging-pool-62476 / flow-upper-pool-84427 → 낙수 1 loop · 동굴 83ms | — |
| 05 폭포 틈의 한 발 | 교량 / 불 / 문 | 실체와 상호작용 | timber · fire (장작불 위치에서만) | bridge — · prop valley-stone-lantern-0 | 발 접촉·타격. 정지 문·땔감에는 연속음 없음 | — |
| 06 끊어진 나무다리 | actor 배치 29 | 개체 대조 | — | ally-ropeguard=ally eco-east-approach-guard=mourner eco-east-wall-watch=human eco-lower-bypass-hound=hound eco-west-pillar-crow=crow eco-west-ravine-hound=hound foe-0=hound foe-0-cluster=hound foe-1=boar foe-1-cluster=boar foe-2=mourner foe-2-cluster=mourner foe-3=hound foe-3-cluster=hound foe-4=stag foe-4-cluster=hound foe-5=hound foe-5-cluster=lantern foe-6=mourner foe-6-cluster=mourner foe-7=lantern foe-7-cluster=crow foe-8=crow foe-8-cluster=crow foe-9=bat foe-9-cluster=bat marker-7=site midboss-stage6=boss objective=target | 아래 물성·행동 행 참조 | — |
| 06 끊어진 나무다리 | spawn 배치 9 | 개체 대조 | — | bridge-boars/0=boar bridge-boars/1=boar bridge-boars/2=hound bridge-crows/0=crow bridge-crows/1=crow bridge-crows/2=bat pursuit/0=hound pursuit/1=hound pursuit/2=mourner | 아래 물성·행동 행 참조 | — |
| 06 끊어진 나무다리 | 배치 근거 | 등록 대조 | — | 장 템플릿 p-archer=archer p-mage=mage p-knight=knight foe-0=crow foe-1=hound foe-2=boar foe-3=crow foe-4=bat foe-5=hound foe-6=stag foe-7=bat foe-8=crow foe-9=boar objective=object:civilian ally-ropeguard=ally:guard midboss-stage6=warden | 슬롯 ally×1 mourner×6 human×1 hound×11 crow×6 boar×4 stag×1 lantern×2 bat×3 site×1 boss×1 target×1 · ally-ropeguard=hwigyeom, marker-7, midboss-stage6=pier_warden, objective=field_stretcher · wave bridge-boars×3, bridge-crows×3, pursuit×3 | — |
| 06 끊어진 나무다리 | bed / 시간 / 날씨 / 자연 단발 | 지역 | branch, canopy, gust | ravine afternoon | 대화 감쇠 · 자연음 간격 ≥ 11초 | — |
| 06 끊어진 나무다리 | 수계 / 낙수 / 공간 | 유수 | river | flow-north-gorge-37270, flow-north-gorge-456, flow-north-gorge-456×0, flow-south-gorge-87190, flow-south-gorge-87190×0 | 35개 구역 → 근거리 1 loop | — |
| 06 끊어진 나무다리 | 교량 / 불 / 문 | 실체와 상호작용 | timber · fire (장작불 위치에서만) | bridge lower-stone-bridge · prop foe-5-cluster, foe-7 | 발 접촉·타격. 정지 문·땔감에는 연속음 없음 | — |
| 07 돌당골 | actor 배치 30 | 개체 대조 | — | eco-east-yard-watch=human eco-lower-yard-watch=human eco-shrine-verge=ghost eco-stone-lane-watch=human eco-upper-house-lintel=mourner resident-1=npc resident-2=npc resident-3=npc site-7-patrol-0-0=shade site-7-patrol-0-1=hound site-7-patrol-0-2=human site-7-patrol-0-3=hound site-7-patrol-0-4=human site-7-patrol-1-0=ghost site-7-patrol-1-1=human site-7-patrol-1-2=shade site-7-patrol-1-3=human site-7-patrol-1-4=mourner site-7-patrol-1-5=bat site-7-patrol-2-0=ghost site-7-patrol-2-1=human site-7-patrol-2-2=mourner site-7-patrol-2-3=shade site-7-patrol-2-4=crow site-7-patrol-3-0=crow site-7-patrol-3-1=hound site-7-patrol-3-2=hound site-7-patrol-3-3=lantern v04-path-sentinel=mourner v04-yard-sentinel=shade | 아래 물성·행동 행 참조 | — |
| 07 돌당골 | spawn 배치 8 | 개체 대조 | — | upper-crows/0=hound upper-crows/1=mourner upper-crows/2=crow upper-crows/3=crow yard-hounds/0=hound yard-hounds/1=hound yard-hounds/2=mourner yard-hounds/3=bat | 아래 물성·행동 행 참조 | — |
| 07 돌당골 | 배치 근거 | 등록 대조 | — | 장 템플릿 p-archer=archer p-mage=mage p-knight=knight resident-1=ally:healer resident-2=ally:healer resident-3=ally:healer site-7-patrol-0-0=hound site-7-patrol-0-1=hound site-7-patrol-0-2=human site-7-patrol-0-3=bat site-7-patrol-0-4=crow site-7-patrol-1-0=hound site-7-patrol-1-1=hound site-7-patrol-1-2=stag site-7-patrol-1-3=human site-7-patrol-1-4=shade site-7-patrol-1-5=bat site-7-patrol-2-0=hound site-7-patrol-2-1=human site-7-patrol-2-2=shade site-7-patrol-2-3=bat site-7-patrol-2-4=crow site-7-patrol-3-0=hound site-7-patrol-3-1=human site-7-patrol-3-2=stag site-7-patrol-3-3=crow | 슬롯 human×8 ghost×3 mourner×6 npc×3 shade×4 hound×7 bat×2 crow×4 lantern×1 · resident-1=woodcutter, resident-2=village_woman, resident-3=woodcutter · wave upper-crows×4, yard-hounds×4 | — |
| 07 돌당골 | bed / 시간 / 날씨 / 자연 단발 | 지역 | branch, canopy, songbird | village afternoon | 대화 감쇠 · 자연음 간격 ≥ 18초 | — |
| 07 돌당골 | 수계 / 낙수 / 공간 | 유수 | river | flow-lower-stream-78778, flow-lower-stream-78778×0, flow-upper-stream-348, flow-upper-stream-348×0, flow-upper-stream-37294 | 31개 구역 → 근거리 1 loop | — |
| 07 돌당골 | 교량 / 불 / 문 | 실체와 상호작용 | timber · fire (장작불 위치에서만) | bridge middle-bridge, north-bridge, south-bridge · prop doldang-ferry-torch, doldang-north-stone, doldang-well-torch, light-stage-7-prop-0, light-stage-7-prop-3, light-stage-7-prop-4, light-valley-hut-2, site-7-patrol-3-3 | 발 접촉·타격. 정지 문·땔감에는 연속음 없음 | — |
| 08 돌아오는 빈 상여 | actor 배치 43 | 개체 대조 | — | bier-knot-0=target bier-knot-1=target boss=boss eco-bier-descent-watch=mourner eco-court-recess=hound eco-east-store-entry=hound eco-north-ridge-watch=crow s8-0=hound s8-1=boar s8-10=hound s8-11=boar s8-12=human s8-13=bat s8-14=lantern s8-15=warden s8-16=ghost s8-17=lantern s8-18=warden s8-19=ghost s8-2=ghost s8-20=crow s8-21=human s8-22=warden s8-23=crow s8-24=hound s8-25=boar s8-26=mourner s8-27=ghost s8-28=lantern s8-29=crow s8-3=crow s8-30=warden s8-31=mourner s8-32=ghost s8-33=bat s8-34=crow s8-35=lantern s8-4=mourner s8-5=boar s8-6=hound s8-7=warden s8-8=ghost s8-9=lantern | 아래 물성·행동 행 참조 | — |
| 08 돌아오는 빈 상여 | spawn 배치 22 | 개체 대조 | — | east-0=site east-1=site east-hatch-0=site east-hatch-1=site stage8-first-seal/0=hound stage8-first-seal/1=hound stage8-first-seal/2=mourner stage8-first-seal/3=mourner stage8-low-health/0=hound stage8-low-health/1=hound stage8-low-health/2=mourner stage8-low-health/3=mourner stage8-settled-crows/0=crow stage8-settled-crows/1=crow stage8-settled-crows/2=crow stage8-settled-crows/3=bat upper-branch-0=site upper-branch-1=site west-0=site west-1=site west-shoulder-0=site west-shoulder-1=site | 아래 물성·행동 행 참조 | — |
| 08 돌아오는 빈 상여 | 배치 근거 | 등록 대조 | — | 장 템플릿 p-archer=archer p-mage=mage p-knight=knight s8-0=hound s8-1=boar s8-2=hound s8-3=crow s8-4=hound s8-5=boar s8-6=hound s8-7=warden s8-8=ghost s8-9=lantern s8-10=hound s8-11=boar s8-12=hound s8-13=crow s8-14=lantern s8-15=warden s8-16=hound s8-17=lantern s8-18=warden s8-19=ghost s8-20=crow s8-21=hound s8-22=warden s8-23=crow s8-24=hound s8-25=boar s8-26=hound s8-27=ghost s8-28=lantern s8-29=crow s8-30=warden s8-31=hound s8-32=ghost s8-33=crow s8-34=crow s8-35=lantern boss=boss:bier | 슬롯 target×2 boss×1 mourner×8 hound×10 crow×9 boar×4 human×2 bat×3 lantern×5 warden×5 ghost×6 site×10 · bier-knot-0=binding_post, bier-knot-1=binding_post, boss=empty_bier, east-0, east-1, east-hatch-0, east-hatch-1, upper-branch-0, upper-branch-1, west-0, west-1, west-shoulder-0, west-shoulder-1 · wave east-0×1, east-1×1, east-hatch-0×1, east-hatch-1×1, stage8-first-seal×4, stage8-low-health×4, stage8-settled-crows×4, upper-branch-0×1, upper-branch-1×1, west-0×1, west-1×1, west-shoulder-0×1, west-shoulder-1×1 | — |
| 08 돌아오는 빈 상여 | bed / 시간 / 날씨 / 자연 단발 | 지역 | canopy, evening, sparse-cricket | store sunset | 대화 감쇠 · 자연음 간격 ≥ 32초 | — |
| 08 돌아오는 빈 상여 | 수계 / 낙수 / 공간 | 유수 없음 | — | — | 고인 물·경계는 무음 | — |
| 08 돌아오는 빈 상여 | 교량 / 불 / 문 | 실체와 상호작용 | timber · fire (장작불 위치에서만) | bridge — · prop s8-14, s8-17, s8-28, s8-35, s8-9, valley-stone-lantern-0, valley-stone-lantern-1, valley-stone-lantern-2, valley-stone-lantern-3 | 발 접촉·타격. 정지 문·땔감에는 연속음 없음 | — |
| 09 바람 없는 마당 | actor 배치 33 | 개체 대조 | — | eco-hollow-veil=ghost eco-receiver-east-watch=mourner eco-ridge-roost=crow eco-well-verge-hound=hound eco-west-ritual-approach=hound eco-withdrawal-flank=hound foe-0=human foe-0-cluster=human foe-1=mourner foe-1-cluster=mourner foe-10=crow foe-10-cluster=hound foe-11=hound foe-11-cluster=human foe-2=hound foe-2-cluster=hound foe-3=hound foe-3-cluster=mourner foe-4=mourner foe-4-cluster=lantern foe-5=lantern foe-5-cluster=hound foe-6=hound foe-6-cluster=lantern foe-7=lantern foe-7-cluster=crow foe-8=crow foe-8-cluster=mourner foe-9=mourner foe-9-cluster=crow npc-sodan=npc receiver-east=site receiver-west=site | 아래 물성·행동 행 참조 | — |
| 09 바람 없는 마당 | spawn 배치 8 | 개체 대조 | — | evac-beasts/0=hound evac-beasts/1=hound evac-beasts/2=boar evac-beasts/3=mourner evac-crows/0=crow evac-crows/1=crow evac-crows/2=crow evac-crows/3=bat | 아래 물성·행동 행 참조 | — |
| 09 바람 없는 마당 | 배치 근거 | 등록 대조 | — | 장 템플릿 p-archer=archer p-mage=mage p-knight=knight foe-0=human foe-1=hound foe-2=crow foe-3=hound foe-4=hound foe-5=bat foe-6=crow foe-7=boar foe-8=human foe-9=hound foe-10=hound foe-11=ghost npc-sodan=ally:medium | 슬롯 ghost×1 mourner×8 crow×8 hound×12 human×3 lantern×4 npc×1 site×2 boar×1 bat×1 · npc-sodan=sodan, receiver-east, receiver-west · wave evac-beasts×4, evac-crows×4 | — |
| 09 바람 없는 마당 | bed / 시간 / 날씨 / 자연 단발 | 지역 | branch, canopy, evening | still afternoon | 대화 감쇠 · 자연음 간격 ≥ 17초 | — |
| 09 바람 없는 마당 | 수계 / 낙수 / 공간 | 유수 없음 | — | — | 고인 물·경계는 무음 | — |
| 09 바람 없는 마당 | 교량 / 불 / 문 | 실체와 상호작용 | timber · fire (장작불 위치에서만) | bridge — · prop foe-4-cluster, foe-5, foe-6-cluster, foe-7, grove-vow-15, grove-vow-19, grove-vow-2, grove-vow-25, grove-vow-29, grove-vow-44, rest-09-prop-02, stage-10-prop-11, stage-10-prop-9, valley-stone-lantern-0, valley-stone-lantern-1 | 발 접촉·타격. 정지 문·땔감에는 연속음 없음 | — |
| 10 소단 — 놓지 못한 밤 | actor 배치 22 | 개체 대조 | — | boss=boss eco-altar-flank=lantern eco-outer-east-threshold=human eco-west-hall-approach=mourner eco-withdrawal-rear-hound=hound foe-0=mourner foe-0-cluster=mourner foe-1=ghost foe-1-cluster=ghost foe-2=human foe-2-cluster=lantern foe-3=lantern foe-3-cluster=crow foe-4=mourner foe-4-cluster=mourner foe-5=human foe-5-cluster=human foe-6=hound foe-6-cluster=hound foe-7=lantern foe-7-cluster=ghost sodan-binding=target | 아래 물성·행동 행 참조 | — |
| 10 소단 — 놓지 못한 밤 | spawn 배치 24 | 개체 대조 | — | finale-east/0=crow finale-east/1=crow finale-east/2=crow finale-east/3=crow finale-east/4=bat finale-east/5=bat finale-high/0=crow finale-high/1=crow finale-high/2=crow finale-high/3=crow finale-lower/0=hound finale-lower/1=hound finale-lower/2=hound finale-lower/3=boar finale-lower/4=boar finale-lower/5=boar finale-tail/0=hound finale-tail/1=hound finale-tail/2=boar finale-west/0=hound finale-west/1=hound finale-west/2=hound finale-west/3=hound sodan-hounds=site | 아래 물성·행동 행 참조 | — |
| 10 소단 — 놓지 못한 밤 | 배치 근거 | 등록 대조 | — | 장 템플릿 p-archer=archer p-mage=mage p-knight=knight foe-0=hound foe-1=ghost foe-2=hound foe-3=boar foe-4=hound foe-5=hound foe-6=hound foe-7=hound boss=boss:sodan | 슬롯 boss×1 lantern×4 human×4 mourner×5 hound×12 ghost×3 crow×9 target×1 bat×2 boar×4 site×1 · boss=sodan, sodan-binding=binding_wood, sodan-hounds · wave finale-east×6, finale-high×4, finale-lower×6, finale-tail×3, finale-west×4, sodan-hounds×1 | — |
| 10 소단 — 놓지 못한 밤 | bed / 시간 / 날씨 / 자연 단발 | 지역 | branch, canopy, evening | ritual sunset | 대화 감쇠 · 자연음 간격 ≥ 17초 | — |
| 10 소단 — 놓지 못한 밤 | 수계 / 낙수 / 공간 | 유수 없음 | — | — | 고인 물·경계는 무음 | — |
| 10 소단 — 놓지 못한 밤 | 교량 / 불 / 문 | 실체와 상호작용 | timber · fire (장작불 위치에서만) | bridge — · prop foe-2-cluster, foe-3, foe-7, grove-vow-15, grove-vow-19, grove-vow-2, grove-vow-25, grove-vow-29, grove-vow-44, rest-09-prop-02, stage-10-prop-11, stage-10-prop-9, valley-stone-lantern-0, valley-stone-lantern-1 | 발 접촉·타격. 정지 문·땔감에는 연속음 없음 | — |

## 개체 · 기본 체급과 실제 행동 · 해금·소환 및 호환 정의 포함

| 대상 | 사건 / phase | 적용 | 현재 원천 · Recipe | 근거 | 진단 / 무음 사유 | 인계 |
| --- | --- | --- | --- | --- | --- | --- |
| 동맹 ally:scout / woodcutter | move / foot / cloth | 이동 시 | step-1, step-2, step-3, step-4, step-5 | woodcutter 75kg · 1 | HPX 보행·발 표식과 거리 감쇠 | — |
| 동맹 ally:scout / woodcutter | prepare / attack | 행동 시 | human · fold → sword_swing | woodcutter 75kg · 1 | 준비가 있는 행동만 예고 | — |
| 동맹 ally:scout / woodcutter | receive / guard / reaction | 실제 손실 | flesh · enemy_hit / gasp | woodcutter 75kg · 1 | 가드 시 금속 · 생물 손실 8.5% 이상만 반응 | — |
| 동맹 ally:scout / woodcutter | death / depart | 종료 조건 | gasp | woodcutter 75kg · 1 | 사망 진입 한 번. 사체 재접촉 제외 | — |
| npc npc-woodcutter / woodcutter | move / foot / cloth | 이동 시 | step-1, step-2, step-3, step-4, step-5 | woodcutter 75kg · 1 | HPX 보행·발 표식과 거리 감쇠 | — |
| npc npc-woodcutter / woodcutter | prepare / attack | 행동 시 | human · fold → sword_swing | woodcutter 75kg · 1 | 준비가 있는 행동만 예고 | — |
| npc npc-woodcutter / woodcutter | receive / guard / reaction | 실제 손실 | flesh · enemy_hit / gasp | woodcutter 75kg · 1 | 가드 시 금속 · 생물 손실 8.5% 이상만 반응 | — |
| npc npc-woodcutter / woodcutter | death / depart | 종료 조건 | gasp | woodcutter 75kg · 1 | 사망 진입 한 번. 사체 재접촉 제외 | — |
| 적 stag / stag | move / foot / cloth | 이동 시 | timber | stag 135kg · 1, 2, 6 | HPX 보행·발 표식과 거리 감쇠 | — |
| 적 stag / stag | prepare / attack | 행동 시 | stag · scrape → timber | stag 135kg · 1, 2, 6 | 준비가 있는 행동만 예고 | — |
| 적 stag / stag | receive / guard / reaction | 실제 손실 | hide · enemy_hit / gasp | stag 135kg · 1, 2, 6 | 가드 시 금속 · 생물 손실 8.5% 이상만 반응 | — |
| 적 stag / stag | death / depart | 종료 조건 | grunt | stag 135kg · 1, 2, 6 | 사망 진입 한 번. 사체 재접촉 제외 | — |
| 적 hound / hound | move / foot / cloth | 이동 시 | scrape | hound 50kg · 1, 10, 2, 3, 4, 5, 6, 7, 8, 9 | HPX 보행·발 표식과 거리 감쇠 | — |
| 적 hound / hound | prepare / attack | 행동 시 | hound · snarl → enemy_wing | hound 50kg · 1, 10, 2, 3, 4, 5, 6, 7, 8, 9 | 준비가 있는 행동만 예고 | — |
| 적 hound / hound | receive / guard / reaction | 실제 손실 | hide · enemy_hit / snarl | hound 50kg · 1, 10, 2, 3, 4, 5, 6, 7, 8, 9 | 가드 시 금속 · 생물 손실 8.5% 이상만 반응 | — |
| 적 hound / hound | death / depart | 종료 조건 | snarl | hound 50kg · 1, 10, 2, 3, 4, 5, 6, 7, 8, 9 | 사망 진입 한 번. 사체 재접촉 제외 | — |
| 적 boar / boar | move / foot / cloth | 이동 시 | timber | boar 155kg · 1, 10, 2, 4, 5, 6, 8, 9 | HPX 보행·발 표식과 거리 감쇠 | — |
| 적 boar / boar | prepare / attack | 행동 시 | boar · grunt → scrape | boar 155kg · 1, 10, 2, 4, 5, 6, 8, 9 | 준비가 있는 행동만 예고 | — |
| 적 boar / boar | receive / guard / reaction | 실제 손실 | hide · enemy_hit / grunt | boar 155kg · 1, 10, 2, 4, 5, 6, 8, 9 | 가드 시 금속 · 생물 손실 8.5% 이상만 반응 | — |
| 적 boar / boar | death / depart | 종료 조건 | grunt | boar 155kg · 1, 10, 2, 4, 5, 6, 8, 9 | 사망 진입 한 번. 사체 재접촉 제외 | — |
| 적 crow / crow | flight / wing | 이동 시 | enemy_wing | crow 39kg · 1, 10, 2, 3, 4, 5, 6, 7, 8, 9 | 속도와 간격 제한 | — |
| 적 crow / crow | prepare / attack | 행동 시 | crow · croak → enemy_wing | crow 39kg · 1, 10, 2, 3, 4, 5, 6, 7, 8, 9 | 준비가 있는 행동만 예고 | — |
| 적 crow / crow | receive / guard / reaction | 실제 손실 | wing · fold / fold | crow 39kg · 1, 10, 2, 3, 4, 5, 6, 7, 8, 9 | 가드 시 금속 · 생물 손실 8.5% 이상만 반응 | — |
| 적 crow / crow | death / depart | 종료 조건 | croak | crow 39kg · 1, 10, 2, 3, 4, 5, 6, 7, 8, 9 | 사망 진입 한 번. 사체 재접촉 제외 | — |
| 호송 object:bier / funeral_bier | move / foot / cloth | 이동 시 | step-1, step-2, step-3, step-4, step-5 | funeral_bier 120kg · 2 | HPX 보행·발 표식과 거리 감쇠 | — |
| 호송 object:bier / funeral_bier | prepare / attack | 공격 없음 | — | funeral_bier 120kg · 2 | 배치·호송 | — |
| 호송 object:bier / funeral_bier | receive / guard / reaction | 실제 손실 | wood · timber / shale | funeral_bier 120kg · 2 | 가드 시 금속 · 생물 손실 8.5% 이상만 반응 | — |
| 호송 object:bier / funeral_bier | death / depart | 종료 조건 | enemy_clatter | funeral_bier 120kg · 2 | 사망 진입 한 번. 사체 재접촉 제외 | — |
| 동맹 ally:porter / woodcutter | move / foot / cloth | 이동 시 | step-1, step-2, step-3, step-4, step-5 | woodcutter 75kg · 2 | HPX 보행·발 표식과 거리 감쇠 | — |
| 동맹 ally:porter / woodcutter | prepare / attack | 행동 시 | human · fold → sword_swing | woodcutter 75kg · 2 | 준비가 있는 행동만 예고 | — |
| 동맹 ally:porter / woodcutter | receive / guard / reaction | 실제 손실 | flesh · enemy_hit / gasp | woodcutter 75kg · 2 | 가드 시 금속 · 생물 손실 8.5% 이상만 반응 | — |
| 동맹 ally:porter / woodcutter | death / depart | 종료 조건 | gasp | woodcutter 75kg · 2 | 사망 진입 한 번. 사체 재접촉 제외 | — |
| 동맹 ally:guard / baeksan | move / foot / cloth | 이동 시 | step-1, step-2, step-3, step-4, step-5 | porter 85kg · 2 | HPX 보행·발 표식과 거리 감쇠 | — |
| 동맹 ally:guard / baeksan | prepare / attack | 행동 시 | steel · enemy_clatter → sword_swing | porter 85kg · 2 | 준비가 있는 행동만 예고 | — |
| 동맹 ally:guard / baeksan | receive / guard / reaction | 실제 손실 | steel · sword_parry / fold | porter 85kg · 2 | 가드 시 금속 · 생물 손실 8.5% 이상만 반응 | — |
| 동맹 ally:guard / baeksan | death / depart | 종료 조건 | enemy_clatter | porter 85kg · 2 | 사망 진입 한 번. 사체 재접촉 제외 | — |
| 동맹 ally:daoist / damheo | move / foot / cloth | 이동 시 | step-1, step-2, step-3, step-4, step-5 | damheo 75kg · 2 | HPX 보행·발 표식과 거리 감쇠 | — |
| 동맹 ally:daoist / damheo | prepare / attack | 행동 시 | shade · gasp → spirit_hit | damheo 75kg · 2 | 준비가 있는 행동만 예고 | — |
| 동맹 ally:daoist / damheo | receive / guard / reaction | 실제 손실 | flesh · enemy_hit / spirit_depart | damheo 75kg · 2 | 가드 시 금속 · 생물 손실 8.5% 이상만 반응 | — |
| 동맹 ally:daoist / damheo | death / depart | 종료 조건 | spirit_depart | damheo 75kg · 2 | 사망 진입 한 번. 사체 재접촉 제외 | — |
| 동맹 ally:healer / yeonsil | move / foot / cloth | 이동 시 | step-1, step-2, step-3, step-4, step-5 | medium 60kg · 2 | HPX 보행·발 표식과 거리 감쇠 | — |
| 동맹 ally:healer / yeonsil | prepare / attack | 행동 시 | human · fold → sword_swing | medium 60kg · 2 | 준비가 있는 행동만 예고 | — |
| 동맹 ally:healer / yeonsil | receive / guard / reaction | 실제 손실 | flesh · enemy_hit / gasp | medium 60kg · 2 | 가드 시 금속 · 생물 손실 8.5% 이상만 반응 | — |
| 동맹 ally:healer / yeonsil | death / depart | 종료 조건 | gasp | medium 60kg · 2 | 사망 진입 한 번. 사체 재접촉 제외 | — |
| bier objective / funeral_bier | move / foot / cloth | 이동 시 | step-1, step-2, step-3, step-4, step-5 | funeral_bier 120kg · 2 | HPX 보행·발 표식과 거리 감쇠 | — |
| bier objective / funeral_bier | prepare / attack | 공격 없음 | — | funeral_bier 120kg · 2 | 배치·호송 | — |
| bier objective / funeral_bier | receive / guard / reaction | 실제 손실 | wood · timber / shale | funeral_bier 120kg · 2 | 가드 시 금속 · 생물 손실 8.5% 이상만 반응 | — |
| bier objective / funeral_bier | death / depart | 종료 조건 | enemy_clatter | funeral_bier 120kg · 2 | 사망 진입 한 번. 사체 재접촉 제외 | — |
| 적 ghost / ghost | move / foot / cloth | 이동 시 | step-1, step-2, step-3, step-4, step-5 | ghost 48kg · 10, 2, 3, 5, 7, 8, 9 | HPX 보행·발 표식과 거리 감쇠 | — |
| 적 ghost / ghost | prepare / attack | 행동 시 | shade · gasp → spirit_hit | ghost 48kg · 10, 2, 3, 5, 7, 8, 9 | 준비가 있는 행동만 예고 | — |
| 적 ghost / ghost | receive / guard / reaction | 실제 손실 | spirit · spirit_hit / spirit_depart | ghost 48kg · 10, 2, 3, 5, 7, 8, 9 | 가드 시 금속 · 생물 손실 8.5% 이상만 반응 | — |
| 적 ghost / ghost | death / depart | 종료 조건 | spirit_depart | ghost 48kg · 10, 2, 3, 5, 7, 8, 9 | 사망 진입 한 번. 사체 재접촉 제외 | — |
| 적 bat / bat | flight / wing | 이동 시 | enemy_wing | bat 26kg · 10, 2, 3, 4, 5, 6, 7, 8, 9 | 속도와 간격 제한 | — |
| 적 bat / bat | prepare / attack | 행동 시 | bat · enemy_wing → fold | bat 26kg · 10, 2, 3, 4, 5, 6, 7, 8, 9 | 준비가 있는 행동만 예고 | — |
| 적 bat / bat | receive / guard / reaction | 실제 손실 | wing · fold / scrape | bat 26kg · 10, 2, 3, 4, 5, 6, 7, 8, 9 | 가드 시 금속 · 생물 손실 8.5% 이상만 반응 | — |
| 적 bat / bat | death / depart | 종료 조건 | enemy_wing | bat 26kg · 10, 2, 3, 4, 5, 6, 7, 8, 9 | 사망 진입 한 번. 사체 재접촉 제외 | — |
| 동맹 ally:guard / hwigyeom | move / foot / cloth | 이동 시 | step-1, step-2, step-3, step-4, step-5 | hwigyeom 92kg · 3, 4, 6 | HPX 보행·발 표식과 거리 감쇠 | — |
| 동맹 ally:guard / hwigyeom | prepare / attack | 행동 시 | steel · enemy_clatter → sword_swing | hwigyeom 92kg · 3, 4, 6 | 준비가 있는 행동만 예고 | — |
| 동맹 ally:guard / hwigyeom | receive / guard / reaction | 실제 손실 | steel · sword_parry / fold | hwigyeom 92kg · 3, 4, 6 | 가드 시 금속 · 생물 손실 8.5% 이상만 반응 | — |
| 동맹 ally:guard / hwigyeom | death / depart | 종료 조건 | enemy_clatter | hwigyeom 92kg · 3, 4, 6 | 사망 진입 한 번. 사체 재접촉 제외 | — |
| 적 human / possessed | move / foot / cloth | 이동 시 | step-1, step-2, step-3, step-4, step-5 | human 78kg · 10, 3, 4, 5, 6, 7, 8, 9 | HPX 보행·발 표식과 거리 감쇠 | — |
| 적 human / possessed | prepare / attack | 행동 시 | bone · shale → enemy_clatter | human 78kg · 10, 3, 4, 5, 6, 7, 8, 9 | 준비가 있는 행동만 예고 | — |
| 적 human / possessed | receive / guard / reaction | 실제 손실 | flesh · enemy_hit / gasp | human 78kg · 10, 3, 4, 5, 6, 7, 8, 9 | 가드 시 금속 · 생물 손실 8.5% 이상만 반응 | — |
| 적 human / possessed | death / depart | 종료 조건 | shale | human 78kg · 10, 3, 4, 5, 6, 7, 8, 9 | 사망 진입 한 번. 사체 재접촉 제외 | — |
| 적 mourner / mourner | move / foot / cloth | 이동 시 | step-1, step-2, step-3, step-4, step-5 | mourner 115kg · 10, 3, 4, 5, 6, 7, 8, 9 | HPX 보행·발 표식과 거리 감쇠 | — |
| 적 mourner / mourner | prepare / attack | 행동 시 | bone · shale → enemy_clatter | mourner 115kg · 10, 3, 4, 5, 6, 7, 8, 9 | 준비가 있는 행동만 예고 | — |
| 적 mourner / mourner | receive / guard / reaction | 실제 손실 | bone · shale / gasp | mourner 115kg · 10, 3, 4, 5, 6, 7, 8, 9 | 가드 시 금속 · 생물 손실 8.5% 이상만 반응 | — |
| 적 mourner / mourner | death / depart | 종료 조건 | shale | mourner 115kg · 10, 3, 4, 5, 6, 7, 8, 9 | 사망 진입 한 번. 사체 재접촉 제외 | — |
| boss midboss-stage3 / ferry_warden | move / foot / cloth | 이동 시 | step-1, step-2, step-3, step-4, step-5 | ferry_warden 1800kg · 3 | HPX 보행·발 표식과 거리 감쇠 | — |
| boss midboss-stage3 / ferry_warden | prepare / attack | 행동 시 | steel · enemy_clatter → sword_swing | ferry_warden 1800kg · 3 | 준비가 있는 행동만 예고 | — |
| boss midboss-stage3 / ferry_warden | receive / guard / reaction | 실제 손실 | steel · sword_parry / fold | ferry_warden 1800kg · 3 | 가드 시 금속 · 생물 손실 8.5% 이상만 반응 | — |
| boss midboss-stage3 / ferry_warden | death / depart | 종료 조건 | enemy_clatter | ferry_warden 1800kg · 3 | 사망 진입 한 번. 사체 재접촉 제외 | — |
| npc npc-hwigyeom / hwigyeom | move / foot / cloth | 이동 시 | step-1, step-2, step-3, step-4, step-5 | hwigyeom 92kg · 3 | HPX 보행·발 표식과 거리 감쇠 | — |
| npc npc-hwigyeom / hwigyeom | prepare / attack | 행동 시 | steel · enemy_clatter → sword_swing | hwigyeom 92kg · 3 | 준비가 있는 행동만 예고 | — |
| npc npc-hwigyeom / hwigyeom | receive / guard / reaction | 실제 손실 | steel · sword_parry / fold | hwigyeom 92kg · 3 | 가드 시 금속 · 생물 손실 8.5% 이상만 반응 | — |
| npc npc-hwigyeom / hwigyeom | death / depart | 종료 조건 | enemy_clatter | hwigyeom 92kg · 3 | 사망 진입 한 번. 사체 재접촉 제외 | — |
| 호송 object:gate / refuge_gate | move / foot / cloth | 고정체 | — | fixed 고정 · 4 | 이동음 불필요 | — |
| 호송 object:gate / refuge_gate | prepare / attack | 공격 없음 | — | fixed 고정 · 4 | 배치·호송 | — |
| 호송 object:gate / refuge_gate | receive / guard / reaction | 실제 손실 | wood · timber / shale | fixed 고정 · 4 | 가드 시 금속 · 생물 손실 8.5% 이상만 반응 | — |
| 호송 object:gate / refuge_gate | death / depart | 종료 조건 | enemy_clatter | fixed 고정 · 4 | 사망 진입 한 번. 사체 재접촉 제외 | — |
| 동맹 ally:healer / village_healer | move / foot / cloth | 이동 시 | step-1, step-2, step-3, step-4, step-5 | medium 60kg · 4 | HPX 보행·발 표식과 거리 감쇠 | — |
| 동맹 ally:healer / village_healer | prepare / attack | 행동 시 | human · fold → sword_swing | medium 60kg · 4 | 준비가 있는 행동만 예고 | — |
| 동맹 ally:healer / village_healer | receive / guard / reaction | 실제 손실 | flesh · enemy_hit / gasp | medium 60kg · 4 | 가드 시 금속 · 생물 손실 8.5% 이상만 반응 | — |
| 동맹 ally:healer / village_healer | death / depart | 종료 조건 | gasp | medium 60kg · 4 | 사망 진입 한 번. 사체 재접촉 제외 | — |
| 적 shade / shade | move / foot / cloth | 이동 시 | step-1, step-2, step-3, step-4, step-5 | shade 60kg · 4, 5, 7 | HPX 보행·발 표식과 거리 감쇠 | — |
| 적 shade / shade | prepare / attack | 행동 시 | shade · gasp → spirit_hit | shade 60kg · 4, 5, 7 | 준비가 있는 행동만 예고 | — |
| 적 shade / shade | receive / guard / reaction | 실제 손실 | spirit · spirit_hit / spirit_depart | shade 60kg · 4, 5, 7 | 가드 시 금속 · 생물 손실 8.5% 이상만 반응 | — |
| 적 shade / shade | death / depart | 종료 조건 | spirit_depart | shade 60kg · 4, 5, 7 | 사망 진입 한 번. 사체 재접촉 제외 | — |
| npc npc-chunrye / village_healer | move / foot / cloth | 이동 시 | step-1, step-2, step-3, step-4, step-5 | medium 60kg · 4 | HPX 보행·발 표식과 거리 감쇠 | — |
| npc npc-chunrye / village_healer | prepare / attack | 행동 시 | human · fold → sword_swing | medium 60kg · 4 | 준비가 있는 행동만 예고 | — |
| npc npc-chunrye / village_healer | receive / guard / reaction | 실제 손실 | flesh · enemy_hit / gasp | medium 60kg · 4 | 가드 시 금속 · 생물 손실 8.5% 이상만 반응 | — |
| npc npc-chunrye / village_healer | death / depart | 종료 조건 | gasp | medium 60kg · 4 | 사망 진입 한 번. 사체 재접촉 제외 | — |
| ally npc-hwigyeom / hwigyeom | move / foot / cloth | 이동 시 | step-1, step-2, step-3, step-4, step-5 | hwigyeom 92kg · 4 | HPX 보행·발 표식과 거리 감쇠 | — |
| ally npc-hwigyeom / hwigyeom | prepare / attack | 행동 시 | steel · enemy_clatter → sword_swing | hwigyeom 92kg · 4 | 준비가 있는 행동만 예고 | — |
| ally npc-hwigyeom / hwigyeom | receive / guard / reaction | 실제 손실 | steel · sword_parry / fold | hwigyeom 92kg · 4 | 가드 시 금속 · 생물 손실 8.5% 이상만 반응 | — |
| ally npc-hwigyeom / hwigyeom | death / depart | 종료 조건 | enemy_clatter | hwigyeom 92kg · 4 | 사망 진입 한 번. 사체 재접촉 제외 | — |
| target objective / refuge_gate | move / foot / cloth | 고정체 | — | fixed 고정 · 4 | 이동음 불필요 | — |
| target objective / refuge_gate | prepare / attack | 공격 없음 | — | fixed 고정 · 4 | 배치·호송 | — |
| target objective / refuge_gate | receive / guard / reaction | 실제 손실 | wood · timber / shale | fixed 고정 · 4 | 가드 시 금속 · 생물 손실 8.5% 이상만 반응 | — |
| target objective / refuge_gate | death / depart | 종료 조건 | enemy_clatter | fixed 고정 · 4 | 사망 진입 한 번. 사체 재접촉 제외 | — |
| 호송 object:civilian / field_stretcher | move / foot / cloth | 이동 시 | step-1, step-2, step-3, step-4, step-5 | litter 100kg · 6 | HPX 보행·발 표식과 거리 감쇠 | — |
| 호송 object:civilian / field_stretcher | prepare / attack | 공격 없음 | — | litter 100kg · 6 | 배치·호송 | — |
| 호송 object:civilian / field_stretcher | receive / guard / reaction | 실제 손실 | wood · timber / shale | litter 100kg · 6 | 가드 시 금속 · 생물 손실 8.5% 이상만 반응 | — |
| 호송 object:civilian / field_stretcher | death / depart | 종료 조건 | enemy_clatter | litter 100kg · 6 | 사망 진입 한 번. 사체 재접촉 제외 | — |
| ally ally-ropeguard / hwigyeom | move / foot / cloth | 이동 시 | step-1, step-2, step-3, step-4, step-5 | hwigyeom 92kg · 6 | HPX 보행·발 표식과 거리 감쇠 | — |
| ally ally-ropeguard / hwigyeom | prepare / attack | 행동 시 | steel · enemy_clatter → sword_swing | hwigyeom 92kg · 6 | 준비가 있는 행동만 예고 | — |
| ally ally-ropeguard / hwigyeom | receive / guard / reaction | 실제 손실 | steel · sword_parry / fold | hwigyeom 92kg · 6 | 가드 시 금속 · 생물 손실 8.5% 이상만 반응 | — |
| ally ally-ropeguard / hwigyeom | death / depart | 종료 조건 | enemy_clatter | hwigyeom 92kg · 6 | 사망 진입 한 번. 사체 재접촉 제외 | — |
| 적 lantern / lantern | flight / wing | 이동 시 | spirit_depart | lantern 52kg · 10, 6, 7, 8, 9 | 속도와 간격 제한 | — |
| 적 lantern / lantern | prepare / attack | 행동 시 | lantern · talisman → fire_hit | lantern 52kg · 10, 6, 7, 8, 9 | 준비가 있는 행동만 예고 | — |
| 적 lantern / lantern | receive / guard / reaction | 실제 손실 | spirit · spirit_hit / fold | lantern 52kg · 10, 6, 7, 8, 9 | 가드 시 금속 · 생물 손실 8.5% 이상만 반응 | — |
| 적 lantern / lantern | death / depart | 종료 조건 | spirit_depart | lantern 52kg · 10, 6, 7, 8, 9 | 사망 진입 한 번. 사체 재접촉 제외 | — |
| boss midboss-stage6 / pier_warden | move / foot / cloth | 이동 시 | step-1, step-2, step-3, step-4, step-5 | pier_warden 2200kg · 6 | HPX 보행·발 표식과 거리 감쇠 | — |
| boss midboss-stage6 / pier_warden | prepare / attack | 행동 시 | steel · enemy_clatter → sword_swing | pier_warden 2200kg · 6 | 준비가 있는 행동만 예고 | — |
| boss midboss-stage6 / pier_warden | receive / guard / reaction | 실제 손실 | steel · sword_parry / fold | pier_warden 2200kg · 6 | 가드 시 금속 · 생물 손실 8.5% 이상만 반응 | — |
| boss midboss-stage6 / pier_warden | death / depart | 종료 조건 | enemy_clatter | pier_warden 2200kg · 6 | 사망 진입 한 번. 사체 재접촉 제외 | — |
| target objective / field_stretcher | move / foot / cloth | 이동 시 | step-1, step-2, step-3, step-4, step-5 | litter 100kg · 6 | HPX 보행·발 표식과 거리 감쇠 | — |
| target objective / field_stretcher | prepare / attack | 공격 없음 | — | litter 100kg · 6 | 배치·호송 | — |
| target objective / field_stretcher | receive / guard / reaction | 실제 손실 | wood · timber / shale | litter 100kg · 6 | 가드 시 금속 · 생물 손실 8.5% 이상만 반응 | — |
| target objective / field_stretcher | death / depart | 종료 조건 | enemy_clatter | litter 100kg · 6 | 사망 진입 한 번. 사체 재접촉 제외 | — |
| 동맹 ally:healer / woodcutter | move / foot / cloth | 이동 시 | step-1, step-2, step-3, step-4, step-5 | woodcutter 75kg · 7 | HPX 보행·발 표식과 거리 감쇠 | — |
| 동맹 ally:healer / woodcutter | prepare / attack | 행동 시 | human · fold → sword_swing | woodcutter 75kg · 7 | 준비가 있는 행동만 예고 | — |
| 동맹 ally:healer / woodcutter | receive / guard / reaction | 실제 손실 | flesh · enemy_hit / gasp | woodcutter 75kg · 7 | 가드 시 금속 · 생물 손실 8.5% 이상만 반응 | — |
| 동맹 ally:healer / woodcutter | death / depart | 종료 조건 | gasp | woodcutter 75kg · 7 | 사망 진입 한 번. 사체 재접촉 제외 | — |
| 동맹 ally:healer / village_woman | move / foot / cloth | 이동 시 | step-1, step-2, step-3, step-4, step-5 | villager 65kg · 7 | HPX 보행·발 표식과 거리 감쇠 | — |
| 동맹 ally:healer / village_woman | prepare / attack | 행동 시 | human · fold → sword_swing | villager 65kg · 7 | 준비가 있는 행동만 예고 | — |
| 동맹 ally:healer / village_woman | receive / guard / reaction | 실제 손실 | flesh · enemy_hit / gasp | villager 65kg · 7 | 가드 시 금속 · 생물 손실 8.5% 이상만 반응 | — |
| 동맹 ally:healer / village_woman | death / depart | 종료 조건 | gasp | villager 65kg · 7 | 사망 진입 한 번. 사체 재접촉 제외 | — |
| npc resident-1 / woodcutter | move / foot / cloth | 이동 시 | step-1, step-2, step-3, step-4, step-5 | woodcutter 75kg · 7 | HPX 보행·발 표식과 거리 감쇠 | — |
| npc resident-1 / woodcutter | prepare / attack | 행동 시 | human · fold → sword_swing | woodcutter 75kg · 7 | 준비가 있는 행동만 예고 | — |
| npc resident-1 / woodcutter | receive / guard / reaction | 실제 손실 | flesh · enemy_hit / gasp | woodcutter 75kg · 7 | 가드 시 금속 · 생물 손실 8.5% 이상만 반응 | — |
| npc resident-1 / woodcutter | death / depart | 종료 조건 | gasp | woodcutter 75kg · 7 | 사망 진입 한 번. 사체 재접촉 제외 | — |
| npc resident-2 / village_woman | move / foot / cloth | 이동 시 | step-1, step-2, step-3, step-4, step-5 | villager 65kg · 7 | HPX 보행·발 표식과 거리 감쇠 | — |
| npc resident-2 / village_woman | prepare / attack | 행동 시 | human · fold → sword_swing | villager 65kg · 7 | 준비가 있는 행동만 예고 | — |
| npc resident-2 / village_woman | receive / guard / reaction | 실제 손실 | flesh · enemy_hit / gasp | villager 65kg · 7 | 가드 시 금속 · 생물 손실 8.5% 이상만 반응 | — |
| npc resident-2 / village_woman | death / depart | 종료 조건 | gasp | villager 65kg · 7 | 사망 진입 한 번. 사체 재접촉 제외 | — |
| npc resident-3 / woodcutter | move / foot / cloth | 이동 시 | step-1, step-2, step-3, step-4, step-5 | woodcutter 75kg · 7 | HPX 보행·발 표식과 거리 감쇠 | — |
| npc resident-3 / woodcutter | prepare / attack | 행동 시 | human · fold → sword_swing | woodcutter 75kg · 7 | 준비가 있는 행동만 예고 | — |
| npc resident-3 / woodcutter | receive / guard / reaction | 실제 손실 | flesh · enemy_hit / gasp | woodcutter 75kg · 7 | 가드 시 금속 · 생물 손실 8.5% 이상만 반응 | — |
| npc resident-3 / woodcutter | death / depart | 종료 조건 | gasp | woodcutter 75kg · 7 | 사망 진입 한 번. 사체 재접촉 제외 | — |
| target bier-knot-0 / binding_post | move / foot / cloth | 고정체 | — | fixed 고정 · 8 | 이동음 불필요 | — |
| target bier-knot-0 / binding_post | prepare / attack | 공격 없음 | — | fixed 고정 · 8 | 배치·호송 | — |
| target bier-knot-0 / binding_post | receive / guard / reaction | 실제 손실 | wood · timber / shale | fixed 고정 · 8 | 가드 시 금속 · 생물 손실 8.5% 이상만 반응 | — |
| target bier-knot-0 / binding_post | death / depart | 종료 조건 | enemy_clatter | fixed 고정 · 8 | 사망 진입 한 번. 사체 재접촉 제외 | — |
| target bier-knot-1 / binding_post | move / foot / cloth | 고정체 | — | fixed 고정 · 8 | 이동음 불필요 | — |
| target bier-knot-1 / binding_post | prepare / attack | 공격 없음 | — | fixed 고정 · 8 | 배치·호송 | — |
| target bier-knot-1 / binding_post | receive / guard / reaction | 실제 손실 | wood · timber / shale | fixed 고정 · 8 | 가드 시 금속 · 생물 손실 8.5% 이상만 반응 | — |
| target bier-knot-1 / binding_post | death / depart | 종료 조건 | enemy_clatter | fixed 고정 · 8 | 사망 진입 한 번. 사체 재접촉 제외 | — |
| boss boss / empty_bier | move / foot / cloth | 이동 시 | step-1, step-2, step-3, step-4, step-5 | empty_bier 180kg · 8 | HPX 보행·발 표식과 거리 감쇠 | — |
| boss boss / empty_bier | prepare / attack | 행동 시 | wood · timber → enemy_clatter | empty_bier 180kg · 8 | 준비가 있는 행동만 예고 | — |
| boss boss / empty_bier | receive / guard / reaction | 실제 손실 | wood · timber / shale | empty_bier 180kg · 8 | 가드 시 금속 · 생물 손실 8.5% 이상만 반응 | — |
| boss boss / empty_bier | death / depart | 종료 조건 | enemy_clatter | empty_bier 180kg · 8 | 사망 진입 한 번. 사체 재접촉 제외 | — |
| 적 warden / warden | move / foot / cloth | 이동 시 | step-1, step-2, step-3, step-4, step-5 | warden 300kg · 8 | HPX 보행·발 표식과 거리 감쇠 | — |
| 적 warden / warden | prepare / attack | 행동 시 | steel · enemy_clatter → sword_swing | warden 300kg · 8 | 준비가 있는 행동만 예고 | — |
| 적 warden / warden | receive / guard / reaction | 실제 손실 | steel · sword_parry / fold | warden 300kg · 8 | 가드 시 금속 · 생물 손실 8.5% 이상만 반응 | — |
| 적 warden / warden | death / depart | 종료 조건 | enemy_clatter | warden 300kg · 8 | 사망 진입 한 번. 사체 재접촉 제외 | — |
| 동맹 ally:medium / sodan | move / foot / cloth | 이동 시 | step-1, step-2, step-3, step-4, step-5 | sodan 58kg · 9 | HPX 보행·발 표식과 거리 감쇠 | — |
| 동맹 ally:medium / sodan | prepare / attack | 행동 시 | shade · gasp → spirit_hit | sodan 58kg · 9 | 준비가 있는 행동만 예고 | — |
| 동맹 ally:medium / sodan | receive / guard / reaction | 실제 손실 | flesh · enemy_hit / spirit_depart | sodan 58kg · 9 | 가드 시 금속 · 생물 손실 8.5% 이상만 반응 | — |
| 동맹 ally:medium / sodan | death / depart | 종료 조건 | spirit_depart | sodan 58kg · 9 | 사망 진입 한 번. 사체 재접촉 제외 | — |
| npc npc-sodan / sodan | move / foot / cloth | 이동 시 | step-1, step-2, step-3, step-4, step-5 | sodan 58kg · 9 | HPX 보행·발 표식과 거리 감쇠 | — |
| npc npc-sodan / sodan | prepare / attack | 행동 시 | shade · gasp → spirit_hit | sodan 58kg · 9 | 준비가 있는 행동만 예고 | — |
| npc npc-sodan / sodan | receive / guard / reaction | 실제 손실 | flesh · enemy_hit / spirit_depart | sodan 58kg · 9 | 가드 시 금속 · 생물 손실 8.5% 이상만 반응 | — |
| npc npc-sodan / sodan | death / depart | 종료 조건 | spirit_depart | sodan 58kg · 9 | 사망 진입 한 번. 사체 재접촉 제외 | — |
| boss boss / sodan | move / foot / cloth | 이동 시 | step-1, step-2, step-3, step-4, step-5 | sodan 58kg · 10 | HPX 보행·발 표식과 거리 감쇠 | — |
| boss boss / sodan | prepare / attack | 행동 시 | shade · gasp → spirit_hit | sodan 58kg · 10 | 준비가 있는 행동만 예고 | — |
| boss boss / sodan | receive / guard / reaction | 실제 손실 | flesh · enemy_hit / spirit_depart | sodan 58kg · 10 | 가드 시 금속 · 생물 손실 8.5% 이상만 반응 | — |
| boss boss / sodan | death / depart | 종료 조건 | spirit_depart | sodan 58kg · 10 | 사망 진입 한 번. 사체 재접촉 제외 | — |
| target sodan-binding / binding_wood | move / foot / cloth | 고정체 | — | fixed 고정 · 10 | 이동음 불필요 | — |
| target sodan-binding / binding_wood | prepare / attack | 공격 없음 | — | fixed 고정 · 10 | 배치·호송 | — |
| target sodan-binding / binding_wood | receive / guard / reaction | 실제 손실 | wood · timber / shale | fixed 고정 · 10 | 가드 시 금속 · 생물 손실 8.5% 이상만 반응 | — |
| target sodan-binding / binding_wood | death / depart | 종료 조건 | enemy_clatter | fixed 고정 · 10 | 사망 진입 한 번. 사체 재접촉 제외 | — |
| 영웅 mage / damheo | move / foot / cloth | 이동 시 | step-1, step-2, step-3, step-4, step-5 | damheo 75kg · 정의 | HPX 보행·발 표식과 거리 감쇠 | — |
| 영웅 mage / damheo | prepare / attack | 행동 시 | 기예 표 | damheo 75kg · 정의 | 준비가 있는 행동만 예고 | — |
| 영웅 mage / damheo | receive / guard / reaction | 실제 손실 | flesh · enemy_hit / spirit_depart | damheo 75kg · 정의 | 가드 시 금속 · 생물 손실 8.5% 이상만 반응 | — |
| 영웅 mage / damheo | death / depart | 종료 조건 | spirit_depart | damheo 75kg · 정의 | 사망 진입 한 번. 사체 재접촉 제외 | — |
| 영웅 archer / seolo | move / foot / cloth | 이동 시 | step-1, step-2, step-3, step-4, step-5 | seolo 72kg · 정의 | HPX 보행·발 표식과 거리 감쇠 | — |
| 영웅 archer / seolo | prepare / attack | 행동 시 | 기예 표 | seolo 72kg · 정의 | 준비가 있는 행동만 예고 | — |
| 영웅 archer / seolo | receive / guard / reaction | 실제 손실 | flesh · enemy_hit / gasp | seolo 72kg · 정의 | 가드 시 금속 · 생물 손실 8.5% 이상만 반응 | — |
| 영웅 archer / seolo | death / depart | 종료 조건 | gasp | seolo 72kg · 정의 | 사망 진입 한 번. 사체 재접촉 제외 | — |
| 영웅 knight / hwigyeom | move / foot / cloth | 이동 시 | step-1, step-2, step-3, step-4, step-5 | hwigyeom 92kg · 정의 | HPX 보행·발 표식과 거리 감쇠 | — |
| 영웅 knight / hwigyeom | prepare / attack | 행동 시 | 기예 표 | hwigyeom 92kg · 정의 | 준비가 있는 행동만 예고 | — |
| 영웅 knight / hwigyeom | receive / guard / reaction | 실제 손실 | steel · sword_parry / fold | hwigyeom 92kg · 정의 | 가드 시 금속 · 생물 손실 8.5% 이상만 반응 | — |
| 영웅 knight / hwigyeom | death / depart | 종료 조건 | enemy_clatter | hwigyeom 92kg · 정의 | 사망 진입 한 번. 사체 재접촉 제외 | — |
| 영웅 occultist / sodan | move / foot / cloth | 이동 시 | step-1, step-2, step-3, step-4, step-5 | sodan 58kg · 정의 | HPX 보행·발 표식과 거리 감쇠 | — |
| 영웅 occultist / sodan | prepare / attack | 행동 시 | 기예 표 | sodan 58kg · 정의 | 준비가 있는 행동만 예고 | — |
| 영웅 occultist / sodan | receive / guard / reaction | 실제 손실 | flesh · enemy_hit / spirit_depart | sodan 58kg · 정의 | 가드 시 금속 · 생물 손실 8.5% 이상만 반응 | — |
| 영웅 occultist / sodan | death / depart | 종료 조건 | spirit_depart | sodan 58kg · 정의 | 사망 진입 한 번. 사체 재접촉 제외 | — |
| 적 geuseundae / ghost | move / foot / cloth | 이동 시 | step-1, step-2, step-3, step-4, step-5 | geuseundae 100kg · 정의 | HPX 보행·발 표식과 거리 감쇠 | — |
| 적 geuseundae / ghost | prepare / attack | 행동 시 | shade · gasp → spirit_hit | geuseundae 100kg · 정의 | 준비가 있는 행동만 예고 | — |
| 적 geuseundae / ghost | receive / guard / reaction | 실제 손실 | spirit · spirit_hit / spirit_depart | geuseundae 100kg · 정의 | 가드 시 금속 · 생물 손실 8.5% 이상만 반응 | — |
| 적 geuseundae / ghost | death / depart | 종료 조건 | spirit_depart | geuseundae 100kg · 정의 | 사망 진입 한 번. 사체 재접촉 제외 | — |
| 적 dokkaebibul / lantern | flight / wing | 이동 시 | spirit_depart | dokkaebibul 52kg · 정의 | 속도와 간격 제한 | — |
| 적 dokkaebibul / lantern | prepare / attack | 행동 시 | lantern · talisman → fire_hit | dokkaebibul 52kg · 정의 | 준비가 있는 행동만 예고 | — |
| 적 dokkaebibul / lantern | receive / guard / reaction | 실제 손실 | spirit · spirit_hit / fold | dokkaebibul 52kg · 정의 | 가드 시 금속 · 생물 손실 8.5% 이상만 반응 | — |
| 적 dokkaebibul / lantern | death / depart | 종료 조건 | spirit_depart | dokkaebibul 52kg · 정의 | 사망 진입 한 번. 사체 재접촉 제외 | — |
| 적 muyeo / medium | move / foot / cloth | 이동 시 | step-1, step-2, step-3, step-4, step-5 | muyeo 60kg · 정의 | HPX 보행·발 표식과 거리 감쇠 | — |
| 적 muyeo / medium | prepare / attack | 행동 시 | human · fold → sword_swing | muyeo 60kg · 정의 | 준비가 있는 행동만 예고 | — |
| 적 muyeo / medium | receive / guard / reaction | 실제 손실 | flesh · enemy_hit / gasp | muyeo 60kg · 정의 | 가드 시 금속 · 생물 손실 8.5% 이상만 반응 | — |
| 적 muyeo / medium | death / depart | 종료 조건 | gasp | muyeo 60kg · 정의 | 사망 진입 한 번. 사체 재접촉 제외 | — |
| 소환 stalker / summon_stalker | move / foot / cloth | 이동 시 | scrape | summon:stalker 50kg · 정의 | HPX 보행·발 표식과 거리 감쇠 | — |
| 소환 stalker / summon_stalker | prepare / attack | 행동 시 | 소환 행동 표 | summon:stalker 50kg · 정의 | 준비가 있는 행동만 예고 | — |
| 소환 stalker / summon_stalker | receive / guard / reaction | 실제 손실 | spirit · spirit_hit / spirit_depart | summon:stalker 50kg · 정의 | 가드 시 금속 · 생물 손실 8.5% 이상만 반응 | — |
| 소환 stalker / summon_stalker | death / depart | 종료 조건 | spirit_depart | summon:stalker 50kg · 정의 | 만료·소환 해제 | — |
| 소환 charger / summon_charger | move / foot / cloth | 이동 시 | timber | summon:charger 100kg · 정의 | HPX 보행·발 표식과 거리 감쇠 | — |
| 소환 charger / summon_charger | prepare / attack | 행동 시 | 소환 행동 표 | summon:charger 100kg · 정의 | 준비가 있는 행동만 예고 | — |
| 소환 charger / summon_charger | receive / guard / reaction | 실제 손실 | spirit · spirit_hit / spirit_depart | summon:charger 100kg · 정의 | 가드 시 금속 · 생물 손실 8.5% 이상만 반응 | — |
| 소환 charger / summon_charger | death / depart | 종료 조건 | spirit_depart | summon:charger 100kg · 정의 | 만료·소환 해제 | — |
| 소환 host / summon_host | move / foot / cloth | 이동 시 | step-1, step-2, step-3, step-4, step-5 | summon:host 180kg · 정의 | HPX 보행·발 표식과 거리 감쇠 | — |
| 소환 host / summon_host | prepare / attack | 행동 시 | 소환 행동 표 | summon:host 180kg · 정의 | 준비가 있는 행동만 예고 | — |
| 소환 host / summon_host | receive / guard / reaction | 실제 손실 | spirit · spirit_hit / spirit_depart | summon:host 180kg · 정의 | 가드 시 금속 · 생물 손실 8.5% 이상만 반응 | — |
| 소환 host / summon_host | death / depart | 종료 조건 | spirit_depart | summon:host 180kg · 정의 | 만료·소환 해제 | — |
| 소환 lantern / summon_lantern | move / foot / cloth | 이동 시 | step-1, step-2, step-3, step-4, step-5 | summon:lantern 35kg · 정의 | HPX 보행·발 표식과 거리 감쇠 | — |
| 소환 lantern / summon_lantern | prepare / attack | 행동 시 | 소환 행동 표 | summon:lantern 35kg · 정의 | 준비가 있는 행동만 예고 | — |
| 소환 lantern / summon_lantern | receive / guard / reaction | 실제 손실 | spirit · spirit_hit / fold | summon:lantern 35kg · 정의 | 가드 시 금속 · 생물 손실 8.5% 이상만 반응 | — |
| 소환 lantern / summon_lantern | death / depart | 종료 조건 | spirit_depart | summon:lantern 35kg · 정의 | 만료·소환 해제 | — |
| 소환 warden / summon_warden | move / foot / cloth | 이동 시 | step-1, step-2, step-3, step-4, step-5 | summon:warden 95kg · 정의 | HPX 보행·발 표식과 거리 감쇠 | — |
| 소환 warden / summon_warden | prepare / attack | 행동 시 | 소환 행동 표 | summon:warden 95kg · 정의 | 준비가 있는 행동만 예고 | — |
| 소환 warden / summon_warden | receive / guard / reaction | 실제 손실 | spirit · spirit_hit / spirit_depart | summon:warden 95kg · 정의 | 가드 시 금속 · 생물 손실 8.5% 이상만 반응 | — |
| 소환 warden / summon_warden | death / depart | 종료 조건 | spirit_depart | summon:warden 95kg · 정의 | 만료·소환 해제 | — |
| 소환 eater / summon_eater | move / foot / cloth | 이동 시 | step-1, step-2, step-3, step-4, step-5 | summon:eater 220kg · 정의 | HPX 보행·발 표식과 거리 감쇠 | — |
| 소환 eater / summon_eater | prepare / attack | 행동 시 | 소환 행동 표 | summon:eater 220kg · 정의 | 준비가 있는 행동만 예고 | — |
| 소환 eater / summon_eater | receive / guard / reaction | 실제 손실 | spirit · spirit_hit / spirit_depart | summon:eater 220kg · 정의 | 가드 시 금속 · 생물 손실 8.5% 이상만 반응 | — |
| 소환 eater / summon_eater | death / depart | 종료 조건 | spirit_depart | summon:eater 220kg · 정의 | 만료·소환 해제 | — |
| 소환 echo / summon_echo | move / foot / cloth | 이동 시 | step-1, step-2, step-3, step-4, step-5 | summon:echo 40kg · 정의 | HPX 보행·발 표식과 거리 감쇠 | — |
| 소환 echo / summon_echo | prepare / attack | 행동 시 | 소환 행동 표 | summon:echo 40kg · 정의 | 준비가 있는 행동만 예고 | — |
| 소환 echo / summon_echo | receive / guard / reaction | 실제 손실 | spirit · spirit_hit / spirit_depart | summon:echo 40kg · 정의 | 가드 시 금속 · 생물 손실 8.5% 이상만 반응 | — |
| 소환 echo / summon_echo | death / depart | 종료 조건 | spirit_depart | summon:echo 40kg · 정의 | 만료·소환 해제 | — |
| 소환 earthbound / summon_earthbound | move / foot / cloth | 고정체 | — | summon:earthbound 고정 · 정의 | 이동음 불필요 | — |
| 소환 earthbound / summon_earthbound | prepare / attack | 행동 시 | 소환 행동 표 | summon:earthbound 고정 · 정의 | 준비가 있는 행동만 예고 | — |
| 소환 earthbound / summon_earthbound | receive / guard / reaction | 실제 손실 | spirit · spirit_hit / spirit_depart | summon:earthbound 고정 · 정의 | 가드 시 금속 · 생물 손실 8.5% 이상만 반응 | — |
| 소환 earthbound / summon_earthbound | death / depart | 종료 조건 | spirit_depart | summon:earthbound 고정 · 정의 | 만료·소환 해제 | — |

## 공격 정의와 배치 · 일반 공격은 모델별 행동, 피해는 대상 물성

| 대상 | 사건 / phase | 적용 | 현재 원천 · Recipe | 근거 | 진단 / 무음 사유 | 인계 |
| --- | --- | --- | --- | --- | --- | --- |
| M01 기파 | attack / hit | damheo, village_healer, village_woman, woodcutter, yeonsil | qi_launch, spirit_hit | fireFor | 실제 발동 → 대상 receive | — |
| M06 화호 | attack / hit | damheo | spirit_hit | fireFor | 실제 발동 → 대상 receive | — |
| S01 도약참 | attack / hit | baeksan, hwigyeom, woodcutter | sword_swing | fireFor | 실제 발동 → 대상 receive | — |
| S09 월영참 | attack / hit | baeksan, hwigyeom, woodcutter | sword_swing | fireFor | 실제 발동 → 대상 receive | — |
| S99 파성진 | attack / hit | 배치 없는 호환 정의 | — | fireFor | 정식 배치 분모 제외. 사용 시 actorSound 경유 | — |
| O01 혼령탄 | attack / hit | sodan | spirit_hit | fireFor | 실제 발동 → 대상 receive | — |
| O06 쇠망부 | attack / hit | sodan | spirit_hit | fireFor | 실제 발동 → 대상 receive | — |
| O09 섭혼부 | attack / hit | sodan | spirit_hit | fireFor | 실제 발동 → 대상 receive | — |
| O10 지박부 | attack / hit | sodan | spirit_hit | fireFor | 실제 발동 → 대상 receive | — |
| O99 백귀야행 | attack / hit | 배치 없는 호환 정의 | — | fireFor | 정식 배치 분모 제외. 사용 시 actorSound 경유 | — |
| LO08 악령진 | attack / hit | 배치 없는 호환 정의 | — | fireFor | 정식 배치 분모 제외. 사용 시 actorSound 경유 | — |
| LO09 봉혼부 | attack / hit | medium | sword_swing | fireFor | 실제 발동 → 대상 receive | — |
| LO10 연쇄원한 | attack / hit | medium | sword_swing | fireFor | 실제 발동 → 대상 receive | — |
| LO13 돌격귀의 씨앗 | attack / hit | 배치 없는 호환 정의 | — | fireFor | 정식 배치 분모 제외. 사용 시 actorSound 경유 | — |
| LO14 수호령의 씨앗 | attack / hit | 배치 없는 호환 정의 | — | fireFor | 정식 배치 분모 제외. 사용 시 actorSound 경유 | — |
| LO15 귀문의 씨앗 | attack / hit | 배치 없는 호환 정의 | — | fireFor | 정식 배치 분모 제외. 사용 시 actorSound 경유 | — |
| LO99 백귀야행 | attack / hit | 배치 없는 호환 정의 | — | fireFor | 정식 배치 분모 제외. 사용 시 actorSound 경유 | — |
| LO01 혼령탄 | attack / hit | 배치 없는 호환 정의 | — | fireFor | 정식 배치 분모 제외. 사용 시 actorSound 경유 | — |
| LM01 화염탄 | attack / hit | 배치 없는 호환 정의 | — | fireFor | 정식 배치 분모 제외. 사용 시 actorSound 경유 | — |
| LM02 반사화구 | attack / hit | 배치 없는 호환 정의 | — | fireFor | 정식 배치 분모 제외. 사용 시 actorSound 경유 | — |
| LM03 서리구 | attack / hit | 배치 없는 호환 정의 | — | fireFor | 정식 배치 분모 제외. 사용 시 actorSound 경유 | — |
| LM04 전격핵 | attack / hit | 배치 없는 호환 정의 | — | fireFor | 정식 배치 분모 제외. 사용 시 actorSound 경유 | — |
| LM05 유성 인장 | attack / hit | 배치 없는 호환 정의 | — | fireFor | 정식 배치 분모 제외. 사용 시 actorSound 경유 | — |
| LM06 성화 산개 | attack / hit | 배치 없는 호환 정의 | — | fireFor | 정식 배치 분모 제외. 사용 시 actorSound 경유 | — |
| LM07 뇌전 인장 | attack / hit | 배치 없는 호환 정의 | — | fireFor | 정식 배치 분모 제외. 사용 시 actorSound 경유 | — |
| LM08 극지의 핵 | attack / hit | 배치 없는 호환 정의 | — | fireFor | 정식 배치 분모 제외. 사용 시 actorSound 경유 | — |
| LM09 빙벽핵 | attack / hit | 배치 없는 호환 정의 | — | fireFor | 정식 배치 분모 제외. 사용 시 actorSound 경유 | — |
| LM10 잔류 전류 | attack / hit | 배치 없는 호환 정의 | — | fireFor | 정식 배치 분모 제외. 사용 시 actorSound 경유 | — |
| LM11 빙하 파쇄 | attack / hit | 배치 없는 호환 정의 | — | fireFor | 정식 배치 분모 제외. 사용 시 actorSound 경유 | — |
| LM12 전격 공명 | attack / hit | 배치 없는 호환 정의 | — | fireFor | 정식 배치 분모 제외. 사용 시 actorSound 경유 | — |
| LA01 철시 | attack / hit | possessed | enemy_clatter | fireFor | 실제 발동 → 대상 receive | — |
| LA02 관통시 | attack / hit | possessed | enemy_clatter | fireFor | 실제 발동 → 대상 receive | — |
| LA03 도탄시 | attack / hit | 배치 없는 호환 정의 | — | fireFor | 정식 배치 분모 제외. 사용 시 actorSound 경유 | — |
| LA04 삼연시 | attack / hit | 배치 없는 호환 정의 | — | fireFor | 정식 배치 분모 제외. 사용 시 actorSound 경유 | — |
| LA05 중량쐐기 | attack / hit | 배치 없는 호환 정의 | — | fireFor | 정식 배치 분모 제외. 사용 시 actorSound 경유 | — |
| LA06 구속시 | attack / hit | 배치 없는 호환 정의 | — | fireFor | 정식 배치 분모 제외. 사용 시 actorSound 경유 | — |
| LA07 파갑시 | attack / hit | 배치 없는 호환 정의 | — | fireFor | 정식 배치 분모 제외. 사용 시 actorSound 경유 | — |
| LA08 시한폭발시 | attack / hit | 배치 없는 호환 정의 | — | fireFor | 정식 배치 분모 제외. 사용 시 actorSound 경유 | — |
| LA09 견인시 | attack / hit | 배치 없는 호환 정의 | — | fireFor | 정식 배치 분모 제외. 사용 시 actorSound 경유 | — |
| LA10 균열표식 | attack / hit | 배치 없는 호환 정의 | — | fireFor | 정식 배치 분모 제외. 사용 시 actorSound 경유 | — |
| LA11 낙우시 | attack / hit | 배치 없는 호환 정의 | — | fireFor | 정식 배치 분모 제외. 사용 시 actorSound 경유 | — |
| LA12 회귀시 | attack / hit | 배치 없는 호환 정의 | — | fireFor | 정식 배치 분모 제외. 사용 시 actorSound 경유 | — |
| LM13 화염혜성 | attack / hit | 배치 없는 호환 정의 | — | fireFor | 정식 배치 분모 제외. 사용 시 actorSound 경유 | — |
| LM14 빙하구 | attack / hit | 배치 없는 호환 정의 | — | fireFor | 정식 배치 분모 제외. 사용 시 actorSound 경유 | — |
| LM15 뇌운핵 | attack / hit | 배치 없는 호환 정의 | — | fireFor | 정식 배치 분모 제외. 사용 시 actorSound 경유 | — |
| LA13 유도 화살 | attack / hit | 배치 없는 호환 정의 | — | fireFor | 정식 배치 분모 제외. 사용 시 actorSound 경유 | — |
| LA14 풍절시 | attack / hit | 배치 없는 호환 정의 | — | fireFor | 정식 배치 분모 제외. 사용 시 actorSound 경유 | — |
| LA15 추격 성좌 | attack / hit | 배치 없는 호환 정의 | — | fireFor | 정식 배치 분모 제외. 사용 시 actorSound 경유 | — |
| LM99 천공 심판 | attack / hit | 배치 없는 호환 정의 | — | fireFor | 정식 배치 분모 제외. 사용 시 actorSound 경유 | — |
| LA99 별사냥 | attack / hit | 배치 없는 호환 정의 | — | fireFor | 정식 배치 분모 제외. 사용 시 actorSound 경유 | — |
| LS01 도약참 | attack / hit | 배치 없는 호환 정의 | — | fireFor | 정식 배치 분모 제외. 사용 시 actorSound 경유 | — |
| LS02 낙성강타 | attack / hit | 배치 없는 호환 정의 | — | fireFor | 정식 배치 분모 제외. 사용 시 actorSound 경유 | — |
| LS03 회전참 | attack / hit | 배치 없는 호환 정의 | — | fireFor | 정식 배치 분모 제외. 사용 시 actorSound 경유 | — |
| LS04 돌파찌르기 | attack / hit | 배치 없는 호환 정의 | — | fireFor | 정식 배치 분모 제외. 사용 시 actorSound 경유 | — |
| LS05 충격착지 | attack / hit | 배치 없는 호환 정의 | — | fireFor | 정식 배치 분모 제외. 사용 시 actorSound 경유 | — |
| LS06 수호착지 | attack / hit | 배치 없는 호환 정의 | — | fireFor | 정식 배치 분모 제외. 사용 시 actorSound 경유 | — |
| LS07 승천참 | attack / hit | 배치 없는 호환 정의 | — | fireFor | 정식 배치 분모 제외. 사용 시 actorSound 경유 | — |
| LS08 갈고리도약 | attack / hit | 배치 없는 호환 정의 | — | fireFor | 정식 배치 분모 제외. 사용 시 actorSound 경유 | — |
| LS09 반월검기 | attack / hit | 배치 없는 호환 정의 | — | fireFor | 정식 배치 분모 제외. 사용 시 actorSound 경유 | — |
| LS10 진공쇄도 | attack / hit | 배치 없는 호환 정의 | — | fireFor | 정식 배치 분모 제외. 사용 시 actorSound 경유 | — |
| LS11 방패투척 | attack / hit | 배치 없는 호환 정의 | — | fireFor | 정식 배치 분모 제외. 사용 시 actorSound 경유 | — |
| LS12 귀환참 | attack / hit | 배치 없는 호환 정의 | — | fireFor | 정식 배치 분모 제외. 사용 시 actorSound 경유 | — |
| LS13 관통돌격 | attack / hit | 배치 없는 호환 정의 | — | fireFor | 정식 배치 분모 제외. 사용 시 actorSound 경유 | — |
| LS14 쌍월참 | attack / hit | 배치 없는 호환 정의 | — | fireFor | 정식 배치 분모 제외. 사용 시 actorSound 경유 | — |
| LS15 천공도약 | attack / hit | 배치 없는 호환 정의 | — | fireFor | 정식 배치 분모 제외. 사용 시 actorSound 경유 | — |
| LS99 파성진 | attack / hit | 배치 없는 호환 정의 | — | fireFor | 정식 배치 분모 제외. 사용 시 actorSound 경유 | — |
| HBM01 깨물기 | attack / hit | hound | enemy_wing | beastMelee | 실제 발동 → 대상 receive | — |
| HBM02 멧돼지 돌진 | attack / hit | boar | scrape | beastMelee | 실제 발동 → 대상 receive | — |
| HBM03 뿔 받기 | attack / hit | stag | timber | beastMelee | 실제 발동 → 대상 receive | — |
| HBT01 울림비명 | attack / hit | bat | fold | fireFor | 실제 발동 → 대상 receive | — |
| HBT02 메아리침 | attack / hit | bat | fold | fireFor | 실제 발동 → 대상 receive | — |
| HGS01 망자의 한숨 | attack / hit | ghost | spirit_hit | fireFor | 실제 발동 → 대상 receive | — |
| HGS02 상여그늘 | attack / hit | ghost | spirit_hit | fireFor | 실제 발동 → 대상 receive | — |
| HBR01 뿌리쐐기 | attack / hit | 배치 없는 호환 정의 | — | fireFor | 정식 배치 분모 제외. 사용 시 actorSound 경유 | — |
| HBR02 흙울음 | attack / hit | 배치 없는 호환 정의 | — | fireFor | 정식 배치 분모 제외. 사용 시 actorSound 경유 | — |
| HLN01 혼불방울 | attack / hit | lantern | fire_hit | fireFor | 실제 발동 → 대상 receive | — |
| HLN02 혼무씨 | attack / hit | lantern | fire_hit | fireFor | 실제 발동 → 대상 receive | — |
| HSH01 수의가시 | attack / hit | shade | spirit_hit | fireFor | 실제 발동 → 대상 receive | — |
| HSH02 매듭실 | attack / hit | shade | spirit_hit | enemyEffects | 실제 발동 → 대상 receive | — |
| HCW01 썩은깃 | attack / hit | crow | enemy_wing | fireFor | 실제 발동 → 대상 receive | — |
| HCW02 검은깃비 | attack / hit | crow | enemy_wing | fireFor | 실제 발동 → 대상 receive | — |
| HWD01 장승못 | attack / hit | ferry_warden, pier_warden, warden | sword_swing | fireFor | 실제 발동 → 대상 receive | — |
| HWD02 터줏바람 | attack / hit | ferry_warden, pier_warden, warden | sword_swing | enemyEffects | 실제 발동 → 대상 receive | — |
| HMO01 곡소리 | attack / hit | empty_bier, mourner | enemy_clatter | fireFor | 실제 발동 → 대상 receive | — |
| HMO02 상여추 | attack / hit | empty_bier, mourner | enemy_clatter | fireFor | 실제 발동 → 대상 receive | — |

## 확정 HPX 물성 · 발 접지 / 충돌

| 대상 | 사건 / phase | 적용 | 현재 원천 · Recipe | 근거 | 진단 / 무음 사유 | 인계 |
| --- | --- | --- | --- | --- | --- | --- |
| grass | foot / slide | 실제 strike | step-1, step-2, step-3, step-4, step-5 / scrape | 속력 1.5 m/s · rate 1 | 접지와 미끄러짐 분리 | — |
| grass | wall | 충격 ≥ 2 J/kg | rock_impact · body.wall 2706 Hz | 조건 해석 | 에너지와 속도 반영 | — |
| grass | landing | 충격 ≥ 2 J/kg | step_jump · body.land 1353 Hz | 조건 해석 | 에너지와 속도 반영 | — |
| path | foot / slide | 실제 strike | step-1, step-2, step-3, step-4, step-5 / scrape | 속력 1.5 m/s · rate 1 | 접지와 미끄러짐 분리 | — |
| path | wall | 충격 ≥ 2 J/kg | rock_impact · body.wall 4100 Hz | 조건 해석 | 에너지와 속도 반영 | — |
| path | landing | 충격 ≥ 2 J/kg | step_jump · body.land 2050 Hz | 조건 해석 | 에너지와 속도 반영 | — |
| dirt | foot / slide | 실제 strike | step-1, step-2, step-3, step-4, step-5 / scrape | 속력 1.5 m/s · rate 1 | 접지와 미끄러짐 분리 | — |
| dirt | wall | 충격 ≥ 2 J/kg | rock_impact · body.wall 4100 Hz | 조건 해석 | 에너지와 속도 반영 | — |
| dirt | landing | 충격 ≥ 2 J/kg | step_jump · body.land 2050 Hz | 조건 해석 | 에너지와 속도 반영 | — |
| rock | foot / slide | 실제 strike | shale / scrape | 속력 1.5 m/s · rate 1.045 | 접지와 미끄러짐 분리 | — |
| rock | wall | 충격 ≥ 2 J/kg | rock_impact · body.wall 4100 Hz | 조건 해석 | 에너지와 속도 반영 | — |
| rock | landing | 충격 ≥ 2 J/kg | step_jump · body.land 2050 Hz | 조건 해석 | 에너지와 속도 반영 | — |
| stone | foot / slide | 실제 strike | shale / scrape | 속력 1.5 m/s · rate 1.045 | 접지와 미끄러짐 분리 | — |
| stone | wall | 충격 ≥ 2 J/kg | rock_impact · body.wall 4100 Hz | 조건 해석 | 에너지와 속도 반영 | — |
| stone | landing | 충격 ≥ 2 J/kg | step_jump · body.land 2050 Hz | 조건 해석 | 에너지와 속도 반영 | — |
| wood | foot / slide | 실제 strike | timber / scrape | 속력 1.5 m/s · rate 1.045 | 접지와 미끄러짐 분리 | — |
| wood | wall | 충격 ≥ 2 J/kg | enemy_clatter · body.wood 1750 Hz | 조건 해석 | 에너지와 속도 반영 | — |
| wood | landing | 충격 ≥ 2 J/kg | enemy_clatter · body.wood 1750 Hz | 조건 해석 | 에너지와 속도 반영 | — |
| wetRock | foot / slide | 실제 strike | slosh / slosh | 속력 1.5 m/s · rate 0.93 | 접지와 미끄러짐 분리 | — |
| wetRock | wall | 충격 ≥ 2 J/kg | slosh · body.wet 2772 Hz | 조건 해석 | 에너지와 속도 반영 | — |
| wetRock | landing | 충격 ≥ 2 J/kg | slosh · body.wet 2772 Hz | 조건 해석 | 에너지와 속도 반영 | — |
| wetWood | foot / slide | 실제 strike | slosh / slosh | 속력 1.5 m/s · rate 0.93 | 접지와 미끄러짐 분리 | — |
| wetWood | wall | 충격 ≥ 2 J/kg | enemy_clatter · body.wood 1155 Hz | 조건 해석 | 에너지와 속도 반영 | — |
| wetWood | landing | 충격 ≥ 2 J/kg | enemy_clatter · body.wood 1155 Hz | 조건 해석 | 에너지와 속도 반영 | — |
| mud | foot / slide | 실제 strike | slosh / slosh | 속력 1.5 m/s · rate 0.93 | 접지와 미끄러짐 분리 | — |
| mud | wall | 충격 ≥ 2 J/kg | slosh · body.wet 2772 Hz | 조건 해석 | 에너지와 속도 반영 | — |
| mud | landing | 충격 ≥ 2 J/kg | slosh · body.wet 2772 Hz | 조건 해석 | 에너지와 속도 반영 | — |
| ice | foot / slide | 실제 strike | shale / scrape | 속력 1.5 m/s · rate 1 | 접지와 미끄러짐 분리 | — |
| ice | wall | 충격 ≥ 2 J/kg | rock_impact · body.wall 4100 Hz | 조건 해석 | 에너지와 속도 반영 | — |
| ice | landing | 충격 ≥ 2 J/kg | step_jump · body.land 2050 Hz | 조건 해석 | 에너지와 속도 반영 | — |
| metal | foot / slide | 실제 strike | enemy_clatter / scrape | 속력 1.5 m/s · rate 1 | 접지와 미끄러짐 분리 | — |
| metal | wall | 충격 ≥ 2 J/kg | sword_hit · body.steel 3150 Hz | 조건 해석 | 에너지와 속도 반영 | — |
| metal | landing | 충격 ≥ 2 J/kg | sword_hit · body.steel 3150 Hz | 조건 해석 | 에너지와 속도 반영 | — |
| crystal | foot / slide | 실제 strike | shale / scrape | 속력 1.5 m/s · rate 1 | 접지와 미끄러짐 분리 | — |
| crystal | wall | 충격 ≥ 2 J/kg | rock_impact · body.wall 4100 Hz | 조건 해석 | 에너지와 속도 반영 | — |
| crystal | landing | 충격 ≥ 2 J/kg | step_jump · body.land 2050 Hz | 조건 해석 | 에너지와 속도 반영 | — |
| actor pair | body contact | 쌍 충돌 | enemy_impact | HPX → contactAudio | 쌍 키로 병합 | — |
| HPX | jump | 도약 | step_jump / jump | Engine → AudioEngine | 도약 시점 | — |
| HPX | support / seam / teleport / predict | 의도적 무음 | — | receipt / strike gate | 지속 지지와 예측에는 실제 신규 접촉 없음 | — |

## 서사 · 01 출정 · 정지와 전환

| 대상 | 사건 / phase | 적용 | 현재 원천 · Recipe | 근거 | 진단 / 무음 사유 | 인계 |
| --- | --- | --- | --- | --- | --- | --- |
| 01 V4 | crossing +0.13 | 신규 진입 | gust · 0.17 | ui2-rest → tavernSpatialCue | 승인 · 넘김 소급 금지 | — |
| 짐말 방울 | 첫 저녁 | 이야기 시각 | bell-shake-2/bell-shake-1, bell-walk-1/bell-walk-2/bell-walk-3 | two-evenings · road-home → pack-bell | 울린 자리의 거리와 방향으로 감쇠 · 넘긴 시간은 소급하지 않음 | — |
| 짐말 방울 | 그 밤 | 이야기 시각 | bell-walk-1/bell-walk-2/bell-walk-3, bell-shake-2/bell-shake-1, far-toll, gust, bell-tug-1/bell-tug-3/bell-tug-2 | two-evenings · road-home → pack-bell | 울린 자리의 거리와 방향으로 감쇠 · 넘긴 시간은 소급하지 않음 | — |
| 짐말 방울 | 이튿날 저녁 | 이야기 시각 | bell-tug-1/bell-tug-3/bell-tug-2 | two-evenings · road-home → pack-bell | 울린 자리의 거리와 방향으로 감쇠 · 넘긴 시간은 소급하지 않음 | — |
| 짐말 방울 | 고갯길에서 부른 뒤 | 이야기 시각 | bell-tug-1/bell-tug-3/bell-tug-2, bell-shake-2/bell-shake-1 | two-evenings · road-home → pack-bell | 울린 자리의 거리와 방향으로 감쇠 · 넘긴 시간은 소급하지 않음 | — |
| 짐말 방울 | 02 첫 쉼터 | 이야기 시각 | bell-shake-2/bell-shake-1, bell-walk-1/bell-walk-2/bell-walk-3 | two-evenings · road-home → pack-bell | 울린 자리의 거리와 방향으로 감쇠 · 넘긴 시간은 소급하지 않음 | — |
| 01 주막 | 경계 → 전장 | 구간 | canopy, evening, fire → canopy | updateTavernAudio | 승인 · BGM 인계 보존 | — |
| DSS 나루 | 제스처 / 떠남 | 재생 중 | {"canopy":0.045,"river":0.04} | dss-player → createAmbientBed | 전환·숨김 정지 | — |
| 기후 | 비 | rain > 0 | synth:rain | world3d-view → createRainAmbience | 절차 생성 · 시점 전환 정지 | — |
| 01-1 | 1.events.cart | 정적 | — | cutscene-director · 2 beats | 수레 매복의 경계 | — |
| 01-5 | 1.events.more | 정적 | — | cutscene-director · 2 beats | 연출 결정 없음 | SFX-STORY |
| 01-2 | 1.events.witness | 연출 단발 | 6 synth:sodanBell | cutscene-director · 11 beats | 최초 진입 단발, 스킵·회고 억제 | — |
| 01-3 | 1.events.ridge | 정적 | — | cutscene-director · 2 beats | 연출 결정 없음 | SFX-STORY |
| 01-4 | 1.outro | 정적 | — | cutscene-director · 3 beats | 연출 결정 없음 | SFX-STORY |
| 02-1 | 2.story | 연출 단발 | 4 timber | cutscene-director · 4 beats | 최초 진입 단발, 스킵·회고 억제 | — |
| 02-2 | 2.outro | 정적 | — | cutscene-director · 5 beats | 상여 앞 묵념 | — |
| 03-1 | 3.story | 정적 | — | cutscene-director · 4 beats | 나루 대치 | — |
| 03-2 | interaction.ledger | 연출 단발 | 0 fold | cutscene-director · 3 beats | 최초 진입 단발, 스킵·회고 억제 | — |
| 04-1 | 4.story | 정적 | — | cutscene-director · 4 beats | 관문 문답 | — |
| 04-2 | 4.outro | 정적 | — | cutscene-director · 3 beats | 지붕과 실의 원경 | — |
| 05-1 | 5.story | 정적 | — | cutscene-director · 3 beats | 빈 수면 | — |
| 05-2 | interaction.ritual.currentWaterfall | 정적 | — | cutscene-director · 2 beats | 다음 방울 앞의 여백 | — |
| 05-3 | 5.events.bell | 연출 단발 | 0 synth:sodanBell | cutscene-director · 1 beats | 최초 진입 단발, 스킵·회고 억제 | — |
| 06-1 | 6.story | 연출 단발 | 2 scrape | cutscene-director · 3 beats | 최초 진입 단발, 스킵·회고 억제 | — |
| 06-2 | 6.outro | 정적 | — | cutscene-director · 3 beats | 호송 뒤 인사 | — |
| 07-1 | interaction.rescue.덕수 | 정적 | — | cutscene-director · 2 beats | 구조 문답 | — |
| 07-2 | interaction.rescue.월이 | 정적 | — | cutscene-director · 2 beats | 구조 문답 | — |
| 07-3 | interaction.rescue.칠복 | 정적 | — | cutscene-director · 2 beats | 구조 문답 | — |
| 08-1 | 8.story | 연출 단발 | 3 timber | cutscene-director · 3 beats | 최초 진입 단발, 스킵·회고 억제 | — |
| 08-M | stage8-bier-courtyard-v1 | 정적 | — | cutscene-director · 3 beats | 마당 대치 | — |
| 08-2 | 8.outro | 정적 | — | cutscene-director · 2 beats | 남은 자리 | — |
| 09-1 | 9.sodan-first-receiver | 정적 | — | cutscene-director · 6 beats | 받이진 사건이 방울 소유 | — |
| 09-2 | 9.outro | 정적 | — | cutscene-director · 7 beats | 성역 대화 | — |
| 10-1 | 10.story | 정적 | — | cutscene-director · 4 beats | 성역 대화 | — |
| 10-2a | 10.cooperation | 정적 | — | cutscene-director · 3 beats | 성역 대화 | — |
| 10-2b | 10.cooperationDefense | 정적 | — | cutscene-director · 4 beats | 성역 대화 | — |
| 10-3a | stage10-east-gate-retreat | 정적 | — | cutscene-director · 2 beats | 퇴각 전 정적 | — |
| 10-3b | 10.outro | 정적 | — | cutscene-director · 7 beats | 퇴각 중 대사 | — |
| 묵종 B | 12.beats.sign:a6e603d56a | 후속 보존 | mukjong-b | line / messageSound | 진입 1회, Continue·회고 억제 | — |
| 묵종 B | 18 rounds / keeper | 후속 보존 | mukjong-b | tone / keeper / pitch dialogue | 2 활성 라운드 단위, +5 반음 상한, 억제·duck 보존 | — |

## 공통·UI와 구형 경로 · 문자열 호출 위치는 발행 증거와 구별

| 대상 | 사건 / phase | 적용 | 현재 원천 · Recipe | 근거 | 진단 / 무음 사유 | 인계 |
| --- | --- | --- | --- | --- | --- | --- |
| AudioEngine | arrow | 호출 시 | bow_release / arrow | shared/engine/src/engine.ts | 일반 호출, 기예 scope에서는 Registry 우선 | — |
| AudioEngine | arrowhit | 호출 시 | bow_hit / arrowhit | shared/engine/src/engine.ts, shared/engine/src/skillMechanics.ts | 일반 호출, 기예 scope에서는 Registry 우선 | — |
| AudioEngine | bloodReady | 호출 시 | synth:bloodReady | 직접 리터럴 없음 | 간접 소비 | — |
| AudioEngine | bodyContact | 호출 시 | 전용 분기 | topview/src/world3d-combat.mjs | App.mount | — |
| AudioEngine | boom | 호출 시 | synth:boom | shared/engine/src/engine.ts, shared/runtime/main.js | 일반 호출, 기예 scope에서는 Registry 우선 | — |
| AudioEngine | break | 호출 시 | synth:break | shared/engine/src/engine.ts, shared/runtime/act4-events.js | 일반 호출, 기예 scope에서는 Registry 우선 | — |
| AudioEngine | ceramic | 호출 시 | synth:ceramic | shared/engine/src/skillMechanics.ts, topview/src/world3d-combat.mjs | 일반 호출, 기예 scope에서는 Registry 우선 | — |
| AudioEngine | charge | 호출 시 | synth:charge | 직접 리터럴 없음 | 대체용 · 직접 호출 없음 | — |
| AudioEngine | clatter | 호출 시 | enemy_clatter / clatter | 직접 리터럴 없음 | 대체용 · 직접 호출 없음 | — |
| AudioEngine | dialogue | 호출 시 | synth:dialogue | shared/runtime/rest-journey.js, shared/runtime/story.js, topview/src/maintenance.mjs | 일반 호출, 기예 scope에서는 Registry 우선 | — |
| AudioEngine | down | 호출 시 | synth:down | 직접 리터럴 없음 | 대체용 · 직접 호출 없음 | — |
| AudioEngine | field | 호출 시 | 전용 분기 | shared/engine/src/engine.ts | App.mount | — |
| AudioEngine | fire | 호출 시 | synth:fire | 직접 리터럴 없음 | 대체용 · 직접 호출 없음 | — |
| AudioEngine | focusReady | 호출 시 | synth:focusReady | 직접 리터럴 없음 | 간접 소비 | — |
| AudioEngine | heal | 호출 시 | synth:heal | shared/engine/src/engine.ts, shared/runtime/mission.js, shared/runtime/progression.js | 일반 호출, 기예 scope에서는 Registry 우선 | — |
| AudioEngine | hit | 호출 시 | enemy_hit / hit | shared/engine/src/engine.ts, shared/engine/src/totemBehavior.ts, shared/engine/src/warriorMechanics.ts | 일반 호출, 기예 scope에서는 Registry 우선 | — |
| AudioEngine | impact | 호출 시 | enemy_impact / impact | 직접 리터럴 없음 | 대체용 · 직접 호출 없음 | — |
| AudioEngine | jump | 호출 시 | step_jump / jump | topview/src/hpx-world.mjs | 일반 호출, 기예 scope에서는 Registry 우선 | — |
| AudioEngine | lose | 호출 시 | synth:lose | shared/runtime/main.js | 일반 호출, 기예 scope에서는 Registry 우선 | — |
| AudioEngine | meteor | 호출 시 | synth:meteor | shared/engine/src/engine.ts | 일반 호출, 기예 scope에서는 Registry 우선 | — |
| AudioEngine | mukjongKeeper | 호출 시 | 전용 분기 | shared/engine/src/keeperRitual.ts | App.mount | — |
| AudioEngine | playerSkill | 호출 시 | 전용 분기 | shared/engine/src/engine.ts | App.mount | — |
| AudioEngine | qiHit | 호출 시 | synth:qiHit | 직접 리터럴 없음 | 대체용 · 직접 호출 없음 | — |
| AudioEngine | qiRebound | 호출 시 | synth:qiRebound | shared/engine/src/keeperRitual.ts, shared/engine/src/skillMechanics.ts, shared/runtime/keeper-ritual.js | 일반 호출, 기예 scope에서는 Registry 우선 | — |
| AudioEngine | qiWave | 호출 시 | synth:qiWave | shared/engine/src/engine.ts, shared/engine/src/skillMechanics.ts | 일반 호출, 기예 scope에서는 Registry 우선 | — |
| AudioEngine | ricochet | 호출 시 | synth:ricochet | shared/engine/src/engine.ts, shared/runtime/act23-v4-act2-scenes.js, shared/runtime/act23-v4-act2.js, shared/runtime/act23-v4-reviewed16.js, shared/runtime/act23-v4-reviewed18.js | 일반 호출, 기예 scope에서는 Registry 우선 | — |
| AudioEngine | sightReady | 호출 시 | synth:sightReady | 직접 리터럴 없음 | 간접 소비 | — |
| AudioEngine | sodanBell | 호출 시 | synth:sodanBell | 직접 리터럴 없음 | 간접 소비 | — |
| AudioEngine | spiritCast | 호출 시 | synth:spiritCast | shared/engine/src/engine.ts | 일반 호출, 기예 scope에서는 Registry 우선 | — |
| AudioEngine | spiritImpact | 호출 시 | synth:spiritImpact | shared/engine/src/engine.ts | 일반 호출, 기예 scope에서는 Registry 우선 | — |
| AudioEngine | spiritSummon | 호출 시 | synth:spiritSummon | shared/engine/src/engine.ts, shared/engine/src/occultMechanics.ts, shared/engine/src/returningWraith.ts | 일반 호출, 기예 scope에서는 Registry 우선 | — |
| AudioEngine | split | 호출 시 | synth:split | shared/engine/src/engine.ts, shared/engine/src/skillMechanics.ts, topview/src/world3d-combat.mjs | 간접 소비 | — |
| AudioEngine | sword | 호출 시 | sword_swing / sword | shared/engine/src/engine.ts, shared/engine/src/warriorMechanics.ts | 일반 호출, 기예 scope에서는 Registry 우선 | — |
| AudioEngine | turn | 호출 시 | synth:turn | shared/runtime/story.js | 일반 호출, 기예 scope에서는 Registry 우선 | — |
| AudioEngine | weightReady | 호출 시 | synth:weightReady | 직접 리터럴 없음 | 간접 소비 | — |
| AudioEngine | win | 호출 시 | synth:win | shared/runtime/main.js | 일반 호출, 기예 scope에서는 Registry 우선 | — |
| AudioEngine | wing | 호출 시 | enemy_wing / wing | 직접 리터럴 없음 | 대체용 · 직접 호출 없음 | — |
| 동적 호출 | shared/runtime/main.js ev.name | 조건 확인 | — | 호출부와 등록 대조 | field / contact / playerSkill / 묵종 분기 후 일반음 | — |
| 동적 호출 | shared/runtime/story-staging.js step.sound | 조건 확인 | — | 호출부와 등록 대조 | sodanBell · skip 억제 | — |
| 동적 호출 | topview/src/cutscene-director.mjs beat.sound | 조건 확인 | — | 호출부와 등록 대조 | 연출표의 방울 | — |
| 동적 호출 | topview/src/install.mjs stance.sound | 조건 확인 | — | 호출부와 등록 대조 | 태세 정의별 확인 | — |
| UI | turn | 신규 진입 | synth:turn | shared/runtime/story.js | 공통 신호 | — |
| UI | message | 신규 진입 | synth:dialogue | shared/runtime/rest-journey.js, shared/runtime/story.js, topview/src/maintenance.mjs | 공통 신호 | — |
| UI | supply | 신규 진입 | synth:heal | shared/engine/src/engine.ts, shared/runtime/mission.js, shared/runtime/progression.js | 공통 신호 | — |
| UI | level | 신규 진입 | synth:heal | shared/engine/src/engine.ts, shared/runtime/mission.js, shared/runtime/progression.js | 공통 신호 | — |
| UI | victory | 신규 진입 | synth:win | shared/runtime/main.js | 공통 신호 | — |
| UI | defeat | 신규 진입 | synth:lose | shared/runtime/main.js | 공통 신호 | — |
| UI | sound-test | 신규 진입 | synth:boom | shared/engine/src/engine.ts, shared/runtime/main.js | 공통 신호 | — |
| UI | click | 의도적 무음 | — | AudioEngine.play 즉시 반환 | 일반 클릭은 신호를 남기지 않음 | — |
| UI | equip | 실제 사건 | enemy_clatter · ×1.15 0.18s | 저장 결과 | 단발 · 일반 클릭 제외 | — |
| UI | reward | 실제 사건 | talisman · ×0.93 0.45s | 저장 결과 | 단발 · 일반 클릭 제외 | — |
| UI | warning | 실제 사건 | timber · ×1.29 0.12s | 저장 결과 | 단발 · 일반 클릭 제외 | — |
| UI | defend | 실제 사건 | timber · ×0.8 0.22s | 방어 진입 | 단발 · 일반 클릭 제외 | — |
| UI | pause / transition | 의도적 무음 | — | setPaused / stopAll | 잔류 루프 정리 우선 | — |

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
| talisman | shared/assets/sfx/foley-v1/talisman.mp3 | 5036 | 일회 | shared/assets/sfx/foley-v1/SOURCES.txt |
| pottery | shared/assets/sfx/foley-v1/pottery.mp3 | 5420 | 일회 | shared/assets/sfx/foley-v1/SOURCES.txt |
| timber | shared/assets/sfx/foley-v1/timber.mp3 | 2732 | 일회 | shared/assets/sfx/foley-v1/SOURCES.txt |
| shale | shared/assets/sfx/foley-v1/shale.mp3 | 4268 | 일회 | shared/assets/sfx/foley-v1/SOURCES.txt |
| slosh | shared/assets/sfx/foley-v1/slosh.mp3 | 4076 | 일회 | shared/assets/sfx/foley-v1/SOURCES.txt |
| scrape | shared/assets/sfx/foley-v1/scrape.mp3 | 5804 | 일회 | shared/assets/sfx/foley-v1/SOURCES.txt |
| fold | shared/assets/sfx/foley-v1/fold.mp3 | 3308 | 일회 | shared/assets/sfx/foley-v1/SOURCES.txt |
| draft | shared/assets/sfx/foley-v1/draft.mp3 | 15020 | loop | shared/assets/sfx/foley-v1/SOURCES.txt |
| gasp | shared/assets/sfx/foley-v1/gasp.mp3 | 4844 | 일회 | shared/assets/sfx/foley-v1/SOURCES.txt |
| snarl | shared/assets/sfx/foley-v1/snarl.mp3 | 5612 | 일회 | shared/assets/sfx/foley-v1/SOURCES.txt |
| grunt | shared/assets/sfx/foley-v1/grunt.mp3 | 7532 | 일회 | shared/assets/sfx/foley-v1/SOURCES.txt |
| croak | shared/assets/sfx/foley-v1/croak.mp3 | 5612 | 일회 | shared/assets/sfx/foley-v1/SOURCES.txt |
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
| songbird | topview/assets/sound/yeonmok/songbird.mp3 | 23084 | 일회 | topview/assets/sound/yeonmok/SOURCES.md |
| cascade | topview/assets/sound/yeonmok/cascade.mp3 | 48236 | loop | topview/assets/sound/yeonmok/SOURCES.md |
| river | topview/assets/sound/yeonmok/river.mp3 | 186272 | loop | topview/assets/sound/yeonmok/SOURCES.md |
| bell-walk-1 | topview/assets/sound/yeonmok/bell-walk-1.mp3 | 20205 | 일회 | topview/assets/sound/yeonmok/SOURCES.md |
| bell-walk-2 | topview/assets/sound/yeonmok/bell-walk-2.mp3 | 12717 | 일회 | topview/assets/sound/yeonmok/SOURCES.md |
| bell-walk-3 | topview/assets/sound/yeonmok/bell-walk-3.mp3 | 26349 | 일회 | topview/assets/sound/yeonmok/SOURCES.md |
| bell-tug-1 | topview/assets/sound/yeonmok/bell-tug-1.mp3 | 9645 | 일회 | topview/assets/sound/yeonmok/SOURCES.md |
| bell-tug-3 | topview/assets/sound/yeonmok/bell-tug-3.mp3 | 11949 | 일회 | topview/assets/sound/yeonmok/SOURCES.md |
| bell-tug-2 | topview/assets/sound/yeonmok/bell-tug-2.mp3 | 9837 | 일회 | topview/assets/sound/yeonmok/SOURCES.md |
| bell-shake-2 | topview/assets/sound/yeonmok/bell-shake-2.mp3 | 11757 | 일회 | topview/assets/sound/yeonmok/SOURCES.md |
| bell-shake-1 | topview/assets/sound/yeonmok/bell-shake-1.mp3 | 17709 | 일회 | topview/assets/sound/yeonmok/SOURCES.md |
| far-toll | topview/assets/sound/yeonmok/far-toll.mp3 | 52221 | 일회 | topview/assets/sound/yeonmok/SOURCES.md |
