"""Drape the white inner collar garment and the green robe on the posed body.
tv/bin/python sim.py head.npz out.npz [quick]   (stages cached as tmp/white.npz, tmp/green.npz; pass stage=white|green to redo one)"""
import sys,time,os;sys.path[:0]=['/home/user/human/work/clothA','/home/user/human/src']
import numpy as np,pattern as PT,xpbd as X,body as BD
from scipy.spatial import cKDTree
DEG=84.
def smooth(a,b,x): t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def waist(V,F,z,skip=.2):
    """radial profile of the trunk at height z -> function(angle, 0 = front, + = his left) -> xy"""
    s=V[(np.abs(V[:,2]-z)<.008)&(np.abs(V[:,0])<skip)];c=np.array([0,(s[:,1].min()+s[:,1].max())/2]);a=np.arctan2(s[:,0]-c[0],-(s[:,1]-c[1]));r=np.hypot(s[:,0]-c[0],s[:,1]-c[1]);b=np.linspace(-np.pi,np.pi,49);k=np.digitize(a,b)-1
    R=np.array([r[k==i].max() if (k==i).any() else np.nan for i in range(48)]);m=(b[:-1]+b[1:])/2;ok=~np.isnan(R);R=np.interp(m,m[ok],R[ok],period=2*np.pi)
    f=np.fft.rfft(R);f[7:]=0;R=np.fft.irfft(f,48);return lambda q,o:np.stack([c[0]+np.sin(q)*(np.interp(q,m,R,period=2*np.pi)+o),c[1]-np.cos(q)*(np.interp(q,m,R,period=2*np.pi)+o)],-1)
def embed(g,zr,yr,Df,Db,over):
    """T pose start: sheets folded over the shoulder line; Df(u),Db(u) depth of the horizontal part"""
    def m(P,side):
        u=np.abs(P[:,0]);v=P[:,1];s=smooth(.07,.02,P[:,0]*side)*smooth(.02,.10,v)*(side>0)*over;df=Df(u)+s;y=np.where(v>=0,yr-np.minimum(v,df),yr+np.minimum(-v,Db(u)));z=zr(u)+s-np.where(v>=0,np.maximum(v-df,0),np.maximum(-v-Db(u),0))
        return np.stack([P[:,0],y,z],1)
    pan=np.isnan(g['sd'][:,0]);x=np.zeros((len(g['P']),3));x[pan]=m(g['P'][pan],g['side'][pan]);S=g['S'];P0=g['P'][S[:,0]]
    T=np.gradient(P0,axis=0);T/=np.linalg.norm(T,axis=1,keepdims=True);n=np.stack([T[:,1],-T[:,0]],1);c=np.array([0,.06]);n*=np.sign(((c-P0)*n).sum(1,keepdims=True)+1e-9);side=np.sign(g['s']+1e-9)
    n[P0[:,1]>.12]=np.stack([-side,np.zeros_like(side)],1)[P0[:,1]>.12]*.6+np.array([0,-.8])*.0+n[P0[:,1]>.12]*.4;n/=np.linalg.norm(n,axis=1,keepdims=True)
    x[S[:,0]]=m(P0,side);w=smooth(.02,.13,P0[:,1])[:,None]
    for j,d in enumerate(g['d']):
        if j==0: continue
        up=x[S[:,0]]+np.array([0,0,1.])*d;fl=m(P0+n*d,side)+np.array([0,-.002,.002]);x[S[:,j]]=up*(1-w)+fl*w
    return x
def rough(P,amp,seed):
    """memory wrinkles: smooth noise on the rest lengths"""
    r=np.random.default_rng(seed);f=np.zeros(len(P))
    for L,a in ((.09,.6),(.045,.8),(.022,.6)):
        for k in range(14): t=r.uniform(0,6.283);q=2*np.pi/(L*r.uniform(.7,1.4));f+=a*np.sin(P[:,0]*q*np.cos(t)+P[:,1]*q*np.sin(t)+r.uniform(0,6.283))/14**.5
    return 1+amp*f
def heightfield(T,o,h,nx,nz):
    import raster
    P=np.stack([(T[...,2]-o[1])/h+.5,(T[...,0]-o[0])/h+.5],-1);tid,z,_=raster.raster(P,T[...,1]+1,nz,nx);return np.where(tid<0,9.,z-1).astype(np.float64)      # nearest to the viewer (min y); [ix,iz]
def gather(P,E,strokes):
    """extra cloth across hand drawn fold lines (pattern space polylines): (points, amount, half width)"""
    m=(P[E[:,0]]+P[E[:,1]])/2;e=P[E[:,1]]-P[E[:,0]];e=e/(np.linalg.norm(e,axis=1,keepdims=True)+1e-9);f=np.ones(len(E))
    for pts,a,w in strokes:
        c=np.array(pts,float);t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(c,axis=0),axis=1))];x=np.linspace(0,t[-1],60);from scipy.ndimage import gaussian_filter1d;q=gaussian_filter1d(np.stack([np.interp(x,t,c[:,k]) for k in range(2)],1),6,axis=0,mode='nearest')
        T=np.gradient(q,axis=0);T/=np.linalg.norm(T,axis=1,keepdims=True);n=np.stack([-T[:,1],T[:,0]],1);d,i=cKDTree(q).query(m);s=x[i]/t[-1];ta=smooth(0,.18,s)*smooth(1,.45,s);f+=1.9*a*np.exp(-(d/w)**2)*ta*((e*n[i]).sum(1)**2)
    return f
