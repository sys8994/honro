# SKILL-QA 2026-12-08 — 전수 대조표 / 수정 1차 결과

기준 master `1f3b72d`; 조사·수정 기준 `962ea1f`. 사용자 결정 및 [계획](WORLD_3D_SKILL_QA_20261208_PLAN.ko.md). 정본 [기예](WORLD_3D_SKILL_REDESIGN.ko.md), [탄도](PROJECTILE_FLIGHT.md), [피해](../DAMAGE_EXISTENCE_SYSTEM.md), [HPX](WORLD_3D_HPX_PARAMETERS_V1.ko.md), [VFX](WORLD_3D_DYNAMIC_VFX_PLAN.ko.md), [SFX](WORLD_3D_SOUND_DESIGN_NOTES.ko.md), [SP](../SP_BALANCE_CONTRACT.md).

**검수 범위 구분:** 아래 64행은 수정 전/후 등록 정본과 소스 정책을 대조한 결과다. 실제 전투 64종 발동 PASS 표가 아니다. 특수 실행 경로는 표에서 분리 표기하며, 파생/설치/직접행동/모든 장비 및 태세 조합의 실기 검증은 미완료다. A=접촉 발동, B=시간/거리 또는 명시 단계 발동. Case 1=배우·월드 접촉, 2=월드 접촉, 3=배우 접촉, 4=양쪽 투과. 관통·다단 공격의 실제 피해 대상은 stopper와 독립. —=비행 없음. HPX는 기본 등록값(실제 경지·질량·방어·거리 감쇠 및 특수 파생 계수 이전), VFX tail은 일반 root 비행 기본→8경지(초), 성장값은 프로파일 등록 배율, SFX는 음원 그룹이다.

