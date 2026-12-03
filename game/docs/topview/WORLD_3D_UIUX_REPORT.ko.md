# 혼로 Full 3D UI-1 · 구현과 인계

기준 `origin/master` `9e2936ba9f5fde3471fa9ad13782375ed22c17e5`. 통합 후보는 `codex/world-3d-ui1`이다. [실행 명세](WORLD_3D_UIUX_PLAN.ko.md) · [취향서](../taste/HONRO_TASTE_BIBLE.md) · [여정 동작](../REST_JOURNEY.md)

## 1. 시안과 HUD

- 기본 주소와 검토판의 `topview/src/boot.mjs`가 기존 스타일, Tiled 전장 패킷, 엔진, `install.mjs`, 공용 App 순서로 읽는다. UI-1은 Full 3D에만 마지막 스타일과 표시용 모듈을 연결한다. 기존 battle mount가 만든 버튼 DOM과 입력 이벤트, HUD 수치와 승인 초상·아이콘을 재사용한다. UI-1의 표시용 관찰자는 기존 캔버스의 실제 크기와 덱 외곽만 읽는다.
- 기준 연목의 1440×900, 844×390, 390×844를 포함한 가로·세로 캡처를 먼저 확보했다. 같은 연목에서 A 고청동 프레임, B 밝은 한지 면과 주사, C 어두운 무장식 면을 비교했다. A는 HUD를 화면 가운데 묶으면서 전술 화면과 구분됐다. B의 밝은 면은 야외 지형보다 먼저 보였다. C는 슬롯과 자원이 시각상 더 평평했다. A를 전투에, B의 한지 명도와 인장을 대사·여정에, C의 얇은 경계를 설정에 사용했다.
- 레퍼런스의 적용 범위는 Diablo의 세계관 안에서 보이는 HUD, Diablo Immortal의 양손 배치, Hades의 초상과 화자 위계, Into the Breach의 선택형 상세다. Game UI Database와 Blizzard 직접 조회는 Cloud 프록시 CONNECT 403으로 막혔다. 이번 비교는 저장소의 실제 운영 캡처와 취향서, 원본 연목 위에 그린 자체 시안을 기준으로 했다.
- 독자 저작 SVG 3개 `topview/assets/ui/{iron-frame,charge-collar,seal}.svg`의 벡터 원천을 함께 둔다. 외부 UI 도안, 초상 및 아이콘을 이식하지 않았다. 초상·기예·음악·제목 글자는 기존 혼로 자산과 권리 계약을 따른다.
- 콘솔은 활성 동행 초상·체력/기력/이동도, 4개 기존 슬롯, 저장된 이전 충전과 실시간 충전륜을 묶는다. 파티 칩의 이름, 초상, 체력 및 행동 완료/전투불능 표시는 실제 배우 상태다. 조준/방어·발사 배치는 상태가 변해도 고정된다. PC에서는 마우스/키보드가 가능한 경우 가상 패드만 접고 바람은 계속 표시한다. 좁은 세로·가로에서 최소 44px의 핵심 터치 영역을 확보한다.
- 보이는 전장은 조작부 밑까지 이어지며 렌더러·미니맵·피킹은 기존의 실제 캔버스 크기를 쓴다. 덱 뒤에 가려진 목적지는 기존 월드 위치를 유지하고 화면의 방향 안내만 덱 앞에 그린다.

## 2. 공통 화면과 진행

- 타이틀의 그림·한자 로고·첫 오디오·분기, 주막의 환경·동행·모닥불, 여정첩의 지도·장 선택과 제스처를 유지한다. 모닥불 능력치가 모바일에서 접히며 기존 장비·기예 탭, 기예 미리보기와 확정·취소로 이어진다. 허공터는 네 동행의 실제 준비 UI를 유지하고 좁은 화면에서 선택한 기예의 상세로 바로 이동한다.
- 기존 대화의 본문·화자·앞뒤/넘기기와 전장 반응을 같은 톤으로 조정했다. 일시정지·설정·결과에서는 내용과 버튼을 구분한다. 첫 프롤로그가 종료되면 쉼터에 입력을 막지 않는 제1막 표제가 잠시 나타난다. 쉼터·여정첩·전장 진입의 160ms 페이드는 동작 줄이기와 비활성 탭의 상태를 따른다. 이후 막의 제목과 음악·장면 진행을 기존 캠페인 연출에 맡긴다.
- 상황별 안내는 실제 보행 거리 증가, 조준 전환, 내 편 발사 횟수, 카메라 회전 및 상호작용으로 완료를 판정한다. `설정 → 플레이`에서 안내를 끄거나 다시 표시할 수 있다. 안내를 다시 켜면 당시 발사 횟수를 기준으로 잡아 새 입력을 기다린다. 안내 기록은 별도 UI 전용 브라우저 키에 쓴다. 캠페인/허공터 저장의 데이터와 버전은 기존 그대로다.
- MAP 인계 계약은 `HonroTopview.presentation.setCinematic(app, {speaker, line, previous, next, skip})`와 종료 시 `setCinematic(app, null)`이다. 필요한 버튼 콜백만 넘긴다. 짧은 자막·HUD 가시성·포커스를 맡으며, `reducedMotion()`로 사용자 기본 설정을 읽을 수 있다. 발사/턴의 잠금과 복귀·카메라·타임라인·이벤트/저장 책임은 기존 런타임과 향후 장별 연출에 둔다.

