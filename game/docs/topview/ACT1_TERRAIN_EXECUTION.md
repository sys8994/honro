# 1막 전장 재제작 실행 장부

기준은 원격 master `96ce8185a95f70de3a89a6ec035ee0a6e233cd15`다. 원본 파일은 이 커밋에서 복원한다. 작업 브랜치는 `work/act1-terrain-remake-20261129`다. 제작 기준은 [SOP](PRODUCTION_SOP.md), [아트 바이블](ART_BIBLE_ACT1.md), 사건과 출현 계약은 [원본 장별 조사](ACT1_CAMPAIGN.md), 비교선은 [이전 시험](GUIDED_TERRAIN_REVIEW.md)이다. 실행 환경에 native Goal API는 노출되지 않았다. 이 장부가 재개 지점이다.

| 장 | 보존 사건과 필요한 제작 | 현재 |
|---|---|---|
| 1 연목 고갯길 | 설오가 수레와 생존자를 지나 출구로 간다. 얕은 합류천·두 교두·물가를 내려다보는 짧은 길. 방향 학습 시야 확보 | 저작·미술 검수·일반 캠페인 승리 |
| 2 강 건너 상여길 | 북안 엄호와 남안 상여 생존. 계곡 너머의 바위 능선, 두 건널목과 비행 적 사선 | 저작·미술 검수·일반 캠페인 승리 |
| 3 서낭나루 | 담허, 장부, 나루 습격. 잔교를 내민 포구와 움막 뒤 높은 하역로 | 저작·미술 검수·일반 캠페인 승리 |
| 4 문 밖에 남은 사람들 | 피란문 방어와 양쪽 진입. 문 뒤 피란마당과 양익 접근로, 수레 엄폐 | 저작·미술 검수·일반 캠페인 승리 |
| 5 폭포 틈의 한 발 | 담허가 여는 수막과 매듭. 상류 굽이, 낙수 홈, 넓은 소와 숲, 강 건너 사격점 | 저작·미술 검수·일반 캠페인 승리 |
| 6 끊어진 나무다리 | 다리 가운데는 끊기고, 아래 부상자를 구해 북문까지 운반. 교각귀의 둥지·두 교대·구조로·측면 엄호대. 첫 실전 기준 | 저작·미술 검수·일반 캠페인 승리 |
| 7 돌당골 | 세 주민과 감시자. 세 집 마당과 돌담 계단이 돌아 이어지는 구조 | 저작·미술 검수·일반 캠페인 승리 |
| 8 돌아오는 빈 상여 | 양 결박·중앙 마당 하강·분대 출현. 창고 마당의 통과 폭, 두 측방 사격점 | 저작·미술 검수·일반 캠페인 승리 |
| 9 바람 없는 마당 | 대피와 두 받이진. 우물 주위 순환로와 양쪽 제단, 소단까지의 길 | 저작·미술 검수·일반 캠페인 승리 |
| 10 소단 | 주박·수신처·보호·동쪽 외문·막 끝. 신수의 실제 뿌리와 제단의 양익 접근, 시야 확보 | 저작·미술 검수·일반 캠페인 승리 |

## 마일스톤

- [x] 그래픽만 바꾼 TMJ, 통로 측면 침범, 기초 접촉의 양성·음성 사례를 실제 컴파일/빌드와 엔진으로 대조한다.
- [x] 6장을 별도 Tiled 원천에서 제작하고 구조·접지·실제 목표를 검사한다. 기존 지도는 검수까지 지문을 보존한다.
- [x] 나머지 아홉 장의 원천·베이크·배치를 순차 변경한다. 장마다 장면 전체, 사건 발점, 미술 근접, 실제 행동, 다른 시야·기기에서 최소 다섯 차례 화면을 판독한다. 물과 원경은 연속 프레임도 본다.
- [x] 일반 새 게임에서 디버그 클리어 없이 10장 마지막까지 통과한다. 데스크톱·터치·저장 재개·고정 조건 성능을 기록한다.
- [x] 변경된 공통부의 이전 장 회귀, 정상 빌드, SOP, 소스와 배포를 확인한다.

## 재개 위치

기준판에서는 세 장과 시험장만 공통 TMJ를 사용했다. 최종 게임 코드는 `d8e5624f`다. 에디터 왕복 수정은 `c67877af`, 한 탭 캠페인 재현기는 `59da2763`이다. 아래 항목은 시간순이다. 최종 판정과 장별 화면은 이 문서 맨 끝의 **장별 인게임 검수**를 본다.

### 공통 검증 수정

시험장의 첫 Trail 폭을 34→43px로 바꿔 소스에서 정상 컴파일했다. 기준판에서는 이동 판본이 같아 옛 이미지로 빌드 검사를 통과했다. 시각 입력의 해시를 이동 판본과 분리해 컴파일·베이크·빌드·게임 로더에서 대조한다. 동일 실험은 이제 `terrain-lab: stale visual bake`로 차단된다. 19개 Python 검사에는 실제 폭의 가장자리에만 걸리는 다른 단과 시각 변경 회귀가 포함된다. 다각 기초와 분리 기둥은 저작 좌표 그대로 런타임에 전달하고, 원형으로 환산할 수 없는 타원은 실제 다각 경계를 전달한다. 시험장과 기존 세 장 재컴파일·베이크 검사 통과. 다음 작업은 부러진 교대와 하단 구조로를 가진 6장이다.

