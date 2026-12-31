# 연목 Full 3D 작업 상태

## 2026-12-03 · CTE 1막 운영 원천

일반 게임에서 1~10장 CTE 전장과 승인된 1장 주막, MAP-REST를 사용한다. 01·03~09는 실제 지도 외곽 휴식터, 02·10은 직접 진입이다. 운영 완료 기준과 기존 저장·검토판 보존 방법을 통합 문서에 기록했다. [운영 통합 및 검수](WORLD_3D_ACT1_CTE_RELEASE.ko.md)


## CTE2 · 1막 01·02 캠페인 파일럿

검토 브랜치 `codex/cte2-map-draft-pilots`의 `/?field=cte2-pilot`에서 초안 생성과 국소 편집으로 재제작한 두 전장을 기존 캠페인 진행으로 확인할 수 있다. 연목은 낮은 연습터에서 산길과 두 교량을 거쳐 오르고, 강 건너 상여길은 높은 엄호 능선과 낮은 운구로가 굽은 강을 사이에 둔다. [실행·장별 원천·플레이 검증](WORLD_3D_CTE2_STATUS.ko.md)

## MAP-DRAFT 1 · 의도 기반 맵 초안 생성

검토 브랜치 `codex/map-draft-1`에서 맵에디터와 CLI가 같은 Plan으로 복합 지형, 실제 수계, 통행 가능한 산길과 자연물을 만든다. 구릉·교량·남동향 폭포 표본을 HMAP으로 열고 실제 F5 전투에서 확인할 수 있다. [실행·예제·검증 및 CTE2 인계](WORLD_3D_MAP_DRAFT_STATUS.ko.md)

## SKILL-Q3 / VFX-Q · 운영 통합

휘겸 검흔, 몬스터 피격, 착탄 충격과 효과 종료 뒤 결과 감상을 보강했다. 배회령의 남북 추적, 네 캐릭터의 조준 준비와 충전 분리, 전술 전방 추적, 휴식터 선택과 기존 연목 지형의 실제 기예 시연을 연결했다. 원경의 가까운 부분은 전장 재질과 시간대 광원을 따라간다. 운영 진입점 1~10장 렌더 및 시연 기능 124건을 확인했다. [통합 인계와 실제 영상](WORLD_3D_SKILL_Q3_REPORT.ko.md)

## CAM-Q1 후속 · 고정 후방 구도

