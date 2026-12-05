# HONRO HPX Parameter v1 — 물성 및 충격량 초기 정량 정본

> **2026-12-05 최신 사용자 결정 — HPX-M v1.3:** §11이 실제 방어 반응/혼행 충격량/부적의 최신 물성 정본이다. §10의 내적 시스템·공격 구성비 및 피해 공식은 유지하되 **적군 방어 벡터는 재밸런싱**, 소단 혼행 J0를 하향, 주박 부적 O06~10의 J는 0으로 변경한다. §10의 old D 예시, 소단/부적 base J와 기존 방어값 유지 지시만 역사값으로 대체한다. §9의 화살 ×.5/일반 점프 H×1.2 및 기타 HPX 물성은 보존. [HPX 정본 §14.6~14.7](WORLD_3D_HPX_PLAN.ko.md).

> **2026-12-05 HPX-M 최신 사용자 결정:** §9 HPX-R2 v1.1(화살 J×.5, 일반 H×1.2)을 계승하고 **§10 형·기·혼 기반 충격량(v1.2)**을 추가한다. 기존 existence.ts의 실제 A/D 내적을 모든 공격성 J에 적용. 혼령 계열 J=0의 일괄 예외는 폐기하며, 기존 피해용 형기혼 수치와 피해 공식은 그대로 유지한다. 아래 §1~8의 상충하는 혼령 무충격 규칙은 역사 판본이다. [HPX 실행 정본 §14](WORLD_3D_HPX_PLAN.ko.md).

