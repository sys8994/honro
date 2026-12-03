# 혼로 UI-3B-1 사용자 검수

기준 `origin/master`는 `e6d770e0262879d471addefce3ff282cdd887fee`다. 작업 브랜치는 `codex/ui3b-pilot`이다. [실행 정본](WORLD_3D_UI3B_DESIGN_PLAN.ko.md) · [UI-3A 검수](WORLD_3D_UI3A_REPORT.ko.md)

## 시안과 미술 원본

| 이미지 | 검수할 부분 |
| --- | --- |
| [흑칠·흑철 PC 기예](ui3b-art/01-black-lacquer.png) | 검은 옻칠 표면에 고정된 얇은 외곽, 원형 기예 줄, 하단 시연과 수치 |
| [먹빛 석재 세로 모바일 기예·장비](ui3b-art/02-ink-slate.png) | 얕고 큰 재질의 대안, 두 착용 홈과 이미지 중심 소지품, 상단 휴식터 |
| [흑철 짧은 가로 기예](ui3b-art/03-short-landscape.png) | 기준판 667×333의 3D 휴식터를 참조해 왼쪽에 네 동행, 오른쪽에 목록과 상세 진입을 배치 |
| [재질 원본](ui3b-art/material-source.png) | 좌상 옻칠 프레임, 우상 원형 림, 좌하 장착 홈, 우하 실행 키 |

원본은 이 작업에서 OpenAI ImageGen으로 생성했다. 짧은 가로 시안의 입력 참고는 이 브랜치의 기준판 휴식터 화면이다. 예시 시안의 인물·물건·예시 수치·글자·게임패드는 디자인 참고 요소다. 실행판은 저장소의 실제 초상·3D 모델·기예·장비 원화와 엔진 수치로 표시한다. 화면 시안과 재질 원본은 검수 경로에, 실행 자산은 `topview/assets/ui3b/`에 있다.

| 실행 자산 | 원본 좌표와 가공법 |
| --- | --- |
| `frame.webp` | 619×619 +4+4에서 288×288로 축소. 45px 원본 가장자리를 12 CSS px 9-slice로 렌더 |
| `surface.webp` | 목재 중심 456×456 +83+83에서 384×384. 채도 82%, 명도 127%, 화면에서 어두운 반투명층 적용 |
| `rim.webp`, `rim-lit.webp` | 584×584 +647+19에서 각각 160×160. 선택 상태만 감마 1.35와 절제된 명도·채도 보정 |
| `socket.webp` | 586×586 +20+646에서 160×160. 같은 홈에 기존 장비·기예 그림과 상태 표식 배치 |
| `key.webp` | 582×166 +649+855에서 312×89. 18px 원본을 6 CSS px 9-slice 처리 |

가공은 ImageMagick의 크롭, 리사이즈, 색조 및 WebP 압축을 사용했다. 실행 프레임과 홈은 직선·결합부·흑철 마모를 살리고, 본문 뒤의 옻칠 결 대비를 낮췄다. 원형 림 안의 기존 기예 그림을 키우고 내부 사각 테두리를 걷었다. 한글 제목에는 기존 혼로 명조, 작은 조작과 수치에는 시스템 고딕을 쓴다. 강한 금박·새 글자·새 로고 없이 선택 획, 고정된 림과 이름으로 위계를 만든다.

## 파일럿 구조

