#!/bin/bash
set -euo pipefail
g++ -O3 -std=c++17 pilot/grade.cpp -o grade
logo=(web/graphics/title-hanja.*.webp)
ffmpeg -v error -y -framerate 24 -i frames/%05d.jpg -threads 3 -pix_fmt rgb24 -f rawvideo - | ./grade | \
ffmpeg -hide_banner -loglevel error -y -f rawvideo -pix_fmt rgb24 -s 864x360 -r 24 -i - -i mix.wav -loop 1 -framerate 24 -i "${logo[0]}" -filter_complex "
[0:v]format=yuv444p,fade=in:d=1.65,fade=out:st=74.35:d=1.65,drawtext=fontfile=/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc:text='제 손 잡으십시오.':fontcolor=0xfff6e8:fontsize=19:shadowcolor=black@0.85:shadowx=1:shadowy=2:bordercolor=black@0.38:borderw=1.2:x=(w-tw)/2:y=h-47:alpha='clip((t-68.93)*3,0,1)*clip((71.75-t)*3,0,1)',tpad=stop_mode=clone:stop_duration=6[base];
[2:v]scale=275:-1,format=rgba[title];
[base][title]overlay=(W-w)/2:(H-h)/2-13:enable='gte(t,76)',drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf:text='H  O  N  R  O':fontcolor=0xcba673:fontsize=15:x=(w-tw)/2:y=249:enable='gte(t,76)',fade=in:st=76:d=1.16:enable='gte(t,76)',fade=out:st=80.5:d=1.5,format=yuv420p[out]" -map '[out]' -map 1:a -t 82 -c:v libx264 -threads 4 -preset veryfast -crf 17 -c:a aac -b:a 192k -movflags +faststart HONRO_Before_the_Bell.mp4
