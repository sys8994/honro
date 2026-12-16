# 1막 모델 원천과 역사적 외형 대응

현재 GLB·Blender의 고유 제작 원천을 찾는 표다. 장·종·시트·판정은 전환 당시 로스터/비교 이력이며, 현행 CTE의 전투 편성·미술 합격을 다시 정의하지 않는다. 현행 1막 배역·변종·삼각형·리그는 [MONSTER-FINAL 출고표](../../game/docs/topview/WORLD_3D_CHARACTER_ROLLOUT_PLAN.ko.md#monster-final--1막-전-계열)를 참조한다. 실제 현재 모델은 manifest와 3D 소유자의 ID를 대조하고 [제작 정본](../../game/docs/MONSTER_ART_PIPELINE.md)을 따른다.

**현행 예외** · 아래 표의 possessed·mourner·medium Blender 파일은 교체 전 이력이다. 현행 원천은 [경량 인간형 제작 코드](../../tools/character-pipeline/act1_hostiles.py)와 [실제 장별 대응](../../game/docs/topview/WORLD_3D_CHARACTER_ROLLOUT_PLAN.ko.md#1막-경량-인간형-몬스터--실행-기록)이다. 들린 사람과 상두꾼은 3~10장, 무녀는 5장에 대응한다.

**경량 NPC** · 연실·백산·일반 마을 주민 등 아래 Blender 표본은 초기 이력이다. 현행 10종은 [공용 기저](../../tools/character-pipeline/act1_npc.py)와 [마감·결속물 예외](../../game/docs/topview/WORLD_3D_CHARACTER_SOP.ko.md#123-감량-우선순위)를 따른다.

**짐승 교체** · hound·boar·stag·crow·bat의 현행 메시 원천은 [beasts.py](scripts/beasts.py), 본과 키는 [creatures.py](scripts/creatures.py)다. 아래 초기 미달·채택 판정 이후의 교체는 [BEAST-REMAKE](../../game/docs/topview/WORLD_3D_CHARACTER_ROLLOUT_PLAN.ko.md#beast-remake--1막-짐승)에 기록했다.

격리된 프로필에서 원본 전장 1~10을 실제로 열고 초기·숨김 로스터, 장 이벤트, 상여 증원 선택지의 ID와 재질 계통을 등록했다. 다음 표는 같은 기존 시각 외형으로 들어오는 변종을 포함한다. 예를 들어 점복무녀는 일부 유닛의 내부 전투 분류가 짐승이지만, 화면은 무녀의 얼굴·복식으로 구별한다. [개체·증원 ID](inventory.json)

표의 등록 상태는 제작 브랜치의 실제 게임을 기준으로 한다. 17 외형과 소환 8종의 초기 표시 경로를 확인했다. 최종 집중 검수와 남은 결함은 [출시 후보 기록](https://github.com/sys8994/honro/blob/44424c083cd3664c15bc21e29cffa67f4ff52626/experiments/act1-monsters/RELEASE_CANDIDATE.ko.md)에 있다.

| 런타임 외형 | 기존 이름 | 장 | 원래 시트·동작 계획 | 상태 |
|---|---|---|---|---|
| [hound](model/hound.blend) | 그슨대, 들린 산개 | 1, 2, 3, 4, 5, 6, 7, 8, 9, 10 | turns-hound, 보행·짧은 돌진·물기·피격·쓰러짐 | GLB 적용, 1장 물기 회귀 통과. 낮은 턱과 체중 이동 개선, 앞다리 겹침과 흉곽 미달. [현장 포즈](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/act1-monsters/evidence/hound-bite-motion.jpg) |
| [crow](model/crow.blend) | 들린 까마귀 | 1, 2, 3, 4, 5, 6, 7, 8, 9 | turns-crow, 날갯짓·급강하·발사·피격·추락 | 기존 GLB 채택, `HCW01`·`HCW02` 발사와 포즈 확인 |
| [stag](model/stag.blend) | 들린 숫사슴 | 1, 2, 6, 7 | turns-stag, 보행·뿔 낮추기·들이받기·피격·쓰러짐 | GLB 적용, 출시 후보 표본 검수 |
| [ghost](model/ghost.blend) | 떠도는 혼 | 1, 2, 3, 4, 5, 6, 7, 8, 9, 10 | turns-ghost, 대기·활주·팔 뻗기/시전·피격·소산 | GLB 적용, 출시 후보 표본 검수 |
| [boar](model/boar.blend) | 들린 멧돼지 | 1, 2, 3, 4, 5, 6, 8, 9, 10 | turns-boar, 보행·땅 긁기·직선 돌격·피격·쓰러짐 | GLB 적용, 3장 돌진·취소 회귀 통과. 아래 볼 개선, 먼 줌 엄니 뿌리와 뒤 갈기 미달. [현장 A/B](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/act1-monsters/evidence/boar-jowl-turns-1.70.jpg) |
| [bat](model/bat.blend) | 들린 산박쥐 | 1, 2, 3, 6, 7, 8, 9 | turns-bat, 날갯짓·급회전·공격·피격·추락 | 날개 겹침과 공격 자세 교정, `HBT01`·`HBT02` |
| [ferry_warden](model/ferry_warden.blend) | 침수된 나루장승 | 3 | bearing-ferry_warden, 비틀림·대기·주박 실행·피격·전도 | 돌 얼굴의 이마·코·턱 재구성, 두 줌 P1 해제 |
| [possessed](model/possessed.blend) | 들린 사람 | 3, 4, 5, 7, 8, 9, 10 | bearing-possessed, 보행·발사 준비·실행·피격·쓰러짐. 3장 `LA01`·`LA02` | GLB 적용, 두 화살과 준비·공격·회복 확인. 등 옷 개선, 먼 줌 무릎과 팔 미달. [현장 포즈](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/act1-monsters/evidence/possessed-cloth-attacks.jpg) |
| [mourner](model/mourner.blend) | 들린 상두꾼 | 3, 4, 5, 6, 7, 8, 9, 10 | bearing-mourner, 무게 있는 보행·시전·피격·쓰러짐 | GLB 적용, 출시 후보 표본 검수 |
| [medium](model/medium.blend) | 점복무녀 | 5, 10 | bearing-medium, 굽은 보행·시전·피격·쓰러짐 | GLB 적용, 출시 후보 표본 검수 |
| [shade](model/shade.blend) | 매듭진 수의귀 | 5, 7 | bearing-shade, 떠내려오는 이동·시전·피격·풀림 | GLB 적용, 5장 결박 회귀 통과. 기본 줌의 옆면 이음선 개선, 공격 중 평행한 주름과 먼 줌의 결박 미달. [현장 A/B](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/act1-monsters/evidence/shade-fold-turns-1.70.jpg) |
| [binding](model/binding.blend) | 바깥 주박, 상여 결박 1, 상여 결박 2, 주박목 | 5, 8, 10 | 지도 목표물, 고정·피격·파괴 | GLB 적용, 출시 후보 표본 검수 |
| [pier_warden](model/pier_warden.blend) | 부러진 교각귀 | 6 | bearing-pier_warden, 두 받침 이동·거치·피격·결속 해제 | GLB 적용, 출시 후보 표본 검수 |
| [lantern](model/lantern.blend) | 도깨비불, 봉인 앞 도깨비불, 봉인길 도깨비불, 시종 꼭두, 혼을 삼킨 등불 | 6, 7, 8, 9, 10 | lantern, 흔들림·점화·피격·떨어짐 | GLB 적용, 출시 후보 표본 검수 |
| [warden](model/warden.blend) | 들린 장승 | 8 | bearing-warden, 뿌리 이동·시전·피격·전도 | 목각 이마·턱과 가지 팔 교정, [두 줌 판정](https://github.com/sys8994/honro/blob/44424c083cd3664c15bc21e29cffa67f4ff52626/experiments/act1-monsters/RELEASE_CANDIDATE.ko.md) |
| [empty_bier](model/empty_bier.blend) | 빈 상여 | 8 | bearing-empty_bier, 전진·멈춤·주술 실행·피격·침하 | GLB 적용, 출시 후보 표본 검수 |
| [sodan](../../experiments/character-refinement/model/final/sodan.blend) | 소단 | 10 | sodan, 기존 리그 사용, 보행·시전·협력 후 아군 | 기존 GLB |

2D 지도에 가리기·표식으로만 배치되는 정적 구조와 공격 가능한 결박은 엔진 로스터로 구별한다. 우군 상여와 운반대, 지원 주민은 기존 우군 그래픽을 유지한다.


## 스킬로 생성되는 모델

1막의 소단이 사용하는 기예에서 네이티브 생성 경로가 제공하는 8종의 리그를 등록했다. 사거리·지면·소멸은 그대로 엔진이 판단한다.

| 종류 | 이름 | 원래 설계와 새 움직임 |
|---|---|---|
| [summon_stalker](model/summon_stalker.blend) | 배회령 | 송진빛 옷과 회청 겹옷, 접근·공격·풀림 |
| [summon_lantern](model/summon_lantern.blend) | 등불귀 | 틀 안의 흰 불빛과 늘어진 매듭, 흔들림·탄 발사·소멸 |
| [summon_charger](model/summon_charger.blend) | 돌격귀 | 나무 장비를 휘두르는 청회색 영체, 전진·돌격·복귀 |
| [summon_warden](model/summon_warden.blend) | 호혼령 | 나무 가면과 몸통 결속, 보호 위치 이동·시전 |
| [summon_host](model/summon_host.blend) | 문지기귀 | 두 목제 문판 사이의 영체, 접근·전개·복귀 |
| [summon_eater](model/summon_eater.blend) | 먹귀 | 벌어진 턱·낮은 몸과 팔, 먹이 붙잡기·방출·넘어짐 |
| [summon_echo](model/summon_echo.blend) | 반향령 | 회백색 어깨와 늘어진 청회 몸, 출현·시전·소산 |
| [summon_earthbound](model/summon_earthbound.blend) | 지박령 | 부적과 뿌리가 붙은 기둥, 영역 발현·피격·쓰러짐 |
