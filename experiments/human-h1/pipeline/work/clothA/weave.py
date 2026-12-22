"""Bake tileable plain weave maps (height, tint) with uneven hand spun yarns and slubs.  tv/bin/python weave.py outdir"""
import numpy as np,cv2,sys
from scipy.ndimage import gaussian_filter as gf,gaussian_filter1d as g1
def noise1(n,s,r): x=g1(r.standard_normal(n),s,mode='wrap');return x/(x.std()+1e-9)
def weave(N,px,seed,fill=.93,slub=.10,jit=.06,twist=7.):
    """N yarns each way over px pixels; returns height 0..1, tint (mean 1), gap mask"""
    r=np.random.default_rng(seed);p=px/N;Y,X=np.mgrid[0:px,0:px].astype(np.float32);out=[]
    for k in range(2):                       # k=0 warp (runs along Y), 1 weft (runs along X)
        A,L=(X,Y) if k==0 else (Y,X)
        c0=(np.arange(N)+.5)*p+r.normal(0,jit*p,N);wd=np.empty((N,px),np.float32);cc=np.empty((N,px),np.float32);tn=np.empty((N,px),np.float32);hh=np.empty((N,px),np.float32)
        for i in range(N):
            s=np.zeros(px)
            for _ in range(r.poisson(slub*3)): q=r.integers(px);l=r.uniform(1.5,6)*p;d=(np.arange(px)-q+px/2)%px-px/2;s+=r.uniform(.25,.6)*np.exp(-(d/l)**2)
            wd[i]=fill*(1+.05*r.normal()+.05*noise1(px,p*1.5,r)+s);cc[i]=c0[i]+p*.035*noise1(px,p*2.5,r);tn[i]=r.normal(0,1)*.7+noise1(px,p*5,r)*.5+s*1.0;hh[i]=.08*r.normal()+s*.45
        best=np.full((px,px),-9.,np.float32);T=np.zeros((px,px),np.float32);base=np.floor(A/p).astype(int);li=L.astype(int)
        for o in (-1,0,1):
            i=(base+o)%N;c=cc[i,li];d=(A-c+px/2)%px-px/2;w=wd[i,li]*p/2;t=np.clip(1-(d/w)**2,0,None);j=L/p
            up=np.cos(np.pi*(j-.5))*np.where((i+(k if k else 0))%2==0,1,-1)*(1 if k==0 else -1)      # weft/warp alternate
            z=np.where(t>0,np.sqrt(t)*.55+.42*up+hh[i,li]+.045*np.sin(2*np.pi*(L/p*twist/2+d/p*twist*.55)),-9.);m=z>best;best=np.where(m,z,best);T=np.where(m,tn[i,li],T)
        out.append((best,T))
    (a,ta),(b,tb)=out;h=np.maximum(a,b);t=np.where(a>b,ta,tb);gap=h<-1;h=np.where(gap,-.9,h);h=gf(h,px/N*.03,mode='wrap');h=(h+.9)/2.;return np.clip(h,0,1),t,gap
def save(o,name,N,px,seed,**k):
    h,t,g=weave(N,px,seed,**k);cv2.imwrite(f'{o}/{name}_h.png',(np.clip(h,0,1)*65535).astype(np.uint16));tt=np.clip(.5+.13*t,0,1)*np.where(g,.35,1)*(.55+.45*np.clip(h/.7,0,1));cv2.imwrite(f'{o}/{name}_t.png',(np.clip(tt,0,1)*255).astype(np.uint8));print(name,h.mean(),h.std(),tt.mean(),g.mean())
if __name__=='__main__':
    o=sys.argv[1];import os;os.makedirs(o,exist_ok=True)
    save(o,'green',96,2048,1,fill=.98,slub=.10,jit=.05);save(o,'white',112,2048,2,fill=.90,slub=.16,jit=.07)
