# 1막 06~10장 실시간 인게임 컷신 상세 카드

> **제작용 최신 연출 지시:** [MAP-CS Direction v1.1](ACT1_CUTSCENE_DIRECTION_REVIEW.ko.md)의 동일 scene ID별 수정안을 먼저 적용한다. 이 문서의 trigger, 기존 rowId/배우/앵커, 실제 상태 및 저장·스킵 계약은 유지한다. 아래 원안의 shot 설명·타임라인은 사건 및 대사 순서 참고용이며, 저각/반신/손·얼굴 근접·화자별 카메라 전환·고정 visual 초수는 v1.1의 D0/D1/D2 사선 구도와 읽기/동작 gate로 **대체**한다. 카메라를 2:1 사선 전술 뷰에서 벗어나게 하는 별도 지시로 해석하지 않는다.

상위 계약: [ACT1_CUTSCENE_IMPLEMENTATION_PLAN.ko.md](ACT1_CUTSCENE_IMPLEMENTATION_PLAN.ko.md), [컷신 SOP](../WORLD_3D_CUTSCENE_SOP.ko.md). 기준 2026-12-01 master 2f7886317. 기존 [MAP-2 04~10](ACT1_04_10_MAP2_DETAIL.ko.md), [MAP-3 04~10](ACT1_04_10_MAP3_REPORT.ko.md), [01~05 컷신](ACT1_01_05_CUTSCENE_DETAIL.ko.md). **기획 전용.** S/O/E/I/A와 P/C 표기·타이밍·카메라 단위는 상위 계약 §3. 기존 narrative-current.json/활성 story resolver와 실제 이벤트가 정본이며, 본 카드는 대사나 목표를 추가하지 않는다. scene ID 접두사 act1.cs. 각 카드의 trigger/once/안전 경계/시점 복귀/저장·skip은 상위 계약을 상속한다. 08~10의 C 동작은 실제 owner가 담당, Director는 병행 연출만 수행한다.

## 06 끊어진 나무다리 — 높은 곳의 사격과 낮은 곳의 구조

C objective L0, E/F 파손 교량 L4=6m, I/J 정상 교량 L0, H 교각귀 L1, L 출구. 실제 호송로 C–I–J–T–H–K–L; objective 운반대/ally-ropeguard, p-archer/p-mage/p-knight가 처음 모두 조작 가능한 장이다. 접근→실제 rescued→호송, 교각귀 처치와 운반대 생존·출구 도착이 필요. 고지를 보여 주되 끊어진 상판을 건널 수 있다고 암시하지 않는다.

### 06-1 / B / 아래에 남은 부상자 / 20~26초
- **발동**: 최초 입장, S6[0..5] 실제 story와 stage-ready. 이후 objective 접촉/hs.rescued와 midboss-stage6-seen은 원래 조건에서만, HUD cue(또는 1~2초 현장 카메라 주목) 유지. 입장 연출에서 실제 구조 성공을 미리 처리하지 않는다.
- **배우**: 설오, 담허, 휘겸 실제 시작점; C의 objective(field_stretcher)와 실제 ropeguard; H의 midboss-stage6(pier_warden)는 실제 시야에 있을 때만. 들것에 부상자 모델/천이 없으면 A-CS03 기존 carrier 모델 연결 검토, 새 서사 NPC/HP 없는 가짜 군중 금지.
- **샷**: (1) E 0~5초, 상류에서 파손 교량 E/F의 높은 단절과 아래 I/J 교량/운반대를 한 공간으로 제시. 실제 두 교량이 한 화면에 안 들어오면 높은 상판→아래길 hard cut. S6[0] 위험 설명. (2) O/M 5~10초, C의 들것·흰 천/밧줄, 실제 동료가 몸을 낮춰 들것을 살핌(M08), 들것을 이미 들어 움직이지 않음. S6[1..2] 부상자와 붉은 실/현장 상황의 기존 대사. (3) M/S 10~17초, 휘겸 실제 발점에서 낮은 Guard/지시(M04), 설오 M02·담허 M03 반응. S6[3..4] 내려가야 함과 역할 분담; 세 배우가 멀면 별도 중경. (4) E/R 17~23초, 실제 경로의 H 교각귀 쪽 굴곡/엄호 가능 고지. H가 가려져 있으면 바위·기둥의 위험한 방향까지만. S6[5]. 전술 카메라 복귀, 이동 지시만.
- **연출**: 계곡 물/목재·밧줄의 낮은 소리, 차가운 바위와 흰 붕대 대비. 절벽 아래 camera near plane과 상판 가림 검사, 고지와 저지 둘 다 읽히게. 세로는 파손 상판→아래 안전 경로 컷.
- **상태**: rescued=false 유지(입장 시), objective 실제 위치·HP·convoy index, 교각귀 state 변경 없음. 실제 접근과 convoy가 시작된 후 C의 시각/효과는 실제 flag를 따라간다.
- **수락**: 휘겸 첫 조작 가능 확인, 컷신 후 C 접근 없이 호송 시작하지 않음, 파손 고교량과 정상 하교량 실제 support, 보스 발견 이벤트 중복 금지.

