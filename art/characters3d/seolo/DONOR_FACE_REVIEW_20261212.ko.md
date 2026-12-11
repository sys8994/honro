# 설오 Donor Adaptation — 1차 검수 준비 (2026-12-12)

상태: **R3 실제 얼굴 형상 개선·Three.js 렌더·브랜치 보존 성공. 사용자 미술 검수 대기.**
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
CC0 범위는 게시 페이지의 표시를 확인한 것. 원본 GLB는 Actions에서 실제 취득·검사했다. SHA-256 deb1173369cd5b089fa4403ae03342167f7b3c27352eed7f974bb93742766341. 원본 색상 및 clay 4각도와 실제 UV/기하를 확인했다. URL의 hex 문자열을 검증된 파일 해시로 간주하지 않는다.

## 구현 방침 및 gate
- donor 실물 전/45/측/후면과 clay를 확인한 뒤 머리/목/헤어·옷깃 경계를 지정한다. donor의 얼굴 전체 형태는 보존하고 눈매·눈썹·하악·입 등 큰 인상만 제한적으로 수정한다.
- 기존 상투와 앞머리가 맞으면 재사용하고 donor의 현대식 헤어/깃은 제거한다. 머리·목 접합부를 단순 overlap이나 늘어난 skin으로 가리지 않는다. 목 자세 및 실루엣, 피부색/roughness/normals/weights를 연속시킨다. 설오 얼굴을 별도의 검수 GLB로 저장하고 기존 리그/42 clips/소켓/몸/의상/활 등 보호 계약을 검증한다.
- 최종 실제 GLB의 정면·45도·측면, 목 및 전신, Idle/궁술 대표 포즈에서 확인한다. 기존 GLB와 초상화, donor, 후보를 실제 렌더로 구분한다. 편집 .blend 및 HCE 파라미터는 얼굴 승인 이후 제작 기저와 동일한 형태에서 정합한다. HPX/런타임 회귀 및 사용자 승인 전 master/game 외형 승격 금지.
- 로컬 환경의 Blender/직접 CDN/git clone/브라우저 제약을 Actions 다운로드와 Three.js 렌더, 로컬 Python/NumPy/SciPy 직접 GLB 기하 수정으로 해결했다. Blender .blend 및 HCE 조절 파라미터 재연동은 아직 하지 않았다.


