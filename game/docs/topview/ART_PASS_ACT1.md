# 연목 고갯길 전장 미술과 조작 검수

> 역사 자료: 고정 30°/2:1·PNG/Tiled 탑뷰 판본의 치수/선택·실측 기록이다. 화면 px·정수층·카메라·고정 sprite 크기는 현행 Full 3D 규격이 아니다. 고유 원화·물리 치수의 제작 근거와 그 판본의 검사 한계를 보존한다. 현재 실제 모델·표시/충돌/제작은 [Full 3D SOP](WORLD_3D_PRODUCTION_SOP.ko.md), [캐릭터](WORLD_3D_CHARACTER_SOP.ko.md), [CTE](WORLD_3D_CTE_PLAN.ko.md)의 본문을 사용한다.


설오는 원화의 부츠를 되찾았고, 출발점에서 몸 전체가 보인다. 같은 발점에서 앞쪽 소나무가 가린 설오의 불투명 픽셀은 626/1,295개(48.3%)에서 0/1,728개로 줄었다. 바닥에 짧게 그은 황동색 표시는 현재 차례인 동행의 양발을 가리킨다. [일반 진입 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-bible/default-field.jpg) · [신발 수정 전후와 8방향 대기·걷기·조준·발사](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-bible/seolo-eight-directions.jpg)

기준판은 `3472c704`, 먼저 기록한 아트 바이블은 `a633ed9c`, 발 복원은 `9633b746`, 전장 구현은 `910bdb87`이다. 광원, 30° 정사영 카메라, 설오 1.72m, 사물별 미터 치수와 목표 화면 픽셀은 바이블에서 확인할 수 있다. [아트 바이블과 치수표](ART_BIBLE_ACT1.md)

## 같은 발점·같은 카메라

1100×730 Chromium으로 일반 타이틀, 오프닝 다섯 컷과 쉼터를 거쳤다. 아래 각 그림은 왼쪽이 기준판이고 오른쪽이 수정판이다. 같은 지도 중심과 줌 1.40을 사용했고, HUD까지 포함한 전체 화면을 같은 비율로 줄였다. 실제 기본 줌은 1.70이다. [촬영 좌표](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-bible/cameras.json)

| 장면 | 화면에서 확인한 변화 |
| --- | --- |
| [출발 숲](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-bible/entry-comparison.jpg) | 수관 사이로 설오의 얼굴과 신발이 드러난다. 발치는 고정되고 호흡할 때 어깨와 활 든 손이 조금 움직인다. 길 가운데의 다져진 흙과 바퀴 자국이 첫 갈림길까지 이어진다. |
| [북쪽 목교](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-bible/timber-comparison.jpg) | 가로 널, 고정 못, 세로 받침과 묶은 난간을 같은 치수로 제작했다. 양쪽 교두보에 바퀴 자국이 들어온다. |
| [남쪽 석교](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-bible/stone-comparison.jpg) | 세 줄의 판석, 낮은 석주, 일부가 무너진 난간으로 남쪽 도하를 구별한다. 돌과 난간 사이의 열린 곳에서도 실제 물가와 상판의 경계가 이어진다. |
| [부서진 수레](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-bible/cart-comparison.jpg) | 세워진 바퀴, 빠져 바닥에 놓인 바퀴, 곡물자루와 땅에 닿은 장대를 같은 모형에서 렌더했다. 수레의 사건 좌표에 몸체와 발판 차단면을 등록했다. |
| [사당 갈림길](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-bible/temple-comparison.jpg) | 사람 키로 문설주를 세우고 닫힌 문, 붉은 매듭, 목재 벽과 곡면 기와를 얹었다. 처마 아래로 지난 설오의 몸에 가림이 걸리고 앞쪽으로 나오면 풀린다. |
| [능선 산문](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-bible/ridge-comparison.jpg) | 풍화된 돌담 두 쪽, 문설주, 상인방을 같은 빛으로 렌더했다. 양 기둥에 각각 충돌이 있고 가운데 문은 열려 있다. |

## 배우와 사물의 치수

줌 1에서 실제 렌더 함수로 중립 대기 8방향을 그려 알파 96을 넘는 영역을 쟀다. 동물은 가장 길게 보이는 방위의 몸길이와 뿔까지의 높이를 따로 기록했다. 외곽 명도차는 줌 1.4의 실제 전장 합성 화면에서 윤곽 안과 바로 바깥의 샘플을 짝지어 잰 중앙값이다. 7종은 첫 배치에 실제로 등장한다. 나무꾼은 일반 입력으로 구출 대화를 마친 뒤 같은 줌과 방식으로 117곳을 별도 측정했다. [나무꾼 전장](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-bible/witness-field.jpg) · [사건 후 측정](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-bible/witness-art.json) [기준 측정](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-bible/art-before.json) · [수정 후 측정](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-bible/art-after.json)

