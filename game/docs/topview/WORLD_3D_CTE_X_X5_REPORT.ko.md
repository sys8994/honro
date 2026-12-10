# CTE-X X5 — 미술 및 맵에디터 생산 도구 결과

- 기준 master: `312c520175b81edfdfbe92b3357bcb8f5a180a27`
- 작업 브랜치: `work/cte-x5-art-editor-20261210`
- **최종 대표 기술 Gate PASS(60/60), 실제 GUI 저작 PASS, runtime-only build PASS. 사용자 미술·조작 수락 대상.** master/Pages/공개 에디터 결과는 발행 CI에서 별도 판정한다.
- 검증 코드 [359584c2](https://github.com/sys8994/honro/commit/359584c25dafec9060ee86b037bd883242d63238), 검증 런타임 [3391fb24](https://github.com/sys8994/honro/commit/3391fb24807cd2680861ad0e63bdc3f8ee9158df), [최종 CI 48470693289](https://github.com/sys8994/honro/actions/runs/48470693289). 1차 후보 [CI 48469904788](https://github.com/sys8994/honro/actions/runs/48469904788)는 이후 보완 전의 증거다.

## 1. 구현 및 사용법
기존 CTE compiler, HPX, Height Map, local 3D Sculpt를 유지했다. 공식 캠페인 지도 원천 및 패킷은 변경하지 않았다. 프리셋과 스테이지는 분리한다. 독립 프리셋의 게임플레이·도약·AI 경로·전투·클리어 검수는 추가하지 않았다.

| 분야 | 구현 및 사용자 조작 |
|---|---|
| 일반 지형 | 새 지도 → 일반 → 프리셋/자동 생성. 신규 artVersion 2에서 큰 지형 덩어리, 비대칭 능선 가지 및 미세 굴곡 감소. 이전 recipe는 기존 math 유지. |
| 공동·부유 | 새 지도 → 공동/부유 → 프리셋. 높이·자연 변이, 필요한 경우 밀도, 미리보기. 큰 파쇄면, 공동 폭·높이 변화, 석주 면군, 부유 지형의 비대칭 상하 실루엣. 빈 공간은 무관한 입력 숨김. |
| 공통 Surface Profile | 화강암 면군·수직 절리·판상 풍화암. v2 directional piecewise field, Height Map·3D region·독립 body에 실제 geometry 적용. v1 recipe 유지. |
| Height Map 암반 | 선택 모드에서 작은 건조 암반 영역을 지정 → 암반 표면 선택. 기존 표면으로 제거. 고급 설정의 방향·풍화·절리 간격은 필요 시만 표시. |
| Sculpt | 기존 지형 팔레트 → 자유 3D 조형. 밀기/당기기/다듬기/암반 표면/영역/지형체 선택. 필요한 입력만 표시. 암반 표면 도구에서 profile 선택 후 지형체/region 클릭. 관통 허용은 명시적. 단면/공동 내부 보기와 조작법 접기. |
| 지형체 변환 | 선택 모드 → 화면에서 실제 지형체 선택. XY 드래그, 기존 회전/크기 핸들, 기존 속성 패널의 정밀 XYZ·회전·크기. 복사/붙여넣기/복제/삭제. 기존 메뉴 회전·지도 크기 연결. 전용 ID 선택 Dialog 제거. 복제는 기본 상방 오프셋 후 이동하는 정책. |
| 편집 일관성 | 활성 Sculpt 브러시 반경과 [ / ] 및 도구막대 크기 연동. 기존 Undo/Redo 및 저장 유지. 실증 지도는 기존 테스트 메뉴로 이관. |

UI의 기본 Sculpt 설정 수(고급 설정, 별도 보기 제외, 코드 기준)는 기존 12개 → 밀기/당기기 5, 다듬기 3, 암반 2, 지형체 생성 4, 영역 생성 2. 새 지도는 기존 Dialog 재사용. 격자·seed는 고급 설정. 새 툴바·범용 Gizmo·엔진 추가 없음.

## 2. 최종 기술 검수
[최종 기술 CI](https://github.com/sys8994/honro/actions/runs/48470693289) 원본 로그:
- X5 및 X4 기하/recipe 16/16 PASS, 영향 기술 회귀 44/44 PASS.
- 대표 GUI: 일반 능선 생성, 실제 높이 조형, 암반 적용/해제, 부유 지형 생성/실제 선택/속성 변환/복제, Undo/Redo, 활성 도구별 설정 및 크기 키, 내보내기/재열기, 공동 내부 보기 PASS.
- 결정론, 저장 roundtrip, GUI/MapPlan 공통 recipe, 독립 지형체의 경계 manifold/winding 및 실제 렌더/충돌 삼각형 키 일치. 3종 body profile 차이 및 제거, Height Map 기존 기하 복원. 건조 혼합 지도에서 배치 없는 body 독립 변환 검증.
- 공식 캠페인 경로 diff 0, runtime-only 빌드 전후 SHA256 목록 동일. 실제 성공 X4 Pages [48450404638](https://github.com/sys8994/honro/actions/runs/48450404638), 2026-12-10T01:45:39Z 발행 그래프를 등록 후 보존. 검증 생성물만 격리 브랜치에 저장.

### 대표 성능
CI Node, 100×100m, seed 1701. 동일 실행의 X4/X5:
| 프리셋 | X4 triangles | X5 triangles | X4 compile ms | X5 compile ms | X5 packet bytes |
|---|---:|---:|---:|---:|---:|
| 거대 공동 | 40496 | 41272 | 505 | 588 | 13263746 |
| 석주 공동 | 42344 | 41608 | 428 | 511 | 13370312 |
| 중심 부유섬 | 19744 | 20292 | 204 | 137 | 6880660 |
| 다층 부유섬 | 42604 | 43608 | 341 | 383 | 16378489 |

기존 X4 대표 brush 회귀 preview 227ms, commit compile 331ms, load compile 273ms. X5 신규 macro profile의 별도 연속 드래그 지연 및 peak heap은 미측정. 대형 메시 고밀도화는 하지 않았다. 단일 CI 측정으로 하드웨어 실기 성능 개선을 단정하지 않는다.

## 3. 한계 및 사용자 수락
- Height Map profile은 기존 dry-rock 64셀 제한 및 보호 조건 유지. v2 프리셋에는 도약/보행 가능성 제약을 부과하지 않으며 v1의 legacy 보호 규칙은 호환을 위해 유지한다. 3D 실제 형상 변위는 구현했으나 넓은 면군의 전용 normal 그룹 미술 효과 및 형상 아름다움은 사용자 확인 대상.
- 대형 macro의 전체 고밀도 refinement, 모든 Boolean 및 복합 변환을 추가하지 않았다. 샘플 이하 얇은 형상과 경계·수계·배치·보호 영역 결합은 안전하게 거부한다. 건조 혼합 지도에서도 지원 범위는 독립 body에 한한다. XY drag는 기존 핸들/윤곽으로 확인 후 commit 시 실제 mesh 재계산; 전역 실시간 gizmo mesh 재계산은 하지 않는다.
- 신규 일반 지형은 기존 generator의 artVersion 2 변형이며 고유 암설·장식 자동 배치나 재질/셰이더 대규모 교체는 하지 않았다.
- 로컬 Git clone DNS 실패 때문에 원격 격리 CI로 검수했다. 미술 화면 직접 비교와 native GPU 실제 조작감은 확인하지 못했다. GUI 검수는 대표 소프트웨어 브라우저이다. 개별 3D profile의 전체 GUI 적용/해제 조합 및 모든 변환 핸들의 드래그는 전수 검사하지 않았다.
- X4 공개 검수에서 기존 HCE debug panel 진입 실패 [48450407360](https://github.com/sys8994/honro/actions/runs/48450407360)가 존재한다. X5 공개 검수는 기존 workflow의 X5 발행 조건에만 에디터 조작을 연결하고 관련 없는 HCE 검사를 제외한다. HCE 결함을 수정했다고 주장하지 않는다.

## 4. 발행과 종료
기술 Gate 및 빌드 성공을 근거로 master 최신 상태를 다시 대조하여 비강제 통합한다. Pages 성공 및 공개 에디터 대표 조작 검증 결과는 실제 CI의 성공 상태로만 판정한다. 공개 진입: https://sys8994.github.io/honro/topview/editor/ . 사용자의 미술·조작감 확인 이후 승인/보완을 결정한다. X5 이후 임의 중력/동적 지형/다층 수계/후속 실제 장 제작을 자동으로 확대하지 않는다.
