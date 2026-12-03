# 56 안쪽 돌길과 D의 두 접근

56의 기존 첫·둘째 진목, 가름진 역류와 대피, 임시 통로 개방, 동쪽 돌길을 실제 완료하면 원래 출구 부근에서 D 돌문턱을 연다. 원래 출구에 닿는 순간은 이동 중이며 57로 가는 버튼이 뜨지 않는다. 담허가 원래 E 발판 끝을 걸어 새 석단에 올라가고, 공용 문턱 안에서 실제로 발이 닿은 뒤 57을 연다. 바깥 57은 원래 받침·석교·결속·곽진·육신 회수 순서로 진행한다.

| 가지 | 월드와 공용 단면의 대응 |
|---|---|
| 56 E 끝과 실장한 D | 원래 `E-joined-ordinary-floor`의 끝 (6536,3232)에서 D의 공용 첫 발점 (2600,3470.857142857)으로 이어진다. 공용 점에 (3936,−238.857142857)을 더한 발면을 사용한다. 기존 끝을 지나야 걷는 받침 하나를 추가했다. |
| 57의 바깥 석교 | 공용 점에 (+3200,−758)을 더한 원본 네 사람 수신 슬라이스와 문틀을 그대로 쓴다. 합체 뒤의 기존 물리 경로를 걷는다. |
| 58의 낮은 법당 | 공용 점을 같은 축척으로 읽고 원래 바닥과 비교한다. 56 발점 증거와 57 원본 네 사람의 점이 모두 공용 단면에 속한다. |

세 갈래의 공용 단면은 선언한 408 world px 통과 구간과 같은 목조 문틀 벡터를 쓴다. 실제 D 접촉 방향은 아래 (0,+320), 발면 법선 (0,−1)이다. 58 +X 벽과 −Y 처마는 입장 뒤 별도 실제 구역에 남는다. 56 본체와 바깥 낭떠러지 패킷은 기준과 동일한 blob `49ee966549dd788c157d76dfe0008147df595183`이다.

56 실제 기록은 원래 E에서 접근한 발점, 새 면에 처음 붙은 위치, 공용 좌표와 실제 출발 발점을 각각 적는다. 장의 마감과 새 57 경계가 그 발점을 확인한다. 57은 외부 원본 네 명과 곽진의 별도 영수증을 그대로 요구하고, 56 증거가 있었던 판에서는 새 58 기록에 함께 싣는다. 이전 56 기록에는 원래 E 면의 출구 지점만 허용한다. 이전 58 기록은 네 원본과 기존 곽진 증거를 검증하며 존재하지 않았던 실내 증거를 만들어 내지 않는다.

[56 출구 뒤 실제 접지](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/d-interior/d-interior-step.webp) · [56 직접 통과 후 57 버튼](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/d-interior/d-interior-departure.webp)

```bash
npm run build
p=game/docs/act6/mumyeongsa-p00-p10
python "$p/baseline/interior_join.py" --build "$PWD" --out /tmp/honro-d-physical-pc
python "$p/baseline/interior_join.py" --build "$PWD" --out /tmp/honro-d-physical-touch --touch
```

## 정상 진입에서 검증한 결과

| 입력 | 원래 E에서 관측 | 새 출발과 받침 |
|---|---|---|
| PC 1280×900 | (6342.662,3425.338), `aim`, 기존 E 접지. 이때 원래 11개 지형에 D 한 개가 열렸으며 57 버튼은 없었다. | E 마지막 표본 (6534.535,3233.465) → D 첫 접지 (6537.250,3232.268) → 출발 (6866.866,3176.324). 57을 라이브와 새 컨텍스트에서 열었다. |
| 터치 390×844 | (6388.832,3379.168), `aim`, 기존 E 접지. 조이스틱 3회에 trusted touch 시작·종료 6개. | 새 면 (6723.640,3217.893), 출발 (6865.196,3176.801). 57 라이브 및 새 저장을 확인했다. |

PC는 이어서 57의 외부 위기와 곽진 수호, 네 원본 재회, 해당 발면 걷기를 같은 탭에서 끝냈다. 58에 동일 객체 네 명이 도착했다. 같은 문틀 벡터와 56의 증거가 58 라이브·새 기록에 남았다. 58의 독립 재로드에서 네 발점이 실제로 일치했고 저장 digest가 같았다. 잘못된 법선·공용점·56 증거를 삭제한 57 기록, 잘못된 공용점으로 서명만 다시 맞춘 58 기록은 게임을 열지 못했고 원본 바이트가 같았다. 기존 54·55·56·57·58 기록도 두 번 열었다.

[PC 원자료](pc.json) · [모바일 원자료](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/d-interior/touch.json) · [이전 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/d-interior/legacy.json) · [터치 발면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/d-interior/d-interior-step-touch.webp) · [57 외부 네 원본](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/d-interior/d-live-57.webp) · [58 같은 문턱](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/d-interior/d-live-58.webp) · [58 새 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/d-interior/d-new-checkpoint-58.webp)

별도 모바일 판에서는 첫 경고 뒤 원래 압박 구간에 그대로 서서 적 턴을 넘겼다. 장 소유자가 `inside-at-live-pressure`를 기록하고 회피 경고를 다시 열었다. 그때 D는 열리지 않았고 완료도 없었다. 실제로 몸을 낮은 턱 밖으로 옮겨 회피한 뒤 진행했다. 원래 E 목표에 다시 닿았을 때 `canInput()`가 참, 진행 버튼은 미표시, 저장의 목적지는 여전히 56이었고 원래 바이트도 같았다. 공용 석단을 더 걸어야 57이 열렸다. [실패→회피, 기존 E 및 저장 증거](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/d-interior/old-exit-and-pressure.json)

PC가 실제로 만든 새 58 기록을 390×844에서 열었다. 네 원본의 같은 석단 발점과 56 실내 증거를 받은 화면에서 담허를 실제 조이스틱으로 움직였다. 같은 석단에 계속 접지했고 기록의 바이트가 같았다. 이 표본은 58 수신이다. [58 실제 새 저장 터치](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/d-interior/new-58-touch.json) · [화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/d-interior/new-58-touch.webp)

같은 명령에서 `--touch --check-pressure`를 쓰면 압박 실패, 회복 및 E에서 저장이 바뀌지 않는 조건을 함께 확인한다.
