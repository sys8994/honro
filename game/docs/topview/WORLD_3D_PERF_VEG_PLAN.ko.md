# HONRO PERF-VEG — 환경 렌더링 최적화, 파라메트릭 에셋 및 경사 적응형 배치

## 현행 CTE·HPX 연결

일반 소나무의 세계 변형(배치·경사 적응·줄기 연장·수관과 실제 부착점)은 정식 지형, 렌더, 선택, 접지 및 고형 hull이 공유한다. 살아 있는 나무의 줄기·굵은 가지는 실제 이동과 실탄의 정적 지형으로 처리한다. 잎·원경과 카메라 가림은 렌더 분류를 따른다. 실체 장식물의 물리 규격은 [CTE](WORLD_3D_CTE_PLAN.ko.md#2-연속-표면과-지상-이동), 1막 성목과 01 배치는 [01 주막·출정](WORLD_3D_ACT1_TAVERN_DEPARTURE_V4_PLAN.ko.md)이 소유한다. 섹터·LOD·증분 편집의 비용과 원천/런타임 일치 검증은 이 문서를 따른다.

현재 씬과 F5는 `world3d-prop-batches.mjs`의 섹터·인스턴스·LOD를 공유한다. 변형 seed와 profile, 나무의 실제 기울기·고정 면을 원천에서 복원하고 동일한 ID를 시각 가림과 선택에 사용한다. 시각 cutaway의 투명화는 CTE 배우·실탄의 고체 판정을 바꾸지 않는다. 변경 시 300~500개를 대표 제작 표본, 1,000개를 스트레스 표본으로 쓰고, 편집의 국소 갱신과 표시 측정을 구분한다. 현재 구현 증거는 에디터·F5와 변형의 집중 검수이며, 다른 몬스터 전체의 최적화 및 실제 GPU에서의 프레임 수락은 아래 후속 범위다.


> **2026-12-05 최신 사용자 결정:** [CTE-Q §7](WORLD_3D_CTE_Q_PLAN.ko.md#7-cte-q-후속-보완)과 [HPX-R](WORLD_3D_HPX_PLAN.ko.md)의 실체 장식물 공통 물리/마찰 기반 운동 정책이 상충하는 과거 지침보다 우선한다. 나무 줄기·굵은 가지·바위 등은 고정 지형처럼 배우와 실체 투사체의 충돌 대상이다. 잎/풀/이펙트와 실제 solid를 구분하고 기존 인스턴싱/LOD/정적 그림자/국소 편집 최적화는 보호한다.

2026-12-03 채택, 이후 CTE-Q/HPX 결정까지 반영한 현행 규격. Step 1·2는 통합된 구현이며 Step 3는 유효한 후속 범위다. [CTE 총괄](WORLD_3D_CTE_PLAN.ko.md) · [CTE1.9](WORLD_3D_CTE19_PLAN.ko.md) · [미술 계획](WORLD_3D_ART_PLAN.ko.md) · [환경 제작 SOP](../../../experiments/environment-3d/SOP.ko.md). PERF-VEG는 CTE 지형 시스템을 다시 만드는 단계가 아니라 반복 배치되는 3D 환경 자산의 품질, 다양성 및 성능을 함께 개선하는 별도 작업이다. 이번 명세는 앞선 VEG1~11 논의를 통합하고 자동 랜덤 배치와 경사 적응·절벽 부착을 필수 범위에 추가한다. P0/P1은 우선순위이며 계획 범위에 모두 포함한다. §9는 통합된 기반과 남은 후속 범위를 구별한다. 과거 브랜치의 착수·배포 보류 지시는 현재 개발·발행 SOP를 대체하지 않는다.

## 0. 목표 및 조사 기준
- 장당 소나무 300~500그루와 다수의 바위·관목·건축물도 편집기에서 자연스럽게 드로잉할 수 있게 한다. 1,000그루는 스트레스 테스트 목표, 모든 장에 이 밀도를 강제하지 않는다. 현재 모델을 일괄 저품질화하지 않는다.
- 워크래프트 III의 경제적인 반복 식생 표현을 계승하되 한국 산지의 진지하고 어두운 미술에 맞춰 자연스러운 큰 실루엣, 고주파 구조적 재질, 절제된 색과 조명을 발전시킨다. 근경 품질은 유지 또는 향상, 일반/원거리에서 비용을 절감한다. 밀도와 다양성을 동시에 개선한다.
- 사용자가 자연물의 팔레트를 선택하고 클릭/드래그하면 크기·방위각·색조·형태 변형이 자동 결정되며, 경사면에서는 자연물 종류에 맞게 접지/성장 방향이 적응한다. 재추첨이나 기존 개체 속성에서 수정 가능. 반복적인 개별 수동 편집을 요구하지 않는다.
- 최초 비교 기준은 `e6d770e0`와 CTE1.9 `571910f0`였다. CTE1.8/1.9의 자동 수계·자유 방향 연결로·재질 경계·컴파일 캐시를 계승하며 별도 재개발하지 않는다. 아래 초기 모델/병목 조사는 당시 상태다. 현재 적용값은 §3·§9와 실제 소스/에셋을 대조한다.
- 최초 GLB 조사(역사 기준): pine-compact.glb 줄기·뿌리·가지 1,616 tris, 구형 수관 1,976 tris(현 표시 경로에서는 선택/가림용으로 보존); ART-Q2 pine-canopy-q2.glb 492 tris의 MASK 카드. 일반 소나무 표시 합계 2,108 tris, 당산나무 guardtree.glb 6,864 tris, Q2 일반 바위 129 tris. 500그루가 모두 제출되면 일반 소나무만 약 1,054,000 tris/컬러 패스(그림자 등 제외). 실제 GPU 시간은 미측정. 1막 편집용 사본의 일반 소나무 수 27/64/52/46/95/76/80/106/76/131, Doodad 총수 95/200/193/187/316/261/280/355/255/431.
- 최초 구조 조사(이후 Step 1·2에서 대응): editor/viewport.mjs updateModels()에서 한 객체 변경에도 전체 prop stamp/InstancedMesh 그룹 재구성 및 dispose, 재질/Matrix/bounds 생성; editor.mjs는 배치 중 반복 buildCtePacket/전체 placements 검증; resolveCtePlacement의 순차 전체 overlap 검사 최악 O(N²), uniqueId 및 occupied 목록 재구성; mapHistory의 entities 배열 복사/비교. world3d-props.mjs는 이미 geometry/material 인스턴싱을 사용하나 sectors=map.meta.map3?18:Infinity로 CTE 공간 분할이 비활성. 숨은 고해상도 수관의 raycast/가림도 비용 후보. 각 병목의 실제 비중은 VEG1에서 계측 후 판단.
- 기존 Three.js r179 번들에 InstancedMesh.setMorphAt, setColorAt, BufferAttribute.addUpdateRange 및 quaternion 연산이 이미 있음. world3d-actors.mjs는 cloneSkeleton + AnimationMixer 방식(정적 장식물과 다름). world3d-light.mjs 기본 정적 그림자 재사용 및 ART-SKY 수관 베이크/36-triangle 중경 군집을 유지. 새로운 엔진, 범용 ECS, 대규모 worker/절차 생성 플랫폼, 고정적 고폴리곤 모델 복제 금지.

## 1. VEG1 (P0) — 집중 프로파일링 / 기준
실제 같은 camera, viewport/DPR, 품질 옵션, 그림자, 지형/수역/캐릭터 수와 장식물 seed를 고정한 0/100/300/500/1000그루 표본. 처음 기준과 최종에서 필요한 소수 회차만. 실제 편집 드래그(단일 추가, 20~30그루 stroke, 이동/삭제/Undo), 카메라 pan/zoom/회전, F5 턴/조준, 그림자·수관 토글 비교. CPU를 placement/compile/instance update/history/minimap/picking, GPU를 draw/vertex/fragment/overdraw/shadow로 구분. renderer.info 컬러/그림자 calls·tris, CPU/GPU frame time 및 p50/p95, 실제 pointer→visible, memory/버퍼 수, 병목 캡처. GPU timer extension은 지원·disjoint 여부 기록, GPU 시간으로 CPU 제출 시간을 오인하지 않음. SwiftShader는 기능/CPU 경향만, 실제 GPU와 모바일 여부 명시. 기존 Radeon 780M 자료는 참조이지 신규 성능 확정값 아님. 60fps 데스크톱/30fps 저사양·모바일은 초기 지향점, 장치별 검증 없는 보장 금지.

## 2. VEG2/VEG3 (P0) — 편집 증분 갱신, 공간 검사
- editor의 authoritative hmap 원천, 공통 validator 및 history 유지. 자연물 add/remove/move/rotate/scale/variation 변경은 기존 terrain/water/support cache와 국소 객체 검사로 처리. 지형·수계가 안 바뀌면 해당 기하/물리 index를 다시 구축하지 않는다. 실제 projectile/movement blocking prop 변경은 해당 proxy/index 및 엄격 패킷을 정확히 갱신. stale packet으로 F5/save 금지. 지형 수정 시 dirty 영역(정점 변화 및 인접 footprint)을 기준으로 소품 접지·진단 재평가; 수계/구조물 변경은 의존성을 올바르게 invalidate.
- Persistent instance batches: asset/variant/LOD/material/sector key, ID↔slot 대응. 추가·삭제(빈 슬롯 재사용 또는 swap-remove, ID mapping 유지), matrix/color/variation attribute의 실제 changed range 갱신. capacity 초과 때만 버퍼 확장, 개별 add마다 GLB load/material clone/전체 dispose 금지. GPU 자원 ownership/refcount 또는 기존 단순 캐시 규약, 비동기 stale task 폐기. instanced morphTexture는 변경 시 필요한 texture update(부분 upload 지원을 가정하지 않음). setMorphAt가 count 기준 할당하는 r179 동작을 고려해 capacity·LOD 이동/재할당 정확성 검증. geometry/material/텍스처/variant 공유.
- Spatial Hash: 기존 XY 그리드/4m collision bucket 등 재사용 가능한 구현으로 AABB/반경/높이/기초 범위에 걸친 모든 bucket 등록, 인접 후보만 검사. 실제 narrow-phase footprint overlap 의미와 순서/ID/높이 조건 보존. 큰 물체/경계/서로 다른 높이/절벽 부착 처리. strict compiler도 동일 공간 검색으로 정확히 검증, 소량 표본에서 기존 brute-force parity. movement.mjs의 props.find 등 실제 hot path도 동일한 공간 후보를 이용할 가치가 있는지 확인. 완전히 새로운 collision 엔진 불필요.
- 드래그 중 국소 validation과 인스턴스 추가를 프레임당 묶고, 획 종료 시 정확한 최종 변경 적용/진단/미니맵/자동복구. 기존 선택·invalid draft·Undo/Redo 계약 보존. 단일 placement가 다른 수백 개의 ID/위치/재질을 반복 직렬화하지 않도록 ID index, 필요한 row diff/한 획 history 최적화. 한 획에서 30개를 찍어도 30번 전체 컴파일을 호출하지 않는다. 필요 시 terrain/objects/actors/overlays 단순 dirty flags; 사용자에게 별도 복잡한 도구 없음.
- preview ghost는 동일 자산/변형을 재사용하고 좌표/법선만 갱신. 팔레트 선택 때 작은 asset preload, 다음 후보 생성은 가볍게. picker는 보이는 group 전체 정점 레이캐스트보다 안정 ID와 공간 후보/저비용 proxy 우선. hover/카메라 이동/Location Note만으로 전체 컴파일·변형 재계산 금지. 기존 render-on-demand와 물 애니메이션 주기 보존. 편집기/실게임 공통 renderer/검증 함수를 사용하되 게임의 정적 장면 생성과 에디터의 증분 적용을 구분.

## 3. VEG4/VEG5 (P0) — Spatial Instancing / Geometry & Material LOD
- CTE에도 기존 MAP-3의 공간 sector 개념 적용, 초기 18m(12~24m 비교 가능). 동일 GLB primitive/material/LOD/공간 구역의 instancing. camera frustum 밖 배치의 과도한 GPU 제출을 줄이고 고도·변형에 맞는 보수적 batch bounds. 한 구역의 부분만 보여도 전체 batch가 제출되는 특성을 고려, 구역을 지나치게 쪼개 draw call이 더 커지지 않게. 실제 효과 부족할 때만 개별 instance cull 추가. 화면 컬링과 물리/선택/그림자 caster를 혼동하지 않는다. 카메라 밖 나무도 화면 안으로 그림자를 드리울 수 있다.
- LOD 기준은 캐릭터 거리 대신 실제 camera의 projected screen size(높이/보수적 projected bounds), 2:1·zoom·AIM-3D·컷씬·편집 orthographic/perspective 모두. 초기 CSS px 120/45/16 경계 및 viewport/품질에 따른 조정. LOD0 근경 고품질, LOD1 일반뷰, LOD2 중원거리, LOD3 impostor. hysteresis, 카메라 변경 때만 필요한 LOD 분류/이동, 짧은 dither 전환은 popping이 문제인 곳에 한정. 기존 객체 선택과 root/실루엣/크기·seed를 LOD 변경으로 바꾸지 않는다. 모든 나무를 THREE.LOD 개별 객체로 만들어 batching을 깨지 않는다.
- Material LOD: 근경 base/normal/roughness + 필요한 detail, 중거리 공유 PBR, 먼거리 간소화 재질/베이크. 실제 품질 비교 후 감소. 원경 카드는 alpha mask 및 mip, alpha coverage 보존, atlas padding, 적절한 filtering/aniso. 과도한 투명 면·양면 trunk·입자/overdraw 감소, alpha-blend sorting 대신 기존 alpha-test 우선. 동일 texture/shader program 재사용. 압축 GLB는 로딩 최적화이지 triangle 감소 아님; KTX2/Basis 등 텍스처 압축은 VRAM/대역폭 병목 근거가 있을 때만 추가. 모바일 포함 shader 비용을 계측.

## 4. VEG6 (P0) — Texture-driven 미술 및 대표 LOD 에셋
기존 pine/rock 제작 원본 및 ART-Q2 색·실루엣, 기존 한국 산수/어두운 다크 판타지 미술 방향 우선. 워3 클래식처럼 경제적인 기하, 그러나 단순하고 큰 만화 색면이 아니라 실제 소재의 결/풍화/불균일한 색·광택을 표현.
- Macro(줄기 굴곡·뿌리·굵은 가지·수관 silhouette)는 메시. Meso(수피 균열/암석 절리/잎 무리)는 normal/base/roughness 또는 필요한 일부 기하. Micro(작은 침엽/수피 요철/돌 입자)는 구조적 다중 스케일 detail texture. 무상관 백색노이즈/반짝임/지나친 채도 금지. 밝기·색·normal·roughness가 서로 일관. 기존 PBR/atlas 재사용, 미세 주파수는 mipmap으로 자연 소실. 노이즈가 아니라 자연물의 소재와 디테일이 읽혀야 한다.
- 근경 소나무는 삼각형을 굳이 낮추지 않아도 된다. 현 2,108 tris의 silhouette/접점·가지 품질을 유지 또는 높인다(예: LOD0 2,100~6,000 tris); 일반뷰 LOD1 800~1,500, LOD2 150~400, LOD3 4~24는 초기 예산/목표값으로 실제 시각 비교에 따라 조정. 무조건 decimate 비율 강제 금지. 1,616 tris 줄기/가지의 단면 분할, 보이지 않는 내부·잔가지, 수관 카드 여백/중첩을 먼저 효율화. high-poly source→low-poly bake(normal/AO/color), silhouette·UV·root 보존하는 간단한 Blender/meshoptimizer 계열 기존 제작 경로. 가까이에서 실제로 읽히는 디테일은 보존.
- 소나무 A/B 및 일반 바위 1~2종을 대표로 신규 품질/LOD/variation/경사 적응 파일럿. 바위 현 129 tris는 품질 증가도 허용. 관목/풀 등 반복 자연물에는 공통 정책 적용 가능한 경로 및 적어도 하나의 대표 샘플, 모든 특수 GLB 재제작은 이번 범위 아님. 당산나무/퀘스트·랜드마크/한옥 등은 필요 시 더 높은 budget, 자동 랜덤은 기본 off. 임의 나무 모델의 동일한 가지 위치/수관의 복제품처럼 보이지 않도록 실제 화면에서 군집 미술 평가. 기존 자산 원본과 재현 스크립트 보존.

## 5. VEG7 (P0) — Parametric Asset / GPU 친화적 변형
### 5.1 저작 계약
모델의 임의 정점을 독립 랜덤 이동시키지 않는다. 조형 단계에서 의미 있는 제어 Node/vertex group/morph를 등록한다. 예: Root(고정 접지), TrunkLower/Middle/Upper, Branch_i(부착 pivot/부모), Crown_i(해당 가지 종속), 바위의 base/주 실루엣/국소 면. 그룹 경계에 가중치, UV/normal/tangent 처리, 허용 범위 및 연결. 가지와 수관이 함께 변형되어야 하고 가지 분기점이 찢어지지 않음. 몬스터는 몸통/머리/귀/꼬리/다리 등 실제 rig/shape에 맞춰 정의.
- 작은 versioned profile(기존 asset catalog/manifest 또는 별도 단순 JSON)에는 asset/model ID, LOD/variant/공유 재질, pivot/local up, 유효 deformation axis/target/제어 그룹, min/default/max, random distribution/strength, contact group/anchor mode, slope policy, 필요 proxy/bounds. 원형 GLB 또는 제작 스크립트에 안정적인 이름/weight를 두고 profile은 의미와 연결만 정의. 범용 node graph/3D 모델 편집기·임의 스크립트 실행·모든 에셋의 리깅 강제 금지.
- Pine controls 예: trunkBendX/Y, branchSpread/Angle/Height, trunkThickness, crownWidth/Asymmetry, rootAdapt/upwardRecovery. rock controls 예: axes/aspect, silhouette bulge/face shape 및 미세 색조. 높이/전체 scale와 morph의 중복 효과는 프로필에서 제한. 기존 seed 기반 보정과 사용자가 정한 값을 합성할 때 허용 범위 밖의 부자연스러운 모양/음수 scale/접합 손상 방지.
### 5.2 런타임 방법
A. 가장 저렴한 per-instance matrix/색상(회전·비균일 scale 필요한 자산, instanceColor). B. 큰 형상 차이는 3~8개 내외의 deterministic shared variant/LOD(처음 더 적게 시험). C. 연속 변형은 동일 geometry를 유지하는 glTF morph target 및 InstancedMesh.setMorphAt 또는 작은 per-instance shader attribute + 정점 가중치/그룹 transform. 한 모델에 모든 변형 방식 동시 구현을 강제하지 않고 대표 모델에서 적절한 방법을 실측 선택. **Seed마다 geometry/material을 복제하거나 CPU에서 모든 vertex를 매 프레임 다시 계산하지 않는다.** 무한 variant cache도 금지. 드로콜은 primitive/material/LOD/sector/variant 조합만 늘어나는지 확인. 자유 연속 변형은 같은 배치 유지가 핵심. shared variants만으로 모든 연속 제어 요구를 대체하지 않는다(적어도 pine의 의미 있는 continuous deformation 필수).
- 정적 deformation은 배치/속성 수정/접지 변화 시 coefficient만 갱신. GPU에서는 필요한 vertex 계산만, no idle CPU animation. Morph delta의 position/normal, shader 변형의 normal/tangent/부모 좌표, shadow depth/distance pass 동일 실루엣. culling bounds는 모든 허용 변형·회전의 보수적 envelope, picking/occlusion proxy 일치. LOD 전환에서 같은 seed/param이 같은 큰 형태를 유지. impostor는 대표 variant의 다각도/높이 조합을 베이크하고 멀리서 세부 연속 차이는 무시할 수 있음(전환 시 외형 급변 금지). 모프 없는 LOD에 임의 full mesh 복제 금지.
- 기존 스케일/회전과 물리 역할을 보존. shape variation 기본 visual-only, root/contact 및 전술 proxy를 고정하는 허용 범위. scale 변경은 기존 footprint/충돌 계산 적용. 시각 변형이 고정 proxy 밖으로 크게 튀어나와 피격/선택을 오해하게 하는 자산은 범위 제한 또는 실제 간단 proxy 조정 규격. seed로 체력/사거리/피격량 변경 금지.

## 6. VEG8 (P0) — 자연물 자동 랜덤 배치 및 UI
**사용자 결정: 자연물 선택 후 그냥 클릭/드래그하면 크기·방위각·색·deformation이 함께 자동 결정된다.** 기존 좌측 팔레트/속성창을 이용하고 별도 대형 창/툴바 추가 금지.
- 나무, 바위, 관목, 풀 등 natural profile은 Auto Variation 기본 on. 건물·장승·제단·퀘스트·랜드마크, 고정 구조물 및 유닛은 기본 off(몬스터 파일럿에서 별도 허용). 기존 맵의 이미 배치된 객체는 variation 누락 시 기존 외형 그대로, 새 정책 소급 금지. 신규 변형은 사용자가 해당 객체에서 활성화/재추첨할 때만.
- 선택한 에셋의 왼쪽 팔레트에 접힌 '배치 설정': 자동 랜덤 on/off, 크기 최소/최대(예 0.8~1.25×, 현행 .55~1.6 등 자산 제한 준수), 방위각 random on/off(기본 0~360°, 필요시 범위), 색조 변주, 형태 변형 강도(예 25~35% 초기 기본값), 경사 적응 on/off. 고급 펼치기: 부위 선택(전체/줄기/가지/수관 등 해당 profile만), 개별 변수 범위/고정, Seed/재추첨. 현재 선택 에셋마다 default와 사용자 설정 유지(로컬 설정은 저작 편의; 확정 값은 map에 저장). 단순/일반 객체는 적용 가능한 항목만 표시. 기존 scale/rotation 및 아이콘/tooltip/keyboard UX 유지.
- Brush candidate lifecycle: 에셋 선택/재추첨 시 다음 후보의 seed 및 실제 scale, yaw, color, deformation params를 한 번 계산. hover 동안 재추첨하지 않음; 위치/접지/법선만 바뀜. 미리보기·footprint·validity·확정 배치가 동일한 candidate 값 사용. 클릭/연속 brush에서 개별 후보를 확정할 때 다음 seed 생성, 같은 방문 셀/point에 중복 생성 금지. 무효 배치 처리 정책(기존 draft 진단 포함)에 맞춰 seed를 결정적으로 소비/보존하고, rejected candidate를 무한 반복하거나 몰래 변형해 통과시키지 않음. 실패 이유 표시. 마우스 이동/프레임률/비동기 로딩 순서에 따라 동일 후보가 계속 바뀌지 않는다.
- 모든 확정 객체에 실제 scale/rotation과 variation{profile,version,seed,strength,parameters[,variant]} 등 최소 optional fields 저장. 위치/ID 순서에 의존해 reopen 시 다시 랜덤화하지 않는다. 중복 copy/paste 기본 동일 외형, 명시 재추첨만 다르게. Undo/Redo, transform/mirror/resize/stamp, AI CLI 및 F5/캠페인 런타임 동일한 profile 버전과 deterministic PRNG. 미지 필드 보존, old profile/맵 호환. auto variation off는 고정 scale/yaw/기본 형태; **slope adaptation은 독립 옵션**이며 random off가 자동 접지를 끄는 것이 아님. 좌측 범위를 바꿔도 기존 객체를 일괄 변경하지 않는다. 개별/다중 선택 속성에서 Seed 재추첨·세부 파라미터 수정, 적용 한 번=Undo 한 번.
- 추가 편집기의 효율은 VEG2/3의 persistent buffer 및 국소 placement 검사로 확보. preview도 본게임과 같은 deform/pose; seed/수치 변경이 전체 GLB rebuild를 일으키지 않도록 한다.

## 7. VEG9 (P0) — Slope-adaptive Placement / 절벽 부착
### 7.1 현재 원인 및 정책
현재 resolveCtePlacement(map.mjs)은 자연물도 movement.standIssue(...ignoreSlope=false...) 및 XY footprint/landable support 검사. movement.mjs는 MIN_NORMAL/35° 등 캐릭터 보행 규칙과 cliff touch를 제한한다. editor.rowFor는 cliff/water/void hit를 ground surfaceId로 바꾸고 snapped()로 XY cell center에 놓는다. viewport.pick은 이미 world XYZ, hit.kind, normal, triangleId, cliff id를 반환한다. sceneryTransform은 대부분 yaw only이며 shrub는 normalAt + slopeRotation 경로가 있다. 따라서 전체 엔진 변경 없이 자연물 접지 정책을 분리·확장할 수 있다. 단순히 보행 경사 상수나 모든 장식물의 ignoreSlope를 풀지 않는다.
| profile | 접지 정책 | 시각 방향 |
|---|---|---|
| 기존 upright/foundation | 건물·제단·장승·특수 구조, 기존 landable/기초 검사 | 기존 수직/정해진 방향 |
| surface-align | 바위/판석/낮은 식생 등 등록 자연물 | local up을 실제 support normal에 정렬, 그 normal 주위 yaw |
| root-normal-grow-up | 소나무 등 등록 뿌리형 자연물 | 뿌리/밑동 축은 surface normal, 줄기·주가지/수관은 높이에 따라 world up으로 회복 |
| cliff-attach | 명시 수직 절벽/허용 급경사 부착 자연물(바위·소나무 대표) | 실제 cliff face의 바깥쪽 normal 및 같은 profile 적용 |
- 기존 보행 동선/이동력·AI·포격 및 0.5m 수심 의미는 보존하되 실제 보행 한계는 최신 HPX 접지/마찰 규칙을 적용(기존 35°는 역사 판본/저작 안정성 판정에만 해당). 자연물은 별도 max slope/surface kinds/material/contact tolerance profile(연속 사면 0~70/80° 및 등록 cliff face 90°까지 초기 검토, 실제 자산 접지 기준으로 조정). 바위/소나무의 절벽 배치가 실제로 가능해야 하며 35° 이내 예제로만 완료 금지. 절벽 아래쪽/overhang/천장 부착 및 임의 stacked geometry는 이번 범위 아님. 수중 장식물·건물의 현행 허용 계약 유지. 예외는 에셋 단위 등록 및 개별 옵션. 물 표면 자체를 뿌리 지지면으로 취급하지 않는다.
### 7.2 바위 — 정렬된 접지 및 실제 표면 normal
- 물리 XYZ에서 up=(0,0,1), 실제 support outward normal n. GLB/Three Y-up으로 한 번만 변환. qAlign maps authored local up to n; tangent-plane에서 선택한 방위각 yaw를 적용(qAlign*qYaw 또는 동등한 안정 tangent frame). yaw는 표면 normal 주위 회전이며 수직에 가까울 때도 singularity 없는 basis. slope=0에서는 기존 yaw와 일치. 화면 기준 회전/카메라 의존 금지.
- 단일 삼각형 normal로 거칠게 뛰지 않도록 작은 실제 contact footprint의 같은 연결 surface/fan 내 normal 가중 평균 또는 실제 지면 plane fit. 명시 절벽 반대편/void/다른 층 평균 금지. contact samples를 회전된 3D local base/tangent 면에서 계산, 필요한 최소 root/base embed 및 normal 방향 offset. 뜨거나 지형을 과도 관통하면 위치 보정은 제한된 접지 offset에 한정하고 실제 지형을 깎거나 다른 곳에 순간 이동하지 않는다. 큰 바위가 걸치는 경계에서 실제 부착면·기초 폭 확인. 허용 오차/침투량은 자산 profile의 초기값이며 크기별 검수. 중력과 수평 지지의 전술 의미를 가진 건물에는 적용하지 않는다.
### 7.3 소나무 — 뿌리 접지와 수직 성장을 분리
사용자 의도: 경사지에 나무 전체를 법선 방향으로 눕혀 놓는 것이 아니라 밑동/뿌리는 실제 사면에 수직(뿌리 접촉 자체는 사면을 따라 붙음), 상부 줄기/주가지가 세계 위쪽으로 굽어 자라게 한다.
- Root pivot을 실제 지지점 a에 고정. normalized height s∈[0,1]에서 trunk tangent를 T(s)=normalize((1-w(s))*n+w(s)*up) 등으로 정의, w(0)=0, w(upper)=1(또는 프로필상 약간의 자연스러운 기울기), smooth monotonic transition. centerline c(s)=a+L*integral_0^s T(t)dt 또는 저비용 spline/Hermite/그룹 morph로 동등하게 구현. root contact offset/가중치, 하부 outward protrusion과 상부 upward recovery, 가지/수관의 parent frame 및 branch angle/height/spread random을 함께 적용. 90° cliff에서 밑동이 수평으로 바깥으로 나온 뒤 위로 굽는 나무가 실제 구현되어야 함. 뿌리와 가지가 끊기거나 전부 비스듬하게 눕는 결과 금지.
- 기존 정점 그룹/공유 Morph 또는 per-instance bend axis/slope parameter를 이용, yaw로 회전된 local frame에서 world up의 방향을 일관되게 계산. 뿌리/상부 분리 변형 규칙은 asset profile/저작 스크립트로 정의. user seed의 자연스러운 branch/crown 변형과 접지에 필요한 필수 변형을 구분(랜덤 strength=0에도 접지 적응 가능). 모든 허용 slope에서 root/branch/crown contact, normals/shadows/LOD 보존. 높은 경사에서 silhouette/proxy가 과도하게 달라지면 적합한 shared cliff variant와 같은 연속 bend 제어를 조합. 카메라 변경 시 재변형 금지, terrain normal/anchor 변경 시 affected object만 갱신.
- 지형과 나무의 교차: root 주변은 제한적 embed 허용, 줄기/주가지가 암체 안으로 뚫고 들어가거나 공중에 뜨는 경우 제한적인 outward curve/profile clamp로 해결. 불가능하면 사용자에게 배치 진단, 임의 지형 수정 금지.
### 7.4 실제 수직 절벽 면 anchor (일반 heightfield support와 별개)
- 연속 급경사 ground: 기존 XY+surfaceId anchor와 실제 support Z/normal을 사용, 자연물용 contact validator. 명시적인 수직 cliff: 같은 XY에 여러 Z가 있으므로 XY support 또는 zOffset으로 흉내 내지 않는다. viewport.pick의 실제 3D hit, cliff ID 및 stable authoring edge ref(현 cliff:axis:x:y)에서 양측 실제 fan heights와 바깥 normal 사용. ray 방향에 따라 뒤집힌 hit normal을 그대로 저장하지 않는다.
- optional face anchor 예: attachment{kind:'cliff',edge:{axis,x,y},side,along,heightRatio}, along 및 heightRatio는 실제 edge의 위치/높이 보간(0..1), 기존 x,y/z는 일관된 anchor 규약 및 필요한 derived 위치. 정확한 필드명/absolute vs relative height 정책은 기존 변환 함수와 맞추되 재현·사용자 이동 가능. 실제 표면이 바뀌면 높이/normal/contact 재계산. edge가 잘리거나 삭제/낙차 0/side 반전으로 부착이 불가능해지면 invalid 표시, 다른 ground로 묵시적으로 옮기지 않음. 명시 절벽에서 click/drag는 face hit를 살리고 XY cell center snap으로 위·아래로 이동시키지 않는다. 직접 face 위의 이동/각도 및 scale 수정, 후보 preview와 실제 위치 동일. terrain resize/crop/rotate/flip/copy/paste/stamp에서 edge/side/along/높이 참조를 정합 변환, 불가능한 경우 진단/원본 보존. 저장/재열기/CLI/Undo도 동일.
- 공통 validator가 실제 3D contact patch/edge를 검사. normal/position/지지면이 유효해야 하며, map terrain bounds, void, 충돌, 소품 간 겹침, 재질 조건을 의미에 맞춰 유지. 유닛/건물의 ground foundation은 기존대로. 자연물의 전술적 blocking flag를 임의로 꺼서 통과시키지 않는다. 실제 경사/벽 부착으로 변형된 contact/proxy는 world Z 범위 및 필요한 XY 투영/회전된 단순 proxy를 사용하고 수직 벽 전체 높이를 하나의 이동 장애물로 오인하지 않는다. 실제 플레이 공간에 들어오는 blocking 부분만 기존 이동/투사체 계약대로 적용. 순수 장식용 wall ornament는 명시 profile로 비충돌 처리 가능, 기존 blocking pine은 자동 변경 금지. 별도 완전한 3D rigid body 엔진 금지. 새로운 부착 필드·판본/패킷 해시와 구판 저장 호환 계약 문서화.
### 7.5 검수
0/20/35/50/70° 연속 사면, 명시 수직 절벽, 사선 경사와 fan/void 경계에 여러 yaw/scale/seed의 소나무와 바위. 실제 입체 카메라/확대/AIM-3D에서 바위 접지, 뿌리 normal, 줄기 upper up, 가지/수관 연결, 그림자/LOD, 뿌리 땅속 과도 관통·공중 뜸 없음. cliff face의 서로 다른 Z에 배치하고 지형 변경/resize/회전/저장/Undo. 같은 경사에서 캐릭터/건물은 기존 제한을 유지. 수중 및 외곽, 물길 근처, 좁은 통로에 원래 이동/투사체 규칙 보존. CLI/editor/F5 동일 pose 및 geometry proxy; user 선택·변형의 즉각성.

## 8. VEG10~12 (P1) — Proxy, 몬스터 파일럿, 원경/SOP
- VEG10: 선택/가림/충돌/그림자 역할 분리. 기존 숨은 1,976 tris pine crown 및 원본 rock raycast가 병목인지 확인, 단순 3D 수관/줄기 proxy와 공간 후보로 대체 가능한 범위. 정확한 object ID 및 실제 visual occlusion/선택을 보존, pick과 gameplay hitbox 혼동 금지. 실제 이동/투사체 규격은 기존 단순 proxy 재사용하고 slope attachment에서만 최소 필요한 3D 위치/높이 정합 보완. 소나무의 실체 줄기·굵은 가지 등은 CTE-Q §7의 공통 solid hull로 배우와 물리 투사체 양쪽 충돌에 포함한다(기존 pine_a/b projectile=false 유지 규칙 폐기). 그림자 기본 static bake/재사용 유지, 고해상도 caster를 전부 per-frame 갱신 금지. 필요시 저비용 shadow LOD/alpha coverage, camera culling과 별개 caster 범위. 낮/밤 태양 방향 변경, shadow depth가 morph/deform pose와 맞는지 확인.
- VEG11: 기존 몬스터 들린 산개(hound) 또는 실제 리그에 적합한 반복 몬스터 하나를 pilot. 몸통 폭/머리·귀/꼬리·색조 등 의미 있는 제한 Morph/Node control, Seed 저장/개별 속성/선택적 자동 랜덤. SkeletonUtils clone/AnimationMixer 기존 경로 및 Idle sampling 최적화 유지. 매 frame geometry 복제 금지. 다리 길이/어깨 높이 등의 bone proportion은 기존 clip이 transform을 덮어쓰지 않도록 rest/animation composition, 발 접지/보행 stride/스킬 발사점/무기/입/피격/컷씬 검증이 가능한 범위에서 파일럿. 단순 외형 변형으로 게임 스탯·hitbox·이동력 변경 금지; 크게 달라지는 정예는 명시 gameplay variant. 모델 형태 변화 후 culling/pick bounds, skinning/normal, shadow, 애니메이션 이벤트 보존. 24/48인 전체 새로운 스킨 인스턴싱 엔진 개발 금지. 나머지 몬스터는 SOP와 적용 방법 제공, 전수 재제작 별도.
- VEG12: 기존 ART-SKY canopy bake 및 중경 36-triangle cluster를 보존/재사용. 일반 실제 나무 LOD→임포스터→원경 수관 군집/산세를 미술적으로 연결. 실제 플레이 영역의 나무/충돌/선택을 원경 데코로 대체하지 않는다. 자산 생성 규격: master 원본/치수·root/pivot·named control groups 및 허용 범위→기하/텍스처 bake·LOD·shared variant→profile/random/contact→필요 proxy·impostor→실제 씬 검수·재현 스크립트·GLB/manifest/라이선스/통계. 반복 자산에 적극 적용, 희귀 소품·건물에는 필요만. 기존 experiments/environment-3d/SOP 및 WORLD_3D_PRODUCTION_SOP/ACT1 자산 카탈로그 갱신, 향후 동굴/읍성/대숲/몬스터에도 공통 규격. 생성 원본/해시/버전 보존.

## 9. 통합 상태와 유효한 후속 범위

| 범위 | 적용된 기반 또는 남은 수락 |
| --- | --- |
| Step 1 · VEG1~6/10 | CTE/게임 공통 persistent batch, 4m 배치 검색과 국소 검사,18m 섹터, 화면 크기 LOD, 소나무/바위/관목 LOD·구조 재질·정적 그림자를 계승한다. 선택/가림/물리 역할을 구분하고 슬롯/용량/ID를 보존한다. |
| Step 2 · VEG7~9/10 | 공유 geometry의 연속 변형·Seed 자동 배치·독립 경사 접지·실제 절벽 anchor·CLI/F5/저장·Undo와 CAM-Q1을 통합했다. 2개의 vec4 계수 슬롯을 LOD/섹터 이동·swap-remove·확장에서도 유지한다. 변형된 세계 좌표에서 cutaway를 평가하고 뒤의 실제 불투명 교점은 계속 검사한다. |
| Step 3 · VEG11~12 | 몬스터 한 종 제한 외형 변형, 실제 발/소켓/클립/공격과 원경 숲 연결·제작 SOP의 최종 수락은 후속 범위다. 현재 기반을 다시 만들거나24/48인용 새 스킨 엔진을 선행 개발하지 않는다. |

현재 `world3d-prop-batches.mjs`의 LOD 전환은120/45/16 CSS px·12% 히스테리시스다. 대표 LOD0/1/2/3 삼각형은 소나무2108/1234/380/**22**, 바위129/77/38/24, 관목108/66/30/6이다. 소나무 LOD3의 초기6삼각형 카드는 Step 2에서 밑동/줄기 굽힘을 표현하도록22로 바꿨다. 근경 LOD0/1의 기존 실루엣·재질은 수락됐으며 전면 재제작하지 않는다. 가장 먼 수관의 교차면/어두워짐은 실제 작은 화면 크기에서 판단하고 변형·접지·전환 결함이 확인된 부분만 보완한다.

동일 공유 재질의 cutaway uniform/기존 onBeforeCompile·program key를 합성하고 전역 GLB 재질을 변이시키지 않는다. 개체별 material clone으로 instancing을 깨지 않는다. 비동기 preload/버퍼 확장 후에도 ID·shader·선택·shadow가 같아야 한다. Step 2 이후 실제 solid 판정은 CTE-Q/HPX 계약이므로 과거 소나무 projectile=false/고정35° 보행 규칙을 복원하지 않는다.

후속 검수는 대표500그루의 변형 비용·새 드로잉·cliff 접지·저장/F5와 실제GPU가 가능한 대표 한 장면에 집중한다. Step 1의 모든 밀도/LOD 조합을 다시 반복하지 않되, 바뀐 경로는 검수한다. Step 3는 실제 몬스터/원경의 바뀐 부분을 검수하고 §1~8·§10의 유효 수락을 유지한다. 300~500개는 대표 제작 밀도,1000은 스트레스이며 모든 장의 강제 밀도가 아니다.

[기존 측정 원자료](WORLD_3D_PERF_VEG_STATUS.ko.md)는 Step 1 49검사/Step 2 62검사와 SwiftShader 측정이다. 500그루 추가의 첫 draw 진입226.6→10.0ms, F5 컬러1096025→654808tris·그림자1054753→173901tris와 일부 draw 증가/p95 악화가 함께 있었다. Step 2 변형 on의 단일 추가1418.7ms 표본과 프레임p95 6078ms도 숨기지 않는다. 실제 화면 표시 완료/새GPU FPS나 모든 후속 기능 합격으로 사용하지 않는다. 별도 운영 master 보류/원격 작업 브랜치 전용 지시는 해당 당시의 절차였으며 현행 작업은 [발행 SOP](../RELEASE_OPERATION_GUARD.md)를 따른다.

## 10. 실제 코드 대상과 수락
- topview/src/world3d-props.mjs, world3d-object-art.mjs, world3d-view.mjs, world3d-light.mjs: 공유 asset/material, persistent batch/sector/LOD, variation/deformation, culling/proxy, 그림자. 기존 propsReport.placed(컷씬/ART-SKY 등) 계약 보존.
- topview/editor/{editor,viewport,document,ui,object-transform,stamp-surface,terrain-edit,map-size}.mjs 및 실제 필요 UI: 국소 배치·ID/history, seed candidate/compact palette, face anchor·변환·pick, 영향만 갱신. 기존 CTE1.9 compileCache 재사용.
- topview/src/cte/{map,movement,editor-actors,editor-playtest}.mjs 및 실제 저장/전투 전달: common placement/anchor/공간 검색, 기존 blocking/terrain/water/actor rules 및 packet revision. 자연물 접지 판정과 유닛 이동 분리. old map/packet 재현.
- topview/src/world3d-actors.mjs, 기존 캐릭터 제작 스크립트/manifest: 몬스터 pilot variation, 기존 animation/foot/socket. 기존 환경 Blender/Python 제작 스크립트(예 experiments/world-3d/art-review/prepare-q-props.py, experiments/environment-3d/scripts/nature.py), 실제 GLB/texture/profile/catalog, ART-SKY. 새 모듈은 필요 최소 순수 함수/작은 공유 renderer, 파일 분리 자체를 목표로 삼지 않는다.
- 기능 수락: 500그루 동일/소수 shared variant/GPU 연속 변형 비교(가능한 구현 후보), 자동 드래그로 seed/scale/yaw/shape 분포, hover 안정, 클릭·invalid/Undo/Redo·save/reopen·복사/회전·CLI/F5 동일. 강도 0/중간/최대, 수관/가지 연결, LOD0~3 외형 유지, 실제 GPU batching/업데이트 횟수, 1000그루 stress. 동일 렌더 조건에서 큰 품질 손실 없이 개선, near LOD 품질/고주파 텍스처/실제 잎 overdraw 비교. VEG9 실제 경사/수직 절벽 및 기존 보행/수계/프로젝타일 확인. 몬스터 pilot 기존 애니메이션·hitbox/발점. 미구현/실기 미확인 정직하게 기록.
- 성능 수락: VEG1과 같은 대표 조건에서 실제 pointer→preview/commit, GPU/CPU/p95/triangles/calls, memory/LOD와 variant 비용, renderer 환경. 기존 50/500그루에서 한 그루 추가 시 전체 prop rebuild가 발생하지 않고 인접 검사/변경 batch만 갱신된다는 계측 증거. 마우스 입력/drag가 GPU 대기/전수 컴파일로 멈추지 않는지 실제 확인. 0/100/300/500/1000 모든 조합을 수십 번 반복할 필요 없음. 실기/SwiftShader/브라우저 FPS 한계 구분; 폴리곤 감소율을 FPS 향상으로 주장하지 않는다.
- [참조: Three.js InstancedMesh](https://threejs.org/docs/pages/InstancedMesh.html), [Unreal Foliage placement](https://dev.epicgames.com/documentation/en-us/unreal-engine/open-world-tools-property-reference-in-unreal-engine) (scale/yaw/normal alignment/자산별 slope 범위/overlap의 개념 참조), [GPU Gems 2](https://developer.nvidia.com/gpugems/gpugems2) (식생의 저비용 표현). 혼로의 실제 r179 API와 CTE 원천이 우선. 실제 유체/식물 성장/물리 시뮬레이션, AI 모델 학습, 외부 전문 엔진 도입 없음.
- 새 결과는 기존 STATUS에 적용 SHA·실행 경로·대표 변경/근거·호환·미검증을 간결히 갱신한다. 필요한 최종 증거는 `_local/` 또는 Actions에 두고 원시 표본을 무한 누적하지 않는다. 장 전체 재제작은 그 작업의 별도 범위다.

## 11. 전투·진입·캐릭터 성능의 공통 측정 계약

- 같은 자산/모델 해시·카메라·DPR/viewport·품질·모션 옵션·장치/브라우저·저장과 실제 입력을 고정해 비교한다. SwiftShader와 실제GPU, 모바일 터치 모사와 실기기를 구별한다. 60fps PC/30fps 모바일은 장치별 실측 전 보장하지 않는다.
- 준비 marker, trusted click→첫/두 rAF, App.frame CPU 포함 비용, GPU timer(지원·disjoint), 포즈/화면 발행률, 실제 pointer→표시와 오디오 예약 시각은 서로 다르다. 중첩 구간을 합산하거나 JS 제출·삼각형 감소를 GPU/화면 FPS 개선으로 계산하지 않는다. 음원 예약은 스피커/블루투스의 물리 지연 측정이 아니다.
- 로딩을 클릭 이전으로 옮김·진행률 숨김·HUD/배우/그림·애니메이션 누락·품질 저하를 무조건 개선으로 세지 않는다. 캐시/GLB/기하/재질/클립 공유는 실제 실루엣·색·가림·접지·무기/발사점을 보존하고 이탈/재진입·죽음/새 피격·저장재개를 검증한다. 객체를 배열에서 제거하면 표시 Map/참조도 소유권 경계에서 정리하고 살아 있는 상태는 유지한다.
- 정상 지연/누적 검수는 실제 생산 rAF·물리·AI 예산·카메라·동적FX·HUD·저장과 실제 배너/대화 종료를 사용한다. 중간 reload/Engine·Scene 교체·직접 tick/상태 주입은 명시적 fixture 검수이며 연속 정상 플레이와 구별한다. 도구의 정책 계산 longtask/heap을 게임 비용·누수로 전부 귀속하지 않는다. live/fresh 비교의 동시성·카메라·시각시계·warm/cold 차이와 중단/실패를 기록한다.
- 현행3D는 `WorldActors`의 GLTF·SkeletonUtils/AnimationMixer와 HPX motionState를 쓴다. 현재 비활성 Idle 샘플 상한은18Hz다. 과거24인 아틀라스의12/18Hz 타일·48Hz bounds 평가·워커 단일 요청/CPU skinning은 구판 구현이었다. 그 최적화를 현재3D의 의무 구조로 되살리지 않는다. 유효한 자산 보존·측정 분리·활성 모션 우선·화면 밖 시간축/복귀·한정 자원 해제 원칙은 계속 적용한다.
- AI의 실제 generator CPU 잔여4ms 공유·현재 전장 변경 후 재계산·비저장 iterator와30Hz 역탄도/유한 probe는 [AI 정본](WORLD_3D_AI1_INVERSE_BALLISTICS.ko.md)을 따른다. 예전 평면240물리 단계·전수 격자·700ms 배너/180ms 고정 사격 대기는 현행 구현 지시가 아니다. 피해 확인/아군 피해·오차·유한 행동과 저장 진행을 성능 명목으로 생략하지 않는다.

[구판 캐릭터 측정](../../../experiments/character-performance/REPORT.ko.md)은 같은 소프트웨어24인 전체p95 250→100ms와 포즈 발행4.41→4.42Hz를 함께 보존한다. 화면/포즈/CPU/드로 분리가 핵심이며 현재3D의 PC/모바일 성능 수락이 아니다. 초기 진입 후보의 미채택 결과와 긴 전투의 비동시 fresh 대조도 과거 근거로 남기며 미입증 최적화를 다시 적용하지 않는다.

## 12. 공용 LOD 후속 최적화 — REST-UX 인계 (2026-12-20)

**미해결 성능 과제, 후속 공용 LOD 작업 착수 시 필수 재현 대상.** REST-UX는 사용자 수락으로 종결하며 휴식터 전용 LOD 특례나 카메라 원복으로 해결하지 않는다. [REST-UX 최종 실측](WORLD_3D_REST_UX_V2_REPORT.ko.md#최종-대표-실제-렌더비용), [통합 커밋](https://github.com/sys8994/honro/commit/d66d0c91576af771cfab601dfd152a24e6783ec6).

- 1막 03 휴식터, 동일 준비 프로필·난수·960×640 DPR 1·화질 1, Chromium ANGLE SwiftShader, 준비 4프레임 후 8프레임 중앙값. 최종 카메라 보완 전후 색상 삼각형 251,664→360,509 (+43.3%), 전체(그림자 포함) 삼각형 358,747→475,706.5 (+32.6%), 전체 호출 213→247 (+16.0%), CPU 제출 5.05→5.00ms, 소프트웨어 프레임 간격 808.30→900.00ms (+11.3%). 그림자 삼각형 107,083→115,197.5 (+7.6%). 인물 투영 높이는 별도 100개 자동 구도 평균 +8.67%. 실제 GPU·overdraw 및 실기 모바일은 미측정.
- 원인 미확정: 기존 화면 투영 크기 기반 LOD 전환·가시 섹터 변화가 후보. `world3d-prop-batches.mjs`의 섹터 내부 개체 가시성, 카메라 뒤/near-plane 교차 bounds의 투영 크기 과대평가 가능성(`updateCamera`/`projectedTier` 등)을 착수 시 최신 실제 코드와 계측으로 확인한다. 모델/자산별 LOD 분포·카메라/그림자 패스별 제출량을 분리해 불필요 제출과 실제 필요한 근경 디테일의 증가를 구별한다. 추측을 확정 원인으로 취급하지 않는다.
- 동일 카메라(최종 휴식 구도 포함)·장·seed·포즈·DPR·화질로 공용 LOD 최적화 전후를 비교한다. 구도를 바꾼 과거 A/B는 재현 사례이지 품질 고정 최적화의 비교 기준을 대신하지 않는다. 전술/조준/휴식/에디터에서 공용 로직을 재사용하고, 불필요 기하·배치 제출과 LOD 승격을 줄이되 정상 근경 실루엣, 프레임 간 전환 안정성, 카메라 가림, 화면 밖 유효 USP 그림자 및 HPX·CTE 판정을 보존한다. 일괄 LOD 하향, 화질/DPR 축소, 휴식터만의 예외 코드 금지. 실제 GPU/모바일 검증 및 비용 개선 수치는 수행 결과로 별도 기록한다.

- **2026-12-21 모바일 실사용 재보완 추가 재현:** 사용자 요구로 더 낮고 가까운 구도를 선택했다. 03 390×844 DPR 1 동일 준비 프로필/seed/화질 1 SwiftShader, 준비 2프레임 후 6프레임 중앙값. 전체 삼각형 597,544→726,886 (+21.6%), 색상 533,244→662,586, 그림자 64,300 동일, 전체 호출 353→414, CPU 제출 16.8→23.65ms. 이전 960×640 +32.6% 사례와 별개이며 누적 계산하지 않는다. 신규 공용 화염 스킨은 단일 draw, +814 삼각형, 추가 그림자 없음. 각 장면의 모델별 LOD/가시 섹터·배치 제출을 분석 대상에 포함하고 고정된 최신 카메라·품질로 재현/비교한다. 실기 GPU/overdraw 미검증, 소프트웨어 프레임 간격은 성능 수락 지표로 쓰지 않는다.