### 06-2 / B / 사람을 구하고 나아갈 방향 / 16~23초
- **발동**: 기존 victory 성립(실제 rescued, objective alive, exit 및 midboss 조건 충족) 후 O6[0..5]. 최초 1회. 
- **샷**: (1) M/O 0~5초, L에 실제 도착한 들것과 생존 호위. 들것의 실제 정지 자세, ropeguard가 가까이 있으면 밧줄을 놓고 숨을 고르는 P gesture(M05/M08), 없으면 들것만. O6[0]. (2) M/S 5~12초, O6[1..3] 돌당골/실의 방향/남은 주민에 대한 말. 설오가 무기를 낮추고 담허가 실제 방향을 확인. 휘겸은 이미 플레이어블; 새 join 애니/보상 금지. (3) M/E 12~19초, O6[4..5] 혼에 들린 사람도 살아 있다는 경고 및 앞으로 가겠다는 결심. 휘겸의 짧은 nod와 검 낮춤, 다음 길목의 실제 방향을 보여주고 정산.
- **음향**: 바람·천·나무채의 소리 후 조금 가라앉은 환경. 부상자 구출을 승리 포즈나 과장된 BGM으로 소비하지 않음.
- **상태/QA**: convoy 및 boss 결과, party XP/HP/장비, survivor IDs 보존. hero가 엄호 고지에 남았으면 crosscut. 생존 조건 실패하면 미발동. 7장 출발은 기존 전환에서만.

## 07 돌당골 — 세 사람의 서로 다른 증언

C L2(덕수 resident-1), M L3(월이 resident-2), G L5(칠복 resident-3). 실제 차단병 2/3/2. 각각 실제 전투/상호작용 조건으로 구조; 특정 순서나 담허의 물리적 근접을 새로 요구하지 않음. S7[0..5] 입장 스토리에서 “사람을 죽이지 말고 구해야 한다”와 방법을 설명하되 컷신으로 다시 중복 재생하지 않음. 3회 rescue는 아래 공용 scene template을 변주하는 **3개 카드**. 정상 outcome은 세 주민 생존 구조 및 기존 적 행동 종료 안정화 이후. 어느 사람이라도 사망한 실패 상태에서는 성공 장면을 생성하지 않는다.

### 공용 RESCUE 구조 계약 (07-1/2/3)
- **발동**: 해당 resident 실제 성공 interaction/owner의 rescued 전환 및 기존 대사 큐. 차단병이 남거나 접근 실패/사망이면 발동 X. resident ID별 once, 순서 무관. 이미 구조한 주민이 재진입/저장 복원된 경우 재연 X. 실제 actor는 당시 activeActor, 설오/담허/휘겸 중 누구든.
- **배우/모션**: 주민 현재 실제 발점 + 해당 구조자. 손 접촉은 실제 수평 거리·고도·충돌과 socket 일치할 때만(M06); 떨어져 있으면 주민의 긴장 해소/실·진 효과와 구조자의 제자리 gesture 분리 샷. 담허가 다른 층에 있으면 담허가 와서 술법을 거는 장면 금지. 기존 owner가 실제 피해/혼 해제/구조 flag를 커밋했을 때만 해방 연출.
- **공통 비트**: (1) 0~4초, M 주민의 제자리 긴장 자세와 실제 구조자 시선. row ID interaction.rescue.{주민}:02665d49d4, activeActor별 원래 문구: 설오 “제 손 잡으십시오. 몸 가누실 때까지만 붙들겠습니다.”, 담허 “혼을 떼겠네. 손에 힘을 조금 빼보게.”, 휘겸 “내가 받치겠소. 천천히 몸을 일으키시오.” (2) 4~8초, O/M 주민에 감긴 혼/실의 기존 상태 변화, VFX는 짧게 흩어지거나 받이진 방향으로 실제 state 기반 잔향. 주민 발점/HP를 변경하지 않고 M06 이완 자세. (3) 8~15초, M 주민이 실제 testimony 행을 전달. (4) 첫 구조자일 때만 추가 5~7초: 기존 firstDisclosure 행(동적 실제 주민 speaker, ID는 interaction.rescue.덕수:92186c43e3이라도 고정 덕수로 표시 금지) “방울 든 소단이가 맨 줄이에요. 우리 살리려고요.” + :07459b6a40 설오 “무사하시다고 전하겠습니다.” 기존 hs.flags['story:sodan-known'] owner/큐가 처리; 설오가 떨어져 있으면 separate shot. 이후 각 주민의 고유 증언만.
- **음향**: 가까운 낮은 숨/옷자락, 실의 장력 해소 짧은 공통 SFX. 사람 목소리를 괴물 울음으로 대체하지 않는다. 05의 방울을 반복해 재생하기보다 언어적 단서를 남김. VFX 피해나 새 projectile 0.
- **상태**: actual rescued flag 및 기존 NPC 상태/대사만. player 위치/energy/turn·다른 주민·경비병 HP/위치 불변. 컷신은 보호 면역을 주지 않음. 3명 이후도 기존 안정화/승리 체크가 필요. 공용 asset A-CS04, M05/M06, 실제 civilian model 검수.
- **QA**: 서로 다른 구조 순서 최소 2개(덕수 먼저/월이 또는 칠복 먼저), 각 구조자와 먼 담허 변형, 실패 접근, 원래 파동과 저장/skip의 firstDisclosure 한 번, 세 주민의 서로 다른 고유 증언. outcome O7[0..4]는 원래 승리 시의 대사로 처리, 구조 컷신에 끌어오지 않음.

