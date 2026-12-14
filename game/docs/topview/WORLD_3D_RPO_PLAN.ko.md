# HONRO RPO — Rendering Performance Optimization · 품질 보존형 메모리/로딩 최적화

- 작성: 2026-12-14
- 상태: 실행 정본. 채택한 변경과 실측·발행 상태는 [RPO 결과](WORLD_3D_RPO_REPORT.ko.md) 참조
- 최초 조사 master: `752e254`; 기획 반영 직전 기준: `fc28499f63e5bfd0e9d9d360119b7c1e58ff33ed`. 착수 시 최신 원격과 병행 변경을 다시 확인한다.
- 선행 과업: [RLS 계획](WORLD_3D_RLS_PLAN.ko.md) · [결과](WORLD_3D_RLS_REPORT.ko.md). RLS의 단일 Context, 렌더 생명주기, 상태 보존형 장애 복구를 유지한다.
- 목표: 동일한 그래픽과 물리 품질에서 실제 CPU 메모리(정상·순간 피크), GPU 자원 비용, 첫 진입·장 전환·허공터 왕복 로딩 시간 및 병목을 줄인다. 향후 더 좋은 그래픽과 큰 지형을 감당할 여유를 확보한다.

## 0. 사용자 결정 및 금지 사항

**동일한 결과를 만드는 비용을 줄이지, 결과의 품질을 낮춰 비용을 줄이지 않는다.** 해상도 저하를 기본 최적화 수단으로 사용하지 않는다. 정상 실행의 렌더 해상도/DPR 정책, 텍스처 원본 크기, 지형·캐릭터 메시/실루엣, 피부·복식, 애니메이션, 재질·광원·그림자 해상도, 수면·낙수·식생·VFX와 카메라 의도를 유지한다. 그래픽 삭제, 저폴리곤/저해상도 일괄 전환, 가시적인 LOD 강제, 픽셀 예산 추가 축소 금지. 기존 RLS의 저해상도 적응은 실제 과부하/복구를 위한 안전장치로만 유지하며 성능 개선의 증거로 사용하지 않는다. A/B는 동일 drawing buffer, DPR, 그림자, 품질 설정으로 수행한다. 손실 압축은 원본 해상도를 유지하고 실제 주요 카메라에서 식별 가능한 열화가 없을 때만 채택한다. 승인 원본은 보존한다.

HPX·CTE·탄도·AI·기예·턴·접지·충돌 정밀도와 저장/진행/여정첩, 일반/디버그 분리, 허공터 자유 수련, 출정/DSS 연속성은 hard gate다. 단일 WebGL Context(퇴역/복구 포함) 원칙을 깨거나 별도 GPU 사전 렌더러를 부활시키지 않는다. 신규 기술 자체가 목표가 아니다. WebGPU 전환, 렌더 그래프/ECS, 범용 allocator, 전면 엔진 교체, 전역 리소스 관리자 프레임워크, 대형 성능 대시보드, 미술 재작업 및 허공터 리뉴얼은 제외한다.

## 1. 현행 근거와 baseline

RLS 보고의 Chromium/SwiftShader 결과: 정비 반복 630회에서 예상 외 loss 0, peak Context 1. 03↔04 최종 반복의 post-GC JS usedSize 428.34~429.81 MB, backing 129.57~129.99 MB. 05·03 CPU 캐시 표본 JS 583.37 MB, backing 148.04 MB(합산값은 OS RSS나 VRAM이 아님). 03 정비 그래프의 텍스처 RGBA8 환산 195.58 MB, geometry 속성·인덱스 17.47 MB, 367 geometry/89 texture/61 program. 초기 추정 2K mip 텍스처 5장 약 111.85 MB. 이전→RLS 타이틀~03 준비 표본 12.4→16.7초, 장 재진입 14.7~24.3초. 소프트웨어 래스터·다른 준비 시점·부하의 영향을 포함하므로 이를 현재 실기 FPS 또는 인과관계/개선률 확정으로 취급하지 않는다. Android 실기 미검증.

