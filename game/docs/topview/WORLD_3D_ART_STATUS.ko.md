# 연목 Full 3D 미술 검수

2026-11-30 KST · `codex/world-3d-art` · 기준 `44dde3e6b51abfaa4a0548f8586a40f8b2ae7877`

## ART-1 · 오후 조명과 접지

최신 M1.5b 연목의 실제 지형·소품·배우·재질에 따뜻한 회황 주광과 회청 하늘광, 중성에 가까운 회녹 지면광을 적용했다. Neutral 톤 매핑과 노출 .99를 채택했다. 원본 주광 2.12/주변광 1.49에서 2.18/1.64로 조정했다. 화면 좌상단의 주광 벡터는 `[-.79,1.02,.10]`이며 월드 공간에서 고정된다. 안개는 채도를 낮춘 회청색으로 먼 지형을 가볍게 분리한다.

한 방향광의 1024² PCF Shadow Map은 수목·건축·바위·절벽 단면이 지면에 드리우는 그림자를 만들며, 고정된 광원 방향에서 깊이 패스를 재사용한다. 배우는 환경에 드리운 그림자를 받고 발점에 기존 접지 음영을 사용한다. 별도 AO 텍스처와 전체 화면 후처리 패스는 추가하지 않았다. 전체 배우를 매 프레임 그림자 패스에 넣는 시안은 24인에서 4.67/6.01ms, 2048² 시안은 4.73/6.14ms였다. 고정 환경 그림자 시안의 24인 GPU 비용은 2.06/2.08ms였다. 이 예비 비교는 3초 단일 표본이며 최종 전후 측정과 구분한다.

첫 익명 검수에서 새 그림자와 따뜻한 길·차가운 암면의 구분이 좋아졌다. 절벽 일부가 검은 띠처럼 뭉치고 목교 옆 물가에 은색 반사가 길게 생겨 주광 방향을 비스듬히 옮기고 주변광을 높였다. 둘째 익명 검수에서는 기단·수목의 접지와 색 분리에서 최종안을 근소 우세로 봤고 네 쌍에서 심각한 퇴행을 관찰하지 않았다. 설오 외곽의 대비는 비슷했고 선택 링과 체력 표시가 식별을 돕는다. 각진 물가, 계단 아래 수관 가림, 다리 상판의 약한 사선 얼룩이 남는다. [단계별 시안](../../../experiments/world-3d/art-review/evidence/art1-screening.jpg) · [절벽과 사당 전후](../../../experiments/world-3d/art-review/evidence/art1-terrain.jpg) · [전투 입구와 목교 먼 줌](../../../experiments/world-3d/art-review/evidence/art1-battle.jpg)

