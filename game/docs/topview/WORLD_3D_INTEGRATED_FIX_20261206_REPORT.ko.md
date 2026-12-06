# Full 3D 통합 수정 검수 기록 — 2026-12-06

사용자 지시에 따라 2026-12-06 08:34~08:35 KST에 구현·장시간 검수를 중단했다. 현재 상태·37개별 파일/결과/잔여작업·소요/병목·체크포인트는 [중간점검](WORLD_3D_INTEGRATED_FIX_20261206_INTERIM_AUDIT.ko.md)을 우선한다. **39/39 완료 또는 정식 배포 완료 보고가 아니다.** 아래의 누적 증거와 실패 이력은 보존하며, 부분 PASS를 필수 조건 전체의 합격과 구별한다.

## 기준과 추적 원천

- 작업 기준 `origin/master`는 `44424c083cd3664c15bc21e29cffa67f4ff52626`이다. 독립 worktree와 `codex/full3d-fix-20261206` 브랜치를 사용한다.
- 사용자 원문 SHA-256은 `480712aa182161192f6d755cb9c7de5fb754f97b4e593922284056b0361edd9d`이다. 원문과 하위 수락 조건은 `_local/reports/full3d-fix-20261206/REQUEST.md`, 상태 장부는 같은 폴더의 `WORKLOG.md`에 보존한다.
- 이 폴더의 `physics.md`, `identity.md`, `ai.md`, `combat.md`, `skills-engine.md`, `camera-ui.md`는 담당별 실행 사실과 실패 이력이다. 원시 JSON·PNG·영상·로그는 `_local`에 두며 Git에 넣지 않는다.
- 기존 정리 R3의 삭제·이관, 다른 worktree와 원천 모델을 보존했다. 최종 통합 SHA·보호 발행 그래프·Pages 결과는 아래 출시 절차에서 별도로 확정한다.

## 후속 두 요구의 분류

`CAM-04`는 기존 `CAM-03`의 렌즈 조정에 추가된 **행동 배우 식별과 턴 센터**다. 하부의 밝은 금색 링, 상단 화살표, 아군·적·동맹의 실제 턴 전환을 한 행동 소유자에 연결한다. 짧은 가로 화면에서는 화살표를 HUD 아래와 머리 옆으로 옮긴다. 발사 후 투사체를 따르는 기존 카메라와 명시적 컷씬의 소유권은 유지한다.

`AI-03`은 `AI-01`, `BUG-02`, `PHY-09`, `PHY-13`에 걸친 **무진행 턴의 원인 수정과 보완책**이다. queued 명령을 실제 이동으로 세던 문제, 충격 cause 잔류, 한 번의 동기 A*가 13초를 막던 문제, 실제 긴 몸체 안의 목표점, 경사 제동의 잔류 속도를 구분해 고쳤다. 마지막 보완은 전투 시뮬레이션5초(30Hz의150틱) 동안 의미 있는 결정·실제 진행이 없는 행동의 취소다. 저속 렌더에서는 벽시계5초보다 길다. 정상 비행·낙하·후속 공격을 5초라는 이유만으로 잘라내지 않는다. 후속 스트레스 검사에서 실제 사망 형상 확장이 나무 안에 겹쳐 물리 시간이 멈추는 별도 원인과 경사 접선 높이 비교 오류도 수정했다. 구 정체 저장을 포함한 실제 유한 접촉 회귀는 아래에 기록한다.

## 39개 ID의 구현과 실제 확인 범위

모든 행의 master 통합과 공개판 검수는 현재 미실행이다. `구현`은 해당 코드가 존재한다는 뜻이며, 각 행의 남은 조건까지 합격했다는 뜻이 아니다.

장부의 고유 ID는 39개이며 중복·누락은 없다. 중단 전 원천 존재 기준 집계는 구현35·기존동작확인2·부분검수1·통합진행1이었다. 최신 중간점검에서는 원래37개를 사용자 지정 상태로 다시 판정했다. 구현완료/필수검수일부미완료34개, 구현중2개(PHY-13/OPS-01), 실제 첫대사창 머리가림의 국소검수실패1개(UI-01)다. 추가CAM-04/AI-03의 미완료 경계는 별도로 유지한다. 최종 공개 수락은 여전히0/39다.

