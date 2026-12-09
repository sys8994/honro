# HONRO 소단 얼굴 R5 — 구현·실증 중간 보고서

- 작성: 2026-12-10 (KST)
- 기준 master: `3321266f2e2ddcdf8180eaa316f11451e8183356`
- 작업 브랜치: `work/hce-r5-sodan-20261210`
- 판정: **R4 수치 감사 및 R5 코·턱 조형 실증 완료. 전체 핸드오프 미완료. V11 미승격, master/Pages 미배포.**
- 원래 작업 지시 및 배경: [R5 핸드오프](WORLD_3D_HCE_SODAN_R5_HANDOFF.ko.md)

## 1. 배경 및 선택

기존 이미지→언어→수치 변환의 정보 손실, V8~V10의 제한된 공간 및 사용자 불만을 해결하기 위해 A(편집 제어)와 B(실제 형상 저작)를 분리한다. 단순히 R4 Gaussian 변위의 범위나 계수를 늘리는 대신 실제 정점 기반 양방향 shape key를 저작한다. 승인 초상을 직접 확인했고, 실제 V8/V9/V10 GLB를 동일 카메라의 비텍스처 클레이로 비교했다. 사용자 선호(V8/V9가 V10보다 낫다)와 evaluator 연속성을 근거로 V9를 실증 기준으로 선택했다. V9가 V8보다 미술적으로 우수하다고 판정한 것은 아니다. 캐릭터 SOP와 기존 HCE 계약을 확인했으며 다른 세 캐릭터, 기존 저장, V8~V10 및 공식 게임 자산은 변경하지 않았다.

## 2. 트랙 A1: 실제 R4 58개 제어 전수 수치 감사

V7 원본 GLB SHA-256: `ce57221c8bfb7facd0e02a703f8951f4d5c7677e992de6ec0bd1224021ae53f1`. 실제 R4 evaluator 및 삼각형 검사, 요청값 제한 로직을 사용했다. 58개 제어에 대해 min/0/max를 V7/V8/V9/V10 각각에서 요청한 총 696건의 거래를 측정했다. 값은 네이티브 bind-space 기준이며 월드 스케일은 아니다.

| 기준 | 검사 | 제한 | 최소 요청 반영률 | 최소 삼각형 면적비 |
|---|---:|---:|---:|---:|
| V7 | 174 | 0 | 100% | 0.256624 |
| V8 | 174 | 15 | 91.8% | 0.285045 |
| V9 | 174 | 18 | 67.19% | 0.275717 |
| V10 | 174 | 20 | 57.03% | 0.225622 |

총 53/696건(7.61%)에서 요청값이 제한됐다. V10 eyeSpacing -1.25 요청 → -0.9507 적용 사례를 재현했다. V8의 R2→R4 변환 좌표 차이는 0.000000 mm(반올림 표시)였다. 전수 결과에는 요청·적용값, 제한 사유, signed proxy, 영역 외 변위 에너지, primitive별 최대 변위, 면적비를 기록했다.

정규화된 얼굴 정점 변위 열 51개의 Gram 고유값 분석에서 유효 rank는 상대 특잇값 1% 기준 51, 5% 기준 44였다. 58×58 영역별 signed proxy Jacobian은 행 정규화 후 각각 39, 33이었다. 동일 proxy의 반복과 측정 정의가 rank를 낮출 수 있으므로 해부학적 독립 제어 수라고 해석하지 않는다.

대표 변위 cosine: mouthDepth/lipProjection 0.994128, mouthWidth/lipSpan 0.993770, noseBridge/dorsum 0.962541, outerLid/eyeTilt 0.960291, eyeOpeningHeight/eyeAperture 0.956246, chinDepth/chinProjection 0.889258. 58개 분류: 수치 반응 28, 중복 후보 22(|cos|≥0.90), 부분 중첩 7(|cos|≥0.85), 측정 재확인 1(midfaceLength). 이 분류는 수치 proxy의 결과이며 실제 해부학적 변화나 UI 불능을 확정하지 않는다. 약응답 6건도 요청 변화가 작았으므로 슬라이더 고장으로 단정하지 않는다.

## 3. 트랙 B1/A2: 실제 정점 기반 코·턱 조형 실증

