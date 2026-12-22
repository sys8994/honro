# HUMAN H1 — 설오 얼굴·두상 실험

기획서 `game/docs/topview/WORLD_3D_HUMAN_H1_PLAN.ko.md`의 결과물이다. 기존 게임, 얼굴 편집기, 승인 원본, R1, R2는 건드리지 않았다. 사진과 영상은 모두 Cycles 오프라인 렌더이고 게임 캡처가 아니다. 남은 결함은 `index.html`에 적었다.

## 볼 것

| 파일 | 내용 |
|---|---|
| `index.html` | 비교판, 회전 뷰어, 회전 영상, 세부 사진, 남은 결함 |
| `board.jpg` | 비교판 한 장 |
| `viewer/index.html` | 브라우저에서 도는 실시간 3D |
| `turntable.mp4` | 360도 회전 영상 72장. 카메라와 조명을 고정하고 두상만 돌렸다 |
| `source/seolo-h1.blend` | 편집용 원천 (Blender 5.x). 피부·눈·눈썹·머리카락·옷이 분리되어 있고 머리카락은 실제 커브다. 용량 때문에 머리카락은 30 %(약 4만 6천 가닥)만 담았고, 사진에 쓴 15만 3천 가닥은 `groom.py`가 다시 만든다. 피부·눈 그림은 `source/tex`를 읽는다 |
| `source/head_fin.npz`, `face_fin.npz` | GNM 정점 순서를 지킨 최종 두상과 2단계 세분 피부, UV. 눈썹·속눈썹·수염 가닥 |
| `source/controls/` | H01N 두상과 거리표, H02 정점, H00·H01 계보 |
| `pipeline/` | 만든 스크립트 전부 |

## 후보

| 후보 | 원천 | 판단 |
|---|---|---|
| H00 | R1 `seolo-rebirth.glb` | 대조군. 눈이 감긴 듯 가늘고 볼과 턱이 각진 면으로 끊긴다 |
| H01 | 현재 게임 `seolo.glb` | 대조군. 눈·눈썹이 그림이라 조명을 받지 못한다 |
| H01U | 커밋 `0e284472`의 사용자 편집본 | 앞얼굴이 사용자 편집값과 정점 단위로 같은 마지막 판. 현재 게임판은 그 뒤 AI 작업 두 번으로 눈·눈썹·입꼬리가 달라졌다 (평균 0.34 mm, 최대 2.69 mm) |
| H01N | H01U 얼굴형 + 새 피부·눈·눈썹·머리·옷 | 대조군. 얼굴 면의 94 %가 H01U와 0.5 mm 안에서 같다(눈꺼풀·콧구멍은 일부러 다름, `source/controls/h01n_distance.json`). 재질만으로 인형 같은 느낌은 거의 사라지지만 좁은 턱(79 mm, H04는 100 mm)과 들어간 턱끝·입술 때문에 원화와는 멀다. 머리는 H04보다 이전 판 |
| H02 | ICT FaceKit Light | 통계 모델만으로는 서구형의 다른 사람이 된다. 자유 변형(평균 1.7 mm)을 더해야 원화에 가까워지고, 그래도 눈꺼풀·입술·코의 면이 H04보다 무르다 |
| H03 | TripoSG 이미지→3D | 머리와 상투 덩어리는 쓸 만하지만 눈이 생기지 않고 입이 뭉개진다. 얼굴 원천으로 쓸 수 없다 |
| **H04** | GNM Head v4 + 자체 조형·재질·헤어·의상 | 최종 후보 |
| FLAME 2023 Open | 막힘 | 라이선스는 CC BY지만 공식 내려받기가 로그인·가입을 요구한다. 가입과 비공식 사본은 쓰지 않았다 |

## H04를 만든 순서

