"""Lashes, brows, stubble and vellus as strands.  tv/bin/python facehair.py head.npz out.npz
Art: thick straight brows, inner ends slightly low, tapering tail; sparse short lashes; faint stubble."""
import sys,numpy as np;sys.path[:0]=['/home/user/human/src','/home/user/human/work/gnm']
import gnmlib as G;from scipy.spatial import cKDTree;from scipy.interpolate import LinearNDInterpolator
rng=np.random.default_rng(3);M=G.load();D=np.load(sys.argv[1]);V=D['v'];F=D['tris'];L=D['lm68']
N=lambda a:a/(np.linalg.norm(a,axis=-1,keepdims=True)+1e-12)
fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);vn=np.zeros_like(V)
for k in range(3): np.add.at(vn,F[:,k],fn)
vn=N(vn);ext=np.where(M.mask('skin_exterior'))[0];tree=cKDTree(V[ext])
def near(p):
    d,i=tree.query(p,k=4);w=1/(d+1e-5);w/=w.sum(-1,keepdims=True);j=ext[i];return (V[j]*w[...,None]).sum(-2),N((vn[j]*w[...,None]).sum(-2))
OUT={}
import cv2,os
TX=cv2.imread(sys.argv[3])[...,::-1].astype(np.float32)/255 if len(sys.argv)>3 else None
if TX is not None:
    # darkness of the photographed brow at any 3D point, through the subdivided skin's UVs
    sv,sq,su=D['sv'],D['sq'],D['suv'];uvv=np.zeros((len(sv),2));uvv[sq.ravel()]=su.reshape(-1,2);us=np.unique(sq);tr2=cKDTree(sv[us]);Ty=np.log(np.clip(TX,.02,1)@np.array([.3,.6,.1]));ref=np.median(Ty);Ty=cv2.GaussianBlur(Ty.astype(np.float32),(0,0),TX.shape[0]/1536*1.2)
    def dark(p):
        d,i=tr2.query(p,k=4);w=1/(d+1e-5);w/=w.sum(1,keepdims=True);u=(uvv[us[i]]*w[...,None]).sum(1);S=TX.shape[0];return np.clip((ref-.10-Ty[np.clip(((1-u[:,1])*S).astype(int),0,S-1),np.clip((u[:,0]*S).astype(int),0,S-1)])/.75,0,1)
def add(n,P,r,tip=.12,pw=1.):
    K=P.shape[1];t=np.linspace(0,1,K);OUT[n+'_p']=P.astype(np.float32);OUT[n+'_r']=(np.broadcast_to(np.atleast_1d(r)[:,None],P.shape[:2])*(1-(1-tip)*t**pw)).astype(np.float32)
def grow(p,n,d,ln,curl,K=9):
    """quadratic hair: start along d, bend toward curl"""
    t=np.linspace(0,1,K)[None,:,None];ln=ln[:,None,None];return p[:,None]+(N(d)[:,None]*t+curl[:,None]*t*t)*ln
