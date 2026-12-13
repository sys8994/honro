# HONRO SFX 1.0 Phase 2 실행계획과 검수 기록

2026-12-13 · [설계](WORLD_3D_SOUND_DESIGN_NOTES.ko.md) · [전 단계](WORLD_3D_SFX_PHASE1_REPORT.ko.md) · [목록](WORLD_3D_SFX_PHASE2_BACKLOG.ko.md) · [사건표](WORLD_3D_SFX_COVERAGE.ko.md) · [SOP](WORLD_3D_SFX_SOP.ko.md)

a9e03ec 이후 최신 origin/master cdb623ea80ac1523de6802e6f993b9fa5da0d04f. 작업 브랜치 sfx-1-phase2. 기존 09·10 성역, 배우 접촉, 승인 활시위·방울·묵종, 01 연출, BGM·물리·판정·저장·전투 난수와 병행 작업 보호. 08장 기존 HPX 결함은 별건. 후속 막은 현재 실제 실행 경로만 검수한다.

## 완료 기준

매 단계에서 제작과 적용, 기술 검사 및 음원 대조, 실패 수정·재검사, 이 문서와 Git 갱신을 수행한다. 재개 시 마지막 기록·작업 트리와 원격 변경을 읽는다. 원본과 결과는 같은 조건에서 직접 비교하고 계측과 판단을 분리한다.

| 단계 | 범위와 종료 조건 |
| --- | --- |
| M0 | 현재 22개 필수 작업과 조건부 FUTURE, 기존 신호·자산·기준 성능 확인 |
| M1 | 원천·TARGET·BODY. 권리와 가공 기록, 단발 기본 rate, 공격과 대상/표면/몸체의 독립 처리, 동일 물성·진영 교체·접촉 중복 검사 |
| M2 | BOW·CHARGE·AIR·JAR·QI·STEEL·SPIRIT. 64종 실제 경지·발동·비행·피격·고유 위상, 승인 예외, 시작/중단/취소와 실제 결과음 비교 |
| M3 | FOE·LIFE·MOVE·STEP·PASS·GEAR·LEGACY. 실제 공격·반응·사망·이동·발동과 비발동, 수치 효과와 비용이 낮은 동시음 정책 확인 |
| M4 | BED·LOCAL·WATER·STORY·UI. 01~10 CTE 수계·지역·공간, 전환/정적과 의미 있는 성공 사건, 대화·종·설정·숨김 검사 |
| M5 | OBS와 전체 행. 정의·실제 발행·재생·대체 경로·무음 구별, 누락/충돌을 주입해 재개방 검증, 자동 생성 일치. 실전 복합음 청취·상한·peak·시간·버퍼·저작권 및 관련 회귀 확인 |
| M6 | 공식 문서, 병행 통합, 공식 빌드와 배포 보호, 비강제 master 반영, Pages 성공과 공개 부팅·해시·동작 확인. 실기 청감 인계 |

## 실행 기록

### M0 착수

Phase 1 기준 1,012행에 229개 활성 사건과 격리 관측 178개, 개별 제어 170개가 있다. 현재 event 단발은 반복 비율만 쓴다. contact는 일부 표면만 분기하며 charge는 두 종류, flight는 두 ID, 09·10은 최신 성역 프로필이 이미 있다. 고정 인계 라벨과 현재 상태를 분리해야 한다. 원천은 shared/build.mjs, 재생은 기존 SkillAudioPlayer, 환경은 ui2-rest-audio를 유지한다.
