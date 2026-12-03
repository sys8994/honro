# P00 보강과 P10 선택안 보정

기준 앱은 `dd409de2e635c5c0b16877266c1bb233d5a00fd7`의 `HONRO.html` 및 `web/`이다. 2026-11-25 추가 지시의 P10 선택안은 53-B, 54-A, 58-B다. [기준선과 계약](README.md) · [경계 선언](continuity.md)

## 모바일 시작과 실제 터치

390×844 Chromium 154.0.8037.57, 터치 프로필, DPR 1. 여정첩 6막의 기존 진입 UI를 각 새 컨텍스트에서 탭했다. 51~60장 모두 시작 영웅이 접지했고, 화면 조이스틱의 신뢰된 터치 `pointerdown/move/up`에 의해 x가 증가했다. 화면 도약 버튼을 탭해 상승·재접지를 확인했다. 고정 780 ms 뒤 샘플에서 53/54/56/59의 발이 아직 공중인 경우가 있었다. 후속 실행에서 접지 이벤트까지 기다리고 10장 모두 착지를 확인했다. 각 임시 컨텍스트에서 일반 기록 바이트를 비교했다. [터치 입력 JSON과 모바일 화면](https://github.com/sys8994/honro/tree/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/baseline/second-pass)

## 외부 접촉선 표본

데스크톱 1440×960, 카메라 0.94, 시작 행동자의 x±90 world. 동일 카메라에서 통상 렌더와 엔진 콜라이더 윤곽선을 비교했다. 표는 실제 외곽선과 육안 대응되는 화면 y를 읽어 `(시각 y−충돌 y)/0.94`로 기록한 근삿값이다. 픽셀 판독 오차는 약 ±1.1 world다. 가운데는 배우의 발·그림자 겹침이 있어 프로파일 비교에서 제외했다. 마이너스 값은 시각선이 위쪽이다. [콜라이더 오버레이와 미표시 화면 비교](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/baseline/second-pass/outer-samples.png)

| 장 | x−90 오차 | x+90 오차 | 표본 근거 |
|---|---:|---:|---|
| 51 | +1.1 | −1.1 | 석분 접촉 테두리 |
| 52 | −1.0 | — | 서쪽 내리막, 오른쪽은 다른 동행 발 가림 |
| 55 | — | −0.8 | 왼쪽에서 같은 지지면 미검출, 오른쪽 석단 경사 |
| 57 | +0.4 | −1.2 | 접힌 석교 전의 동측 경사, 현행 윤곽과 실제 밝은 선 |
| 59 | +2.4 | +4.0 | 실제 선이 흐린 가림의 수직 픽셀 근사. 4 world 경계에서 확정 통과로 세지 않음 |
| 60 | +0.1 | −0.6 | 새벽 마루 양쪽 밝은 접촉 테두리 |

이 표는 시작부의 국소 표본이다. 59의 초과 여부, 모서리·벽·계단, 외부 전체의 최대/평균 편차는 본래 P30에 남는다.

## 53·54 보행 기준과 기존 글리치

- **53** (425,2476.99)에서 기본 상호작용으로 진목을 사용했다. (2640,569.67)의 상부에 접지했고 출구 쪽으로 걸었다. 진목 이동에는 도보 길이 0을 부여한다. 상부 도보의 RAF 접지 연속 샘플은 90.46 world였다. 샘플 종료의 정지 관성 때문에 출구 x 상한을 지난 경우가 있어 표본의 목표 접근과 합법 종료는 별도다. [입력 및 좌표](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/baseline/second-pass/routes-53.json)
- **54** N에서 x522.32까지 이동한 뒤 정상 입력으로 `destination not supported`를 재현했다. x550.76에서 같은 앱을 사용해 재시도했고 이전 관측과 같이 L의 (2639.00,2780.10)에서 +Y 중력 착지했다. N의 두 보행 표본 합은 311.54 world다. L에서 왼쪽으로 간 뒤 낙하해 (2417.90,2968.63)의 `mid-contact`에 착지했으나 두 번째 전환이 `destination blocked`로 거부됐다. L의 낙하와 좌표계 전환은 도보 길이에서 제외한다. L→C→L 이후 M09 포함 전체 기준 길이는 추가 입력으로 실측해야 한다. [입력 및 오류](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/baseline/second-pass/routes-54.json)
- **재로드** 두 판에서 여정첩의 임시 검수 전투는 새로고침 시 타이틀로 돌아갔고 일반 기록 바이트는 동일했다. 정상 캠페인 경계 저장의 live/reload 검수와 별개다. 54의 다른 입력으로 전환이 된 결과는 기존 실패의 위치 의존성에 대한 근거다. 개정 슬라이스를 실행한 결과는 별도로 기록한다.

## 보정 시안 SOP 확인

| 선택안 | 출력·직접 확인 | 벡터화 범위 및 남은 확인 |
|---|---|---|
| [53-B 보정](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/proof-slice/53-B-revised.png) | 1254×1254. 주 회랑, 서고, 파손 법당, 목교, 상부 출구가 정측면 단면에 함께 들어왔다. B의 양 기둥과 처마 끝을 볼 수 있다. | 문틀·파손 난간과 그 안쪽 돌 지지면만 이번 공유 벡터로 낸다. 상부와 하층 접촉 마스크는 독립 도면에서 지정한다. |
| [54-A 보정](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/proof-slice/54-A-revised.png) | 1295×1214, 목표 16:15와 약 0.005% 차이. B의 문틀과 위 C 찢어진 처마를 모두 확인했다. 긴 우측 석벽과 하부 보가 명확하다. 좌측 바위·수목 끝 일부가 프레임에 닿는다. | B의 동일 문틀 단면과 첫 수직 지지면만 이번 런타임 범위에 들어간다. 좌측 외곽의 수목·암체 이어붙임은 전체 장 저작 때 다시 확인한다. |
| [58-B 보정](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/proof-slice/58-B-revised.png) | 1774×887. 중앙 석벽과 가로 보의 선명한 면, 구름 없는 접촉 경계, 낮은 복귀 마루와 산문이 분리되어 읽힌다. | 벽 돌출부와 보의 접촉선은 독립 마스크에서 지정한다. 석교 외부 이음과 연속 법선은 보스전 구현 이후 검수한다. |

동일 B/C/D 치수는 [공용 축척 도표](concepts/threshold-scale.svg)에서 가져온다. 보정 그림은 벡터 구조와 재질 참고이며 충돌선은 독립 마스크를 따른다.

## 재현

```sh
evidence=game/docs/act6/mumyeongsa-p00-p10/baseline
python "$evidence/second_pass.py" --out /tmp/act6-touch --case mobile
python "$evidence/second_pass.py" --out /tmp/act6-outside --case outside
python "$evidence/second_pass.py" --out /tmp/act6-paths --case routes
```

## 원본 54의 실제 M09와 55 이어가기 차단

고정 원본 빌드에서 저장소의 54 시작 기록으로 바로 진입했다. 이후 조이스틱과 키보드 입력으로 N→L→C→L을 모두 밟고, L의 `mid-contact`에서 실제 M09를 발사했다. 담허가 x=2323.64/y=2930에 붙은 채 54의 승리를 확인한 뒤 55 버튼을 눌렀다.

- 이 경로에서 N 접지 이동에 소비한 길이 312.09 world, L 진목 전 접지 이동 22.16 world, L 출구 쪽 접지 이동 표본 13.40 world였다. 보행 표본 합은 347.65 world다. Ctrl로 건넌 공중 이동과 차트 이동은 제외했다.
- 발사 자리의 가까운 진목은 (2337.04,2930)에, 실제 목표 진목은 (2309.835,2924)에 놓였다. 라이브 55 연결의 새 기록은 `invalid-new-checkpoint`로 거부됐다. 54의 완료 표시와 경계 저장의 수신 조건이 6 world 어긋난 사례다. 진목 중심을 접촉 증거로 반환하는 현재 엔진 동작과 y=2930을 요구하는 장 경계 계약을 함께 확인했다.
- 이 시도에서 일반 기록 및 기존 54 경계 저장의 바이트가 보존됐다. 저장소에 이미 캡처되어 있던 정상 55 기록은 별도의 정식 이어가기 검수에서 열렸다. 새 55 기록의 쓰기와 그 기록 재로드는 이 경로에서 미완료다.

[버튼을 누른 뒤 정지한 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/baseline/second-pass/legacy54-stopped.webp) · [M09 실제 출력](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/baseline/second-pass/legacy54-m09.webp) · [입력, 샷, 저장 상태](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/baseline/second-pass/legacy54-live-blocked.json)

```sh
folder=game/docs/act6/mumyeongsa-p00-p10
python "$folder/baseline/legacy54_live.py" --build "$PWD" --out /tmp/act6-legacy54
python "$folder/baseline/cold_resume.py" --build "$PWD" --out /tmp/act6-cold-stock
```
