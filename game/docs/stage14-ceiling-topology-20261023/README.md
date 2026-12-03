# 14장 높은 공동·독립 천장 토폴로지 보완 후보

**후보 단계. 부모 검토 전 master/Pages 배포 금지.** 이전 c6ad086 천장 후보는 사용자 거절로 미배포이며, 구14 저장의 입구 재시작 부작용도 사용자 승인으로 취급하지 않는다. 최신 master는a3c99e33이며 Pages39889380063 성공(2026-10-23T02:26:33Z)은 부모 확인, 공개 UI 직접 검수는 이 인계 시점에 부모 진행 예정이다.

토폴로지 소스: `b0a0ff6a381a280cf859c0e9dc81cb8f3a7405eb`. 최신 피해/저장 변경을 병합한 최종 게임 코드·실행 SHA: `bae6d55066c66fb9df05cbd95cbe290f7c92b52c`. 생성 entry: `web/entries/game.5a7b5c380b3c2f7f.js`, chapter: `web/data/chapter-14.65c36281c3eac851.json`. 원래 후보의 돌발판 one-way/진목/17경로·배우·목표는 그대로 유지했다. 이번 변경은 천장 한 polygon·그 material plane·자체 metadata뿐이다.

## 먼저 볼 실제 화면

- [전체 조망](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/stage14-ceiling-topology-20261023/screens/overview.jpg) — [거절된 이전 후보의 같은 카메라](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act2-ceiling-20261023/screens/overview.jpg)
- [상층 전투 공간](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/stage14-ceiling-topology-20261023/screens/upper-wide-battle.jpg) — 새로 확보한 높이까지 보이는 정상 전술 줌0.32. 카메라만 이동했으며 배우 좌표는 수정하지 않았다.
- [세로 실제 최소 줌](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/stage14-ceiling-topology-20261023/screens/portrait-max-zoom.jpg) — [거절된 이전 후보의 같은 카메라](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act2-ceiling-20261023/screens/portrait-max-zoom.jpg)

모든 JPG는1MB 미만이다. 실제 공통 빌드의 production UI이며 레벨13 입장 준비 fixture/카메라 검사다. 정상 전투 완주를 뜻하지 않는다. 전체/상층 전투/세로 최소줌/점프/Continue 사진은 최신a3c 통합 빌드에서 재확인했다. 나머지 근접·모바일 상세는 같은 토폴로지/미술의 통합 전1e0b7d11 검수다. 형상과 UI 미술이 그대로임을 소스로 대조하고, 생성물과 canonical 소스 일치를 검사했다.

## 큰 형태를 바꾼 내용

바닥 경사를 따라 계속 내려가던 천장을 없애고, 상층 집 위의 넓은 공동→짧고 넓은 첫 암반 목→중층 오른쪽의 비대칭 높은 홈→높이/길이가 다른 동쪽 암반 어깨로 연결했다. 처음 내부 검수의 뾰족한V자 끝도 넓고 비대칭인 끝면으로 보완했다. 미세 톱니나 장식 수를 늘려 형태를 대신하지 않았다. 중앙/하부의 큰 수직 공동과18/19 높이는 변경하지 않는다.

| 지점 | 이전 발바닥→천장 | 새 발바닥→천장 |
|---|---:|---:|
| 입장 x790 |835|1327|
| 상층 주민 집 x2980 |714|1944|
| 첫 목 접근 x3500 |933|1037|
| 중층 오른쪽 높은 홈 x4920 |1065|3146|
| 동쪽 어깨 x6570 |834|2257|

모든 수치는 world px이며 실제 바닥 높이를 기준으로 했다. 각 천장 profile의 모든 꺾임점을 합쳐 비교해 플레이 범위 전역에서 이전보다 암반이 더 침투하지 않음을 확인했다. 전체 polygon이 유일한 원본이며 collision projection과 visible world polygon 일치를 확인했다. 자세한 근거는 [shape.json](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/stage14-ceiling-topology-20261023/evidence/shape.json)에 있다.

## 영향 구간 검사 결과

