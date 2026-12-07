# 혼로 2막 MAP-A2 — 인게임 컷신 상세 콘티 / Direction v1.1

> **2026-12-07 승인 후속 / 구현 전:** [MAP-REST ALL](../WORLD_3D_MAP_REST_ALL_STAGES_PLAN.ko.md) §6. 18 종료 뒤 19 P 간이 휴식터에서 남은 혼을 천도하기 전 잠시 준비. 종 잔향/동굴 환경음, 숙연한 기립. 기존 19의 단계별 가족/혼의 사건과 정보 공개/컷씬 실제 조건 보존. 18→19 정상 direct 대체.

2026-12-01 KST. 2막 상세 맵 설계의 연출 정본. 구현 전 기획. [전반](ACT2_01_05_MAP2_DETAIL.ko.md) · [후반](ACT2_06_10_MAP2_DETAIL.ko.md) · [CAVE-1](../WORLD_3D_ACT2_INFRA_PLAN.ko.md) · [ART-A2](../WORLD_3D_ACT2_ASSET_PLAN.ko.md). [컷신 SOP](../WORLD_3D_CUTSCENE_SOP.ko.md) 및 [컷신 공통 정본](../WORLD_3D_CUTSCENE_SOP.ko.md), [컷신 공통 정본](../WORLD_3D_CUTSCENE_SOP.ko.md)을 계승. 실제 신규/동시 진행 상태를 착수 시 대조하며 다른 장/1막 Director를 중복 구현하지 않는다.

## 1. 공통 실행/연출 계약
- 2막 35개 사건 경계(19의 3가족은 분리/보내기 두 독립 hook씩, 별도 전투/턴 없음). A 짧은 이벤트 3~8초, B 스토리 10~30초, C 시그니처 30~90초 전후(긴 읽기·실제 canonical 동작은 예외). 중요 장면만 사용. scene ID는 설계 ID이며 기존 event/row ID와 매핑; 별도 story event 생성 아님. 원문 row를 이미 소비했으면 다시 읽지 않는다. source는 shared/data/narrative-current.json (조회 blob d888c560b0073bf8c6ea9aecb4a1fc20e340fb6f)의 stages 및 routes. 실제 active/frozen overlay, 저장된 row가 우선. source에서 확인한 시간 불일치(외부 70년/내부 열흘 미만, 돌림진 해제 후 재개)와 최신 19/20 대사 보존. 인간의 의도적인 묵종 이송 사실과 기록은 유지하되 정상 물리 경로의 완결성 요구 없음.
- **D0** 기존 기본 사선(현재 혼로 2:1 시각 문법, FOV 38°, pitch 44°/yaw0 기준; 실제 최신 기본값 우선), 기본/넓은 전술 구도와 동일 각도의 center 이동. **D1** 동일 사선의 부분 확대 후보 1.15~1.5배, 배우 전신·상대·소품/지형 함께, 인물 bbox 높이 30% 안팎(35% 이상 별도 이유). **D2** D0/D1에서 실제 가림 해결 불가할 때만 pitch 약 36~55°, yaw ±15° 우선, 실제 ray/구도 검증. 눈높이/측면/얼굴·손 확대 금지. 장면마다 master shot 중심, 일반 1~3 구도, signature 2~4. 전술 focus 0.25~0.5s, 짧은 pan 0.5~1.0s ease, 먼 구역은 같은 방향 컷. 세로 별도 center/구도·safe area, 잘라내기 금지. Cutaway는 camera/display에만, 실제 천장/교량 collision 불변.
- P-only 배우 blocking은 현재 support·안전 경로에서 실제 0.5~1.5m(필요 시 2~3m), 시선→걷기→정지→목적 동작; 실제 좌표를 바꾸는 storyWalk를 P에 쓰지 않는다. C 이벤트는 기존 owner 1회. 모든 카드에 실제 살아 있는 배우/활성 상태·기존 trigger·안전 행동 경계·실제 위치가 전제. 현재 배우/적법 support가 다르면 동일 방향 별도 shot/실제 가까운 관계로 조정. 긴 사적 대화의 배우가 너무 멀면 연출 P0으로 보고하고 임의 이동·clone·부활·목표 변경 금지. 목적 없는 고개 끄덕임/손짓·동작 반복, 새 모델/립싱크, fake 발사·피해·스폰 금지. 소품/애니는 ART-A1/A2 및 1막 컷신 실제 클립부터 조사하고 꼭 필요한 grip/도구/자세만 그래픽 인계.
- 읽기 gate: 실제 동작/사건 → 기존 rowId 자막 → 수동 다음 → 필수 동작 완료 확인 → 다음 beat. 읽는 동안 idle/호흡/환경 유지, 긴 대사를 별도 고정 대기와 중복하지 않는다. 각 카드의 아래 모의 읽기값은 공백 제외 8자/s + 0.45s/행(최소 1.2s/행), 실제 사용자 읽기·C 동작 우선. 전투 중 짧은 경고/hold/증원/선택된 기존 cue는 HUD, 기록은 기존 읽기 UI. A 타입의 긴 필수 대사는 실제 비주얼 3~8초와 기존 reading gate로 처리.
- Director/UI: 1막 실제 구현/branch, story-staging/direction/framing/story, 최신 UI presentation 인터페이스를 확인하고 같은 안전 큐/단일 연출 잠금/자막/skip/reduced-motion 사용. HP/MP/이동도·턴·RNG·조준·소환·설치·비행·진행/보상 변화는 C owner만. 정상 종료/skip/재개/실패·탭 이탈에서 실제 사건 및 기록 동일, 원래 카메라 yaw/pitch/center/zoom/manual, 입력 release, HUD 복원. 장 전환만 예외. 실제 실패를 정지 대사 fallback으로 합격 처리 금지.
- 각 장 QA: actual event 정상/반례, 위치·분기/자유 순서, skip 및 reload, PC 가로/모바일 세로. 실제 영상 초안→연출 검토→필요한 보완→최종 영상 재검토. 자동 테스트·정지 캡처만으로 연출 합격 금지. 보이는 행동·정서·실제 상태 비교. 수정한 장면 중심 위험 기반 검수, 무관한 전수 FPS 반복 금지. MAP-A2가 장별 콘티 구현 소유. ART-A2는 소품/모션 누락을 확인해 최소 인계, CAVE-1은 천장/교량/장치/동적 state, UI는 공통 표현. 새 1막 수정/운영 배포는 별도 지시.

## 2. 장별 상세 카드