| 기예 | 이전 정본 | 이전 코드 | 개정 정본 | 개정 코드 | HPX 기본 | tail 초 | VFX 8경지 배율 | SFX |
|---|---|---|---|---|---|---|---|---|
| A01 평사 | A/1 | A/1 | A/1 | A/1 | momentum 10.44 ×0.5 | 0.00→0.00 | 기본 고정 | bow |
| A02 관통시 | A/1 | A/1 | A/1 | A/1 | momentum 10.44 ×0.5 | 0.30→0.43 | width×1.18, alpha×1.3, size×1.25, impactSize×1.25 | bow |
| A03 연환시 | A/1 | A/1 | A/1 | A/1 | momentum 8.35 ×0.5 | 0.35→0.50 | width×1.18, alpha×1.3, glow×1.25 | bow |
| A04 산개사 | A/1 | A/1 | A/1 | A/1 | momentum 13.05 ×0.5 | 0.28→0.40 | width×1.18, alpha×1.25 | bow |
| A05 격퇴시 | A/1 | A/1 | A/1 | A/1 | momentum 27.144 ×0.5 | 0.30→0.43 | width×1.2, alpha×1.3, size×1.25, impactSize×1.25 | bow |
| A06 회기시 | A/1 | A/1 | A/1 | A/1 | momentum 8.35 ×0.5 | 0.30→0.43 | width×1.18, alpha×1.3, size×1.2, impactSize×1.2 | bow |
| A07 쇄암시 | A/1 | A/1 | A/1 | A/1 | momentum 14.62 ×0.5 | 0.35→0.50 | width×1.25, alpha×1.3, size×1.2, impactSize×1.2 | bow |
| A08 철화 | A/1 | A/1 | A/1 | A/1 | momentum 10.44 ×0.5 | 0.40→0.53 | width×1.18, alpha×1.25, size×1.2, impactSize×1.2 | bow |
| A09 월벽시 | A/1 | A/1 | A/1 | A/1 | momentum 10.44 ×0.5 | 0.30→0.45 | width×1.18, alpha×1.3 | bow |
| A10 정심 | — | — | — | — | 없음 | — | alpha×1.35, size×1.2, impactSize×1.2 | bow |
| A11 급락시 | A/2 | A/2 | A/2 | A/2 | momentum 12.53 ×0.5 | 0.40→0.56 | width×1.18, alpha×1.35, size×1.2, impactSize×1.2 | bow |
| A12 귀환시 | B/1 | B/1 | B/1 | B/1 | momentum 10.44 ×0.5 | 0.35→0.50 | width×1.18, alpha×1.3, size×1.2, impactSize×1.2 | bow |
| A13 추혼시 | A/1 | A/1 | A/1 | A/1 | momentum 10.44 ×0.5 | 0.40→0.58 | width×1.2, alpha×1.25 | bow |
| A14 급소시 | A/1 | A/1 | A/1 | A/1 | momentum 7.31 ×0.5 | 0.30→0.43 | width×1.18, alpha×1.3, size×1.15, impactSize×1.15 | bow |
| A15 칠성추혼 | B/1 | B/1 + 정점 분열 | B/1 | B/1 (시간/선접촉) | momentum 10.44 ×0.5 | 0.40→0.55 | width×1.18, alpha×1.2 | bow |
| A99 절명시 | A/1 | A/1 | A/1 | A/1 | momentum 13.05 ×0.5 | 0.40→0.58 | width×1.25, alpha×1.3, glow×1.25 | bow |
| M01 기파 | A/1 | A/1 | A/1 | A/1 | radial 45 | 0.35→0.35 | 기본 고정 | qi |
| M02 빙호 | B/2 | B/2 | B/2 | B/2 | radial 75 | 0.45→0.63 | alpha×1.25, size×1.25, impactSize×1.15, kick×1.15 | gourd |
| M03 원호파 | A/1 | A/1 | A/1 | A/1 | directional 45 | 0.38→0.52 | width×1.3, alpha×1.25, glow×1.2 | qi |
| M04 뇌호 | A/2 | A/2 | A/2 | A/2 | radial 60 | 0.35→0.52 | width×1.25, alpha×1.25, size×1.25, impactSize×1.25, glow×1.25, kick×1.15 | gourd |
| M05 천뢰호 | A/2 | A/2 | A/2 | A/2 | directional 90 | 0.40→0.55 | width×1.3, alpha×1.2, size×1.25, impactSize×1.25, glow×1.35, kick×1.2 | gourd |
| M06 화호 | A/2 | A/2 | A/2 | A/2 | radial 240 | 0.50→0.70 | alpha×1.25, size×1.25, impactSize×1.2, glow×1.25, kick×1.2 | gourd |
| M07 파진목 | A/2 | A/2 | A/2 | A/2 | radial 45 | 0.30→0.43 | alpha×1.3, size×1.25, impactSize×1.25 | stake |
| M08 유인진목 | A/2 | A/2 | A/2 | A/2 | 없음 | 0.30→0.43 | width×1.25, alpha×1.3, size×1.25, impactSize×1.25 | stake |
| M09 축지진목 | A/2 | A/2 | A/2 | A/2 | 없음 | 0.30→0.43 | alpha×1.3, size×1.25, impactSize×1.25 | stake |
| M10 회생진목 | A/2 | A/2 | A/2 | A/2 | 없음 | 0.30→0.43 | alpha×1.3, size×1.2, impactSize×1.2 | stake |
| M11 반탄파 | B/2 | A/2 + 거리 소거 | A/2 | A/2 (1회 반사 → 2차 접촉) | 없음 | 0.40→0.55 | width×1.25, alpha×1.3, glow×1.3 | qi |
| M12 사면파 | B/2 | B/2 (정점 분열) | B/2 | B/2 (정점 + 0.16초 → 착점 3개) | 없음 | 0.35→0.48 | width×1.3, alpha×1.2, glow×1.2 | qi |
| M13 연폭호 | A/2 | A/2 | A/2 | A/2 | radial 700 | 0.55→0.75 | alpha×1.25, size×1.25, impactSize×1.25, kick×1.2 | gourd |
| M14 동심파 | — | — | — | — | 없음 | — | width×1.3, alpha×1.3, glow×1.2 | qi |
| M15 팔괘파 | A/1 | A/1 | A/1 | A/1 | 없음 | 0.38→0.52 | width×1.25, alpha×1.3, glow×1.2 | qi |
| M99 오방봉진 | A/2 | A/2 | A/2 | A/2 | directional 120 | 0.35→0.50 | width×1.3, alpha×1.25, size×1.25, impactSize×1.25 | stake |
| S00 평참 | — | — | — | — | radial 200 | — | 기본 고정 | sword |
| S01 도약참 | A/1 | A/1 | A/1 | A/1 | radial 180 | 0.33→0.47 | width×1.2, alpha×1.25, size×1.2, impactSize×1.2, kick×1.2 | sword |
| S02 사생참 | — | — | — | — | radial 300 | — | width×1.35, alpha×1.25, glow×1.3 | sword |
| S03 횡참 | — | — | — | — | radial 220 | — | width×1.35, alpha×1.25, glow×1.25 | sword |
| S04 파산격 | A/2 | A/2 | A/2 | A/2 | radial 180 | 0.40→0.55 | width×1.25, alpha×1.25, size×1.25, impactSize×1.25, kick×1.2 | sword |
| S05 회신참 | — | — | — | — | radial 180 | — | width×1.35, alpha×1.2, glow×1.3 | sword |
| S06 회풍참 | A/2 | A/2 | A/2 | A/2 | radial 170 | 0.35→0.50 | width×1.25, alpha×1.3, kick×1.2 | sword |
| S07 연참 | — | — | — | — | 없음 | — | width×1.25, alpha×1.25, glow×1.3 | sword |
| S08 응수세 | — | — | — | — | radial 200 | — | width×1.25, alpha×1.3, size×1.25, impactSize×1.25, glow×1.25 | sword |
| S09 월영참 | A/1 | A/1 | A/1 | A/1 | directional 150 | 0.28→0.42 | width×1.3, alpha×1.2, glow×1.25 | blade |
| S10 견인참 | A/1 | A/1 | A/1 | A/1 | inward 220 | 0.28→0.42 | width×1.25, alpha×1.3 | blade |
| S11 관통참 | A/2 | A/2 | A/2 | A/2 | directional 100 | 0.30→0.45 | width×1.25, alpha×1.3 | blade |
| S12 회륜검기 | A/2 | A/2 | A/2 | A/2 (중심탄; 검날 별도) | directional 160 | 0.30→0.43 | width×1.25, alpha×1.25 | blade |
| S13 파진연격 | A/2 | A/2 | A/2 | A/2 | radial 180 | 0.33→0.48 | width×1.3, alpha×1.25, kick×1.2 | sword |
| S14 파열참 | A/1 | A/1 | A/1 | A/1 | radial 180 | 0.28→0.42 | width×1.35, alpha×1.2 | blade |
| S15 쇄진돌격 | B/2 | B/2 | B/2 | B/2 | radial 180 | 0.35→0.49 | width×1.25, alpha×1.25, size×1.2, impactSize×1.2, kick×1.2 | sword |
| O01 혼령탄 | B/1 | B/1 | B/1 | B/1 | radial 80 | 2.00→2.00 | 기본 고정 | spirit |
| O02 투과령 | B/4 | B/4 | B/4 | B/4 | radial 80 | 1.80→2.00 | width×1.3, alpha×1.25 | spirit |
| O03 역천령 | B/1 | B/1 | B/1 | B/1 | radial 120 | 1.80→2.00 | width×1.2, alpha×1.2 | spirit |
| O04 황천창 | B/3 | B/3 | B/3 | B/3 | radial 150 | 1.50→1.95 | width×1.25, alpha×1.25, size×1.25, impactSize×1.25 | spirit |
| O05 회귀망령 | B/2 | B/2 | B/1 | B/1 (시간/접촉) | radial 70 | 2.00→2.00 | width×1.3, alpha×1.25 | spirit |
| O06 쇠망부 | A/1 | A/1 | A/1 | A/1 | 없음 | 0.35→0.48 | alpha×1.3, size×1.2, impactSize×1.2 | spirit |
| O07 증오부 | A/1 | A/1 | A/1 | A/1 | 없음 | 0.35→0.48 | alpha×1.3, size×1.2, impactSize×1.2 | spirit |
| O08 현형부 | A/1 | A/1 | A/1 | A/1 | 없음 | 0.38→0.52 | alpha×1.3, size×1.25, impactSize×1.25 | spirit |
| O09 섭혼부 | A/1 | A/1 | A/1 | A/1 | 없음 | 0.38→0.52 | width×1.25, alpha×1.3, size×1.2, impactSize×1.2 | spirit |
| O10 지박부 | A/1 | A/1 | A/1 | A/1 | 없음 | 0.35→0.48 | alpha×1.3, size×1.25, impactSize×1.25 | spirit |
| O11 배회령 | A/2 | A/2 | A/2 | A/2 | directional 60 | 0.40→0.40 | alpha×1.3, size×1.25, impactSize×1.25 | spirit |
| O12 등불귀 | B/4 | B/4 | B/4 | B/4 | directional 70 | 1.60→2.00 | alpha×1.25, size×1.2, impactSize×1.2 | spirit |
| O13 호혼령 | A/2 | A/2 | A/2 | A/2 | 없음 | 0.45→0.45 | alpha×1.3, size×1.25, impactSize×1.25 | spirit |
| O14 먹귀 | A/2 | A/2 | A/2 | A/2 | 없음 | 0.45→0.45 | alpha×1.3, size×1.25, impactSize×1.25 | spirit |
| O15 반향령 | B/2 | B/2 | B/2 | B/2 | 없음 | 0.40→0.40 | alpha×1.25, size×1.25, impactSize×1.25 | spirit |
| O16 만혼귀결 | B/1 | B/1 | B/1 | B/1 | radial 150 | 1.60→2.00 | width×1.2, alpha×1.2 | spirit |

