# 혼로 소단 · F03 R7 볼·하관과 목 자세

2026년 12월 10일 · [R6](../r6/README.ko.md)에서 이어진 3D 검토 후보

## 이번 수정의 판단

사용자는 R6의 변화가 작고 광대 아래가 해골처럼 파였다고 평가했다. 얼굴을 조금 만화적으로, 둥글게 다듬도록 요청했고, 작업 중에는 옆모습에서 목이 너무 뒤로 꺾인 문제도 추가로 지적했다. [승인 초상화](../../../../portraits/approved-v1/sodan.png)와 실제 렌더를 보면서 수정했다. 수치 유사도 점수를 최대화하는 방식은 사용하지 않았다.

R6는 광대 밑에서 입 옆으로 이어지는 면이 안으로 꺼져 있고, 턱으로 내려가는 경계가 길고 각져 보였다. 볼살을 깎아 얼굴을 갸름하게 만든 결과가 마른 인상을 강조했다. 이번에는 볼의 중심만 부풀리지 않고 입 옆과 아래턱까지 이어지는 넓은 곡면을 만들었다. 최종 R7은 원화보다 조금 더 둥글고 부드러운 인상이다.

## 얼굴 수정 경과

1. 첫 시안은 볼의 한 부분만 볼록해져 입 옆에 새 패임이 생겼다. 이 안은 채택하지 않았다.
2. 채우는 범위를 입 옆과 아래 볼까지 넓히고, 광대 돌출과 턱으로 이어지는 곡면을 함께 다듬었다. 실제 정점 위치를 변경했다. 눈꺼풀·콧방울·입술 경계를 고정한 국소 평활화로 볼의 작은 굴곡도 줄였다.
3. 하관을 조금 짧게 하고 턱끝 좌우를 둥글게 연결했다. 이전의 길고 뾰족한 하관보다 매끈한 큰 곡면으로 읽히도록 했다.
4. 눈을 조금 열고 눈썹 안쪽을 모으면서 높이를 조정했다. 바깥 눈썹은 낮췄다. 처음에는 안쪽 눈썹이 꺾여 과한 걱정 표정이 생겨, 최종안에서 변화 구간을 넓혀 부드럽게 연결했다.
5. 볼에 남은 기존 색조의 패인 음영을 가볍게 줄였다. 이전에 정한 따뜻한 피부색, 검은 눈동자와 눈썹, 작은 입과 후퇴한 입 주위 형태는 이어받았다. 주된 변화는 얼굴 입체 형상이다.

## 목 옆모습 수정

R6는 머리 전체를 뒤로 옮긴 양이 컸고 목덜미 쪽 이동이 높은 위치에서 시작됐다. 그 결과 옆에서 볼 때 목의 뒤쪽 곡선이 급히 꺾여 보였다.

- R5 기준의 후방 이동을 13 mm에서 5 mm로 줄였다. 따라서 R6보다 머리가 약 8 mm 앞쪽으로 돌아온다. 머리카락과 머리매듭도 같은 강체 변환으로 따라간다.
- 턱을 3° 내리고 머리를 3 mm 낮췄다. 목 아래에서 머리까지 변형이 넓게 이어지도록 했다. 목과 머리를 연결하는 메시와 본 가중치는 유지했다.
- 고정된 카메라에서 대기 자세와 방울 시전 44%를 비교했다. 목덜미의 급한 굴곡이 완화됐고, 보이는 턱·깃 사이에 새 관통이나 피부 단절은 발견하지 못했다. 턱밑에서 목 앞쪽으로 넘어가는 선에는 약간 직선적인 느낌이 남는다. 옷깃이 가리는 목 아래 전체 표면은 이 이미지로 모두 확인할 수 없다.

수치는 실제 모델 제작 설정이다. 미적 품질을 정량 판정한 점수가 아니다.

## 검수와 보존 범위

