#!/bin/bash
# tools/rebirth/pack-assets.sh <folder with node_modules> <folder for the unpacked originals>
# Replaces the built GLBs in topview/assets/rebirth with their delivery pack and
# keeps the unpacked builds aside. Files that are already packed are left alone.
set -e
deps=$1; keep=$2; root=$(cd "$(dirname "$0")/../.." && pwd); assets=$root/topview/assets/rebirth
cd "$assets"
find . -name '*.glb' | sort | xargs -P 2 -I{} bash -c '
  f={}; if head -c 400000 "$f" | grep -aq EXT_meshopt_compression; then echo "$f packed"; exit; fi
  mkdir -p "$1/$(dirname "$f")"; cp "$f" "$1/$f"; node "$2/tools/rebirth/pack-glb.mjs" "$3" "$1/$f" "$f.tmp" | grep "→"; mv "$f.tmp" "$f"' _ "$keep" "$root" "$deps"
