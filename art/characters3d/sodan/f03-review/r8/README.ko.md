# 혼로 소단 · F03 R8 얼굴 복구와 작은 윤곽 수정

2026년 12월 10일 · [R7](../r7/README.ko.md)의 목·몸·헤어를 보존한 검토 후보

## 사용자 판단과 수정 범위

사용자는 R7 얼굴이 오히려 이상해졌다고 평가했고, 이전 얼굴로 돌아가되 조금 덜 남성적으로 보이도록 부드럽게 다듬어 달라고 요청했다. 나머지 요소는 괜찮다고 확인했다. 이에 얼굴의 기준을 R6로 되돌리고 턱과 볼의 면 전환만 소폭 조정했다.

- R7의 볼 확대, 하관 단축, 눈 크기와 눈썹 각도 변경을 제거했다. 눈·눈썹·코·입의 형태와 얼굴 전체 비율은 R6를 기준으로 복구했다. 피부 재질도 R6로 복구했다.
- R6에서 사선으로 봤을 때 넓고 평평하게 드러나던 턱끝 앞면과 옆면의 경계를 조금 둥글게 이었다. 턱끝 돌출을 아주 조금 완화했다.
- 광대 아래에서 입 옆으로 이어지는 패임의 경계를 얕게 채웠다. 턱과 볼의 좁은 영역에 약한 평활화를 적용했다. 눈꺼풀·코·입술·목은 해당 평활화에서 제외했다.
- R7에서 승인된 목 자세, 목 길이, 머리카락과 머리매듭, 몸과 의복, 방울 시전 동작은 유지했다.

수정은 실제 얼굴 정점과 표면 법선에 적용했다. 정량 유사도 최적화는 사용하지 않았고, R6와 R8의 실제 렌더를 직접 비교했다. R8은 R6의 차분한 표정과 길쭉한 얼굴을 유지하면서 턱끝의 단단한 인상이 조금 완화된 정도다. R7의 둥근 얼굴과 걱정스러운 눈썹 인상은 되돌렸다.

## 확인한 결과

- 최종 GLB에서 얼굴 4컷, 전신 1컷, 상체·목·시전 측면 3컷을 렌더했다. 얼굴 비교판 왼쪽은 R6, 오른쪽은 R8이다. 각도·조명·배율을 맞췄으며 R8에는 R7의 목 자세가 유지되어 머리 기울기는 R6와 다르다. 이미지에는 크롭·배치·크기 조절·글자만 적용했다.
- R7과 대조해 얼굴 영역 밖 9,903개 정점의 위치가 동일했다. 이 안에는 몸·의복 7,368개와 목·목덜미 2,454개 정점이 포함된다. 머리카락·리본 29개 메시의 위치도 동일했다.
- 면 연결과 방향, UV, 본 가중치, 본 기본 자세 및 52개 동작 키가 모두 동일했다. R7에서 복구했던 분리 삼각형 방향도 유지했다.
- 메시 30개, 삼각형 66,652개, 재질 9개, 본 67개와 소켓 10개를 유지했다. 대기·걷기·시전 표본의 Blender/GLB 본 변환 대조와 목 접합부 검사를 통과했다.
- 검토한 얼굴과 목 이미지에서 새 볼록 덩어리, 입 옆의 새 패임, 턱 윤곽의 꺾임은 발견하지 못했다. 독립 시선·눈 깜박임·표정 리그와 전체 동작의 의상 충돌, HPX 게임 내 연동은 이번에 검증하지 않았다.

현재 산출물은 검토용 후보다. 이전 후보를 보존하고 별도의 R8 기록과 패치를 추가했다.

## 검토 파일

- [HONRO_Sodan_F03_R8.glb](https://chatgpt.com/library?file_id=libfile_fde3_f-477e6be6e06481919119fa613c99fd14_96967c77b91c81918106de623b21132d&account_id=personal)
- [HONRO_Sodan_F03_R8.blend](https://chatgpt.com/library?file_id=libfile_fde3_f-71497dde8ce88191a81f18e910e1bc43_96967c77b91c81918106de623b21132d&account_id=personal)
- [HONRO_Sodan_F03_R8_Current.png](https://chatgpt.com/library?file_id=libfile_fde3_f-6571bc9c04fc8191b8ff3b6485807a3b_96967c77b91c81918106de623b21132d&account_id=personal)
- [HONRO_Sodan_F03_R8_Face.png](https://chatgpt.com/library?file_id=libfile_fde3_f-4ccad127e9f0819187ebc8d161c558e1_96967c77b91c81918106de623b21132d&account_id=personal)
- [HONRO_Sodan_F03_R8_Integration.png](https://chatgpt.com/library?file_id=libfile_fde3_f-50f4f1c16cc48191b8538039b993dd7d_96967c77b91c81918106de623b21132d&account_id=personal)

## 재현

새로 푼 R7 패키지 루트에 [R7 → R8 패치](sodan-f03-r7-to-r8.patch)를 두고 실행한다. 실제 R7 패키지에 패치를 적용한 뒤 관련 파일 10개가 제작본과 일치함을 확인했다. R8 패키지는 이미 변경 사항이 적용되어 있다.

```sh
git apply --check sodan-f03-r7-to-r8.patch
git apply sodan-f03-r7-to-r8.patch
blender -b --disable-autoexec --python-exit-code 1 -P head/tint.py
blender -b --disable-autoexec --python-exit-code 1 -P integration/build_candidate.py
blender -b --disable-autoexec --python-exit-code 1 -P integration/validate_candidate.py
blender -b --disable-autoexec --python-exit-code 1 -P check/compare.py -- "$PWD/HONRO_Sodan_F03_R7.blend" "$PWD/integration/HONRO_Sodan_F03_R8.blend"
for view in head body posture; do
  blender -b --disable-autoexec --python-exit-code 1 -P integration/render_candidate.py -- integration/render_$view.json
done
python integration/make_boards.py
```

Blender 4.3.2를 사용했다. 비교판 생성에는 Pillow와 Noto Sans CJK가 필요하다. 원천은 V7 몸체와 [Mint Young Woman Head](https://mint.gg/free-3d-models/young-woman-head)이며 [승인 초상화](../../../../portraits/approved-v1/sodan.png)를 참고했다. 해시는 이번에 검토한 파일의 값이다.

| 파일 | SHA-256 |
| --- | --- |
| R7 패키지 | `0004dae40211782c181edabe22e3b096cbb0a5dd3627f0d0b8f79f7dc8995936` |
| R7 GLB | `175157786cdc5a27606d38c24327ce9ad151be4f200459ff5f9ae56da1d4d7e4` |
| R8 GLB | `1655fda14289422db795f413c64aa9ea7962e4a22cb772c29c89bedd31eb01ba` |
| R8 Blender | `7ee04463249de44db5d5833815165daf4f873bfb10a0a3404090da7bbc9cad66` |