정밀 조준 시 카메라 거리·높이·측면 위치를 장애물과 독립적으로 유지한다. 기본 후방 거리를 4.75m에서 약 4.04m로, 측면 오프셋을 1.70m에서 0.85m로 줄였다. 설정의 **플레이 → 포격 카메라 위치**에서 왼쪽·오른쪽을 선택하며 기본값은 오른쪽이다. 국소 가림과 수동 줌을 유지한다. [현행 카메라 정본](../CAMERA_BOUNDS.md#포격휘겸비행)

2장 평지와 목교 절벽에서 같은 +22° 조준의 카메라 위치·회전을 대조했다. 좌우 변경 뒤 방위각·고도각·세기·예상 탄착점이 일치했고 새로고침 뒤 선택을 다시 읽었다. 390×844 세로 터치에서 두 설정 버튼을 눌러 확인했다.

## PERF-VEG Step 2 · 자연물 변형과 절벽 접지

검토 브랜치 `codex/perf-veg-step2`에서 Seed로 자동 변형되는 소나무와 바위, 경사와 수직 절벽의 접지, CAM-Q1 포격 가림을 확인할 수 있다. 같은 지도의 편집기와 실제 전투가 자세와 물리를 공유한다. [실행·화면·계측](WORLD_3D_PERF_VEG_STATUS.ko.md#step-2--자연물-변형과-절벽-접지)

## PERF-VEG Step 1 · 밀집 산림 편집과 공통 LOD

검토 브랜치 `codex/perf-veg-step1`에서 CTE의 장식물 증분 편집, 구역별 인스턴싱, 소나무·바위·관목의 화면 크기 기준 LOD를 확인할 수 있다. 맵에디터와 F5 전투에서 예제 산림을 연다. [실행·전후 화면·계측](WORLD_3D_PERF_VEG_STATUS.ko.md)

## CTE1.9 · 지형과 물 렌더링 개선

검토 브랜치 `codex/cte19-terrain-water-polish`에서 곡선 물가, 흐르는 거품, 낙수와 착수 표현, 사선 구조물 접합, 8방향 재질 블렌딩과 편집 갱신 개선을 확인할 수 있다. [전후 화면·영상과 검증](WORLD_3D_CTE19_STATUS.ko.md)

## CTE1.8 · 자동 수계와 시점 패닝

검토 브랜치 `codex/cte18-auto-hydrology`의 맵에디터에서 지형 높이를 조정해 계류·급류·경사 폭포·자유 낙수를 만든다. 유출 폭과 하류 수역은 실제 삼각면에서 결정된다. [예제 지도·조작법·검증](WORLD_3D_CTE19_STATUS.ko.md)

## CAM-Q1 · 포격 카메라 국소 가림 완화

초기 CAM-Q1은 스윕/네 후보 뒤 내부 eye와 거리 축소를 사용했다. 이 배치 부분은 위의 고정 후방 구도로 대체됐으며 아래 측정은 당시 구현 이력이다. 카메라와 배우 또는 추적점 사이의 제한된 영역은 화면에 고정된 디더로 표면의 약 20%를 남긴다. 사수 전방과 발밑은 영역에서 제외한다. 소품의 최종 인스턴스 좌표와 씬별 공유 재질을 사용하며, 기존 알파 마스크·그림자·CTE 재질을 보존한다. 화면 선택과 조준 레이만 같은 가림 영역을 건너뛴다. [현행 국소 가림](../CAMERA_BOUNDS.md#국소-가림과-시각-선택)

1막 2장 중류 목교의 준비 지점에서 기본 설오를 키보드로 이동시켰다. +22°에서 실제 절벽 내부의 후방 시점, 배우 선택, 각도 조절, 줌과 V 전환을 확인했다. 물리 스윕이 통과하는 `pine_b-239` 수관의 부분 가림과 `rock_large-243`의 표시를 확인했다. 평사로 사수 전방 절벽을 쏴 예상과 실제 최초 충돌 XYZ가 일치했다. 적 턴의 전술 복귀와 별도 평사 발사의 투사체 동행, 390×844 세로 터치 조준·시점 버튼, CTE 시험장의 포격·전술 조작을 확인했다.

표준 빌드와 카메라·충돌·CTE 집중 검사 18건이 통과했다. 960×530 Chromium SwiftShader에서 동일 시점 20프레임의 가림 켬·끔은 각각 72 draw였다. 프레임 간격 p95는 1,033ms / 867ms였다. 실기 GPU와 실제 모바일 성능은 미측정이다. 절벽 안쪽의 큰 단면은 화면 가장자리에 보일 수 있다.

## CTE1.7 · 지형 저작 자동화와 영역 편집

검토 브랜치 `codex/cte17-terrain-editor`의 `/topview/editor/`에서 8종 실제 지형 예제와 새 편집 UI를 제공한다. 주변 맞춤·자연 확장, 스탬프·자동 재질, 능선·골 스케치와 산길 경사 조정을 기존 CTE에 연결했다. 플레이 영역 밖의 실제 지형과 탄착을 브라우저 전투로 검증했다. [실행·조작법·검증](WORLD_3D_CTE19_STATUS.ko.md)

## CTE1.6 · 지형 저작과 수계

검토 브랜치 `codex/cte16-water-editor`는 CTE1.5와 최신 ART-SKY를 통합했다. `/topview/editor/`에서 연목 타일셋, 랜덤 높이장, 실제 삼각면의 물 채우기와 다단 폭포를 저작한다. 같은 지도에서 0.35m 여울 이동, 0.85m 수역 차단과 평사를 실제 전투로 확인했다. [실행·조작법·검증](WORLD_3D_CTE19_STATUS.ko.md)

## ART-SKY-1/2/Q · 공용 하늘, 산자락, 숲과 포격 카메라 경계

최신 master의 CTE·편집기 기획을 첫 부모로 보존한 통합 커밋은 `72cd69546`이다. SKY-1의 360° 하늘과 SKY-2의 표시 전용 산자락·시간대 색에 Q의 주능선·지능선, 기존 소나무에서 베이크한 수관 재질, 선택적 수관 군집을 결합했다. 독립 카메라 수정 `159c0857b`도 포함한다. 전술 지형 패킷, 충돌, 조작, 저장 및 TRAJ-1/AI-1의 소스 변경 범위를 대조했다. [미술·성능·재현 기록](WORLD_3D_ART_STATUS.ko.md#art-sky-q--갈라지는-산릉과-숲-수관)

운영 통합 커밋 `72cd69546`의 Pages 배포가 성공했다. 공개 주소의 진입점·렌더러·수관 자산 8개가 커밋과 바이트 단위로 일치했다. 운영 연목에서 새 프로필로 입장해 경계 밖 포격 시점, 실제 발사·투사체 동행, 예상점과 첫 탄착의 일치를 확인했다. 통합 전 연목 저장으로도 기존 저장 키와 미니맵 설정을 유지한 채 재개했다. [운영판](https://sys8994.github.io/honro/) · [Pages 배포](https://github.com/sys8994/honro/actions/runs/46808353232) · [Linux 표준 빌드·카메라 회귀 검사](https://github.com/sys8994/honro/actions/runs/46807582769)

## CTE1.5 · 혼로 맵에디터

검토 브랜치 `codex/cte15-map-editor`에서 `/topview/editor/`를 연다. 네 편집 계층, CTE 절대고도 브러시, Location Note JSON과 실제 30Hz 전투를 연결했다. 빈 지도에서 마우스로 저작해 저장하고, 외부 수정본으로 다시 열어 이동·포격을 검수했다. [조작법·검증·스크린샷](WORLD_3D_CTE19_STATUS.ko.md)

## CTE1 · 연속 절대고도 시험장

검토 브랜치 `codex/cte1-infrastructure`의 시험장은 같은 30Hz XYZ 전투에서 연속 경사, 가변 낙차, 수역과 연결로를 사용한다. 운영 1~10장은 기존 MAP-3를 선택한다. 구현 규격, 1~10장 기준선, Chromium 검증 및 CTE1.5 인계 사항은 별도 상태 문서에 기록했다. [CTE1 구현 및 검증 상태](WORLD_3D_CTE1_STATUS.ko.md)

## TRAJ-1 · 탄도와 전투 성능

AI-1과 공식 AIM-3D 운영판 `3b1bc38f` 위에서 XYZ 물리 60Hz와 30Hz를 비교해 30Hz를 채택했다. 실제 8장 적 턴의 CPU는 60Hz 181.9ms에서 30Hz 102.2ms로 감소했다. MOVE에서 조준 예측을 건너뛰고, 정확한 충돌 후보를 추리며 동일 조준·형상·가이드 자료를 재사용한다. 회륜검기와 월영참의 중복 충돌 계산을 줄였다. [TRAJ-1 비교와 검수](WORLD_3D_TRAJ1_RESULTS.ko.md)

런타임 `b5330026c`가 Pages에 배포됐다. 공개 브라우저에서 신규 연목과 터치 발사, 이동 중 예측 0회, 조준과 발사 일치, 8장 적 턴, 허공터, 기존 XY·XYZ 저장 재개를 확인했다. 공개 통합 기예 검사의 고정 시간 스텝을 운영 주기로 맞췄다. 후속 빙호·연폭호의 후보 표시를 보완한 최종판에서 로컬 통합 검수 24건이 통과했다. 후속 런타임 `20f25b60c`는 Pages 배포, 공개 자산 대조 및 빙호 수동 기폭을 포함한 공개 통합 기예 검사 24건을 통과했다. 회전 카메라 재현 검사도 실제 주기와 고도각으로 보정한 뒤 로컬에서 통과했다. 실기 GPU와 실제 모바일 기기 성능은 미측정이다. [후속 Pages 배포](https://github.com/sys8994/honro/actions/runs/46692766995) · [최초 공개 검수](https://github.com/sys8994/honro/actions/runs/46687942785/job/142787017358) · [후속 공개 검수](https://github.com/sys8994/honro/actions/runs/46692769040/job/142804402145)

## AI-1 · 고정 고도각 역탄도

기준 `f9c8adb5`에서 무항력과 선형 항력·바람 역탄도, 이동과 포격 판단 분리, 행동당 정밀 예측 5회 상한을 구현했다. 실제 8장 능선에서 정밀 예측은 210회에서 3회, 고밀도 적 대기열에서는 3회에서 0회로 줄었다. 고밀도 턴 양쪽에서 같은 적 다섯의 공격과 설오의 종료 HP 161을 확인했다. 전체 적 턴의 최대 틱은 26.6ms에서 11.6ms로 감소했다. 능선 단독 교전은 19.3~70.0ms로 편차가 남았다. [실측, 재현 명령과 P1·P2 판단](WORLD_3D_AI1_RESULTS.ko.md)

런타임 `049f343be`의 GitHub Pages 배포와 공개 자산 대조가 성공했다. 공개판 8장 상두꾼의 실발사·피격·적 턴과 신규 1장 이동·발사, 터치 입력, 기존 XY·XYZ 저장 재개를 확인했다. 공개 검수는 2~10장 진입과 구판 XY 투사체도 통과했다. 미리보기 검사에서는 자원 요청 HTTP 503, 컷씬 재개 검사에서는 90초 페이지 초기화 제한 초과를 관찰했다. 두 검수는 같은 런타임의 로컬 브라우저에서 통과했다. [Pages 배포](https://github.com/sys8994/honro/actions/runs/46664559769) · [공개 검수](https://github.com/sys8994/honro/actions/runs/46664562777/job/142702844370)

## 1막 긴급 P0 보완

기존 전투 HUD와 대사 초상, 반쪽 정비창, 이동 표식과 카메라, 쉬는 인물의 상호작용을 보완했다. 공중 적의 피격 범위와 적 행동·체력바·구판 저장 복귀를 수정했다. 2장 강가의 세 절벽 면에 연목·허공터와 공유하는 경계 검사 규칙을 적용했다. 실제 허공터에서 새 베이크 규칙을 사용한 연목 패킷과 물가 표적 지지면을 확인했다. [검수 화면과 8장 성능 실측](WORLD_3D_P0.ko.md)

후속 P0에서 8장 상두꾼의 사선 예측을 기존 프레임 계획 예산으로 옮겼다. 42개체의 실제 8장 전장에서 막힌 사선의 최대 틱이 792ms에서 31.5ms로 줄었고, 유효한 사선에서 곡소리·상여추의 실제 발사와 첫 접촉을 확인했다. Ctrl+드래그와 두 손가락의 상하 방향을 고쳤고, 2장 컷씬에서도 일반 대사의 승인 초상과 변형을 사용한다. [재현 조건과 화면](WORLD_3D_P0.ko.md#후속-p0--8장-적-공격-개시-멈춤)

8장 전체 명부에서 액티브 64종을 예측·발사해 다른 세 경로도 보완했다. 메아리 없는 혼 기예의 발사 전 중복 예측, 칠성추혼의 장거리 사선 검사, 쇄진돌격의 착지 중 지면 추종을 수정했다. 쇄진돌격의 문제 조건은 12.13초에서 0.89초로 줄었다. [기예별 실측과 재현 명령](WORLD_3D_P0.ko.md#후속-p0--8장-적-공격-개시-멈춤)

초기 보완판 `f43b4d226`의 Pages에서 8장 상두꾼과 기존 저장 재개, 5장 컷씬을 확인했다. 같은 검수에서 연목의 동기 조준 조회가 이미 완료한 결과를 다시 계산하는 회귀를 찾았다. 동기 조회의 캐시를 복원한 뒤 기존 연목 XYZ 브라우저 검수 16건이 통과했다. 적 턴의 분할 계산은 별도 상태에서 계속 재개한다. [초기 공개 검수](https://github.com/sys8994/honro/actions/runs/46645922415/job/142637000149)

최종 런타임 `ee3c4d9d8`를 master에 반영하고 Pages에 배포했다. 검수 Actions가 공개 바이트를 대조한 뒤 8장 상두꾼의 실발사·접촉과 쇄진돌격 착지, 5장 컷씬 진행·재개, 연목 XYZ와 기존 XY·XYZ 저장 재개를 통과했다. 로컬 브라우저에서는 1막 1–10장에 들어갔고, 2–10장의 현행 고도 패킷과 실제 렌더 프레임도 확인했다. 각 장의 초기 적 기예 22개를 검수했다. 데스크톱과 터치 카메라 상하 입력은 로컬 검수와 초기 보완판의 공개 검사에서 통과했다. 하드웨어 GPU·모바일 실기 FPS는 미측정이다. [Pages 배포](https://github.com/sys8994/honro/actions/runs/46648103523) · [최종 공개 검수](https://github.com/sys8994/honro/actions/runs/46648106072/job/142644653054)

## SKILL-Q2와 1막 MAP-CS 통합

- 운영 기준 master `98693b3da`에 SKILL-Q2 `b4efc781b`와 1막 MAP-CS `49671223e`를 통합했다. UI-2의 3D 패시브 비교와 주막, VFX-5의 경지·피격 연출, MAP-3의 지도와 저장 판본을 유지했다. 미리보기에서는 Q2의 조준·배치·피격 연출과 UI-2의 비교용 3D 장면을 같은 렌더러에 연결했다. 컷씬은 장별 배우를 로드하고 재생 중 전술 표식과 예상 피격 계산을 멈춘다. [기예 보고서](WORLD_3D_SKILL_Q2_REPORT.ko.md) · [1막 26개 컷씬 보고서](map-design/ACT1_CUTSCENE_PRODUCTION_REPORT.ko.md)
- 통합판 표준 빌드, 타입 검사와 관련 자동 검사 32건을 통과했다. 브라우저에서 허공터의 공중·방호·먹귀·결과 감상 등 SKILL-Q2 사례 31건과 일반 기예 4개·패시브 20개의 3D 미리보기를 확인했다. 5장 `05-2`의 정상 진행·건너뛰기·저장 후 이어하기에서 의식과 일지의 단일 기록, 동일한 전투 상태, 수동 중심·줌·yaw·pitch 및 입력 복귀를 확인했다. [공개 검증 절차](https://github.com/sys8994/honro/actions/workflows/topview-public.yml)
- 신규 프로필은 주막에서 연목으로 출정해 이동한 뒤 평사를 실제로 명중시켰다. 화호와 파진목의 발사·효과를 WebGL 화면에서 확인했다. 허공터의 84개 기예 카드와 실발사, 캠페인 저장 격리, 이전 XYZ 비행 중 재개와 현행 지형 재도전을 확인했다. 병렬 SwiftShader 검수 중 첫 출정의 30초 대기가 초과되어 검사 도구의 로딩 대기만 60초로 조정했다.
- 런타임 `c2c0a2675`가 master와 Pages에 반영됐다. 공개 Actions에서 배포 파일을 커밋과 대조한 뒤 기예·패시브 미리보기, 허공터의 Q2 판정, 5장 컷씬의 정상·건너뛰기·재개, XY 저장과 이전 XYZ 비행의 재개, 신규 1장 실발사와 터치 조작을 통과했다. Cloud 직접 접속은 프록시의 HTTP 403으로 제한됐다. [운영 주소](https://sys8994.github.io/honro/) · [Pages 배포](https://github.com/sys8994/honro/actions/runs/46631418428) · [공개 브라우저 검수](https://github.com/sys8994/honro/actions/runs/46631422713/job/142586655263)
- 연출 잔여 항목은 `02-2` 등 일부 원거리 대화의 거리감, 운구·구조 시 배우의 손 접촉, 세로 구도의 일시적 가림과 일부 음향이다. 통합판의 실제 모바일 기기 성능 및 장시간 GPU 부하는 미측정이다. [컷씬 검수 범위와 잔여 장면](map-design/ACT1_CUTSCENE_PRODUCTION_REPORT.ko.md#남은-문제와-검수-범위)

## SKILL-Q2 · 전수 실행과 오방봉진 성능

운영 UI-1/VFX-5 계통에서 64개 액티브의 대표 동작을 124회 확인했다. 오방봉진의 차폐 비용, 근접의 2m 높이, 공중 예상 피격, 먹귀의 포획·HP 전달·방출, 기존 감상 단계, 진목 바닥 문양과 화염을 보완했다. [작업 보고서와 검수표](WORLD_3D_SKILL_Q2_REPORT.ko.md) · [비교 화면·영상](../../../topview/evidence/skill-q2/README.md)

## M3.5 · 승인 미술, 공간 기예와 허공터

- 실행 기준은 [M3.5 통합 명세](WORLD_3D_M35_INTEGRATION.ko.md) `74cf6f85`다. 미술 및 ART-A1 `e63f395c2`, 공간 기예 및 SKILL-Q `a26ae4bac`를 반영했다. 추가 지시에 따라 1–3장 `d625765d`를 조상으로 포함하는 4–10장 최종 `e3b520c2`를 함께 통합했다. 운영의 신규 입장과 재도전은 MAP-3를, 이어하기는 저장한 XYZ/XY 판본을 선택한다. [1–3장 제작 검수](map-design/ACT1_01_03_MAP3_REPORT.ko.md) · [4–10장 제작 검수](map-design/ACT1_04_10_MAP3_REPORT.ko.md)
- 연목 Hybrid 경사로 마감은 기존 삼각형 위에서 보간한다. 옛 초소 계단의 마감은 ID로 해당 지지면을 조회한다. 이전 Hybrid 연목은 보존된 충돌 패킷 `3c3ce7d9597b388e`를 사용한다. MAP-3에서는 각 장의 새 충돌 패킷을 사용한다. 숲·암석·재질·장식·실제 설치 위치의 석등과 조명을 공용 월드에 연결했다.
- ART-Q 천뢰는 확정 XYZ의 시작과 끝에 표시한다. 호리병의 화염·서리는 실제 폭발 좌표에 표시한다. 기예가 생성하는 반사·분열·설치·영역 형상과 피해 판정도 같은 월드 이벤트 및 공간 좌표를 사용한다. VFX-1 최종 기록 `d705dd5f`의 공용 모델, 실제 비행 기록과 속성별 표현을 통합했다. 평사는 잔상 없이 표시하고, 다른 기예의 잔상은 실제 시뮬레이션 표본을 따른다. 기존 통달 `7a3cd624`는 별도 개편 결정까지 보류한다. [VFX-1 Ubuntu 검증](https://github.com/sys8994/honro/actions/runs/46556036726)
- 타이틀의 **허공터**에서 연목의 기존 지형과 실제 XYZ 전투를 사용한다. 기존 일곱 수련 구역의 18개 표적을 합법적 지지면에 배치했다. 기존 네 동행·기예·경지·패시브 UI와 재수련을 사용한다. 현재 행동이 해결되면 설치·소환 효과를 유지한 채 설정을 바꿀 수 있다. **다시 수련**을 누르면 전장을 초기화한다. 수련 중 사용하는 프로필은 메모리 복제본이며 타이틀에 복귀할 때 기존 프로필 객체를 되돌린다.
- MAP-3 통합 전에도 표준 빌드·타입 검사와 허공터 실제 입장을 확인했다. 사동행 전환과 84개 기예, MP01 적용·해제 및 7경지, 실발사와 원래 XYZ 비행 저장의 복원을 검증했다. [수련 설정](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/m35/practice-menu.jpg) · [전장](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/m35/arena.jpg) · [충전](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/m35/charge.jpg) · [데스크톱](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/m35/practice-desktop.json) · [터치 에뮬레이션](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/m35/practice-touch.json)
- MAP-3 추가 전 연목을 Cloud SwiftShader 1180×637에서 본 전장 표본에서 23–34 draw calls, 약 80–123k triangles를 측정했다. 산문 경사로와 옛 초소 계단, 돌다리와 먼 줌 목교를 확인했다. 이 수치는 테스트 장면의 카운터이며 하드웨어 FPS와 모바일 실기 성능은 미측정이다. [전장 표본](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/m35/field.json) · [계단](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/m35/stairs.jpg) · [경사로](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/m35/ramp.jpg) · [목교 먼 줌](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/m35/upper-bridge-far.jpg) · [플레이 영상](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/m35/movement.mp4) · [회전 시점 빙호](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/m35/M02-rotated.jpg) · [혼령탄](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/m35/O01.jpg) · [4개 기예의 비행·접촉 자료](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/m35/flight.json)
- MAP-3 제작분의 지형·배치·기믹과 M3.5의 전투·미술을 연결했다. 연결로의 저작 마감과 소품 인스턴스 분할, 5장 낙수 경계, 호송 경로가 적용된다. 배포용 공간 패킷 10개는 gzip으로 전송하고 원본 JSON은 Git과 저작 검증에 둔다. 압축을 푼 데이터가 원본과 바이트 단위로 일치한다. 지도·미술·최종 비행 표현을 포함해 Node 검사 61건이 통과했다. 통합판 Chromium에서 1–10장 모두 새 XYZ 판본을 로드하고 실제 프레임을 그렸다. 입장 표본은 15–44 드로, 약 55–228k triangles다. 새 연목 허공터에서 기력 9,999, 실발사·피격, 재수련, 기존 저장 무변경을 확인했다. [새 전장 10개](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/m35/map3-entries.json) · [9장](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/m35/09-xyz.jpg) · [10장](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/m35/10-xyz.jpg) · [새 연목 허공터](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/m35/map3-practice-touch.jpg) · [신규 캠페인 첫 명중](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/m35/map3-native-hit.jpg)
- 통합판 로컬에서 표준 빌드와 타입 검사를 통과했다. 신규 프로필로 첫 평사를 명중시킨 뒤 저장 재개, 수레와 증원, 나무꾼 대화, 능선 도착을 거쳐 연목을 5턴에 완료했다. 정산 뒤 실제 UI로 2장 상여길의 새 XYZ 전장에 진입했다. [플레이 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/m35/chapter01-play.json) · [1장 완료](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/m35/chapter01-cleared.jpg) · [2장 연결](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/m35/chapter02-arrival.jpg)
- 새 연목의 회전 카메라에서 빙호와 혼령탄의 실제 발사, 표본에 근거한 비행 표현, 종결까지의 접촉을 추가로 검수했다. [빙호](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/m35/map3-M02-rotated.jpg) · [혼령탄](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/m35/map3-O01-rotated.jpg) · [실제 접촉과 프레임 표본](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/m35/map3-vfx.json)
- 터치 에뮬레이션에서 5·10장 패드 이동, 충전·발사 및 브라우저 새로고침 뒤 저장 재개를 확인했다. 대화 넘기기 검사에서 Playwright가 실제 클릭 뒤 페이지 탐색을 기다리다가 시간 초과했다. 터치·마우스 이벤트로 직접 입력하고 게임의 입력 가능 상태를 기다리는 검사로 바꾼 후 두 장 모두 공개 주소에서 통과했다. 최종 통합판의 하드웨어 GPU 및 모바일 실기 성능은 미측정이다. [터치 입력 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/m35/touch-05-10.json) · [10장 저장 재개](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/map-design/evidence/m35/chapter10-touch-resumed.jpg) · [공개 터치 재검사](https://github.com/sys8994/honro/actions/runs/46561527355/job/142349932583#step:25:1)
- 통합 런타임 `c88b8403b6163c629dd6ed497b968c69a238d4fe`를 master에 반영했고 Pages가 배포했다. 전장 압축 패킷은 총 246.4 MB에서 34.1 MB로 줄었으며 공개 자산 바이트가 빌드와 일치했다. 공개 브라우저에서 1–10장 새 XYZ 전장 진입, 신규 1장 완주와 2장 연결, 터치 이동·조준·발사, 구판 XY 및 비행 중 XYZ 저장 재개, 현재 지형 재도전, 데스크톱·터치 허공터와 저장 격리를 확인했다. Cloud의 직접 HTTP 요청은 프록시 CONNECT에서 403이며 공개 검수는 GitHub Actions를 이용했다. [운영 주소](https://sys8994.github.io/honro/) · [런타임 Pages 배포](https://github.com/sys8994/honro/actions/runs/46559769149) · [공개 플레이](https://github.com/sys8994/honro/actions/runs/46559774372/job/142343943884)
- 공개 검수 보완은 테스트 코드에만 적용했다. 공개 XY 주소에서 구판 판정 검사가 통과했다. 기예 픽스처의 절대 경로가 Pages `/honro/`를 누락해 404가 발생했다. 문서 기준 URL로 수정한 `d1ec5a492`에서 배포 자산을 다시 대조했고 실제 공개 주소에서 23개 기예 사례를 통과했다. [공개 XY 검사](https://github.com/sys8994/honro/actions/runs/46560170135/job/142345315947) · [검수 보완 배포](https://github.com/sys8994/honro/actions/runs/46563025460) · [공개 기예 검사](https://github.com/sys8994/honro/actions/runs/46563027554/job/142355029853)
- 이후 정기 공개 검수는 1–10장 진입과 저작 동선·비탈·계단·교량·호송 경로, 대표 실제 이동·발사·저장에 집중한다. 신규 프로필 검사를 `play_chapter.py --entry-only`로 바꿨다. 새 방식의 실제 연목 이동·발사와 1–10장 지도 경로 검사 14건을 통과했다. 위 1장 클리어와 2장 연결은 이미 확보한 통합 검수 기록이다. [제작 SOP](WORLD_3D_PRODUCTION_SOP.ko.md) · [공개 검수 설정](../../../.github/workflows/topview-public.yml)

## VFX-1 · 공통 투사체와 실제 비행

SKILL-Q에서 분리한 VFX 브랜치에 공용 GLB와 실제 전투 스텝 기반 꼬리, 호리병의 속성별 비행 표현을 넣었다. Radeon 780M의 7·24·48인 연목과 14기 만혼귀결, 동일 장면의 비행 전후를 검수했다. [작업 기록](WORLD_3D_VFX_WORKLOG.ko.md) · [실제 인게임 시연](../../../topview/evidence/vfx-1/README.md)

## VFX-2 · 실제 착탄과 폭발

통합 master에서 분리한 검토 후보에서 화호·연폭호의 구형 화염, 속성별 착탄, 기본 타격 효과를 기존 ART-Q 배치에 연결했다. 새 연목 허공터의 전후 판정 15개와 Radeon 780M의 대표 부하를 확인했다. [작업과 채택값](WORLD_3D_VFX_WORKLOG.ko.md#vfx-2--확정-착탄과-공통-폭발) · [실제 화면과 영상](../../../topview/evidence/vfx-2/README.md)

## VFX-3 · 공간 기예와 미술 보완

독립 브랜치에서 화살·호리병·진목의 비율을 조정하고, 열린 화염 자락, 개별 시차가 있는 천뢰호, 휘겸 검흔과 공간 도형, 화살 부착과 살흔을 보완했다. 실제 전후 판정 30건 일치, SKILL-Q 23건 통과, Radeon 780M의 7·24·48인 성능과 Ubuntu 표준 빌드를 확인했다. [채택값과 검수](WORLD_3D_VFX_WORKLOG.ko.md#vfx-3--공간-기예와-미술-보완) · [실제 전후 이미지와 영상](../../../topview/evidence/vfx-3/README.md)

## VFX-4 · 기예 미리보기와 확정 타격 통합

VFX-3 후보와 최신 master로 만든 독립 브랜치에서 64액티브의 기예 화면에 Full 3D 시연을 연결했다. 방호·회복·기력 효과를 실제 수신자에 붙이고 1경지 화호와 검끝 대비를 보완했다. 실제 낙뢰·착지·폭발의 제한된 카메라 충격을 검수했으며 24·48인 전후 판정과 SKILL-Q·장비 24건, 가로 터치 입력 및 Ubuntu 표준 빌드를 확인했다. [작업과 검수](WORLD_3D_VFX_WORKLOG.ko.md#vfx-4--기예-미리보기와-확정-타격-통합) · [인게임 비교](../../../topview/evidence/vfx-4/README.md)

## VFX-5 · 경지 성장과 대상 피격

VFX-4와 최신 master를 통합한 독립 브랜치에서 60개 성장 기예의 1~8경지, 고정 기본기 4개, 패시브 20개 정책을 적용했다. 실제 HP 감소에 네 가지 공통 반응과 모델별 대표색을 연결했다. 연목 허공터의 1·4·8경지와 모션 감소, 미리보기, 가로·세로 터치, VFX-4 대비 실제 판정 12건 및 Radeon 780M 성능을 확인했다. [작업과 채택값](WORLD_3D_VFX_WORKLOG.ko.md#vfx-5--경지-성장과-대상-피격) · [인게임 사진·영상·수치](../../../topview/evidence/vfx-5/README.md)

## UI-1과 VFX-5 · 운영 통합

UI-1 `a3805b6f5`와 VFX-5 `08d6eeedc`를 함께 병합했다. 진행 중 추가된 2막 지도·기믹 기획과 1막 컷신 설계를 포함해 기준 master `542166932`의 작업을 보존했다. 기존 운영 주소에서 전투 콘솔과 충전륜, 허공터의 기예 경지·확정 피격 연출을 함께 확인할 수 있다. [운영 주소](https://sys8994.github.io/honro/) · [UI-1 검수](WORLD_3D_UIUX_REPORT.ko.md) · [VFX-5 원본 검수](../../../topview/evidence/vfx-5/README.md)

통합판의 새 연목에서 가로 터치 회전, 이동, 충전과 평사 명중을 확인했다. 예상과 실제 최초 피격 XYZ가 일치했다. 허공터의 8경지 화호와 천뢰호 표본이 실제 착탄·피격 반응을 표시했고, 타입 검사와 관련 계약 검사 21건이 통과했다. 기존 공개 검증이 UI CSS·SVG와 VFX 경지·피격 모듈도 배포 파일과 대조한다. [VFX-5 표준 빌드와 계약 검사](https://github.com/sys8994/honro/actions/runs/46593378039/job/142456431415) · [공개 검증](https://github.com/sys8994/honro/actions/workflows/topview-public.yml)

## UI-2 · 전투 HUD, 휴식터와 기예 미리보기

세로 4인·4슬롯 HUD 높이를 109px로 줄이고, 1막 휴식터를 실제 3D 장면과 모닥불 정비 패널로 교체했다. 운영 기예 화면의 XYZ 시연을 유지하고, 구형 비교 계산을 쓰는 패시브 16개도 같은 3D 렌더러에 연결했다. 공개 검증에 기본 주소의 미리보기 재생을 포함한다. [UI 검수와 화면](WORLD_3D_UI2_REPORT.ko.md) · [공개 검증](https://github.com/sys8994/honro/actions/workflows/topview-public.yml)

## SKILL · 공간 기예 독립 브랜치

연목 M3.3에서 월벽시, 반탄파, 사면파, 회신참 및 후속 공간 기예를 독립 브랜치에 구현했다. 데스크톱·터치 에뮬레이션·XY 비교·구판 저장·연목 완료의 검수 근거와 미술 및 배포 상태를 [SKILL 작업 기록](WORLD_3D_SKILL_WORKLOG.ko.md)에 남겼다.

SKILL-Q에서 만혼귀결의 고도 분산, 파산격의 실낙차, 견인참의 공중 표적 위치, 반탄파 약·강 충전과 사면파 복층 피해·저장을 보완·검수했다. 독립 브랜치에서 연목 집중 31건과 Ubuntu 표준 빌드를 통과했다. 통합판 실행 기록은 위 M3.5 항목에서 관리한다. [집중 작업 기록](WORLD_3D_SKILL_WORKLOG.ko.md#skill-q--집중-보완-및-검수) · [실제 인게임 이미지](../../../topview/evidence/skill-q/README.md)

## M3.3 · 연목 Hybrid Terrain Elevation

실행 기준은 후속 기획 6절과 맵 기획 10절이다. M3.2 공개 검수판 `5869cce9`의 지표와 비행 중인 XYZ 저장을 기준으로 삼았다. 작업 브랜치는 `codex/world-3d-m33`이다.

1. 연목의 실제 월드 XY에서 Tiled Minor 제어점과 의미 영역을 굽는다. 기존 Major 층과 보행 경계의 좌표를 고정하고 공용 삼각형에 렌더·지표·충돌을 연결한다.
2. 서로 별도로 평가한 절벽 위아래 지표로 가변 단면을 만들고, 기존 계단·경사로·교량·구조물과 수위 접합을 검증한다.
3. 공통 발점·피킹·피격·급락시와 기존 저장의 판본을 실제 플레이로 검증한다. 소스 재생성, 전후 화면, 렌더 비용과 공개 상태를 아래에 남긴다.

### 지표와 동작

- 시드 `129061`과 Tiled의 `MinorElevation` 레이어로 Major 층마다 1.6m 격자를 구웠다. 제어 높이는 0.05m 단위와 ±0.25m 범위를 사용한다. 완성된 연목 지표의 최대 경사는 7.56°였으며, 한 단 절벽의 양옆 89개 표본에서 실제 낙차는 1.37–1.65m였다. 별도 3단 검증 지형에서도 가변 단면을 생성했다.
- 지표 렌더와 물리 패킷은 같은 삼각형을 공유한다. 지형 지지면에는 Major ID를 남겼다. 기존 52px atlas 투자영, 전술 경계·배치·앵커는 원래 값이다. 계단·경사로·교량 접속면과 구조물 기초·수위는 보존한다. 실제 발점과 접지 그림자, 조준·피킹과 미니맵을 새 지표에 연결했다.
- 계단 디딤판 끝에서 레이가 같은 위치의 수직 챌판을 우선하는 경우가 있었다. 실제 디딤판이 같은 지점에 있을 때만 보행 피킹을 허용했다. A11은 같은 층에 이어지는 작은 둔덕의 영향만 분리한다. 절벽, 단절된 물길, 교량 상하와 바위 차폐는 그대로 판정한다.
- 이전에 진행 중이던 연목은 기존 `yeonmok-world3d.json`을 읽는다. 신규 입장과 명시적 재도전은 `yeonmok-world3d-hybrid.json`을 읽으며 전투에 고도 판본을 기록한다. M3.2에서 비행 중 저장한 화살의 좌표·속도·ID, 기존 배우 자원과 발점을 브라우저에서 대조했다. 재도전으로 새 판본에 들어갔다. [저장 검증](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m33-evidence/save.json)

### 로컬 검수와 증거

- 결정론적 컴파일, 실제 Tiled 점 수정의 지표 재생성, 보호된 계단 접점의 충돌 오류, Minor 미사용 시 옛 패킷과 바이트 단위 일치, 기존 물길 편집·베이크 계약을 확인했다. 기존 전술 지도를 변경하지 않고 새 지면을 만들었다.
- 실제 연목 엔진의 분리된 전투 표본 15건에서 저각 차단, 곡사 통과, 최초 접촉, 반사, 다리 상하의 A11, 범위 피격, 설치·착지·소환을 확인했다. 별도 표본에서 이어진 둔덕 너머의 A11과 사이에 차단체가 있을 때를 비교했다. [XYZ 전투 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m33-evidence/combat.json)
- 독립 검수에서 동일 카메라의 실제 캡처 5쌍을 익명 비교했다. 목교·계단·경사로의 길 연결과 주요 소품 접지를 확인했다. 경사로와 초소 옆 절벽 상단의 노출 삼각 면이 줄었다. 경사로의 재질 직선 경계와 계단 일부를 가리는 수관은 두 판에서 모두 보였다. 아래 캡처는 고정 연출을 보존한 로컬 WebGL 화면이다. [경사로 전후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m33-evidence/ramp.jpg) · [계단](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m33-evidence/stairs.jpg) · [목교](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m33-evidence/upper-bridge.jpg) · [사당](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m33-evidence/shrine.jpg) · [북서 전경](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m33-evidence/sector-1.jpg)
- 지형 삼각형은 17,242→19,911개, 물리 삼각형은 3,559→8,750개, 활성 지형 패킷은 2,685,642→3,435,586B다. 같은 입장 화면의 컬러 패스 호출은 36회로 동일했고 총 삼각형은 144,637→147,306개였다. [평탄판 장면 통계](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m33-evidence/flat-views.json) · [Hybrid 장면 통계](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m33-evidence/hybrid-views.json)

- 실제 우클릭으로 상류 목교, 수레길 석교, 옛 초소 계단을 건넜다. 산문 경사로는 이동 중 승리 지점에 닿아 캠페인 규칙에 따라 정지했다. 이 경로 검사는 각 연결로 시작점에 배우를 배치한 분리 검수다. 회전 90°·180° 및 25°–80°에서 이동·피킹·미니맵·조준과 실발사를 검증했다. [연결로](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m33-evidence/routes.json) · [회전 입력과 발사 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m33-evidence/camera.json) · [실제 회전·사격 영상](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m33-evidence/rotated-play.mp4)

- 일반 주소의 새 프로필에서 실제 평사와 피격, 새 지표의 저장 재개와 나무꾼 사건을 진행했다. 연목은 7라운드에 완료했고 기존 XY 2장 강 건너 상여길로 이동했다. [캠페인 원자료](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m33-evidence/campaign.json) · [2장 도착](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m33-evidence/next-chapter.jpg)

- 상류 목교 먼 줌, 7인, 1,180×637, 48프레임 SwiftShader 표본에서 컬러 패스 드로 콜은 35회로 같았고 삼각형은 119,142→121,811개였다. 프레임 간격 중앙값·p95는 449.9/849.9→483.3/983.3ms, CPU 작업은 8.4/16.1→6.9/24.6ms였다. 실행당 한 표본이며 하드웨어 결과는 미측정이다. [평탄판 계측](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m33-evidence/flat-timing.json) · [Hybrid 계측](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m33-evidence/hybrid-timing.json)

- Tiled 1.11.2의 실제 내보내기를 재컴파일해 활성 패킷과 바이트가 일치했다. 같은 Tiled 스크립팅 API로 테스트 복제본의 국소 제어점을 저장하고 다시 열어, 월드 XY (6.4, 33.6)m의 지면 −0.15m와 기존 XY 지형 판본 보존을 확인했다. [Tiled 실행 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m33-evidence/tiled-native.json)

[제작과 재현](https://github.com/sys8994/honro/blob/d7370875e8929c6147f3e303da137ccb977ddfe8/game/docs/topview/WORLD_3D_PRODUCTION_SOP.ko.md#연목의-minor-elevation-저작-m33). 필요한 빌드와 Tiled 소스 계약을 통과했다. 대화상자를 통한 Tiled 메뉴 조작, 하드웨어 GPU 및 모바일 실기는 미검증이다.

### 공개 배포

런타임 `f4404ead55323eccbe1821f9665e334cfead1e1a`가 master에 반영됐고 2026-12-01 01:38:32 KST에 Pages 배포를 완료했다. Cloud의 공개 주소 직접 접속은 HTTP 403이다. 같은 커밋의 공개 Actions에서 활성 파일 바이트를 대조한 뒤 일반 진입과 검토판, 실제 XYZ 발사와 최초 접촉, 기존 XY와 비행 중 XYZ 저장 재개, 재도전 지표 판본 변경, 신규 연목에서 2장 연결을 검증했다. 자유 카메라의 회전·이동·조준·피킹과 터치 충전 해제, 한 손가락 인계 및 핀치도 통과했다. [Pages](https://github.com/sys8994/honro/actions/runs/46463617363) · [공개 브라우저 검수](https://github.com/sys8994/honro/actions/runs/46463619909/job/142006212465)


## M3.2 · 자유 카메라

실행 기준은 `origin/master`의 `ea1f7b84` 및 [후속 기획 5절](WORLD_3D_POST_M3_PLAN.ko.md#5-m32--자유-카메라-후속-별도-작업)이다. 작업 브랜치는 `codex/world-3d-m32`다.

1. 연목 장면의 PerspectiveCamera와 기존 카메라 추적을 재사용한다. 실제 시점으로 이동·조준·피킹 및 미니맵을 계산하고, 회전 상태를 전투 저장에서 분리한다.
2. Ctrl 좌드래그와 두 손가락 회전·핀치, 기본 시점 복귀를 기존 포인터 처리에 연결한다. 해제·취소·턴 전환, 이야기 연출의 구도와 사용자 시점 복귀를 집중 검증한다.
3. 실제 브라우저 입력과 같은 월드 방위각·충전으로 전후 탄도를 대조한다. 기본·반대·저각·고각 화면과 영상, 공개판 검수 근거를 남긴다.

### 채택한 동작

- Yaw는 한 바퀴를 순환한다. Pitch는 25~80°, 기본 44°이며 FOV는 38°다. Ctrl 좌드래그 또는 두 손가락 중심 이동으로 화면 중심 지점을 돌린다. 데스크톱 감도는 가로 0.36°/px와 세로 0.28°/px다. 기본 시점 복귀 버튼은 화면 중심·줌을 유지한 채 각도를 되돌린다.
- 터치는 화면 갱신에서 두 좌표를 함께 읽는다. 중심 이동 12px와 손가락 간격 변화 10px부터 우세 동작을 판별하고 해제까지 유지한다. 모달·턴 전환·브라우저 포커스 상실 시 해당 포인터와 남은 갱신을 해제한다.
- 이동·지면 조준은 카메라의 실제 광선과 월드 충돌을 사용한다. 패닝과 줌에는 조작용 수평면을 쓴다. 미니맵은 북쪽 고정이며 사각 프러스텀의 지표 투영을 맵 안으로 자르고, 실제 카메라의 보는 방향을 표시한다.
- 사용자 각도는 장면에만 보관한다. 대사와 증원 삽입 연출은 기본 시점을 사용한 뒤 사용자 각도로 복귀한다. 전투 추적·초상·미니맵은 사용자 각도를 유지한다. 새 장과 저장 재개는 기본 각도로 시작한다. 지면에 닿을 수 있는 위치는 카메라 높이를 0.35m 이상 확보한다.

### 로컬 검수

- 데스크톱 기본 44°, Yaw 90°·180°, Pitch 25°·80°를 Ctrl 좌드래그로 확인했다. 중심과 줌은 회전 전후 같았다. 복귀 버튼, 90°에서 화면 오른쪽 이동·키 해제 후 정지, Z·Shift, 실제 레이의 우클릭 목적지, 화면 밖에서 놓기, 피킹·조준, 휠과 북쪽 고정 미니맵을 확인했다. [기본](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m32-evidence/default.jpg) · [90°](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m32-evidence/yaw90.jpg) · [180°](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m32-evidence/yaw180.jpg) · [25°](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m32-evidence/low.jpg) · [80°](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m32-evidence/high.jpg) · [회전과 실발사 영상](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m32-evidence/camera.mp4)
- 실제 연목 전투 복제에서 동일한 A01 방위각 30.891686°·충전 60%로 발사했다. 회전 전후의 예측·최초 실제 접촉 XYZ와 피해 75가 같았다. UI로 90°에서 적을 다시 겨누고 발사한 검수에서도 마지막 표시 각도·충전과 실제 발사, 예상과 실제 최초 접촉이 일치했다. [발사 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m32-evidence/shot.jpg) · [좌표와 입력 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m32-evidence/camera.json)
- 이야기 시작은 정상 캠페인 UI로 통과했다. 이어 현재 장의 기존 대사 한 줄을 재생하는 격리 검수에서 90° 사용자 각도가 기본 연출 각도로 바뀌고, 대화 종료 뒤 각도·중심·줌이 돌아왔다. 격리 대사 검수에서 퀘스트를 진행하지 않았다. 기본 진입과 실발사, M3.1 설정·저장 복원·연속 이동 회귀, 공간·충돌·탄도 17건 및 빌드도 통과했다. [연출 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m32-evidence/story.jpg)
- 터치 에뮬레이션에서 두 손가락 평행 이동, 핀치 잠금, 취소 후 한 손가락 패닝과 기본 시점 복귀가 동작했다. 51.84°로 회전한 실제 터치 플레이에서 조준 패드와 160ms 충전 갱신 제한을 적용하고 마지막 표시와 실발사의 XYZ 접촉을 대조했다. [터치 회전](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m32-evidence/touch-orbit.jpg) · [제스처 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m32-evidence/touch-camera.json) · [터치 실발사](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m32-evidence/touch.json)
- 북서 외곽에서 작도용 삼각 단면 이음새가 드러나고, 낮은 시점에서 가까운 수관이 화면을 더 가린다. 제작 자산의 후면 표현과 별도로 카메라 중심 제한과 경계에서의 유효 입력을 검증했다. 실제 모바일 기기와 하드웨어 GPU는 미측정이다. [외곽 캡처](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m32-evidence/edge.jpg)

- §5.4 추가 검수에서 Ctrl 좌드래그 중 우클릭을 눌렀다 떼도록 했다. 시점은 12.6° 회전했고 이동 경로·이동력·발사 상태는 그대로였다. Chromium의 두 손가락 회전 중 하나만 떼었을 때 남은 손가락이 화면을 패닝했다. 이때 각도·줌·배우 위치를 유지했고 다음 핀치에서 각도가 바뀌지 않았다. [입력 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m32-evidence/gesture-closeout.json)
- 회전 90°에서 전장에 포커스한 상태로 Space를 눌러 충전하고 떼어 실제 투사체가 발사됐다. XY 비행 중 저장을 Full 3D에서 재개해 발사·투사체 ID, 자원과 XYZ 마이그레이션을 확인했다. [Space 입력](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m32-evidence/space-release.json) · [저장 복원](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m32-evidence/save-resume.json)

카메라 브라우저 검수는 저장소를 HTTP로 제공하고 `python topview/tests/m32_camera.py --base http://127.0.0.1:39261/ --out _local/m32-camera`로 재현한다. `--mobile`은 제스처, `play_chapter.py --entry-only --mobile --orbit --charge-frame-ms 160`은 회전 상태의 실제 터치 발사를 확인한다.

### 원격 반영과 공개 검수

[작업 브랜치](https://github.com/sys8994/honro/tree/codex/world-3d-m32)에 구현과 브라우저 증거를 반영했다. 최신 기예 기획을 보존하며 master `5869cce98cd94d4c6684194fff314805eea6eda5`에 통합했다. 2026-12-01 01:01:16 KST에 Pages 배포가 성공했다. Cloud에서 운영 주소에 직접 접근하면 HTTP 403이므로 공개 Actions에서 같은 SHA의 제공 파일을 대조했다. 공개 3D 검토판, 기본 주소의 XYZ 실발사, 기존 XY 저장 재개, 신규 연목 클리어 후 2장 연결, 회전 상태 PC·터치 이동과 발사, 두 손가락에서 하나로 전환 후 핀치를 검증했다. [Pages 배포](https://github.com/sys8994/honro/actions/runs/46456339715) · [공개 브라우저 검수](https://github.com/sys8994/honro/actions/runs/46456341663/job/141980271368)

같은 공개 검수에서 XY 모드의 패닝 도중 Tab 교대 한 항목은 실패했다. 동행 변경 직후와 다음 물리 틱의 입력 초기화가 패닝 소유권을 조기에 반납했다. 일반 패닝은 교대 후에도 버튼을 뗄 때까지 이어지게 하고, 궤도 회전·핀치와 모달·포커스 취소는 기존 해제 계약을 따른다. 로컬 공개 경로 복제에서 10장 XY 패닝·Tab·수비 후 재추적, 1장 터치 원근 설정이 통과했다. 보완판 `167454fa9`에서 동일 조작과 2·5·8·10장의 대표 진입·재개를 공개 검사에서 통과했다. [보완 Pages](https://github.com/sys8994/honro/actions/runs/46460344274) · [보완 공개 검수](https://github.com/sys8994/honro/actions/runs/46460345584/job/141994533032)

## M3.1 · 피격과 조준·이동 조작

기준은 `origin/master`의 `244db5a8` 및 [후속 기획 3·4절](WORLD_3D_POST_M3_PLAN.ko.md)이다. 작업 브랜치는 `codex/world-3d-m31`이다.

1. 지상 몬스터의 공격 전용 피격체와 급락시 착지 범위를 구현한다. 동일 높이와 층이 다른 지형에서 예측·실발사 일치 및 지형 차단을 검증한다.
2. 조준 표시와 유지형·전환형 입력, 조준·충전 설정을 연결한다. 키보드의 정지·반전과 우클릭 경로 갱신을 브라우저 실제 입력으로 확인한다.
3. 운영 기본 진입의 진입·실발사·저장 복원과 변경 범위를 검수해 master에 통합한다. Pages에서 실행 SHA 및 공개 검수 결과를 확인한다.

XYZ 발사와 저장 계약, 카메라, 지도 고도 및 미술 세션을 보존한다. 실기 접근 여부와 관측 결과를 검수 기록에 남긴다.

### 구현과 채택

- 지상형 적의 실루엣 하단을 실제 지지면까지 내리고 수평 허용 반경을 20% 넓혔다. 지형과 같은 시점이면 지형이 우선한다. 지상 혼령에게 실제 평사가 기존 하단 0.53m 아래인 0.447m에서 닿아 피해를 주었다. 공중 까마귀는 저지대 사선에서 빗나갔고 공중 높이의 사선에 맞았다.
- 급락시는 기존 단일 대상과 정밀 보너스를 유지한다. 반경 44수평단위(0.391m)의 실제 착탄 주변에서 적의 외곽이 겹치는지 검사한다. 0.56m 이내라도 실제 상판·장애물이 사이를 막으면 해당 면과 피격 후보가 제외된다. 고지 착탄, 외곽 중첩, 석교·목교 상하 분리, 예상·실제 XYZ 일치를 격리 전투에서 확인했다.
- Z 전환과 Shift 임시 조준을 땅의 분절 링·방향 표시, 버튼과 원형 패드에 연결했다. 화면 기준 초당 키보드 39.6°, 패드 105°로 회전한다. 상세 조작에서 회전 25~250%와 충전 40~160%를 저장한다. 충전 기본값은 M3의 78%이며, 마지막 표시 프레임과 발사값이 같다.
- 키보드의 90° 방향 전환은 약 87ms 기준이다. 정지 상태의 첫 입력과 정반대 전환은 즉시 처리한다. 우클릭 누름에 이동을 시작하고, 유지 중 0.30m 변화와 95ms 간격으로 경로를 갱신한다. 유효 목표만 550ms 지면 표시를 남긴다. 해제는 마지막 유효 경로까지, 조준·충전·수동 이동·배우/턴 교대·일시 정지는 주문을 취소한다.
- 검수 모드에서 실제 공격 피격체, 충돌 패킷, 예상·최근 착점을 개별로 표시한다. 네이티브 적용 과정에서 설정 화면이 이전 발행 메뉴 모듈을 불러오는 문제를 확인해, 기존 발행 모듈의 등록 순서를 유지하면서 현재 메뉴 소스를 빌드에 포함했다.

### 검수와 배포

연목 기본 주소에서 신규 여정, 정상 표시와 실발사, 기존 XYZ 저장 재개를 검사했다. 터치 에뮬레이션에서는 충전 중 화면 갱신을 160ms로 제한하고 마지막 실제 표시 각도·충전 및 최초 접촉이 발사와 같은지 비교했다. 독립 전투 표본과 전장 플레이는 아래 증거에서 구분한다. 신규 로컬 여정은 7라운드에 연목을 완료하고 2장 강 건너 상여길로 전환했다. 하드웨어 GPU·모바일 실기는 이 환경에서 미측정이다. [캠페인 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m31-evidence/campaign.json) · [2장 도착](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m31-evidence/desktop-next-chapter.jpg)

- 지형·공간·탄도 검사 24건, 실제 연목 런타임의 격리 전투 15건을 통과했다. 우클릭으로 목교·석교·초소 계단을 따라 걸었고 산문 비탈에서 장 종료를 확인했다. 격리 전투에서는 급락시 조준 원 밖 0.30m에 몸통 중심이 있어도 외곽이 걸린 혼령이 비정밀 피해 20을 받았다. [충돌·피격 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m31-evidence/combat.json) · [현장 통행](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m31-evidence/routes.json)
- 실제 입력으로 Z 반복 무시, Shift 복귀, 키 해제 뒤 좌표·이동력 보존, 설정 저장·복원·기본값, 우클릭 유지·갱신·화면 밖 해제, 좌드래그·휠·미니맵을 확인했다. 이동력 1 표기 단위당 보행 15를 유지했다. [조준](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m31-evidence/aim.jpg) · [목적지](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m31-evidence/right-hold.jpg) · [설정](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m31-evidence/settings.jpg) · [실제 입력 영상](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m31-evidence/controls.mp4) · [입력 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m31-evidence/controls.json)
- 검수 모드의 세 토글을 실제 전장에서 켰다 껐다. 충돌 표면 8그룹, 지상·공중 피격체와 예상 착점이 표시됐고, 끄면 해당 도형이 해제됐다. [개발자 표시](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m31-evidence/diagnostics.jpg) · [표시 및 해제 확인](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m31-evidence/diagnostics.json)
- XY에서 저장한 비행 중 화살을 기본 주소에서 같은 발사·투사체 ID와 자원으로 이어서 XYZ로 복원했다. [저장 이행](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m31-evidence/xy-save.json)
- 터치 에뮬레이션의 첫 조준 스텝은 화면각 0.583°였고 패드를 놓은 뒤 각도는 고정됐다. 160ms 갱신 제한에서 마지막 표시 충전 83.06%와 실제 발사값, 화면 예측과 최초 XYZ 접촉이 일치했다. [터치 명중](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m31-evidence/touch-hit.jpg) · [발사 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m31-evidence/touch.json)
- 광역 회귀 검사 `npm run test:runtime-contracts`는 기존 `shared/build.mjs`의 승인 이력 해시 불일치에서 멈췄다. 기준 master에서도 파일 값은 동일했다. M3.1의 Pages 공개 검수는 기존 전장 진입·저장·전투 검사와 조작 검사를 수행한다.

브라우저 재현은 저장소 루트에서 HTTP 서버로 기본 주소를 연 뒤 `python topview/tests/m31_controls.py --base http://127.0.0.1:8000/ --out _local/m31-controls`를 실행한다. 전투 판정은 `node --test topview/tests/skill-r-rules.test.mjs topview/tests/full3d-skill-effects.test.mjs`로 재검사한다. Cloud의 운영 URL 직접 요청은 HTTP 403을 반환해 실제 공개판은 GitHub Actions에서 검증한다.

공개 코드 커밋은 `3294b1d9df7552c518057f6a55ac059b45a0eb57`이다. 최신 master 기획 변경 `3e9e3b4ed`를 병합한 뒤 반영했다. [운영 주소](https://sys8994.github.io/honro/) · [Pages 배포](https://github.com/sys8994/honro/actions/runs/46441009695) · [최초 공개 검수](https://github.com/sys8994/honro/actions/runs/46441011588)

최초 공개 검수에서 발행 파일 대조·별도 검토판·XY 저장 재개와 2·5장 진입은 통과했고, 기본 주소의 XYZ 격리 전투·신규 여정·조작 검사에서 실패했다. 최초 실패의 상세 로그 접근이 막혀 개별 원인은 확인하지 못했다. 공개 검사에서 이후의 실패 예외와 진입 상태를 Actions 주석에 남기고, 서로 독립적인 검사가 앞선 실패 뒤에도 실행되도록 보완했다.

동일 런타임의 검수 커밋 `368e4d6b9d146d70d539e888e551927cb191b434`로 Pages 배포 및 공개 검수를 모두 통과했다. 운영 자산 바이트 대조, 연목 신규 프로필 실발사·저장 재개·2장 연결, XY 저장의 XYZ 복원, 터치 저프레임 발사, 조준 설정·우클릭 연속 이동, XY 카메라·포인터, 2·8장 및 5·10장의 진입·저장 재개를 확인했다. [재배포](https://github.com/sys8994/honro/actions/runs/46442522697) · [최종 공개 검수](https://github.com/sys8994/honro/actions/runs/46442524553)

## M3 · 기본 Pages 진입과 포격 조작

실행 기준은 [전환 기획서 11절](WORLD_3D_TRANSITION.ko.md#11-m3--포격-플레이-개선-및-기본-pages-진입-최신-사용자-결정)의 `9e04545d73bf5732c80b65b3d7a812db4259a294`다. [작업 브랜치](https://github.com/sys8994/honro/tree/codex/world-3d-m3)

1. 기본 주소의 1장에 M2 XYZ 전투를 켜고 ART-1·2를 연결한다. 실제 진입·발사·XY 저장 이행·2장 전환을 확인한 뒤 중간 발행한다.
2. 지표면 투영선, 몬스터 공격 피격체, 예상 피해 표시, 충전과 발사 동기화를 검증한다.
3. 대표 탄 하나를 예측하고 A04와 AP01에 방위각·고도각 산개를 적용한다.
4. 실제 전투 및 영향 범위를 집중 검수하고 성능을 인계한 뒤 최종 발행한다.

### 11.1 · 기본 진입 및 ART-1·2

[기본 주소](https://sys8994.github.io/honro/)의 제목·캠페인·운영 저장 키 `honro-topview-1-profile-v1`를 이어 쓴다. [별도 연목 검토판](https://sys8994.github.io/honro/topview/world3d.html)의 저장은 `honro-yeonmok-world3d-review-v1`에 유지한다. 2장 이후는 기존 XY 경로를 사용한다. 기존 XY 표현 검사에는 별도 저장을 쓰는 `?view=xy` 진단 주소를 지정했다.

미술 기준 `68e86e43829cb8569ba789f03aa106b1d8056cdb`의 조명·룩 모듈을 그대로 가져와 M2 장면에 연결했다. 정적 그림자와 접지, 시간대 색을 적용했다. M2의 전투·카메라·좌표계를 유지했다. [ART-1·2 인계](WORLD_3D_ART_STATUS.ko.md)

Cloud Chromium에서 기본 주소의 평사가 실제 적에 명중했고, 입력값으로 다시 예측한 최초 접촉점과 실탄의 XYZ가 일치했다. 이 단계에서는 이전 충전 동작을 유지해 마지막 표시값과 발사값은 달랐다. 공개 URL의 Cloud 직접 요청은 403을 반환해 Pages 공개 검증 워크플로를 사용한다. 하드웨어 GPU 및 모바일 실기는 미측정이다.

실제 XY 전투에서 저장한 비행 중 화살을 기본 주소의 ‘이어서 걷기’로 복원했다. 라운드·활성 배우·좌표·체력·기력·미니맵 설정과 화살 ID를 유지했고, 화살은 버전 1 XYZ로 이어졌다. 검토판 저장 키에는 쓰지 않았다. 연목의 15:30 조명과 1024px 그림자 베이크를 확인했다. 빌드와 지형·충돌·탄도 검사 15건이 통과했다. [XY 저장 이행 자료](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m3-evidence/promotion.json) · [조명 및 복원된 화살](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m3-evidence/production-lighting.jpg) · [기본 주소 실발사](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m3-evidence/production-first-hit.jpg)


중간 구현 `ec06ca7b9a3c9797e6dbf8f07b47aefcd4f2ec10`을 master에 반영했고 08:00:47 UTC에 Pages에 발행했다. 공개 검증에서 기본 주소의 자산 체크섬, XYZ 발사와 기존 XY 저장 불러오기를 확인했다. 로컬에서 기본 주소의 연목을 실제 조작으로 6라운드에 완료해 2장 강 건너 상여길로 진입했다. [Pages](https://github.com/sys8994/honro/actions/runs/46377800083) · [공개 검증](https://github.com/sys8994/honro/actions/runs/46377801126) · [캠페인 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m3-evidence/production-campaign.json) · [2장 진입](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m3-evidence/production-stage2.jpg)

### 11.2 · 조준과 발사

- XYZ 예상 경로를 따라 지표·상판·수면에 낮은 대비의 실선을 그린다. 지형 차폐는 깊이로 처리하고 13cm 이상의 급격한 높이 변화에서는 선을 끊는다.
- 소형 몬스터의 직접 투사체 접촉 반경과 윗부분을 넓혔다. 몸체와 확장한 접촉점 사이에 지형이 있으면 원래 몸체 접촉만 허용한다. 이동·정밀·폭발·장판은 기존 형상을 참조한다. 실제 연목에서 산개·멧돼지 0.45/0.80/1.40m의 여섯 조합을 맞혔다. 저각의 절벽 차단과 곡사 착탄, 두 교량의 상판·수면 투영도 확인했다. [집중 검사 11건](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m3-evidence/aim-fixtures.json)
- 복제 전투에서 대표 탄이 실제로 피해를 줄 적을 계산한다. 무작위 부탄은 강조에 포함하지 않는다. 모델의 피격 예고는 황색, 실제 피격은 적색이며 둘 다 원본 재질을 공유 변경하지 않는다.
- 연목에서 충전 진행률을 기존의 78%로 조정했다. 포인터를 놓으면 같은 배우·기예의 마지막 렌더 방위각과 충전율로 즉시 발사한다. 렌더 이전의 짧은 입력은 시작 방위각·0%를 사용한다. 데스크톱 실입력의 25.32377%와 방위각 29.97871°가 게이지·예측·실탄에서 일치했고 최초 충돌 오차는 0m였다. [입력 원자료](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m3-evidence/aim-desktop.json)


저프레임 터치 검사에서 충전 중 렌더 시작 간격을 최소 160ms로 제한했다. 실제 포인터 해제에서 81.71559%와 방위각 32.16283°가 화면·실발사에서 일치했다. 황색 예고, 명중 및 최초 XYZ 접촉도 일치했다. [저프레임 터치 원자료](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m3-evidence/aim-touch-low-fps.json) · [지표 투영과 예고](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m3-evidence/aim-ground-and-forecast.jpg) · [실제 평사 영상](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m3-evidence/aim-and-hit.mp4)

### 11.3 · 대표 탄과 입체 산개

대표 탄 하나를 실제 엔진으로 계산한다. 반사와 귀환에서 같은 탄을 이어 그리고 산개사 부탄, 칠성추혼 분열 후, 반탄파 파생 탄은 별도로 스텝하지 않는다. A04의 프리뷰는 중심 발사만 생성한다. 실발사는 중심 하나와 좌우 ±22.5°·위아래 ±10°의 타원에 면적 균등 분포하는 부탄으로 구성한다. AP01의 0.5초 간격, 발수와 피해를 유지하며 후속 발사마다 방위각 ±2°와 고도각 ±2.5°를 적용한다. 실제 난수와 대기열 복원에서 다음 발사의 벡터가 일치했다. 2장 이후에는 기존 평면 팬 사격을 사용한다. [기예 정책](PROJECTILE_FLIGHT.md#m3-연목-사격) · [산개·연발 복원 검사](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m3-evidence/combat.json)

연목 입구의 실제 조작에서 시험용 경지 8 산개사와 경지 4 연속 시위를 장착했다. 대표 경로만 그린 뒤 한 묶음 10발, 후속 네 묶음 40발을 발사했다. 마지막 표시와 실발사는 42.19%, 방위각 30.89°였다. [조준·산개·연발 영상](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m3-evidence/scatter-volley.mp4) · [비행 프레임](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m3-evidence/scatter-flight.jpg) · [실발사 벡터](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m3-evidence/scatter-volley.json)

### 11.4 · 검수와 성능 인계

TypeScript 검사, 빌드, 지형·탄도 검사 24건, 분리 전투 13건과 등록부 106건을 통과했다. 대표 탄의 최초 접촉 79건과 비교 가능한 종점 94건에서 XYZ 오차는 0m다. 같은 절벽에서 저각 차단과 곡사 적중, 층별 좁은 범위 피해, 막힌 사선의 AI 발사 거부 및 재사용도 확인했다. 실제 연목 남쪽 구간에서 한 방향으로 쏜 25% / 50% / 100% 충전의 수평 이동은 평사 6.96 / 7.75 / 21.64m, 급락시 5.02 / 8.32 / 18.92m였다. 중간 세기 두 사격은 전복된 수레에서 멈췄다. [등록부](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m3-evidence/registry.json) · [경로별 거리와 시간](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m3-evidence/combat.json)

같은 분리 런타임 검사에서 대표 탄 최적화 전후 CPU 표본은 산개사 25.6 → 1.8ms, 칠성추혼 138.4 → 5.5ms, 반탄파 2.4 → 2.0ms였다. 한 번씩 실행한 Cloud 표본으로 기기별 분산은 미측정이다. 테스트의 막힌 사선 15후보 계산은 100.9ms였고 같은 턴의 재조회는 기존 결과를 재사용했다. 분리 평사 재생 1건은 26.5ms로 기록했다. 이 값은 여러 120Hz 스텝을 한꺼번에 실행한 합계다. 실제 산개사 33개 비행 프레임의 CPU 장면 갱신·제출 중앙값은 7.1ms, 투사체 표시 준비 중앙값은 0.2ms였다. 44 드로와 133,260 삼각형이 중앙값이다. 장면 처리 959ms의 순간 지연도 기록됐으며 원인은 분리하지 못했다. SwiftShader와 화면 녹화가 동작한 표본이다. [프리뷰 전후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m3-evidence/preview-timing.json) · [실제 평사 구간](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m3-evidence/aim-and-hit.json) · [실기 재현법](WORLD_3D_PRODUCTION_SOP.ko.md#m3-기본-진입과-조준-검수)

기존 `tests/skill-redesign.mjs`의 실패 7건은 중간 발행 기준을 별도 체크아웃해 동일하게 재현했다. 피해 기대값과 별도 구형 경로 검수가 해당한다. M3에 필요한 연목의 실제 산개·연발은 위 분리·브라우저 검사로 확인했다. 통합 M3의 780M 실기와 모바일 하드웨어 FPS는 미측정이다. 프레임을 제한한 터치 검사는 Cloud Chromium의 입력 회귀 검사 범위다.


M3 구현 `5431c1697bce02d827247ee98fb26d46f30dbfe8`은 08:19:43 UTC에 Pages에 발행됐다. 공개 자산 대조 후 검토판의 지형 패킷 요청이 HTTP 503을 받아 첫 공개 브라우저 검증이 중단됐다. 지형 패킷에 한해 502·503·504를 250ms 및 750ms 뒤 다시 요청하도록 보완했다. 같은 주소에 일시적 503을 주입한 로컬 검토판에서 응답 503 → 200, 실제 WebGL 진입과 저장 분리를 확인했다. [첫 공개 검증 기록](https://github.com/sys8994/honro/actions/runs/46380387159/job/141717804761) · [503 복구 원자료](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m3-evidence/review-packet-retry.json)


회복 보완판 `4523d9491286587e8a98866c90030c7e24be2b3d`의 Pages 발행은 08:26:15 UTC에 성공했다. 공개 검토판, 기본 진입의 XYZ 발사, 운영 XY 저장 이행, 데스크톱·터치 조준과 발사는 공개 주소에서 통과했다. 이후 장 공개 묶음은 종료 코드 1로 실패했다. 같은 빌드의 로컬 2·8장 데스크톱과 5·10장 터치에서 이동·실발사·새로고침 뒤 저장 재개를 확인했고 5장의 기존 XY 투사체 사례 55건도 통과했다. 공개 검사를 입력 장치별로 분리하고 장·브라우저·HTTP 실패 정보를 표시하도록 했다. 공개 파일 대조가 통과한 경우 각 검사를 독립적으로 실행한다. [Pages](https://github.com/sys8994/honro/actions/runs/46381374267) · [공개 검증](https://github.com/sys8994/honro/actions/runs/46381375107/job/141721032535) · [이후 장 데스크톱](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m3-evidence/later-fields-desktop.json) · [이후 장 터치](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m3-evidence/later-fields-touch.json)


#### 최종 Pages 확인

master `e28dc2feb5fa9b65aff79344fe16c921851b4205`의 Pages 발행은 2026-11-30 08:35:09 UTC에 성공했다. 공개 파일 대조, 별도 3D 검토판, 기본 주소 XYZ 실발사·최초 접촉, 운영 XY 저장 이행, 데스크톱과 터치 입력, 2·5·8·10장의 이동·발사·재개 및 XY 투사체 사례가 마지막 공개 실행에서 통과했다. [최종 Pages](https://github.com/sys8994/honro/actions/runs/46382573086) · [최종 공개 검사](https://github.com/sys8994/honro/actions/runs/46382574093/job/141724941694)

마지막 공개 워크플로의 전체 상태는 XY 카메라 단계의 종료 코드 1로 실패했다. 같은 런타임 바이트를 쓴 직전 공개 실행에서 XY 카메라·포인터·작업자 검사를 통과했고, 최종본의 로컬 XY 카메라도 통과했다. 공개 러너의 카메라 실패 원인은 공개 주석에서 확인되지 않았다. 두 공개 실행과 로컬 확인을 함께 기록한다. 이 기록은 작업 브랜치에 반영했다. [직전 공개 실행](https://github.com/sys8994/honro/actions/runs/46381375107/job/141721032535) · [최종 로컬 카메라](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m3-evidence/xy-camera-local.json)


### M3 보완 · 장 진입과 자산 응답

조사 기준은 공개 master `e28dc2feb5fa9b65aff79344fe16c921851b4205`와 M3 작업 브랜치 `239135e56ed3faf7a8c330ca89dd1a03462a34fa`다. 기준 두 커밋의 차이는 검수 기록과 카메라 원자료였다.

- **1장.** 사용자에게 공개 기본 및 `?view=xy`가 주막 이후 ‘길을 불러오지 못했습니다’를 표시했다. 과거의 XYZ 전용 패킷 503은 확인된 별도 사건이다. 이번 사용자의 실패 응답은 확보하지 못했다. 공개 기준판의 신선한 브라우저 진입 12회에서는 네 경로가 모두 열렸다. 기준 코드를 로컬 서비스에서 열고 공통 지도 `/topview/data/yeonmok.json`의 첫 응답을 503으로 주입하자 두 경로 모두 같은 문구를 표시했다. 예외는 `loadField → load → Error: data/yeonmok.json 503`였다. [기준판 공개 재검증](https://github.com/sys8994/honro/actions/runs/46405032604)
- **2·5장.** 사용자가 본 과거 공개 이미지 디코딩 실패의 원본 응답 URL과 HTTP 상태는 접근 가능한 Actions 주석에서 확보하지 못했다. 로컬에서 1·2·5장에 등록된 서로 다른 이미지 50개를 모두 디코딩했다. 실제 2장 이미지 `/topview/assets/actors/bearing-funeral_bier.webp`에 503, 실제 5장 이미지 `/topview/assets/props/fall_gate.webp`에 손상된 바이트를 담은 200 응답을 각각 주입했다. 두 경우 `Image.decode → EncodingError: The source image cannot be decoded.`로 장 진입이 중단됐다. [공개 실행 46382574093](https://github.com/sys8994/honro/actions/runs/46382574093) · [공개 실행 46381375107](https://github.com/sys8994/honro/actions/runs/46381375107) · [수정 전 주입 원자료](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m3-evidence/entry-fault-before.json)
- **보완.** 공통 장 지도와 필수 전장 이미지 요청에서 502·503·504를 최대 두 번 같은 주소로 재요청한다. 필수 전장 이미지는 HTTP 응답을 확인한 뒤 기존 브라우저 디코더에 넘긴다. 정상 HTTP 응답의 디코딩 오류는 한 번 새로 받는다. 오류에는 로딩 단계·절대 URL·HTTP 상태·원래 예외가 남는다. 네 주입 사례가 두 번째 정상 응답으로 모두 열렸고 404는 한 요청에서 오류로 남았다. 기존 XYZ 전용 패킷의 재시도 횟수와 간격, 2D/3D 자산과 저장 키를 유지한다. [복구 원자료](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m3-evidence/entry-fault-after.json) · [404 원자료](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m3-evidence/entry-missing-after.json)

수정본의 로컬 Chromium에서 신규 1장 실제 명중과 비행 중인 XY 저장의 XYZ 재개를 확인했다. 패키징 결과는 1,017개 파일, 114.2MiB다. Cloud의 직접 공개 URL 접속은 프록시 403으로 차단돼 공개 주소 검증은 Actions에서 실행한다. 접근 가능한 하드웨어 GPU 및 모바일 실기기가 없어 실기 조준·발사 지연은 미측정이다.


## M2 · 공통 XYZ 전투

기준 `7b18bfc060be6f1f2de9300c9bde577a30cbe4e6`. 실제 3D 전투는 [Full 3D 연목 검토판](https://sys8994.github.io/honro/topview/world3d.html)의 1장에 적용한다. 운영 기본 주소와 2장 이후는 이전 XY 전투를 이어간다. 기존 탑뷰 저장 키와 검토판 저장 키를 보존하며, M1 검토판의 비행 상태는 저장 좌표와 남은 기예 단계를 이용해 버전 1 XYZ로 이행한다. 과거 가상 고도에서 실제 높이와 속도를 복원할 수 없으므로 M1 변환의 고도는 발점과 기예 데이터로 추정한다.

- **좌표와 지형**. 수평 XY, 위 Z는 미터다. 한 셀 1.6m, 고도 단계 1.5m이며 Three.js에는 `(X,Z,Y)`로 넘긴다. 기존 평면 보행과 캠페인 위치는 저작 좌표를 사용한다. 충돌은 Tiled의 지층·연결로·개울과 소품의 단순 형상으로 별도 베이크했다. 고정 4m 셀에 단순 삼각형 3,559개를 인덱싱하고 구 스윕으로 최초 접촉점·법선을 구한다. 목교와 석교의 상판, 난간, 교각, 물 높이는 따로 질의한다. `?collision=1`에서 형상을 표시할 수 있다. 수관·풀·VFX는 비충돌이다.
- **기예**. 충전량에 따른 초속과 정해진 고도각으로 발사하며 기존 120Hz 전투 스텝에서 중력·바람·항력이 작용한다. Type A는 접촉할 때 발동한다. Type B는 지정한 시간 또는 실비행 거리에서도 발동한다. 12초·월드 경계의 안전 소거는 기예 발동과 구분한다. 빙호와 반탄파는 실제 법선으로 반사하며 잔여 스텝·수명 예산을 사용한다. 급락시는 정점 뒤 중력이 강해진다. 휘겸은 실제 경로와 지지면을 검사한다. 표면 설치와 공중 소환, 직접 피해와 경로 피해를 구분한다. [기예 전수표와 정책](PROJECTILE_FLIGHT.md#full-3d-연목-m2-기예-정책)
- **조준과 피격체**. 예측은 독립 전투 복제본에서 같은 발사·충돌·피해 코드와 난수를 사용한다. 적 AI도 도달이나 예상 피해를 확인한 뒤 발사한다. 기존 44단위 정밀 계수는 급락시의 실제 착점에 사용한다. 평사·급소시 등의 직격은 실제 궤적이 피격체 중앙을 통과하는지로 정밀 계수를 판단한다. 최초 실제 평사 영상에서 사냥개 등보다 높은 곳을 맞는 문제를 발견해 GLB 몸통·머리의 실제 표본을 측정했다. 소·중형 네발짐승은 몸통과 머리에 소수 캡슐을 사용한다. 날짐승은 비행 높이에서 검사한다. 설오의 발사점은 릴리스 자세의 활 높이를 반영한 1.26m다.
- **표시와 미술 인계**. 화살·호리병·진목, 예상 궤적과 주요 지면 효과는 공용 3D 장면의 월드 좌표를 사용한다. 기존 HUD·음향과 일부 2D 효과 표현을 계승했다. 재질이나 리그를 교체해도 물리 형상은 저절로 바뀌지 않는다. 배우·구조물의 큰 실루엣, 엄폐 높이, 다리의 개구 또는 무기 소켓이 달라지면 충돌·발사점 변경을 메인 세션에 인계한다. [미술 분담 계획](WORLD_3D_ART_PLAN.ko.md) · [제작·검증 명령](WORLD_3D_PRODUCTION_SOP.ko.md)


### 실제 검수와 성능

- **캠페인 실제 입력**. 보정판에서 조준·충전·평사 명중과 저장 재개를 확인했다. 수레·증언·까마귀 습격·능선을 거쳐 6라운드에 연목을 끝내고 2장 강 건너 상여길에 들어갔다. 별도 실제 발사 영상에서 충전 11.26%의 예측과 실발사의 최초 XYZ 접촉이 (11.041, 26.620, 0.857)m로 일치했다. Cloud의 마지막 표시 프레임은 다른 충전량을 보여 두 값을 따로 기록했다. [실제 전투 영상](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m2-evidence/yeonmok-xyz-flight.mp4) · [비행과 명중](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m2-evidence/flight-hit.jpg) · [발사 좌표](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m2-evidence/fired-shot.json) · [완주](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m2-evidence/campaign.json)
- **같은 전장의 분리 복제본**. 집중 검사 10건과 4직업 액티브 64종·연목 적 기예 9종·후속 행동을 포함한 106건이 통과했다. 최초 접촉 79건과 비교 가능한 종점 94건의 최대 XYZ 오차는 0m였다. 실제 전투 상태와 난수는 예측 전후 일치했다. 평사는 1.41m에서 1.5m 절벽에 막혔다. 급락시는 최고점 3.09m에서 고지의 실제 지면에 닿아 피해 201을 줬다. 같은 세기로 높은 발사점에서 낮은 곳까지 16.62m, 평지에서 12.58m를 날았다. 황천창은 최대 시간 1.58초보다 이른 1.07초에 실제 16m 이동 조건을 먼저 채웠다. 진목·도약의 지지면, 법선 반사, 귀환·분열, 공중 소환과 비행 저장 복원도 검증했다. [집중 검사](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m2-evidence/combat.json) · [기예 등록부 검사](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m2-evidence/registry.json)
- **측정 범위**. 실제 연목 패킷의 정적 충돌 질의 단독 표본은 CPU p50/p95 1.91/2.72µs였다. 이 표본은 고정 스윕 1,024개를 예열 뒤 30묶음으로 실행한 Node 측정이다. 브라우저 분리 검사의 프리뷰 106건은 CPU p50/p95 4.0/11.2ms였다. 3D 투사체 표시 코드는 단일 평사 영상 4프레임에서 0.1–4.3ms를 기록했다. Radeon 780M 수치는 M1.5의 기준선이며 M2 하드웨어·모바일 실기는 미검증이다. [Radeon 기준선과 인계 명령](../../../experiments/world-3d/m15b-local/README.ko.md)
- TypeScript 검사, 빌드, 정적 패키징(1,015개 파일), 단위·정적 지형 검사 23건을 통과했다. 1~10장 Tiled 원천과 기존 연목 보행 패킷, 운영 진입 HTML은 기준과 바이트가 일치한다. 최신 master의 [미술 계획](WORLD_3D_ART_PLAN.ko.md)은 병합했고 독립 미술 브랜치의 자산 수정은 포함하지 않았다.

## M1.5b · 암벽, 강둑, 물과 재질 보완

기획 기준은 `0c631de166adb01b945fab9c147870ea39264af4`, 비교 기준은 `9aaca333f1990a1cae64cbb4726991dda74f375b`다. 연목의 원본 Tiled와 기존 보행 지도, 기본 진입·저장, 카메라, 배우·소품을 보존했다. [검토판](https://sys8994.github.io/honro/topview/world3d.html) · [3D 제작 SOP](WORLD_3D_PRODUCTION_SOP.ko.md) · [작업 브랜치](https://github.com/sys8994/honro/tree/codex/world-3d-m15b)

- **암벽과 길.** 큰 암괴의 깊이와 크기, 사선 절리 간격을 달리해 긴 수평 띠를 끊었다. 국소 암반 정수리는 원래 윗면 안에서 최대 약 4.2cm 높였다. 걷기와 높이 질의는 원본 지지면을 사용한다. 암벽과 둑의 36° 이내 노멀만 이어 삼각 분할의 명암을 완화했다. 흙길과 수레 주변 맨흙은 기존 구역 안에서 가장자리 폭을 넓혀 색·노멀·거칠기를 함께 섞었다.
- **개울.** 구간마다 둑의 폭·경사와 얕은 하상 범위를 바꿨다. 수로 단면에 맞춘 수심, 불규칙한 노멀, 교각·수변 암석에 국한된 흐름 가중치를 사용했다. 첫 실제 목교 화면에서 삼각화 오류로 길게 드러난 하상과 겹치는 수면을 발견했다. 재투영한 다각형을 정리하고 겹치지 않는 구간으로 나눈 뒤, 수면 단면과 둑 높이 검사를 추가했다.
- 첫 독립 비교에서는 새 암괴·물과 수레 옆 흙 가장자리가 우세했다. 기존판의 교량 접근로 대비가 더 강했고 양쪽 판 모두 다리 끝 지지가 희미했다. 길의 기본색 대비를 높이고 두 교량 등록 길이의 끝부분 아래에만 낮은 받침을 연결했다. 보행 높이와 다리의 중앙 개구를 유지한다.
- **재질 출처.** Cloud에서 외부 다운로드가 제한돼 로컬 작업 브랜치 `c125db053`의 실제 2K 원본과 가공 후보를 병합했다. Poly Haven의 Forest Ground 03, Dirt, Rock 01, Brown Mud Rocks 01과 ambientCG의 Ground 037을 선택했다. 모두 CC0다. 각 원본과 512px 후보의 SHA-256을 대조했다. 원본 스캔의 입도를 살리면서 화면의 넓은 색 대비를 유지하도록 숲·길·암반의 Base Color는 이전 저작색과 오프라인 합성했다. 노멀과 거칠기는 스캔에서 가공한 채널을 사용한다. 이끼와 젖은 자갈은 원래의 색 채널을 유지했고, 수면 노멀은 저장소 생성기로 만들었다. [출처·라이선스와 원본 해시](../../../experiments/world-3d/m15b-local/README.ko.md) · [가공 재현](../../../experiments/environment-3d/scripts/yeonmok-release-materials.py)
- **저작 재현.** 임시 Tiled 사본의 서안 점을 atlas (876, 495)에서 (890, 495)로 옮겼다. 물·둑 형상, 수심·흐름·습기와 보행 차단 면이 바뀌었고 앵커와 계단·경사로 축은 같은 해시를 유지했다. 실제 지도 원본과 운영 보행 데이터는 기준과 바이트가 일치한다. [재생성 증거](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m15b-evidence/regeneration.json)

### 실제 캡처와 독립 재검수

외부 재질을 처음 올렸을 때 숲과 길의 대비가 약해지고 둑이 검어졌다는 독립 평가를 받았다. 오프라인 색 혼합과 젖은 자갈 부분의 밝기 조정 후 최종 익명 비교에서 절벽, 두 교량의 수면, 수레 옆 흙 경계를 개선으로 판정했다. 수레에서 목교, 경사로에서 산문으로 이어지는 동선이 읽혔고 새 P0/P1 시각 결함은 보고되지 않았다. 기존판의 숲바닥 질감과 흙길 대비가 일부 구간에서 더 강했다. 데크 아래 받침과 둑의 접점은 기본 시점에서 여전히 희미하다. 둑의 검은 띠, 계단과 경사로 아래 각진 암면, 평평한 숲바닥이 남았다. [절벽·돌비탈](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m15b-evidence/comparison-cliff-ramp.jpg) · [계단](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m15b-evidence/comparison-cliff-stairs.jpg) · [목교](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m15b-evidence/comparison-creek-timber-bridge.jpg) · [석교](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m15b-evidence/comparison-creek-stone-bridge.jpg) · [숲길](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m15b-evidence/comparison-forest-road.jpg) · [재질 첫 적용과 보정](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m15b-evidence/material-grade.jpg) · [수면 삼각화 결함과 수정](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m15b-evidence/iteration-water.jpg)

월드 버퍼 1180×637, DPR 1에서 기본 1.70×와 먼 1.156×로 전후를 맞췄다. 10개 뷰의 화면 앵커·깊이·스케일 기록이 일치했다. [전체 네 구역 전후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m15b-evidence/comparison-overview.jpg) · [목교 먼 줌](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m15b-evidence/comparison-creek-far.jpg) · [카메라 좌표 대조](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m15b-evidence/comparison-camera.json)

형상 확정 빌드에서 실제 캠페인 입력으로 이동·조준·충전·발사, 예상점과 실제 명중 일치, 저장 재개, 수레·증언·후속 습격, 연목 완료와 2장 진입을 확인했다. 최종 재질을 올린 뒤 같은 게임에서 두 교량·옛 초소 계단·산문 돌비탈로 다시 이동했다. 각 연결로 입구를 지정한 뒤 실제 우클릭으로 이동하는 검사였다. 두 교량과 계단은 지정점과의 오차 2.35 지도 단위 이하였고 돌비탈은 진입 중 승리 조건에 도달했다. 26초 영상은 소프트웨어 캡처로 이동·팬·줌을 보여준다. [플레이 영상](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m15b-evidence/yeonmok-play.mp4) · [연결로 결과](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m15b-evidence/route-fixtures.json) · [명중](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m15b-evidence/yeonmok-hit.jpg) · [완료](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m15b-evidence/yeonmok-result.jpg) · [캠페인 결과](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m15b-evidence/campaign-geometry.json)

`npm run build`와 정적 패키징(1,010개 파일, 113.9MiB), JS 검사 18개, Python 저작 검사 20개가 통과했다. Tiled GUI 내보내기 검사 1개는 실행 파일이 없는 환경에서 건너뛰었다. 임시 물길 원본의 재컴파일에는 약 6.6초가 걸렸다. [검증 명령](WORLD_3D_PRODUCTION_SOP.ko.md)

| 데이터 | M1.5 | M1.5b |
| --- | ---: | ---: |
| 지형 패킷 삼각형, 보행용 상판 4개 포함 | 4,970 | 17,242 |
| 절벽·방호면 / 둑 / 수면의 삼각형 | 780 / 1,614 / 1,116 | 2,176 / 6,790 / 5,723 |
| 지형 패킷 원본 바이트 | 635,473 | 2,435,054 |
| 활성 지형 텍스처와 파일 합계 | 10장 / 969,044 B | 16장 / 4,961,458 B |
| 실제 목교 먼 줌 7인, 드로 콜 / 제출 삼각형 | 34 / 106,870 | 34 / 119,142 |
| 같은 장면 Cloud SwiftShader 프레임 간격 p50 / p95 | 266.7 / 333.3ms | 316.7 / 616.6ms |
| 같은 장면 갱신·제출 CPU 구간 p50 / p95 | 7.5 / 23.6ms | 3.4 / 11.4ms |

M1.5b 지형은 35k 시작 예산의 약 49%다. 패킷은 gzip 9에서 384,986B다. RGBA8 전체 밉맵 가정 메모리는 13.33MiB에서 21.33MiB로 늘었다. 이는 전송량·실측 VRAM과 구분한다. 같은 구도의 Cloud 48프레임 표본에서는 전체 간격이 늘었다. CPU 제출과 실제 GPU 실행 시간을 구분하며, 이 표에는 하드웨어 실행 시간이 없다. 신규 암벽·교량 접합은 표시 기하다. M2에서 원본 경계·지지면에 맞춰 단순 충돌 형상을 만들고 암반 정수리, 양안 받침과 중앙 교량 밑 개구를 확인한다. [Cloud 프레임 원자료](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m15b-evidence/frame-timing.json)

로컬 Radeon 780M의 M1.5 기준 목교 7인 표본은 전체 프레임 p50/p95 17.7/18.2ms, WebGL GPU p50/p95 1.10/1.13ms였다. 같은 장치의 24인(1인 조깅)과 48인(전원 조깅)에서 GPU 중앙값은 2.81ms와 3.04ms였다. 24·48인 수치는 고정 위치의 골격 부하다. M1.5b에서 같은 장치로 재측정한 값과 모바일 결과는 별도 검증 대상이다. [780M 원자료와 재측정 명령](../../../experiments/world-3d/m15b-local/README.ko.md#radeon-780m-하드웨어-기준선)

### 자연과 목표 화면 대비

- 설악산 현장 사진에서 큰 비스듬한 파단면과 좁고 짙은 아래 틈, 중간 크기 돌이 모이는 발치를 확인했다. 연목은 띠 대신 큰 암면과 국소 절리를 만들었다. 자연 암괴보다 지도 윤곽의 큰 꺾임과 높이는 균일하고, 가장자리의 낙엽·표토 두께는 제한적이다. [울산바위 코스](https://github.com/WOOEUNJU/seoraksanpark/blob/49c77c869039a448ae1d0ce31d40ce733dc692ab/images/course3.jpg) · [설악산 암괴와 발치](https://github.com/seorak1275/seoraksan/blob/d5a5cd416e40c7ac2151442939236c5c747674f0/fac-photos/pg73.jpg)
- 설악산 개울에서는 한쪽 자갈톱, 수심이 깊은 물길과 돌 주변 여울이 따로 읽힌다. 연목은 변하는 둑과 깊이, 국소 포말을 구현했다. 실제 물에서 보이는 바닥 돌의 선명도와 강한 여울은 여전히 부족하다. [얕은 물과 자갈톱](https://github.com/seorak1275/seoraksan/blob/d5a5cd416e40c7ac2151442939236c5c747674f0/fac-photos/pg04.jpg) · [암반과 여울](https://github.com/seorak1275/seoraksan/blob/d5a5cd416e40c7ac2151442939236c5c747674f0/fac-photos/pg10.jpg)
- Diablo III의 Tristram Road에서 크게 구분된 흙·풀의 경계와 배우 대비를 확인했다. Warcraft III 커뮤니티 에디터 화면은 소수의 큰 지표·수관 덩어리와 별도 보행 면을 참고했다. 연목의 평탄한 숲바닥은 목표 화면보다 중간 크기 낙엽·바위·흙의 군집이 적고 공용 재질의 반복이 더 읽힌다. Titan Quest의 화면은 접근 제한으로 미열람이다. 참고 이미지는 게임 자산으로 포함하지 않았다. [Diablo III Tristram Road](https://github.com/blizzless/blizzless-diiis/blob/6292f950aed3b29c58f35ce55caff6fd6c9d16b5/pictures/lan-party.png) · [Warcraft III HiveWE](https://github.com/stijnherfst/HiveWE/blob/8c3d323f3b54b36b32b0289d4a7641daed68e01a/Screenshots/HiveWE.png)

## M1.5 · 지형, 재질과 제작 SOP

- 기획 기준은 `71efc50b7c08fd76eacdd35b507485cb9f12944a`다. 기존 연목 시점, 캠페인, 배우 자산, 소품 인스턴스와 검토판 저장 키를 이어받았다. Tiled 원천과 기존 평면 보행 데이터는 같은 바이트를 유지한다. [검토판](https://sys8994.github.io/honro/topview/world3d.html) · [3D 제작 SOP](WORLD_3D_PRODUCTION_SOP.ko.md) · [M1.5 작업 브랜치](https://github.com/sys8994/honro/tree/codex/world-3d-m15)
- 전체 연목의 절벽에 실제 층과 절리 방향의 면을 만들었다. 마루와 발치, 계단과 돌비탈의 보행 위치를 공유한다. 개울의 둑과 하상은 밀폐된 단면을 공유하고 수면은 수로의 방향과 물가 거리로 물결과 수심을 표현한다. 숲바닥·길·화강암은 공용 재질과 컴파일 가중치를 사용한다.
- 첫 통합 장면에서 짙고 연속된 바위 띠가 옹벽처럼 보였고 경사로가 직사각형 띠로 분리됐다. 불규칙한 큰 암면으로 단면을 재구성하고 경사로는 숲바닥으로 이어지는 양옆 섞임을 추가했다. 물가의 가는 반복 줄은 수면과 단면 높이를 맞추고 반짝임·포말을 약하게 조정했다. 숲바닥은 큰 색 덩어리를 지도에 두고 공유 텍스처의 반복되는 녹색 얼룩을 줄였다.
- 최종 독립 A/B에서 경사로, 목교, 숲길, 석교는 M1.5가 우세했다. 계단은 절개면의 입체감으로 근소 우세였고, 첫 단과 착지부 명암은 M1 쪽이 더 뚜렷했다. M1의 어두운 수로 절개와 경사 접근로의 가독성 저하는 최종 캡처에서 P1로 보고되지 않았다. 돌비탈의 직선 접합과 일부 밝은 암층, 물가의 반복 잔물결, 수레 옆 각진 맨흙, 계단 끝 단의 명암은 P2로 남겼다. 정지 사진에서 통행·물결 운동은 판정하지 않았다. [절벽·돌비탈](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m15-evidence/comparison-cliff-ramp.jpg) · [목교](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m15-evidence/comparison-creek-timber-bridge.jpg) · [숲길](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m15-evidence/comparison-forest-road.jpg) · [단차·계단](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m15-evidence/comparison-cliff-stairs.jpg) · [석교](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m15-evidence/comparison-creek-stone-bridge.jpg)
- 실제 전장 버퍼를 1180×637, DPR 1에서 대응 촬영했다. 기본 1.70×와 먼 1.156×의 양쪽 앵커 화면 오차는 0.02px 미만이었다. 촬영 전에 카메라 변경 뒤 실제 프레임을 기다려 동일 지점을 대조했다. [전체 네 구역 전후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m15-evidence/comparison-overview.jpg) · [개울 먼 줌](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m15-evidence/comparison-creek-far.jpg) · [촬영 카메라 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m15-evidence/comparison-camera.json)
- 원본 사본의 물길 점을 atlas (876, 495)에서 (890, 495)로 이동했다. 수면·둑, 습기·흐름 필드와 기존 보행 차단 영역이 바뀌었고 앵커와 경사·계단은 같은 해시를 유지했다. 두 교량과 동·서의 고도 연결이 같은 기하와 재질 규칙을 사용한다. 이 변경은 실험용 원본 사본에만 적용했다. [재생성 결과](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m15-evidence/regeneration.json)

| 데이터 | M1 | M1.5 |
| --- | ---: | ---: |
| 지형 패킷 삼각형, 보행용 보이지 않는 상판 4개 포함 | 1,110 | 4,970 |
| 절벽 / 둑 / 수면 삼각형 | 98 / 240 / 43 | 780 / 1,614 / 1,116 |
| 지형 패킷 | 66,853B | 635,473B |
| 활성 지형 텍스처 수와 파일 합계 | 5개, 2,156,909B | 10개, 969,044B |
| RGBA8과 전체 밉맵 가정 지형 텍스처 메모리 | 7.35MiB | 13.33MiB |
| 실제 목교 먼 줌, 배우 7개, 드로 콜 / 제출 삼각형 | 34 / 103,010 | 34 / 106,870 |
| 같은 장면 SwiftShader 프레임 간격 p50 / p95 | 216.7 / 333.4ms | 266.7 / 333.3ms |
| 같은 장면 갱신·제출을 포함한 CPU 구간 p50 / p95 | 3.8 / 11.7ms | 7.5 / 23.6ms |

24인 계획 예산은 300k tris다. 현재 승인된 4인 GLB는 57,526 tris, 일반 사냥개 20개를 가정하면 배우 합계 103,046 tris다. 소품은 58개·23개 배치의 합산 원본이 100,928 tris라 모두 제출되면 초기 소품 몫 70k를 넘는다. 밀집 장면에서는 배우 종류를 실제 수로 계산하고 소품 몫과 여유를 조정한다. 이번 변경의 지형은 35k 시작값의 약 14%를 사용한다. 이 예산 산정은 24인 모바일·GPU 실측이 아니다.

동일한 1180×637, 1.156× 목교 뷰에서 한 버전당 48프레임을 별도 브라우저로 순차 측정했다. M1.5는 드로 콜이 유지됐고 소프트웨어 프레임 간격 중앙값과 CPU 구간이 늘었다. Cloud는 4 vCPU 제한의 SwiftShader 환경이다. GPU 실행 시간과 실제 24·48인 부하, Radeon 780M, 모바일 기기의 프레임은 미측정이다. [전후 계측 원본](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m15-evidence/frame-timing.json)

- 지형·공간·연결 테스트 17개와 저작 테스트 20개, 베이크 정합성 및 앱 빌드를 통과했다. 편집기 내보내기 검사 1개는 Tiled 실행 파일이 없는 환경에서 제외됐다. 독립 정적 묶음은 995개 파일, 107.6MiB이며 새 맵 10장을 모두 포함한다.
- 실제 검토판에서 이동·조준·평사 명중과 새로고침 후 정상 이어가기를 확인했다. 기존 수레·나무꾼·능선·증원 사건을 거쳐 6턴에 연목을 끝내고 2장 강 건너 상여길에 진입했다. 연결부 검사는 실제 전장에 시작 위치와 이동 잔량만 설정한 뒤 우클릭했다. 상류 목교, 수레길 석교, 옛 초소 계단을 건넜고 산문 돌비탈에서 기존 도착 판정이 발동했다. [명중](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m15-evidence/yeonmok-hit.jpg) · [연목 완료 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m15-evidence/yeonmok-result.jpg) · [캠페인 실행 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m15-evidence/campaign.json) · [이동·팬·줌·수면 영상](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m15-evidence/yeonmok-play.mp4) · [연결부 실제 이동](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/m15-evidence/routes.json)
- 공용 지형·재질 구현과 첫 실제 보정본의 원격 체크포인트까지 약 16분의 벽시계 시간이 걸렸다. 지도 재생성 표본에서 원본과 수정 사본의 컴파일에 각각 1.254초와 1.186초가 걸렸다. 공유 맵 10장의 최종 생성은 벽시계 12.7초였다. 저작자가 다음 장의 전술 공간을 설계하고 검수하는 시간은 이 기계 실행값으로 환산하지 않는다.
- 최신 기획을 받은 뒤 로컬 캠페인 검증 완료까지 약 29분이 걸렸다. M2의 실제 XYZ 물리와 기예 이행, M3.5의 시간대·조명은 기존 전환 계획을 따른다. 다른 장의 3D 전환은 작업 범위에 포함하지 않았다.

## M0·M1 구현 및 검수 기록

[연목 Full 3D 검토판](https://sys8994.github.io/honro/topview/world3d.html) · [전체 전장 4구역](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/evidence/field-overview.jpg) · [실제 이동·팬·줌 영상](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/evidence/movement.mp4)

## 기준과 실행

- 기획 기준은 `8a0b06544651dac1ac46df57b46c7a531a380000`이다. 환경 PoC `fef53b917b5013376c0385c6dc9fde8c1bcb3ef7`를 일반 병합한 M0 `7d6a35f8717888deaccd5a2c252c74189c2d68f3`를 원격 `master`에 반영했다. 병합 범위는 `experiments/environment-3d/`였다. [전환 기획](WORLD_3D_TRANSITION.ko.md) · [M0 Pages 배포](https://github.com/sys8994/honro/actions/runs/46335882714)
- M1 첫 플레이 가능 커밋은 `379bd995d5b2743a434b7def6bb1f2fe2d84a5ed`이다. 후속 접합 수정과 실제 게임 자료는 같은 원격 작업 브랜치에 보존한다. [작업 브랜치](https://github.com/sys8994/honro/tree/codex/world-3d-yeonmok) · [환경 PoC 결과](../../../experiments/environment-3d/REPORT.ko.md)
- 검토판에서 **연목 고갯길**을 시작한다. 일반 진입은 기존 `index.html`과 `HONRO.html`을 사용한다. 검토판 저장 키는 `honro-yeonmok-world3d-review-v1`이다. 이 키로 이어서 진행하면 2장부터 현행 렌더러가 열린다.
- 로컬에서는 저장소 루트의 `npm run build`와 `python -m http.server 39231`을 실행하고 해당 서버의 `/topview/world3d.html`을 연다. WebGL 2가 필요하다. 독립 정적 배포물은 `python topview/tools/package.py /tmp/honro-world3d-package`로 생성한 뒤 해당 디렉터리를 서빙한다.

## 월드와 저작

- Three.js r179의 하나의 Scene과 **38° PerspectiveCamera**에 전체 지면과 수면, 다리 상판과 난간, 주요 소품, 아군·적·나무꾼 GLB, 지면 마커를 넣었다. 각 배우의 스킨과 애니메이션을 같은 장면에서 갱신한다. 카메라는 약 44° 아래를 향한다. 추적, 팬, 줌, 터치 입력은 기존 조작에 연결했다. 캐릭터 선택은 지형과 3D 소품의 깊이를 검사한다. 원경·HUD와 기존 효과는 별도 레이어에 표시한다. [월드 뷰](../../../topview/src/world3d-view.mjs) · [배우](../../../topview/src/world3d-actors.mjs)
- 게임 좌표는 수평 XY 및 높이 Z다. 렌더러 경계에서 동쪽 → X, 높이 → Y, 남쪽 → Z로 바꾼다. 기존 논리 좌표 112.5 단위가 1m이며 화면 지도 높이 보정을 역변환에서 한 번 제거한다. 48×38.4m 지형의 삼각형, 투영, 교량 지지면과 지면 높이 샘플러를 사용해 발점과 화면 클릭이 같은 지면을 참조한다. [지형과 좌표 변환](../../../topview/src/world3d-terrain.mjs)
- `yeonmok.tmj`의 Elevation, Material, Connector, Doodad 레이어를 사용한다. `python topview/authoring/compile.py topview/editable/terrain/yeonmok.tmj`가 기존 지도와 M1 패킷을 함께 만든다. `python topview/authoring/bake_contract.py`가 정합성을 검사한다. 임시 지도에서 돌비탈 폭을 59→65로 변경해 보행 마스크와 3D 경사 메시, 지도 리비전이 함께 변경되는 것을 확인했다. [Tiled 원본](../../../topview/editable/terrain/yeonmok.tmj) · [환경 제작 SOP와 내보내기](../../../experiments/environment-3d/SOP.ko.md)
- 56개 배치와 다리 두 곳을 연결했다. 다리 발점은 기존 상판 기준을 유지하고, 표시 상판만 25mm 올려 접근 지형과 표면이 겹치는 깜박임을 제거했다. 소품 GLB는 지오메트리·재질을 공유한다. 소나무를 포함한 반복 소품은 인스턴스 배치를 사용한다. 나무꾼 원본은 편집 가능한 Blender 파일로 보존했다. [런타임 소품 배치](../../../topview/src/world3d-props.mjs) · [나무꾼 Blender 원본](../../../experiments/world-3d/model/woodcutter.blend)

## 실제 게임 및 시각 검수

| 확인 | 관찰 결과 |
| --- | --- |
| 연목 캠페인 | 일반 UI로 시작해 이동, 평사 조준·명중, 새로고침 후 저장 재개, 수레·나무꾼·능선·증원 이벤트를 진행했다. 5턴에 1장을 완료하고 결과 화면을 통해 2장 강 건너 상여길에 들어갔다. [실제 명중](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/evidence/campaign-hit.jpg) · [완료 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/evidence/campaign-result.jpg) · [2장 진입](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/evidence/campaign-next-chapter.jpg) · [실행 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/evidence/campaign-play.json) |
| 연결 구역 | 두 다리, 옛 초소 계단, 산문 돌비탈을 실제 우클릭 경로로 확인했다. 구간 검사는 진입 발점과 이동 잔량만 설정했다. 돌비탈에서는 기존 도착 판정이 명령의 끝점보다 먼저 발동해 승리했다. 경사로 전체의 보행 경로도 단위 검사로 확인했다. [다리 실행 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/evidence/world3d-review.json) · [계단·돌비탈 실행 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/evidence/grade-routes.json) |
| 카메라와 저장 | 기본·먼 줌과 지도 네 구역, 실제 이동·팬·줌을 캡처했다. 일반 저장 키의 검사값을 유지하면서 별도 검토판 저장을 생성했다. 390×844 터치 에뮬레이션으로 1장을 열었다. [진입](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/evidence/entry.jpg) · [세로 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/evidence/portrait.jpg) |
| 독립 시각 검수 | 능선과 둑의 흰 틈, 목교·석교 진입부 겹침, 동쪽 돌비탈의 흙 접합, 서쪽 계단을 덮은 소나무 수관을 확인했다. 능선과 지도 외곽의 틈을 닫고 둑 지형과 바닥 재질을 연결했다. 돌비탈의 흙이 산문까지 이어지도록 하고 계단 옆 소나무의 수관 폭과 방향을 조정했다. 독립 재검수 화면에서 이 문제들의 P0/P1 잔여 결함은 보고되지 않았다. [목교 기본](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/evidence/upper-bridge.jpg) · [목교 먼 줌](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/evidence/upper-bridge-far.jpg) · [석교](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/evidence/props-stone-bridge.jpg) · [돌비탈](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/evidence/ramp.jpg) · [계단](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/evidence/props-stairs.jpg) · [사당](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/evidence/shrine.jpg) |
| 빌드와 회귀 | `npm run build`와 지형·공간·경로·스키닝 테스트 16개를 통과했다. 지형 저작 20개를 통과했고 Tiled 실행 파일을 요구하는 편집기 내보내기 검사 1개는 건너뛰었다. 기존 출입용 HTML과 연목 2D 지도는 기준 master와 바이트가 같다. 일반 모드의 캐릭터 워커 대체 경로를 별도로 확인했다. 987개 파일, 107.7MiB의 독립 정적 패키지를 생성했고 그 패키지에서 계단과 돌비탈을 검사했다. 캠페인 완주 뒤의 시각 보정은 영향 구역 위주로 재검수했다. |

## 렌더링 수치

- 소나무 GLB 한 그루는 11,218→3,592 삼각형, 530,300→253,084B다. 21그루 배치에서 160,146개 삼각형을 줄였다. 독립적인 Tiled 지형 계측에서 같은 1.70× 시야는 245,520→85,374개 삼각형과 22개 Draw Call, 1.19× 시야는 248,580→88,434개와 23개다. 이 비교는 캠페인 배우를 제외한 지형과 소품의 제출 수치다. [기본·먼 줌 비교](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/evidence/pine-terrain-fixture.webp) · [계측 원본](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/evidence/pine-terrain-fixture.json)
- 소품 58개는 23개 배치로 제출한다. 4개 런타임 소품 GLB에 있는 고유 이미지 5개는 총 627,013B다. 지형 PNG 5개는 총 2,156,909B다. 배우·소품 GLB 전체 15개는 총 7,911,012B다. 파일 크기이며 GPU 메모리는 별도로 측정하지 않았다.
- 실제 캠페인의 상류 목교 먼 줌에서 한 차례 48프레임을 표본으로 삼았다. 뷰포트 1180×637, 화면 내 배우 7개, Draw Call 34개, 삼각형 103,010개였다. SwiftShader의 전체 프레임 간격 p50/p95는 316.7/616.7ms, 장면 갱신 및 제출을 포함한 CPU 구간은 3.3/12.7ms였다. GPU 실행 시간은 계측하지 않았다. [브라우저 계측 원본](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/evidence/world3d-review.json)
- 작업은 2026-11-30 01:34 UTC경에 시작했다. 로컬 통합과 1장 완주, 이어서 시각 재검수까지 약 25분의 벽시계 시간이 걸렸다. Cloud 제한은 4 vCPU와 메모리 32GiB다. 모델별 제작 시간이나 전체 실제 CPU·메모리 사용량은 별도 계측하지 않았다.

## 남은 결함과 M2 인계

- 검수에서 돌비탈 하단의 색 경계, 일부 절벽의 평평한 명암, 접지 그림자의 세부를 P2로 남겼다. 2~10장 전체 완주, 각 기술의 극한 카메라·시야, 실제 모바일 GPU 성능은 미검증이다.
- M1 발사·피격·피해는 기존 XY 시뮬레이션과 이벤트를 따른다. 높이 샘플링은 기존 투사체·효과를 새 카메라에 표시하기 위한 어댑터다. M2는 기존 지형 삼각형과 교량 지지면, 수평 XY 및 높이 Z의 데이터를 재사용해 XYZ 궤적과 충돌을 연결해야 한다. 기획의 Type A/B는 발동·종료, Case 1~4는 Stopper 분류, 초기 고도각은 스킬별 독립 값으로 다룬다.
- 기준 카메라·소품 배치·표시 설정으로 실기 GPU와 실제 터치 기기를 검증하는 작업은 후속이다. Cloud에서 발생한 SwiftShader 프레임 시간을 하드웨어 기준으로 사용하지 않는다.