### 11-1 · B · 놓아야 할 매듭
- 발동: knot-west, 실제 조건 완료/최초 1회(19는 각 이벤트 ID별). C L2·실제 occultist/매듭. 필수 사건은 기존 진행에 종속, 15-1은 선택.
- 목표 시간: 10~30초 시각/읽기 병행; 조회 row 3개(variant 양쪽 합산 시 실제 선택만), 모의 읽기 약 9초. 별도 고정 대기 아님.
- 원문: beats:knot-west; 11.beats.knot-west:4d69d326c7, 11.beats.knot-west:db43a0a2bc, 11.beats.knot-west:60dca378de.
- 콘티/shot·beat: D0 C의 매듭과 접근자, 2~3초 실제 멈춤·실의 장력 해소 → D1 동일 사선에서 소단이 손을 낮추고 잠시 자신의 손목을 바라봄 → 원문 세 행을 행동과 함께 읽고 C→F 방향 확인.
- 상태/종료: 소단의 실제 매듭 해제 C 결과만 표시; clear-west는 기존 pacing. hold 시작/종료는 별도 기존 HUD/대사, 자동 승리 아님. 공통 P/C·읽기·skip/복귀 계약 적용.
- 의존성/검수: 실·방울 소켓, C의 실제 매듭 상태; 서쪽 구조가 아닌 위치에서는 손 접촉 금지.

### 11-2 · B · 살아 돌아온 주민
- 발동: resident, 실제 조건 완료/최초 1회(19는 각 이벤트 ID별). H L1·실제 구조 대상과 실제 구조자. 필수 사건은 기존 진행에 종속, 15-1은 선택.
- 목표 시간: 10~30초 시각/읽기 병행; 조회 row 2개(variant 양쪽 합산 시 실제 선택만), 모의 읽기 약 12초. 별도 고정 대기 아님.
- 원문: beats:resident; 11.beats.resident:96e70604c6, 11.beats.resident:7b8a7a300e.
- 콘티/shot·beat: D0 H 피난처와 위협이 해소된 실제 대상 → D1 구조자의 목적 있는 1~2걸음 또는 원래 위치에서 이완 몸짓, 주민이 몸을 바로 세우며 말함 → 다음 북쪽 길을 향해 돌아섬.
- 상태/종료: 기존 구조/혼 분리·HP 보존; trace는 K의 기존 조사 및 outro에서 진행. 다른 층의 배우는 끌어오지 않는다. 공통 P/C·읽기·skip/복귀 계약 적용.
- 의존성/검수: 실제 주민 actor/구조 모션, 11 trace 정상 인계.

### 12-1 · B · 길표와 되돌아온 길
- 발동: sign, 실제 조건 완료/최초 1회(19는 각 이벤트 ID별). C L2, 실제 sign·담허, F 높은 작업굴의 실제 수레. 필수 사건은 기존 진행에 종속, 15-1은 선택.
- 목표 시간: 10~30초 시각/읽기 병행; 조회 row 8개(variant 양쪽 합산 시 실제 선택만), 모의 읽기 약 40초. 별도 고정 대기 아님.
- 원문: beats:sign; 12.beats.sign:cb6df89bf9, 12.beats.sign:0672cd025e, 12.beats.sign:a8a1665ba9, 12.beats.sign:a6e603d56a, 12.beats.sign:time-resume-observation, 12.beats.sign:6464321f57, 12.beats.sign:0be75b8d97, 12.beats.sign:1ccf40185f.
- 콘티/shot·beat: D0 닮은 길표 두 지점을 짧게 보여 주고 C로 복귀 → D1 같은 사선에서 실제 짚신과 담허의 조사/획을 짚는 동작(손 극대화 X) → 기존 sign 해제 결과에 맞춰 열린 내리막과 수레 움직임을 D0 동일 방향 컷으로 보여 줌 → A/B 길 선택 대사를 읽고 조작.
- 상태/종료: sign·수레 생성/변화는 C owner. 돌림진 해제와 공간 어그러짐을 동일시하지 않는다. 실제 수레/열린 길 없으면 허위 연출 금지. 공통 P/C·읽기·skip/복귀 계약 적용.
- 의존성/검수: 짚신 소품, sign·수레 및 실제 경로; source time-resume-observation 포함. 높은 길 수비/아래 길을 모두 보여 준다.

### 12-2 · A · 석문으로 가는 길
- 발동: route-exit, 실제 조건 완료/최초 1회(19는 각 이벤트 ID별). J L5 또는 K L0. 필수 사건은 기존 진행에 종속, 15-1은 선택.
- 목표 시간: 3~8초 시각 beat; 조회 row 4개(variant 양쪽 합산 시 실제 선택만), 모의 읽기 약 21초. 별도 고정 대기 아님.
- 원문: outro; 12.outro:08bbaa08a0, 12.outro:3b8ad0ca6a. 13의 routeEntry 행은 13-1에서만 소비.
- 콘티/shot·beat: 선택한 출구를 D0로 보여 주고 실제 가까운 배우가 문/내리막을 향함 → 2~4초 이동·어둠/짧은 암전 → 13의 대응 진입 A/B. 해당 route의 실제 entry rows는 13-1에서 소비.
- 상태/종료: C route commit/정산 후 이동, 소단의 목소리 관찰은 기존 outro에서. 대체 출구나 먼 배우의 순간 이동 없음. 공통 P/C·읽기·skip/복귀 계약 적용.
- 의존성/검수: 두 경로·retry·handoff, outlet-stub 실제 폭. 13-1에서 route rows 중복 금지.

### 13-1 · B · 첫 공동과 밧줄에 매달린 사람
- 발동: entry, 실제 조건 완료/최초 1회(19는 각 이벤트 ID별). A L8 또는 B L6, E L3 resident-1/승강기. 필수 사건은 기존 진행에 종속, 15-1은 선택.
- 목표 시간: 10~30초 시각/읽기 병행; 조회 row 6개(variant 양쪽 합산 시 실제 선택만), 모의 읽기 약 31초. 별도 고정 대기 아님.
- 원문: story|route:13; 13.story:4f3f381244, 13.story:cd128e214e, 13.story:302717228b, 13.story:9e0c166d8e, routeEntry.13.A:v2-fdbd42d857, routeEntry.13.B:v2-669d43948f.
- 콘티/shot·beat: D0 입구에서 기존 사선 줌아웃, 실제 암단·승강기와 석공을 보여 줌 → 필요시 E로 같은 방향 컷, 석공의 실제 밧줄 접촉과 위협 → 진입 variant/입장 대사; 영웅은 실제 각자의 위치에서 살피거나 무기를 준비하고 조작으로 복귀.
- 상태/종료: 입장 actor/고지·route variant 유지, 미리 구조/공격하지 않음. 12-2에서 이미 소비한 outro/route 중복 금지. 공통 P/C·읽기·skip/복귀 계약 적용.
- 의존성/검수: 세로는 입구→승강기 두 D0 구도; 밧줄 grip, 실제 NPC, 자연광. 장거리 사적 대화는 조우 경계 검토.

