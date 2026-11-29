# 혼로 1막 실시간 3D 출시 후보

1~10장 적과 공격 목표 배치 191개에서 외형 17종을 확인했다. 10장의 소환수 8종도 게임 엔진을 통해 생성해 1.70×와 1.19×에서 각각 확인했다. 신규 Blender·GLB 24쌍, 기존 소단과 주인공 모델을 포함한 패키지 GLB 28개를 등록했다. [종별 등록부](INVENTORY.ko.md) · [Blender 원본](model/) · [런타임 자산](../../topview/assets/characters3d/) · [모션과 해시](../../topview/assets/characters3d/manifest.json)

## 최종 집중 검수

기존 2D와 3D 기준판을 같은 전장과 카메라에서 촬영했다. 비교는 수정 전 기본·먼 줌 대기와 공격 진행률 26·50·76%의 조형 표본이다. 수정한 3종의 최종 모형은 아래 개별 A/B에 있다. 일부는 지형 가림을 피할 수 있는 통행 지면에 배치했다. 소단의 먼 줌과 동작은 이번 시트에서 미검증이다. [동물 5종](evidence/rc/animals.jpg) · [인물과 혼 5종](evidence/rc/figures.jpg) · [장승·목표물·소단 7종](evidence/rc/wards.jpg) · [소환 1.70×](evidence/rc/summons-1.70.jpg) · [소환 1.19×](evidence/rc/summons-1.19.jpg) · [10장 발동과 취소](evidence/pattern-motion-r3-10.json)

