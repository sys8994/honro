#!/usr/bin/env python3
"""〈마중〉 음향. 음악은 24 〈넋전〉을 마디에 맞춰 다시 이었고, 소리는 모두 게임의 효과음이다.
   python3 mix.py OUT.wav"""
import subprocess,sys,os,wave,numpy as np
ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'../..'));SR=48000;TOTAL=102.0;N=int(SR*TOTAL)
Y=ROOT+'/topview/assets/sound/yeonmok/';F=ROOT+'/shared/assets/sfx/'
cache={}
def load(path,speed=1.0,lo=None,hi=None):
    k=(path,speed,lo,hi)
    if k in cache:return cache[k]
    f=[f'aresample={SR}',f'asetrate={int(SR*speed)}',f'aresample={SR}']
    if hi:f.append(f'lowpass=f={hi}')
    if lo:f.append(f'highpass=f={lo}')
    raw=subprocess.run(['ffmpeg','-v','error','-i',path,'-ac','2','-af',','.join(f),'-f','f32le','-'],capture_output=True,check=True).stdout
    cache[k]=np.frombuffer(raw,np.float32).reshape(-1,2).astype(np.float64);return cache[k]
rng=np.random.default_rng(7)
def impulse(sec,bright):
    n=int(sec*SR);t=np.arange(n)/SR;x=rng.standard_normal((n,2))*np.exp(-6.9*t/sec)[:,None]
    a=np.exp(-2*np.pi*bright/SR);X=np.fft.rfft(x,axis=0);f=np.fft.rfftfreq(n,1/SR)[:,None];X*=1/np.sqrt(1+(f/bright)**2)*(f/(f+140));x=np.fft.irfft(X,n,axis=0)
    x[:int(.012*SR)]*=.2;return x/np.sqrt((x**2).sum(0))
def convolve(x,ir):
    n=len(x)+len(ir)-1;m=1<<(n-1).bit_length();return np.fft.irfft(np.fft.rfft(x,m,axis=0)*np.fft.rfft(ir,m,axis=0),m,axis=0)[:len(x)]
dry=np.zeros((N,2));wet=np.zeros((N,2));bed=np.zeros((N,2))
def put(bus,x,at,db,pan=0.0,fin=0.002,fout=0.02,cut=None):
    x=x.copy()
    if cut:x=x[:int(cut*SR)]
    n=len(x);a=min(n,int(fin*SR));b=min(n,int(fout*SR))
    if a:x[:a]*=np.linspace(0,1,a)[:,None]
    if b:x[-b:]*=np.linspace(1,0,b)[:,None]
    g=10**(db/20)*np.array([np.sqrt(.5*(1-pan)),np.sqrt(.5*(1+pan))])*1.414
    i=int(at*SR);j=max(0,-i);i=max(0,i);m=min(N-i,n-j)
    if m>0:bus[i:i+m]+=x[j:j+m]*g
def hit(path,at,db,pan=0,speed=1,send=-8,lo=None,hi=None,**k):
    x=load(path,speed,lo,hi);put(dry,x,at,db,pan,**k);put(wet,x,at,db+send,pan,**k)
def loop(path,t0,t1,db,fin=1,fout=1,speed=1,lo=None,hi=None,curve=None):
    x=load(path,speed,lo,hi);n=int((t1-t0)*SR);c=int(.6*SR);y=np.zeros((n,2));p=0
    while p<n:
        s=x.copy();s[:c]*=np.linspace(0,1,c)[:,None]**.5;s[-c:]*=np.linspace(1,0,c)[:,None]**.5
        m=min(n-p,len(s));y[p:p+m]+=s[:m];p+=len(x)-c
    if curve:y*=np.interp(np.arange(n)/SR+t0,*zip(*curve))[:,None]
    put(bed,y,t0,db,0,fin,fout)
