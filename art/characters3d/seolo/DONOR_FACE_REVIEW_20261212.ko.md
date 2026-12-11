# 설오 Donor Adaptation — 1차 검수 준비 (2026-12-12)

상태: **원천/SOP 확인 및 donor 우선 후보 선정. 모델 이식·렌더·미술 승인 미완료.**
기준: master e9852f67c30a3a8b9a3528fca648c1e3ad6eb578. 사용자는 20대 건장한 남성 설오의 얼굴을 먼저 개선하도록 위임했다. 얼굴 검수 후보만 대상으로 하며 다른 배우, 게임 manifest, HPX, 기존 모션과 장비는 변경하지 않는다.

## 확인한 정본
- [Donor Adaptation](../../../game/docs/topview/WORLD_3D_CHARACTER_DONOR_ADAPTATION.ko.md): 좋은 얼굴의 큰 형태를 보존하며 조형, 머리, 피부, 목 접합을 개선한다.
- [소단 F03 R6 원천](../sodan/f03-r6/SOURCES.md): Mint Young Woman Head. Vita V3–V7은 초기 탐색 사례이며 최신 승인 얼굴의 직접 donor는 아니다.
- [소단 12/11 표면·기본값 교정](../../../game/docs/topview/WORLD_3D_HCE_SODAN_USER_SURFACE_20261211.ko.md): R3 피부/목/입 교정 후 인게임 승인. 얼굴의 미형과 목 연결을 별도로 확인한다.
- [설오 기준 카드](character.json), [승인 초상](../../portraits/approved-v1/seoro.png), [HCE 초상](../../../topview/face-editor/seolo-reference.webp), [얼굴 특징점](face-reference.v1.json). HCE 초상을 직접 확인했다. 기준 키 1.72 m. 검은 상투, 풀어진 앞머리, 긴 눈매, 단정한 콧대와 입, 단단하지만 과도하게 넓지 않은 하악, 젊고 날렵한 인상. 정면과 측면의 정확한 형상은 미관측이므로 제작 가정이다.
- 현재 HCE GLB topview/face-editor/candidates/seolo.glb: Git blob ee28cc8c342e7d84edd7eca8997dda215261da76, 1,051,000 bytes, EXT_meshopt_compression/KHR_mesh_quantization, 60 joints, 42 animation clips. 실제 헤더/JSON 확인. 스킨 몸통의 두 primitive 중 하나는 피부와 복식 등을 함께 포함하고 다른 하나는 hair fibre. 얼굴 삭제 전 실제 영역/정점·접합을 해석해야 한다. 기존 정식 런타임 GLB는 별도 자산이며 변경하지 않는다.

## 후보 및 권리
1. 우선: [Mint East Asian Man Head](https://mint.gg/free-3d-models/east-asian-man-head), [원본 GLB URL](https://cdn.mint.gg/owned-artifacts/6651ec889d1501f593a3c17cee84ea92e2687fe857a1a608fb21274ccd08e9d9). 게시자 설명 기준 CC0 1.0, 메시 및 내장 텍스처 3장, 19,348 triangles, 1,363,328 bytes, 1 mesh, 1 material, static. 젊은 동아시아 남성, 검은 머리, 차분한 표정. 헤어와 셔츠 깃이 같은 폐곡면에 연결되었을 가능성이 높으므로 분리/정합 실측 필요.
2. 예비: [Mint Young Man Head](https://mint.gg/free-3d-models/young-man-head), 게시자 설명 기준 CC0, 18,880 triangles, 1,479,132 bytes, 3 textures. 파란 눈·갈색 머리·시점 편향 때문에 1번보다 우선순위 낮음.
3. [Mint Stylized Male Head](https://mint.gg/free-3d-models/stylized-male-head)는 과장된 사각턱·눈썹·코로 우선 제외.
CC0 범위는 게시 페이지의 표시를 확인한 것. 원본 바이너리를 직접 취득하지 못했으므로 실제 SHA-256, UV, 표면/헤어 경계 및 원본 다각도 확인은 미완료. URL의 hex 문자열을 검증된 파일 해시로 간주하지 않는다.

## 구현 방침 및 gate
- donor 실물 전/45/측/후면과 clay를 확인한 뒤 머리/목/헤어·옷깃 경계를 지정한다. donor의 얼굴 전체 형태는 보존하고 눈매·눈썹·하악·입 등 큰 인상만 제한적으로 수정한다.
- 기존 상투와 앞머리가 맞으면 재사용하고 donor의 현대식 헤어/깃은 제거한다. 머리·목 접합부를 단순 overlap이나 늘어난 skin으로 가리지 않는다. 목 자세 및 실루엣, 피부색/roughness/normals/weights를 연속시킨다. 설오 얼굴을 별도의 검수 GLB로 저장하고 기존 리그/42 clips/소켓/몸/의상/활 등 보호 계약을 검증한다.
- 최종 실제 GLB의 정면·45도·측면, 목 및 전신, Idle/궁술 대표 포즈에서 확인한다. 기존 GLB와 초상화, donor, 후보를 실제 렌더로 구분한다. 편집 .blend 및 HCE 파라미터는 얼굴 승인 이후 제작 기저와 동일한 형태에서 정합한다. HPX/런타임 회귀 및 사용자 승인 전 master/game 외형 승격 금지.
- 현재 세션의 작업환경에는 Blender가 없고 외부 CDN의 GLB 직접 다운로드가 실패했다. GitHub 연결을 통해 원천과 헤더는 읽었지만 로컬 git clone도 DNS 오류로 실패했다. 미검증 얼굴을 만들었다고 표시하지 않는다.
