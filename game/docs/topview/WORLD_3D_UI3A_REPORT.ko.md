# 혼로 UI-3A 정비와 여정첩

기준은 작업 시작 시 원격 `master`의 `4d670e95a659c1744a8d9f91f89c3579131d8f91`이다. 작업 브랜치는 `codex/world-3d-ui3a`다. CTE1.7, MAP-CS, SKILL-Q2, Act I P0 원격 참조를 확인하고 UI 소스와 실행 그래프 범위에서 작업했다. [총괄](WORLD_3D_UI3_PLAN.ko.md) · [상세 명세](WORLD_3D_UI3A_INTERFACE_PLAN.ko.md)

## 기준판 확인

격리한 브라우저에서 실제 타이틀, 오프닝, 휴식터, 모닥불을 열었다. 네 동행과 장착 슬롯을 함께 보는 비교에는 경지 12 설오와 4슬롯을 구성한 별도 디버그 프로필을 사용했다.

- 1140×720에서는 58% 규칙으로 정비 패널이 661px, 내부 내용은 617px였다. 브라우저 너비 기준으로 동행 능력치가 6열을 택해 `치명 확률`·`치명 배율`·`기력 회복`의 끝 한 글자가 다음 줄로 밀렸다. 1040×720에서는 패널이 603px로 줄었지만 브라우저가 1100px 아래로 내려가면서 같은 능력치가 3열로 바뀌었다. 모닥불 안 실제 너비와 CSS 전환 조건이 일치하지 않았다. [1140px 요약](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3a-evidence/1140-summary-before.jpg) · [1040px 요약](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3a-evidence/1040-summary-before.jpg)
- 기예를 고르려면 요약, 기초 단련, 장착 카드, 상시 기예를 지나 세로 목록으로 내려가야 했다. 상세를 열면 3D 쉼터를 벗어나 별도 모달에서 작업했다. [기예 목록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3a-evidence/1140-before.jpg) · [기예 모달](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3a-evidence/1140-modal-before.jpg)
- 390×844의 쉼터 캔버스 높이는 244px였다. 667×333에서는 캔버스 112px, 정비 스크롤 창 171px로 한 번에 볼 수 있는 작업이 줄었다. [세로](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3a-evidence/390-before.jpg) · [짧은 가로](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3a-evidence/667-before.jpg) · [실측](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3a-evidence/baseline.json)

## 구현

`HONRO.html`과 `topview/index.html`은 같은 부트 모듈과 빌드 매니페스트를 읽는다. Full 3D 모닥불에 동행과 수련점을 보여 주는 헤더, 세 탭, 한 본문 스크롤 영역, 기예 장착부를 연결했다. PC에서는 기존 3D 쉼터 캔버스가 왼쪽에 남고 우측에 실제 너비 650px 이상의 작업 화면이 열린다. 좁거나 낮으면 전면으로 전환한다. 숨은 쉼터는 유효한 크기가 없을 때 그리기를 건너뛴다. 상세와 미리보기 배치는 정비 컨테이너 너비로 결정한다.

- **기예** · 기존 계열과 랭크 데이터에서 한 줄에 다섯 기예를 만든다. 계열마다 선택을 기억한다. 선택한 기예만 설명, 수치, 투자와 회수, 3D 시연을 표시한다. 슬롯을 고르거나 장착 후보를 고르는 작업을 같은 화면에서 끝낸다. 기본기는 고정이며 상시 기예는 습득으로 적용된다.
- **장비** · 전용·공용 두 슬롯과 보유 물건 아이콘, 단일 상세를 둔다. 장착자·대체 장비·능력 차이는 기존 장비 계산과 처리 경로를 쓴다. 공용 장비는 이동 동의를 받은 뒤 착용자를 바꾼다.
- **수련** · 경험치, 전체 능력치와 형·기·혼 피해 반응, 기초 단련, 일괄 수련과 행동 순서를 둔다. 기예와 기초 단련이 같은 수련점 예산을 쓴다. 초기화 확인에 기초 단련도 함께 회수된다고 표시한다.
- **허공터** · 동일한 아이콘 선택과 한 상세를 사용한다. 동행·사용 기예·랭크·상시 기예를 임시 구성으로 적용한다. 전투와 허공터에서 펼치는 독립 상세는 읽기 전용이다.
- **시연과 기록** · XYZ 시연과 상시 기예 비교 경로를 연결했다. 같은 기예의 랭크를 바꾸면 캔버스를 유지하고 필요한 경우 시연을 다시 시작한다. 다른 기예나 탭으로 이동하면 이전 시연을 정리한다. 장착과 수련은 기존 엔진 함수, `sanitizeLoadout`, 정비 변경 원장과 프로필 저장 경로를 사용한다. 정비에서 휴식터로 돌아가는 동작은 휴식터 복귀에 쓰는 기존 화면 함수를 호출한다.

