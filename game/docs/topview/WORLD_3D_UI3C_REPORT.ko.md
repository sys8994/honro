# Full 3D UI-3B2/3 · UI-3C 운영 통합

기획 기준은 [UI-3 §6](WORLD_3D_UI3_PLAN.ko.md) I–II 및 [휴식터·여정 저장 계약](WORLD_3D_MAP_REST_PLAN.ko.md) §2–4다.

| 단계 | 소스 SHA | 근거 |
|---|---|---|
| I · UI-3B1/Polish/UI-TYPE 통합 | `0d55975a61456b0c05ebb18507b7050c4e53c0d3` | [정비창·입력·저장 키 검수](WORLD_3D_UI3B_REPORT.ko.md#6-i--운영-통합-검수) · [I단계 Pages 배포](https://github.com/sys8994/honro/actions/runs/47083654575) |
| II · UI-3B2/3 및 UI-3C 실행 | `ebb41a3dea5478580fb8ce74c936312ca8a5cf8f` | [브라우저 저장·카메라 실측](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3-integration-evidence/phase-II.json) · [master 배포 이력](https://github.com/sys8994/honro/deployments) |
| MAP-REST 착수 전 보완 | `7f2bbcb6da25c77845b86dd5088807f1ce7f509e` · `d5ed4a1d37c1727b2eee20f37d7c7653ca1925e4` | [보완 검수](#map-rest-착수-전-보완) |

## 반영 내용

- 흑칠 키트와 UI-TYPE을 허공터 선택판, 읽기 전용 기예·장비 상세, 설정·일시정지·확인·저장 복구, 보상·결과, 여정첩과 휴식터 진입 조작에 연결했다. 타이틀 원화, 큰 초상 대사, 기존 턴·성장 표시와 실제 3D 기예 시연을 재사용했다. 허공터의 경지는 고정된 두 버튼과 8단계 눈금으로 조절한다.
- 일반 타이틀의 주 행동은 신규 프롤로그 또는 기존 휴식터다. 저장된 일반 전투의 휴식터에는 ‘전투 재개’와 ‘처음부터 다시 걷기’를 둔다. 다른 허용 휴식터를 보거나 허공터를 오가도 저장 전투의 장과 세션을 유지한다. 긴급 직결과 전장 필수 대사는 기존 체크포인트를 우선한다.
- 여정첩은 현재 휴식 위치, 최신 진행, 저장된 전투와 선택 위치를 함께 표시한다. 닫으면 같은 화면과 입력 초점으로 돌아온다. 새 전투는 교체 확인과 목적지 로드를 거쳐 시작한다. 정비 투자는 보관된 전투와 분리해 새 전투에 적용한다.
- 일반·UI 검토·CTE2 검토·CTE2와 UI 결합 검토는 독립 기록을 사용한다. 기존 XY·디버그·Workshop 보호 경로와 지도 판본 전환, 분할 원정 정책을 유지한다. CTE2의 공개 선택 주소와 CTE3 제작 브랜치를 보존했다. MAP-REST 지형과 출발 연출, UI-4, EQ-1은 별도 작업이다.

## 허공터 복귀 후속

새 여정의 첫 휴식터에서 모바일로 허공터를 왕복할 때 휴식 위치 속성이 일반 기록에 추가됐다. 복귀가 도착 처리를 다시 호출하면서 생긴 변경이다. 같은 휴식터 화면과 입력 초점만 복원하도록 수정했다. 모바일에서 실제 A01 명중과 소환·설치 유지 확인 뒤, 허공터 입장 전과 복귀 후 일반 프로필 및 브라우저 저장의 전체 값이 같았다. 저장 전투가 있는 세로 화면에서도 정비 투자·수련·전투 재개를 재확인했다.

## 실제 검수

| 검수 | 관찰 |
|---|---|
| PC 1360×900, 세로 터치 390×844, 가로 터치 667×333 | 정상 타이틀과 휴식터 진입, 여정첩 닫기와 초점 복원, 정비, 허공터 경지 변경, 취소, 새로고침·재개를 조작했다. 조준 시점과 PC 전술 시점 회전을 비교했다. 세로 안내문과 네 버튼이 서로 겹치지 않고 버튼 높이·폭 44px 이상인 것을 확인했다. |
| 전투와 성장 분리 | 같은 세션의 턴·배우 위치·HP·기력·장착을 재개 시 비교했다. 휴식터의 수련 1단은 기존 전투에서 0단으로 유지됐으며, 확인 후 시작한 새 전투에 1단이 반영됐다. |
| 다른 목적지와 로드 실패 | 1장 저장은 3장 휴식터를 보는 동안에도 유지됐다. 3장 지형 요청에 503을 주입하자 기존 전투가 남았고, ‘다시 시도’에서 로드가 성공한 뒤 3장 새 세션으로 교체됐다. 3장 해금은 별도 테스트 기록을 준비했다. |
| 허공터 회귀 | 84개 선택지의 탐색, 4인·경지 8·상시 기예 전환, 배치된 효과 보존, 옛 기록 속 비행 중 화살 위치 재개를 확인했다. |
| 대사·결과·복구 | PC·세로·짧은 가로의 프롤로그, 큰 초상 대사, 설정, 막 엔딩 및 짧은 가로 턴·일시정지·결과를 렌더했다. 손상된 UI 검토 기록의 재읽기를 조작해 잠금과 원문을 보존하고 일반 주소에서는 정상 진입을 확인했다. 결과 화면은 격리된 패배 상태로 검사했다. |
| CTE2 회귀 | 01 진입 및 월벽시 시연, 02 필수 컷신, 고저차 사격, 상여 운구 재개 및 재시도를 검수했다. 기존 지형 패킷과 웹 자산 원장은 기준과 일치했다. |

[저장 전투가 있는 휴식터](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3-integration-evidence/saved-battle-hub.webp) · [세로 휴식터](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3-integration-evidence/portrait-saved-battle.webp) · [여정첩](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3-integration-evidence/journey-map.webp) · [짧은 가로 허공터](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3-integration-evidence/practice-667.webp) · [3장 로드 실패와 재시도](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3-integration-evidence/replacement-load-failure.webp) · [세로 대사](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3-integration-evidence/dialogue-390.webp) · [짧은 가로 결과](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3-integration-evidence/result-667.webp) · [검토 기록 복구](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3-integration-evidence/profile-recovery.webp)

II단계 초기 Windows 빌드는 지형 베이크 검사에서 중단됐다. 당시 네이티브 런타임 단계로 프로그램을 생성하고 지도와 웹 원장의 바이트를 대조했다. 분할 원정과 후속 막 종결의 저장 분기는 공용 회귀를 사용했다.

## MAP-REST 착수 전 보완

| 항목 | 조치 및 확인 |
|---|---|
| 휴식터 장비 정비 | 저장된 일반 전투가 있어도 Full 3D 휴식터에서 소유 장비를 교체할 수 있다. 전투 중, 강제 재개, 분할 원정, 잠긴 기록에는 기존 제한이 적용된다. 진행 저장은 전투에 이미 확정된 장비와 효과를 들고 있으며, 일행 보관함의 장착은 다음 전투에 적용된다. |
| 실제 브라우저 저장 검수 | PC 1440×900과 세로 터치 390×844에서 낡은 깃매듭을 착용한 채 휴식터에서 솔바람 화살통으로 교체했다. 재접속 전후 저장 전투 전체가 동일했다. 같은 세션에서 평사 1경지와 장착 목록, 공격력 1.785 및 평사 피해 배율 1.06을 확인했다. ‘처음부터 다시 걷기’를 선택한 새 세션에는 화살통, 공격력 1.75 및 평사 배율 1.00이 적용됐다. 실제로 발사한 평사의 초기 피해값도 각각 81.36과 75.25였으며, 투사체 기록의 장비·경지·배율이 일치했다. 두 번째 장비는 테스트 기록에 기존 획득 절차로 지급했다. |
| [공개 모바일 CI](https://github.com/sys8994/honro/actions/runs/47087349711) | 1장은 조준 입력을 놓은 뒤 남은 오차가 2.091°여서 허용값 2°를 넘겼다. 조작의 중립 복귀 뒤 오차를 확인하도록 수정하고 2° 기준, 조준 중 위치 및 이동력, 실제 평사 명중 검증을 유지했다. 5장은 테스트가 ‘처음부터 다시 걷기’를 눌러 교체 확인창에서 멈췄다. 수정 전에도 5장 이동과 발사는 동작했고, 10장 단독 재개도 동작했다. 수정한 재접속 검사로 5·10장의 새로고침 전후 세션, 판본, 턴, 활성 동행, 위치, 이동력 및 발사 수가 일치했다. |
| 구형 저장과 지도 판본 | 구형 프로필의 스키마 5, 장비 초기화, 저장 오류 진단을 명시해 11건을 통과했다. 실제 23장 내보내기 원본을 고정한 상태에서 지도 판본 전환, 현재 판본 비행 중 저장의 3회 왕복, 소모·성장·보상 중복 방지를 확인했다. 두 검사는 기존 런타임 계약에 맞춰 입력과 기대값을 교정했다. |
| Windows 전체 빌드 | POSIX 경로로 베이크 지문을 계산한다. 같은 물 경계의 순서와 같은 평면의 삼각형 분할이 달라졌을 때는 좌표·판본 계산·충돌면·정점 속성을 대조한다. 표준 `npm run build`로 네이티브·어댑터 20개를 생성했다. 재압축된 지도 13개의 내용은 배포판과 바이트 단위로 같았고 gzip 헤더의 운영체제 표기만 달랐다. 기존 지도와 판본, 압축본, 웹 원장을 유지했다. 지형 검사 3건과 지도·충돌 회귀 23건을 통과했다. |
| 장비 상세와 여정첩 | 기존 패널 정렬과 글꼴을 유지하면서 상세 삽화를 112→124px, 좁은 화면에서 88→100px로 키웠고 상세 본문 간격을 줄였다. 일반 휴식터 여정첩의 1536×1024 지도 이미지가 로드되어 실제로 그려진 뒤 PC와 세로 화면에서 위치 표식, 닫기, 전투 재개 버튼을 확인했다. 터치는 Chromium 에뮬레이션으로 검수했다. |

[PC 장비 상세](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3-integration-evidence/followup-equipment-pc.webp) · [세로 장비 상세](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3-integration-evidence/followup-equipment-touch.webp) · [PC 지도 로드 완료](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3-integration-evidence/followup-map-ready-pc.webp) · [세로 지도 로드 완료](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3-integration-evidence/followup-map-ready-touch.webp) · [브라우저 수치·저장 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3-integration-evidence/followup-checks.json)

공용 2D VM 여정 검사의 도착 서술 기대값 불일치는 이번 변경을 빼고 운영 기준의 런타임을 적용한 상태에서도 재현됐다. 이번 검수는 실제 Full 3D 여정과 저장을 기준으로 진행했다.
