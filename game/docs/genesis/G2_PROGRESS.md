# G2 진행 기록

> **[FLOW-1A 구현과 체험 방법](FLOW_1A_REPORT.ko.md)**　2막 5장 수문 → 6장 운상정 → 7장 벼랑의 부처와 축. 아래 표는 G2 최초 통합 당시의 기록이다.

**[정식 통합]** · 2막 1~10장(전역 11~20장)과 막 결말을 1막이 들어간 master(`d733b92aa`) 위에 합쳤다. 플레이 주소는 [공식 게임](https://sys8994.github.io/honro/) 하나다. 정상 전투 완주와 실제 기기 속도는 미확인이다.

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
| 15 | 완성 | 완성 | 완성 | 수문, 운상정, 운객, 손잡이, 돌 놓는 소리, 결과. 윗길·아랫길과 손잡이를 먼저 돌리는 순서도 걸어서 확인 (적은 치움) |
| 16 | 완성 | 완성 | 완성 | 두 눈 등불, 명선, 법당, 기록, 결과 (새 천장 아래에서 다시 확인) |
| 17 | 완성 | 완성 | 완성 | 축 되찾기, 석공 부자의 수리, 버티기, 매달린 바위를 실제 화살로 떨어뜨림, 결과 |
| 18 | 완성 | 완성 | 완성 | 사라지는 화살, 신호줄, 인양, 세 사람 걸어 나오기, 종지기 제압, 종이 앉기까지, 결과 |
| 19 | 18장과 같은 방 | 완성 | 완성 | 세 작별, 남은 혼들, 받침의 글자, 종에 귀 대기, 결과. 대사는 제자리에서 바로 나온다 |
| 20 | 완성 | 완성 | 완성 | 여섯 사람을 데리고 네 구간 걷기, 굴 어귀, 흔적 둘, 굵은 나무, 나무에 박힌 깃, 결과, 막 결말, 결말 뒤 이어하기 |

확인은 영웅을 자리로 옮기고 실제 규칙(살피기·구조·도착)을 부르는 상태 재현이다. 적은 대부분 점검용으로 치웠다. 정상 전투 완주는 하지 않았다. 실제 기기 속도는 미확인이다.

실제 발사로 확인한 것: 17장 매달린 바위 낙하, 18장 사라지는 화살. 사라지는 화살이 한 번만 일어나고, 값을 돌려받고, 날아가는 도중에 닫아도 중복되지 않는 것은 `topview/tests/act2-vanish.test.mjs`가 검사한다.

## 추가 디렉션 재검토 (2026-12-26)

[추가 디렉션](G1_G2_DIRECTION.ko.md)에 따라 완성한 장을 모두 다시 봤다. 몬스터 수는 처음 배치와 나중 합류를 나눠 적는다.

| 장 | 시간대·분위기 | 큰길 밖의 단서와 처음 만나는 것 | 교전 변화와 이유 |
|---|---|---|---|
| 11 | 이른 아침, 젖은 숲의 깊은 녹색 그늘과 비껴드는 볕 | 못가의 단지 → 폭포 옆 바위 사이로 들어가면 누가 숨어 지낸 자리. 서쪽 비탈 위에는 장승 하나가 선 꽃밭 | 9→18, 합류 9. 매듭마다 지키는 무리를 하나씩 두고, 바위 위에서 잠든 개 셋은 가까이 가면 함께 깬다 |
| 12 | 흰 안개를 먹빛 바위와 솔이 가른다 | 내려가는 길가의 작은 돌탑 → 갈래 끝 단에 바퀴 수를 센 돌탑들. 여기서는 세 겹의 길이 한 등성이로 보인다 | 6→15, 합류 13. 등성이 하나라 줄지어 온다. 밀면 멀리 떨어진다 |
| 13 | 어두운 굴에 떨어지는 빛 한 줄기 | 남쪽 벽의 좁은 틈과 붉은 잎 → 작은 천창 아래 홀로 자란 단풍 | 7→17, 합류 4. 석문을 지키는 넷이 매달린 돌 바로 밑에 선다 |
| 14 | 등잔이 켜진 마을과 불 꺼진 집들 | 아랫마을 아래로 꺼진 계단 → 상을 차려 둔 채 비운 집. 동쪽 물가에는 물에 흘려보낸 등잔 | 6→16, 합류 15. 세 집이 저마다 다른 무리에게 막혀 있어 구하는 순서가 달라진다 |
| 15 | 청록 물빛의 굴, 운상정은 한낮 그대로 | 벚나무에서 폭포 발치를 건너 → 구름 너머로 정자를 돌아보는 바위 | 6→16, 합류 6. 수문 둘레와 물줄기 뒤에 모았다. 운상정에는 없다 |
| 16 | 석불 얼굴에만 드는 빛, 발치의 작은 불 | 뜰 서쪽 끝의 낮은 굴 → 줄지어 앉은 작은 석불과 깎다 만 돌 | 7→16, 합류 6. 석등 둘이 뜰 양 끝을 잡고, 다리에 오르면 박쥐가 깬다 |
| 17 | 아래에서 올라오는 화덕 빛과 그을음 | 오르막 옆 벽 뒤 → 부러진 고정쇠를 부러진 차례대로 늘어놓은 방 | 6→16, 합류 9. 건널목을 지키는 무리가 매달린 바위 아래 선다 |
| 18 | 녹청색 어둠, 종 하나 | 계단 발치에서 안쪽 어둠으로 → 혀를 뺀 작은 종들 | 종지기+5→종지기+14, 합류 10. 줄마다 지키는 무리가 있어 어느 줄부터 끊을지 고른다 |
| 19 | 같은 방, 촛불 | 같은 방의 종들에 혀가 돌아와 있고, 지나가면 한 번 울린다 | 없음. 작별의 시간을 지킨다 |
| 20 | 굴의 어둠에서 해 뜨기 직전 숲으로 | 주막 뒤 비탈의 꺼진 등잔 → 14장에서 흘려보낸 등잔들이 모인 웅덩이 | 6→11, 합류 7. 걷는 사람들보다 앞서 비울 수 있게 굴 안에만 두었다. 숲에는 굴 어귀 한 무리뿐이다 |

## 1막에서 이어받는 상태

2막은 10장을 마친 실제 기록에서 시작한다. 임시 시작 버튼과 꾸며 낸 1막 결과는 게임에서 뺐다(2026-12-26).

- 10장 결과와 1막 결말을 마치면 11장 쉼터로 이어진다. 소단은 아직 일행이 아니라 불가에 함께 앉은 사람이다.
- 소단은 11장이 시작될 때 파티 레벨로 한 번 합류하고 합류 보상도 한 번 받는다.
- 1막 끝의 장비 선택(`eq_co_t1_choice`)은 플레이어에게 남는다.
- 같은 규칙으로 만든 1막 결과는 검사에서만 쓴다: `topview/tests/fixtures/act1-result.mjs`.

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

2막 제작은 끝났다. 이 문서를 고칠 일은 공개판에서 나온 결함과 3막의 인계뿐이다.

- 21장을 등록하면 20장을 마친 기록이 그 쉼터로 이어진다. 넘기는 값은 위의 표에 있다.
- `genesis/g2`와 master를 다시 합칠 때는 `topview/generated`를 파일 하나씩 합치지 않는다. 폴더 전체를 master 쪽으로 되돌리고 직전 정식 발행을 [배포 SOP](../RELEASE_OPERATION_GUARD.md)대로 등록한 다음 `npm run build`로 다시 만든다. 이름이 해시라 git이 서로 다른 파일을 하나로 섞는다.

### 통합하면서 확인한 것 (2026-12-26)

- 1막의 master 통합(`d733b92aa`)과 그 Pages 배포 성공(2026-12-26 07:22 UTC)을 확인한 뒤 합쳤다. 공용 파일에서 겹친 곳은 장 배치, 풀, 장면 렌더와 물, 쉼터 소리, 충돌 판정이고 양쪽 기능을 모두 남겼다.
- master의 정비 동행 선택(`8c5a616b`)과 행동을 마친 자리의 자동 관찰은 그대로 둔다. 2막에서 저절로 일어나는 것은 흔적 읽기, 말 건네기, 획 짚기, 축·받침 살피기, 장부 펴기처럼 보고 듣는 일이다. 줄 거두기, 구출, 수문 돌리기는 직접 고른다.
- 정상 기록으로 9장 → 10장 끝 → 1막 결말 → 11장 쉼터 → 소단 합류(네 사람, 파티 레벨, 보상 한 번) → 저장 → 새로 열기 → 11장 전투 재개까지 공식 빌드에서 이어진다.
- `topview/tests` 전체를 파일별로 돌렸다. `hce-char-final`과 `worldcraft-terrain`(솔문 산포 해시)은 손대지 않은 master `0b1ba89e7`에서도 같은 자리에서 실패한다. 나머지는 통과한다.
- 파티가 기다리기만 하는 교전을 장마다 다섯 차례 돌렸다. 적은 깨어나 다가오고 길 찾기에서 멈추지 않는다. 지킬 사람은 세 차례 안에 죽지 않는다.
- 한 화면의 삼각형은 39만~46만(14·15·18·20장)으로 1막 5장(121만)보다 적다.
- 이전 장 지도를 메모리에서 바로 내리는 처리(`topview/src/install.mjs`)는 이제 정식판에서도 켜진다.