### 07-1 / B / 덕수 — 스스로 해칠까 두려웠던 사람 / 15~22초
- **장소**: C 실제 resident-1 L2, 마을 길/민가와 가까운 두 경비. M 카메라를 C 바위턱·마당의 안전한 쪽에서 3/4, 손·상체와 실제 구조자를 포함. 지면에 억지로 눕히거나 생존 주민의 자세를 사망 상태로 바꾸지 않음.
- **연기·고유 비트**: 덕수의 팔/손 힘이 빠져 손을 바라봄→구조자와 시선. testimony row interaction.rescue.덕수:f39008dd0b “내 손이 집사람한테 갔소. 소단이가 떼어놓고 날 묶었지.” 가족을 해칠 뻔한 기억에 목소리를 낮추고, 같은 현장을 다시 연기하지 않는다. 첫 구조인 경우 firstDisclosure, 아니면 짧은 안도/무거운 침묵.
- **환경/전환**: 소박한 집·실이 있던 자리를 프레임에 남기고 전술 시점. 가족 NPC를 새 생성하거나 묶기 재현 금지.

### 07-2 / B / 월이 — 아이를 먼저 내보낸 사람 / 15~22초
- **장소**: M 실제 resident-2 L3, 세 경비와의 공간, 주거/마당. 카메라 3/4에서 월이와 뒤의 실제 탈출길 방향을 잡음. 주민을 설오에게 이동시키지 않음.
- **연기·고유 비트**: 팔을 움켜쥐고 있다 풀면서 출구 쪽을 바라봄(M05/M06). testimony interaction.rescue.월이:5e95d45665 “아이부터 내보내줬어요. 내가 정신 차릴 때까지 곁에 있었고요.” 아이가 화면에 실제 없다면 그 방향에 실루엣조차 합성하지 않음. 첫 구조 시 동일 firstDisclosure. 
- **환경/전환**: 문턱·주거의 일상 물건, 바람/옷소리. 모델 medium이 사람 역할로 부적합하면 공용 civilian skin/rig 보완; 사격 가능한 주민 모델의 전투 Cast/Attack을 위로 동작으로 사용 금지.

### 07-3 / B / 칠복 — 다른 이들이 포기한 사람 / 15~22초
- **장소**: G actual resident-3 L5, 두 차단병과 높이차, 아래 마을의 지붕이 실제 보이면 뒤에 둔다. 같은 발점의 중경, cliff edge 카메라 clearance.
- **연기·고유 비트**: 몸을 움츠리다 조심스럽게 몸을 바로 세우며 구조자를 바라봄. testimony interaction.rescue.칠복:6e0b9daa23 “날 죽여야 한다는 사람들도 말렸소. 자기가 붙잡겠다고.” 다른 주민의 증언을 반복하지 않는다. 첫 구조 시 동일 firstDisclosure. M01/M06; 다른 층의 주민을 억지로 내려오게 하지 않음.
- **환경/전환**: 아래쪽 지붕/길과 가느다란 실의 P 잔향. 세 번째 구조라면 3/3 실제 HUD와 원래 안정화 전투로 복귀, victory 컷신 앞당기지 않는다.

## 08 돌아오는 빈 상여 — 공간과 상태가 달라지는 교전

F L4=6m의 boss(empty_bier), D/E측과 M측의 실제 두 결박 actor bier-knot-0/1(knotWest/knotEast 매핑은 실행 시 actual IDs 조회), 중앙 하강 F→G→H→I(L4→3→2→1), 보고 실제 하강 route 약 71.52m. stage8-bier.js에 이미 상태·이동 연출 owner가 있다. 장부/정상 상여(02)와 달리 홍만의 혼이라고 확정하지 않는다. 두 결박 파괴 + boss 처치가 목표. 보스를 먼저 제압하면 하강은 없을 수 있다.

### 08-1 / B / 주인을 잃은 틀 / 18~24초
- **발동**: 최초 입장 S8[0..5]. boss 실제 초기 위치 F, 결박 intact. 이후 save에서 이미 하강·파괴/처치가 진행된 상태라면 새로 시작 상태를 만들지 않음.
- **샷**: (1) O/R 0~5초, 02의 정상 상여 실루엣과 닮은 나무채/덮개/빈 틀, 08의 실제 empty_bier 모델 F. 카메라가 F의 실제 사면 아래에서 기울어 보되 물체에 밀착하지 않음. 결박에 의해 제약된 실제 위치, M11 미세 준비/Idle, 결박 끊기기 전 이동 금지. S8[0..1] “홍만 어르신의 상여”라는 인식과 그 혼은 아니라는 판단. (2) M 5~11초, 설오가 활을 내리고 잠시 상여를 바라보다 경계, 담허/휘겸 actual shot. S8[2..3] 지금 무엇에 들렸는지 단정 못함. (3) E 11~18초, 실제 두 결박 위치를 각각 짧게 보여 주며 실의 연결(A-CS04); 거리/지형으로 동시에 안 보이면 양쪽 hard cut. S8[4..5] 결박과 본체에 대한 전술 설명. (4) E/M 18~22초, F 아래 굽은 길까지 보여 주되 boss 하강을 사전 재생하지 않음. 전술 HUD 복귀.
- **연출**: 02의 정상 운구에서 쓰던 나무/천의 음색을 긴장감 있게 변주. 비어 있는 틀, 바람, 낮은 마찰음. 얼굴 없는 boss를 무조건 크게 울리거나 인간 혼의 모습을 새로 그리지 않음.
- **상태**: 입장 대사 외 그대로. 결박 HP·boss HP/position·status anchored 유지. 목표 마커와 사격 가능 위치 불변. 
- **수락**: 두 결박 실제 ID/지점 일치, 같은 실루엣(02/08), 플레이 시작 전 자동 파괴/하강 X.

