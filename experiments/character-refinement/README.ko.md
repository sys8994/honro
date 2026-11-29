# 혼로 캐릭터 자가개선 실험

기존 3D 제작 SOP에서 내보낸 네 인물의 다음 교정 단계다. 기준 `e969d690`, 원본·승인 원화는 `baseline.json`, 진행 상태와 선택된 모델은 `PROGRESS.ko.md`에 있다. 독립 평가의 A/B 패킷은 제작 기록과 분리한다. 게임은 연목 1막의 정상 타이틀 진입, 카메라, 지형, 가림, 그림자를 사용한다. 네 인물이 동시에 나오는 장면은 같은 월드 스케일의 검수 배치다. [자가개선 스킬](../../.agents/skills/honro-character-refinement/SKILL.md) · [모션 및 기예 범위](MOTION.ko.md)

## 모델, 렌더, 익명 검수

작업 원본은 `model/baseline`과 각 후보 폴더에 보존한다. 필요한 변경 하나만 다시 적용할 수 있다. 턱·헤어 외피, 옷단, 장비·손, 조깅, 전투·피격·넘어짐, 플레이 배율의 외곽, 넘어질 때의 지지 자세를 별도 교정했다. 아래 명령은 저장소 루트에서 실행한다. 검토해 둔 버전과 같은 조명·카메라에서 비교하고, A/B 출처 키는 독립 검수자가 열어 보지 않는 곳에 둔다.

```bash
P=experiments/character-refinement
blender -b "$P/model/baseline/damheo.blend" -t 2 --python-exit-code 1 -P "$P/scripts/refine.py" -- damheo "$P/model/replay/damheo.blend" primary-shape
blender -b "$P/model/replay/damheo.blend" -t 2 --python-exit-code 1 -P "$P/scripts/visual.py" -- "$P/evidence/replay/damheo" --directions 0 2 4 7
python "$P/scripts/packets.py" damheo "$P/evidence/baseline/damheo" "$P/evidence/replay/damheo" /tmp/honro-blind/damheo "$P/evidence/replay/key.json"
blender -b "$P/model/replay/damheo.blend" -t 2 --python-exit-code 1 -P "$P/scripts/rig_audit.py" -- "$P/evidence/replay/damheo/rig.json"
```

`visual.py --suite motion`은 동일 규격의 시간순 PNG를 만든다. `rig_audit.py`는 48Hz로 위치, 지지발과 쥔 장비를 샘플링한다. 바닥 검사는 발바닥의 강체 바인딩과 사망 중 어깨·머리 근사를 사용한다. 천과 주위 오브젝트의 삼각형 충돌까지 보장하는 지표는 아니다. `packets.py --native … --movies …`로 실제 게임 캡처와 동영상의 시간순 표본을 같은 A/B 순서로 넣는다.

## 실제 연목 검수

Blender 4.3.2, Python Pillow·Playwright, Chromium, FFmpeg를 사용했다. Three 0.179.1을 사용한 캐릭터 합성 모듈을 실험 런타임에 넣었다. 기존 `party-3d-live`에서 쓰던 카메라 위치 계산과 배우 합성 모듈을 재사용한다. 이 실험은 아트 바이블대로 캐릭터 미술을 30°로 고정하고 해당 값을 기준·후보에 같이 적용한다.

```bash
P=experiments/character-refinement
python "$P/scripts/install.py"
python "$P/scripts/stage_evidence.py" "$P/evidence/replay-stage" baselinefull final --bearings 0 1 2 3 4 5 6 7 --far
python "$P/scripts/stage_evidence.py" "$P/evidence/replay-walk" baselinefull final --gallery party --clips Walk --bearings 6 --move --fixed-video
python "$P/scripts/stage_matrix.py" "$P/evidence/replay-motions" final
python "$P/scripts/native_trace.py" "$P/evidence/replay-input" final
```

게임의 일반 방향키와 발사 버튼을 눌러 기록한다. `native_trace.py`가 실제 이동속도, 애니메이션, 투사체와 시각을 같이 남긴다. 다른 세 모델은 `stage_evidence.py --gallery damheo --clips Walk Skill Plant`처럼 실제 연목에서 출전 조건과 분리한 모션 검수를 한다. `--fixed-video`는 소프트웨어 GPU에서 실시간 캡처가 놓치는 구간을 확인할 수 있도록 연목 캔버스의 동작을 20Hz의 균일한 시간에서 렌더링한다. 입력에서 생성되는 게임 이벤트는 `native_trace.py`로 확인한다. 등록 모션과 이벤트 연결의 검증 차이는 [등록 목록](MOTION.ko.md)과 [보고서](REPORT.ko.md)에 기록한다.

새로 내보낼 때 `scripts/export.py`에 `.blend`를 열어 `.glb` 경로를 넘긴다. 출력 옆의 `.json`에서 모델 SHA와 사용한 액션을 대조한다. `native` 검수 각도를 바꾸려면 기준·후보 캡처를 함께 생성한다. [이전 3D 실험과 런타임 빌드](../party-3d-live/README.ko.md)
