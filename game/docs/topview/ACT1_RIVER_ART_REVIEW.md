# 1막 강 건너 상여길과 폭포 틈의 한 발 · 전장 미술 교정

2026-11-29. 출발본은 공개됐던 `a95def9318fbb8ffe6dfdd0053a31cb167865ebf`이다. 이 커밋의 게임을 따로 실행하고 현재 게임과 같은 발점, 카메라, 줌으로 촬영했다. 2장은 북안의 설오·목교·남안 상여를, 5장은 남서 사격터·주박목·높은 물길을 한 구도에 넣었다. [두 전장 전후 비교](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-correction/audit/two-scenes.webp)

| 장면 | 기존 화면에서 보이던 문제 | 최종 전장에서의 변화 |
|---|---|---|
| 2장 강 건너 상여길 | 비슷한 크기의 바위와 소나무가 둑을 따라 반복됐다. 서쪽 다리가 화면에서 1.375 기울기로 길 끝에 걸렸고 남쪽 상여 앞 사람이 수관에 가려졌다. | 두 다리가 반대 대각선의 받침과 길 위에 닿는다. 안쪽 굽이에는 물에 잠긴 자갈톱, 바깥쪽 둑에는 깎인 흙과 뿌리가 보인다. 설오는 북안의 빈터에서 겨누고, 남안에서는 상여 앞뒤·옆의 사람이 따로 읽힌다. [최종 2장](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-correction/07/river-support.webp) |
| 5장 폭포 틈의 한 발 | 좁은 청록색 선이 마루 뒤에서 갑자기 끝났다. 밝은 낙수 대부분이 절벽 그림에 인쇄돼 있었고 발치 못이 절벽보다 작아 보였다. | 상류는 넓어지고 굽어지는 자갈 수로를 지나 마루에 닿는다. 낙수가 암벽 앞에서 수직으로 내려와 못에 부딪히고 포말이 하류로 빠진다. 담허가 진을 잡으면 동굴이 드러나고 양옆 낙수는 계속 흐른다. [연못 전체](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-correction/07/waterfall-basin.webp) · [닫힌 낙수의 실제 움직임](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-correction/07/closed-running.webp) · [담허가 연 뒤](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-correction/07/held-running.webp) |
| 네 주인공 | 정면에서 어깨부터 무릎까지 옷의 횡폭이 거의 같았다. 설오의 부츠, 담허의 바지, 소단의 두 발이 몸통 그림자 속으로 들어갔다. | 정수리와 어깨의 윗면을 남기면서 흉곽·골반·무릎·발등을 다른 깊이에 그렸다. 활·지팡이·갓·흰옷의 정체성과 같은 발점을 유지했다. [정면과 북동 전후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-correction/audit/party-before-after.webp) · [기본 배율 8방위](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-correction/audit/party-default.webp) · [최소 배율 8방위](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-correction/audit/party-min.webp) |

## 실제 전장 교정 기록

각 회차에 실행한 게임의 캡처다. 2장의 줌은 1.42, 투영된 지도 중심은 (585.92, 652.67)이다. 5장은 줌 1.42, 중심 (1742.22, 415.56)에서 진이 닫힌 상태와 열린 상태를 모두 촬영했다. 5장 전체 못은 별도 광각이다. 모든 회차에서 브라우저 뷰포트는 1664 × 900 CSS px다. 회차 폴더의 `views.json`에서 카메라와 개방 상태를 확인할 수 있다. 출발본의 화면은 [2장](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-correction/00/river-support.webp) · [5장 닫힘](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-correction/00/waterfall-closed.webp) · [5장 열림](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-correction/00/waterfall-held.webp)에 있다.

