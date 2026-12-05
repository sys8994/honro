# Full 3D 통합 수정 검수 기록 — 2026-12-06

현재는 통합 후보 검수 중이다. **39/39 완료 또는 정식 배포 완료 보고가 아니다.** 사용자 첨부 수정요청서의 37개 ID와 후속 2개 ID를 그대로 추적한다. 아래의 구현·격리 시험·소프트웨어 화면 검수는 필수 조건 전체의 합격과 구별한다.

## 기준과 추적 원천

- 작업 기준 `origin/master`는 `44424c083cd3664c15bc21e29cffa67f4ff52626`이다. 독립 worktree와 `codex/full3d-fix-20261206` 브랜치를 사용한다.
- 사용자 원문 SHA-256은 `480712aa182161192f6d755cb9c7de5fb754f97b4e593922284056b0361edd9d`이다. 원문과 하위 수락 조건은 `_local/reports/full3d-fix-20261206/REQUEST.md`, 상태 장부는 같은 폴더의 `WORKLOG.md`에 보존한다.
- 이 폴더의 `physics.md`, `identity.md`, `ai.md`, `combat.md`, `skills-engine.md`, `camera-ui.md`는 담당별 실행 사실과 실패 이력이다. 원시 JSON·PNG·영상·로그는 `_local`에 두며 Git에 넣지 않는다.
- 기존 정리 R3의 삭제·이관, 다른 worktree와 원천 모델을 보존했다. 최종 통합 SHA·보호 발행 그래프·Pages 결과는 아래 출시 절차에서 별도로 확정한다.

## 후속 두 요구의 분류

`CAM-04`는 기존 `CAM-03`의 렌즈 조정에 추가된 **행동 배우 식별과 턴 센터**다. 하부의 밝은 금색 링, 상단 화살표, 아군·적·동맹의 실제 턴 전환을 한 행동 소유자에 연결한다. 짧은 가로 화면에서는 화살표를 HUD 아래와 머리 옆으로 옮긴다. 발사 후 투사체를 따르는 기존 카메라와 명시적 컷씬의 소유권은 유지한다.

`AI-03`은 `AI-01`, `BUG-02`, `PHY-09`, `PHY-13`에 걸친 **무진행 턴의 원인 수정과 보완책**이다. queued 명령을 실제 이동으로 세던 문제, 충격 cause 잔류, 한 번의 동기 A*가 13초를 막던 문제, 실제 긴 몸체 안의 목표점, 경사 제동의 잔류 속도를 구분해 고쳤다. 마지막 보완은 전투 시뮬레이션5초(30Hz의150틱) 동안 의미 있는 결정·실제 진행이 없는 행동의 취소다. 저속 렌더에서는 벽시계5초보다 길다. 정상 비행·낙하·후속 공격을 5초라는 이유만으로 잘라내지 않는다. 후속 스트레스 검사에서 실제 사망 형상 확장이 나무 안에 겹쳐 물리 시간이 멈추는 별도 원인도 찾아 수정·검수 중이다.

## 39개 ID의 구현과 실제 확인 범위

모든 행의 master 통합과 공개판 검수는 현재 미실행이다. `구현`은 해당 코드가 존재한다는 뜻이며, 각 행의 남은 조건까지 합격했다는 뜻이 아니다.

