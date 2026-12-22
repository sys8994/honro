#!/bin/bash
# rebuild.sh HEAD.npz ALBEDO.png ROUGH.png BUMP.png EYE.png HAIR.npz HAIR_LOW.npz FACE.npz CLOTH.blend|none [OUT=dist]
# Regenerates every data file of the viewer from the numeric sources. Environment: QUALITY=1 RES=1024 COUNT=48000 PHONE=13000 STEP=1 (2 strands, 3 bake, 4 pack: start later when only later stages changed)
set -e
R=/home/user/human; V=$(cd "$(dirname "$0")" && pwd); B="nice -n 8 /home/user/bvenv/bin/python"; P="nice -n 8 $R/tv/bin/python"
a=(); for f in "${@:1:9}"; do [ "$f" = none ] && a+=(none) || a+=("$(realpath "$f")"); done; OUT=$(realpath -m "${10:-$V/dist}"); S=${STEP:-1}; C=$V/cache; mkdir -p "$C" "$OUT/data"; cd "$V"
# the sources may be rewritten while this runs: work on a snapshot
if [ "$S" -le 3 ]; then for i in 5 6 7; do cp "${a[$i]}" "$C/src_$i.npz"; a[$i]=$C/src_$i.npz; done; fi
if [ "$S" -le 1 ]; then
  cl=none; if [ "${a[8]}" != none ]; then cp "${a[8]}" "$C/cloth_src.blend"; cl=$C/cloth_src.blend; fi                # read-only copy, the original is never opened
  $B tools/export_rig.py "$C" 2>/dev/null | tail -1; $B tools/export_blender.py --head "${a[0]}" --cloth "$cl" --out "$C" 2>/dev/null
fi
[ "$S" -le 2 ] && $P tools/strands.py --hair "${a[5]}" --hair-low "${a[6]}" --face "${a[7]}" --out "$C/strands.npz" --count "${COUNT:-48000}"
[ "$S" -le 3 ] && $P tools/bake.py --cache "$C" --albedo "${a[1]}" --hair "${a[6]}" --strands "$C/strands.npz" --face "${a[7]}" --res "${RES:-1024}" --quality "${QUALITY:-1}"
$P tools/pack.py --cache "$C" --albedo "${a[1]}" --rough "${a[2]}" --bump "${a[3]}" --eye "${a[4]}" --weave-green "$R/work/clothA/tex/green_h.png" --weave-white "$R/work/clothA/tex/white_h.png" --out "$OUT/data" --phone "${PHONE:-13000}"; rm -f "$C"/src_?.npz
OUT="$OUT" node build.mjs