| 회차 | 직전 화면에서 발견해 고친 점 | 이번 실제 화면에서 보인 점과 다음 확인 |
|---|---|---|
| 1 · `e221ad95` | 2장의 강·양쪽 길·다리 양끝을 다시 설계했다. 5장 못을 절벽 양팔 앞으로 넓히고 남쪽 하류에 연결했다. 숲·암벽·젖은 기슭에 보행 충돌을 맞췄다. | 넓어진 못과 사격터가 한 지형으로 읽혔다. 상류의 고정 폭 줄무늬, 2장의 민둥한 교두보와 같은 바위 반복은 남았다. [2장](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-correction/01/river-support.webp) · [5장](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-correction/01/waterfall-closed.webp) |
| 2 · `2e19d96d` | 상류를 굽이별 단면·하상·얕은 돌로 그렸다. 두 목교의 교대와 실제 보행 띠를 같은 좌표에 맞추고 둑의 산재 암군을 줄였다. | 물길이 능선 뒤까지 이어졌다. 낙수는 여전히 바위와 같이 멈춰 보였고, 남안의 소나무가 상여꾼을 덮었다. [2장](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-correction/02/river-support.webp) · [5장](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-correction/02/waterfall-closed.webp) |
| 3 · `6928d088` | 마른 동굴·암벽을 새로 그려 낙수를 분리했다. 낙수 속 새 결, 떨어지는 물방울, 충돌 원과 안개를 넣었다. 상여 동선의 수관을 비웠다. | 열린 가운데와 흐르는 바깥 줄기가 구별됐다. 닫힌 물 뒤 주박목이 비치고 일부 포말이 암반 위에서 끝났다. 횃대처럼 세로로 늘어난 망루, 몸통이 넓은 인물도 눈에 띄었다. [2장](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-correction/03/river-support.webp) · [5장](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-correction/03/waterfall-closed.webp) · [열림](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-correction/03/waterfall-held.webp) |
| 4 · `94bd0704` | 네 주인공·조연·동물·적을 같은 카메라로 다시 그렸다. 망루와 강돌을 새로 만들고 지붕·기초·그림자 비율을 맞췄다. 물보라를 물 위로 내리고 닫힌 낙수의 밀도를 높였다. | 옷 아래 무릎과 발이 길게 읽히고 망루의 바닥판이 보였다. 전장에 같은 방향으로 세우자 설오와 담허의 북동향이 북서향으로 읽혔다. 물보라도 일정한 간격으로 반복됐다. [2장](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-correction/04/river-support.webp) · [5장](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-correction/04/waterfall-closed.webp) |
| 5 · `76847584` | 두 사람의 북동향 원화를 다시 그렸다. 피부·천의 중간 명도를 올리고, 기슭의 수중 자갈과 뿌리를 연결했다. 쓰러진 조연과 이동하는 상여·운반대에도 별도 원화를 연결했다. | 두 사람의 얼굴·등·무기가 올바른 쪽으로 돌아갔다. 포말은 자연스러워졌지만 닫힌 중앙은 아직 한 장의 판처럼 보였고, 행사 인물들이 상여 뒤 한곳에 겹쳤다. [2장](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-correction/05/river-support.webp) · [5장](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-correction/05/waterfall-closed.webp) |
| 6 · `04abaf4a` | 중앙의 굵은 낙수와 갈라지는 줄기 세 가지를 각각 18프레임으로 만들었다. 열두 줄기가 폭·속도·발치가 다른 지점으로 떨어진다. 원래 호위 인물을 상여의 선두·후미·옆에 배치했다. | 닫히면 동굴이 가려지고 열리면 주박목과 양쪽 낙수가 함께 보인다. 상여와 호위가 남안에서 따로 읽힌다. 바위와 수면 사이 흰 포말은 여전히 강한 선으로 보이는 구간이 있다. 가장 어두운 시간대의 짙은 옷도 축소하면 읽기 어렵다. [2장](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-correction/06/river-support.webp) · [5장](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-correction/06/waterfall-closed.webp) · [열림](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-correction/06/waterfall-held.webp) · [시각·시각차 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-correction/06/views.json) |
| 7 | 6회 화면에서 흰 포말이 일직선으로 이어지던 곳을 나눴다. 충돌 지점의 포말을 짧고 두껍게 하고 떨어져 나간 여섯 물거품이 서로 다른 속도로 하류로 흩어지게 했다. 2장에서는 물 위로 길게 떠 보이던 교량 두 곳에 물에 잠긴 목재 받침·가새·말뚝 주위의 작은 물결을 더했다. | 다리 아래 받침은 강물에 닿고, 낙수와 넓은 못 사이에 짙은 수면이 다시 보인다. 가운데가 열릴 때 바깥 두 물줄기와 포말은 계속 움직였다. 가장 먼 배율에서 가는 수염·검집·물안개의 개별 무늬까지 구별하기는 어렵다. [2장](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-correction/07/river-support.webp) · [5장](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-correction/07/waterfall-closed.webp) · [열림](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-correction/07/waterfall-held.webp) · [실행 시각](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-correction/07/views.json) |

