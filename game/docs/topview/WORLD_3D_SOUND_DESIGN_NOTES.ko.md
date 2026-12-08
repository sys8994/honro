# HONRO 음향 정본 — 재생 계약과 후속 공간 음향

[01 주막·출정](WORLD_3D_ACT1_TAVERN_DEPARTURE_V4_PLAN.ko.md)의 구간별 믹스와 공통 발소리는 01에서 적용한다. 1막 2~10장 및 2막 이후의 위치 기반 emitter·수계·풋스텝 재질 분화·잔향·묵종·의식 음향은 이 문서의 후속 설계다. BGM 작곡·교체는 별도 작업이다.

## 현재 오디오 소유권

- 타이틀과 장별 음악의 곡·순서·전환은 음악 트랙 및 장별 목록이 결정한다. 설정의 음악 음량과 음소거를 따르며, 브라우저 활성화 전에는 실제 재생을 기다린다. 동행 대사·장면과 전투의 ducking은 음악의 곡 소유권이나 루프 상태를 바꾸지 않는다. [음악 원천과 루프](../../../assets/bgm/README.md) · [모바일 활성화·첫 음 검수 이력](../AUDIO_RELEASE_REVIEW.md)
- 01의 산길과 주막 생활음은 효과음 믹서를 공유한다. 페이지가 숨겨지거나 효과음이 꺼지거나 문맥이 멈추면 활성 bed와 짧은 효과를 멈춘다. 짧은 공간 음향은 동시에 네 개까지, 거리 감쇠와 상대 방향을 적용한다. 건너뛴 사건은 남은 짧은 소리를 끊고 정상 전장 상태로 인계한다. 현행 소유자는 `topview/src/ui2-rest-audio.mjs`이며 전 장 공통 배치·잔향 설계는 §2~5의 후속 범위다.

### 공통 효과음과 기예

현재 공통 플레이어는 `shared/engine/src/{sound-design,skillAudioMap,skillAudioPlayer}.ts`다. 전투의 actor/skill/cast/phase 신호로 발사·명중·막힘·반사·파쇄·설치/발동·상태·현현/소멸·회복·축지·착지를 구분한다. 렌더 문구나 음원 준비가 판정·RNG·저장·입력을 바꾸지 않는다. 64종 활성 기예의 소리 계약과 적/UI/서사 소리는 구별하며, 소환·자동탄이 본체 발사음을 중복 소유하지 않는다.