- 최종 천장 형상에서 **17경로×4직업=68 통과**,51배우의 새 천장 매몰 없음/2초 idle 위치·HP exact. 실제 Engine move/jump/wait의 유한 이동 예산을 사용했다. 처음 한 번의 경로 시작 pose·단독 배우·열린 다리 선행을 준비한 기하 fixture이며, 진행 중 위치/HP/기력/이동도/recover 보정은 없다. 정상 전투 완주가 아니다.
- 큰 공동: x2500/y2300에서 설오 A01 **수직90°/100%** 실제 발사, 최고점 y196.35까지 오른 뒤 원래 바닥에 닿아 종료했다. 해당 지점 천장은 y156이어서 이 고각을 차단하지 않는다. 같은 지점의15°/30% 저각도 원래 바닥까지 진행한다.
- 국소 암반 목: x2980/y2300에서 A01 **60°/90%**는 x3425.72/y1574.60의 실제 천장에 닿는다. 합법 C.train 레벨13 담허 M11 **60°/100%**는 x3436.56/y1642.05에서 실제 반사하고 바닥에 다음 접촉 후 종료한다. 예측/실제 종점 일치. 처음 한 번 합법 지지점에 준비한 단독 배우 물리 fixture이고, 적HP/공격력/자원 보정이나 실제 적 강제 처치는 없다.
- 인공 돌발판: 네 직업 실제 점프→y6535 착지/HP exact/이동도75 사용/추가1초 안정 유지. 실제 합법 M09 설치→설오 정상 이동→E 축지 착지도 유지된다. 해당35px 발판의 아래/위/옆 투사체 차단과 일반 one-way 다리의 기존 정책을 함께 확인했다.
- 브라우저: [전체 배우 유지한 점프 전](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/stage14-ceiling-topology-20261023/screens/platform-before-jump.jpg)→[실제 착지](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/stage14-ceiling-topology-20261023/screens/platform-after-jump.jpg), [새로고침→Continue](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/stage14-ceiling-topology-20261023/screens/continue.jpg)를 직접 확인했다. 점프는 준비 시나리오에서 시작하며 이후 Engine.jump/tick만 사용한다. 실제 export→페이지 reload→Continue 전투 전체 exact. 사용자R9 원본이나 정상 전투로 그곳까지 도달한 증거와 구분한다.
- 공통 Game/Workshop/직접 Playtest 빌드와 타입 검사 통과. 최신a3c UI/스킬 이미지/O05/카드 드래그/카메라/18장 및 피해/저장 변경 모듈 byte exact, 실제18장 R10 승리 저장의 배우/지형/목표/성장·보상 사실 보존.18/19 천장 높이 불변.
- 성공23발행 그래프/566고유 파일 및934의13장 두JSON hash/길이 보존. 이번 후보를 성공 발행으로 등록하지 않았다.

최신a3c 통합 후에는 형상/이동 엔진·맵 데이터의 불변을 확인하고 영향 있는 BC/CF 각4직업(8경로)을 재실행했다. 앞68경로는 같은 토폴로지의 통합 전 검사이며, 최종 통합에서68개를 다시 돌렸다고 주장하지 않는다. 실제 저각/자유 수직 고각/국소 차단·반사, 돌발판·M09, 브라우저 Continue·점프도 통합 엔진에서 재실행했다. 아군 피해30% 검사와6스킬 App Continue/import·각180tick 저장 재생 및 타입 검사가 통과했다. [BC](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/stage14-ceiling-topology-20261023/evidence/routes-BC-integrated.json), [CF](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/stage14-ceiling-topology-20261023/evidence/routes-CF-integrated.json), [피해30%](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/stage14-ceiling-topology-20261023/evidence/damage-coalition-integrated.txt), [피해 저장](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/stage14-ceiling-topology-20261023/evidence/damage-continue-integrated.txt). 원고는 변경하지 않았다.

짧은 결과: [summary.json](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/stage14-ceiling-topology-20261023/evidence/summary.json). [실제 발사·저장 경계](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/stage14-ceiling-topology-20261023/evidence/boundaries.json), [발판/M09](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/stage14-ceiling-topology-20261023/evidence/platform.json), [최신 코드·발행 자산](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/stage14-ceiling-topology-20261023/evidence/release.json), [68경로 원자료gzip](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/stage14-ceiling-topology-20261023/evidence/routes-68.json.gz).

## 집중 화면 검수와 별도 종합

1. 큰 형태: 새 전체/상층/최소줌을 직접 열어 이전 후보의 바닥 평행 윤곽과 비교했다. 내부 첫 보완의 뾰족한V자 끝은 넓고 비대칭인 면으로 보완한 뒤 위3사진을 공개했다.
2. 디테일/가독성: [암반 목 접근](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/stage14-ceiling-topology-20261023/screens/neck-battle.jpg)과 [높은 동쪽 홈](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/stage14-ceiling-topology-20261023/screens/east-vault.jpg)을 직접 열어 큰 면과 공간의 연결·기존 집/비행 배우 여유를 확인했다. 암반을 바닥에서 일정 거리로 추적하지 않았다.
3. 모바일/상태: [세로 상층](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/stage14-ceiling-topology-20261023/screens/portrait-upper.jpg), 세로 최소줌·가로 화면과 실제 점프/Continue를 직접 확인했다. 새 천장으로 통로/목표가 매몰되지 않았다.
4. 별도 종합: 최종 전체·최소줌에서 넓은 상층과 중앙/하부 공동을 다시 직접 보고, collision/render projection 일치·기존 자유공간 침투 없음·실제 발사와68경로/저장 결과를 함께 대조했다. 이는 내부 후보 검수이며 사용자 미술 승인이나 배포 승인이 아니다.

## 저장 적용과 미실행

이 브랜치에는 이전 후보의14 map revision1이 남아 있으므로 **그대로 배포하면 구14 전투가 입구에서 재시작한다. 이 적용 시점/부작용 승인은 아직 없다.** 성장/SP/장착/캠페인 완료는 보존하는 기존 정책의 실제 과거R21 fixture와 준비R9 fixture를 확인했지만, 사용자R9 원본은 전달받지 않았다. 이번 토폴로지 후보에서 임의로 정책을 추가하거나 승인됐다고 간주하지 않는다. 새 후보 저장의 exact Continue가 구저장 재시작 승인을 뜻하지 않는다.

새14장 정상 전투 완주/실제 사용자R9/전역verify/전체30장/다른 장 천장 개편/새 묵종/부착혼40%/master·Pages 배포는 미실행이다. 이전 후보의 두 오래된 전체 검사 가정 실패는 이전 보고서에 남아 있으며 이번에는 직접 영향 구간 검사만 수행했다. **부모가 사진·토폴로지와 저장 적용 경계를 판단한 뒤 최종 통합한다.**
