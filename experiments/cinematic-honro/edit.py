#!/usr/bin/env python3
"""컷을 잇고 제목과 소리를 얹는다.   python3 edit.py FRAMES_DIR MIX.wav OUT.mp4 FONT_DIR [렌더 fps] [T0 T1]
   컷의 때는 film.mjs의 add(이름, 시작, 끝)에서 읽는다."""
import json,os,re,subprocess,sys
from PIL import Image,ImageDraw,ImageFont,ImageFilter
D,MIX,OUT,FONT=sys.argv[1:5];rf=int(sys.argv[5]) if len(sys.argv)>5 else 24;T0,T1=(float(sys.argv[6]),float(sys.argv[7])) if len(sys.argv)>7 else (0,199.5)
here=os.path.dirname(os.path.abspath(__file__));rows=[(a,float(b),float(c)) for a,b,c in re.findall(r"^add\('(\w+)',([\d.]+),([\d.]+)",open(here+'/film.mjs').read(),re.M)]
for p,q in zip(rows,rows[1:]):assert abs(p[2]-q[1])<1e-6,(p,q)
fps=24;W,H,PH=1920,1080,804;TOP=(H-PH)//2
def soft(t,a,b):
    k=min(1,max(0,(t-a)/(b-a)));return k*k*(3-2*k)
WHERE=json.load(open(FONT+'/where.json'))
def text(s,size,track,weight):
    fs=[]
    for c in s:
        f=ImageFont.truetype(f'{FONT}/{WHERE[c]}',size)
        try:f.set_variation_by_axes([weight])
        except OSError:pass
        fs.append(f)
    w=sum(f.getlength(c)+track for c,f in zip(s,fs))-track;m=Image.new('L',(int(w)+80,size*2),0);d=ImageDraw.Draw(m);x=40
    for c,f in zip(s,fs):d.text((x,size*1.35),c,255,font=f,anchor='ls');x+=f.getlength(c)+track
    return m
title=text('혼로',150,64,500);ga=Image.new('L',(title.width+200,title.height+200),0);ga.paste(title,(100,100));ga=ga.filter(ImageFilter.GaussianBlur(26))
enc=subprocess.Popen(['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(fps),'-i','-','-ss',str(T0),'-i',MIX,'-map','0:v','-map','1:a','-vf','noise=alls=2:allf=t,format=yuv420p','-c:v','libx264','-preset','medium' if rf==24 else 'veryfast','-crf','17' if rf==24 else '25','-maxrate','14M','-bufsize','28M','-profile:v','high','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','256k','-t',str(T1-T0),'-movflags','+faststart','-metadata','title=혼로 — 되돌아오는 길',OUT],stdin=subprocess.PIPE)
last=(None,None);miss=0
for i in range(round(T0*fps),round(T1*fps)):
    t=i/fps;img=Image.new('RGB',(W,H));hit=next((r for r in rows if round(r[1]*fps)<=i<round(r[2]*fps)),None)
    if hit:
        k=(i-round(hit[1]*fps))*rf//fps;p=f'{D}/{hit[0]}/{k:04d}.jpg'
        while not os.path.exists(p) and k>0:k-=1;miss+=1;p=f'{D}/{hit[0]}/{k:04d}.jpg'
        if last[0]!=p:
            f=Image.open(p).convert('RGB') if os.path.exists(p) else Image.new('RGB',(W,PH))
            last=(p,f if f.size==(W,PH) else f.resize((W,PH),Image.LANCZOS))
        f=last[1];v=soft(t,0,1.6)
        img.paste(f if v>=1 else Image.blend(Image.new('RGB',(W,PH)),f,v),(0,TOP))
    v=soft(t,193.4,195.2)*(1-soft(t,197.6,199.0))
    if v>0:
        x,y=(W-title.width)//2,(H-title.height)//2;img.paste((190,40,28),(x-100,y-100),ga.point(lambda a:int(a*.55*v)));img.paste((238,230,214),(x,y),title.point(lambda a:int(a*v)))
    enc.stdin.write(img.tobytes())
enc.stdin.close();print('빈 프레임',miss);sys.exit(enc.wait())