### 08-M / B(기존 C 이동 연출 보강) / 결박이 풀리고 상여가 내려온다 / 18~28초 대표 관람, 실제 C 이동 종료까지 가변
- **발동**: 기존 stage8-bier.js가 두 결박 broken 및 boss alive를 확인하고 anchored→announced. 기존 경고를 먼저 제공하고 플레이어가 대응할 실제 행동 기회/다음 안전한 경계를 반드시 거친다. owner가 진로 점유·위험 검사 후 이동을 시작할 때에만 Director가 tracking. 두 결박 중 하나, boss dead, 점유로 이동 실패인 경우 카드 미실행. HUD 경고 중 컷신 잠금으로 행동 기회를 빼앗지 않음. 
- **배우/공간**: actual boss ID, 실제 owner path/waypoints F→G→H→I, 실제 지형 support/sweep. 기존 registered staging scene의 movement step ID/flags/저장 restore를 유지. 71.52m는 보고 경로 실측, 샷은 actual progress normalized t=0~1에 묶는다.
- **샷**: (1) O/R t=0~0.12, 끊긴 결박 끝→F의 빈 틀. 기존 owner 소유 VFX와 P-only 실의 잔진동, 첫 2~3초. (2) T t=0.12~0.50, F→G 방향 사면을 가로질러 actual boss를 3/4 추적. M11 actual locomotion/stride, 나무채·몸체의 작은 흔들림. 길 너머로 player가 실제 관측할 수 있는 공간 관계; 바위에 막히면 반대쪽 safe camera로 컷. (3) E/T t=0.50~0.85, H의 높은 옆쪽에서 마지막 하강로와 I 전장을 제시. 적/영웅은 실제 발점과 현 상태. 전투 중 이동하는 P 대역 없음. (4) E/M t=0.85~1, owner 도착 시 I의 실제 support에서 boss가 멈춘 결과, 다음 사격/대응 위치를 읽히게 프레이밍; 원래 HUD로 복귀.
- **시간**: 이동 길이/기존 owner의 실제 speed가 정본이다. 18~28초를 달성하려고 actor를 텔레포트·고속 이동시키지 않는다. 긴 이동은 2~3개 카메라 컷과 기존 가속/skip 정책을 사용하며 전체 C 경로 검사는 생략하지 않음. 
- **대사/음향**: 실제 기존 이동 경고/scene row만. 새 “상여가 이렇게 이동한다” 대사나 전술 조작 중 설명 추가 금지. 경고는 움직이기 전에, 이동 중 나무의 삐걱임·사면 긁힘·먼 잔향; 실제 boss hit/impact와 중복 금지.
- **상태/skip**: C 이동 실제 actor pose/step 저장과 기존 swept checks 그대로. 진로가 막혀 owner가 취소/중단하면 Director도 종료하고 정상 플레이에 반환, 현재 위치/flags/기록 보존. skip은 기존 owner의 검증된 skip path로만, 새 위치 직접 쓰기 금지. boss 먼저 처치되거나 alive 조건이 깨진 경로는 정상적으로 08-2로. 
- **수락**: both-broken & alive, one-broken, boss-first, 실제 blocking actor/terrain, 경고 이후 player opportunity, 정상/skip/reload/중단 및 실제 도착/지지면 검사. scene 도중 turn/action/HP/새 spawn 불변(기존 owner 예외만).

### 08-2 / B / 빈 상여에 남아 있던 것 / 16~23초
- **발동**: 기존 victory, 두 결박 파괴와 boss dead. 원래 settlement 판본을 따른다(현 narrative revision의 bierboss settlement 0, 구판 동작 유지). 최초 O8[0..3].
- **샷**: (1) O/M 0~4초, 실제 boss가 마지막으로 쓰러졌던 현재 장소(I 또는 F/다른 실제 위치). death가 이미 일어났으면 정지/파괴 결과만 촬영, 재생성/새 HP 변경 금지. (2) M 4~10초, O8[0..1] 설오·담허의 판단. 주민의 귀로와 팽팽한 실. A-CS04 한쪽 실은 느슨, 다른 쪽은 긴장, 05와 동일 시각 문법. (3) M/S 10~16초, O8[2..3] 세 동행이 소단을 찾아야 함. 휘겸의 고개/검 낮춤, 담허 지팡이를 짚음. (4) E 16~20초, 다음 실제 길목, 원래 정산.
- **음향**: 빈 상여 목재가 잦아들고 실제 환경 회복. 혼의 이동 원인이나 소단 책임을 새 VFX로 확정하지 않는다.
- **수락**: 이동 생략 승리와 이동 후 승리, death 효과 중복 없음, 두 결박 상태, 기존 O8/일지 보존.

## 09 바람 없는 마당 — 적도 동료도 아닌 소단

E/I L4(두 받이진), G L5(npc-sodan), H L6 사당, C L1 우물. 09 wind=0. 09/10 실제 공통 prop 279 및 제어 영역 18 일치 기록. 09의 시선 방향/나무·실·사당 위치가 10의 시작에서 자연스럽게 이어져야 한다. 최초 입장 S9는 기존 안내와 환경 소개 유지, 소단을 미리 reveal하지 않음. 두 받이진 순서 자유.