- 선택한 인물의 기예·장비·수련은 고정 영역을 사용한다. 3D 휴식터에서 다른 동행을 누르면 같은 장면 캔버스를 유지하며 패널을 갱신한다. PC는 좌우, 세로 모바일은 상하, 짧은 가로는 왼쪽 동행과 오른쪽 목록·상세 모드로 배치했다.
- 기예는 4장착칸과 2작업칸, 4계열, 5원형 표식, 예약된 상세로 나눴다. 기본기·잠김·상시·비기·선택 없음에서도 제목, 랭크, 설명, 미리보기 외곽, 수치, 상세 정보 위치를 유지한다. 대표 네 기예에 짧은 설명을 작성했고 전체 원문·효과·사용법을 정보 창에서 읽을 수 있다. 기존 착용·포인트·미리보기와 오류 복구 경로를 사용한다.
- 장비는 취득 순서를 따르는 일행 소지품과 착용 4인×2칸이다. 착용자 글자 표식, 고유 문양, 호환 불가 획과 감광을 슬롯 위에 둔다. 전체·착용 가능·미장착은 같은 자리를 유지하며 관심 밖 물건을 흐리게 한다. 현재 동행의 교체 전후 효과, 장착·해제·공용품 이전 확인, 대기 보상 진입을 고정했다. 작은 화면의 일행 장비 창에서 다른 동행의 홈을 열 수 있다.
- 수련은 XP와 능력치, 기초 단련, 일괄 수련을 고정 영역으로 묶었다. 형·기·혼 정보와 조율은 기존 동작을 연다. 투자와 장착에 성공하면 랭크·작업부에 짧게 빛이 지나가고 기존 저음 UI 효과음을 재사용한다. 모션 감소 설정에서는 빛 애니메이션을 끈다.

파일럿 진입점은 브랜치의 `HONRO.html?ui=3b`다. 저장 키에 `honro-ui3b:` 접두사를 사용한다. 휴식터에서 동행을 눌러 세 탭을 연다. 네 동행 검수는 설정 → 기록·관리 → 검수 모드에서 디버그 모드를 켜고 여정첩 9장 휴식터로 이동한다.

## 사용자 검수 범위

흑칠 기본안의 원형 기예 비율, 밝은 장비 원화와 어두운 홈의 대비, 짧은 가로의 두 화면 전환을 대표 비교 항목으로 남긴다. 모바일 검수는 Chromium의 화면 크기와 터치 에뮬레이션이다. 이미지와 동작 검수 결과는 아래에 기록하며 시각 방향의 확정은 사용자 검수에 따른다. 병합과 운영판 배포 상태는 보류다.

## 실제 화면과 영역 실측

같은 브랜치의 기준판을 먼저 부팅하고, 격리한 디버그 세션에서 최신 3A와 3B-1을 캡처했다. 기예 전후 대표 촬영은 설오 경지 12, 급소시 선택, 네 장착칸에 동일 기예로 맞췄다. [브라우저 좌표 및 상태별 검사 결과 JSON](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3b-evidence/geometry.json)

| 화면 | 휴식터 크기 | 정비창 크기 | 원형 기예 | 시연 고정 외곽 | 대표 화면 |
| --- | --- | --- | --- | --- | --- |
| 1440×900 | 660×900 | 780×900 | 69×69 | 372.94×215.59 | [3A](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3b-evidence/before-1440.webp) · [3B-1](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3b-evidence/after-1440.webp) |
| 1140×720 | 456×720 | 684×720 | 69×69 | 322.66×194.47 | [3B-1](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3b-evidence/after-1140.webp) |
| 390×844 | 390×185.67 | 390×658.33 | 51×51 | 181.23×133.69 | [3A](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3b-evidence/before-390.webp) · [3B-1](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3b-evidence/after-390.webp) |
| 333×592 | 333×130.23 | 333×461.77 | 45×45 | 153.47×120.58 | [목록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3b-evidence/333-skill-rail.webp) |
| 844×390 | 222×390 | 622×390 | 51×51 | 302.75×166 | [상세](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3b-evidence/844-skill-detail.webp) |
| 667×333 | 200.09×333 | 466.91×333 | 51×51 | 221.52×109 | [3A](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3b-evidence/before-667.webp) · [3B-1 목록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3b-evidence/after-667-rail.webp) · [3B-1 상세](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3b-evidence/after-667.webp) |

단위는 CSS px이다. 동일 viewport·모드·스크롤에서 `getBoundingClientRect()`를 0.01px까지 기록했다. PC에서 21개 상태 변화의 최대 변동은 **0px**이었다. 여섯 크기의 기예 랭크 변경과 목록/같은 모드 복귀에서도 최대 변동은 **0px**이었다. 작은 화면에서 명시적으로 목록과 상세를 바꿀 때는 각각 별도 영역을 실측했다. 미리보기 호출을 실패시켰을 때와 복구 뒤에도 전체 상세의 지정 영역 변동은 **0px**이었다. [미리보기 오류 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3b-evidence/1140-preview-error.webp)

