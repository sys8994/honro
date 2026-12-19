# USP-2 — 그림자 정책 잔여 보완 및 종결 검수

2026-12-19 KST. 정본 [USP 계획](WORLD_3D_USP_PLAN.ko.md) §4 및 [USP-1 기록](WORLD_3D_USP_M1_REPORT.ko.md), 사용자 USP-2 추가 지시 5개를 기준으로 실행했다. 기준 원격 master: `c91277b5a9512c876a6b820b9b6b4934d628d009` (tree `2a5c12e28688759f7fae40a06f767fefe4bca14b`). 본 보고서와 함께 커밋되는 구현을 지칭하며 자체 커밋 SHA/발행 성공 시각은 추정하지 않는다. 공개판 확인은 발행 이후 별도로 완료 사실을 보고한다.

## 1. 활성 경로 대조 및 결정

| 경계 | 기존 문제 | USP-2 최종 |
|---|---|---|
| WorldActors → world3d-light | shadowOnly 때 반복 root traverse, 색/혼 aura/소멸 및 장비 광효과 갱신; 배우마다 light-space basis·focus 계산 | 카메라/광원 footprint 공유, light look을 cull 전에 동기화하고 같은 프레임 반복 look 회피. shadowOnly 전환/장비 재조립에서만 layer 변경; 원래 depth/skinning/held geometry/pendulum 유지. root 내부 시각 효과/feedback은 color view에서만. 외부 thread·mote·실제 bell/stance 등 화면 안으로 뻗거나 물리 동작에 필요한 것은 유지. |
| world3d-light 정지 시간 | 복합 재질이면 항상 dirty; 인스턴스 deformation/index 미비 | material group별 depth 관련 속성·map/version, pose/morph/instance count·matrix/version, 변형 attribute/index 비교. 색상 clone에는 rebake하지 않음. bone 비교는 transform만, 퇴역 row 정리. |
| CTE boundaryMesh → sceneryMotion | 구간 pose마다 landscape 전체 재베이크 | 움직이는 기존 draw range를 동적 그룹으로 이동(공유 position/color/uv 그대로), 마지막 span이 완료되면 정적 그룹으로 회수. 미동작/즉시 복원은 기존 revision. |
| worldPropBatches → sceneryMotion | 나무 등 연속 pose 시 정적 proxy batch 갱신 | 기존 sector/part/Shadow LOD batch를 layer 7↔8 및 기존 dynamicProps에 일시 편입; 같은 batch의 중첩 동작은 마지막 완료까지 dynamic. 색상 LOD 및 실제 shadow proxy count·slot·deformation과 bounds 경로 유지. 제거/확장/퇴역/복원 보존. |
| 공통 world3d-shadow → mixed Mesh/InstancedMesh | mesh-wide castShadow로 실제 반투명 재질까지 깊이 그림자를 생성 | 원본 광학 material group별 판정, Three r179 onBefore/AfterShadow 구간 count skip/restore. 단일/전체 고체는 hook 불필요. shader/VFX·물·실제 투과/블렌드 제외, alpha-test/coverage와 일반 고체 유지. 카메라/상태의 표현상 fade는 광학 참여와 분리. 혼합 재질에 geometry 복제 없음. |
| WorldProjectiles/elementalModels, 실제 GLB | InstancedMesh 기본값 cast/receive false로 고체 탄체도 누락 | 모든 batch가 공통 정책 적용. 고체 화살/호리병/말뚝/부적·실체 얼음/금속 파편은 표면, 혼·파동·순수 에너지/표식은 제작 시 role none. GLB node extras를 source generator에서 선언; 개별 ID 허용 목록 없음. 정지 matrix에 반복 GPU upload 없음. GLB BIN payload SHA256 `b6dad349758c2177212f71ea7de548b7bc1d50a65c3ec958e8b25b18998404ac` 동일. |
| 휴식터 UI2/campfire/정적 props, 상여, rest-idle | 절차 생성 실체 일부 미참여 | 고체 돌/장작/일지·소도구/한지등 몸체·걸쇠 및 실체 소품에 공통 정책. 불씨/낙엽 등 연출은 비투사 유지. |
| 기타 실제 소비 경로 | CTE/legacy terrain, instancing props/vegetation/hanging, 배우/signature/first-person/litter, DSS/휴식터/cutscene, rubble/fragment, 환경/horizon/connector trim, water/fall, VFX paths | USP-1의 역할/광학 계약을 유지. horizon apron·sky 등 procedural shader는 독립 환경 명암, receiver-only 원경/trim은 그대로; 물/미스트·guide/trajectory/overlay·particle/lightning/ink/spirit glow는 광학 비실체. lodged shot은 기존 projectile model batch 이용. 보조광의 반경·상세 슬롯·연속 fade 및 RLS context 소유권을 수정하지 않음. |

