# P30 외부 접촉선 검수

51은 일반 쉼터에서 들어갔고 52·55·57·59·60은 격리된 컨텍스트에서 기존 정상 기록으로 열었다. PC와 390×844 터치에서 같은 배율과 카메라 위치로 원본과 충돌선을 각각 캡처했다. 장마다 시작 지점에서 실제 이동하고 수평 5개 위치를 촬영했다. 아래 면 수는 솔버가 같은 지형으로 판정한 걸을 만한 구간이며 개별 경로 완주의 수가 아니다. [실측 JSON](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/exterior/observed.json) · [PC 장별 오버레이](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/exterior/screens/pc-six-chapters.webp)

| 장 | 접촉 면 | 시작 이동 PC / 터치 (world px) | 시각선 비교 |
|---|---:|---:|---|
| 51 | 65 | 106.2 / 244.4 | 대표 능선과 연속 단을 오버레이로 확인 |
| 52 | 67 | 105.6 / 226.3 | 깨진 석교 양안과 진입 절벽을 오버레이로 확인 |
| 55 | 6 | 113.7 / 212.0 | 열린 종터 중앙의 비접촉 형상을 뒤로 물려 보이게 조정 |
| 57 | 45 | 111.6 / 213.7 | 접히기 전 면 수. 접힌 석교와 수신 조각은 원본의 14·15개 꼭짓점 모두 일치 |
| 59 | 51 | 115.4 / 181.4 | 255점, 절대평균 2.67×10⁻¹⁵ px, 최대 4.55×10⁻¹³ px |
| 60 | 59 | 124.3 / 238.9 | 295점, 절대평균·최대 0 px |

55 중앙 `x=3400`은 석단에서 두 은행 사이로 내려가는 빈 공간이다. 실제 발판처럼 보였던 뒤쪽 돌띠와 암면 4개의 명도·색을 낮췄다. 형상과 돌단·가까운 발판은 원래대로 그린다. PC의 같은 화면 좌표 `(640,200)`은 RGB `(118,107,101)→(73,74,81)`, 기존 발판 쪽 비교점 `(160,322)`는 `(110,101,95)`로 동일하다. 아래 화면은 이전·이후·이후 접촉선 순이다. [PC](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/exterior/screens/bell-gap-pc.webp) · [터치](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/exterior/screens/bell-gap-touch.webp)

59 서쪽 높은 단에서 이전에 관측한 약 4 px는 띠 내부의 밝기 대비였으며 접촉선 편차 계산에는 실제 원본 윗변을 대응했다. `westTraversal7-0`과 `finale-cutout-west-terrace`는 양 끝 `(1493.92265,1519.11602)`과 `(1644.75138,1677.12707)`부터 같은 선이다. 기존 기록에서 PC와 터치로 이 단 위를 실제 이동했다. [PC](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/exterior/screens/west-high-pc.webp) · [터치](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/exterior/screens/west-high-touch.webp)

57의 접힘과 수신 돌은 런타임에서 원본 4명이 밟고 58에 진입했다. 60은 1440·390에서 두 혼 인도, 3라운드, 확인된 완료 영수증, 저장 바이트 보존, 자연스러운 타이틀 귀환을 확인했다. 51·52·55·57의 개별 좁은 계단·벽·점프·양쪽 끝을 모두 실제 입력으로 밟은 결과와 장식 전체의 정량 편차는 미검수다. [57 경계](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/sodan-thread/reunion.json) · [60 PC](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/exterior/screens/ending-1440.webp) · [60 모바일](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/exterior/screens/ending-390.webp)

## 여섯 장 접촉선 대조

두 화면 크기에서 일반 앱 솔버가 같은 지형으로 확인한 모든 보행 가능 윗변을 20·50·80% 지점에서 조사했다. 각 표본을 대응하는 원본 자산의 실제 인스턴스 좌표로 투영해 가까운 같은 기울기의 모서리를 비교했다. 55의 단일 미술과 57의 암반은 자산 하나가 여러 받침으로 이어지므로 원본 근접 모서리와 대조했다. 57의 가드레일·수리받침·담허 돌단 15점은 별도 미술이 없고 충돌 지형을 엔진이 직접 그려 실제 화면과 충돌선을 별도로 확인했다. [PC 돌단](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/exterior/screens/57-ward-pc-plain.webp) · [PC 충돌선](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/exterior/screens/57-ward-pc-outline.webp) · [터치 돌단](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/exterior/screens/57-ward-touch-plain.webp) · [터치 충돌선](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/exterior/screens/57-ward-touch-outline.webp)

