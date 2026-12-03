# 연목 고갯길 탑뷰 검증 기록

## 원형 패드, 이동도와 스마트 센터뷰

1장에서 일반 타이틀과 오프닝으로 들어가 터치와 데스크톱으로 각각 정산하고 2장에 진입했다. 빈 지면과 적을 터치할 때 설오의 위치·조준각·이동도는 유지됐다. 터치로 적 정보를 열고, 패드를 잠가 제자리 조준한 뒤 발사 버튼을 놓아 화면에 예상된 적을 맞혔다. 10장에서는 설오에서 담허로 몸을 직접 눌러 교대했다. 선택 당시 파티의 위치와 이동도는 그대로였다. PC에서는 우클릭 이동, 필드·미니맵 드래그, Shift 조준을 확인했다. [실측 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/field-input-camera.json)

설오의 한 턴 이동도 1,100은 HUD에서 110으로 보인다. 저장·장비의 기존 단위당 실제 보행 거리가 1에서 1.5로 늘어, HUD 1점으로 월드 거리 15를 걷는다. 시뮬레이션의 실제 경로 길이와 소모량을 비교했다. 기존 적·비조작 동맹의 턴 예산은 유지했다.

2장의 모바일 대사 아홉 컷에서 원본 대사 카메라가 지정한 모든 피사체 중심이 HUD와 대화창 사이에 들어왔다. 이전에는 잘못된 전장 경계 형식이 카메라 중심을 NaN으로 만들 수 있었고, 정상 좌표에서도 상여가 대화창 뒤에 걸렸다. 정상 마운트와 이어하기에 같은 경계를 제공하고 실제 지면 투영과 배우 크기로 다중 피사체를 프레이밍했다. 조작 중 줌 범위는 기본의 0.7~1.5배이며 대사 컷은 등장인물 사이의 거리에 맞춰 넓어진다. 시간에 따른 보간을 끈 모드에서는 설오, 포탄, 복만, 적이 각각 원본 턴 순서대로 화면 중심을 인계했다. 복만의 바는 실제 전투 캔버스에서 RGB 223·185·82로 읽혔다. [동맹 체력 표시](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/field-ally-hp.jpg)

검수에는 Chromium과 터치 에뮬레이션을 사용했다. 2장 시점과 10장 교대 검사는 앞 장 방문을 격리된 컨텍스트에 설정한 뒤 원본 장 진입과 공개 조작을 이용했다. 각 표본의 재현 명령은 [실측 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/field-input-camera.json)에 있다.

## 원본 타이틀과 북동쪽 활 수정판

게임 소스는 `98003e4fb3a43657299600158568ada54db505ba`다. 공개 진입 주소와 같은 구조의 HTTP 패키지, Chromium PC 및 모바일 터치 에뮬레이션을 사용했다. [전후와 실제 전장의 북동쪽 두 컷](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/field-feedback/seolo-ne.jpg) · [좌표·피해·프레임 측정](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/field-feedback/checks.json)