### 09-1 / B / 첫 받이진이 밝아지면 / 20~28초
- **발동**: 실제 첫 receiver interaction 성공(어느 쪽이든), receiver count=1, 기존 act1-sodan-first-receiver-v1 scene owner가 발동. story-staging hidden actor의 reveal 동작을 존중. 두 번째 진의 interaction.receiver.second는 기존 대사/HUD 또는 짧은 pose만; 첫 컷신 반복 금지. 첫 진 일반 interaction.receiver.first 대사가 staging entrance로 억제되는 실제 계약 유지.
- **배우/공간**: 성공한 실제 receiver-west/E 또는 receiver-east/I 및 실제 소유자, npc-sodan hidden에서 동일 ID로 reveal, G L5와 사당 문간. 기존 move destination anchor sodan/dx:-76(legacy)를 actual map/support 기준 변환, 원래 이동 명세/검증을 보존. 임의 새 발점 금지.
- **샷**: (1) O/M 0~4초, 실제 첫 받이진을 화면 하부에서 위로, 진이 활성화된 상태와 기존 fx. 짧은 소단 방울 한 번(기존 staging sound owner). wind=0이므로 주변 깃발/수관은 거의 멈춰 있고 실만 낮게 긴장. (2) R 4~9초, 진에서 사당 문간/실 방향으로 카메라를 돌리거나 cut. 기존 reveal이 실행되는 순간 **동일 npc-sodan**을 처음 보이게 함. M09 손/몸통에 당겨진 실, 실제 C 보행(M01 Walk+upper-body hold). 실을 완전히 놓지 않으며 얼굴 클로즈업보다 양팔·실과 문간을 함께. (3) M 9~16초, 소단의 실제 위치에서 E(9.sodan-first-receiver)[0..2] sodan-first-receiver.turn-0~2, “뭐 하시는 거예요? …”라는 기존 질문과 상황 확인. 성공한 receiver가 E든 I든 소단의 시선은 실제 진 방향. (4) S/M 16~24초, 동일 scene[3..5] 동행의 대답, 소단의 불신·당부. 설오/담허가 실제 멀면 교차 컷. 소단의 손 grip이 느슨해졌다 다시 긴장, M09. 진 하나의 밝기/실 장력 변화만 보여주고 둘 다 켜지지 않게.
- **음향**: 첫 등장 전 정적→짧은 작은 방울→대사. 과장된 인트로 음악/소단 영입 테마 금지. 두 진과 신수의 거리·각도를 10장과 공유하는 shot axis. 세로는 진→소단의 위치를 시간 컷, 풍경 가림 검사.
- **상태**: 첫 receiver 실제 flag/owner reveal 및 canonical move만 변화. 두 번째 진/승리/협력 없음. 기존 reveal/move 실패 시 owner가 안전하게 완료/회복하도록 하고 같은 actor를 새로 spawn하지 않는다. 
- **수락**: 서진 먼저/동진 먼저, first reveal exactly once, actor hidden→visible 동일 ID, 2개 receivers count/HP/위치, no-wind, 정상/skip/reload. 10장 boss ID는 다음 장의 실제 actor이며 09에서 전환하지 않는다.

### 09-2 / C / 진을 두었는데도 놓을 수 없는 사람 / 35~45초
- **발동**: 실제 둘째 진 활성 + 기존 victory/outcome. 기존 interaction.receiver.second 두 행과 O9[0..6]는 실제 owner 순서대로 소비. 이미 읽은 상호작용 대사 중복 금지. act1-sodan-upper-yard-departure-v1 outcome after dialogue 기존 C move와 합성. 구판/이미 departure 완료된 save는 freshOnly 조건 존중.
- **샷**: (1) E/O 0~6초, E/I 두 받이진과 소단 G, 실제 둘 다 활성화. 05에서 느슨해진 실과 다른 곳으로 몰린 장력의 구조를 되짚는다. O9[0] 담허. 실의 두 갈래로 실제 state에 맞게 낮은 혼의 흐름. (2) M/S 6~14초, O9[1..2] 소단의 손목 당김이 줄었으나 놓을 수 없음, 설오 반응. M09 손/팔 긴장 및 숨. (3) M 14~25초, O9[3..4] 폭포 뒤 주박목을 끊은 것이 이쪽 부담을 악화시켰다는 말, 담허가 책임 인정. 소단의 움츠림·상체 방향만, 화난 공격/피해 없음. (4) M/S 25~32초, O9[5..6] 접근 거부와 약속. M02 활 낮춤, 담허 M03 작은 nod; 소단은 계속 손에 실. 서로 다른 높이에서는 교차 컷, 사실상 대화에 필요한 시선은 유지. (5) T/E 32~40초 이후, 기존 departure owner의 실제 경로를 따라 npc-sodan이 upper-yard/exit 방향으로 물러남(기존 exit/dx:120 legacy 해석은 actual route). 실제 C 이동을 좁은 문/바위/경사로 검사, 카메라는 그녀 뒤나 옆으로 추적, 영웅은 원위치. 실의 방향과 나무 쪽 시선을 남기고 10장의 같은 장소로 이어지는 프레이밍.
- **감정/연출**: 단순 오해 해소가 아님. 소단은 진으로 부담이 줄었지만 사람들을 아직 믿지 못한다. 담허가 한 잘못을 숨기지 않고 설오가 공격 대신 약속을 한다. wind=0, 아주 작은 실의 진동과 방울 잔향, 긴 음향 과장 금지.
- **상태**: actual victory, receiver flags, npc-sodan 기존 departure actual pose/flags만. 10장 적대 상태나 outer binding을 이 장면에서 미리 변경하지 않는다. skip/reload에서도 owner 이동/안전 경계, 이미 진 활성 2와 대사 기록 동등.
- **수락**: 09→10 같은 나무/실/진 위치를 연속 화면 비교, 양 진 순서, 소단 실제 reveal/이동, 완료 이전의 승리 금지. canonical departure 경로 실패는 원래 owner 회복 또는 blocker로 보고, 강제 순간이동 금지.

