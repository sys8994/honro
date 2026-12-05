# HONRO — 진입·주막 연출 및 UI 마감 (ENTRY-POLISH)

> 이 실행계획은 12월 4일 당시의 사용자 결정과 검수 항목이다. 현재 [타이틀](WORLD_3D_DYNAMIC_STILL_SCENE_PLAN.ko.md), [01 주막](WORLD_3D_ACT1_TAVERN_DEPARTURE_V4_PLAN.ko.md), [UI](WORLD_3D_UI3B_DESIGN_PLAN.ko.md), [HPX 교량](WORLD_3D_HPX_PLAN.ko.md)가 유효 조항을 소유한다.

2026-12-04 KST 사용자 운영판 직접 플레이 후 추가 수정 위임. 검토 기준 master `2aa13eafafbca783af8d688071d97cc1652ee6b7`(구현/배포 기준 `b0263e29`). 착수 시 최신 master 및 로컬 미커밋/다른 세션 변경을 확인한다. 기존 [통합 P0 계획](WORLD_3D_DSS_TAVERN_P0_RECOVERY_PLAN.ko.md), [결과](WORLD_3D_DSS_TAVERN_P0_RECOVERY_REPORT.ko.md), [DSS](WORLD_3D_DYNAMIC_STILL_SCENE_PLAN.ko.md), [주막 V2](https://github.com/sys8994/honro/blob/dfe391b1da2ee1651ea3f74844f3c9b3a1d68acf/game/docs/topview/WORLD_3D_ACT1_TAVERN_DEPARTURE_V2_PLAN.ko.md), [UI-TYPE](WORLD_3D_UI_TYPOGRAPHY_PLAN.ko.md)의 상충하는 규격만 이번 사용자 요구로 대체. 이 문서의 §1~10 전부가 신규 구현 대상이다. 기존 정상 상판 횡단(ENTRY-10의 교량 결함은 재개방)·카메라·저장·CTE 편집기·DSS T1 복원 경관 및 74.69m V3 동선·혼매듭 정지·대사·전술 인계, 최신 캐릭터 모델과 병행 변경을 보존한다. HUD 전면 미술/조작/레이아웃 개편, 오프닝 스틸컷 자체 교체는 별도 후속이며 이번 범위가 아니다.

검수 근거: 로컬 Radeon 780M Chrome D3D11에서 01 주막 출발 가로/세로 59.5/58.8fps, p95 16.8ms, 배웅 포함 35.17/35.52초. 정식 Pages 35.20초/59.4fps, 두 교량 실제 터치 왕복 및 카메라 재개 확인이 보고됐다. 이는 기존 보고서에 기록된 실측이며 이번 신규 검수에서 직접 재실행한 결과가 아니다. 실제 모바일 GPU/직접 음향 청취와 일부 후반 카메라 상태는 아직 미검수. 기존 정상 동작을 다시 전면 리워크하지 않는다.

## 1. ENTRY-01 — 01 주막 사전 준비 (P0)

사용자 실측: DSS에서 오프닝을 본 뒤 실제 주막을 불러오는 데 지나치게 오래 걸린다. 첫 DSS 표시를 우선한 T2 startup을 보존하되 신규 여정 목적지인 01 주막 준비를 충분히 앞당긴다.
- 현재 `topview/src/install.mjs:resolveTitleRoute`의 opening 분기는 `readStage(1)`(패킷/장 데이터)와 첫 스틸 이미지 decode만 실행한다. `shared/runtime/campaign-stills.js:openFresh`에서 이미 `ensureStage(1)`를 비동기로 시작한다. 그러나 `topview/src/ui-shell.mjs:mountRest` 이후 `ui2-rest.mjs:buildRestView`, `world3d-view.mjs:openMapRest`가 실제 layout, 배우 모델(`actorLibrary.ensure` 주모/설오/첫 등장 적), 씬·카메라·조명 및 첫 프레임을 준비한다. 현재 이미 있는 preload를 중복 추가하지 말고 waterfall로 잔여 임계 경로를 파악한다.
- DSS 첫 프레임 및 타이틀 필수 UI 준비 후(기존 전체 앱 순서 의존을 보호) fresh/new 목적지의 최소 01 지도·공용 GLB/텍스처·주막 배우/소품·필요 모듈/parse/decode/layout 등을 낮은 우선순위/제한된 동시성으로 사전 준비. 저장 기반 Continue 목적지는 기존 우선순위를 존중하고 전 장 preload 금지. 새 여정 확정 시 01 준비를 승격해 DSS 출정 중 및 기존 오프닝 재생 중 계속한다. 오프닝 종료 시 가능한 한 즉시 첫 완성 3D 프레임. 짧은 오프닝 스킵 때도 필요한 만큼만 대기하고 준비되면 즉시 연결.
- DSS의 WebGL 컨텍스트가 해제된 후 오프닝 동안 01 주막에 필요한 렌더러·씬·셰이더/텍스처 upload를 안전하게 warmup. 공용 `loadField`/actorLibrary cache와 진행 중 promise 재사용, split prepare/mount 또는 작은 기존 경로 확장으로 충분. 미리 생성한 view가 저장/seen/대사/전투/actor 진행을 시작하거나 사용자 DOM을 덮지 않음. `beforeRenderer`와 loading cache의 gate가 해제되지 않아 서로 기다리는 deadlock 금지. GPU context 중복·숨겨진 지속 RAF·대형 동기 parse로 DSS/오프닝 끊김 금지.
- 일반/디버그 새 여정, 새 기록 확인/취소, 저장 이어하기, 오프닝 스킵/화면 회전, 실패/재시도/이탈/낡은 async callback 보존. 사전 준비는 read-only, 실제 seen/저장/필수 대화는 기존 경로만 소유.
- 검수: 로컬 실제 GPU 동일 origin/캐시 조건과 정식 Pages 대표 Cold/Warm에서 DSS 첫 프레임/메뉴, 01 준비 start/ready, 오프닝 종료, 주막 첫 완성 3D 프레임, reveal 및 필수 대사 시작을 분리 측정. 정상 오프닝 종료 후 검은 로딩 대기 최소화(가능하면 준비 완료·즉시 reveal; 초기 목표 일반 네트워크에서 0~0.5초, 보장값 아님). 기존 DSS 첫 로딩/오프닝 모션·응답성 회귀 금지. 단순히 로딩 안내를 숨기는 것으로 해결 금지.

## 2. ENTRY-02 — 주막 도착 시네마틱 reveal (P0)

오프닝 마지막 컷 종료 → 검은 화면 → 완성된 주막 3D 첫 프레임의 부드러운 fade-in과 미세한 camera dolly-in/zoom-in → 정상 휴식터 camera pose → 기존 필수 주모 대화/사용자 조작. 로드 직후 화면 갑자기 튀어나오는 현상 제거.
- 첫 프레임이 준비되기 전에는 검은 상태를 유지하고 긴 지연/실패는 기존 명시 안내·재시도. 실제 준비되면 추가 강제 대기 없이 reveal. 시작 pose는 정상보다 살짝 먼 구도(예 피사체 8~12% 작게), 정상 가로/세로 저작 구도로 약 1.2~1.6초 ease-in/out; opacity 전환 약 0.8~1.2초 초기 후보. CSS로 전체 화면을 확대해 글자/패널까지 움직이거나 해상도를 떨어뜨리지 말고 실제 3D camera. 화면 침투/잘림/갑작스런 pose reset 금지.
- 주막 등장 후 필수 대화가 안정된 구도에서 보이도록 타이밍 연결. reveal 중 잘못된 클릭/skip pointerup 소비, 배경음/환경음 중복·컷씬 재생/저장 중복 금지. 설정/정비 왕복이나 일반 대화마다 reveal 재실행 금지. 일반/디버그 동일 신규 도착, 명시적 resume은 기존 계약. reduced motion에서 단축. 실제 오프닝 이미지/내용과 후속 DSS-O(05→주막 연속 전환) 기획 자체는 이번에 교체하지 않는다.

## 3. ENTRY-03 — 주막 배우의 생활 모션과 식사 소품 (P0)

현재 `ui2-rest.mjs`에서 주모는 고정된 위치의 Idle 및 일부 대화 제스처, 앉은 설오는 `site.seated?0:t`로 Idle phase가 사실상 고정되어 있다. 정적인 마네킹 같은 장면을 생활감 있는 작은 동작으로 개선.
- 주모: 자연스러운 체중 이동, 시선/고개/손 동작, 필요시 평상 옆에서 작은 그릇 정리/짧은 한두 걸음 등의 실제 행동. 계속 정면에서 설오를 응시하는 정적 자세/의미 없는 반복 손 흔들기 금지. 말할 때 실제 화자 반응, 청취 때 작은 반응, 대기와 출정 배웅 사이 자연스러운 연결.
- 설오: 착석을 유지하며 호흡·상체·고개·손의 작은 움직임, 대화에 적절한 반응. 기존 착석 발/좌면 접촉, 활·화살통 배치, 일어섬/배웅/출정 모션 보호. 실제 사람이 이미 식사를 마친 상태라는 장면도 허용. 큰 과장/루프가 동시에 반복되는 인공 동작 금지. 사용자 정의 대사 pause 계약은 유지: 필수 대화 중 게임 진행/조작 멈춤, 승인된 절제된 연기만(월드 전투/시간 진행 금지).
- 기존 설오가 앉은 평상 위에 조선풍 작은 소반/밥상(술상 가능), 사기/옹기 또는 나무 그릇의 국밥·빈 국그릇·수저/간단한 찬을 실제 3D 공용 모델로 배치. 식사 완료 후 빈 그릇도 좋다. 크기/접지/손/그릇·평상/무기 간섭을 실제 카메라로 확인. 소품의 원천은 정식 CTE/기존 rest layout에서 재현·편집 가능하게. 기존 공용 asset 먼저 사용, 없다면 최소 필요한 모델만 제작. 현대 식기, 과도한 소품/물리/복잡한 신규 캐릭터 리그 금지.
- 가로/세로 실제 idle 15~25초와 대화/출발 연속 영상으로 자연스러움 검수. 최초 진입 성능 및 기존 V3 보행 FPS에 영향 최소.

## 4. ENTRY-04 — 01 야간 조명·분위기 인계 (P0)

사용자 실측: II에서 어두워졌다가 III/전투 시작에 다시 밝아져 발랄한 분위기. `world3d-light.mjs:useLook`의 V3 blend 0~1 tavern→nightTrail, 1~2 nightTrail→entryLook가 실제 원인 경로. `ui2-rest.mjs`의 거리 기반 blend 및 `world3d-look.mjs:readWorldLook` / `HonroTimeOfDay`의 정식 01 timeline을 함께 확인.
- 01의 시간대를 보다 늦은 밤으로 정하고 전장 전체가 혼매듭 경계 이후의 어둡고 불길한 정서와 일치하도록 장별 정식 시간/lighting profile(실제 HONRO_TIMELINE 원천 포함)을 수정. 주막은 같은 밤의 따뜻한 등불·국소 광원으로 대비. 야간 자체가 밝지 않도록 direct/fill/exposure/sky/fog/재질·실제 그림자 및 시간대 변화 전체 점검. 단순한 푸른 필터/전역 CSS 밝기 감소/암부 뭉개기 금지. 전술 지형, 적, 궤적, HUD는 충분히 읽혀야 한다.
- II 이후 III, 첫 사슴 발견, 전술 시점, 첫 턴에서 다시 밝아지는 현상을 제거하고 같은 광원/색/안개로 연속 인계. 첫 턴부터 이후 라운드까지 충분히 어두운 01 유지; 정상 저장 재개/재시작/스킵/디버그 동일. 기존 서사·시간 표시의 의미, 02 이후 다른 장의 조명은 보호. 조명 관련 테스트에서 카메라/전투/저장 판본을 불필요하게 변경하지 않는다.
- 실제 같은 조건의 주막/II 경계/II 중간/III/첫 턴/재개 화면 비교(대표 명도·노출 및 실제 미술 확인), 눈에 띄는 밝아짐/flash/낮 시간대 복귀 없음. 오프닝 주막 스틸의 어스름과 자연스러운 연결을 고려하되 스틸컷 자체 재작업은 이번 범위 아님.

## 5. ENTRY-05 — DSS 시각 품질 복원 (P0)

사용자는 메인 DSS가 인게임보다 해상도/품질이 낮아 보인다고 지적. 확인된 코드: `dss-view.mjs` 980k pixel cap, DPR≤1.1, antialias:false, low-power context, `rockMaps:false`, pine 1/기타 2 fixed LOD; `dss-player.mjs`의 지속 느린 프레임에서 quality 최대 .69까지 감소하고 회복 경로 없음. `build-dss-scenery.mjs`는 일부 forest/track/granite/moss 보조 map을 512px WebP q86으로 파생. 원본 3D 퀄리티 저하가 실제로 있다. 성능과 화질에 미치는 각 항목의 비중은 아직 미측정.
- DSS는 메인 얼굴이며 고정 카메라의 가시 영역을 기준으로 인게임과 동등 이상 시각 품질을 지향. 우선 실제 GPU에서 렌더 backing size/표시 크기/DPR, texture/LOD, AA, shadow/광원 및 품질 저하 전후 비교. desktop 기본 픽셀 밀도를 정상 인게임 수준 이상으로(예 FHD 1:1 기본 목표), 가까운 나무/바위/소품의 LOD 및 재질을 높이고 필요한 normal/roughness/원본 또는 적절한 해상도 파생본을 선택. 근경부터 실제 화면 비교; 원경 불필요 LOD·전투/배우 데이터·과다 텍스처 일괄 복원 금지. AA의 품질/비용 비교. 저사양에는 적응형 하향 허용하되 일시 부하가 사라지면 hysteresis와 함께 회복, 영구 저해상도 유지 금지. DPR/실기 성능/전력 고려. 배경 캔버스 해상도만 CSS로 확대하거나 정적 이미지로 대체 금지.
- 초기 DSS 전용 startup/고정 원천/편집기/잔혼 reveal/출정 transition 보존, 비가시 데이터 제거·필수 리소스 선별·재사용·shader 준비를 우선 활용. 실제 화질 저하를 숨긴 1차 저해상도 프레임과 눈에 띄는 late pop-in 금지. 실제 로컬 GPU의 고정 조건에 맞춰 초기 로딩/지속 FPS/품질을 함께 기록. 정식 운영판 직전 first frame 4.60초와 로컬 가로 2.20초/세로 2.46초는 다른 조건의 참고값. 원복 T1 경관, camera, 물·노송·혼매듭·등불 구성 자체를 다시 설계하지 않는다.

## 6. ENTRY-06 — 정비/기예 진입 시 3D 모션과 성능 (P0 Critical)

사용자 실측: 주막에서 기예/정비 패널을 열면 3D 모션이 심하게 끊기고 닫으면 정상 복귀. `ui-shell.mjs:mountMaintenanceRest`가 실제 휴식터 view를 옮기며 `ui2-rest.mjs:frame`에서 maintenance를 silent로 처리하고 일부 frame을 건너뛴다. `maintenance.mjs:ensurePreview/tickMaintenance`에서 선택 기예 3D 시연을 실행하며 `world3d-skill-preview-view.mjs`는 별도 WebGLRenderer 및 Canvas2D drawImage를 사용한다. 이들은 조사 대상이며 원인이 확정된 것은 아님.
- 동일 GPU/브라우저/해상도에서 주막 idle → 정비의 수련/장비/기예(시연 준비 전/후, 상세 전환/자동 반복, 복수 캐릭터) → 닫기를 프로파일. 실제 rAF/pose Hz/frametime/시연 시뮬레이션·renderer submit/GPU, WebGL context 수, RAF/tick owner, CSS 합성·레이아웃/GC/로딩, scene 재생 제한 분기별로 분리. intentional pause/몇 프레임만 그리는 조건과 진짜 렉을 구분.
- 패널 열린 동안 노출된 주막 배우/환경은 자연스러운 idle 동작을 유지. 보이지 않는 씬/시연은 정지하고, 시연에 필요한 작은 렌더 budget/동시성·주기 제한 및 기존 cache 재사용. 전환 시 중복 canvas/renderer/시뮬레이션·지속 RAF 제거, 선택 기예 변경/패널 닫기/탭 비활성/재개/resize에서 정상 정리. 하나의 renderer 강제 통합 같은 큰 리워크보다 실제 병목 우선. 기예 시연/주막 모델 품질 및 시연 기능을 제거해 성공으로 보고하지 않는다.
- 수락: 실제 PC GPU에서 open/close/reopen, 기예 전환 반복 시 보이는 3D 모션이 눈에 띄게 끊기지 않고 steady update. 예 idle/시연 가시 각 24~30fps 지향, p95/long frame 및 context/loop 전후 기록. 일반 주막 및 V3 출발(직전 약 59fps) 정상 유지. 실제 모바일 기기 미접근은 별도 표기.

## 7. ENTRY-07 — HUD 제외 모든 패널 이미지 최종 합성 + 대사 2종 통일 (P0)

사용자는 이미지가 추가됐지만 불투명한 DOM 레이어가 덮고 있고 여전히 이미지 없는 소규모 패널이 있다고 제보. 기존 UI 인벤토리/공용 원화(`panel-art.css`, `ui3b.css`, 공유 game CSS)를 계승. 단순 background-image 존재/파일 로드 200/경계 한 줄로 완료 금지.
- 실제 접근 가능한 모든 비HUD 패널/하위 panel/inset/탭/버튼·확인/오류/상태 등 기존 FIX-09 목록 전수 확인. 이미지 적용된 DOM 위를 덮는 child background, pseudo-element, z-index/stacking, border-image fill/alpha, gradients/opacity, overflow, 기존 CSS specificity와 !important, 상태별 selector를 실제 computed style + 최종 렌더 픽셀/스크린샷으로 조사. `maintenance-workspace`의 gradient/surface, `ui3b-inset`, `ui3b-preview-frame` 및 준비/실패 UI 등은 우선 조사 예시. 이미지가 보이지 않는 불투명한 덮개/대체 사각형 제거·수정. 이미지 자체가 없으면 공용 재질/프레임 재사용 또는 작은 필요한 신규 원화. **실제 이미지가 표면으로 읽혀야 함.** DOM은 투명한 의미 있는 레이아웃/동적 글자·수치·아이콘·입력·접근성/상태를 담당. 대화 A의 불투명 이미지/의도된 backdrop, B의 반투명 이미지, native input/select 등의 필수 의미·대비는 보존. 전체 UI를 한 장으로 구워 기능이나 가독성을 잃지 않는다. 기존 미니멀 타이틀 글자/월드 조작의 의도된 비패널 형태는 유지. 전투 HUD의 이미지/조작/배치 전면 개편은 이번 제외(§9 PC 글자 토큰 및 필요한 레이아웃 보정은 예외).
- 캐릭터 대사 UI는 **A/B 두 종류만**. A = 기존 큰 초상화+불투명 이미지 패널, 게임 진행/입력 정지, 필수/중요 대화. B = 기존 작은 초상화+반투명 이미지 패널, 게임 진행 유지, 짧은 비정지 대사. `shared/runtime/story.js:draw`의 `d.id==='rest-interlude-v1-1-tavern'` 전용 `tavern-arrival`/portrait 분기와 관련 전용 CSS 제거, 실제 A의 공용 markup/초상화 pipeline을 주모·설오 첫 대화에도 사용. 주모의 공용 초상화 연결(`village-woman-bust.webp` 등)을 정상 확인하며 NPC/주인공 초상화의 framing을 유지. 배웅·보행/혼매듭 대사는 `HonroStoryBarks.present`의 B 공용 component/style 사용. 독립된 주막 전용 대사 디자인 금지. 기존 안내/문서/서술/오프닝 자막처럼 캐릭터 대사가 아닌 표현은 기존 의미를 보호.
- A/B의 기존 pause/continue/skip/seen/저장, 화자 강조 및 대사 내용은 보존. A 중 절제된 생활/화자 모션과 B 중 정상 이동/AI/시간 진행을 구분. 주막/전투에서 동일한 크기 위계 및 공용 클래스/렌더러. 사용자 문장의 끝 '그리고 큰'은 미완이므로 추가 요구 추정 금지; 명시한 두 종류만 실행.
- 실제 화면 전수 목록에는 final composite에서 이미지가 확인되는지/불투명 덮개 제거/가독성/예외 근거를 기록. 모든 비HUD 패널에 대한 실제 가로/세로·활성/비활성/상세/예외 상태 검수. 이전 FIX-09의 통과 기록만 인용 금지.

## 8. ENTRY-08 — 기예 '비기' 별도 메뉴 제거 (P0)

`topview/src/maintenance.mjs:pilotSkills`와 `workspace`가 `ultimateSkill`을 여는 '비기' 버튼을 각각 생성한다. 사용자 요구에 따라 이 별도 버튼/메뉴와 그 표면 라벨을 모든 실제 기예 화면(가로/세로/목록/상세/캐릭터별)에서 제거. 관련 비어 있는 track/레이아웃 및 포커스 순서 정리. `skillDetail` 등에 동일한 불필요 표기 잔존 확인. 기존 궁극기 자체의 정의/사용 가능성/전투·저장·수련 계약을 삭제하는 지시로 해석하지 않으며, 다른 별도 메뉴로 임의 대체하지 않는다. 기존 정상 궁극기 정보 접근과 전투 기능 보존(필요시 기존 정상 슬롯/상세 흐름을 활용). 명시적으로 다른 기능 삭제가 필요한 경우 범위를 보고.

## 9. ENTRY-09 — 데스크톱 타이포그래피 및 패널 동시 확대 (P0)

사용자는 데스크톱 전체 글자가 너무 작고 대사도 작다고 제보. `topview/typography.css`를 semantic token 정본으로 수정하고 [UI-TYPE 명세](WORLD_3D_UI_TYPOGRAPHY_PLAN.ko.md)의 PC 열/실제 예외를 동기화. 현재 PC display34/scene-title28/narrative19/dialogue17/panel-title22/section18/value17/body14/action14/label12/micro11px이며 maintenance/#modal/여정 일부는 추가 -1~-2px 적용되어 실제 더 작음. computed font-size/line-height 확인.
- 넓은 PC(W≥920,H>520 가로 등 실제 UI 모드) 모든 글자 역할을 한 단계 키운다. 초기 제안 size/line(px): display 38/46, scene-title 31/40, narrative 21/34, dialogue 19/30, panel-title 24/31, section 20/27, value 19/25, body 16/24, action 16/23, label 14/20, micro 12/17. 실제 결과에 맞춰 작은 조정 가능. 패널의 PC -1/-2 override를 유지할지 축소/제거할지 최종 실효 크기로 검토. 대사/문서 확대 토큰, 제목/기예/장비, 설정, 여정, 보상/결과, 버튼 및 DOM/SVG/Canvas text와 남은 하드코딩/override 일관화. 기존 위계, 명조 및 기존 승인 로고는 보존. HUD 글자 token 증가 및 최소 필요한 공간 보정만 허용, HUD 미술/조작 구조는 별도 작업.
- PC 전용 media/breakpoint로 적용하여 기존 모바일/compact의 모든 실효 값(label/micro 포함) 및 레이아웃 보존. 폰트만 키우지 말고 해당 모달/패널 width/height, header/행/버튼/탭/슬롯/열, padding/gap, line-height, 대사 영역/초상화와 기존 스크롤 영역을 함께 재산정. 기존 UI 고정 배치 및 비동기 내용에 따른 reflow 방지 계약 유지. 기존 정상 한 줄 라벨/버튼/수치가 새로 줄바꿈하거나 잘림/말줄임/overflow/겹침이 생기면 불합격. 본래 여러 줄인 대사/설명은 자연스럽게 줄을 유지하고 전체 문장이 고정된 충분한 가독 영역 또는 기존 의도된 스크롤에서 읽히게. nowrap/overflow:hidden/font-size 강제 축소로 숨기지 않는다.
- 1920×1080, 1440×900, 1280×720, 1024×600 등 실제 가용 PC 크기와 기존 390×844/짧은 가로/회전 비교. 긴 이름/설명/숫자/모든 버튼 상태/네 동행의 긴 콘텐츠를 포함. 폰트 로드 이후 실제 측정: 주요 역할 전후 computed px, overflow/line count/scroll/패널 clipping 및 실제 화면 직접 비교. 기존 title logo 이미지 원본과 mobile typography는 훼손하지 않음.

## 10. ENTRY-10 — 다리 상판 관통·다층 이동 재반려 (P0 Critical)

사용자 실제 master 운영판 스크린샷(2026-12-04 추가 제보): 설오가 다리 위로 이동하려 하나 몸통이 목재 상판을 관통하고 발이 하부 지면에 남는다. 기존 FIX-05 합격 판정을 철회하고 재개방한다. 단순 배포 확인/기존 성공 영상 재제출로 종료 금지. 기준 master 8caf028은 b0263e29 이후 실행 소스/지도 변경이 없는 문서 커밋들만 포함한다. 기존 교량 수정은 master에 존재하나 실제 사용자 브라우저 캐시 및 제보 당시의 정확한 교량/입력/좌표는 미확인. 원인은 아래 실제 결함을 우선 재현하여 확정하고, 렌더/물리 불일치 가능성도 분리 조사한다.

### 실제 코드 및 원천의 추가 검수 근거
- `topview/src/cte/movement.mjs:nextSurface/joinsBridge`는 양 끝의 portal을 건너면 상판에 연결하고, 옆면으로 진입하면 하부 ground support를 유지한다. `standIssue`는 지면·경사·물·경계·prop 및 occupancy를 검사하지만 bridge underside에 대한 캐릭터 몸 높이/footprint clearance 검사가 없다. `cte/map.mjs:addStructures`는 실제 landable top과 두께 .18m의 non-landable underside/side를 생성한다. 지지면의 유효성과 캐릭터 몸 전체의 통과 가능성은 별개다.
- 특히 `topview/tests/cte-depth-movement.test.mjs`의 'A bridge connects through the end even when ground remains beneath its side'는 두 실제 01 교량의 시작에서 0.06m 안쪽 측면 진입을 `below.complete===true` 및 ground 유지로 성공 처리한다. 이 회귀는 충분한 headroom을 전혀 요구하지 않아 잘못된 관통 동작을 합격으로 보호할 수 있다. 기존 테스트를 무조건 보존하지 말고 실제 사용자 요구와 일치하도록 교정.
- 현재 01 HMAP의 삼각형 선형 보간에 근거한 검토값: upper-bridge 중앙 상판 1.426m, ground -0.358m, 하부 여유 1.605m; cart-bridge 중앙 상판 .574m, ground -.412m, 하부 여유 .806m. 두 교량 시작점 0.06m 내부의 여유는 각각 -.153m/-.138m(교두보 상판 일부가 지반에 묻히는 위치). 실제 compiled packet/face query로 재확인하고 전 구간의 높이·폭/actor collision body를 대조할 것. 이 계산은 사용자 스크린샷의 정확한 좌표 재현은 아니다.
- `terrain.mjs`→`engine.mjs:walkVector/walkOrigin/cteActorPosition`→`world3d-combat.mjs:actorWorld`→`world3d-actors.mjs`의 물리 발점·surface ID와 표시 root/foot contact 및 실제 deck top/underside가 일치하는지도 확인. 상판 support가 기록되어도 모델이 실제 상판과 관통하면 실패. 수동 카메라/목표 ray의 surface ID 유지 및 현재 보이는 카메라와 picking의 일치는 기존 수정 보호.

### 수정 및 수락
- **P0:** 실제 사용자 입력(PC WASD/방향 조작, 이동 패드, 목적지 지정 등 실제 지원 방식 모두)으로 정상 01 시작에서 양쪽 다리에 접근. 중앙/좌우/대각선/측면/입구 경계/상판→지면/상판→하부, 이동 중 방향 변경·정지·턴 전환·저장 재개·피격/밀림 등 관련 경로에서 재현. 특히 기존 자동 검수의 교두보 정렬 또는 상판 목적지 지정 성공만으로 판단 금지.
- 캐릭터의 실제 공통 충돌 높이 및 폭/footprint와 bridge slab의 top/bottom/side 간 겹침 및 경로 sweep/clearance를 검사. 합법적 상판 접근·실제 연결면을 통한 이동 유지; 낮은 상판 아래로 몸이 들어갈 수 없는 경로는 진입 전 차단하고 목적지 지정은 가능한 정상 상판 경로로 안내. 충분히 높은 교량 아래의 정식 하부 이동은 보존. 상판과 지면 중 무조건 가장 높은 surface로 snap, 측면에서 갑자기 위로 순간이동, 화면만 모델을 위로 옮기거나 다리를 반투명하게 하여 문제 은폐, 모든 다리 밑을 무조건 막기 금지. 공통 solver의 물리/충돌 계약으로 해결하고 필요한 경우 저작된 접근면을 최소 교정. 기존 정상 다리/경사/계단/물/AI·낙하 및 투사체 충돌 보호.
- 회귀 테스트: 기존 01 실제 두 bridge에서 부족한 clearance의 하부/옆면 진입 불가, 양쪽 portal 상판 이동 가능, 충분한 headroom의 별도 bridge fixture에서는 하부 이동 가능, 다양한 actor 몸 높이와 radius 및 입력 step/대각선/저장 복구. 실제 이전 관통 상태에서의 저장 재개는 기존 호환/안전 지지면 복구 정책에 맞추고 저장 삭제/임의 텔레포트 금지.
- 로컬 GPU 실제 정상 속도 영상으로 양 다리 접근과 상판 중앙에서 설오 두 발이 상판에 올라가 있고 몸통/발의 관통이 없는 것을 가까운 카메라와 일반 전술 시점에서 직접 확인. surface ID·물리 발점 Z·표시 root/발점 Z·상판 top/bottom·필요 clearance의 전후 로그. 제보와 같은 하부 관통이 가능한 입력 경로를 찾고 수정 전 실패/수정 후 성공 증거를 남긴다. 이후 정식 Pages 동일 실제 사용자 조작 확인, 배포 소스/패킷 SHA/캐시 상태 확인. 기존 성공 사례만 재현하거나 지지면 ID/테스트 PASS만으로 완료하지 않는다.

## 실행 및 수락

최우선 P0 Critical: ENTRY-10 교량 관통 재현/수정. A. ENTRY-01/02/06/05 성능·로드·렌더 경로 조사/수정, B. ENTRY-03/04 주막 미술·연기 및 01 조명, C. ENTRY-07/08/09 UI 통합 마감. 독립 작업은 병행 가능하되 같은 공용 CSS/renderer/lifecycle 충돌 방지. 계획 번호는 수락 추적용이다. 기존 P0 정상 기능 재현은 영향받는 대표 사례만. 로컬 하드웨어 GPU Chrome 확인, 실제 normal-speed 가로/세로 영상·음향/정상 조작, 정식 Pages 검수. 실제 GPU/모바일을 구분, 미확인 사실을 합격으로 기록 금지. 전체 테스트 반복보다 결함 해결 및 최종 실연 중심. 주막 idle와 출발/대화 A/B, 오프닝에서 주막으로의 실제 전환, 정비/시연 동시 구동, 밤 전장/저장, 모든 비HUD panel 및 PC typography를 최종 확인.
최신 master 통합 및 정식 Pages 배포/확인 계약은 AGENTS에 따름. 기존 작업의 정상 수정, 저장, 일반/디버그, 다른 세션 보호. 새 playable URL/새 엔진/범용 UI 프레임워크 금지. 결과 `game/docs/topview/WORLD_3D_ENTRY_PRESENTATION_POLISH_REPORT.ko.md`에 ENTRY-01~10별 원인/변경·정상 GPU 측정/실제 검수 및 잔여 결함/미검수/배포 근거. 로컬 증거 경로 또는 기존 CI artifact만, 원시 자료 Git 금지. 사용자 지시 확정값: 사전 준비, fade-in+zoom-in, 배우 모션/식사 소품, 비HUD 이미지 패널·A/B 두 종류, 기예 렉, DSS 선명도, 비기 메뉴 제거, 01 밤 및 PC 글자/패널 확대. 구체 시간·표준 px·구도/LOD/동작은 구현 검수용 제안값.
