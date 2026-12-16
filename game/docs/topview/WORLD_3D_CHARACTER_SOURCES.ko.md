# 인물 3D 제작: 무료 자산·도구 선정과 검증 기록

조사일: 2026-12-04 (KST). 적용 정본: [캐릭터 SOP](WORLD_3D_CHARACTER_SOP.ko.md). 설오 초기 제작 기록은 [캐릭터 SOP §18.2](WORLD_3D_CHARACTER_SOP.ko.md#182-설오-첫-제작에서-계승한-규격과-현재-상태).

> **원천·권리 조사 이력.** 아래 시점별 출고·복구 명령과 수치는 당시 버전에만 해당한다. 현재의 기준 파일과 감량 레시피는 [1막 종결](WORLD_3D_CHARACTER_ROLLOUT_PLAN.ko.md#1막-종결-기준)과 [SOP §12.3](WORLD_3D_CHARACTER_SOP.ko.md#123-감량-우선순위)을 따른다.

## 목차

1. 결정과 검증 범위
2. 기본 제작 도구와 인체
3. 실제 확보한 무료 모션
4. 요구 동작별 지원 범위
5. 대안과 제외 이유
6. 기존 혼로 소스와 레퍼런스

## 1. 결정과 검증 범위

**기본 조합은 Blender + MPFB CC0 인체 + Quaternius UAL 1/2 무료 Standard CC0 모션 + KayKit Free1.1의 CC0 활 동작 후보 + 혼로 전용 복식/장비/접촉 동작 저작이다.** 인체와 모션을 서로 다른 적합한 원천에서 가져오고 Blender에서 통합한다. 모든 요소를 한 패키지가 완성해 준다고 가정하지 않는다.

아래는 12월4일 최초 조사 자체의 수행 범위다. 후속 실제 제작·채택/미채택은 §8과 현재 SOP에 구별한다.

최초 조사는 다음을 실제 수행했다.

- 공식 제작자·프로젝트의 기능과 라이선스 문서 확인.
- 제작자 Quaternius가 OpenGameArt에 공개한 무료 ZIP 두 개 다운로드, 내부 `License.txt` 확인, ZIP/GLB SHA-256 계산, GLB animation 배열과 skin joint 수 검사.
- KayKit 제작자의 공식 무료 다운로드로 Free1.1 ZIP 확보, 내부 CC0 라이선스/해시/활 clip과23-joint rig 확인. 로그인·결제 없음.
- 혼로 기준 commit `008487177a96d49c3cba5f65818c57941d11a47f`의 관련 문서·런타임·manifest·전체 tree 확인.
- 설오 승인 초상화와 전신 시트 다운로드, SHA-256 재계산과 실제 이미지 열람.

**최초 조사 시 하지 않은 것:** MPFB 설치/인체 생성, 외부 모션을 혼로 리그에 리타기팅, GLB의 실제 동작 재생·미술 판정, 설오 메시/게임 코드 교체, 실제 하드웨어 성능 검증. 아래 '채택'은 제작 입력·방법의 선정이며 최종 미술 합격이 아니다.

## 2. 기본 제작 도구와 인체

### 2.1 Blender

무료 오픈소스 제작 도구이며 프로그램 라이선스와 제작 출력의 권리를 구분한다. Python으로 메시·armature·constraints·actions·렌더·export를 제어하는 재현 경로를 사용한다. 기존 혼로 SOP에는 Blender4.3.2 사용 이력이 있다. 새 작업은 실제 설치 버전과 MPFB 호환성을 확인해 조합을 고정하며, 이 문서는 실행하지 않은 최신 버전 호환을 보장하지 않는다.

- [Blender 라이선스](https://www.blender.org/about/license/)
- [Blender glTF 매뉴얼](https://docs.blender.org/manual/en/latest/addons/scene_gltf2.html)

glTF는 최종 변형과 지원되는 애니메이션을 전달하는 포맷이다. Blender의 제작 제어기·모든 제약·의복 시뮬레이션이 Three.js에 자동 전달되는 것으로 취급하지 않는다. 필요한 결과를 베이크하고 실제 로더에서 왕복 검증한다.

### 2.2 MPFB: 인체·체형·의복 맞춤의 기본

공식 라이선스는 프로그램 코드 GPLv3와 기본 인체/targets/rigs/동봉 그래픽 자산 CC0를 분리한다. UI와 스크립트로 만든 모델 출력에도 권리를 주장하지 않는다고 설명한다. 외부 사용자가 올린 모든 옷·텍스처가 자동으로 CC0인 것은 아니다.

- [공식 LICENSE](https://github.com/makehumancommunity/mpfb2/blob/master/LICENSE.md)
- [무료 사용 FAQ](https://static.makehumancommunity.org/mpfb/faq/is_it_really_free.html)
- [Blender Extensions 배포](https://extensions.blender.org/add-ons/mpfb/)
- [시스템 자산 묶음의 자산별 라이선스](https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html)

문서 확인 시 MPFB2.0.18은 Blender4.2 이상 대상으로 안내된다. 실제 채택 버전은 설치·왕복 검증 후 lock에 기록한다. 혼로에는 이미 HM08의 사용 기록이 있으므로 기존 적법 원천을 우선 확인한다.

| 편집 작업 | 공식적으로 확인 가능한 인터페이스 | 혼로의 추가 작업 |
|---|---|---|
| 인체 생성·체형 변화 | `HumanService`, `TargetService`, 모프 targets | 신장·두신·얼굴·몸 비례를 승인 원화와 실제 치수로 맞춤 |
| rig 생성 | built-in rig, Rigify 예제 | 제어리그/출고 변형리그 분리, 현재 bone 소비자와 호환 |
| 의복 장착·refit | `add_mhclo_asset`, `ClothesService` | 겹옷·소매·긴 밑단 topology/웨이트를 직접 교정 |
| 자산 저작 | MPFB 내 MakeClothes/MakeTarget 등 | 한국 복식의 큰 형태와 장비는 혼로가 저작 |
| 재생성 | JSON/MHM 직렬화와 스크립트 예제 | 버전·설정·자산 hash·편집 `.blend`를 함께 보존 |

- [공식 스크립팅 예제](https://github.com/makehumancommunity/mpfb2/blob/master/script_samples/index.md)
- [HumanService](https://github.com/makehumancommunity/mpfb2/blob/master/docs/services/humanservice.md)
- [ClothesService](https://github.com/makehumancommunity/mpfb2/blob/master/docs/services/clothesservice.md)
- [의복 생성 절차](https://static.makehumancommunity.org/mpfb/docs/assets/creating_clothes.html)
- [자산 저작 개요](https://static.makehumancommunity.org/mpfb/docs/assets/asset_creation_intro.html)

선정 이유는 '자동으로 예쁜 인간을 만든다'가 아니다. **신체 파라미터와 옷 맞춤을 에이전트가 반복해서 조절할 수 있고, 실패한 조정을 되돌릴 수 있는 구조**이기 때문이다. 관절·형태·한국 복식의 미술 문제는 별도의 검수와 수정이 필요하다.

### 2.3 최적화 도구

glTF Transform은 MIT 도구로 CLI/API를 제공한다. `inspect`, `validate`, 중복/미사용 데이터 제거, animation resample, meshopt와 geometry 단순화 등을 선택 사용할 수 있다. 문서도 일반 `optimize` 기본값이 모든 장면에 적합하지 않다고 설명한다. 현행 socket·무기 객체·스킨과 로더 확장을 보존하면서 채택한다.

- [공식 CLI](https://gltf-transform.dev/cli)
- [MIT 라이선스](https://github.com/donmccurdy/glTF-Transform/blob/main/LICENSE.md)
- [Meshoptimizer](https://github.com/zeux/meshoptimizer)

### 2.4 FACE-FIT 얼굴 원천

Blender 4.3.2에서 Blender Studio **Human Base Meshes v1.4.1**의 `GEO-head_animation_realistic` 메시와 좌우 안구의 중심을 읽었다. `.blend`의 `README` 텍스트 블록은 제작·배포용 메시 자산 전체에 CC0를 명시한다. 이 조건에서 상업 이용, 수정 및 파생 메시 재배포가 가능하다. 별도 `License` 블록이 설명하는 Rain 리그는 사용하지 않았다. 눈의 메시·정점색, 눈썹, 흉터, 수염은 혼로 제작 도구에서 형상에 맞췄다. [공식 Blender 데모 및 자산](https://www.blender.org/download/demo-files/) · [고정 다운로드](https://ftp.halifax.rwth-aachen.de/blender/demo/asset-bundles/human-base-meshes/human-base-meshes-bundle-v1.4.1.zip) · [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)

| 파일 | SHA-256 |
|---|---|
| `human-base-meshes-bundle-v1.4.1.zip` | `811f43accbb31a88266d932f8f5563b2d13586fca0ba2693aad1f5fe582b3515` |
| `human-base-meshes-bundle-v1.4.1/human_base_meshes_bundle.blend` | `3c121505651140ceb4d69fd1d8923f7788ffadd81672f5be14845a5f2c75c137` |

레포 루트에서 `$FACE_TMP`를 작업 디렉터리로 사용한다. 압축 내부 `.blend`를 `studio.blend`로 추출한다. `face_fit.py`에서 `.blend` 해시를 검사한다. 다음은 두 캐릭터의 동일한 재생성 경로다. `actor` 값은 `seolo` 또는 `hwigyeom`이며, 편집 장면에서 얼굴을 다시 다듬은 경우 두 `git show` 중 GLB만 추출하고 첫 Blender 명령을 생략할 수 있다.

```sh
body_base=fadcadb38b10fc37de3d061f51b76a41d22af4fa
motion_base=748f9e0a754f0162905c4484c8d59556846baa23
git show "$body_base:art/characters3d/$actor/$actor.blend" > "$FACE_TMP/before.blend"
git show "$motion_base:topview/assets/characters3d/$actor.glb" > "$FACE_TMP/before.glb"
blender -b --python-exit-code 1 -P tools/character-pipeline/face_fit.py -- \
  --actor "$actor" --studio "$FACE_TMP/studio.blend" --input "$FACE_TMP/before.blend" --output "$FACE_TMP/edit.blend"
blender -b --python-exit-code 1 -P "tools/character-pipeline/export_$actor.py" -- \
  --input "$FACE_TMP/edit.blend" --output "$FACE_TMP/skin.glb" --geometry-only
npm exec --yes --package=@gltf-transform/cli@4.2.1 -- gltf-transform meshopt \
  "$FACE_TMP/skin.glb" "$FACE_TMP/packed-skin.glb" --level medium
python tools/character-pipeline/keep_actor_motion.py "$FACE_TMP/before.glb" "$FACE_TMP/packed-skin.glb" "$FACE_TMP/$actor.glb"
```

설오는 export의 `--geometry-only`에 `--batch-body --without-extras`를 추가한다. 설오 Meshopt에는 `--quantization-volume scene --quantize-position 16 --quantize-normal 12 --quantize-color 12 --quantize-weight 12`를 추가한다. `keep_actor_motion.py`가 기존 출고 리그·소켓의 이름, 계층, 로컬 변환을 검사하고 새 스킨에 기존 압축 모션을 연결한다. 최종 검수는 `gltf-transform copy`로 Meshopt를 풀어 만든 임시 GLB에서 `review/render_face_fit.py`의 `registered portrait front left right side` 뷰를 촬영한다. 갓과 헤어를 벗겨 구조를 볼 때는 `edit.blend`의 `--optimized` 무광 뷰를 사용한다.

### 2.5 FACE-FIT V3 Lite 실증

MPFB2 `d9648f3257a0b9712281d466245f30d656250154`의 `base.obj`와 `targets/*.target.gz`를 직접 읽는다. `LICENSE.ASSETS.md`에서 CC0를 확인한 파일이며 확장 설치 없이 사용한다. 고정 ZIP의 SHA-256은 `a40865ba247e1a1887df44c7f9f1dfa33c511275581997292d480a71d9144822`다. NumPy 2.3.5, SciPy 1.17.0, Blender 4.3.2에서 실행했다. [고정 MPFB ZIP](https://codeload.github.com/makehumancommunity/mpfb2/zip/d9648f3257a0b9712281d466245f30d656250154) · [자산 라이선스](https://github.com/makehumancommunity/mpfb2/blob/d9648f3257a0b9712281d466245f30d656250154/LICENSE.ASSETS.md) · [SciPy least_squares](https://docs.scipy.org/doc/scipy/reference/generated/scipy.optimize.least_squares.html)

`$FACE_TMP`에 고정 `mpfb.zip`과 위 절의 Studio `studio.blend`를 둔다. 첫 명령은 HM08의 원래 정점과 33개 제어를 확인하는 복원 시험을 실행한다. `$actor`에는 `hwigyeom` 또는 `seolo`를 지정한다. 원화 좌표, 모델 표면을 지정하는 렌더 좌표, 정합 정보와 범위는 해당 인물의 `face-reference.v1.json` 및 `face-fit.v3.json`에 있다. 새 인물은 승인 이미지와 중립 모델을 같은 화면에 정합해 이 관측값을 기록한다.

```sh
git show "6dcdcc7:art/characters3d/$actor/$actor.blend" > "$FACE_TMP/v2.blend"
git show "6dcdcc7:topview/assets/characters3d/$actor.glb" > "$FACE_TMP/v2.glb"
python tools/character-pipeline/fit_face_v3.py --archive "$FACE_TMP/mpfb.zip" --synthetic \
  --prepare-native "$FACE_TMP/hm08.npz"
blender -b --python-exit-code 1 -P tools/character-pipeline/face_fit_v3_blender.py -- \
  --actor "$actor" --input "$FACE_TMP/v2.blend" --studio "$FACE_TMP/studio.blend" --basis "$FACE_TMP/basis.npz"
python tools/character-pipeline/fit_face_v3.py --mode studio --basis "$FACE_TMP/basis.npz" \
  --reference "art/characters3d/$actor/face-fit.v3.json" --output "$FACE_TMP/fit.npz" --metrics "$FACE_TMP/fit.json"
blender -b --python-exit-code 1 -P tools/character-pipeline/face_fit_v3_blender.py -- \
  --actor "$actor" --input "$FACE_TMP/v2.blend" --basis "$FACE_TMP/basis.npz" --fit "$FACE_TMP/fit.npz" \
  --output "$FACE_TMP/edit.blend"
```

원생 HM08 시험 경로는 첫 Blender 명령의 `--studio` 대신 `--native "$FACE_TMP/hm08.npz"`를, 최적화의 `--mode studio` 대신 `--mode hm08`을 사용한다. HM08에 별도로 대응시킨 모델 표면 주석과 범위를 준비한다. 휘겸의 원생 후보에서는 랜드마크 감소와 별개로 하관·수염의 인상이 퇴행했다. Studio 출력에서는 V2의 원래 형상식을 표본화하고 눈꺼풀과 안구 접촉부 및 목 연결부를 제한했다. Studio 정점에 HM08 모프 인덱스를 쓰지 않는다.

생성한 `edit.blend`를 §2.4의 geometry-only → Meshopt → `keep_actor_motion.py` 순서로 내보낸다. `keep_actor_motion.py`의 모션 입력은 이번에 추출한 `$FACE_TMP/v2.glb`다. `gltf-transform copy`로 디코딩한 기존 GLB와 후보 GLB를 `review/render_face_fit.py --fit-camera "$FACE_TMP/fit.json" --views registered front three-quarter side`로 같은 카메라에서 촬영한다. V3 실증에서는 당시의 원화·미형 비교, 장비 소켓·HPX 수치·삼각형 수를 기록했다.

### 2.6 FACE-FIT V4 검수 후보

`face-fit.v4.json`에 승인 초상 및 현재 렌더에서 각각 추적한 픽셀 곡선과 영역을 둔다. 좌표는 해당 인물 `face-reference.v1.json`의 정방형 초상 크롭을 600px로 정규화한 값이다. 휘겸의 별도 옆모습은 승인 전신 시트 원본 픽셀과 그 카메라를 기록한다. 설오의 시트에서는 동등한 옆모습을 확보하기 어려워 코·입·턱 깊이에 Studio V2 정점의 약한 사전 제약을 적용했다. §2.4의 CC0 Studio 원천에서 휘겸 얼굴의 수염 없는 피부색을 재현한다.

§2.5대로 Studio `basis.npz`와 V3 `fit.json`을 만든 뒤 다음 명령을 실행한다. 두 번의 Blender 적용 중 두 번째 실행의 `--appearance`가 홍채·눈썹, 피부 음영 및 입술·수염 피팅을 추가한다.

```sh
pipeline=tools/character-pipeline
actor_art="art/characters3d/$actor"
git show "1902dec:$actor_art/$actor.blend" > "$FACE_TMP/v3.blend"
git show "1902dec:topview/assets/characters3d/$actor.glb" > "$FACE_TMP/v3.glb"
blender -b --python-exit-code 1 -P "$pipeline/face_fit_v4_blender.py" -- \
  --input "$FACE_TMP/v3.blend" --prepare "$FACE_TMP/v3-surface.npz" \
  --actor "$actor" --studio "$FACE_TMP/studio.blend" --v2-basis "$FACE_TMP/basis.npz"
python "$pipeline/fit_face_v4.py" --mesh "$FACE_TMP/v3-surface.npz" --basis "$FACE_TMP/basis.npz" \
  --traces "$actor_art/face-fit.v4.json" --card "$actor_art/face-reference.v1.json" \
  --v3-fit "$FACE_TMP/fit.json" --output "$FACE_TMP/v4-geometry.npz" --metrics "$FACE_TMP/v4-fit.json"
python "$pipeline/paint_face_v4.py" --actor "$actor" --mesh "$FACE_TMP/v3-surface.npz" \
  --fit "$FACE_TMP/v4-geometry.npz" --traces "$actor_art/face-fit.v4.json" \
  --card "$actor_art/face-reference.v1.json" --v3-fit "$FACE_TMP/fit.json" \
  --output "$FACE_TMP/v4-appearance.npz" --report "$FACE_TMP/v4-appearance.json"
blender -b --python-exit-code 1 -P "$pipeline/face_fit_v4_blender.py" -- \
  --input "$FACE_TMP/v3.blend" --fit "$FACE_TMP/v4-geometry.npz" --output "$FACE_TMP/v4-geometry.blend"
blender -b --python-exit-code 1 -P "$pipeline/face_fit_v4_blender.py" -- \
  --input "$FACE_TMP/v3.blend" --fit "$FACE_TMP/v4-geometry.npz" \
  --appearance "$FACE_TMP/v4-appearance.npz" --output "$FACE_TMP/v4-appearance.blend"
```

§2.4의 출고 절차로 각 후보를 내보내며 `keep_actor_motion.py`에 이번에 추출한 `v3.glb`를 사용한다. `v4-fit.json`은 V3·모프·모프와 국소 변형의 부위별 오차 및 접점·변형을 기록하며, 당시 출고 판단에는 고정 조건의 익명 비교를 사용했다.

설오·휘겸 실증에서 17개 Studio 모프에 국소 변형을 더해 눈꺼풀과 입술 곡선의 오차를 줄였고, 기존 애니메이션 77개와 HPX 형상을 보존했다. 두 차례의 익명 검수에서는 설오의 입과 턱·목 전이, 휘겸의 윗입술·하관을 다중 시점에서 지적했다. 당시 두 인물은 `1902dec` 판본을 유지했고 V4 산출물은 검수 후보로 남겼다.

### 2.7 Beauty First 두상 후보

§2.4의 고정 CC0 Studio 파일에서 설오는 `GEO-head_sculpting_realistic`, 휘겸은 `GEO-body_male_realistic`의 두상과 해당 안구 위치를 사용했다. 비교에는 별개의 `GEO-head_stylized`와 §2.5의 CC0 MPFB HM08을 포함했다. Generic Head의 예시 키는 소스 탐색 중 확인했다. Studio의 리그·텍스처와 외부 서비스는 필요하지 않다. MPFB 비교는 설오 `asian-male-young=.78`, `caucasian-male-young=.15`, 휘겸 `asian-male-young=.55`, `asian-male-old=.24`, `caucasian-male-young=.13`으로 §2.5의 `load_mpfb`를 호출했다.

선정된 두상에 관한 중립 렌더의 관측은 `art/characters3d/$actor/beauty-fit.json`에 있다. `lipGapMm`은 중립 입술 림의 중앙 목표이며 코앞이 보이는 상·하 림만 사용한다. `eyeClearanceMm`은 안구의 바깥쪽 법선을 따른 부호 있는 허용 구간이다. 설오 측면은 선정된 조형의 깊이를 기준으로 유지했다. 후보 검수에는 고정된 V3 카메라를 사용한다.

```sh
pipeline=tools/character-pipeline
actor_art="art/characters3d/$actor"
case "$actor" in
  seolo) donor=sculpt ;;
  hwigyeom) donor=body ;;
esac
git show "1902dec:$actor_art/$actor.blend" > "$FACE_TMP/v3.blend"
git show "1902dec:topview/assets/characters3d/$actor.glb" > "$FACE_TMP/v3.glb"
blender -b --python-exit-code 1 -P "$pipeline/face_fit_v4_blender.py" -- \
  --input "$FACE_TMP/v3.blend" --prepare "$FACE_TMP/original.npz"
blender -b --python-exit-code 1 -P "$pipeline/beauty_head.py" -- "$actor" --source "$donor" \
  --baseline "$FACE_TMP/original.npz" --studio "$FACE_TMP/studio.blend" \
  --output "$FACE_TMP/donor.blend" --renders "$FACE_TMP/audition"
blender -b --python-exit-code 1 -P "$pipeline/face_fit_v4_blender.py" -- \
  --input "$FACE_TMP/donor.blend" --prepare "$FACE_TMP/donor.npz"
blender -b --python-exit-code 1 -P "$pipeline/beauty_head.py" -- "$actor" \
  --basis-from "$FACE_TMP/donor.npz" --output "$FACE_TMP/beauty-basis.npz"
python "$pipeline/fit_face_v4.py" --mesh "$FACE_TMP/donor.npz" --basis "$FACE_TMP/beauty-basis.npz" \
  --traces "$actor_art/beauty-fit.json" --card "$actor_art/face-reference.v1.json" \
  --v3-fit "$FACE_TMP/fit.json" --output "$FACE_TMP/beauty.npz" --metrics "$FACE_TMP/beauty-fit.json"
blender -b --python-exit-code 1 -P "$pipeline/face_fit_v4_blender.py" -- \
  --input "$FACE_TMP/donor.blend" --fit "$FACE_TMP/beauty.npz" --output "$FACE_TMP/fitted.blend"
blender -b --python-exit-code 1 -P "$pipeline/beauty_graft.py" -- "$actor" --input "$FACE_TMP/v3.blend" \
  --candidate "$FACE_TMP/fitted.blend" --fit "$FACE_TMP/beauty-fit.json" --output "$FACE_TMP/edit.blend"
```

`fit.json`은 §2.5에서 얻은 V3 카메라다. 마지막 `edit.blend`는 §2.4의 geometry-only·Meshopt·기존 모션 이식으로 내보낸다. 공급자를 바꿀 때는 같은 카메라에서 상·하 눈꺼풀과 입술이 실제로 보이는 표면을 다시 추적한다.

실증에서는 설오 두상 3종과 휘겸 4종을 먼저 무광으로 비교했다. 설오의 선정 후보는 입술선·하관이 부드러워졌고 휘겸은 넓은 하악과 단단한 입매를 얻었다. 최종 독립 재검수에서는 두 인물의 눈매와 헤어 경계, 휘겸의 수염을 지적했다. 해당 실증 `9f39188`에서는 V3 출고 자산을 유지했다.

### 2.8 Aesthetic Prior 표준 두상

Male Young은 Studio 조형용 실사 두상, Male Mature는 Studio 실사 남성 신체의 두상, Female Adult는 Studio 실사 여성 신체의 두상에서 시작한다. 동일 축과 Blender 미터 좌표로 정렬하고, 세 파일에 얼굴·안구·눈썹을 컬렉션 에셋으로 묶었다. `Studio neutral`과 `Aesthetic Prior` Shape Key를 보존했다. `profiles.json`의 수치는 캐릭터에 쓸 출발값이며 의료 규격이나 문화권 전체의 기준이 아니다. §2.4의 고정 Studio CC0 파일을 사용했다. [표준 두상과 파라미터](../../../art/characters3d/aesthetic-priors/)

| 자료 | 적용 및 이용 조건 |
|---|---|
| Nakamura·Watanabe의 Zenodo 6422437 | 레코드의 CC0와 남녀 CG 얼굴 영상·평정 CSV의 메타데이터를 확인했다. 파일 요청은 403으로 실패했다. 연결 논문은 성별 인상과 미형성의 효과를 분리할 수 있다는 결과를 설명한다. 표준 두상에서 연령·캐릭터의 강인함을 눈·입·턱의 미형 조정과 분리했다. [데이터](https://zenodo.org/records/6422437) · [논문](https://www.nature.com/articles/s41598-020-73472-8) |
| Sano·Kawabata 2023 | CC BY 4.0 공개 논문의 눈·코·얼굴 윤곽 결과를 참고했다. 형상 회귀의 설명력은 네 집단에서 약 3.65–5.19%로, 눈을 무조건 크게 하거나 통계상의 평균 위치에 수렴시키지 않았다. 연구 결과는 눈꺼풀의 접촉, 광대 전이, 얼굴 전체의 비례를 확인하는 방향으로 사용했다. [논문](https://www.nature.com/articles/s41598-023-47084-x) |
| OSF b8taz | Study1a, Study1b, Study2 보충 자료 목록을 확인했다. 프로젝트와 파일 목록에 재사용 라이선스가 표시되지 않아 배포 원천으로 사용하지 않았다. [보충 자료](https://osf.io/b8taz/) |
| Rhee·Dhong·Yoon 2009 | 공개 초록의 한국 연예인 정면 표본 30명에서 하안면·눈 높이·입술·하악의 집단 차이를 확인했다. 측면 깊이와 범용 인상을 정할 근거가 부족해 여성 표준의 타원형 하악과 남성 표준의 서로 다른 턱 폭을 살펴보는 데 사용했다. 사진·표본 파일은 사용하지 않았다. [논문](https://doi.org/10.1007/s00266-008-9257-0) |

제작 루트에서 다음 명령을 실행한다. 기존 배우 원본과 V2 Studio 정점 차례는 §2.5의 원래 입력과 재현 명령을 사용한다. 기존 배우 파라미터는 각 얼굴의 출고 토폴로지에 적용한다.

```sh
pipeline=tools/character-pipeline
for model in male-young male-mature female-adult; do
  blender -b --python-exit-code 1 -P "$pipeline/aesthetic_head.py" -- \
    --standard "$model" --studio "$FACE_TMP/studio.blend" --output "$FACE_TMP/$model.blend"
done
git show "1902dec:art/characters3d/$actor/$actor.blend" > "$FACE_TMP/v3.blend"
git show "1902dec:topview/assets/characters3d/$actor.glb" > "$FACE_TMP/v3.glb"
blender -b --python-exit-code 1 -P "$pipeline/aesthetic_head.py" -- --actor "$actor" \
  --studio "$FACE_TMP/studio.blend" --input "$FACE_TMP/v3.blend" --neutral-basis "$FACE_TMP/basis.npz" \
  --output "$FACE_TMP/edit.blend" --report "$FACE_TMP/aesthetic-shape.json"
```

§2.4대로 `edit.blend`를 내보내고 `v3.glb`의 기존 모션을 연결한다. 표준은 `review/render_face_fit.py --bare-head --views front three-quarter side`로 확인할 수 있다. 기존·후보 GLB의 다각도 비교와 보완 및 출고는 [SOP §11.4.1](WORLD_3D_CHARACTER_SOP.ko.md#1141-aesthetic-prior-인간형-얼굴)을 적용한다.

## 3. 실제 확보한 무료 모션

### 3.1 권리와 무료 등급

Quaternius 공식 FAQ는 팩마다 CC0 또는 QAL을 사용하고, 개별 페이지 및 다운로드 내부 `.txt`에서 확인하도록 안내한다. QAL은 자산 자체의 재배포를 제한한다. 이를 모든 과거 CC0 자산에 자동 적용하거나, 반대로 모든 현재 팩이 CC0라고 가정하지 않는다.

- [공식 FAQ](https://quaternius.com/faq.html)
- [QAL 원문](https://quaternius.com/license.html)
- [UAL1 공식 페이지](https://quaternius.com/packs/universalanimationlibrary.html) / [제작자 itch 페이지](https://quaternius.itch.io/universal-animation-library)
- [UAL2 공식 페이지](https://quaternius.com/packs/universalanimationlibrary2.html) / [제작자 itch 페이지](https://quaternius.itch.io/universal-animation-library-2)

아래 두 파일은 **제작자 배포 페이지와 내부 라이선스가 모두 CC0**다. `.blend` 제작 원본을 포함하는 유료 Source판은 구매하지 않았다. 무료 GLB/FBX를 Blender로 가져와 편집 제어 구조를 추가하고 새 `.blend`로 저장하는 경로를 사용한다.

### 3.2 고정 가능한 파일 정보

| 항목 | UAL1 Standard 검증본 | UAL2 Standard 검증본 |
|---|---|---|
| 제작자 배포 | [OpenGameArt UAL1](https://opengameart.org/content/universal-animation-library) | [OpenGameArt UAL2](https://opengameart.org/content/universal-animation-library-2) |
| ZIP 다운로드 | [universal_animation_librarystandard.zip](https://opengameart.org/sites/default/files/universal_animation_librarystandard.zip) | [universal_animation_library_2standard.zip](https://opengameart.org/sites/default/files/universal_animation_library_2standard.zip) |
| 크기 | 14,541,205 bytes | 10,257,419 bytes |
| 내부 LICENSE | `Animation Library[Standard]/License.txt` | `Universal Animation Library 2 [Standard]/License.txt` |
| 내부 라이선스 | CC0 1.0 Universal | CC0 1.0 Universal |
| 확인한 animation 배열 | 46개 = T-pose1 + 45항목 | 43개 = T-pose1 + 42항목 |
| 확인한 skin joint 수 | 53 | 65 |

ZIP SHA-256:

```text
UAL1 18ff1a7215f4852b320203e8aaf02a1578b5c8eef9027fbaedfcedc7b85a3ac2
UAL2 ec0e40d6d78fe9aaad59e322f40865a8675c22f0745e291622e54520391a9217
```

애니메이션 포함 GLB:

```text
UAL1 path: Animation Library[Standard]/Godot/AnimationLibrary_Godot_Standard.glb
UAL1 sha256: 1b7bf67866360665426bb99e4c71bd619f19b408453c24e30f0c3071601eee5c

UAL2 path: Universal Animation Library 2 [Standard]/Unreal-Godot/UAL2_Standard.glb
UAL2 sha256: 0815dd05531cae9bc313fc9c0ba81330bc72f8e19ec45f73738e74ddc5796a43
```

UAL2에는 animation이 없는 female mannequin GLB도 있다. 그 파일을 애니메이션 라이브러리로 잘못 고르지 않는다. 다운로드 후 위 값을 재검증하며 공급 파일이 바뀌면 내부 목록/라이선스를 다시 읽는다.

**45+42는 87개 완전히 다른 동작이라는 뜻이 아니다.** Root motion 변형 등 중복 계열이 포함된다. 광고의120+/130+는 전체 유료 등급까지 포함한 범위다. 또한 위 OpenGameArt 파일은 최신 itch 변경 이력보다 오래되었다. 이후 rig 명명·FPS·root motion 수정이 있었으므로 '최신 버전 검증 완료'라고 하지 않는다. 이 자료를 시작점으로 쓰고 실제 후보의 타이밍·뒤틀림을 교정하거나, 새 무료 파일을 확보해 동일 절차로 별도 핀한다.

### 3.3 네 주인공의 보행·저준비 및 복식 마감

UAL1 Godot Standard CC0의 `Walk_Formal_Loop`을 설오·담허, `Walk_Loop`을 휘겸·소단, `Jog_Fwd_Loop`을 네 인물에 사용한다. 기존 모션과 장비 접점을 유지하며 슬리브의 큰 면, 여밈과 밑단, Aesthetic Prior 얼굴 일부와 Idle에서 준비로 넘어가는 구간을 편집했다. [저작 보폭과 검수 기준](WORLD_3D_CHARACTER_SOP.ko.md#82-걷기와-달리기)

당시 마감 원천은 각 인물의 편집 가능한 `art/characters3d/<id>/<id>.blend`다. 마감 적용 자체는 Blender 4.3.2에서 기준 원천과 §3.2의 `ual1.glb`로 재현한다. `$CHAR_SCRATCH`는 로컬 작업 폴더다.

```sh
actor=seolo # damheo, hwigyeom 또는 sodan
git show "63d34637b1d2c242443db266159262784a4cc61f:art/characters3d/$actor/$actor.blend" > "$CHAR_SCRATCH/$actor-before.blend"
blender -b --python-exit-code 1 -P tools/character-pipeline/refine_hero_finish.py -- "$actor" \
  --input "$CHAR_SCRATCH/$actor-before.blend" --ual1 "$CHAR_SCRATCH/ual1.glb" \
  --output "art/characters3d/$actor/$actor.blend" --receipt "$CHAR_SCRATCH/$actor-gait.json"
```

각 인물 `SOURCES.md`의 Blender export와 GLB 압축 명령을 사용한다. 담허·소단은 `sample_caster.mjs`, 휘겸은 `sample_hwigyeom.mjs`로 장비·기예 데이터를 먼저 표본화한다. 그 뒤 아래 순서로 마감 보폭과 HPX 사망 형상을 갱신한다. 설오의 조준 발사 원점은 기존 배포 테이블과 새 GLB 표본의 차이가 0.1mm 미만으로, 기존 게임 좌표를 사용한다.

```sh
node tools/character-pipeline/sample_hero_finish.mjs "$actor" "$CHAR_SCRATCH/$actor-gait.json"
node topview/tools/sample-actor-geometry.mjs --model "$actor"
node topview/tools/build-actor-geometry.mjs --check
```

## 4. 요구 동작별 지원 범위

아래 클립명은 위 ZIP의 GLB에서 실제 확인했다. 적용 설명은 혼로 설계 결정이며, 해당 동작의 미술 품질이 통과됐다는 뜻은 아니다.

| 요구 | 실제 입력 | 남은 작업 |
|---|---|---|
| 자연스러운 걷기 | UAL1 `Walk_Loop`, `Walk_Formal_Loop` | 체형 리타기팅, 게임 속도/보폭, start/stop/turn, 지형 접지 |
| 조깅·달리기 | UAL1 `Jog_Fwd_Loop`, `Sprint_Loop` | 인물별 상체·무기 자세, 전환과 이동 규칙 연결 |
| 점프/착지 | UAL1 `Jump_Start`, `Jump_Loop`, `Jump_Land`; UAL2 `NinjaJump_Start`, `NinjaJump_Idle_Loop`, `NinjaJump_Land` | 실제 높이·속도에 맞춤. 낙하/큰 충격 착지는 별도 변형 필요 |
| 앉기/일어서기 | UAL1 `Sitting_Enter`, `Sitting_Idle_Loop`, `Sitting_Exit` | 실제 의자·지면 높이, 발·소품 접촉 |
| 대화/몸짓 | UAL1 `Idle_Talking_Loop`, `Sitting_Talking_Loop`, `Interact`; UAL2 `Idle_FoldArms_Loop`, `Yes` | 장면과 인물성에 맞는 선택·억제, 필요한 고유 제스처 추가 |
| 물건 집기 | UAL1 `PickUp_Table`, `Fixing_Kneeling` | 바닥의 활 집기와 내려놓기는 타깃/몸 높이가 달라 직접 저작 |
| 검 기본/돌진 | UAL1 `Sword_Attack`, `Sword_Attack_RM`, `Sword_Idle`; UAL2 `Sword_Dash_RM`, `Sword_Regular_A/B/C`, A/B recoveries, `Sword_Regular_Combo`, `Sword_Block` | 칼의 평면·방향·골반/흉곽·타격 시점. 낮은 도약 횡베기는 커스텀 액션 |
| 활 당김/고도 조준 | UAL 두 무료 파일에는 없음. 별도로 검증한 KayKit Free1.1에는 Draw/Aiming/Release와 Up 변형 존재 | §5.1의 후보를 리타기팅하고 쇄골·손가락·양손/시위 접촉과 실제 고도 범위를 보완 |
| 납도/발도 | **위 두 무료 파일에는 없음** | 실제 칼집 입구·검/손 접촉과 socket 상태 전환 저작 |

대부분의 모션을 곧바로 적용할 수 있다는 약속 대신, **기본 이동과 일반 동작의 초안을 절약하고 고유 동작에 제작 시간을 집중하는 조합**으로 채택한다.

## 5. 대안과 제외 이유

### 5.1 KayKit Character Animations: 파일 검증을 마친 활 초안

[제작자 페이지](https://kaylousberg.itch.io/kaykit-character-animations)는161개 동작, 무료 FBX/GLTF, CC0, 활을 포함한 원거리 동작을 안내한다. `.blend` 원본은 유료다. 제작자 스스로 KayKit 체형을 대상으로 하므로 다른 인체에서는 보기 좋지 않을 수 있다고 설명한다.

공식 무료 다운로드의 **Free1.1** 항목을 로그인·결제 없이 받아 내부 `KayKit_Character_Animations_1.1/License.txt`의 CC0를 확인했다. ZIP 크기14,858,957 bytes, 공개 upload ID는 `15799903`이다. 일시적인 서명 다운로드 URL을 영구 주소로 저장하지 말고 제작자 페이지와 무료 항목에서 취득한다.

```text
ZIP sha256: 65882f31f905ad2e953819648a59287cdeab8f623908d5ef701971d3758be20f
활 파일: KayKit_Character_Animations_1.1/Animations/gltf/Rig_Medium/Rig_Medium_CombatRanged.glb
GLB sha256: 7fef1fc0e7b0feafd34b8e12d23f514c8c1f9d068047a691b854b56f1774dff5
```

실제 clip명은 `Ranged_Bow_Aiming_Idle`, `Ranged_Bow_Draw`, `Ranged_Bow_Draw_Up`, `Ranged_Bow_Idle`, `Ranged_Bow_Release`, `Ranged_Bow_Release_Up`이다. 별도 `Rig_Medium_MovementAdvanced.glb`에는 `Running_HoldingBow`도 있다. 이 이름들의 존재를 실제 혼로의 활 동작 품질 합격으로 해석하지 않는다.

확인한 활 파일의 스킨은23 joints이며 독립 쇄골·손가락 본이 없다. 따라서 KayKit의 rig를 혼로의 최종 인체 골격으로 채택하지 않는다. 동작을 혼로 리그에 옮긴 뒤 그 자유도와 손/시위 접촉을 직접 저작한다. `_Up`의 실제 각도는 측정해야 하고 원본 clip 길이에 맞추어 혼로의 공격/차지 시간을 바꾸지 않는다.

선정 상태: **활 포즈/타이밍의 검증된 입력 후보**. stylized 체형의 어깨/팔/손 위치를 설오의 성인 체형에 그대로 적용하지 않는다. 후보가 기존보다 나쁘면 필요한 키포즈만 참고하거나 직접 저작한다. 팩의 총 개수를 정교한 궁술 동작 수로 바꾸어 설명하지 않는다.

### 5.2 MPFB MCP: 에이전트 인터페이스 보조

- [공식 저장소](https://github.com/makehumancommunity/mpfb-mcp)
- [설치 안내](https://github.com/makehumancommunity/mpfb-mcp/blob/master/INSTALL.md)

조사 시 early beta, 소스 checkout 설치와 Blender5.0+ bridge를 요구한다. 체형·자산·rig·재질 조작 등을 구조화한 MCP지만 일반 메시 모델링/UV/웨이트 페인팅을 대체하지 않는다. 실제 사용 가능한 환경이면 편집 인터페이스로 평가하되, 이를 위해 설오 첫 작업을 멈추거나 기존 Blender를 무조건 업그레이드하지 않는다. 최종 재현 경로는 Python/편집 원천으로 유지한다.

### 5.3 Blender Studio Human Base Meshes: 인체 구조 대안

- [공식 데모·자산 목록](https://www.blender.org/download/demo-files/)
- [버전별 공식 다운로드](https://download.blender.org/demo/asset-bundles/human-base-meshes/)
- [기본 메시 설명](https://developer.blender.org/docs/release_notes/3.6/asset_bundles/)

CC0 인체 기초 메시로, MPFB 구조에서 목표 얼굴/형태가 반복해서 실패할 때 비교 후보로 적합하다. 완성 humanoid rig/모션/의복 refit을 한꺼번에 주는 패키지라고 설명하지 않는다. 이번에는 실제 다운로드/변형 시험을 하지 않았다.

### 5.4 Quaternius Universal Base Characters: 비교용 대안

- [공식 팩](https://quaternius.com/packs/universalbasecharacters.html)
- [무료/유료 등급](https://quaternius.itch.io/universal-base-characters)

6개 기본형·hair·humanoid rig와 CC0 표기가 있으나, rigged `.blend`는 Source판 혜택이다. 무료 FBX/GLTF가 편집 불가능한 것은 아니지만 MPFB의 체형 모프·의복 refit과 같은 조절 구조를 보장하지 않는다. 이 팩의 무료 ZIP 내부는 이번에 확인하지 않았다. 인체 출발점은 이미 사용 경험과 자동화 API가 있는 MPFB로 정하고, 원인 없이 기본 모델만 계속 갈아타지 않는다.

### 5.5 Kimodo: 선택적 모션 생성 실험

- [NVIDIA 공식 코드](https://github.com/nv-tlabs/kimodo)
- [SOMA-RP-v1.2 모델 카드](https://huggingface.co/nvidia/Kimodo-SOMA-RP-v1.2)
- [설치 안내](https://research.nvidia.com/labs/sil/projects/kimodo/docs/getting_started/installation.html)
- [NVIDIA Open Model License](https://www.nvidia.com/en-us/agreements/enterprise-software/nvidia-open-model-license/)

코드는 Apache2.0, 확인한 SOMA-RP-v1.2 가중치는 NVIDIA Open Model License이며 모델 카드는 상업 사용을 허용한다고 명시한다. 코드·가중치·텍스트 인코더·출력 권리는 각각 확인한다. SMPLX 변형 등 다른 모델을 같은 조건으로 포괄하지 않는다.

설치 경로는 gated Meta-Llama-3-8B-Instruct 접근 승인/Hugging Face token을 요구하고 GPU를 권장한다. 손발 미끄러짐·프롬프트 불일치·소품 접촉은 여전히 교정 대상이다. 이미 적합한 자원과 접근이 있을 때 제한된 후보 생성에 사용한다. 사용자 계정 승인이나 유료 연산을 전체 제작의 선행 조건으로 만들지 않는다. 이번 조사에서 실행하지 않았다.

### 5.6 기본 경로에서 제외/후순위

| 후보 | 판단과 근거 |
|---|---|
| Mixamo | [Adobe FAQ](https://helpx.adobe.com/creative-cloud/faq/mixamo-faq.html)는 무료·상업 게임 사용을 허용. 공개 raw 자산 재배포 허용까지는 이 조사에서 확정하지 못했고 [Adobe 커뮤니티 FAQ](https://community.adobe.com/questions-696/mixamo-faq-licensing-royalties-ownership-eula-and-tos-589400?lang=en)에는 그 배포를 제한하는 안내가 있음. 공개 편집 원천을 남길 이번 기본 공급망에서는 제외 |
| CMU mocap | [공식 사이트](https://mocap.cs.cmu.edu/)와 [FAQ](https://mocap.cs.cmu.edu/faqs.php)는 상업 결과물 이용과 데이터 복사/수정/재배포를 허용하나 raw/변환 데이터를 직접 재판매하는 데 제한. 상업 게임 금지라고 쓰지 않음. 조건과 정제/리타기팅 부담 때문에 CC0 라이브러리 후순위 |
| HY-Motion1.0 | [공식 License](https://github.com/Tencent-Hunyuan/HY-Motion-1.0/blob/master/License.txt)의 Territory에서 대한민국·EU·UK 제외. 한국 프로젝트의 기본 도구로 채택하지 않음 |
| 무료 크레딧형 image-to-3D/모션 SaaS | 지속적 무료 사용·원본 재배포를 보장하는 구성으로 확인하지 않았으므로 필수 단계에서 제외. 이미 있는 API connector가 무료 제작 권리를 뜻하지 않음 |
| 사용자 직접 mocap 촬영 | 사용자 개입 최소화 원칙상 필수 절차에서 제외. 적법한 공개 모션·직접 제어리그 저작을 우선 |

## 6. 기존 혼로 소스와 레퍼런스

### 6.1 기존 인체 사용 기록

`experiments/party-3d/inputs/source.json`의 기록:

```text
repository: https://github.com/makehumancommunity/mpfb2
commit: d9648f3257a0b9712281d466245f30d656250154
assetLicense: CC0-1.0
zipSha256: d07d8253430fe91c67b6da84ae604d66db1ed44b4b3c8363e1666a7c139c2e75
```

이것은 과거 사용 이력이다. 이번에 그 옛 ZIP을 다시 내려받아 같은 hash로 검증한 것은 아니다. 새로운 MPFB 출고물에는 실제 사용 판본과 라이선스를 다시 기록한다.

### 6.2 설오 원화

| 구분 | 경로 | 이번 확인 |
|---|---|---|
| 초상화 | `art/portraits/approved-v1/seoro.png` | 다운로드·이미지 열람·SHA-256 일치 |
| 전신 시트 | `tools/party-forge/references/260916_설오_캐릭터시트.png` | 다운로드·이미지 열람·SHA-256 일치 |
| 정본 목록 | `experiments/party-3d/references.json` | 파일별 역할과 기록된 hash 확인 |

```text
portrait sha256: d05ce83f8487515f127abb441dbae4a4616c66181ffbea15498060a237a090a9
sheet sha256:    fc85be658ed0d11cff183629c121b0fbf05dfd719bdd8ea9b97685500c03eb84
```

초상화는 `seoro.png`라는 실제 파일명을 유지한다. 전신 시트에서 비대칭 앞머리·묶음, 여민 먹초록 겹옷과 밝은 속소매, 허리띠, 활/화살통, 부츠·깍지, 당김/발사 자세를 확인했다. 평면 이미지 검토를 현 3D 모델의 동일성 판정으로 확대하지 않는다.

### 6.3 설오 초기 구현과 원천

당시 설오는 `topview/assets/characters3d/seolo.glb`의 7,996 tris·34 clips·694,324B, SHA-256 `a69ca7b8950f1512247d68063e0a6fa2c22d443a99601430faa49d9642776479`다. manifest의 `model`은 실제 `art/characters3d/seolo/seolo.blend`, `source`는 같은 곳 `character.json`을 가리킨다. 당시 blend는 16,240,811B/SHA-256 `b8142d8e73856918ffbf0a8b0259b5b6302a01f0a6d8d38b380d25f9fcaf5368`이며 실제 존재/해시를 대조했다. 자산을 변경하면 이 수치는 재검증한다.

처음 조사했던22,391 tris/제작 blend 부재는 후속 제작 이전의 상태다. 현재는 신규 인체/재단·리그·모션의 편집 원천과 자산별 권리/재현 명령을 보존한다. 오래된 `build_party.py`/`export_live.py` 이름을 존재하는 명령으로 복사하지 말고 자산 `SOURCES.md`의 실제 도구를 사용한다.

`character-motion.mjs`의 실제 거리/1.55m stride와 현재 HPX motionState·접촉에서 포즈를 선택한다. `world3d-actors.mjs`는 mixer/전환 위에 발·컷씬/궁술·활 소유를 합성하고 역순으로 복원한다. sparse TRS의 같은 위상이 이전 프레임 보정을 자동 덮어쓴다고 가정하지 않는다. V3.1 발사 소켓/벽 차폐 및 CHAR-HPX 착지·Brace/Stagger의 현재 구현과 남은 미술/실기 범위는 SOP §18.2에 직접 명시했다.

이 자료는 적법한 고정 입력과 실제 사용/미사용의 추적 원천이다. 옛 파일 부재/후보 목록을 현재 기능 미구현 또는 모든 라이선스의 최신 재조사 완료로 확대하지 않는다.

## 7. V3 모션 원천 및 라이선스 확인 (2026-12-05)

공식 사이트/라이선스·서비스 약관을 확인한 기록이다. 아래 신규 파일의 실제 취득·리타기팅·품질 시험을 완료한 것이 아니다. 기존 무료 UAL1/2 Standard 및 KayKit Free1.1 파일 검증 기록은 유효하다.

| 원천 | 공식 확인 범위 및 채택 조건 |
|---|---|
| [KinemIQ Bow Aim](https://kinemiq.app/animations/bow-aim/), [Aim Up](https://kinemiq.app/animations/bow-aim-up/), [Aim Down](https://kinemiq.app/animations/bow-aim-down/), [Nock an Arrow](https://kinemiq.app/animations/bow-nock-an-arrow/), [Shoot](https://kinemiq.app/animations/bow-shoot/), [Rapid Shooting](https://kinemiq.app/animations/bow-rapid-shooting/) | 개별 페이지 CC0 표기, 원천 Quaternius UAL2. 실제 파일/출처/판본의 권리를 확인한다. [Sources](https://kinemiq.app/sources/) 및 [Terms §§2,3,6,7](https://kinemiq.app/terms/)에 따르면 export는 계정 필요, 수정하지 않은 무료 클립은 무료로 export 가능, Studio 편집/생성은 별도 quota. 제3자 공개 라이선스의 허용 범위는 존중하나 서비스 구성/편집 결과·라이브러리의 독립 배포 제한이 있다. 원본 무료 클립 및 Blender 로컬 수정 우선; 재배포 범위 불명확하면 공개 원천/자산에 넣지 않는다. 계정·결제·quota 우회 금지. |
| [100STYLE](https://www.ianxmason.com/100style/) | CC BY 4.0. 실제 배우 모션, 보행/달리기/전환 등에 활용. 저작자, 출처, license URL, 변경 사항 및 제공된 고지 유지. |
| [ACCAD Open Motion Project](https://accad.osu.edu/research/motion-lab/mocap-system-and-data) | CC BY 3.0 Unported. 해당 프로젝트 데이터의 권리이며 다른 부속 자료까지 자동 적용하지 않는다. |
| [CMU](https://mocap.cs.cmu.edu/) | 상업 제품 포함 허용, 원시/변환 모션 데이터 자체의 직접 재판매 금지. 정확한 재배포 조건 재확인 및 고지 후만 채택. CC0로 재표기하지 않는다. |
| [Mixamo FAQ](https://helpx.adobe.com/creative-cloud/faq/mixamo-faq.html) | 무료/상업 게임 이용 가능. 원천 공개 재배포까지 확인된 것이 아니므로 이번 공개 제작 원천에서 제외. |
| [Kimodo SOMA-RP](https://huggingface.co/nvidia/Kimodo-SOMA-RP-v1) | NVIDIA Open Model License, 상업용 모델. 실제 판본/가중치/의존성/출력 권리와 환경은 별도 실험에서 확인. |

[CC0](https://creativecommons.org/publicdomain/zero/1.0/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/legalcode), [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/): 무료 상업 이용·수정·재배포의 허용과 고지 조건을 확인한다. CC BY의 출처 표시는 저작자·출처/라이선스 링크·수정 사실·제공된 저작권/라이선스 등 고지를 포함한다. 제목이 요구되는 3.0 등 판본별 조건 준수. 이용자의 라이선스상 권리를 제한하는 추가 조건 금지. CC BY만으로 게임 전체의 소스 공개 의무가 생기지는 않는다. CC BY-SA, NC, ND 및 재배포 제한이 있는 입력은 이번 기본 범위에서 제외. 영상/사람/안무·장비 등 제3자 권리도 따로 검증한다.

예시(실제 사용한 경우만 등록): The 100STYLE Dataset - Ian Mason (관련 제공 저작자 및 지정 고지 유지), https://www.ianxmason.com/100style/, CC BY 4.0 https://creativecommons.org/licenses/by/4.0/, retargeted to HONRO rig and edited timing/contacts. 기존 게임의 크레딧/라이선스 경로와 자산별 SOURCES.md 및 공개 배포 문서에서 실제 고지 접근성을 검증한다. 사용하지 않은 원천을 사용했다고 기록하지 않는다.


## 8. Motion V3 실제 이용 결과 (2026-12-05)

[실증 보고서](https://github.com/sys8994/honro/blob/e49d0aae21130ec90563bb0cf367c5af8325e4f9/game/docs/topview/WORLD_3D_SEOLO_MOTION_V3_REPORT.ko.md) 및 [검수 자료](https://github.com/sys8994/honro/actions/runs/47376225054/artifacts/15862651169)를 기준으로 한 채택/부적합 기록이다. 아래는 Codex 실증 기록이며 본 문서 개정 자체는 새 파일 다운로드/리타기팅 완료를 의미하지 않는다.

- KayKit Free 1.1 CC0 ZIP(기존 고정 SHA 65882f31f905ad2e953819648a59287cdeab8f623908d5ef701971d3758be20f), Ranged GLB SHA 7fef1fc0e7b0feafd34b8e12d23f514c8c1f9d068047a691b854b56f1774dff5를 실제 취득/렌더하고 설오 궁술 5개 액션 리타기팅에 사용했다. Up 원천의 방향은 약 39°, 손가락·활 자체 동작 정보 부족으로 별도 보정이 필요하다.
- [KinemIQ 비로그인 공개 파일](https://github.com/Kinemiq/free-game-animations/releases/tag/v1.0) 35개 GLB와 UAL 무료 Standard에서는 궁술 파일을 확보하지 못했다. 웹 목록의 CC0 궁술 등록과 실제 무료 다운로드 가능 여부를 구분한다. [Gobkit Archer](https://gobkit.itch.io/gobkit-free-character-pack-vol-3) CC0 원천은 취득/재생했으나 당김·유지·발사 및 고도 구분 부족으로 미채택.
- CATS·Park & Choi·AAV/SEMA는 실제 데이터 또는 상업적 재배포 권리 확인 부족, CMU/SFU/ACCAD/100STYLE은 이번 궁술 적합 원천 미확보. 이는 다른 종류의 모션에 대한 배제 근거가 아니다.
- Simon Allen [Field Archery](https://commons.wikimedia.org/w/index.php?title=File:Field_Archery.webm&oldid=977521149) CC BY 3.0 및 Voltmetro CC0 실제 경기 영상 두 편은 시각 참고. 실제 활용한 영상/추출 프레임의 고지·권리 기록은 실증 브랜치 SOURCES.md와 artifact를 계승한다.
- 다음 캐릭터/동작에서는 이 기록을 활용하고 공개 무료 CC0·CC BY 및 실제 MoCap 데이터셋을 폭넓게 탐색한다. 적합한 기존 원천을 우선 재사용하되 라이브러리의 크기 자체를 성과로 삼지 않는다. 무료 자산 수와 라이선스 파일의 존재가 정상 모션 품질을 보장하지 않는다.

## 휘겸 R1 실제 사용 원천

승인 초상, 전신 시트, 2D 원천과 회수한 휘겸 07 GLB의 해시, 실제 채택한 Quaternius UAL1/2 Standard CC0 액션, 환도·칼집의 저작 및 내보내기 명령은 자산 옆에 기록한다. [휘겸 원천과 재현](../../../art/characters3d/hwigyeom/SOURCES.md)

## 담허 R1 실제 사용 원천

혼로 담허 P0에서 재단과 리그를 회수하고 Male Mature의 목까지 이어진 두상과 검증해 둔 Quaternius UAL1/2 Standard 동작을 같은 Blender 편집 원천에 결합했다. 지팡이의 손 접점과 지지 위상, 호리병과 진목의 실제 출고 소켓은 모델과 함께 보존한다. [담허 원천과 재현](../../../art/characters3d/damheo/SOURCES.md)

## 소단 R1 실제 사용 원천

혼로 소단의 기존 리그·상투·손방울을 회수하고 Female Adult 두상과 두 자락 댕기·방울 추, 시전/보관 부적을 편집 파일에 정합했다. 이동과 의식의 전신 움직임은 Quaternius UAL1/2 Standard CC0에서 옮기고 손목·소품·HPX 수신을 개별 저작했다. [소단 원천과 재현](../../../art/characters3d/sodan/SOURCES.md)
