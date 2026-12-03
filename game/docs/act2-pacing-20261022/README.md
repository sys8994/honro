# 2막 1·4·7·8장 진행 길이 개선

기준 master `f8cc1a823a328c46f103156e0c1ac79b6efff90d`, 브랜치 `fix/act2-pacing-20261022`. **master 통합·GitHub Pages 배포는 부모 담당**이다. AGENTS.md, 환경 스킬, STAGE_PRODUCTION_SOP, ENCOUNTER_PLACEMENT/ACCEPTANCE, 관련 BUGFIX_CONTEXT/BUG_LOG를 읽었다. 8·22·23장, 공통 렌더 성능, 디버그 엔딩은 수정하지 않았다.

## 설계 카드와 변경

| 장 | 보존한 이야기·전술 | 이번 변경 |
|---|---|---|
|11 / 2막1|두 혼매듭, 소단의 분리, 중앙 보호, 주민 생존, 혼 흔적. 다층 산지·고목 횡단·반사 사격턱·하부 회귀·동고지|서쪽 매듭의 국소 수비를 제압해 해체하면 같은 ID의 확인 단계로 이어진다. 다시 서쪽 전체를 소탕하지 않는다. 반복 역할10체와 의식터 중복 추격5체를 줄인다. 4라운드 보호 뒤 막힌 잔향 입장을 기다리지 않는다. 새 진입의 마지막 흔적을 같은 동쪽 능선 하부 초입 x11900/y8000으로 이동한다.|
|14 / 2막4|세 층의 주민, 장터/광물길/동능선 선택, 피난 다리와 등잔집 보호|상층 필수 제압10→출입로5체, 장터/하부 중층11→구조 접근로4체. 나머지 적과 다른 층 사격점은 남는다. 보호6→4라운드, 유한 방어 증원12→최대6체. 마지막은 주민/등잔집 주변 반경1050·수직차600 안의 위협만 요구한다.|
|17 / 2막7|작업장, 버팀목, 인양틀, 축 복구, 보호와 일지 자동 확보|작업장 필수 제압9→접근로7체. 보호5→3라운드, 방어 증원10→최대6체. 높은 사격턱과 원래50체 편성은 유지한다. 최신 master의 clear-lift/notes는 이미 자동 증거 단계이므로 전역 전멸 제거를 이번 성과로 주장하지 않는다.|
|18 / 2막8|담허 공명 억제4라운드·고정구 병렬, 쓸림면 확인, 대종의 안전 하강, 소단의 누출혼 분리, 종지기 비살상 제압|최종 clear-bell ID를 동쪽 **퇴로 표식** 주변 반경720·수직차500의 위협 확인으로 바꾼다. 지난 서쪽/종 아래/선택 상층 사격턱까지 돌아가지 않는다. 초기 편성·HP·4라운드 억제·8체 억제 증원·대종 물리/그림/하강은 그대로다.|

종을 울려 보호막을 깨는 사건으로 바꾸지 않았다. 지도 polygon, 충돌, 클래스 이동량, HP/공격력, 원경·환경·그림·장식은 보존한다. 14·17·18장은 **원래 배우 전원과 좌표**가 같다. 11장은 흔적 장식·마커·경로 끝만 같은 지형 위에서 이동한다. 높은 가지·암대와 선택 접근로를 없애거나 평탄화하지 않았다.

11장 전역 전멸은 기존 `stage11-trace-exit.js`에서 이미 제거됐다. 이번 작업은 그 위의 중복 소탕/전투/접근/입장 대기 조정이다. 초기 일반52+빙의령1→일반42+빙의령1, 유한 반응13→8, 잔향 최대6 유지, 총 최대 적 예산72→57이다. 기존 생존 **수용 상한**은 보수적으로 유지하므로 최대 생성 예산과 같다고 읽지 않는다. 실제 적 행동 상한도 변경하지 않았다.

## 실제 입력으로 확인한 범위

교전 세그먼트는 정상 진입 경지와 합법 훈련·원래 자원/클래스 이동량이다. 주민→흔적 격리 이동 비교는 원자료의 네 클래스 모두 경지12이며, 경지10 교전 세그먼트와 구분한다. 준비 세그먼트는 이전 목표와 파티 시작 자세를 한 번 설정한다. 그 뒤 HP/자원/좌표/이동량/목표를 보정하지 않고 실제 Engine의 선택·이동·발사·대기·tick과 mission 진행을 사용한다. 전투가 있는 세그먼트의 **원래 적 전원은 살아 있는 원래 위치에 남는다**. 아래 구간 라운드를 전체 장 소요나 사람 시간으로 합산하지 않는다.