| ID | 원천 변경과 실제 확인 | 남은 수락 범위 |
| --- | --- | --- |
| BUG-01 | 실제 packet의 쉼터 존재/실패 장/재개 세션 분리와 비동기 owner 수정. 일반02→01쉼터→02 새 세션, 일반·디버그10→09쉼터→10 새 세션, offline03 retry/title의 실제5조건 PASS. 실패 UI 인물·소품 잔류도 수정해2조건 재검수 | 새 일반01 승리 직결·이전 저장 전체의 실기·공개판 |
| BUG-02 | seed1234567의 tick14 관통 FAIL→finite face/edge 재검사와 동시 지지면 반력. 최종 실제01 양 교량984입력의960유효/24초기제약 분리, skin초과0 | 실제 사고 좌표 미상, 실기 이동·공개판 |
| PHY-01 | MOVE Space 점프/AIM 충전·release 소유권 분리. PC8·세로4·가로4 및 native05/08·F5 두 장의 실제 보행/Space 이륙·착지 확인, Ctrl 드래그 보존 | 일반01 입력·실기·공개판 |
| PHY-02 | 기존 H×1.2 한 번 유지. 4인 높이1.38/1.20/1.56/1.26m와 실제 HPX 점프 회귀 | 실제 구렁/턱 탈출과 정상 속도 착지 모션 |
| PHY-03 | 실제 치명 J/속도 기반의 saved death orientation, 실제 GLB의 downed metadata와 같은 hull/부착 방향 | 정상 속도 여러 방향 사망의 시각 평가 |
| PHY-04 | 일반 grip1.30. 재질별 마찰·한계경사·수동 SI 정지거리·시체 회귀 | 실기 조작감과 실제 미술·밸런스 평가 |
| PHY-05 | `.10/ln(20)` 응답, 유한 추진력·접지 예산. waypoint 접근 제동과 실제 관성이동 비용 일치, 경사 중력 feed-forward | 정상 속도 보행·정지·반전의 체감 |
| PHY-06 | 일반 공중 family의 mass1.30과 외형.80을 독립 적용, 기존 공격 관용 영역 보존 | 실기 외형·피격·사망 비교 |
| PHY-07 | 기존 화살 J×.5가 한 번 적용됨을 실제156.6/271.44N·s로 확인. 새 grip의 실제 O04 거리 기록 | 정상 속도 생존/치명 넉백 밸런스 평가 |
| PHY-08 | 128active+36분기에서417hurt/313J·수식 위반0. 실제 direct 폭발5계통의 J누락21회귀, echo/구판 child 및 중간Continue5회귀 추가. 구판 분열 dispatch와 실제N예산 누락 수정 | 최종 native의 실제 입력·화면·실기 |
| PHY-09 | 실제 finite 접촉·정산, stale cause 해제, 경사 제동, 공중 시체의 실제 중력·마찰. Death 나무겹침·18.55°경사2조건 및 구revision1/누락 저장4조건 복구. 최종27조합 정체0 | 정상 속도 실제 장면·실기 |
| PHY-10 | 기존 manifest 한 원천에서 38모델의 headless geometry 생성. 관용 hitbox 보존. S06의 실제 strike COM 정합 | 실제 모델/hull·하체/발·복층 차폐 화면 |
| PHY-11 | clock와 plain receipt 저장·복원. 15/30/60Hz, culling·midjump Continue의6조건에서91틱/5receipt·GLB TRS·발사점 exact parity | 정상 속도 동작·음향·실기 |
| PHY-12 | Ctrl jump·고정고도 반탄파·bandContact·독립 서사 DOM 등 대체 경로 정리. 최종build 및 현재/보호1714파일 길이·SHA일치, native literal graph144파일 존재 | 공개판·열린 클라이언트 실접근 |
| PHY-13 | 동일 baseline packet01/03/08·실제24/48인 ABBA의 물리P95 .536~1.355ms. 최종revision2의08 영향 재측정 .602~.946ms/AI guard0. 이전원천 사망교정 중앙5.455ms/보수P95 13.896ms는 역사값으로 구별 | 이전 단발max67.711ms 원인 미특정, GPU frame·과거 heap 인과·실기 |
| AI-01 | 실제 foot/support로 waypoint·비용 판단. cooperative CTE 계획과 bounded partial route, 실제 근접 사선 기회. 실제74행동 회귀 | 정상 속도 실제 보행·접근 영상 |
| AI-02 | 공통 movementBudget 한 원천의1.30, 사용 비율 보존. real frozen core+새 adapter의 새 전투/Continue×3/증원 확인 | 최종 native·실제 일반/디버그/허공터 |
| CAM-01 | 실제03의 clear/머리만 partial/완전가림 직접 열람. 대상 HP 픽셀96/96/0. 실제 collision와 cutaway의5표본·80ms cache. 별도quiet CPU24/48반복 ray batch P95 .610~5.580ms | 실제전체 renderer 비용·실기 frame |
| CAM-02 | 실제 A09 각도−30/0/40/60/80×3viewport의15장. pitch 약31/13/−11/−23/−35°, FOV50 유지 | 정상 플레이·실기 입력 |
| CAM-03 | 공통 tactical 거리.85, pitch42°, focus.62. 가로 정수리의 HUD 가림 보완. 실제01 handoff에서 발견한 중복 guide와 canvas 높이 차이 수정 | 수정 뒤 최종01 마지막/첫 렌더·실제 화면 좌표의 연속성 |
| UI-01 | live bark 크기/폰트 확대와 비정지 경로 회귀는 통과. run5 실제첫01 PNG에서 대사창이 설오머리를 가리는 국소FAIL 확인 | 가림 수정·상부표식bbox·긴/짧은대사/초상×3viewport·실기 |
| UI-02 | 실제4인×84선택×3viewport252변경의 위치 이동0px, 내부 border0. 실제3화면 직접 열람 | 최종 native·공개판 |
| UI-03 | 실제03의 구 녹색 패널을 공통 image shell로 교체, active311tuple/14speaker 분류. 기존19 문서 원문/무초상 shell 보존 | 최종 native·공개판 |
| REST-01 | 03~09 자연 원천을 기존 편집 명령으로 복원. 전투 정점 변화0,09/10 동형. 7camp×3viewport의21PNG 직접 열람, 명백한 blank/exploded/clipping 없음 | 실기 정상속도 미술 |
| REST-02 | class별 고정 자리·담허 실제 통나무/좌면/발·동행 중심 모닥불. 최종21조건의 전체body/이름/talk/소품 교차0·최소간격12px. 유효19조건+동일원천2조건 재검수로171 trial/63실제기능 PASS | 실제 모바일·실기 구도/동작 |
| REST-03 | 한 ‘출발’ 표식→새 출정/이어하기. 실제03 모달/취소/동일 저장 재개, 일반02·일반/디버그10 실패 후 올바른 재출발, offline03 retry/title와 저장 보존 확인 | 이전 저장 전체·실기·공개판 |
| REST-04 | 인기척/발견 대사 유지, 시작 목적지 한 줄 live. 출정 마지막과 전투 첫 화면의 공통 lens 인계 | 실제 연속 영상·첫 프레임 수치·실음향 |
| SK-01 | O16의 root 관용 판정과 child 판정 정합. actual stag0→90(rank1)/253(rank8). 최종 native 실제UI의child10개·HP130손실/J4·preview해제 확인 | 실기·공개판 |
| SK-02 | 실제 먹귀 R=max(기존×1.2,동경지M13). 경계/벽/보스/HP전달·저장 회귀. 실제UI 충전.2561513에서적2명포획/R258 legacy단위·피해/J0 | 먹귀 일부가화면밖인장면의실기미술·공개판 |
| SK-03 | 64 active 표,56각도형의 min/default/max168 actual launch. 비각도8의 기존 의미 명시. 음각 실제 설오 socket 재샘플 | 최종 통합 실제 UI와 대표 높이차 |
| SK-04 | S01/S04/S06/S13/S15 flight~착지 recovery grip1.50, 실제 종료·취소·사망 복원 | 정상 속도 돌격·착지 제동 |
| SK-05 | actual 효과 형상과 preview 공유. M04/M05/M09/O16/M11·진목 범위 및 lifecycle 정합, preview의 live HPX mutation 제거 | 최종 실제 guide/VFX·대표 발사 |
| SK-06 | M11 gravity/N finite반사/실제곡선+최종직선. v2 validator→Continue·구v1만확인식restart. 최종native 실제UI 반사N1/흰곡선·HP130손실/J0·preview해제 확인 | 정상속도 실기·음향·공개판 |
| SK-07 | 5진목×8경지 신규 cast의+1턴/+2m. revision2 snapshot, 구 저장/비행의 기존 효과 유지 | 실제 설치·만료/축지·05 퀘스트 |
| SK-08 | O09 전향에서 side와 독립인 stable actor identity. 실제 전향·새 저장/재개·원 모델/물성 회귀 | 실제 전향·시체 화면 |
| SK-09 | O06~10/OP01의 J0 유지. bone-local 종이·시체 orientation·저장·화살과 공존 회귀 | 정상 속도 종이 잔존·발동·시체 화면 |
| OPS-01 | 최신 master 독립 worktree, 파일 소유권 분리, 현행 정본 갱신. 저장·실패UI·실제 검수 Source를b9f5421까지 작업 브랜치에push. 후속handoff build/typecheck·23파일216회귀·보호그래프 확인 | handoff 실제 재검수·최종 증거문서 commit·master 통합·Pages와 공개판 |
| CAM-04 | 실제03 PC/세로/가로의 턴 링/화살표/센터 직접 열람. 가로 HUD 겹침 수정. run5 첫01 링은 명확하나live대사가머리를가림 | 상부표식bbox/대사전후·02안정가림·실기·공개판 |
| AI-03 | 실제 HPX/계획/사선 원인 수정과5시뮬레이션초 무진행 보완. 정상 긴 낙하/다른 행동의 투사체 보호 | 벽시계상한·임의persistent HPX residual의review종료 미보장, 최종플레이/실기/공개판 |

