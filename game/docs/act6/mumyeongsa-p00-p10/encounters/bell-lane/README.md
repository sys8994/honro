# 55 빈종각귀의 실제 사선과 복구

51부터 일반 쉼터로 이어간 한 탭이 처음으로 막힌 곳은 55였다. 원래 `(2112,1523.077)` 돌턱에 있던 빈종각귀가 등불귀 비행 AI의 재배치로 `(2440,785.75)`까지 날아가 체력 60에서 살아 있었다. `fixed`를 사용하던 다른 종과 비행 적은 기존 분류를 쓴다. 이 장의 빈종각귀만 고정 지상 사수로 둔다.

고정 뒤에도 종을 개시하면 HLN02만 택했다. HLN01을 고른 대조에서는 방아쇠가 한 번도 작동하지 않았다. 현행 솔버가 `(2660,1600대)`의 소단을 향해 계산한 발사 경로를 원문 그대로 조사했다. 먼저 닿은 세 점은 `x=2236`의 새 증원 몸통이었다. 기존 도착·수리·실패 조건을 유지하고, 그 증원 일부를 서쪽과 낮은 암반, 소단 뒤편의 독립 발판으로 재배치했다. 휘겸이 받침에 닿은 뒤 수리 전까지 빈종각귀는 실제 HLN01 방사를 시도한다. 수리한 뒤에는 본래 두 기예로 돌아온다.

복구 판의 빈종각귀는 시작부터 사망까지 `(2112,1523.077)` `arrival-core-terrace`에 접지했다. 1라운드 HLN01이 `(2660,1641.211)`에서 좌정한 소단을 직접 쳐 체력을 2144.1에서 2105.1로 낮췄다. 2라운드 휘겸 행동을 소비해 접지한 소단이 결속을 수리했고, 실제 설오 사격이 480→371→38→0으로 낮췄다. 5라운드 휘겸이 정렬하고 새 56이 라이브 및 새 컨텍스트에서 열렸다. 이 판은 복구 및 진입의 증거다. 55 누적·라운드 목표 및 다른 결속 경로의 현재 판은 별도다.

[재배치·사선 실패](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/encounters/bell-lane/before.json) · [실제 명중·복구·56 새 저장](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/encounters/bell-lane/repair.json) · [종터](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/encounters/bell-lane/repair-relay-stage55-outcome.webp) · [56 라이브](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/encounters/bell-lane/repair-relay-live56.webp)

```bash
npm run build
python game/docs/act6/mumyeongsa-p00-p10/baseline/relay_live_chain.py --build "$PWD" --out /tmp/honro-bell-lane --bell-only --bell-case repair
```

온전한 결속 판에서는 1라운드에 화살이 빗나갔으나 휘겸이 빈종각귀의 발사 방향을 받아낸 뒤 살아 있는 원본을 실제 검격으로 처치했다. 첫 HLN01이 x2143.248의 휘겸에게 체력 피해를 줬으며 좌정 결속 판정 범위 밖이었다. 2라운드 정렬과 56 라이브·새 컨텍스트를 확인했다. 방치 판은 초반 방어 후 실제 연속 결속 명중으로 3라운드에 패배했다. 56 저장이 생성되지 않았다. [온전한 결속](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/encounters/bell-lane/intact.json) · [정렬 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/encounters/bell-lane/intact.webp) · [방치 패배](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/encounters/bell-lane/collapse.json) · [패배 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/encounters/bell-lane/collapse.webp)

실제 접근을 다시 싸운 판은 서쪽 비탈과 종터 내리막, 낮은 돌단에서 각각 네 명이 들어왔다. 시작 8, 누적 20, 활성 최대 10, 공격 순서 최대 7명이었다. 수리 후 세 번의 실제 공격을 선택했고 다음 발점에 법에 맞는 사선이 없을 때 대응을 끝내고 7라운드에 정렬했다. 56 라이브와 새 컨텍스트를 확인했다. 요구한 누적 24명과 10라운드에는 미달이다. [출현·공격 원자료](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/encounters/bell-lane/approaching-fronts.json) · [종터](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/encounters/bell-lane/approaching-fronts.webp)

서쪽 감시대가 내리막부터 실제로 접근하도록 배치하고 휘겸과 설오로 서쪽·낮은 받침·종터 뒤를 오가며 방어했다. 초반 서쪽 HSH01·HBM01이 실제 발사됐고, 수리 이후 다른 받침에서 여섯 차례 대응했다. 10라운드에 정렬해 56 라이브와 새 쉼터를 열었다. 시작 10명, 누적 21명, 활성·공격 순서 10·7, 실제 적 발사 60회와 피해 54건이었다. 전방 `bell-descent`는 이 판에서 첫 슬롯이 막힌 채 끝났고 누적 24명에 미달했다. 별도 빠른 온전한 결속과 방치 붕괴도 확인했다. [복구와 네 방면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/encounters/bell-lane/front-counter.json) · [복구 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/encounters/bell-lane/front-counter.webp) · [온전한 결속](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/encounters/bell-lane/front-intact.json) · [붕괴](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/encounters/bell-lane/front-collapse.json)

```bash
python game/docs/act6/mumyeongsa-p00-p10/baseline/relay_live_chain.py --build "$PWD" --out /tmp/honro-bell-front-shots --bell-only --bell-case repair --pressure
```

누적 21명에서 정체되던 종터 내리막 첫 행을 조사해, 기존 서쪽 발판의 실제 빈 자리 x844와 이어지는 돌단의 정상을 대체 진입점으로 지정했다. 같은 시드 `19388`의 복구 판에서 네 분대 각각 4명, 원래 인원과 시작 적 합계 10명, 장 전체 26명, 최대 활성·공격 순서 10·7명을 확인했다. 내리막은 실제 HBM01과 HSH01/02로 교전했다. 원래 빈종각귀가 실제로 결속을 손상시켰고 좌정한 소단이 복구했으며, 설오·휘겸이 접근 분대에 실제 반격한 뒤 12라운드에 정렬해 56 라이브·새 저장을 열었다. 적 실제 발사 74회와 체력·실드 피해 71건을 기록했다. [대체 발점·교전·새 저장](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/encounters/bell-lane/alternate-descent.json) · [55 종터](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/encounters/bell-lane/alternate-descent.webp) · [56 라이브](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/encounters/bell-lane/alternate-live56.webp)

```bash
python game/docs/act6/mumyeongsa-p00-p10/baseline/relay_live_chain.py --build "$PWD" --out /tmp/honro-bell-alternate-slots --bell-only --bell-case repair --pressure
```
