# 설오 편집 원천과 재배포 근거

작업 기준은 `sys8994/honro`의 `df361ae68c73aba48444361a709b69e8fe3159d2`다. [character.json](character.json)에 받은 파일의 판본, 실제 SHA-256, 압축 내부 고지 경로와 사용 범위를 기록했다. 승인 원화는 혼로가 관리하는 기존 기준 이미지다.

- MPFB2 `d9648f3257a0b9712281d466245f30d656250154`의 HM08, 번들 모프 및 자산은 `LICENSE.ASSETS.md`의 CC0 1.0 Universal 적용 대상이다. Blender 4.3.2와 MPFB 2.0.18 조합으로 인체 생성, rig 생성, 키 삽입, GLB 재수입을 확인했다. 제작 결과는 기존 HM08 스킨의 편집 파생물이며 MPFB 프로그램 코드는 제3자 GPL 조건으로 별도 취급한다. [MPFB 자산 라이선스](https://github.com/makehumancommunity/mpfb2/blob/d9648f3257a0b9712281d466245f30d656250154/LICENSE.ASSETS.md)
- Quaternius의 UAL1·UAL2는 OpenGameArt의 무료 Standard 배포본이다. 두 ZIP 내부 `License.txt`는 `CC0 1.0 Universal (CC0 1.0) Public Domain Dedication`과 제작자 `@Quaternius`를 명시한다. [UAL1](https://opengameart.org/content/universal-animation-library) · [UAL2](https://opengameart.org/content/universal-animation-library-2)
- Kay Lousberg의 KayKit Character Animations `Free 1.1` 내부 `License.txt`는 `Creative Commons Zero, CC0`와 상업 프로젝트 사용 허용을 명시한다. 무료 활 클립 5개를 비교에 사용했다. 혼로 액션은 화면에 남길 왼팔 자세와 발사 리듬을 참고해 저작했다. [KayKit Character Animations](https://kaylousberg.itch.io/kaykit-character-animations)

CC0 입력은 수정과 상업 배포, 원본·파생 자산 재배포를 허용한다. 출고 파일은 혼로 저작물과 CC0 자산의 파생물로 구성된다. [CC0 1.0 법문](https://creativecommons.org/publicdomain/zero/1.0/legalcode)

## 편집 및 재생성

`seolo.blend`에 옷·헤어·장비 편집 객체, 인체 형상 키, 변형 리그, 32개 등록 액션과 편집용 팔·다리 IK 목표물을 보관한다. `Seolo authoring controls` 컬렉션 안에 손·발 타깃과 팔꿈치·무릎 방향 목표가 있다. 새 자세를 편집할 때 해당 하박/종아리의 `Author …` 제약을 켜고 목표물을 옮긴 뒤 새 액션에 베이크한다. 기본 저장 상태에서 제약의 영향값은 0이며 출고 GLB에서 편집 목표물을 제외한다.

활성 GLB의 정확한 파일 및 해시는 `topview/assets/characters3d/manifest.json`의 설오 항목에서 읽는다. 조형·보행·활 저작 단계의 재생성에는 작업 기준 SHA의 GLB를 사용한다. 아래 예에서 `inputs`에 원본 ZIP을 풀어 두고 [character.json](character.json)의 `assetPath`와 해시를 검증한다.

```sh
git show df361ae68c73aba48444361a709b69e8fe3159d2:topview/assets/characters3d/seolo.glb > baseline.glb
blender -b --factory-startup --python-exit-code 1 --python-expr 'import bpy; bpy.ops.wm.read_factory_settings(use_empty=True); bpy.context.scene.render.fps=24; bpy.ops.import_scene.gltf(filepath="baseline.glb"); bpy.ops.wm.save_as_mainfile(filepath="baseline-import.blend")'
blender -b --python-exit-code 1 -P tools/character-pipeline/shape_seolo.py -- baseline-import.blend shape.blend
blender -b --python-exit-code 1 -P tools/character-pipeline/retarget_seolo.py -- --input shape.blend --output walk.blend \
  --ual1 'inputs/Animation Library[Standard]/Godot/AnimationLibrary_Godot_Standard.glb' \
  --ual2 'inputs/Universal Animation Library 2 [Standard]/Unreal-Godot/UAL2_Standard.glb' --evidence stride.json
blender -b --python-exit-code 1 -P tools/character-pipeline/archery_actions.py -- walk.blend actions.blend
blender -b --python-exit-code 1 -P tools/character-pipeline/control_seolo.py -- actions.blend seolo.blend
```

저장한 편집 원천에서 런타임 모델을 별도 경로로 내보낸다. 목록의 액션 이름·길이, 본과 장비 소켓, GLB 해시가 검증된 파일에 대응하도록 갱신한다. `stride.json`의 `locomotion`은 보폭, 시작 위상, 정지별 연결 위상, 로컬 발 접촉점의 재생성 근거다. Hold/Release의 양발 접지는 해당 액션의 별도 등록 구간이다.

```sh
blender -b --python-exit-code 1 -P tools/character-pipeline/export_seolo.py -- \
  --input art/characters3d/seolo/seolo.blend --output reduced-keys.glb --batch-body --optimize-keys
npx --yes @gltf-transform/cli@4.2.1 resample reduced-keys.glb resampled.glb --tolerance 0.00005
npx --yes @gltf-transform/cli@4.2.1 simplify resampled.glb simplified.glb --ratio 0.975 --error 0.0001 --lock-border true
npx --yes @gltf-transform/cli@4.2.1 meshopt simplified.glb seolo.glb --level medium \
  --quantization-volume scene --quantize-position 16 --quantize-normal 12 --quantize-color 12 --quantize-weight 12
```