| 장 | 대응 미술 표본 | 평균 절대 편차 (world px) | 최대 편차 (world px) |
|---|---:|---:|---:|
| 51 | 195 | 0.000068 | 0.006006 |
| 52 | 200 | 0 | 0 |
| 55 | 18 | 0 | 0 |
| 57 | 117 | 3.89×10⁻¹⁵ | 4.55×10⁻¹³ |
| 59 | 153 | 1.49×10⁻¹⁵ | 2.27×10⁻¹³ |
| 60 | 177 | 0 | 0 |

두 화면의 수치는 같다. 위 표본의 4 world px 초과는 없었다. 각 장에서 가려지는 겹침면은 원자료의 `occluded`에 남겼다. 양 끝 동일 카메라 PC·터치 화면과, 기존 글리치 또는 일반 다섯 발판의 실제 도약 검수를 함께 본다. 수직 암벽, 프레임 사이 좁은 틈과 모든 단차의 개별 안착은 이 전수 윗변 표본에 포함하지 않았다. [PC 양끝 대조](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/exterior/screens/pc-contact-ends.webp) · [터치 양끝 대조](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/exterior/screens/touch-contact-ends.webp) · [860점·렌더러 직결 15점과 이동 자료](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/exterior/contact-grid.json)

```bash
npm run build
python game/docs/act6/mumyeongsa-p00-p10/baseline/exterior_audit.py --build "$PWD" --out /tmp/honro-exterior
python tools/act6-ending-v2/normal.py --chromium /usr/bin/chromium
```

## 급경사와 짧은 빈 틈의 실제 입력

| 장 | 입력으로 확인한 위험 구간 | 실제 발점 결과 |
|---|---|---|
| 51 | 낮은 능선의 이중 굴곡을 앞서 있는 높이에 맞춰 걸었다. | PC y4586.56→4410.01, 터치 y4579.16→4406.63. 두 판 모두 원래 능선 같은 받침. |
| 52 | 본편 암벽을 실제로 깨고 네 배우를 좁은 다섯 하강 단으로 내려 보냈다. | 네 배우의 landing-1…5 착지 원자료와 53 실제 도착이 있다. [다섯 단 발점](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/encounters/cliff-bell-pressure-52.json) |
| 55 | 서쪽의 끝과 중앙 석단 사이를 뛰었다. | PC x1276.00→1496.50, 터치 x1319.02→1518.52. 실제 비접지 상승 뒤 다른 은행에 착지. |
| 57 | 설오가 돌단에 올라섰고 휘겸이 접힌 석교의 짧은 입구를 다시 뛰었다. | 돌단과 접힌 석교의 서로 다른 받침에서 실제 착지. 네 배우가 D를 PC·대표 터치로 밟았다. [PC 도약·착지](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/encounters/57-native-capped.json) · [외부 D 실제 터치](../mobile-seams/README.md) |
| 59 | 서쪽 높은 단의 급경사를 내려간 뒤 실제로 다시 올랐다. | PC y1509.37→1731.74→1530.54, 터치 y1545.91→1750.11→1513.74. 같은 윗단에 계속 접지. |
| 60 | 현재 산길 동쪽의 두 오르막을 걸었다. | PC y2678.21→2473.27, 터치 y2672.26→2459.32. 실제 비전투 산길의 같은 받침. |

51·55·59·60의 여덟 판은 일반 저장 바이트가 동일했고 화면 오류가 없었다. 터치에서는 조이스틱과 도약 버튼의 신뢰 이벤트를 기록했다. 52의 다섯 단은 PC 전수 경로이고, 모든 수직 벽에 대한 개별 기기 조합은 표본 범위 밖이다. [실제 발점과 입력](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/exterior/native-landings.json) · [PC 오버레이](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/exterior/screens/risky-landings-pc.webp) · [터치 오버레이](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/exterior/screens/risky-landings-touch.webp) · [55 착지 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/exterior/screens/risky-bell-touch.webp)

```bash
python game/docs/act6/mumyeongsa-p00-p10/baseline/exterior_landings.py --build "$PWD" --out /tmp/honro-exterior-landings
```