최신 코드 후보:
- `topview/src/world3d-actors.mjs` loadWorldActors: 월드마다 manifest fetch, GLTFLoader, models/pending Map, GLB parse, motion pack read/apply. 기본 chapterModels 11종 일괄 준비. 동일 배우 재로드 및 중복 decoded 원천 후보. 실제 주인공 네 GLB+motion 약 27.5 MB(조사 시 디스크 크기).
- `world3d-materials.mjs` terrainMaterials: 월드별 TextureLoader/Map. 원천 이미지 공유와 월드별 가변 uniform 분리 후보. props/object-art/VFX는 기존 공유 캐시가 있으므로 먼저 재사용/상한/해제 검토.
- `install.mjs` loadField: gzip JSON→packet→collision→map/scene, 준비 장 2개/추가 packet 1개/image 96개 개수 제한. `world3d-view.mjs` terrain/props/actors/VFX를 첫 준비에 동시 구축. 준비 범위와 메모리 피크 분석 필요.
- `topview/tools/build-cte-campaign.mjs`: 출고 packet gzip(JSON.stringify). 03 약 6.44 MB, 05 약 8.94 MB 압축 파일(조사 시). `world3d-terrain.mjs` geometryFor, `cte/terrain-finish.mjs`: 숫자 배열에서 typed buffer, UV/normal/paint/index 등 정적 계산. `world3d-collision.mjs` createTriangle/buildWorldCollision: 삼각형별 다수 객체 및 bucket 참조. 실제 heap 지배 여부 미확정.
- `world3d-renderer.mjs`/lighting: 단일 Context owner, 퇴역과 새 업로드, 동기 compile 경로. Shader/업로드 재비용 가능성. `topview/characters` Three.js 0.179.1 및 기존 MeshoptDecoder.
- [PERF-VEG](WORLD_3D_PERF_VEG_PLAN.ko.md) 기반 instancing/배치/LOD가 이미 존재한다. 기존 효과 검증과 누락 비용에 집중한다.

착수 시 최신 master를 동일 조건의 비교 baseline으로 동결한다. RLS 역사 표본은 참고만 한다. 대표 01 주막/출정, 03 정비, 05 대형 지형, 03↔05 및 허공터 왕복을 활용한다. 동일 장·프로필·카메라/애니메이션 시점·DPR/viewport·품질·브라우저/기기·캐시 상태를 명시한다. cold(새 세션/정의한 네트워크 캐시)와 warm(동일 세션 재진입)을 구분. 짧은 반복 3~5회 이상 median/편차(충분한 표본에서 p95), post-GC heap 및 자연 실행 peak를 분리한다. OS/브라우저 process memory와 GPU 추정은 가능한 경우에만 따로 측정한다. `performance.mark/measure`, 기존 HonroTopview.rls(), CDP heap snapshot/allocation sampling, 필요한 소규모 계측을 사용한다. 네트워크/압축 해제/JSON·GLB·모션 decode/충돌 index/terrain finish/Scene build/GL 업로드/compile/첫 정상 frame/입력 가능 시점의 실제 critical path를 구분(병렬 구간 합산 금지). 초기 분석만 하고 작업 종료하지 않는다.

## 2. 공용 자산 공유 및 필요 시점 로딩 — 필수 우선 구현

기존 GLB/텍스처/모션/prop cache를 살려 동일한 불변 원천을 장별로 재파싱·디코딩·복제하지 않게 한다. manifest/버전/GLB 및 motion hash/변환 옵션/텍스처 URL·색공간·sampler 등 자산 동일성의 실제 기준을 사용한다. 같은 이름의 다른 asset/variant를 잘못 공유하지 않는다. in-flight promise dedup, 실패 후 재시도, stale 요청 차단. 로딩/캐시 hit/miss/decoded count, 고유 buffer/image bytes를 확인한다.