| 확인한 장면 | 관측 |
| --- | --- |
| 설오 북동 사격 | 제자리에서 화면상 45도를 겨누고 실제 발사 버튼을 눌렀다. 준비와 놓기 모두 왼손이 활자루를 잡고 오른손이 뺨에서 시위를 놓는다. 나머지 7방향은 기존 시트의 14셀을 그대로 읽는다. |
| 입장과 정산 | 원본 타이틀 → 오프닝 5컷 → 쉼터 → 1장 → 전투 저장·이어하기 → 수레·증원·나무꾼·능선 → 7라운드 도착 → 정산 → 타이틀 → 모닥불을 PC와 터치에서 각각 통과했다. |
| 이동과 조준 | Shift를 누른 방향 전환에서 화면 방위가 동쪽 90도부터 중간각을 거쳐 북쪽 0도에 닿았다. 좌표와 이동도 1100은 일정했다. Shift+클릭은 한 번에 45도를 가리켰다. 터치에서는 두 손가락으로 잠금·조준·충전·취소를 조작했다. |
| 화살과 피해 | A01 최소·최대 초속은 616.0·1,232.0 월드 단위다. 약·강 두 세기와 횡풍 유무의 네 사격 복제에서 예측과 실제 종료점 차이는 0이었다. 실제 첫 산개 사격도 표시 접점에서 명중했다. 별도 전투 사본에서 원본 피해 함수의 15+11이 산개 위에 26으로, 설오의 피격은 19로 실제 출력됐다. 양쪽에 빨간 피격 효과가 생겼다. |
| 첫 교전 | 시작 적 12명의 ID·최대 HP·공격력과 이후 산개 증원 4마리를 대조했다. 첫 길에서 세 번 방어한 일반 난이도 표본에서 종전 탑뷰의 활성 적 6·교전 적 5가 지역 시야 판정 후 각각 1이 됐다. 난수·다른 공략법 전반의 평균 난이도는 미측정이다. |
| 가림과 시간 | 소나무와 사당 뒤·처마 아래에 서면 가린 부분의 윤곽이 생겼고 앞으로 걸어나오면 해당 소품에 대한 윤곽은 0픽셀이 됐다. 1장 원본 시각은 1라운드 15:30, 7라운드 16:47로 이동하며 전장 색조에 적용된다. 개울 횡풍의 물리 벡터 (−65, 115)는 화면 계기에서 남서 132를 가리켰다. |
| 동작과 성능 | 배우·방위·동작 조합 393개에서 실제 화소를 확인했다. 1180×760 Chromium의 프레임 간격 p95는 이동 33.4 ms, 최소 줌 16.7 ms, 충전 33.4 ms, 발사 16.8 ms였다. 스마트폰 실기기 성능은 미측정이다. |

정적 서버를 실행한 뒤 다음 명령으로 북동 컷·피해 숫자·가림과 1장 플레이를 재현한다.

```sh
python3 topview/tools/pack-poses.py --bow-ne
node --test topview/tests/*.test.mjs
python3 topview/tests/check_presentation.py --base http://127.0.0.1:8000/ --out /tmp/yeonmok-bow
python3 topview/tests/check_overhang.py --base http://127.0.0.1:8000/ --out /tmp/yeonmok-depth
python3 topview/tests/play_chapter.py --base http://127.0.0.1:8000/ --out /tmp/yeonmok-desktop
python3 topview/tests/play_chapter.py --mobile --base http://127.0.0.1:8000/HONRO.html --out /tmp/yeonmok-touch
```

## 이전 2:1 지형판