| 배우 | 기준 → 수정 후, 지도 px | 보정과 전장 판단 | 외곽 명도차 전 → 후 |
| --- | --- | --- | --- |
| 설오 | 대기 키 46 → 59~60 | 원화 상태 32컷과 활 16컷의 손상된 추출 경계를 교체했다. 정수리·밑창을 고정하고 얼굴·옷깃의 밝기를 올렸다. 북동쪽 왼손 활은 전용 자세를 쓴다. | 22.3 → 19.6 |
| 나무꾼 | 웅크린 키 49 → 42 | 등짐과 삿갓을 함께 줄여 서 있는 설오와 높이를 구분했다. | 사건 후 23.6 |
| 산개 | 옆 길이 44 → 55 | 네 발과 주둥이를 더 크게 읽을 수 있다. 기존 가슴 호흡을 사용한다. | 20.1 → 31.6 |
| 멧돼지 | 옆 길이 52 → 60 | 낮고 넓은 목과 등선이 산개와 구별된다. | 33.4 → 24.3 |
| 사슴 | 옆 길이 56 → 57, 뿔 포함 키 63~75 → 56~66 | 옆쪽 7자세를 등과 먼 발이 보이는 원화로 교체했다. 좌우 방위에 적용하고 뒤쪽 전용 그림을 이었다. | 29.4 → 37.3 |
| 까마귀 / 박쥐 | 날개폭 45~49 / 46~50 → 38~42 / 35~38 | 날개폭과 몸 아래 그림자의 간격을 나눠 조정했다. | 17.7 / 15.1 → 23.0 / 36.2 |
| 원혼 | 키 47~54 → 49~56 | 얼굴과 옷깃을 살리고 발치의 흐린 자락을 살렸다. | 48.9 → 70.8 |

설오와 멧돼지는 이 지점에서 명도차가 줄었고 두 값 모두 기준 16을 넘었다. 설오의 개선은 출발점의 가림 해소, 전신 복원과 발치 표시에서 가장 뚜렷하다. 이 표본으로 다른 지점이나 모든 시간대의 명도차를 보증할 수는 없다.

| 배치 자산 | 측정한 크기 또는 위치 | 전장 적용 |
| --- | --- | --- |
| 외곽 소나무 42그루 | 수관 폭 약 212~289 → 160.1~206.7 | 뿌리를 고정하고 크기·채도·밝은 잎을 눌렀다. 두 수관 유형 모두 뒤로 물러나고 나무 아래를 지날 때만 가림선이 보인다. |
| 큰 바위 14개 / 작은 바위 8개 | 폭 약 92~135 / 50~62 → 84.1~109.5 / 41.4~51.7 | 윗면과 깨진 면을 보존하고 반경을 새 크기에 맞췄다. |
| 관목 11개 / 석등 5개 | 관목 폭 37.2~42.9, 석등 높이 약 74~82 → 58.4~61.9 | 관목을 장식 계층에 두고 석등의 높이를 설오와 비교할 수 있게 했다. |
| 수레 | 전체 폭 107.5, 바퀴 세로 지름 31.18 | 동일 지름 0.90m의 두 바퀴를 각기 다른 자세로 투영했다. |
| 사당 / 산문 | 문 높이 67.55 / 71.01, 열린 폭의 가로 성분 25.46 / 38.18 | 벽, 문, 문지방이 동일 발점에서 올라온다. 실제 산문 중앙 통행과 좌우 지지부 차단을 검사했다. |
| 목교 / 석교 | 실제 유효 폭 각각 53.13, 양끝의 미술·이동 중심 편차 최대 0.0032 | 같은 렌즈로 구한 교두보와 두 다리의 수직 단면을 실제 물 차단 도형과 비교했다. 원래의 양쪽 여행 경로로 통과한다. |

구조물 기준점은 Blender 카메라로 투영한 좌표다. 이미지 여백을 제거해 다시 잰 바위와 수관 폭은 낱개 배치에 따라 달라진다. 배치된 소품은 85개다. 이전 특수 렌더가 그리던 수레가 Tiled 소품 목록에 들어왔다. 팔레트의 그루터기는 이 장에서 사용하지 않는다. [구조물 기준점](../../../topview/editable/structure-landmarks.json) · [치수 원형](../../../topview/tools/render-structures.py) · [지도 원본](../../../topview/editable/yeonmok.tmj)

## 조작과 실제 확인 범위

