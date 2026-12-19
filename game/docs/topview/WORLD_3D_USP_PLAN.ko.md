# USP — Unified Shadow Pipeline: 그림자 참여 정책·갱신 통합

- 사용자 승인: 2026-12-19 KST. 허공터 아치형 암반에 그림자가 없는 문제를 계기로, 개별 콘텐츠의 임시 수정이 아니라 모든 3D 렌더링 요소의 일관된 그림자 정책을 확립한다.
- 상태: USP-1 근본 수정 — [M1 실행 보고서](WORLD_3D_USP_M1_REPORT.ko.md). USP-2 성능 보완 및 종결 검수 — [M2 최종 기록](WORLD_3D_USP_M2_REPORT.ko.md). 소프트웨어 렌더러 검증과 실기 GPU/사용자 체감 검수는 구별한다.
- 조사 기준: [master 8bfbddc](https://github.com/sys8994/honro/commit/8bfbddc8b9753a60a9896732f407dd509d0893d2). 작업 시작 시 최신 origin/master와 실제 소비 경로를 재확인하고 이후 병행 변경을 보호한다.
- 상위 기준: [AGENTS](../../../AGENTS.md), [Full 3D 제작 SOP](WORLD_3D_PRODUCTION_SOP.ko.md). 조명은 [PLAY-FEEDBACK 2026-12-18 §1·§5](WORLD_3D_PLAY_FEEDBACK_20261218_PLAN.ko.md), 기존 캐시/LOD는 [PERF-VEG](WORLD_3D_PERF_VEG_PLAN.ko.md), 렌더러 생명주기는 [RLS](WORLD_3D_RLS_PLAN.ko.md), 동등 품질 비용 비교는 [RPO](WORLD_3D_RPO_PLAN.ko.md)의 유효 계약을 계승한다. 이번 착수에 모든 관련 기획서 전독은 필요하지 않다.

## 1. 문제와 근거

사용자 관찰: 정식 게임의 1막 허공터에 있는 자연 아치형 암반에 그림자가 아예 없다. 큰 입체 지형이 광원을 차단하지 않으면 접지감, 규모감, 공간 깊이와 동굴·다층 지형의 분위기가 무너진다. 같은 문제가 앞으로 새 지형·자산을 도입할 때 재발하지 않아야 한다.

### 1.1 코드로 확인된 결함

| 대상 | 조사 근거 (기준 SHA 행 번호) | 판정 |
| --- | --- | --- |
| 허공터 실제 지도 | [worldcraft.mjs](../../../topview/editable/cte/practice-act1/worldcraft.mjs#L240-L267)의 shrine-arch (stone-arch, 20 × 6.5 × 12m), [정식 HMAP](../../../topview/editable/cte/practice-act1/final.hmap.json)의 terrainBodies, embed:true, 중심 (66.5,48.5,6.9), yaw 50° | GLB 장식물이 아닌 CTE 입체 지형 |
| 지형 컴파일 | [cte/map.mjs](../../../topview/src/cte/map.mjs#L402-L405), #L1288–1294, #L1364–1371: terrainBody → bodyRock. 원경 scenic body도 #L441–447의 bodyRock으로 출력 | 동일 계열 지형에 공통 영향. 원경/실체 구별은 성능 정책으로 처리해야 함 |
| 지형 렌더 | [world3d-terrain.mjs](../../../topview/src/world3d-terrain.mjs#L583-L648): terrain key 설정, 수광 활성화; #L492–520 섹터화에서는 receiveShadow만 복사 | 투사 정책은 생성 시 정본화되지 않음 |
| 주광 초기화 | [world3d-light.mjs](../../../topview/src/world3d-light.mjs#L93-L98): landscape.children의 castShadow를 cliff/bank/riser/cteGround/cteSteep만 true로 강제 | **bodyRock 누락 = 직접 원인.** 다섯 이름 외 지형의 투사가 무조건 꺼짐 |
| 울타리·돌담 | [world3d-boundaries.mjs](../../../topview/src/world3d-boundaries.mjs#L203-L221): cteBoundaries에 castShadow/receiveShadow=true 지정. 주광 초기화에서 목록에 없으므로 castShadow=false로 다시 덮어씀 | **확정된 설정 소유권 충돌.** |
| CTE 물리 구조 | [cte/map.mjs](../../../topview/src/cte/map.mjs#L700): cteDeck/caveDeckStone/caveDeckTimber 등 구조 유형이 존재하나 위 목록에서 제외 | 해당 메시 경로에 투사 누락. 다리 GLB와 비가시 bridgeSupport는 구별해야 함 |

단순히 목록에 bodyRock, cteBoundaries 등을 추가하면 이번 사례는 고칠 수 있어도 새 유형 추가 시 다시 실패한다. 아치 ID/장 번호 특례, 임시 shadow plane/blob/decal, 가짜 AO로 보완하지 않는다.

### 1.2 추가 조사 대상 (결함 단정 금지)

- [world3d-prop-batches.mjs](../../../topview/src/world3d-prop-batches.mjs#L188-L206), #L262–265, #L406–435: 렌더 LOD와 그림자 전용 batch/propShadowLayer 구분, 별도 shadowRevision. 정상적인 최적화이므로 유지하되 공통 참여 정책과 일치하는지 확인한다.
- [world3d-props.mjs](../../../topview/src/world3d-props.mjs#L350-L375), #L498–510: 동적 등화/부착물과 일반/lookup 인스턴스 경로. [world3d-actors.mjs](../../../topview/src/world3d-actors.mjs) 및 world3d-light #L355–363: 배우 root를 순회해 flags 설정. 신규·교체·지연 로딩 하위 메시/장비, 스킨·알파 컷아웃·의도된 발광/투명 효과의 일관성 확인.
- [world3d-scenery.mjs](../../../topview/src/world3d-scenery.mjs#L45-L51), #L137–141 및 world3d-boundaries #L247–255: 움직이거나 파괴된 실체, 잔해, 변형된 배치와 단순 먼지 효과는 구분한다. 정적 depth 캐시가 props.userData.shadowRevision 중심(world3d-light #L169–184)으로 갱신되고 경계 poseSegment는 position attribute를 변경한다. 경계/정적 지형의 독립 변경과 제거 시 실제 캐시 무효화 누락 여부를 재현해 바로잡는다.
- world3d-view #L96–161 및 world3d-light #L333–353: camera focus에 따른 주광 투영 영역, light-space 절두체 및 카메라 가림·캐시·Scene attach/retire. 화면 밖 caster가 화면 안으로 그림자를 드리우는 경우, 높이차/원근/줌·각도 전환, 허공터·휴식터·DSS·F5/디버그·에디터의 실제 소유 경로를 대조한다. 카메라 연출상 반투명은 물체의 실제 투명성이 아니다.
- 기존 water/fall, 하늘 및 원경, VFX, 발광·혼 시야, 커스텀 셰이더(식생 deformation 포함), 국소광·다중 광원 경로를 구별한다. 빛을 받는 것과 그림자를 드리우는 것, 물체가 보이는 것과 물리적으로 실체가 있는 것은 각각 다른 속성이다.
- 이전 검토는 원격 소스와 실제 HMAP의 정적 검증이다. 인게임 픽셀 및 하드웨어 GPU 검증은 미실행. 아치 원인을 코드로 확정하되 추가 후보의 범위와 실제 생성 결과는 USP-1 재현으로 확인한다.

## 2. 설계 계약

### 2.1 단일 정책 — Good Defaults, Intentional Overrides

**지형/오브젝트/캐릭터 등의 콘텐츠 이름이 아니라 광학적 역할·실체·가시 표현 및 갱신 특성에 따라 투사/수광을 결정한다. 불투명한 일반 렌더링 실체는 기본적으로 투사와 수광이 활성화되며, 신규 일반 지형/모델을 추가할 때 그림자용 코드나 목록 갱신이 없어야 한다.** 의도된 비투사/비수광은 공용 재질/역할/효과 계약에서 명시한다. 물리 충돌 존재 여부나 material.transparent 값 하나만으로 추론하지 않는다. 캐릭터 장비, 벽·교량·천장·암반·울타리 모두 같은 원칙이다.

| 역할 (논리적 구분; API 이름/열거형의 강제 설계가 아님) | 투사 | 수광 | 주의 |
| --- | --- | --- | --- |
| 불투명 지형/암반/건축/구조/배우 실체 | 기본 O | 기본 O | 장·ID·terrain key와 무관, 실제 표시 형상 또는 검증된 Shadow LOD |
| 알파 컷아웃 식생/천 등 | O | O | alphaTest/변형·스킨을 depth pass와 일치. 불필요한 재질·geometry 복제 금지 |
| 물·폭포 | 기본 X | 기존 재질·표현 계약 유지 | 겉보기 표면을 불투명 벽으로 취급하지 않음 |
| 진짜 투명/발광/혼/VFX | 의도된 효과에 따름 | 의도된 효과에 따름 | 일반 고체 부분까지 일괄 제외하지 않음. 기존 의도 연출과 전투 피드백 보존 |
| 카메라 가림 방지용 시각 반투명 | 원래 실체의 투사 유지 | 원래 재질의 수광 유지 | 가림 여부에 따라 월드의 실제 차광이 팝인하지 않도록. 실제 물체가 제거되거나 퇴역되는 경우와 구별 |
| 궤적·HUD·UI·디버그 표식·충돌 전용 비가시 표면·하늘 배경 | X | X | 그려지는 메시의 존재 자체를 실체로 간주하지 않음 |
| 그림자 전용 LOD/인스턴스 | O | 불필요 | 본체와 이중 투사 금지; normal color pass 참여 금지 |
| 규모가 작은 파편·먼지·원경 실체 | 광학 역할 기본값 + 공통 비용 정책 | 의도 재질 | 행위/크기·거리·영향 범위에 근거. 장/객체 ID 특례, 모든 잔해를 무조건 고비용 caster로 만들기 금지 |

공통 지형/객체 생성 및 메시 조립·등록 경로에서 하나의 정책(예: 작은 world3d-shadow.mjs 모듈)을 적용한다. 구체 함수·속성명은 기존 구현에 최대한 맞춘다. 여기에 신규 엔진/어댑터 계층/전역 객체 레지스트리/모든 프레임 scene traverse 등을 의무화하지 않는다. renderer/light는 기술/조명 상태·패스·환경에 따른 전역 활성화와 갱신을 소유하되, 생성기가 설정한 의미적 참여 플래그를 terrain 이름 목록으로 덮어쓰지 않는다. 정책 적용은 생성·replacement·LOD·변형/상태의 의미있는 전환 경계에서 수행한다. 섹터 분할, 인스턴스 재할당/clone, GLB 및 지연 자산, 배우 장비 교체, 카메라 가림, 정식 모드 간 전환에서도 동일 계약을 보존한다. 실제 활성 경로에서 중복된/폐기된 shadow 설정은 정리하고 테스트·원천 소비자를 보호한다.

**동일 정책이 동일 비용을 뜻하지는 않는다.** 기존 Three.js r179 PCF ShadowMap, 햇빛/달빛 환경 조명, 동등한 품질의 정적 depth 재사용 및 동적 합성, propShadowLayer, 그림자 전용 LOD와 인스턴싱을 유지한다. 물체 종류별 최적화 구현 경로는 공통 정책의 결과를 소비할 수 있다. 기존 GLB, CTE, HPX, 광학 재질/실제 물체 위치를 쓸 것. 충돌 메시를 무조건 그림자 메시로 사용하거나, 표시/충돌 메시의 새로운 복제본을 만드는 작업이 아니다.

### 2.2 변경 갱신 — 정적/동적 패스의 일관성

- 정적 cache의 내용에 관여하는 모든 producer(정적 지형·구조·prop batch·정적 참여 자산)에서 실제 변경 이벤트를 기존 revision/dirty 계약에 합류시킨다. 단일 소유의 세대/dirty 계약 또는 기존 revision의 합성 중 최소 변경을 택한다. 표시 색·카메라의 시각적 가림처럼 depth를 바꾸지 않는 변경에는 불필요한 재베이크를 하지 않는다.
- 추가·제거·가시성의 물리적 변경, transform·그림자 geometry/LOD·depth-affecting material/alpha·deformation과 구조물 파괴/변형/복원에서 다음 필요한 shadow 제출 전에 변경이 반영된다. 영향을 받지 않는 세그먼트의 캐시/shape는 재사용한다. 지속적으로 움직이는 실체는 기존 동적 경로처럼 처리할 수 있다. 동적 상태가 매 프레임 정적 캐시를 무조건 오염시키지 않도록 소유/경계를 식별한다.
- 광원 방향과 shadow camera projection, map 해상도·renderer/context 교체/복원, 모드 전환에서는 타깃/캐시의 내용과 행렬을 일치시킨다. 기존 카메라 스냅·태양 방향 갱신 임계값 및 WebGL2 blit 정적+동적 합성은 원인 입증 없이 교체하지 않는다. 광원별/다중 광원 경로에서 필요한 pass와 layer mask, visible, autoUpdate/needsUpdate를 확실하게 복원한다.
- 표시 카메라 culling과 light-space caster culling을 혼동하지 않는다. 화면 밖에 있어도 수광면에 차광할 수 있는 caster가 남아야 하며, 영향을 주지 않는 원경 섹터는 기존 bounds/프러스텀 경로로 제외한다. bodyRock은 원경 scenic 및 근경 실체를 함께 담을 수 있으므로 처음부터 섹터/범위를 계측하고, 누락과 무관한 도시/막별 데이터 수정 및 일괄 세분화/LOD 추가를 피한다.
- 게임 상태·물리/밸런스와 조명 캐시는 분리한다. HPX/CTE 충돌·지지면·AI/조준/저장·지도 원천 및 장별 연출을 변경하지 않는다. 코드만으로 해결할 수 있는 문제를 CTE 재저작/지도별 패킷 재생성으로 우회하지 않는다. 정상 빌드가 요구하는 생성 파일만 공식 빌드로 갱신한다.

### 2.3 비용 원칙

- 불필요한 shadow draw/triangle, 중복 caster, geometry/material/texture/buffer 생성, 과잉 re-bake와 per-frame traverse/alloc, 불필요한 GPU 동기화를 찾아 제거한다. 실측 없이 전역 모델 품질/폴리곤/텍스처/해상도/shadow 강도/범위를 떨어뜨리지 않는다.
- 누락된 정상 caster가 다시 참여하면 shadowTriangles가 증가할 수 있다. 이것은 필수 기능 비용이며 무조건 regression으로 판정하지 않는다. 품질이 동일한 baseline/후보 또는 동일한 올바른 caster 집합의 비교를 병기하고 전체 frame impact 및 dirty/steady 비용을 분리한다. 누락 복원판은 분석용 가설 baseline일 뿐 출고할 임시 allowlist가 아니다.
- 기존 국소 조명 2026-12-18 개선을 보존한다. 4개 슬롯 상한의 재도입, 기존 직접 수광/반경/광량·환경 명암의 축소, 카메라 방향에 따른 팝인 재발 금지. 모든 point light에 shadow를 추가할 필요가 없고 기존 무그림자 실용광의 물리적 빛샘 전체 개선, GI·CSM·새 renderer/광학 기반 대형 재설계는 별도 위임 없이는 범위 밖이다.
- 기존 그림자 1024/2048 설정을 우선 유지하며, 품질과 비용의 문제를 먼저 입증한 경우에만 대안을 비교한다. 새 런타임 의존성·대규모 전용 하네스·임시 디버그 UI를 추가하지 않는다.

## 3. USP-1 — 근본 수정 (이번 착수)

### 3.1 순서와 작업

1. 최신 origin/master 기준점·같은 경로의 병행 작업 확인. production loader에서 허공터 shrine-arch의 mesh/key, 실제 cast/receive, shadow pass/layer, 현재 기본 광원/카메라 상태를 확인한다. 일치하는 대표 구도의 전후 증거를 위해 baseline 하나를 남긴다. 코드 근거와 관측이 다른 경우 원인을 먼저 기록한다.
2. 실제 활성 메시 생성/등록/교체 경로를 grep 및 콜 그래프로 조사하고 간결한 표(생성 위치/역할/현재 cast·receive/policy 및 static/dynamic owner/필요 조치)를 만든다. 정상 게임·허공터·휴식터·DSS/정식 디버그·F5와 별도 에디터는 소유 경로를 확인하되, 미착수 미래 막 및 퇴역 2D/실험 저장소의 모든 소스를 무차별 수정하지 않는다.
3. §2의 공통 정책을 생성 경계에 적용. world3d-light의 terrain allowlist와 임의 재설정 제거. bodyRock·cteBoundaries·실제 CTE deck/structures, 섹터 생성/분할, normal mesh 및 shadow LOD, 기존 actors/props/scenery 등의 참여 정책을 통합한다. 투명·발광·알파 컷아웃 및 가림 효과·lookup mesh의 의도된 제외를 검증한다. 같은 의미의 새 일반 지형 이름이 기본값으로 투사/수광하는 테스트 필수.
4. 기존 정적+동적 cache 패스에 공통 dirty 계약을 최소 수정으로 결합한다. 경계 파괴/복원을 포함하여 의미 있는 형상 변경 뒤 새 shadow map이 생성되며 정지된 장면에서는 불필요한 재생성이 없도록 regression을 둔다. 정상 shadow LOD의 deformation·matrix/instance bounds·layer를 보존한다. 배우 root 초기화 이후 하위 메시 교체/동적 생성도 별도 특례 없이 작동해야 한다.
5. 확인한 기술 결함을 실제로 수정하고 아래 §3.2 대표 검증, 영향권 회귀·공식 빌드를 실행. 원격 반영 후 검토 가능한 결과를 기록한다. 사용자 지시가 추가되지 않는 한 USP-2의 광범위 최적화/종결은 착수하지 않는다.
6. 지속 지침을 [Full 3D 제작 SOP](WORLD_3D_PRODUCTION_SOP.ko.md)의 자산·렌더링 계약에 간결히 반영한다: 일관된 공통 정책, good defaults/intentional overrides, 신규 유형 allowlist 금지, 실제 투사/수광 및 갱신, LOD/캐시/컬링 품질 보존. 최근 조명 개선과 상충하는 낡은 '보조광 최대 4개' 설명(현 SOP §새 환경 자산 완료 조건 6)도 담당 최신 계획과 일치하도록 해당 문구만 정정한다; 구현을 재변경하지 않는다. 계획/INDEX에 단계 상태와 결과 경로를 반영한다.

### 3.2 M1 완료 게이트

| 검수 | 반드시 입증할 것 |
| --- | --- |
| 공통 policy | 일반 불투명 실체·새 terrain key·bodyRock·boundary·deck은 cast/receive 적용, 비가시/물/효과의 적절한 제외, 기존 shadow proxy/LOD의 독점적 참여, 중복 소유권 없음 |
| 생산 메시 | 실제 정식 terrain builder → light init → shadow pass에서도 생성기가 설정한 flags가 덮어써지지 않음. 섹터 분할, 늦게 편입된 배우/장비/파손/교체 메시의 정책 유지 |
| 캐시 | 동일 projection/정적 scene의 반복 렌더에서 정적 depth 재사용; transform/파손·제거/복원·광원/투영·퇴역/복원에서 필요한 갱신, 동적 배우 이동·정지 상태의 올바른 합성. 카메라 레이어/visible/상태 복원 |
| 실제 시각 확인 | 정식 허공터 shrine-arch에서 지면과 실제 배우가 광원 방향에 따라 자연스럽게 차광되는 전후 같은 구도. 본체 silhouette와 shadow projection 확인(필요시 고정 light 또는 caster on/off 비교 및 픽셀 ROI/깊이 패스 근거). 대표 구조물 1종에서 실제 파괴/복원 및 갱신 확인. 상호 차광·알파 식생·카메라 반투명 등은 영향받는 대표 뷰에 최소 적용. 카메라 밖 caster의 영향은 가능한 headless/작은 실제 재현으로 입증 |
| 비용 | 동일 설정에서 baseline 대비 shadowCalls/triangles, 정적 bake 수(steady/변경), total draw 및 CPU frame/submission, 가능한 GPU 시간 기록. 누락 복원에 필요한 추가량과 비효율 분리. 명백한 추가 중복/매 프레임 재베이크/메모리 누수 반려. 하드웨어 없는 소프트웨어 렌더는 실기 FPS 통과로 보고하지 않음 |
| 회귀/빌드 | 기존 world3d-terrain, world3d-prop-batches, world3d-vegetation-deform, world3d-renderer, world3d-artq-light 및 수정 범위 CTE/HPX/카메라·파괴 회귀 중 실제 활성 계약 검사 선택. 신규 단위/통합 최소 회귀를 topview/tests에 두고 공식 test:full3d에서 소비되게 함. 실제 실행/기준 실패 구별 |

기존 명령은 루트 package.json 기준: 반복 작업 중 영향 테스트만 `node --test topview/tests/<관련>.test.mjs`, 최종 통합 동결 후 `npm run typecheck`, `npm run build`, `npm run test:full3d` 및 빌드 산출물/정식 진입point 확인. 기초 실패가 있으면 기준 SHA에서 동일 재현하고 무관한 기존 실패와 신규 회귀 분리; 테스트를 삭제/완화해 통과시키지 않는다. 수정하지 않은 장의 완주/전수 영상·스샷·실기, 모든 카메라 경우별 별도 캡처, 새 대형 자동 검수 프레임워크는 금지. 실제 그래픽 결함이므로 허공터 전후 실제 렌더는 생략하지 않는다. 감각 최종 수락과 실기 체감은 사용자 플레이에 이관하되 객관 결함은 고친다.

## 4. USP-2 — 성능 및 종결 검수 (실행 결과 포함)

USP-1의 실제 변화와 검증 결과를 바탕으로 잔여 P0/P1만 해소한다. 허공터+입체 지형 밀집/야간/파괴·동적 배우 밀집 대표 장면에서 최종 동일 조건의 steady/dirty 비용을 비교하고, 광원 절두체·원경/근경 섹터·기존 그림자 LOD 및 캐시의 비효율만 필요한 만큼 수정한다. 정적 캐시와 동적 합성 결과가 동일한 caster 집합을 직접 렌더링한 reference와 필요한 픽셀/깊이 범위에서 일치하는지 확인(테스트에서만; 새 제품 경로 아님). 수광이 누락되거나 잘못 투사되는 실체를 공용 정책에서 바로잡고, 성능을 이유로 누락시켰던 그림자/품질을 다시 제거하지 않는다. 사용자가 중요시하는 그림자 분위기와 2막 동굴 천장/아치/복층 확장 가능성 보존.

끝으로 변경된 실제 코드와 전체 요구를 대조, 영향 회귀·공식 빌드 및 배포 상태, 하드웨어 미측정 등 한계를 분리해 종결/보완 여부를 보고한다. 핵심 비교 증거·재현 정보와 원천·회귀만 보존하고 목적이 끝난 일회성 로그·스크린샷·후보는 정리한다.

### 4.1 USP-2 실행 요약 (2026-12-19)

- USP-1의 공통 광학 정책에 복합 재질 그룹, 진짜 투과/블렌드, alpha-cutout 및 자산 생성 시 역할 선언을 보완한다. Three r179의 group depth draw를 사용해 비투사 그룹만 제외하며 원본 재질·메시·색상 패스는 복제하지 않는다. 비물리적 혼/파동/불꽃/표식은 기존 비투사 표현을 유지하고 고체 투사체·휴식터 실체는 기본 정책에 참가한다.
- 화면 밖 배우는 필요한 신체·장비 자세와 깊이는 유지하고, 색상 피드백·루트 내부 효과와 레이어 갱신을 의미 있는 전환에서만 처리한다. 광원/카메라 footprint를 해당 프레임에 공유하며, 정지 시간의 복합 재질·인스턴스·deformation 변경을 실제 깊이 변화로 판정한다.
- 파손·흔들림 중 기존 culling range/Shadow LOD batch를 동적 패스로 옮기고 마지막 동작 완료/복원 시 정적 소유자로 되돌린다. 임시 메시·별도 그림자 시스템은 없다. 대표 파괴 시 정적 bake 13→3, shadow calls 1,222→305, triangles 2,212,951→549,001(18프레임, 1024px, 동일 픽셀); 정지 프레임은 양쪽 모두 0 shadow draw. 허공터 실제 아치, 실제 교량 주야간 split/direct, 복합 재질, 화면 밖 배우의 시각 근거와 알려진 기준 테스트 실패·실기 한계는 [M2 기록](WORLD_3D_USP_M2_REPORT.ko.md)에 정리한다.

## 5. 보존·인계·발행

- 실제 정식 게임과 같은 코드로 수정. 새로운 그림자 모드/ 별도 renderer/실험용 공개 URL 금지. 일반/디버그/허공터/DSS/휴식터에서 RLS의 단일 WebGL Context와 로딩/퇴역 계약 보존. 절대로 저장 호환 판정/데이터 초기화/CTE/HPX/몬스터 및 기예 수치를 이번 작업 이유로 바꾸지 않는다.
- 규모에 맞게 실행·검증. master 최신 변경과 병행 작업 보호, 일반 Git 커밋·비강제 반영, AGENTS 및 RELEASE_OPERATION_GUARD의 기본 구현·통합/Pages 정책을 따른다. 사용자가 이번 단계 배포/통합을 제한하면 해당 지시 우선. 기획서만 올라간 현 시점은 앱 구현·발행이 아니다. 1단계 완료 시 원격 commit, CI/공개판 상태는 각각 보고하고 미수행을 성공으로 적지 않는다.
- `WORLD_3D_USP_M1_REPORT.ko.md` (기존 보고서가 있으면 그 안에 갱신)에 기준/최종 SHA, 실제 변경 경로와 삭제된 중복 로직, §3.2 통과/실패/미실행, 캐스터 등록·캐시 invalidation 근거, 동일 조건 비용/시각 비교, 필수 수정을 완료했는지와 USP-2로 넘기는 잔여를 남긴다. 핵심 캡처의 검토 가능 위치를 적되 raw 대량 데이터는 Git에 올리지 않는다.
- 종결 시 INDEX 상태 및 상시 SOP를 최신 실행 근거와 동기화한다. 계획만 존재하는 규칙과 검증된 실행은 구별한다.
