# 연목 3D 아키텍처 재검증

목표는 전체 화면과 개별 캐릭터의 실제 새 포즈를 함께 개선하는 것이다. 승인 Blender와 GLB, 이전 P0/P1 경로를 기준으로 고정했다. 기존 동작은 `balanced`로 실행한다. 체크포인트는 `/tmp/honro-p01-checkpoint.tar.gz`, 네 공급 모델의 SHA-256은 [해시 목록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/render-architecture/evidence/models.sha256)에 있다. [이전 수치](../character-performance/REPORT.ko.md)

| 단계 | 상태와 근거 |
|---|---|
| 기존 P0/P1 감사 | 소스로 한 컨텍스트, 1회 제출, 아틀라스 스냅샷, 가림 합성, 대기 유예 확인 |
| A/B/C 비교 | 24인 3회씩 완료. 순수 공유 Scene에서도 SwiftShader 정점 스키닝 구간이 큼 |
| 후보 적용 | SwiftShader에서만 CPU 스키닝 선택. 실제 게임 24인 포즈 4.15→6.85Hz, 새 포즈 p95 351→219ms |
| 규모·상태 | 0·1·4·12·24·48, 고정·조깅·혼합, 한 모델과 네 모델 비교 완료. 48인 조깅 가독성 목표 미달 |
| D 통합 | A의 이득과 연목 가림 재구현 비용을 비교하고 이전 정렬 합성 채택 |
| 실제 통합 | 독립 A/B, 이동·조준·발사·적중·피격·사망, 기본/먼 줌, 수관·지붕 가림, 터치 이동, 야영 이탈 및 재진입 완료 |
| 추가 후보 | 행동 시작 배치의 대기 유예 강화는 24인 발사 지연 개선이 반복되지 않아 원복 |
| 배포 파일 | 독립 ZIP 빌드 후 로컬 실행과 무결성 검사 완료. `/workspace/shared/honro-render-architecture/honro-yeonmok-3d.zip` |
| 실제 GPU | 장치 노출 없음. 데스크톱 및 실기 모바일 성능 미검증 |

화면 FPS, 배치 처리량, 배우별 실제 출력과 표시 지연은 별도로 확인했다. A는 비차단 GL 완료 신호, B와 C는 배우별 stamp를 사용했다. 지원 환경에서 재개할 때 [재현 명령](README.ko.md)의 `--gpu default`를 실행하고 조깅·혼합 및 A01 이벤트를 기록한다. GPU의 정점·픽셀·2D 합성 시간을 구별한 뒤 생략한 직접 합성이나 LOD의 효과를 판단한다. [감사·수치·검수 보고](REPORT.ko.md)