# ------------------------------------------------------------------ 음악
M=load(ROOT+'/assets/bgm/24_천도_넋전.mp3')
def music(s0,s1,at,fin,fout,db=0):put(music.bus,M[int(s0*SR):int(s1*SR)],at,db,0,fin,fout)
music.bus=np.zeros((N,2))
OFF=70.37                       # 〈넋전〉 128.16초의 큰 박이 57.79초, 매듭이 끊기는 순간에 온다
music(0,25.55,0.0,.01,.5,-1.0)
music(95.98,149.62,95.98-OFF,.05,.16,0)
music(181.46,203.9,79.16-.11,.16,1.2,+.8)
# 사슴이 울 때 음악이 한 걸음 비켜 선다.
t=np.arange(N)/SR
duck=np.interp(t,[0,40.4,40.8,42.2,42.8,102],[1,1,.55,.6,1,1])
music.bus*=duck[:,None]
# ------------------------------------------------------------------ 바탕의 공기
loop(Y+'evening.mp3',0,20,-15,2.5,3)
loop(Y+'canopy.mp3',13.8,26.2,-13,1.5,1.0,.8,curve=[(13.8,.3),(15.2,1.2),(18.5,1.1),(20,.55),(26,.5)])
loop(Y+'canopy.mp3',25.7,54.4,-23,1,.5,.6)
loop(Y+'river.mp3',25.7,79,-17,2,2,.75)
loop(Y+'canopy.mp3',57.9,79.4,-15,.8,3,.92,curve=[(57.9,.4),(59.5,1.3),(66,1),(79,.6)])
loop(Y+'evening.mp3',79,98,-19,2,4)
loop(Y+'fire.mp3',7.9,17.2,-21,.3,.2);loop(Y+'fire.mp3',81.5,96,-22,.5,3)
# ------------------------------------------------------------------ 소리
def steps(t0,t1,every,db,pan=0,speed=.92,send=-12,pick=0):
    k=pick;x=t0
    while x<t1:hit(Y+f'step-{k%5+1}.mp3',x,db+(k%3)*.8,pan,speed*(1+.04*((k*7)%3-1)),send);k+=1;x+=every*(1+.03*((k*5)%3-1))
def wade(t0,t1,every,db,pan=0,speed=.8):
    k=0;x=t0
    while x<t1:hit(F+'foley-v1/slosh.mp3',x,db+(k%3),pan,speed*(1+.07*((k*7)%3-1)),-6);k+=1;x+=every
hit(Y+'far-toll.mp3',.25,-9,0,1,-3)
steps(1.6,5.9,.77,-15,.1);hit(Y+'bell-walk-2.mp3',3.2,-22,.15,1,-2)
hit(F+'foley-v1/fold.mp3',6.6,-18,.1);hit(F+'foley-v1/scrape.mp3',7.35,-15,.0,1.3);hit(Y+'fire.mp3',7.9,-9,0,1.2,-10,cut=.7,fout=.5)
for a,p in [(15.0,-.3),(16.1,.3),(17.05,0)]:hit(Y+'gust.mp3',a-.5,-8,p,.85,-6)
for a,p in [(15.3,-.25),(16.2,-.1),(17.2,0)]:hit(F+'skills-v2/spirit_depart.mp3',a,-10,p,.7,-4)
hit(F+'skills-v2/spirit_depart.mp3',18.15,-6,0,.6,-3);hit(Y+'branch.mp3',19.45,-8,.25,.85,-5)
hit(F+'foley-v1/snarl.mp3',19.85,-15,.1,.38,-3,hi=1400);hit(F+'foley-v1/draft.mp3',20.75,-10,.1,.5,-6,hi=1800)
steps(22.3,25.2,.535,-9,-.05,.88,-10,2)
# 거울못
hit(Y+'bell-tug-3.mp3',28.0,-17,-.3,.8,0);hit(Y+'bell-tug-1.mp3',30.0,-21,.35,.75,0)
steps(26.3,30.6,.97,-22,.0,.9);wade(31.5,34.5,1.1,-17,.1)
for i in range(6):hit(F+'skills-v2/heal.mp3',31.3+i*.55,-26+i%2*2,.2*(-1)**i,1.6+.13*(i*3%4),0,lo=900)
wade(35.0,38.1,.97,-14,.35,.62);hit(F+'skills-v2/curse_attach.mp3',36.3,-10,.2,.6,-3)
hit(F+'foley-v1/fold.mp3',38.5,-12,0,1.1);hit(F+'weapons-v3/blade_launch.mp3',39.1,-22,.1,1.3,lo=700);hit(F+'foley-v1/draft.mp3',38.3,-16,0,1.05)
# 사슴의 울음: 낮춘 짐승 소리 세 겹
for f,s,d,a in [('foley-v1/snarl.mp3',.30,-3,40.75),('foley-v1/croak.mp3',.34,-9,40.85),('foley-v1/snarl.mp3',.47,-8,40.8),('foley-v1/grunt.mp3',.42,-8,40.72)]:hit(F+f,a,d,.05,s,-1,hi=3200)
hit(Y+'far-animal.mp3',40.8,-4,.0,.55,-1);hit(Y+'bell-shake-1.mp3',41.0,-19,-.4,.7,0)
def hoof(t0,t1,every,db,p0,p1):
    x=t0;k=0
    while x<t1:
        p=p0+(p1-p0)*(x-t0)/(t1-t0);hit(F+'enemy-v1/enemy_impact.mp3',x,db-3,p,.62*(1+.05*(k%3-1)),-7,hi=900);hit(F+'foley-v1/slosh.mp3',x+.015,db,p,.72*(1+.08*((k*2)%3-1)),-7);k+=1;x+=every*(.72 if k%2 else 1.28)