V9 baked geometry를 기준으로 얼굴 피부 primitive 8의 588개 정점에서 실제 형상 앵커를 선정했다. 인접 정점의 edge length 역수를 가중치로 하는 harmonic interpolation으로 변위장을 생성하고, 접합부에서 양자화 좌표가 일치하는 37개 그룹을 고정했다. 다른 primitive의 morph는 0이다. 첫 시도에서 코뿌리 좌우 대응 오차(7.10 mm)가 허용 3 mm를 넘었고, 실제 비대칭 중심 앵커를 지정해 해결했다.

| 신규 조형 | 양방향 끝점의 측정 효과 | 기존 51개 변위 기저로 재현되지 않는 성분 비율 |
|---|---:|---:|
| chinRoundness (턱끝 둥글기) | ±3.175 mm | 73.97% |
| jawAngleWidth (하악각 폭) | ±5.320 mm | 66.89% |
| radixHeight (코뿌리 높이) | ±2.833 mm | 59.35% |
| radixDepth (코뿌리 깊이) | ±3.133 mm | 49.61% |
| tipRotation (코끝 회전) | ±8.000° | 31.86~33.04% |
| columellaRecess (코 밑 전이) | ±1.307 mm | 44.92% |

측정값은 제어별 기하학적 proxy(턱끝-어깨 상대 Y, 좌우 폭, 코뿌리 Y/Z, 회전각, 코끝-코밑 상대 Z)이며 최대 정점 이동과 같지 않다. 성분 비율은 기존 열공간으로 직교 투영한 변위 잔차의 노름 비율이다. 미술 개선율이 아니다. 코밑 전이의 양·음 끝점에서 코끝 회전이 -2.420°/+1.993° 바뀌므로 완전 독립은 아니다.

새 GLB는 12개 signed POSITION/NORMAL morph target을 갖는다. 기존 V9 BIN prefix 1,853,616 bytes를 그대로 보존하며 14 primitives, 52 animations, 67 joints, 9 images를 유지한다. 새 파일 2,824,024 bytes, SHA-256 `30c2abbda1b8e60e1575c56006271148dbd52482e0259acbfe8b1b091d8f8615`. 소스와 정점 데이터의 동일성은 확인했지만 모션·접촉 안전을 보장하지 않는다.

기본 실증 계수: chinRoundness 0.9, jawAngleWidth 0.4, radixHeight -0.75, radixDepth -0.7, tipRotation 0.3, columellaRecess 0.8. V9 대비 최대 정점 변위 3.737 mm, 최소 삼각형 면적비 0.751335. 동일 카메라 정면/45°/측면 비교에서 턱끝 및 코의 변화는 확인되나 눈·눈꺼풀 및 전체 인상은 아직 양식화돼 있다. 비교 이미지는 실제 bind-space GLB의 소프트웨어 래스터화로, 정식 WebGL 텍스처·알파·헤어 렌더나 애니메이션 검수가 아니다. **미술 Gate 미통과.**

## 4. 실증 에디터와 검사

기존 HCE를 대체하지 않는 별도 R5 페이지와 공통 evaluator/CLI를 추가했다. 6개 의미 조형, 수치 응답·제한 표시, V9 비교, 정면/45°/측면, 클레이/헤어/초상 표시, 초기화/실행취소/잠금, 별도 JSON 및 GLB 저장을 구현했다. 저장 schema는 `HONRO-HCE-R5-pilot/1`로 격리한다.

실제 GLB를 재파싱해 실행한 검사:
- 12/12 signed endpoint의 응답 방향과 면적 안전 기준 통과. 최소 면적비 0.659182.
- 64/64 극단 조합 통과. 최소 면적비 0.534369.
- 기본값 기준 18/18 단일 필드 min/0/max 요청 수락.
- 잘못된 JSON 2건 거부.
- JSON round-trip 및 편집 GLB의 weight/geometry 재로딩 일치, BIN 보존 확인.

검사는 연결된 GitHub 도구에서 가져온 실제 소스와 GLB를 JS isolate에서 실행한 것이다. Node CLI 실행, DOM/WebGL/Three 실제 loader, 전체 HCE 회귀, HPX 및 런타임 모션은 검증하지 않았다. 연속적인 모든 파라미터 조합, self-intersection, 눈꺼풀/안구 및 입술 접촉은 검증하지 않았다.

