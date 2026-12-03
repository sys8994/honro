# CTE2 캠페인 30Hz 가속 리플레이

독립 Chromium 프로필에서 정식 캠페인 화면과 실제 30Hz 엔진을 실행했다. 드라이버는 보행 예산, A01 예측·발사, 방어 입력을 사용했다. 적과 동맹군은 기존 AI로 진행했고 대화는 게임의 건너뛰기 처리기를 호출했다. 화면 사이의 렌더링과 엔진 진행을 가속했으므로 결과 창의 시간은 일반 플레이 시간과 비교할 수 없다.

01은 새 프로필의 타이틀과 서막을 거쳐 시작했다. A01 최초 접촉은 `foe-0`의 `(18.76, 44.99, 1.70)m`였다. 수레, 추가 단서, 나무꾼, 고갯마루 사건을 거쳐 8턴에 완료했다. 이어 걷기와 여정 버튼으로 연 02 도입 장면의 저장본을 캡처했다. [01 결과](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte2/replay/01-accelerated-result.jpg) · [01과 02 진입 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte2/replay/01-accelerated-replay.json)

연속 검수는 그 02 저장본을 정상 **이어하기**로 읽어 실행했다. 행렬 발견, 운구로 습격, 저격수, 오른쪽 절벽, 행렬 출구 사건이 순서대로 발동했다. 상여는 체력 1,700으로 마지막 경유점 13에 도달했다. 15턴에 적 18명을 처치하고 설오의 경지 상승과 담허 합류가 기록됐다. 다음 쉼터에서 기존 MAP-3의 03에 진입했고 완료 기록 `1`, `2`가 남았다. [02 결과](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte2/replay/02-accelerated-result.jpg) · [03 도입 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte2/replay/03-accelerated-entry.jpg) · [02와 03 진입 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte2/replay/02-03-accelerated-replay.json)

02 초반의 기존 연실은 상대 강변의 적을 따라가며 한 번에 324~340개 경유점을 계획했다. 네 번의 탐색에 각각 17.7~35.8초가 걸렸다. 상여를 따라가도록 수정한 뒤 02 전체의 연실 경로 탐색은 23회였고, 최장 51점 경로가 199.2ms였다. Chromium 소프트웨어 렌더링 환경의 해당 검수 실행에서 잰 수치다. [변경 전 호출 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte2/replay/02-civilian-route-before.json) · [변경 후 호출 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte2/replay/02-03-accelerated-replay.json)

저장소 루트에서 게임 서버가 `127.0.0.1:3802`에 실행 중일 때 다음 명령으로 재현한다.

```sh
python topview/tests/cte2-replay.py \
  --url 'http://127.0.0.1:3802/?field=cte2-pilot&artCasters=off' \
  --diagnose --max-seconds 1100 --out /tmp/honro-cte2-replay
```

출력 위치의 `02-checkpoint.json`은 01을 완료한 프로필의 02 입장 저장본이다. `--checkpoint`로 이 파일이나 같은 실행의 `02-latest-checkpoint.json`을 지정하면 02를 이어서 검수할 수 있다.
