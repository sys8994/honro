#!/usr/bin/env python3
"""「되돌아오는 길」 음향. 음악은 67 〈길닦음〉 한 곡을 자르지 않고 처음부터 끝까지 쓴다. 소리는 모두 게임의 효과음이다.
   python3 mix.py OUT.wav"""
import subprocess,sys,os,numpy as np
ROOT=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../..'));SR=48000;TOTAL=200.0;N=int(SR*TOTAL)
Y=ROOT+'/topview/assets/sound/yeonmok/';F=ROOT+'/shared/assets/sfx/';cache={};rng=np.random.default_rng(11);t=np.arange(N)/SR
def load(path,speed=1.0,lo=None,hi=None):
    k=(path,speed,lo,hi)
    if k in cache:return cache[k]
    f=[f'aresample={SR}',f'asetrate={int(SR*speed)}',f'aresample={SR}']+([f'lowpass=f={hi}'] if hi else [])+([f'highpass=f={lo}'] if lo else [])
    raw=subprocess.run(['ffmpeg','-v','error','-i',path,'-ac','2','-af',','.join(f),'-f','f32le','-'],capture_output=True,check=True).stdout
    cache[k]=np.frombuffer(raw,np.float32).reshape(-1,2).astype(np.float64);return cache[k]
def impulse(sec,bright):
    n=int(sec*SR);q=np.arange(n)/SR;x=rng.standard_normal((n,2))*np.exp(-6.9*q/sec)[:,None];X=np.fft.rfft(x,axis=0);f=np.fft.rfftfreq(n,1/SR)[:,None];X*=1/np.sqrt(1+(f/bright)**2)*(f/(f+120));x=np.fft.irfft(X,n,axis=0);x[:int(.014*SR)]*=.2;return x/np.sqrt((x**2).sum(0))
def convolve(x,ir):
    n=len(x)+len(ir)-1;m=1<<(n-1).bit_length();return np.fft.irfft(np.fft.rfft(x,m,axis=0)*np.fft.rfft(ir,m,axis=0),m,axis=0)[:len(x)]
dry,wet,bed,mus=[np.zeros((N,2)) for _ in range(4)]
def put(bus,x,at,db,pan=0.0,fin=0.002,fout=0.02,cut=None):
    x=x.copy()
    if cut:x=x[:int(cut*SR)]
    n=len(x);a=min(n,int(fin*SR));b=min(n,int(fout*SR))
    if a:x[:a]*=np.linspace(0,1,a)[:,None]
    if b:x[-b:]*=np.linspace(1,0,b)[:,None]
    g=10**(db/20)*np.array([np.sqrt(.5*(1-pan)),np.sqrt(.5*(1+pan))])*1.414;i=int(at*SR);j=max(0,-i);i=max(0,i);m=min(N-i,n-j)
    if m>0:bus[i:i+m]+=x[j:j+m]*g
def hit(path,at,db,pan=0,speed=1,send=-8,lo=None,hi=None,**k):
    x=load(path,speed,lo,hi);put(dry,x,at,db,pan,**k);put(wet,x,at,db+send,pan,**k)
def loop(path,t0,t1,db,fin=1,fout=1,speed=1,lo=None,hi=None,curve=None):
    x=load(path,speed,lo,hi);n=int((t1-t0)*SR);c=int(min(.6,len(x)/SR/3)*SR);y=np.zeros((n,2));p=0
    while p<n:
        s=x.copy();s[:c]*=np.linspace(0,1,c)[:,None]**.5;s[-c:]*=np.linspace(1,0,c)[:,None]**.5;m=min(n-p,len(s));y[p:p+m]+=s[:m];p+=len(x)-c
    if curve:y*=np.interp(np.arange(n)/SR+t0,*zip(*curve))[:,None]
    put(bed,y,t0,db,0,fin,fout)
