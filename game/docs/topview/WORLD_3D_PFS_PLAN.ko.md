# PFS — Full 3D 성능 안정성 전수 조사 및 Freeze 근절 기획

> **2026-12-22 후속 기록** · [PFS-4 실기 결과](WORLD_3D_PFS_M4_REPORT.ko.md)에서 HUD 개편 통합 전후의 검증 조건, 휴식터 카메라·GPU 준비·복구 조치와 남은 정지를 구분했다. P000 미종결.

> **2026-12-22 진행 기록** · 사용자 위임으로 [PFS-3 로컬 PC 실측·수정](WORLD_3D_PFS_M3_REPORT.ko.md)을 진행했다. 첫 진입 시 수 초 정지를 줄였다. 근거리 조준 제보의 동일 재현과 모바일 실기 등은 미확인으로 P000은 열어 둔다.

> **2026-12-21 진행 기록** · 아래 지시와 승인 범위는 조사 착수 시점의 기록이다. 이후 사용자가 PFS-2 구현과 검증 통과 후 master 통합·Pages 배포를 승인했다. [PFS-2 결과 및 PFS-3 실기 검증 항목](WORLD_3D_PFS_M2_REPORT.ko.md)에서 최신 판정을 확인한다.

- 일자: 2026-12-21 KST. 상태: PFS-1 착수용 기획; 구현·성능 수락 전.
- 우선순위: P000 (정상적인 게임 진행을 방해하는 수 초 정지). 일반적인 FPS 미세 개선보다 우선.
- 조사 착수 기준은 **실행 시점의 최신 origin/master SHA**. 이 기획을 작성할 때 확인한 master는 acf7a475c7d942f948957e1e2fd2985de72fa890, 아래 조준·렌더링 코드의 조사 앵커는 c43ea68009ecb098e6f16cbe8050f0f04b29e654였다. 병행 변경이 있으면 최신 실제 경로로 재확인한다.
- 근거: 사용자의 PC·모바일 플레이 중 빈번한 수 초 Freeze 제보. SLT-3 성능 종결 보류 및 독립 계측; SLT-4는 광원·그림자 최적화 작업으로 별도 진행 중. PFS는 SLT의 로딩 연출이나 콘텐츠 작업을 재수행하지 않는다.

## 1. 목적, 범위, 단계

목표는 특정 스킬 하나의 속도 개선이 아니라 **혼로 3D 정식 런타임에서 발생하는 모든 중요한 프레임 정지 원인을 찾아내고, 원인별로 현실적인 근절 계획을 확립하는 것**이다. 단편적인 최적화 코드를 추가한 뒤 평균 FPS로 수락하는 방식을 폐기한다. 실제 지연의 임계 경로를 객관적으로 분석한다.

| 단계 | 목적 | 허용 범위 |
|---|---|---|
| PFS-1 (이번 작업) | 전수 원인 분석, 재현, 계측, 원인 분류, 구조적 결함 및 수정 기획 | 정식 소스 읽기, 격리된 조사용 계측·재현 fixture·A/B 실험, 보고서. **제품 수정·최적화 구현 불가** |
| PFS-2 (별도 승인 후) | 입증된 주요 원인의 근본 해결 | 원인별 공통 원천 수정, 최소 회귀 테스트 및 성능 비교 |
| PFS-3 (별도 승인 후) | 통합 안정성, 잔여 병목 및 종료 검수 | 실기 PC/모바일, 반복 전환·장시간 사용, 동일 품질 검증 |

PFS-1에서 새 기능, Worker/새 엔진/전역 스케줄러/풀/LOD를 도입하지 않는다. 임시 실험 코드는 별도 worktree/실험 브랜치 또는 로컬 조사 패치에 격리한다. 정상 제품의 로직이나 품질은 변경하지 않으며, 필요에 따라 진단에서만 일부 연산을 건너뛰거나 고정할 수 있다. 실험판의 결과를 수정 완료로 보고하거나 master/Pages에 배포하지 않는다. PFS-1에서 원인을 발견해도 먼저 기록하고 수정은 PFS-2로 인계한다. 예외로 기존 정상 실행 경로에 조사 계측을 삽입해야 하는 경우도 제품 반영 없이 격리하고, 원래 동작과 동등한지 확인한다.