## 5. 산출물 및 재현

저장 위치: `art/characters3d/sodan/vita-review/r5/`
- `r4-audit.json`, `r4-field-triage.json`: 전수 감사 및 58개 분류.
- `sodan-r5-pilot.glb`, `shape-targets.json`, `identity.json`, `pilot-validation.json`, `pilot-control-tests.json`: 실제 GLB, 기저, 검증 증거.
- `clay-v9-r5.png`: 동일 조건 클레이 비교(상단 V9, 하단 R5, 좌→우 정면/45°/측면).
- `tools/character-pipeline/audit-sodan-r4.mjs`, `author-sodan-r5-pilot.mjs`, `bake-sodan-r5-pilot.mjs`: 감사·저작·bake.
- `topview/face-editor/sodan-r5-pilot.html`, `sodan-r5-pilot-view.mjs`, `sodan-r5-pilot-core.mjs`: 격리 실증 UI.
- `topview/tests/hce-sodan-r5-pilot.test.mjs`: 실제 GLB 검사.

브랜치 체크아웃 후 레포 루트에서 다음 명령으로 재현한다. 아래 Node 및 브라우저 실행은 다음 환경에서 검증할 절차이며 이 세션에서 실행 완료된 명령 목록이 아니다.

```sh
git fetch origin
git switch work/hce-r5-sodan-20261210
mkdir -p _local/hce-r5
node tools/character-pipeline/audit-sodan-r4.mjs _local/hce-r5/r4-audit.json
node tools/character-pipeline/author-sodan-r5-pilot.mjs _local/hce-r5/sodan-r5-pilot
node --test topview/tests/hce-sodan-r5-pilot.test.mjs
python -m http.server 8765
```

브라우저 주소: `http://localhost:8765/topview/face-editor/sodan-r5-pilot.html` (미검증, Pages 아님).

## 6. 완료 범위와 다음 세션

| 게이트 | 상태 |
|---|---|
| G0 원천 고정·비교 | 부분: 원천·클레이 완료, 텍스처/브라우저/모션 미검증 |
| A1 58개 감사 | 수치 감사 완료, 해부학적/실제 UI 전수 검수 미완료 |
| B1 Vita 재조형 | 코·턱 실증만 완료, 반실사형 미술 게이트 미통과 |
| B2 대안 donor | 미착수. B1 구조 해결 가능성 확인 뒤 판단 |
| A2 의미 기저 | 6개 실증 완료, 전체 공통 schema·눈/입/하악 세부 P0 미완료 |
| AB 정합·피팅 | 미착수. 새 기저가 충분해진 뒤 시행 |
| Release | 미착수. master·Pages·게임 정본 변경 없음 |

우선 남은 작업은 눈꺼풀과 안구의 실제 표면 관계를 해결하는 것이다. sclera(primitive 2), eyeliner(3), lashes(4), brow(5), iris(6), catchlight(7), skin(8)을 함께 검토하고 안구 크기/깊이·홍채·눈꺼풀 개폐·눈매를 분리한다. Blender 편집 원천을 확보하고 필요한 경우 코밑·인중·턱·안와 topology를 국소 재구축한다. 코밑/코끝 교차 영향도 축소한다. 동일 조건 textured 비교를 통해 미술 개선을 판단한 후 58개 기존 UI의 실제 응답, 저장 및 다른 캐릭터 회귀, 모션/HPX를 검증한다. 그 전에는 기존 14점 피팅을 반복하지 않는다.

환경 제한: 로컬 GitHub DNS 접근 실패, Blender/bpy 미제공. 연결된 GitHub API로 실제 GLB와 소스를 확보·연산·커밋했지만 로컬 repo checkout과 브라우저/Blender 통합 작업은 수행하지 못했다. 승인 초상은 이번 세션에서 확인했으나 캐릭터 시트 재확인 시도는 실패했다. V9 기준 선택, 격리 실증 페이지 구성, B2 보류는 별도의 사용자 결정 없이 작업자가 내린 보수적 선택이다. 사용자 승인 없는 V11 지정 또는 인게임 정본 승격을 하지 않는다.
