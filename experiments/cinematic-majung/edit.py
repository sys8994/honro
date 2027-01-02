#!/usr/bin/env python3
"""컷을 잇고 글자와 소리를 얹는다.   python3 edit.py FRAMES_DIR MIX.wav OUT.mp4 FONT_DIR(font.py)"""
import json,os,subprocess,sys
from PIL import Image,ImageDraw,ImageFont,ImageFilter
D,MIX,OUT,FONT=sys.argv[1:5];T=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'timeline.json')))
fps=T['fps'];N=round(T['total']*fps);W,H,PH=1920,1080,804;TOP=(H-PH)//2
def soft(t,a,b):
    k=min(1,max(0,(t-a)/(b-a)));return k*k*(3-2*k)
WHERE=json.load(open(FONT+'/where.json'));cache={}
def face(c,size,weight):
    k=(WHERE[c],size)
    if k not in cache:
        f=cache[k]=ImageFont.truetype(f'{FONT}/{WHERE[c]}',size)
        try:f.set_variation_by_axes([weight])
        except OSError:pass
    return cache[k]
def text(s,size,track,weight):
    w=sum(face(c,size,weight).getlength(c)+track for c in s)-track;m=Image.new('L',(int(w)+80,size*2),0);d=ImageDraw.Draw(m);x=40
    for c in s:f=face(c,size,weight);d.text((x,size*1.35),c,255,font=f,anchor='ls');x+=f.getlength(c)+track
    return m
words=[(a,b,text(s,34,3,400)) for a,b,s in T['words']]
title=text('혼로',150,64,500)
def lay(img,mask,y,alpha,color=(238,230,214),glow=0):
    x=(W-mask.width)//2
    if glow:
        g=Image.new('L',(mask.width+200,mask.height+200),0);g.paste(mask,(100,100));g=g.filter(ImageFilter.GaussianBlur(26)).point(lambda v:int(min(255,v*glow)*alpha));img.paste((255,150,70),(x-100,y-100),g)
    else:
        s=mask.filter(ImageFilter.GaussianBlur(5)).point(lambda v:int(min(255,v*1.6)*alpha*.7));img.paste((0,0,0),(x,y),s)
    img.paste(color,(x,y),mask.point(lambda v:int(v*alpha)))
enc=subprocess.Popen(['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(fps),'-i','-','-i',MIX,'-map','0:v','-map','1:a',
 '-vf','noise=alls=2:allf=t,format=yuv420p','-c:v','libx264','-preset','medium','-crf','18','-maxrate','11M','-bufsize','22M','-profile:v','high','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','256k','-t',str(T['total']),'-movflags','+faststart','-metadata','title=마중 — 혼로',OUT],stdin=subprocess.PIPE)
cuts=[(id,round(a*fps),round((a+n)*fps)) for id,a,n in T['shots']]
for i in range(N):
    t=i/fps;img=Image.new('RGB',(W,H));hit=next(((id,i-a) for id,a,b in cuts if a<=i<b),None)
    if hit:
        id,k=hit;p=f'{D}/{id}/{k:04d}.jpg'
        while not os.path.exists(p) and k>0:k-=1;p=f'{D}/{id}/{k:04d}.jpg';print('빈 프레임',id,hit[1])
        img.paste(Image.open(p),(0,TOP))
    for a,b,m in words:
        v=soft(t,a,a+.7)*(1-soft(t,b-.6,b))
        if v>0:lay(img,m,TOP+PH+(TOP-m.height)//2,v)
    v=soft(t,96.3,98.0)*(1-soft(t,100.6,101.7))
    if v>0:lay(img,title,(H-title.height)//2,v,glow=.8)
    enc.stdin.write(img.tobytes())
enc.stdin.close();sys.exit(enc.wait())
