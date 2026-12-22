"""Strand groom for Seolo, version B: combed base in locks, locks traced from ref/photo34.png on his right, laid out on the skull shell on his left, folded topknot, escaping locks, wisps, flyaways.
tv/bin/python groom.py head.npz out.npz [density=1] [seed=7]
head.npz: v (N,3) metres Z up face -Y; tris; lm68; ears; skin.   out.npz: <layer>_<K>_p (S,K,3) float32, <layer>_<K>_r (S,K); tie kn ku kr
density 1 is about 125k strands; radii grow with density**-.5 so previews keep their coverage. His right side is -X, the parting sits a little to his left."""
import sys,os,time,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *
from scipy.interpolate import PchipInterpolator,CubicSpline
t0=time.time();DEN=float(sys.argv[3]) if len(sys.argv)>3 else 1.;SEED=int(sys.argv[4]) if len(sys.argv)>4 else 7
RS=DEN**-.45;DEN*=.71;R0=.000040*RS;H=Head(sys.argv[1]);rng=np.random.default_rng(SEED);LAY={}
def add(name,P,r=1.,taper=.35,tip=.2,root=.75):
    """store strands; r is relative to the base radius R0"""
    K=P.shape[1];t=np.linspace(0,1,K);pr=np.where(t<1-taper,1,1-(1-tip)*np.clip((t-(1-taper))/taper,0,1)**1.4)*np.minimum(1,root+t*6)
    LAY.setdefault(name,[]).append((P.astype(np.float32),(np.broadcast_to(np.atleast_1d(r)[:,None],P.shape[:2])*R0*pr).astype(np.float32)))
def rvar(r,n,s=.18): return (1+s*r.normal(size=n)).clip(.55,1.5)
def resample(P,K,cut=None):
    """batch arc length resampling (S,k,3)->(S,K,3); cut (S,) keeps only that fraction of the length"""
    d=np.linalg.norm(np.diff(P,axis=1),axis=2);s=np.concatenate([np.zeros((len(P),1)),np.cumsum(d,1)],1);L=s[:,-1:]*(1 if cut is None else np.asarray(cut)[:,None]);t=np.linspace(0,1,K)[None]*L
    n=P.shape[1];off=np.arange(len(P))[:,None]*1e3;j=np.searchsorted((s+off).ravel(),(t+off).ravel(),side='right').reshape(t.shape)-np.arange(len(P))[:,None]*n-1;j=j.clip(0,n-2)
    i=np.arange(len(P))[:,None];f=((t-s[i,j])/(s[i,j+1]-s[i,j]+1e-12)).clip(0,1)[...,None];return P[i,j]*(1-f)+P[i,j+1]*f
def lap(P,n):
    for _ in range(n): P[:,1:-1]=.25*P[:,:-2]+.5*P[:,1:-1]+.25*P[:,2:]
    return P
def wave(P,r,amp=.00030,lam=(.022,.075)):
    """individual low amplitude waves per strand (metres), faded in from the root"""
    d=np.linalg.norm(np.diff(P,axis=1),axis=2);s=np.concatenate([np.zeros((len(P),1)),np.cumsum(d,1)],1);o=np.zeros_like(P);n=len(P)
    for c in range(3):
        for _ in range(2): o[...,c]+=np.sin(s*6.283/r.uniform(*lam,(n,1))+r.random((n,1))*6.283)
    return P+o*amp*np.exp(r.normal(size=(n,1,1))*.45)*smooth(s,.002,.02)[...,None]
def vn3(P,freq,seed):
    r=np.random.default_rng(seed);o=np.zeros_like(P)
    for _ in range(3): k=r.normal(size=(3,3))*freq;o+=np.sin(P@k.T+r.random(3)*6.28)
    return o/1.7
# ---------------------------------------------------------------- landmarks of the groom
CY=.090;C=np.array([0,CY,.02]);az_=lambda p:np.degrees(np.arctan2(p[...,0],-(p[...,1]-CY)))
HLa=np.array([0,6,12,20,27.4,33,37,41.7,46,50,54,57,59.5,62,64.5,67,70,73,80,96,99,102,106,112,121,133,148,158,170,180.]);HLz=np.array([54,54,55.5,56.5,53,45,36,23,11,4,-6,-16,-29,-40,-39,-27,-12,0,1,0,-14,-30,-43,-54,-64,-70,-72,-70,-63,-60.])/1000
hairline=lambda p:np.interp(np.abs(az_(p)),HLa,HLz)
def hl_points():
    a=np.radians(np.linspace(-34,34,140));z=np.interp(np.abs(np.degrees(a)),HLa,HLz);r=np.linspace(.05,.13,300);P=np.stack([np.sin(a)[:,None]*r,CY-np.cos(a)[:,None]*r,np.broadcast_to(z[:,None],(140,300))],-1);s=H.sdk(P);j=(s<0).sum(1).clip(0,299);return P[np.arange(140),j]
HLT=cKDTree(hl_points());front=lambda p:HLT.query(p.reshape(-1,3))[0].reshape(p.shape[:-1])          # distance to the forehead hairline
xpart=lambda y:.009-.10*np.clip(y,0,.05)                                                                # the parting drifts back to the middle
TIE=np.array([0,.150,.0]);_z=np.linspace(0,.13,500);TIE[2]=_z[np.where(H.sdk(np.stack([_z*0,_z*0+TIE[1],_z],1))<0)[0].max()]+.012
BC=np.array([0,.134,.1285]);BK=N(np.array([0,.16,1.]));print('tie',TIE,'head %.1fs'%(time.time()-t0))
def scalp(n,mask,r=rng):
    out=[];on=[];g=0;cz=H.V[H.F].mean(1);k=np.where((cz[:,2]>-.10))[0];pr=H.fa[k]/H.fa[k].sum()
    while g<n:
        f=r.choice(k,max(n,2000)*2,p=pr);u=r.random((len(f),2));q=np.sqrt(u[:,:1]);b=np.concatenate([1-q,q*(1-u[:,1:]),q*u[:,1:]],1);p=(H.V[H.F[f]]*b[:,:,None]).sum(1);e=H.ear[H.F[f]].any(1)&((H.sdk(p)>.0022)|((p[:,2]<-.002)&(np.abs(az_(p))<101)));m=mask(p)&~e
        out.append(p[m]);g+=m.sum()
    return np.concatenate(out)[:n]
# ---------------------------------------------------------------- 1 combed base
FG=[];FT=FV=None   # guides of the locks that end at the tie: they steer everything combed below them, so no strand crosses the locks on top
def flow_build():
    global FT,FV
    g=[spline(G,90,1) for G in FG];FT=cKDTree(np.concatenate(g));FV=np.concatenate([N(np.gradient(x,axis=0)) for x in g])
def flow(q):
    d,i=FT.query(q,k=10,distance_upper_bound=.030);w=np.where(np.isfinite(d),np.exp(-(np.minimum(d,1)/.012)**2),0);f=(FV[np.minimum(i,len(FV)-1)]*w[...,None]).sum(1);t=w.sum(1);return N(f),smooth(t,.15,1.6)*smooth(np.linalg.norm(f,axis=1)/(t+1e-9),.55,.90)
