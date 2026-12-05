# 연목 Full 3D 미술 검수

> ART-5의 미채택 시연 엔트리와 비교 캡처 도구는 [시연 모듈](https://github.com/sys8994/honro/blob/d7370875e8929c6147f3e303da137ccb977ddfe8/topview/src/world3d-art5-preview.mjs)과 [캡처 도구](https://github.com/sys8994/honro/blob/d7370875e8929c6147f3e303da137ccb977ddfe8/experiments/world-3d/art-review/art5.py)에서 조회할 수 있다. 채택된 석등과 기예 발광 원천은 현재 Full 3D 런타임에 있다.

2026-11-30 KST · `codex/world-3d-art`

## ART-SKY-Q · 갈라지는 산릉과 숲 수관

2026-12-02 KST. [실행 정본 §9](WORLD_3D_SKYLINE_PLAN.ko.md#9-art-sky-q--산릉-조형-선행-산림-수관-재질-및-저비용-입체감-2026-12-02)의 Q-A→Q-B→Q-C를 `work/art-sky-1-20261202`에서 진행했다. [SKY-2·Q-A·최종 비교 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/art-sky-q-evidence.jpg)

- **Q-A** `125964e8f`. 고도와 양쪽 사면 폭이 다른 주능선과 지능선으로 중경을 만들었다. 주봉·안부의 높낮이와 가지 사이 골이 읽히도록 봉우리 주변 거리 행을 조정했다. 초원경은 노출 암봉에만 더 날카로운 윤곽을 남기고 사면의 골과 이어지게 했다.
- **Q-B** `0a8c909b9`. 기존 [혼로 ART-Q2 소나무 수관 GLB](../../../topview/assets/world3d/props/pine-canopy-q2.glb)의 실제 삼각형과 알파를 위에서 투영했다. 활엽 수관을 섞은 24m 타일에 시드 `72166`으로 86개 수관을 놓았다. 512² 알베도·coverage는 sRGB, 512² 높이 유래 노멀·AO는 선형으로 저장했다. 두 WebP는 합계 347,832바이트이며 NumPy 2.4.4, Pillow 12.2.0, libwebp 1.6.0에서 재베이크 SHA-256이 일치했다. `python topview/tools/bake-forest-canopy.py`로 재현한다. 혼로 수관의 파생 자산이며 주광 방향과 시간대 색은 기존 런타임에서 적용한다. 중경 숲 영역만 최대 두 텍스처를 더 읽으며 초원경은 같은 베이크를 기존 사면 아틀라스에 반영한다. [베이크 소스](../../../topview/tools/bake-forest-canopy.py) · [원거리 숲 표면 참고](https://diglib.eg.org/items/9de7c594-877a-4d97-a2e0-bcab5acb10bf)
- **Q-C** `2bc017c9c`. Q-B 뒤에도 가까운 능선의 윤곽이 매끈하게 남아, 21–58m 중경의 숲 사면에 36삼각형 수관 군집을 제한적으로 앉혔다. 연목 11개, 5장 25개, 8장 23개를 확인했다. 군집은 렌더 전용이며 암릉과 물길, 전장 주변의 조작 공간을 비웠다.
- **검수·비용** 연목의 같은 후방 구도에서 단계별 형태, 낮·황혼·밤, 360° 회전, 5장 능선을 확인했다. 8장 35인 후방, Radeon 780M/ANGLE D3D11, 1050×527, DPR 1, 그림자 캐스터 끔에서 60프레임씩 비교했다. SKY-2→Q의 드로는 235→238, 삼각형은 509,199→512,075, 프레임 간격 p95는 18.6→18.2ms였다. 모바일 실기와 장시간 성능은 미측정이다. 가까운 일부 모서리의 기존 지면 색 전이는 남아 있다.

운영 통합 커밋 `72cd69546`의 Pages 배포가 성공했다. 공개 주소의 진입점·렌더러·수관 자산 8개가 커밋과 바이트 단위로 일치했다. 운영 연목에서 새 프로필로 입장해 경계 밖 포격 시점, 실제 발사·투사체 동행, 예상점과 첫 탄착의 일치를 확인했다. 통합 전 연목 저장으로도 기존 저장 키와 미니맵 설정을 유지한 채 재개했다. [운영판](https://sys8994.github.io/honro/) · [Pages 배포](https://github.com/sys8994/honro/actions/runs/46808353232) · [Linux 표준 빌드·카메라 회귀 검사](https://github.com/sys8994/honro/actions/runs/46807582769)

[독립 테스트판](https://button-rivers-prizes-plot.trycloudflare.com/)

## ART-SKY-2 · 연목의 산자락과 시간대 색채

2026-12-02 KST. 원격 master `dfa6dfc89`의 [실행 정본 §5·§8](WORLD_3D_SKYLINE_PLAN.ko.md)에 따라 기존 `work/art-sky-1-20261202`에서 진행했다. 카메라 패치는 `159c0857b`, 산세·색채 구현은 `70408cfb2`, 접합부 보정은 `c52434e2c`다.

- **산세와 질감** 지리산의 긴 숲 능선과 깊은 골, 내장산의 굽은 산자락, 설악의 국소 화강암을 형태 참고로 삼았다. 인왕제색도의 큰 먹면과 안개, 정양사도와 심사정 산수도의 암산·토산 대비를 세 개의 독립적인 방위 윤곽과 1024×384 사면 아틀라스로 옮겼다. 사면의 주름 방향, 화강암 노출, 숲 덩어리, 계곡 연무를 분리해 하나의 배경 드로에서 합성한다. 텍스처와 조형 데이터는 혼로용 원본이다. [지리산](https://iucngreenlist.org/sites/Jirisan-National-Park/) · [내장산](https://english.visitkorea.or.kr/svc/whereToGo/locIntrdn/rgnContentsView.do?vcontsId=74158) · [설악산 울산바위](https://english.visitkorea.or.kr/svc/contents/contentsView.do?vcontsId=110952) · [인왕제색도](https://www.museum.go.kr/ENG/contents/E0401000000.do?relicRecommendId=1818797&schM=view) · [정양사도](https://www.museum.go.kr/MUSEUM/contents/M0501000000.do?relicRecommendId=16845&schM=view) · [심사정 산수도](https://www.museum.go.kr/MUSEUM/contents/M0501000000.do?relicRecommendId=450617&schM=view)
- **시간대** 새벽은 회청과 바랜 여명, 낮은 회녹 산과 잿빛 하늘, 오후는 남은 온기, 황혼은 먹보라와 서쪽의 녹슨 주홍, 밤은 먹청과 계곡의 녹청 연무로 연결했다. 기존 시간·주광 방향·전투 안개 거리의 키를 사용하며, 연목 계열의 하늘·광원색·안개색을 같은 키에서 보간한다.
- **외곽** `world3d-horizon.mjs`가 패킷의 지표·절벽·물과 하안의 경계 높이를 샘플링한다. 포격 시점에서 경계 너머 산자락과 골이 서로 다른 깊이로 움직인다. 접합부는 기존 숲바닥 텍스처를 공유하고, 산자락은 사면·암릉과 거리별 안개로 이어진다. 외곽은 렌더 전용 그룹이다. 전술 맵 패킷, 충돌과 전투 소스의 차이가 비어 있음을 확인했다. 가까운 포격 시점에서는 일부 모서리의 기존 지면 높이와 색 전이가 보인다.
- **플레이 검수** 공개 테스트판의 실제 연목 전장에서 발점 `(0.85, 0.45, 3.00)m`의 카메라가 최대 거리에서 `(-6.45, -3.00, 5.80)m`로 나갔다. 세로 화면과 안·밖·평행 방향, 발사와 투사체 동행을 확인했다. 실제 탄착은 표시 예측과 같은 지점이었다. 연목 낮·황혼·밤·새벽과 5장 고지의 인게임 화면을 남겼다. [인게임 비교](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/art-sky-2-evidence.jpg)
- **렌더 비용** 8장 35인 후방, Radeon 780M/ANGLE D3D11, 1050×527, DPR 1, 그림자 캐스터 끔에서 60프레임씩 비교했다. 드로 231→235, 삼각형 500,431→509,199, 프레임 간격 p50 16.7→16.7ms, p95 16.8→16.8ms였다. 모바일 실기와 전 장 순회는 미검수다.
- **인계** 기존 임시 HTTPS 주소와 테스트 저장 네임스페이스를 재사용했다. 통합은 `topview/src/world3d-{view,sky,sky-art,horizon,look,light}.mjs`와 Full 3D 배경 CSS 경로에 한정된다. [독립 테스트판](https://button-rivers-prizes-plot.trycloudflare.com/) · [표준 빌드와 카메라 회귀 검사](https://github.com/sys8994/honro/actions/runs/46793838970)

## ART-SKY-1 · 공용 360° 하늘과 초원경

2026-12-02 KST. 기준은 원격 master `1d2dbb1e5`, 원경 구현은 `48f58d551`이다. 1막 Full 3D 전장과 허공터의 공용 렌더러가 실제 카메라 방향을 읽어 360° 하늘과 세 겹 능선을 그린다. 기존 시간대 룩과 주광을 재사용해 새벽·낮·오후·황혼·밤의 배경색, 해·달, 별, 구름을 전환한다. 5장은 고지 능선 프리셋을 사용한다. 해안·이상 공간의 룩에는 별도 색과 능선 배율이 있고, 동굴 룩에는 천체와 산세가 표시되지 않는다.

- **통합 대상** `topview/src/world3d-sky.mjs`, `world3d-sky-art.mjs`, `world3d-look.mjs`, `world3d-light.mjs`, `world3d-view.mjs`, `topview/style.css`. 원경은 카메라의 기존 투영에서 구한 방향을 쓰고 전장 깊이 뒤에 그린다. Full 3D 호스트에서 기존 배경 이미지를 제거했다. 기존 XY 배경 경로와 전술 맵, 충돌, 조작, 저장 소스는 기준과 같은 Git 객체다.
- **미술 원본** `world3d-sky-art.mjs`에 방위별 봉우리·안부·어깨의 원본을 두었다. 능선 세 줄을 순환 보간하고 별·구름 텍스처를 고정 시드로 만든다. 인왕제색도의 넓은 암면과 안개에 잠긴 산허리를 형태 참고로 삼았다. 혼로용으로 작성한 데이터이며 런타임 외부 미술 자산은 없다. [국립중앙박물관 인왕제색도](https://www.museum.go.kr/ENG/contents/E0401000000.do?relicRecommendId=1818797&schM=view)
- **확인** 연목과 5장의 전술·후방 시점, 연목 360° 회전 및 실제 Ctrl+드래그·조준·발사, 5장 세로 화면의 고각·저각, 네 시간대 화면을 확인했다. WebGL 표본에서 이동에 따른 배경 픽셀 변화 0, 360° 이음새 최대 1단계 색차, 구름 정지·이동, 릴리스 시 원경 GPU 자원 해제를 확인했다. [전후·시간대 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/art-sky-1-evidence.jpg)
- **비용** 연목 황혼 후방 1050×527, Radeon 780M/ANGLE D3D11 표본에서 컬러 드로 17→18, 삼각형 61,872→61,873, 30프레임 간격 p95 18.2→18.1ms였다. 한 구도의 짧은 비교이며 모바일 실기 성능은 미측정이다.
- **인계** `work/art-sky-1-20261202`의 실행판을 운영 Pages와 분리된 HTTPS 주소와 저장 네임스페이스에서 열었다. 주소는 검수용 PC에서 임시로 제공한다. 연목 1라운드(15:30)·8라운드(17:00) 및 밤 룩의 허공터 진입을 확인했다. 실제 플레이 지형의 끝과 중경 접합은 ART-SKY-2의 범위다. [독립 테스트판](https://button-rivers-prizes-plot.trycloudflare.com/) · [표준 빌드 기록](https://github.com/sys8994/honro/actions/runs/46768771138)

## ART-A1 · 1막 환경 자산 라이브러리

2026-12-01 KST · `codex/world-3d-act1-assets`. 제작 기준은 메인 `245940c93`의 [1막 정본](https://github.com/sys8994/honro/blob/245940c937c62f3cb3c0b783a381595fb0ad48f5/game/docs/topview/WORLD_3D_ACT1_ASSET_PLAN.ko.md)과 미술 `77f4a8b8e`의 §9다. 우선 제작군과 서사 소품은 `0e12e031e`, 자연물과 검토판은 `69c3ae3e9`부터 제공했다. **A01–A14 전체**를 연결로 외형 4종, 배치 GLB 32개, 공유 수피 WebP 1장으로 제공한다. 배치 크기·원점·부품과 소켓은 [자산 카탈로그](ACT1_3D_ASSET_CATALOG.ko.md)에 있다.

독립 조형은 제작 원형 기준 20개다. 장승의 몸체와 얼굴, 판석·고사목, 상여 채와 차체, 결박목과 천, 정상·파손 잔교의 같은 제작 원형은 각각 한 번만 셌다. 돌탑·소형 제단·화물 묶음은 공유 돌과 소품의 조합이다. 소나무와 Q2 바위 원본, Rock 01의 PBR, 기존 수피와 목교·산문의 목재·석재 아틀라스를 재사용했다. 세 스크립트에서 GLB와 수피 33개 파일 약 3.5MiB를 바이트 단위로 재현했다.

실제 연목의 기본·먼 줌에서 산길, 나루·하역, 피란문, 운구와 의식터 조합을 봤다. 익명 비교에서 석판이 드러나는 계단과 눈·코·입이 읽히는 장승을 채택했다. 자연 산길 1차안에서는 암면이 칼날처럼 보여, 두 곳만 남기고 높이를 최대 .046m까지 낮췄다. 재검수에서도 폭 1.475m의 연목 비탈은 기존 ART-Q2의 흙 접점이 조금 더 부드러웠다. 연목 기본은 유지하고 새 자연형은 폭이 다른 맵에서 직접 선택할 후보로 제공한다. 낮은 회전에서 보인 창고 지붕 옆 틈에는 판재를 덧댔다. 경사로의 큰 직선 윤곽, 개울의 선명한 둑, 장승 몸체의 단순한 결은 남는다. [경사·계단 전후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/act1-assets/evidence/connectors.jpg) · [숲길·장승](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/act1-assets/evidence/upland.jpg) · [나루·피란문](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/act1-assets/evidence/settlement.jpg) · [당목·운구·의식](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/act1-assets/evidence/narrative.jpg)

최신 메인의 M3.3 연목 `3c3ce7d9597b388e`도 별도로 불러와 M3.2의 실제 회전 카메라로 28° 시점을 점검했다. 경사·계단·당목·건물의 접지와 후면을 봤고 일부 방향에서는 기존 소나무가 낮은 계단 입구를 가린다. 연목 우클릭 보행에서는 옛 초소 계단의 목표 오차가 2.35 지도 단위였고 산문 비탈에서 기존 승리 조건이 발동했다. 기존 지형 검사와 복수·비평면 경사로 표본을 포함한 관련 Node 검사 5건을 통과했다. [M3.3 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/act1-assets/evidence/hybrid.jpg) · [구도·보행·검수 원자료](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/act1-assets/evidence/views.json)

Radeon 780M·ANGLE D3D11, WebGL 1180×637, 기본 줌 1.70·오후에서 당목과 의식 소품이 함께 보이는 장면만 4초씩 대조했다. 컬러 패스는 23→43드로, 83,041→94,270삼각형, 관측 텍스처는 32→41장이다. 프레임 간격 p50/p95는 양쪽 모두 17.7/18.2ms였다. 단일 표본이며 다수 당목·건물 배치 및 모바일은 미측정이다. A01의 대표 비탈·계단은 컬러 패스에서 각각 63·357삼각형과 1드로를 더하고 샘플을 기존 재질에서 가져와 FPS를 별도로 재지 않았다.

작업 중 메인에 반영된 `4a09ad4c5`의 4–10장 상세안까지 대조했다. 4장 피란문의 기단 사이를 4.05m로 넓히고 9·10장 공유 우물을 마른 색으로 맞췄다. 메인 두 버전의 실제 연목 고도 패킷은 같은 Git 객체다. MAP-3/M4에서 카탈로그 ID를 새 장 등록부에 매핑하고 실제 폭·엄폐·상판·낮은 시점 가림을 확인한다. M3.5는 공유 재질과 반복 모델의 기존 인스턴싱을 재사용할 수 있다. 상여·결박·피란문은 소켓을 인계하며 실제 호송·파괴·개폐·기예·저장은 메인이 소유한다. 1–10장 원본·패킷·전투·저장·운영 파일의 Git 객체를 보존했다. 이번 결과는 독립 검토판과 자산 라이브러리다. [후반 맵 상세안](https://github.com/sys8994/honro/blob/4a09ad4c549010606c4801980af388d67c3135e4/game/docs/topview/map-design/ACT1_04_10_MAP2_DETAIL.ko.md)

## ART-Q2 · 자연 소재와 연결로 마감

기준은 `01a41a998`의 ART-Q 연목이며 ART-Q2 명세 §8과 [비용 위험 기반 SOP](WORLD_3D_PRODUCTION_SOP.ko.md#성능-검수는-비용-위험에-비례한다-2026-11-30-사용자-결정)를 적용했다. 최종 시각 런타임은 `916850e4a8db392d4f923ae446f6fdc039ee0272`다.

| 영역 | 채택한 마감 |
| --- | --- |
| 소나무 | 492삼각형의 수관과 알파 마스크, 원래 뿌리·줄기·가지·배치를 유지했다. 512×128 수관 아틀라스를 회녹색 중심으로 조정했다. 첫 안의 차가운 녹색에 기준 올리브색을 약 45% 되섞고 끝의 따뜻한 색을 남겼다. 기존 껍질 맵에서 밑동의 회갈색과 가지의 적갈색을 구분했다. [국립생물자원관 소나무](https://www.nibr.go.kr/aiibook/access/ecatalogt.jsp?Dir=316&callmode=admin&catimage=&eclang=ko&start=186&um=s) |
| 바위 | 주요 절리를 남기고 능선과 어깨에 얕고 불규칙한 전이면을 배분했다. 첫 안의 넓은 검은 홈은 얕은 볼록면으로 바꾸고 정상의 뾰족한 모서리를 낮췄다. 101→129삼각형(+27.7%), 1프리미티브다. 기존 512px Rock 01의 Base Color, OpenGL Normal(.56), Roughness를 절벽과 공유한다. 색은 sRGB, 나머지 채널은 선형이다. Rock 01은 CC0의 풍화 암석 스캔이며 제공처가 암종을 특정하지 않는다. [Poly Haven Rock 01](https://polyhaven.com/a/rock_01) · [CC0와 원본 이력](../../../experiments/world-3d/m15b-local/materials/sources.json) |
| 숲길·암벽·계류 | 숲바닥은 탁한 회녹색, 다져진 길은 따뜻한 회갈색, 암면은 청회색으로 나눴다. 기존 타일의 스캔·이끼·젖은 자갈을 유지하고 하안과 수면의 채도를 낮췄다. 물의 흐름과 수심 원본은 유지했다. |
| 경사·계단 | 산문 돌비탈에 연속된 흙길과 양 어깨의 불규칙한 노출 암반, 옛 초소 계단에 서로 다른 석판 색과 줄눈, 낮은 이끼·흙 어깨를 적용했다. 암반 절개형 경사를 별도로 확인할 수 있다. 세 외형은 기존 발 디딜 면과 양단 높이 위에서만 보간했고 기존 보행·조준·가림 메시를 그대로 쓴다. [국립공원공단의 산길과 돌계단](https://www.knps.or.kr/front/portal/visit/visitCourseGuide.do?parkId=120400&vcursId=120400V006) |

### 검수와 재현

같은 오후의 13개 구도를 직행 캡처로 맞췄다. 첫 익명 비교에서 바위, 숲길과 목교, 돌계단은 보완안을 선택했다. 차가운 솔잎과 회색으로 끊겨 보이는 경사는 수정했다. 두 구도만 다시 익명으로 비교해 솔잎의 보정안을 택했고, 경사는 기존안처럼 중심과 양단의 흙색이 이어지도록 한 차례 더 손봤다. 확대에서 바위 앞면에 큰 어두운 면이 남고, 먼 줌에서는 계단 아래 단차가 그늘에 일부 묻힌다. [소나무와 바위](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/artq2/pine-rock.jpg) · [숲길과 계류](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/artq2/forest-and-creek.jpg) · [경사와 계단](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/artq2/connectors.jpg) · [암반형 비교](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/artq2/rock-ramp-variant.jpg) · [일치한 카메라와 렌더 통계](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/artq2/matched-views.json)

먼 줌 목교의 같은 구도에서 32드로와 텍스처 34장은 같았고, 컬러 패스는 94,108→96,552삼각형이었다. 증가분은 표시 연결로 1,968삼각형과 바위 17개의 476삼각형이다. 새 바위 샘플 비용만 Radeon 780M·D3D11, WebGL 1180×637, 7인 장면에서 각 5초씩 한 번 비교했다. Base Color 단독과 세 채널의 프레임 p95는 모두 16.8ms, GPU p95는 1.853→1.791ms였다. 단일 표본의 차이로 성능 향상을 판단하지 않는다. 실측은 `644ed955e`에서 진행했고 마지막 경사 색조 보정은 기존 드로·삼각형·채널을 유지해 재측정하지 않았다. 전수 FPS 및 모바일 실기는 이번 검수에서 생략했다. [PBR 원자료](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/artq2/pbr-cost.json.gz)

실제 우클릭 보행에서 옛 초소 계단의 목표 오차는 2.35 지도 단위였고, 산문 돌비탈에서는 기존 승리 조건이 발동했다. 형태·지형·충돌 관련 19건과 최종 경사 보정 관련 검사를 통과했다. 1막 지도 원본, 연목의 충돌 삼각형 3,559개, 전투·저장·운영 소스와 ART-Q 원본 GLB의 Git 객체가 기준과 같다. Q2 GLB 두 파일은 분리된 폴더에서 바이트 단위로 재현했다. [보행 확인](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/artq2/grades.json) · [해시와 알파 마스크 검증](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/artq2/preservation.json)

`topview/world3d.html`은 ART-Q2를 표시한다. `?artq2=0`으로 ART-Q, `?artq2Ramp=rock`으로 암반 절개형 경사를 본다. `?artq2RockPbr=0`은 Q2 바위에서 추가 Normal과 Roughness만 끈다. 두 GLB는 `python -X utf8 experiments/world-3d/art-review/prepare-q-props.py --q2`로 재현한다. 직행 캡처는 `review.py --views pine-close pine pine-far rock-close rock rock-far entry bridge-far cliff cliff-far ramp ramp-far shrine`를 사용했다.

다른 물길·통로에 맞는 실제 굴곡과 폭, 절벽의 옹벽 같은 큰 골격은 지도 설계에 남는다. 이번 연결로 외형은 연목의 기존 폭과 발 디딜 면 안에서 재사용할 수 있다.

### §8.4 최종 접합부 보완 · 2026-12-01 KST

기준은 `ec6a46cc2`, 표시 구현은 `9a6cb9b31438c2b2c343a8876e081fe645eb3926`이다. 산문 돌비탈은 어깨의 폭과 노출 암반을 비대칭으로 다듬고, 하단에서 흙색이 끊기던 재질 혼합값을 비탈과 아랫길 양쪽에 맞췄다. 아랫길의 기존 표시 삼각형 하나를 세 개로 나눠 같은 평면 위에서 보간했다. 옛 초소 계단은 흙에 묻힌 석판 모서리가 디딤판과 수직면에 이어지도록 하고, 상·하단에 비스듬한 흙 경계와 단마다 다른 명암을 적용했다. 기본 줌에서는 흙길 접합과 모서리 차이가 보이고 먼 줌에서는 흙길이 이어진다. 직선형 통로와 큰 암벽 외곽은 여전히 읽히며, 실제 곡률·폭·고도 변경은 이후 맵 설계 범위다. [같은 구도 전후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/artq2/connectors-final.jpg) · [카메라·드로·보행 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/artq2/connectors-final.json)

Radeon 780M·ANGLE D3D11의 같은 오후, WebGL 1180×637, 기본 1.70·먼 1.156에서 비교했다. 각 구도의 드로와 그림자 베이크 삼각형은 같았고 컬러 패스만 2삼각형 늘었다. 재질·텍스처·광원 자산 변경이 없어 기존 PBR 실측을 재사용했다. FPS와 모바일 실기는 이번에 측정하지 않았다. 실제 우클릭 보행에서 계단 목표 오차는 2.35 지도 단위였고 산문에서는 기존 승리 조건이 발동했다. 지형·충돌 관련 검사 15건을 통과했다. 발 디딜 면·조준·가림의 위치 배열과 충돌 3,559면을 담은 연목 패킷이 기준과 같다. 지도·전투·저장 소스와 기존 미술 자산은 같은 Git 객체를 가리킨다.

기존 정적 서버와 Chrome을 사용해 `python -X utf8 experiments/world-3d/art-review/review.py --base http://127.0.0.1:8785/topview/world3d.html --browser <Chrome 실행 파일> --out <출력 폴더> --variant day=look=afternoon --views ramp ramp-far cliff cliff-far`로 직행 캡처한다. 기준 커밋에서도 동일 명령을 실행한다. 희소 체크아웃에는 `experiments/world-3d/m15b-local/bench.py`도 포함한다. 기존 보행 검사는 `topview/tests/world3d_review.py`의 `--hardware --routes --route-family grades`를 사용한다.

### M3.5 통합 인계

원격 메인의 M3.1 인계 `3a35191e8`까지 확인했다. 통합은 메인의 월드 카메라·입력·가림·실제 지형 및 전투 계약 위에 아래 표시부를 연결한다.

| 적용 범위 | 가져갈 자산·모듈과 연결 지점 |
| --- | --- |
| 지형·소품·배우 | `topview/assets/world3d/props/`의 `pine-canopy-q2.glb`, `rock-q2.glb`와 기존 `pine-compact.glb`, `rock.glb`, `structures.glb`, `shrine.glb`를 함께 사용한다. `world3d/materials/`의 CC0 PBR과 `world3d/art3/`의 색상 파생본을 유지한다. 뷰 초기화 때 `terrainArt`와 `objectArt`를 `buildWorldTerrain`, `buildWorldProps`, `loadWorldActors`에 넘긴다. 표시 지형 의존성은 `world3d-materials.mjs`, `world3d-surface-art.mjs`, `world3d-connector-art.mjs`이며 주변 장식과 사당 마감은 `world3d-environment.mjs`, `world3d-artq-shrine.mjs`에서 붙인다. 배우는 `actorFinish` 재질만 적용한다. |
| 조명·석등 | `world3d-light.mjs`의 `worldLight`에 장면·지형·소품 그룹을 연결하고 `world3d-look.mjs`를 통해 기존 스토리 시간을 공급한다. `world3d-artq-light.mjs`의 `bridgeLantern`에 기존 석등 변환에서 계산한 등실과 길쪽 소켓을 준다. 소켓 예시는 `artQPreviewLanternSocket`에 있다. 현재 채택안은 어두울 때만 범위 3.60m의 스폿과 256² 정적 그림자 한 개를 사용한다. |
| 발광 | 등불과 종이 혼령은 `world3d-emission.mjs`의 표시 재질을 재사용한다. 기예는 실제 확정 이벤트에서 `world3d-artq-effects.mjs`의 `createArtQSkillGlow(kind, xyz, xyz2)`에 Z-up 월드 미터의 적중점과 뇌광의 상단점을 준다. 경과 초와 해제는 호출자가 관리한다. `world3d-art5-preview.mjs`의 고정 좌표·샘플 순환·카메라 이동은 시연용이다. [소켓·타이밍 계약](#메인-인계-계약) |

통합 검수는 M3.2 카메라의 기본·먼 줌과 각도 변화에서 배우·조준선·절벽 가림을, M3.3 연속 고도에서 접지·등실 차폐와 표시 삼각형의 실제 지지면 일치를 확인한다. 현재 분할은 평면 쿼드를 전제로 하며 `rampProfile()`은 연목의 첫 경사로 하나만 대상으로 한다. 복수 경사로와 비평면 표면은 별도 검증이 필요하다. 스토리 시계 복원과 낮·밤 전환, 실제 동시 기예의 수명·해제와 층간 빛 누출을 확인한 뒤 통합 비용이 달라진 구도만 Radeon·모바일에서 측정한다. 본 인계의 보행·캡처 범위는 고정 기울기의 독립 연목 검토판이다.

## ART-Q · 연목의 큰 형태, 수변과 광원

기준은 명세 §7이 추가된 `39552966909d39bc1adb3d1240c02efe5c189123`과 그 안의 ART-5 화면이다. 시작 시 확인한 원격 `master`는 `9843946cbba7617187cea70f002bea1fc180ab1b`이다. 종료 전 `244db5a8bbd0ac610f78e064778202c909267e77`까지 확인했다. 추가 변경은 M3 이후 로드맵 문서였다. 실측 렌더 런타임은 `afc978aa311221a8e680270988ec8ea57d3641a9`다. 이후 캡처 진입과 절벽 가림 테스트 표본을 보완했다. 범위는 독립 연목 검토판이다.

### 진단과 제작 순서

기본·먼 줌, 오후·노을·밤으로 장면을 나눴다. 우선 수관과 암반의 큰 형태로 빈 지면과 계단의 방향을 알려 주고, 다음으로 흙·젖은 기슭·수면의 명암과 반사를 조정했다. 마지막으로 시각 요소를 가리지 않는 한 개의 석등 광원과 짧은 기예 표본을 검수했다. 구판의 큰 잎판은 소나무를 활엽수처럼 보이게 했고, 작은 암면이 비슷한 밝기로 반복돼 큰 암체가 약했다. 강바닥과 물결이 파란 띠 안에 묻혔으며, 석등의 바닥 반사는 외곽 배치나 주변 물체의 기울기에 반응하지 않았다.

《인왕제색도》에서 어두운 암체와 여백이 이루는 대비를, 비선대와 천불동에서 물에 닿는 불규칙한 암괴, 물가의 젖은 면과 통행 개구를 참고했다. 성목 소나무의 옆으로 뻗는 가지와 층층 수관을 기준으로 봤다. 목표 게임은 장면 규모에서 몸체·장비·동작 구분을 보인 디아블로 계열이며, 재질과 빛에 다른 역할을 주는 제작 설명을 함께 대조했다. 레퍼런스는 화면 판독에 사용했고 자산은 기존 데이터와 새 파생본으로 제작했다. [정선 《인왕제색도》](https://www.museum.go.kr/MUSEUM/contents/M0502000000.do?relicId=36549667&schM=view&searchId=search) · [비선대와 천불동](https://www.knps.or.kr/front/portal/visit/visitCourseGuide.do?parkId=120400&vcursId=120400V007) · [국립생물자원관 소나무 도감](https://www.nibr.go.kr/aiibook/access/ecatalogt.jsp?Dir=316&callmode=admin&catimage=&eclang=ko&start=186&um=s) · [Blizzard의 재질·조명 제작 설명](https://news.blizzard.com/en-us/article/23964183/peeling-back-the-varnish-the-graphics-of-diablo-iv)

### 채택한 제작 방식

| 영역 | 실제 변경과 보존 경계 |
| --- | --- |
| 소나무 | ART-4에서 남은 불투명 잎판을 제거했다. 기존 뿌리·줄기·굵은 가지에서 발산하는 층과 빈 공간을 기준으로 불규칙한 침엽 묶음을 다시 만들었다. 수관은 1,352삼각형·2프리미티브 → 492삼각형·1프리미티브의 알파 테스트 카드다. 가림·선택에는 기존 숨은 수관을 계속 사용한다. |
| 화강암 | 같은 크기의 작은 면들을 비스듬한 절리, 넓은 암면, 떨어진 작은 암편으로 바꿨다. 첫 안의 넓고 단단한 삼각형은 층이 적고 판처럼 읽혔다. 다음 안은 3.5–8.8cm 범위에서 어깨 턱을 좁게 깎고 두 큰 정상면을 분리했다. 측면은 사각 면 양쪽 삼각형의 노멀을 맞췄다. 174삼각형·6프리미티브 → 101삼각형·1프리미티브이며 기존 CC0 화강암을 재사용한다. |
| 사당 | 카메라에 보이는 뒤쪽 흙벽을 서로 다른 회벽과 목재 하부, 가로 보와 중앙 목재로 나눴다. 얕은 별도 표시 메시를 기존 기단과 처마 안에 둔다. 원래 북측 문과 계단 접점, 기둥·지붕 외곽을 유지했다. |
| 절벽·흙길·계류 | 절벽의 표시 피부만 최대 0.203m 안쪽으로 바꾸고 마루·발치·연결로와 판정 메시를 유지했다. 지나치게 밝고 매끈했던 첫 안에서 화강암 스캔을 더 남기고 절리에서만 넓은 색면이 꺾이도록 했다. 낮고 긴 발치 암편 35개를 기존 배치에 더했다. 물길 단면과 지형 패킷은 고정했고 수심·유향 필드 안에서 얕은 자갈, 물결, 젖은 돌의 밝기를 분리했다. |
| 광원과 빛 | 스토리 시각과 태양 그림자 갱신 정책을 그대로 쓴다. 오후에는 위쪽의 밝은 면과 숲의 그늘을 분리하고, 노을에는 따뜻한 주광과 잔청색 주변광을, 밤에는 푸른 외광과 석등의 짧은 호박색을 둔다. 발광·바닥 반사·무그림자 스폿·정적 그림자 스폿을 같은 위치에서 비교했다. 채택안은 밤의 한 개 스폿, 최대 3.60m, 거리 제곱 감쇠, 256² 정적 그림자다. |
| 기예·배우 | 뇌광에는 불규칙한 백색 핵과 가는 푸른 분기·착점 불티, 화호에는 연결된 아래 열과 높이가 다른 불꽃, 빙호에는 각도가 다른 결정과 지면의 낮은 파편을 썼다. 배우는 기존 리그·모션·치수 그대로이며, 국소광이 기존 스킨과 환경 재질에 전달된다. 효과는 기존 독립 입력에서 재생한다. |

뇌광·화호·빙호의 표현은 자연 번개의 짧은 중심광, 게임 화면에서 밝은 핵과 낮은 보조 효과를 분리하는 사례를 참조했다. 피격, 예고, 판정, 전투 이벤트와 시뮬레이션은 기존 경로다. [NOAA 번개 연속 영상](https://www.weather.gov/safety/lightning-science-slow-motion-flashes) · [Blizzard 전투 VFX 제작 설명](https://news.blizzard.com/en-us/article/23746639/diablo-iv-quarterly-updatedecember-2021)

### 실행 및 재생성

아래 ART-1·2의 정적 파일 준비 절차를 사용한다. Windows에서 한글 경로가 포함된 tar는 `python -X utf8 -m tarfile -e <archive.tar> <directory>`로 풀 수 있다. 생성기에 Pillow, 캡처와 벤치에 Playwright·Chrome, 영상에는 libvpx가 있는 FFmpeg가 필요하다.

- `/topview/world3d.html`의 연목 기본 화면에서 채택 표현을 본다. `artq=0`은 ART-5까지의 표현이다. `look=afternoon`, `look=sunset`, `look=night`로 같은 전장을 비교할 수 있다.
- `look=night&art5=local`로 들어가 **발광 위치 보기**를 누른다. `artqLamp=emissive`, `decal`, `spot`, `shadow`와 `artqFx=legacy`로 후보를 바꾼다. `artqProps=0`, `artqLook=0`, `artqRelief=0`, `artqWater=0`은 관련 표현의 독립 비교에 사용한다.
- `python -X utf8 experiments/world-3d/art-review/prepare-q-props.py`로 소나무와 화강암 파생 GLB를 재생성한다. 기존 편집 원본과 GLB는 보존했고, 등록된 가지 자료와 파생 모형의 조형 입력은 이 Python 원본에서 수정한다.

캡처 스크립트는 새 Playwright 프로필에서 연목 1라운드를 바로 연다. 오프닝·쉼터·모닥불 DOM이 나타나지 않았고, 직접 진입한 입구와 상류 목교의 카메라·줌·배우 수·시간대가 일반 진입 캡처와 같았다. 실제 플레이와 경로·저장 검수는 일반 진입을 유지한다. [직접 진입 검증](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/artq/capture-entry.json)

### 동일 구도·독립 검수

오후의 계단·소나무·목교, 노을의 사당과 석교, 밤의 목교를 기존 게임 카메라에서 맞췄다. 초기 익명 검수에서는 교량의 분리와 침엽 군집·사당의 목재가 읽혔다. 카메라 근처 큰 암체의 큰 삼각형은 판처럼 보였고, 그림자 스폿의 바닥 경계는 직선으로 끊겼다. 암체 어깨와 노멀을 고치고, 광원을 개방된 등실 앞쪽으로 옮겨 조사 범위를 발치·인물 쪽으로 조정했다.

새 검수자는 최종 익명 비교에서 소나무, 사당, 밤의 교량, 화호와 빙호를 선택했다. 낮 목교 구도에서는 ART-5의 잔잔한 암면·수면 값을 근소하게 선호했다. 입구의 설오 실루엣과 조준선은 읽히지만 어두운 옷과 올리브색 지면이 가까운 것은 남았다. 독립 검수는 정지 화면에서 시행했다. [소나무·절벽 전후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/artq/pine-cliff.jpg) · [계류·사당 전후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/artq/river-shrine.jpg) · [입구·밤 전후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/artq/entry-night.jpg) · [익명 검수 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/artq/blind-review.json)

밤에는 발광 단독, 바닥 반사, 무그림자 스폿, 정적 그림자 스폿을 한 구도로 비교했다. 최종 스폿에서 받침과 가까운 난간·설오 소매의 온기가 보였고 강 건너 샘플 영역의 RGB 평균이 같았다. 밝기 변화는 가까운 수신면에 집중됐다. 스폿의 강도와 차폐는 이 석등·교량 구도에서 골랐다. 난간과 배우의 움직임에 따른 모든 차광 조건은 미검증이다. 5초 영상에는 연목 밤에 기본 줌의 뇌광·화호와 줌을 빼는 동안의 빙호를 담았다. 12fps 재생용 캡처다. [광원 후보](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/artq/light-options.jpg) · [수광 픽셀 표본](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/artq/receiver-pixels.json) · [기예 전후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/artq/effect-shapes.jpg) · [전후 영상](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/artq/lantern-motion.webm) · [구도와 판독값](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/artq/matched-views.json)

절벽 피부와 판정면이 다른 구간에서는 넓어진 화호가 초기 진단 위치에서 보이는 면을 스쳤다. 절벽 뒤 표본의 위치를 따로 조정해 최종 기본·먼 줌의 가림을 확인했다. 이후 실제 이벤트에 연결할 때는 충돌면과 후퇴한 표시 피부 사이에서 효과의 실제 형상이 앞으로 튀어나오는지 검수해야 한다. [절벽 가림 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/artq/cliff-occlusion.jpg) · [가림 좌표와 검사](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/artq/occlusion-witness.json)

### 성능

Radeon 780M의 ANGLE D3D11, Ryzen 7 260·32GB·Windows 11·Chrome 158.0.8127.37을 썼다. CSS 1180×760, WebGL 1180×637, DPR 1, 목교 먼 줌 1.156에서 1.8초 예열 뒤 5초씩 세 회차를 비교했다. 48인 항목은 예행에서 카메라 이동에 따라 가시 인원이 달라져 동일 뷰를 고정하고 두 회차씩 다시 쟀다. 시간 값은 회차 통계의 중앙값, 드로·삼각형은 관측 범위다.

| 목교 조건 | FPS 전 → 후 | 프레임 p50/p95 ms 전 → 후 | CPU 갱신·제출 p50/p95 ms 전 → 후 | WebGL GPU p50/p95 ms 전 → 후 | 컬러 드로 전 → 후 | 컬러 삼각형 전 → 후 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 오후 · 실제 7인 | 60.0 → 60.0 | 16.7/16.8 → 16.7/16.8 | 2.1/3.5 → 3.0/4.3 | 1.580/1.718 → 1.615/1.866 | 38 → 32 | 112,779 → 94,108 |
| 오후 · 24인 중 1인 조깅 | 60.0 → 60.0 | 16.7/16.8 → 16.7/16.8 | 2.7/4.3 → 4.0/4.7 | 2.614/4.956 → 2.418/2.972 | 58 → 52 | 201,527 → 182,856 |
| 오후 · 48인 전원 조깅, 고정 뷰 | 60.0 → 60.0 | 16.7/16.8 → 16.7/16.8 | 3.30/4.80 → 3.75/5.40 | 2.644/3.601 → 2.691/3.709 | 82 → 76 | 256,199 → 237,528 |
| 밤 · 24인과 독립 발광 표본 | 60.0 → 60.0 | 16.7/16.8 → 16.7/16.8 | 2.9/4.4 → 3.3/5.0 | 2.379/4.047 → 2.607/3.776 | 62–73 → 55–58 | 202,920–203,152 → 184,234–184,694 |

24·48인 부하는 제자리에서 재생하는 골격 클립이다. 낮 24인의 GPU 텍스처 카운터는 52 → 50, 밤 24인은 54 → 53이다. 별도 광원 그림자는 같은 야간 구도의 초기 패스에서 9드로와 61,499삼각형을 더했고 이후 정적 지도를 재사용했다. 광원 강도 변환의 순간 프레임과 실측 VRAM, 복수 스폿·동시 다중 기예, 모바일 실기·발열은 미측정이다. [낮 기준](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/artq/radeon-base-day.json.gz) · [낮 최종](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/artq/radeon-q-day.json.gz) · [48인 고정 기준](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/artq/radeon-base-locked.json.gz) · [48인 고정 최종](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/artq/radeon-q-locked.json.gz) · [밤 기준](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/artq/radeon-base-night.json.gz) · [밤 최종](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/artq/radeon-q-night.json.gz)

같은 ART-Q 자산과 고정 야간 24인에서 바닥 반사만 쓴 안과 정적 그림자 스폿도 각각 두 번 비교했다. 60 FPS·프레임 p95 16.8ms는 같았고 GPU p95는 4.613 → 5.396ms, CPU 갱신·제출 p95는 4.15 → 5.00ms였다. 가까운 목재와 배우에 실제로 빛이 닿는 쪽을 채택했다. [바닥 반사 원자료](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/artq/radeon-q-decal-fixed.json.gz) · [스폿 원자료](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/artq/radeon-q-shadow-fixed.json.gz)

```powershell
$chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
$before = 'http://127.0.0.1:8788/topview/world3d.html'
$after = 'http://127.0.0.1:8785/topview/world3d.html'
$ffmpeg = (Get-Command ffmpeg).Source  # 또는 Playwright에 설치된 ffmpeg
$artQ = 'experiments/world-3d/art-review'
python -X utf8 "$artQ/review.py" --base $after --browser $chrome --out "$env:TEMP/honro-artq-views" --variant 'day=look=afternoon' 'sunset=look=sunset' 'night=look=night' --views entry bridge bridge-far cliff pine-far shrine
python -X utf8 "$artQ/review-q.py" --base $after --baseline $before --browser $chrome --out "$env:TEMP/honro-artq-lamp" --ffmpeg $ffmpeg
python -X utf8 "$artQ/bench-q.py" --base "$($after)?look=afternoon" --browser $chrome --out "$env:TEMP/honro-artq-48" --source-sha afc978aa311221a8e680270988ec8ea57d3641a9 --reps 2 --cases 48-motion
```

기준 SHA의 정적 사본을 8788에, 최종 렌더 SHA를 8785에 놓는다. 고정 카메라 벤치는 기존 Radeon 도구를 호출하고 검수 브라우저의 구도만 잠근다. 희소 체크아웃에서는 `experiments/world-3d/m15b-local`의 벤치와 샘플 파일이 필요하다.

### 보존과 인계

Tiled 1~10장, 연목 지형과 충돌 삼각형 3,559개, 캐릭터 리그·에셋, 기존 소품 GLB, 저장·전투 판정·투사체 구현, 운영 진입과 워크플로의 Git 객체가 기준과 일치했다. 소나무·화강암 파생 GLB 두 파일은 새 폴더에 재생성해 바이트 단위로 대조했다. 조준·탄도·보행·외곽·국소광 관련 Node 검사 24건을 통과했다. [보존 해시](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/artq/source-preservation.json)

실제 조작에서는 키보드·우클릭 이동과 조준, 평사 해제·명중을 확인했다. 발사 세기로 계산한 점과 실제 XYZ 최초 접촉은 모두 `(11.0636, 26.5863, 0.9527)m`였으며 대상 HP는 1이었다. 상류 목교·수레길 석교·옛 초소 계단은 목표 2.35 지도 단위 안으로 이동했고 산문 돌비탈은 기존 승리 조건에 도달했다. [실제 명중 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/artq/native-hit.jpg) · [입력과 XYZ](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/artq/native-play.json) · [연결로](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/artq/route-fixtures.json)

절대 미술 기준에는 차이가 남는다. 실제 산지의 큰 암체와 물이 서로 이어지는 모습에 비해 연목은 평행한 좁은 하안과 톱니형 절벽이 여전히 도랑·옹벽처럼 읽힌다. 큰 바위도 주변 기반암에 이어지는 덩어리감이 부족하다. 이 구간은 물가 단면·노출 암반·보행 여백을 함께 다시 잡아야 할 만큼 조형 문제가 뚜렷하다. 지도나 판정을 바꾸는 제안은 메인과 별도로 다룬다. 설오의 넓은 복식 명암과 체형 실루엣, 교량 난간의 반복도 남은 과제다.

최소 통합 범위는 파생 GLB와 표시 전용 소품·지형·조명 모듈, 3D 뷰의 연결이다. 실제 발광의 이벤트 연결은 ART-5의 소켓·위치·타이밍 계약을 사용한다. 기존 광원·배우·입력의 메인 변경과 함께 검수할 지점은 `world3d-view.mjs`, `world3d-light.mjs`다. 시각 후보는 `artq=0`으로 전체 복원하거나 영역별 플래그로 대조한다.

## ART-5 · 등불, 혼령과 기예 발광

기준은 이 브랜치의 ART-4 인계 `8892f00859022eae2008471127f9af836874a71e`다. 같은 연목 검토판의 카메라와 기존 ART-2 밤·동굴 프로필에서 독립 샘플을 재생한다. 공개 전투 진입에는 발광 모듈을 연결하지 않았다.

### 채택한 표현

| 대상 | 표현 |
| --- | --- |
| 생활 등불 | 기존 교량 석등의 등실 입구 안에 작은 호박색 발광 메시를 두었다. 지붕과 기둥이 깊이 버퍼에서 불씨를 자연스럽게 가린다. 기본·먼 줌에서 불씨와 지면의 접점이 함께 읽히는 경우에만 반사 한 장을 더했다. |
| 혼령 | 기존 등불귀 `lantern.glb`의 종이 재질 사본만 탁한 자주색으로 발광시켰다. 골격·Idle·장식은 기존 에셋을 재사용하고 별도의 광원이나 바닥 반사는 두지 않았다. 검토판에서만 표시 크기를 조정했다. |
| 기예 | 뇌광은 청백색의 짧은 분기선, 화호는 적황색의 흐트러진 불꽃, 빙호는 백청색의 각진 파편으로 읽힌다. 월드 깊이를 검사하는 작은 3D 메시와 발광 감쇠를 사용한다. 섬광의 수명은 각각 0.42초·0.78초·0.62초이며 표현 수치다. |

석등은 연목에 등록된 원본의 기단·지붕·등실을 유지했다. 한국 전통 등기구에서 차광틀과 작은 광원이 나뉘는 구조를 참고했다. [국립중앙박물관 등가](https://www.museum.go.kr/MUSEUM/contents/M0502000000.do?relicId=917&schM=view&searchId=search) · [한국학중앙연구원 괘등](https://encykorea.aks.ac.kr/Article/E0005360)

발광만 켠 안은 불씨가 보이지만 지지면에 온기를 남기지 않았다. 카메라를 향한 빌보드는 광원 주위에 공중의 번짐을 더했으나 등실 입구와 받침의 대비가 약해졌다. 등실과 통행로 쪽의 짧은 지면 반사를 결합한 안을 채택했다. 장면 광원·그림자 패스·화면 전체 효과는 ART-4 설정을 사용한다. 바닥 반사는 표시 지면의 동일 높이 삼각형에서만 그리고 기존 벽·난간·층 경계의 충돌 삼각형까지의 보수적인 거리로 제한한다. 상류 목교 쪽 최대 반경은 0.93m다.

### 미리보기 실행

저장소 루트에서 `python -m http.server 8785 --bind 127.0.0.1`을 실행한다. 희소 체크아웃에서 자산이 빠져 있으면 아래 ART-1·2의 정적 사본 절차를 사용한다. Windows의 `tar.exe`가 한글 파일명을 처리하지 못하면 `python -X utf8 -m tarfile -e <archive.tar> <directory>`로 푼다.

- `/topview/world3d.html?look=night&art5=local`을 열고 연목에 들어가 **발광 위치 보기**를 눌러 석등·등불귀·기예를 본다. 게임의 기존 휠과 드래그로 줌과 위치를 바꾼다.
- `art5=emissive`와 `art5=halo`로 비교안을, `art5=0`으로 ART-4 표현을 본다. `art5Scene=entry&look=cave`는 어두운 입구, `art5Scene=occlusion`은 옛 초소 절벽 뒤 가림 표본이다.
- `art5Sample=thunder`, `fire`, `frost` 중 하나를 고정할 수 있다. 기본 재생은 3.8초마다 다음 표본을 시작한다. 모션 줄이기에서는 발광 자세를 고정한다.

### 메인 인계 계약

| 입력 | 호출자와 미술의 경계 |
| --- | --- |
| 석등 발광 | 기존 소품 변환의 원점·회전·스케일에서 등실 소켓을 제공한다. 표본의 석등 로컬 소켓은 Three Y-up으로 `(0, .871, .106)m`다. 등실 셰이프만 장착하고 원본 지지면·충돌을 그대로 쓴다. 별도 반사는 호출자가 확인한 수신면과 높이·정적 차폐체를 받는다. |
| 혼령 | `spiritPaper(material)`에 기존 종이 재질을 넘겨 반환된 사본만 표시용으로 붙인다. 기존 발점과 리그를 사용한다. 시연의 크기 배율과 고정 시간표는 미리보기 설정이다. |
| 기예 위치 | `skillGlow(kind, xyz, xyz2)`에서 `xyz`는 확정된 적중점·공중 접촉점의 Z-up 월드 미터다. 뇌광의 `xyz2`는 판정이 공급하는 하늘·발사점 쪽 끝점이다. 기존 `lightningBolt`가 상단→하단을 보내면 어댑터에서 순서를 바꾼다. 화살·호리병·진목의 발사 소켓과 비행/접촉 경로는 M2/M3 확정값을 사용한다. |
| 재생 타이밍 | 실제 이벤트를 소유한 렌더러가 중복 없는 확정 이벤트를 받아 age 0으로 시작하고, 표현 수명까지 pause/reduced-motion을 반영해 경과 초를 공급한다. 예상·커서 입력으로 확정 효과를 만들지 않는다. 소멸·전장 교체 시 메시와 복제 재질을 해제한다. |

최소 통합 범위는 `world3d-emission.mjs`의 시각 팩터리와 소켓·이벤트 어댑터다. `world3d-art5-preview.mjs` 및 `world3d-view.mjs`의 미리보기 진입은 검토 전용이다. 실제 전투 이벤트 연결과 통합 검수는 메인에서 별도 작업한다.

### 실제 화면과 성능

렌더 구현 SHA는 `6f6b757e4ca938f7226fd026bbadecc6e06e005d`다. 원격 `master`의 `9843946cbba7617187cea70f002bea1fc180ab1b`까지 확인했다. 실측 소스는 ART-4 기준 및 이 미술 브랜치의 렌더 구현이다.

밤의 교량과 절벽, 동굴 프로필의 연목 입구에서 총 8개 전후 구도를 맞췄다. 같은 카메라 좌표, 기본 줌 1.70·먼 줌 1.156, 배우 수, 라운드, 화면 크기를 사용했다. 입구의 설오 실루엣, 적의 위치, 조준점선과 갈림길이 기존 HUD와 함께 구분된다. 기본 줌에서는 화호의 큰 붉은 면이 두드러지며, 먼 줌에서는 작은 불씨와 혼령의 가느다란 살이 먼저 약해진다. 옛 초소 절벽 뒤 표본은 두 줌에서 모두 화면에 드러나지 않았다. 두 표본의 중심은 카메라 기준 기존 절벽 표면보다 약 0.34m 뒤에 있다. [밤 교량](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/art5/lantern-bridge.jpg) · [국소 효과 후보](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/art5/local-options.jpg) · [화호와 빙호](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/art5/fire-frost.jpg) · [동굴 프로필 입구](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/art5/dark-entry.jpg) · [절벽 가림](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/art5/wall-occlusion.jpg) · [장면·차폐 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/art5/matched-views.json)

5초 좌우 비교 영상에서 뇌광·화호·빙호를 순서대로 재생하고 마지막에 먼 줌으로 이동한다. 이 영상은 브라우저에서 캡처한 12fps 비교물이다. [전후 영상](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/art5/art5-camera-comparison.webm)

Ryzen 7 260 · Radeon 780M · RAM 32GB · Windows 11 · Chrome 158.0.8127.37의 ANGLE D3D11 하드웨어 경로다. 밤 프로필, viewport 1180×760, WebGL 1180×637, DPR 1의 같은 상류 목교 먼 줌이다. 기존 벤치의 1.8초 예열과 5초 세 회차를 적용했다. 시간은 회차별 지표의 중앙값, 드로와 삼각형은 관측 최솟값과 최고값이다.

| 장면 | FPS 전 → 후 | 프레임 p50/p95 ms 전 → 후 | 갱신·제출 CPU p50/p95 ms 전 → 후 | WebGL GPU p50/p95 ms 전 → 후 | 드로 전 → 후 | 삼각형 전 → 후 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 실제 목교 7인 | 56.60 → 56.42 | 17.7/18.2 → 17.7/18.2 | 2.7/4.2 → 3.0/4.1 | 1.964/2.072 → 1.837/1.881 | 38 → 42–53 | 112,779 → 114,172–114,404 |
| 목교 24인 · 1인 조깅 | 56.53 → 56.36 | 17.7/18.2 → 17.7/18.2 | 4.0/5.3 → 4.7/5.5 | 2.766/3.975 → 2.883/3.963 | 58 → 62–73 | 201,527 → 202,920–203,152 |
| 목교 48인 · 전원 조깅 | 56.57 → 56.57 | 17.7/18.2 → 17.7/18.2 | 4.8/6.7 → 6.9/7.8 | 3.281/4.284 → 3.120/4.195 | 82 → 86–97 | 256,199 → 257,592–257,824 |

48인 최대 부하의 CPU p95는 1.1ms 늘었으며 프레임 p95는 18.2ms로 같았다. 24·48인 부하는 고정 위치에서 클립을 재생했다. 발광 샘플은 한 번에 하나의 기예를 재생한다. 국소 셰이더는 색 텍스처 없이 계산하며, 렌더러의 텍스처 수는 목교 36 → 38, 24인 52 → 54, 48인 76 → 78장이다. 그림자용 드로와 갱신 정책은 그대로다. 동시 다중 발광, 실제 이벤트의 통합 지연, 실측 VRAM, 모바일 지속 성능·발열은 미측정이다. [ART-4 벤치 원자료](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/art5/art4-radeon.json.gz) · [ART-5 벤치 원자료](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/art5/art5-radeon.json.gz)

```powershell
$chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
$art4 = 'http://127.0.0.1:8786/topview/world3d.html'
$art5 = 'http://127.0.0.1:8785/topview/world3d.html'
$bench = 'experiments/world-3d/m15b-local/bench.py'
$ffmpeg = (Get-Command ffmpeg -ErrorAction Stop).Source # 또는 Playwright의 ffmpeg 실행 파일 경로
python -X utf8 $bench --base "$($art4)?look=night" --browser $chrome --out "$env:TEMP/honro-art5-before" --source-sha 8892f00859022eae2008471127f9af836874a71e --cases bridge 24-regular 48-motion
python -X utf8 $bench --base "$($art5)?look=night&art5=local&art5Ui=0" --browser $chrome --out "$env:TEMP/honro-art5-after" --source-sha 6f6b757e4ca938f7226fd026bbadecc6e06e005d --cases bridge 24-regular 48-motion
python -X utf8 experiments/world-3d/art-review/art5.py --base $art5 --baseline $art4 --browser $chrome --out "$env:TEMP/honro-art5-views"
python -X utf8 experiments/world-3d/art-review/art5.py --base $art5 --baseline $art4 --browser $chrome --out "$env:TEMP/honro-art5-motion" --scenes bridge --variants local emissive halo before --ffmpeg $ffmpeg
```

ART-4 기준 커밋의 정적 사본을 8786에서, ART-5 트리를 8785에서 실행한다. 이미지와 영상에는 Pillow·Playwright가, 영상 인코딩에는 libvpx가 있는 FFmpeg가 필요하다. 희소 체크아웃에서는 기존 Radeon 벤치 디렉터리도 포함한다.

### 입력·데이터 보존

발광이나 바닥 반사가 조준·이동용 메시 목록에 들어가지 않는다. 카메라 호출 버튼, 휠, 드래그 및 기존 조준 입력에서 라운드와 발사 카운트가 유지됐다. `art5=0`은 모듈 요청 없이 기존 검토판으로 진입한다. 1막 Tiled 원본 전체, 연목 패킷과 M2 충돌 삼각형 3,559개, 에셋, 저장·판정·투사체 코드, 운영 진입과 배포 설정이 기준 커밋과 일치했다. 발광 두 건을 포함한 기존 지형·충돌·탄도·실루엣 검사 21건을 통과했다. [입력 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/art5/controls.json) · [실제 조준 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/art5/native-aim.jpg) · [원본 일치 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/art5/source-preservation.json)

## ART-4 · 수관과 소품의 재질·가독성

기준은 ART-3의 `045d558d920f134024963b82b6f6cb223aebbd8a`다. 원격 `master`의 `4523d9491286587e8a98866c90030c7e24be2b3d`까지 M3 운영 진입, 발사·피격 예고, 연발, 지형 데이터 재시도를 확인했다. 실측은 ART-3이 적용된 독립 미술 브랜치의 동일한 연목을 기준으로 했다. ART-4 런타임은 `21131647c435773e1be93e28e6a430e8e8280f5a`다.

### 소나무 · 메시와 솔잎 카드

기존 소나무 GLB의 뿌리·줄기·가지 1,616삼각형과 일곱 주가지의 끝점을 사용했다. 가지 끝을 따르는 얇고 짧은 다발 사이에 빈 공간을 두고, 회녹색 솔잎을 측면과 끝에만 넣었다. 기존 접지점·크기 제한과 계단 쪽 나무의 폭 제한은 원래 배치에서 가져온다. M2 입력 레이캐스트는 기존 수관 메시를 계속 사용하며 새 수관과 카드는 렌더링과 그림자에 쓰인다.

| 나무 1그루 | 삼각형 | 재질 프리미티브 | 화면 관찰 |
| --- | ---: | ---: | --- |
| 원래 수관 | 3,592 | 2 | 어두운 덩어리가 이어져 가지 끝이 가려지고 바위처럼 보였다. |
| 불투명 메시 | 2,864 | 2 | 층 사이 여백과 가늘어지는 가지가 가장 잘 보였다. 가까운 구도에서 넓고 각진 잎판이 활엽수처럼 읽혔다. |
| 첫 혼합안 | 3,072 | 3 | 솔잎 결이 생겼고 밝은 카드가 밀집된 곳에서 층이 다시 합쳐졌다. |
| 채택한 혼합안 | 2,968 | 3 | 다발당 카드 4장을 2장으로 줄이고 폭·채도를 낮췄다. 가지 사이 여백을 살리면서 끝의 얇은 솔잎을 보강했다. |

두 번째 블라인드 비교에서는 메시안이 가지 사이 공간을 더 선명하게 보였고, 보정한 혼합안은 특히 계단 옆 나무에서 잎 끝이 더 가늘게 읽혔다. 두 안 모두 계단과 하단 진입부가 보였다. 혼합안을 채택했고 기본 줌에서 일부 넓은 잎판이 남는다. 참고한 성목의 수평 가지와 수관 층, 두 잎씩 모이는 잎은 형태 판단에 사용했다. 카드 그림은 생성 스크립트에서 따로 만들었다. [국립생물자원관 소나무](https://www.nibr.go.kr/aiibook/access/ecatalogt.jsp?Dir=316&callmode=admin&catimage=&eclang=ko&start=186&um=s) · [국립수목원 수목생태지](https://www.forest.go.kr/newkfsweb/cmm/fms/BoardFileDown.do?atchFileId=FILE_000000000697334&bbsId=&dwldHistYn=&fileSn=0)

### 바위·건축·교량·배우

화강암은 기존 절리면과 이끼를 살리고 윗면에 밝은 노출면, 발치에 습윤 톤을 분리했다. 사당은 기단 윗면과 흙이 닿는 단, 회청색 기와와 어두운 처마를 구분했다. 산문과 사당 목부는 기존 부재에 마모된 색을 얹었다. 목교는 상판의 보행면과 젖은 하부, 석교는 밝은 판석 윗면과 짙은 교대를 구분했다. 원래 GLB의 외곽·기단·교량 접근로를 사용했다. [국립민속박물관 한국 건축 기단 자료](https://folkency.nfm.go.kr/api/file/download/dictionary/201)

첫 표면 보정은 원거리에서 비교 검수상 동률이었다. 최종안에서 노출 상판과 습윤 접점의 명도차를 키웠다. 설오의 어두운 천과 갈색 멧돼지의 어두운 중간톤에만 작은 명도 보정을 했다. 지붕과 배우의 세부 편차는 원거리보다 기본 줌에서 드러난다.

15:30의 같은 카메라·줌·배우 수로 맞춘 10개 구도에서 비교했다. 버전별 카메라와 장면 수치는 JSON에 남겼다. [소나무와 계단 전후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/art4/pine-before-after.jpg) · [메시와 혼합안 비교](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/art4/canopy-options.jpg) · [바위·사당·교량 전후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/art4/prop-finishes.jpg) · [카메라와 장면 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/art4/matched-views.json)

### Radeon 780M 기준선 대비

Ryzen 7 260 · Radeon 780M · RAM 32GB · Windows 11 · Chrome 158.0.8127.37 일반 창의 ANGLE D3D11 하드웨어 경로다. 기준과 최종 커밋의 정적 사본을 각각 실행했다. 15:30, viewport 1180×760, WebGL 1180×637, DPR 1을 맞췄다. 예열 1.8초 뒤 5초간 세 번 실행한 회차별 통계의 중앙값이다.

| 장면 | FPS 전 → 후 | 프레임 p50/p95 ms 전 → 후 | 갱신·제출 CPU p50/p95 ms 전 → 후 | WebGL GPU p50/p95 ms 전 → 후 | 상시 드로 / 삼각형 전 → 후 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 실제 입구 5인 | 56.55 → 56.42 | 17.7/18.2 → 17.7/18.3 | 2.4/3.1 → 2.6/3.6 | 1.737/1.888 → 1.523/1.548 | 39/153,656 → 40/140,552 |
| 실제 상류 목교 7인 | 56.53 → 56.47 | 17.7/18.2 → 17.7/18.2 | 2.9/4.1 → 3.3/4.4 | 1.911/2.012 → 1.806/1.846 | 37/125,883 → 38/112,779 |
| 목교 24인 · 1인 조깅 | 56.46 → 56.55 | 17.7/18.3 → 17.7/18.2 | 3.9/4.4 → 4.2/5.3 | 2.863/3.974 → 2.322/2.389 | 57/214,631 → 58/201,527 |
| 목교 48인 · 전원 조깅 | 56.42 → 56.49 | 17.7/18.2 → 17.7/18.2 | 6.8/7.5 → 6.8/7.6 | 3.137/4.301 → 3.056/4.258 | 81/269,303 → 82/256,199 |

24·48인 부하는 같은 전장의 고정 위치에서 3D 애니메이션을 재생한다. 다중 AI, 연발, 장시간 성능과 모바일 실기는 미측정이다. WebGL 타이머는 운영체제의 화면 합성 비용을 포함하지 않는다. [ART-3 기준선](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/art4/baseline-gpu.json.gz) · [ART-4 최종](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/art4/final-gpu.json.gz) · [초기 수관 후보 실측](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/art4/pilot-gpu.json.gz)

연목 소나무 21그루에서 프레임당 13,104삼각형을 줄였다. 공유 카드 배치의 알파 테스트 삼각형은 2,184개이며 상시 드로 한 개가 늘었다. 1024² 정적 그림자 갱신은 26드로/109,912삼각형에서 27드로/96,808삼각형으로 바뀌었다. 24인 텍스처는 51장에서 52장으로 늘었다. 아틀라스의 RGBA8 전체 밉맵 추정치는 0.17MiB다. 실제 VRAM과 알파 테스트 픽셀 비용은 미측정이다. [수관 파일 해시와 프리미티브 수](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/art4/pine-assets.json)

### 실제 플레이와 보존

키보드·우클릭 이동과 실제 평사를 확인했다. 해제 시 확정된 세기로 계산한 예측점과 최초 명중점이 모두 `(11.0824, 26.5695, 0.9835)m`였고 대상 HP는 1로 줄었다. 해제 직전 마지막 표시에는 직전 프레임의 충전값이 찍혔다. 최신 M3의 표시·해제 충전 동기화는 이 브랜치 실측과 별개다. 상류 목교·수레길 석교·옛 초소 계단은 목표 2.35 지도 단위 이내에 도달했고, 산문 돌비탈은 이동 도중 기존 승리 조건이 발동했다. 밤 Look Profile에서도 입구·먼 줌을 같은 카메라로 비교했다. HUD와 조준선은 양쪽 화면에서 읽혔고 수관은 어두운 녹색으로 남았다. [실제 발사](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/art4/native-play.json) · [명중 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/art4/native-hit.jpg) · [연결로](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/art4/routes.json) · [밤 전후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/art4/night-before-after.jpg) · [밤 카메라 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/art4/night-views.json)

1막 1~10장 Tiled, 월드 패킷 전체 및 분리된 M2 충돌 삼각형 3,559개, 배우 리그·모션 GLB, ART-1~3 조명·지표 자산, 전투·저장 코드의 기준 해시가 일치했다. 수관 재생성으로 두 GLB가 커밋 파일과 바이트 단위로 일치했다. 수관 외곽과 기존 가림 레이캐스트, 지형·충돌·탄도 관련 Node 검사 19건을 통과했다. [보존 해시](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/art4/source-preservation.json)

### 재현과 통합

소나무의 기존 Blender 원본과 런타임 GLB를 보존했다. 새 수관의 편집 입력은 등록된 가지 좌표와 Python 생성기다. Pillow로 256×128 RGBA 아틀라스를 만들고 메시·혼합안 GLB에 각각 내보낸다. 런타임은 기본 URL에서 ART-4, `?art4=0`에서 ART-3의 소품·배우 표현, `?art4=mesh`와 `?art4=hybrid`에서 수관만 비교한다.

```powershell
python -X utf8 experiments/world-3d/art-review/prepare-pine.py
node --test topview/tests/world3d-object-art.test.mjs
$chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
$entry = 'http://127.0.0.1:8783/topview/world3d.html'
python -X utf8 experiments/world-3d/art-review/review.py --base $entry --browser $chrome --out "$env:TEMP/honro-art4" --variant 'baseline=art4=0' 'mesh=art4=mesh' 'hybrid=art4=hybrid' current --views pine pine-far grove shrine bridge lower entry
python -X utf8 experiments/world-3d/m15b-local/bench.py --base $entry --browser $chrome --out "$env:TEMP/honro-art4-gpu" --source-sha (git rev-parse HEAD) --viewport 1180x760 --dpr 1 --cases entry bridge 24-regular 48-motion
```

실행에는 아래 ART-1·2의 정적 서버 절차를 사용한다. ART-4 비교는 ART-3 커밋과 ART-4 런타임 커밋을 각각 서빙하고 벤치마크의 `--source-sha`를 해당 커밋으로 지정한다. 희소 체크아웃은 필요할 때 `experiments/world-3d/m15b-local`을 추가한다. 수관 생성에는 Pillow, 화면 검수와 벤치마크에는 Playwright와 Chrome이 필요하다.

최신 `master`에 ART-4 런타임만 적용하는 3-way 사전 대조에서 `topview/src/world3d-view.mjs`와 개발용 `review.py`가 겹쳤다. 메인에서 통합할 때 렌더러의 초기화에 `objectArt` 호출과 소품·배우 로더 인수, 통계 필드만 옮기고 M3의 조준 예고·피격 피드백 프레임 순서를 유지한다. 비교 스크립트는 기존 M3 옵션과 ART-4 구도를 함께 연결한다. 통합 후 동일 발사·교량·그림자 검수를 다시 수행할 수 있다.

## ART-3 · 지표, 절벽 발치와 수변

원격 `master`의 `d5cfe25400b621bdb9f1f2d8a26f1719e98f8636`를 미술 브랜치에 통합했다. 통합 커밋 `555575100b75b5ea18e4056c7651ef2d3264277f`을 전후 성능 기준으로 고정했다. M2 렌더러의 실제 좌표·예상 궤적·투사체 갱신·입력은 유지하고 렌더러 호출부에 기존 ART-1·2 조명을 연결했다. 최종 ART-3 표현 코드는 `d77a7f8a0845bbc7cc2f572e9ed3fd40f95c7a10`이다.

통합 직후 실제 키보드·우클릭 이동과 평사 발사를 확인했다. 발사 세기로 다시 계산한 예상점과 최초 명중의 XYZ는 모두 `(11.0952, 26.5632, 0.9959)m`였고 사냥개의 체력이 1로 줄었다. 2라운드의 15:43 조명 보간과 저장 재개를 확인했다. [통합 직후 실제 전투](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/art3/m2-native.json) · [통합 직후 시계](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/art3/m2-clock.json)

### 채택한 환경 표현

| 영역 | 재현 방식 |
| --- | --- |
| 숲바닥·길 | 512px CC0 스캔과 기존 Normal·Roughness를 재사용했다. 저작색 비율은 숲/길/암반 순서로 기존 .56/.52/.46, 균형안 .26/.29/.20, 스캔 우선안 .10/.12/.08을 실제 장면에서 비교했다. 균형안에서 흙길의 온기와 잎·돌의 색 구분이 유지됐다. 같은 월드 좌표의 중간 크기 가중치로 솔잎·낙엽·노출 암반이 모여 보이게 하고 숲과 길의 물리 반복 폭은 약 2.70m와 1.75m로 조정했다. |
| 절벽·계단·경사로 | 원본측 조준·선택용 메시를 유지한 채 절벽의 렌더 메시를 복제해서 내부 면만 움직였다. 상·하단과 계단·경사로·교량 접합 주변을 고정했다. 연속된 렌더 면의 낮은 구간을 완만하게 내밀고 회녹색 암면의 밝기 차를 키웠다. |
| 나무·암석·사당 | 원래 오브젝트의 위치에서 낮은 암편과 풀을 결정론적으로 모았다. 연결로와 교량을 비우고 같은 층 지면에서만 지지점을 고른다. 암편과 풀은 인스턴스 두 배치다. 별도 렌더 그룹이라 이동·조준·배우 선택과 가림 검사의 대상에 들어가지 않는다. |
| 개울·교량 | 기존 수심·흐름·장애물 포말의 필드를 사용한다. 얕은 하상과 둑의 습윤 자갈이 보이는 범위를 늘리고 수심을 따라 어두워지게 했다. 젖은 둑의 반사를 줄였으며 수면이 교량 그림자를 받는다. 수면 경계와 교대·상판의 위치는 그대로다. |

첫 익명 검수에서 흙길 주변과 나무·바위 접지가 나아졌고, 큰 지표 무늬와 밝은 돌조각이 길 가장자리와 배우 다리 윤곽에 겹쳤다. 밝은 재질 블렌딩을 줄이고 돌의 톤을 낮췄다. 두 번째 검수에서는 사당·수레 주변의 큰 재질 군집이 우세했지만, 낮은 발치 조각을 별도로 붙인 형태가 경사로와 원거리 목교에서 인공 테두리로 읽혔다. 이 배치는 철회했고 기존 절벽 면의 낮은 구간을 연속적으로 조정했다. [재질 후보](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/art3/materials-comparison.jpg) · [제외한 발치 시안](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/art3/skirt-rejected.jpg)

설악산 비선대와 천불동의 큰 회색 암면, 각기 다른 폭의 발치와 자갈톱, 바위 틈에서 시작하는 수목 군집을 참고했다. 연목에서는 발치와 흙의 변화가 읽히지만 높이가 일정한 절벽, 양안의 평행한 꺾임과 계단 아래를 가리는 큰 수관은 남았다. Warcraft III의 절제된 장식 밀도, Diablo III의 고정 카메라와 큰 조형, Titan Quest의 길 주변 환경을 참고했다. 기존 전술 공간에서 배우와 갈래길을 한눈에 읽을 수 있도록 장식 밀집 구역 사이에 여백을 둔다. [국립공원공단 금강굴 코스](https://www.knps.or.kr/front/portal/visit/visitCourseGuide.do?parkId=120400&vcursId=120400V006) · [설악산 화강암 지형 연구](https://link.springer.com/article/10.1007/s12371-018-0332-x) · [Warcraft III 환경 미술](https://news.blizzard.com/en-gb/article/24167122/warcraft-iii-reforged-patch-notes-patch-2-0-0) · [Diablo III 아트 강연](https://www.gdcvault.com/play/1015306/The-Art-of-Diablo) · [Titan Quest 공식 화면](https://store.steampowered.com/app/475150/Titan_Quest_Anniversary_Edition/)

### 재생성, 미리보기 및 데이터 보존

별도의 지도 데이터 사본 없이 기존 `yeonmok-world3d.json`의 시각 면과 저작 지도에서 런타임에 같은 결과를 생성한다. 스캔의 출처·라이선스·원본 해시는 기존 CC0 목록을 따른다. [재질 출처](../../../experiments/world-3d/m15b-local/README.ko.md)

```powershell
python -X utf8 experiments/world-3d/art-review/prepare-terrain.py --profile balanced
python -X utf8 experiments/world-3d/art-review/prepare-terrain.py --profile scan
node --test topview/tests/world3d-art.test.mjs topview/tests/world3d-terrain.test.mjs topview/tests/world3d-collision.test.mjs topview/tests/world3d-ballistics.test.mjs
```

`topview/world3d.html`을 기본 화면으로 열고 `?art3=0`으로 기준 표현을 비교한다. `?art3=material`은 지면 후보만 적용하며 `?art3Color=scan`을 덧붙여 두 번째 색 혼합을 볼 수 있다. 기존 `?collision=1`은 M2 실제 판정 형상을 표시한다. 새 테스트는 원본과 렌더링을 바꾼 판의 지면·물·가림 메시 좌표가 일치하고 장식이 결정론적으로 별도 렌더 그룹에 생성되는지 검사한다.

```powershell
$chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
$entry = 'http://127.0.0.1:8773/topview/world3d.html'
python -X utf8 experiments/world-3d/m15b-local/bench.py --base $entry --browser $chrome --out "$env:TEMP/honro-art3-gpu" --source-sha (git rev-parse HEAD) --viewport 1180x760 --dpr 1 --cases entry bridge 24-regular 48-idle 48-motion
python -X utf8 experiments/world-3d/art-review/review.py --base $entry --browser $chrome --out "$env:TEMP/honro-art3-views" --variant 'baseline=art3=0' current --views cliff ramp bridge-far shrine cart
python -X utf8 experiments/world-3d/art-review/play.py --base $entry --browser $chrome --out "$env:TEMP/honro-art3-play" --video
```

같은 SHA의 정적 사본은 아래 ART-1·2의 `git archive` 명령으로 만든다. 기준안 성능은 `555575100`을, 최종안은 `d77a7f8a0`을 각각 서빙해 측정했다. 영상 검수는 기존 M2 발사 검사를 불러오고 Playwright의 FFmpeg를 쓴다.

1막 1~10장 Tiled blob ID와 기존 지도·자산·지형 생성기·엔진·저장·운영 manifest의 Git 트리 ID가 일치했다. `yeonmok-world3d.json` 전체와 분리된 M2 충돌 삼각형 3,559개의 해시도 일치했다. Node의 지형·충돌·탄도·표시 분리 검사 17건이 통과했다. [지도·판정 보존 증거](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/art3/source-preservation.json)

### Radeon 780M 기준선 대비

Ryzen 7 260 · Radeon 780M · 32GB · Windows 11 · Chrome 158.0.8127.37 일반 창의 ANGLE D3D11 하드웨어 경로. 양쪽 모두 viewport 1180×760, WebGL 1180×637, DPR 1, 15:30이다. 예열 1.8초 후 5초×3회의 회차 통계를 중앙값으로 비교했다.

| 장면 | FPS 전 → 후 | 프레임 p50/p95 ms 전 → 후 | 갱신·제출 CPU p50/p95 ms 전 → 후 | WebGL GPU p50/p95 ms 전 → 후 | 상시 드로 / 삼각형 전 → 후 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 실제 입구 5인 | 56.60 → 56.61 | 17.7/18.2 → 17.7/18.2 | 2.3/3.3 → 2.4/3.3 | 1.39/1.42 → 1.54/1.56 | 37/146,915 → 39/153,656 |
| 실제 목교 7인 | 56.55 → 56.46 | 17.7/18.2 → 17.7/18.2 | 2.9/3.9 → 2.8/4.1 | 1.70/1.78 → 1.80/1.88 | 35/119,142 → 37/125,883 |
| 목교 24인 · 1인 조깅 | 56.54 → 56.43 | 17.7/18.2 → 17.7/18.2 | 3.9/5.0 → 3.7/5.1 | 2.09/2.11 → 2.25/2.38 | 55/207,890 → 57/214,631 |
| 목교 48인 · 전원 대기 | 56.51 → 56.54 | 17.7/18.2 → 17.7/18.2 | 5.7/6.8 → 4.9/6.9 | 2.98/4.20 → 2.99/4.09 | 79/262,562 → 81/269,303 |
| 목교 48인 · 전원 조깅 | 56.53 → 56.52 | 17.7/18.2 → 17.7/18.2 | 6.4/7.3 → 6.4/7.4 | 2.96/3.97 → 3.03/4.13 | 79/262,562 → 81/269,303 |

24·48인은 같은 전장의 고정 위치에서 골격 클립을 재생한 부하다. 실제 다중 AI·이동·기예는 미검증이다. 암편 187개와 낮은 풀 225개는 2 드로에 6,741삼각형을 더했다. GPU 텍스처는 24인 기준 50 → 51장이다. 새 512² 낙엽 맵 한 장을 더해 지형 텍스처의 RGBA8 전체 밉맵 추정치가 21.33 → 22.67MiB로 바뀌었다. 타이머는 WebGL 패스를 계측하며 운영체제 합성과 실측 VRAM은 포함하지 않는다. [통합 기준선 원자료](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/art3/m2-gpu-before.json.gz) · [최종 GPU 원자료](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/art3/art3-gpu-after.json.gz)

### 최종 시각·플레이 검수와 남은 작업

15:30의 같은 카메라·줌·배우 수로 11개 전후 구도를 맞췄다. 최종 익명 검수에서는 지표와 절벽 기슭의 연결을 개선으로 봤다. 수목 주변의 흙·마른 풀·작은 돌이 묶여 읽히고, 경사로와 두 교량으로 이어지는 길과 흰 동물의 실루엣을 식별했다. 멀리서는 지표 얼룩이 반복되고 일부 갈색 멧돼지의 배경 대비가 약해졌다. [절벽·계단·경사로](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/art3/cliff-and-ramp.jpg) · [개울과 두 교량](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/art3/bridges.jpg) · [숲길과 사당](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/art3/forest-and-shrine.jpg) · [연목 네 구역](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/art3/whole-field.jpg) · [카메라·라운드 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/art3/matched-cameras.json)

최종판의 실제 이동·조준·평사에서 발사 시점의 예측 및 최초 접촉 좌표 모두 `(11.0407, 26.5985, 0.9109)m`였고 대상 HP는 0이 됐다. 연결로 입구를 고정한 우클릭 테스트에서 목교·석교·계단은 목표 2.35 지도 단위 이내에 도달했고, 산문 돌비탈에서는 이동 중 기존 승리 조건에 도달했다. [플레이 영상](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/art3/yeonmok-art3-play.webm) · [XYZ 실발사](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/art3/live-flight.json) · [연결로 결과](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/art3/routes.json)

실제 2라운드 조명 보간의 프레임 p50/p95는 전후 모두 17.7/18.6ms였다. 보간 중 기준과 최종 모두 그림자 맵을 세 번 갱신했다. 최종의 각 갱신 직후 다음 프레임까지 16.6/17.5/17.6ms였고, 새 장식은 기존 26 드로·109,912삼각형의 그림자 패스에 들어가지 않는다. 2라운드 저장 재개 직후 15:43도 다시 확인했다. 색 맵 7장은 새 폴더에서 재가공해 바이트 일치를 확인했다. [최종 시계와 그림자 프레임](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/art3/art3-clock.json) · [색 맵 재생성 해시](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/art3/color-reproduction.json)

Windows의 390×844 터치 화면에서 목교 먼 줌, 390×673 실제 WebGL 버퍼, 경로와 HUD 가독성을 확인했다. 모바일 기기의 지속 FPS·발열은 미측정이다. [세로 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/art3/portrait.jpg)

절벽 윗선의 각과 경사로 끝, 평행한 양안은 아직 인공적으로 읽힌다. 넓은 너덜 사면·비대칭 자갈 여울·계단 주변 큰 바위턱을 만들려면 가림·엄폐·하천 경계를 함께 검토해야 한다. 이 형상은 메인 세션과 지도 설계 단계에 인계한다. ART-4의 수관·뿌리와 바위·건축의 큰 형태, ART-5의 발광·효과는 후속 범위다.

### 이전 기록 · ART-1·2와 M1.5b 기준

기준 `44dde3e6b51abfaa4a0548f8586a40f8b2ae7877`에서 시행한 조명 검수 기록이다. 위 ART-3 기록이 현재 통합판과 실기 측정 결과다.

## ART-1 · 오후 조명과 접지

최신 M1.5b 연목의 실제 지형·소품·배우·재질에 따뜻한 회황 주광과 회청 하늘광, 중성에 가까운 회녹 지면광을 적용했다. Neutral 톤 매핑과 노출 .99를 채택했다. 원본 주광 2.12/주변광 1.49에서 2.18/1.64로 조정했다. 화면 좌상단의 주광 벡터는 `[-.79,1.02,.10]`이며 월드 공간에서 고정된다. 안개는 채도를 낮춘 회청색으로 먼 지형을 가볍게 분리한다.

한 방향광의 1024² PCF Shadow Map은 수목·건축·바위·절벽 단면이 지면에 드리우는 그림자를 만들며, 고정된 광원 방향에서 깊이 패스를 재사용한다. 배우는 환경에 드리운 그림자를 받고 발점에 기존 접지 음영을 사용한다. 별도 AO 텍스처와 전체 화면 후처리 패스는 추가하지 않았다. 전체 배우를 매 프레임 그림자 패스에 넣는 시안은 24인에서 4.67/6.01ms, 2048² 시안은 4.73/6.14ms였다. 고정 환경 그림자 시안의 24인 GPU 비용은 2.06/2.08ms였다. 이 예비 비교는 3초 단일 표본이며 최종 전후 측정과 구분한다.

첫 익명 검수에서 새 그림자와 따뜻한 길·차가운 암면의 구분이 좋아졌다. 절벽 일부가 검은 띠처럼 뭉치고 목교 옆 물가에 은색 반사가 길게 생겨 주광 방향을 비스듬히 옮기고 주변광을 높였다. 둘째 익명 검수에서는 기단·수목의 접지와 색 분리에서 최종안을 근소 우세로 봤고 네 쌍에서 심각한 퇴행을 관찰하지 않았다. 설오 외곽의 대비는 비슷했고 선택 링과 체력 표시가 식별을 돕는다. 각진 물가, 계단 아래 수관 가림, 다리 상판의 약한 사선 얼룩이 남는다. [단계별 시안](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/art1-screening.jpg) · [절벽과 사당 전후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/art1-terrain.jpg) · [전투 입구와 목교 먼 줌](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/art1-battle.jpg)

자연 참고에서는 어두운 절리와 흐린 회색 암면이 큰 덩어리로 갈리고 숲과 암반이 함께 읽힌다. 연목은 같은 단서를 밝은 면과 차가운 그늘로 강화했다. 일정한 높이의 절벽 단면, 평평한 숲바닥과 각진 하안은 여전히 실제 계곡과 차이가 크다. Diablo III 환경 팀의 고정 시점과 큰 명암으로 통행면을 읽히게 하는 기준을 참고했다. [설악산 화강암 지형 연구 및 사진](https://link.springer.com/article/10.1007/s12371-018-0332-x) · [Diablo III 아트 강연](https://www.gdcvault.com/play/1015306/The-Art-of-Diablo)

## ART-2 · 기존 스토리 시계와 Look Profile

`world3d-look.mjs`는 기존 `HonroTimeOfDay.entry`와 `minutes`를 호출해 시간대 조명의 키를 선택한다. 수치와 조명색은 연속 보간하며, 방향광이 약 0.5° 이동하면 빛 방향과 그림자 카메라를 함께 갱신한다. 모션 줄이기 설정은 기존 라운드 시각을 즉시 표시한다. 동굴의 `clock:false`는 고정 프로필에 연결된다. 3D 조명·안개·원경은 월드에만 적용하고 HUD, 미니맵, 조준과 전술 마크는 기존 합성을 쓴다.

| 프로필 | 본편 적용과 개발용 미리보기 |
| --- | --- |
| 오후 | 연목의 15:30에서 따뜻한 흙길과 회녹 숲을 시작점으로 삼는다. 17:00까지 햇빛이 낮아지고 주변광과 안개의 색이 차분해진다. |
| 대낮 · 노을 | `?look=noon`은 높은 광원과 중성 수광면을, `?look=sunset`은 낮은 햇빛과 긴 그림자를 보여준다. |
| 밤 · 새벽 | `?look=night`은 먹빛 환경에 회청 주변광을 남긴다. `?look=dawn`과 `?look=ember-dawn`은 입사 방향과 연무를 바꾼다. |
| 동굴 · 해안 | `?look=cave`는 차가운 암면·따뜻한 수광면과 고정 안개를 쓴다. `?look=coast`는 더 가까운 회청색 연무를 적용한다. |
| 도성 · 하늘우물 · 무명사 | `?look=palace`, `?look=uncanny`, `?look=temple`은 목재·석재의 온기, 청자색 깊이, 절제된 자주색 환경 후보를 연목에서 확인하는 옵션이다. |

실제 전투의 방어 버튼으로 2라운드에 도달해 15:30→15:43 조명 보간을 관찰했다. 기존 저장 경로로 2라운드를 저장하고 새로고침 후 제목에서 재개했을 때 처음 그려진 화면부터 15:43이었다. 8라운드 17:00의 끝값은 격리한 테스트 상태에서 샘플링했다. 연목의 시간표와 1장 외의 운영 지도는 그대로다. 야간 첫 시안은 길·배우를 묻어 주변광을 올렸고 새벽의 은색 둑 반사는 광원 각도로 줄였다. 야간 먼 줌에서 짙은 옷은 여전히 선택 링을 필요로 한다. 동굴과 다른 지역은 연목의 지형을 사용한 조명 검토로, 해당 막의 지형과 동선 검수는 범위 밖이다. [목교의 프로필 비교](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/art2-looks.jpg) · [기본 줌 HUD·조준선](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/art2-hud.jpg) · [야간 및 새벽 보정](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/art2-revision.jpg) · [저장·복원 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/clock.json)

## Radeon 780M 실기 전후

Ryzen 7 260, Radeon 780M, 32GB, Windows 11, Chrome 158.0.8127.37 일반 창에서 ANGLE D3D11 하드웨어 렌더러와 GPU 합성·래스터를 확인했다. 두 판 모두 1180×760, DPR 1, WebGL 1180×637, 1.8초 예열 후 5초×3회다. 표는 회차 통계의 중앙값이다. 목교는 투영 좌표 (992,308), 1.156×다. M1.5b는 `44dde3e6`, 최종 렌더 코드는 `ecb75359`다.

| 같은 장면 | FPS 전 → 후 | 프레임 p50/p95 ms 전 → 후 | 갱신·제출 CPU p50/p95 ms 전 → 후 | WebGL GPU p50/p95 ms 전 → 후 | 상시 드로 / 삼각형 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 진입 · 실제 5인 | 56.51 → 56.44 | 17.7/18.2 → 17.7/18.3 | 1.7/2.9 → 1.9/2.9 | 1.26/1.35 → 1.27/1.29 | 36 / 146,915 |
| 목교 · 실제 7인 | 56.68 → 56.57 | 17.7/18.2 → 17.7/18.2 | 2.6/3.8 → 2.8/3.8 | 1.47/1.50 → 1.58/1.62 | 34 / 119,142 |
| 목교 · 24인, 1인 조깅 | 56.45 → 56.49 | 17.7/18.2 → 17.7/18.2 | 3.7/4.6 → 3.4/4.6 | 2.76/3.73 → 1.98/2.02 | 54 / 207,890 |
| 목교 · 48인 대기 | 56.37 → 56.45 | 17.7/18.2 → 17.7/18.3 | 4.3/5.3 → 4.3/5.5 | 3.06/4.28 → 3.30/4.38 | 78 / 262,562 |
| 목교 · 48인 조깅 | 56.58 → 56.46 | 17.7/18.2 → 17.7/18.2 | 4.9/5.9 → 5.6/6.7 | 3.12/4.19 → 3.07/4.16 | 78 / 262,562 |

24·48인은 같은 전장에서 배우를 고정 위치에 놓고 조깅·대기를 재생한 리그 부하다. 경로탐색·동시 기예·M2 XYZ 전투 부하는 미측정이다. GPU 시간은 WebGL 타이머 쿼리로 읽었으며 Canvas 2D나 운영체제 창 합성은 포함하지 않는다. 상시 드로와 삼각형 수는 그대로이며, 그림자용 1024² 타깃이 GPU 텍스처 1장을 추가한다. 기준과 시안 사이의 수치 편차는 GPU 최적화 효과로 해석하지 않았다. [M1.5b 전체 원자료](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/radeon-m15b.json.gz) · [ART-1 비용 탐색](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/art1-screening.json.gz) · [최종 Radeon 원자료](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/radeon-final.json.gz)

최종 목교 7인에서 조명·안개를 고정하고 그림자 맵만 켜자 GPU p50/p95가 1.25/1.28ms에서 1.58/1.62ms로 늘었다. 24인 쿼리는 반대 방향의 편차를 보였으며 순차 측정만으로 해당 부하의 순수 그림자 비용을 분리할 수 없었다. 맵 재생성 프레임은 26회 드로와 109,912삼각형을 추가한다. 2라운드 시간 보간 중 그림자 맵을 세 차례 갱신했고 재개 첫 프레임은 해당 시각에서 한 번 만들었다. 그림자 갱신 프레임의 GPU 비용은 별도 분리 계측하지 않았다. [그림자 끄기 비교](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/radeon-shadow-off.json.gz) · [색·그림자만 적용한 ART-1 실측](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/radeon-art1.json.gz) · [드로 카운터](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/shadow-counts.json)

실제 전투에서 이동·카메라 팬·줌·조준·차지·발사와 75 피해를 재검수했다. 영상 없이 계측한 입력→첫 렌더는 이동 17.9, 팬 16.0, 줌 5.1, 조준 18.3, 차지 21.2, 발사 17.9ms였다. 조작 구간은 56.22 FPS와 17.7/18.3ms였으며 입력 계측에는 디스플레이 스캔아웃이 없다. 영상 캡처와 성능 측정은 별도 실행이다. [실제 플레이 영상](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/yeonmok-play.webm) · [명중 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/hit.jpg)

Windows Chrome의 390×844 터치 화면에서 3D 전장에 진입했다. 390×673 렌더 버퍼와 조준·HUD 표시를 확인했다. 모바일 기기 FPS·발열은 미검증이다. [세로 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/portrait.jpg) · [기기와 해상도 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/portrait.json)

## 지도 및 엔진 소스 보존

1막 1~10장 TMJ의 Git blob ID와 지도·생성 패킷·런타임 자산·엔진·시계·저장·배포의 Git 트리 ID가 기준 커밋과 일치한다. 이번 런타임 변경 파일은 조명과 Look 두 모듈, `world3d-view.mjs` 연결부다. Full 3D 지형 검사 7개가 통과했고, 일반 2D 진입점으로도 연목 이동·발사·명중을 확인했다. ART-3~5의 지형 표현·모델·발광은 다음 단계다. [원본 보존 목록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/source-preservation.json) · [2D 진입 검사 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/art-review/evidence/topview-2d-smoke.json)

## 재현과 M2 인계

검토판은 저장소 루트의 정적 서버에서 `/topview/world3d.html`로 연다. 전용 검토판은 기존 `honro-yeonmok-world3d-review-v1` 저장 키를 사용한다. 포트를 달리하면 비교판의 로컬 저장소가 분리된다. 기기 비교용 정적 사본은 아래 명령으로 만든다. Windows에서 기존 패키저가 bake 검증에 막힐 경우 이 사본으로 기준 커밋의 파일을 실행할 수 있다.

```powershell
$archive = Join-Path $env:TEMP 'honro-art-static.tar'
$static = Join-Path $env:TEMP 'honro-art-static'
git archive --format=tar --output=$archive HEAD topview/world3d.html topview/index.html topview/style.css topview/src topview/data topview/assets topview/characters topview/generated web assets/bgm
python -X utf8 -m tarfile --filter data -e $archive $static
python -m http.server 8769 --directory $static
```

같은 Wi-Fi에서 모바일로 열 때는 `--bind <PC의 Wi-Fi IPv4>`를 사용하고 휴대전화에서 `http://<PC의 Wi-Fi IPv4>:8769/topview/world3d.html`을 연다.

```powershell
$chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
$entry = 'http://127.0.0.1:8769/topview/world3d.html'
python -X utf8 experiments/world-3d/m15b-local/bench.py --base $entry --browser $chrome --out "$env:TEMP/honro-art-gpu" --viewport 1180x760 --dpr 1 --source-sha (git rev-parse HEAD)
python -X utf8 experiments/world-3d/art-review/review.py --base $entry --browser $chrome --out "$env:TEMP/honro-art-views" --variant 'baseline=artPass=A' current 'night=look=night'
python -X utf8 experiments/world-3d/art-review/play.py --base $entry --browser $chrome --out "$env:TEMP/honro-art-play"
```

첫 세션부터 동일한 화면 조건을 유지한다. `review.py`와 `play.py`는 기존 Radeon 도구를 가져오며, Python Playwright와 일반 Chrome을 쓴다. `play.py --video`에는 Playwright의 FFmpeg가 필요하다. `artPass=A`는 M1.5b 조명, `B`는 새 조명, `C`는 방향광 그림자, `D`는 접지, `E`는 안개까지 고정해서 비교한다. `artGrade=initial`은 첫 시안, `artShadow=2048`과 `artCasters=all`은 각각 고해상도와 동적 배우까지 투사하는 비용 실험이다. `artCasters=off`로 선택한 조명에서 그림자 맵만 끌 수 있다. 기본 URL은 기존 시간표를 따른다.

작업 중 메인 M2가 `f9cd957b3`에 진입했다. 이 브랜치는 기준 M1.5b의 검토판이다. M2를 통합할 때 `world3d-light.mjs`와 `world3d-look.mjs`를 가져오고, M2의 `world3d-view.mjs`에서 렌더러 생성 뒤 `worldLight(world,renderer,landscape,props)`를 한 번 호출한다. 기존 고정 조명 설정을 옮긴 뒤 M2가 배우·마크·투사체를 갱신하고 나서 `lighting.render(camera,actors,this.marks3d,this,e.b)`를 호출한다. 통계에는 `lighting.stats()`를 더한다. 카메라·가시성·투사체·충돌은 M2 구현을 유지한다. 환경의 정적 그림자 투영 대상이 이동하면 그림자 맵도 갱신해야 한다. 이 브랜치에서 M2 통합판을 실행하지 않았다.

[기획 및 범위](WORLD_3D_ART_PLAN.ko.md) · [제작 SOP](WORLD_3D_PRODUCTION_SOP.ko.md) · [M1.5b 구현 상태](WORLD_3D_STATUS.ko.md)