| ID | 원천 변경과 실제 확인 | 남은 수락 범위 |
| --- | --- | --- |
| BUG-01 | 실제 packet의 rest catalogue, 목적지/쉼터/저장 세션 분리. 실제02 패배 fixture→01 주막→02 새 세션 UI PASS. 장비 transaction의 profile 교체도 같은 여정으로 처리 | 일반02·10·직결 승리·오프라인 실패·이전 저장의 최종 흐름 |
| BUG-02 | seed1234567의 tick14 관통 FAIL→finite face/edge 재검사와 동시 지지면 반력. 실제01 양 교량 보행·점프·외력 스캔 | 최종 물성의 스캔 재확인, 실제 사고 좌표 미상, 실기 이동·공개판 |
| PHY-01 | MOVE Space 점프/AIM 충전·release의 소유권 분리. 실제 PC8·세로4·가로4 입력 확인, Ctrl 드래그 보존 | 최종 native·일반01 입력·공개판 |
| PHY-02 | 기존 H×1.2 한 번 유지. 4인 높이1.38/1.20/1.56/1.26m와 실제 HPX 점프 회귀 | 실제 구렁/턱 탈출과 정상 속도 착지 모션 |
| PHY-03 | 실제 치명 J/속도 기반의 saved death orientation, 실제 GLB의 downed metadata와 같은 hull/부착 방향 | 정상 속도 여러 방향 사망의 시각 평가 |
| PHY-04 | 일반 grip1.30. 재질별 마찰·한계경사·수동 SI 정지거리·시체 회귀 | 실기 조작감과 실제 미술·밸런스 평가 |
| PHY-05 | `.10/ln(20)` 응답, 유한 추진력·접지 예산. waypoint 접근 제동과 실제 관성이동 비용 일치, 경사 중력 feed-forward | 정상 속도 보행·정지·반전의 체감 |
| PHY-06 | 일반 공중 family의 mass1.30과 외형.80을 독립 적용, 기존 공격 관용 영역 보존 | 실기 외형·피격·사망 비교 |
| PHY-07 | 기존 화살 J×.5가 한 번 적용됨을 실제156.6/271.44N·s로 확인. 새 grip의 실제 O04 거리 기록 | 정상 속도 생존/치명 넉백 밸런스 평가 |
| PHY-08 | 128active+36분기에서417hurt/313J·수식 위반0. 실제 direct 폭발5계통의 J누락21회귀, echo/구판 child 및 중간Continue5회귀 추가. 구판 분열 dispatch와 실제N예산 누락 수정 | 최종 native의 실제 입력·화면·실기 |
| PHY-09 | 실제 finite 접촉·정산, stale cause 해제, 경사 제동, 공중 시체의 실제 중력·마찰. 정상 긴 낙하 보존 | 최종 통합 gate trace와 정상 속도 장면 |
| PHY-10 | 기존 manifest 한 원천에서 38모델의 headless geometry 생성. 관용 hitbox 보존. S06의 실제 strike COM 정합 | 실제 모델/hull·하체/발·복층 차폐 화면 |
| PHY-11 | clock와 plain receipt 저장·복원. 15/30/60Hz, culling·midjump Continue의6조건에서91틱/5receipt·GLB TRS·발사점 exact parity | 정상 속도 동작·음향·실기 |
| PHY-12 | Ctrl jump·고정고도 반탄파·bandContact·독립 서사 DOM 등 대체 경로 정리. 보존 소비자와 실제 dispatch graph 기록 | 최종 build와 보호 발행 그래프 |
| PHY-13 | 동일 baseline packet01/03/08·실제24/48인 ABBA의 물리P95 .536~1.355ms. 최종08 영향 재측정 .588~1.059ms/AI guard0. 단발 사망교정 중앙5.455ms, 보수P95 13.896ms | 단발max67.711ms 원인 미특정, GPU frame·과거 heap 인과·실기 |
| AI-01 | 실제 foot/support로 waypoint·비용 판단. cooperative CTE 계획과 bounded partial route, 실제 근접 사선 기회. 실제74행동 회귀 | 정상 속도 실제 보행·접근 영상 |
| AI-02 | 공통 movementBudget 한 원천의1.30, 사용 비율 보존. real frozen core+새 adapter의 새 전투/Continue×3/증원 확인 | 최종 native·실제 일반/디버그/허공터 |
| CAM-01 | 실제03의 clear/머리만 partial/완전가림 직접 열람. 대상 HP 픽셀96/96/0. 실제 collision와 cutaway를 따르는5표본·80ms cache | 휴지 창 비용 재측정과 실기 frame |
| CAM-02 | 실제 A09 각도−30/0/40/60/80×3viewport의15장. pitch 약31/13/−11/−23/−35°, FOV50 유지 | 정상 플레이·실기 입력 |
| CAM-03 | 공통 tactical 거리.85, pitch42°, focus.62. 가로 정수리의 HUD 가림 보완 | 최종01 마지막/첫 렌더의 실제 연속성 |
| UI-01 | live bark 크기/폰트 확대, engine와 입력을 멈추지 않는 경로 회귀 | 정상01 목적지 한 줄의 실제 화면·폰트/tick |
| UI-02 | 실제4인×84선택×3viewport252변경의 위치 이동0px, 내부 border0. 실제3화면 직접 열람 | 최종 native·공개판 |
| UI-03 | 실제03의 구 녹색 패널을 공통 image shell로 교체, active311tuple/14speaker 분류. 기존19 문서 원문/무초상 shell 보존 | 최종 native·공개판 |
| REST-01 | 03~09 자연 원천을 기존 편집 명령으로 복원. 전투 정점 변화0,09/10 동형. 7camp×3viewport의21PNG 직접 열람, 명백한 blank/exploded/clipping 없음 | 실기 정상속도 미술 |
| REST-02 | class별 고정 자리·담허 실제 통나무/좌면/발·동행 중심 모닥불. 21조건에서54개 자기 버튼/대화와6개 다른 역할 교차를 찾아 실제 자세 기반 UI 영역 보정 | 동일21조건 전체rect·이름·실제조작 재검수 중, 실기 구도 |
| REST-03 | 한 ‘출발’ 표식→새 출정/이어하기. 실제03 모달/취소/동일 저장 세션 재개와02 실패 후 재출발 확인 | 최종 native·10/이전 저장·오프라인 |
| REST-04 | 인기척/발견 대사 유지, 시작 목적지 한 줄 live. 출정 마지막과 전투 첫 화면의 공통 lens 인계 | 실제 연속 영상·첫 프레임 수치·실음향 |
| SK-01 | O16의 root 관용 판정과 child 판정 정합. 실제 stag 피해0→90(rank1),253(rank8). terminal J/preview 정합 | 최종 통합 실제 입력·화면 |
| SK-02 | 실제 먹귀 R=max(기존×1.2,동경지M13). 포획 경계/벽/보스/HP전달·저장 회귀 | 실제 범위·포획 화면 |
| SK-03 | 64 active 표,56각도형의 min/default/max168 actual launch. 비각도8의 기존 의미 명시. 음각 실제 설오 socket 재샘플 | 최종 통합 실제 UI와 대표 높이차 |
| SK-04 | S01/S04/S06/S13/S15 flight~착지 recovery grip1.50, 실제 종료·취소·사망 복원 | 정상 속도 돌격·착지 제동 |
| SK-05 | actual 효과 형상과 preview 공유. M04/M05/M09/O16/M11·진목 범위 및 lifecycle 정합, preview의 live HPX mutation 제거 | 최종 실제 guide/VFX·대표 발사 |
| SK-06 | M11의 중력/N회 finite 반사/실제 곡선+최종 직선. v2 실제 validator→Continue. 구v1 비행만 확인식 재시작·취소 원본 보존 | 실제 UI 발사·흰 곡선·차폐 화면 |
| SK-07 | 5진목×8경지 신규 cast의+1턴/+2m. revision2 snapshot, 구 저장/비행의 기존 효과 유지 | 실제 설치·만료/축지·05 퀘스트 |
| SK-08 | O09 전향에서 side와 독립인 stable actor identity. 실제 전향·새 저장/재개·원 모델/물성 회귀 | 실제 전향·시체 화면 |
| SK-09 | O06~10/OP01의 J0 유지. bone-local 종이·시체 orientation·저장·화살과 공존 회귀 | 정상 속도 종이 잔존·발동·시체 화면 |
| OPS-01 | 최신 master 독립 worktree, 파일 소유권 분리, 현행 정본 갱신. 중간보존 e14efe6를 작업 브랜치에 push | 최종 commit·보호그래프·master 통합·Pages와 공개판 |
| CAM-04 | 실제03 PC/세로/가로의 턴 링/화살표/센터 직접 열람. 가로 HUD와 얼굴 겹침 수정 | 최종 native·실기·공개판 |
| AI-03 | 실제 HPX/계획/사선 원인 수정, 5초 무진행 보완. 정상 긴 낙하/다른 행동의 투사체 보호 | 최종 일반 플레이·실기·공개판 |

