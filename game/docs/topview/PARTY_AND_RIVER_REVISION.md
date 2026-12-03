# 1막 동행 시점과 강을 건너는 전투

이전 시점 교정 기록이다. 이후 재제작한 네 주인공과 현재 수면·절벽은 [1막 전장 비교](ACT1_RIVER_ART_REVIEW.md)에 있다.

비교 기준은 기존 공개판 `2a0707d6`이다. 타이틀과 오프닝에서 첫 쉼터로 들어가는 경로, 기존 캠페인의 배우·성장·전투·저장 시스템을 사용했다.

## 동행을 같은 카메라에 세우기

|배우|기존 전장에서 보인 문제|새 그림에서 확인한 부분|
|---|---|---|
|설오|가슴과 신발 옆면이 넓었고, 원화 묶음마다 활과 발의 기준점이 달랐다.|여덟 방위에서 머리·어깨·발등이 함께 보인다. 대기, 양발 보행, 준비, 발사, 피격, 쓰러짐, 회복을 각각 그렸다. 북동쪽에서도 왼손이 활을 들고 오른손이 시위를 놓는다.|
|담허|서 있는 지팡이와 긴 도포가 납작했고 북·북동에서 같은 그림이 반복됐다.|상투, 두 어깨, 도포가 겹치는 순서가 방향에 따라 바뀐다. 지팡이와 호리병이 남는다. 남서쪽 대기·보행·준비는 남동쪽과 고개 방향을 구별하기 위해 따로 다시 그렸다.|
|휘겸|갓의 윗면이 가늘고 어깨와 칼집이 한 실루엣으로 포개졌다.|갓 위 타원, 어깨 위쪽, 칼집을 잡은 손과 신발이 각기 다른 깊이에 놓인다.|
|소단|치마 앞·옆면이 길게 서 있고 발등이 가려졌다.|정수리와 댕기, 종을 쥔 소매, 겹친 치마와 앞발을 같은 하향 시점으로 그렸다. 10장에서 속박되었을 때와 동행이 된 뒤 같은 배우를 사용한다.|

네 사람의 정면·양 사분면·측면·후면은 모두 개별 원화다. 232개의 동행 셀과 아홉 지원 인물의 90개 셀을 등록했다. 지원 인물은 남·남동·동·북동·북 다섯 방위 원화를 사용하며 서쪽 세 방위는 반전한다. 백산은 발이 잘리던 다섯 컷을 다시 그렸다. [동행 셀 실측](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/party-camera/atlas.json) · [설오 제작 기록](../../../topview/assets/source/party/seolo-registration.md) · [지원 배우 규격](../../../topview/assets/source/support/registration.md)

10장 정상 저장을 이어 실제 입장 화면을 촬영했다. 방향 비교에서는 같은 배우 넷을 같은 서쪽 길에 임시로 세우고 남·동·북동·북을 보게 했다. 아래 비교판의 줄 순서도 같다. 막이 시작될 때 소단은 속박되어 있으므로 이 촬영에서 소단의 HP 바가 붉다. [입장 전](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/party-camera/before-entry.webp) · [입장 후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/party-camera/after-entry.webp) · [같은 방향 전](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/party-camera/before-party.webp) · [같은 방향 후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/party-camera/after-party.webp) · [기본 배율](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/party-camera/after-map.webp) · [최저 배율](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/party-camera/after-wide.webp)

1장 낮의 시작 지점에서 설오의 실제 윤곽 안팎 밝기 차이 중앙값은 27.5였다(85쌍, 8비트). 가까운 소나무가 가린 설오의 몸 픽셀은 0이었다. 10장 밤에는 먹빛 의상과 땅 사이의 대비가 더 작다. 그림자와 시간대 그레이딩을 켠 전장으로 확인했으며, 최종 명도 취향과 실제 휴대전화 액정에서의 가독성은 사용자 피드백이 유용하다. [낮의 실제 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/party-camera/daylight.webp) · [지원 인물 전후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/party-camera/support-before-after.webp)

