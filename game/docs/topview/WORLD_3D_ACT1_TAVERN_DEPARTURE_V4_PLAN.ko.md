# HONRO · ACT1-01 TAVERN V4 — 숲의 경계, 산세와 전투 준비

2026-12-05 KST 사용자 신규 구현 위임. 검토 기준 master `a765d004dd8fbf64d1b33565aaf92eb8849f2520`. 착수 시 최신 원격과 진행 중인 HPX/CTE-Q/HPX-M, 설오 모션, 기타 세션 변경을 확인한다. 기존 [ENTRY-POLISH 결과](WORLD_3D_ENTRY_PRESENTATION_POLISH_REPORT.ko.md)의 정상 startup/주막 reveal·음향·A/B 대사·교량/저장·DSS/UI 및 V3 출발을 계승. [주막 V2](WORLD_3D_ACT1_TAVERN_DEPARTURE_V2_PLAN.ko.md)와 [MAP-DRAFT SOP](WORLD_3D_MAP_DRAFT_SOP.ko.md)의 상충하는 01 연출 및 구형 거리/시간만 이 계획으로 대체한다. V4는 작업 명칭이며 반드시 새 runtime schema/version을 만들라는 뜻은 아니다. 이번 작업은 **실제 구현/미술 제작 및 배포**이다. 사용자가 먼저 지도를 편집할 때까지 대기하지 않는다. AI가 지형, 식생, 소품, Location, 동선과 연출을 먼저 완성하고 사용자가 후속으로 편집할 수 있게 한다. 01 외곽 연출·휴식터, 1막 01~10 나무 높이, 설오 공용 Low Ready 및 필요한 기립 모션, 최소 원경 개선 이외에는 범위 확대 금지. 최신 HPX 공용 물리, 캐릭터 리그/발사점, 편집기, 저장, 정식 단일 주소, 다른 세션의 변경을 보존한다.

## 0. 현행 근거

- 01 실제 HMAP: `topview/editable/cte/act1-01/final.hmap.json`, `campaign.json`; 기존 438개 XY 샘플 경로, 길이 97.32m, 혼매듭 경계 23.693m, tacticalStart 46.5m, discovery 90.322m, tacticalEnd 91.322m, 배웅 포함 44.25초 실측. 경계 1.9초 정지, 실제 사슴 등장과 BGM/22:00 전투 인계, 첫 전투 위치 (11.2,46.8). `rest-layout.mjs`의 compileRestMetadata/placeMapRest/departurePace/departureWords/sampleDeparture, `ui2-rest.mjs` followDeparture/frame, `ui2-rest-audio.mjs`, `world3d-view.mjs` openMapRest가 실행 경로.
- 기존 후속 보고에서 주막 주변 소나무 71그루 평균 높이 4.99m. 현재 01 HMAP 소나무 208개(일반 203, 나루 5), trunkExtension 설정은 일반 66개. 02~10 일반 소나무에는 아직 extension 설정 없음. 09/10 공유 원천 계약 보호. 높이는 실제 근거리 GLB의 root→canopy 정점과 배치/접지를 반영해서 새로 측정해야 함.
- 중경: `world3d-horizon.mjs`의 map bounds 바깥 apron(거리 0~103m, 능선 생성/접선, 수관 텍스처/저비용 군집). 지도의 actual terrain과 별개이며 raycast/물리 비참여. 지형 바깥 경계 색/높이 연속 및 CTE ground 샘플 확인 필요. near apron은 19m까지 재질 혼합; 지형 셰이더 mist=smoothstep(18,141,d)*.75+wet*.24, 최대 .94. 원경: `world3d-sky.mjs` 360° ray angular ridge atlas, mountain shader distance/valley mist 최대 .94, toneMapped:false. `world3d-look.mjs` 01 night fog #30444e, near14/far62, ridgeShade #1b2b36, ridgeMist #374e56, 주막 fog/원경이 더 밝음. 이는 휑하고 밝게 보이는 현상의 코드상 후보이며 현재 실화면의 기여율은 미측정. 실제 비교로 확정한다.
- `topview/src/cte/vegetation.mjs`의 pineTrunkRange.maxExtension=4m, `world3d-vegetation-deform.mjs`, `cte/mount.mjs`, `cte/solid-scenery.mjs`에서 변형·부착/물리 hull 공유. 이미 있는 편집기 줄기 연장 기능 사용. HPX의 고형 장식물 공동 충돌 계약 우선. 시각만 확대 금지.
- 최신 `cutscene-poses.mjs`에는 tavernSeatPose, placePelvis의 양발/좌면 접점이 있다. 그러나 `ui2-rest.mjs`의 출발은 rise/step smoothstep, 자리→route[0] XY 보간, rest weight→0 및 Walk 샘플 전환. 준비 중 일반 foot contact는 제한. 기존 최신 시트 보정 보존하면서 실제로 땅을 딛고 일어나는 과정을 구현해야 한다. 사용자 보고 당시 정확한 실행판/원시 영상은 미확인.
- 설오 manifest의 32클립에는 Idle/Walk/Start/Stop/Turn, Draw/Hold/Release/Recover/Cancel 및 공중/피격이 있으나 전용 Low Ready 없음. 현재 [캐릭터 SOP](WORLD_3D_CHARACTER_SOP.ko.md)와 [Motion Reference](../../../.agents/skills/honro-character-refinement/references/MOTION_REFERENCE.ko.md) 및 최신 CHAR-HPX 계약으로 구현. `bowLow` 제스처는 전투 준비 모션의 완성품이 아님.

