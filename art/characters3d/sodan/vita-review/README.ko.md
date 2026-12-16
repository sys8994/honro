# 소단 Vita V3–V7 — 제작 이력 및 후속 세션 인계

> **이력 전용** · V6는 재질 권리 교체의 근거이며 V7은 명시적으로 열 수 있는 과거 HCE 후보의 원천이다. 현행 소단은 [승인 JSON](../f03-r6/user-face-20261212.json)과 [출고 SOP](../../../../game/docs/topview/WORLD_3D_CHARACTER_SOP.ko.md)에서 확인한다.

> **2026-12-09 V7 당시 계획:** 다음 얼굴 개선은 [V7 GLB](v7/sodan-face-refined-v7.glb)에서 이어가고, [V7 제작·검수·재현 기록](v7/README.ko.md)을 참조한다. V6는 비교 기준으로 보존한다. V7은 얼굴/두상/헤어 국소 변형 후보이며 정식 인게임 모델로 승인되지 않았다.

> **2026-12-09 V6 당시 계획 — 후속 작업은 [V6 자체 제작 텍스처 GLB](v6/sodan-original-materials-v6.glb)에서 시작한다.** 기존 V3~V5의 외부 텍스처를 전부 제거하고 독립적으로 제작한 9장으로 대체했다. CC0 Vita 형상/UV, 기존 리그·모션·복식은 보존했다. [V6 제작/권리/검증](v6/README.ko.md), [검증 JSON](v6/validation.json). V3~V5 및 아래의 재배포 보류 문구는 과거 후보에 대한 기록이다. V6는 공개 검수 후보이며 사용자 미술 승인 또는 인게임 반영은 아니다.

2026-12-09 · **실험/검수 후보 · 미승인 · canonical/인게임 미반영.** 원본 작업 세션: 혼로 3D 검수 에디터 기획. 본 기록은 사용자 요청으로 재사용 가능한 제작 경험을 보존하며 V5를 최종 승인하지 않는다. 일반화한 방식은 [Donor Adaptation 지침](../../../../game/docs/topview/WORLD_3D_CHARACTER_DONOR_ADAPTATION.ko.md).

## 1. 기준과 출처

