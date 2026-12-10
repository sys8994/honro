# HONRO ENV-A2 R2 — 전체 애셋 저작 및 기술 검수 결과

2026-12-10. 기존 R2 잔여 작업의 결과. **34종 GLB 및 3종 CTE 구조물 저작·기술 검증 완료. 사용자 미술 수락은 별도.** 발행 여부는 master의 실제 Pages 성공 및 공개 검사 결과를 확인한다.

## 1. 작업 범위 및 판정

- 기존 master `6d65d6c`, R2 작업 기준 `df6c323`. 병행 HCE 작업이 반영된 `4496fe4` master를 비파괴 통합. 기존 브랜치 `work/env-a2-r2-art-reset-20261210` 유지.
- 기존 ENV-A2의 P1–P3 기능을 미술 승인으로 대체하지 않는다. [아트 바이블](ART_BIBLE_ACT2.md) 정본에 따라 전체 37항목 재검토 및 개선. [카탈로그](ACT2_3D_ASSET_CATALOG.ko.md)에 모든 개별 ID, 치수, 부착, 물리·기능 계약 및 판정·근거 기록.
- 재제작 완료 17, 개선 완료 20(기존 낙석·균류 2, 전문 시설/랜드마크 15, CTE 교량/발판 3), 변경 없이 기존 애셋 재사용 0. 이 분류는 저작 범위이며 사용자 미술 승인 문구가 아니다.
- 잠운사: 기단과 중앙 디딤돌, 측면 판재·목구조·기와 단면. 석불: 얼굴·눈꺼풀·입술·옷주름의 부조 깊이 및 명암. 묵종: 기존 형상·공동 내부·두 상태 유지, 연꽃 당좌·유두 주변 주조 문양과 공간별 산화 청동. 석문·수문·수차·인양장치·채석 시설의 형상·재질 및 접합 표면 개선. 두 목조 구조물과 석교는 실제 CTE 지지면과 충돌을 유지한 재질·외형 개선.

## 2. 실제 생성물