def march(p,d0,R,lift,steps=84,ds=.0036,hold=.0,h0=None):
    """strands leave the root along d0 and turn toward the tie with a minimum radius R on a shell `lift` above the skull (Dubins like arcs)"""
    q=p.copy();rs=1-.62*smooth(p[:,2],-.015,-.055);n=H.nrm(q);d=d0-(d0*n).sum(1,keepdims=True)*n*.55;d=N(d);out=[q.copy()];done=np.zeros(len(p),bool);d00=np.linalg.norm(TIE-p,axis=1)
    for k in range(steps):
        n=H.nrm(q);to=TIE-q;left=np.linalg.norm(to,axis=1);to=to-(to*n).sum(1,keepdims=True)*n*smooth(left,.012,.035)[:,None];to=N(to)
        if FT is not None: f,cf=flow(q);f=N(f-(f*n).sum(1,keepdims=True)*n);cf=(.88*cf*smooth(left,.018,.050))[:,None];to=N(to*(1-cf)+f*cf)
        d=N(d-(d*n).sum(1,keepdims=True)*n)if k else d
        c=(d*to).sum(1).clip(-1,1);a=np.arccos(c);s=k*ds;w=smooth(s,hold,hold+.02)if hold else 1.;tr=np.minimum(a,ds/np.minimum(R,np.maximum(.45*left/np.sin(np.minimum(a,1.5708)).clip(.05),.004))*w*np.minimum(1,.25+a*1.6));e=N(to-c[:,None]*d);dn=N(d*np.cos(tr)[:,None]+e*np.sin(tr)[:,None])
        st=np.minimum(ds,left)[:,None];q2=q+dn*st;h=np.interp(s*rs,[0,.014,.030],[.0008,.62,1.])*lift if h0 is None else h0+(lift-h0)*min(1,s/.04);h=np.maximum(h*np.clip(left/.05,.0,1)**.5+.012*(1-smooth(left,.0,.035)),.0008);cur=H.sdk(q2);q2=q2+n*((h-cur)*.5*smooth(left,.004,.02))[:,None]
        d=N(q2-q+1e-9*dn);q=np.where(done[:,None],q,q2);done|=left<.004;out.append(q.copy())
        if done.all(): break
    P=np.stack(out,1);return P
arcw=lambda p:smooth(np.abs(p[:,0]),.008,.032)*smooth(p[:,1],.0,.03)*(1-smooth(p[:,1],.10,.145))*smooth(p[:,2],.0,.03)
def even(P): d=np.linalg.norm(np.diff(P,axis=1),axis=2);return (d.max(1)<.0085)|(d.max(1)<1.7*d.mean(1))
def d0field(p,j):
    """initial direction: at the hairline the hair leaves sideways away from the parting, further back it is combed straight back"""
    x=p[:,0]-xpart(p[:,1]);s=np.where(x<0,-1.,1.);hd=front(p);th=np.radians(50*(1-smooth(hd,.004,.044))**.9+j*(1+.8*smooth(hd,.012,.002)))*smooth(np.abs(x),-.002,.020);b=np.stack([p[:,0]*0,p[:,0]*0+1,p[:,0]*0+.35],1);sd=np.stack([s,p[:,0]*0+.10,p[:,0]*0+.25],1)
    w=arcw(p)[:,None];b=N(b)*(1-w)+w*N(np.stack([s*.42,p[:,0]*0+1,p[:,0]*0-.22],1))                          # sides of the crown: out and back first, then up to the tie, like the locks on top
    d=b*np.cos(th)[:,None]+sd*np.sin(th)[:,None];th=th*1.;bk=np.maximum(smooth(np.abs(az_(p)),92,104)*smooth(p[:,2],.045,.005),np.maximum(smooth(p[:,1],.085,.12)*smooth(p[:,2],.03,-.01),smooth(p[:,1],.105,.145)));ob=smooth(np.abs(az_(p)),150,105)*smooth(p[:,2],.02,-.03);d=d*(1-bk[:,None])+N(N(TIE-p)+ob[:,None]*np.array([0,.55,-.05]))*bk[:,None]
    return N(d+H.nrm(p)*(.9*smooth(hd,.05,.0)+.15)[:,None])
near=lambda P,Q:(1-smooth(np.linalg.norm(P-Q,axis=2).max(1),.012,.024))[:,None,None]   # strands do not join a lock that runs elsewhere
def base(n,under=0):
    """0 body of the hair, 1 thin coat on the skin, 2 temple edge, 3 front edge, 4 dense hair behind the ears and along the nape, combed up to the tie, 5 skin coat around the tie, 6 dense flat hair on the crown between parting and knot"""
    def mask(p):
        d=p[:,2]-hairline(p)+vn3(p,260,3)[:,0]*.0030+rng.normal(size=len(p))*.0018;a=np.abs(az_(p));side=(a>48)&(a<82)&(p[:,2]<.004)
        ok=(d>0)&(rng.random(len(p))<np.clip(np.interp(a,[0,30,40],[.02,.03,.18])+np.maximum(d,0)**1.0/np.interp(a,[0,30,38,50,60,110,130,180],[.017,.014,.016,.012,.004,.004,.013,.013]),0,1))&~side;return ok&(((a>31)&(a<96)&(d<.030))|((a>=96)&(a<135)&(d<.012))) if under==2 else (a>=95)&(d>-.003+.006*rng.random(len(p))**2)&(d<.026)&(rng.random(len(p))<np.interp(d,[-.002,.002,.008,.014,.026],[.05,.45,1,1,.25])) if under==4 else ok&(np.linalg.norm(p-TIE,axis=1)<.085) if under==5 else ok&(p[:,2]>.068)&(p[:,1]>.018)&(np.abs(p[:,0]-.012)<.034) if under==6 else ok&(front(p)<.052)&(d>.010+.008*rng.random(len(p)))&(p[:,2]>.035) if under==3 else ok
    p=scalp(n,mask);r=np.random.default_rng(SEED+1+under);nl=520;c=p[r.choice(len(p),nl,replace=False)];_,l=cKDTree(c).query(p)
    lj=r.normal(size=nl)*(13+9*smooth(c[:,1],.10,.15));hd=front(c);fz=smooth(hd,.055,.012)*smooth(c[:,2],.0,.03);LR=(.034+.030*fz)*np.exp(r.normal(size=nl)*.28)*(1+.8*arcw(c));nape=smooth(c[:,2],-.02,-.07)
    dt=np.linalg.norm(TIE-c,axis=1);LL=np.minimum((.0040+(.0036+.0040*smooth(c[:,2],.03,.075)*smooth(c[:,1],.16,.05))*smooth(dt,.045,.130)-.0022*nape)*np.exp(r.normal(size=nl)*.22),.0108)   # hair that starts near the tie lies lowest: the visible layer runs all the way from the hairline
    cz=smooth(c[:,2],.068,.082)*smooth(c[:,0],-.016,-.004)*(1-smooth(c[:,0],.018,.034));LL=LL*(1-cz)+np.minimum(LL,.0062)*cz   # the crown between parting and knot stays flat
    if under==4: LL=.0030+.0030*r.random(nl);lj=r.normal(size=nl)*8
    elif under==6: LL=.0024+.0034*r.random(nl)
    elif under: LL=.0021+.0014*r.random(nl);LR=LR*.75
    d=d0field(p,lj[l]+r.normal(size=len(p))*3);P=march(p,d,LR[l]*(1+.06*r.normal(size=len(p))),LL[l]*(1+.10*r.normal(size=len(p))));cd=d0field(c,lj);CP=march(c,cd,LR,LL*1.06)
    K=36;P=resample(P,K);CP=resample(CP,K);t=np.linspace(0,1,K)[None,:,None];CP=CP+vn3(CP,34,5)*.0016*np.sin(np.pi*t)
    a=((.42+.42*r.random(nl))*(1-.40*smooth(c[:,1],.10,.15)*(r.random(nl)<.75)))[l][:,None,None]*smooth(t,.02,.45)*near(P,CP[l]);P=P*(1-a)+CP[l]*a
    c2=r.choice(len(p),int(len(p)/(26*max(DEN,.35))),replace=False);best=cKDTree(np.c_[p[c2],l[c2]*.05]).query(np.c_[p,l*.05])[1];a=(.35+.5*r.random(len(c2)))[best][:,None,None]*smooth(t,.05,.6)*near(P,P[c2][best]);P=P*(1-a)+P[c2][best]*a
    P=lap(P,2);ring=N(np.stack([P[:,-5,0]-TIE[0],P[:,-5,1]-TIE[1],P[:,-5,2]*0],1))*.008;P[:,-1]=TIE+BK*.004+ring*.6
    P+=r.normal(size=(len(P),1,3))*.0004*np.sin(np.pi*t);return wave(P,r),l
# ---------------------------------------------------------------- 2 lock builder
def spline(pts,K=48,sm=2):
    pts=np.asarray(pts,float);s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(pts,axis=0),axis=1)**.5)];G=CubicSpline(s/s[-1],pts,bc_type='natural')(np.linspace(0,1,240))[None];G=resample(G,K);return lap(G,sm)[0]