## 투영·체형·지형 실측

지면 정사각형은 2:1 마름모다. 높이 1m는 수직으로 34.64 지도 px, 바닥의 가로 1m는 40 지도 px가 기준이다. 사람의 골격은 원화 설계에서 7.25~7.75두신으로 잡고 발·어깨·머리 윗면으로 카메라 각도를 드러냈다. 지면과 지방의 건축축, 지붕 깊이, 사람의 수직 높이를 따로 다룬다. [아트 바이블과 치수표](ART_BIBLE_ACT1.md)

| 항목 | 이전 | 현재 | 어떻게 쟀는가 |
|---|---:|---:|---|
| 폭포 앞 수면 면적 | 99,146 | 312,027 | 두 커밋에 같은 지도 사각형 x 1216~2464, y 0~902를 적용하고 실제 수면 다각형을 잘라 합산했다. 단위는 투영된 지도 px², 비율은 3.15배다. |
| 서쪽·동쪽 다리의 화면 기울기 | +1.375 / +2.234 | +0.501 / −0.501 | 실제 통행 띠 양끝 중심 간의 Δy/Δx. 유효 폭은 각각 54·49 지도 px다. |
| 망루 등록 폭×높이 | 97×166 | 138×137.7 | 2장의 동일 망루. 2.15×2.65m 바닥판의 위·옆면, 4.15m 꼭대기를 새 원화에서 함께 맞췄다. |
| 설오 / 담허 정면 몸통 띠의 점유 폭 비율 | 0.464 / 0.545 | 0.328 / 0.409 | 머리~발 외접 높이의 28~74% 구간에서 28개 줄의 불투명 픽셀수 중앙값을 높이로 나눴다. 옷·장비도 포함한다. |
| 휘겸 / 소단 같은 비율 | 0.439 / 0.500 | 0.336 / 0.310 | 같은 분석으로 원화가 얇아진 위치를 확인했다. 성인 골격과 발 위치는 전장 정면·측면·후면 비교판으로 따로 판독했다. |
| 닫힌 낙수 안쪽에서 색 변화량이 8/255를 넘은 픽셀 | 2.1% | 22.5% | 동일 위치 13,122픽셀, 물보라와 HUD 제외. 두 프레임의 게임 시간차는 기준선 0.410초, 최종 0.567초다. 6회차의 0.417초 표본은 7.0%였다. 시점·위상이 달라 수치는 움직임의 존재를 확인하는 용도로 쓴다. |

전투의 사격터→주박목 방향은 화면 기준 −44.04°, 기믹의 마루 진행축은 +45°다. 마루 원화는 골마다 달라지는 자연석 턱을 따라간다. 화면에서 중앙 낙차는 약 300 지도 px로, 서 있는 설오 약 다섯 명 높이다. 강물로 걸어 들어갈 수 없고 건너 사격할 수 있다. [원계측·방향별 외곽값](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-correction/audit/measurements.json) · [전투 사선·충돌 판정](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-correction/audit/missions.json)

## 1막 자산 전수 대조