### 13-2 · B · 석공의 증언
- 발동: resident, 실제 조건 완료/최초 1회(19는 각 이벤트 ID별). E L3·석공/실제 구조자. 필수 사건은 기존 진행에 종속, 15-1은 선택.
- 목표 시간: 10~30초 시각/읽기 병행; 조회 row 5개(variant 양쪽 합산 시 실제 선택만), 모의 읽기 약 26초. 별도 고정 대기 아님.
- 원문: beats:resident; 13.beats.resident:443370c0c1, 13.beats.resident:f5792ad7e8, 13.beats.resident:986ab8b985, 13.beats.resident:v2-a6888a69e1, 13.beats.resident:v2-a162c79fb9.
- 콘티/shot·beat: D1 같은 사선의 관계 master: 밧줄에서 풀리는 기존 C 상태, 석공이 굳은 팔을 가슴에 모음 → 길찬 부탁·잠긴 문 증언 중 호흡/시선 → D0 H 석문 방향 짧은 컷, 조작 복귀.
- 상태/종료: 구조 성공 때만, 원래 서사·안전 조건. 실제 현장과 과거를 구별. 공통 P/C·읽기·skip/복귀 계약 적용.
- 의존성/검수: 구조/밧줄·NPC 접지. 멀리 있는 설오의 장문 대사는 안전한 실제 관계 경계 점검.

### 13-3 · A · 빗장이 풀린다
- 발동: gate, 실제 조건 완료/최초 1회(19는 각 이벤트 ID별). H L1·문 및 I/J 내부. 필수 사건은 기존 진행에 종속, 15-1은 선택.
- 목표 시간: 3~8초 시각 beat; 조회 row 5개(variant 양쪽 합산 시 실제 선택만), 모의 읽기 약 23초. 별도 고정 대기 아님.
- 원문: beats:gate; 13.beats.gate:7a04200e65, 13.beats.gate:c228ad8ef8, 13.beats.gate:f088be6039, 13.beats.gate:dfc92e4ecb, 13.beats.gate:d96c72534f.
- 콘티/shot·beat: D0 문턱과 실제 조작자 → 실제 쇠걸쇠와 문 열림(3~5초) → I/J 안쪽의 실제 적/빛을 짧게 보여 준 뒤 HUD 복귀; 긴 증언은 같은 사건의 기존 읽기 경계에서 이어감.
- 상태/종료: 문 열림/적 출현 C; 새 파동 금지. H 뒤쪽 위협이 실재하지 않으면 재연하지 않음. 공통 P/C·읽기·skip/복귀 계약 적용.
- 의존성/검수: B06 gate 상태·B08 금속/소리, 실제 충돌 동기화, 닫힌 문/스킵 확인.

### 14-1 · A · 해가 닿지 않는 생활
- 발동: entry, 실제 조건 완료/최초 1회(19는 각 이벤트 ID별). A L6→B/D/F 마을. 필수 사건은 기존 진행에 종속, 15-1은 선택.
- 목표 시간: 3~8초 시각 beat; 조회 row 2개(variant 양쪽 합산 시 실제 선택만), 모의 읽기 약 11초. 별도 고정 대기 아님.
- 원문: story; 14.story:c827c38dbb, 14.story:c0d9f03da7.
- 콘티/shot·beat: D0 상층 입구에서 아래 마을·생활등·높이가 다른 집을 한 화면 또는 동일 사선 2구도에서 드러냄. 실제 소단/휘겸은 주민 방향으로 돌아서고 기존 entry 자막 → 구조 플레이.
- 상태/종료: 입장 상태 불변. 하층 주민을 미리 구하거나 배우를 새로 배치하지 않음. 공통 P/C·읽기·skip/복귀 계약 적용.
- 의존성/검수: B04/B05 주거·등. 세로는 위집→아래집 center cut, 과도한 zoomout 금지.

### 14-2a · B · 길찬에게 전하는 아버지의 말
- 발동: family-upper, 실제 조건 완료/최초 1회(19는 각 이벤트 ID별). B L6, actual 길찬/소단/실제 구조자. 필수 사건은 기존 진행에 종속, 15-1은 선택.
- 목표 시간: 10~30초 시각/읽기 병행; 조회 row 3개(variant 양쪽 합산 시 실제 선택만), 모의 읽기 약 20초. 별도 고정 대기 아님.
- 원문: beats:family-upper; 14.beats.family-upper:2417d2cd80, 14.beats.family-upper:65a1300092, 14.beats.family-upper:92770110c6.
- 콘티/shot·beat: D1 같은 사선의 집 문턱·주민과 구조자: 실제 분리/긴장 해소 → 길찬이 승강기 방향을 바라보다 실제 가까운 영웅 쪽으로 몸을 돌림 → 아버지의 생존/부탁을 듣고 멈춤.
- 상태/종료: 기존 family-upper 성공만, 안전 이동 owner 유지. 공통 P/C·읽기·skip/복귀 계약 적용.
- 의존성/검수: 실제 resident ID/집 입구, 다른 층 배우 대화 검토.

### 14-2b · B · 아래층 사람들과 잠긴 큰길
- 발동: family-mid, 실제 조건 완료/최초 1회(19는 각 이벤트 ID별). D L3 actual 중층 주민/구조자. 필수 사건은 기존 진행에 종속, 15-1은 선택.
- 목표 시간: 10~30초 시각/읽기 병행; 조회 row 7개(variant 양쪽 합산 시 실제 선택만), 모의 읽기 약 45초. 별도 고정 대기 아님.
- 원문: beats:family-mid; 14.beats.family-mid:8fabf465ec, 14.beats.family-mid:v2-367a4d0831, 14.beats.family-mid:fb6dd05ce4, 14.beats.family-mid:68e0ca576d, 14.beats.family-mid:34f3f22d0c, 14.beats.family-mid:ed4c0e60aa, 14.beats.family-mid:b5d4aa7372.
- 콘티/shot·beat: D1 구조자와 주민의 같은 지지면 master → 아래 가족/종지기/잠긴 큰길 이야기를 읽으며 주민이 낮은 길을 가리킴 → D0 작업굴과 하부 F 방향을 한 번 보여 줌.
- 상태/종료: 가족 구조/대사만 C. 계단이 어긋난다는 증언을 실제 전투 물리 오류로 추가하지 않는다. 공통 P/C·읽기·skip/복귀 계약 적용.
- 의존성/검수: 생활 소품/등, 실제 경로. family-lower의 기존 대사는 전장 전달; 독립 장편 컷신 추가 없음.

### 14-3 · A · 피난 다리의 걸쇠
- 발동: bridge, 실제 조건 완료/최초 1회(19는 각 이벤트 ID별). H/I L0 교대, 실제 주민. 필수 사건은 기존 진행에 종속, 15-1은 선택.
- 목표 시간: 3~8초 시각 beat; 조회 row 2개(variant 양쪽 합산 시 실제 선택만), 모의 읽기 약 7초. 별도 고정 대기 아님.
- 원문: beats:bridge; 14.beats.bridge:bcb59ea932, 14.beats.bridge:4e968998e4.
- 콘티/shot·beat: D0 H와 J 방향의 다리 → 실제 걸쇠 해제·열린 길을 보여 줌 → 주민의 실제 첫 접근/이동이 시작될 때만 따라가고 복귀, 나머지 호송/4회 보호는 플레이.
- 상태/종료: C bridge 상태와 실제 이동. hold-refuge:start/hold-refuge는 원래 경고/완료 큐, 자동 호송/보호 없음. 공통 P/C·읽기·skip/복귀 계약 적용.
- 의존성/검수: B07 실제 deck, 난간, NPC 경로, 스폰/행동 경계.