def frame(G,twist=0.):
    T=N(np.gradient(G,axis=0));O=H.nrm(G);far=smooth(H.sdk(G),.03,.06)[:,None];O=N(O*(1-far)+N(G-C)*far);O=N(O-(O*T).sum(1,keepdims=True)*T)
    for _ in range(4): O[1:-1]=O[:-2]*.25+O[1:-1]*.5+O[2:]*.25
    O=N(O-(O*T).sum(1,keepdims=True)*T);B=np.cross(T,O);a=twist*np.linspace(-.5,.5,len(G))[:,None];return T,O*np.cos(a)+B*np.sin(a),B*np.cos(a)-O*np.sin(a)
def lock(G,w,ns,seed,name='lock',flat=.38,tip=True,K=40,rootr=.0035,rise=.22,fingers=None,lenv=.22,twist=0.,frizz=.00035,rogue=.035,r=1.,gap=.0009,root=True,open_=.30,dens=True,wp=None):
    """strands of one lock around the guide G (k,3); w half width in metres; pointed fingers at the free end, or gathered when tip is False"""
    ns=max(3,int(ns*DEN)) if dens else ns;q=np.random.default_rng(seed);G=spline(G,64,1);T,O,B=frame(G,twist);u=np.linspace(0,1,64)
    W=(np.interp(u,[0,.12,.35,.6,.8,.92,1],[.55,.78,1,.92,.62,.34,.12]) if tip else np.interp(u,[0,.15,.4,.75,1],[.55,.8,1,.85,.45])) if wp is None else np.interp(u,*wp)
    a=q.random(ns)*6.283;rr=q.random(ns)**.55;xy=np.stack([np.cos(a)*rr,np.sin(a)*rr],1);nc=fingers or max(3,int(4+w*2300*min(1,DEN**.5*1.2)));ca=q.random(nc)*6.283;cr=q.random(nc)**.5*.85;cc=np.stack([np.cos(ca)*cr,np.sin(ca)*cr],1);f=cKDTree(cc).query(xy)[1]
    LC=1-lenv*q.random(nc)**1.3*(.35+.65*np.linalg.norm(cc,axis=1));Ls=(LC[f]*(1-np.abs(q.normal(size=ns))*.06)).clip(.35,1) if tip else np.ones(ns)
    v=np.linspace(0,1,K)[None]*Ls[:,None];x=v*63;i=x.astype(int).clip(0,62);fr=(x-i)[...,None];pk=lambda A:A[i]*(1-fr)+A[i+1]*fr
    wv=pk(W[:,None])[...,0]*w;g=(.22+.60*smooth(v,.03,.6)+(.17*smooth(v/Ls[:,None],.7,1.) if tip else 0));cx=cc[f];spr=np.maximum(wv,w*open_*smooth(v,.3,.9) if tip else 0)
    wob=np.stack([np.interp(v.ravel(),u,vn3(np.stack([u*0+j*3.7,u*7,u*0+seed%97],1),1.,seed*7+j)[:,0]).reshape(v.shape)*0 for j in range(1)],0)[0]
    ph=q.random((nc,2,2))*6.283;fq=q.uniform(2.,6.,(nc,2));am=(.10+.16*q.random((nc,2)))*w;wx=np.sin(v*fq[f][:,:1]+ph[f][:,:1,0])*am[f][:,:1];wy=np.sin(v*fq[f][:,1:]+ph[f][:,1:,0])*am[f][:,1:]
    ox=cx[:,:1]*spr+(xy-cx)[:,:1]*wv*(1-g)+wx*smooth(v,.1,.5);oy=(cx[:,1:]*spr+(xy-cx)[:,1:]*wv*(1-g)+wy*smooth(v,.1,.5))*flat+(1-ox**2/(w*w+1e-9)).clip(-1,1)*w*.10
    P=pk(G)+pk(B)*ox[...,None]+pk(O)*oy[...,None];P=wave(P+q.normal(size=(ns,1,3))*frizz*smooth(v,0,.6)[...,None],q,frizz*.9)
    k=np.where(q.random(ns)<rogue)[0]
    if len(k): P[k]+=(q.normal(size=(len(k),1,3))*.0022+vn3(P[k]+q.random((len(k),1,3)),32,seed+3)*.0018)*smooth(v[k],.12,.9)[...,None]
    if not tip and name!='knot' and name!='olock': FG.append(G)
    if root:   # every strand grows out of its own point of the scalp close to the guide root
        rp=G[0]+(B[0]*(xy[:,:1]*rootr*1.5)+N(np.cross(B[0],H.nrm(G[0])))*(xy[:,1:]*rootr));d,j=H.treek.query(rp);rp=H.Sk[j]+H.Skn[j]*0;b=1-smooth(v,0,rise);P=P+(rp-P[:,0])[:,None]*b[...,None]
    P=H.push(P,np.minimum(gap,.0002+v*.02));add(name,P,rvar(q,ns)*r,.45 if tip else .1,.12 if tip else .5);return G
def PX(pts,sm=3):   # (px,py,out mm) of photo34 -> 3D; the depth along the view rays is smoothed, the picture position is kept
    P=H.cast([p[:2] for p in pts],[p[2]/1000 for p in pts]);d=N(P-Photo.pos);t=np.linalg.norm(P-Photo.pos,axis=1)
    for _ in range(sm): t[1:-1]=.25*t[:-2]+.5*t[1:-1]+.25*t[2:];t[-1]=.5*t[-1]+.5*(2*t[-2]-t[-3])
    return Photo.pos+d*t[:,None]
def mir(G,rootx=.013):
    M=G*np.array([-1,1,1]);u=np.linspace(0,1,len(M))[:,None];return M+(np.array([[rootx-M[0,0],0,0]]))*(1-smooth(u,.18,.62))   # keep the whole roll on his left of the parting
def shell(az,z,out):
    """point `out` metres above the skull at azimuth az (degrees, his left positive) and height z"""
    r=np.linspace(.0,.17,680);a=np.radians(az);Pq=np.array([np.sin(a),-np.cos(a),0])*r[:,None]+np.array([0,CY,z]);return Pq[min((H.sdk(Pq)<out).sum(),679)]
_top=H.Sk[(H.Sk[:,2]>.040)&(H.Sk[:,1]<.13)];rt=lambda x,y:_top[np.hypot(_top[:,0]-x,_top[:,1]-y).argmin()]   # scalp point seen from above
def jig(G,seed,a): # smooth low frequency variation of a guide
    q=np.random.default_rng(seed);u=np.linspace(0,1,len(G))[:,None];return G+(q.normal(size=(1,3))*a*np.sin(np.pi*u)+q.normal(size=(1,3))*a*.8*np.sin(2*np.pi*u)+q.normal(size=(1,3))*a*u**2)
def to_tie(G,lift=.0108):
    """finish a guide with a cubic on the shell that arrives at the tie from its own side, no loops"""
    G=spline(G,40,1);p=G[-1];d=N(G[-1]-G[-4]);v=TIE-p;L=np.linalg.norm(v);d=N(d+N(v)*.35);u=np.linspace(0,1,14)[1:,None];e=N(v*np.array([1,1,.2])+np.array([0,0,.4])*L)
    P=(1-u)**3*p+3*(1-u)**2*u*(p+d*L*.42)+3*(1-u)*u*u*(TIE-e*L*.30)+u**3*TIE;h0=H.sdk(G[-1:])[0];w=smooth(np.linalg.norm(P-TIE,axis=1),.006,.03)
    for _ in range(3): P=P+H.nrm(P)*((h0*(1-u[:,0])+lift*u[:,0]-H.sdk(P))*w)[:,None]
    return np.concatenate([G[:-1:3],G[-1:],P[1::2]])