sk,wp,fo,en=F+'skills-v2/',F+'weapons-v3/',F+'foley-v1/',F+'enemy-v1/';STR=F+'bowstring-v4/bowstring_release.mp3'
# ---------------------------------------------------------------- 음악: 영상 T초 = 곡 T+8초
M=load(ROOT+'/assets/bgm/67_천도_길닦음.mp3');put(mus,M[8*SR:],0,0,0,1.2,2)
mus*=np.interp(t,[0,3,26.8,27.6,28.4,36,37.2,37.3,47.5,49.5,54,62,64.5,79,81.5,83.6,84.2,90,91,110.8,111.2,113.5,116,121,125,130.5,132.3,133.3,140.9,142.4,146,155,158.5,162,167,176,186.6,188.5,188.6,200],
                 [.6,.95,.95,.8,.18,.12,.06,.0,.0,.12,.45,.8,1,1,.30,.12,.05,.35,1,1,.35,.7,.42,.36,.5,.55,.12,0,0,  .55,1.55,1.35,.85,.90,1.45,1.50,1.0,.45,0,0])[:,None]
# ---------------------------------------------------------------- 공기
loop(Y+'evening.mp3',0,28.4,-14,2,.5);loop(Y+'sparse-cricket.mp3',0,27.75,-13,2,.12);loop(Y+'gust.mp3',30,62,-21,3,4,.6)
loop(Y+'gust.mp3',62,133.4,-19,3,.25,.72);loop(Y+'river.mp3',48,133.3,-27,5,.2,.4,hi=700);loop(Y+'canopy.mp3',141.5,180,-17,3,5,.85);loop(Y+'evening.mp3',176,188.5,-17,4,.1);loop(Y+'sparse-cricket.mp3',178,188.55,-15,4,.08)
loop(Y+'fire.mp3',7.8,13,-23,.4,.4);loop(Y+'fire.mp3',38.8,48,-25,1,1)
# ---------------------------------------------------------------- 종
TOLL=[27.6,41,49,54.5,59,64,69,74,84,89,93,111]
def toll(a,db,speed=.62):
    hit(F+'mukjong-b.mp3',a,db,0,speed,-1);hit(F+'mukjong-b.mp3',a+.01,db-5,0,speed*.5,-2,hi=500);hit(sk+'rock_impact.mp3',a,db-9,0,.32,-3,hi=220)
for a,d in zip(TOLL,[-3,-7,-4,-4,-6,-8,-8,-9,-4,-6,-6,-1]):toll(a,d)
toll(188.6,-3,.60)
# 군세의 발: 종 하나에 수만의 두 걸음
def host_step(a,db,n=2,gap=.62):
    for k in range(n):
        b=a+.55+k*gap
        db_=db-3;hit(en+'enemy_impact.mp3',b,db_,0,.34,-2,hi=300);hit(sk+'rock_impact.mp3',b+.03,db-6,0,.30,-2,hi=240)
        for i in range(26):hit(Y+f'step-{i%5+1}.mp3',b+rng.normal(0,.055),db-9-rng.random()*6,rng.uniform(-.95,.95),rng.uniform(.5,.75),-3,hi=2400)
        hit(fo+'draft.mp3',b-.1,db-8,rng.uniform(-.5,.5),.42,-3,hi=1200)
host_step(41,-20,1)
for a,d in zip([49,54.5,59,64,69,74,84,89],[-12,-8,-4,-9,-9,-10,-9,-8]):host_step(a,d,3)
host_step(93,-6,4,.55)
# ---------------------------------------------------------------- 1막
hit(Y+'bell-walk-1.mp3',.5,-13,0,1.15,-1);hit(Y+'bell-walk-3.mp3',2.1,-18,.1,1.2,-1)
for a in (3.7,4.7,5.6,6.5):hit(fo+'fold.mp3',a,-19,.05,1.35,-8)
hit(Y+'bell-tug-1.mp3',6.95,-19,0,1.2,-1);hit(fo+'fold.mp3',9.2,-19,.2,.8);hit(Y+'gust.mp3',10.1,-14,.2,1.2,-6,cut=1.6,fout=1);hit(fo+'gasp.mp3',10.7,-25,.1,1.45,-6)
def steps(t0,t1,every,db,pan=0,speed=.92,send=-10,pick=0,**kw):
    k=pick;x=t0
    while x<t1:hit(Y+f'step-{k%5+1}.mp3',x,db+(k%3)*.8,pan,speed*(1+.04*((k*7)%3-1)),send,**kw);k+=1;x+=every*(1+.03*((k*5)%3-1))
