"""geometry helpers for the groom: dense skin samples, signed distance grid, calibrated photo34 camera, ray casting on offset shells"""
import numpy as np
from scipy.spatial import cKDTree
from scipy.ndimage import map_coordinates,gaussian_filter,distance_transform_edt
N=lambda a:a/(np.linalg.norm(a,axis=-1,keepdims=True)+1e-12)
def smooth(x,a,b): t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
# photo34.png camera (768x960), least squares fit of the head landmarks, see calib.py
class Photo:
    Rm=np.array([[0.87866332,-0.47706171,-0.01904984],[-0.08780491,-0.12224439,-0.98860842],[0.46929849,0.87032662,-0.14930002]]);t=np.array([0.02799816,-0.00913646,1.13869701]);f=3034.95531;c=np.array([384.,480.])
    pos=-Rm.T@t
    @classmethod
    def project(s,p): q=p@s.Rm.T+s.t;return s.c+s.f*q[...,:2]/q[...,2:]
    @classmethod
    def ray(s,px): px=np.atleast_2d(px).astype(float);return N(np.concatenate([(px-s.c)/s.f,np.ones((len(px),1))],1)@s.Rm)
class Head:
    def __init__(s,path,h=.002):
        D=np.load(path);V=s.V=D['v'];F0=D['tris'];s.L=D['lm68'];sk=np.zeros(len(V),bool);sk[D['skin']]=1;s.ear=np.zeros(len(V),bool);s.ear[D['ears']]=1
        F=s.F=F0[sk[F0].all(1)];fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);vn=np.zeros_like(V)
        for k in range(3): np.add.at(vn,F[:,k],fn)
        s.vn=vn=N(vn);s.fa=np.linalg.norm(fn,axis=1)/2
        r=np.random.default_rng(1);n=220000;f=r.choice(len(F),n,p=s.fa/s.fa.sum());u=r.random((n,2));q=np.sqrt(u[:,:1]);b=np.concatenate([1-q,q*(1-u[:,1:]),q*u[:,1:]],1)
        s.S=(V[F[f]]*b[:,:,None]).sum(1);s.Sn=N((vn[F[f]]*b[:,:,None]).sum(1));s.Sear=s.ear[F[f]].any(1)
        s.tree=cKDTree(s.S);k=~s.Sear;s.Sk,s.Skn=s.S[k],s.Sn[k];s.treek=cKDTree(s.Sk)   # with and without the ears
        s.o=np.array([-.13,-.075,-.20]);s.h=h;g=(np.array([.26,.31,.36])/h).astype(int)+1;ax=[s.o[i]+np.arange(g[i])*h for i in range(3)];P=np.stack(np.meshgrid(*ax,indexing='ij'),-1).reshape(-1,3)
        def grid(tr,S,Sn):   # nearest sample through an euclidean feature transform, plane distance close to the skin
            c=np.round((S-s.o)/h).astype(int);ok=((c>=0)&(c<g)).all(1);id_=np.full(g,-1,np.int32);id_[tuple(c[ok].T)]=np.where(ok)[0]
            j=distance_transform_edt(id_<0,return_distances=False,return_indices=True);i=id_[tuple(j)].reshape(-1);w=P-S[i];d=np.linalg.norm(w,axis=1);pl=(w*Sn[i]).sum(1);a=smooth(d,.004,.012)
            return (np.where(pl<0,-1,1)*(np.abs(pl)*(1-a)+d*a)).reshape(g)
        s.G=grid(s.tree,s.S,s.Sn).astype(np.float32);s.Gk=gaussian_filter(grid(s.treek,s.Sk,s.Skn),1.2).astype(np.float32);s.Gn=[gaussian_filter(x,1.).astype(np.float32) for x in np.gradient(gaussian_filter(s.Gk,1.5),h)]
    def _s(s,G,p): return map_coordinates(G,((p.reshape(-1,3)-s.o)/s.h).T,order=1,mode='nearest').reshape(p.shape[:-1])
    def sd(s,p): return s._s(s.G,p)          # full skin
    def sdk(s,p): return s._s(s.Gk,p)        # skull without ears
    def nrm(s,p): return N(np.stack([s._s(g,p) for g in s.Gn],-1))
    def cast(s,px,out,near=.95,far=1.40,n=900):
        """photo pixels -> 3D points where the view ray first reaches the shell `out` metres above the skin; closest approach when it misses"""
        d=Photo.ray(px);t=np.linspace(near,far,n);P=Photo.pos+d[:,None]*t[None,:,None];v=s.sd(P);out=np.broadcast_to(out,len(d));r=[]
        for i in range(len(d)):
            k=np.where(v[i]<out[i])[0]
            j=k[0] if len(k) else v[i].argmin()
            if len(k) and j>0: a=(v[i,j-1]-out[i])/(v[i,j-1]-v[i,j]+1e-9);r.append(P[i,j-1]*(1-a)+P[i,j]*a)
            else: r.append(P[i,j])
        return np.array(r)
    def push(s,P,gap,it=1):
        sh=P.shape;q=P.reshape(-1,3).copy();g=np.broadcast_to(gap,sh[:-1]).reshape(-1)
        for _ in range(it):
            c=np.where(s.sd(q)<g+.003)[0]
            if not len(c): break
            d,i=s.tree.query(q[c],k=4,workers=3);w=1/(d+2e-4);w/=w.sum(1,keepdims=True);b=(s.S[i]*w[...,None]).sum(1);n=N((s.Sn[i]*w[...,None]).sum(1));h=((q[c]-b)*n).sum(1);q[c]+=n*np.maximum(g[c]-h,0)[:,None]
        return q.reshape(sh)
