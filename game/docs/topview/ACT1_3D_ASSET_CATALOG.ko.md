# 혼로 1막 Full 3D 환경 자산 카탈로그

> **후속 제작 규격 (2026-12-03 기획):** [PERF-VEG](WORLD_3D_PERF_VEG_PLAN.ko.md)에 따라 반복 자연물의 LOD, variation profile, 랜덤 배치 범위, 경사/절벽 부착 및 root/pivot 규칙을 추가한다. 현재 아래 표는 기존 자산의 구현/치수 기록으로, 새 profile/LOD가 이미 구현되었다는 뜻이 아니다.


2026-12-01 KST · ART-A1 · A01–A14

설계 기준은 [1막 제작 명세](https://github.com/sys8994/honro/blob/245940c937c62f3cb3c0b783a381595fb0ad48f5/game/docs/topview/WORLD_3D_ACT1_ASSET_PLAN.ko.md)와 [미술 계획 §9](WORLD_3D_ART_PLAN.ko.md#9-art-a1--1막-전체-환경-자산-라이브러리-2026-12-01-사용자-승인)다. 장별 배치 예시는 [1–3장 MAP-2](https://github.com/sys8994/honro/blob/4a09ad4c549010606c4801980af388d67c3135e4/game/docs/topview/map-design/ACT1_01_03_MAP2_DETAIL.ko.md)와 제작 중 확정된 [4–10장 MAP-2](https://github.com/sys8994/honro/blob/4a09ad4c549010606c4801980af388d67c3135e4/game/docs/topview/map-design/ACT1_04_10_MAP2_DETAIL.ko.md)를 따랐다.

## 자산 사용법 및 단위

표 ID는 [act1 자산 폴더](../../../topview/assets/world3d/act1/)의 GLB 파일명이다. A01은 기존 지지면에서 표시 메시를 생성한다. GLB는 Three/glTF Y-up, +Z 정면, 미터 크기다. 치수는 실제 외곽의 **폭 X × 깊이 Z × 높이 Y**이며 권장 배치는 원형의 발점 Y=0을 기준으로 한다. 잔교 두 종은 육지쪽 상판 시작점이 원점이며 +Z가 물 방향이다. 수치의 반올림 단위는 .01m다.

모든 표본은 검토판에서 표시 전용으로 배치했다. 소형 장식은 비충돌·비선택을 기본으로 하며, 건물·암군·목책·우물·잔교의 차폐·지지·이동과 목표물의 이벤트는 맵/메인이 연결한다. 맵 확정 시 발점만 찍고 끝내지 말고 기초 전체와 동선, 사격선, 액터 접근면을 대조한다. 이름이 같은 기존 Doodad도 기존 치수·판정을 새 모델로 자동 교체하지 않는다.

## 4B · 성역의 신목

[느티나무 제작 원천](../../../experiments/world-3d/act1-assets/prepare-sacred-zelkova.py)을 루트에서 Python과 Pillow로 실행한다. [근경](../../../topview/assets/world3d/props/sacred-zelkova.glb)·[원경](../../../topview/assets/world3d/props/sacred-zelkova-far.glb)은 props 라이브러리의 `sacred-zelkova` 한 항목이다. 근경 외곽은 폭 54.83 × 깊이 40.04 × 높이 39.77m이며 뿌리를 묻는 원점에서 수관 꼭대기까지 36.73m다. Y-up, +Z 마당 방향, 배율 1을 사용했다. 고유 랜드마크라서 무작위 식재하지 않는다.

제작 스크립트는 공용 수피 텍스처와 자체 제작 잎 마스크를 사용하고, 두 LOD의 목질부와 [Doodad 등록부](../../../topview/editable/terrain/doodads.json)의 `collisionRings` 및 `act1Model.threadKnot`를 함께 쓴다. [팔레트 그림](../../../topview/assets/world3d/props/sacred-zelkova.webp)은 근경 모델을 투명 배경에서 촬영했다. 실루엣을 고칠 때 다시 촬영한다. [배치와 검수 기록](WORLD_3D_WORLDCRAFT_P4B_REPORT.ko.md) 참조.

## A01 · 경사면과 계단

[연결로 제작 원본](../../../experiments/world-3d/act1-assets/connectors.mjs)은 packet의 연결로 ID와 지지 삼각형을 읽는다. 계단 기본값은 `stone-stair`다. 새 비탈 외형은 맵이 이름별로 선택한다. 폭이 좁은 연목의 돌비탈은 익명 검수에서 흙길 접점이 가장 부드러웠던 ART-Q2 외형을 기본으로 둔다. 연목 표본의 비탈은 폭 1.475m × 수평 길이 5.091m, 계단은 폭 1.000m × 3.927m에 10단이다. 높이차는 양쪽 모두 1.5m다. 저작에 따라 폭과 길이는 달라진다.

| 외형 선택 | 설명 · 실제 크기 · 함께 배치할 것 |
| --- | --- |
| `natural` 자연 산길 | 낮고 긴 화강암 면 두 곳을 엇갈리게 노출해 비탈 중앙의 흙을 잇는다. 암면 폭 최대 약 .42m, 높이 .046m 이내. 폭이 넓은 암반 산길의 후보로, A03 노출 암턱과 A04 산풀은 통로 밖 한쪽에 묶는다. 63삼각형/1드로. |
| `bedrock` 암반 비탈 | 낮은 암판을 진행 방향과 어긋나게 포개어 암층의 큰 면을 보인다. 암판의 기복 최고 약 .038m. 5·6장의 노출 암반이나 후속 동굴 비탈에 적합하다. 90삼각형/1드로. |
| `stone-stair` 풍화 돌계단 | 비대칭 디딤판, 덜어진 모서리와 흙 줄눈을 기존 열 단의 각 면에 붙인다. 돌의 시각 돌출은 .038m 이내. 7장 돌당골 계단에서 A03 판석 축대와 조합한다. 357삼각형/1드로. |
| `timber` 낮은 목재 침목 | 흙길에 짧은 가로목 네 개와 얕은 어깨 암반을 넣는다. 침목 폭 약 .84–1.10m, 길이 .17m, 최대 돌출 .054m. A09 풍화 목재·A10 목교 아틀라스와 어울린다. 195삼각형/2드로. |

같은 기존 통로 위의 표시 형상이다. 계단의 단차와 경사의 곡률·폭·바닥은 맵 원천이 결정한다. 높은 기복이나 실제 차폐물을 요구하면 지형/충돌 쪽에서 먼저 저작한다. [연목 전후 및 네 변형](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/act1-assets/evidence/connectors.jpg) · [M3.3 회전 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/act1-assets/evidence/hybrid.jpg)

## A02–A06 · 고개와 산길

| 군 · ID · 크기(m) | 설명, 배치와 변형 |
| --- | --- |
| A02 `jangseung-watch` · .46 × .51 × 2.16 | 두꺼운 눈썹과 긴 코, 얕게 드러난 이의 마을 입구 수호목. 위아래가 기운 공용 심재에 깎인 나뭇결을 살렸다. 갈림길 쪽으로 얼굴을 약간 돌리고 `jangseung-quiet`와 2m 안팎 거리를 두어 맞세운다. |
| A02 `jangseung-quiet` · .44 × .49 × 2.11 | 덜 튀어나온 눈과 낮고 좁은 눈썹의 짝. 차분한 갈색 목재와 좁은 머리. 독립 설치는 서낭 돌탑과 배치한다. |
| A02 `jangseung-worn` · .46 × .50 × 2.10 | 기본 얼굴에 갈라진 상단, 불균일한 기울기와 밝은 노출 심재. 옛길과 나루 가장자리에 .85–1.05배 범위로 회전해 사용한다. 세 외형은 민속 장승의 크기·경계물 역할을 참조했다. 3장 침수 장승과 8장 적 장승은 기존 actor다. [국립민속박물관 장승](https://folkency.nfm.go.kr/topic/detail/2711) |
| A03 `bedrock-slab` · 2.70 × 1.53 × .95 | ART-Q2 둥근 바위와 다른 얇고 긴 판상 절리. Q2 `rock-q2.glb`와 번갈아 놓고, 하안·발치면 .10–.30m 묻고 Y를 .42–.75배로 낮춘다. `bedrock`·`schist`·`washstones`는 용도 대응으로 인계하며 실제 엄폐 여부는 맵이 정한다. [국립공원공단 북한산](https://taebaek.knps.or.kr/front/portal/visit/visitCourseMain.do?menuNo=7020092&parkId=121500) |
| A04 `fern` · 1.18 × 1.27 × .68 | 불투명한 깃잎이 중심부에서 바깥으로 펼쳐진 고사리. .65–1.15배로 노출 뿌리·습윤 암턱 그늘에 사용한다. |
| A04 `mountain-grass` · .71 × .64 × .78 | 길고 뾰족한 산풀. 잎이 여러 방향으로 휘어 고사리와 구별된다. .65–1.15배, 아래쪽 암판·흙길·하안을 넓게 가리지 않는 수량. |
| A05 `seonang-cairn` · 1.16 × .73 × .82 | 공용 부정형 판석을 조합한 낮은 돌탑. 받침이 넓은 돌을 아래에 두고 일부 낙석을 남겼다. 장승 옆이나 홀로 선 당목의 뿌리 바깥에 둔다. |
| A05 `stone-offering-altar` · 1.50 × .98 × .48 | 낮은 제의 판석과 거친 받침. 평탄한 면에 놓고 다른 진터·실제 설치 제단과 떨어뜨린다. 기존 대형 `altar`와 다른 크기의 일반 장식이다. 천이나 작은 목패를 얹을 수 있다. |
| A06 `deadfall` · 1.66 × 3.64 × .80 | 꺾인 가지와 노출 파단면이 남은 마른 나무. 물가에서는 길이 방향을 하안과 맞추고 .04–.14m 묻는다. 큰 차폐로 쓰려면 맵 엄폐 형상과 맞춘다. |
| A06 `cut-log` · .48 × 1.35 × .42 | 같은 수피의 짧은 벌목 통나무. 절단면이 드러나는 회전을 주고 수레와 움막 옆에 둔다. |
| A06 `firewood-stack` · 1.10 × 1.28 × .79 | 잘린 원목과 쪼갠 장작을 낮게 포갠 묶음. 7장 민가 문턱 옆, 창고 벽쪽. 출입과 운구 회차를 비운다. |

A02는 [제작 원본](../../../experiments/world-3d/act1-assets/prepare-ritual.py)의 몸체·얼굴 파트를 공용으로 쓴다. A03–06은 [자연물 원본](../../../experiments/world-3d/act1-assets/prepare-nature.py)의 판석과 수피를 공유한다. 암석은 기존 Rock 01 색·Normal·Roughness, 목재는 `pine-compact.glb`의 수피 파생을 사용한다. [숲길과 장승 실제 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/act1-assets/evidence/upland.jpg)

## A07–A10 · 서낭나루와 피란문

| 군 · ID · 크기(m) | 설명, 배치와 변형 |
| --- | --- |
| A07 `hut` · 4.70 × 3.82 × 3.63 | 낮은 초가, 회벽, 판문과 돌기단. 문 .92 × 1.95m, 기단 약 .28m. 문은 닫힌 표본이다. 3장 장부 움막, 7장 민가에 사용. 출입·상호작용 발점은 바깥 평탄면에 잡는다. |
| A07 `shed` · 5.35 × 3.77 × 3.28 | 판재 벽과 낮고 긴 지붕, 큰 하역 개구. 입구 유효 약 1.88 × 1.92m, 기단 .25m. 전면을 하역·상여 회차 쪽으로 돌린다. 벽·지붕·기단 파트는 GLB 노드에서 분리할 수 있다. [국립민속박물관 지붕](https://folkency.nfm.go.kr/topic/detail/8520) |
| A08 `cargo_crate` · .80 × .69 × .54 / `cargo_sack` · .50 × .37 × .58 | 낮은 틀 도톰한 나무상자와 접어 묶은 포대. 문 양측이나 창고 벽에 .85–1.15배로 엇갈려 둔다. |
| A08 `cargo_basket` · .74 × .59 × .54 / `cargo` · 1.65 × 1.08 × 1.03 | 속이 비어 보이는 엮은 광주리와, 상자·포대·광주리를 높낮이로 묶은 하역 조합. 3장 나루와 4장 보급, 7·8장 마당. 작은 소품과 실제 사격 엄폐를 구분한다. |
| A09 `palisade` · 3.49 × .89 × 2.10 | 끝 높이와 기울기가 다른 목책. 4장 피란문 양쪽으로 연결하며 이동 폭과 사선을 따로 확보한다. A03 판석 조합으로 낮은 `terrace_wall`을 만든다. |
| A09 `refuge_gate` · 6.37 × 2.50 × 3.15 | 뒤쪽으로 열어 둔 두 문짝이 있는 목조문. 가장 넓은 기단 사이 약 4.05m, 중앙 보까지 높이 약 2.71m. 문짝 피벗은 X ±2.31m, Z −.098m. 4장 B의 기존 방어 목표와 차폐·개폐·파괴는 메인 계약으로 연결한다. |
| A09 `lookout` · 2.68 × 2.86 × 4.95 | 사다리와 엇댄 가새가 있는 소형 감시대. 상판 약 +3.06m. 3장 고지와 4장 봉쇄선. 사다리를 발판으로 만들 때 맵에서 실제 통행과 차폐 확인. |
| A10 `pier` · 1.92 × 4.58 × 2.06 | 판재·장선·난간·교각을 묶은 돌출 잔교. 육지 엣지 Y/Z 0, 교각 최저 −1.40m. +Z를 물로 향하게 하고 인접 교대의 실제 높이를 맞춘다. 길이 변형은 판재·교각을 반복하며 양단 접점을 지킨다. |
| A10 `broken_pier` · 2.89 × 3.80 × 2.06 | 뜯긴 상판, 노출 장선, 주저앉은 난간과 파손 교각. 썩은 끝을 물 쪽으로 둔다. 6장 양쪽 교대의 5–7m 잔존 상판은 육지쪽 정상 장선과 교각을 반복해 길이를 맞추고 가운데 실제 단절을 비운다. 교각귀는 별도 actor다. |

[제작 원본](../../../experiments/world-3d/act1-assets/prepare-yard.py)은 기존 `structures.glb` 목재·석재 아틀라스를 재사용하고, 같은 아틀라스에 초가·짜임을 넣는다. 건물·문·망루·잔교의 같은 보와 판재는 치수에 맞춰 재단한다. [창고·민가·피란문·잔교 실제 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/act1-assets/evidence/settlement.jpg)

## A11–A14 · 당목과 장별 서사 소품

| 군 · ID · 크기(m) | 설명, 배치와 변형 |
| --- | --- |
| A11 `guardtree` · 8.35 × 7.42 × 6.78 | 굵게 갈라지는 느티나무와 긴 가지의 비대칭 수관, 밖으로 나가는 굵은 뿌리 세 갈래. `guardtree` 표준 .56배, `ancient-guardtree` 랜드마크 약 1.41배로 기존 바깥폭에 대응 가능하다. .80배를 실제 검토판에 배치했다. 한 지역에 한 덩어리로, 기존 수관과 겹치지 않게 하고 제단이나 실제 목표 앞 회전 시점의 가림을 확인한다. [국가유산청 장수 봉덕리 느티나무](https://digital.khs.go.kr/heri/heriDetail.do?ctptNo=1363503960000&ctptUid=13922153109253001103) |
| A12 `funeral-bier` · 1.34 × 3.68 × 1.80 | 발점, 멜채, 몸채, 지붕·천을 분리했다. 몸채 길이 2.66m, 장식 포함 지붕 높이 1.80m. 멜채 손잡이 네 좌표 `grip_*`는 Y=.31m이며, 실제 운구 높이와 모션은 메인에서 연결한다. 2장 회차면과 고지 엄호 시야를 비운다. [국립민속박물관 운상](https://folkency.nfm.go.kr/topic/detail/330) · [상여장식](https://folkency.nfm.go.kr/KR/topic/detail/237) |
| A12 `bier_frame` · 1.22 × 3.68 × .85 / `field_stretcher` · .97 × 3.27 × .49 | 덮개를 뗀 창고용 상여 차체, 길이 2.25m인 바닥과 낮은 천의 6장 부상자 운반대. `empty_bier.glb`는 별도 스킨·리그를 가진 8장 배우다. 멜채 파트만 공유할 수 있으며 기존 이동, 생존 목표, HP 및 애니메이션은 해당 배우 계약을 쓴다. |
| A12 `funeral_flags` · .55 × .22 × 2.32 | 바랜 삼베 한 장과 긴 공포 깃대. 행렬에서 .90–1.10배, 조준 가독성을 위해 멀리 산개하여 몇 개만 쓴다. 금줄과 천 제작 원본 공유. [국립민속박물관 공포](https://folkency.nfm.go.kr/topic/detail/44) |
| A13 `binding_wood` · .76 × .51 × 2.26 / `binding_post` · .36 × .33 × 1.43 | 갈라진 주박목과 낮은 결박주. 묶인 면의 `binding_center`는 각각 Y=1.09/.94m다. 5장 폭포 뒤나 8장 동서 결박의 시각 원형으로 검토한다. 제어 기능과 기존 스킨 `binding.glb`는 독립이며 장식 배치에는 발광을 켜지 않는다. |
| A13 `ritual_rope` · 2.45 × .10 × 1.21 / `bell_rack` · 1.46 × .35 × 1.10 | 두 받침, 처진 금줄, 바랜 천과 목패용 파트, 별도의 낮은 구리종 거치대. 당목·제단·9–10장 의식터 주변을 구성한다. 통행 경로를 가로막거나 실제 해제할 목표처럼 강조하지 않는다. |
| A14 `well` · 2.05 × 1.97 × .75 | 안지름 약 1.31m의 낮은 마른 우물. 불규칙 석재 벽, 어두운 속과 작은 두레박. `mouth` 소켓 Y=.58m. 9·10장 공용 마당의 동일 발점·각도·축척으로 두고 접근과 순환로를 확보한다. 별도 수면이나 새 낙하 기믹 없이 사용한다. |

당목은 [자연물 원본](../../../experiments/world-3d/act1-assets/prepare-nature.py), 운구·결박·우물은 [서사 소품 원본](../../../experiments/world-3d/act1-assets/prepare-ritual.py)에 있다. `ferry_warden`·`pier_warden` 역시 기존 단일 스킨 배우이므로 모델 전체를 정적 부품으로 가져오지 않았다. [운구와 제의 실제 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/act1-assets/evidence/narrative.jpg) · [CC0 Rock 01 출처와 가공](../../../experiments/world-3d/m15b-local/materials/sources.json)

## 재현과 인계

`soul-knot-rust`, `soul-knot-wine`, `soul-knot-violet`은 약 .40 × .13 × .42m의 혼로 자체 저작 끈 장식이다. 매듭 뒤 원점을 나무 표면에 붙이고 앞면 +Z가 산길을 보게 한다. CTE `mountTo`가 지지 ID와 부착 높이를 기록한다. 세 변형은 공용 메시와 각기 다른 바랜 재질색을 공유한다. 움직임·엄폐 판정은 받침 나무가 소유한다. [제작 원본](../../../topview/assets/source/act1/soul-knot.mjs) · [게임 GLB](../../../topview/assets/world3d/act1/soul-knot.glb) · [CTE 카탈로그](../../../topview/editable/terrain/doodads.json)

다음 명령은 루트에서 실행한다. 희소 체크아웃에는 `topview`, `shared/assets`, `shared/data`, `web`, `experiments/world-3d/act1-assets`와 이 문서를 포함한다.

```powershell
python -X utf8 experiments/world-3d/act1-assets/prepare-yard.py
python -X utf8 experiments/world-3d/act1-assets/prepare-nature.py
python -X utf8 experiments/world-3d/act1-assets/prepare-ritual.py
node --test experiments/world-3d/act1-assets/connectors.test.mjs
python -m http.server 8785 --bind 127.0.0.1
```

서버와 별도 터미널에서 아래 명령으로 실제 연목에 바로 들어가 해당 자산을 표시한다. `--scenes`를 생략하면 11개 구도, `--baseline`을 주면 같은 구도의 기존판, `--show`를 주면 캡처 후 같은 실제 게임 브라우저에서 계속 조작할 수 있다. M3.3 사본의 서버 주소를 `--base`로 주고 `--orbit`을 붙이면 회전 검수도 할 수 있다. 화면 개입은 이 브라우저 세션에만 적용된다.

```powershell
$chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
python -X utf8 experiments/world-3d/act1-assets/preview.py --browser $chrome --out "$env:TEMP/honro-act1-assets" --scenes ramp stairs guardians yard landing procession ritual --far
```

맵 제작자는 배치 ID를 해당 장 등록부에 매핑하고, 모델 변환과 실제 발점·개구·상판·엄폐를 함께 확인한다. MAP-2의 F/T/D 기준에 따라 미술 장식부터 적용하고, 전술 차폐와 기존 기능 목표는 실제 판정과 함께 검증한다. 5장 주박목과 8장 결박주는 시각 소켓을 기존 목표 위치에 맞추고 실제 HP·피격체를 보호한다. 9·10장 공용 우물·신수·의식터 배치는 두 장에서 동일한 ID 또는 대응 발점·각도·축척을 사용한다. 카탈로그의 [미술 상태 및 비용 검수](WORLD_3D_ART_STATUS.ko.md#art-a1--1막-환경-자산-라이브러리)와 수치는 독립 연목 표본 기준이다.