## 수치와 저장 정책

일반 grip1.30 뒤 돌격 동안1.50을 합성한다. 화살 .5와 일반 점프 H1.2를 다시 곱하지 않는다. 공중 mass와 visual scale도 서로의 산식에 재적용하지 않는다. O04는 기존 J를 유지했으며 새 물성의 actual human/ghost 이동은 rank1 .1496/1.0258m, rank8 .2042/1.4051m다. 이것만으로 체감 밸런스 합격을 선언하지 않는다.

PHY-08의 장비 파생에서 명시 예산이 없던 두 경로는 이번 위임 안에서 보수적인 초기값을 선택했다. A02는 마지막 terminal의75%, 마무리 총25%를 실제 대상 N으로 나눈다. 관통의 기존 η·속도·피해는 보존하며 미발생 몫을 이월하지 않는다. O01의 장비 귀환은 피해 계수와 독립인40N·s를 사용하고 기존 폭발80을 유지한다. 이미 폭발에 맞은 같은 target은 귀환에서 제외한다. 이 값은 과거의 사용자 승인값이라고 보고하지 않는다.

반탄파 구v1은 과거 XY 반사의 곡선 이력이 없어 v2의 실제 중력 궤적으로 손실 없이 복원할 수 없다. 실제 구v1 중간비행의 campaign snapshot만 기존 확인식 전투 재시작 대상으로 분류한다. 취소는 원본을 보존하고 확인은 성장·장착·완료·기존 ledger를 보존한다. 무비행·다른 기예·v2·practice/custom/workshop을 일괄 무효화하지 않는다.