- 준비는 한 AudioEngine의 유한 bank에서 공유한다. 타이틀에서 기예 bank 전체를 요청하지 않고 파티/장착·선택 기예 및 공통 녹음부터 준비한다. 요청·decode는 자산당 공유하며 8초 요청 제한, 실패 1/2초 및 3회 뒤 30초 backoff를 사용한다. 미준비·실패·음소거·숨김의 지난 사건은 소비하고 나중에 재생하지 않는다. 기예 녹음 실패를 옛 합성음으로 대체하지 않는다. 적/점프의 `RECORDED_SFX`에는 로드 전 기존 합성음을 쓰는 별도 현행 계약이 있다.
- 충전은 attack 한 번→40ms 접점의 승인 loop, 발사/취소/다른 기예/모달/사망/입력 불가/음소거/숨김/화면 이탈에 20ms fade-stop한다. 초기 `.22→.40` 초안은 11월3일 음량 정리로 대체됐다. 현행 목표는 `(.22+.05×strength)×trimGain(CHARGE_AUDIO_TRIM_DB)`로 `.22→.27`이며 실제 강도 0~1을 쓴다(옛 호출의 seconds/2.4는 기본값). 휘겸 S00~S15도 기력 charge/loop를 사용한다.
- 활성 기예 음성 16개, 계통 3개, 방울/충전 각 2개, 전체 AudioEngine 음성 20개와 중복 기록 256개가 상한이다. 정리 중 20ms 꼬리는 별도다. 물리 계열 변주 ±2%, 기/혼 ±3%의 고정 순서를 쓰며 소단 본체 방울은 rate 1, 1.85초로 행동당 한 번이다. 반향·소환귀·자탄은 방울을 더하지 않고 천뢰 다중 대상의 본체음도 한 번이다.
- 소리는 max 100ms RMS 기준 타격 -17, 발사/휘두르기 -18.5, 큰 폭발 -15.5, 겹침 layer -20, 보조 -22±1, UI -27dB 계열로 맞춘다. `SKILL_AUDIO_TRIM_DB`와 `CHARGE_AUDIO_TRIM_DB`는 파형 재인코딩 대신 플레이어 이득을 소유한다. M13 연폭호의 명중·폭발만 공유 fire 표본 대비 +4dB이며 발사·M06에는 적용하지 않는다. 이 수치는 계열 저작 기준으로, 실제 스피커 청감 합격을 대신하지 않는다.
- 승인 활시위·검술·화살 충돌·천뢰·기예·적 녹음과 출처/라이선스를 보존한다. 교체된 bank가 같은 ID를 덮어쓰는 fallback은 폐기됐으며 ID 중복은 오류다. 현재 활 발사 원본은 `bowstring-v4/bowstring_release.mp3`(SHA-256 `d359936cf63869053ace383263162c9b45bb1e52af1a9bf1612d27a31107872a`, gain .95)다. 새 재생의 교체와 열린 구판의 발행 자산 보존은 별개다.

### 묵종의 사건·고조·대사·음악 감쇠

승인 B `shared/assets/sfx/mukjong-b.mp3`(93,740B, Git blob `aacb8ea3ce4a3b15ac2dcd651abc9f6b4e087b3e`)와 CC0 출처를 보존한다. 새 기본 피치 하향·재인코딩을 하지 않는다. 소유자는 `shared/runtime/mukjong-audio.js`와 `mukjong-pitch-dialogue.js`다. **아래는 후속 2막의 채택된 사건 및 기존 저장 계약이며 현재 Full 3D 01~10에서 12/18장 전체를 구현·검수했다는 뜻이 아니다.**

| 사건 | 유효 규칙 |
| --- | --- |
| 12장 현장 울림 | 실제 row `12.beats.sign:a6e603d56a` 첫 진입에 rate 1 한 번. 이전/렌더/Continue/회고는 새 타종이 아니다. |
| 18장 잔울림과 종지기 의식 | 첫 조작 가능 시 기본음. 개인 차례가 아닌 억제되지 않은 전투 라운드 2개마다 한 번, `rate=2^(min(5,floor(activeRounds/2))/12)`. 최대 +5반음(1.334839854) 뒤에도 같은 간격. 실제 의식은 같은 단계·버퍼·라운드 슬롯을 공유한다. 초기 고정 +1반음 표는 대체됐다. |
| 억제·종료·구 저장 | 억제진 유지 미완료·의식 연결 중단·하강 중에는 재생/상승 정지, 풀릴 때 지난 라운드를 소급 합산하지 않는다. 종지기 제압/사망/부재·목표 완료·전투 종료 뒤 정지. 새 전투는 초기화, Continue는 단계/억제/간격/serial/소비 여부 유지. 고조 이전 저장에서 과거 소리를 추정하지 않는다. |
| 상승 반응 대사 | 실제 시작 성공한 +1 이상을 들은 뒤 첫 대화 한 번. 후반은 첫 대화 완료 후 별도 실제 의식 serial과 +3 이상·가청 증거가 있을 때 한 번. 같은 사건에 겹치면 후반은 다음 적합한 의식으로 넘긴다. 목표/투사체/입력 진행은 기존 안전 경계를 기다리며 제압/종료 뒤 대기는 폐기한다. 음소거·미준비를 들었다고 간주하지 않는다. |
| 대사 저장과 의미 | 발생/대기/열림/완료/폐기·읽기 완료를 저장한다. 명시적 넘기기는 사건 완료이되 readComplete=false/skipped=true이며 재등장하지 않는다. 이전/렌더는 완료가 아니다. 고조는 결박 조임의 징후이며 새 시간제한·혼 소멸·폭발·공격력 상승·이름 수집 과제를 만들지 않는다. 19장 가족 호명·천도를 앞당기지 않는다. 승인 원문은 원고가 소유한다. |
| BGM duck | 실제 BufferSource.start 성공 뒤에만 음악 배율 .63, attack 140ms, 실제 duration/rate의 마지막 900ms 복귀. 겹침은 누적 곱셈 없이 마지막 소리 기준 갱신. 사용자 musicVolume·master/SFX gain은 불변. pause/숨김/SFX 또는 음악 음소거/음악·장면 전환에 초기화한다. |

