# 혼로 1막 실시간 3D 전환 검수 보고서

**1~10장 실행 후보의 통합을 완료했다. 정식 채택 판정은 미달이다.** 191개 적·공격 목표 ID, 42개 스폰·증원 항목을 확인했다. 기존 적 외형 17종과 소환 8종이 네이티브 탑뷰에서 3D 경로에 연결된다. 새로운 편집 Blender와 스킨 GLB는 24쌍이며 10장 소단에는 기존 승인 GLB를 사용한다. 미술 형태, 일부 동작 타이밍, 하드웨어 부하 검수가 배포에 남아 있다. [종별 등록부](INVENTORY.ko.md) · [작업 브랜치](https://github.com/sys8994/honro/tree/codex/act1-monsters-live-3d)

## 제작 자산과 실제 화면

| 대상 | 편집 원본과 런타임 | 실제 현장 자료 |
|---|---|---|
| 산개, 까마귀, 사슴, 떠도는 혼, 멧돼지, 박쥐 | `hound`, `crow`, `stag`, `ghost`, `boar`, `bat` | [기본 줌 A/B](evidence/field-01.jpg) · [산개 동작](evidence/pilot-hound.jpg) · [까마귀 동작](evidence/pilot-crow.jpg) |
| 나루장승, 들린 사람, 상두꾼, 점복무녀, 수의귀, 주박목 | `ferry_warden`, `possessed`, `mourner`, `medium`, `shade`, `binding` | [기본 줌 A/B](evidence/field-01.jpg) · [무녀·주박목·교각귀 재조형](evidence/structure-r3.jpg) |
| 교각귀, 도깨비불, 들린 장승, 빈 상여, 소단 | `pier_warden`, `lantern`, `warden`, `empty_bier`, `sodan` | [기본 줌 A/B](evidence/field-02.jpg) · [6장 지상 교각귀](evidence/pier-warden.jpg) |
| 배회령, 등불귀, 돌격귀, 호혼령, 문지기귀, 먹귀, 반향령, 지박령 | `summon_` + `stalker`, `lantern`, `charger`, `warden`, `host`, `eater`, `echo`, `earthbound` | [원래 외형](evidence/summon-reference.jpg) · [10장 실물 소환 전후](evidence/summons-comparison.jpg) |

편집 원본과 게임용 모델의 파일명은 표의 키를 따른다. 소단은 기존 자가개선 최종 Blender와 GLB의 SHA-256 일치를 확인해 보존했다. 신규 24종의 원본에는 각각의 메시, 관절, 가중치 및 Actions가 담겼다. 신규 GLB의 파일 총량은 약 3.34 MiB다. 각 모델의 `Idle`, `Walk`, `Prepare`, `Attack`, `Recover`, `Hurt`, `Death` 길이와 전체 동작 범위, 해시를 등록했다. 행동별 클립이 존재한다는 점과 게임에서 모든 기술의 준비·실행·복귀가 이미 검수됐다는 점은 별개의 상태다. [Blender 원본](model) · [GLB](../../topview/assets/characters3d) · [클립과 해시](../../topview/assets/characters3d/manifest.json)

A는 3D 후보, B는 비교에 사용한 기존 2D다. 일부 비교 컷은 가림 밖에서 실루엣을 확인하려고 원래 스테이지의 통행 가능 지면에 잠시 옮겨 촬영했다. 원형 표식만 남거나 본체가 배경에 묻힌 컷은 표시 검증에 쓰지 않았다. 최종 가독성의 기준은 실제 1.70×와 1.19× 전장이다. [현장 캡처 기록](evidence/field.json)

## 시각 검수와 다음 교정

- 대표 산개와 까마귀는 두 독립 검수에서 형태·접지·비행의 미달을 확인했다. 산개의 흉곽, 견갑, 두개골을 분리하고 까마귀의 가슴과 부리, 끝깃을 키웠다. 보행과 날개 동작은 게임 카메라에 시간 순서대로 남겼다. 원화 다각도 알파를 겹쳐 만든 입체는 다리와 날개가 사라져 폐기했다. 원화 UV를 투영한 후보도 큰 형태와 시인성을 해결하지 못해 채택에서 제외했다. [대표 검수](PILOT_REVIEW.ko.md)
- 17종 전수에서 몬스터끼리 비슷해지는 형태와 가림을 독립적으로 확인했다. 점복무녀는 앞으로 굽은 상체와 밝게 갈라지는 겉옷, 결박목은 교차하는 굵은 밧줄과 붉은 천을 다시 만들었다. 교각귀는 두 받침을 벌리고 그 상단을 넓은 각진 돌머리로 묶었다. 어느 조건에서 본체가 표식에 묻히는지 추가 확인이 필요하다. [1차 전수 검수](FIELD_REVIEW_R1.ko.md) · [2차 전수 검수](FIELD_REVIEW_R2.ko.md) · [최종 후보 독립 검수](FIELD_REVIEW_FINAL.ko.md)
- 소환수에는 등불 틀, 나무 장비, 문판, 목제 가면과 결속, 넓은 소매 및 부적처럼 게임 크기에 남는 형상을 강화했다. 최종 판정에 필요한 전체 소환 동작과 특수 스킬, 모든 방향의 접지·공격·피격 프레임은 일부 미검증이다. [소환수와 전투 검수](SUMMON_REVIEW.ko.md)

### 카메라 복귀와 추가 조형

6장 교각귀가 사라진 컷은 같은 기본 줌과 발점에서 다시 찍었다. 첫 카메라 이동 후 워커 아틀라스가 비어 있을 때 교각귀와 주변 3D 배우가 보이지 않았다. 첫 비트맵이 도착한 뒤 같은 위치에 나타났다. 이미 그린 개체는 카메라 복귀 중 새 셀이 아직 없을 때 직전 실시간 3D 그림을 유지한다. 아틀라스 응답을 의도적으로 늦춘 실제 전장 검사에서 이전 판본은 교각귀를 숨겼고 수정판은 유지했다. 새로 등장한 모델은 최초 비트맵을 기다린다. [워커 대기와 첫 표시](evidence/pier-cold-camera.jpg) · [재진입 회귀](evidence/pier-presence.json)

침수된 나루장승은 윗돌과 입, 발치의 돌무더기를 다시 만들었다. 매듭진 수의귀는 비어 있는 이중 두건, 몸을 감은 매듭, 비대칭 자락을 따로 모델링했다. 빈 상여는 지붕 아래 틈을 키우고 휘장, 처마, 운반채의 실루엣을 정리했다. 3·5·6·8장 입장·이동·발사·재개를 다시 확인했다. [추가 조형 1.70×](evidence/continuation-1.70.jpg) · [추가 조형 1.19×](evidence/continuation-1.19.jpg) · [재실행 결과](evidence/continuation-game.json)

독립 비교에서 세 대상의 주요 구조는 더 잘 구분됐다. 나루장승의 돌 얼굴과 목 매듭, 수의귀의 교차 결박과 접힌 자락, 빈 상여의 휘장과 멜대 매듭은 기준에 미달했다. 도깨비불에 종이 면의 자체 발광을 더했다. 두 줌에서 등불로 식별됐지만 케이지 하단이 원화보다 길고, 노란 면이 먼 줌에서 표식처럼 읽힌다는 판정을 받았다. 네 대상 모두 후보 상태다. [나루장승·수의귀·교각귀·상여 비교](evidence/continuation-live.jpg) · [등불 전후](evidence/lantern-appearance.jpg)

원래 전투의 몬스터 특수 행동 이벤트를 3D 공격·회복 포즈에 연결했다. 6장 합법 지면에 교각귀의 공격 준비 상태를 둔 통제 검사에서 실제 전투 엔진을 실행했다. 적중 분기는 피해와 `release` 신호 뒤 `Attack` 포즈가 표시됐다. 취소 분기는 이전 판본에서 `Prepare`에서 `Idle`로 바로 갔다. 수정판은 체력 변화 없이 `recover`와 `Recover`를 표시했다. [이전 표시](evidence/pattern-motion-baseline.json) · [수정판](evidence/pattern-motion.json)

### 교각 받침과 상두꾼, 합체·수리·시전

- 교각귀는 앞뒤로 엇갈린 두 받침, 각진 돌머리와 기울어진 밧줄을 다시 조형했다. 중간 후보는 동·서에서 나아진 대신 북서·남동에서 겹쳐 발 간격을 한 번 더 수정했다. 최종 독립 검수에서 1.70×의 여덟 방향 모두 두 발끝을 식별했다. 1.19×의 동·서는 두 끝이 희미하고, 원화의 돌 얼굴과 갈라진 목재 끝은 여전히 미달이다. [교각귀 1.70×](evidence/pier_warden-turns-1.70.jpg) · [1.19×](evidence/pier_warden-turns-1.19.jpg)
- 상두꾼에는 뾰족한 베 두건, 앞쪽 얼굴 틈, 어깨에서 뒤로 흐르는 짚옷과 들어 올린 지팡이를 만들었다. 정면·후면·좌우 정지 컷에서 이전보다 상두꾼의 외곽이 읽혔다. 원화의 깊은 얼굴 틈, 여러 층의 짚옷과 손 위로 길게 솟는 지팡이는 먼 줌에서 약하다. [상두꾼 1.70×](evidence/mourner-turns-1.70.jpg) · [1.19×](evidence/mourner-turns-1.19.jpg)
- 10장 도깨비불 합체 중에는 흡수된 개체를 3D 아틀라스와 전장 그림에서 뺐다. 주체 하나를 1.4배로 표시하는 배율은 기존 표현에 맞췄다. 네이티브 합체·분리 검사에서 `2 → 1 → 2` 몸체와 체력 보존을 확인했다. 이전 판본에서는 합체 중에도 두 몸체가 중복됐다. [합체 실제 화면](evidence/lantern-merge-field.jpg) · [수정 전](evidence/lantern-merge-baseline.json) · [수정 후](evidence/lantern-merge.json)
- 실제 엔진의 통제 장면에서 8장 시종 꼭두 수리는 `link`와 공격 포즈를 표시했고, 취소 때 상여 체력은 변하지 않았다. 10장 적대 소단은 `Draw → Cast → Recover`를 표시했고, 취소 때는 `Cast` 없이 `Recover`로 전환했다. 3·6·8·10장 입장·이동·발사·재개도 다시 통과했다. 이 검사로 포즈 연결을 확인했으며 자연스러운 접지와 전수 특수 모션은 계속 검수한다. [6장 재실행](evidence/pattern-motion-r3-6.json) · [8장 수리](evidence/pattern-motion-r3-8.json) · [10장 소단](evidence/pattern-motion-r3-10.json) · [플레이 회귀](evidence/patterns-game.json)

### 떠도는 혼과 산개의 접지, 투사체 발사 포즈

- 떠도는 혼에 전용 리그를 만들었다. 긴 머리, 넓고 끝이 해진 소매, 높이가 다른 세 겹의 옷자락이 움직인다. 같은 5장 화면에서 밝은 얼굴과 검은 머리로 수의귀의 좁은 후드·허리 띠와 구분됐다. 독립 검수에서는 남·북에서 둥근 소매가 손을 가리고 정면 옷자락의 겹이 묻힌다는 판정을 받았다. 먼 줌에서는 머리와 큰 외곽으로 종을 구분한다. [두 개체를 함께 본 전장](evidence/spectres-field.jpg) · [1.70×](evidence/ghost-turns-1.70.jpg) · [1.19×](evidence/ghost-turns-1.19.jpg) · [시간순 고정 포즈](evidence/ghost-motion-samples.jpg)
- 산개의 `Walk` GLB를 240회 샘플링했다. 디딤 구간의 발바닥 높이는 13.09~27.07mm에서 0.08~2.39mm로 줄었다. 공격 중간에서 왼쪽 앞발 높이는 66.23mm에서 0.93mm로 줄고 오른쪽 앞발은 들린다. 새 모델은 같은 보폭을 쓴다. 게임 크기에서는 차이가 작고, 원화의 낮고 크게 쏠리는 돌진 자세는 미달한다. [발바닥 측정](evidence/hound-contact.json) · [게임 크기 포즈](evidence/hound-contact-samples.jpg)
- 엔진에서 새 투사체가 실제로 생성됐을 때 발사 포즈 요청을 기록한다. 렌더가 늦으면 회복 시간 안에 발사 자세를 한 번 제출하고, 새 비트맵 확인 후 회복으로 넘어간다. 5장 원혼 통제 검사에서 두 실행 모두 `HGS01` 투사체 하나와 피해 20을 확인했다. 앞 실행에서 건너뛴 `Attack`이 수정판에서 표시됐다. 별도 1장 플레이에서 설오 `Release`도 화면에 표시됐다. SwiftShader의 한 표본에서 설오의 첫 놓기 자세는 발사 승인 뒤 약 643ms였다. 실기에서 발사와 자세가 동시에 읽히는지는 미검증이다. [원혼 이전](evidence/ghost-cast-baseline.json) · [원혼 수정 후](evidence/ghost-cast-final.json) · [설오 수정 후](evidence/archer-release-final.json) · [실제 게임 영상](evidence/archer-hound-final.mp4)

### 들린 멧돼지와 들린 사람

- 멧돼지의 어깨를 높이고 뒷몸을 좁혔다. 주둥이와 바깥으로 굽은 엄니는 두 줌의 동·서에서 이전판보다 선명하다는 독립 판정을 받았다. 다음 후보의 갈기가 갑옷 조각처럼 보인다는 두 번째 독립 판정에 따라 롤백했다. 남·북에서는 남겨 둔 후보도 갈기 두 줄이 인공적으로 보인다. 정면에서 넓은 이마와 볼이 약하며, 돌진 중반에 몸통·다리 실루엣의 변화가 작아 절대 기준 미달이다. [기본 줌](evidence/boar-turns-1.70.jpg) · [먼 줌](evidence/boar-turns-1.19.jpg) · [시간순 포즈](evidence/boar-motion-samples.jpg) · [탈락한 후보 A](evidence/boar-rejected.jpg)
- `Walk`를 240회 샘플링한 결과 앞발의 디딤 높이는 2.62~37.67mm에서 −0.63~0.37mm로, 보폭을 보정한 앞발 이동량은 10.97~11.41mm에서 약 2.06mm로 줄었다. `Attack` 중간에 왼쪽 앞발은 0.36mm, 오른쪽 앞발은 50.62mm에 놓인다. 모션을 고정한 게임 스틸과 모델 공간의 접지는 실제 전장에서 보이는 타격감과 별도로 평가한다. [발바닥 정점 측정](evidence/boar-contact.json)
- 3장의 멧돼지는 돌진이 피해를 줬을 때도 기존 `recover` 신호만 보냈다. 공격을 실행했음을 같은 이벤트에 담아 3D `Attack`을 먼저 요청한다. 통제된 실전에서 피해 15를 주는 실행과 피해 0인 취소를 재현했다. 실행은 이전에 합성한 `Recover` 대신 `Attack`을 실제로 표시했고 취소는 `Recover`만 표시했다. 최종 패키지의 SwiftShader 재현에서는 돌진 시작 뒤 133ms에 공격 자세가 처음 표시됐다. 실기 지연은 미검증이다. [수정 전](evidence/boar-charge-baseline.json) · [수정 후](evidence/boar-charge-final.json)
- 들린 사람의 찢긴 옷과 드러난 팔을 먼저 수정했다. 독립 검수에서 옷 외곽은 개선됐으며 옆모습이 발목부터 직선으로 기울고 등은 커튼처럼 보였다. 후속 후보는 흉곽 본을 추가하고 골반을 낮췄다. 어깨가 앞으로 굽고 무릎과 발이 체중을 받아 두 줌의 동·서에서 더 자연스럽다는 독립 재검수로 채택했다. 먼 줌의 남·북에서는 찢긴 틈이 묻힌다. 공격 중간에 앞손이 나오지만 가슴보다 낮고 몸에 붙어 휘청이는 것처럼 보인다. 절대 기준 미달이며 1.19× 공격은 미검증이다. [기본 줌](evidence/possessed-turns-1.70.jpg) · [먼 줌](evidence/possessed-turns-1.19.jpg) · [시간순 포즈](evidence/possessed-motion-samples.jpg) · [흉곽 본 후보 A 재검수](evidence/possessed-rib-recheck.jpg)

### 매듭진 수의귀와 5장 결박

- 허리를 좁히고 끈을 교차시켰다. 독립 비교에서 기본 줌 남향의 결박은 선명해졌고 옆면의 밑단은 여전히 한 장처럼 보였다. 서로 다른 높이의 세 폭을 추가한 재검수에서는 북향의 겹쳐 찢긴 밑단이 개선됐다. 동·서에서는 밝은 평행선이 이음선처럼 보이고, 1.19×의 옷자락과 끈이 겹쳐 묻힌다. 빈 후드는 두 줌에서 보이지만 원화의 깊은 세로 틈은 약하다. 두 검수 모두 절대 기준 미달이다. 독립 검수는 GPT-6.2 Sol의 High 설정으로 진행했다. [기본 줌](evidence/shade-turns-1.70.jpg) · [먼 줌](evidence/shade-turns-1.19.jpg) · [시간순 포즈](evidence/shade-motion-samples.jpg) · [밑단 후보 B 재검수](evidence/shade-hem-recheck.jpg)
- 5장 실제 엔진의 통제된 전장에서 `HSH02` 경고에 대응한 뒤 결박을 실행했다. 피해 50, 다음 행동 이동량 55%, 3D `Attack` 포즈가 기록됐다. 5·7장 입장·이동·발사·재개와 떠도는 혼의 `HGS01`도 다시 확인했다. 녹화는 Cloud SwiftShader이며 모든 전투 방향과 실기 타이밍은 계속 미검증이다. [실제 전투 영상](evidence/shade-bind.mp4) · [결박 및 포즈](evidence/shade-bind.json) · [5·7장 입력 회귀](evidence/shade-chapter-regression.json)

### 산개의 돌진 준비와 체중 이동

- `Attack` 초반에 몸통을 낮춰 추진력을 모으고, 중간에는 어깨를 골반보다 낮춰 전진하도록 수정했다. 독립 비교에서는 서향 공격 0.26~0.50에 앞으로 체중이 실린다는 판단을 받았다. 0.50의 주둥이는 바닥을 향하고 두 앞다리가 가슴 아래서 겹쳐 물기 방향이 약하다. 동·서의 몸통이 원화보다 둥글고 목이 짧아 두 줌 모두 절대 기준 미달이다. [기본 줌](evidence/hound-load-turns-1.70.jpg) · [먼 줌](evidence/hound-load-turns-1.19.jpg) · [시간순 포즈](evidence/hound-load-motion.jpg)
- 240개 `Walk` 샘플의 발바닥 높이와 보폭 보정 이동량은 이전과 일치했다. `Attack` 중간에 지지 앞발은 1.71mm, 들어 올린 앞발은 101.53mm에 놓였다. 1장 실제 전투에서 설오 `A01`은 피해 75, 산개 `HBM01`은 피해 24를 줬다. SwiftShader 표본에서 산개의 첫 화면 공격 포즈는 피해 뒤 약 206ms에 나왔다. 실기 타이밍과 연속 접지는 미검증이다. [GLB 접지](evidence/hound-load-contact.json) · [실제 게임 영상](evidence/hound-load-combat.mp4) · [프레임과 피해 로그](evidence/hound-load-combat.json)

### 산개의 낮은 입질과 앞발 궤적

- 두개골을 처음 늘인 후보는 코끝이 들려 멧돼지처럼 보인다는 독립 판정으로 탈락했다. 이어서 코끝을 낮추고 좁혔으며, 공격 중에는 턱이 전방으로 열리도록 했다. 두 번째 독립 검수에서 서·동향 공격 0.50의 입질 방향이 개선됐다. 기본 줌에서 입이 벌어진 틈이 바닥에 묻히고, 동향의 앞다리가 갈고리처럼 합쳐진다. 먼 줌에서도 원화보다 높은 자세와 둥근 흉곽이 남아 미달이다. [현장 1.70×](evidence/hound-bite-turns-1.70.jpg) · [1.19×](evidence/hound-bite-turns-1.19.jpg) · [시간순 공격 비교](evidence/hound-bite-motion.jpg) · [탈락 후보 B](evidence/hound-bite-rejected.jpg) · [무광·검은 실루엣](evidence/hound-bite-geometry.jpg)
- 두 줌에서 여덟 방향의 대기를 촬영했다. `Walk` 240개 접지 표본은 직전과 일치했다. `Attack` 0.44~0.62에서 왼쪽 앞발 높이는 0.93~1.40mm, 전후 이동은 0.51mm 이내다. 0.50에서 오른쪽 앞발은 145.34mm 들리고 왼쪽 앞발보다 113.48mm 앞선다. 모델 공간의 수치는 실제 연속 접지나 가독성의 판정과 다르다. 1장 통제 전투에서는 `HBM01` 피해 24와 실제 `Attack`을 확인했다. SwiftShader의 한 표본에서는 피해 뒤 290ms에 공격 자세가 처음 합성됐다. [여덟 방향 대기](evidence/hound-bite-360.jpg) · [접지 표본](evidence/hound-bite-contact.json) · [실제 전투 영상](evidence/hound-bite-combat.mp4) · [프레임 로그](evidence/hound-bite-combat.json)

### 들린 사람의 실제 화살과 팔 동작

- 3장 `site-3-patrol-2-0`의 네이티브 배역은 궁수이며 `LA01` 철시와 `LA02` 관통시를 사용한다. 기존 시트는 맨손 외형에 대기·이동·사망을 제공한다. 이 외형을 기준으로 흉곽 앞에 팔을 모았다가 발사 방향으로 뻗는 동작을 만들었다. 독립 검수에서 서향 준비 0.95에서 공격 0.04로 이어지는 자세와, 공격 0.50의 가슴 높이 손이 개선됐다. 남·북의 어두운 옷이 팔을 가리고 원화의 찢긴 옷 층이 약해 전체 기준에는 미달이다. [원본 시트](../../topview/assets/actors/bearing-possessed.webp) · [준비·발사·회복](evidence/possessed-release-panel.jpg) · [기본 줌](evidence/possessed-release-1.70.jpg) · [먼 줌](evidence/possessed-release-1.19.jpg)
- 공격 0.50의 왼 손목은 어깨보다 384mm 낮은 위치에서 40mm 높은 위치로 이동했다. GLB의 표본에서 준비→공격과 공격→회복 경계의 손목 위치가 일치한다. 관절 수치와 실제 화살의 렌더 타이밍을 각각 확인했다. 3장 통제 전투에서 두 기술의 실제 투사체와 3D `Prepare`, `Attack`, `Recover`를 확인했다. 철시는 빗나갔으며 관통시는 그 표본에서 피해 31을 줬다. 이 영상은 SwiftShader 재생이며 모든 방향의 연속 재생과 실기 타이밍은 미검증이다. [철시](evidence/possessed-release-LA01.mp4) · [관통시](evidence/possessed-release-LA02.mp4) · [전투 프레임 로그](evidence/possessed-release-native.json) · [GLB 관절](evidence/possessed-release-joint.json)
- 1.19×에서 여덟 방향의 공격을 비교했다. 독립 검수에서 공격 0.50의 손은 서·북서에서 뚜렷하고 동·남동에서도 일부 읽혔다. 북·북동에서는 손이 머리와 어깨에 겹치고, 남·남서에서는 팔이 몸통에 묻힌다. 독립 패키지에서도 철시와 관통시, 준비·공격·회복, 관통 피해 31을 재현했다. [먼 줌 여덟 방향](evidence/possessed-release-far-attacks.jpg)

### 멧돼지의 이마, 볼과 엄니

- 단일 갈기 후보는 등 위가 매끈한 둔덕으로 보인다는 독립 판정으로 되돌렸다. 기존 갈기를 살리고 아래 볼과 엄니 뿌리를 넓히며 이마에서 주둥이로 내려가는 경사를 수정했다. 독립 재검수에서 1.70×의 정면과 양옆에서 볼과 엄니 주변 폭이 개선됐다. 1.19× 정면에서 엄니는 밝은 두 점으로 묻히고 동향에서는 뿌리가 떠 보인다. 뒤에서 두 줄로 보이는 갈기와 둥근 흉곽도 남아 두 줌의 최종 기준은 미달이다. [기본 줌](evidence/boar-jowl-turns-1.70.jpg) · [먼 줌](evidence/boar-jowl-turns-1.19.jpg) · [시간순 포즈](evidence/boar-jowl-motion.jpg) · [탈락한 갈기 후보 B](evidence/boar-jowl-rejected.jpg)
- 보행 240개 표본과 공격 중간 다섯 시점의 접지 데이터는 기존 결과와 일치했다. 3장 통제 전투에서 돌진 실행은 피해 15와 `Attack`을, 취소는 피해 0과 `Recover`를 표시했다. 다른 제작용으로 공유하는 숫사슴을 테스트 디렉터리에 다시 생성해 기존 GLB와 일치함을 확인했다. [돌진 회귀](evidence/boar-jowl-charge.json)

### 들린 사람의 등 옷과 목

- 어깨와 등 옷을 비스듬히 겹치고 소매를 줄였다. 재검수에서는 목 피부를 몸통과 머리 사이에 잇고 한쪽 무릎 주변의 옷자락을 짧게 자른 안을 채택했다. 1.70× 북향에서 겹친 등판이 잘 읽혔다. 서향 무광 컷에서 목의 연결은 더 선명하며, 승모근에서 등으로 넘어가는 폭은 원화보다 좁다. 1.19×의 북·북서·북동 공격에서는 여전히 옷이 무릎을 덮고, 북향의 자유로운 팔도 옷에 묻힌다. 절대 기준은 미달이다. [기본 줌](evidence/possessed-cloth-turns-1.70.jpg) · [먼 줌](evidence/possessed-cloth-turns-1.19.jpg) · [먼 줌 여덟 방향의 공격](evidence/possessed-cloth-attacks.jpg) · [무광·실루엣](evidence/possessed-cloth-geometry.jpg)
- GLB의 7개 클립 키프레임과 스킨 바인드 행렬을 직전과 대조해 모두 일치했다. 실제 3장에서 철시·관통시의 투사체와 준비·공격·회복을 확인했고 같은 관통시 표본에서 피해 31이 나왔다. [관통시 영상](evidence/possessed-cloth-LA02.mp4) · [전투 로그](evidence/possessed-cloth-native.json)

### 수의귀의 옆면 주름과 아래 결박

- 별도로 붙였던 밑단 조각을 몸통 표면의 같은 정점에서 시작하도록 했다. 아래 결박은 천 안쪽으로 넣고 비스듬히 누르며, 허리에서 아래로 이어지는 홈을 추가했다. 두 독립 검수에서 기본 줌 동·서향 대기와 보행 0.26·0.50의 평행한 밝은 선이 짧아졌다고 판단했다. 서향 공격 0.26·0.50에는 긴 밝은 모서리가 남고 동향 공격 0.50은 결박 아래 주름이 평행하다. 먼 줌에서 주름 차는 작으며 북향 아래 결박은 단단한 띠처럼 보인다. 절대 기준은 미달이다. [기본 줌](evidence/shade-fold-turns-1.70.jpg) · [먼 줌](evidence/shade-fold-turns-1.19.jpg) · [시간순 포즈](evidence/shade-fold-motion.jpg) · [무광·실루엣](evidence/shade-fold-geometry.jpg)
- GLB의 7개 클립 키프레임과 스킨 바인드 행렬은 직전과 일치한다. 5장 실제 `HSH02`에서 피해 50, 다음 행동 이동량 55%와 3D 공격을 다시 녹화했다. 이 SwiftShader 표본에서 첫 공격 포즈는 시전 뒤 307ms에 표시됐다. [결박 영상](evidence/shade-fold-bind.mp4) · [프레임 로그](evidence/shade-fold-bind.json)

## 전투와 성능

1~10장에 실제로 입장해 이동, 발사, 저장 및 재개를 확인했다. 2~10장은 별도 프로필에서 임무 구조를 제어한 회귀 83개를 실행했다. 네이티브 다음 장 전환과 10장 세 장면 엔딩, 타이틀 복귀가 포함된다. 10장에서 엔진의 `spawnSummon`으로 소환 8종의 3D 출력과 외형 키를 확인했다. 1장 전투 기록에는 설오의 A01 발사, 산개의 피해 75, 통제 장면에서 산개 HBM01 발동, 설오의 피해 24가 담겼다. SwiftShader 재현에서는 발사 승인 뒤 789 ms에 설오의 첫 `Release` 포즈, 산개 물기 피해 뒤 184 ms에 산개의 첫 `Attack` 포즈가 기록됐다. 재생 지연과 타격 접점은 배포 전 확인할 항목이다. [1~10장 입력·재개](evidence/chapters.json) · [임무·엔딩](evidence/missions.json) · [전투 영상](evidence/combat.mp4) · [포즈와 전투 로그](evidence/combat.json)

| 8장 실전 런타임 | 렌더 대상 | FPS, 2회 | 프레임 p95 | 활성 포즈 갱신 표본 |
|---|---:|---:|---:|---:|
| 기존 배치의 시작 카메라 | 5 | 7.95 / 8.18 | 150.0 / 150.0 ms | 미확인 |
| 실제 플레이어와 엔진 적 혼합, 통행 지면 부하 | 24 | 8.44 / 9.16 | 236.6 / 217.5 ms | 1.60 Hz / 미확인 |
| 같은 장에 추가 배치한 부하 | 48 | 3.83 / 5.27 | 569.9 / 400.0 ms | 2.71 Hz / 미확인 |

1180×760 Playwright, DPR 1, 부하 카메라 1.19×, SwiftShader와 CPU 스키닝을 사용한 Cloud 표본이다. 둘째 표본에서는 일부 이동이 끝나 활성 포즈 빈도를 산출하지 못했다. 24/48은 저작된 적 개체를 합법적 지면에 추가한 부하 검사용 장면이다. 물리 GPU가 노출되지 않았으므로 Radeon 780M과 모바일, 24/48 실제 GPU 전투는 미검증이다. [프레임, CPU, 포즈 원시 측정](evidence/performance.json) · [24인 실측 화면](evidence/field-load-24.jpg) · [48인 실측 화면](evidence/field-load-48.jpg)

세 모델을 갱신한 패키지에서 8장 부하를 한 번 더 측정했다. SwiftShader의 24개 표본은 7.72 FPS, 프레임 p95 266.6ms, 활동 중 포즈 2.87Hz였다. 48개는 4.98 FPS, p95 431.6ms, 활동 중 포즈 1.81Hz였다. 이 값은 최신 패키지의 소프트웨어 표본 하나이며 실기 성능은 미검증이다. [최신 원시 측정](evidence/packaged-swift-performance.json) · [24개 전장](evidence/packaged-swift-24.jpg) · [48개 전장](evidence/packaged-swift-48.jpg)

## 빌드 및 발행 상태

기점은 최신 `master` `84e47a80e440b18d45dec185580647d71a5e1c87`다. Cloud `0f4f76f3b1009d616d6e0b1dd0b67d2222096969`에서 검증 대상 워커와 GPU/CPU 스키닝, 네 주인공 자산과 제작 문서를 가져왔다. 최신 master의 원근 카메라, 지형, 장별 미션, 스킬·턴·피해 로직 위에 연결했다. Radeon 문서, `codex/honro-yeonmok-gpu-20261129`, `82ecdc8ee`는 현재 원격과 작업공간에서 확인하지 못했다. 최초 통합 체크포인트 `7c0b756a7d409b8e3e7c344e7b4f1a8ec3e8c095`가 원격 제작 브랜치에 있다. [통합 차이](https://github.com/sys8994/honro/compare/master...codex/act1-monsters-live-3d)

빌드, 엔진 타입 확인, 관련 지형·이동·CPU 스키닝 검사 53개가 통과했다. 28종 GLB가 들어간 독립 정적 빌드에서 실제 전투 영상과 혼합 부하를 재현했다. 이번 102.6 MiB 패키지의 GLB 28종 해시를 확인하고 1·3장 실제 입장·이동·발사·재개, 3·6·8·10장 행동 실행·취소를 다시 검사했다. [패키지 전투 회귀](evidence/recast-regression.json) 오래된 독립 지붕·수관 검사기는 원래 지정한 지형 오브젝트 좌표를 찾지 못해 완료하지 못했다. 품질 판정과 실기 점검이 남아 master와 Pages 발행을 보류했다. 서비스 URL의 Cloud 네트워크 요청은 HTTP 403이어서 접속 상태는 미검증이다. [운영 URL](https://sys8994.github.io/honro/)

산개·들린 사람·멧돼지 변경을 함께 담은 패키지를 다시 열었다. 1~10장 기본 및 숨김 적 배치 191개가 각자 런타임 manifest 항목을 찾았다. 아카이브 안의 28개 GLB 해시도 모두 일치했다. 이 검사는 자산 연결과 장 로딩을 확인한다. 가림 뒤나 아직 증원되지 않은 개체의 개별 모션은 별도로 검증한다. [장별 모델 등록](evidence/packaged-native-coverage.json)

## 재현 명령

아래 명령은 저장소 루트에서 실행한다. Blender 4.3.2, Node와 npm, Python, Playwright Chromium, Pillow, 영상용 FFmpeg를 사용한다. 현재 후보의 2D 표면 색 연구를 재현할 때만 `--paint-reference`를 사용하며, 크게 다시 조형한 최근 후보는 수동 색 면을 적용한다. 확정 해시는 현재 저장소의 manifest를 기준으로 삼는다.

```sh
python -m pip install -r topview/tools/requirements.txt
npm run build
blender -b -t 2 --python-exit-code 1 -P experiments/act1-monsters/scripts/creatures.py -- hound
python experiments/act1-monsters/scripts/register.py hound
blender -b -t 2 --python-exit-code 1 -P experiments/act1-monsters/scripts/creatures.py -- hound --model-dir /tmp/honro-shape-study/model --asset-dir /tmp/honro-shape-study/glb --review /tmp/honro-shape-study/matte --matte
python topview/tools/package.py /tmp/honro-act1-preview
python -m http.server 39107 --directory /tmp/honro-act1-preview
```

```sh
python topview/tests/campaign_field.py --base 'http://127.0.0.1:39107/?characterPerf=adaptive' --out /tmp/honro-input
python experiments/act1-monsters/scripts/verify_field.py 'http://127.0.0.1:39107/?characterPerf=adaptive' /tmp/honro-actors --art
python experiments/act1-monsters/scripts/verify_summons.py 'http://127.0.0.1:39107/?characterPerf=adaptive' /tmp/honro-summons --open-ground
python experiments/act1-monsters/scripts/verify_combat.py 'http://127.0.0.1:39107/?characterPerf=adaptive' /tmp/honro-combat
python experiments/act1-monsters/scripts/verify_presence.py 'http://127.0.0.1:39107/?characterPerf=adaptive' /tmp/honro-presence
python experiments/act1-monsters/scripts/verify_patterns.py 'http://127.0.0.1:39107/?characterPerf=adaptive' /tmp/honro-patterns
python experiments/act1-monsters/scripts/verify_patterns.py 'http://127.0.0.1:39107/?characterPerf=adaptive' /tmp/honro-boar-charge --chapter 3
python experiments/act1-monsters/scripts/verify_merge.py 'http://127.0.0.1:39107/?characterPerf=adaptive' /tmp/honro-merge
python experiments/act1-monsters/scripts/verify_ghost.py 'http://127.0.0.1:39107/?characterPerf=adaptive' /tmp/honro-ghost
python experiments/act1-monsters/scripts/verify_ghost.py 'http://127.0.0.1:39107/?characterPerf=adaptive' /tmp/honro-shade --bind --video
python experiments/act1-monsters/scripts/verify_possessed.py 'http://127.0.0.1:39107/?characterPerf=adaptive' /tmp/honro-possessed --video
python experiments/act1-monsters/scripts/verify_field.py 'http://127.0.0.1:39107/?characterPerf=adaptive' /tmp/honro-possessed-far --chapters 3 --kinds possessed --art --open-ground --motions Attack --motion-zoom 1.19 --motion-bearings 0 1 2 3 4 5 6 7
node topview/characters/measure-hound-contact.mjs
node topview/characters/measure-hound-contact.mjs topview/assets/characters3d/boar.glb boar
python experiments/act1-monsters/scripts/mixed_load.py 'http://127.0.0.1:39107/?characterPerf=adaptive' /tmp/honro-gpu --gpu default --headed
```
