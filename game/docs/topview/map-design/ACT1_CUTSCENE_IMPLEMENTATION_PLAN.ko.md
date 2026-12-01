# 혼로 Full 3D — 1막 컷신 상세 제작 계약 및 공통 연출 시스템 (MAP-CS)

작성 2026-12-01 KST. 기획/검토 완료안, 사용자 검토 및 후속 구현 인계용. 조사 기준 master 2f7886317c200ea48a23ee473d13748d208ac722 (15:32 KST). **이번 변경은 문서뿐이다.** 앱/지도/대사 데이터/에셋/빌드·Pages는 변경하지 않는다. 최초 23개 후보를 실제 지도와 이벤트에 맞춰 발전시킨 아래 26개 카드(기존 실제 이동 장면 포함)는 별도의 새 전술/서사 개편이 아니다.

## 0. 정본 및 읽는 순서

- [스테이지 제작 SOP v1.3](../../STAGE_PRODUCTION_SOP.md), [맵 디자인](../WORLD_3D_MAP_DESIGN.ko.md), [컷신 SOP](../WORLD_3D_CUTSCENE_SOP.ko.md), [1막 23개 후보](ACT1_CUTSCENE_CANDIDATES.ko.md). 본 문서와 두 상세 부록이 후보의 실제 제작 구체화이며, 후보 자체는 역사적 발굴 자료로 보존한다.
- [1~3장 MAP-2](ACT1_01_03_MAP2_DETAIL.ko.md), [4~10장 MAP-2](ACT1_04_10_MAP2_DETAIL.ko.md), [공간 부록](ACT1_04_10_V04_GEOMETRY.ko.md), [MAP-3 1~3 보고](ACT1_01_03_MAP3_REPORT.ko.md), [MAP-3 4~10 보고](ACT1_04_10_MAP3_REPORT.ko.md), [1막 실제 자산](../ACT1_3D_ASSET_CATALOG.ko.md), [3D SOP](../WORLD_3D_PRODUCTION_SOP.ko.md), [대사 가이드](../../story/HONRO_NARRATIVE_VOICE_GUIDE_v2.0.md), [서사 기준](../../story/README.md), [현재 대사](../../../../shared/data/narrative-current.json).
- 상세 카드: [01~05장](ACT1_01_05_CUTSCENE_DETAIL.ko.md), [06~10장](ACT1_06_10_CUTSCENE_DETAIL.ko.md). 기존 MAP-2 이벤트 행/노드/설계·물리 계약을 참조하는 부록이며 새 TMJ/게임 이벤트의 진실 원천이 아니다. 맵이 후속 수정되면 카드의 **관계/의도**를 보존하고 실제 지지면, 배우 위치, 앵커를 다시 resolve한다.
- 실제 우선순위: 최신 사용자 승인 및 스토리 정본 > 현재 활성 판본의 사건/서사/저장 계약 > 실제 MAP-3 지형과 배우 > MAP-2 기획 > 후보. 숫자·앵커와 렌더가 다르면 실제 사용처를 확인하고 편차를 보고한다. 이미 저장된 대사·좌표·이벤트는 현재 카탈로그로 덮어쓰지 않는다.

## 1. 실제 대조 결과 및 핵심 수정

