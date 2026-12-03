# 무명사 53·54·58 외곽 이음

기존 공개 빌드 `69a01f5a`와 수정 소스 `7d9d6437`에서 같은 여정첩 진입점과 카메라로 비교했다. 장별 첫 행은 전체 플레이 영역, 이어지는 행은 지적된 외곽을 확대한 화면이다.

| 장 | 수정 | 전체와 확대 |
|---|---|---|
| 53 | B 문틀 아래의 받침을 동쪽 층리와 연결했다. 서남 기단을 뒤쪽 암반에 묻고 외곽에 노출됐던 충돌 윤곽을 일반 표시에서 정리했다. | [53 전후 비교](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/dummy-continuity/53-paired.webp) |
| 54 | 공용 B의 같은 암반을 수신 쪽에도 적용했다. N 동쪽의 기존 색을 층리로 이어 L에서는 상단, C에서는 왼쪽 외곽에 같은 면이 나타난다. | [54 B·N·L·C 전후 비교](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/dummy-continuity/54-paired.webp) |
| 58 | 북서 암반과 북동 처마 뒤의 받침을 각각 이어 주고 동쪽 외곽의 이음 벡터에도 같은 암층을 이어 기존 넓은 단색 띠를 나눴다. 법당 중앙의 빈 공간과 기존 원경이 보인다. | [58 전후 비교](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/dummy-continuity/58-paired.webp) |

Chromium PC 1440×900, DPR 1에서 전후 카메라 월드 사각형·배율을 고정했다. 일반 여정첩 검수 진입으로 53·54·58을 각각 열었다. 54 B는 앞서 실제 플레이로 얻은 서명 체크포인트를 썼다. L과 C의 화면은 진단용 위치 설정 뒤 기존 차트 버튼을 눌러 전환하고 발이 닿은 상태에서 캡처했다. 전후 여섯 상태에서 엔진 플레이·월드 지형 배열, 발점, 중력, 플레이·시각 경계 값이 모두 일치했다. 검수용 충돌 윤곽은 계속 활성화할 수 있다. [카메라·지형·이미지 해시](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/dummy-continuity/conditions.json)

일반 빌드와 모바일 에뮬레이션 터치 진입을 확인했다. 승인된 56 지형, 기존 원경, B/C/D/R 경계 데이터, 몬스터·대사·저장 코덱의 소스는 이 작업에서 수정하지 않았다. 교전·엔딩까지 진행하는 플레이는 수행하지 않았다.