## 수치와 저장 정책

일반 grip1.30 뒤 돌격 동안1.50을 합성한다. 화살 .5와 일반 점프 H1.2를 다시 곱하지 않는다. 공중 mass와 visual scale도 서로의 산식에 재적용하지 않는다. O04는 기존 J를 유지했으며 새 물성의 actual human/ghost 이동은 rank1 .1496/1.0258m, rank8 .2042/1.4051m다. 이것만으로 체감 밸런스 합격을 선언하지 않는다.

PHY-08의 장비 파생에서 명시 예산이 없던 두 경로는 이번 위임 안에서 보수적인 초기값을 선택했다. A02는 마지막 terminal의75%, 마무리 총25%를 실제 대상 N으로 나눈다. 관통의 기존 η·속도·피해는 보존하며 미발생 몫을 이월하지 않는다. O01의 장비 귀환은 피해 계수와 독립인40N·s를 사용하고 기존 폭발80을 유지한다. 이미 폭발에 맞은 같은 target은 귀환에서 제외한다. 이 값은 과거의 사용자 승인값이라고 보고하지 않는다.

반탄파 구v1은 과거 XY 반사의 곡선 이력이 없어 v2의 실제 중력 궤적으로 손실 없이 복원할 수 없다. 실제 구v1 중간비행의 campaign snapshot만 기존 확인식 전투 재시작 대상으로 분류한다. 취소는 원본을 보존하고 확인은 성장·장착·완료·기존 ledger를 보존한다. 무비행·다른 기예·v2·practice/custom/workshop을 일괄 무효화하지 않는다.

