# 혼로 CTE1.6 맵에디터와 수계

검토 브랜치는 `codex/cte16-water-editor`다. 기획 커밋 `d5b108f5`의 `master`에 CTE1.5 `cebdb9f7`를 통합했다. 공용 3D 뷰에서 기존 ART-SKY 지평선·숲 수관·카메라와 CTE 저작 지도의 배우·전술 카메라 범위를 함께 연결했다. [CTE1.6 기획](WORLD_3D_CTE16_PLAN.ko.md) · [CTE1.5 검증](WORLD_3D_CTE15_EDITOR_STATUS.ko.md)

## 실행과 조작

저장소 루트에서 `python -m http.server 3000`을 실행하고 `http://localhost:3000/topview/editor/`를 연다. **파일 → 새 지도**에서 연목 산지, 가로·세로 셀 수, 셀 크기, 초기 재질과 절대고도를 지정한다. 축당 4~256셀이고 최대 65,536셀이다.

| 작업 | 조작 |
|---|---|
| 지도 크기 | **도구 → 지도 크기 변경**. 9방향 중 고정점을 고르고 원래·새 경계와 잘리는 항목을 확인한다. 중앙의 셀 수 차이가 홀수이면 확장은 왼쪽·위에, 축소는 오른쪽·아래에 여분 한 셀을 둔다. |
| 랜덤 지형 | **도구 → 랜덤 지형**. 구릉·산악·계곡·혼합, 전체·선택 영역, 높이 대체·추가, 고도차·기준 높이·상관 길이·세부 굴곡·Seed를 고른다. **3D 미리보기**로 살펴보고 필요하면 다시 뽑는다. **적용** 한 번이 Undo 한 단위다. |
| 물 채우기 | 골이나 여울을 먼저 조형한다. **지형 → 물 채우기**에서 절대 수위를 입력하고 바닥을 클릭한다. 면적, 열린 지도 경계, 인접 수역과 배치 영향을 확인한 뒤 **채우기 적용**을 누른다. 다리와 수면 뒤의 바닥도 지정할 수 있다. |
| 재채우기·배수 | 수역을 선택하고 수위를 바꾼 뒤 **재채우기 미리보기**로 저장된 시작점을 다시 사용한다. 마른 시작점은 바닥을 새로 클릭한다. **새 수역**으로 다음 수역을 추가하고, **선택 수역 배수**로 수면을 제거한다. **물길 조형**은 기존처럼 바닥과 물가도 함께 깎는다. |
| 흐름과 폭포 | **지형 → 흐름 방향**에서 물 위를 클릭해 화살표를 XY 방향으로 드래그한다. **장식물 → 폭포**에서 강조된 절벽 입술을 드래그하거나 양 끝을 클릭한다. 상류·하류를 자동으로 고르며 목록으로 직접 지정할 수도 있다. |
| 보행·저장 | 하단 상태줄에서 실제 수심과 통행 판정을 읽고 **보기 → 통행 표시**로 막힌 영역을 본다. **Ctrl+S**로 JSON을 저장하고 **F5**로 플레이테스트한다. |

골이 둘로 갈라지면 기존 시작점 쪽을 재채운 뒤 다른 골에 **새 수역**을 지정한다. 같은 수위에서 수역이 겹치면 미리보기의 병합을 선택할 수 있다. 폭포 참조는 병합 전에 검사한다.

## 원천과 공통 판정

- 새 지도는 `environment.tileset`에 `yeonmok`, `authoring`에 초기값과 마지막 랜덤 설정을 기록한다. 확장부에 초기값을 채우고 기존 경계의 정점·cliff fan은 보존한다. 랜덤 지형은 공간 상관 노이즈·능선·골을 섞어 실수 높이를 원본에 구운다. 선택 밖이나 절벽 양쪽의 기존 낙차는 그대로 둔다.
- 수역은 기존 `id/level/flow/cells`와 함께 선택적 `halves: [[cellX, cellY, half], ...]`, `seed: {x,y,triangle?}`를 저장한다. `0`은 `00→10→11`, `1`은 `00→11→01`이다. 실제 삼각면을 수위에서 자르고 양의 폭을 가진 공통 변만 따라간다. 명시 절벽과 void에서 멈춘다. 미리보기와 메시·미니맵·충돌·수심 계산은 같은 면 소유권을 사용한다. 저장된 수역의 경계는 지형을 조형해도 자동으로 넓어지지 않는다.
- 새 지도의 `waterPolicy: "depth"`가 0.50m까지 바닥 보행을 활성화한다. 깊은 영역의 실제 다각형은 몸체 반경과 이동 경로를 검사한다. 교량 위에는 교량 지지면을 사용하며 장식물·건물의 마른 기초 규칙을 유지한다. 이전 CTE 원본과 패킷은 종전 정책을 유지한다. 기존 지도를 **물 채우기**로 저작하면 새 수심 정책을 적용한다.
- 폭포의 선택적 `lip`은 검증된 실제 절벽을 따라가는 XY 점열이다. 기존 `from/to/start/end`도 유지한다. `node topview/tools/cte-map-cli.mjs validate 지도.hmap.json`, `at 지도.hmap.json X Y`, `flood 지도.hmap.json X Y 수위 [기존_수역_ID]`로 GUI와 같은 연산을 확인할 수 있다.