## 정량 확인 및 남은 Gate

- Type/Case 등록 정합 64/64 (비행 없음 8 포함), 불일치: 없음. 실제 이벤트와 접촉 순서는 별도 시험 대상.
- HPX 등록 조회 64/64 성공. 무충격량은 기존 설계값을 보존. 경지/파편별 실제 impulse는 등록값과 별개.
- VFX 성장 프로파일 60종 × 8경지 = 480조건 직접 실행; 문제 0. 패시브 20종 × 8경지 = 160조건, 문제 0; MP02/SP02는 전용 시각 발동 없음. 비행 태세 합성 비교 56종, 문제 0. (코드의 실제 순수 프로파일 함수를 실행, 렌더링은 미실행.)
- SFX 카탈로그 64/64. 재생 이벤트/청취/전 음원 검증은 미완료.
- M11 실제 기하 모듈 시험 6/6(그중 8가지 평지 속력·고도각 조합 포함), 초기 수정 커밋에서 실행. 전체 Node 엔진 suite는 미실행.
- M11 6–15m/s, 12초 비상 상한, 유효 고체 접촉(벽 포함, 물 제외). 3차 접촉 특화는 신규 아이템/통달 미구현. v2 비행 중 저장은 기존 정책 유지.
- O05 기존 28% 왕로, 38% 공중/배우 접촉 폭발·57% 귀환 폭발 및 지형 접촉 후 95% 귀환을 유지. 배우 접촉에 기존 공중 정책을 연결하는 구현 결정. 사용자 최종 승인 B/1, 지형 관통 없음.
- A15 45° 무항력 기준 시간 0.577–1.225초. 선접촉 분열 시 고체 바깥으로 자탄 방출.
- 아군 피해 0.5와 자동 유도 분리; 동맹/소환/섭혼/반향이 네 동행에게 피해·공격 충격을 주는 경로를 공통 차단. 부적의 강제 상태/우군 운반/포획을 무단 허용하지 않는다. 저장/귀속 및 gear 예외 유지.
- SP03 점프 비용은 원래 비율을 HPX 기본 26.25에 적용. SP01 검기 발사 속력 1+0.04r. MP01 모형 상한·AP05 반올림 차이는 재현 및 설계 결정 전 미조정.
- 기본·성장·태세 VFX 합성 순서 복구, MP01 시전 스냅샷, M11 반사 typed SFX, M12 설명 및 성장표 교정. 스킬별 VFX 실제 렌더·SFX 실제 청취 전수검수 미완료.
- 공식 빌드/타입체크/전체 관련 통합시험, 최종 최신 master 대조, Pages 발행은 아직 통과 증거 없음. 검증되지 않은 상태로 master에 병합하지 않음.