한 AudioEngine에서 요청/decode/buffer를 공유한다. 관련 장 진입/입력에서만 비동기로 준비하며 타이틀 요청은 없고 게임·대사·퀘스트가 기다리지 않는다. 8초 abort, 최대 2회·1초 간격 준비 재시도이며 차가운 상태/실패/무음/비가시의 지난 소리는 버린다. mute 해제·늦은 준비·같은 serial이 밀린 소리나 duck을 만들지 않는다. 기존 voices 정리와 App.frame만 사용하며 새 rAF/지연 재생 큐를 만들지 않는다.

### 근거와 현재 검수 범위

10월13일 첫 음/모바일 활성화→10월23일 묵종 B·라운드 고조·대사·duck·64기예 녹음→10월24일 중복 bank 폐기→11월3일 계열 음량/적 녹음→11월14일 휘겸 충전·연폭호→12월1일 실제 충전 강도 전달 순서로 계승했다. 원문은 [정리 전 고정 이력](https://github.com/sys8994/honro/tree/44424c083cd3664c15bc21e29cffa67f4ff52626/game/docs)과 `BUG_LOG.md`의 해당 결정을 복구할 수 있다. 과거 기계 계측과 실제 청취의 한계는 [음향 검수 기록](../AUDIO_RELEASE_REVIEW.md)에 남긴다. 현재 빌드에서 실제 decode/start/stop을 확인하는 것과 물리 기기/이어폰/스피커의 청감 판정은 각각 보고한다.

## 1. 음향은 BGM과 동등한 연출 요소

게임을 음악+효과음의 조합이 아니라 서로 독립적으로 믹스 가능한 소리의 공간으로 설계한다. 자연/생활음은 지리·시간·안전과 위협을, 행동음은 움직임과 물성을, 이야기 소리는 사건·복선·초자연적 질서를 전달한다. 혼로는 턴제이므로 수 초~수십 초의 정적/관찰에서 환경음이 특히 중요. 조작하지 않아도 살아 있는 세계; 반대로 무언가 부자연스럽게 사라지는 소리도 장면이 된다.

- BGM: 기존 악곡, 음악적 감정과 장소의 정체성. 배경에 자연음을 굽지 않는다. 정적/전환은 의도적 음악 중단, 이후 독립 자연음이 공간을 지탱한다.
- Ambience bed: 연속·넓은 공간의 산바람, 풀벌레, 동굴 공기, 파도 등. 장소별 정체성; non-repeating 변화와 여백.
- Local emitter: 실제 모닥불, 물줄기, 폭포, 수목·목탁·종·문 등 세계 좌표/영역에서 거리·방향·가림과 함께 들린다.
- Sparse one-shot: 멀리서 들리는 자연의 울음, 바위/나무/물방울·의식 음, 시간·장면·지역에 종속된 불규칙 사건. 랜덤 남발 금지. 적 실제 공격 경고와 혼동 금지.
- Foley / Action: 발걸음, 얕은 물, 장비, 무기, 착지, 돌·목재, 마법/피격. 물리 이벤트와 소재, 배우의 실제 동작으로 트리거. 현재 시그니처 기예 VFX/SFX 및 UI는 유지.
- Narrative cue: 혼매듭 경계에서 음악과 풀벌레가 멎는 순간, 묵종의 정해진 울림, 첫 등장/깨달음의 소리. 장면 clock 및 story flags로 재생. 음악처럼 매 순간 채우지 않는다.
- 공간 음향: 방향·거리·반향(동굴/사찰/열린 계곡)의 인지. 절대적으로 많은 음원을 재생하는 것이 목표가 아님. 실제 폰 스피커/이어폰에서 소리의 역할이 읽혀야 한다.

## 2. 장/지역별 음향 정체성 (후속 제작 후보)

| 지역/서사 | bed 및 자연 | 국소/간헐 서사음 | 공간/정서 |
|---|---|---|---|
| 1막 연목 산지, 주막 | 잔잔한 풀벌레, 부드러운 바람, 모닥불 | 작은 생활음, 드문 먼 새. 혼매듭 이후 자연음의 밀도가 줄고 서늘한 수관/가지 마찰·낮은 짐승 소리·불규칙 벌레 | 사람의 마지막 온기 → 불길한 산지. 1장 실제 구현, 나머지는 향후 동일 sound family 변주 |
| 1막 연목 숲/계류/폭포/나루 | 불길한 숲의 bed, 장마다 노출도/고도/시간 변화 | 계류와 여울, 폭포는 실제 수계/낙차, 근처 바위·낙엽·물가 발소리 | 같은 산이라는 정체성, 각 장마다 다른 가까운 음. 물 없는 곳에서 물소리 일괄 재생 금지 |
| 2막 동굴·잠운사 | 외부 풀벌레 사라짐, 낮은 공기, 물방울·지하수·낙석 | 잠운사 멀리 목탁, 사건과 공간에 연계된 묵종·금속 공명, 좁은 통로와 큰 공동 차이 | 반향으로 공간 크기와 보이지 않는 아래/위 공간 표현. 묵종은 서사적 시그니처; 무작위 종소리 도배 금지 |
| 3막 도시·왕궁/거주지 | 사람이 남은 공간과 버려진 곳 대비, 나무문·기왓장·풍경 | 먼 생활음/발소리, 문과 나무 마루, 빈 뜰의 바람. 서사상 인구·시간 맞춤 | 사람의 흔적과 부재, 거리/담 너머 차폐. 서양 고딕·중국풍 징 남용 금지 |
| 4막 해안·대숲·저문골 | 파도·바닷바람·대나무 마찰/휩쓸림, 사람 없는 집터의 정적 | 대나무 부딪힘, 먼 새/발자국처럼 들리지만 바람인 소리, 지역의 혼 관련 사건 cue | 자연과 초자연 경계 모호. 사람의 생활과 부재를 대비 |
| 5막 산성·귀림·하늘우물 | 귀림의 비정상적으로 성긴 자연음, 넓고 텅 빈 고소의 바람/공간, 수직 물과 멀리 반사되는 공기 | 아래 또는 위에서 되울리는 한두 소리, 아주 희박한 공명 | 익숙한 자연의 미세한 어긋남과 압도적인 깊이·높이. 항상 웅웅거리는 드론 금지 |
| 6막 무명사 외부 | 인적 끊긴 사찰, 산바람·목재·희박한 풍경/금속 | 먼 목탁/종, 사건에 따라 다가오는 것처럼 들리는 아주 짧은 의식음 | 사찰 외부의 물리적 현실감을 남겨 내부와 대비 |
| 6막 무명사 내부·문턱 | 익숙한 장소의 acoustics 자체가 비틀림, 정적과 드문 공기음 | 짧은 저음 '아'/'음' 공명, 종/목탁 잔향·나무 울림의 pitch/formant/시간 반전/비정상적 반향 | 경외·불길함·공간/중력 왜곡. 우주적 감각과 한국 사찰의 음향 모티프 결합. 공포 scream/지속 choir BGM 대체 금지 |

후속 음향은 6막 체계다. 4막은 해안·대숲·저문골, 5막은 산성·귀림·하늘우물, 6막은 무명사 외부와 내부·문턱을 포함한다. 구판의 독립 7막 구분은 계승하지 않는다. 위 표의 공간·물성·정서 의도는 유지하되 정확한 사건/묵종 타이밍은 이 문서와 [서사 정본](../STORY_CANON.md)의 해당 사건에 연결한다. 기존 음악의 한국 전통 악기/단조/합창 문법과 경쟁하지 않도록 효과음은 소재·공간을 우선.

## 3. 1막의 장기 확장: 연목의 불길함을 하나의 sound family로

같은 숲 sound palette를 여러 장에 적용하되 모든 장이 똑같은 wav 하나로 들리지 않게 한다. 주막 safe / forest ominous가 기본 대비. 향후 일반 휴식터는 실제 안전 여부에 맞춰 safe/tense를 선택, 전장이 그저 모두 으스스한 소리만 반복되지 않도록 그늘/수목 밀도, 열린 능선, 물가, 폐허, 시간대에 따른 소량 layer/확률 변화. 특정 장의 서사 사건/승리/부재에 맞춰 자연음이 잠시 줄거나 돌아옴. 숲 bed, 돌풍, 가지, 나무 삐걱임, 드문 낮은 산짐승, 흙발걸음은 1장에서 먼저 마련한 재사용 자산. 이후 실제 2~10장 저작 별도.

## 4. 구현 방향 (향후 설계 계약 후보, 이번엔 full 구축 금지)

기존 HONRO_CORE.AudioEngine / music controller / world/CTE의 실제 데이터 사용. 오디오 middleware 도입 및 물리 acoustics 시뮬레이터는 현재 불필요. region profile + local emitter + event-driven foley + shared room send의 작은 구조부터 확장. 실제 데이터 필드/파일은 구현 시 기존 구조와 충돌하지 않게 확정한다.

### 4.1 공간 emitter 및 물

- 맵에디터의 실제 3D source/area: 하천/폭포는 기존 CTE 물 polygon/실제 waterfall ID의 위치·범위로부터 의미 있는 1~몇 개 emitter. river는 가까운 유효 구간까지의 거리, waterfall은 낙하부/물보라 영역. 거대한 수계에 모든 셀별 source 금지. 같은 물 객체를 복제할 때 개별 타이머/루프 도배 금지. 모닥불/풍경/목탁/종 역시 실제 장식·서사 anchor와 대응.
- listener: 거리 감쇠는 현재 활동 캐릭터 또는 컷씬 subject/focus 근처, pan orientation은 실제 카메라 시야의 방향을 기준으로 일관성. 탑뷰 카메라 고도/줌 변경과 포격 시점·빠른 투사체 추적 때 소리의 거리/청취점이 갑자기 튀지 않게. 기존 월드 XYZ(m)→오디오 좌표의 축 변환 검증. 지속적인 3D HRTF 모든 소스에 적용할 필요 없음.
- attenuation: 구역별 ref/max distance와 falloff, 부드러운 fade 및 hysteresis. 중요한 근접 emitter만 priority/voice pool에서 활성. 물은 물가에서 유량/급류/폭포 소리를 서로 다르게, 멀어지면 자연스럽게 작아진다. 소리의 크기/저역으로 폭포가 큰지 작은지 전달. 적 신호/대사/행동음이 가려지지 않도록 상한. 음원 위치와 시각 위치의 관계가 중요, 단순 stage 전체 고정 loop 금지.
- 먼 소리는 완만한 low-pass, 벽/지형 차폐는 기존 collision/region 기반의 느린 cadence와 smoothing을 활용. 초기엔 수작업 zone 중심으로 충분. 매 프레임 전체 소스 raycast 및 물리적 diffraction은 후속 필요성이 입증될 때만.
- 메타데이터 후보(개념): emitter id, world/area reference, sound family, loop/one-shot, gain, distance range, event/region conditions. map schema를 이번 세션에 전면 변경하지 않는다.

### 4.2 Footstep / material

공통 footstep event는 이번에 실제 contact/보행 위상 기반으로 구현. 미래에 CTE support/실제 material, water depth, movement/actor 상태를 이용해 dry earth, gravel/stone, leaf/grass, wood, shallow-water splash, deep water(가능한 상태), cliff/landing 등을 분리. 땅을 딛는 발과 물 splash, 젖은 후 마른 땅으로 복귀의 차이를 표현. 일반 흙길 샘플을 동굴에서 새로 녹음할 필요 없이 공간 반향을 입힐 수 있다. 소재×캐릭터×환경마다 별도 전수 자산을 만드는 조합 폭발 방지: 소재 기본 샘플 family + 발 무게/장비/속도 변주 + zone reverb. footstep은 실제 지지면과 접촉할 때만, teleport/idle/airborne에는 없음. 전술 이동/컷씬/전투 등 공통 이벤트 사용.

### 4.3 동굴/사찰의 음향 — echo vs reverb

echo는 식별 가능한 시간차 반사, reverb는 많은 반사에 의한 잔향. 원본 action SFX는 dry로 확보, 환경에 따라 dry/wet을 조절. 동일 sample을 공간마다 중복 가공/저장하지 않는다. Web Audio ConvolverNode(impulse response)나 가벼운 DelayNode + filter/feedback 후보. 저비용 shared convolution send 1~2개(환경 전환 crossfade)로 여러 sound source를 함께 처리; 소스마다 긴 IR/convolver 생성 금지. BGM/UI에 전역 echo를 적용하지 않는다.

| 공간 | 초기 설계 후보(RT60/감쇄 체감, 실측 아님) | 방향 |
|---|---|---|
| 연목 외부 | dry 중심 / 약 0.15~0.4s 잔향 필요시만 | 가까운 발걸음·바람과 먼 계곡 소리 |
| 좁은 동굴 통로 | 0.6~1.3s, 약한 초기반사 | 돌벽의 단단함, 거리와 방향 |
| 넓은 동굴 공동 | 1.5~3.5s, 드문 120~300ms 반사 | 크기/높이·멀리 울리는 물과 묵종 |
| 잠운사/사찰 실내 | 약 1~2s, 목재/석재 재질 고려 | 실제 목탁·종의 잔향, 절제된 의식음 |
| 무명사 왜곡 공간 | 일반 반사 + 특정 서사 cue에만 비정상적 delay/reverse tail/공명 | 물리적 잔향이 갑자기 끊기거나 다른 곳에서 반사되어 오는 불가능한 공간 |

수치는 이후 음향감독의 청취용 출발점이지 하드 물리 주장/현재 구현 규격 아님. 동굴 reverb 원본 IR은 직접 녹음 또는 명시 재배포 가능한 자료 선택. wet 과다로 포격/착지/피격 feedback이 흐려지지 않도록 dry 우선, voice·tail budget 및 low-pass.

### 4.4 한국 다크판타지 사운드의 모티프

목탁, 범종/묵종(서사적 가상 소리), 풍경, 나무 문/기둥, 장삼/천 마찰, 낮은 사람의 공명('아/음')을 실제 문화와 물성 기반으로 소리 자체를 연구. 실제 종교 의식 녹음은 권리·맥락 확인, 무단 샘플링이나 신성한 문구를 공포효과로 왜곡해 사용하지 않고 필요시 원래 발성/공명만 새로 제작. 한국/중국/일본 악기·사찰 소리 무차별 혼합 금지. 무명사는 1~3초의 숨/모음 발성 단위 또는 자연 목재·종의 부분음을 저음 pitch/formant shift, time-stretch, 아주 짧은 reverse reverb, 간섭하는 partial, 비정상적 공간 반사로 변형. 지속 합창이 아닌 독립적인 sparse 이벤트; 사용자가 말한 우주적 경외·불길함, 장엄함. 현실적 사찰 소리를 기억시키고 점차 물리적 공간감만 깨는 연출. 대놓고 귀신 비명/놀래키기/저음 드론만 남발하지 않음. 하늘우물은 수직 거리/거대한 빈 공간의 공명, 무명사는 방향 및 중력/반향의 규칙을 비트는 방향으로 차별화.

## 5. 오디오 기술·성능·검수 공통 원칙

music / ambience / local / action SFX / UI 및 서사 cue 역할의 gain과 우선순위. 실제 existing settings를 존중. 동일 AudioContext, source/decoded buffer cache 재사용, sparse cue/nearest emitter 선택, tab hidden/scene enter/leave 및 loading/skip/retry/복구 일관성. 오디오 갱신을 그래픽 FPS와 무조건 결합하지 않음(위치/zone 갱신 필요 시 5~10Hz 후보 + gain ramp). 카메라가 이동했다고 BGM/loop 재시작 금지. 실제 전투 턴은 음악과 ambience lifecycle을 소유하지 않는다. 설정/일시정지에서 사용자 의도와 일치, 모달 대사 중 불필요한 소리만 줄이며 실제 필수 신호 유지. 음악 off에서 ambience만 들어도 장소가 읽히고, effects off/ambient off가 정확히 적용되어야 함.

원본 sound source/제작물 라이선스(직접 제작/CC0/허용 CC BY), 저자/원 URL/취득일/변형 이력/배포 파일/기여자 기록. 다른 게임/영상 음원 추출 금지. mono point samples, stereo beds, 적절한 압축 및 prefetch, 루프 경계 확인, 중복 원본 수십 MB commit 금지. 웹·모바일 autoplay/unlock/장시간 오디오 buffer 메모리 및 음량 headroom. 테스트는 실제 이어폰/폰 스피커, 음악 ON/OFF A/B, 정상 전투의 긴 대기/이동/턴 전환/거리/설정 및 장간 handoff, 실제 오디오 포함 녹화 또는 capture가 불가능한 경우 직접 청취 결과와 제약 표기. clip 수가 아닌 정서/판독/거리감/반복·믹스 완성도가 합격. 앞으로 각 장 상세 기획에 soundscape card(장소/bed/emitter/footstep/acoustic zone/cue와 fade/믹스/검수)를 넣는 방식 추천, 전체 에디터/공통 schema 개편은 별도 승인.

## 6. 참고 연구

- [Diablo IV – October 2021 audio design](https://news.blizzard.com/en-us/article/23731236/diablo-iv-quarterly-updateoctober-2021): 환경이 시간에 따라 미세하게 변하고 각 지역에 고유한 소리를 주는 Living Audio, 차폐·잔향·반사. 혼로에 가장 직접적인 장기 레퍼런스. 공개 개발자 설명과 앰비언스 영상 청취 분석용; 게임 음원 사용 금지.
- [Darkwood – 개발자 글, PlayStation Blog](https://blog.playstation.com/archive/2019/05/01/darkwood-is-a-ps4-survival-horror-that-favours-creepy-atmosphere-over-cheap-jump-scares/): 탑뷰에서 소리/음악과 조명·시야로 미스터리와 밀도 구축, jumpscare 지양. [개발자 인터뷰](https://surrealandcreepy.wordpress.com/2020/03/01/what-is-lurking-in-the-mysterious-woods-interview-with-acid-wizard-studio-the-creators-of-darkwood/)의 정적·미지의 공포 방향. 연목의 안전→정적→자연의 불길함에 적용.
- [Hellblade II – Xbox Wire 인터뷰](https://news.xbox.com/en-us/2024/05/17/hellblade-2-audio-design-is-like-nothing-youve-ever-heard/): 방향감과 공간 감각 자체가 정서와 장소를 형성하는 사례. 무명사/하늘우물은 복제 아닌 제한적 공간 음향 문법 참고. 헤드폰 전용 장치나 full binaural pipeline을 혼로에 그대로 도입할 필요 없음.
- [MDN Web Audio API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API), [PannerNode](https://developer.mozilla.org/en-US/docs/Web/API/PannerNode/PannerNode), [ConvolverNode](https://developer.mozilla.org/en-US/docs/Web/API/ConvolverNode), [AudioParam](https://developer.mozilla.org/en-US/docs/Web/API/AudioParam): browser-native graph, 위치·gain scheduling 및 convolution. 기존 엔진에서 최소 확장할 기술적 근거.
- 1장 음원 후보와 권리 확인은 [음원 후보 및 원출처 기록](https://github.com/sys8994/honro/blob/dfe391b1da2ee1651ea3f74844f3c9b3a1d68acf/game/docs/topview/WORLD_3D_ACT1_TAVERN_DEPARTURE_V2_PLAN.ko.md#53-추가-음원-후보와-레퍼런스). 위 게임/기술 자료의 공개 설명을 검토한 상태이며 실제 게임 원본 소리/음원을 직접 청취·취득한 검수는 아님. 이후 작업 시 실제 환경별 청취·비교를 수행한다.

### 2026-12-07 나루 물소리 조정

현재 실제 물소리 소비자인 타이틀 나루의 `river.mp3` loop gain을 HMAP `environment.dss.ambience`에서 0.09→0.04(약 -7.0dB)로 낮췄다. 수관 0.045, 공용 SFX/master/BGM 음량은 유지한다. 생성 DSS 패킷은 공식 빌드로 갱신한다. 다른 장의 아직 구현되지 않은 수계 emitter를 구현 완료로 표시하지 않는다.

### 2026-12-07 출정 BGM 인계

`BgmPlayer.battleOpening`은 전투 트랙을 선택한 뒤 새 장면 gain을 복구한다. outgoing 스트림은 전환 직전의 scene gain을 보존하고 현재 gain과의 최솟값을 사용한다. 산길에서 이미0으로 감쇠한 주막 음악이 전투 gain1 복구 순간 다시 들리지 않으며, 일반420ms crossfade·사용자 음량·묵종 duck은 유지한다. 실제 volume setter와 전환 중간 tick을 검사하며 렌더 화면만 보고 음향을 검수했다고 주장하지 않는다.

### 2026-12-08 기예 단계 보완

반탄파의 실제 반사는 공통 skillAudio `reflect`로 재생하며 최종 접촉의 공격은 `burst`/실제 피해 신호를 사용한다. 반사마다 cast 내 고유 ordinal을 사용하고 반사음이 최종 발동음을 dedup으로 소비하지 않는다. 별도 승인 녹음이 없는 칠성추혼 split·회귀망령 현현음의 기존 연출 교체 및 경지별 음색 성장, 사면파 개별 단계의 정확한 음원 선택은 별도 미술 결정/실제 청취 검수로 남긴다. 일괄 음량 증폭 금지.

### 2026-12-09 파문술 실제 피격음

M03/M11/M12/M14/M15에서 기선 전개 시작(burst), 실제 반사(reflect), 실제 피해(hit)를 다른 dedup phase로 분리한다. 피해 이벤트에 `hit` 음향을 연결하고, 근접 다중 접촉은 기존 짧은 동시음 중복 제한을 유지한다. 기선이 도착하기 전 일괄 피격음이나 타격 없는 가짜 소리를 추가하지 않는다.