### 실전 기준과 열 장의 첫 인게임 대조

6장의 서쪽·동쪽 교대는 서로 다른 단방향 잔교다. 끝이 심연 위에서 끊겨 부상자를 아래로 우회 호송한다. 첫 화면에서 심연의 풀이 떠 있고 물 없는 말뚝에 물결이 생겼다. 정확한 보행 금지·연결부 마스크로 풀을 거르고 실제 수면 위에서만 소용돌이를 굽는다. 원경은 각각의 골짜기 크기에 맞추어 고정 마스크 안에서만 시차 이동한다. 6장 [첫 수정 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/06-r1.jpg)과 [교대·구조로·문 비교](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/06-review.jpg). 통제된 운반대 사망/구조, 교각귀 생존 시 승리 차단, 이동 3,097 월드 단위, 공동 조건과 7장 진입이 통과했다.

1장 두 교량은 원화의 네 계측점을 검증하는 구조 모듈로 만들었다. 2장은 상여 남안의 회색 심연을 고도 1의 둔치와 양쪽 연결로로 바꾸고, 먼 골짜기는 북쪽 능선 뒤로 옮겼다. 3·4·7·8·9장은 나루, 피란문, 세 주민, 빈 상여와 우물의 장소별로 동선을 다시 그렸다. 5장은 상류 굽이·서쪽 물가·두 관측로를, 10장은 양옆 참배길과 폭 약 12m의 신수 등록 규격을 추가했다. 2~10장의 목표·실패·전환 검사는 [실행 결과](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/mission-cases.json)에 있다. 1장 새 게임에서 검증된 일반 2장 저장을 얻었다. 옛 저작 파일은 복구 기준으로 계속 보관한다.

현재 점검은 계단의 흰 줄무늬, 8장의 회차장 바닥과 다듬어진 지도에서의 연속 캠페인이다. 1장 이외의 근접 화면은 독립 입장으로 얻었으며 캠페인 완주는 별도로 기록한다.

### 실전 화면에서 발견한 공통 결함

1차 열 장의 비교판은 각 장 진입 장면·사건 지점·다른 줌·실제 이동 발사로 구성된다. 3·7·9장 계단은 모든 단의 밝은 줄이 이어져 사다리처럼 보였고, 8장의 회차장과 4장의 피란문은 풀이 다른 곳과 같아 모이는 장소가 읽히지 않았다. 돌계단에 교차 줄눈과 단차의 어두운 면을 넣고, 1·3·4·6·7·8·9장의 수레터/하역장/주민 마당/우물에 별도 지표면을 저작했다. 3·4·6·7·8·9장 증원의 원본 사건과 실제 발점을 연결했다. 별도 전체 화면과 정식 입력 검수를 이어간다.

첫 연속 시도는 5장 6라운드에 담허가 쓰러졌다. 검수 조작이 물길진에서 계속 공격해 노출된 것이 원인 중 하나였다. 열린 진 가운데서 담허가 수비하고 설오가 평사를 쓰는 경로로 일반 5장 저장에서 재개해 10장 세 스틸과 타이틀을 확인했다. 이 분리 시도는 전 장 최종 연속 검수와 분리한다.


### 전체 맵 대조와 두 번째 공통 보정

`8965debf`에서 열 장의 전경을 실제 카메라로 이어 확인했다. 특히 7장 윗당 계단과 9장 우물 북쪽에서 주변 평지까지 길게 돌을 깔아 직사각형 띠가 남았다. 이제 논리적 개구부의 전체 폭을 유지하며, 상단 절벽과 계단 축의 교점에서 필요한 구간에만 불규칙한 돌단을 배치한다. 1장의 수레터와 8장 회차장은 흙 경계의 마스크를 섞어 돌과 흙의 질감 크기를 유지했다. 1장 상류 목교/수레길 석교의 에디터 표기도 실제 그림과 맞췄다. 변경 이전 캠페인 검사는 일반 저장을 거쳐 1~10장 승리, 엔딩 세 컷, 타이틀에 도달했다. 새 베이크에서 다시 실행하고 있다.

### 에디터 왕복에서 발견한 저장 판본 회귀

Tiled 1.11 실제 내보내기에서 1·2장은 좌표 끝자리(예: 9.2와 9.200000000000001)만 달라져도 저장 판본이 바뀌었다. 5·10장은 2.0과 2 같은 표기 차이로 그림 지문이 바뀌었다. 편집 원천 SHA는 원문 그대로 두고, 의미 데이터와 두 지문은 10⁻⁹ 지도 단위와 키 순서로 정규화했다. 열 장과 시험장 모두 편집기 왕복 후 런타임의 좌표·마스크·저장 판본·미술 지문이 일치했다. 새로 구운 11개 지도의 픽셀 지문도 수정 전과 같았다. 재현은 Tiled 실행 파일을 지정한 Python 테스트의 `test_editor_export_matches_every_map`이다.


