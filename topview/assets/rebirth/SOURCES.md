# REBIRTH R1 자산 출처

이 폴더의 파일은 모두 `tools/rebirth/`의 스크립트로 만들었다. `characters/seolo-human.glb`를 뺀 외부 원본은 CC0 1.0(수정·재배포·상업 이용 허용, 표시 의무 없음)만 썼다. 세트별 상세 목록은 각 `tools/rebirth/<세트>/SOURCES.md`에 있다.

| 폴더 | 만든 방법 | 외부 원본 |
|---|---|---|
| `terrain/` | `ground-textures.cjs`가 색·법선·거칠기·높이를 층별로 합침 | Poly Haven CC0: forest_leaves_03, leafy_grass, rocky_trail, dirt_floor, rock_face_03, aerial_rocks_02, river_small_rocks, sparse_grass (`https://polyhaven.com/a/<이름>`) |
| `sky/` | `panorama.cjs`, `clouds.cjs`의 절차 생성 | 없음 |
| `tavern/`, `flora/`, `ground/`, `props/`, `characters/` | Blender(bpy) 스크립트로 모델링·굽기 | 세트별 SOURCES.md 참고 |

기존 승인 그림, 원본 GLB, 얼굴 편집 자료는 바꾸지 않았다.

## characters/seolo-human.glb

HUMAN H2에서 만든 설오다. 제작 스크립트와 라이선스 전문은 [experiments/human-h2](https://github.com/sys8994/honro/tree/experiment/human-h2-20261223/experiments/human-h2)에 있다. 몸, 옷, 손, 장비는 R1·R2의 것이다. 겉옷 소매 끝의 무게는 출고 GLB에서 아래팔 쪽으로 옮겼다(`tools/rebirth/seolo/weights.py`의 `w_robe`와 같은 식). 팔을 들어 굽히면 소매 끝이 팔꿈치 밖으로 뻗지 않고 접힌다.

- 두상: GNM Head v4, Google, Apache License 2.0. 정점을 고쳐 다른 얼굴로 만들었다.
- 피부 모공과 잔무늬: Infinite, 3D Head Scan by Lee Perry-Smith (www.triplegangers.com 작업 기반), CC BY 3.0. 타일로 재합성했다.
- 홍채: Reom, ComplexAce·Hope (CharMorph-db), CC BY. 색을 갈색으로 고쳤다.
