# 혼로 · DETAIL 비교 영상

모든 영상에서 **왼쪽이 변경 전, 오른쪽이 변경 후**다. 같은 크기의 실제 게임 화면 두 개를 붙였다. 링크에서 재생이 되지 않으면 파일을 내려받아 원본 크기로 본다.

| 영상 | 볼 곳 |
|---|---|
| [D4 걸음을 멈출 때](09-stop.mp4) | 6장 첫 턴 +13. 설오와 휘겸이 겹치는 실제 조준 화면. 이동 중 한 단계 안팎의 시차가 있다. |
| [D4 옷자락과 그림자](10-turn.mp4) | 11장. +13으로 맞추고 소단이 멈춘 뒤 1.10초에 반대편을 보게 했다. |
| [D4 물방울과 멎은 대](11-drops.mp4) | 15장. 기본 전술 시점에서 0.7초 이후 돌길을 본다. 화살대의 떨림만 덜어냈다. |
| [D3 설오가 멈춘 뒤](https://raw.githubusercontent.com/sys8994/honro/codex/detail-review-media/07-crosswind.mp4) | 6장. 1.15초에 바람이 돌아선다. 설오의 목덜미와 짧은 옷자락, 앞서 서 있는 휘겸의 옷을 본다. |
| [D3 소단이 돌아설 때](https://raw.githubusercontent.com/sys8994/honro/codex/detail-review-media/08-skirt.mp4) | 11장. 소단이 멈춘 후 1.10초에 바람이 바뀐다. 이어 같은 바람 속에서 몸을 반 바퀴 돌린다. 허리 아래 흰 겉옷이 열리는 쪽을 본다. |
| [물막을 통과한 평사](https://raw.githubusercontent.com/sys8994/honro/codex/detail-review-media/05-fall.mp4) | 15장. 폭포를 지나서 돌길에 꽂힌 뒤, 0.7~1.2초에 깃과 그 앞을 본다. |
| [옆으로 흐르는 물길](https://raw.githubusercontent.com/sys8994/honro/codex/detail-review-media/06-stream.mp4) | 25장. 천장 아래를 지나 비탈에 닿는다. 왼쪽으로 흩어지는 물과 깃 쪽에 남은 빛을 본다. |
| [기파와 흙 ×1.5](https://raw.githubusercontent.com/sys8994/honro/codex/detail-review-media/04-m01-150.mp4) | 6장. 바뀐 착탄 관찰 카메라에서 D1과 D2를 비교한다. |
| [D1 바람](https://raw.githubusercontent.com/sys8994/honro/codex/detail-review-media/01-wind.mp4) | 기예 교체와 바람 반전, 무풍. 흰 천, 불끝, 연기가 각각 언제 돌아서는지 본다. |
| [D1 혼기와 진목](https://raw.githubusercontent.com/sys8994/honro/codex/detail-review-media/02-sodan.mp4) | 15·17장 휴식터. 문양을 엿본 혼기와 두 사람의 눈길을 본다. |
| [D1 기파와 흙 ×1](https://raw.githubusercontent.com/sys8994/honro/codex/detail-review-media/03-m01.mp4) | 6장. 1.1초부터 흙이 풀리는 모양을 본다. |

D1은 bfac1c8cd 당시 비교본을 압축했다. D2는 61ef50b15 기준 작업 전후에 같은 발사 입력을 사용했다. 동행 카메라, 게임 표시 시계 50ms 간격, 20장/초, 무음이다. 소프트웨어 WebGL의 벽시계 성능을 나타내지 않는다. 검수용 문서 브랜치이며 게임에는 배포되지 않는다.

[공식 게임](https://sys8994.github.io/honro/) · [D1 보고서](https://github.com/sys8994/honro/blob/master/game/docs/genesis/DETAIL_1_REPORT.ko.md) · [D2 보고서](https://github.com/sys8994/honro/blob/master/game/docs/genesis/DETAIL_2_REPORT.ko.md)


[D3 보고서](https://github.com/sys8994/honro/blob/master/game/docs/genesis/DETAIL_3_REPORT.ko.md) · D3 두 영상은 129699a7c와 바람 적용본의 실제 전장 비교다. 원래 화면을 먼저 보여 주고, 같은 프레임의 일부를 두 배로 확대해 한 번 더 재생한다. 후반은 각각 1.9초와 2.4초부터다. 재생 속도와 게임 내 카메라는 같다. 디버그 진입, 바람과 방향 입력 통제, 게임 표시 시계 50ms 간격, 20장/초, 무음이다.

[D4 최종 판정](https://github.com/sys8994/honro/blob/master/game/docs/genesis/DETAIL_4_REPORT.ko.md) · 09~11은 확대 재생 없이 원래 HUD와 카메라로 비교했다. 왼쪽은 7b4b957b9, 오른쪽은 317207691의 해당 표현이다. 11은 양쪽 모두 인물 옆바람을 걷어낸 뒤 화살만 바꿨다. 디버그 진입, 표시 시각 50ms 간격, 20장/초, 무음이다.
