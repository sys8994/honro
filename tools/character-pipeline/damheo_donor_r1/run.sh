#!/bin/bash
# 담허 donor R1 재현. 사전 준비: DONOR_DIR 에 east-asian-man-head.glb (SHA-256 deb11733…6341)
# usage: HONRO_REPO=$(pwd) DONOR_DIR=/tmp/donor SCRATCH=/tmp/damheo-donor bash tools/character-pipeline/damheo_donor_r1/run.sh
set -e
P=$(dirname "$0"); : "${SCRATCH:=/tmp/damheo-donor}"; mkdir -p "$SCRATCH"
export SCRATCH HONRO_REPO DONOR_DIR
python3 -I "$P/donor_probe.py"                       # donor textures -> DONOR_DIR/tex_*.png
python3 -I "$P/build_head.py" -- "$SCRATCH/damheo_A.blend"
python3 -I "$P/shape_face.py" -- "$SCRATCH/damheo_A.blend" "$SCRATCH/damheo_B.blend"
python3 -I "$P/extract_uv.py" -- "$SCRATCH/damheo_B.blend" "$SCRATCH/damheo_C1.blend"
python3 -I "$P/paint_aged.py" 2048
python3 -I "$P/apply_mat.py" -- "$SCRATCH/damheo_C1.blend" "$SCRATCH/damheo_C0.blend"
python3 -I "$P/hair_pieces.py" -- "$SCRATCH/damheo_C0.blend" "$SCRATCH/damheo_C.blend"
python3 -I "$P/export_candidate.py" -- "$SCRATCH/damheo_C.blend" "$SCRATCH/damheo-donor-r1.glb"