## 10 소단 — 놓지 못한 밤

C 우물 쪽 세 영웅 start, E/I 두 받이진(이미 활성 상태), G ritual L5=7.5m(실제 증거 좌표 42.24,24.64,7.5m), T outer sodan-binding L3, H L6, U 동쪽 전각, X 동쪽 외문 L1(실제 진입 증거 107.756,65.451,1.5m). 현재 10 TMJ 본문 직접 파싱은 크기 제한, 10-motion/mission-control 및 실제 owner 코드에 근거, 제작 시 compiled anchor 재조회. 두 받이진과 중심 줄은 절대 공격 목표로 만들지 않는다. 소단 boss는 외곽 주박 해제 후 먼저 협력 대화, 그 다음 실제 rush 성공 뒤 동일 actor side2. 6회 보호 및 네 명 실제 외문 도착이 엔딩 전제. 컷신을 **전투 전 / 수락 / 실제 외부 증원 / 의식 완료 / 안전 철수** 다섯 경계로 분리. 장별 서사의 정점이지만 실제 플레이 사이사이에 배치.

### 10-1 / B / 가운데 줄은 건드리지 마요 / 20~28초
- **발동**: 최초 입장 S10[0..5], sodanBinding=bound, boss actual side1, two receivers ready. 진행 중 저장에서 이미 accepted/converted이면 옛 bound 연출 재생 X. 
- **배우/공간**: p-archer/p-mage/p-knight C, actual boss 소단 G, T outer binding, E/I 진. 09 마지막 시선축 계승. 
- **샷**: (1) E 0~5초, C 쪽에서 G 신수/실과 E/I 진 관계, 외곽 주박 방향. 09보다 넓은 실제 맵을 보여 주되 X의 퇴로를 스포일러식 미리 설명하지 않는다. (2) M/O 5~12초, G 소단이 두 손/팔에 부담을 받아 중심 실을 붙든 상태 M09. O 카메라는 손뿐 아니라 몸·나무/줄 부착점 포함. S10[0..2] 당부/주박에 대한 말, 설오의 약속. Sodan Ward 공격 애니/실제 projectile를 임의 발생시키지 않음. (3) M/S 12~19초, S10[3..4] 담허/휘겸 판단 및 외곽부터 걷어내자는 방향. 담허가 두 진 방향을 가리키고 설오의 활은 T 방향에만. (4) O/E 19~25초, T의 실제 공격 가능한 외곽 주박을 강조, 중심 G와 시각적으로 분리. S10[5]와 실제 HUD 목표 복귀.
- **연출**: 손에 감긴 얇은 적갈색 실, 낮은 긴장/미세 진동, 소단의 절박함은 손과 상체, 호흡으로. 09/10 동일 모델/재질과 시선축. 두 받이진 실제 상태. 
- **상태**: 기존 boss HP 보호/outer binding HP, receivers, 위치/턴 유지. 연출 때문에 중앙 줄이 깨지거나 소단이 먼저 공격/협력하지 않음. 
- **수락**: G/T target 판정 구별, 초기 outer binding HP 보존, 플레이어가 직접 파괴, 09 continuity.

### 10-2a / B / 손을 놓지 않은 채 제안을 받아들이다 / 20~26초
- **발동**: narrative-revision.js beforeCooperation의 실제 outer broken(bindingReady), 두 receivers, bound→offering 및 actorBoundary에서 기존 E(10.cooperation) 대사 큐가 생성되었을 때. 최초 scene. 전투 중 돌발 완료/리로드에서 아직 offering인 경우 기존 queue를 이어간다. accepted 상태이면 새 대사/scene 발동 X.
- **샷**: (1) O 0~4초, T 실제 outer binding의 해제 완료 상태. 추가 파괴/재생 없음. 중심 G 실은 그대로 긴장. (2) M/S 4~10초, G 소단 M09 grip 유지 및 숨 가다듬기. E(10.cooperation)[0..1] :f9b2614b68, :f9720e5524. 설오의 접근은 실제 현재 위치·P 시선으로, 담허의 설명은 실제 위치 shot. (3) E/O 10~18초, 두 진으로 분담하는 제안의 공간 관계. E[2..3] :97702a7f72, :ad2f9c380b. 대사에서 허용된 흐름만 실·진의 약한 P 잔향으로 보여주고 아직 혼 전량 해소/새 공격 없음. (4) M 18~24초, E[4] :71e595673a 소단 수락. 조심스런 고개/손의 긴장 변화, 여전히 중심 실 잡고 있음. 
- **상태**: 기존 finishStory가 offering→accepted 처리하도록 연결, 정상/skip 동일. **여기서는 sodanCoop=true, side2, HP 설정, spawn, hold count가 아직 발생하면 안 된다.** 다음 실제 rush가 실패하면 accepted로 남고 안전 경계에서 원래 재시도. 그 사이 원래 전투 규칙과 입력 상태로 복귀/기존 큐 소유권 존중.
- **연출**: 저음 잔향, 진의 약한 pulsing, 사람 숨. 실제 불신에서 조심스런 수락으로 바뀌지만 웃음·환호 없음. 
- **수락**: offering/accepted 시점 구분, skip/리로드와 spawn 실패 재시도, 외부 증원 전 side/turn/HP 불변. 동일 대사 및 완료 flag 중복 0.