- 원천 Geometry, 원천 Texture/Image, AnimationClip/Motion Pack, 불변 모델 데이터 공유. 배우 Skeleton·bone texture·mixer·자세·actor state·가변 material/uniform/전용 VFX는 독립. 기존 actorFinish, 담허 지팡이/휘겸 검/Signature Arms, 모션팩·HCE 정본 해시를 보호. 원천 변환이 필요한 경우 동일 변환 조건에서 1회 실행하고 월드/배우별 mutation을 분리한다.
- 공유 CPU 데이터와 활성 GPU 업로드/scene owner의 생명주기 분리. 월드 종료가 다른 CPU 소비자를 파괴하지 않으며, 마지막 활성 소비 종료에서 RLS의 GPU dispose 보장. ImageBitmap.close 등은 마지막 실제 소비 종료 후. Context loss 후 원천으로 정상 재업로드 가능. 무한히 커지는 전역 cache 금지; 기존 owner/eviction을 확장하고 실제 사용 자원 보호 및 미사용 원천 상한을 둔다.
- 현재 표시/휴식터에 필요한 모델, 현재 장의 전투·컷씬·증원·소환·장비/VFX에 필요한 모델, 다음 장 자원을 구별한다. 실제 campaign manifest, actor identity, spawn/소환/컷씬 의존성 기반의 보수적인 목록으로 첫 화면의 불필요한 일괄 로딩 제거. 첫 사용 전에 준비 완료, 전투 중 사라진 배우/placeholder/기예 첫 발 지연/연출 생략을 개선으로 인정하지 않는다. 허공터의 모든 캐릭터/기예 자유 변경과 기존 fallback 보존. 실제로 필요하지 않은 모델/원천을 사전 확보하지 않되 누락 위험이 있는 경우 최소 보수적 선행 준비.
- props/terrain image의 이미 존재하는 cache 중복과 decode를 조사하여 필요한 부분만 통합. 새로운 범용 캐시 프레임워크를 만들지 않는다.

## 3. Compact World Data 및 정적 사전 계산 — 실제 heap/critical path 중심

HMAP/CTE 편집 원천과 판정 surface를 유지하고 출고 runtime 표현만 효율화한다. 1차로 원본 packet/중간 Array/typed buffer/Scene graph의 중복 보존, 불필요한 복사, 파생 데이터의 수명부터 제거한다. Float64가 필요한 HPX·collision 계산은 유지하고 렌더용 데이터는 기존 Float32 표현을 보존한다. 정점의 위치·ID·순서/동률 판정·경계·정밀도를 변경하는 최적화 금지.

- `cteTerrainFinish` 등의 정적 UV·normal·index·paint·wet mask·기타 반복 생성이 큰 병목이면 기존 컴파일러 단계로 이동한다. 같은 입력·compiler/version에서 deterministic output, byte/의미 parity 검사. 오프라인 준비비용과 런타임 절감 구분. editor commit/F5/정식 build가 같은 의미의 원천을 사용하고 저장 revision을 표현 변경만으로 불필요하게 무효화하지 않는다.
- 대형 numeric arrays의 JSON parse와 복사가 지배적이면 작은 versioned JSON metadata+typed binary buffers 또는 기존 포맷의 선택적 개선을 실증한다. Float64/Float32/정수 타입·endianness·alignment·길이/범위 검증, 원본 수치 보존, 불일치/구버전 안전 처리. 기존 Meshopt의 lossless encoding/decoding 활용은 이득이 입증될 때만. quantization/triangle simplification은 이번 범위 아님. 두 포맷을 불필요하게 계속 상주시키지 않는다.
- 충돌 삼각형/공간 bucket이 heap의 큰 비중을 차지하면 SoA/packed index/정점 exact dedup/공통 속성 ID와 기존 API의 최소 변경을 검토한다. triangle ID·surface ID·planar edge·정점 exact equality 및 face identity가 필요한 소비자, support/sweep/solid/footprint/trajectory/AI/다층 구조의 결과/순서를 보존한다. 고정밀 계산과 lazy sweep caches 보존. 전체 collision rewrite나 새 물리 엔진을 기본 해법으로 삼지 않는다. 기존 대비 대표 수치/성능이 악화되면 채택하지 않는다.