## V4-01. 01 주막~산길의 공간·식생 재저작, 1막 나무 높이

- 먼저 실제 01의 주막/경계/중간 굽이/후반/첫 턴 가로 및 세로 화면을 확보. 근경 실제 나무/CTE, 중경 actual CTE 및 apron, far sky를 진단 캡처로 분리해 어느 부분이 빈지 확인. 원경을 모두 감추거나 전체 노출만 내리지 않는다.
- **실제 CTE 조형 우선**. 01 Play Bounds 바깥의 사용자 편집 가능한 실제 지형(Extension)을 주막의 저지대와 I/II 산길 양옆에서 국소적으로 보완. 완만한 산비탈에서 돌출하는 능선과 골짜기, 뒤쪽 사면이 공간을 감싸도록 중경 산세를 조형. 시야 가까운 곳은 높이 변화가 잘 읽히게 하며 12~35m 거리에서 상대 고도 6~15m, 더 뒤 능선 12~25m 등의 초기 후보를 실제 화면에 맞게 조정한다. 이는 확정 수치 아님. 카메라가 이동할 때 능선 시차가 보이고 하늘·원경은 굽이의 틈새에서 제한적으로 드러나야 함. 인공 벽/균일한 산 봉우리/원형 장벽/임의 평탄화 금지. CTE SOP의 지역/능선/노이즈/경사/보호영역 도구 활용, 수계/유효 동선/기존 01 전투 지형·사건·start 보호. 필요시 정식 외곽 크기만 확장하고 그리드/재질/수계/접지 판본의 안전성을 확인. 미래 편집 시에도 비가시 지형 삭제/재생성 금지.
- **I·II 구간 나무 수량 증가**. 주막 안마당은 여유와 따뜻함, I은 자연스러운 소나무 군집·층층이 보이는 숲, II는 좁고 깊은 산길과 더 촘촘한 숲. 길 중심의 통행/카메라 corridor와 감지 대상 시선을 확보하고 숲의 가장자리/사면/중경에 군집 배치. 획일 간격과 높이, 줄지어 선 나무, 나무만 화면 가까이 심어 가림, 실제 지면과 분리된 뿌리 금지. 정량: I/II 각각 길 중심 6m·15m corridor의 나무 수/밀도 전후와 대표 가로·세로 화면. 우선 기존 대비 약 1.4~1.8배를 후보로 하되 지형·가림·자연스러움 및 성능을 먼저 만족. 임의 개수 달성만으로 합격 금지.
- **1막 전체(01~10장 실제 CTE 지도)의 성목 높이 평균 약 7~8m**. 일반 소나무/굽은 소나무를 중심으로 각 장과 1막 총 평균을 실제 GLB/근경 배치 기준으로 측정. 작은 나무/관목/특별 신목은 의미와 자연 다양성 보존, 모든 나무를 7.5m로 획일화하지 않는다. 줄기만 과도하게 늘려 수관이 작고 기형적인 모습 금지. 기존 trunkExtension, scale/모델 axes, 수관 변형의 안전한 조합을 활용. 예 6~10m 분포에서 장별 평균 7~8m 초기 목표, 작은 나무와 큰 노송 일부 허용. 편집기 속성과 원천 HMAP에 저장, 기존 4m extension 한계 내에서 가능한지 검토; 실제 필요한 경우만 공용 파라미터 범위를 안전하게 조정. 독립 DSS 지도/다른 막/다른 자산 일괄 확대 금지.
- HPX의 이동·포격 고형 hull과 3D 모델, LOD/그림자·부착점·경사면 접지/선택 bbox가 동일 변형을 소비해야 함. 혼매듭/등불이 과도하게 높아지면 실제 부착점과 가독성을 맞춰 저작. 01 전투 및 02~10의 교량/길/필수 상호작용·사격/AI/카메라 차폐 대표 검수. 늘어난 나무 높이로 생긴 충돌은 정식 충돌체에 반영하며 낡은 저장을 무조건 호환 처리하지 않는다. 안전한 호환 판정은 기존 전투 지형/물리/이벤트 동등성 또는 정상 복구 정책에 따른다. 사용자 기록을 삭제하지 않는다. 09/10 공유 원천/서로 다른 Play Bounds 및 사건 보호.
- 기존 배치/LOD/배치 단위 shader deformations/instancing 유지. 새 나무 수에 비례해 개별 draw call/그림자 비용이 폭증하지 않도록 실제 GPU/모바일 viewport 측정. 근경 미술을 떨어뜨리는 일괄 저해상도화 금지.

