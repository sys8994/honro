# 설오 편집 원천과 재배포 근거

FACE-FIT의 승인 초상 기준점·시점은 [얼굴 기준 카드](face-reference.v1.json)에 있다. 얼굴과 안구 중심에 사용한 Blender Studio Human Base Meshes v1.4.1의 CC0 고지, 사용 범위, 고정 해시와 재현 명령은 [공용 원천 §2.4](../../../game/docs/topview/WORLD_3D_CHARACTER_SOURCES.ko.md#24-face-fit-얼굴-원천)를 따른다. 해당 절의 설오 내보내기 옵션으로 기존 궁술 모션이 포함된 출고 파일을 재생성한다.

V2는 같은 원천에서 광대 아래 볼과 입 주위의 깊이, 턱끝의 윤곽, 눈꺼풀과 눈썹을 교정했다. 삼각형 수와 재질 구성을 유지했다. 현행 얼굴 제작과 출고는 [얼굴 검수 절차](../../../game/docs/topview/WORLD_3D_CHARACTER_SOP.ko.md#1141-aesthetic-prior-인간형-얼굴)를 따른다.

V3 Lite는 승인 초상에서 보이는 눈꺼풀·입술·광대와 턱을 [수치 주석](face-fit.v3.json)에 묶었다. 승인 측면에서 읽을 수 없는 턱끝·코끝·입 주변의 깊이를 고정하고 V2 Studio 형상의 제어를 최적화했다. [V2 복원 및 V3 재현 명령](../../../game/docs/topview/WORLD_3D_CHARACTER_SOURCES.ko.md#25-face-fit-v3-lite-실증)

Aesthetic Prior 현행편. 설오는 Male Young의 방향을 기존 두상에 적용해 광대 아래 볼의 전이를 부드럽게 하고 입술 돌출을 줄였다. 눈꺼풀은 기존 안구 표면을 따라 교정했고 흉터를 다시 밀착했다. [표준 두상·재현](../../../game/docs/topview/WORLD_3D_CHARACTER_SOURCES.ko.md#28-aesthetic-prior-표준-두상)

R1 복구 기준은 `sys8994/honro`의 `df361ae68c73aba48444361a709b69e8fe3159d2`다. [character.json](character.json)에 받은 파일의 판본, 실제 SHA-256, 압축 내부 고지 경로와 사용 범위를 기록했다. 승인 원화는 혼로가 관리하는 기존 기준 이미지다.

- MPFB2 `d9648f3257a0b9712281d466245f30d656250154`의 HM08, 번들 모프 및 자산은 `LICENSE.ASSETS.md`의 CC0 1.0 Universal 적용 대상이다. Blender 4.3.2와 MPFB 2.0.18 조합으로 인체 생성, rig 생성, 키 삽입, GLB 재수입을 확인했다. 제작 결과는 기존 HM08 스킨의 편집 파생물이며 MPFB 프로그램 코드는 제3자 GPL 조건으로 별도 취급한다. [MPFB 자산 라이선스](https://github.com/makehumancommunity/mpfb2/blob/d9648f3257a0b9712281d466245f30d656250154/LICENSE.ASSETS.md)
- Quaternius의 UAL1·UAL2는 OpenGameArt의 무료 Standard 배포본이다. 두 ZIP 내부 `License.txt`는 `CC0 1.0 Universal (CC0 1.0) Public Domain Dedication`과 제작자 `@Quaternius`를 명시한다. [UAL1](https://opengameart.org/content/universal-animation-library) · [UAL2](https://opengameart.org/content/universal-animation-library-2)
- Kay Lousberg의 KayKit Character Animations `Free 1.1` 내부 `License.txt`는 `Creative Commons Zero, CC0`와 상업 프로젝트 사용 허용을 명시한다. 무료 활 클립 5개를 비교에 사용했다. 혼로 액션은 화면에 남길 왼팔 자세와 발사 리듬을 참고해 저작했다. [KayKit Character Animations](https://kaylousberg.itch.io/kaykit-character-animations)

CC0 입력은 수정과 상업 배포, 원본·파생 자산 재배포를 허용한다. 출고 파일은 혼로 저작물과 CC0 자산의 파생물로 구성된다. [CC0 1.0 법문](https://creativecommons.org/publicdomain/zero/1.0/legalcode)

## R1 복구 재현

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

## CHAR-Q2 P0 원천

Q2는 승인된 MPFB 판본을 빈 장면에 적용해 신규 HM08 인체를 만든다. Blender Studio Human Base Meshes v1.4.1의 Realistic Male과 눈도 공식 RWTH Aachen 미러에서 받아 별도 형태 후보로 조형했다. 1차 편집 파일에 있는 캠페인 리그·장비와 새 인체의 맞춤 결과를 연결했다. 전체 MPFB 인체·모프는 `Q2 | Fitted MPFB anatomy` 장면에, 폭·두께·기울기를 넣은 헤어 곡선은 메인 장면의 별도 컬렉션에 있다. 런타임은 메인 장면의 조형과 동작을 내보낸다. [Blender Studio CC0 배포](https://www.blender.org/download/demo-files/#assets) · [Blender의 자산 출처 기록](https://projects.blender.org/blender/blender/commit/4c4293010c2e21122b54681cd22556b727efbb11)

```sh
git show d17bc0b9:art/characters3d/seolo/seolo.blend > r1.blend
blender -b --python-exit-code 1 -P tools/character-pipeline/q2_mpfb_body.py -- mpfb-body.blend
blender -b --python-exit-code 1 -P tools/character-pipeline/q2_shape_seolo.py -- r1.blend mpfb-body.blend cut.blend
blender -b --python-exit-code 1 -P tools/character-pipeline/q2_walk_seolo.py -- cut.blend ual1.glb steps.blend steps.json
blender -b --python-exit-code 1 -P tools/character-pipeline/archery_actions.py -- steps.blend seolo.blend --q2
```

고정한 MPFB 확장은 Blender 사용자 경로에 설치되어 있어야 한다. `ual1.glb`는 위 배포 ZIP의 Godot GLB다. 같은 export 및 Meshopt 절차를 사용한다. `steps.json`의 보폭과 출발·정지·회전 접점은 설오 manifest에서 해당 부분에 합친다. 기존 신발과 착지 클립의 기준점을 계승한다. [세부 설정과 해시](character.json)

## CHAR-Q2 P1 출고 원천

제작 기준은 `8e242bf6221a49357d9d953e4dc3b7ccfb81ab90`이다. R1의 두신비는 당시 턱 랜드마크를 사용한 역사 기록이다. `measure_seolo.py`는 현재 두상과 겉옷의 실측 단면, 캠페인 골격과 선택된 MPFB 골격의 차이를 출력한다. MPFB 전신은 편집 장면에 있고, 맵에서 보이는 겉옷의 너비와 들뜸은 승인 시트의 큰 면을 기준으로 재단했다. 캠페인 팔·다리 길이를 유지해 잡기와 지지점에 연결되는 모션을 계승했다. 새 저작에는 기존 CC0 원천과 혼로 원화 외에 외부 모델·텍스처를 사용하지 않았다.

메인 장면은 겹쳐지는 목깃과 다시 재단한 의복, 면을 줄인 얼굴·헤어, 시위·장비와 저밀도 메시를 유지한다. `follow_hair`, `follow_hem_l`, `follow_hem_r`, `follow_tie`의 후속 움직임은 원래 동작의 본 위치에서 뽑아 32개 액션에 기록했다. 상호 연결되는 보행 루프의 양 끝 회전값을 맞췄다. 어깨·팔꿈치·무릎은 단면과 웨이트를 수정해 기준 관절을 유지했다. `.blend`의 별도 고밀도 장면과 1K 맵은 베이크를 다시 편집하는 원천이다. 런타임 재질은 게임·조준·휴식 비교를 거친 정점색이다.

```sh
git show 8e242bf6:art/characters3d/seolo/seolo.blend > p0.blend
blender -b --python-exit-code 1 -P tools/character-pipeline/p1_shape_seolo.py -- p0.blend cut-p1.blend
blender -b --python-exit-code 1 -P tools/character-pipeline/p1_bake_seolo.py -- cut-p1.blend cloth-1k.blend --size 1024
blender -b --python-exit-code 1 -P tools/character-pipeline/p1_bake_seolo.py -- cut-p1.blend cloth-2k.blend --size 2048
blender -b --python-exit-code 1 -P tools/character-pipeline/p1_retopo_seolo.py -- cut-p1.blend seolo-edit.blend --target 6000 --relief-study cloth-1k.blend
blender -b --python-exit-code 1 -P tools/character-pipeline/export_seolo.py -- --input seolo-edit.blend --output seolo-full.glb --batch-body --optimize-keys --without-extras
npx --yes @gltf-transform/cli@4.2.1 resample seolo-full.glb seolo-resampled.glb --tolerance 0.00005
npm exec --yes --package=@gltf-transform/cli@4.2.1 -- node tools/character-pipeline/optimize_animation_channels.mjs seolo-resampled.glb seolo-sparse.glb channels.json
npx --yes @gltf-transform/cli@4.2.1 meshopt seolo-sparse.glb seolo.glb --level medium --quantization-volume scene --quantize-position 16 --quantize-normal 12 --quantize-color 12 --quantize-weight 12
node tools/character-pipeline/verify_animation_channels.mjs seolo-resampled.glb seolo.glb
```

헤어의 Bezier guide는 출력 메시와 별도 객체다. 제어점 위치·반경·tilt 또는 guide 속성 `section_depth_m`을 편집한 파일을 저장하고 `p1_shape_seolo.py -- INPUT OUTPUT --guides-only`를 실행한다. 저장된 샘플 인덱스로 저밀도 메시의 좌표를 갱신한다. 제어점 수를 바꿀 때는 조형과 저밀도 제작을 다시 실행하고 커브 끝의 웨이트를 확인한다.

P0 비교 재현은 고정 SHA의 Studio 원본 `.blend`를 `seolo_fit_studies.py -- studio INPUT OUTPUT`에 넣는다. `drape` 모드에는 P0 방법으로 생성한 `cut.blend`를 전달한다. 왼쪽 랩의 1.006m 이상을 고정하고 30프레임까지 진행한다. 국소 윤곽은 `seolo_outline_study.py APPROVED_SHEET GATE_S_RENDERS`로 재계산한다. P0 Gate S의 `A/B/C/D-headthree.png`는 Studio/MPFB/R1/R0 순서이며 그림은 기준 해시의 전신 시트를 가로 1,300px로 규격화한다. 당시 판정을 위한 310×310 등거리 사선 얼굴 렌더와 0.4m 프레임을 사용한다. 가려진 전신의 전체 IoU는 추정하지 않는다. [P1 검수 기록](../../../game/docs/topview/WORLD_3D_CHARACTER_Q2_P1_REPORT.ko.md)

## CHAR-Q3 원화 재현

원화 두 장은 [캐릭터 기준 카드](character.json)의 고정 경로와 해시를 따른다. 전신 시트의 착용 방향을 기준으로 오른어깨의 화살통과 교차 어깨끈, 오른쪽 화면에 보이는 허리끈 끝을 배치했다. 초상화에서 화살통이 보이는 방향은 시트의 정면과 다르다. 모호한 등판 겹침은 왼쪽 뒷자락 아래에 속단이 보이게 해석했다. 혼로가 새로 모델링한 메시와 P1의 권리 확인을 마친 장비·동작을 사용했다. 다른 게임의 자산, 신규 외부 모델·텍스처 파일은 자산에 포함하지 않았다.

```sh
git show 70e6df21:art/characters3d/seolo/seolo.blend > seolo-p1.blend
blender -b --python-exit-code 1 -P tools/character-pipeline/q3_shape_seolo.py -- seolo-p1.blend seolo-q3.blend
blender -b --python-exit-code 1 -P tools/character-pipeline/export_seolo.py -- --input seolo-q3.blend --output seolo-full.glb --batch-body --optimize-keys --without-extras
npx --yes @gltf-transform/cli@4.2.1 resample seolo-full.glb seolo-resampled.glb --tolerance 0.00005
npm exec --yes --package=@gltf-transform/cli@4.2.1 -- node tools/character-pipeline/optimize_animation_channels.mjs seolo-resampled.glb seolo-sparse.glb channels.json
npx --yes @gltf-transform/cli@4.2.1 meshopt seolo-sparse.glb seolo-q3.glb --level medium --quantization-volume scene --quantize-position 16 --quantize-normal 12 --quantize-color 12 --quantize-weight 12
blender -b --python-exit-code 1 -P tools/character-pipeline/render_q3_seolo.py -- seolo-q3.blend _local/reports/character3d/seolo/q3/candidate
```

`render_q3_seolo.py`는 원화 대응에 필요한 머리 방향, 발 간격과 활각만 촬영용으로 설정한다. 정면·측면·후면 진단 컷에는 게임 Idle을 쓴다. 같은 카메라와 포즈를 기준에도 적용한다. 걷기·궁술·휴식의 런타임 캡처는 동일한 취급으로 분리해 제공한다. [CHAR-Q3 검수](../../../game/docs/topview/WORLD_3D_CHARACTER_Q3_REPORT.ko.md)

## CHAR-Q3 V2 보완

R20 편집 원본은 `a35a512:art/characters3d/seolo/seolo.blend`에 고정했다. 원화의 픽셀 주석, 얼굴·머리 ID 및 복식 폭 측정은 `shape-reference.v2.json`, `q3-v2-body-reference.json` 및 V2 형상 도구에 있다. 기존 CC0 인체와 혼로의 옷·머리·장비 원천으로 제작했다. 재현 명령과 폐기한 가설은 [V2 결과](../../../game/docs/topview/WORLD_3D_CHARACTER_Q3_V2_REPORT.ko.md)에 있다.

## Motion Reference V3 궁술 실증

Kay Lousberg의 [KayKit Character Animations Free 1.1](https://kaylousberg.itch.io/kaykit-character-animations) 무료 배포본의 `Rig_Medium_CombatRanged.glb`를 실제로 재생하고 리타기팅했다. ZIP과 GLB의 고정 해시 및 내부 경로는 [제작 카드](character.json)를 따른다. 원천 GLB는 30fps, 23개 관절의 Y-up 인형이며 Blender 임포트에서는 Z-up, 정면 −Y다. 원천에는 활·시위·손가락 트랙이 없어 혼로의 장비와 접점으로 저작했다. [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)

| 동작 | 실제 원천 | 설오 적용 |
| --- | --- | --- |
| 준비·당기기 | `Ranged_Bow_Draw` f0–40 | 관절 방향, 뒷발 이동, 양손의 당김을 체형에 맞춰 적용. 시작을 혼로 대기에 연결 |
| 유지 | `Ranged_Bow_Aiming_Idle` f0–55 | 몸통·팔의 유지 움직임, 뺨 옆 시위와 활 받침 보완 |
| 발사·복귀 | `Ranged_Bow_Release` f0–40 | f1–2의 릴리스 제스처와 후속 동작을 게임 발사 사건 이후의 두 기존 클립에 분배 |
| 취소 | 당기기 원천의 역진행 | 혼로 게임의 취소 타이밍 유지 |
| 고도 | `Ranged_Bow_Draw_Up` f0–40과 `Ranged_Bow_Release_Up` f0–41 | 원천의 몸통 기울기·후속 동작을 시각 기준으로 사용. 실제 발사 고도는 기존 조작 범위를 따름 |

Simon Allen의 [Field Archery](https://commons.wikimedia.org/w/index.php?title=File:Field_Archery.webm&oldid=977521149), [CC BY 3.0 Unported](https://creativecommons.org/licenses/by/3.0/), Commons의 32초 발췌본에서 13.958초 장면을 960×540으로 추출했다. Voltmetro의 경기 영상 두 편도 960×540 비교 컷으로 사용했다. 인물·장비·영상은 런타임 모델에 포함하지 않았다. [Kim Woo-jin shoots](https://commons.wikimedia.org/w/index.php?title=File:2019-09-07_-_Archery_World_Cup_Final_-_Men%27s_Recurve_-_Semifinal_-_Kim_Woo-jin_shoots.webm&oldid=1019276029) · [Mauro Nespoli shoots](https://commons.wikimedia.org/w/index.php?title=File:2019-09-07_-_Archery_World_Cup_Final_-_Men%27s_Recurve_-_Semifinal_-_Mauro_Nespoli_shoots.webm&oldid=1019276027) · [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)

```sh
git show 27734b21:art/characters3d/seolo/seolo.blend > seolo-v2.blend
blender -b --python-exit-code 1 -P tools/character-pipeline/retarget_seolo_bow.py -- \
  --input seolo-v2.blend --source Rig_Medium_CombatRanged.glb --output seolo-v3-pilot.blend
```

검증판은 5개 궁술 액션을 교체하고 그 액션의 기존 후속 모션을 다시 베이크했다. 런타임과 물리의 출고 판정, 원천 탐색 및 증거는 [V3 결과보고서](../../../game/docs/topview/WORLD_3D_SEOLO_MOTION_V3_REPORT.ko.md)를 따른다.

### V3.1 고각과 발사 소켓

CC0 전신 사진 *Staande wipschutter*의 두 신발, 몸통 기울기, 쥔 손과 위를 보는 머리를 관찰했다. Vlaamse Traditionele Sporten. 원본 SHA-256 `787379fef523574b24c4ff12ed8a11ab385d5a70f6ec43f434fe4402c5c19abe`. [사진과 고지](https://commons.wikimedia.org/w/index.php?title=File:Staande_wipschutter.jpg&oldid=1189558576) · [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)

Orion-Profilti의 1927년 *Boogschieten in Zeeland (HD)*에서 f875의 전신과 f1765–1779의 상향 유지·발사·복귀를 확인했다. Nederlands Instituut voor Beeld en Geluid의 HD 배포본 SHA-256 `b92251003092debf88cc8fba566690e40a17a1f1f1dd0fc2570376b75c9c64aa`. 발췌본은 좌우 여백을 자르고 소리를 제외했으며 원본 25fps를 유지했다. 두 시각 원천은 화면 투영으로 판단했으며 인물·장비는 게임 자산에 포함하지 않았다. [보존기관의 공개본](https://www.openbeelden.nl/media/973220/Boogschieten_in_Zeeland_HD.en) · [Public Domain Mark 1.0](https://creativecommons.org/publicdomain/mark/1.0/)

고각의 지지·팔과 손목자세는 위 두 원천을 기준으로 조정했다. 활이 손가락 뿌리를 가로지르도록 왼손의 잡는 방향을 바꿨다. 같은 화살을 꺼내고 수납하는 제스처는 기존 화살통과 설오 리그에 저작했다. V3.1에서 취소 클립은 24fps 24프레임이다. 게임의 입력, 취소 및 발사 시점은 기존 규칙대로다.

```sh
git show 44561389:art/characters3d/seolo/seolo.blend > seolo-v2.blend
blender -b -t 2 --python-exit-code 1 -P tools/character-pipeline/retarget_seolo_bow.py -- \
  --input seolo-v2.blend --source Rig_Medium_CombatRanged.glb --output seolo-v31-edit.blend
```

위의 기존 내보내기·키 정리·Meshopt 순서를 적용한 뒤 같은 GLB를 입력해 발사 소켓 자료를 갱신한다. 표에는 각 고도·차지에서 렌더 리그가 배치한 시위 접점이 배우 로컬 좌표로 기록된다. 생성된 SHA-256과 배포 manifest는 실제 검사한 바이트를 가리킨다.

```sh
node tools/character-pipeline/sample_seolo_launch.mjs seolo.glb > seolo-launch-sockets.mjs
```

## CHAR-HPX 이동과 균형 회복

`Brace`는 Ian Mason의 The 100STYLE Dataset `Balance_SW.bvh`(60Hz) 16.78–18.59초를, `Stagger`는 RAI Institute와 Boston Dynamics의 HOLD `push_recover_from_stand.bvh`(120Hz) 38.47–40.25초를 리타기팅했다. 원본 SHA-256은 [제작 카드](character.json)에 고정했다. 혼로에서 24fps로 옮겨 신체 길이, 시간, 지지하는 발과 활 접점을 조정했다. Brace는 왼발에서 오른발로 옮기는 실제 표본을 이어 붙였으며 반복 경계의 머리·의복 키도 연결했다. 두 원천의 CC BY 4.0 고지와 수정 표시는 배포 자산에 포함했다. [배포 크레딧](../../../topview/assets/characters3d/CREDITS.md)

Quaternius UAL2 Standard의 CC0 Slide 세 단계는 상체를 바닥에 가까이 낮추고 한 손을 짚는 동작이었다. KinemIQ의 무료 CC0 피격, KayKit Free 1.1의 CC0 피격·사망, ACCAD의 CC BY 3.0 달리기 점프 및 제동도 실제 자료를 받아 검토했다. ACCAD는 착지 자세의 검수 기준에 사용했다. 나머지 원천은 비교에 썼으며 신규 클립은 위 두 자료에서 제작했다. [Quaternius](https://quaternius.itch.io/universal-animation-library-2) · [KinemIQ](https://github.com/Kinemiq/free-game-animations/releases/tag/v1.0) · [KayKit](https://kaylousberg.itch.io/kaykit-character-animations) · [ACCAD](https://accad.ohio-state.edu/research/motion-lab/mocap-system-and-data)

작업 디렉터리의 `baseline/`에 `54c4b463`의 편집 원본과 GLB를 꺼낸 뒤 두 공개 BVH를 사용한다. 새 동작만 내보내고 기존 머시옵트 GLB의 32개 클립, 스킨, 메시와 기존 BIN 바이트 뒤에 새 트랙을 추가한다. 별도의 캐릭터 루트 이동 트랙은 없다.

```sh
blender -b --python-exit-code 1 -P tools/character-pipeline/retarget_seolo_recovery.py -- \
  --input baseline/seolo.blend --balance Balance_SW.bvh --recovery push_recover_from_stand.bvh \
  --output seolo-hpx.blend --export seolo-hpx-actions.glb --metrics seolo-hpx.json
python tools/character-pipeline/append_seolo_recovery.py baseline/seolo.glb seolo-hpx-actions.glb seolo-hpx.glb
```

## 네 주인공의 출고 마감

현재 편집 원천은 이 폴더의 `.blend`다. 저준비·보행·조깅, 복식과 얼굴의 수정 원천, UAL1 CC0 클립 및 최종 manifest의 재현 순서는 [공통 제작 원천 §3.3](../../../game/docs/topview/WORLD_3D_CHARACTER_SOURCES.ko.md#33-네-주인공의-보행저준비-및-복식-마감)을 따른다.


## 손·손목 재저작

기본 포즈부터 중지의 중간 관절이 서로 접히던 구형 손과 감량 메시를 교체했다. 담허 편집 원천에 남은 CC0 MPFB 손 표면·웨이트를 설오 손목에 맞췄고, 다섯 손가락의 저작 키와 활 접점을 새 변형본의 길이에 맞췄다. 기존 궁술·발 접지 검사는 유지하며 발사 표를 실제 GLB로 다시 샘플링한다.

출고 마감 기준 `1a27e70f`의 편집 원천에서 손과 상체 키를 다시 저작한다.

```sh
git show 1a27e70f:art/characters3d/seolo/seolo.blend > "$CHAR_SCRATCH/seolo-before.blend"
git show 1a27e70f:art/characters3d/damheo/damheo.blend > "$CHAR_SCRATCH/damheo-before.blend"
blender -b --python-exit-code 1 -P tools/character-pipeline/author_hands.py -- \
  seolo "$CHAR_SCRATCH/seolo-before.blend" "art/characters3d/seolo/seolo.blend" --donor "$CHAR_SCRATCH/damheo-before.blend"
```

위 Blender export와 Meshopt 명령을 실행해 이 인물의 정식 GLB를 갱신한다. 이어서 기존 보행 표본을 유지하면서 실제 장비 소켓과 사망 접지 형상을 추출한다.

```sh
node --input-type=module -e 'import {readFileSync} from "node:fs"; console.log(JSON.stringify(JSON.parse(readFileSync("topview/assets/characters3d/manifest.json","utf8")).seolo.locomotion))' > "$CHAR_SCRATCH/seolo-gait.json"
node tools/character-pipeline/sample_hero_finish.mjs seolo "$CHAR_SCRATCH/seolo-gait.json"
node tools/character-pipeline/sample_seolo_launch.mjs > topview/src/seolo-launch-sockets.mjs
node topview/tools/sample-actor-geometry.mjs --model seolo
```