### 15-1 · A · 물 아래 길이 드러나다
- 발동: sluice (optional), 실제 조건 완료/최초 1회(19는 각 이벤트 ID별). F L1→G L0, 실제 수문과 조작자. 필수 사건은 기존 진행에 종속, 15-1은 선택.
- 목표 시간: 3~8초 시각 beat; 조회 row 2개(variant 양쪽 합산 시 실제 선택만), 모의 읽기 약 8초. 별도 고정 대기 아님.
- 원문: beats:sluice; 15.beats.sluice:e3afe5083a, 15.beats.sluice:89ff164460.
- 콘티/shot·beat: D0 F 수문/수차/침수면 → 필요시 D2 최소 각도(가림 해결) G에서 실제 수위 감소와 발판 노출 → 숨겨진 벽 긁힌 자국·소리, 원래 자막 → 낮은 길 접근 가능 상태에서 HUD 복귀.
- 상태/종료: optional 수문 성공 시만. dry state atomic owner, 보행·충돌·표시 일치. 우회 시 미발동. 공통 P/C·읽기·skip/복귀 계약 적용.
- 의존성/검수: B08 수문/수차·물 상태, 실제 cutaway. 높은 길 선택을 막지 않는다.

### 15-2 · B · 오래된 홈과 최근의 파손
- 발동: groove, 실제 조건 완료/최초 1회(19는 각 이벤트 ID별). E L2, 실제 evidence와 접근자. 필수 사건은 기존 진행에 종속, 15-1은 선택.
- 목표 시간: 10~30초 시각/읽기 병행; 조회 row 3개(variant 양쪽 합산 시 실제 선택만), 모의 읽기 약 18초. 별도 고정 대기 아님.
- 원문: beats:groove; 15.beats.groove:6fe593174c, 15.beats.groove:ae75438710, 15.beats.groove:e72b56060d.
- 콘티/shot·beat: D1 동일 사선, 배우가 실제 홈을 바라보고 몸을 낮춤 → 오래된 고정 홈과 새 쇠손잡이 흔적을 한 구도에서 대비 → 짧게 상대 반응, D0 두 경로 방향으로 돌아감.
- 상태/종료: groove 기존 필수 조사만. route 전환은 실제 I/M 도달; 수문 여부 무관. 공통 P/C·읽기·skip/복귀 계약 적용.
- 의존성/검수: B08 두 종류 흔적, 카메라가 암체를 가리지 않음; entry/outro는 기존 읽기/전환.

### 16-1 · C · 잠운사와 석불의 첫 공개
- 발동: entry, 실제 조건 완료/최초 1회(19는 각 이벤트 ID별). A L1 또는 B L5→E L6·절터/석불. 필수 사건은 기존 진행에 종속, 15-1은 선택.
- 목표 시간: 30~90초 시각/읽기 병행, 내용 우선; 조회 row 5개(variant 양쪽 합산 시 실제 선택만), 모의 읽기 약 24초. 별도 고정 대기 아님.
- 원문: story|route:16; 16.story:fac9522b15, 16.story:c031e526dd, 16.story:5362278a2a, routeEntry.16.A:v2-9b901e141b, routeEntry.16.B:v2-78a3b2c9f5.
- 콘티/shot·beat: D0 좁은 출구의 안쪽부터 실제 절터·난간·심연을 드러내고 동일 방향 center 이동/줌아웃으로 거대한 석불 전체를 보여 줌 → D0 E의 쓰러진 승려·노승과 실제 접근 방향으로 컷, 입장/variant 대사 → 조작.
- 상태/종료: 공간 공개 P; 실제 NPC 구조는 플레이. 석불은 공격 대상 아님. 먼 사람과의 긴 대화는 실제 가까운 경계 필요. 공통 P/C·읽기·skip/복귀 계약 적용.
- 의존성/검수: B09 실제 실루엣, D2는 석불/벽 가림 해결에만 조건부. 가로/세로 개별 구도, 인물/석불 scale 유지.

### 16-2 · B · 제자가 자기 이름을 되찾다
- 발동: monk, 실제 조건 완료/최초 1회(19는 각 이벤트 ID별). E L6 resident-1/ objective/실제 구조자. 필수 사건은 기존 진행에 종속, 15-1은 선택.
- 목표 시간: 10~30초 시각/읽기 병행; 조회 row 3개(variant 양쪽 합산 시 실제 선택만), 모의 읽기 약 8초. 별도 고정 대기 아님.
- 원문: beats:monk; 16.beats.monk:0f4bb7f6e6, 16.beats.monk:9dbe497186, 16.beats.monk:2f98f4516a.
- 콘티/shot·beat: D1 관계 master, 실제 구조 결과·승려의 이완과 노승의 한 번 의미 있는 몸짓 → 제자가 손목을 내려놓고 자신의 이름에 반응 → 두 사람의 실제 이동/회복 조건이 시작되는 순간 D0 복귀.
- 상태/종료: C 구조/회복 및 clear-rescue-threat는 별도 실제 플레이. 미리 안전처 이동 금지. 공통 P/C·읽기·skip/복귀 계약 적용.
- 의존성/검수: 기존 승려/노승 모델·부축, 실제 보호 위치. 죽거나 아직 구조 전인 경우 미발동.

### 16-3 · C · 사흘 동안 들린 두드림
- 발동: witness, 실제 조건 완료/최초 1회(19는 각 이벤트 ID별). H L6 실제 생존 승려/노승/접근자. 필수 사건은 기존 진행에 종속, 15-1은 선택.
- 목표 시간: 30~90초 시각/읽기 병행, 내용 우선; 조회 row 9개(variant 양쪽 합산 시 실제 선택만), 모의 읽기 약 46초. 별도 고정 대기 아님.
- 원문: beats:witness; 16.beats.witness:83a831d914, 16.beats.witness:v2-997ea0aa27, 16.beats.witness:e8017626a6, 16.beats.witness:36ea204ae5, 16.beats.witness:23207f698b, 16.beats.witness:d6d6df6d30, 16.beats.witness:time-question, 16.beats.witness:time-local-memory, 16.beats.witness:escort-pilot-a.
- 콘티/shot·beat: D1 전신 관계 shot, 승려가 손/몸의 긴장을 낮추지 못한 채 증언 → 노승의 열쇠 인계는 기존 C 시점과 grip 가능한 거리에서만 → D0 기록방 I와 작업굴 방향 짧은 컷 → 노승의 열흘 미만 증언, 기존 회복 이동으로 복귀. 과거 희생을 영상으로 재현하지 않는다.
- 상태/종료: 현행 지정 위협 제거/증언 조건, 증거/열쇠/이동 정확히 한 번. 사흘·열흘 증언은 지금의 진실과 구분. 공통 P/C·읽기·skip/복귀 계약 적용.
- 의존성/검수: 실제 witness 접근/다른 층 배우, 열쇠 소품 필요 여부 조사. 장거리 장문 대화는 해결 못하면 P0.