HPX는 기존 몸체 안에 plain motion receipt를, battle에 작은 clock을 저장한다. 새 epoch Symbol은 runtime WeakMap에만 둔다. 구 저장의 물리 상태도 유지하며 없는 과거 receipt를 새로 꾸며내지 않는다. 실제 pair impact의 접점은 상대 좌표가 아닌 두 capsule의 TOI world 좌표로 기록한다.

Three r179의 실제 `compileAsync`가 진행 중일 때 주막을 닫으면 제거된 재질의 `currentProgram.isReady()`를 읽어 오류와 미완 Promise가 남는 별도 결함도 수정했다. 같은 renderer의 warm lease가 native compile reader 전부의 종료까지 해당 GPU 자원만 보존한다. DOM·RAF·옛 배우/하늘의 표시 소유권은 즉시 해제한다. 실제 title/다른 쉼터/사전 warm 취소의3조건과 최종 build 후 title취소에서 pageerror0·중간dispose0·native Promise 완료를 확인했다. 무한대기 timer를 추가한 수정이 아니다.

실제08의 합법적 치명타 뒤 사망 형상이 나무 안에 겹치면 ground t0만 반복하던 결함을 재현했다. 실제 inside를 포함한 최소 signed gap은−.350681m다. 유한 prop 면·edge·vertex의 실제 겹침이 확인된 사망 전환에서만, 한 번에 최대5cm/최대16회의 국소 분리 후보를 검사한다. 기존 지지면·실제 sweep·경계·다른 소품을 보존하고 J/속도/피해를 추가하지 않는다. 동일 재현의 교정9회·총이동.359512m·잔여겹침0,27조합의 정체/잔여시간0을 확인했다. 접촉 정보는 해당 전환 안에서만 재사용한다. 최종 교량984입력은960개 유효 초기점과24개 초기 기하제약을 분리하며, strict solidAt 경계42건 중41개는≤1e−7m 수치경계,1개는기존1mm skin 안의.160mm다. skin 초과 누적 관통은 없다.