# ---------------------------------------------------------------- 3 locks traced on photo34 (px, py, outward mm)
T_=[ # name, points, half width mm, strands, tip, flat
 # crown flow, from behind the parting back to the tie
 ('A1',[(503,283,0),(506,255,9),(488,212,13),(445,182,14),(392,170,14),(338,166,13),(285,170,12),(238,186,12),(205,215,12),(180,240,11)],5.5,650,0,.35),
 ('A2',[(498,281,0),(492,246,9),(466,208,14),(422,189,15),(372,180,15),(312,187,14),(262,206,13),(216,230,12),(176,243,11)],5.5,700,0,.35),
 ('A3',[(494,279,0),(480,238,10),(452,210,14),(402,201,15),(344,202,15),(292,216,14),(250,233,13),(208,246,12),(172,246,11)],5.2,700,0,.35),
 ('A4',[(491,277,0),(473,238,10),(434,214,15),(374,210,16),(322,219,15),(282,241,14),(240,263,13),(198,268,12),(163,254,11)],5.0,650,0,.35),
 ('A7',[(488,277,0),(462,240,11),(418,226,13),(368,232,12),(318,252,11),(268,262,11),(220,272,10),(176,274,10),(148,262,10)],4.6,520,0,.35),
 # the big front roll: from the parting over the temple
 ('B1',[(499,277,0),(492,252,11),(471,236,17),(441,229,19),(411,236,19),(380,250,18),(346,266,17),(308,288,16),(268,313,14),(230,337,13),(196,349,12),(165,348,11),(140,337,10)],4.6,900,0,.40),
 ('B2',[(497,275,0),(484,250,12),(456,238,18),(425,241,19),(394,258,18),(364,290,16),(335,330,14),(306,371,13),(280,406,12),(249,438,11),(216,466,9),(190,485,6),(160,501,5),(126,514,6),(92,526,8)],4.0,650,1,.45),
 ('B3',[(495,275,0),(479,252,11),(451,243,16),(421,250,17),(396,272,16),(375,301,15),(350,332,13),(324,367,12),(298,403,11),(272,433,9),(247,455,7),(225,474,6)],4.4,650,1,.42),
 ('B3b',[(493,275,0),(474,255,10),(446,250,14),(416,264,15),(388,292,14),(362,322,13),(334,357,11),(304,392,10),(274,418,9),(238,432,8),(200,446,7),(170,455,7)],4.4,650,1,.42),
 ('B4',[(491,276,0),(472,258,9),(448,255,13),(428,270,13),(414,298,12),(400,332,11),(380,368,9),(352,406,8),(327,440,7),(308,474,7),(292,506,7),(272,545,7),(252,592,6)],3.6,430,1,.50),
 ('B5',[(490,277,0),(470,260,9),(447,259,12),(426,280,12),(410,312,11),(388,347,10),(362,386,9),(340,421,8),(324,456,8),(311,492,8),(303,532,7),(301,572,7),(308,606,6)],2.8,260,1,.55),
 ('B6',[(488,277,0),(468,259,8),(448,258,11),(434,280,11),(426,310,10),(416,345,8),(406,380,7),(398,412,6),(392,440,6),(387,466,5)],3.1,420,1,.55),
 ('B7',[(485,279,0),(466,263,7),(447,268,9),(433,298,8),(428,330,7),(430,364,6),(438,396,5),(448,422,5),(457,446,5),(466,476,4)],1.7,150,1,.6),
 ('B7b',[(489,276,0),(468,262,8),(444,266,11),(428,292,11),(417,326,9),(404,360,8),(390,392,7),(374,416,6),(352,436,6)],2.6,230,1,.55),
 # temple coverage below the roll
 ('C1',[(470,262,5),(430,262,13),(392,284,14),(352,318,13),(306,352,12),(262,378,11),(224,396,10),(186,410,9),(152,414,8)],4.8,620,0,.40),
 ('C2',[(466,266,5),(420,280,12),(376,318,12),(330,360,11),(284,394,10),(240,416,9),(204,434,8),(168,448,8),(134,464,8),(104,484,9),(84,506,10)],3.8,480,1,.45),
 ('C3',[(472,268,4),(432,282,11),(396,318,11),(358,358,10),(318,394,9),(284,424,8),(252,450,7),(224,474,6),(200,496,5)],4.0,460,1,.45),
 ('C4',[(474,268,4),(436,288,10),(404,324,10),(372,360,9),(338,392,8),(306,418,7),(284,446,6),(266,478,5),(254,512,5),(246,548,5)],3.6,420,1,.45),
 ('C5',[(462,262,5),(414,258,14),(366,276,15),(318,302,14),(274,332,13),(236,362,12),(200,384,10),(164,398,9)],4.6,560,0,.40),
 ('F1',[(429,290,0),(398,308,6),(350,326,8),(306,345,8),(262,368,8),(215,392,8),(170,408,7),(135,408,7)],6.0,700,0,.35),
 ('F2',[(330,385,5),(292,408,6),(255,428,6),(218,443,6),(186,452,5),(158,458,5),(134,470,6),(112,492,7)],3.4,420,1,.45),
 ('F3',[(446,284,1),(414,294,6),(380,318,7),(338,346,7),(300,376,7),(262,400,7),(222,420,7),(180,434,6),(146,440,6)],5.0,560,0,.35),
 ('S1',[(266,430,3),(254,470,3),(247,510,3),(246,555,3),(252,604,3)],1.2,80,1,.6),
 # his left of the parting
 ('D1',[(505,284,0),(520,264,8),(543,264,12),(557,284,12),(562,316,11),(560,350,9),(550,381,7),(538,406,6),(522,428,5)],1.8,200,1,.6),
]
G_={}
def trace(e,k,dn=1.,dw=1.,nm='lock'):
    n,pts,w,ns,tip,fl=e;G=PX(pts);G_[n]=G;n[0]!='A' and twigs(G,w,k,tip,nm);hid=n[0]=='C' or n=='F3';G=G[1:] if hid else G;return lock(G if tip else to_tie(G),w/1000*dw,int(ns*dn),1000+k,nm,root=not hid,rootr=.0062 if n[0]=='D' else .0035,flat=fl,tip=bool(tip))
def twigs(G,w,k,tip,nm,n=3):   # thin companions that leave the big lock and break its outline
    q=np.random.default_rng(9000+k);U=spline(G,40,1);out=H.nrm(U)
    for j in range(n): g=jig(U,9100+k*10+j,.0016+.0005*w)+out*(smooth(np.linspace(0,1,40),.25,.6)*(1-smooth(np.linspace(0,1,40),.8,1.)*.6))[:,None]*q.uniform(.0005,.0035);g=g[:int(40*q.uniform(.72,1.))];lock(g[::4],q.uniform(.0005,.0014),int(q.integers(14,60)),9200+k*10+j,nm+'tw',flat=.7,lenv=.45,fingers=3)