원인 탐색은 광범위하게 하되 무관한 에디터·오프라인 제작기·폐기된 2D 경로·모든 장 클리어·자산 파일 전체의 기계적 독해를 강제하지 않는다. 정식 진입점에서 실제 접근 가능한 실행 경로를 먼저 조사하고 해당 경로가 연결하는 공유 라이브러리·생성물·비동기 작업으로 범위를 확장한다. 모든 주요 런타임 영역을 조사 목록에 올리고, 비용 상위 경로 및 이상 경로는 함수·루프·할당·호출 단위까지 내려간다. 미실행/미확인 영역은 이유와 잔여 위험을 남긴다. 본 문서가 “모든 가능성의 부재를 증명하라”는 무한 작업을 뜻하지는 않는다.

## 2. 필수 제보와 재현 목표

| ID | 사용자 관찰 | 우선 질문 |
|---|---|---|
| F-01 | 설오와 담허가 매우 가까울 때 설오의 1인칭 조준이 수 초 이상 정지, 특히 담허가 예상 피격 대상에 포함될 때 두드러짐 (PC) | 조준 시작, 피격 예측 진입/이탈, 재질 변경, 계속 조준 중 어느 구간인가? 최초만인가 반복도인가? |
| F-02 | 허공터에서 담허 연폭호(M13) 충전/발사/폭발, 특히 폭발 정지 (모바일) | 최초·반복, 단일·다중, 빈 지형·표적·파괴물, 시야/광원 변형 차이 |
| F-03 | 휴식터에서 간헐적 정지, 로딩 전후 및 대기 중에도 발생한다는 제보 | 진입 준비, 첫 공개, 유휴, 모닥불/광원, 카메라, UI 상호작용, 다음 장 준비/인계 구분 |
| F-04 | 3D 전반의 빈번한 Freeze | 장시간 플레이, 반복 전환, 적 턴, 이동/점프, 조준·카메라 전환, 스킬/소환/파괴와 자원 누적 |

사용자의 PC가 브라우저 탭만 멈추는지, 브라우저/다른 앱/OS 전체가 멈추는지, 기기(GPU/VRAM/RAM/OS/브라우저/하드웨어 가속), 발생 시점·회복 여부는 아직 확정되지 않았다. 사용자에게 필요한 최소 항목만 확인하고 답이 없더라도 가능한 조사를 진행한다. 전체 PC 정지/드라이버 리셋이 재현되면 동일 위험 실험을 반복 강행하지 않는다. OS 이벤트·신뢰성 기록/GPU 로그를 확인 가능한 범위에서 수집하고 다음 재현은 안전한 조건에서 진행한다. 자원 고갈·크래시 위험이 있는 실험은 시도 상한과 중단 조건을 정한다. 사용자 실제 저장 데이터 변경/삭제 금지.

## 3. 선행 조사에서 발견한 단서 (정적 확인, 인과 미확정)

다음은 우선 조사할 가설이지 정답 목록이 아니다. 각 항목에서 반증을 시도하고, 증상이 없는 대조군과 비교하며, 다른 핫스폿을 독립적으로 발굴한다. 위치는 위 조사 앵커 SHA 기준이며 최신 코드의 이름/실행 경로를 갱신한다.

### H-01. 프레임 내 동기 예측 시뮬레이션

