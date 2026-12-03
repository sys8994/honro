# B 문턱 수직 슬라이스 및 전체 장 동선 초안

[증거 색인](../README.md) · [모바일·외부·기존 글리치](../second-pass.md) · [동선과 독립 접촉 마스크](route-plan.svg) · [동선 좌표](routes.json)

## 도면과 1.8배 기준

| 장 | 개정 도면의 방·분기 | 새 최단 중심선 | 기존 입력 하한 |
|---|---|---:|---:|
| 53-B | 산문 뒤 회랑 → 중층 서고 → 파손 법당 → 상부 B. 낮은 석단 방면과 높은 회랑 방면을 각각 분기·재합류한다. | 3189.87 world | 진목을 뺀 상부 접지 입력 표본 90.46 world |
| 54-A | B 수신실 → 축 교전 수직실 → 층간 관측 회랑 → C 처마 착지실. 수직실의 정면·옆 방, 처마의 보호 회랑·직접로가 각각 갈라졌다 다시 만난다. | 3668.79 world | 3회 차트 전환을 재현한 표본 중 N 마루 311.54, L 돌턱 69.92 world. 흘러내린 구간과 좌표 전환을 뺀 합 381.46 world |

그림의 방과 선은 제안 좌표다. 기존에서 진목 순간 이동·차트 재표현·낙하를 도보 길이에 합산하지 않았다. 현재 수치로 도면이 1.8배를 넘는지 대조할 수 있다. 새 53·54 전체의 합법적인 완주와 이동 가능 거리 1.8배 판정은 실제 콜라이더가 붙은 뒤 수행한다.

B의 석벽 `b-inner-jamb` 접촉선 x=760, 대향면 x=536, 폭 224, 인계선 y=710은 두 구역에서 같은 [공용 원본](../../../../../shared/act6-b-slice/layout.json)을 사용한다. C의 236·D의 408 폭과 접촉 법선은 동일 그림 배율의 독립 마스크로 나타냈다. 56 입구 C의 수신 접지과 D의 네 배우 착지는 다음 설계 범위다. [공용 출입구 축척과 자세](../concepts/threshold-scale.svg)

## 이번 구현

`HONRO_ACT6_B_SLICE=1`로 빌드한 내부 검수판의 사용자 진입점은 `HONRO.html` → 설정 → 기록 관리 → 디버그 모드 → 여정첩 6막 → 53 → **53 → 54 문턱·중력 검수**다. UI는 신뢰된 클릭으로만 열 수 있다. 실제 게임 App·Engine·Canvas와 임시 검수 프로필을 사용한다. B의 두 구역은 동일 엔진과 한 캐릭터 인스턴스를 공유한다. 정식 장 53→54의 저장·보상 전환 대신, 경계를 밟은 프레임에서 내부 검수 구역 번호가 53에서 54로 바뀐다.

`→`는 처음 정상 바닥에서 오른쪽을 향한다. B 진입 뒤 몸의 중심을 유지한 채 발 기준점을 오른쪽으로 바꾸고, 실제 +X 힘으로 떨어져 석벽에 접지한다. 접지한 뒤 `→`는 벽을 따라 위쪽으로 이동한다. 접촉이 확인된 발이 y=710을 넘을 때 첫 교전 구역이 열린다. 적도 공중에서 +X로 떨어져 같은 면에 착지하고, 적 턴에 벽을 따라 이동한 뒤 실제 `LA01`을 쏜다. 담허는 `Ctrl`로 반대 방향에 도약하고 다시 붙을 수 있다. 키보드 조준과 실제 `Space` 충전 후 `M01`은 엔진 투사체 및 자연 충돌을 사용한다.

B 구조 벡터 [편집 원본](../../../../../shared/act6-b-slice/threshold.svg)은 보정 이미지에서 확인한 목재 문틀·부서진 난간·세로 석대만 저작했다. 그림의 접촉면은 x=760의 돌 면과 y=970의 마루 위에 맞췄다. 원경에는 기존 게임 렌더를 사용한다. 전체 장 미술, 외곽·모서리 및 56 본체 연결은 실장하지 않았다.