기존 App 회귀가 현행 타이틀 DOM, debug 저장 분리, 휴식터 승인 경계와 autosave의 아트 압축을 반영하지 못하던 부분도 수정했다. 압축 저장과 메모리/portable export를 각각 정확히 비교하고 실제 `restoreBattleArt` 뒤 battle 전체가 같아야 한다. 휴식터14/14, 전환15/15가 통과했다. 구7장 원천은 기존 hash-pinned historical fixture를 사용하며, 퇴역한2D 지도를 운영판에서 조용히 복원하던 과거 기대를 최신 [지도·저장 정책](WORLD_3D_INTEGRATED_FIX_21_PLAN.ko.md)에 맞게 분리했다. base App 직렬화의 과거 지형·배우·퀘스트 보존은 전체 exact 비교하고, 기존 `stage7-reentry`의 positive/6개 제외/보존/멱등성 시험도 수정 없이 통과했다.

실제 Full3D install의 구지도 경계는 새2조건으로 검증했다. 실제 App 저장 reader로 읽은 구7장 레코드를 실제7장 CTE packet과 대조해, 취소 시 full profile 원본을 보존하고 확인 시 해당 전투만 제거해 현재7장 재시작으로 인계한다. 성장·모든 hero 준비·장비·완료·원장·기록 보존과 반복 확인의 무중복을 검사했다. 기존 M11의5조건을 포함해7/7 PASS다. 새 회귀는 실제 install/revision 원천을 실행하는 저장·인계 fixture이며 새 CTE 렌더/브라우저 완주가 아니다. 최초의 old-map 자동복원 FAIL과 잘못 추가한 generic `saved` validator 가정의6/7 FAIL은 원본으로 보존했다. 정확한 명령·diff·원천·packet SHA는 `rest-app-regression-fixture-policy-final.json`에 있다.

HPX는 기존 몸체 안에 plain motion receipt를, battle에 작은 clock을 저장한다. 새 epoch Symbol은 runtime WeakMap에만 둔다. 구 저장의 물리 상태도 유지하며 없는 과거 receipt를 새로 꾸며내지 않는다. 실제 pair impact의 접점은 상대 좌표가 아닌 두 capsule의 TOI world 좌표로 기록한다.

Three r179의 실제 `compileAsync`가 진행 중일 때 주막을 닫으면 제거된 재질의 `currentProgram.isReady()`를 읽어 오류와 미완 Promise가 남는 별도 결함도 수정했다. 같은 renderer의 warm lease가 native compile reader 전부의 종료까지 해당 GPU 자원만 보존한다. DOM·RAF·옛 배우/하늘의 표시 소유권은 즉시 해제한다. 실제 title/다른 쉼터/사전 warm 취소의3조건과 최종 build 후 title취소에서 pageerror0·중간dispose0·native Promise 완료를 확인했다. 무한대기 timer를 추가한 수정이 아니다.

실제08의 합법적 치명타 뒤 사망 형상이 나무 안에 겹치면 ground t0만 반복하던 결함을 재현했다. 실제 inside를 포함한 최소 signed gap은−.350681m다. 유한 prop 면·edge·vertex의 실제 겹침이 확인된 사망 전환에서만, 한 번에 최대5cm/최대16회의 국소 분리 후보를 검사한다. 기존 지지면·실제 sweep·경계·다른 소품을 보존하고 J/속도/피해를 추가하지 않는다. 동일 재현의 교정9회·총이동.359512m·잔여겹침0,27조합의 정체/잔여시간0을 확인했다. 접촉 정보는 해당 전환 안에서만 재사용한다. 최종 교량984입력은960개 유효 초기점과24개 초기 기하제약을 분리하며, strict solidAt 경계42건 중41개는≤1e−7m 수치경계,1개는기존1mm skin 안의.160mm다. skin 초과 누적 관통은 없다.