3A에서 667×333의 휴식터는 같은 화면 위에서 124px를 사용했다. 파일럿은 좌측 200.09px 폭에 실제 3D 동행 네 명을 배치하고, 오른쪽 정비창에 333px 높이를 확보했다. 세로 모바일에서는 휴식터가 정비창 위에 남는다. 여섯 크기에서 네 모델 이름표 전체와 몸 중심의 클릭·터치 대상, 같은 캔버스 유지, 44×44px 이상의 활성 조작부를 확인했다.

- 장비 화면은 [PC 일행·가방·비교](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3b-evidence/1440-party-equipment.webp), [세로 소지품](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3b-evidence/390-item-list.webp), [세로 상세](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3b-evidence/390-item-detail.webp)에서 비교할 수 있다.
- 수련의 XP·능력치·기초 단련 위치는 [세로 실제 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3b-evidence/390-training.webp)에 있다.
- 여섯 크기의 원본 캡처와 브라우저 기록은 `_local/reports/ui3b/`에도 있다.

## 실제 조작 검수

- 기예 선택 없음, 잠김, 기본기, 비기 진입, 상시 비교, 0→1→8랭크, 0 SP, 회수, 슬롯 변경·해제를 실행했다. 기존 3D 발사와 상시 비교 엔진을 확인했다. 미리보기 데이터 요청에 404를 한 번 주입하고 오류 창의 다시 시도로 발사까지 복구했다.
- 디버그 52개 가방과 8착용칸, 호환 불가 조회, 필터, 현재 착용자의 표시, 장착·해제, 공용품 이전 확인·취소를 실행했다. 별도 일반 프로필에서 대기 중 1택 보상을 연 다음 한 물건만 확정하고 소지품 줄 끝에 추가된 것을 확인했다.
- 기초 단련 투자·회수, 공유 SP 소진, 일괄 수련 확인·취소를 실행했다. 새로운 브라우저 프로필로 시작해 파일럿의 1랭크 저장을 새로고침 후 확인했고 기존 일반 저장 키에 기록이 생기지 않았다.
- PC·모바일의 지정 브라우저 검사에서 콘솔 오류, 페이지 오류, `App.lastError`, 크래시 표시가 없었다. 예외 주입 검사에서 의도된 HTTP 404는 복구 이전 기록에만 있다.

## 빌드와 기존 경로

- `npm run build`, `npm --prefix game run typecheck`, `npm run test:camp-persistence`를 실행했다. 캠프 저장 11개와 SP 예산 4개가 통과했다. 빌드로 생성된 활성 매니페스트는 기준판과 동일했다.
- 브랜치의 기본 진입에서 기존 3A 흐름을 실행했다. 동행 몸과 말풍선의 분리, 새 대화 표시 제거, 여정첩 닫기와 초점 복귀, 터치로 기예와 장비 변경, 프로필 재로딩을 확인했다.
- 별도 `topview/index.html?ui=3b`에서 UI-3A 허공터의 기예·랭크·상시 구성, 실제 3D 발사와 읽기 전용 조회를 실행했다. 수련용 프로필과 일반 성장·장착 기록의 분리를 대조했다. 두 검사에서 콘솔 오류와 크래시 표시는 없었다.
- 대표 브라우저 조작은 Chromium + SwiftShader에서 수행했다. 모바일 실기, 화면 판정과 3B-2 화면 통합은 사용자 검수 이후 단계다.

브랜치 체크아웃에서 로컬 HTTP 서버를 띄운 뒤 `HONRO.html?ui=3b`를 열 수 있다. 같은 서버를 대상으로 아래 명령으로 좌표와 조작 검수를 재현한다.

```sh
python -m http.server 39431
```

```sh
for case in desktop matrix touch normal failure; do
  CHROMIUM=/usr/bin/chromium python topview/tests/ui3b_review.py --case "$case" --out _local/reports/ui3b/final
done
```

## UI-3B-1 Polish

같은 `codex/ui3b-pilot` 브랜치의 `2a2ba91e94c2c41c4ae8d67432d84dc09b382ccb`를 수정 전 기준으로 사용했다. 흑칠 표면, 원형 림, 장비 원화, PC 좌우와 세로 모바일 상하의 휴식터·정비창 배치를 유지했다. 두 캡처 모두 저장을 격리한 Chromium에서 기존 게임 진입점과 디버그 9장 휴식터를 사용했다.