기존 54 M09/55/56의 내정 패킷, 차트 전환, 경계 저장 소유자와 기존 저장 키는 스톡 경로를 사용한다. 새 빌드 모듈은 검수 모드의 선택된 장에서만 실행된다. 저장 호환성 검수에는 **현재 저장소의 캡처 경계 기록**을 새 브라우저 컨텍스트에 넣고 일반 쉼터 버튼으로 읽는 테스트를 포함한다. 이미 저장된 기록을 다시 읽는 검수와 해당 기록을 실제 게임 진행으로 새로 쓰는 검수를 별도로 기록한다.

## 실행

```sh
git worktree add --detach /workspace/honro-act6-proof HEAD
npm --prefix /workspace/honro-act6-proof ci --cache /tmp/honro-act6-npm-cache --ignore-scripts
npm --prefix /workspace/honro-act6-proof/game ci --cache /tmp/honro-act6-npm-cache --ignore-scripts
cd /workspace/honro-act6-proof
HONRO_ACT6_B_SLICE=1 npm run build
folder=game/docs/act6/mumyeongsa-p00-p10
python "$folder/proof-slice/route_drawing.py"
python "$folder/proof-slice/browser.py" --build "$PWD" --out /tmp/act6-b-proof --hz 60 120 --viewport 1024 720
python "$folder/baseline/cold_resume.py" --build "$PWD" --out /tmp/act6-cold-proof
```

테스트는 실제 키보드 이벤트로 걷기·점프·조준·충전·발사를 진행하고, 동작을 관측한다. 60·120은 브라우저 요청 프레임 속도며 그 간격을 로그에 기록한다. 엔진 내부 적분은 두 경우 모두 기존 1/120초다. 디스플레이 하드웨어의 입력 지연 계측과는 별개다.

## 검수 결과

| 입력 요청과 실제 프레임 간격 중앙값 | B 경계 직전→직후 | 양쪽 실제 사격 | 바위 명중면 |
|---|---|---|---|
| 60 Hz · 16.60 ms (300 프레임) | x=760 유지, y=712.95→709.60, +X, 담허 같은 인스턴스 | M01로 적 600→373, LA01로 담허 2050→2028 | x=754, y=597.35, 법선 (−1,0) |
| 120 Hz · 8.40 ms (300 프레임) | x=760 유지, y=712.95→709.60, +X, 담허 같은 인스턴스 | M01로 적 600→373, LA01로 담허 2050→2028 | x=754, y=599.80, 법선 (−1,0) |

각 실행에서 두 배우가 +X로 떨어져 같은 석벽에 접지했다. 담허는 실제 Ctrl 입력으로 벽을 떠나 다시 착지했다. 적은 x를 유지한 채 벽을 따라 움직였다. 영웅·적·석벽에 명중한 세 발 모두 예측과 실제 충돌 위치 차이가 0.00 world였다. 석벽의 명중 x=754는 투사체 반경 6이 먼저 닿는 위치다. 몸이 벽에 박혔는지는 몸 방향을 반영한 별도의 접촉 박스로 확인했다. 일반 저장 바이트는 둘 다 동일했다. [60 Hz 원시 로그](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/proof-slice/evidence/b-60.json) · [120 Hz 원시 로그](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/proof-slice/evidence/b-120.json)

[정상 바닥 시작](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/proof-slice/evidence/b-60-entry.webp) · [벽에 접지한 두 배우](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/proof-slice/evidence/b-120-landed.webp) · [도약 후 재접지](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/proof-slice/evidence/b-120-reland.webp) · [명중 직후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/proof-slice/evidence/b-120-impact.webp)