## 조작, 이동과 카메라

- 터치로 적의 정보를 열거나 조작 가능한 동행을 선택한다. 이동은 원형 패드, 조준은 이동 잠금과 패드를 사용한다. PC의 지면 우클릭, 왼쪽 드래그 패닝, 미니맵은 유지했다.
- 플레이어가 같은 이동력으로 걷는 거리는 1.5배다. 1장 설오의 기존 최대치 1,100은 HUD에서 110이다. 장애물 없는 길에서 이전 한 턴 1,100 월드 단위에 대응하는 새 이동 거리는 1,650이다. 저장과 기예는 기존 정밀도를 사용하고 걸은 거리만큼 예산에서 차감한다.
- 원본의 대사·차례·공격·증원 카메라가 탑뷰 발점과 투사체 높이를 사용한다. 수동 보기와 감소된 모션도 같은 카메라 소유권으로 처리한다. 2장 대사에는 상여와 화자가 함께 잡혀야 한다. 아군 NPC는 황색, 플레이어는 녹색, 적은 적색 HP 바를 사용한다.
- PC와 터치 에뮬레이션에서 각각 타이틀 → 오프닝 → 1장 수레·목격자·고개 → 정산 → 정상 2장 진입을 확인했다. 최종 조작 검사에서 PC는 5라운드, 터치는 6라운드였다. 10장 터치로 설오에서 담허로 교대할 때 일행의 발점·이동도는 그대로였다. [입력·카메라 실측](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/field-input-camera.json) · [입력 검수](../../../topview/tests/play_chapter.py) · [장면·투사체·교대 검수](../../../topview/tests/check_field_camera.py)

## 1막의 공간과 사건

|장|탑뷰에서 플레이어가 하는 일|
|---|---|
|1|수레와 나무꾼을 찾아 두 강둑 사이를 지나 고개로 나간다.|
|2|북안의 설오가 남안 상여로 몰려드는 날짐승과 산개를 가로질러 쏜다. 다리를 건너 호위대에 합류할 수도 있다.|
|3~4|나루의 섬과 강둑에서 장부를 찾고, 피란문의 측면 접근로를 지킨다.|
|5|담허가 물길진을 붙들어 낙수를 가르면, 남서쪽 설오가 못 너머 북동쪽 동굴의 주박목을 쏜다.|
|6~7|끊어진 다리를 우회해 부상자를 데리고 나오고, 돌당골에서는 돌계단과 마당을 돌며 실제 주민 곁에 선다.|
|8|두 결박을 끊고 상여가 아래뜰로 들어올 길을 비운 뒤 본체를 상대한다.|
|9~10|서로 떨어진 두 받이진을 설치하고, 의식과 보호가 끝나면 동행 넷을 같은 동쪽 외문으로 데려간다.|

계단·주민의 상호작용 거리는 탑뷰 지면의 발점을 사용한다. 도움말도 현재 조작과 목표를 함께 보여 준다. 다음 장을 옮길 때 적용할 원칙과 폭포 제작 절차는 [제작 SOP](PRODUCTION_SOP.md)에 있다. 이전 판의 결과는 [초기 캠페인 검수](ACT1_CAMPAIGN_QA.md)에 남겼다.

### 5장 폭포와 못

마루는 화면 북서–남동으로 뻗고 낙수는 화면 수직으로 약 268 지도 픽셀, 설오 네 명을 포갠 높이보다 조금 더 떨어진다. 양옆은 재배치할 수 있는 화강암 절벽면 여섯 타일로 이었다. 중앙 동굴과 두 갈래 물줄기는 큰 개별 그림이다. 뒤쪽은 높은 바위 숲마루와 상류 물길, 앞쪽은 짙은 소와 솔숲이다. 연못의 화면 투영 외접 범위는 약 481×481 지도 픽셀이다. 물가의 그림과 걸음을 막는 다각형, 화살을 밀어내는 낙수는 서로 다른 역할을 갖는다. [이전 폭포](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/river-fields/before-05.webp) · [현재 연못과 절벽](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/river-fields/waterfall-basin.webp) · [두 장의 공간 설계와 재현](RIVER_FIELDS.md)

