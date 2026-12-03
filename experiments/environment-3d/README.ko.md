# 연목 3D 환경 PoC

사당 주변의 절벽과 상류, 목교, 바위, 소나무를 같은 미터 좌표와 카메라에서 살펴보는 독립 실험입니다. [결과 보고서](REPORT.ko.md) · [제작 SOP](SOP.ko.md)

## 데모

저장소 루트에서 실행합니다. Node와 Python 3가 필요합니다.

```bash
npm --prefix experiments/environment-3d ci
python3 -m http.server 8000 --bind 127.0.0.1
```

로컬 서버의 `/experiments/environment-3d/`를 여세요. **실시간 3D**는 WebGL 2를 사용합니다. 기존 탑뷰 이미지를 같은 접점에 다시 배치한 **기존 2D**, 같은 Blender 모델의 Cycles 렌더인 **3D 베이크**를 전환할 수 있습니다. 휠과 기본/먼 버튼으로 축척을 바꾸고, 드래그와 방향키로 시점을 이동합니다. 실시간 3D에서 30°씩 회전하며 물길, 목교와 수관의 깊이 관계를 살펴볼 수 있습니다.

## 재현

Blender 4.3.2와 Pillow가 필요합니다. 이 저장소의 탑뷰 Python 의존성도 설치할 수 있습니다.

```bash
python3 -m venv _local/environment-3d/venv
_local/environment-3d/venv/bin/python -m pip install -r topview/tools/requirements.txt
export PYTHON="$PWD/_local/environment-3d/venv/bin/python"
experiments/environment-3d/scripts/rebuild.sh
```

`models/`의 Blender 원본과 `assets/runtime/`의 GLB, `assets/textures/`의 PNG가 해당 생성기의 결과입니다. 모델은 Blender에서 열어 파트·재질을 편집할 수 있습니다. `seolo.glb`는 인계 커밋의 자산이며 재생성 대상에서 제외됩니다. [자산 지문과 삼각형 수](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/environment-3d/evidence/asset-inventory.json)

편집 모델을 담은 화면을 Blender Cycles로 재현하려면 다음을 실행합니다.

```bash
blender -b -t 2 --factory-startup --python-exit-code 1 \
  -P experiments/environment-3d/scripts/generate.py -- scene \
  --character --zoom 1.19 --image-scale 1.43 --samples 24 --out _local/environment-3d/bake
"$PYTHON" - <<'PY'
from PIL import Image
im = Image.open("_local/environment-3d/bake/evidence/renders/scene-1.19x.png")
im.convert("RGB").save("experiments/environment-3d/evidence/baked-far.webp", quality=89)
PY
```

Chromium과 Playwright로 로드, 팬, 회전, 줌, A/B/C 전환과 프레임 시간 측정을 실행합니다.

```bash
"$PYTHON" experiments/environment-3d/scripts/check_demo.py --out _local/environment-3d/demo-check
"$PYTHON" experiments/environment-3d/scripts/check_demo.py --out _local/environment-3d/performance --performance
```