1~10장의 실제 배치에서 서로 다른 소품 28종과 원래 배우·전투 목표 32종을 식별했다. 지도마다 정확히 어떤 종류를 로드하는지 목록에 기록했다. 전체 지형 캡처에서는 숲에 가려진 몸이나 지붕 뒤쪽이 실제대로 남는다. 이를 보완하려고 같은 원래 배우를 격리 세션의 보행 가능한 빈 곳에도 세워 되찍었다. 1장 나무꾼은 현재판 목격 대사와 연출을 호출해 드러난 배우다. 10장에서 소단은 보스 진영으로 서며 원래 색의 체력바를 단다. 네 사람을 같은 장소에 세운 사진은 치수·방향 비교용이다. [장별 원본 ID와 발점·줌](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-correction/audit/inventory.json) · [원래 위치의 배우](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-correction/audit/actor-field.webp) · [트인 곳의 배우](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-correction/audit/clear-field.webp) · [현장 소품](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-correction/audit/prop-field.webp)

| 종류 | 포함한 대상과 판정 기준 |
|---|---|
| 주인공 4 | 설오·담허·휘겸·소단. 8방위마다 대기·좌우 걸음·준비·공격·피격·쓰러짐·회복 셀을 등록했다. 설오의 활쥔 왼손·시위 당기는 오른손, 담허의 지팡이와 휘겸의 갓·칼집, 소단의 옷깃과 매듭을 방향 비교점으로 썼다. |
| 동물·원혼 6 | 산개·멧돼지·사슴·까마귀·박쥐·원혼. 자세별 원화에 등·먼발·가까운 발 또는 날개 윗면이 보인다. 좌우 대칭 종은 다섯 원방위에서 반대편 세 방향을 만든다. |
| 고유 조연 9 | 나무꾼, 복만, 백산, 연실, 춘례, 줄잡이, 주민 셋. 장에 나온 원래 ID마다 얼굴·복색·짐·발점과 쓰러진 그림을 연결했다. |
| 몸을 돌리는 적과 운반물 10 | 들린 사람·조객·그림자·무녀, 장승·나루장승·교각귀·빈 상여, 홍만의 상여·부상자 운반대. 상여 도리·들것 손잡이는 실제 운구 방향으로 돌아간다. 주민과 대칭 종류에는 독립된 앞·사선·옆·뒤사선·뒤의 그림이 있다. |
| 나머지 전투 표식·구조물 3 | 등불·주박목·파손 대상 산문. 불빛은 방향이 없고, 고정된 문설주와 매듭은 사람의 이동 방향으로 돌아가지 않는다. 발점, 접지 그림자, 가림 순서를 전장에서 확인했다. |
| 바닥·바위·숲 10 | `rock_large`, `rock_small`, `bedrock`, `erratic`, `washstones`, `schist`, `pine_a`, `pine_b`, `shrub`, `stump`. 물가·둑턱·산지를 지질에 따라 달리 쓰고, 뿌리·받침에서 그림자를 떨어뜨렸다. |
| 지붕·건축·앵커 소품 12 | `shrine`, `ruin_gate`, `stone_lantern`, `lookout`, `guardtree`, `hut`, `shed`, `bell_rack`, `palisade`, `terrace_wall`, `altar`, `well`. 지붕·수관은 기초 위에서 가린다. 새 망루는 실루엣부터 다시 그리고, 원래 사당·문 등은 승인된 문턱과 처마 투영을 썼다. |
| 교량·나루·운구 소품 6 | `bridge_ne`, `bridge_se`, `broken_pier`, `grain_cart`, `cargo`, `funeral_flags`. 상판·난간·바퀴·짐 윗면과 실제 길·기초 연결을 봤다. 2장의 긴 교량은 추가로 실제 보행 다각형으로 그린다. |
| 특수 지형 | 2장 양안·두 교량과 5장 높은 숲마루·상류·화강암 측벽 여섯 조각·동굴·열고 닫히는 중앙 낙수·포말·못·하류를 따로 촬영했다. 절벽 앞뒤의 거리와 이동 차단에는 실제 수면·암벽 다각형을 쓴다. |