hoof(42.6,45.3,.20,-9,.4,0);hoof(45.35,48,.235,-15,.1,.1);hoof(48,50.6,.235,-19,.1,.1);hoof(50.7,53.2,.225,-7,0,0);hoof(53.25,54.2,.25,-15,0,0)
hit(F+'foley-v1/snarl.mp3',51.6,-7,0,.42,-4,hi=2600)
# 활
hit(F+'foley-v1/timber.mp3',45.6,-15,-.1,.6,-8);hit(F+'foley-v1/timber.mp3',46.5,-13,-.1,.5,-8);hit(F+'skills-v2/bow_charge.mp3',45.6,+4,-.1,.8,-8);hit(F+'foley-v1/draft.mp3',48.3,-15,0,.95,-8)
hit(F+'foley-v1/timber.mp3',49.2,-17,0,.45,-8);hit(F+'foley-v1/draft.mp3',53.25,-14,0,1.0,-6)
hit(F+'bowstring-v4/bowstring_release.mp3',54.2,+1,0,.86,-3);hit(F+'weapons-v3/bow_hit.mp3',54.2,-12,0,.6,-4)
# 정적 속의 화살
hit(F+'weapons-v3/sword_swing.mp3',54.45,-8,.0,.32,-3,hi=5200);hit(F+'weapons-v3/sword_swing.mp3',56.0,-10,-.1,.40,-3,hi=6000)
hit(Y+'bell-tug-3.mp3',55.3,-19,.3,.6,0);hit(F+'enemy-v1/enemy_wing.mp3',56.7,-20,.2,.7,-3)
# 매듭
hit(F+'weapons-v3/arrow_block.mp3',57.74,-4,0,.8,-3);hit(F+'skills-v2/rock_impact.mp3',57.8,-3,0,.5,-2,hi=2400);hit(F+'skills-v2/thunder_hit.mp3',57.82,-7,0,.5,-2,hi=1800)
hit(F+'skills-v2/spirit_hit.mp3',57.86,-5,0,.55,-1);hit(F+'mukjong-b.mp3',57.8,-9,0,1,-2)
for i in range(11):hit(F+'bowstring-v4/bowstring_release.mp3',57.95+i*.09+.03*(i%3),-9-i*.7,((i*7)%11-5)/6,.5+.09*(i*5%6),-3)
for i in range(9):hit(Y+('bell-shake-1.mp3' if i%2 else 'bell-shake-2.mp3'),58.1+i*.83,-15-(i%3)*2,((i*5)%9-4)/5,.85+.1*(i*4%5),-2)
for i in range(26):hit(F+'skills-v2/heal.mp3',58.5+i*.62,-23+(i%4),((i*7)%13-6)/7,1.1+.17*(i*5%7),+1,lo=600)
hit(F+'foley-v1/draft.mp3',68.2,-7,.05,.45,-6,hi=2400);wade(66.9,69,1.4,-20,.1,.6)
hit(Y+'songbird.mp3',93.3,-30,.4,.95,0)
steps(74.6,79,.75,-19,.1,.75)
# 돌아온 등
hit(F+'skills-v2/spirit_depart.mp3',81.45,-14,0,.8,-2);hit(Y+'fire.mp3',81.55,-8,0,1.2,-8,cut=.9,fout=.6);hit(F+'foley-v1/gasp.mp3',82.4,-15,0,.72,-7)
hit(Y+'bell-walk-1.mp3',85.0,-20,.2,1,-1);hit(F+'foley-v1/fold.mp3',86.4,-18,-.1,.9)
hit(Y+'bell-walk-3.mp3',90.3,-19,.1,1,-1);hit(Y+'bell-walk-1.mp3',93.2,-24,.25,1,0)
hit(Y+'far-toll.mp3',95.9,-7,0,1,-3)
# ------------------------------------------------------------------ 합치기
room=convolve(wet,impulse(2.6,3400))*.9;mix=music.bus*10**(-2.5/20)+dry*.95+room+bed
# 화살이 나는 동안 세계가 숨을 참는다.
hush=np.interp(t,[54.25,54.7,57.6,57.75],[1,.8,.8,1]);mix*=hush[:,None]
mix*=np.interp(t,[0,.05,98.5,101.8],[0,1,1,0])[:,None]
print('peak',20*np.log10(np.abs(mix).max()));mix/=max(1,np.abs(mix).max()/1.9)
out=sys.argv[1];p=subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-af','loudnorm=I=-16:LRA=14:TP=-1.5,aresample=48000','-c:a','pcm_s16le',out],input=mix.astype(np.float32).tobytes())
sys.exit(p.returncode)
