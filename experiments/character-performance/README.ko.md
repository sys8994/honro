# 실행과 재현

탑뷰 정상 진입에서 `topview/src/character-runtime.mjs`가 워커의 실시간 GLB 렌더링을 쓴다. 정식 연목 1장은 설오가 출전한다. 네 최신 GLB, 3D 카메라와 기존 전투 지형을 쓰는 검수 모드는 아래 도구에 있다. 기존 원본은 `experiments/character-refinement/final.json`에 연결돼 있다.

```bash
npm --prefix topview/characters ci
npm --prefix topview/characters run build
npm run build
npm --prefix game run typecheck
node --test topview/tests/*.test.mjs
python topview/tools/package.py /tmp/honro-yeonmok-3d
python -m http.server 3000 --directory /tmp/honro-yeonmok-3d
```

브라우저 일반 입구는 `http://127.0.0.1:3000/`이다. 배포용 정적 묶음은 기존 연목의 일반 타이틀과 메뉴를 포함한다. 작업하는 브라우저에 따라 WebGL 2.0이 필요하다.

```bash
P=experiments/character-performance
python "$P/scripts/benchmark.py" "$P/evidence/replay" --paths copy balanced --counts 0 1 4 12 24 48 --reps 3 --shots
python "$P/scripts/benchmark.py" "$P/evidence/replay-poses" --paths balanced --counts 24 48 --cases idle mixed-action static far offscreen
python "$P/scripts/replay_historical.py" "$P/evidence/replay-150ms"
python "$P/scripts/visual_check.py" "$P/evidence/replay-visual"
python "$P/scripts/verify_play.py" "$P/evidence/replay-play"
python "$P/scripts/verify_pack.py" /tmp/honro-yeonmok-3d "$P/evidence/replay-package"
```

`copy`는 같은 최신 GLB를 쓰는 동기 비교 경로, `balanced`는 실제 탑뷰 기본에 연결된 경로다. `direct`, `bitmap`, `worker`, `compact`, `paced`, `optimized`를 통해 삼각형을 고정하고 변화를 대조할 수 있다. `--gpu default`는 실제 GPU가 있는 기기의 기본 Chromium 경로에 쓴다. `--gpu software`는 SwiftShader를 지정하며, 과거를 재현하는 기본 `historic`은 브라우저의 Canvas2D·합성 가속도 끈다. `raw.json`의 renderer·vendor와 `gpu_compositing`을 함께 확인한다. 실제 기기에서 측정하기 전까지 모바일 에뮬레이션은 UI·입력 검수 자료다.

출처와 가림 규칙은 [연목 아트 바이블](../../game/docs/topview/ART_BIBLE_ACT1.md)에 있다. 최종 [측정과 보존 범위](REPORT.ko.md)와 [계획 및 변경 기록](PLAN.ko.md)을 참고한다.
