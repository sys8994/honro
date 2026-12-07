# 소단 CHAR-ROLLOUT R1

[제작 기준](character.json)에 10장 보스와 동료의 공용 모델 ID, 승인 초상·전신 시트, 두상과 소켓을 기록했다. 혼로의 기존 소단 Blender에서 겹옷, 리그, 상투와 댕기, 방울 메시를 회수했다. [Female Adult](../aesthetic-priors/female-adult.blend) 표준 두상에서 자연스럽게 연결된 얼굴·목과 안구를 가져오고 머리 아래에 정합했다. 부적은 시트의 종이와 붉은 문양에서 재료·실루엣을 가져왔다. 방울에는 흔드는 손, 입구, 추와 매듭의 별도 접점을 두었다. 댕기 두 자락은 각각 저작한 움직임을 갖는다.

- Quaternius UAL1 Standard CC0 — `Walk_Loop`, `Spell_Simple_Enter/Shoot`, `Jump_Start/Loop/Land`, `Sitting_Enter/Idle_Loop/Exit`, `Idle_Talking_Loop`.
- Quaternius UAL2 Standard CC0 — `OverhandThrow`, `Farm_PlantSeed`, `Idle_Lantern_Loop`, `Slide_Start`, `Hit_Knockback`.
- 기존 소단 — 대기, 초기 피격과 넘어지는 구간. 혼로에서 장비와 손목, 옷자락, 지지발, 시전 끝점과 사망 낙착을 저작했다.

혼령탄·투과령·황천창·회귀망령은 `Spirit`, 부적 계열은 `Curse`, 배회령·등불귀·먹귀는 `Summon`, 호혼령은 `Ward`, 역천령·반향령·만혼귀결은 `BellRite`를 쓴다. 보스의 호환 `LO*` 기예와 기존 경고·회복 사건도 같은 모델에서 표현한다. 부적의 실제 빗나감·부착·저장·포획 및 보조령의 발사 위치는 기존 HPX 규칙을 사용한다.

## 재현

Blender 4.3.2. [검증한 UAL ZIP/GLB와 라이선스](../../../game/docs/topview/WORLD_3D_CHARACTER_SOURCES.ko.md#32-고정-가능한-파일-정보)의 두 GLB를 `$CHAR_SCRATCH`에 준비한다. 편집된 원천에서 다시 내보낼 때 첫 두 단계는 생략한다.

```sh
git show fadcadb38b10fc37de3d061f51b76a41d22af4fa:experiments/character-refinement/model/final/sodan.blend > "$CHAR_SCRATCH/sodan-base.blend"
blender -b --python-exit-code 1 -P tools/character-pipeline/retarget_sodan.py -- \
  --input "$CHAR_SCRATCH/sodan-base.blend" --prior art/characters3d/aesthetic-priors/female-adult.blend \
  --ual1 "$CHAR_SCRATCH/ual1.glb" --ual2 "$CHAR_SCRATCH/ual2.glb" \
  --output art/characters3d/sodan/sodan.blend
blender -b --python-exit-code 1 -P tools/character-pipeline/export_caster.py -- \
  --input art/characters3d/sodan/sodan.blend --output "$CHAR_SCRATCH/raw.glb"
npm exec --yes --package=@gltf-transform/cli@4.2.1 -- node tools/character-pipeline/optimize_animation_channels.mjs \
  "$CHAR_SCRATCH/raw.glb" "$CHAR_SCRATCH/sparse.glb"
npm exec --yes --package=@gltf-transform/cli@4.2.1 -- gltf-transform meshopt \
  "$CHAR_SCRATCH/sparse.glb" topview/assets/characters3d/sodan.glb --level medium
node tools/character-pipeline/sample_caster.mjs sodan
node topview/tools/sample-actor-geometry.mjs --model sodan
node topview/tools/build-actor-geometry.mjs --check
```

## 네 주인공의 출고 마감

현재 편집 원천은 이 폴더의 `.blend`다. 저준비·보행·조깅, 복식과 얼굴의 수정 원천, UAL1 CC0 클립 및 최종 manifest의 재현 순서는 [공통 제작 원천 §3.3](../../../game/docs/topview/WORLD_3D_CHARACTER_SOURCES.ko.md#33-네-주인공의-보행저준비-및-복식-마감)을 따른다.


## 손·손목 재저작

방울과 부적 손목, 엄지 대립과 손가락을 실제 시전 자세에 맞췄다. 좌정의 손 대상은 무릎과 겹옷 위에 둔다. 실제 시전 소켓은 새 GLB에서 추출하고 최근 저작한 보폭은 유지한다.

출고 마감 기준 `1a27e70f`의 편집 원천에서 손과 상체 키를 다시 저작한다.

```sh
git show 1a27e70f:art/characters3d/sodan/sodan.blend > "$CHAR_SCRATCH/sodan-before.blend"
blender -b --python-exit-code 1 -P tools/character-pipeline/author_hands.py -- \
  sodan "$CHAR_SCRATCH/sodan-before.blend" "art/characters3d/sodan/sodan.blend"
```

위 Blender export와 Meshopt 명령을 실행해 이 인물의 정식 GLB를 갱신한다. 이어서 기존 보행 표본을 유지하면서 실제 장비 소켓과 사망 접지 형상을 추출한다.

```sh
node tools/character-pipeline/sample_caster.mjs sodan --keep-gait
node topview/tools/sample-actor-geometry.mjs --model sodan
```