| 사실/차이 | 반영 결정 |
|---|---|
| 01~10 Full 3D 원천이 master에 통합. 1~3 파일럿 후 4~10 보고에는 01~06 정상 진행 4/20/5/9/8/12R, 07~10 실제 이동·통제 검수, 10→11 전체 캠페인 이관 기록. 최종 07~10 정상 연속 승리/실기 GPU 미측정 | 이미 만든 맵 재설계 금지. 실제 이벤트와 스크린샷·영상 링크/통제 원자료를 카메라 블로킹 기준으로 활용. 02의 95m 호송과 20R 문제는 별도 밸런스 과제이지 컷신으로 운구를 진척시키지 않음. |
| 01 cart는 C, 실제 cart-wave 발점은 M, 나무꾼은 I. 증언의 수레 이야기는 과거 사건 | 수레 앞에서 허위 적 소환/나무꾼 이동 대신 실제 서로 다른 위치를 카메라로 연결. 종의 정체는 보여 주지 않음. |
| 02 B/D/F L4의 설오와 아래 운구로 R 도착은 별개. 생존 호위에 따라 porter 교대 가능. 모델 매핑 objective=empty_bier, 연실=medium, 복만=woodcutter, 백산=hwigyeom | 원거리 교차 편집, 홍만 이름 공개 전 이름·자막·그래픽 누설 방지. 정상 운구 상여 및 4 grip 연기는 실제 필요 신규 연결. |
| 03 장부 상호작용과 2회 적 종료가 별개, 장승 선택 보스. 04 실제 승리 기준은 피란문 생존/방어 라운드 | 장부 후 즉시 승리 컷 금지, 휘겸의 이동/퇴장은 실제 기존 outcome에. 04 새로운 주민 호송 목표/마지막 주민 스폰 금지. |
| 05 G/H 실탄 비교: 닫힘은 waterfall-window 접촉 피해 0, 개방 후 320→240; H와 주박목 실제 보정 | 실제 receiver-5/물길 개방만 촬영, 설오 발사와 피해는 플레이. 진 이탈 및 반복 개방은 월드 피드백. |
| 07 실제 resident-1/2/3의 2/3/2 차단병, 구조 순서 자유, 죽으면 실패. 멀리 있는 담허도 컷신 때문에 옮길 수 없음 | 구조 성공한 실제 active actor와 주민 중심. 첫 소단 단서는 순서 독립, 세 명 완료 정보는 outcome에. |
| 08 stage8-bier.js는 두 결박 파괴 후 플레이어 대응 기회/실제 점유·위험 검사를 거쳐 canonical 이동(F→G→H→I, 보고 71.52m)을 이미 보유 | 08-1 입장은 아직 결박된 실제 상태. 08-M 기존 이동을 카메라/리깅 연출하는 추가 카드; 강제 이동/skip 우회 금지. 보스 먼저 제압한 경우 미발동. |
| 09 story-staging.js의 act1-sodan-first-receiver-v1, act1-sodan-upper-yard-departure-v1 실제 reveal/퇴장. 양 진 순서 자유 및 09/10 279 공통 인스턴스·18 제어 영역 일치 | 같은 소단 actor, 두 진 위치 실제 순서, 기존 이동/저장/대사와 연출을 통합. 10에서 같은 공간이 읽히게 카메라 방향 계승. |
| 10 narrative-revision.js beforeCooperation: binding 파괴→offering→대화 완료 accepted. mission.js: accepted 이후 안전 경계, 첫 실제 rush 성공→동일 boss side2 변환→cooperationDefense. 6회 완료 후 withdrawal.ready; 실제 소단 보행+세 영웅 외문 집결→withdrawing→safe→outcome | 후보 10-2를 10-2a/2b로, 10-3을 10-3a/3b로 나눔. 첫8(서4+동4)/후속6+6+3, cap28, 6회 보호 불변. 3회는 전장 대사. 문 닫힘과 승리 후 실제 외문 아웃트로, 나무 아래 매듭 풀기는 6회 완료 직후에만. |
| 10 TMJ 전체는 GitHub 텍스트 응답 크기 제한으로 직접 파싱하지 못함. MAP-2 §8, MAP-3 보고, 실제 10-motion/mission-control 원자료 및 mission/withdrawal 코드로 대조 | G 의식점 기록 XYZ=(42.24,24.64,7.5)m, 외문 진입 표본 (107.756,65.451,1.5)m. 최종 카메라/소켓은 실제 컴파일 앵커 resolve 필수. 실제 GLB를 이번 채팅에서 렌더하지 않았음. |

현 master의 Tiled 01~09 Anchor/Actor/Escort/Waterfall 레이어를 실제 JSON으로 대조했다. 10장은 위 제약을 기록했다. MAP-3 근거는 재실행이 아니라 보고서 및 원자료 조회이다. 후보의 연출 시간/구도/신규 모션은 **제안된 제작 입력**, 현행 기능/품질 검증 결과와 구분한다.

## 2. 전체 리듬 — 후보 23 → 카드 26

A 4, B 18, C 4. A 3~8초, B 10~30초, C 30~90초(의미 있는 연출 시간, 수동 읽기 대기 제외). 기존 대사 행 수·이전/다음·기록·분기 그대로. 추가 카드 중 08-M은 이미 존재하는 실제 이동의 연출 개편이며, 10-2a/2b와 10-3a/3b는 기존 사건 게이트를 존중한 분리다. 연속 재생을 강제하거나 카드 수를 채우지 않는다.

| 장 | 카드 (후보 ID 유지, 추가 접미사) | 핵심 연출 |
|---|---|---|
| 1 | 01-1 A, 01-2 B | 위협과 고개 너머 단서. 조작을 빨리 넘긴다. |
| 2 | 02-1 B, 02-2 C | 수직적 엄호→상여가 홍만의 것이라는 발견. 정적과 거리. |
| 3 | 03-1 B, 03-2 B | 선택 보스의 위압감→장부·붉은 실. |
| 4 | 04-1 B, 04-2 B | 피란문 방어→실의 방향. |
| 5 | 05-1 B, 05-2 A, 05-3 A | 폭포의 규모→사격창 개방→장력 전달. |
| 6 | 06-1 B, 06-2 B | 파손 교량/부상자→세 동행의 다음 목적. |
| 7 | 07-1 B, 07-2 B, 07-3 B | 세 주민의 서로 다른 증언. 구조 순서 자유. |
| 8 | 08-1 B, 08-M B, 08-2 B | 빈 틀의 불길함→기존 하강→제압. |
| 9 | 09-1 B, 09-2 C | 처음 보이는 소단→불신과 후퇴. |
| 10 | 10-1 B, 10-2a B, 10-2b C, 10-3a A, 10-3b C | 중심 줄, 협력의 검증, 외부의 적, 매듭 해소, 철수 뒤 쉼. |