## V4-02. 중경·원경 산세와 야간 안개 정합

- V4-01 후 실제 화면을 비교하고, 필요하면 기존 `world3d-horizon.mjs`에 01/연목 산지용 소규모 데이터 기반 horizon profile(근접 능선 거리·높이·방위/숲 밀도, mist 강도/거리 등)을 추가. 실제 지형을 덮는 가짜 산 배치 금지. 충분히 먼 외곽만 저비용 3D 산지로 연장하고 실제 CTE의 높이·법선·재질/수계 및 그림자 이음매를 보호한다. CTE 바깥 sample이 정확한 재질/축/지형을 읽는지 확인; 필요시 같은 source face/height 사용. 화면에서 땅이 끊겨 빈 하늘처럼 드러나는 부분 제거.
- 원경 sky는 배경으로 남겨 자연스러운 거리 깊이를 유지. 가까운 숲/능선까지 안개 색으로 탈색되지 않게 actual CTE fog, apron mist, sky ridgeMist/valleyMist를 함께 보정. night에서 미스트는 저채도 어두운 색상, 깊이 대비는 근경>중경>원경. near/far 및 mist strength는 서로 독립적인 임의 전역 밝기 필터가 아니라 scene profile의 연속 관계. 01 전장의 공통 22:00~22:35 night 유지, 주막 I 따뜻한 국소광/달빛을 살리고 II 어둠 지속, 배우·산길·적은 충분히 읽힘. sky shader toneMapped:false라 exposure만 낮춰도 원경은 동일하게 반응하지 않을 수 있음. stage별 기존 daylight/coast/cave 등과 DSS 시각 계약 보호.
- 전후 비교: 같은 카메라·해상도에서 주막, I/II 입구, II 중·후반, III, 첫 전투의 actual terrain silhouette/sky 가시량·명도·가독성/안개 경계·parallax. 임의 목표 픽셀 값이나 전역 검은 화면으로 합격하지 말 것. 실제 자연스러운 산지의 포근함/폐쇄감과 불길함을 평가. 별도 대규모 렌더러나 모든 장 원경 재설계 금지. 사용자가 후속으로 산세와 소품을 수정하면 runtime horizon이 새 경계/설정을 반영해야 한다.