## 3. 집중 검수

### 실제 렌더

동일한 연목 진입 위치와 기본 렌즈에서 비교했다. 새 콘솔 뒤까지 캔버스가 이어지므로 보이는 화면 영역과 투영 중심의 픽셀 위치에는 차이가 난다. 지형·앱 카메라의 기본 월드 파라미터는 기존 값을 쓴다. [8개 레이아웃의 크기와 콘솔 좌표](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui1-evidence/hud-viewports.json)

| 화면 | 기준 화면 | UI-1 | 시안 |
|---|---|---|---|
| PC 1440×900 | [이전](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui1-evidence/desktop-before.jpg) | [이후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui1-evidence/desktop-after.jpg) | [A/B/C](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui1-evidence/tone-desktop.jpg) |
| 터치 844×390 | [이전](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui1-evidence/wide-touch-before.jpg) | [이후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui1-evidence/wide-touch-after.jpg) | |
| 터치 390×844 | [이전](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui1-evidence/portrait-before.jpg) | [이후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui1-evidence/portrait-after.jpg) | [A/B/C](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui1-evidence/tone-portrait.jpg) |

- 실제 첫 진입과 전투 입력의 시간 순서가 있는 세로 화면. [타이틀에서 전투까지](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui1-evidence/portrait-entry-sequence.jpg) · [첫 쉼터의 제1막 표제](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui1-evidence/narrow-act-title.jpg) · [이동·조준·충전·발사·다음 턴](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui1-evidence/portrait-combat-sequence.jpg)
- 실제 준비·대화·메뉴. [모닥불](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui1-evidence/portrait-camp.jpg) · [기예 미리보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui1-evidence/portrait-skill.jpg) · [장비 비교](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui1-evidence/portrait-equipment.jpg) · [여정첩](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui1-evidence/portrait-journey.jpg) · [전장 대화](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui1-evidence/portrait-dialogue.jpg) · [일시정지](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui1-evidence/portrait-pause.jpg)
- 공통 결과와 시네마틱 연결은 실제 게임의 표시용 검수 상태를 만들어 확인했다. 승리 정산 요약에서 기존 상세 보고서로 들어가고, 별도 실패 화면과 자막의 건너뛰기 및 HUD 복귀를 확인했다. [승리 요약](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui1-evidence/result-victory-fixture.jpg) · [정산 상세](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui1-evidence/result-detail-fixture.jpg) · [정산 로그](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui1-evidence/result-fixture.json) · [실패 결과](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui1-evidence/portrait-result-fixture.jpg) · [자막과 건너뛰기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui1-evidence/portrait-subtitle-fixture.jpg)

### 실제 입력과 상태