| 구간 | 확인 결과 | 해석/한계 |
|---|---|---|
|11 주민→흔적, 네 클래스 각각|경지12 (`measurements.json` routes의 before/after 8행 모두 level12). 기존 R1→R5(이동 갱신4회), 변경 R1→R2(갱신1회). 수평 누적 이동 약5328→2188, 피해0. 실제 move/jump/wait/tick|보행만 격리하려고 초기 세팅에서 적/다른 동행을 제외. 이 구간의 절감3라운드이며 전체 완주 기록이 아님.|
|11 중앙 매듭 접근·보호|준비된 경지10 대표 교전에서 R6에 매듭 해체, 보호 진입→R10에4회 완료. 잔향3체가 들어온 상태에서 끝나 추가 입장을 기다리지 않음. 네 동행/주민 생존|원래 중앙 군집과 해당 구간 반응을 남긴 국소 교전. 초기 반복 역할을 줄인 뒤에도 중복 추격5체를 유지한 중간안은 R20까지 늘어져 이를 덜어냈다. 이 중간안은 기준 master 전후 비교 수치가 아님.|
|11 주민 구조|준비된 경지10 대표 교전 R7에 실제 약화·소단 E 분리, 주민 생존|입구 군집/붙은 혼 세그먼트. 전체 새 진입 완주가 아님.|
|14 피난 보호→국소 완료|경지13. R5에4회 보호 완료, 국소 교전 뒤 R6 승리. 초기43체/증원6체, 살아 있는 먼 적41체를 남김|같은 시작 자세의 구 조건 비교는 R7 이후에도 보호 시간은 찼으나 마지막 방어 편대 입장이 막힌 상태였다. R11 관측에서 progress10/spawned9/12. 원인을 확인하고 중단했으며 그 추가 라운드를 지도의 필수 길이로 환산하지 않음.|
|17 축 보호→일지|경지15. 동일 구간·동일 입력 정책에서 구 조건 R6(5회 보호)→새 조건 R4(3회 보호). 새 조건은 적60체를 남기고 정상 승리|작업장 반응6체와 방어6체가 실제 진입했다. 전역 소탕은 이전부터 불필요했다.|
|18 종지기→퇴로|경지16. 준비된 하강/누출혼 이후 구간에서 종지기 HP1 비살상 제압, 동쪽 퇴로 위협 확인으로 R8 승리. 적57체 생존|초기56체(명시 종지기 포함), 실제 하강 반응3/보복4체가 발생. 국소 범위를 먼저 종지기 중심으로 넓게 잡은 중간안/낮은 사격점에 머문 정책은 중단했다. 정책 비효율을 전체 맵 시간으로 쓰지 않음.|

`design.targetRounds/expectedMinutes`, 과거59라운드 자동 이동 기록, Node 벽시계는 사람 소요 시간 근거로 사용하지 않았다. [측정 원자료 요약](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act2-pacing-20261022/evidence/measurements.json)에는 입력 종류별 횟수와 라운드별 보행/교전/보호 진행을 구분했다. 입력봇 대기는 순수 보호뿐 아니라 사선·위치 선택 실패도 포함하므로 보호 시간으로 일괄 세지 않는다.

## 저장·보상·원본 일관성

- 원본 campaign, 전용 재생성기11/14/17/18, 실제 Game/Workshop/Playtest의 마지막 author에 같은 멱등 `HonroAct2Pacing`를 적용한다. 다른26장 해시와 4장 지형/환경 해시, 14/17/18 배우 해시가 기준과 같다. 재생성→최종 author에서 단계·배우 ID·유한 사건·흔적 좌표가 활성 데이터와 일치한다.
- 14장 재생성기가 공통 normalize 때문에 다른 장 메타데이터도 다시 쓰는 문제를 확인했다. 해당 장만 finalize하고 다른29장 원본을 유지하도록 제한했다. 미술/지형을 새로 저작한 변경은 아니다.
- 옛 캠페인/알려진 ID 순서/미종료 전투만 목표 계약을 이행한다. 배우·HP·좌표·지형·기존 done/checkpoints·성장 원장·XP를 재생성하지 않는다. 반복 Continue/export와 첫 완료 보상 exactly-once를 검증한다. custom/Workshop/종료/미래 revision/미인식 계획은 건드리지 않는다.
- 기존11장 이어하기는 옛 흔적 위치와 저장된 적 편성을 그대로 유지해 이미 북쪽 능선에 간 동행을 되돌리지 않는다. 짧은 새 흔적 위치와 감축 편성은 새 진입/재시도에서만 적용한다. polygon 변경이 없어 이번 작업으로 map revision을 올리지 않는다.
- 역사적 `stage11-trace-exit-save.json`에는 현재 master가 요구하는 `honroCampaignMapRevision=1`이 없다. 원본 그대로 App Continue하면 **기존 master 정책**이 재시작한다. 전용 업그레이드의 직접 보존 검사에는 원본을 사용했고, App의 옛 목표 이행/최종 E 검사는 현재 지도 stamp를 명시한 호환성 fixture로 수행한다. 이를 원본 파일 그대로의 무재시작 Continue라고 주장하지 않는다.