CPU2ms 수락은 위 동일 입력의 physics P95에 한한다. 이전 baseline보다 평균P95가 약.239~.672ms 증가했으므로 속도 향상이라고 보고하지 않는다. 교정 전 단발 사망20표본의 중앙20.28ms는5.455ms로 줄었지만, 보수적인 표본 최댓값13.896ms는 남는다. 최종08 48인 한 회차의 단발max67.711ms 원인은 확인하지 못했다. GC라고 추정하거나 전체 frame18ms·하드웨어 성능 PASS로 바꾸지 않는다.

## 쉼터 원천과 편집

실제 쉼터는 `rest-act1-01`, `rest-act1-03`부터 `rest-act1-09`까지다. 02는 독립 쉼터가 없고10은 저작에서 비활성이다. 존재 여부는 공식 컴파일 결과의 `campaign.rest`에서 읽는다. 실패한 장과 보여 주는 쉼터는 별도로 저장한다.

지형은 `topview/editable/cte/act1-NN/final.hmap.json`, 쉼터 방향·중심·기존 Location은 같은 폴더의 `campaign.json`과 HMAP Location에서 편집한다. 새 임시 맵이나 보이지 않는 바닥을 만들지 않았다. 03~09의 `authoring.restRestoration`에는 복원한 자연 원천과 patch 범위·기존 편집 recipe를 기록했다. 09/10의 공유 지형은 함께 재컴파일한다.

01의 경로 제어점·혼매듭·한지 등불·인기척·실루엣·카메라 Location과 편집 절차는 [V4 정본](WORLD_3D_ACT1_TAVERN_DEPARTURE_V4_PLAN.ko.md)을 따른다. 이번 후속은 최신 원천을 구판으로 교체하지 않는다. 실제 support·편집 진단·Location/소품 ID 기반 사건 타이밍을 유지한다.

## 검증 수준과 남은 외부 조건

Node/TypeScript의 실제 engine·CTE·GLB·저장 시험과 실제 브라우저 입력을 구별해 기록했다. terminal death, 강제 초기 배치, N2/3 등의 격리 fixture를 정상 승리·자연 전투라고 보고하지 않는다. 브라우저는 `/`의 정식 entry와 실제 native loader를 사용한다.

이 환경에는 `/dev/dri`가 없고 Chromium의 WebGL은 SwiftShader다. 세로/가로 viewport는 실제 모바일 기기가 아니다. 소프트웨어의 정상 크기 화면·축소 raster 진단과 실제 하드웨어 GPU의 정상 속도 영상·음향을 구별한다. 듣지 않은 음향, 보지 않은 PNG, 접근하지 못한 공개판은 PASS로 기록하지 않는다.

기준부터 실패한 `campaign-transition-regressions.mjs`의 첫 snapshot 검사와 `rest-hub-journey-flow.mjs`의 DOM double `cloneNode` 오류는 각각 baseline과 대조했다. 새로 생긴 terminal panorama 회귀는 수정해 해당 조건을 다시 통과했다. CTE의 prop hull과 visual terrain을 같다고 비교하던 구가정, bicubic 경계 입력을 선형 지표로 가정하던 시험은 현행 계약에 맞는 독립 해석 입력으로 교정했다. 구 실패 로그를 지우거나 PASS로 재명명하지 않았다.

## 출시 상태

최종 공식 `npm run build`와 TypeScript 검사,22개 파일의 집중 회귀200/200이 통과했다. 실제 native는 `core.50c36409a6654fea.mjs`/`native-main.d785e1fca20a16c7.mjs`다. 변경 없는 lab·DSS 두 gzip은 압축 해제 바이트 동일을 확인한 뒤 기존 압축 바이트를 보존했다. 현재/보호 web graph1714파일의 길이·SHA256도 일치한다. 남은 브라우저 기능 검수는 진행 중이다.

master 통합 commit과 Pages 배포 SHA는 아직 없다. 현재 VERIFIED_PUBLIC은0/39다. 사용자 요청서 §7 OPS-01의 “필수 실패 상태에서는 불완전한 기능을 정상 운영판에 병합하지 않는다”와 미확인 실기·공개 조건을 유지한다. 최종 수치·실패·외부 차단과 commit/공개 상태는 검수 후 이 절에 확정한다.
