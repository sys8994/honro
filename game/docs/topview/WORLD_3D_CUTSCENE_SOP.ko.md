# 혼로 Full 3D 스테이지 제작 SOP — 실시간 인게임 컷신

**전 막 설계 LOCK**　[스테이지 설계 대원칙](../genesis/STAGE_DIRECTION.ko.md)을 지형 지침과 함께 우선 적용한다. 마지막 플레이의 위치와 잔적을 첫 컷에 잇는다. 전역 숨김·무근거 집결로 안전을 연출하지 않는다.

실시간 컷신의 공통 연출·상태·제작 계약은 이 본문이 소유한다. 장별 사건은 [1막 01~05](map-design/ACT1_01_05_CUTSCENE_DETAIL.ko.md)·[06~10](map-design/ACT1_06_10_CUTSCENE_DETAIL.ko.md), 승인된 미구현 2막은 [2막 상세](map-design/ACT2_CUTSCENE_DETAIL.ko.md)가 소유한다. 기존 대사·기록과 실제 사건의 소유권을 보존하며 컷신에서 새로운 목표·서사를 만들지 않는다.

결정 순서: 2026-12-01의 초기 23후보(A3/B16/C4)를 실제 사건 경계로 26카드(A4/B18/C4)로 구체화했다. 08-M 실제 하강을 독립 카드로 보강하고, 10의 협력 제안/실제 증원 성공과 매듭 해소/철수 완료를 각각 분리했다. 같은 날 후속 Direction v1.1은 낮은 카메라·근접 샷·고정 visual 스케줄을 사선 전술 시점과 읽기/동작 게이트로 대체했다. 변경되지 않은 사건·대사·배우·저장 계약은 계승했다. 초기 세 문서는 이 본문과 장별 카드에 통합했으며 원문은 [기준 44424c083](https://github.com/sys8994/honro/tree/44424c083cd3664c15bc21e29cffa67f4ff52626/game/docs/topview/map-design)에서 복구할 수 있다.

구현 상태: `cutscene-director.mjs`, `cutscene-poses.mjs`, `act1-cutscenes.mjs`에 공통 Director와 26카드가 존재한다. 이것이 모든 배우 접촉·연출·실기 품질 수락을 뜻하지는 않는다. [제작 보고](map-design/ACT1_CUTSCENE_PRODUCTION_REPORT.ko.md)의 원거리 대화·손/상여 접촉·최종 좌면·음향/모바일 한계를 아래 §10에 계승했다. 본 정리에서는 대사·게임 기능·지도·모션을 변경하지 않는다.

[01 주막·출정](WORLD_3D_ACT1_TAVERN_DEPARTURE_V4_PLAN.ko.md)은 같은 지도·배우의 휴식에서 첫 전투로 넘기는 계약을 별도로 소유한다. 컷신은 공통 UI 개편의 하위 작업이 아니라 장별 설계·제작의 구성 요소다. [스테이지 SOP](../STAGE_PRODUCTION_SOP.md), [맵 디자인](WORLD_3D_MAP_DESIGN.ko.md), [3D 제작 SOP](WORLD_3D_PRODUCTION_SOP.ko.md)를 함께 적용한다.

## 1. 정의와 철학

Real-time In-engine Cutscene은 게임에 존재하는 3D 지형·배우·소품·조명·VFX를 그대로 사용하여 사건을 실시간으로 연출하는 것이다. 사전 제작 MP4나 동영상 다운로드, 새 컷신 전용 월드/별도 엔진은 기본값이 아니다. 전투 HUD와 사용자 조작을 잠시 회수하고 연출 카메라로 실제 의미 있는 배우의 이동, 자세, 행위, 환경 변화와 소리를 보여 준다. 끝나면 실제 전술 카메라와 입력으로 돌아간다. Warcraft III의 트리거 기반 유닛 연기와 카메라, StarCraft II의 임무/사건 연결, Diablo 계열의 어두운 공간·사건 연출을 문법으로 참고한다. Baldur's Gate 3의 시네마틱 대화처럼 인물 반응을 고려하되 고비용 얼굴 립싱크/모캡의 복제는 하지 않는다.

대사창에 카메라/작은 몸짓을 덧붙이는 이전 방식에서, 사건·행동 자체가 중심이고 대사·카메라·음향이 함께 서사를 만드는 방식으로 전환한다. 실제 상황을 보여 주고 플레이어가 이해하도록 한다. 모든 대화를 컷신으로 만들지는 않는다. 짧은 교전 경고/전술 반응은 HUD를 유지하는 전장 대사로, 중요한 발견/환경 변화/감정/관계/인과는 컷신으로, 상세 설명·기록은 필요한 만큼 기존 읽기 UI로 구분한다. 다크 판타지의 진지함·불길함·경외·담담한 상실을 살리고 중2병·신파·과장된 마법 효과를 지양한다.

## 2. 빈도, 유형, 리듬

| 유형 | 기준 연출 길이 (읽기 대기 제외) | 역할 |
|---|---|---|
| A Event Cut | 약 3~8초 | 출현, 위험, 환경/기믹 변화, 대상 발견. 대사 없이도 가능. |
| B Story Cutscene | 약 10~30초 | 조우, 인물의 행동, 구조, 역할분담. 보통 2~4개 의미 있는 구도. |
| C Signature Cutscene | 약 30~90초, 필요시 더 길게 | 중요한 인물/보스·합류·서사의 전환과 막의 결말. 전용 연기/소리/구도 집중. |

장당 최소 1~2회를 목표(내용상 적합한 예외 허용). 일반 1~2, 기믹·인물 합류 2~3, 주요 서사 2~4, 막 마지막 3~5회를 검토한다. 현재 1막 카드는 26개(A4/B18/C4)이며 무조건 수량 채우기, 의미 없는 증원마다 컷신, 장 시작·끝 강제 반복은 금지. 대사 없는 짧은 연출은 자동 종료할 수 있고, 중요한 대사는 읽기 입력을 보존한다. 아래 §4의 읽기와 행동을 합친 관람 목표에 별도 visual 대기를 더하지 않는다. 대사 없이 보이는 컷신도 적극 활용한다. 시간은 목표 범위이지 타이머로 대사를 잘라내는 규칙이 아니다.

## 3. 장별 설계에 편입 (MAP-1/2/3/4)

장 설계 카드에서 전투·공간·배우·이벤트와 동시에 연출을 선정한다. 나중에 컷신을 장식처럼 덧붙이지 않는다. 장의 공간/동선, 플레이어 자유 경로, 현재 참가 인물/실제 위치, 사건 순서, 가시성, 필수 정보의 인과와 컷신 배치가 맞물려야 한다. 기존 사건을 바꾸지 않고도 보여 줄 수 있는 방법을 우선한다. 연출 전후 플레이어가 무엇을 하고 무엇을 느끼거나 이해하는지 정한다.

MAP-1: 막 전체의 전투/휴식/서사 리듬과 중요 장면을 선정한다. MAP-2: 장별 이벤트표의 행에 실제 cutscene ID를 연결하고 shot/beat 카드를 작성한다. MAP-3: 장별 승인 컷신을 실제 HMAP/CTE 캠페인 지지면·앵커와 게임 사건에 연결, 공통 Director 및 모델·모션·자산 사용. MAP-4: 실제 장면 영상과 조작 복귀, 전후 상태 및 건너뛰기, 실전 흐름으로 확인. 기획 ChatGPT 세션은 설계/검토만, 구현은 승인 뒤 맵 담당 Codex가 공통 엔진/미술 담당과 협업한다.

각 컷신 카드의 필요한 최소 항목:
- ID, 장/유형/중요도, 목표(사건·전달할 정보·감정·튜토리얼/전술적 의미), 기존 대사 rowId/scene ID·소스, 필수/선택, 최초/반복 조건, 목표 길이.
- 기존 트리거, 전제(살아 있는 배우, 기존 목표/증원/의식 상태, 필요시 안전 행동 경계), 실행 순서 및 다른 대사/증원/결과 큐와의 우선순위.
- 배우 실제 ID, 현재 위치/대체 허용 범위, 현재 캠페인의 노드/앵커/지지면·실제 XYZ 경로, 원래 좌표를 보호할 연출 동작 vs 실제 전술 상태를 바꾸는 사건. 합류/사망/구조 순서/우회 등 합법적인 변형.
- Shot/beat별 카메라 대상과 구도, 이동·회전·리깅 모션/지속/병행, 대사 ref와 읽기 gate, VFX/환경/SFX/BGM 및 침묵, 가로/세로 프레이밍. 대사가 요구하는 사건이 화면에서 실제 일어나는지 확인.
- 종료 후 실제 목표·전투 상태·위치·HUD·카메라/입력 및 기록, 스킵/재개 시 동등한 사건 결과, 실패/배우 누락/다른 경로의 처리. 공통 기능/기존 자산/신규 모션·미술 의존성과 담당, 검수 사례.

같은 장 내 컷신들이 실제 공간과 사건 조건에서 연결되도록 설계. 장마다 독자적인 신규 엔진 기능/스키마/비디오를 만들지 않는다. 주인공과 NPC가 멀리 떨어져 있을 때는 카메라를 분리하거나 가로/세로용 구도를 저작하고 대화 장면을 위해 힘들게 선점한 고지를 빼앗지 않는다. 새 도입 규칙은 해당 장 실제 해금 기예와 현재 캐릭터에 맞춰 체득시키고 UI 조작 힌트는 [UI 계획](WORLD_3D_UIUX_PLAN.ko.md)의 공통 기능을 재사용한다.

## 4. 카메라·배우·읽기 게이트

### 4.1 카메라 모드 — 하나의 기존 카메라, 네 가지 프레이밍
현행 topview/src/world3d-view.mjs: PerspectiveCamera, 기본 FOV 38°, defaultPitch=44°, viewYaw=0. 사용자가 말하는 2:1은 현재 혼로의 사선 시각 문법이다. 평행 투영 수학에서 2:1 diamond의 각도를 그대로 적용하거나 기존 Full 3D의 pitch/FOV/지형 투영·원근감을 다시 설계하지 않는다.

| 모드 | 구도/행동 | 적용 |
|---|---|---|
| D0 전술 조망 | 기존 기본 yaw/pitch/FOV, 실제 사건을 포함하는 local wide 또는 기존 줌. 지도 전체가 아니라 행동·지형·경로가 읽히는 화면. 필요하면 같은 각도로 중심 이동/줌아웃. | **모든 컷신의 기본**. 호송·적 출현·방어선·지형 기믹·이동 장면. |
| D1 사선 부분 확대 | D0와 같은 yaw/pitch/FOV, 중심/arm/zoom만 바꿔 인물 전신과 소품 및 상대를 함께 프레임. 처음 테스트는 일반 전술 줌의 1.15~1.5배. 상황에 따라 1.0배 또는 오히려 축소. | 증언, 장부, 소단의 반응 등 중요한 순간. 얼굴/손/반신만 화면을 채우지 않는다. |
| D2 예외 사선 | 기존 각도로 사건이 가려지거나 높이 관계가 전달되지 않을 때만: pitch 기본 44° 기준 약 36~55°, yaw ±15° 이내 우선, 실제 raycast로 필요한 최소 변경. 수치 범위 안에서도 전술 사선의 인상 유지. | 05 폭포, 06 다리 아래, 08 하강, 09/10 실·외문 등 가림 해결이 실제 필요한 샷에 한해 허용. D2 사용 이유 및 복귀 구도 기록. |
| D3 원거리 대화 (10장 도입 적용) | 먼저 D0 줌아웃 establishing으로 실제 상대 위치·거리·고저/방향을 보여 준 뒤, 필요한 정면/3⁄4 정면 중경(허리·허벅지 위), shot/reverse shot 또는 반응 숏. 같은 180도 축·상대 화면 방향·eye-line, 실제 ray/가림과 자막 여백을 지킨다. | 중요하고 공간적으로 분리된 인물 대화에만 선택적 적용. 대사 줄마다 기계적 전환 금지. 가까운 대화는 D0/D1 two-shot, 전투 bark는 현재 교전 구도. [GT/CAM-DIR](WORLD_3D_GROUP_TURN_CAM_DIR_PLAN.ko.md). |

10장 도입의 설오와 소단은 실제 거리에서 D3를 사용한다. 두 중경 카메라가 모두 안전한 축 쪽을 먼저 결정하고, 근접 배치나 지형 가림은 기존 사선 프레이밍으로 처리한다.

D0/D1로 해결되면 D2를 쓰지 않는다. 기존 카메라의 near-plane/ground support/occlusion 제약이 최우선. 44°는 현행 확인값이지 향후 모든 장에서 강제되는 절대각은 아니다. 후속 기본 뷰 변경이 승인되면 그 기본 시점 기준. 기존 카드의 M/S 8~22° 저각, 거리 3.5m, 무릎 위·반신 프레이밍, O 손·얼굴 근접, T 낮은 추적 각도는 **폐기**. E/M/S/R/O/T는 피사체/샷의 역할만 가리키며 기본은 D0/D1/D2로 렌더한다. 2026-12-07 사용자 결정의 D3만 기존 낮은 각도/정면·중경 금지의 제한적 예외이며 과거 카드의 일괄 부활은 아니다. 보스/폭포처럼 큰 대상이 화면을 채울 수 있으나 인물 얼굴 확대와 다르다.

- 각 장면 1개의 master shot 중심. 사람/대상 사이 실제 관계를 먼저 이해시킨다. 일반 1~3구도, 중요 장면 2~4구도는 권장 시작값이지 컷 수 quota가 아니다. 일반 공간 분리는 동일한 사선 방향으로 center를 옮기거나 의미 있는 컷. actor마다 기계적으로 정면을 보이기 위한 회전 금지. D3는 establishing 이후 실제 두 인물의 시선 방향과 180도 축을 지킨 고정 중경 숏 사이에서 필요한 의미 단위로 컷하고, 끝에 전술/조망으로 복귀한다.
- 장면이 시작되면 0.25~0.5초 전술 카메라에서 focus 이동, 짧은 거리 pan은 약 0.5~1.0초 ease. 일반 장거리·가림 구간은 동일 방향의 의미 있는 cut, 의미 없는 맵 위 드론 비행 금지. D3의 shot/reverse shot은 앞 항의 대화축 규칙을 적용한다. 대상이 움직일 때만 부드럽게 따라가고 도착 후 카메라 정지. 대사 진행 때 화면 자동 중심이 튀지 않게 story framing 소유권 통합.
- 가로/세로 모두 실제 화면비로 저작. 중요 actor 전신 bbox 및 대상/발점/다음 경로가 잘리지 않아야 한다. D1에서도 전신이 화면의 과도한 비율을 차지하지 않도록(초기 상한 후보 약 30% 높이, 1인이라도 35% 이상은 별도 정당화), 상대와 지형을 프레임에 둔다. 자막 UI safe area 확보. 세로에서는 배우/지형의 앞뒤 관계와 같은 사선 center 이동을 활용하고 잘라내기·저각 강제 금지. D3는 의도한 중경 crop만 예외로 허용하되 머리·주요 자세·자막 안전 영역을 지키고 초근접 얼굴/손 샷 금지.
- 기존 유저 시점/zoom/pitch/yaw/manual snapshot을 저장 후 연출 종료에 정확히 복원. 낮은 pitch, 불필요 yaw, FOV 펌핑, 화면 흔들림을 감정의 대체 수단으로 사용하지 않는다. reduced-motion은 불필요 pan/zoom/충격 줄임. HUD/자막은 현재 UI-1 인계 HonroTopview.presentation.setCinematic(app,{speaker,line,previous,next,skip}) 및 null 복귀, reducedMotion() 사용 가능 여부를 최신 실제 연결에서 확인. UI-1 보고서의 자막 fixture는 26개 컷신이 이미 구현됐다는 증거가 아니다.

### 4.2 자연스러운 배우 연기 — 움직임은 목적과 도착점을 가진다
제자리의 작은 움직임과 시선/끄덕임에 과도하게 의존하면 26개가 모두 제자리 대화가 된다. 반대로 모든 인물이 말할 때마다 움직여도 부자연스럽다. 행동 단위는 **발견→시선/회전→실제 걸음→정지→대사/상대 반응→다음 행동**. 주요 장면의 서사적 행동(책을 조사, 사람을 부축, 진을 유지, 줄을 놓고 떠남)을 먼저 정하고 카메라는 그 행동을 따라간다.

- P-only local blocking은 실제 같은 지지면에서 0.5~1.5m(필요시 2~3m 이내) 정도의 목적 있는 이동을 후보로 허용. 현재 배우 위치·충돌·가시성 검사 후에만. 기존 Start/Walk/Stop/Idle의 실제 거리와 stride를 맞추고 turn→step→stop→행동. 현재 rig가 Walk를 조깅처럼 보이게 하면 느린 root speed와 clip의 보폭/재생률을 함께 조율. 서서 Walk만 제자리 반복하는 것 금지. 손 접촉/도구/지팡이/상여채는 실제 socket 접촉 유지. P-only pose/path override가 실제 전술 좌표·이동도·AI/판정에 영향을 주지 않아야 함. 기존 chapter-motion.storyWalk는 실제 u.x/y를 변경하므로 P-only에 그대로 사용 금지. P 이동 후 되돌아오는 모습이 부자연스러우면 움직임 범위 축소/보행 복귀를 자연스럽게 구성; 카메라 컷으로 임의 순간이동을 은폐하지 않는다.
- 배우가 서로 먼 경우 카메라 이동만으로는 자연스러운 대화가 되지 않는다. 실전의 짧은 호출(엄호/경고)과 가까운 거리의 사적 대화를 구분. 서로 들을 수 없는 공간의 20행 대화를 샷·리깅만으로 해결했다고 판정하지 않는다. 02-2, 03-1, 04-1 등 실제 위치 문제는 해당 장별 카드 참조. 합법적인 실제 근접 경계가 없는 경우 **별도 검토해야 하는 연출/사건 경계 변경 후보**로 기록, 현재 게임의 실제 좌표를 변경하거나 멀리 있는 배우를 순간 이동시키는 것을 허가하지 않는다.
- P 표현은 실제 배우 1개를 사용, NPC clone/fake 캐스트·죽은 배우 부활 금지. C canonical 이동/스폰/의식은 기존 owner와 실제 경로·정산 유지. 08/09/10 기존 이동을 별도 P 복제하지 않는다.
- 기본 D0에서 잘 읽히는 큰 몸짓·회전·도구/상체·전신 자세의 실루엣을 먼저 완성. 미세 손가락/얼굴 리깅이 보이지 않을 경우 확대하지 말고 팔과 손목의 큰 동작, 자세 변화, 소품·실의 상태, 대사/음향으로 표현. 소단의 마지막 손 놓기와 앉기, 설오 활 내리기, 주민 회복은 이 규모의 연기에서 의미가 전달되어야 한다. 얼굴 립싱크/손가락 전용 클로즈업/카메라 전용 모델 신규 제작 금지.
- NPC 말하기는 상체/호흡/시선·대상에 대한 한 번의 의미 있는 동작, 듣는 인물은 상대를 향하거나 긴장/기다림. 대사마다 모두 같은 nod/point/idle reset 금지. no-wind/낙수 등 기존 공간음, 실제 소리의 방향, 나무/천/실의 상태 변화가 주요 연출. 과장된 particle·전투 attack clip 대역 금지.

### 4.3 시간·대사 — reading gate와 동작을 통합
Direction 개정 당시 narrative-current.json의 scene/stage story/outro/interaction 행 수·길이를 대조했다. 현재 원문이 바뀌면 다시 대조한다. 모의 읽기 시간은 공백 제외 글자수/8자·s⁻¹ + 행당 0.45초, 최소 1.2초/행. 이는 제작 비교용 가정이며 한국어 읽기 실측이나 강제 자동 진행 타이머가 아니다. 읽기/행동과 별개로 고정 visual 대기를 더하지 않는다. 실제 active/frozen 대사/rowId 및 Full3D river-chapters/withdrawal.outro 변환과 승인된 서사 계약을 대조한다. 구현 차이는 승인된 원문의 폐기 근거가 아니다.
- 각 beat: enter→필수 동작 시작/완료 지점→대사 표시(동작/환경 병행)→다음 입력→필수 동작 완료 확인→다음 beat. 읽는 동안 hold/호흡/환경, actor가 같은 gesture를 무한 재생하지 않음. 빠르게 읽어도 주요 실제 물길/실/문 변화가 보이기 전에 다음 컷 금지; 느리게 읽어도 10~20초짜리 빈 추가 대기 금지. 짧은 A 사건은 약 3~8초, 자막 읽기가 길면 해당 gate에만 대기. 기존 previous/next/skip/일지 보존.
- 02-2의 원본 20행/580자 약 81.5초, 01-2 10행/324자 약 45초, 10-3b 16행/502자 약 70초(활성 문구의 차이 있음). 원안의 45~65초 visual 길이를 추가로 전부 기다리게 하면 2장 종료가 2분 이상 늘어질 수 있다. 연기·대사 시간 중첩, 장면 중 불필요한 빈 시간 제거. 필수 서사 정보를 줄이기 위해 원문 임의 삭제하지 않는다. 반복되는 대사·낭독형 서술은 동일 rowId를 한 번만 소비하고, 기존 자동 서술을 영상 행동으로 대체하려면 해당 필수 정보·기록이 유지되는 별도 검토를 거침. 전투 안내는 기존 HUD delivery 유지.
- 장별 카드의 시간은 모의 읽기와 행동을 함께 놓은 **검토용 총 관람 목표**(대사 없는 움직임은 실제 owner의 길이 우선). 유저 수동 읽기 시간은 개인차. 대사 1~2행마다 camera cut하지 않고 의미 단위별로 묶는다. 시작·중간·끝이 실제 행/상태 경계로 게이트되어야 한다.

## 5. 표현·음향·효과

- 시작: 안전한 행동 경계(발사·비행·충돌·전투 정산/큐 소유자 확인)에서 입력 인계, HUD·전술 표식 회수, 짧은 카메라 전환. 전투 AI/턴/공격·피격·이동도 소모는 정지하지만 3D 렌더/배우의 연기·환경·소리·필요 VFX는 계속 진행한다. 일반 대화와 구분되는 실제 움직이는 장면이어야 한다. 장면 종료에서 HUD/입력/원래 사용자 시점·줌·중심 및 해당 장의 다음 정상 phase 복원. 장 이동·승리에는 실제 다음 화면으로 이행한다.
- 같은 장면을 가로/세로로 독립 프레이밍한다. 실제 subjects의 화면 위치, 가시성, FOV/구도를 보정하거나 중요 장면의 별도 카메라 카드 저작. 고정 가로 프레임 crop·세로의 지나치게 큰 레터박스 금지. 자막/넘기기 UI는 safe area를 지키고 피사체를 가리지 않는다. reduced-motion은 불필요한 이동/회전·충격을 줄인다.
- 대사 없는 beat도 사용한다. 인물/대상/기믹을 보여 주는 구도와 움직임으로 필수 인과를 전달. 음성 더빙이 없으므로 중요 대사는 수동 다음, 대사 중 호흡/자세/시선/환경 유지. 기존 이전/다음/넘기기와 대사 기록·저장 의미를 보존. 짧은 자동 비주얼, 필요한 대사, 침묵과 다음 행동을 조합. 별도의 큰 초상 대사창을 강제하지 않고 실시간 인물이 중심인 자막. 화자가 보이지 않는 장면의 식별 보조는 허용.
- 효과/음악: 기존 자산과 장별 BGM, 공간 환경음. 종·방울·물·나무·바람·실의 장력을 중요한 beat에서 활용하고 매 장면 신파 음악/강한 camera shake 금지. VFX/조명은 실제 현행 사건의 표현과 일치한다. 대사를 설명하기 위해 가짜 실탄 명중/공격/피해를 연출하지 않는다.

- 모션은 시작→동작→유지→자연 복귀. 발 접지, 도구 소켓, root motion 중복 제거. GPU 예산은 기존 스킨/인스턴싱 활용; 필요한 배우만 샷 내 높은 animation update 빈도로, 비가시 배우는 기존 최적화 유지. 전투 중 idle과 이야기 연기의 clock을 분리하되 시뮬레이션 dt=0.
- 말의 내용이 가리키는 대상에 카메라, 화자 매 행 컷 금지. 기존 rowId/scene resolver와 실제 metadata/revealName/speaker allowed 사용. 장별 카드의 S<n>은 stages[n].story 배열, O<n>은 outro 배열의 **0-based inclusive index**(예: S2[0..2]); E(key)는 narrative-current.scenes[key], I(key)는 interaction.*, A<n>은 arrivals. 실제 rowId의 고정 참조와 함께 사용한다. 줄 인덱스는 검토 편의; 제작은 active/frozen rowId와 실제 큐 소유권으로 결합한다. 새 대사 원문/대사 데이터는 이번 문서에서 바꾸지 않는다. 기존 대사 및 행의 목적, 말하지 않는 비주얼 beat를 활용. 문서/서술/안내 행은 기존 읽기 UX/저널 유지. 같은 대사 다른 경계에서 두 번 재생하지 않음. 시퀀스 편집은 활성 큐가 해당 행을 실제 소유하는 경우만.
- 음향: 기존 장 BGM 유지, 대사 duck의 초기 3~5dB 제안은 현재 Audio 정본의 실제 배율/attack/release 계약과 구별, 주요 사건은 공간 소리 우선(계류/폭포/발자국·나무/실/방울). 대사 자동 타이머 없음. 실제 audio registry 조사 후 기존 음원 키 연결. story-staging에서 sodanBell 키 확인; 묵종 음원은 1막에서 물체/정체를 드러내는 반복 재생 금지. 01 나무꾼의 밤 종소리는 증언이며 현재 시점에서 실제 종이 울린다고 새 사건을 만들지 않음. 작은 방울은 05/09/10 소단 연결. 플레이어 실제 발사/명중 SFX 중복 금지.
- 실·진의 색/장력: 얇고 탁한 적갈색 실, 당겨짐은 기하의 장력 변화/낮은 섬광/진동, 혼의 이동은 기존 영체/VFX 언어의 낮은 휘도·짧은 시각 입자. 사격 피해/HP/충돌이 없는 P-VFX. 실제 world flags에 매핑하여 05 물막은 실제 충돌과 같은 상태, 07 해방, 09 진, 10 중심 줄의 표현을 구분. VFX-5의 투사체/랭크/피격 시스템을 개별 컷신에서 수정하지 않음. VFX-4 카메라 충격과 경쟁하지 않는다. 전장 wind=0(09)에 나뭇잎·실의 바람 흔들림을 추가하지 않음.

## 6. 모션·미술 제작 계약

**2026-12-08 MOTION-R 승인 (구현 전):** [공통 모션 런타임 재설계](WORLD_3D_MOTION_RUNTIME_REDESIGN_PLAN.ko.md)와 [인물 SOP §16.3](WORLD_3D_CHARACTER_SOP.ko.md#163-자세-합성과-회귀-gate)를 적용한다. 저작 컷씬/휴식/01 V4는 기존 사건·저작 시계·의도·동선·카메라·음향을 소유하되 기본 pose/clip 전환/IK·시선·무기 접촉 합성은 공통 모션 런타임을 사용한다. 독립 pose transition/중복 후처리 금지, cue 대상/weight의 연속적인 전환과 handoff에서 동일 표시 시각 유지. 원치 않는 몸/목/손의 순간 튐은 기본 오류(반려)다. 01 전용 출정 외 미승인 장의 보행 연출 추가 금지. 기존 26카드 및 대사·서사·저장 의미는 보존한다.

초기 조사에서 확인한 clip 계열(현재 재고는 실제 manifest/GLB와 대조): seolo Idle/Walk/Start/Stop(00~11)/Draw/Hold/Release/Recover/Hurt/Death, damheo Idle/Walk/Start/Stop*/Draw/Recover/Skill/Cast/Plant/Hurt/Death, hwigyeom 동일 계열+Guard, sodan 동일 계열+Ward. hound/crow/ghost/medium/ferry_warden/pier_warden/empty_bier/binding Idle/Walk/Prepare/Attack/Recover/Hurt/Death. woodcutter는 world3d-actors에서 GLB clip manifest를 런타임 추출(정확한 신규 동작 재고 미확인); 정적 refuge_gate/field_stretcher/binding_wood/post는 빈 Idle만 생성. 존재하는 이름과 **실제 사용 가능한 리그 동작**을 구분. Draw/Release/Skill를 연출에서 직접 playback할 때 전투 신호 발생 금지; Release를 사람에게 겨누는 대화의 대역으로 쓰지 않음. 기본 사선에서 전신·도구·지형 관계가 읽혀야 한다. 근접 표정/손 클로즈업을 만들지 않는다.

### 6.1 공통 모션 그룹 (우선순위 및 실제 대상)
| ID/우선 | 요구 및 시작→hold→종료 | 대상/재사용·신규 판단 | 장면 |
|---|---|---|---|
| M01 P0 | 서서 시선 돌리기/짧은 nod, 몸통 10~25°, 머리 15~35° 범위, 좌/우 0.4~0.8s→자연 hold→복귀 | 실제 rig bone 존재 확인 후 additive pose 또는 소수 클립. Idle/Walk/Start/Stop 재사용. root 고정, 눈/입 모캡 불필요. | 전체 |
| M02 P0 | 설오 활 낮추기·경계 올리기(0.8~1.2s), 느슨한 활 hold, 반걸음·회복 | Draw/Hold/Recover 참조하되 시위를 실제 당기지 않는 전용 BowLower/BowGuard 신규 필요. 손/활 소켓 유지, 화살 생성 금지. | 01,02,03,07,10 |
| M03 P0 | 담허 지팡이 짚기→한 손 가리키기/진 안정 hold→회복 | Plant/Cast/Idle 재사용 가능 여부 실물 검수. 지팡이 접지와 유지 Pose/Point 필요시 신규. | 02,03,05,07,09,10 |
| M04 P1 | 휘겸 검 낮게 경계→한 팔 길 지시→Guard, 칼집/칼 손잡이 연속 | Guard/Recover/Idle 재사용, PointSafe/Sheathe는 신규 또는 몸통 pose. 검 휘두름/공격 금지. | 03,04,06,10 |
| M05 P0 | 일반 인물 몸 내밀기/고개 숙이기/가리키기/놀라 뒤로 0.25m/긴 호흡 | woodcutter·medium 실 GLB 확인. 상체 회전/팔 가리키기/HeadBow 2~3 공용 원형; medium 공격 동작으로 대체 금지. NPC마다 실제 rig retarget 검증. | 01,02,04,07 |
| M06 P0 | 비살상 구조: rescuer 손 내밀기→손/팔 받치기→release, 주민 한 팔 긴장→이완/손 펼치기→서서 숨 고르기 | 설오/담허/휘겸 3명 각 rig, woodcutter/medium 공용 동작. actor가 멀면 손 접촉 없는 same-actor variant; 담허 필수 실제 근접 조건 추가 금지. | 07 |
| M07 P0 | 정상 상여 운구: 손잡이 2~4 grip, 서행/멈춤/내려 놓음 표현, 실제 carrier pose·stride 연계 | 현재 02 objective의 funeral_bier 연결 및 ART-A1 funeral-bier(grip_* Y=.31 원천 기준), 실제 살아 있는 porter만. 없는 porter 4명 강제 합성 금지. resting pose, 짧은 모션; 전술 발점/footprint 불변. | 02 |
| M08 P1 | 설오 장부 살피기(펼친 책/시선, 1.3s→hold→접기), 휘겸 부상 상태 확인(손 또는 고개) | 소켓/리그 확인, 도구 장착과 교차. 책 prop 표현만; 현재 ledger marker/기록 수집 유지. | 03,06 |
| M09 P0 | 소단 줄 잡고 버팀→손목 당김→힘을 조금 덜기→계속 잡음. center knot 접촉/방울 socket, breath loop. 09/10 서로 다른 phase 블렌딩 | Ward/Idle 참고, hand grip/strain/partial release 신규(전투 Ward를 그대로 대사 연기로 사용하지 않음). 09 첫 드러남/퇴장은 같은 모델 Walk+upper-body hold. | 09,10 |
| M10 P0 | 소단 중심 실 놓기 1.2~2s(6회 완료), 손가락 힘 빼기/일어서기→실제 보행 연결; 외문에서 무릎/돌에 앉기→방울 무릎에 내리기→천천히 손가락 펼침/지친 호흡 | signature 전용 2~3 연속 클립/hold, 별도 모델 금지. 실제 좌면 없으면 안정 쪼그려 앉기/서서 손 펴기 변형, 돌에 관통하지 않음. hand rig 한계 확인. | 10-3a/b |
| M11 P1 | 묶인 상여 몸체의 작은 긴장, 실제 이동 Walk, 제압 후 정지/Death | empty_bier 기존 애니 우선, 움직이는 실제 충돌/footprint 보존. | 08 |
| M12 P1 | 문빗장 닫기(문짝 pivot 0.72s 기존 의미, 목재 latch), 휘겸은 실제 외문 가까이 있을 때만 손 연기 | 기존 withdrawal.frame 1.1s 종료 계약, 문 3D asset 연결 필요, 손잡이 소켓. 조작 불가능한 곳에 새 문 충돌을 추가하지 않음. | 10-3b |

P0=의미/연출 핵심, P1=실제 구도 검증 후 비용 대비 필요한 것. M02/05/06/09/10은 기존 clip에 없는 연기여서 미술 세션 작업 후보. 먼저 현재 GLB·Blender rig·socket 검수 후 원형을 줄인다. 모션 이름은 제안이지 현 manifest 이름으로 등록됐다는 뜻 아님. 1막 NPC 전원을 신규 모델링하지 않고 실제 ID→공유 리그로 제작하되, medium NPC의 괴물 외형/전투 자세가 연실·춘례·월이의 사람 연기를 훼손하면 **공용 평범한 주민 스킨/의상 1~2종**을 P0 보완(미술 담당 판단), 별도 컷신 전용 스탠드인 복제 금지.

### 6.2 미술·환경·음향 자산
| ID | 기존 및 부족분 | 계약/검수 |
|---|---|---|
| A-CS01 | ART-A1 funeral-bier/bier_frame/funeral_flags, 기존 empty_bier, 실제 운구 배우 | 02 정상 상여를 기존 어두운 08 빈 상여와 같은 구조적 특징으로 읽히게. 현재 world3d-actors는 02 objective를 funeral_bier/funeral-bier.glb에 연결한다. 이전 empty_bier 대역 교체 요구는 구현됐고 손잡이 접촉·실제 운구인의 연기는 별도 수락 대상이다. 크기/HP/실제 충돌 유지, grip 위치 및 porter 접근 확인. 08은 본체 스킨/리그 보존. |
| A-CS02 | cart/woodcutter 기존, ledger=표시 binding, ART-A1 hut/shed | 책 접힌 표지+열린 한 장/한지 prop, 필요 시 수레 짐말의 과거 증언용 실제 기존 모델 여부 확인. 새 시체/회상 월드 기본 금지. 03 책의 기록 글자는 기존 document UI. |
| A-CS03 | ART-A1 refuge_gate, field_stretcher, rope/wood/flags | 04 문과 06 실제 들것의 기존 actor. 필요시 들것 위 비전투 담요/붕대 환자 실루엣은 실제 기존 운반대에 붙은 1개 render child, 새 HP/대사/호송 조건 없음; 없으면 실제 들것/흰 천으로 전달. 문 주변 피란민 군중은 필수 아님, 존재하는 NPC 먼저. |
| A-CS04 | 현재 story-act1-art.js 2D thread/receivers/rescue 효과, ART-A1 binding_wood/post, ritual_rope, guardtree | 실시간 3D spline/장력/손목·나무·진·주박 socket 연결, low-poly strip/tube + 공유 재질, 최소 LOD. VFX는 실제 marker/flag의 상태 및 변형 상태를 사용. 같은 실·색·진 문법을 03→10에 재사용. 05 물막은 기존 world geometry를 사용하고 새 렌더·충돌 복제 금지. |
| A-CS05 | 09/10 공유 신수, 실제 09 exit와 10 G 및 X | 소단 손/방울/중심 실 anchor 확인, red mud를 외문 바닥/실제 적 발목의 절제된 재질로(없는 표식이면 외문을 가리키는 대사/실제 지형 우선). 10 외문 기존 drawGate 2D 표현을 실제 pivot model/빗장 3D 연결. 앉을 기존 바위 찾고 앵커 후보만; 없으면 M10 대체 포즈. 현재 HMAP/CTE 배치·충돌 변경은 별도 사용자 합의. |
| A-CS06 | 기존 BGM/SFX, sodanBell, 물/바람/발/나무 소리 | registry/라이선스/공간음 재고 조사, 없는 경우 필요한 짧은 foley: 나무 삐걱임, 종이, 천/실 장력, 발·빗장, 물길 low/high crossfade, 숨/정적. 더빙/새 BGM 필수 아님. 효과는 canonical event의 동일 사운드와 중복하지 않고 음량/모바일 스피커 검수. |

담당: 맵 세션=카메라, 사건 hook, 앵커·배치 참조, 컷신 데이터·실제 플레이 검수. 미술 서브=M01~12 및 A-CS 신규 자산/모션, 원본·manifest/소켓·치수·검수 인계. 메인=공통 owner/물리/저장/merge, UI=자막/skip/HUD/접근성, VFX=공용 시각 문법/공유 particle. ARTA/VFX/UI/Act2 별도 진행 변경을 덮어쓰지 않는다. 필요없는 공용 자산 신규 제작을 최소화.

## 7. 공통 Director와 상태·저장 계약

사건 소유권: shared/runtime/story.js는 queue/ready(actorTurnSerial, waitActor)/allowed/remember/save/finish/outcome으로 대사 경계와 기존 기록을 소유. story-staging.js registry는 move/look/fx/field-evidence + dialogue, cue·reader·snapshot·restore, reveal. story-direction.js는 블로킹, story-framing.js는 camera.targets/subject framing 및 safe exit 등. topview/src/chapter-motion.mjs는 storyWalk와 convoy/bier/sodan route·sweep을 실제 구현하므로 일반 storyWalk가 u.x/y 및 stride를 직접 변경한다는 점에 유의. world3d-view.mjs의 PerspectiveCamera/subject framing 및 install.mjs의 scene.uiBlocked/입력 해제를 재사용. 현재 ActorMotion은 전투/launch/locomotion 위주, world3d-actors.mjs의 manifest+GLB 실제 clip 샘플링; 현재 cutscene-poses/actor 연결이 처리하는 honroScenePose를 사용하며 임의 이름이 새 3D 리깅 애니로 자동 해석된다고 가정하지 않는다.

### 7.1 단일 소유권과 데이터
기존 story queue/lock/snapshot과 공통 렌더러를 사용하는 **한 개의 Cutscene Director**를 유지한다. 현재 구현은 `topview/src/cutscene-director.mjs`와 `cutscene-poses.mjs`, 카드 원천은 `act1-cutscenes.mjs`다. UI 팀은 공용 자막, 버튼/접근성, HUD API를 담당하고 맵 세션이 scene 카드·스케줄·카메라·actor motion을 소유. 새 동영상 플레이어, 범용 timeline editor, 새 이벤트 엔진/DB/물리·다른 스테이지 패치 금지. 필요한 데이터 계약(별도 새 schema/엔진 도입 지시가 아님):
- 카드 ID = 01-1 ... 10-3b; 과거 act1.cs.*는 설계 이름공간이며 실제 저장 ID를 바꾸지 않는다. sourceEvent/rowId, 현재 CTE 캠페인 판본, ownerPhase, prerequisite, firstKey, cast(실제 id 또는 active actor/role resolver), shots(anchor/actor/support+relative camera), beats(parallel presentation channels), post(원래 큐 continuation).
- beat = seconds/lineGate/ownerGate, subjects, camera cut/move/track, face, clip/phase/blend/hold, optional P-path, environment/sound (presentation), dialogue existing row ref, canonical owner signal. 데이터만으로 충분; scene마다 복제된 JS 상태머신 금지.
- enqueue는 실제 이벤트 소유자가 결과를 커밋한 곳 또는 기존 서사 큐의 scene boundary에 건다. 필수 event ownerGate(08 movement, 09 reveal/exit, 10 offering→accepted, 10 safe)만 기존 state transition을 호출/관찰. P-only는 engine action API를 호출하지 않는다. trigger retry와 busy 상황에서 중복 enqueue 금지. 기존 story event/delivery 중 같은 row들을 이 시퀀스가 소비했다면 기존 모달에서 재소비 금지. 03-2처럼 서로 다른 source event는 기존 발생 순서에 맞추어 분리 beat만 사용하고 순서를 강제하지 않는다.

### 7.2 실제 실행 순서
1. 입장/실제 actorBoundary 또는 이벤트의 canonical safe point. projectiles/volley/melee follow/summon/ally/review/settleBusy/charging/기존 modal 확인. 전투 정산 진행 중이면 예약 후 원래 시점에 실행, 승리/패배/outcome 전에 대기 컷신 처리 계약을 명확히. 기존 outcome이 pending lines를 앞에 붙이는 흐름을 보존. 패배 시 성공 컷신 폐기.
2. 소유권 1개: 사용자 현재 카메라(중심·줌·yaw·pitch·manual 및 공격 카메라 복귀), 선택·조준 표시, 입력 상태 snapshot. pointer capture/release, charge 취소(발사 비용 없음), lock, HUD/표식 hide. sim clock 정지, cutscene clock만 진행. 실제 owner가 의도한 움직임(08/09/10 closing)은 기존 시뮬레이션/충돌 경계를 지킨 별도 canonical motion.
3. 카메라·배우·자막/VFX/음향 병행. 사람 읽는 동안 idle/hold/환경 지속, canonical 연기 중 잠금 해제 안 함. user previous는 대사/해당 P pose만, 실제 효과 역행 금지. 기존 completedStory 및 journal 의미 유지.
4. 정상 끝/skip/재개: scene checkpoint 및 consumed rows, canonical event flag, current beat/owner progress, 기존 story cursor 저장. 새로고침은 해당 실제 사건 이전으로 롤백하지 말고 beat 처음 혹은 안정 scene boundary부터 결정적 복원; 이미 commit된 HP/actor/spawn/receivers/turn을 다시 적용하지 않음. skip은 P 시간을 생략, 필수 텍스트/저널 및 revealName/finishStory 한 번; canonical 이동/점유와 reveal gate는 기존 안전 의미를 반드시 완료하거나 정상 플레이로 돌아가 다시 기회를 받는다. 단순 모든 state를 end로 설정하지 않음. 이전 저장/구판 XY의 유효 호환 입력은 기존 snapshot/reader·저장 이행 경로로 유지한다. 정식 지도가 맞지 않는 진행 중 전투는 CTE 발행 정본의 명시적 재시작 절차를 따른다. 신규 장면 준비 실패 시 UI/입력/시점 복원하고 필수 인과를 보존하는 오류 복구 경로를 기록. 성공 검수로 위장 금지.
5. restore: P overrides/scene sound/fx 지우고 실제 배우 좌표/clip으로 맞춤. 카메라 원래 user view로 0.35~0.6초 복귀(장전환/outcome 예외). 15 m보다 먼 장소에서 돌아올 때는 지형을 가로질러 날아가지 않고 바로 잇는다(2026-12-25). 원래 HUD/선택/조준/phase 재활성. 터치 중 입력·탭 숨김/앱 이탈에서 duplicate callback 금지. HUD가 숨은 동안 hit targets 제거. 종료 뒤 이전 누른 pointer로 이동/발사되지 않도록 새 입력 필요.

### 7.3 검증용 state ledger
동일 fixture를 normal/skip/reload로 비교. 허용 차이=scene presentation, 이미 소유자에 의해 발생한 실제 canonical event/기록, presentation clock. 비교 필드: party units ID/side/HP/xyz/support/acted/energy/moveLeft/loadout/cooldown/selected/power; b.round/teamEnds/phase/queue/projectiles/summons/install/RNG/flags; marker collected/quest HP; wave ids+source, reward/xp, story cursors/completedStory/revealName/journal; camera yaw/pitch/center/zoom/manual/HUD/lock. 08/09/10 canonical motion은 최종 위치·중간 점유/실패 규칙 및 저장 스냅샷 포함. scene completion stamp는 해당 전투 판본+안정 scene ID. 구판 진행중 저장에서 이미 이벤트가 지나갔으면 retrospective scene 강제 재생하지 않음; 명시적 재도전에서 새 revision. 신규 화면의 실패를 기존 정지 대사 fallback으로 통과시키지 않는다.

## 8. 장면별 제작·검수
- Pass 1 블로킹: 실제 장면/현재 배우/지표에서 D0 중심으로 거친 콘티를 재생한다. 배우 시작 위치/방향→움직임 목적/경로→도착/상호작용→대사→반응→다음 행동의 실제 동영상/연속 프레임. 임시 미술은 명시. 기존 대사·트리거와 표의 수정 계약이 맞는지 확인.
- Pass 2 연출 검수: 실제 캡처를 직접 열어 (a) 무음으로 사건이 읽히는지 (b) 대사와 동작이 동시에 의미를 갖는지 (c) 실제 전장 시점·피사체·발 접지·이동/도구·음향·조작 복귀가 자연스러운지 확인. 첫 후보에서 어색한 부분을 문장으로 지적하고 필요한 수정 수행. 단순 구현→자동테스트 pass→완료 금지. 현행 장면의 실제 영상 또는 순차 프레임 없이 텍스트 보고만으로 연출 합격 처리 금지.
- Pass 3 최종 확인: 수정한 구간 및 전후 2~3초를 실제로 재촬영/재검토, 최종 장면 전체를 한번 연결해 흐름 확인. 중요한 D1/D2는 실제 세로/가로. 일반 장면도 세로/가로 각각 최초 캡처 또는 검증된 대표 구도/subject visibility 근거. 서사/연기 결함이 남으면 고친 구간만 추가 반복. **최소 초안과 재검토된 최종본의 두 실제 영상 증거**, 단순 3회 촬영 횟수나 독립 검수자 인력 quota로 합격하지 않는다. 실제 수정이 필요 없는 경우에도 2차 review의 구체적인 이유를 남긴다. 고위험 canonical 변화/스킵/재개는 §7.3 state ledger.
- 평가 체크: 사건 이해(소리 없이도 핵심 action/target), 배우 동기와 거리(왜 움직이는지, 누가 누구를 향하는지, 서로 들리는지), 동작 연속성(발 미끄러짐/관통/경사 접지/도구 grip/pose snap/죽은 배우), 카메라(기본 사선/필요성 있는 확대/각도, 손·얼굴 초근접·side 금지, D3 중경/180도 예외, zoom jump/occlusion/시선/전후 연결), 대사 타이밍(행동에 맞는 시작, 대사 길이와 hold, 입력 게이트, 중복·빈 시간), 음향/효과(실제 사건/공간과 일치, 과장 금지), 실제 상태·입력/HUD/저장/skip. 각 항목 Pass/Needs correction/Blocked 및 근거 시간 구간. 하나라도 핵심 fail이면 완료 아님. 자동 테스트는 state 안전 증거이고 영상 연출 증거가 아님.
- 장면별 보고 최소: scene ID/실제 발동·cast 및 기준 SHA, 영상/연속 프레임 및 시간 구간, 최초 문제→수정→최종 근거, D2 사용 근거(없음 가능), 남은 P0/미확인, state 비교. 실제 로컬/클라우드 하드웨어 조건 구분. 모바일 실기 미측정이면 미측정. 공통 UI/VFX/메인/미술 작업을 덮지 않는다.

## 9. 2막 이후와 인계

SOP v1.3의 MAP-1에서 막 전체 연출 리듬/필수 정보/캐스트를 선정, MAP-2의 기존 각 이벤트 행에 컷신 ID(또는 bark/reader/없음), 타이밍, 실제 anchor·height/가림/퇴로, 대사 rowId, owner, shot/beat, 공통·신규 motion/asset, 정상·skip·재개 및 예외를 함께 작성. 맵 형상과 배우·실제 발동을 동시에 결정. 별도의 후행 영상 프로젝트로 떼지 않는다. 2막 동굴의 카메라 occlusion/천장·복층, 다리 아래 실제 지지면, 잠운사·불상·묵종은 2막 전용 기획에서 해당 엔진/미술 능력을 확인한 후 설계. 1막에서 묵종·어그러짐의 정체를 미리 노출하지 않는다. 2막은 아직 Full 3D 캠페인 미구현 기획이며 35개 상세 카드의 세계관·시간 차·자유 순서·미해결 혼·귀환 설계를 보존한다.

장면 수락은 실제 바뀐 장면과 전후 조작·상태를 대상으로 한다. 대표 제작 순서는 01-2(나무꾼), 02-2(다인물·이름 공개·거리), 05-2(실제 물길·충돌), 일반 장면과 08 실제 이동, 09/10의 손·실·철수 순이다. 이미 공통 구현이 존재하므로 새 Director를 다시 만드는 지시가 아니다. 03 선택 보스 생존/사망, 04 문 생존, 05 반복 개방, 06 구조/호송, 07 두 구조 순서, 09 두 진 순서, 10 증원 실패/재시도·6회·4인 집결을 포함한다. 3회 중간 대사는 HUD로 유지한다. 무관한 장 완주/기예 검사를 기계적으로 추가하지 않는다.

동일 샷의 frame/p95·실배우 수·GPU 조건으로 비용을 비교하고 보이지 않는 전장 전체 배우를 고주사율 갱신하지 않는다. 옛 MAP-3의 05/08/10 전체 590k/637k/852k tris는 역사 측정치이며 현 CTE 예산이 아니다. 보고에는 장/카드 ID, 기준 SHA, 실제 trigger/rowId/배우/앵커, 정상·skip·reload 비교, 초안 문제→수정→최종 근거, 재사용/미구현 모션·자산, 남은 의존성을 남긴다. UI 승인·미술 승인·진행 수락·배포를 혼동하지 않는다. 공통 코드·미술·VFX·UI와 파일 소유권을 조정하고 승인된 작업 범위의 일반 커밋/배포는 상시 배포 SOP를 따른다.


## 10. 현재 구현과 남은 불일치

- 26카드와 Director/pose 연결은 존재한다. `story.js`의 queue/allowed/remember/save/finish/outcome과 `stage8-bier.js`, `mission.js`, `sodan-withdrawal.js`, `chapter-motion.mjs`가 실제 사건을 소유한다. `world3d-actors.mjs`, `character-motion.mjs`, `world3d-view.mjs`가 현재 3D 모델/모션/시점의 원천이다. `character-runtime.mjs`는 보호 중인 옛 발행판 입력으로 보존되며 현행 3D 모션 제작 API가 아니다.
- 실제 02 objective는 정상 `funeral_bier`, 06 objective는 `field_stretcher`다. 02의 네 손잡이/살아 있는 운구인의 손 접촉, 07 구조자의 접촉은 모델 매핑만으로 수락하지 않는다. 모션 그룹 M01~12 이름은 요구/재사용 계약이며 모두 해당 이름으로 등록된 현행 클립이라는 뜻이 아니다.
- 제작 보고의 실측은 02-2 설오-연실 약86.4m, 03-1 약72.4m, 04-1 약26.3m다. 사적 대화를 성립시킬 안전한 만남/전달 경계는 승인·구현이 완료되지 않았다. 현재 좌표를 몰래 바꾸지 않고 각 카드의 P0로 남긴다. 09-2 자유 위치도 동일하게 대조한다.
- 10-3b의 실제 낮은 자세와 발 접지는 '돌에 앉기/무릎 위 방울' 원문에 대한 완전한 수락이 아니다. 실제 좌면/방울/손과 대사 일치가 남아 있다. 기존 무기·HP/상처를 연출에서 가짜로 만들지 않는다.
- 현재 CTE의 `act1-cutscene.test.mjs`는 26카드를 실제 CTE packet과 대조한다. `04-2/villageThread` 두 참조는 앵커가 없고 Director의 `hut-90` 대체 대상도 현재 지도에 없어 실패한다. 집/처마에 매인 실의 승인된 의도는 보존하며 임의 폭포/가짜 건물로 바꾸거나 assertion을 없애지 않는다. 이 문서 정리로 게임 동작은 수정하지 않는다.
- 2026-12-01 제작 보고는 26초안/26최종과 분기 영상을 기록하지만 SwiftShader/일부 shadow-off·무음 MP4다. 원거리 청취/접촉/세로 가림·음향 스피커·모바일 실기·모든 이전 저장은 전부 수락된 상태가 아니다. 자동 상태 검사나 이번 정상 1장 출정 검증을 전체 26장면 수락으로 확대하지 않는다. 고유한 실제 측정과 미검증 조건은 제작 보고를 역사 근거로 보존한다.
- SC1/2와 WC3의 인게임 사건·공간·배우 연기를 문법으로 삼으며 고비용 CG/근접 대화를 복제하지 않는다. 원작 영상의 프레임별 각도/시간을 실측했다는 주장이 아니다. 44°/FOV38 및 프레이밍·관람 시간 시작값은 혼로 소스/제작 가설을 구별해 사용한다.

## 11. 원천과 역사 근거

실제 코드: [story](../../../shared/runtime/story.js), [staging](../../../shared/runtime/story-staging.js), [direction](../../../shared/runtime/story-direction.js), [framing](../../../shared/runtime/story-framing.js), [catalogue](../../../shared/runtime/narrative-catalogue.js), [story content](../../../shared/runtime/story-content.js), [narrative revision](../../../shared/runtime/narrative-revision.js), [mission](../../../shared/runtime/mission.js), [objectives](../../../shared/runtime/objectives.js), [stage8-bier](../../../shared/runtime/stage8-bier.js), [withdrawal](../../../shared/runtime/sodan-withdrawal.js), [chapter motion](../../../topview/src/chapter-motion.mjs), [world3d actors](../../../topview/src/world3d-actors.mjs), [ActorMotion](../../../topview/src/character-motion.mjs), [3D view](../../../topview/src/world3d-view.mjs), [clip manifest](../../../topview/assets/characters3d/manifest.json). 구체적인 10장 실제 발점은 [10-motion](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/10-motion.json), [10-mission-control](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/act1-04-10-map3/10-mission-control.json).
현재 파일은 실행 소유권의 근거이며 역사 MAP-3 좌표/원자료는 현재 CTE 지지면으로 다시 resolve해야 한다. 고유 제작 보고의 측정 한계는 §10과 구별하지 않고 보존한다.