|동일한 남서쪽 사격점에서 확인한 조건|관측|
|---|---|
|설오의 화살과 폭포 방향|화면 사선 −44.04°, 폭포 마루 +45°. 둘 사이 각도 89.04°.|
|담허가 진을 잡기 전|설오가 실제 평사를 발사했을 때 낙수가 밀어냈고 주박목 피해는 0이었다.|
|담허가 진을 잡은 뒤|같은 발점·각도·세기의 평사가 주박목에 80 피해를 줬다. 양옆 물살은 계속 흐르고 가운데만 열렸다. 담허가 진에서 벗어나면 다시 닫혔다.|
|직접 접근|설오의 사격점은 주박목에서 약 1,208 월드 단위 떨어져 있다. 반경 22인 설오의 경로로 못·양 측면·뒤쪽에서 목표에 걸어갈 수 없었다. 목표 주변 2,500×2,500을 10단위 간격으로 검사해 같은 기슭에서 도달할 수 있는 가장 가까운 발점 표본은 약 765단위였다.|

[닫힌 물](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/river-fields/waterfall-closed.webp) · [열린 물](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/river-fields/waterfall-held.webp) · [실제 화살·진·승패·이어하기 검사](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/river-fields/results.json) · [접근 거리 표본](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/party-camera/pond-approach.json)

2장 같은 방식의 사격 검사에서는 북안에서 날린 화살이 걸어서 건널 수 없는 물 위를 통과해 원본 날짐승에게 79 피해를 줬다. 기존 정상 저장을 타이틀에서 이어 가속 전투로 2장 13라운드, 5장 8라운드 승리를 각각 확인했다. [이전 2장](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/river-fields/before-02.webp) · [바뀐 강과 행렬](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/river-fields/river-support.webp)

### 첫 진입과 회귀 검사

PC 콜드 스타트는 40ms 지연·4MiB/s에서 각 판 2회 측정했다. 타이틀 입력까지 18.27초에서 2.41초, 오프닝과 쉼터를 거친 1장 진입까지 24.15초에서 10.79초로 줄었다. 타이틀 전에 전장 그림을 받은 횟수는 0회였다. 터치 에뮬레이션은 판마다 1회이며 실물 휴대전화 결과는 별도다. [로딩 측정과 재현](STARTUP_ACT1.md)

- 장별 선행 조건을 준비한 PC와 터치 에뮬레이션에서 2~10장에 각각 들어가 걸음, 실제 발사, 일반 저장 후 새로고침 이어하기를 확인했다. 움직임 검사기는 네 동행·아홉 지원 인물·여섯 몬스터의 실제 렌더러를 불러 1,064개 방위·자세 조합을 표시했다.
- 기존 10장 방어 전술로는 설오가, 세 사람이 모두 동쪽으로 움직인 대조에서는 소단이 쓰러졌다. 같은 획득 저장에서 설오는 남쪽 사격선, 담허·휘겸은 소단 곁을 맡아 보호 후 네 사람이 동쪽 외문을 통과했다. 14라운드 승리, 세 스틸과 타이틀 복귀를 기록했다. 전투는 기존 엔진을 가속한 시뮬레이션이다. [실패와 성공의 입력·상태 차이](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/stage10-escort-tactics.json)

- 마지막 연속 검수에서는 1장을 완료하고 만든 2장 일반 저장을 읽어, 같은 탭에서 2~10장을 각각 14·5·9·8·12·10·8·10·14라운드로 마쳤다. 세 스틸을 넘긴 뒤 타이틀에서 1~10장 클리어와 엔딩 열람 기록을 확인했다. 이 기록은 전투 시뮬레이션이며 일반 속도의 장별 체감 난이도 측정은 별도다. [장별 결과·출발 저장 해시](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/party-camera/campaign.json) · [검수 실행기](../../../topview/tests/simulate_campaign.py)