**CTE-A 병행 경계:** [CTE-A 계획](WORLD_3D_CTE_A_PLAN.ko.md)은 적응형 형상/삼각분할·수계/실제 정합의 소유자, RPO는 동일 형상에 대한 표현/로딩/메모리의 소유자다. 최신 진행 브랜치/보고 및 공통 모듈 변경을 확인하고 담당자와 충돌하는 schema/컴파일러 변경을 먼저 조율한다. CTE-A A1/A2 격리·A3 발행 정책을 침범하거나 미승인 geometry를 정식 출고하지 않는다. 같은 기준 지형에서 RPO 효과를 측정하여 CTE-A triangle 감소 효과와 혼동하지 않는다. 필요 시 decoder/공유 자원/런타임 쪽부터 독립적으로 구현하고 큰 packet 이행은 호환성 검증 후 채택. 보호 발행판의 immutable packet/코드/URL은 release SOP대로 유지한다.

## 4. GPU 텍스처 최적화 — 동일 해상도, 품질 우선

고유 Texture/image/source, texture role/sampler/colorspace, 크기/채널/포맷/실제 mip levels, 사용 카메라, duplication, 업로드/디코딩 비용을 인벤토리한다. 큰 자원부터 공유/중복 제거 및 불필요한 채널·정확한 포맷 개선. RLS rgbaBytes는 추정일 뿐이고 compressed texture를 RGBA8로 다시 계산한 숫자를 절감의 증거로 사용하지 않는다. 실제 선택된 GPU block format과 mip별 bytes를 추정/확인하여 fallback과 구별한다.

- KTX2/Basis Universal의 고품질 UASTC를 우선 후보로 실제 상위 텍스처 몇 개에서 검증한다. 동일 해상도와 mip/필터/anisotropy, sRGB vs linear, UV 방향, normal scale/alpha/roughness/PBR channel 의미 유지. ETC1S 등은 단순 color map에서 품질이 검증된 경우만. UASTC도 손실 압축이므로 무손실이라고 부르지 않는다. normal angular error, alpha coverage/edge, 색·재질·근경/전술 카메라의 비교 및 눈에 띄는 artifact 검사. 캐릭터 얼굴·헤어·복식·금속 등 민감한 자산은 기준 미달 시 원본 유지. CTE ID/paint/물성/mask/정확한 데이터 texture 등 수치 의미가 있는 자원에 손실 압축 금지. 새 그래픽 변환 도구는 재현 가능한 offline build step으로만.
- 기존 Three.js 버전에 맞는 KTX2Loader/transcoder, capability는 **현재 단일 Renderer**에서 얻는다. 지원 포맷 확인을 위한 추가 Context 생성 금지. CPU 준비는 renderer 없이 가능한 원천 확보로 나누고 실제 transcode/upload는 안전한 owner와 연동. WebGL loss/재생성 후 재선택/재업로드 가능, unsupported/실패 시 원본 포맷 안전 fallback. worker/transcode 동시성·피크·캐시 및 WASM 정식 Pages 경로/보존 계약 확인. 기존 GLB/HCE와 원본을 보호하고 필요한 경우 별도 파생 runtime asset과 동일 외형/해시 대응을 둔다. KTX2 지원을 위해 Three.js 전체 버전 교체 금지(필수라면 별도 근거/검토).
- 2K RGBA8 full mip 한 장 21.33 MiB, 8bpp 약 5.33 MiB(이론적). 5장 기준 약 80 MiB(약 84 MB) 차이. 실제 GPU 포맷·mip·압축 결과·fallback·transcode 비용은 실측/추정 구분. 압축률보다 품질·전체 피크/로딩 개선을 우선. 대표 실제 적용을 검증한 뒤 효과가 있는 자산에만 확대한다. 품질 또는 성능이 나쁘면 해당 후보를 채택하지 않고 이유를 보고한다.

## 5. 로딩 경로와 렌더 비용 — 기존 구조 활용

단계별 계측 후 가장 큰 critical path부터 개선한다. compressed/network fetch 및 공용 자산 확보(light preparation)와 decoded scene/collision/CPU full preparation을 분리하고, 현재 월드의 정상 실행과 피크를 기준으로 캐시 우선순위를 조절한다. 필요 시 비용 기준의 단순 상한 또는 모바일에 lighter next-world preparation을 적용하되 메모리를 줄여 로딩을 크게 악화시키는 단순 폐기는 금지. 사전 준비 작업이 현재 입력/프레임을 장시간 막지 않게 한다. 실제 취소/빠른 전환/늦은 비동기 완료와 RLS ownership을 보존. 기존 오프닝·출정 등 연출 의도와 입력 가능 시점을 유지하며 로딩을 단지 숨기는 것으로 개선을 보고하지 않는다.

