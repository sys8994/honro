# MR-MAP — 1막 실제 휴식터 외곽 저작 인계

01의 현재 검수 후보와 정확한 발점·조명·카메라·동선은 [1장 주막 미술 마감 v3](STAGE01_TAVERN_ART_HANDOFF.ko.md)에서 확인한다. 같은 문서의 적용 순서는 03~09의 휴식터 국소 재작업에 사용한다.

2026-12-03 · MAP-REST master ba2fc3b3의 §5/§8.1/§10 및 개정 MAP-DRAFT SOP 우선. CTE3 원천은 pilot/act1-cte3-production의 98e9ad90 기준 후보, 01/02 승인 CTE2 보존. 기존 전투 플레이 경계와 world XY, 지형·기믹/ID 보존. 07은 미완 후보를 계속 고친다.

## 소유권 및 MR-1 계약 요청
MR-MAP: 기존 final.hmap.json의 Extension 국소 저작, Location Note, 지지면, 소품, route/검수. MR-1/UI: 공통 rest metadata schema/API의 단일 소유자, 자동 모닥불/과녁/이정표·동행 배치, 외곽 연출 권한, 카메라/비동기 전환, 저장·재개·상호작용. Story: 01 주모 필수 대사/정확한 row/scene 및 선택 대사 migration. ART: 부족 자산만. **맵 쪽에서 별도 runtime schema나 API, 새 엔진, 임의 HMAP 필드를 만들지 않는다.** 기존 Location id `rest-act1-NN`, name/rect/note로 인계. 장별 rest-authoring.receipt.json은 저작/측정 증거이며 runtime manifest가 아니다. MR-1 담당은 이 ID와 측정된 world XY/Z, 방향, 경유점, 카메라 후보를 읽어 승인 schema로 단 한 번 연결한다. 캠페인 대응표 기존 필드/ID를 변경하지 않는다. 합의/실제 runtime 연결 전 MR-MAP의 완료와 MAP-REST 통합 완료를 구분. 02/10 restEnabled=false 의미이며 별도 생성 금지. 09 Location과 고정 소품을 10에도 동일 원천으로 보존, 10에서는 비활성.

## 장별 환경
| 장 | 외곽 | 고유 고정 소품 및 시야 |
|---|---|---|
|01 고개 아래 주막|서측 저지|hut+생활 마당·장작·짐·돌담, 주모/평상/따뜻한 처마등 실제 모델 소켓, 산길 경계 장승과 숲, 시작 (11.2,46.8) 보존|
|03 서낭나루 내려가는 길|서측 높은 접근|나루·강을 향하는 전망, 짐/잔교·창고 경관|
|04 북문 바깥 길목|남측 접근|피란민 짐/목책 흔적, 산문 배경|
|05 폭포 아래 바위턱|남측 건조 접근|바위, 소나무, 폭포 원경/물소리|
|06 나무다리 위 길목|서측 접근|협곡·교량 원경, 장작/운반 흔적|
|07 북문 쉼터|남서측 접근|민가/낮은 담장·당산나무 방향, 구조 이전|
|08 창고 앞 길목|동측 접근|목조 창고·낡은 자루/화물|
|09 아랫마당 길목|서측 공유 외곽|사찰 담장/석등/소나무, 신수 방향|
|02,10|없음|직접 연결|

01: A 생활 공간→B 장승/돌담/경계→C 그늘진 오르막/정상 전투 구도. 출발 경로 실측 10–14m 및 8–12초 실제 모션 검증 목표, 실제 속도 1–1.4m/s. 원래 start 및 첫 사선 불변. 주모는 비전투 NPC; HMAP 전투 unit 금지. 기존 3D asset village_woman은 외형 후보(주모 확정 아님). master katalog에 생활 등불/평상 전용 모델 없음 확인; monster lantern.glb 대체 금지. 실제 기존 hut/shed/장작/통나무/바구니/석등 등 배치하고 부족한 평상 및 처마등 2~3개, 주모 생활 복식·동작은 ART/MR-1에 정확한 위치 소켓 인계. 모닥불/과녁/이정표는 공통 자동 배치에 맡김. 주모 대사: 기존 arrivals[1]·optional[1].archer 핵심 정보만 보존, 새 사건/스포일러 금지. §8.1의 원문 대사/모션/카메라 blend 계약은 MR-1/Story 소유.

## 검증 / 출시
실제 compiler strict + 원 Plan assess, 전투 영역 물리/재질·기존 actor/prop/world XYZ 및 원래 지형 경계 비교. 실제 camp 6~8m usable zone, dry support, full-terrain **검수 전용** movement route; 전투 playBounds 그대로. 캠프 내부/외곽에서 카메라 가림·랜드마크 실제 화면. 01 원본 연속 영상/주모/등불/평상/무암전 보행→1턴은 MR-1 연동 뒤 별도. F5 및 지형 검수만으로 실제 캠페인 통과로 표시 금지. 05 물막·주박목 및 03~10 실제 이벤트/컷씬/승패/저장/연계, 09/10 parity, 기존 01→02 직접 연결, 구판 저장, 운영 배포 모두 CTE3/MR 통합 수락까지 유지.