- [flight.mjs L5-L49](https://github.com/sys8994/honro/blob/c43ea68009ecb098e6f16cbe8050f0f04b29e654/topview/src/flight.mjs#L5-L49): previewFlight는 previewFlightSteps generator의 next()를 끝날 때까지 동기 루프에서 소비한다. private battle snapshot을 structuredClone하고 new e.constructor(b)를 실행한다. 시뮬레이션 시간 horizon은 12.5초이며 별개 추가 루프/월드 펄스가 존재한다. 시뮬레이션 시간은 실제 CPU 시간과 다르다. yield 문이 있어도 플레이어 경로에서는 프레임 간 분할이 아니다.
- [world3d-overlay.mjs L285-L325](https://github.com/sys8994/honro/blob/c43ea68009ecb098e6f16cbe8050f0f04b29e654/topview/src/world3d-overlay.mjs#L285-L325)의 worldAimPreview: 매 호출 wide actorState 및 JSON.stringify 기반 캐시 키 생성, miss 시 e.predict. 각도/고도각/충전값/상태/발사 원점 등이 키에 들어간다. 1인칭 소켓의 미세 자세 변화가 실제 입력과 별개로 miss를 유발하는지 확인.
- [world3d-view.mjs L1615-L1635](https://github.com/sys8994/honro/blob/c43ea68009ecb098e6f16cbe8050f0f04b29e654/topview/src/world3d-view.mjs#L1615-L1635): resolveLens와 presentedLaunch 계산, actor 업데이트와 예측 경로의 결합. 한 프레임에서 실제 호출 횟수 및 호출 순서를 분석.
- AI verify 경로의 읽기 전용 지도 공유/증분 generator 소비와 플레이어 예측 경로의 차이, 초기화/clone/이벤트/충돌/HPX worldBodies/settle/파생 투사체별 비용을 분리한다. 예측 결과·발사 판정 동일성 및 실제 상태 격리라는 기존 계약은 보존해야 한다.

### H-02. 예측용 엔진 생성과 공유 mutable world/경관 충돌 캐시

- [world3d-combat.mjs L60-L69](https://github.com/sys8994/honro/blob/c43ea68009ecb098e6f16cbe8050f0f04b29e654/topview/src/world3d-combat.mjs#L60-L69) 및 [L199-L210](https://github.com/sys8994/honro/blob/c43ea68009ecb098e6f16cbe8050f0f04b29e654/topview/src/world3d-combat.mjs#L199-L210): 엔진 클래스가 공유 world를 캡처하며 생성자는 scenery.restore(this.b)를 호출하고 worldBodies를 구성한다. previewing 플래그는 생성 이후 설정된다.
- [hpx-scenery.mjs L118-L134](https://github.com/sys8994/honro/blob/c43ea68009ecb098e6f16cbe8050f0f04b29e654/topview/src/hpx-scenery.mjs#L118-L134): restore의 fast path는 broken.get(r.id) === r 객체 참조 동일성을 검사한다. 구조 복제된 파손 기록이 있으면 값이 동일해도 miss 가능. resetProps/개별 파손 재적용/movement.sceneryChanged가 실제 발생하는지 센다.
- [world3d-collision.mjs L531-L549](https://github.com/sys8994/honro/blob/c43ea68009ecb098e6f16cbe8050f0f04b29e654/topview/src/world3d-collision.mjs#L531-L549): 공유 충돌 버킷 및 shortNeighborhoods가 바뀔 수 있다. 정상 예측 전후 live battle·공유 world·이동/충돌 revision·캐시·RNG가 바뀌지 않는지 상태 비교. 파손 전·후 및 여러 파손 수량에서 검증한다.
- 이 코드 연결은 정적 확인된 구조이나 실제 정지 기여량, 상태 손상 여부는 미검증이다. 파손 기록 없는 F-01의 설명이라고 단정하지 않는다.

### H-03. 피격 예상 표시 및 1인칭 근거리 렌더

- [world3d-actors.mjs L634-L670](https://github.com/sys8994/honro/blob/c43ea68009ecb098e6f16cbe8050f0f04b29e654/topview/src/world3d-actors.mjs#L634-L670): actorFeedbackStyle/forecast에 따른 setFeedback, 최초 material.clone 및 재질 교체. 새 재질이 항상 새 GPU 프로그램을 만드는 것은 아니므로 실제 링크/컴파일/캐시/생성 수 및 드라이버 대기를 확인.
- 동일 카메라에서 피격 예측과 표시를 독립적으로 실험한다. 근거리 피사체 스키닝, 모션/IK/레이어, 카메라와 피킹/가림, 예상 궤적 리본/버퍼, 그림자 참여와 화면 피복/overdraw도 분리 조사.
- 정상 판정이나 예고 UI를 제거하는 방법은 최종 수정으로 채택하지 않는다.

### H-04. 광원 변형, 그림자 및 GPU 대기 (SLT-3/4 연결)

- [SLT-3 보고서](WORLD_3D_SLT_M3_REPORT.ko.md): 9f48475e 기준 SwiftShader 모바일 크기에서 연폭호 최대 간격 최초 2,809→3,035ms, 반복 1,194→1,350ms. VFX 단독 다중 폭발 비용은 모바일 크기에서 14.5% 감소했지만 실제 전투 정지 개선 불입증. 실제 모바일 GPU 결과가 아니다.
- 산개 표적 대조에서 프로그램 링크 23회, 4광원 슬롯 추가 등과 로그 조회 지연 관측. 진단 선할당은 링크 23→2, 폭발 1,762→1,045ms였으나 로딩 비용 증가 및 다른 표본 악화. 선할당을 정답으로 삼지 않는다.
- world3d-cave-lights.mjs, world3d-light.mjs, world3d-shadow.mjs, world3d-renderer.mjs의 실제 버전과 SLT-4 작업을 확인. 광원 수/가시성/variant, 정적·동적 그림자 갱신/투영, 1인칭 전환, GL 동기 호출/버퍼 업로드/VRAM·비동기 GPU 대기를 분리한다.
- 잔류 폭발만 숨긴 특정 정지 장면의 작은 비용 차이를 모든 VFX 단계에 일반화하지 않는다.

### H-05. 휴식터 및 장시간 정지

- ui2-rest.mjs의 frame/paint, world3d-view.mjs 내 휴식터 render/prepareEntry, world3d-renderer.mjs의 context 소유권·RAF·퇴역·복구, scene-ready/loader 실제 구현 경로부터 추적.
- 모닥불·실용등·그림자, 대기 모션/인물, 화면 크기/DPR 변화와 캔버스 재할당, 장면 준비/인계, 메모리 및 이벤트·렌더러 잔존 가능성을 독립 조사. 휴식터는 H-01에 해당하지 않으므로 공통 병목 또는 별개 원인 가능성 모두 고려.

## 4. 전수 감사 범위 및 탐색 방법

먼저 정식 Pages 루트와 source/build module graph가 같은지 확인한다. AGENTS.md·ARCHITECTURE.md·INDEX.md에서 정본을 찾고 실제 entry, render loop, shared runtime, JS/TS 모듈·Three/WebGL 호출 및 비동기 작업의 연결을 작성한다. 폐기 경로나 테스트 전용 경로를 정식 실행이라고 가정하지 않는다.

| 감사 영역 | 조사 항목 및 위험 패턴 |
|---|---|
| 장면·자원 생명주기 | 부팅/메뉴/로딩/휴식터/전투/결과/전환, import/fetch/decode/parse/build, readiness, preload/warm, listener/timer/RAF/worker/context의 소유자와 종료, 실패·복구·취소 후 잔존 |
| 메인 프레임·입력 | shared/runtime/main.js, RAF·fixed-step accumulator/catch-up, phase/time scale, 중첩 루프, 동기 작업, 이벤트 폭주/중복 처리, UI/HUD resize/layout/style/DOM 및 2D overlay·compositing |
| 예측·조준·카메라 | 1인칭/3인칭/전술, 예측 캐시 miss 사유, snapshot 복제/직렬화/생성, HPX preview/AI 반복, 고각·충전·피킹·가림·피격 표시, 궤적/메시 업데이트 |
| HPX·지형·물리 | 실제 engine tick 및 예측, 광역 충돌/스윕/지원점/탐색/경관 파손·연소/파편/시체/정착·재충돌, 공간 인덱스/캐시 rebuild, 비정상 반복·고밀도, 입력 크기 대비 복잡도, 진행 없는 계산 |
| AI·턴·소환 | 적 턴 계획/후보/경로 탐색, 증분 작업 budget, 접근 불가능 지형/대상, 다중 행동/추가 이벤트, 소환·스킬 연쇄, 계획 작업이 프레임 예산을 넘어가는 경로 |
| 3D 렌더·배치 | scene graph traversal·draw call·triangle·instancing·LOD·frustum culling, 스키닝/bone/IK/poses, 투명도/overdraw/재질, 텍스처·메시·buffer alloc/upload, render pass/viewport/DPR/resize, terrain/water/vegetation/weather |
| 조명 및 그림자 | 실용등/환경등/VFX/광원 슬롯과 program variant, 정적·동적 그림자 범위/캐시/투영/갱신, 중복 pass 및 offscreen 기여, 컴파일·링크·program log/동기 대기 |
| VFX·오디오 | 스킬/상태/파편/연기/잔류/연쇄/환경 이펙트, 생명주기·색·depth·지속 작업, 음원 첫 decode/재생/정리/반복 이벤트, GPU·CPU 비용 구분 |
| 데이터·저장·진행 | JSON/structuredClone/정규화/직렬화, 프로필·세이브·퀘스트·이벤트·리포트·asset cache 및 비동기 요청, 큰 입력/반복 저장으로 메인 프레임 정지 여부 |
| 브라우저·드라이버·메모리 | CPU GC/힙·ArrayBuffer·Texture·VRAM 추정/실제 프로세스 자원, WebGL context lost/restored와 가속/SwiftShader, draw queue/CPU submit/실 GPU 시간/compositor, OS GPU reset·전체 PC 정지 여부 |

각 영역은 최소한 정식 실행 여부, 소스와 호출자·피호출자/스레드, 발생 조건, 실행 빈도와 규모 증가 요인, 자원 수명, 기존 계측/증거, 정적 위험 및 동적 표본, 상태(검증/불검출/미검증/비적용)를 기록한다. 판정할 근거가 없는 영역을 조용히 생략하지 않는다.

정적 탐색은 hot path의 실제 의존 경로를 따라 아래 패턴을 확인한다. 무제한/중첩 반복, 재귀 또는 0-progress, 프레임 내 큰 구조의 복제/정렬/직렬화, 반복 엔진/공간 인덱스 구성, 캐시 key의 변경·무효화, 전수 스캔, 불필요한 깊은 순회, 중복 작업·이벤트, 동적 geometry/material/texture/버퍼, 동기 GL 조회·readback, layout thrashing, 매 프레임 재할당, cleanup 누락, async 완료 뒤 퇴역 객체 접근, context lost 회복 루프. 단지 검색에 걸렸다고 결함으로 판정하지 않는다. 정상적으로 한 번만 실행되는 고비용 작업은 비용과 발생 위치/빈도를 별도 기록한다.

발견된 top-level 병목은 함수·루프·객체 종류/수·입력 크기·캐시 miss 이유까지 내려가 분석한다. 정적 분석에만 의존하지 말고 샘플 프로파일과 event timeline에서 알려지지 않은 상위 비용 경로를 찾는다. 측정에서 새로운 영역이 상위에 뜨면 목록을 추가하고 반복한다.

## 5. 계측·재현 방법론

### 5.1 기준판 및 환경 고정

최신 origin/master를 읽고 실행 SHA, 활성 source/build 판본, 브라우저/OS/가속 여부/GPU/CPU/화면 실제 렌더 buffer 크기/DPR, 그림자·품질·게임 속도, 캐릭터/장비/경지/스킬/거리/높이/각도/충전/카메라/표적/난도/RNG 또는 동일 save fixture를 기록한다. 사용자 운영 저장을 사용하지 않는다. 정식 UI의 정상 흐름과 국소 재현 fixture/진단 모드를 구별한다. 이전 SLT 보고서의 서로 다른 시기·환경 수치를 직접 비교하지 않는다. SLT-4 전후 별도 SHA로 비교 가능하면 원인별 재현 여부를 기록한다. 과거 정상판을 찾을 경우 근거 있는 버전 차이를 좁히되, 이전 빌드의 기능·데이터/미술이 달라 비교가 성립하지 않으면 명시한다. 필요하면 특정 재현을 기준으로 회귀 이력·git bisect를 활용한다.

### 5.2 최소 계측, 프레임별 사건 연결

기존 worldStats/guideMs/projectileVisualMs/lighting.stats()/renderer.info/휴식터 stats 및 SLT/RLS의 기존 측정 하네스를 우선 재사용한다. 기존 지표가 CPU 벽시계/실제 GPU/프레임 시작 간격/제출 수 중 무엇인지 확인한다. worldStats.submitMs 등이 여러 준비 연산을 포함할 수 있으므로 이름을 그대로 GPU 시간으로 해석하지 않는다.

- 프레임 ID·wall timestamp, RAF 간격, 실제 앱 작업 시간, 사건/상태(조준·선택·발사·피격·광원 수·캐시 miss·전환·적 턴), game phase와 입력을 연결한다. 첫 프레임 및 loading readiness와 active input-ready 이후 프레임 정지를 분리한다.
- 경량 고정 크기 ring buffer 또는 기존 진단 로직; 느린 프레임의 전후 구간만 요약 저장. 50/100/250/1000ms 이상 최대 멈춤·발생 횟수·동시 조건을 기록한다. 긴 freeze로 JS 자체의 기록이 멈추거나 탭이 크래시할 수 있으므로 외부 브라우저 추적/OS 기록과 대조한다. 사용자 개인정보/저장 내용을 불필요하게 수집하지 않는다.
- CPU: DevTools/브라우저 CPU profile·Performance trace 또는 동등 도구로 main thread/call tree/self·inclusive time/GC·Long Task·DOM/레이아웃/렌더 제출. 실제 함수 별 카운터·clone 크기/횟수·예측 cache hit/miss 및 miss 이유·tick/physics step·sweep/AI 후보 수·loop progress 등은 hot path가 좁혀진 뒤 심화 계측. 서로 중첩된 시간은 합산하지 않는다.
- GPU: 실제 GPU 가속/렌더러 식별, CPU GL 제출과 GPU 실행을 구분. 지원 시 EXT_disjoint_timer_query_webgl2 비동기 결과 확인(availability/disjoint 검사), program variant key/compile/link/getProgramInfoLog 등 동기 가능 호출, framebuffer resize/bufferData 및 SubData·texture upload/readback, 색/그림자 pass 별 제출 및 cache bake. gl.finish/강제 readPixels/매 프레임 blocking query 등으로 freeze를 만들어 내지 않는다. GPU query 미지원은 미측정.
- 메모리: 자연 GC 관찰, 힙/ArrayBuffer/geometry/texture/program/context/RAF/listener 수와 자원 owner, 왕복 이후 잔존·누적. GC 강제는 별도 전후 스냅샷에서만 수행, active 시전 구간은 제외. JS heap/브라우저 프로세스/GPU 자원 포맷 추정/실제 VRAM을 구분.
- OS 전체 Freeze 가능성이 있으면 PC GPU/CPU/메모리/브라우저 GPU 프로세스, context loss/드라이버 오류·시스템 이벤트 등을 확인 가능한 환경에서 추적. 앱 CPU 과부하와 OS/드라이버/메모리 압박을 구별하며 장치 설정을 무분별하게 변경하지 않는다.
- 상세 계측으로 동작이 변하는지 trace on/off를 대조. sampling profiler와 별도 간단 계측을 우선하고 과도한 monkey patch·전체 호출 로깅·매 프레임 JSON 직렬화·대량 콘솔 출력은 금지. 필요한 동안만 켜고 진단 이외의 제품 코드에 포함하지 않는다.

참고 방법론: [Chrome DevTools Performance](https://developer.chrome.com/docs/devtools/performance/reference), [WebGL best practices](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices), [GPU timer query](https://developer.mozilla.org/en-US/docs/Web/API/EXT_disjoint_timer_query). 실제 도구 지원은 환경에서 확인한다.

### 5.3 재현 매트릭스 — 필수 국소 케이스, 한 요인씩 변경

| 케이스 | 기준 / 대조 및 확인 사항 |
|---|---|
| F-01A | 동일 설오/담허 포즈·거리에서 1인칭 진입(담허 미시야) → 시야 포함이나 비피격 → 예상 피격 포함 → 이탈. 각 event의 전후 프레임. |
| F-01B | 1인칭/3인칭/전술, 동일 캐릭터 및 스킬 입력; 가까움(접촉 직전 포함)/중간/원거리; 같은 방향 정지 조준 vs 미세 회전·고도각·충전, 최초와 반복. |
| F-01C | 실제 파괴물 없음/하나/다수 이후 동일 조준. preview 생성/clone/공유 collision-restore·movement cache counter, live 상태 전후 digest. |
| F-01D | 진단용 동일 장면에서 예측 결과/쓰임새 고정 후 계산만 제거, 반대로 forecast 표시만 제외, 카메라/광원·그림자 고정 등 한 번에 하나. 계산/표시/큰 화면 피복을 분리. |
| F-02 | 허공터 M13 기존 SLT 조건(실제 재현 조건 갱신), 최초·반복, 단일·다중, 빈 지형/산개 주변/파괴물, 광원 변형/그림자/HPX/VFX/오디오 비용. |
| F-03 | 01 주막과 03 휴식터 대표 진입·첫 프레임, 정상 대기, 인물/모닥불/여정첩 상호작용, 카메라 변화·다음 전투 출정. 기존 로딩 연출 제거 없이 각 준비/공개/idle/transition 구간 분리. |
| F-04 | 이동/점프/캐릭터 전환, 적 턴(경로/고저차/막힌 대상), 여러 스킬/소환, 반복 전환 및 정지 대기. 정상 게임 속도 우선, 가속 조건은 별도. |
| F-05 | 반복 전환/재시전/초기 또는 장시간 idle·play → 자원 수 및 메모리 추세, 소유권 및 이전 RAF/context/작업 잔존. 기준판에서 안전한 반복 상한 정함. |

한 번에 모든 조합을 생성하지 않는다. 재현성이 좋은 최소 케이스 → 교차 대조 → 영향 요인 증감(거리, 유닛 수, 파손 수, 투사체 수, 광원 수, pixel 수 등) 순으로 확장한다. 해상도/품질/효과를 낮추는 실험은 원인 분리만을 위한 것이며 정상 조건의 증거와 분리한다. 실제 입력을 가능하면 동일하게 반복하고, 최초 캐시 없는 새 세션/워밍 후 재시전을 분리한다.

재현의 우선 대상은 PC 실제 하드웨어 가속과 모바일 실기. 지원되는 환경의 GPU capture를 확보하고 동일 조건에서 독립 반복을 수행한다(초기 3~5회는 탐색용 제안이며 안전·재현성에 따라 조정, 횟수 자체가 완료 조건 아님). SwiftShader는 호출/단계/정성 비교에는 유용하나 실제 GPU·모바일 FPS 검수가 아니다. 하드웨어가 없으면 가능한 엔진/계측 조사와 최소 실기 재현 절차를 제공하고 실기 미검증 항목을 별도 남긴다. 실제 기기 미확보를 이유로 SwifShader에서 정상속도 수락을 반복하거나 전체 분석을 포기하지 않는다.

### 5.4 원인 확정 절차

1. Freeze를 재현하고 시간-사건-프레임을 연결. 적절한 환경에서 maximum gap, P50/P95/P99(표본 수·rank 산정 명시), >50/100/250/1000ms 횟수, input blocking 및 회복/오류/컨텍스트 이벤트를 확보. 평균 FPS로 대체하지 않는다.
2. 지연 크기를 CPU main thread, GC, GPU submit/synchronization, hardware GPU/queue/compositor, OS/memory pressure 및 장면 인계 등에 귀속하거나 미분류로 기록. CPU 작업이 짧은데 RAF gap이 큰 경우 gap을 특정 CPU 함수에 귀속하지 않는다.
3. 상위 병목 핫스택/함수 경계에 계측을 추가해 concrete cause를 좁힌다. 특정 이벤트와 동시 발생은 가설일 뿐이다.
4. 최소 반사실험: 동일 입력·상태·카메라·품질·효과에서 원인 후보만 고정/생략/캐시 재사용/실행 순서 조정하는 진단. 다른 변수와 게임 판정은 유지. 원인 후보 제거/재활성화 또는 규모 증감으로 지연의 방향과 크기를 검증. 필요한 경우 isolate fixture로 CPU 핫루프 입증 후 정식 흐름에서 연결.
5. 증상을 설명하는 인과 사슬(사용자 행동→호출→불필요한 작업/동기화→프레임 지연), 비용·빈도, 연관 결함/부작용, 남은 지연을 정리. 확인 후에도 남는 gap이 크면 다음 병목을 추적. 원인을 단일한 이유로 억지 통합 금지.

## 6. 기록 및 원인별 수정 기획

PFS-1의 결론은 코드 패치가 아니라 재현 가능한 원인 지도와 우선순위 있는 수정 제안이다.

각 finding에는 다음을 포함한다.

- ID/심각도(P000 정지·크래시, P0 재현성 높은 심각한 스터터, P1 주요 비용/회귀, P2 개선 후보; 영향도에 근거).
- 원인 상태: CONFIRMED(재현+프로파일+대조 실험의 인과 증거), LIKELY(강한 정량/구조 근거이나 인과 검증 일부 부족), HYPOTHESIS(정적 위험/추정), REFUTED(해당 조건에서 반증), BLOCKED/UNMEASURED(환경/재현 제약). 별도로 범위/기기별 검증 수준.
- 증상/재현 ID·SHA·환경·입력, 발생 횟수 및 정상과의 비교, 최초/반복/장시간 여부, 호출 경로·파일/라인·stack, event timeline, CPU/GPU/메모리 단위와 대표/최악 수치 및 raw evidence 위치.
- 원인/기여 요인/연관 결함 구분, 대조 실험의 변경 변수·유지 변수·결과, 반증 시도와 한계. 정적 구조 위험만 발견한 경우 실측 원인으로 승격하지 않는다.
- **후속 수정 방안**: 원천 소유자, 기존 기능·캐시/자료구조/generator/수명 경로 재사용, 최소 수정 후보와 대안 및 로딩·메모리·품질·판정 trade-off, 예상 파급/회귀·의존성, 필요한 재현/완료 조건, 병행 작업 충돌 및 완료 단계. 예상 효과는 측정 효과와 분리.
- 예측 결과의 정확성, 실제 HPX/RNG/공유 world 격리, 게임 자유·판정, 자산·쉐이더·USP/RLS 일관성, 미술 품질을 유지하는 방법. 기능 삭제/예고 삭제/볼륨·광원·그림자·해상도·파트 수 저하/게임 시간·시뮬레이션 변경을 해결책으로 제안하지 않는다. 필요 시 진단 A/B로만 사용.

수정안은 분석 종료 후 입증된 문제별로 PFS-2 범위를 정하기 위함이며 초기 가설에 따라 정해진 선결 구현은 없다. 예컨대 예측 캐시·동기 generator·공유 불변 데이터/가변 격리의 해결 후보를 검토하되 새 Worker·엔진 분리·스케줄러는 실제 필요·latency/correctness 검증의 결과가 없으면 채택하지 않는다.

## 7. 성과물 및 종료 조건

정식 산출물: game/docs/topview/WORLD_3D_PFS_M1_REPORT.ko.md. 필요하면 큰 표의 읽기 편의를 위해 같은 위치의 보조 Markdown을 링크하되 한 원인 정본을 유지한다.

보고서 구성:

1. 기준 SHA/정식 모듈 경로/환경과 제보 재현, 실기 가능 여부, 병행 SLT-4 상태.
2. 전수 감사 매트릭스(§4의 각 영역 및 추가 영역, 확인 경로·근거·상태·사유)와 정식 runtime execution map.
3. 재현 매트릭스 및 프레임별 계측 테이블(느린 프레임 임계 경로/이벤트/비용, CPU·실GPU·동기대기·mem·OS 분리, 비교 조건·표본 수), 대표 원시 trace 위치.
4. 원인별 finding register(§6), 증상-원인 매핑(복수 원인·잔여 freeze 포함), 상위 비용 및 위험 순위. 기존 조준/폭발/휴식터 가설 외 독립 조사에서 얻은 결과와 반증 포함.
5. 원인별 PFS-2 수정 기획 및 예상 완료/회귀 기준, 선행 과제와 중복·충돌 조정.
6. 미재현·미검증·실기 제한·잔여 위험, 다음 확보할 최소 증거 및 사용자에게 요청할 최소 재현 절차.
7. 조사 브랜치/계측 및 evidence 위치, 제품 소스 미변경 여부, 재현 명령 및 정리 상태.

전수 감사의 완료 판단은 모든 행이 상태와 근거를 갖고, 알려진 Freeze들이 재현되고 임계 경로/대조 증거로 분석되거나, 재현 실패/환경 차단 사유와 좁혀진 후보가 명시된 때만 가능하다. 설명되지 않은 중요한 지연이 남으면 “모든 원인 규명 완료”라고 쓰지 않는다. 확인된 원인과 남은 위험을 분리해 PFS-2로 넘길 수 있는 조건을 명시한다. 분석이 오래 걸리면 단계별 표/핫스폿/다음 실험을 중간 체크포인트로 저장하여 세션 재개 가능하게 한다. 진전 없는 동일 실험 반복 대신 조건/가설을 바꾸며, 정당한 차단 시 기록하고 중단·인계한다. 실기 환경 부재가 있으면 가능한 조사는 완료하되 해당 수락을 유보한다.

PFS-3 품질·성능 목표(제안, 기기 사양과 실제 baseline에 맞춰 후속 확정): 정상 조작 중 수 초 Freeze 및 크래시/컨텍스트 반복 상실 제거, 250ms 이상 정지 우선 제거, 100ms 이상 단발 정지 감소·최대/P95/P99 및 빈도 실측, 입력 응답 안정, 기존 30/60FPS 목표 검토(모바일/PC 성능 수준에 따라), 반복 전환 자원 누수·로딩 악화 없음, HPX/조준/시각 품질 불변. PFS-1의 수락 기준은 이 목표 달성 “구현”이 아니라 원인 규명 및 증거의 질이다.

임시 계측 코드·원시 trace·스크린샷·대형 로그는 _local/pfs1/ 또는 기존 artifact 경로에 제한 저장한다. 원격에는 필요한 보고서, 핵심 표, 재현 가능한 최소 입력·명령/진단 패치(필요할 때만 별도 조사 브랜치)를 보존한다. 사용자 데이터/비밀을 기록하지 않고 병행 세션 및 독립 worktree를 보호한다. 재현 자료와 핵심 증거는 후속 검수에 접근 가능하도록 유지하며 재생성 가능한 중간 출력만 정상 절차로 정리한다.

## 8. 정본과 병행 작업

필수 시작 문서는 본 문서, AGENTS.md, [SLT-3 보고서](WORLD_3D_SLT_M3_REPORT.ko.md), [SLT 기획](WORLD_3D_SLT_PLAN.ko.md)이다. 필요 시 [RLS](WORLD_3D_RLS_PLAN.ko.md), [RPO](WORLD_3D_RPO_PLAN.ko.md), [USP](WORLD_3D_USP_PLAN.ko.md), [TRAJ1](WORLD_3D_TRAJ1_RESULTS.ko.md), [HPX](WORLD_3D_HPX_PLAN.ko.md) 및 INDEX의 실제 관련 정본/이전 결과를 참조한다. 무관한 과거 기획을 모두 읽지 않는다.

SLT-4는 공통 광원·그림자 개선을 수행하는 별도 작업이다. PFS-1은 시작 SHA를 동결하여 분석하고, SLT-4 결과가 합류하면 비교 대상을 갱신하거나 대표 재현만 재확인한다. 다른 담당자의 코드에 수정/충돌/강제 push 하지 않는다. PFS-2는 확인된 SLT-4 수용 결과를 계승하고 중복 수정을 피한다. 로딩 화면·혼불·이미지·세계관 문구와 기존 장·캐릭터·세이브는 현행 유지.

PFS-1의 정식 제품 변경·배포 및 PFS-2 구현은 승인되지 않았다. 조사 보고서와 근거를 안전하게 공유하고 사용자에게 단계별 수정 우선순위와 종결 여부 판단을 요청한다.