활성 mesh의 castShadow/receiveShadow 직접 대입은 공용 정책에 집중되어 있다(광원 자체 castShadow는 별도). 액터의 원본과 카메라/은신/혼/잔해 표현을 구분하며, HPX 제거/퇴역으로 실체가 없어지면 기존 root/slot 제거 경로로 깊이에서도 사라진다. 검토한 캐릭터/prop GLB 38개에서 MASK primitive 2개, RGBA vertex alpha MASK는 0개였다. 합성 깊이에서 실제 alpha map 컷아웃은 검증했다. 새 투명도 근사 그림자·전역 registry·별도 renderer·그림자 해상도/강도/범위 축소 없음.

## 2. 실제 WebGL2 렌더 및 동일 조건 비교

Chromium + ANGLE Vulkan SwiftShader(Device Subzero), 1024px PCF, 그림자 해상도 및 조명 설정 동일. 이 환경은 실제 하드웨어 GPU가 아니다. 아래 제출 시간은 CPU/소프트웨어 렌더러 관측값이며 실기 FPS, GPU 시간 또는 전 플랫폼의 성능을 보증하지 않는다.

### 1막 4장 실제 파괴 (서쪽 목책 + 계곡 소나무)

실제 packet `cte-act1-04-world3d.json.gz`, 해당 구역 실제 65개 prop, CTE 전체 terrain/boundary, 실제 HPX scenery restore receipt 및 sceneryMotion.react/update. 동일 고정 카메라 (43,11,37)→(39.7,4,30.5) 850×550, 동일 시간 18-step × .12 s. 파괴 대상 west-pass-wing의 세 번째 segment와 valley-pine-a-0. 동일 조건 baseline/candidate 비교:

| 항목 | USP-1 | USP-2 |
|---|---:|---:|
| 초기 static+dynamic 그림자 calls / triangles | 94 / 170,227 | 94 / 170,227 |
| 초기 total calls / triangles | 137 / 279,361 | 137 / 279,361 |
| 초기 steady 그림자 calls / triangles | 0 / 0 | 0 / 0 |
| 파괴 18프레임 정적 rebake (초기 제외) | 13 | 3 (-76.9%) |
| 파괴 18프레임 shadow calls | 1,222 | 305 (-75.0%) |
| 파괴 18프레임 shadow triangles | 2,212,951 | 549,001 (-75.2%) |
| 파괴 18프레임 total calls / triangles | 2,059 / 4,188,287 | 1,142 / 2,524,337 |
| 파괴 18프레임 shadow submit 합계(관측) | 8.8 ms | 4.9 ms |
| 정착 steady 그림자 calls / triangles | 0 / 0 | 0 / 0 |

두 동작 시작 1회, 목책 완료 1회, 나무 완료 1회만 정적 bake. 중간 frame은 기존 2~3개의 moving shadow batch/range만 실제 submit(3,592~4,392 triangles). 시작/중간/완료/복원 및 복원 direct reference 5개 캡처 **PNG byte-identical** 기준/후보. 중간과 완료 이미지에서 실제 떨어지는 소나무와 붕괴한 목책·그림자 확인. 물리 충돌 제거/복귀 원천은 그대로. 단일 샷 wall clock 시간에는 노이즈가 있어 통계적 FPS 주장을 하지 않는다.

### 다른 대표 사례