### 10-2b / C / 원혼은 밖에서 밀려오고 있었다 / 32~45초
- **발동**: mission.js의 원래 C transition. accepted 및 ritual anchor 성공 resolve→첫 rush(app,0) **실제 성공**(원자적 8체, 서쪽 지상 4, 동쪽 비행 4)→sodanBreach 및 동일 boss channeler side2, fixed/queue 제거, coopHold=0, canonical HP .8 설정, binding protecting→기존 cooperationDefense 큐. 이 성공의 실제 경계에서만 컷신, 첫 8체가 아직 생성되지 않았다면 미발동. 
- **배우/공간**: 실제 생성된 west/east IDs/source, G boss(동일 모델/ID), 세 영웅 실제 위치, E/I 진, X east exit/U 방향. 실제 동쪽 외부의 적 위치와 접근 방향이 증거. 생성 source를 확인하고 실제 ID의 시점/높이를 촬영.
- **샷**: (1) R/E 0~6초, 짧은 실제 증원 cue 후 외문/동쪽 접근 방향과 실제 비행 원혼 4체의 현재 위치를 보여준다. 카메라만 이동; actual spawn 위치부터 허구의 돌진 path를 만들지 않는다. 낮게 들리는 바람/실제 enemy arrival SFX. E(10.cooperationDefense)[0..1] :3a70a2c4ab, :417c5e357b. (2) E 6~11초, 서쪽 지상 4체도 actual 위치/길목. 두 방향 압박이 읽히게 하고 어느 쪽이 바깥에서 왔는지 실제 source로 제시. (3) M/O 11~21초, G 소단 M09: 놀라서 외문 쪽 바라봄, 중심 실을 놓지 않음, 손에 걸린 부담을 스스로 만든 일이 아님을 인식. E[2..3] :31085a5f2e, :1b0533464d. 화면에는 두 진과 신수에 걸린 실제 상태/작은 혼의 흐름. 변환 후 channeler pose와 일치, HP .8 설정을 연출이 다시 수행하지 않음. (4) M/S 21~31초, E[4] :19c13e21a4 동행들의 보호 결심, M02 활 준비/ M03 지팡이/ M04 Guard; 현재 발점에 따라 교차 컷. 자동 사격/이동/타격 금지. (5) E 31~39초, G의 보호 대상과 접근 적/퇴로가 읽히는 전술 구도로 상승, E[5] :823d1bf666 실제 목표 안내. 원래 HUD에서 보호 0/6 시작.
- **연출**: 단서의 정점은 외문 쪽 실제 발생한 적과 소단의 반응. 적의 정체·묵종·무명사까지 밝히지 않음. 소단이 의식에 집중할 때 천/실의 장력과 낮은 숨. 기존 music 전환은 owner 그대로, 큰 음향 crescendo보다 짧은 위협과 정적. 
- **상태**: side2, canonical HP/queue/spawns/0 hold 이미 owner가 확정한 값; Director 재실행/재설정 X. 컷신 중 보호 턴 진행·enemy attacks X. 기존 후속 wave 1/3/5 경계 6/6/3, cap28, 활성 행동6. midpoint E(10.finaleMidpoint) 네 행은 기존 3회 경계의 짧은 HUD/시선 cue, 새 잠금·컷신 삽입 없음. 
- **수락**: rush 성공/실패 후 재시도, 두 방향 실제 8체, boss ID 변함 없음, 보호 0/6 및 skip/reload 동일. 6회가 모두 플레이로 진행되며 증원/턴 owner 불변.

### 10-3a / A / 매듭을 풀다 — 이제는 움직여야 한다 / 6~8초
- **발동**: 실제 6번째 적 행동 완료 후 coopHold=6, withdrawal.ready와 기존 tick의 safe aim side0/no projectile/settleBusy 확인, withdrawal.announced 및 escapeLines 기존 stage10-east-gate-retreat:0/1 큐. 소단 살아 있고 실제 플레이 가능한 철수 상태. 5/6이나 승리 조건 미충족이면 미발동. 
- **샷**: (1) M/O 0~3초, G 실제 소단 손/실/나무 부착점. M10 손을 천천히 풀고 일어설 준비. actual ritual 완수/withdrawal ready와 연결된 실이 느슨해지는 P VFX; 이 단계에서만 중심 실의 tension release. 실제 진에 받아간 혼은 기존 완료 상태를 표현. (2) M/R 3~7초, “동쪽 외문으로” escapeLines 두 행, 소단이 손을 떼고 이제 보행 가능한 모습. X 방향/진로를 실제 지형의 시선 축으로 컷, 세 영웅 실제 위치 및 소단 actual position 보존. UI 철수 목표/조작으로 복귀.
- **상태**: 승리가 아니다. 기존 owner가 대화 뒤 fixed=false/actual Sodan self walking을 수행. 3 player와 소단 실제 네 명이 X에 도착해야 함. 카메라가 외문을 보여줬다고 소단을 teleport하거나 path progress를 올리지 않음. 손을 푸는 연출 도중 새 주박 파괴/적 소멸 금지.
- **수락**: 5/6→6/6, 대사 skip/reload, 6회 후 철수 진행, gate까지 실제 4명 이동, no automatic victory. 