## V4-03. II 입구 및 등불 소등 — 공간적 경계

- I에서 II로 들어가는 실제 산길의 좁아지는 구간을 만든다. 길 양옆 낮은 불규칙 화강암 돌담 또는 기존 돌담 자산(초기 높이 0.5~0.9m), 작은 장승/혼매듭이 달린 소나무가 자연스럽게 입구처럼 읽히게 한다. 큰 성문/문짝/대칭 사찰 게이트/빛나는 마법 벽 금지. 물리 통행 폭과 주막→숲의 경관 연속성 유지. 돌담, 혼매듭, 나무, 등불은 실제 HMAP 배치 및 개별 ID. 대상은 가로/세로 카메라에서 자연스럽게 함께 보이도록 저작.
- 입구에 한지 등불 하나(목재 기둥/돌담 옆/나뭇가지 부착 등 자연스러운 배치)를 둔다. I 접근 시 따뜻한 실제 발광 및 제한된 point light(기존 모델/소켓/효과 사용). 설오가 혼매듭을 발견해 짧게 멈춘 뒤 **II로 발을 들이는 순간** 등불이 1~2회 미세하게 떨리다가 0.4~0.8초 내 꺼진다. 불빛 자체, 등롱 발광 재질, 주변 돌담/나무/지면의 광량이 모두 동기. 켜짐/꺼짐이 실제 거리와 상태 기반이어야 함; 화면 전체 flash나 단순 UI 아이콘 소등 금지. 소등 후 다시 켜지지 않음. 스킵/복귀/새 출정/저장/숨김에서도 올바른 상태. 실제 광원 수 변동에 따른 shader variant 준비/부하를 기존 warmup에서 관리.
- 기존 혼매듭 발견 정지와 대사 B, 휴식 BGM fade, 평화로운 풀벌레 감소를 유지. 바람/천/가벼운 심지 소리와 소등, 설오의 고개 반응, 3~5초 정도의 sky/조명/안개 전환을 같은 이벤트로 묶는다. 등불 하나가 하늘을 물리적으로 어둡게 만드는 것이 아니라 혼기의 경계를 넘는 순간의 시각적 상징. 어둠은 이후 계속 유지. 대사 추가는 최소(예 “...불이 꺼졌군.”보다 관찰/행동으로 충분하면 생략). 점프스케어 금지.

## V4-04. II 구간 신규 사건: 인기척 → Low Ready → 부분적 짐승 발견

기존 97.32m 및 44.25초를 기준으로 걷기만 하던 시간에 사건을 넣는다. 출정 준비/경계 정지·감속에 맞춰 대략 44~49초 초기 목표, 억지 시간 고정/불필요한 정지 금지. 공간에 맞는 거리/카메라 타이밍은 실제 경로에서 결정. V3의 실제 3D continuous handoff, 22:00 첫 적/기존 발견 대사 및 기존 전투 BGM 시작을 보호한다.