- PC의 키보드 이동 및 우클릭, 터치 가상 패드 이동, 두 손가락 회전 뒤 대상 피킹을 확인했다. 각각 평사를 놓았을 때 두 검사 모두 예상 착점, HUD가 마지막으로 표시한 XYZ 및 실제 최초 피격 좌표가 일치했다. 첫 대상의 HP는 각각 1로 감소했다. [PC 명중](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui1-evidence/desktop-hit.jpg) · [PC 입력 로그](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui1-evidence/desktop-hit.json) · [가로 터치 명중](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui1-evidence/landscape-hit.jpg) · [가로 터치 입력 로그](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui1-evidence/landscape-hit.json)
- 허공터에서 실제 3D 표적 18개, 평사 명중, 기예 미리보기, 캠페인 프로필 분리를 확인했다. PC에서는 네 동행 교체, 기예 84개 열람, 경지·패시브 적용과 이전 XYZ 비행 저장 재개를 확인했다. [터치 허공터](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui1-evidence/practice-touch-arena.jpg) · [터치 충전](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui1-evidence/practice-touch-charge.jpg) · [터치 검수](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui1-evidence/practice-touch.json) · [PC 검수](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui1-evidence/practice-desktop.json)
- 검수에서 발견한 사항을 반영했다. PC에서는 이동 패드를 숨겨 전장을 확보했고, 좁은 세로에서는 동행 능력치를 펼침 메뉴로 이동하고 장비 획득 알림이 탭을 가리지 않게 했다. 전투에서는 이름·체력과 행동 여부를 작은 칩에서 구분했다. 프롤로그를 길게 눌러 넘긴 뒤 손을 뗄 때 뒤쪽 쉼터 버튼이 함께 눌리는 문제와 저장 재개에서 이전 발사 때문에 재학습이 생략되는 문제를 수정했다.
- 별도 Full 3D 연목 검토판에서 화면을 390×844 → 844×390 → 390×844로 바꾼 뒤 실제 카메라 캔버스, 설오 피킹, 현행 조준각과 저장 키가 일치했다. `?view=xy`의 분리 진입도 확인했다. [화면 회전과 분리 경로](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui1-evidence/review-resize.json) · [검토판을 다시 세운 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui1-evidence/review-resized-portrait.jpg)
- 333×592에서 신규 진입, 모닥불 기예·장비 비교와 장착·해제, 여정첩 복귀, 이동·조준·충전 취소·실발사·다음 턴, 저장 재개, 일시정지와 조작 안내 다시 배우기를 확인했다. 같은 전장에서 길어진 목표, 4인 파티와 장착 슬롯 4칸을 표시하는 검수 상태를 만들어 8개 항목 모두 44px 이상의 터치 영역을 확인했다. 전장 알림은 조준·방어 위에서 벗어나도록 수정하고 같은 너비에서 재검수했다. [터치 입력 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui1-evidence/ui-review-narrow.json) · [설정](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui1-evidence/narrow-settings.jpg) · [4인·알림 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui1-evidence/narrow-full-party-fixture.jpg) · [영역 실측](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui1-evidence/narrow-notice-bounds.json)
- 1440×900에서 동일 경로에 키보드 이동과 `Z` 조준, 포커스 상실 충전 취소를 사용해 발사·아군 다음 턴·저장 재개까지 확인했다. 표준 빌드, TypeScript 검사와 집중 회귀 검사 9건이 통과했다. [PC 입력 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui1-evidence/ui-review-desktop.json)

### 재현

저장소 루트에서 표준 빌드와 정적 서버를 실행한다. Playwright가 설치된 Python과 Chromium을 사용한다. 기본 Chromium 경로는 `/usr/bin/chromium`이며 환경 변수 `CHROMIUM`으로 선택한다.

```sh
npm run build
npm --prefix game run typecheck
python -m http.server 39401
```

```sh
python topview/tests/ui1_review.py --base http://127.0.0.1:39401/ --view desktop --out /tmp/honro-ui1-ui
python topview/tests/ui1_review.py --base http://127.0.0.1:39401/ --view narrow --out /tmp/honro-ui1-ui
python topview/tests/play_chapter.py --base http://127.0.0.1:39401/HONRO.html --entry-only --out /tmp/honro-ui1-shot
python topview/tests/play_chapter.py --base http://127.0.0.1:39401/HONRO.html --entry-only --mobile --orbit --charge-frame-ms 160 --out /tmp/honro-ui1-shot
python topview/tests/m35_practice.py --base http://127.0.0.1:39401/ --out /tmp/honro-ui1-practice-pc
python topview/tests/m35_practice.py --base http://127.0.0.1:39401/ --mobile --out /tmp/honro-ui1-practice-touch
node --test topview/tests/world3d-vfx-contract.test.mjs topview/tests/world3d-ballistics.test.mjs topview/tests/map3-pilot.test.mjs
```

## 4. 통합 인계

- 이 브랜치의 런타임 수정은 `topview/src/boot.mjs`, `topview/src/ui-shell.mjs`, `topview/src/field-signals.mjs`, `topview/ui.css`와 정적 SVG 세 개다. `1bbda5250411e61133ec28e30933644bb136cd2b`가 공통 UI와 아트의 첫 체크포인트다. 최신 브랜치에는 온보딩 수정과 재현 코드, 실제 검수 화면이 이어진다. 인계 시점 원격 master `53e490988b918ba17a1dbade28832a722732d01f`의 추가 변경은 VFX 문서다. 통합 담당자는 공용 `configure(App)`를 만지는 다른 변경을 묶을 때 기존 install 뒤, native main 앞 연결 순서를 확인한다. [원격 브랜치](https://github.com/sys8994/honro/tree/codex/world-3d-ui1)
- Cloud Chromium 마우스·키보드와 터치 에뮬레이션으로 검증했다. iOS/Android 실기, 노치 및 실제 브라우저 바/키보드, 운영 환경의 입력 지연, 전 장 승리 및 막간 결과 재생은 미검증이다. 새 공통 자막의 장별 사용 및 운영 배포는 메인 통합에서 진행한다.