CPU2ms 수락은 위 동일 입력의 physics P95에 한한다. 이전 baseline보다 평균P95가 약.239~.672ms 증가했으므로 속도 향상이라고 보고하지 않는다. revision2 직전 원천의 단발 사망20표본은 중앙20.28→5.455ms, 보수적P95=최대13.896ms였다. 같은 이전원천의08 48인 한 회차 단발max67.711ms 원인은 확인하지 못했다. 이 두 최댓값을 아래revision2의 새 측정값으로 재명명하거나 GC로 단정하지 않는다. 전체 frame18ms·하드웨어 성능 PASS도 아니다.

경사면 후속 수정 전에는 소품label의 왼쪽 제한 한 줄과 그 CSS만 CPU 측정 뒤 바뀌었다. 당시459개 source에서 해당 UI 한 줄만 메모리로 대조해 측정 SHA `bb71e02b…`를 정확히 재현했다(`performance-source-reuse.json`). 이 증거는 그 시점의 원천에 한하며, 새 경사면 접촉 수정에는 아래의 별도 회귀와 영향 성능 검수를 적용했다.

그 뒤 실제08 나무 hull을 사용하는 유한 경사면 격리 입력에서 새로운 FAIL을 확인했다. 생존 배우와 시전자 모두 prop/지면의 양의 여유가 있지만,18.55° 경사의 실제 O04/J97.98→Death에서 겹침.350681m와t0 잔여시간·busy가 지속됐다. 평지·완만한 대조군은 정산됐다. 접선 후보의 실제 지면 변화가−.009499/±.012787m인데 이전 지면 높이와 비교하여 막고 있었다. 후보의 예상 접선 높이에 같은.004m 편차를 적용하고 해당전환의 `poseContactRevision`만2로 올렸다. 전역 저장버전·접촉허용값·방향·J·속도를 바꾸지 않았다. 두경사는8/7회 분리 후 잔여0으로 정산됐다. 실제 구revision1 실패저장과revision누락의4조건도 `C.validate`→Continue 후60틱에서 잔여0/busyfalse/중복J·reward0이고, load 시점의 위치·속도·방향·시계·ledger는 보존했다. 최초validation fixture 오류와 `death-slope-diagnosis.md`의 raw FAIL은 유지한다. 집중56/56과 최종27조합·교량984도 재검수했다.

경사면의 보수capsule 최저값을 실제 몸체 관통으로 오인하지 않도록 현재warden GLB의 최종Death pose를 실제 `WorldActors.setPose`로 확인했다.822개 skinned vertex의 최소 지면여유는 완만면+4.508mm/경사A+28.406mm이며 음수정점0이었다. 이는 해당GLB·자세·평면의 기하확인이지 다른모델 전체의 미술수락이 아니다(`warden-death-mesh-plane.json`).

revision2 source SHA `321cb49110a6ba818a609d7c465d370bc1b17c5fffcb57a8fb7cb319f7d52645`의 실제08을 quiet 두회차로 재측정했다.24+고정2몸체 P95는.601612/.647798ms,48+고정2는.945603/.932621ms이고 AI270~280건·guard0·packet/fixture동일·실행중source불변이다. 이번최댓값은24인3.692/4.582ms·48인5.276/7.425ms다. retained heap은24인3.482/3.480MiB·48인1.608/1.601MiB이며 장기누수 합격으로 확대하지 않는다.01/03의 변하지 않은 생존 경로는 기존ABBA를 재사용했다. 근거는 `performance-08-slope-rev2-summary.json`이다.

## 최종 native의 소프트웨어 조작 검수

7개 실제 쉼터를 960×640/390×844/844×390에서 검수했다. 최초 21조건에서 인물/대화 영역 54교차와 다른 역할 간 6교차를 발견해 실제 자세에 맞는 고정 조작영역으로 해소했다. 중간에는 52px 가장자리 제한 때문에 허공터 label이 표적판에서 64px 내려가는 퇴행도 찾아 수정했다. 최종 PNG21장과 단독 재검수 PNG4장을 직접 열었다. 최종 전체 사각형은 21조건 모두 교차0이다. 첫 공유부하 실행의168/171 trial PASS+3timeout(exit1)은 그대로 보존하고, 같은 원천/같은5초 제한의04·05 단독4조건28/28 PASS에서 실패한2조건만 대체해 수락표를 만들었다. 타임아웃 원인이 CPU라고 단정하지 않는다. 정비/여정첩/출발취소의 실제 기능63건과 page/console error0도 확인했다. 근거는 `rest-camps-separated-edge-final/acceptance-review.md`다.