| 사건 | 설오 및 환경 반응 |
|---|---|
| I 안전한 길 | 평상시 걷기. 주막 국소광/음악·풀벌레 점차 멀어짐. 나무 사이에서 혼매듭/입구 등불이 앞서 읽힘. |
| II 경계 | V4-03. 혼매듭 발견 및 짧은 정지, 따뜻한 등불 소등, 자연음과 차가운 달빛으로 변화. |
| II 중반 인기척 | 뒤/옆에서 설오의 발과 다른 리듬의 마른 가지·낙엽/발소리. 실제 지정 대상 나무/수풀의 제한된 움직임. 걸음을 늦추거나 약 .6~1.2초 정지하고 고개·상체를 소리 쪽으로 돌림. 소리도 멎고 잠깐 정적. 짧은 B형 독백/질문 후보 “...거기 누구요?” 또는 “...짐승인가.”. 대사가 자연스럽지 않으면 무대사. |
| II 인기척 직후 | 실제 위협을 의식해 활을 낮게 들어 올리는 Low Ready 전환. 약 .5~.9초 후보, 정지/감속 및 재보행과 접속. 이후 산길/전투에서 경계 자세 유지. |
| II 후반 | 더 앞쪽 실제 숲 사이에서 잠깐 짐승의 뿔/몸 일부 또는 움직이는 윤곽을 인지. 가림/수관 사이 시야를 저작하고 필요 최소한 움직임/낮은 먼 짐승 소리. 설오 고개·상체 반응 및 경계 보행, 무대사 우선. 실제 첫 사슴을 지형과 시야상 연속적으로 보일 수 있으면 해당 배우 활용; 보이지 않는 위치의 동일 사슴을 갑자기 옮기거나 전투용 중복 적/AI 생성 금지. 필요시 기존 사슴 모델을 제한된 일회성 비전투 연출로 사용하되 정체를 확정하거나 다른 스토리/전투 상태 추가 금지. 기존 대사 “바람은 멎었는데, 소리가 따라오는군.”은 이벤트와 맞게 최소 교정하거나 자연스러우면 유지; 대사와 소리가 따로 놀지 않게 함. |
| III 및 첫 전투 | 기존 들린 사슴 발견·B형 대사, 기존 1장 BGM 시작, 2:1 전술 시점으로 무암전 인계. 실제 전투 start/배우/AI 활성/저장·조작권은 기존 계약. Low Ready 지속. |

- 시퀀스는 하나의 이벤트 clock/거리로 상태·연기·음향·카메라를 함께 구동. 기존 branch/gust/far-animal/footstep 음원과 혼로 mixer 사용. 필요시 기존 합법 자산 범위 내 작은 Foley 추가. 소리 source는 지정 실제 위치, 좌우 pan은 카메라 기준/거리 감쇠는 설오 중심으로 일관되게. 소리와 관찰 반응의 시차는 의도된 짧은 지연만. 작은 수관/가지 움직임은 기존 mount/식생과 양립하는 국소 효과로 충분; 나무/물리 hull 전체를 부자연스럽게 흔들지 않음. 별도 BGM, 새로운 유령 lore, 추가 몬스터 전투, 긴 독백, jump scare 금지. 기존 BGM 없는 II와 공용 B UI 유지.
- 카메라: 기존 smooth follow와 점진 전술 전환을 보존. 사건 때 대상 방향으로 절제된 시선/target 편향, 필요하면 잠시 가속/감속. 과도한 close-up/컷 변경/갑작스러운 회전/자연물 가림 금지. 세로에서 설오와 사건 대상을 동시에 읽을 수 있게. 원경이 너무 밝다고 camera pitch만 조절해 숨기지 않는다.
- 일반/디버그의 필수 연출 동일. hold skip/가시성/재진입/실패 재시도/프레임 stall에서도 필수 상태가 유실되거나 지난 audio/대사가 몰아서 발생하지 않음. 기존 skip 의도는 보존하고 전투 진입의 Low Ready/야간/저장 동등.

## V4-05. 설오 공용 Low Ready — 모션 작업의 명확한 소유권

