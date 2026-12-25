# G2 진행 기록

**[G2 ready]** · 2막 1~10장(전역 11~20장)과 막 결말, 누적 배포 5회. 정상 전투 완주와 실제 기기 속도는 미확인이다.

- 기준: `e2568c5c3` (genesis/g1) · 원본 `genesis/g2` · 정적 `preview/genesis-g2` · 설계 정본 [G2_DESIGN](G2_DESIGN.ko.md) · 주소 [G2_PLAY](G2_PLAY.md)
- 마지막으로 끝낸 장: **2막 10장(20장)과 막 결말**, 5차 배포 완료
- 사용자 추가 지시(2026-12-25): 굴은 반드시 천장이 막고 바닥은 굴다워야 한다. 운상정은 한낮의 산 중턱, 발아래 구름, 기와 정자, 다리와 암교로 이어진 여러 암봉이다. 모든 장에 적용한다.

## 장별 상태

| 장 | 지도 | 이야기·규칙 | 장면 카드 | 확인 |
|---|---|---|---|---|
| 11 | 완성 | 완성 | 완성 | 매듭 셋, 주민 구출, 폭포 위, 결과, 다음 쉼터, 이어하기 |
| 12 | 완성 | 완성 | 완성 | 길표 세 겹, 종소리, 위·아래 두 출구, 위로 나가면 13장이 윗길에서 시작, 결과 |
| 13 | 완성 | 완성 | 완성 | 권양기, 석공 구출, 석문, 결과 |
| 14 | 완성 | 완성 | 완성 | 세 집 구출, 등잔집으로 함께 걷기, 위쪽 출구, 결과 |
| 15 | 완성 | 완성 | 완성 | 수문, 운상정, 운객, 손잡이, 돌 놓는 소리, 결과 |
| 16 | 완성 | 완성 | 완성 | 두 눈 등불, 명선, 법당, 기록, 결과 (새 천장 아래에서 다시 확인) |
| 17 | 완성 | 완성 | 완성 | 축 되찾기, 석공 부자의 수리, 버티기, 매달린 바위를 실제 화살로 떨어뜨림, 결과 |
| 18 | 완성 | 완성 | 완성 | 사라지는 화살, 신호줄, 인양, 세 사람 걸어 나오기, 종지기 제압, 종이 앉기까지, 결과 |
| 19 | 18장과 같은 방 | 완성 | 완성 | 세 작별, 남은 혼들, 받침의 글자, 종에 귀 대기, 결과. 대사는 제자리에서 바로 나온다 |
| 20 | 완성 | 완성 | 완성 | 여섯 사람을 데리고 네 구간 걷기, 굴 어귀, 흔적 둘, 굵은 나무, 나무에 박힌 깃, 결과, 막 결말, 결말 뒤 이어하기 |

확인은 영웅을 자리로 옮기고 실제 규칙(살피기·구조·도착)을 부르는 상태 재현이다. 적은 대부분 점검용으로 치웠다. 정상 전투 완주는 하지 않았다. 실제 기기 속도는 미확인이다.

실제 발사로 확인한 것: 17장 매달린 바위 낙하, 18장 사라지는 화살. 사라지는 화살이 한 번만 일어나고, 값을 돌려받고, 날아가는 도중에 닫아도 중복되지 않는 것은 `topview/tests/act2-vanish.test.mjs`가 검사한다.

## 1막에서 받을 상태와 임시 가정

2막 시작 상태는 `topview/src/genesis/act2-start.mjs` 한 곳에 있다. 1막 완료를 정상 저장에 꾸며 넣지 않으며, 이 미리보기의 `2막 시작`에서만 쓴다. 통합할 때는 이 파일을 실제 10장 결과로 바꾼다.

- 1~10장을 한 번씩 끝낸 경험치와 보상, 세 사람 모두 10레벨, 기예는 기본 수련 순서로 배운 상태
- 연실·춘례·돌당골 주민·소단이 모두 살아 있고, 홍만의 장부(사라진 열세 사람)를 읽었다
- 소단은 11장이 시작될 때 파티 레벨로 한 번 합류하고 합류 보상도 한 번 받는다
- 1막 끝의 장비 선택(`eq_co_t1_choice`)은 플레이어에게 남겨 둔다
- 저장의 `honroG2PreviewStart`가 이 가정으로 시작한 기록임을 알린다

`topview/data/cte-act1-01|02-world3d.json.gz`는 기준 커밋에서 원본 지도보다 오래된 상태였다. 빌드가 원본에 맞춘 것이며 1막 원본은 고치지 않았다.

