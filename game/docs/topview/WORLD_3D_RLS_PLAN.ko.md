# HONRO RLS — Renderer Lifecycle & Stability (P0)

- 작성: 2026-12-14
- 상태: 실행 정본. 구현·검수·발행 상태는 [RLS 보고서](WORLD_3D_RLS_REPORT.ko.md) 기준
- 조사 기준 master: `4f181c11fe930d1d4605e7da7d7154e194d9cd34`. 착수 시 최신 원격과 병행 변경을 다시 확인한다.
- 목표: 모바일 휴식터에서 패널 조작 중 월드 영상만 소실되는 P0 결함을 해결하고, 장시간 캠페인 및 허공터 실행에서도 GPU 리소스가 누적되지 않는 구조를 확립한다.
- 사용자 후속 결정: 별도 기예 3D 미리보기/자동 시연은 전면 폐기하고 “기예 체험해보기”로 정식 허공터에 직접 연결한다(캐릭터·기예 초기 설정만 전달, 진입 후 일반 허공터와 완전히 동일한 자유 수련). 앞서 검토한 2-Renderer 안을 폐기하며 **정식 게임 페이지당 살아 있는 WebGL Context 최대 1개**를 계약으로 삼는다. 허공터의 지도·미술·수련 시스템 자체 개편은 별도 후속 과제다.

## 1. 현상, 근거, 진단

