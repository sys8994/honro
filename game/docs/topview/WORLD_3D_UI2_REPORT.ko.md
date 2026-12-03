# 혼로 UI-2 · 전투 콘솔과 3D 쉼터

작업 브랜치는 `codex/world-3d-ui1`이다. 운영에 반영된 UI-1과 VFX-5를 포함하는 master `c63505586298090821a4843bc46d8e35a5962a54`를 출발점으로 삼았다. [UI-1 보고서](WORLD_3D_UIUX_REPORT.ko.md)

## 전투 화면

활성 동행의 이름과 초상은 파티 칩에 한 번만 보인다. 활성 동행의 체력·기력·이동도는 얇은 바에 수치와 함께 표시한다. 나머지 동행의 체력은 각 칩의 하단에 표시하고 행동 완료와 전투불능을 구분한다. 이동 패드는 왼쪽, 조준·방어와 발사는 오른쪽에 계속 놓인다. 충전륜은 실시간 채움과 이전 발사 수치만 남겼다. 안내는 콘솔 위에 떠서 콘솔 높이에 영향을 주지 않는다.

같은 연목 진입 좌표, 카메라, 표시 배율과 4인·4슬롯 준비 상태로 비교했다. 연목 신규 프로필은 설오만 참가하므로 4인 검수는 격리된 Chromium에 세 동행을 배치한 표시용 상태다. 실제 UI의 터치 좌표를 측정했다.

| 화면 | UI-1 높이 | UI-2 높이 | 화면 높이 비율 | 캡처 |
| --- | ---: | ---: | --- | --- |
| 세로 390×844 | 261.5px | 109px | 31.0% → 12.9% | [이전](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui2-evidence/portrait-before.jpg) · [이후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui2-evidence/portrait-after.jpg) |
| 짧은 가로 667×333 | 166.5px | 93px | 50.0% → 27.9% | [이전](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui2-evidence/short-before.jpg) · [이후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui2-evidence/short-after.jpg) |
| 좁은 세로 333×592 | 257.5px | 109px | 43.5% → 18.4% | [이전](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui2-evidence/narrow-before.jpg) · [이후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui2-evidence/narrow-after.jpg) |

세 화면의 파티·기예·이동·조준·방어·발사와 상태 버튼은 모두 44px 이상의 터치 영역이었다. 활성 버튼의 중심은 안내가 보이는 상태에서도 조작할 수 있었다. 높이가 줄면서 전장 하단에 각각 152.5px, 73.5px, 148.5px의 시야가 돌아왔다. 투영과 피킹은 화면 전체 크기의 기존 전투 캔버스를 사용한다. [터치 영역 및 콘솔 실측](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui2-evidence/hud-measurements.json)

짧은 가로에서 두 손가락으로 카메라를 51.84° 돌리고 이동 패드, 적 정보, 정지 조준, 충전과 발사를 실제 터치 입력으로 확인했다. 평사의 화면 예상 착점과 실제 피격점의 XYZ가 일치했고 적 체력이 감소했다. [실발사 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui2-evidence/short-live-hit.jpg) · [입력과 피격 좌표](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui2-evidence/short-live-input.json)

## 고개 아래 주막

1막에 공용으로 쓰는 3D 쉼터 한 종이다. 기존 주막·소나무·돌·장작 GLB와 네 동행의 스킨·대기 클립을 재사용한다. 관찰 카메라는 화면 비율에 맞춰 고정 구도를 잡는다. 담허는 통나무에 앉고, 동행은 시선을 움직이거나 클릭하면 고개를 돌린다. 모닥불의 작은 불꽃과 불티, 따뜻한 점광원으로 밤의 인물과 땅을 읽히게 했다. 캠페인에서 실제 배치 가능한 동행만 표시하며 기존 선택 대사를 재사용한다.

모닥불을 선택하면 같은 3D 장면을 바라보며 기존 장비·기예 패널을 연다. PC에서는 오른쪽에 패널을 띄우고 세로에서는 장면 아래에 독립 스크롤 패널을 둔다. 여정첩·허공터·출정은 기존 명령과 저장 경로를 사용한다. 쉼터의 입력과 화면은 관찰과 상호작용에 집중한다. 적용 경로는 1막 Full 3D다. [4인 조형 검수](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui2-evidence/rest-four-actors.jpg) · [PC 정비 레이어](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui2-evidence/camp-desktop.jpg)

| 화면 | UI-1 | UI-2 |
| --- | --- | --- |
| 쉼터 | [이전](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui2-evidence/rest-before.jpg) | [이후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui2-evidence/portrait-rest.jpg) |
| 설오에게 말 걸기 | [이전](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui2-evidence/talk-before.jpg) | [이후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui2-evidence/portrait-talk.jpg) |
| 모닥불 정비 | [이전](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui2-evidence/camp-before.jpg) | [이후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui2-evidence/portrait-camp.jpg) |
| 여정첩 | [이전](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui2-evidence/journey-before.jpg) | [이후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui2-evidence/portrait-journey.jpg) |
| 설정 | [이전](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui2-evidence/settings-before.jpg) | [이후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui2-evidence/portrait-settings.jpg) |
| 전투 결과 | [이전](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui2-evidence/result-before.jpg) | [이후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui2-evidence/portrait-result.jpg) |

