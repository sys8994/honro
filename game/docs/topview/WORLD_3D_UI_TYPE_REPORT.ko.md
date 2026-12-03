# 혼로 UI-TYPE 검수

실행 명세는 `origin/master`의 `47fec06d2b438f400dcc4ace4e35dfc09ffd9a6b`, 수정 전 실행판은 `codex/ui3b-pilot`의 `f1a581d06432b77ffcbc361da9491d7fad578ce5`다. UI-TYPE 명세 커밋을 기존 파일럿에 가져왔다. CAM-Q1, PERF-VEG, CTE는 각 작업의 원격 이력을 유지했다. 실행 경로는 `HONRO.html?ui=3b`이며 `honro-ui3b:` 격리 저장을 사용한다. [실행 명세](WORLD_3D_UI_TYPOGRAPHY_PLAN.ko.md) · [UI-3B-1 검수](WORLD_3D_UI3B_REPORT.ko.md)

## 최종 역할 토큰

단위는 CSS px이며 크기와 행간을 함께 표시했다. PC는 가로 폭 920px 이상과 높이 521px 이상, 모바일은 좁은 폭 또는 세로, Compact는 폭 360px 이하 또는 높이 520px 이하의 가로다. 정비와 가방의 목록·상세 모드는 기존 가용 영역 기준을 적용한다. 명조는 자가 호스팅 Honro Serif, 고딕은 시스템 글꼴을 사용한다. 수치의 자릿수 폭을 고정하고, 한글 문장에는 단어 단위 줄바꿈과 긴 단일어의 줄바꿈을 허용했다.

| 역할 (`--type-*`) | PC | Mobile | Compact | 굵기·서체 |
| --- | ---: | ---: | ---: | --- |
| display | 34/42 | 28/36 | 26/32 | 600 명조 |
| scene-title | 28/36 | 24/32 | 22/28 | 500 명조 |
| narrative | 19/32 | 17/28 | 16/26 | 400 명조 |
| dialogue | 17/27 | 15/24 | 15/23 | 400 명조 |
| panel-title | 22/28 | 18/24 | 17/22 | 500 명조 |
| section | 18/24 | 15/20 | 15/20 | 500 명조 |
| value | 17/22 | 15/20 | 15/20 | 500 고딕 |
| body | 14/21 | 13/20 | 13/19 | 400 고딕, 비교·증가 500 |
| action | 14/20 | 13/19 | 13/19 | 500 고딕, 선택 탭 600 |
| label | 12/17 | 12/17 | 12/16 | 400 고딕 |
| micro | 11/15 | 11/15 | 11/15 | 400 고딕 |

## 활성 텍스트와 역할 매핑

