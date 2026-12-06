# Act 4 concept references and reviewed scene seeds

A is the coastal base; B and C provide localized cliff/cave and wreck variations. The inland board guides stages 35 and 36. These images are references, not completed gameplay maps. Terrain remains subject to actual movement, collision, camera, art and encounter validation.

The implementation plan separates source facts, approved art direction and proposed geometry. Seven missing people are safe, four including Dosik require rescue, and two died before this journey. Successful rescue leaves eleven alive. Individual child identities and kinship are not invented.

Reviewed seed batches cover stages 31–40 with 54 dialogue lines and 15 objective/result UI strings, 69 IDs total:
- dialogue-seeds-31-35-36-reviewed-final.json: 19 IDs; Gemini 4 Argon → independent parent review → Gemini 4 Argon final.
- dialogue-seeds-32-33-34-37-reviewed-final.json: 22 IDs; Gemini 3.1 Pro → independent parent review → Gemini 3.1 Pro final.
- dialogue-seeds-38-39-40-reviewed-final.json: 28 IDs; Gemini 3.1 Pro → independent parent review → Gemini 3.1 Pro final.

These are scene seeds, not proof of game implementation. Preserve exact text and actual-scene conditions. Ship only after the referenced boat movement, blocked sightline, visible exit, door fall, hand rescue and NPC passage have been verified. Do not invent a cause for the two prior deaths or grant a permanent skill from a scenario-only interaction. A scene skip must not create false presentation receipts.

This documentation-only commit does not unlock the campaign or change runtime code.

## 후속 Full 3D 제작에 계승하는 31·40장 계약

현재 정식 CTE 캠페인은 1–10장이다. 아래는 2026-11-03~04에 결정·발행된 4막 설계와 검수에서 계승할 내용이며, 31·40장의 Full 3D 구현 완료를 뜻하지 않는다. 구판의 횡스크롤 실행기·컨트롤러·픽셀 이동 제한은 퇴역했다. 원천 지도·원화·대사·세이브 이행은 별도로 보존한다. 과거 지지면 이름이나 픽셀 좌표를 CTE의 미터 좌표로 그대로 적용하지 않는다.

### 전투·구조·귀환

- 40장 채택안은 고유 적 42체(필수 대보스 1·중보스 2 포함), 주민 4명과 배 2명/고지대 2명의 구조·귀환이다. 39장의 보스는 선택이다. 주민·생존 동행의 안전 귀환, 전투가 실제로 잠잠해진 뒤의 대기, E 상호작용, 결과·정산·저장·재접속을 모두 포함한다. 적을 모두 제거했다는 이유만으로 귀환과 결말을 생략하지 않는다. 구판은 살아 있는 적이 없어야 귀환이 시작됐으며, 별도의 새 처치 할당량을 추가하지 않았다.
- 실종 13명은 기존 안전 7명·이번 구조 4명·이전 사망 2명, 생존 11명으로 정산한다. 기존 결말 13행과 표시 영수증을 보존한다. 아이의 신원·가족관계·두 사망의 원인을 임의로 만들지 않고, 장면 한정 상호작용으로 영구 기예를 주지 않는다. 후속 서사 결정은 [서사 정본](../STORY_CANON.md)과 조항별로 대조한다.
- 당초 40장의 전투와 귀환을 합한 18–20턴 목표는 사용자 결정으로 **40장만 총 23턴 예외 허용**으로 바뀌었다. 31장은 기존 20턴 기준을 유지했다. 다른 장의 기준이나 새 Full 3D 맵의 수치를 자동으로 바꾸는 승인이 아니다. 동행 전원 생존은 보편 합격조건이 아니며, 장에서 생존을 요구하는 NPC/동행과 구별한다. 실제 사상자·자원 손실은 그대로 기록한다.
- 겹친 전후방 압력·상하층 이동·멀리 도망간 잔여 적을 단순 HP 부족으로 해석하지 않는다. 현재 연결된 지지면, 몸체 간격, 접근·후퇴 경로와 실제 유용한 공격/지원부터 확인한다. 시간 목표만 맞추기 위해 적·체력·대사·호송·목표를 줄이지 않는다. 최종 40장 지형·조수·적 구성·두 사수의 채택 배치를 보존하며, 나중의 40장 사다리 사수 전용 활성화 cell/동쪽 2360px 후퇴 제한 제안은 **철회**됐다. 31장 상단 사수의 구판 6170px 후퇴 제한도 현행 CTE의 물리 규칙이 아니다. 유효한 의도는 단절된 청소 동선을 만들지 않되, 오래된 저장·충격으로 다른 층에 있는 배우를 순간이동시키거나 복귀 발판까지 차단하지 않는 것이다.

### 경고·전술·검수

