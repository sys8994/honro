# 휘겸의 두상 교체와 HCE 동기화 · 2026-12-12

> 이 문서는 1차 제작 당시의 기록이다. [현재 휘겸과 재현 명령](WORLD_3D_HWIGYEOM_REFINEMENT_20261212.ko.md)을 먼저 확인한다. 이 문서의 명령으로 1차 GLB를 재현할 때는 `8ab3748`의 코드를 사용한다.

[1차 출고 기록](../../../art/characters3d/hwigyeom/release-mint.json) · [1차 GLB](../../../topview/face-editor/candidates/hwigyeom-mint-1.glb) · [1차 편집](https://sys8994.github.io/honro/topview/face-editor/?hero=hwigyeom&hwigyeom=mint1) · [이전 R3 편집](https://sys8994.github.io/honro/topview/face-editor/?hero=hwigyeom&hwigyeom=legacy)

`1aea079`의 제작 지침을 적용했다. 휘겸의 몸체와 동작 기준은 `70be51a`다. 작업 도중 올라온 `809c509`의 지도 지침을 그대로 이어받았다. 미술 판단은 제작자의 중간 검수 단계이며 사용자의 최종 승인은 남아 있다.

## 원화에서 읽은 인상과 원천 선택

[승인 초상](../../../art/portraits/approved-v1/hwigyeom.png)에서 시선은 좁고 깊다. 미간을 심하게 찌푸리지 않고 윗눈꺼풀로 홍채 일부를 덮는다. 콧등의 곧은 선이 콧방울에서 둥글게 끝나고, 인중 아래의 짧은 콧수염과 아랫입술 밑의 어두운 지점 사이로 입술이 보인다. 각진 하악은 귀 밑부터 턱끝까지 한 흐름으로 읽힌다. [시트](../../../tools/party-forge/references/260916_휘겸_캐릭터시트.png)의 측면과 후면에서 관자 앞의 잔머리, 낮은 매듭, 귀 뒤 목선, 흰 속깃과 큰 겹포의 폭을 확인했다. [기준 카드](../../../art/characters3d/hwigyeom/character.json)와 [얼굴 주석](../../../art/characters3d/hwigyeom/face-reference.v1.json)은 비교용으로 보존했다.

기존 얼굴은 눈 아래의 밝은 경계와 양쪽 시선 차이, 입 주변의 돌출, 납작한 귀와 비어 보이는 뒷머리가 특히 사선에서 드러났다. 기존 시트의 체구, 하악의 직선, 검은 갓과 먹남색 겹포는 살린다.

Mint의 GLB 다섯 개를 직접 내려받아 같은 조명에서 정면, 40도, 측면, 후면으로 열었다.

| 후보 | 판단 |
| --- | --- |
| [Southeast Asian Man Head](https://mint.gg/free-3d-models/southeast-asian-man-head) | 채택. 눈두덩에서 뺨까지의 부피와 입 주변의 완만한 전이가 적합했다. 두피와 목은 별도 복원이 필요했다. |
| [Middle Aged Man](https://mint.gg/free-3d-models/middle-aged-man-head) | 깊은 주름과 밝은 눈 때문에 시트보다 나이 들어 보였다. |
| [Bearded Man](https://mint.gg/free-3d-models/bearded-man-head) | 두꺼운 수염이 턱의 형상에 포함돼 짧은 수염과 하악을 따로 조형하기 어려웠다. |
| [East Asian Man](https://mint.gg/free-3d-models/east-asian-man-head) | 설오의 원천. 부드러운 인중과 턱이 두 사람의 구분을 약하게 했다. |
| [Stylized Male](https://mint.gg/free-3d-models/stylized-male-head) | 강한 미간과 돌출된 면이 차분한 원화와 거리가 있었다. |

[제공자 설명과 FAQ](https://mint.gg/free-3d-models/southeast-asian-man-head)에서 메시 및 내장 텍스처 3개 모두 CC0 1.0임을 확인했다. [원본 GLB](../../../art/characters3d/hwigyeom/southeast-asian-man-head.glb)는 1,328,720바이트, 19,128삼각형이다. 얼굴 영역의 메시, UV, 수정한 색상만 썼다. 원본의 몸통, 옷, 노멀과 ORM은 쓰지 않았다. 원본과 출고본의 SHA-256은 출고 기록에서 확인한다. 기존 몸체와 복식 및 모션의 출처는 [SOURCES](../../../art/characters3d/hwigyeom/SOURCES.md)에 남겼다.

## 수정과 재검수

1. 얼굴과 표정. `sculpt`에서 donor 축을 mm로 바꾸고 아래턱 양측에 최대 4.3 mm, 광대 주변에 1.35 mm의 완만한 폭을 추가했다. 입 주변은 최대 4.2 mm 후퇴시켰다. 눈의 가로 길이와 위아래 개구, 눈꼬리, 눈썹을 별도로 조정했다. `paint`에서 양안 중심과 홍채색을 정리하고 왼쪽 뺨의 엇갈린 흉터와 입술색을 복원했다. 사선 재검수에서 코가 길어 보여 앞선 시안에서 코끝 변위 계수를 5.0에서 2.8 mm로 낮췄다.
2. 두피. 머리카락 색을 제거해도 이마 위 돌기와 후두부 굴곡이 남았다. 두피에 한해 타원체와 방사형 표면으로 다시 맞췄다. 귀와 안와는 보호했다. 정수리 양측의 각, 귀 가장자리, 묶음과 목덜미 사이의 실루엣을 갓과 헤어를 각각 숨겨 재검토했다.
3. 목. 잘린 단면의 둘레를 따라 목과 승모근 쪽을 새로 연결했다. 중심 높이 1,556 / 1,524 / 1,490 / 1,465 mm에서 좌우 반폭을 53 / 60 / 79 / 87 mm로 두고 접합부를 이완했다. UV 경계의 동일 좌표를 묶어 법선을 계산했다. 앞턱의 머리 가중치는 목 뒤보다 일찍 올라가며 아래로 내려가면 목과 가슴이 변형을 이어받는다. 솟아 있던 기존 앞섶과 겉깃 모서리만 낮추고 속깃 두 겹을 추가했다.
4. 머리카락과 수염. 두상 곡률에 맞춘 망건, 뒤로 넘긴 머리, 비대칭 앞머리와 가는 구레나룻, 낮은 매듭을 분리했다. 갓은 원래 형상을 좁히고 챙을 약 22 mm 낮춰 망건과 맞췄다. 갓끈은 옷깃까지 이어진다. 수염은 얼굴의 실제 삼각형을 따라가는 별도 투명 표면이다. 수염을 숨겨 입과 턱 자체를 먼저 확인한다.
5. 남은 차이. 원화보다 눈썹과 코끝이 강하고 윤곽의 붓질과 잔머리는 단순하다. 눈과 입은 피부 표면과 UV를 함께 변형한다. 독립 안구나 표정 리그는 없다. 검기 자세의 일부 각도에서 기존 소매 접힘이 각지게 보인다. 전신 리깅과 복식의 나머지 부분은 유지했다.

## 게임과 에디터

정식 GLB는 3,774,720바이트, 42,999삼각형이다. 이전 1,111,612바이트, 14,336삼각형에서 증가했다. Meshopt를 풀어 기존 양자화 좌표계를 유지하고 편집 부위를 직접 접근 가능한 스트림으로 기록했다. 파일 크기 증가는 비용이며 저사양 기기의 프레임 시간은 재측정하지 않았다.

- HCE와 게임이 `topview/assets/characters3d/hwigyeom.glb`를 같은 버전 인자로 읽는다. 기본값과 초기화 내보내기는 원본 바이트를 그대로 반환한다. 승인 초상 WebP는 기존 `shared/assets/portraits/approved-v1/hwigyeom.webp`와 같은 Git 객체다. Pages의 shared 제외 설정 때문에 편집기에서도 참조할 수 있게 했다.
- [평가기](../../../topview/face-editor/hwigyeom-runtime.mjs)의 41개 제어가 실제 정점과 수염 UV, 투명도를 바꾼다. 앞머리 끝 ±17 mm, 구레나룻 ±12 mm, 뒷머리는 곡면상의 양 끝 표본으로 ±10 mm다. 턱수염 길이는 표면과 UV를 같이 바꾼다. 수염 폭과 콧수염 두께는 UV, 수염 농도는 불투명도를 바꾼다. 머리카락과 갓, 수염은 각각 숨길 수 있다.
- 후보 ID, GLB 해시, 편집 기저가 다른 JSON은 새 얼굴로 읽지 않는다. 이전 R3는 전용 주소와 원래 저장 공간에 남아 있다. 다른 인물의 호환 가능한 자동 저장값은 이전 기저에서 전체 묶음을 검증한 뒤 가져온다. 이전 휘겸 계수는 복사하지 않는다.
- [브라우저 검사](../../../topview/tests/hce-hwigyeom-browser.py)에서 눈 높이 +0.55, 눈썹 각도 −0.48, 수염 농도 −0.72, 수염 폭 +0.56, 구레나룻 길이 −0.52, 목덜미 +0.62, 턱 폭 +0.60을 조작했다. JSON 재입력, 새로고침, 초기화, 이전 R3 거부, 브라우저와 CLI의 편집본 일치를 확인했다. 편집 예시의 SHA-256은 `cae96ca09d92c2946fc7c53cc1e24f33e099c114cd8963c87e057d40931ddeec`다. 출고 기본값은 전부 0이다.

## 기술 확인 범위

- 바인드, 노드, 스킨, 64개 관절, 기존 52개 클립과 2,878개 채널의 구조를 대조했다. 역바인드와 애니메이션 접근자 2,706개의 디코딩한 바이트가 동일했다. 발도와 회수 중간 단계, 돌진과 착지, 검기, 가드, 사망 표본을 다시 계산했다. 소켓과 쓰러짐 수치에는 변화가 없었다. 도약 착지, HPX 타격 시점, 검기 예측과 실제 발사점, 걷기 연속성 검사를 통과했다.
- 브라우저와 CLI, 각 제어의 양 끝 82개, 원본 기본값, 세션 격리, 미리보기와 출력의 정점·법선·수염 UV 및 알파 일치를 검사했다. 모든 극단 조합을 미술 검수한 것은 아니다. glTF Validator는 출고본과 편집본 모두 오류 0건이며 기존과 같은 `NODE_SKINNED_MESH_NON_ROOT` 경고 1건이 있다.
- 타입 검사, 공식 빌드, HCE 동기화, actor geometry 검사 통과. 관련 Node 97개 중 95개 통과. `hpx-m.test.mjs`의 O04 피해·충격량 89.70 대 97.08, 담허 발사 소켓 0.145877 대 0.456688 두 실패는 수정 전 `70be51a` 별도 작업 트리에서 같은 값으로 재현했다. 전투 수식과 기대값은 변경하지 않았다. 전 스테이지 반복 플레이와 모든 프레임의 의상 충돌 검사는 수행하지 않았다.

## 재현

저장소 루트에서 Node 24, Python 3.12, NumPy 2.3.5, SciPy 1.17.0, Pillow 13.0.0, opencv-python-headless 5.1.0.95, Playwright 1.62.0과 Chromium을 사용했다. `CHROME_BIN`에 로컬 Chromium 경로를 지정한다. 기준 커밋의 GLB를 쓸 수 있는 체크아웃이 필요하다.

```bash
mkdir -p _local/hwigyeom
D=_local/hwigyeom
T=tools/character-pipeline
git show 70be51adcbbaaf4a534df9d0137a2f3842e88ff2:topview/assets/characters3d/hwigyeom.glb > "$D/before.glb"
node "$T/decode-hwigyeom.mjs" "$D/before.glb" "$D/body.glb"
python "$T/hwigyeom_head.py" "$D/body.glb" art/characters3d/hwigyeom/southeast-asian-man-head.glb "$D/rebuilt.glb"
cmp "$D/rebuilt.glb" topview/assets/characters3d/hwigyeom.glb
node "$T/sample_hwigyeom.mjs"
node topview/tools/sample-actor-geometry.mjs --model hwigyeom
node "$T/register-hwigyeom.mjs" "$D/body.glb"
node topview/tools/build-actor-geometry.mjs --check
node topview/tools/check-hce-game-defaults.mjs
node --test topview/tests/{hce*,hpx-m,equipment-motion,motion-continuity,actor-identity}.test.mjs
npm run typecheck
npm run build
python -m http.server 8123 --bind 127.0.0.1 &
SERVER=$!
python topview/tests/hce-hwigyeom-browser.py http://127.0.0.1:8123
kill "$SERVER"
python "$T/render_hwigyeom.py" "$D/before.glb" --edited "$D/edited.glb"
```

렌더러는 프로젝트의 Three.js와 GLTFLoader로 게임 GLB를 읽는다. 비교 이미지의 첫 칸만 원화로 채웠다. 두상, 연결부, 전신 자세, HCE 편집 전후의 원본 렌더는 `_local/hwigyeom`에 생성되며 Git에는 재현 코드와 결과 요약을 보관한다.

## 타이틀 진입 및 이전 저장 이력 재검수

[모델 반영 커밋](https://github.com/sys8994/honro/commit/c3ebb6a97a7226729f2178785a3f7e259c9682c2) 후 [소단 호환성 검사](https://github.com/sys8994/honro/actions/runs/48927374634)에서 새 휘겸 저장 영역에 있는 이전 소단 R6 묶음의 설오 편집값을 복원하지 못했다. 새 영역에서 소단의 이전 모드를 먼저 탐색하고, 해당 저장이 없을 때만 이전 휘겸 영역을 검증하도록 순서를 고쳤다. R6 묶음의 설오 턱 폭 0.25 이관, 기존 소단 0.6 편집값 보존, 소단 승인 프리셋 복원, 휘겸 R3 분리와 현행 JSON 재입력의 실제 Chromium 회귀를 통과했다. HCE Node 검사 46개도 통과했다.

타이틀 경유 검사는 옛 소단 계수와 상대경로 문자열에 의존하고 있었다. 12월 12일 사용자 원본의 얼굴 폭 −0.0895와 이마 −0.1377, 실제 마감 모델 경로를 대조하고, 설오·휘겸은 기본 내보내기 파일의 해시까지 게임 manifest와 대조한다. 로컬 일반 타이틀 → 설정 → 디버그 → 캐릭터 에디터에서 네 주인공 전환까지 오류 없이 통과했다. 검증 명령은 다음과 같다.

```bash
CHROMIUM="$CHROME_BIN" python topview/tests/map_rest_01.py http://127.0.0.1:8123/ _local/hwigyeom/boot --boot-only --face-editor
python topview/tests/hce-sodan-f03-browser.py http://127.0.0.1:8123
```