## 장별 인게임 검수

[열 장의 전체 지도 한눈에 보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/gallery.jpg). 각 전경은 정상 배율의 실제 전투 카메라를 여러 위치로 패닝해 이어 붙였다. 지도 전경에만 HUD를 숨겼다. 움직이는 물과 유닛은 각 조각을 찍은 순간에 따라 조금 다르다. 교전 중 화면과 터치 화면에는 원래 HUD가 있다.

한 장에서 같은 지점을 다섯 번 센 것이 아니다. 첫 저작본에서 원본과 같은 사건 카메라를 조사하고, 흙마당·계단과 출현 위치를 고친 뒤 첫 근접판을 찍었다. 그 결과를 보고 단과 흙의 접합을 재수정한 후 전경과 양방향 접지를 읽었다. 이어서 작은 터치 화면과 실제 진행 중의 전투로 네 번째와 다섯 번째 판독을 했다. 검수 전용 개별 장 진입과 퀘스트 제어 사례는 캠페인 완주 증거와 별도로 보관한다.

| 장 | 기준 화면 → 1차 저작 | 2차 이후의 전체 공간 | 2·3차 같은 지점의 보정 및 반대편 | 4차 터치·일반 저장 재개 | 5차 캠페인 전투·승리 |
|---|---|---|---|---|---|
| 01 | [수레 앞 갈림길과 상·하류 교두](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/01-before.jpg) → [수정 1차](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/01-v1.jpg) | [높은 지름길과 목교·석교를 둘러보는 짧은 성긴 길](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/01-map.jpg) | [초판](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/01-landing-previous.jpg) → [수레터의 흙 경계를 풀과 섞고 석교 난간 앞뒤를 확인](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/01-detail-1.jpg) · [반대쪽](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/01-detail-2.jpg) | [수레길에서 설오 재개](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/01-touch-resumed.jpg) | [수레 사건·생존자·고개 출구](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/01-fight.jpg) · [승리](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/01-outcome.jpg) |
| 02 | [남안 상여길을 덮던 회색 절벽 아래 풍경](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/02-before.jpg) → [수정 1차](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/02-v1.jpg) | [호위 둔치 양쪽 접속과 북쪽 원경 자리를 분리](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/02-map.jpg) | [초판](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/02-landing-previous.jpg) → [돌계단 착지부를 흙으로 연결. 남안의 원경 침범 해소](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/02-detail-1.jpg) · [반대쪽](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/02-detail-2.jpg) | [북안 설오와 남안 상여의 카메라](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/02-touch-resumed.jpg) | [강 건너 비행 적 엄호와 상여 도착](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/02-fight.jpg) · [승리](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/02-outcome.jpg) |
| 03 | [나루 장부와 평평하던 부두](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/03-before.jpg) → [수정 1차](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/03-v1.jpg) | [잔교와 상단 하역로의 분기. 다리 밖은 실제 수면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/03-map.jpg) | [초판](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/03-landing-previous.jpg) → [짐 내리는 흙마당과 잔교 끝의 물 접촉](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/03-detail-1.jpg) · [반대쪽](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/03-detail-2.jpg) | [담허와 나루 계단에 재개](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/03-touch-resumed.jpg) | [장부 회수 후 두 번의 적 행동](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/03-fight.jpg) · [승리](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/03-outcome.jpg) |
| 04 | [문 앞 보호 대상과 두 진입로](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/04-before.jpg) → [수정 1차](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/04-v1.jpg) | [왼쪽 마당과 오른쪽 사격로가 문 앞에서 합류](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/04-map.jpg) | [초판](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/04-landing-previous.jpg) → [문 뒤 흙마당, 호위대가 들어오는 두 경사로](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/04-detail-1.jpg) · [반대쪽](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/04-detail-2.jpg) | [문 앞 보호 역할과 수레 보행](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/04-touch-resumed.jpg) | [마지막 공격까지 문 보호](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/04-fight.jpg) · [승리](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/04-outcome.jpg) |
| 05 | [절벽 위 수로, 수막, 아래 소](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/05-before.jpg) → [수정 1차](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/05-v1.jpg) | [담허의 진과 NW–SE 수막을 가로지르는 설오의 NE 사선](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/05-map.jpg) | [초판](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/05-landing-previous.jpg) → [상류 굽이와 여섯 단 높이의 낙수, 물 건너 의식 진입로](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/05-detail-1.jpg) · [반대쪽](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/05-detail-2.jpg) | [서안 진입 숲과 담허의 이동 공간](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/05-touch-resumed.jpg) | [물길진을 수비해 수막 사이 매듭 파괴](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/05-fight.jpg) · [승리](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/05-outcome.jpg) |
| 06 | [끝이 연결되어 보이던 두 교대](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/06-before.jpg) → [수정 1차](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/06-v1.jpg) | [교각귀 위 끊어진 교대와 부상자를 데리고 가는 하단 도로](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/06-map.jpg) | [초판](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/06-landing-previous.jpg) → [물 없는 교각에서 물결을 제거. 심연 가장자리의 풀 제거](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/06-detail-1.jpg) · [반대쪽](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/06-detail-2.jpg) | [부상자 쪽 선택과 하단길 접지](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/06-touch-resumed.jpg) | [부상자 호송과 교각귀 처치](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/06-fight.jpg) · [승리](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/06-outcome.jpg) |
| 07 | [서로 구분이 약한 주민 마당](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/07-before.jpg) → [수정 1차](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/07-v1.jpg) | [돌담을 낀 세 집의 개별 마당과 위쪽 숲길](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/07-map.jpg) | [초판](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/07-landing-previous.jpg) → [평지까지 이어지던 사다리 줄을 실제 단차로 줄임](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/07-detail-1.jpg) · [반대쪽](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/07-detail-2.jpg) | [윗마당 주민과 담장 갈림](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/07-touch-resumed.jpg) | [세 주민 구출 뒤 적 행동 두 번](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/07-fight.jpg) · [승리](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/07-outcome.jpg) |
| 08 | [상여를 돌릴 공간의 바닥](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/08-before.jpg) → [수정 1차](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/08-v1.jpg) | [서쪽 창고, 양 결박으로 돌아 들어가는 긴 전장](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/08-map.jpg) | [초판](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/08-landing-previous.jpg) → [풀뿐이던 회차장에 짐수레가 닳게 한 흙면 추가](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/08-detail-1.jpg) · [반대쪽](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/08-detail-2.jpg) | [창고 전경과 양 날개 거리](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/08-touch-resumed.jpg) | [양 결박 해제·상여 하강·보스 격파](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/08-fight.jpg) · [승리](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/08-outcome.jpg) |
| 09 | [우물 중앙과 두 받이진](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/09-before.jpg) → [수정 1차](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/09-v1.jpg) | [우물의 원형 공터에서 두 진과 대피로가 갈라짐](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/09-map.jpg) | [초판](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/09-landing-previous.jpg) → [북쪽 돌단을 실제 절벽 폭 안에 배치. 우물 옆 순환](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/09-detail-1.jpg) · [반대쪽](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/09-detail-2.jpg) | [어두운 우물 둘레에서 아군 식별](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/09-touch-resumed.jpg) | [서·동 받이진과 대피](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/09-fight.jpg) · [승리](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/09-outcome.jpg) |
| 10 | [신수 앞 실제 제단과 이동 가능한 뿌리 가장자리](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/10-before.jpg) → [수정 1차](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/10-v1.jpg) | [나무 뿌리와 돌제단 사이 사격 공간, 양익 참배로](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/10-map.jpg) | [초판](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/10-landing-previous.jpg) → [폭 약 12m의 수관, 뿌리 아래 제단과 동쪽 참배 계단](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/10-detail-1.jpg) · [반대쪽](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/10-detail-2.jpg) | [나뭇그늘에서 받이진·아군 식별](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/10-touch-resumed.jpg) | [주박 해제·소단 생존·네 사람 외문 이탈](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/10-fight.jpg) · [승리](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/10-outcome.jpg) |

