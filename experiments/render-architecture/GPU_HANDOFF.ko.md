# 연목 실시간 3D Windows GPU 인계

이 브랜치의 부모는 `e969d690e855e60b88c86e93ef8c43d0be8c36bd`다. Cloud의 실제 연목에서 24인 동시 조깅을 재측정했을 때 SwiftShader 스키닝의 변경 경로는 캐릭터당 새 포즈 6.85Hz, GPU 스키닝 비교 경로는 4.15Hz였다. 물리 GPU 수치는 이 체크아웃으로 별도 측정한다. [수치와 조건](REPORT.ko.md)

## Windows에서 측정

저장소 루트에서 PowerShell로 실행한다. Python 3와 Playwright의 Chromium을 사용한다. 이 브랜치에는 측정 당시 번들, 게임 진입 파일과 네 GLB가 들어 있다.

```powershell
py -m pip install -r requirements-dev.txt
py -m playwright install chromium
py experiments/render-architecture/scripts/bench.py "$env:TEMP/honro-gpu-24" --gpu default --paths A B C --counts 24 --reps 3
py experiments/render-architecture/scripts/bench.py "$env:TEMP/honro-gpu-scale" --gpu default --paths C --counts 0 1 4 12 24 48 --reps 3
```

`raw.json`에서 `device`와 각 결과의 `raw.last.device.renderer`를 읽어 물리 GPU를 확인한다. SwiftShader가 보이면 소프트웨어 측정으로 기록한다. A는 화면으로 직접 제출한 렌더, B는 배우 워커와 합성기, C는 전체 연목을 측정한다. 화면 FPS, 배우별 새 포즈 Hz, 새 포즈 표시 지연을 함께 남긴다. [지표와 실험 설명](README.ko.md)

## 바이트 검증

Cloud의 기존 `honro-yeonmok-3d.zip`을 읽어 항목 837개를 별도 체크아웃의 대응 파일과 바이트 단위로 비교했다. 전부 일치했다. 번들과 네 GLB를 그대로 복사했으며 이 인계에서 사용한 SHA-256은 아래와 같다. 렌더러 작성 소스와 벤치마크는 원본 작업 트리에서 가져왔다.

| 항목 | SHA-256 |
|---|---|
| `honro-yeonmok-3d.zip` | `94b21a372ac950af417b61b727ac03643532f9c2bec50f9ac118719749b42812` |
| `topview/characters/renderer.mjs` | `b1824f8186d4d88bf35965757a0feb257e971052d694ed2c3849c1536b9336bb` |
| `topview/characters/worker.mjs` | `fd98212af788d971de2a199ff739f4bc5a1d1c6847c9deef6aaf77ae47421210` |
| `topview/characters/mailbox.mjs` | `51bc78b5697bcf744d86b4d7a08c99220a81680242c841aa5adc07824c761bfe` |
| `topview/src/character-runtime.mjs` | `cf38a6c709429ca331a775545a8d4d2deb6f2ef3811e49ffd6ce4ab005821160` |
| `topview/assets/characters3d/manifest.json` | `0a917d60728d7d3a6cd8622b94447557f95889334dca7aae8e20560888bdf422` |

네 GLB의 해시는 [공급 파일 해시](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/render-architecture/evidence/models.sha256)와 [최종 캐릭터 출처](../character-refinement/final.json) 양쪽과 일치한다. Blender 원본, 과거 모델과 `replay_historical.py` 입력, 기존 보고서에서 연결한 원자료·시각 증거·영상 및 ZIP은 Cloud에 보존한다. 벤치마크의 실행 입력은 브랜치에 포함된 현재 네 GLB와 기준 커밋의 연목 자료다.