## 검증

- Chromium 156, SwiftShader, 1440×900에서 새 28×19 지도에 흙과 초기 높이 12.4m를 지정했다. 네 지형 프리셋을 미리 보고 같은 Seed의 높이 재현과 미리보기 취소를 확인했다. 마우스로 골과 절벽을 만든 뒤 세 수위를 적용했다. 재채우기·배수·Undo/Redo 전후의 지형 배열이 일치했다. [프리셋 비교](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte16/presets.jpg) · [물 채우기 미리보기](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte16/flood-preview.jpg)
- 실제 저작의 수위는 12·9·3m이고, 확정된 물 면은 59·50·50개다. 상류 흐름을 +X로 지정하고 3m와 6m 폭포를 각각 드래그했다. 소나무와 배우, 교량, Location Note를 놓았다. 지도 오른쪽을 기준으로 한 열을 줄였을 때 Location 일부가 잘렸고 기존 ID·Note·폭포는 유지됐다. Undo/Redo, JSON 내보내기·가져오기, CLI 엄격 검사를 통과했다. 같은 지도에서 90° 회전과 좌우·상하 반전 후 반쪽 면을 다시 계산해 두 폭포의 ID와 수역 면 수를 유지했다. [세 수위와 낙수 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte16/watershed-cascade.jpg) · [저작 지도](../../../topview/evidence/cte16/watershed.hmap.json)
- **F5** 실제 전투가 30Hz로 실행됐다. 우클릭 입력으로 설오가 Y 15.20m의 마른 지점에서 Y 18.40m의 0.35m 여울을 밟고 Y 21.58m의 반대편에 도착했다. 이동 예산은 1100에서 605.43으로 줄었다. 에디터와 게임 모두 0.85m 웅덩이를 차단했다. 같은 XY에서 교량 수심은 0m, 바닥 수심은 0.85m였다. 여울에서 발사한 평사 `A01`의 조준 표시와 실제 첫 접촉 좌표가 일치했다. 편집기로 돌아왔을 때 원본과 Note가 유지됐고 임시 전투 데이터가 제거됐다. 별도 Chromium 세션에서도 기존 캠페인 프로필 키의 검사용 값이 그대로 유지됐다. [여울 플레이](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte16/shallow-native.jpg) · [실발사](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte16/shot-native.jpg) · [수치 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte16/evidence.json)
- 같은 지도를 새로 열어 설오가 여울에 들어간 뒤 **방어** 버튼을 눌렀다. 적 AI는 29개 이동 스텝을 진행했고 관측 중 최대 수심은 0.296m였다. 적 발사 전까지의 이동을 기록했다. [적 턴 수치](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/topview/evidence/cte16/enemy-turn.json)
- 집중 Node 검사 52건을 통과했다. 안부, 점 접촉, 동일 셀의 분리 반쪽 면, void, cliff fan, 마른 시작점과 열린 지도 경계를 검사했다. 수심 0.49·0.50·0.51m, 발자국 가장자리와 좁은 깊은 띠, 교량, 장식물 접지, 굽은 폭포 입술과 6·9·12m 낙수, 기존 탄도·카메라 회귀를 확인했다. 이전 CTE Lab gzip은 바이트 단위로 일치했고 CTE1.5 GUI 지도도 기존 revision으로 검증됐다.
- 기존 지형 베이크 검사와 `python topview/tools/package.py`의 정적 패키지 생성이 통과했다. 별도 HTTP 루트에서 저작 지도를 가져와 **F5**로 실행했다. Chromium 페이지 오류나 HTTP 자산 실패 없이 30Hz와 0.50m 정책을 확인했다.

```sh
node --test topview/tests/{cte,cte-editor-terrain,cte-editor-playtest,cte16-terrain-edit,cte-water,cte-waterfalls,cte-depth-movement,world3d-camera-arm,world3d-terrain,world3d-collision,world3d-ballistics}.test.mjs
python topview/tests/cte16-browser.py --out _local/reports/cte16
```

브라우저 재현에는 Playwright와 Chromium이 필요하다. SwiftShader의 초안 컴파일부터 장면 갱신 요청까지 47회 계측에서 중앙값 17.4ms, p95 69.0ms였다. p95는 참고 목표 50ms를 넘었다. 이 수치는 GPU의 실제 표시 프레임이나 이전 판과의 동조건 비교를 포함하지 않는다.

## 남은 확인

각 수역은 단일 XY 흐름 벡터를 사용한다. 곡류의 여러 흐름 제어점은 P1으로 남겼다. 대형 지도에서 오래 편집하는 경우와 실기 GPU, 기존 운영판 전체 맵 순회는 검수하지 않았다. 운영판 교체와 CTE2/3 제작은 사용자 검토 뒤 별도 범위다.
