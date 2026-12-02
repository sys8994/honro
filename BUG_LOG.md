## 2026-12-02 · CTE1.5 편집 초안과 임시 전투

- 편집 중 지형이 기존 오브젝트의 배치를 무효화하면 해당 ID에 오류를 표시하고 나머지 지도는 계속 렌더링한다. 배치 오류가 있는 JSON 초안도 저장할 수 있다. 실제 전투 진입에는 공통 검증을 통과해야 한다.
- 편집기 전장은 현재 작업본을 임시 세션에서 실행한다. 캠페인 저장과 분리해 검수했다. [CTE1.5 구현 및 검증](game/docs/topview/WORLD_3D_CTE15_EDITOR_STATUS.ko.md)

## 2026-12-02 · CTE1 시험 전장

- 기존 아틀라스 보행에서 별도로 연속 절대고도 원천과 XYZ 지형 패킷을 추가했다. 시험장 공중 소환의 융선 내부 도착은 공통 솔리드 검사에서 거절한다.
- 시험장과 MAP-3의 지형·저장 검증, 확인 범위 및 원격 브랜치 정보는 CTE1 상태 문서에 있다. [CTE1 구현 및 검증 상태](game/docs/topview/WORLD_3D_CTE1_STATUS.ko.md)

## TRAJ-1의 탄도와 조준 부하

Full 3D에 30Hz를 채택했다. 연속 충돌은 실제 XYZ 경계를 먼저 검사한다. 회륜검기·월영참의 중복 형상과 벽 질의, 고정 조준의 버퍼 갱신을 줄였고 MOVE에서의 예측을 차단했다. 60/30Hz 비교, 실제 입력과 저장 검수를 기록했다. [TRAJ-1 보고서](game/docs/topview/WORLD_3D_TRAJ1_RESULTS.ko.md)

## AIM-3D 운영 적용과 휘겸 조준 범위

