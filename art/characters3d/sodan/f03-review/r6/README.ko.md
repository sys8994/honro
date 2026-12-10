# 혼로 소단 · F03 R6 표정과 방울 시전

2026년 12월 10일 · [R5](../r5/README.ko.md)에서 이어진 3D 검토 후보

## 원화에서 읽은 표정

[승인 초상화](../../../../portraits/approved-v1/sodan.png)에서는 눈썹 앞머리가 미간 쪽으로 모여 있고, 윗눈꺼풀이 홍채 위를 가볍게 덮는다. 눈 밑은 얇은 그늘이 받쳐 준다. 고개를 기울이고 곁눈질하는 구도까지 겹쳐 감정을 누른 듯 보인다. R5는 눈썹 안쪽이 수평에 가깝고 흰자가 상대적으로 밝아 시선이 무심해 보였다. 원화의 기울기는 얼굴에 그대로 새기지 않았다.

- 초기 시안은 눈꺼풀을 내린 만큼 졸려 보였다. 눈 중심을 다시 조금 열고 바깥쪽에 무게를 남겼다. 눈썹 안쪽을 모으고 낮췄다. 아래 눈꺼풀을 받치고 눈가에 따뜻한 그림자와 작은 반사광을 넣었다.
- 입술만 납작해 보이지 않도록 인중에서 아랫입술 아래까지 함께 뒤로 옮겼다. 머리 이동분을 제외한 입술 중앙 정점 37개의 후퇴량 중앙값은 약 5.3 mm다. 기존 얼굴 폭, 광대와 턱, 코와 입 너비는 보존했다.

## 목과 방울 동작

1. 대기 자세에서도 머리가 앞쪽에 있었다. 머리와 머리카락을 함께 13 mm 뒤로 옮겼다. 첫 통합 시 뒷깃이 목에 묻혔다. 목덜미는 뒷깃 위부터, 목 앞은 쇄골부터 변위가 점차 커지도록 조정했다. 속깃과 어깨의 원래 모양과 목 길이를 유지했다.
2. R5 시전 중 양팔이 동시에 멀리 벌어졌다. 빈손 쪽 팔꿈치를 옆구리에 가까이 붙이고 손은 허리 앞으로 보냈다. 방울은 머리 옆까지 들어 올리던 동작에서 가슴 앞쪽으로 내미는 동작으로 바꿨다. 시전할 때 턱도 살짝 당긴다.
3. 팔꿈치를 깊게 접은 시안은 속소매가 겉감 위로 튀어나왔다. 이후 시안은 손목 굴곡이 과했다. 최종안은 팔뚝을 조금 더 앞으로 내고 손목을 폈다. 시전 44%에서 팔꿈치→손목과 손목→중지 뿌리 두 선분이 진행 방향을 바꾸는 각도는 약 94°에서 56°로 줄었다. 이는 모델상의 측정값이다.
4. 방울은 손과 계층이 분리되어 있다. 기존 손을 기준으로 방울의 위치와 회전을 매 프레임 옮겼다. 시전 길이와 양 끝 자세를 보존했다.

## 검토 범위와 결과

- 최종 GLB를 Blender 4.3.2에서 불러와 얼굴 4컷, 전신 3컷, 자세 4컷과 시전 26프레임을 직접 검토했다. 얼굴 확대 카메라는 머리 이동을 따라갔다. 목과 팔 자세 비교 카메라는 고정했다. 동영상은 두 모델을 같은 각도로 나란히 촬영해 원속도 두 번과 ⅓속도 한 번을 담았다.
- 메시 30개, 삼각형 66,652개, 재질 9개, 본 67개, 소켓 10개, 동작 52개를 유지했다. R5와 대조해 면 연결, UV, 본 가중치와 본의 기본 자세가 일치하고 BellRite 이외의 51개 동작 키가 동일함을 확인했다.
- 대기와 걷기 표본, 시전 시작과 끝을 원본과 대조했다. 시전 26프레임에서 Blender와 GLB 본 변환이 허용 오차 안에서 일치했다. 왼손 기준 방울 손잡이 위치의 최대 오차는 0.001 mm 미만이다. 목 접합부 변 2,787개에서 열린 변과 비다양체 변은 검출되지 않았다.
- 측면에서 방울을 쥔 손목에 굴곡이 남는다. 독립 시선, 눈 깜박임, 표정 리그는 없다. 전체 동작의 의상 충돌 및 HPX 게임 내 효과 위치와 타이밍은 미검증이다. 게임 정본과 master, Pages는 변경하지 않았다.

## 재현

[수정 패치](sodan-f03-r5-to-r6.patch)를 새로 푼 R5 패키지 루트에 두고 실행한다. 패치 적용 후 대상 파일 15개가 제작본과 일치함을 확인했다. R6 패키지에는 변경 사항이 적용되어 있다.

```sh
git apply --check sodan-f03-r5-to-r6.patch
git apply sodan-f03-r5-to-r6.patch
blender -b --disable-autoexec --python-exit-code 1 -P head/tint.py
blender -b --disable-autoexec --python-exit-code 1 -P integration/build_candidate.py
blender -b --disable-autoexec --python-exit-code 1 -P integration/validate_candidate.py
blender -b --disable-autoexec --python-exit-code 1 -P check/compare.py -- "$PWD/HONRO_Sodan_F03_R5.blend" "$PWD/integration/HONRO_Sodan_F03_R6.blend"
mkdir -p references/r5
cp HONRO_Sodan_F03_R5.glb references/r5/
for view in m5 m6; do
  blender -b --disable-autoexec --python-exit-code 1 -P integration/render_candidate.py -- integration/render_$view.json
done
python integration/motion_board.py
```

동영상 생성은 Pillow, Noto Sans CJK 및 FFmpeg를 사용한다. 최초 원천은 V7 몸체와 [Mint Young Woman Head](https://mint.gg/free-3d-models/young-woman-head)다. 아래 해시는 검토한 원본 파일의 값이다. 다시 저장하거나 내보내면 달라질 수 있다.

| 파일 | SHA-256 |
| --- | --- |
| R5 패키지 | `4061a386131c40f4ad06f0fa66bdfce11c149fe1d4cbdf904dd4e707973022ad` |
| R5 GLB | `40fb020abc9eae7e2d0e8c89c731414d31fc01132d49501ec798c11f5cf918cf` |
| R6 GLB | `cbf6acd950f8039521a5efd8477138230f50e1f866af82c2b7207c0008af0180` |
| R6 Blender | `0522a095ea091154acc890b44af8b8c97b64fe982db975e597aa78233d7e4564` |
