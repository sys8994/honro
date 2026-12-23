#!/bin/bash
# Seolo's game model from the preserved sources, in a folder of its own.
#   PY=<python> BPY=<python with bpy> HONRO_GLTF_TOOLS=<folder with node_modules> ./rebuild.sh <empty work folder> [out.glb]
# Reads: the H04 source and the R2 model from this repository's history, source/strands.npz, GNM Head v4 (fetched, checksum pinned).
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd); repo=$(git -C "$here" rev-parse --show-toplevel); b=$here/build
w=${1:?give an empty work folder}; mkdir -p "$w"; w=$(cd "$w" && pwd); [ -z "$(ls -A "$w")" ] || { echo "$w is not empty"; exit 1; }
out=${2:-$w/seolo-human.glb}; PY=${PY:-python3}; BPY=${BPY:-$PY}
H1=a1373a82ad6991743b8e3eca3e43012264b8616e; R2=c00a7f36bf5e179e537b2cd8b67eaf0ac67d6c26
GNM=https://huggingface.co/google/gnm-v4/resolve/8d61589a34a9d2edbaf29a36bf280421f3aab632
SUM=89bfb586614cf9baf7afbbe552877d6e96ea9d1877117fb8d01ebca0b0a2fc44

step() { echo "[$(date +%T)] $*"; }
step "sources"
git -C "$repo" cat-file -e "$H1" 2>/dev/null || git -C "$repo" fetch origin experiment/human-h1-20261222
mkdir -p "$w"/{h04,face,skin,game,gnm/v4_0}
for f in head_fin.npz face_fin.npz tex/seolo_albedo.png tex/seolo_bump.png tex/seolo_rough.png tex/seolo_eye.png; do
  git -C "$repo" show "$H1:experiments/human-h1/source/$f" > "$w/h04/$(basename "$f")"; done
git -C "$repo" show "$R2:topview/assets/rebirth/characters/seolo-rebirth.glb" > "$w/r2.packed.glb"
if [ -n "${HONRO_GNM:-}" ]; then cp "$HONRO_GNM/v4_0/gnm_head.npz" "$w/gnm/v4_0/"; else curl -fsSL "$GNM/v4_0/gnm_head.npz" -o "$w/gnm/v4_0/gnm_head.npz"; fi
echo "$SUM  $w/gnm/v4_0/gnm_head.npz" | sha256sum -c --quiet
export HONRO_GNM=$w/gnm
node "$repo/tools/human/unpack.mjs" "$w/r2.packed.glb" "$w/r2.glb"
"$PY" "$b/strands.py" unpack "$here/source/strands.npz" "$w/hair.npz"
step "face: expression, lids, tear ducts, lashes"; "$PY" "$b/face.py" "$w/h04" "$w/face"
step "skin, eyes"
"$PY" "$b/skin.py" "$w/h04" "$w/face/head.npz" "$w/face/hairs.npz" "$w/skin" "$w/hair.npz"
"$PY" "$b/iris.py" "$w/h04/seolo_eye.png" "$w/game/iris.png"
step "game head and hair"
"$PY" "$b/head.py" "$w/face" "$w/r2.glb" "$w/game"
"$PY" "$b/hair.py" "$w/hair.npz" "$w/face" "$w/game"
"$PY" "$b/bake.py" "$w/face/head.npz" "$w/game/head_game.npz" "$w/skin"
step "assemble, pack"
"$BPY" "$b/assemble.py" "$w/r2.glb" "$w/game" "$w/skin" "$w/seolo-human.plain.glb"
node "$repo/tools/human/pack.mjs" "$w/seolo-human.plain.glb" "$out"
step "done"; sha256sum "$out" "$repo/topview/assets/rebirth/characters/seolo-human.glb"