- 최종 GLB를 Blender 4.3.2에서 불러와 얼굴 4컷, 전신 3컷, 목·상체 3컷을 렌더했다. R6 자세 3컷을 같은 카메라로 촬영했다. 얼굴 비교는 같은 각도·조명·배율을 사용하고 머리 위치를 따라 프레임을 조정했다. 비교판에는 크롭, 크기 조절, 배경과 글자만 적용했다.
- 메시 30개, 삼각형 66,652개, 재질 9개, 본 67개, 소켓 10개, 동작 52개를 유지했다. R6의 모든 동작 키와 본의 기본 자세 및 가중치가 일치했고, 몸·의복 7,368개 정점은 동일한 위치를 유지했다. 머리카락과 리본 29개 메시의 강체 변환 오차는 0.001 mm 미만이었다. 이번에는 시전 팔 동작을 추가로 변경하지 않았다.
- 대기·걷기·방울 시전 표본에서 Blender와 GLB의 본 변환을 대조했다. 목 접합부의 변 2,787개에서 열린 변과 비다양체 변은 검출되지 않았다. 이는 해당 접합부의 검사 결과이며 전체 몸체가 폐곡면이라는 뜻은 아니다.
- 보존 검사에서 머리카락 아래 왼쪽 관자놀이의 분리 삼각형 한 개를 발견했다. R6의 자동 면 방향 계산이 이 면을 안쪽으로 뒤집었고 R7은 원천 머리의 바깥 방향을 유지했다. 주변 면과 변을 공유하지 않는 면은 원천 방향을 보존하도록 빌드 코드를 고쳤다. 검사는 이 한 면의 의도된 복원과 정점별 UV 대응을 별도로 기록한다.
- 독립 시선·눈 깜박임·표정 리그는 없다. 52개 동작 전체의 의상 충돌과 HPX 게임 안의 효과 위치·타이밍은 미검증이다. 현재 산출물은 검토용 후보이며 게임 정본은 변경하지 않았다.

## 검토 파일

- [HONRO_Sodan_F03_R7.glb](https://chatgpt.com/library?file_id=libfile_fde3_f-da2875fc9fb0819185cd687def8761a1_96967c77b91c81918106de623b21132d&account_id=personal)
- [HONRO_Sodan_F03_R7.blend](https://chatgpt.com/library?file_id=libfile_fde3_f-394041823c9081918523546c1cd5f836_96967c77b91c81918106de623b21132d&account_id=personal)
- [HONRO_Sodan_F03_R7_Face.png](https://chatgpt.com/library?file_id=libfile_fde3_f-3d0df5b06ef8819197b3ffefb40143aa_96967c77b91c81918106de623b21132d&account_id=personal)
- [HONRO_Sodan_F03_R7_Neck.png](https://chatgpt.com/library?file_id=libfile_fde3_f-6a915652c5bc819195cc7ccf1340b072_96967c77b91c81918106de623b21132d&account_id=personal)
- [HONRO_Sodan_F03_R7_Portrait.png](https://chatgpt.com/library?file_id=libfile_fde3_f-251a875a28748191903321c7c1ea3e13_96967c77b91c81918106de623b21132d&account_id=personal)
- [HONRO_Sodan_F03_R7_Body.png](https://chatgpt.com/library?file_id=libfile_fde3_f-0ea89980c6448191b7f5b214dbfe9bd6_96967c77b91c81918106de623b21132d&account_id=personal)

## 재현

[수정 패치](sodan-f03-r6-to-r7.patch)를 새로 푼 R6 패키지 루트에 두고 실행한다. 실제 R6 패키지에 패치를 적용한 뒤 관련 파일 14개가 제작본과 일치함을 확인했다. R7 패키지는 이미 수정 사항이 적용되어 있다.

```sh
mkdir -p references/r6/head
cp renders/head/*.png renders/head/render_record.json references/r6/head/
cp HONRO_Sodan_F03_R6.glb references/r6/
git apply --check sodan-f03-r6-to-r7.patch
git apply sodan-f03-r6-to-r7.patch
blender -b --disable-autoexec --python-exit-code 1 -P head/tint.py
blender -b --disable-autoexec --python-exit-code 1 -P integration/build_candidate.py
blender -b --disable-autoexec --python-exit-code 1 -P integration/validate_candidate.py
blender -b --disable-autoexec --python-exit-code 1 -P check/compare.py -- "$PWD/HONRO_Sodan_F03_R6.blend" "$PWD/integration/HONRO_Sodan_F03_R7.blend"
```

위 명령은 R6 얼굴 비교 컷을 렌더 재실행 전에 보존한다. R7 패키지에는 이 비교 컷과 R6 GLB가 포함되어 있다. 렌더 명령은 패키지 README에 있다. 최초 원천은 V7 몸체와 [Mint Young Woman Head](https://mint.gg/free-3d-models/young-woman-head)다. 해시는 검토 원본 파일의 값이며 다시 저장하면 달라질 수 있다.

| 파일 | SHA-256 |
| --- | --- |
| R6 패키지 | `35926728329fc0fef27eb7ba1d37cf9e8e4674e1fb4977ef431f785addea3e7a` |
| R6 GLB | `cbf6acd950f8039521a5efd8477138230f50e1f866af82c2b7207c0008af0180` |
| R7 GLB | `175157786cdc5a27606d38c24327ce9ad151be4f200459ff5f9ae56da1d4d7e4` |
| R7 Blender | `80679656bc7f399fbb1affea0e64d036856014d18018310935e8ab416177994f` |