관련 검사:

```
node tests/act2-pacing.mjs
node tests/act2-pacing-state.mjs
node tests/act2-pacing-authoring.mjs
node tests/stage11-ravine-representative-play.mjs
node tests/act2-pacing-segments.mjs 14 17 18
HONRO_PACING_BASELINE=1 node tests/act2-pacing-segments.mjs 17
node game/build.mjs
python tools/testing/act2-pacing-capture.py 11 14 17 18
```

기존 `stage18-bell-refinement-resume.mjs`는 현재 `upper-chain`을 `b.terrain.find`로 찾다 실패한다. 현행 목표는 `HonroQuestTargets.records(b)`에 있다. 이 저장소의 기존 가정 오류는 이번에 수리하지 않았으며 해당 검사를 통과로 기록하지 않았다. 이번 전용 검사는 현행 저장소 API로 고정구 병렬·하강 목표 보존을 확인한다. 무관한 전체 검사4건과 전체 verify는 실행/수리하지 않았다.

## 실제 화면: 3회 집중 + 별도 종합

전부 로컬 최종 빌드의 Chromium 실제 Scene이며 Native 가짜 Canvas 캡처가 아니다. 네 장에서 실제 키보드 ArrowRight→production App.frame20회로 각각120/121.67/125/126.67만큼 이동을 확인했다. 정상 경지 프로필의 준비된 카메라/진행 상태와 실제 Native 구간 결과 재표시를 구분한다. 각 JPG는1MB 미만이다.

| 장 | 집중1: 전체 구조 | 집중2: 가까운 디테일/접지 | 집중3: 모바일/상태 | 별도 종합 |
|---|---|---|---|---|
|11|[다층 산지와 고목](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act2-pacing-20261022/evidence/11-focus1-overview.jpg)|[피난처와 입구 역할](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act2-pacing-20261022/evidence/11-focus2-refuge.jpg)|[390×844 동쪽 능선](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act2-pacing-20261022/evidence/11-focus3-mobile-trace.jpg)|[목표를 준비한 하부 흔적](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act2-pacing-20261022/evidence/11-final-lower-route.jpg)|
|14|[층별 집·선택로](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act2-pacing-20261022/evidence/14-focus1-overview.jpg)|[등잔집/다리 접지](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act2-pacing-20261022/evidence/14-focus2-refuge.jpg)|[390×844 장터/하부](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act2-pacing-20261022/evidence/14-focus3-mobile-market.jpg)|[피난 다리](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act2-pacing-20261022/evidence/14-final-bridge.jpg)|
|17|[작업굴·인양틀·상하 사격점](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act2-pacing-20261022/evidence/17-focus1-overview.jpg)|[인양틀과 복구면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act2-pacing-20261022/evidence/17-focus2-hoist.jpg)|[390×844 복구문/상부턱](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act2-pacing-20261022/evidence/17-focus3-mobile.jpg)|[복구 작업대](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act2-pacing-20261022/evidence/17-final-worksite.jpg)|
|18|[대종과 양쪽 지형](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act2-pacing-20261022/evidence/18-focus1-overview.jpg)|[종입술/열린 틈](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act2-pacing-20261022/evidence/18-focus2-mouth.jpg)|[390×844 하부 귀환](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act2-pacing-20261022/evidence/18-focus3-mobile.jpg)|[하강 이후 동쪽 종지기/퇴로](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act2-pacing-20261022/evidence/18-final-keeper.jpg)|

직접 열린 화면에서 다층·나무/암반/목조 구조의 연결, 가까운 NPC/장식 접지, 서로 다른 사격점, 각 장소의 식별성을 확인했다. 11장 첫 종합 구도는 경사만 크게 보였고 14/17장 가로 구도는 바닥이 잘려 카메라/화면비를 바꿔 재촬영했다. 18장 종 내부만 보이던 하강 구도는 동쪽 종지기/퇴로 구도로 바꿨다. 게임 지형이나 그림을 그 화면에 맞춰 바꾸지 않았다. 플레이 전체에서 모든 카메라/기예 조합을 검수했다는 뜻은 아니다.