- **허공터 아치**: 일반 타이틀→정식 training 진입, 실제 `shrine-arch` 바디와 주변 배우, 길, 수면·폭포·수목 동일 구도(1000×597, 카메라 47,25,73 → 66.5,4,48.5; 실제 배우의 표시 위치만 캡처용으로 고정). 아치 밑 차광과 다리/기둥 주변 그림자, 지형 접지 및 주변 캐릭터 유지. baseline/후보 steady 110 total calls, 246,905 total triangles, shadow calls 0/steady staticBakes 2 동일. 물 애니메이션 등 프레임 차이가 있으므로 byte 동일이라고 주장하지 않는다.
- **화면 밖 실제 캐릭터**: practice의 실제 설오 root 위치 (21,1.8068,63.5), 카메라 X+6.5/FOV 동일. 양쪽 inView=false, shadowOnly=true. 안정된 10실제 프레임 root.traverse 호출 **10→0**, 다시 inView=true 복귀. 실제 깊이 일시 제거 대조 시 좌측 화면 (0,264)~(33,283)에 RGB 차이 5 초과 178px 양쪽 동일: 유효 그림자 보존의 직접 픽셀 근거. 화면 내부 보조 효과는 외부 범위 보존. actor fixture로 late gear/색상 레이어/혼 remnant도 회귀 검증.
- **실제 복합 재질 및 투명도**: 한 geometry/3 optical groups(고체·반투명·texture alpha-cutout), 기준/후보 동일 WebGL2 조명. 기존 가운데 투명 기둥의 불투명 바닥 그림자만 사라지고 좌측 고체 및 우측 checker cutout 투사/수광 유지. 색상 fade한 고체의 그림자 유지. draw group count [36,36,6] 복원; total calls 7→6, triangles 54→42 (= 불투명으로 잘못 제출했던 12 triangles).
- **실제 교량**: 1막 1장 upper-bridge CTE terrain/boundary, 고정 카메라(29,12,26)→(28.5,1.4,16.6). 낮(780분), 밤(30분), 낮 복귀 각 projection에서 split와 동일 caster direct PNG byte-identical, 낮 복귀도 최초와 동일. static bake 1→2→3, 각 steady shadow draw 0. 실내 cave profile shadowSize 0(기존 조명 계약), 다시 default 1024/새 bake 정상. 교량의 소형 구조와 지반 차광을 시각 확인. 환경 조명 자체와 해상도는 그대로.
- 카메라 cutaway/은신/혼 상태·소멸·스테이지 teardown은 공통 원본 material/flags와 기존 CTE/HPX/actor lifetime 계약의 자동 회귀로 확인. 모든 상태/스테이지를 별도 실기 플레이하거나 촬영하지 않았다. 사용자 체감/실기 GPU 계측은 후속 플레이 확인 사항이다.

## 3. 회귀 및 종료 판정

- 신규/보강 테스트: `world3d-shadow.test.mjs` 복합 depth group 복원, 비투사 투과/vertex-alpha, 실제 boundary와 공유 instanced batch 이동/복귀, paused 복합 재질 color-only·alpha/transform 갱신; `world3d-actor-sources.test.mjs` 실제 rig remnant/화면 밖 지속/late attachment/복귀; `world3d-vfx-contract.test.mjs` 물리/광학 역할과 batch matrix version/count, GLB metadata. 최종 영향 21/21 통과.
- 공식 `npm run typecheck`, `npm run build`, `npm run test:full3d`: 최종 typecheck/build 성공, full3d 1028개 중 1025 통과·3 기존 실패(USP-1 기준 1024개 중 1021 통과·동일 3 실패). 변경 없는 CTE/HPX/게임플레이·조명·정식 진입 계약은 기존 검사 유지. 기준 master에서 재현된 3개 비USP 결함: flying-arrow launch scale, equipment SFX repeated click/write, Pine Gate scatter hash. 테스트 제거/완화/무관 수정 없이 그대로 기록.
- 기준 대비 기획 요구는 대표 실행/정량/픽셀 검수로 충족. 실제 하드웨어 GPU 측정은 환경 부재, 일반 사용자 최종 감각 수락은 사용자 플레이로 이관. USP 범위 내 추가 병렬 시스템이나 미해결 P0/P1을 발견하지 못했다. 별도 후속 USP 단계는 계획하지 않는다.

## 4. 보존 및 릴리즈

핵심 실제 캡처/작은 측정 JSON/재현 스크립트는 작업공간 `_local/usp2/evidence/`에만 보존 (Git에는 이 요약, 원천 코드, 회귀만 포함). 미사용 일회성 캡처, 비교 baseline source 및 로그는 정리한다. RLS/RELEASE_OPERATION_GUARD에 따라 비강제 master 반영과 Pages 성공/공개 코드 동기화·부팅은 발행 후 별도 보고한다.
