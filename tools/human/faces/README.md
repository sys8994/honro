# 얼굴 그리기

승인된 초상을 얼굴 지점(눈꺼풀, 콧방울, 입술 등)으로 3D 두상에 맞춰 옮긴다. 채택 기준은 [인물 SOP](../../../game/docs/topview/WORLD_3D_CHARACTER_SOP.ko.md)에 있다. 저장소 루트에서 실행한다.

- `HONRO_FACE_WORK`: 작업 폴더. 두상을 푼 JSON, 얼굴 지점(`lm_*.npy`), 3D 지점(`d3_*.npy`), 중간 결과가 놓인다. 저장소에는 넣지 않는다.
- `HONRO_GLTF_TOOLS`: `@gltf-transform/*`와 `meshoptimizer`를 설치한 폴더.
- 얼굴 지점 추출에는 MediaPipe의 공개 TFLite 모델과 `ai_edge_litert`가 필요하다(`lm.py`).

| 단계 | 파일 |
|---|---|
| 초상과 두상의 지점 찾기 | `lm.py`, `donor.py`, `fit.py`, `comps.py`, `lib.py` |
| 주인공 얼굴 | `paint.py`, `beard.py`, `clean_sodan.py`, `marks.py` → `../release-faces.mjs`, `../release-seolo-face.mjs` |
| 좌우 비대칭 | `lopsided.py` |
| 조연 두상 줄이기 | `heads.py`, `half.py`, `heads2.py`, `simplify.mjs` |
| 조연 얼굴 | `folk.py <id>` |
| 출고 | `export_heads.py` → `heads_glb.mjs <heads.json> topview/assets/characters3d/heads/heads.glb` |

`openings.json`은 두상마다 눈이 열린 자리다. 초상의 눈을 여기에 맞춰야 초점이 흐려지지 않는다.
