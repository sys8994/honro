# 혼로 SKILL-Q2 · Full 3D 기예 검수

기획 2ce9b579, 기준 master c63505586. UI-1과 VFX-5가 포함된 운영 계통에서 분리하고, 작업 중 추가된 2막 기획 문서의 master 1a7ff89b을 통합했다. 검수 런타임은 aa0caf20이다. [기획서](https://github.com/sys8994/honro/blob/dfe391b1da2ee1651ea3f74844f3c9b3a1d68acf/game/docs/topview/WORLD_3D_SKILL_Q2_PLAN.ko.md) · [인게임 검수 자료](../../../topview/evidence/skill-q2/README.md)

## 우선 결함과 조치

- **오방봉진**은 48인·활성 진목 네 개에서 물리 두 스텝마다 차폐 검사를 752회 호출했다. 대기 중에는 작은 발동점, 활성 중에는 1.96m 경계 안 후보와 직전 내부 멤버만 상세 검사한다. 위치·높이·지형이 같은 대상의 월드 위치와 차폐 결과를 재사용한다. 실제 외곽 이탈과 층·차폐 변경을 구분하고, 실제 XY에서 진목 중심으로 밀어낸다. 최초 타격·이동 예산·경계 피해의 장부, 3.5m 기벽, 보스·고정 대상 예외와 설치 수명 2~9턴을 보존했다.
- **근접 검술**은 시전자의 발 위치부터 2m까지 실제 피격체와 sector가 함께 겹치는 지점을 찾고 해당 지점까지의 차폐를 검사한다. 평참·사생참·횡참·회신참·연참의 지상, 낮은 공중, 피격체가 2m에 걸치는 공중, 완전 초과를 각각 비교한 20건에서 예상 대상과 실제 피해가 일치했다. 응수세의 실반격도 같은 판정 경로를 사용한다.
- **예상 피격**은 복제 엔진이 비행 몬스터의 옛 레코드를 정규화한 뒤의 HP를 기준으로 삼는다. 정규화 차이가 공중의 노란 표시로 나타나던 오류를 제거했다. 화호의 지상·낮은 공중·경계 밖 통상 비행·높은 비행·방호 5건에서 실제 HP·방호와 표시가 일치했다. 구형 폭발은 XYZ 도달과 실제 차폐를 쓰고, 반탄·사면·근접·낙뢰는 이미 가진 공간 계약을 유지했다. 혼령탄이 실제 몸체에 접촉하고도 기존 XY 중심 거리 때문에 피해가 빠지던 경로를 함께 수정했다. 산개·칠성추혼·연폭호·원혼비의 파생타는 조건부로 안내한다. 조준에서 3D 탄도와 실제 확정 피해 및 방호 감소를 같은 엔진으로 계산한다.
- **먹귀**는 실제 XYZ와 지원면에서 포획 판정을 한다. 8경지에서 두 적을 포획하고 같은 반경의 보스와 높은 비행 표적, 반경 밖 표적을 제외했다. 저장 스냅샷 복원 뒤 포획 ID와 원래 지지면을 확인했다. 실제 후속 혼령탄으로 먹귀와 두 포획 대상 각각에 HP 36 감소를 기록했다. 포획 중 두 표적이 화면에서도 사라진다. 만료 시 서로 겹치지 않는 지지면에 두 생존자를 방출했다. 파괴 표본에서는 먹귀에게 남은 HP 7만큼만 두 표적에 전달하고 한 번 방출했다.
- **결과 감상**은 허공터의 평사·화호·연폭호·천뢰호·회신참에서 확인했다. 현재 방식은 약 0.125초의 정착에 기존 review 1.875초를 연결한다. 비행과 후속 폭발이 끝난 뒤에만 감상 단계로 전환하며, 전환 전후의 선택 배우를 기록했다. 격리 시연은 마지막 효과 뒤 자체 반복 간격을 사용한다. [공중·방호·먹귀·시간 원본](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/priority.json)

## 진목 문양과 화염

파진목의 갈라진 붓획, 유인진목의 안쪽 소용돌이, 축지진목의 짝문, 회생진목의 네 잎, 오방봉진의 중심과 사방 표식을 실제 지지면에 표시한다. 작은 발동점과 실제 범위의 밝기를 다르게 표시한다. 활성 오방진의 바깥 경계는 옅은 상단 기선과 세로 획으로 나타낸다. 설치 좌표·지형·범위가 같은 정지 상태는 면 표본을 재사용한다.

불꽃 자락은 바깥 폭 계수 .65~.89와 중심 .93을 적용했다. 끝을 더 좁히고 자락별 최대 46ms의 시차와 끝부터 사그라드는 움직임을 적용했다. 같은 구도의 연속 프레임에서 중간 면의 비중이 줄고 열린 자락의 끝이 더 읽히는 것을 확인했다. 최대 alpha .66과 기존 불씨·연무의 흐름, 지면·벽·공중의 공용 자산, VFX-5 경지 성장은 유지했다. 화호의 기존 XY 감쇠를 실제 거리로 고치면서 동일 비교 화면에서 실제 피해 46→59가 관찰됐다. [전후 비교](../../../topview/evidence/skill-q2/README.md#화염과-진목)

## 오방봉진 성능

Radeon 780M D3D11, 동일 연목 허공터 장면·DPR 1이다. 네 개 부하는 정상 발사로 만든 설치 기록을 서로 다른 실제 지지 위치에 배치했다. 각 조건 159개 프레임에서 물리 두 스텝과 렌더 제출의 CPU 시간을 각각 계측했다. 호출 수는 프레임 중앙값이다.

| 조건 | 물리 p95 ms | 프레임 p95 ms | 렌더 제출 p95 ms | 차폐 | 렌더 지원면 | 25ms 초과 프레임 |
|---|---:|---:|---:|---:|---:|---:|
| 7인 · 없음 | 0.2 → 0.2 | 16.8 → 16.7 | 4.4 → 4.9 | 0 → 0 | 58 → 58 | 2 → 2 |
| 7인 · 대기 | 2.3 → 0.2 | 16.8 → 16.7 | 4.2 → 5.1 | 12 → 0 | 135 → 58 | 2 → 2 |
| 7인 · 활성 | 3.7 → 0.2 | 16.7 → 16.8 | 3.8 → 5.1 | 24 → 0 | 135 → 58 | 2 → 2 |
| 7인 · 이탈·만료 | 3.6 → 0.2 | 16.8 → 16.8 | 5.8 → 5.5 | 24 → 0 | 135 → 58 | 3 → 5 |
| 7인 · 활성 네 개 | 6.6 → 0.3 | 16.8 → 16.8 | 4.8 → 5.4 | 96 → 0 | 367 → 59 | 2 → 2 |
| 24인 · 없음 | 0.2 → 0.2 | 16.8 → 16.8 | 5.7 → 5.6 | 0 → 0 | 92 → 92 | 2 → 2 |
| 24인 · 대기 | 4.1 → 0.2 | 16.8 → 16.8 | 3.7 → 6 | 46 → 0 | 169 → 92 | 2 → 2 |
| 24인 · 활성 | 6.8 → 0.2 | 16.8 → 16.8 | 4.3 → 5.6 | 92 → 0 | 169 → 92 | 2 → 2 |
| 24인 · 이탈·만료 | 6.5 → 0.2 | 16.8 → 16.8 | 5.7 → 5.6 | 92 → 0 | 169 → 92 | 2 → 2 |
| 24인 · 활성 네 개 | 41.3 → 0.3 | 50.1 → 16.7 | 4 → 6.2 | 368 → 0 | 401 → 93 | 157 → 2 |
| 48인 · 없음 | 0.2 → 0.2 | 16.7 → 16.7 | 6.4 → 6.5 | 0 → 0 | 140 → 140 | 1 → 2 |
| 48인 · 대기 | 6.5 → 0.2 | 16.8 → 16.7 | 4.4 → 6.2 | 94 → 0 | 217 → 140 | 2 → 1 |
| 48인 · 활성 | 20.9 → 0.3 | 33.4 → 16.8 | 8.3 → 6.2 | 188 → 0 | 217 → 140 | 60 → 2 |
| 48인 · 이탈·만료 | 19.9 → 0.3 | 33.4 → 16.8 | 8.3 → 7 | 188 → 0 | 217 → 140 | 38 → 2 |
| 48인 · 활성 네 개 | 75.8 → 0.4 | 83.4 → 16.8 | 6.6 → 7.1 | 752 → 0 | 449 → 141 | 159 → 2 |

48인·진목 네 개의 최대 씬 드로는 84→84였다. 촬영한 정지 구간에서는 오방진이 추가한 차폐와 바닥 지원면 질의가 제거됐다. 실제 이동 및 경계 프레임의 최대 호출과 48인·8경지 연폭·천뢰·혼령 GPU 표본을 JSON에 남겼다. [성능 원본 및 피크 VFX](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/performance.json)

## 64개 액티브의 대표 실제 동작

기본기 4개와 성장 기예 60개의 1·8경지, 총 124개를 실제 격리 Full 3D 전투에서 실행했다. 표의 피해 횟수는 적 대상의 확정 HP 이벤트다. 축지·회생·호혼령은 이동·회복·방호가 성공 조건이다. 먹귀가 포획 대상에게 나눠 준 HP 감소는 별도 실제 HP로 판정했다. 각 실행의 경지·소비·상태·궤적·실제 피해·저장 격리 여부와 64종 미리보기 화면을 함께 남겼다. [전투 JSON](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/audit.json) · [124행 CSV](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/audit.csv)

| ID | 실제로 확인한 주요 결과 | 1경지 피해 / 결과 | 8경지 피해 / 결과 | 화면 |
|---|---|---:|---:|---|
| A01 | 직접 명중과 실제 화살 부착 | 1 / PASS | 기본기 | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/A01.jpg) |
| A02 | 한 화살이 일렬 표적을 관통 | 2 / PASS | 5 / PASS | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/A02.jpg) |
| A03 | 접촉 뒤 다른 표적으로 연쇄 | 2 / PASS | 3 / PASS | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/A03.jpg) |
| A04 | 정상 충전 발사에서 산개탄과 실제 명중 | 1 / PASS | 2 / PASS | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/A04.jpg) |
| A05 | 실제 피해와 표적 밀침 | 1 / PASS | 1 / PASS | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/A05.jpg) |
| A06 | 실제 명중과 기력 회수 이펙트 | 1 / PASS | 1 / PASS | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/A06.jpg) |
| A07 | 쇄암시 중심 타격과 실제 부착 | 1 / PASS | 1 / PASS | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/A07.jpg) |
| A08 | 철화 파편의 분출 및 피해 | 4 / PASS | 5 / PASS | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/A08.jpg) |
| A09 | 고각 이동과 실제 직격 | 1 / PASS | 1 / PASS | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/A09.jpg) |
| A10 | 정심 상태 뒤 실제 강화 화살 | 1 / PASS | 1 / PASS | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/A10.jpg) |
| A11 | 큰 낙차와 실제 단일 타격 | 1 / PASS | 1 / PASS | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/A11.jpg) |
| A12 | 실제 귀환 궤적과 피해 | 1 / PASS | 1 / PASS | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/A12.jpg) |
| A13 | 추혼시의 실제 추적 타격 | 1 / PASS | 1 / PASS | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/A13.jpg) |
| A14 | 멀리서 실제 급소시 명중 | 1 / PASS | 1 / PASS | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/A14.jpg) |
| A15 | 모탄 1·자탄 7, 다대상 피해 | 4 / PASS | 4 / PASS | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/A15.jpg) |
| A99 | 절명시 장거리 명중 | 1 / PASS | 1 / PASS | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/A99.jpg) |
| M01 | 압축파 실제 직격 | 1 / PASS | 기본기 | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/M01.jpg) |
| M02 | 빙호 반사·수동 기폭 및 감속 | 2 / PASS | 3 / PASS | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/M02.jpg) |
| M03 | 구면 파면의 실제 명중 | 1 / PASS | 1 / PASS | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/M03.jpg) |
| M04 | 착탄에서 실제 뇌호 방전 | 5 / PASS | 5 / PASS | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/M04.jpg) |
| M05 | 천뢰호의 다대상 수직 타격 | 3 / PASS | 3 / PASS | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/M05.jpg) |
| M06 | 구형 화염 폭발 및 실제 HP 감소 | 3 / PASS | 3 / PASS | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/M06.jpg) |
| M07 | 진목 설치·적 턴 접근·파진 피해 | 1 / PASS | 1 / PASS | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/M07.jpg) |
| M08 | 접근과 접촉 피해·이동 종료 | 1 / PASS | 1 / PASS | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/M08.jpg) |
| M09 | 연결된 쌍 진목으로 실제 축지 | 0 / PASS | 0 / PASS | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/M09.jpg) |
| M10 | 실제 부상 동행의 체력·기력 회복 | 0 / PASS | 0 / PASS | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/M10.jpg) |
| M11 | 벽 반사·실제 왕복 피해, 8경지 중첩 표적에 두 번 타격 | 3 / PASS | 4 / PASS | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/M11.jpg) |
| M12 | 사면체 유효 모서리·면 타격과 바깥 제외 | 3 / PASS | 3 / PASS | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/M12.jpg) |
| M13 | 연속 실제 착탄과 피해 | 5 / PASS | 8 / PASS | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/M13.jpg) |
| M14 | 둥근 띠가 중앙을 비우고 타격 | 1 / PASS | 1 / PASS | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/M14.jpg) |
| M15 | 팔괘 기벽과 높은 표적 제외 | 2 / PASS | 2 / PASS | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/M15.jpg) |
| M99 | 접근 후 활성화·감속·실제 경계 타격 | 3 / PASS | 3 / PASS | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/M99.jpg) |
| O01 | 혼령탄 비행과 직접 명중 | 1 / PASS | 기본기 | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/O01.jpg) |
| O02 | 투과령의 교전 표적 피해 | 1 / PASS | 1 / PASS | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/O02.jpg) |
| O03 | 원혼비 7기와 실제 피해 | 3 / PASS | 3 / PASS | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/O03.jpg) |
| O04 | 황천창의 실제 피해 | 1 / PASS | 1 / PASS | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/O04.jpg) |
| O05 | 돌아오는 혼령의 피해 | 3 / PASS | 3 / PASS | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/O05.jpg) |
| O06 | 쇠약의 실제 상태와 피해 | 1 / PASS | 1 / PASS | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/O06.jpg) |
| O07 | 증오의 실제 상태와 피해 | 1 / PASS | 1 / PASS | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/O07.jpg) |
| O08 | 혼령의 현형·후속 탄 | 2 / PASS | 2 / PASS | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/O08.jpg) |
| O09 | 포획 사역과 표적의 실제 후속 공격 | 2 / PASS | 2 / PASS | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/O09.jpg) |
| O10 | 지박 상태·후속 혼령탄 | 4 / PASS | 4 / PASS | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/O10.jpg) |
| O11 | 배회령 소환 후 추적·공격 | 1 / PASS | 1 / PASS | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/O11.jpg) |
| O12 | 등불귀의 실제 경지별 추적 공격 | 1 / PASS | 2 / PASS | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/O12.jpg) |
| O13 | 호혼령의 실제 회복과 아군 방호 | 0 / PASS | 0 / PASS | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/O13.jpg) |
| O14 | 먹귀 실제 포획·HP 전달·만료 방출 | 0 / PASS | 0 / PASS | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/O14.jpg) |
| O15 | 반향령과 본체의 교차 공격 | 2 / PASS | 2 / PASS | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/O15.jpg) |
| O16 | 만혼귀결의 실제 자혼령 수와 귀결 피해 | 20 / PASS | 29 / PASS | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/O16.jpg) |
| S00 | 평참 실피격 | 2 / PASS | 기본기 | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/S00.jpg) |
| S01 | 도약 후 실제 착지 타격 | 1 / PASS | 1 / PASS | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/S01.jpg) |
| S02 | 사생참 체력 소비와 적 HP 감소 | 2 / PASS | 2 / PASS | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/S02.jpg) |
| S03 | 횡참 sector 타격 | 1 / PASS | 1 / PASS | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/S03.jpg) |
| S04 | 수동 급강하와 착지 피해 | 1 / PASS | 1 / PASS | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/S04.jpg) |
| S05 | 회전 한 번으로 주위 세 표적 타격 | 3 / PASS | 3 / PASS | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/S05.jpg) |
| S06 | 이동 경로 회전 베기와 착지 | 3 / PASS | 3 / PASS | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/S06.jpg) |
| S07 | 실제 연속 베기 | 2 / PASS | 2 / PASS | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/S07.jpg) |
| S08 | 적 공격 수신·응수세 반격 | 1 / PASS | 1 / PASS | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/S08.jpg) |
| S09 | 반달 검기의 실제 비행과 피해 | 1 / PASS | 1 / PASS | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/S09.jpg) |
| S10 | 실제 견인 이동 및 검기의 타격 | 2 / PASS | 2 / PASS | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/S10.jpg) |
| S11 | 검기의 실제 관통 | 3 / PASS | 3 / PASS | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/S11.jpg) |
| S12 | 여러 공전 검기의 실제 타격 | 3 / PASS | 8 / PASS | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/S12.jpg) |
| S13 | 파진연격 착지 뒤 실제 평참 후속 | 3 / PASS | 3 / PASS | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/S13.jpg) |
| S14 | 검압 실제 종점 피해 | 2 / PASS | 2 / PASS | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/S14.jpg) |
| S15 | 지면 돌격과 타격·착지 | 1 / PASS | 1 / PASS | [보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/preview/S15.jpg) |

