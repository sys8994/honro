# HLS — 시간대·날씨·대기·조명 통합 개선 실행계획

- 작성: 2026-12-07 KST. 상태: 사용자 승인 실행계획의 역사 기록. 현행 구현·검수 결과는 [HLS 결과](WORLD_3D_HLS_REPORT.ko.md)에 기록.
- 조사 기준 master `3b249f68d5b4b8274bc9ed332b68f8cde28dbb63`. 착수 시 최신 origin/master와 병행 변경을 다시 확인한다.
- 정본: [환경 미술](WORLD_3D_ART_PLAN.ko.md#hls--시간대날씨대기조명-2026-12-07), [하늘·원경](WORLD_3D_SKYLINE_PLAN.ko.md), [시간](../TIME_OF_DAY_PLAN.md), [01 주막 V4](WORLD_3D_ACT1_TAVERN_DEPARTURE_V4_PLAN.ko.md)의 최신 HLS 연계 조항. [INDEX](../INDEX.md), [AGENTS](../../../AGENTS.md), [발행 SOP](../RELEASE_OPERATION_GUARD.md), [지도 제작 SOP](WORLD_3D_MAP_DRAFT_SOP.ko.md), [CAVE-1](WORLD_3D_ACT2_INFRA_PLAN.ko.md) 중 변경 관련 조항을 적용한다.
- HLS는 작업명이며 새 엔진이나 두 번째 시계를 의미하지 않는다.

## 0. 문제·결정·범위

01 포격 화면에서 흙길·풀·절벽·배우는 거의 검게 가라앉고 멀리 회청색 안개가 밝아 흐린 낮처럼 보인다. 어두운 분위기와 가독성이 양립해야 한다. **어둡지만 보이는 세계**: 밤은 명암 위계·색온도·그림자·거리 감쇠로 표현한다. 실제 이동 지형·고저차·절벽·엄폐·배우/적·조준/탄도/위험 표식은 읽히게 하고 비전투 숲·심연·천장 등은 어둠을 유지할 수 있다. 등불이 없는 산길도 플레이 가능해야 한다. 근경보다 밝은 국소 천체·역광 자체는 허용하되 넓은 원경만 낮처럼 뜨지 않는다.

기존 서사 시간대와 연동한 자연스럽고 아름다운 하늘, 맑음·구름·안개·비, 판타지 환경 입자를 공용 저비용 방식으로 제공한다. 주막은 따뜻한 해질녘, 01 전장은 검붉은 잔광과 더 어두운 밤의 전조로 대비하며 01~03 시각을 조금 늦춘다(§3). 장래에 날씨/환경이 이동·기예 등에 영향을 줄 수 있도록 경계를 설계하되 이번 release의 전투 수치는 변경하지 않는다. 기존 1막 정식 지도/CTE/HPX/스킬/저장/컷씬/카메라와 후속 막 서사를 보존한다. 오버엔지니어링 금지: 현행 조명·하늘·VFX·음향을 재사용하며 새 기상 엔진/실시간 GI/volumetric cloud·fog/대형 후처리/별도 편집기·실험 지도는 만들지 않는다.

미술 참고: [Ghost of Tsushima — Lighting, Atmosphere, and Tonemapping (SIGGRAPH 2021)](https://advances.realtimerendering.com/s2021/jpatry_advances2021/index.html)의 지각·미술적 조명/대기 관계, Diablo IV의 어두운 던전과 전투 가독성, Elden Ring의 국소 광원, Baldur's Gate 3의 지하 발광 환경. 고비용 기술·타 게임 색감을 복제하지 않고 한국 산수·먹청/회녹·화강암·소나무·한지/석등의 정체성을 유지한다.

## 1. 현재 구현과 변경 지점

| 원천 | 조사 사실 및 연동 |
| --- | --- |
| `shared/data/timeline.json`, `shared/runtime/time-of-day.js` | 기존 stage별 day/start/end/endRound/profile/moon, clock:false. targetMinutes는 자정 넘김/상한, minutes는 부드러운 라운드 전환과 재진입 초기화를 담당. 기존 시계 및 저장 복원 유지. 잔존 2D grade/sky를 Full 3D에 중첩하지 않는다. |
| `topview/src/world3d-look.mjs` | noon/afternoon/sunset/night/dawn, Art-Q/narrativeLooks, fixed 장소, yeonmokNight/funeralEvening, ember-dawn. 01/02는 시각이 변해도 고정 key를 반환하므로 고유 미술을 유지하며 시간 보간을 보완. |
| `topview/src/world3d-light.mjs` | worldLight/useLook: HemisphereLight, DirectionalLight, Fog, NeutralToneMapping/exposure, practical gain, shadow, sky.look. tavernBlend/still/preview/artPass 분기와 기존 정적 그림자 cache 보존. |
| `topview/src/world3d-sky.mjs`, `world3d-sky-art.mjs` | 360도 world-ray shader, 해·달·별·구름 noise texture/이동·산릉. 구름 cover가 고정식. moon boolean과 주광 방향으로 천체를 표현하며 3D에서 timeline의 rise/set/phase를 연결하는 경로는 확인되지 않음. |
| `topview/src/world3d-horizon.mjs` | CTE 외곽 연장·canopy/원경, 별도 ridgeMist. sky material toneMapped:false, horizon toneMapped:true이나 근접 표면 부분만 명시적 toneMapping 후 fog 합성. L1~L3의 실제 수광/색공간·노출/안개 차이 점검. |
| `topview/src/world3d-artq-light.mjs`, `world3d-emission.mjs`, `world3d-view.mjs` | 기존 석등/발광·공용 worldLight 및 V4 사건 연결. 다른 실제 소비 경로(DSS/휴식/허공터/컷씬/CTE F5)도 확인. |

01 기존 key: strength 1.08, fill 1.35, exposure .98, fog #4c5966 near14/far62, zenith #30394c, horizon #786874, ridgeMist #53606b. 근경 재질/그림자 수광과 밝은 안개/원경, L1~L3 톤매핑/합성 차이가 원인 후보다. 동일 구도 비교로 확인하고 전체 exposure만 올리거나 내리는 수정은 피한다.

## 2. HLS-1 — 기존 Look의 최소 확장

개념: 장소/서사 Look + 기존 시각 보간 → weather modifier → 가독성 범위 보정 → 단일 resolved Look → 기존 light/sky/horizon 및 환경 입자/음향. 기존 V4 국소 사건·still의 명시적 override 우선권 보존. API/파일 명칭은 기존 구현과 맞추고 중복 소유권을 제거한다.

- `timeline.json` stage entry에 선택적 weather ID(예 clear, broken-cloud, fog, rain) 및 필요 시 강도/round 기준 전환을 추가하는 안을 우선. 지형 격자와 독립. 기존 entry 없는 장·사용자 지도·허공터·still은 유효 기본값 및 고유 Look 유지. 동일 설정을 timeline/HMAP/runtime에 중복 저장하지 않는다. 기존 장소 설정이 더 적합하면 단일 소유권을 명시. 빌드 생성 데이터 직접 편집 금지.
- 날씨 modifier는 cloud coverage/opacity, 직접광 투과·부드러움, ambient fill, 시간별 fog 색상/near/far/mist, 천체 가시성/halo, 입자 kind/intensity 등 소수 scalar/color. 지하/이질 장소는 자체 base palette. 조합별 별도 keyframe 세트나 복잡한 계층은 만들지 않는다.
- 최초는 장별 고정 preset, 필요 시 기존 사건/round의 짧은 전환 1종. 랜덤 기상 시뮬레이션 금지. 시각/날씨가 장·round에서 도출되면 신규 저장 schema 없음. 후속 사건 상태가 필요하면 기존 사건/저장 사용. 전환·재개·재시작·스킵·탭 복귀·reducedMotion에서 상태 일치. 기존 useLook cache에 weather/transition 등 필요한 변경 키 포함. 안정 상태의 매 프레임 새 재질/광원/텍스처 생성 금지.
- 일반/디버그 동일 공식 지도와 환경 소유자. 기존 look preview/CTE 설정의 최소 확장으로 시간·날씨 확인/편집 가능하게 한다. 별도 앱·대형 GUI/새 실행 경로 금지.

## 3. HLS-2 — 시간대·하늘·명암 재설계

### 3.1 최신 01~03 시간표 (2026-12-07 추가 사용자 요청)

주막의 따뜻함과 01 전장의 어둠을 대비하고 02/03으로 자연스럽게 이어지게 한다. 아래는 실행 기획값(사용자가 요청한 '조금 더 뒤로'에 대해 +20분으로 구체화)이며 01~03의 기존 duration/day/endRound와 순서, 나머지 장은 유지한다.

| 구간 | 현행 | 변경 |
| --- | --- | --- |
| 주막 | 18:00 | 18:00 유지 |
| 01 | 18:30~18:55 | 18:50~19:15 |
| 02 | 19:00~19:25 | 19:20~19:45 |
| 03 | 19:30~20:20 | 19:50~20:40 |
| 04~10 | 기존 timeline | 변경 없음 |

01의 주막은 해질녘 따뜻한 하늘/한지등/모닥불, I은 남은 잔광, II 입구 등불 소등과 기존 불길한 환경음·4.2초 야간 전환을 계승. 검붉은 수평선, 낮은 청회색/먹청 하늘과 읽을 수 있는 지면으로 18:50 전장에 연결한다. 50분을 실제 보행 시간과 동일하게 시뮬레이션하지 않고 기존 상징적 서사 전환으로 압축. 실제 경로/속도/사건/대사/HUD/BGM 및 전투 시작 상태는 보존. 02는 검붉은 잔광이 사라지며 깊어지는 밤, 03은 달빛. 01/02의 fixed Look을 시간 진행에 따른 작은 앵커 보간으로 확장하고 03과 경계 연속성을 맞춘다. 구현 시 timeline.json의 01~03 및 이를 실제로 소비하는 하드코딩된 시간/테스트만 수정. 옛 시간표의 assertion을 무조건 유지하거나 구판 시계를 새로 도입하지 않는다.

### 3.2 하루의 색채와 천체

- 새벽: 동쪽의 희미한 청회색 여명에서 따뜻한 아침, 별 fade. 10장 23:00→05:45 자정 통과·붉은 ember-dawn의 서사/round 상한 유지.
- 낮: 녹색·화강암·흙 등 재질 고유색, 밝고 과노출 없는 하늘. 맑은 날 먼 산세/능선이 읽히며 모든 장이 뿌옇지 않다.
- 황혼: 낮은 황적 주광과 차가워지는 음영, 절제된 자주/검붉은 수평선. 해가 진 이후 잔광은 남기고 해 원판이 높이 뜬 듯 그리지 않는다. 전역 오렌지/보라 필터 금지.
- 밤: 어두운 먹청/회청 하늘, 은청색 달빛/별, 자연물의 수광과 음영 구분. 과한 파란 필터 대신 palette/조명/채도로 저조도 인상.
- 기존 1막 달의 rise 19:30/set 07:30/phase .72를 3D 천체에 연결. 01에는 선명한 달 원판 없음, 02 후반에는 월출, 03 이후 달빛. 가시 시각/고도 호/위상 및 별 fade를 단순 수식으로 구현, 천문 라이브러리 금지. 실제 주광 방향과 천체 일치(강한 그림자 방향 포함). 해·달 전환 중 반대 벡터 보간 붕괴/불연속 방지. 날씨로 가려지거나 월출 전에도 환경광으로 가독성 확보. clock:false/closed 공간에는 외부 천체/일주 변화 강제 금지.

### 3.3 근경·중경·원경 균형

- L1 실제 지형/배우, L2 연장 지형, L3 산세/sky를 최종 표시 공간에서 비교. Three toneMapping/fog/colorspace 순서 확인, 이중 감마·노출·안개 금지. 비톤매핑 하늘과 수광 지형을 무조건 같은 셰이더로 만들 필요는 없으나 경계의 색/안개/재질이 자연스럽게 이어져야 한다.
- fog 컬러와 거리/강도를 분리. 시간·광원과 조화되는 공기색, 맑음은 얇은 대기원근(경계 보호), 안개는 먼 산의 대비 감쇠. 실제 포격 영역에서 근경까지 밝은 회색 안개로 덮지 않는다.
- 전술 줌아웃의 Three.js 거리 안개는 날씨가 정한 near/far에 기본 전술 위치보다 뒤로 이동한 거리만 더한다. 외곽 연장 지형의 경계 안개도 이 범위를 공유한다. 시간대·날씨의 원래 색과 범위, 별도 원경 연무 및 컷씬의 거리 안개를 유지한다. 같은 전장 위치의 휠 전후와 원래 안개를 적용한 같은 렌즈를 비교한다.
- 기존 HemisphereLight 하늘/지면색·fill 및 key strength/shadow/exposure를 먼저 튜닝. 과암부 원인이 재질/중복 그림자라면 해당 원인 교정. 모든 면을 평탄하게 밝히거나 플레이어 추적 원형광 금지. 필요할 경우에만 기존 재질에서 아군·적 윤곽 보정(별도 full-screen pass/그림자 없음). HUD·미니맵·조준 표식을 월드 색조로 덮지 않는다.
- 등불·석등·화로는 서사와 위치에 맞는 발광+좁은 local light. V4 입구 실제 소등/발광/조명 상태 보존. 등불 난립·신규 다중 그림자 금지. 동굴 천장·깊은 공동·심연은 어둡게, 바닥/교량·캐릭터는 읽히게. 약한 비물리적 환경광 허용. 이끼·혼불 등은 승인된 장소만 저작.

**2026-12-13 그림자 대비 하한 (사용자 보고: 인게임 그림자가 안 보임).** 그림자는 꺼진 적이 없었다(PC·모바일 공통 1024 깊이맵, 배우·식생·지형 투사). 원인은 1막 대부분을 차지하는 황혼·밤 키(`yeonmokNight`·`funeralEvening`·`night`)에서 하늘 채움광(≈2.1)이 낮은 키광(평지 기준 ≈0.4)을 압도해, 최대 강도의 그림자도 평지를 약 10%만 어둡게 했던 것이다. `world3d-light.mjs keepShadowReadable`은 맑은 날 평지 그림자가 빛의 36% 이상을 가리도록(날씨 key 비율만큼 낮춤) 먼저 그림자 강도를 최대 .88까지 올리고, 부족하면 평지 밝기 합을 유지한 채 채움광 일부를 키광으로 옮긴다(키 최대 3.2배, 채움광 최소 42%). 낮 키는 이미 하한을 넘어 바뀌지 않는다. 그림자 패스·해상도·추가 광원은 늘리지 않아 성능 비용이 없다. 밤 장면은 키광 반대쪽 면이 이전보다 어두워지는 것이 의도된 변화다.

## 4. HLS-3 — 자연 날씨

| preset | 저비용 구현 방향 |
| --- | --- |
| clear | 낮은 구름 coverage, 맑은 원경·얇은 대기원근, 태양/달과 절제된 halo. fog 완전 제거로 지도 경계 노출 금지. |
| broken-cloud | 기존 cloudPixels noise와 world-ray shader의 threshold/opacity/속도, 달·해·별의 구름 뒤 투과율/은빛·황금빛 가장자리. 평균 직접광 감쇠를 완만히 반영. |
| fog | 짧아진 fog 거리와 시간대에 맞는 air/mist, 낮은 대비·넓은 흐릿한 halo로 산란 인상. 해/달 원판 약화, 직접광을 줄이고 부드러운 fill 확보. |
| rain | 흐린 sky와 약한 직접광, 부드러운 환경광, 제한적 가시성·실제 빗줄기와 기존 환경음. 젖은 표면은 기존 uniform/roughness로 안전한 최소 변경 가능할 때만. |

구름 mask로 천체·별을 감쇠하고 맑거나 구름 낀 밤에는 달 주변 silver lining 및 구름 사이로 내리쬐는 듯한 절제된 방향성 빛을 기존 sky shader/소수 저비용 표현에서 시도. 안개는 넓고 흐린 산란 halo. 실제 광원 방향/가시 구름과 맞춰야 한다. volumetric raymarch/god-ray 후처리/추가 render target 금지. 광선 모사가 어색하면 과장된 가짜 광선 대신 halo·가장자리·수광을 채택. 맑음/구름/안개 차이는 반드시 제공.

비는 재사용 buffer/Points 또는 instanced batch, 월드 방향 및 camera/field-local recycle. 1 draw 목표(모바일 128~256, 일반 256~512 입자는 탐색 상한 후보이며 실제 필요량부터). depth test, depthWrite:false, 적/표식·지지면을 가리지 않는 낮은 대비/overdraw. 입자별 객체 생성·raycast/충돌/그림자/광원 금지. 피킹·HPX·AI·선택·카메라 bounds에서 제외. 동굴/닫힌 공간 외부 비 차단. 탭 복귀·장간 전환·dispose·reducedMotion/저사양 밀도 조절. 기존 wind가 실제 존재할 때 시각 방향에만 완만히 반영; 전투 바람을 날씨에서 변경하지 않는다. 기존 audio owner에 빗소리 연결(적법 자산 확인), 중복 루프 및 V4/BGM 우선권 보호. 폭풍/번개·실시간 젖음/웅덩이·홍수·구름 그림자·신규 음향 엔진은 제외.

## 5. HLS-4 — 판타지 대기 현상과 후속 전투 연결

날씨를 장소에 존재하는 대기 현상으로 확장한다. 같은 입자 renderer에서 종류/색/속도/방향/밀도/발광 정도를 교체. 후보 명칭은 가칭으로 canon 사실을 확정하지 않는다.

| 예시 | 연출 | 후속 효과 후보(미승인 계수) |
| --- | --- | --- |
| 혼무 | 낮게 드리운 먹빛·자주 안개와 드문 혼빛 | 혼/기 계열 기예 보정 |
| 혼류/혼의 잔향 | 느리게 흐르거나 상승하는 희미한 혼 입자 | 특정 상태/기예의 효과 |
| 부유 먼지/낙진 | 동굴·귀림·무명사 등의 가루/재/이질 입자 | 이동 비용 등 장소 효과 |

이번에는 비와 동일한 공용 입자 경로의 판타지 variant 하나(예 느린 부유 입자)까지 실제 화면에서 구현·확인. 입자를 몬스터/실제 혼령으로 생성하거나 서사 인과를 앞당기지 않는다. 미구현 막에는 정식 장면을 꾸며낸 새 맵 대신 기존 공식 경로의 preview로 확인. 네온·과밀·전투 VFX 오인 금지.

**후속 gameplay 계약:** stage/round/사건의 결정론적 weather/effect ID를 기존 실제 전투 소유자가 소비하도록 경계를 남긴다. 렌더 상태/입자 위치/FPS에서 전투 수치를 산출하지 않는다. 향후 승인된 효과는 기존 movement-budget/HPX/기예/형기혼 경로에서 단일 적용(예 이동 변화는 AI와 플레이어, 예상 이동량·저장에 동일 반영; 탄도 변화는 예측/실탄/AI에 동일 반영). 효과 전환은 turn/round에 맞추고 사용자에게 명확히 표시. 초기 HLS는 전투 수치 불변; 아직 미승인 이동·마찰·탄도·사거리·기예·시야 변경이나 허위 HUD 효과 표시 없음. 일반 modifier DSL/신규 저장/전투 버스 설계하지 않는다.

## 6. HLS-5 — 정식 적용·저작

- 01 실제 주막→I/II/III→전투 및 02/03 시간 재연결 최우선. 01의 검붉은 잔광과 음영이 충분히 대비하되 밤이라서 길/적이 안 보이지 않도록. 원천 지형/이벤트 보호.
- 1막 01~10에 실제 날씨 차이를 저작. 가안: 01 얕은 어스름 연무, 02 상여의 침잠한 대기, 03 구름 사이 밤, 04 새벽 얇은 연무, 05/06 맑음 또는 적은 구름, 07 황혼, 08 달빛과 구름, 09 깊은 밤, 10 밤→붉은 새벽. 적어도 맑음/구름/안개의 차이가 정식 1막에서 드러나야 한다. 기존 장별 서사·날씨 연속성과 대조해 조정. 비는 서사에 맞는 장에 저작할 수 있되 억지로 주요 장면을 변경하지 않고, 그럴 경우 공식 기존 지도에서 기존 디버그 look으로 실제 비를 검증. 이는 신규 효과의 구현과 정식 채택을 구분한 결정이다.
- 2막 현행 timeline 11~13/20 외부 시간, 14~19 clock:false cave. [CAVE-1](WORLD_3D_ACT2_INFRA_PLAN.ko.md)·ART-A2의 천장/Cutaway/심연/복층 및 동굴마을·묵종 의도 보호. 어두운 자연 동굴과 생활등/법등의 대비. 실제 2막 Full 3D가 아직 없다면 기존 공용 scene의 closed Look 검사와 인계만 수행(가짜 2막/별도 테스트 맵 금지). 후속 읍성·해안/대숲·하늘우물·귀림·무명사는 승인 서사에 따른 장소 고유색을 유지하며 공용 weather/particle 재사용.
- DSS 독립 장면/still.look, 컷씬/휴식터/허공터/스킬 미리보기의 명시적 고유 Look과 일반/디버그 계약 보호. 전술↔포격 전환에서 밝기 reset/pumping 없음. CTE 편집/F5의 기존 설정/preview에 최소 연결, [지도 제작 SOP](WORLD_3D_MAP_DRAFT_SOP.ko.md)의 환경 저작 규칙을 적용. 사용자 지도/기존 저장의 source 손상 금지.

## 7. HLS-6 — 집중 검수·성능·완료

2026-12-06 AGENTS 개정 우선. AI는 기술 결함/대표 렌더 검사, 사용자 최종 미술·실기 체감. 전 장 완주, 매 수정 촬영, 일률적 플랫폼 조합, 대형 하네스 금지.

| ID | 수락 기준 |
| --- | --- |
| T1 | 01~03 최신 시간표, round 1/endRound/상한, 07 일몰, 10 자정→붉은 여명, clock:false, 월출/월몰·위상/구름, legacy weather 기본값, 재개/스킵/전환/cache/reducedMotion. headless/정량 우선. |
| T2 | 실제 01 동일 전술·포격 구도의 전후 및 주막/II/전장 대표: 근경 형태/적 식별, 검붉은 하늘, 어두운 원경과 자연스러운 CTE 경계, 등불 소등/음향/저장 상태 유지. ROI 휘도는 진단용이고 단일 수치로 미술 합격을 대체하지 않음. |
| T3 | 실제 1막 대표 낮/황혼/밤/새벽, clear/cloud/fog/rain의 차이와 판타지 입자 1종/closed profile. 필요한 대표 화면 묶음만 검사; 모든 조합 반복 촬영 없음. |
| T4 | 입자 non-pick/noncollision/noncaster, depth/수명·정리, 실전 HPX/AI/탄도·예측/기예·HUD 수치 불변, 음향 루프/전환, 정식 일반·디버그/F5 관련 회귀. |
| T5 | 동일 장면/카메라/해상도/DPR/GPU/그림자/배우의 짧은 전후 성능 표본 1회. p95, draw/triangles, shadow bakes, 추가 texture/particle 기록. clear/cloud/fog 추가 draw·shadow pass 0 목표, rain/fantasy 1 draw(필요시 2), 비활성 입자 0 draw, 추가 fullscreen pass 0. p95 유의한 증가 없음 목표(약 10% 또는 1~2ms는 조사 트리거, 절대 합격 기준 아님). 기존 모바일 30FPS 목표 보존. 불필요 효과부터 줄이고 SwiftShader 반복 벤치 금지, 모바일 실기 미측정은 명시. |
| T6 | 영향 범위 기술 회귀·공식 build, 최신 master/병행 변경 보호·비강제 통합, Pages 성공 및 공개판 부팅/변경 대표 확인. 사용자 플레이 이관과 구현 미완료를 구별. |

순서: 기준 코드·장면 → HLS-1/2(시간/명암/천체) → HLS-3(자연 날씨·비) → HLS-4(판타지 입자 및 효과 경계) → HLS-5(실제 1막 적용·편집 연동·동굴 인계) → HLS-6. 단계별 승인 대기 없이 연속 작업. 새 복잡한 VFX로 명암 결함을 가리지 않는다. 정확한 색/광량 및 세부 예산은 실제 화면에서 튜닝. 결과 문서에는 실제 채택·정식/preview 구분, 원인/전후 비교, 검사/비용/배포 SHA, 남은 범위·사용자 검수 포인트를 간략히 기록. 원시 화면·영상·로그 Git 제외, 필요한 원천과 라이선스·기존 병행작업 보호.