for k,e in enumerate(T_): trace(e,k)
# his left: roots spread over 4 cm of the parting, 1.5-2 cm rise, then a fan of separate locks. (root x,y mm), (azimuth, z mm, out mm)..., half width mm, strands, tip, flat
LT=[
 ('U1',None,[(39,50,0),(43,61,7),(51,73,12),(64,83,12),(84,89,11),(106,92,10)],5.0,560,0,.36),
 ('U2',None,[(46,31,0),(50,46,6),(58,60,10),(73,69,11),(91,74,10),(110,80,10)],5.0,560,0,.36),
 ('U3',(9,17),[(19,84,11),(26,95,16),(38,101,17),(54,100,15),(70,94,12),(85,87,11),(98,81,11)],5.8,820,0,.36),
 ('U4',(9,22),[(20,90,12),(27,99,15),(39,104,15),(54,105,14),(71,102,12),(86,95,11),(99,88,11)],5.8,820,0,.36),
 ('U5',(8,28),[(23,96,12),(32,105,14),(47,110,14),(65,110,13),(84,105,12),(99,97,11)],5.8,820,0,.36),
 ('R1',(9,20),[(15,80,9),(24,87,15),(37,78,18),(49,60,19),(60,46,17),(73,38,14),(89,37,12),(104,43,11)],4.8,720,0,.40),
 ('R2',(10,16),[(12,73,9),(19,81,15),(34,69,16),(46,49,16),(57,33,14),(71,23,11),(87,18,10),(103,22,10)],4.6,640,0,.40),
 ('R6',(12,13),[(16,69,6),(24,70,9),(34,54,11),(43,34,11),(53,16,9),(69,6,8),(86,6,8),(102,9,8)],4.6,560,0,.38),
 ('K5',(9,24),[(15,84,10),(25,91,15),(40,81,19),(53,61,21),(65,41,19),(76,23,16),(87,8,17),(96,-3,22),(103,-13,28)],3.4,430,1,.45),
 ('K4',(10,22),[(15,82,10),(23,88,16),(34,80,20),(44,61,23),(50,41,24),(49,20,26),(46,3,29),(43,-6,31)],3.2,400,1,.45),
 ('K8',(10,19),[(13,77,11),(21,86,17),(35,75,18),(47,55,18),(56,35,16),(63,16,13),(69,0,11),(73,-16,13)],3.2,380,1,.45),
 ('K3',(11,17),[(11,74,11),(17,84,17),(28,80,19),(41,55,20),(45,34,20),(43,12,20),(40,-9,20),(41,-26,19)],3.2,400,1,.45),
 ('K9',(9,21),[(14,80,10),(23,86,15),(37,77,17),(49,58,18),(59,36,16),(66,14,12),(71,-6,11),(75,-24,12)],2.3,260,1,.5),
 ('K10',None,[(52,17,0),(57,12,6),(63,-1,8),(69,-17,8),(73,-34,9)],1.7,170,1,.55),
 ('K11',None,[(56,20,0),(68,16,8),(82,8,10),(95,3,17),(104,-10,24)],1.8,170,1,.55),
 ('K6',(12,15),[(11,72,10),(17,82,16),(27,76,18),(37,59,17),(43,45,15),(49,24,12),(53,3,10),(55,-18,9),(55,-40,9)],2.8,330,1,.5),
 ('K1',(12,13),[(11,70,10),(16,79,16),(25,75,18),(32,56,17),(36,28,13),(34,7,10),(35,-12,9),(38,-24,10)],2.9,330,1,.5),
 ('K2',(13,11),[(11,68,9),(16,75,14),(24,70,16),(30,54,14),(32,40,12),(31,26,9),(28,8,7),(27,-3,7)],2.0,200,1,.55),
 ('K7',(12,14),[(15,74,9),(22,78,14),(32,66,17),(39,45,17),(42,20,14),(43,-6,11),(45,-32,10),(49,-55,9)],1.2,70,1,.6),
]
def left(e,k):
    n,xy,pts,w,ns,tip,fl=e;G=np.array(([rt(xy[0]/1000,xy[1]/1000)] if xy else [])+[shell(a,z/1000,o/1000) for a,z,o in pts]);G=lap(spline(G,30,1)[None].copy(),3)[0];G_[n]=G;n[0]!='U' and twigs(G if n in('K10','K11') else G[4:],w,60+k,tip,'mlock',3 if tip else 2);lock(G if tip else to_tie(G),w/1000,ns,2100+k,'mlock',root=True,rootr=.0050,rise=.16,flat=fl,tip=bool(tip),lenv=.34)
for k,e in enumerate(LT): left(e,k)
# crown: wide flat locks close to the skull; they leave the parting sideways, lie over each other and turn back under the wrap into the tie.
# Seen from the front they run across the view, so the light from behind does not turn them into a pale fringe below the knot
for k,(x,y,hd,R,lf,w) in enumerate([(8,34,64,.042,.0124,6.0),(7,41,58,.040,.0108,6.0),(6,49,50,.037,.0092,6.0),(5,58,38,.040,.0078,5.6),(4,68,20,.050,.0070,5.6),(3,31,-60,.036,.0096,5.6),(2,40,-52,.036,.0088,5.6),(2,50,-42,.038,.0080,5.6),(1,61,-26,.045,.0074,5.6)]):
    p=rt(x/1000,y/1000)[None];a=np.radians(hd);n=H.nrm(p);d=N(np.array([[np.sin(a),np.cos(a),0.]])+n*.9);G=resample(march(p,d,np.array([R]),np.array([lf])),18)[0];lock(jig(G,2160+k,.0010),w/1000,640,2170+k,'mlock',flat=.26,tip=False,rootr=.0060,rise=.20,wp=([0,.15,.4,.8,1],[.6,.9,1.05,1.05,.85]))
flow_build()
# loose locks combed over the base on the sides, the crown and the back
def olocks(c,gap,nmax,seed,lift,w,jit,R=(.034,.035)):
    q=np.random.default_rng(seed);sel=[]
    for i in range(len(c)):
        if all(np.linalg.norm(c[i]-c[j])>gap for j in sel): sel.append(i)
        if len(sel)>=nmax: break
    cs=c[sel];m=len(cs);CP=resample(march(cs,d0field(cs,q.normal(size=m)*jit),(R[0]+R[1]*q.random(m))*(1+.6*arcw(cs)),q.uniform(*lift,m)),16)
    for j in range(m): lock(jig(CP[j],seed+100+j,.0013),q.uniform(*w),int(q.uniform(170,330)),seed+200+j,'olock',flat=q.uniform(.3,.55),tip=False,rootr=.0055,rise=.3,twist=q.normal()*.35)
q=np.random.default_rng(SEED+20);dz=lambda p:p[:,2]-hairline(p);aa=lambda p:np.abs(az_(p))
olocks(scalp(3000,lambda p:(dz(p)>.003)&(dz(p)<.016)&(aa(p)>97),q),.0088,44,2600,(.0062,.0092),(.0024,.0046),7)      # nape and behind the ears, long and combed up
olocks(scalp(2500,lambda p:(p[:,2]>.010)&(aa(p)>34)&(aa(p)<97)&(dz(p)<.034)&(dz(p)>np.interp(aa(p),[34,50,62,97],[.013,.015,.010,.006])),q),.0105,30,2900,(.0062,.0090),(.0022,.0042),14)   # temples
print('traced','%.1fs'%(time.time()-t0))
# ---------------------------------------------------------------- 3b the combed base below all of that
P,l=base(int(42000*DEN));P=P[even(P)];P=H.push(P,np.linspace(.0002,.0012,P.shape[1])[None]*np.ones((len(P),1)));fine=lambda P:.55+.45*np.maximum(smooth(P[:,0,2]-hairline(P[:,0]),.001,.012),smooth(np.abs(az_(P[:,0])),56,64));add('base',P,rvar(rng,len(P))*fine(P),.10,.5);P2=np.concatenate([base(int(22000*DEN),1)[0],base(int(13000*DEN),2)[0],base(int(17000*DEN),3)[0],base(int(15000*DEN),4)[0],base(int(9000*DEN),5)[0],base(int(9000*DEN),6)[0]]);P2=P2[even(P2)];add('base',H.push(P2,.0004),rvar(rng,len(P2))*fine(P2),.10,.5);print('base',len(P),'%.1fs'%(time.time()-t0))
# ---------------------------------------------------------------- 4 topknot: the tail folded over itself, strands run like the ribs of a lemon from the front of the base over the dome to the back
q=np.random.default_rng(SEED+40);RX,RY,RZ=.0415,.0395,.0300
def rib(psi,sw,rad,low=.80,phi=0.,wb=0.,K=40,l0=.09,l1=.93,seed=0):
    lam=np.linspace(l0,l1,K)*np.pi;ps=np.radians(psi+sw*(lam/np.pi-.5)*2+wb*np.sin(lam*2+seed));c,s=np.cos(np.radians(phi)),np.sin(np.radians(phi));sl=np.sin(lam)**.72
    x=RX*np.sin(ps)*sl*rad;y=-RY*np.cos(lam)*rad;z=RZ*np.cos(ps)*sl*rad-RZ*low*(1-np.sin(lam)**.9);X=x*c-y*s;Y=x*s+y*c;Zu=N(np.array([0,.16,1.]));Yu=N(np.array([0,1,-.16]));P=BC+X[:,None]*np.array([1.,0,0])+Y[:,None]*Yu+z[:,None]*Zu
    if l0<.2: P=np.concatenate([[P[0]*.45+BC*.55-Zu*.006,P[0]*.8+BC*.2-Zu*.003],P[1:]])
    if l1>.9: P=np.concatenate([P[:-1],[P[-1]*.8+BC*.2-Zu*.003,P[-1]*.45+BC*.55-Zu*.006]])
    return P