RLS는 장 교체 시 renderer를 재생성하므로 공용 GPU 업로드/compile이 반복될 수 있다. 먼저 공용 CPU 원천·정적 계산·필요 모델 준비를 개선한다. 실제 업로드/compile이 계속 큰 병목일 때만 persistent single Renderer의 Scene handoff 및 안전한 shader warm/compileAsync를 제한적으로 실증한다. Context peak 1, active owner/generation 1, 이전 월드 전용 GPU 자원·그림자·wrapper·viewport·tone mapping·custom uniforms/async work의 해제/리셋, 공용 원천의 안전한 재사용과 Context 복구를 증명해야 채택. RLS에서 제거한 unbounded compile polling과 stale callback을 부활시키지 않는다. 입증 실패 시 현행 RLS 유지. Worker/streaming/persistent renderer 등 복잡한 변경은 실제 병목과 이득을 확인한 경우만.

동일 품질에서 기존 prop batches/instancing의 누락, 같은 geometry/material의 중복 제출, 정적 행렬/배치/속성 갱신, 실제 화면/그림자/반사에 기여하지 않는 객체의 culling을 조사한다. 실제 렌더 결과·포격 가시성·그림자·cutaway·VFX를 유지. 기존 LOD/culling 정본과 경쟁하는 시스템 금지. main thread stall/GC/draw calls/visible triangles/프레임 간격의 대표 개선을 측정한다. 프레임 제한이나 품질 저하를 성능 개선으로 계산하지 않는다.

## 6. 완료 조건 및 집중 검수

한 세션에서 공유/중복 제거를 필수 구현하고, 계측상 큰 나머지 병목에 실효적인 최적화를 실제 적용한다. 모든 후보를 기술 목록 때문에 무조건 구현하지 않는다. 다음 목표는 **초기 지향치**이며 동일 조건의 baseline에 따라 타당성을 보고서에 명시한다. 목표 미달/상충 지표는 숨기지 말고 원인 및 합리적인 추가 최적화 또는 비채택 근거를 기록한다. 목표를 맞추기 위한 품질/정밀도 하향 금지.

| 항목 | 초기 지향치/수락 기준 |
|---|---|
| CPU memory | 주요 동일 상태의 post-GC heap/backing 및 피크를 분리해 약 25% 감소 지향; warm cycle에서 무한 증가 없음. 단순 다른 지표/캐시 상태 비교 금지 |
| GPU texture cost | 동일 대표 scene에서 실제 포맷 기반 추정 약 30% 감소 지향, 원본 해상도/시각 품질 유지. 압축 미지원 기기 fallback 및 피크 확인 |
| cold first entry | first normal frame 및 input-ready median 약 20% 단축 지향 |
| warm stage re-entry | median 약 30% 단축 지향. 03↔05 및 허공터 왕복; cold/warm 분리 |
| 동일 품질 | 동일 drawing buffer·카메라·조명·그림자·텍스처 해상도·모델 및 환경. lossless 변화는 수치/의미 parity, 압축 후보는 실사용 카메라 비교. 비상 품질 저하로 인한 수치 이득 제외 |
| RLS | 단일 Context peak ≤1, 반복 장 교체·패널/허공터 진입·복귀, 강제 loss/restore·fallback·stale async·공유 asset 해제 회귀. 상태/저장 보존 |
| 게임/도구 | 01 주막/출정, 03 정비, 05 대형 지형/낙수 대표, 허공터 캐릭터/기예 자유 변경, HPX/CTE 접지/탄도/판정·컷씬·저장/로드·에디터/F5/배포 보존. 실제 변경 관련 테스트/타입/공식 build |
| 유의한 회귀 | 동일 조건에서 다른 핵심 지표의 반복 가능한 10% 초과 악화는 원인 파악·완화 또는 명시적 근거/사용자 승인 전 출고 금지(초기 guard). 이미 알려진 신규 객관 결함은 해결 후 출고 |