| 우선순위 | 내용과 판정 |
|---|---|
| P0 게임 시작 | Worker API가 있어도 워커의 WebGL2를 열 수 없으면 기존 기본 경로가 1장 개시 전에 중단됐다. 자동 경로는 메인 스레드의 GLB 렌더러로 다시 시작한다. 기능 실패를 재현한 상태에서 실제 3D 그림을 확인했다. 명시적 벤치마크 모드는 설정대로 실행한다. [수정 전](evidence/rc/worker-before.json) · [수정 후 패키지](evidence/rc/worker-packaged.json) |
| P0 배포 | 성공한 현재 Pages의 원본 SHA `84e47a80`에 기록된 중간 빌드 파일 14개가 해당 Git 트리에 없다. 활성 그래프의 933개는 모두 존재한다. 정식 자산 보존 명령이 첫 누락 파일에서 중단됐다. Cloud의 운영 URL 요청도 프록시에서 403으로 차단됐다. [기존 배포 작업](https://github.com/sys8994/honro/actions/runs/46255136553/job/141322382020) · [누락 파일 목록](evidence/rc/published-assets.json) |
| P1 나루장승 | 돌 이마의 아래쪽 눈썹, 돌출된 코와 아래턱 사이의 간격을 키웠다. 독립 검수에서 기본 줌과 옆 공격, 먼 줌에서도 돌에 새긴 얼굴이 읽혀 P1을 해제했다. [독립 A/B](evidence/rc/ferry_warden-ab.jpg) |
| P1 산박쥐 | 갈색 막날개가 겹쳐 몸이 사라졌다. 어두운 몸과 막의 명도 차, 공격 때의 기울기와 막 가장자리의 홈을 교정했다. 1.19×에서 여전히 겹쳐 양쪽 날개의 높이와 전후 위치를 엇갈리게 했다. 최종 B는 1.19× 양쪽 측면의 고정 대기 표본에서 몸과 아래 막이 나뉘어 P1을 해제했다. 방위 0의 먼 줌 메타데이터는 불일치해 판정에서 제외했다. [첫 A/B](evidence/rc/bat-round1-ab.jpg) · [최종 A/B](evidence/rc/bat-final-ab.jpg) |
| P1 들린 장승 | 이마·턱의 단면과 엇갈린 가지 팔을 만들었다. 밝은 절삭면을 양옆으로 넓히고 눈·입 홈과의 명암 차를 키웠다. 독립 검수에서 최종 A의 1.19× 정면·측면에서 목각 얼굴이 확인돼 P1을 해제했다. 뒤쪽은 잘린 윗면·팔·뿌리로 읽힌다. [첫 A/B](evidence/rc/warden-round1-ab.jpg) · [최종 A/B](evidence/rc/warden-final-ab.jpg) |
| P2 | 산개 앞발과 턱 벌림, 멧돼지 옆 엄니 뿌리, 사슴 뿔 동작, 까마귀 대기 시 부리, 들린 사람 옷·겹치는 팔, 유령 소매, 수의귀 먼 줌 매듭, 상두꾼 망토와 점복무녀 손동작, 교각귀 옆 받침, 주박목 가로대, 상여 운반채, 각진 등불, 소단 옷자락, 일부 소환수의 어깨·가면 대비. |
| P3 | 깃·짚·목재의 미세 결, 천 주름과 밧줄의 가닥은 후속 제작 목록으로 남긴다. |

까마귀의 새 급강하 후보는 돌입 때 날개 폭이 단순 비행과 비슷해졌다. 독립 비교에서 기존의 날개 펼침과 가파른 진입이 더 읽혀 원본을 채택했다. 두 발사와 준비·공격·복귀를 확인했다. 소환 8종의 독립 검수에서는 확보된 두 줌에서 P1을 발견하지 않았다. 모든 소환 기예의 실행 타이밍은 미검증이다. [까마귀 첫 발사](evidence/rc/HCW01.json) · [둘째 발사](evidence/rc/HCW02.json)

## 전투와 성능

기본 경로를 고친 패키지에서 별도 선행 클리어 프로필로 1~10장에 실제 입장해 이동·발사·저장 재개를 통과했다. 이후 조형 수정은 영향을 받은 1·3·8장만 촬영했다. 최종 패키지의 GLB 28개 해시, 두 장승의 기존 7개 액션과 바인드 행렬 일치를 확인했다. 기존 통제 검사 83개와 10장 엔딩도 참고할 수 있다. [입력·재개](evidence/rc/campaign-desktop.json) · [최종 패키지](evidence/rc/package-assets.json) · [기존 임무·엔딩](evidence/missions.json) · [실제 1장 전투](evidence/combat.mp4) · [수의귀 결박](evidence/shade-fold-bind.mp4)

최종 산박쥐의 두 기술에서 엔진 발사와 `Prepare`·`Attack`·`Recover`를 확인했다. 울림비명은 설오 체력 365→353, 메아리침은 발사와 효과를 확인했으며 이 경로에서 적중하지 않았다. 두 SwiftShader 표본 모두 첫 투사체가 보일 때 화면은 준비 끝 자세였고 다음 표본에서 공격 포즈로 바뀌었다. 배너가 일부 준비 구간을 가렸다. 실제 GPU 발사 시차와 모든 포즈 방향의 연속 재생은 미검증이다. [울림비명 영상](evidence/rc/HBT01.mp4) · [프레임 로그](evidence/rc/HBT01.json) · [메아리침 영상](evidence/rc/HBT02.mp4) · [프레임 로그](evidence/rc/HBT02.json)

직전 Cloud SwiftShader의 24개는 7.72 FPS와 p95 266.6ms, 48개는 4.98 FPS와 p95 431.6ms였다. 같은 소프트웨어 부하 시험을 반복하지 않았다. 하드웨어 GPU, 물리 모바일, 실제 포즈 지연은 로컬 후속 검증이다. [직전 측정 원본](evidence/packaged-swift-performance.json)

## 로컬 Codex 인계

1. 원격 `codex/act1-monsters-rc`를 최신 master와 대조하고 아래 빌드·실기 명령을 실행한다. 24개 데스크톱 60 FPS와 모바일 30 FPS를 계속 목표로 삼고, 48개는 프레임 p95와 끊김, 활동 중 포즈 갱신과 발사 시차를 기록한다. 모바일은 실제 기기에서 로컬 HTTP 주소로 접속해 전투와 줌, 터치를 확인한다. `swiftshader`나 `llvmpipe`는 실기 결과에서 제외한다.
2. 아래 보존 명령의 출처는 확인한 마지막 배포다. 원격 master가 앞섰다면 해당 SHA와 Pages 성공 시각으로 바꾼다. 현재 보존 명령은 `web/entries/game-normal51.dd7a57369d16e8d2.js`에서 중단된다. 로컬 원본 빌드 또는 검증 가능한 배포 보관물에서 [누락 목록](evidence/rc/published-assets.json)의 경로·바이트·SHA-256을 대조해 중간 그래프 보존 문제를 먼저 해결한다. 배포된 활성 그래프 보존과 중간 그래프의 출처를 각각 확인하고 [정식 보존 절차](../../game/docs/RELEASE_OPERATION_GUARD.md)를 통과한 뒤 빌드한다.
3. P0/P1 판단을 마치면 최신 master에 일반 병합·push하고, 해당 정확한 SHA의 Pages와 `Verify public topview campaign` 결과를 확인한다. [운영 URL](https://sys8994.github.io/honro/)에서 1장 기본 진입과 3장 나루장승 또는 8장 들린 장승 표시를 직접 확인한다. 원격 브랜치 등록과 배포를 별도로 기록한다.

```sh
git fetch origin master codex/act1-monsters-rc
git switch --detach origin/codex/act1-monsters-rc
npm ci
python -m pip install -r topview/tools/requirements.txt
npm run build
python topview/tools/package.py /tmp/honro-act1-local
python -m http.server 39128 --directory /tmp/honro-act1-local
```

별도 셸에서 Chromium 경로를 지정해서 실행한다. 명령은 기본·주요 조작과 실기 부하를 각각 검사한다.

```sh
python topview/tests/check_character_worker.py --base http://127.0.0.1:39128/ --browser /usr/bin/chromium --out /tmp/honro-worker
python experiments/act1-monsters/scripts/mixed_load.py 'http://127.0.0.1:39128/?characterPerf=adaptive' /tmp/honro-gpu --browser /usr/bin/chromium --gpu default --headed --counts 24 48 --reps 2
node tools/release/retain-published-web.mjs 84e47a80e440b18d45dec185580647d71a5e1c87 --published-at 2026-11-29T11:03:29Z --evidence https://github.com/sys8994/honro/actions/runs/46255136553/job/141322382020
```