## 수정 경로

`shared/engine/src/{spatialPolicy,engine,warriorMechanics,returningWraith,store,types,skillNotes,skillRedesignData,progression,skillAudioPlayer}.ts`, `topview/src/{world3d-combat,world3d-skill-geometry,hpx-world,world3d-vfx-flight}.mjs`, 관련 정본 및 회귀 시험.


## 2026-12-08 사용자 최종 확정

- M11 A/2: 지면·벽·절벽 등 유효 고체 접촉에서 기본 1회 반사 후 2번째 접촉에서만 공격 발동. 물 제외, 정상 거리 소멸 없음. 충전 초속 6~15m/s 유지. 반사 2회/3번째 접촉은 미래 장비·통달 전용으로 예약.
- A15 B/1: 충전 세기의 45° 기준 최고점 시간(약 0.577~1.225초) 또는 선접촉에서 분열, 실제 조준각과 독립. 하향 사격 선접촉 시 고체 외부로 분열. 자동 유도 적군만.
- O05 B/1: 배우·지형 접촉 및 시간 발동, 지형 관통 없음. 기존 28% 왕로, 배우/시간 38% 폭발 및 57% 귀환, 지형 접촉 후 95% 귀환, 흔적 보너스 유지.
- 사용자 플레이로 미술·감각·밸런스 검수 이관. 기본 빌드/타입체크 및 핵심 기술 회귀를 거친 공개판 제공. 이전 CI 48051607499는 sparse checkout의 assets/bgm 누락으로 빌드 실패; 스킬 테스트 미실행. 이전 공개판 1f3b72d를 성공 발행 그래프로 등록한 뒤 정식 build 수행.

## 2026-12-08 배포 전 기술 gate

- 원격 master 기준 1f3b72d; 최종 승인 및 빌드 소스 d42dbe7, 실제 CI 생성물 186781db.
- [CI 48069967285](https://github.com/sys8994/honro/actions/runs/48069967285): 타입체크, 기존 발행 자산 보존, 공식 build 모두 성공. 기하/충돌 13/13, 전투/스킬/VFX 통합 47/47, 실패 0. 위 이전 미실행 상태는 당시 결과임.
- 신규 core.79720dcf5bd79567.mjs, native.json의 기존 공개판 보존 기록 확인. 공식 빌드에서 네 CTE 생성 패킷도 갱신되었으며 맵 편집 원천은 변경하지 않았다. 임시 branch 빌드용 workflow 변경은 원상복구한다.
- 사용자 요청에 따라 검증된 빌드를 master에 통합하여 플레이 검수로 이관한다. 64종 실제 발동 전체, HPX/성장/장비/SFX/렌더 전수 검증 및 사용자 체감 검수는 별도 남은 작업이다. Pages 성공 여부는 실제 배포 결과로 확인해야 한다.