PHI=-9.
for j in range(15): lock(rib(-112+224*j/14+q.normal()*4,q.normal()*10,.80+.05*q.random(),phi=PHI,seed=j),.0085,560,3000+j,'knot',flat=.42,tip=False,root=False,gap=.002)
for j in range(24):
    ps=-114+228*(j+.5)/24+q.normal()*5;lock(rib(ps,q.normal()*22,.955+.075*q.random(),phi=PHI+q.normal()*7,wb=q.normal()*8,seed=j),.0046+.0036*q.random(),int(300+240*q.random()),3100+j,'knot',flat=.30+.2*q.random(),tip=False,root=False,gap=.002)
def coil(a0,a1,r,h0,h1,K=36,ax=1.):
    a=np.radians(np.linspace(a0,a1,K));u=np.linspace(0,1,K);return BC+np.stack([np.sin(a)*RX*r,-np.cos(a)*RY*r,h0+(h1-h0)*u+.002*np.sin(3*a)],1)
for j,(a0,a1,r,h0,h1,w) in enumerate([(-30,215,.90,-.021,-.018,.0052),(150,390,.92,-.018,-.022,.0055),(60,250,.98,-.014,-.010,.0042),(200,330,1.0,-.012,-.018,.0040)]): lock(coil(a0,a1,r,h0,h1),w,430,3200+j,'knot',flat=.8,tip=False,root=False,gap=.002)
for j in range(12):
    a=np.radians(90+30*j+q.normal()*8);d=np.array([np.cos(a),np.sin(a),0]);w=.5+.5*np.sin(a);g=np.array([TIE+d*.011-BK*.004,TIE+d*.015+BK*.006,BC+d*np.array([.030,.030,0])+np.array([0,0,-.022+.003*w]),BC+np.array([d[0]*np.cos(.5)-d[1]*np.sin(.5),d[1]*np.cos(.5)+d[0]*np.sin(.5),0])*.0385+np.array([0,0,-.010]),BC+np.array([d[0]*np.cos(1.2)-d[1]*np.sin(1.2),d[1]*np.cos(1.2)+d[0]*np.sin(1.2),0])*.037+np.array([0,0,.004])]);lock(g,.0052,330,3250+j,'knot',flat=.6,tip=False,root=False,gap=.002)
Bx=np.array([1.,0,0]);By=N(np.cross(BK,Bx))
for j in range(11):
    h=.0015+.0165*(j+.5)/11;r=.0185+.0065*np.sin(np.pi*(j+.5)/11)+q.normal()*.0010;a=np.radians(np.linspace(0,q.uniform(210,320),34)+q.uniform(0,360));c0=TIE+BK*h+np.array([0,.0015,0]);tl=q.normal(size=2)*.0035
    lock(c0+np.cos(a)[:,None]*Bx*r*1.12+np.sin(a)[:,None]*By*r+BK*(tl[0]*np.cos(a)+tl[1]*np.sin(a)+.003*np.linspace(-1,1,34))[:,None],q.uniform(.0036,.0056),330,3270+j,'knot',flat=.55,tip=False,root=False,gap=.002)
VF=Photo.Rm[2]
def plane(pts,at=None):   # photo pixels on the plane through `at` that faces the camera; third value moves toward the camera (mm)
    at=BC if at is None else at;d=Photo.ray([p[:2] for p in pts]);s=((at-Photo.pos)@VF)/(d@VF);return Photo.pos+d*s[:,None]-VF*np.array([p[2] for p in pts])[:,None]/1000
def shell2(pts,off=.0185,gapk=.0045):   # first hit of the hair volume: skull shell or knot ellipsoid
    d=Photo.ray([p[:2] for p in pts]);t=np.linspace(.95,1.4,1400);P=Photo.pos+d[:,None]*t[None,:,None];ex=np.array([.16,1.])/np.hypot(.16,1.);w=P-BC;y=w[...,1]*ex[1]-w[...,2]*ex[0];z=w[...,1]*ex[0]+w[...,2]*ex[1]
    e=(np.sqrt((w[...,0]/RX)**2+(y/RY)**2+(z/RZ)**2)-1)*RZ-gapk;f=np.minimum(H.sdk(P)-off-np.array([p[2] for p in pts])[:,None]/1000,e);j=np.where((f<0).any(1),(f<0).argmax(1),f.argmin(1));t=t[j]
    for _ in range(3): t[1:-1]=.25*t[:-2]+.5*t[1:-1]+.25*t[2:]
    return Photo.pos+d*t[:,None]
# the wrap that crosses the front of the base and runs down behind the crown
an=np.radians(np.array([95,66,40,16,-8,-28]));hd_=np.array([-.013,-.0085,-.0045,-.0020,-.0025,-.0060]);rr_=np.array([.98,1.07,1.13,1.15,1.16,1.17]);w0=BC+np.stack([np.sin(an)*RX*rr_,-np.cos(an)*RY*rr_,hd_],1)
lock(np.concatenate([w0,shell2([(236,158,1),(216,184,1),(192,216,0),(166,246,-2),(148,268,-5),(128,296,-7),(108,322,-8),(86,356,-8),(70,396,-8),(63,436,-8),(68,468,-8)])]),.0040,700,3300,'knot',flat=.55,tip=True,root=False,wp=([0,.1,.4,.55,.75,.9,1],[.6,.9,1,1,.8,.42,.12]))
E_=[([(262,160,24),(222,161,26),(178,164,27),(136,182,27),(100,212,27),(80,242,27),(72,272,27)],.0030,240),([(384,140,10),(402,124,8),(416,102,6),(424,78,4),(420,60,2),(402,53,0),(372,60,-4)],.0013,60),([(262,92,30),(243,72,30),(222,57,28),(204,48,26),(193,54,24),(188,74,22)],.0014,70),
 ([(355,60,20),(338,46,20),(322,38,18),(300,30,14),(282,31,12)],.0012,40),([(196,132,16),(178,112,16),(160,122,16),(152,146,16),(160,170,16)],.0008,14),([(230,60,6),(262,28,6),(300,8,6),(336,20,4),(356,50,2)],.0004,3),([(200,70,10),(166,86,10),(150,120,10),(134,160,10),(130,190,10)],.0006,6)]
for j,(p,w,ns) in enumerate(E_): lock(plane(p),w,ns,3400+j,'knot',flat=.6,tip=True,root=False,gap=.002)
# pointed ends that leave the flow of the knot along its tangent
for j in range(15):
    ps=q.uniform(-100,100);g=rib(ps,q.normal()*22,1.02,phi=PHI+q.normal()*8,l0=.35,l1=q.uniform(.55,.86) if j%3 else .5,seed=j)
    if j%3==0: g=rib(ps,q.normal()*22,1.02,phi=PHI,l0=.62,l1=q.uniform(.16,.32),seed=j)
    T=N(g[-1]-g[-5]);O=N(g[-1]-BC);L_=q.uniform(.012,.034);b=N(np.cross(T,O))*q.normal()*.35;tail=np.array([g[-1]+(T*u+(O*.25+b)*u*u*.9+np.array([0,0,-.30])*u**3)*L_ for u in (.33,.66,1.)]);lock(np.concatenate([g[::6],tail]),q.uniform(.0007,.0022),int(q.integers(16,95)),3500+j,'knot',flat=.55,root=False,gap=.002,lenv=.4)
for j in range(int(70*DEN**.5)+20):   # single hairs that arc around the knot
    a,b=sorted(q.uniform(.12,.95,2));b=max(b,a+.25);g=rib(q.uniform(-105,105),q.normal()*45,1.03+.30*q.random()**2.2,phi=PHI+q.normal()*25,wb=q.normal()*12,l0=.2+a*.6,l1=min(.89,.2+b*.7),seed=j);g[0]=g[0]*.8+BC*.2;nh=int(q.integers(1,4));hang=((g[:,1]<BC[1]-.012)&(np.abs(g[:,0])<.038)&(g[:,2]<BC[2]+.016)).any()
    if not hang: lock(g[::6],.0006,nh,3700+j,'knotfly',root=False,gap=.002,dens=False,r=.8/RS**.5,fingers=1)
