# strand texture generator (numpy). tileable in u. v=0 tips (alpha breaks up), v=1 roots/solid.
import numpy as np
def strand_tex(W,H,seed,palette,nstr=72,nclump=8,tint=(1.0,0.945,0.895),cdepth=0.34,spread=0.45,cvar=0.055):
    rng=np.random.default_rng(seed)
    u=(np.arange(W)+0.5)/W; v=1-(np.arange(H)+0.5)/H           # image row 0 = v 1
    U,V=np.meshgrid(u,v)
    cph=rng.uniform(0,6.28,nclump); camp=rng.uniform(0.002,0.006,nclump)
    cid0=np.floor(U*nclump).astype(int)%nclump
    Uw=(U+camp[cid0]*np.sin(2*np.pi*(1.5*V)+cph[cid0])+0.0015*np.sin(2*np.pi*(7*V+3*U)))%1.0
    sid=np.floor(Uw*nstr).astype(int)%nstr; f=Uw*nstr-np.floor(Uw*nstr)
    cid=(sid*nclump//nstr)
    # per-strand tone
    kinds=rng.choice(len(palette),nstr,p=[p[2] for p in palette])
    base=sum(p[0]*p[2] for p in palette)
    tone=np.array([base+spread*(palette[k][0]-base)+rng.normal(0,0.02) for k in kinds])
    ctone=rng.normal(0,cvar,nclump)
    tone=np.clip(tone+ctone[(np.arange(nstr)*nclump//nstr)],0.05,0.95)
    L=0.02+0.46*rng.uniform(0,1,nstr)**1.8
    cl=rng.uniform(0,0.16,nclump); L=np.clip(L+cl[(np.arange(nstr)*nclump//nstr)]-0.06,0.015,0.6)
    prof=np.sin(np.pi*f)**0.7
    fc=(Uw*nclump)-np.floor(Uw*nclump); cprof=np.sin(np.pi*fc)**0.45
    g=tone[sid]*(0.86+0.14*prof)*((1-cdepth)+cdepth*cprof)
    g*=0.93+0.07*np.sin(2*np.pi*(V*5+sid*0.37))
    rgb=np.stack([g*tint[0],g*tint[1],g*tint[2]],-1)
    # alpha: pointed sub-clumps (a few strands each) instead of comb teeth
    nsub=max(8,nstr//4); sub=(sid*nsub//nstr); fs=Uw*nsub-np.floor(Uw*nsub)
    Ls=0.03+0.40*rng.uniform(0,1,nsub)**1.4; jit=rng.uniform(-0.03,0.03,nstr)
    rel=(V-Ls[sub]-jit[sid])/0.17
    alpha=((rel>0)&(np.sin(np.pi*fs)**0.8>np.clip(0.92-rel,0,0.92))&((prof>0.25)|(rel>0.9))).astype(np.float32)
    height=prof*0.5+cprof*0.8
    dhu=(np.roll(height,-1,1)-np.roll(height,1,1))*W/2/40.0
    dhv=np.zeros_like(dhu)
    n=np.stack([-dhu,-dhv,np.ones_like(dhu)],-1); n/=np.linalg.norm(n,axis=2,keepdims=True)
    return np.concatenate([np.clip(rgb,0,1),alpha[...,None]],-1).astype(np.float32),(n*0.5+0.5).astype(np.float32)
HAIR_PAL=[(0.40,0.04,0.50),(0.58,0.05,0.24),(0.24,0.03,0.26)]
BEARD_PAL=[(0.46,0.04,0.46),(0.64,0.05,0.42),(0.26,0.04,0.12)]
