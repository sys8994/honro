# CTE-X X1 구현 후보 — 검수 미완료

- 기준 master: `6c89275e0409bbe6844af43673d68d22032d5b92` (2026-12-09 15:22 KST).
- 범위: 통합 기획 §9.1만. 공식 캠페인 원천/패킷, X2~X5, 중력 및 동적 지형 변경 없음.
- 작업 브랜치: `work/cte-x1-20261209`. 현재 미통합/미발행. 로컬 실행 환경에서 GitHub clone이 DNS 오류로 실패하여 GitHub 연결을 통해 별도 브랜치에 보존한다.

## 변경
- 공통 terrain-noise 모듈: 기존 hash/value noise를 그대로 이동하고 editor 경로는 re-export. 기존 호출 호환.
- Raise/lower: 0~100% 자연 변이, world XY metres의 correlation length, uint32 seed, 기존 시작 스냅샷/max weight/limit. 0 기본값. Stroke 완료 시 마지막 변이 recipe의 receipt만 authoring에 저장, 실제 높이는 bake되어 재로드 시 noise를 다시 적용하지 않는다. 실제 명령 재현은 createTerrainStroke.apply의 같은 stamp 목록과 옵션을 사용. Plateau/smooth는 기존 의미 보존.
- Dry rock pilot: 최대 64셀 영역 opt-in. 건조 암반 halo 및 보호 셀/void/cliff fan 제외. legacy face 내부의 비정규 sample 및 양쪽이 활성인 edge의 공유 sample, 방향성 있는 coherent relief, 판 단위 normal group, 35° walkability 변경 시 전체 region 진폭 감소/legacy fallback. 새 subface를 기존 builder에 넘겨 render/collision 동시 emit. profile/material/cache/revision 연결. 실증 지도는 에디터에서 별도로 생성하며 공식 지도는 건드리지 않는다.
- UI: 지형 > 올리기/내리기 > 자연 변이, 변이 설정(m/seed); 지형 > CTE-X1 암반 비교 > 비교 지도 열기 > 암반 전환. 비교 지도는 저장 가능한 별도 scratch map. 활성 profile의 resize/copy/transform은 명시적으로 해제 후 수행.
- 판단: 초기 수치(1m lab, 32셀, spacing .55m, relief .035m, 32° 방향, anisotropy 2.5, weathering .25)는 기술 후보이며 미술 수락이나 A/B 최적화 결과가 아니다.

## Gate
이 커밋은 구현 후보이며 검수 결과를 후속 커밋에 기록한다. 필수 기술 검사/공식 build/Pages 확인 전 통합 금지. 