## R1 → R2 실제 구현·검수 결과
- R1: 소단 donor SOP를 적용해 기존 얼굴 영역 7,518개 삼각형(눈/눈썹/흉터/템플 헤어 포함)을 기존 인덱스에서 제거. 하부 목 416개 삼각형 보존. donor의 깃/아래 목 제거, 16,421개 삼각형 유지. 기존 76점과 donor 177점의 경계 사이에 253개 삼각형 접합 띠 생성. 기존 스킨 웨이트 전이 및 head 본 중심 고정, 원본 diffuse/normal 유지.
- R1 렌더에서 관자/후두부 이중 헤어와 과한 피부 붉은색 확인. R2에서는 donor의 볼 폭과 눈꼬리, 입 주위, 두상 헤어 볼륨을 제한적으로 수정하고 기존 상투와 앞머리 유지. 기존 헤어 재질을 어둡게 하고 목 경계 피부색을 블렌딩.
- 생성물: [seolo-donor-r2.glb](donor-review/seolo-donor-r2.glb), 2,913,248 bytes, SHA256 a6b5f73deb82d9e5f120ef4b3335f2b8061db459b9bf4c9a9522a4ebb8a1b414. 로컬과 Actions 결과의 해시 일치. [기하 기록](donor-review/seolo-donor-r2.json), [4각도 실제 비교](donor-review/source-review.jpg), [전신](donor-review/R2-full.png), [Idle](donor-review/R2-idle.png), [Draw](donor-review/R2-draw.png), [Hold](donor-review/R2-hold.png).
- 재현: [decode.mjs](donor-review/decode.mjs), [graft.py](donor-review/graft.py), [inspect_mesh.py](donor-review/inspect_mesh.py), [Actions run 48814075449](https://github.com/sys8994/honro/actions/runs/48814075449) success. 원본과 결과를 직접 로드·캡처했으며 커밋/푸시도 성공.
- 구조 검사: 노드, skin, 42개 animation 정의, 60개 joints 동일. decoded 원본 BIN prefix byte-identical, 비얼굴 삼각형과 별도 장비 primitive 유지. 신규 웨이트 합 오차 최대 약 5.96e-8, 좌표 유한. 1e-5m 좌표 반올림 검사에서 연결 띠 상하 경계에 open edge 없음. 다만 전체 donor/잔존 목 표면에는 open edge 618개, nonmanifold edge 0개가 관찰됨. 전체 closed manifold 또는 HPX 동작 검증 완료로 간주하지 않는다.
- 미술 판정: 기존보다 눈/코/입의 자연스러운 해부와 피부 디테일 개선. 그러나 승인 초상의 날카로운 무표정/단단한 인상에는 아직 못 미침. donor의 구레나룻 및 후두부 아래쪽 헤어 경계, 원래 흉터 재구성, 목 피부 색/법선의 미세한 차이는 잔여 과제. 전신/Idle/Draw/Hold는 실제 Three.js 정지 프레임을 검사했을 뿐 전체 클립과 게임 상호작용/HPX 통합은 미검증. 편집기 호환과 사용자 미술 승인 전 master, 게임 manifest, 런타임 모델 교체 금지.


## R3 — 진중한 기본 표정 및 얼굴형 (2026-12-12)

사용자 평가: R2의 입꼬리, 눈썹, 미간, 눈빛이 웃는 인상으로 보이며 설오 원화의 진지한 얼굴과 다르다. 얼굴형도 크게 개선해야 한다. 대화 중 생성한 이미지 두 장은 의도 참고용으로만 사용했다. 그 이미지를 3D 렌더라고 표시하지 않으며, 이미지 픽셀을 GLB에 베이크하지 않았다. 승인 초상화가 우선 기준이다.

- R2 원천 SHA-256 a6b5f73deb82d9e5f120ef4b3335f2b8061db459b9bf4c9a9522a4ebb8a1b414에서 작업. 실제 512px 고정 정사영 렌더의 얼굴 위치를 정점 좌표에 매핑.
- 눈썹 안쪽 하강/미간 접근, 눈썹뼈/미간의 완만한 깊이 변화, 눈꺼풀 개방 축소 및 눈꼬리 각도, 입꼬리 하강 및 입술 돌출 완화. 볼 폭/깊이를 감소시키고 하악과 턱끝의 윤곽과 길이, 콧대/콧방울을 조절. 첫 강한 변형의 CPU 렌더는 지나치게 찡그린 인상이라 반려하고, 입꼬리/눈꺼풀/미간 수치를 줄여 R3로 선정했다.
- 얼굴 primitive의 POSITION/NORMAL/COLOR_0만 변경. 원본 텍스처·UV·정점 인덱스·스킨 웨이트·본·소켓·42 clips·헤어·목 접합 경계 위치·몸/복식/장비 보존. 메타데이터상 meshes/nodes/skins/animations/textures/images/bufferViews 동일. 허용 배열 밖 BIN 바이트 일치.
- [R3 GLB](donor-review/seolo-donor-r3.glb), 2,913,264 bytes, SHA-256 fd6b413ecf4e0394c56b3fb9462c0b560e2557b539d0ed6ab9a535ab29b147cd. 로컬과 CI 재현 해시 동일. [수치 결과](donor-review/seolo-donor-r3.json), [제작 코드](donor-review/tune_seolo_r3.py).
- 위치 변경 4,387/10,518점, 법선 4,776점, 색 3,154점, 최대 변위 7.547 mm, 영향을 받은 삼각형 6,865개 중 면 방향 반전 0, 최소 면적비 0.345, 목 접합 경계 변위 0 mm. 이는 국소 형상 검사이며 전체 manifold/자기교차 검사나 미형성의 정량 증명이 아니다.
- [실제 WebGL 원화 비교](donor-review/R3-portrait-comparison.jpg), [R2/R3 정면·사선 비교](donor-review/R3-before-after.jpg), [정면/사선/측면](donor-review/R3-angles.jpg), [전신/궁술](donor-review/R3-poses.jpg). [Actions 48818272584](https://github.com/sys8994/honro/actions/runs/48818272584) 성공, 생성/렌더/브랜치 push 확인. 결과 commit 94d3338aa13046179ed73ed085d33be50426457f.
- 자체 시각 판정: 미소가 줄고 진지한 표정이 생겼으나 원화 대비 미간이 다소 강하고 턱·광대의 개성, 헤어 구조, 기존 흉터와 R2 목 접합 명암 띠가 남아 있다. 헤어 및 목 접합은 이번 표정/얼굴형 수정에서 의도적으로 보존했다. HCE 파라미터 기저 재연동 및 실제 게임/HPX 통합·전체 모션 검수 미실시. 사용자 얼굴 승인 전 master 또는 runtime 변경 금지.


## R4 — 미형 및 목–머리 정렬 보정

사용자가 R3의 과장된 미간/눈썹/눈 각도와 우락부락한 하악, 앞으로 꺾인 목을 반려했다. R3에 누적 수정하지 않고 R2에서 중립적인 입선, 작은 미간 변형, 자연스러운 눈꺼풀 및 완만한 눈썹, 좁은 하안부를 새로 제작했다. 볼의 과도한 음영과 사각턱을 완화했다. 머리·헤어·목의 공통 연속 변형으로 머리 중심을 24 mm 후방 이동, 기존 목 축의 전방 기울기 17.8238° → 5.4470°. head 로컬 translation 및 head/follow_hair 두 inverse bind만 변경, 기존 목 하단·의상·장비 유지. 3개 피부 primitive의 연결부 법선은 좌표 weld와 제한적 그래프 평균으로 연속화했다.

- [R4 GLB](donor-review/seolo-donor-r4.glb): 2,913,288 bytes, SHA256 `70d133de9081d3ccf9917cbeb725da9e60a219a8740ec80b71e0691e87c1e9ea`. 로컬과 CI 생성 결과 동일.
- [얼굴 수정 수치](donor-review/seolo-r4-face-metrics.json), [목/본 수정 수치](donor-review/seolo-donor-r4.json). 얼굴 단계 위치 6,855개, 최대 5.061 mm; 목/머리 단계 위치 11,778개, 최대 24 mm. 두 단계 신규 삼각형 방향 반전 0. 60 joints, 42 clips, 모든 animation 정의 및 2,057 sampler accessor 배열, skin joint/weight 배열, triangle indices 보존. head 외의 노드 변환 동일. 허용 영역 외 BIN 동일. 얼굴/목의 자기교차 전수검사나 전체 게임 검수로 간주하지 않는다.
- 재현: `python art/characters3d/seolo/donor-review/tune_face_r4.py art/characters3d/seolo/donor-review/seolo-donor-r2.glb /tmp/face-stage.glb` 후 `python art/characters3d/seolo/donor-review/straighten_neck_r4.py /tmp/face-stage.glb topview/face-editor/seolo-parts.bin /tmp/seolo-donor-r4.glb`.
- [R3/R4 비교](donor-review/R4-before-after.jpg), [다각도](donor-review/R4-angles.jpg), [모션 표본](donor-review/R4-poses.jpg), [CI 48820211082](https://github.com/sys8994/honro/actions/runs/48820211082). 실제 Three.js WebGL 검수 성공. 이전 실행의 카메라 벡터 오기는 별도 커밋으로 교정했다. 로컬 WebGL 제약은 CPU 진단과 CI 캡처로 보완했다.
- R4는 미술 검수 후보. 목 위치와 표정의 명백한 과장 완화가 우선이며 원화의 눈매·코·헤어 실루엣 일치까지 승인된 것은 아니다. 잔존 머리카락 경계 및 일부 목 표면 명암은 추가 개선 여지가 있다. 머리 pivot 이동은 궁술 접촉 및 HPX 호환성의 후속 검수가 필요하다. 얼굴 에디터, 게임 manifest 및 master 미반영.


## R5 — 양쪽 눈의 조화, 진중한 입선, 앞머리 재구성

R4를 입력으로 사용. 사용자는 눈의 좌우 비대칭과 작은 눈, 웃는 입꼬리, 뭉친 앞머리를 반려했다. 승인 초상화의 열린 이마, 방향성 있는 비대칭 머리 다발, 차분한 눈매를 기준으로 했다. 얼굴 전체를 대칭화하거나 R4의 목/머리 위치를 되돌리지 않는다.

- 실제 R4 정면 640px/0.4m 투영에서 좌우 눈꼬리·눈꺼풀·홍채를 각각 주석화. 목표 가로폭 좌 47→54px, 우 53→54px; 세로폭 좌 13→15px, 우 12→15px. 이는 수동으로 설정한 변형 제어점 목표이며 실제 출력의 독립 실측값이 아니다. RBF 국소변형 및 좌안의 대응 우안 깊이 보정. 얼굴 전체 미러링 없이 눈 주변 UV에만 우안 색상 투영을 블렌딩. UV atlas의 불연속 좌표를 직접 보간할 때 나타난 색 점을 RGB 투영 보간으로 개선했다. 원본 diffuse 2048² 중 16,815px 수정. 기존 UV 및 원본 이미지 bytes 보존.
- 입꼬리 목표 3px 하향, 입술의 두께와 전방 돌출 및 붉은색 소폭 완화. RBF 국소변형으로 볼·턱 및 목의 정상 형상 보호. 얼굴 위치 1,437개, 법선 1,803개, 색 1,034개 수정; 최대 변위 3.6213mm, 방향 반전 0, 목 경계 이동 0mm.
- 기존 앞머리 소유영역 34/35/37의 240 삼각형을 비활성화, 두피·상투·목뒤 기존 1,128 삼각형 보존. 22개 비균일 곡선 가이드에 테이퍼된 타원 단면 sweep(6,204 정점, 12,320 삼각형)을 생성, 기존 헤어 fibre 재질 및 head 본 사용. 새 다발 topology 경계/비다양체 edge 0, 웨이트 합 1. 첫 검수에서 보인 일부 두피 겹침을 단면 전체의 연속 lift로 완화했다. 원화 수준의 가는 헤어카드와 측후두부 전면 교체까지 달성한 것은 아니며 다발 사이 음영/겹침은 추가 미술 개선 여지가 있다.
- [R5 GLB](donor-review/seolo-donor-r5.glb) 5,087,796 bytes, SHA256 `fea9d27232678481e91d3b483d236d85f2e7ac338028a35f9e688386264add53`. 로컬 생성물과 CI 결과 해시 동일. [기하 수치](donor-review/seolo-r5-face-metrics.json), [텍스처 수치](donor-review/seolo-donor-r5.json).
- 60 joints, 42 clips, 노드/스킨/animation 정의와 2,057 animation sampler accessor 배열 동일. 변경 범위 외 기존 primitive 정점 및 인덱스 보존(앞머리 index 교체와 얼굴 POSITION/NORMAL/COLOR_0 제외). 대표 실제 WebGL 정면/사선/측면/후면, Idle/Draw/Hold 프레임 검수 [CI 48824873722](https://github.com/sys8994/honro/actions/runs/48824873722). 로컬 WebGL context 생성 제약은 CPU 진단 및 CI 실제 캡처로 보완. 초기 CI 카메라 벡터 오기는 별도 수정. 최종 생성·WebGL·브랜치 저장 성공. 전체 다발 자기교차 및 전체 모션 접촉/HPX 검수는 미실시.
- 재현: `python art/characters3d/seolo/donor-review/tune_seolo_r5.py art/characters3d/seolo/donor-review/seolo-donor-r4.glb topview/face-editor/seolo-parts.bin /tmp/r5-geometry.glb` 후 `python art/characters3d/seolo/donor-review/balance_eye_texture_r5.py /tmp/r5-geometry.glb /tmp/seolo-donor-r5.glb`.
- [R4/R5 비교](donor-review/R5-before-after.jpg), [다각도](donor-review/R5-angles.jpg), [모션](donor-review/R5-poses.jpg). 미술 검수 후보로 별도 브랜치에 유지. HCE/정식 인게임/마스터 미승격. 새 헤어의 폴리곤 및 새 diffuse PNG로 파일 크기가 늘었으므로 미술 승인 뒤 경량화 검토.
