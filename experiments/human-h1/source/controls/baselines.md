# H00·H01 대조군의 계보 (2026-12-22 확인)

해시와 정점 비교는 저장소 이력(`sys8994/honro` master, 별도 bare 복제 `src/hist/h.git`)에서 꺼낸 실제 GLB로 직접 확인했다. 얼굴 메시는 R6부터 현행까지 같은 10,518정점이라 정점끼리 비교할 수 있다. "앞얼굴"은 y 1.50~1.70 m, z > 20 mm 영역이다.

## 결론

- **현행 게임의 얼굴은 사용자가 마지막으로 편집한 얼굴 그대로가 아니다.** 사용자 편집(12-12) 뒤 AI 작업이 두 번 얼굴을 바꿨다. 12-13에 눈·눈썹·미간·흉터를 만화풍 선으로 다시 그렸고(알베도 약 75만 픽셀), 12-22에 눈썹 각도·입꼬리 등 8개 값을 다시 움직였다. 저장소에서 두 변경에 대한 사용자 승인 기록은 찾지 못했다(12-13 문서는 "사용자 미술 수락은 별도"라고 적는다).
- 그래서 대조군을 둘로 나눴다. **H01** = 현행 게임 출고본, **H01U** = 앞얼굴 형상이 사용자 편집값과 정점 단위로 같은 마지막 판본. 사용자의 얼굴 취향을 볼 때는 H01U를 기준으로 한다.
- **H00(R1)은 이 계보와 무관한 별도 두상이다.** Blender Studio Human Base Meshes의 남성 조각을 변형했고 Mint donor의 형상·텍스처를 쓰지 않았다. 원화와 기존 머리는 참고만 했다.

## 단계

| 날짜 | 판본 (커밋) | SHA-256 앞자리 | 앞얼굴 형상 변화 | 비고 |
|---|---|---|---|---|
| 12-05 | Mint East Asian Man Head 원본 | `deb11733` | 기준 | 19,348삼각형. 머리카락·눈·셔츠 깃이 한 덩어리인 폐곡면. 제공자 설명상 Mint Modeler가 생성한 모델 |
| 12-11~12 | R1→R5 후보 | R5 `fea9d272` | 폭 .152·높이 .151·깊이 .145 배율로 이식, 얼굴·목·눈 보정 | 깃과 아래 목 제거(16,421삼각형), 앞머리 새 다발 |
| 12-11 | **R6** (`2a960446`) | `88750075` | | HCE 편집 기저. `R6.glb` |
| 12-12 | 사용자 편집 bake | `ebbb5855` | 평균 1.80, 최대 5.33 mm | R6 + `user-face-20261212.json`(34값). 재실행해 기록된 해시와 일치 확인 |
| 12-12 | 뒷목 교정 (`2082a1d0`) | `99a563d9` | 0 | 이하 두 단계는 뒤통수·목·깃·머리 |
| 12-12 | 목 해부학 (`4baf74c1`) | `0bbc0111` | 0 | |
| 12-12 | 뒷머리 조절 (`0e284472`) | `e5446616` | 0 | **H01U** |
| 12-13 | 초상 수정 (`1eb89bfc`) | `60bbce6b` | 평균 0.16, 최대 1.79 mm | **눈·눈썹·미간·흉터를 다시 그림**, 깃과 가죽끈 재제작 |
| 12-13 | 마감 (`cf2d0391`, `93c41595`) | `db56df38`, `972db35d` | 0 | 감량, 뒤통수 |
| 12-16 | 목 뒤 이음새 (`dc65c538`) | `d56ce26e` | 0 | |
| 12-16 | 감량 (`d9c353cd`) | `97bbec5d` | 0 | 얼굴 외 삼각형 감량 |
| 12-17 | 경추 (`72b6e7ce`) | `10b4785d` | 평균 0.02, 최대 1.71 mm | 목 단면 |
| 12-22 | **현행 출고** (`9d9bd259`) | `c7eab761` | 평균 0.23, 최대 2.87 mm | **H01**. browAngle −.86, browGap +.52, browHeight +.32, glabellaTension −.85, eyeOpeningHeight −.14, mouthCorner +.82, lipFullness +.26, chinDepth −.38 |

