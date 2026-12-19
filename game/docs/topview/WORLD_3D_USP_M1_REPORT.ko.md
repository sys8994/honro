# USP-1 — 공통 그림자 정책과 정적 캐시 갱신 구현

2026-12-19 KST · [정본 기획](WORLD_3D_USP_PLAN.ko.md) §3.2. 최초 기준 `6ac8845c1b63db3f2ec937ad49625b839b441aae`. 검증한 코드의 통합 기준은 별도 GUIDE-STEADY 병행 변경 `d3d8041c53bbf37b0bb4dbfad3fae2e3f4fcca8c`를 보존한다. 이 보고서는 함께 커밋되는 변경 집합을 지칭하며 자체 커밋 SHA를 추정하지 않는다. USP-2 범위는 착수하지 않았다.

## 현행 소비 경로와 소유권

| 실제 생성/소비 경계 | 이전 결함/정책 | USP-1 정본 |
|---|---|---|
| 정식 전투·허공터·정식 디버그·F5: world3dScene → buildWorldTerrain → worldLight | 지형 key 5종 allowlist, sector에 수광만 복사 | 물리적 일반 면은 생성 시 투사/수광; bodyRock, CTE deck, boundaries와 향후 일반 키 동일. 수면 수광 전용, 물보라/비가시 지지면 제외. 섹터 분할 후에도 동일 |
| worldPropBatches / world3d-props | color/shadow LOD 분리, 내부 가림이 proxy도 삭제 | 광학 판정으로 proxy 참가, layer 7 독점; 실제 파손·변환·deform만 revision. 카메라 가림은 color만 변화. 움직이는 장식은 동적 그룹 |
| WorldActors / signature-arms / Sodan 시점 / litter·휴식터 | light가 배우 root 최초 방문 때만 플래그 덮어쓰기, 카메라 밖 body 소거 | 제작/교체 시 동일 정책; 화면 밖 광원 영향 actor는 layer 8에 depth-only, 화면·선택/소리와 분리. 기예/상태 발광·보조 연출은 비투사 |
| world3d-boundaries / sceneryMotion | 경계 변형은 geometry만 업데이트, cache revision 누락 | HPX 파손/복원 pose 변경이 terrain revision에 합류; 잔해와 효과의 실제 크기/역할을 구분, dust 등 비투사. 기존 인스턴스 유지 |
| DSS: createDssView → worldLight | 고정 시점과 자체 메시 플래그 | 실제 표면·광학 정책 공유. 움직이는 소나무 depth shader에도 동일 변형. 정적 내용 재사용 |
| 휴식터·주막·컷씬 / 환경·원경·장식 | 자체 메시별 설정·기존 수광 전용 환경 | 실체/수광 전용/시각 효과 역할을 생성 경계에서 선언. 주막 갱신 제한 및 조도 유지 |
| world3d-light / artq-light | terrain 이름·root 최초 방문 기반 설정, prop revision만 cache dirty | 두 정적 소유자 revision + 광원/투영 + map 크기. WebGL2 color/depth blit과 Three 절두체, 1024/2048 유지. 다중 광원은 직접 pass, 필요 spot의 변경 갱신. layer/visible/matrix hook 복구 |
| world3d-cave-lights / 에디터 | 보조광은 실제 영향 반경 컬링, 별도 저작 화면 | 4개 고정 상한을 되살리지 않음. 에디터 저작 화면/캐릭터 도구는 별도 preview; F5 정식 게임은 위 공통 소비 경로 |

`world3d-shadow.mjs`: 광학적 기본값과 surface / receiver / none / color / proxy 역할. material visibility, alpha test, 투명도·depthWrite·transmission, unlit/shader 여부를 사용한다. 실제 색상 가림은 광학 원본의 투사 계약을 바꾸지 않는다. 동적 메시가 생성·교체되면 등록 시 적용한다. 유형이나 ID별 추가 allowlist는 없다. 광원별 실행/dirty는 light가 소유하고 플래그를 덮어쓰지 않는다. 기존 CTE/HPX 원천, 저장, 충돌/판정, 해상도·조도·그림자 강도 및 광원 반경 변경 없음. Full 3D SOP에 지속 계약을 추가했다.

## 실제 검증

**허공터:** 정식 게임 title → startTraining, 실제 practice-act1 packet과 배우 GLB. WebGL2 SwiftShader, 그림자 1024, 1000×597 canvas, camera (47,25,73) → (66.5,4,48.5), 970분 clear, 동일 광원·설정. 진단 캡처 시 카메라 및 배우 위치만 동일하게 고정, 게임 데이터/배포 코드에는 진단 로직 없음. bodyRock (37,524 triangles) cast:false/receive:true → true/true, cteDeck 12개 삼각형도 false/true → true/true. 기존 절벽/지면 유지, 물 투사 없음. 실제 암반 오른쪽 그림자 footprint에 설오를 같은 지점 (78.811,2.816,55.670)으로 두면 배우 상체 ROI (805–813,270–282)의 평균 RGB 밝기 37.71 → 25.65, 지면 ROI (815–825,300–310) 44.18 → 31.25. 무관한 전경 (420–480,445–490) 40.37 → 40.37. 본체/지면/배우의 차광과 기존 주변 밝기 유지 확인. 캡처: `_local/usp/baseline-actor.png`, `candidate-actor.png` (정식 렌더 버퍼). 원시 증거는 Git에 올리지 않음.