- Diablo II 아마존의 이동 자세를 시각적 방향 참고로 사용하되 원본 게임 애니메이션 추출/복제 금지. 설오의 활은 몸 앞쪽 허리~하복부 높이에 낮게 잡고 조금 전방/대각선으로 기울인다. 팔꿈치 자연스러운 굽힘, 상체와 시선은 경계. 활끝/시위가 땅·몸·옷·다리와 관통하지 않고 오른손은 자연스러운 준비 위치. 시위를 당기거나 화살을 자동으로 걸지 않는다. 기존 평상시 자세와 명확히 구별되나 과장된 쪼그려 걷기/군인 총기 자세 금지.
- 공용 presentation state Relaxed/LowReady/Aim. 주막/안전한 I은 Relaxed, II 인기척 이후 LowReady, 모든 일반 설오 인게임 grounded 대기·Start/Walk/Stop/Turn 및 필요 Run에서 LowReady 기본, 실제 조준 Draw/Hold/Release/Cancel/Recover 전환은 기존 궁술 계약. 발사 후 자연스러운 LowReady 복귀, 피격/공중/낙하/착지/사망 등 HPX 실제 운동 상태·행동 우선, 휴식터는 relaxed. skip/direct/reload 첫 전투도 동일.
- 우선 기존 보행/발 접지와 보폭을 보존하고 상체 masked/additive 저작/공용 pose layer로 실현; 필요할 경우 정식 원천에서 실제 별도 CombatIdle/CombatWalk 또는 전환 clip 저작. 기존 cutscene-poses의 `bowLow` 단순 호출로 완료하지 않는다. 현재 활/손·Nock 소켓과 rig, 실제 projectile launch origin/aim/physics, HPX locomotion 및 restore/blend 순서 보존. 신규 pose는 animation-only, 피해/이동/충돌/사거리 규칙 변경 없음. 같은 입력에서 반복 평가 시 관절 회전 누적 없음. 단순 임의 각도 조정이 부자연스러우면 기존 Motion Reference SOP로 실제 저작/리타기팅 및 전신 영상 확인.
- 캐릭터 모션 세션과 작업 범위를 확인해 공동 수정 파일을 소유하는 브랜치와 정합한다. 이번 V4 세션은 필요한 신규 low-ready 소비 및 주막 연출을 담당하고, 최신 캐릭터 담당의 GLB/rig 작업이 진행 중이면 안전한 작은 공용 layer/명시적 인터페이스로 연결하거나 담당 작업과 통합. 임의로 기존 GLB/캐릭터 파이프라인을 이전 판본으로 덮지 않는다. 신규 자세가 없는데 기본 Walk를 low-ready라고 보고하지 않는다. 정상 속도 정면/측면/후면/전술 시점, 조준·취소·발사·피격·경사/계단 접지 실제 조작 검수.

## V4-06. 평상 착석·활 챙기기·기립 후 첫 발

사용자 제보: 설오가 평상을 밟고 일어난 뒤 미끄러지듯 아래로 내려온다. **발은 처음부터 땅을 딛고 있어야 한다.** 최신 seatPose/양발 IK를 활용하되 현재 rise/step/root 및 발 목표 간 소유권을 정리한다.
- 평상의 실제 seat mesh/edge 및 terrain support를 샘플. 설오는 평상 가장자리에 걸터앉고 엉덩이와 좌면이 맞으며 양발(heel/toe)이 평상 바깥 실제 지면을 딛도록 한다. 평상 아래/위 잘못된 support 선택 금지. 좌면 높이가 체형에 맞지 않으면 의도된 평상 모델/배치의 합리적인 범위에서 조정. 소반/밥상과 활을 방해하지 않음.
- 실제 시퀀스: ① 엉덩이 좌면·양발 지면 안정 ② 활 집기/손목 grip 실제 접점(기존 seolo-rest-bow 사용) ③ 상체 앞으로 기울고 무게중심이 양발 위로 이동 ④ 양발을 유지한 채 골반이 상승하고 무릎/고관절이 펴져 일어남 ⑤ 선 자세 안정 ⑥ 필요한 작은 pivot 후 기존 Start/첫 발 → Walk/route. 2.75초 기존 준비 시간은 필요시 조금 증가 가능(약 3~4초 후보). 활/좌면/수저/다리/옷 관통 금지. 발 위치는 서는 동안 지면의 발 접점에 고정, root가 먼저 수평 이동하거나 평상 위 발을 디딘 후 내리는 동작 금지. 지형/평상 이동 시 접점 재계산. 적절한 원천 SitToStand 동작이 있다면 최신 캐릭터 SOP에 따라 사용, 없으면 기존 리그·물리 접점 기반 단계별 저작. 첫 발과 발소리 동기, 일반 보행 root와 지면/발 접지 인계.
- 실제 측면/가로/세로 정규 카메라 및 진단 근접 영상에서 처음 좌면/두 발, 무게 이동, 양발 접지 유지, 기립 후 첫 실제 발을 직접 확인. frame sample/feet world coords/지지면 보조 측정. 수치만 합격 금지.

## V4-07. 휴식터 월드 버튼 공간 재배치 및 01 허공터 제거

