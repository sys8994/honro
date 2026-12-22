#!/bin/bash
# renders -> page/ (JPEG), turntable.mp4, board.jpg, viewer/
cd /home/user/human; G=page/img
tv/bin/python - <<'P'
import cv2,glob,os,numpy as np
W='/home/user/human/work/';G='/home/user/human/page/img/'
def put(a,b,wmax,q=90):
    if not os.path.exists(W+a): print('missing',a);return
    i=cv2.imread(W+a);h,w=i.shape[:2]
    if w>wmax: i=cv2.resize(i,(wmax,round(h*wmax/w)),interpolation=cv2.INTER_AREA)
    cv2.imwrite(G+b,i,[1,q,2,1,3,1])
for X in ('H00','H01','H01U','H01N','H02','H03','H04'):
    for v in ('front','q45r','sider'):
        if X!='H03': put(f'cmp/{X}_studio_{v}.jpg',f'cmp/{X}_studio_{v}.jpg',800)
        put(f'cmp/{X}n_clay_{v}.jpg',f'cmp/{X}_clay_{v}.jpg',800)
    if X!='H03':
        for m in ('tavern','forest'): put(f'cmp/{X}_{m}_q45r.jpg',f'cmp/{X}_{m}_q45r.jpg',800)
put('cmp/art.jpg','cmp/art.jpg',1000,92)
for a,b in (('big/a_studio_art.jpg','art'),('big/c_studio_front.jpg','close'),('big/e_studio_-22_3.jpg','eyes'),('big/t_tavern_20_-2.jpg','tavern'),('big/f_forest_-30_4.jpg','forest'),('big/a_studio_q45.jpg','q45'),('big/a_studio_side.jpg','side'),('big/a_studio_back.jpg','back'),('big/a_studio_up.jpg','up'),('big/a_studio_down.jpg','down')): put(a,f'final/{b}.jpg',1600,91)
put('spin/f_000.jpg','final/turn_poster.jpg',720)
P
if [ -f work/spin/f_071.jpg ]; then ffmpeg -y -loglevel error -framerate 18 -i work/spin/f_%03d.jpg -vf format=yuv420p -c:v libx264 -crf 17 -preset slow -movflags +faststart page/turntable.mp4; fi
rm -rf page/viewer; cp -r work/viewer/dist page/viewer
node src/board.mjs page/board.jpg && tv/bin/python -c "import cv2;a=cv2.imread('page/board.jpg');print('board',a.shape)"
du -sh page; find page -type f | wc -l
