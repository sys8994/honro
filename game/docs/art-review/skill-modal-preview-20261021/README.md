# 상세 모달 및 84개 기예 시연 검수

현재 결과는 **직접 검수 84/84, 주요 효과 확인 84, 부분 확인 0, 미검수 0, 현재 실패 0**이다. 기본기 4 + 사용 기예 60 + 상시 기예 20을 개별 원본 크기로 확인했다. 모든 부가 조건·경지·수치 변형까지 시각 검증했다는 뜻은 아니며 [visual-review.json](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/art-review/skill-modal-preview-20261021/visual-review.json)에 스킬별 근거와 한계를 적었다. 자동 기능 판정과 직접 시각 판정은 별도로 기록한다.

부모 검토 후 최신 master `ee73add5`에 스킬 브랜치만 통합하고 원본에서 재빌드했다. 2장·12장 브랜치는 포함하지 않았다. 통합 소스의 선택 검사 결과는 [integration/summary.json](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/art-review/skill-modal-preview-20261021/integration/summary.json)에 있다. 원격 push·Pages 배포 결과는 최종 인계 보고를 따른다.

## 최종 A13 보완

고지의 표적을 단순히 맞히던 장면은 추적·낙하를 충분히 보여주지 못했다. 이전 `28e309be`에서 partial로 기록한 A13은 격리 시연의 발사 입력만 **65도·힘 0.55**로 바꿨다. 전투 엔진·스킬 수치·카메라·이미지·저장·다른 스킬은 바꾸지 않았다.

- 경지 1/8 × 1280/360px의 4장면에서 시작→최고점→유도 중→낙하→명중→결과를 각각 촬영하고 직접 열었다. 원래 발판에 접지된 표적에 실제 피해 49/84가 발생한다.
- 실제 `e.steer` 원함수를 한 번 호출한 입력/반환 벡터를 테스트에서 관찰했다. 누적 유도 방향 보정은 46.66°/75.89°, 관찰한 최고점 이후 낙하는 291.05/281.17이다. 원함수 반환값·좌표·명중 결과를 수정하지 않았다.
- 프로필·localStorage 불변, 실제 지면 접지, 선택 A13 한 번만 발사, 헤더와 본문 분리, 항상 보이는 44px급 X 검사 통과. pageerror 0. [4실행 결과 및 실제 경로/벡터](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/art-review/skill-modal-preview-20261021/a13-homing/checks.json), [실행 로그](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/art-review/skill-modal-preview-20261021/a13-homing/browser.log), [빌드 로그](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/art-review/skill-modal-preview-20261021/a13-homing/build.log).
- 높은 탄도에서 화살은 작으므로 단일 정지화면만으로 유도를 단정하지 않는다. 연속 핵심 프레임과 실제 벡터 관찰을 함께 제공한다. 벽 차단·이동 표적·모든 경지의 수치 비교는 이번 선택 검사 범위가 아니다.