| 화면 및 소유자 | 글자 역할과 적용 지점 |
| --- | --- |
| 첫 페인트·타이틀 / `topview/build.mjs`, `title-markup.js`, `startup-shell.js` | 시작·재시도는 action, 준비 진행·부제·보조 정보는 label, 오류는 body. 먹 로고와 로고 이미지 실패 폴백은 원화의 타이틀 비율을 따른다. |
| 턴·진입·장소 / `story.js`, `ui-shell.mjs`, `topview/ui.css` | `#turn-banner` 단독 표시 display와 회차 label. `.ui1-act-title`, `.rest-location h1`은 scene-title. 상시 `#turn-text`는 micro. |
| 프롤로그·막 엔딩·최종 엔딩·크레딧 / `campaign-stills.js`, `act-endings.js`, `act6-ending-replan/presentation.css` | `.he-line`, `.narration-card`, `.act-ending-copy` narrative, 제목 화면 scene-title, 크레딧의 제목 section·이름 body·역할 label, 진행 action, 배경음 안내 micro. |
| 대사·컷신·읽는 기록 / `story.js`, `ui-shell.mjs`, `presentation.css`, `act3-void.css` | `#story-line`, `.ui1-cinematic p`, `.he-dialog` dialogue. 인게임 화자 section, 컷신 화자와 페이지 label, 이동 action. `.story-document` panel-title/narrative, 기존 확대 읽기 32/42·26/48 유지. `#banter`와 `#act4-banter`는 body와 화자 label. |
| 튜토리얼·도움·전장 HUD / `guide.css`, `controls.css`, `hud.css`, `topview/style.css` | 가이드 제목 section, 행동 body/action, 툴팁 label, 전투 장 제목 label 및 목표·회차 micro. 기존 상단 카드의 두 줄은 각각 16px, 자원·기예 칸의 좁은 글자 예외는 하단에 기록했다. |
| 월드·피격·성장 / `field-signals.mjs`, `world3d-overlay.mjs`, `combat-feedback.js` | 화면 좌표에 찍는 목적지·설치물 label, 연타 micro, 피해·회복 value, 치명과 경지 상승 section 크기와 고딕. CSS 논리 크기를 뷰포트별로 읽고 캔버스 변환의 DPR을 재적용하지 않는다. |
| 휴식터·정비 공통 / `rest-journey.js`, `maintenance.mjs`, `ui3b.css` | 실제 휴식터 이름 scene-title, 동행 이름표 label, 휴식터 작업 action. 정비 인물 panel-title, 경지/디버그 label, 수련점 value, 탭과 순서는 action. 말풍선 그림과 3D 동행 입력은 기존 크기다. |
| 기예 / `maintenance.mjs`, `maintenance.css`, `ui3b.css`, `skill-presentation.css` | 계열·비기·장착 action, 원형 아이콘 아래 기예명 label·랭크 micro. 상세 제목 section, 설명 body, 라벨과 변화값 label/body, 랭크 value, 시연 상태 micro, 정보 창 body/label. |
| 장비 / `ui3b-equipment.mjs`, `equipment.css` | 동행과 착용 상태 label, 보유량 value, 착용·가방 표식 micro, 상세 및 소지품 제목 section, 비교 body, 장착·해제·이전 action, 보상 모달 제목 panel-title. |
| 수련·허공터 / `maintenance.mjs`, `training.js`, `training.css` | 경지와 기초 단련 section, XP/능력치명 label, 수치 value, 단련 증가량 body 500, 실제 조작 action. 허공터는 선택 모달 panel-title, 기예 제목 section, 설명 body, 랭크/항목 label. |
| 여정첩·설정·복구 / `rest-journey.js`, `menu-ui.js`, `journey.css`, `game-interface.css` | 독립 제목 panel-title, 장소와 설정 구분 section, 설정·이동 action, 복구와 장소 설명 body, 위치·핀 label, 번호/기록/지도 범례 micro. 핀 위치·지도 투영과 닫기 제어 유지. |
| 결과·보고·보상 / `main.js`, `clear-report-ui.js`, `equipment-ui.js`, `clear-report.css` | 승패 결과 모달과 상세 보고의 제목 panel-title, 항목 section/label, 성장과 보고 수치 value, 요약·저장 오류 body, 확인·닫기 action/glyph. |

역할 정의는 [typography.css](../../../game/src/typography.css)에 있다. 시작 HTML은 파일럿 마커를 첫 페인트에서 붙인다. 플레이 화면 CSS는 기존 native 스타일 연결에 이어 적용된다. 본문·조작 역할은 일반 크기에서 13px 이상이다. 기호, 초상, 장비·기예 그림, 장식 문양, 지도 원화 속 문자와 옛 SVG 삽화는 그림 또는 glyph 크기를 유지한다. 장 제목·턴 제목에만 제한된 자간을 둔다. UI-4 인계 항목은 압축 HUD의 적은 공간에 맞춰 제작된 6.5–10px 슬롯명·키·랭크·체력/기력·이동·조이스틱·상태 표식이다. 상단 헤더는 레이아웃을 유지하며 읽는 크기를 조정했다. 액션 공간이나 미니맵 높이의 변경은 UI-4 범위다.

## 대표 실측과 화면 비교

| 측정 환경 | 동행 이름 | 선택 탭 | 경지 | 능력치 | 상세 기예 | 기예 설명 행간 |
| --- | --- | --- | --- | --- | --- | --- |
| PC 1440×900 | 30→22 | 17→14 | 23→18 | 20→17 | 24→18 | 20→21 |
| 모바일 390×700 | 24→18 | 17→13 | 23→15 | 20→15 | 20→15 | 20→20 |
| Compact 333×592 | 24→17 | 17→13 | 23→15 | 18→15 | 20→15 | 20→19 |
| Compact 667×333 | 24→17 | 17→13 | 23→15 | 20→15 | 18→15 | 18→19 |

정비 수련은 능력치 값의 600 굵기를 500으로 바꿨다. 390×700에서 기존 단련 효과 본문은 `clientHeight 36 / scrollHeight 40`으로 끝이 잘렸고, 변경 뒤에는 일곱 증가량을 항목별 고정 그리드에 담았다. 디버그 경지 선택은 실제 높이 44px이며, 화면이 짧을 때 단련 효과와 경지 설명은 정비 본문 내부에서 함께 읽는다. PC는 배경 여백에서 수련 본문에 72px를 더 배분해 디버그 폼까지 읽게 했다. 모바일 하단 조작부와 3D 휴식터는 고정이다. 기예 본문은 실제 body 행간의 세 줄인 63/60/57px을 확보했고, 본문과 수치 사이 12px를 유지한다.