- [최종 생성 커밋](https://github.com/sys8994/honro/commit/c736efb7b14be647afe5ce7f0874ec324650b8fa) — 34종 GLB, 합계 58,271,012 bytes, 기존 경로의 렌더 썸네일 및 3종 구조물 외형.
- [생성 인벤토리](../../../experiments/environment-3d/scripts/cave-r2-inventory.json): 모델 ID, 삼각형 수, 사용 재질, 파트·pivot 및 SHA-256.
- [제작 원천](../../../experiments/environment-3d/scripts/env-a2-r2-finish.mjs), [재생성 진입점](../../../experiments/environment-3d/scripts/env-a2-final.mjs). 12종의 공유 512×512 base color·normal·metallic-roughness, 실제 사용 map을 GLB에 내장. 96px 자체 노이즈 재질을 대체했다.
- 기존 1막 CC0 Rock 01, Brown Mud Rocks 01, Ground037, 자체 atlas와 목재 원천 재사용. Poly Haven Rough Wood, Metal Plate 02, Book Pattern의 실제 사진 기반 채널 추가. [출처 및 원본/가공 SHA-256](../../../experiments/environment-3d/assets/textures/cave-r2-sources/sources.json).
- 신규 런타임 에디터 API, 엔진, 물리 카탈로그, 캠페인 원천 변경 없음. 기존 CI와 브라우저를 사용. 코드 기반 형상 저작이며 수작업 Blender 스컬프팅 결과가 아니다.

## 3. 실행 및 오류 수정

| 실행 | 실제 결과 |
|---|---|
| [48558554362](https://github.com/sys8994/honro/actions/runs/48558554362) | 34 GLB / 3 구조물 실제 PBR 렌더, 15/15 및 공식 빌드, 편집·저장·재열기·F5 성공. 첫 시각 검수 결과 묵종의 균일 녹색, 공동 암부, 암체·전각 등 개선점 발견. |
| [48560828518](https://github.com/sys8994/honro/actions/runs/48560828518) | 14/15. 추가 지형 저작에서 CTE-X3 보호 경계 검사 실패. 기준 경계를 복원하며 테스트 완화하지 않음. |
| [48561687836](https://github.com/sys8994/honro/actions/runs/48561687836) | 최종 15/15, typecheck, 공식 빌드와 공개 원천 보존 검사, 혼합 표본·실제 페인트·undo/redo·HMAP export/reopen·F5, 34종 GLB 및 3종 구조물 실제 WebGL PBR 렌더, 6개 대표 장면 캡처, JS/shader/대상 HTTP 오류 없음. 생성물 커밋 성공. |

공식 검사에서 기존 1막 CTE 원천·발행 패킷·doodads.json·env-a2-part-contracts.json은 원 기준과 byte 수준 변경 없음. 34종 GLB 각각의 독립 렌더·카탈로그 썸네일은 512×512 실제 Three.js PBR 캡처에서 생성. 3종 구조물과 대표 장면은 2105×1360px 실제 에디터 렌더.

## 4. 실제 시각 검수

- [첫 전체 렌더 증거 ZIP](https://github.com/sys8994/honro/actions/runs/48558554362/artifacts/16412986572)
- [최종 전체 렌더 증거 ZIP](https://github.com/sys8994/honro/actions/runs/48561687836/artifacts/16411619822) — 21,848,090 bytes. 34개 개별 모델, 3개 모음판, 6개 대표 장면 및 3개 구조물.

| 장면 | 시각 관찰 |
|---|---|
| 동굴 입구 | 실제 열린 암굴 모형·민가·습윤 재질 확인. 표본의 입구는 독립 배치이며 완성된 암벽 접합/입구 연출은 아님. |
| 자연 공동 | 실제 천장·계단·벽등의 형태와 조명 확인. 암부 및 큰 직선 면은 표본의 제한으로 남음. |
| 지하수 | 첫 실행에서 수문·청회색 수면·석주 확인. 최종 실행 구도는 묵종 지지목에 가려져 공개 재검수용 카메라를 첫 실행 구도로 복원. |
| 암단 마을 | 첫 실행에서 두 민가의 형태·바닥·생활등 확인. 최종 실행 구도는 석불에 가려져 공개 재검수용 카메라를 첫 실행 구도로 복원. |
| 잠운사·석불 | 전각 및 부조를 실제 조명 아래 확인. 기본 저폴리 실루엣과 석불 표정의 미세 조형은 여전히 사용자 미술 수락 대상. |
| 묵종·심연 | 이전 균일 녹색에서 청동색 및 산화 표현으로 개선, 매달린 종과 인양틀 및 교량 확인. 암홍 심연의 최종 캠페인 연출은 이 표본 검수 범위 밖. |

대표 HMAP은 자산 배치·기능 검수 표본이며 완성된 2막 캠페인 지도나 독립 시네마틱 씬이 아니다. 기초형/정형 지형의 흔적, 암부와 실제 맵에 맞춘 미술 배치는 사용자가 실기에서 판단해야 한다. 실제 그림을 직접 확인했으며 기술 통과를 미술 취향의 합격으로 선언하지 않는다. 최종 검사 환경은 Chromium/SwiftShader로 실제 사용자 장치의 GPU/FPS는 측정하지 않았다.

## 5. 발행

최종 생성 커밋은 병행 master를 포함한다. 공식 빌드 통과 후 master 비강제 통합 및 Pages 공개 에디터 검증을 실시한다. 발행 근거는 실제 master 커밋과 [Actions 실행](https://github.com/sys8994/honro/actions)에서 확인한다. 사용자 검수: [기존 CTE 맵에디터](https://sys8994.github.io/honro/topview/editor/) → 테스트 → ENV-A2 산지·동굴 환경 애셋; 장식물/구조물의 기존 동굴 팔레트.
