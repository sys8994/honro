# PERF-VEG Step 1·2 · 역사 측정과 재현 원자료

> 당시 비교판·SwiftShader·저작 원천의 역사 측정이다. 현재 규격은 [성능 정본](WORLD_3D_PERF_VEG_PLAN.ko.md)이 직접 소유한다. 아래35°·소나무 투사체 비차단과6삼각형 카드/브랜치 전용 인계는 당시 기록이며 이후HPX/CTE-Q·Step 2의22삼각형 카드로 대체됐다. 과거표를 현행 물리·실기 성능 합격으로 사용하지 않는다.

[Step 2 구현과 검수](#step-2--자연물-변형과-절벽-접지)

검토 브랜치는 `codex/perf-veg-step1`이다. 기획 기준 `41557b19`와 CTE1.9 완료판 `571910f0`를 통합한 `ba03610`을 비교 기준으로 사용했다. 구현 계측 기준은 `5af5a3f`다. [Step 1 상세 명세](WORLD_3D_PERF_VEG_PLAN.ko.md#9-통합-상태와-유효한-후속-범위) · [CTE1.9 검증](WORLD_3D_CTE19_STATUS.ko.md)

## 실행과 조작

1. 아래 비교판 재현은 해당 고정SHA에서만 수행한다. 현재 저작은 최신 정본·기존 에디터를 사용한다.
2. 저장소 루트에서 `python -m http.server 3000`을 실행한다. [혼로 맵에디터](http://localhost:3000/topview/editor/)
3. 편집기의 **파일 → 열기**에서 `topview/evidence/perf-veg/pine-pass-500.hmap.json`을 고른다. CTE1.9 물가와 잠긴 바위, 숲 사이 이동로, 설오와 적이 들어 있다. [밀집 산림 검수 지도](../../../topview/evidence/perf-veg/pine-pass-500.hmap.json)
4. **장식물** 계층에서 소나무를 클릭하거나 드래그해 심는다. `Esc`로 선택, `Enter`로 선택 속성, `Delete`로 삭제한다. `Ctrl+Z`와 `Ctrl+Y`로 획 전체를 되돌리거나 다시 적용한다. `C`에서 왼쪽 드래그로 회전하고 오른쪽 드래그로 패닝한다. 휠 확대·축소에 따라 같은 개체의 LOD가 바뀐다.
5. `F5`를 눌러 실제 전투로 들어간다. 중앙 길에서 설오를 이동시키고 적 쪽으로 조준한다. 상단 **편집기로 돌아가기**로 현재 지도 편집을 이어 간다.

## 구현

- 객체 편집은 해당 행과 겹치는 배치만 검사하고 지속 인스턴스 배치에 적용한다. CTE 에디터와 게임에서 같은 에셋, 배치 렌더러, 화면 크기 기준을 쓴다. 엄격한 F5 패킷은 현재 원본에서 컴파일한다.
- 4m 배치 인덱스에 원과 회전된 기초의 전체 범위를 등록한다. 기존 작성 순서, 서로 다른 지지면 높이, 물 밑 접지 판정이 유지된다. 고도·재질·void 수정 때 바뀐 셀의 인접 접지를 갱신하고 먼 접지를 재사용한다. 절벽 구성이나 연결 구조가 바뀌면 지지면을 다시 만들며, 수심에 민감한 배치는 새 물 판정을 확인한다.
- 반복 에셋은 18m 구역별로 제출하고 화면 크기 120/45/16 CSS px를 기준으로 전환한다. 전환에는 12% 히스테리시스를 적용한다. 변경 슬롯만 행렬 GPU 버퍼에 쓰고 용량이 모자랄 때만 확장한다. 게임의 정적 그림자에는 별도 간소화 메시를 사용한다. 선택·배우 가림은 공유 시각 프록시가 담당하고 이동·투사체는 기존 CTE 규격을 따른다.

## 에셋

| 원천 등록 ID | LOD 0 / 1 / 2 / 3 삼각형 | 근경 재질 |
|---|---:|---|
| `pine_a`, `pine_b` | 2,108 / 1,234 / 380 / 6 | 기존 줄기·뿌리·가지와 ART-Q2 수관, 수피 균열의 색·법선·거칠기 |
| `rock_small`, `rock_large` | 129 / 77 / 38 / 24 | 기존 ART-Q2 화강암 윤곽, 풍화 결의 색·법선·거칠기 |
| `shrub` | 108 / 66 / 30 / 6 | 기존 관목 잎의 방향을 따른 색과 법선 디테일 |

소나무 A/B와 바위 크기별 등록은 각 계열의 메시와 재질을 공유하며 기존 크기 규격을 적용한다. 소나무·관목의 가장 먼 단계는 기존 형상을 구운 교차 카드와 알파 테스트를 사용한다. 12개 GLB는 총 2.08MB다. [에셋 규격](../../../topview/src/world3d-prop-lods.mjs) · [같은 크기로 확대한 LOD 검수표](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/perf-veg/asset-lod-review.webp)

Blender 4.3.2와 Blender Python의 NumPy·Pillow에서 `blender -b --factory-startup -t 4 --python-exit-code 1 --python tools/environment/build-veg-lods.py`로 제작한다. 저장소의 `pine-compact`, `pine-canopy-q2`, `rock-q2`, `structures` 및 CC0 화강암 텍스처를 원본으로 사용한다. [Blender 제작 원본](../../../tools/environment/build-veg-lods.py)

## 검증

- Chromium 156.0.8078.79, 1280×800, DPR 1, MSAA 4, ANGLE Vulkan SwiftShader에서 같은 지도와 시점을 사용했다. 편집 캔버스는 1044×688, F5 전장은 1280×637이다. 수계, 배우, 광원과 그림자 설정을 고정했고 두 판본에서 브라우저의 모션 감소 설정을 켰다.
- Chromium에서 줄기를 클릭해 배치 ID를 선택하고 속성에서 회전했다. 복사·붙여넣기, 삭제로 겹침 오류 해제, Undo·Redo로 진단 복원을 확인했다. 다섯 번의 편집 갱신에서 전체 패킷 컴파일은 0회였으며 갱신당 1–2개 배치를 검사했다.
- 실제 WebGL에서 같은 구역의 소나무 여덟 그루 중 한 그루를 수정하자 줄기와 수관 행렬 버퍼에 각각 64바이트가 갱신됐다. 별도 정적 그림자는 첫 렌더에서 생성하고 카메라 이동 후 재사용했다.
- Shapely가 설치된 Python으로 표준 빌드 `npm run build`를 완료했다. 선별 Node 검사 49건을 통과했다. 기존 CTE 패킷의 정규 JSON·gzip 왕복, 배치 순서와 기초 반경, 지역 접지 재검사, 물속 지면과 0.5m 보행, 사선 연결로, 30Hz 탄도, 인스턴스 슬롯과 열린 구조물의 선택을 포함한다.

```sh
node --test topview/tests/{cte,cte-placement-index,cte-depth-movement,cte-domains,cte-editor-hydrology-cache,cte-editor-placement-edit,cte-editor-playtest,cte-structure-fit,world3d-prop-batches,world3d-object-art,world3d-ballistics}.test.mjs
```

## 밀집 산림 성능 비교

| 장면 | 컬러 드로 호출 전 → 후 | 컬러 삼각형 전 → 후 | SwiftShader 타이머 p50 / p95 전 → 후 (ms) |
|---|---:|---:|---:|
| 에디터 300그루 | 12 → 69 | 667,436 → 431,090 | 1,315 / 1,484 → 875 / 1,172 |
| 에디터 500그루 | 12 → 77 | 1,089,036 → 687,491 | 1,955 / 3,376 → 1,265 / 1,451 |
| F5 500그루 | 17 → 32 | 1,096,025 → 654,808 | 1,507 / 1,618 → 1,254 / 1,580 |
| 에디터 1,000그루 부하 검수 | 12 → 79 | 2,143,036 → 1,342,947 | 3,545 / 4,262 → 2,042 / 2,480 |
| F5 1,000그루 부하 검수 | 17 → 32 | 2,150,025 → 1,285,100 | 2,300 / 2,656 → 1,814 / 1,998 |

500그루 F5 첫 정적 그림자 패스의 삼각형은 1,054,753개에서 173,901개로 줄었다. 드로 호출은 4회에서 44회로 늘었다. F5 컬러 프레임 CPU 제출 p50/p95는 2.3/19.3ms에서 1.9/5.4ms였다. 타이머 쿼리는 지원됐으며 기록된 표본에서 disjoint는 0이었다.

| 실제 편집 입력 | 전체 컴파일 전 → 후 | 첫 모델 WebGL 제출까지 전 → 후 |
|---|---:|---:|
| 50그루에서 한 그루 추가 | 2 → 0회 | 124.7 → 24.9ms |
| 500그루에서 한 그루 추가 | 1 → 0회 | 226.6 → 10.0ms |
| 500그루에서 25그루 연속 드래그 | 26 → 0회 | 259.6 → 7.8ms |

500그루에서 한 그루를 추가할 때 인스턴스 슬롯 2개와 WebGL 부분 업로드 128바이트만 갱신했다. 25그루 획에서 전체 모델 재생성은 25→0회, 미니맵 갱신은 26→1회였다. 44개의 버퍼 부분 업로드는 합계 2,816바이트였다. 드래그 전체 입력 전달은 SwiftShader에서 60.02→35.05초였다. 첫 모델 제출은 렌더 호출 진입으로 측정했다. 완료 프레임 간격과 타이머 원자료는 별도로 기록했다.

500그루 F5에서 우클릭해 설오가 중앙 길을 이동했다. 두 판본에서 같은 조건으로 실행한 30Hz 평사의 첫 탄착은 예상점과 일치했다. 개선판의 마우스 조준·충전·발사도 실제 탄착과 화면 가이드의 위치가 일치했다. 포격 버튼으로 AIM-3D에 들어가 후방 카메라에서 조준선, 수관과 그림자를 확인한 뒤 전술 시점으로 돌아왔다. [실제 마우스 발사](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/perf-veg/after-f5-mouse-shot.jpg) · [AIM-3D 포격 시점](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/perf-veg/after-f5-artillery.jpg)

0·50·100그루 보조 표본도 원자료에 포함된다. 각 밀도의 원천 SHA-256과 시작 카메라를 대조했고, 두 판본 모두 브라우저 페이지 오류가 없었다. [개선 전 원자료](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/perf-veg/before-run.json) · [개선 후 원자료](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/perf-veg/after-run.json)

```sh
node topview/tests/perf-veg-fixture.mjs /tmp/perf-veg-maps
python topview/tests/perf-veg-browser.py --base http://127.0.0.1:3000 --label after \
  --fixtures /tmp/perf-veg-maps --out /tmp/perf-veg-after --with-close
```

개선 전은 `ba03610`을 별도 작업 트리에서 HTTP로 제공하고 같은 계측 스크립트의 `--base`, `--label before`, `--out`을 바꿔 실행한다. [브라우저 재현 스크립트](../../../topview/tests/perf-veg-browser.py)

## 같은 시점의 실제 화면

| 장면 | 개선 전 | 개선 후 |
|---|---|---|
| 300그루 편집 | [스크린샷](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/perf-veg/before-editor-300.jpg) | [스크린샷](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/perf-veg/after-editor-300.jpg) |
| 500그루 편집 | [스크린샷](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/perf-veg/before-editor-500.jpg) | [스크린샷](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/perf-veg/after-editor-500.jpg) |
| 500그루 F5 전투 | [스크린샷](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/perf-veg/before-f5-500.jpg) | [스크린샷](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/perf-veg/after-f5-500.jpg) |
| 숲길 근경 | [스크린샷](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/perf-veg/before-editor-close.jpg) | [스크린샷](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/perf-veg/after-editor-close.jpg) |

넓은 시점에서 숲 가장자리와 물가의 실루엣이 이어진다. F5의 중앙 길과 나무의 접지 위치는 같고, 간소화된 그림자는 잎 사이의 세부 명암이 조금 다르다. 같은 9.48m 시야의 근경에서 확인한 소나무 세 그루는 LOD0, 길가 바위는 LOD1이었다. [근경 카메라와 메시 통계](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/perf-veg/after-close-camera.json)

## 남은 문제

- 구역별 제출은 일부 시점의 드로 호출과 예약 행렬 버퍼를 늘린다. 500그루 에디터 행렬 버퍼는 98,304→119,296바이트였다. 에디터 카메라 프레임 간격 p50은 2,040→1,287ms로 줄었고 p95는 3,879→4,044ms로 늘었다. 실제 하드웨어 GPU와 모바일 기기의 프레임·전력은 미측정이다.
- 최원거리 소나무·관목은 카드의 여러 면이 겹치는 형상이다. 16 CSS px 아래에서 사용하며, 확대 검수표에서는 교차면 모양과 진해진 수관이 드러난다.
- 검수 도중 마스터에 CAM-Q1 `0841ae9`가 추가됐다. 이번 브랜치는 착수 시 통합한 기준과 같은 카메라 구현으로 계측했다. 후속 통합에서는 `world3d-props.mjs`의 LOD별 재질과 시각 프록시에 CAM-Q1의 가림 제외 규칙을 연결하고, 포격 시점에서 투명 처리와 실제 탄도 충돌을 함께 확인해야 한다.

## Step 2 인계

- 등록 ID와 기존 로컬 뿌리, +Y 상향 에셋 계약을 유지한다. 같은 모델의 네 단계와 그림자·선택 프록시는 동일한 월드 배치 원점을 공유한다.
- 다음 단계의 자세 변화는 공유 배치 키와 슬롯에 추가하고 위치·회전·배율 갱신 경로를 재사용한다. 실제 지지면 값이 바뀌면 영향을 받는 객체의 렌더 경계, 선택과 그림자 프록시, 전술 배치 판정을 함께 검수한다.

## Step 2 · 자연물 변형과 절벽 접지

검토 브랜치는 `codex/perf-veg-step2`다. Step 1 완료판 `8ad1c5c0`과 CAM-Q1을 포함한 기획판 `be19d1d7`을 `889050b`에서 통합했다. 검수 중 마스터에 추가된 UI 타이포그래피 기획 `47fec06`도 반영했다. [Step 2 상세 명세](WORLD_3D_PERF_VEG_PLAN.ko.md)

### 실행과 조작

1. 검토 브랜치의 저장소 루트에서 `python -m http.server 3000`을 실행한다. [맵에디터](http://localhost:3000/topview/editor/)
2. **파일 → 열기**에서 Step 1의 500그루 지도를 연다. **장식물** 계층에서 소나무나 바위를 고르고 클릭·드래그하면 개체마다 배율, 방위각, 색조와 형상이 정해진다. 커서를 옮기는 동안 미리보기의 Seed는 유지된다. [500그루 지도](../../../topview/evidence/perf-veg/pine-pass-500.hmap.json)
3. 좌측 **배치 설정**에서 자산별 자동 랜덤, 배율 범위, 랜덤 방위각, 색조, 변형 강도와 경사 접지를 조절한다. 고급 항목에서 다음 Seed, 부위별 범위와 고정값을 지정한다. 자동 랜덤을 꺼도 경사 접지는 따로 설정할 수 있다.
4. 경사 접지를 켠 소나무나 바위로 절벽의 실제 측면을 클릭한다. `Esc`로 선택하고 `Enter`로 속성을 열면 절벽 상대 높이, 배율·방위각, Seed와 부위별 값을 수정할 수 있다. 여러 자연물의 Seed 재추첨과 속성 변경도 한 번에 적용한다. `Ctrl+Z`와 `Ctrl+Y`로 되돌리거나 다시 적용한다.
5. `F5`를 눌러 같은 원천의 전투를 연다. 조준 중 **포격** 버튼으로 CAM-Q1 시점을 확인한다.

### 구현과 저장

- 소나무의 뿌리, 줄기, 가지와 수관은 Step 1 공유 GLB에 연속적인 부위 가중치를 적용한다. 줄기 굽힘, 가지 폭과 수관 폭을 바꾸며 연결부는 같은 변형을 따른다. 바위와 관목·양치류·풀은 접촉부를 고정하고 상부 형상을 바꾼다. 색조 강도는 별도로 적용한다.
- 바위는 실제 지지 삼각면을 읽고 주변 접촉 샘플의 법선을 사용해 정렬한다. 소나무는 밑동이 접촉면 법선 방향으로 나온 뒤 상부가 세계 위쪽으로 돌아선다. 수직 벽에서는 수관이 암체 밖으로 나올 여유도 계산한다. 건물 기초, 35° 보행 한계, 0.5m 보행 수심과 기존 소나무의 투사체 비차단은 유지한다.
- 절벽 부착은 `attachment.kind: "cliff"`와 원천 `edge`, 노출 `side`, 길이 비율 `along`, 높이 비율 `heightRatio`로 저장한다. 노출 면의 방향과 위치는 현재 높이의 양쪽 팬에서 계산한다. 절벽이 사라지거나 반대로 향하면 오류를 표시한다. 배치 검사는 바위의 기울어진 탄착 볼륨과 높이 구간을 확인한다.
- 배율·방위각과 `variation`의 프로필 판본, Seed, 강도, 확정 계수를 HMAP에 저장한다. 미지 판본의 저장 값은 보존한다. F5와 CLI는 같은 배치 검사와 패킷 규격을 사용한다. 복사·회전·크기 조정과 스탬프는 절벽 참조를 따라가며, 대응하는 참조가 끊기면 원래 값을 남겨 배치 검사에서 확인할 수 있다.

### CAM-Q1 통합과 Step 1 보완

- 인스턴스의 변형된 월드 좌표에서 CAM-Q1 영역을 계산한다. 동일한 공유 재질의 마스크 위에 국소 디더를 적용하고 시각 선택 광선은 가려진 교점을 건너뛴다. 뒤의 불투명한 교점은 계속 검사한다. 전술 충돌과 그림자는 기존 물리와 그림자 계약을 따른다.
- 두 vec4 슬롯으로 변형 계수를 전달한다. 같은 자산의 Seed마다 메시나 재질을 할당하지 않는다. 슬롯 삭제 교환, 버퍼 확장, LOD 이동에서 계수와 ID를 유지한다. 형태가 바뀐 배치의 경계와 선택 프록시는 CPU에서 같은 변형으로 갱신하며 그림자 패스는 동일한 계수로 월드 자세를 복원한다.
- 근경에서 기존 Step 1 메시와 재질을 사용한다. 가장 먼 소나무 카드는 굽은 밑동과 줄기를 표현할 수 있도록 세로로 분할해 6→22삼각형으로 조정했다. [제작 스크립트](../../../tools/environment/build-veg-lods.py)

### 실제 화면

| 장면 | 캡처 |
|---|---|
| 500그루 지도 근경, 같은 배율과 카메라 | [형태 변형 끔](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/perf-veg-step2/forest-variation-off.jpg) · [형태 변형 켬](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/perf-veg-step2/forest-variation-on.jpg) |
| 형태 변형을 켠 500그루 실제 전투 | [F5 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/perf-veg-step2/forest-500-f5.jpg) · [마우스 발사](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/perf-veg-step2/forest-500-f5-shot.jpg) |
| 에디터에서 직접 배치한 경사와 절벽 | [0~90° 배치](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/perf-veg-step2/slopes-0-to-90.jpg) · [수직 절벽 근경](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/perf-veg-step2/cliff-contact.jpg) |
| 같은 근경 에셋의 0·20·35·50·70·90° 접지와 그림자 | [WebGL 비교표](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/perf-veg-step2/asset-slope-review.webp) |
| 같은 AIM-3D 후방 위치의 가림과 배우 선택 | [가림 마스크 미적용 비교](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/perf-veg-step2/cam-cutaway-opaque.jpg) · [CAM-Q1 적용](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/perf-veg-step2/cam-cutaway-on.jpg) |

근경 숲의 뿌리 위치와 지면은 같고, 수관 폭과 가지가 뻗는 위치는 Seed에 따라 달라진다. 90° 비교에서 소나무 밑동은 벽 밖으로 나와 위로 굽고 바위는 벽면 방향을 따른다. [에디터에서 저작한 경사·절벽 지도](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/perf-veg-step2/slope-yard-painted.hmap.json)

### 500그루 집중 계측

Step 1의 같은 500그루 원천에 변형 값만 추가해 비교했다. Chromium SwiftShader, 1280×800, DPR 1과 같은 카메라 입력을 사용했다. 형태 변형을 켠 기존 배치는 강도 0.65다. 한 그루 추가 비교에서는 배율 0.8과 방위각을 고정했다.

| 500그루 에디터 | 변형 끔 | 변형 켬 |
|---|---:|---:|
| 컬러 드로 호출 | 77 | 81 |
| 컬러 삼각형 | 687,491 | 715,472 |
| SwiftShader 타이머 p50 / p95 (ms) | 1,313 / 3,014 | 1,374 / 3,006 |
| 프레임 간격 p50 / p95 (ms) | 1,382 / 3,180 | 1,334 / 6,078 |
| 변형 속성 버퍼 수 | 230 | 230 |
| 한 그루 추가 시 전체 지도 컴파일 | 0 | 0 |
| 한 그루 추가 시 편집 갱신 CPU (ms) | 3.1 | 2.5 |
| 한 그루 추가 시 첫 모델 WebGL 제출 (ms) | 12.9 | 1,418.7 |

변형 범위의 크기가 달라지며 일부 객체의 컬링과 LOD가 달라졌다. 첫 모델 제출에서 변형을 켠 단일 표본이 진행 중인 소프트웨어 프레임을 기다렸다. 각 표본은 화면 픽셀 표시 완료와 구분한다.

실제 마우스 연속 드래그는 고유 Seed와 계수 세트 25개를 만들었다. 6회 증분 편집에서 25개 배치를 검사하고 전체 패킷 컴파일은 0회였다. WebGL 부분 업로드는 90건, 합계 5,184바이트였다. 속성에서 Seed를 유지한 채 강도와 줄기 값을 수정했고, 획 단위 Undo·Redo와 내보내기·재열기를 확인했다. [자동 식재 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/perf-veg-step2/forest-auto-paint.jpg) · [원시 계측](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/perf-veg-step2/step2-run.json)

### 검증

- 에디터에서 소나무와 바위를 0·20·35·50·70° 사면과 90° 절벽에 직접 놓았다. 50°는 사선 경사였다. 좌측 미리보기와 확정 배치의 배율·방위각·Seed를 대조했다. 절벽에 놓은 바위의 상대 높이와 회전을 바꾸고 Undo·Redo한 뒤 JSON으로 다시 열었다. Ctrl+드래그로 같은 면에서 상대 높이를 0.62→0.415로 옮긴 뒤 Seed 보존과 Undo를 확인했다.
- AIM-3D의 같은 후방 시점과 커서 좌표에서 실제 선택 함수는 CAM-Q1으로 가려진 교점을 건너뛰고 설오를 반환했다. 비교를 위해 계측 코드에서 가림 마스크만 잠시 끄면 배우가 가려져 선택되지 않았다. 전술 시점으로 돌아온 뒤 실제 우클릭 이동을 확인했다. [CAM-Q1 선택과 이동 원자료](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/perf-veg-step2/cam-cutaway-receipt.json)
- 경사 시험장의 실제 F5 전투에서 마우스로 조준하고 충전 후 평사를 발사했다. 화면 가이드와 첫 실제 탄착의 거리는 0m였다. [경사 시험장 발사](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/perf-veg-step2/slope-yard-f5-shot.jpg)
- 500그루 모두에 변형을 적용한 F5 전장에서 장식물 506개를 로드했다. 컬러 패스는 대표 화면 34드로와 749,668삼각형을 제출했고 정적 그림자는 한 번 구웠다. 우클릭 이동, 실제 마우스 평사와 30Hz 예상점 일치(0m), 같은 편집 원천으로 복귀를 확인했다. [전투·편집 원시 검수](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/perf-veg-step2/step2-run.json)
- 실제 저작한 경사 지도에서 CLI와 F5 로더의 파생 자세 12개, 충돌 메시와 패킷 판본 `cte1-811407641348e406`이 일치했다. 별도 검사는 바위 탄착, 소나무 뒤 절벽 탄착, 걸을 수 없는 50·70° 사면, 물 밑 지면에 붙는 관목의 높이 및 0.5m 보행 수심을 확인했다.
- 표준 `npm run build`와 선별 Node 검사 62건이 통과했다. 배치 순서, Seed, 절벽 회전·반전·크롭·복사·스탬프, 예전 CTE 패킷, 수계 캐시, 각 LOD의 변형 경계, 색·그림자와 CAM-Q1 선택을 포함한다.

```sh
node topview/tests/perf-veg-step2-fixture.mjs /tmp/perf-veg-step2-maps
python topview/tests/perf-veg-step2-browser.py --base http://127.0.0.1:3000 \
  --fixtures /tmp/perf-veg-step2-maps --out /tmp/perf-veg-step2-evidence
node topview/tools/cte-map-cli.mjs validate topview/evidence/perf-veg-step2/slope-yard-painted.hmap.json
```

### 남은 범위

- 소프트웨어 렌더러에서 프레임 꼬리 지연이 남았다. 실제 GPU와 모바일 기기의 프레임과 전력은 미측정이다.
- 절벽 접촉 원이 끊긴 면을 걸치거나 바깥쪽이 막혀 있으면 배치 검사에 표시한다. 그림자·선택·전술 충돌은 가벼운 형상을 쓰므로 잎이나 암석 표면의 세부 윤곽과 차이가 있다.
