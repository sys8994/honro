# REBIRTH R1 자산 출처

이 폴더의 파일은 모두 `tools/rebirth/`의 스크립트로 만들었다. 외부 원본은 CC0 1.0(수정·재배포·상업 이용 허용, 표시 의무 없음)만 썼다. 세트별 상세 목록은 각 `tools/rebirth/<세트>/SOURCES.md`에 있다.

| 폴더 | 만든 방법 | 외부 원본 |
|---|---|---|
| `terrain/` | `ground-textures.cjs`가 색·법선·거칠기·높이를 층별로 합침 | Poly Haven CC0: forest_leaves_03, leafy_grass, rocky_trail, dirt_floor, rock_face_03, aerial_rocks_02, river_small_rocks, sparse_grass (`https://polyhaven.com/a/<이름>`) |
| `sky/` | `panorama.cjs`, `clouds.cjs`의 절차 생성 | 없음 |
| `tavern/`, `flora/`, `ground/`, `props/`, `characters/` | Blender(bpy) 스크립트로 모델링·굽기 | 세트별 SOURCES.md 참고 |

기존 승인 그림, 원본 GLB, 얼굴 편집 자료는 바꾸지 않았다.
