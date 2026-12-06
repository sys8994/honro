# 연목 M1.5b 로컬 인계

2026-11-30 · 브랜치 `codex/world-3d-m15b-materials` · 기준 `0c631de166adb01b945fab9c147870ea39264af4`

최신 원격 `master`의 Full 3D 연목을 Radeon 780M에서 측정했다. 검수용 재질 7종은 독립 폴더에 두었다. 기준 측정은 원래 M1.5 재질과 지형에서 실행했고 카메라·전투·지도·렌더러·운영 manifest는 기준 커밋과 같은 파일을 사용했다. [전환 기획 §10](../../../game/docs/topview/WORLD_3D_TRANSITION.ko.md#10-m15b--연목-미술-품질-보완-및-실제-gpu-기준-측정) · [제작 SOP](../../../game/docs/topview/WORLD_3D_PRODUCTION_SOP.ko.md) · [상태 보고서](../../../game/docs/topview/WORLD_3D_STATUS.ko.md)

## 재질 후보와 적용

| 용도 | 후보와 원본 1회 반복 폭 | 실제 화면에서 먼저 볼 점 |
| --- | --- | --- |
| 솔잎 섞인 숲바닥 | `pine-litter` · 2 m | 숲바닥의 첫 교체 후보. 흙에 솔잎이 섞여 있으며 보정한 512px는 먼 줌에서도 숲과 길의 색 차이를 유지했다. [Poly Haven Forest Ground 03](https://polyhaven.com/a/forrest_ground_03) |
| 낙엽 많은 그늘과 흙 | `leaf-litter` · 1.5 m | 잎과 가지의 덩어리가 더 뚜렷하다. 반복되는 진한 잎 군집을 피하도록 숲 경계와 나무 아래에 소량 섞어 볼 후보. [Poly Haven Forest Leaves 04](https://polyhaven.com/a/forest_leaves_04) |
| 다져진 흙길 | `packed-earth` · 2 m | 잔돌이 억제된 흙이다. 보정한 512px에서 길과 숲바닥이 구분된다. 수레 옆과 경사로 끝의 각진 경계는 접합 편집이 필요하다. [Poly Haven Dirt](https://polyhaven.com/a/dirt) |
| 풍화 암반 | `weathered-rock` · 1.5 m | 풍화된 회색 암면. 넓은 암면의 첫 시험 후보로 적합하다. 공개 자산 설명은 암종을 특정하지 않는다. 암벽 모양은 지형 단면에서 만든다. [Poly Haven Rock 01](https://polyhaven.com/a/rock_01) |
| 화강암 대안 | `lichen-granite` · 1 m | 제공자가 화강암으로 명시했다. 광물색 참고에 쓸 수 있다. 노멀의 큰 굴곡이 적고 roughness의 점 모양이 반복되어 작은 암면의 보조 후보다. 촬영 지질과 위치는 제공 자료에서 확인하지 못했다. [Free Game 3D Assets Weathered Gray Granite](https://3d.freegameui.net/en/materials/stone-granite-boulder-weathered-lichen-patch-gray) |
| 이끼 | `ground-moss` · 2.1 m | 이끼와 젖은 토양, 풀이 섞인 표면이다. 절벽 발치와 눅눅한 그늘의 국소 가중치에 먼저 사용한다. [ambientCG Ground 037](https://ambientcg.com/view?id=Ground037) |
| 젖은 흙과 자갈 | `wet-gravel` · 1.3 m | 흙과 크기가 다른 자갈, 젖은 부분의 roughness 차이가 남는다. 둑 하단·얕은 하상에 좁게 적용해 젖은 곳의 반짝임을 제한한다. [Poly Haven Brown Mud Rocks 01](https://polyhaven.com/a/brown_mud_rocks_01) |

세 제공자의 라이선스 원문에서 CC0 1.0을 확인했다. 수정·게임 배포와 원본 맵 재배포가 가능하다. 11월 30일 실제 내려받은 2K Base Color, OpenGL +Y Normal, Roughness 세 장씩을 `materials/original/<후보>/`에 원본 바이트로 보관했다. [Poly Haven](https://polyhaven.com/license) · [ambientCG](https://docs.ambientcg.com/license/) · [Free Game 3D Assets](https://3d.freegameui.net/en/license)

- [원본 목록](materials/sources.json)은 개별 다운로드 URL, 제공자·파일명·라이선스·크기·SHA-256을 담는다. Poly Haven 파일은 공식 MD5/크기와 대조했다. ambientCG의 ZIP은 공식 크기와 대조하고 SHA-256을 기록했으며, 필요한 JPG 멤버를 그대로 추출했다.
- [재사용 파생 목록](materials/runtime.json)은 현행 재질 출고 도구가 쓰는 6개 소재의 512px RGB 무손실 WebP 18장을 기록한다. 초기 비교판의 1024px 및 미채택 화강암 파생 24장은 제거했다. 일곱 소재의 고유 2K 원본·라이선스·가공법은 보존한다. 가공 도구는 나머지 후보와 타일 보드를 `_local/material-studies/m15b/`에 만들며 비교 후 제거한다. 초기 42장의 원래 hash는 Git 이력에서 복구할 수 있다. Base Color는 선형광에서 면적 평균한 뒤 채도를 낮추고 sRGB로 출력했다. 숲·낙엽·길은 실제 연목의 원본 밝기와 색을 참고해 목표 중앙 RGB를 기록했다. Normal의 XY 강도는 0.60~0.68로 조절하고 벡터를 정규화했다. Roughness는 G 채널 값으로 축소하고 RGB에 복제했다. AO·높이·금속성의 추가 샘플링과 변위 적용은 포함하지 않았다. [가공 코드](materials/prepare.py) · [64/32px 타일 반복 표본](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m15b-local/materials/swatches.jpg)
- 실제 연목에서 `pine-litter`·`packed-earth`·`weathered-rock` 512px 세트를 브라우저 요청에만 바꿔 숲길, 절개면, 먼 줌 목교를 비교했다. 첫 시험에서 밝은 솔잎 톤이 숲을 누렇게 만들고 길이 어두운 띠로 읽혔다. 보정 후 숲·길의 색 관계를 회복했지만 절벽 사면의 긴 띠와 수레 주변 경계는 남았다. 이끼·젖은 자갈은 타일 표본까지 확인했다. [실제 연목 비교](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m15b-local/materials/field-preview.jpg)

Cloud 통합 시 위 세 세트를 `forest`·`track`·`granite`의 순서로 512px부터 대조한다. 기존 재질 이름과 sRGB/linear 설정을 유지하고 채널 셋 전체를 같은 해상도로 선택한다. 기존 바닥 UV의 반복 폭은 숲 약 2.22m, 길 약 1.47m다. 원본 스캔 폭과 차이가 있으므로 길 가장자리와 암면의 실제 줌에서 반복 크기를 판단한다. 이끼와 젖은 자갈은 국소 정점 가중치의 적용 구간으로 제한해 색·Normal·Roughness 경계를 확인한다. 원본 경로에서 다음을 실행하면 후보를 재가공할 수 있다. [현재 재질 코드](../../../topview/src/world3d-materials.mjs)

가공에 필요한 Python 패키지는 Pillow와 NumPy다.

```powershell
python -X utf8 experiments/world-3d/m15b-local/materials/prepare.py
```

## Radeon 780M 하드웨어 기준선

Windows 11 Home 26200, ASUS Vivobook S 16 M3607HA, Ryzen 7 260 8코어/16스레드, 32GB RAM, Radeon 780M 드라이버 32.0.22024.3004. Chrome 158.0.8127.37 일반 창의 실제 장면은 WebGL 2 ANGLE D3D11의 Radeon 780M을 반환했다. 브라우저 GPU 합성과 래스터 가속도 활성 상태였다. 브라우저 1180×760, DPR 1, 두 캔버스 1180×637, 1.8초 예열 뒤 5초씩 3회를 순차 측정했다. 표는 회차별 통계의 중앙값이다. [요약 및 기기 정보](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m15b-local/evidence/summary.json)

| 같은 M1.5 빌드 | 가시 배우 | FPS | 전체 p50/p95 ms | 장면 CPU p50/p95 ms | 갱신+제출 CPU p50/p95 ms | WebGL GPU p50/p95 ms | 드로 / 삼각형 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 실제 연목 입구 · 기본 1.719× | 5 | 56.69 | 17.7 / 18.2 | 3.1 / 3.7 | 1.9 / 2.8 | 1.00 / 1.19 | 36 / 134,643 |
| 실제 상류 목교 · 먼 1.156× | 7 | 56.78 | 17.7 / 18.2 | 3.6 / 4.4 | 2.6 / 3.4 | 1.10 / 1.13 | 34 / 106,870 |
| 목교 24 · 조깅 1, 대기 23 | 24 | 56.72 | 17.7 / 18.2 | 4.0 / 4.9 | 3.5 / 4.3 | 2.81 / 3.89 | 54 / 195,618 |
| 목교 48 · 전원 대기 | 48 | 56.46 | 17.7 / 18.2 | 4.6 / 5.7 | 4.1 / 5.2 | 3.15 / 4.16 | 78 / 250,290 |
| 목교 48 · 전원 조깅 | 48 | 56.47 | 17.7 / 18.3 | 5.1 / 6.1 | 4.7 / 5.6 | 3.04 / 4.21 | 78 / 250,290 |

24/48인 표본은 4인 동료와 20/44 사냥개를 원래 엔진의 통행 가능한 지점에 배치하고 실제 Full 3D 렌더링으로 그렸다. 조깅은 고정 위치에서 골격 모션을 갱신하는 렌더 부하다. 실제 다중 이동의 경로탐색·충돌·적 AI·동시 기예는 별도 검증이며, 한 사양의 5초 표본으로 장시간 프레임 안정성까지 판정하지 않는다. 목교 중심은 투영 좌표 `(992,308)`이다. [48인 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m15b-local/evidence/48-motion.jpg) · [전체 프레임 원자료](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m15b-local/evidence/hardware-baseline.json.gz) · [활성 클립 확인 재측정](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m15b-local/evidence/hardware-confirmation.json.gz)

전체 시간은 rAF, 장면 CPU는 `scene.render` 전체, 갱신+제출 CPU는 기존 `worldStats.submitMs`다. WebGL `EXT_disjoint_timer_query_webgl2`를 매 4프레임 비동기로 읽었다. GPU 수치는 3D WebGL 패스이며 Canvas2D와 창 합성 및 디스플레이 스캔아웃은 계측하지 않았다. 3D 장면 CPU와 GPU 모두 이 표본의 화면 주기에 여유가 있었지만, 자동으로 다른 해상도나 복잡한 VFX까지 일반화할 수 없다.

실제 연목에서 키보드 이동, 드래그 팬, 휠 줌, 조준 잠금·목표 입력, 평사 차지·해제·명중을 확인했다. 재측정의 입력에서 첫 변화가 그려진 프레임까지 이동 21.1, 팬 18.2, 줌 5.8, 조준 12.0, 차지 16.0, 발사·`Release` 포즈 11.7 ms였다. 한 조작 구간의 화면은 56.11 FPS, 프레임 p50/p95 17.7/18.2 ms였고 최대 간격은 35.5 ms였다. 발사 뒤 245.0 ms에 대상 HP가 76에서 1로 바뀌었다. 기존 네이티브 검사에서 화면 예상점과 실제 첫 충돌이 일치했다. [실제 명중 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m15b-local/evidence/native-input.jpg) · [네이티브 조작 결과](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m15b-local/evidence/native-play.json)

## 과거 통합본 재측정과 모바일 접속

아래 명령은 당시 M1.5 진입점/지도·고정 리그 부하의 재현 기록이다. 현재 GPU 검수는 정식 루트·현재 CTE/배우에서 같은 장치 조건을 선택한다. 구판 world3d.html·별도 패키지를 현재 게임 경로로 되살리지 않는다.

다음 명령의 URL은 통합본의 실제 `world3d.html`에 맞추고 해당 SHA를 지정한다. 아래 Wi-Fi 서버를 쓰면 URL의 호스트를 서버의 IPv4 주소로 바꾼다. Chrome 일반 창, 1180×760, DPR 1을 고정한다. 이번 결과를 고정하는 런타임 페이지·메시·렌더러 해시는 요약 JSON에 있다. [비교 도구](bench.py) · [브라우저 계측 코드](sample.js)

측정에는 Python Playwright와 데스크톱 Chrome이 필요하다.

```powershell
$chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
$url = 'http://127.0.0.1:8766/topview/world3d.html'
$out = Join-Path $env:TEMP 'honro-world3d-gpu'
python -X utf8 experiments/world-3d/m15b-local/bench.py --base $url --browser $chrome --out $out --viewport 1180x760 --dpr 1 --source-sha (git rev-parse HEAD)
```

Windows의 기존 독립 패키저는 bake 지문 경로 구분자와 연목 재생성 바이트 차이로 검증 단계에서 멈췄다. 기준 측정은 생성기를 재실행하지 않고 기준 커밋의 이미 빌드된 정적 런타임을 별도 폴더에 옮겨서 했다. 아래 방식으로 같은 Wi-Fi에서 정적 사본을 열 수 있다. 휴대전화의 지속 FPS·발열과 입력 지연은 미측정이다.

```powershell
$sha = '0c631de166adb01b945fab9c147870ea39264af4'
$archive = Join-Path $env:TEMP 'honro-m15-runtime.tar'
$static = Join-Path $env:TEMP 'honro-m15-runtime'
git archive --format=tar --output=$archive $sha topview/world3d.html topview/index.html topview/style.css topview/src topview/data topview/assets topview/characters topview/generated web assets/bgm
python -X utf8 -m tarfile --filter data -e $archive $static
$wifi = (Get-NetIPConfiguration | Where-Object IPv4DefaultGateway | Select-Object -First 1).IPv4Address.IPAddress
python -m http.server 8766 --bind $wifi --directory $static
```

휴대전화 브라우저 주소는 `http://<PC Wi-Fi IPv4>:8766/topview/world3d.html`이다. 다음 비교에서는 지형이나 재질을 교체하더라도 목교 카메라와 배우 수·모션부터 맞춰 **같은 조건**에서 M1.5 기준선을 대조한다.
