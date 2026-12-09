# HONRO — 소단 얼굴 재조형 및 HCE 제어 체계 재설계 핸드오프

- 작성: 2026-12-10 (KST)
- 저장소: `sys8994/honro` / 조회 대상 `master`; V10 병합 커밋 [`2ed71919`](https://github.com/sys8994/honro/commit/2ed719195d9703caa72a173022ab261461f70392). 조회 시 최근 커밋 검색 결과 `3321266f` (CTE 관련, HCE 이후).
- 상태: **기획·진단 단계. 코드/자산/배포 변경 없음. V10 미술 반려.** 다음 세션은 아래 검증을 바탕으로 제작 및 구현한다.
- 제안 명칭: HCE R5 / Sodan V11 연구 후보. 이름은 가칭이며, V11 제작이나 사용자 승인 완료를 의미하지 않는다.

## 0. 다음 세션이 반드시 이해할 결론

현재 문제는 '파라미터가 너무 약하다'에서 끝나지 않는다. **(1) 형상 기저의 표현력과 의미 독립성, (2) 애니메이션풍 Vita 베이스 및 결합 표면의 구조, (3) 실제 미술 목표와 어긋난 피팅 목적함수**의 세 문제다. R3/R4의 반응 개선을 폐기하지 말되, 동일 기저의 범위 확대 및 동일 14점 피팅 반복을 중지한다. V8/V9를 비교 기준으로 보호한다. V10은 수치 개선에도 사용자 평가가 나빠진 실패 사례로 남긴다.

두 트랙을 분리한다. A: 재사용 가능한 얼굴 편집 제어 체계를 먼저 검증. B: 소단 Vita 계열에서 반실사 머리의 실제 형상을 별도로 설계하고 실증. B의 품질을 A의 기존 파라미터 집합으로 제한하지 않는다. B에서 만들어진 의미 있는 조형을 A의 새 기저로 등록한다. 최종 합류 이후에만 자동 피팅을 재개한다.

## 1. 배경 및 미술 목표

### 1.1 제작 경과

- 이전 절차적 메시/해부학적 베이스/AI 반복 평가 방식은 미형성과 원화 일치가 부족했다. 기존 FACE-FIT 연구에서 이미지→언어→수치 병목을 지적하고 landmark·curve·silhouette 기반 수치 피팅을 제안했었다. 이는 유효한 방향이나, 충분한 기저와 관측 정보 없이는 해결되지 않는다. 첨부된 기존 대화 `브랜치 · 브랜치 · 휘겸 모델링 기획.txt` 참조.
- 사용자가 말한 'vite'의 레포 명칭은 **Vita**: VRoid beta AvatarSample_3의 CC0 형상에서 유래한 donor. 기존 방식보다 미형에 가까운 출발점을 확보했다. V3~V5는 적응 및 복식 재작업, V6는 외부 텍스처 9장을 혼로 자체 제작 재질/이미지로 교체, V7은 얼굴·두상·헤어에 제한적 bind-space 조형을 적용했다. V8~V10은 V7의 동일 GLB와 편집 기저를 기반으로 한 프리셋이다. 세 버전 모두 게임 정본으로 승인되지 않았다.
- V8(R2): 37개 기존 필드에 21개를 추가(58개). 지역별 감쇠 제한, 목표 형상 피팅. V9(R3): 전역/그룹 감쇠를 제거한 독립 gain 기반 evaluator, 14점 피팅. V10(R4): 57/58 필드의 단독 범위 확대(최대 2.5배), 안전 범위 이분 탐색, 같은 14점에 대해 정규화 완화 및 추가 탐색.
- V7 source는 `topview/face-editor/candidates/sodan-v7.glb` (원본 `art/characters3d/sodan/vita-review/v7/sodan-face-refined-v7.glb`, SHA256 `ce57221c8bfb7facd0e02a703f8951f4d5c7677e992de6ec0bd1224021ae53f1`). 18,160 triangles, 14 primitives, 52 animations, 67 joints, 9 images라는 수치는 기존 V7 검증 기록 기준이다. 이 기록과 게임 통합 검증을 혼동하지 말 것.

### 1.2 사용자 피드백과 원화

- V10의 지나치게 뾰족한 턱, 높은 코뿌리, 코끝~인중 연결의 완만한/모호한 곡선, 만화풍 눈이 문제. V8/V9가 V10보다 나았다는 평가. 슬라이더가 늘어도 코·턱의 중요한 조형을 충분히 수행하지 못한다는 반복 지적.
- 승인 초상 `art/portraits/approved-v1/sodan.png` (1024×1536, 이번 검토에서 이미지 원본 확인): 차분한 성인 얼굴, 적절한 눈 비례와 얇은 눈꺼풀, 부드럽지만 볼륨이 살아 있는 하악·턱끝, 입체적으로 구분되는 코뿌리/콧대/코끝/콧방울, 자연스러운 인중과 입술, 붓질이 남아 있는 반실사 일러스트. 모공이나 사진 같은 사실성 자체가 목표는 아니다. Less detail, Better shape.
- `tools/party-forge/references/260916_소단_캐릭터시트.png` (이번 검토에서 이미지 원본 확인): 사선 및 측면 두상 컷이 존재하지만 초상보다 양식화된 그림. 초상은 미술적 우선 기준, 시트 측면은 해부학적·깊이 제약에 보조적으로 사용한다. 동일 카메라/정사영으로 가정하지 말고 불일치와 불확실성을 기록한다. 사용자가 새 정면/측면 레퍼런스를 승인하면 별도 버전으로 추가 가능. 생성한 가상 측면은 가설이지 실측 정답이 아니다.
- 체구·정체성·복식·장비·기존 모션은 보호한다. 목표는 성숙하고 차분한 소단이지 다른 인물/사진 실사화가 아니다. 얼굴의 세부 형상 재설계에 우선 집중한다.

## 2. 트랙 A — 기존 HCE 전수 진단

### 2.1 확인된 근본 원인: 소단 전용 어댑터의 기능 격차

실제 연결: `candidates.json`의 `sodan-v7-bind-r4` → `view.mjs`(54~59행 `wideBasis`, 111행 `v7CharacterEditor`) → `sodan-v7.mjs`의 `V7_WIDE_CONTROLS` → `editor.mjs`에서 `basis.controls`로 UI 생성(301~377행). 소단의 V7 topology가 기존 HCE와 다르므로 별도 어댑터를 도입했으나, 기존 공용 `catalog.mjs`의 조형 자유도를 계승하는 의미 계약을 구현하지 않았다. **공용 catalog에는 존재하지만 소단 V7 기저에는 없는 실제 예시:** `chinShape`(턱끝 뾰족함·둥글기), `jawAngle`(턱각 너비), `jawDefinition`(턱선 선명도), `submentalVolume`, `submentalCurve`, `submentalHeight`(턱 밑), `philtrum`(인중 길이), `glabellaWidth/Projection`, `eyeDepth`, `browRidge`, 안구/홍채와 관련한 추가 제어. 이 중 기존 공용 구현도 참조일 뿐, 소단에서 정상 동작한다고 가정하거나 다른 topology의 인덱스/축을 그대로 복사해서는 안 된다.

- R4에는 `jawWidth`, `chinWidth`, `chinHeight`, `chinDepth`, `chinProjection`, `radixProjection`, `dorsumProjection`, `tipProjection` 등 이름상 코·턱 컨트롤이 존재한다. 따라서 코·턱 전체가 UI에서 빠졌거나 이벤트가 모두 불능이라고 단정하지 않는다. 핵심은 독립적인 곡률·각도·위치·구조 조형이 빠져 있으며 일부는 세부 접힘 영역으로 들어간다는 점이다.
- R4는 R3의 변위 필드/계수를 유지하고 `V7_WIDE_LIMITS`만 넓혔다(소스 313~320행 근처). `makeV7WideWarp`는 동일 `makeV7DirectWarp`를 사용한다. 57개의 범위 증가가 57개의 신규 방향을 의미하지 않는다.
- 현 필드는 고정된 bind 좌표 기반 Gaussian/smoothstep의 단순 위치 워프이며, 각 primitive의 역할 대신 대체로 동일 `applies` 조건(0/12 불변, 13 hair, 나머지 face/head)으로 적용된다. 따라서 눈 주변 피부/안구/아이라인/속눈썹 등 서로 다른 해부학적 역할의 부품이 함께 변형되는 경우가 있다. 개별 눈 크기·각막·안구와 눈꺼풀의 접촉, 인중/비주와 입술의 독립 조형을 보장하지 않는다. 이는 소스 구조에서 확인된 사실; 접촉 오류의 실제 빈도는 별도 검사 필요.
- R4는 단일 편집이 안전 한계를 넘으면 이전값에서 요청값으로 이분 탐색(`resolveWideEdit`), 다른 파라는 유지. 이는 적절한 보호이지만, 유효 응답이 제한되는 경우에는 사용자 목표를 달성하지 못한다. V7 중립 기준 최대 범위가 V8~V10의 조합에서도 동일하게 가능하다고 볼 수 없다.
- 과거 검수의 최대 정점 이동량/mesh hash/삼각형 안전성은 실제 의미 조형 검사가 아니다. R4 브라우저 픽셀 검사는 `eyeSpacing`, `noseLength`, `lipProjection` 3개에 집중한다. 턱끝 둥글기, 비주-인중 연결 및 코뿌리 높이의 실제 독립 변화 검사는 확인되지 않았다.

### 2.2 58개 파라미터 정적 전수 목록 및 평가

아래는 `sodan-v7.mjs`의 모든 `add/core` 필드(37+21)를 그룹별로 재분류한 정적 코드 조사다. 기재된 목적은 명칭·실제 변위식에서 해석한 것이며, 모든 항목의 미술적 효용 및 브라우저 실측을 완료했다는 뜻이 아니다. R5에서는 모든 항목을 실제 GLB·브라우저 기준으로 다시 실측하고 유효/중복/불능/재설계로 분류한다.

| 영역 / 수 | 현행 ID 전체 | 현행 제어 및 핵심 누락 |
|---|---|---|
| 두상·얼굴·턱·목 16 | `headWidth`, `headHeight`, `headDepth`, `faceWidth`, `malarWidth`, `malarDepth`, `jawWidth`, `chinWidth`, `chinHeight`, `chinDepth`, `neckVolume`, `foreheadProjection`, `faceOval`, `lowerFaceLength`, `chinProjection`, `midfaceLength` | 전역 폭/길이/깊이, 광대, 턱 폭/길이/전후, 목 볼륨. 턱끝 둥글기/평탄도, 턱각의 높이·전후·각도, 하악체 곡선, 턱밑 및 입술-턱 고랑 독립 제어 없음. `chinDepth`·`chinProjection`, `faceWidth`·`faceOval` 등 중복 후보. |
| 눈 13 | `eyeOpeningWidth`, `eyeOpeningHeight`, `eyeSize`, `eyeSpacing`, `outerLid`, `upperLid`, `lowerLid`, `eyeSpan`, `eyeAperture`, `eyeTilt`, `eyeSocketDepth`, `eyeUpperArc`, `eyeLowerArc` | 구/신 폭·높이·각도 필드 중복. 안구 반지름, 홍채/동공 크기, 안구의 깊이/높이, 눈꺼풀 두께/접촉, 안쪽·바깥쪽 눈구석 독립 위치, 안와와 눈썹뼈 및 윗눈꺼풀 주름 분리 부족. |
| 눈썹 4 | `browHeight`, `browAngle`, `browGap`, `browArch` | 눈썹 위치/간격/각도/아치. 눈썹 길이/굵기 및 안와·미간 피부 분리 부족. |
| 코 8 | `noseWidth`, `noseTipDepth`, `noseBridge`, `noseLength`, `radixProjection`, `dorsumProjection`, `tipProjection`, `alarWidth` | 코 폭/길이 및 세 구역 전후 돌출. 코뿌리 수직 위치·폭, 콧대 폭/곡률, 코끝 회전(상향/하향)·폭/볼륨, 콧방울 높이, 콧구멍/비주, 비주-인중 각도/곡률이 독립적으로 없음. `noseBridge`·`dorsumProjection`, `noseTipDepth`·`tipProjection` 중복. |
| 입 10 | `mouthWidth`, `mouthDepth`, `mouthHeight`, `mouthCorner`, `lipFullness`, `lipProjection`, `lipSpan`, `upperLipVolume`, `lowerLipVolume`, `mouthGap` | 입 폭/높이/전후·입술 크기/개방. 인중 길이/고랑, 입술 앞뒤 볼륨 분리, 큐피드 보우, 턱-아랫입술 고랑, 입술 접촉과 입꼬리 전후가 부족. `mouthDepth`·`lipProjection`, `mouthWidth`·`lipSpan` 중복 후보. `upperLipVolume` 등은 y 방향 변위이며 명칭상 볼륨과 반드시 일치하지 않음. |
| 머리 7 | `hairWidth`, `hairHeight`, `hairVolume`, `parting`, `fringeVolume`, `knotLength`, `knotWidth` | 헤어 폭/높이/깊이/가르마/묶음. 얼굴 형상 자유도에 포함시켜 평가하지 말 것. |
| **합계 58** | 얼굴 관련 51 + 헤어 7 | 58개라는 숫자 자체는 품질 지표가 아니다. |

### 2.3 실제 GLB 기반 부분 수치 실측 (이번 검토)

GitHub에서 원본 V7 GLB(blob `20ed8277bd6f9fd750e9a8e8e6ac7b1b373e0588`)을 base64로 읽어 GLB JSON 및 Float32 POSITION을 파싱했다. V8 문서와 일치하게 primitive 8은 얼굴 피부 588 vertices. 실제 R3/R4 변위식과 gain을 재구성하여 코·턱·입 16개 필드의 V7 중립 기준 단위 계수(+1) 응답을 계산했다. 브라우저/CLI 베이크 전수 실행이 아닌 독립 계산이다. 모든 수치는 native bind-space metre를 mm로 환산했다(월드 스케일 보정 전). 아래 cos는 얼굴 피부 전체 변위벡터의 정규화 내적이며 1에 가까울수록 같은 형상 방향이다. 완전히 동일하거나 수학적으로 독립성이 0이라는 주장은 아니다.

| 필드 쌍 | 변위 벡터 cosine | 해석 |
|---|---:|---|
| `mouthDepth` / `lipProjection` | 0.994 | 거의 같은 전후 변위 패턴 |
| `noseBridge` / `dorsumProjection` | 0.963 | 콧대 중간의 유사한 돌출 방향 |
| `noseTipDepth` / `tipProjection` | 0.925 | 코끝 전후 방향 중복 |
| `chinDepth` / `chinProjection` | 0.889 | 턱 전후 방향 상당한 중복 |
| `jawWidth` / `chinWidth` | 0.851 | 하악/턱끝 폭 제어 중첩 |
| `noseWidth` / `alarWidth` | 0.819 | 코 폭과 콧방울 폭 중첩 |
| `radixProjection` / `dorsumProjection` | 0.448 | 상대적으로 구별되는 방향 |

선택점은 V10의 landmark seed 또는 추가 진단용 좌표에서 가장 가까운 실제 피부 정점을 택했다. 코끝, 턱끝, 윗입술은 V10 seed 근처이며 코뿌리 및 턱 옆은 근사 위치다. 아래는 변위 크기이며 방향은 식에서 읽는다.

| 필드(+1) | 턱끝 | 턱끝 옆 | 코뿌리 | 코끝 | 윗입술 | 단위 |
|---|---:|---:|---:|---:|---:|---|
| jawWidth | 0.013 | 2.891 | 0 | 0.003 | 0.011 | mm |
| chinWidth | 0.021 | 3.764 | 0 | 0.005 | 0.017 | mm |
| chinHeight | 2.840 | 2.917 | 0 | 0.052 | 1.675 | mm |
| chinDepth | 2.761 | 3.080 | 0 | 0.051 | 1.629 | mm |
| chinProjection | 7.385 | 6.956 | 0 | 0.008 | 0.976 | mm |
| lowerFaceLength | 7.826 | 8.000 | 0 | 2.155 | 8.000 | mm |
| noseWidth | 0 | 0.005 | 0.129 | 0.524 | 0.012 | mm |
| noseTipDepth | 0.001 | 0.003 | 0.268 | 4.048 | 0.846 | mm |
| noseBridge | 0 | 0 | 1.901 | 1.518 | 0.031 | mm |
| noseLength | 0.002 | 0.006 | 0.498 | 7.537 | 1.576 | mm |
| radixProjection | 0 | 0 | 9.457 | 0.059 | 0 | mm |
| dorsumProjection | 0 | 0 | 1.371 | 1.949 | 0.006 | mm |
| tipProjection | 0 | 0 | 0.001 | 9.947 | 0.335 | mm |
| alarWidth | 0 | 0 | 0 | 0.784 | 0.019 | mm |
| mouthDepth | 0.044 | 0.190 | 0 | 0.425 | 4.318 | mm |
| lipProjection | 0.520 | 1.192 | 0.001 | 2.672 | 9.992 | mm |

해석: 턱끝 폭을 조절하는 `chinWidth`는 중앙선에서 거의 0(좌우 폭 제어의 정상적 특성이기도 함)이므로 턱끝 전체 곡률이나 평탄도 제어가 별도로 필요하다. `lowerFaceLength`는 윗입술도 8mm 이동하며, `lipProjection`은 코끝도 2.67mm 움직이는 구조라 코-인중 형상을 독립적으로 제어하기 어렵다. `radixProjection`은 실제 코뿌리 전후 제어가 충분히 존재한다; **코뿌리 높이(Y), 폭, 이마와 연결되는 곡률이 부족**한 것이 더 정확한 진단이다. 실제 최종 인상과 합성 안전 범위는 별도 실측해야 한다.

재현에 필요한 소스: `sodan-v7.mjs` 8~96행 필드, 140행 direct gains, 155~168행 합산 방식; GLB primitive 8 POSITION. cos = sum(deltaA*deltaB)/(norm(A)*norm(B)). R5 검수에서는 동일 수식으로 전체 58개 및 각 지역별 정규화 응답 행렬을 자동 산출하고, 이 부분 샘플을 교차 검증한다.

### 2.4 왜 범위 확대가 실패하는가 (수학적 해석)

현 direct evaluator는 고정된 기저 B에 대해 `V(θ)=V0+Bθ` 형태의 선형 합성이다. 범위를 늘려도 B의 열공간은 동일하다. 안전 조건으로 실제 도달 가능한 집합은 더 좁아진다. 목표 형상의 차이가 B의 열공간 밖에 있으면 θ를 어떻게 최적화해도 표현할 수 없다. 서로 닮은 열은 파라미터 수에 비해 유효 독립 방향이 적게 만든다. 코·턱·눈의 형상 측정 f(V)에 대해 J=∂f/∂θ를 계산하고, 단위/지역 정규화 후 SVD를 평가할 것. 원시 vertex SVD뿐 아니라 실제 조형 지표에 대한 rank, cross-talk, singular value spectrum, 요청값/적용값 차이도 포함한다. 각 지역의 목표 변형을 최소제곱 투영해 잔차를 확인하고 필요하면 새 기저를 만든다. rank 판정은 정규화와 noise/실용 오차 임계값을 명시한다.

## 3. 트랙 A — R5 설계 및 수락 기준

### 3.1 외부 참고 자료에서 채택할 원칙

- MakeHuman/MPFB: 모델링 target은 특정 topology의 실제 정점 변위를 저장한 shape key이며, 지역별·양방향 target, 큰 비례의 macro와 지역 세부 제어를 분리한다. 기존 혼로와 달리 조형 기저 자체가 자산이다. MPFB의 target 파일을 소단에 index 복사하지 않는다. 실제 target inventory를 비교하고, 권리 확인 후 대응점/변형 전달로 일부 유용한 기저를 실증할 수 있다. [MPFB targets](https://www.makehumancommunity.org/mpfb/docs/assets/concept_targets.html), [target metadata](https://github.com/makehumancommunity/mpfb2/blob/master/docs/fileformats/target_metadata.md), [script sample](https://github.com/makehumancommunity/mpfb2/blob/master/script_samples/02_working_with_modeling_targets.py).
- MetaHuman Creator: 큰 영역 위치/회전/크기 조절(Transform), 국소 marker sculpt, 예제 기반 shape prior를 분리한다. 실제 스캔 데이터의 조합이라는 강한 prior가 있다는 점을 참고하고, 이 도구를 설치하거나 엔진을 이관하자는 제안은 아니다. [Head Transform](https://dev.epicgames.com/documentation/metahuman/metahuman-creator-head-transform-tool-in-unreal-engine), [Head Sculpt](https://dev.epicgames.com/documentation/metahuman/metahuman-creator-head-sculpt-tool-in-unreal-engine), [Blend Tool](https://dev.epicgames.com/documentation/en-us/metahuman/head-blend-controls).
- Blender: 대응하는 mesh에 변형을 전달하는 Surface Deform은 후보 수단 중 하나이며, 서로 멀리 떨어진 표면에서 왜곡 위험이 있다. Grab/Smooth/Relax와 topology-aware 가중치로 형태를 저작하고 shape key로 저장할 수 있다. [Surface Deform](https://docs.blender.org/manual/en/latest/modeling/modifiers/deform/surface_deform.html), [Grab](https://docs.blender.org/manual/en/3.6/sculpt_paint/sculpting/tools/grab.html).
- NetEase F2P (ICCV 2019): 의미 있는 캐릭터 파라미터와 cross-domain 유사성 목적함수를 전제로 한다. 신경망 imitator 학습은 혼로에 당장 필요하지 않다. 형상 공간을 먼저 개선해야 한다는 교훈만 채택한다. [논문](https://arxiv.org/abs/1909.01064).

### 3.2 의미 제어 계약 (P0/P1)

기존 ID 보존이 설계 목적이 되면 안 된다. 기존 58개는 레거시 평가기로 보존하되 신규 UI는 중복 제거하고 실제로 서로 다른 조형에 대응한다. 아래는 필요한 **의미 자유도**의 목록으로, 모두 별도의 슬라이더로 늘리라는 뜻이 아니다. 하나의 검증된 macro가 여러 목표를 충족하거나 marker 드래그로 대체 가능하다. 다만 중요 자유도는 실제로 접근 가능해야 한다.

| 영역 | P0 핵심 | P1 세부 |
|---|---|---|
| 얼굴/광대 | 두상 폭/높이/깊이, 얼굴 폭/길이, 광대 위치/부피, 볼살, 중·하안부 비례 | 이마 기울기, 관자/안면 측면 볼륨 |
| 턱/하악 | 하악각 폭·위치/각도, 하악체 윤곽, 턱끝 폭·길이·전후, **턱끝 뾰족함↔둥글기(곡률/평탄도)**, 턱밑 곡선 | 턱-목 연결·턱밑 부피, 입술-턱 고랑 |
| 코 | **코뿌리 높이(Y)와 돌출(Z)을 구별**, 콧대 폭·깊이·곡률, 코 길이, 코끝 폭·돌출·회전·볼륨, 콧방울 폭·높이, **코 밑/비주와 인중의 연결(각도·곡률)** | 콧구멍 크기/각도, 코끝-콧방울 전이, 좌우 비대칭 |
| 눈 | 안구 크기/위치와 개안 가로·세로 분리, 안쪽/바깥쪽 눈구석, 눈꼬리 각도, 안와 깊이, 홍채 크기, 눈꺼풀 곡선·두께 | 눈꺼풀 주름/눈밑 볼륨, 눈썹뼈, 홍채/동공 재질 |
| 입/인중 | 입 폭·높이·전후, 윗/아랫입술의 독립적 두께/돌출, 인중 길이/깊이, 입꼬리, 닫힌 입의 접촉 | 큐피드 보우, 아랫입술-턱 연결 |
| 머리카락 | 기존 기능 유지, 형태와 얼굴의 간섭만 보정 | 미술적 헤어 재작업은 별도 |

권장 UX: 기본 탭(두상/얼굴, 턱/하악, 코, 눈, 입, 눈썹/헤어), 핵심 조형을 접힘 밖에 우선 배치. 세부 중복은 숨기는 것으로 해결하지 말고 정리. 정면/사선/측면 및 코밑 확대, 기준 초상/시트 토글, 원본/후보 A/B, reset/undo/lock, 요청 및 실제 적용값 표시. 명확한 양방향 라벨(예: 뾰족 ↔ 둥근 턱끝). 사용자 직접 조작을 우선하고 자유형상 marker는 아래 P0 기저가 작동한 뒤 최소 기능만 실증한다. 기존 4인 JSON/UI를 불필요하게 전면 재작성하지 않는다.

### 3.3 구현 구조

1. **Face semantic schema**: 단일 의미 ID/측정량/변위 방향/대상 역할/안전 범위/기준 asset hash/관련 테스트를 선언. 캐릭터별 adapter가 공통 핵심 능력을 만족하는지 자동 coverage 검사. 지원하지 않는 제어는 가짜 slider로 노출하지 않고 사유 및 대체 작업을 명시; 소단에서 P0는 실제 동작 필수. 공용 catalog의 다른 축/인덱스 복제 금지.
2. **실제 shape key / 제어 cage**: 소단 editable .blend 및 의미 영역/edge loop/cage를 먼저 확보. 조각한 양·음의 end shapes를 neutral과 비교해 dense/sparse vertex delta로 export; 비선형 효과는 필요 최소 corrective morph. 필요하면 국소 RBF/ARAP/Laplacian regularization으로 marker를 실제 mesh에 전달하되, 처음부터 복잡한 범용 엔진을 만들지 말 것. 단순 scaling은 맞는 곳에만 유지.
3. **표면의 역할을 분리**: 피부/콧방울/입술/구강/안구/홍채/눈꺼풀/속눈썹/눈썹/귀/목/헤어를 실제 구조에 매핑. 안구는 가능한 rigid/sphere 기반 이동·스케일, eyelid는 sphere에 맞춰 접촉 유지, 홍채는 별도 UV/geometry 제어. 피부에 종속된 속눈썹·눈썹은 표면 correspondence로 이동. 비주와 콧구멍/입술 경계가 없는 topology면 해당 부분을 재구축. normals/tangents/UV/skin/neck seam 및 장비/HPX 접점 검증.
4. **단일 evaluator**: 브라우저와 bake가 같은 immutable base 및 shape deltas/계수를 사용. 기존 R4의 transaction, cache, range rejection, 잠금/Undo, 저장 계약은 재사용. 신규 asset/basis ID와 hash는 반드시 별도. 동일 topology일 때도 저장 migration 검증; topology 교체 시 레거시 후보와 별도 보존하고 의미 피팅으로 명시적으로 이행하며 동일 형상 보장을 거짓 선언하지 않는다.
5. **자유형 marker (P1)**: nose root/bridge/tip/columella, jaw angle/chin, inner/outer canthus 등의 3D marker. 정면 및 측면에서 선택·드래그, 대칭 기본, 미리 정의한 기저를 least squares로 inverse fitting. 어려운 조형은 Blender에서 저작 후 target으로 가져온다. 범용 웹 sculpt editor를 새로 만드는 작업은 범위 밖이다.

### 3.4 자동화 검수 — 요구사항의 단위를 '조형 효과'로 변경

- 전체 58개 전수: min/0/max 및 V8/V9/V10 각 기준에서 요청/적용값, intended landmark/curve signed response, 비대상 영역 누출, 화면 변화, mesh 안정성, 성능/저장 복원 측정. 결과 CSV/JSON(필드 ID/기준/요청/적용/측정/부작용/실패 원인/분류)로 남긴다. 안전 범위 안에서 유효한 변화와 saturation을 구분한다.
- 새 의미 제어의 최소 실증: P0 코뿌리 높이(Y)/전후(Z) 각각, 코끝 회전, 코-인중 전이, 턱끝 곡률, 턱각, 눈 크기/개안/홍채 분리. 예시 기준으로 목표 부위의 측정 변화가 인접 영역과 분명히 구분되고 정·역방향이 의미대로 작동해야 한다. 수치 임계는 실제 모델의 스케일·레퍼런스·사용자 요구 범위로 초기 calibration에서 정하고 문서화한다. 픽셀 차이 또는 최대 displacement만 통과시키지 않는다.
- 최소/중간/최대 표정의 neutral clay 및 textured 정면/45도/측면 montage(헤어 on/off, 코밑 필요 시). 자동 geometry 검사: degeneracy, local inversion, self-intersection 후보, 피부-안구/입술/치아 접촉, 목 seam; 대표 pose만 필수 검수. 단일 endpoint 안전성과 복합 조형의 안전성은 별개.
- 브라우저 slider→실제 geometry→export→reimport 정합. 기존 V8~V10 프리셋 및 다른 3인 회귀를 보존. 적절한 대표 브라우저 테스트 1회 및 실제 배포 대상 확인. 매 작은 변경마다 전체 게임 스테이지/고해상도 스크린샷 검수 반복 금지.
- **Gate A:** 사용자가 의미상 중요하게 요구한 조형이 실제로 가능한 상태가 되기 전 파라 수 증가나 V11 제작 완료를 보고하지 않는다. 필요하다면 먼저 P0 코/턱/눈의 범위를 축소한 vertical slice로 증명 후 나머지로 확장.

## 4. 트랙 B — V10 피팅 실패 원인 및 소단의 새로운 반실사형 얼굴

### 4.1 왜 V10이 수치적으로 좋아졌는데 미술적으로 나빠졌는가

`tools/character-pipeline/fit-sodan-v10.mjs` 코드 기준: 단일 그림의 14개 근사 대응점(눈동자 2, 안/바깥 눈구석 4, 코끝 1, 입꼬리/입술 4, 턱끝 1, 눈썹 2)을 실제 GLB primitive별 seed와 최근접 정점으로 대응한다. 26개 조형 값과 6개 카메라 변수(yaw, pitch, roll, scale, tx, ty)를 함께 좌표하강 탐색한다. 데이터는 28 scalar 좌표이므로 전체 Jacobian의 관측 rank는 최대 28이고, 32개 변수에 대해 관측 정보만으로 유일해를 정할 수 없다(정규화로 최적해를 선택할 수는 있다). 단일 그림의 깊이/occlusion 및 원근 모호성으로 실효 rank는 더 낮을 수 있다. 정규화 `.18`로 V9 주변 ±.8를 탐색하고 마지막에 안전한 gain으로 bake한다. 형상 공간이 같으므로 더 좋은 solver로 교체해도 표현되지 않는 형태는 나오지 않는다.

코뿌리, 콧대 곡선, 콧방울, 비주/인중, 하악각, 턱끝 곡률, 안구/홍채의 상대 크기, 눈꺼풀 전체 곡선에 직접적인 데이터 제약이 없다. 특히 코끝 1점과 턱끝 1점만 맞추면 자연스러운 측면 형상이나 턱의 둥근 곡면을 보장할 수 없다. 시트의 측면 자료는 이 fit에서 사용하지 않는다. V9→V10 보고된 RMS 9.3550→7.9037px(15.5%), robust residual 16.5144→11.1320, V10 최소 면적비 .6283은 기하학적·안전성 결과이지 미형성 검증이 아니다.

| 대표 계수 | V9 | V10 | 가능한 영향(단독 수치 방향) |
|---|---:|---:|---|
| lowerFaceLength | .4215 | .8621 | 하관 연장 증가 |
| jawWidth | -.0438 | -.0657 | 아래턱 좁힘 증가 |
| chinWidth | -.0438 | -.0657 | 턱끝 좁힘 증가 |
| chinProjection | -.1076 | -.2451 | 턱끝 전후 후퇴 증가 |
| radixProjection | .4685 | .3622 | V7 대비 전방으로 남아 있으나 V9보다는 감소(사용자 인상과 단일 계수를 동일시하지 말 것) |
| noseLength | -.4250 | -1.1312 | 코 길이 감소 방향 증가 |
| tipProjection | -.1445 | -.0164 | V9 대비 코끝 전진 방향 |
| lipProjection | -.4361 | -.7517 | 입술 후퇴 증가 |
| eyeSpan | -.0829 | .1608 | 눈 가로 확대 방향 |
| eyeAperture | -.2894 | -.4613 | 개안 세로 축소 방향 |

하관 길이·폭, 코·입 연동 조합이 사용자 피드백과 관련될 가능성이 있다. 위 표는 실제 소스 계수 비교이지 V10의 렌더링을 이번 세션에서 새로 검수한 결과가 아니다. 코뿌리의 '높음'은 전후 돌출과 수직 높이/시각적 연결이 혼동될 수 있으므로 단일 값으로 원인 확정 금지.

### 4.2 제안: 'Vita에 대한 더 큰 워프'가 아닌 반실사형 구조 베이스 저작

Vita 채택의 장점(기존 절차적 모델보다 조화로운 얼굴, 눈/입/목 구조, UV, 연결된 캐릭터 자산)은 보존한다. 그러나 14 primitive 중 얼굴 피부 588 vertices라는 낮은 정점 수 및 고정된 표면 연결, 눈/홍채/라이너 설계, 3D 부피는 원화와 스타일 차이를 만들 수 있다. 적은 정점 자체가 품질 저하의 증명은 아니며 **실제 코밑·눈꺼풀·하악 edge loop로 표현 가능한 형상 범위를 검사**해야 한다. subdivision만으로 해부학적 특징이 생기지는 않는다.

**권장 경로 B1 (우선)**: V8/V9 비교 후 더 나은 후보(사용자 선호 우선)를 시작점으로 선택한다. 기존 V7 기반 자산을 actual Blender editable source로 복구. 피부·안구·홍채·눈꺼풀·속눈썹·입술·목을 분리하여 검토하고, 중립 얼굴을 목표 화풍에 맞게 재조각한다. 필요한 국소 부분만 topology 보강/재구축(코밑, 눈꺼풀, 턱끝/하악). 새로운 의미 morph target도 동시에 authoring. 헤어/몸통/리그/복식/재질은 보존하되 얼굴 형상과 직접 연결된 부분만 조정한다. High-res 작업은 형태 제작용이며 최종 게임 메시는 필요한 밀도로 다시 bake/retopo. 기존 UV/weights를 유지 가능한 부분은 유지한다. 이 단계에서 58개 고정 필드의 제약을 벗어난다.

**대안 B2 (작은 병렬 비교 후보)**: 전문적으로 제작된 반실사 또는 실제 인간 형태의 공개 베이스(MPFB 등에서 자산 권리 및 품질 확인)에서 반실사형 성인 얼굴의 구조를 만들고, Vita/HONRO identity의 부드러운 비례와 특징을 대응점으로 전달한다. donor와 Vita의 vertex index가 다르므로 등록/표면 대응/retopo/shape transfer 필요. 얼굴만 graft하거나 더 적합한 topology를 쓰되, 목/귀/안구/UV/skin/animation 비용을 따져 작은 얼굴-only pilot 후 결정. 기존 과거 베이스로 단순 회귀 금지; 원형 얼굴이 초상과 미술적으로 가까운지 먼저 확인. 추가 라이선스/가입/유료 API가 필요 없는 경로 우선. 권리 미확인 자산 공개 금지.

**실증·선택 게이트:** B1과 B2에 대해 같은 초상/중립 조명·카메라 및 동일 면적의 얼굴-only 비교를 1회 실시한다. 정면/사선/측면에서 하악·코 프로파일·눈 비례가 실제 개선된 후보를 선택한다. B1이 충분하면 B2의 추가 파이프라인 개발을 중단한다. B1에서 필수 코·눈 형태가 기존 topology/표면 구조 때문에 불가능할 경우 B2 또는 해당 지역 retopo를 채택한다. 특정 도구/기법을 장기간 연구하다가 결과물 없이 종료하지 않는다.

### 4.3 형태 우선 제작 절차 — 구체적 내용

1. **Clay pass (피부 텍스처·눈화장·헤어를 최소 표시):** 초상/시트에서 목표 얼굴의 큰 비율, 두상, 광대–하악–턱끝을 맞춘다. 턱끝의 한 점이 아니라 좌우 하악 윤곽의 접선/곡률, 턱끝 폭과 중앙 곡면의 평탄도, 측면에서 아래입술-턱-목 사이의 부피를 확인한다. V8/V9의 조화로운 특성은 유지한다.
2. **Nose structural pass:** 코뿌리 위치, 이마→미간→콧대→코끝 곡선, 코끝 폭 및 각도, 비주/콧방울/콧구멍, 코 밑에서 윗입술까지의 전이. 코끝이 단순 Gaussian 돌기나 피부와 매끈하게 연결된 둔한 쐐기 모양이 되지 않게 해야 한다. 비순각과 코 밑 곡면을 각각 확인하고 개별 특징점/곡선을 등록한다. 실제 초상만으로 완전 측면 깊이는 확정 불가.
3. **Eye structural pass:** 안와 및 실제 안구 위치/크기와 eyelid aperture 독립 제어. 홍채 및 동공의 비례, 위/아래 lid 곡선과 실제 눈구석, 두께, 윗눈꺼풀 접힘과 눈썹뼈. 기존 커다란 애니 눈을 단순 축소하는 것으로 끝내지 않는다. 아이라인/속눈썹의 두꺼운 검정 경계와 과장된 하이라이트는 별도 material/attachment pass에서 자연스럽게 조정. 시선 방향과 neutral expression 유지.
4. **Mouth/material pass:** 인중 고랑과 아랫입술-턱 전이, 입술의 얇은 볼륨 및 입술 접촉. 표면 색을 진하게 그려서 조형을 대체하지 않는다. 자체 제작 피부/홍채/눈썹 재질과 절제된 조명으로 최종 반실사 인상 확보. 실제 초상에 있는 회화적 질감을 유지하며 사진처럼 불필요하게 디테일을 과장하지 않는다.
5. **연동:** 얼굴 완성 전에 전체 복식이나 캐릭터 모션을 새로 만들지 않는다. 대표 3~4 자세에서 목/헤어/눈/입 및 기존 장비/HPX 접점 검수. 사용자 미술 승인 전 정본 asset 교체 금지.

## 5. 자동 피팅 방식 수정 — Shape space + 관측 + 미술 prior

이전 수치 피팅의 발상 자체는 버리지 않는다. 단, 형태 공간을 먼저 확보하고 피팅 목표를 검증한다. 회화 초상→언어→숫자를 반복하는 대신 사용자가 실제 표면 형상을 수정하거나 solver가 정량적으로 목표를 맞출 수 있게 한다.

- 데이터: 승인 초상에서 명확한 landmark 및 curve(턱/하악 외곽, 상·하 눈꺼풀, 입술 경계, 보이는 코의 외곽/전이)를 한 번 신뢰도와 가시성 포함해 주석. 측면 시트는 약한 제약. 카메라와 큰 두상 비율을 우선 정렬하고, 카메라/조형의 무제약 교환을 줄인다. 불확실한 깊이는 해부학적 prior로 제한. 없는 원화 시점을 꾸며 정답으로 만들지 않는다.
- 새 objective: `E = wL E_landmark + wC E_curve + wS E_silhouette + wP E_profile + wA E_anatomy + λ E_prior + μ E_smooth`. 카메라/좌표 정규화, 가시성, robust loss, 부위별 신뢰도와 측정 단위를 명시. E_profile은 측면에서 코뿌리-코끝-비주-인중, 입술-턱, 하악 윤곽에 집중. E_anatomy는 정상 접촉/형상 제약; E_prior는 검수된 반실사 베이스와 해부학적 구조의 불필요한 변형 억제. 단순 pixel loss 또는 임의 미형 점수 금지.
- **Stage-wise fit**: 두상 및 카메라 → 하악/코 → 눈·입 국소 → 필요시 미세 조정. 서로 강하게 중복된 기저를 동시에 무작정 풀지 않는다. 고정 가능한 변수는 고정하고 SVD/잔차로 식별성을 확인. 작은 문제는 numpy/scipy least_squares나 기존 solver 재사용으로 충분하다. 새 학습 프레임워크는 필수 아님.
- Fitting 사전 검증: 알려진 3D 형상을 다른 카메라에서 렌더 후 synthetic recovery; 새 target shape가 기존 B로는 얼마나 재현되지 않는지 보고. 이 시험은 실제 원화/미형의 성능을 입증하지 않지만 solver 및 표현력 확인에 필요하다. 후보 B1/B2 또는 V8/9/10에 대해 동일 평가 세팅으로 loss 순위와 육안 선호가 일치하는지 확인. 그렇지 않다면 objective 재검토.
- LPIPS/DINO 등의 cross-style feature similarity는 나중에 보조로 테스트 가능. 회화와 3D에서 동일 인상에 반응하는지 작은 쌍대비교로 검증하기 전 자동 순위화/미형 점수로 사용하지 말 것.
- **미술 수락은 별도 Gate B:** 같은 각도·스케일·조명에서 V8/V9/V10과 신규 후보 비교, 헤어 없는 clay와 textured 양쪽, 원화와의 정체성/반실사 형상 비교. 사용자가 다시 불만족하면 숫자가 좋더라도 미술 반려로 처리. V10의 실수 반복 금지.

## 6. 실행 순서와 완료 조건

| 단계 | 과업 | 통과 조건 |
|---|---|---|
| G0 | 최신 master 고정, V7 원본 및 V8/9/10 재현, 실제 프리뷰 비교 | 소스·해시·카메라/조명·사용자 피드백 기록. 이전 후보 및 저장 보호 |
| A1 | 58개 전수 동적 audit + 의미 coverage/Jacobian/SVD | 모든 항목의 요청/실제 변화 및 부위별 의미 측정·중복/누락 판정. P0 원인별 조치 연결 |
| B1 | V8/9 비교, Vita 기반 반실사 neutral sculpt (필요시 국소 topology 보강) | clay 비교에서 코/턱/눈의 핵심 형태 개선, 새 shape authoring 가능 |
| B2 | 대안 donor/transfer의 작은 pilot(필요시에만) | B1 대비 장단점 확인 및 하나의 경로 선택 |
| A2 | 공통 의미 schema 및 신규 P0 morph 실제 저작, UI/CLI 연결 | 코/턱/눈의 요구된 독립 조형이 실제로 작동, 다른 인물/legacy 저장 회귀 없음 |
| AB | 다중 제약 fit 및 신규 후보(가칭 V11), 필요 최소 보완 | 관측·안전·시각 평가 별도; V8/V9 대비 개선 증거 및 사용자 수락 |
| Release | 편집용 후보 공개 프리뷰/Pages 검증, 사용자 승인에 따른 별도 게임 통합 | 실제 배포 확인. 승인 전 인게임 정본 변경 금지. HPX/rig/animation 대표 검증 |

A1과 B1은 병렬 진행 가능하나, B1에서 만들어진 형상 및 의미 기저와 A2를 따로 구축해 중복하지 않는다. 단계마다 핵심 산출물을 보존하고, 과도한 실험 파일·전체 브라우저 검수 반복·범위 외 엔진 수정 금지. 정확한 레포 변경, test 및 실패 증거, 미검증 항목을 기록한다.

## 7. 참고 경로 (우선순위 순서, 불필요한 문서 정독 금지)

1. [현행 V7 전용 evaluator / 58개](https://github.com/sys8994/honro/blob/master/topview/face-editor/sodan-v7.mjs), [공용 catalog](https://github.com/sys8994/honro/blob/master/topview/face-editor/catalog.mjs), [view adapter](https://github.com/sys8994/honro/blob/master/topview/face-editor/view.mjs), [V7 view](https://github.com/sys8994/honro/blob/master/topview/face-editor/sodan-v7-view.mjs), [editor UI](https://github.com/sys8994/honro/blob/master/topview/face-editor/editor.mjs), [state](https://github.com/sys8994/honro/blob/master/topview/face-editor/state.mjs), [candidates](https://github.com/sys8994/honro/blob/master/topview/face-editor/candidates.json).
2. [승인 초상](https://github.com/sys8994/honro/blob/master/art/portraits/approved-v1/sodan.png), [소단 시트](https://github.com/sys8994/honro/blob/master/tools/party-forge/references/260916_%EC%86%8C%EB%8B%A8_%EC%BA%90%EB%A6%AD%ED%84%B0%EC%8B%9C%ED%8A%B8.png), [Vita 제작 이력](https://github.com/sys8994/honro/blob/master/art/characters3d/sodan/vita-review/README.ko.md), [V7 기록](https://github.com/sys8994/honro/blob/master/art/characters3d/sodan/vita-review/v7/README.ko.md), [V7 GLB](https://github.com/sys8994/honro/blob/master/topview/face-editor/candidates/sodan-v7.glb).
3. [V10 구현 보고](https://github.com/sys8994/honro/blob/master/game/docs/topview/WORLD_3D_HCE_SODAN_V10_PLAN.ko.md), [V9](https://github.com/sys8994/honro/blob/master/game/docs/topview/WORLD_3D_HCE_SODAN_V9_PLAN.ko.md), [V8](https://github.com/sys8994/honro/blob/master/game/docs/topview/WORLD_3D_HCE_SODAN_V8_PLAN.ko.md), [V10 피팅](https://github.com/sys8994/honro/blob/master/tools/character-pipeline/fit-sodan-v10.mjs), `topview/face-editor/sodan-v{8,9,10}-preset.mjs`, `tools/character-pipeline/fit-sodan-v{8,9,10}.mjs`.
4. [기존 테스트](https://github.com/sys8994/honro/blob/master/topview/tests/hce-sodan-v7.test.mjs), [브라우저 테스트](https://github.com/sys8994/honro/blob/master/topview/tests/hce-sodan-v7-browser.py), `tools/character-pipeline/bake-character.mjs`. 재현: `node tools/character-pipeline/fit-sodan-v10.mjs _local/sodan-v10-fit`; `node --test topview/tests/hce-sodan-v7.test.mjs`; `python topview/tests/hce-sodan-v7-browser.py http://localhost:8765` (별도 HTTP server).
5. 기존 SOP `game/docs/topview/WORLD_3D_CHARACTER_SOP.ko.md`, `game/docs/topview/WORLD_3D_CHARACTER_DONOR_ADAPTATION.ko.md`, `.agents/skills/honro-character-refinement/SKILL.md`, `game/docs/topview/WORLD_3D_HCE_PLAN.ko.md`(필요한 계약만). Vita 원천 [CC0 공지](https://vroid.pixiv.help/hc/en-us/articles/360014900113) 및 레포 V6 권리 기록. 추가 donor/material/texture 각각 권리 확인.

## 8. 검토 범위와 남은 불확실성

**직접 확인:** GitHub master에서 소단 관련 V7~V10 텍스트 코드/기획/프리셋/기존 테스트, 해당 커밋 파일 목록, 승인 초상 및 캐릭터 시트 원본 이미지. 실제 V7 GLB의 피부 primitive POSITION을 읽고 16개 현행 조형 필드의 일부 지점 응답과 7쌍의 유사도를 독립 계산. 현행 58개 필드 정적 전수 목록 작성. 외부 공식 문서의 제작 원리 확인.

**미검증:** 이번 세션에서 V8/V9/V10 실제 렌더를 새로 실행·비교하거나, 사용자 브라우저 상태/Pages를 직접 재현하거나, 전체 58개 조합을 브라우저에서 실측하지 않았다. 정적 분석 및 위의 실제 GLB 부분 수치 검증으로 구조적 누락과 일부 중복을 확인했지만, 모든 slider의 UX 실패 원인 및 실제 미술 결함의 형태를 확정한 것은 아니다. rank·self-intersection·새 topology 필요 여부·실제 후보 품질은 후속 실증 필요. 기존 보고서의 수치·통과 기록은 새 테스트 수행 결과가 아니다. 

**제안상 결정:** V8/V9 비교부터 시작, 초상 미술 우선/시트 측면 보조, Vita 유지 재조형을 우선하고 대체 donor는 작은 비교 실증, 기존 game canonical 보존. 공통 의미 schema와 역할별 shape target은 새로운 설계 제안이며 사용자 최종 승인은 받지 않았다. 레포에는 본 문서를 커밋하거나 앱 코드/모델을 변경하지 않았다.

---

## 9. 다음 세션용 부트스트랩

> HONRO 소단 V10은 미술 반려 상태다. 첨부 핸드오프를 읽고 최신 master를 기준으로 두 작업을 진행하라. (A) 소단 V7 전용 기저가 공용 HCE의 핵심 자유도를 누락한 문제를 해결한다. 58개 전체를 실제 GLB 및 UI에서 의미 조형 기준으로 audit하고, 코/턱/눈 P0 의미 자유도를 우선 새 shape target/adapter로 실증하라. 기존 range 확대나 slider 개수 증가만으로 완료 선언하지 말 것. (B) V8/V9와 V10을 동일 조건에서 비교하고, 더 나은 Vita 기반 후보에서 반실사 중립 얼굴을 다시 저작한다. 기존 기저에 얽매이지 말고 코·눈·하악 구조 및 필요시 국소 topology를 수정하라. 실제 인간형 morph/transfer는 작은 비교 후보로만 검증하라. 승인 초상의 화풍/정체성을 우선하고 캐릭터 시트 측면으로 깊이 제약을 보완한다. 새로운 기저가 작동하기 전 기존 14점 피팅 반복 금지. 미술 검수와 수치 검수를 분리하고, V8/V9/V10·기존 저장·다른 3인·인게임 정본을 보존하라. 최소 관련 문서만 읽고, 변경 사항/검증 결과/실패/미검증/사용자 승인 필요 항목을 기록하라. 사용자 승인 없는 인게임 모델 승격 금지.