1. **참고 사진.** 승인 원화를 로컬 이미지 편집 모델(FLUX.2 klein)로 실사풍 정면·45도·옆 사진으로 옮겼다. 머리를 뒤로 넘기고 평평한 조명을 준 사진이 형상과 피부색의 근거다. **원화에 없는 각도는 모두 추정이다.** 원화는 외부로 보내지 않았다.
2. **두상.** 네 장에 한 사람의 GNM 신원 계수를 함께 맞췄다(`work/fit/multi3.py`). 랜드마크 오차는 얼굴 높이의 0.24~0.31 %다.
3. **표면.** DAViD 법선으로 사진의 굴곡을 옮겼다(`work/fit/refine.py`). 눈꺼풀·입술·귀는 따로 보호했다.
4. **조형.** 원화 쪽으로 볼과 턱 모서리를 좁히고(`src/pack.py`), 찡그림 대신 차분한 표정을 골랐다(`src/expr.py`). 목에는 흉쇄유돌근·울대·쇄골 사이 오목을 넣었다(`src/neck.py`).
5. **피부.** 사진 세 장의 색을 UV로 옮기고 명암을 걷어낸 뒤, 볼·코·귀의 붉은 기, 수염 자리, 흉터, 점, 실측 스캔에서 만든 모공을 더했다(`src/skintex.py`, `src/skinfin.py`). 4096².
6. **눈.** 홍채 그림 위에 굴절하는 각막을 따로 두었다. 속눈썹·눈썹·수염·솜털은 모두 커브다(`src/facehair.py`).
7. **머리카락.** 참고 사진에서 딴 약 30개 다발과 바탕 머리, 모두 약 15만 3천 가닥(`work/hairB/groom.py`).
8. **옷.** 저고리 깃과 겉옷을 재단해 두상 위에 떨어뜨린 천 시뮬레이션(`work/clothA/cloth.py`).

## 재현

스크립트는 작업 폴더 `/home/user/human`을 기준으로 쓰였다. `pipeline/`을 그 자리에 놓고 아래 원천을 받으면 된다. 형상부터 다시 만들지 않고 고치기만 할 때는 `seolo-h1.blend`를 바로 열면 된다.

```sh
LID=1.35 BROW=.8 NECK=1.15 src/face.sh work/fit/m_G.npz work/fit/rf4.npz fin 4096 clean_34:1.1 clean_f:.8 clean_s:1
python src/eyetex.py work/tex/eye3.png
cd work/hairB && python groom.py ../final/head_fin.npz hair.npz 1
cd ../clothA && python cloth.py ../final/head_fin.npz cloth.blend
cd ../.. && python src/seolo.py work/A1.json      # bpy 5.x, 렌더
```

랜드마크 좌표와 맞춘 계수(`work/fit/m_G.npz`, `rf4.npz`)는 함께 넣었다. 참고 사진과 학습 모델 가중치는 넣지 않았다.

## 외부 원천과 이용 조건

| 원천 | 쓴 곳 | 조건 |
|---|---|---|
| [GNM Head v4](https://github.com/google/GNM) `69a73d4e`, [가중치](https://huggingface.co/google/gnm-v4) `8d61589a` | H04 두상 위상과 형상 | Apache-2.0. 고지 유지, 수정 사실 표시. 정점은 수정했다 |
| GLR·GMR v4 (Google) | 랜드마크, 초기 형상 | Apache-2.0 |
| [DAViD](https://github.com/microsoft/DAViD) `20a3eb66` | 표면 법선 | MIT (모델 포함) |
| [FLUX.2 klein 4B](https://huggingface.co/black-forest-labs/FLUX.2-klein-4B) | 실사 참고 사진, 피부색의 근거 | Apache-2.0 |
| Infinite, 3D Head Scan by [Lee Perry-Smith](https://casual-effects.com/data/) (www.triplegangers.com 작업 기반) | 모공 높이와 피부 잔무늬 타일 | CC BY 3.0. **표기 의무.** 타일로 재합성했다 |
| Reom, ComplexAce·Hope ([CharMorph-db](https://github.com/Upliner/CharMorph-db) `a8512ac2`) | 홍채 그림 | CC BY (판 번호 표기 없음). **표기 의무.** 갈색으로 보정했다 |
| [ICT FaceKit](https://github.com/USC-ICT/ICT-FaceKit) `da5f95a6` | H02 비교 형상 | MIT |
| [TripoSG](https://github.com/VAST-AI-Research/TripoSG) `fc5c4099` | H03 비교 형상 | 가중치 MIT. 공식 코드 일부가 한국 제외 조항이 있는 코드에서 왔으므로 자체 실행기를 썼고, 메시는 저장소에 넣지 않았다 |
| [Blender Studio Human Base Meshes](https://www.blender.org/download/demo-files/) | H00의 바탕 (R1) | CC0 |
| [Mint East Asian Man Head](https://mint.gg/free-3d-models/east-asian-man-head) | H01 계열의 바탕 (기존) | CC0 |
| three.js | 실시간 뷰어 | MIT |

머리카락, 옷, 가죽끈, 직물 무늬는 외부 자산 없이 스크립트로 만들었다. 라이선스 전문은 `licenses/`에 있다.