### 10-3b / C / 외문을 닫고 밤을 놓다 / 50~70초
- **발동**: 기존 withdrawal.progress==4(실제 네 사람 exit 도착 판정)→phase withdrawing→실제 문 닫힘→safe→실제 mission victory/outcome. **10-3a와 분리**. 원래 1.1초 withdrawal.frame 및 0.72초 closing 표현 타이밍을 보존하고 애니/VFX를 소유자에 연결. partial arrival 3/4, 동료 죽음, 안전 미확보에는 성공 outro 발동 X. 
- **배우/공간**: 실제 X exit에 도착한 세 영웅과 boss(이미 ally 소단), 10:safe-exit camera/story. gate 실제 피벗/빗장 A-CS05/M12, 소단이 앉을 수 있는 실제 지면/바위. 기존 prepareWorldOutro version2는 실제 도착자 위치/선택을 활용하므로 임의로 나무 아래에 다시 배치하지 않는다. 
- **샷·대사**: (1) O/E 0~2초, 실제 문 닫힘 경계. 기존 2D drawGate를 3D gate pivot model로 연결, actual 닫힘 상태에 동기화; 휘겸이 실제 가까이 있을 때만 빗장 손동작. 멀면 닫히는 문과 휘겸 실제 shot 분리. 문 밖 적을 새로 죽이거나 가짜 충돌 추가 없음. 문 목재·빗장 소리 한 번. (2) M/S 2~12초, safe outcome 후 소단이 문 쪽을 확인. O10[0..1]은 sodan-withdrawal.js outro()의 version2 **변환된 활성 행** 사용: “문은…… 닫혔어요?”, 담허가 “닫혔네. 혼은 양옆 진이 받아 갔고…”와 신수/손가락 설명. 나무에서 혼 해제는 10-3a에서 이미 보여줬으므로 여기서는 회상 대사와 손만, 나무 아래 과거 장면을 재생하지 않는다. (3) M/O 12~24초, O10[2..4] 굳은 손가락·바위에 앉으라는 권유, 휘겸 “빗장을 걸었소. 내가 문 곁에 있을 테니 앉아서 숨부터 돌리시오.” 실제 합법 좌면에 M10의 지친 seated pose(표현 전용, 이동이 필요한 먼 바위면 현재 지면에 앉기/서서 손을 푸는 대체 블로킹). 소단이 방울을 내려놓으며 숨을 고르는 1초 여백. 휘겸은 문 곁 실제 위치/지시대로. (4) S/M 24~37초, O10[5..7] 설오의 팔 상처 걱정, 괜찮다는 답, 사과와 알 수 없는 혼의 출처. 설오는 활을 낮추고 손목/팔을 가볍게 보이는 M02. HP가 충분한 경우 상처 모델/피격 FX를 거짓 생성하지 않는다(대사 의미만). 소단은 경계→자책→안도 순으로 grip/시선/호흡. (5) M/R 37~51초, O10[8..12] 담허 질문, 휘겸의 실제 동쪽 외문과 북쪽 산길 붉은 진흙 설명(version2 변환 O10[9]), 모두가 향해야 할 곳. 실제 진흙 표현이 보이면 낮은 O insert, 없으면 문 방향/대사만. 멀리 G가 occluded면 그곳을 보이려고 카메라를 통과시키지 않음. (6) M/E 51~64초, O10[13..15] 소단의 동행 결정과 날이 밝으면 가자는 말, 마지막 서술(무릎 위 방울과 손가락을 천천히 펴는 장면)을 실제 M10 동작에 맞춤. 1~2초 여백 후 문/숲의 정적, 기존 막 엔딩 스틸 및 다음 막 전환. 실제 새벽 광원으로 시간을 즉시 바꾸지 않는다(다음날은 엔딩/다음 장 서사).
- **감정/시각**: 1막의 정점은 거대한 폭발이 아니라 힘이 빠져 손을 펴기 어려운 사람이다. 02의 상여처럼 대사 후 여백을 준다. 카메라를 과하게 얼굴에 붙이지 않고 손·방울·몸·같은 지면과 동료 관계를 함께. 실제 좌면이 없거나 리깅이 부족하면 M10 variant로 의미 유지. 세로는 소단과 설오 손/상체, 문·북쪽 방향을 컷으로 이어준다. 가로는 문 가까운 휘겸과 앉은 소단, 실제 서 있는 동행 위치가 동시에 보일 때만.
- **음향**: 빗장→낮아진 ambience→방울이 무릎에 닿는 아주 작은 소리. 기존 BGM/ending 음악 전환 유지, 새 더빙/노래 강제하지 않음. 
- **상태**: C withdrawing→safe와 기존 승리/정산·story/다음 막 join만. P seating/hand/prop은 실제 exit state를 바꾸지 않는다. skip/reload는 기존 safe gate와 outro transform 및 actEndings[10] owner를 정확히 1회. 소단 동료 등록을 별도 scene callback에서 중복 처리하지 않음. 
- **수락**: 3/4 vs 4/4, 실제 X 좌표/높이/모든 배우 위치, gate close 1회 및 safe 전 victory 금지, 후반 대사의 version2 변환·join/보상/다음 막 진입, normal/skip/reload, 엔딩 스틸 보존. 6회 완료 직후와 철수 성공 후의 대사가 섞이지 않음. 

## 06~10 제작 점검 및 리듬
06 구조를 예고하고, 07 주민들이 순서 자유롭게 사람과 소단의 이야기를 증언, 08 상여는 02의 감정을 전술적으로 재사용, 09 소단은 아직 동료가 아님, 10 실제 보호와 철수를 거쳐 마침내 손을 놓는다. 09/10 shared asset·scene camera continuity, 08-M/09 C move/10 gate는 기존 구현과의 정합성을 최우선. 연출 QA는 각 actual event/row ID/배우/프레임과 상태 trace, 사용자 조작 전후를 기록. 공용 motion/asset은 상위 문서의 M01~12, A-CS01~06만 재사용하고 stage마다 별도 애니메이션 시스템을 만들지 않는다. 