- 확인 시점 master의 기준: [소단 character.json](../character.json), [SOURCES.md](../SOURCES.md), [승인 초상](../../../portraits/approved-v1/sodan.png), [260916 소단 캐릭터 시트](../../../../tools/party-forge/references/260916_소단_캐릭터시트.png). 작은 체구의 성인, 키 1.59m, 검은 묶은 머리와 붉은 댕기, 상아색 겹옷, 옅은 자주색 깃/소매, 무광 황동 방울, 붉은 부적.
- 기존 정본은 art/characters3d/sodan/sodan.blend 및 topview/assets/characters3d/sodan.glb. 보스 10:boss, p-occultist, npc-sodan 동일 model/profile. 기존 rig/HPX 계약은 [캐릭터 SOP](../../../../game/docs/topview/WORLD_3D_CHARACTER_SOP.ko.md) 및 character.json을 따른다.
- 원천: [Vita.vrm](https://github.com/madjin/vrm-samples/blob/e16eb187100149a315ad92c3c9968f1d5baa6c7d/vroid/beta/Vita.vrm), blob 1d0e68333e7cee8f3df13b036aa55dc00a63282a; beta AvatarSample_3 공식 [CC0 안내](https://vroid.pixiv.help/hc/en-us/articles/360014900113). V2의 별도 기본 피부/홍채 텍스처는 동일 mirror의 vroid/beta/VROID STUDIO Female (Defaults)/Default Textures/1 - Face Editor Textures/. 원본 Vita CC0와 별도 텍스처의 권리는 분리해 판단한다. [VRoid 가이드라인](https://vroid.com/en/studio/guidelines)은 일반 preset에 CC0가 자동 적용되지 않으며 조건에 따라 상업 이용·수정이 가능함을 설명한다. 정확한 beta default texture의 권리 및 공개 재배포 조건은 추가 확인 필요.
- V3 재현 입력: [donor V2 고정 commit 93f07e491e4be97f9ad0cbb1ad4393d47003980d의 donor-v2-vita](https://github.com/sys8994/honro/tree/93f07e491e4be97f9ad0cbb1ad4393d47003980d/art/characters3d/sodan/donor-v2-vita). [기존 V3 검수 브랜치](https://github.com/sys8994/honro/tree/1b72358946343840a3839de2ee6086039b83c2b1/art/characters3d/sodan/donor-v2-vita)는 V2 구성의 입력 경로를 보존한다. V3 standalone GLB 자체가 그 브랜치에 있다고 추정하지 말 것.
- 원본 V2의 README/ADAPTATION/VISUAL_REVIEW는 링크의 원천을 읽는다. 기존에 공개된 V2 자산은 본 작업에서 수정·삭제하지 않았다. V3–V5 원본 패키지의 경고에 따라 새로운 GLB/텍스처/렌더 이미지와 ZIP을 공개 repo에 추가하지 않았다. 자료는 사용자의 개인 ChatGPT Library의 HONRO/Sodan Vita review 폴더에 원본 ZIP으로 별도 보존했다. 사용자 또는 권한 있는 다른 제작 세션에서 파일명을 검색해 가져온다. 공개 배포 권한 및 미술 승인 확보 전 GitHub Pages/정본 자산에 포함하지 않는다.

## 2. 버전별 결과와 사용자 피드백

| 버전 | 변경 | 결과 및 상태 |
|---|---|---|
| V2 | Vita 실제 얼굴·눈·입·목/UV 이식, 기존 소단 몸·헤어·복식·리그·52 clips 유지. 별도 default skin/iris, 속눈썹/눈썹 어둡게, eye overlay 제거 | 강한 애니풍, 목 하단 cap·옷깃 돌출, 머리 접합 실패. 검수 후보 |
| V3 | 얼굴/홍채/눈 주변/코/입/하안부 변형, 헤어 UV·색, 실제 neck/torso 단면 기반 옷깃 yoke 및 피부 노출 감소. donor 얼굴의 구조 유지 | 13,867 triangles, 52 clips, 67 joints. 8방향 cap 진단 25,276→30 pixels(99.88% 감소). 단순 ID raster이며 실제 모든 간섭 해소 의미 아님. 애니풍, hairline, 옷깃 trim/접합은 남음 |
| V4 | 얼굴·체형/옷 단면 변형, 눈/눈썹·턱/목·머릿결 수정, 키 1.59m/7.217등신, 방울 XYZ 각각 0.70배. armature scale/rest socket 및 inverse bind 변경, animation arrays 보존 | 13,867 triangles. 사용자 의도는 만화성 70→30–50, 자연스러운 얼굴·몸·옷, 작은 방울. 사용자는 V4 결과를 반려하고 눈/눈썹 간격 축소, 눈 크기 확대, 이마 돌출/얼굴형 수정, 몸·복식 전면 재제작 요구 |
| V5 | V4 얼굴의 눈/눈썹 안쪽 이동 및 눈 확대, 이마/상안부 국소 깊이·폭 보정. 입·귀·목·헤어 및 텍스처 유지. 기존 옷 삼각형 폐기 후 torso envelope, 깃, 겹소매, 팔랩, 바지/다리랩/신발, 패널 치마, 허리띠·끈·주머니·황동장식 독립 패턴 메시 제작 | 18,160 triangles(+31.0%); 눈흰자 중심 간격 −14.6%, 평균 폭 +10.5%, 높이 +19%, 눈썹 간격 −13.3%. 바인드 공간 메트릭이지 미형성 점수 아님. 52 clips, 67 joints, 6,284 animation sampler arrays, 모든 nodes/sockets/transforms 및 inverse binds 보존. 미승인 |

패키지의 비교 JPG를 확인하면 V4는 머리 비율을 자연화하지만 기존의 부푼 복식 구조와 만화적 얼굴이 남는다. V5는 상의/깃/허리/소매/치마의 구조와 실루엣이 달라지고 얼굴의 눈 변화가 실제로 보인다. 그러나 여전히 스타일화된 얼굴이며, 평면적인 재질·머리/깃 연결·옷의 드레이프와 일부 경계가 원화 품질에 미치지 못한다. V5의 Curse/Summon 등의 웅크린 자세에서 다리–치마 및 일부 소매 간섭이 보고됐다. 독립 완전 인체 mesh, cloth simulation, 새 animation은 제공되지 않는다. 사용자는 이번 접근 자체가 기존 방법보다 유망하지만 결과가 여전히 아쉽다고 평가했다. V5를 승인하거나 설오/휘겸/담허의 모델을 실제 변경하지 않았다.

## 3. 정확한 파일 및 검증

[manifest.json](manifest.json)에 세 원본 ZIP과 GLB 해시를 기록했다. 각 ZIP의 CRC 및 GLB JSON을 직접 검사하여 실제 52 animations·67 joints·triangles를 확인했다. V4 ZIP에 있는 입력 V3 GLB는 V3 standalone과 해시가 일치하며 V5 ZIP 입력 V4 GLB 역시 V4 standalone과 일치한다. V4와 V5의 제공 validator를 실제 입력/출력 GLB로 다시 실행했고 구조 검사 PASS를 재현했다. V3의 donor 대비 cap raster와 full byte 비교는 원본 제공 verification의 보고값이며 이번에 재실행하지 않았다. Blender/HPX/실제 게임 및 미술 승인은 미검증.

이 폴더의 v3/v4/v5에는 각 원본 ZIP의 모든 텍스트(.py/.json/.md/.txt)만 원래 상대 경로와 바이트 그대로 보존한다. 이미지/GLB를 포함한 원본 ZIP은 라이브러리 보관본에서 받는다.

- V3: [원본 README](v3/README.txt), [verification.json](v3/verification.json), [recipe/](v3/recipe). GLB, before/after·정면/측면·대표 pose·neck 이미지 및 hair-fibre-source.png는 ZIP에 있음.
- V4: [원본 README](v4/README-V4.md), [measurements](v4/measurements.json), [validation](v4/validation.json), [source/](v4/source). ZIP에 V3 GLB와 V4 GLB, 비교 이미지 포함.
- V5: [원본 README](v5/README-V5.md), [validation](v5/validation.json), [source/](v5/source). ZIP에 V4 GLB와 V5 GLB, 얼굴·몸·대표 자세/추가 모션 비교 이미지 포함.

## 4. 재현과 다음 세션 지침

실험용 작업 디렉터리에 ZIP을 각각 풀고 hash를 확인한다. Python 의존성 numpy, scipy, pillow, numba. 정확한 입력·스크립트를 섞어 바꾸지 않는다.

- V3: 위 donor V2 고정 commit 폴더를 준비. 원본 ZIP의 recipe/hair-fibre-source.png 유지. HONRO_DONOR_DIR/HONRO_OUTPUT_DIR 환경변수 설정 또는 README의 기본 경로 사용. recipe/finish.py → compact.py → verify.py.
- V4: ZIP source/에서 python refine_v4.py → python validate_v4.py, 결과 source/v4/.
- V5: ZIP source/에서 python rebuild_v5.py → python validate_v5.py → python render_motion_samples.py, 결과 source/v5/.
- 제공 코드는 GLB 수준의 실험용 수치 수정/CPU raster이다. 새 모델을 출고하려면 actual .blend 편집 원천 복구, 정확한 신체 및 복식 구조, 대표 자세 관통/접촉 검수, 새 geometry에 대응하는 actor geometry/HPX 소켓/receipt 및 runtime 확인, 사용자 미술 승인 필요. V4 반려 및 V5 한계부터 해결하며 기존 모델·모션을 맹목적으로 재제작하지 않는다. 승인 전 기존 master의 sodan.blend, runtime GLB, 캐릭터 설정 및 배포 경로 변경 금지.

다른 인물의 제작 세션은 이 사례와 Donor Adaptation 지침을 출발점으로 활용하되 개별 승인 원화/체형/나이/장비에 적합한 donor를 별도로 선정한다. 필요 이상의 파일·레거시 실험을 다시 늘리지 않는다.
