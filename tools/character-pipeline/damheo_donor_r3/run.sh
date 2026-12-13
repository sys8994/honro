#!/bin/bash
# Damheo donor R3 — full rebuild: donor graft -> skin/hair maps -> top-knot, strands, beard -> staff hold -> GLB
# needs: python3 with `pip install bpy numpy pillow`; the CC0 donor GLB (see art/characters3d/damheo/donor-r3/README.ko.md)
#   HONRO_REPO  repo root (default: three levels above this folder)
#   DONOR_DIR   folder holding european-man-head.glb
#   SCRATCH     work folder for intermediate files and the output GLB
set -e
HERE="$(cd "$(dirname "$0")" && pwd)"
export HONRO_REPO="${HONRO_REPO:-$(cd "$HERE/../../.." && pwd)}"
export DONOR_DIR="${DONOR_DIR:-$HONRO_REPO/art/characters3d/damheo}" SCRATCH="${SCRATCH:-/tmp/damheo-donor-r3}"
mkdir -p "$SCRATCH"
python3 -I "$HERE/build.py"
python3 -I "$HERE/paint.py" 2048
python3 -I "$HERE/finish.py"
python3 -I "$HERE/staff_fix.py" -- "$SCRATCH/s3.blend" "$SCRATCH/s4.blend"
python3 -I "$HERE/export.py" -- "$SCRATCH/s4.blend" "$SCRATCH/damheo-donor-r3.glb"