for i in range(8):hit(Y+f'bell-walk-{i%3+1}.mp3',13.4+i*.95,-17-i*1.5,.0,1.05,0)
hit(sk+'heal.mp3',22.3,-10,0,.7,0);hit(sk+'spirit_depart.mp3',22.4,-10,0,.8,0);hit(Y+'canopy.mp3',21.4,-14,0,.9,-4,cut=4,fin=1,fout=2)
hit(fo+'fold.mp3',25.0,-18,-.1,1)
# 어긋남
hit(fo+'fold.mp3',29.5,-18,.1,1.2)
for i in range(11):hit(Y+'bell-shake-1.mp3',29.1+i*.21,-30+i*1.5,.0,1.2+.03*(i%3),-3,cut=.5,fout=.3)
hit(Y+'canopy.mp3',31.4,-7,0,.62,-3,cut=4,fin=.3,fout=2.2);hit(sk+'spirit_depart.mp3',32.6,-6,0,.42,-1)
for i in range(16):hit(Y+f'bell-tug-{i%3+1}.mp3',34.9+2.3*(i/16)**.7,-24+i*.9,.6*(-1)**i*(1-i/16),.8+.03*i,-3)
hit(fo+'timber.mp3',35.6,-11,.1,.5,-6);hit(fo+'timber.mp3',36.4,-7,.1,.62,-6);hit(fo+'gasp.mp3',36.5,-14,0,1.2,-7)
hit(STR,37.2,+2,0,.62,-2);hit(wp+'arrow_block.mp3',37.2,-9,0,.7,-3);hit(STR,37.28,-5,.4,.42,-2);hit(fo+'scrape.mp3',37.45,-10,0,1)
steps(41.4,44.3,.62,-19,.05,.7,0)
hit(fo+'gasp.mp3',45.3,-15,-.1,1.4,-8);hit(fo+'fold.mp3',45.7,-15,0,.9);steps(45.4,46.3,.35,-18,-.1,1.25)
loop(fo+'draft.mp3',48.4,57,-16,3,2,.34,hi=700)
# 맞서다
steps(60.6,62.2,.42,-13,-.2);hit(wp+'blade_launch.mp3',62.2,-11,-.35,.9,-7);hit(sk+'stake_plant.mp3',62.4,-9,-.5,.85,-6);hit(sk+'bow_charge.mp3',61.4,-6,.35,.95,-9)
VOL=[(64.15,-.2),(64.9,.35),(65.6,0),(66.3,-.25),(66.95,.1)]
def blast(a,p,db):
    hit(sk+'rock_impact.mp3',a,db,p,.62,-3);hit(sk+'thunder_hit.mp3',a,db-4,p,.5,-3,hi=1600);hit(sk+'qi_hit.mp3',a,db-3,p,.7,-3);hit(sk+'spirit_hit.mp3',a+.05,db-4,p,.6,-1);hit(fo+'shale.mp3',a+.25,db-8,p,.8,-6)
for a,p in VOL:
    hit(STR,a,-3,.25,.95,-6);hit(wp+'sword_swing.mp3',a+.05,-13,p,.8,-4);blast(a+.62,p,-5 if a<66 else -1);hit(fo+'timber.mp3',a+.33,-20,.25,.8)
