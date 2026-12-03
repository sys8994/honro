# 절벽과 하천·폭포 제작 기록

2026-11-30 KST. 시간은 클라우드 쉘의 UTC 시계와 Blender 종료 기록에서 변환했다. 조사, 접합, 텍스처와 내보내기가 같은 모듈에 걸쳐 있어 개별 자산 공수로 나누기 어려운 구간은 합산했다.

| 구간 | 실측 | 비고 |
|---|---:|---|
| 저장소 기준·현행 이미지 조사 및 치수 전달 | 00:04:55–00:05:26 | 2:1 투영과 1.50m 단차, 강물색·암면·낙수 기준 |
| 접합 규격·초기 메시·텍스처 제작 | 00:05:26–00:08:24 | 절벽과 하천 공통 작업 |
| 첫 생성·내보내기·Blender 렌더 검사 | 00:08:24–00:09:23 | Cycles 저장 포함 14.16초 |
| 첫 렌더 판독, 수정 및 재렌더 | 00:09:23–00:11:41 | 수정판 Cycles 저장 포함 10.11초 |
| 2.25m 1차 높이 변경 및 재생성 | 생성~렌더 종료 22.299초 | CPU Blender 4.3.2, 2스레드, 1050×700, 12 샘플 |
| 수치·이미지 1차 검토 및 보관 | 00:11:41–00:12:54 | 높이 변경 구간 포함 |
| 독립 전장 검수 반영 및 기본·변경 높이 재검사 | 00:15:23–00:17:05 | 최종 기본형 13.552초, 높이 변형 13.785초 |

초기 제작 1안과 접합·수원 수정 2안을 실제 Blender에서 렌더했다. 2.25m 변수 변경 실험은 접합 수정본과 독립 검수 반영본에 각각 실행했다. 위 시간은 단계별 경과 시간이다. 확인 가능한 사용량은 Blender 생성·렌더 실행 5회, 높이 변형 실행 2회, 텍스처 PNG 5장이다. 토큰은 미측정이다. 외부 모델·텍스처, 유료 서비스, 사람 직접 편집은 사용하지 않았다. 초기 아트 조사에는 아래 저장소 원본과 기록을 사용했다.

- [연목 기존 2D 지형 미리보기](../../../topview/assets/terrain/yeonmok/preview.webp)
- [1막 5장 실제 저수지와 암면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-correction/07/waterfall-basin.webp)
- [능선 산문 비교 이미지](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-bible/ridge-comparison.jpg)
- [탑뷰 제작 SOP](../../../game/docs/topview/PRODUCTION_SOP.md) · [1막 아트 바이블](../../../game/docs/topview/ART_BIBLE_ACT1.md)

## 구조와 출고

절벽 전면의 마루와 하단을 같은 단면표에서 만들었다. 큰 절리는 깊이, 위치, 경사가 서로 다른 암면으로 표현했다. 낙수 뒤는 중앙을 안쪽으로 파고 젖은 화강암의 명도를 낮췄다. 비대칭으로 흩어진 기슭 돌은 묻힌 면부터 시작한다. 상부 평탄면은 폭포 마루 뒤에 침식 수로로 이어진다. 암벽 UV는 미터 기준을 유지한다. PNG에는 표면으로 보이는 광물결과 토양의 색 변화를 넣고, 큰 암층은 메시로 남겼다.

하천 하류는 위에서 내려다봤을 때 폭과 방향이 약간 변한다. 교량 위치 X=2m에서 명목 양안은 Y=-1.58m 및 +1.55m이고, 수면은 Z=-0.09m다. 실제 수면 가장자리는 명목 양안보다 바깥으로 0.115m 늘어나 경사진 수변 지형과 겹친다. 낙수는 상부 얕은 흐름과 하부 플런지 풀 사이에서 휘어진 별도 메시로 구성했다. 흐름 방향은 텍스처와 발치의 끊어진 포말 조각으로 읽히게 했다.

[초기 렌더](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/environment-3d/evidence/terrain-detail/initial.webp)에서 바깥 절벽의 전면과 측면 경계가 검게 열렸으며 위 수로 가장자리에 틈이 보였다. [접합 수정 렌더](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/environment-3d/evidence/terrain-detail/seam-fix.webp)에서는 접합점의 세계 좌표를 공유하게 하고 수면이 수로의 양안에 들어가도록 했다. 반복으로 읽힌 초반 포말선은 줄이고 비대칭 투명 포말층을 적용했다. 이 판독은 제작자 확인이다.

독립 검수에서 높은 수로의 마른 직선 끝, 긴 측면의 균일한 경사와 밝은 하단, 과장된 포말 호를 지적했다. [검수 반영 렌더](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/environment-3d/evidence/terrain-detail/default-height.webp)는 좁은 수원이 세 암석의 갈라진 틈에서 시작하고, 측면 절리와 붕적 돌출부가 긴 직선을 끊는다. 발치 재질에는 젖은 암석색을 더했고 하류의 흐름 결은 약하게 낮췄다.

## 높이 수정 실험

[1.50m](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/environment-3d/evidence/terrain-detail/default-height.webp)와 [2.25m](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/environment-3d/evidence/terrain-detail/raised-height.webp)를 같은 카메라·조명으로 렌더했다. [제작 스크립트](../scripts/terrain.py)의 `cliff(height=2.25)`와 `river(height=2.25)`에 같은 값만 전달했다. 접합을 손으로 다시 그리지 않았다. GLB에서 걸을 수 있는 평탄면의 최고점은 1.529→2.279m, 수원 바위를 포함한 절벽 최고점은 2.066→2.816m, 하천 최고점은 1.450→2.200m로 각각 0.750m 올라갔다. 두 모델의 하단 경계는 각각 -0.239m와 -0.129m에서 같았다. 절벽 1,482 삼각형과 하천 934 삼각형이 두 높이에서 유지됐다. 결합 GLB 두 파일은 각각 330,168바이트였다. PNG 5장 합계는 129,700바이트이며 GLB에 포함된다.

저장소 루트에서 아래 명령으로 최종 자산과 변형을 별도 폴더에 다시 생성할 수 있다. 2.25m 변형의 개별 실행에서도 두 `.blend`와 GLB가 생성됐다. 메시 생성·렌더 제외 내보내기는 절벽 각각 0.593초와 0.301초, 하천 각각 0.623초와 0.324초였다.

```bash
for metres in 1.5 2.25; do
  for asset in cliff river; do
    blender -b -t 2 --python-exit-code 1 \
      -P experiments/environment-3d/scripts/generate.py -- "$asset" \
      --height "$metres" --out "/tmp/honro-height-$metres" --export-only
  done
done
```

수정판에 남은 거친 부분은 넓고 반듯한 측후면과 게임 카메라에서 다소 균일한 초지다. 수직 낙수 결은 생성 높이만큼 길어지므로 높은 폭포를 별도로 배치할 경우 포말 폭과 흐름을 다시 검수한다. 실제 상용 물리, 통행·낙하 비용, 유량 변화는 이 시각 모듈의 검증 범위 밖이다.
