# 혼로 연목 Full 3D M0·M1 실행 기록

- 기준 master `8a0b06544651dac1ac46df57b46c7a531a380000`와 환경 PoC `fef53b917b5013376c0385c6dc9fde8c1bcb3ef7`를 일반 병합했다. 병합 `7d6a35f8717888deaccd5a2c252c74189c2d68f3`는 원격 master에 반영했다. 병합 변경은 `experiments/environment-3d/`에 한정된다.
- M1은 최신 캠페인과 Tiled 지형을 1장의 별도 저장 검토판에서 실행한다. 공통 좌표는 수평 XY와 높이 Z, Three.js에서는 경계에서 Y-up으로 변환한다. 지형·소품·배우는 공통 렌더 장면을 사용한다. 기존 XY 전투의 실제 시뮬레이션과 그 표시 높이는 M2까지 임시로 연결한다.
- 작업 브랜치는 `codex/world-3d-yeonmok`이다. 현재 단계는 지형 원천 변환, 환경·배우 자산 접속과 실제 원근 카메라 연결이다. 로드·플레이·시각 검수 결과는 확인 후 이 기록에 갱신한다.

[전환 기획](WORLD_3D_TRANSITION.ko.md) · [환경 PoC](../../../experiments/environment-3d/REPORT.ko.md)
