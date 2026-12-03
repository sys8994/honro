# 무명사 게이트 검수표

감독은 P00(`aa40fb1`), P20(`56d7b946`의 물리·실제 경계 검수), P30(`4a25a187`의 외부 전수 접지면과 대표 입력), P40(`c01cb3ca`의 독립 검수표와 실제 인계 증거)을 통과로 판정했다. 배점 합계는 **50%**다. P40의 장착·기력 격리 표본과 모든 조합의 미실측 범위는 아래에 기록했다. 나머지 게이트의 판정은 진행 중이다.

최신 사용자 검수 범위는 51~59 편성의 전수 소스 대조, 앱 엔진의 주요 이벤트·승패·저장 상태와 일반 빌드 검증이다. 새 전 장 브라우저 순회·입력 시간·난이도·실기기 측정은 범위에서 제외했다. 이전 표와 결과는 역사 증거로 남긴다. [현재 상태 검수와 배포 출처](state-audit/README.md)

| 게이트 | 직접 확인 | 남은 검수 |
|---|---|---|
| P10 본편 미술 | 53-B의 외벽·상부 통로 두 분기와 54-A 회랑의 두 분기·재합류를 실제 입력으로 플레이했다. B 네 면의 그래픽·독립 충돌 일치와 53/54 접지 보행 거리를 측정했다. 58-B 석단·법당·기둥·처마, 하단과 벽·천장 마루를 실제 카메라에서 확인했다. | 53·54 B/N/L/C·58을 전체와 네 모서리에서 확인하고 1×/2× 벌크를 측정했다. B·58 천장·R의 같은 카메라 다섯 컷을 대조했다. 본편 미술 수정과 재검수 5회, 54의 동쪽 폐합과 59 수신 산문의 모바일 하단 암면을 포함한다. R 접지면 아래의 세로 윤곽을 추가로 보정하고 실제 윗변과 충돌선을 유지했다. 1막 1·2장과 같은 방식으로 BODY 벌크·clip 내부 끝점·외곽을 계측했다. 감독은 기존 P10을 미통과로 판정했다. 후속 53 기단·볼트 및 58 마루·처마의 국소 조형은 같은 카메라와 충돌 마스크 4쌍, 1×/2× BODY 및 렌더 비용까지 재측정했다. 이 변경의 감독 판정은 대기 중이다. [BODY 밀도 비교](hall-bulk/README.md) [전체 외곽과 명암](visual-atlas/README.md) [본편 B](native-b/README.md) · [58-B](hall-d/README.md) · [구조·독립 마스크](proof-slice/route-plan.svg) |
| P20 B/C | B 53→54 동일 담허, 양방향 공용 네 면, 60/120Hz 실제 접선 이동·접지·포격, 390×844 대표 터치. C 천장 54→55→56 실제 발점·법선, 두 새 저장과 이전 기록, 56 첫 승인 난간 복귀. 54의 C 송신을 실측했고 B/C/D/R 수신 저장을 360×800 DPR 2와 430×932 DPR 3에서 열어 실제로 움직였다. | 유효·무효 경계, 폭과 발점, 60·120Hz 감소 모션, 측면 넉백과 재접지를 검수했다. B의 실제 경계 서브스텝은 3.35 world px이고 수신 발점 오차는 0이다. 전체 단말 조합은 표본 검수다. [수치와 물리 원자료](seam-acceptance/README.md) [모바일 발점](mobile-seams/README.md) · [B](native-b/README.md) · [C](torn-eave/README.md) |
| P20 D/R | 56의 E에서 D를 직접 밟고 57·58로 실내 증거를 넘겼다. 57→58은 별도 외부 석교와 곽진 증거, 네 원본 객체를 함께 전달한다. 공용 D 접지는 (0,+320)이며 +X는 입장 후 상층이다. R은 58 라이브 송신과 59 별도 새 저장에서 네 원본의 실제 터치 통과를 확인했다. | D의 56 송신·57 외부 송신·58 수신을 모바일에서 실측했다. 57은 곽진·네 배우·정확한 접촉과 서명 재로드까지 확인했다. 58 실제 벽·천장 넉백 뒤 회복과 별도 실제 포격을 60·120Hz에서 확인했다. 실내·외부 양 갈래의 한 모바일 탭 실측은 진행 중이다. 실기기 FPS는 P50/P60에서 기록한다. [물리·폭·발점](seam-acceptance/README.md) [D 실내·실외](d-interior/README.md) · [모바일 발점](mobile-seams/README.md) · [56→57 소단 인계](sodan-thread/README.md) · [D](hall-d/README.md) · [R](return-r/README.md) |
| P30 외부 | 원본 외부 미술 유지. 여섯 장의 외부 보행 가능 접지면 860점과 57의 렌더러 직결 15점을 PC·터치에서 대조했다. 대응 미술 최대 편차 0.006006 world px. 59 서쪽 높은 단과 57 접힌 석교는 별도 통과. | 51·55·59·60의 PC/터치 급경사·도약 8개와 52의 다섯 하강 단, 57의 실제 돌단·접힌 석교까지 확인했다. 모든 벽과 기기 조합은 표본 범위 밖이다. [외부 검수](exterior/README.md) |
| P50/P60 | 전체 편성의 공격 역할·배치면·상한을 코드 대조했다. 58 네 원본·대도사 세 국면·조건부 16·R 후 59, 59 조건부 41/41·14/8·봉합 후 증원 0·60, 57 담허 패배·정상 재시도·살아 있는 D, 60 비전투·완료·타이틀, 52~60 기존 서명 조건 9개를 확인했다. | 모형에 없는 전 장 연속 플레이·라운드·난이도·실기기 성능은 새 버전에 대해 미실측으로 남긴다. [상태 검수](state-audit/README.md) · [이전 실플레이 편성](encounters/README.md) · [이전 기록](journey-boundary/README.md) |

