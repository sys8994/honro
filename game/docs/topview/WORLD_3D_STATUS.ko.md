# 연목 Full 3D M0·M1 구현 및 검수

[연목 Full 3D 검토판](https://sys8994.github.io/honro/topview/world3d.html) · [전체 전장 4구역](../../../experiments/world-3d/evidence/field-overview.jpg) · [실제 이동·팬·줌 영상](../../../experiments/world-3d/evidence/movement.mp4)

## 기준과 실행

- 기획 기준은 `8a0b06544651dac1ac46df57b46c7a531a380000`이다. 환경 PoC `fef53b917b5013376c0385c6dc9fde8c1bcb3ef7`를 일반 병합한 M0 `7d6a35f8717888deaccd5a2c252c74189c2d68f3`를 원격 `master`에 반영했다. 병합 범위는 `experiments/environment-3d/`였다. [전환 기획](WORLD_3D_TRANSITION.ko.md) · [M0 Pages 배포](https://github.com/sys8994/honro/actions/runs/46335882714)
- M1 첫 플레이 가능 커밋은 `379bd995d5b2743a434b7def6bb1f2fe2d84a5ed`이다. 접합 수정 `9a2a665b68edce80c10ff27c574b91283ec59157`와 최종 실행판 `a19a3a5dbb7f36735071a5750ad11c716568b1f8`을 적용했다. M1은 원격 master에서 기존 M0 뒤에 비강제 fast-forward로 통합했다. [실행판 커밋](https://github.com/sys8994/honro/commit/a19a3a5dbb7f36735071a5750ad11c716568b1f8) · [작업 브랜치](https://github.com/sys8994/honro/tree/codex/world-3d-yeonmok) · [환경 PoC 결과](../../../experiments/environment-3d/REPORT.ko.md)
- M1 Pages 배포는 2026-11-30 02:07:18 UTC에 성공했다. Cloud의 공개 URL은 프록시가 차단해 GitHub Actions에서 확인했다. 공개 검증은 02:10:41 UTC에 전체 통과했다. 공개 파일 대조, 검토판 시작과 저장 격리, 일반 진입의 데스크톱·터치 이동과 발사, 카메라·선택, 캐릭터 워커 대체, 2·5·8·10장 진입 및 저장 재개, 대표 투사체 동작을 확인했다. [Pages 배포](https://github.com/sys8994/honro/actions/runs/46338683781) · [공개 URL 검증](https://github.com/sys8994/honro/actions/runs/46338685162/job/141584914994)
- 검토판에서 **연목 고갯길**을 시작한다. 일반 진입은 기존 `index.html`과 `HONRO.html`을 사용한다. 검토판 저장 키는 `honro-yeonmok-world3d-review-v1`이다. 이 키로 이어서 진행하면 2장부터 현행 렌더러가 열린다.
- 로컬에서는 저장소 루트의 `npm run build`와 `python -m http.server 39231`을 실행하고 해당 서버의 `/topview/world3d.html`을 연다. WebGL 2가 필요하다. 독립 정적 배포물은 `python topview/tools/package.py /tmp/honro-world3d-package`로 생성한 뒤 해당 디렉터리를 서빙한다.

## 월드와 저작

- Three.js r179의 하나의 Scene과 **38° PerspectiveCamera**에 전체 지면과 수면, 다리 상판과 난간, 주요 소품, 아군·적·나무꾼 GLB, 지면 마커를 넣었다. 각 배우의 스킨과 애니메이션을 같은 장면에서 갱신한다. 카메라는 약 44° 아래를 향한다. 추적, 팬, 줌, 터치 입력은 기존 조작에 연결했다. 캐릭터 선택은 지형과 3D 소품의 깊이를 검사한다. 원경·HUD와 기존 효과는 별도 레이어에 표시한다. [월드 뷰](../../../topview/src/world3d-view.mjs) · [배우](../../../topview/src/world3d-actors.mjs)
- 게임 좌표는 수평 XY 및 높이 Z다. 렌더러 경계에서 동쪽 → X, 높이 → Y, 남쪽 → Z로 바꾼다. 기존 논리 좌표 112.5 단위가 1m이며 화면 지도 높이 보정을 역변환에서 한 번 제거한다. 48×38.4m 지형의 삼각형, 투영, 교량 지지면과 지면 높이 샘플러를 사용해 발점과 화면 클릭이 같은 지면을 참조한다. [지형과 좌표 변환](../../../topview/src/world3d-terrain.mjs)
- `yeonmok.tmj`의 Elevation, Material, Connector, Doodad 레이어를 사용한다. `python topview/authoring/compile.py topview/editable/terrain/yeonmok.tmj`가 기존 지도와 M1 패킷을 함께 만든다. `python topview/authoring/bake_contract.py`가 정합성을 검사한다. 임시 지도에서 돌비탈 폭을 59→65로 변경해 보행 마스크와 3D 경사 메시, 지도 리비전이 함께 변경되는 것을 확인했다. [Tiled 원본](../../../topview/editable/terrain/yeonmok.tmj) · [환경 제작 SOP와 내보내기](../../../experiments/environment-3d/SOP.ko.md)
- 56개 배치와 다리 두 곳을 연결했다. 다리 발점은 기존 상판 기준을 유지하고, 표시 상판만 25mm 올려 접근 지형과 표면이 겹치는 깜박임을 제거했다. 소품 GLB는 지오메트리·재질을 공유한다. 소나무를 포함한 반복 소품은 인스턴스 배치를 사용한다. 나무꾼 원본은 편집 가능한 Blender 파일로 보존했다. [런타임 소품 배치](../../../topview/src/world3d-props.mjs) · [나무꾼 Blender 원본](../../../experiments/world-3d/model/woodcutter.blend)

## 실제 게임 및 시각 검수

| 확인 | 관찰 결과 |
| --- | --- |
| 연목 캠페인 | 일반 UI로 시작해 이동, 평사 조준·명중, 새로고침 후 저장 재개, 수레·나무꾼·능선·증원 이벤트를 진행했다. 5턴에 1장을 완료하고 결과 화면을 통해 2장 강 건너 상여길에 들어갔다. [실제 명중](../../../experiments/world-3d/evidence/campaign-hit.jpg) · [완료 화면](../../../experiments/world-3d/evidence/campaign-result.jpg) · [2장 진입](../../../experiments/world-3d/evidence/campaign-next-chapter.jpg) · [실행 기록](../../../experiments/world-3d/evidence/campaign-play.json) |
| 연결 구역 | 두 다리, 옛 초소 계단, 산문 돌비탈을 실제 우클릭 경로로 확인했다. 구간 검사는 진입 발점과 이동 잔량만 설정했다. 돌비탈에서는 기존 도착 판정이 명령의 끝점보다 먼저 발동해 승리했다. 경사로 전체의 보행 경로도 단위 검사로 확인했다. [다리 실행 기록](../../../experiments/world-3d/evidence/world3d-review.json) · [계단·돌비탈 실행 기록](../../../experiments/world-3d/evidence/grade-routes.json) |
| 카메라와 저장 | 기본·먼 줌과 지도 네 구역, 실제 이동·팬·줌을 캡처했다. 일반 저장 키의 검사값을 유지하면서 별도 검토판 저장을 생성했다. 터치 에뮬레이션에서 1장 진입, 화면 조이스틱으로 이동, 평사 실제 명중을 확인했다. [터치 명중](../../../experiments/world-3d/evidence/touch-hit.jpg) · [터치 기록](../../../experiments/world-3d/evidence/touch-play.json) · [진입](../../../experiments/world-3d/evidence/entry.jpg) · [세로 화면](../../../experiments/world-3d/evidence/portrait.jpg) |
| 독립 시각 검수 | 능선과 둑의 흰 틈, 목교·석교 진입부 겹침, 동쪽 돌비탈의 흙 접합, 서쪽 계단을 덮은 소나무 수관을 확인했다. 능선과 지도 외곽의 틈을 닫고 둑 지형과 바닥 재질을 연결했다. 돌비탈의 흙이 산문까지 이어지도록 하고 계단 옆 소나무의 수관 폭과 방향을 조정했다. 독립 재검수 화면에서 이 문제들의 P0/P1 잔여 결함은 보고되지 않았다. [목교 기본](../../../experiments/world-3d/evidence/upper-bridge.jpg) · [목교 먼 줌](../../../experiments/world-3d/evidence/upper-bridge-far.jpg) · [석교](../../../experiments/world-3d/evidence/props-stone-bridge.jpg) · [돌비탈](../../../experiments/world-3d/evidence/ramp.jpg) · [계단](../../../experiments/world-3d/evidence/props-stairs.jpg) · [사당](../../../experiments/world-3d/evidence/shrine.jpg) |
| 빌드와 회귀 | `npm run build`와 지형·공간·경로·스키닝 테스트 16개를 통과했다. 지형 저작 20개를 통과했고 Tiled 실행 파일을 요구하는 편집기 내보내기 검사 1개는 건너뛰었다. 기존 출입용 HTML과 연목 2D 지도는 기준 master와 바이트가 같다. 일반 모드의 캐릭터 워커 대체 경로를 별도로 확인했다. 987개 파일, 107.7MiB의 독립 정적 패키지를 생성했고 그 패키지에서 계단과 돌비탈을 검사했다. 캠페인 완주 뒤의 시각 보정은 영향 구역 위주로 재검수했다. |

## 렌더링 수치

- 소나무 GLB 한 그루는 11,218→3,592 삼각형, 530,300→253,084B다. 21그루 배치에서 160,146개 삼각형을 줄였다. 독립적인 Tiled 지형 계측에서 같은 1.70× 시야는 245,520→85,374개 삼각형과 22개 Draw Call, 1.19× 시야는 248,580→88,434개와 23개다. 이 비교는 캠페인 배우를 제외한 지형과 소품의 제출 수치다. [기본·먼 줌 비교](../../../experiments/world-3d/evidence/pine-terrain-fixture.webp) · [계측 원본](../../../experiments/world-3d/evidence/pine-terrain-fixture.json)
- 소품 58개는 23개 배치로 제출한다. 4개 런타임 소품 GLB에 있는 고유 이미지 5개는 총 627,013B다. 지형 PNG 5개는 총 2,156,909B다. 배우·소품 GLB 전체 15개는 총 7,911,012B다. 파일 크기이며 GPU 메모리는 별도로 측정하지 않았다.
- 실제 캠페인의 상류 목교 먼 줌에서 한 차례 48프레임을 표본으로 삼았다. 뷰포트 1180×637, 화면 내 배우 7개, Draw Call 34개, 삼각형 103,010개였다. SwiftShader의 전체 프레임 간격 p50/p95는 316.7/616.7ms, 장면 갱신 및 제출을 포함한 CPU 구간은 3.3/12.7ms였다. GPU 실행 시간은 계측하지 않았다. [브라우저 계측 원본](../../../experiments/world-3d/evidence/world3d-review.json)
- 작업은 2026-11-30 01:34 UTC경에 시작했다. 로컬 통합과 1장 완주, 이어서 시각 재검수까지 약 25분의 벽시계 시간이 걸렸다. Cloud 제한은 4 vCPU와 메모리 32GiB다. 모델별 제작 시간이나 전체 실제 CPU·메모리 사용량은 별도 계측하지 않았다.

## 남은 결함과 M2 인계

- 검수에서 돌비탈 하단의 색 경계, 일부 절벽의 평평한 명암, 접지 그림자의 세부를 P2로 남겼다. 2~10장 전체 완주, 각 기술의 극한 카메라·시야, 실제 모바일 GPU 성능은 미검증이다.
- M1 발사·피격·피해는 기존 XY 시뮬레이션과 이벤트를 따른다. 높이 샘플링은 기존 투사체·효과를 새 카메라에 표시하기 위한 어댑터다. M2는 기존 지형 삼각형과 교량 지지면, 수평 XY 및 높이 Z의 데이터를 재사용해 XYZ 궤적과 충돌을 연결해야 한다. 기획의 Type A/B는 발동·종료, Case 1~4는 Stopper 분류, 초기 고도각은 스킬별 독립 값으로 다룬다.
- 기준 카메라·소품 배치·표시 설정으로 실기 GPU와 실제 터치 기기를 검증하는 작업은 후속이다. Cloud에서 발생한 SwiftShader 프레임 시간을 하드웨어 기준으로 사용하지 않는다.