플레이 소스는 `81468793d39ba891c93f114042ad8bf18d8b478f`이다. 비공개 프리뷰 소스 `cce6b27c6aa1ae1c7e8c8033d7c74b216273bab5`의 배포 `appgdep_6b0ab77715d881919adff347e3326270`가 성공했다. 새 빈 폴더에서 만든 정적 파일은 817개, 78.8 MiB이며 생성용 원본 PNG는 포함하지 않는다. [비공개 게임](https://honro-yeonmok-topview.sys8994.chatgpt.site) · [전후 같은 세 시점](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/isometric/comparison.jpg)

| 항목 | 이번 빌드에서 실행한 결과 |
| --- | --- |
| 직사각형과 마름모 | Tiled 2:1 마름모 945개가 1,920×1,056의 실제 지면을 덮었다. 가로·세로 세 뷰포트의 가장자리·모서리를 최소·최대 줌에서 터치한 48회 모두 요청한 경계에 도달했다. [카메라·터치](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/isometric/controls.json) |
| 나무·지붕 | 일반 전장의 설오를 소나무와 사당으로 각각 걸어가게 했다. 뒤·아래·앞 세 위치 모두 보행이 가능한 곳이었다. 동일한 배우 프레임과 실제 전경 이미지의 불투명 픽셀 교집합을 측정했다. 수관이 가린 샘플 픽셀은 뒤 645, 가지 아래 130, 앞 0이었다. 지붕은 뒤 498, 처마 아래 200, 앞 0이었다. [보행 비교 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/isometric/depth-walk.jpg) · [좌표·가림 수치](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/isometric/overhang.json) |
| 물가와 다리 | 화면과 같은 곡선으로 물의 경계를 만들고 실재하는 두 대각선 발판을 통행 영역으로 뚫었다. 두 교량의 양 끝 사이를 각자 가로지를 수 있고, 바로 옆 물에서는 보행이 막혔다. Tiled GUI에서 (5,42) 한 칸을 물로 바꾸자 그 자리에서 보행은 막히고 화살은 통과했다. [편집기 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/isometric/tiled.json) |
| 1장 플레이 | Linux Chromium PC 1180×760과 모바일 터치 에뮬레이션 844×480에서 일반 사격, 2라운드 이어하기, 수레·증원·나무꾼·능선, 7라운드 도착, 정산·타이틀 복귀. 두 실행 모두 첫 산개의 체력이 76에서 1로 줄었고 페이지 오류는 0이었다. [PC](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/isometric/desktop.json) · [터치](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/isometric/touch.json) |
| 프레임 표본 | 1180×760 Chromium에서 프레임 간격 p95는 이동 16.8 ms, 가장 넓은 줌 16.8 ms, 충전 16.7 ms, 발사·피격 16.8 ms였다. 실기기 발열·장시간 성능은 미실측이다. [측정값](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/isometric/render.json) |

가림 검수는 `python3 topview/tests/check_overhang.py --base http://127.0.0.1:8000/ --out /tmp/yeonmok-depth`로 재현한다. 검수기는 카메라만 샘플 위치로 맞춘다. 배우가 가는 과정에는 실제 필드 클릭, 필요할 때 방어와 대사 버튼을 사용한다. 이전 판의 보존·패배·터치 세로 완주와 별개로 기록했다.

## 이전 직사각형 초판의 회귀 기준

2026-11-28. 플레이 빌드는 포크 `f3ff03ddf0c759536f8ea347b35765ffa0c6f1a2`이다. 정적 파일 803개(77.1 MiB)를 새 폴더에 패키징해 프리뷰 소스의 파일과 모두 바이트 단위로 비교했다. 비공개 Site 소스는 `8e980b93758b48f0b13e184f652a1f8bafd5a1de`, 배포 `appgdep_6b0ab11d42608191afdd0384ffde0397`의 상태는 `succeeded`다. 아래 브라우저 입력은 같은 정적 파일을 로컬 HTTP로 제공하고 매번 새 프로필에서 실행했다. [게임](https://honro-yeonmok-topview.sys8994.chatgpt.site) · [플레이 빌드 소스](https://github.com/sys8994/honro/commit/f3ff03ddf0c759536f8ea347b35765ffa0c6f1a2)

## 실제 1장 입장과 결말

| 항목 | 키보드·마우스, 1180×760 | 가로 터치, 844×480 |
| --- | --- | --- |
| 타이틀 → 정상 캠페인 | 설오 HP 365, 평사 A01, 적 12기 | 동일 |
| 대각선 이동 | W+D, 이동도 1100 → 1016.125 | 왼쪽 스틱, 1100 → 973.886 |
| 첫 화살 | 산개 HP 76 → 1, 첫 피격점 (1245.240, 2982.319) | 같은 산개 HP 76 → 1, (1246.452, 2985.157) |
| 실탄 대조 | 화면에 마지막으로 그린 예측과 실제 접촉 오차 0.000001 월드 단위 미만 | 동일 |
| 새로고침 → 일반 이어가기 | 2라운드, HP 324. 위치·발사 카운터·사건 상태 복구 | 동일 |
| 현장 사건 | 수레, 산개 4기 보강, 생존한 나무꾼, 능선. 설오를 포함한 배우 배열 13 → 18 | 동일 |
| 도착 → 정산 → 데모 타이틀 | 6라운드, 누적 122 XP, 1회 장 기록 | 6라운드, 누적 102 XP, 1회 장 기록 |
| 원본 시스템 | 동행·장비 열기, 원본 저장 키 대조값 보존, 11번 음원 로드와 WebAudio 활성 확인 | 동일 |

검수기가 쓴 입력은 타이틀, 대사, 조준, 충전·발사, 이동, 방어, 이어하기와 결과창 클릭이다. 좌표와 이벤트는 관찰에 사용했다. 설오를 순간이동시키거나 승리 플래그를 쓰는 호출은 실행 경로에 없다. [PC 입력 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/desktop.json) · [가로 터치 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/touch.json) · [PC 전장](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/desktop-field.jpg) · [터치 전장](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/touch-field.jpg) · [완료 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/desktop-result.jpg)

- 세로 390×844에서도 터치로 시작·발사·재개·도착·타이틀 복귀까지 확인했다. [세로 입력](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/portrait.json) · [세로 결과창](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/portrait-result.jpg)
- 설오를 노출시키고 적을 빗겨 쏜 별도 실행에서는 8라운드에 HP 0으로 패배했다. 결과창에서 **다시 걷기**를 눌러 탑뷰 1장, 1라운드, HP 365, 미완료 상태를 확인했다. [패배와 재시도](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/field-and-retry.json) · [화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/defeat.jpg)
- 동행 메뉴에서 급소시 A14를 열어 원본 설명과 기력 30을 쓰는 읽기 전용 시연을 확인했다. 이 시연 캔버스는 기존 측면 구도다. 직접 조작하는 전투·재시도·이어가기는 탑뷰 1장으로 연결된다. [기예 시연 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/camp-skill.json)

## 입력·공간·지형·모션

| 검수 항목 | 실제 관측 |
| --- | --- |
| 두 손가락 입력 | 이동 잠금 상태에서 한 손가락으로 스틱을 돌리고 다른 손가락으로 발사를 누른 채 방향을 다시 바꿨다. 방향은 −136.74°에서 −37.44°로 바뀌고 위치·이동도·기력은 유지됐다. 포인터 취소 직후 충전 해제, 발사 0회였다. 잠금 시 기존 도보 경로도 취소됐다. |
| 카메라 | 세 뷰포트 × 최소·최대 줌 × 네 모서리·네 변의 48회 실제 터치. 카메라가 요청한 경계에 0.01 월드 단위 이내로 닿고 화면 전체가 5400×4320 월드 안에 있었다. 초기 검사에서 ‘화면이 안 나갔다’만 확인하자 네 번 같은 장면도 통과했다. 가장자리 탭을 미니맵 부모에서도 받게 고치고 실제 목적지까지 검사했다. |
| 경로와 첫 접촉 | 독립 Node 검사 6개 통과. 시작→각 교량의 발점→출구 경로 연결, 고속 탄의 첫 접촉, 모서리에서 미끄러짐, 물과 돌의 신체·화살 판정, 좌표 왕복과 카메라 클램프를 확인했다. 단일 검수 실행이 두 다리를 동시에 걸었다는 의미는 아니다. |
| 편집 왕복 | GUI Tiled 1.11.0에서 한 칸을 물로 칠해 저장했다. 실제 컴파일 결과의 지형·통행 두 배열에서 같은 인덱스 하나만 바뀌었다. 게임에서 풀은 보행·사격 모두 허용하고 수정한 물은 사격만 허용했다. |
| 탄도·환경장 | 실제 전투 상태를 복사한 별도 측정. 북쪽 다리에서 평사 위력 0.15와 0.65를 각각 무풍·원래 횡풍에서 발사했다. 네 발 모두 예측 종료점과 실제 적분 종료점의 오차는 0이었다. 무풍 약발은 335스텝, 강발은 장애물 접촉으로 87스텝에 종료됐다. 바람을 켠 약발은 (3007.262,1692.957)에 닿았다. 무풍 종료점은 (3241.803,1278)이었다. |
| 이미지와 애니메이션 | 게임과 같은 렌더러로 7개 배우 × 8개 방향 × 7개 동작을 선택해 392개 모두 실루엣이 그려졌음을 확인했다. 설오의 남향 걸음과 사슴의 뒤쪽 그림은 확대 육안으로 확인했다. 대칭인 동물 3방향에는 반전이 쓰이고 회복과 예고는 같은 도안을 쓴다. 수레와 나무꾼은 현장 소품·대화 배우다. |

[두 손가락과 카메라 48회](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/controls-and-camera.json) · [실제 북동쪽 모서리](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/camera-ne.jpg) · [편집 전후 데이터](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/tiled-change.json) · [수정 전 게임 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/game-map-cell-before.jpg) · [수정 후 게임 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/game-map-cell-after.jpg) · [동작 검사기 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/motion-inspector.jpg) · [탄도와 모션 수치](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/render.json)

## 성능과 측정 범위

로컬 HTTP, Linux x86_64, Headless Chromium 154.0.8037.57, 1180×760, 기기 배율 1에서 다른 플레이 검수 창을 닫고 측정했다. 새 문서 로드 후 타이틀 버튼까지 1.943초, 첫 전투 엔진까지 2.290초였다.

| 장면 | 표본 프레임 | p50 / p95 / 최대 프레임 간격 |
| --- | ---: | --- |
| 도보 이동 | 45 | 16.7 / 16.7 / 16.8 ms |
| 최소 줌 1.05 | 45 | 16.7 / 16.7 / 16.8 ms |
| 충전 | 42 | 16.7 / 16.7 / 33.3 ms |
| 발사·피격 | 90 | 16.7 / 16.8 / 33.3 ms |

발사 구간은 투사체가 보인 18프레임, 원본 효과가 활성인 79프레임을 포함하고 동시에 활성인 효과는 최대 18개였다. 이 표는 한 실행의 프레임콜백 간격이다. 실제 Android·iOS 기기, Safari, 장시간 발열, 스피커 음질, 주관적인 전투 난이도와 모든 방향의 보행 자연스러움은 미실측이다. [원시 측정값](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/render.json)

## 재현

[제작 SOP](PRODUCTION_SOP.md)의 명령으로 새 빈 폴더를 패키징해 HTTP로 제공한다. Python Playwright와 Chromium이 필요하다. 기본 Chromium 경로는 `/usr/bin/chromium`이며 `CHROMIUM` 환경변수로 바꿀 수 있다.

```sh
python3 topview/tests/play_chapter.py --base http://127.0.0.1:8000/ --out /tmp/yeonmok-pc
python3 topview/tests/play_chapter.py --mobile --base http://127.0.0.1:8000/ --out /tmp/yeonmok-touch
python3 topview/tests/play_chapter.py --mobile --viewport 390x844 --base http://127.0.0.1:8000/ --out /tmp/yeonmok-portrait
python3 topview/tests/play_defeat.py --base http://127.0.0.1:8000/ --out /tmp/yeonmok-loss
python3 topview/tests/check_field.py --base http://127.0.0.1:8000/ --out /tmp/yeonmok-field
python3 topview/tests/check_field.py --base http://127.0.0.1:8000/ --edited-map /tmp/edited-yeonmok.json --out /tmp/yeonmok-edited
python3 topview/tests/sample_render.py --base http://127.0.0.1:8000/ --out /tmp/yeonmok-render
```

**제작 중 해결한 오류.** 원본 이벤트가 드러내는 나무꾼을 렌더러가 찾지 못해 배우 이미지와 현장 좌표를 연결했다. 원본의 일반 인구 한도 8은 기존 시작 적 12기보다 작아 수레 증원이 등장하지 못했다. 이 장의 실제 초기 편성과 일회성 증원 수로 한도 16을 계산한다. 적 행동 수 제한은 원래 규칙을 따른다. 터치 자동화의 초기 버튼 대기 4.5초는 동시 실행 중 이미 도입 대사가 열렸는데도 시간 초과를 냈다. 앱의 이동·사격·시간 규칙을 그대로 두고 입력 검수기의 기다림만 18초로 조정해 같은 처음부터 다시 실행했다.

### 설오의 발과 대기 호흡

기준판 `3472c704`에서 설오 대기 원화의 첫 줄은 y=291까지 이어졌는데, 포장 도구는 y=256에서 잘랐다. 이 때문에 첫 줄의 부츠가 다음 자세에 섞였다. 원본 두 장의 48개 자세를 각 그림의 실제 경계로 등록하고 밑창을 같은 접지점에 맞췄다. 원화에서 알파 65 이상인 428,616픽셀(상태)과 396,452픽셀(활) 중 등록 밖에 남은 픽셀은 각각 0이었다. 북동 조준·발사는 기존 왼손 활 전용 그림을 사용한다.

데스크톱 1100×730과 터치 에뮬레이션 844×480에서 타이틀, 오프닝, 쉼터를 거쳐 1장에 진입해 이동 후 촬영했다. 전장 렌더러의 대기 실루엣에서 0, 0.5, 1, 2, 3초의 머리·밑창 위치가 모두 같은 행(160px 버퍼의 46–140)에 있었다. 호흡은 어깨와 활 든 손에 남겼다.

[수정 전·후 여섯 자세](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-bible/seolo-soles-before-after.jpg) · [PC 전장](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-bible/seolo-feet-pc.png) · [터치 전장](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-bible/seolo-feet-touch.png)

원화가 바뀌면 `python topview/tools/pack-poses.py --seolo-states`와 `python topview/tools/pack-actors.py`로 다시 포장한다. 원화 크기, 그림 누락, 경계에 닿는 자세는 도구가 오류로 보고한다.