### 16-4 · C · 칠십 년과 열흘
- 발동: record, 실제 조건 완료/최초 1회(19는 각 이벤트 ID별). J L6, 기록함·실제 접근자, 담허/설오/소단 실제 위치. 필수 사건은 기존 진행에 종속, 15-1은 선택.
- 목표 시간: 30~90초 시각/읽기 병행, 내용 우선; 조회 row 9개(variant 양쪽 합산 시 실제 선택만), 모의 읽기 약 44초. 별도 고정 대기 아님.
- 원문: beats:record; 16.beats.record:b15346fb64, 16.beats.record:time-outside-date, 16.beats.record:time-conflict, 16.beats.record:3badf85532, 16.beats.record:f67c5a7e76, 16.beats.record:8b4bd8a300, 16.beats.record:time-realization, 16.beats.record:time-rule, 16.beats.record:time-human-cost.
- 콘티/shot·beat: D1 문서와 접근자의 전신, 실제 기록 UI의 칠십 년 전 이송/금기 확인 → 같은 사선에서 사람들의 반응·기록 표식, 담허가 12의 획을 알아봄 → D0 절터와 어두운 깊이의 관계, 시간에 관한 최신 대사를 수동 읽기 → 기존 작업굴 방향으로 연결.
- 상태/종료: C record 이후만. 최신 시간 불일치/시간 재개 대사를 보존하되 어그러진 이치의 원인·정확한 운반법을 추가 확정하지 않음. hall 별도 실제 개방. 공통 P/C·읽기·skip/복귀 계약 적용.
- 의존성/검수: 기록 UI/열쇠·표식, 기존 대사 기록. 세로는 문서 UI safe area, 얼굴 확대 X.

### 17-1 · B · 심연을 건너는 작업장
- 발동: entry, 실제 조건 완료/최초 1회(19는 각 이벤트 ID별). A L4→C/X/Y/D L6, brace/hoist. 필수 사건은 기존 진행에 종속, 15-1은 선택.
- 목표 시간: 10~30초 시각/읽기 병행; 조회 row 3개(variant 양쪽 합산 시 실제 선택만), 모의 읽기 약 15초. 별도 고정 대기 아님.
- 원문: story; 17.story:678ace0349, 17.story:383122a77e, 17.story:215e4de5ca.
- 콘티/shot·beat: D0 심연과 양쪽 작업터·가느다란 교량을 보여 줌 → 같은 방향으로 실제 버팀목/인양틀 위치를 소개, 영웅의 큰 방향 지시와 경고 → HUD 복귀.
- 상태/종료: 실제 플레이로 건너고 안전 작업을 수행. 자동 이동/추락·공격 재연 없음. 공통 P/C·읽기·skip/복귀 계약 적용.
- 의존성/검수: B07/B08 교량·버팀목, 심연 안개. CAVE-1 C3/C4. D2 조건부.

### 17-2 · B · 뽑혀 있던 인양축
- 발동: repair, 실제 조건 완료/최초 1회(19는 각 이벤트 ID별). E L4의 실제 부품 운반→D/F L6 수리 지점. 필수 사건은 기존 진행에 종속, 15-1은 선택.
- 목표 시간: 10~30초 시각/읽기 병행; 조회 row 5개(variant 양쪽 합산 시 실제 선택만), 모의 읽기 약 23초. 별도 고정 대기 아님.
- 원문: beats:repair; 17.beats.repair:630eae2cad, 17.beats.repair:4241a7e053, 17.beats.repair:0f990b4d8a, 17.beats.repair:4406990491, 17.beats.repair:10fa9880d9.
- 콘티/shot·beat: D0 실제 부품 도착/소유와 수리 위치 확인 → D1 전신 작업 동작·축의 실제 삽입/회전, 손-부품 접점이 가능할 때만 → D0 인양틀과 돌아가는 축, 원문 증언과 거리 어긋남의 미묘한 표현 → hold-hoist 플레이.
- 상태/종료: C repair/소유/회전 상태, hold 별도 3회. hoist/brace는 기존 전투/짧은 현장 대사. 보호 성공 미리 선언 금지. 공통 P/C·읽기·skip/복귀 계약 적용.
- 의존성/검수: B08 축·pivot·grip, 기존 휘겸 수리 동작; 실제 작업자가 다르면 기존 역할 보존.

### 17-3 · C · 사흘째 멎은 두드림
- 발동: notes, 실제 조건 완료/최초 1회(19는 각 이벤트 ID별). G L8, 기록·실제 접근자. 필수 사건은 기존 진행에 종속, 15-1은 선택.
- 목표 시간: 30~90초 시각/읽기 병행, 내용 우선; 조회 row 2개(variant 양쪽 합산 시 실제 선택만), 모의 읽기 약 12초. 별도 고정 대기 아님.
- 원문: beats:notes; 17.beats.notes:33ac3d5179, 17.beats.notes:b1dd3c42ac.
- 콘티/shot·beat: D1 기록과 접근자, 기존 기록 UI에서 의도적 제거/문 잠금 확인 → 소단의 실제 자세·잠시 침묵, 먼 배우를 G로 이동시키지 않음 → D0 K의 다음 연결굴 방향, 오래된 금속 소리/잔향.
- 상태/종료: notes 기존 조건 이후만, hold/clear-lift와 독립. 과거 사건 재연/새 정사 금지. outro는 기존 종료 gate에서. 공통 P/C·읽기·skip/복귀 계약 적용.
- 의존성/검수: 기록함/서사 UI, 연출이 종지기의 범죄와 물리 불일치를 혼동하지 않음.

### 18-1 · C · 묵종이 매달린 깊이
- 발동: entry, 실제 조건 완료/최초 1회(19는 각 이벤트 ID별). A L16, M L0 bell, O L2 act2-keeper. 필수 사건은 기존 진행에 종속, 15-1은 선택.
- 목표 시간: 30~90초 시각/읽기 병행, 내용 우선; 조회 row 8개(variant 양쪽 합산 시 실제 선택만), 모의 읽기 약 35초. 별도 고정 대기 아님.
- 원문: story; 18.story:7e44a21867, 18.story:f34141f034, 18.story:5fcff10fa2, 18.story:c83c6917ff, 18.story:370e5a064a, 18.story:a7e89092ab, 18.story:e84e4946a0, 18.story:f37f1a5ee0.
- 콘티/shot·beat: D0 A 입구에서 높은 암단·묵종·크레바스를 함께 공개 → 동일 방향 center cut으로 D/E 장치 및 아래 O의 실제 종지기 → 대치 대사는 실제 거리/청취 가능한 짧은 호출과 안전한 만남을 구분, 실제 배우의 무기 내림/방향 전환. 조작 복귀.
- 상태/종료: 보스 목표/초기 suspended 상태 유지. 인위적 종 하강·소단의 자동 혼 분리 없음. 입장 장거리 대화는 실제 합법 관계 경계 검토 P0. 공통 P/C·읽기·skip/복귀 계약 적용.
- 의존성/검수: B10 bell/고정구, B03 depth fog, D2 필요한 경우만. 긴 대사를 불가능한 거리에서 사적으로 나누지 않음.

