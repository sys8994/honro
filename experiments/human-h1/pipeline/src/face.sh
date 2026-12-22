#!/bin/bash
# face.sh fit refined tag size views...  : head file, calm expression, skin set, face hair
set -e; cd /home/user/human; P=tv/bin/python; f=$1; r=$2; t=$3; s=$4; shift 4; export OMP_NUM_THREADS=${T:-3}
$P src/pack.py $r work/final/head_$t.npz; $P src/expr.py work/final/head_$t.npz work/final/head_$t.npz ${LID:-1.0} ${BROW:-.7}
$P src/neck.py work/final/head_$t.npz work/final/head_$t.npz ${NECK:-1.15}
$P src/skintex.py $f $r work/tex/$t 1536 "$@" 2>&1 | grep -v WARN
$P src/skinfin.py work/final/head_$t.npz work/tex/$t work/tex/${t}F $s ${HS:-work/final/h/hair_scalp.npz} 2>&1 | grep -v WARN
$P src/facehair.py work/final/head_$t.npz work/final/face_$t.npz work/tex/$t.png | cut -c1-160