## 3. 공통 카메라/연기/음향 설계 문법

### 3.1 공간 기준, 샷 카드
카드의 노드 문자/앵커는 기존 MAP-2/실제 TMJ를 참조한다. 계획 좌표 u,v는 3.2m 단위, 신규 TMJ 발점은 (128u,88v) px, 게임 보행은 (360u,360v) legacy 단위 변환이며 3D 세계 좌표는 compiler/worldCoordinates로 해석한다. TMJ y는 높이 z가 아니다. 모든 카메라/배우 로컬 좌표는 실제 XYZ(m), 발점은 Major+Minor 및 교량/계단 support를 평가한다. 투영과 Three.js Y-up 변환은 한 번. 기존 축/렌더 셰이더 소유권 유지.

카드에서 E=establishing, M=중경 전신/무릎 위, R=reveal, T=tracking, O=object/landmark, S=반응 two-shot. 제안 시작값(실제 피사체 크기/FOV 및 기존 perspective 카메라 arm 한계로 조정):
- E: 피사체 중심/상하층 관계에 aim, 수평 이격 12~30m, 실제 발점 위 고도 8~20m, 하향 pitch 약 35~55°, FOV 40~55°. 큰 폭포/협곡은 최대 30~45m arm을 실제 맵 가시성으로 조정. 먼 줌의 전체 지도를 매번 보여주지 않는다.
- M/S: 피사체 전방 3/4 방향, 거리 3.5~7m, 카메라 높이 1.6~3.2m above local ground, 하향 8~22°, FOV 32~45°. 2명 프레임은 실제 간격이 3m 내외일 때만. 3인/상여는 거리 6~12m, 더 넓은 프레임. 발·무기·상호작용 대상과 주변 지면을 포함. 극단적인 얼굴/손 확대 금지.
- R/O: 목표의 실제 위치와 한 명의 시선 연결, 거리 2.8~8m(대형은 8~16m), 높이 1.6~5m, 하향 12~35°. 소켓·손·실을 인물의 몸통 일부와 함께 담아 조형 한계 은폐가 아닌 의미 전달.
- T: 대상의 현재 이동 경로를 실제 추적, 거리 5~10m, 높이 2.5~5m, 진행 반대 30~60° 오프셋. 이동하는 배우가 아니라 카메라만 속도 보간. clip stride와 world speed 일치. 길게 이동하는 08/09는 필요시 고정 샷 2개로 연결하되 canonical 이동 생략 금지.
- 모든 카드의 방향(예: 강 건너, 동쪽 외문, G→I)은 실제 월드 상대 벡터에서 yaw 계산. 후보 카메라를 중심/좌우 30°, 높이 +1~2m에서 raycast하여 지형/수관/건물 차폐 및 카메라 near plane 검증. 샷 사이 0.3~0.6초 ease 또는 hard cut, 180° 관계 유지; 대형 지형 관통하는 연속 비행 금지. 실제 카메라 충돌이 불가하면 더 높은 적법 구도/분리 샷. 무대 밖 배경 없음은 심도/낮은 구도로 속이지 말고 상향 보정.
- 가로 16:9는 주요 subjects 좌우 분할, 세로 9:16은 같은 공간 관계를 전후/상하 배치하거나 2개 샷으로 나눔. 피사체 bbox 10% 여백, 하단 23~30% 자막 영역(실제 safe-area+텍스트 길이 고려), 중앙 상단/중앙에 손·목표. 컷신별 세로 대체 구도가 우선. reduced motion은 glide 대신 cut/hold, 강제 shake 없음. 정지 프레임만 보여 주는 대체는 신규 XYZ 컷신 완료로 인정하지 않는다.

