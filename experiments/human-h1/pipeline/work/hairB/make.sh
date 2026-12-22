#!/bin/bash
# make.sh [head.npz] : hair.npz (density 1), hair_mid.npz (.3), hair_low.npz (.2), then the penetration report check.txt. cloth.npz comes from clothexp.py
cd "$(dirname "$0")"; P=/home/user/human/tv/bin/python; H=${1:-../final/head_fin.npz}
for a in "hair 1" "hair_mid .3" "hair_low .2"; do set -- $a; nice -n 8 $P groom.py $H $1.npz $2 | tail -1; done
for h in hair hair_mid hair_low; do echo "== $h"; nice -n 8 $P check.py $H $h.npz cloth.npz; done | tee check.txt
