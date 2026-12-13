# HONRO HPX — 현행 물성·충격량 정량 기준

설계값은 공격·배우·재질·장비의 실제 사건에서 검증한다. HPX-R2의 일반 점프 및 화살 계수와 HPX-M v1.3의 방어 반응·혼행·주박을 반영했다. 힘과 접촉의 소유권은 [HPX](WORLD_3D_HPX_PLAN.ko.md), 실측과 남은 차이는 [검수 기록](WORLD_3D_HPX_REPORT.ko.md)에 있다. [초기안과 변경 이력](https://github.com/sys8994/honro/blob/d7370875e8929c6147f3e303da137ccb977ddfe8/game/docs/topview/WORLD_3D_HPX_PARAMETERS_V1.ko.md)

## 1. 단위와 기준 문제

SI: kg, m, s, m/s, m/s², N·s, J/kg. g=9.81. 보행/제어 이외의 지상 넉백에 별도 exp damping을 사용하지 않는다. 다음의 평면 해석값은 contact가 평탄하고 정지한 배우에게 수평 단발이 전달된 경우이며 마찰에 의한 정지 기준이다.

| 기준 | v1 값 / 결과 |
|---|---|
| 일반 점프 | 설오 1.38m, 담허 1.20m, 휘겸 1.56m, 소단 1.26m. 양의 일반 점프 H에 공통 1.20을 적용한 뒤 SP03·장비를 합성한다. 초기 vz=√(2gH). 실제 턱 통과에는 머리·몸체 여유와 수평 이동이 필요하다. |
| 기준 몸체 | 100kg, grip=1, 기본 신발, 수평 흙길 path(μs=.70, μk=.50). |
| 중립 기준 평사 | 100kg, v_hit=30m/s, μk=.50에서 J=156.6N·s, Δv=1.566m/s, 수동 정지거리 약 .25m. 해당 조건의 유효 충격 질량은 5.22kg이다. |
| 현 평사 속도 | 기본 최대 발사 속도 26m/s 정책을 보호한다. 26m/s 수평 명중의 중립 J=135.72N·s, 100kg·μk=.50의 수동 정지거리 약 .188m. 30m/s는 비교용 fixture 조건이다. |
| 자유낙하 | h=4m: v=8.86m/s, ε=39.24J/kg, damage=0%; 8m: 12.53m/s, 25%; 12m: 15.34m/s, 50%; 16m: 17.72m/s, 75%; 20m: 19.81m/s, 100%. 실제 경사/충돌마다 에너지 계산. |
| 기본 impact damage | E0=39.24, E20=196.20 J/kg, ΔE span 156.96, scale=1. 일반 body 질량은 impulse 반응에 쓰고 damage는 specific energy 기준. |
| 몸체 간 충돌 | 동일 100kg, A 6m/s, B 0, e=0 정면: 각각 3m/s, j=300N·s, loss=900J, 각 450J(4.5J/kg)로 피해 없음. 일반적인 작은 몸체 접촉은 damage threshold 아래임. |
| 생존 공중 피격 | 임계감쇠 ζ=1, ω=4rad/s, v0=3m/s: max displacement v0/(e*ω)=.276m, t_peak=.25s; 사망이면 중력 보상 및 k,c 제거. |

평탄한 수동 운동의 정지거리는 d=J²/(2 μk g m²)다. 같은 J에 50/100/200kg의 상대 거리 비는 4:1:.25다. 같은 몸체에 μk=.25/.50/1.0의 비는 2:1:.5다. 2026-12-07 사용자 개정: A05의 유효 충격 질량은 27.144로, 이전 20.88보다 30% 높고 평사의 2.6배다. 역사적 적 전용 LA05의 20.88은 유지한다.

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

μs_eff=μs×effectiveGrip, μk_eff=μk×effectiveGrip이다. effectiveGrip에는 배우의 저작 grip과 공통 1.30, 기존 passive·장비·captain 및 실제 돌격 상태의 배율을 각각 한 번 합성한다. 합성 상한은 1.6(정지)/1.2(운동), 하한은 .05/.035이며 μk≤μs를 보장한다. 재질표의 값은 이 배율을 곱하기 전 기준값이다. 수직 벽의 adhesion과 고정 경사각 보행 차단은 사용하지 않는다.

**HPX-LANDING (2026-12-07):** 실제 신규 정적 지지면 충돌에는 위 재질표와 같은 유효 μs/μk 및 grip 상·하한을 적용한다. 충돌 중의 마찰 한계는 법선 충격량 Jn에 비례하고 첫 접촉 피해는 법선 에너지로 계산한다. 지속 접촉 물성도 이 표를 사용한다. 12m 수직 낙하·60° 건조 rock·일반 설오(grip 1.30)에서 접선은 13.29→6.11m/s, 수평은 6.64→3.05m/s다. 최초 법선 에너지는 29.43J/kg, 피해는 0이다. 최초 충돌 뒤에도 tan(60°)>1.30이므로 사면에서 하향 가속한다. [HPX §5](WORLD_3D_HPX_PLAN.ko.md#5-충돌과-물리-피해) · [02 실측](WORLD_3D_HPX_REPORT.ko.md#hpx-landing--2026-12-07)

## 3. 캐릭터 / 배우 profile

아래 표는 저작 기본값이다. mass는 kg, grip은 무차원, H는 m, accelMax는 m/s²이며 마지막 값은 impactDamageScale이다. 실행 시 §9의 일반 점프·접지 및 일반 공중 몬스터 배율을 각각 한 번 합성한다. accelMax는 기존 공중 조향·자세 회복의 기준이고 자발 지상 보행의 짧은 응답은 §4를 따른다. 보행속도는 기존 SI 환산값을 사용한다. 턴당 이동 예산은 2026-12-06의 +30% 승인에 따른다. jump=0은 자발 점프가 없고, 점프 초기 속도는 √(2gH)다.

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

가벼운 공중형도 수치상 실제 동물 생체 질량이 아닌 현재 대형화된 판타지 피격체의 **게임 물성**. 혼령 배우도 동적 양의 질량을 가진다. 공격의 충격량과 배우의 질량은 각각의 프로필에서 계산한다. 살아 있는 NPC/퀘스트 배우의 물리와 서사적 불사/비살상 보호는 분리. 고정 몸체는 설치된 문·실제 건축/장치만, flying=true/legacy fixed=true는 고정 처리 금지. named boss 소단은 player profile 또는 동일 외형의 명시 override; HP/boss flag만으로 invMass=0 처리 금지. 기존 actorScale 변화에 mass 반영할 때 아래 규칙으로 중복 확대 방지.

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

- 모델과 물성 profile의 연결은 manifest에서 생성한 `actor-geometry-data.mjs`와 `actorIdentity`가 결정한다. 명시 모델·실제 party identity·고정 목표·named NPC/보스·소환·species/variant/type·승인된 role alias를 여기서 해석하고 HPX는 그 physicalProfile의 물성표를 사용한다. 명시된 미등록 모델/소환/종류는 진단한다. 전향의 side/class 변화로 주인공 모델이나 물성을 선택하지 않는다. [캐릭터 제작 계약 §18.1](WORLD_3D_CHARACTER_SOP.ko.md)
- ordinary giant/growth/size: 실제 body height/radius와 art 기준 normal size의 ratio s를 사용, 기본 mass * clamp(s,0.7,4)^2.2(형상/밀도 근사, 극단 s는 explicit named override). 2배 크기→4.59배 질량. 실제 scale 확정 후 한 번 갱신; named mass/이미 반영된 합체 질량에 중복 적용 금지. elite flag로 HP 배율만큼 질량을 무조건 늘리지 않는다. captain grip ×1.1, giant size만, burning/cursed/hungry 기본 물성 동일(새 물성 기믹 승인 시 변경). 실제 합체는 참여 물성 질량 합과 momentum 합, 분리는 질량/velocity 일관성. attach/capture는 기존 body ownership 동안 중복 충돌 금지, release 시 actual pose/velocity 복원. story boss human은 별도 body type에 맞추고 일반 large boss는 size rule; 발목에 고정된 장치만 static.
- 후기 막의 named boss/role/스폰은 현행 등록부·world/stage data의 exact identity에서 추출해 v1 manifest에 alias/override 기록. 실제 physical size가 확정되면 위 유한 mass/profile 원칙으로 정량 설정. 정식 Full 3D 1막 01~10/허공터뿐 아니라 후기 막의 현재 reachable legacy/NPC/재사용 로드아웃·구판 저장 복원에 필요한 ID까지 policy coverage 검사. 기획 시점에 확인한 정적 소스의 키 외 동적 스폰 전수 live 실행은 미수행이므로 구현의 등록부 export/coverage로 확정해야 한다.

사망 방향은 해당 치명 J 또는 실제 속도와 자산의 저작 downAxis로 정한다. 유의한 방향이 없으면 actor identity와 세션의 결정론적 편차를 사용한다. 첫 사망 처리에서 body.deathPose를 확정하여 같은 시체 hull·표시·부착·저장에 사용하며 후속 충격으로 다시 선택하지 않는다. invMass=0의 고정 구조는 생전 heading을 유지한다. groundOffset과 downed proxy는 같은 manifest의 실제 Death 표본을 따른다.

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
| 자발 지상 보행 응답 | response=.10/ln(20)s. 유효 지지면의 접선 목표 속도에 대해 30Hz에서 90~95%까지 약 .10~.133s. 일반 grass/path의 4인 및 2m/s 지시를 실행한 값이며 정상 속도 실기 조작감 검수는 남아 있음. |
| 자발 보행 추진 한도 | 기존 actor accelMax×8과 μs_eff×normal load×6의 작은 쪽. 안정적인 실제 지지면에서만 사용. 목표 보행속도·수동 μk·시체·공중 낙하·비행 PD를 이 배율로 바꾸지 않음. 빙판·엄격한 사면의 가속은 실제 접지에 따라 느려짐. |
| 실제 도달 및 자발 제동 비용 | 지상 waypoint는 4×response, 남은 이동 예산은 6×response의 접근 시간으로 같은 motor 목표 속도를 낮춘다. 자발 보행의 입력 해제·감속까지 실제 수평거리를 한 번 청구한다. 경사 중력을 같은 유한 force/traction 안에서 전체 보상하며 수치 정지까지 제동한다. 외력·일반 jump/비행·불안정 경사·free 기예 이동·돌격은 이 보행 소유권에서 해제한다. 실제 속도·위치를 강제로 자르지 않음. |
| 돌격 착지 제동 | S01/S04/S06/S13/S15의 실제 비행과 착지 회복 동안 grip×1.50. 일반×1.30 이후 합성. 회복 중 실제 마찰로 제동하고 지상 quiet .25s, abort, 다른 행동 또는 사망 시 일반 grip 복원. |
| normal restitution | 0(명시된 특수 반사 projectile만 기존 e/policy) |
| jump cost | 기본 점프에 canonical 수평 0.35m 상당 이동력(기존 stride 환산), 공중 자발 수평 이동은 기존 이동력 내. 일반 jump height/motor는 장비/배우에 의존. |
| recoil motor recovery | 피격 후 0.16s 동안 voluntary motor off, 수동 friction/중력 유지; 0.16s 후 자세 회복/brace는 동일 traction budget. 비활성 ground body가 피격 전 좌표로 돌아가려 하지 않음. |
| sleep / slow drift / review | 아래 §8 및 HPX-R4 적용: .08m/s, .02m/.25s; tiny drift .12m/s, .03m/.25s, .15m/s², safety .5m + 1.25s lookahead; review 1.0s; 6s 원인별 복구/안전한 재분류 |
| impact_damage | E0=39.24 J/kg, E20=196.20, 기본 scale 1 |
| safety | invalid NaN/zero mass 등 validate; 물리 속도 무조건 clamp로 정상 강한 hit 숨기지 않음. 작은 몸체에 다중 J가 과도한 경우 skill/child 예산 및 실제 성능/플레이로 조정. |

평지 목표 speed는 현행 walkSpeed 및 movement canonical conversion을 그대로 사용. 자발 motor의 관성 이동 소비를 회피하지 않도록 paid horizontal distance/target budget을 추적하고 forced displacement는 무료. ground stand 위치의 가짜 spring 사용 금지. 손실이 있는 마찰로 정상 stop.

## 5. 기예별 물성 — 64개 플레이어 액티브

정본은 skillRedesignData.ts, warriorData.ts, occultData.ts, spatialPolicy.ts의 실제 ID. 이름이 역사 문서와 다를 경우 현행 등록부 이름(예 A09 전로시, M12 사면파 등)을 사용. 아래 값은 1경지 무장비/기본 통달. directional 화살 M_eff kg, velocity-independent directional/radial J0 N·s. R은 이미 계산된 실제 hit/effect 반경(월드 m), radial attenuation f=max(1−d/R,0). damage geometry/대상 선정은 기존 그대로. 피해 대상이지만 COM이 정확한 반경 밖이면 J=0 가능; 다중 capsule hit와 고정 장치 포함 actual center 기준. 기본 e=0, 반사/관통/유도는 기존 별도 flight policy. profile이 없는 폭발에 generic J를 자동 적용 금지. 능동 이동/제어 기술은 none이 아니라 명시 force/control/teleport 정책.

### 5.1 설오 (16)

| ID | 이름 | 전달 정책 |
|---|---|---|
| A01 | 평사 | M_eff=5.22kg |
| A02 | 관통시 | 5.22kg, 통과마다 잔여 예산 .15 전달, 종결 시 잔여 전량, 속도 불변 |
| A03 | 연환시 | 4.175kg, 연쇄별 ×.72 및 해당 명중 속도 |
| A04 | 산개사 | 5.22×1.25/N kg, 실제 발수 N |
| A05 | 격퇴시 | 10.44kg 및 공통 몸체 연쇄 |
| A06 | 회기시 | 4.175kg, 기존 회복 유지 |
| A07 | 쇄암시 | 7.31kg 직격과 37.5N·s 파생 충격, 같은 표적 중복 적용 제외 |
| A08 | 철화 | 5.22kg 직격 및 철편 총 2.61/N kg |
| A09 | 전로시 | 5.22kg, 실제 방향 전환 이후 명중 속도 |
| A10 | 정심 | 준비 효과, J=0 |
| A11 | 급락시 | 6.265kg, 단일 피해 표적과 실제 XYZ 입사 속도 |
| A12 | 귀환시 | 5.22kg, 왕복 leg 각각 예산 .5, 통과 .15와 실제 귀환 방향 |
| A13 | 추혼시 | 5.22kg, 유도 후 명중 속도 |
| A14 | 급소시 | 3.655kg |
| A15 | 칠성추혼 | root 직격 5.22kg, 분열 7.83/7 kg, 분열 시 root 전량 추가 금지 |
| A99 | 절명시 | 6.525kg, 처형 타격도 적용 |

표는 1경지 무장비에서 화살 계통 공통 ×.50을 반영한 값이다. 중립 100kg·μk=.50에서 A05 26m/s 수평 명중은 271.44N·s, Δv=2.7144m/s, 수동 정지거리 .751m다. 실제 대응은 경사·속도·마찰·자세 회복·비행으로 달라진다.

### 5.2 담허 (16)

| ID | 이름 | 전달 정책 |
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
| M11 | 반탄파 | none; 1회 XYZ 반사 후 2번째 접촉 왕로·귀로 피해 |
| M12 | 사면파 | none; 면/모서리 피해 그대로 |
| M13 | 연폭호 | 직접 J=0; radial total per-target budget J0=700, main .75, residual .25/N_actual, origin.z offset −.65m. |
| M14 | 동심파 | none |
| M15 | 팔괘파 | none |
| M99 | 오방봉진 | 설치 J=0, 실제 경계 위반 hit에 inward directional J0=120, 기존 횟수/제한 유지 |

M13 main J0=525; d/R=.5일 때 J=262.5, 100kg 평행 방향이라면 d=.702m. near center는 더 큰 이동/상향 성분. 실제 field origin z=폭발 중심−.65m. 기존 피해 중심/반경 및 시각 VFX는 보존. 차폐는 실제 폭발 위치, J 방향/거리만 offset origin. 다중 폭발로 같은 표적이 받은 절대 J의 합은 최대 700N·s×growth(1경지), 실제 대상별 hit cap도 유지. residual N_actual은 실제 생성 발수(7~14 등 current rule)로 결정; 낙뢰/화염/빙결 등 모든 파생 효과에 root J0 반복 금지. M06 fire child 예산은 root 240과 별도로 최대 60, M02 frost child는 별도 최대 15. 수치 검수에서 과도하면 profile 조정.

### 5.3 휘겸 (16)

근접 radial 원점은 시전자 COM, 방향은 표적 COM에서 바깥(실제 3D). 근접의 유효 반경은 현재 hit geometry의 최대 reach, 너무 짧아 attenuation이 0이 되는 직격은 hit geometry에서 측정한 실제 반경/거리 정의를 일치시킨다. 일반 검술은 피격 방향으로 나가며, 대미지 계산은 기존 그대로.

| ID | 이름 | 전달 정책 |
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

단위 N·s. 실제 명중의 방향과 3D 충돌·발동 범위를 사용한다. 다발의 예산은 실제 생성수 N으로 나누고 미발생 사건의 몫을 다음 사건으로 이월하지 않는다. 동등한 피해 사건에 직격과 기폭을 중복 합산하지 않는다.

| ID | 이름 | 전달 정책 |
|---|---|---|
| O01 | 혼령탄 | 실제 기폭 radial 80 |
| O02 | 투과령 | 표적당 총 100. 실제 통과 순간 directional 20, 종결 radial 80. 투과·속도 유지 |
| O03 | 역천령 | 실제 원혼비 각각 radial 120/N. 분열 표식 0 |
| O04 | 황천창 | 실제 접촉·기폭 radial 150. 반경 없는 직격은 실제 입사 방향 |
| O05 | 회귀망령 | 왕로 directional 15, 공중/배우 접촉 기폭 radial 30, 귀로 기폭 radial 70 |
| O06 | 쇠망부 | 적중·쇠약·잔부 J=0, 피해/상태/부착 보존 |
| O07 | 증오부 | 접촉·기폭·적대 효과·잔부 J=0, 피해/상태/부착 보존 |
| O08 | 현형부 | 적중·기폭·잔부 J=0, 같은 피해의 D는 직전 스냅샷, 이후 명중부터 현형된 D |
| O09 | 섭혼부 | 포획·전향 제어, J=0, 유효 접촉 표시 |
| O10 | 지박부 | 기폭·지박·DoT·사망 후 지박령 설치 J=0, 기존 피해와 부착 보존 |
| O11 | 배회령 | 소환 0, 실제 공격 directional 60과 공격 A |
| O12 | 등불귀 | 소환 0, 실제 혼령탄 directional 70과 진행 방향 |
| O13 | 호혼령 | 소환·방호·치유 0 |
| O14 | 먹귀 | 포획·HP 전달·방출 0. 실제 몸체 접촉과 방출 후 역학은 공통 |
| O15 | 반향령 | 소환 0, 실제 반향은 원 계통 예산에 .45×.66^i 및 기존 상한 적용 |
| O16 | 만혼귀결 | 표적당 총 150, 실제 수렴 혼령마다 150/N. 통과 directional 60%, 종결 radial 40%. 표식 0 |

진행 방향은 실제 XYZ 속도 또는 경로 접선을 사용한다. actual burst에는 실제 반경과 거리 감쇠를 적용한다. 기폭점과 COM이 겹치면 실제 입사 방향으로 결정한다. 피해/충격량의 원점과 영체 phase·stopper·차폐는 기예 사건의 기존 규칙을 따른다.

## 6. 적군/파생/legacy 기예 전수 정책

shared/runtime/world.js MONSTER_SKILLS 19개, act2.js 8개, 재사용 player ID에 별도 값을 부여하지 않음. 현행 실제 등록 키를 기준.

| ID | 이름 | profile |
|---|---|---|
| HBM01 | 깨물기 | outward J0=75 |
| HBM02 | 멧돼지 돌진 | body contact + strike J0=150, 1회/episode |
| HBM03 | 뿔 받기 | outward J0=150 |
| HBT01 | 울림비명 | radial J0=45 |
| HBT02 | 메아리침 | directional J0=35 |
| HGS01/HGS02 | 망자의 한숨/상여그늘 | radial 65/55 |
| HBR01 | 뿌리쐐기 | directional M_eff=8.0 |
| HBR02 | 흙울음 | radial J0=150 |
| HLN01/HLN02 | 혼불방울/혼무씨 | radial 75/65 |
| HSH01/HSH02 | 수의가시/매듭실 | directional 75 / 첫 기폭 radial 35. 결박·예고·보호 유지 |
| HCW01 | 썩은깃 | directional M_eff=5.0 |
| HCW02 | 검은깃비 | radial J0=85 |
| HWD01 | 장승못 | directional M_eff=12.0 |
| HWD02 | 터줏바람 | directional J0=250, 기존 예고 방향/대상/interrupt 유지; 고정 거리 enemyPush 삭제 |
| HMO01 | 곡소리 | radial 100 |
| HMO02 | 상여추 | radial J0=180 |
| H2CART | 철륜 파편 | directional M_eff=9.0 |
| H2PICK | 쪼개는 날 | directional M_eff=6.0 |
| H2WATER | 역류 물살 | radial J0=150 |
| H2STONE | 법등의 재 | radial 60 |
| H2RESONANCE/H2ECHO | 빈 종의 울림/되돌아온 소리 | radial 75 / directional 70 |
| H2HOIST | 인양추 | radial J0=200 |
| H2KEEPER | 묵종 공명 | radial 100 |

HBR01·HCW01·HWD01·H2CART·H2PICK의 실제 배우 직격은 공통 `blast()` 안에서 `directId` 피해로 전달된다. 해당 기존 momentum profile만 `directBlastContact`를 명시하며, 실제 direct 사건의 `directId` 한 표적에게만 위 M_eff와 접촉 순간 XYZ 속도를 한 번 적용한다. 주변 splash 피해에 새 radial J를 만들지 않는다. 실제 기폭 위치·차폐·피해·형기혼 snapshot과 기존 shot/event 중복 장부는 유지한다. 설오/다른 momentum 계통으로 이 예외를 암묵 확장하지 않는다. HBR의 옛 비행 수신과 H2 호환 수신은 현재 1막의 신규 생산자 목록과 구분한다.

child modes (실제 spatialChildPolicy와 runtime child/zone/monster spawned attack registry 추가 확인):
| mode | v1 |
|---|---|
| seekChild | 설오 A15의 최종 총 7.83/실제 7발 |
| hunterBolt | 실제 화살 원 계통의 후속 예산 비율 .35, 실제 생성 N으로 나눈다 |
| ironChip | A08의 최종 총 M_eff 2.61/N |
| fireChip/ember | M06 root 별도 총 J0 60/N, 실제 단일 child radial/directional 원래 방향; 동일 폭발 두 번 금지 |
| frostChip/iceShard | M02 root 별도 총 J0 15/N |
| stormBolt | M04/M05 등 원래 electric follow-up J=0; M05 실제 천뢰 이벤트만 §5.2 |
| summonBolt / spiritRain / convergeSpirit / nightBolt | 실제 원 계통에 따라 계산. O12=70, O03·O16은 §5.4 분할. nightBolt 등은 실제 공격 사건의 원 계통 예산을 계승 |
| meteor | 물질 기폭 radial 220, LO/O99 계열의 실제 혼행 기폭 radial 80. 표식 자체 0 |
| arcBolt | 실제 독립 공격이 있으면 원 계통 예산 분배. 명시 전도 등 비추진 후속 효과 0 |
| same-mode volley/echo | 최초 .45 이후 ×.66, 후속 예산의 기존 상한 ≤1.25×base. 혼행의 실제 전달도 원 계통 값을 사용 |
| LA11 rain→arrow | 실제 Type B split이 생성한 N을 `hpxChildCount`에 고정하고 기존 M_eff 10.44×화살 .50을 자식마다 1/N 배분. 분열 전 root의 기존 작은 충돌 burst는 새 radial 예산을 갖지 않음 |
| LM06 cluster→blast | 실제 Type B split 자식의 기존 radial 총 240을 실제 N으로 분배. 조기 root 충돌의 기존 사건과 분열 완료 후의 자식 사건을 구분 |
| delayed/repeated fire/chain/stake/beam/counter | root 표의 명시 event policy, 중복 hit/child impulse 금지. 지속 피해 tick에 일반 impulse 없음. |

LA11/LM06의 XYZ Type B 종료는 기존 `splitRain` controller를 호출한다. 신규 cast의 N은 피해·다발 수를 결정한 실제 `multishotProfile`의 `plan.count`이며 각 자식 snapshot에 저장한다. 유효한 중간 자식 저장/Continue도 같은 N과 원점·반향 표식·동일 hit A/D 및 1회 C를 소비한다. 기존 구 snapshot에서 optional N이 없으면 현행 호환 소비의 기존 동작을 유지한다. 과거 자식 수를 현 시점 장비·경지에서 추정해 덮지 않는다.

지연 폭발이 배우에 부착되어 중심이 그 배우 COM과 정확히 같고 실제 입사 속도가 없는 경우에는 등방 radial의 방향 합이 0이다. 해당 배우의 실제 피해는 유지하며, 중심 밖의 대상은 기존 상대 위치·반경·거리 감쇠로 전달한다. 실제 입사 속도를 가진 충돌 사건의 중심 중첩은 그 속도 방향을 사용한다.

역사적/적 전용 LA/LM/LS/LO 및 S99/O99의 기존 mode는 현재 플레이어 ID와 의미가 달라질 수 있다(예 LA10 mark, LS08 grapple). ID prefix 제거로 매핑 금지. 실제 legacy mode 및 damage action을 기준으로 명시 alias manifest를 컴파일/로드 후 생성한다. 기본 결정표: physical arrow arrow/pierce/ricochet/triple/push/bind/break/sticky/mark/windArrow/homing/return→M_eff 10.44(관통 η=.15, triple total×1.25/N, push 20.88, break 14.62, mark/bind 8.35); pull→inward 220N·s; shieldthrow→directional J0=140; 물질 검기 crescent/twinCrescent/groundwave→J0=150(다발 예산 분배); leap/slam/spin/dash/quake/guard/lift/recall/charge/vault/cataclysmCharge→body contact+공격 J0=180, slam/quake landing radial 300, lift 실제 upward impulse 180; grapple→기존 explicit motion controller; 물질 blast/bounce/cluster/firetrail/delay/shatter/resonate→실제 burst radial J0=150/75/240/60/150/120/75, frost/lightning/marker→60/60/0; gravity→attract force; wall/placement→0; LO/O99 실제 혼행 기폭 radial 80, 직접·통과 directional 50, 실제 발수로 나눔. 부적 부착·순수 제어·DoT·치유·소환 0. legacy classification은 모드뿐 아니라 실제 root 계통/효과 정책으로 확정, ambiguity는 해당 ID의 명시 row 추가. 기존 등록부의 S99/O99/몬스터 보스 변형·소환 attack가 실제 reachable인지 확인하고 같은 원칙으로 v1 명시. 구판 저장의 mode semantics 유지, 피해/탄도 변경 금지.
- 후기 막/특수 스크립트의 미확인 신규 ID는 실제 register 이후 skill geometry/effect를 조사해 위 물리적 계열(physical arrow/solid projectile, blast, body strike, spiritual, control) 중 하나로 명시 매핑하고 값과 이유 기록. **런타임 fallback으로 적용하지 말 것**. 등록부 전체 자동 coverage를 반드시 통과하며, 목록 밖 ID는 검사 실패 후 추가. passive/event-only 및 non-damage 명시 none.
- 20 player passive AP01–05, MP01–05, SP01–05, OP01–05 자체 공격 impulse=0. AP01 follow-up, AP04/05 등 기존 growth, SP02 grip/impact resistance, SP03 jump, MP01 gourd secondary, MP05/OP effects 등은 아래 공통 modifier를 통해 실제 이미 승인된 효과만 적용. passive 피해 효과의 모션은 originating event profile. 실제 active 64개 및 passive 20개와 runtime registered count가 다를 경우 최신 등록부를 기준으로 명시 reconcile.

## 7. 성장/장비 및 기존 특수 제어

- 기본 SP growth: 실제 현재 경지 rank r=1..8, impulse multiplier=1+.025*(r−1) (최대 1.175). J=0은 그대로 0. 물리적으로 의미 있는 active만 적용; 통달 master level은 기존 별도 정규화된 통달 rank/proficiency가 실제 있을 때 1+0.10*t (t=0..1, 승인 통달 체계에서 해석); SP와 동일 원천이면 한 번만 적용(중복 성장 금지). 기존 계수 중 J 성장 명시 대상은 modifier로 합치고 기예 피해 계수를 J에 암묵적으로 곱하지 않는다. 기본 SP/통달 J 합성 상한 1.30, 장비 포함 최종 1.60 초기. 모드별 base budget/caps 역시 growth 적용 1회.
- 휘겸 SP02 단련의 기존 knockbackResistance 효과는 무조건 속도 감소/추가 감쇠 대신 grip factor 1+.025*(r−1) 및 해당 승인된 guard/impact resistance(기존 장비 수치 재사용 가능)를 명시 modifier로 전환. 기존 단련의 HP/방어 보존. SP03 경신은 H multiplier 1+.025*(r−1) (jumpHeight, 따라서 vz=sqrt(...)), 기존 이동/도약 기예 효과와 중복 여부 점검. 신규 장비 시스템/아이템 추가하지 않고 기존 항목의 파라미터 변경 hook 지원.
- 기존 gearImpulse co_noncrit의 1회 anchor, hw_brace knockbackScale=.60 등 승인된 기믹은 attack impulse receipt modifier로 표현하고 회수/조건 유지. anchor는 명시 마법적 impulse 차단(모든 중력/낙하 무효 아님), brace는 grip 또는 impulse transmission modifier 중 의미에 맞는 하나; 2중 방어 금지. se_push wallSlow, co_jump/co_soul/so_land 등 기존 장비 move/refund 효과 실제 world contact/착지 event로 이행. 신규 아이템의 물성 예시(향후 데이터만): grip×1.2, mass×1.15, jumpHeight×1.2, impactDamageScale×.8, effectiveImpactMass×1.25. mass 증가 시 기존 motor의 force 한계를 표현하려면 base strength를 그대로 유지, 가속 감소; 신규 전체 밸런스 수정은 후속.
- **2026-12-06 PHY08 위임범위의 명시적 초기값**: `se_pierce`는 A02의 기존 통과 η=.15와 실속력을 유지하고, 종결 잔여 예산의 75%를 직접 종결 표적에, 총 25%를 실제 마무리 폭발의 차폐·자격 검사를 통과한 N개 표적에 1/N씩 배분한다. 폭발에는 기존 반경 120단위와 거리 감쇠를 적용하고 직전 종결 표적은 제외한다. 종결 예산을 두 번 만들지 않으며 미발생·거리 밖 몫은 이월하지 않는다. `so_basic`의 실제 O01 귀환 파편은 진행 방향 J0=40 N·s다. 원래 기폭 80은 유지하고 그 기폭에 이미 맞은 표적을 귀환 hit 목록에서 제외해 같은 cast의 동일 표적이 두 예산을 받지 않게 한다. 40은 피해 50%를 충격량에 암묵적으로 곱한 값이 아니라 이번 작업에서 별도로 선택한 초기값이다. 두 장비의 과거 0 J를 명시적 무충격 계약으로 확정할 근거는 이번 조사에서 찾지 못했고, 코드에서는 부모의 burst/direct 분류에 파생 사건이 연결되지 않아 0이 되었다. 75/25와 40을 과거 승인값으로 소급하지 않는다.
- 이 장비 정책은 cast가 포착한 장비 snapshot에서만 resolve한다(`gearAttackImpulse`, revision 1). cast 후 장비를 갈아 끼워도 새 효과를 얻거나 이미 포착한 효과를 잃지 않는다. 마무리의 실제 대상 수는 `equipment.finishCount`에 한 번 담고 같은 순간의 모든 피해/충격 사건이 그 N을 공유한다. 경지 성장·거리·공통 화살 ×.50·형기혼 C는 각각 한 번만 적용하며 피해량·탄도·관통 속도·저장된 hit/잔여 관통 수는 유지한다. 예를 들어 기존 종결 J가 55.892819 N·s인 순간이면 직접 41.919614, 마무리 총 13.973205이며 N=3일 때 거리/C 이전 4.657735씩이다. O01 8경지의 귀환 base는 47 N·s, C=.552인 실제 표적은 25.944 N·s다.
- M08 유인진목의 이동 유인, S10 견인참, HWD02, 오방봉진, 물귀신/특수 몬스터의 pull: 기존 trigger/range/status를 보존하며 공통 setMotionTarget/applyForce/applyImpulse에 연결. M08 유인 controller max acceleration 3m/s²(접지력 내), S10 pull J0=220 + 기존 효과 기간 동안 max 5m/s²/최대 속도 기존 이동/도착 한계로 제한. M99 boundary J=120 inward/기존 1회, HWD02 J=250 direction. 자의적으로 벽 통과/높은 곳 스냅/낙하 위치 복귀 금지. 명시적으로 부양·지박·공중 강제 제어가 있는 경우 controller override가 입력이 되며 충돌을 건너뛰지 않는다. 축지/포획은 명시적 비연속 action, 별도 물리적 impulse 아님.
- 검수는 actor/skill/material/gear/child 모두 key, resolved profile, mass, μs/μk, J, v_hit, Δv, energy, damage, stop distance/time, turn settle 로그를 대표 fixture에서 추출. actual game event에서 NaN, 누락, old impulse 이중 적용, mass=0 dynamic, wrong unit을 실패로 처리. 미리 정의된 모든 수치는 구현 시 채택 후 변경 근거를 보고. 평사는 §1의 중립 비교 조건과 실제 자세 회복 조건을 구별해 검수한다.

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
| Death hull 확장 접촉 | 최초 확정/구저장 최초 재개에 유한 sphere/prop 겹침 검사. 최대16회, 탐색 step≤.05m, 실제 연결 지지면·기존 support ceiling .004m/skin .001m·다른 고체 sweep 보호. 실제 형상/방향/J/속도 보존, 새 피해·가속·자발 이동 비용 없음. 잔여 겹침은 명시 진단하며 timeout/강제 정착 없음 |
| S14 | J0=180 N·s 유지, 실제 검기 impact/전개 중심과 기존 hit geometry의 reach/방향 사용(시전자 origin 금지) |
| M13 | origin.z=-.65m 방향 offset 및 total 700N·s/target v1 유지. offset 때문에 실제 폭발 범위 내 표적이 부당하게 누락되면 attenuation의 거리/반경은 original explosion center/실제 target envelope의 공통 거리 계약, 방향만 낮춘 origin. 피해/VFX/차폐 중심 그대로, budget 중복 금지. 실제 명중 사례로 확정 |

- 현재 공통 배율은 §9를 사용한다. 이전 100kg 평사의 313.21N·s·1m는 화살 ×.50 이전의 비교값이며 현재 중립 fixture는 156.6N·s·약 .25m다. 4/20m 낙하 임계와 기예별 v1.3 공격 예산은 유지한다. 새 수치의 검수에는 실제 몸체·공격 event를 사용하며 등록되지 않은 명시 물성을 진단한다.

## 9. 공통 배율

설오 A계열 및 동등 LA 계열의 base 충격량에 arrowImpactScale=.50을 한 번 적용한다. 직격, 방사 shock, 파생, 관통 잔여량, 귀환, 분열, 연속 시위에도 실제 원 계통에 따라 한 번만 적용한다. 적이 같은 기예를 사용해도 계수는 같다. 몬스터 고유 깃·목편, 다른 동행의 공격, 일반 접촉 및 점프는 그 자신의 정책을 사용한다. §5.1 표는 이미 .50을 포함한다. 구판 호환용 legacy 기준표를 구현에서 재사용할 때만 이 기본 계수를 최종 전달 전에 곱한다.

일반 점프 가능 H에는 1.20을 적용하고 SP03·장비를 합성한다. 비행·고정·점프 불가의 0은 유지한다. 초기 속도는 √(2gH), 같은 질량의 H ×1.20에 대한 속도는 약 ×1.0954다. 도약 기예 고유 궤적과 이동력 비용, 조향 한도는 기존 계약에 따른다.

2026-12-06 통합 수정에서 공통 contact grip 1.30을 `actorPhysicalProfile`에 한 번 적용한다. 아군·적군·동맹·이동 소환 및 시체가 같은 규칙을 쓴다. S01/S04/S06/S13/S15의 실제 rushGrip 비행·착지 회복은 추가 1.50으로, 일반 저작 grip 대비 1.95다. 재질의 μ 상한에 닿으면 실제 마찰 증가율은 이 배율보다 작다. 일반 점프·다른 기예·사망에는 돌격 배율을 유지하지 않는다.

일반 공중 몬스터의 저작 질량에는 1.30을 적용하고 시각 선형 크기는 별도로 .80을 적용한다. 실제 기본 질량은 bat 26kg, crow 39kg, lantern 52kg, resonance 71.5kg, echo 36.4kg, bellCluster 136.5kg, monkVessel 97.5kg, dokkaebibul 52kg이다. 명시된 boss·중간보스·소환은 이 일반 계열 배율에서 제외한다. 전향은 identity·질량·크기를 바꾸지 않는다. visual .80을 기존 저작 size의 질량 성장식에 다시 넣지 않는다.

## 10. 형기혼의 공격 충격량

A는 확정 공격의 정규화된 실제 공격 벡터이고 D는 피격 직전 장비·상태·현형을 포함한 effectiveDefenseForUnit의 반응 벡터다. C=A.form×D.form+A.qi×D.qi+A.soul×D.soul. D는 정규화하지 않는다. 실제 공격 J는 base, 거리·경지·장비·발수·잔여 예산과 C를 한 번씩 결합한다. C가 0이면 J는 0이고 C가 1보다 클 수 있다. 피해에서는 기존 clamp(.1,1.5), affinity와 나머지 피해 단계를 사용한다. 일반 접촉, 중력, 마찰, 보행, 점프, 비행 및 배우 간 연쇄에는 C를 다시 적용하지 않는다.

적 identity와 명시된 방어 override는 소환·구형 저장·편 전환에서도 유지된다. 공격 eligibility, 보스/퀘스트 보호, 공통 hit snapshot과 기여 귀속은 [HPX](WORLD_3D_HPX_PLAN.ko.md)를 따른다. 연참과 같은 승인된 무충격 공격, 순수 제어·설치·소환·치유, 반복 DoT는 해당 사건을 0으로 등록한다. 실제 파생 공격은 원 계통의 예산과 전달 방향을 사용한다.

2026-12-06 PHY08 정합에서 실제 `MONSTER_SKILLS` 등록 원천은 NPC 기예의 `enemyOnly`를 명시한다. 분류 변경이 피해 밸런스를 바꾸지 않도록 등록 직전의 resolved damage spread를 선택적 `Skill.damageSpread`에 포착한다. 기존 HBM 3개의 .10과 나머지 16개의 0을 보존하며, 0인 시전은 피해 sample/RNG를 소비하지 않는다. 같은 공통 getter가 명시값을 우선 읽고 ID 복사표나 접두어 예외를 두지 않는다. NPC의 원래 loadout/공격 벡터/phase와 전향 후 AI 기예는 유지하고 플레이어 64개 기예에는 NPC를 추가하지 않는다. Native `HonroProfileStore`의 JSON 복원과 공통 `C.validate({saved})`는 서로 다른 저장 경계로 각각 검사한다.

## 11. 방어 반응과 혼행 검수 기준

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

### 11.2 강한 혼행의 검수 조건

기예별 목표 예산은 §5.4와 §6에 있다. 강한 혼행의 이전 대표 수평 기준은 혼형 약 2m, 형형 약 .2~.3m였다. 2026-12-06의 grip 1.30 상향 후에는 같은 수동 마찰 조건의 거리가 약 1/1.30로 짧아진다. 아래 표는 이 새 접지력을 반영한다. 기본 혼령탄, 먼 거리·파생타, 비행 제어 및 자세 제동은 같은 거리 고정 규격의 대상이 아니다.

- **물리적으로 가능한 목표의 정의:** 기존 질량/마찰을 유지하며 모든 혼행을 2m로 강제할 수 없다. 예로 O01의 새 base 80N·s와 일반 ghost mass48/grip.85, human mass78/grip1, grass μk=.40, §11.1의 실제 D 사용 시 기본 경지 수동 평지 최대 .556m vs .041m. 같은 J를 2m ghost로 만들려면 O01의 base가 약 151.7N·s여야 하며 이는 사용자의 충격량 하향 결정과 상충한다. 따라서 **강한 혼행의 충분한 명중 시 혼형 약 2m vs 형형 약 20~30cm**를 강한 명중의 비교 기준로 사용하고, 기본기/파생타/먼 폭발은 더 짧은 반응이 정상이다. 질량/그립/비행 복원/중력/지형을 임의 변경하여 숫자를 맞추지 않는다.
- 구체적 보정 기준 O04 황천창 A=(.24,.06,.70), J0=150, ordinary human D=(1,.72,.52), ordinary ghost D=(.25,.40,1.30). C_human=.6472, C_ghost=.994. 수평 최대 충격(falloff=1), 평탄한 grass, 두 몸체 정지, 능동 제동 없는 Coulomb 기준:

| 경지 | 형 인간 78kg (J/거리) | 혼 떠도는 혼 48kg (J/거리) |
|---|---|---|
| 1 | 97.08 N·s / .152m | 149.10 N·s / 1.112m |
| 8 (기존 ×1.175) | 114.069 N·s / .210m | 175.1925 N·s / 1.536m |
| 8, path 기본 μk=.50 비교 | 114.069 N·s / .168m | 175.1925 N·s / 1.229m |

- 위 표는 **수동 마찰만 적용한 해석적 최대 수평 전달 기준**이다. 실제 O04의 기폭 위치/반경, 저경지, passive/active posture brake/공중 복원 등이 결과를 바꾼다. 실제 HPX solver/허공터에서 정상 입사 및 가까운 실제 적중의 displacement/velocity/settle 측정(일반 ground ghost·human 형 비교, grass/path, rank1/8). 강한 공격의 혼형 displacement 목표 약 1.5~2.2m, 형형 .15~.35m의 초기 검수 범위(상기 조건의 strong/max reference, 모든 적중의 의무값 아님). 값이 작으면 실제 falloff/방향/타이밍/제동 결과 먼저 분석하고 필요 시 base J와 D를 합리적 범위에서 최소 조정, 보고. D의 피해 밸런스를 희생하거나 강한 J를 무조건 적용/임의 위치 이동하는 방식 금지. 목표가 기존 J 하향/피해 균형과 동시에 성립하지 않으면 실제 차이와 이유를 명시한다.
- 이전 8경지 O04 검수는 자세 회복을 포함해 혼형 1.606m·형형 .250m였다. grip 상향 후 같은 실제 공격 회귀에서는 혼형 1.4051m·형형 .2042m, 1경지에서는 1.0258m·.1496m였다. 기존 J와 D를 유지한 headless 실제 전투 event 측정이며 실기 영상·공개판 최종 확인은 남아 있다. [이전 실측 조건](WORLD_3D_HPX_REPORT.ko.md)
- 일반 화살의 1/2, 기존 1s settle, 시체·낙하/보행/마찰, HPX-M1~3의 motion/shape/marker, 현행 넓은 hitbox 보호는 그대로. 부적 O06~10는 실제 damage가 있는 경우도 J=0이며 공격성 HPX hit receipt 자체는 존재한다. 물리와 별개의 부착 표시는 HPX 정본 §14.7을 따른다.

2026-12-06 기술 마감: PHY-07은 기존 grip1.30의 O04 접지 실측과 실제 까마귀39kg/grip1.17 대상 A01/A05에서 충격량·XYZ Δv=J/m·생존 제어복귀/시체 낙하·마찰 정합을 확인한다. power.6 실제 J는107.952659/219.926400N·s이며 생존/치명 수평 peak는 각각.227402/1.532710m와.490025/4.600588m다. 중립 속도 reference156.6/271.44와 조건이 다르므로 혼합하지 않는다. 넉백 체감 밸런스는 사용자 플레이로 이관한다.

2026-12-08 SP03 경신 점프 비용: 현행 HPX canonical 비용에 기존 `max(25,75−5r)/75` 비율을 합성 후 장비 보정한다. SP01 검세의 검기 발사 속력은 `1+0.04r`를 초기 속력에 한 번 적용한다. 다른 공격의 impulse profile/계수는 임의 변경하지 않는다.

### 2026-12-13 · CHAR-FINAL 회귀의 판본 구분

위 날짜별 실측은 각 당시의 계수·입력과 함께 보존한다. 현행 회귀에서 A05의 기준 운동량은 해당 표본의 313.2에 1.30 및 추가 경지당 6%를 곱한다. O04의 플레이어 혼행 가중치는 (0.10, 0.15, 0.75)다. 해당 시험의 일반 인간 (1, 0.72, 0.52) 및 영체 (0.25, 0.40, 1.30)와 내적하면 각각 0.598, 1.06이다. 몬스터별 방어 벡터와 혼용하지 않는다. 회귀의 기대값을 현재 [HPX 몸체](../../../topview/tests/hpx-body.test.mjs)와 [실제 경로](../../../topview/tests/hpx-m.test.mjs)에 맞췄으며 이번 작업에서 이 계수들은 변경하지 않았다.

표현은 [캐릭터 SOP §16.3.2](WORLD_3D_CHARACTER_SOP.ko.md#1632-전달-운동과-접점-검수--char-final-phase-2)를 따른다. 도약 높이와 중력으로 얻은 단위 질량당 일량은 착지 혼합용이다. HPX 판정·피해·제어권·세이브에 새 값을 추가하지 않는다. 사망 방향을 보간할 때에는 회전하는 실제 유한 형상과 장면의 접촉을 마지막 각도까지 검사한다.