### 3.2 동작, 음향, 효과
- P=표현 전용. 기존 actor의 렌더 transform/heading/clip만 변경, 원래 XYZ·지지면·HP/기력/이동도·RNG·조준/행동 비용·선택·턴은 불변. 가능한 0~0.6m 동작(상체/시선 회전 선호), 이동이 필요하면 기존 space.route/body sweep을 읽기 전용으로 확인한 후 제자리로 돌아옴. 배우 사이 거리·층이 멀면 분리 샷, 어떤 경우도 실제 플레이어를 끌어오지 않음. NPC canonical 이동 C=기존 owner가 실제 위치를 변경하는 이벤트. 08 상여/09 reveal과 퇴장/10 변환·철수·외문이 대표. P가 C를 대신하지 않는다. 
- 모션은 시작→동작→유지→자연 복귀. 발 접지, 도구 소켓, root motion 중복 제거. GPU 예산은 기존 스킨/인스턴싱 활용; 필요한 배우만 샷 내 높은 animation update 빈도로, 비가시 배우는 기존 최적화 유지. 전투 중 idle과 이야기 연기의 clock을 분리하되 시뮬레이션 dt=0.
- 말의 내용이 가리키는 대상에 카메라, 화자 매 행 컷 금지. 기존 rowId/scene resolver와 실제 metadata/revealName/speaker allowed 사용. 아래 카드의 S<n>은 stages[n].story 배열, O<n>은 outro 배열의 **0-based inclusive index**(예: S2[0..2]); E(key)는 narrative-current.scenes[key], I(key)는 interaction.*, A<n>은 arrivals. 실제 rowId의 고정 참조와 함께 사용한다. 줄 인덱스는 검토 편의; 제작은 active/frozen rowId와 실제 큐 소유권으로 결합한다. 새 대사 원문/대사 데이터는 이번 문서에서 바꾸지 않는다. 기존 대사 및 행의 목적, 말하지 않는 비주얼 beat를 활용. 문서/서술/안내 행은 기존 읽기 UX/저널 유지. 같은 대사 다른 경계에서 두 번 재생하지 않음. 시퀀스 편집은 활성 큐가 해당 행을 실제 소유하는 경우만.
- 음향: 기존 장 BGM 유지, dialogue gate 3~5dB duck 제안, 주요 사건은 공간 소리 우선(계류/폭포/발자국·나무/실/방울). 대사 자동 타이머 없음. 실제 audio registry 조사 후 기존 음원 키 연결. story-staging에서 sodanBell 키 확인; 묵종 음원은 1막에서 물체/정체를 드러내는 반복 재생 금지. 01 나무꾼의 밤 종소리는 증언이며 현재 시점에서 실제 종이 울린다고 새 사건을 만들지 않음. 작은 방울은 05/09/10 소단 연결. 플레이어 실제 발사/명중 SFX 중복 금지.
- 실·진의 색/장력: 얇고 탁한 적갈색 실, 당겨짐은 기하의 장력 변화/낮은 섬광/진동, 혼의 이동은 기존 영체/VFX 언어의 낮은 휘도·짧은 시각 입자. 사격 피해/HP/충돌이 없는 P-VFX. 실제 world flags에 매핑하여 05 물막은 실제 충돌과 같은 상태, 07 해방, 09 진, 10 중심 줄의 표현을 구분. VFX-5의 투사체/랭크/피격 시스템을 개별 컷신에서 수정하지 않음. VFX-4 카메라 충격과 경쟁하지 않는다. 전장 wind=0(09)에 나뭇잎·실의 바람 흔들림을 추가하지 않음. 

## 4. 공통 Director와 상태 계약 (후속 구현)

현행 검토: shared/runtime/story.js는 queue/ready(actorTurnSerial, waitActor)/allowed/remember/save/finish/outcome으로 대사 경계와 기존 기록을 소유. story-staging.js registry는 move/look/fx/field-evidence + dialogue, cue·reader·snapshot·restore, reveal. story-direction.js는 블로킹, story-framing.js는 camera.targets/subject framing 및 safe exit 등. topview/src/chapter-motion.mjs는 storyWalk와 convoy/bier/sodan route·sweep을 실제 구현하므로 일반 storyWalk가 u.x/y 및 stride를 직접 변경한다는 점에 유의. world3d-view.mjs의 PerspectiveCamera/subject framing 및 install.mjs의 scene.uiBlocked/입력 해제를 재사용. 현재 ActorMotion은 전투/launch/locomotion 위주, world3d-actors.mjs의 manifest+GLB 실제 clip 샘플링; 임의 honroScenePose가 새 3D 리깅 애니로 자동 해석된다고 가정하지 않는다. 

### 4.1 최소 구현 범위와 데이터
기존 story queue/lock/snapshot과 공통 렌더러를 확장하는 **한 개의 경량 Cutscene Director**. UI 팀은 공용 자막, 버튼/접근성, HUD API를 담당하고 맵 세션이 scene 카드·스케줄·카메라·actor motion을 소유. 새 동영상 플레이어, 범용 timeline editor, 새 이벤트 엔진/DB/물리·다른 스테이지 패치 금지. 예시(데이터 구조 제안, 코드 아님):
- sceneId = act1.cs.01-1 ... act1.cs.10-3b; sourceEvent/rowId, revision(opt-in tvMap3), ownerPhase, prerequisite, firstKey, cast(실제 id 또는 active actor/role resolver), shots(anchor/actor/support+relative camera), beats(parallel presentation channels), post(원래 큐 continuation). 
- beat = seconds/lineGate/ownerGate, subjects, camera cut/move/track, face, clip/phase/blend/hold, optional P-path, environment/sound (presentation), dialogue existing row ref, canonical owner signal. 데이터만으로 충분; scene마다 복제된 JS 상태머신 금지.
- enqueue는 실제 이벤트 소유자가 결과를 커밋한 곳 또는 기존 서사 큐의 scene boundary에 건다. 필수 event ownerGate(08 movement, 09 reveal/exit, 10 offering→accepted, 10 safe)만 기존 state transition을 호출/관찰. P-only는 engine action API를 호출하지 않는다. trigger retry와 busy 상황에서 중복 enqueue 금지. 기존 story event/delivery 중 같은 row들을 이 시퀀스가 소비했다면 기존 모달에서 재소비 금지. 03-2처럼 서로 다른 source event는 기존 발생 순서에 맞추어 분리 beat만 사용하고 순서를 강제하지 않는다.

