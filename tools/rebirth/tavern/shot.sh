#!/bin/sh
# shot.sh out.jpg [cams] [light] [glb] : tavern on its stage ground, engine leaf shader, kept props as neighbours (dev helper)
D=${REBIRTH_SRC:-/home/user/rebirth-src}; H=$(dirname "$0"); O=${1:-$D/work/tavern/a.jpg}
C1=-27.5/-.06/65.2/-20.25/-2.1/58.65/41
PROXY=${PROXY-$D/work/tavern/r/proxy.glb}
node "$H/view.cjs" "$O" "${4:-$H/../../../topview/assets/rebirth/tavern/tavern_set.glb}" $D/stage1/ground_tavern.glb $PROXY --combine --size ${SIZE:-1280x720} --light ${3:-dusk} --cam ${2:-$C1} --fires -22.1/-2.4/60.7/14,-22.453/-1.435/57.938/5,-21.143/-1.455/58.707/5,-19.299/-1.939/58.295/5