# ---- lashes ----
sock=M.mask('eye_sockets');skin=M.mask('skin_exterior');q=M.quads;E=np.concatenate([q[:,[0,1]],q[:,[1,2]],q[:,[2,3]],q[:,[3,0]]])
rim=np.unique(np.concatenate([E[skin[E[:,0]]&sock[E[:,1]],0],E[skin[E[:,1]]&sock[E[:,0]],1]]));info={}
la,lr=[],[]
for s,c0,c1 in (('R',36,39),('L',45,42)):   # outer, inner canthus
    o,i=L[c0],L[c1];r=rim[np.linalg.norm(V[rim]-(o+i)/2,axis=1)<.03];sg=1 if s=='L' else -1
    ax=N(i-o);h=(V[r]-o)@ax;z=V[r][:,2]-(o[2]+(i[2]-o[2])*np.clip(h/np.linalg.norm(i-o),0,1))
    for up in (1,0):
        k=np.argsort(h);P=V[r][k];zz=z[k];hh=h[k];sel=(zz>.0002) if up else (zz<-.0002);P=P[sel];hh=hh[sel]
        if up: info[s]=(o,i,P)
        u=(hh-hh.min())/(np.ptp(hh)+1e-9);u,idx=np.unique(u,return_index=True);P=P[idx]
        n=150 if up else 60;x=np.sort(rng.uniform(.03,.90 if up else .80,n));p=np.stack([np.interp(x,u,P[:,c]) for c in range(3)],1)
        a=(1-x)                                   # 1 at the outer corner
        out=np.stack([sg*(.10+.75*(a-.35)),-np.ones(n),np.full(n,-.22 if up else -.42)],1)+rng.normal(size=(n,3))*np.array([.16,.05,.10])
        ln=(.0052+.0026*np.sin(np.pi*np.clip(a*.85+.1,0,1)))*(1. if up else .52)*rng.uniform(.72,1.12,n);cu=np.stack([sg*.10*a,.10*np.ones(n),np.full(n,.52 if up else -.05)],1)
        # neighbours pair into little points
        g=(np.arange(n)//rng.integers(2,4));m=np.array([out[g==j].mean(0) if (g==j).any() else out[0] for j in range(g.max()+1)])[g];out=out*.45+m*.55
        p=p+np.stack([rng.normal(size=n)*.0001,-.0002-rng.random(n)*.0005,rng.normal(size=n)*.00018+(.0002 if up else -.0002)],1)
        la.append(grow(p,None,out,ln,cu,10));lr.append(np.full(n,.000060 if up else .000040)*rng.uniform(.8,1.15,n))
add('lash',np.concatenate(la),np.concatenate(lr),.1,1.2)
# ---- brows ----
br=[]
for s,idx in ((-1,[21,20,19,18,17]),(1,[22,23,24,25,26])):
    B=L[idx].copy();u=np.linspace(0,1,5);n=760 if TX is None else 9000;t=rng.beta(1.05,1.25,n);t=np.clip(t,0,1)
    cx=np.interp(t,u,B[:,0]);cz=np.interp(t,u,B[:,2]);
    # straighten: blend the landmark arch toward the chord, inner end a little lower
    ch=B[0,2]+(B[4,2]-B[0,2])*t;cz=cz*.62+ch*.38+np.interp(t,[0,.12,.6,.85,1],[-.0012,-.0006,.0004,.0,-.0004])
    hw=np.interp(t,[0,.05,.18,.50,.78,1],[.0022,.0036,.0043,.0040,.0025,.0006]);v=np.clip(rng.normal(size=n)*.52,-1,1);p=np.stack([cx-s*.002*(t<.05)*rng.random(n),np.full(n,-.02),cz+hw*v],1)
    if TX is not None: zr=rng.uniform(-1,.8,n)*.0112;p[:,2]=cz+zr
    _,nn=near(near(p)[0])
    if TX is not None:   # put the roots on the subdivided skin without pulling them together at the vertices
        p[:,2]=cz+zr;k=np.where((sv[us][:,1]<.035)&(np.abs(sv[us][:,0]-s*.032)<.034)&(np.abs(sv[us][:,2]-.012)<.026))[0];p[:,1]=LinearNDInterpolator(sv[us][k][:,[0,2]],sv[us][k][:,1],fill_value=0)(p[:,[0,2]]);_,nn=near(p)
    ci=cz+np.interp(t,[0,.12,.3,.5,.7,.85],[-.0052,-.0050,-.0042,-.0030,-.0012,0]);wi=np.interp(t,[0,.06,.2,.5,.75],[.0024,.0033,.0040,.0042,.0036]);v0=(p[:,2]-ci)/wi;v=np.clip(v0,-1,1)
    tang=N(np.stack([np.full(n,s*1.),np.zeros(n),np.interp(t,[0,.5,.75,1],[.10,.12,-.10,-.42])],1))
    up=np.stack([np.zeros(n),np.zeros(n),np.ones(n)],1);k=np.interp(t,[0,.10,.30,.6,1],[1.7,1.05,.45,.18,.02])-v*np.interp(t,[0,.3,1],[.15,.50,.42]);d=tang+up*k[:,None]+rng.normal(size=(n,3))*.13
    d=d-(d*nn).sum(1,keepdims=True)*nn;d=N(d)+nn*rng.uniform(.10,.30,n)[:,None];cu=(tang*.30-up*.10*np.sign(v)[:,None]*(t>.12)[:,None]-nn*.20)
    ln=np.interp(t,[0,.08,.3,.8,1],[.0045,.0062,.0076,.0066,.0045])*rng.uniform(.7,1.15,n);H_=grow(p-nn*.0002,nn,d,ln,cu,9)
    if TX is not None:
        a_=dark(H_[:,1])*.5+dark(H_[:,4])*.5;b_=dark(H_[:,7]);env=np.exp(-np.abs(v0)**4.)*np.interp(t,[0,.05,.14,.3,.55,.72,.80],[.05,.17,.36,.50,.50,.30,0])
        top=np.clip(1-(v0-1.05)/.35,0,1)   # nothing far above the straight upper edge in the inner half
        pr=np.maximum(np.clip(a_*1.35,0,1)**1.35*(b_>.10)*np.where(t<.62,top,1),env);keep=np.where(rng.random(n)<pr)[0];H_=H_[keep[:1200]]
    br.append(H_)
P=np.concatenate(br);add('brow',P,.000036 if TX is not None else .000046*rng.uniform(.7,1.15,len(P)),.18,1.3)
# ---- stubble / vellus ----
a=np.linalg.norm(fn,axis=1);cen=V[F].mean(1);ok=skin[F].all(1)
def scatter(n,dens):
    w=a*ok*dens(cen);w=np.maximum(w,0);f=rng.choice(len(F),n,p=w/w.sum());u=rng.random((n,2));s=np.sqrt(u[:,:1]);b=np.concatenate([1-s,s*(1-u[:,1:]),s*u[:,1:]],1);return (V[F[f]]*b[:,:,None]).sum(1),N((vn[F[f]]*b[:,:,None]).sum(1))
ss=lambda x,a_,b_:(lambda t:t*t*(3-2*t))(np.clip((x-a_)/(b_-a_),0,1))
chin=L[8];mou=L[48:60];lipT=L[51,2];lipB=L[57,2];mw=abs(L[54,0]);nb=L[33,2];jaw=L[[4,12]]
def beard(c):
    x=np.abs(c[:,0]);z=c[:,2];lipx=ss(x,mw*1.05,mw*.75)
    lips=(((x/(mw*1.03))**2+((z-(lipT+lipB)/2)/((lipT-lipB)*.62))**2)<1)
    must=ss(z,nb-.001,nb-.006)*ss(z,lipT-.001,lipT+.002)*ss(x,mw*1.18,mw*.85)*.75
    ch=ss(z,lipB-.004,lipB-.010)*ss(x,.034,.016)*ss(z,chin[2]-.012,chin[2]+.002)
    jw=ss(z,-.030,-.062)*ss(z,-.112,-.092)*ss(x,.022,.050)*ss(c[:,1],.100,.040)*.42
    un=ss(z,chin[2]-.030,chin[2]-.010)*ss(c[:,1],.075,.02)*.30*(z<chin[2]+.006)
    return np.where(lips,0,np.maximum.reduce([must,ch,jw,un]))*(c[:,1]<.085)
n=5200;p,nn=scatter(n,beard);d=nn*.75+np.array([0,0,-.7])+rng.normal(size=(n,3))*.22;add('stubble',grow(p,nn,d,rng.uniform(.00035,.00105,n),nn*0,3),.000033*rng.uniform(.7,1.1,n),.6)
def fuzz(c): return ss(c[:,2],-.12,-.08)*ss(c[:,1],.09,.05)*(np.linalg.norm(c-L[36:42].mean(0),axis=1)>.017)*(np.linalg.norm(c-L[42:48].mean(0),axis=1)>.017)*(~(((np.abs(c[:,0])/(mw*1.03))**2+((c[:,2]-(lipT+lipB)/2)/((lipT-lipB)*.62))**2)<1))
n=26000;p,nn=scatter(n,fuzz);d=nn*.55+np.stack([np.sign(p[:,0])*.55,np.full(n,.4),np.full(n,-.55)],1)+rng.normal(size=(n,3))*.25;add('vellus',grow(p,nn,d,rng.uniform(.0006,.0017,n),-nn*.25,4),.0000085*np.ones(n),.3)
np.savez(sys.argv[2],**OUT);print({k:v.shape for k,v in OUT.items() if k.endswith('_p')},'rim',len(rim))