2026-12-14 Android 모바일 휴식터: 정상 진입 후 담허 기예/정비 패널 조작 중 월드 지형·배우가 사라지고 DOM 이름표 및 패널은 남는다. 녹색(#27332e에 가까움) 또는 흰색 배경, 두 번째 사례에 깨진 이미지처럼 보이는 표시. 초기 로딩 성공과 이름표 존속은 월드 렌더/Canvas/합성 계층 장애를 시사한다. 실제 GPU 로그 미확보이므로 Context loss·OOM을 확정하지 않는다.

현행 소스 근거(조사 SHA):
- `topview/src/install.mjs` loadField/loaded: 스테이지·version 단위 캐시에 Scene 클래스와 그 클로저의 Renderer까지 보존. prefetchNextField도 renderer 생성.
- `topview/src/world3d-view.mjs` world3dScene: cached world별 WebGL2 Renderer 생성, 휴식터와 전투의 동일 지도 handoff는 이미 공유. releaseWorld와 restView.release는 일부 자원만 정리하고 cached renderer는 살아 있음. worldWarmLease가 compileAsync 완료 전 자원 폐기 지연.
- `topview/src/ui-shell.mjs` prepareOpeningRest/prepareNextRest: next rest GPU 렌더까지 사전 준비, mount/attach와 비동기 ownership 존재.
- `topview/src/world3d-skill-preview-view.mjs` previewView: 별도 Renderer 생성, dispose 후 canvas.isConnected일 때 forceContextLoss 생략. `maintenance.mjs`는 DOM patch 전에 releasePreview 호출. 반복 미리보기 Context 잔존 및 중복 업로드 가능.
- `topview/src/ui2-rest.mjs` frame/attach: 독립 RAF, 기존 DPR/픽셀 상한, 일부 부하 대응. `topview/ui.css` .ui2-rest-view 배경 #27332e. DOM ready 및 렌더 정상 여부 분리 필요.
- `world3d-light.mjs`: renderer.shadowMap.render를 월드별 wrapping, 조명·그림자·노출 및 custom shader 상태를 가진다. 무검토로 모든 Scene에 영구 Renderer 공유 금지.

착수 시 실제 실행 경로에서 Context 생성/해제/유실/복원, Canvas 연결·크기·가시성·소유자, RAF와 마지막 정상 렌더 제출, 예외/비동기 완료를 간단히 계측한다. 원래 증상을 재현하거나 가능한 원인을 구별하고 증거를 남긴다. Context 정상인데 화면이 소실되면 DOM 재배치, resize, 카메라/렌더 상태, 브라우저 합성 문제까지 조사하여 해당 결함을 수정한다. 재현 불가를 원인 확정/해결로 쓰지 않는다.

## 2. 기예 미리보기 폐기 및 허공터 직접 체험

정비 기예 상세에 기존 명칭·설명·경지·효과·장착/수련 기능을 유지하며 이미지 프레임에 맞는 버튼 “기예 체험해보기”를 제공한다. 별도 Canvas, 자동 영상, 다시 재생, 시연 관찰 문구, 빈 미리보기 프레임을 제거하고 남은 공간은 기존 정보에 자연스럽게 배분한다. 일반/디버그/모바일 동일. talent/ultimate 상세 모달 및 허공터 설정에서 호출되는 미리보기 경로도 조사하여 모든 정식 런타임의 별도 3D 미리보기를 폐기한다. 허공터 내부에서는 이미 실제 체험 중이므로 중복 진입 버튼 대신 기존 상세/설정 동작을 유지한다.

**2026-12-14 사용자 최종 정정: 기예 체험은 별도 모드가 아니라 기존 정식 허공터로 들어가는 바로가기다. 진입 시 선택한 캐릭터와 기예만 초기 설정하고, 이후에는 일반 허공터와 완전히 동일한 자유 수련을 제공한다. 별도 체험 규칙·제한·전용 UI·전용 엔진·전용 지도·전용 복귀 흐름을 만들지 않는다.**

**2027-01-01 사용자 결정:** 허공터는 본편의 전투 HUD와 정비창, 일시정지 메뉴를 그대로 쓴다. 전용 선택창과 전용 HUD는 두지 않는다. 허공터에만 있는 것은 전장 위에서 정비창을 여는 단추와 적을 되돌리는 단추다. 디버그 모드의 타이틀에서 바로 들어간다. 아래의 '허공터 설정 방식'은 정비창을 뜻한다.

기존 허공터 진입 함수에 선택 캐릭터/class와 기예 ID를 초기값으로 전달할 수 있게 최소한으로 확장한다. `shared/runtime/main.js` startTraining/launch, `topview/src/install.mjs` 래퍼와 CampaignEntry.defer, `shared/runtime/training.js`, `shared/runtime/rest-journey.js` practiceHub/practiceProfile 및 기존 복귀 경로를 재사용한다. 비동기 진입 중 선택값이 기본 설오/A01로 초기화되지 않게 전달하고, 취소/중복 입력에도 기존 진입 경로와 동일하게 동작시킨다. 일반 허공터 진입 경로는 그대로 유지한다.

- 액티브/기본/궁극은 기존 허공터의 설정·로드아웃·선택 방식으로 초기 캐릭터와 기예를 지정한다. 패시브는 기존 허공터의 패시브 설정 방식으로 지정한다. 습득 여부·캠페인 경지·장착·수련점에 따라 체험을 제한하지 않는다. 초기 경지 등 나머지 값은 일반 허공터의 기존 기본값/설정 규칙을 그대로 사용한다.
- 진입 즉시 일반 허공터와 동일한 화면과 기능을 사용한다. 이후 캐릭터, 기예, 경지, SP 등 허공터의 모든 자유 수련 설정을 원하는 대로 변경할 수 있어야 하며 최초 선택을 고정하거나 제한하지 않는다. 일반 허공터와 체험 진입 사이에 기능적 차이가 없어야 한다. SP/경지 자유 변경은 캠페인 SP 잔액이나 습득 여부에 종속시키지 않는다. 이 버튼만의 접근 제한/쿨다운/확인 화면/제한 조건을 추가하지 않는다. 기존 허공터의 공통 진입·저장 안전 계약을 사용한다.
- 종료/취소/실패 시 기존 허공터의 복귀·로딩 안전 계약을 재사용한다. 정비 상세 복원을 위한 별도 상태 저장/복귀 시스템을 새로 설계하지 않는다. 필요하면 기존 practiceHub에 출발 화면만 전달하는 최소 변경을 한다. practiceProfile 격리와 persist 차단을 보존하여 허공터에서 아무리 SP·기예·캐릭터 설정을 바꿔도 캠페인 및 디버그 저장에는 영향을 주지 않는다.
- `maintenance.mjs`, `shared/runtime/main.js` prepareSkillPreview/talentContext/tick, `shared/runtime/skill-preview.js`, `topview/src/world3d-skill-preview{,-view}.mjs`, installSpatialPreviews, previewVersion/previewOnly, optional-runtime-loader, native build/등록부/공통 UI/CSS와 관련 테스트·기획을 실제 의존성 기준으로 정리한다. 시연 전용 연습 시뮬레이션과 패킷/자산은 다른 정식 소비자가 없을 때만 폐기한다. 실제 스킬·VFX·허공터 공용 자산과 설명 정보는 보존한다. 보호 발행 그래프(최근 7일/최신 2개)의 immutable 파일은 release SOP에 따라 유지하되 현행 그래프에서는 접근하지 않게 한다. 편집기 등 독립 페이지의 필요한 기능은 삭제하지 않는다.

## 3. 단일 Context 및 리소스 생명주기

하나의 좁은 renderer lifecycle 소유자(기존 모듈 확장 또는 작은 공용 모듈)를 두어 정식 인게임의 title/REST/CAMP/BATTLE/PRACTICE/전환 및 복구에서 살아 있는 Context(퇴역 중 포함)를 최대 하나로 제한한다. 하나의 영구 Renderer 인스턴스를 강제하는 것이 아니다. 현재 스테이지 휴식터→출정→전투는 기존 동일 Renderer/Canvas handoff를 재사용한다. 다른 스테이지나 허공터로 이동 시 기존 렌더러를 완전히 퇴역시킨 뒤 새 Renderer를 생성하는 방식이 기존 lighting 결합을 고려하면 우선안이다. 단일 인스턴스 재사용이 더 단순하고 안전함을 코드로 입증할 경우 허용한다. Canvas가 숨겨졌다는 이유만으로 폐기됐다고 간주하지 않는다.

- CPU prepare와 GPU activate를 분리한다. loaded에는 packet/collision/CPU 모델/이미지 등 준비 데이터만 제한적으로 유지하고 GPU Renderer를 closure에 무기한 캐시하지 않는다. 현재+다음 스테이지의 큰 CPU 준비 데이터가 초기 권장 범위이며, 공유 애셋도 필요 이상 무제한 누적되지 않게 실제 병목 중심으로 정리한다. 네트워크 캐시 재사용. active world는 하나만; 이전/다음/허공터에 독립 GPU renderer 선점 금지.
- prefetchNextField/prepareNextRest는 기존 World 활성 중 CPU·네트워크 준비만 한다. 필요 시 기존 전환 화면을 활용해 GPU 활성화/첫 프레임 준비. 첫 주막 오프닝처럼 소유 중인 GPU Context가 없을 때는 기존 GPU warm 허용. 이전 맵→새 맵의 두 Context 겹침 금지. 로딩 지연을 비교하고 기존 DSS/출정 연속성을 유지한다.
- 소유권에는 generation/lease 또는 기존 동등한 기제를 사용해 늦은 fetch/decode/compileAsync/RAF가 다음 월드에 접근하지 못하게 한다. 기존 worldWarmLease를 활용/보완하되 종료·실패·유실 시 pending 작업이 무한히 자원과 Context를 붙들지 않도록 제한한다. 비동기 warm 취소 및 종료 순서를 검증한다.
- 활성 Scene 해제 시 이벤트/observer/RAF, actors/particles/sky/projectiles/props/terrain/shadow render target·기타 custom GPU 자원을 소유권에 따라 명시 해제한다. THREE renderer.dispose() 및 영구 퇴역의 명시 Context 해제(forceContextLoss 또는 동등 경로)를 Canvas.isConnected에 의존하지 않는다. 의도한 퇴역 loss와 비의도 loss를 구별하고, 복구 중인 살아 있는 Canvas에 forceContextLoss를 임의 호출하지 않는다. 공유 Geometry/Material/Texture, ImageBitmap은 활성 소비자가 있으면 해제 금지. Three.js 내부 캐시/CPU 원천과 GPU 업로드 상태를 구분한다. 폐기된 scene/renderer 참조 제거, 중복 dispose 안전성. 그림자 wrapper/노출/viewport/clear 및 render target 상태를 신규/복구 Renderer에 재적용.
- 맵에디터·얼굴에디터는 별도 페이지이며 Context 1 계약의 정식 게임 페이지 범위와 구별한다. 실제 편집 시험/허공터/디버그가 같은 게임 페이지에서 동작할 경우 그 안에서도 같은 생명주기 계약을 지킨다. 다른 탭·브라우저의 Context 제한을 게임이 통제한다고 주장하지 않는다.

## 4. Context 유실 복구와 부하 최적화

WebGL loss는 OS/브라우저/드라이버에 의해 정상 구조에서도 발생할 수 있다. 비의도 webglcontextlost에서 preventDefault 및 렌더 제출/입력/시뮬레이션·전환 시간의 안전한 일시정지(필요한 범위)를 수행하고 기존 엔진/프로필/연출 시점을 보존한다. webglcontextrestored에서 Three.js 기본 복구를 활용하고 custom GPU 자원, shadow, shader/viewport/clear, 시간 기준 및 렌더 루프를 정상화한다. 소유권/Canvas 연결/치수와 실제 첫 정상 프레임 후에만 ready 및 플레이를 재개한다. 손실 도중 무의미한 RAF 재호출·compile 재시도 금지. 복구가 실패하거나 장시간 지연되면 기존 Context를 퇴역 후 동일 게임 상태를 재바인딩하는 제한된 재생성/재시도 경로를 제공한다. 사용자에게 복구 중/재시도 상태를 알리고, 무한 재생성·자동 새로고침·저장 되돌림을 피한다. 멈춰야 하는 경우 기존 저장 보존과 정확한 실패 안내. 배경 복귀, resize/orientation, 휴식터 panel detach/attach도 점검한다. 전투 중 재개 시 시뮬레이션 catch-up 폭주, 이벤트/보상 중복 금지.

최적화는 렌더 생명주기 정비가 우선이며 기존 그래픽을 기본으로 유지한다. 휴식터 기존 30 FPS/pixel cap과 출정 drawQuality를 재사용하고, 정비 패널에서 idle 월드 15~20 FPS(초기 제안, 필요하면 조정), 카메라/상호작용/대사에는 적절히 갱신, hidden/offscreen 렌더 정지 및 복귀 force frame. 전투·출정 정상 품질 유지. 지속 부하/복구 시 Normal/Reduced/Safe 정도의 단순한 해상도 배율(1/.8/.65 초기 후보), 필요하면 그림자·환경 효과만 조절하고 느린 상향/빠른 하향으로 출렁임을 방지한다. FPS만으로 GPU OOM을 판정하지 않는다. HPX/CTE/기예 고정 시뮬레이션과 지형/카메라/판정/움직임 불변. 실제 텍스처 해상도·Mip/포맷, geometry 및 render target의 과다 점유를 계측하고 근거가 있는 핫스팟만 정리한다. renderer.info의 수치와 추정 bytes를 실제 VRAM으로 표기하지 않는다. KTX2 전면 변환, WebGPU, 범용 렌더 그래프·ECS·worker/allocator, 진단 전용 대형 UI는 비목표.

## 5. 완료 계약 및 집중 검수

진단은 기존 디버그 통계/console에 작은 bounded event log와 counter만 추가한다. Context create/retire/lost/restored(의도/비의도), 살아 있는 수 및 peak(퇴역 포함), owner/generation, CPU 캐시 수, canvas 크기/연결/last frame, RAF 수, renderer.info.memory/programs·프레임 시간·전환 로딩 시간, 복구 성공/실패를 기록한다. 원시 로그는 _local 또는 CI artifact, 보고는 Markdown. 실제 브라우저 전후 계측값과 테스트 조건을 명시한다.

| 검수 | 수락 조건 |
|---|---|
| 원래 모바일 증상 | 실제 월드 렌더 확인; 패널 조작 중 빈 녹색/흰색 월드·깨진 Canvas·stale label-only 상태 없음. 실기 불가 시 명시 및 대표 브라우저 재현/계측 |
| 기예/탭/캐릭터 100회 반복 조작 | 별도 preview canvas/Context/RAF 없음, 정상 월드 계속 표시, Context peak ≤1 |
| 체험 진입/복귀 반복 및 일반 허공터 진입 | 액티브·미습득·궁극·패시브·서로 다른 클래스의 대표 사례에서 초기 캐릭터/기예 선택 정확. 진입 후 일반 허공터와 동일한 SP·경지·캐릭터·기예 자유 변경, 기존 초기화/복귀/취소/로딩 실패·중복 입력 검증. 저장 전후 동일(정상/디버그 분리) |
| 현재↔다음 스테이지·휴식터↔전투·허공터 반복 | 퇴역 포함 Context peak ≤1, 현재 활성 Scene 및 RAF 한 소유자, 이전 GPU/CPU 캐시 무한 누적 없음. warm/전환 취소·늦은 완료 시험 |
| 강제 WEBGL_lose_context loss/restore | 휴식터 정비 및 대표 전투에서 복원 후 실제 영상·입력 정상, 상태/턴/저장 보존. 의도 퇴역은 복구를 촉발하지 않음. 반복 유실 및 복구 실패 안전 경로 |
| 백그라운드·복귀·resize | 정상 첫 프레임·카메라·DOM overlay·clock 복구 |
| 반복/장시간(대표 30분 안팎의 집중 반복 가능) | 활성 Context 수 및 warmed baseline 이후 리소스 수/추정 메모리 추세가 안정화; 모든 숫자 0 요구하지 않음. 실제 지속 증가의 원인 해소 |
| 관련 회귀 | 출정·주막/DSS·정식 지도·디버그·저장/로드/여정첩·HPX/CTE 및 기예 판정, 필요한 기존 테스트와 공식 build 통과; Pages 최신판 정상 진입/변경 동작 확인 |

모든 장 클리어, 매 변경 전체 브라우저/촬영, 반복 전체 빌드, 대형 테스트 하네스 금지. 실제 Android Chrome 최종 실기 검증이 가장 중요하나 접근할 수 없다면 해당 환경만 미검증으로 표시하고 재현 가능한 정량/브라우저 증거와 구체적인 사용자 확인 항목을 남긴다. 이미 알려진 기술 결함은 사용자 수락으로 떠넘기지 않는다. 강제 유실 검증은 실제 자발적 모바일 OOM 재현과 구별한다. Context 1개가 곧 무조건 안정성을 보장하는 것은 아니다.

## 6. 단일 장기 실행 계약

한 세션에서 전체 구현·검수·수정·정식 발행까지 완결한다. 사용자 승인용 외부 단계 분할은 하지 않는다. 내부 실행 순서는 Codex가 최신 코드/진단을 바탕으로 결정한다. `AGENTS.md`, `game/docs/RELEASE_OPERATION_GUARD.md`, `game/docs/INDEX.md` 및 실제 관련 정본을 먼저 읽는다. 본 계획의 사용자 후속 결정(미리보기 폐기/허공터 직결)은 과거 UI-3B/기예 미리보기 규격보다 우선한다. 기존 계획 문서 중 현행 충돌 규정을 수정하고, Full 3D 제작 SOP/AGENTS에 단일 Context·소유권·복구·정식 허공터 체험 계약을 간결히 반영한다.

작업 브랜치/worktree를 분리하고 최신 master 및 병행 CTE-A/캐릭터/스킬 담당 변경을 보호한다. 기존 코드 구조를 활용하고 unrelated 리팩터링 금지. 구현→직접 관련 검수→실패 원인 수정의 루프를 자율 반복하며 완료된 단위는 정상 커밋/비강제 push. `game/docs/topview/WORLD_3D_RLS_REPORT.ko.md`를 상태·결정·증거·남은 결함·다음 행동의 정본으로 지속 갱신한다(컨텍스트 압축/중단 후 재개용). 이미 확인된 검수는 재사용하며 같은 접근이 반복 실패하면 진단/접근을 바꾼다. 필수 실패를 숨기지 않는다. 합리적인 해결 경로가 소진되거나 권한/환경/사용자 결정 없이는 진행 불가한 경우만 BLOCKED로 이유와 해제 조건을 기록하고 기존 안정판을 보존한다. 예산/명시적 pause 시 커밋 및 상태를 보존하고 resume 시 보고서/실제 원격 상태에서 이어 간다.

최종 필수 계약과 관련 회귀·공식 build 통과 후 최신 master 비강제 통합, GitHub Pages 성공 및 정식 URL https://sys8994.github.io/honro/ 에서 해당 변경 확인. 미발행 커밋과 배포·실기 검증은 구분한다. 결과 보고서와 정본 인덱스 갱신, 불필요 검수 출력 정리 후 종료한다.

## 참고

- [Three.js Multiple Scenes](https://threejs.org/manual/en/multiple-scenes.html), [Cleanup](https://threejs.org/manual/en/cleanup.html), [Disposal](https://threejs.org/manual/en/how-to-dispose-of-objects.html)
- [MDN WebGL best practices](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices), [Context lost](https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/webglcontextlost), [WEBGL_lose_context](https://developer.mozilla.org/en-US/docs/Web/API/WEBGL_lose_context)
- [OpenAI: Run long horizon tasks with Codex](https://developers.openai.com/blog/run-long-horizon-tasks-with-codex), [Using Goals in Codex](https://developers.openai.com/cookbook/examples/codex/using_goals_in_codex) — 목표/증거/제약/경계/반복 정책/차단 조건을 명시하고 장기 작업 진행 기록을 지속 갱신.