실제03 쉼터→허공터→네 동행 선택→기예/경지 선택→Space 충전·해제로 M11/O16/O14를 실행했다. M11은 기존 명시J0를 유지하며 HP130손실과N1 흰 곡선/직선 반환을 관측했다. O16은 child10개·HP130손실·실제J4와A/D/C 결합을 관측했다. 먹귀의 첫 두 실제 power1 발사는 표적 범위 밖에 떨어져 포획0이었으며 원본을 보존했다. 마지막 실제 power.2561513에서는 eaterSwallow2/captureCount2와 두 target의 eaterCapturedBy를 확인했다. 게임 수치·몸체·시계나 대상을 변경하지 않았다. 실제 PNG22장과 JPEG8장을 직접 열었다. 먹귀 전체가 프레임 안에 들어온 미술 장면이라고 주장하지 않으며, 낮은 충전 직전 JPEG도 기록 시점 차이가 있어25.6% 가이드와 같다고 판정하지 않았다. 자세한 시점·원본 SHA는 `skill-ui-visual-review.md`를 따른다.

기존 시스템 ffmpeg/ffprobe7.1.5로 실제 Chrome 원본 프레임을 인코딩했다. JPEG 기본25Hz 때문에323프레임이302개로 줄고279.322초가274.2초가 되던 녹화기 오류를 발견해 원본을 보존하고 수정했다. 수정본은323개 전체 PTS를±.5ms로 보존하며 마지막PTS279.322/끝279.323초다. 원본326파일의 SHA는 불변이다. 영상은 무음이며 인코딩 시간축 검증을 하드웨어 정상속도 영상 수락으로 올리지 않는다.

새 일반01의 타이틀→오프닝skip→실제 주막·필수 대화·출발은 실행했다. 그러나736k triangles의 SwiftShader frameTime이 약4166ms로,90초 동안 출정 timeline 약1.4166초/거리0에 그쳐 검사가 실패했다. pageerror는 없었다. 원시 실행/영상은 `normal01/`에 보존했으며 정상속도 연출 PASS가 아니다. 첫 타이틀의 강제click도 실패하여 별도 보존했고, 실제 DSS idle/비inert 준비 후 정식 입력으로 수정했다. 실기 연출 수락은 여전히 열려 있다.

정식 native05와08에서 실제 여정UI→출발→진입 대화→보행→Space 이륙/착지→pause/pagehide 저장→reload→타이틀 이어하기를 관찰했다.05는1430→1363.309→1337.059 이동력,51틱=1.7초/wall17.470초였다.05 검수는 경사revision2 직전이지만 전원 생존이므로 바뀌지 않은 생존 경로에만 재사용한다.08은 최종revision2에서1430→1362.805→1336.555,52틱=1.733초/wall20.481초였다. 실제 정착 후 paused106=title저장106→Continue116에서도 발점차0,HP/MP/receipt 보존·pageerror0였다.08의 첫 정지 비교 FAIL은 미끄럼 velocity(−.0436,1.0648,−.4122)m/s가 남아 clock71→80에서.234514m 움직인 것이었다. 타이틀 저장clock71의 위치·속도는 정확히 같았다. 이를 복원 오차로 단정하지 않고 원 FAIL을 보존한 채 실제 정착을 기다려 같은2cm 기준으로 재검수했다. 게임 clock/grounded/몸체를 대입하지 않았다. 두 성공 실행의 PNG각3장을 직접 열었고 pause가 가린 영역과 정상속도·실기·음향 미검수를 명시했다(`native05-software-summary.json`, `native08-software-summary.json`).

05·08 HMAP을 실제 에디터에서 import하고 F5 custom 전투의 보행·이동력 감소·Space 이륙/착지를 확인했다. 닫은 뒤 `ed.snap`은 원천과 정확히 같았고 임시 session payload가 제거됐다. 두 HMAP의 전후 SHA와 pageerror0도 확인했다. 어댑터의 stage1 표시는 실제 `mapId=act1-05-cte3`/`act1-08-cte3`와 구별한다.05의51틱=1.7초에는 wall63.983초,08의50틱=1.667초에는 wall55.430초가 걸렸다. 성공 PNG각1장을 직접 열었으나 pause와 근경 식생이 중앙을 가려 전체 clipping·미술은 미판정이다. 최초05의 Space timeout은 부모 editor canvas에 남은 키보드 초점 때문이었고, 실제 child HUD에 초점을 둔 뒤 같은 Space 입력으로 통과했다. 제품 입력 코드는 바꾸지 않았다. 그 최초 실행 중 검수 helper의 문서와 CLI 덮어쓰기 guard만 바뀐 사실도 별도 보존했으며 전체 source 불변 PASS로 기록하지 않았다. 새 두 실행에서는 preflight 파일의 전후 SHA가 일치했다.

검증된 native 소프트웨어 driver 두 개는 `topview/tests/native05_08_f5_smoke_software.py`와 `run_native_smoke_software.py`에 Source로 보존했다. 실행했던 원본에서 repo root를 가리키는 `parents[3]`을 새 위치의`parents[2]`로 바꾼 차이만 있으며, 역대조 SHA와 새 위치의4개 `--check-only`를 확인했다. 이4회는 경로·의존성 준비 확인이며 새 브라우저4회 PASS로 합산하지 않는다. 원 실패·성공 driver와 JSON/PNG는 기존 `_local` 경로에 그대로 있다.

