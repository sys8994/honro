# 소단 Default Face V2 — MakeHuman donor audition (미승인)

2026-12-08. 기준 master `c6de900298422c674b119d42165032483ce7bc1a`. 기존 소단 .blend / GLB / HCE / body / rig 변경 없음.

![Donor auditions](contact-sheet.png)

위에서 아래 A/B/C, 왼쪽부터 정면/45도/측면. 실제 OBJ geometry의 custom software raster; Blender 또는 게임 화면이 아님. 동일 카메라, 조명, 임시 피부색과 안구. 눈썹, 두발, 댕기, 실제 재질 미적용.

| 후보 | 장점 | 결함 |
|---|---|---|
| A-natural | 중립적이고 과장되지 않은 윤곽 | 눈이 작아 보이고 턱·입 인상이 강함 |
| B-tapered | 비교적 가는 하악·목, 커진 눈을 목표로 한 후보 | 여전히 눈매 및 입술 인상 개선 필요 |
| C-soft-oval | 부드러운 타원형을 목표로 한 후보 | A/B와 전체 인상이 크게 다르지 않고 얼굴 폭이 더 넓음 |

B는 후속 실험 우선 후보일 뿐이며, 세 후보 모두 **미형 승인 보류**. 기존 소단에 이식하거나 발행하지 않음. 눈매/입술/전체 인상 자체가 합격에 도달한 donor를 우선 확보할 것. 머리카락이나 텍스처로 결함을 숨기지 말 것.

## 원천 및 라이선스

MakeHuman HM08 원본과 공식 CC0 morph targets: https://github.com/makehumancommunity/makehuman/tree/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data. 원본의 CC0 표기 확인. MakeHuman GUI export 대신 원본 정점과 공식 변위의 가중합을 직접 계산했다. 공식 코드 자체를 배포하지 않음. 원천 및 가중치: manifest.json. 안구는 morph가 적용된 HM08 eye helper bounds에 맞춘 별도 생성 프리뷰용 mesh.

## 메시·접합

Blender 좌표 +Z up, -Y forward, 단위 m. 원본 HM08 UV를 피부에 유지. 목 아래 48정점 경계에 standalone 확인용 임시 cap을 생성했다. 이 cap은 실제 body 접합 전 제거해야 하며, 몸쪽의 정상 연결 loop와 weld/bridge할 것. 목을 늘려 옷에 숨기지 말 것. topology-check.json은 저장한 OBJ의 edge incidence, 방향 일관성과 signed volume 검사; self-intersection, degenerate faces 및 시각적 접합 검사는 미실시. 피부 cap/눈 UV 미제작. 피부와 안구는 분리된 폐곡면이며, 안구와 피부 접촉 상태는 추후 검사 필요.

## 남은 과업

1. 후보의 절대 미형을 먼저 검수하고 불합격 시 다른 donor(MB-Lab 또는 VRoid 포함)를 조사. 승인 원화와 실제 Blender 다중 시점 비교 필요.
2. 기존 소단 편집 원천의 얼굴/목 전체 교체, 목-상부 피부의 실제 연속 topology, 기존 옷 상부 최소 수정. 기존 머리/댕기 및 head/neck_01/DangiLeft/DangiRight 리깅 유지 또는 필요 부분만 재정합.
3. 기존 및 새 모델 동일 조건 before/after, 정면/45/측면/후면 목/전신, idle 및 추가 시전 포즈. self-intersection 및 GLB 인게임 출력 검증.
4. 완료 조건 충족 전 master/배포 변경 금지.