- 01 주막을 실제 3D 장면으로 재배치. 설오/주모·평상/밥상, 모닥불(여정첩/정비 등 기존 실제 연결), 출정 3D 오브젝트가 **각각 독립적으로 읽히며 조작 가능한 위치**. 사용자 요청의 마지막 정정에 따라 01 주막 허공터는 배치/버튼/UI에서 제거한다. 설오·모닥불·출정의 세 주요 조작 대상 중심. 01 첫 전투가 첫 경험이 되도록 불필요한 훈련 유도/필수 허공터 경로 없음. 다른 장/정식 허공터 시스템·기예 시연·정비/장비 기능은 보존.
- 자연 지형을 사용하며 생활 공간(주모·평상·소반), 휴식 공간(모닥불), 길 출구(이정표/출정 오브젝트)를 삼각형에 가까운 독립 실루엣으로 배치; 동선/실제 카메라에 따라 위치 조정. UI는 기존 world anchor/button을 따르고 새로운 대형 DOM 메뉴/임의 빈 화면/버튼 줄 생성 금지. 카메라 가로/세로 저작, touch target 44 CSS px 이상 등 기존 규격 유지. 초상/말풍선/label/실제 조작 영역 겹침, 수목/소품에 가림, 똑같은 버튼처럼 보이는 문제 검수. 기존 주막의 warm setting/첫 필수 대화/선택 대사·정비 패널 진입/복귀 보호.
- `rest-journey.js:restMarkup`가 모든 휴식터에 허공터 버튼 생성, `ui-shell.mjs:activateObjects` practice world object 연결, `rest-layout.mjs`가 practice socket/marker를 필수 계산, `ui2-rest.mjs`가 practice marker를 만든다. 01에서 DOM만 숨기지 말고 실제 role/socket/fallback marker와 관련 필수 검증을 optional로 교정. 정상/디버그/저장 재개 01 주막 동일. 다른 장의 허공터 접근 및 기존 연습 테스트는 정상 대상 장에서 검수. 정식 UI 두 대사 타입/이미지 기반/PC 폰트 유지. 테스트를 삭제해 맞추지 않는다.

## V4-08. 편집 가능한 공간-연출 계약 (최소 구조)

- AI가 이번에 먼저 실제 HMAP/Location과 장식물을 완성. 향후 사용자가 기존 에디터 '위치' layer에서 지형·장식·Location을 편집하고 AI가 이어 작업할 수 있어야 한다. 기존 rect/id/name/note 저장·편집/이동/undo/export/reopen 사용, 별도 범용 타임라인/컷씬 편집기 금지. 실제 생성된 자동 Location ID 및 관련 entity ID를 `campaign.json`에서 참조한다. Note는 자연어 저작 인계, 런타임 NLP/자연어 해석 금지.
- 실제 Location 이름 예시 `TAVERN-SEAT`, `TAVERN-FIRE`, `TAVERN-DEPART`, `TRAIL-P00...`, `EVENT-KNOT`, `EVENT-BOUNDARY`, `TARGET-LANTERN`, `EVENT-PRESENCE`, `TARGET-PRESENCE`, `EVENT-SILHOUETTE`, `TARGET-SILHOUETTE`, `CAM-TACTICAL-START`, `CAM-TACTICAL-END`, `EVENT-FIRST-STAG`. 실제 필요한 최소 제어점/영역만 작성(438개 샘플을 Location으로 복제 금지). 전투 시작/실제 기존 actor 위치는 canonical ID 유지. 소리/시선 source와 설오 trigger 영역은 분리. 등불/혼매듭 등 실제 장식물은 entity ID/부착점 참조를 우선하고 위치 Note에 해당 ID/의도 기록.
- 기존 `compileRestMetadata`/build-cte-campaign에서 source locations와 entity를 받아 ordered route control/필요한 기존 경로 형태를 해석하고 실제 terrain support의 Z, arc length, trigger의 경로상 거리와 시간을 산출. 현재 V3의 고정 23.693/46.5/90.322/91.322m를 신규 정본으로 유지하지 않는다. 위치 변경 시 사건도 재계산. 기존 path를 부드럽게 이어 실제 경사/폭/충돌 및 dry support를 검증하고, 교차/급커브 근접한 다른 branch가 있으면 의도한 순서/segment를 사용. Location이 누락/중복/경로 밖/순서 위반/대상 가림/등불/seat support 부족하면 명확한 editor/compile 진단 및 AI 인계; 무조건 임의 위치로 snap/지형 자동 덮어쓰기 금지. 기존 map metadata backward compatibility는 필요한 경우만 유지. HMAP·campaign 원천에서 재현 가능하고 generated packet 직접 편집 금지. 에디터에서 새 소품/나무/위치와 Note를 실제 열고 수정 저장→재빌드→실제 새 연출로 연결 검수. 사용자가 편집한 지형을 이후 재생성 도구로 덮지 않음.
- 현재 사용자의 제작 의도와 Location 이름/ID/설명, 경로/소품/각 사건을 간략한 인계표에 기록. 후속 세션이 이 표와 최종 HMAP만 보고 공간과 사건 관계를 이해하도록 한다.

