# 혼로 SFX 운영 절차

[승인 기획](WORLD_3D_SOUND_DESIGN_NOTES.ko.md) · [실행 기록](WORLD_3D_SFX_PHASE2_PLAN.ko.md) · [검수 결과](WORLD_3D_SFX_PHASE2_REPORT.ko.md) · [커버리지](WORLD_3D_SFX_COVERAGE.ko.md) · [개발 목록](WORLD_3D_SFX_PHASE2_BACKLOG.ko.md)

## 한 사건을 추가하거나 바꿀 때

1. 실제 성공 사건과 종료 시점을 먼저 찾는다. 예측·미리보기·취소·구 저장에서 뒤늦은 발음은 금지한다. 기예는 Engine.skillSound → App.mount → AudioEngine.skills.event, 개체·패시브·장비는 fieldAudio.ts → Engine.fieldSound → skills.field, UI·장면은 skills.ui, 표면·몸체는 HPX receipt → worldBodyImpact / worldPairImpact → skills.contact, 일반음은 AudioEngine.play, 환경은 기존 장면의 환경 플레이어가 소유한다. 시연은 격리한다. 전투 RNG·판정·저장에 음향 상태를 쓰지 않는다.
2. 기존 원천부터 대조한다. `shared/build.mjs`의 skillAudioSources가 원천 폴더의 manifest와 고지 경로를 읽고 실제 배포 bank를 만든다. 동일 ID로 덮어쓰지 않는다. 원본/배포 파일, 저자·URL·상업 이용과 가공 가능 근거·귀속·가공 내역·필요한 loop 지점을 남긴다. 효과음 추가 기록은 [foley-v1](../../../shared/assets/sfx/foley-v1/SOURCES.txt), 연목과 강물·폭포·산새는 `topview/assets/sound/yeonmok/SOURCES.md`, 묵종은 별도 승인본·고지를 따른다.
3. `shared/engine/src/skillAudioMap.ts`에서 group으로 공용 규칙을 상속하고 필요한 phase만 override한다. 같은 단계의 대표 원천은 한 번 선언한다. quiet에는 실제 무음 이유를 적는다. GESTURES와 gesturePhase에 고유 동작을 적고 경지 1과 8, 낮은 충전과 완전 충전을 같은 조건으로 대조한다. 준비와 재생 모두 같은 규칙을 읽는다. 기본 rate가 반복 배율에 곱해지는지 확인한다. 경지·강도·물성은 resolver에서 제한한다. 합성은 기존 SYNTH_SFX와 캐시를 이용한다. BGM과 묵종 전용 재생 계약을 보존한다.
4. 공격의 단위가 다르면 cast, phase, target 또는 ordinal을 구분한다. 방울·호리병 폭발의 단일 본체, 같은 접촉의 35ms 묶음과 독립 반사를 구분한다. 루프는 승인된 시작에만 열고 갱신으로 재시작하지 않는다. 음성 상한은 기예 16, 계통 3, 방울·충전 각각 2, 전체 20이다. 환경 단발 4개와 기존 bed 제한을 따르고 감쇠 꼬리는 별개로 확인한다.
5. 환경은 ENVIRONMENT_SFX와 실제 장면 데이터에서 읽는다. 흐름이 있는 강은 7m 구역, 05는 CTE의 유효 낙수별 impacts를 한 번 모은다. 125ms마다 하나의 물소리를 조절한다. 의식창과 경계 밖 배수구를 빼고 공동·통과 동굴에서 반사 한 개만 사용한다. 스피커 방향은 화면 오른쪽 벡터, 거리는 시점 중심 기준이다. 캐시 완료는 재생을 예약하지 않는다. 정지·교체·숨김·조작 취소를 검증한다.
6. 캠페인 목표의 혼의 인도·전환음은 유형에서 생성한 공개 목표 변화와 `fieldAudio.ts`의 공용 음원 레시피가 연결한다. 음원 ID를 장별로 추가할 필요가 없다. 캠페인 CLI·정식 빌드는 다섯 전이의 은행 참조를 검사한다. 준비는 공용 파티 캐시를 쓰고, 단발 한 음성을 우선순위가 낮은 채널에서 재생한다. 대사·조준·무음과 반복 종료는 `cte-quest-feedback`, `skill-audio` 회귀와 실제 페이지에서 확인한다.

## 생성과 검토

루트에서 Node 24와 루트·game 의존성을 준비한다. 원천 bank·배포 패킷이 바뀌면 기존 제작/발행 절차에 맞게 먼저 동기화한다. 생성물만 직접 고치지 않는다.

