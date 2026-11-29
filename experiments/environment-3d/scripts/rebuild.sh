#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."
poc_python="${PYTHON:-python3}"
poc_threads="${HONRO_3D_THREADS:-2}"
poc_log="${HONRO_3D_LOG:-../../_local/environment-3d/rebuild}"
mkdir -p "$poc_log"
for asset in ground cliff river pine rock shrine bridge; do
  blender -b -t "$poc_threads" --factory-startup --python-exit-code 1 -P scripts/generate.py -- "$asset" --export-only >"$poc_log/$asset.log"
  sed -n '/^ENV3D_METRICS /p' "$poc_log/$asset.log"
done
blender -b -t 1 --factory-startup --python-exit-code 1 --python-expr '
import json, sys
from pathlib import Path
sys.path.insert(0, str(Path("scripts").resolve()))
from architecture import write_architecture_texture
from terrain import RIVER_SECTIONS
Path("river-sections.json").write_text(json.dumps(RIVER_SECTIONS, indent=2) + "\n")
write_architecture_texture(Path("assets/textures/architecture-atlas.png").resolve())
' >"$poc_log/source-exports.log"
"$poc_python" scripts/inventory.py --loose
