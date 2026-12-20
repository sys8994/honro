# HONRO UI-TYPE — 전 화면 타이포그래피 디자인 토큰 및 실동작 검수

> **공통 문구 최상위 원칙:** [UI 총괄](WORLD_3D_UI3_PLAN.ko.md#ui-문구-최상위-원칙)을 적용한다. 타이포그래피 토큰은 필요한 문구에만 적용하고 장식적 설명을 추가하지 않는다. [REST-UX](WORLD_3D_REST_UX_V2_PLAN.ko.md)에서 인물 이름표 및 이미지 월드맵을 폐기한다.

> **2026-12-03 18시 후속:** [UI-3 총괄 §6](WORLD_3D_UI3_PLAN.ko.md)으로 통합/3B2/3 착수 순서를 갱신한다. codex/ui3b-pilot 최신 ce840ab의 패널용 추가 축소(모바일 제목16, section/value13, body/action12, label11, micro10)는 [실행 보고서](https://github.com/sys8994/honro/blob/ce840aba04cd8f45ce94b6b872111400898aa64c/game/docs/topview/WORLD_3D_UI_TYPE_REPORT.ko.md)의 마지막 절이 정본. 일반 전투/서사 토큰은 기존 표. 정상 Full 3D 기본 주소에도 새 UI와 token을 실제 활성화하고 CTE/저장 격리 검수. 이전 병합 보류는 위 순서와 통합 수락 조건으로 대체.

2026-12-03 KST · 사용자 승인 후속 구현 명세. 문서 기준 master be19d1d76fd562a6775a6d824124d0a281548e61. UI 구현 검수 기준은 codex/ui3b-pilot의 f1a581d06432b77ffcbc361da9491d7fad578ce5 (UI-3B1 Polish)이며 착수할 때 최신 원격과 병렬 변경을 확인한다. [UI-3B 정본](WORLD_3D_UI3B_DESIGN_PLAN.ko.md)과 함께 적용하되 이 문서의 글자 크기·굵기·행간·텍스트 위계가 이전 수치를 대체한다. UI-3B1의 흑칠/흑철 raster skin, 원형 기예, 파티 통합 장비, 4/8/12/16/24 spacing, 고정 영역 및 실제 동행 클릭을 유지한다. 모든 플레이어용 게임 텍스트에 동일 계약을 적용하는 집중 작업이다. 신규 HUD/카메라/전투 규칙·여정 저장 및 맵 통합 휴식터·EQ-1·CTE 편집기·별도 전체 미술 재설계는 착수하지 않는다. UI-3B2의 나머지 미술 통합과 master 병합은 사용자 시각 검토 후 기존 승인 경계에 따른다.

## 1. 문제 진단 및 목표

사용자 실제 모바일 수련창(12-03): 캐릭터 이름, 경지, 기초 단련 제목, 능력치 수치, 버튼이 크게 또는 굵게 보여 정보 전체가 서로 경쟁하고 몰입을 방해한다. 작게만 만들어 휑하게 남겨서도 안 된다. 첨부 스크린샷의 픽셀을 CSS px로 오인하지 않는다. 실제 이미지에는 기초 단련 설명의 뒷부분/디버그 박스 일부가 잘려 보이는 문제도 있어 별도 재현한다.

원격 근거: [Polish 결과](https://github.com/sys8994/honro/blob/f1a581d06432b77ffcbc361da9491d7fad578ce5/game/docs/topview/WORLD_3D_UI3B_REPORT.ko.md), [세로 캡처](https://github.com/sys8994/honro/blob/f1a581d06432b77ffcbc361da9491d7fad578ce5/game/docs/topview/ui3b-evidence/polish-after-portrait.webp), [PC 캡처](https://github.com/sys8994/honro/blob/f1a581d06432b77ffcbc361da9491d7fad578ce5/game/docs/topview/ui3b-evidence/polish-after-pc.webp). 이전 작업은 간격·가방 활용·정렬 및 0px 좌표 안정성 검사에서 진전했다. 다만 topview/ui3b.css에 PC 이름30, 모바일24, 경지23, 상위 탭17/16, 능력치20/좁은18(600), 기초 단련20, 상세 제목24/20/18, 기본14, 기예명14/13, 랭크11 등 개별 크기가 남음. 기존 game/src/fonts.css의 전역 serif/500, 일부 13px floor와 상속, 여러 CSS의 !important/media override, topview/ui.css의 turn-banner strong15(작은 칩) vs presentation.css의 중앙 27~40px, 서사·가이드·엔딩의 서로 다른 clamp, canvas text의 별도 크기도 함께 조정해야 한다. 위 값은 source 조사이며 실제 최종 computed style 및 기기 auto text adjustment 여부는 렌더에서 확인한다.

원칙: 가장 큰 글자는 화면의 한 순간에 읽을 핵심 하나(턴 전환/막 제목/주요 사건), 다음은 서사와 대사, 나머지는 조작을 위한 정보. 크기·굵기·명암·여백의 위계를 조합하고 전체를 볼드/큰 제목으로 만들지 않는다. 패널에서 이미지를 주인공으로, 글자는 설명 수단으로. 글자 축소 후 버튼 hit box/아이콘 크기는 줄이지 않는다. 기존 고정 레이아웃의 영역은 모드별 한 번 재산정하고 이후 게임 상태에 따른 변화 ≤1 CSS px. 새 사용자 설정이나 서사 문구 일괄 개작, 이미지 생성/새 미술 키트는 불필요.

## 2. 레퍼런스와 단위

- [Diablo IV 접근성/글자·자막 크기](https://news.blizzard.com/ko-kr/article/23954932/iv): 패널, 전체 UI, 자막을 읽는 상황을 구별하고 크기를 조정해도 메뉴가 깨지지 않는 구조. 혼로에서는 기본 위계를 먼저 고정하며 작음/보통/큼 선택 추가는 꼭 필요한 경우 별도 결정.
- [Xbox Accessibility Guideline 101](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/101): 화면 거리·DPI·서체와 텍스트 역할, 크기 확대/읽기 경로. [102](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/102): 대비.
- [Apple Designing for Games](https://developer.apple.com/design/human-interface-guidelines/designing-for-games), [Typography](https://developer.apple.com/design/human-interface-guidelines/typography): 역할별 위계/가독성, 글자와 터치 영역 분리. [Google Playables](https://developers.google.com/youtube/gaming/playables/certification/best_practices_design): 웹게임의 화면비·선명한 텍스트·대비·입력.
- UI-3B에 이미 정리한 Diablo III/IV, Elden Ring, Darkest Dungeon II의 아이콘과 설명, 큰 제목과 보조 정보의 차등 배치를 참고. 스크린샷의 원본 픽셀이나 게임별 native pt/1080p physical px를 그대로 혼로 CSS px로 옮기지 않는다. 아래 값은 혼로의 390px 폭 모바일과 실제 3D 휴식터/정비 영역을 기준으로 선정한 자체 초기 설계값이며 접근성 인증 수치를 주장하는 것이 아니다.

CSS px는 논리 단위. devicePixelRatio로 DOM font-size를 곱하거나 캔버스 DPR backing store를 다시 UI 배율로 적용하지 않는다. 부모 zoom/transform, viewport meta, mobile text autosizing(-webkit-text-size-adjust 등)의 영향을 실제 검사하고 필요하면 플레이어 UI 범위의 text-size-adjust:100%로 의도한 크기를 보호(사용자 브라우저 확대/접근성 금지 아님). HTML 전체 root font-size/scale을 임의 변경하지 않는다. CSS custom properties(semantic role)를 정본으로, rem 또는 CSS px는 동일 논리 크기와 브라우저 확대를 유지하는 방식. 화면 모드/가용 패널 폭과 높이의 명시 breakpoint에서만 token 값 변경. 무제한 vw/clamp로 계속 커지거나 DPR/모델 zoom에 비례하지 않게. 좁은 모드라 해도 일반 읽기 텍스트를 계속 축소하지 않는다.

## 3. 타이포그래피 토큰 — 3개 모드

값은 font-size / line-height (CSS px). 표의 수치를 최초 구현 기준으로 사용하고 실제 렌더링 확인 후 필요한 역할 단위로 1~2px 수정한다. 수정 시 이 표/근거 동기화. PC W≥920,H>520 및 실제 패널이 충분한 모드, Mobile/Compact 판정은 기존 UI의 가용 컨테이너와 viewport에 따른다. 세로 390×844는 Mobile, 333×592 및 667×333/844×390 짧은 가로는 Compact 후보. 전체 화면 서사는 실제 화면 높이와 가용 폭으로 구분. 작은 글자용 고정 숫자와 긴 본문용 줄높이를 분리.

| semantic token (--type-*) | PC | Mobile | Compact | 기본 굵기/서체 |
|---|---:|---:|---:|---|
| display | 38/46 | 28/36 | 26/32 | 600 명조 |
| scene-title | 31/40 | 24/32 | 22/28 | 500~600 명조 |
| narrative | 21/34 | 17/28 | 16/26 | 400~500 명조 |
| dialogue | 19/30 | 15/24 | 15/23 | 400~500 명조 |
| panel-title | 24/31 | 18/24 | 17/22 | 500~600 명조 |
| section | 20/27 | 15/20 | 15/20 | 500~600 명조 |
| value | 19/25 | 15/20 | 15/20 | 500~600 명조, tabular-nums |
| body | 16/24 | 13/20 | 13/19 | 400~500 명조 |
| action | 16/23 | 13/19 | 13/19 | 500 명조 |
| label | 14/20 | 12/17 | 12/16 | 400~500 명조 |
| micro | 12/17 | 11/15 | 11/15 | 400~500 명조, 부가 정보 전용 |

ENTRY-09부터 가로 920×521 CSS px 이상에서 위 PC 토큰을 사용한다. 정비·모달·여정첩의 역할별 크기는 이 토큰을 따르며, 해당 패널의 제목 줄·탭·도구 열·패널 폭을 함께 확대한다. PC 문서 확대 보기는 본문 28/48px와 제목 34/44px를 사용한다. Mobile/Compact의 같은 패널은 기존 역할별 1~2px 보정과 행간을 적용한다.

여기서 상위 탭은 action(선택만 600), 일반 메뉴 설명은 body, 현재 선택 장비/기예는 panel-title이 아니라 section을 기본으로 한다. panel-title은 현재 선택 인물/실제 독립 모달 제목 한 곳만. 경지 제목/기초 단련/소지품/장비 이름 같은 하위 제목은 section. 수련점 숫자와 수련 능력치 모두 value; 숫자를 20px/700 이상으로 일괄 강조 금지. 수치 단위·분수는 동일 baseline. 증감 비교는 색/화살표 및 500~600으로, 현재 상태의 일반 수치는 500. 버튼/탭의 서체를 전부 bold로 만들지 않는다. 글자와 아이콘 glyph/조작 크기는 별도. 44×44 CSS px 터치 목표 유지, +/-/닫기/재생 glyph는 실제 잘 보이는 16~22px 후보(문자 본문 크기 토큰과 혼동 금지). 랭크/슬롯 번호/중복 shortcut/비필수 BGM 작은 보조값은 micro, 실제 공간 제약이 있으면 10px까지 명시 예외. 기능적 본문/필수 버튼을 10~11px로 내리지 않음. 현행 HUD가 7~10px를 전제하는 부분은 기능/시야를 보존하며 검토, 안전한 범위에서 label/micro로 맞추고 불가능하면 UI-4로 기록 인계(조작부 크기/재배치 금지). 확대/명확한 정보 조회 경로 보존. 불필요한 text duplication 제거 가능하나 실제 조건/수치 의미는 유지.

플레이어용 글자는 자가 호스팅 Honro Serif(Noto Serif KR subset, OFL)를 사용한다. 제목·본문·조작·수치는 글자 크기와 줄높이, 굵기로 구분한다. 별도 새 폰트/원격 다운로드 금지. 폰트 합성 굵기 금지, 실제 glyph/한글 fallback, font loading 이후 화면 검수. 본문/조작의 한글 letter-spacing 0 기본, 장/막 제목만 아주 제한적으로 여유(0.03~0.07em). 넓은 자간으로 버튼 폭이 넘치지 않게. word-break:keep-all + 긴 단일 단어의 안전 fallback; 한 글자 줄바꿈/문장 의미 누락 금지. 명조의 얇은 획, 작은 저대비 텍스트는 크기만 줄이지 않고 실제 대비(일반/중요 4.5:1 목표)와 배경을 조정. 색만으로 정보 전달 금지. 기존 색/미술을 바꾸는 대형 작업 금지.

## 4. 화면별 모든 역할 매핑

아래 표의 역할은 실제 게임 코드의 플레이어용 텍스트 범위. DOM, 동적으로 생성되는 inline style, SVG, Canvas/Three world label 및 texture 글자, 초기 로딩의 첫 paint까지 빠짐없이 inventory를 작성한다. 현재 미구현 미래 화면은 계약만. 예전 2D/Workshop/CTE 편집 도구의 글꼴 전체 개편은 하지 않고 공용 CSS 부작용만 검사.

| 화면 | 역할 → token 및 특수 계약 |
|---|---|
| 타이틀/처음 로딩 | 승인된 그림·로고 크기는 예외(미술 자산, 한자 로고 예외). 여정 이어가기/새 여정 action, 메뉴 제목 panel-title, 부제/버전/저장위치 label/micro, 로딩 상태 body 또는 label, 실제 오류/복구 body/action. 새 타이틀 구성 금지. |
| 턴 전환 | 화면 중앙 또는 상중앙의 짧은 단독 아군 턴/적군 턴은 display, 턴 수는 label. 기존 topview의 15px 작은 칩을 그대로 크게 늘리는 것이 아니라 전장 중앙 안전 영역의 절제된 제목으로 복원/정리. 1줄, 색·굵기, 투명한 배경, pointer-events:none, 기존 지속 시간/턴 진행/중복·skip 계약 유지. 상시 turn readout은 label/micro로 별개. 거대한 배경/추가 HUD 높이 없음. |
| 막/장/장소 진입 | 핵심 제목 scene-title, 번호 '- 1 -' 또는 한글/숫자 label; 중요한 사건/승패의 단독 짧은 선언 display, 결과 패널 제목 panel-title. 장식 한자/영문 부제 금지. |
| 프롤로그/막 엔딩/최종 엔딩 스틸컷 | narration-card·act-ending-copy 본문 narrative, 장면 제목 scene-title, 날짜/장소/페이지 label, 이전/다음/넘김 action. 한글 문장 단위로 줄/페이지 나눔, 1~3 문장 적정 가용 높이, 자동 진행 중 잘리지 않도록 기존 읽기/건너뛰기/기록 보존. 원화가 중심, 너무 큰 본문으로 그림 덮지 않음. 스틸컷 제목과 본문의 위계. |
| 크레딧 | 이름 body, 역할 label, 주요 구분 section, 기존 속도/읽기·스킵 보존. |
| 일반 인게임 대화 | 큰 승인 초상화 유지, 화자 section, 실제 대사 dialogue, 위치/페이지 label, 이전/다음/넘김 action. 2~4줄 기준 공간(긴 대사는 내부 scroll/기존 페이지). 글자가 작아져도 초상 크기/서사 비중 임의 축소 금지. |
| 컷신 자막 | 실제 in-engine cinematic 자막 dialogue, 화자 label, skip/action. 중요한 대사를 읽을 여유·안전 영역·대비, 짧은 시각 사건의 HUD 회수 유지. 기존 CINE의 초상 사용 정책 및 카메라/Director 계약 변경 금지. |
| 서사 기록/읽는 장부/편지 | 제목 panel-title, 문서 본문 narrative 또는 dialogue(기존 enlarged 지원 유지), 페이지 label, 조작 action. 기존 확대 보기 및 스크롤 보존, 글자 양을 임의로 줄이지 않음. |
| 전장 반응·말풍선 | 2026-12-06 통합 수정부터 작은 live 대사만 본문 body+2px, 줄높이 body-line+3px, 화자 label+1px를 사용한다. 최대 너비 576px, 최소 높이 56px, 초상 폭 48px와 모바일 safe area를 함께 적용한다. 다른 HUD 글자 토큰은 각 소유 규격을 따른다. |
| 전투 HUD | 턴/목표/선택 캐릭터/행동 명 label, 스킬명/자원 보조 micro 또는 label, 실제 HP·MP·이동·고도/풍향/충전 등 숫자 label/value의 가용 크기; 작은 슬롯 중복값은 명시 예외. HUD 조작 배치/높이/예상 궤적·카메라 변경하지 않음. 현재 화면이 감당할 수 없는 역할은 UI-4에 인계. |
| 월드 UI | 실제 인물/적/보스/보호 대상 이름 label, 목표/상호작용 body 또는 action, 체력·거리/설치물 잔여 micro/label. 피격/회복/치명 표시 value, 주요 치명만 제한적으로 section. 큰 숫자 떼/과장 효과 금지. 월드 zoom/DPR과 독립적인 CSS 화면 크기(가시성과 occlusion 기존 유지). 미니맵 legend micro/label. |
| 튜토리얼/가이드/조작 도움 | 제목 section, 실제 행동/키 안내 body/action, 키 glyph/아이콘 별도, 툴팁 label. 일시적 표시와 기존 완료 조건 보존, HUD 높이를 밀지 않음. |
| 휴식터 | 장소 제목 scene-title(실제 여정 장소 한 곳), 상시 인물 이름표 없음, 정비/여정첩/허공터/출발 action, 필요한 대사/말풍선 body. 실루엣 밖 투명 배경 기능 라벨. 이름은 실제 대사/정비에서만. |
| 정비 공통 | 선택 인물 panel-title, 경지/디버그 label, 수련점 label+value, 수련/기예/장비 action(선택600), 출정 순서 action, 닫기 glyph. 헤더 높이/칸 고정. |
| 기예 | 계열/비기 action 또는 label, 아이콘 밑 이름 label, 랭크 micro, 장착·해제 action, 상세 이름 section, +/- glyph, 현재/최대 랭크 value 또는 label, 기예 체험 action, 핵심 설명 body, 피해/기력 라벨 label와 실제 수치 body/value, 전체 상세 info 모달 body/section. |
| 장비 | 동행 이름 label/section, 전용·공용 micro/label, 소지품 제목 section/수량 value, 필터 label/action, 장착자 표시 micro/label, 선택 아이템 이름 section, 등급/착용 상태 label, 설명 body, 비교 수치 value 또는 body, 장착/해제/이전/확인 action. 실제 아이템 그림 비중 유지. |
| 수련 | 경지/기초 단련 section, XP label+body, 능력치 명 label, 값 value(500~600, 동일 baseline), 단련 효과 body(증가값만 500~600), 횟수 body/value, +/- glyph, 조율/고르게 익히기/돌려받기 action. 정비 패널의 폰트 크기 문제 대표 검수. |
| 허공터 | 선택/훈련 UI는 같은 계열/기예/랭크/설명/버튼 token, 별도 이름/제목 panel-title·section. 실제 3D 수련/선택 및 격리 기능 보존. |
| 여정첩 | 모달 제목 panel-title, 막 탭 action, 장 번호·장명 label, 실제 상태 및 필요한 이동/보고서/닫기 action/glyph. 이미지 지도·중복 설명 없음. |
| 설정/일시정지/확인/저장 복구 | 독립 제목 panel-title, 섹션 section, 설정 라벨 body/action, 실제 값 body, 보조 설명 label/body, 중요 오류 body, 확인/취소 action. 브라우저 폰트 확대/키보드 focus 및 스크롤 유지. |
| 승리/패배/보상/성장·상세 보고 | 단독 화면 선언 display(또는 scene-title), 결과 panel-title, 항목 section/label, 성장 및 XP/수치 value/body, 장비 보상 이름 section, 설명 body, 조작 action, 작은 기록 label. 지나치게 큰 숫자·여러 제목 경쟁 금지. |
| 기타 | toast/오류/저장·불가 이유 body/label(중요 안내는 micro 금지), 배경음/빌드/보조 디버그 label/micro, 디버그 모드 설정은 body/action. 버그 로그/기록 표시/브라우저 first-paint 폴백도 같은 역할과 접근성. |

한 요소가 화면마다 다른 font-size를 임의 지정하지 않도록 mapping에 새 예외를 기록한다. 게임에 아직 없는 상점/흔적 메뉴 구현 금지. 로고·장식 glyph·원화 속 문자는 text role 검수의 예외로 구분.

## 5. 모닥불 정비창의 구체적 수정

사용자 스크린샷 수련창의 우선 수치(세로): 이름24→18, 경지23→15, 탭16→13, 스탯20→15(좁은18→15), 단련 제목20→15, 기예 상세20→15, 장비 제목20→15, 일반 본문14→13, 버튼13 전후, 랭크11 유지. PC 이름30→22, 경지23→18, 스탯20→17, 단련20→18, 탭17→14, 상세24→18. 조작 기호 자체와 슬롯·아이콘은 기존 유지. 12px 이름/라벨 및 11px 랭크는 대비와 읽기 확인. 너무 큰 시각적 크기 차이는 역할의 차이에서만 발생하도록 한다.

수련: 경지+XP의 역할과 작은 progress, 이름(라벨)-수치 baseline을 맞춘 4×2 스탯. 축소 후 생긴 공간을 일정한 내부 여백 및 단련 효과의 읽을 공간에 배분(필요하면 기존 단련 효과를 한 줄 빽빽한 문장 대신 고정된 두 행/그룹 또는 정보 버튼으로 전체 조회; 값 누락 금지). debug 설명/select의 실제 높이와 overflow 재현·수정. 보이지 않는 debug box/잘린 마지막 글자를 그대로 두지 않는다. 정상/디버그에 따른 고정 영역 불변. +/-/조율과 일괄 수련 버튼 위치는 고정, 줄이거나 텍스트와 붙이지 않음. 하단에 넓고 의미 없는 공백을 만들지 말 것. 기예: 3줄 summary의 높이=3×실제 role line-height, 여백12px, label/수치 구분. 짧은 세로에서 기존 명시적 list/detail 모드 보존. 장비: 설명과 수치에 role별 크기, 가방의 슬롯/현재 착용자 표시/큰 그림 보존. 공통: 글자를 줄였다고 아이콘/버튼 전체 축소 또는 고정 panel의 무의미한 빈 높이 유지 금지. layout 재산정은 모드별 한 번만. 전후 동일 상태에서 글자 수치뿐 아니라 실제 이미지·여백·조작 비율을 판단.

## 6. 실제 구현 절차 — 한 번의 Codex 작업 내부 2단계

A. typography audit + 통합 token + 대표 화면.
최신 master의 CAM-Q1/CTE/PERF-VEG 변경 및 UI pilot HEAD를 확인, codex/ui3b-pilot 기반으로 작업하고 새 문서 커밋을 가져오되 관련 없는 engine/맵 변경을 덮어쓰지 않는다. 현재 ?ui=3b 격리 저장과 리뷰 경로 유지, 기본 운영판을 교체하지 않는다. 실제 활성 build/first-paint stylesheet/import/HTML, game/src/{fonts,title,presentation,act-endings,guide,game-interface,journey,hud,controls,unit-info,training,equipment,skill-presentation,clear-report,ux-polish,act3-void}.css, topview/{ui,style,maintenance,ui3b}.css, shared/runtime 및 topview/src의 텍스트 생성·inline·canvas/SVG를 조사. 실제 다른 파일도 포함. inventory에 화면/selector 또는 draw 함수·현재 computed size/weight·token·예외를 기록. 한 곳의 가벼운 role stylesheet(예: game/src/typography.css 또는 현행 build의 적절한 경로, 실제 소유자 확인)와 필요한 경우 Canvas용 기존 helper에 role 값 읽기만 추가. CSS 변수/semantic class/현행 selector를 연결, 과거의 중복 override를 해당 범위에서 제거. 새 프레임워크/전역 font-size 강제/모든 h2 통일/과도한 !important 금지. CSS 실제 로딩 순서와 scoped rollout 확인. 대표 실제 수련·기예·장비, 중앙 턴 배너 및 일반 대화/스틸컷을 먼저 구현. 동일 뷰포트의 전후 화면 보고 크기/행간/공간 균형을 1~2px 단위로 교정한다. 아직 UI-3B의 원형 및 재질을 다시 디자인하지 않는다.

B. 모든 텍스트 역할 적용 + 실제 렌더링 검수.
§4의 모든 현행 화면에 같은 규칙 적용하고 예외 목록 남김. 기존 UI-3B2의 신규 미술 전체 확대가 아닌 typography만 전 화면에 연결. 테스트/캡처를 바탕으로 문제만 수정하고 필요한 회귀를 한 번 확인. 글꼴 변경으로 기존 게임 상태/동작·렌더러·카메라를 변경하지 않는다. UI-4의 레이아웃과 다른 팀 작업 제외. user-selected 브라우저 확대/OS larger text를 차단하지 말고 기존 문서 확대 및 작은 화면 상세 읽기 모드 유지. 새 전역 설정 메뉴를 만들 필요 없음; 필요한 접근성 개선은 별도 보고/검토.

## 7. 수락 기준 / 실제 스크린샷

대표 CSS viewport(실제 브라우저): 1920×1080, 1440×900, 1140×720, 844×390, 667×333, 390×844, 390×700(사용자 사진과 유사한 짧은 세로 후보, 실제 사진 viewport 단정 아님), 333×592. 기존 6개 matrix 활용하고 신규 390×700 중심 추가. 브라우저 zoom/큰 글자 125~150% 및 대표 200%는 핵심 대사/정비/설정의 전체 내용을 접근 가능한지 확인. viewport/DPR/zoom/UA/font fallback을 기록. 기기 실측이 없으면 Chromium emulation임을 명확히. 폰트가 로드된 실제 화면(document.fonts.ready, 실제 렌더·필요시 애니메이션 정착)에서 원본 크기 캡처, 스크린샷 확대/축소로 읽기 좋은 척 금지.

- 기예·장비·수련: 여섯 기존 viewport와 390×700에서 같은 인물/실제 값/동일 선택 전후, 일반 1인/4인 및 디버그 별도. 잠김/패시브/일반/비기/장착 변화/긴 설명/다른 캐릭터/많은 보유 장비/오류 등 기존 기능 검수의 대표 경로. 기초 단련 텍스트/디버그 select/기예 summary 끝의 잘림 금지. 모든 버튼과 수치/label의 baseline·여백 및 크기 위계, 클릭 영역≥44px 목표. 상태 변화 전후 고정 geometry ≤1 CSS px. 기존 테스트를 재사용하고 새로운 거대 QA 엔진/전 장 완주 불필요.
- 전 화면: 타이틀/로드, 프롤로그·엔딩 스틸컷, 일반 대사 큰 초상/컷신 자막/문서, 아군/적군 턴 단독 알림과 상시 HUD, 튜토리얼/전장 말풍선·피격/월드 labels, 휴식터, 여정첩, 허공터, 설정/일시정지/확인, 승패/성장/아이템 보상/상세 보고 및 오류의 대표 실제 화면. 모든 종류×모든 viewport의 중복 수백 장 강제 금지. 각 종류는 PC·모바일 세로·짧은 가로 중 대표 실제 구도에서 검수, 글자가 많은 스틸컷/대사/정비/설정은 3종 모두 확인. 실제 사건/저장 fixture를 구분하며 fixture로 실제 미술/재생 완료를 대체하지 않음. 접근할 수 없는 엔딩/후반 장은 안전한 기존 검수 경로 사용, 미확인 표시.
- computed font-size/line-height/font-family/font-weight 및 rect, overflow/scrollHeight/clientHeight, 텍스트 실제 line box/clip, contrast와 역할 표의 대응 기록. 11px 이하 텍스트 목록과 예외 이유. 크기/굵기 과잉, 한글 줄바꿈/말줄임이 중요한 정보를 잃게 하는지, 텍스트의 공간 활용, 아이콘/글자 비중, 글자간 간격/선명함을 실제 화면 눈으로 확인. 실제 app.lastError/crashShown, console.error/pageerror 및 기존 build·관련 최소 검사. 읽기 경로가 있는 고정 내부 scroll은 허용하되 사용자가 첫 화면에서 잘린 문장을 전체라고 오인하지 않도록. 이전 여백/고정 layout/선택/저장/체험/큰 초상/직접 클릭/지도 모달 계약 보호.

산출물: game/docs/topview/WORLD_3D_UI_TYPE_REPORT.ko.md(원천 SHA, 전체 텍스트 role mapping, 실제 수정 토큰 최종 표, 이전 수치와 실측, 예외/폰트/DPR/zoom, 정량·시각·기능 검수, 원격 브랜치·SHA), ui-type-evidence/ 실제 전후 원본과 대표 contact sheet, computed JSON/필요 최소 테스트. UI-3B 보고서에도 링크. 사용자가 직접 확인할 실행 경로는 기존 HONRO.html?ui=3b 유지. 실행 화면 캡처 없이 완료로 보고하지 않는다. 동일 pilot 브랜치에서 원격 push 후 사용자 검수, 3B2 전체 미술 확대/운영판 배포는 보류. 이번 명세 문서 자체는 구현 및 실제 스크린샷을 생성한 결과가 아니다.