스틸컷 본문은 PC 28.8→19px, 390×700에서 18.33→17px, 짧은 가로에서 19→16px이다. 일반 대사는 PC 20→17px, 모바일 15px, 짧은 가로 13→15px로 조정했다. 667×333의 턴 알림은 상단 15px 칩에서 상중앙 26px로 옮기고, 기존 배경음 표기를 전장 가장자리로 배치했다. 알림의 시뮬레이션과 지속 시간을 담당하는 코드는 그대로 사용한다.

### 전후 원본 캡처

이미지는 실제 브라우저에서 기록한 원본 픽셀을 유지했다. 전후 묶음은 왼쪽이 Polish, 오른쪽이 UI-TYPE이다. PC 묶음은 휴식터 옆 780px 정비창을 이미지 크기 변경 없이 잘랐다. 서사 스틸컷의 화면비별 원화 전환과 대사 초상은 기존 플레이어가 렌더링했다.

| 화면 | 캡처 |
| --- | --- |
| PC 1440×900 수련·기예·장비 | [전후 비교](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui-type-evidence/1440x900-panels.webp) |
| 모바일 390×700 수련·기예·장비 | [수련 전후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui-type-evidence/390x700-training.webp) · [기예 전후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui-type-evidence/390x700-skills.webp) · [장비 전후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui-type-evidence/390x700-equipment.webp) |
| 모바일 390×700 디버그와 333×592 수련 | [스크롤로 연 경지 설정과 능력치](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui-type-evidence/compact-training.webp) |
| 모바일 가로 667×333 정비 | [수련·기예·가방·장비](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui-type-evidence/667x333-panels.webp) |
| 휴식터 대사와 스틸컷 | [390×700 일반 대사 전후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui-type-evidence/390x700-dialogue.webp) · [667×333 프롤로그와 1막 엔딩 전후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui-type-evidence/667x333-stills.webp) |
| 667×333 턴, 설정 및 결과 | [두 진영 턴 전후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui-type-evidence/667x333-turns.webp) · [설정과 패배 결과 전후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui-type-evidence/667x333-menus.webp) · [패배와 실제 선택 보상](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui-type-evidence/reward-result.webp) |
| 첫 화면, 허공터, 확대 | [로딩과 허공터 기예·상시 선택](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui-type-evidence/390x700-first-practice.webp) · [150%·200% 대응 폭에서 대사·수련·설정](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui-type-evidence/zoom-reflow.webp) |

### 브라우저 및 기능 검수

- Linux Chromium 156의 SwiftShader, PC DPR 1, 모바일 터치 에뮬레이션 DPR 1에서 1920×1080, 1440×900, 1140×720, 844×390, 667×333, 390×844, 390×700, 333×592의 실제 정비 세 화면을 열었다. 390×700 DPR 2에서도 능력치 15 CSS px를 확인했다. 글꼴 로드 뒤 동행 이름에는 자가 호스팅 Noto Serif KR 글리프, 고딕 라벨에는 시스템 Noto Sans CJK KR 글리프가 선택됐다.
- 단색 기준 본문과 기예 상세 바탕은 13.4:1, 보조 라벨과 정비 바탕은 7.7:1, 단련 증가값과 정비 바탕은 8.9:1이다. 실제 질감과 이미지 위에서는 숫자와 글자 획을 캡처에서 비교했다.
- 390×700의 실제 페이지 배율 150%와 200%를 Chromium에서 확인했다. 1280×900에서 그 배율에 해당하는 853×600과 640×450의 CSS 가용 크기는 따로 재현했다. 두 크기에서 대사 이동, 정비 본문 스크롤과 경지 설정 읽기, 설정 하위 화면 진입을 확인했다. 배율과 가용 폭을 별도로 기록했다.
- 여덟 크기에서 설오의 급소시 실제 3D 발사와 설명의 세 줄 영역, 랭크 투자, 기초 단련 투자·회수, 4인 휴식터의 클릭 영역, 활성 정비 버튼의 44×44px를 확인했다. 같은 모드에서 비교한 좌표와 PC의 21개 상태 변화는 최대 0px다. 미리보기 404 주입과 복구도 최대 0px였다. 수련 점수와 보상 선택 저장, 일반 기록의 분리를 확인했다. 허공터는 급소시 4랭크와 상시 효과를 실제 수련에 적용하고 일반 기록이 유지되는 것을 확인했다.
- 일반 타이틀과 오프닝, 실제 휴식터 대화와 여정첩, 디버그 갤러리의 1막 엔딩, 1장 전장 진입, 아군·적군 턴, 일시정지와 패배 결과를 확인했다. 선택 보상은 격리 프로필에 기존 지급 이벤트를 넣어 실제 목록과 선택 확정을 실행했다. 턴 표본은 실제 3D 전장에서 진영 상태를 지정했고 패배 결과는 같은 전장의 종료 조건을 지정했다. 최종 엔딩·크레딧, 별도 후반 문서·보호 저장 복구 화면은 스타일 매핑을 적용했으며 이 실행에서 실제 재생을 확인한 범위는 1막 엔딩까지다. 물리 모바일 기기 및 OS 글자 크기 변경 검수는 차후 실기 항목이다.
- `npm run build`, `npm run test:camp-persistence`가 통과했다. 저장 11개와 SP 예산 4개, 관련 브라우저 검사에서 페이지 오류·콘솔 오류·크래시 표시를 확인했다. 의도적으로 주입한 404는 재시도 케이스에만 있다. 빌드 중 정리되는 과거 해시 모듈은 기존 검수 기록 재현용으로 보존했다. [UA·화면·크기·굵기·사용 글리프·스크롤·좌표 실측](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui-type-evidence/computed.json)

