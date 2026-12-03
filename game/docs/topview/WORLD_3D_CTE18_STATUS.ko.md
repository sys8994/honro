# 혼로 CTE1.8 · 자동 수계

기획 및 시작점은 `ea964de9`이고 구현 커밋은 `050aeba`, 브라우저와 CLI의 판본 해시 보정은 `702098c`다. 검토 브랜치는 `codex/cte18-auto-hydrology`다. [CTE1.8 상세 명세](WORLD_3D_CTE18_PLAN.ko.md) · [CTE 전체 단계](WORLD_3D_CTE_PLAN.ko.md)

## 실행과 조작

1. 이 브랜치를 체크아웃한 저장소 루트에서 `python -m http.server 3000`을 실행하고 [맵에디터](http://localhost:3000/topview/editor/)를 연다.
2. 새 지도에서 **지형 → 수역 → 물 채우기**를 고른다. 상류 수위를 입력하고 연못 바닥을 클릭해 미리 본 뒤 적용한다. 기존 지도는 **도구 → 자동 수계 설정**에서 전환 결과를 미리 보고 적용한다.
3. **지형 → 고도**의 내리기 또는 평탄화로 상류 둑을 수위 아래로 낮춘다. 물이 실제로 통과하는 폭을 따라 흐름이 생긴다. 지형을 다시 올리면 해당 출구가 닫힌다. 한 획과 그에 따른 하류 수역 생성은 한 번의 **Ctrl+Z / Ctrl+Y**로 되돌리고 다시 적용한다.
4. 물을 선택하면 팔레트에서 연결 폭과 낙차를 확인할 수 있다. 자동으로 생긴 물받이도 일반 수역처럼 수위를 편집하거나 배수한다. 전체 자동 물받이 생성 여부와 개별 수역의 자동 흐름을 각각 설정할 수 있다.
5. **C** 시점 모드에서 왼쪽 드래그로 회전하고 **우클릭 드래그** 또는 **Ctrl+왼쪽 드래그**로 패닝한다. 상단 카메라 리셋은 게임 시점으로 돌아간다. **Esc**로 선택, **B**로 그리기, **F5**로 실제 전투를 연다.

## 예제 지도

| 지도 | 재현 조작 |
|---|---|
| [계단형 수역](../../../topview/evidence/cte18/terrace-gates.hmap.json) | 1m 격자에서 첫 둑의 `(11,10)`과 `(20,10)` 셀을 각각 3m 낮춘 뒤 사이를 9.5m로 평탄화한다. 둘째 둑의 `(14,18)~(17,18)` 셀을 2.2m 낮추면 기존 세 수역이 연결된다. |
| [마른 물받이](../../../topview/evidence/cte18/dry-catch.hmap.json) | 둘째 둑의 `(14,18)~(17,18)` 셀을 2.2m 낮춘다. 새 물받이를 확인한 뒤 둑을 7.4m로 복원해도 만들어진 수역은 남는다. |
| [산지 계류](../../../topview/evidence/cte18/mountain-stream.hmap.json) | 0.8m 격자에서 `(18,9)~(20,9)` 셀을 11.25m로 평탄화한다. 설정에서 부드러운 평탄화를 끄면 예제의 절단 폭을 정확히 재현할 수 있다. |

셀 좌표는 왼쪽 위가 `(0,0)`이다. 명시 절벽의 윗입술을 칠할 때는 시점을 거의 수직으로 세우고 둑 바로 위의 셀을 선택한다.

## 구현

- 자동 수계는 `hydrology.mode=auto`인 지도에 적용한다. 기존 수역의 ID·수위·시작점과 실제 삼각면의 젖은 부분을 사용한다. 명시 절벽의 양쪽 높이가 교차할 경우 높낮이 교점에서 방향을 나눈다. 연속 지형에서는 물이 닿는 안부와 그 하류의 실제 하강 방향을 사용한다. 상류의 수평 수면은 물길의 사면을 따라 내려가는 표면과 이어진다.
- 젖은 입술의 선형 구간을 월드 미터로 측정한다. 삼각면의 기울기 방향으로 유출 폭을 각 하류 변에 투영하고, 합류에서 중복 표면을 제거한다. 경사·수심·방향·추정 유속을 기존 물 셰이더로 보내며, 자유 낙수에는 투명한 물줄기와 낙하 폭에 따른 착수 거품·물보라를 표시한다.
- 낮은 기존 수역에 도달하면 수위를 유지한다. 닫힌 물받이는 착수 지형의 약 0.5m 수심을 제안하고, 실제 유출구와 상류 수위 아래로 제한한다. 열린 지형과 void에서는 물길이 지형 경계로 나간다. 자동으로 제안된 수역은 편집기 적용 또는 CLI 명시 저장 때 일반 수역 행으로 기록한다.
- 저작 원천과 컴파일을 분리했다. `resolveCteHydrology`와 `buildCtePacket`은 읽기 전용이고 `applyCteHydrology`는 편집기와 CLI의 확정 경로다. 물길과 자유 낙수 메시를 JSON 구조물에 추가하지 않는다. 기존 수동 폭포의 ID를 유지하며 동일한 입술에 같은 낙수를 중복 표시하지 않는다.
- 편집기와 전장은 같은 수면 메시·탄착·깊이 데이터를 사용한다. 사면 물길의 보행은 실제 바닥의 경사와 국소 수심 0.5m 기준을 따른다. 보행 지지면은 실제 바닥을 사용하고, 수면과 낙수는 기존 탄착 판정 경로를 사용한다. 수중 바위·나무·건물은 이전과 같이 실제 바닥 높이에 배치된다.

```sh
node topview/tools/cte-map-cli.mjs hydrology 지도.hmap.json
node topview/tools/cte-map-cli.mjs hydrology 지도.hmap.json 확정.hmap.json
node topview/tools/cte-map-cli.mjs validate 확정.hmap.json
python topview/tests/cte18-browser.py --video
```

## 검증

[브라우저 계측 원본](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte18/browser-evidence.json)

- Chromium의 실제 마우스 입력으로 둑의 높이를 바꿨다. 1m 격자에서 닫힌 둑 0m, 한 셀을 낮춘 유출구 1.666667m, 분기 1.666667m씩 두 갈래, 가운데를 이어 깎은 유출구 10.666667m를 확인했다. 둘째 둑을 낮추자 4.636364m의 유출구가 추가로 생겼고 기존 수역의 10.5m·5.9m·1.5m 수위가 유지됐다. [유출 폭 비교](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte18/gate-widths.jpg) · [두 단 폭포](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte18/multistage.jpg) · [편집한 지도](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte18/terrace-edited.hmap.json)
- 마른 분지에 새 수역 `basin-13-19-0`이 수위 1.241645m로 생겼다. 생성과 고도 획을 함께 Undo/Redo했고, 둑을 닫고 다시 열어 같은 수역에 재연결했다. 생성된 수역을 물 팔레트에서 1.197m로 조절했고 배수와 복구도 확인했다. [생성 전](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte18/catch-dry.jpg) · [생성 후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte18/catch-filled.jpg) · [편집한 지도](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte18/catch-edited.hmap.json)
- 기존 CTE Lab과 수동 폭포 두 곳을 담은 CTE1.6 수계 예제의 자동 모드 전환을 GUI에서 미리 보고 취소했다. 적용과 Undo를 거쳐 원래 지형, 수동 구조물, 지도 JSON을 되찾았다. 별도 조작 검수에서 우클릭 드래그와 Ctrl+왼쪽 드래그가 같은 화면상 패닝을 만들었고, 왼쪽 드래그 회전과 카메라 리셋을 확인했다.
- 0.8m 산지 예제의 상류를 11.25m로 낮추자 하나의 출구에서 계류, 급류, 경사 폭포, 자유 낙수가 이어졌다. 기존 하류 수위 1.3m는 유지됐다. 화면에서 완만한 구간의 투명한 잔물결, 급경사의 흰 흐름, 하류에 닿는 착수 효과를 확인했다. 삼각면 접합점과 중간 분할점을 같은 수면 높이로 맞췄다. 저장·재열기와 CLI의 수계 결과가 일치했다. [3D 전체](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte18/mountain-stream.jpg) · [접합부 확대](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte18/stream-detail.jpg) · [5.58초 영상](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte18/mountain-stream.mp4) · [편집한 지도](../../../topview/evidence/cte18/stream-edited.hmap.json)
- 산지 예제 F5에서 우클릭으로 설오를 수심 0.200m 계류에 이동시켰다. 실제 지면 Z는 10.166m에서 9.933m로 바뀌었다. 수심 0.517m인 평탄한 지면과 수심 0.055m인 급경사는 보행 검사에서 막혔다. 브라우저와 CLI의 전장 판본은 `cte1-7c8bda855845bc9b`로 일치했다. [실제 보행 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte18/native-shallow.jpg)
- 같은 산지 지도에 들린 산개를 추가한 F5 전투에서 평사 `A01`을 발사했다. 조준 예측과 첫 탄착 좌표가 모두 `(15.700, 16.116, 8.627)m`였고 실제 탄착면은 `flow-upper-pool-2266`이었다. 다음 적 턴에서 산개가 `HBM01`을 발동했으며 물리 시간 간격은 1/30초였다.
- 집중 Node 검사 79건을 통과했다. 이전 CTE Lab 패킷의 JSON은 바이트 단위로 동일했고, 고정 수역·수동 폭포·교량·수심·수중 배치·탄도 관련 검사를 통과했다. 판본 해시 보정 후 관련 15건을 다시 실행해 통과했다.
- 128×96셀(1m) 물 지도를 Chromium/SwiftShader에서 편집했다. 1.667m 유출구를 연 클릭에서 갱신까지 1.28초, 컴파일과 3D 장면 인계는 768ms였다. 같은 지도에서 물 아래 바닥을 9.160m에서 9.061m로 낮춘 동안 수위는 10.5m였다. 공유 검수 머신에서 한 번 측정한 값이다.

```sh
node --test topview/tests/{cte-hydrology,cte,cte-water,cte-waterfalls,cte-depth-movement,cte-editor-playtest,cte-structure-fit,cte-domains,cte-editor-terrain,cte-editor-map-size,cte17-stamp-surface,world3d-terrain,world3d-collision,world3d-ballistics}.test.mjs
```

## 남은 확인

- 확대하면 첫 유출구 근처에 가는 자국이 보이고, 물가 윤곽은 높이장 격자의 각을 일부 드러낸다. 계류와 급류의 표현·유속은 경사와 수심을 사용한 시각 추정이다.
- 넓은 평지나 분수계가 약한 지형에서 물길은 시작점과 기존 수역 범위에 영향을 받는다. 예상과 다른 결과는 물 채우기 미리보기에서 수위 또는 시작점을 바꿔 확인할 수 있다. 계산 면적·경로 한계에 도달하면 배치 검사에 표시한다.
- 실기 GPU, 모바일 및 장시간 대형 지도 편집은 미검수다. 이 변경은 CTE1.8 검토 브랜치에서 제공한다.