개발 중 첫 실제 입력은 기존 바닥용 조준 한계로 원하는 각도에 닿지 못했다. 검수 전투 인스턴스에 맞춰 벽면 조준을 수정했다. 적의 예측과 발사에 같은 각도 제한을 적용하기 전에는 적 명중 위치에 약 37 world의 오차가 있었다. 정상 바닥용 매몰 표시는 회전한 배우를 오인해 현지 몸체 접촉 검사로 고쳤다. 경계 가까이에 둔 임시 도달 목표가 y=716.30에서 먼저 승리 처리하던 문제는 목표 위치를 되돌려 재현을 통과했다.

PASS는 한 개 문턱과 첫 교전 구역의 로컬 빌드에 한정된다. 53·54 전체 방·갈래의 플레이, 58과 C/D의 실제 접지, 57→58·58→59 실제 장 전환, 양쪽 본편 대사 및 55/56의 전체 라이브 연속 진행은 별도다.

### 정식 출발 기록 회귀

원본과 B 검수 빌드에서 저장소에 보존된 54·55·56 기록을 가져온 뒤, 정식 쉼터의 이어가기 버튼으로 진입하고 새로고침 후 다시 열었다. 두 빌드의 배우·HP·장비·발점·지형 ID·플레이 범위·(+Y) 중력 및 저장 digest가 일치했다. 55 경계의 도착 진목 기예를 M01로 바꾼 임시 대조 기록은 최초 진입과 재로드 모두 `checkpoint-integrity-or-revision`에서 거부됐고 기록 바이트는 동일했다. [원본의 결과](https://github.com/sys8994/honro/tree/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/baseline/second-pass/cold-stock) · [검수 빌드의 결과](https://github.com/sys8994/honro/tree/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/proof-slice/evidence/cold-proof)

원본 `HONRO.html` SHA-256은 `21152ee82e885b47356217a52125ede929a1eb5e024073116fc02f8533a5771f`다. 검수 빌드는 `1a33d5436e6cc4a82a123126bd013baf7e33683af56f9b9e9479e18570dc67eb`다. 두 빌드는 같은 `act6-debug-stages.c9535fa9cc87b7f3.json`을 쓴다. 소스·화면·60/120 Hz 증거의 커밋은 [934b1a048ef64ad5c56ccb3f82acb32c65f49be6](https://github.com/sys8994/honro/commit/934b1a048ef64ad5c56ccb3f82acb32c65f49be6)이다.

다음 실제 본편 연결은 [53 진입](../../../../../shared/runtime/stage53-entry.inc.js), [54 진입](../../../../../shared/runtime/stage54-entry.inc.js), [54 차트/진목 소유자](../../../../../shared/runtime/stage54-pilot-owner.mjs), [장 경계 저장 소유자](../../../../../shared/act6-boundary/chapter-boundary.mjs)의 현재 입력·증거 계약을 함께 대조한다. C 쪽 실제 중력 유지, 53·54의 전체 동선, 55→56의 실제 라이브와 저장, 57 이후 본체 연결은 개별 승인 단위에서 검수한다.

원본과 검수 빌드의 정식 54에서 각각 세 차트를 지나 M09를 실제로 놓고 54를 완료했다. 목표 진목은 양쪽 모두 y=2924에 놓였고, 55 기록 쓰기는 `invalid-new-checkpoint`로 보류됐으며 기존 기록 바이트는 양쪽 모두 동일했다. B 슬라이스의 60/120 Hz 통과와 별개인 기존 정식 앱의 실패다. 다음 작업에서는 실제 타격점과 지지면 y=2930을 나눠 확인하고, 실제 접지 증거를 출력하도록 정리한 뒤 현행 게이트를 적용해야 한다. [원본 상세](../second-pass.md#원본-54의-실제-m09와-55-이어가기-차단) · [검수 빌드에서 재현](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/act6/mumyeongsa-p00-p10/proof-slice/evidence/legacy54-live-blocked.json)