### 18-2 · A · 닿아야 할 곳에 닿지 않은 화살
- 발동: actual-anomaly-once, 실제 조건 완료/최초 1회(19는 각 이벤트 ID별). 실제 비핵심 발사자→묵종 국소 구역. 필수 사건은 기존 진행에 종속, 15-1은 선택.
- 목표 시간: 3~8초 시각 beat; 조회 row 0개(variant 양쪽 합산 시 실제 선택만), 모의 읽기 약 0초. 별도 고정 대기 아님.
- 원문: none; 현재 승인된 실제 이상 사건/연출 hook 확인, 원문 ID 미확정.
- 콘티/shot·beat: 실제 플레이 발사/예측 화면 → 실제 CAVE-1 이상 사건에서 짧은 궤적 쏠림/무음 소실 → 안전한 행동 경계에서 D0 실제 궤적의 위치와 발사자의 방향/멈춤 → 원본/승인 대사만 짧게 표시하고 HUD 복귀.
- 상태/종료: 첫 eligible 실제 발사 1회, 비용/실패 보호; 가짜 projectile 생성·필수 사격 소실 금지. 승인된 anomaly row가 없으면 스토리 owner와 연결하고 임의 대사 작성 금지. 공통 P/C·읽기·skip/복귀 계약 적용.
- 의존성/검수: 기존 anomaly 구현/row 확인, CAVE-1 C6. 예측/실탄/저장 및 무한 반복 방지.

### 18-3 · C · 대종이 내려앉다
- 발동: bell-descent, 실제 조건 완료/최초 1회(19는 각 이벤트 ID별). M L0, D/E 실제 고정구·억제진, 실제 점유/퇴로. 필수 사건은 기존 진행에 종속, 15-1은 선택.
- 목표 시간: 30~90초 시각/읽기 병행, 내용 우선; 조회 row 2개(variant 양쪽 합산 시 실제 선택만), 모의 읽기 약 8초. 별도 고정 대기 아님.
- 원문: beats:bell-descent; 18.beats.bell-descent:15f3ccbecc, 18.beats.bell-descent:aca79c56e8.
- 콘티/shot·beat: D0 기존 경고·아래 실제 안전 확인 → 실제 C owner가 lowering을 시작하면 동일 사선에서 종과 받침의 Z 하강을 추적(실제 길이 우선) → 안착 시 낮은 금속 울림·침묵, N의 혼 접근 방향 및 열리는 길 표시. D2는 입술/받침이 가릴 때 최소 변경.
- 상태/종료: hold-silence/upper-chain 완료와 sweep/occupancy가 전제, 실제 상태 한 번. warning/waiting에는 가짜 하강 금지; skip도 동일 상태. clear-wards, silence, upper-chain 등은 기존 짧은 전장 cue로 별도. 공통 P/C·읽기·skip/복귀 계약 적용.
- 의존성/검수: B10 움직이는 종/받침/socket, CAVE-1 dynamic collision. 세로는 종 전체→받침 center cut, 실제 하강 길이/위치 일치.

### 18-4 · B · 새어 나온 혼
- 발동: leak, 실제 조건 완료/최초 1회(19는 각 이벤트 ID별). N L0, 실제 occultist/종의 lip. 필수 사건은 기존 진행에 종속, 15-1은 선택.
- 목표 시간: 10~30초 시각/읽기 병행; 조회 row 2개(variant 양쪽 합산 시 실제 선택만), 모의 읽기 약 7초. 별도 고정 대기 아님.
- 원문: beats:leak; 18.beats.leak:258676017e, 18.beats.leak:e153961dc3.
- 콘티/shot·beat: D1 안전한 N의 소단·종 받침과 실제 혼의 상태 변화 → 소단이 방울/손을 낮추고 혼을 살피는 실제 역할 → D0 O의 위협 방향으로 복귀.
- 상태/종료: leak 실제 완료만; keeper 비살상은 이후 플레이. 존재하지 않는 혼을 가짜 생성하지 않는다. 공통 P/C·읽기·skip/복귀 계약 적용.
- 의존성/검수: 혼/VFX 기존 owner, 안착 전 미발동, 배우 안전.

### 18-5 · C · 손을 놓게 하다
- 발동: keeper, 실제 조건 완료/최초 1회(19는 각 이벤트 ID별). O L2, actual act2-keeper와 실제 가까운 제압자. 필수 사건은 기존 진행에 종속, 15-1은 선택.
- 목표 시간: 30~90초 시각/읽기 병행, 내용 우선; 조회 row 3개(variant 양쪽 합산 시 실제 선택만), 모의 읽기 약 10초. 별도 고정 대기 아님.
- 원문: beats:keeper; 18.beats.keeper:386318ec09, 18.beats.keeper:86a4c8312d, 18.beats.keeper:49ba953239.
- 콘티/shot·beat: D0 실제 비살상 제압·주변 공간 → D1 종지기의 낮아진 자세/손을 펴는 큰 동작, 가까운 휘겸 또는 실제 actor의 경계 자세 → 실제 대사와 침묵. 잔적/clear-bell은 원래 진행, 승리 outro는 실제 승리 때만.
- 상태/종료: 죽임/처치 성공 재연 금지, subdued 실제 flag 및 피해 보존. 종지기가 가리거나 먼 휘겸은 무리한 접촉 없이 대체 구도. 공통 P/C·읽기·skip/복귀 계약 적용.
- 의존성/검수: 기존 keeper rig, 실/손의 큰 실루엣; 최종 outro 별도 읽기, 19 안착 인계.

### 19-1a · C · 망치를 가져온 형
- 발동: separate-1, 실제 조건 완료/최초 1회(19는 각 이벤트 ID별). T1 L0, actual mourner-brother/소단/동생 혼. 필수 사건은 기존 진행에 종속, 15-1은 선택.
- 목표 시간: 30~90초 시각/읽기 병행, 내용 우선; 조회 row 6개(variant 양쪽 합산 시 실제 선택만), 모의 읽기 약 19초. 별도 고정 대기 아님.
- 원문: beats:separate-1; 19.beats.separate-1:f7e57a40c7, 19.beats.separate-1:wrapped-handle, 19.beats.separate-1:brother-habit, 19.beats.separate-1:d5aeb9c27b, 19.beats.separate-1:spirit-warning, 19.beats.separate-1:recognition.
- 콘티/shot·beat: D1 동일 사선 관계 master, 형이 실제 망치를 가슴/손에 들고 천을 만지는 큰 자세 → 실제 혼이 보이는 기존 경계에서 방향을 향하고 인식 → 사용자 읽기, 조작 복귀.
- 상태/종료: separate-1만, send-1 자동 실행 금지. 자유 순서, 실제 접근과 등장 조건. 공통 P/C·읽기·skip/복귀 계약 적용.
- 의존성/검수: 망치/천 손잡이 소켓·기존 혼/가족, 얼굴/손 클로즈업 금지.

