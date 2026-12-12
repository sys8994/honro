# 설오·소단 초상과 전신 수정 기록 · 2026-12-13

기준 master `b85dcd483e8e5e7c3b999cc7d0e505d68d4cd34f`. [휘겸 2차 조형](WORLD_3D_HWIGYEOM_REFINEMENT_20261212.ko.md)에서 사용한 원화 대조와 부위 분리 검수를 [인물 SOP §11.4.3](WORLD_3D_CHARACTER_SOP.ko.md#1143-초상과-전신을-함께-맞추는-제작-절차)에 통합했다. 두 인물은 사용자가 이미 다듬은 얼굴과 기존 donor를 계승했다. 외부 자산을 추가하지 않았다. 각 출고 기록에 초상·전신 시트의 실제 경로, 입력과 결과 해시를 남겼다.

| 인물 | 원천과 결과 | 파일 크기 | 삼각형 | 보존한 골격과 동작 |
|---|---|---:|---:|---|
| 설오 | [초상 seoro.png](../../../art/portraits/approved-v1/seoro.png) · [권리](../../../art/characters3d/seolo/SOURCES.md) · [기록](../../../art/characters3d/seolo/release-portrait-20261213.json) | 7,144,620 → 7,510,240 B | 43,576 → 45,298 | 60관절, 42클립 |
| 소단 | [초상](../../../art/portraits/approved-v1/sodan.png) · [권리](../../../art/characters3d/sodan/SOURCES.md) · [기록](../../../art/characters3d/sodan/release-portrait-20261213.json) | 8,637,516 → 8,948,020 B | 67,183 → 69,481 | 67관절, 52클립 |

## 설오

- 원화에서 시선을 붙드는 낮은 눈썹, 좁고 선명한 윗눈꺼풀, 오른뺨의 사선 흉터가 이전 조명에서는 약했다. 사용자 턱 폭과 목·귀의 위치, 뒷머리 길이 조절을 보존했다. 안쪽 눈썹 뼈의 앞쪽 변화는 최대 계수 1.38 mm, 눈썹 머리는 아래로 0.68 mm, 코끝은 뒤로 1.8 mm, 턱끝은 앞으로 0.9 mm의 국소 감쇠로 정리했다. 계수는 표면에 걸리는 마스크 적용 전 값이다.
- 실제 얼굴 좌표와 UV를 대응시켜 홍채·눈꺼풀·미간과 아문 흉터를 그렸다. 얼굴 오른쪽은 정면에서 보는 사람의 왼쪽이다. 귀와 코의 붉은색을 조금 덜고, 기존 앞머리 열두 묶음의 끝과 휘는 방향에 차이를 주었다.
- 밝은 V자 깃이 목에서 끊기고 어깨끈 일부가 사라졌다. 몸판과 교차하던 기존 조각을 정리하고 뒷깃에서 앞섶으로 이어지는 상아색 안깃과 녹색 겉깃을 만들었다. 가죽끈을 가슴·쇄골·소매 표면에 맞춰 굽히고 금속 고리를 같은 곡면에 놓았다. 만작에서 떨어져 보이던 붉은 허리끈의 뿌리를 띠에 붙이고 아래쪽 움직임을 유지했다. 옷자락 폭과 소맷단 명암을 조절했다.

## 소단

- 원화보다 짙고 둥근 눈썹, 강한 볼과 코의 홍조, 입술 경계가 표정에 영향을 줬다. [사용자 직접 편집 JSON](../../../art/characters3d/sodan/f03-r6/user-face-20261212.json)의 31개 값과 얼굴·두피의 출고 위치 및 법선을 유지했다. 그 위에서 눈썹 꼬리와 윗눈꺼풀을 가늘게 빼고 동공과 입술 명암을 정리했다. 이마와 귀 옆의 머리 흐름을 비대칭으로 다듬고 뒤의 붉은 댕기를 늘렸다.
- 목 아래를 가로막던 옷을 열고 목 밑면을 보완했다. 보랏빛 선과 미색 섶을 뒷목에서 허리까지 이어 여미고 허리띠, 고리와 치맛단 색을 나누었다. 중간판에서 깃이 끊겨 보인 원인은 남아 있던 예전 세움깃이었다. 임시 단색으로 분리해 해당 면을 제거하고 몸판 끝을 안으로 내렸다.
- 소환 자세에서 보라색 안감이 겉소매를 뚫었다. 소매를 단순히 키우면 팔꿈치 회전 시 같은 문제가 생겼다. 겉소매 끝과 안감 첫 단이 같은 위치와 웨이트를 갖도록 접어 잇고, 팔꿈치에서 손목으로 안감 단면을 돌렸다. 보행 때 삐져나오던 손목 천의 숨은 윗단도 안쪽에서 끝냈다. 손과 소품 부착부는 보존했다.

## 편집과 검증

- 둘 다 게임과 HCE가 같은 정식 URL과 SHA-256을 쓴다. 설오는 기존 35개 제어와 뒷머리 곡면 변형을 유지했다. 직전 자산·기저 해시가 **함께** 일치하고 이력 검증에 성공한 저장만 새 기준 위로 복원한다. 이전 자동저장 공간은 읽기만 한다. 과거 모델 열기는 별도로 남겼다.
- 소단은 정식 GLB 내부에 얼굴과 두피의 중립 위치·법선 113,856 B를 보존한다. 편집 시 이 배열과 해시를 검사해 복원한 뒤 사용자 프리셋을 한 번 평가한다. 값 초기화는 잠금 해제 항목을 0으로 돌리고 **사용자 기본 얼굴**은 출고 프리셋을 되살린다. 기본 GLB 출력은 52개 모션을 포함한 정식 파일과 바이트 단위로 같다. 이전 제작 파일은 재현 입력으로 보존했다.
- [승격 코드](../../../tools/character-pipeline/promote-portrait-costume.mjs)가 노드, 스킨, 역바인드, 채널과 시간·출력 버퍼를 대조한다. 설오 5,202개와 소단 6,284개 샘플러 입출력이 원본과 일치했다. 형상·소켓을 다시 표본화했고 설오 발사표 수치는 동일하다. 모션 키, 선택과 합성, 판정 로직은 변경하지 않았다.
- 카메라와 조명을 고정하고 최종 게임 GLB의 초상 방향, 정면·사선·옆·뒤, 옷깃, 대기·보행과 Hold 또는 SummonDraw를 비교했다. 실제 HCE로 기본 내보내기, 슬라이더와 초기화, JSON 저장·복원 및 GLB 출력을 점검했다. 설오의 이전 JSON과 새 JSON은 같은 조절값에서 브라우저 및 CLI 출력이 일치했다. 소단의 과거 R6 이력과 사용자 프리셋 복원도 확인했다.
- 타입 검사, 공식 빌드와 기본 모델 동기화, 일반 타이틀과 HCE 진입, 아래 관련 테스트 97건 통과. 설오 조준 테스트의 간이 엔진에 누락된 중립 자세 조회를 추가했다. 별도로 실행한 HPX 검사에서 O04 피해량(89.70과 97.08), 담허 소켓(0.145877과 0.456688)의 차이가 있다. 수정 전 기준 커밋의 별도 작업 트리에서도 같은 값으로 재현됐다. 이 작업에서는 해당 수식이나 기대값을 변경하지 않았다.
- glTF Validator의 오류는 양쪽 0개다. 설오의 가중치 0인 관절 슬롯, 비루트 스킨 노드 등 기존 경고가 남는다. 소단의 Meshopt 압축은 게임 로더에서도 직접 열었다. 담허의 게임·HCE 불일치는 기존 상태다. 장 전체 진행, 전 동작의 모든 프레임과 기기별 성능은 미검증이다. 초상화의 거친 붓결과 모발의 잔결은 단순화했고 극단적으로 팔을 굽혔을 때 소매 끝이 다소 각져 보인다. 사용자 미술 수락은 별도다.

## 재현

레포 루트에서 실행한다. 입력 커밋이 로컬에 있어야 한다. 아래 승격 명령은 정식 두 모델과 등록 정보를 쓴다. 다른 외형 작업과 겹치면 입력 해시를 확인하고 새 버전에서 재조정한다. 렌더만 할 때는 입력 추출 후 렌더 명령으로 바로 진행할 수 있다. 확인 환경은 Python 3.12, NumPy 2.3.5, SciPy 1.17.0, Pillow 13.0.0, Playwright와 Chromium, Node 24다. Chromium 경로가 별도이면 `CHROME_BIN`을 지정한다.

```sh
set -e
npm ci
npm ci --prefix game
D=_local/portrait-costume
B=b85dcd483e8e5e7c3b999cc7d0e505d68d4cd34f
mkdir -p "$D/before"
for id in seolo sodan
do
  git show "$B:topview/assets/characters3d/$id.glb" >"$D/before/$id.glb"
done
git show "$B:topview/face-editor/candidates/sodan-user-finish-20261212.glb" >"$D/before/finish.glb"
python tools/character-pipeline/portrait_costume.py "$D/before" "$D/out"
node tools/character-pipeline/promote-portrait-costume.mjs "$D/before" "$D/out"
python tools/character-pipeline/render_portrait_costume.py "$D/before" --output "$D/proof"
node topview/tools/check-hce-game-defaults.mjs
node --test topview/tests/hce*.test.mjs topview/tests/seolo*.test.mjs topview/tests/equipment-motion.test.mjs topview/tests/motion-continuity.test.mjs topview/tests/actor-identity.test.mjs
npm run typecheck
npm run build
```

[설오 브라우저 검사](../../../topview/tests/hce-seolo-runtime-browser.py)와 [소단 브라우저 검사](../../../topview/tests/hce-sodan-f03-browser.py)는 정적 서버 루트 URL을 인자로 받는다. 원시 이미지와 로그는 Git에 넣지 않는다.
