# landform · 중간 규모 지형 도구

산과 자갈 사이, 몇 미터에서 수십 미터의 형태를 만든다. 지도 원천이 직접 부를 때만 작동하며 기존 함수의 기본값은 바꾸지 않는다. 결과는 높이판, 지형 암체, 배치물로 나오므로 보이는 면이 곧 HPX가 딛고 맞히는 면이다. 쓰인 이유와 전후는 [LANDSCAPE-1 보고](../../../../game/docs/genesis/LANDSCAPE_1_REPORT.ko.md)에 있다.

| 함수 | 만드는 것 | 쓰는 곳 |
|---|---|---|
| `joints` | 두 방향 절리로 나눈 바위 칸. 다른 함수의 바탕 | 화강암 |
| `blockwork` · `stacks` | 칸마다 높이가 다른 암반, 절리를 따라 선 돌기둥 무리 | 6장 협곡 |
| `slabs` · `slabStone` | 계단처럼 벗겨진 너럭바위, 손으로 놓은 넓은 돌 하나 | 6장 물가와 바둑돌 |
| `embank` · `terrace` | 석축으로 받친 마당. `terrace`는 석축과 계단을 함께 놓는다 | 14장 마을, 21장 밭 |
| `dykes` | 땅을 따라 앉는 막돌 담 | 21장 길가와 안뜰 |
| `enclosure` · `sunken` · `thicket` | 드나드는 틈이 있는 담 두른 터, 양옆보다 낮게 파인 길, 빈터를 에워싼 숲(`places.mjs`) | 26장, 32장 |
| `rimstone` · `crust` | 물이 남긴 둑, 높이판보다 촘촘한(0.4 m) 표면 암체 | 14장 석회화단구 |

## 걸리기 쉬운 곳

- 높이판 한 칸은 0.8 m다. 그보다 가는 둑과 턱은 뭉개지므로 `crust`나 배치물로 만든다. 석축의 y는 `.8n + .4`에 맞춰야 땅의 앞 경사가 돌 두께 안에 숨는다.
- `kit.touch`는 길, 단, 배치물 자리를 다 고른 뒤에 돈다. 배치물 밑을 건드리면 `missing landable support`가 난다. 길은 `where`에 `c.way`를 써서 비킨다.
- `kit.ground()`를 부르면 땅이 굳는다. `dykes`와 `crust`는 지형을 다 만든 뒤에 놓는다.
- **땅과 똑같은 높이로 시작하는 충돌체는 벽이다.** 화면에는 이어져 보여도 발이 걸린다. 턱이 2 cm여도 멈춘다. 석축 머리와 계단 끝은 땅속에서 비스듬히 올라오게 만든다(`catalog.mjs`의 `bankHull`). 새 돌은 `topview/tests/landscape-1.test.mjs`처럼 실제 몸으로 따라 걷고, 오르내리고, 끝에서 내려서 본다.
- **걸을 수 있는 물은 깊이 0.5 m까지다.** 여울을 정확히 0.5로 파면 한쪽에서만 건너진다. 건널 개울은 `beck`의 깊이를 0.38 안팎으로 준다.
- 새 길은 `topview/tests/explore-reach.test.mjs`에 넣어 **양방향으로** 걸어 본다.
- 돌을 쌓은 모형은 원거리 축약에서 돌이 하나씩 사라진다. `places` 원천의 `bake`에 `keep:.8`을 준다.

함께 쓰는 돌: `land-field-bank(-low)(-b)`, `land-field-steps(-low)`, `land-field-dyke(-b|-gap)`, `land-street-drain(-rise)`, `land-field-stook`. 원천은 `tools/genesis/act2/places/landscape.mjs`다.