```sh
npm run audit:sfx
npm run audit:sfx -- --check
npm run typecheck
node --test --test-concurrency=2 topview/tests/{sfx-registry,sfx-field,sfx-environment,skill-audio,full3d-skill-effects,story-live-entry}.test.mjs
```

- inventory는 46개 기예·공통 파일을 원천과 현행 공개 그래프의 해시까지 대조한다. 나머지 녹음과 합성은 파일/정의·전용 소비자를 별도로 확인한다. 권리 적합성 자체는 고지를 읽어 판단한다. 등록 누락/충돌, 미지의 참조, 준비 누락, 모순되는 의도적 무음, 정의 누락, 고아 파일은 원천에서 해결한다.
- 기예별 cast·phase·state 발행 입력은 `tools/sfx/skill-cues.json`의 회귀 표본으로 재생 제어와 등록 누락을 대조한다. 발행 자체는 `probe.mjs`의 3D 장면·조건 주입과 SFX-OBS의 실제 입력·타격·피격·종료로 확인한다. 표본을 현재 엔진 실측으로 간주하지 않는다. 자동 공격과 기본 공격을 구분한다.
- 표의 공유군은 경지 4·강도 0.5에서 원천·gain·EQ·rate·꼬리의 일치를 비교한다. 표준 입력에서 같아도 실제 물성·변주로 달라질 수 있다. 공유군 자체가 결함 수를 뜻하지 않는다. 발동 조건, 무음, 고유 위상, 동적 소비자는 별도로 판정한다.
- review.mjs는 발행과 시작/제어 또는 같은 본체의 선행 재생을 확인한다. required의 동작 기대값, 장면별 정적 사유, 지역·수계 입력과 실제 경로도 대조한다. 정의 오류는 생성 자체를 중단한다. 미해결 행은 관련 작업을 다시 열며 --check는 누락·생성물 불일치·현행 미해결 중 하나라도 있으면 실패한다. P3 후속 막은 별도다.
- 신규 기예·개체·장·장비는 게임 정의에 추가한다. 기존 규칙으로 표현되지 않는 새 의미는 `tools/sfx`의 기대 사건·진단 분류와 전용 검사에 반영한다. needs.mjs는 작업의 목표·권리·수락 기준만 보조한다. 표에서 해당 작업 ID를 검색해 현재 원천과 대상 행을 확인한다. 새 연결을 구현한 뒤 실제 증거에 맞춰 판정을 갱신하고 두 생성물을 같은 커밋에 포함한다.
- 합성·일반 호출은 문자열 검색과 공통 resolver의 정적 대조도 포함한다. 변수, 상위 분기의 조기 반환, 동일 이름의 다른 사건, 일부 런타임 전용 시나리오는 추가 대조가 필요하다. 장 슬롯과 장 템플릿도 실제 출현 횟수로 해석하지 않는다.

## 발행과 비교

[AGENTS](../../../AGENTS.md)와 [발행 절차](../RELEASE_OPERATION_GUARD.md)를 따른다. 마지막 성공 발행의 native와 web을 보호한 뒤 최신 master 통합, 공식 빌드, 차이 검토, 비강제 반영, Pages 성공과 실제 변경·부팅을 확인한다.

로컬 공식 빌드를 정적 서버로 제공하고 Playwright와 Chromium이 있는 환경에서 아래 명령으로 동일 부하를 비교할 수 있다. 브라우저 실행 파일은 CHROMIUM으로 지정할 수 있다.

```sh
python tools/sfx/measure.py http://127.0.0.1:3191/ _local/sfx-review.wav
```

이 도구는 정식 코어와 공개 bank로 400개 사건을 실행한다. 측정 중 자동 활성화를 허용하므로 별도로 정식 루트에서 실제 입력 활성화를 검사한다. releasePeaks는 디코딩된 버퍼와 같은 플레이어를 오프라인 시계에 연결한 단독 발사 peak다. compound는 3초 동안 여러 기예·생물·폭포·동굴 반사를 겹치는 OfflineAudioContext 검사다. 인자 끝의 선택 WAV는 효과음 master .55의 압축기 전 신호다. fullScalePeak는 같은 결과에서 gain 1로 환산한다. 원천·가공본·실제 Recipe·앱 결과를 직접 듣고 분리와 여백을 재검토한다. 단말 출력 지연·최종 음압·장시간 발열·청감 수락은 별도다.