29개의 방향성 있는 종류는 실제 배우를 같은 곳에서 여덟 방향으로 돌려 추가 비교했다. 각 행이 한 배우, 각 열이 같은 화면 방위다. [방위 비교 1](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-correction/audit/field-turns-1.webp) · [방위 비교 2](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-correction/audit/field-turns-2.webp) · [방위 비교 3](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-correction/audit/field-turns-3.webp)

## 플레이와 재현

- **2장**에서 첫 평사가 사람이 걸을 수 없는 강을 건너 원래 까마귀에 79 피해를 줬다. 두 교량을 경유하는 길이 연결됐고, 출구와 x가 같아도 반대편 둑에서는 승리가 거부됐다. 기존의 실제 진행 저장을 불러와 턴·이동·포격을 가속한 시뮬레이션은 16라운드에 상여를 지켜 승리했다.
- **5장**에서 담허가 빠지면 진이 닫혔다. 닫힌 같은 사선의 평사는 피해 0, 열린 뒤에는 주박목에 80이었다. 열린 중간선을 통과하는 동안에도 양쪽 물줄기는 투사체에 작용했다. 폭포 발치와 거기서 동서남북 64 지도 px 떨어진 네 곳에도 보행 경로가 없었다. 목표와 양쪽 암벽·못 안의 네 발점은 보행 불가였고, 사격터에서 주박목까지 보행 경로가 없었다. 기존 진행 저장을 불러온 전투 시뮬레이션은 8라운드에 승리했다.
- 두 장은 PC와 터치 에뮬레이션에서 임무의 차단·허용·다음 장을 확인했다. 배포용 정적 패키지의 루트와 `HONRO.html`에서 두 장 모두 입장·이동·발사·보통 저장 재개를 통과했다. 실제 휴대폰 GPU·주사율, 전 장을 처음부터 끝까지 손으로 플레이한 결과는 이번 측정 범위 밖이다. [임무별 입력과 결과](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-correction/audit/missions.json) · [정적 패키지 PC](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-correction/audit/package-desktop.json) · [정적 패키지 터치](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-correction/audit/package-touch.json)

개발용 서버가 이미지를 다시 압축하는 동안 5장을 열자 PC·터치에서 `EncodingError: The source image cannot be decoded`가 한 번씩 발생했다. 낙수와 배우 인코더가 완성한 파일을 한 번에 교체하도록 고쳤고, 완성 트리·정적 패키지 양쪽에서 같은 장 진입을 다시 통과했다. 2장의 반대편 둑 시험도 초기 재측정 때 실패했다. 종전의 고정 y 오프셋이 새 강 안에 들어가 보행 보정이 출구로 되돌렸기 때문이다. 같은 x에 있는 실제 북안의 합법 발점으로 검사해 승리 거부를 확인했다.

저장소 루트에서 정적 서버를 띄운 뒤 아래 명령을 쓴다. 첫 명령이 2·5장 두 구도와 닫힘/열림의 게임 프레임을 생성한다. 방향 비교용 10장 체크포인트는 일반 진행으로 얻은 저장을 지정한다. 촬영 도구의 장 해금과 임시 배치는 브라우저별 격리 프로필에만 적용된다.

```sh
python topview/tests/river_views.py --base http://127.0.0.1:8000/ --out /tmp/honro-river --review --motion
python topview/tests/party_camera.py --base http://127.0.0.1:8000/ --checkpoint /path/to/earned/chapter-10.json --out /tmp/honro-party
python topview/tests/field_art_review.py --base http://127.0.0.1:8000/ --out /tmp/honro-cast
python topview/tests/campaign_field.py --base http://127.0.0.1:8000/ --missions --chapters 2 5 --out /tmp/honro-missions
python topview/tests/campaign_field.py --mobile --base http://127.0.0.1:8000/HONRO.html --missions --chapters 2 5 --out /tmp/honro-touch
node --test topview/tests/*.test.mjs
npm --prefix game run typecheck
npm run build
python topview/tools/package.py /tmp/honro-static-root
```