사용자 편집 bake와 현행의 앞얼굴 형상 차이는 평균 0.34, 최대 2.69 mm다. 형상보다 다시 그린 눈과 눈썹이 인상을 더 바꿨다. honro, honro-rebirth, honro-human 세 작업본의 현행 `seolo.glb`는 같은 파일이다. `topview/face-editor/seolo-basis.*`와 `candidates/seolo.glb`(`02335972`)는 donor 이전 Studio Head 시절의 편집 기저이며 현재 얼굴과 관계없다. `art/characters3d/seolo/seolo.blend`도 donor 이전 원천이다.

## H00

`honro-rebirth/topview/assets/rebirth/characters/seolo-rebirth.glb` `b7978d8d` (제작 `tools/rebirth/seolo/`). Blender Studio Human Base Meshes v1.4.1의 `Body Male - Realistic`과 눈을 `face.py`의 네 단계 변형으로 조형했다. 피부·눈·머리카락 텍스처는 스크립트가 생성했다. 게임은 `people.mjs`에서 피부 번짐, 머리카락 이방성 광택, 젖은 각막을 추가하며 이 셰이더는 GLB에 들어 있지 않다.

## 라이선스

| 원천 | 조건 | 근거 |
|---|---|---|
| Mint East Asian Man Head, 텍스처 3장 포함 | CC0 1.0, 표시 의무 없음 | https://mint.gg/free-3d-models/east-asian-man-head FAQ, 2026-12-22 확인. 파일 https://mint.gg/free-3d-models/download/east-asian-man-head.glb |
| Blender Studio Human Base Meshes v1.4.1 | CC0 1.0 | https://www.blender.org/download/demo-files/ · `honro-rebirth/tools/rebirth/seolo/SOURCES.md` (이번에 배포 페이지를 다시 열지는 않음) |
| Poly Haven rough_linen (H00 옷 직조) | CC0 1.0 | 위 SOURCES.md |
| 나머지 형상·텍스처 | 혼로 저작물 | `honro-human/art/characters3d/seolo/SOURCES.md` |

## 파일과 재현

`src/seolo-rebirth.decoded.glb`는 meshopt 압축만 푼 H00이다. `H00/H01/H01U/R6`은 기본 자세(뼈대 변환을 적용한 결과가 메시 원래 좌표와 같음)에서 활·화살통·끈을 빼고 눈 아래 359 mm와 좌우 ±215 mm에서 잘랐다. 단위 m, 눈동자 중점이 원점이다. `MINT.glb`는 원본을 0.151배 균일 축소한 것이며 형상과 텍스처를 바꾸지 않았다.

**원본 그대로인 파일과 보수한 파일을 구분한다.** `H00.glb`, `H01.glb`, `H01U.glb`, `R6.glb`는 출고 형상 그대로다(자르기와 소품 제거만 함). `*_nohair.glb`와 `*.blend`에는 머리카락에 가려지는 부분의 보수가 들어 있으며, 얼굴은 손대지 않았다.

- H00 출고본에는 머리카락 밑 두피 면이 없어 정수리와 뒤통수가 뚫려 있다. R1 제작 원본 조각(`/home/user/rebirth-src/work/seolo/body.npz`)에서 해당 부분을 0.8 mm 안쪽에 채웠다(`H00_scalpfill`). 이마 위와 뒷목에 출고 메시의 가장자리 선이 가늘게 남는다. 뒤통수 면 91개의 뒤집힌 법선도 고쳤다.
- H01·H01U·R6은 이식 과정에서 두피의 UV 이음새 양쪽 정점이 서로 다르게 이동해 벌어졌다(원본 donor에서는 붙어 있음, 최대 약 3~4 mm). 두피 이음새를 붙이고 접힌 띠를 매끄럽게 했다.

```sh
cd /home/user/human/work/baseline
node scripts/decode_meshopt.mjs /home/user/honro-rebirth/topview/assets/rebirth/characters/seolo-rebirth.glb src/seolo-rebirth.decoded.glb
node scripts/bake_user.mjs        # 사용자 편집 bake 해시 확인
python3 scripts/lineage.py        # 판본 사이 정점 변화
/home/user/human/tv/bin/python scripts/h00_skull.py    # H00 두피 보수용 원본 조각
for i in H00 H01 H01U R6; do /home/user/bvenv/bin/python -I scripts/build.py $i --asis; done   # 출고 형상 *.glb
for i in H00 H01 H01U R6 MINT; do /home/user/bvenv/bin/python -I scripts/build.py $i; done     # *.blend, *_nohair.glb (MINT는 MINT.glb)
/home/user/bvenv/bin/python -I scripts/metrics.py
scripts/shots.sh                  # renders/final, 48 spp
```