- 표시된 고정 지점 공격은 표적이 실제로 경고를 보고 대응 기회를 사용한 다음 아군 경계가 지나면, 일반 거리 band 때문에 영구 대기하지 않고 정상 발사 또는 안전 취소로 해소돼야 한다. 미관측·미응답·같은 경계·죽은/조종된/운반된 배우를 조기 승격하지 않는다. 기존 적 행동 상한을 늘리거나 표적·피해·회피 기회를 바꾸지 않는다. 현행 몬스터 경고의 소유자는 `monsterPatterns.readyMonsterWarning`이며 구판 Stage40 전용 예약기는 제거했다.
- 고지 사격점은 적이 이동한 뒤에도 영구 유효하다고 가정하지 않는다. 현재 지지면·층과 동료 몸체를 확인한다. 해안 전진·계단의 Drop·하단 사격·지원 재합류는 선택과 비용을 갖는 전술이다. 구판 집중검수의 지원 선택 반경 650px 밖으로 분리했다가 실제 이동으로 재합류한 증거는 모든 3D 거리에 대한 승인값이 아니다. 조수는 보이는 상승·만조 상태와 마른 대피로를 사용하며, 실제 물 회수 피해와 적 공격 피해를 구분한다.
- `topAt`의 경계 clamp나 유한 높이는 실제 지지면 증거가 아니다. 몸체 여백·현재 접촉·연결과 남은 이동비용을 검사한다. 경고 대피 후보가 몇 개 실패했다고 피할 수 없다고 결론내리지 않는다. 경고가 가리킨 배우의 이동·남은 자원을 확인하며, 무관한 동행의 행동을 표적의 회피로 세지 않는다.
- 관통·돌진·반사·폭발은 종점 하나가 아닌 실제 전체 경로의 적·아군·주민 피해를 구별한다. 공격의 유효 효과와 회복/지원의 유효 효과를 각각 관측한다. 원래 검수 컨트롤러의 피해 >30, 마지막 HP2에 대한 net >2 필터는 안전한 마무리와 지원을 놓친 **검수 오류**였고 게임 난도 하향 근거가 아니었다. 보편적인 무아군피해·희생허용 규칙도 새로 만들지 않는다.
- 준비 프로필과 실제 연속 성장, 분리된 팔과 같은 세이브의 공동 진행, Native DOM/시계 double과 브라우저 입력, 정상 신규 진입과 늦은 저장 이어하기를 구별한다. 실제 저장이 움직이는 화면보다 늦을 수 있으므로 좌표·자원·라운드를 확인한다. 정상 Continue 안내·착지·첫 프레임을 기다리되 상태를 주입하지 않는다. 종전 실패의 체력·성장·장비·동료·라운드는 그대로 이어간다.
- 조준 중 캡처는 실제 충전을 더 진행시킬 수 있다. 실제 각도·충전·피해를 계획값으로 정규화하지 않는다. 구판 ±1°/±10% 등 유한 표본의 최소 피해는 실기 피해 하한 보증이 아니다. 실제 가이드·아군 차폐·화면/HUD·기본 카메라·PC/터치를 확인한다. 구판 assist checkbox 제안은 실제 가이드가 이미 있음을 확인한 뒤 철회됐다. 브라우저 locale만 바꿨다는 이유로 영문 현지화나 터치 조작을 검증했다고 하지 않는다.

### 남겨둘 역사적 검수와 한계

구판의 반복 실패는 성공으로 다시 분류하지 않는다. 42체 전투 R21과 정확한 R21 저장의 정상 귀환·정산·reload R23이 연결된 역사적 증거다. 최종 통합 소스 `4d1681eb`의 실제 검수 `41741783067`은 31장 전체 전투·승선 R12와 40장 신규 첫 발사, 별도의 실제 R15 저장→전투 R19→귀환·13행·정산·reload R22였다. **최종 소스의 새 R1 전체 완주라고 합치지 않는다.** 구판 31·40장 저장의 위치·HP·성장은 유지됐고 표적은 정상 적 턴에 실제 행동했지만 이동하지 않았으므로, 후보 궤적을 실제 후퇴 증거로 쓰지 않는다. 후퇴 제한이 빨라진 원인이라는 인과도 입증되지 않았다.

그 판본은 `08c17f1f5e712f53c97253a70c44185030ad1437`/Pages `41745380688`로 발행됐고 공개 검수 `41745688559`에서 실제 R21→R23 귀환과 모바일 가로·세로 기본 Continue/충전 화면을 확인했다. 이는 현재 Full 3D의 합격 증거가 아니다. 주관적 재미·연속 1–39장 성장·보편 난도/성공률·모든 궤적 종점 가시성을 확정하지 않았다.

퇴역한 16개 검토 문서, 정확한 실패/저장 기록 및 러너는 원격에 보존된 [고정 원문 트리 `44424c083cd3664c15bc21e29cffa67f4ff52626`](https://github.com/sys8994/honro/tree/44424c083cd3664c15bc21e29cffa67f4ff52626/tools/stage40-qa)에서 복구한다. `FAILURE-PATTERNS.md`는 최초 4회 실패부터 조준·동료 차폐·조수·연결·활성화·지원·경고·최종 예외 승인까지의 역사이고, `PACING-REVIEW.md`의 40장 제안 철회와 `FINAL-INTEGRATION-20261104.md`가 마지막 결정을 기록한다. 현재 제작 지침을 얻기 위해 그 러너나 16문서를 다시 조합할 필요는 없다.