### 4.2 실제 실행 순서
1. 입장/실제 actorBoundary 또는 이벤트의 canonical safe point. projectiles/volley/melee follow/summon/ally/review/settleBusy/charging/기존 modal 확인. 전투 정산 진행 중이면 예약 후 원래 시점에 실행, 승리/패배/outcome 전에 대기 컷신 처리 계약을 명확히. 기존 outcome이 pending lines를 앞에 붙이는 흐름을 보존. 패배 시 성공 컷신 폐기. 
2. 소유권 1개: 사용자 현재 카메라(중심·줌·yaw·pitch·manual 및 공격 카메라 복귀), 선택·조준 표시, 입력 상태 snapshot. pointer capture/release, charge 취소(발사 비용 없음), lock, HUD/표식 hide. sim clock 정지, cutscene clock만 진행. 실제 owner가 의도한 움직임(08/09/10 closing)은 기존 시뮬레이션/충돌 경계를 지킨 별도 canonical motion. 
3. 카메라·배우·자막/VFX/음향 병행. 사람 읽는 동안 idle/hold/환경 지속, canonical 연기 중 잠금 해제 안 함. user previous는 대사/해당 P pose만, 실제 효과 역행 금지. 기존 completedStory 및 journal 의미 유지.
4. 정상 끝/skip/재개: scene checkpoint 및 consumed rows, canonical event flag, current beat/owner progress, 기존 story cursor 저장. 새로고침은 해당 실제 사건 이전으로 롤백하지 말고 beat 처음 혹은 안정 scene boundary부터 결정적 복원; 이미 commit된 HP/actor/spawn/receivers/turn을 다시 적용하지 않음. skip은 P 시간을 생략, 필수 텍스트/저널 및 revealName/finishStory 한 번; canonical 이동/점유와 reveal gate는 기존 안전 의미를 반드시 완료하거나 정상 플레이로 돌아가 다시 기회를 받는다. 단순 모든 state를 end로 설정하지 않음. 이전 저장/구판 XY는 기존 snapshot/reader 경로 유지. 신규 장면 준비 실패 시 UI/입력/시점 복원하고 필수 인과를 보존하는 오류 복구 경로를 기록. 성공 검수로 위장 금지.
5. restore: P overrides/scene sound/fx 지우고 실제 배우 좌표/clip으로 맞춤. 카메라 원래 user view로 0.35~0.6초 복귀(장전환/outcome 예외), 원래 HUD/선택/조준/phase 재활성. 터치 중 입력·탭 숨김/앱 이탈에서 duplicate callback 금지. HUD가 숨은 동안 hit targets 제거. 종료 뒤 이전 누른 pointer로 이동/발사되지 않도록 새 입력 필요. 

### 4.3 검증용 state ledger
동일 fixture를 normal/skip/reload로 비교. 허용 차이=scene presentation, 이미 소유자에 의해 발생한 실제 canonical event/기록, presentation clock. 비교 필드: party units ID/side/HP/xyz/support/acted/energy/moveLeft/loadout/cooldown/selected/power; b.round/teamEnds/phase/queue/projectiles/summons/install/RNG/flags; marker collected/quest HP; wave ids+source, reward/xp, story cursors/completedStory/revealName/journal; camera yaw/pitch/center/zoom/manual/HUD/lock. 08/09/10 canonical motion은 최종 위치·중간 점유/실패 규칙 및 저장 스냅샷 포함. scene completion stamp는 해당 전투 판본+안정 scene ID. 구판 진행중 저장에서 이미 이벤트가 지나갔으면 retrospective scene 강제 재생하지 않음; 명시적 재도전에서 새 revision. 신규 화면의 실패를 기존 정지 대사 fallback으로 통과시키지 않는다.

## 5. 공통 및 신규 모션/미술 제작 목록

실제 master manifest: seolo Idle/Walk/Start/Stop(00~11)/Draw/Hold/Release/Recover/Hurt/Death, damheo Idle/Walk/Start/Stop*/Draw/Recover/Skill/Cast/Plant/Hurt/Death, hwigyeom 동일 계열+Guard, sodan 동일 계열+Ward. hound/crow/ghost/medium/ferry_warden/pier_warden/empty_bier/binding Idle/Walk/Prepare/Attack/Recover/Hurt/Death. woodcutter는 world3d-actors에서 GLB clip manifest를 런타임 추출(정확한 신규 동작 재고 미확인); 정적 refuge_gate/field_stretcher/binding_wood/post는 빈 Idle만 생성. 존재하는 이름과 **실제 사용 가능한 리그 동작**을 구분. Draw/Release/Skill를 연출에서 직접 playback할 때 전투 신호 발생 금지; Release를 사람에게 겨누는 대화의 대역으로 쓰지 않음. 현재 모델은 근접 표정/손 연기 전용이 아니므로 medium shot 우선.