print('knot','%.1fs'%(time.time()-t0))
# ---------------------------------------------------------------- 5 short sideburn hair
def sideburn(n):
    p=scalp(n,lambda p:(lambda a,d:(a>50)&(a<76)&(p[:,2]<.012)&(d>0)&(rng.random(len(p))<np.clip(.06+d/np.where(p[:,2]<-.012,.024,.012),0,1)))(np.abs(az_(p)),p[:,2]-hairline(p)+vn3(p,300,8)[:,0]*.0025))
    q=np.random.default_rng(SEED+5);m=H.nrm(p);s=np.sign(p[:,:1]);ln=(.007+.010*smooth(p[:,2],-.04,.005)+.010*q.random(n)**1.5)[:,None];d=N(np.stack([p[:,0]*0,.02+.13*q.normal(size=n)+.30*smooth(p[:,2],-.015,.010),p[:,0]*0-1],1));P=[]
    for t in np.linspace(0,1,12): P.append(p+d*ln*t+m*(.0006+.0030*np.sin(np.pi*min(1,t*1.1)))+np.array([0,-.10,0])*ln*t*t*.5)
    P=np.stack(P,1);c=q.choice(n,max(4,n//16),replace=False);j=cKDTree(p[c]).query(p)[1];t=np.linspace(0,1,12)[None,:,None];return H.push(P*(1-.55*t)+P[c][j]*.55*t,.0004)
P=sideburn(int(4000*DEN));P=P[~((H.S.shape[0]>0)&(H.sd(P)[:,2:]<-.0002).any(1))];_d,_i=H.tree.query(P.reshape(-1,3));P=P[~(H.Sear[_i]&(_d<.004)).reshape(P.shape[:2])[:,2:].any(1)];add('side',P,rvar(rng,len(P))*.85,.6,.12)
# ---------------------------------------------------------------- 6 wisps
q=np.random.default_rng(SEED+60);yb=lambda pts,y:np.array([(lambda d,yy:Photo.pos+d*((yy-Photo.pos[1])/d[1]))(Photo.ray([p])[0],yy) for p,yy in zip(pts,np.broadcast_to(y,len(pts)))])
for j,(p,y,w,ns) in enumerate([([(168,500),(142,545),(126,600),(112,660),(106,715),(114,765),(136,812)],.150,.0016,50),([(205,560),(192,610),(182,660),(182,705),(192,745),(216,786)],.140,.0018,70),([(215,590),(205,640),(200,680),(214,720),(232,752)],.130,.0013,40),([(150,470),(118,510),(108,540),(112,585),(130,610)],.150,.0010,24)]): lock(yb(p,y),w,ns,4000+j,'nape',root=False,lenv=.45)
for j in range(19):
    s=q.choice([-1,1]);a=q.uniform(104,178);ar=np.radians(a);z0=np.interp(a,HLa,HLz)+q.uniform(-.001,.010);r=np.linspace(.05,.13,200);Pq=np.array([s*np.sin(ar),-np.cos(ar),0])*r[:,None]+np.array([0,CY,z0]);k=(H.sdk(Pq)<0).sum().clip(0,199);p0=Pq[k];n=H.nrm(p0[None])[0];L_=q.uniform(.022,.092)*(1.1 if a>130 else .8)
    side=np.array([s*q.normal(.10,.22),q.normal(.12,.20),0]);c=q.normal()*.5;g=np.array([p0,p0+n*.006+np.array([0,.0,-.004]),p0+n*.010+np.array([0,0,-L_*.33])+side*L_*.15,p0+n*.011+np.array([0,0,-L_*.68])+side*L_*(.45+c*.3),p0+n*.009+np.array([0,0,-L_])+side*L_*(.7+c)])
    g[1:]+=(vn3(g[1:]+j*.37,45,j)*.0030*np.linspace(.3,1.6,4)[:,None]);lock(g,q.uniform(.0005,.0019),int(q.integers(6,70)),4100+j,'nape',lenv=.5,frizz=.0006,rootr=.004)
def onback(az,z,out):
    r=np.linspace(.04,.15,260);a=np.radians(az);Pq=np.array([np.sin(a),-np.cos(a),0])*r[:,None]+np.array([0,CY,z]);return Pq[min((H.sdk(Pq)<out).sum(),259)]
for j,(pts,w,ns) in enumerate([([(196,.088,.013),(199,.070,.016),(203,.035,.015),(204,-.005,.014),(202,-.045,.012),(200,-.078,.013)],.0019,120),([(215,.080,.013),(226,.058,.017),(236,.020,.017),(241,-.020,.017),(243,-.055,.022),(244,-.088,.026)],.0021,130),([(150,.082,.013),(140,.060,.017),(130,.024,.018),(122,-.012,.020),(117,-.045,.024),(116,-.086,.028)],.0022,140),([(168,.086,.013),(163,.064,.015),(160,.030,.014),(161,-.004,.013),(164,-.030,.012)],.0013,60),([(132,.080,.013),(118,.058,.016),(108,.030,.017),(103,.008,.020)],.0014,70)]): lock(np.array([onback(*p) for p in pts]),w,ns,4400+j,'nape',root=False,lenv=.4,flat=.5)
for j in range(10):
    s=q.choice([-1,1]);a=q.uniform(122,176);p0=onback(s*a,np.interp(a,HLa,HLz)+q.uniform(-.001,.008),.0004);n=H.nrm(p0[None])[0];tn=np.array([s*abs(np.cos(np.radians(a))),0,0])*q.choice([1,-1],p=[.6,.4]);L_=q.uniform(.030,.072);cu=q.uniform(-.15,1.0)
    g=np.array([p0,p0+n*.008+np.array([0,0,.001]),p0+n*.014+tn*L_*.28+np.array([0,0,-L_*.30]),p0+n*.013+tn*L_*.42+np.array([0,0,-L_*.68]),p0+n*.011+tn*L_*(.42-.35*cu)+np.array([0,0,-L_*1.0]),p0+n*.010+tn*L_*(.42-.95*cu)+np.array([0,0,-L_*(1.0-.05*cu)])]);lock(g,q.uniform(.0006,.0017),int(q.integers(10,70)),4500+j,'nape',lenv=.45,frizz=.0005,rootr=.004)
for j in range(15):   # short soft ends along the nape edge, close to the neck, so that the combed hair does not stop at a line
    s=q.choice([-1,1]);a=q.uniform(112,180);z0=np.interp(a,HLa,HLz)+q.uniform(-.002,.008);p0=shell(s*a,z0,.0003);L_=q.uniform(.010,.030);da=q.normal()*9;cu=q.normal()*7
    g=np.array([p0,shell(s*a+da*.2,z0-L_*.22,.0035),shell(s*a+da*.6+cu,z0-L_*.60,.0050),shell(s*a+da-cu*.4,z0-L_,.0035+.004*q.random())]);lock(g,q.uniform(.0008,.0024),int(q.integers(10,45)),4600+j,'nape',lenv=.6,frizz=.0009,rootr=.006,flat=.5,r=.8)
# long wisps in front of and behind the ears, both sides; the art shows them down to the jaw
for j,(p,o,w,ns) in enumerate([([(566,440),(571,500),(590,546),(622,582),(650,620),(656,655),(640,690)],None,.0008,16),([(560,470),(566,520),(584,560),(604,600),(600,640),(580,664)],None,.0006,10),([(572,400),(576,460),(572,520),(586,570),(612,604)],None,.0010,24)]): lock(yb(p,.050+.010*j+.010*np.sin(np.linspace(0,4.5,len(p))+j)-.015+.018*np.linspace(0,1,len(p))),w,ns,4300+j,'nape',root=False,lenv=.5)
# ---------------------------------------------------------------- 7 baby hair at the hairline, flyaways
n=int(5000*DEN);p=scalp(n,lambda p:(lambda d,a:(d>np.where(a<50,-.0022,-.004))&(d<.007)&((a<50)|((a>96)&(rng.random(len(p))<.45))))(p[:,2]-hairline(p)+vn3(p,240,9)[:,0]*.002,np.abs(az_(p))));m=H.nrm(p);q=np.random.default_rng(SEED+70);d=d0field(p,q.normal(size=n)*16);d[:,2]+=.55*(np.abs(az_(p))<50);d=N(d);nk=smooth(p[:,2],0,-.03)[:,None]*(q.random((n,1))<.35);d=d*(1-nk)+nk*N(np.stack([q.normal(size=n)*.5,q.random(n)*.5,q.random(n)*0-1],1));d=N(d-(d*m).sum(1,keepdims=True)*m*.8);ln=q.uniform(.004,.017,(n,1))*(1+1.1*nk*q.random((n,1)))
t=np.linspace(0,1,10);bend=N(np.cross(m,d))*q.normal(size=(n,1))*.35;P=p[:,None]+(d*ln)[:,None]*t[None,:,None]+(bend*ln)[:,None]*(t**2)[None,:,None]+(m*ln)[:,None]*(.12*np.sin(np.pi*t))[None,:,None];add('baby',H.push(P,.0002),rvar(q,n)*.55,.8,.1)
def fly(n,seed,amp,cut,lift):
    q=np.random.default_rng(seed);p=scalp(n,lambda p:(p[:,2]-hairline(p)>.004)&((np.abs(az_(p))<40)|(p[:,2]>.012)|(np.abs(az_(p))>100)),q);d=d0field(p,q.normal(size=n)*30);P=resample(march(p,d,.05*np.exp(q.normal(size=n)*.4),lift*np.exp(q.normal(size=n)*.35)),30,q.uniform(*cut,n));t=np.linspace(0,1,30)[None,:,None];nn=H.nrm(p)[:,None]
    P=P+(vn3(P+q.random((n,1,3))*.4,26,seed)*amp+q.normal(size=(n,1,3))*amp*.8+nn*np.abs(q.normal(size=(n,1,1)))*amp*1.3)*smooth(t,0,.9)*np.where(t>.0,1,0);P=H.push(P,.0012);return P[~((P[...,1]<-.022)|((P[...,1]<.030)&(P[...,2]<.045))).any(1)]
for a in ((int(520*DEN)+20,71,.0050,(.35,.95),.012),(int(260*DEN)+20,72,.0110,(.3,.8),.014),(int(420*DEN)+20,73,.0022,(.45,1.),.0125)): P=fly(*a);P=P[~((np.abs(P[...,0])<.042)&(P[...,1]>.015)&(P[...,1]<.140)&(P[...,2]>.080)).any(1)];add('stray',P,rvar(rng,len(P))*.78,.7,.1)
d_=H.V[:,2]-hairline(H.V)+vn3(H.V,300,31)[:,0]*.003;a_=np.abs(az_(H.V));sw=.85*smooth(d_,np.interp(a_,[0,30,45],[.005,.004,.002]),np.interp(a_,[0,30,45,100,140,180],[.030,.024,.014,.008,.011,.012]))*np.where((a_>50)&(a_<82)&(H.V[:,2]<.004),.40,1.)*(H.V[:,2]>-.1)*(~(H.ear&(H.sdk(H.V)>.002)))*np.isin(np.arange(len(H.V)),np.unique(H.F));np.savez(os.path.splitext(sys.argv[2])[0]+'_scalp.npz',scalp=sw.astype(np.float32))
# ---------------------------------------------------------------- 8 clothing: long ends rest on the outside of collar and robe, or stop above it
CL=os.path.join(os.path.dirname(os.path.abspath(__file__)),'cloth.npz')
if os.path.exists(CL):
    import trimesh
    Z=np.load(CL);cv,ct=Z['v'].astype(float),Z['t'];ct=ct[cv[ct][:,:,2].max(1)>-.30];fn=np.cross(cv[ct[:,1]]-cv[ct[:,0]],cv[ct[:,2]]-cv[ct[:,0]]);fa=np.linalg.norm(fn,axis=1);q=np.random.default_rng(5);f=q.choice(len(ct),900000,p=fa/fa.sum());u=q.random((len(f),2));w=np.sqrt(u[:,:1]);b=np.concatenate([1-w,w*(1-u[:,1:]),w*u[:,1:]],1)
    cs_=(cv[ct[f]]*b[:,:,None]).sum(1);cn=N(fn[f]);ax=cs_-np.array([0,.085,0]);ax[:,2]=.030;cn=cn*np.where((cn*ax).sum(1)<0,-1,1)[:,None]   # normals turned away from the neck
    CT=cKDTree(cs_);ncut=nmv=0
    def outside(P,gap=.0010,far=.016):
        global nmv
        for it in range(6):
            q_=P.reshape(-1,3);k=np.where(q_[:,2]<-.085)[0];d,i=CT.query(q_[k],k=6,distance_upper_bound=far,workers=3);ok=np.isfinite(d);w=np.where(ok,1/(np.minimum(d,1)+3e-4),0);sw=w.sum(1);k=k[sw>0];i=np.minimum(i[sw>0],len(cs_)-1);w=(w/np.maximum(sw,1e-9)[:,None])[sw>0]
            b=(cs_[i]*w[...,None]).sum(1);n=N((cn[i]*w[...,None]).sum(1));h=((q_[k]-b)*n).sum(1);mv=np.zeros((len(q_),1));mv[k,0]=np.maximum(gap-h,0);dv=np.zeros_like(q_);dv[k]=n*mv[k];D=dv.reshape(P.shape)
            if it==0: nmv+=int((mv.reshape(P.shape[:2])>1e-5).any(1).sum())
            if it<4:   # share the displacement with the neighbours so that the strand drapes instead of stepping over the edge
                for _ in range(5): E_=D.copy();E_[:,1:-1]=.25*D[:,:-2]+.5*D[:,1:-1]+.25*D[:,2:];E_[:,-1]=.5*D[:,-1]+.5*D[:,-2];E_[:,0]=0;D=np.where(np.linalg.norm(E_,axis=2,keepdims=True)>np.linalg.norm(D,axis=2,keepdims=True),E_,D)
            P=P+D*smooth(np.arange(P.shape[1]),0,4)[None,:,None]
        return P
    try: RT=trimesh.ray.ray_pyembree.RayMeshIntersector(trimesh.Trimesh(cv,ct,process=False))
    except Exception: RT=trimesh.Trimesh(cv,ct,process=False).ray
    def crossing(P):
        """arc length fraction of the first crossing with the cloth (2 = none)"""
        S,K=P.shape[:2];a=P[:,:-1].reshape(-1,3);v=(P[:,1:]-P[:,:-1]).reshape(-1,3);k=np.where((a[:,2]<-.085)&(np.linalg.norm(v,axis=1)>1e-7))[0];r=np.full(S,2.)
        if len(k):
            loc,ir,_=RT.intersects_location(a[k],v[k],multiple_hits=False);L=np.linalg.norm(v[k],axis=1);t=np.linalg.norm(loc-a[k][ir],axis=1);g=t<L[ir];np.minimum.at(r,k[ir[g]]//(K-1),(k[ir[g]]%(K-1)+t[g]/L[ir[g]])/(K-1))
        return r
    for nm in list(LAY):
        if nm.startswith('knot') or nm in('base','olock','side','baby'): continue
        for m,(P,R) in enumerate(LAY[nm]):
            k=np.where((P[:,:,2]<-.095).any(1))[0]
            if not len(k): continue
            Q=outside(P[k].astype(float));Q=resample(Q,Q.shape[1])
            for _ in range(2):
                c=crossing(Q);j=c<1.5;ncut+=int(j.sum())
                if j.any(): Q[j]=resample(Q[j],Q.shape[1],np.maximum(c[j]-.06,.25))
            P[k]=Q
    print('cloth: moved',nmv,'shortened',ncut,'%.1fs'%(time.time()-t0))
out={}
for k,l in LAY.items():
    for K in {a.shape[1] for a,_ in l}: out[f'{k}_{K}_p']=np.concatenate([a for a,_ in l if a.shape[1]==K]);out[f'{k}_{K}_r']=np.concatenate([b for a,b in l if a.shape[1]==K])
out.update(tie=TIE,kn=BK,ku=np.array([0,1.,0])-BK*BK[1],kr=np.array([1.,0,0]));np.savez(sys.argv[2],**out)
tot={k:v.shape[0] for k,v in out.items() if k.endswith('_p')};print(tot,'total',sum(tot.values()),'%.1fs'%(time.time()-t0))