동일 기준의 전후 표본, 측정 명령, 변경별 기여, 실제 cache/asset count, 병목 breakdown, 채택/비채택 결정, 원본 보존·품질 증거를 보고한다. 사용자 기기의 하드웨어 계측 불가 시 Android/실 GPU 미검증을 명확히 기록한다. SwiftShader는 구조/대표 A/B 검증이지 실기 FPS/발열/VRAM 증거가 아니다. 큰 검수 프레임워크/전 장 클리어/매 변경 반복 브라우저 촬영은 금지. 이전 RLS에서 남은 구형 테스트 4건은 관련 있는 경우에만 현행 계약과 대조하며 근거 없이 삭제/통과 표시하지 않는다.

## 7. 장기 단일 과업 운영과 발행

한 신규 Codex 세션에서 baseline → 구현 → 관련 검수 → 수정 → 최종 통합/발행을 완결한다. 위 영역은 우선순위 및 내부 체크포인트이지 사용자에게 별도 단계 인계/승인 요청을 위한 분할 과업이 아니다. 실제 계측에 따라 내부 순서를 바꿀 수 있다. 계획만 작성하거나 실험 후보만 남기고 종료하지 않는다.

필독: `AGENTS.md`, `game/docs/INDEX.md`, `game/docs/RELEASE_OPERATION_GUARD.md`, RLS 계획/결과 및 CTE-A의 현행 경계. 별도 worktree/branch에서 병행 CTE-A·캐릭터·기예·Signature Arms 등 최신 원격과 변경을 보호한다. 완성 단위마다 일반 commit/non-force push. `game/docs/topview/WORLD_3D_RPO_REPORT.ko.md`에 실제 baseline, 진행·검수·결정·미해결·다음 행동을 지속 기록한다. compaction/중단 이후 보고서·실제 git 상태를 근거로 이어 간다. 실패 시 진단을 바꾸고 검증을 반복한다. 객관적 권한/환경/설계 충돌 등 진행 불가 시에만 BLOCKED 사유/재개 조건을 기록하며 안정판을 보존한다. 시간 소모만으로 과업을 완료 처리하지 않는다.

최종적으로 품질·물리·RLS hard gate 및 직접 관련 회귀 통과, 성능 목표 및 한계 보고, 최신 master 비강제 통합, 공식 build와 GitHub Pages 실제 성공, 정식 게임 https://sys8994.github.io/honro/ 부팅·대표 변경 동작 확인, 정본/SOP/AGENTS에 확정된 지속 규칙만 간결히 반영하고 INDEX/보고서를 갱신한다. 이전 성공 발행의 immutable graph(7일/최신 2개)와 편집 원천·정식 asset을 보존한다. 원시 계측/캡처는 _local 또는 Actions artifact, git에는 재현 명령 및 Markdown 결과만. Android 실기 불가와 배포/브라우저 검증을 구분한다.

## 공식 참고 자료

- [Three.js Object Disposal](https://threejs.org/manual/en/how-to-dispose-of-objects.html), [Cleanup](https://threejs.org/manual/en/cleanup.html), [WebGLRenderer](https://threejs.org/docs/#api/en/renderers/WebGLRenderer), [KTX2Loader](https://threejs.org/docs/#examples/en/loaders/KTX2Loader)
- [Khronos KTX2 Specification](https://github.khronos.org/KTX-Specification/ktxspec.v2.html), [KTX Software reference](https://github.khronos.org/KTX-Software/libktx/index.html), [glTF KHR_texture_basisu](https://github.com/KhronosGroup/glTF/tree/main/extensions/2.0/Khronos/KHR_texture_basisu)
- [Meshoptimizer](https://meshoptimizer.org/), [Chrome DevTools Memory](https://developer.chrome.com/docs/devtools/memory-problems)
- [OpenAI Codex long-horizon tasks](https://developers.openai.com/blog/run-long-horizon-tasks-with-codex), [Using Goals in Codex](https://developers.openai.com/cookbook/examples/codex/using_goals_in_codex)