복귀·통신 실패는 별도5조건으로 확인했다. 이전 완료·level16을 준비한 명시 fixture의 일반02 패배→실제01 주막→같은02 새 세션, 일반10/디버그10 패배→실제09 쉼터→같은10 새 세션이 통과했다. 휘겸의 실제 불굴은 첫 치명상을 견뎌 두 번째 실제hurt로 패배시켰으며 passive/HP/dead를 대입하지 않았다. 합류 인원은 이전 장의 canonical recruit에서 정했고 성장·장착·clear를 전후 정확히 비교했다. 새 context 둘에서 실제03 packet GET만 한 번씩 abort해 재시도→03의 연결된 renderer/첫 frame, 타이틀 복귀→실제 DSS를 각각 확인했다. pageerror0이며 각 offline의 의도한 console2건은 원시 기록으로 분리했다. 원13PNG를 모두 직접 열었다(`rest-recovery-software-run1`). 자연 플레이로 얻은 승리·패배 증거는 아니다.

그 실패 화면에서 떠 있던 인물 이름·대화 표식을 발견했다. 첫 CSS 보완 뒤에도 아직 3D 표식으로 변환되기 전의 여정첩/허공터/출발3버튼이 남아 run2는 FAIL이었다. 준비/failed에서 `.ui2-rest-targets`와 기존 `.rest-actions`를 모두 숨기도록 두 규칙을 적용하고 공식 build 후 같은 조건·같은 assertion으로 재검수했다. run3의 offline retry/title2조건이 통과했고 PNG4장을 직접 열었다. 실제 인물2·대화2·기존 소품 버튼3개가 hidden이며 오류 영역의 재시도/타이틀 버튼은 visible/enabled/noninert/실제 center hit였다. 복귀 뒤 ready=true UI도 정상 표시됐다. CSS35544B의 local/served SHA `9e436d86a0238d8e0e8532e00337c614e483fb126a38f66bad6e6ada24b070e0`가 같고12개 source가 실행 중 불변이었다. 원 run1 PASS/run2 FAIL은 바꾸지 않았다(`rest-recovery-software-run3/direct-review.md`).

이 회귀 Source는 `topview/tests/rest_recovery_matrix_software.py`에 보존했다. 원 run1의 일반 복귀/공통 helper/CLI/main 함수는 AST가 같고, offline 함수는 run3에서 실제 실행한 강화 검수와 같다. Source의 설명·기본 선택은 원래 전체3+2 matrix로 되돌렸으며 CSS fingerprint를 추가했다. 복사·import·CLI 기본값 검사만으로 새 브라우저5회 PASS를 주장하지 않는다. 원시 화면·저장·로그는 Git 밖에 보존한다.

## 쉼터 원천과 편집

실제 쉼터는 `rest-act1-01`, `rest-act1-03`부터 `rest-act1-09`까지다. 02는 독립 쉼터가 없고10은 저작에서 비활성이다. 존재 여부는 공식 컴파일 결과의 `campaign.rest`에서 읽는다. 실패한 장과 보여 주는 쉼터는 별도로 저장한다.

지형은 `topview/editable/cte/act1-NN/final.hmap.json`, 쉼터 방향·중심·기존 Location은 같은 폴더의 `campaign.json`과 HMAP Location에서 편집한다. 새 임시 맵이나 보이지 않는 바닥을 만들지 않았다. 03~09의 `authoring.restRestoration`에는 복원한 자연 원천과 patch 범위·기존 편집 recipe를 기록했다. 09/10의 공유 지형은 함께 재컴파일한다.

01의 경로 제어점·혼매듭·한지 등불·인기척·실루엣·카메라 Location과 편집 절차는 [V4 정본](WORLD_3D_ACT1_TAVERN_DEPARTURE_V4_PLAN.ko.md)을 따른다. 이번 후속은 최신 원천을 구판으로 교체하지 않는다. 실제 support·편집 진단·Location/소품 ID 기반 사건 타이밍을 유지한다.

## 검증 수준과 남은 외부 조건

Node/TypeScript의 실제 engine·CTE·GLB·저장 시험과 실제 브라우저 입력을 구별해 기록했다. terminal death, 강제 초기 배치, N2/3 등의 격리 fixture를 정상 승리·자연 전투라고 보고하지 않는다. 브라우저는 `/`의 정식 entry와 실제 native loader를 사용한다.

이 환경에는 `/dev/dri`가 없고 Chromium의 WebGL은 SwiftShader다. 세로/가로 viewport는 실제 모바일 기기가 아니다. 소프트웨어의 정상 크기 화면·축소 raster 진단과 실제 하드웨어 GPU의 정상 속도 영상·음향을 구별한다. 듣지 않은 음향, 보지 않은 PNG, 접근하지 못한 공개판은 PASS로 기록하지 않는다.