## 상태·SHA·부모 통합 시 주의

11장 첫 보존 커밋 `0de8a17c`는 원격에 push했다. 후속 구현과 최종 화면 검수의 정확한 소스 SHA는 아래 최종 기록에 추가한다. 각 capture JSON은 실행 HEAD와 카메라/화면비/키 입력/페이지 오류를 기록한다. 초기 집중 캡처는 `0de8a17c` 위의 문서화된4장 변경 작업 트리였다.

공용 변경 충돌 위험: `shared/build.mjs` modelFiles/projectAuthors의 마지막 `act2-pacing`/`HonroAct2Pacing`, `shared/runtime/act2.js`의 선택적 satisfied hook과 자동 사건 E 차단 목록, 생성 HTML/web manifest. `stage14-vertical.js`는 저장된 방어 rounds/count를 HUD와 신규 XP 예약량에 사용한다. 부모의 공통 작업과 병합할 때 이 항목을 보존하고 최종 소스로 재빌드한다. 렌더/물리/다른 장 전용 런타임은 수정하지 않았다.

구현과 관련 구간·저장 검증은 완료했으나 네 장의 새 진입→종료 전체 연속 플레이, 사람의 벽시계 소요 시간, 실제 Pages 배포는 이번 하위 작업의 완료 주장에 포함하지 않는다.

### 최종 실행 기록

- 주요 구현 소스: **`c4e205c51e2c4b3e11418b562d261cff7e9606f2`**, 원격 push 확인. 선행11장 단위 `0de8a17c3c8b6b1a543d99874004ae197ec1434c`도 보존했다.
- 그 소스의 별도 최종 Chromium 종합: `HONRO_PACING_CAPTURE_FINAL_ONLY=1 python tools/testing/act2-pacing-capture.py 11 14 17 18`. [실행/카메라/키 입력 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act2-pacing-20261022/evidence/final-capture.json), 페이지 오류0. 14·17·18장은 실제 Native 입력 세그먼트의 승리 전투를 브라우저에 다시 표시했다. 11장은 하부 흔적 목표를 준비한 카메라 fixture다. 11장 일시 턴 배너가 목표를 가려 배너가 자연 만료된 뒤 같은 소스를 [한 번 재촬영](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act2-pacing-20261022/evidence/final-capture-11.json)했다.
- 최종 JPG16장 직접 열어 확인. 최대100,522bytes, 전부1MB 미만. [활성 배포 자산 확인](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act2-pacing-20261022/evidence/active-build.json): manifest의 네 chapter JSON이 원본 단계·배우 ID·pacing revision과 일치하며 참조 파일이 존재한다. 현재 빌드의 Playtest는 `web/entries/game.b90a880f0de4ca22.html?embedded=1`이다.
- 전용 상태 검사(국소 위협·NPC 실패·기존 목표 Continue/export/재Continue·보상 중복 방지·11장 최종 E), 전용 재생성 검사4장, 네 클래스 이동 비교, 중앙/구조 교전 및14/17/18 후반 입력 세그먼트가 통과했다. 11장 최종 E fixture에서는 이전 화면 결과 모달을 닫고 정상 행동 가능 상태에서 입력했다.
- 이 종합 뒤11장 경계 보완 한 건을 추가했다. 서쪽을 전부 제압하면 옛 blockedClear가 미입장 추격을 기다리며 자동 매듭 확인을 막을 수 있어, 새 pacing 계약11장에서만 해당 옛 대기를 끈다. 전원 제압+미입장 추격 fixture와 완료/보상 검사를 다시 확인하고 영향받는11장 종합 화면을 갱신한다. master/Pages 반영은 부모 담당이다.

최종 런타임 소스는 **`be995e672d05bdf11bd9268b1ec5b9c8badd186d`**이다. 새 계약11장의 옛 추격 입장 대기만 추가로 차단했다. `tests/act2-pacing-state.mjs`에서 전원 서측 제압+미입장 추격→매듭 확인 진행과 네 장 저장/완료/보상 검사를 다시 통과했다. 해당 SHA로 다시 빌드했고 영향받는11장 종합 JPG를 다시 촬영·직접 확인했다([실행 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act2-pacing-20261022/evidence/final-capture-11.json), 페이지 오류0). 14·17·18장 로직/데이터/그림은 주요 구현 SHA 이후 같아 위 종합 판정이 유지된다. 최종 Playtest 경로는 **`web/entries/game.267c0ec640d18e51.html?embedded=1`**이며 [활성 자산 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act2-pacing-20261022/evidence/active-build.json)도 최종 SHA로 갱신했다. 이후 문서·검수 기록만 커밋한다.
