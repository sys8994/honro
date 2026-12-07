# 담허 CHAR-ROLLOUT R1

[제작 기준](character.json)에서 배우 ID, 원화, 두상, 전투 소켓과 시전 사건을 확인할 수 있다. 혼로의 P0에서 노년 도사 체형, 56본 인체 변형, 상투, 겹포의 판과 소매, 지팡이와 호리병의 원천을 회수했다. 얼굴은 [Male Mature](../aesthetic-priors/male-mature.blend) CC0 Studio 계열에서 가져와 시선·이마·수염과 옷깃을 담허에 맞췄다. 편집 파일은 분리된 메시, 스킨, 개별 액션 및 소품 본을 포함한다. 공용 라이선스와 원본 해시는 [캐릭터 원천](../../../game/docs/topview/WORLD_3D_CHARACTER_SOURCES.ko.md)에 있다.

- Quaternius UAL1 Standard CC0 — `Walk_Formal_Loop`, `Spell_Simple_Shoot`, `Jump_Start/Loop/Land`, `Sitting_Enter/Idle_Loop/Exit`, `Idle_Talking_Loop`.
- Quaternius UAL2 Standard CC0 — `OverhandThrow`, `Farm_PlantSeed`, `Hit_Knockback`, `Slide_Start`.
- 기존 담허 — 대기의 흉곽과 손가락, 피격, 사망의 시간축.
- 혼로 저작 — 몸통과 팔의 기파·파면, 호리병 인계와 투척, 진목 시전, 지팡이 그립과 지면 접촉, 보행 합류와 발 고정.

기파 M01은 손바닥, M03·M11·M12·M14·M15는 파면, M02·M04·M05·M06·M13은 호리병, M07~M10·M99는 진목 동작을 쓴다. HPX는 기존 기예와 충돌 정책으로 동작한다. 미리보기와 실제 발사는 GLB에서 표본화한 동일한 발사 좌표를 사용한다. 지팡이 받침은 저작된 지지 위상에서 화면에 표시하는 접점이며 HPX 몸통·이동·턴과 별개다.

## 재현

Blender 4.3.2. [UAL 원본 경로와 해시](../../../game/docs/topview/WORLD_3D_CHARACTER_SOURCES.ko.md#32-고정-가능한-파일-정보)의 두 GLB를 `$CHAR_SCRATCH`에 둔다. 원천부터 재생성할 때만 첫 두 단계가 필요하다.

```sh
git show fadcadb38b10fc37de3d061f51b76a41d22af4fa:experiments/party-3d/model/damheo-p0.blend > "$CHAR_SCRATCH/damheo-p0.blend"
blender -b --python-exit-code 1 -P tools/character-pipeline/retarget_damheo.py -- \
  --input "$CHAR_SCRATCH/damheo-p0.blend" --prior art/characters3d/aesthetic-priors/male-mature.blend \
  --ual1 "$CHAR_SCRATCH/ual1.glb" --ual2 "$CHAR_SCRATCH/ual2.glb" \
  --output art/characters3d/damheo/damheo.blend
blender -b --python-exit-code 1 -P tools/character-pipeline/export_caster.py -- \
  --input art/characters3d/damheo/damheo.blend --output "$CHAR_SCRATCH/raw.glb"
npm exec --yes --package=@gltf-transform/cli@4.2.1 -- node tools/character-pipeline/optimize_animation_channels.mjs \
  "$CHAR_SCRATCH/raw.glb" "$CHAR_SCRATCH/sparse.glb"
npm exec --yes --package=@gltf-transform/cli@4.2.1 -- gltf-transform meshopt \
  "$CHAR_SCRATCH/sparse.glb" topview/assets/characters3d/damheo.glb --level medium
node tools/character-pipeline/sample_caster.mjs damheo
node topview/tools/sample-actor-geometry.mjs --model damheo
node topview/tools/build-actor-geometry.mjs --check
```

## 네 주인공의 출고 마감

현재 편집 원천은 이 폴더의 `.blend`다. 저준비·보행·조깅, 복식과 얼굴의 수정 원천, UAL1 CC0 클립 및 최종 manifest의 재현 순서는 [공통 제작 원천 §3.3](../../../game/docs/topview/WORLD_3D_CHARACTER_SOURCES.ko.md#33-네-주인공의-보행저준비-및-복식-마감)을 따른다.


## 손·손목 재저작

지팡이·호리병·진목을 쥔 손을 Blender에서 함께 저작했다. 호리병은 실제 목을 쥐고, 지팡이를 세워 걷는 최신 보행 발자국과 받침 위상은 그대로 사용한다. 시전 원점을 새 GLB로 다시 샘플링한다.

출고 마감 기준 `1a27e70f`의 편집 원천에서 손과 상체 키를 다시 저작한다.

```sh
git show 1a27e70f:art/characters3d/damheo/damheo.blend > "$CHAR_SCRATCH/damheo-before.blend"
blender -b --python-exit-code 1 -P tools/character-pipeline/author_hands.py -- \
  damheo "$CHAR_SCRATCH/damheo-before.blend" "art/characters3d/damheo/damheo.blend"
```

위 Blender export와 Meshopt 명령을 실행해 이 인물의 정식 GLB를 갱신한다. 이어서 기존 보행 표본을 유지하면서 실제 장비 소켓과 사망 접지 형상을 추출한다.

```sh
node tools/character-pipeline/sample_caster.mjs damheo --keep-gait
node topview/tools/sample-actor-geometry.mjs --model damheo
```