### 19-1b · C · 망치를 내려놓고
- 발동: send-1, 실제 조건 완료/최초 1회(19는 각 이벤트 ID별). T1 L0, 같은 실제 가족/혼. 필수 사건은 기존 진행에 종속, 15-1은 선택.
- 목표 시간: 30~90초 시각/읽기 병행, 내용 우선; 조회 row 6개(variant 양쪽 합산 시 실제 선택만), 모의 읽기 약 17초. 별도 고정 대기 아님.
- 원문: beats:send-1; 19.beats.send-1:ead09315ca, 19.beats.send-1:unfinished-promise, 19.beats.send-1:spirit-answer, 19.beats.send-1:eb04f1e1ab, 19.beats.send-1:3a9cb34afd, 19.beats.send-1:hand-opens.
- 콘티/shot·beat: D1 망치가 실제 내려놓이는 행동/접점 → 대사 중 손을 놓는 큰 자세와 혼의 실제 퇴장 → 천 끝/침묵. 같은 사선 master, 배우를 재배치하지 않음.
- 상태/종료: send-1만, 별도 저장·스킵. 혼의 퇴장/가족 이동은 원 owner. 공통 P/C·읽기·skip/복귀 계약 적용.
- 의존성/검수: 기존 소품/퇴장, 감정은 동작·침묵, 강한 음악 금지.

### 19-2a · B · 집에서 부르던 이름
- 발동: separate-2, 실제 조건 완료/최초 1회(19는 각 이벤트 ID별). T2 L0, 실제 동생/언니 혼/소단. 필수 사건은 기존 진행에 종속, 15-1은 선택.
- 목표 시간: 10~30초 시각/읽기 병행; 조회 row 6개(variant 양쪽 합산 시 실제 선택만), 모의 읽기 약 16초. 별도 고정 대기 아님.
- 원문: beats:separate-2; 19.beats.separate-2:037191cc14, 19.beats.separate-2:781931b0df, 19.beats.separate-2:home-name, 19.beats.separate-2:stifled-breath, 19.beats.separate-2:ordinary-memory, 19.beats.separate-2:spirit-answer.
- 콘티/shot·beat: D1 전신 관계 shot, 동생이 잠시 말을 멈추고 고개/상체로 부르는 행동 → 실제 혼 응답에 한 번 몸을 돌림. 읽기 gate.
- 상태/종료: separate-2만, 새 가족 생성/동작 반복 금지. 공통 P/C·읽기·skip/복귀 계약 적용.
- 의존성/검수: 기존 NPC·혼 모델, 실제 접근자와 역할.

### 19-2b · C · 세 번째 부름
- 발동: send-2, 실제 조건 완료/최초 1회(19는 각 이벤트 ID별). T2 L0. 필수 사건은 기존 진행에 종속, 15-1은 선택.
- 목표 시간: 30~90초 시각/읽기 병행, 내용 우선; 조회 row 6개(variant 양쪽 합산 시 실제 선택만), 모의 읽기 약 12초. 별도 고정 대기 아님.
- 원문: beats:send-2; 19.beats.send-2:first-call, 19.beats.send-2:second-call, 19.beats.send-2:f0b967a0fa, 19.beats.send-2:spirit-rises, 19.beats.send-2:farewell, 19.beats.send-2:f3af886f0b.
- 콘티/shot·beat: D1 두 차례 부름 동안 한 구도·환경 유지 → 세 번째의 침묵과 실제 응답/떠나는 혼 → 담허가 실제 위치에서 기다리는 자세, 카메라 정지 후 조작.
- 상태/종료: send-2만. 대사 gate; 실제 퇴장 전 장면 스킵으로 상태 누락 금지. 공통 P/C·읽기·skip/복귀 계약 적용.
- 의존성/검수: 세로 전신/혼·등, 과장된 발광·슬로모션 금지.

### 19-3a · B · 아무도 이름을 모르는 혼
- 발동: separate-3, 실제 조건 완료/최초 1회(19는 각 이벤트 ID별). T3 L0, 실제 이름 없는 혼/소단/휘겸. 필수 사건은 기존 진행에 종속, 15-1은 선택.
- 목표 시간: 10~30초 시각/읽기 병행; 조회 row 6개(variant 양쪽 합산 시 실제 선택만), 모의 읽기 약 18초. 별도 고정 대기 아님.
- 원문: beats:separate-3; 19.beats.separate-3:89b2f7818a, 19.beats.separate-3:no-answer, 19.beats.separate-3:waiting, 19.beats.separate-3:asking, 19.beats.separate-3:cannot-remember, 19.beats.separate-3:19ba8f1e3d.
- 콘티/shot·beat: D0 주위 실제 가족들 사이 누구도 다가오지 않는 여백 → D1 소단과 혼, 휘겸이 실제 가능한 경로에서 빈 그릇 쪽으로 1~2걸음 또는 합법 근접 경계 → 실제 대사.
- 상태/종료: separate-3만, 자유 순서. 휘겸이 멀면 안전한 실제 경계 재검토, 복제/텔레포트 금지. 공통 P/C·읽기·skip/복귀 계약 적용.
- 의존성/검수: 빈 그릇/실제 혼, 실제 시선과 공간 여백.

### 19-3b · C · 여기는 내가 보고 있겠소
- 발동: send-3, 실제 조건 완료/최초 1회(19는 각 이벤트 ID별). T3 L0. 필수 사건은 기존 진행에 종속, 15-1은 선택.
- 목표 시간: 30~90초 시각/읽기 병행, 내용 우선; 조회 row 5개(variant 양쪽 합산 시 실제 선택만), 모의 읽기 약 13초. 별도 고정 대기 아님.
- 원문: beats:send-3; 19.beats.send-3:permission, 19.beats.send-3:stay, 19.beats.send-3:guide, 19.beats.send-3:keeps-place, 19.beats.send-3:2f2db46760.
- 콘티/shot·beat: D1 휘겸의 정지 자세와 소단이 혼을 인도하는 기존 상태 → 실제 퇴장 경로를 D0로 짧게 따라가고 빈 그릇 앞에 남은 휘겸/소단. 침묵 후 조작.
- 상태/종료: send-3만, 다른 두 혼의 진행 상태 유지. 세 명 모두 끝났는지는 실제 owner. 공통 P/C·읽기·skip/복귀 계약 적용.
- 의존성/검수: 실제 혼 퇴장/그릇 소리, 자막 대기 중 동작 반복 금지.