### 5.1 공통 모션 그룹 (우선순위 및 실제 대상)
| ID/우선 | 요구 및 시작→hold→종료 | 대상/재사용·신규 판단 | 장면 |
|---|---|---|---|
| M01 P0 | 서서 시선 돌리기/짧은 nod, 몸통 10~25°, 머리 15~35° 범위, 좌/우 0.4~0.8s→자연 hold→복귀 | 실제 rig bone 존재 확인 후 additive pose 또는 소수 클립. Idle/Walk/Start/Stop 재사용. root 고정, 눈/입 모캡 불필요. | 전체 |
| M02 P0 | 설오 활 낮추기·경계 올리기(0.8~1.2s), 느슨한 활 hold, 반걸음·회복 | Draw/Hold/Recover 참조하되 시위를 실제 당기지 않는 전용 BowLower/BowGuard 신규 필요. 손/활 소켓 유지, 화살 생성 금지. | 01,02,03,07,10 |
| M03 P0 | 담허 지팡이 짚기→한 손 가리키기/진 안정 hold→회복 | Plant/Cast/Idle 재사용 가능 여부 실물 검수. 지팡이 접지와 유지 Pose/Point 필요시 신규. | 02,03,05,07,09,10 |
| M04 P1 | 휘겸 검 낮게 경계→한 팔 길 지시→Guard, 칼집/칼 손잡이 연속 | Guard/Recover/Idle 재사용, PointSafe/Sheathe는 신규 또는 몸통 pose. 검 휘두름/공격 금지. | 03,04,06,10 |
| M05 P0 | 일반 인물 몸 내밀기/고개 숙이기/가리키기/놀라 뒤로 0.25m/긴 호흡 | woodcutter·medium 실 GLB 확인. 상체 회전/팔 가리키기/HeadBow 2~3 공용 원형; medium 공격 동작으로 대체 금지. NPC마다 실제 rig retarget 검증. | 01,02,04,07 |
| M06 P0 | 비살상 구조: rescuer 손 내밀기→손/팔 받치기→release, 주민 한 팔 긴장→이완/손 펼치기→서서 숨 고르기 | 설오/담허/휘겸 3명 각 rig, woodcutter/medium 공용 동작. actor가 멀면 손 접촉 없는 same-actor variant; 담허 필수 실제 근접 조건 추가 금지. | 07 |
| M07 P0 | 정상 상여 운구: 손잡이 2~4 grip, 서행/멈춤/내려 놓음 표현, 실제 carrier pose·stride 연계 | objective=empty_bier 현재 매핑 개선 및 ART-A1 funeral-bier(grip_* Y=.31), 실제 살아 있는 porter만. 없는 porter 4명 강제 합성 금지. resting pose, 짧은 모션; 전술 발점/footprint 불변. | 02 |
| M08 P1 | 설오 장부 살피기(펼친 책/시선, 1.3s→hold→접기), 휘겸 부상 상태 확인(손 또는 고개) | 소켓/리그 확인, 도구 장착과 교차. 책 prop 표현만; 현재 ledger marker/기록 수집 유지. | 03,06 |
| M09 P0 | 소단 줄 잡고 버팀→손목 당김→힘을 조금 덜기→계속 잡음. center knot 접촉/방울 socket, breath loop. 09/10 서로 다른 phase 블렌딩 | Ward/Idle 참고, hand grip/strain/partial release 신규(전투 Ward를 그대로 대사 연기로 사용하지 않음). 09 첫 드러남/퇴장은 같은 모델 Walk+upper-body hold. | 09,10 |
| M10 P0 | 소단 중심 실 놓기 1.2~2s(6회 완료), 손가락 힘 빼기/일어서기→실제 보행 연결; 외문에서 무릎/돌에 앉기→방울 무릎에 내리기→천천히 손가락 펼침/지친 호흡 | signature 전용 2~3 연속 클립/hold, 별도 모델 금지. 실제 좌면 없으면 안정 쪼그려 앉기/서서 손 펴기 변형, 돌에 관통하지 않음. hand rig 한계 확인. | 10-3a/b |
| M11 P1 | 묶인 상여 몸체의 작은 긴장, 실제 이동 Walk, 제압 후 정지/Death | empty_bier 기존 애니 우선, 움직이는 실제 충돌/footprint 보존. | 08 |
| M12 P1 | 문빗장 닫기(문짝 pivot 0.72s 기존 의미, 목재 latch), 휘겸은 실제 외문 가까이 있을 때만 손 연기 | 기존 withdrawal.frame 1.1s 종료 계약, 문 3D asset 연결 필요, 손잡이 소켓. 조작 불가능한 곳에 새 문 충돌을 추가하지 않음. | 10-3b |

