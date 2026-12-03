# 01 주막 자연 지형 재작업 — 사용자 검토 후보

현재 사용자 검수 대상은 자연 원천을 계승한 [1장 주막 미술 마감 v3](STAGE01_TAVERN_ART_HANDOFF.ko.md)이다. 아래는 인계 시점의 v2 근거다.
2026-12-03 KST. 사용자 반려/추가 미술 디렉션 우선. 1장만 작업. 기존 운영 및 다른 장 변경 없음.

## 상태 및 장애 원인
- 기존 원격 545ebd6(19:45:16 KST): 자연 후보 조사 코드만 커밋, 해당 커밋 Actions 실행 없음. 이전 프로세스/미커밋 작업 공간은 접근 불가. 과거 정체 원인 확정 불가.
- 기존 후보 코드의 최대 72회 A* (각 6500 방문) 제거. 후보별 독립 실행 100초 timeout, 지형 원천을 경로 검사 전에 저장. 실패 [run 47099615768](https://github.com/sys8994/honro/actions/runs/47099615768)는 각각 0.9~1.1초 내에 종료됐으며 실제 산세 훼손이 아니라 west 확장으로 이동한 cliff attachment 격자 인덱스 두 개를 raw row diff로 잘못 판단. 세계 좌표/edge 방향/side/along 보존 비교로 수정.
- [run 47100007241](https://github.com/sys8994/honro/actions/runs/47100007241): A/B/C 각각 1.447/1.291/1.317초, 모든 전투 원천 보존 통과. A 실제 3D 검사 통과. B/C는 에디터 hydrology pool-area-limit로 촬영 전에 탈락; 세 후보의 실제 화면 비교까지 완료한 것은 아님.
- A 후보의 원래 자연 빈터 중 첫 후보보다 남쪽(3.5,36.9)으로 주막을 조정. B/C 수계를 수정하거나 hard gate를 우회하지 않음.
- [run 47101202956](https://github.com/sys8994/honro/actions/runs/47101202956): strict 및 실제 브라우저 촬영 success. 산세/재질/원래 배우/수계/Play Bounds 보존, 주막 및 소품은 실제 기존 editor placement. 데이터/사진 결과 commit cfbec02945dd124ed99695c8f71a3574f967b893.

## 원천 및 수치
- 원본: `topview/editable/cte/act1-01/pre-rest.final.hmap.json`, original plan seed 129061. 기존 반려된 final.hmap.json은 덮어쓰지 않는다.
- 채택 자연 원천: `topview/evidence/mr-map/01/natural-rework/v2/candidates/A-context.hmap.json` (원래 seed 9201 context extension, 서쪽 32m 확장). 새로운 후보 `.../v2/refined/final.hmap.json`, `final.receipt.json`, `rest-assessment.mapplan.json`, `natural-rest.receipt.json` 및 `browser-report.json`.
- 휴식터 저작 단계에서 높이 변경 0, 재질 변경 0, 기존 entity 변경 0, water 변경 0. 신규 고정 소품 6개: 기존 hut, 장작, 바구니, 상자, cut-log, 장승. HMAP Location rest-act1-01은 논리 영역만. 편집기의 영역선은 최종 미술 요소 아님.
- 실제 출발 (3.4,39.4,-0.022) → (6.1,41.3,0.016) → (7.6,44.1,0.081) → 기존 start (11.2,46.8,0.183). 실제 10.98m, 상승 0.205m, 하강 0, 양방향 dry walk 검증. 1.2m/s 가정 9.15초; 실제 연속 보행 시간 아님. 기획 초기 상승 목표 0.6~1.5m 미달은 자연 원천/수계 보존을 우선한 후보의 약점.
- packet cte1-d0bb49250e16e362. actual editorIssues=[], pageErrors=[], PC 1204×788 및 portrait 557×1009 canvas. 주모 및 설오는 임시 검사용 actor preview만(전투 배우는 canonical에서 유지). 런타임 연출, 저장, 첫 교전 실제 재검증은 아직 미완.

## 실제 미술 판단 및 남은 문제
- [반려본](https://github.com/sys8994/honro/blob/pilot/act1-cte3-production/topview/evidence/mr-map/01/02-rest-ground.jpg) 대비 인공 광장/경계 사면/동일 흙 타일 덮어쓰기를 제거했다. 건물 뒤/옆의 기복과 수목 유지. 자연 지형 위 생활 흔적이라는 방향이 명확히 개선.
- [새 저각](https://github.com/sys8994/honro/blob/pilot/act1-cte3-production/topview/evidence/mr-map/01/natural-rework/v2/refined/01-tavern-low.jpg), [세로](https://github.com/sys8994/honro/blob/pilot/act1-cte3-production/topview/evidence/mr-map/01/natural-rework/v2/refined/07-tavern-portrait.jpg), 같은 폴더의 02~06 실제 경계/산길/전술/전체 캡처.
- 미술 최종 수락 보류: 기존 큰 바위가 전경 일부를 가리고, 측면 카메라에 소나무가 배우를 가리는 경우가 있다. 기존 자연 지형을 더 깎거나 장식으로 숨기지 말고 먼저 카메라/주모 및 쉼 위치/필요한 최소 외곽 소품의 위치를 조정한다. 주막과 전장 사이 분위기 전환이 아직 약하다.
- 필요한 생활 등불 2개 및 평상, 실제 모닥불/상호작용, 주모의 생활 복식·동작/대사 없음. 소켓은 receipt에 기록. 승인된 기존 모델과 MR-1/ART 공동 계약이 필요하며 공통 런타임 중복 구현 금지. 실제 주막 저각/PC/세로 미술 수락 및 약 10초 무암전 연속 보행/저장/기존 전투 수락 후에만 canonical 및 master 통합. 기존 반려본과 새 후보를 모두 보존.