**대표 구조물:** 실제 1막 4장 CTE packet의 west-pass-wing 목책 내부 4개 segment. 진단 격리 scene에서 production terrain/HPX scenery.restore(실제 저장 파손 상태)/sceneryMotion/worldLight로 파손 상태 적용, 새 전투 상태로 복원; 입력·충돌 코드는 바꾸지 않음. 초기→파손→복원 revision **1→5→9**, staticBakes **1→2→3**, 각 정지 반복 프레임 0 shadow draw. 파손 후 14,490 픽셀 변화, 복원 후 초기 RGBA 픽셀과 완전 동일. 동일 caster set에서 split vs 직접 pass도 픽셀 완전 일치. 실제 light footprint 검사에서 카메라 절두체 밖의 상자(25,3,30)–(26,6,31)는 색상 카메라 false, light 영향 true. HPX 실제 충격/파손/지지·저장 회귀는 scenery-impact에서 별도 검증. `_local/usp/structure-{0,1,2,3}.png`, `structure.json`.

### 비용 — 누락 복원과 캐시 절감 분리

허공터 동일 설정의 구형(누락) vs USP-1 비교:

| 계측 | 기준 | USP-1 |
|---|---:|---:|
| 정지 color draw / triangles (전체) | 110 / 246,905 | 110 / 246,905 |
| 정지 shadow draw / triangles | 0 / 0 | 0 / 0 |
| 마지막 동적 depth 제출 (정적 재사용) | 38 / 111,302 | 54 / 165,964 |
| dirty depth 제출 (정적+동적) | 157 / 198,887 | 175 / 291,085 |
| 정지 CPU frameWorkMs (단일 소프트웨어 샘플) | 18.0 | 10.3 |
| 정적 재베이크 | 기존 별도 카운터 없음 | 초기/카메라 스냅 뒤 2, 명시 dirty 후 3 |

추가 92,198 dirty triangles 중 37,536은 bodyRock/deck 기하, 나머지 54,662는 동적 실체(광원 footprint 및 신규 올바른 caster). 기존 누락과 동일 성능이라고 해석하지 않는다. 그림자-only 배우의 유지로 추가 geometry/texture resident가 관측될 수 있다. 품질 저하식 제거 금지. 계측 `_local/usp/{baseline,candidate}.json`; baseline dirty 샘플은 다음 steady로 넘어가 lastShadow*을 사용했다. CPU 단일 샘플은 GPU/실기 FPS 개선 근거가 아니다.

목책 동일 올바른 집합: 직접 반복 렌더 22 shadow calls / 87,298 triangles vs split 최초/dirty 22 / 87,298, steady 0 / 0, 동일 픽셀. CPU shadow submit steady 직접 0.4ms vs split 0–0.4ms (SwiftShader, 단일 샘플); GPU timer 미측정. 캐시의 정상 동작/불필요한 정적 재제출 없음은 입증했으나, 다양한 전장의 실제 GPU frame-time/동적 caster 추가 비용은 USP-2의 계측 후보.

## 회귀와 완료 기준

- 신규 `topview/tests/world3d-shadow.test.mjs` 5개: 광학 역할/new key, 정식 practice packet + sector, 경계 변형·복원·색상/no-op, proxy/카메라 가림/갱신, 실제 worldLight submission spy(정적·동적·projection·late actor·제거와 layer 복원). 전체 테스트에 자동 포함.
- terrain, prop batches, vegetation deform, renderer, artq light, scenery-impact 영향권 검사 49/49. 신규 5/5. typecheck 및 공식 build 통과. 빌드 중 Node 버전의 무의미한 물방향 float 반올림과 과거 native graph 만료 삭제는 범위 밖으로 복구(지도 원천 보존).
- 전체 test:full3d: 1,024개 중 1,020 통과 / 4 실패(1개는 sparse checkout 누락이므로 해당 fixture 추가 후 CHAR-FINAL 단독 통과). 나머지 3개는 변경 전 기준 소스에서도 동일 assertion 실패: player-feedback-20261206의 arrow scale, sfx-field의 equipment 반복 클릭, worldcraft-terrain의 Pine Gate 해시. 삭제/완화하지 않음. 그림자/HPX/CTE 관련 신규 실패 없음.
- 핵심 기술과 시각/캐시 게이트 충족. 범용 GPU 속도, 실제 단말 체감, 전 장 미술 주관 수락은 주장하지 않는다. 성능 변화의 마감과 대표 야간/복층/배우 밀집 계측은 후속 USP-2 위임 시 수행. 원격/Pages는 최종 반영 결과를 별도로 확인한다.
