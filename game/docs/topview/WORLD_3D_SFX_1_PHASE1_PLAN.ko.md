# SFX 1.0 Phase 1 실행계획 및 작업 기록

[승인 기획 §1.0.5](WORLD_3D_SOUND_DESIGN_NOTES.ko.md) · [정본 색인](../INDEX.md) · [기술 검수](../../../AGENTS.md) · [발행](../RELEASE_OPERATION_GUARD.md)

FEWER SOURCES, RICHER SOUNDS. 승인 d8f46d7 / 0b4123d. 착수 2026-12-13, origin/master fe446955cc7e041e0954a3fe153c0cb0c068ba05. 조사 도중 반영된 휘겸 돌격의 20 J/kg 공제와 피해 배율은 피해 계산만 소유한다. 소리는 감면 전 확정 접촉을 읽는다.

## 진행 방법

각 단계에서 구현 → 관련 검사 → 실패 원인 수정과 재검사 → 이 문서에 결과·한계·다음 작업 기록 → 일반 Git 커밋. 재개할 때 마지막 기록과 git status, 원격 변경부터 대조한다. 제작 원천과 정상 동작, 타 작업 변경, 발행 보호 자산을 보존한다. 일반·디버그 저장, 전투 RNG, 판정, HPX, BGM, 주막·출정, 묵종·방울·승인 활시위 계약 고정. 신규 원천과 전면 미술 튜닝은 Phase 2.

| 단계 | 작업 및 완료 기준 |
| --- | --- |
| M0 | 별도 작업공간에서 기준 SHA, 실제 소비 경로, 승인 자산, 기존 검사와 동시음·메모리·시간 기준 확보 |
| M1 | 실제 bank와 Asset/Recipe/Event Registry 연결. 사전 준비와 재생이 같은 규칙을 사용하고 기존 계약 검사 통과 |
| M2 | 절명·강궁·곡사 및 개별 override, 실제 경지·충전 독립 변화. 승인 예외와 중복 제한 검사 통과 |
| M3 | 확정 HPX 접촉·발 접지·비행 수명·CTE 지역음 연결. 허위 신호·중복·취소 후 잔류 없음 |
| M4 | 활성/후속 범위를 구별해 전수 대조, 행별 연결 근거 및 미검증·개발 필요 항목 생성, 재생성 일치와 음성 대조 검사 통과 |
| M5 | 영향 회귀, 성능 전후, 정식 Chromium decode/start/stop 및 오디오 표본 비교. 객관 결함 수정 |
| M6 | SOP·정본·결과·인계 동기화. 최신 원격 통합, 공식 빌드, 비강제 master 반영, Pages 성공·변경 바이트·부팅·대표 동작 확인 |

## 실행 기록

### M0 착수

기예는 Engine.skillSound → App.mount → AudioEngine.skills, 일반 사건은 AudioEngine.play, 환경은 ui2-rest-audio, 묵종은 전용 서사 소비자다. skillAudioData의 34개 배포 파일 471,718 B 외 묵종 B 1개, 연목 13개와 절차적 합성도 조사한다. 기예 scope가 일반 신호를 억제하고 worldBodyImpact가 hit→enemy_hit을 쓰며 장면 전환에서 projectiles 일괄 삭제도 발생한다. 정적 선언과 실제 발행·재생은 따로 검증한다. 기예·패시브·장비·개체·장 목록의 소유권은 현행 게임 정의에 둔다.

### M0 완료 · 기준 검증

Node 24.22.3, npm ci --ignore-scripts 및 npm --prefix game ci, typecheck 통과. audio-startup / skill-audio / full3d-combat-fix / balance-area-rush-20261213 / hpx-contact-regression / full3d-skill-save에서 최초 61 통과, 1 실패. 깨끗한 작업공간에서 묵종 검사가 출력 폴더를 생성하지 않아 ENOENT. mkdir 추가 후 해당 검사 재실행 통과. 기존 검증식 그대로 유지.

Chromium 44.1 kHz에서 배포 core와 실제 bank, A01·A14·A05·A09·A11·A15·M11·M13·O01·S00 10회씩 묶어 40회 반복, 묶음마다 stopAll 및 28ms 대기. 요청/decode 각 21, PCM 2,441,252 B, 시작/정지 400/400, drop/잔류 0/0, 호출 평균 48μs, p95 200μs. 짧은 호출의 타이머 양자화에 유의. 다음 M1.

### M1 완료 · 공통 재생 정본

skillAudioSources와 기존 파일/권리 고지를 함께 소비하고 배포 데이터 포맷은 유지했다. PLAYER_SKILL_AUDIO.events → SFX_RECIPES를 준비와 실제 이벤트가 공유한다. 승인 충전과 합성 원천도 코드에서 노출한다. 격리 시연 64+20종을 관측해 기존 O10 지박령·O15 반향령 소환 표본의 사전 준비 누락을 수정했다. 검술은 실제 swing, 진목은 설치·발동 시점에 발음한다. 공통 파일을 쓰는 별개 단계와 한 번만 울리는 사건을 구별했다. typecheck, audio-startup, skill-audio 통과. 64/64 등록 및 29개 기예 파일 참조, 전체 34개 배포 원천 확인. 다음 M2.

### M2 완료 · 대표 변주

동일 .95 승인 발사 원천에 계통별 단일 필터와 꼬리, A14·A05·A07·A11 개별 조정. 경지 1/4/8은 중심 주파수·음색, 실제 충전 0/.5/1은 꼬리로 독립 전달한다. A05·A07 피격은 확정 속력/대상 차이를 읽고 A15만 실제 자탄 분열에 기존 split 합성을 쓴다. 우선순위와 기존 상한 적용. typecheck, skill-audio / full3d-combat-fix / full3d-skill-effects / full3d-skill-save / balance-area-rush 62건, 추가 실제 A05·A15, 27개 조합과 예측·거부 검사 2건 통과. 다음 M3.

### M3 완료 · 물리·공간·수명

HPX의 확정 static contact receipt에서 접근 속력(m/s), 재질·위치, 법선 충격량 기준 비에너지(J/kg)를 읽는다. 경계/미약한 접촉(<2)/예측을 제외하고 동일 접촉·55ms 동종 보정·중복 피해음 억제. 파산격 직접 착지는 기존 전용음이 소유하고 이후 낙하를 구분한다. 배우끼리의 피해는 기존 일반음 경로로 남겼다. 실제 발 접지 strike에 지면/접선 속력을 적용했다. A09/A11은 승인 loop를 고역 통과해 투사체당 최대 1개, 실제 발사에서만 시작하고 0.1초 단위로 속력을 갱신한다. 전장·취소·삭제·숨김 수명과 분리 저장을 검사했다.

05 CTE grotto.fallId → 낙수 10개 폭×낙차 가중 중심 한 곳으로 기존 river를 재사용. 시점 중심·화면 우측·동굴 경계에 따라 8Hz 보간, 해제 시 정지. 01/타이틀은 캐시 공유, 지연 시작 차단 및 전투 난수 분리. typecheck 통과. 최초 관련 85개 중 84 통과. 기준 fe44695에서 이미 12/7 승인 격퇴시 +30%인 27.144×0.5×30인데 hpx-body만 예전 313.2를 기대. 기예 정본 및 WORLD_3D_PLAY_FEEDBACK_20261207_REPORT와 대조해 정확한 식으로 수정, HPX 22건 및 전체 85건 재검사 통과. 다음 M4.