- Shift 방향키 회전은 초당 약 160°에서 39.6°로 줄었다. 0.1초 동안 약 4° 돌아가고, 키를 누르는 동안 발점과 이동력이 유지된다. Shift 클릭은 겨눈 지점으로 바로 향한다. 60Hz와 120Hz 계산을 비교했다.
- 기본 카메라에서 허용한 줌은 0.70~1.50배다. PC 휠과 터치 핀치로 실제 1.19~2.55 범위에 닿았다. 3개 화면 크기, 2개 줌, 8개 방향에서 화면 가장자리를 확인했다. 이전보다 줌아웃 시 전장이 덜 넓게 보이도록 기본값을 1.40에서 1.70으로 정했다. [터치·카메라 측정](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-bible/field.json)
- PC에서 전장을 끌면 화면이 고정되고, 창의 네 가장자리에 마우스를 두거나 미니맵을 클릭·드래그하면 카메라가 움직인다. 들린 산개의 몸 위에 윤곽이 나타나고 클릭하면 원래의 정보 창이 열렸다. 설오를 클릭하면 선택됐다. 나무꾼의 사건 뒤에는 그 곁의 빈 땅을 눌러 이동했다. [마우스 검사](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-bible/pointer.json) · [원래 몬스터 정보 창](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-bible/monster-inspection.jpg)
- 1180px 화면에서 발사는 88px, 이동 잠금과 방어는 각각 42px다. 844px에서는 74/36, 390·320px에서는 64/32다. 각 버튼 중앙이 자기 입력을 받으며 기예와 포각 표기가 겹치지 않았다. [발사·이동 잠금·방어](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-bible/action-buttons.png)
- 일반 보행으로 소나무와 사당의 뒤·아래·앞을 통과했다. 산개의 검증된 호흡을 유지했고, 설오의 대기에서는 머리와 밑창이 같은 높이에 남았다. [가림 측정](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-bible/occlusion.json) · [설오 발 복원 기록](VERIFICATION.md#설오의-발과-대기-호흡)
- PC와 터치 Chromium에서 원래 오프닝·쉼터로 들어가 활의 예측과 실탄 명중을 대조하고, 일반 이어하기와 수레·증원·나무꾼·능선 사건, 6라운드 도착, 정산·타이틀·야영지를 확인했다. 이전 저장 이름에 넣은 격리 표식도 두 경로에서 보존됐다. 모바일 결과는 브라우저의 터치 에뮬레이션이다. 실물 기기의 프레임 속도와 테스트 밖의 화면비는 미측정이다. [PC 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-bible/desktop.json) · [터치 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-bible/touch.json)

공개 Pages는 구현 커밋의 시트, 지도, 핵심 렌더러, HTML과 네이티브 모듈의 바이트가 일치한 뒤 루트와 `HONRO.html`에서 각각 1장 진입과 보행을 확인했다. [공개판 확인](https://github.com/sys8994/honro/actions/runs/46154250951)

로컬 Chromium 단독 실행에서 이동·최저 줌·충전·발사 직후 프레임 간격 p95는 각각 16.7, 16.8, 33.2, 16.8ms였다. 충전 중 표본에는 60fps 예산을 넘는 프레임이 있었다. [렌더 표본과 실행 환경](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/art-bible/render.json)

## 재현

저장소 루트에서 의존성을 설치한 뒤 제작한다. Blender는 구조물 재제작 시에만 필요하다. 아래 브라우저 명령에는 Playwright와 Chromium이 필요하다.

```sh
python -m pip install -r topview/tools/requirements.txt
blender -b -t 3 --python-exit-code 1 -P topview/tools/render-structures.py
python topview/tools/pack-poses.py
python topview/tools/compile-map.py
npm run build
node --test topview/tests/*.test.mjs
python -m http.server 8000
```

```sh
python topview/tests/check_art.py --base http://localhost:8000/ --out /tmp/yeonmok-art --views
python topview/tests/check_pointer.py --base http://localhost:8000/ --out /tmp/yeonmok-pointer
python topview/tests/check_field.py --base http://localhost:8000/ --out /tmp/yeonmok-field
python topview/tests/check_overhang.py --base http://localhost:8000/ --out /tmp/yeonmok-depth
python topview/tests/play_chapter.py --base http://localhost:8000/ --out /tmp/yeonmok-play
python topview/tests/play_chapter.py --base http://localhost:8000/HONRO.html --mobile --out /tmp/yeonmok-play
```

기준판 비교는 `3472c704`를 다른 포트로 열고 `check_art.py`에 그 주소와 `--original --views`를 준다. 화면 검수에서는 수정한 지도에 생성물과 일반 게임 진입점이 함께 있는지 먼저 확인한다.