## 전후 화면과 실측

기준판과 변경판의 네 동행 화면은 경지 12 설오, 기본기와 선택 기예 세 개를 넣은 디버그 프로필로 맞췄다. 일반 경로의 조작 연속 캡처는 신규 1인 프로필에서 찍었다. 신규 프로필의 터치 조작은 390×844와 667×333에서 각각 수행했다. [짧은 가로 장착](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3a-evidence/short-touch-equipment.jpg) · [입력 결과](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3a-evidence/short-touch.json)

| 화면 | 변경 전 | 변경 후 |
| --- | --- | --- |
| 1440×900 PC | [기예 목록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3a-evidence/1440-before.jpg) | [기예 작업](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3a-evidence/1440-after.jpg) |
| 1140×720 PC | [장비·기예 앞의 요약](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3a-evidence/1140-summary-before.jpg) · [기예 상세](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3a-evidence/1140-modal-before.jpg) | [기예와 슬롯](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3a-evidence/1140-after.jpg) |
| 1040×720 PC | [기예 목록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3a-evidence/1040-before.jpg) | [정비 너비 650px 실측](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3a-evidence/fixture.json) |
| 390×844 세로 | [기예 목록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3a-evidence/390-before.jpg) | [기예 작업](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3a-evidence/390-after.jpg) |
| 333×592 세로 | [기예 목록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3a-evidence/333-before.jpg) | [수련·장착](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3a-evidence/333-after.jpg) · [스크롤 후 시연](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3a-evidence/333-preview-after.jpg) |
| 667×333 짧은 가로 | [기예 목록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3a-evidence/667-before.jpg) | [수련·장착](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3a-evidence/667-after.jpg) · [스크롤 후 시연](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3a-evidence/667-preview-after.jpg) |

1440·1140·1040px PC의 정비 폭은 각각 780·707·650px였다. 500·400·390·333px 세로와 844×390·667×333에서는 전면 정비로 전환됐다. 같은 기예를 선택한 채 크기를 바꾸면서 기예 5개, 탭 3개, 슬롯 4개의 중심 좌표를 점검했다. 아홉 화면에서 최소 터치 면은 44 CSS px였고, 본문의 내용 폭과 스크롤 폭이 일치했다. 짧은 가로에서는 헤더와 슬롯이 유지되며 시연과 추가 효과는 본문 스크롤로 볼 수 있다. [실측 및 4인 검수](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3a-evidence/fixture.json)

## 실제 조작

