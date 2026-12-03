# 무명사 지형 연속성 재검수 (2026-11-26)

기준: 공개판 `b0f169aa8a17e5df047b6fdd68dc90aafe08e258`. 기준 파일을 받아 동일한 정상 런타임으로 관측했다. 공개 응답이 간헐적으로 429를 반환해 고정된 커밋의 동일 바이트를 브라우저에 로컬 공급해 다시 찍었다. 6막 진입은 여정첩의 기존 디버그 진입 버튼(분리 저장)을 눌렀다. 아래 B/C/D/R은 별개 일반 쉼터의 이어가기다.

- [PC 6막 열 장과 5막 4장 최대 줌아웃](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/continuity-closeout-20261126/desktop-overviews.webp)
- [모바일 6막 열 장과 5막 4장 진입](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/continuity-closeout-20261126/mobile-entries.webp)
- [5막 4장 서쪽 뿌리, PC와 모바일](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/continuity-closeout-20261126/act5-west.webp)
- [카메라, 바닥 배열의 해시, 배우 접지, 경계 원자료](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/continuity-closeout-20261126/measurements.json)

PC 1440×900 / 모바일 390×844 DPR 1의 샘플이다. 장마다 최대 줌아웃과 0.58배 근방의 상중하·좌중우 9구도를 실제 렌더러에서 읽었다. 화면 바깥 지형은 범위/깊이가 의도된 경우(52의 협곡, 55의 열린 종터, 56의 낭떠러지, 57의 접힌 외부 석교)를 누락과 구별했다. 5막 4장 서쪽의 이전 직선 절단이 현재 화면에서 재현되지 않았다. 남은 얇은 윤기와 어두운 아래쪽 물성 변화는 분리된 뿌리 껍질·깊이 면으로 보인다. 해당 장의 코드와 미술을 바꾸지 않았다.

| 위치 | 확인·변경 |
|---|---|
| 6막 4장 N/일반 회랑 서쪽 foothill | x=-250의 310 world px짜리 재단면이 배경 앞에서 직각으로 떠 있었다. 보행 경계 x=0 밖에 기존 색조의 뒤쪽 암반과 교차하는 작은 단면을 잇고, 매립된 수직 폐합선과 이어진 하부선 일부만 보통 렌더에서 생략했다. 서쪽 왕복 발판, B와 L/C 암반, 실제 충돌·카메라 범위·승리 조건은 그대로다. [전후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/continuity-closeout-20261126/foothill.webp) |
| 6막 5장 빈 종터 | 일반 화면의 가는 청회색/검은 직선은 디버그가 아닌 자동 가독성 스트로크였다. 이 장이 원래 가지고 있는 양쪽 반지형 벡터의 6개 접지면에만 자동 스트로크를 생략했다. 원래 그려진 돌단과 난간, 실제 충돌, 검수 모드의 접촉선, 그리고 다른 맵의 그림은 그대로다. [전후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/continuity-closeout-20261126/bell.webp) |

전후 후보는 두 컴파일 스크립트에 해당 원본 변경만 삽입하고 다른 앱/에셋은 고정한 로컬 Chromium 검증이다. 54/55의 양 화면 카메라·기준 월드 사각형·충돌 배열·진입 배우 위치/접지 값이 모두 동일했다. 이는 배포 후 통합 빌드 대조와는 별개다. 좁은 검사는 `node tests/act6-54-55-visual-continuity.mjs`로 실행한다.

### 공간 전환

과거 실제 플레이에서 작성해 저장소에 보존된 B/C/D/R의 서명 저장을 **현재 버전** 일반 쉼터에서 열어, 390×844 모바일 조이스틱으로 이동했다. B는 벽을 따라 걷고 다시 같은 벽에 착지했다. C는 위쪽 중력 벡터로 발을 붙이고, 통로를 건너 정상 중력, (928,1136) 난간에 닿았다. D는 네 원본이 같은 수신 마루에 섰고, 담허가 그 마루를 걸었다. R은 네 원본을 하나씩 터치로 골라 산문 건너편 같은 마당까지 옮겼다. 모두 공개 기체의 저장 계약을 통과했고, 각 검수 전후 주 저장 바이트가 동일했다. [수신 및 터치 결과](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/continuity-closeout-20261126/seams.webp)

54의 L, C, C→L도 현재 애플리케이션 버튼으로 도달해 렌더와 접지를 확인했다. 여기는 전투 재완주 대신 검수용으로 유효한 지형의 발점을 설정한 후 실제 전환 버튼을 눌렀으므로, B/C/D/R의 독립 이동 검증과 구분한다. [세 전환](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/continuity-closeout-20261126/charts.webp)

이 검수는 전 장의 오프닝과 지정 카메라, 문턱 수신/이동에 대한 것이다. 전 장을 같은 저장에서 다시 완주하거나 모든 전투·붕괴 조합을 최신판에서 재실행하지 않았다. 취향이나 전투 난이도는 판정하지 않았다.
