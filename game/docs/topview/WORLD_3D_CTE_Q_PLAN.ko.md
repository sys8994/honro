# HONRO CTE-Q — 곡률 기반 연속 지형 품질 및 물리 표면 개선

> **2026-12-05 최신 사용자 제보:** 정식 HPX-R 배포 후 01 다리 인근 경사면에서 지표 관통·심연 추락사가 발생했다. [HPX-R2 §13 R2-01](WORLD_3D_HPX_PLAN.ko.md#13-hpx-r2--지표-관통-긴급-수정-및-조작밸런스사망-방향-보완)과 아래 §8을 P0 Critical로 적용. 기존 CTE-Q 품질/구조물/실체 장식물 구현은 유지하고 실제 collision 오류를 수정한다. 기존 §7 및 첫 브랜치 설명은 구현 이력이다.

> **2026-12-05 후속 사용자 결정:** 기존 Q1~3 구현을 계승하고 [HPX-R §12](WORLD_3D_HPX_PLAN.ko.md#12-hpx-r--독립-검토-후-p0p1-전부-보완-2026-12-05-사용자-승인)와 아래 **§7**을 함께 완료한다. 나무·바위 등 실체 장식물은 이제 지형과 같은 이동 및 포격 충돌 대상이다. 이전 PERF-VEG의 pine projectile=false 유지 규칙과 상충하는 경우 본 결정이 우선한다. 첫 작업 브랜치는 미병합이며 실제 성과를 보존하여 보완한다.

2026-12-05 KST · 최초 설계 및 후속 보완 실행 정본. [CTE 총괄](WORLD_3D_CTE_PLAN.ko.md) · [MAP-DRAFT](WORLD_3D_MAP_DRAFT_PLAN.ko.md) · [HPX 통합 물리](WORLD_3D_HPX_PLAN.ko.md) · [HPX 물성 v1](WORLD_3D_HPX_PARAMETERS_V1.ko.md).
CTE-Q → HPX-1 → HPX-2 → HPX-3 순서로 한 위임에서 진행한다. 이 문서는 지형 해상도/형상/물리 표면 계약의 최신 정본이며 기존 CTE 저작·수계·저장·지도 의미와 PERF-VEG/CAM/ENTRY/CHAR 병행 작업을 보호한다.

## 1. 목적과 현행 코드 근거

- 사용자가 반려한 현재 지형의 삼각형 면별 명암, 각진 사면/능선과 인공적인 격자 인상을 제거한다. 한국 산수형의 자연스러운 연속 형상, 의도된 절벽의 명확한 단절, 실제 포격/발 접지/충돌 일치가 목표다. 단순 텍스처 보정, 전체 평탄화, 폴리곤 증량 자체는 목표가 아니다.
- 1막 master 원천 topview/editable/cte/act1-*/final.hmap.json 표본: 01 130×103, 0.8m, 26,780 지표 tris; 02 88×110, 1m, 19,360; 03 155×95, .8m, 29,450; 05 100×99, 1m, 19,800; 08 152×104, 1m, 31,616; 10 140×112, 1m, 31,360. 구판 HTE 1.5m Major 높이/1.6m 샘플과 혼동 금지. 원천 조회값이며 실제 Pages GPU 측정 아님.
- topview/src/cte/map.mjs cteTerrainTopology는 cliffEdges/splitVertices를 connected height fan으로 관리한다. cteWaterGeometry는 각 활성 셀에 동일 대각선 삼각형 2개, builder.emitTriangle은 정점을 재질별 triangle soup로 기록한다.
- topview/src/cte/terrain-finish.mjs는 기존 표면의 ground/steep 및 material paint를 구성하지만 공통 정점 법선을 생성하지 않는다. world3d-terrain.mjs geometryFor는 non-indexed BufferGeometry에 computeVertexNormals()를 호출한다. Three.js에서 이는 삼각형마다 독립 면 법선을 주므로 주원인 후보가 명확하다. 실제 지형 형상도 선형 면의 연결에 한정. 동일 패킷을 고정한 A/B로 각각의 영향 확인.
- world3d-collision.mjs는 정적 삼각형 4m bucket, support/sweep; cte/movement.mjs는 CONTACT_STEP=.16m와 cellMeters/2 경로 샘플. compiler는 원천 w*h≤65536, .4≤cellMeters≤8. 해상도 일괄 확대는 CPU 탐색·수계·에디터·직렬화까지 증폭한다. 저작 그리드를 그대로 두고 표면을 세분화해야 한다.
- 참고: Three.js BufferGeometry.computeVertexNormals / index (https://threejs.org/docs/pages/BufferGeometry.html), Unreal Landscape Technical Guide (https://dev.epicgames.com/documentation/en-us/unreal-engine/landscape-technical-guide-in-unreal-engine). 엔진 교체나 해당 엔진의 전 기능 도입을 뜻하지 않는다.

## 2. 확정 계약

1. **저작 그리드는 약 1m 유지**(기존 .8m/1m 원천 및 편집기 그대로). 모든 기존 지도 재저작, raw height 배열 일괄 resample, 0.2m 원천 전환 금지. 원천 높이·cliff fan·재질·void·water·structure·Location·actor/doodad anchor의 의미를 유지한다.
2. 일반 지표의 연속 구역에는 매끄러운 형상과 연결된 vertex normal을 사용한다. 절벽 양쪽 fan, void, 의도된 hard edge, 구조물은 별도 표면이다. 평탄 전투 거점, 건물 기초, 계단, 교량 끝단, 수계 유출구/shore, 퀘스트/컷씬 필수 접점의 의미와 위치를 보존한다.
3. 기본 지표의 authoritative physical surface는 렌더와 동일한 결정론적 세분 삼각면(또는 동일 표면 함수에서 정확히 유도된 표현)이다. visual-only z displacement, 별도 근사 collision heightfield, 렌더 normal을 그대로 충돌 normal로 쓰는 방식 금지. 미세 normal map은 표시 전용 허용. LOD가 있더라도 전술/충돌 표면을 바꾸지 않는다.
4. HPX에 넘기는 것은 지형의 실제 XYZ 접촉면, 재질, connected patch/fan 및 의도된 sharp edge 정보다. 접촉 연속성에 필요한 메타데이터는 최소만 추가한다. 렌더용 평활화와 물리용 접촉 연속성은 구분한다.
5. CTE-Q1에서는 표면 위치를 변경하지 않는다. Q2부터 실제 형상 변경/패킷 revision을 명시적으로 관리. 원천/packet/renderer/editor/physics 모두 한 함수/원천에서 파생. 저장 재개/이전 판본 처리 규약 준수.

## 3. CTE-Q1 — 법선/메시의 근본 수정

- 기존 geometryFor/cteTerrainFinish 흐름을 따라 ground 전체의 인접 면에서 area 또는 angle-weighted normal을 생성한다. key는 좌표만이 아니라 실제 연결 fan/patch 및 hard boundary를 고려한다. grass/path/dirt/rock 재질 경계는 자연 표면이 연결돼 있으면 동일 법선을 공유하고 절벽/void 넘어 평균하지 않는다. steep 재질 분리 시 부자연스러운 명암 seam이 없어야 한다.
- Indexed BufferGeometry로 동일 position+compatible attributes 공유. UV/terrainField 차이로 정점 중복이 필요한 경우에도 같은 connected normal을 제공. material blending/UV, wet-bank shader, shadow, cutaway, picking, editor ghost/selection을 유지한다. 절벽/구조물은 기존 crease/hard edge 정책 유지하되 화면 비교로 품질 확인.
- 변경 전후 01/03/08 동일 위치·시간대·빛·카메라(기본/근접/AIM)에서 untextured clay 및 실제 재질 비교. 삼각형 수 동일, position/충돌 동일, vertex 수/메모리 감소 확인. 일반면에 삼각형별 명암이 보이지 않는지 직접 판정. 절벽 실루엣의 날카로움은 보존.
- 기존 18m sectorGround는 주막 departure v3에 제한 적용되던 경로다. 공용 CTE로 확대할지 drawcall/cull/geometry memory 비교 후 선택. sector마다 별도 전체 attribute 복제 금지. 정적 shadow 재사용 및 PERF-VEG 배치 유지.

## 4. CTE-Q2 — 곡률 기반 표면과 표면 해상도 분리

- 자연 지표의 원천 정점 높이를 정확히 통과하는 shape-preserving bicubic/Hermite(또는 동등한 제한된 C1 보간)를 기본 후보로 한다. 공유 edge의 값과 tangent를 동일하게 계산. 유한차분 derivative를 connected fan 안에서 계산하고 극값 overshoot, 인위적 파동, 절벽 cross-fan blend를 억제한다. 절벽 끝/void의 derivative는 one-sided 또는 고정. 불연속/기초/수변/connector와 맞닿는 edge는 원래 선형 또는 보호 조건을 강제. 일반면과 보호면 사이의 연결 및 seam 검증. 단순 선형 midpoint subdivision만으로는 각진 형상 개선이 아님.
- 균일 2×2 subdivision(0.8→0.4m, 1→0.5m)부터 비교; 필요 시 4×4(0.2/0.25m) 또는 특정 곡률 높은 패치만 더 조밀하게. 기존 01은 2×2 약 107,120, 4×4 약 428,480 ground tris. 숫자는 이론량이며 목표치가 아니다. 최초 목표는 2×2에서 충분한 품질과 CPU budget. 실제 화면·발 접지에서 이익이 없는 해상도는 채택하지 않는다. adaptive tessellation은 공유 edge stitch 또는 동일 edge 분할을 보장할 수 있을 때만; 복잡한 quadtree/GPU tessellation 우선 금지.
- 동일한 subdivision 결과가 compiler의 collision/ground render/수계·bridge/props/support에 사용돼야 한다. 원천 셀/half/edge ID와 새 triangle ID를 안정적으로 연결하여 material paint, water membership/halves, cliffs, cliff attachment, pick/edit, hydrology와 기존 저장 판본을 보존. 기존 cteWaterGeometry 이름만 보고 수계에만 적용하지 않는다. 실제 수면/수심 clipping/물길 연속성과 수직 벽 geometry가 세분 표면에 맞아야 한다.
- 모든 원천 제어점·명시 cliff 높이·protected edge는 수치 오차 1mm 이하 목표; ground render/physics 접촉 표면 차이 1cm 이내(수치/표시 경계만 허용), 서로 다른 물리 표면 금지. bridge deck/ground가 XY에서 겹쳐도 동일 surfaceId 및 실제 Z를 유지. 01 주막·목교, 05 폭포와 grotto, 08 상여 동선 보호. 임의 조형 변경으로 필수 경로/포격 기믹을 훼손하지 않는다.
- 물리 충돌은 실제 세분 삼각면의 geometry와 법선을 사용. 동일 connected smooth patch 내부에서 수치적 seam으로 생성된 미세 접촉은 HPX의 지속 접촉으로 분류. contact normal manifold/footprint 연속성 또는 내부 edge 제거를 이용해 물리적 wall/edge와 구별. 큰 낙차/경사 급변을 인위적으로 제거하거나 collision sweep의 관통 방지를 무력화 금지. 지형의 convex crest에서는 물체 이탈 허용.

## 5. CTE-Q3 — 최소 필요한 탐색/성능 개선 및 편집기 통합

- 4m bucket에 모든 고해상도 triangle을 넣고 선형 검색하는 비용을 측정한다. 정규 ground patch는 XY에서 해당 cell/subcell의 정확한 삼각면 직접 조회, 장거리 sweep은 기존 broadphase 또는 cell traversal로 필요한 subcell만 조회하는 후보. cliff/deck/structure/void는 기존 공간 인덱스 유지. 3D surface 겹침과 ceiling query를 보호. 필요하면 국소 bucket 크기/packing 개선. 별도 거대 BVH 엔진 의무 아님.
- 경로 탐색 lattice는 원천 약 .4~.5m 간격 유지, physics subdivisions와 분리. HPX AI는 별도 안전성/비용 추정에 이 lattice 사용. 기존 CONTACT_STEP 및 exact edge crossing은 정확성·실측으로 조정. terrain/props/broadphase를 매 프레임 rebuild 금지. 정적 bake/load와 에디터의 변경 범위/캐시 구분.
- 원천 grid/brush UI/Undo/save/reopen은 그대로. editor와 실제 게임이 같은 표면/packet 버전을 사용하며 hover/select가 CPU 전체 재빌드를 유발하지 않게 한다. CTE1.9 compileCache 및 PERF-VEG 증분 업데이트 재사용. 설계/테스트용 별도 playable URL을 운영에 남기지 않는다.
- 기존 압축 packet의 revision/hash 및 campaign binding save 호환 규약을 따름. 전투 중 구판 저장을 몰래 다른 지형으로 투영 금지. 동일 의미로 migration 가능한 경우 명시 검증, 불가능하면 기존 정식 재도전 정책 사용(프로필/장비/진행 보존). old artifacts를 별도 공개 게임으로 배포하지 않는다.

## 6. 실행·검수·성능 기준

| 단계 | 필수 산출물 |
|---|---|
| Q1 | 기존 좌표 고정 A/B, smooth normals/indexed mesh, 절벽/재질 seam 확인 |
| Q2 | 제약 보간, 동일 물리/렌더 표면, 2×2 기본과 4×4 필요 비교, compiler·water·support·camera/picking·placement 검증 |
| Q3 | 필요한 탐색 개선·에디터 일치·패킷/저장 검증, 실제 01/03/05/08 대표 구간, HPX 접촉 계약 확정 |

- 동일 장면·해상도·카메라·동일 배우/장식/그림자 수로 CPU/GPU frame time p50/p95, draw calls/triangles/vertices, collision query/후보 수, AI route/포격 예측, packet 크기/parse/build, brush 반응을 기록. baseline→Q1→Q2 후보 비교. 하드웨어와 브라우저 명시; software renderer와 실기 GPU 구분. 초기 탐색 예산: Q1 GPU/CPU regression 없음 또는 개선, Q2 대표 frame p95 +10% 이내와 물리/경로 p95 +15% 이내 목표(동일 하드웨어). 초과하면 병목 개선/낮은 표면 밀도 선택; 미술 미달을 저밀도로 은폐 금지. 절대 FPS 미측정이면 명시. 관련 검사만 수행.
- 1장 출정/컷씬/교량, 3장 밀집 배치, 5장 수계/폭포/공간, 8장 AI/상여 대표 동작을 정상 실행. 각 stage packet compile/geometry invariants는 자동으로 한 번 검사. 전 장 반복 FPS 검사는 불필요. 기준 결과·선택/반려 이유 및 남은 한계를 WORLD_3D_CTE_Q_REPORT.ko.md에 남김. 원시 이미지/영상/로그는 AGENTS 보관 규칙에 따른다.
- HPX-1은 Q2/3 authoritative geometry와 contact metadata 계약에 의존. Q1부터 작은 순수 solver 시험은 병행 가능하되 최종 통합은 Q 완료 기준 후. 기존 CTE/MAP-DRAFT/PRODUCTION_SOP에는 새 정본 링크와 필요한 변경만 반영. 기존 사용자 위임 및 병행 브랜치 보존.

## 7. CTE-Q 후속 보완

### 7.1 실체 장식물의 물리적 지형화 (P0, 사용자 확정)

- 나무(실제 줄기, 굵은 가지), 바위, 장승, 건축·난간, 계단, 기타 눈에 보이는 단단한 실체는 지형의 일부다. actor/몬스터/시체의 걷기·점프·비행·넉백·낙하와 물리적 projectile에 모두 동일한 공간상의 solid hull을 제공한다. 고정 물체(invMass=0)이며 재질/정상 법선/충돌 위치를 반환. 나무를 별도 파괴 가능한 강체로 만드는 과업은 아니다. 반탄파/관통/빙호 등의 기존 기예별 차단·반사·투과 정책을 실제 접촉면에 적용. 순수 leaf/grass/particle/비물질 장식, 원경 배경은 일반적으로 soft/non-solid로 분류하고 단단한 형태만 막는다(모델별 명시, 거대한 수관 전체 invisible wall 금지). 목질 가지는 실제 충돌 높이까지 반영. 카메라 가림/선택/그림자 역할은 별도이며 반투명 카메라 가림이 collision을 해제하지 않는다.
- 현 코드 map.mjs:1035의 `placements.filter(p=>p.blocksProjectile)` 때문에 movement-only pine 등은 projectile sweep hull에 들어가지 않는다. hpx-world.sweepActor가 그 index만 조회하여 누락이 생긴다. 단순 actor-only patch가 아닌 자산 원천의 물리 정본/metadata와 packet compiler를 함께 정리. 기존 vegetation/prop proxy 및 base/top hull을 가능한 재사용하고 primitive capsule/cylinder/convex rings/단순 다각면으로 충분한 실제 형상 근사. 높은 폴리곤의 렌더 mesh 전체를 충돌용으로 복제하거나 별도 전역 BVH를 새로 만드는 것은 불필요. 원천 grid 약 1m와 기존 CTE-Q smooth/physical geometry 보존.
- 배치 시 최종 actual world transform(XYZ, yaw, scale, 경사 적응, cliff attachment, pine trunk height variation, model part / foundation / root / branch offset)을 proxy에 그대로 반영. 최신 `3c46d8f84` 소나무 높이 변경 및 주막 배치, PERF-VEG instance/LOD를 보호. 미세 leaf proxy/visual pick hull과 gameplay solid hull의 구분은 허용; LOD/카메라 위치/투명도에 따른 실제 solid collision 변화는 금지. actor support 후보의 solid top과 walkable/support 여부는 기존 실제 형태(나무 옆면은 지면 아님)로 명시. actor capsule/head clearance 및 projectile radius·exact sweep, 발사점이 hull 안쪽인 경우 정상 처리. 동일 authoritative shape를 movement/planner/actual/preview/editor 모두 공유. 실제 blocksMovement/blocksProjectile의 일반 solid 상충 설정을 compiler/registry에서 검출·정리, explicit effect/phase/boundary 특수 mask만 허용. 지형 조각마다 따로 hardcode 금지.
- 전 1막/허공터 및 DSS/정식 원천 등 해당 패킷 rebuild. static index를 정적 bake하고 editor는 해당 소품 변동에 국소 갱신, 저장/F5/undo/reopen에서 geometry 및 cache revision 동일. 300~500그루 기존 scene budget을 보존하고 삼각면/packet size/CPU collision hot path를 측정. 나무를 재배치/삭제하거나 밀도를 낮춰 검수 통과 금지. 동선이 실제 solid 때문에 막히는 기존 지도 문제는 국소 의미 있는 배치 개선(근거 보고)으로 해결. 01 두 교량 상하·주막 출정, 05 수계 및 08 상여/결박 기믹 등 기존 경로 보호.
- 검수: 01 대표 소나무 정면/옆/뒤, 03 밀집 식생, 경사·절벽 부착/변형 소나무, 바위·장승·건물, 낮은/높은 가지. 캐릭터의 실제 이동/넉백/점프/낙하 충돌, 몬스터 AI 경로, 나무 뒤 적에 실탄/예상 동일 차폐, 수관 위 실제 빈 공간 통과, 차폐/폭발 반경·반사/관통, HPX damage, editor pick/hull 표시를 확인. 같은 실제 오브젝트의 여러 transform에 대해 proxy-vs-visual 위치 검증. 모든 solid asset registry와 packet의 coverage 검사, no unexpected phantom collision. tree/rock/props를 명확히 대상으로 테스트. 기존 01 bridge regression 병행.

### 7.2 지형 품질/물리 정합 및 최종 검수 (P1)

- 기존 Q1~3 성과(정점 공유, 곡률 보간/적응 분할, 원천 셀+Z 범위 탐색)는 유지. 보고된 01/03/05/08의 최종 ground tris 58,928/57,087/37,149/56,869 및 실제 GPU 화면 갱신 p95 약 18ms는 기준 표본. CPU render 증가와 gzip 1.5~2배, 에디터 입력 지연 증가의 부하를 대표 실제 전투에서 함께 측정하고 필요한 병목만 수정한다.
- `terrain-surface.mjs`가 35° 보행 분류 보존 때문에 셀을 원본으로 되돌리는 정책은 저작상의 필수 동선/구조·의도적 cliff/water/건물 기초 보호와 분리한다. HPX actual physics의 마찰 기반 캐릭터별 한계를 고정 35°로 강제하지 말 것. AI 경로에서도 실제 material/grip 및 safety cost 사용. 기존 지도 보존에 필요한 국소 protected slope/route는 명시 데이터로 유지, 불필요한 35° hardcoded rollback 의존성 정리. CTE 일반 곡면에서 HPX contact continuity/normal 사용/충돌 에너지의 seam artifact 검수(R1/R3). 추가 저작 grid 축소 금지.
- 빠진 검수: 동일 장·카메라·시간대·재질의 원래 지표 및 현재 결과, 근접·AIM-3D·clay(normal 확인) 화면, 실제 걸음/경사/낙하/피격/물길/bridge support, 정식 01 출정·05 폭포 의식·08 상여 연속 미션, 편집기 height brush/undo/실제 저장/재열기/F5 및 packet revision. 사용자 요구의 자연스러운 지형/절벽 대비로 직접 판정. 기존 배치 및 Q2 성과보다 후퇴 금지. 의미 있는 필요 최소 검수만 실행하고 HPX-R9의 성능 시험과 통합. 보고서는 WORLD_3D_CTE_Q_REPORT.ko.md에 §7.1/7.2 실제 근거 및 결과/미확인 사항을 반영. master/정식 배포는 HPX-R 전체와 통합하여 마감.

## 8. HPX-R2 지표 관통·교량 주변 P0 회귀 검수

- 정식 플레이 제보가 이전 교량 정상 횡단 검수보다 우선한다. HPX 정본 §13 R2-01의 실제 소스 기반 독립 fixture는 구멍 없는 0.4m 삼각면에서도 tick 14의 접촉 보정 후 −2.50mm 침투→tick 59 −12.77m 추락을 재현했다. 실제 01 위치는 아직 미확인. 실제 원천/packet geometry의 connected fan/triangle seam/winding 및 bridgeEntrance의 진입·이탈/높이 경계를 함께 조사한다. 단순히 지도 구멍이라고 단정하지 않는다.
- 두 교량과 주변 연속 사면을 실제 packet의 support·교두보·연결 patch 기반으로 스캔한다. 상·하판, 낮은 구렁, 삼각면 경계, 경사 normal 변화, 고체 소품 인접부에서 다양한 방향의 정상 보행/정지/점프/넉백을 검증하고 최초 signed clearance 위반의 XYZ·surfaceId·triangleId·normal·TOI를 기록. 실제 일반 플레이에서도 확인. 지표 위에서 시작하여 지형 내부로 통과한 경우와 정당한 cliff/void/교량 아래 진입을 구분. 이전 pose/연결 fan/실제 기하를 근거로 재접촉, highest-support snap·허용오차 일괄 증가·가상 바닥/절벽 벽 추가 금지.
- 기존 약 1m 저작 grid, CTE-Q curve/index/normal, 렌더/물리 공통 표면, 실제 나무·바위 solid hull, 수계/절벽/교량 아래 공간 보존. 필수 geometry/source 수정이 발견된 경우만 국소 수정 및 packet 정식 재빌드/저장·에디터 회귀; 지도 재제작이나 보간 파라미터 변경으로 HPX의 solver 결함을 숨기지 않는다. 정식 01 두 교량 상판 왕복/하부 headroom 및 05 물길/08 상여 대표 회귀, 관련 전체 packet invariant 확인. 보고서에 수정 전후 fixture, 실제 탐색 범위 및 결과, 불가피한 한계를 기록하고 HPX-R2와 함께 병합·배포 검수한다.