5장의 [닫힌 수막 연속 프레임](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/05-fall-motion.webp), [열린 진 첫 프레임](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/05-open-1.jpg)과 [다음 프레임](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/05-open-2.jpg)에서 가운데 수막이 갈라진 뒤 양옆 낙수가 계속 흐르는 것을 확인했다. 같은 실제 화살은 수막이 닫히면 피해 0, 열리면 매듭에 피해 80이었다. 2장의 [북쪽 골짜기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/02-detail-2.jpg)와 [패닝 후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/02-valley-pan.jpg), 6장의 [교대와 심연](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/06-detail-1.jpg)과 [패닝 후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/06-valley-pan.jpg)도 비교했다. 원경은 고정된 심연 마스크 안에서 움직였다. 6장의 [실제 Tiled 편집 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/06-editor.jpg)에서 같은 지형·사건·배치 레이어를 열었다.

### 최종 진행과 성능

아래 평면 크기는 지도 픽셀, 연결 수는 계단·경사로 / 교량·잔교의 개수다. 라운드는 같은 일반 새 게임 한 판의 승리 시점이다. 프레임 시간은 고정 Chromium 환경에서 장마다 뷰당 150프레임을 기록한 p95(ms)이며 순서는 기본 / 최대 축소다. 5장의 PC 수치는 추가 측정한 고정 줌 1.65 / 1.19다. 데스크톱 1180×700, 터치 에뮬레이션 844×480, DPR 1이다.