class Cloth:
    def __init__(s,g,dens=.21,kb=4e-5,kband=9e-4,kst=1200.,ksh=55.,noise=.006,seed=1,strokes=()):
        s.g=g;s.R=R=PT.rest(g);n=len(g['P']);s.w=1/(R['area']*dens*np.where(np.isnan(g['sd'][:,0]),1,2.2)+1e-9);PP=np.where(np.isnan(g['sd'][:,:1]),g['P'],np.c_[g['sd'][:,0],g['sd'][:,1]+3.])
        f=rough(np.nan_to_num(PP),noise,seed);band=R['ek']==1;s.L=R['L']*np.where(band,1,(f[R['E'][:,0]]+f[R['E'][:,1]])/2);s.L=s.L*np.where(band,1,gather(np.nan_to_num(g['P']),R['E'],strokes));s.ea=1/np.where(band,2500.,ksh+(kst-ksh)*R['ax']**2);s.ha=R['HA']/(3*np.array([kb,(kb*kband)**.5,kband])[R['hb']])
        z=np.where(np.isnan(g['sd'][:,0]),g['side']*(g['P'][:,1]>.0)*(g['P'][:,0]*g['side']<.06)*.0,0);s.PP=np.c_[np.where(np.isnan(g['sd'][:,:1]),g['P'],np.c_[g['P'][:,0],g['P'][:,1]]),z]
        # exclusion coordinates: band rows continue the panel across the seam so neighbours never repel
        S=g['S'];P0=g['P'][S[:,0]];T=np.gradient(P0,axis=0);T/=np.linalg.norm(T,axis=1,keepdims=True);nn=np.stack([T[:,1],-T[:,0]],1);nn*=np.sign(((np.array([0,.06])-P0)*nn).sum(1,keepdims=True)+1e-9);
        for j,d in enumerate(g['d']): s.PP[S[:,j],:2]=P0+nn*d
        fr=(g['P'][:,1]>.0)|(~np.isnan(g['sd'][:,0])&(np.abs(g['sd'][:,0])>.12));s.PP[:,2]=np.where(fr,g['side']*np.minimum(1,np.maximum(0,s.PP[:,1]-.02)/.05)*.02,0)
        r=np.random.default_rng(0);p=r.permutation(len(s.L));R['E']=R['E'][p];s.L=s.L[p];s.ea=s.ea[p];p=r.permutation(len(s.ha));R['H']=R['H'][p];R['K']=R['K'][p];s.ha=s.ha[p]      # random order: no sweep jitter
        s.v=np.zeros((n,3));s.comp=np.zeros(n)
    def run(s,x,T,sdf,o,h,S2=None,o2=None,h2=1.,off=.002,mu=.4,dt=4e-4,g=9.8,damp=2.,pin=None,pinT=None,seam=None,close=lambda t:0.,th=.0045,chunk=15,vmax=1.0,log='',t0=0.,comp=None,gap=.0035,drift=None):
        pf=s.g['P'];sd=s.g['sd'];front=(pf[:,1]>.06)&(pf[:,0]*s.g['side']<.20);over=np.where(front&(s.g['side']>0))[0];ut=s.R['tri'];ut=ut[(front&(s.g['side']<0))[ut].all(1)];hfo=np.array([-.25,-.62]);hfh=.003
        S2=np.zeros((1,1,1),np.float32) if S2 is None else S2;o2=np.zeros(3) if o2 is None else np.asarray(o2,float);w=s.w.copy();pi=np.zeros(0,int) if pin is None else pin;w[pi]=0
        off=np.broadcast_to(off,len(x)).astype(float).copy();N=int(T/dt/chunk);x=x.copy();seam=np.zeros((0,2),int) if seam is None else seam;sL=np.linalg.norm(x[seam[:,0]]-x[seam[:,1]],axis=1);px=x[pi].copy();c=s.comp if comp is None else comp;tm=time.time();acc=0.;cnt=0
        for k in range(N):
            t=(k+1)*chunk*dt;S0,S1,tt=sdf(t);pr=X.neighbours(x,s.PP,th*2.2,s.g['h']*2.3,24)
            pt=px+(pinT-px)*smooth(0,1,min(1,t/.6)) if pin is not None else np.zeros((0,3))
            if drift is not None: x+=drift(t,x)
            cp=c(t,x) if callable(c) else c;hf=heightfield(x[ut],hfo,hfh,167,167)
            X.steps(x,s.v,w,s.R['E'],s.L,s.ea,s.R['H'],s.R['K'],s.ha,pi,pt,seam,sL,close(t),S0,S1,tt,np.asarray(o,float),h,S2,o2,h2,off,mu,pr,th,chunk,dt,g,damp,vmax,cp,over,hf,hfo,hfh,gap)
            if k>=N-15: acc=acc+x;cnt+=1                       # mean of the last frames: no solver jitter in the result
            if k%max(1,N//8)==0 or k==N-1: print(f'{log} t={t:.2f} vrms={np.sqrt((s.v**2).sum(1).mean()):.4f} pairs={len(pr)} {time.time()-tm:.0f}s nan={np.isnan(x).any()}',flush=True)
        return acc/max(1,cnt) if cnt else x
O=(-.56,-.14,-.64);NG=(281,116,152);HG=.004
def bodysdf(B,deg): V=B.pose(deg);return BD.sdf(V,B.F[V[B.F].mean(1)[:,2]>-.75],O,HG,NG)
