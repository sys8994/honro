# 혼로 PERF-VEG Step 1 · 밀집 산림 렌더링과 편집

검토 브랜치는 `codex/perf-veg-step1`이다. 기획 기준 `41557b19`와 CTE1.9 완료판 `571910f0`를 통합한 `ba03610`을 비교 기준으로 사용했다. 구현 계측 기준은 `5af5a3f`다. [Step 1 상세 명세](WORLD_3D_PERF_VEG_PLAN.ko.md#9-실행-마일스톤--3단계-통합-2026-12-03-사용자-후속-결정) · [CTE1.9 검증](WORLD_3D_CTE19_STATUS.ko.md)

## 실행과 조작

1. `git fetch origin`을 실행하고 `git switch --track origin/codex/perf-veg-step1`로 검토 브랜치를 연다. 로컬에 같은 이름의 브랜치가 있으면 `git switch codex/perf-veg-step1`을 사용한다.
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

소나무 A/B와 바위 크기별 등록은 각 계열의 메시와 재질을 공유하며 기존 크기 규격을 적용한다. 소나무·관목의 가장 먼 단계는 기존 형상을 구운 교차 카드와 알파 테스트를 사용한다. 12개 GLB는 총 2.08MB다. [에셋 규격](../../../topview/src/world3d-prop-lods.mjs) · [같은 크기로 확대한 LOD 검수표](../../../topview/evidence/perf-veg/asset-lod-review.webp)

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

500그루 F5에서 우클릭해 설오가 중앙 길을 이동했다. 두 판본에서 같은 조건으로 실행한 30Hz 평사의 첫 탄착은 예상점과 일치했다. 개선판의 마우스 조준·충전·발사도 실제 탄착과 화면 가이드의 위치가 일치했다. 포격 버튼으로 AIM-3D에 들어가 후방 카메라에서 조준선, 수관과 그림자를 확인한 뒤 전술 시점으로 돌아왔다. [실제 마우스 발사](../../../topview/evidence/perf-veg/after-f5-mouse-shot.jpg) · [AIM-3D 포격 시점](../../../topview/evidence/perf-veg/after-f5-artillery.jpg)

0·50·100그루 보조 표본도 원자료에 포함된다. 각 밀도의 원천 SHA-256과 시작 카메라를 대조했고, 두 판본 모두 브라우저 페이지 오류가 없었다. [개선 전 원자료](../../../topview/evidence/perf-veg/before-run.json) · [개선 후 원자료](../../../topview/evidence/perf-veg/after-run.json)

```sh
node topview/tests/perf-veg-fixture.mjs /tmp/perf-veg-maps
python topview/tests/perf-veg-browser.py --base http://127.0.0.1:3000 --label after \
  --fixtures /tmp/perf-veg-maps --out /tmp/perf-veg-after --with-close
```

개선 전은 `ba03610`을 별도 작업 트리에서 HTTP로 제공하고 같은 계측 스크립트의 `--base`, `--label before`, `--out`을 바꿔 실행한다. [브라우저 재현 스크립트](../../../topview/tests/perf-veg-browser.py)

## 같은 시점의 실제 화면

| 장면 | 개선 전 | 개선 후 |
|---|---|---|
| 300그루 편집 | [스크린샷](../../../topview/evidence/perf-veg/before-editor-300.jpg) | [스크린샷](../../../topview/evidence/perf-veg/after-editor-300.jpg) |
| 500그루 편집 | [스크린샷](../../../topview/evidence/perf-veg/before-editor-500.jpg) | [스크린샷](../../../topview/evidence/perf-veg/after-editor-500.jpg) |
| 500그루 F5 전투 | [스크린샷](../../../topview/evidence/perf-veg/before-f5-500.jpg) | [스크린샷](../../../topview/evidence/perf-veg/after-f5-500.jpg) |
| 숲길 근경 | [스크린샷](../../../topview/evidence/perf-veg/before-editor-close.jpg) | [스크린샷](../../../topview/evidence/perf-veg/after-editor-close.jpg) |

넓은 시점에서 숲 가장자리와 물가의 실루엣이 이어진다. F5의 중앙 길과 나무의 접지 위치는 같고, 간소화된 그림자는 잎 사이의 세부 명암이 조금 다르다. 같은 9.48m 시야의 근경에서 확인한 소나무 세 그루는 LOD0, 길가 바위는 LOD1이었다. [근경 카메라와 메시 통계](../../../topview/evidence/perf-veg/after-close-camera.json)

## 남은 문제

- 구역별 제출은 일부 시점의 드로 호출과 예약 행렬 버퍼를 늘린다. 500그루 에디터 행렬 버퍼는 98,304→119,296바이트였다. 에디터 카메라 프레임 간격 p50은 2,040→1,287ms로 줄었고 p95는 3,879→4,044ms로 늘었다. 실제 하드웨어 GPU와 모바일 기기의 프레임·전력은 미측정이다.
- 최원거리 소나무·관목은 카드의 여러 면이 겹치는 형상이다. 16 CSS px 아래에서 사용하며, 확대 검수표에서는 교차면 모양과 진해진 수관이 드러난다.
- 검수 도중 마스터에 CAM-Q1 `0841ae9`가 추가됐다. 이번 브랜치는 착수 시 통합한 기준과 같은 카메라 구현으로 계측했다. 후속 통합에서는 `world3d-props.mjs`의 LOD별 재질과 시각 프록시에 CAM-Q1의 가림 제외 규칙을 연결하고, 포격 시점에서 투명 처리와 실제 탄도 충돌을 함께 확인해야 한다.

## Step 2 인계

- 등록 ID와 기존 로컬 뿌리, +Y 상향 에셋 계약을 유지한다. 같은 모델의 네 단계와 그림자·선택 프록시는 동일한 월드 배치 원점을 공유한다.
- 다음 단계의 자세 변화는 공유 배치 키와 슬롯에 추가하고 위치·회전·배율 갱신 경로를 재사용한다. 실제 지지면 값이 바뀌면 영향을 받는 객체의 렌더 경계, 선택과 그림자 프록시, 전술 배치 판정을 함께 검수한다.