기준부터 실패한 `campaign-transition-regressions.mjs`의 첫 snapshot 검사와 `rest-hub-journey-flow.mjs`의 DOM double `cloneNode` 오류는 각각 baseline과 대조했다. 새로 생긴 terminal panorama 회귀는 수정해 해당 조건을 다시 통과했다. CTE의 prop hull과 visual terrain을 같다고 비교하던 구가정, bicubic 경계 입력을 선형 지표로 가정하던 시험은 현행 계약에 맞는 독립 해석 입력으로 교정했다. 구 실패 로그를 지우거나 PASS로 재명명하지 않았다.

## 출시 상태

revision2의 공식 `npm run build`와 TypeScript 검사,22개 파일의 집중 회귀207/207이 통과했다(`build-final-rev2.log`, `typecheck-final-rev2.log`, `integrated-final-rev2.log`). 이후 아래의 실제handoff 결함을 수정한 원천에서 다시 공식build·TypeScript·23개 파일216/216을 확인했다(`build-handoff-viewport-guide.log`, `typecheck-handoff-viewport-guide.log`, `integrated-handoff-viewport-guide.log`). 중복되는 회귀 수를 합산하지 않는다. 실제 native는 `core.50c36409a6654fea.mjs`/`native-main.d785e1fca20a16c7.mjs`이며 campaign-rules는`2c359673d32503a5`다. 변경 없는 lab·DSS 두 gzip은 매build 뒤 압축 해제 바이트 동일을 확인한 뒤 기존 압축 바이트를 보존했다. 최신 current/previousFiles/보호 web graph1714파일의 길이·SHA256도 일치하고 literal native graph145파일이 존재한다(`web-graph-all-handoff-viewport-guide.json`, `active-graph-handoff-viewport-guide.json`). 이는 로컬 파일 검사이며 공개 접근 증거가 아니다. 남은 브라우저 검수는 사용자 지시로 중단했다.

실제 새 일반01 run4는 타이틀→프롤로그 실제2초hold→주막4행→출정 실제2초hold→native01에 도착했다. instance 관찰은 원본mount 이후 설치하고 첫3render 뒤 원래메서드를 복구했으며 page/console/observer 오류는0이었다. 그러나 중복되는 blocking exit guide가 첫3프레임의 카메라를 출구로 빼앗아 마지막 출정eye와56.898m 차이가 났다. guide를 읽은 뒤에도 실제 출정canvas960×640과전투960×530이 달라 eye가1.996593m 바뀌었다. 이 실행은`FAIL_SCOPED_HANDOFF_LENS`이며 정상진입PASS로 재명명하지 않는다. 실제01 저장 원본57256B/SHA`26871d0e1f63ce44f8ec9e0b24e5601b50fc85528127ef8582b6c6c942a58cd8`과 원시report/PNG를 보존했다.

첫 결함은 실제canonical CTE01에 저작된 목적지live한줄이 있는 경우에만 중복guide를 붙이지 않도록 수정했다. 목표 판정·마커·HUD도움말·후속story일정은 유지하며 다른장/2D/허공터/custom/목적지없는경우와 기존저장reader의Continue는 보호한다. 두 번째는 출정 시작·resize 때 실제CSS의 전투표시영역을 숨긴ID/엔진없는임시배치로 동기측정하고, 기존전술전환말미에 휴식터canvas실제bounds/buffer/aspect를 함께 수렴시킨다. native HUD·피킹·터치의 소유권은 바꾸지 않는다. viewport4회귀와 실제Story.start/atExit/기존guide저장 회귀를 포함한216개는 통과했다. 수정후run5 실제첫01의eye/target오차약1.4e−13m·viewport/FOV/zoom/aspect차0·모델head차.025846px와실제MOVE/Space착지/AIM발사를관측했다. 다만사용자지시로578.985초지점에중단했으며원raw는FAIL_OR_INCOMPLETE로보존했다. 같은handoff의lastRestPNG·01출구→02chain·02안정8frame/mobileCSS는미완료다. first-battlePNG에서livebark가실제head를가리는국소UI-01FAIL도확인했다. 이기능부분통과를연속미술·실기·음향PASS라고보고하지않는다.

후속 저장 회귀는 앞의207개에 단순 가산하지 않는다. 수정한 owning suite를 다시 실행해 휴식터14/14·전환15/15·Full3D 저장7/7을 확인했고, 기존7장 standalone 이행 suite도 그대로 통과했다. 실패 UI의 두 CSS 규칙은 별도 공식 build(`build-rest-failure-legacy-controls.log`)와 실제 offline2조건으로 확인했다. 이후 TypeScript도 다시 exit0였다(`typecheck-rest-recovery-checkpoint.log`). 이 후속은 물리·기예 원천을 바꾸지 않으며 GPU/frame 성능·정상속도 연출·공개 수락으로 확대하지 않는다.

master 통합 commit과 Pages 배포 SHA는 아직 없다. 현재 VERIFIED_PUBLIC은0/39다. 사용자 요청서 §7 OPS-01의 “필수 실패 상태에서는 불완전한 기능을 정상 운영판에 병합하지 않는다”와 미확인 실기·공개 조건을 유지한다. 최종 수치·실패·외부 차단과 commit/공개 상태는 검수 후 이 절에 확정한다.
