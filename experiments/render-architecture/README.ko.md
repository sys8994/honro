# 연목 실시간 3D 아키텍처 재현

저장소 루트에서 Node.js, Python 3, Chromium, Playwright, Pillow를 사용한다. `--gpu default`로 브라우저 기본 장치에 접근한다. 원자료의 WebGL renderer 문자열로 물리 GPU 노출을 확인한다. `--gpu swift`는 이전 측정처럼 SwiftShader를 지정하고 가속 2D Canvas와 GPU 합성을 끈다.

```sh
npm --prefix topview/characters ci
npm --prefix topview/characters run build

python experiments/render-architecture/scripts/bench.py /tmp/honro-ab \
  --gpu swift --paths A B C A-cpu B-cpu C-cpu --counts 24 --reps 3
python experiments/render-architecture/scripts/bench.py /tmp/honro-scale \
  --gpu swift --paths C C-cpu --counts 0 1 4 12 24 48 --reps 3
python experiments/render-architecture/scripts/bench.py /tmp/honro-workloads \
  --gpu swift --paths A B C C-cpu --counts 24 --scenarios static mixed single --reps 2
python experiments/render-architecture/scripts/bench.py /tmp/honro-gpu \
  --gpu default --paths A B C --counts 0 1 4 12 24 48 --reps 3
```

- A는 한 공유 Scene의 직접 월드 렌더링이다. 지면과 접지 그림자는 제외한다. 화면에 전달할 수 있는 새 포즈를 비차단 GL fence로 관찰한다. 디스플레이의 스캔아웃 시점은 얻을 수 없다.
- B는 같은 모델과 조명을 실제 워커 아틀라스에서 그려 기존 Canvas2D 배우 합성을 실행한다. C는 실제 연목을 열고 동일 시험 배우를 연목의 지형·몬스터·HUD·게임 로직 위에 배치한다.
- `walk`는 전원 조깅, `static`은 조깅 한 자세를 고정, `mixed`는 대기·조깅·캐릭터별 행동을 배치한다. `single`은 3D 몬스터 파일이 있는 이후 같은 몬스터 시험으로 확장할 수 있다. 이번 측정에서는 설오 한 모델을 반복한다.
- `raw.json`은 Chromium 시작 옵션, 장치, 반복별 원자료와 요약을 담는다. CPU 제출과 타임 쿼리는 별도 필드다. 프레임 간격은 화면 rAF에서, 포즈 처리량은 출력의 개체별 고유 stamp에서 얻는다. `poseAgeMs`는 새 포즈의 샘플 시점부터 최초 표시까지다. `displayAgeP95`는 재표시까지 포함한 모든 관측의 나이다. `phaseGap`은 같은 동작 이름일 때 현재 요청과 표시 포즈의 위상 차이다.
- `--gpu default` 결과에서 WebGL이 없으면 그 원인을 기록한다. 기존 `balanced`는 GPU 스키닝 비교 기준, `cpu-test`는 CPU 스키닝 강제 비교, `adaptive`는 장치 판별을 입증하는 진단 모드다. URL에 쿼리가 없는 실행에서 장치에 맞게 자동 선택한다.

```sh
python experiments/character-performance/scripts/visual_check.py /tmp/honro-visual \
  --paths balanced adaptive
python experiments/character-performance/scripts/verify_play.py /tmp/honro-before \
  --counts 24 48 --path balanced
python experiments/character-performance/scripts/verify_play.py /tmp/honro-after \
  --counts 24 48 --path adaptive

npm run build
python topview/tools/package.py /tmp/honro-runtime
python experiments/character-performance/scripts/verify_pack.py \
  /tmp/honro-runtime /tmp/honro-package-check --path adaptive
```

시각 도구는 동일 자세의 A/B를 섞는다. `private.json`을 제외한 보드와 원본 캡처를 독립 검수자에게 전달한다. 실제 플레이 도구는 원래 설오를 조작해 이동하고 A01을 발사한다. 24인·48인에서는 같은 네 모델을 추가 배치하며 실제 2D 몬스터를 남긴다. 나머지 동시 이동에는 테스트 보조 입력이 쓰이고, 피격·사망은 지정 배우에 상태를 주어 검증한다. 이벤트와 실제 표시의 시간은 `run.json`에서 확인한다.

[진행 기록](PLAN.ko.md) · [이전 기준](../character-performance/REPORT.ko.md)

발사 우선 처리 후보를 복원해 비교할 때는 별도 작업 사본에서 [실험 패치](evidence/action-priority.patch)를 적용하고 렌더러를 다시 빌드한다. 같은 플레이 명령의 경로에는 `cpu-priority`, 반복에는 `--reps 2`를 지정한다. 배포 빌드는 반복에서 선택한 CPU 스키닝 경로를 사용한다.