hit(wp+'sword_swing.mp3',69.75,-5,0,.72,-6);hit(wp+'sword_swing.mp3',69.85,-9,.1,.5,-3,hi=2000);steps(68.8,71.2,.6,-17,.3,.62,-1)
hit(sk+'spirit_hit.mp3',71.28,-2,0,.45,-1);hit(sk+'curse_attach.mp3',71.4,-3,-.1,.55,-1);hit(fo+'gasp.mp3',71.45,-7,0,.72,-6);hit(sk+'spirit_depart.mp3',71.5,-5,-.2,.6,0)
hit(fo+'grunt.mp3',72.75,-8,-.2,.8,-7);hit(fo+'fold.mp3',72.6,-9,-.2,.8);steps(72.4,75.2,.36,-12,-.1)
hit(sk+'bow_charge.mp3',75.7,-4,.2,.8,-8);hit(STR,76.8,-1,.2,.82,-5);hit(wp+'sword_swing.mp3',76.85,-9,0,.55,-4);blast(77.4,-.3,0)
hit(sk+'rock_impact.mp3',77.75,0,-.3,.42,-3);hit(fo+'shale.mp3',77.8,-2,-.2,.5,-5)
for i,a in enumerate([78.1,78.5,78.75,79.2,79.6,80.1]):hit(sk+'rock_impact.mp3',a,-3-i*1.6,-.35+.1*i,.36+.04*(i%3),-3,hi=2600);hit(fo+'shale.mp3',a+.1,-9-i*1.5,-.2,.55+.08*(i%3),-5)
hit(fo+'timber.mp3',78.25,-6,-.3,.6,-5)
for i in range(14):hit(fo+'shale.mp3',79.9+i*.24,-20-i*.7,rng.uniform(-.7,.7),1+.3*rng.random(),-6,cut=.4,fout=.2)
steps(84.9,87.6,.6,-14,0,.62,0);hit(sk+'spirit_depart.mp3',85.2,-9,0,.45,0)
# 실
hit(fo+'gasp.mp3',88.5,-16,0,1.15,-8);hit(sk+'stake_plant.mp3',89.95,-6,0,1.1,-4);hit(Y+'bell-shake-2.mp3',89.9,-5,0,.9,-1)
hit(sk+'sodan_release.mp3',90.4,0,0,.8,-3);hit(sk+'summon_appear.mp3',90.4,-3,0,.7,-2)
for i in range(60):a=90.45+2.1*(i/60)**1.1;hit(STR,a,-15-6*rng.random(),rng.uniform(-1,1)*min(1,.2+i/30),rng.uniform(.9,1.9),-3);
for i in range(22):hit(fo+'draft.mp3',90.5+i*.1,-15,rng.uniform(-.9,.9),rng.uniform(1,1.7),-5)
hit(sk+'spirit_hit.mp3',95.6,0,0,.4,-2);hit(sk+'rock_impact.mp3',95.6,-2,0,.34,-2,hi=900)
for i in range(18):hit(fo+'timber.mp3',95.5+i*2.05+rng.random(),-13-4*rng.random(),rng.uniform(-.8,.8),rng.uniform(.4,.75),-6)
loop(sk+'qi_charge_loop.wav',95.6,131.5,-27,1,2,.5,hi=900)
hit(fo+'grunt.mp3',95.9,-11,0,1.5,-8);hit(fo+'scrape.mp3',96.2,-7,0,.8);hit(fo+'scrape.mp3',98.6,-9,0,.7);hit(fo+'gasp.mp3',99.4,-15,0,1.2,-8)
steps(105.5,106.6,.24,-8,.4);hit(fo+'grunt.mp3',106.6,-9,.35,.9,-8);hit(fo+'grunt.mp3',107.1,-10,-.35,.75,-8);hit(fo+'scrape.mp3',107.0,-8,.3,.75);hit(sk+'stake_plant.mp3',106.4,-7,-.5,.8,-6)
for i in range(48):hit(STR,111.1+1.9*(i/48)**1.43,-7-6*rng.random(),rng.uniform(-.9,.9),rng.uniform(.45,1.0),-3)
hit(fo+'scrape.mp3',111.5,-4,0,.65);hit(fo+'grunt.mp3',111.7,-8,0,1.45,-8);hit(fo+'gasp.mp3',113.6,-11,0,1.15,-8)
# 알아봄
hit(fo+'gasp.mp3',117.0,-15,0,1.25,-7);hit(fo+'fold.mp3',119.8,-15,0,.7,-4);hit(Y+'bell-tug-3.mp3',120.7,-15,0,1.1,0);hit(Y+'bell-walk-1.mp3',121.6,-22,0,1.2,0)
hit(fo+'scrape.mp3',125.3,-9,.2,.8);hit(fo+'fold.mp3',126.6,-11,.2,1.1)
for a in (127.3,127.9,128.5,129.0):hit(fo+'fold.mp3',a,-13,.05,1.35,-9);hit(wp+'arrow_block.mp3',127.9,-24,.2,1.5)
hit(fo+'scrape.mp3',129.45,-13,0,1);hit(fo+'timber.mp3',129.6,-9,.1,.55,-8);hit(sk+'bow_charge.mp3',129.6,-1,.1,.62,-7);hit(fo+'timber.mp3',130.7,-10,.1,.45,-8);hit(fo+'draft.mp3',131.7,-13,0,1.0,-10);hit(fo+'timber.mp3',132.6,-17,0,.5,-10)
hit(STR,133.6,+4,0,.80,-2);hit(wp+'bow_hit.mp3',133.6,-8,0,.6,-4)
hit(wp+'sword_swing.mp3',133.9,-9,.1,.30,-2,hi=4200);hit(wp+'sword_swing.mp3',135.6,-12,-.1,.26,-2,hi=3500);loop(Y+'gust.mp3',134,139.5,-17,.5,.05,1.25)
for i in range(5):hit(Y+'bell-tug-2.mp3',134.6+i*1.0,-27,.2*(-1)**i,1.1,0)
hit(wp+'arrow_block.mp3',139.6,-1,0,.55,-1);hit(sk+'rock_impact.mp3',139.6,-7,0,.45,-1,hi=1500)
# 점화
hit(Y+'bell-walk-1.mp3',141.15,-14,0,.8,+2);hit(sk+'heal.mp3',141.4,-5,0,.45,0);hit(sk+'summon_appear.mp3',141.9,-6,0,.5,0);hit(F+'mukjong-b.mp3',142.4,-8,0,1.24,0)
for i in range(46):hit(sk+'heal.mp3',142.2+i*.42,-23+4*rng.random(),rng.uniform(-.8,.8),rng.uniform(.8,1.9),+1,lo=500)
for i in range(30):hit(Y+f'bell-walk-{i%3+1}.mp3',145.8+i*.19,-18,.8*(-1)**i*(1-i/34),1.0+.12*(i%4),+1)
hit(fo+'gasp.mp3',153.2,-15,0,1.15,-7);hit(fo+'fold.mp3',154.4,-10,0,.8)
for i in range(40):hit(fo+'draft.mp3',154.6+i*.06,-17-i*.2,rng.uniform(-.9,.9),rng.uniform(.8,1.5),-5)
for i in range(16):hit(STR,154.6+i*.07,-19,rng.uniform(-.8,.8),rng.uniform(.4,.7),-2)
steps(155.7,156.6,.4,-15,.1,.7,-2);hit(Y+'gust.mp3',158.8,-13,.1,1.2,-5,cut=1.8,fout=1);steps(162.6,167,.62,-19,.1,.75,-1)
for i in range(60):hit(Y+f'step-{i%5+1}.mp3',160+i*.3,-25,rng.uniform(-.9,.9),rng.uniform(.6,.8),0,hi=1800)
hit(Y+'songbird.mp3',181.2,-30,.4,.85,0);hit(fo+'gasp.mp3',179.6,-20,0,1.1,-6);hit(Y+'bell-walk-1.mp3',184.8,-17,0,1.15,-1);hit(fo+'fold.mp3',182.2,-20,0,1)
for i in range(7):hit(Y+'bell-shake-1.mp3',187.2+i*.2,-29+i*2,0,1.2,-3,cut=.45,fout=.25)
hit(fo+'gasp.mp3',189.5,-13,0,1.2,-6)
# ---------------------------------------------------------------- 합치기
room=convolve(wet,impulse(3.4,2600))*.95;mix=mus*10**(-1.5/20)+dry*.95+room+bed
hush=np.interp(t,[133.62,134.2,139.4,139.55,139.9,141.0],[1,.75,.75,1,1,1]);mix*=hush[:,None]
mix*=np.interp(t,[0,.05,191.9,192.0,199.8],[0,1,1,.9,0])[:,None]
print('peak',20*np.log10(np.abs(mix).max()));mix=np.tanh(mix/1.6)*1.6
p=subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-af','loudnorm=I=-16:LRA=18:TP=-1.5,aresample=48000','-c:a','pcm_s16le',sys.argv[1]],input=mix.astype(np.float32).tobytes());sys.exit(p.returncode)