자연 참고에서는 어두운 절리와 흐린 회색 암면이 큰 덩어리로 갈리고 숲과 암반이 함께 읽힌다. 연목은 같은 단서를 밝은 면과 차가운 그늘로 강화했다. 일정한 높이의 절벽 단면, 평평한 숲바닥과 각진 하안은 여전히 실제 계곡과 차이가 크다. Diablo III 환경 팀의 고정 시점과 큰 명암으로 통행면을 읽히게 하는 기준을 참고했다. [설악산 화강암 지형 연구 및 사진](https://link.springer.com/article/10.1007/s12371-018-0332-x) · [Diablo III 아트 강연](https://www.gdcvault.com/play/1015306/The-Art-of-Diablo)

## ART-2 · 기존 스토리 시계와 Look Profile

`world3d-look.mjs`는 기존 `HonroTimeOfDay.entry`와 `minutes`를 호출해 시간대 조명의 키를 선택한다. 수치와 조명색은 연속 보간하며, 방향광이 약 0.5° 이동하면 빛 방향과 그림자 카메라를 함께 갱신한다. 모션 줄이기 설정은 기존 라운드 시각을 즉시 표시한다. 동굴의 `clock:false`는 고정 프로필에 연결된다. 3D 조명·안개·원경은 월드에만 적용하고 HUD, 미니맵, 조준과 전술 마크는 기존 합성을 쓴다.

| 프로필 | 본편 적용과 개발용 미리보기 |
| --- | --- |
| 오후 | 연목의 15:30에서 따뜻한 흙길과 회녹 숲을 시작점으로 삼는다. 17:00까지 햇빛이 낮아지고 주변광과 안개의 색이 차분해진다. |
| 대낮 · 노을 | `?look=noon`은 높은 광원과 중성 수광면을, `?look=sunset`은 낮은 햇빛과 긴 그림자를 보여준다. |
| 밤 · 새벽 | `?look=night`은 먹빛 환경에 회청 주변광을 남긴다. `?look=dawn`과 `?look=ember-dawn`은 입사 방향과 연무를 바꾼다. |
| 동굴 · 해안 | `?look=cave`는 차가운 암면·따뜻한 수광면과 고정 안개를 쓴다. `?look=coast`는 더 가까운 회청색 연무를 적용한다. |
| 도성 · 하늘우물 · 무명사 | `?look=palace`, `?look=uncanny`, `?look=temple`은 목재·석재의 온기, 청자색 깊이, 절제된 자주색 환경 후보를 연목에서 확인하는 옵션이다. |

실제 전투의 방어 버튼으로 2라운드에 도달해 15:30→15:43 조명 보간을 관찰했다. 기존 저장 경로로 2라운드를 저장하고 새로고침 후 제목에서 재개했을 때 처음 그려진 화면부터 15:43이었다. 8라운드 17:00의 끝값은 격리한 테스트 상태에서 샘플링했다. 연목의 시간표와 1장 외의 운영 지도는 그대로다. 야간 첫 시안은 길·배우를 묻어 주변광을 올렸고 새벽의 은색 둑 반사는 광원 각도로 줄였다.

## 재현과 M2 인계

검토판은 저장소 루트의 정적 서버에서 `/topview/world3d.html`로 연다. 전용 검토판은 기존 `honro-yeonmok-world3d-review-v1` 저장 키를 사용한다. 포트를 달리하면 비교판의 로컬 저장소가 분리된다. 기기 비교용 정적 사본은 아래 명령으로 만든다. Windows에서 기존 패키저가 bake 검증에 막힐 경우 이 사본으로 기준 커밋의 파일을 실행할 수 있다.

```powershell
$archive = Join-Path $env:TEMP 'honro-art-static.tar'
$static = Join-Path $env:TEMP 'honro-art-static'
git archive --format=tar --output=$archive HEAD topview/world3d.html topview/index.html topview/style.css topview/src topview/data topview/assets topview/characters topview/generated web assets/bgm
python -X utf8 -m tarfile --filter data -e $archive $static
python -m http.server 8769 --directory $static
```

같은 Wi-Fi에서 모바일로 열 때는 `--bind <PC의 Wi-Fi IPv4>`를 사용하고 휴대전화에서 `http://<PC의 Wi-Fi IPv4>:8769/topview/world3d.html`을 연다.

```powershell
$chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
$entry = 'http://127.0.0.1:8769/topview/world3d.html'
python -X utf8 experiments/world-3d/m15b-local/bench.py --base $entry --browser $chrome --out "$env:TEMP/honro-art-gpu" --viewport 1180x760 --dpr 1 --source-sha (git rev-parse HEAD)
python -X utf8 experiments/world-3d/art-review/review.py --base $entry --browser $chrome --out "$env:TEMP/honro-art-views" --variant 'baseline=artPass=A' current 'night=look=night'
python -X utf8 experiments/world-3d/art-review/play.py --base $entry --browser $chrome --out "$env:TEMP/honro-art-play"
```

첫 세션부터 동일한 화면 조건을 유지한다. `review.py`와 `play.py`는 기존 Radeon 도구를 가져오며, Python Playwright와 일반 Chrome을 쓴다. `play.py --video`에는 Playwright의 FFmpeg가 필요하다. `artPass=A`는 M1.5b 조명, `B`는 새 조명, `C`는 방향광 그림자, `D`는 접지, `E`는 안개까지 고정해서 비교한다. `artGrade=initial`은 첫 시안, `artShadow=2048`과 `artCasters=all`은 각각 고해상도와 동적 배우까지 투사하는 비용 실험이다. `artCasters=off`로 선택한 조명에서 그림자 맵만 끌 수 있다. 기본 URL은 기존 시간표를 따른다.

작업 중 메인 M2가 `f9cd957b3`에 진입했다. 이 브랜치는 기준 M1.5b의 검토판이다. M2를 통합할 때 `world3d-light.mjs`와 `world3d-look.mjs`를 가져오고, M2의 `world3d-view.mjs`에서 렌더러 생성 뒤 `worldLight(world,renderer,landscape,props)`를 한 번 호출한다. 기존 고정 조명 설정을 옮긴 뒤 M2가 배우·마크·투사체를 갱신하고 나서 `lighting.render(camera,actors,this.marks3d,this,e.b)`를 호출한다. 통계에는 `lighting.stats()`를 더한다. 카메라·가시성·투사체·충돌은 M2 구현을 유지한다. M2에서 정적 투사체 목록의 환경 배치가 바뀌는 경우 그림자 맵도 갱신해야 한다. 이 브랜치에서 M2 통합판을 실행하지 않았다.

[기획 및 범위](WORLD_3D_ART_PLAN.ko.md) · [제작 SOP](WORLD_3D_PRODUCTION_SOP.ko.md) · [M1.5b 구현 상태](WORLD_3D_STATUS.ko.md)
