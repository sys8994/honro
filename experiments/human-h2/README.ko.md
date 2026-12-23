# HUMAN H2: 설오 게임 통합

H1의 H04 두상을 게임용으로 다시 만든 자산과 그 제작 경로다. H04 원천과 사용자 편집본(H01U)은 바꾸지 않았다. 결과와 비교는 `game/docs/topview/WORLD_3D_HUMAN_H2_REPORT.ko.md`에 있다.

| 위치 | 내용 |
|---|---|
| `rebuild.sh` | 보존 원천에서 게임 GLB까지 빈 폴더에서 다시 만든다 |
| `build/face.py` | H04 얼굴에 눈매·미간·눈물언덕·속눈썹을 고친 새 판을 만든다. H04 파일은 읽기만 한다 |
| `build/express.py`, `head.py` | 표정과 말하기 형태, 게임용 두상과 눈·이·속눈썹 |
| `build/skin.py`, `bake.py`, `iris.py` | 피부색·거칠기·모공·흉터, 원본 표면 법선, 홍채 |
| `build/hair.py` | 가닥 15만 3천 개를 머리카락 띠로 옮긴다 |
| `build/assemble.py` | R2 몸·옷·손·활 장비와 뼈대에 새 머리를 붙이고 가려진 정도를 굽는다 |
| `build/render.py` | 같은 원천의 오프라인 렌더 |
| `source/strands.npz` | H04 머리카락 원천. H1에는 빠져 있었다. 위치 오차 0.004 mm 이하 |
| `view/` | 관찰 화면. 게임의 모델·재질·조명표·동작 코드를 그대로 읽는다 |

## 다시 만들기

```sh
python3.13 -m venv v && v/bin/pip install -r requirements.txt
mkdir t && cp package.json t/ && npm install --prefix t
PY=v/bin/python HONRO_GLTF_TOOLS=$PWD/t ./rebuild.sh /빈/폴더
```

네트워크에서 받는 것은 GNM Head v4 가중치 하나(54 MB, 가입 없음, SHA-256 고정)다. 이미 있으면 `HONRO_GNM`으로 폴더를 준다. H04 원천은 커밋 `a1373a82`, R2 모델은 `c00a7f36`에서 git으로 꺼낸다. 4코어에서 약 3분 걸린다.

재현되는 범위는 **H04 두상·피부 그림·가닥 → 게임 GLB**다. 승인 원화 → 참고 사진 → H04 두상 구간은 재현되지 않는다. H1의 참고 사진과 학습 모델 가중치가 보존되지 않았기 때문이다. H1 README의 `work/A1.json`은 `pipeline/config/A1.json`이며, H1 스크립트의 절대 경로는 H2에서 쓰지 않는다.

## 다른 인물에 쓸 때

`face.py`와 `head.py`는 GNM Head v4의 정점 순서만 전제한다. 같은 순서의 두상과 눈썹·속눈썹 가닥, UV 피부색, 가닥 묶음(`hair.py`의 키 이름)을 주면 표정 11개와 눈 뼈, 단계별 머리카락이 나온다. 머리를 몸에 놓는 자리는 `head.py`, `hair.py`, `bake.py`의 `AT` 한 값이고, 옷깃 아래 가림과 뼈 가중치는 `assemble.py`에 있다. 실행 쪽은 `topview/src/human-face.mjs`(표정·시선·말하기)와 `topview/src/rebirth/human.mjs`(피부·눈·머리카락 재질)이며 인물 이름에 묶이지 않는다.

## 출처

| 원천 | 쓴 곳 | 조건 |
|---|---|---|
| GNM Head v4 (Google), 가중치 `8d61589a` | 두상 위상과 형상, 표정 근거 | Apache-2.0. 정점을 수정했다. `licenses/` |
| Infinite, 3D Head Scan by Lee Perry-Smith (www.triplegangers.com 작업 기반) | 모공과 피부 잔무늬 | CC BY 3.0. 표기 의무, 타일로 재합성 |
| Reom, ComplexAce·Hope (CharMorph-db `a8512ac2`) | 홍채 그림 | CC BY. 표기 의무, 갈색으로 보정 |
| R2 `seolo-rebirth.glb` | 몸, 옷, 손, 화살통, 뼈대 | `topview/assets/rebirth/SOURCES.md` |

머리카락 띠, 눈썹, 속눈썹, 이, 표정 형태는 이 폴더의 스크립트로 만들었다.