## 교차 검수와 한계

- 레지스트리의 패시브 20개와 고유 장비 32개를 경지별 수치와 적용 기예에 연결했다. 실제 장비 조합은 기존 SKILL-Q의 해당 기능 사례를 재실행했다. 모든 장비와 패시브의 개별 양성·음성 실전 조합을 반복 실행한 수치는 아니다. [등록 값](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/registry.json) · [SKILL-Q·장비 판정](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/legacy-skill-q.json)
- 48인·8경지에서 모든 파생탄을 실제 조준마다 다시 계산한 시안은 300ms 이상의 지연을 만들어 제외했다. 실제 대표 궤적의 확정 피해·방호만 노란색으로 표시하고, 기폭·유도·다중 후속탄은 조건부 문구를 표시한다. 먼 후보를 먼저 제외한 최종 방식의 비용을 별도로 남겼다. 단기 조준 표본의 개선과 전체 모바일 장치 지연을 구분한다. [조준 원본 6개 기예](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/aim.json)
- 공중·방호·감상·먹귀 집중 검사 31건, 기존 SKILL-Q·장비 24건, XY 4건을 확인했다. Python 브라우저 검사는 독립 테스트 컨텍스트에서 수행했다. 단계별 64개 표는 각 기예의 대표 양성 및 표에 명시한 경계 결과를 기록한다. 장마다 달라지는 지형과 모든 장비 조합, 장시간 실기 성능·발열은 미측정이다.