### 19-4 · C · 아직 길을 찾지 못한 혼들
- 발동: old-soul, 실제 조건 완료/최초 1회(19는 각 이벤트 ID별). S L0, 안착 종/받침 표식, 소단·담허·휘겸·설오 실제 위치. 필수 사건은 기존 진행에 종속, 15-1은 선택.
- 목표 시간: 30~90초 시각/읽기 병행, 내용 우선; 조회 row 13개(variant 양쪽 합산 시 실제 선택만), 모의 읽기 약 53초. 별도 고정 대기 아님.
- 원문: beats:old-soul|outro; 19.beats.old-soul:wrong-direction, 19.beats.old-soul:bda9659861, 19.beats.old-soul:warning, 19.beats.old-soul:wrong-door, 19.beats.old-soul:no-door, 19.beats.old-soul:older-than-transfer, 19.beats.old-soul:cannot-release, 19.beats.old-soul:20ded77694, 19.beats.old-soul:e6d6f1feb1, 19.beats.old-soul:5be1e43587, 19.beats.old-soul:unresolved-promise, 19.outro:2cb7fc2f7f, 19.outro:1156a47bba.
- 콘티/shot·beat: D0 안착 종·천도진과 실제 남은 혼 → D1 손이 향하는 방향과 몸이 밀리는 반대 방향의 실제 원본 상태(비전투·한정 효과), 빈 암벽을 보여 줌 → 동일 사선 받침 표식/기록 UI, 저문골·왕실 봉인·무명사 → 소단의 미해결 약속, 적막. outro는 실제 완료 뒤만.
- 상태/종료: 세 send 실제 완료 후만. 오래된 혼을 구한 것처럼 표시 금지. 신규 전투·턴·시간제한 0, 원인 설명 금지. 공통 P/C·읽기·skip/복귀 계약 적용.
- 의존성/검수: B10 받침/표식, 기존 old-soul 실제 모델/VFX, 세로 관계/기록 구도. 현행 이야기 범위 보존.

### 20-1 · B · 다시 걷는 가족
- 발동: escort, 실제 조건 완료/최초 1회(19는 각 이벤트 ID별). C L1, 실제 convoy-gilchan/convoy-mason/호송. 필수 사건은 기존 진행에 종속, 15-1은 선택.
- 목표 시간: 10~30초 시각/읽기 병행; 조회 row 2개(variant 양쪽 합산 시 실제 선택만), 모의 읽기 약 8초. 별도 고정 대기 아님.
- 원문: beats:escort; 20.beats.escort:94d4fdaa59, 20.beats.escort:a5fcf50bda.
- 콘티/shot·beat: D0 기존 출발 시점의 주민과 길 → D1 실제 짐 전달/부축 자세, 길찬·석공의 관계 → 실제 행렬이 움직이기 시작하면 짧게 추적 후 플레이.
- 상태/종료: escort actual owner, 출발/짐 소유 정확히 한 번. 자동 호송 금지. 공통 P/C·읽기·skip/복귀 계약 적용.
- 의존성/검수: 기존 가족 배우/짐·grip; 연출과 convoy path 일치.

### 20-2 · B · 중간 쉼터
- 발동: escort-mid, 실제 조건 완료/최초 1회(19는 각 이벤트 ID별). E L3 쉼터, 실제 도착 주민/가까운 보호자. 필수 사건은 기존 진행에 종속, 15-1은 선택.
- 목표 시간: 10~30초 시각/읽기 병행; 조회 row 2개(variant 양쪽 합산 시 실제 선택만), 모의 읽기 약 7초. 별도 고정 대기 아님.
- 원문: beats:escort-mid; 20.beats.escort-mid:4eda6149ea, 20.beats.escort-mid:68bd626048.
- 콘티/shot·beat: D0 행렬 실제 도착 및 멈춤 → D1 몸을 낮추고 발/보따리 살피기(접지·도구/실제 pose) → D0 앞뒤 위협 방향, 기존 hold-convoy 4회 방어로 복귀.
- 상태/종료: escort-mid 실제 도착만. hold/증원·회복/부축은 기존 owner, 보호 성공 사전 연출 금지. 공통 P/C·읽기·skip/복귀 계약 적용.
- 의존성/검수: 쉼터/짐/좌석, NPC pose; hold-convoy 완료는 기존 전장 대사.

### 20-3 · C · 다시 하늘 아래
- 발동: escape / victory, 실제 조건 완료/최초 1회(19는 각 이벤트 ID별). K L6, 살아 있는 실제 convoy/네 동행. 필수 사건은 기존 진행에 종속, 15-1은 선택.
- 목표 시간: 30~90초 시각/읽기 병행, 내용 우선; 조회 row 9개(variant 양쪽 합산 시 실제 선택만), 모의 읽기 약 48초. 별도 고정 대기 아님.
- 원문: outro; 20.outro:5f2e16e77d, 20.outro:time-changed-world, 20.outro:time-still-family, 20.outro:6091d851ef, 20.outro:3d04b3242c, 20.outro:74fef36156, 20.outro:57e60532a3, 20.outro:0a4ac59835, 20.outro:1cb7a1b2a9.
- 콘티/shot·beat: D0 입구 안 어둠에서 바깥 자연광으로 실제 행렬이 나오는 구도 → D1 같은 사선에서 길찬이 아버지 팔을 받치고 오래된 나무를 바라보는 관계(실제 접근 가능 시) → D0 바깥 나루 방향·네 동행의 다음 결정, 천천히 음악/환경 전환. 실제 원문 전부 읽고 기존 정산.
- 상태/종료: escape와 victory 이후만, 기존 호송 성공/생존/다음 장 해금. 칠십 년과 열흘의 결과, 저문골/왕실 봉인·화살 소실 단서 보존. 새로운 3막 지도 필요 없음. 공통 P/C·읽기·skip/복귀 계약 적용.
- 의존성/검수: 자연광/나루·나무 실루엣, 실제 배우 위치. 멀리 있으면 실제 안전한 만남 경계 검토, 완료 후 정산.

## 3. 검수 우선순위
P0 13-1 route A/B/고저, 14-2a/b 주민 실제 위치, 15-1 wet/dry와 가림, 16-1/3/4 석불 공개·증언·시간 차, 17-2 실제 수리, 18-1~5 실제 위치/단발 이상/동적 안착/비살상, 19 분리·send 3쌍 및 미해결 혼, 20-3 actual convoy/귀환. 1막 Direction처럼 모든 장면을 실제 영상에서 연출 재검토. 모션·대사·컷 전환·배우 실제 위치·세로 가독성·복귀와 상태/기록을 검수하고 필요시 사용자 판단이 필요한 연출 경계/소품을 따로 기록. 신규 원문 수정 또는 실제 게임플레이 목표 변경은 이 문서의 승인 범위가 아니다.