- 4/8/12/16/24px를 내부 여백과 요소 간 간격에 적용했다. 프레임 안쪽 좌우 여백은 PC 24px, 모바일 16px이며 수련점 숫자 뒤에 4px를 더 뒀다. 모바일 초상화 옆에 이름과 경지의 두 줄을 맞추고 기예 계열 밑줄과 원형 표식 사이에 8px, 표식·이름·랭크 사이에 각각 4px를 확보했다.
- PC와 넓은 세로에서는 비기를 계열 오른쪽의 고정 칸으로 옮겼다. 짧은 가로와 좁은 세로에서는 하단 작업줄에서 비기를 연다. 되찾은 높이를 시연과 본문에 배분했다. 본문은 20px 행간의 3줄, 짧은 가로는 18px 행간의 3줄로 잡고 수치 위에 12px를 뒀다. 긴 본문은 자리 안에서 스크롤하거나 제목 옆 정보 버튼에서 전체 내용을 읽을 수 있다.
- 소지품 열을 가용 폭에 맞추고 짧은 가로에서 현재 착용칸을 목록 왼쪽에 뒀다. 장비 상세는 비교 문구가 보이도록 그림 높이와 이전 안내 공간을 조정했다. 짧은 가로 상세는 그림 옆에 비교를, 하단 같은 줄에 이전 안내와 작업 버튼을 배치했다. 수련의 아이콘·항목·수치 기준선을 맞추고 짧은 가로에서는 기초 단련과 일괄 수련 버튼을 한 줄에 두었다.

### 수정 전후 캡처

각 묶음은 기예 상세, 소지품 목록, 장비 상세, 수련 순서다. PC는 각 화면의 오른쪽 정비창을 원본 780px 폭으로 잘랐고 모바일은 휴식터와 정비창을 함께 담았다.

| 화면 | 기존 UI-3B-1 | Polish |
| --- | --- | --- |
| PC 1440×900 | [수정 전](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3b-evidence/polish-before-pc.webp) | [수정 후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3b-evidence/polish-after-pc.webp) |
| 모바일 세로 390×844 | [수정 전](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3b-evidence/polish-before-portrait.webp) | [수정 후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3b-evidence/polish-after-portrait.webp) |
| 모바일 가로 667×333 | [수정 전](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3b-evidence/polish-before-landscape.webp) | [수정 후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3b-evidence/polish-after-landscape.webp) |

333×592의 기예 상세, 장비 상세, 수련도 원본 크기로 확인할 수 있다. [좁은 세로 수정 후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3b-evidence/polish-after-narrow.webp)

### 화면 및 조작 검수

급소시(A14)의 마지막 글자 하단에서 첫 수치 구분선까지의 간격과 소지품 스크롤 영역의 높이를 브라우저에서 측정했다. 모든 값은 CSS px이며 가방 오른쪽 여분은 스크롤바 자리를 제외한 값이다. [실측 및 상태별 결과 JSON](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3b-evidence/polish-geometry.json)

| 화면 | 정비창 폭 | 시연 외곽 | 설명 끝–수치 | 가방 스크롤 높이 전 → 후 | 오른쪽 여분 |
| --- | ---: | --- | ---: | --- | ---: |
| 1440×900 | 780 | 410.39×281 | 33 | 560 → 556 | 0.05 |
| 1140×720 | 684 | 352.80×252.19 | 13 | 380 → 376 | 0.25 |
| 390×844 | 390 | 342×116 | 33 | 339.33 → 326.33 | 0 |
| 333×592 | 333 | 285×88.77 | 33 | 142.77 → 129.77 | 0 |
| 844×390 | 622 | 281×165 | 30 | 79 → 146 | 0.02 |
| 667×333 | 466.91 | 203.45×108 | 12 | 22 → 89 | 0.09 |

