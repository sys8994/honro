# 혼로 환경 3D PoC · 연목 물길

**판정은 하이브리드 채택 후보.** 3D 원본의 치수와 접합을 공유하고, 같은 모델에서 실시간 GLB와 고정 카메라 이미지를 출고할 수 있었다. 이점이 가장 명확한 곳은 목교, 사당, 절벽과 물길의 연결부다. 숲과 지면은 현행 2D가 더 풍부하고 회화적으로 읽힌다. 데모에서는 여섯 자산을 모두 실시간 렌더했다. 전장 전체 교체에는 미술 보완과 실기 성능 검증이 필요하다.

[연목의 같은 축척 비교. A 기존 원화 재배치, B 실시간 3D, C Blender 베이크.](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/environment-3d/evidence/comparison-default.webp)

[먼 줌 A/B/C](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/environment-3d/evidence/comparison-far.webp) · [실시간 기본 전체 크기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/environment-3d/evidence/field/live-default.webp) · [실시간 먼 줌 전체 크기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/environment-3d/evidence/field/live-far.webp) · [실행 방법](README.ko.md#데모) · [환경 제작 SOP](SOP.ko.md)

## 범위와 비교 조건

- 기준은 원격 master `84e47a80e440b18d45dec185580647d71a5e1c87`이다. 현행 연목은 목교·석교가 나누는 동선과 고개 숲의 자료로, 5장은 폭포 턱과 하류 미술의 자료로 사용했다. [현행 연목 기본 전장](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-bible/default-field.jpg) · [현행 5장 실제 전장](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-campaign/05.webp) · [탑뷰 제작 SOP](../../game/docs/topview/PRODUCTION_SOP.md) · [아트 바이블](../../game/docs/topview/ART_BIBLE_ACT1.md)
- **A 기존 2D**는 현행 소나무·바위·사당·목교·물막·설오 원화와 지표 텍스처를 같은 접지점에 재배치한 통제 비교다. 고정 원화의 조명과 건물 방위, 재구성한 길·물가·암면에 차이가 있다. 목교 원화는 진행축에 맞게 가로 반전했다. 위의 현행 전장 두 장을 실제 게임의 미술 기준으로 함께 보았다. [A 기본](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/environment-3d/evidence/field/painted-default.webp) · [A 먼 줌](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/environment-3d/evidence/field/painted-far.webp)
- **B 실시간 3D**는 Chromium WebGL 2에서 GLB를 로드한다. 상류·낙수·하류는 별도 메시와 UV 흐름을 공유하고, 나무·사당·설오의 가림과 접지는 3D 배치, 깊이 버퍼, 그림자를 사용한다. 브라우저에서 로드, 팬, 30° 회전, 기본·먼 줌, 세 방식 전환을 실행했다. [B 팬](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/environment-3d/evidence/field/live-pan.webp) · [B 75°](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/environment-3d/evidence/field/live-75deg.webp) · [브라우저 검사](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/environment-3d/evidence/browser-checks.json)
- **C 3D 베이크**는 같은 Blender 형상·배치에서 Cycles CPU로 만든 1,687×1,087 정지 원판이다. 24샘플로 굽고 저장하는 데 63.713초가 걸렸다. 같은 미터당 표시 크기로 확대·이동하며 그림자와 물결은 촬영 시점에 고정된다. 팬 범위는 원판으로 제한된다. [C 기본](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/environment-3d/evidence/field/baked-default.webp) · [C 먼 줌](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/environment-3d/evidence/field/baked-far.webp) · [원판](evidence/baked-far.webp) · [생성 시간 원자료](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/environment-3d/evidence/rebuild-timings.json)
- 세 방식은 1,180×760, 기준 방위 45°와 앙각 30°, 기본 1.70×에서 68px/m, 먼 줌 1.19×에서 47.6px/m를 사용한다. 좌상단 광원 방향을 기준으로 두고 재질·그림자 계산은 방식별로 다르다. 데모는 저작한 Z-up 미터를 GLB Y-up으로 한 번 변환한다. 논리 고도가 이미 투영된 Tiled XY와 이 실험의 월드 좌표는 독립이다. [공유 배치](layout.json) · [수변 단면](river-sections.json)

## 여섯 모델과 채택 근거

| 자산 | 수정 전후와 남은 결함 | 원본 · 런타임 | 삼각형 |
|---|---|---|---:|
| 언덕·절벽 | 벌어진 측면을 공유 꼭짓점으로 닫고, 바위 틈에 수원을 만든 뒤 기슭의 큰 면을 분절했다. 75°에서는 독립된 높은 덩어리처럼 보이는 외곽이 남았다. [전후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/environment-3d/evidence/review/cliff-runtime.webp) · [근접](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/environment-3d/evidence/terrain-detail/default-height.webp) | [.blend](models/cliff.blend) · [GLB](assets/runtime/cliff.glb) | 1,482 |
| 소나무 | 가시 같은 수관 가장자리와 뾰족한 뿌리를 줄였다. v3의 불규칙한 수관 층과 회녹색 중간톤이 두 줌에서 근소 우세했다. 하단의 짙은 수관에 가지가 가리고 상단 일부는 한 덩어리로 읽힌다. [전후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/environment-3d/evidence/review/pine-runtime.webp) · [최종 블라인드](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/environment-3d/evidence/review/pine-round2-1.19x.jpg) | [.blend](models/pine.blend) · [GLB](assets/runtime/pine.glb) | 11,218 |
| 사당 | 한국 목조 맞배지붕, 판문, 보와 기단을 구현했다. 기와 틈을 줄인 후보를 만들었으나 초안의 기와 단과 처마가 두 줌에서 더 잘 읽혀 되돌렸다. 박공 밑의 직각 돌출과 줄눈이 남았다. [전후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/environment-3d/evidence/review/shrine-runtime.webp) · [블라인드](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/environment-3d/evidence/review/shrine.jpg) | [.blend](models/shrine.blend) · [GLB](assets/runtime/shrine.glb) | 11,634 |
| 큰 바위 | 절리 모서리와 지면에 붙은 작은 파편을 갖춘 v2를 조건부 채택했다. 주 바위 앞쪽의 넓은 음영 면과 큰 틈, 균일한 얼룩은 원화의 암층보다 단순하다. [전후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/environment-3d/evidence/review/rock-runtime.webp) · [블라인드](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/environment-3d/evidence/review/rock-round1-1.19x.jpg) | [.blend](models/rock.blend) · [GLB](assets/runtime/rock.glb) | 174 |
| 목교 | 상판 끝에서 돌 문턱과 하부 받침을 노출했다. 두 줌과 전장에서 양단 연결을 확인했다. 중간 보와 교각은 비슷한 어두운 톤으로 뭉친다. [전후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/environment-3d/evidence/review/bridge-runtime.webp) · [블라인드](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/environment-3d/evidence/review/bridge.jpg) | [.blend](models/bridge.blend) · [GLB](assets/runtime/bridge.glb) | 8,172 |
| 하천·폭포 | 위 수로와 발치의 접점을 연동하고 바위 틈 발원지에서 낙수와 하류까지 연결했다. 발치 흰 호와 긴 강변 띠가 정형적이고, 75°에선 소나무가 낙수를 가린다. [전후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/environment-3d/evidence/review/river-runtime.webp) · [높이 비교](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/environment-3d/evidence/terrain-detail/raised-height.webp) | [.blend](models/river.blend) · [GLB](assets/runtime/river.glb) | 934 |

제작에 참여하지 않은 검수자가 초안, 익명 후보, 실제 WebGL 기본·먼·회전·팬을 보았다. 최종 전장은 수원, 기슭, 목교 양안이 더 잘 이어졌다. 솔잎 실루엣, 불규칙한 흙·암층, 젖은 암반과 포말, 어두운 옷의 지면 대비는 현행 필드를 교체하기 전에 보완이 필요한 항목이다. [독립 검수 장부](evidence/review/FINDINGS.ko.md)

## 제작 방법과 출처

Blender Python으로 큰 형상과 접점을 먼저 만들고, 표면은 UV·PNG와 정점색을 사용했다. 절벽과 수로는 높이와 접합 좌표를 공유한다. 소나무는 기울어진 주간에서 가지가 뻗는 방향에 따라 수관을 배치했다. 바위는 절리와 지면 파편을 별도 형상으로 만들었다. 사당과 목교는 기존 구조물 생성기의 지붕 곡면, 기둥과 가로 널 설계를 재사용했다. [제작 스크립트](scripts/) · [원본과 GLB 지문](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/environment-3d/evidence/asset-inventory.json) · [텍스처](assets/textures/) · [기존 구조물 제작기](../../topview/tools/render-structures.py)

외부 모델·이미지·텍스처와 유료 서비스 사용은 0건이다. A의 원화는 이 저장소의 현행 자산이고 B/C의 환경 텍스처는 재현 코드에서 생성했다. 설오는 인계 커밋 `0f4f76f3b1009d616d6e0b1dd0b67d2222096969`의 기존 GLB를 그대로 사용했다. 인계 기록에서 스케일, 독립 검수 방식과 런타임 기준을 가져왔다. 정적 데모는 인계 당시와 같은 Three.js 0.179.1(MIT)을 사용한다. [설오 GLB](assets/runtime/seolo.glb) · [캐릭터 SOP](https://github.com/sys8994/honro/blob/0f4f76f3b1009d616d6e0b1dd0b67d2222096969/experiments/party-3d/SOP.ko.md) · [자가개선 결과](https://github.com/sys8994/honro/blob/0f4f76f3b1009d616d6e0b1dd0b67d2222096969/experiments/character-refinement/REPORT.ko.md) · [렌더 아키텍처](https://github.com/sys8994/honro/blob/0f4f76f3b1009d616d6e0b1dd0b67d2222096969/experiments/render-architecture/REPORT.ko.md) · [Three.js 라이선스](https://github.com/mrdoob/three.js/blob/r179/LICENSE)

## 생산 시간과 수정 실험

조형과 텍스처는 두 자산 단위로 함께 저작했으므로 공통 시간을 한 번만 셌다. 최종 생성·저장 시간은 같은 Cloud 기계에서 실행한 재현 스크립트의 자산별 계측이다.

| 자산 | 판본 시도 | 최종 생성 / .blend와 GLB 저장 |
|---|---:|---:|
| 절벽 | 3 | 0.717초 / 0.388초 |
| 소나무 | 3 | 1.091초 / 0.335초 |
| 사당 | 2, 초안 롤백 | 0.377초 / 0.266초 |
| 큰 바위 | 2 | 1.293초 / 0.330초 |
| 목교 | 2 | 0.394초 / 0.268초 |
| 하천·폭포 | 3 | 0.806초 / 0.363초 |

| 두 자산의 공동 작업 | 조사 / 초기 모델링·텍스처 | 반복 검수와 수정 |
|---|---:|---|
| 절벽·하천 | 31초 / 2분 58초 | 접합 수정·재렌더 2분 18초, 독립 피드백 후 수원·암면 제작과 높이 재검사 1분 42초. [장부](notes/terrain.md) |
| 소나무·바위 | 46초 / 2분 23초 | 두 자산 v2 저작 2분 1초, 재촬영·익명 비교 준비 1분 3초, 소나무 v3 저작 37초. [장부](notes/nature.md) |
| 사당·목교 | 39초 / 2분 16초 | 신규 후보 저작 55초, 3종 내보내기·재촬영 1분 12초, 사당 롤백과 확인. [장부](notes/architecture.md) |

공통 내보내기, 배치·음영, 2D 대조, 데모와 브라우저 검사 구축은 KST 00:04의 브랜치 생성부터 00:22의 최종 브라우저 캡처에 이르는 약 18분 경과 구간에 걸쳤다. 자산 제작과 병행했고 렌더 대기와 통합이 포함됐다. 순수 작업자 시간, 토큰, 전체 도구 호출 수, Cloud 사용료는 미측정이다. 실제 측정한 렌더·내보내기 횟수와 독립 검수 시간은 각 장부에 있다. 사람의 직접 모델 편집과 외부 결제는 없었다. [생성 시간 원자료](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/environment-3d/evidence/rebuild-timings.json) · [검수 시간 장부](evidence/review/FINDINGS.ko.md)

1. **절벽 1.50 → 2.25m.** 절벽과 물의 공통 높이 인수만 바꿨다. 생성·내보내기·동일 렌더가 기본 13.552초, 변형 13.785초였다. 평탄면 최고점과 상류 수면이 각각 0.750m 상승했고, 하부 경계와 삼각형 수가 같았다. 모델 접합을 수동 편집하지 않았다. [1.50m](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/environment-3d/evidence/terrain-detail/default-height.webp) · [2.25m](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/environment-3d/evidence/terrain-detail/raised-height.webp)
2. **목교 4.40×2.10 → 5.60×2.55m.** 경간과 통행 폭을 바꿔 교대, 널 개수, 난간 기둥과 도리를 함께 재생성했다. 생성 0.367초, 원본과 GLB 저장 0.214초, 단독 확인 렌더 1.953초였다. 양단은 기존 수로 양안보다 각각 약 1.2m 더 육지 쪽까지 닿는 치수다. 변형의 증거는 단독 렌더와 경계값이다. 다른 지형의 통행은 미검증이다. [변형](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/environment-3d/evidence/reuse/bridge-5.60x2.55.webp) · [형상·경계 측정](notes/architecture.md)

현행 2D 제작 기록에도 목교 상판과 보행 좌표를 공유하고 장선·판재와 폭포 입술을 화면에서 반복 수정한 사례가 있다. 같은 범위, 작업 시간, 품질 기준을 적용한 2D 대조군은 없었다. 3D의 치수 변경 두 건에서 재저작을 줄이는 효과를 확인했고 전체 생산성 배수는 미측정이다. [현행 2D 제작과 보정](../../game/docs/topview/ACT1_CAMPAIGN_QA.md#검수-중-찾아서-바꾼-부분)

## 런타임 비용과 채택 순서

Chromium 156, Debian 13, Cloud 4 vCPU 한도, ANGLE Vulkan SwiftShader, 1,180×760 DPR 1에서 실시간 WebGL 프레임을 두 줌 각각 60개씩 관측했다. 소나무·바위 각 5개, 형상 4종, 지면과 설오 1명을 배치했다. 그림자는 캐시한 1,536² PCF 맵을 샘플링한다.

| 줌 | 평균 FPS | 간격 중앙값 / p95 | 드로 호출 | 삼각형 |
|---|---:|---:|---:|---:|
| 1.70× | 1.40 | 699.9 / 1,366.6ms | 68 | 102,049 |
| 1.19× | 1.63 | 583.3 / 1,233.4ms | 68 | 102,049 |

렌더러는 geometry 34개와 texture 14개를 보고했다. 여섯 환경 GLB 합계는 2.80MiB, 지면 포함 4.33MiB, 설오 포함 5.55MiB다. 마지막 값 중 GLB 내 텍스처는 2.53MiB다. 여섯 편집 Blender 파일은 합계 2.24MiB, 원판 C는 WebP 180KiB다. C 크기는 한 방위·광원·물 시점을 고정한 화면 한 장의 값이다. 실기 Radeon 780M, 모바일, 실전 전투 부하, 사용자 미술 판정은 미검증이다. SwiftShader 표본은 실기 장치의 성능 추정에 사용하지 않는다. [프레임 원자료](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/environment-3d/evidence/performance.json) · [파일과 텍스처 크기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/environment-3d/evidence/asset-inventory.json)

1. **현행 2D 전장과 Tiled 좌표를 운영 기준으로 유지한다.** 숲과 지표의 밀도를 보존하면서 3D에서 유리했던 목교, 사당, 절벽·물 접점부터 공용 편집 원본을 만든다. 고정 환경은 원본에서 방향과 광원을 맞춰 구운 이미지로 비교한다.
2. **실시간 3D는 깊이 차이가 작동하는 곳부터 시험한다.** 팬 중 구조물과 인물의 가림이 바뀌며, 조밀한 수관에서는 인물이나 낙수의 시야가 막힌다. 실제 장에서 접지와 가림을 잇고, 메시 병합, 식생 인스턴싱, 그림자 단계와 텍스처 부담을 780M·모바일에서 계측한 뒤 실시간 범위를 넓힌다.
3. **여러 장의 경제성은 첫 재사용 장에서 검증한다.** 제작기와 출력 계약을 공유하고, 다음 장에서 신규 2D 원화와 3D 파라미터 변형에 같은 수정 요청과 독립 검수를 적용한다. 그 결과로 초기 투자와 장별 반복 비용을 비교할 수 있다.

전투 물리·투사체·충돌, Tiled 컴파일러, 정식 서비스 배포는 독립 PoC의 범위 밖이다.
