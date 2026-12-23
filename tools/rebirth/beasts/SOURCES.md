# 고개의 짐승 — 자산 출처

산개·사슴·멧돼지·까마귀와 산군 사슴은 전부 이 폴더의 파이썬 스크립트가 처음부터 만든다. 외부 모델, 사진, 생성형 그림은 쓰지 않았다.

| 파일 | 만드는 방법 |
|---|---|
| `characters/beasts/{hound,stag,boar,crow,stag-lord}.glb` | 해부 구조를 거리장으로 조각하고(`hound.py` 등), 면을 줄인 뒤 털 다발·흉터·젖은 코·뿔을 1024 색/법선, 512 AO/거칠기로 굽고, 잘린 털 카드와 깃털을 더한다(`build.py`) |
| 뼈대, 스킨 행렬, 클립 7개 | 기존 `assets/characters3d/{hound,stag,boar,crow}.glb`에서 숫자 그대로 복사한다. 새 동작이나 새 뼈는 없다 |
| 산군 사슴의 천과 이끼 | `lord.py`의 `hang`, `hang_sheet`. 매듭 위치와 늘어진 길이만 저장하고 흔들림은 `topview/src/rebirth/m1/beasts.mjs`가 만든다 |

다시 만들기(numpy, scipy, scikit-image, pillow, numba, bpy, xatlas):

```
python tools/rebirth/beasts/build.py stag        # hound, boar, crow, lord
node tools/rebirth/pack-glb.mjs <gltf-transform 폴더> stag.glb topview/assets/rebirth/characters/beasts/stag.glb
```
