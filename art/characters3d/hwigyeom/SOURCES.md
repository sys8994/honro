# 휘겸의 현행 원천 · 2026-12-12

[제작 기록과 재현 명령](../../../game/docs/topview/WORLD_3D_HWIGYEOM_REFINEMENT_20261212.ko.md) · [해시와 원천 목록](release-mint-2.json) · [첫 두상 교체 기록](release-mint.json)

기준 커밋 70be51a의 몸체·장비·리그·애니메이션에 [Mint Southeast Asian Man Head](https://mint.gg/free-3d-models/southeast-asian-man-head)의 상부 메시와 UV, 수정한 색상 지도를 결합했다. 제공자 FAQ에 따르면 메시와 내장된 텍스처 3개 모두 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)이다. [원본](southeast-asian-man-head.glb) · [공개 다운로드](https://mint.gg/free-3d-models/download/southeast-asian-man-head). 원본의 노멀, ORM, 가슴과 옷은 배포 모델에 넣지 않았다. 눈매와 피부, 머리카락, 수염, 목의 연결, 검은 갓과 갓끈, 겹깃과 어깨띠는 [제작 코드](../../../tools/character-pipeline/hwigyeom_head.py)에 있다. 편집기와 게임은 [동일한 정식 GLB](../../../topview/assets/characters3d/hwigyeom.glb)를 읽는다.

## 이전 CHAR-R1 제작 이력

아래 Blender 원천과 과거 얼굴 출고 절차만으로는 현행 두상을 재현할 수 없다.

FACE-FIT의 승인 초상 기준점·시점은 [얼굴 기준 카드](face-reference.v1.json)에 있다. 얼굴과 안구 중심에 사용한 Blender Studio Human Base Meshes v1.4.1의 CC0 고지, 사용 범위, 고정 해시와 재현 명령은 [공용 원천 §2.4](../../../game/docs/topview/WORLD_3D_CHARACTER_SOURCES.ko.md#24-face-fit-얼굴-원천)를 따른다. 이 순서로 기존 검술 모션을 유지하면서 얼굴만 바뀐 GLB를 재현한다.

V2는 광대의 높이와 볼의 전이, 눈꺼풀과 시선, 턱 폭을 교정했다. 콧수염은 입술과 분리하고 턱수염은 기존 정점색에서 턱끝으로 밀도를 높였다. 새 재질이나 텍스처 없이 저작했다. 현행 얼굴 제작과 출고는 [얼굴 검수 절차](../../../game/docs/topview/WORLD_3D_CHARACTER_SOP.ko.md#1141-aesthetic-prior-인간형-얼굴)를 따른다.

V3 Lite는 승인 초상, 캐릭터 시트의 준정면 및 측면을 [수치 주석](face-fit.v3.json)에 사용했다. 원생 HM08은 검수 과정에서 반려했고, 기존 Studio 형상의 제어를 최적화한 결과를 채택했다. [V2 복원 및 V3 재현 명령](../../../game/docs/topview/WORLD_3D_CHARACTER_SOURCES.ko.md#25-face-fit-v3-lite-실증)

Aesthetic Prior 현행편. 휘겸은 Male Mature의 방향을 기존 두상에 적용해 아래턱의 강한 폭을 살리고 입술과 인중의 전방 돌출을 줄였다. 콧수염과 아래턱 수염은 얼굴 기하에서 위치와 경계를 다시 잡았다. [표준 두상·재현](../../../game/docs/topview/WORLD_3D_CHARACTER_SOURCES.ko.md#28-aesthetic-prior-표준-두상)

[제작 기준 카드](character.json)에 승인 초상·전신 시트, 2D 벡터/리그/모션, 이전 배포 GLB와 캐릭터 식별자를 고정했다. 승인 시트의 갓과 묶은 머리, 먹남색 겹포, 붉은 허리띠, 환도·칼집을 보존한다. 신발에서 정수리까지 약 1.80m는 저작 치수다. 기존 07의 휘겸 인체·머리·손·의복 스킨과 일부 보행/피격/사망 포즈를 배포 GLB에서 회수했다. 이전 Blender 파일은 현재 트리에 없다. 이번 Blender 파일에는 수정할 수 있는 신체·장비 메시, 변형 리그, 별도 액션과 장비 소켓을 보존한다.

## 모션 원천과 가공

Quaternius의 UAL Standard와 UAL2 Standard 무료 배포본은 내부 LICENSE와 고정 SHA-256을 확인했다. UAL1의 앉기·낙하, UAL2의 검술·돌진·점프·착지·슬립·반동 소스에서 자세 변화와 하중을 휘겸의 관절에 옮겼다. 손목·그립, 베기 평면, 발도·납도, 착지와 후속 전환은 승인 시트의 방향과 기존 게임 사건에 맞춰 편집했다. 배포 메시의 인체 원천은 혼로 휘겸 07이다. [UAL Standard](https://opengameart.org/content/universal-animation-library) · [UAL2 Standard](https://opengameart.org/content/universal-animation-library-2) · [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)

| 입력 | 일부 사용 구간 |
| --- | --- |
| UAL1 | Idle 기준, Jump_Loop, Sitting_Idle_Loop |
| UAL2 검술 | Sword_Regular_A/B/C, Sword_Dash_RM, Sword_Block |
| UAL2 물리 반응 | NinjaJump_Start/Idle_Loop/Land, Slide_Loop, Hit_Knockback |
| 기존 휘겸 07 | 대기, 보행, 출발, 보행 위상별 정지, 피격, 사망 |

## 재현

Blender 4.3.2에서 구현했다. 레포 루트에서 임시 경로를 정한 뒤, 위 배포본의 애니메이션 포함 GLB 두 개를 `$CHAR_SCRATCH/ual1.glb`, `$CHAR_SCRATCH/ual2.glb`에 둔다. ZIP 내부 경로와 SHA-256은 [공용 원천 §3.2](../../../game/docs/topview/WORLD_3D_CHARACTER_SOURCES.ko.md#32-고정-가능한-파일-정보)에 있다. 준비된 편집 원천을 수정한 경우 retarget 단계는 생략하고 export부터 실행한다.

```sh
test -s "$CHAR_SCRATCH/ual1.glb" && test -s "$CHAR_SCRATCH/ual2.glb"
git show 084d406b899fb0078b3bac8f1a6c8d4088fbe02b:topview/assets/characters3d/hwigyeom.glb > "$CHAR_SCRATCH/baseline.glb"
blender -b --python-exit-code 1 -P tools/character-pipeline/retarget_hwigyeom.py -- \
  --baseline "$CHAR_SCRATCH/baseline.glb" --ual1 "$CHAR_SCRATCH/ual1.glb" --ual2 "$CHAR_SCRATCH/ual2.glb" \
  --card art/characters3d/hwigyeom/character.json --output "$CHAR_SCRATCH/hwigyeom.blend"
blender -b --python-exit-code 1 -P tools/character-pipeline/export_hwigyeom.py -- \
  --input art/characters3d/hwigyeom/hwigyeom.blend --output "$CHAR_SCRATCH/raw.glb"
npm exec --yes --package=@gltf-transform/cli@4.2.1 -- node tools/character-pipeline/optimize_animation_channels.mjs \
  "$CHAR_SCRATCH/raw.glb" "$CHAR_SCRATCH/sparse.glb"
npm exec --yes --package=@gltf-transform/cli@4.2.1 -- gltf-transform meshopt \
  "$CHAR_SCRATCH/sparse.glb" "$CHAR_SCRATCH/hwigyeom.glb" --level medium
```

원천 재생성본을 채택하려면 `$CHAR_SCRATCH/hwigyeom.blend`를 편집 원천 경로에 반영한 뒤 그 경로를 내보낸다. 검증한 GLB를 정식 경로에 반영하고 소켓, 발바닥, 사망 형상을 표본화한다.

```sh
cp "$CHAR_SCRATCH/hwigyeom.glb" topview/assets/characters3d/hwigyeom.glb
node tools/character-pipeline/sample_hwigyeom.mjs
node topview/tools/sample-actor-geometry.mjs --model hwigyeom
node topview/tools/build-actor-geometry.mjs --check
npm run build
```

## 실제 기예와 동작

| 기예 | 사건과 클립 |
| --- | --- |
| 평참 S00, 사생참 S02, 횡참 S03 | `Draw` → `Slash` → `Recover`. 가속 구간은 몸 기준 왼쪽에서 오른쪽으로 지나간다. 사생참은 기존 준비 사건의 시각으로 길게 당긴다. |
| 회신참 S05 | `Spin`의 골반과 장비가 한 차례 함께 회전한다. 엔진의 기존 360° 단일 접촉을 사용한다. |
| 연참 S07 | 실제 stroke 번호의 `Slash`/`BackSlash`를 사용한다. |
| 응수세 S08 | `Guard`와 기존 자동 반격 사건의 `Slash`. |
| 도약참 S01, 회풍참 S06, 파진연격 S13, 쇄진돌격 S15 | `RushDraw`, 낮은 `Rush`, 실제 접촉과 `RushLand`/`RushRecover`. 파진연격의 후속 검술은 기존 액션을 사용한다. |
| 파산격 S04 | `RushDraw`, `Rush`, 재입력 급강하의 `Dive`, 실제 착지. |
| 월영참 S09, 견인참 S10, 관통참 S11, 회륜검기 S12, 파열참 S14 | `WaveDraw` → 발사 receipt의 `Wave` 타격 위상 → `WaveRecover`. 견인참의 기존 후속 평참이 발생하면 같은 action receipt에서 `Slash`를 재생한다. |

칼 손잡이, 칼끝, 날, 칼집 입구 및 보관 자세는 동일 GLB에서 추출한다. 발도·납도는 한 개의 스킨드 환도를 활주·회수하며 칼집의 외관과 입구를 유지한다. 기본 이동·방향 전환, 취소 시 준비 역재생, 점프·하강·착지·슬립·반동·사망과 휴식은 기존 actor/HPX 상태를 읽는다. 검선의 근접 궤적은 표시용이며 공격 접촉의 허용 높이, 차폐와 피해의 소유권은 기존 전투 코드에 있다.

후속 보완에서는 같은 원천을 사용해 도약의 지지발과 공중 접기, 반동의 뒤쪽 디딤, 착지 압축, 사망의 장비 위치 및 검술 회복을 교정했다. `SwordPalm`, `SheathPalm`, `SheathHold`는 인출·삽입 구간의 실제 손 접점을 검사하는 소켓이다. `SwordHeel`은 기존 날·칼끝과 함께 검기의 표시가 시작되는 날을 정의한다. 표시 효과는 기존 검기의 물리 원점과 축을 참조한다.

## 네 주인공의 출고 마감

현재 편집 원천은 이 폴더의 `.blend`다. 저준비·보행·조깅, 복식과 얼굴의 수정 원천, UAL1 CC0 클립 및 최종 manifest의 재현 순서는 [공통 제작 원천 §3.3](../../../game/docs/topview/WORLD_3D_CHARACTER_SOURCES.ko.md#33-네-주인공의-보행저준비-및-복식-마감)을 따른다.