- **기예 수련과 장착** · 모바일 터치로 경지 제한과 고정 기본기를 확인했다. 급소시를 습득하자 수련점이 3에서 2로 줄었고 엔진이 미기록 슬롯을 채웠다. 기존 명시적 빈 슬롯은 유지됐다. 같은 캔버스에서 2랭크 시연으로 갱신한 뒤 1랭크로 회수했다. 슬롯 변경 취소, 빈 슬롯에 직접 장착, 두 기예가 있는 슬롯 간 교체, 장착 해제, 0랭크 회수 시 장착 정리를 확인했다. 디버그 프로필에서는 8랭크의 강화 제한을 확인했다. 경험치만 경지 3으로 올린 별도 일반 프로필에서는 관통시 습득 후 선행 기예 급소시의 마지막 랭크를 회수할 수 없는 것을 확인했다. [투자 전](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3a-evidence/01-skill-before-invest.jpg) · [슬롯 이동](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3a-evidence/02-skill-equipped.jpg) · [일반 프로필 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3a-evidence/normal.json)
- **장비와 기초 단련** · 키보드 방향키로 장비 탭을 열고 초점을 유지했다. 낡은 깃매듭의 능력 변화와 장착·해제를 확인했다. 디버그 전체 물건 목록에서 공용 장비 가져오기 취소와 이동 확정을 실행하고 착용자를 대조했다. 기초 단련으로 남은 수련점을 소진한 뒤 추가 투자가 비활성화되는 것과 1점씩 회수되는 것을 확인했다. 행동 순서를 바꾼 디버그 프로필을 벗어나자 일반 프로필의 순서와 장착이 돌아왔다. [장비 비교](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3a-evidence/04-equipment-comparison.jpg) · [장착](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3a-evidence/05-equipment-equipped.jpg) · [전체 물건](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3a-evidence/fixture-inventory.jpg) · [기초 단련](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3a-evidence/06-training-invested.jpg)
- **복귀와 저장** · 동일한 3D 쉼터 캔버스로 복귀했다. 새로고침 이후 일반 기록에서 수련점 2, 급소시 1랭크, 슬롯 3의 급소시와 전용 장비를 확인했다. 기존 캠프 저장 검사는 수련·회수·초기화·기초 단련·장착 후 진행 중 전투 스냅샷 보존을 대조한다. [프로필 전후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3a-evidence/normal.json)
- **3D 시연** · 평사 시연에서 표적 체력이 2400에서 2327로 줄고 피격 입자가 그려졌다. 연속 시위는 비교용 3D 화면에서 후속 화살 0→1발을 기록했다. 지도 요청에 404를 한 번 주입한 뒤 오류 표시와 같은 기예의 다시 시도를 확인했다. 프로필 쓰기 한 건을 실패시켜 안내와 다시 저장을 확인했다. 정상 경로와 복구 후 `App.lastError`는 `null`, `crashShown`은 `false`, 콘솔 오류와 `pageerror`는 각각 0건이었다. [상시 시연](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3a-evidence/03-passive-preview.jpg) · [실패](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3a-evidence/09-preview-failed.jpg) · [복구](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3a-evidence/10-preview-recovered.jpg) · [오류 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3a-evidence/failure.json)
- **허공터** · `topview/index.html`에서 터치로 급소시 4랭크와 연속 시위 적용을 고르고 임시 전투에 적용했다. 급소시를 다시 열어 4랭크 3D 발사와 읽기 전용 상세를 확인했다. 일반 프로필의 수련점·장착·장비를 대조했다. [기예와 랭크](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3a-evidence/07-practice-skill.jpg) · [상시 설정](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3a-evidence/08-practice-passive.jpg) · [임시 전투 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3a-evidence/practice.json)

## 빌드와 한계

`npm run build`, `npm --prefix game run typecheck`, `npm run test:camp-persistence`를 통과했다. `test:growth-resume`의 23장 구지도 저장 대조는 기준판에서도 장비 원장 필드 차이로 같은 단언에 실패했다. 전투에서는 읽기 전용 상세를 열고 닫은 후 같은 전투 객체와 랭크가 유지됐다. XY 진단 경로의 기존 기예 재생을 확인했다. 보존된 Workshop 실행판은 기준판과 변경판 모두 50개 장과 편집기 캔버스를 열었으며 두 화면에서 동일한 리소스 404 콘솔 메시지가 한 건씩 있었다. [XY와 Workshop 실행 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3a-evidence/compatibility.json)

검수 환경은 Chromium과 SwiftShader다. 터치는 브라우저 에뮬레이션으로 실행했다. iOS·Android 실기와 전 장 완주는 검수 범위에서 제외했다. 1차 검수 시점에는 master 병합과 운영판 배포를 보류했다.

```sh
npm run build
python -m http.server 39401
# 별도 터미널에서 실행
for mode in normal fixture practice failure; do
  python topview/tests/ui3a_review.py --mode "$mode" --out /tmp/honro-ui3a
done
python topview/tests/ui3a_review.py --mode normal --viewport 667x333 --out /tmp/honro-ui3a-short
```

## 2026-12-02 후속 조작 개정

작업을 시작할 때 `origin/master`는 `287a38b91`이었다. `codex/ui3a-rest-journey`에서 1차 UI-3A `040a60e7f`를 먼저 합쳤다. 작업 중 master에 반영된 CTE 절벽 보정 `baf8fc8ed`도 병합했다. [후속 명세](WORLD_3D_UI3A_INTERFACE_PLAN.ko.md)

