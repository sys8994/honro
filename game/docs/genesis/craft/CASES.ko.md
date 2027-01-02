# 그때 무엇이 어긋났나

[조사 범위와 결정 쟁점](README.ko.md) · [장면별 원칙](PRINCIPLES.ko.md)

**읽는 법**　‘전언’은 저장소가 사용자 판단으로 전한 내용이다. 따옴표 속 게임 문구와 구분한다. ‘기록’은 당시 작성자의 보고, ‘화면’은 보존된 컷에서 보이는 것, ‘구현’은 코드·테스트가 표현한 조건이다. 사용자 언급이 없으면 직접 판단은 미확인이다. **추론**은 이번에 복원한 기대와 손실이며 승인 사항이 아니다. 경과는 연결한 판본까지 추적했다. 옛 장 번호와 구현은 그 시대에만 유효하다. 원칙 번호를 누르면 예외와 질문으로 돌아간다.

## 찾아보기

| 사례 | 순간 |
|---|---|
| [C-001](#c-001) ~ [C-010](#c-010) | 주막, 수레, 고사목, 혼매듭, 출구와 통나무 |
| [C-011](#c-011) ~ [C-020](#c-020) | 사건 개입, 연격, 충전, 소환, 경고와 기회 |
| [C-021](#c-021) ~ [C-024](#c-024) | 미니맵, 증원, 대화 구도와 가리키는 손 |
| [C-025](#c-025) ~ [C-033](#c-033) | 발화 자격, 걷기, 착석, 눈맞춤과 물기 |
| [C-034](#c-034) ~ [C-038](#c-038) | 얼굴 원복, 가족, 첫 바다와 손잡기 |
| [C-039](#c-039) ~ [C-051](#c-051) | 원근, 조준 시점, 여울, 비탈, 착지와 들것 |
| [C-052](#c-052) ~ [C-058](#c-058) | 발사점, 산포, 취소, 반사 |
| [C-059](#c-059) ~ [C-064](#c-064) | 무기와 동물 소리, 타종, 음악과 침묵 |
| [C-065](#c-065) ~ [C-072](#c-072) | 합류, HUD, 손짓, 휴식터와 저장 |
| [C-073](#c-073) ~ [C-079](#c-079) | 수비, 밀림, 공격 기회, 퇴로와 호송 |
| [C-080](#c-080) ~ [C-084](#c-084) | 뿌리, 물속 암시, 청동 종, 석등, 첫 멎음 |
| [C-085](#c-085) ~ [C-092](#c-092) | 인사, 야영, 진입 직전, 편집 기본값, 곡명, 도약, 재질, 글자 |
| [C-093](#c-093) ~ [C-096](#c-096) | 처마, 얼굴, 불가와 폭포의 거리 |
| [C-097](#c-097) ~ [C-104](#c-104) | 회귀망령, 견인, 차폐, 형기혼, 부적, 경험치와 저장 실패 |
| [C-105](#c-105) · [C-106](#c-106) | 바람계, 원경과 줌 |
| [C-107](#c-107) ~ [C-110](#c-110) | 지붕 발판, 소나무, 담허의 나이와 계단 |
| [C-111](#c-111) ~ [C-116](#c-116) | 4막의 옹벽 같은 절벽, 공사장 같은 목탑, 탑 안의 계단, 북쪽을 막는 벽 |
| [C-123](#c-123) ~ [C-125](#c-125) | 돌아선 장승골의 문틈, 해법의 무게, 떨어진 부적 |

## 주막에서 고개까지

<a id="c-001"></a>

### C-001 · 수레를 끼고 선 산개 두 마리

**전언·화면**　[B0의 12월 23일 요약](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/genesis/GENESIS_G0_B0_CRAFT_C1_PLAN.ko.md?plain=1#L41-L49)은 M1에서 짐승들의 시선이 설오와 무관해 위협이 약했다고 전한다. [G0-A 여정 1행 왼쪽](https://github.com/sys8994/honro/blob/c6ed6db33b67d152ee0137030b6d6db3f5312c44/game/docs/topview/genesis-g0/journey.jpg)에서 설오 오른쪽 위와 아래 두 산개의 머리는 모두 화면 왼쪽을 향한다. 둘의 위치에 비해 몸통 축이 엇비슷하다. [수레 앞 배치](https://github.com/sys8994/honro/blob/c6ed6db33b67d152ee0137030b6d6db3f5312c44/tools/rebirth/map-m1/story.mjs#L19-L30)는 산개 셋의 자리를 준다. 화면의 둘을 특정 ID와 일대일로 맞추거나 이 한 컷으로 감지 여부·회전 원인을 정할 수 없다.

**이력 대조**　[11월 28일 평면 탑뷰 배치](https://github.com/sys8994/honro/blob/1f1457823394edf20e2aa0337ded49790ee568c0/topview/src/campaign-field.mjs#L36)부터 [G0-A의 seat](https://github.com/sys8994/honro/blob/c6ed6db33b67d152ee0137030b6d6db3f5312c44/topview/src/campaign-field.mjs#L174-L201)까지 적의 초기 방향은 (−1, 0)이다. 배치 이력에서 같은 축을 주는 출발점은 찾았다. 다만 [방향 선택](https://github.com/sys8994/honro/blob/c6ed6db33b67d152ee0137030b6d6db3f5312c44/topview/src/character-motion.mjs#L31-L36)에서 예고·동작이 개입하고 [실제 그리기](https://github.com/sys8994/honro/blob/c6ed6db33b67d152ee0137030b6d6db3f5312c44/topview/src/world3d-actors.mjs#L900-L907)에서 보간된 방향도 쓰인다. [M1 짐승의 고갯짓](https://github.com/sys8994/honro/blob/c6ed6db33b67d152ee0137030b6d6db3f5312c44/topview/src/rebirth/m1/beasts.mjs#L267-L281)은 깨어난 정도와 개체별 박자에 따라 흔들린다. [그 강도](https://github.com/sys8994/honro/blob/c6ed6db33b67d152ee0137030b6d6db3f5312c44/topview/src/rebirth/m1/beasts.mjs#L306-L311)에는 동작이나 각성 여부가 들어간다. 이 고갯짓만으로 어느 상대를 인지했는지 알 수 없고, 첫 컷이 초기값을 그대로 그렸다는 증거도 부족하다.

**추론**　적의 빨간 막대는 누구를 노리는지 알려 주지 않는다. 위아래에서 같은 사람을 쫓는다면 서로 다른 각도에서 그 사람에게 주의를 기울이는 모습이 포위의 증거가 된다. 그 관계가 없으면 바로 옆까지 가도 아직 장면이 시작되지 않은 듯하다. 같은 소리를 듣는 무리라면 평행한 자세도 설득력이 있다. **경과**　[아군 필터와 고정 축에 관한 주석](https://github.com/sys8994/honro/blob/c6ed6db33b67d152ee0137030b6d6db3f5312c44/topview/src/deploy-facing.mjs#L4-L14)으로 몬스터용 수정의 존재·삭제를 입증할 수 없다. 확인된 선례는 [C-003](#c-003)이다. [P-001](PRINCIPLES.ko.md#p-001)

<a id="c-002"></a>

### C-002 · 출발 인사 직후 주모가 경고한 혼매듭

**전언·구현**　[B0](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/genesis/GENESIS_G0_B0_CRAFT_C1_PLAN.ko.md?plain=1#L51-L57)는 길에서 만날 표식이 주막 바로 앞처럼 느껴졌다고 전한다. [“혼매듭을 지나거든 발밑을 봐요”](https://github.com/sys8994/honro/blob/c6ed6db33b67d152ee0137030b6d6db3f5312c44/topview/src/rebirth/m1/walk.mjs#L149-L160)는 출발 경과 시간에, 설오의 확인 대사는 통과 신호에 묶였다. [배치의 .17](https://github.com/sys8994/honro/blob/c6ed6db33b67d152ee0137030b6d6db3f5312c44/tools/rebirth/map-m1/story.mjs#L55-L69)은 길 위에 신호 영역을 놓는 비율이다. [실제 경로 계산](https://github.com/sys8994/honro/blob/c6ed6db33b67d152ee0137030b6d6db3f5312c44/topview/src/tavern-v4-route.mjs#L67-L92)은 통과 지점과 [바라볼 물체의 부착 좌표](https://github.com/sys8994/honro/blob/c6ed6db33b67d152ee0137030b6d6db3f5312c44/topview/src/tavern-v4-route.mjs#L48-L53)를 구별한다. [가시성 검사](https://github.com/sys8994/honro/blob/c6ed6db33b67d152ee0137030b6d6db3f5312c44/topview/src/rest-layout.mjs#L610-L620)는 그 지점에서 보이는지 다룬다.

**배치 대조**　01장 [정식판의 매듭 신호](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/topview/editable/cte/act1-01/final.hmap.json#L21358-L21367) → [M1](https://github.com/sys8994/honro/blob/e752f4c591705f317a0a55d46d563c6c41badf15/topview/editable/cte/act1-01/final.hmap.json)·[G0-A](https://github.com/sys8994/honro/blob/c6ed6db33b67d152ee0137030b6d6db3f5312c44/topview/editable/cte/act1-01/final.hmap.json)의 수평 직선거리를 각각 쟀다. 길 시작 영역(`v4-trail-00`) 중심 (−20.7, 60.2)에서 통과 영역(`v4-event-knot`) 중심까지 약 19.6 → 10.7m다. 주모 자리(`v4-tavern-host`) 중심 (−22.6, 59.7)에서 [매듭을 단 소나무](https://github.com/sys8994/honro/blob/c6ed6db33b67d152ee0137030b6d6db3f5312c44/tools/rebirth/map-m1/build.mjs#L26-L32) 좌표(`rest-v3-boundary-0`)까지는 약 21.65 → 14.39m다. [소나무와 매듭의 원배치](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/topview/editable/cte/act1-01/final.hmap.json#L4934-L4986)에서 소나무 좌표 (−4.9593, 72.2507)가 (−9, 64.4)로 바뀌었다. M1과 G0-A의 값은 같다. [출발 2행 가운데~3행 오른쪽](https://github.com/sys8994/honro/blob/c6ed6db33b67d152ee0137030b6d6db3f5312c44/game/docs/topview/genesis-g0/departure.jpg)에서는 주막에서 경고한 뒤 걷기 시작한다. 영역 간 거리와 밑동까지의 거리는 장식의 부착점·시선·길 따라 걷는 시간과 구별했다.

**추론**　‘지나거든’은 지금의 안전과 이후의 주의를 가른다. 이미 같은 마당에 있는 물건이라면 주모가 그것을 눈앞의 단서로 가리켜야 할 듯하고, 방금 보고 들은 것을 설오가 새삼 발견하는 박자도 떠버린다. **경과**　[지나며 속도를 늦추는 연기](https://github.com/sys8994/honro/blob/c6ed6db33b67d152ee0137030b6d6db3f5312c44/topview/src/rebirth/m1/walk.mjs#L65-L74)까지 있지만 처음 언제 보였는지는 미확인이다. 경고를 유지할지 가까운 사물을 짚는 말로 바꿀지 열려 있다. [P-002](PRINCIPLES.ko.md#p-002)

<a id="c-003"></a>

### C-003 · 7장 대사를 마친 휘겸은 왜 카메라를 보고 있었나

**전언·기록**　[12월 17일 FACE-START](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/BUG_LOG.md?plain=1#L27-L29). 새 아군들은 지도 한 축을 향했고 휘겸은 대사 중 잠깐 걸어온 방향에 남았다. 소단이 던진 소환수에도 방향 요청이 있었다.

**추론**　마지막 걸음은 장면을 위한 동작이다. 이제 지휘권이 넘어왔다는 사실은 일행이 다음 길을 보는 자세에서도 드러난다. 투척 직후에는 날아온 힘의 방향이 그 단서다. **경과**　[새 배치와 대사 종료](https://github.com/sys8994/honro/commit/40c6a4d4d74561793bff959b88c9fc4c17ccc077)에서 길 앞쪽과 투척선을 사용했다. G0-A는 [바뀐 목표·자리·파손에는 이전 방향을 재사용하지 않는 조건](https://github.com/sys8994/honro/blob/c6ed6db33b67d152ee0137030b6d6db3f5312c44/topview/src/deploy-facing.mjs#L64-L99)과 [저장 재개·소환·대화 종료 검사](https://github.com/sys8994/honro/blob/c6ed6db33b67d152ee0137030b6d6db3f5312c44/topview/tests/deploy-facing.test.mjs#L9-L55)를 둔다. 길 앞 5m나 산포각은 당시 수단이다. 저장된 고유 자세를 정렬할 이유는 없다. [P-001](PRINCIPLES.ko.md#p-001) [P-004](PRINCIPLES.ko.md#p-004)

<a id="c-004"></a>

### C-004 · 주막을 떠나 첫 조작을 받는 구간

**전언·기록**　[직접 걷기의 초기 긍정과 플레이 뒤 재기획 요청](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/genesis/GENESIS_G0_B0_CRAFT_C1_PLAN.ko.md?plain=1#L55-L57)은 별개의 판단 시점이다. [G0-A 통합 보고](https://github.com/sys8994/honro/blob/c6ed6db33b67d152ee0137030b6d6db3f5312c44/game/docs/topview/WORLD_3D_GENESIS_G0_INTEGRATION_REPORT.ko.md?plain=1#L33-L43)에 일어서기부터 66.24m 이동, 전장 인계와 가로 터치가 남았다. [입력 코드](https://github.com/sys8994/honro/blob/c6ed6db33b67d152ee0137030b6d6db3f5312c44/topview/src/rebirth/m1/walk.mjs#L84-L102)는 길이 돌아도 위로 밀면 앞으로 가고 가장자리에서는 옆 입력 일부도 전진으로 보낸다.

**추론·재검토**　내가 떠났다는 감각은 멈추거나 둘러본 선택이 무엇을 바꾸는지에 달릴 수 있다. 경치를 놓치지 않게 이끄는 도움과, 이미 갈 곳이 정해졌는데 계속 키를 누르는 비용이 한 입력에 겹친다. 재기획의 구체적 이유는 확인되지 않았다. [정지·후퇴·건너뛰기 검사](https://github.com/sys8994/honro/blob/c6ed6db33b67d152ee0137030b6d6db3f5312c44/topview/tests/m1-walk.test.mjs#L60-L133)가 보장하는 것은 신호 순서와 종점이다. 전 구간 수동·자동 중 어느 쪽도 확정하지 않는다. [P-004](PRINCIPLES.ko.md#p-004) [P-023](PRINCIPLES.ko.md#p-023)

<a id="c-005"></a>

### C-005 · 새 장소로 옮긴 증인이 옛 수레에서 나온다

**구현·화면**　[두 지문 수정](https://github.com/sys8994/honro/commit/bf1f6b9a05a972da6f01d84a71d52801dd9e0afd)에서 수레 뒤를 바위 밑으로 고쳤다. [여정 1행 왼쪽과 2행 왼쪽](https://github.com/sys8994/honro/blob/c6ed6db33b67d152ee0137030b6d6db3f5312c44/game/docs/topview/genesis-g0/journey.jpg)을 비교하면 수레를 지나온 뒤 등불과 바위 그늘에서 나무꾼을 만난다.

**추론**　증인의 은신처는 그가 뭘 볼 수 있었고 어떻게 살아남았는지를 암시한다. 멀리 두고 온 수레를 지목하면 플레이어는 숨은 다른 수레나 생략된 이동을 상상해야 한다. **경과**　새 장소와 등장 지문은 맞춰졌다. 정지 컷으로 몸을 내미는 전 동작을 확인할 수는 없다. [P-002](PRINCIPLES.ko.md#p-002)

<a id="c-006"></a>

### C-006 · 고사목에 이르기 전에 새 떼를 잡았다

**구현**　[M1 대사 분기 추가](https://github.com/sys8994/honro/commit/c43b8427e15731c8fd4ee8a701fc4e834e918073) 전에는 등불 상태로만 문장을 골랐다. [살아 있는 까마귀가 없는 경우](https://github.com/sys8994/honro/blob/c6ed6db33b67d152ee0137030b6d6db3f5312c44/shared/runtime/story-content.js#L16-L20)에 이미 벌어진 일을 돌아보는 문장이 생겼다.

**추론**　남들보다 먼저 쏜 플레이어만 듣게 되는 엉뚱한 현재형은 자신의 행동이 무효였다는 신호다. 설오는 눈앞의 결과를 보고 나무꾼의 통과를 궁금해할 수 있지만 보지 못한 과거까지 알 수는 없다. **경과**　분기는 생존 여부를 읽는다. 플레이어가 직접 전부 처치했다는 사실까지 입증하지 않는다. [P-003](PRINCIPLES.ko.md#p-003)

<a id="c-007"></a>

### C-007 · 당나무 아래 산군 사슴이 대화창에 잠긴 순간

**기록·구현**　[M1 마지막 수정](https://github.com/sys8994/honro/commit/e752f4c591705f317a0a55d46d563c6c41badf15)은 결전 컷의 시작·끝 시선과 화각을 바꾸고 카메라가 바뀔 때 수관의 투명도를 즉시 새 시점에 맞췄다. 같은 장소에서 렌즈가 움직일 때의 점진 변화는 남겼다.

**추론**　대화창 위로 온전히 서 있어야 할 위협이 잘리거나, 컷 직후 신목이 이전 렌즈에서처럼 비치면 사슴이 작아 보이고 공간 자체가 출렁인다. **경과**　구도와 가림 처리가 함께 바뀌었다. 모든 비율에서의 수락은 미확인이다. [P-008](PRINCIPLES.ko.md#p-008) [P-020](PRINCIPLES.ko.md#p-020)

<a id="c-008"></a>

### C-008 · 나무꾼의 말을 듣고 살아 있는 사슴 옆을 통과했다

**기획·구현**　[M1의 사건 조건](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_REBIRTH_MAP_M1_PLAN.ko.md?plain=1#L8-L12)과 [M1 끝의 실제 판정](https://github.com/sys8994/honro/blob/e752f4c591705f317a0a55d46d563c6c41badf15/shared/runtime/objectives.js#L64-L72)이 갈렸다. 증언과 출구 외에 [근방 문지기](https://github.com/sys8994/honro/blob/e752f4c591705f317a0a55d46d563c6c41badf15/topview/src/install.mjs#L367-L376)가 없어야 했다. [G0 명시 결정](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_GENESIS_G0_INTEGRATION_PLAN.ko.md?plain=1#L28-L32)으로 13m 차단과 오해할 안내를 걷었다.

**추론**　뿔 받기를 피한 사람에게는 그 회피가 이미 위협을 해결한 방법이다. 능선 도달 뒤에만 드러나는 살해 조건은 퀘스트 문장의 뜻과 성공의 기준을 동시에 바꾼다. **경과**　[G0 판정](https://github.com/sys8994/honro/blob/c6ed6db33b67d152ee0137030b6d6db3f5312c44/shared/runtime/objectives.js#L64-L71)과 [0처치·사슴 생존·거리 10.25m의 11턴 통과 기록](https://github.com/sys8994/honro/blob/c6ed6db33b67d152ee0137030b6d6db3f5312c44/game/docs/topview/WORLD_3D_GENESIS_G0_INTEGRATION_REPORT.ko.md?plain=1#L39-L41)이 만난다. [능선 선방문](https://github.com/sys8994/honro/blob/c6ed6db33b67d152ee0137030b6d6db3f5312c44/topview/tests/m1-lamp-retry.test.mjs#L26-L45)은 함수 검사까지다. [P-005](PRINCIPLES.ko.md#p-005)

<a id="c-009"></a>

### C-009 · 길을 밝힌 등불이 어디서부터 다시 시작할지도 바꾼다

**구현**　[M1의 마지막 점등 복귀](https://github.com/sys8994/honro/commit/cd3b54665c2dd7f4d1bccb82b29571f68af0808e)와 [저장 연동](https://github.com/sys8994/honro/commit/24bce528a067c94b0155d55287b0560d8cd9e66b) 뒤 [G0 결정](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_GENESIS_G0_INTEGRATION_PLAN.ko.md?plain=1#L30-L31)은 회복·안내·대사·결말은 살리고 전용 재시작·별도 저장·보상 변경은 제외했다.

**추론**　한 번의 점등이 ‘지금 무엇이 나아지는가’와 ‘죽으면 어디까지 잃는가’에 다른 약속을 건다. 후자는 위험을 감수할 시점까지 바꾼다. 당시 전용 재시작에 대한 사용자 불만은 미확인이다. **경과**　[일반 턴 기록 검사](https://github.com/sys8994/honro/blob/c6ed6db33b67d152ee0137030b6d6db3f5312c44/topview/tests/m1-lamp-retry.test.mjs#L18-L25)와 [턴 재개와 패배 뒤 다시 걷기를 구분한 보고](https://github.com/sys8994/honro/blob/c6ed6db33b67d152ee0137030b6d6db3f5312c44/game/docs/topview/WORLD_3D_GENESIS_G0_INTEGRATION_REPORT.ko.md?plain=1#L43-L44)를 구별한다. 패배 뒤에는 주막·미점등으로 돌아왔다. 점등 상태의 직렬화는 별도 엔진 검사였다. 체크포인트 일반에 대한 거부로 확대하지 않는다. [P-006](PRINCIPLES.ko.md#p-006)

<a id="c-010"></a>

### C-010 · 비탈 위에 쏜 한 발과 아래에서 뒤늦게 구른 통나무

**구현**　[비탈을 고르게 해 굴림을 잇고](https://github.com/sys8994/honro/commit/06f316f7e9fb7d9d66bc1ff0cc7d3f7eb9819a20) 나서도 방출 때의 활성 인물을 소유자로 읽었다. [G0-A 변경](https://github.com/sys8994/honro/commit/ec18bf84e833ad1ab51d1d7547672f9e4a52709f)은 파손 사건에 발사자와 발사 번호를 싣고 추가 접촉에도 넘겼다.

**추론**　내가 위험을 만든 뒤 차례가 넘어가도 누가 쏜 화살인지 바뀌지 않는다. 아래 선 적에게만 유리하게 적용되거나 재개 때 같은 나무가 또 때리면, 처음 경사를 읽고 세운 계획도 설명할 수 없게 된다. **경과**　[직격과 옆 대상, 낙하 추가 피해, 영웅의 위험, 미리보기와 재개](https://github.com/sys8994/honro/blob/c6ed6db33b67d152ee0137030b6d6db3f5312c44/topview/tests/rebirth-m1-pass.test.mjs#L53-L132)를 구분한다. [통나무가 미는 충격 뒤](https://github.com/sys8994/honro/blob/c6ed6db33b67d152ee0137030b6d6db3f5312c44/topview/src/rebirth/m1/pass-rules.mjs#L144-L154)에 [민간인 등 보호 대상](https://github.com/sys8994/honro/blob/c6ed6db33b67d152ee0137030b6d6db3f5312c44/topview/src/rebirth/m1/pass-rules.mjs#L114)은 직접 피해에서 빠진다. [당시 보고](https://github.com/sys8994/honro/blob/c6ed6db33b67d152ee0137030b6d6db3f5312c44/game/docs/topview/WORLD_3D_GENESIS_G0_INTEGRATION_REPORT.ko.md?plain=1#L42)는 같은 피해 상한 아래 아군도 사망할 수 있는 엔진 검사와 통나무를 풀지 않은 완주를 구분한다. 실제 오귀속을 사용자가 겪었다는 기록은 찾지 못했다. [P-007](PRINCIPLES.ko.md#p-007) [P-006](PRINCIPLES.ko.md#p-006)

## 한 행동이 끝나는 순간과 조작권

<a id="c-011"></a>

### C-011 · 구했는데 한참 뒤에 말하고, 바로 말하게 했더니 연격이 끊겼다

**전언·기록**　최초 반입판의 [HBUG-009](https://github.com/sys8994/honro/blob/8c22ddeb9520d3ef52fbe5936f5b3c8778f31324/game/docs/BUG_LOG.md?plain=1#L126-L130)는 9월 15일 요청으로 턴 도중 난입하던 증원과 사건을 팀 종료까지 미뤘다. 9월 29일 [HBUG-041](https://github.com/sys8994/honro/blob/8cdb52483c727f29bef5340e6ad9f0fddd446f69/game/docs/BUG_LOG.md?plain=1#L5-L10)은 구조 결과가 너무 늦어 즉시 사건과 정지 대사를 택했다. 같은 날 [HBUG-042](https://github.com/sys8994/honro/blob/812adaa6b99569b83fa1a7511fc6bfd4ad47ba4a/game/docs/BUG_LOG.md?plain=1#L5-L9)는 이 선택이 이동·연격을 잘랐다고 기록했다.

**추론**　사건을 일으킨 행동과 반응이 떨어지면 내가 누구를 구했는지 잊는다. 반대로 이미 날린 다음 발이 공중에 있는데 화면을 빼앗기면 결과를 잃는다. **경과**　조건과 행동 주체를 먼저 기억하고 그 행동의 비행·연격·피해 확인까지 기다렸다. ‘즉시’와 ‘턴 끝’ 양쪽이 깨진 사례다. 지금의 그룹 턴에 과거 캐릭터 턴을 복제할 이유가 없다. [P-004](PRINCIPLES.ko.md#p-004) [P-007](PRINCIPLES.ko.md#p-007)

<a id="c-012"></a>

### C-012 · 5장 받이진에서 살짝 맞자 다시 E를 눌러야 했다

**기록**　[9월 29일 의도](https://github.com/sys8994/honro/blob/8cdb52483c727f29bef5340e6ad9f0fddd446f69/game/docs/BUG_LOG.md?plain=1#L9)는 한 번 시작하고 제자리에 있으면 유지였다. [이튿날 재현](https://github.com/sys8994/honro/blob/d381c22a47bdbee8b44c35e3e12ccac809ebc0ba/game/docs/BUG_LOG.md?plain=1#L5-L9)에서는 담허의 좌표가 바뀌기 전 작은 충격만으로 속도까지 보는 접지 검사가 실패했다. 유지 중에도 시작 안내가 남았다.

**추론**　플레이어가 지키고 있는 것은 진의 자리다. 화면에 없는 속도값을 지키라는 규칙은 배울 수 없고, 반복 안내는 재입력이 필수라는 잘못된 학습을 만든다. **경과**　시작할 때 필요한 접지와 유지할 때 필요한 생존·범위를 분리하고 표시도 유지 상태로 바꿨다. 사망·실제 이탈·고리쇠 파괴는 여전히 중단 사유다. [P-013](PRINCIPLES.ko.md#p-013) [P-017](PRINCIPLES.ko.md#p-017)

<a id="c-013"></a>

### C-013 · 파진연격 착지 뒤 바로 등 뒤를 벨 수 없었다

**기록·구현**　[10월 10일](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/BUG_LOG.md?plain=1#L2031-L2036), 보너스 검술을 위해 걷기를 막은 반환문이 제자리 회전까지 막았다. 조이스틱도 흐렸다. [변경](https://github.com/sys8994/honro/commit/d3251bf780bbbca153e7e704453a8ca1bc6a9dd0)과 [퇴역 직전 검사](https://github.com/sys8994/honro/blob/e80106e6107a3981d000d6ccd7548c82aaf09eeb/tests/combo-landing-turn.mjs#L16-L32)는 양방향·키보드·합성 터치와 좌표·속도·자원 불변을 함께 본다.

**추론**　착지점은 이미 정한 대가다. 다음 적을 고르는 몸의 방향도 그 대가에 포함된다는 신호는 없었다. **경과**　접지 후 방향과 조준각만 바꾼다. 비행 중 선회나 추가 이동은 그대로 닫았다. 당시 합성 터치의 통과를 실기 확인으로 읽지 않는다. [P-004](PRINCIPLES.ko.md#p-004) [P-017](PRINCIPLES.ko.md#p-017)

<a id="c-014"></a>

### C-014 · 발사 버튼을 아직 누르고 있는데 다른 손이 쏴 버렸다

**구현**　[HBUG-095 후속](https://github.com/sys8994/honro/commit/55f048c6432f7d10cbec49d804b2d74147782cd9). 포인터 7로 충전하다 Space를 떼면 발사됐다. 다른 손가락의 취소도 충전을 지웠다. 허공터에서는 방어를 마친 뒤 처음 손을 떼자 다음 행동에서 한 발이 나갔다.

**추론**　누르고 있는 동안은 발사를 보류할 권리가 있다. 다른 손이 떨어지거나 이미 끝낸 차례의 손을 거두는 일에는 발사 의사가 없다. **경과**　시작한 입력을 구별하고 방어로 그 의사를 끝냈다. ‘어떤 해제든 발사’와 ‘다른 접촉이 오면 모두 취소’ 모두 원래 손의 의사를 잃는다. [P-021](PRINCIPLES.ko.md#p-021)

<a id="c-015"></a>

### C-015 · 짧게 눌러도 멀리 가는 만혼귀결

**전언·구현**　[반입판 HBUG-013](https://github.com/sys8994/honro/blob/8c22ddeb9520d3ef52fbe5936f5b3c8778f31324/game/docs/BUG_LOG.md?plain=1#L175-L179)은 같은 누름으로 초기 속도를 익힐 수 있게 증가 방식을 통일하고 후속 사용자 요청으로 가속을 바꿨다. 10월 2일 [소단 후속 기록](https://github.com/sys8994/honro/blob/c62193ea0776c7bbdaa40d1f3702a669a0877e3f/game/docs/BUG_LOG.md?plain=1#L3-L8)에서는 실제 발사에 충전량 62% 하한이 남아 약한 입력과 가이드가 무색해졌다.

**추론**　앞의 화살이 너무 멀리 갔으면 다음에는 짧게 누른다는 학습이 통하지 않는다. 서로 다른 기예라도 같은 게이지가 같은 줄임의 여지를 약속했다. **경과**　[하한을 걷고 착탄을 비교](https://github.com/sys8994/honro/commit/c62193ea0776c7bbdaa40d1f3702a669a0877e3f)했다. 각 기예의 상한과 무게, 가속 시간까지 같을 필요는 없다. [P-011](PRINCIPLES.ko.md#p-011) [P-019](PRINCIPLES.ko.md#p-019)

<a id="c-016"></a>

### C-016 · 소환 씨앗이 뜬 채 열리고 배회령은 틈을 건넜다

**기록·구현**　[같은 10월 2일 수정의 다른 경험](https://github.com/sys8994/honro/blob/c62193ea0776c7bbdaa40d1f3702a669a0877e3f/game/docs/BUG_LOG.md?plain=1#L3-L8). 호혼령 씨앗에 시간이 지나면 공중에서도 열리는 경로가 남았다. 배회령은 땅에서 나왔어도 행동 때 목표까지 직선으로 건넜다. [엔진 변경](https://github.com/sys8994/honro/commit/c62193ea0776c7bbdaa40d1f3702a669a0877e3f)은 지면 접촉·보행·옛 비행 중 저장을 함께 다뤘다.

**추론**　착탄할 발판을 골랐는데 시간이 먼저 자리를 정하고, 좋은 위치를 골라도 곧바로 떠 버린다. 소환 전의 판단과 이후의 지형이 무관해진다. **경과**　접촉까지 기다리고 틈과 턱에서 멈추게 했다. 영체라는 설정만으로 모든 이동 규칙이 같아지지는 않는다. [P-013](PRINCIPLES.ko.md#p-013) [P-019](PRINCIPLES.ko.md#p-019)

<a id="c-017"></a>

### C-017 · 같은 타격 뒤로 이어지는 선이 실제로 있는데도 안 보였다

**기록**　[9월 29일 도입](https://github.com/sys8994/honro/blob/812adaa6b99569b83fa1a7511fc6bfd4ad47ba4a/game/docs/BUG_LOG.md?plain=1#L8)은 비관통탄의 충돌 뒤 가상 연장을 얇고 흐리게 그렸다. [10월 4일 재현과 출처 정정](https://github.com/sys8994/honro/blob/89a0b9c085c16598ddd079d5f9fb0656b34665f6/game/docs/BUG_LOG.md?plain=1#L3-L8)에 따르면 선은 배경에 묻히고 실제 접점에서 가장 가까운 예측 표본에서 시작했다. 직전 지형 변경이 이 선을 만든 것은 아니었다.

**추론**　사용자는 어디서 막혔고 적이 없었다면 어디로 갔을지 한꺼번에 배운다. 연결이 끊기면 다른 탄도로 보이고 본선만큼 강하면 관통으로 보인다. **경과**　[접점에서 시작하도록 하고 화면 선폭과 대비 조정](https://github.com/sys8994/honro/commit/52f238c30c6c4bbae2996aebb5ec52a70ab9c8d8). 물리는 유지했다. [P-011](PRINCIPLES.ko.md#p-011) [P-008](PRINCIPLES.ko.md#p-008)

<a id="c-018"></a>

### C-018 · 닫힌 석문 저편의 적이 이편 빗장을 잠갔다

**기록·구현**　[10월 22일 13장](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/BUG_LOG.md?plain=1#L927-L929)은 벽 너머의 생존 적까지 주변 거리로 셌다. [수정 전후](https://github.com/sys8994/honro/commit/9e842e23f0f471bb19f40e9031581d12287e0c2e)에서 2·3막의 주변 전멸 요구와 안내를 함께 제거했다.

**추론**　문이 사이를 가로막아 적을 때릴 수 없는데 그 적은 빗장에 손대는 것을 막는다. 공간의 의미가 한쪽에만 적용된다. **경과**　담당 인물·층·거리·앞 단계·대상 생존은 남았다. 표면상 닮은 [C-008](#c-008)은 적이 실제 위협이어도 회피로 달성 가능한 목적이라는 차이가 있다. [P-005](PRINCIPLES.ko.md#p-005) [P-013](PRINCIPLES.ko.md#p-013)

<a id="c-019"></a>

### C-019 · 소단이 길찬 옆에 있었지만 구출할 기회는 없었다

**기록·구현**　[11월 14일](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/BUG_LOG.md?plain=1#L444-L448). 담허 접근 대사가 숨어 있었고 소단이 범위 안에서 행동을 마치면 버튼이 켜진 적이 없어도 위험이 진행됐다. 패배 화면에는 내부 키가 나왔다. [수정](https://github.com/sys8994/honro/commit/974b1cce62a29dcf87cf2b20fe21976584440074)과 [실패 화면·저장 검사](https://github.com/sys8994/honro/blob/e80106e6107a3981d000d6ccd7548c82aaf09eeb/tests/stage14-rescue-opportunity.mjs#L1-L26)가 남아 있다.

**추론**　근처에 온 것, 구출법을 안 것, 그걸 실행할 수 있는 차례를 얻은 것은 다른 사건이다. 마지막 사건 전의 실패는 타인의 선택에 책임을 지우는 셈이다. **경과**　소단 접근으로도 안내를 열고 대사·거리·차례가 맞은 기회만 센다. 그 기회를 흘려보낸 결과는 남긴다. [P-012](PRINCIPLES.ko.md#p-012) [P-017](PRINCIPLES.ko.md#p-017)

<a id="c-020"></a>

### C-020 · 9장 대피 파동이 나온 뒤에야 경고를 들었다

**기록**　[10월 13일 감사](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/BUG_LOG.md?plain=1#L1887-L1891)에 따르면 짐승과 까마귀가 실제로 영향을 주는데 등장 뒤 글만 있었다. [파동 처리와 시험 변경](https://github.com/sys8994/honro/commit/3921b4195b430e224462ba4a55bf68fa6020d067)은 이미 대응 기회가 있던 13장과 구분해 새 9장에 선행 경고를 넣었다.

**추론**　알려 주는 문장이 같아도 아직 한 수를 둘 수 있으면 계획의 재료가 되고, 그 수를 이미 썼으면 결과 통보다. **경과**　당시 기록상 대기 후 진입·[보류 저장·중복·패배 취소](https://github.com/sys8994/honro/blob/e80106e6107a3981d000d6ccd7548c82aaf09eeb/tests/tactical-stage9-warning.mjs#L1-L22)는 준비 상태에서 검사했고 일반 경로 재검은 진행 중이었다. 적 능력치나 총수와 다른 문제다. [P-012](PRINCIPLES.ko.md#p-012)

## 카메라가 기억할 것

<a id="c-021"></a>

### C-021 · 미니맵을 보고 돌아와 걸었더니 주인공만 화면 밖으로 나갔다

**기록·구현**　[공격 시작 복귀](https://github.com/sys8994/honro/commit/cdab912b14c423997b101577f8d4df92f505044d)는 연사·반사 사이의 수동 시점을 보호했다. [통합 뒤 삭제된 보고서의 마지막 판본](https://github.com/sys8994/honro/blob/8148b25d459c2cc4b353d608e137a1ca45cd1331/game/docs/camera-player-control-20261023/README.md?plain=1#L1-L24)에는 일반 1장에서 미니맵 뒤 캐릭터는 이동했어도 PC·모바일 카메라 이동은 모두 0이라고 적혔다. 장면의 잠금을 풀어도 공격 쪽 잠금이 다음 프레임에 덮어썼다.

**화면**　보존된 PC 이동 [수정 전](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/camera-player-control-20261023/evidence/before-desktop-move.png)에는 왼쪽 들개와 먼 지형만 눈에 띄고 주인공을 찾기 어렵다. [수정 후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/camera-player-control-20261023/evidence/after-desktop-move.png)에는 중앙 왼편 화살표 아래 조작 인물이 보인다. 위치 변화량은 보고서 기준이다.

**추론**　같은 화살을 따라가다 먼 곳을 본 사람은 다음 반사에도 그곳을 보고 싶을 수 있다. 직접 걷기 시작하는 순간에는 발앞을 보며 조종하려 한다. **경과**　[이동·점프·선택·다음 조작에서 복구](https://github.com/sys8994/honro/commit/e1c8764ac11235a093f20b1cf561da0411d6d62d). 손으로 계속 잡은 화면과 같은 공격의 후속타는 보호했다. 시간만으로 이 둘을 가르기 어렵다. [P-004](PRINCIPLES.ko.md#p-004) [P-020](PRINCIPLES.ko.md#p-020)

<a id="c-022"></a>

### C-022 · 증원이 왔는데 화면은 아군을 가리킨다

**기록·구현**　[10월 23일 두 수정](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/BUG_LOG.md?plain=1#L919-L925). 늦은 안내가 없어진 표적을 현재 인물·목표로 대체했다. [실제 들어온 무리에 초점](https://github.com/sys8994/honro/commit/0a4b27d9b10116cb7a6bc5773f30ef84c92831f8)을 주자 혼 전체를 제외한 탓에 전투에 참여한 혼까지 빠졌다. [후속 수정](https://github.com/sys8994/honro/commit/d1963a0b5edc1c080b733f32a5e90184ac0bbe78)은 전투 혼을 다시 포함했다.

**추론**　카메라 이동은 ‘저기가 새 위험의 출처’라는 지시어다. 카메라가 엉뚱한 사람을 지목하면 안내가 없을 때보다 더 강하게 오해한다. **경과**　시각용·사망·아직 무대 밖인 인물은 계속 제외했다. 유효한 대상이 사라지면 억지로 빈자리를 채우지 않는다. [P-008](PRINCIPLES.ko.md#p-008) [P-003](PRINCIPLES.ko.md#p-003)

<a id="c-023"></a>

### C-023 · 소단과 혼 셋을 담았는데 열린 길이 읽히지 않는 가로 화면

**기록**　[10월 23일 19장 old-soul](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/BUG_LOG.md?plain=1#L875-L877)은 가로 대사 장면만 수정했다. 소단, 회전한 혼 셋, 종 받침과 열린 길 일부를 대사창 위에 두고 미니맵도 피했다. 수정 전 정확히 어느 대상이 얼마나 잘렸는지는 이 기록만으로 미확인이다.

**추론**　말하는 얼굴, 그 말을 듣는 혼, 그 일로 열리는 길이 한 사건이다. 한가운데 얼굴만 확대하면 길이 열린 까닭을 연결할 단서가 빠진다. **경과**　세로 구도는 유지했다. [C-007](#c-007)처럼 조정 단위는 특정 순간에 필요한 관계다. [P-008](PRINCIPLES.ko.md#p-008)

<a id="c-024"></a>

### C-024 · 주민을 가리키는 손과 주민에게 날아가는 카메라

**구현**　[11장 정렬 기록](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/story/voice-v2-editorial/STAGE11_QUEST_ALIGNMENT_20261022.md?plain=1#L4-L8)과 [10월 23일 원고 차이](https://github.com/sys8994/honro/commit/5bac50f97c4d88036b31513a6f1d71d10a8ea0d6). 도착 표적은 먼 주민에서 설오로 돌아왔고 주민 쪽 몸짓은 방울을 드는 자세에서 가리키기로 바뀌었다.

**추론**　저편을 가리키는 손에는 여기 있는 사람과 저 멀리 있는 사람 사이의 거리가 들어 있다. 시작부터 화면이 저편에 가버리면 누구의 발견인지 사라진다. **경과**　후대 [삭제 전 컷신 재검토](https://github.com/sys8994/honro/blob/e3ad2a54cf25143dc29c191287bb080ef1d3e967/game/docs/topview/map-design/ACT1_CUTSCENE_DIRECTION_REVIEW.ko.md?plain=1#L30-L44)는 같은 구도에서 관계를 먼저 읽히도록 했다. [현재 SOP의 원거리 대화](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_CUTSCENE_SOP.ko.md?plain=1#L50-L58)는 거리를 보여 준 뒤 두 중경을 허용한다. 과거의 각도 제한은 계승할 핵심이 아니다. [P-008](PRINCIPLES.ko.md#p-008) [P-001](PRINCIPLES.ko.md#p-001)

## 누가 무엇을 보고 어떻게 반응했나

<a id="c-025"></a>

### C-025 · 숨을 거둔 담허가 계속 법식을 썼다

**기록**　[최초 반입 HBUG-003](https://github.com/sys8994/honro/blob/8c22ddeb9520d3ef52fbe5936f5b3c8778f31324/game/docs/BUG_LOG.md?plain=1#L66-L71). 적의 같은 직업까지 담허로 연결됐고 예약된 말과 행동에 생존 확인이 빠졌다. 배우 생존과 대기열·화면·법식·결과 기록을 함께 정리했다.

**추론**　대사가 들리면 그 사람이 지금 거기 있고 말할 수 있다는 사실도 같이 전달된다. 이미 결정된 원고라도 발화 시점에 그 증인이 사라질 수 있다. **경과**　후대의 [13장 관측 전 처치](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/story/NARRATIVE_REPAIRS_20261109.md?plain=1#L5-L7)는 다가온다는 말만 생략하고 구출과 문 조작을 남겼다. 회상이나 혼의 증언에는 다른 존재 조건이 있을 수 있다. [P-003](PRINCIPLES.ko.md#p-003)

<a id="c-026"></a>

### C-026 · 경사로를 오르는 중에 벌써 다음 몸짓을 했다

**구현**　[10월 8일 보행과 대사 연출 맥락](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/BUGFIX_CONTEXT.md?plain=1#L29-L31). 비탈 때문에 걸음이 대본보다 길어지면 다음 몸짓이 포개졌다. [전후 차이와 주석](https://github.com/sys8994/honro/commit/3f9077265144da84cf5cbf8f8a66f2a852da664d)은 그 인물의 앞 동작이 끝나야 다음 동작을 시작하되 다른 사람은 계속 움직인다. [발화 연결도 다시 확인](https://github.com/sys8994/honro/commit/24952bfc43aa3863ad08e477d3fe4e018382d947)해 옛 문구를 가리키는 동작 일곱 개를 고쳤다.

**추론**　먼저 다가가야 할 사람이 예정보다 늦었다면 절하거나 가리키는 순간도 늦어야 한다. 기다리던 옆 사람이 그와 똑같이 늦어질 이유는 없다. **경과**　[실제 시작 시점](https://github.com/sys8994/honro/blob/3f9077265144da84cf5cbf8f8a66f2a852da664d/shared/runtime/story-staging.js#L103-L112)을 보존했다. [제자리 연기만 반복하는 위험과 매 대사마다 전원이 움직이는 위험](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_CUTSCENE_SOP.ko.md?plain=1#L64-L70)은 함께 남는다. [P-009](PRINCIPLES.ko.md#p-009) [P-003](PRINCIPLES.ko.md#p-003)

<a id="c-027"></a>

### C-027 · 허리를 숙였는데 몸통만 길어졌다

**기록·구현**　[옛 벡터 자세 비교와 변경](https://github.com/sys8994/honro/commit/32f840e837eaef0cf9b89423364b940a0eeafb69). 살피기·절·무릎 꿇기에서 어깨와 골반만 낮췄다. 가슴·팔·고관절을 함께 옮기고 발 접점을 유지하며 긴 옷자락을 접었다.

**추론**　몸의 높이가 바뀌면 길이가 남는 옷과 접히는 관절이 동시에 보여야 한다. 머리가 목적 높이에 정확히 와도 지지하는 다리와 옷이 그대로면 신체가 늘어난 것으로 보인다. **경과**　당시 네 인물의 보간 중간까지 검사했다. 관절 개수나 옷 처리 방법은 시대에 매인다. [P-009](PRINCIPLES.ko.md#p-009)

<a id="c-028"></a>

### C-028 · 주막에 앉힌 설오의 신발이 평상 높이에 남았다

**기록**　[착석 2차 검수](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_CHARACTER_HPX_REPORT.ko.md?plain=1#L12-L16). 골반을 낮췄는데도 상판 위 0.409m에 떠 있었다. 좌석 위치의 높이는 상판이었고 신발 또한 그 높이를 유지했다.

**추론**　사람 하나가 앉았어도 체중은 엉덩이와 발이 서로 다른 높이에서 받는다. 의자 하나의 좌표로 온몸을 정렬하면 앉은 동작을 흉내 내면서도 정작 쉴 자리는 없다. **경과**　회전한 평상 끝과 앞 땅을 따로 찾아 발을 디디고 허벅지에서 손을 들며 일어나기까지 잇는다. 이 조정은 맞은편의 [C-029](#c-029)도 드러냈다. [P-009](PRINCIPLES.ko.md#p-009) [P-013](PRINCIPLES.ko.md#p-013)

<a id="c-029"></a>

### C-029 · 손님은 내려앉았는데 주모의 턱은 들려 있다

**기록·구현**　[머리 방향을 맞춘 5차](https://github.com/sys8994/honro/commit/c59b09a9f9ab4919dc4de141ea95875f46a3635c)도 독립 검수를 통과하지 못했다. 가슴이 앞으로 쏠렸고 머리와 두 허벅지가 몸통에 직접 연결된 골격이었다. [6차 변경](https://github.com/sys8994/honro/commit/414227adb70d8fb513c9fccfe2b5b917ef401e79)은 발 위에 몸통을 세우고 다리 자세를 복구한 뒤 앉은 사람의 눈높이에 맞췄다.

**추론**　사람은 시선의 끝을 동공만으로 알아내지 않는다. 어깨부터 턱까지의 선이 손님 위를 지시하면 작은 끄덕임도 허공을 향한다. **경과**　[보고서](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_CHARACTER_HPX_REPORT.ko.md?plain=1#L18)는 기본 구도에서 얼굴 방향·복귀는 긍정했으나 세밀한 눈맞춤은 유보했다. [주막 V4](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_ACT1_TAVERN_DEPARTURE_V4_PLAN.ko.md?plain=1#L14)는 계속 쳐다보는 접객도 피한다. [P-001](PRINCIPLES.ko.md#p-001) [P-009](PRINCIPLES.ko.md#p-009)

<a id="c-030"></a>

### C-030 · 같은 주막이라도 선택 대화에서는 누가 말하는지 흐려졌다

**기록**　[12월 5일 검수](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_CHARACTER_HPX_REPORT.ko.md?plain=1#L12-L14). 최초 대화의 행 번호를 보던 연기가 다른 대화에서는 설오의 말을 거의 드러내지 못했다. 고정된 시점에 머리 반응이 누적되는 문제도 있었다.

**추론**　선택 대화도 같은 두 사람이 나누는 시간이다. 말풍선의 이름과 달리 몸이 잠잠하거나 클릭할수록 고개가 쏠리면 버튼에 반응하는 인형처럼 보인다. **경과**　실제 화자로 몸통·목·빈팔의 반응을 시작하고 기본 자세에 한 번 얹었다. 듣는 동안 시선과 인사 흐름은 이어갔다. [P-001](PRINCIPLES.ko.md#p-001) [P-003](PRINCIPLES.ko.md#p-003) [P-009](PRINCIPLES.ko.md#p-009)

<a id="c-031"></a>

### C-031 · 8장 통나무 위 설오의 목이 두 토막처럼 꺾였다

**기록**　[12월 17일 재현](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/BUG_LOG.md?plain=1#L21-L25). 직립 자세의 목·머리 교정과 휴식의 머리 단독 회전이 더해졌다. 뒤통수 변형 경계가 급했고 면을 다시 이어도 단순 평균 법선은 목 앞에 가로 줄을 만들어 반려됐다.

**추론**　돌아본다는 목표가 맞아도 힘이 목 한 마디에 몰리면 사람의 연속된 피부와 관절로 읽히지 않는다. 그늘 하나도 부러진 선처럼 보일 수 있다. **경과**　시선을 유지하며 회전을 나눴고 변형에 맞춰 원래 음영을 옮겼다. 사망과 기존 활 조준은 별도로 보존했다. [H2의 뒤쪽 옷깃 관통](https://github.com/sys8994/honro/blob/c680ebdc0ba6c2a6c10a2370f045944f571641d8/game/docs/topview/WORLD_3D_HUMAN_H2_REPORT.ko.md?plain=1#L27-L29)은 다른 두상에서 확인한 별개 결함이다. [P-009](PRINCIPLES.ko.md#p-009)

<a id="c-032"></a>

### C-032 · 주모의 말을 들을 때도 활을 겨누는 표정인가

**구현·기록**　[H2 평시 표정 이완](https://github.com/sys8994/honro/commit/798074d46871bba3277fb50270f5219ba6f859c4)은 말할 때와 쉴 때의 긴장을 달리했다. [H2 보고](https://github.com/sys8994/honro/blob/c680ebdc0ba6c2a6c10a2370f045944f571641d8/game/docs/topview/WORLD_3D_HUMAN_H2_REPORT.ko.md?plain=1#L12-L29)는 고개보다 눈이 먼저 움직이고 조준할 때 미간을 모으는 의도를 적었다. [G0-A 통합 관찰](https://github.com/sys8994/honro/blob/c6ed6db33b67d152ee0137030b6d6db3f5312c44/game/docs/topview/WORLD_3D_GENESIS_G0_INTEGRATION_REPORT.ko.md?plain=1#L25-L33)에서는 듣는 동안에도 미간 긴장이 남고 눈을 내릴 때 홍채가 덜 가려졌다.

**추론**　단단한 눈매는 인물의 인상이지만 계속된 찌푸림은 주모의 말에 반감이 있다는 연기가 될 수 있다. **경과**　조명·눈 주변 음영·표정 조정과 표정의 최종 수락을 구분한다. 설오가 여기서 얼마나 경계하는지는 ART 판단이다. [P-001](PRINCIPLES.ko.md#p-001) [P-010](PRINCIPLES.ko.md#p-010)

<a id="c-033"></a>

### C-033 · 물려던 산개가 멧돼지처럼 보였다

**기록·화면**　11월 29일 [동작 비교 자료를 걷기 전의 보고](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/act1-monsters/REPORT.ko.md?plain=1#L59-L67). 앞발 접지를 고친 뒤에도 주둥이가 땅을 향했다. 두개골을 늘인 [탈락 B](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/act1-monsters/evidence/hound-bite-rejected.jpg)와 [재수정 B](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/act1-monsters/evidence/hound-bite-motion.jpg)의 각각 아래 행 세 번째 칸을 보면 전자는 들린 코끝이 두드러지고 후자는 주둥이가 낮고 가늘다. ‘멧돼지 같다’는 당시 독립 검수의 판단이다.

**추론**　앞발이 몇 mm 떠 있는지로는 어디로 무엇을 하려는지 알기 어렵다. 들린 코와 뭉친 전지는 이를 드러내고 달려드는 동작을 다른 동물의 들이받기로 바꿔 읽게 한다. **경과**　[턱과 지지발 수정](https://github.com/sys8994/honro/commit/23118966368240dee1bf75c236e5d73a7b48382b) 뒤에도 기본 줌의 입 틈과 동향 앞다리 겹침은 미달이었다. 이때의 산개를 M1 자산과 동일시하지 않는다. [P-010](PRINCIPLES.ko.md#p-010) [P-009](PRINCIPLES.ko.md#p-009)

## 한 사람과 한 사건을 지키는 수정 범위

<a id="c-034"></a>

### C-034 · 원화 부품을 가져올수록 설오의 전신이 달라졌다

**구현**　[10월 31일 첫 v013 원복](https://github.com/sys8994/honro/commit/dd61f3d231557a97b539a9cd9a0a813f77212181) 뒤 [기존 각진 그림으로 다시 시도](https://github.com/sys8994/honro/commit/d72990c935e20c080cc20fcbfd38f177194ce5b6)하고 [v011로 복귀](https://github.com/sys8994/honro/commit/4e9113f43f37b649ae52ff0bb2c6ffb1afd3a852)했다. 11월 1일 [시트 대응을 고친 뒤](https://github.com/sys8994/honro/commit/7b0d6b73e9c60b296018181c2397a4b57da1be9a)에도 [v014 원복 사유](https://github.com/sys8994/honro/commit/11efa0e98126c190cd078c09bbd36b60a9eb11b3)는 리그의 비례·자세와 시트가 맞지 않는다는 것이었다. [한 장의 온전한 정지 그림](https://github.com/sys8994/honro/commit/48f7bd074cadb8f04493169128c330ca771f9794), [분할과 동작 이식](https://github.com/sys8994/honro/commit/6f182766b546859fa8b289799df143ea1d02ab5d), [스키닝 후보](https://github.com/sys8994/honro/commit/966f73c0010d98f914e050f48b599c1e71983784)까지 [다시 원복](https://github.com/sys8994/honro/commit/81c4aad7297d65ffd46856dee0a6aea9c1967568)했다.

**추론**　정지 원화의 부품과 움직이는 사람의 동일성은 별개다. 형태를 지키는 동안 전 상태가 정지하거나, 동작을 살리며 관절과 옷의 상대 위치를 잃으면 다른 방식으로 같은 사람을 잃는다. **경과**　[11월 2일 전언](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/taste/TASTE_LEDGER.md?plain=1#L32-L36)은 당시 캐릭터 수정 중단이다. 각 복귀를 모두 직접 반려로 세거나 이후 위임된 3D 작업까지 중단한 근거로 삼지 않는다. [P-010](PRINCIPLES.ko.md#p-010) [P-009](PRINCIPLES.ko.md#p-009)

<a id="c-035"></a>

### C-035 · 소단의 볼을 부드럽게 해 달랬는데 표정까지 낯설어졌다

**전언**　[소단 검토 브랜치 R7 기록](https://github.com/sys8994/honro/blob/aa702114302dd7731ca22df6365804e8e3d220cc/art/characters3d/sodan/f03-review/r7/README.ko.md?plain=1#L3-L14)은 R6 광대 밑이 해골처럼 패였고 옆목이 뒤로 꺾였다는 지적을 전한다. [R8의 범위 재지정](https://github.com/sys8994/honro/blob/aa702114302dd7731ca22df6365804e8e3d220cc/art/characters3d/sodan/f03-review/r8/README.ko.md?plain=1#L3-L18)에서 R7 얼굴은 오히려 이상해졌지만 나머지는 괜찮다는 판단으로 갈렸다.

**추론**　한 면의 패임을 줄여 달라는 요구에 눈썹·눈 크기·하관 길이까지 바뀌면 차분함과 걱정스러움도 함께 바뀐다. ‘둥글게’의 대상이 어느 경계인지가 중요하다. **경과**　[얼굴만 R6 기반으로 돌려 턱과 볼을 약하게 수정](https://github.com/sys8994/honro/commit/90afcf746d4e6121a936f1fc9b1944d910a896f6)하고 R7 목·머리·시전은 지켰다. 이후 [12월 10일 얼굴은 R6 그대로 복원하라는 지시](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_HCE_SODAN_F03_R6_REPORT.ko.md?plain=1#L3-L9)로 R8의 작은 수정까지 제외하고 [에디터 기본값만 변경](https://github.com/sys8994/honro/commit/6b59396347777e65f97f3b9c0810bd6f611b7a2e)했다. 이튿날 [사용자 JSON을 새 기본으로 채택](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_HCE_SODAN_USER_SURFACE_20261211.ko.md?plain=1#L3-L11)했다. 이때는 부위 값을 0으로 만드는 일과 사용자 얼굴로 돌아가는 일도 달랐다. [P-010](PRINCIPLES.ko.md#p-010)

<a id="c-036"></a>

### C-036 · 19장 가족들이 답할 틈도 없이 떠났다

**전언·기록**　[11월 9일 반려](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/taste/TASTE_LEDGER.md?plain=1#L49). 감정이 풀려야 할 장이 너무 짧아졌다. [소실 조사](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/story/STAGE19_FAREWELL_REGRESSION.md?plain=1#L7-L29)에 따르면 10월 24일 비전투판에도 54행이 있었다. 27일 기존 장면을 비운 후보, 별도 보내기 대신 1초 자동 퇴장, 가족 문답이 없는 검토 원고, 새 경로 활성화가 이어졌다. 원문이 남은 채 만남마다 들을 기회를 잃었다.

**추론**　형의 망치와 약속, 언니를 부르는 평범한 호칭에는 그 사람이 응답해야 끝나는 시간이 있다. 한 번의 공통 완료 통지는 그 답을 대신하지 못한다. **경과**　[여섯 단락 35행과 실제 퇴장 복구](https://github.com/sys8994/honro/commit/bd86a5979484ace963fc081c48d5271e2dc62e59), [기존 천도는 유지하고 남은 만남의 대화만 복구](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/story/NARRATIVE_REPAIRS_20261109.md?plain=1#L15-L19), [이후 걸을 공간만 압축](https://github.com/sys8994/honro/commit/2ad082985d406e610c13e3558c2fa1bdc531f06e). [실제 대사·이어하기 확인 기록](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/story/NARRATIVE_REPAIRS_20261109.md?plain=1#L28)은 감정적 재수락과 구별한다. [기준판에 남은 보내기 대기 조건](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/shared/runtime/act23-v4-reviewed19.js#L69-L75)은 옛 장면의 원천이다. [P-018](PRINCIPLES.ko.md#p-018) [P-006](PRINCIPLES.ko.md#p-006)

<a id="c-037"></a>

### C-037 · 첫 바다 앞에서 연실이 농담을 했다

**전언·구현**　[경외 반응 요청과 31장 말투 반려](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/taste/TASTE_LEDGER.md?plain=1#L37-L47)가 함께 남았다. [11월 3일 A4.S31.ENTRY.01](https://github.com/sys8994/honro/commit/8a5d4b0d942275cc8b1a49b60fa2aaf346254d89)은 “감탄은 배 대고 해요”를 “물길부터 열어야 배를 댈 수 있어요”로 바꿨다. 두 판본 모두 바다와 막힌 물길을 알린다.

**추론**　처음 바다를 보는 이와 그 길을 책임지는 이의 차이는 짧은 실무적 대답으로도 드러난다. 감탄 자체를 농담거리로 만들면 쓸쓸함을 느낄 틈을 화자가 먼저 닫아버린다. **경과**　4막의 국소적인 어조 판단이다. [퇴역 전 반응 지침](https://github.com/sys8994/honro/blob/0f9197c3ac20ae7c7646fa70878e9f463a3cb28d/game/docs/story/HONRO_DIALOGUE_REACTION_GUIDELINES.md?plain=1#L26-L42)은 대상이 보여야 반응하며 상실 앞에서는 침묵도 택했다. 모든 인물의 웃음이나 재치를 지우라는 근거는 없다. [P-018](PRINCIPLES.ko.md#p-018)

<a id="c-038"></a>

### C-038 · 39장 손잡기를 봤지만 그 뒤의 말은 결과창에 밀렸다

**기록·구현**　[11월 9일 39장](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/story/NARRATIVE_REPAIRS_20261109.md?plain=1#L11-L13). 실제 목격 뒤 다른 자막 때문에 후속 말이 시작되지 못하거나 끝나기 전에 결산으로 넘어갈 수 있었다. [missingHand와 narrativePending 변경](https://github.com/sys8994/honro/commit/bd86a5979484ace963fc081c48d5271e2dc62e59)은 못 연 대사를 다시 열고 자연 종료를 기다렸다.

**추론**　사건이 발생한 시각, 사람이 그 광경을 본 시각, 그 일의 의미를 들은 시각은 다르다. 마지막 말이 사라지면 플레이어가 얻은 것은 승리뿐이다. **경과**　이미 승리한 기록에서도 빠진 대목을 잇되 보상은 다시 주지 않았다. 31장에서는 반대로 출발 발화가 수락돼야 배가 움직였다. [P-018](PRINCIPLES.ko.md#p-018) [P-006](PRINCIPLES.ko.md#p-006) [P-003](PRINCIPLES.ko.md#p-003)

## 발밑에서 전장 끝까지

<a id="c-039"></a>

### C-039 · 걷는 동안 발을 정신없이 굴렸다

**기록·전언**　[9월 HBUG-017과 바로 다음 조정](https://github.com/sys8994/honro/blob/8c22ddeb9520d3ef52fbe5936f5b3c8778f31324/game/docs/BUG_LOG.md?plain=1#L211-L221). 축소한 리그 보폭으로 지도 거리를 나누자 담허는 분당 1,249보에 해당했다. 시간에 맞춰 낮춘 뒤 사용자 요청으로 다시 약 20% 빠르게 했다. 실제 이동 속도와 예산은 같았다.

**추론**　과도하게 바쁜 발은 짧은 걸음으로 허둥댄다는 뜻이고 지나치게 느리면 땅이 사람을 운반하는 것처럼 보인다. **경과**　당시 벽·정지·공중에서 걸음을 멈추고 고배속에서 미끄러질 수 있다는 한계를 남겼다. 이 절충과 숫자는 후대의 접지 오류를 허용하는 근거가 아니다. [P-009](PRINCIPLES.ko.md#p-009) [P-014](PRINCIPLES.ko.md#p-014)

<a id="c-040"></a>

### C-040 · 탑뷰로 이행한 설오에게서 부츠가 사라졌다

**기록·전언**　[11월 28일 시트](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/BUG_LOG.md?plain=1#L341-L345)는 대기 그림이 291까지 내려가는데 256에서 잘라 다음 자세에 부츠를 섞었다. 컷별 경계를 다시 잡고 밑창을 발점에 댔다. 다음 날 [사용자 판단](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/taste/TASTE_LEDGER.md?plain=1#L71-L75)은 2대1 지면 투영을 성인의 체형에 적용해선 안 된다는 것이었다.

**추론**　발은 어떤 높이에 서 있는지, 사람 몸은 옆의 수레·나무·처마가 얼마나 큰지 알려 주는 자다. 땅을 줄이는 계산이나 시트 사각형에 사람까지 맞추면 주변의 크기도 틀려 보인다. **경과**　[동일 카메라에 인물과 소품 등록](https://github.com/sys8994/honro/commit/94bd070451e0809df35fe4ebf90eebd6c48246ce). 잘림이라는 구현 오류와 비례에 대한 미술 판단은 구분한다. [P-010](PRINCIPLES.ko.md#p-010) [P-013](PRINCIPLES.ko.md#p-013)

<a id="c-041"></a>

### C-041 · 상판 밑으로 숨은 사람 그림자

**기록**　[옛 탑뷰 석교와 목교](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/BUG_LOG.md?plain=1#L335-L339). 상판이 인물 그림자를 덮었고 교각은 수면을 어둡게 하지 않았다. 멈춘 강 위로 짧은 선만 움직였다. 인물 그림자는 상판 위, 교각 그림자는 그 아래로 가고 물결은 강바닥을 따라 움직이도록 바뀌었다.

**추론**　거꾸로 된 한 겹의 그림자가 사람과 다리 중 누가 위에 있는지를 바꾼다. **경과**　[같은 시기 2·5장 수계에 대한 전언](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/taste/TASTE_LEDGER.md?plain=1#L71)과 [낙수 윗단과 아랫단 전체의 마른 틈을 거부하는 코드와 주석](https://github.com/sys8994/honro/commit/96ce8185a95f70de3a89a6ec035ee0a6e233cd15)도 관련된다. 후자는 상류에서 흘러와 아래 소로 이어지는 관계를 검사한 선례다. 실제 양 끝 모두에 틈이 있었다고 소급하지 않는다. [P-013](PRINCIPLES.ko.md#p-013) [P-016](PRINCIPLES.ko.md#p-016)

<a id="c-042"></a>

### C-042 · 북쪽으로 회풍참을 썼는데 전장 밖에서 돌아왔다

**기록**　[평면 탑뷰 이행](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/BUG_LOG.md?plain=1#L331-L333)에서 북향 돌격은 약 10초 뒤 복구되며 체력 73을 잃었다. 칠성추혼은 화면상의 수직 속도가 뒤집혀야 분열했고 축지진목은 옛 횡스크롤 지지면을 찾았다.

**추론**　화면 위쪽으로 가는 것과 하늘로 올라가는 것은 새 시점에서는 다른 일이다. 방향을 돌렸을 뿐인데 기술에 없던 추락 대가가 붙었다. **경과**　평면의 이동·충돌·비행 종료에서 각 효과를 실행했다. 현재 XYZ 공간에서는 다시 실제 높이와 접촉을 봐야 한다. [P-019](PRINCIPLES.ko.md#p-019) [P-020](PRINCIPLES.ko.md#p-020)

<a id="c-043"></a>

### C-043 · 가운데에서는 좋았던 원근이 끝에서 한쪽으로 기울었다

**전언·구현**　[11월 29일 두 판단](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/taste/TASTE_LEDGER.md?plain=1#L73-L75). 먼저 중간 원근의 왜곡이 과해 [강도와 설정 조정](https://github.com/sys8994/honro/commit/89ea612b09a9351e586056359c69079636f53b71)이 있었다. 이후 중앙은 자연스러운데 가장자리에서 광학 중심이 이동하는 비대칭이 반려됐다.

**화면·기록**　[양쪽 끝 비교판](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/perspective-edges/before-after.jpg)의 1·2행에서 화면 가장자리 다리의 기울기를 비교할 수 있다. [당시 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ACT1_TERRAIN_EXECUTION.md?plain=1#L174-L178)은 서쪽·중앙·동쪽으로 갈 때 광학 중심이 0 → 560 → 1,120px로 옮겨갔고 중앙에 고정한 첫 안에서는 아래 모서리를 볼 수 없었다고 적었다.

**추론**　강도를 전체적으로 내리면 가운데에서 이미 좋았던 공간감까지 잃는다. 플레이어 눈에는 지형이 렌즈를 따라 한쪽으로 밀릴 이유가 없다. **경과**　[렌즈 중심 고정과 바깥 지형 연장](https://github.com/sys8994/honro/commit/a8df92a9e5a634657c4fe85d62bba53ace1da22c), [전후 기록](https://github.com/sys8994/honro/commit/84e47a80e440b18d45dec185580647d71a5e1c87)으로 이어졌다. [10월 3일 2D 시야와 플레이 경계 분리](https://github.com/sys8994/honro/blob/86efdd4103a3f32fe7522274f9241fe97466ad2d/game/docs/BUG_LOG.md?plain=1#L3-L8)도 같은 질문의 선례다. [P-020](PRINCIPLES.ko.md#p-020)

<a id="c-044"></a>

### C-044 · 등 뒤에 아무것도 없는데 조준할 자리가 없었다

**기록**　[12월 2일 연목 북서쪽](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/BUG_LOG.md?plain=1#L247-L251). 유효한 발점에서 후방 렌즈가 전술 경계에 잘렸다. [실제 절벽이 있는 경우](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/BUG_LOG.md?plain=1#L188-L190)에는 후보가 모두 막혀 전술 시점으로 돌아갔다. 카메라를 옮겨 피하면 다시 [조준 중 구도가 달라졌다](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/BUG_LOG.md?plain=1#L168-L170).

**추론**　관찰자의 등 뒤와 화살의 앞길은 별개다. 시야를 열려고 활과 표적의 상대 위치까지 바꾸면 겨우 찾은 각도를 신뢰할 수 없고, 반투명해진 바위로 발사까지 통하면 전술 자체가 달라진다. **경과**　경계 밖 눈 위치, 국소 가림 완화, 고정 후방 구도 순으로 바뀌었다. 실제 앞의 절벽 충돌은 보존했다. [전술 렌즈의 물리적 단축](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/CAMERA_BOUNDS.md?plain=1#L59-L64)과 모드를 구분한다. [P-020](PRINCIPLES.ko.md#p-020) [P-019](PRINCIPLES.ko.md#p-019)

<a id="c-045"></a>

### C-045 · 폭포 위를 보러 갔는데 렌즈는 발아래 골짜기에 남았다

**기록·구현**　[05장 실측](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/CAMERA_BOUNDS.md?plain=1#L59-L63). 저지대에서 88m 상부 폭포로 화면을 옮겨도 초점 높이는 선택 인물의 2.5m였다. 화면 중앙과 현재 조작 인물이 떨어진 순간에 차이가 드러난다.

**추론**　정찰하려고 화면을 옮기면 확대할 대상도 떠나온 내 발밑에서 지금 보는 지형으로 바뀐다. 겹친 표면에서는 무조건 높은 곳으로 바뀌어도 다른 층을 훔쳐보게 된다. **경과**　[지형 상대 초점](https://github.com/sys8994/honro/commit/972f415a01a30b8d63ccd1543cb46050672c21aa)은 직전 층과 가까운 지지 높이를 고려한다. 작가가 정한 컷, 인물 추적 중의 초점은 다르다. [P-020](PRINCIPLES.ko.md#p-020) [P-004](PRINCIPLES.ko.md#p-004)

<a id="c-046"></a>

### C-046 · 계단 끝을 분명히 찍었는데 걸을 수 없었다

**기록**　[11월 말 M3.3](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/BUG_LOG.md?plain=1#L307-L309). 투영한 디딤판 끝에서 수직 챌판이 먼저 맞기도 했다. 바로 그 높이에 실제 디딤판이 있는 경우만 보행 선택으로 살렸다. 공격 광선의 첫 접촉은 그대로다.

**추론**　작은 화면에서 같은 한 점은 ‘저기에 서겠다’와 ‘저기로 쏘겠다’의 두 뜻이다. 계단 모서리로 이동 의사를 읽는 관용이 벽 너머 사격 허용으로 번져서는 안 된다. **경과**　1mm는 당시 판별 오차다. 없는 발판을 만들어 주는 보정과 구별한다. [P-013](PRINCIPLES.ko.md#p-013) [P-019](PRINCIPLES.ko.md#p-019)

<a id="c-047"></a>

### C-047 · 여울로 걸어갔는데 체력을 거의 다 잃고 ‘낙하 충격’이 떴다

**기록·전언**　[12월 16일](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/BUG_LOG.md?plain=1#L63-L65). 클릭 경로는 멈추는 수심에서 WASD·현장형은 그대로 진입했다. 깊은 물 처리가 최대 체력에 가까운 피해를 주고 표시까지 다른 원인을 가리켰다. [자발 보행 정지](https://github.com/sys8994/honro/commit/c5915d5398129cfab3059c5f4b2d64c002d12d62) 후 [사용자 결정 B](https://github.com/sys8994/honro/commit/40c7943672a1ce6752d66b6d6225cedb8170402f)가 외력에 의한 빠짐과 추락의 결과를 재설계했다.

**추론**　같은 여울을 같은 의도로 걷는데 조작 장치에 따라 익사 위험이 달라지면 물을 관찰해서 배울 것이 없다. 반대로 적이 민 순간까지 물가에서 멈추면 물을 등진 위험도 사라진다. **경과**　[자발 보행과 밀침의 비교](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/topview/tests/hpx-deep-wading.test.mjs#L9-L47), [대상별 귀환과 사망의 예외](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_WORLDCRAFT_PLAN.ko.md?plain=1#L63-L64). 물과 추락은 구별하고, 피해율과 생존 하한은 당시 결정으로 둔다. [P-013](PRINCIPLES.ko.md#p-013) [P-007](PRINCIPLES.ko.md#p-007) [P-014](PRINCIPLES.ko.md#p-014)

<a id="c-048"></a>

### C-048 · 서 있을 수 있는 풀밭 비탈에서 손을 떼면 계속 밀렸다

**전언·기록**　[플레이 피드백과 원인 후보](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_PLAY_FEEDBACK_20261218_PLAN.ko.md?plain=1#L65-L76). 이미 아래로 미끄러지는 물체의 감속과 걷던 사람이 발로 버티는 동작은 달랐다. 발판 이음부에서 제동이 끊길 수 있었고 짧은 이동에도 과장된 버팀 자세가 나왔다.

**추론**　한 걸음을 멈추려는 조작에는 스스로 균형을 잡겠다는 의지가 있다. 그 힘을 무한으로 주면 얼음과 피격의 의미가 없어지고, 수동 물체처럼 대하면 걸어서 멈출 곳을 고를 수 없다. **경과**　[지지면을 이용한 유한 제동](https://github.com/sys8994/honro/commit/c09ce575e55e759620910525d7a907ee30016c96) 후 [풀·얼음·반대 입력을 준 반동 비교](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_PLAY_FEEDBACK_20261218_PLAN.ko.md?plain=1#L183-L185)에서 감속, 계속된 미끄럼, 반동 중 제어 제한을 따로 확인했다. [P-014](PRINCIPLES.ko.md#p-014) [P-009](PRINCIPLES.ko.md#p-009)

<a id="c-049"></a>

### C-049 · 까마귀를 잡고도 ‘착지 대기 중’, 교각귀를 때리면 거의 1분

**기록·구현**　[12월 15일 바위에 걸린 사체](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/BUG_LOG.md?plain=1#L71-L73)는 급경사에서 떨며 끝나지 않았다. [정체 휴면과 대기 상한](https://github.com/sys8994/honro/commit/513c07dea05f3a668716b00cf6b2d586dfbb3c0e)을 뒀는데 [이튿날 완경사의 교각귀](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/BUG_LOG.md?plain=1#L67-L69)는 바닥을 조금씩 놓쳤다 되찾으며 매번 정지 시계를 초기화했다. 행동마다 상한을 기다렸다.

**추론**　바위 끝을 넘어갈지 모를 때에는 기다림 자체가 긴장이다. 몇 mm의 진동이 누적돼도 다음 선택을 바꾸지 않는다면 플레이어가 기다릴 사건은 이미 끝났다. **경과**　[최근 실제 이동량으로 정착 판단](https://github.com/sys8994/honro/commit/2bbc3c5bf84a5de73dffd05550b1c5a915852885). 반대 실패도 있었다. [모서리를 스친 채 낙하 중인 적](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_PLAY_FEEDBACK_20261218_PLAN.ko.md?plain=1#L183)은 아직 행동할 수 없어야 했다. 한쪽만 빨리 끝내는 시간 제한은 답이 되지 못했다. [P-014](PRINCIPLES.ko.md#p-014) [P-004](PRINCIPLES.ko.md#p-004)

<a id="c-050"></a>

### C-050 · 착지 직전 한 프레임 차이로 낙하 피해가 사라졌다

**기록**　[반입판 HBUG-018](https://github.com/sys8994/honro/blob/8c22ddeb9520d3ef52fbe5936f5b3c8778f31324/game/docs/BUG_LOG.md?plain=1#L223-L228). 같은 하강 속도에서 바닥과의 간격에 따라 피해가 26 또는 0이었다. 바닥 가까이에 있다는 이유로 충돌 전 하강 속도를 지웠다.

**추론**　적을 높은 곳에서 떨어뜨렸는데 마지막 순간의 작은 틈 때문에 피해가 사라지면 다음에도 같은 전술이 통할지 가늠할 수 없다. **경과**　정지 지지와 빠르게 다가오는 접촉을 분리해 충돌면에 수직인 속도를 남겼다. [C-049](#c-049)의 마지막 수정과 시대가 달라도 ‘스쳤다’와 ‘섰다’를 혼동한 점은 같다. [P-007](PRINCIPLES.ko.md#p-007) [P-014](PRINCIPLES.ko.md#p-014)

<a id="c-051"></a>

### C-051 · 6장 들것은 혼자 가고 호위는 높은 단에서 싸웠다

**기록·구현**　[12월 16일 재기획](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/BUG_LOG.md?plain=1#L51-L53). 들것은 영웅 근처에서 혼자 따라왔고 노위는 따로 싸웠다. [앞채를 쥔 노위와 뒤따르는 들것](https://github.com/sys8994/honro/commit/97532dd49d651e490bd36869fdf48f252e8c54ff)으로 바꾸고 [들것 이동 검사](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/topview/tests/cte-x6-native.test.mjs#L186-L216)에서는 일부 상황을 준비했음을 주석으로 밝혔다.

**추론**　호위의 일은 누군가가 다친 사람을 옮길 수 있게 길을 여는 것이다. 사람이 없어도 움직이면 누구를 위해 왜 앞을 지키는지 사라진다. **경과**　노위가 앞채를 잡고 실제 걸은 자취를 따라오며 위협 앞에서 멈춘다. 노위가 쓰러지면 다가간 동료가 손잡이를 이어받을 수 있다. 앞채 길이는 교체 가능하다. 주술로 움직이는 물건이라면 그 동력을 보여 줄 수 있다. [P-007](PRINCIPLES.ko.md#p-007) [P-005](PRINCIPLES.ko.md#p-005)

## 손에서 떠나 결과가 보이기까지

<a id="c-052"></a>

### C-052 · 활을 높이 들어 올리자 손과 하체가 오히려 내려갔다

**기록·구현**　[반입판의 빠른 준비 자세](https://github.com/sys8994/honro/blob/8c22ddeb9520d3ef52fbe5936f5b3c8778f31324/game/docs/BUG_LOG.md?plain=1#L133-L137)는 앞팔을 유지하고 뒤팔과 시위를 함께 움직였다. 3D에서는 [고정된 발사점에 손을 맞추는 문제](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/BUG_LOG.md?plain=1#L101-L103)가 드러났다. 고각에서 하체까지 끌려갔다.

**추론**　활시위를 당기는 손과 앞팔, 버티는 발은 같은 힘의 양끝이다. 임의로 정한 세계의 한 점을 지키느라 사람 전체가 내려앉으면 고각을 만드는 주체가 뒤집힌다. **경과**　[자세 기반 발사](https://github.com/sys8994/honro/commit/6a6c49ce90c51e3c59386190534ece321be55111)로 시위 소켓과 화살 길이에서 표시·예측·실탄을 구했다. 당기는 동안의 움직임을 다룬 후속 판단은 [C-054](#c-054)와 연결된다. [P-019](PRINCIPLES.ko.md#p-019) [P-009](PRINCIPLES.ko.md#p-009)

<a id="c-053"></a>

### C-053 · 손에서 나온 듯 그렸는데 호리병 궤적이 억지로 휘었다

**기록·전언**　[서명 무기 R2 §8](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_SIGNATURE_ARMS_R2_REPORT.ko.md?plain=1#L63-L70). 소단 부적은 눈앞의 손에서 아래 발사점으로 꺾였다. 여러 점에 걸쳐 차이를 줄인 후보는 제작자의 재촬영에서 자연스럽다고 기록됐지만 실탄은 여전히 허리 높이에 있었다. 이어 [§9의 사용자 반려](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_SIGNATURE_ARMS_R2_REPORT.ko.md?plain=1#L72-L76)는 담허 연폭호 세로 화면에서 부자연스러운 굽음을 짚었다.

**후속 제한**　[12월 18일 사용자 결정이라는 주석](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/topview/src/actor-geometry.mjs#L203-L208)과 [기준판의 발사점 계산](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/topview/src/world3d-combat.mjs#L790-L803)에는 낮게 던지는 동료의 발사 높이를 발 위 1.3~1.6m 범위에 맞추는 경로도 있다. 손도구와 일치시켰다는 과거 결론만 읽으면 이 변화를 놓친다.

**추론**　포격 게임에서 첫 곡선은 가까운 턱을 넘을지 읽는 증거다. 예쁘게 잇는 곡선 하나로 실제 없는 힘이나 여유 공간을 만들어 버린다. **경과**　[손 도구에서의 실제 발사로 전환](https://github.com/sys8994/honro/commit/995a9e2b5eeb25a897c9c905790f1f503d7a214b)하고 [R5에서 직전 위치 잔류와 반올림 제거](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_MOTION_RUNTIME_REDESIGN_REPORT.ko.md?plain=1#L136-L140). 마지막에는 [예측도 발사 상태를 전달](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/topview/src/flight.mjs#L43-L52)한다. 당시의 보간 방식과 간격은 교체할 수 있다. [P-019](PRINCIPLES.ko.md#p-019) [P-011](PRINCIPLES.ko.md#p-011)

<a id="c-054"></a>

### C-054 · 방울은 흔들려야 하지만 예상선까지 흔들려야 할까

**기록·구현**　[R5](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_MOTION_RUNTIME_REDESIGN_REPORT.ko.md?plain=1#L136-L140)는 방울 진동을 반영하는 순서를 바꿔 소켓과 예상점의 틈을 줄였다. 그런데 [12월 19일 후속](https://github.com/sys8994/honro/commit/d3d8041c53bbf37b0bb4dbfad3fae2e3f4fcca8c)은 방울·호리병·검이 충전 중 움직일 때마다 선의 출발점까지 떨린다고 명시한다.

**추론**　손의 떨림은 힘을 모은다는 연기일 수 있다. 선의 떨림은 총구가 흔들려 명중 위치가 달라진다는 정보다. 양쪽을 매 프레임 일치시키라는 지시는 의미가 다른 운동까지 합쳐 버린다. **경과**　[동료의 충전 직전 기준점을 어깨와 함께 회전](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/topview/src/world3d-view.mjs#L982-L1003)시키고 [설오의 표시 화살은 실제 당김을, 선과 실탄은 공통 당김 기준을 사용](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/topview/src/world3d-combat.mjs#L718-L729)했다. [C-053](#c-053)의 교훈은 예측과 결과의 신뢰다. 동작과 선을 언제나 픽셀 단위로 붙이라는 뜻은 아니다. [P-019](PRINCIPLES.ko.md#p-019) [P-020](PRINCIPLES.ko.md#p-020)

<a id="c-055"></a>

### C-055 · 하이라이트한 다섯을 맞히게 만들었더니 산개사 자체가 바뀌었다

**기록·전언**　[12월 16일 비교](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/BUG_LOG.md?plain=1#L55-L57)에서 원뿔 안 다섯이 표시돼도 평지 12m의 표본에서 평균 1.4명만 맞았다. [대상 배분 조준 도입](https://github.com/sys8994/honro/commit/918ad93dd2bb3b9f47dd5ab97c9259ae9e2dcabe)으로 표시를 맞히게 했다. [17일 사용자 결정](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/BUG_LOG.md?plain=1#L35-L45)은 무작위 산포가 의도라며 [배분을 원복](https://github.com/sys8994/honro/commit/e4c3404faf93cadb84548a439fe4324c64e60172)했다. 발수를 늘렸다가 [줄이며 중심 화살만 표시](https://github.com/sys8994/honro/commit/faf1508b986c0fcc4fc6294d80f7c1a13a91cb0a)하고 [경지별 증가를 다시 균등화](https://github.com/sys8994/honro/commit/4f134b2f4ad43d3cbc17cf05526e115f05fe8817)했다.

**추론**　‘저 다섯을 맞힐 수 있다’와 ‘이 선을 따르면 다섯을 맞힌다’는 다른 제안이다. 두 번째 약속을 지키려고 자동 배분하면 어디까지 위험을 감수할지 고르는 산개사의 맛도 사라진다. **경과**　[플레이어 예상과 검증용 재생](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/topview/src/flight.mjs#L47-L53), [실제 중심탄 분기](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/topview/src/world3d-combat.mjs#L807-L822)는 다르다. [산포 개별 각도·당김 검사](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/topview/tests/seolo-world-launch.test.mjs#L137-L152)도 중심탄은 예측과 일치하게 둔다. 무작위가 모든 기예에 좋다는 전례로 쓰지 않는다. [P-011](PRINCIPLES.ko.md#p-011) [P-005](PRINCIPLES.ko.md#p-005)

<a id="c-056"></a>

### C-056 · 휘겸이 돌격할 길이 땅에 묻혔다

**기록·전언**　[12월 18일 휘겸 돌격](https://github.com/sys8994/honro/commit/d62db3ef1de2ac97d98947c215d125063558b965)은 여러 시점에서 발 높이의 경로가 지면에 묻혔다. 1인칭 외의 시점까지 가슴 높이로 올리는 요청이 있었다. 이동할 몸의 중심을 볼 수 있게 한 경우다.

**추론**　발사점부터 궤도를 읽는 호리병 사격과 달리 이 선이 말하는 것은 내 몸이 어디를 지난다는 사실이다. **경과**　[모든 시점에서 높인 표시](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/topview/src/world3d-view.mjs#L1705-L1710)가 발판의 높이나 돌격의 물리 궤도 자체를 위로 옮기라는 요청으로 이어지지는 않는다. 화면 위의 다른 가림은 [C-068](#c-068)에 묶었다. [P-008](PRINCIPLES.ko.md#p-008) [P-011](PRINCIPLES.ko.md#p-011)

<a id="c-057"></a>

### C-057 · 한 박자 안에 충전을 취소하고 다시 당겼을 때 활이 튀었다

**기록**　[R5 M2-A](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_MOTION_RUNTIME_REDESIGN_REPORT.ko.md?plain=1#L131-L134)는 최대 당김을 풀고 1~5프레임 뒤 다시 잡는 상황을 비교했다. 80° 왼쪽 조준의 재입력 두 번째 프레임 손잡이 이동은 144.64px에서 3.58px로 줄었다. 일반적인 시작→최대→발사만 보면 빠지는 구간이다.

**추론**　취소하면 충전량은 즉시 사라질 수 있지만 이미 활을 잡고 있던 손은 다른 곳에서 다시 시작할 수 없다. **경과**　복귀 중인 자세에서 새 당김으로 이었다. 앞서 [최대 충전 중 춤추듯 자세가 풀리던 문제](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_PLAY_FEEDBACK_20261207_REPORT.ko.md?plain=1#L57)는 쥐고 있는 동안의 반복 주기 때문이었다. 즉시 탭은 0% 예측이 적용되고 표시 당김이 위력과 다를 수 있다는 한계도 기록됐다. 길게 당긴 것처럼 보이는 짧은 입력의 체감은 미확인이다. [P-009](PRINCIPLES.ko.md#p-009) [P-021](PRINCIPLES.ko.md#p-021) [P-011](PRINCIPLES.ko.md#p-011)

<a id="c-058"></a>

### C-058 · 반사 뒤의 마지막 피격음

**기록·구현**　[12월 초 VFX-5](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/BUG_LOG.md?plain=1#L303-L305)는 실제 HP 감소를 받아 완전 방호·빗나감·미리보기에서 대상 입자를 내지 않는 것을 확인했다. [파문술과 반탄파 후속](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_SOUND_DESIGN_NOTES.ko.md?plain=1#L207-L213)은 전개·반사·피해를 분리했다. 반사음이 최종 발동음을 먼저 소비하지 않게 했다. 모든 방호에서 오음이 재현됐다는 기록은 아니다.

**추론**　첫 소리와 입자가 적중을 먼저 선언하면 나중에 피해가 없을 때 공격이 무효 처리됐다고 느낄 수 있다. 반대로 튕겼는데 소리가 없으면 궤도 변화의 원인을 놓친다. **경과**　[접촉·가드·손실·사망의 구분](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_SOUND_DESIGN_NOTES.ko.md?plain=1#L79-L84)은 막힌 충격도 그에 맞게 울릴 수 있음을 남긴다. [P-007](PRINCIPLES.ko.md#p-007) [P-015](PRINCIPLES.ko.md#p-015)

## 듣고 알아차리는 사건과 장소

<a id="c-059"></a>

### C-059 · 설오와 휘겸이 같은 무기를 쓴 듯했다

**전언·기록**　[10월 23~24일 반려](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/taste/TASTE_LEDGER.md?plain=1#L26-L29). 무기 소리가 가볍고 활과 검이 서로 비슷했다. [삭제 전 승인 음원 연결 보고](https://github.com/sys8994/honro/blob/15912906f5e41f831374813c91a7af57f0f831fc/game/docs/skill-sfx-runtime-20261023/README.md?plain=1#L3-L15)에는 이미 많은 기예의 발사와 명중이 있었다. 연결 여부만으로 구분이 끝나지 않았다.

**추론**　활은 팽팽했던 것이 풀리고 칼은 무게가 지나간다. 강한 소리를 공통으로 얹어도 무엇이 힘을 냈는지는 모른다. **경과**　[승인 활시위로 교체](https://github.com/sys8994/honro/commit/8ac827038ac16bbc0ed791946c5db2af697ec15b)한 뒤 [12월 활 계통별 대역과 꼬리 조정](https://github.com/sys8994/honro/commit/5c1f4f886f557d65ad0bc23970e544e0ea2150b2)은 같은 활의 정체성을 유지했다. [방울 원음과 동일 재질의 공통 소리](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_SOUND_DESIGN_NOTES.ko.md?plain=1#L81-L82)도 허용된다. [P-015](PRINCIPLES.ko.md#p-015)

<a id="c-060"></a>

### C-060 · 까마귀한테서 화살 소리, 산박쥐한테서 불 소리가 났다

**기록**　[11월 3일 세 항목](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/BUG_LOG.md?plain=1#L600-L616). 공격 종류만 보고 까마귀·곡괭이 군집은 화살, 산박쥐는 불 소리를 냈다. 짐승이 물 때에는 등록되지 않은 소리라 조용했다. 날갯짓과 덜그럭거림으로 갈랐고 합성음의 무게 문제를 녹음으로 다시 다뤘다.

**추론**　적이 화면 밖에 있어도 소리로 다음 공격의 몸체와 재료를 예상한다. 잘못 난 화살 소리는 없는 사수를 찾게 한다. 아무 소리도 나지 않는 물기는 피해를 뒤늦게 알린다. **경과**　[반입 당시 버튼에 묻힌 전투음](https://github.com/sys8994/honro/blob/8c22ddeb9520d3ef52fbe5936f5b3c8778f31324/game/docs/BUG_LOG.md?plain=1#L104-L108)과 [후대의 타격·보조·UI 우선순위](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/taste/TASTE_LEDGER.md?plain=1#L39-L46)를 연결한다. 그날 재생 기록은 스피커로 들은 무게감의 수락까지 말하지 않는다. [P-015](PRINCIPLES.ko.md#p-015)

<a id="c-061"></a>

### C-061 · 터치 후 소리가 돌아오지 않았다

**기록**　[10월 14일 Android 무음](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/BUG_LOG.md?plain=1#L1729-L1733). 누름만으로 오디오를 열려다 미완료 요청이 다음 입력의 재시도도 막았다. 터치 해제 등 유효 입력에서 다시 시도하고 이미 지난 효과는 버렸다. 당시 검증은 장치 대역이었다. 밀린 소리의 일괄 재생은 방지한 위험이다.

**추론**　지난 공격 소리는 지금 들리는 순간 새 위험이 된다. 장치를 되살리는 일과 과거 사건을 다시 들려주는 일은 구분해야 한다. **경과**　[묵종의 늦은 준비·음소거 해제 규칙](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_SOUND_DESIGN_NOTES.ko.md?plain=1#L112-L114)도 같은 경계를 지킨다. 계속 흐르는 물소리와 한 번만 나는 타종은 다르다. [P-015](PRINCIPLES.ko.md#p-015) [P-006](PRINCIPLES.ko.md#p-006)

<a id="c-062"></a>

### C-062 · 묵종이 높아지는 때와 같은 대사를 다시 읽는 때

**전언·기록**　[방울은 긍정, 묵종은 더 낮고 무겁게](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/taste/TASTE_LEDGER.md?plain=1#L26-L28)라는 판단이 있었다. [첫 승인음 연결](https://github.com/sys8994/honro/blob/15912906f5e41f831374813c91a7af57f0f831fc/game/docs/mukjong-audio-20261023/README.md?plain=1#L1-L13)의 18장 고정 피치에서 [라운드와 억제에 따른 고조](https://github.com/sys8994/honro/blob/15912906f5e41f831374813c91a7af57f0f831fc/game/docs/mukjong-round-pitch-20261023/README.md?plain=1#L3-L11)로 바뀌었다. [후속 정본](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_SOUND_DESIGN_NOTES.ko.md?plain=1#L101-L114)은 재독·이어하기를 새 타종으로 세지 않는다.

**추론**　음이 올라가면 결박이 조여 오는 시간을 듣게 된다. 개인 턴 수만큼 울리거나 읽던 대사를 열 때 또 울리면 거짓 시간이 흘러간다. 너무 빨리 해설하면 아직 듣지 못한 변화까지 인물이 먼저 안다. **경과**　소리 시작 성공에 맞춰 음악을 물리고 고조 반응에는 실제 가청 조건을 둔다. [감쇠 검사 실패의 원인](https://github.com/sys8994/honro/blob/15912906f5e41f831374813c91a7af57f0f831fc/game/docs/mukjong-bgm-duck-20261023/README.md?plain=1#L5-L9)은 검사 자체의 호출이었다. 실제 오타종 관찰로 올리지 않는다. [P-015](PRINCIPLES.ko.md#p-015) [P-003](PRINCIPLES.ko.md#p-003) [P-006](PRINCIPLES.ko.md#p-006)

<a id="c-063"></a>

### C-063 · 다 떠난 주막의 음악이 전투 첫 순간에 돌아왔다

**기록**　[12월 7일 인계](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_SOUND_DESIGN_NOTES.ko.md?plain=1#L203-L205). 산길에서 이미 무음이 된 음악에 전투의 음량 복구가 걸릴 수 있었다. 새 곡을 고른 뒤 음량을 복구하고 나가는 곡은 직전의 감쇠를 보존했다.

**추론**　앞에서 귀로 느낀 주막과의 거리가 순간적으로 0이 된다. 전환이 부드럽더라도 소리의 방향이 틀리면 장면이 뒤로 간다. **경과**　[재제보 재현](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_PLAY_FEEDBACK_20261207_REPORT.ko.md?plain=1#L55)에서 나가던 곡의 음량이 0에서 0.35로 뛰던 것이 수정 뒤에는 0으로 유지됐다. 일반 곡 교차와 사용자 음량은 유지했다. [M1의 협곡과 능선](https://github.com/sys8994/honro/commit/c9f8212129da002276bdefc7cf81dec845cc7897), [낙수·바람·풀벌레의 경로별 검사](https://github.com/sys8994/honro/blob/c6ed6db33b67d152ee0137030b6d6db3f5312c44/topview/tests/m1-place-sound.test.mjs#L6-L26)는 장소가 주도하는 변화의 비교 사례다. [P-016](PRINCIPLES.ko.md#p-016)

<a id="c-064"></a>

### C-064 · 소단의 밤에 방울을 아무 때나 울리지 않은 이유

**기획·구현**　[12월 13일 09·10장](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_SOUND_DESIGN_NOTES.ko.md?plain=1#L215-L217)은 거의 정지한 잎과 먼 저녁 숲을 공유하되 거리감을 다르게 뒀다. 대사 때 새 가지 소리를 보류하고 돌풍이나 임의 방울을 섞지 않았다. [지역별 음향 구현](https://github.com/sys8994/honro/commit/412bb93bd6561dde05867ef7fc3df35a7def5cc7)도 확인할 수 있다.

**추론**　받이진에서 방울이 사건을 알리려면 평온할 때 같은 신호가 수시로 들려서는 안 된다. 이때의 정적은 다음 소리가 무엇을 뜻하는지 정해 준다. **경과**　채택된 예방 사례다. 무작위 방울을 넣었다가 사용자가 반려한 것으로 세지 않는다. [P-016](PRINCIPLES.ko.md#p-016) [P-015](PRINCIPLES.ko.md#p-015)

## 조작을 알려 주는 화면과 진행의 약속

<a id="c-065"></a>

### C-065 · 장부를 들고 휘겸 옆에 왔는데 철수 0/2

**전언·구현**　[12월 21일 실플레이 8턴](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_UI5_PLAN.ko.md?plain=1#L21-L31)에는 휘겸 이름이 붙은 원과 이동한 휘겸이 떨어져 있었다. 출발점에서는 짐과 사람이 같은 자리에 있어 차이가 숨었다. [변경](https://github.com/sys8994/honro/commit/383b3438d83c32a3220c21a217028a4801249451)은 고정된 짐 위치에서 살아 있는 휘겸의 발밑으로 기준을 옮겼다.

**추론**　‘곁’이라는 말에는 사람이 옮겨 가면 따라가야 한다는 뜻이 있다. 구호 대상을 따라간 사람이 잘못한 것으로 보이면 이름과 원 중 하나를 무시해야 한다. **경과**　[원래 자리 0/2, 한 명 합류 후 재개 1/2, 위협이 남은 2/2](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_UI5_REPORT.ko.md?plain=1#L7-L21)를 나눴다. [행동 가능한 위협 조건](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_GAMEPLAY_MISSION_PACING_PLAN.ko.md?plain=1#L209)은 안전 확보까지 요구하는 철수와 단순 도달 [C-008](#c-008)의 중요한 차이다. [P-002](PRINCIPLES.ko.md#p-002) [P-005](PRINCIPLES.ko.md#p-005) [P-017](PRINCIPLES.ko.md#p-017)

<a id="c-066"></a>

### C-066 · 수색은 쓸 수 있는데 목록에서만 사라졌다

**기획·구현**　[UI-5 원인](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_UI5_PLAN.ko.md?plain=1#L48-L53)은 포격 대기 분기와 앞 네 항목 제한이었다. [이전의 반대 사례](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/BUG_LOG.md?plain=1#L519-L523)에서는 자동으로 진행되는 곳도 E를 요구하는 것처럼 보였다.

**추론**　플레이어는 화면에 적힌 행동들을 지금 고를 수 있는 수로 읽는다. 없는 단축키를 기다리거나, 가능한 수색을 모른 채 공격만 고를 수 있다. **경과**　[UI-5R에서 선택과 실제 발사 비용을 구분](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_UI5_REPORT.ko.md?plain=1#L108-L112)하고 [R2에서 고정 버튼과 별도 E 조건](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_UI5_REPORT.ko.md?plain=1#L118-L123)을 반영했다. ‘다 보여라’도 ‘네 칸이면 된다’도 조건을 대신하지 못한다. [P-017](PRINCIPLES.ko.md#p-017)

<a id="c-067"></a>

### C-067 · 지도 위에 손가락 둘을 나란히 움직였는데 확대됐다

**기록·구현**　[11월 말 M3.2](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/BUG_LOG.md?plain=1#L311-L313). 한 손가락 이벤트가 먼저 와서 간격이 잠시 달라졌다. [두 접점을 함께 읽고 우세 동작을 유지](https://github.com/sys8994/honro/commit/a8f3d712a5df96c0c7bd4623a969229720080849)했다. [옛 여정첩의 핀치 뒤 한 손가락 이동](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/BUGFIX_CONTEXT.md?plain=1#L25-L27)도 손을 떼는 도중 핀 클릭으로 잘못 읽지 않게 했다.

**추론**　한 사람이 한 동작을 했는데 기계가 도착 순서에 따라 서로 다른 두 명령을 낸다. 작은 변화 하나마다 의미를 다시 정하면 의도대로 움직이려는 손이 보정 동작을 반복해야 한다. **경과**　취소 시 남은 갱신은 지웠다. 옛 여정첩 지도 자체는 [REST-UX에서 퇴역](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_REST_UX_V2_PLAN.ko.md?plain=1#L59-L61)했다. [P-021](PRINCIPLES.ko.md#p-021)

<a id="c-068"></a>

### C-068 · 발사하려고 누른 손가락이 가장 중요한 숫자를 가렸다

**기록·구현**　[AIM-3D 실험 말미](https://github.com/sys8994/honro/commit/5c78c769b455203d9a0b338ccef4f053bea954b7)에는 중앙 충전 표시가 궤적과 겹쳐 옆으로 옮겼다. [UI-5R](https://github.com/sys8994/honro/commit/c6f49689eb98acdd28357364ddfd30a4a456b7bb)에서는 터치 충전 중의 수치가 문제였다. [기예 위, 장부가 나오면 그 위](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_UI5_REPORT.ko.md?plain=1#L112)로 읽을 위치를 바꿨다.

**추론**　손을 떼면 발사된다. 읽으려면 먼저 떼야 하는 숫자는 결정에 쓸 수 없다. 터치 영역을 밀어 버리면 같은 손가락으로 누르던 안정성도 잃는다. **경과**　수치와 누르는 위치를 분리했다. 검사에서 요소끼리 안 겹친 것과 실기 두 엄지의 편안함은 별개다. [P-008](PRINCIPLES.ko.md#p-008) [P-021](PRINCIPLES.ko.md#p-021)

<a id="c-069"></a>

### C-069 · ‘두드리는 벽’에서 목표가 많을수록 적이 보이지 않았다

**전언·기록**　[11월 14일 반려](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/taste/TASTE_LEDGER.md?plain=1#L63-L66). 적마다 반복되는 이름표와 큰 화살표가 전장을 덮었다. 구분용 작은 표시와 목표 안내의 이름·잔여 수로 역할을 나눠 달라는 요청이었다. [앞선 11월 3일 메뉴·HUD 장식 문구 제거](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/BUG_LOG.md?plain=1#L600-L604)와도 통한다.

**추론**　같은 이름 열 번보다 ‘어느 적인가’와 ‘몇이 남았나’에 각각 한 번 답하는 편이 유용하다. 글자를 지웠을 때 판단 정보까지 사라진다면 다른 문제다. **경과**　[현행 UI 문구 원칙](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_UI3_PLAN.ko.md?plain=1#L11-L13)은 상태·오류·접근성·비가역 고지·승인 서사를 남긴다. [C-036](#c-036)처럼 일상의 호칭도 의미를 바꿀 수 있다. [P-017](PRINCIPLES.ko.md#p-017) [P-008](PRINCIPLES.ko.md#p-008)

<a id="c-070"></a>

### C-070 · 휴식터에서는 인물을 눌렀나, 불을 눌렀나

**기록**　[3장 REST-UX](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/BUG_LOG.md?plain=1#L9-L11)에서 설오가 과녁을 가렸고 책과 이름이 모닥불을 덮었다. 본체와 말풍선은 대화, 불과 짐은 정비, 따로 놓인 책은 여정첩으로 나누고 보행 중에도 조작점이 보이는지 다뤘다.

**추론**　같은 풍경이 곧 메뉴라면 물건의 위치가 버튼의 이름이다. 사람이 지나갈 때 불이 사라지거나 책이 불에 겹치면 여기가 어떤 시설인지 알아도 누를 곳이 불분명하다. **경과**　[초기 안전 구도와 후속 보완](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_REST_UX_V2_REPORT.ko.md?plain=1#L47-L51)으로 조작을 살렸다. 얼마큼 가까이 있어야 쉴 수 있는지는 다음 사례에서 다시 갈렸다. [P-017](PRINCIPLES.ko.md#p-017) [P-008](PRINCIPLES.ko.md#p-008)

<a id="c-071"></a>

### C-071 · 가리지 않는 모바일 구도였지만 일행과 너무 멀어졌다

**전언**　[12월 21일 실제 모바일 반려](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_REST_UX_V2_REPORT.ko.md?plain=1#L74-L81). 안전 구도에서 벗어나는 폭을 작게 제한해 위에서 멀리 보는 장면이 남았다. 모닥불은 언제나 렌즈를 보는 한 장이었다. 종결 뒤 이 두 부분만 다시 열렸다.

**추론**　모두를 내려다보면 시설을 찾기는 쉬워도 옆에 앉아 있는 거리감이 사라진다. 돌아볼 때도 정면만 있는 불은 그 거짓을 더 드러낸다. **경과**　[낮고 가까운 후보와 접힌 화염](https://github.com/sys8994/honro/commit/9f48475e80a4a757fbfd1b2208521398d7a8f0a5)을 쓰면서 터치·보행 공간을 남겼다. 투영 크기 증가와 비용 증가를 함께 기록했고 실기 재수락은 미확인이다. [P-008](PRINCIPLES.ko.md#p-008) [P-016](PRINCIPLES.ko.md#p-016)

<a id="c-072"></a>

### C-072 · 여정첩에서 방금 저장한 첫 턴을 거절했다

**기록**　[12월 20일 3장](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/BUG_LOG.md?plain=1#L13). 일부 초기 데이터가 전투 판본 14를 과거 값 11로 덮어 새 저장도 읽지 못했다. [옛 프로필 실패 경로](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/BUG_LOG.md?plain=1#L863-L865)에서는 읽지 못한 원문을 새 시작으로 간주해 자동 저장으로 덮을 위험이 있었다. 후자는 잠재 경로다.

**판본 유의**　조사 기준 [저장 문서](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/CAMPAIGN_CONTINUITY.md?plain=1#L19-L26)는 전투 12라고 적고, [엔진](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/shared/engine/src/world.ts#L184)·[유효성 검사](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/shared/runtime/profile-store.js#L52-L56)·[MONSTER-CORE](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/MONSTER_CORE_REDESIGN_20261218.ko.md?plain=1#L494)는 14를 가리킨다. 문서와 구현의 차이다. 불일치로 해당 슬롯을 폐기하는 정책과 새 저장 자체에 옛 번호가 섞였던 결함을 혼동하면 안 된다. 이 차이로 새 손상이 일어났다는 증거는 없다.

**추론**　유효한 기록을 못 읽는 일과 유효하지 않은 기록을 무리하게 읽는 일은 모두 플레이어가 만든 과거를 바꾼다. **경과**　3장은 새 전투를 만들 때에만 옛 판본 값을 제외했다. [현재 이어하기 경계](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/CAMPAIGN_CONTINUITY.md?plain=1#L9-L16)는 정상 턴, 정산, 손상·판본 불일치를 구별한다. 모든 기록을 무조건 강제 이관하자는 뜻은 아니다. [P-006](PRINCIPLES.ko.md#p-006)

## 같은 세계에서 다른 선택을 할 수 있는가

<a id="c-073"></a>

### C-073 · 수비하던 등불이 돌아왔지만 계속 높은 곳에 떠 있다

**기록·구현**　[AI 2.1 마감 반례](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_MONSTER_AI_PHASE2_REPORT.ko.md?plain=1#L169-L172). 지키는 자리에서 멀어졌는지는 높이까지 재면서 복귀 명령에는 높이가 빠졌다. 시험의 등불은 8턴 뒤에도 원래 1.15m가 아닌 4.15m에 남았다. 까마귀와 박쥐는 서로 반대 방향에서도 실패했다.

**추론**　날 수 있는 존재에게 자리는 망을 보거나 공격할 수 있는 높이까지 포함한다. 원래 자리로 돌아오면서 바위를 그냥 통과해도 추격을 끊은 플레이어의 전술이 무색해진다. **경과**　[바위 위로 올랐다가 내려오며 차례를 쓰는 경우, 막혀서 쉬는 경우](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/topview/tests/monster-ai-phase2.test.mjs#L230-L291)를 함께 다뤘다. [P-013](PRINCIPLES.ko.md#p-013) [P-022](PRINCIPLES.ko.md#p-022)

<a id="c-074"></a>

### C-074 · 고원 위 들개 셋이 내려오지도 않고 차례만 붙들었다

**기록**　[12월 15일 2장](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/BUG_LOG.md?plain=1#L75-L77). 계곡에 내려간 설오와 상여까지 걸어서 이어지지 않는데 같은 길을 찾다가 계획 상한까지 섰다. 재탐색을 줄이고 닿을 수 없으면 멈췄다. [다른 반례](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_MONSTER_AI_PHASE2_REPORT.ko.md?plain=1#L174-L177)에서는 갈 길이 있는데도 1cm 앞의 같은 끝점을 23회 요구했다.

**추론**　위에서 길을 지키는 대기는 말이 된다. 갈 수 없는 곳을 향해 같은 일을 반복하다 플레이어 시간만 쓰는 것은 다른 정지다. **경과**　[막힌 표적 외에 쏠 사람이 있을 때와 명시 지시가 있을 때](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/topview/tests/monster-ai-phase2.test.mjs#L309-L354)도 나눴다. 무조건 접근하거나 무조건 쏘게 만드는 원칙으로 바꾸지 않는다. [P-022](PRINCIPLES.ko.md#p-022) [P-004](PRINCIPLES.ko.md#p-004)

<a id="c-075"></a>

### C-075 · 적 여섯이 움직였다는 이유로 나머지 위협이 사라진다

**전언·기록**　[PACE의 상한 폐기](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_GAMEPLAY_MISSION_PACING_PLAN.ko.md?plain=1#L33-L41)는 과거 한 번에 하나씩 움직이던 때의 제한을 그룹 행동에 가져온 문제를 짚는다. [10장 비교](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_GAMEPLAY_MISSION_PACING_PLAN.ko.md?plain=1#L165-L173)는 앞선 판의 여섯 자리와 실제 참여 후보 증가를 보여 준다. 소단 체력을 회복시킨 대기 조건이므로 일반 플레이의 승률은 알 수 없다.

**추론**　저편 수비병이 쉬는 이유가 맡은 고개를 지켜야 해서라면 다음 행동을 생각할 수 있다. 앞선 여섯이 누구였는지에 달렸다면 내가 살핀 거리와 엄폐가 의미를 잃는다. **경과**　[남은 제한 제거와 실제 생성 무리에만 나오는 대사](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_GAMEPLAY_MISSION_PACING_PLAN.ko.md?plain=1#L203-L211). 모두가 판단할 기회를 받는 것과 전원이 동시에 달려드는 것은 다르다. [P-022](PRINCIPLES.ko.md#p-022) [P-012](PRINCIPLES.ko.md#p-012)

<a id="c-076"></a>

### C-076 · 진흙 밀기의 예고 안에서 옆으로 한 걸음

**기록·구현**　[2.1 반례](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_MONSTER_AI_PHASE2_REPORT.ko.md?plain=1#L178-L179). 범위 안에서 옆으로 옮기면 밀리는 방향이 약 ±50° 달라졌다. 같은 턴의 터줏바람과 곡성은 순서에 따라 한 번 또는 두 번 밀었다. [세 위치와 처리 순서 비교](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/topview/tests/monster-ai-phase2.test.mjs#L364-L390)로 고정 방향과 한 번의 변위를 확인했다.

**추론**　밀림을 완전히 피하지 못해도 뒤를 절벽에서 평지로 바꾸는 것은 대응이다. 타격 시점에 축을 새로 정하면 예고를 보고 바꾼 한 걸음의 의미가 사라진다. **경과**　밀기·곡성은 예고 축을, 원래 중심에서 퍼지는 울림은 방사형을 유지한다. 두 피해가 반드시 두 밀침인 것도 아니다. [P-012](PRINCIPLES.ko.md#p-012) [P-007](PRINCIPLES.ko.md#p-007)

<a id="c-077"></a>

### C-077 · 교각귀에게 쏜 화살이 잘못됐나, 체력이 많은가

**기록**　[12월 16일 6장](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/BUG_LOG.md?plain=1#L55-L61)에서 겉 체력 734에 몸통·정면 감쇠가 겹쳐 정면 실효 체력은 약 3,160이었다. 단단한데 공격이 닿지 않는다는 문제에 당시는 체력과 피격 부위, 정면 방어, 공격 거리까지 같이 바꿨다.

**추론**　얼굴을 노릴 이유와 피해야 할 일격이 보여야 다음 한 발에서 각을 바꿀 수 있다. 아무 데나 오래 쏴야 끝나는 상대에게는 내 접근이 틀렸는지 알아낼 수 없다. **경과**　[12월 18일 이후 기본 스펙과 공개 레벨 결정](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/MONSTER_CORE_REDESIGN_20261218.ko.md?plain=1#L11-L18), [6장 재조정](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/MONSTER_CORE_REDESIGN_20261218.ko.md?plain=1#L436-L444), [여러 생성 경로에서 고유 패턴 누락도 보완](https://github.com/sys8994/honro/commit/9fa45f15450bd513ee9ce1a162f7772acaa5abd6). 16일의 장별 수치는 현행 처방으로 옮기지 않는다. [P-022](PRINCIPLES.ko.md#p-022) [P-007](PRINCIPLES.ko.md#p-007)

<a id="c-078"></a>

### C-078 · 10장 의식 후 동쪽 외문까지 모두 걸어 나가야 했다

**기록·기획**　[PACE 실측](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_GAMEPLAY_MISSION_PACING_PLAN.ko.md?plain=1#L203-L211)은 앞선 약 125m 추산과 달리 104m, 일반 7턴·수색 5턴이었다. [2단계 변경](https://github.com/sys8994/honro/commit/1bad307070fae8097772d13aed5d01a2c6e4b877)은 지리를 남기고 집결지를 아랫길 어귀로 옮겼다. 따라오는 소단과 퇴로 차단조가 있고 현장 위협을 해결하면 휘겸이 문을 맡는 장면으로 잇는다.

**추론**　긴 퇴로의 긴장은 누가 먼저 가고 누가 뒤를 맡으며 어디서 적을 묶느냐에 있다. 이미 안전해진 다음 같은 방향으로 네 명을 반복 이동시키는 동안에는 그런 판단이 남지 않는다. **경과**　[이동 자체가 도전인 경우를 구별한 기획](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_GAMEPLAY_MISSION_PACING_PLAN.ko.md?plain=1#L55-L60)을 따른다. 내내 턴제인 전장과 전투 전 [C-004](#c-004)의 보행 선택은 분리한다. [P-023](PRINCIPLES.ko.md#p-023) [P-005](PRINCIPLES.ko.md#p-005)

<a id="c-079"></a>

### C-079 · 호송의 턴 수를 줄이려고 길의 적부터 뺐다

**기록**　[옛 23장 검토](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/audit/stage23-current-native-review-20261104.md?plain=1#L3-L21). 빠른 통과를 위해 적을 덜어 낸 여러 안은 비교 후 반려됐다. [당시 기록을 바로잡은 커밋](https://github.com/sys8994/honro/commit/c751c6c7b88b0f7a2c43df563db71512cb5e5064)은 검토 대상 40명과 조건을 되돌리고 HUD 가림 수정만 남긴 시점을 명시한다. [다른 배치 비교에서 호송 대상의 총 손실과 적에게 받은 손실이 반대로 간 까닭](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/audit/stage23-current-native-review-20261104.md?plain=1#L357-L366)은 아군 화살이었다.

**추론**　아군이 짐 뒤에서 위험한 각도로 쏜 일과 적이 호송을 몰아붙인 일은 수치가 비슷해도 다른 선택을 요구한다. **경과**　이는 당시 작업자의 반려다. 턴 목표의 사용자 면제나 40명 유지의 영구 승인을 뜻하지 않는다. [P-023](PRINCIPLES.ko.md#p-023) [P-007](PRINCIPLES.ko.md#p-007)

## 풍경의 단서와 그것이 끊기는 경계

<a id="c-080"></a>

### C-080 · 44장 뿌리 위로 허공에 그어진 길

**기록**　[11월 23일](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/BUG_LOG.md?plain=1#L239-L244). 동쪽 오르막에 보행 판정과 선은 있었으나 뿌리 덩어리를 가로지르는 윗면이 그림에 없었다. [기존 근경에 뿌리 한 줄기의 몸·턱·밝은 결을 연결](https://github.com/sys8994/honro/commit/954e0ea4e68a0838038822d2e2e84517f4ee8126)했다. 길을 새로 여는 수정이 아니었다.

**추론**　안내선을 믿는 사람과 화면의 지형을 믿는 사람이 다른 길을 보게 된다. 외곽과 윗면의 단서가 부족하면 아무리 정교한 내부 무늬도 발을 받쳐 주지 못한다. **경과**　[단색 채움, 단순 외곽, 지나친 상세, 불명확한 경계에 대한 서로 다른 반려](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/taste/TASTE_LEDGER.md?plain=1#L22-L34)와 [세 기준의 출처](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/taste/HONRO_TASTE_BIBLE.md?plain=1#L48-L52)를 함께 본다. 세 요구의 동시 충족은 사용자 판단이고 압축 문장은 당시 AI 제안이다. [P-024](PRINCIPLES.ko.md#p-024) [P-013](PRINCIPLES.ko.md#p-013)

<a id="c-081"></a>

### C-081 · 호수의 거대한 어둠은 좋았는데 그 호수는 아니었다

**전언·구현**　[11월 18일 전언](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/taste/TASTE_LEDGER.md?plain=1#L67)에서는 1막 5장에 추가한 암시의 발상은 살리고 장소를 반려했다. [이동 전후와 주석](https://github.com/sys8994/honro/commit/02915179e601796c8e68deb252ff0ad248392b61)은 물웅덩이에서 보이던 비적대적 징조를 16장 잠운사 지하의 어둠으로 옮겼다.

**추론**　거대하다는 느낌은 크기 배율과 함께 ‘저 아래로 얼마나 더 이어질까’에서 나온다. 전모를 숨길 깊이가 없는 곳에서는 뒤에 만날 존재가 벌써 얕은 물에 낀 것으로 읽힐 수 있다. **경과**　당시 옮긴 곳은 16장이다. 3막 지하도 언급된 대안이며 모든 호수에서 암시가 금지된 것은 아니다. [P-024](PRINCIPLES.ko.md#p-024) [P-002](PRINCIPLES.ko.md#p-002)

<a id="c-082"></a>

### C-082 · 큰 청동 종은 주위 암반과 같은 그림 속에 있는가

**전언·구현**　[묵종의 그라데이션 반려](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/taste/TASTE_LEDGER.md?plain=1#L26-L29), [10월 18일 청동 후보](https://github.com/sys8994/honro/commit/7c34ec0d1c80bb78b14c4e56b403008f6136a6a7), [23일 평면 v06의 미통합 표시](https://github.com/sys8994/honro/blob/0f42d54c2e226ebbfde4d588f8deb178eff11b47/art/environment/mukjong-flat-v06/node-review-06.json), [승인 v08 연결](https://github.com/sys8994/honro/commit/9488201097469d7949e78c8e087855b3f23282c3)을 구분한다. 전언만으로 반려된 파일을 특정 후보의 SHA에 대응시키지 않는다.

**추론**　중요한 물체를 빛나게 하는 일과 주위 세계에서 도려낸 듯한 재질로 만드는 일은 다르다. 종의 무게는 외곽과 면의 방향으로도 줄 수 있다. **경과**　당시 [벡터 자산·원경·기술 효과의 허용 차이](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/taste/TASTE_LEDGER.md?plain=1#L41-L46)는 매체에 따른 선택이다. 실시간 3D 광원의 명암 변화를 금할 이유는 없다. [P-024](PRINCIPLES.ko.md#p-024) [P-010](PRINCIPLES.ko.md#p-010)

<a id="c-083"></a>

### C-083 · 카메라를 돌렸을 뿐인데 석등이 꺼졌다

**전언·기록**　[12월 18일 야간 등화](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_PLAY_FEEDBACK_20261218_PLAN.ko.md?plain=1#L10-L14). 광원의 원점이 화면 밖이어도 비추는 바닥은 남는다. [기존 원점·거리 기준](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_PLAY_FEEDBACK_20261218_PLAN.ko.md?plain=1#L23-L32)을 [받는 곳까지 보는 기준](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/BUG_LOG.md?plain=1#L15-L19)으로 바꿨다. [주막 출입구 등화](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_PLAY_FEEDBACK_20261218_PLAN.ko.md?plain=1#L165-L167)는 원점이 화면 밖이어도 빛을 주고 실제 소등 신호에는 그 등만 꺼졌다.

**추론**　불이 꺼지면 무슨 일이 생겼는지 주위를 살피게 된다. 단순한 고개 돌림과 사건 신호가 같은 결과를 내면 진짜 소등도 신뢰를 잃는다. **경과**　보이지도 비추지도 않는 먼 불까지 모두 그리라는 규칙은 아니다. [P-016](PRINCIPLES.ko.md#p-016) [P-020](PRINCIPLES.ko.md#p-020)

<a id="c-084"></a>

### C-084 · 모닥불로 돌아와 처음 고개를 돌리는 순간의 멎음

**기록**　[정식판 PFS-3·4](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/BUG_LOG.md?plain=1#L1-L7). 첫 화면을 준비한 다음에도 회전으로 처음 보는 상세 단계에서 동기 대기가 발생했다. [12월 22일 실기 결론](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_PFS_M4_REPORT.ko.md?plain=1#L94-L101)은 일부 개선과 첫 HUD·간헐적 진입 지연, 근접 제보 미종결을 함께 남겼다. 별도 [REBIRTH R2](https://github.com/sys8994/honro/blob/c00a7f36bf5e179e537b2cd8b67eaf0ac67d6c26/game/docs/topview/WORLD_3D_REBIRTH_R2_REPORT.ko.md?plain=1#L76-L78)에서도 소나무·억새·한지등과 처음 만날 때 수백 ms 대기가 남았다.

**추론**　돌릴 수 있다고 믿고 손을 댄 첫 순간이 멎으면 조작이 무시됐는지 불러오는 중인지 모른다. **경과**　[G0-A 구간 기록](https://github.com/sys8994/honro/blob/c6ed6db33b67d152ee0137030b6d6db3f5312c44/game/docs/topview/WORLD_3D_GENESIS_G0_INTEGRATION_REPORT.ko.md?plain=1#L63-L71)에서도 보행·인계 시작의 최대 간격은 줄었지만 HUD 전환·첫 대사 구간의 최대 간격은 늘었다. 촬영과 대화가 섞인 수치다. 서로 다른 실험을 하나의 성능 추세로 합산하지 않는다. [P-004](PRINCIPLES.ko.md#p-004) [P-023](PRINCIPLES.ko.md#p-023)

## 같은 장면을 다시 열었을 때

<a id="c-085"></a>

### C-085 · 출발 인사를 받으며 일어나는 설오가 주모를 외면했다

**재제보·구현**　[12월 6일](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_PLAY_FEEDBACK_20261206_REPORT.ko.md?plain=1#L12-L14)에는 주모를 평상 위에 세운 안을 버리고 본채 앞 지면으로 옮겼다. [7일 수정](https://github.com/sys8994/honro/commit/e6c1f4a2e9fa28c49253b063af3a40e1459ad5ad) 이후에도 [출정에서만 주모를 보지 않는다](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_PLAY_FEEDBACK_20261207_REPORT.ko.md?plain=1#L44-L54)는 문제가 남았다. 일반 대화와 출정은 다른 경로였다.

**추론**　인사가 끝나는 때는 대화창이 닫힐 때와 다르다. 자리를 털고 일어나며 잠시 돌아봐야 주모의 말이 설오에게 가닿았다고 느낀다. **경과**　[기립 도중 주모 머리를 바라보다 첫걸음에 풀기](https://github.com/sys8994/honro/commit/79e34542ee9d567dac7f2116bd804d935ab6780c)에서 팔과 활의 접점은 보존했다. [C-029](#c-029)는 반대편 사람의 문제다. [G0-A 도착 대화의 mountainGaze](https://github.com/sys8994/honro/blob/c6ed6db33b67d152ee0137030b6d6db3f5312c44/topview/src/rebirth/m1/inn-life.mjs#L8-L21)는 두 사람이 시차를 두고 같은 산을 본다. 상대를 보지 않아도 상대의 관심을 따라갈 수 있다. [P-001](PRINCIPLES.ko.md#p-001) [P-004](PRINCIPLES.ko.md#p-004)

<a id="c-086"></a>

### C-086 · 불가에서 다음에 움직일 사람을 알아맞힐 수 있었다

**기록**　[휴식 1단계](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_REST_IDLE_PLAN.ko.md?plain=1#L133-L139)에서는 첫 사람만 바뀌고 줄을 돌았다. 네 명의 등록 순서를 고정하고 초기값 100개를 넣어도 첫 세 행동 순서는 네 종류였다. 혼자인 설오는 둘만 번갈았다.

**추론**　서로 눈치를 보거나 혼자 심심해하는 사람에게도 차례표가 보이면 불가의 시간이 또 하나의 턴처럼 느껴진다. 그렇다고 침통한 밤에 장난을 꺼내는 편이 더 믿기 어려울 수 있다. **경과**　[후속 기록](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_REST_IDLE_PLAN.ko.md?plain=1#L164-L169)은 자세·장소·동행에 맞춘 선택, 낙엽에 반응하는 설오와 장난을 덜어 낸 09장을 구분한다. 07장 네 명은 임시 구성이다. 소단의 나무 장면은 조건만 검사했고 정식 1~10장 출정 전에는 소단이 없다. [P-001](PRINCIPLES.ko.md#p-001) [P-018](PRINCIPLES.ko.md#p-018)

<a id="c-087"></a>

### C-087 · 버튼들이 함께 들어오기 직전에 빈 녹색 상자가 보였다

**재제보·기록**　[12월 6일의 상하 패널 등장](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_PLAY_FEEDBACK_20261206_REPORT.ko.md?plain=1#L15)과 [7일의 버튼 동시 등장](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_PLAY_FEEDBACK_20261207_REPORT.ko.md?plain=1#L10)은 전투에 들어온 뒤의 화면을 봤다. [다시 들어온 제보](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_PLAY_FEEDBACK_20261207_REPORT.ko.md?plain=1#L44-L53)는 직전 출정 화면에서 이미 캔버스를 줄여 그 밑의 휴식터 바탕이 보였다고 한다.

**추론**　한쪽이 물러나고 다른 쪽이 들어올 때, 그 사이 잠깐이라도 세계를 받치던 배경이 사라지면 화면이 바뀌는 이유가 ‘도착했다’에서 ‘다시 뜬다’로 바뀐다. **경과**　화면을 가득 채운 채 투영 위치를 보정하고 마지막 출정과 진입 중간을 확인했다. 같은 날 미니맵 반쪽 공백은 지형에만 옛 지도 좌표를 쓴 별개의 원인이었다. [P-004](PRINCIPLES.ko.md#p-004) [P-008](PRINCIPLES.ko.md#p-008)

<a id="c-088"></a>

### C-088 · 담허를 초기화했을 때 불려 오는 두 얼굴

**전언·기록**　[12월 13일 다섯 번째 수정본 승인](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_DAMHEO_DONOR_20261213.ko.md?plain=1#L3-L9) 당시 얼굴 에디터와 게임의 기본 담허는 서로 다른 파일이었다. 두 곳 모두 승인본을 기본으로 삼으라는 요청이었다.

**추론**　초기화는 지금 동행하는 담허를 데려온다는 약속이다. 어제 깎아 둔 턱은 어제의 얼굴을 기준으로 한 선택이다. 수치가 남았어도 기저가 달라져 볼이 움직이면 선택은 잃어버린 셈이다. **경과**　[기본값·내보내기·옛 R3 분리](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_DAMHEO_DONOR_20261213.ko.md?plain=1#L19-L24)와 [실제 초기화 기록](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_DAMHEO_DONOR_20261213.ko.md?plain=1#L31)이 남았다. [지팡이를 쥐는 손이 바뀌며 빗나간 기파](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_DAMHEO_DONOR_20261213.ko.md?plain=1#L15-L17)는 시연의 힘만 고쳤다. 동일 인물을 지킨다는 이유로 사격 법칙까지 바꾸지 않았다. [P-006](PRINCIPLES.ko.md#p-006) [P-010](PRINCIPLES.ko.md#p-010)

<a id="c-089"></a>

### C-089 · 장소와 사건을 풀어 쓴 곡명의 반려

**전언**　[11월 27일](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/taste/TASTE_LEDGER.md?plain=1#L69)에 장소와 사건을 문장으로 설명한 첫 제목안이 반려됐다. [삭제 전 제목 검토 문서](https://github.com/sys8994/honro/blob/15912906f5e41f831374813c91a7af57f0f831fc/game/docs/BGM_TITLE_REVIEW.md?plain=1#L1-L5)는 01 〈혼로〉와 99 〈마중〉, 짧은 한국어 중심에 드문 문장형을 남겼다. 반려된 안의 엔딩 제목 원문은 미확인이다.

**추론**　화면에 뜨는 제목도 그 장면을 읽는 한 목소리다. 마중이라는 말은 누가 누구를 기다렸는지 떠올릴 틈을 준다. 사건을 요약하는 제목이라면 관객보다 먼저 해석을 끝낸다. **경과**　[당시 60장 반영 기록](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/BUG_LOG.md?plain=1#L351-L355)과 [배곡표](https://github.com/sys8994/honro/blob/ed542e2921625f20935cbfb3d65e84fe7257a82c/assets/bgm/README.md?plain=1#L15-L22)에서 천도 〈길닦음〉과 첫 엔딩 스틸부터의 〈마중〉은 등장 시점도 다르다. 옛 6막의 사용례다. 문장형 금지나 현행 엔딩의 확정으로 읽지 않는다. [P-018](PRINCIPLES.ko.md#p-018) [P-016](PRINCIPLES.ko.md#p-016)

<a id="c-090"></a>

### C-090 · 위쪽 폭포 세 단에는 왜 올라가는 길이 없나

**전언·기획**　[11월 10일](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/taste/TASTE_LEDGER.md?plain=1#L63)에 점프 횟수를 맞추려고 억지 장애물을 놓는 일을 거부했다. 필요한 차폐는 남겼다. [12월 WORLDCRAFT](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_WORLDCRAFT_PLAN.ko.md?plain=1#L9-L22)는 의외의 각도와 이동을 찾는 재미를 명시한다.

**추론**　점프할 곳을 미리 정하는 것과 점프해 닿을 곳에 의미를 주는 것은 다르다. 절벽이 어려워도 도달 뒤 서고 쏠 수 있다면 높이는 도전과 보상 양쪽이 된다. **경과**　[05장 제작 보고](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_WORLDCRAFT_P4A_REPORT.ko.md?plain=1#L51-L56)는 걸어서 오르는 길이 없는 윗단에 축지나 도약으로 닿으면 정상 지형으로 쓰게 했다. 채택 사례이며 실제 세 단 모두에 도달한 기록은 아니다. [P-005](PRINCIPLES.ko.md#p-005) [P-023](PRINCIPLES.ko.md#p-023)

<a id="c-091"></a>

### C-091 · 우두머리의 몸빛과 방금 맞은 몸빛

**기획·구현**　[12월 18일 결정](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_PLAY_FEEDBACK_20261218_PLAN.ko.md?plain=1#L12-L14)과 [이전 변종 착색 범위](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_PLAY_FEEDBACK_20261218_PLAN.ko.md?plain=1#L51-L57). 역할을 나타내던 전신 착색을 걷어 내면서 피격·예상·혼 시야·은폐는 남겼다. 불타는 현상과 모델 본래의 발광도 목적이 달랐다.

**추론**　어떤 짐승인지, 어떤 직책인지, 지금 무슨 일이 일어났는지가 같은 표면을 차지한다. 온몸이 늘 물들어 있으면 고유한 털빛을 잃고 피격이 풀려도 무엇이 남았는지 헷갈린다. **경과**　[사냥개에 임시 captain을 준 검사](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_PLAY_FEEDBACK_20261218_PLAN.ko.md?plain=1#L186)는 예상, 실제 피격을 거친 뒤 원래 재질로 복귀한 것을 보였다. 일반 전장에서 그 역할의 출현을 입증하지는 않는다. [P-010](PRINCIPLES.ko.md#p-010) [P-017](PRINCIPLES.ko.md#p-017)

<a id="c-092"></a>

### C-092 · 글자를 줄였는데 정비창의 휘겸은 여전히 컸다

**전언·기록**　[12월 3일 기본 Pages 재지적](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/taste/TASTE_LEDGER.md?plain=1#L77). 정비창의 동행 이름과 수련 수치가 맞서 강조되고 단련 효과 문장의 끝은 잘렸다. [역할별 조정과 후속 수정](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/BUG_LOG.md?plain=1#L192-L202) 사이에 기본 정비창이 파일럿의 작은 패널 기준을 쓰지 않는 차이가 있었다.

**추론**　누구를 단련하는지 확인한 뒤에는 무엇이 얼마나 달라지는지 읽어야 한다. 이름이 계속 제일 큰 소리로 말하고 문장 끝이 잘리면 선택의 근거를 잃는다. **경과**　두 경로의 패널 크기를 함께 바꾸고 수련·기예·장비·시연을 비교했다. 다른 크기의 화면이나 대사까지 매번 한 단계씩 줄이는 규칙으로 옮기지 않는다. [P-017](PRINCIPLES.ko.md#p-017) [P-008](PRINCIPLES.ko.md#p-008)

## 같은 대상을 다른 거리와 빛에서 볼 때

<a id="c-093"></a>

### C-093 · 처마를 고쳤더니 기와 단이 읽히지 않았다

**기록**　[11월 29일 환경 3D 실험](https://github.com/sys8994/honro/blob/fef53b917b5013376c0385c6dc9fde8c1bcb3ef7/experiments/environment-3d/REPORT.ko.md?plain=1#L17-L28)에서 사당 기와의 틈을 줄였다가 두 줌에서 초안의 기와 단과 처마가 더 잘 읽혀 되돌렸다. 박공 밑 돌출과 줄눈은 남았다. [시도 기록](https://github.com/sys8994/honro/blob/fef53b917b5013376c0385c6dc9fde8c1bcb3ef7/experiments/environment-3d/REPORT.ko.md?plain=1#L40-L47)도 사당만 초안 복귀로 적었다.

**추론**　멀리서 기와 한 장의 폭을 재기는 어렵다. 대신 기와 사이의 그늘이 지붕의 기울기와 끝을 알려 준다. 틈의 불규칙함을 제거하다 지붕을 알아보던 단서를 잃을 수 있다. **경과**　이것은 실험 검수진의 결정이다. 가까이서 뚫려 보이는 틈이나 다른 모든 자산의 초안까지 허용한 선례는 아니다. [P-024](PRINCIPLES.ko.md#p-024)

<a id="c-094"></a>

### C-094 · 설오가 낯선 까닭이 턱인가, 눈과 피부인가

**기록**　[H1의 대조군](https://github.com/sys8994/honro/blob/a1373a82ad6991743b8e3eca3e43012264b8616e/experiments/human-h1/README.ko.md?plain=1#L18-L28)은 [사용자 편집본의 기준 커밋](https://github.com/sys8994/honro/commit/0e284472f88d22daa7d7e35a588558867c6823aa)과 그 뒤 게임판을 구별했다. 편집본에 가까운 얼굴형을 두고 피부·눈·눈썹 등을 바꾼 H01N은 제작자 판단으로 인형 같은 느낌은 크게 줄었지만 좁은 턱과 뒤로 물러난 입술이 남았다. 눈꺼풀 등도 바뀌어서 재질만의 효과로 분리할 수는 없다.

**추론**　‘살아 보인다’와 ‘내가 알던 설오다’는 함께 좋아질 수도, 한쪽만 좋아질 수도 있다. 눈빛이 둔하다는 이유로 턱부터 고치면 어떤 불만을 해결한 것인지 잃는다. **경과**　[H1 자료의 오프라인 조건](https://github.com/sys8994/honro/blob/a1373a82ad6991743b8e3eca3e43012264b8616e/experiments/human-h1/README.ko.md?plain=1#L1-L11)과 [H2의 다른 조명·H04 비례 유지](https://github.com/sys8994/honro/blob/c680ebdc0ba6c2a6c10a2370f045944f571641d8/game/docs/topview/WORLD_3D_HUMAN_H2_REPORT.ko.md?plain=1#L5-L15)를 구분한다. G0-A에서 다시 남은 표정은 [C-032](#c-032)에 연결한다. H04를 정식판 승인으로 간주하지 않는다. [P-010](PRINCIPLES.ko.md#p-010)

<a id="c-095"></a>

### C-095 · 마당 건너 불빛과 불 바로 옆의 얼굴

**구현·주석**　[REBIRTH R1의 마지막 변경](https://github.com/sys8994/honro/commit/a3ea16e07b1a26832a19d71bf4d5c663d9b62828)은 숲 그늘에 들어갔다가 다시 트이는 구간에서 눈이 적응하는 효과와 불가 근접 안개를 나눴다. [불빛이 얼굴을 덮는다는 주석](https://github.com/sys8994/honro/blob/a3ea16e07b1a26832a19d71bf4d5c663d9b62828/topview/src/rebirth/index.mjs#L150-L157)이 남았다. 원거리에서 불 주위 공기가 밝아 보이는 효과는 유지했다.

**추론**　마당 건너서는 불빛으로 사람이 있는 곳을 찾는다. 그 옆에 앉으면 같은 빛으로 누구인지 표정을 읽고 싶다. 같은 안개가 두 번째 단서를 가릴 수 있다. **경과**　가까워질 때 빛 번짐만 덜어 낸 실험이다. [C-083](#c-083)에서 지킨 실제 주변광과 달리 관찰자와 광원 사이 공기층의 효과는 거리로 달라질 이유가 있다. 실기 미술 수락은 미확인이다. [P-016](PRINCIPLES.ko.md#p-016) [P-008](PRINCIPLES.ko.md#p-008)

<a id="c-096"></a>

### C-096 · 높은 폭포와 급류가 만난 자리의 흰 판

**기록**　[REBIRTH R3 05장](https://github.com/sys8994/honro/blob/1569b0d89ed69900a14c07dbbe3b6c091a49d549/game/docs/topview/WORLD_3D_REBIRTH_R3_REPORT.ko.md?plain=1#L89)에서 두 흐름의 포말이 붙어 하얀 판처럼 보였다. 기존 흐름·충돌·물결을 따라 거품을 갈라 청록 물빛이 보이게 했다. [당시 자료 설명](https://github.com/sys8994/honro/blob/1569b0d89ed69900a14c07dbbe3b6c091a49d549/game/docs/topview/WORLD_3D_REBIRTH_R3_REPORT.ko.md?plain=1#L105)은 근접 중간 컷이 분리 직전임을 명시한다.

**추론**　거센 물이 부딪히면 희게 부서지는 자리가 있고 그 사이로 쓸려 가는 물이 있다. 전부 흰색이면 가장 요란한 자리에서 오히려 어느 쪽으로 흘러가는지 읽을 수 없다. **경과**　변경 전후 사격창의 첫 접촉과 그 아래 지형은 같았다고 보고했다. 이 기록으로 임무 완주나 최종 근접 화면을 직접 확인했다고 할 수 없다. [P-024](PRINCIPLES.ko.md#p-024) [P-016](PRINCIPLES.ko.md#p-016)

## 잘 쏜 한 발과 잘 지나온 길을 알아주는가

<a id="c-097"></a>

### C-097 · 높은 곳에서 보낸 회귀망령이 돌아오지 않았다

**기록·구현**　[10월 22일 O05 보고와 당시 증거 링크](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/returning-wraith-fall-20261022/README.md?plain=1#L5-L11)에서 지형에 닿아야 모습을 드러내고 돌아오는 망령은 3.4초, 255점, 화면 위쪽 한계에 먼저 걸렸다. 예측에도 따로 제한이 있었다.

**추론**　높은 곳에서 쏘면 떨어지는 동안 기다릴 길도 길어진다. 바닥을 골라야 하는 기예가 화면 밖에서 사라지면 방금 성공시킨 관통과 귀환을 한 쌍으로 계획할 수 없다. **경과**　[시간을 늘리고 저장할 경로를 성기게 한 변경](https://github.com/sys8994/honro/commit/5d1c5866212517d1116dd4df622851fc3defa608) 뒤 [준비한 고저차의 80° 사례](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/returning-wraith-fall-20261022/README.md?plain=1#L19-L23)는 27.675초에 접촉하고 36.508초에 빈 귀환을 마쳤다. 화면을 벗어나는 것과 세계 밖으로 떠나는 것은 달랐다. 비정상 비행에는 상한이 남았다. [P-019](PRINCIPLES.ko.md#p-019) [P-011](PRINCIPLES.ko.md#p-011)

<a id="c-098"></a>

### C-098 · 검기가 꽂히는 각도와 멧돼지가 끌려가는 거리

**전언·구현**　[옛 견인참과 폐기된 동작](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/HONRO_SKILL_REDESIGN_HWIGYEOM_P5.md?plain=1#L209-L215)은 정해진 끌기와 뒤따르는 베기였다. [12월 17일 B안](https://github.com/sys8994/honro/commit/6017887b6a67962fadbe5be7b27fc126183810a8)은 검기가 맞을 때의 진행 방향을 거슬러 충격을 줬다. [2차 조정](https://github.com/sys8994/honro/commit/e500b0f4d3c04eae82a4ef590d763c6f22795369)에서 강도와 충전 연동을 다시 바꿨다.

**추론**　끌려가는 결과를 위치로 정하면 비스듬히 맞힌 솜씨가 보이지 않는다. 하강하는 검기를 맞히면 들어 당기고 상승하는 검기는 땅에 눌러 끈다. ‘보스라 안 된다’와 ‘이 무게를 이만큼밖에 못 당긴다’는 다음 수를 아주 다르게 만든다. **경과**　[결정과 실측](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_HPX_PLAN.ko.md?plain=1#L77), [멧돼지와 가벼운 산개 검사](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/topview/tests/hwigyeom-pull.test.mjs#L60-L85). 4~7m는 특정 조건의 멧돼지 기준이다. 가벼운 몸이 시전자를 지나치는 것을 제한하면서도 중간 낭떠러지는 남겼다. [P-007](PRINCIPLES.ko.md#p-007) [P-014](PRINCIPLES.ko.md#p-014) [P-019](PRINCIPLES.ko.md#p-019)

<a id="c-099"></a>

### C-099 · 몸통은 바위 뒤인데 다리가 드러난 적을 베었다

**기록·구현**　[12월 5일](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/BUG_LOG.md?plain=1#L89-L91), 검술이 한 높이에서만 차폐를 살펴 열린 하체를 놓쳤다. [HPX-M 적용](https://github.com/sys8994/honro/commit/591bfc4d4cd12fdee2c846577edb996b5aed6eb1)과 [반대 각도·전면 벽 대조](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_HPX_REPORT.ko.md?plain=1#L89-L90)에서 같은 공격 범위 안의 상하체 접촉을 구별했다.

**추론**　가리는 물건이 있는 쪽에서만 보호받아야 자리를 옮겨 틈을 찾는 보람이 있다. 내 검이 그 틈에 닿는데도 적의 중심이 안 보인다는 이유로 빗나가면 작은 엄폐 하나가 전신을 지운다. **경과**　보이는 신체 일부가 있으면 무조건 적중한다는 규칙도 성립하지 않는다. 칼이 실제 그 각과 범위로 지나야 한다. [P-013](PRINCIPLES.ko.md#p-013) [P-007](PRINCIPLES.ko.md#p-007)

<a id="c-100"></a>

### C-100 · 영체와 보통 적 사이에 화살 상성이 없었다

**기록**　[10월 1일 HBUG-058과 059](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/BUG_LOG.md?plain=1#L2774-L2784). 소단의 현형과 호혼령에 수치는 있었지만 공격과 존재의 관계가 피해까지 이어지기 전이었다. [형·기·혼 상성 도입](https://github.com/sys8994/honro/commit/cdbe82fe0c14e57ce9a90e554cdac2d84c92835d) 당시 기록에는 영체에 화살 23·기파 98·혼령탄 128의 비교가 남았다. 현형 전후 자체를 같은 입력으로 비교한 값은 아니다.

**추론**　대상이 어떤 존재인지 알아본 뒤 누구를 부르고 어떤 기예를 쓸지 바뀌어야 그 지식이 전술이 된다. 피해 문자만 달라지고 몸은 언제나 같은 세기로 날아가도 둘 사이의 관계를 오해할 수 있다. **경과**　[기예별 구성과 파생 공격](https://github.com/sys8994/honro/commit/292aecd0fcc33c983011977de3ce726a43099dc7) 뒤 [12월의 피해·물리 전달](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_HPX_REPORT.ko.md?plain=1#L92-L93)에서는 반응이 0인 시험에 최소 피해가 남고 충격량은 0이었다. 두 결과가 수치까지 같을 필요는 없다. [P-007](PRINCIPLES.ko.md#p-007) [P-025](PRINCIPLES.ko.md#p-025)

<a id="c-101"></a>

### C-101 · 쇠망부를 쏠 때 무엇이 강해져야 하나

**구현**　[12월 17일 CHARM-BAL](https://github.com/sys8994/honro/commit/83f79e695e0fce5fcb934752d99b85ea34d2038f)은 쇠망부 등의 명중 피해를 보너스 수준으로 낮추고 쇠망부의 기세·방어 약화를 키웠다. 일부 기예에 종전 정규화가 3.09배까지 걸렸다. 몬스터 패턴의 기본 공격에도 쇠약을 반영했다. 모든 상황에서 직접 피해가 후속 효과보다 컸다고 비교한 기록은 없다.

**추론**　약화를 고른 사람에게 중요한 순간은 표적이 다음 공격을 하거나 동료가 후속타를 넣을 때다. 그때 그대로 행동하면서 맞자마자 큰 숫자만 뜨면 다음에는 다른 한 발과 피해량만 비교한다. **경과**　피해를 완전히 지우지는 않았다. [부착 위치가 재개 뒤에도 남은 기록](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_HPX_REPORT.ko.md?plain=1#L93)은 종이가 보인다는 사실, 약화의 실효, 발동 가능한 잔부가 각각 다름을 보여 준다. [P-025](PRINCIPLES.ko.md#p-025) [P-007](PRINCIPLES.ko.md#p-007)

<a id="c-102"></a>

### C-102 · 적을 하나도 죽이지 않고 갯길을 빠져나왔다

**기록·화면**　옛 33·34·37·38장 정상 출구가 도착 기여로 이어지지 않았다. [별도 작업의 33장 보고](https://github.com/sys8994/honro/blob/c7e3d063ab08e2a5cdeea886013abfcc45e0f666/game/reports/act4-exit-reward/README.md?plain=1#L3-L9)와 [결과 화면](https://github.com/sys8994/honro/blob/c7e3d063ab08e2a5cdeea886013abfcc45e0f666/game/reports/act4-exit-reward/stage33-result.png)의 위쪽에는 8턴·적 처치 0·아군 전투 불능 0, 아래에는 네 명에게 각각 +1,205·+1,205·+1,205·+1,204가 보인다. 수정을 적용해 직전 저장에서 이어 간 장면이다. 표시된 시간에는 조사 대기가 섞였다.

**추론**　돌아가더라도 모두를 살려 출구까지 데려갔는데 처치할 때만 성장한다면 다음번에는 일부러 싸움을 건다. 승리 조건으로 열어 둔 길을 보상이 다시 닫는다. **경과**　[통합 코드](https://github.com/sys8994/honro/commit/830239784d5c82ee4543c73e5accef8ede91c654)와 [시험용 상태에서의 성공·미완·실패 구분](https://github.com/sys8994/honro/blob/830239784d5c82ee4543c73e5accef8ede91c654/tests/act4-exit-reward-contract.mjs#L12-L18)은 실제 출구 상호작용에 한 번만 도착 기여를 남겼다. 남은 보상 예산까지 모두 주지는 않았다. 이 제도는 G0-A의 0처치 통과 [C-008](#c-008)과 별도다. [P-005](PRINCIPLES.ko.md#p-005) [P-025](PRINCIPLES.ko.md#p-025)

<a id="c-103"></a>

### C-103 · 승리와 경험치가 보였는데 다시 열자 8턴이었다

**기록**　같은 [33장 저장 실패 조사](https://github.com/sys8994/honro/blob/c7e3d063ab08e2a5cdeea886013abfcc45e0f666/game/reports/act4-exit-reward/README.md?plain=1#L11)에서 쓰기만 실패시키니 결과에는 승리와 경험치가 보이고 실패 안내는 보이지 않았다. 다시 읽으면 출구 직전의 원래 상태로 돌아왔다.

**추론**　결과를 확인한 사람에게 닫기 버튼은 이제 떠나도 된다는 허가다. 화면을 떠나기 전에 실패를 알 수 없다면 이전 파일이 멀쩡해도 방금 얻은 것을 잃는다. **경과**　[성공할 때까지 안내 유지·재시도](https://github.com/sys8994/honro/commit/bb968b4ed2eeee1bb70c19bd70b18edf3605b279) 후 [통합판은 가상 13장 승리와 실제 용량 소진을 조합](https://github.com/sys8994/honro/blob/a29d0e5c2f24fc7bf66b61774bc3bce2c040306a/tools/act4-rc/EXIT-REWARD-AND-SAVE-FAILURE.md?plain=1#L7-L9)했다. 다시 저장한 것은 현재 진행이며 이미 받은 보상을 재지급하지 않았다. 현재 슬롯 정책과는 [C-072](#c-072)에서 구분한다. [P-006](PRINCIPLES.ko.md#p-006) [P-017](PRINCIPLES.ko.md#p-017)

<a id="c-104"></a>

### C-104 · 마지막 한 대를 친 사람과 내내 진을 붙든 사람

**구현·규칙**　[옛 목표 기여의 도입](https://github.com/sys8994/honro/commit/e9ad4c5dfa145c7422d7718a8127242df3003208)과 [당시 정산 방식](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/OBJECTIVE_CONTRIBUTION_XP.md?plain=1#L10-L25)은 NPC가 99를 깎고 동료가 1만 깎은 경우, 담허가 진을 유지해야만 고리쇠에 피해를 줄 수 있는 경우를 나눈다. 전자는 방지한 극단 예시다. 실제 사용자가 보상을 독식한 기록으로 세지 않는다.

**추론**　마지막 순간 보인 사람이 일을 다 한 것처럼 보상하면 서로 돕기보다 마지막 타격을 기다릴 유인이 생긴다. 반대로 시작만 반복해도 같은 몫이 생기면 진을 지킬 이유가 사라진다. **경과**　유효하게 깎인 양을 나누거나 실제 유지한 구간을 셌다. [회복·방어의 중복 제한](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/CONTRIBUTION_XP.md?plain=1#L13-L23)도 같은 방향이다. 당시의 분배 비율과 장의 성장 방식을 계승하자는 제안은 아니다. [P-025](PRINCIPLES.ko.md#p-025) [P-007](PRINCIPLES.ko.md#p-007)

## 작은 화면 속 원근과 조작

<a id="c-105"></a>

### C-105 · 조준선은 남았는데 바람과 네 번째 동료가 사라졌다

**기록·구현**　[C-017](#c-017)과 같은 [10월 4일 기록](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/BUG_LOG.md?plain=1#L2581-L2586)에 320×740에서 네 번째 동료 버튼과 바람이 잘리고, 짧은 가로에서 상태 버튼이 조이스틱을 덮었다고 적혀 있다. [좁은 화면 배치 변경](https://github.com/sys8994/honro/commit/52f238c30c6c4bbae2996aebb5ec52a70ab9c8d8) 뒤 [13일 세로 조정](https://github.com/sys8994/honro/commit/17bbf8758a3466254cfdbef56c16b1d1c14a8b2d)은 바람계 위치를 지키고 조이스틱 그림과 실제 터치 영역을 함께 옮겼다.

**추론**　방향을 정할 때마다 확인할 바람과 연속해서 힘을 주는 손이 맞닿으면 한쪽을 쓰는 순간 다른 한쪽을 읽을 수 없다. 동료 한 명이 화면 끝으로 밀리는 일은 그 차례에 떠올릴 해법 하나가 함께 사라지는 일이다. **경과**　4px는 당시의 이동량이다. 가로판과 세로판이 꼭 같은 자리를 써야 한다는 결론도 남지 않았다. [P-008](PRINCIPLES.ko.md#p-008) [P-021](PRINCIPLES.ko.md#p-021)

<a id="c-106"></a>

### C-106 · 멀리 있는 나무가 커지고 가까운 화강암이 흐려졌다

**기록·구현**　[10월 1일 3·4장 밤숲](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/BUG_LOG.md?plain=1#L2786-L2790). 줌을 빼도 원경은 화면에 고정돼 인물보다 나무가 과하게 커졌다. 가까운 바위는 장식이라는 분류 때문에 한꺼번에 흐려졌다. [달·구름·숲과 전장 분리](https://github.com/sys8994/honro/commit/6048b61dbd3322d01b6658fc7e2b9e404530cce6)에서 거리별 시차와 근경의 불투명도를 달리했다.

**추론**　가까운 장애물은 손이 닿을 만큼 선명하고 먼 숲은 움직임이 더디다는 경험으로 어디까지 갈 수 있는지 가늠한다. 깊이 단서가 서로 뒤집히면 원경의 큰 나무 뒤를 엄폐로 잘못 읽을 수 있다. **경과**　당시 화면의 합성만 바꾸고 물리와 저장은 유지했다. 후대의 실제 입체 지형에 그대로 적용할 불투명도 수치나 고정된 층 수는 없다. [P-024](PRINCIPLES.ko.md#p-024) [P-020](PRINCIPLES.ko.md#p-020)

## 손대지 말아야 했던 부분

<a id="c-107"></a>

### C-107 · 하나씩 밟고 올라갈 수 있는데 계단이 떠 있었다

**기록**　[10월 16일 옛 23장 검토 후보](https://github.com/sys8994/honro/blob/d292248e15b44b9f0cf467da7993bb0cfad39003/review/stage23/README.md?plain=1#L28-L35). 창고 지붕을 열어 동료가 밟고 내려올 수 있었다. 확대하자 동쪽의 접근 발판 셋이 떠 보였다. [이동 가능하게 한 변경](https://github.com/sys8994/honro/commit/18635e487e5e3e57807ccd93ac32f8d371f38cce) 뒤 [목재틀과 대각 받침](https://github.com/sys8994/honro/commit/d292248e15b44b9f0cf467da7993bb0cfad39003)을 원래 상부 길에 닿게 보탰다.

**추론**　사람이 발판을 믿으려면 발판 자체도 어디에 기대는지 보여야 한다. 빈틈을 다 막으면 창고의 열려 있던 아래 공간까지 벽으로 오해할 수 있다. **경과**　[검토 전용이라는 명시](https://github.com/sys8994/honro/blob/d292248e15b44b9f0cf467da7993bb0cfad39003/review/stage23/README.md?plain=1#L1-L3)와 지붕 도입 전의 미완주 기록을 남긴다. 11월 [C-079](#c-079)의 전장과 같은 배치로 계산하지 않는다. [P-013](PRINCIPLES.ko.md#p-013) [P-024](PRINCIPLES.ko.md#p-024)

<a id="c-108"></a>

### C-108 · 나무의 키를 키웠더니 몸통까지 굵어졌다

**전언·기록**　[12월 5일 출정로 수정 요청](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/taste/TASTE_LEDGER.md?plain=1#L51)은 소나무의 키를 올리고 줄기 굵기를 유지하라는 내용이었다. [당시 기록](https://github.com/sys8994/honro/blob/3c46d8f8431dda5519278c41c33e7af5fea6bae8/BUG_LOG.md?plain=1#L1-L3)은 전체 배율을 쓰던 곳에 줄기 연장을 따로 두고 그 길 평균 4.99m를 남겼다.

**추론**　같은 사이로 길이 지나는데 높이만 늘면 나무 아래로 깊이 들어가는 느낌이 든다. 몸통까지 굵어지면 길이 좁아 보이고 활을 쏠 틈도 달라 보인다. **경과**　후속 [주막 V4 기획](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_ACT1_TAVERN_DEPARTURE_V4_PLAN.ko.md?plain=1#L29)은 반대로 줄기만 과도하게 늘여 수관이 왜소해지는 것도 피했다. [성목 평균 7.50m](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_ACT1_TAVERN_DEPARTURE_V4_REPORT.ko.md?plain=1#L35-L37)는 1막 전체 집계다. 같은 자리에서 매번 더 키워 달라는 기록이 아니다. [P-024](PRINCIPLES.ko.md#p-024) [P-013](PRINCIPLES.ko.md#p-013)

<a id="c-109"></a>

### C-109 · 너무 젊은 담허와 기운이 다한 담허

**전언**　[9월 14일과 29일의 반려](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/taste/TASTE_LEDGER.md?plain=1#L11-L16)가 서로 다른 끝을 가리킨다. 첫 대상은 거의 아홉 등신에 젊어 보인 캐릭터였다. 다음은 눈빛이 피곤하고 흐린 초상화였다. 같은 파일을 연달아 수정한 것인지는 미확인이다.

**추론**　연륜을 이야기한 사람이 눈빛의 활기까지 지워 달라고 한 셈은 아니다. 사람을 오래 지켜본 눈과 지금 당장 남을 지킬 기력이 함께 있어야 진중한 동료로 읽힐 수 있다. **경과**　[취향서의 당대 정리](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/taste/HONRO_TASTE_BIBLE.md?plain=1#L42)는 두 판단을 함께 남겼다. 당시 등신·각도는 미술 선택이다. [C-088](#c-088)의 3D 승인본도 이 두 평을 직접 받은 것처럼 소급하지 않는다. [P-010](PRINCIPLES.ko.md#p-010)

<a id="c-110"></a>

### C-110 · 허공터 서쪽 계단 양옆으로 배경이 샜다

**기록**　[사용자 화면 좌우와 현장 대조](https://github.com/sys8994/honro/blob/ba590f8626c86e3dc364c49f032030e3fd0cb4fa/game/docs/topview/WORLD_3D_ACT1_TAVERN_DEPARTURE_V2_REPORT.ko.md?plain=1#L122-L126)에서 지형을 연 폭은 4.8m, 디딤판은 2.6m였다. [가운데 구멍을 디딤판 아래로 좁히는 변경](https://github.com/sys8994/honro/commit/008487177a96d49c3cba5f65818c57941d11a47f)은 옆 지면을 잇고 돌 옆면을 지면 아래로 내렸다.

**추론**　정면 계단만 보면 오를 수 있어도 거꾸로 내려오며 본 옆 틈은 아래에 다른 층이 있거나 빠질 구멍이 있다는 예고다. 돌 한 장을 덧그려 가리기만 하면 ‘옆으로 한 발 디뎌도 될까’에는 답하지 못한다. **경과**　양쪽 시점에서의 가림과 양방향 지지를 함께 살폈다. [C-107](#c-107)에서 필요한 빈 공간과 달리 주변 땅이 이어져야 하는 자리였다. [P-013](PRINCIPLES.ko.md#p-013) [P-024](PRINCIPLES.ko.md#p-024)

## 바닷가와 큰 탑

2026-12-27, 4막을 만들며 겪은 일이다. ‘전언’은 디렉터가 제작 중에 보낸 말이고 ‘화면’은 그때의 렌더다.

<a id="c-111"></a>

### C-111 · 깎아지른 바닷가가 옹벽처럼 보였다

**전언·화면**　높이만 다른 두 평면 사이를 곧은 벽으로 이었더니 절벽이 토목 공사의 옹벽으로 읽혔다. 디렉터는 표면 무늬 말고 실제로 튀어나오고 들어간 중간 크기의 형태를 요구했다.

**추론**　사람은 절벽을 볼 때 결보다 먼저 무너진 자리와 버틴 자리를 본다. 바위 기둥이 앞으로 서고, 그 사이가 깊이 파이고, 밑에 떨어진 덩어리가 쌓여 있으면 높이가 시간으로 느껴진다. **경과**　같은 절벽선에 앞뒤로 어긋난 바위 몸, 벌어진 틈, 발치의 너덜과 암초를 함께 세웠다. 모두 부딪히고 올라설 수 있는 실제 형태다. [P-013](PRINCIPLES.ko.md#p-013) [P-024](PRINCIPLES.ko.md#p-024)

<a id="c-112"></a>

### C-112 · 웅장한 목탑 둘레가 현대 공사장 같았다

**전언**　“여전히 너무 주위가 헐빈한데. 목탑 근처가 무슨 현대 공사장 같아. 너무 다듬어진 평평한 지형이고 콘텐츠 밀도도 낮아.”

**추론**　큰 건물을 돋보이게 하려고 마당을 비우고 평평하게 골랐다. 그런데 오래 사람이 드나든 곳은 발길이 난 데만 닳고 나머지는 울퉁불퉁하다. 비운 땅은 위엄보다 ‘아직 아무도 오지 않은 곳’을 말했다. **경과**　탑을 물에서 44m 솟은 바위 위로 옮기고, 길마다 다른 까닭을 두었다. 등지기가 묵던 탄 집터, 돌아오지 못한 이들의 부도, 배에서 물건을 끌어 올리던 길, 돌탑이 선 끝자리다. 탑의 크기는 넓은 마당이 아니라 좁은 벼랑길에서 갑자기 올려다볼 때 드러났다. [P-026](PRINCIPLES.ko.md#p-026)

<a id="c-113"></a>

### C-113 · 들어갈 수 있는 탑인데 계단 끝이 벽 뒤에 숨었다

**화면**　전술 카메라는 남쪽 위에서 내려다본다. 층마다 남쪽으로 돌아 오르게 했더니 계단 끝에 선 사람이 바로 앞벽에 가렸다. 카메라를 자르거나 벽을 지우지 않고 풀어야 했다.

**추론**　들어갈 수 있는 건물은 밖에서 본 모양을 비운 것이 아니다. 안에서 보는 자리부터 정하고 껍데기를 입힌다. **경과**　속을 비우고 남쪽 면의 회랑을 없앴다. 계단은 북쪽에서 떠나 허공을 돌아 북쪽으로 닿는다. 층고는 12m를 넘긴다. 그러자 어느 층에서도 아래층에서 지나온 곳과 위층의 다음 계단이 한 화면에 들어왔고, 그 빈 허공이 이 탑에서 가장 기억에 남는 공간이 됐다. [P-020](PRINCIPLES.ko.md#p-020) [P-008](PRINCIPLES.ko.md#p-008)

<a id="c-114"></a>

### C-114 · 층은 여럿인데 어느 방이나 같은 방이었다

**화면**　첫 실내는 탁자와 항아리를 고르게 흩어 놓았다. 층을 옮겨도 달라진 것은 높이뿐이었다.

**추론**　방을 채우는 것은 물건 수가 아니라 거기 있던 사람이다. **경과**　층마다 누가 무엇을 하며 머물렀는지부터 정했다. 이름을 받아 적던 바닥, 배를 기다리는 식구들이 칸막이를 치고 묵은 둘째 층, 바다가 데려간 이름의 벽, 걸지 못한 마을의 자리, 불을 끊긴 뒤에도 심지를 꼬아 둔 등지기의 방. 물건은 그 답에서 따라 나왔고 싸우지 않는 층도 생겼다. [P-026](PRINCIPLES.ko.md#p-026)

<a id="c-115"></a>

### C-115 · 대사가 보인다고 한 탑이 화면에는 없었다

**기록**　‘저기 탑이 보인다’는 줄이 여러 장에 있었는데 전술 카메라는 대부분 땅을 본다. 어떤 장은 탑이 남쪽에 있어 뒤돌아야 했고, 어떤 장은 앞산에 가렸다.

**경과**　탑의 자리를 막 전체에서 하나로 정하고, 장마다 그 방향과 거리에서 보이는 만큼만 세웠다. 말이 나오는 순간에는 화면도 그쪽을 본다. 걷다가 스스로 고개를 들면 보이는 자리도 장마다 하나 이상 두었다. 산에 가린 장에서는 가렸다고 말한다. [P-002](PRINCIPLES.ko.md#p-002) [P-027](PRINCIPLES.ko.md#p-027)

<a id="c-116"></a>

### C-116 · ‘살펴보기’를 눌렀는데 아무 말이 없었다

**기록**　흔적의 글은 가까이 가면 저절로 나오게 따로 써 두었고, 지도는 같은 자리에 살펴보기 표식을 세웠다. 글은 이미 지나갔고 표식에는 빈 줄만 남았다. 실제 엔진에서 그 자리에 서 보기 전까지는 드러나지 않았다.

**경과**　흔적은 모두 플레이어가 스스로 살피는 쪽으로 옮겼다. 큰길 밖으로 나온 사람에게는 우연히 터지는 대사보다 자기가 고른 한 번의 멈춤이 더 오래 남는다. [P-005](PRINCIPLES.ko.md#p-005)

<a id="c-117"></a>

### C-117 · 들개는 상여 곁에 있었고, 화면에서만 사라졌다

**기록**　상여가 나루에 닿자 승리했다. 몇 걸음 옆의 들개는 대화가 시작되면 그려지지 않았다. 서쪽 벼랑에 있던 설오는 첫 컷에 상여 앞에 서 있었다. 표시 규칙을 지우자 완료 조건이 틀렸다는 것이 드러났다.

**경과**　반경을 정하는 대신 ‘이 적이 자기 차례 안에 이 사람을 칠 수 있는가’를 물었다. 벼랑 위의 들개와 먼 무리는 저절로 빠졌고, 처치 말고도 밀어내기와 포획이 답이 되었다. 한 차례 기절은 동행이 떠날 틈은 되어도 상여를 내려놓을 평화는 아니다. 멀리 있던 사람은 마지막 몇 걸음만 보여 주면 된다. 셋 이상을 부를 때는 저마다 설 자리를 준다. 한 점으로 부른 네 사람은 한 몸처럼 겹쳐 섰다. 숨김 규칙은 선 채로 굳은 시체까지 가리고 있었다. 가림을 걷은 뒤에는 그 밑을 화면으로 다시 본다. [P-035](PRINCIPLES.ko.md#p-035) [DIR-1](../DIRECTION_1_REPORT.ko.md)

<a id="c-118"></a>

### C-118 · 작별은 그 사람이 있는 데서 한다

**기록**　외문 아래에서 구한 주민이 60 m 떨어진 산길에서 작별했다. 신발을 찾은 달이도 등잔집에서 40 m 넘게 떨어진 출구에서 인사했다. 대사를 장의 끝에 모아 둔 탓이다.

**경과**　합류시키지 않았다. 구한 자리에서 헤어지는 대화를 마치고 길을 나서게 했다. 장의 끝은 말없이 걷는다. 누구를 데려올지 정하기 전에 그 말이 어디서 나와야 하는지 먼저 본다. [P-035](PRINCIPLES.ko.md#p-035)

<a id="c-119"></a>

### C-119 · 먼저 간 사람의 눈앞

**기록**　23장의 네 사람은 30 m 밖에서 함께 출발했다. 첫 차례에 할 수 있는 일은 같은 방향으로 걷는 것뿐이었다. 땅을 비우거나 적을 끌어와 앞에 세우면 쉽게 채워진다.

**경과**　비명을 먼저 들은 휘겸이 윗골목으로 뛰었고, 거중기를 살피던 설오는 지붕에 있다. 출발 자리는 직전 대사와 그 사람이 마음 쓰는 일에서 나왔다. 담장도 나무도 그대로라 설오의 화살이 막히는 차례가 있다. 그건 플레이어의 일이다. 한 사람이 무엇을 보려고 먼저 갔는지 말할 수 없으면 나누지 않는다. [P-034](PRINCIPLES.ko.md#p-034) [DIR-2](../DIRECTION_2_REPORT.ko.md)

<a id="c-120"></a>

### C-120 · 몸이 들어갈 자리는 엔진에 묻는다

**기록**　완성된 땅 위에 무리를 얹는 도구가 자리마다 여유를 쟀다. 그런데 23장이 열리지 않았다. 엔진은 몸의 반경과 이웃까지 보고 골목의 혼 하나를 거절했다.

**경과**　같은 규칙을 도구에 베끼지 않고 엔진의 자리 검사를 그대로 불렀다. 편성은 지형과 따로 둔다. `encounter.json`을 고쳐 얹으면 땅은 다시 기르지 않아도 되고, 땅이 바뀌면 높이만 다시 맞춘다. 길이 닿지 않는 자리는 실제 걷는 길로 찾아 옮긴다. [DIR-2](../DIRECTION_2_REPORT.ko.md)

<a id="c-121"></a>

### C-121 · 깨어 있다고 모두 칼을 든 것은 아니다

**기록**　결말을 막는 위협을 ‘칠 수 있는가’로 물었더니, 제 깃발만 지키는 적과 다른 사람을 쫓는 적까지 사람을 붙들었다. 칠 수는 있어도 칠 생각이 없었다.

**경과**　이미 있는 임무를 읽었다. 지키는 적은 지키는 둘레 안에서만, 목표를 노리는 적은 그 목표 곁에서만 센다. 예고한 공격은 누구의 것이든 센다. 새 점수나 거리표를 만들지 않고 적이 스스로 가진 뜻을 묻는 것으로 끝났다. [C-117](#c-117) [DIR-2](../DIRECTION_2_REPORT.ko.md)

<a id="c-122"></a>

### C-122 · 닿지 못하는 사람만 바라보는 적

**기록**　설오가 지붕에 서자 마당의 봉문군 둘이 두 차례 내내 제자리에 섰다. 걸어서 닿을 수 없는 설오만 쫓고 있었다. 바로 옆 담허와 소단은 남의 일이었다.

**경과**　활을 든 적은 사선이 막히면 다른 사람을 찾는데, 칼을 든 적에게는 그 걸음이 없었다. 같은 대안을 쓰게 하자 골목으로 내려왔다. 출발 자리를 바꾸면 전에 드러나지 않던 행동의 빈틈이 나온다. 높은 자리를 금하기 전에 그 빈틈을 본다. [DIR-2](../DIRECTION_2_REPORT.ko.md)

<a id="c-123"></a>

### C-123 · 문을 여는 것과 문이 열리는 것을 한눈에

**기록**　장승들이 뒷걸음질하는 그림은 좋았는데 정작 돌문이 얼마나 벌어졌는지는 점처럼 보였다. 가까이 찍으면 끄는 장승이 화면 밖으로 나갔다.

**경과**　둘을 나누었다. 먼저 줄 끝의 장승과 문을 한 화면에 넣어 누가 여는지 보여 준다. 휘겸이 외치는 순간에는 얼굴을 비추지 않고, 들린 문 밑의 검은 틈과 끊어져 흔들리는 금줄, 아직 떨어지는 부적을 비춘다. 대화창에 이미 그의 얼굴이 있다. 말하는 사람을 한 번 더 찍느라 말의 대상을 놓치지 않는다. [P-036](PRINCIPLES.ko.md#p-036) [REVISIT-1](../REVISIT_1_REPORT.ko.md)

<a id="c-124"></a>

### C-124 · 가장 쉬운 답이 나머지 답을 지운다

**기록**　줄을 끊거나, 물레를 부수거나, 끄는 장승을 떼어 놓을 수 있게 만들었다. 실제로 싸워 보니 설오가 출발한 자리에서 평사 두 번을 쏘면 끝났다. 장승을 하나씩 쓰러뜨리는 쪽은 열세 차례를 싸워도 문이 더 높이 올라갔다. 답은 셋이었지만 고를 이유는 하나뿐이었다.

**경과**　먼 거리의 답을 막지 않고 줄을 더 질기게 했다. 한 사람이면 세 발, 셋이 나서면 더 빠르다. 그사이 문은 오르고 바깥의 들린 것들이 움직인다. 장승은 절반이 줄을 놓치면 문을 붙들지 못하고, 하나가 떨어질 때마다 문이 눈에 띄게 내려온다. 해법의 수를 세는 것으로는 모른다. 해법마다 끝까지 싸워 차례를 견준다. [REVISIT-1](../REVISIT_1_REPORT.ko.md)

<a id="c-125"></a>

### C-125 · 떨어진 부적이 공중에 누웠다

**기록**　문이 열리면 부적 수백 장이 뜯겨 날린다. 떨어지는 바닥을 굴 문턱 높이로 잡았더니, 앞마당이 문턱보다 낮은 곳에서는 종이가 사람 머리 높이에 누워 있었다. 문 가까이에서 찍은 그림에는 나오지 않았고 결말에서 드러났다.

**경과**　종이마다 내려앉을 자리의 땅을 미리 묻는다. 한 장면을 위해 만든 것도 다음 장면에 남는다. 요란한 순간이 지난 뒤의 마당까지 걸어가 본다. [REVISIT-1](../REVISIT_1_REPORT.ko.md)
