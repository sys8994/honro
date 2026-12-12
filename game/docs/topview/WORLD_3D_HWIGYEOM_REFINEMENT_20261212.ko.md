# 휘겸 2차 조형과 복식 검수 · 2026-12-12

[출고 사양](../../../art/characters3d/hwigyeom/release-mint-2.json) · [현행 GLB](../../../topview/assets/characters3d/hwigyeom.glb) · [현행 편집기](https://sys8994.github.io/honro/topview/face-editor/?hero=hwigyeom) · [1차 조형과 원천](WORLD_3D_HWIGYEOM_DONOR_20261212.ko.md) · [1차 JSON 편집](https://sys8994.github.io/honro/topview/face-editor/?hero=hwigyeom&hwigyeom=mint1)

## 원화와 1차 출고본에서 확인한 차이

1차 휘겸의 얼굴 폭과 하악선, 짧은 수염, 흉터, 낮게 묶은 머리는 유지했다. 실제 초상과 같은 방향에서 비교하면 눈썹의 두꺼운 중심과 둥근 윗눈꺼풀, 매끈하고 붉은 볼 때문에 인상이 어려 보였다. 갓은 챙 테두리의 밝고 굵은 단면이 먼저 눈에 들어왔다. 대기 자세에서는 속깃이 몸통에 가려져 역삼각형의 끝이 잘리고, 가죽띠가 쇄골과 등에서 끊어졌다. 양쪽 갓끈 역시 가슴 위에서 끝났다.

### [조형과 재질](../../../tools/character-pipeline/hwigyeom_head.py)

- 눈썹을 다시 그려 꼬리를 길고 곧게 뺐다. 눈 안쪽 위의 변위 계수는 안으로 0.72 mm, 아래로 0.83 mm이다. 윗눈꺼풀 곡률과 홍채 노출을 함께 줄였다. 미간·눈꼬리·눈 밑·콧방울 옆에 얕은 명암을 더하고 피부 홍조와 색의 균일함을 줄였다. 외형 연령 38~44세를 기준으로 잡았다.
- 이마와 귀 주변에 가는 잔머리 네 묶음을 더하고 뒷머리와 매듭의 결을 따라 밝기를 소폭 바꿨다. 갓을 벗긴 상태와 머리·수염도 제거한 상태에서 두상과 목덜미를 각각 점검했다.
- 챙 지름은 약 594 mm에서 500 mm로 줄였다. 검은 챙은 양면 한 겹에 불투명도 0.76을 적용했다. 가장자리 마감은 높이 1.35 mm이며 갓통과 함께 불투명하다. 지름 2.78 mm의 갓끈을 한쪽 고정부에서 가슴을 돌아 반대편까지 하나의 곡선으로 이었다. 좌우 세 알씩 크기가 다른 매듭 장식을 놓고 끈과 같은 가중치를 썼다. 아래쪽은 가슴을 따라 움직인다.
- 속깃과 겉깃이 앞에서 교차하고 뒤에서 목을 감싸도록 만들었다. 가죽띠는 몸통 표면을 따라 어깨 너머까지 이었다. 허리띠 명도와 손목 피부 경계를 보정했다. 옥 장식은 옷자락 밖에 두고 끈과 함께 앞주름을 따라 움직이게 했다.

### 편집기와 게임

게임과 편집기는 동일한 버전 인자로 같은 정식 GLB를 읽는다. 새 챙과 테두리가 동시에 넓어지고 가슴 쪽 끈에는 너비 조절이 적용되지 않는다. 1차 출고본은 Git에 있던 [기존 파일](../../../topview/face-editor/candidates/hwigyeom-mint-1.glb)을 그대로 보존했다. 이전 저장은 `?hero=hwigyeom&hwigyeom=mint1`, 더 오래된 R3는 `?hero=hwigyeom&hwigyeom=legacy`에서 연다. 새 편집면에 이전 계수를 자동 적용하지 않는다.

- 기본값 41개, 양 끝 82개, 초기화, JSON 왕복, 새로고침, 구버전 격리, 실제 브라우저와 CLI 내보내기를 확인했다. 브라우저 편집 예시의 SHA-256은 `6c124b808e7d0903814f83ce857d37a7531afa56bbf26b59bbe39040f321af33`이다. 이전 1차 JSON은 원래 기저에서 이전 출력과 일치했다. 390×844 터치 화면에서 세 가지 표시 전환, 네 방향과 여섯 동작의 시간 이동 및 기본값 내보내기도 통과했다.
- 변경 전후 삼각형은 42,999개와 50,582개, 파일은 3,774,720바이트와 4,123,928바이트이다. glTF Validator 오류 0건, 기존 `NODE_SKINNED_MESH_NON_ROOT` 경고 1건이다. 제작을 다시 실행해 출고 파일과 바이트 일치를 확인했다.
- 64개 관절과 52개 클립, 2,878개 채널을 유지했다. 역바인드 및 애니메이션 접근자 2,706개의 디코딩한 바이트가 원본과 같다. 접점 및 쓰러짐 표본을 재산출했으며 소켓 수치와 게임 로직은 그대로다.
- 타입 검사, 공식 빌드, HCE 기본값 동기화, 캐릭터 형상 검사, 타이틀에서 편집기 진입을 통과했다. 관련 Node 검사 99개 중 97개가 통과했다. 두 실패는 [이전 작업의 대조군](WORLD_3D_HWIGYEOM_DONOR_20261212.ko.md#기술-확인-범위)에서도 재현한 O04 피해량 및 담허 발사 소켓이다. 테스트 기대값은 유지했다.
- 검수 범위는 같은 조명과 카메라의 전후 비교, 앞·사선·옆·뒤, 대기·발도·베기·검기 대표 시점이다. 소매가 크게 접히는 일부 각도에는 기존 각진 실루엣이 남는다. 갓끈은 스킨 변형을 따르며 별도 물리 시뮬레이션이 없다. 전 프레임의 의상 간섭과 저사양 기기 성능은 미검증이다. 최종 미술 평가는 사용자 검수 대상으로 남긴다.

## 재현

[1차와 같은 개발 환경](WORLD_3D_HWIGYEOM_DONOR_20261212.ko.md#재현)에서 아래 명령을 저장소 루트에서 실행한다. 70be51a의 원본 자산과 로컬 Chromium 경로를 가리키는 `CHROME_BIN`이 필요하다. 비교 렌더는 1차 출고본을 기준으로 사용한다. 원화 칸을 제외한 모든 비교 컷은 프로젝트의 Three.js와 GLTFLoader로 그린다.

```bash
D=_local/hwigyeom
T=tools/character-pipeline
mkdir -p "$D"
git show 70be51adcbbaaf4a534df9d0137a2f3842e88ff2:topview/assets/characters3d/hwigyeom.glb > "$D/before.glb"
node "$T/decode-hwigyeom.mjs" "$D/before.glb" "$D/body.glb"
python "$T/hwigyeom_head.py" "$D/body.glb" art/characters3d/hwigyeom/southeast-asian-man-head.glb "$D/rebuilt.glb"
cmp "$D/rebuilt.glb" topview/assets/characters3d/hwigyeom.glb
node "$T/sample_hwigyeom.mjs"
node topview/tools/sample-actor-geometry.mjs --model hwigyeom
node "$T/register-hwigyeom.mjs" "$D/body.glb"
node topview/tools/build-actor-geometry.mjs --check
node topview/tools/check-hce-game-defaults.mjs
npm run typecheck
npm run build
python "$T/render_hwigyeom.py" topview/face-editor/candidates/hwigyeom-mint-1.glb --output "$D/r2"
python -m http.server 8123 --bind 127.0.0.1 &
SERVER=$!
python topview/tests/hce-hwigyeom-browser.py http://127.0.0.1:8123
python topview/tests/hce-sodan-f03-browser.py http://127.0.0.1:8123
CHROMIUM="$CHROME_BIN" python topview/tests/map_rest_01.py http://127.0.0.1:8123/ "$D/boot" --boot-only --face-editor
kill "$SERVER"
node --test topview/tests/{hce*,hpx-m,equipment-motion,motion-continuity,actor-identity}.test.mjs
```