- 기본 캠페인 로더로 독립 연목 전투에 들어가 데스크톱 이동과 마우스 발사, 390×844 세로 터치 충전·발사를 확인했다. 둘 다 실전의 감상 상태를 기록했다. 타이틀의 이어하기에서 저장한 감상의 남은 시간과 발사 번호를 그대로 복원했다. [감상 저장·재개](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/campaign-review-save.json) 5장 물길과 10장 동굴은 기존 캠페인 지도와 실제 3D 장면을 열었다. 일반 타이틀에서 쉼터를 거쳐 들어가는 자동 검사의 첫 표본은 쉼터에서 시간 초과했다. [연목 입력과 감상](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/campaign-1.json) · [5장 물길](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/campaign/05.jpg) · [10장 동굴](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/skill-q2/campaign/10.jpg)

## 재현

당시 체크아웃과 구판 URL에서 실행한 명령이다. [우선순위 검수 원본](https://github.com/sys8994/honro/blob/dfe391b1da2ee1651ea3f74844f3c9b3a1d68acf/topview/tests/world3d-skill-q2-priority.py) · [설치 기예 계측 원본](https://github.com/sys8994/honro/blob/dfe391b1da2ee1651ea3f74844f3c9b3a1d68acf/topview/tests/world3d-stake-profile.py). 정식 진입에서 사용하는 검사 대상은 [기예 정본](WORLD_3D_SKILL_REDESIGN.ko.md)이다.

```powershell
python topview/tests/world3d-skill-q2-audit.py --port 49881 --out _local/skill-q2-audit --capture
python topview/tests/world3d-skill-q2-priority.py --port 49881 --out _local/skill-q2-priority
python topview/tests/world3d-stake-profile.py --port 49881 --out _local/skill-q2-profile
```