| 장면 | 데스크톱 | 360px |
|---|---|---|
| 경지1 최고점 | [캡처](https://github.com/sys8994/honro/blob/762c52657b722a9726f63bcc1bab984b682f7406/game/docs/art-review/skill-modal-preview-20261021/a13-homing/A13-r1-1280-apex.png) | [캡처](https://github.com/sys8994/honro/blob/762c52657b722a9726f63bcc1bab984b682f7406/game/docs/art-review/skill-modal-preview-20261021/a13-homing/A13-r1-360-apex.png) |
| 경지1 유도 중 | [캡처](https://github.com/sys8994/honro/blob/762c52657b722a9726f63bcc1bab984b682f7406/game/docs/art-review/skill-modal-preview-20261021/a13-homing/A13-r1-1280-steering.png) | [캡처](https://github.com/sys8994/honro/blob/762c52657b722a9726f63bcc1bab984b682f7406/game/docs/art-review/skill-modal-preview-20261021/a13-homing/A13-r1-360-steering.png) |
| 경지1 낙하 | [캡처](https://github.com/sys8994/honro/blob/762c52657b722a9726f63bcc1bab984b682f7406/game/docs/art-review/skill-modal-preview-20261021/a13-homing/A13-r1-1280-descent.png) | [캡처](https://github.com/sys8994/honro/blob/762c52657b722a9726f63bcc1bab984b682f7406/game/docs/art-review/skill-modal-preview-20261021/a13-homing/A13-r1-360-descent.png) |
| 경지1 명중 | [캡처](https://github.com/sys8994/honro/blob/762c52657b722a9726f63bcc1bab984b682f7406/game/docs/art-review/skill-modal-preview-20261021/a13-homing/A13-r1-1280-hit.png) | [캡처](https://github.com/sys8994/honro/blob/762c52657b722a9726f63bcc1bab984b682f7406/game/docs/art-review/skill-modal-preview-20261021/a13-homing/A13-r1-360-hit.png) |
| 경지8 낙하 | [캡처](https://github.com/sys8994/honro/blob/762c52657b722a9726f63bcc1bab984b682f7406/game/docs/art-review/skill-modal-preview-20261021/a13-homing/A13-r8-1280-descent.png) | [캡처](https://github.com/sys8994/honro/blob/762c52657b722a9726f63bcc1bab984b682f7406/game/docs/art-review/skill-modal-preview-20261021/a13-homing/A13-r8-360-descent.png) |
| 경지8 명중 | [캡처](https://github.com/sys8994/honro/blob/762c52657b722a9726f63bcc1bab984b682f7406/game/docs/art-review/skill-modal-preview-20261021/a13-homing/A13-r8-1280-hit.png) | [캡처](https://github.com/sys8994/honro/blob/762c52657b722a9726f63bcc1bab984b682f7406/game/docs/art-review/skill-modal-preview-20261021/a13-homing/A13-r8-360-hit.png) |
| 최종 모달 | [캡처](https://github.com/sys8994/honro/blob/762c52657b722a9726f63bcc1bab984b682f7406/game/docs/art-review/skill-modal-preview-20261021/a13-homing/A13-r8-1280-modal.png) | [캡처](https://github.com/sys8994/honro/blob/762c52657b722a9726f63bcc1bab984b682f7406/game/docs/art-review/skill-modal-preview-20261021/a13-homing/A13-r8-360-modal.png) |

전체 84개나 장시간 회귀는 반복하지 않았다. 이번 실행은 A13 경지1/8과 해당 모달만 확인했다.

## 모달과 시연 변경

모달은 하나의 연속된 테두리·배경·clipping 안에 비스크롤 헤더와 별도 overflow 본문을 둔다. 제목·X·SP 바·장착/회수/강화가 헤더에 있고 본문이 뒤로 들어가지 않는다. 원래 4계열 목록과 SP 바는 보존했다. 증감/장착 뒤 본문 위치와 시연도 보존한다.

각 스킬의 코드상 효과·조건·입력 정책을 [84개 계약](https://github.com/sys8994/honro/blob/44424c083cd3664c15bc21e29cffa67f4ff52626/game/docs/SKILL_PREVIEW_SCENARIOS.md)에 매핑했다. 지상 표적은 실제 floor/platform을, 공중 표적은 실제 bat 종류를 쓴다. 모든 발사·명중·회복·소환·패시브는 실엔진에서 발생하며 실제 프로필과 분리된 복제 시연이다.

- 전로시는 실제 추가 입력으로 한 번만 꺾고 전후 실제 궤적과 명중을 보인다. 목재 관통/파괴, 비행 산개, 귀환, 최고점 분열, 밀기·끌기, 공전 검기 등은 해당 조건을 둔다.
- 도형 4종의 원래 캡처는 생성 직후 투명도 0 시점을 잡았다. 도형을 바꾸지 않고 실제 가시 프레임에 촬영했다. 번개·후속 폭발·짧은 추적탄도 해당 시점만 추가 촬영했다.
- 실제 자원·준비/소비·방호·약화·동행 자동조준 가능 여부·포획 피해 전달·분담·소멸 회수량을 관찰줄에 표시한다. 패시브는 동일한 미습득 실엔진과 비교한다.
- 잔부는 실제로 생성되어도 게임 런타임 renderer에 그리는 코드가 없었다. 실제 `occultTraps`의 좌표·남은 턴을 표시하고 발동/만료 후 사라지게 했다. 1280/360px에서 부적 픽셀 153/72와 실제 밟기·주박을 별도로 확인했다.
- 지박부의 저HP 시연은 부적 폭발 도중 생긴 아군 지박령까지 맞는 기존 엔진 동작을 드러냈다. 전투 규칙은 바꾸지 않고 부적 적용→실제 후속탄 처치 순서의 중립 내성 표적을 쓴다. 만혼귀결은 선행 반향령을 제거하고 선택 기예만으로 흩어짐→귀결을 보인다.

## 검수 근거와 중간 기록

- [스킬별 직접 확인과 한계](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/art-review/skill-modal-preview-20261021/visual-review.json), [원본 크기 갤러리](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/art-review/skill-modal-preview-20261021/index.html), [현재 소스 해시](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/art-review/skill-modal-preview-20261021/sources.json).
- 초기 실엔진 168실행(성장 기예 경지1/8, 무료 기본기는 경지1 고정)과 Chromium 168실행(1280/360px)은 [core.json](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/art-review/skill-modal-preview-20261021/audit/core.json), [browser.json](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/art-review/skill-modal-preview-20261021/audit/browser.json)에 있다. 이후 변경은 관련 스킬만 재검사했으며 초기 전체 결과를 최신 전체 재실행으로 표기하지 않는다.
- 기존 시작·핵심·결과 252장 + 모바일 결과 84장, 총336개 원본을 스킬별로 직접 열었다. 보완 장면은 `geometry-visible/`, `archer-focused/`, `mage-focused/`, `sword-focused/`, `occult-focused/`, `a13-homing/`에 있다.
- 초기 모달 DOM/스크롤/상태 31개와 저장/탭/증감/장착 회귀 139개는 [모달 결과](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/art-review/skill-modal-preview-20261021/final-ui/checks.json), [저장/탭 결과](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/art-review/skill-modal-preview-20261021/final-ui/save-and-tabs.json)에 보존했다. 360/390/1280 및 844×390, 시작/중간/끝 스크롤, 긴 제목, 44px 버튼, safe area, 0/잠금/최대/SP소진을 확인했다.
- 궁수 `e04c27f0`, 도사 `57ca5c08`, 검객 `3623bdcc`, 소단 `28e309be` 순으로 개별 검수 단위를 커밋·푸시했다. 도형4개만 확인한 시점, A13 부분 확인 시점은 중간 상태였으며 현재 미확인 수로 사용하지 않는다.
- 중간 실패를 삭제하지 않았다. OP04의 저레벨 기력 부족/최종 현재MP 비교, O12의 늦은 캡처, O16의 이전 시연 배치 등은 원본 보고서에 남아 있다. 수정 뒤 선택15종×2폭의 최신 결과는 [occult-focused/latest-checks.json](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/art-review/skill-modal-preview-20261021/occult-focused/latest-checks.json)이다. A13의 이전 조준 탐색도 `archer-focused/A13-aim-probe-pending.json`에 역사 기록으로 보존한다.

## 보존 범위와 한계

스킬 밸런스·효과·투자·성장·저장·인트로/BGM·캠페인 지형·이미지는 변경하지 않았다. 시연의 초기 HP·위치·자원과 입력 정책은 해당 효과를 실제로 발동시키도록 정한다. 각 스킬의 주요 작용을 확인한 것이며 모든 부가 조건·캐릭터 조합·캠페인 지형·확률 분포까지 검증한 것은 아니다. 작은 발사체·소환령과 밀집 피해 숫자에는 판독 한계가 있어 스킬별 기록에 명시했다.

실제 휴대폰 하드웨어가 아닌 Chromium viewport/터치 및 safe-area 에뮬레이션이다. 기존 23장 성장 저장 fixture 실패는 이전 master에서도 재현된 별도 이슈이며 해당 테스트/판정을 변경하거나 완화하지 않았다. master 통합 소스의 로컬 실행 검증을 마쳤다. 공개 Pages 접근 여부와 배포 실행 결과는 로컬 검증과 구분하여 최종 인계한다.

## master 통합 소스 검수

통합 소스 `395075159b48ae83fc1c4a835b637a957481a169`에서 재빌드 후 모달31항목, A13 경지1/8×2폭 4장면, 전로시·지박부·만혼귀결×2폭 6장면, SP증감/환불·장착·닫기·저장재진입11항목을 확인했다. 전체84개나 무관한 장 검사는 반복하지 않았다. 새 저장 검사 최초 실행은 ui-bridge의 equip-prompt→equip 변환을 따르지 않은 선택자 때문에 멈췄으며 선택자를 수정한 뒤 통과했다. 제품 결함이나 저장 실패로 분류하지 않는다.

최종 실제 PNG: [360px 모달 끝](https://github.com/sys8994/honro/blob/762c52657b722a9726f63bcc1bab984b682f7406/game/docs/art-review/skill-modal-preview-20261021/integration/modal-360-end.png), [데스크톱 모달 끝](https://github.com/sys8994/honro/blob/762c52657b722a9726f63bcc1bab984b682f7406/game/docs/art-review/skill-modal-preview-20261021/integration/modal-1280-end.png), [A13 모바일 모달](https://github.com/sys8994/honro/blob/762c52657b722a9726f63bcc1bab984b682f7406/game/docs/art-review/skill-modal-preview-20261021/a13-homing/A13-r8-360-modal.png), [A13 낙하](https://github.com/sys8994/honro/blob/762c52657b722a9726f63bcc1bab984b682f7406/game/docs/art-review/skill-modal-preview-20261021/a13-homing/A13-r8-360-descent.png), [A13 명중](https://github.com/sys8994/honro/blob/762c52657b722a9726f63bcc1bab984b682f7406/game/docs/art-review/skill-modal-preview-20261021/a13-homing/A13-r8-360-hit.png), [전로시](https://github.com/sys8994/honro/blob/762c52657b722a9726f63bcc1bab984b682f7406/game/docs/art-review/skill-modal-preview-20261021/integration/A09-360-core.png), [지박부](https://github.com/sys8994/honro/blob/762c52657b722a9726f63bcc1bab984b682f7406/game/docs/art-review/skill-modal-preview-20261021/integration/O10-360-core.png), [만혼귀결](https://github.com/sys8994/honro/blob/762c52657b722a9726f63bcc1bab984b682f7406/game/docs/art-review/skill-modal-preview-20261021/integration/O16-360-core.png). 모두 직접 열어 확인했으며 실제 기기 대신 Chromium이다.