> **2026-12-05 HPX-R2 최신 사용자 결정:** 아래 §1~8의 숫자는 최초 v1 및 HPX-R 구현 이력의 기준표로 보존한다. 실제 적용값은 **§9가 우선**한다. 설오 화살 계열 충격량 ×0.50(1/3 아님), 일반 점프 최대 높이 ×1.20. 다른 물성·성장·낙하 임계값·settle 기준은 유지한다. [실행 정본 §13](WORLD_3D_HPX_PLAN.ko.md#13-hpx-r2--지표-관통-긴급-수정-및-조작밸런스사망-방향-보완).

> **후속 보완:** HPX-R §12에 따른 [추가 안정화/시체 물성](#8-hpx-r-추가-물성-및-안정화-정책)과 CTE-Q §7 장식물 충돌 계약을 함께 적용한다. 기존 기준 화살·낙하·질량/마찰 v1 수치를 보존하며, 실제 실행 경로에서 등록/충격량 계산/성장을 검증한다.

2026-12-05 KST · 구현 전 기본값. [HPX 실행 정본](WORLD_3D_HPX_PLAN.ko.md) · [CTE-Q](WORLD_3D_CTE_Q_PLAN.ko.md).
이 표는 임의 placeholder가 아니라 사용자가 요구한 정량 기준과 실제 등록부를 기준으로 역산한 초기 게임 물성이다. 실측 물질 상수/구현 검수 결과는 아니다. HPX-2에서 모든 reachable actor/skill/child ID에 명시적으로 설정하고, HPX-3에서 실제 조작·성능·난이도 검수로 필요한 값만 변경. 변경은 registry와 이 문서에 함께 기록하며, 미등록 ID를 runtime silent default로 처리하지 않는다.

## 1. 단위와 기준 문제

SI: kg, m, s, m/s, m/s², N·s, J/kg. g=9.81. 보행/제어 이외의 지상 넉백에 별도 exp damping을 사용하지 않는다. 다음의 평면 해석값은 contact가 평탄하고 정지한 배우에게 수평 단발이 전달된 경우이며 마찰에 의한 정지 기준이다.

| 기준 | v1 값 / 결과 |
|---|---|
| 점프 | H=1.15m, vz=sqrt(2gH)=4.75m/s, 같은 높이 체공 0.968s. 1m 턱을 통과할 수 있게 몸체 clearance와 수평 방향 제어를 검수. H=1m 자체면 4.43m/s, 체공 .903s. |
| 기준 몸체 | 100kg, grip=1, 기본 신발, 수평 흙길 path(μs=.70, μk=.50). |
| 기준 평사 | v_hit=30m/s, 목표 정지거리 1m. v0=sqrt(2μkgd)=3.132m/s, J=m*v0=313.21N·s, effectiveImpactMass=J/v_hit=10.440kg. |
| 현 평사 속도 | launch speed max 26m/s인 현재 policy 유지. 26m/s **명중**이면 J=271.44N·s, d=.751m, t=.553s. 30m/s는 사용자 기준 fixture이며 사거리/최대 속도를 바꾸라는 지시가 아니다. |
| 자유낙하 | h=4m: v=8.86m/s, ε=39.24J/kg, damage=0%; 8m: 12.53m/s, 25%; 12m: 15.34m/s, 50%; 16m: 17.72m/s, 75%; 20m: 19.81m/s, 100%. 실제 경사/충돌마다 에너지 계산. |
| 기본 impact damage | E0=39.24, E20=196.20 J/kg, ΔE span 156.96, scale=1. 일반 body 질량은 impulse 반응에 쓰고 damage는 specific energy 기준. |
| 몸체 간 충돌 | 동일 100kg, A 6m/s, B 0, e=0 정면: 각각 3m/s, j=300N·s, loss=900J, 각 450J(4.5J/kg)로 피해 없음. 일반적인 작은 몸체 접촉은 damage threshold 아래임. |
| 생존 공중 피격 | 임계감쇠 ζ=1, ω=4rad/s, v0=3m/s: max displacement v0/(e*ω)=.276m, t_peak=.25s; 사망이면 중력 보상 및 k,c 제거. |

d=J²/(2 μk g m²). 동일 J에서 m=50/100/200kg이면 d=4/1/.25m. 같은 100kg에 μk=.25/.5/1이면 d=2/1/.5m. 계수를 2배로 하면 거리 4배. 따라서 격퇴시를 평사 3.5배로 두면 정상 몸체 기준 약 12m까지 밀릴 수 있으므로 v1은 2배를 채택(실제 26m/s 명중 약 3.0m), 이후 실제 화면으로 밸런싱한다.

## 2. 재질 / 접지 계수

| 재질 키/용도 | μs | μk | θ_static (grip=1) |
|---|---:|---:|---:|
| grass 풀 | .55 | .40 | 28.8° |
| path 다져진 흙길(기준) | .70 | .50 | 35.0° |
| dirt 일반 흙 | .75 | .55 | 36.9° |
| rock 건조한 거친 암반 | 1.00 | .72 | 45.0° |
| stone/stone steps | .85 | .60 | 40.4° |
| wood/bridge deck | .65 | .45 | 33.0° |
| wetRock 실제 젖은 바위 | .38 | .28 | 20.8° |
| wetWood | .40 | .30 | 21.8° |
| mud/shallow riverbed | .45 | .32 | 24.2° |
| ice 실제 빙결 지표 | .15 | .10 | 8.5° |
| metal | .60 | .42 | 31.0° |
| crystal | .45 | .32 | 24.2° |

기존 CTE GROUND_MATERIALS grass/path/dirt/rock, water/structure의 실제 support material 및 legacy Material rock/stone/wood/metal/ice/barrel/device/support/crystal을 참조. barrel→wood, device→metal, support→실제 structure material(명시 stone 기본), ramp/steps/deck→저작 재질/wood/stone. wetRock 등은 실제 물리 재질/명시 수역·shallow 접촉에만 적용; shader의 보이는 색·비주얼 물기만 보고 분류 금지. 깊은 물/void는 지지 재질 아님. CTE 원천 재질 변경/새 ice 지형 제작을 강제하지 않는다.

μs_eff=μs*actor.grip*equipment.grip, μk_eff=μk*동일 배율. 합성 상한 1.6(정지)/1.2(운동), 하한 .05/.035, μk≤μs 보장. 이 범위는 수치적 안전 및 벽 오르기 방지의 gameplay v1 한계. 수직 벽에 의도적 climbing/adhesion 없음. 미끄럼 중 정지 조건과 능동 보행 traction은 별도 하드코딩 angle 없음.

## 3. 캐릭터 / 배우 profile

각 row: mass kg, grip 무차원, H jump height m, accelMax m/s²(능동 접선 추진 한계; 실제 friction limit 이하), impactDamageScale. 현재 walkSpeed/maxMove는 SI 환산하여 보존; 속도 증량 과업 아님. 점프는 player/AI profile을 통해 가능(일반 괴물은 AI가 최초에는 안전 보행 우선), jump=0은 동작 특성상 자발 점프 없음. 중력 1 기본. 물리적으로 닿는 배우는 모두 mass>0. 캐릭터별 점프는 v=sqrt(2gH).

| 배우 | mass | grip | H | accelMax | damageScale |
|---|---:|---:|---:|---:|---:|
| seolo / 설오 | 72 | 1.00 | 1.15 | 7 | 1.00 |
| damheo / 담허 | 75 | .95 | 1.00 | 6 | 1.00 |
| hwigyeom / 휘겸 | 92 | 1.30 | 1.30 | 8 | .90 |
| sodan / 소단 | 58 | .90 | 1.05 | 6.5 | 1.00 |
| humanoid normal / human | 78 | 1.00 | 1.00 | 6 | 1.00 |
| possessed / possessedArcher | 80 | 1.00 | .95 | 6 | 1.00 |
| possessedGuard | 110 | 1.15 | .80 | 6 | .95 |
| gateMaster | 150 | 1.20 | .80 | 6 | .90 |
| archerMaster | 95 | 1.10 | 1.00 | 6 | .95 |
| archiveFiend | 80 | .95 | .80 | 5.5 | 1.00 |
| kilnFiend | 130 | 1.15 | .65 | 5.5 | .95 |
| hound | 50 | 1.15 | 1.10 | 9 | 1.00 |
| boar | 155 | 1.10 | .55 | 7 | .95 |
| stag | 135 | 1.15 | 1.15 | 8 | 1.00 |
| ghost (떠도는 혼) | 48 | .85 | .65 | 5 | 1.00 |
| shade | 60 | .80 | .65 | 5 | 1.00 |
| mourner | 115 | 1.10 | .70 | 5.5 | .95 |
| warden (목각) | 300 | 1.20 | .25 | 4 | .90 |
| ferry_warden / midboss-stage3 | 1800 | 1.35 | 0 | 3 | .85 |
| pier_warden / midboss-stage6 | 2200 | 1.40 | 0 | 3 | .85 |
| bat | 20 | .8 | 0 | 5 | 1.00 |
| crow | 30 | .9 | 0 | 5 | 1.00 |
| lantern | 40 | .85 | 0 | 4 | 1.00 |
| empty_bier / hostile bier | 180 | .8 | 0 | 4 | 1.00 |
| funeral_bier / carried bier | 120 | .85 | 0 | 3 | 1.00 |
| porter/baeksan/bokman/ropeguard | 85 | 1.05 | .75 | 5 | 1.00 |
| woodcutter | 75 | 1.05 | .75 | 5 | 1.00 |
| medium/yeonsil/chunrye/village_healer | 60 | .90 | .65 | 4 | 1.00 |
| villager/villager_woman/village_woman/civilian/resident | 65 | .90 | .65 | 4 | 1.00 |
| litter / 호송 운반체 | 100 | .85 | 0 | 3 | 1.00 |
| binding/refuge_gate/ruin_gate/실제 고정 목표/고정 장치 | static invMass=0 | — | — | — | — |

가벼운 공중형도 수치상 실제 동물 생체 질량이 아닌 현재 대형화된 판타지 피격체의 **게임 물성**. 소단과 혼령 계열은 공격의 J=0이라는 뜻이지 배우의 질량이 0이라는 뜻 아님. 살아 있는 NPC/퀘스트 배우의 물리와 서사적 불사/비살상 보호는 분리. 고정 몸체는 설치된 문·실제 건축/장치만, flying=true/legacy fixed=true는 고정 처리 금지. named boss 소단은 player profile 또는 동일 외형의 명시 override; HP/boss flag만으로 invMass=0 처리 금지. 기존 actorScale 변화에 mass 반영할 때 아래 규칙으로 중복 확대 방지.

### 3.1 Act2/일반 legacy role / variant profiles

실제 shared/runtime/act2.js, act3-content.js, world.js, monster-rework-roster.js, monster-scale.js, CTE_ACTORS, SUMMON_TUNING에서 확인한 키. 아래 그룹 값은 위 표와 같은 순서이며 exact alias는 해당 row를 사용한다.

| 키 | mass | grip | H | accelMax | damageScale |
|---|---:|---:|---:|---:|---:|
| minecart | 240 | .65 | 0 | 4 | .95 |
| picks | 65 | .95 | .75 | 5.5 | 1 |
| waterwheel, stoneLantern, hoist (실제 고정 설치체) | static | — | — | — | — |
| resonance | 55 | .85 | 0 | 4 | 1 |
| echo (적) | 28 | .85 | 0 | 4 | 1 |
| bellCluster | 105 | .85 | 0 | 3.5 | .95 |
| monkVessel | 75 | .90 | 0 | 4 | 1 |
| keeper | 95 | 1.10 | .80 | 5 | 1 |
| bow/crossbow/slinger/fire/frost/storm/healer/ward | humanoid normal | | | | |
| guard | possessedGuard | | | | |
| leaper | 100 | 1.15 | 1.25 | 7 | .95 |
| bomber | 85 | 1.0 | .85 | 6 | 1 |
| ballista (고정 장치) | static | — | — | — | — |

monsterSpecies/monsterArchetype (pattern) override, 실제 dynamic actor 기준:
| variant/species | 기준 mass | grip | H | accelMax | damageScale |
|---|---:|---:|---:|---:|---:|
| geuseundae | 100 | 1.05 | .9 | 7 | 1 |
| dokkaebibul | 40 | .85 | 0 | 4 | 1 |
| eoduksini | 85 | 1.0 | .6 | 5 | .95 |
| sonmalmyeong | 60 | .9 | .6 | 5 | 1 |
| gaekgwi | 55 | .9 | .7 | 6 | 1 |
| dueoksini | 380 | 1.25 | .45 | 4.5 | .9 |
| yagwanggwi | 65 | 1.0 | 1.0 | 7 | 1 |
| mulgwishin | 120 | .95 | .6 | 5 | 1 |
| geuseunsae | 100 | 1.0 | .8 | 6 | 1 |
| muyeo | 60 | .9 | .8 | 5 | 1 |
| vanguard | 180 | 1.25 | .65 | 6 | .9 |
| marksman | 95 | 1.05 | .85 | 6 | 1 |
| device | 280 | 1.1 | 0 | 4 | .9 (실제 stationary면 static) |
| pursuer | 180 | 1.2 | 1.0 | 7 | .95 |

- 우선순위: explicit stationary/quest structure → actor exact named override → summonKind → 실제 species/archetype → actual class/archetype (명시 alias) → 등록 시 새 명시 profile. actorKind 외형 함수의 generic ghost fallback을 물리에 사용 금지.
- ordinary giant/growth/size: 실제 body height/radius와 art 기준 normal size의 ratio s를 사용, 기본 mass * clamp(s,0.7,4)^2.2(형상/밀도 근사, 극단 s는 explicit named override). 2배 크기→4.59배 질량. 실제 scale 확정 후 한 번 갱신; named mass/이미 반영된 합체 질량에 중복 적용 금지. elite flag로 HP 배율만큼 질량을 무조건 늘리지 않는다. captain grip ×1.1, giant size만, burning/cursed/hungry 기본 물성 동일(새 물성 기믹 승인 시 변경). 실제 합체는 참여 물성 질량 합과 momentum 합, 분리는 질량/velocity 일관성. attach/capture는 기존 body ownership 동안 중복 충돌 금지, release 시 actual pose/velocity 복원. story boss human은 별도 body type에 맞추고 일반 large boss는 size rule; 발목에 고정된 장치만 static.
- 후기 막의 named boss/role/스폰은 현행 등록부·world/stage data의 exact identity에서 추출해 v1 manifest에 alias/override 기록. 실제 physical size가 확정되면 위 유한 mass/profile 원칙으로 정량 설정. 정식 Full 3D 1막 01~10/허공터뿐 아니라 후기 막의 현재 reachable legacy/NPC/재사용 로드아웃·구판 저장 복원에 필요한 ID까지 policy coverage 검사. 기획 시점에 확인한 정적 소스의 키 외 동적 스폰 전수 live 실행은 미수행이므로 구현의 등록부 export/coverage로 확정해야 한다.

### 3.2 소환 및 비행

| summonKind | mass | grip | H | accelMax | damageScale |
|---|---:|---:|---:|---:|---:|
| stalker | 50 | .9 | .8 | 6 | 1 |
| lantern (소단 소환) | 35 | .85 | 0 | 4 | 1 |
| charger | 100 | 1.15 | .8 | 7 | 1 |
| host | 180 | 1.2 | .4 | 5 | .95 |
| warden (호혼령) | 95 | 1.05 | .6 | 5 | 1 |
| eater | 220 | 1.15 | 0 | 4 | .95 |
| echo (반향령) | 40 | .85 | 0 | 4 | 1 |
| earthbound (지박령) | static anchored effect, 실제 이동 body면 100 | 1 | 0 | 0 | 1 |

flying profile(기존 flying/summonFloating 여부/실제 physical body 확인): ζ=1.0, Fflight/m=-g−ω²x−2ζωv_rel; max control acceleration은 중력 보상 포함한 합력 한계이며 공중 정지 유지 가능해야 함. v1 ω: bat 5.0, crow 4.0, lantern 3.0, resonance 3.5, echo 4.0, bellCluster 2.5, monkVessel 3.0, flying summon lantern 3.5, floating echo 3.0, 기타 실제 flying 명시 alias 3.5 rad/s. control accel max bat/crow 40, 나머지 30m/s²(큰 충격에서 saturation 포함). 살아있는 flight profile만 적용. 사망 k=c=gravity compensation=0, passive drag는 기본 0 또는 기존 몸체 공기저항의 명시값. 살아있는 기체의 피격 후 복원력은 실제 mass와 controller에 의존, 위치 강제 복귀 금지. 타겟 목표 오차/속도에 따른 settle, 실제 큰 displacement·낙하 관찰.

## 4. 공통 제어 및 턴 값

| 키 | v1 |
|---|---|
| simulation dt | 1/30s, 필요한 접촉만 local substep |
| normal restitution | 0(명시된 특수 반사 projectile만 기존 e/policy) |
| jump cost | 기본 점프에 canonical 수평 0.35m 상당 이동력(기존 stride 환산), 공중 자발 수평 이동은 기존 이동력 내. 일반 jump height/motor는 장비/배우에 의존. |
| recoil motor recovery | 피격 후 0.16s 동안 voluntary motor off, 수동 friction/중력 유지; 0.16s 후 자세 회복/brace는 동일 traction budget. 비활성 ground body가 피격 전 좌표로 돌아가려 하지 않음. |
| sleep / slow drift / review | 아래 §8 및 HPX-R4 적용: .08m/s, .02m/.25s; tiny drift .12m/s, .03m/.25s, .15m/s², safety .5m + 1.25s lookahead; review 1.0s; 6s 원인별 복구/안전한 재분류 |
| impact_damage | E0=39.24 J/kg, E20=196.20, 기본 scale 1 |
| safety | invalid NaN/zero mass 등 validate; 물리 속도 무조건 clamp로 정상 강한 hit 숨기지 않음. 작은 몸체에 다중 J가 과도한 경우 skill/child 예산 및 실제 성능/플레이로 조정. |

평지 목표 speed는 현행 walkSpeed 및 movement canonical conversion을 그대로 사용. 자발 motor의 관성 이동 소비를 회피하지 않도록 paid horizontal distance/target budget을 추적하고 forced displacement는 무료. ground stand 위치의 가짜 spring 사용 금지. 손실이 있는 마찰로 정상 stop.

## 5. 기예 물성 v1 — 64개 플레이어 액티브

정본은 skillRedesignData.ts, warriorData.ts, occultData.ts, spatialPolicy.ts의 실제 ID. 이름이 역사 문서와 다를 경우 현행 등록부 이름(예 A09 전로시, M12 사면파 등)을 사용. 아래 값은 1경지 무장비/기본 통달. directional 화살 M_eff kg, velocity-independent directional/radial J0 N·s. R은 이미 계산된 실제 hit/effect 반경(월드 m), radial attenuation f=max(1−d/R,0). damage geometry/대상 선정은 기존 그대로. 피해 대상이지만 COM이 정확한 반경 밖이면 J=0 가능; 다중 capsule hit와 고정 장치 포함 actual center 기준. 기본 e=0, 반사/관통/유도는 기존 별도 flight policy. profile이 없는 폭발에 generic J를 자동 적용 금지. 능동 이동/제어 기술은 none이 아니라 명시 force/control/teleport 정책.

### 5.1 설오 (16)

| ID | 이름 | profile 및 v1 |
|---|---|---|
| A01 | 평사 | directional M_eff=10.44 |
| A02 | 관통시 | M_eff=10.44, pass-through η=.15 remaining, terminal residual 1.0, 속도 불변 |
| A03 | 연환시 | M_eff=8.35 첫 명중, 후속 유효 예산 ×.72/도약, 새로운 방향 실제 v_hit |
| A04 | 산개사 | M_eff=10.44 ×1.25/N (N=실제 발수), 각 발수·겹침 검수 |
| A05 | 격퇴시 | M_eff=20.88 (×2.0), 일반 body pair 연쇄, 기존 shove 추가 피해/밀침 삭제 |
| A06 | 회기시 | M_eff=8.35, 기존 회복 유지 |
| A07 | 쇄암시 | M_eff=14.62 직격, secondary radial J0=75, 직접 표적 이중 충격 제외 |
| A08 | 철화 | M_eff=10.44 직격, ironChip 파편은 총 M_eff=5.22/N, target당 child 예산 상한 5.22 |
| A09 | 전로시 | M_eff=10.44, actual turn 이후 v_hit |
| A10 | 정심 | none; 기존 준비 효과 |
| A11 | 급락시 | M_eff=12.53, 실제 단일 피해 표적과 실제 입사 XYZ v_hit 사용 |
| A12 | 귀환시 | M_eff=10.44 root, outbound/return leg 각각 cast budget .5, pass η=.15, 반환 방향 실제 v_hit, 새 leg 활성화 명시 |
| A13 | 추혼시 | M_eff=10.44, 유도 후 실제 v_hit |
| A14 | 급소시 | M_eff=7.31 |
| A15 | 칠성추혼 | root가 실제 hit할 경우 M_eff=10.44; 분열 시 총 budget M_eff=15.66/7, parent 전량 추가 금지 |
| A99 | 절명시 | M_eff=13.05, 사망/처형 타격도 J 적용 |

예상 기준: A05 100kg 26m/s 수평 충격=542.88N·s → 5.429m/s → 3.00m(μk=.5). A01 26m/s에서 72kg 설오 상대면 1.45m, 300kg 장승이면 .083m. 실제 경사·속도·마찰은 solver 결과. 1m 기준은 100kg, 30m/s, path에 국한. 고각 공격은 접촉에서 아래 방향 제거, 위 방향 보존.

### 5.2 담허 (16)

| ID | 이름 | profile 및 v1 |
|---|---|---|
| M01 | 기파 | radial J0=45, 기존 실제 소형 기파 범위 |
| M02 | 빙호 | 직접 J=0; 기폭 radial J0=75; 얼음 파편 J0 예산은 아래 child |
| M03 | 원호파 | 실제 파면 전개 방향 directional J0=45 |
| M04 | 뇌호 | 기폭 radial J0=60; 후속 전도/번개 J=0 (기존 차폐 예외의 damage는 유지, 벽 통한 push 금지) |
| M05 | 천뢰호 | marker/호리병 J=0; 실제 대상별 낙뢰 J0=90, 실제 contact/strike origin 방향; d=0일 때 strike direction(하향) |
| M06 | 화호 | 직접 J=0; 기폭 radial J0=240, fireChip/ember 별도 예산 |
| M07 | 파진목 | 설치 J=0; 파진 기폭 radial J0=45 (약한 압력) |
| M08 | 유인진목 | 설치/접촉 J=0; 기존 유인을 force/target control로, §7 |
| M09 | 축지진목 | J=0; explicit teleport lifecycle (gate 조건 유지) |
| M10 | 회생진목 | none |
| M11 | 반탄파 | none; 왕로·귀로 피해/XY 반사 그대로 |
| M12 | 사면파(현행 명칭 재대조) | none; 면/모서리 피해 그대로 |
| M13 | 연폭호 | 직접 J=0; radial total per-target budget J0=700, main .75, residual .25/N_actual, origin.z offset −.65m. |
| M14 | 동심파 | none |
| M15 | 팔괘파 | none |
| M99 | 오방봉진 | 설치 J=0, 실제 경계 위반 hit에 inward directional J0=120, 기존 횟수/제한 유지 |

M13 main J0=525; d/R=.5일 때 J=262.5, 100kg 평행 방향이라면 d=.702m. near center는 더 큰 이동/상향 성분. 실제 field origin z=폭발 중심−.65m. 기존 피해 중심/반경 및 시각 VFX는 보존. 차폐는 실제 폭발 위치, J 방향/거리만 offset origin. 다중 폭발로 같은 표적이 받은 절대 J의 합은 최대 700N·s×growth(1경지), 실제 대상별 hit cap도 유지. residual N_actual은 실제 생성 발수(7~14 등 current rule)로 결정; 낙뢰/화염/빙결 등 모든 파생 효과에 root J0 반복 금지. M06 fire child 예산은 root 240과 별도로 최대 60, M02 frost child는 별도 최대 15. 수치 검수에서 과도하면 profile 조정.

### 5.3 휘겸 (16)

근접 radial 원점은 시전자 COM, 방향은 표적 COM에서 바깥(실제 3D). 근접의 유효 반경은 현재 hit geometry의 최대 reach, 너무 짧아 attenuation이 0이 되는 직격은 hit geometry에서 측정한 실제 반경/거리 정의를 일치시킨다. 일반 검술은 피격 방향으로 나가며, 대미지 계산은 기존 그대로.

| ID | 이름 | profile 및 v1 |
|---|---|---|
| S00 | 평참 | radial J0=200 |
| S01 | 도약참 | direct strike J0=180 + 실제 body contact (총 해당 target event ≤350N·s, 중복 방지) |
| S02 | 사생참 | radial J0=300 |
| S03 | 횡참 | radial J0=220 |
| S04 | 파산격 | landing radial J0=180+min(220,.22*m_caster*abs(vz_impact)), actual impact origin −.25m z; 기존 낙차 피해 별개, 착지 body energy도 공통 |
| S05 | 회신참 | radial J0=180 |
| S06 | 회풍참 | 경로 strike outward J0=170/대상 1회, body contact 별도 ledger |
| S07 | 연참 | none (모든 연타 J=0) |
| S08 | 응수세 | stance none, 실제 반격 radial J0=200 |
| S09 | 월영참 | directional J0=150, actual blade direction |
| S10 | 견인참 | inward J0=220, 제한된 pull controller §7, 기존 후속 베기/공중 target 유지 |
| S11 | 관통참 | directional J0=100, 통과 시 .15 잔여 예산 전달, 속도 그대로; 계속 관통 정책 보존 |
| S12 | 회륜검기 | directional J0=160/N_blades, per-target cast cap 160 |
| S13 | 파진연격 | 경로 strike J0=180, follow-up은 선택 검술 자체 profile |
| S14 | 파열참 | hit radial J0=180, direct+area 동일 target 중복 없음 |
| S15 | 쇄진돌격 | physical body contact + strike J0=180, 해당 접촉 episode 공격 추가 J≤180, 실제 contact m*v는 유지. 같은 target 매 tick 추가 impulse 금지. |

위의 max/cap은 스킬로 주입하는 추가 impulse 및 event budget에 대한 것이지 실제 물리 contact J를 왜곡하여 운동량 보존을 깨라는 뜻 아님. 도약참 총 event ≤350은 추가 공격 J를 필요시 감소시키는 목표; body contact 자체의 J가 350을 넘더라도 실제 response는 보존. intentional rush landing 보호가 이미 기예 특성으로 존재하면 impactDamageScale profile로 명시하고 동일 일반 낙하 임계값 사용. 피격 제어/연계 조건을 단순화하다 기존 기예 의미를 없애지 않는다.

### 5.4 소단 (16)

| ID | 이름 | profile |
|---|---|---|
| O01 | 혼령탄 | none |
| O02 | 투과령 | none |
| O03 | 역천령 | none |
| O04 | 황천창 | none |
| O05 | 회귀망령 | none |
| O06 | 쇠망부 | none |
| O07 | 증오부 | none |
| O08 | 현형부 | none |
| O09 | 섭혼부 | none |
| O10 | 지박부 | none |
| O11 | 배회령 | 설치/소환 none |
| O12 | 등불귀 | 설치/소환/혼령탄 none |
| O13 | 호혼령 | 소환/방호/치유 none |
| O14 | 먹귀 | 소환 J=0; 실제 capture/release lifecycle, 기존 포획 의미 보존 |
| O15 | 반향령 | 소환 및 반향 none |
| O16 | 만혼귀결 | none |

소환귀의 실제 몸체 충돌은 공통. 기본 배회령/혼령 마법 공격 J=0; 실제 물질적 돌격/타격을 하는 legacy charger/host만 directional strike J0=120/180, body contact로 처리. 반향은 root의 none 계승. 부적 디버프는 유지.

## 6. 적군/파생/legacy 기예 전수 정책

shared/runtime/world.js MONSTER_SKILLS 19개, act2.js 8개, 재사용 player ID에 별도 값을 부여하지 않음. 현행 실제 등록 키를 기준.

| ID | 이름 | profile |
|---|---|---|
| HBM01 | 깨물기 | outward J0=75 |
| HBM02 | 멧돼지 돌진 | body contact + strike J0=150, 1회/episode |
| HBM03 | 뿔 받기 | outward J0=150 |
| HBT01 | 울림비명 | radial J0=45 |
| HBT02 | 메아리침 | directional J0=35 |
| HGS01/HGS02 | 망자의 한숨/상여그늘 | none |
| HBR01 | 뿌리쐐기 | directional M_eff=8.0 |
| HBR02 | 흙울음 | radial J0=150 |
| HLN01/HLN02 | 혼불방울/혼무씨 | none |
| HSH01/HSH02 | 수의가시/매듭실 | none, 결박 유지 |
| HCW01 | 썩은깃 | directional M_eff=5.0 |
| HCW02 | 검은깃비 | radial J0=85 |
| HWD01 | 장승못 | directional M_eff=12.0 |
| HWD02 | 터줏바람 | directional J0=250, 기존 예고 방향/대상/interrupt 유지; 고정 거리 enemyPush 삭제 |
| HMO01 | 곡소리 | radial J0=110 |
| HMO02 | 상여추 | radial J0=180 |
| H2CART | 철륜 파편 | directional M_eff=9.0 |
| H2PICK | 쪼개는 날 | directional M_eff=6.0 |
| H2WATER | 역류 물살 | radial J0=150 |
| H2STONE | 법등의 재 | none |
| H2RESONANCE/H2ECHO | 빈 종의 울림/되돌아온 소리 | none |
| H2HOIST | 인양추 | radial J0=200 |
| H2KEEPER | 묵종 공명 | none |

child modes (실제 spatialChildPolicy와 runtime child/zone/monster spawned attack registry 추가 확인):
| mode | v1 |
|---|---|
| seekChild | A15 예산 총 15.66/실제 7발 |
| hunterBolt | physical arrow root의 분열/후속 예산 비율 .35, 실제 생성 N으로 분할; soul/root none이면 0 |
| ironChip | A08 총 M_eff 5.22/N |
| fireChip/ember | M06 root 별도 총 J0 60/N, 실제 단일 child radial/directional 원래 방향; 동일 폭발 두 번 금지 |
| frostChip/iceShard | M02 root 별도 총 J0 15/N |
| stormBolt | M04/M05 등 원래 electric follow-up J=0; M05 실제 천뢰 이벤트만 §5.2 |
| summonBolt/spiritRain/nightBolt/convergeSpirit | none |
| meteor | legacy 물질 meteor이면 radial J0=220, marker 자체 none; 소단 효과 none |
| arcBolt | 전격/기운 none; 물리 명시 root면 root 예산 안에서 분배 |
| same-mode volley/echo | actual physical root follow-up .45 first, 이후 ×.66; 최대 root follow-up total ≤1.25×base; 기존 피해 성장과 독립. soul none 계승. |
| delayed/repeated fire/chain/stake/beam/counter | root 표의 명시 event policy, 중복 hit/child impulse 금지. 지속 피해 tick에 일반 impulse 없음. |

역사적/적 전용 LA/LM/LS/LO 및 S99/O99의 기존 mode는 현재 플레이어 ID와 의미가 달라질 수 있다(예 LA10 mark, LS08 grapple). ID prefix 제거로 매핑 금지. 실제 legacy mode 및 damage action을 기준으로 명시 alias manifest를 컴파일/로드 후 생성한다. 기본 결정표: physical arrow arrow/pierce/ricochet/triple/push/bind/break/sticky/mark/windArrow/homing/return→M_eff 10.44(관통 η=.15, triple total×1.25/N, push 20.88, break 14.62, mark/bind 8.35); pull→inward 220N·s; shieldthrow→directional J0=140; 물질 검기 crescent/twinCrescent/groundwave→J0=150(다발 예산 분배); leap/slam/spin/dash/quake/guard/lift/recall/charge/vault/cataclysmCharge→body contact+공격 J0=180, slam/quake landing radial 300, lift 실제 upward impulse 180; grapple→기존 explicit motion controller; 물질 blast/bounce/cluster/firetrail/delay/shatter/resonate→실제 burst radial J0=150/75/240/60/150/120/75, frost/lightning/marker→60/60/0; gravity→attract force; wall/placement→0; legacy curse/혼령/부적/비물질 mode→0. legacy classification은 모드뿐 아니라 실제 root 계통/효과 정책으로 확정, ambiguity는 해당 ID의 명시 row 추가. 기존 등록부의 S99/O99/몬스터 보스 변형·소환 attack가 실제 reachable인지 확인하고 같은 원칙으로 v1 명시. 구판 저장의 mode semantics 유지, 피해/탄도 변경 금지.
- 후기 막/특수 스크립트의 미확인 신규 ID는 실제 register 이후 skill geometry/effect를 조사해 위 물리적 계열(physical arrow/solid projectile, blast, body strike, spiritual, control) 중 하나로 명시 매핑하고 값과 이유 기록. **런타임 fallback으로 적용하지 말 것**. 등록부 전체 자동 coverage를 반드시 통과하며, 목록 밖 ID는 검사 실패 후 추가. passive/event-only 및 non-damage 명시 none.
- 20 player passive AP01–05, MP01–05, SP01–05, OP01–05 자체 공격 impulse=0. AP01 follow-up, AP04/05 등 기존 growth, SP02 grip/impact resistance, SP03 jump, MP01 gourd secondary, MP05/OP effects 등은 아래 공통 modifier를 통해 실제 이미 승인된 효과만 적용. passive 피해 효과의 모션은 originating event profile. 실제 active 64개 및 passive 20개와 runtime registered count가 다를 경우 최신 등록부를 기준으로 명시 reconcile.

## 7. 성장/장비 및 기존 특수 제어

- 기본 SP growth: 실제 현재 경지 rank r=1..8, impulse multiplier=1+.025*(r−1) (최대 1.175). J=0은 그대로 0. 물리적으로 의미 있는 active만 적용; 통달 master level은 기존 별도 정규화된 통달 rank/proficiency가 실제 있을 때 1+0.10*t (t=0..1, 승인 통달 체계에서 해석); SP와 동일 원천이면 한 번만 적용(중복 성장 금지). 기존 계수 중 J 성장 명시 대상은 modifier로 합치고 기예 피해 계수를 J에 암묵적으로 곱하지 않는다. 기본 SP/통달 J 합성 상한 1.30, 장비 포함 최종 1.60 초기. 모드별 base budget/caps 역시 growth 적용 1회.
- 휘겸 SP02 단련의 기존 knockbackResistance 효과는 무조건 속도 감소/추가 감쇠 대신 grip factor 1+.025*(r−1) 및 해당 승인된 guard/impact resistance(기존 장비 수치 재사용 가능)를 명시 modifier로 전환. 기존 단련의 HP/방어 보존. SP03 경신은 H multiplier 1+.025*(r−1) (jumpHeight, 따라서 vz=sqrt(...)), 기존 이동/도약 기예 효과와 중복 여부 점검. 신규 장비 시스템/아이템 추가하지 않고 기존 항목의 파라미터 변경 hook 지원.
- 기존 gearImpulse co_noncrit의 1회 anchor, hw_brace knockbackScale=.60 등 승인된 기믹은 attack impulse receipt modifier로 표현하고 회수/조건 유지. anchor는 명시 마법적 impulse 차단(모든 중력/낙하 무효 아님), brace는 grip 또는 impulse transmission modifier 중 의미에 맞는 하나; 2중 방어 금지. se_push wallSlow, co_jump/co_soul/so_land 등 기존 장비 move/refund 효과 실제 world contact/착지 event로 이행. 신규 아이템의 물성 예시(향후 데이터만): grip×1.2, mass×1.15, jumpHeight×1.2, impactDamageScale×.8, effectiveImpactMass×1.25. mass 증가 시 기존 motor의 force 한계를 표현하려면 base strength를 그대로 유지, 가속 감소; 신규 전체 밸런스 수정은 후속.
- M08 유인진목의 이동 유인, S10 견인참, HWD02, 오방봉진, 물귀신/특수 몬스터의 pull: 기존 trigger/range/status를 보존하며 공통 setMotionTarget/applyForce/applyImpulse에 연결. M08 유인 controller max acceleration 3m/s²(접지력 내), S10 pull J0=220 + 기존 효과 기간 동안 max 5m/s²/최대 속도 기존 이동/도착 한계로 제한. M99 boundary J=120 inward/기존 1회, HWD02 J=250 direction. 자의적으로 벽 통과/높은 곳 스냅/낙하 위치 복귀 금지. 명시적으로 부양·지박·공중 강제 제어가 있는 경우 controller override가 입력이 되며 충돌을 건너뛰지 않는다. 축지/포획은 명시적 비연속 action, 별도 물리적 impulse 아님.
- 검수는 actor/skill/material/gear/child 모두 key, resolved profile, mass, μs/μk, J, v_hit, Δv, energy, damage, stop distance/time, turn settle 로그를 대표 fixture에서 추출. actual game event에서 NaN, 누락, old impulse 이중 적용, mass=0 dynamic, wrong unit을 실패로 처리. 미리 정의된 모든 수치는 구현 시 채택 후 변경 근거를 보고. physical target 1m는 위의 정확한 reference 조건에서 지켜야 한다. 

## 8. HPX-R 추가 물성 및 안정화 정책

| 정책 | 초기값/계약 |
|---|---|
| 살아 있는 지상 배우의 피격 회복 | .16s motor 중단, 이후 v_t=0의 posture brake; 기존 traction 및 motor acceleration budget 공유, 별도 무한 damping/고정 spring 없음 |
| physical Sleep | grounded/feasible hover, 속도≤.08m/s, .25s path length≤.02m; hover 목표 오차≤.04m, static equilibrium 가능, no new meaningful J |
| Passive nonblocking | 속도≤.12m/s, .25s path≤.03m, tangent accel≤.15m/s², HPX-R4 safety 통과; exit speed>.18m/s 또는 위험/새 사건 즉시 |
| Passive safety | 현재 몸체 외곽에서 위험 경계 여유 .5m, 실제 support 및 다음 1.25s trajectory sweep. 공중 정점/실제 낙하/충돌 임박은 Passive 아님 |
| 6s 장기 정체 복구 | HPX-R4 원인별 실제 해소. 안전한 near-critical drift만 v≤.25m/s, .25s path≤.0625m, accel≤.15m/s²로 완화; exit v>.30m/s/위험/새 사건. 실제 낙하/빠른 motion은 계속 resolving |
| Action review | 마지막 의미 있는 motion/event 이후 ~1.0s, .25s 판정은 가능하면 포함. 새 event reset. 같은 gate를 적/소환/후속/승패/저장 재개에 적용 |
| 몸체 충돌 | e=0 유지, static/actor earliest TOI 및 동시 국소 contact 4~8 bounded iteration 후보; 실제 충돌 에너지 한 번만 commit |
| solid scenery | invMass=0, 나무/가지/목재 구조=wood(젖은 경우 wetWood), 바위=rock(실제 수분 상태 wetRock), 돌=stone, 금속/기타 실제 등록 재질. material table 기존 값 사용. 실제 고체의 이동/투사체 collision 동일 |
| corpse | 생전 mass 및 grip, terrain μeff, gravityScale=1, restitution=0, locomotion/brace/flight controller off. 살아 있는 actor 및 corpse 간 보행/충돌 mask 제외, static/실체 projectile/폭발 impulse와 상호작용. HP/AI/kill/reward 없음, 전장 유지 동안 잔존. 실제 누운 자세의 저비용 hull; 임의 mass 감소/시체용 별도 물리법칙 없음 |
| S14 | J0=180 N·s 유지, 실제 검기 impact/전개 중심과 기존 hit geometry의 reach/방향 사용(시전자 origin 금지) |
| M13 | origin.z=-.65m 방향 offset 및 total 700N·s/target v1 유지. offset 때문에 실제 폭발 범위 내 표적이 부당하게 누락되면 attenuation의 거리/반경은 original explosion center/실제 target envelope의 공통 거리 계약, 방향만 낮춘 origin. 피해/VFX/차폐 중심 그대로, budget 중복 금지. 실제 명중 사례로 확정 |

- 모든 값은 구현 전/후속 초기값. 기존 100kg 기준 평사 313.21N·s와 1m, 4/20m 낙하 임계값, 기존 64 기예의 v1 의도는 변경하지 않는다. 실제 검수로 조정 필요 시 해석 근거와 변경값을 함께 기록. 재질/장비/통달을 추가로 하드코딩하거나 등록되지 않은 물성을 자동 인간형 fallback으로 통과시키지 않는다. 몸체 실제 운동·전투 event로 coverage를 증명한다.

## 9. HPX-R2 적용 물성 (v1.1)

2026-12-05 사용자 승인, 구현 전 최신 계약. 기준은 실제 HPX-R runtime `1a8867276`의 hpx-attacks.mjs/hpx-parameters.mjs. 기본표를 중복 작성하거나 새 physics mode를 도입하지 않고 공통 계수를 기존 물성에 한 번 적용. §13 실행 정본과 함께 검수.

### 9.1 설오 화살계 충격량

- 공통 arrowImpactScale=.50. 기존 A계 물리 화살 및 동등 legacy LA 계열의 실제 hit event에 적용. 직접/방사 shock/파생/관통 잔여량/귀환/분열/연속 시위·통달·장비 modifier 등 실제 root 계통을 통해 **단 한 번** 적용. 기존 수치 표를 base로 유지하는 경우 runtime 최종량과 보고서는 아래 값으로 확인. 개별 M_eff를 먼저 절반으로 바꾸고 common factor를 또 곱하지 말 것. 물리 화살 스킬을 적이 재사용해도 기예 물성 동일. 별도 몬스터 고유 깃/목편/충격파, 담허/휘겸/소단, 일반 몸체 충돌·점프 J는 변경 금지.

| ID / 기예 | 기존 base | 최종 1경지 무장비 v1.1 |
|---|---:|---:|
| A01 평사 | 10.44kg | 5.22kg |
| A02 관통시 | 10.44kg | 5.22kg; η=.15 및 residual, 비행 속도 유지 |
| A03 연환시 | 8.35kg | 4.175kg; 연쇄 감쇠 그대로 |
| A04 산개사 | 10.44×1.25/N kg | 5.22×1.25/N kg |
| A05 격퇴시 | 20.88kg | 10.44kg |
| A06 회기시 | 8.35kg | 4.175kg |
| A07 쇄암시 | 14.62kg + shock 75N·s | 7.31kg + shock 37.5N·s |
| A08 철화 | 10.44kg + ironChip 5.22/N kg | 5.22kg + ironChip 2.61/N kg |
| A09 전로시 | 10.44kg | 5.22kg |
| A10 정심 | none | none |
| A11 급락시 | 12.53kg | 6.265kg |
| A12 귀환시 | 10.44kg | 5.22kg; leg budget 그대로 |
| A13 추혼시 | 10.44kg | 5.22kg |
| A14 급소시 | 7.31kg | 3.655kg |
| A15 칠성추혼 | root 10.44kg; seekChild 15.66/7 kg | root 5.22kg; seekChild 7.83/7 kg |
| A99 절명시 | 13.05kg | 6.525kg |

- rank/SP/통달/장비 및 기존 target brace modifier는 그대로. 유효 충격 질량은 게임 물성이지 화살의 생체/실제 질량이 아님. 물리 damage는 실제 후속 collision의 에너지로 계속 계산. 피해 공식/발사 속도/탄도/관통 후 속력 변경 금지. 
- 100kg, horizontal 30m/s, μk=.50의 수동 운동 기준: 평사 J 313.2→156.6N·s, Δv 3.132→1.566m/s, 정지거리≈1.0→.25m. 실제 살아 있는 배우의 능동 회복, 재질, 경사, 공중 제어는 위 값과 달라질 수 있음. A05, 26m/s, 100kg: Δv 5.4288→2.7144m/s, 수동 정지거리 3.00→.751m. 30kg 까마귀 A05: 18.096→9.048m/s. 공중 변위는 비행 제어 포화/충돌 등과 함께 실제 검증. 기존 1m 기준을 계속 PASS 조건으로 사용하지 않는다.

### 9.2 일반 점프 높이

일반 점프 가능 profile의 base H에 공통 jumpHeightScale=1.20, 이후 기존 SP03 및 장비 배율 합성. H=0 유지. g=9.81m/s² 고정, vz=sqrt(2gH). 특수 rush/도약 기예 및 점프 이동력 비용/공중 조향 한도 변경 금지.

| 배우 | 기존 H | 적용 H | 자유 점프 초기 vz |
|---|---:|---:|---:|
| 설오 | 1.15m | 1.38m | 5.203m/s |
| 담허 | 1.00m | 1.20m | 4.852m/s |
| 휘겸 | 1.30m | 1.56m | 5.532m/s |
| 소단 | 1.05m | 1.26m | 4.972m/s |

기본 H가 양수인 기타 지상 배우에도 동일 ×1.2. 비행/고정/점프 불가 배우 제외. 실제 높이 증가가 20%이며 초기속도 증가율은 약 9.54%임. 실제 구렁 탈출/천장/교량/지면 접촉과 이동 예산 검수. 질량·마찰·충돌 피해·비행 제어·1s turn settlement·corpse lifecycle 수치는 변경하지 않는다.

## 10. HPX-M 형기혼 결합 및 초기 추가 물성 (v1.2)

2026-12-05 사용자 승인 방향의 초기 설정. 기존 §9의 수치를 선행 적용(현재 R2 구현 원격 미확인; 실제 합성은 R2와 통합 후 검증). 기존 양의 impulse profile의 값/발수/반경/감쇠/성장/장비 정책은 유지. 모든 공격성 impulse의 실제 전달량에 §14 M4 내적을 한 번만 적용. 이 표는 지금까지 계열 일괄 제외됐던 실제 순간 공격에 부여하는 **추가 base J**의 정본이다. 실측 최종 밸런스 아님.

### 10.1 공통 결합 계수 및 기준값

A=normalizedAttack(실제 hit의 attack vector), D=effectiveDefenseForUnit(피격 직전). C=A.form*D.form+A.qi*D.qi+A.soul*D.soul. J=J_base*기존 성장·장비·거리·발수·잔여 budget 등* C. HPX-R2 arrowImpactScale=.50 포함 1회. D는 반응 계수이며 정규화하지 않는다. 피해의 clamp(.1,1.5) 및 soulAffinityBonus 증폭은 현행 피해용으로만 유지. 충격량은 내적 0이면 0, 1 초과 가능. 실제 J가 0인 기예/이벤트는 그대로 0. 예시 아래의 수치는 base existence.ts (아직 상태/장비 변경 전) 값이다.

| D 대상 | D 형/기/혼 | A01(.96,.04,0) | M06(.28,.72,0) | O01(0,.16,.84) |
|---|---|---:|---:|---:|
| neutral fixture | 1/1/1 | 1 | 1 | 1 |
| human | 1/1/.88 | 1 | 1 | .8992 |
| crow | 1.15/1.04/1.08 | 1.1456 | 1.0708 | 1.0736 |
| ghost | .20/1.05/1.32 | .2340 | .8120 | 1.2768 |
| shade | .24/1.05/1.28 | .2724 | .8232 | 1.2432 |
| lantern | .18/1.10/1.34 | .2168 | .8424 | 1.3016 |
| resonance/echo | .06/.40/1.32 | .0736 | .3048 | 1.1728 |

- **중요:** 방어 벡터가 배타적 존재 성분이 아니라 감수성이므로 human에 대한 혼령탄 J는 .8992이고 거의 0이 아님. 이를 억지로 .1로 clamp하거나 D를 변경하지 않는다. 실제 공격의 base J 차이/질량/마찰로 초기 밸런싱. 향후 더 배타적인 혼 반응을 원한다면 별도 사용자 승인된 존재 수치/피해 균형 개편으로 한다.
- A01 at 30m/s, 100kg, R2 base M_eff=5.22kg: neutral/human J=156.6N·s, Δv=1.566m/s, μk=.5 수동 평지 d≈.25m. 같은 100kg ghost profile만 가정하면 J=36.6444N·s, Δv=.3664m/s, d≈.0137m. 실제 ghost mass=48kg 및 grip=.85는 그대로 적용하여 다른 결과가 나옴. 형기혼은 질량/마찰 및 기존 성장과 별개다.
- 혼령탄 base 최대 J0=100N·s: 중립 100kg에서 1m/s 및 μk=.5일 때 정지거리≈.102m. human 78kg, grip1, path μk=.5인 최대 J≈89.92N·s, d≈.135m; ghost 48kg, grip=.85, path μk=.425인 최대 J≈127.68N·s, d≈.849m. 동일 거리 감쇠를 받으면 실제 지상 수동 정지거리에는 f²가 곱해진다. 실제 능동 회복/공중/경사/접촉은 solver 결과. 일반 인간형을 과도하게 밀지 않으면서 혼령 상대의 충분한 반응을 시작값으로 의도한다.

### 10.2 소단 및 실제 혼령 공격의 base impulse v1.2

단위 N·s. J0는 기존 실제 hit geometry 내 최대 또는 직접 event 기준(거리 감쇠/실제 발수·예산 분배 전). 기존 hpx-attacks의 directed/radial profile 사용. 비물질/곡선/유도 효과에는 유효 힘/충격량을 부여하되 0kg body 및 물리 투사체로의 변환 없음. 아래 값은 사용자 대신 선택한 초기 게임 물성으로 정량 fixture에서 위 §10.1의 범위를 확인하고 실게임 검수한다. J0 값을 임의 damage coefficient에서 복사하지 않는다.

| ID | 이름/실제 event | base J 및 전달 정책 |
|---|---|---|
| O01 | 혼령탄 | 기폭 radial 100; 직접/기폭 동일 대상 중복 금지 |
| O02 | 투과령 | per-target cast budget 120: 통과 순간 directional 총 24, 최종 radial 96; 속도/phase 유지 |
| O03 | 역천령 | 원혼비 실제 burst radial, 총 150/N_actual; 최초 분열 marker J=0 |
| O04 | 황천창 | 실제 접촉/기폭 radial 160, 발사·직격과 동일 폭발의 이중 J 금지 |
| O05 | 회귀망령 | outgoing pass directional 총 20, 실제 공중 burst radial 35, return burst radial 85; per-target 총 140, 미발생 event 예산 자동 이월 금지 |
| O06 | 쇠망부 | 최초 실제 적중 directional 20, 쇠약 자체 J=0 |
| O07 | 증오부 | 최초 실제 접촉/기폭 25, 현재 hit geometry에 맞는 directional/radial; 지속 적대 효과 J=0 |
| O08 | 현형부 | 최초 실제 radial 25; 같은 hit의 기존 pre-damage D snapshot, 이후 명중부터 현형된 D |
| O09 | 섭혼부 | control, 피해/밀침 없는 포획·전향 의미 유지 |
| O10 | 지박부 | 초기 실제 burst radial 50, 지박/둔화 및 라운드 DoT J=0; 사망 시 지박령 설치 event J=0 |
| O11 | 배회령 | 소환 0, 실제 배회령 공격 directional 75(기존 summon 공격 A 사용) |
| O12 | 등불귀 | 소환 0, 실제 summonBolt directional 90(실제 진행 방향, O12 attack vector) |
| O13 | 호혼령 | 소환/방호/치유 0 |
| O14 | 먹귀 | 포획/HP 전달/방출 자체 0, 실제 몸체 contact와 물리 release는 HPX 기본. 별도 실체 공격이 등록돼 있으면 해당 attack profile |
| O15 | 반향령 | 소환 0, 실제 반향탄은 root의 profile, 기존 followup/echo 감쇠(.45×.66^i 및 기존 cap) 1회 적용; 추가 전체 root 예산 무제한 복제 금지 |
| O16 | 만혼귀결 | per-target root 180, 실제 N개의 convergeSpirit에 균등 분배, 각 child pass .6×180/N directional·terminal .4×180/N radial. marker/순수 수렴의 위치 표시 J=0 |

순수 투과의 directional은 actual XYZ path tangent/velocity, radial은 실제 burst origin 및 기존 반경에서 distance falloff. 실제 radius=0 직격은 directional event로 매핑(무효 radial 때문에 J=0이 되는 것 방지). directId/폭발 중심과 대상 COM의 일치로 direction=0일 때 실제 입사 방향의 명확한 fallback을 사용. 실제 발생한 burst만 예산 소비; 기존 damage event와 차폐/투과는 변경하지 않는다. O03/O16/N 등 root/child mode에서 실제 생성 수를 capture하여 보존, rank의 발수 증가에 J 전체가 비정상적 증가하지 않도록 함. 기존 영체 phase/stopper는 J>0과 분리. 반향/관통의 실제 A는 기존 damage receipt와 동일, 새 벡터 없음.

### 10.3 기타 실제 혼령/기가 전달하는 공격

| 기존 ID/mode | 신규 base J 정책 |
|---|---|
| HGS01/HGS02 | radial 65/55 |
| HLN01/HLN02 | radial 75/65 |
| HSH01 | directional 75 |
| HSH02 | 최초 예고 실제 burst radial 35; 결박 자체는 0, 기존 예고/방패 보호 유지 |
| HMO01 곡소리 | radial 100 |
| H2STONE | radial 60 |
| H2RESONANCE | radial 75 |
| H2ECHO | directional 70 |
| H2KEEPER | radial 100 |
| summonBolt | 실제 O12(90) 또는 명시 실제 root profile; blanket spiritualChildren 무효화 금지 |
| spiritRain / convergeSpirit | O03/O16의 root 분배표 적용 |
| nightBolt / arcBolt / stormBolt / 기타 child | 실제 root의 공격성 burst/직격이면 기존 명시 J profile을 계승·분배; 기존 M04/M05의 부가 전도처럼 의도된 비추진 follow-up은 명시 none. 혼령 계열이라는 이유만으로 none 금지. 신규 혼령 계열의 실제 damaging child에 별도 parent budget이 없으면 root base 안에서 N으로 분배 |
| meteor | 기존 실제 폭발 profile. legacy 혼령 폭발이면 100 radial, 실제 존재 vector 사용, O prefix만으로 none 금지 |
| legacy LO/O99 | 등록 mode의 의미 기준: 즉시 피해 burst 100 radial, 실제 직접/투과 hit 60 directional(다발 분배), 부적/초기 저주 25, pure control/DoT/heal/summon 0. existing reachable ID별 명시 profile resolve(단순 클래스 fallback 금지) |
| legacy summon charger/host | 기존 실제 HPX 공격성 J0 180 유지, 실제 summon attackForHit vector의 내적 적용. 별도 몸체 접촉은 e=0 solver 그대로 |

- 위 ID 외 이미 양의 J를 가진 모든 A/M/S/몬스터/legacy/파생/스크립트 공격은 기존 profile 유지하고 내적을 최종 곱한다. M99 등 별도 attack impulse 경로의 동일 결합 확인. HPX-R2 물리 화살 1/2는 기존대로 유지. 이전 사용자 승인 no-shove(연참 등), 순수 제어/설치, 상태이상/DoT/HP 전달, 단순 소환의 0은 의도된 의미이므로 보존. 다른 스킬 계열의 균형과 기본 물성 변경 금지. 등록부에서 혼령/부적의 실제 첫 피해 event가 누락되지 않도록 실제 event를 전수 검사. 특수 body contact/중력/마찰/낙하/배우 간 연쇄 등은 공격 전달 계산과 별개이며 C 재적용 금지.
- 실제 형기혼 coupling은 authorized hit 직전 vector snapshot을 공통 공유한다. 해당 공격과 기존 hit eligibility, armor/치명타/피해 clamp/피해 보너스는 그대로. 추후 모델/시각 효과 변경으로 physics coupling을 조정하지 않는다. 새 값·profile 경로 및 밸런스 조정이 필요하면 기존 계산 대비 측정/사유를 보고하고 별도 존재 반응값 변경은 사용자 승인 필요.

## 11. HPX-M v1.3 — 형기혼 차등 방어 및 혼행/주박 조정

2026-12-05 사용자 승인. §10에서 정의한 실제 hit의 normalized A와 effective D의 내적 C, 피해 multiplier의 기존 clamp/affinity 및 다른 damage layer, HPX의 J_base/거리/성장/물리 적분을 유지한다. **수치만 조정한다.** D는 방어력이나 구성비가 아니라 해당 성분의 피해/충격 반응값이므로 값이 낮을수록 저항이 강함. 공격 A 표는 바꾸지 않는다. 별도 damage용 D와 impulse용 D를 도입하거나 D를 정규화하지 않는다.

### 11.1 몬스터별 기본 방어 반응 D=(형, 기, 혼)

계열별 디자인 중심은 형 (1,.7,.4), 기 (.8,1,.6), 혼 (.25,.4,1.1). 사용자가 예시로 든 수치이며 모두 동일해야 한다는 뜻이 아니다. 일반 형 타입의 혼 반응은 소단의 실제 피해/플레이 감각을 위해 .45~.60을 주로 채택, 두꺼운 무생물/고정 구조 및 명시 기믹은 더 낮아도 된다. 기형은 물질과 주술의 중간, 혼형은 일반 .18~.35/.35~.60/1.05~1.25 및 대표 떠도는 혼의 기존 높은 혼 취약성 1.30. 혼령의 원래 저항과 강한 취약성/현형 기믹을 보존. 모든 표는 초기 데이터이며 기존 동적 상태/명시 퀘스트/보스 약점의 delta는 기존 helper가 계산.

**일반 물질/기형 및 1막 실제 종류**

| registry ID | 계열 | 형 | 기 | 혼 |
|---|---|---:|---:|---:|
| human (적군), possessed | 형 | 1.00 | .72 | .52 |
| bow, possessedArcher | 형 | 1.02 | .75 | .55 |
| crossbow, slinger | 형 | 1.00 | .75 | .54 |
| guard, possessedGuard | 형 | .92 | .80 | .50 |
| leaper | 형 | 1.00 | .78 | .52 |
| hound | 형 | 1.00 | .72 | .48 |
| boar | 형 | .96 | .72 | .46 |
| stag | 형 | 1.00 | .78 | .52 |
| bat | 형/혼 | 1.15 | .76 | .60 |
| crow | 형/혼 | 1.15 | .78 | .60 |
| gateMaster | 형/기 | .95 | .92 | .55 |
| archerMaster | 형/기 | 1.02 | .82 | .55 |
| fire, frost, ice | 기 | .80 | 1.00 | .60 |
| storm, bomber | 기 | .76 | 1.05 | .62 |
| healer, ward | 기 | .83 | 1.00 | .64 |
| archiveFiend | 기/혼 | .78 | 1.02 | .72 |
| kilnFiend | 기 | .86 | 1.08 | .60 |
| medium (적) | 기/혼 | .72 | 1.02 | .75 |
| warden | 형/기 | .88 | .95 | .55 |
| mourner | 형/혼 | .78 | .82 | .90 |
| golem | 형/기 | .83 | .94 | .48 |
| ballista | 형/장치 | .92 | .80 | .38 |
| ghost | 혼 | .25 | .40 | 1.30 |
| shade | 혼 | .28 | .48 | 1.20 |
| lantern | 혼 | .22 | .55 | 1.25 |

**2막 및 후기 막 실제 종류·변형**

| registry ID | 계열 | 형 | 기 | 혼 |
|---|---|---:|---:|---:|
| minecart | 형 | .98 | .72 | .45 |
| picks | 형/혼 | 1.00 | .78 | .58 |
| waterwheel | 형/기 | .94 | .83 | .48 |
| stoneLantern | 기/혼 | .65 | .95 | .82 |
| hoist | 형 | .98 | .78 | .44 |
| keeper | 기/혼 | .77 | 1.04 | .75 |
| resonance | 혼 | .08 | .40 | 1.20 |
| echo | 혼 | .08 | .36 | 1.20 |
| bellCluster | 혼/기 | .14 | .55 | 1.16 |
| monkVessel | 혼/형 | .24 | .58 | 1.10 |
| echo가 곡괭이에 들린 실제 변환형 | 형/혼 | 1.00 | .80 | .85 |
| geuseundae | 형/혼 | .88 | .75 | .80 |
| dokkaebibul | 기/혼 | .22 | .86 | 1.14 |
| eoduksini | 혼 | .24 | .50 | 1.18 |
| sonmalmyeong | 혼/기 | .30 | .64 | 1.15 |
| gaekgwi | 혼 | .25 | .45 | 1.18 |
| dueoksini | 형/기 | .87 | .91 | .55 |
| yagwanggwi | 형/혼 | .88 | .78 | .82 |
| mulgwishin | 기/혼 | .70 | 1.02 | .86 |
| geuseunsae | 형/혼 | .86 | .75 | .80 |
| muyeo | 기/혼 | .75 | 1.05 | .75 |
| vanguard | 형 | .91 | .78 | .52 |
| marksman | 형 | 1.02 | .78 | .55 |
| device | 형/기 | .92 | .86 | .46 |
| pursuer | 형/기 | .93 | .90 | .60 |
| bier (적 상여/물질) | 형 | 1.00 | .80 | .35 |
| gate (실제 고정 구조) | 형 | 1.00 | .82 | .30 |

**보스/특수**
- named boss 및 midboss의 기존 명시적 보스 기믹/약점/phase별 D는 의도된 계약 보존. 기존 기본 boss 키를 사용하는 경우 fallback 시작값: boss (.94,.88,.65), boss:1 (.80,.95,.90), boss:2 (1,.82,.62), boss:3 (.72,1.10,.75), boss:4 (.80,1.05,.92), boss:5 (1,.86,.65), boss:6 (.92,1.02,.78). bat/crow boss·midboss 기존 형 .90/.92 유지, qi .86/.84, soul .72/.72. 실제 named ferry_warden / pier_warden 등 목질·암반 대형 body는 별도 실제 identity/protection 검토, 기본 warden 계열(.88,.95,.55)에서 보스 고유 계약 우선. HP/질량 자체를 새 D 때문에 자동 재조정하지 않는다.
- **아군/플레이어 및 중립 일반인, 더미, 일반 아군 소환귀는 이번 몬스터 밸런싱 범위 아님.** 기존 플레이어/아군 human (1,1,.88), dummy/neutral fixture (1,1,1), civilian (1,1,.88), 기존 명시된 ally summon profiles 및 고정 목표/문 보호 계약을 유지한다. 적군 human 키의 수정을 아군 branch가 함께 읽지 않도록 기존 defenseForUnit의 대상 역할 resolve를 분리한다. 적군 소환/형상 변화/전향은 실제 배우 정체성 유지(단순 side 변경으로 D 변경 금지). 사용자 제공 커스텀 override와 실제 장비/상태는 그대로.
- **1막 소단 합류 전 혼령 예외:** 현재 shared/runtime/act1-roster.js의 defenseProfiles가 01~10 기본 캠페인에서 ghost/shade/lantern에 형 반응 .65/.72/.70을 부여한다. 초기 파티가 설오 중심이며 소단이 아직 없어서 적절한 공략이 가능하도록 만든 기존 의도. 명시된 동일 범위에서 새 D ghost (.60,.65,1.20), shade (.68,.80,1.15), lantern (.65,.68,1.22) 초기 적용. 기본 전장/허공터/사용자 커스텀의 일반 profile과 혼동 금지. 초반 필수 혼령을 설오/담허/휘겸으로 실제 클리어 가능해야 함. 소단 합류 후에는 일반 혼형 값. 기존 설오 A01 형 96%를 감안하여 낮은 .25를 1막 일반 캠페인에 무조건 적용 금지.
- 실제 override 정리: existence.ts MONSTER_EXISTENCE 및 defenseForUnit, migrateAirborneBalance의 old bat/crow override, act1-roster.js, act2.js configureEnemy의 일반/영체 일괄 D 및 possession 전환, world.js act3Fiend human override, 실제 map/monster rework/diversity/phase/보스/동적 spawn의 u.existenceDefense 저장/주입 호출처 전수 조사. 본 표가 **실제 유효 D**에 반영되도록 명시 identity/variant/role을 단일 데이터에서 resolve. 종류가 아닌 단순 행동 패턴을 방어 타입으로 혼동하지 않음. 이미 정의된 종족 변형의 명시 값만 사용. 신규/누락 종류는 실제 체형·기믹으로 명시 profile 설정하고 이유 기록, silent default 1:1:1로 통과 금지. 의도적인 고유 override는 식별/목적과 새 값 기록. 기존 saved generated defense(예 honroAct1DefenseRevision=1, act2 기본 주입)는 출처/old value를 근거로 versioned update, 실제 사용자 override/동적 existenceShift/현형/soulDefenseBonus/장비를 무조건 덮지 않는다. 반복 Continue에서 재적용/누적 금지. 기존 migrateAirborneBalance의 HP/XP 효과를 재발동시키지 않는다.
- 실제 피해도 달라지는 것이 사용자 의도다. 일반 human에 A01 C=.9888, M06 C=.7984, O01 C=.552(기존 .8992 대비 약 38.6% 감소; 피해 전용 추가 modifier 제외). 일반 기형 (.8,1,.6)에 O01 C=.664. ordinary ghost에 A01=.256, M06=.358, O01=1.156. 과도한 소단 약화/형 타입 편중을 막기 위해 ordinary form의 O01 C가 일반적으로 .45~.65 안에 있도록 초기값·실제 전투 평가. 예외는 명시 기믹뿐. 피해 공식/스킬 기본 피해/공격 A/HP/armor/난이도를 새 D에 맞춰 자동 보정 금지. 초반 01~10(소단 합류 전 포함), 후반의 형/기/혼 혼합 전투와 소단의 턴당 피해/처치 소요 턴을 실제 확인. 지나치게 저조한 matchup은 해당 D의 일반적 성격 안에서 수치만 소폭 조정하고 근거/전후를 보고한다. 피해와 impulse의 D를 다르게 하지 않는다.

### 11.2 소단 혼행 기본 J0 하향 및 정량 기준

기존 §10.2에서 **제안된** v1.2 값 대비 혼행 J0를 낮춘다. 실제 current master는 아직 HPX-M 미구현인 만큼 이는 0→새 base가 아니라 v1.2 설계안→v1.3 설계안의 비교다. 기존 성장 1+.025*(rank−1), 장비/거리/발수·잔여 budget 1회, 새 D 내적 1회. 다른 클래스 및 몬스터의 기존 base impulse는 유지(그들도 D 변화의 공통 결과는 받는다). 충격량 단위 N·s, maximum raw/per-target cast budget. 실제 방향/감쇠/phase/stopper/피해 의미는 §10.2와 동일.

| ID | 기예 | v1.2→v1.3 J0 | 새 예산 |
|---|---|---:|---|
| O01 | 혼령탄 | 100→80 | 실제 기폭 radial 80 |
| O02 | 투과령 | 120→100 | pass 총 20 + terminal radial 80 |
| O03 | 역천령 | 150→120 | 실제 N 원혼비 radial 120/N |
| O04 | 황천창 | 160→150 | 실제 직격/기폭 총 150, 같은 event 중복 없음 |
| O05 | 회귀망령 | 140→115 | outgoing 총 15 + air burst 30 + return burst 70 |
| O16 | 만혼귀결 | 180→150 | per-target 150/N 실제 child; pass 60% + terminal 40% |
| O11 | 배회령 | 75→60 | 소환 J=0, 실제 공격만 directional 60 |
| O12 | 등불귀 | 90→70 | 소환 J=0, actual summonBolt 70 |
| O15 | 반향령 | root 계승 | 소환 0, 새 root J에 기존 감쇠/예산 적용 |
| O06~O10 | 주박 부적 전체 | 기존 20~50/0→0 | 실제 hit, burst, trap OP01, 지속 효과 모두 **J=0**, 피해/상태/부착 유지 |
| O13/O14 | 방호/포획 | 0→0 | 기존 의미 유지, body contact 기본 역학 유지 |

- Legacy LO/O99 및 child: 실제 **혼행 공격 root**의 §10.3 burst 100→80, 직접/투과 60→50, root budget에 N 분배. 실제 부적/저주 부착은 25→0. Legacy O/LO의 ID prefix만으로 무관 실제 summon physical charge에 배율 부과 금지. 등불귀/반향 등 소단 혼행의 실제 root J 계승. 명시된 적군 혼령 스킬 HGS/HLN/HSH/HMO/H2 등은 §10.3 J0를 보존하고 새 D 내적 적용. 순수 설치/치유/제어/DoT/S07 등 기존 승인 zero 보존.
- **물리적으로 가능한 목표의 정의:** 기존 질량/마찰을 유지하며 모든 혼행을 2m로 강제할 수 없다. 예로 O01의 새 base 80N·s와 일반 ghost mass48/grip.85, human mass78/grip1, grass μk=.40, 아래 D 사용 시 기본 경지 수동 평지 최대 .556m vs .041m. 같은 J를 2m ghost로 만들려면 O01의 base가 약 151.7N·s여야 하며 이는 사용자의 충격량 하향 결정과 상충한다. 따라서 **강한 혼행의 충분한 명중 시 혼형 약 2m vs 형형 약 20~30cm**를 v1.3의 representative strong benchmark로 사용하고, 기본기/파생타/먼 폭발은 더 짧은 반응이 정상이다. 질량/그립/비행 복원/중력/지형을 임의 변경하여 숫자를 맞추지 않는다.
- 구체적 보정 기준 O04 황천창 A=(.24,.06,.70), J0=150, ordinary human D=(1,.72,.52), ordinary ghost D=(.25,.40,1.30). C_human=.6472, C_ghost=.994. 수평 최대 충격(falloff=1), 평탄한 grass, 두 몸체 정지, 능동 제동 없는 Coulomb 기준:

| 경지 | 형 인간 78kg (J/거리) | 혼 떠도는 혼 48kg (J/거리) |
|---|---|---|
| 1 | 97.08 N·s / .197m | 149.10 N·s / 1.446m |
| 8 (기존 ×1.175) | 114.069 N·s / .273m | 175.1925 N·s / 1.997m |
| 8, path μk=.50 비교 | 114.069 N·s / .218m | 175.1925 N·s / 1.598m |

- 이는 **해석적 최대 수평 전달 기준**이며 실제 O04의 기폭 위치/반경, 저경지, passive/active posture brake/공중 복원 등이 결과를 바꾼다. 실제 HPX solver/허공터에서 정상 입사 및 가까운 실제 적중의 displacement/velocity/settle 측정(일반 ground ghost·human 형 비교, grass/path, rank1/8). 강한 공격의 혼형 displacement 목표 약 1.5~2.2m, 형형 .15~.35m의 초기 검수 범위(상기 조건의 strong/max reference, 모든 적중의 의무값 아님). 값이 작으면 실제 falloff/방향/타이밍/제동 결과 먼저 분석하고 필요 시 base J와 D를 합리적 범위에서 최소 조정, 보고. D의 피해 밸런스를 희생하거나 강한 J를 무조건 적용/임의 위치 이동하는 방식 금지. 목표가 기존 J 하향/피해 균형과 동시에 성립하지 않으면 실제 차이와 이유를 명시한다.
- 일반 화살의 1/2 HPX-R2, 기존 1s settle, 시체·낙하/보행/마찰, HPX-M1~3의 motion/shape/marker, 현행 넓은 hitbox 보호는 그대로. 부적 O06~10는 실제 damage가 있는 경우도 J=0이며 공격성 HPX hit receipt 자체는 존재한다. 물리와 별개의 부착 표시는 HPX 정본 §14.7을 따른다.