- **PC** 두 크기에서 초상화·이름·경지 기준선, 수련점 오른쪽 여백, 계열 밑줄과 원형 표식 간격을 확인했다. 비기 전용 행의 공간을 사용해 시연을 넓히고 설명과 시연 사이에 16px를 뒀다. 네 동행의 착용 홈과 가방, 비교 수치, 수련 조작부를 화면에서 확인했다.
- **모바일 세로** 두 크기에서 휴식터 위쪽의 네 3D 동행, 기예 설명과 수치 두 줄, 가방 오른쪽 정렬을 확인했다. 333×592에서는 시연 높이를 남은 공간에 맞추고 장비 상세의 본문과 버튼 높이를 확보했다. 수련의 여덟 능력치는 두 행에 담았다.
- **모바일 가로** 두 크기에서 배치와 터치 영역을 확인했다. 667×333에서는 가방 첫 줄의 물건 다섯 개가 모두 보이고 둘째 줄은 내부 스크롤로 이어진다. 기예 본문 세 줄과 수치 두 줄, 장비 비교 수치와 장착 버튼, 수련의 여덟 능력치와 고정 조작부를 확인했다.

여섯 크기에서 실제 급소시 3D 발사, 랭크 투자, 목록 복귀, 동행 네 명의 직접 전환과 장면 캔버스 유지, 활성 버튼의 44×44px 이상 입력 영역을 확인했다. 여섯 크기의 랭크·목록 복귀, PC의 21개 상태 변화, 시연 실패·재시도에서 고정 좌표 변동은 **0px**이었다. 장착·해제·이전, 수련·회수, 보상 선택과 새로고침 뒤 저장을 기존 조작 흐름에서 확인했다. 모바일은 Chromium 터치 에뮬레이션으로 검수했다.

`npm run test:camp-persistence`는 저장 11개와 SP 예산 4개를 통과했다. 실행 HTML이 수정한 CSS와 모듈을 직접 읽으므로 기존 HTML로 화면을 확인했다. 재현 명령은 위와 같으며 이번 원본 캡처와 브라우저 기록은 `_local/reports/ui3b/polish/`에 있다. 실행 주소는 기존 브랜치의 `HONRO.html?ui=3b`다. 3B-2와 master 병합, 운영판 배포는 사용자 검수 이후로 보류한다.

## 후속 UI-TYPE

정비창과 다른 플레이어 화면의 글자를 역할별로 조정했다. 최종 토큰과 수정 전후 실행 화면은 [UI-TYPE 검수](WORLD_3D_UI_TYPE_REPORT.ko.md)에 있다.

## §6 I · 운영 통합 검수

- 통합 기준은 master `ba2fc3b37`과 UI 후보 `ce840aba0`이다. CTE2, CTE3 작업 브랜치, CAM-Q1, SKILL-Q3/VFX-Q, 공개 지도 패킷과 현행 웹 원장을 보존했다. 일반과 CTE2에 정비창·UI-TYPE을 기본 적용했다.
- Chromium PC·터치에서 1440×900, 1140×720, 390×844, 333×592, 844×390, 667×333의 정비창을 조작했다. 짧은 가로에서 목록 스크롤이 2px 걸리던 여백을 줄였다. 동일 모드 경지 변경 및 목록 복귀의 최대 위치 차이 0 CSS px. 활성 정비 조작 영역 44px 목표 검사를 통과했다.
- 일반 타이틀 → 휴식터 → 3D 시연, 모바일 수련점 투자·보상 1택·저장 재진입, CTE2 01 일반 사격/월벽시 시연과 02 고저차 사격·운구·재시도를 확인했다. CTE2 02는 01 완료를 준비한 별도 검토 저장으로 검사했다. 출시 후보 검사에서 런타임 오류를 관측하지 않았다.
- Windows 전체 빌드는 기존 지형 저작 검사에서 멈췄다. UI/런타임은 표준 빌드에서 호출하는 `buildTopviewRuntime`으로 기존 지도 패킷과 웹 원장을 그대로 사용해 재생성했다.
- [PC 기본 주소](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3-integration-evidence/pc-camp.webp) · [세로 장비](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3-integration-evidence/portrait-equipment.webp) · [667×333 기예](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3-integration-evidence/short-landscape.webp) · [CTE2 02](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3-integration-evidence/cte2-chapter02.webp) · [실측 및 주소별 저장 키](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3-integration-evidence/phase-I.json)
