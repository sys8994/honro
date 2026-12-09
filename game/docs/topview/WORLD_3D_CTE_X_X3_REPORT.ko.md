# CTE-X X3 — 일반 정적 3D 지형 및 게임 통합 (진행 기록)
- 2026-12-09 KST. 상태: **부분 구현 / 전체 기술 Gate 미통과(미실행 포함) / master 및 Pages 미반영**.
- 기준 원격 master `3321266f2e2ddcdf8180eaa316f11451e8183356`.
- 작업: `work/cte-x3-game-integration-20261209`. 첫 코드 commit `70aed9bf5f2d7c175d3742c4f303649da884ea5c`.
- [실행계획](WORLD_3D_CTE_X_X3_EXECUTION.ko.md), [X2 기준](WORLD_3D_CTE_X_X2_REPORT.ko.md).

## 실제 변경
- 기존 world3d collision에 실제 삼각형 기반 supportSpans 추가. 같은 XY에 같은 Body의 다층 floor, ceiling, clearance를 열거. solidAt을 이용해 묻힌 상향면 제외. 순번은 XY/revision 로컬이며 영속 ID가 아니다.
- terrainBody 보행은 이전의 최고면/0.32m ceiling 단독 선택 대신 실제 근접 층 및 35° 기울기 기반으로 제한. A* key는 column-local span을 포함. 명시된 지형층 목표의 높이를 검사해 같은 surfaceId를 성공으로 오인하지 않음.
- 실제 body의 footprint 및 closed geometry clearance 사용. 기존 heightmap의 투영된 void/cliff 판정이 다른 층을 차단하지 않도록 함. 기존 dry map 제약을 유지; water/bridge와 일반 Boolean 접합은 미구현.
- 배치 anchor/다각형 foundation 샘플을 지정된 body 층과 연속 support에서 선택하도록 조정. 기존 heightmap 경로 유지. 저장/복원 전체 계약, AI/HPX 소비자 마이그레이션은 미완료.

## 검수
- connector로 읽은 변경 직후 collision/movement 두 실제 모듈을 V8에서 실행한 집중 fixture 2/2 PASS. Node module export/test harness만 V8 실행용으로 치환. 동일 XY 같은 body 지지층 z=1,5m / 하층 ceiling z=4m; solid/free, 실제 sweep hit, void 위 footprint, 양 층 수평 보행, 상하층 직접/제한 route 차단 확인. 이는 실제 CTE compiler/HPX/브라우저 E2E가 아니다.
- 실제 X2 CTE packet 및 serialize/reopen/배치 회귀 assertion을 추가했으나 이 기록 작성 시점 실행되지 않았다. 별도 branch-only CI 결과가 필요하다.
- 환경: local `git ls-remote`에서 github.com DNS 실패, 로컬 전체 repo 없음. GitHub API로 격리 브랜치와 commit을 생성. Node CLI 전체 repo 검사, 실제 공개 에디터, runtime-only 빌드 미검증.
- 사용자 기준 X2 성공은 X3 성공 증거가 아니다. 기존 HPX receipt/Sodan clip 실패는 이번 세션 재측정하지 않았다.

## 필수 Gate 상태
| 범위 | 상태 |
|---|---|
| A 공통 geometry/Height Map 국소 Boolean 및 seam, 보호 영역 | 미착수; X2 중첩/제한 그대로 |
| B 다층 support/footprint/route/placement | 부분 구현, 집중 fixture PASS; revision/cache/실제 HPX 및 save/restore 미검증 |
| C HPX/AI/전투/실제 도약·착지/사망체/탄도 | 미검증 |
| D 공용 전술 cutaway/visual picking/LOS | 미착수 |
| E 단면/층 편집, profile, smooth/workplane/CLI E2E | 미착수 |
| 세 독립 검수 지도 및 에디터 F5 | 미제작 (집중 fixture와 X2 기존 지도만) |
| X4 확장성·thin shell·compile/brush/route/HPX 비용 | 미측정. 샘플/연산/body 한도 상향 없음 |
| runtime-only build / master / Pages / 공개 에디터 | 미실행, 통합 금지 |

### 남은 구조적 위험
- column-local ordinal은 층의 생성/소멸 및 수정 이후 고정 ID가 아니다. 저장에서는 XYZ+revision 및 재확인 가능한 support 계약이 필요하다. 겹치거나 접합된 다른 body의 일반 전이 및 seam은 아직 해결되지 않았다.
- footprint 샘플/높이 기반 continuation은 정확한 topology 연결 증명을 대체하지 않는다. 경사/경계/좁은 통로/얇은 shell에 대한 보수적 실패 검증 필요. 0.025m continuation tolerance는 현재 실험값이며 실제 fixture와 HPX 기준으로 확정해야 한다.
- supportSpans의 column sorting 및 solidAt 반복의 비용은 실제 대표 CTE/HPX에서 측정 필요. 필요 시 revision-local cache/dirty region. legacy 경로에는 열거 비용을 추가하지 않음.
- master 및 공개 배포는 하지 않는다. X4/X5 미착수. 공식 캠페인 source/packet 수정하지 않았다.