## 재현과 인계

`codex/ui3b-pilot`의 실행 커밋은 `4ef6d007aecfbba61927965ce8f0b266f353681f`다. 같은 브랜치에서 보고서와 캡처를 함께 검수할 수 있다. 실행 주소는 `HONRO.html?ui=3b`다. 검수 브라우저 명령은 아래와 같다. PNG 원본은 검수 작업 공간의 `_local/reports/ui-type/`에 있다. 3B-2 확대, 전투 HUD 재설계, master 병합과 운영판 배포는 보류한다.

```sh
python -m http.server 39431
```

```sh
for case in pc touch story zoom; do
  python topview/tests/ui_type_review.py --case "$case" --out _local/reports/ui-type/after
done
```

## 패널 글자 크기 후속 조정

사용자가 기본 Pages 주소에서 본 휘겸의 정비창 글자가 여전히 크다고 지적했다. 기존 토큰은 `?ui=3b`에서 적용됐다. 휘겸을 같은 390×700 크기로 열어 기본 정비창의 이름 25px, 수련 제목 20px, 탭 14px을 재현했다.

기본 Full 3D와 파일럿의 정비창·모달·여정첩에 패널용 토큰을 연결했다. 기존 UI-TYPE 크기에서 패널 제목·항목 제목·수치는 2px, 본문·버튼·라벨·보조 표시는 1px 낮췄다. 패널 행간·아이콘과 조작 영역은 기존 설계를 따른다. 대화·컷신·턴 배너·전투 HUD는 기존 토큰을 사용한다.

| 패널 역할 | PC | Mobile | Compact |
| --- | ---: | ---: | ---: |
| 제목 | 20/28 | 16/24 | 15/22 |
| 항목 제목 | 16/24 | 13/20 | 13/20 |
| 수치 | 15/22 | 13/20 | 13/20 |
| 본문 | 13/21 | 12/20 | 12/19 |
| 버튼 | 13/20 | 12/19 | 12/19 |
| 라벨 | 11/17 | 11/17 | 11/16 |
| 보조 | 10/15 | 10/15 | 10/15 |

390×700 기본 정비창과 파일럿을 비교하여 휘겸 이름 16px, 탭 12px, 능력치 라벨 11px과 값 13px, 기초 단련 본문 12px을 대조했다. 333×592 세로와 667×333 가로에서도 기예·장비·수련을 열고, 기예 시연에서 발사를 확인했다. 탭의 44px 입력 영역과 파일럿의 투자·회수 전후 고정 영역을 재확인했다. 1440×900 파일럿에서는 이름 20px, 탭 13px, 능력치 값 15px을 확인했다. 원본 캡처와 실측은 `_local/reports/ui-type/panel-density/`에 있다. 변경은 기존 검수 브랜치에 적용한다.

## §6 I · 운영 활성화

일반 Full 3D와 CTE2 검토 주소에 동일한 텍스트 역할을 적용했다. `?ui=3b` 주소는 예전 검토 기록을 사용한다. `field=cte2-pilot&ui=3b`는 CTE2 지형을 별도 결합 검토 기록에서 연다. 일반 기록과 CTE2 기록 키는 그대로다. XY 주소는 기존 XY 프로필을 사용한다. 배포에서 제외되는 저작 트리 대신 `topview/typography.css`에서 스타일시트를 제공한다.

[정상 주소 화면과 주소별 확인](WORLD_3D_UI3B_REPORT.ko.md#6-i--운영-통합-검수) · [실제 저장 키 및 위치 측정](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui3-integration-evidence/phase-I.json). Chromium의 150%와 200% 유효 폭으로 대사·수련·설정을 다시 표시해 내부 스크롤 및 조작을 확인했다. 터치 결과는 브라우저 에뮬레이션이다.