## 20장에서 내보낼 상태

프로필 한 벌이다. 3막은 다음 값을 읽으면 된다.

| 값 | 뜻 |
|---|---|
| `cleared[11..20]`, `honroFlags['cleared-N']` | 장 완료와 방문 수 |
| `recruited`, `party` | 설오·담허·휘겸·소단 |
| `heroes`, `equipment` | 네 사람의 경험치·기예·장비와 보상 기록 |
| `honroAct2Kept.vanished` | 18장에서 화살이 사라지는 일을 겪었다. 겪은 사람만 20장 나무에서 깃을 찾는다 |
| `honroAct2Ways[12]`, `[14]` | 12·14장에서 위(`high`)로 나갔는지 아래(`low`)로 나갔는지. 13·15장의 시작 자리를 정한다 |
| `honroNarrative`, `record` | 읽은 이야기와 여정 기록 |
| `seen['act-ending-v1:20']` | 2막 결말을 보았다 |
| `honroJourney.stageId`, `restStageId` = `null` | 다음 장이 아직 없다. 21장이 등록되면 그 쉼터로 이어 준다 |

이야기로 넘기는 것: 석공 부자를 비롯한 여섯 사람은 읍성으로 갔다. 굴 안의 시간이 멎어 있었고, 저문골의 이름과 왕실 봉인이 찍힌 짐의 기록이 강변 읍성 문서고에 있다. 운객은 아무것도 설명하지 않았다.

## 고친 공용 파일

2막만의 파일(`shared/data/act2/`, `topview/editable/cte/act2-*`, `topview/src/act2-cutscenes/`, `topview/src/rebirth/act2/`, `topview/src/genesis/`, `shared/runtime/act2-journey.js`, `act2-vanish.js`, `tools/genesis/act2/`)을 뺀 목록이다. 이유는 각 커밋 제목에 있다.

| 갈래 | 파일 |
|---|---|
| 지형·지도 | `topview/src/cte/` (`map`, `movement`, `terrain-sculpt`, `cave-structures`, `campaign-pilot`, `campaign-placement`, `campaign-quest`, `quest-guidance`, `quest-progress`, `editor-*`), `topview/tools/` (`compose-stage`, `build-cte-campaign`, `cte-campaign-source`, `cte-quest-plan`), `topview/editable/terrain/doodads.json` |
| 카메라·충돌·투사체 | `world3d-camera-cutaway`, `world3d-collision`, `world3d-combat`, `world3d-projectiles`, `world3d-overlay`, `world3d-view`, `hpx-attacks`, `hpx-parameters`, `hpx-scenery` |
| 그림 | `topview/src/rebirth/` (`look`, `pipeline`, `sky`, `water`, `ground`, `foliage`, `cover`, `air`, `index`, `entry`, `options`), `world3d-light`, `world3d-cave-lights`, `world3d-scenery`, `world3d-props`, `world3d-object-art`, `world3d-vfx-*`, `field-textures` |
| 인물·장면 | `world3d-actors`, `character-motion`, `chapter-motion`, `resting-stance`, `actor-geometry*`, `cutscene-director`, `cutscene-poses`, `campaign-field` |
| 규칙 | `shared/runtime/` (`act2`, `interactions`, `journey-content`, `main`, `menu-ui`, `monster-*`, `mukjong-audio`, `objectives`, `profile-store`, `rest-journey`, `story`, `story-direction`, `story-staging`, `title-markup`, `world`) |
| 적 | `shared/engine/src/` (`engine`, `enemyAI`, `beastMelee`, `existence`, `fieldAudio`, `keeperRitual`, `monsterKinds`, `monsterPatterns`, `spatialPolicy`) |
| 쉼터·화면·묶음 | `rest-idle`, `rest-layout`, `ui-shell`, `ui2-rest-audio`, `install`, `maintenance`, `panel-art.css`, `shared/build.mjs`, `topview/build.mjs`, `tools/rebirth/package-preview.mjs`, `tools/sfx/campaign.mjs`, `game/config/npc-portraits.json` |

1막에도 닿는 변화: 바위 지붕 아래의 전술 카메라가 낮게 눕고, 이야기로 걷는 짐승과 사람이 걷는 동작을 낸다. 대사를 바로 띄우는 규칙은 2막 장과 싸움이 없는 장에만 적용된다.

## 다음 작업

G2 범위의 남은 제작은 없다. 사용자 플레이 의견을 받아 고치고, 1막과의 접속은 G2_PLAN §6대로 별도 통합 담당자가 한다.
