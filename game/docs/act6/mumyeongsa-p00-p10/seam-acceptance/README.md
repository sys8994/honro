# B·C·D·R 물리 경계 검수

| 경계 | 공용 치수 | 실제 발과 도착 |
|---|---|---|
| B 53→54 | 벽 x3240과 반대 면 x3016 사이 224 world px. 네 더미의 그래픽·물리 마스크 일치. | 60·120Hz에서 y457.95→454.60, 실제 한 서브스텝 3.35 world px. 54 첫 발점은 최종 53 발점 `(3240,454.60)`과 같다. |
| C 54→55→56 | 처마 y900부터 받침 y1136까지 236 world px. | 54의 `(380,900)`에서 같은 밑면을 걸었다. 54의 최종 발점, 55 전달 기록, 56 첫 접지는 `(736,900)`이고 차이는 0이다. 방향을 바꾼 뒤 56의 승인 받침 `(928,1136)`에 착지했다. |
| D 56·57→58 | 실제 석재 구간의 정규 좌표 x2600…3050. 선언된 유효 폭은 408 world px로 양 갈래에서 같다. | 56 실내의 정규 발점 변환 `(−3936,+238.857142857)`과 별도 57 외부에서 58의 변환 `(−3200,+758)`을 대조했다. 외부 PC와 모바일에서 네 배우의 라이브 및 재로드 차이는 모두 0이다. |
| R 58→59 | 수신 석단은 x2840…3400의 같은 560 world px 지지 구간이며 x3260에서 실제 접촉을 수집한다. | 58 실제 출발과 59 라이브·새 저장의 네 발점이 모두 같다. 두 장의 산문 벡터 배열도 같다. |

[실제 발점과 외곽 수치](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/seam-acceptance/limits.json) · [56 실내 D 양 갈래 원자료](../d-interior/pc.json) · [네 몸의 모바일 송신과 재로드](../mobile-seams/README.md)

B에서 미접지, 다른 면, 폭 변경, 출발 방향과 걸음 폭 위반을 거부했다. C는 송신 범위의 양끝, 바닥 법선, 정상축, 다른 폭이 거부됐다. R은 한 배우 누락, 사선 이탈, 문턱에 닿지 않음, 다른 축과 문턱이 거부됐다. 이 세 항목은 실제 서명된 증거를 복제해 원본 검증기에 넣은 검사다. D에서 옛 E 발점만으로는 57 기록이 생기지 않았고, 새 서명의 발점 변조, 법선 변경, 증거 제거는 일반 쉼터에서 거부됐다. [E 차단과 재시도](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/d-interior/old-exit-and-pressure.json)

```bash
node game/docs/act6/mumyeongsa-p00-p10/baseline/seam_limits.mjs
```

## 축과 카메라 모션

시스템의 `prefers-reduced-motion: reduce`를 적용한 Chromium에서 60·120Hz 양쪽의 B에서 실제 +X 방향 접지와 원래 사격을 관측했다. 두 주사율 모두 실제 M01 폭발 뒤 수문지기는 접선으로 67.83 world px, 폭발 범위에 있었던 담허는 179.63 world px까지 밀리고 각각 벽으로 다시 접지했다. 적의 LA01도 실제 접촉해 피해를 줬다. 120Hz 판은 이후 M09·C·55 새 저장까지 통과했다. 60Hz 판은 B와 정상축 복귀 이후 M09 사선 계산에서 멈췄다. 별도 기본 모션 두 판의 55 라이브·새 저장은 검수됐다. [감소 모션 입력·피격·재접지](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/seam-acceptance/b-reduced.json) · [60Hz 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/seam-acceptance/b-reduced-60.webp) · [120Hz 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/seam-acceptance/b-reduced-120.webp) · [기본 모션 두 주사율](../native-b/observed.json)

카메라의 시스템 설정은 등장 카메라의 패닝을 420ms에서 1ms로 바꾸고, 이야기 프레임의 목표 위치를 즉시 적용한다. 이는 렌더 코드의 설정이다. 물리 축은 같은 B와 C의 실제 몸·발점 계산에서 나온다. [등장 카메라](../../../../../shared/runtime/reinforcement-camera.js) · [이야기 카메라](../../../../../shared/runtime/story-framing.js)

58의 기존 빌드에서 실제 조작으로 벽·천장에 붙인 뒤 엔진 진단을 실행했다. 기본 포격과 같은 방향의 충격을 넣었을 때 두 축 모두 접촉면에서 4 world px 이상 떨어지지 못했다. 이 항목의 진단은 직접 충격 입력이다. 실제 전투의 포탄 충돌은 별도의 60·120Hz 명중 자료에서 확인했다. [60Hz 수정 전](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/seam-acceptance/gallery-before-60.json) · [120Hz 수정 전](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/seam-acceptance/gallery-before-120.json) · [실제 천장 포격](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/hall-d/gallery-combat.json)

58 상층에 붙어 있는 배우에 한해 기본 엔진의 충격을 현재 접촉면 축에서 계산한 뒤 월드 속도로 돌려준다. 60·120Hz에서 같은 `(25,−145)` 충격은 벽에서 `(−145,−25)`, 천장에서 `(25,+145)`가 됐다. 벽에서 수직으로 24.24 world px, 천장에서 수평으로 24 world px를 밀렸다. 접촉면에서 최대 32.62~32.70 world px 떨어졌다가 두 축이 각각 원래 x4380·y2570에 다시 접지했다. 두 주사율에서 실제 도약과 보통축 복귀도 확인했다. [60Hz 수정 후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/seam-acceptance/gallery-after-60.json) · [120Hz 수정 후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/seam-acceptance/gallery-after-120.json) · [벽](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/seam-acceptance/gallery-wall-60.webp) · [천장](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/seam-acceptance/gallery-ceiling-120.webp)

```bash
python game/docs/act6/mumyeongsa-p00-p10/baseline/hall_passage.py --build "$PWD" --out /tmp/honro-gallery-force --case gallery-force
```

### 수정 빌드에서 실제 포격

충격량 진단과 별도로 58에서 실제 이동과 도약으로 벽·천장에 닿고, 발점 흔들림이 가라앉은 후 실제 일반 M01을 쐈다. 60·120Hz 모두 발점 y2570, 위쪽 중력, 공식 증원 둘째 배우의 실제 충돌을 기록했다. 체력은 각각 595→299와 595→367이다. 먼저 실행한 120Hz 판은 접선 이동 직후 조준해서 바닥에 맞았다. 검사기는 접선 속도가 멈춘 다음 사선을 계산한다. 이 절차에서 기존 저장은 바이트가 같다. [60Hz](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/seam-acceptance/gallery-live-60.json) · [120Hz](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/seam-acceptance/gallery-live-120.json) · [먼저 나온 지형 충돌](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/seam-acceptance/gallery-live-120-first.json)

```bash
python game/docs/act6/mumyeongsa-p00-p10/baseline/hall_passage.py --build "$PWD" --out /tmp/honro-gallery-force-native-settled --case gallery-combat --rates 60 120
```