## 실행, 병행 및 완료 기준

1. 최신 master를 별도 worktree/작업 브랜치로 착수. 실제 01 가로/세로 기존 장면과 지형/중경 진단 확보.
2. 실제 01 지형·식생·입구·휴식터 및 Location을 먼저 저작. 실제 카메라로 평가하고 필요한 작은 원경 보정. 1막 전 장 나무 height 작업은 동일 shared CTE/HPX 변형 계약을 따라 독립 진행 가능.
3. 공간 이벤트를 실제 runtime에 연결. 공용 Low Ready/기립은 최신 캐릭터 모션 작업과 소유권을 조정하고 사용 가능한 정상 모션을 연결한다. 둘 중 하나를 미완성으로 두고 전체 완료 선언 금지. 불필요한 신규 프레임워크/전역 HUD/스킬 개편 금지.
4. 로컬 하드웨어 GPU에서 실제 정상 속도의 영상/음향으로 주막부터 첫 턴까지 가로·세로, normal/debug/hold skip/retry/continue, 기립과 활 접점, 입구 소등, 인기척·부분 실루엣·LowReady, 카메라 및 밤 인계, UI 클릭 대상과 허공터 제거를 검수. 소리 실제 청취 가능한 경우 확인; 음원 트랙 존재만으로 미술/음향 합격 금지. 최신 GPU 모델/frametime과 대표 성능 수치를 전후 비교. 미사용/가려진 중경과 tree instancing/LOD, HPX 물리/발사/다리 및 01~10 실제 map strict compile/normal gameplay 대표 회귀. 실제 모바일 GPU 미접근은 명시.
5. 다른 세션 보호: 최신 HPX/CTE/캐릭터의 공용 파일을 구판으로 덮지 않고 다른 worktree/미커밋/브랜치 보존. 필요한 소스/생성 파일만 명시 stage. 최신 master 통합 직전 fetch, 양쪽 의미를 보존해 최소 충돌 해결. 09/10 공유 원천 및 기존 battleSaveCompatibility를 무조건 재기록하지 말 것. 안전한 병합 및 최신 정식 Pages 적용/판본 검증. 공개 자동 검증의 superseded/실패/합격 구분 보존. 증거·미검증·사용자 미술 판단을 정직하게 남김.
6. 결과 문서 `WORLD_3D_ACT1_TAVERN_DEPARTURE_V4_REPORT.ko.md`: V4-01~08 항목별 실제 전후 화면/영상 경로, 장별 실제 나무 높이와 수량, HMAP·Location ID/의도·편집 방법, GPU/물리/저장/normal/skip 결과, 원경 수정 이유 및 국소 범위, 실제 master/Pages 검수. 원시 로컬 검수 영상은 기존 artifact/로컬 보고서 규칙대로 관리. 현재 사용자가 확정한 사항은 AI 선제 제작, 1~2구간 나무 추가, 1막 평균 7~8m, 입구/등불 소등, 인기척 후 Low Ready 및 연속 전투, 자연스러운 기립, 주막 버튼 재배치 및 01 허공터 제거, 후속 편집 가능. 세부 수치/구도/대사/이벤트 timing은 구현·미술 검수용 초기 제안값이며 실제 화면에 맞게 조정.
