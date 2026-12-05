# 혼로 캐릭터 3D 제작 실험 SOP v0.1

> **현행 인물 제작 정본 (2026-12-04):** [Full 3D 캐릭터 SOP](../../game/docs/topview/WORLD_3D_CHARACTER_SOP.ko.md)와 [설오 첫 적용 실행안](../../game/docs/topview/WORLD_3D_CHARACTER_SOP.ko.md#182-설오-첫-제작에서-계승한-규격과-현재-상태)을 따른다. 아래는 MPFB HM08 사용·조형 실험의 이력과 재현 참고다. 옛 카메라/아틀라스 규격 및 스크립트 경로의 현재 유효성을 보장하지 않는다. 편집 원천 존재 확인, 공개 모션 리타기팅, 독립 검수·개선과 이후 최적화는 새 정본을 우선한다.

탑뷰에 연결할 최신 인간형은 승인 Blender에서 스킨 GLB를 내보낸다. 여기의 2D 및 이전 스케일 명령은 실험 재현에 사용한다. 현재 3D 자산의 경계·클립·해시와 실제 0·1·4·12·24·48인 검사는 연목 제작 SOP의 실시간 항목을 따른다. [연목 런타임 제작 기준](../../game/docs/topview/PRODUCTION_SOP.md) · [부하와 실제 전투 검증](../character-performance/REPORT.ko.md)

## 실제 조형·동작을 수정할 때

기준 모델을 만든 뒤 [honro-character-refinement](../../.agents/skills/honro-character-refinement/SKILL.md)를 적용한다. 늘어선 네 인물의 동일 월드 스케일, 무광·실루엣·게임 재질, 실제 연목 카메라의 전후 비교를 먼저 준비한다. 제작 의도를 가린 독립 검수에서 좋아진 부분과 남은 불합격을 따로 기록한다. 동률이면 기준본을 유지한다.

검수 때의 캐릭터 미술 투영은 최신 연목 아트 바이블의 2:1, 30°, 40 지도 픽셀/m다. 아래 절차에 나오는 43.4 및 `44/64`는 이전 벤치의 재현값이다. 미술용 각도와 게임 주소의 64×44를 구별하고, 새로운 비교에서는 같은 2:1 카메라로 기준과 후보를 함께 촬영한다. [연목 아트 바이블](../../game/docs/topview/ART_BIBLE_ACT1.md)

무기를 옷에서 분리하는 작업은 손·웨이트·무기 축을 같이 본다. 조깅의 발 디딤을 개선한 경우 골반의 진폭과 발을 바꾸는 자세를 함께 본다. 출발·정지에서 유지할 지지발을 다시 풀어 주고, 렌더러는 출발 마지막 포즈와 일치하는 보행 위상에서 재생한다. 몸통이 낮아지는 피격과 사망에서는 접지, 옷자락, 장비 궤적을 영상으로 확인한다. 실제 발사 또는 시전 사건이 있는 동작은 클립과 같은 프레임의 이벤트를 기록한다. [네 인물 적용 기록](../character-refinement/PROGRESS.ko.md)

연목 검수 배치에서는 모델 간에 같은 시간 표본을 써서 무릎, 받치는 손, 몸통이 바닥에 접근하는 순서를 확인한다. 소프트웨어 GPU에서 실시간 녹화 프레임이 성긴 경우에는 연목 캔버스를 균일한 시간에 직접 렌더링하고, 사건 연결은 별도의 실제 조작 영상과 로그에서 확인한다. 두 평가를 한 판정으로 합치면 지형·옷에 가린 접점을 놓칠 수 있다. [넘어짐 검수 사례](../character-refinement/evidence/07/independent-review.md)

적용 범위는 `experiments/party-3d`의 인간형 검증이다. 기준은 승인 원화, 편집 가능한 Blender 원본, 연목 1막에서 확인한 결과다. 설오에서 찾아낸 얼굴·헤어의 검수 기준을 담허·휘겸·소단에게 적용했다. [설오 현장 검수](/workspace/honro/experiments/seolo-field/REVIEW.ko.md) · [설오 얼굴·헤어 검수](/workspace/honro/experiments/seolo-head-forms/REVIEW.ko.md) · [세 캐릭터 적용과 성능 비교](/workspace/honro/experiments/party-3d/RESULTS.ko.md)

## 1. 캐릭터 기준을 고정한다

1. 승인 초상화, 전신 시트, 현재 게임 자산의 경로와 SHA-256을 남긴다. 초상화는 얼굴과 헤어, 시트는 앞뒤 복식과 장비, 현행 게임은 화면상 크기와 색을 판단하는 데 쓴다. `references.json`의 벡터는 기존 디자인 대조 자료다. 연목 1막에서 어떤 자산을 불러오는지는 별도로 확인한다.
2. 기본·먼 줌에서 살아야 할 정체성을 세 가지 정도로 적는다. 전신은 나이, 몸의 폭과 자세를 먼저 본다. 얼굴은 정면·사선·측면에서 광대 아래, 턱 모서리, 목의 연결을 본다. 머리는 가르마부터 귀 뒤와 묶음까지의 큰 윤곽을 본다.
3. 수정 전 `.blend`와 게임 캡처를 보존한다. 기존 3D 원본이 있으면 실제 로드하는 아틀라스와 대응하는 프레임을 대조한 뒤 작업본을 만든다. [기준 파일과 실험 카드](/workspace/honro/experiments/party-3d/references.json)

## 2. 공통 인체와 캐릭터별 조형을 묶는다

1. 이 실험에서는 고정된 MPFB HM08 CC0 인체와 관절 정의를 사용한다. `designs.py`에 체격, 성인 연령대, 얼굴 볼륨, 색 견본을 적는다. 체형 변형을 먼저 적용하고 같은 메시에서 관절을 다시 찾는다. 기존 캐릭터의 옷과 얼굴을 새 캐릭터에 통째로 복사하는 경우 교정 비용이 커진다.
2. 의상은 여민 속옷과 겉옷, 소매, 옷자락을 별도 패턴으로 만든다. 어깨·손목·골반에서 여유를 주고, 보이지 않는 피부를 정리한다. 소매가 몸통을 뚫는지와 목에서 안감이 끊기는지 먼저 본다. 장비에는 붙는 뼈나 접점을 지정한다.
3. 맨머리의 얼굴 옆면과 턱·목을 먼저 잡고 두피에 맞는 큰 머리 형태를 얹는다. 앞머리와 묶음은 폭·두께·방향을 달리한다. 수염, 갓, 리본처럼 정체성에 필요한 부분만 큰 형태로 넣는다. 잔가닥, 얼굴 원화 투영, 반복 재질 홈은 이전 시험에서 검수 비용을 늘렸고 작은 화면의 인상은 거의 바꾸지 못했다.
4. 단색의 정면·사선·측면·후면을 뽑는다. 문제가 헤어에 가려지는지 확인할 때 헤어 메시를 숨긴다. 한 번에 가장 큰 결함을 수정하고 이전 각도로 다시 본다. 얼굴을 계속 좁히거나 광원을 바꾸는 대신 실제 실패한 면이나 겹치는 패턴을 고친다. 문제가 형태 선택 자체에 있으면 두 대안을 만들어 같은 조건에서 판정한다. [모델 생성기](/workspace/honro/experiments/party-3d/scripts/build_party.py)

## 3. 자세와 게임 크기에서 먼저 확인한다

1. 첫 확인에 쓸 모션은 `Idle`, `Walk`, 대표 `Skill`이다. `Walk`는 접지, 이동 폭, 무기의 관성을 판단하는 조깅이다. `Skill`은 각 인물의 시각 검증용 한 동작으로, 능력 판정과 전투 편성은 원래 게임이 소유한다.
2. 팔을 들어 올리고 발을 바꾸는 샘플을 먼저 확인한다. 옷자락과 무기 끝이 캔버스에서 잘리거나 손과 접점이 떨어지면 이 단계에서 고친다. `audit_party.py`는 동작당 33개 시점에서 발바닥의 최저점과 손·장비 접점을 기록한다. 서 있는 시점, 발을 딛는 시점, 발을 회수하는 시점의 자세는 화면으로 확인한다. 자세가 바뀔 때도 캔버스와 지면 등록점은 공통이다.
3. 연목 1막 리비전 4의 투영을 따른다. 이번 내보내기의 교정값은 43.4맵 픽셀/m, 128맵 픽셀 셀, `(64, 96)` 지면 앵커, 256px 렌더다. 바닥 세로·가로 비율은 `44/64`, 방위는 실제 8방향 규칙에서 계산한다. 검수는 실제 1.70×와 1.19×에서 한다. 확대 컷과 실제 화면을 함께 남긴다. [같은 조건의 렌더러](/workspace/honro/experiments/party-3d/scripts/render_party.py)

## 4. 통과한 모델에서 두 내보내기를 만든다

- **2D 출고 후보**는 완전한 셀을 구운 뒤 동작별 합집합으로 빈 투명 가장자리를 자른다. 크기는 보존하고 `crop`과 `anchor`로 복원한다. 8방향과 프레임 순서, 알파 잘림, 디코딩한 WebP의 보이는 픽셀을 자동 확인한다. 자주 쓰는 대기를 먼저 읽고 나머지 동작과 불필요한 장의 시트는 출시 계획에 맞춰 나눈다.
- **실시간 3D 후보**는 `.blend` 복제에서 현재 셰이프를 적용하고 조형용 세분을 정리한다. 소형 화면에서 읽히는 윤곽과 관절에 폴리곤을 배분하고, 큰 색은 정점 색상으로 묶는다. 실험은 캐릭터당 1~2개 재질로 결합한다. GLB의 관절과 동작, 여밈·손·부츠·갓의 모양을 실제 뷰로 재검수한다.
- 마지막에 `.blend`, 내보낸 파일, 참조 출처, 검수 장면을 한 작업 단위로 보존한다. 모션만 고칠 때는 프레임 폴더 복제본에 `--clips Walk`처럼 수정한 동작을 지정해 굽는다. 촬영 규격과 Cycles 샘플 수를 동일하게 두고 새 복제본을 패킹한다. 얼굴·몸·헤어의 형상이 바뀌면 새 폴더에 전체 동작을 다시 굽는다. [WebP 자르기 검증](/workspace/honro/experiments/party-3d/scripts/pack_atlas.py) · [GLB 내보내기](/workspace/honro/experiments/party-3d/scripts/export_live.py)

## 5. 몬스터 런타임 검수

- 기존 전장과 같은 카메라에서 몸의 중심, 지지하는 발, 무기나 머리의 방향을 함께 본다. 네발짐승의 발 높이와 지면 대비 이동량은 Blender 원점이나 본 끝 대신 스킨을 적용한 GLB 발바닥 정점에서 잰다. 몸통·팔다리가 한 덩어리로 움직이면 흉곽과 골반의 지지 구조부터 나눈다. [몬스터 제작 및 재현](../act1-monsters/REPORT.ko.md) · [접지 측정](../../topview/characters/measure-hound-contact.mjs)
- 전투 이벤트의 `recover`는 피해 시도 뒤의 빈틈과 공격 취소 양쪽에 쓰일 수 있다. 두 사례를 게임에서 따로 재현해 화면에 표시된 `Attack`·`Recover`와 피해를 각각 기록한다. 렌더에 요청한 포즈와 실제 합성된 포즈를 구분해 기록한다. [실제 엔진 비교](../act1-monsters/scripts/verify_patterns.py)
- 대량 출시 후보에서는 장 전체를 한 번 집중 검수한 뒤 시작·자산·전투의 P0과 기본·먼 줌의 정체성이나 핵심 자세를 훼손하는 P1부터 해결한다. 이전의 가장 나은 모델을 보존한다. 작은 형상·세부 묘사인 P2/P3는 작업 목록에 남긴다. 개별 자산 변경은 같은 장과 영향을 받은 방향·행동에서 재검수한다. 동일한 소프트웨어 속도 시험은 반복하지 않고 하드웨어와 모바일의 실측을 따로 기록한다. [1막 적용과 인계](https://github.com/sys8994/honro/blob/44424c083cd3664c15bc21e29cffa67f4ff52626/experiments/act1-monsters/RELEASE_CANDIDATE.ko.md)

## 6. 이어서 실행할 명령

Blender 4.3.2, Blender에 포함된 NumPy, 일반 Python의 Pillow·Playwright, Chromium을 사용했다. 명령의 기준 위치는 저장소 루트다. 포함된 CC0 묶음으로 인체를 오프라인에서 만든다. 재현 묶음에는 기존 설오 실험에서 사용한 공통 조형·리깅·카메라 코드와 성능 비교에 사용한 설오 원본이 들어 있다. 코드를 활용해 새 인물을 작업할 때는 `designs.py`에 고유 기준을 추가하고 서로 다른 의상과 장비를 작업한다.

```bash
P=experiments/party-3d
for name in damheo hwigyeom sodan; do
  blender -b -t 4 --python-exit-code 1 -P "$P/scripts/build_party.py" -- "$name" "$P/model/$name.blend"
  blender -b "$P/model/$name.blend" -t 4 --python-exit-code 1 -P "$P/scripts/render_party.py" -- "$P/evidence/$name/review" --review --samples 18
  blender -b "$P/model/$name.blend" -t 1 --python-exit-code 1 -P "$P/scripts/audit_party.py" -- "$P/evidence/$name/rig-audit.json"
done
```

조형 검토를 마친 버전에서 구운다. 설오는 직접 검수한 마지막 `.blend`를 입력으로 쓴다.

```bash
P=experiments/party-3d
for name in seolo damheo hwigyeom sodan; do
  if [ "$name" = seolo ]; then
    source=experiments/seolo-head-forms/model/06-sweep.blend
  else
    source="$P/model/$name.blend"
  fi
  blender -b "$source" -t 4 --python-exit-code 1 -P "$P/scripts/render_party.py" -- "$P/evidence/$name/frames" --samples 6
  python "$P/scripts/pack_atlas.py" "$P/evidence/$name/frames" "$P/runtime/sprites/$name"
  blender -b "$source" -t 4 --python-exit-code 1 -P "$P/scripts/export_live.py" -- "$P/runtime/models/$name.glb"
done
python "$P/scripts/install_study.py"
python "$P/scripts/benchmark.py" "$P/evidence/benchmark-cpu" --reps 3 --ms 2200 --warm-ms 800
python "$P/scripts/report_frames.py" "$P/evidence/benchmark-cpu/raw.json" "$P/evidence/benchmark-summary.json"
python "$P/scripts/measure_assets.py" "$P/evidence/assets.json"
```

WebGL 번들은 Three 0.179.1과 esbuild 0.25.12로 만든 사본을 `runtime`에서 읽는다. WebGL 비교 코드를 수정했다면 다음 명령으로 번들을 갱신한다.

```bash
P=experiments/party-3d
npm install --prefix /tmp/honro-party-tools --cache /tmp/honro-party-npm --ignore-scripts --no-fund --no-audit three@0.179.1 @esbuild/linux-x64@0.25.12
NODE_PATH=/tmp/honro-party-tools/node_modules /tmp/honro-party-tools/node_modules/@esbuild/linux-x64/bin/esbuild "$P/web/party-models.mjs" --bundle --format=esm --minify --legal-comments=inline --outfile="$P/runtime/party-models.mjs"
```

원본 승인 시트와 초상화는 혼로 자산이다. HM08 데이터는 CC0 1.0, Three는 MIT다. [CC0 출처](/workspace/honro/experiments/party-3d/inputs/source.json) · [Three 라이선스](/workspace/honro/experiments/party-3d/runtime/THREE-LICENSE.txt)