P0=의미/연출 핵심, P1=실제 구도 검증 후 비용 대비 필요한 것. M02/05/06/09/10은 기존 clip에 없는 연기여서 미술 세션 작업 후보. 먼저 현재 GLB·Blender rig·socket 검수 후 원형을 줄인다. 모션 이름은 제안이지 현 manifest 이름으로 등록됐다는 뜻 아님. 1막 NPC 전원을 신규 모델링하지 않고 실제 ID→공유 리그로 제작하되, medium NPC의 괴물 외형/전투 자세가 연실·춘례·월이의 사람 연기를 훼손하면 **공용 평범한 주민 스킨/의상 1~2종**을 P0 보완(미술 담당 판단), 별도 컷신 전용 스탠드인 복제 금지.

### 5.2 미술·환경·음향 자산
| ID | 기존 및 부족분 | 계약/검수 |
|---|---|---|
| A-CS01 | ART-A1 funeral-bier/bier_frame/funeral_flags, 기존 empty_bier, 실제 운구 배우 | 02 정상 상여를 기존 어두운 08 빈 상여와 같은 구조적 특징으로 읽히게. actor loader의 02 objective=empty_bier 대역을 실제 정상 자산으로 선별 연결. 크기/HP/실제 충돌 유지, grip 위치 및 porter 접근 확인. 08은 본체 스킨/리그 보존. |
| A-CS02 | cart/woodcutter 기존, ledger=표시 binding, ART-A1 hut/shed | 책 접힌 표지+열린 한 장/한지 prop, 필요 시 수레 짐말의 과거 증언용 실제 기존 모델 여부 확인. 새 시체/회상 월드 기본 금지. 03 책의 기록 글자는 기존 document UI. |
| A-CS03 | ART-A1 refuge_gate, field_stretcher, rope/wood/flags | 04 문과 06 실제 들것의 기존 actor. 필요시 들것 위 비전투 담요/붕대 환자 실루엣은 실제 기존 운반대에 붙은 1개 render child, 새 HP/대사/호송 조건 없음; 없으면 실제 들것/흰 천으로 전달. 문 주변 피란민 군중은 필수 아님, 존재하는 NPC 먼저. |
| A-CS04 | 현재 story-act1-art.js 2D thread/receivers/rescue 효과, ART-A1 binding_wood/post, ritual_rope, guardtree | 실시간 3D spline/장력/손목·나무·진·주박 socket 연결, low-poly strip/tube + 공유 재질, 최소 LOD. VFX는 실제 marker/flag의 상태 및 변형 상태를 사용. 같은 실·색·진 문법을 03→10에 재사용. 05 물막은 기존 world geometry를 사용하고 새 렌더·충돌 복제 금지. |
| A-CS05 | 09/10 공유 신수, 실제 09 exit와 10 G 및 X | 소단 손/방울/중심 실 anchor 확인, red mud를 외문 바닥/실제 적 발목의 절제된 재질로(없는 표식이면 외문을 가리키는 대사/실제 지형 우선). 10 외문 기존 drawGate 2D 표현을 실제 pivot model/빗장 3D 연결. 앉을 기존 바위 찾고 앵커 후보만; 없으면 M10 대체 포즈. 새 TMJ·충돌 변경은 별도 사용자 합의. |
| A-CS06 | 기존 BGM/SFX, sodanBell, 물/바람/발/나무 소리 | registry/라이선스/공간음 재고 조사, 없는 경우 필요한 짧은 foley: 나무 삐걱임, 종이, 천/실 장력, 발·빗장, 물길 low/high crossfade, 숨/정적. 더빙/새 BGM 필수 아님. 효과는 canonical event의 동일 사운드와 중복하지 않고 음량/모바일 스피커 검수. |

담당: 맵 세션=카메라, 사건 hook, 앵커·배치 참조, 컷신 데이터·실제 플레이 검수. 미술 서브=M01~12 및 A-CS 신규 자산/모션, 원본·manifest/소켓·치수·검수 인계. 메인=공통 owner/물리/저장/merge, UI=자막/skip/HUD/접근성, VFX=공용 시각 문법/공유 particle. ARTA/VFX/UI/Act2 별도 진행 변경을 덮어쓰지 않는다. 필요없는 공용 자산 신규 제작을 최소화.

## 6. 실제 작업 순서/수락 기준