운영판의 기존 저장 키로 AIM-3D를 연결하고 AI-1의 적 탐색 경로를 보존했다. 휘겸의 검술은 조준 중 실제 부채꼴·원형 범위를 표시한다. 도약기 네 종은 기존 기본각에서 시작하고 선택한 고도각으로 실제 비행을 계산한다. Full 3D 결과 감상 시간은 1배속 기준 약 1.4초다. [운영 조준 지침](game/docs/topview/WORLD_3D_HYBRID_AIM_EXPERIMENT.ko.md#87-휘겸-전-기예-후방-조준-및-검술도약-연출-사용자-추가-승인)

## AIM-3D Q1 시점과 입력

MOVE에서 플레이어 조준 예측을 중단하고 지표에 방위 표식을 표시한다. 새 조작 턴은 화면을 그리기 전에 조준과 발사 카메라 상태를 초기화한다. 후방 조준의 고도각과 기예 사용 조건을 분리하고, 휘겸의 검술·도약·돌격은 실제 캐릭터 모션과 착지를 따라간다. 설정에 전술 추적·투사체 동행과 PC 마우스 직접 조준을 추가했다. [Q1 실행 명세](game/docs/topview/WORLD_3D_HYBRID_AIM_EXPERIMENT.ko.md#8-aim-3d-q1--1차-실플레이-피드백에-따른-후속-개편-2026-12-01)

## AIM-3D 포격 조작 실험

Full 3D의 고정 고도각을 기예별 조절 범위로 확장했다. 공용 XYZ 발사와 가이드에 화면에 표시한 마지막 조준 입력을 전달하고, 기존 공격 감상에 이동·조준 모드와 후방 카메라를 연결했다. 캠페인과 허공터가 같은 입력을 사용하며 실험판 기록은 별도 키에 저장한다. 검수는 대표 전투와 기예를 대상으로 한다. [실험 명세](game/docs/topview/WORLD_3D_HYBRID_AIM_EXPERIMENT.ko.md)

## Full 3D 적 사선 탐색의 행동당 계산량

고정 고도각과 실제 발사 소켓, 중력·선형 항력·바람으로 후보를 역산한다. 먼저 이동하고 실제 정밀 예측은 행동당 다섯 번으로 제한한다. 8장 능선·근거리와 적 대기열의 전후 계측을 남겼다. [AI-1 검수](game/docs/topview/WORLD_3D_AI1_RESULTS.ko.md)

## 8장 들린 상두꾼의 공격 전 멈춤

사선이 막힌 XYZ 적의 기예 탐색이 프레임 예산 밖에서 한 틱 최대 30번의 실제 탄도 예측을 반복했다. 기존 AI 계획 예산 안에서 예측을 이어가고 유효 위치와 상태를 기준으로 실패한 사선을 갱신한다. 8장 정상 발사와 피해, 카메라 상하 회전, 컷씬 초상 연결의 검수 범위를 기록했다. [재현과 검수](game/docs/topview/WORLD_3D_P0.ko.md#후속-p0--8장-적-공격-개시-멈춤)

## MAP-CS 1막 컷신과 전술 카메라 복귀

Full 3D의 26개 컷신을 기존 Story 경계에서 실행한다. 대사 중 원래 수동 카메라를 저장하고 후속 경고, 건너뛰기, 이어하기 후 복구하도록 연결했다. 05-2의 실제 조작·저장 비교와 장면별 영상 범위를 기록했다. [한국어 제작·검수 보고서](game/docs/topview/map-design/ACT1_CUTSCENE_PRODUCTION_REPORT.ko.md)

## UI-2 운영 기예 미리보기의 3D 적용

운영 미리보기에서 패시브 16개가 2D 렌더러를 선택했다. 적용 전후 비교 계산과 관측값을 공용 3D 카메라와 실제 모델·투사체에 연결했다. 3D 초기화 실패를 패널에 표시한다. 기존 패시브 4개 및 일반 기예의 XYZ 시연과 명시적 XY 경로를 유지했다. [3D 미리보기 검수](game/docs/topview/WORLD_3D_UI2_REPORT.ko.md#운영-경로의-3d-미리보기)

## UI-2 기예 미리보기의 지형 등록 누락

UI-1에서 레거시 기예 미리보기를 열 때 `Scene.render`가 `this.terrainSkirt is not a function`으로 중단됐다. 앱의 프레임 루프가 예외를 받으므로 브라우저의 `pageerror`만으로는 발견하기 어려웠다. 탑뷰 번들에 공통 지형 렌더러의 `art-dark`와 `terrain-skirt` 등록을 복원하고, 같은 정비 화면에서 장비 상세·장착·해제와 기본 3D 및 레거시 2D 기예 재생을 확인했다. [재현 및 검수](game/docs/topview/WORLD_3D_UI2_REPORT.ko.md#기예-미리보기-오류)

## VFX-5 경지 표시와 실제 피해 피격

기예의 실제 발동 경지와 HP 감소가 3D 시각 효과에 함께 전달되도록 연결했다. 몸체 대표색 반응을 네 형태로 공유하고 완전 방호·빗나감·미리보기에는 대상 입자가 생기지 않는 것을 확인했다. 연목의 판정 전후 12건과 24·48인 단기 성능, 412×820 및 858×520 터치 발사를 검수했다. 모바일 실기 성능은 미측정이다. [작업과 실제 검수](game/docs/topview/WORLD_3D_VFX_WORKLOG.ko.md#vfx-5--경지-성장과-대상-피격)

## M3.3 실제 계단 디딤판의 보행 피킹

새 지표에서 디딤판 끝을 투영하면 광선의 최초 접촉이 같은 위치의 수직 챌판으로 선택되기도 했다. 실제 지지 디딤판이 접촉 높이 1mm 안에 있을 때만 보행 피킹에 인정한다. 공격 광선은 원래 충돌 결과를 유지한다. [실제 연결로 검수](game/docs/topview/WORLD_3D_STATUS.ko.md#m33--연목-hybrid-terrain-elevation)

## M3.2 터치 회전과 핀치 판별

터치 평행 이동에서도 브라우저가 내보낸 첫 손가락의 개별 이벤트를 보면 손가락 간격이 바뀐 것처럼 보였다. 실제 모바일 에뮬레이션에서 회전 대신 줌이 변했다. 화면 갱신에 두 손가락의 좌표를 함께 읽고 우세 동작을 잠근다. 취소 시 대기 중인 갱신을 비운다. [카메라 상태와 검수](game/docs/topview/WORLD_3D_STATUS.ko.md#m32--자유-카메라)

## M3.1 지상 몬스터 발밑과 급락시 판정

연목에서 지상 혼령의 M3 피격체는 지지면 위 0.53m에서 시작했다. 같은 실제 탄도로 0.447m 높이의 평사를 명중시켜 발밑 공백을 재현했다. 기존 급락시 분기는 범위 폭발과 별개이며, 폭발 반경이 0일 때 구형의 사영 반경만으로 가장 가까운 적 하나를 찾았다. 공격 외곽과 실제 착탄면을 사용한 뒤 절벽·교량에서 차폐와 정밀 보너스를 다시 검증했다. [M3.1 검수 기록](game/docs/topview/WORLD_3D_STATUS.ko.md#m31--피격과-조준이동-조작)

## M3 공개 장 진입과 전장 이미지 디코딩

공통 장 지도의 임시 503은 기본·XY 1장 진입을 모두 중단시켰다. 전장 이미지 로더는 HTTP 오류와 디코딩 오류를 같은 예외로 전달했다. 장 지도와 전장 이미지의 일시 오류만 제한적으로 재시도하고 단계·URL·HTTP 상태·예외를 남긴다. 정상 응답 복구 네 건과 404 중단을 확인했다. 과거 공개 실패의 개별 응답과 하드웨어 지연은 미확인이다. [재현과 릴리스 상태](game/docs/topview/WORLD_3D_STATUS.ko.md#m3-보완--장-진입과-자산-응답)

## 연목 Full 3D의 실제 고도와 최초 접촉

초기 연목 검토판은 표시용 포물선과 XY 투사체를 사용해 학습한 사선이 실제 절벽 높이와 맞지 않았다. M2에서 별도 정적 형상과 실제 XYZ 비행·발사 예측을 사용한다. 첫 실발사 캡처에서 사냥개의 머리 위에서 피격되던 문제는 몸통과 머리의 측정 표본에 맞춘 복합 피격체로 조정했다. 운영 기본 경로와 호환은 [연목 상태 보고서](game/docs/topview/WORLD_3D_STATUS.ko.md)에 기록했다.

## 탑뷰 실시간 3D 시작과 워커 WebGL2

브라우저가 Worker와 OffscreenCanvas를 제공해도 워커의 WebGL2 문맥을 열지 못하면 기본 경로에서 1장이 시작되지 않았다. 자동 선택이 워커 초기화 오류를 받으면 메인 스레드 WebGL2에서 같은 GLB를 연다. 워커의 WebGL2만 비활성화해 기본 주소와 명시적 메인 스레드 모드의 3D 출력을 확인했다. [재현과 출시 후보](experiments/act1-monsters/RELEASE_CANDIDATE.ko.md)

## 탑뷰 발사 세기·조준 종점 및 돌격 착지

이전 빌드에서는 북향 회풍참이 약 10초 동안 이동한 뒤 맵 밖 복구로 체력 73을 잃었다. 칠성추혼은 화면상 수직 속도의 반전을 기다려 분열하지 못했고, 축지진목은 횡스크롤 지지면을 찾아 설치에 실패했다. 각 기예가 평면의 발사 세기·충돌·비행 종료를 사용하고 도착 시 원래의 행동을 실행하도록 수정했다. 검사 범위와 재현 명령은 [탑뷰 조준과 투사체](game/docs/topview/PROJECTILE_FLIGHT.md)에 있다.

## 탑뷰 연목 석교의 그림자·물결·프레임 지연과 마우스 조작

석교와 목교가 배우의 그림자 위에 그려졌고 교각은 물에 그림자를 드리우지 않았다. 강의 바탕은 고정된 채 짧은 선만 움직였다. 두 다리와 83개 지물의 그림자를 지형에 굽고, 다리 상판 위에 배우의 발밑과 투영 그림자를 그린다. 강은 투명한 강바닥 타일 아래로 서로 다른 속도의 물결 두 겹이 흐른다. 멧돼지의 일부 방향은 발굽 아래 빈 공간도 보정했다.

데스크톱은 왼쪽 드래그로 전장 패닝, 오른쪽 클릭으로 보행한다. 같은 일반 저장의 석교 5턴에서 정지·패닝·충전 프레임을 비교했다. 125% 디스플레이 배율에서는 크기가 그대로인 미니맵의 너비·높이를 각각 78번 재설정하던 동작이 0회가 됐다. PC 일반 입력의 1장 완료·이어하기·타이틀과 모바일 크기의 터치 조작을 확인했다. 실기기 GPU 성능은 미측정이다. [석교 전후와 측정 조건](game/docs/topview/BRIDGE_RENDER.md)

## 2026-11-28 · 탑뷰 1장 설오의 발 복원과 전장 치수

대기 원화가 y=291까지 이어지는데 균등 시트 추출기가 y=256에서 잘라 부츠가 다음 자세에 섞였다. 상태와 활 48컷의 실제 경계를 등록하고 밑창을 발점에 맞췄다. 대기 호흡에서는 어깨와 손만 미세하게 움직인다. 원화 등록 밖의 불투명 픽셀은 0개였다. PC와 터치 에뮬레이션으로 일반 진입·이동·피격·이어하기·1장 클리어·타이틀 복귀를 확인했다. 모바일 실기기는 미측정이다. [여덟 방향 복원](game/docs/topview/evidence/art-bible/seolo-eight-directions.jpg)

동시에 수관과 배우의 상대 크기, 사당과 다리의 실측 치수, 길과 엄폐물의 명암을 한 카메라에 맞췄다. 데스크톱 전장 드래그, 선택·정보, 미니맵, 정밀 조준과 세 발사대 버튼의 배치를 실제 입력으로 확인했다. [전후 화면과 검수](game/docs/topview/ART_PASS_ACT1.md)

## 3·4막 증원 재배치 — 2026-11-27

개편된 3막 일부에서는 옛 증원 조건이 빠졌고, 4막 해안 전투는 초기 편성 위주였다. 24~28장과 31~40장의 현재 동선에 일회성 증원 29편대, 조건부 58기를 편성했다. 분대는 경고를 받은 동행의 실제 행동 뒤 지정 지지면으로 들어온다. 희생자와 동행 근처의 자리, 점유 자리와 전투 종료 뒤 생성은 거절한다. 기존 공격 상한 안에서 교전 가능한 새 분대원에 첫 행동 자리 하나를 배정할 수 있다. 새 입장·재시도부터 적용하며 이미 진행 중인 전투 스냅샷은 기존 편성을 유지한다.

## 2026-11-27 · 60장의 시작곡과 엔딩 〈마중〉

기존 재생기는 막 단위 목록에서 새 전투마다 다음 곡을 골랐고 천도 장면을 메인곡으로 처리했다. MP3 7개를 태그와 표지를 정리한 27곡으로 교체하고, 장마다 지정된 시작곡을 먼저 들려준 뒤 장의 목록을 순환하게 했다. 소단의 바깥 주박 파괴와 대도사 등장은 실제 전투 상태를 따른다. 엔딩 스틸컷에서는 별도 99번 파일을 재생하고 크레딧에 곡명을 표시한다.

엑셀의 60행과 빌드 결과, 원본 폴더와 게임의 MP3 27개를 대조했다. PC·모바일 크기의 Chromium에서 장 진입, 재도전·저장 재개, 곡 전환, 우하단 제목을 확인했다. 6막 10장 완료 경로와 미리보기에서 첫 스틸컷, 크레딧, 타이틀 복귀도 확인했다. 음원은 전체 디코딩과 원음 샘플 대조로 검증했다.

## 2026-11-27 · 돌당골 원본 절단선과 최종 지형 확인

돌당골의 늘린 양끝을 제거한 뒤에도 원본 돌 가장자리의 밝은 윤곽이 새 암층과 맞닿는 곳에 남았다. 실제 발판과 아치 안쪽을 기준으로 원본 마스크를 다듬고, 양끝의 경사진 암면과 이끼가 경계를 가로지르게 했다. 입구와 반대편을 같은 카메라로 확대해 재확인했다.

26개 장에서 PC 방향키·세로 터치 조이스틱으로 이동 후 접지를 확인했고, 기준판과 접촉 지형·카메라 경계가 일치했다. 단독 Chromium 비교에서 5-6·5-8·5-9 입구 휠 간격 p95는 131→41, 138→33, 192→35ms였다. 5-4 중앙은 59→25ms였다. 일부 드래그와 가장 긴 개별 프레임은 여전히 느리다. 실제 휴대전화 성능과 전투 전체는 미측정이다. 옛 40장 단위 검사의 파일럿 모듈 누락과 가상 갑판 검사의 조수 바닥 ID 오류는 기준 master에서도 재현됐다.

## 2026-11-27 · 하부 지질·나루·법당의 접합과 축소 캐시

서낭나루 절개와 해가 닿지 않는 마을의 실제 비탈·착지면에 침식면과 석축을 맞췄다. 22장의 두 사각형은 하부 뜰의 명명된 기초 미술면이었다. 기존 색층 안에서 불규칙하게 끝나도록 현행 데이터와 제작 원본을 함께 수정했다. 23장의 물결·문기둥 밑돌, 24·26·28·29장의 대칭 바윗결, 35·37장의 첫 단과 목조 갈림길, 53·58장의 기단·천장·처마, 59·60장의 깊은 층리도 같은 위치에서 다시 그렸다. 45·50·59에는 축소 합성 경로를 적용했다. 축소가 끝난 뒤 첫 화면에서 동일 타일을 재사용하며, 두 배율의 타일을 합쳐 기존 기기별 캐시 한도를 적용한다.

3·14는 첫 캡처에서 보행선 돌출과 후면 가림을 발견해 다시 수정했다. 54의 세 전환은 기존 검수 발점에서 실제 버튼으로 재현했고, 각 전환 후 담허의 접지면과 암반 변환을 대조했다. 14의 과거 단일 변경 전용 검사 `stage14-vector-finish.mjs`는 이번 기준 master에서도 10월 프로젝트 전체 해시 검사에서 실패한다. 현재 장의 물리·화면 비교와 분리했다.

## 2026-11-27 · 돌당골·빈 포구·거꾸로 선 처마 접합, 귀림과 무명사 외부의 축소

돌당골 양옆의 늘린 절단면을 서로 다른 암층과 이끼로 잇고, 빈 포구의 황토와 해안석이 같은 깊이에서 교차하게 했다. 무명사 54 동쪽 암벽의 배면은 원본 회랑과 같은 N/L/C 좌표 변환을 따른다. 귀림 44의 정적 뿌리 화면에 축소 자료를 등록하고, 51·52의 지형 타일에는 화면 밖 암면 제외와 동일 경로 재사용을 적용했다. 여섯 장의 PC 12구도와 모바일 에뮬레이션 4구도에서 진입과 그림을 확인했다. 51·52 중앙 휠 프레임 간격 p95는 각각 112→33ms, 105→44ms였다. 단일 환경의 표본이며 전투 프레임률과 구별한다.

## 2026-11-27 · 우물과 귀항 선착장의 축소 렌더링

5-6·5-8·5-9에서 화면 밖까지 만드는 유휴 작업 한 번이 203~281ms를 차지했다. 4-10은 연속 배율마다 정적 해안을 다시 그렸다. 이 장들은 줌 조작 동안 지리 좌표를 공유하는 타일과 원본 정적 랜드마크의 투명 축소본을 사용한다. 축소본은 해당 장에서만 읽으며, 소스 아트·배우·물·접촉 표시와 카메라 범위는 독립적으로 유지한다. PC 휠과 세로 터치 에뮬레이션에서 입구·중앙을 대조했다. 원본 랜드마크의 재출력은 `python tools/terrain-zoom/export.py 46 48 49 40`이다.

## 2026-11-17 · 41장 접합 coverage 수정

- 기존 clip이 색면마다 반복되고 원본 내부/외부 alpha가 중첩되어 밝은 수평·지그재그 경계가 생겼다. 서쪽의 서로 배타적인 영역도 source-over로 겹쳐 coverage가 부족했다.
- 실제 Inkscape의 기존 alpha 교집합과 bounded single-coverage 합성, 기존 서쪽 암영 한 색상의 정합으로 수정한다. 도형·원본·충돌·다른 장은 보존한다. 암괴 확장 후보는 원본 가시 영역을 가려 반려했고 활성화하지 않았다.
- 회귀·Native 결과 및 배포 상태: `game/docs/STAGE41_JOIN_STATUS.md`, 상세 native 근거: `art/stage41-join/README.md`. 공식 CI 및 Pages 배포 성공, 공개 파일 바이트 일치와 서쪽/동쪽/하단 화면 및 짧은 이동을 확인했다. 전체 미션 완주나 정량 게임플레이 검수 완료는 아니다.


## 2026-11-16 Stage33 foreground continuity
Previous west extension only continued rear stone; foreground still closed at x0.
Replaced lowland with one Inkscape-traced continuous formation extending to x=-3000;
kept all interior contact points/collision and narrowed the staircase edge marks.
Focused art regression passed. Corrected dedicated native inspection to load the
production Act4 art module; missing module produced artificial collision outlines.

## 2026-11-16 Stage33 continuous staircase support (review checkpoint)
Re-designed stairs with their supporting rock instead of detached per-step skins. Native Inkscape trace and Boolean editing produce separate upper support and lowland BODY assets from registered source geometry; original contacts, collision, gameplay, saves and other chapters remain unchanged. Focused coastal art regression passed. Actual browser validation and final visual review remain pending; this entry does not claim deployment or campaign completion. Earlier strip/rectangle candidates were rejected and not deployed.

## 2026-11-16 — 47장 외곽 연속 암벽 후보

- 원인: `act5-edge-art`의 경계1px 수평/수직 샘플 늘이기가 좌우 전 높이·하단 블러 띠를 만들었다.
- 변경:47장만 실제 Inkscape 추적 연속 BODY로 바꾸고 외곽 색면을 실제 카메라/overscan 범위까지 제작. 원본 BODY a/b 실루엣·구멍, 문 backing, 계단/다리 c 경로는 보존. 큰 삼각 상면·긴 세로 띠 후보는 반려 후 재제작했고 비보행 상면 강조를 낮췄다.
- 확인: 원본 stage47 게임플레이 데이터 hash 동일,1440×900부터320×1200까지6개 화면비 coverage, Native production Scene10구도. 동일 Inkscape 원본/최종 BODY alpha MAE0.0051/255,128 초과 차이0px.
- 범위: 미술 수정이며 충돌·성장·저장·이벤트·카메라 정책 불변. Native 검수는 브라우저 입력/완주 증거가 아니다. 작업 브랜치 후보이며 master/Pages 반영·공개 확인은 별도 진행한다. [제작/검수 계약](art/stage47-continuity/README.md).

### Stage47 continuous cliff publication verification (2026-11-16)
- Source `9092030`, build/master `cd72282`; latest `c26abb7` stage33 audit and old hashed assets preserved.
- Pages run `43873082290`: build/deploy/report successful.
- Reloaded public Game, entered stage47 via debug Journey UI; actual minimum zoom and west/east/lower drag pans showed continuous non-blurred rock. Original steps/openings remain readable.
- Actual Right movement:1100→981 movement, original starting bridge. No normal-save writes; not a stage-clear/campaign proof. Portrait tests were Native/camera coverage, not mobile browser.
- Accepted limitation: exterior color masses remain somewhat larger than the original inner rock.

## 2026-11-17 — 48장 연속 지지 암반 배포 검수

- 원인: 원본 하단 y655 절단과 단순 늘이기, v8의 인공 어깨/재질 크기 차이. v9 원본 전체 덧붙임과 v10 사각 접합도 반려하고, 원배율 근거리 v12와 별도 심부 v11-bleed 시안을 실제 Inkscape로 제작했다.
- 변경: 원본 계단·발판·갈고리·터널, 충돌·배우·저장·기획은 유지. 새 비보행 지지체를 Native Boolean으로 접합하고 세 paint stack에 coverage를 각각 한 번 적용했다. 경로 예산은 유지했고 epsilon0.3 최적화와 추적/분할 오차를 기록했다.
- 확인: 전체 stage/content/다른 장 asset 불변, 터널 내부1,982점과 원본 접촉 보호330점, single-alpha 및 예외시 canvas 해제 회귀 통과. 정식 CI44006099211 성공, 코드78035c8a8ddada7241d9a7fe74245ab5562a7623 master 반영, Pages44006345050 성공. 공개 HTML2개·manifest·entry·campaign·변경 renderer·48장 assets 총7파일이 로컬 빌드와 byte/hash 일치.
- 공개 게임: 정상 타이틀→여정첩→5막→48장→진입에서 ‘디버그 · 기록 분리’를 확인. 서쪽·동쪽 터널·하단·전체 화면을 검수했고 첫 계단 하강과 착지 후 이동/발사 가능 복귀, HP365/365 유지(이동도1100→799)를 확인했다. 일반 저장이나 기존 탭을 덮어쓰지 않았다.
- 한계: 전체 미션/전투 완주는 수행하지 않았다. 모바일·극단 세로 팬은 Native Scene 검수이며 실제 모바일 기기 검증이 아니다. Boolean 경계2표본의 1 source pixel 이내 판정 차이는 남으며 내부 침범은 검출되지 않았다. 로컬 브라우저 연결/파일 URL 제한은 우회하지 않고 공개 Pages에서 검수했다.

## 2026-11-17 — 49장 좌우·하단 연속 암벽 후보

- 원인: 원본 경계 1px 늘림과 하단 그라데이션이 큰 카메라 영역에서 블러/절단으로 보였다.
- 변경: 실제 Inkscape 추적·형상 보존 최적화·Boolean 분할 암벽, 원본 접촉 보호와 single-alpha 합성. source 전체 데이터·다른 장·충돌·저장·카메라는 보존했다.
- 확인: 보호 접촉2,022점, 아치 내부1,661점, 6개 화면비 coverage, 원본 stage/content/다른 asset 불변 및 합성 예외/opacity/clip 회귀. 후보7 Native 전체·좌우·하단·세로 화면 확인.
- 아직 CI/master/Pages/실제 공개 입력은 미완료. 세부 근거와 미술 한계는 `game/docs/STAGE49_CONTINUITY_STATUS.md`.

## 공개 배포 검수 완료 · 2026-11-17

- 코드 master: `fd7329bc810fa57b8dc6537d68bda6e8cde5e3a1`. 정식 CI `44011887800`와 Pages `44012140967` 성공. 변경 전 master `1228a522`의 기록을 보존했다.
- 공개 `HONRO.html`, `HONRO_WORKSHOP.html`, manifest, Game entry, campaign data, 변경 renderer, 49장 asset 총 7파일이 로컬 production build와 byte/SHA256 일치했다.
- 공개 Game을 새로고침하고 정상 UI `길을 열다 → 여정첩 → 5막 → 49장 → 휴식터 → 진입`으로 확인했다. ‘디버그 · 기록 분리’를 확인했으며 일반 저장과 기존 검수 탭은 변경하지 않았다.
- 서쪽 시작 발판의 하강 버튼으로 실제 하강 후 착지, `이동·발사 가능` 복귀를 확인했다. Right 1초로 원본 계단을 이동해 이동도 1100→863, HP365/365 유지, ‘낮은 석단으로 하강’에서 다음 하층 제압 목표로 전환됐다.
- 실제 휠 축소와 미니맵 팬으로 서쪽·동쪽 두 아치/계단 끝·하단 연속 암벽을 확인했다. 공개 탭 29와 전후/이동/동쪽/하단/종합 화면을 보존했다.
- Native 동일구도 전후는 1440×900 `(150,3252)` / `0.45`. 공개 전후는 동일 브라우저의 초기 진입 자동 카메라와 HP/이동도 같은 상태에서 별도 캡처했다. 두 증거를 혼동하지 않는다.
- 미검수: 전체 미션/전투 완주, 실제 모바일 기기, Workshop 실입력. 모바일·극단 세로 상하 팬은 Native Scene 검사다.
- 남는 시각 한계: 외벽은 원본보다 각지고 조밀한 색면이며 동쪽 계단 끝 주변에 재질 전환이 남는다. 반복 블러·신규 절단·큰 사각 접합·밝은 가짜 발판은 이번 Native/공개 범위에서 발견하지 못했다.

## 50장 연속 암벽 후보 · 2026-11-17

- 원인: 기본 늘림/gradient 외곽이 원본 암면과 분리됐다.
- 변경: 실제 Inkscape 추적·형상 보존 최적화 암벽, 원본 하단 색경계 분할, 원본 보행/계단/산문/아치 보호 및 단일 alpha 합성. 원본 데이터와 다른 장, 충돌·저장·카메라는 불변이다.
- 확인: 데이터 hash·보행 327점·색면 968점·아치 323점·6개 화면비 bounds, 합성 예외/opacity/clip 회귀, 서쪽/동쪽/세로 Native 화면.
- 아직 master/CI/Pages/공개 실제 입력은 미완료. source PNG/raw는 지원 Library 및 로컬에 원본 보존했으며 전송 제한 우회는 하지 않았다. 세부 근거와 한계는 `game/docs/STAGE50_CONTINUITY_STATUS.md`.

- 탑뷰 지형 저작 · 2장 다리, 5장 상류/낙수, 10장 제단의 그림·이동·사건 좌표가 여러 경로에서 생기던 문제를 Tiled 원천과 공유 컴파일러로 통합했다. 물 위 망루의 GUI·빌드 거부, 실맵 보행·탄착, 캠페인 재개와 범위는 [검수 기록](game/docs/topview/GUIDED_TERRAIN_REVIEW.md)에 남겼다.

- 탑뷰 전투 화면 · 2장 대사에서 지도의 서쪽 끝에 선 상여가 원근 화면 밖으로 밀리는 문제를 가장자리 소실점과 대화 구도에서 고쳤다. 진목 5종은 곡사·지형 차단·착지 설치를 공유하고, 공격용 몸통 여유는 이동 판정과 독립적으로 적용한다. [원근 강도·입력·실발사·성능 검수](game/docs/topview/ACT1_TERRAIN_EXECUTION.md#전투-화면과-원근-투영).
## 1막 3D 제작 브랜치 · 카메라 복귀 중 모델 표시

워커의 새 아틀라스 프레임이 오기 전에 카메라가 복귀하면 이전에 그린 3D 개체도 잠시 사라졌다. 같은 전장에서 이미 렌더한 모델은 다음 프레임이 도착할 때까지 직전 3D 그림을 유지한다. 6장 교각귀의 아틀라스 응답을 늦춘 비교에서 이전 판본은 사라졌고 수정판은 유지됐다. 처음 보는 개체는 첫 렌더를 기다린다. [6장 검증](experiments/act1-monsters/REPORT.ko.md#카메라-복귀와-추가-조형)

## 1막 3D 제작 브랜치 · 발사 포즈 생략

투사체가 다음 워커 프레임보다 먼저 사라지면 3D 배우가 공격 자세를 건너뛰었다. 실제 엔진 발사 시점에 표시 요청을 남기고, 회복 구간 안에 발사 자세 한 장이 제출될 때까지 보존한다. 5장 원혼과 1장 설오에서 포즈가 표시됐다. SwiftShader에서 지연은 남아 있다. [발사 기록](experiments/act1-monsters/REPORT.ko.md#떠도는-혼과-산개의-접지-투사체-발사-포즈)