## P40 기예·동작 증거

| 상태 | 허용/차단과 관측 | 남은 확인 |
|---|---|---|
| 55 외부 좌정 | 외부 O13 호혼령을 장착한 시험 기록으로 실제 터치 소환, 소단 소유권·기력 소비·고정 육신. 외부 O06 차단, 직접 걷기·도약·교체 및 실제 피격에도 같은 발점. | O13이 유일한 외부 허용 기예다. 기본 재현 프로필에는 O13이 장착되지 않아 별도 장착 기록을 사용했다. 연속 정상 성장에서 O13을 획득·장착한 뒤 55에 도달하는 판은 미실측이다. |
| 53·54·56 내부 혼 | 세 장의 실제 O06 투사체와 피해를 확인했다. 54의 차트·M09·C, 56의 역류 뒤 단일 소모와 57 새 저장을 확인했다. | 53의 실제 390×844 재탭과 기력 0 복제 기록을 대조했다. 모든 장착·기력 조합과 정상 성장 중 기력 고갈 재현은 미검수다. |
| 55 결속 | 온전한 결속을 유지한 실제 처치·정렬과 HLN01 피격 뒤 실제 행동을 쓰는 복구·정렬 모두 56 라이브/재로드. 방치 붕괴는 다음 저장 없이 패배. | 두 판의 브라우저 결과와 별개로 여러 장비·난이도의 경로 폭은 미실측이다. |
| 57 해제 | 동일 소단 육신·담허 회수와 네 원본의 D 통과, 몸 이동 복귀, 실제 O06 명중. | 모든 해제 기예를 57→58 직후 여러 번 시전하는 조합은 미실측이다. |

[P40 독립 검수표·실제 안내 문구·좌정 화면·복귀 원자료](sodan-thread/README.md#p40-독립-검수표)

## 실제 캡처를 다시 본 다섯 항목

| 항목 | 판정 |
|---|---|
| 53 시작·중층 덩어리 | 마루 윗선과 배우의 발점이 읽힌다. 상부의 큰 어두운 덩어리와 밝은 띠가 서로 다른 구조인지 한 화면에서 구별하기 어렵다. 좌·우 외곽 전체는 아직 확인하지 않았다. [산문](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/native-b/native-53-start.webp) · [중층](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/native-b/native-53-upper-rail.webp) |
| B 양쪽 재질과 54 모바일 | 53 발점과 54 수문지기가 공통 돌줄눈 면에 놓인다. 390 화면에서는 월드에서 떨어져 보이는 더미의 모서리와 실제 문틀이 같은 명도로 보여, 주 이동면 구분은 화살표에 의존한다. [53 B](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/native-b/native-53-b-wall.webp) · [54 B](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/native-b/native-54-both-contact.webp) · [54 터치](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/native-b/native-54-touch.webp) |
| 54 회랑과 C 양면 | 회랑의 얇은 받침선은 멀리 있는 폭포·기와와 구별된다. C의 꺾인 처마 윤곽, 밝은 밑면 띠와 거꾸로 붙은 발점이 54·56 캡처에 모두 보인다. 두 배경의 경계 범위와 모바일은 추가 검수 대상이다. [회랑](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/native-b/native-54-foothill.webp) · [C 출발](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/torn-eave/eave-send-exit.webp) · [C 도착](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/torn-eave/eave-receive-live-ceiling.webp) |
| D와 58 법당 덩어리 | 57 경사와 D 문틀이 58 돌턱 위에서도 읽힌다. 58의 전경 기둥·마루는 원경 사찰과 분리되지만 천장 접촉면의 밝은 띠와 장식 목재가 비슷해 측면에서도 이어지는 지 가려내기 어렵다. [D 출발](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/hall-d/screens/d-live-57.webp) · [D 새 저장](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/hall-d/screens/d-new-checkpoint-58.webp) · [천장](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/hall-d/screens/body-ceiling-120.webp) |
| R 귀환의 편집 경계 | 문 위 금속 고정쇠와 문기둥은 이어져 보인다. 59의 녹청색 발판과 양 끝 수직 절단은 58 석단과 다른 큰 면을 형성한다. R의 조형 소유권·접지는 검수됐고 이 화면에서 외곽 재질 연속성은 해결되지 않았다. [58 R](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/return-r/screens/source-58.webp) · [59 R](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/return-r/screens/new-checkpoint-receiving.webp) |

위는 초기 실제 플레이 캡처의 관측이다. 이후 본편을 수정하고 다섯 차례 다시 캡처했다. [수정 후 원자료](visual-atlas/README.md)

[51부터 한 탭의 연속 검수](continuous/README.md)

[53·54·58 신규 지형 벌크·노드·마스크 표본](hall-bulk/README.md)