| 단계 | 구현과 실제 확인 |
| --- | --- |
| 동행과 말풍선 | 동행 몸을 누르면 해당 인물의 정비가 기본 수련 탭에서 열린다. 모닥불은 씬에 보이고 터치 대상에서 빠졌다. 말풍선으로 설오의 선택 대화를 완료하자 새 대화 윤곽과 점이 사라졌다. 9장 디버그 휴식터에서는 설오의 정비를 닫고 담허의 몸을 눌러 장비 설정을 열었다. |
| 정비 상단과 기예 | 큰 이름, 초상, 경지, 출정 순서 변경과 닫기를 첫 줄에 뒀다. 새 프로필에서는 순서 변경이 비활성화되고, 4인 프로필에서는 순서를 내렸다가 복원할 수 있었다. 기예 슬롯과 항상 보이는 버튼을 탭 헤더에 뒀다. 급소시 투자 전후 슬롯 열 폭이 같고 상세 제목 안에 랭크와 투자 구획이 1칸 표시됐다. |
| 여정첩 모달 | 휴식터 위로 모달을 열고 길목을 선택했다. 닫기 버튼과 Escape를 각각 써서 같은 휴식터와 열기 버튼의 초점으로 돌아왔다. 세로 터치와 짧은 가로 터치에서 휴식터와 3D 캔버스 객체의 동일성을 확인했다. 1440×900 PC에서 모달 폭은 1060px였다. |

PC 1440·1140·1040px의 정비 폭은 각각 780·706.8·650px였다. 333px 세로와 667px 짧은 가로를 포함한 아홉 화면에서 가로 스크롤은 0px였고, 기예·슬롯·탭의 중심은 44px 이상 터치 영역에서 조작할 수 있었다. 세로·가로 신규 프로필에서 수련점 3→2, 급소시 랭크와 장착, 전용 장비, 새로고침 후 저장 상태를 대조했다. 평사 시연 표적 체력은 2400→2327이었다. 4인 디버그 프로필에서 공용 장비 이동과 상시 기예 비교를 확인했다. 허공터의 임시 구성, 시연 재시도와 저장 실패 후 재시도도 확인했다.

1차 전후 캡처는 위 표에 있다. 후속 실제 캡처와 브라우저 기록은 `_local/reports/ui3a-followup/`의 `desktop`, `fixture`, `portrait`, `landscape`, `practice`, `failure`에 남겼다.

`npm run build`, `npm --prefix game run typecheck`, `npm run test:camp-persistence`, `npm run test:journey-stage-departure`를 통과했다. `test:rest-hub-journey-flow`는 이동·저장·디버그 11개 사례가 통과했고, 이어지는 허공터 케이스에서 테스트 더블의 `HonroPortraits.markup`이 없어 중단됐다. 동일한 중단을 기준판에서도 재현했고 실제 Chromium의 허공터는 통과했다.

## 정비 중 동행 직접 전환

정비를 열 때 기존 장면의 캔버스와 동행 클릭 대상을 함께 이동한다. PC에서는 왼쪽, 모바일에서는 위쪽에 둔다. 동행을 누르면 같은 캔버스와 정비창을 유지한 채 선택 인물이 바뀌고, 현재 탭을 이어서 사용한다. 선택 인물은 이름표에 표시한다. 667×333에서는 아래 정비창만 스크롤해 3D 시연과 설명을 함께 볼 수 있다.

공개판에서 설정 → 기록·관리 → 검수 모드의 디버그 모드를 켠 뒤, 여정첩 9장 → 휴식터로 이동하면 네 동행을 검수할 수 있다. 일반 1막의 소단 합류 시점과 각 장의 전장 편성은 기존 데이터를 따른다.

격리한 브라우저에서 위 메뉴 경로로 9장 휴식터를 열었다. 1140×720, 390×844, 667×333에서 각 동행을 직접 선택해 인물과 이름표, 탭, 캔버스 동일성을 대조했다. 667×333에서는 정비창을 스크롤한 뒤 3D 시연 캔버스 전체와 네 동행이 동시에 보였다. 모바일 세로와 짧은 가로에서도 급소시 투자·장착·새로고침 후 기록을 확인했다. 모델 높이에 따라 말풍선 그림이 PC의 37px에서 짧은 가로의 약 31px로 줄었으며, 입력 영역은 44×44px였다.

실제 캡처는 `_local/reports/ui3a-live-camp/debug-menu/`의 `1140-live-camp-switching.jpg`, `390-live-camp-switching.jpg`, `667-live-camp-switching.jpg`, `667-preview-after.jpg`에 남겼다.