## 시스템 표기와 프레임

도입 표제를 `1막`으로 표기한다. 막·장·여정·결과·설정은 숫자와 한글을 사용하고, 기존 로고는 유지한다. 결과창 인장은 불꽃 문양, 고유 장비는 별 문양, 장비 등급은 아라비아 숫자를 쓴다. 길이에 따라 같은 SVG가 늘어나던 테두리를 설정·대사·결과·정비 창에서 두께가 일정한 프레임으로 바꿨다.

## 기예 미리보기 오류

이전 UI-1 원격 커밋 `a3805b6f5`에서 당시 스크린샷의 오류를 재현했다. 기예 상세의 레거시 미리보기에서 `TypeError: this.terrainSkirt is not a function`이 발생했고, 장비 상세로 이동한 뒤에도 예외 기록이 남아 있었다. `App.frame`이 예외를 잡기 때문에 `pageerror`만 검사하면 놓친다. 탑뷰 번들에 정식 게임 빌드와 같은 순서로 `art-dark`와 `terrain-skirt`를 추가했다. [오류 당시 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui2-evidence/skill-before.jpg) · [이전 런타임 예외](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui2-evidence/preview-error-ui1.json)

새 빌드에서 장비 상세·장착·해제, 평사의 기본 3D 미리보기와 레거시 경로의 실제 재생을 확인했다. 전체 UI 검수에서 `HonroApp.lastError`는 `null`, `crashShown`은 `false`, 콘솔 오류와 `pageerror`는 0건이었다. [장비](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui2-evidence/portrait-equipment.jpg) · [3D 미리보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui2-evidence/portrait-skill.jpg) · [레거시 미리보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui2-evidence/portrait-legacy-preview.jpg) · [검수 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui2-evidence/portrait-flow.json)

### 운영 경로의 3D 미리보기

일반 기예와 기존에 이행한 패시브 4개는 연목의 XYZ 전투를 재생한다. 나머지 패시브 16개는 적용 전후 비교에 쓰던 계산과 관측값을 공용 3D 렌더러에 연결했다. 실제 카메라에서 인물·표적·투사체 메시와 리깅 모션을 그린다. 3D 초기화가 실패하면 패널에 오류를 표시한다. 지도 요청에 404를 주입해 오류 표시를 확인했고, 같은 기예를 다시 열어 3D 재생을 확인했다. 별도 `?view=xy`는 이전 판정과 화면을 비교하는 경로다.

패시브 20개와 일반 기예 4개의 실제 모델 재생을 확인했다. 연속 시위는 후속 화살, 도약 패시브는 발점 상승, 잔부는 설치까지 확인했다. [평사](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui2-evidence/preview-A01.jpg) · [연속 시위](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui2-evidence/preview-AP01.jpg) · [도약 패시브](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui2-evidence/preview-SP03.jpg) · [잔부](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui2-evidence/preview-OP01.jpg) · [검수 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/ui2-evidence/portrait-previews.json)

## 재현

```sh
npm run build
npm --prefix game run typecheck
python -m http.server 39401
```

```sh
python topview/tests/ui2_review.py --base http://127.0.0.1:39401/ --view portrait --out /tmp/honro-ui2
python topview/tests/ui2_review.py --base http://127.0.0.1:39401/ --view portrait --layout --out /tmp/honro-ui2
python topview/tests/ui2_review.py --base http://127.0.0.1:39401/ --view short --layout --out /tmp/honro-ui2
python topview/tests/ui2_review.py --base http://127.0.0.1:39401/ --view narrow --layout --out /tmp/honro-ui2
python topview/tests/ui2_review.py --base http://127.0.0.1:39401/ --previews --out /tmp/honro-ui2
python topview/tests/play_chapter.py --base http://127.0.0.1:39401/HONRO.html --entry-only --mobile --orbit --charge-frame-ms 160 --viewport 667x333 --out /tmp/honro-ui2-touch
```

Full 3D 빌드, TypeScript 검사, VFX-5 및 XYZ 탄도 관련 검사 7건을 통과했다. 별도 Workshop 재생성은 기준 master에도 있는 51장 엔진 해시 검사에서 중단됐다. Chromium 터치 에뮬레이션으로 확인했으며 iOS·Android 실기와 실제 GPU 성능은 미검증이다. 전투 결과 비교에는 동일한 패배 상태를 주입해 게임의 실제 결과창을 열었다. 장별 완주는 검수 범위에서 제외했다.