| 장 | 화면상 맵 크기 | 길 | 연결 수 | 장별 제어 사례 | 승리 라운드 | 데스크톱 p95 | 터치 p95 |
|---|---:|---:|---:|---:|---:|---:|---:|
| 1 | 1920 × 1056 | 6 | 2 / 2 | 공개 조작 | 5 | 16.7 / 16.8 | 16.7 / 16.7 |
| 2 | 2432 × 1276 | 9 | 3 / 2 | 9 | 15 | 16.7 / 16.8 | 16.8 / 16.8 |
| 3 | 2432 × 1232 | 6 | 3 / 1 | 6 | 5 | 16.8 / 16.8 | 16.8 / 16.8 |
| 4 | 2368 × 1276 | 6 | 3 / 0 | 5 | 9 | 16.8 / 16.7 | 16.8 / 16.8 |
| 5 | 2496 × 1320 | 12 | 2 / 0 | 14 | 8 | 16.8 / 16.7 | 16.8 / 16.7 |
| 6 | 2688 × 1320 | 6 | 3 / 2 | 8 | 11 | 16.7 / 16.8 | 16.7 / 16.8 |
| 7 | 2432 × 1452 | 7 | 4 / 0 | 11 | 8 | 16.7 / 16.7 | 16.7 / 16.8 |
| 8 | 3456 × 1496 | 7 | 3 / 0 | 11 | 12 | 16.7 / 16.7 | 16.8 / 16.7 |
| 9 | 2304 × 1320 | 6 | 3 / 0 | 8 | 12 | 16.7 / 16.8 | 16.7 / 16.7 |
| 10 | 2624 × 1408 | 11 | 3 / 0 | 11 | 13 | 16.7 / 33.3 | 16.8 / 16.7 |

1장은 공개 조작으로 이동·피격·사건·증원·승리와 일반 재개를 거쳤다. 그 탭에서 2장에 입장한 뒤 10장의 실제 결과 버튼, 엔딩 스틸 세 장, 타이틀까지 진행했다. 2~10장은 원래 엔진의 이동·사격·상호작용·수비·정산을 호출하며 전투 틱을 가속했다. 승리 플래그, 체력, 퀘스트 상태를 직접 쓰지 않았다. 8장은 예고된 상여의 길을 비우는 경로를 사용했다. 실제 유저의 손 조작 시간이나 체감 난도는 측정하지 않았다. [1장 입력 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/normal-01.json) · [2~10장 같은 탭 진행](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/normal-02-10.json) · [10장 타이틀](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/10-title.jpg)

2~10장의 별도 제어 시험은 성공과 실패, 미달 상태를 포함해 83건을 통과했다. 2장 반대편 강둑은 도착으로 인정되지 않았고, 6장은 부상자와 3,097 월드 단위를 호송한 뒤에도 교각귀가 살아 있으면 종료되지 않았다. 10장은 세 사람만 도착하면 승리하지 않았다. 실제 터치 입력은 열 장 모두 원형 패드, 발사, 페이지 새로 열기, 아군 명단·장·발사 횟수 복원까지 통과했다. [사건별 결과](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/mission-cases.json) · [터치와 재개](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/touch-resume.json) · [Tiled 왕복](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/tiled-roundtrip.json)

5장 폭포의 PC p95가 같은 위치에서 기준판 16.8/16.8ms에서 첫 재제작판 33.4/33.4ms로 악화됐다. 원화의 23~29fps 낙수 가닥, 물보라, 고속 입자를 국소 투명 레이어에 30Hz로 합성했다. 카메라 이동과 배우 가림은 매 화면 갱신하고 수막 열림 값이 바뀌면 즉시 다시 합성한다. 같은 경로로 두 번 측정한 최종 p95는 두 번 모두 16.8/16.7ms였다. 10장 최대 축소의 첫 측정은 33.3ms였고 고정 카메라 재측정은 16.7ms였다. 이 값은 한 소프트웨어 렌더 환경의 짧은 표본이다. 물리 스마트폰의 발열·배터리·장시간 프레임은 미측정이다. [낙수 캐시 전후 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/05-veil-comparison.jpg) · [기본 PC 표본](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/desktop-timings.json) · [터치 표본](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/touch-timings.json) · [기준판과 고정 줌 비교](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/act1-remake/paired-timings.json)

### 복원과 재현

원본은 `96ce8185`에 있다. 개별 원천과 옛 제작 파일을 해당 커밋에서 꺼낼 수 있다. 정상 작업은 [제작 SOP](PRODUCTION_SOP.md)의 Tiled 프로젝트에서 시작한다. 다음 명령은 저장소 루트에서 실행한다. 브라우저 검수 주소는 독립 터미널에서 `python -m http.server 8080`으로 연다.

```sh
python topview/authoring/compile.py
python topview/tools/bake-campaign.py
npm run build
python topview/authoring/bake_contract.py
TILED=/path/to/tiled python topview/tests/test_terrain_authoring.py
node --test topview/tests/*.test.mjs
python topview/tests/review_campaign_terrain.py --base http://127.0.0.1:8080/ --overview --out /tmp/honro-art
python topview/tests/campaign_field.py --base http://127.0.0.1:8080/ --missions --out /tmp/honro-cases
python topview/tests/campaign_field.py --base http://127.0.0.1:8080/ --chapters 1 2 3 4 5 6 7 8 9 10 --mobile --out /tmp/honro-touch
python topview/tests/play_chapter.py --base http://127.0.0.1:8080/ --continue-act --out /tmp/honro-normal
python topview/tests/campaign_field.py --base http://127.0.0.1:8080/ --chapters 5 10 --frames --frame-zoom 1.65 --out /tmp/honro-frames
```

