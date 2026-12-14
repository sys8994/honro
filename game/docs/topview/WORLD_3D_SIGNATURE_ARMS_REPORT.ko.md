# SIGNATURE ARMS — 작업 기록 및 완료 보고

- 기획: [WORLD_3D_SIGNATURE_ARMS_PLAN.ko.md](WORLD_3D_SIGNATURE_ARMS_PLAN.ko.md) (등록 `752e254`)
- 착수 2026-12-14, 기준 origin/master `752e254`(착수 시 최신). 작업 브랜치 `signature-arms` → master 통합.
- 표현 정본: [기예 §7.2](WORLD_3D_SKILL_REDESIGN.ko.md#72-시그니처-무장--도구를-통해-흐르는-기운-2026-12-14-signature-arms) · 제작 원칙: [캐릭터 SOP §10.1](WORLD_3D_CHARACTER_SOP.ko.md#101-시그니처-장신구각인-2026-12-14-signature-arms)
- 상태: **구현·기술 검수 완료**. 미술 완성도·손맛 최종 수락은 사용자 플레이로 이관(§6).

## 1. 실행 체크리스트

- [x] 기획서·AGENTS·관련 런타임(1인칭 hold, 담허 도구 VFX, 휘겸 검 재형상, 지팡이 머리, 소단 소매·도구 VFX, 충전 문양) 대조
- [x] 공용 모듈 `topview/src/signature-arms.mjs` (정적 장식 + 배우별 빛·실·흔들림)
- [x] 게임(`world3d-actors.mjs`)·HCE(`face-editor/view.mjs`) 연결, 1인칭 렌즈 유지 규칙
- [x] 허공터 정식 경로 1인칭 대표 화면(가로·세로), 계통·태세별 상태, 발사·취소 상태 확인
- [x] 결함 수정 2회 반복(설오 렌즈 팔, 각인 크기, 소단 팔찌 가림, 지팡이 감개, 호리병 봉인지)
- [x] 단위 테스트 신설, 전체 `test:full3d` 기준판 대조, `audit:motion`
- [x] 캐릭터 SOP·기예 표현 정본·INDEX·기획 상태 반영
- [x] 공식 빌드, master 통합, Pages 배포 확인 (§7)

## 2. 구현 위치와 자산

| 범위 | 위치 |
| --- | --- |
| 정적 장식(로드 시 1회, 게임·HCE 공통) | `signature-arms.mjs` `dressSignatureArms(scene, kind)` — 실제 뼈/소켓에 작은 메시, 정점색 공유 재질 2종(무광·낡은 황동), 캔버스로 한 번 그리는 붓 텍스처 2장(검 각인 64×128, 봉인지 64×96) |
| 배우별 빛·흔들림 | `SignatureArms`(`entry.signature`) — 가산 오버레이, 카메라를 향한 실 리본, 촉 빛, 감쇠 진자. createEntry에서 생성, remove에서 해제 |
| 게임 호출 | `world3d-actors.mjs`: load(`dressSignatureArms`), createEntry, update(setPose·검기 백색화 직후), remove, focusView(`userData.signatureArms==='lens'` 유지) |
| HCE | `face-editor/view.mjs`: 휘겸 `shapeHwigyeomBlade` + 네 인물 `dressSignatureArms` (기존 담허 지팡이와 같은 방식, GLB·해시·내보내기 바이트 불변) |
| 기존 모듈 변경 | `damheo-staff.mjs`: 축선·고리 선 export(지팡이 결 빛이 실제 형상을 따름). `sodan-first-person.mjs`: 렌즈 소매 시작을 손목 관절 4 mm 앞으로(팔찌 노출), 소매 끝 상아 단 |
| 테스트 | `topview/tests/signature-arms.test.mjs` 5건 |

### 2.1 인물별 결과

| 인물 | 정적 장식(마운트) | 빛·움직임 |
| --- | --- | --- |
| 설오 | 활 손잡이 위아래 황동 띠·상아 선(`Bow`, 실제 활 메시 단면에서 반경 계산), 시위 쪽 상아 상감, 손잡이 아래 붉은 매듭+옥+술(진자), 왼팔 가죽 팔찌와 붉은 손목 감개(`lowerarm_l`), 깍지(`thumb_02_r`) | 기본·절명 촉빛(`SeoloArrowTip`, 절명은 더 가늘게), 곡사 화살대 바람결(`Arrow`), 강궁 황동 띠 압력, 집중 태세 주사색 촉, 발사 시 매듭 반동(강궁 더 큼) |
| 담허 | 지팡이 끈 아래 청동 띠·삼베 손잡이 감개(`Held`, 최신 휜 고리 지팡이 축선 사용), 호리병 마개·청동 목테·끈 고리·주사 봉인지(`Gourd`, 실제 호리병 스킨에서 축·반경 계산), 진목 청동 고리·삼베 매듭(`Totem`, 음각 문양 구간을 가리지 않음) | 파문술 결 빛이 고리의 눈으로 상승(기존 ToolVfx 고리 빛과 합류), 호리병 원소별 봉인 글씨·목테 반응(화호 불씨, 연폭호 튐, 빙호 서서히 오르는 냉기, 뇌호·천뢰호 끊기는 깜박임), 진목 고리 = 설치 문양 색, 중기 태세 느리고 차분 |
| 휘겸 | 코등이 황동 테, 손잡이 가죽 교차 감기, 손잡이 끝 검붉은 매듭(진자), 코등이 위 음각 `守心`(재형상 칼날 양면, 평소 어두운 홈) | 검기만 각인이 먼저 깨어나 기존 칼날 백색화로 이어짐, 연혈 태세 각인 검붉음, 검술·돌격은 각인 무발광·매듭이 실제 동작을 따름 |
| 소단 | 시전 손목 검붉은 실 3바퀴·매듭·황동 원판(진자, `hand_r`), 방울 아랫단 음각 띠(`Held`)와 붉은 술(진자, `BellTassel`), 1인칭 좁은 소매 끝 상아 단 | 혼행 회보라 실(팔찌→`SpiritPalm` 혼불), 주박 주사 실(팔찌→`Paper` 글씨), 초혼 감기며 풀리는 실, 방울·방호(O03·O13·O15·O16) 방울 띠 계통색, 개안 태세 원판 청록 |

글귀 선택: 기획 우선안 `守心`(마음을 지킨다)을 채택했다. 휘겸의 책임·기록 서사와 맞고 가문 문장·새 설정을 만들지 않는다. 획은 폰트가 아니라 코드에 둔 붓 획 좌표로 그린다(새 폰트·아틀라스 없음).

## 3. 주요 결정

- **원천 bake 대신 로드 시 장식**: GLB 해시 체인(manifest·actor-geometry·HCE)을 건드리지 않고 기존 담허 지팡이·휘겸 검 재형상과 같은 방식으로 게임·HCE가 같은 함수를 호출한다. 다음 GLB bake 때 원천으로 옮기면 런타임 장식을 같은 커밋에서 지운다(SOP §10.1).
- **판정 불변**: 어떤 소켓·뼈 변환·HPX·탄도·비용도 쓰지 않는다. 진자는 새로 만든 피벗 그룹만 회전한다. 빛은 `chargePower`·`holdCharge`·실제 시전 신호(시전 모션, 휘겸 `meleeAction`, 설오 `Release`)를 읽기만 한다.
- **발사와 취소 구분**: 충전이 끝난 뒤 .4초 안에 실제 시전이 재생되면 짧게 놓아 주고(.45초 감쇠, 매듭 반동), 아니면 빛만 사그라든다.
- **음향**: 새 음원·레시피를 추가하지 않았다. 설오는 승인된 `bow_charge`(+루프)와 활 발사음, 담허·휘겸·소단은 `qi_charge`와 기존 발사·방울 음이 충전·발사 자리를 이미 차지한다. 시위·마개·검명·팔찌 미세음을 덧대면 같은 순간의 중복이 되고 SFX 1.0 음성 상한(짧은 음 4개)을 압박한다. 네 인물 모두 "기존 유지"로 기록한다.
- **설오 1인칭 팔 복구(기존 결함)**: `focusArms`가 설오 몸을 `part.name.includes('skinned_body')`로 찾았지만 다중 primitive라 메시 이름이 `Boots`여서 master에서 설오 1인칭 팔·손이 그려지지 않았다. 부모 그룹 이름까지 확인하도록 고쳐 왼팔·활 손·오른손 손가락이 다시 보인다(팔찌가 허공에 떠 보이는 결함으로 발견).

## 4. 검수 결과

| 항목 | 명령/방법 | 결과 |
| --- | --- | --- |
| 신규 단위 | `node --test topview/tests/signature-arms.test.mjs` | 5/5 (실제 뼈 마운트·멱등, 크기·위치, 충전→취소 무해제/충전→시전 해제·감쇠, 배우 간 재질 비공유, 진자 반동·정지·큰 dt·동작 줄이기, dispose 후 잔류 없음) |
| 전체 회귀 | `npm run test:full3d` 기준판(`752e254` 별도 worktree) 대조 | 기준 768 pass/11 fail → 변경 후 773 pass/11 fail. 실패 11건 목록 동일(지형 fitting·F5 socket·title packet·hillside pack·XYZ wake·world3d-art/elevation/terrain·Pine Gate, 모두 기존 환경성) |
| 모션 감사 | `npm run audit:motion` | 1252 findings, sev3 이상 21, **failing 0, 관절 초과 0, 손 회전 45° 초과 0**. 클립·IK·소켓은 바꾸지 않았고 렌즈 표시와 장식 피벗만 바뀌어 기존 수치와 동일 |
| 실제 1인칭 | 허공터 정식 경로(헤드리스 Chromium/SwiftShader), `launch→1인칭→조준→beginCharge→release/cancel` | 대표 11기예(A01·A05·A11·A13·M01·M04·M06·M07·O01·O03·O06·O11·S03·S09·S10) 가로, 4인 세로(A01·O01·S03·M13). 장식이 손·무기에 붙어 보이고 중앙 시야·궤적 가림 없음 |
| 상태 근거 | 실제 게임 entry 읽기 | 설오 A05 충전 light .855·촉/띠 표시 → 발사 직후 release .867 → 4초 뒤 0, 화살 회수. 담허 M01 결 / M07 고리 / M04 봉인·목테, 소단 O03 방울 띠 / O11 실·개안 원판, 휘겸 S10 연혈 각인 모두 해당 기예에서만 표시 |
| HCE | `topview/face-editor/?hero=…` 네 인물 | 장식된 기본 모델 표시, 오류 없음, "현재 인게임 대비 최대 변위 0.0 mm" 유지 |
| 비용 | 노드 계측 | 정적 장식 설오 6메시/1.5k삼각형, 담허 7/2.0k, 휘겸 4/2.0k, 소단 5/1.3k. 공유 재질 2 + 장면당 각인·봉인지 재질 1씩, 캔버스 텍스처 2장(합 14 KB). 빛 오버레이는 해당 기예 충전 중에만 그림 |

대표 화면(원시 캡처는 커밋하지 않음): 프로젝트 파일 `signature-arms/` 01~06.

### 4.1 수정 반복 기록

1. 1차 촬영: 설오 팔찌가 허공에 뜸 → 렌즈 팔 필터 기존 결함 수정(§3). 휘겸 각인이 6 cm로 커서 인쇄처럼 보임 → 4.2 cm·폭 1 cm, 평소 어두운 홈(불투명 .72). 소단 팔찌가 렌즈 소매에 덮임 → 팔찌를 손목 관절 쪽으로, 렌즈 소매 시작을 4 mm 앞으로.
2. 근접 확인: 담허 삼베 감개가 밝은 스프링처럼 보임 → 21바퀴 촘촘·짙은 삼베. 호리병 봉인지가 허리를 가로질러 판처럼 뜸(가장 먼 점을 바닥으로 잡아 축이 기울고, 빈 단면 반경 0) → 축을 입구–무게중심으로, 단면 평균·보간, 아랫배 곡면에 2.4 mm 띄움. 봉인 글씨가 원+세로획이라 서양 기호(Φ)처럼 읽힘 → 지붕획·흔들리는 세로 줄기·가로 세 획의 부적 필치. 봉인 빛을 종이 전체가 아닌 주사 획에만.

## 5. 남은 항목과 사용자 판단

- 미술 취향·손맛(장식 크기·색·빛 세기, 매듭 흔들림 감도) 최종 수락은 사용자 플레이.
- 설오 곡사 바람결은 1인칭에서 화살이 시선과 거의 같은 축이라 작게 보인다(어깨너머에서 더 잘 보임).
- 담허 호리병 1인칭에서는 봉인지가 손 쪽 반대면에 있어 기예·각도에 따라 보이지 않을 수 있다(정적 외형은 휴식·전술 시점에서 보임).
- 휘겸 팔집 고정구는 과잉 장식 금지 조항에 따라 손잡이 끝 매듭 한 곳으로 대신했다.
- 부적 종이 접힘은 기존 소단 부적 메시·글씨 셰이더(SODAN-TOOL-1)를 바꾸지 않기 위해 추가하지 않았다.

## 6. 재개 방법

`signature-arms.mjs` 한 파일이 정적 장식(dress*)과 배우 상태(`SignatureArms`)를 모두 가진다. 위치 조정은 각 dress 함수의 뼈 공간 좌표, 빛은 `seolo/damheo/hwigyeom/sodan` 메서드. 헤드리스 확인은 허공터 `HonroApp.trainingClass=cls; HonroApp.launch(1,true,skill)` → `HonroApp.tvFirstPerson=true` → 조준 → `HonroApp.chargePower=()=>p; HonroApp.beginCharge()`, entry는 `HonroApp.scene.actors3d.entries`의 `.signature`.

## 7. 출고

- 공식 `npm run build` EXIT 0. 산출물 변화는 알려진 Linux 환경 드리프트(cte 패킷·dss-title·index.html·native.json·generated 정리)뿐이라 되돌렸다. 변경 모듈은 모두 네이티브 `topview/src`라 생성 모듈 해시 변화 없음.
- master `a6b643c`(fast-forward, `752e254` 위). GitHub Actions: `pages build and deployment` success, `Verify public topview campaign` success(공개판 검증), Seolo HCE runtime synchronization·HCE Sodan preflight success.
