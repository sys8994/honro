#!/bin/bash
# every final picture, in the order they are needed
cd /home/user/human; B=/home/user/bvenv/bin/python; echo -10 > /proc/self/autogroup
for j in B1 A1 A2 B3 B4 B2 B5 B6; do echo "== $j $(date +%T)"; $B src/seolo.py work/$j.json 2>&1 | grep -E "Error|Traceback|Saved"; done
echo "== S1 $(date +%T)"; $B src/seolo.py work/S1.json 2>&1 | grep -E "Error|Traceback|Saved"; echo "ALLFINAL $(date +%T)"