증설된 지형도 같은 원천·레지스트리·저장 왕복·베이크 검사 경로를 사용한다. 플레이 검수의 남은 범위는 실기기·다른 전술 표본이다. 8~10장의 어두운 길과 같은 암종이 반복되는 긴 절벽은 이후 미술 피드백에서 먼저 볼 지점이다.

최종 소스 `d8e5624f`에서 정상 빌드, Tiled 포함 Python 21건, Node 51건이 통과했다. 공개 파일 비교와 PC·터치 공개 진입 결과는 [해당 커밋의 Pages 검증](https://github.com/sys8994/honro/actions/runs/46237385899)에 기록된다.

## 독립 P0 · 탑뷰 포격

기준 `5bbd630d`, 1차 복구 `d71fb839`. 발사·도중 피해·정지·본래 조준점·실제 종점·종료 효과를 분리했다. 탑뷰 포격 엔진 번들은 `core.ff9bbcfbd816bb62.mjs`다.

- [x] 네 직업의 액티브 64종과 패시브 20종 분류. 북향 돌격·연쇄 넉백·표적 유도와 분열·진목 이동·착탄 낙뢰·반사·귀환을 수평 XY 동작으로 검증.
- [x] 8방향 × 3세기 × 3환경의 4,608회 발동 종료. 비교 가능한 4,104회의 프리뷰와 최초 충돌 또는 단계 전환 좌표 일치. 8방향 연쇄 넉백 포함 추가 행동 비교 50건, 탑뷰 회귀 검사 51건 통과.
- [x] 실제 5·10장의 일곱 연속 프레임 검수에서 호리병·화살·돌격의 지면 그림자와 잔상, 번개 표적 위치를 대조. 1장 PC·터치 조작, 5장 폭포 봉인과 화호·회풍참 비행 저장 회귀의 검증 범위는 [투사체 규격 및 재현 명령](PROJECTILE_FLIGHT.md) 참조.

남은 표본은 실기기, 통달별 난이도 및 장비 두 개의 모든 조합이다. 비교판에서도 실패한 기존 검사 네 개의 원인은 같은 문서에 기록했다. 지형 편집 원천과 베이크는 기존 지형 마일스톤에 유지한다.

배포 게임 소스 `a33d5da5`는 [공개 실행 기록](https://github.com/sys8994/honro/actions/runs/46244181421)에서 파일 일치, PC·터치 조준/발사 및 장 재개를 통과했다. 이후 검수 커밋은 같은 번들의 8방향 연쇄 넉백과 공개 투사체 이미지·조준 코드 바이트 및 실제 행동 대조를 반복 검사한다.

## 전투 화면과 원근 투영

기준 `481e48ef`. 실제 지형은 DOM 타일, 전투와 배우는 Canvas, 입력과 미니맵은 독립된 등각 카메라 계산을 사용하고 있었다. 아군 턴 재획득과 몸통의 경계, 진목 분류를 먼저 점검한다. 이후 같은 카메라 정의에서 지면 호모그래피, 높이와 역변환, 가시 영역, 효과 및 HUD를 연결한다. 원근 없음·약·중·강에서 같은 위치의 인게임 캡처와 이동 프레임을 얻고, PC·세로·가로에서 줌과 맵 경계, 조준/발사와 가시성을 확인한다. 1장 숲, 2장 교량, 5장 폭포, 6장 고지, 10장 신수 및 다인 전환이 검수 위치다.

**전투 화면 구현 및 검수** · 게임 소스 `b9310d45`. 같은 입력을 처리하는 렌즈를 베이크 지형, 동적 캔버스, 캐릭터 발·머리, 선택, 미니맵, 월드 VFX에 연결했다. 설정의 **화면 → 전장 원근감**은 일반 프로필에 저장된다. 기본값은 중간이고 개발자는 `HonroTopview.perspectiveStrength`에 `off`, `weak`, `medium`, `strong`을 지정해 같은 장면을 대조할 수 있다. 기존 지형 원천 및 XY 전투 엔진을 계승했다.

|인게임 검수 라운드|발견과 조치|재검수 근거|
|---|---|---|
|1 · 1장 숲과 석교|첫 화면에서 기존 미니맵의 단색 수역과 화면 밖 목표 표시만으로는 길을 읽기 어려웠다. 장별 베이크·차단 영역·구조물 캐시를 사용하고 방향표에 현재 목표 이름을 붙였다.|[첫 측정](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/perspective/first-field.jpg) · [세로 수정 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/perspective/mobile.jpg)|
|2 · 2장 상여 호위와 대사|중심 소실점을 고정하자 왼쪽 강가의 대사 인물이 화면 밖 49px에 놓였다. 지도 끝에서 소실점을 이동하고 대화 안전 영역에서 구도를 구한다.|[실제 호위 장면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/perspective/escort.jpg) · 측정 JSON의 entryDialogue|
|3 · 5장 폭포와 투척|첫 투척 연속 프레임에서 지면 보조선까지 활 높이를 상속하는 문제를 발견했다. 보조선·그림자를 지면에, 투척을 손높이에서 착지면으로 보냈다. 낙뢰는 피해자의 머리에 놓는다.|[발사 연속 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/perspective/flight.jpg) · [폭포 패닝](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/perspective/pan-05.mp4)|
|4 · 6장 높은 부두와 가로 터치|앞쪽 연결로와 먼 쪽 암면 사이의 폭 변화, 실제 강가의 엄폐 접점, 좌우 가장자리의 지도 노출을 점검했다. 미니맵에 절벽 및 연결로를 칠하고, 포인터가 눌린 지점을 유지하는 역투영 드래그를 검증했다.|[네 가지 강도](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/perspective/four-strengths.jpg) · [가로 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/perspective/mobile.jpg)|
|5 · 10장 신수·건축물과 아군 교대|큰 수관의 상하 이동량이 달라지므로 옛 원화 사각형을 그대로 쓰면 윤곽 마스크가 어긋난다. 변형된 배우·구조물의 영역과 마스크를 같은 기준으로 계산한다. 수동 패닝 후 Tab·터치 교대 시 줌을 보존했다.|[신수 패닝](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/perspective/pan-10.mp4) · [교대 직후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/perspective/tab.jpg)|
|6 · 3개 화면 비율의 모서리|계산상 역변환은 정확했으나 CSS 컴포지터 좌표에는 일부 구도에서 0.1px가 넘는 오차가 있었다. 동차 행렬의 공통 계수를 보정하고 DOM 실측점을 대조했다.|[48개 고정 구도 측정](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/perspective/measurements.json) · 최대 0.028 CSS px|

같은 줌·카메라에서 앞뒤 동일 길이의 표시 배율 비는 평행 1.00, 약 1.17, 중간 1.38, 강 1.60이다. 중간은 석교의 앞쪽 폭과 신수 뿌리의 움직임을 읽기 쉬웠고, 강에서는 좁은 가로 화면에서 큰 근경이 화면을 더 오래 가렸다. 배경에 구워진 암면과 분리된 신수·수관의 높이 표현에는 차이가 있다.

입력과 전투에서는 데스크톱, 터치 세로 390×844, 가로 844×390에서 1장 실제 이동·평사 명중을 확인했다. 일반 저장 재개는 2·5·8·10장 표본으로 검사했다. 기술 64개 × 방향 8 × 충전 3 × 환경 3, 총 4,608회가 종료됐다. 수치 비교 대상인 4,104회에서 실제 첫 충돌 또는 발동과 예측의 XY 차이는 0이었다. 집중 행동 비교 55건에는 진목 5종의 경로 피해 0, 적법한 설치 및 유효 기간, 축지 1회 사용 제한이 포함된다.

검토 가능한 자료는 위 링크와 [공개판 브라우저 검사](https://github.com/sys8994/honro/actions/runs/46250237814)에 둔다. 모바일 결과는 Chromium 터치·화면 크기·DPR 에뮬레이션이다. 물리 단말의 발열·장시간 프레임 유지 및 iOS Safari는 미측정이다.

**고밀도 화면 추가 라운드** · `c3ed7836`에서 동적 레이어의 고해상도 버퍼에 예산을 적용했다. DPR 2, 1120×720 폭포의 버퍼가 2404×1044에서 1730×752로 줄었다. 같은 경로를 전·후·후·전 순서로 다시 측정한 120프레임씩의 p95는 66.7 / 50.1 / 66.6 / 66.7ms였다. 중앙 프레임 시간의 개선은 반복 표본에서 확인되지 않았다. 지형 베이크·텍스트 해상도는 독립적이며, [암면과 낙수의 같은 위치 확대](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/perspective/waterfall-detail.jpg)에서 접합을 확인했다. 최종 버퍼의 DPR 2 모바일 화면 크기 표본에서 중간 원근 p95는 세로 33.4ms, 가로 16.8ms다. 검수 명령의 고밀도 폭포 옵션은 `field_controls.py --timing --timing-stage 5 --dpr 2`이다.

마지막 조작 재검수에서 마우스를 누른 채 Tab으로 교대하면 행동 취소가 포인터 ID까지 지워 추적이 복귀하지 않는 경우를 재현했다. 행동 입력과 카메라 포인터의 해제를 분리했다. 같은 드래그에서 교대한 뒤 손을 놓는 경우와 수동 팬 뒤 수비하여 다음 동행으로 행동권을 넘기는 경우를 일반 UI에서 확인했다. 두 조작은 공개판 검사에도 포함한다.

Pages가 제외하는 저작 폴더를 런타임 원경이 참조하던 배포 경로를 바로잡았다. 정상 빌드가 계곡 원경을 공개 지형 라이브러리로 무손실 복사하고, 공개판 검사가 원본과 같은 배포 바이트를 확인한다. 독립 패키지에는 같은 원경과 실물 투사체 아틀라스가 들어간다.


**연속 캠페인 재검수** · 공개 런타임 `05f27a88`과 같은 파일로 새 게임에서 시작했다. 1장은 일반 UI로 이동·발사·방어·저장 재개·정산을 거쳤다. 2~10장은 같은 탭과 프로필에서 전투 시간을 가속하고 기존 이동·예측·피해·승패 규칙을 실행했다. 10장 승리 후 엔딩 스틸 3장과 타이틀 복귀, 10개 장의 완료 기록을 확인했다. 재현 명령은 위의 `play_chapter.py --continue-act`다. [장별 라운드와 종료 상태](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/perspective/measurements.json)

첫 재실행에서 5장 수막은 열렸으나 예전 검수기가 평행 카메라 중심 Y=240을 요구해 실제 제한값 295.45에서 중단했다. 검수기를 지도의 낙수 상단과 하단이 모두 화면에 들어오는지 검사하도록 고쳤다. 새 게임부터 재실행한 5장 4라운드의 [첫 프레임](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/perspective/05-open-1.jpg)과 [다음 프레임](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/perspective/05-open-2.jpg)에 갈라진 수막과 노출된 매듭이 보인다.

중간 배포 `03a767d7`의 공개 데스크톱 첫 진입 검사 한 번은 타이틀 대신 ‘다시 시도’가 나타나 중단했다. 해당 실행에서 실패한 네트워크 요청은 특정되지 않았다. 최종 앱 `05f27a88`의 [공개판 검사](https://github.com/sys8994/honro/actions/runs/46251423275)에서는 배포 파일 대조와 PC·터치 입력, 교대, 재개 및 투사체 검사 모두 통과했다.

**원근 설정 후속 수정** · 기본값을 기존 0.23에서 0.06으로 낮췄다. **설정 → 화면**에서 **전장 원근감**을 켜거나 끄고 **원근 강도**를 0~100%로 조정한다. 100%는 렌즈 강도 0.20이고 30%가 기본값이다. 꺼 두는 동안에도 마지막으로 선택한 강도를 기억한다. 위의 강도 비교와 성능 수치는 출시 당시 네 가지 검수 설정에 해당한다.

### 원근 카메라의 맵 경계

기준 `89ea612b`. 2장에서 같은 줌과 미니맵 입력으로 서·중앙·동쪽을 비교했다. 1,120px 데스크톱의 광학 중심이 **0 → 560 → 1,120px**로 움직였다. `a8df92a9`는 세 위치 모두 **560px**로 고정한다. 카메라 이동 범위는 가까운 화면 변 기준으로 계산해 네 모서리까지 볼 수 있게 했다. 투영이 도달하는 먼 쪽 좌우에만 숲바닥과 Tiled에서 읽은 물길·계곡을 이어 붙인다. 미니맵의 시야 윤곽은 플레이 지도와 화면 역투영 영역의 교집합이다.

1. 먼저 기존 공개 소스를 재현해 광학 중심 이동을 확인했다.
2. 광학 중심을 고정한 첫 판에서 아래 모서리 일부가 가려졌다. 가까운 화면 변까지 카메라 중심을 이동할 수 있도록 범위를 고쳤다.
3. 2장의 양쪽 강에서 외곽 물 마스크가 불투명하지 않아 강이 잘렸다. 물 마스크의 알파를 고치고, 기존 베이크가 이미지 가장자리에 남긴 자갈선을 잘라 실제 양안만 연결했다. 물결의 반복 위치를 유지했다.
4. 7장의 서쪽 계곡에 가느다란 접합선이 보였다. 기존 원경과 외곽을 한 절벽 마스크 안에 겹쳐 연결하고 기존 패닝 시차를 적용했다.
5. 2·7·10장과 모바일 2·5장의 중앙·변·모서리를 실제 미니맵으로 이동했다. 세 화면비, 기본·끄기·강한 원근, 최소·중간·최대 줌의 225개 구도 중 120개에 외곽이 나타났다. 모든 역투영 모서리가 렌더링 영역에 있었다. 활 높이 왕복 좌표 최대 오차는 0.000001 CSS px 미만이었다. 1장의 우클릭 이동·Shift 조준과 외곽 이동 거절, 2장의 화자 및 투사체 추적, 10장의 터치 교대를 확인했다. 모바일은 Chromium 에뮬레이션으로 실기기 표본은 없다.

[전후 스크린샷](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/perspective-edges/before-after.jpg) · [2장 연속 패닝](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/perspective-edges/before-after-pan.mp4) · [모바일 세로·가로](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/perspective-edges/touch-corners.jpg) · [좌표와 조작 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/perspective-edges/measurements.json) · [공개판 검사](https://github.com/sys8994/honro/actions/runs/46254977106)
