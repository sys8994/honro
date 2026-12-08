# 소단 Vita donor V2 — experimental / 미승인

## 실제 교체
- `sodan-vita-draft.gltf`: 최신 기준 `1f3b72d`의 기존 게임 GLB에서 얼굴/안구/눈썹에 해당하는 5개 연결 컴포넌트(2175 정점, 4247 triangles)를 제외하고, VRoid 공식 CC0 Vita의 실제 얼굴·눈·입·눈썹·후두부·목·상부 피부로 교체. HCE 국소 보정 없음. 기존 머리카락, 묶음, 빨간 댕기, 의상, 손, 장비와 기존 리그/소켓/52개 애니메이션 채널을 보존했다.
- donor의 정점/UV/텍스처를 사용했다. 동일 비율 0.735로 축척 조정, 소단 기존 눈높이에 정렬, 홍채를 갈색 계열로 어둡게 하는 재질 조정. 기존 머리카락은 아직 신규 두상에 재피팅하지 않았다.
- `rig-uncompressed.bin`, `graft.bin`, `vita-m0.png`~`vita-m9.png`를 glTF와 같은 폴더에 유지한다. 원래 meshopt 압축을 해제한 glTF이며, 원래 압축 BIN은 이 브랜치에서 제거했다. Blender에서 가져오기 후보이지만 실제 Blender에서 로딩/애니메이션 검증은 미실시.

## 목 topology
기존 피부를 늘리지 않고 donor의 실제 상부 피부를 두 평면으로 자르고, 그 경계를 ear-clipping으로 삼각화하여 닫았다. 용접 허용오차 1um로 동일 위치를 일치시켰으며 2개 퇴화 삼각형을 제거했다. 목 하단 boundary 88 -> 0, non-manifold 0, 면 방향 불일치 0. 자세한 검사 `neck-topology-check.json`. 얼굴 원본의 두 눈꺼풀 및 입술 경계 80개는 그대로이며 실제 안구/구강 구조 전체는 추가 검사 필요. 이 검사만으로 collar 간섭/자세별 틈/자가교차가 해결됐다고 판정하지 않는다. 임시 cap이 아니고 실제 donor의 절단된 하단을 닫는 기하학적 표면이나, 목과 collar의 시각 정합은 검수 전.

## 출처
Vita 원본: https://github.com/madjin/vrm-samples/blob/e16eb187100149a315ad92c3c9968f1d5baa6c7d/vroid/beta/Vita.vrm (blob 1d0e68333e7cee8f3df13b036aa55dc00a63282a), pixiv 공식 CC0: https://vroid.pixiv.help/hc/en-us/articles/360014900113. VRM metadata CC0 및 commercial allow 확인. Victoria Rubin 역시 실제 VRM 및 CC0 확인했으나 이식하지 않았다. 기존 소단 geometry/animation은 HONRO 원천. `graft-report.json`은 첫 교체 단계 기록이며 최종 하단 경계 수치는 `neck-topology-check.json`이 우선한다.

## 승인 조건
기존 머리/댕기와 새 두상의 정합, 얼굴 미형 및 원화 적합도, collar 실제 가시 간섭, 실제 Blender/인게임 idle 및 시전 pose, HPX 호환, source .blend 재구성은 미검증. 이 브랜치는 공개 검수용으로만 유지하고 master/실제 게임 자산에 반영하지 말 것.
