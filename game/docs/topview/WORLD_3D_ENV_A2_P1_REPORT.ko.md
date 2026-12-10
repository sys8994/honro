# WORLD_3D_ENV_A2 P1 — Open Library & Cave Terrain
- 기준 master: `52c5d826fd1f7904bf1b7429a22a970e97842456`
- 격리 브랜치: `work/env-a2-p1-20261210`
- 코드: `3a381b8f` 지역 메타데이터·profile, `1b283c93` 시각 재질·공통 CTE 경로, 후속 대표 표본 및 검수.
- 상태: **기술 Gate PASS(50/50), 대표 GUI/F5 PASS, runtime-only build PASS.** 검증 커밋 `fe5c7ada536097147d8f2fd856a1ffc9b35d8743`, [실행 48487741679](https://github.com/sys8994/honro/actions/runs/48487741679), [원본 job](https://github.com/sys8994/honro/actions/runs/48487741679/job/148950765174). master 통합 및 Pages 발행 성공(`57353c9`), 공개 배포 파일 187개 일치 확인. 공용 공개 브라우저 검수는 HTTP 503으로 중단되어 공개 편집기 조작까지는 미검증(§5).

## 1. 실제 구현
doodads.json 기존 ID 52개에 common/mountain/cave/village/temple 다중 태그 추가. 기존 ID·모델 경로·물리·부착/지원 속성 유지. 기존 팔레트 검색 및 분류/즐겨찾기와 독립 지역 필터(기본 전체)를 연결. 필터는 배치·선택·삭제·물리 조건을 제한하지 않는다. 신규 독립 엔진 없음.

| ID | 기본 물리 지표 | 원천 | tint (linear multiplier) | normal | rough multiplier | tile rate |
|---|---|---|---|---:|---:|---:|
| limestone-dry | rock | 기존 granite PBR | 1.18/1.12/.96 | .32 | .98 | .72 |
| rock-wet | rock | 기존 granite PBR | .46/.57/.57 | .43 | .39 | .85 |
| cave-sediment | dirt | 기존 track PBR | .91/.73/.54 | .29 | .95 | .84 |
| slate-weathered | path | 기존 granite PBR | .67/.75/.79 | .55 | .83 | 1.22 |

새 PBR 바이너리 없이 공유 color/normal/roughness 텍스처를 사용한 실제 shader 재질 프리셋. 기존 8방향 혼합과 wet-bank 경계 처리 재사용. 물리 재질과 시각 재질은 분리하고 자동으로 적절한 물리 지표를 선택한다. HMAP에는 선택적인 terrain.visualMaterials(cell index→ID), body/region에는 선택적인 visualMaterial(rock 계열)만 저장. 이전 HMAP 필드 및 기존 CTE revision payload는 변경하지 않는다. 암반 지형체는 기존 cliff 텍스처, 색/거칠기와 면별 UV를 활용한다. 경사진 heightmap은 기존 steep 배치와 암반 응답을 재사용한다. 사용자가 파라미터를 직접 조절할 필요 없음.
- limestone-karst: X5 v2의 용식 홈/완만한 포켓, 방향 24°, anisotropy 2, 절리 1.8m, 풍화 .78.
- flowstone-eroded: 중력축을 따른 둥근 유석 리브, 방향 12°, anisotropy 3, 절리 1.5m, 풍화 .85.
- 파쇄암은 granite-fractured, 판상 암층은 layered-weathered 기존 profile 활용. Height Map은 기존 64셀·건조암반 보호, body/region은 공용 SDF/HPX 형상 경로를 유지. X5의 body step 기본값 및 seed를 사용한다.

## 2. 편집 경로·표본
기존 지형 팔레트에서 재질 선택 및 칠하기/채우기/일괄 바꾸기, 미니맵/채취. 기존 자유 3D 조형→재질→body/region 클릭. 암반 표면→profile 선택. 시각 재질만 변경해도 컴파일 경로의 재생성은 가능하지만 형상 좌표는 동일하며 물성 동일 재질에 한해 기존 물리 revision을 유지한다. 기존 복사·회전·크기 맞춤·Undo/Redo에 sparse field를 연결. 새 조형 영역을 만들 때 non-rock override를 조용히 유실하지 않고 거부한다. 기존 명시적 절벽과 복합 지형 부분 MapPlan 재생성은 신규 시각 필드 전수 지원 대상이 아니며, 부분 재생성은 데이터 유실 방지를 위해 명시적으로 거부한다.
기존 테스트 메뉴 → ENV-A2 산지·동굴 재질 비교: X3 공동 실증 recipe를 재사용하고 외곽 높이맵을 확장하여 네 재질, 용식 profile, 기존 소나무·석등, 아군 및 적을 배치. 공식 캠페인이 아니다.

## 3. 검수 및 제한
로컬 git 원격 연결은 DNS 실패. GitHub Git object API로 격리 브랜치에 실제 소스 커밋. 첫 커밋 시 기존 52개 항목의 태그를 제외한 모든 JSON 값 동일함을 비교했다. Node 5개 집중 테스트, X5/X1 및 editor/volume 관련 회귀, campaign 보호, runtime-only build, 대표 GUI 저장·재열기·F5 1회용 원격 Gate를 구성했다. 원본 CI 로그에서 Node 집중 5/5, 기존 대표 회귀 45/45, 전체 50/50 PASS(실패 0, skip 0, 11.35s). JS 문법/의존성 및 캠페인 source/packet diff 0. 런타임 빌드 전후 공식 캠페인 SHA256 목록 동일. 대표 브라우저의 재질 칠하기·Undo/Redo·HMAP export/reopen·실제 F5 ready·수집된 shader/page 오류 없음 PASS. 새로운 마스터 통합에 필요한 활성 생성물 차이는 없었다. 빌드의 Git diff는 기존 보존 기한 경과 파일 5개 삭제 및 native.json의 과거 그래프 336줄 삭제만 발생했으므로 P1과 무관한 만료 정리는 이번 통합에 반영하지 않는다. 직접 육안 미술 평가 및 native GPU 성능은 별도 사용자 수락 대상이다.
- 기존 PBR을 변주하는 접근이므로 독립 석회암/판석 원천 텍스처를 만들지 않았다. 나머지 후보 이끼 암반은 기존 rock/식생의 혼용, 인공 절삭 암반은 rock+기존 수직 절리, 석회질 침전층은 limestone-dry+flowstone-eroded, 지하 하상은 기존 수계/rock-wet로 우선 표현한다. 추가 전용 PBR은 실제 저작 시 부족함이 확인될 때만 제작한다. 실제 카메라에서 재질의 가독성과 미술 수락 필요.
- 지형체는 rock 계열 두 재질 우선, 퇴적토 및 판석은 높이맵에 사용. 별도 cliff edge 표면, 지역 Look/환경 영역, 물, Abyss, 신규 object, 공식 2막 장 저작은 포함하지 않는다. 부분 MapPlan 재생성은 안전 거부 상태.
- native GPU 성능, 메모리, 모든 보호/경계 조합, 공식 캠페인 공개 플레이는 미검증. Pages 발행 및 공개 파일 일치는 확인했다. 공개 브라우저 조작은 §5 참조.

## 4. P2 인계
P1 수락 후 기존 카탈로그·지역 태그를 그대로 재사용하고 동굴 오브젝트 및 일상 공간·국소 환경 연출을 P2에서 진행. 신규 지역 엔진이나 에디터는 만들지 않는다. P2/P3 및 공식 스테이지 제작은 이 브랜치에서 착수하지 않았다.

## 5. 최종 통합 및 발행
- 2026-12-10: 최신 master와 비교하여 behind 0, ahead 4 확인 후 비강제 fast-forward 통합. 통합·발행 소스 `57353c91483182401335e6d31a401c1a90cdc993`. 병행 HCE-R5/X4/X5 브랜치를 변경하지 않았다.
- [Pages 실행 48488149372](https://github.com/sys8994/honro/actions/runs/48488149372): build/deploy 모두 SUCCESS. [deploy 원본 job](https://github.com/sys8994/honro/actions/runs/48488149372/job/148952680432)에서 정확한 소스 SHA와 06:33:52 UTC 발행 성공 확인.
- [공용 공개 검수 48488152220](https://github.com/sys8994/honro/actions/runs/48488152220): 전후 attestation 모두 SUCCESS, deployment 8433142195, 공개 경로 187개가 해당 SHA와 일치. 타이틀 DSS ready, 메뉴/background-ready까지 진행했으나 HCE 공개 진입 단계에서 `topview/src/rest-targets.mjs` HTTP 503 및 AssertionError 발생. 해당 파일은 P1 변경 대상이 아니며 실패 원인은 추가 확정하지 않았다. 후속 공개 CTE 조작 검사는 SKIPPED. P1 격리 실제 GUI/F5 Gate PASS와 별개로 기록한다. 로컬 DNS 제한으로 공개 URL 직접 브라우징 검수는 불가했다.
- 공개 맵에디터: https://sys8994.github.io/honro/topview/editor/ — 테스트 → ENV-A2 산지·동굴 재질 비교. 본 최종 보고 추가 커밋은 문서만 수정하며 발행 소스의 런타임 코드를 변경하지 않는다.
