#!/bin/bash
# poster.sh : still pictures shown until the 3D data has arrived, taken from the viewer itself
cd "$(dirname "$0")"; node build.mjs >/dev/null
nice -n 8 node tools/shot.mjs cache/p_ 1920x800 wide "ui=0&still=8&dpr=1&light=studio" && nice -n 8 node tools/shot.mjs cache/p_ 560x1100 tall "ui=0&still=8&dpr=1.25&light=studio"
nice -n 8 ../../tv/bin/python -c "
from PIL import Image
for n in ('wide','tall'): Image.open(f'cache/p_{n}.png').convert('RGB').save(f'src/poster_{n}.webp',quality=80,method=6)"
node build.mjs; ls -la dist/poster*