- CS0: 새 master 확인, MAP-3 판본·story/active row IDs·actor map/실 GLB·audio·UI/VFX 통합 여부. 이번 문서의 26카드와 event owner mapping을 작은 데이터 manifest로 옮기고 담당 간 공통 API 합의. 작업 branch 예: codex/act1-realtime-cutscenes, 승인 없이 master 코드·Pages 배포 금지.
- CS1: SOP 대표 3개 (01-2, 02-2, 05-2). 나무꾼 P actor/대사·복귀, 고지/운구 분리 및 revealName, 실제 물길 collision 동기. 1회 공통 Director 및 최소 M01~03/05/07. 먼저 01-2로 정상/skip/reload 상태 동등성 확보. 02·05의 필요한 미술과 병행; 미완성 신규 모션은 명시적으로 검수 실패/부분 결과로 남김.
- CS2: 01~08 남은 일반 장면, 08-M 기존 canonical motion을 공통 camera/skip/lock에 결합. 07 세 구조 최소 두 순서, 03 보스 생존/사망, 04 gate 보존, 05 반복 개방, 06 호송 실제 상태. 기획 외 전투/밸런스/맵 개조 금지.
- CS3: 09/10 shared shots와 M09/10 signature 자산. 09 두 순서 및 실제 숨김 배우 reveal/퇴장, 10 offering→accepted→rush 성공·실패 재시도→6회→4인 외문→safe. 3회 중간 대사는 짧은 HUD 유지. 08/09/10 canonical skip 회귀 집중. 막 엔딩 스틸과 2막 인계 보존.
- MAP-4: 장면당 한 번 실제 영상/연속 프레임(전후 조작 포함), 세로/가로 대표 구도, 한 번의 정상/skip/reload 각 유형 대표 + 고위험 canonical 모든 변형. 자동 검사·영상/눈검수 분리. 전체 1~10 반복 완주 및 무관 스킬 전수검사 금지. 기존 MAP-3 근거 재사용, 실제 변경 영향만 검증. 물리 GPU 미확보면 실기 미검증. 05/08/10 전체 전장 590k/637k/852k tris 보고에 비추어 시네마틱에서 전장 전체 actor를 고주사율로 갱신하거나 멀리 있는 지형 무조건 표시하지 않음. 동일 대표 샷 전후 frame/p95/실배우 수 비교. 
- 제출: scene별 상태(구현/부분/미실행), 기준 SHA/branch, 동영상 또는 프레임, source event/rowId/actor anchor, 정상·skip·재개 state ledger, 기존/신규 clip 및 asset manifest, 남은 결함/의존성. 신규 코드 구현은 후속 사용자 지시. UI 작업 완료/미술 승인/게임 출시를 섞어 주장하지 않음.

## 7. 2막 이후의 맵 기획 적용

SOP v1.3의 MAP-1에서 막 전체 연출 리듬/필수 정보/캐스트를 선정, MAP-2의 기존 각 이벤트 행에 컷신 ID(또는 bark/reader/없음), 타이밍, 실제 anchor·height/가림/퇴로, 대사 rowId, owner, shot/beat, 공통·신규 motion/asset, 정상·skip·재개 및 예외를 함께 작성. 맵 형상과 배우·실제 발동을 동시에 결정. 별도의 후행 영상 프로젝트로 떼지 않는다. 2막 동굴의 카메라 occlusion/천장·복층, 다리 아래 실제 지지면, 잠운사·불상·묵종은 2막 전용 기획에서 해당 엔진/미술 능력을 확인한 후 설계. 1막에서 묵종·어그러짐의 정체를 미리 노출하지 않는다. 현재 2막 문서/앱코드/맵은 이번 변경 대상 밖.

## 8. 출처 및 미확인

실제 코드: [story](../../../../shared/runtime/story.js), [staging](../../../../shared/runtime/story-staging.js), [direction](../../../../shared/runtime/story-direction.js), [framing](../../../../shared/runtime/story-framing.js), [catalogue](../../../../shared/runtime/narrative-catalogue.js), [story content](../../../../shared/runtime/story-content.js), [narrative revision](../../../../shared/runtime/narrative-revision.js), [mission](../../../../shared/runtime/mission.js), [objectives](../../../../shared/runtime/objectives.js), [stage8-bier](../../../../shared/runtime/stage8-bier.js), [withdrawal](../../../../shared/runtime/sodan-withdrawal.js), [chapter motion](../../../../topview/src/chapter-motion.mjs), [world3d actors](../../../../topview/src/world3d-actors.mjs), [ActorMotion](../../../../topview/src/character-motion.mjs), [3D view](../../../../topview/src/world3d-view.mjs), [clip manifest](../../../../topview/assets/characters3d/manifest.json). 구체적인 10장 실제 발점은 [10-motion](evidence/act1-04-10-map3/10-motion.json), [10-mission-control](evidence/act1-04-10-map3/10-mission-control.json). 카메라 후보의 실제 occlusion/프레이밍, GLB 손·표정/소켓 리깅, 모든 SFX의 실제 재고, GPU 및 모든 장면의 플레이는 아직 시험하지 않았다. 이번 문서 작업에서는 공개판/앱 빌드·플레이를 수행하지 않았다.
