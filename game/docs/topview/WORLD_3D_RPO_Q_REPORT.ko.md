# HONRO RPO-Q · RLS/RPO 종결 감사

2026-12-14 · 진행 중 · [RLS](WORLD_3D_RLS_REPORT.ko.md) · [RPO](WORLD_3D_RPO_REPORT.ko.md)

## 범위와 시작점

- RPO 통합 `7c207db`, 최신 master `2d7ae4a`에서 `codex/rpo-q-final` 분기. 후속 영웅 모션 4팩·담허 접촉과 HCE 출처 검증을 유지한다. CTE-A `07e897e`는 격리한다. 기존 03/05 픽셀, 60회 로딩, 배포 및 RLS 복구 기록을 재사용한다.
- A. 현재 정식 페이지의 장별 원본 로더, HonroWorld.build, sanitizeStageBattle, CTE 바인딩과 prepareMap3를 실행했다. 배우 목록은 전 장 모델 캐시와 무관하게 매번 새로 계산했다. 첫 대조에서 02 복만·담허, 05 고리쇠·점복무녀, 08 매듭 2개, 10 소단 주박이 목록 밖이었다. 미확보 배우는 첫 렌더에서 건너뛰고 비동기 요청 실패가 다음 프레임에서 영구 예외로 전파되는 경로를 확인했다. 저장된 숨은 배우도 확인 대상이다.
- C. 최적화 전 `aadde82` 파일 바이트를 확인하고 `node --expose-gc _local/rpoq/physics.mjs`로 05·01·08의 각 1400개 질의 묶음을 네 번 비교했다. 면 정밀도와 조회 순서를 유지했다. 결과 해시가 일치했고 같은 경로 2~4회차의 확장 면 수 증가가 없었다.
- 다음 행동은 사전 로딩과 비동기 결함 수정, 실제 모델 격리와 특수 카메라 검수, 재현 검사 편입, 최종 발행이다.

## F · 기준판 검사 복구

- RPO 이전부터 빠진 평면 연목정 원본을 editable/terrain/legacy.json의 SHA-256과 대조해 tests/fixtures 전용 gzip으로 복구했다. 배포 데이터에는 추가하지 않았다. 현재 컴파일러의 두 출력 해시도 고정하고 이전 발행본과 달라진 헤더 서명만 원본으로 맞춰 전체 바이트를 비교한다. HPX 이전의 A11 모의 전투에 빈 units를 명시했다. 벽·능선 판정은 그대로다.
- Node art·terrain·elevation 16/16, Python test_world3d_elevation.py 4/4 (Shapely 2.1.2). 감사 도중 정식 통합된 CTE-A v3 master `fc081d3`까지 fast-forward 했다. 이후 비교는 새 패킷 및 동일한 충돌 코드의 eager 경로를 사용한다.
